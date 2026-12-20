import { ArrowLeftRight, MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  BackLink,
  PageContainer,
  PageHeading,
} from "@/components/page-container";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/authz";
import { parseTradeId } from "@/lib/trade-api";
import { getTradeDetail, TradeError } from "@/lib/trade-flow";
import { TradeAutoRefresh, TradeCheckForm } from "./trade-actions";

export const metadata: Metadata = { title: "取引詳細" };

const statusLabels = {
  matched: "進行中",
  completed: "完了",
  cancelled: "キャンセル",
} as const;
const statusVariants = {
  matched: "default",
  completed: "secondary",
  cancelled: "destructive",
} as const;
const checkLabels = { pending: "未確認", ok: "OK", unsatisfied: "不満あり" };

export default function TradePage({ params }: PageProps<"/trades/[id]">) {
  return (
    <PageContainer size="md">
      <BackLink href="/mypage">マイページ</BackLink>
      <PageHeading title="取引詳細" />
      <Suspense
        fallback={
          <output aria-label="読み込んでいます" className="block space-y-4">
            <Skeleton className="h-40 w-full rounded-xl" />
            <Skeleton className="h-12 w-full" />
          </output>
        }
      >
        <TradeDetail params={params} />
      </Suspense>
    </PageContainer>
  );
}

async function TradeDetail({
  params,
}: Pick<PageProps<"/trades/[id]">, "params">) {
  const user = await requireUser();
  const id = parseTradeId((await params).id);
  if (id === null) notFound();

  const trade = await getTradeDetail(id, user.id).catch((error: unknown) => {
    if (error instanceof TradeError) notFound();
    throw error;
  });
  const isOwner = trade.ownerId === user.id;
  const myCheck = isOwner ? trade.ownerCheck : trade.requesterCheck;

  return (
    <div className="space-y-5">
      <TradeAutoRefresh active={trade.status === "matched"} />
      <Card aria-live="polite" className="gap-5 py-5">
        <CardContent className="space-y-5 px-4 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-bold">取引の内容</h2>
            <Badge variant={statusVariants[trade.status]}>
              {statusLabels[trade.status]}
            </Badge>
          </div>
          <div className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
            <div className="min-w-0 rounded-xl bg-muted p-3">
              <p className="text-xs text-muted-foreground">出品</p>
              <p className="font-semibold break-words">{trade.itemTitle}</p>
            </div>
            <ArrowLeftRight
              className="mx-auto size-5 rotate-90 text-muted-foreground sm:rotate-0"
              aria-hidden="true"
            />
            <div className="min-w-0 rounded-xl bg-muted p-3">
              <p className="text-xs text-muted-foreground">要望</p>
              <p className="font-semibold break-words">{trade.offerTitle}</p>
            </div>
          </div>
          <dl className="divide-y rounded-xl border text-sm">
            {(
              [
                ["出品者", trade.ownerCheck, isOwner],
                ["要望者", trade.requesterCheck, !isOwner],
              ] as const
            ).map(([label, check, mine]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-3 p-3"
              >
                <dt className="font-semibold">
                  {label}の現物確認
                  {mine ? (
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      （あなた）
                    </span>
                  ) : null}
                </dt>
                <dd>
                  <Badge variant={check === "ok" ? "default" : "secondary"}>
                    {checkLabels[check]}
                  </Badge>
                </dd>
              </div>
            ))}
          </dl>
          {trade.cancelReason ? (
            <Alert variant="destructive" className="border-destructive/30">
              <AlertDescription className="whitespace-pre-wrap break-words">
                キャンセル理由：{trade.cancelReason}
              </AlertDescription>
            </Alert>
          ) : null}
        </CardContent>
      </Card>
      <Button asChild size="lg" className="w-full sm:w-auto">
        <Link href={`/trades/${id}/chat`}>
          <MessageCircle aria-hidden="true" />
          {trade.status === "matched"
            ? "取引相手とチャット"
            : "チャット履歴を見る"}
        </Link>
      </Button>
      {trade.status === "matched" ? (
        <TradeCheckForm tradeId={id} canConfirm={myCheck === "pending"} />
      ) : null}
    </div>
  );
}
