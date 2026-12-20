import { describe, expect, test } from "bun:test";
import { parseId, setUserActiveSchema } from "./admin";

describe("parseId", () => {
  test("正の整数だけを数値にする", () => {
    expect(parseId("1")).toBe(1);
    expect(parseId("42")).toBe(42);
    expect(parseId("2147483647")).toBe(2147483647);
  });

  test("0・負数・小数・先頭ゼロ・空・文字・int4超えは null", () => {
    for (const value of [
      "0",
      "-1",
      "1.5",
      "01",
      "",
      " 1",
      "1 ",
      "1e3",
      "abc",
      "2147483648",
      "99999999999999999999",
    ]) {
      expect(parseId(value)).toBeNull();
    }
  });
});

describe("setUserActiveSchema", () => {
  test("boolean を受け付ける", () => {
    expect(setUserActiveSchema.parse({ isActive: false })).toEqual({
      isActive: false,
    });
    expect(setUserActiveSchema.parse({ isActive: true })).toEqual({
      isActive: true,
    });
  });

  test('文字列・数値・未指定は拒否する（"false" が真になる事故を防ぐ）', () => {
    for (const body of [
      { isActive: "false" },
      { isActive: 0 },
      { isActive: null },
      {},
    ]) {
      expect(setUserActiveSchema.safeParse(body).success).toBe(false);
    }
  });
});
