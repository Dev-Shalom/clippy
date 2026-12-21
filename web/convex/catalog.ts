import { mutationGeneric, queryGeneric } from "convex/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import { LAUNCH_STYLES, LAUNCH_VOICES } from "./config";

export const listStyles = queryGeneric({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("styles").collect();
    if (rows.length === 0) return LAUNCH_STYLES;
    return rows.filter((row) => row.active);
  },
});

export const listVoices = queryGeneric({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("voices").collect();
    if (rows.length === 0) return LAUNCH_VOICES;
    return rows.filter((row) => row.active);
  },
});

export const seedLaunchCatalog = mutationGeneric({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new ConvexError("Sign in as an admin to seed the catalog.");
    }
    const user = (await ctx.db.get(userId)) as {
      role?: "user" | "admin";
      email?: string;
    } | null;

    const allowList = (process.env.ADMIN_EMAILS ?? "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    const isAllowedAdmin =
      user?.role === "admin" &&
      Boolean(user.email) &&
      allowList.includes(user!.email!.toLowerCase());

    if (!isAllowedAdmin) {
      throw new ConvexError("Admin access required.");
    }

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
      }
    }

    for (const voice of LAUNCH_VOICES) {
      const existing = await ctx.db
        .query("voices")
        .withIndex("by_slug", (q) => q.eq("slug", voice.slug))
        .unique();
      if (!existing) {
        await ctx.db.insert("voices", { ...voice });
      }
    }

    return { ok: true };
  },
});
