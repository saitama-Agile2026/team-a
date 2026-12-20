import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  BackLink,
  PageContainer,
  PageHeading,
} from "@/components/page-container";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/authz";
import { getItem } from "@/lib/items";
import { offerUnavailableReason } from "@/lib/validation/offers";
import { ItemForm } from "../../new/item-form";

export const metadata: Metadata = { title: "交換を申し込む" };

type Props = { params: Promise<{ id: string }> };

export default function OfferPage(props: Props) {
  return (
    <PageContainer size="md">
      <Suspense
        fallback={<output className="block py-6">出品を確認しています…</output>}
      >
        <Offer {...props} />
      </Suspense>
    </PageContainer>
  );
}

async function Offer({ params }: Props) {
  const user = await requireUser();
  const { id: value } = await params;
  const id = Number(value);
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(id) || id > 2147483647)
    notFound();
  const item = await getItem(id);
  if (!item) notFound();
  const reason = offerUnavailableReason(item, user.id);
  if (reason)
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed px-6 py-14 text-center">
        <p className="font-bold">{reason}</p>
        <Button asChild variant="outline">
          <Link href="/items">一覧に戻る</Link>
        </Button>
      </div>
    );
  return (
    <>
      <BackLink href={`/items/${id}`}>出品の詳細</BackLink>
      <PageHeading
        title="交換を申し込む"
        description={`「${item.title}」と交換する、あなたの差し出す物を入力してください。`}
      />
      <ItemForm offerItemId={id} />
    </>
  );
}
