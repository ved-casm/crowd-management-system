import { NextResponse, type NextRequest } from "next/server";
import { BACKEND_URL, TOKEN_COOKIE } from "@/lib/config";

/** Only these backend routes can be reached through the proxy. */
const ALLOWED = /^(analytics\/(footfall|dwell|occupancy|demographics|entry-exit)|sites(\/[\w-]+)?|health(\/secure)?)$/;

async function forward(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const joined = path.join("/");
  if (!ALLOWED.test(joined)) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const token = req.cookies.get(TOKEN_COOKIE)?.value;
  if (!token) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

  const init: RequestInit = {
    method: req.method,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    cache: "no-store",
  };
  if (req.method !== "GET") init.body = await req.text();

  let res: Response;
  try {
    res = await fetch(`${BACKEND_URL}/api/${joined}${req.nextUrl.search}`, init);
  } catch {
    return NextResponse.json({ error: "Upstream unavailable" }, { status: 502 });
  }

  const text = await res.text();
  const out = new NextResponse(text, {
    status: res.status,
    headers: { "Content-Type": res.headers.get("content-type") ?? "application/json", "Cache-Control": "no-store" },
  });
  if (res.status === 401) out.cookies.set(TOKEN_COOKIE, "", { path: "/", maxAge: 0 });
  return out;
}

export { forward as GET, forward as POST };
