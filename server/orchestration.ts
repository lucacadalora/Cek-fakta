import OpenAI from 'openai';
import { db } from './db';
import { 
  subclaims, 
  searchQueries, 
  evidence, 
  snapshots, 
  citations,
  verdicts,
  type Evidence,
  type Snapshot
} from '@shared/schema';

// Initialize OpenAI client using Replit's AI integration
const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY || '_DUMMY_API_KEY_',
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL || 'https://api.openai.com/v1'
});

// Perplexity API client
const PERPLEXITY_API_KEY = process.env.PERPLEXITY_API_KEY;

interface PerplexityResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
  citations?: string[];
}

interface DecomposedClaim {
  subclaims: Array<{
    id: string;
    text: string;
    who?: string;
    what?: string;
    where?: string;
    when?: string;
  }>;
  searchQueries: string[];
}

interface EvidenceResult {
  passage: string;
  url: string;
  title?: string;
  publisher?: string;
  stance: 'entail' | 'contradict' | 'unknown';
  relevanceScore: number;
}

interface VerdictResult {
  label: 'True' | 'Misleading' | 'Hoax' | 'Disinformation' | 'Unverified';
  fisScore: number;
  confidence: number;
  rationale: string;
  rationaleId: string;
  evidenceCoverage: number;
  stanceConsistency: number;
  temporalFit: number;
  provenance: number;
  sourceQuality: number;
}

// Social media domains to exclude
const SOCIAL_MEDIA_DOMAINS = [
  'twitter.com', 'x.com', 't.co',
  'facebook.com', 'fb.com', 'fb.me',
  'instagram.com', 'instagr.am',
  'tiktok.com', 'vm.tiktok.com',
  'reddit.com', 'redd.it'
];

// Extract text from image using GPT-4 Vision
export async function extractTextFromImage(base64Image: string): Promise<string> {
  try {
    console.log('[Vision] Extracting text from image using GPT-4 Vision...');
    
    const response = await openai.chat.completions.create({
      model: 'gpt-4o', // gpt-4o has vision capabilities
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Extract ALL text visible in this image. This could be a screenshot of social media post, news article, or claim. Return ONLY the extracted text, nothing else. If there are multiple text elements, include them all. If the image contains a claim or statement to be fact-checked, extract it completely.'
            },
            {
              type: 'image_url',
              image_url: {
                url: base64Image,
                detail: 'high' // High detail for better OCR accuracy
              }
            }
          ]
        }
      ],
      max_tokens: 1000,
      temperature: 0.1
    });

    const extractedText = response.choices[0]?.message?.content?.trim() || '';
    
    if (!extractedText) {
      throw new Error('No text extracted from image');
    }
    
    console.log(`[Vision] Successfully extracted ${extractedText.length} characters from image`);
    return extractedText;
    
  } catch (error: any) {
    // Handle specific OpenAI errors
    const errorCode = error?.code || error?.response?.data?.error?.code;
    const status = error?.response?.status ?? error?.status;
    const requestId = error?.requestID || error?.response?.headers?.['x-request-id'];
    
    if (errorCode === 'content_filter') {
      console.warn(`[Vision] Content filtered by Azure OpenAI policy${requestId ? ` (request: ${requestId})` : ''}`);
      throw new Error('Image content was filtered by content policy');
    }
    
    if (status >= 400 && status < 500) {
      console.error(`[Vision] Client error ${status}:`, {
        message: error?.message,
        data: error?.response?.data,
        requestId
      });
      throw new Error(`Vision API error: ${error?.message || 'Unknown client error'}`);
    }
    
    console.error('[Vision] Extraction error:', error?.message || error);
    throw new Error(`Failed to extract text from image: ${error?.message || 'Unknown error'}`);
  }
}

export async function orchestrateFactCheck(
  claimId: string,
  claimText: string,
  inputType: string,
  excludeSocial: boolean
) {
  try {
    console.log(`[Orchestration] Starting fact-check for claim: ${claimId}`);
    
    // Step 1: Decompose claim using GPT-4
    const decomposed = await decomposeClaim(claimText);
    
    // Store subclaims
    if (decomposed.subclaims.length > 0) {
      await db.insert(subclaims).values(
        decomposed.subclaims.map(sc => ({
          claimId,
          subclaimId: sc.id,
          text: sc.text,
          who: sc.who,
          what: sc.what,
          where: sc.where,
          when: sc.when
        }))
      );
    }
    
    // Store search queries
    if (decomposed.searchQueries.length > 0) {
      await db.insert(searchQueries).values(
        decomposed.searchQueries.map(q => ({
          claimId,
          query: q,
          language: detectLanguage(q)
        }))
      );
    }
    
    // Step 2: Search for evidence using Perplexity
    const evidenceResults: EvidenceResult[] = [];
    
    for (const query of decomposed.searchQueries.slice(0, 3)) { // Limit to 3 queries
      const results = await searchWithPerplexity(query, excludeSocial);
      evidenceResults.push(...results);
    }
    
    console.log(`[Orchestration] Found ${evidenceResults.length} evidence passages`);
    
    // Step 3: Store evidence and snapshots
    const citationIds: string[] = [];
    
    for (const ev of evidenceResults) {
      // Store snapshot
      const [snapshot] = await db.insert(snapshots).values({
        claimId,
        url: ev.url,
        sha256Hash: hashUrl(ev.url),
        title: ev.title,
        publisher: ev.publisher,
        sourceTier: classifySourceTier(ev.url)
      }).returning();
      
      // Store evidence
      await db.insert(evidence).values({
        claimId,
        snapshotId: snapshot.id,
        passage: ev.passage,
        stance: ev.stance,
        relevanceScore: ev.relevanceScore
      });
      
      citationIds.push(snapshot.id);
    }
    
    // Step 4: Generate verdict using GPT-4
    const verdict = await generateVerdict(claimText, evidenceResults);
    
    console.log(`[Orchestration] Generated verdict: ${verdict.label} (FIS: ${verdict.fisScore})`);
    
    return {
      verdict,
      evidenceCount: evidenceResults.length,
      citationIds
    };
    
  } catch (error) {
    console.error('[Orchestration] Error:', error);
    throw error;
  }
}

