import { describe, expect, test } from "bun:test";
import {
  TRADE_MESSAGE_LIMIT,
  TRADE_REASON_LIMIT,
  tradeCheckSchema,
  tradeMessageSchema,
} from "./trade";

describe("現物確認", () => {
  test("OKには理由が不要", () => {
    expect(tradeCheckSchema.safeParse({ check: "ok" }).success).toBe(true);
  });

  test("不満ありには空白以外の理由が必要", () => {
    expect(tradeCheckSchema.safeParse({ check: "unsatisfied" }).success).toBe(
      false,
    );
    expect(
      tradeCheckSchema.safeParse({ check: "unsatisfied", reason: "  " })
        .success,
    ).toBe(false);
    expect(
      tradeCheckSchema.parse({
        check: "unsatisfied",
        reason: " 状態に相違があった ",
      }),
    ).toEqual({ check: "unsatisfied", reason: "状態に相違があった" });
    expect(
      tradeCheckSchema.safeParse({
        check: "unsatisfied",
        reason: "a".repeat(TRADE_REASON_LIMIT + 1),
      }).success,
    ).toBe(false);
  });
});

describe("取引チャット", () => {
  test("本文の空白を除去し、空欄・上限超過を拒否する", () => {
    expect(tradeMessageSchema.parse({ body: " こんにちは " }).body).toBe(
      "こんにちは",
    );
    expect(tradeMessageSchema.safeParse({ body: "  " }).success).toBe(false);
    expect(
      tradeMessageSchema.safeParse({ body: "a".repeat(TRADE_MESSAGE_LIMIT) })
        .success,
    ).toBe(true);
    expect(
      tradeMessageSchema.safeParse({
        body: "a".repeat(TRADE_MESSAGE_LIMIT + 1),
      }).success,
    ).toBe(false);
  });
});
