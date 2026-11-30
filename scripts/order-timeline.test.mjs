// Order timeline model checks. The module is plain ESM (no JSX, no path alias) so Node
// can import it directly.
import test from "node:test";
import assert from "node:assert/strict";

import { buildOrderTimeline, formatTimelineTime } from "../src/lib/orderTimeline.mjs";

const iso = (minutes) => new Date(Date.UTC(2024, 4, 1, 9, 0, 0) + minutes * 60_000).toISOString();

const state = (timeline, key) => timeline.steps.find((step) => step.key === key);
const current = (timeline) => timeline.steps.filter((step) => step.state === "current").map((step) => step.key);
const at = (timeline, key) => state(timeline, key).at;

test("pending and unpaid: payment is the current step", () => {
  const timeline = buildOrderTimeline({
    orderStatus: "pending",
    paymentStatus: "pending",
    statusHistory: [{ status: "pending", at: iso(0) }],
    createdAt: iso(0),
    updatedAt: iso(30),
  });

  assert.deepEqual(current(timeline), ["paid"]);
  assert.equal(state(timeline, "pending").state, "done");
  assert.equal(state(timeline, "paid").state, "current");
  assert.equal(state(timeline, "accepted").state, "upcoming");
  assert.equal(at(timeline, "pending"), iso(0));
  assert.equal(at(timeline, "paid"), null, "an unpaid order has no payment timestamp");
  assert.equal(timeline.notice, null);
  assert.equal(timeline.paymentNotice, null);
  assert.deepEqual(
    timeline.steps.map((step) => step.key),
    ["pending", "paid", "accepted", "processing", "shipped", "delivered"]
  );
});

test("pending but paid: acceptance is current and the paid time is real", () => {
  const timeline = buildOrderTimeline({
    orderStatus: "pending",
    paymentStatus: "paid",
    statusHistory: [
      { status: "pending", at: iso(0) },
      { status: "paid", at: iso(5) },
    ],
  });

  assert.deepEqual(current(timeline), ["accepted"]);
  assert.equal(state(timeline, "paid").state, "done");
  assert.equal(at(timeline, "paid"), iso(5));
  assert.equal(state(timeline, "processing").state, "upcoming");
});

test("shipped with out-of-order history: shipped is current, delivered upcoming", () => {
  const timeline = buildOrderTimeline({
    orderStatus: "shipped",
    paymentStatus: "paid",
    statusHistory: [
      { status: "shipped", at: iso(120) },
      { status: "paid", at: iso(10) },
      { status: "pending", at: iso(0) },
      { status: "processing", at: iso(90) },
      { status: "accepted", at: iso(30) },
    ],
  });

  assert.deepEqual(current(timeline), ["shipped"]);
  assert.equal(at(timeline, "shipped"), iso(120));
  assert.equal(state(timeline, "delivered").state, "upcoming");
  assert.equal(at(timeline, "delivered"), null);
  assert.equal(state(timeline, "accepted").state, "done");
  assert.equal(state(timeline, "processing").state, "done");
  // chronological order is respected even though history arrives shuffled
  assert.equal(at(timeline, "paid"), iso(10));
});

test("cancelled and refunded: no current step and both terminal timestamps", () => {
  const timeline = buildOrderTimeline({
    orderStatus: "cancelled",
    paymentStatus: "refunded",
    statusHistory: [
      { status: "pending", at: iso(0) },
      { status: "paid", at: iso(5) },
      { status: "accepted", at: iso(20) },
      { status: "cancelled", at: iso(45) },
      { status: "refunded", at: iso(46) },
    ],
  });

  assert.deepEqual(current(timeline), []);
  assert.deepEqual(timeline.notice, { label: "Order cancelled", at: iso(45) });
  assert.deepEqual(timeline.paymentNotice, { label: "Payment refunded", at: iso(46) });
  assert.equal(state(timeline, "accepted").state, "done");
  assert.equal(state(timeline, "processing").state, "upcoming");
  assert.equal(state(timeline, "delivered").state, "upcoming");
});

test("rejected while unpaid never claims a refund", () => {
  const timeline = buildOrderTimeline({
    orderStatus: "rejected",
    paymentStatus: "pending",
    statusHistory: [
      { status: "pending", at: iso(0) },
      { status: "rejected", at: iso(15) },
    ],
  });

  assert.deepEqual(current(timeline), []);
  assert.deepEqual(timeline.notice, { label: "Order rejected", at: iso(15) });
  assert.equal(timeline.paymentNotice, null);
  assert.equal(state(timeline, "paid").state, "upcoming");
});

test("a failed payment is reported without inventing a cancellation time", () => {
  const timeline = buildOrderTimeline({
    orderStatus: "cancelled",
    paymentStatus: "failed",
    statusHistory: [
      { status: "pending", at: iso(0) },
      { status: "payment_failed", at: iso(9) },
    ],
    updatedAt: iso(120),
  });

  assert.deepEqual(timeline.paymentNotice, { label: "Payment failed", at: iso(9) });
  // the order is cancelled but no cancelled event was recorded, so no timestamp
  assert.deepEqual(timeline.notice, { label: "Order cancelled", at: null });
  assert.equal(state(timeline, "paid").state, "upcoming");
  assert.deepEqual(current(timeline), []);
});

test("a delivered legacy order without history uses only createdAt", () => {
  const timeline = buildOrderTimeline({
    orderStatus: "delivered",
    paymentStatus: "paid",
    createdAt: iso(0),
    updatedAt: iso(600),
  });

  assert.deepEqual(current(timeline), ["delivered"]);
  assert.equal(at(timeline, "pending"), iso(0));
  assert.equal(at(timeline, "paid"), null);
  assert.equal(at(timeline, "accepted"), null);
  assert.equal(at(timeline, "shipped"), null);
  assert.equal(at(timeline, "delivered"), null);
  assert.equal(state(timeline, "paid").state, "done");
});

test("unknown status and malformed dates never fabricate a time", () => {
  const timeline = buildOrderTimeline({
    orderStatus: "teleported",
    paymentStatus: "unknown",
    statusHistory: [
      { status: "pending", at: "not-a-date" },
      { status: "mystery", at: iso(3) },
      { status: "accepted", at: "also-bad" },
      { status: "shipped", at: iso(0) },
    ],
    createdAt: "nope",
    updatedAt: iso(99),
  });

  assert.deepEqual(timeline.notice, { label: "Order status unavailable", at: null });
  assert.deepEqual(current(timeline), []);
  assert.equal(state(timeline, "pending").state, "done");
  assert.equal(at(timeline, "pending"), null);
  assert.equal(at(timeline, "accepted"), null);
  assert.equal(state(timeline, "accepted").state, "upcoming");
  // the one recorded, valid fulfilment event is still shown as done
  assert.equal(state(timeline, "shipped").state, "done");
  assert.equal(at(timeline, "shipped"), iso(0));
});

test("timestamps render in UTC with an explicit label", () => {
  const formatted = formatTimelineTime("2024-05-01T09:05:00.000Z");
  assert.match(formatted, /May 1, 2024/);
  assert.match(formatted, /9:05/);
  assert.equal(formatTimelineTime(null), null);
  assert.equal(formatTimelineTime("garbage"), null);
});