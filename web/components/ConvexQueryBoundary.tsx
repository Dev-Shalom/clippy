"use client";

import Link from "next/link";
import React from "react";
import { Mark } from "@/components/Logo";

interface State {
  error: Error | null;
}

export class ConvexQueryBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    if (!this.state.error) {
      return this.props.children;
    }

    const message = this.state.error.message ?? "";
    const missingFn = message.includes("Could not find public function");
    const accessDenied =
      message.toLowerCase().includes("admin access denied") ||
      message.toLowerCase().includes("admin access required");

    return (
      <main className="cp-status-page">
        <div className="cp-status-card">
          <Mark size={28} rec />
          <h1>
            {missingFn
              ? "Backend update needed."
              : accessDenied
                ? "Admin access required."
                : "Something went off frame."}
          </h1>
          <p>
            {missingFn
              ? "Your Convex deployment is missing the latest studio functions. Run npx convex dev inside web/ (or npx convex deploy for production), then refresh this page."
              : accessDenied
                ? "This page is restricted to verified owner accounts listed in ADMIN_EMAILS inside Convex."
                : "A temporary issue interrupted this view. Try reloading, or head back to the home page."}
          </p>
          <div className="cp-status-actions">
            {accessDenied ? (
              <Link className="cp-btn" href="/app">
                <span>Back to studio</span>
                <i aria-hidden="true" />
              </Link>
            ) : (
              <button
                type="button"
                className="cp-btn"
                onClick={() => window.location.reload()}
              >
                <span>Reload page</span>
                <i aria-hidden="true" />
              </button>
            )}
            <Link className="cp-btn-ghost" href="/">
              Back home
            </Link>
          </div>
        </div>
      </main>
    );
  }
}
