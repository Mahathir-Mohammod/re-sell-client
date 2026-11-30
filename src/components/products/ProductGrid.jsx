import { ProductCard, ProductCardSkeleton } from "./ProductCard";

export function ProductGrid({ products, isLoading, skeletonCount = 8, compareIds, onCompare }) {
  // Passing the handlers is what enables comparison for this grid only.
  const comparisonEnabled = Array.isArray(compareIds) && typeof onCompare === "function";

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: skeletonCount }, (_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (!products?.length) return null;

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((p) => (
        <ProductCard
          key={p._id}
          product={p}
          {...(comparisonEnabled
            ? {
                isCompared: compareIds.includes(p._id),
                onCompare: () => onCompare(p._id),
              }
            : {})}
        />
      ))}
    </div>
  );
}