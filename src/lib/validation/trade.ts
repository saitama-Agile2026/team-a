import { z } from "zod";

export const TRADE_REASON_LIMIT = 500;
export const TRADE_MESSAGE_LIMIT = 2000;

export const tradeCheckSchema = z.discriminatedUnion("check", [
  z.object({ check: z.literal("ok") }),
  z.object({
    check: z.literal("unsatisfied"),
    reason: z
      .string({ error: "理由を入力してください" })
      .trim()
      .min(1, "理由を入力してください")
      .max(TRADE_REASON_LIMIT, "理由が長すぎます"),
  }),
]);

export const tradeMessageSchema = z.object({
  body: z
    .string({ error: "メッセージを入力してください" })
    .trim()
    .min(1, "メッセージを入力してください")
    .max(TRADE_MESSAGE_LIMIT, "メッセージが長すぎます"),
});
