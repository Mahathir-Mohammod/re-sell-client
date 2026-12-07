import { Suspense } from "react";
import { ProductsBrowser } from "@/components/products/ProductsBrowser";
import { ProductGrid } from "@/components/products/ProductGrid";
import { fetchCategories, fetchProducts, productQuery } from "@/lib/api/products";

export const metadata = {
  title: "Browse second-hand products",
  description: "Search and filter second-hand electronics, furniture, vehicles and more.",
};

export default async function ProductsPage({ searchParams }) {
  const params = await searchParams;

  // Prefetch so the first page is server-rendered (SEO + no loading flash);
  // filter changes from here on are client-side.
  const [initial, categories] = await Promise.all([
    fetchProducts(productQuery(params)),
    fetchCategories(),
  ]);

  return (
    <div className="studio-wrap py-8 sm:py-10">
      <header className="mb-7">
        <p className="studio-label flex items-center gap-2 text-[var(--studio-muted)]">
          <span className="size-2 rounded-full bg-[var(--studio-acid)] ring-1 ring-[#70813b]" aria-hidden />
          Second-hand. First choice.
        </p>
        <h1 className="studio-h1 mt-3">Browse products.</h1>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-ink-500">
          Everything here has been used before and still has plenty of life left.
        </p>
      </header>

      <Suspense fallback={<ProductGrid isLoading />}>
        <ProductsBrowser initialData={initial} categories={categories} />
      </Suspense>
    </div>
  );
}
