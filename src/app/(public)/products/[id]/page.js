import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye, MapPin, ShieldCheck, Star } from "lucide-react";
import { ImageGallery } from "@/components/products/ImageGallery";
import { ResalePricePanel } from "@/components/products/ResalePricePanel";
import { ConditionBadge, Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { AddToCartButton } from "@/components/products/AddToCartButton";
import { WishlistButton } from "@/components/products/WishlistButton";
import { RecentlyViewed } from "@/components/products/RecentlyViewed";
import { RecentlyViewedTracker } from "@/components/products/RecentlyViewedTracker";
import { ReportButton } from "@/components/reports/ReportButton";
import { ReviewForm, ReviewList } from "@/components/reviews/Reviews";
import { VerifiedBadge } from "@/components/ui/VerifiedBadge";
import { formatPrice } from "@/lib/utils";

const API = process.env.NEXT_PUBLIC_API_URL;

// The reviews route is keyed by product _id, not by the route slug/id.
async function getReviews(productId) {
  try {
    const res = await fetch(`${API}/api/reviews/product/${encodeURIComponent(productId)}`, { cache: "no-store" });
    return res.ok ? (await res.json()).data : [];
  } catch {
    return [];
  }
}

async function getProduct(id) {
  const res = await fetch(`${API}/api/products/${encodeURIComponent(id)}`, {
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Product API responded ${res.status}`);
  return (await res.json()).data;
}

// Optional buyer-side guide. Every failure path (non-200, timeout, junk payload)
// returns null so a guide problem can never turn a valid detail page into an error.
async function getPriceGuide(product) {
  const eligible =
    product?.moderationStatus === "approved" &&
    product?.status === "available" &&
    Number(product?.stock) > 0 &&
    Boolean(product?._id) &&
    typeof product?.title === "string" &&
    Boolean(product?.category) &&
    Boolean(product?.condition);
  if (!eligible) return null;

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
    // `insufficient` legitimately carries null amounts, so only `ready` must have them.
    const valid =
      data &&
      (data.state === "ready"
        ? Number.isInteger(data.sampleCount) &&
          Number.isInteger(data.lowCents) &&
          Number.isInteger(data.highCents) &&
          Number.isInteger(data.suggestedCents)
        : data.state === "insufficient" && Number.isInteger(data.sampleCount));
    return valid ? data : null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) return { title: "Product not found" };
  return {
    title: product.title,
    description: product.description?.slice(0, 150),
  };
}

export default async function ProductDetailPage({ params }) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) notFound();

  // Both optional reads run together; each swallows its own failure.
  const [reviews, guide] = await Promise.all([getReviews(product._id), getPriceGuide(product)]);

  return (
    <div className="studio-surface">
      <div className="studio-wrap py-8 sm:py-10">
        <RecentlyViewedTracker product={product} />
        <nav className="mb-6 text-sm text-[var(--studio-muted)]" aria-label="Breadcrumb">
          <Link href="/" className="hover:underline hover:underline-offset-4">Home</Link>
          <span className="mx-2" aria-hidden>
            /
          </span>
          <Link href={`/products?category=${product.category}`} className="hover:underline hover:underline-offset-4">
            {product.category}
          </Link>
          <span className="mx-2" aria-hidden>
            /
          </span>
          <span className="text-[var(--studio-ink)]">{product.title}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-2">
          <ImageGallery images={product.images} title={product.title} />

          <div>
            <p className="studio-label text-[var(--studio-muted)]">Listing</p>

            {/* Condition, location and price come first in the buy area. */}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <ConditionBadge condition={product.condition} />
              {product.location && (
                <span className="inline-flex items-center gap-1 text-sm text-[var(--studio-muted)]">
                  <MapPin className="size-4" aria-hidden /> {product.location}
                </span>
              )}
              {product.isFeatured && <Badge tone="amber">Featured</Badge>}
              {product.stock === 0 && <Badge tone="red">Sold out</Badge>}
            </div>

            <h1 className="studio-display mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{product.title}</h1>

            <p className="studio-display mt-4 text-3xl font-bold">{formatPrice(product.price)}</p>
            <p className="mt-1 text-sm text-[var(--studio-muted)]">
              {product.stock > 0 ? `${product.stock} in stock` : "Currently unavailable"}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-[var(--studio-muted)]">
              {product.ratingCount > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Star className="size-4 fill-accent-500 text-accent-500" aria-hidden />
                  {product.ratingAvg.toFixed(1)} ({product.ratingCount} reviews)
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <Eye className="size-4" aria-hidden /> {product.views} views
              </span>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <AddToCartButton product={product} />
              <WishlistButton productId={product._id} variant="button" />
              <ButtonLink href="/products" variant="outline" size="lg">
                Keep browsing
              </ButtonLink>
            </div>

            {guide && (
              <div className="mt-6">
                <ResalePricePanel guide={guide} price={product.price} mode="buyer" />
              </div>
            )}

            <section className="mt-8 rounded-2xl border border-[var(--studio-line)] p-5">
              <h2 className="studio-label text-[var(--studio-muted)]">Seller</h2>
              <div className="mt-3 flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-full bg-[var(--studio-acid)] font-semibold text-[#1b1d19]">
                  {product.sellerInfo?.name?.slice(0, 1) ?? "?"}
                </span>
                <div>
                  <p className="font-medium">
                    {product.sellerInfo?.userId ? (
                      <Link href={`/sellers/${product.sellerInfo.userId}`} className="hover:underline hover:underline-offset-4">
                        {product.sellerInfo.name}
                      </Link>
                    ) : (
                      product.sellerInfo?.name
                    )}
                  </p>
                  <p className="text-sm text-[var(--studio-muted)]">{product.sellerInfo?.email}</p>
                </div>
                {product.sellerInfo?.isVerified ? (
                  <VerifiedBadge className="ml-auto" />
                ) : (
                  <ShieldCheck className="ml-auto size-5 text-[var(--studio-muted)]" aria-label="Seller not verified" />
                )}
              </div>
            </section>

            <section className="mt-8">
              <h2 className="studio-label text-[var(--studio-muted)]">Description</h2>
              <p className="mt-2 whitespace-pre-line leading-relaxed">{product.description}</p>
            </section>

            <section className="mt-8" aria-labelledby="reviews-heading">
              <div className="flex items-center justify-between gap-3">
                <h2 id="reviews-heading" className="studio-label text-[var(--studio-muted)]">
                  Reviews {reviews.length > 0 && <span className="opacity-70">({reviews.length})</span>}
                </h2>
              </div>
              <div className="mt-3 space-y-3">
                <ReviewForm productId={product._id} />
                <ReviewList reviews={reviews} />
              </div>
            </section>

            <div className="mt-8 border-t border-[var(--studio-line)] pt-4">
              <ReportButton productId={product._id} productTitle={product.title} />
            </div>
          </div>
        </div>

        <RecentlyViewed excludeId={product._id} className="mt-12" />
      </div>
    </div>
  );
}