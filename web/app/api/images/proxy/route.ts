import { NextResponse, type NextRequest } from "next/server";

export const dynamic = "force-dynamic";

// Same-origin image proxy so free CC/stock images can be drawn to canvas
// without CORS taint. HTTPS only, no private hosts, image types only.
export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("url") ?? "";
  let target: URL;
  try { target = new URL(raw); } catch { return NextResponse.json({ error: "Bad url" }, { status: 400 }); }
  const host = target.hostname.toLowerCase();
  if (target.protocol !== "https:" || host === "localhost" || host.endsWith(".local") ||
      /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|::1)/.test(host)) {
    return NextResponse.json({ error: "Blocked host" }, { status: 400 });
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(target, { signal: controller.signal, headers: { "User-Agent": "Clipply/1.0" } });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !type.startsWith("image/")) return NextResponse.json({ error: "Not an image" }, { status: 502 });
    const buf = await res.arrayBuffer();
    if (buf.byteLength > 8 * 1024 * 1024) return NextResponse.json({ error: "Too large" }, { status: 502 });
    return new NextResponse(buf, { headers: { "Content-Type": type, "Cache-Control": "public, max-age=86400" } });
  } catch {
    return NextResponse.json({ error: "Fetch failed" }, { status: 502 });
  } finally { clearTimeout(timer); }
}
