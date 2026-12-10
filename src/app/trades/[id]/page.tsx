import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BrandHeader, KururiShell } from "@/components/kururi-shell";
import { requireUser } from "@/lib/auth/authz";
import { parseTradeId } from "@/lib/trade-api";
import { getTradeDetail, TradeError } from "@/lib/trade-flow";
import { TradeCheckForm } from "./trade-actions";

const statusLabels = {
  matched: "進行中",
  completed: "完了",
  cancelled: "キャンセル",
};
const checkLabels = { pending: "未確認", ok: "OK", unsatisfied: "不満あり" };

export default function TradePage({ params }: PageProps<"/trades/[id]">) {
  return (
    <KururiShell>
      <div className="space-y-5 px-7 py-6">
        <BrandHeader />
        <Link href="/mypage" className="text-sm underline">
          マイページに戻る
        </Link>
        <h1 className="text-2xl font-bold">取引詳細</h1>
        <Suspense fallback={<p>読み込んでいます…</p>}>
          <TradeDetail params={params} />
        </Suspense>
      </div>
    </KururiShell>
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
  const myCheck =
    trade.ownerId === user.id ? trade.ownerCheck : trade.requesterCheck;

  return (
    <>
      <section className="space-y-2 rounded-xl border border-[var(--line)] p-4">
        <h2 className="font-bold">{trade.itemTitle}</h2>
        <p>要望：{trade.offerTitle}</p>
        <p>取引状況：{statusLabels[trade.status]}</p>
        <p>
          出品者：{checkLabels[trade.ownerCheck]} ／ 要望者：
          {checkLabels[trade.requesterCheck]}
        </p>
        {trade.cancelReason && (
          <p className="whitespace-pre-wrap break-words">
            キャンセル理由：{trade.cancelReason}
          </p>
        )}
      </section>
      <Link
        href={`/trades/${id}/chat`}
        className="inline-block rounded-xl bg-[var(--accent)] px-4 py-2 font-bold text-white"
      >
        {trade.status === "matched"
          ? "取引相手とチャット"
          : "チャット履歴を見る"}
      </Link>
      {trade.status === "matched" && (
        <TradeCheckForm tradeId={id} canConfirm={myCheck === "pending"} />
      )}
    </>
  );
}
