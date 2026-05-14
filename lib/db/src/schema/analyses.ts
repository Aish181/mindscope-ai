import { pgTable, text, serial, timestamp, real, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const analysesTable = pgTable("analyses", {
  id: serial("id").primaryKey(),
  profileId: integer("profile_id").notNull(),
  status: text("status").notNull().default("pending"),
  overallRiskScore: real("overall_risk_score").notNull().default(0),
  riskLevel: text("risk_level").notNull().default("low"),
  postsScanned: integer("posts_scanned").notNull().default(0),
  notes: text("notes"),
  xaiRationale: text("xai_rationale"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export const riskIndicatorsTable = pgTable("risk_indicators", {
  id: serial("id").primaryKey(),
  analysisId: integer("analysis_id").notNull(),
  category: text("category").notNull(),
  score: real("score").notNull(),
  confidence: real("confidence").notNull(),
  description: text("description").notNull(),
  attentionTokens: text("attention_tokens").array().notNull().default([]),
});

export const behaviouralMarkersTable = pgTable("behavioural_markers", {
  id: serial("id").primaryKey(),
  analysisId: integer("analysis_id").notNull(),
  type: text("type").notNull(),
  value: real("value").notNull(),
  label: text("label").notNull(),
  delta: real("delta"),
});

export const insertAnalysisSchema = createInsertSchema(analysesTable).omit({
  id: true,
  createdAt: true,
  completedAt: true,
});
export type InsertAnalysis = z.infer<typeof insertAnalysisSchema>;
export type Analysis = typeof analysesTable.$inferSelect;
export type RiskIndicator = typeof riskIndicatorsTable.$inferSelect;
export type BehaviouralMarker = typeof behaviouralMarkersTable.$inferSelect;
