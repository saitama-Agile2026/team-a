import { errorResponse } from "@/lib/api/error-response";
import { getCurrentUser } from "@/lib/auth/authz";
import { listReceivedOffers } from "@/lib/offers/list-received";
import { parsePositiveInt } from "@/lib/parse-id";

type RouteContext = {
  params: Promise<{ id: string }>;
};

/** 届いた要望一覧。出品者本人だけ */
export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const itemId = parsePositiveInt(id);
  if (itemId === null) {
    return errorResponse(400, { error: "指定が正しくありません" });
  }

  const user = await getCurrentUser();
  if (!user) {
    return errorResponse(401, { error: "ログインしてください" });
  }

  try {
    const result = await listReceivedOffers(itemId, user.id);
    if (!result.ok) {
      return errorResponse(result.status, { error: result.error });
    }
    return Response.json({ offers: result.offers });
  } catch (error) {
    console.error("[list-received-offers] failed", errorName(error));
    return errorResponse(500, { error: "要望の取得に失敗しました" });
  }
}

function errorName(error: unknown) {
  return error instanceof Error ? error.name : "UnknownError";
}
