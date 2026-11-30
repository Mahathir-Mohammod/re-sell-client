import { buildOrderTimeline, formatTimelineTime } from "@/lib/orderTimeline.mjs";

// Shared by the buyer order page and the seller inline panel. State is conveyed with
// text and a marker shape, never colour alone.
const MARKER = {
  done: "bg-[var(--studio-ink)] text-[var(--studio-paper)]",
  current: "bg-[var(--studio-acid)] text-[#1b1d19] ring-2 ring-[#1b1d19] motion-safe:animate-pulse",
  upcoming: "border border-[var(--studio-muted)] bg-transparent text-[var(--studio-muted)]",
};

const ROW = {
  done: "border-[var(--studio-line)]",
  current: "border-[var(--studio-ink)]",
  upcoming: "border-dashed border-[var(--studio-line)]",
};

const STATE_TEXT = { done: "Completed", current: "Current step", upcoming: "Not yet" };

function Notice({ tone, label, at }) {
  const time = formatTimelineTime(at);
  const styles =
    tone === "bad"
      ? "border-[#a13b3b] bg-[#f6e3e3] text-[#5c1f1f] dark:border-[#7a3a3a] dark:bg-[#3a2222] dark:text-[#f3d9d9]"
      : "border-[var(--studio-line)] bg-[#e9ebdf] text-[#1b1d19] dark:bg-[#242821] dark:text-[var(--studio-paper)]";

  return (
    <p className={`rounded-xl border px-3 py-2 text-sm font-semibold ${styles}`} role="status">
      {label}
      {time && (
        <span className="ml-2 text-xs font-normal opacity-80">
          <time dateTime={at}>{time}</time> UTC
        </span>
      )}
    </p>
  );
}

export function OrderTimeline({ order }) {
  const { steps, notice, paymentNotice } = buildOrderTimeline(order);
  // Scoped per order so two timelines can never share a heading id.
  const headingId = `order-timeline-${order?._id ?? "current"}`;

  return (
    <section aria-labelledby={headingId} className="studio-surface rounded-2xl border border-[var(--studio-line)] p-4">
      <h2 id={headingId} className="studio-label text-[var(--studio-muted)]">
        Order timeline
      </h2>

      {(notice || paymentNotice) && (
        <div className="mt-3 space-y-2">
          {notice && <Notice tone="bad" label={notice.label} at={notice.at} />}
          {paymentNotice && <Notice tone="bad" label={paymentNotice.label} at={paymentNotice.at} />}
        </div>
      )}

      <ol className="mt-3 space-y-0">
        {steps.map((step) => {
          const time = formatTimelineTime(step.at);
          // Only completed/current steps carry a time, and only when one was recorded.
          const showTime = time && (step.state === "done" || step.state === "current");
          return (
            <li
              key={step.key}
              aria-current={step.state === "current" ? "step" : undefined}
              className={`flex gap-3 border-l-2 py-2 pl-3 ${ROW[step.state]}`}
            >
              <span
                aria-hidden
                className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-[10px] font-bold ${MARKER[step.state]}`}
              >
                {step.state === "done" ? "✓" : step.state === "current" ? "•" : ""}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold">
                  {step.label}
                  <span className="ml-2 text-[11px] font-normal text-[var(--studio-muted)]">
                    {STATE_TEXT[step.state]}
                  </span>
                </p>
                {showTime && (
                  <p className="text-xs text-[var(--studio-muted)]">
                    <time dateTime={step.at}>{time}</time> UTC
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {order?.isStudioSimulation === true && (
        <p className="mt-3 rounded-xl border border-dashed border-[var(--studio-line)] px-3 py-2 text-xs font-semibold text-[var(--studio-muted)]">
          Simulated demo order · No real charge
        </p>
      )}
    </section>
  );
}