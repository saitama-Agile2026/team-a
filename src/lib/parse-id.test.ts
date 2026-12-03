import { describe, expect, test } from "bun:test";
import { parsePositiveInt } from "./parse-id";

describe("parsePositiveInt", () => {
  test.each(["1", "42", "9007199254740991"])("許可: %s", (value) => {
    expect(parsePositiveInt(value)).toBe(Number(value));
  });

  test.each([
    "0",
    "01",
    "-1",
    "1.5",
    "1e2",
    "",
    "abc",
    " 1",
  ])("拒否: %s", (value) => {
    expect(parsePositiveInt(value)).toBeNull();
  });
});
