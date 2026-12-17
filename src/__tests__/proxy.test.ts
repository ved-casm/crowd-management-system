/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";

const jwt = (exp: number) => `x.${Buffer.from(JSON.stringify({ exp })).toString("base64url")}.y`;
const req = (path: string, token?: string) =>
  new NextRequest(new URL(path, "http://localhost:3000"), { headers: token ? { cookie: `cms_token=${token}` } : {} });
const future = Math.floor(Date.now() / 1000) + 3600;
const past = Math.floor(Date.now() / 1000) - 10;

describe("route guard", () => {
  it("sends signed-out users to login with a return path", () => {
    const res = proxy(req("/entries?x=1"));
    expect(res.headers.get("location")).toBe("http://localhost:3000/login?next=%2Fentries%3Fx%3D1");
  });

  it("treats an expired token as signed out", () => {
    expect(proxy(req("/dashboard", jwt(past))).headers.get("location")).toContain("/login");
  });

  it("lets signed-in users through and bounces them off /login", () => {
    expect(proxy(req("/dashboard", jwt(future))).headers.get("location")).toBeNull();
    expect(proxy(req("/login", jwt(future))).headers.get("location")).toBe("http://localhost:3000/dashboard");
  });

  it("routes / based on session", () => {
    expect(proxy(req("/")).headers.get("location")).toBe("http://localhost:3000/login");
    expect(proxy(req("/", jwt(future))).headers.get("location")).toBe("http://localhost:3000/dashboard");
  });
});
