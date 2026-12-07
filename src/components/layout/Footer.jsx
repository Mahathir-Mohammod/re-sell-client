import Link from "next/link";
import { AtSign, Globe, MessageCircle, Repeat } from "lucide-react";

const columns = [
  {
    title: "Marketplace",
    links: [
      { href: "/products", label: "Browse all" },
      { href: "/categories", label: "Categories" },
    ],
  },
  {
    title: "Sell",
    links: [
      { href: "/dashboard/seller/add-product", label: "List an item" },
      { href: "/dashboard/seller/my-products", label: "My listings" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/login", label: "Sign in" },
      { href: "/register", label: "Create account" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
    ],
  },
];

// Real, public profiles only — nothing invented here.
const socials = [
  { href: "https://www.facebook.com/m.mahathir.381712", label: "Facebook", icon: Globe },
  { href: "https://wa.me/8801997818054", label: "WhatsApp", icon: MessageCircle },
  { href: "mailto:mahathirmohammod88@gmail.com", label: "Email", icon: AtSign },
];

export function Footer() {
  return (
    <footer className="studio-graphite mt-16">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-5 lg:px-8">
        <div>
          <Link href="/" className="flex items-center gap-2" aria-label="ReSell Hub home">
            <span className="studio-mark size-8">
              <Repeat className="size-4" strokeWidth={2} aria-hidden />
            </span>
            <span className="studio-display text-lg font-bold">
              ReSellHub<span className="text-[#d2fc52]">.</span>
            </span>
          </Link>
          <p className="mt-3 max-w-xs text-sm text-[#d1d2c6]">
            A marketplace for things that still have life left in them.
          </p>
          <ul className="mt-4 flex items-center gap-2">
            {socials.map(({ href, label, icon: Icon }) => (
              <li key={label}>
                <a
                  href={href}
                  aria-label={label}
                  target={href.startsWith("mailto:") ? undefined : "_blank"}
                  rel={href.startsWith("mailto:") ? undefined : "noreferrer"}
                  className="grid size-9 place-items-center rounded-full border border-white/15 text-[#d1d2c6] hover:border-[#d2fc52] hover:text-[#d2fc52]"
                >
                  <Icon className="size-4" aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </div>
        {columns.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="studio-label text-[#d2fc52]">{col.title}</h2>
            <ul className="mt-3 space-y-2">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="text-sm text-[#d1d2c6] hover:text-[#d2fc52] hover:underline hover:underline-offset-4"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-[#a8aa9c] sm:px-6 lg:px-8">
          <span>© {new Date().getFullYear()} ReSell Hub</span>
          <a
            href="#"
            className="text-[13px] font-semibold text-[#f6f5ef] hover:text-[#d2fc52] hover:underline hover:underline-offset-4"
          >
            Back to top
          </a>
        </div>
      </div>
    </footer>
  );
}