import { Router } from "express";
import { db } from "@workspace/db";
import { profilesTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { CreateProfileBody, UpdateProfileBody, UpdateProfileParams, DeleteProfileParams, GetProfileParams } from "@workspace/api-zod";
import { activityTable } from "@workspace/db";

const router = Router();

router.get("/profiles", async (req, res) => {
  try {
    const profiles = await db.select().from(profilesTable).orderBy(sql`${profilesTable.createdAt} DESC`);
    res.json(
      profiles.map((p) => ({
        ...p,
        createdAt: p.createdAt.toISOString(),
        lastAnalysedAt: p.lastAnalysedAt.toISOString(),
        bio: p.bio ?? null,
        avatarUrl: p.avatarUrl ?? null,
      }))
    );
  } catch (err) {
    req.log.error({ err }, "Failed to list profiles");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/profiles", async (req, res) => {
  const parsed = CreateProfileBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid request body" });
  }
  const { name, platform, handle, bio } = parsed.data;
  try {
    const [profile] = await db
      .insert(profilesTable)
      .values({ name, platform, handle, bio: bio ?? null })
      .returning();
    await db.insert(activityTable).values({
      type: "profile_created",
      description: `New profile added: ${name} (${handle}) on ${platform}`,
    });
    res.status(201).json({
      ...profile,
      createdAt: profile.createdAt.toISOString(),
      lastAnalysedAt: profile.lastAnalysedAt.toISOString(),
      bio: profile.bio ?? null,
      avatarUrl: profile.avatarUrl ?? null,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to create profile");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/profiles/:id", async (req, res) => {
  const parsed = GetProfileParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) return res.status(400).json({ error: "Invalid id" });
  try {
    const [profile] = await db.select().from(profilesTable).where(eq(profilesTable.id, parsed.data.id));
    if (!profile) return res.status(404).json({ error: "Not found" });
    res.json({
      ...profile,
      createdAt: profile.createdAt.toISOString(),
      lastAnalysedAt: profile.lastAnalysedAt.toISOString(),
      bio: profile.bio ?? null,
      avatarUrl: profile.avatarUrl ?? null,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get profile");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/profiles/:id", async (req, res) => {
  const paramsParsed = UpdateProfileParams.safeParse({ id: Number(req.params.id) });
  const bodyParsed = UpdateProfileBody.safeParse(req.body);
  if (!paramsParsed.success || !bodyParsed.success) {
    return res.status(400).json({ error: "Invalid request" });
  }
  try {
    const [profile] = await db
      .update(profilesTable)
      .set(bodyParsed.data)
      .where(eq(profilesTable.id, paramsParsed.data.id))
      .returning();
    if (!profile) return res.status(404).json({ error: "Not found" });
    res.json({
      ...profile,
      createdAt: profile.createdAt.toISOString(),
      lastAnalysedAt: profile.lastAnalysedAt.toISOString(),
      bio: profile.bio ?? null,
      avatarUrl: profile.avatarUrl ?? null,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to update profile");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/profiles/:id", async (req, res) => {
  const parsed = DeleteProfileParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) return res.status(400).json({ error: "Invalid id" });
  try {
    await db.delete(profilesTable).where(eq(profilesTable.id, parsed.data.id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete profile");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
