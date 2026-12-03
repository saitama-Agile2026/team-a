import { z } from "zod";

export const COMMENT_MAX_LENGTH = 500;

export const commentSchema = z.object({
  body: z
    .string({ error: "コメントを入力してください" })
    .trim()
    .min(1, "コメントを入力してください")
    .max(
      COMMENT_MAX_LENGTH,
      `コメントは${COMMENT_MAX_LENGTH}文字以内で入力してください`,
    ),
});

export type CommentInput = z.infer<typeof commentSchema>;
