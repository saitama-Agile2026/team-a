"use client";

import { CircleAlert } from "lucide-react";
import { useActionState } from "react";
import { FormField } from "@/components/form-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { MfaState } from "./mfa-actions";

type Props = {
  action: (state: MfaState, formData: FormData) => Promise<MfaState>;
  label: string;
  hint?: string;
  submitLabel: string;
  pendingLabel: string;
};

/** 認証コードを1つ入力して送るフォーム（ログインの2段階目・認証アプリの初期設定で共通） */
export function MfaCodeForm({
  action,
  label,
  hint,
  submitLabel,
  pendingLabel,
}: Props) {
  const [state, formAction, pending] = useActionState<MfaState, FormData>(
    action,
    {},
  );

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      {state.error ? (
        <Alert variant="destructive" className="border-destructive/30">
          <CircleAlert aria-hidden="true" />
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}
      <FormField
        label={label}
        name="code"
        type="text"
        autoComplete="one-time-code"
        autoCapitalize="characters"
        spellCheck={false}
        maxLength={32}
        hint={hint}
        required
      />
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? pendingLabel : submitLabel}
      </Button>
    </form>
  );
}
