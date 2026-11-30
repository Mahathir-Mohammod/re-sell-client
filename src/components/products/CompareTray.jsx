"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import { fetchComparison } from "@/lib/api/products";
import { MAX_IDS } from "@/lib/comparisonStore";
import { formatPrice } from "@/lib/utils";

// Only hosts allowlisted in next.config.mjs go through next/image; the tray uses plain
// <img> so a disallowed host degrades to a placeholder instead of throwing.
const ALLOWED_HOSTS = [
  "picsum.photos",
  "images.unsplash.com",
  "res.cloudinary.com",
  "i.ibb.co",
  "lh3.googleusercontent.com",
  "lh4.googleusercontent.com",
  "lh5.googleusercontent.com",
  "lh6.googleusercontent.com",
];

const safeSrc = (src) => {
  if (typeof src !== "string" || !src) return null;
  try {
    const url = new URL(src);
    return url.protocol === "https:" && ALLOWED_HOSTS.includes(url.hostname) ? src : null;
  } catch {
    return null;
  }
};

function Thumb({ src, alt }) {
  const [failed, setFailed] = useState(false);
  const safe = safeSrc(src);
  if (!safe || failed) {
    return <span aria-hidden className="size-10 shrink-0 rounded-lg bg-[#e5e5dc] dark:bg-[#2c3026]" />;
  }
  return (
    /* eslint-disable-next-line @next/next/no-img-element -- remote product hosts are not all allowlisted for next/image */
    <img
      src={safe}
      alt={alt}
      onError={() => setFailed(true)}
      className="size-10 shrink-0 rounded-lg object-cover"
    />
  );
}

const rated = (seller) =>
  seller && typeof seller.ratingAvg === "number" && seller.ratingCount > 0 ? seller : null;

