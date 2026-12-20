"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { FormTextarea } from "@/components/form-textarea";
import { Button } from "@/components/ui/button";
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
    <section className="space-y-4" aria-labelledby="comments-heading">
      <div className="space-y-1">
        <h2 id="comments-heading" className="text-lg font-bold">
          コメント
          <span className="ml-2 text-sm font-normal text-muted-foreground">
            {comments.length}件
          </span>
        </h2>
        <p className="text-sm text-muted-foreground">
          成立するまでの質問は、ここに公開されます。
        </p>
      </div>
      {comments.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          まだコメントはありません。
        </p>
      ) : (
        <ul className="space-y-3">
          {comments.map((comment) => (
            <li key={comment.id} className="space-y-1 rounded-xl border p-4">
              <p className="text-sm font-semibold">{comment.authorNickname}</p>
              <p className="text-sm break-words whitespace-pre-wrap">
                {comment.body}
              </p>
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
    <form onSubmit={submit} className="space-y-3" noValidate>
      <FormTextarea
        name="body"
        label="コメントを書く"
        value={body}
        onChange={(event) => setBody(event.target.value)}
        maxLength={COMMENT_MAX_LENGTH}
        required
        placeholder="受け渡し前の質問を書く"
        error={error || undefined}
      />
      <Button type="submit" disabled={pending}>
        {pending ? "投稿しています…" : "コメントする"}
      </Button>
    </form>
  );
}
