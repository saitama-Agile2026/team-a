import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { BrandHeader, KururiShell } from "@/components/kururi-shell";
import { requireUser } from "@/lib/auth/authz";
import { itemSearchHref, itemSearchSchema } from "@/lib/item-search";
import { ITEMS_PAGE_SIZE, listItems } from "@/lib/items";
import { ITEM_CONDITIONS } from "@/lib/validation/items";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const fieldClass =
  "min-h-11 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-base";

export default function ItemsPage(props: Props) {
  return (
    <KururiShell>
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:p-7">
        <BrandHeader />
        <div className="my-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-black sm:text-3xl">出品一覧</h1>
          <Link href="/items/new" className="ui-button">
            出品する
          </Link>
        </div>
        <Suspense fallback={<output>出品を読み込んでいます…</output>}>
          <ItemList {...props} />
        </Suspense>
      </div>
    </KururiShell>
  );
}

async function ItemList({ searchParams }: Props) {
  await requireUser();
  const parsed = itemSearchSchema.safeParse(await searchParams);
  if (!parsed.success) {
    return (
      <div className="ui-panel text-center">
        <p>検索条件が正しくありません。</p>
        <Link href="/items" className="ui-back">
          条件をクリア
        </Link>
      </div>
    );
  }

  const search = parsed.data;
  const { page } = search;
  const rows = await listItems(page, search);
  const filtered = Boolean(
    search.q || search.category || search.condition || search.wanted,
  );
  const hasNext = rows.length > ITEMS_PAGE_SIZE;
  return (
    <>
      <form
        key={itemSearchHref(search, 1)}
        action="/items"
        method="get"
        className="ui-panel mb-6 space-y-3"
        aria-label="出品の検索"
      >
        <label htmlFor="search-q" className="block text-sm font-bold">
          キーワード
        </label>
        <div className="flex gap-2">
          <input
            id="search-q"
            name="q"
            defaultValue={search.q}
            maxLength={100}
            placeholder="タイトル・説明から検索"
            className={fieldClass}
          />
          <button type="submit" className="ui-button shrink-0">
            検索
          </button>
        </div>
        <details
          open={Boolean(search.category || search.condition || search.wanted)}
          className="border-t border-[var(--line)] pt-2"
        >
          <summary className="cursor-pointer rounded-lg px-1 py-2 text-sm font-bold text-[var(--accent)]">
            カテゴリ・状態・欲しい物で絞り込む
          </summary>
          <div className="mt-2 grid gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="search-category"
                className="mb-1 block text-sm font-bold"
              >
                カテゴリ
              </label>
              <input
                id="search-category"
                name="category"
                defaultValue={search.category}
                maxLength={50}
                placeholder="カテゴリ名（完全一致）"
                className={fieldClass}
              />
            </div>
            <div>
              <label
                htmlFor="search-condition"
                className="mb-1 block text-sm font-bold"
              >
                商品の状態
              </label>
              <select
                id="search-condition"
                name="condition"
                defaultValue={search.condition}
                className={fieldClass}
              >
                <option value="">すべて</option>
                {ITEM_CONDITIONS.map((condition) => (
                  <option key={condition}>{condition}</option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="search-wanted"
                className="mb-1 block text-sm font-bold"
              >
                交換で欲しい物
              </label>
              <input
                id="search-wanted"
                name="wanted"
                defaultValue={search.wanted}
                maxLength={100}
                className={fieldClass}
              />
            </div>
          </div>
        </details>
        {filtered && (
          <Link href="/items" className="ui-back">
            条件をクリア
          </Link>
        )}
      </form>

      {rows.length === 0 ? (
        <div className="ui-panel text-center">
          <p className="font-bold">
            {filtered
              ? "検索条件に合う出品はありません"
              : "表示できる出品はありません"}
          </p>
          {filtered && (
            <Link href="/items" className="ui-back">
              すべての出品を見る
            </Link>
          )}
        </div>
      ) : (
        <ul className="flex flex-wrap justify-center gap-4">
          {rows.slice(0, ITEMS_PAGE_SIZE).map((item) => (
            <li
              key={item.id}
              className="w-full min-w-0 min-[390px]:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)]"
            >
              <Link
                href={`/items/${item.id}`}
                className="block h-full overflow-hidden rounded-2xl border border-[var(--line)] bg-white transition-colors hover:border-[var(--accent)]"
              >
                {item.imageUrl ? (
                  <Image
                    src={item.imageUrl}
                    alt=""
                    width={320}
                    height={200}
                    unoptimized
                    className="aspect-[8/5] w-full object-cover"
                  />
                ) : (
                  <div className="grid aspect-[8/5] place-items-center bg-[var(--soft)] px-2 text-xs text-[var(--muted)]">
                    写真なし
                  </div>
                )}
                <div className="space-y-2 p-3 sm:p-4">
                  <p className="break-words text-xs font-medium text-[var(--muted)]">
                    {item.category} ・ {item.condition}
                  </p>
                  <h2 className="break-words font-bold">{item.title}</h2>
                  <p className="break-words text-sm text-[var(--muted)]">
                    {item.nickname}
                  </p>
                  {item.wantedText && (
                    <p className="line-clamp-2 break-words text-sm">
                      希望：{item.wantedText}
                    </p>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {(page > 1 || hasNext) && (
        <nav
          aria-label="一覧のページ"
          className="mt-6 flex items-center justify-between gap-2 text-sm"
        >
          <div>
            {page > 1 && (
              <Link
                href={itemSearchHref(search, page - 1)}
                className="ui-button-secondary"
              >
                前へ
              </Link>
            )}
          </div>
          <span>{page}ページ</span>
          <div>
            {hasNext && (
              <Link
                href={itemSearchHref(search, page + 1)}
                className="ui-button-secondary"
              >
                次へ
              </Link>
            )}
          </div>
        </nav>
      )}
    </>
  );
}
