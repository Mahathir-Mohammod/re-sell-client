import { CardRowSkeleton, PageHeadingSkeleton } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <div>
      <PageHeadingSkeleton />
      <CardRowSkeleton rows={4} height="h-20" />
    </div>
  );
}
