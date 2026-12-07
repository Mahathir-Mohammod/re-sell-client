"use client";

import { usePathname, useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { addToWishlist, removeFromWishlist } from "@/lib/api/wishlist";
import { useWishlistIds } from "@/hooks/useWishlist";
import { useAuth } from "@/providers/AuthProvider";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export function WishlistButton({ productId, variant = "icon", className }) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  const savedIds = useWishlistIds();
  const saved = savedIds.has(productId);

  const toggle = useMutation({
    mutationFn: () => (saved ? removeFromWishlist(productId) : addToWishlist(productId)),
    onSuccess: () => {
      toast.success(saved ? "Removed from your wishlist" : "Saved to your wishlist");
      queryClient.invalidateQueries({ queryKey: ["wishlist"] });
    },
    onError: (error) => toast.error(error.response?.data?.message ?? "Could not update your wishlist"),
  });

  const onClick = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isAuthenticated) {
      toast.info("Sign in to save items");
      router.push(`/login?redirect=${encodeURIComponent(pathname)}`);
      return;
    }
    toggle.mutate();
  };

  const label = saved ? "Remove from wishlist" : "Save to wishlist";

  if (variant === "button") {
    return (
      <Button
        type="button"
        size="lg"
        variant="outline"
        onClick={onClick}
        loading={toggle.isPending}
        aria-pressed={saved}
        aria-label={label}
        className={className}
      >
        <Heart className={cn("size-4", saved && "fill-red-500 text-red-500")} aria-hidden />
        {saved ? "Saved" : "Save"}
      </Button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={label}
      title={label}
      className={cn(
        // Reference .icon-button: round hairline, lime on hover and when pressed.
        "grid size-8 place-items-center rounded-full border border-ink-300/80 bg-[var(--studio-paper)] text-ink-700 backdrop-blur transition-colors hover:border-ink-900 hover:bg-brand-200 hover:text-ink-900 dark:border-ink-500 dark:bg-[#1f221c] dark:text-ink-100",
        saved && "border-transparent bg-brand-200 text-ink-900 hover:bg-brand-200 dark:bg-brand-200 dark:text-ink-900",
        className
      )}
    >
      <Heart className={cn("size-4", saved && "fill-current")} aria-hidden />
    </button>
  );
}