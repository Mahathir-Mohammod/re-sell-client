import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL;

export const metadata = {
  title: "Categories",
  description: "Browse second-hand products by category.",
};

async function getCategories() {
  const res = await fetch(`${API}/api/categories`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Categories API responded ${res.status}`);
  return (await res.json()).data;
}

export default async function CategoriesPage() {
  const categories = await getCategories();

  return (
    <div className="studio-wrap py-10">
      <header className="mb-7">
        <p className="studio-label flex items-center gap-2 text-[var(--studio-muted)]">
          <span className="size-2 rounded-full bg-[var(--studio-acid)] ring-1 ring-[#70813b]" aria-hidden />
          One shelf at a time
        </p>
        <h1 className="studio-h1 mt-3">Categories.</h1>
      </header>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {categories.map((category) => (
          <Link
            key={category.slug}
            href={`/products?category=${category.slug}`}
            className="studio-card group overflow-hidden transition-colors hover:border-ink-900"
          >
            <div className="relative aspect-[4/3] bg-[#e5e5dc] dark:bg-[#242821]">
              {category.image && (
                <Image
                  src={category.image}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 50vw, 25vw"
                  className="object-cover transition-transform duration-300 motion-safe:group-hover:scale-[1.03]"
                />
              )}
            </div>
            <div className="flex items-center justify-between gap-2 p-4">
              <div className="min-w-0">
                <h2 className="studio-display truncate font-bold">{category.name}</h2>
                <p className="mt-0.5 text-xs text-ink-500">{category.productCount} items</p>
              </div>
              <ArrowUpRight className="size-4 shrink-0 text-ink-500 transition-colors group-hover:text-ink-900" aria-hidden />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
