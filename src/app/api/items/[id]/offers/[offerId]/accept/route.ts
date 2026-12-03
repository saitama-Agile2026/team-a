import { errorResponse } from "@/lib/api/error-response";
import { getCurrentUser } from "@/lib/auth/authz";
import { acceptOffer } from "@/lib/offers/accept";
import { parsePositiveInt } from "@/lib/parse-id";

type RouteContext = {
  params: Promise<{ id: string; offerId: string }>;
};

/** 要望の承諾。出品者本人だけ。二重成立は 409 */
export async function POST(_request: Request, context: RouteContext) {
  const { id, offerId: offerIdParam } = await context.params;
  const itemId = parsePositiveInt(id);
  const offerId = parsePositiveInt(offerIdParam);
  if (itemId === null || offerId === null) {
    return errorResponse(400, { error: "指定が正しくありません" });
  }

  const user = await getCurrentUser();
  if (!user) {
    return errorResponse(401, { error: "ログインしてください" });
  }

  try {
    const result = await acceptOffer(itemId, offerId, user.id);
    if (!result.ok) {
      return errorResponse(result.status, { error: result.error });
    }
    return Response.json({ tradeId: result.tradeId }, { status: 201 });
  } catch (error) {
    console.error(
      "[accept-offer] failed",
      error instanceof Error ? error.name : "UnknownError",
    );
    return errorResponse(500, { error: "承諾に失敗しました" });
  }
}
