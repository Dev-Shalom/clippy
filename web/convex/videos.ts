import { getAuthUserId } from "@convex-dev/auth/server";
import { mutationGeneric, queryGeneric } from "convex/server";
import { ConvexError, v } from "convex/values";
import { ALLOWED_LENGTHS, FREE_TRIAL_CREDITS, LAUNCH_STYLES, LAUNCH_VOICES, computeCreditCost } from "./config";

const STYLE_MAP = new Map<string, (typeof LAUNCH_STYLES)[number]>(
  LAUNCH_STYLES.map((s) => [s.slug, s])
);
const VOICE_MAP = new Map<string, (typeof LAUNCH_VOICES)[number]>(
  LAUNCH_VOICES.map((item) => [item.slug, item])
);

export const listMyVideos = queryGeneric({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const user = (await ctx.db.get(userId)) as { suspended?: boolean } | null;
    if (!user || user.suspended) return [];

    const rows = await ctx.db
      .query("videos")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const seen = new Set<string>();
    return rows
      .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
      .filter((row) => {
        const key = `${row.topic.trim().toLowerCase()}|${row.lengthSeconds}|${row.status}|${Math.floor((row.createdAt ?? 0) / 60000)}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 25)
      .map((row) => ({
        id: row._id,
        topic: row.topic,
        lengthSeconds: row.lengthSeconds,
        status: row.status,
        creditCost: row.creditCost,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      }));
  },
});

export const createFreeDraft = mutationGeneric({
  args: {
    topic: v.string(),
    styleSlug: v.string(),
    voiceSlug: v.string(),
    lengthSeconds: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new ConvexError("Sign in to save a draft video.");
    }

    const user = (await ctx.db.get(userId)) as {
      suspended?: boolean;
      tier?: "free" | "paid" | "dev";
    } | null;
    if (!user || user.suspended) {
      throw new ConvexError("This account cannot create drafts.");
    }

    const topic = args.topic.trim().slice(0, 180);
    if (!topic) {
      throw new ConvexError("Enter a topic before generating a draft.");
    }

    const style = STYLE_MAP.get(args.styleSlug.trim().toLowerCase());
    if (!style) {
      throw new ConvexError("Choose one of the launch styles.");
    }

    const voice = VOICE_MAP.get(args.voiceSlug.trim().toLowerCase());
    if (!voice) {
      throw new ConvexError("Choose one of the launch voices.");
    }

    if (!(ALLOWED_LENGTHS as readonly number[]).includes(args.lengthSeconds)) {
      throw new ConvexError("Choose a supported video length.");
    }

    // Ensure catalog rows exist for foreign key references when saving to Convex
    let styleRow = await ctx.db
      .query("styles")
      .withIndex("by_slug", (q) => q.eq("slug", style.slug))
      .unique();
    if (!styleRow) {
      const styleId = await ctx.db.insert("styles", {
        ...style,
        palette: [...style.palette],
      });
      styleRow = await ctx.db.get(styleId);
    }

    let voiceRow = await ctx.db
      .query("voices")
      .withIndex("by_slug", (q) => q.eq("slug", voice.slug))
      .unique();
    if (!voiceRow) {
      const voiceId = await ctx.db.insert("voices", { ...voice });
      voiceRow = await ctx.db.get(voiceId);
    }

    const estimate = computeCreditCost({
      lengthSeconds: args.lengthSeconds,
      creditMultiplier: style.creditMultiplier,
      premiumVoice: voice.premium,
    });

    // Enforce credits so free-tier provider quotas stay protected.
    // Dev tier bypasses; everyone else needs balance >= cost, deducted
    // atomically in this mutation with a ledger row.
    const isDev = user.tier === "dev";
    if (!isDev) {
      const ledgerRows = await ctx.db
        .query("creditLedger")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect();
      let balance = ledgerRows.reduce(
        (sum, row) => sum + (typeof row.delta === "number" ? row.delta : 0),
        0
      );
      if (ledgerRows.length === 0) {
        await ctx.db.insert("creditLedger", {
          userId,
          delta: FREE_TRIAL_CREDITS,
          reason: "free_beta_grant",
          createdAt: Date.now(),
        });
        balance = FREE_TRIAL_CREDITS;
      }
      if (balance < estimate.totalCredits) {
        throw new ConvexError(
          `Not enough credits: this draft costs ${estimate.totalCredits}, you have ${Math.max(0, balance)}.`
        );
      }
    }

    const now = Date.now();
    const videoId = await ctx.db.insert("videos", {
      userId,
      topic,
      styleId: styleRow!._id,
      voiceId: voiceRow!._id,
      lengthSeconds: args.lengthSeconds,
      status: "ready",
      creditCost: estimate.totalCredits,
      createdAt: now,
      updatedAt: now,
    });

    if (!isDev) {
      await ctx.db.insert("creditLedger", {
        userId,
        delta: -estimate.totalCredits,
        reason: "draft_created",
        videoId,
        createdAt: now,
      });
    }

    return {
      id: videoId,
      creditCost: estimate.totalCredits,
      status: "ready",
    };
  },
});

export const approveDraft = mutationGeneric({
  args: {
    videoId: v.id("videos"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new ConvexError("Sign in to approve a draft.");
    }

    const row = (await ctx.db.get(args.videoId)) as {
      _id: typeof args.videoId;
      userId: typeof userId;
      status: string;
    } | null;

    if (!row || row.userId !== userId) {
      throw new ConvexError("Draft not found.");
    }

    await ctx.db.patch(row._id, {
      status: "approved",
      updatedAt: Date.now(),
    });

    return { ok: true };
  },
});

export const recordPipelineRun = mutationGeneric({
  args: {
    videoId: v.id("videos"),
    steps: v.array(
      v.object({
        step: v.string(),
        attempts: v.number(),
        log: v.string(),
        startedAt: v.number(),
        finishedAt: v.optional(v.number()),
      })
    ),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new ConvexError("Sign in to log pipeline steps.");
    }

    const row = (await ctx.db.get(args.videoId)) as {
      _id: typeof args.videoId;
      userId: typeof userId;
    } | null;

    if (!row || row.userId !== userId) {
      throw new ConvexError("Draft not found.");
    }

    const safeSteps = args.steps.slice(0, 10);
    for (const s of safeSteps) {
      await ctx.db.insert("jobs", {
        videoId: row._id,
        step: s.step.trim().slice(0, 40),
        attempts: Math.max(1, Math.min(20, Math.floor(s.attempts))),
        log: s.log.trim().slice(0, 500),
        startedAt: s.startedAt,
        finishedAt: s.finishedAt,
      });
    }

    return { ok: true, count: safeSteps.length };
  },
});

export const getVideoJobs = queryGeneric({
  args: {
    videoId: v.id("videos"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const row = (await ctx.db.get(args.videoId)) as {
      _id: typeof args.videoId;
      userId: typeof userId;
    } | null;
    if (!row || row.userId !== userId) return [];

    const jobs = await ctx.db
      .query("jobs")
      .withIndex("by_video", (q) => q.eq("videoId", args.videoId))
      .collect();

    return jobs
      .sort((a, b) => (a.startedAt ?? 0) - (b.startedAt ?? 0))
      .map((j) => ({
        id: j._id,
        step: j.step,
        attempts: j.attempts,
        log: j.log,
        startedAt: j.startedAt,
        finishedAt: j.finishedAt,
      }));
  },
});

