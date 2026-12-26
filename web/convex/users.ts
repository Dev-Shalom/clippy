import { getAuthUserId } from "@convex-dev/auth/server";
import { mutationGeneric, queryGeneric } from "convex/server";
import { ConvexError, v } from "convex/values";
import { ALLOWED_LENGTHS, FREE_TRIAL_CREDITS, LAUNCH_STYLES, LAUNCH_VOICES } from "./config";

const ALLOWED_STYLE_SLUGS = new Set<string>(LAUNCH_STYLES.map((s) => s.slug));
const ALLOWED_VOICE_SLUGS = new Set<string>(LAUNCH_VOICES.map((s) => s.slug));

function cleanStringList(input: string[] | undefined, maxItems = 12, maxLen = 60): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of input) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim().slice(0, maxLen);
    const key = trimmed.toLowerCase();
    if (!trimmed || seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
    if (out.length >= maxItems) break;
  }
  return out;
}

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
      // Accounts created before the free grant existed have no ledger rows yet.
      // Show the promised beta balance; the grant row is written on profile save / first draft.
      creditBalance:
        user.tier === "dev"
          ? null
          : ledgerRows.length === 0
            ? FREE_TRIAL_CREDITS
            : Math.max(0, creditBalance),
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
      subTopics?: string[];
      contentGoal?: string;
      hookStyle?: string;
      endingStyle?: string;
      avoidTopics?: string[];
      inspirationNote?: string;
      narrationPace?: string;
      captionStyle?: string;
      preferredDeviceVoice?: string;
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
      subTopics: profile.subTopics ?? [],
      contentGoal: profile.contentGoal ?? "Grow subscribers",
      hookStyle: profile.hookStyle ?? "Question opener",
      endingStyle: profile.endingStyle ?? "Open loop",
      avoidTopics: profile.avoidTopics ?? [],
      inspirationNote: profile.inspirationNote ?? "",
      narrationPace: profile.narrationPace ?? "Balanced",
      captionStyle: profile.captionStyle ?? "Bold centered",
      preferredDeviceVoice: profile.preferredDeviceVoice ?? "",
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
    subTopics: v.optional(v.array(v.string())),
    contentGoal: v.optional(v.string()),
    hookStyle: v.optional(v.string()),
    endingStyle: v.optional(v.string()),
    avoidTopics: v.optional(v.array(v.string())),
    inspirationNote: v.optional(v.string()),
    narrationPace: v.optional(v.string()),
    captionStyle: v.optional(v.string()),
    preferredDeviceVoice: v.optional(v.string()),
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
      subTopics: cleanStringList(args.subTopics),
      contentGoal: (args.contentGoal ?? "Grow subscribers").trim().slice(0, 80),
      hookStyle: (args.hookStyle ?? "Question opener").trim().slice(0, 80),
      endingStyle: (args.endingStyle ?? "Open loop").trim().slice(0, 80),
      avoidTopics: cleanStringList(args.avoidTopics),
      inspirationNote: (args.inspirationNote ?? "").trim().slice(0, 320),
      narrationPace: (args.narrationPace ?? "Balanced").trim().slice(0, 60),
      captionStyle: (args.captionStyle ?? "Bold centered").trim().slice(0, 60),
      preferredDeviceVoice: (args.preferredDeviceVoice ?? "").trim().slice(0, 140),
      updatedAt: Date.now(),
    };

    const ledgerRows = await ctx.db
      .query("creditLedger")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    if (ledgerRows.length === 0) {
      await ctx.db.insert("creditLedger", {
        userId,
        delta: FREE_TRIAL_CREDITS,
        reason: "free_beta_grant",
        createdAt: Date.now(),
      });
    }

    if (existing) {
      await ctx.db.patch(existing._id, payload);
      return existing._id;
    }

    return await ctx.db.insert("profiles", payload);
  },
});


export const claimBetaCredits = mutationGeneric({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Sign in to claim beta credits.");
    const user = (await ctx.db.get(userId)) as { suspended?: boolean; tier?: string } | null;
    if (!user || user.suspended) throw new ConvexError("This account cannot claim credits.");
    const rows = await ctx.db.query("creditLedger").withIndex("by_user", (q) => q.eq("userId", userId)).collect();
    const balance = rows.reduce((sum, row) => sum + (typeof row.delta === "number" ? row.delta : 0), 0);
    // Only top up when the beta grant is exhausted, so this cannot be farmed
    // while a usable balance remains.
    if (user.tier !== "dev" && balance < 2) {
      await ctx.db.insert("creditLedger", { userId, delta: FREE_TRIAL_CREDITS, reason: "free_beta_topup", createdAt: Date.now() });
      return { balance: Math.max(0, balance) + FREE_TRIAL_CREDITS };
    }
    return { balance: Math.max(0, balance) };
  },
});
