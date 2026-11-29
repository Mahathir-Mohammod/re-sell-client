"use client";

import { formatPrice } from "@/lib/utils";

// Presentational only: the caller owns fetching and decides when to render it.
// `guide` is the server shape { currency, sampleCount, state, lowCents, highCents,
// suggestedCents }; `price` is the listing's USD asking price.

const disclosure = "Based on current marketplace asking prices, not completed sales.";

function buyerLabel(price, lowCents, highCents) {
  const priceCents = Math.round(Number(price) * 100);
  if (!Number.isFinite(priceCents) || priceCents <= 0) return null;
  if (priceCents < lowCents) return "Great deal · Below typical";
  if (priceCents > highCents) return "Above typical";
  return "Fair price · Within typical";
}

export function ResalePricePanel({ guide, price, mode = "seller", busy = false, failed = false }) {
  const base =
    "rounded-2xl border border-[var(--studio-line)] bg-[var(--studio-paper)] p-4 text-[var(--studio-ink)]";

  if (failed) {
    return (
      <div className={base} role="status" aria-live="polite">
        <p className="text-sm font-semibold">Price guide unavailable right now</p>
        <p className="mt-1 text-xs text-[var(--studio-muted)]">{disclosure}</p>
      </div>
    );
  }

  if (busy) {
    return (
      <div className={base} role="status" aria-live="polite">
        <p className="text-sm font-semibold">Checking asking prices…</p>
        <p className="mt-1 text-xs text-[var(--studio-muted)]">{disclosure}</p>
      </div>
    );
  }

  if (!guide) return null;

  if (guide.state !== "ready") {
    return (
      <div className={base} role="status" aria-live="polite">
        <p className="text-sm font-semibold">Not enough comparable listings</p>
        <p className="mt-1 text-xs text-[var(--studio-muted)]">
          {guide.sampleCount ?? 0} comparable listing{guide.sampleCount === 1 ? "" : "s"} so far — five are
          needed for a range.
        </p>
        <p className="mt-2 text-xs text-[var(--studio-muted)]">{disclosure}</p>
      </div>
    );
  }

  const low = formatPrice(guide.lowCents / 100);
  const high = formatPrice(guide.highCents / 100);
  const label = mode === "buyer" ? buyerLabel(price, guide.lowCents, guide.highCents) : null;
  const lime = mode === "buyer";

  return (
    <section
      className={
        lime
          ? "rounded-2xl border border-transparent bg-[var(--studio-acid)] p-4 text-[#1b1d19]"
          : base
      }
      aria-labelledby="resale-price-heading"
    >
      <h3 id="resale-price-heading" className="studio-label opacity-80">
        Typical asking range
      </h3>
      <p className="mt-1 text-2xl font-bold tracking-tight" aria-live="polite">
        {low}–{high}
      </p>
      <p className="mt-1 text-xs">
        {guide.sampleCount} comparable listing{guide.sampleCount === 1 ? "" : "s"}
      </p>

      {mode === "seller" && guide.suggestedCents != null && (
        <p className="mt-3 border-t border-[var(--studio-line)] pt-3 text-sm">
          <span className="font-semibold">Suggested asking price</span>{" "}
          {formatPrice(guide.suggestedCents / 100)}
        </p>
      )}

      {lime && label && <p className="mt-3 text-sm font-bold">{label}</p>}

      <p className={lime ? "mt-3 text-xs text-[#3c4432]" : "mt-3 text-xs text-[var(--studio-muted)]"}>
        {disclosure}
      </p>
    </section>
  );
}