"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { formatDate, formatPrice } from "@/lib/utils";
import { STATUS_TONE } from "@/lib/orderStatus";

const paymentTone = (status) =>
  status === "paid" ? "brand" : status === "refunded" ? "neutral" : status === "failed" ? "red" : "amber";

// A dispute rides alongside the order; only an open one needs an admin's attention.
const DisputeBadge = ({ dispute }) =>
  dispute ? (
    <Badge tone={dispute.status === "open" ? "amber" : "neutral"}>
      {dispute.status === "open" ? "dispute open" : `dispute ${dispute.status}`}
    </Badge>
  ) : null;

const title = (order) => order.items?.map((i) => i.title).join(", ");
const units = (order) => order.items?.reduce((n, i) => n + i.quantity, 0) ?? 0;

// One component for seller and admin lists. Below `md` the table would need sideways
// scrolling to be readable, so the same rows render as stacked cards instead.
export function OrdersTable({ orders, party = "buyer", actions, linkTo }) {
  return (
    <>
      {/* desktop / tablet */}
      <div className="studio-card hidden overflow-x-auto md:block">
        <table className="studio-table min-w-[880px]">
          <thead>
            <tr>
              <th scope="col">Order</th>
              <th scope="col">{party === "buyer" ? "Buyer" : "Seller"}</th>
              <th scope="col">Placed</th>
              <th scope="col">Status</th>
              <th scope="col">Payment</th>
              <th scope="col" className="text-right">Total</th>
              <th scope="col" className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => {
              const person = party === "buyer" ? order.buyerInfo : order.sellerInfo;
              return (
                <tr key={order._id} className="align-top">
                  <td className="whitespace-nowrap">
                    {linkTo ? (
                      <Link href={linkTo(order)} className="studio-display font-bold hover:underline hover:underline-offset-4">
                        {title(order)}
                      </Link>
                    ) : (
                      <span className="studio-display font-bold">{title(order)}</span>
                    )}
                    <p className="studio-label mt-1 text-[var(--studio-muted)]">
                      #{order._id.slice(-8)} · {units(order)} item(s)
                    </p>
                  </td>
                  <td>
                    <p className="truncate font-semibold">{person?.name ?? "—"}</p>
                    <p className="text-xs text-ink-500">{person?.email ?? ""}</p>
                  </td>
                  <td className="whitespace-nowrap">{formatDate(order.createdAt)}</td>
                  <td>
                    <Badge tone={STATUS_TONE[order.orderStatus] ?? "neutral"}>{order.orderStatus}</Badge>
                    {order.dispute && (
                      <span className="mt-1 block">
                        <DisputeBadge dispute={order.dispute} />
                      </span>
                    )}
                  </td>
                  <td>
                    <Badge tone={paymentTone(order.paymentStatus)}>{order.paymentStatus}</Badge>
                  </td>
                  <td className="studio-display text-right font-bold tabular-nums">{formatPrice(order.total)}</td>
                  <td>
                    <div className="flex flex-wrap justify-end gap-1.5">{actions?.(order)}</div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* phones */}
      <ul className="space-y-3 md:hidden">
        {orders.map((order) => {
          const person = party === "buyer" ? order.buyerInfo : order.sellerInfo;
          return (
            <li key={order._id} className="studio-card p-4">
              <div className="flex items-start justify-between gap-3">
                {linkTo ? (
                  <Link href={linkTo(order)} className="studio-display min-w-0 font-bold hover:underline hover:underline-offset-4">
                    <span className="line-clamp-2">{title(order)}</span>
                  </Link>
                ) : (
                  <span className="studio-display line-clamp-2 min-w-0 font-bold">{title(order)}</span>
                )}
                <span className="studio-display shrink-0 font-bold tabular-nums">{formatPrice(order.total)}</span>
              </div>

              <p className="mt-1 truncate text-xs text-ink-500">
                {person?.name ?? "—"} · {formatDate(order.createdAt)} · {units(order)} item(s)
              </p>

              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge tone={STATUS_TONE[order.orderStatus] ?? "neutral"}>{order.orderStatus}</Badge>
                <Badge tone={paymentTone(order.paymentStatus)}>{order.paymentStatus}</Badge>
                <DisputeBadge dispute={order.dispute} />
              </div>

              {actions && <div className="mt-3 flex flex-wrap gap-2">{actions(order)}</div>}
            </li>
          );
        })}
      </ul>
    </>
  );
}
