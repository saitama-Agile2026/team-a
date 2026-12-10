import Link from "next/link";
import { type ActivitySection, activityTitles } from "@/lib/profile-activity";

export function ProfileActivity({
  counts,
}: {
  counts: Record<ActivitySection, number>;
}) {
  return (
    <nav
      aria-label="交換活動"
      className="mx-4 mt-5 grid gap-3 sm:mx-7 sm:grid-cols-2"
    >
      {Object.entries(activityTitles).map(([section, title]) => (
        <Link
          key={section}
          href={`/mypage/activity/${section}`}
          className="flex min-h-16 items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--input)] px-4 py-3 text-base font-bold hover:border-[var(--accent)] hover:bg-[var(--soft)]"
        >
          <span className="min-w-0 flex-1">{title}</span>
          <span className="shrink-0 rounded-full bg-[var(--soft)] px-2.5 py-1 text-xs font-bold text-[var(--accent)]">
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
