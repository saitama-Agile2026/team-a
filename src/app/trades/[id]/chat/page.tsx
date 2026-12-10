import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BrandHeader, KururiShell } from "@/components/kururi-shell";
import { requireUser } from "@/lib/auth/authz";
import { parseTradeId } from "@/lib/trade-api";
import {
  getTradeDetail,
  listTradeMessages,
  TradeError,
} from "@/lib/trade-flow";
import { TradeChat } from "../trade-actions";

export default function TradeChatPage({
  params,
}: PageProps<"/trades/[id]/chat">) {
  return (
    <KururiShell>
      <div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6 sm:px-7">
        <BrandHeader />
        <Suspense fallback={<p>読み込んでいます…</p>}>
          <ChatRoom params={params} />
        </Suspense>
      </div>
    </KururiShell>
  );
}

async function ChatRoom({
  params,
}: Pick<PageProps<"/trades/[id]/chat">, "params">) {
  const user = await requireUser();
  const id = parseTradeId((await params).id);
  if (id === null) notFound();

  const trade = await getTradeDetail(id, user.id).catch((error: unknown) => {
    if (error instanceof TradeError) notFound();
    throw error;
  });
  const messages = await listTradeMessages(id, user.id);

  return (
    <>
      <Link href={`/trades/${id}`} className="ui-back">
        取引詳細に戻る
      </Link>
      <div>
        <h1 className="text-2xl font-bold">取引チャット</h1>
        <p className="mt-1 text-sm">
          {trade.itemTitle} ／ {trade.offerTitle}
        </p>
      </div>
      <TradeChat
        tradeId={id}
        userId={user.id}
        active={trade.status === "matched"}
        messages={messages}
      />
    </>
  );
}
