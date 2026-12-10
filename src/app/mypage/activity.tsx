import Link from "next/link";
import { type ActivitySection, activityTitles } from "@/lib/profile-activity";

export function ProfileActivity({
  counts,
}: {
  counts: Record<ActivitySection, number>;
}) {
  return (
    <nav aria-label="交換活動" className="mx-7 mt-5 grid gap-3">
      {Object.entries(activityTitles).map(([section, title]) => (
        <Link
          key={section}
          href={`/mypage/activity/${section}`}
          className="flex items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--input)] px-4 py-3 text-sm font-bold hover:bg-[var(--soft)]"
        >
          <span className="min-w-0 flex-1">{title}</span>
          <span className="shrink-0 text-xs font-normal text-[var(--muted)]">
            {counts[section as ActivitySection]}件
          </span>
          <span aria-hidden="true" className="text-[var(--muted)]">
            ›
          </span>
        </Link>
      ))}
    </nav>
  );
}
