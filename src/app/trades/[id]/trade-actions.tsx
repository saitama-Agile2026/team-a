"use client";

import { CircleCheck, RefreshCw, SendHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FormTextarea } from "@/components/form-textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  TRADE_MESSAGE_LIMIT,
  TRADE_REASON_LIMIT,
} from "@/lib/validation/trade";

function useTradeSubmit(path: string) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);
  const [error, setError] = useState("");

  async function submit(
    payload: Record<string, string>,
    onSuccess?: () => void,
  ) {
    if (submitting.current) return;
    submitting.current = true;
    setPending(true);
    setError("");
    try {
      const response = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        setError(result?.error ?? "処理に失敗しました");
        if (response.status === 409) router.refresh();
        return;
      }
      onSuccess?.();
      router.refresh();
    } catch {
      setError("通信に失敗しました。もう一度お試しください。");
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return { submit, pending, error };
}

export function TradeAutoRefresh({ active }: { active: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    function refreshWhenVisible() {
      if (document.visibilityState === "visible") router.refresh();
    }
    const interval = window.setInterval(refreshWhenVisible, 5000);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [active, router]);
  return null;
}

export function TradeCheckForm({
  tradeId,
  canConfirm,
}: {
  tradeId: number;
  canConfirm: boolean;
}) {
  const { submit, pending, error } = useTradeSubmit(`/api/trades/${tradeId}`);
  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  if (!canConfirm || confirmed) {
    return (
      <Card className="py-4">
        <CardContent className="flex items-center gap-3 px-4 sm:px-6">
          <CircleCheck
            className="size-5 shrink-0 text-success"
            aria-hidden="true"
          />
          <output className="block text-sm font-semibold">
            確認済みです。相手の確認を待っています。
          </output>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="gap-5 py-5">
      <CardContent className="space-y-5 px-4 sm:px-6">
        <div className="space-y-1">
          <h2 className="font-bold">現物確認</h2>
          <p className="text-sm text-muted-foreground">
            受け取った物を確認して、問題なければ OK を押してください。
          </p>
        </div>
        <Button
          type="button"
          size="lg"
          className="w-full sm:w-auto"
          disabled={pending}
          onClick={() => void submit({ check: "ok" }, () => setConfirmed(true))}
        >
          問題なし（OK）
        </Button>
        <form
          className="space-y-3 border-t pt-5"
          onSubmit={(event) => {
            event.preventDefault();
            void submit({ check: "unsatisfied", reason }, () => setReason(""));
          }}
        >
          <FormTextarea
            name="cancel-reason"
            id="cancel-reason"
            label="不満がある場合の理由"
            maxLength={TRADE_REASON_LIMIT}
            readOnly={pending}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            required
            hint="不満ありを送信すると、取引はキャンセルされます。"
          />
          <Button type="submit" variant="outline" disabled={pending}>
            不満ありで送信
          </Button>
        </form>
        {error ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}

type ChatProps = {
  tradeId: number;
  userId: number;
  active: boolean;
  messages: { id: number; senderId: number; body: string }[];
};

export function TradeChat({ tradeId, userId, active, messages }: ChatProps) {
  const router = useRouter();
  const { submit, pending, error } = useTradeSubmit(
    `/api/trades/${tradeId}/messages`,
  );
  const [message, setMessage] = useState("");

  return (
    <section aria-label="メッセージ" className="space-y-4">
      <TradeAutoRefresh active={active} />
      <div className="flex justify-end">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => router.refresh()}
        >
          <RefreshCw aria-hidden="true" />
          メッセージを更新
        </Button>
      </div>
      <div className="min-h-64 rounded-2xl border bg-muted/40 p-3 sm:p-4">
        {messages.length === 0 ? (
          <p className="py-16 text-center text-sm text-muted-foreground">
            メッセージはまだありません。
          </p>
        ) : (
          <ol className="flex flex-col gap-3">
            {messages.map((entry) => {
              const mine = entry.senderId === userId;
              return (
                <li
                  key={entry.id}
                  className={cn(
                    "max-w-[85%] rounded-2xl px-4 py-2.5",
                    mine
                      ? "self-end rounded-br-md bg-primary text-primary-foreground"
                      : "self-start rounded-bl-md border bg-background",
                  )}
                >
                  <span
                    className={cn(
                      "text-xs font-semibold",
                      mine
                        ? "text-primary-foreground/90"
                        : "text-muted-foreground",
                    )}
                  >
                    {mine ? "自分" : "相手"}
                  </span>
                  <p className="text-sm break-words whitespace-pre-wrap">
                    {entry.body}
                  </p>
                </li>
              );
            })}
          </ol>
        )}
      </div>
      {active ? (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            void submit({ body: message }, () => setMessage(""));
          }}
        >
          <FormTextarea
            name="trade-message"
            id="trade-message"
            label="メッセージ"
            maxLength={TRADE_MESSAGE_LIMIT}
            readOnly={pending}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            required
          />
          <Button type="submit" disabled={pending}>
            <SendHorizontal aria-hidden="true" />
            送信
          </Button>
        </form>
      ) : (
        <p className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">
          取引が終了したため、メッセージは閲覧のみ可能です。
        </p>
      )}
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  );
}
