"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useInView, useReducedMotion } from "motion/react";
import { Boxes, Repeat, ShoppingBag, Users } from "lucide-react";

// The motion preference is unknown during SSR, so the count only starts once hydration
// has finished; until then the real number is rendered and server/client markup agree.
const noopSubscribe = () => () => {};
const useHydrated = () => useSyncExternalStore(noopSubscribe, () => true, () => false);

// Counts up once the block scrolls into view. Respects prefers-reduced-motion by
// rendering the final value with no animation at all (no setState-in-effect).
function CountUp({ to, suffix = "", duration = 1200 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const reduced = useReducedMotion();
  const hydrated = useHydrated();
  // null means "no animation frame has run yet", not zero.
  const [value, setValue] = useState(null);
  const animate = hydrated && !reduced;

  useEffect(() => {
    if (!animate || !inView) return;
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      // ease-out so the number settles rather than stopping dead
      const eased = 1 - (1 - progress) ** 3;
      setValue(Math.round(to * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [animate, inView, to, duration]);

  // SSR, reduced motion, and the frames before the count starts all show the real number.
  const shown = value ?? to;

  return (
    <span ref={ref} className="tabular-nums">
      {shown.toLocaleString("en-US")}
      {suffix}
    </span>
  );
}

// Approved order: products, sellers, buyers, completedOrders. No invented values —
// a null count simply does not render.
const cards = [
  { key: "products", label: "Listed items", icon: ShoppingBag },
  { key: "sellers", label: "Active sellers", icon: Users },
  { key: "buyers", label: "Buyers", icon: Users },
  { key: "completedOrders", label: "Completed orders", icon: Boxes },
];

const hasValue = (stats, key) => stats?.[key] !== null && stats?.[key] !== undefined;

export function MarketplaceStats({ stats }) {
  const visible = cards.filter((card) => hasValue(stats, card.key));
  if (!visible.length) return null;

  return (
    <section className="studio-wrap py-10 min-[661px]:py-16" aria-labelledby="community-title">
      <div className="mb-4">
        <p className="studio-label flex items-center gap-2 text-[var(--studio-muted)]">
          <span className="size-2 rounded-full bg-[var(--studio-acid)] ring-1 ring-[#70813b]" aria-hidden />
          Community
        </p>
        <h2 id="community-title" className="studio-display mt-2 text-3xl font-bold min-[661px]:text-4xl">
          A market built on reuse.
        </h2>
      </div>

      {/* Only the counters animate; the strip itself must never start hidden. */}
      <dl className="grid grid-cols-2 border-y border-[var(--studio-line)] min-[661px]:grid-cols-4">
        {visible.map(({ key, label }) => (
          <div
            key={key}
            className="border-[var(--studio-line)] px-3 py-4 min-[661px]:border-r min-[661px]:px-4 min-[661px]:last:border-r-0"
          >
            <dt className="order-2 text-xs text-[var(--studio-muted)] min-[661px]:text-[13px]">{label}</dt>
            <dd className="studio-display order-1 mb-1 text-2xl font-bold min-[661px]:text-4xl">
              <CountUp to={Number(stats[key] ?? 0)} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

// One clearly illustrative story. No held-payment, pickup or emissions claims.
export function SuccessStories() {
  return (
    <section className="studio-wrap pb-10 min-[661px]:pb-14">
      <article className="rounded-2xl border border-[var(--studio-line)] p-5 min-[661px]:p-6">
        <p className="studio-label text-[var(--studio-muted)]">Success story · Illustrative</p>
        <h3 className="studio-display mt-2 text-2xl font-bold">A first camera, bought second-hand.</h3>
        <p className="mt-2 max-w-[560px] text-sm leading-relaxed text-[var(--studio-muted)]">
          A student photographer picks up a used kit and puts the rest of their budget toward their first photo
          project.
        </p>
      </article>
    </section>
  );
}

export function Sustainability() {
  return (
    <section className="studio-wrap pb-10 min-[661px]:pb-14">
      <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-[#e6e9d8] p-4 text-[#1b1d19] min-[661px]:p-5">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--studio-acid)]">
          <Repeat className="size-4" strokeWidth={2} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="studio-display text-xl font-bold">Give something a second life.</h3>
          <p className="mt-1 text-[13px] text-[#4e5640]">Reselling keeps usable items in circulation longer.</p>
        </div>
      </div>
    </section>
  );
}