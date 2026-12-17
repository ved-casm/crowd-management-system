import { NextResponse } from "next/server";
import { BACKEND_URL, TOKEN_COOKIE } from "@/lib/config";
import { decodeJwt } from "@/lib/jwt";

/** Find the JWT in whatever shape the backend returns it. */
function pickToken(body: unknown): string | null {
  if (!body || typeof body !== "object") return typeof body === "string" ? body : null;
  const b = body as Record<string, unknown>;
  for (const k of ["token", "accessToken", "access_token", "jwt"]) if (typeof b[k] === "string") return b[k] as string;
  if (b.data) return pickToken(b.data);
  return null;
}

export async function POST(req: Request) {
  let creds: { email?: string; password?: string };
  try {
    creds = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (!creds.email || !creds.password) {
    return NextResponse.json({ error: "Login ID and password are required" }, { status: 400 });
  }

  let res: Response;
  try {
    res = await fetch(`${BACKEND_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: creds.email, password: creds.password }),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ error: "Unable to reach the server. Please try again." }, { status: 502 });
  }

  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const msg =
      res.status === 401 || res.status === 400
        ? "Invalid login ID or password"
        : (body as { errorMessage?: string; message?: string })?.errorMessage ??
          (body as { message?: string })?.message ??
          "Login failed. Please try again.";
    return NextResponse.json({ error: msg }, { status: res.status === 429 ? 429 : res.status >= 500 ? 502 : 401 });
  }

  const token = pickToken(body);
  if (!token) return NextResponse.json({ error: "Unexpected response from server" }, { status: 502 });

  const claims = decodeJwt(token);
  const maxAge = claims?.exp ? Math.max(60, claims.exp - Math.floor(Date.now() / 1000)) : 60 * 60 * 12;

  const out = NextResponse.json({ ok: true });
  out.cookies.set(TOKEN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  });
  return out;
}
