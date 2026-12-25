"use client";

import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { makeFunctionReference } from "convex/server";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ThemeToggle } from "@/app/theme-toggle";
import { useConvexConfigured } from "@/components/ConvexClientProvider";
import { ConvexQueryBoundary } from "@/components/ConvexQueryBoundary";
import { Mark } from "@/components/Logo";
import { formatLengthLabel } from "@/lib/onboarding";
import type { StageProviderInfo } from "@/lib/providers/types";

interface AdminUserRow {
  id: string;
  email: string;
  name: string;
  role: "user" | "admin";
  tier: "free" | "paid" | "dev";
  suspended: boolean;
  authProvider: string;
  createdAt: number;
  creditBalance: number;
  isSelf: boolean;
}

interface AdminVideoRow {
  id: string;
  topic: string;
  lengthSeconds: number;
  status: string;
  creditCost: number;
  ownerEmail: string;
  createdAt: number;
}

interface AdminJobRow {
  id: string;
  videoId: string;
  step: string;
  attempts: number;
  log: string;
  startedAt: number;
  finishedAt?: number;
}

interface AdminOverview {
  stats: {
    totalUsers: number;
    totalVideos: number;
    approvedVideos: number;
    devUsers: number;
  };
  users: AdminUserRow[];
  videos: AdminVideoRow[];
  jobs: AdminJobRow[];
}

const getOverviewRef = makeFunctionReference<"query", Record<string, never>, AdminOverview>(
  "admin:getOverview"
);
const setUserTierRef = makeFunctionReference<
  "mutation",
  { userId: string; tier: "free" | "paid" | "dev" },
  { ok: boolean }
>("admin:setUserTier");
const setUserSuspendedRef = makeFunctionReference<
  "mutation",
  { userId: string; suspended: boolean },
  { ok: boolean }
>("admin:setUserSuspended");
const grantCreditsRef = makeFunctionReference<
  "mutation",
  { userId: string; delta: number; reason?: string },
  { ok: boolean }
>("admin:grantCredits");
const seedCatalogRef = makeFunctionReference<
  "mutation",
  Record<string, never>,
  { ok: boolean; insertedStyles: number; insertedVoices: number }
>("admin:seedCatalogAsAdmin");

function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="cp-legal-shell cp-freckles">
      <header className="cp-header">
        <div className="cp-wrap">
          <nav className="cp-nav" aria-label="Admin">
            <Link className="cp-brand" href="/app">
              <Mark size={26} rec />
              <span>clipply admin</span>
            </Link>
            <div className="cp-nav-actions">
              <Link className="cp-nav-signin" href="/app">
                Studio
              </Link>
              <ThemeToggle />
            </div>
          </nav>
        </div>
      </header>
      <main className="cp-wrap cp-studio-main">{children}</main>
    </div>
  );
}

