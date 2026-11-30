"use client";

import { useDeferredValue, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardList } from "lucide-react";
import { toast } from "sonner";
import { fetchSellerOrder, fetchSellerOrders, updateSellerOrderStatus } from "@/lib/api/seller";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { OrdersTable } from "@/components/dashboard/OrdersTable";
import { OrderTimeline } from "@/components/dashboard/OrderTimeline";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ACTION_LABEL, ORDER_STATUS, PAYMENT_STATUS, sellerNextStatuses } from "@/lib/orderStatus";

const filter =
  "rounded-xl border border-ink-200 bg-white px-3 py-1.5 text-sm dark:border-ink-700 dark:bg-ink-900";

function ManageOrders() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [confirming, setConfirming] = useState(null);
  const [timelineId, setTimelineId] = useState(null);
  const deferredSearch = useDeferredValue(search.trim());

  const { data, isLoading } = useQuery({
    queryKey: ["seller-orders", deferredSearch, status, paymentStatus],
    queryFn: () =>
      fetchSellerOrders({
        limit: 50,
        ...(deferredSearch && { search: deferredSearch }),
        ...(status && { status }),
        ...(paymentStatus && { paymentStatus }),
      }),
  });

  const move = useMutation({
    mutationFn: ({ id, next }) => updateSellerOrderStatus(id, next),
    onSuccess: (order, vars) => {
      // the mutation response does not guarantee an updated history, so refetch it
      toast.success(
        vars.next === "rejected"
          ? order.paymentStatus === "refunded"
            ? "Order rejected and refunded"
            : "Order rejected"
          : `Order moved to ${order.orderStatus}`
      );
      setConfirming(null);
      queryClient.invalidateQueries({ queryKey: ["seller-orders"] });
      queryClient.invalidateQueries({ queryKey: ["seller-order", vars.id] });
      queryClient.invalidateQueries({ queryKey: ["seller-stats"] });
      queryClient.invalidateQueries({ queryKey: ["seller-analytics"] });
    },
    onError: (error) => toast.error(error.response?.data?.message ?? "Could not change the status"),
  });

  const orders = data?.items ?? [];
  // A selection that is no longer in the filtered results simply stops showing.
  const selectedVisible = Boolean(timelineId) && orders.some((order) => order._id === timelineId);
  const selectedId = selectedVisible ? timelineId : null;

  const detail = useQuery({
    queryKey: ["seller-order", selectedId],
    queryFn: () => fetchSellerOrder(selectedId),
    enabled: Boolean(selectedId),
    retry: false,
  });

  return (
    <div>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Manage orders</h1>
          <p className="mt-1 text-sm text-ink-500">
            {isLoading ? "Loading…" : `${data?.meta.total ?? 0} incoming order(s)`} · accept, process, ship and
            deliver
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buyer or item"
            aria-label="Search orders"
            className={`w-48 ${filter}`}
          />
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status" className={filter}>
            <option value="">Any status</option>
            {ORDER_STATUS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value)}
            aria-label="Filter by payment"
            className={filter}
          >
            <option value="">Any payment</option>
            {PAYMENT_STATUS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </header>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-2xl bg-ink-100 dark:bg-ink-800" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No orders yet"
          description="When a buyer checks out one of your listings, the order appears here."
        />
      ) : (
        <OrdersTable
          orders={orders}
          party="buyer"
          actions={(order) => [
            <button
              key="timeline"
              type="button"
              aria-expanded={selectedId === order._id}
              aria-controls="seller-order-timeline"
              onClick={() => setTimelineId((current) => (current === order._id ? null : order._id))}
              className="rounded-xl border border-ink-200 px-2.5 py-1.5 text-xs font-semibold hover:bg-ink-100 dark:border-ink-700 dark:hover:bg-ink-800"
            >
              {selectedId === order._id ? "Hide timeline" : "View timeline"}
            </button>,
            ...sellerNextStatuses(order).map((next) => {
              const busy = move.isPending && move.variables?.id === order._id;
              // rejecting a paid order triggers a refund, so ask first
              if (next === "rejected") {
                return confirming === order._id ? (
                  <Button
                    key={next}
                    size="sm"
                    variant="danger"
                    loading={busy}
                    onClick={() => move.mutate({ id: order._id, next })}
                  >
                    Confirm reject
                  </Button>
                ) : (
                  <Button
                    key={next}
                    size="sm"
                    variant="outline"
                    onClick={() => setConfirming(order._id)}
                  >
                    Reject
                  </Button>
                );
              }
              return (
                <Button
                  key={next}
                  size="sm"
                  loading={busy}
                  onClick={() => move.mutate({ id: order._id, next })}
                >
                  {ACTION_LABEL[next] ?? next}
                </Button>
              );
            }),
          ]}
        />
      )}

      {/* Below the list so both the table and card layouts stay intact. */}
      {selectedId && (
        <section id="seller-order-timeline" aria-label="Selected order timeline" className="mt-6">
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="text-sm font-semibold">
              Timeline · order #{selectedId.slice(-6).toUpperCase()}
            </p>
            <button
              type="button"
              onClick={() => setTimelineId(null)}
              className="text-sm font-medium text-brand-700 hover:underline"
            >
              Close timeline
            </button>
          </div>

          {detail.isLoading ? (
            <div className="h-32 animate-pulse rounded-2xl bg-ink-100 dark:bg-ink-800" />
          ) : detail.isError ? (
            <div className="rounded-2xl border border-dashed border-ink-200 p-6 text-center dark:border-ink-800">
              <p className="text-sm text-ink-500">Could not load this order&apos;s timeline.</p>
              <Button size="sm" variant="outline" className="mt-3" onClick={() => detail.refetch()}>
                Retry
              </Button>
            </div>
          ) : (
            <OrderTimeline order={detail.data} />
          )}
        </section>
      )}

      {confirming && (
        <p className="mt-3 text-xs text-ink-500">
          Rejecting a paid order refunds the buyer automatically and restores stock.{" "}
          <button type="button" className="font-medium text-brand-700 underline" onClick={() => setConfirming(null)}>
            Cancel
          </button>
        </p>
      )}
    </div>
  );
}

export default function ManageOrdersPage() {
  return (
    <RequireAuth roles={["seller", "admin"]}>
      <ManageOrders />
    </RequireAuth>
  );
}