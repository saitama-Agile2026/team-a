import type { Metadata } from "next";
import Link from "next/link";
import { BrandHeader, KururiShell } from "@/components/kururi-shell";

export const metadata: Metadata = {
  title: "取引禁止物ガイドライン | くるり",
};

type ProhibitedCategory = {
  icon: string;
  title: string;
  examples: string;
  reason: string;
};

const PROHIBITED: ProhibitedCategory[] = [
  {
    icon: "💴",
    title: "現金・金券類",
    examples:
      "現金、硬貨、商品券、ギフトカード、プリペイドカード、図書カード、切手、チケット類",
    reason: "物々交換の範囲を超えた金銭のやり取りになるため。",
  },
  {
    icon: "⚠️",
    title: "危険物",
    examples:
      "刃物（ナイフ・包丁など）、ライター用ガス・スプレー缶・燃料、薬品、花火、エアガン",
    reason: "受け渡しや保管の際にけがや事故につながるおそれがあるため。",
  },
  {
    icon: "🍶",
    title: "お酒",
    examples:
      "ビール、日本酒、ワインなどアルコールを含む飲料（未開封でも不可）",
    reason: "未成年の利用者がいるため。",
  },
  {
    icon: "🚬",
    title: "タバコ類",
    examples: "紙巻きタバコ、加熱式タバコ（本体・スティック）、電子タバコ",
    reason: "未成年の利用者がいるため。",
  },
  {
    icon: "🏷️",
    title: "偽物・海賊版",
    examples:
      "ブランドの偽物・コピー品、違法にコピーしたソフトウェア・書籍・DVD",
    reason: "法律で禁止されているため。",
  },
  {
    icon: "💊",
    title: "医薬品・医療機器",
    examples: "市販薬・処方薬、コンタクトレンズ",
    reason: "法律上、個人間での譲渡が制限されているため。",
  },
  {
    icon: "🙅",
    title: "自分の物ではない物",
    examples: "借りている物、学校の備品、拾った物、盗品",
    reason: "持ち主の許可なく渡すことはできないため。",
  },
];

export default function GuidelinesPage() {
  return (
    <KururiShell>
      <div className="p-7">
        <BrandHeader />
        <div className="mx-auto w-full max-w-[clamp(32rem,67vw,64rem)]">
          <h1 className="my-6 text-2xl font-bold">取引禁止物ガイドライン</h1>
          <p className="text-sm leading-[1.8] text-[var(--muted)]">
            くるりでは、安全に交換できるよう、次の物の出品・交換の要望を禁止しています。
            出品や要望を送る前に確認してください。
          </p>

          <ul className="mt-6 space-y-3">
            {PROHIBITED.map((category) => (
              <li
                key={category.title}
                className="rounded-xl border border-[var(--line)] bg-white p-4"
              >
                <h2 className="flex items-center gap-2 font-bold">
                  <span aria-hidden="true">{category.icon}</span>
                  {category.title}
                </h2>
                <p className="mt-2 text-sm leading-[1.7]">
                  例：{category.examples}
                </p>
                <p className="mt-1 text-xs leading-[1.7] text-[var(--muted)]">
                  {category.reason}
                </p>
              </li>
            ))}
          </ul>

          <section className="mt-8 space-y-2">
            <h2 className="font-bold">ルールに違反した場合</h2>
            <p className="text-sm leading-[1.8]">
              禁止物の出品・要望は、管理者が予告なく削除することがあります。
              違反を繰り返した場合は、アカウントを利用停止にすることがあります。
            </p>
            <p className="text-sm leading-[1.8]">
              ここにない物でも、出品してよいか迷ったときは出品を控え、先生や管理者に相談してください。
            </p>
          </section>

          <Link
            href="/items"
            className="mt-8 block text-center text-sm underline"
          >
            出品一覧に戻る
          </Link>
        </div>
      </div>
    </KururiShell>
  );
}
