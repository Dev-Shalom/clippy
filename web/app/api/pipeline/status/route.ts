import { NextResponse } from "next/server";
import { getProviderStatusList } from "@/lib/providers";

export const dynamic = "force-dynamic";

export async function GET() {
  const providers = getProviderStatusList();
  const mockCount = providers.filter((p) => p.mode === "mock").length;
  return NextResponse.json({
    mode: mockCount === providers.length ? "mock" : "hybrid",
    providers,
  });
}
