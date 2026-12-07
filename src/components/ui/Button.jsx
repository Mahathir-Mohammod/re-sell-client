import Link from "next/link";
import { cn } from "@/lib/utils";

// Shapes follow the approved reference: 44px pill, 1px ink border, 700 weight.
// `primary` is the ink button; `acid` is the lime highlight (reference .button.acid).
const variants = {
  primary: "border-ink-900 bg-ink-900 text-white hover:bg-[#383c31] focus-visible:ring-ink-700",
  acid: "border-transparent bg-brand-200 text-ink-900 hover:bg-[#e1ff8a] focus-visible:ring-brand-500",
  secondary: "border-ink-900 bg-transparent text-ink-900 hover:bg-brand-200 focus-visible:ring-ink-700",
  outline:
    "border-ink-300 bg-transparent text-ink-800 hover:border-ink-900 hover:bg-brand-200 hover:text-ink-900 focus-visible:ring-ink-500 dark:border-ink-500 dark:text-ink-100 dark:hover:border-ink-100",
  ghost: "border-transparent bg-transparent text-ink-600 hover:bg-ink-100 hover:text-ink-900 focus-visible:ring-ink-400 dark:text-ink-300 dark:hover:bg-ink-800 dark:hover:text-white",
  danger: "border-transparent bg-red-700 text-white hover:bg-red-800 focus-visible:ring-red-500",
};

const sizes = {
  sm: "min-h-9 px-3.5 text-[13px]",
  md: "min-h-11 px-5 text-sm",
  lg: "min-h-12 px-6 text-base",
};

const base =
  "inline-flex items-center justify-center gap-2 rounded-full border font-bold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)] disabled:cursor-not-allowed disabled:opacity-60";

export function Button({ variant = "primary", size = "md", className, loading, children, ...props }) {
  return (
    <button
      type={props.type ?? "button"}
      className={cn(base, variants[variant], sizes[size], className)}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && (
        <span
          className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden
        />
      )}
      {children}
    </button>
  );
}

export function ButtonLink({ variant = "primary", size = "md", className, ...props }) {
  return <Link className={cn(base, variants[variant], sizes[size], className)} {...props} />;
}
