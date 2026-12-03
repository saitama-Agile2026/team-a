import { z } from "zod";

export const COMMENT_MAX_LENGTH = 2000;

export const commentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "コメントを入力してください")
    .max(COMMENT_MAX_LENGTH, "2000文字以内で入力してください"),
});
