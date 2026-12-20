"use client";

import { CircleAlert } from "lucide-react";
import Link from "next/link";
import { PageContainer } from "@/components/page-container";
import { Button } from "@/components/ui/button";

export default function ItemsError({ reset }: { reset: () => void }) {
  return (
    <PageContainer size="sm">
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed px-6 py-14 text-center">
        <CircleAlert className="size-10 text-destructive" aria-hidden="true" />
        <h1 className="text-xl font-bold">出品を読み込めませんでした</h1>
        <p className="text-sm text-muted-foreground">
          時間をおいて再度お試しください。
        </p>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Button type="button" onClick={reset}>
            もう一度読み込む
          </Button>
          <Button asChild variant="outline">
            <Link href="/items">出品一覧へ</Link>
          </Button>
        </div>
      </div>
    </PageContainer>
  );
}
