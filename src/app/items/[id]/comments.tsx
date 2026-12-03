"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import type { PublicComment } from "@/lib/comments/types";
import { formatDateTime } from "@/lib/format-datetime";
import { COMMENT_MAX_LENGTH } from "@/lib/validation/comment";

type Props = {
  itemId: number;
  comments: PublicComment[];
  canPost: boolean;
};

export function ItemComments({ itemId, comments, canPost }: Props) {
  return (
    <section aria-labelledby="comments-heading" className="mt-8">
      <h2
        id="comments-heading"
        className="text-[16px] font-bold text-[var(--text)]"
      >
        コメント
      </h2>
      <p className="mt-1 text-[12px] leading-relaxed text-[var(--muted)]">
        成立するまでの質問は、ここに公開されます。
      </p>
      {comments.length === 0 ? (
        <p className="mt-3 text-[13px] text-[var(--muted)]">
          まだコメントはありません。
        </p>
      ) : (
        <ul className="mt-3 flex flex-col gap-3">
          {comments.map((comment) => (
            <li
              key={comment.id}
              className="rounded-[16px] border border-[var(--line)] bg-[var(--input)] px-4 py-3"
            >
              <p className="text-[12px] text-[var(--muted)]">
                {comment.authorNickname}
                <span className="mx-1">・</span>
                {formatDateTime(comment.createdAt)}
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed whitespace-pre-wrap break-words text-[var(--text)]">
                {comment.body}
              </p>
            </li>
          ))}
        </ul>
      )}
      {canPost ? (
        <CommentForm itemId={itemId} />
      ) : (
        <p className="mt-4 text-[12px] text-[var(--muted)]">
          コメントするには{" "}
          <Link
            href={`/login?callbackUrl=${encodeURIComponent(`/items/${itemId}`)}`}
            className="font-extrabold text-[var(--accent)] hover:underline"
          >
            ログイン
          </Link>
          してください。
        </p>
      )}
    </section>
  );
}

function CommentForm({ itemId }: { itemId: number }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/items/${itemId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ body }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        fieldErrors?: Record<string, string>;
      } | null;
      if (!response.ok) {
        setError(
          data?.fieldErrors?.body ?? data?.error ?? "投稿に失敗しました",
        );
        setPending(false);
        return;
      }
      setBody("");
      setPending(false);
      router.refresh();
    } catch {
      setError("投稿に失敗しました");
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-4" noValidate>
      <label
        htmlFor="comment-body"
        className="mb-[7px] block text-[12px] font-extrabold text-[var(--text)]"
      >
        コメントを書く
      </label>
      <textarea
        id="comment-body"
        name="body"
        value={body}
        onChange={(event) => setBody(event.target.value)}
        maxLength={COMMENT_MAX_LENGTH}
        rows={4}
        required
        placeholder="受け渡し前の質問を書く"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "comment-body-error" : undefined}
        className={`w-full rounded-[12px] border bg-[var(--input)] px-[14px] py-[13px] text-[13px] text-[var(--text)] placeholder:text-[#a4aab3] focus:border-[var(--accent)] ${
          error ? "border-red-500" : "border-[var(--line)]"
        }`}
      />
      {error ? (
        <p
          id="comment-body-error"
          className="mt-1 text-[12px] font-medium text-red-600"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="mt-3 cursor-pointer rounded-[12px] bg-[var(--accent)] px-4 py-[10px] text-[12px] font-extrabold text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
      >
        {pending ? "投稿しています..." : "コメントする"}
      </button>
    </form>
  );
}
