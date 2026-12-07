"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Heart, Menu, Repeat, Search, X } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/providers/AuthProvider";
import { CartButton } from "@/components/layout/CartButton";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { cn } from "@/lib/utils";

const links = [
  { href: "/products", label: "Browse" },
  { href: "/categories", label: "Categories" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

// Homepage navigation mirrors the approved Studio reference.
const homeLinks = [
  { href: "/products", label: "Explore" },
  { href: "/categories", label: "Categories" },
  { href: "/#price-guide", label: "Price Guide" },
];

const homeSecondaryLinks = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

const searchInputClass =
  "w-full rounded-xl border border-ink-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-ink-700 dark:bg-ink-800";

const studioSearchClass =
  "w-full rounded-xl border border-[var(--studio-line)] bg-[var(--studio-paper)] py-2 pl-9 pr-3 text-sm text-[var(--studio-ink)] outline-none focus:border-[var(--studio-ink)] focus:ring-2 focus:ring-[var(--studio-muted)]/30";

const studioActionClass =
  "inline-flex min-h-9 items-center justify-center whitespace-nowrap rounded-full border border-[var(--studio-line)] px-3 text-sm font-semibold text-[var(--studio-ink)] transition-colors hover:bg-[var(--studio-acid)]";

const studioAcidClass =
  "inline-flex min-h-9 items-center justify-center whitespace-nowrap rounded-full bg-[var(--studio-acid)] px-2.5 text-[12px] font-bold text-[var(--studio-acid-ink)] transition-colors hover:bg-[#e1ff8a] min-[661px]:px-3 min-[661px]:text-sm";

export function Navbar() {
  const { user, role, logout, isLoading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const isHome = pathname === "/";
  // Signed-in primary action: sellers/admins manage listings, buyers go to their dashboard.
  const primaryHref =
    !user ? "/register" : role === "seller" || role === "admin" ? "/dashboard/seller/add-product" : "/dashboard";
  const primaryLabel = !user ? "Start selling" : primaryHref.endsWith("add-product") ? "Start selling" : "Dashboard";
  const wishlistHref = user ? "/dashboard/wishlist" : "/login?redirect=/dashboard/wishlist";
  const secondaryLinks = isHome ? homeSecondaryLinks : [];
  const navLinks = isHome ? homeLinks : links;

  const onSearch = (e) => {
    e.preventDefault();
    setMenuOpen(false);
    router.push(q.trim() ? `/products?search=${encodeURIComponent(q.trim())}` : "/products");
  };

  const close = () => setMenuOpen(false);

  const onSignOut = async () => {
    close();
    await logout();
    router.push("/");
  };

  if (isHome) {
    return (
      <header className="studio-surface sticky top-0 z-40">
        <div className="bg-[#1b1d19] text-[#eeefe7]">
          <div className="studio-wrap flex min-h-[30px] items-center justify-between gap-1.5 text-[10px] min-[661px]:min-h-[35px] min-[661px]:gap-4 min-[661px]:text-xs">
            <span className="truncate">
              THE RESALE STUDIO <span aria-hidden="true">/</span> Second-hand marketplace
            </span>
            <Link
              href="/#price-guide"
              className="shrink-0 font-semibold text-[var(--studio-acid)] hover:underline hover:underline-offset-4"
            >
              Meet the Price Guide
            </Link>
          </div>
        </div>

        <div className="border-b border-[var(--studio-line)]">
          <div className="studio-wrap relative flex h-[62px] items-center gap-2.5 min-[661px]:h-[74px] min-[661px]:gap-[22px]">
            <Link href="/" className="flex items-center gap-[6px] min-[661px]:gap-[9px]" aria-label="ReSell Hub home">
              <span className="studio-mark size-[30px] min-[661px]:size-[35px]">
                <Repeat className="size-[18px] min-[661px]:size-[22px]" strokeWidth={2} aria-hidden />
              </span>
              <span className="studio-display text-[23px] font-bold min-[661px]:text-[25px]">
                ReSellHub<span className="text-[#546d13] dark:text-[var(--studio-acid)]">.</span>
              </span>
            </Link>

            <nav
              className="absolute inset-y-0 left-1/2 hidden -translate-x-1/2 items-center gap-8 text-sm font-semibold lg:flex"
              aria-label="Main"
            >
              {navLinks.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="hover:underline hover:underline-offset-4"
                  aria-current={l.href === "/products" && pathname.startsWith("/products") ? "page" : undefined}
                >
                  {l.label}
                </Link>
              ))}
            </nav>

            <div className="ml-auto flex items-center gap-1.5 min-[661px]:gap-3">
              <Link
                href={wishlistHref}
                aria-label="Wishlist"
                className="hidden size-9 place-items-center rounded-full border border-[var(--studio-line)] hover:bg-[var(--studio-acid)] min-[661px]:grid"
              >
                <Heart className="size-[17px]" aria-hidden />
              </Link>
              <div className="hidden lg:block">
                <ThemeToggle />
              </div>
              <CartButton />
              {isLoading ? (
                <div className="size-9 animate-pulse rounded-full bg-[var(--studio-line)]" aria-hidden />
              ) : (
                <Link
                  href={primaryHref}
                  className={studioAcidClass}
                >
                  {primaryLabel}
                </Link>
              )}
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                aria-expanded={menuOpen}
                aria-controls="mobile-menu"
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                className="grid size-9 place-items-center rounded-full border border-[var(--studio-line)] lg:hidden"
              >
                {menuOpen ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
              </button>
            </div>
          </div>
        </div>

        {menuOpen && (
          <div
            id="mobile-menu"
            className="border-t border-[var(--studio-line)] bg-[var(--studio-paper)] lg:hidden"
          >
            <div className="studio-wrap flex flex-col gap-3 py-4">
              <form onSubmit={onSearch}>
                <label className="relative block">
                  <span className="sr-only">Search products</span>
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--studio-muted)]"
                    aria-hidden
                  />
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Search products…"
                    className={studioSearchClass}
                  />
                </label>
              </form>

              <nav aria-label="Mobile" className="flex flex-col">
                {navLinks.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={close}
                    className="rounded-lg px-1 py-2.5 text-sm font-semibold hover:underline hover:underline-offset-4"
                  >
                    {l.label}
                  </Link>
                ))}
                {secondaryLinks.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={close}
                    className="rounded-lg px-1 py-2.5 text-sm font-medium text-[var(--studio-muted)] hover:text-[var(--studio-ink)]"
                  >
                    {l.label}
                  </Link>
                ))}
                <Link
                  href={wishlistHref}
                  onClick={close}
                  className="rounded-lg px-1 py-2.5 text-sm font-medium text-[var(--studio-muted)] hover:text-[var(--studio-ink)] min-[661px]:hidden"
                >
                  Wishlist
                </Link>
                {user && (
                  <Link
                    href="/dashboard"
                    onClick={close}
                    className="rounded-lg px-1 py-2.5 text-sm font-semibold hover:underline hover:underline-offset-4"
                  >
                    Dashboard
                  </Link>
                )}
              </nav>

              <div className="flex flex-wrap items-center gap-2">
                <ThemeToggle />
                {user ? (
                  <button type="button" onClick={onSignOut} className={studioActionClass}>
                    Sign out
                  </button>
                ) : (
                  <Link href="/login" onClick={close} className={studioActionClass}>
                    Sign in
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-40 border-b border-ink-200/70 bg-white/85 backdrop-blur dark:border-ink-800 dark:bg-ink-900/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-3 sm:gap-3 sm:px-6 lg:gap-4 lg:px-8">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="grid size-9 place-items-center rounded-xl bg-brand-600 text-white">
            <Repeat className="size-5" aria-hidden />
          </span>
          <span className="hidden text-lg sm:inline">ReSell Hub</span>
        </Link>

        <nav className="hidden items-center gap-1 sm:flex" aria-label="Main">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-medium text-ink-600 hover:bg-ink-100 hover:text-ink-900 dark:text-ink-300 dark:hover:bg-ink-800 dark:hover:text-white",
                pathname.startsWith(l.href) && "bg-ink-100 text-ink-900 dark:bg-ink-800 dark:text-white"
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        {/* lg, not md: at 768-1023 the logo, nav links, search, theme, cart and account
            links together exceed the header; browse has its own search anyway. */}
        <form onSubmit={onSearch} className="ml-auto hidden max-w-xs flex-1 lg:block">
          <label className="relative block">
            <span className="sr-only">Search products</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-400" aria-hidden />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search products…"
              className={searchInputClass}
            />
          </label>
        </form>

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="grid size-9 place-items-center rounded-xl text-ink-600 hover:bg-ink-100 sm:hidden dark:text-ink-300 dark:hover:bg-ink-800"
          >
            {menuOpen ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
          <div className="hidden sm:block">
            <ThemeToggle />
          </div>
          <div className="sm:hidden">
            <ThemeToggle compact />
          </div>
          <CartButton />
          {isLoading ? (
            <div className="h-9 w-20 animate-pulse rounded-xl bg-ink-100 dark:bg-ink-800" />
          ) : user ? (
            <>
              <Link
                href="/dashboard"
                className="hidden rounded-xl border border-ink-200 px-3 py-2 text-sm font-medium hover:bg-ink-100 dark:border-ink-700 dark:hover:bg-ink-800 sm:block"
              >
                {role === "admin" ? "Admin" : role === "seller" ? "Seller hub" : "Dashboard"}
              </Link>
              <button
                onClick={async () => {
                  await logout();
                  router.push("/");
                }}
                className="rounded-xl px-3 py-2 text-sm font-medium text-ink-500 hover:text-ink-900 dark:hover:text-white"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden rounded-xl px-3 py-2 text-sm font-medium text-ink-600 hover:bg-ink-100 dark:text-ink-300 dark:hover:bg-ink-800 sm:block"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="rounded-xl bg-brand-600 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-700 sm:px-3.5"
              >
                Get started
              </Link>
            </>
          )}
        </div>
      </div>

      {menuOpen && (
        <div id="mobile-menu" className="border-t border-ink-200 bg-white px-3 py-3 sm:hidden dark:border-ink-800 dark:bg-ink-900">
          <form onSubmit={onSearch} className="mb-2">
            <label className="relative block">
              <span className="sr-only">Search products</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-400" aria-hidden />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search products…"
                className={searchInputClass}
              />
            </label>
          </form>

          <nav aria-label="Mobile" className="flex flex-col">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className={cn(
                  "rounded-lg px-3 py-2.5 text-sm font-medium text-ink-700 hover:bg-ink-100 dark:text-ink-200 dark:hover:bg-ink-800",
                  pathname.startsWith(l.href) && "bg-ink-100 dark:bg-ink-800"
                )}
              >
                {l.label}
              </Link>
            ))}
            {!user && (
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="mt-1 rounded-lg bg-brand-600 px-3 py-2.5 text-center text-sm font-semibold text-white"
              >
                Sign in
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}