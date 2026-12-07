"use client";

import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCart } from "@/providers/CartProvider";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatPrice } from "@/lib/utils";

const qtyButton =
  "grid size-8 place-items-center rounded-full border border-ink-300 hover:border-ink-900 hover:bg-brand-200 disabled:opacity-40 dark:border-ink-500";

export default function CartPage() {
  const { items, subtotal, count, hydrated, setQuantity, removeItem, clearCart } = useCart();
  const router = useRouter();

  if (!hydrated) {
    return (
      <div className="studio-wrap py-10">
        <div className="h-40 animate-pulse rounded-[15px] bg-ink-100 dark:bg-ink-800" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="studio-wrap py-10">
        <h1 className="studio-h1 mb-6">Your cart.</h1>
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          description="Items you add will wait here until you check out."
          action={<ButtonLink href="/products" className="mt-4">Browse products</ButtonLink>}
        />
      </div>
    );
  }

  return (
    <div className="studio-wrap py-10">
      <header className="mb-6 flex items-center justify-between gap-3">
        <div>
          <p className="studio-label text-[var(--studio-muted)]">Your cart</p>
          <h1 className="studio-h1 mt-2">
            {count} {count === 1 ? "item" : "items"}.
          </h1>
        </div>
        <Button variant="ghost" size="sm" onClick={clearCart}>
          Clear cart
        </Button>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.productId} className="studio-card flex flex-wrap items-center gap-4 p-3 sm:p-4">
              <div className="size-20 shrink-0 overflow-hidden rounded-xl bg-ink-100 dark:bg-ink-800">
                {item.image && (
                  // eslint-disable-next-line @next/next/no-img-element -- mixed seller hosts
                  <img src={item.image} alt="" className="size-full object-cover" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <Link href={`/products/${item.slug}`} className="studio-display line-clamp-1 font-bold hover:underline hover:underline-offset-4">
                  {item.title}
                </Link>
                <p className="mt-0.5 text-sm text-ink-500">
                  {formatPrice(item.price)} · sold by {item.sellerName || "seller"}
                </p>
              </div>

              <div className="flex items-center gap-2" role="group" aria-label={`Quantity for ${item.title}`}>
                <button
                  onClick={() => setQuantity(item.productId, item.quantity - 1)}
                  aria-label="Decrease quantity"
                  className={qtyButton}
                >
                  <Minus className="size-3.5" aria-hidden />
                </button>
                <span className="w-8 text-center text-sm font-semibold tabular-nums" aria-live="polite">
                  {item.quantity}
                </span>
                <button
                  onClick={() => setQuantity(item.productId, item.quantity + 1)}
                  disabled={item.quantity >= item.stock}
                  aria-label="Increase quantity"
                  className={qtyButton}
                >
                  <Plus className="size-3.5" aria-hidden />
                </button>
              </div>

              <p className="studio-display w-20 text-right text-lg font-bold tabular-nums">
                {formatPrice(item.price * item.quantity)}
              </p>

              <button
                onClick={() => removeItem(item.productId)}
                aria-label={`Remove ${item.title}`}
                className="grid size-8 place-items-center rounded-full text-ink-500 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-900/30"
              >
                <Trash2 className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>

        <section className="studio-card-olive h-fit p-5">
          <h2 className="studio-label">Summary</h2>
          <div className="mt-3 flex items-center justify-between text-sm text-[#4e5640] dark:text-ink-200">
            <span>Subtotal</span>
            <span>{formatPrice(subtotal)}</span>
          </div>
          <div className="mt-1 flex items-center justify-between text-sm text-[#4e5640] dark:text-ink-200">
            <span>Delivery</span>
            <span>Calculated at checkout</span>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-[#1b1d19]/15 pt-3 dark:border-white/15">
            <span className="studio-label">Total</span>
            <span className="studio-display text-2xl font-bold">{formatPrice(subtotal)}</span>
          </div>

          <Button className="mt-5 w-full" size="lg" onClick={() => router.push("/checkout")}>
            Continue to checkout
          </Button>
        </section>
      </div>
    </div>
  );
}
