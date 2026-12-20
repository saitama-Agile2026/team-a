import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { type ActivitySection, activityTitles } from "@/lib/profile-activity";

export function ProfileActivity({
  counts,
}: {
  counts: Record<ActivitySection, number>;
}) {
  return (
    <nav aria-label="交換活動" className="grid gap-3 sm:grid-cols-2">
      {Object.entries(activityTitles).map(([section, title]) => (
        <Link
          key={section}
          href={`/mypage/activity/${section}`}
          className="flex min-h-16 items-center gap-3 rounded-xl border bg-card px-4 py-3 font-semibold outline-none transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span className="min-w-0 flex-1">{title}</span>
          <span className="shrink-0 rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-accent-foreground">
            {counts[section as ActivitySection]}件
          </span>
          <ChevronRight
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        </Link>
      ))}
    </nav>
  );
}
