import { NextResponse, type NextRequest } from "next/server";

const TOKEN_COOKIE = "cms_token";
const PROTECTED = ["/dashboard", "/entries"];

function tokenValid(token: string | undefined) {
  if (!token) return false;
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return !payload.exp || payload.exp * 1000 > Date.now();
  } catch {
    return true; // opaque token — let the backend decide
  }
}

/** Route guard: protected pages require a session; /login bounces signed-in users. */
export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const authed = tokenValid(req.cookies.get(TOKEN_COOKIE)?.value);

  if (pathname === "/") {
    return NextResponse.redirect(new URL(authed ? "/dashboard" : "/login", req.url));
  }
  if (PROTECTED.some((p) => pathname === p || pathname.startsWith(p + "/")) && !authed) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname + search);
    const res = NextResponse.redirect(url);
    res.cookies.set(TOKEN_COOKIE, "", { path: "/", maxAge: 0 });
    return res;
  }
  if (pathname === "/login" && authed) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/dashboard/:path*", "/entries/:path*"],
};
