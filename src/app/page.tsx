import { ArrowLeftRight, MessageCircle, PackageCheck } from "lucide-react";
import Link from "next/link";
import { PageContainer } from "@/components/page-container";
import { Button } from "@/components/ui/button";

// ログイン済みの場合は proxy.ts が /items へリダイレクトするため、ここは未ログイン向けの紹介ページ
const STEPS = [
  {
    icon: PackageCheck,
    title: "出品する",
    body: "いらなくなった教科書や日用品を、写真つきで出品します。",
  },
  {
    icon: ArrowLeftRight,
    title: "交換を申し込む",
    body: "ほしい物を見つけたら、差し出す物を添えて申し込みます。",
  },
  {
    icon: MessageCircle,
    title: "学内で手渡し",
    body: "チャットで日時を決めて、学校で受け渡します。",
  },
] as const;

export default function Home() {
  return (
    <>
      <section className="border-b bg-accent/60">
        <PageContainer
          size="md"
          className="flex flex-col items-center gap-6 py-14 text-center sm:py-20"
        >
          <h1 className="text-3xl leading-tight font-black tracking-tight text-balance sm:text-5xl">
            <span className="inline-block">学内で、</span>
            <span className="inline-block">モノを交換しよう</span>
          </h1>
          <p className="max-w-md text-base text-muted-foreground sm:text-lg">
            教科書や日用品を出品して、SIWの仲間と手渡しで交換できます。
          </p>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Button asChild size="lg">
              <Link href="/register">無料で新規登録</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/login">ログイン</Link>
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            利用には学校メールアドレスでの登録が必要です。
          </p>
        </PageContainer>
      </section>
      <PageContainer size="lg">
        <h2 className="mb-6 text-center text-xl font-bold sm:text-2xl">
          はじめかた
        </h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, body }, index) => (
            <li
              key={title}
              className="flex flex-col items-center gap-3 rounded-2xl border bg-card p-6 text-center"
            >
              <span
                aria-hidden="true"
                className="grid size-12 place-items-center rounded-full bg-accent text-accent-foreground"
              >
                <Icon className="size-6" />
              </span>
              <h3 className="font-bold">
                <span className="mr-1 text-muted-foreground">{index + 1}.</span>
                {title}
              </h3>
              <p className="text-sm text-muted-foreground">{body}</p>
            </li>
          ))}
        </ol>
      </PageContainer>
    </>
  );
}
