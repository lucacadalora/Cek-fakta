import { sql, relations } from "drizzle-orm";
import { 
  pgTable, 
  text, 
  varchar, 
  timestamp, 
  real, 
  integer,
  boolean,
  pgEnum,
  jsonb,
  index
} from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// Enums
export const inputTypeEnum = pgEnum("input_type", ["url", "text", "image"]);
export const labelEnum = pgEnum("label", ["True", "Misleading", "Hoax", "Disinformation", "Unverified"]);
export const stanceEnum = pgEnum("stance", ["entail", "contradict", "unknown"]);
export const languageEnum = pgEnum("language", ["id", "en"]);
export const sourceTierEnum = pgEnum("source_tier", ["T0", "T1", "T2", "T3", "T4"]);
export const processingStatusEnum = pgEnum("processing_status", ["pending", "analyzing", "searching", "verifying", "complete", "failed"]);

// Claims table - stores all fact-check requests
export const claims = pgTable("claims", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  inputType: inputTypeEnum("input_type").notNull(),
  rawInput: text("raw_input").notNull(),
  normalizedText: text("normalized_text"),
  ocrText: text("ocr_text"), // From GPT-4.1 vision for images
  language: languageEnum("language").default("id"),
  imageUrl: text("image_url"), // For uploaded images
  excludeSocial: boolean("exclude_social").default(true),
  searchCount: integer("search_count").default(1),
  lastSearched: timestamp("last_searched").defaultNow(),
  processingStatus: processingStatusEnum("processing_status").default("pending"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
}, (table) => ({
  createdAtIdx: index("claim_created_at_idx").on(table.createdAt),
  statusIdx: index("claim_status_idx").on(table.processingStatus)
}));

// Sub-claims extracted from main claims
export const subclaims = pgTable("subclaims", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  claimId: varchar("claim_id").notNull().references(() => claims.id, { onDelete: "cascade" }),
  subclaimId: varchar("subclaim_id").notNull(), // SC1, SC2, etc.
  text: text("text").notNull(),
  who: text("who"),
  what: text("what"),
  where: text("where"),
  when: text("when"),
  createdAt: timestamp("created_at").notNull().defaultNow()
});

// Historical claim matches for caching
export const claimMatches = pgTable("claim_matches", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  originalClaimId: varchar("original_claim_id").notNull().references(() => claims.id),
  matchedClaimId: varchar("matched_claim_id").notNull().references(() => claims.id),
  similarityScore: real("similarity_score").notNull(), // 0-1
  createdAt: timestamp("created_at").notNull().defaultNow()
}, (table) => ({
  originalIdx: index("match_original_idx").on(table.originalClaimId),
  scoreIdx: index("match_score_idx").on(table.similarityScore)
}));

// Search queries planned by Grok
export const searchQueries = pgTable("search_queries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  claimId: varchar("claim_id").notNull().references(() => claims.id, { onDelete: "cascade" }),
  query: text("query").notNull(),
  language: languageEnum("language").default("en"),
  iteration: integer("iteration").default(1), // Discovery loop iteration
  createdAt: timestamp("created_at").notNull().defaultNow()
});

// Allowed domains for focused search
export const allowedDomains = pgTable("allowed_domains", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  claimId: varchar("claim_id").notNull().references(() => claims.id, { onDelete: "cascade" }),
  domain: text("domain").notNull(),
  tier: sourceTierEnum("tier").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow()
});

// Evidence sources (URLs fetched and archived)
export const snapshots = pgTable("snapshots", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  claimId: varchar("claim_id").notNull().references(() => claims.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  archivedUrl: text("archived_url"), // Wayback Machine URL
  sha256Hash: varchar("sha256_hash", { length: 64 }).notNull(),
  htmlContent: text("html_content"),
  extractedText: text("extracted_text"),
  title: text("title"),
  publisher: text("publisher"),
  publishedAt: timestamp("published_at"),
  sourceTier: sourceTierEnum("source_tier"),
  fetchedAt: timestamp("fetched_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow()
}, (table) => ({
  claimIdx: index("snapshot_claim_idx").on(table.claimId),
  urlIdx: index("snapshot_url_idx").on(table.url)
}));

// Evidence passages extracted from snapshots
export const evidence = pgTable("evidence", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  claimId: varchar("claim_id").notNull().references(() => claims.id, { onDelete: "cascade" }),
  snapshotId: varchar("snapshot_id").references(() => snapshots.id),
  subclaimId: varchar("subclaim_id").references(() => subclaims.id),
  passage: text("passage").notNull(),
  stance: stanceEnum("stance").notNull(),
  relevanceScore: real("relevance_score"), // BM25 similarity
  createdAt: timestamp("created_at").notNull().defaultNow()
}, (table) => ({
  claimIdx: index("evidence_claim_idx").on(table.claimId),
  stanceIdx: index("evidence_stance_idx").on(table.stance)
}));

