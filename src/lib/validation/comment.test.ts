import { describe, expect, test } from "bun:test";
import { COMMENT_MAX_LENGTH, commentSchema } from "./comment";

describe("commentSchema", () => {
  test("前後の空白を除いて受け付ける", () => {
    const parsed = commentSchema.safeParse({ body: "  受け渡しは昼休みで  " });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.body).toBe("受け渡しは昼休みで");
    }
  });

  test("500文字は受け付ける", () => {
    const parsed = commentSchema.safeParse({
      body: "あ".repeat(COMMENT_MAX_LENGTH),
    });
    expect(parsed.success).toBe(true);
  });

  test.each([
    "",
    "   ",
    "あ".repeat(COMMENT_MAX_LENGTH + 1),
  ])("拒否: %s", (body) => {
    expect(commentSchema.safeParse({ body }).success).toBe(false);
  });
});
