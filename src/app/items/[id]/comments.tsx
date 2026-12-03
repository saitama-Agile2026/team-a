"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { COMMENT_MAX_LENGTH } from "@/lib/validation/comment";

type PublicComment = {
  id: number;
  body: string;
  createdAt: string;
  authorNickname: string;
};

export function ItemComments({
  itemId,
  comments,
}: {
  itemId: number;
  comments: PublicComment[];
}) {
  return (
    <section className="space-y-3" aria-labelledby="comments-heading">
      <h2 id="comments-heading" className="font-bold">
        コメント
      </h2>
      <p className="text-sm text-[var(--muted)]">
        成立するまでの質問は、ここに公開されます。
      </p>
      {comments.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">
          まだコメントはありません。
        </p>
      ) : (
        <ul className="space-y-3">
          {comments.map((comment) => (
            <li
              key={comment.id}
              className="space-y-1 rounded-xl border border-[var(--line)] p-4 text-sm"
            >
              <p className="text-[var(--muted)]">{comment.authorNickname}</p>
              <p className="whitespace-pre-wrap break-words">{comment.body}</p>
            </li>
          ))}
        </ul>
      )}
      <CommentForm itemId={itemId} />
    </section>
  );
}

function CommentForm({ itemId }: { itemId: number }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/items/${itemId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
    <form onSubmit={submit} className="space-y-2" noValidate>
      <label htmlFor="comment-body" className="block text-sm font-bold">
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
        className="w-full rounded-xl border border-[var(--line)] bg-white p-3 text-sm"
      />
      {error ? (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
      >
        {pending ? "投稿しています…" : "コメントする"}
      </button>
    </form>
  );
}
