import { cn } from "@/lib/utils";

// Tints sit on bone paper; `brand` is the lime chip (reference .condition / .verified).
const tones = {
  brand: "bg-brand-200 text-ink-900 ring-brand-700/20",
  neutral: "bg-ink-100 text-ink-700 ring-ink-500/20 dark:bg-ink-800 dark:text-ink-100",
  amber: "bg-amber-50 text-amber-800 ring-amber-600/25 dark:bg-amber-900/30 dark:text-amber-200",
  red: "bg-red-50 text-red-700 ring-red-600/25 dark:bg-red-900/30 dark:text-red-200",
};

export function Badge({ tone = "neutral", className, children }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function ConditionBadge({ condition }) {
  const tone = condition === "Like New" ? "brand" : condition === "Refurbished" ? "amber" : "neutral";
  return <Badge tone={tone}>{condition}</Badge>;
}
