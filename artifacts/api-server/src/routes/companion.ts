import { Router } from "express";
import { db } from "@workspace/db";
import { conversationsTable, messagesTable, profilesTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { CreateConversationBody, SendMessageBody, SendMessageParams, GetConversationMessagesParams } from "@workspace/api-zod";

const router = Router();

const AI_RESPONSES = [
  "Thank you for sharing that. It sounds like you're carrying a significant weight right now. Would you like to talk more about what's been on your mind lately?",
  "I hear you. These feelings are valid, and it's important that you're paying attention to them. Can you tell me more about when you first started feeling this way?",
  "That's a meaningful observation. Patterns in our thoughts and behaviours can tell us a lot about our emotional state. Have you noticed any changes in your sleep or daily routines?",
  "I want to make sure I understand what you're experiencing. It sounds like the pressure has been building over time. What does a typical day look like for you at the moment?",
  "You're not alone in feeling this way — many people go through similar periods. What you're feeling makes sense given everything you've described. What kind of support would feel most helpful right now?",
  "It's really good that you're talking about this. Sometimes just putting words to our experiences can create a little distance from them. Is there one thing, however small, that has felt okay recently?",
  "I notice you mentioned feeling isolated. That can be one of the harder experiences to sit with. Are there people in your life you feel you could reach out to?",
  "Your insight into your own emotional patterns is clear. That kind of self-awareness is genuinely valuable. Based on what you've shared, I'd like to gently explore what support structures might help.",
];

router.get("/companion/conversations", async (req, res) => {
  try {
    const conversations = await db
      .select({
        id: conversationsTable.id,
        title: conversationsTable.title,
        profileId: conversationsTable.profileId,
        profileName: profilesTable.name,
        createdAt: conversationsTable.createdAt,
        lastMessageAt: conversationsTable.lastMessageAt,
        messageCount: conversationsTable.messageCount,
      })
      .from(conversationsTable)
      .leftJoin(profilesTable, eq(conversationsTable.profileId, profilesTable.id))
      .orderBy(sql`${conversationsTable.lastMessageAt} DESC`);

    res.json(
      conversations.map((c) => ({
        ...c,
        profileName: c.profileName ?? null,
        createdAt: c.createdAt.toISOString(),
        lastMessageAt: c.lastMessageAt.toISOString(),
      }))
    );
  } catch (err) {
    req.log.error({ err }, "Failed to list conversations");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/companion/conversations", async (req, res) => {
  const parsed = CreateConversationBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid request body" });

  try {
    const [conversation] = await db
      .insert(conversationsTable)
      .values({
        title: parsed.data.title,
        profileId: parsed.data.profileId ?? null,
      })
      .returning();

    res.status(201).json({
      ...conversation,
      profileName: null,
      createdAt: conversation.createdAt.toISOString(),
      lastMessageAt: conversation.lastMessageAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to create conversation");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/companion/conversations/:id/messages", async (req, res) => {
  const parsed = GetConversationMessagesParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) return res.status(400).json({ error: "Invalid id" });

  try {
    const messages = await db
      .select()
      .from(messagesTable)
      .where(eq(messagesTable.conversationId, parsed.data.id))
      .orderBy(sql`${messagesTable.createdAt} ASC`);

    res.json(messages.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() })));
  } catch (err) {
    req.log.error({ err }, "Failed to get messages");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/companion/conversations/:id/messages", async (req, res) => {
  const paramsParsed = SendMessageParams.safeParse({ id: Number(req.params.id) });
  const bodyParsed = SendMessageBody.safeParse(req.body);
  if (!paramsParsed.success || !bodyParsed.success) {
    return res.status(400).json({ error: "Invalid request" });
  }

  try {
    const [userMessage] = await db
      .insert(messagesTable)
      .values({ conversationId: paramsParsed.data.id, role: "user", content: bodyParsed.data.content })
      .returning();

    const aiContent = AI_RESPONSES[Math.floor(Math.random() * AI_RESPONSES.length)];
    const [assistantMessage] = await db
      .insert(messagesTable)
      .values({ conversationId: paramsParsed.data.id, role: "assistant", content: aiContent })
      .returning();

    await db
      .update(conversationsTable)
      .set({
        lastMessageAt: new Date(),
        messageCount: sql`${conversationsTable.messageCount} + 2`,
      })
      .where(eq(conversationsTable.id, paramsParsed.data.id));

    res.status(201).json({
      userMessage: { ...userMessage, createdAt: userMessage.createdAt.toISOString() },
      assistantMessage: { ...assistantMessage, createdAt: assistantMessage.createdAt.toISOString() },
    });
  } catch (err) {
    req.log.error({ err }, "Failed to send message");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
