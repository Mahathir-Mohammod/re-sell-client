"use client";

import Link from "next/link";
import { ArrowRight, MapPin, Star } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { VerifiedBadge } from "@/components/ui/VerifiedBadge";

export function TrustedSellers({ sellers = [] }) {
  return (
    <section className="studio-wrap pb-10 min-[661px]:pb-14">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <p className="studio-label text-[var(--studio-muted)]">Trusted sellers</p>
          <h2 className="studio-display mt-2 text-2xl font-bold min-[661px]:text-3xl">
            Meet the people behind the finds.
          </h2>
        </div>
        <Link
          href="/products"
          className="inline-flex shrink-0 items-center gap-1 text-xs font-bold hover:underline hover:underline-offset-4 min-[661px]:text-sm"
        >
          Browse listings <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>

      {sellers.length ? (
        <ul className="grid gap-[10px] min-[661px]:grid-cols-2 min-[661px]:gap-4 lg:grid-cols-3">
          {sellers.slice(0, 6).map((seller) => (
            <li key={seller._id}>
              <Link
                href={`/sellers/${seller._id}`}
                className="flex h-full items-start gap-3 rounded-2xl border border-[var(--studio-line)] p-4 transition-colors hover:bg-[#e9ebdf] dark:hover:bg-[#242821]"
              >
                <span className="relative size-9 shrink-0 overflow-hidden rounded-full bg-[var(--studio-acid)] text-[#1b1d19]">
                  {seller.image ? (
                    // eslint-disable-next-line @next/next/no-img-element -- remote avatar hosts are not allowlisted for next/image
                    <img src={seller.image} alt="" className="size-full object-cover" />
                  ) : (
                    <span className="grid size-full place-items-center text-sm font-bold">{seller.name?.slice(0, 1)}</span>
                  )}
                </span>

                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 font-bold">
                    <span className="truncate">{seller.name}</span>
                    {seller.isVerified && <VerifiedBadge label="Verified" />}
                  </p>
                  {seller.location && (
                    <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-[var(--studio-muted)]">
                      <MapPin className="size-3" aria-hidden /> {seller.location}
                    </p>
                  )}
                  <p className="mt-1 inline-flex items-center gap-1 text-xs">
                    {seller.ratingCount > 0 ? (
                      <>
                        <Star className="size-3.5 fill-accent-500 text-accent-500" aria-hidden />
                        {seller.ratingAvg.toFixed(1)} ({seller.ratingCount})
                      </>
                    ) : (
                      <span className="text-[var(--studio-muted)]">No reviews yet</span>
                    )}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl border border-dashed border-[var(--studio-line)] py-8 text-center text-sm text-[var(--studio-muted)]">
          No seller profiles to show yet.
        </p>
      )}
    </section>
  );
}

// Same auth destinations as the header: guests register, sellers/admins add a listing,
// buyers land on their dashboard. No auth writes happen here.
export function ClosingCta() {
  const { user, role, isLoading } = useAuth();
  const href = !user
    ? "/register"
    : role === "seller" || role === "admin"
      ? "/dashboard/seller/add-product"
      : "/dashboard";

  return (
    <section className="studio-wrap pb-12 min-[661px]:pb-16">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#e6e9d8] p-5 text-[#1b1d19]">
        <div className="min-w-0">
          <h3 className="studio-display text-xl font-bold min-[661px]:text-2xl">Got something you no longer use?</h3>
          <p className="mt-1 text-[13px] text-[#4e5640]">
            List it in a couple of minutes. Someone nearby is probably looking for exactly that.
          </p>
        </div>
        {isLoading ? (
          <span className="h-11 w-32 animate-pulse rounded-full bg-[#d5d8c6]" aria-hidden />
        ) : (
          <Link
            href={href}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#1b1d19] px-4 text-sm font-bold text-[#f6f5ef] hover:opacity-90"
          >
            Start selling <ArrowRight className="size-4" aria-hidden />
          </Link>
        )}
      </div>
    </section>
  );
}