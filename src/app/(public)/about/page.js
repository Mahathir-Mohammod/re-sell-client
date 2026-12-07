import Link from "next/link";
import { HeartHandshake, Leaf, ShieldCheck, Users } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";

export const metadata = {
  title: "About",
  description: "Why ReSell Hub exists: affordable second-hand goods with less waste.",
};

const values = [
  {
    icon: Leaf,
    title: "Keep things in use",
    copy: "The greenest product is the one already made. Reselling skips manufacturing entirely.",
  },
  {
    icon: ShieldCheck,
    title: "Safe by default",
    copy: "Role-based accounts, verified sellers and a report button on every listing.",
  },
  {
    icon: Users,
    title: "Built for real people",
    copy: "Buyers, sellers and admins each get tools shaped around what they actually do.",
  },
  {
    icon: HeartHandshake,
    title: "Fair prices both ways",
    copy: "Sellers keep more, buyers pay less, and nobody pays for a middleman warehouse.",
  },
];

export default function AboutPage() {
  return (
    <div className="studio-wrap py-12 sm:py-16">
      <div className="mx-auto max-w-4xl">
        <p className="studio-label flex items-center gap-2 text-[var(--studio-muted)]">
          <span className="size-2 rounded-full bg-[var(--studio-acid)] ring-1 ring-[#70813b]" aria-hidden />
          About us
        </p>
        <h1 className="studio-h1 mt-3 max-w-3xl">
          A marketplace for things <span className="text-[#4e5640] dark:text-brand-300">worth keeping.</span>
        </h1>
        <div className="mt-6 grid gap-6 text-base leading-relaxed text-ink-600 dark:text-ink-200 md:grid-cols-2">
          <p>
            ReSell Hub is a second-hand marketplace for electronics, furniture, vehicles, fashion, phones,
            home goods, sports gear and books. The idea is simple: buying used should be as easy and as
            trustworthy as buying new — and a lot cheaper.
          </p>
          <p>
            Sellers list an item in a couple of minutes. Buyers browse with real filters, pay securely by
            card, and can cancel before dispatch. Admins review new listings, keep an eye on reports and
            can verify sellers who have earned it.
          </p>
        </div>

        <ul className="mt-10 grid gap-4 sm:grid-cols-2">
          {values.map(({ icon: Icon, title, copy }) => (
            <li key={title} className="studio-card p-5">
              <span className="grid size-9 place-items-center rounded-full bg-brand-200 text-ink-900">
                <Icon className="size-4" aria-hidden />
              </span>
              <h2 className="studio-h2 mt-4">{title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-500">{copy}</p>
            </li>
          ))}
        </ul>

        <div className="studio-card-olive mt-10 flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
          <div>
            <h2 className="studio-h2">Start somewhere.</h2>
            <p className="mt-1 text-sm text-[#4e5640] dark:text-ink-200">
              Browse what is listed today, or put your first item up for sale.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <ButtonLink href="/products" variant="acid">Browse products</ButtonLink>
            <ButtonLink href="/register" variant="secondary">Create an account</ButtonLink>
          </div>
        </div>
      </div>
    </div>
  );
}
