"use client";

import { use } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, MapPin, Receipt } from "lucide-react";
import { toast } from "sonner";
import { cancelOrder, fetchOrder } from "@/lib/api/orders";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { OrderTimeline } from "@/components/dashboard/OrderTimeline";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { STATUS_TONE, canBuyerCancel } from "@/lib/orderStatus";
import { formatDate, formatPrice } from "@/lib/utils";

// Real orders without a transaction id still get an honest payment line.
const PAYMENT_LINE = {
  pending: "Not charged yet",
  failed: "Payment failed",
  refunded: "Payment refunded",
  paid: "Payment confirmed",
};

function OrderDetail({ id }) {
  const queryClient = useQueryClient();

  const { data: order, isLoading, isError } = useQuery({
    queryKey: ["order", id],
    queryFn: () => fetchOrder(id),
  });

  const cancel = useMutation({
    mutationFn: () => cancelOrder(id),
    onSuccess: () => {
      toast.success("Order cancelled");
      queryClient.invalidateQueries({ queryKey: ["order", id] });
      queryClient.invalidateQueries({ queryKey: ["my-orders"] });
    },
    onError: (error) => toast.error(error.response?.data?.message ?? "Could not cancel"),
  });

  if (isLoading) return <div className="h-40 animate-pulse rounded-2xl bg-ink-100 dark:bg-ink-800" />;
  if (isError) {
    return (
      <div className="rounded-2xl border border-dashed border-ink-200 p-10 text-center dark:border-ink-800">
        <p className="text-ink-500">We could not load that order.</p>
        <Link href="/dashboard/orders" className="mt-3 inline-block text-sm font-medium text-brand-700 hover:underline">
          Back to orders
        </Link>
      </div>
    );
  }

  const cancelled = ["cancelled", "rejected"].includes(order.orderStatus);
  const simulated = order.isStudioSimulation === true;

  return (
    <div>
      <Link href="/dashboard/orders" className="inline-flex items-center gap-1 text-sm text-ink-500 hover:text-ink-900">
        <ArrowLeft className="size-4" aria-hidden /> All orders
      </Link>

      <header className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Order #{order._id.slice(-6).toUpperCase()}</h1>
          <p className="mt-1 text-sm text-ink-500">Placed {formatDate(order.createdAt)}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={STATUS_TONE[order.orderStatus] ?? "neutral"}>{order.orderStatus}</Badge>
          <Badge tone={order.paymentStatus === "paid" ? "brand" : "amber"}>{order.paymentStatus}</Badge>
        </div>
      </header>

      {!cancelled && <OrderTimeline order={order} />}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <section className="rounded-2xl border border-ink-200 p-5 dark:border-ink-800">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-500">Items</h2>
          <ul className="mt-3 divide-y divide-ink-100 dark:divide-ink-800">
            {order.items.map((item) => (
              <li key={item.productId} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span className="min-w-0">
                  <span className="line-clamp-1 font-medium">{item.title}</span>
                  <span className="text-xs text-ink-500">x{item.quantity}</span>
                </span>
                <span className="whitespace-nowrap">{formatPrice(item.price * item.quantity)}</span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-1 border-t border-ink-200 pt-3 text-sm dark:border-ink-800">
            <div className="flex justify-between">
              <dt className="text-ink-500">Subtotal</dt>
              <dd>{formatPrice(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-500">Delivery</dt>
              <dd>{formatPrice(order.deliveryFee)}</dd>
            </div>
            <div className="flex justify-between border-t border-ink-200 pt-2 text-base font-semibold dark:border-ink-800">
              <dt>Total</dt>
              <dd>{formatPrice(order.total)}</dd>
            </div>
          </dl>
        </section>

        <div className="space-y-4">
          <section className="rounded-2xl border border-ink-200 p-5 dark:border-ink-800">
            <h2 className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-ink-500">
              <MapPin className="size-4" aria-hidden /> Delivery
            </h2>
            <p className="mt-2 text-sm">{order.deliveryAddress}</p>
            <p className="text-sm text-ink-500">{order.buyerInfo?.phone}</p>
          </section>

          <section className="rounded-2xl border border-ink-200 p-5 dark:border-ink-800">
            <h2 className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-ink-500">
              <Receipt className="size-4" aria-hidden /> Payment
            </h2>
            {simulated ? (
              <p className="mt-2 text-sm font-medium">Demo payment state — no real charge</p>
            ) : (
              <>
                <p className="mt-2 truncate font-mono text-xs">{order.transactionId ?? "—"}</p>
                <p className="mt-1 text-sm text-ink-500">
                  {order.transactionId
                    ? `Charged ${formatPrice(order.total)}`
                    : (PAYMENT_LINE[order.paymentStatus] ?? "Payment status unavailable")}
                </p>
              </>
            )}
          </section>

          {canBuyerCancel(order) && (
            <>
              <Button
                variant="outline"
                className="w-full"
                loading={cancel.isPending}
                onClick={() => {
                  if (order.paymentStatus === "paid" && !window.confirm("Cancel and refund this order?")) return;
                  cancel.mutate();
                }}
              >
                {order.paymentStatus === "paid" ? "Cancel and refund" : "Cancel this order"}
              </Button>
              {order.paymentStatus === "paid" && (
                <p className="text-center text-xs text-ink-400">
                  The full amount is refunded to your card.
                </p>
              )}
            </>
          )}
        </div>
      </div>

      <div className="mt-6">
        <OrderTimeline order={order} />
      </div>
    </div>
  );
}

export default function OrderDetailPage({ params }) {
  const { id } = use(params);

  return (
    <RequireAuth>
      <OrderDetail id={id} />
    </RequireAuth>
  );
}