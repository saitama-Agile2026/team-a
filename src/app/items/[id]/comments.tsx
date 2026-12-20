"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { ConfirmActionButton } from "@/components/confirm-action-button";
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
  isAdmin = false,
}: {
  itemId: number;
  comments: PublicComment[];
  /** 管理者には各コメントに削除ボタンを出す（権限はAPI側でも必ず確認する） */
  isAdmin?: boolean;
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
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold">
                  {comment.authorNickname}
                </p>
                {isAdmin ? (
                  <ConfirmActionButton
                    label={
                      <>
                        <Trash2 aria-hidden="true" />
                        削除
                      </>
                    }
                    ariaLabel={`${comment.authorNickname}さんのコメントを削除`}
                    title="このコメントを削除しますか？"
                    description={
                      <p className="break-words whitespace-pre-wrap">
                        {comment.authorNickname}さん：{comment.body}
                      </p>
                    }
                    confirmLabel="削除する"
                    request={{
                      url: `/api/admin/comments/${comment.id}`,
                      method: "DELETE",
                    }}
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                  />
                ) : null}
              </div>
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
