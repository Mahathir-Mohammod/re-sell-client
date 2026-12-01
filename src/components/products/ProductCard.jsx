"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useSyncExternalStore } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { MapPin } from "lucide-react";
import { ConditionBadge } from "@/components/ui/Badge";
import { WishlistButton } from "@/components/products/WishlistButton";
import { VerifiedBadge } from "@/components/ui/VerifiedBadge";
import { formatPrice } from "@/lib/utils";

// Only hosts allowlisted in next.config.mjs can go through next/image; anything else
// falls back to the neutral placeholder instead of throwing.
const ALLOWED_HOSTS = [
  "picsum.photos",
  "images.unsplash.com",
  "res.cloudinary.com",
  "i.ibb.co",
  "lh3.googleusercontent.com",
  "lh4.googleusercontent.com",
  "lh5.googleusercontent.com",
  "lh6.googleusercontent.com",
];

// Server markup must never be hidden: reveals only start after hydration.
const noopSubscribe = () => () => {};
const useHydrated = () => useSyncExternalStore(noopSubscribe, () => true, () => false);

export function safeCardImage(src) {
  if (typeof src !== "string" || !src) return null;
  // Local /studio/ photos are served from public/, so they never need a host check.
  if (src.startsWith("/studio/")) return src;
  try {
    const url = new URL(src);
    if (url.protocol !== "https:") return null;
    return ALLOWED_HOSTS.includes(url.hostname) ? src : null;
  } catch {
    return null;
  }
}

export function ProductCard({ product, animate = true, isCompared = false, onCompare }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const hydrated = useHydrated();
  const reduced = useReducedMotion();
  const image = safeCardImage(product.images?.[0]);
  const href = `/products/${product.slug || product._id}`;

  // Content is always rendered; only a scoped reveal is added, and never for
  // reduced-motion users. Nothing is hidden behind JS.
  const revealOn = animate && hydrated && !reduced;
  const reveal = revealOn
    ? inView
      ? { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.45, ease: "easeOut" } }
      : { initial: { opacity: 0, y: 14 } }
    : {};

  return (
    <motion.article
      ref={ref}
      {...reveal}
      className="group relative flex h-full flex-col rounded-xl border border-[var(--studio-line)] bg-[var(--studio-paper)]"
    >
      {/* outside the Link so saving never navigates */}
      <WishlistButton productId={product._id} className="absolute right-2 top-2 z-10" />

      <Link href={href} className="relative block aspect-[5/4] overflow-hidden rounded-t-xl bg-[#e5e5dc] focus-visible:outline-offset-2 dark:bg-[#242821]">
        {image ? (
          <Image
            src={image}
            alt={product.title}
            fill
            sizes="(max-width: 660px) 50vw, (max-width: 1000px) 50vw, 25vw"
            className="object-cover transition-transform duration-300 motion-safe:group-hover:scale-[1.045]"
          />
        ) : (
          <span className="grid h-full place-items-center bg-[var(--studio-line)] text-xs text-[var(--studio-muted)]">
            No image
          </span>
        )}
        <span className="absolute left-2 top-2">
          <ConditionBadge condition={product.condition} />
        </span>
      </Link>

      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <Link href={href} className="studio-display line-clamp-2 text-[15px] font-bold leading-tight hover:underline hover:underline-offset-4">
          {product.title}
        </Link>

        <div className="mt-auto flex items-baseline justify-between gap-2 pt-1">
          <span className="studio-display text-[17px] font-bold">{formatPrice(product.price)}</span>
          <span className="text-[11px] text-[var(--studio-muted)]">
            {product.stock > 0 ? `${product.stock} left` : "Sold out"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[var(--studio-muted)]">
          {product.sellerInfo?.isVerified && <VerifiedBadge label="Verified" />}
          {product.location && (
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin className="size-3 shrink-0" aria-hidden />
              <span className="truncate">{product.location}</span>
            </span>
          )}
          {product.ratingCount > 0 && (
            <span className="inline-flex items-center gap-1">
              <span aria-hidden>★</span>
              {product.ratingAvg.toFixed(1)}
              <span>({product.ratingCount})</span>
            </span>
          )}
        </div>

        {/* Independent control: below the title/price, outside both product links and
            clear of the wishlist button. Only in comparison-enabled grids. */}
        {onCompare && (product.stock > 0 || isCompared) && (
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              onCompare();
            }}
            aria-pressed={isCompared}
            aria-label={`${isCompared ? "Remove" : "Add"} ${product.title} ${isCompared ? "from" : "to"} comparison`}
            className="mt-1 self-start rounded-full border border-[var(--studio-line)] px-2.5 py-1 text-[11px] font-bold hover:bg-[var(--studio-acid)] hover:text-[#1b1d19] aria-pressed:bg-[var(--studio-acid)] aria-pressed:text-[#1b1d19]"
          >
            {isCompared ? "Comparing ✓" : "Compare"}
          </button>
        )}
      </div>
    </motion.article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-[var(--studio-line)]">
      <div className="aspect-[5/4] animate-pulse bg-[var(--studio-line)] opacity-40" />
      <div className="flex flex-col gap-3 p-3">
        <div className="h-4 w-4/5 animate-pulse rounded bg-[var(--studio-line)] opacity-40" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-[var(--studio-line)] opacity-40" />
        <div className="h-5 w-1/3 animate-pulse rounded bg-[var(--studio-line)] opacity-40" />
      </div>
    </div>
  );
}