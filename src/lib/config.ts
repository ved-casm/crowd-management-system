/** Backend base URL — server-side only (requests are proxied through Next route handlers). */
export const BACKEND_URL = (process.env.BACKEND_URL ?? "https://hiring-dev.internal.kloudspot.com").replace(/\/$/, "");

/** Socket.IO endpoint — the browser connects to it directly. */
export const SOCKET_URL = (process.env.NEXT_PUBLIC_SOCKET_URL ?? "https://hiring-dev.internal.kloudspot.com").replace(/\/$/, "");

export const TOKEN_COOKIE = "cms_token";
