import { PackageSearch, SlidersHorizontal } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import { FormField } from "@/components/form-field";
import { FormSelect } from "@/components/form-select";
import { ItemCard, ItemGridSkeleton } from "@/components/item-card";
import { PageContainer, PageHeading } from "@/components/page-container";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/authz";
import { itemSearchHref, itemSearchSchema } from "@/lib/item-search";
import { ITEMS_PAGE_SIZE, listItems } from "@/lib/items";
import { ITEM_CONDITIONS } from "@/lib/validation/items";

export const metadata: Metadata = { title: "出品一覧" };

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function ItemsPage(props: Props) {
  return (
    <PageContainer>
      <Suspense
        fallback={
          <>
            <PageHeading title="出品一覧" />
            <ItemGridSkeleton />
          </>
        }
      >
        <ItemList {...props} />
      </Suspense>
    </PageContainer>
  );
}

async function ItemList({ searchParams }: Props) {
  await requireUser();
  const parsed = itemSearchSchema.safeParse(await searchParams);
  if (!parsed.success) {
    return (
      <>
        <PageHeading title="出品一覧" />
        <EmptyState
          title="検索条件が正しくありません"
          action={
            <Button asChild variant="outline">
              <Link href="/items">条件をクリア</Link>
            </Button>
          }
        />
      </>
    );
  }

  const search = parsed.data;
  const { page } = search;
  const rows = await listItems(page, search);
  const hasDetailFilter = Boolean(
    search.category || search.condition || search.wanted,
  );
  const filtered = Boolean(search.q || hasDetailFilter);
  const hasNext = rows.length > ITEMS_PAGE_SIZE;

  return (
    <>
      <PageHeading
        title={search.q ? `「${search.q}」の検索結果` : "出品一覧"}
        description={
          search.q ? undefined : "学内のみんなが出品している物を探せます"
        }
        action={
          filtered ? (
            <Button asChild variant="ghost">
              <Link href="/items">条件をクリア</Link>
            </Button>
          ) : undefined
        }
      />

      <details
        key={itemSearchHref(search, 1)}
        open={hasDetailFilter}
        className="group/filter mb-6 rounded-xl border bg-card"
      >
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 rounded-xl px-4 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          絞り込み
          {hasDetailFilter ? (
            <span className="rounded-full bg-accent px-2 py-0.5 text-xs text-accent-foreground">
              条件あり
            </span>
          ) : null}
        </summary>
        <form
          action="/items"
          method="get"
          aria-label="出品の絞り込み"
          className="space-y-4 border-t p-4"
        >
          {search.q ? <input type="hidden" name="q" value={search.q} /> : null}
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField
              label="カテゴリ"
              name="category"
              defaultValue={search.category}
              maxLength={50}
              placeholder="カテゴリ名（完全一致）"
            />
            <FormSelect
              label="商品の状態"
              name="condition"
              defaultValue={search.condition}
            >
              <option value="">すべて</option>
              {ITEM_CONDITIONS.map((condition) => (
                <option key={condition}>{condition}</option>
              ))}
            </FormSelect>
            <FormField
              label="交換で欲しい物"
              name="wanted"
              defaultValue={search.wanted}
              maxLength={100}
              placeholder="例：電卓"
            />
          </div>
          <Button type="submit">この条件で絞り込む</Button>
        </form>
      </details>

      {rows.length === 0 ? (
        <EmptyState
          title={
            filtered ? "条件に合う出品はありません" : "まだ出品がありません"
          }
          description={
            filtered
              ? "キーワードや絞り込み条件を変えてみてください。"
              : "最初の出品者になってみませんか？"
          }
          action={
            filtered ? (
              <Button asChild variant="outline">
                <Link href="/items">すべての出品を見る</Link>
              </Button>
            ) : (
              <Button asChild>
                <Link href="/items/new">出品する</Link>
              </Button>
            )
          }
        />
      ) : (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-4">
          {rows.slice(0, ITEMS_PAGE_SIZE).map((item) => (
            <li key={item.id} className="min-w-0">
              <ItemCard item={item} />
            </li>
          ))}
        </ul>
      )}

      {page > 1 || hasNext ? (
        <nav
          aria-label="一覧のページ"
          className="mt-8 flex items-center justify-between gap-2 text-sm"
        >
          <div className="min-w-24">
            {page > 1 ? (
              <Button asChild variant="outline">
                <Link href={itemSearchHref(search, page - 1)}>前へ</Link>
              </Button>
            ) : null}
          </div>
          <span className="text-muted-foreground">{page}ページ</span>
          <div className="min-w-24 text-right">
            {hasNext ? (
              <Button asChild variant="outline">
                <Link href={itemSearchHref(search, page + 1)}>次へ</Link>
              </Button>
            ) : null}
          </div>
        </nav>
      ) : null}
    </>
  );
}

function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-14 text-center">
      <PackageSearch
        className="size-10 text-muted-foreground"
        aria-hidden="true"
      />
      <p className="font-bold">{title}</p>
      {description ? (
        <p className="text-sm text-muted-foreground">{description}</p>
      ) : null}
      {action}
    </div>
  );
}
