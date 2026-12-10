import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BrandHeader, KururiShell } from "@/components/kururi-shell";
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

type Props = PageProps<"/mypage/activity/[section]">;

export default function ActivityPage(props: Props) {
  return (
    <KururiShell>
      <div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6 sm:px-7">
        <BrandHeader />
        <Link href="/mypage" className="ui-back">
          マイページに戻る
        </Link>
        <Suspense fallback={<p>読み込んでいます…</p>}>
          <ActivityList {...props} />
        </Suspense>
      </div>
    </KururiShell>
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
    <>
      <h1 className="text-2xl font-bold">{activityTitles[section]}</h1>
      {rows.length ? (
        <ul className="divide-y divide-[var(--line)] rounded-xl border border-[var(--line)] bg-[var(--input)] px-4">
          {rows.map((row) => (
            <li
              key={row.id}
              className="flex items-baseline justify-between gap-3 py-3 text-base"
            >
              <Link className="min-w-0 break-words underline" href={row.href}>
                {row.title}
              </Link>
              <span className="shrink-0 rounded-full bg-[var(--soft)] px-2.5 py-1 text-xs font-bold text-[var(--accent)]">
                {statusLabels[row.status]}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-[var(--muted)]">
          該当する項目はありません。
        </p>
      )}
      {(page > 1 || hasNext) && (
        <nav
          aria-label="ページ移動"
          className="flex justify-between gap-3 text-sm"
        >
          {page > 1 ? (
            <Link href={`${base}?page=${page - 1}`} className="underline">
              前へ
            </Link>
          ) : (
            <span />
          )}
          <span>{page}ページ</span>
          {hasNext ? (
            <Link href={`${base}?page=${page + 1}`} className="underline">
              次へ
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}
