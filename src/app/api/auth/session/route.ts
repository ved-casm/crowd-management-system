import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { TOKEN_COOKIE } from "@/lib/config";
import { decodeJwt, isExpired } from "@/lib/jwt";

/**
 * Returns the signed-in user. The raw token is only handed to the same-origin
 * client so it can authenticate the Socket.IO connection; it is never logged.
 */
export async function GET() {
  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  const claims = token ? decodeJwt(token) : null;
  if (!token || isExpired(claims)) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

  const email = (claims?.email as string) ?? (claims?.sub as string) ?? "";
  return NextResponse.json(
    { user: { email, name: (claims?.name as string) ?? email.split("@")[0] ?? "User", role: claims?.role ?? null }, token },
    { headers: { "Cache-Control": "no-store" } }
  );
}
