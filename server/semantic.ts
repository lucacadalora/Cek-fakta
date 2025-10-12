import { db } from './db';
import { claims } from '@shared/schema';
import { desc } from 'drizzle-orm';

export async function findSimilarClaims(inputText: string): Promise<Array<{
  claimId: string;
  similarity: number;
}>> {
  // For now, return empty array - will implement actual semantic search later
  // This would use embeddings and cosine similarity in production
  
  // Mock implementation for demonstration - using simple select to avoid relation issues
  const recentClaims = await db.select()
    .from(claims)
    .orderBy(desc(claims.createdAt))
    .limit(100);
  
  const similarities = recentClaims
    .map(claim => ({
      claimId: claim.id,
      // Simple text similarity for demo (replace with actual cosine similarity)
      similarity: calculateSimpleSimilarity(inputText, claim.normalizedText || claim.rawInput)
    }))
    .filter(s => s.similarity > 0.5)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 10);
  
  return similarities;
}

function calculateSimpleSimilarity(text1: string, text2: string): number {
  // Very basic similarity for demo - replace with proper embedding-based similarity
  const words1 = text1.toLowerCase().split(/\s+/);
  const words2 = text2.toLowerCase().split(/\s+/);
  
  const set1 = new Set(words1);
  const set2 = new Set(words2);
  
  const intersection = new Set([...set1].filter(x => set2.has(x)));
  const union = new Set([...set1, ...set2]);
  
  return intersection.size / union.size;
}