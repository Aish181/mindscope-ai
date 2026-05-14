import { Router } from "express";
import { db } from "@workspace/db";
import { profilesTable, analysesTable, alertsTable, activityTable } from "@workspace/db";
import { sql, count, avg } from "drizzle-orm";

const router = Router();

router.get("/dashboard/summary", async (req, res) => {
  try {
    const [totalProfilesResult] = await db.select({ count: count() }).from(profilesTable);
    const [activeAlertsResult] = await db
      .select({ count: count() })
      .from(alertsTable)
      .where(sql`${alertsTable.isRead} = false`);
    const [analysesThisWeekResult] = await db
      .select({ count: count() })
      .from(analysesTable)
      .where(sql`${analysesTable.createdAt} >= NOW() - INTERVAL '7 days'`);
    const [avgRiskResult] = await db
      .select({ avg: avg(profilesTable.riskScore) })
      .from(profilesTable);
    const [criticalResult] = await db
      .select({ count: count() })
      .from(profilesTable)
      .where(sql`${profilesTable.riskLevel} = 'critical'`);

    const recentActivity = await db
      .select()
      .from(activityTable)
      .orderBy(sql`${activityTable.createdAt} DESC`)
      .limit(10);

    const riskDistribution = await db
      .select({ level: profilesTable.riskLevel, count: count() })
      .from(profilesTable)
      .groupBy(profilesTable.riskLevel);

    res.json({
      totalProfiles: totalProfilesResult.count,
      activeAlerts: activeAlertsResult.count,
      analysesThisWeek: analysesThisWeekResult.count,
      avgRiskScore: parseFloat(avgRiskResult.avg ?? "0"),
      criticalCount: criticalResult.count,
      recentActivity: recentActivity.map((a) => ({
        id: a.id,
        type: a.type,
        description: a.description,
        createdAt: a.createdAt.toISOString(),
      })),
      riskDistribution: riskDistribution.map((r) => ({
        level: r.level,
        count: r.count,
      })),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get dashboard summary");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