// Final verdicts
export const verdicts = pgTable("verdicts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  claimId: varchar("claim_id").notNull().references(() => claims.id, { onDelete: "cascade" }),
  label: labelEnum("label").notNull(),
  fisScore: real("fis_score").notNull(), // 0-100
  confidence: real("confidence").notNull(), // 0-1
  rationale: text("rationale").notNull(),
  rationaleId: text("rationale_id"), // Indonesian translation
  // FIS component scores
  evidenceCoverage: real("evidence_coverage"),
  stanceConsistency: real("stance_consistency"),
  temporalFit: real("temporal_fit"),
  provenance: real("provenance"),
  sourceQuality: real("source_quality"),
  // Judge feedback
  faithful: boolean("faithful").default(true),
  coverageScore: real("coverage_score"),
  problems: jsonb("problems").$type<string[]>(),
  decidedAt: timestamp("decided_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow()
}, (table) => ({
  claimIdx: index("verdict_claim_idx").on(table.claimId),
  labelIdx: index("verdict_label_idx").on(table.label),
  scoreIdx: index("verdict_score_idx").on(table.fisScore)
}));

// Citations used in verdicts
export const citations = pgTable("citations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  verdictId: varchar("verdict_id").notNull().references(() => verdicts.id, { onDelete: "cascade" }),
  snapshotId: varchar("snapshot_id").references(() => snapshots.id),
  quote: text("quote").notNull(),
  orderIndex: integer("order_index").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow()
});

// User appeals/corrections
export const appeals = pgTable("appeals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  claimId: varchar("claim_id").notNull().references(() => claims.id),
  verdictId: varchar("verdict_id").references(() => verdicts.id),
  reason: text("reason").notNull(),
  supportingLinks: jsonb("supporting_links").$type<string[]>(),
  status: varchar("status", { length: 50 }).default("pending"),
  createdAt: timestamp("created_at").notNull().defaultNow()
});

// Analytics and trending
export const searchAnalytics = pgTable("search_analytics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  date: timestamp("date").notNull(),
  claimPattern: text("claim_pattern"),
  category: varchar("category", { length: 100 }),
  frequency: integer("frequency").default(1),
  averageFisScore: real("average_fis_score"),
  labelDistribution: jsonb("label_distribution").$type<Record<string, number>>(),
  geographicData: jsonb("geographic_data"),
  createdAt: timestamp("created_at").notNull().defaultNow()
}, (table) => ({
  dateIdx: index("analytics_date_idx").on(table.date),
  categoryIdx: index("analytics_category_idx").on(table.category)
}));

// Define relations
export const claimsRelations = relations(claims, ({ many, one }) => ({
  subclaims: many(subclaims),
  searchQueries: many(searchQueries),
  allowedDomains: many(allowedDomains),
  snapshots: many(snapshots),
  evidence: many(evidence),
  verdicts: many(verdicts),
  originalMatches: many(claimMatches, { relationName: "originalClaim" }),
  matchedTo: many(claimMatches, { relationName: "matchedClaim" }),
  appeals: many(appeals)
}));

export const subclaimsRelations = relations(subclaims, ({ one }) => ({
  claim: one(claims, {
    fields: [subclaims.claimId],
    references: [claims.id]
  })
}));

export const snapshotsRelations = relations(snapshots, ({ one, many }) => ({
  claim: one(claims, {
    fields: [snapshots.claimId],
    references: [claims.id]
  }),
  evidence: many(evidence),
  citations: many(citations)
}));

export const evidenceRelations = relations(evidence, ({ one }) => ({
  claim: one(claims, {
    fields: [evidence.claimId],
    references: [claims.id]
  }),
  snapshot: one(snapshots, {
    fields: [evidence.snapshotId],
    references: [snapshots.id]
  }),
  subclaim: one(subclaims, {
    fields: [evidence.subclaimId],
    references: [subclaims.id]
  })
}));

export const verdictsRelations = relations(verdicts, ({ one, many }) => ({
  claim: one(claims, {
    fields: [verdicts.claimId],
    references: [claims.id]
  }),
  citations: many(citations),
  appeals: many(appeals)
}));

export const citationsRelations = relations(citations, ({ one }) => ({
  verdict: one(verdicts, {
    fields: [citations.verdictId],
    references: [verdicts.id]
  }),
  snapshot: one(snapshots, {
    fields: [citations.snapshotId],
    references: [snapshots.id]
  })
}));

// Create schemas for validation
export const insertClaimSchema = createInsertSchema(claims).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

export const insertVerdictSchema = createInsertSchema(verdicts).omit({
  id: true,
  createdAt: true,
  decidedAt: true
});

export const insertAppealSchema = createInsertSchema(appeals).omit({
  id: true,
  createdAt: true
});

// Type exports
export type Claim = typeof claims.$inferSelect;
export type InsertClaim = z.infer<typeof insertClaimSchema>;
export type Subclaim = typeof subclaims.$inferSelect;
export type SearchQuery = typeof searchQueries.$inferSelect;
export type AllowedDomain = typeof allowedDomains.$inferSelect;
export type Snapshot = typeof snapshots.$inferSelect;
export type Evidence = typeof evidence.$inferSelect;
export type Verdict = typeof verdicts.$inferSelect;
export type InsertVerdict = z.infer<typeof insertVerdictSchema>;
export type Citation = typeof citations.$inferSelect;
export type Appeal = typeof appeals.$inferSelect;
export type InsertAppeal = z.infer<typeof insertAppealSchema>;
export type SearchAnalytic = typeof searchAnalytics.$inferSelect;
export type ClaimMatch = typeof claimMatches.$inferSelect;