import { ImageOff } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";

export type ItemCardData = {
  id: number;
  title: string;
  category: string;
  condition: string;
  nickname: string;
  wantedText: string | null;
  imageUrl: string | null;
};

/** 出品一覧に並べるカード（画像が主役） */
export function ItemCard({ item }: { item: ItemCardData }) {
  return (
    <Link
      href={`/items/${item.id}`}
      className="group block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <div className="relative aspect-square overflow-hidden rounded-xl border bg-muted">
        {item.imageUrl ? (
          <Image
            src={item.imageUrl}
            alt=""
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            unoptimized
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full place-items-center">
            <div className="flex flex-col items-center gap-1 text-muted-foreground">
              <ImageOff className="size-7" aria-hidden="true" />
              <span className="text-xs">写真なし</span>
            </div>
          </div>
        )}
      </div>
      <div className="mt-2.5 space-y-1">
        <h2 className="line-clamp-2 text-sm leading-snug font-semibold break-words group-hover:underline sm:text-base">
          {item.title}
        </h2>
        <p className="text-xs text-muted-foreground">
          {item.category} ・ {item.condition}
        </p>
        {item.wantedText ? (
          <p className="line-clamp-1 text-xs break-words">
            <span className="mr-1 font-bold text-accent-foreground">
              ほしい
            </span>
            {item.wantedText}
          </p>
        ) : null}
        <p className="truncate text-xs text-muted-foreground">
          {item.nickname}
        </p>
      </div>
    </Link>
  );
}

/** 一覧の読み込み中表示 */
export function ItemGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <output
      aria-label="出品を読み込んでいます"
      className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-4"
    >
      {Array.from({ length: count }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 固定個数の見た目だけのスケルトン
        <div key={i} className="space-y-2.5">
          <Skeleton className="aspect-square w-full rounded-xl" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </output>
  );
}

/** 出品の状態バッジ用ラベル */
export const ITEM_STATUS_LABELS = {
  open: "公開中",
  matched: "交換成立",
  completed: "交換完了",
  closed: "公開終了",
} as const;
