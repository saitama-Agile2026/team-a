"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  TRADE_MESSAGE_LIMIT,
  TRADE_REASON_LIMIT,
} from "@/lib/validation/trade";

const buttonClass = "ui-button";
const inputClass =
  "w-full rounded-xl border border-[var(--line)] bg-[var(--input)] p-3";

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
      <output className="ui-panel block">
        確認済みです。相手の確認を待っています。
      </output>
    );
  }

  return (
    <section className="ui-panel space-y-3">
      <h2 className="font-bold">現物確認</h2>
      <button
        type="button"
        className={buttonClass}
        disabled={pending}
        onClick={() => void submit({ check: "ok" }, () => setConfirmed(true))}
      >
        OK
      </button>
      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          void submit({ check: "unsatisfied", reason }, () => setReason(""));
        }}
      >
        <label htmlFor="cancel-reason" className="block text-sm font-bold">
          不満がある場合の理由
        </label>
        <textarea
          id="cancel-reason"
          className={inputClass}
          maxLength={TRADE_REASON_LIMIT}
          readOnly={pending}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          required
        />
        <p className="text-sm">
          不満ありを送信すると、取引はキャンセルされます。
        </p>
        <button
          type="submit"
          className="ui-button-secondary"
          disabled={pending}
        >
          不満あり
        </button>
      </form>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </section>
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
    <section aria-label="メッセージ" className="ui-panel space-y-4">
      <TradeAutoRefresh active={active} />
      <div className="flex justify-end">
        <button
          type="button"
          className="ui-back"
          onClick={() => router.refresh()}
        >
          メッセージを更新
        </button>
      </div>
      {messages.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">
          メッセージはまだありません。
        </p>
      ) : (
        <ol className="flex flex-col gap-2">
          {messages.map((entry) => (
            <li
              key={entry.id}
              className={
                entry.senderId === userId
                  ? "max-w-[85%] self-end rounded-xl bg-[var(--soft)] p-3"
                  : "max-w-[85%] self-start rounded-xl border border-[var(--line)] p-3"
              }
            >
              <span className="text-xs font-bold">
                {entry.senderId === userId ? "自分" : "相手"}
              </span>
              <p className="whitespace-pre-wrap break-words">{entry.body}</p>
            </li>
          ))}
        </ol>
      )}
      {active ? (
        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            void submit({ body: message }, () => setMessage(""));
          }}
        >
          <label htmlFor="trade-message" className="block text-sm font-bold">
            メッセージ
          </label>
          <textarea
            id="trade-message"
            className={inputClass}
            maxLength={TRADE_MESSAGE_LIMIT}
            readOnly={pending}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            required
          />
          <button type="submit" className={buttonClass} disabled={pending}>
            送信
          </button>
        </form>
      ) : (
        <p className="text-sm text-[var(--muted)]">
          取引が終了したため、メッセージは閲覧のみ可能です。
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </section>
  );
}
