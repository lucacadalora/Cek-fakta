import { Express } from 'express';
import { createServer } from 'http';
import { z } from 'zod';
import { eq, desc, gte, and } from 'drizzle-orm';
import { db } from './db';
import { 
  claims, 
  verdicts, 
  citations, 
  snapshots, 
  evidence,
  claimMatches,
  insertClaimSchema,
  insertVerdictSchema,
  type Claim,
  type Verdict
} from '@shared/schema';
import { orchestrateFactCheck } from './orchestration';
import { findSimilarClaims } from './semantic';
import { archiveToWayback } from './archiver';

// Track processing status in memory (would use Redis in production)
const processingStatus = new Map<string, {
  status: 'pending' | 'analyzing' | 'searching' | 'verifying' | 'complete' | 'failed';
  error?: string;
}>();

export async function registerRoutes(app: Express) {
  const server = createServer(app);
  
  setupRoutes(app);
  
  return server;
}

function setupRoutes(app: Express) {
  // Submit claim for fact-checking
  app.post('/api/ingest', async (req, res) => {
    try {
      // Discriminated union: different validation for text/url vs image
      const bodySchema = z.discriminatedUnion('inputType', [
        // Text and URL inputs: keep 5000 char limit
        z.object({
          inputType: z.enum(['text', 'url']),
          rawInput: z.string().min(1).max(5000),
          excludeSocial: z.boolean().default(true)
        }),
        // Image inputs: validate base64 format and ~7MB size limit
        z.object({
          inputType: z.literal('image'),
          rawInput: z.string()
            .min(1)
            .refine(
              (val) => val.startsWith('data:image/'),
              { message: 'Image must be base64 data URI starting with data:image/' }
            )
            .refine(
              (val) => {
                // Calculate approximate binary size from base64
                // Base64 adds ~33% overhead, so 7MB binary ≈ 9.3MB base64
                const base64Data = val.split(',')[1] || val;
                const binarySize = (base64Data.length * 3) / 4;
                return binarySize <= 7 * 1024 * 1024; // 7MB limit
              },
              { message: 'Image size must not exceed 7MB' }
            ),
          excludeSocial: z.boolean().default(true)
        })
      ]);

      // Use safeParse to get detailed validation errors
      const parsed = bodySchema.safeParse(req.body);
      
      if (!parsed.success) {
        // Return the first validation error message to help users
        const errorMessage = parsed.error.errors[0]?.message || 'Invalid input';
        return res.status(400).json({ error: errorMessage });
      }
      
      const { inputType, rawInput, excludeSocial } = parsed.data;

      // Check for similar existing claims (skip for images to avoid processing bulky base64)
      const similarClaims = inputType === 'image' ? [] : await findSimilarClaims(rawInput);
      
      if (similarClaims.length > 0 && similarClaims[0].similarity > 0.85) {
        // Return existing result for highly similar claim
        const existingClaim = await db.query.claims.findFirst({
          where: eq(claims.id, similarClaims[0].claimId)
        });

        if (existingClaim) {
          const existingVerdict = await db.query.verdicts.findFirst({
            where: eq(verdicts.claimId, existingClaim.id)
          });

          if (existingVerdict) {
            // Increment search count
            await db.update(claims)
              .set({ searchCount: (existingClaim.searchCount || 0) + 1 })
              .where(eq(claims.id, existingClaim.id));

            return res.json({
              claimId: existingClaim.id,
              status: 'complete',
              cached: true,
              similarity: similarClaims[0].similarity
            });
          }
        }
      }

      // Create new claim
      const [newClaim] = await db.insert(claims).values({
        inputType,
        rawInput,
        excludeSocial,
        searchCount: 1,
        normalizedText: rawInput // Will be normalized by AI
      }).returning();

      // Set initial status
      processingStatus.set(newClaim.id, { status: 'pending' });

      // Start async processing
      processClaimAsync(newClaim.id, rawInput, inputType, excludeSocial);

      res.json({
        claimId: newClaim.id,
        status: 'pending'
      });
    } catch (error) {
      console.error('Ingest error:', error);
      res.status(400).json({ error: 'Invalid input' });
    }
  });

  // Get processing status
  app.get('/api/claims/:id/status', async (req, res) => {
    const { id } = req.params;
    const status = processingStatus.get(id);
    
    if (!status) {
      // Check if claim exists in database
      const claim = await db.query.claims.findFirst({
        where: eq(claims.id, id)
      });
      
      if (claim) {
        const verdict = await db.query.verdicts.findFirst({
          where: eq(verdicts.claimId, id)
        });
        
        if (verdict) {
          return res.json({ status: 'complete' });
        }
      }
      
      return res.status(404).json({ error: 'Claim not found' });
    }
    
    res.json(status);
  });

  // Get fact-check result
  app.get('/api/claims/:id/result', async (req, res) => {
    const { id } = req.params;
    
    // Get claim
    const claim = await db.query.claims.findFirst({
      where: eq(claims.id, id)
    });
    
    if (!claim) {
      return res.status(404).json({ error: 'Claim not found' });
    }
    
    // Get verdict separately
    const verdict = await db.query.verdicts.findFirst({
      where: eq(verdicts.claimId, id)
    });
    
    if (!verdict) {
      return res.status(404).json({ error: 'Verdict not ready' });
    }

    // Get citations separately
    const citationsList = await db.query.citations.findMany({
      where: eq(citations.verdictId, verdict.id)
    });

    // Get snapshots for citations
    const citationsWithSnapshots = await Promise.all(
      citationsList.map(async (citation) => {
        if (citation.snapshotId) {
          const snapshot = await db.query.snapshots.findFirst({
            where: eq(snapshots.id, citation.snapshotId)
          });
          return { ...citation, snapshot };
        }
        return citation;
      })
    );

    // Get similar historical claims
    const historicalMatches = await db.query.claimMatches.findMany({
      where: eq(claimMatches.originalClaimId, id),
      orderBy: [desc(claimMatches.similarityScore)],
      limit: 10
    });
    
    res.json({
      verdict: { ...verdict, claim },
      citations: citationsWithSnapshots,
      historicalMatches
    });
  });

  // Get user's fact-check history
  app.get('/api/claims/history', async (req, res) => {
    // In production, filter by user ID from session
    const recentClaims = await db.query.claims.findMany({
      orderBy: [desc(claims.createdAt)],
      limit: 50
    });
    
    // Get verdicts for each claim
    const claimsWithVerdicts = await Promise.all(
      recentClaims.map(async (claim) => {
        const verdict = await db.query.verdicts.findFirst({
          where: eq(verdicts.claimId, claim.id)
        });
        return { ...claim, verdict };
      })
    );
    
    res.json(claimsWithVerdicts);
  });

  // Get analytics data
  app.get('/api/analytics', async (req, res) => {
    try {
      // Get verdict distribution
      const allVerdicts = await db.query.verdicts.findMany({
        limit: 1000
      });
      
      const labelCounts = allVerdicts.reduce((acc, v) => {
        acc[v.label] = (acc[v.label] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      
      const labelDistribution = Object.entries(labelCounts).map(([label, count]) => ({
        label,
        value: count
      }));
      
      // Calculate cache hit rate (claims with searchCount > 1)
      const totalClaims = await db.query.claims.findMany();
      const cachedClaims = totalClaims.filter(c => (c.searchCount || 0) > 1);
      const cacheHitRate = cachedClaims.length / Math.max(totalClaims.length, 1);
      
      // Mock data for other metrics (would calculate from real data)
      const analytics = {
        hoaxPatterns: [
          { category: 'Political', count: 156, trend: 'up' as const },
          { category: 'Health', count: 98, trend: 'down' as const },
          { category: 'Economic', count: 87, trend: 'stable' as const },
          { category: 'Celebrity', count: 65, trend: 'up' as const },
          { category: 'Technology', count: 43, trend: 'down' as const }
        ],
        labelDistribution,
        cacheHitRate,
        avgResponseTime: 342,
        totalChecks: totalClaims.length,
        weeklyChecks: [
          { day: 'Mon', count: Math.floor(Math.random() * 300) },
          { day: 'Tue', count: Math.floor(Math.random() * 300) },
          { day: 'Wed', count: Math.floor(Math.random() * 300) },
          { day: 'Thu', count: Math.floor(Math.random() * 300) },
          { day: 'Fri', count: Math.floor(Math.random() * 300) },
          { day: 'Sat', count: Math.floor(Math.random() * 300) },
          { day: 'Sun', count: Math.floor(Math.random() * 300) }
        ]
      };
      
      res.json(analytics);
    } catch (error) {
      console.error('Analytics error:', error);
      res.status(500).json({ error: 'Failed to fetch analytics' });
    }
  });

  // Archive evidence to Wayback Machine
  app.post('/api/claims/:id/archive', async (req, res) => {
    const { id } = req.params;
    
    try {
      const claim = await db.query.claims.findFirst({
        where: eq(claims.id, id)
      });
      
      if (!claim) {
        return res.status(404).json({ error: 'Claim not found' });
      }
      
      // Get verdict for this claim
      const verdict = await db.query.verdicts.findFirst({
        where: eq(verdicts.claimId, id)
      });
      
      if (!verdict) {
        return res.status(404).json({ error: 'No verdict found for claim' });
      }
      
      // Get citations for verdict
      const citationsList = await db.query.citations.findMany({
        where: eq(citations.verdictId, verdict.id)
      });
      
      const archiveResults = [];
      for (const citation of citationsList) {
        if (citation.snapshotId) {
          const snapshot = await db.query.snapshots.findFirst({
            where: eq(snapshots.id, citation.snapshotId)
          });
          
          if (snapshot?.url) {
            const archivedUrl = await archiveToWayback(snapshot.url);
            if (archivedUrl) {
              await db.update(snapshots)
                .set({ archivedUrl })
                .where(eq(snapshots.id, snapshot.id));
              archiveResults.push({ url: snapshot.url, archivedUrl });
            }
          }
        }
      }
      
      res.json({ archived: archiveResults });
    } catch (error) {
      console.error('Archive error:', error);
      res.status(500).json({ error: 'Failed to archive evidence' });
    }
  });
}

// Async processing function
async function processClaimAsync(
  claimId: string, 
  rawInput: string, 
  inputType: string,
  excludeSocial: boolean
) {
  try {
    let claimText = rawInput;
    
    // If input is an image, extract text using GPT-4 Vision first
    if (inputType === 'image') {
      // Update status to analyzing (OCR phase)
      processingStatus.set(claimId, { status: 'analyzing' });
      await db.update(claims)
        .set({ processingStatus: 'analyzing' })
        .where(eq(claims.id, claimId));
      
      // Import extractTextFromImage from orchestration
      const { extractTextFromImage } = await import('./orchestration');
      
      // Extract text from image
      const extractedText = await extractTextFromImage(rawInput);
      
      if (!extractedText || extractedText.length < 10) {
        throw new Error('Insufficient text extracted from image');
      }
      
      // Store OCR result and use it as the claim text
      await db.update(claims)
        .set({ 
          ocrText: extractedText,
          normalizedText: extractedText
        })
        .where(eq(claims.id, claimId));
      
      claimText = extractedText;
      console.log(`[Processing] Extracted ${extractedText.length} chars from image for claim ${claimId}`);
    } else {
      // Update status to analyzing
      processingStatus.set(claimId, { status: 'analyzing' });
      await db.update(claims)
        .set({ processingStatus: 'analyzing' })
        .where(eq(claims.id, claimId));
    }
    
    // Update status to searching
    processingStatus.set(claimId, { status: 'searching' });
    await db.update(claims)
      .set({ processingStatus: 'searching' })
      .where(eq(claims.id, claimId));
    
    // Run AI orchestration with extracted text (or original text for text/url inputs)
    const result = await orchestrateFactCheck(claimId, claimText, inputType, excludeSocial);
    
    // Update status to verifying
    processingStatus.set(claimId, { status: 'verifying' });
    await db.update(claims)
      .set({ processingStatus: 'verifying' })
      .where(eq(claims.id, claimId));
    
    // Store verdict
    const [storedVerdict] = await db.insert(verdicts).values({
      claimId,
      label: result.verdict.label,
      fisScore: result.verdict.fisScore,
      confidence: result.verdict.confidence,
      rationale: result.verdict.rationale,
      rationaleId: result.verdict.rationaleId,
      evidenceCoverage: result.verdict.evidenceCoverage,
      stanceConsistency: result.verdict.stanceConsistency,
      temporalFit: result.verdict.temporalFit,
      provenance: result.verdict.provenance,
      sourceQuality: result.verdict.sourceQuality,
      decidedAt: new Date()
    }).returning();
    
    // Store citations
    if (result.citationIds.length > 0) {
      await db.insert(citations).values(
        result.citationIds.map((snapshotId, index) => ({
          verdictId: storedVerdict.id,
          snapshotId,
          quote: `Evidence citation ${index + 1}`,
          orderIndex: index
        }))
      );
    }
    
    // Update claim status to complete
    await db.update(claims)
      .set({ processingStatus: 'complete' })
      .where(eq(claims.id, claimId));
    
    // Update status to complete
    processingStatus.set(claimId, { status: 'complete' });
    
    console.log(`[Processing] Completed fact-check for claim ${claimId}: ${result.verdict.label}`);
    
    // Clean up after 5 minutes
    setTimeout(() => {
      processingStatus.delete(claimId);
    }, 5 * 60 * 1000);
    
  } catch (error) {
    console.error('Processing error:', error);
    
    // Update database status
    await db.update(claims)
      .set({ processingStatus: 'failed' })
      .where(eq(claims.id, claimId));
    
    processingStatus.set(claimId, { 
      status: 'failed', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
}