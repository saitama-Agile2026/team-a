"use client";

import { X } from "lucide-react";
import Image from "next/image";
import { type ChangeEvent, useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { compressImage } from "@/lib/compress-image";

type Props = {
  files: File[];
  disabled: boolean;
  onChange: (files: File[]) => void;
  onBusyChange: (busy: boolean) => void;
};

function Preview({ file }: { file: File }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  return url ? (
    <Image
      src={url}
      alt={file.name}
      fill
      sizes="(min-width: 768px) 200px, 33vw"
      unoptimized
      className="object-cover"
    />
  ) : null;
}

export function ItemImagePicker({
  files,
  disabled,
  onChange,
  onBusyChange,
}: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const locked = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function select(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (selected.length === 0 || locked.current) return;
    if (files.length + selected.length > 3) {
      setError("画像は合計3枚まで選べます");
      return;
    }
    locked.current = true;
    setBusy(true);
    onBusyChange(true);
    setError("");
    try {
      const compressed: File[] = [];
      for (const file of selected) compressed.push(await compressImage(file));
      if (mounted.current) onChange([...files, ...compressed]);
    } catch (error) {
      if (mounted.current)
        setError(
          error instanceof Error ? error.message : "画像の圧縮に失敗しました",
        );
    } finally {
      locked.current = false;
      if (mounted.current) {
        setBusy(false);
        onBusyChange(false);
      }
    }
  }

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <Label htmlFor="item-images" className="text-sm font-semibold">
          画像（任意・最大3枚）
        </Label>
        <p id="item-images-hint" className="text-sm text-muted-foreground">
          JPEG・PNG・WebP。選択後に自動で1枚1MiB以下に圧縮します。最初の画像が一覧に表示されます。
        </p>
      </div>
      <Input
        id="item-images"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        disabled={disabled || busy || files.length >= 3}
        onChange={select}
        aria-describedby="item-images-hint"
        className="h-auto cursor-pointer py-2 file:mr-3 file:h-auto file:rounded-md file:bg-secondary file:px-3 file:py-1.5 file:text-sm file:font-semibold"
      />
      {busy ? (
        <output className="block text-sm text-muted-foreground">
          画像を圧縮しています…
        </output>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
      {files.length > 0 ? (
        <ul className="grid grid-cols-3 gap-3">
          {files.map((file, index) => (
            <li
              key={index === 0 ? `first-${file.name}` : `${index}-${file.name}`}
              className="min-w-0 space-y-1.5"
            >
              <div className="relative aspect-square overflow-hidden rounded-xl border bg-muted">
                <Preview file={file} />
                {index === 0 ? (
                  <span className="absolute top-1.5 left-1.5 rounded-full bg-foreground/80 px-2 py-0.5 text-xs font-semibold text-background">
                    表紙
                  </span>
                ) : null}
                <button
                  type="button"
                  disabled={disabled || busy}
                  onClick={() => onChange(files.filter((_, i) => i !== index))}
                  aria-label={`画像${index + 1}を削除`}
                  className="absolute top-1 right-1 grid size-9 cursor-pointer place-items-center rounded-full bg-foreground/80 text-background outline-none hover:bg-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
              <p className="truncate text-xs">{file.name}</p>
              <p className="text-xs text-muted-foreground">
                {Math.ceil(file.size / 1024)}KiB
              </p>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
