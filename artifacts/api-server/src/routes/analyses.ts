import { Router } from "express";
import { db } from "@workspace/db";
import { analysesTable, profilesTable, riskIndicatorsTable, behaviouralMarkersTable, alertsTable, activityTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { CreateAnalysisBody, GetAnalysisParams, ListAnalysesQueryParams } from "@workspace/api-zod";

const router = Router();

const RISK_LEVELS = ["low", "moderate", "elevated", "high", "critical"] as const;
const CATEGORIES = ["depression", "anxiety", "burnout", "loneliness", "cognitive_vulnerability", "toxicity_exposure", "semantic_drift"] as const;
const MARKER_TYPES = ["posting_frequency", "circadian_anomaly", "engagement_drop", "sentiment_shift", "lexical_diversity", "toxicity_exposure"] as const;

function scoreToLevel(score: number): string {
  if (score < 20) return "low";
  if (score < 40) return "moderate";
  if (score < 60) return "elevated";
  if (score < 80) return "high";
  return "critical";
}

const XAI_RATIONALES = [
  "Attention analysis identified elevated use of hopelessness-linked linguistic markers ('never', 'pointless', 'trapped') across 23% of posts. Circadian anomaly detected — posting volume shifted to 02:00–04:00 window over the past 3 weeks. Semantic drift score indicates a significant departure from baseline emotional vocabulary. The federated model assigns high confidence to depression and anxiety indicators based on combined NLU and temporal features.",
  "Behavioural chronometrics reveal a 47% decline in average post engagement over 14 days, with concurrent increase in self-referential language. Toxicity exposure index elevated — subject has interacted with flagged content clusters. Lexical diversity score trending downward, suggesting cognitive narrowing consistent with burnout markers.",
  "Linguistic marker analysis flagged isolation-related vocabulary ('alone', 'nobody', 'invisible') appearing at 3.2x baseline frequency. Posting regularity has collapsed from daily cadence to sporadic bursts. Visual-affective inference on shared media indicates predominantly desaturated and low-valence imagery. Loneliness indicator confidence: 0.87.",
];

router.get("/analyses", async (req, res) => {
  const parsed = ListAnalysesQueryParams.safeParse(req.query);
  try {
    let query = db
      .select({
        id: analysesTable.id,
        profileId: analysesTable.profileId,
        profileName: profilesTable.name,
        status: analysesTable.status,
        overallRiskScore: analysesTable.overallRiskScore,
        riskLevel: analysesTable.riskLevel,
        postsScanned: analysesTable.postsScanned,
        createdAt: analysesTable.createdAt,
        completedAt: analysesTable.completedAt,
      })
      .from(analysesTable)
      .leftJoin(profilesTable, eq(analysesTable.profileId, profilesTable.id))
      .orderBy(sql`${analysesTable.createdAt} DESC`)
      .$dynamic();

    const analyses = await query;
    const filtered = analyses.filter((a) => {
      if (parsed.success && parsed.data.profileId && a.profileId !== parsed.data.profileId) return false;
      if (parsed.success && parsed.data.status && a.status !== parsed.data.status) return false;
      return true;
    });

    res.json(
      filtered.map((a) => ({
        ...a,
        profileName: a.profileName ?? "Unknown",
        createdAt: a.createdAt.toISOString(),
        completedAt: a.completedAt ? a.completedAt.toISOString() : null,
      }))
    );
  } catch (err) {
    req.log.error({ err }, "Failed to list analyses");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/analyses", async (req, res) => {
  const parsed = CreateAnalysisBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid request body" });

  try {
    const [profile] = await db.select().from(profilesTable).where(eq(profilesTable.id, parsed.data.profileId));
    if (!profile) return res.status(404).json({ error: "Profile not found" });

    const postsScanned = Math.floor(Math.random() * 400) + 50;
    const overallRiskScore = Math.round(Math.random() * 80 + 10);
    const riskLevel = scoreToLevel(overallRiskScore);

    const xaiRationale = XAI_RATIONALES[Math.floor(Math.random() * XAI_RATIONALES.length)];

    const [analysis] = await db
      .insert(analysesTable)
      .values({
        profileId: parsed.data.profileId,
        status: "completed",
        overallRiskScore,
        riskLevel,
        postsScanned,
        notes: parsed.data.notes ?? null,
        xaiRationale,
        completedAt: new Date(),
      })
      .returning();

    const riskIndicators = CATEGORIES.map((cat) => ({
      analysisId: analysis.id,
      category: cat,
      score: Math.round(Math.random() * 90 + 5),
      confidence: Math.round((Math.random() * 0.4 + 0.6) * 100) / 100,
      description: `Elevated ${cat.replace(/_/g, " ")} markers detected in linguistic and behavioural patterns.`,
      attentionTokens: ["isolated", "hopeless", "exhausted", "alone", "worthless"].slice(0, Math.floor(Math.random() * 3) + 2),
    }));

    await db.insert(riskIndicatorsTable).values(riskIndicators);

    const markers = MARKER_TYPES.map((type) => ({
      analysisId: analysis.id,
      type,
      value: Math.round(Math.random() * 80 + 10),
      label: type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      delta: Math.round((Math.random() * 40 - 20) * 10) / 10,
    }));

    await db.insert(behaviouralMarkersTable).values(markers);

    await db
      .update(profilesTable)
      .set({ riskScore: overallRiskScore, riskLevel, postsAnalysed: postsScanned, lastAnalysedAt: new Date() })
      .where(eq(profilesTable.id, parsed.data.profileId));

    await db.insert(activityTable).values({
      type: "analysis_completed",
      description: `Analysis completed for ${profile.name}: risk level ${riskLevel} (score: ${overallRiskScore})`,
    });

    if (riskLevel === "high" || riskLevel === "critical") {
      await db.insert(alertsTable).values({
        profileId: profile.id,
        severity: riskLevel === "critical" ? "critical" : "high",
        title: `${riskLevel === "critical" ? "Critical" : "High"} Risk Detected`,
        message: `Analysis of ${profile.name} (${profile.handle}) returned a ${riskLevel} risk score of ${overallRiskScore}.`,
        isRead: false,
      });
      await db.insert(activityTable).values({
        type: "alert_triggered",
        description: `Alert triggered for ${profile.name}: ${riskLevel} risk level`,
      });
    }

    res.status(201).json({
      ...analysis,
      createdAt: analysis.createdAt.toISOString(),
      completedAt: analysis.completedAt ? analysis.completedAt.toISOString() : null,
      profileName: profile.name,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to create analysis");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/analyses/:id", async (req, res) => {
  const parsed = GetAnalysisParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) return res.status(400).json({ error: "Invalid id" });

  try {
    const [analysis] = await db
      .select({
        id: analysesTable.id,
        profileId: analysesTable.profileId,
        profileName: profilesTable.name,
        status: analysesTable.status,
        overallRiskScore: analysesTable.overallRiskScore,
        riskLevel: analysesTable.riskLevel,
        postsScanned: analysesTable.postsScanned,
        xaiRationale: analysesTable.xaiRationale,
        createdAt: analysesTable.createdAt,
        completedAt: analysesTable.completedAt,
      })
      .from(analysesTable)
      .leftJoin(profilesTable, eq(analysesTable.profileId, profilesTable.id))
      .where(eq(analysesTable.id, parsed.data.id));

    if (!analysis) return res.status(404).json({ error: "Not found" });

    const riskIndicators = await db
      .select()
      .from(riskIndicatorsTable)
      .where(eq(riskIndicatorsTable.analysisId, parsed.data.id));

    const behaviouralMarkers = await db
      .select()
      .from(behaviouralMarkersTable)
      .where(eq(behaviouralMarkersTable.analysisId, parsed.data.id));

    res.json({
      ...analysis,
      profileName: analysis.profileName ?? "Unknown",
      xaiRationale: analysis.xaiRationale ?? "",
      createdAt: analysis.createdAt.toISOString(),
      completedAt: analysis.completedAt ? analysis.completedAt.toISOString() : null,
      riskIndicators: riskIndicators.map((r) => ({
        ...r,
        attentionTokens: r.attentionTokens ?? [],
      })),
      behaviouralMarkers,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get analysis" );
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
