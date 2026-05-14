import { Router } from "express";
import { db } from "@workspace/db";
import { alertsTable, profilesTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { MarkAlertReadParams, ListAlertsQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/alerts", async (req, res) => {
  const parsed = ListAlertsQueryParams.safeParse(req.query);
  try {
    const alerts = await db
      .select({
        id: alertsTable.id,
        profileId: alertsTable.profileId,
        profileName: profilesTable.name,
        severity: alertsTable.severity,
        title: alertsTable.title,
        message: alertsTable.message,
        isRead: alertsTable.isRead,
        createdAt: alertsTable.createdAt,
      })
      .from(alertsTable)
      .leftJoin(profilesTable, eq(alertsTable.profileId, profilesTable.id))
      .orderBy(sql`${alertsTable.createdAt} DESC`);

    const filtered = alerts.filter((a) => {
      if (parsed.success && parsed.data.unreadOnly === true && a.isRead) return false;
      return true;
    });

    res.json(
      filtered.map((a) => ({
        ...a,
        profileName: a.profileName ?? "Unknown",
        createdAt: a.createdAt.toISOString(),
      }))
    );
  } catch (err) {
    req.log.error({ err }, "Failed to list alerts");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/alerts/:id/read", async (req, res) => {
  const parsed = MarkAlertReadParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) return res.status(400).json({ error: "Invalid id" });

  try {
    const result = await db
      .select({
        id: alertsTable.id,
        profileId: alertsTable.profileId,
        profileName: profilesTable.name,
        severity: alertsTable.severity,
        title: alertsTable.title,
        message: alertsTable.message,
        isRead: alertsTable.isRead,
        createdAt: alertsTable.createdAt,
      })
      .from(alertsTable)
      .leftJoin(profilesTable, eq(alertsTable.profileId, profilesTable.id))
      .where(eq(alertsTable.id, parsed.data.id));

    if (!result[0]) return res.status(404).json({ error: "Not found" });

    await db.update(alertsTable).set({ isRead: true }).where(eq(alertsTable.id, parsed.data.id));

    res.json({
      ...result[0],
      isRead: true,
      profileName: result[0].profileName ?? "Unknown",
      createdAt: result[0].createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to mark alert as read");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
