import { Compass, Recycle } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="studio-wrap">
      <div className="mx-auto grid max-w-xl place-items-center py-24 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-brand-200 text-ink-900">
          <Recycle className="size-7" aria-hidden />
        </span>

        <p className="studio-label mt-5 text-[var(--studio-muted)]">404</p>
        <h1 className="studio-h1 mt-2">
          This page has been <span className="text-[#4e5640] dark:text-brand-300">resold.</span>
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-500">
          The link may be broken, or the listing was removed. Nothing is wasted — try browsing instead.
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/products">
            <Compass className="size-4" aria-hidden /> Browse products
          </ButtonLink>
          <ButtonLink href="/" variant="secondary">
            Back home
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
