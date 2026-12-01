"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, Search } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { formatPrice } from "@/lib/utils";

const QUICK = [
  { term: "camera", label: "Cameras" },
  { term: "headphones", label: "Headphones" },
  { term: "bike", label: "Bikes" },
];

// Only hosts already allowed in next.config.mjs are safe to hand to next/image.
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

export function safeImage(src) {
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

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0 },
};

// Server markup must never be invisible: entrance variants only switch on after
// hydration, so a slow/failed hydration still leaves the copy readable.
const noopSubscribe = () => () => {};
const useHydrated = () => useSyncExternalStore(noopSubscribe, () => true, () => false);

export function Hero({ featured = null, guide = null }) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const hydrated = useHydrated();
  const [term, setTerm] = useState("");
  const [imageFailed, setImageFailed] = useState(false);

  const src = featured ? safeImage(featured.images?.[0]) : null;
  const showPhoto = Boolean(src) && !imageFailed;
  const guideReady = guide?.state === "ready";

  const submit = (event) => {
    event.preventDefault();
    const trimmed = term.trim();
    router.push(trimmed ? `/products?search=${encodeURIComponent(trimmed)}` : "/products");
  };

  // Entrance motion only runs once hydrated and only when motion is welcome; SSR and
  // reduced-motion users get the same final, visible layout.
  const animate = hydrated && !reduceMotion;
  const motionProps = animate
    ? { initial: "hidden", animate: "show", transition: { staggerChildren: 0.08 } }
    : {};
  const animated = animate ? { variants: fadeUp } : {};

  return (
    <section className="studio-surface">
      <div className="studio-wrap grid items-center gap-6 py-6 min-[661px]:gap-8 min-[661px]:py-11 lg:grid-cols-[minmax(0,.97fr)_minmax(0,1.03fr)] lg:gap-12">
        <motion.div {...motionProps} className="min-w-0">
          <p className="studio-label flex items-center gap-2 text-[var(--studio-muted)]">
            <span className="size-2 rounded-full bg-[var(--studio-acid)] ring-1 ring-[#70813b]" aria-hidden />
            Second-hand. First choice.
          </p>

          <motion.h1
            {...animated}
            className="studio-display mt-4 text-[clamp(2.9rem,11vw,4.4rem)] font-bold sm:text-[clamp(3.4rem,7.3vw,5.6rem)]"
          >
            <span className="block">Good things.</span>
            <span className="mt-1 block text-[var(--studio-olive)]">Second life.</span>
          </motion.h1>

          <motion.p
            {...animated}
            className="mt-5 max-w-[400px] text-base leading-relaxed text-[var(--studio-muted)]"
          >
            Shop pre-owned gear, furniture, and everyday favorites. See what similar items are listed for before you
            buy.
          </motion.p>

          <motion.form
            {...animated}
            onSubmit={submit}
            role="search"
            className="mt-6 flex max-w-[485px] items-center gap-2 rounded-full border border-[var(--studio-line)] bg-white py-1.5 pl-4 pr-1.5 dark:bg-[#202319]"
          >
            <Search className="size-4 shrink-0 text-[var(--studio-muted)]" aria-hidden />
            <label htmlFor="hero-search" className="sr-only">
              Search listings
            </label>
            <input
              id="hero-search"
              type="search"
              name="search"
              maxLength={80}
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="Try ‘camera’ or ‘bike’"
              className="min-w-0 flex-1 bg-transparent text-sm text-[var(--studio-ink)] outline-none"
            />
            <button
              type="submit"
              className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-full bg-[var(--studio-ink)] px-4 text-sm font-bold text-[var(--studio-paper)] hover:opacity-90"
            >
              Search
            </button>
          </motion.form>

          <motion.div
            {...animated}
            className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[var(--studio-muted)]"
          >
            <span>Try:</span>
            {QUICK.map(({ term: quick, label }) => (
              <Link
                key={quick}
                href={`/products?search=${encodeURIComponent(quick)}`}
                className="rounded-full border border-[var(--studio-line)] px-2.5 py-1 text-xs hover:bg-[var(--studio-acid)] hover:text-[#1b1d19]"
              >
                {label}
              </Link>
            ))}
          </motion.div>
        </motion.div>

        <figure className="relative isolate flex min-h-[330px] flex-col justify-between gap-8 overflow-hidden rounded-[14px] bg-[#1c1e1a] p-3 text-white min-[661px]:min-h-[425px] min-[661px]:gap-12 min-[661px]:p-4 lg:min-h-[485px] lg:rounded-[20px] lg:p-5">
          {showPhoto ? (
            <Image
              src={src}
              alt={featured?.title ? `${featured.title} — photo` : "Featured listing photo"}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              onError={() => setImageFailed(true)}
              className="-z-20 object-cover"
              style={{ objectPosition: "50% 43%" }}
            />
          ) : (
            <Image
              src="/studio/camera.jpg"
              alt="A camera in close-up"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="-z-20 object-cover"
              style={{ objectPosition: "50% 43%" }}
            />
          )}
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#10120e91,transparent_28%,transparent_54%,#10120eb5)]"
          />

          <div className="flex items-center justify-between gap-2">
            <span className="studio-label inline-flex items-center gap-2 rounded-full border border-white/40 bg-[#161813ac] px-2.5 py-2 text-white">
              <span className="size-2 rounded-full bg-[var(--studio-acid)]" aria-hidden />
              Studio pick
            </span>
            <span className="studio-label text-[#ecede3] [text-shadow:0_1px_8px_black]">FIG 01 / CAMERAS</span>
          </div>

          <figcaption className="flex items-end justify-between gap-2">
            <div className="min-w-0">
              <p className="studio-label text-[10px] leading-tight text-[#e1e4d6]">
                {featured ? featured.condition : "Studio demo"} · {featured ? "Listing" : "Photo"}
              </p>
              <h2 className="studio-display mt-1 line-clamp-2 text-base font-semibold leading-tight sm:text-2xl">
                {featured ? featured.title : "The Resale Studio"}
              </h2>
            </div>

            <Link
              href="/#price-guide"
              className="w-[149px] shrink-0 rounded-xl bg-[var(--studio-acid)] p-2.5 text-[#1b1d19] hover:bg-[#e1ff8a] lg:w-[206px] lg:p-3"
            >
              <span className="studio-label flex items-center justify-between gap-1">
                Price check <ArrowUpRight className="size-3.5" aria-hidden />
              </span>
              {featured ? (
                <span className="mt-1 flex flex-wrap items-baseline gap-1.5">
                  <strong className="studio-display text-2xl font-bold lg:text-3xl">{formatPrice(featured.price)}</strong>
                  <span className="text-[11px]">{guideReady ? "Below typical" : "Asking price"}</span>
                </span>
              ) : (
                <span className="mt-1 block">
                  <strong className="studio-display text-2xl font-bold lg:text-3xl">Explore listings</strong>
                </span>
              )}
              <span aria-hidden className="mt-2 block h-1 rounded-sm bg-[#1b1d1938]" />
            </Link>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}