function LiveAdminContent() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const overview = useQuery(getOverviewRef, isAuthenticated ? {} : "skip");
  const setUserTier = useMutation(setUserTierRef);
  const setUserSuspended = useMutation(setUserSuspendedRef);
  const grantCredits = useMutation(grantCreditsRef);
  const seedCatalog = useMutation(seedCatalogRef);

  const [providers, setProviders] = useState<StageProviderInfo[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/pipeline/status")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { providers?: StageProviderInfo[] } | null) => {
        if (active && data?.providers) setProviders(data.providers);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  if (isLoading || (isAuthenticated && overview === undefined)) {
    return (
      <div className="cp-skeleton-frame" aria-busy="true">
        <div className="cp-skeleton-line cp-skeleton-short" />
        <div className="cp-skeleton-line cp-skeleton-title" />
        <div className="cp-skeleton-line cp-skeleton-body" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="cp-status-card cp-studio-empty">
        <span className="cp-legal-kicker">Protected area</span>
        <h1>Admin sign-in required.</h1>
        <p>Sign in with your allow-listed Google admin account to manage Clipply.</p>
        <div className="cp-status-actions">
          <Link className="cp-btn" href="/login">
            <span>Sign in</span>
            <i aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  }

  if (!overview) return null;

  async function handleSeed() {
    setError(null);
    setNotice(null);
    setBusyId("seed");
    try {
      const res = await seedCatalog({});
      setNotice(
        `Catalog synced. Added ${res.insertedStyles} styles and ${res.insertedVoices} voices.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not seed catalog.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleTierChange(userId: string, tier: "free" | "paid" | "dev") {
    setError(null);
    setNotice(null);
    setBusyId(`tier-${userId}`);
    try {
      await setUserTier({ userId, tier });
      setNotice(`Updated account tier to ${tier}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update tier.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleGrant(userId: string, delta: number) {
    setError(null);
    setNotice(null);
    setBusyId(`grant-${userId}`);
    try {
      await grantCredits({ userId, delta, reason: "admin_grant" });
      setNotice(`Added ${delta} credits.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not grant credits.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleSuspend(userId: string, suspended: boolean) {
    setError(null);
    setNotice(null);
    setBusyId(`suspend-${userId}`);
    try {
      await setUserSuspended({ userId, suspended });
      setNotice(suspended ? "Account suspended." : "Account restored.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update account status.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="cp-adm">
      <section className="cp-studio-hero">
        <div>
          <span className="cp-legal-kicker">Owner console · Server-guarded</span>
          <h1>Platform overview</h1>
          <p>
            Manage account tiers, credit grants, launch catalog seeding, and Phase 2 provider modes.
          </p>
        </div>
        <div className="cp-status-actions">
          <button
            type="button"
            className="cp-btn"
            onClick={handleSeed}
            disabled={busyId === "seed"}
          >
            <span>{busyId === "seed" ? "Syncing..." : "Seed styles & voices"}</span>
            <i aria-hidden="true" />
          </button>
        </div>
      </section>

      {notice && (
        <div className="cp-auth-notice" role="status">
          {notice}
        </div>
      )}
      {error && (
        <div className="cp-auth-error" role="alert">
          {error}
        </div>
      )}

      <section className="cp-adm-kpis">
        <article className="cp-studio-card">
          <span className="cp-studio-label">Users</span>
          <strong className="cp-adm-kpi-val cp-tabular">{overview.stats.totalUsers}</strong>
        </article>
        <article className="cp-studio-card">
          <span className="cp-studio-label">Draft videos</span>
          <strong className="cp-adm-kpi-val cp-tabular">{overview.stats.totalVideos}</strong>
        </article>
        <article className="cp-studio-card">
          <span className="cp-studio-label">Approved / posted</span>
          <strong className="cp-adm-kpi-val cp-tabular">{overview.stats.approvedVideos}</strong>
        </article>
        <article className="cp-studio-card">
          <span className="cp-studio-label">Dev tier accounts</span>
          <strong className="cp-adm-kpi-val cp-tabular">{overview.stats.devUsers}</strong>
        </article>
      </section>

      {/* Active pipeline providers */}
      {providers.length > 0 && (
        <section className="cp-wb-panel">
          <div className="cp-wb-panel-head">
            <div>
              <span className="cp-studio-label">Pipeline modes</span>
              <h2>Active adapters</h2>
            </div>
          </div>
          <div className="cp-adm-provider-grid">
            {providers.map((p) => (
              <div key={p.stage} className="cp-adm-provider-card">
                <div className="cp-adm-provider-top">
                  <strong>{p.stage}</strong>
                  <span className="cp-wb-status-tag" data-status={p.mode === "live" ? "approved" : "ready"}>
                    {p.mode}
                  </span>
                </div>
                <span>{p.label}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Users table */}
      <section className="cp-wb-panel">
        <div className="cp-wb-panel-head">
          <div>
            <span className="cp-studio-label">Accounts</span>
            <h2>Users & tiers</h2>
          </div>
        </div>
        <div className="cp-adm-table-wrap">
          <table className="cp-adm-table">
            <thead>
              <tr>
                <th>Account</th>
                <th>Auth</th>
                <th>Tier</th>
                <th>Credits</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {overview.users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="cp-adm-user-cell">
                      <strong>{u.name || u.email}</strong>
                      <span>
                        {u.email}
                        {u.isSelf ? " (you)" : ""}
                        {u.suspended ? " · suspended" : ""}
                      </span>
                    </div>
                  </td>
                  <td>{u.authProvider}</td>
                  <td>
                    <select
                      className="cp-onb-select cp-adm-tier-select"
                      aria-label={`Tier for ${u.email}`}
                      value={u.tier}
                      disabled={busyId === `tier-${u.id}`}
                      onChange={(e) =>
                        void handleTierChange(
                          u.id,
                          e.target.value as "free" | "paid" | "dev"
                        )
                      }
                    >
                      <option value="free">free</option>
                      <option value="paid">paid</option>
                      <option value="dev">dev</option>
                    </select>
                  </td>
                  <td className="cp-tabular">
                    {u.tier === "dev" ? "Unlimited" : u.creditBalance}
                  </td>
                  <td>
                    <div className="cp-adm-actions">
                      <button
                        type="button"
                        className="cp-wb-link-btn"
                        disabled={busyId === `grant-${u.id}`}
                        onClick={() => void handleGrant(u.id, 10)}
                      >
                        +10 credits
                      </button>
                      {!u.isSelf && (
                        <button
                          type="button"
                          className="cp-wb-link-btn"
                          disabled={busyId === `suspend-${u.id}`}
                          onClick={() => void handleSuspend(u.id, !u.suspended)}
                        >
                          {u.suspended ? "Restore" : "Suspend"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recent drafts & jobs */}
      <section className="cp-wb-phase2-grid">
        <article className="cp-wb-panel">
          <div className="cp-wb-panel-head">
            <div>
              <span className="cp-studio-label">Videos</span>
              <h2>Recent drafts</h2>
            </div>
          </div>
          {overview.videos.length === 0 ? (
            <p className="cp-wb-muted">No drafts created yet.</p>
          ) : (
            <div className="cp-wb-job-list">
              {overview.videos.slice(0, 12).map((vid) => (
                <div key={vid.id} className="cp-wb-job-row">
                  <div>
                    <strong>{vid.topic}</strong>
                    <span>
                      {vid.ownerEmail} · {formatLengthLabel(vid.lengthSeconds)} · {vid.creditCost} est. credits
                    </span>
                  </div>
                  <span className="cp-wb-status-tag" data-status={vid.status}>
                    {vid.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="cp-wb-panel">
          <div className="cp-wb-panel-head">
            <div>
              <span className="cp-studio-label">Job queue log</span>
              <h2>Recent pipeline steps</h2>
            </div>
          </div>
          {overview.jobs.length === 0 ? (
            <p className="cp-wb-muted">No job steps logged yet.</p>
          ) : (
            <div className="cp-wb-job-list">
              {overview.jobs.slice(0, 12).map((job) => (
                <div key={job.id} className="cp-wb-job-row">
                  <div>
                    <strong>{job.step}</strong>
                    <span>{job.log}</span>
                  </div>
                  <span className="cp-tabular cp-wb-job-meta">
                    #{job.attempts}
                  </span>
                </div>
              ))}
            </div>
          )}
        </article>
      </section>
    </div>
  );
}

export function AdminDashboard() {
  const configured = useConvexConfigured();
  if (!configured) {
    return (
      <AdminShell>
        <div className="cp-status-card cp-studio-empty">
          <span className="cp-legal-kicker">Preview mode</span>
          <h1>Connect Convex to unlock /admin.</h1>
          <p>
            Set <code>NEXT_PUBLIC_CONVEX_URL</code> and <code>ADMIN_EMAILS</code> in Convex,
            then sign in with your verified Google admin account.
          </p>
          <div className="cp-status-actions">
            <Link className="cp-btn-ghost" href="/app">
              Open studio
            </Link>
          </div>
        </div>
      </AdminShell>
    );
  }

  return (
    <AdminShell>
      <ConvexQueryBoundary>
        <LiveAdminContent />
      </ConvexQueryBoundary>
    </AdminShell>
  );
}