// Decompose claim into verifiable subclaims using GPT-4
async function decomposeClaim(claimText: string): Promise<DecomposedClaim> {
  const prompt = `Analyze this claim and break it down into verifiable facts. Also generate search queries to find evidence.

Claim: "${claimText}"

Respond in JSON format:
{
  "subclaims": [
    {
      "id": "SC1",
      "text": "subclaim text",
      "who": "entity involved (optional)",
      "what": "action/event (optional)",
      "where": "location (optional)",
      "when": "time period (optional)"
    }
  ],
  "searchQueries": ["query1", "query2", "query3"]
}

Generate 2-4 specific search queries that will help verify this claim. Make them focused and factual.`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      { role: 'system', content: 'You are a fact-checking assistant that decomposes claims into verifiable facts.' },
      { role: 'user', content: prompt }
    ],
    response_format: { type: 'json_object' },
    temperature: 0.3
  });

  const result = JSON.parse(response.choices[0].message.content || '{}');
  
  return {
    subclaims: result.subclaims || [],
    searchQueries: result.searchQueries || [claimText] // Fallback to original claim
  };
}

// Search for evidence using Perplexity API
async function searchWithPerplexity(
  query: string, 
  excludeSocial: boolean
): Promise<EvidenceResult[]> {
  
  if (!PERPLEXITY_API_KEY) {
    console.warn('[Perplexity] API key not configured, skipping search');
    return [];
  }

  try {
    const response = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${PERPLEXITY_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'sonar-reasoning',
        messages: [
          {
            role: 'user',
            content: `Find factual evidence about: ${query}\n\nProvide specific quotes and cite reliable sources.`
          }
        ],
        temperature: 0.2,
        return_citations: true,
        search_recency_filter: 'month' // Recent information
      })
    });

    if (!response.ok) {
      console.error('[Perplexity] API error:', response.status);
      return [];
    }

    const data = await response.json() as PerplexityResponse;
    const content = data.choices[0]?.message?.content || '';
    const urls = data.citations || [];
    
    // Filter out social media if requested
    const filteredUrls = excludeSocial 
      ? urls.filter(url => !SOCIAL_MEDIA_DOMAINS.some(domain => url.includes(domain)))
      : urls;
    
    // Parse evidence from response
    const evidenceResults: EvidenceResult[] = [];
    
    if (filteredUrls.length > 0 && content) {
      // Extract passages (simplified - in production would parse citations properly)
      const passages = content.split('\n\n').filter(p => p.length > 50).slice(0, 3);
      
      for (let i = 0; i < Math.min(passages.length, filteredUrls.length); i++) {
        evidenceResults.push({
          passage: passages[i],
          url: filteredUrls[i],
          title: extractDomain(filteredUrls[i]),
          publisher: extractDomain(filteredUrls[i]),
          stance: await detectStance(query, passages[i]),
          relevanceScore: 0.8 - (i * 0.1) // Simple relevance scoring
        });
      }
    }
    
    return evidenceResults;
    
  } catch (error) {
    console.error('[Perplexity] Search error:', error);
    return [];
  }
}

