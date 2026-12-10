import { describe, expect, test } from "bun:test";
import { isSameOrigin, rejectCrossOrigin } from "./same-origin";

function post(url: string, headers: Record<string, string>) {
  return new Request(url, { method: "POST", headers });
}

describe("isSameOrigin", () => {
  test("同じプロトコル・ホストなら許可", () => {
    const req = post("http://localhost:3000/api/register", {
      host: "localhost:3000",
      origin: "http://localhost:3000",
    });
    expect(isSameOrigin(req)).toBe(true);
  });

  test("x-forwarded-proto（Vercel等のプロキシ経由）を優先する", () => {
    const req = post("http://internal/api/register", {
      host: "kururi.example.com",
      "x-forwarded-proto": "https",
      origin: "https://kururi.example.com",
    });
    expect(isSameOrigin(req)).toBe(true);
  });

  test.each([
    ["別サイト", "https://evil.example.com"],
    ["プロトコル違い", "https://localhost:3000"],
    ["ポート違い", "http://localhost:4000"],
    ["サブドメイン偽装", "http://localhost:3000.evil.example.com"],
    ["null（sandbox iframe等）", "null"],
  ])("拒否: %s", (_, origin) => {
    const req = post("http://localhost:3000/api/register", {
      host: "localhost:3000",
      origin,
    });
    expect(isSameOrigin(req)).toBe(false);
  });

  test("Originヘッダーが無ければ拒否", () => {
    const req = post("http://localhost:3000/api/register", {
      host: "localhost:3000",
    });
    expect(isSameOrigin(req)).toBe(false);
  });
});

describe("rejectCrossOrigin", () => {
  test("同一Originなら null", () => {
    const req = post("http://localhost:3000/api/register", {
      host: "localhost:3000",
      origin: "http://localhost:3000",
    });
    expect(rejectCrossOrigin(req)).toBeNull();
  });

  test("別Originなら403", async () => {
    const req = post("http://localhost:3000/api/register", {
      host: "localhost:3000",
      origin: "https://evil.example.com",
    });
    const res = rejectCrossOrigin(req);
    expect(res?.status).toBe(403);
    expect(await res?.json()).toEqual({
      error: "送信元を確認できませんでした",
    });
  });
});
