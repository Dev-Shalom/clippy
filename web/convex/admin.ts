import { getAuthUserId } from "@convex-dev/auth/server";
import { mutationGeneric, queryGeneric } from "convex/server";
import { ConvexError, v } from "convex/values";
import { LAUNCH_STYLES, LAUNCH_VOICES } from "./config";

function parseAdminAllowList(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
}

async function assertAdmin(ctx: {
  auth: unknown;
  db: { get: (id: any) => Promise<any> };
}) {
  const userId = await getAuthUserId(ctx as never);
  if (!userId) {
    throw new ConvexError("Sign in required.");
  }

  const user = (await ctx.db.get(userId)) as {
    _id: typeof userId;
    email?: string;
    role?: "user" | "admin";
    tier?: "free" | "paid" | "dev";
    suspended?: boolean;
    authProvider?: "google" | "password" | "linked";
    emailVerificationTime?: number;
  } | null;

  if (!user || user.suspended) {
    throw new ConvexError("Admin access denied.");
  }

  const allowList = parseAdminAllowList();
  const normalizedEmail = (user.email ?? "").trim().toLowerCase();
  const onAllowList =
    allowList.length > 0 && Boolean(normalizedEmail) && allowList.includes(normalizedEmail);
  const hasVerifiedIdentity =
    Boolean(user.emailVerificationTime) ||
    user.authProvider === "google" ||
    user.authProvider === "linked";

  // Fail closed unless email is explicitly listed in ADMIN_EMAILS and either
  // verified via Google OAuth or already assigned role === "admin".
  if (!onAllowList || (!hasVerifiedIdentity && user.role !== "admin")) {
    throw new ConvexError("Admin access denied.");
  }

  return { adminId: userId, adminUser: user };
}

export const getOverview = queryGeneric({
  args: {},
  handler: async (ctx) => {
    const { adminId } = await assertAdmin(ctx);

    const [users, videos, jobs, ledger] = await Promise.all([
      ctx.db.query("users").collect(),
      ctx.db.query("videos").collect(),
      ctx.db.query("jobs").collect(),
      ctx.db.query("creditLedger").collect(),
    ]);

    const balanceByUser = new Map<string, number>();
    for (const row of ledger) {
      const key = String(row.userId);
      const prev = balanceByUser.get(key) ?? 0;
      balanceByUser.set(key, prev + (typeof row.delta === "number" ? row.delta : 0));
    }

    const emailByUser = new Map<string, string>();
    for (const u of users) {
      emailByUser.set(String(u._id), u.email ?? "unknown");
    }

    const recentUsers = users
      .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
      .slice(0, 50)
      .map((u) => ({
        id: u._id,
        email: u.email ?? "",
        name: u.name ?? "",
        role: u.role ?? "user",
        tier: u.tier ?? "free",
        suspended: Boolean(u.suspended),
        authProvider: u.authProvider ?? "password",
        createdAt: u.createdAt ?? 0,
        creditBalance: Math.max(0, balanceByUser.get(String(u._id)) ?? 0),
        isSelf: String(u._id) === String(adminId),
      }));

    const recentVideos = videos
      .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
      .slice(0, 30)
      .map((vid) => ({
        id: vid._id,
        topic: vid.topic,
        lengthSeconds: vid.lengthSeconds,
        status: vid.status,
        creditCost: vid.creditCost,
        ownerEmail: emailByUser.get(String(vid.userId)) ?? "unknown",
        createdAt: vid.createdAt,
      }));

    const recentJobs = jobs
      .sort((a, b) => (b.startedAt ?? 0) - (a.startedAt ?? 0))
      .slice(0, 25)
      .map((j) => ({
        id: j._id,
        videoId: j.videoId,
        step: j.step,
        attempts: j.attempts,
        log: j.log,
        startedAt: j.startedAt,
        finishedAt: j.finishedAt,
      }));

    return {
      stats: {
        totalUsers: users.length,
        totalVideos: videos.length,
        approvedVideos: videos.filter((vid) => vid.status === "approved" || vid.status === "posted").length,
        devUsers: users.filter((u) => u.tier === "dev").length,
      },
      users: recentUsers,
      videos: recentVideos,
      jobs: recentJobs,
    };
  },
});

export const setUserTier = mutationGeneric({
  args: {
    userId: v.id("users"),
    tier: v.union(v.literal("free"), v.literal("paid"), v.literal("dev")),
  },
  handler: async (ctx, args) => {
    await assertAdmin(ctx);
    const target = await ctx.db.get(args.userId);
    if (!target) {
      throw new ConvexError("User not found.");
    }
    await ctx.db.patch(args.userId, { tier: args.tier });
    return { ok: true };
  },
});

export const setUserSuspended = mutationGeneric({
  args: {
    userId: v.id("users"),
    suspended: v.boolean(),
  },
  handler: async (ctx, args) => {
    const { adminId } = await assertAdmin(ctx);
    if (String(args.userId) === String(adminId)) {
      throw new ConvexError("You cannot suspend your own admin account.");
    }
    const target = await ctx.db.get(args.userId);
    if (!target) {
      throw new ConvexError("User not found.");
    }
    await ctx.db.patch(args.userId, { suspended: args.suspended });
    return { ok: true };
  },
});

export const grantCredits = mutationGeneric({
  args: {
    userId: v.id("users"),
    delta: v.number(),
    reason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await assertAdmin(ctx);
    const target = await ctx.db.get(args.userId);
    if (!target) {
      throw new ConvexError("User not found.");
    }
    const boundedDelta = Math.trunc(args.delta);
    if (boundedDelta === 0 || boundedDelta < -500 || boundedDelta > 500) {
      throw new ConvexError("Credit adjustment must be between -500 and 500.");
    }
    await ctx.db.insert("creditLedger", {
      userId: args.userId,
      delta: boundedDelta,
      reason: (args.reason ?? "admin_adjustment").trim().slice(0, 80),
      createdAt: Date.now(),
    });
    return { ok: true };
  },
});

export const seedCatalogAsAdmin = mutationGeneric({
  args: {},
  handler: async (ctx) => {
    const { adminId } = await assertAdmin(ctx);
    // Keep role marked admin on owner record once verified through allow-list.
    await ctx.db.patch(adminId, { role: "admin" });

    let insertedStyles = 0;
    for (const style of LAUNCH_STYLES) {
      const existing = await ctx.db
        .query("styles")
        .withIndex("by_slug", (q) => q.eq("slug", style.slug))
        .unique();
      if (!existing) {
        await ctx.db.insert("styles", {
          ...style,
          palette: [...style.palette],
        });
        insertedStyles += 1;
      }
    }

    let insertedVoices = 0;
    for (const voice of LAUNCH_VOICES) {
      const existing = await ctx.db
        .query("voices")
        .withIndex("by_slug", (q) => q.eq("slug", voice.slug))
        .unique();
      if (!existing) {
        await ctx.db.insert("voices", { ...voice });
        insertedVoices += 1;
      }
    }

    return { ok: true, insertedStyles, insertedVoices };
  },
});
