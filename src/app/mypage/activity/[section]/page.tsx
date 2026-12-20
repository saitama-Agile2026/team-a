import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink, PageContainer } from "@/components/page-container";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/authz";
import {
  activityTitles,
  getProfileActivityPage,
  isActivitySection,
} from "@/lib/profile-activity";

const statusLabels: Record<string, string> = {
  open: "公開中",
  matched: "進行中",
  completed: "完了",
  closed: "取り下げ",
  pending: "返答待ち",
  accepted: "承諾済み",
  declined: "見送り",
  cancelled: "キャンセル",
};

export const metadata: Metadata = { title: "交換の活動" };

type Props = PageProps<"/mypage/activity/[section]">;

export default function ActivityPage(props: Props) {
  return (
    <PageContainer size="md">
      <BackLink href="/mypage">マイページ</BackLink>
      <Suspense
        fallback={
          <output aria-label="読み込んでいます" className="block space-y-3">
            <Skeleton className="h-9 w-1/2" />
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-16 w-full rounded-xl" />
          </output>
        }
      >
        <ActivityList {...props} />
      </Suspense>
    </PageContainer>
  );
}

async function ActivityList({ params, searchParams }: Props) {
  const user = await requireUser();
  const { section } = await params;
  if (!isActivitySection(section)) notFound();
  const { page: value } = await searchParams;
  const page = typeof value === "string" ? Number(value) : 1;
  if (!Number.isSafeInteger(page) || page < 1 || page > 1000000) notFound();
  const { rows, hasNext } = await getProfileActivityPage(
    user.id,
    section,
    page,
  );
  if (!rows.length && page > 1) notFound();
  const base = `/mypage/activity/${section}`;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold sm:text-3xl">
        {activityTitles[section]}
      </h1>
      {rows.length ? (
        <ul className="divide-y rounded-xl border bg-card">
          {rows.map((row) => (
            <li key={row.id}>
              <Link
                className="flex min-h-14 items-center gap-3 px-4 py-3 outline-none transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
                href={row.href}
              >
                <span className="min-w-0 flex-1 font-semibold break-words">
                  {row.title}
                </span>
                <Badge variant="secondary">{statusLabels[row.status]}</Badge>
                <ChevronRight
                  className="size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          該当する項目はありません。
        </p>
      )}
      {page > 1 || hasNext ? (
        <nav
          aria-label="ページ移動"
          className="flex items-center justify-between gap-3 text-sm"
        >
          <div className="min-w-24">
            {page > 1 ? (
              <Button asChild variant="outline">
                <Link href={`${base}?page=${page - 1}`}>前へ</Link>
              </Button>
            ) : null}
          </div>
          <span className="text-muted-foreground">{page}ページ</span>
          <div className="min-w-24 text-right">
            {hasNext ? (
              <Button asChild variant="outline">
                <Link href={`${base}?page=${page + 1}`}>次へ</Link>
              </Button>
            ) : null}
          </div>
        </nav>
      ) : null}
    </div>
  );
}
