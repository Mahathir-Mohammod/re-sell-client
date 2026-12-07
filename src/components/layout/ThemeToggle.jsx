"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

const skeleton = (
  <div className="size-9 animate-pulse rounded-full bg-[var(--studio-line)]" aria-hidden />
);

// The stored theme only exists on the client. This reads false during SSR/hydration
// and true afterwards, without a setState-in-effect (which eslint forbids here).
const noop = () => () => {};
const useMounted = () => useSyncExternalStore(noop, () => true, () => false);

// --studio-* tokens are set by the navbar's .studio-surface, so the control matches
// the header in light and dark instead of relying on separate dark: variants.
const iconButton =
  "grid size-9 place-items-center rounded-full border border-[var(--studio-line)] text-[var(--studio-ink)] transition-colors hover:border-[var(--studio-ink)] hover:bg-[var(--studio-acid)]";

export function ThemeToggle({ compact = false }) {
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();

  if (!mounted) return skeleton;

  const current = theme ?? "system";

  // Narrow screens only have room for one button, so it cycles instead.
  if (compact) {
    const index = OPTIONS.findIndex((option) => option.value === current);
    const next = OPTIONS[(index + 1) % OPTIONS.length];
    const { icon: Icon, label } = OPTIONS[index];
    return (
      <button
        type="button"
        onClick={() => setTheme(next.value)}
        aria-label={`${label} theme, switch to ${next.label}`}
        title={`${label} theme`}
        className={iconButton}
      >
        <Icon className="size-4" aria-hidden />
      </button>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="Colour theme"
      className="flex h-9 items-center gap-0.5 rounded-full border border-[var(--studio-line)] p-0.5"
    >
      {OPTIONS.map(({ value, label, icon: Icon }) => {
        const active = current === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={label}
            title={`${label} theme`}
            onClick={() => setTheme(value)}
            className={cn(
              "grid size-8 place-items-center rounded-full transition-colors",
              active
                ? "bg-[var(--studio-ink)] text-[var(--studio-paper)]"
                : "text-[var(--studio-muted)] hover:bg-[var(--studio-line)]"
            )}
          >
            <Icon className="size-4" aria-hidden />
          </button>
        );
      })}
    </div>
  );
}