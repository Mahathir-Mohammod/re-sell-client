"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

// Stable 4:3 close-up with numbered, selectable thumbnails that scroll sideways
// on narrow screens instead of pushing the page wider.
export function ImageGallery({ images, title }) {
  const [active, setActive] = useState(0);
  const count = images?.length ?? 0;

  if (!count) {
    return (
      <div className="grid aspect-[4/3] place-items-center rounded-[15px] bg-[#e5e5dc] text-sm text-ink-500 dark:bg-[#242821]">
        No image
      </div>
    );
  }

  const current = Math.min(active, count - 1);

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[15px] bg-[#e5e5dc] dark:bg-[#242821]">
        <Image
          src={images[current]}
          alt={`${title} — photo ${current + 1} of ${count}`}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover"
        />
      </div>

      {count > 1 && (
        <div className="-mx-1 flex max-w-full gap-2 overflow-x-auto px-1 pb-1 motion-safe:scroll-smooth">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show photo ${i + 1}`}
              aria-pressed={i === current}
              className={cn(
                "relative aspect-square size-16 shrink-0 overflow-hidden rounded-xl border-2 sm:size-20",
                i === current
                  ? "border-[#546d13]"
                  : "border-transparent hover:border-[var(--studio-muted)]"
              )}
            >
              <Image src={src} alt="" fill sizes="80px" className="object-cover" />
              <span
                aria-hidden
                className="absolute bottom-0 right-0 rounded-tl-md bg-[#1b1d19]/75 px-1 text-[10px] font-bold leading-4 text-[#f6f5ef]"
              >
                {i + 1}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}