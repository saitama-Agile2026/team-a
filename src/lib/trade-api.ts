import "server-only";
import type { z } from "zod";
import { getCurrentUser } from "@/lib/auth/authz";
import { TradeError } from "@/lib/trade-flow";

export type TradeContext = { params: Promise<{ id: string }> };

export function parseTradeId(value: string) {
  if (!/^[1-9][0-9]*$/.test(value)) return null;
  const id = Number(value);
  return id <= 2147483647 ? id : null;
}

export async function tradeResponse(
  context: TradeContext,
  action: (tradeId: number, userId: number) => Promise<unknown>,
  status = 200,
) {
  try {
    const user = await getCurrentUser();
    if (!user)
      return Response.json({ error: "ログインしてください" }, { status: 401 });
    const tradeId = parseTradeId((await context.params).id);
    if (tradeId === null)
      return Response.json(
        { error: "取引IDが正しくありません" },
        { status: 400 },
      );
    return Response.json(await action(tradeId, user.id), {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    if (error instanceof TradeError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error(
      "[trade] request failed",
      error instanceof Error ? error.name : "UnknownError",
    );
    return Response.json(
      { error: "取引の処理に失敗しました" },
      { status: 500 },
    );
  }
}

export async function readTradeInput<T>(
  request: Request,
  schema: z.ZodType<T>,
) {
  const protocol =
    request.headers.get("x-forwarded-proto") ??
    new URL(request.url).protocol.slice(0, -1);
  const expectedOrigin = `${protocol}://${request.headers.get("host")}`;
  if (request.headers.get("origin") !== expectedOrigin) {
    return {
      ok: false,
      response: Response.json(
        { error: "送信元を確認できませんでした" },
        { status: 403 },
      ),
    } as const;
  }
  const input = await request.json().catch(() => null);
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      response: Response.json(
        { error: parsed.error.issues[0]?.message ?? "入力を確認してください" },
        { status: 400 },
      ),
    } as const;
  }
  return { ok: true, data: parsed.data } as const;
}