// Detect stance using GPT-4
async function detectStance(
  claim: string, 
  evidence: string
): Promise<'entail' | 'contradict' | 'unknown'> {
  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { 
          role: 'system', 
          content: 'Determine if the evidence supports (entail), contradicts (contradict), or is unrelated (unknown) to the claim. Respond with only one word: entail, contradict, or unknown.' 
        },
        { 
          role: 'user', 
          content: `Claim: ${claim}\n\nEvidence: ${evidence}\n\nStance:` 
        }
      ],
      temperature: 0,
      max_tokens: 10
    });

    const stance = response.choices[0].message.content?.toLowerCase().trim();
    
    if (stance === 'entail') return 'entail';
    if (stance === 'contradict') return 'contradict';
    return 'unknown';
    
  } catch (error: any) {
    // Handle Azure OpenAI content filter errors gracefully
    const errorCode = error?.code || error?.response?.data?.error?.code;
    const requestId = error?.requestID || error?.response?.headers?.['x-request-id'];
    const status = error?.response?.status ?? error?.status;
    const responseData = error?.response?.data;
    
    if (errorCode === 'content_filter') {
      console.warn(`[Stance] Content filtered by Azure OpenAI policy - marking as unknown${requestId ? ` (request: ${requestId})` : ''}`);
      return 'unknown';
    }
    
    // Log other 4xx errors with full context for diagnostics
    if (status >= 400 && status < 500) {
      console.error(`[Stance] Client error ${status}:`, {
        message: error?.message,
        data: responseData,
        requestId
      });
    } else {
      console.error('[Stance] Detection error:', error?.message || error);
    }
    
    return 'unknown';
  }
}

// Generate final verdict using GPT-4
async function generateVerdict(
  claimText: string, 
  evidenceResults: EvidenceResult[]
): Promise<VerdictResult> {
  
  const evidenceSummary = evidenceResults
    .map((e, i) => `[${i + 1}] ${e.stance.toUpperCase()}: ${e.passage} (${e.url})`)
    .join('\n\n');

  const prompt = `As a fact-checking expert, analyze this claim with the provided evidence and generate a verdict.

Claim: "${claimText}"

Evidence:
${evidenceSummary || 'No evidence found'}

Provide a verdict in JSON format:
{
  "label": "True|Misleading|Hoax|Disinformation|Unverified",
  "fisScore": 0-100,
  "confidence": 0-1,
  "rationale": "English explanation",
  "rationaleId": "Indonesian explanation",
  "evidenceCoverage": 0-1,
  "stanceConsistency": 0-1,
  "temporalFit": 0-1,
  "provenance": 0-1,
  "sourceQuality": 0-1
}

Label Guidelines:
- True: Strong supporting evidence, high confidence
- Misleading: Partially true but missing context
- Hoax: Fabricated or false claim
- Disinformation: Intentional false information
- Unverified: Insufficient evidence

FIS Score = weighted average of the 5 component scores (0-100)`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      { role: 'system', content: 'You are an expert fact-checker analyzing claims with evidence.' },
      { role: 'user', content: prompt }
    ],
    response_format: { type: 'json_object' },
    temperature: 0.3
  });

  const result = JSON.parse(response.choices[0].message.content || '{}');
  
  // Calculate FIS score from components
  const components = [
    result.evidenceCoverage || 0.5,
    result.stanceConsistency || 0.5,
    result.temporalFit || 0.5,
    result.provenance || 0.5,
    result.sourceQuality || 0.5
  ];
  
  const fisScore = result.fisScore || Math.round(
    (components.reduce((a, b) => a + b, 0) / components.length) * 100
  );
  
  return {
    label: result.label || 'Unverified',
    fisScore,
    confidence: result.confidence || 0.5,
    rationale: result.rationale || 'Analysis completed based on available evidence.',
    rationaleId: result.rationaleId || 'Analisis selesai berdasarkan bukti yang tersedia.',
    evidenceCoverage: result.evidenceCoverage || 0.5,
    stanceConsistency: result.stanceConsistency || 0.5,
    temporalFit: result.temporalFit || 0.5,
    provenance: result.provenance || 0.5,
    sourceQuality: result.sourceQuality || 0.5
  };
}

// Helper functions
function detectLanguage(text: string): 'id' | 'en' {
  // Simple language detection
  const indonesianWords = ['yang', 'dan', 'di', 'ke', 'dari', 'untuk', 'pada'];
  const words = text.toLowerCase().split(' ');
  const hasIndonesian = words.some(w => indonesianWords.includes(w));
  return hasIndonesian ? 'id' : 'en';
}

function hashUrl(url: string): string {
  // Simple hash for URL (in production use crypto)
  let hash = 0;
  for (let i = 0; i < url.length; i++) {
    const char = url.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(16).padStart(64, '0');
}

function extractDomain(url: string): string {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname.replace('www.', '');
  } catch {
    return url;
  }
}

function classifySourceTier(url: string): 'T0' | 'T1' | 'T2' | 'T3' | 'T4' {
  const domain = extractDomain(url).toLowerCase();
  
  // T0: Indonesian government
  if (domain.endsWith('.go.id')) return 'T0';
  
  // T1: International organizations
  const t1Domains = ['who.int', 'un.org', 'imf.org', 'worldbank.org'];
  if (t1Domains.some(d => domain.includes(d))) return 'T1';
  
  // T2: Reputable news
  const t2Domains = ['reuters.com', 'ap.org', 'bbc.com', 'bbc.co.uk'];
  if (t2Domains.some(d => domain.includes(d))) return 'T2';
  
  // T3: Academic
  if (domain.endsWith('.edu') || domain.endsWith('.ac.id')) return 'T3';
  
  // T4: General
  return 'T4';
}
