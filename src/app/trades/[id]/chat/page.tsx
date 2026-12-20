import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  BackLink,
  PageContainer,
  PageHeading,
} from "@/components/page-container";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/authz";
import { parseTradeId } from "@/lib/trade-api";
import {
  getTradeDetail,
  listTradeMessages,
  TradeError,
} from "@/lib/trade-flow";
import { TradeChat } from "../trade-actions";

export const metadata: Metadata = { title: "取引チャット" };

export default function TradeChatPage({
  params,
}: PageProps<"/trades/[id]/chat">) {
  return (
    <PageContainer size="md">
      <Suspense
        fallback={
          <output aria-label="読み込んでいます" className="block space-y-4">
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </output>
        }
      >
        <ChatRoom params={params} />
      </Suspense>
    </PageContainer>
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
      <BackLink href={`/trades/${id}`}>取引詳細</BackLink>
      <PageHeading
        title="取引チャット"
        description={`${trade.itemTitle} ⇄ ${trade.offerTitle}`}
      />
      <TradeChat
        tradeId={id}
        userId={user.id}
        active={trade.status === "matched"}
        messages={messages}
      />
    </>
  );
}
