"use client";

import { RequireAuth } from "@/components/auth/RequireAuth";
import { CheckoutClient } from "@/components/checkout/CheckoutClient";

export default function CheckoutPage() {
  return (
    <RequireAuth>
      <div className="studio-wrap py-10">
        <header className="mb-8">
          <p className="studio-label flex items-center gap-2 text-[var(--studio-muted)]">
            <span className="size-2 rounded-full bg-[var(--studio-acid)] ring-1 ring-[#70813b]" aria-hidden />
            Secure checkout
          </p>
          <h1 className="studio-h1 mt-3">Checkout.</h1>
          <p className="mt-3 text-[15px] text-ink-500">
            You will be charged once, for all sellers in your cart.
          </p>
        </header>

        <CheckoutClient />
      </div>
    </RequireAuth>
  );
}
