import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const widths = {
  /** ログイン・登録などの小さなフォーム */
  sm: "max-w-md",
  /** 出品フォーム・取引・チャットなど */
  md: "max-w-3xl",
  /** 一覧・出品詳細 */
  lg: "max-w-6xl",
} as const;

type ContainerProps = {
  size?: keyof typeof widths;
  className?: string;
  children: ReactNode;
};

/** ページ本体の幅と余白を揃えるコンテナ */
export function PageContainer({
  size = "lg",
  className,
  children,
}: ContainerProps) {
  return (
    <div
      className={cn(
        "mx-auto w-full px-4 py-6 sm:px-6 sm:py-8",
        widths[size],
        className,
      )}
    >
      {children}
    </div>
  );
}

type PageHeadingProps = {
  title: string;
  description?: ReactNode;
  /** タイトル右側の操作（ボタンなど） */
  action?: ReactNode;
  className?: string;
};

/** ページ見出し（h1）。画面ごとに1つだけ置く */
export function PageHeading({
  title,
  description,
  action,
  className,
}: PageHeadingProps) {
  return (
    <div
      className={cn(
        "mb-6 flex flex-wrap items-end justify-between gap-3",
        className,
      )}
    >
      <div className="min-w-0 space-y-1">
        <h1 className="text-2xl font-bold tracking-tight break-words sm:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

/** 「← 戻る」リンク */
export function BackLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="-ml-2 mb-3 inline-flex min-h-11 items-center gap-0.5 rounded-lg px-2 text-sm font-medium text-muted-foreground hover:text-foreground"
    >
      <ChevronLeft className="size-4" aria-hidden="true" />
      {children}
    </Link>
  );
}
