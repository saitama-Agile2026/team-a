"use client";

import { CircleAlert } from "lucide-react";
import { useActionState } from "react";
import { FormField } from "@/components/form-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { type ReenrollState, reenrollAction } from "./actions";

/** 認証アプリの再設定フォーム。setup は画面表示時に発行した「新しい秘密」の暗号化トークン */
export function ReenrollForm({ setup }: { setup: string }) {
  const [state, formAction, pending] = useActionState<ReenrollState, FormData>(
    reenrollAction,
    {},
  );

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      <input type="hidden" name="setup" value={setup} />
      {state.error ? (
        <Alert variant="destructive" className="border-destructive/30">
          <CircleAlert aria-hidden="true" />
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}
      <FormField
        label="いまの認証コード（本人確認）"
        name="current"
        type="text"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        maxLength={32}
        hint="いまの認証アプリの6桁、または未使用のバックアップコードを入力してください。"
        required
      />
      <FormField
        label="新しい認証アプリのコード（6桁）"
        name="code"
        type="text"
        autoComplete="one-time-code"
        inputMode="numeric"
        spellCheck={false}
        maxLength={8}
        hint="上のQRコードを読み取った認証アプリに表示されている最新の6桁です。"
        required
      />
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? "確認中…" : "認証アプリを入れ替える"}
      </Button>
    </form>
  );
}
