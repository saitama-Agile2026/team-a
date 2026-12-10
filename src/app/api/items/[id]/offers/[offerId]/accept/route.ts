import { NextResponse } from "next/server";
import { acceptOffer } from "@/lib/accept-offer";
import { getCurrentUser } from "@/lib/auth/authz";

type RouteContext = {
  params: Promise<{ id: string; offerId: string }>;
};

/** 要望の承諾。出品者本人だけ。二重成立は 409 */
export async function POST(request: Request, { params }: RouteContext) {
  const protocol =
    request.headers.get("x-forwarded-proto") ??
    new URL(request.url).protocol.replace(":", "");
  if (
    request.headers.get("origin") !==
    `${protocol}://${request.headers.get("host")}`
  ) {
    return NextResponse.json(
      { error: "送信元を確認できませんでした" },
      { status: 403 },
    );
  }
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "ログインしてください" },
        { status: 401 },
      );
    }
    const { id, offerId } = await params;
    const itemId = parseRouteId(id);
    const parsedOfferId = parseRouteId(offerId);
    if (itemId === null || parsedOfferId === null) {
      return NextResponse.json(
        { error: "要望が見つかりません" },
        { status: 404 },
      );
    }
    const result = await acceptOffer(itemId, parsedOfferId, user.id);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }
    return NextResponse.json({ tradeId: result.tradeId }, { status: 201 });
  } catch {
    console.error("[accept-offer] failed");
    return NextResponse.json({ error: "承諾に失敗しました" }, { status: 500 });
  }
}

function parseRouteId(value: string) {
  const id = Number(value);
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(id) || id > 2147483647)
    return null;
  return id;
}
