import Link from "next/link";
import { ArrowRight, Armchair, Bike, Camera, LayoutGrid, Shirt } from "lucide-react";
import { Hero, safeImage } from "@/components/home/Hero";
import { MarketplaceStats, SuccessStories, Sustainability } from "@/components/home/Sections";
import { ClosingCta, TrustedSellers } from "@/components/home/TrustedSellers";
import { ProductCard } from "@/components/products/ProductCard";

const API = process.env.NEXT_PUBLIC_API_URL;
const TIMEOUT_MS = 4000;
const HERO_SLUG = "studio-mirrorless-camera-kit";

async function getJson(path, fallback = null, timeout = TIMEOUT_MS) {
  try {
    const res = await fetch(`${API}${path}`, { cache: "no-store", signal: AbortSignal.timeout(timeout) });
    if (!res.ok) return fallback;
    return (await res.json()).data;
  } catch {
    // a cold or slow API must not take the whole home page down
    return fallback;
  }
}

const asArray = (value) => (Array.isArray(value) ? value : []);

const usableListing = (product) =>
  Boolean(
    product &&
      product._id &&
      typeof product.title === "string" &&
      Number(product.price) > 0 &&
      product.status === "available" &&
      product.moderationStatus === "approved" &&
      Number(product.stock) > 0
  );

// Camera-first hero pick: the Studio sample kit when present, else the newest usable find.
function pickHero(featured) {
  const items = asArray(featured).filter(usableListing);
  return items.find((p) => p.slug === HERO_SLUG) ?? items[0] ?? null;
}

