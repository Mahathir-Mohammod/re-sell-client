import { cn } from "@/lib/utils";

// Reference .stats / .community-card: hairline, no shadow, display numerals.
const tones = {
  brand: "bg-brand-200 text-ink-900",
  amber: "bg-amber-50 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200",
  red: "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-200",
  neutral: "bg-ink-100 text-ink-700 dark:bg-ink-800 dark:text-ink-100",
};

export function StatCard({ label, value, hint, icon: Icon, tone = "brand", loading }) {
  return (
    <div className="studio-card p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="studio-label text-[var(--studio-muted)]">{label}</p>
        {Icon && (
          <span className={cn("grid size-8 place-items-center rounded-full", tones[tone])}>
            <Icon className="size-4" aria-hidden />
          </span>
        )}
      </div>
      <p className="studio-display mt-3 text-3xl font-bold tabular-nums">
        {loading ? <span className="inline-block h-8 w-16 animate-pulse rounded-lg bg-ink-100 dark:bg-ink-800" /> : value}
      </p>
      {hint && <p className="mt-1 text-xs text-ink-500">{hint}</p>}
    </div>
  );
}
