import { Router } from "express";
import { GetEmotionalTrendsQueryParams, GetActivityHeatmapQueryParams, GetRiskBreakdownQueryParams } from "@workspace/api-zod";

const router = Router();

const RISK_CATEGORIES = [
  "depression", "anxiety", "burnout", "loneliness",
  "cognitive_vulnerability", "toxicity_exposure", "semantic_drift",
] as const;

const TREND_DESCRIPTIONS: Record<string, string> = {
  depression: "Hopelessness-linked language elevated above baseline across recent posts.",
  anxiety: "Uncertainty markers and future-negation patterns present at elevated frequency.",
  burnout: "Engagement collapse and cognitive narrowing indicators trending upward.",
  loneliness: "Isolation vocabulary appearing at 3.2x baseline frequency.",
  cognitive_vulnerability: "Lexical diversity declining, suggesting restricted thought patterns.",
  toxicity_exposure: "Subject has engaged with flagged content clusters above threshold.",
  semantic_drift: "Significant departure from baseline emotional vocabulary detected.",
};

router.get("/insights/trends", async (req, res) => {
  const parsed = GetEmotionalTrendsQueryParams.safeParse(req.query);
  const days = (parsed.success && parsed.data.days) ? parsed.data.days : 30;

  const points = [];
  const now = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split("T")[0];

    const overall = 30 + Math.sin(i / 7) * 15 + Math.random() * 10;
    points.push({
      date: dateStr,
      depression: Math.round(Math.max(0, Math.min(100, 25 + Math.sin(i / 5) * 20 + Math.random() * 15))),
      anxiety: Math.round(Math.max(0, Math.min(100, 35 + Math.cos(i / 6) * 18 + Math.random() * 12))),
      burnout: Math.round(Math.max(0, Math.min(100, 40 + Math.sin(i / 9) * 12 + Math.random() * 10))),
      loneliness: Math.round(Math.max(0, Math.min(100, 20 + Math.cos(i / 4) * 15 + Math.random() * 10))),
      overall: Math.round(Math.max(0, Math.min(100, overall))),
    });
  }

  res.json(points);
});

router.get("/insights/heatmap", async (req, res) => {
  const cells = [];
  for (let day = 0; day < 7; day++) {
    for (let hour = 0; hour < 24; hour++) {
      const isLateNight = hour >= 0 && hour <= 4;
      const isEvening = hour >= 20 && hour <= 23;
      const isWeekend = day === 0 || day === 6;
      const baseIntensity = isLateNight ? 0.6 : isEvening ? 0.5 : 0.2;
      const weekendBoost = isWeekend ? 0.2 : 0;
      const intensity = Math.min(1, baseIntensity + weekendBoost + Math.random() * 0.3);
      const postCount = Math.round(intensity * 12 + Math.random() * 4);
      cells.push({ dayOfWeek: day, hour, intensity: Math.round(intensity * 100) / 100, postCount });
    }
  }
  res.json(cells);
});

router.get("/insights/risk-breakdown", async (req, res) => {
  const parsed = GetRiskBreakdownQueryParams.safeParse(req.query);
  const profileId = (parsed.success && parsed.data.profileId) ? parsed.data.profileId : 1;

  const categories = RISK_CATEGORIES.map((cat) => ({
    category: cat,
    score: Math.round(Math.random() * 70 + 15),
    trend: (["improving", "stable", "worsening"] as const)[Math.floor(Math.random() * 3)],
    description: TREND_DESCRIPTIONS[cat] ?? `${cat} risk indicator analysis.`,
  }));

  res.json({ profileId, categories });
});

export default router;