// Best-effort only; any failure just means the tile says "Asking price".
async function getHeroGuide(product) {
  if (!product || typeof product.title !== "string" || !product.category || !product.condition) return null;
  const params = new URLSearchParams({
    title: product.title,
    category: product.category,
    condition: product.condition,
    excludeId: String(product._id),
  });
  try {
    const res = await fetch(`${API}/api/products/price-guide?${params}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;
    const { data } = await res.json();
    return data?.state === "ready" ? data : null;
  } catch {
    return null;
  }
}

// The approved rail order; a missing category row is simply skipped.
const RAIL = [
  { slug: "electronics", label: "Electronics", icon: Camera },
  { slug: "furniture", label: "Home", icon: Armchair },
  { slug: "fashion", label: "Style", icon: Shirt },
  { slug: "vehicles", label: "Bikes", icon: Bike },
];

export default async function HomePage() {
  const [featured, categories, stats, sellers, newest] = await Promise.all([
    getJson("/api/products/featured?limit=8", []),
    getJson("/api/categories", []),
    getJson("/api/stats/marketplace", null),
    getJson("/api/stats/sellers/top?limit=6", []),
    getJson("/api/products?sort=newest&limit=8", null),
  ]);

  const heroItem = pickHero(featured);
  const guide = heroItem ? await getHeroGuide(heroItem) : null;

  const newestList = asArray(newest?.items ?? newest);
  const freshFinds = newestList.filter(usableListing).slice(0, 4);
  const categoriesBySlug = new Map(asArray(categories).map((category) => [category.slug, category]));
  const rail = RAIL.filter((entry) => categoriesBySlug.has(entry.slug));

  return (
    <div className="studio-surface">
      <Hero featured={heroItem} guide={guide} />

      {/* category rail */}
      <nav className="studio-wrap" aria-label="Filter listings by category">
        <div className="flex flex-wrap border-y border-[var(--studio-line)] min-[661px]:grid min-[661px]:grid-cols-5">
          {rail.map(({ slug, label, icon: Icon }) => (
            <Link
              key={slug}
              href={`/products?category=${slug}`}
              className="flex min-h-[60px] flex-1 basis-1/3 items-center justify-center gap-2 border-r border-[var(--studio-line)] px-2 text-[10px] font-bold last:border-r-0 hover:bg-[#e9ebdf] dark:hover:bg-[#242821] min-[661px]:min-h-[67px] min-[661px]:basis-auto min-[661px]:border-r min-[661px]:text-[13px]"
            >
              <Icon className="size-4 shrink-0 min-[661px]:size-[19px]" aria-hidden />
              {label}
            </Link>
          ))}
          {rail.length > 0 && (
            <Link
              href="/products"
              className="flex min-h-[60px] flex-1 basis-1/3 items-center justify-center gap-2 px-2 text-[10px] font-bold hover:bg-[#e9ebdf] dark:hover:bg-[#242821] min-[661px]:min-h-[67px] min-[661px]:basis-auto min-[661px]:text-[13px]"
            >
              <LayoutGrid className="size-4 shrink-0 min-[661px]:size-[19px]" aria-hidden />
              Shop all
            </Link>
          )}
        </div>
      </nav>

      <p className="studio-wrap pt-4">
        <Link
          href="/categories"
          className="inline-flex items-center gap-1 text-xs font-bold text-[var(--studio-muted)] hover:text-[var(--studio-ink)] hover:underline hover:underline-offset-4"
        >
          All categories <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </p>

      <section className="studio-wrap py-10 min-[661px]:py-14" aria-labelledby="finds-title">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <p className="studio-label flex items-center gap-2 text-[var(--studio-muted)]">
              <span className="size-2 rounded-full bg-[var(--studio-acid)] ring-1 ring-[#70813b]" aria-hidden />
              The latest listings
            </p>
            <h2 id="finds-title" className="studio-display mt-2 text-3xl font-bold min-[661px]:text-4xl">
              Fresh finds.
            </h2>
          </div>
          <Link
            href="/products"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-bold hover:underline hover:underline-offset-4 min-[661px]:text-sm"
          >
            View all finds <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>

        {newest === null ? (
          <p className="rounded-2xl border border-dashed border-[var(--studio-line)] py-12 text-center text-sm text-[var(--studio-muted)]">
            Couldn&apos;t load listings right now.{" "}
            <Link href="/products" className="font-bold underline underline-offset-4">
              Browse listings
            </Link>
          </p>
        ) : freshFinds.length ? (
          <div className="grid grid-cols-2 gap-[10px] min-[661px]:gap-[15px] lg:grid-cols-4">
            {freshFinds.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-[var(--studio-line)] py-12 text-center text-sm text-[var(--studio-muted)]">
            No listings yet.{" "}
            <Link href="/products" className="font-bold underline underline-offset-4">
              Browse listings
            </Link>
          </p>
        )}
      </section>

      {/* Price Guide band */}
      <section id="price-guide" aria-labelledby="guide-title" className="studio-graphite scroll-mt-24 py-10 min-[661px]:py-16">
        <div className="studio-wrap grid items-center gap-6 min-[661px]:gap-8 lg:grid-cols-[1fr_.95fr]">
          <div>
            <p className="studio-label flex items-center gap-2 text-[var(--studio-acid)]">
              <span className="size-2 rounded-full bg-[var(--studio-acid)]" aria-hidden />
              The Price Guide
            </p>
            <h2 id="guide-title" className="studio-display mt-3 text-3xl font-bold text-[#f6f5ef] min-[661px]:text-4xl">
              Is it a good deal?
            </h2>
            <p className="mt-4 max-w-[440px] text-sm leading-relaxed text-[#d1d2c6]">
              Compare a listing&apos;s asking price against similar items in similar condition. Sellers can use the
              same range to choose a starting price.
            </p>
            <p className="mt-4 max-w-[440px] text-xs leading-relaxed text-[#a8aa9c]">
              How it works: we match the exact category and condition plus the two leading title terms, then summarise
              current asking prices. Not completed sales.
            </p>
          </div>

          <div className="rounded-2xl bg-[var(--studio-acid)] p-5 text-[#1b1d19]">
            <div className="flex items-center justify-between gap-3">
              <span className="studio-label">
                {guide ? "Typical asking range" : "Typical asking range · this listing"}
              </span>
              <LayoutGrid className="size-4" aria-hidden />
            </div>

            {guide ? (
              <>
                <strong className="studio-display mt-2 block text-4xl font-bold">
                  ${Math.round(guide.lowCents / 100)}–${Math.round(guide.highCents / 100)}
                </strong>
                <div aria-hidden className="mt-3 grid h-2 grid-cols-[1fr_1.3fr_1fr] gap-1 overflow-hidden rounded-lg">
                  <span className="rounded bg-[#1c201b38]" />
                  <span className="rounded bg-[#1b1d19]" />
                  <span className="rounded bg-[#1c201b38]" />
                </div>
                <div aria-hidden className="mt-2 flex justify-between text-[11px] font-bold">
                  <span>Below typical</span>
                  <span>Typical</span>
                  <span>Above typical</span>
                </div>
                <small className="mt-4 block text-xs">
                  {guide.sampleCount} comparable listing{guide.sampleCount === 1 ? "" : "s"}. Based on current
                  marketplace asking prices, not completed sales.
                </small>
              </>
            ) : (
              <>
                <p className="mt-2 text-lg font-bold">
                  {heroItem ? "Not enough comparable listings yet" : "Price guide unavailable right now"}
                </p>
                <small className="mt-2 block text-xs">
                  We need at least five comparable listings before showing a range. Based on current marketplace asking
                  prices, not completed sales.
                </small>
              </>
            )}
          </div>
        </div>
      </section>

      <MarketplaceStats stats={stats} />
      <TrustedSellers sellers={sellers} />
      <SuccessStories />
      <Sustainability stats={stats} />
      {process.env.STUDIO_DEMO === "1" && (
        <div className="studio-wrap">
          <p className="border-t border-[var(--studio-line)] py-3 text-center text-xs text-[var(--studio-muted)]">
            Local Studio demo · Sample catalogue and activity
          </p>
        </div>
      )}
      <ClosingCta />
    </div>
  );
}