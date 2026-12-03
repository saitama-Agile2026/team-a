import { describe, expect, test } from "bun:test";
import { COMMENT_MAX_LENGTH, commentSchema } from "./comment";

describe("公開コメント", () => {
  test("前後の空白を除いて受け付ける", () => {
    const result = commentSchema.parse({ body: "  昼休みで受け取れます  " });
    expect(result.body).toBe("昼休みで受け取れます");
  });

  test("空文字と上限超えを拒否する", () => {
    expect(commentSchema.safeParse({ body: " " }).success).toBe(false);
    expect(
      commentSchema.safeParse({ body: "あ".repeat(COMMENT_MAX_LENGTH + 1) })
        .success,
    ).toBe(false);
  });
});
