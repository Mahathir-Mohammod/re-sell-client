import { PageHeadingSkeleton, ProductGridSkeleton } from "@/components/ui/Skeleton";

// Route-level fallback: Next streams this while the page's server work finishes.
export default function Loading() {
  return (
    <div className="studio-wrap py-10">
      <PageHeadingSkeleton />
      <ProductGridSkeleton count={8} />
    </div>
  );
}
