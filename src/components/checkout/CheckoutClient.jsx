"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useCart } from "@/providers/CartProvider";
import { createPaymentIntent } from "@/lib/api/orders";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn, formatPrice } from "@/lib/utils";

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ""
);

const field =
  "studio-input";
const label =
  "studio-label text-[var(--studio-muted)]";

function PaymentFields({ amountCents }) {
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setError("");
    setSubmitting(true);

    // Stripe Elements validates and confirms in one call for the payment element
    const { error: stripeError, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
    });

    if (stripeError) {
      setSubmitting(false);
      setError(stripeError.message ?? "Payment failed");
      return;
    }

    queryClient.invalidateQueries({ queryKey: ["my-orders"] });
    router.push(`/payment/success?payment_intent=${paymentIntent.id}`);
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <PaymentElement />

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-200">
          {error}
        </p>
      )}

      <div className="flex items-center justify-between border-t border-[var(--studio-line)] pt-3 text-sm">
        <span className="text-ink-500">Total charged</span>
        <span className="studio-display text-lg font-bold">{formatPrice(amountCents / 100)}</span>
      </div>

      <Button type="submit" size="lg" className="w-full" loading={submitting} disabled={!stripe || !elements}>
        Pay {formatPrice(amountCents / 100)}
      </Button>

      <p className="text-center text-xs text-ink-400">
        Test mode — use card 4242 4242 4242 4242, any future expiry, any CVC.
      </p>
    </form>
  );
}

export function CheckoutClient() {
  const { items, subtotal, clearCart } = useCart();
  const [form, setForm] = useState({ address: "", phone: "" });
  const [errors, setErrors] = useState({});
  const [clientSecret, setClientSecret] = useState(null);
  // the cart is emptied once the order exists; keep a copy for the summary
  const [snapshot, setSnapshot] = useState(null);
  const [amountCents, setAmountCents] = useState(0);
  const [creating, setCreating] = useState(false);

  const total = useMemo(() => subtotal, [subtotal]);

  const startPayment = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (form.address.trim().length < 10) nextErrors.address = "Please enter your full delivery address";
    if (form.phone.trim().length < 6) nextErrors.phone = "Please enter a contact phone number";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setCreating(true);
    try {
      const intent = await createPaymentIntent({
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        address: form.address.trim(),
        phone: form.phone.trim(),
      });
      setSnapshot(items);
      setClientSecret(intent.clientSecret);
      setAmountCents(Math.round(intent.amount * 100));
      // the cart is replaced by the pending order from here on
      clearCart();
    } catch (err) {
      toast.error(err.response?.data?.message ?? "Could not start checkout");
    } finally {
      setCreating(false);
    }
  };

  const lines = snapshot ?? items;

  if (lines.length === 0 && !clientSecret) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Your cart is empty"
        description="Add something before checking out."
        action={<ButtonLink href="/products" className="mt-4">Browse products</ButtonLink>}
      />
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div>
        {clientSecret ? (
          <>
            <h2 className="studio-h2 mb-4">Card details</h2>
            <Elements
              stripe={stripePromise}
              options={{
                clientSecret,
                appearance: {
                  theme: "stripe",
                  variables: {
                    colorPrimary: "#4a6312",
                    colorBackground: "#ffffff",
                    colorText: "#1b1d19",
                    colorDanger: "#9c2f21",
                    fontFamily: '"Studio Sans", system-ui, sans-serif',
                    borderRadius: "12px",
                  },
                },
              }}
            >
              <PaymentFields amountCents={amountCents} />
            </Elements>
          </>
        ) : (
          <form onSubmit={startPayment} className="space-y-4">
            <h2 className="studio-h2">Delivery details</h2>

            <div className="space-y-1.5">
              <label htmlFor="address" className={label}>Delivery address</label>
              <textarea
                id="address"
                rows={3}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Street, city, postal code"
                className={field}
              />
              {errors.address && <p className="text-xs font-semibold text-red-700">{errors.address}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="phone" className={label}>Phone</label>
              <input
                id="phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+1 555 000 0000"
                className={field}
              />
              {errors.phone && <p className="text-xs font-semibold text-red-700">{errors.phone}</p>}
            </div>

            <Button type="submit" size="lg" className="w-full" loading={creating}>
              Continue to payment
            </Button>
          </form>
        )}
      </div>

      <aside className="studio-card-olive h-fit p-5">
        <h2 className="studio-label">Order summary</h2>
        <ul className="mt-3 space-y-3">
          {lines.map((item) => (
            <li key={item.productId} className={cn("flex items-start justify-between gap-3 text-sm")}>
              <span className="min-w-0">
                <span className="line-clamp-1 font-semibold">{item.title}</span>
                <span className="text-xs text-[#4e5640] dark:text-ink-200">x{item.quantity}</span>
              </span>
              <span className="whitespace-nowrap font-semibold tabular-nums">{formatPrice(item.price * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-1 border-t border-[#1b1d19]/15 pt-3 text-sm dark:border-white/15">
          <div className="flex justify-between">
            <span className="text-[#4e5640] dark:text-ink-200">Subtotal</span>
            <span>{formatPrice(total)}</span>
          </div>
          <div className="flex justify-between text-[#4e5640] dark:text-ink-200">
            <span>Delivery</span>
            <span>added per seller at payment</span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="studio-label">Total</span>
            <span className="studio-display text-lg font-bold">
              {clientSecret ? formatPrice(amountCents / 100) : formatPrice(total)}
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}