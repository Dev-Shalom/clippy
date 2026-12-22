import { getAuthUserId } from "@convex-dev/auth/server";
import { mutationGeneric, queryGeneric } from "convex/server";
import { ConvexError, v } from "convex/values";
import { ALLOWED_LENGTHS, LAUNCH_STYLES, LAUNCH_VOICES } from "./config";

const ALLOWED_STYLE_SLUGS = new Set<string>(LAUNCH_STYLES.map((s) => s.slug));
const ALLOWED_VOICE_SLUGS = new Set<string>(LAUNCH_VOICES.map((s) => s.slug));

export const currentUser = queryGeneric({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const user = (await ctx.db.get(userId)) as {
      _id: string;
      email?: string;
      name?: string;
      image?: string;
      role?: "user" | "admin";
      tier?: "free" | "paid" | "dev";
      suspended?: boolean;
      authProvider?: "google" | "password" | "linked";
      createdAt?: number;
    } | null;

    if (!user || user.suspended) return null;

    const ledgerRows = await ctx.db
      .query("creditLedger")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const creditBalance = ledgerRows.reduce(
      (sum, row) => sum + (typeof row.delta === "number" ? row.delta : 0),
      0
    );

    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    return {
      id: user._id,
      email: user.email ?? "",
      name: user.name ?? "",
      image: user.image ?? null,
      role: user.role ?? "user",
      tier: user.tier ?? "free",
      authProvider: user.authProvider ?? "password",
      creditBalance: user.tier === "dev" ? null : Math.max(0, creditBalance),
      hasProfile: Boolean(profile),
    };
  },
});

export const getMyProfile = queryGeneric({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const user = (await ctx.db.get(userId)) as { suspended?: boolean } | null;
    if (!user || user.suspended) return null;

    const profile = (await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique()) as {
      niche: string;
      audience: string;
      tone: string;
      defaultLengthSeconds: number;
      frequency: string;
      defaultStyleSlug?: string;
      defaultVoiceSlug?: string;
      updatedAt: number;
    } | null;

    if (!profile) return null;

    return {
      niche: profile.niche,
      audience: profile.audience,
      tone: profile.tone,
      defaultLengthSeconds: profile.defaultLengthSeconds,
      frequency: profile.frequency,
      defaultStyleSlug: profile.defaultStyleSlug ?? LAUNCH_STYLES[0].slug,
      defaultVoiceSlug: profile.defaultVoiceSlug ?? LAUNCH_VOICES[0].slug,
      updatedAt: profile.updatedAt,
    };
  },
});

export const saveProfile = mutationGeneric({
  args: {
    niche: v.string(),
    audience: v.string(),
    tone: v.string(),
    defaultLengthSeconds: v.number(),
    frequency: v.string(),
    defaultStyleSlug: v.optional(v.string()),
    defaultVoiceSlug: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new ConvexError("Sign in to save your channel profile.");
    }

    const user = (await ctx.db.get(userId)) as { suspended?: boolean } | null;
    if (!user || user.suspended) {
      throw new ConvexError("This account cannot update settings.");
    }

    const niche = args.niche.trim().slice(0, 120);
    const audience = args.audience.trim().slice(0, 120);
    const tone = args.tone.trim().slice(0, 80);
    const frequency = args.frequency.trim().slice(0, 80);

    if (!niche || !audience || !tone || !frequency) {
      throw new ConvexError("Fill in every field before continuing.");
    }

    if (
      !(ALLOWED_LENGTHS as readonly number[]).includes(args.defaultLengthSeconds)
    ) {
      throw new ConvexError("Choose one of the supported video lengths.");
    }

    const defaultStyleSlug = (
      args.defaultStyleSlug?.trim().toLowerCase() ?? LAUNCH_STYLES[0].slug
    );
    if (!ALLOWED_STYLE_SLUGS.has(defaultStyleSlug)) {
      throw new ConvexError("Choose one of the supported launch styles.");
    }

    const defaultVoiceSlug = (
      args.defaultVoiceSlug?.trim().toLowerCase() ?? LAUNCH_VOICES[0].slug
    );
    if (!ALLOWED_VOICE_SLUGS.has(defaultVoiceSlug)) {
      throw new ConvexError("Choose one of the supported voices.");
    }

    const existing = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    const payload = {
      userId,
      niche,
      audience,
      tone,
      defaultLengthSeconds: args.defaultLengthSeconds,
      frequency,
      defaultStyleSlug,
      defaultVoiceSlug,
      updatedAt: Date.now(),
    };

    if (existing) {
      await ctx.db.patch(existing._id, payload);
      return existing._id;
    }

    return await ctx.db.insert("profiles", payload);
  },
});
