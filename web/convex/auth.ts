import Google from "@auth/core/providers/google";
import { Password } from "@convex-dev/auth/providers/Password";
import { convexAuth } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import { FREE_TRIAL_CREDITS, PASSWORD_MIN_LENGTH } from "./config";

function normalizeEmail(raw: unknown): string {
  if (typeof raw !== "string") {
    throw new ConvexError("Enter a valid email address.");
  }
  const email = raw.normalize("NFKC").trim().toLowerCase();
  if (
    !email ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    /[\u0000-\u001f\u007f]/.test(email)
  ) {
    throw new ConvexError("Enter a valid email address.");
  }
  return email;
}

function sanitizeImageUrl(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" ? parsed.toString() : undefined;
  } catch {
    return undefined;
  }
}

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
      profile(googleProfile) {
        const email = normalizeEmail(googleProfile.email);
        return {
          id: googleProfile.sub,
          email,
          name:
            typeof googleProfile.name === "string"
              ? googleProfile.name.trim().slice(0, 80)
              : undefined,
          image: sanitizeImageUrl(googleProfile.picture),
          emailVerified: Boolean(googleProfile.email_verified),
        };
      },
    }),
    Password({
      profile(params) {
        const email = normalizeEmail(params.email);
        const name =
          typeof params.name === "string"
            ? params.name.trim().slice(0, 80)
            : undefined;
        return {
          email,
          ...(name ? { name } : {}),
        };
      },
      validatePasswordRequirements(password) {
        if (typeof password !== "string" || password.length < PASSWORD_MIN_LENGTH) {
          throw new ConvexError(
            `Use a password with at least ${PASSWORD_MIN_LENGTH} characters.`
          );
        }
        if (password.length > 128) {
          throw new ConvexError("Password is too long.");
        }
      },
    }),
  ],
  signIn: {
    // Built-in per-account failed sign-in rate limiting
    maxFailedAttempsPerHour: 10,
  },
  callbacks: {
    async createOrUpdateUser(ctx, args) {
      const email = args.profile.email ? normalizeEmail(args.profile.email) : undefined;
      const incomingName =
        typeof args.profile.name === "string" && args.profile.name.trim()
          ? args.profile.name.trim().slice(0, 80)
          : undefined;
      const incomingImage = sanitizeImageUrl(args.profile.image);
      const isVerifiedOAuth = args.type === "oauth" && args.profile.emailVerified === true;

      // 1. Existing linked account sign-in
      if (args.existingUserId) {
        const existing = (await ctx.db.get(args.existingUserId)) as {
          _id: typeof args.existingUserId;
          suspended?: boolean;
          name?: string;
          image?: string;
          emailVerificationTime?: number;
        } | null;

        if (existing?.suspended) {
          throw new ConvexError("This account is suspended.");
        }

        const patch: Record<string, string | number> = {};
        if (!existing?.name && incomingName) patch.name = incomingName;
        if (!existing?.image && incomingImage) patch.image = incomingImage;
        if (isVerifiedOAuth && !existing?.emailVerificationTime) {
          patch.emailVerificationTime = Date.now();
        }
        if (Object.keys(patch).length > 0) {
          await ctx.db.patch(args.existingUserId, patch);
        }
        return args.existingUserId;
      }

      // 2. Check for duplicate accounts by normalized email across Google & Password
      if (email) {
        const db = ctx.db as {
          query: (table: string) => {
            withIndex: (
              index: string,
              cb: (q: { eq: (field: string, value: string) => unknown }) => unknown
            ) => { unique: () => Promise<unknown> };
          };
        };
        const duplicate = (await db
          .query("users")
          .withIndex("email", (q) => q.eq("email", email))
          .unique()) as {
          _id: any;
          suspended?: boolean;
          authProvider?: "google" | "password" | "linked";
          name?: string;
          image?: string;
          emailVerificationTime?: number;
        } | null;

        if (duplicate) {
          if (duplicate.suspended) {
            throw new ConvexError("This account is suspended.");
          }

          // Google has verified ownership of this email address: link safely instead of duplicating.
          if (isVerifiedOAuth) {
            const patch: Record<string, string | number> = {
              authProvider:
                duplicate.authProvider === "password" ? "linked" : (duplicate.authProvider ?? "google"),
            };
            if (!duplicate.name && incomingName) patch.name = incomingName;
            if (!duplicate.image && incomingImage) patch.image = incomingImage;
            if (!duplicate.emailVerificationTime) {
              patch.emailVerificationTime = Date.now();
            }
            await ctx.db.patch(duplicate._id, patch);
            return duplicate._id;
          }

          // Block unverified password sign-ups when an account already exists (Google or password).
          if (duplicate.authProvider === "google") {
            throw new ConvexError(
              "An account with this email already uses Google sign-in. Choose Continue with Google."
            );
          }

          throw new ConvexError(
            "An account with this email already exists. Sign in instead."
          );
        }
      }

      // 3. Create one clean user record and grant initial free-trial credits
      const now = Date.now();
      const userId = await ctx.db.insert("users", {
        email,
        name: incomingName,
        image: incomingImage,
        emailVerificationTime: isVerifiedOAuth ? now : undefined,
        role: "user",
        tier: "free",
        suspended: false,
        authProvider: args.type === "oauth" ? "google" : "password",
        createdAt: now,
      });

      await ctx.db.insert("creditLedger", {
        userId,
        delta: FREE_TRIAL_CREDITS,
        reason: "free_trial_grant",
        createdAt: now,
      });

      return userId;
    },

    async beforeSessionCreation(ctx, { userId }) {
      const user = (await ctx.db.get(userId)) as { suspended?: boolean } | null;
      if (user?.suspended) {
        throw new ConvexError(
          "This account is suspended. Reach out to support if this seems wrong."
        );
      }
    },
  },
});
