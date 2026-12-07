"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/providers/CartProvider";

// Reference .icon-button + .count: round hairline button, ink counter.
// Colours come from the navbar's own --studio-* tokens so the header stays one
// surface in both themes; the old ink-*/dark: pairs assumed a page-level palette.
export function CartButton() {
  const { count, hydrated } = useCart();

  return (
    <Link
      href="/cart"
      aria-label={count > 0 ? `Cart, ${count} item(s)` : "Cart"}
      className="relative grid size-9 place-items-center rounded-full border border-[var(--studio-line)] text-[var(--studio-ink)] transition-colors hover:border-[var(--studio-ink)] hover:bg-[var(--studio-acid)]"
    >
      <ShoppingBag className="size-[18px]" aria-hidden />
      {hydrated && count > 0 && (
        <span className="absolute -right-1 -top-1 grid min-w-[18px] place-items-center rounded-full bg-[var(--studio-ink)] px-1 text-[10px] font-bold leading-[18px] text-[var(--studio-paper)]">
          {count > 9 ? "9+" : count}
        </span>
      )}
    </Link>
  );
}