export function CompareTray({ ids = [], onRemove }) {
  const dialogRef = useRef(null);
  const triggerRef = useRef(null);
  // Scoped so the fallback never grabs a Remove button outside this tray.
  const trayRef = useRef(null);
  const [open, setOpen] = useState(false);

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ["comparison", ids],
    queryFn: ({ signal }) => fetchComparison(ids, { signal }),
    enabled: ids.length > 0,
    retry: false,
  });

  if (!ids.length) return null;

  const rows = Array.isArray(data) ? data : [];
  const valid = rows.length;
  // Opening is gated on a settled, successful, ≥2-row response.
  const busy = isLoading || isFetching;
  const canCompare = !busy && !isError && valid >= 2;
  const cheapest = valid
    ? Math.min(...rows.map((row) => Number(row.price)).filter((price) => Number.isFinite(price)))
    : null;

  const close = () => {
    setOpen(false);
  };

  const onDialogClose = () => {
    setOpen(false);
    const trigger = triggerRef.current;
    // The trigger may have become disabled while the dialog was open.
    if (trigger && !trigger.disabled) {
      trigger.focus();
      return;
    }
    const fallback = trayRef.current?.querySelector("[data-compare-remove]");
    if (fallback instanceof HTMLElement) fallback.focus();
  };

  const openDialog = async () => {
    if (open) return;
    const latest = await refetch();
    const fresh = Array.isArray(latest.data) ? latest.data : [];
    // Re-check eligibility from the fresh response, not the stale cache.
    if (latest.isError || fresh.length < 2) return;
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    setOpen(true);
  };

  return (
    <>
      <div
        ref={trayRef}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--studio-line)] bg-[var(--studio-paper)]/95 backdrop-blur"
        role="region"
        aria-label="Comparison tray"
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-3 py-2.5 sm:px-6 lg:px-8">
          <p className="studio-label shrink-0 text-[var(--studio-muted)]">
            Compare <span className="text-[var(--studio-ink)]">{ids.length}/{MAX_IDS}</span>
          </p>

          {isError ? (
            <div role="alert" className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-sm">
              <span className="font-semibold">Could not load comparisons</span>
              <button
                type="button"
                onClick={() => refetch()}
                className="rounded-full border border-[var(--studio-line)] px-2.5 py-1 text-xs font-bold hover:bg-[var(--studio-acid)] hover:text-[#1b1d19]"
              >
                Retry
              </button>
            </div>
          ) : (
            <ul className="flex min-w-0 flex-1 gap-2 overflow-x-auto">
              {ids.map((id) => {
                const row = rows.find((item) => item._id === id);
                const missing = !isLoading && !isFetching && !row;
                return (
                  <li
                    key={id}
                    className="flex shrink-0 items-center gap-2 rounded-xl border border-[var(--studio-line)] bg-[var(--studio-paper)] p-1 pr-1.5"
                  >
                    <Thumb src={row?.image} alt={row?.title ?? ""} />
                    <span className="max-w-[9rem] truncate text-xs font-semibold">
                      {row ? row.title : missing ? "Listing no longer available" : "Loading…"}
                    </span>
                    <button
                      type="button"
                      data-compare-remove=""
                      onClick={() => onRemove?.(id)}
                      aria-label={`Remove ${row?.title ?? "listing"} from comparison`}
                      className="grid size-6 shrink-0 place-items-center rounded-full text-[var(--studio-muted)] hover:bg-[var(--studio-line)] hover:text-[var(--studio-ink)]"
                    >
                      <X className="size-3.5" aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <button
            ref={triggerRef}
            type="button"
            onClick={openDialog}
            disabled={!canCompare}
            title={!canCompare && !isError ? "Select at least two listings" : undefined}
            className="ml-auto shrink-0 rounded-full bg-[var(--studio-ink)] px-4 py-2 text-sm font-bold text-[var(--studio-paper)] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[var(--studio-acid)] dark:text-[#1b1d19]"
          >
            Compare
          </button>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        onClose={onDialogClose}
        aria-labelledby="compare-title"
        className="w-[min(980px,calc(100vw-24px))] rounded-2xl border border-[var(--studio-line)] bg-[var(--studio-paper)] p-0 text-[var(--studio-ink)] backdrop:bg-black/60"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[var(--studio-line)] p-4">
          <h2 id="compare-title" className="studio-display text-lg font-bold">
            Comparing {valid} listings
          </h2>
          <form method="dialog">
            <button
              type="submit"
              className="rounded-full border border-[var(--studio-line)] px-3 py-1.5 text-xs font-bold hover:bg-[var(--studio-acid)] hover:text-[#1b1d19]"
            >
              Close
            </button>
          </form>
        </div>

        <div className="max-h-[70vh] overflow-auto p-4">
          {valid ? (
            <table className="w-full min-w-[34rem] border-collapse text-sm">
              <caption className="sr-only">Listing comparison</caption>
              <tbody>
                <tr>
                  <th scope="row" className="w-24 p-2 text-left align-top text-xs font-bold uppercase tracking-wide text-[var(--studio-muted)]">
                    Photo
                  </th>
                  {rows.map((row) => (
                    <td key={row._id} className="p-2 align-top">
                      <Thumb src={row.image} alt={row.title} />
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row" className="p-2 text-left align-top text-xs font-bold uppercase tracking-wide text-[var(--studio-muted)]">
                    Listing
                  </th>
                  {rows.map((row) => (
                    <td key={row._id} className="p-2 align-top">
                      <Link
                        href={`/products/${row.slug || row._id}`}
                        className="font-semibold hover:underline hover:underline-offset-4"
                        onClick={close}
                      >
                        {row.title}
                      </Link>
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row" className="p-2 text-left align-top text-xs font-bold uppercase tracking-wide text-[var(--studio-muted)]">
                    Price
                  </th>
                  {rows.map((row) => {
                    const isLowest = Number(row.price) === cheapest;
                    return (
                      <td key={row._id} className="p-2 align-top">
                        <span className={isLowest ? "rounded-md bg-[var(--studio-acid)] px-1.5 py-0.5 font-bold text-[#1b1d19]" : "font-bold"}>
                          {formatPrice(row.price)}
                        </span>
                        {isLowest && <span className="mt-1 block text-[11px] font-bold text-[#546d13]">Lowest price</span>}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <th scope="row" className="p-2 text-left align-top text-xs font-bold uppercase tracking-wide text-[var(--studio-muted)]">
                    Condition
                  </th>
                  {rows.map((row) => (
                    <td key={row._id} className="p-2 align-top">
                      {row.condition}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row" className="p-2 text-left align-top text-xs font-bold uppercase tracking-wide text-[var(--studio-muted)]">
                    Category
                  </th>
                  {rows.map((row) => (
                    <td key={row._id} className="p-2 align-top">
                      {row.category}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row" className="p-2 text-left align-top text-xs font-bold uppercase tracking-wide text-[var(--studio-muted)]">
                    Location
                  </th>
                  {rows.map((row) => (
                    <td key={row._id} className="p-2 align-top">
                      {row.location ?? "—"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row" className="p-2 text-left align-top text-xs font-bold uppercase tracking-wide text-[var(--studio-muted)]">
                    Seller
                  </th>
                  {rows.map((row) => {
                    const seller = row.seller;
                    const stats = rated(seller);
                    return (
                      <td key={row._id} className="p-2 align-top">
                        {seller ? (
                          <>
                            <span className="font-medium">{seller.name}</span>
                            {seller.isVerified && <span className="ml-1 text-[11px] font-bold text-[#546d13]">Verified</span>}
                            <span className="mt-0.5 block text-xs text-[var(--studio-muted)]">
                              {stats ? `${stats.ratingAvg.toFixed(1)} (${stats.ratingCount})` : "Not rated"}
                            </span>
                          </>
                        ) : (
                          <span className="text-[var(--studio-muted)]">Seller unavailable</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-[var(--studio-muted)]">No comparable listings available.</p>
          )}
        </div>
      </dialog>
    </>
  );
}