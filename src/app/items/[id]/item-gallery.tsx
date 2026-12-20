"use client";

import { ImageOff } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

type Props = {
  title: string;
  images: { id: number; url: string }[];
};

/** 出品詳細の写真。サムネイルで大きい写真を切り替える */
export function ItemGallery({ title, images }: Props) {
  const [index, setIndex] = useState(0);
  const current = images[index];

  if (!current) {
    return (
      <div className="grid aspect-square place-items-center rounded-2xl border bg-muted">
        <div className="flex flex-col items-center gap-1 text-muted-foreground">
          <ImageOff className="size-9" aria-hidden="true" />
          <span className="text-sm">写真はありません</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative aspect-square overflow-hidden rounded-2xl border bg-muted">
        <Image
          src={current.url}
          alt={`${title}の写真（${index + 1}/${images.length}枚目）`}
          fill
          sizes="(min-width: 1024px) 50vw, 100vw"
          unoptimized
          priority
          className="object-contain"
        />
      </div>
      {images.length > 1 ? (
        <ul className="flex gap-2">
          {images.map((image, i) => (
            <li key={image.id}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`${i + 1}枚目の写真を表示`}
                aria-current={i === index ? "true" : undefined}
                className={cn(
                  "relative block size-16 cursor-pointer overflow-hidden rounded-lg border-2 bg-muted outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:size-20",
                  i === index ? "border-primary" : "border-transparent",
                )}
              >
                <Image
                  src={image.url}
                  alt=""
                  fill
                  sizes="80px"
                  unoptimized
                  className="object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
