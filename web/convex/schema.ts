import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  ...authTables,

  users: defineTable({
    name: v.optional(v.string()),
    image: v.optional(v.string()),
    email: v.optional(v.string()),
    emailVerificationTime: v.optional(v.number()),
    phone: v.optional(v.string()),
    phoneVerificationTime: v.optional(v.number()),
    isAnonymous: v.optional(v.boolean()),
    // Clipply application fields
    role: v.optional(v.union(v.literal("user"), v.literal("admin"))),
    tier: v.optional(v.union(v.literal("free"), v.literal("paid"), v.literal("dev"))),
    suspended: v.optional(v.boolean()),
    authProvider: v.optional(v.union(v.literal("google"), v.literal("password"), v.literal("linked"))),
    createdAt: v.optional(v.number()),
  })
    .index("email", ["email"])
    .index("by_role", ["role"]),

  profiles: defineTable({
    userId: v.id("users"),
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
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),

  youtubeConnections: defineTable({
    userId: v.id("users"),
    channelId: v.string(),
    channelTitle: v.optional(v.string()),
    encryptedRefreshToken: v.string(),
    connectedAt: v.number(),
  }).index("by_user", ["userId"]),

  styles: defineTable({
    slug: v.string(),
    name: v.string(),
    previewImage: v.string(),
    imagePromptTemplate: v.string(),
    palette: v.array(v.string()),
    subtitleStyle: v.string(),
    creditMultiplier: v.number(),
    active: v.boolean(),
  }).index("by_slug", ["slug"]),

  voices: defineTable({
    slug: v.string(),
    name: v.string(),
    tone: v.string(),
    provider: v.string(),
    providerVoiceId: v.string(),
    previewUrl: v.string(),
    premium: v.boolean(),
    active: v.boolean(),
  }).index("by_slug", ["slug"]),

  videos: defineTable({
    userId: v.id("users"),
    topic: v.string(),
    styleId: v.id("styles"),
    voiceId: v.id("voices"),
    lengthSeconds: v.number(),
    status: v.union(
      v.literal("queued"),
      v.literal("scripting"),
      v.literal("voicing"),
      v.literal("imaging"),
      v.literal("assembling"),
      v.literal("rendering"),
      v.literal("ready"),
      v.literal("approved"),
      v.literal("posting"),
      v.literal("posted"),
      v.literal("failed")
    ),
    creditCost: v.number(),
    assetUrls: v.optional(
      v.object({
        thumbnailUrl: v.optional(v.string()),
        videoUrl: v.optional(v.string()),
        audioUrl: v.optional(v.string()),
        subtitlesUrl: v.optional(v.string()),
      })
    ),
    youtubeVideoId: v.optional(v.string()),
    errorReason: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_status", ["status"]),

  jobs: defineTable({
    videoId: v.id("videos"),
    step: v.string(),
    attempts: v.number(),
    log: v.string(),
    startedAt: v.number(),
    finishedAt: v.optional(v.number()),
  }).index("by_video", ["videoId"]),

  creditLedger: defineTable({
    userId: v.id("users"),
    delta: v.number(),
    reason: v.string(),
    videoId: v.optional(v.id("videos")),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  subscriptions: defineTable({
    userId: v.id("users"),
    plan: v.union(v.literal("free"), v.literal("creator"), v.literal("studio")),
    status: v.union(v.literal("active"), v.literal("past_due"), v.literal("canceled")),
    amountKobo: v.number(),
    renewsAt: v.optional(v.number()),
    providerRef: v.optional(v.string()),
  }).index("by_user", ["userId"]),

  approvalTokens: defineTable({
    videoId: v.id("videos"),
    hash: v.string(),
    expiresAt: v.number(),
    usedAt: v.optional(v.number()),
  })
    .index("by_hash", ["hash"])
    .index("by_video", ["videoId"]),

  supportMessages: defineTable({
    userId: v.id("users"),
    body: v.string(),
    status: v.union(v.literal("open"), v.literal("resolved")),
    createdAt: v.number(),
  }).index("by_status", ["status"]),
});
