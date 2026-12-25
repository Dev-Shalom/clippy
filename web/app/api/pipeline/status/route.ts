import { NextResponse } from "next/server";
import { getProviderStatusList } from "@/lib/providers";

export const dynamic = "force-dynamic";

export async function GET() {
  const providers = getProviderStatusList();
  const modes = new Set(providers.map((p) => p.mode));
  const mode =
    modes.size === 1 ? providers[0].mode : modes.has("live") ? "hybrid" : "free";
  return NextResponse.json({ mode, providers });
}
