export type JwtClaims = { exp?: number; iat?: number; email?: string; name?: string; role?: string; sub?: string; [k: string]: unknown };

/** Decode (NOT verify) a JWT payload. Verification is the backend's job. */
export function decodeJwt(token: string): JwtClaims | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const json = Buffer.from(part.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function isExpired(claims: JwtClaims | null) {
  return !!claims?.exp && claims.exp * 1000 < Date.now();
}
