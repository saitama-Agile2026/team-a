"use client";

import { CircleAlert, CircleCheck } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { FormField } from "@/components/form-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { type LoginState, loginAction } from "./actions";

export function LoginForm() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") ?? "";
  const registered = searchParams.get("registered") === "1";
  const expired = searchParams.get("expired") === "1";

  const [state, formAction, pending] = useActionState<LoginState, FormData>(
    loginAction,
    {},
  );

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      {registered && !state.error ? (
        <Alert className="border-success/30 bg-success-soft text-success">
          <CircleCheck aria-hidden="true" />
          <AlertDescription className="text-success">
            登録が完了しました。ログインしてください。
          </AlertDescription>
        </Alert>
      ) : null}
      {expired && !state.error ? (
        <Alert className="border-border">
          <CircleAlert aria-hidden="true" />
          <AlertDescription>
            ログインの有効期限が切れました。もう一度ログインしてください。
          </AlertDescription>
        </Alert>
      ) : null}
      {state.error ? (
        <Alert variant="destructive" className="border-destructive/30">
          <CircleAlert aria-hidden="true" />
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <FormField
        label="学校メールアドレス"
        name="email"
        type="email"
        placeholder="学校指定のメールアドレス"
        autoComplete="email"
        defaultValue={state.email}
        error={state.fieldErrors?.email}
        required
      />
      <FormField
        label="パスワード"
        name="password"
        type="password"
        placeholder="パスワードを入力"
        autoComplete="current-password"
        error={state.fieldErrors?.password}
        required
      />
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? "ログイン中…" : "ログインする"}
      </Button>
    </form>
  );
}
