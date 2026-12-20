import {
  Ban,
  Banknote,
  Cigarette,
  type LucideIcon,
  Pill,
  ShieldAlert,
  TriangleAlert,
  Wine,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageContainer, PageHeading } from "@/components/page-container";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "取引禁止物ガイドライン",
};

type ProhibitedCategory = {
  icon: LucideIcon;
  title: string;
  examples: string;
  reason: string;
};

const PROHIBITED: ProhibitedCategory[] = [
  {
    icon: Banknote,
    title: "現金・金券類",
    examples:
      "現金、硬貨、商品券、ギフトカード、プリペイドカード、図書カード、切手、チケット類",
    reason: "物々交換の範囲を超えた金銭のやり取りになるため。",
  },
  {
    icon: TriangleAlert,
    title: "危険物",
    examples:
      "刃物（ナイフ・包丁など）、ライター用ガス・スプレー缶・燃料、薬品、花火、エアガン",
    reason: "受け渡しや保管の際にけがや事故につながるおそれがあるため。",
  },
  {
    icon: Wine,
    title: "お酒",
    examples:
      "ビール、日本酒、ワインなどアルコールを含む飲料（未開封でも不可）",
    reason: "未成年の利用者がいるため。",
  },
  {
    icon: Cigarette,
    title: "タバコ類",
    examples: "紙巻きタバコ、加熱式タバコ（本体・スティック）、電子タバコ",
    reason: "未成年の利用者がいるため。",
  },
  {
    icon: ShieldAlert,
    title: "偽物・海賊版",
    examples:
      "ブランドの偽物・コピー品、違法にコピーしたソフトウェア・書籍・DVD",
    reason: "法律で禁止されているため。",
  },
  {
    icon: Pill,
    title: "医薬品・医療機器",
    examples: "市販薬・処方薬、コンタクトレンズ",
    reason: "法律上、個人間での譲渡が制限されているため。",
  },
  {
    icon: Ban,
    title: "自分の物ではない物",
    examples: "借りている物、学校の備品、拾った物、盗品",
    reason: "持ち主の許可なく渡すことはできないため。",
  },
];

export default function GuidelinesPage() {
  return (
    <PageContainer size="md">
      <PageHeading
        title="取引禁止物ガイドライン"
        description="くるりでは、安全に交換できるよう、次の物の出品・交換の要望を禁止しています。出品や要望を送る前に確認してください。"
      />

      <ul className="space-y-3">
        {PROHIBITED.map(({ icon: Icon, title, examples, reason }) => (
          <li key={title} className="flex gap-4 rounded-xl border bg-card p-4">
            <span
              aria-hidden="true"
              className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground"
            >
              <Icon className="size-5" />
            </span>
            <div className="min-w-0 space-y-1">
              <h2 className="font-bold">{title}</h2>
              <p className="text-sm">例：{examples}</p>
              <p className="text-xs text-muted-foreground">{reason}</p>
            </div>
          </li>
        ))}
      </ul>

      <section className="mt-8 space-y-2 rounded-xl bg-muted p-4">
        <h2 className="font-bold">ルールに違反した場合</h2>
        <p className="text-sm">
          禁止物の出品・要望は、管理者が予告なく削除することがあります。
          違反を繰り返した場合は、アカウントを利用停止にすることがあります。
        </p>
        <p className="text-sm">
          ここにない物でも、出品してよいか迷ったときは出品を控え、先生や管理者に相談してください。
        </p>
      </section>

      <div className="mt-8 text-center">
        <Button asChild variant="outline">
          <Link href="/items">出品一覧に戻る</Link>
        </Button>
      </div>
    </PageContainer>
  );
}
