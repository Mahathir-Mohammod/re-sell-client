// Pure order-timeline model shared by the buyer and seller views.
//
// Rules that matter here:
// - Only recorded events get timestamps; `updatedAt` is never used as a substitute.
// - `pending` may fall back to a valid `createdAt` (legacy orders without history).
// - Payment and order state are orthogonal: `paid` is only "done" when the payment
//   actually reads paid/refunded, so a pending payment never looks confirmed.

const STEPS = [
  { key: "pending", label: "Order placed" },
  { key: "paid", label: "Payment confirmed" },
  { key: "accepted", label: "Accepted" },
  { key: "processing", label: "Processing" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
];

const FULFILLMENT = ["accepted", "processing", "shipped", "delivered"];
const NORMAL = new Set(["pending", ...FULFILLMENT]);
const TERMINAL = { rejected: "Order rejected", cancelled: "Order cancelled" };

const KNOWN_EVENTS = new Set([
  "pending",
  "paid",
  "accepted",
  "processing",
  "shipped",
  "delivered",
  "rejected",
  "cancelled",
  "refunded",
  "payment_failed",
]);

// ISO string or null. Accepts Date or parseable string; anything else is "no time".
function toIso(value) {
  if (value === null || value === undefined || value === "") return null;
  const date = value instanceof Date ? value : new Date(value);
  const ms = date.getTime();
  return Number.isFinite(ms) ? date.toISOString() : null;
}

// Earliest valid timestamp per status. Unknown statuses and bad dates are dropped.
function collectTimes(statusHistory) {
  const times = new Map();
  for (const event of statusHistory) {
    const status = event?.status;
    if (typeof status !== "string" || !KNOWN_EVENTS.has(status)) continue;
    const iso = toIso(event.at);
    if (!iso) continue;
    const previous = times.get(status);
    if (!previous || iso < previous) times.set(status, iso);
  }
  return times;
}

/**
 * @param {{ orderStatus?: string, paymentStatus?: string, statusHistory?: Array<{status: string, at: unknown}>,
 *   createdAt?: unknown, isStudioSimulation?: boolean }} order
 * @returns {{ steps: Array<{key: string, label: string, state: 'done'|'current'|'upcoming', at: string|null}>,
 *   notice: {label: string, at: string|null}|null, paymentNotice: {label: string, at: string|null}|null }}
 */
export function buildOrderTimeline(order) {
  const statusHistory = Array.isArray(order?.statusHistory) ? order.statusHistory : [];
  const times = collectTimes(statusHistory);
  const orderStatus = typeof order?.orderStatus === "string" ? order.orderStatus : null;
  const paymentStatus = typeof order?.paymentStatus === "string" ? order.paymentStatus : null;

  const paymentDone = paymentStatus === "paid" || paymentStatus === "refunded";
  const states = new Map();
  let notice = null;

  if (TERMINAL[orderStatus]) {
    // Terminal: nothing is in progress; only what was actually recorded is done.
    states.set("pending", "done");
    states.set("paid", paymentDone ? "done" : "upcoming");
    for (const key of FULFILLMENT) states.set(key, times.has(key) ? "done" : "upcoming");
    notice = { label: TERMINAL[orderStatus], at: times.get(orderStatus) ?? null };
  } else if (NORMAL.has(orderStatus)) {
    states.set("pending", "done");
    const index = FULFILLMENT.indexOf(orderStatus);
    if (index === -1) {
      // Still pending: payment is the next thing to happen, unless it already did.
      states.set("paid", paymentDone ? "done" : "current");
      for (const key of FULFILLMENT) {
        states.set(key, paymentDone && key === "accepted" ? "current" : "upcoming");
      }
    } else {
      states.set("paid", paymentDone ? "done" : "upcoming");
      FULFILLMENT.forEach((key, i) => {
        states.set(key, i < index ? "done" : i === index ? "current" : "upcoming");
      });
    }
  } else {
    // Unknown/missing status: report it plainly, keep only recorded progress.
    states.set("pending", "done");
    states.set("paid", paymentDone ? "done" : "upcoming");
    for (const key of FULFILLMENT) states.set(key, times.has(key) ? "done" : "upcoming");
    notice = { label: "Order status unavailable", at: null };
  }

  const pendingAt = times.get("pending") ?? toIso(order?.createdAt) ?? null;

  const steps = STEPS.map(({ key, label }) => ({
    key,
    label,
    state: states.get(key) ?? "upcoming",
    at: key === "pending" ? pendingAt : (times.get(key) ?? null),
  }));

  let paymentNotice = null;
  if (paymentStatus === "refunded") {
    paymentNotice = { label: "Payment refunded", at: times.get("refunded") ?? null };
  } else if (paymentStatus === "failed") {
    paymentNotice = { label: "Payment failed", at: times.get("payment_failed") ?? null };
  }

  return { steps, notice, paymentNotice };
}

/** UTC display string for a recorded timestamp, or null. */
export function formatTimelineTime(iso) {
  if (!iso) return null;
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(date);
}