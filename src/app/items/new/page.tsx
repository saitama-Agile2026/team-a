import type { Metadata } from "next";
import { Suspense } from "react";
import { PageContainer, PageHeading } from "@/components/page-container";
import { requireUser } from "@/lib/auth/authz";
import { ItemForm } from "./item-form";

export const metadata: Metadata = { title: "出品する" };

export default function NewItemPage() {
  return (
    <PageContainer size="md">
      <PageHeading
        title="出品する"
        description="写真と説明を入れて、交換したい物を公開します。"
      />
      <Suspense fallback={<output>読み込んでいます…</output>}>
        <NewItem />
      </Suspense>
    </PageContainer>
  );
}

async function NewItem() {
  await requireUser();
  return <ItemForm />;
}
