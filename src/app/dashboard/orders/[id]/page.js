"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Flag, MapPin, Receipt } from "lucide-react";
import { toast } from "sonner";
import { cancelOrder, fetchOrder, openDispute } from "@/lib/api/orders";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { OrderTimeline } from "@/components/dashboard/OrderTimeline";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import {
  DISPUTE_REASONS,
  DISPUTE_REASON_LABEL,
  STATUS_TONE,
  canBuyerCancel,
  canBuyerDispute,
} from "@/lib/orderStatus";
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
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState("not-as-described");
  const [details, setDetails] = useState("");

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

  const report = useMutation({
    mutationFn: () => openDispute(id, { reason, ...(details.trim() && { details: details.trim() }) }),
    onSuccess: () => {
      toast.success("Problem reported — an admin will review it");
      setReporting(false);
      setDetails("");
      queryClient.invalidateQueries({ queryKey: ["order", id] });
    },
    onError: (error) => toast.error(error.response?.data?.message ?? "Could not send that report"),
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

          {order.dispute ? (
            <section className="rounded-2xl border border-ink-200 p-5 dark:border-ink-800">
              <h2 className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-ink-500">
                <Flag className="size-4" aria-hidden /> Problem reported
              </h2>
              <div className="mt-2 flex items-center gap-2">
                <Badge tone={order.dispute.status === "open" ? "amber" : "brand"}>
                  {order.dispute.status}
                </Badge>
                <span className="text-sm">
                  {DISPUTE_REASON_LABEL[order.dispute.reason] ?? order.dispute.reason}
                </span>
              </div>
              {order.dispute.details && (
                <p className="mt-2 text-sm text-ink-600 dark:text-ink-300">{order.dispute.details}</p>
              )}
              {order.dispute.resolution && (
                <p className="mt-2 text-sm">
                  <span className="text-ink-500">Admin note: </span>
                  {order.dispute.resolution}
                </p>
              )}
              {order.dispute.resolvedAt && (
                <p className="mt-1 text-xs text-ink-400">Closed {formatDate(order.dispute.resolvedAt)}</p>
              )}
            </section>
          ) : canBuyerDispute(order) ? (
            <section className="rounded-2xl border border-ink-200 p-5 dark:border-ink-800">
              <h2 className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-ink-500">
                <Flag className="size-4" aria-hidden /> Something wrong?
              </h2>
              {reporting ? (
                <form
                  className="mt-2 space-y-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    report.mutate();
                  }}
                >
                  <label className="block text-sm">
                    <span className="mb-1 block font-medium">What went wrong?</span>
                    <select
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      className="w-full rounded-xl border border-ink-200 bg-white px-3 py-2 text-sm dark:border-ink-700 dark:bg-ink-900"
                    >
                      {DISPUTE_REASONS.map((r) => (
                        <option key={r} value={r}>
                          {DISPUTE_REASON_LABEL[r] ?? r}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block font-medium">
                      Details <span className="font-normal text-ink-500">(optional)</span>
                    </span>
                    <textarea
                      rows={3}
                      maxLength={500}
                      value={details}
                      onChange={(e) => setDetails(e.target.value)}
                      placeholder="What should the admin know?"
                      className="w-full rounded-xl border border-ink-200 bg-white px-3 py-2 text-sm dark:border-ink-700 dark:bg-ink-900"
                    />
                  </label>
                  <div className="flex gap-2">
                    <Button type="submit" size="sm" loading={report.isPending}>
                      Send report
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => setReporting(false)}>
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                <>
                  <p className="mt-2 text-sm text-ink-500">
                    Report a problem with this order. An admin reviews it; it does not cancel or refund
                    anything by itself.
                  </p>
                  <Button variant="outline" className="mt-3 w-full" onClick={() => setReporting(true)}>
                    Report a problem
                  </Button>
                </>
              )}
            </section>
          ) : null}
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