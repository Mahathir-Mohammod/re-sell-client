"use client";

import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Search, X } from "lucide-react";
import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { fetchProducts, productQuery } from "@/lib/api/products";
import {
  changeComparison,
  getComparisonServerSnapshot,
  getComparisonSnapshot,
  subscribeComparison,
  toggleComparisonId,
} from "@/lib/comparisonStore";
import { CONDITIONS, SORTS } from "@/lib/constants";
import { ProductGrid } from "./ProductGrid";
import { CompareTray } from "./CompareTray";
import { EmptyState } from "@/components/ui/EmptyState";
import { ButtonLink } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export function ProductsBrowser({ initialData, categories = [] }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const query = productQuery(searchParams);
  const page = query.page;
  const filters = query;

  // SSR gets a constant empty list, then hydrates from storage. Selection is kept in
  // localStorage, so it survives query, pagination and reload changes.
  const compareIds = useSyncExternalStore(
    subscribeComparison,
    getComparisonSnapshot,
    getComparisonServerSnapshot
  );

  const onCompare = (productId) => {
    const outcome = changeComparison(productId);
    if (outcome === "full") toast.info("Compare up to 3 listings");
  };

  // Only remove when the id is still selected in the latest snapshot.
  const onRemove = (productId) => {
    const latest = getComparisonSnapshot();
    if (!latest.includes(productId)) return;
    const { outcome } = toggleComparisonId(latest, productId);
    if (outcome === "removed") changeComparison(productId);
  };

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["products", query],
    queryFn: () => fetchProducts(query),
    initialData,
  });

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const activeFilters = ["search", "category", "condition", "minPrice", "maxPrice"].filter(
    (k) => filters[k]
  );

  return (
    <div
      className={cn(
        "grid gap-8 lg:grid-cols-[260px_1fr]",
        compareIds.length > 0 && "pb-24"
      )}
    >
      <aside className="space-y-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setParam("search", new FormData(e.currentTarget).get("search")?.trim());
          }}
          className="space-y-2 studio-card p-4"
        >
          <label htmlFor="search" className="studio-label text-[var(--studio-muted)]">
            Search
          </label>
          <div className="relative">
            <input
              id="search"
              name="search"
              defaultValue={filters.search ?? ""}
              placeholder="e.g. laptop"
              className="studio-input studio-input-icon-right"
            />
            <button
              type="submit"
              aria-label="Search listings"
              className="absolute right-1 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-ink-500 hover:bg-brand-200 hover:text-ink-900"
            >
              <Search className="size-4" aria-hidden />
            </button>
          </div>
        </form>

        <div className="space-y-2">
          <label htmlFor="category" className="studio-label text-[var(--studio-muted)]">Category</label>
          <select
            id="category"
            value={filters.category ?? ""}
            onChange={(e) => setParam("category", e.target.value)}
            className="studio-input"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label htmlFor="condition" className="studio-label text-[var(--studio-muted)]">Condition</label>
          <select
            id="condition"
            value={filters.condition ?? ""}
            onChange={(e) => setParam("condition", e.target.value)}
            className="studio-input"
          >
            <option value="">Any condition</option>
            {CONDITIONS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            // One push for both bounds so a filter change never reloads twice.
            const next = new URLSearchParams(searchParams.toString());
            for (const key of ["minPrice", "maxPrice"]) {
              const raw = String(form.get(key) ?? "").trim();
              if (raw) next.set(key, raw);
              else next.delete(key);
            }
            next.delete("page");
            const qs = next.toString();
            router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
          }}
          className="space-y-2"
        >
          <span className="studio-label text-[var(--studio-muted)]">Price range</span>
          <div className="flex items-center gap-2">
            <input
              name="minPrice"
              type="number"
              min="0"
              defaultValue={filters.minPrice ?? ""}
              placeholder="Min"
              aria-label="Minimum price"
              className="studio-input"
            />
            <span aria-hidden className="text-ink-400">–</span>
            <input
              name="maxPrice"
              type="number"
              min="0"
              defaultValue={filters.maxPrice ?? ""}
              placeholder="Max"
              aria-label="Maximum price"
              className="studio-input"
            />
          </div>
          <button type="submit" className="studio-link text-sm">
            Apply range
          </button>
        </form>

        {activeFilters.length > 0 && (
          <button
            onClick={() => router.push(pathname)}
            className="inline-flex items-center gap-1 text-sm font-semibold text-ink-500 hover:text-ink-900"
          >
            <X className="size-4" aria-hidden /> Clear filters
          </button>
        )}
      </aside>

      <section className="min-w-0">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-500" role="status">
            {isLoading ? "Loading…" : `${data?.meta.total ?? 0} items`}
            {filters.search && ` for “${filters.search}”`}
          </p>

          <label className="flex items-center gap-2 text-sm">
            <span className="studio-label text-[var(--studio-muted)]">Sort</span>
            <select
              value={filters.sort ?? "newest"}
              onChange={(e) => setParam("sort", e.target.value)}
              className="studio-input w-auto py-1.5"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </label>
        </div>

        {isError ? (
          <EmptyState
            title="Could not load products"
            description={error?.message ?? "The API did not respond. Is the server running?"}
          />
        ) : !isLoading && data?.items.length === 0 ? (
          <EmptyState
            title="No products match these filters"
            description="Try a different search term, widen the price range, or clear the filters."
            action={
              <ButtonLink href={pathname} variant="outline" size="sm" className="mt-4">
                Clear filters
              </ButtonLink>
            }
          />
        ) : (
          <ProductGrid
            products={data?.items}
            isLoading={isLoading}
            compareIds={compareIds}
            onCompare={onCompare}
          />
        )}

        {data?.meta && data.meta.totalPages > 1 && (
          <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Pagination">
            {Array.from({ length: data.meta.totalPages }, (_, i) => i + 1)
              .filter((n) => Math.abs(n - page) < 3 || n === 1 || n === data.meta.totalPages)
              .map((n, i, arr) => (
                <span key={n} className="flex items-center gap-2">
                  {i > 0 && n - arr[i - 1] > 1 && <span className="text-ink-400">…</span>}
                  <button
                    onClick={() => setParam("page", String(n))}
                    aria-current={n === page ? "page" : undefined}
                    className={cn(
                      "grid size-9 place-items-center rounded-full text-sm font-semibold",
                      n === page
                        ? "bg-ink-900 text-white dark:bg-brand-200 dark:text-ink-900"
                        : "border border-ink-300 hover:border-ink-900 hover:bg-brand-200 dark:border-ink-500"
                    )}
                  >
                    {n}
                  </button>
                </span>
              ))}
          </nav>
        )}
      </section>

      {/* Reserve space so the fixed tray never covers the last row or pagination. */}
      <CompareTray ids={compareIds} onRemove={onRemove} />
    </div>
  );
}