import { ArrowLeftRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** くるりのロゴ（トップへのリンク） */
export function BrandLogo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="くるり トップページ"
      className={cn(
        "inline-flex items-center gap-2 rounded-lg font-black tracking-tight text-foreground",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="grid size-9 place-items-center rounded-xl bg-brand text-white"
      >
        <ArrowLeftRight className="size-5" />
      </span>
      <span className="text-xl">くるり</span>
    </Link>
  );
}
