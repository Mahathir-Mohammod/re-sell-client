"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Heart, Menu, Repeat, Search, X } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/providers/AuthProvider";
import { CartButton } from "@/components/layout/CartButton";
import { ProfileMenu } from "@/components/layout/ProfileMenu";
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

const studioSearchClass =
  "studio-input studio-input-icon";

// Square icon button. No fixed size here: callers add `size-9` for icon-only use or
// horizontal padding for text. A hard-coded size-9 is not overridable because `cn()`
// only joins strings (no tailwind-merge), so it squashed the "Sign in" label to 36px.
const studioIconButton =
  "grid min-h-9 place-items-center rounded-full border border-[var(--studio-line)] text-[var(--studio-ink)] transition-colors hover:border-[var(--studio-ink)] hover:bg-[var(--studio-acid)]";

const studioIconSize = "size-9 grid place-items-center";

const studioDrawerLink =
  "block px-1 py-2.5 text-sm font-semibold text-[var(--studio-ink)] hover:underline hover:underline-offset-4";

const studioDrawerLinkMuted =
  "block px-1 py-2.5 text-sm font-medium text-[var(--studio-muted)] hover:text-[var(--studio-ink)]";

// Section links. Shown from xl up: at lg the action cluster is ~360px wide and a
// centred nav collides with it. Below xl the drawer carries the links, so there is
// never a width where neither the inline nav nor the hamburger exists.
const desktopNavClass =
  "absolute inset-y-0 left-1/2 hidden -translate-x-1/2 items-center gap-8 text-sm font-semibold xl:flex";

const studioActionClass =
  "inline-flex min-h-9 items-center justify-center whitespace-nowrap rounded-full border border-[var(--studio-line)] px-3 text-sm font-semibold text-[var(--studio-ink)] transition-colors hover:bg-[var(--studio-acid)]";

const studioAcidClass =
  "inline-flex min-h-9 items-center justify-center whitespace-nowrap rounded-full bg-[var(--studio-acid)] px-2 text-[11px] font-bold text-[var(--studio-acid-ink)] transition-colors hover:bg-[#e1ff8a] min-[360px]:px-2.5 min-[360px]:text-[12px] min-[661px]:px-3 min-[661px]:text-sm";

export function Navbar() {
  const { user, role, logout, isLoading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const isHome = pathname === "/";
  // Auth pages stay quiet: no cart, wishlist, search or auth CTAs while someone is
  // mid sign-in/up — just the logo, the section links and a way back to the shop.
  const isAuth = pathname === "/login" || pathname === "/register";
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
              THE RESALE STUDIO <span aria-hidden="true">/</span>{" "}
            <span className="max-[420px]:hidden">Second-hand marketplace</span>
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
              className={desktopNavClass}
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

            <div className="ml-auto flex min-w-0 items-center gap-1.5 min-[661px]:gap-3">
              <Link
                href={wishlistHref}
                aria-label="Wishlist"
                className={cn(studioIconButton, "hidden min-[661px]:grid")}
              >
                <Heart className="size-[17px]" aria-hidden />
              </Link>
              <div className="hidden xl:block">
                <ThemeToggle />
              </div>
              <CartButton />
              {isLoading ? (
                <div className="size-9 animate-pulse rounded-full bg-[var(--studio-line)]" aria-hidden />
              ) : user ? (
                <>
                  {/* Same account control as every other page, so the header never
                      changes shape on sign-in. */}
                  <ProfileMenu />
                  <Link href={primaryHref} className={cn(studioAcidClass, "max-sm:hidden")}>
                    {primaryLabel}
                  </Link>
                </>
              ) : (
                <Link href={primaryHref} className={studioAcidClass}>
                  {primaryLabel}
                </Link>
              )}
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                aria-expanded={menuOpen}
                aria-controls="mobile-menu"
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                className={cn(studioIconButton, studioIconSize, "xl:hidden")}
              >
                {menuOpen ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
              </button>
            </div>
          </div>
        </div>

        {menuOpen && (
          <div
            id="mobile-menu"
            className="border-t border-[var(--studio-line)] bg-[var(--studio-paper)] xl:hidden"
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
                  className="rounded-lg px-1 py-2.5 text-sm font-medium text-[var(--studio-muted)] hover:text-[var(--studio-ink)] sm:hidden"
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
                  <Link href={primaryHref} onClick={close} className={studioAcidClass}>
                    {primaryLabel}
                  </Link>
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
    <header className="studio-surface sticky top-0 z-40 border-b border-[var(--studio-line)]">
      <div className="studio-wrap relative flex h-[62px] items-center gap-3 min-[661px]:h-[74px] min-[661px]:gap-[22px]">
        <Link href="/" className="flex items-center gap-[6px] min-[661px]:gap-[9px]" aria-label="ReSell Hub home">
          <span className="studio-mark size-[30px] min-[661px]:size-[35px]">
            <Repeat className="size-[18px] min-[661px]:size-[22px]" strokeWidth={2} aria-hidden />
          </span>
          <span className="studio-display text-[23px] font-bold min-[661px]:text-[25px]">
            ReSellHub<span className="text-[#546d13] dark:text-[var(--studio-acid)]">.</span>
          </span>
        </Link>

        <nav
          className={desktopNavClass}
          aria-label="Main"
        >
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "hover:underline hover:underline-offset-4",
                pathname.startsWith(l.href) && "underline underline-offset-4"
              )}
              aria-current={pathname.startsWith(l.href) ? "page" : undefined}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        {/* No inline search pill: the wrap is capped at 1280px, so the centred nav plus
            the ~400px action cluster leave only ~30px of clearance. The drawer carries
            search below xl and the products page has its own field. */}

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2.5">
          {isAuth ? (
            <Link href="/products" className={cn(studioActionClass, "px-2.5 text-xs min-[360px]:px-3 min-[360px]:text-sm")}>
              Back to shop
            </Link>
          ) : (
            <>
          <Link
            href={wishlistHref}
            aria-label="Wishlist"
            className={cn(studioIconButton, studioIconSize, "hidden md:grid")}
          >
            <Heart className="size-[17px]" aria-hidden />
          </Link>
          <div className="hidden lg:block">
            <ThemeToggle />
          </div>
          <div className="hidden sm:block xl:hidden">
            <ThemeToggle compact />
          </div>
          <CartButton />
          {isLoading ? (
            <div className="size-9 animate-pulse rounded-full bg-[var(--studio-line)]" aria-hidden />
          ) : user ? (
            <ProfileMenu />
          ) : (
            <>
              {/* Padding, never size-9: a fixed width clipped the label to "Sign". */}
              <Link href="/login" className={cn(studioIconButton, "hidden whitespace-nowrap px-4 text-sm font-semibold sm:inline-flex")}>
                Sign in
              </Link>
              {/* Below sm the drawer carries Get started; the row keeps logo, theme, cart, menu. */}
              <Link href="/register" className={cn(studioAcidClass, "max-sm:hidden")}>
                Get started
              </Link>
            </>
          )}
            </>
          )}
          {/* Opens at the same breakpoint the nav links disappear (xl), so there is
              always a way into the menu: no 640-1023px dead zone. */}
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className={cn(studioIconButton, studioIconSize, "xl:hidden")}
          >
            {menuOpen ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id="mobile-menu" className="border-t border-[var(--studio-line)] bg-[var(--studio-paper)] xl:hidden">
          <div className="studio-wrap flex flex-col gap-3 py-4">
            {!isAuth && (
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
            )}

            <nav aria-label="Mobile" className="flex flex-col">
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setMenuOpen(false)}
                  className={studioDrawerLink}
                  aria-current={pathname.startsWith(l.href) ? "page" : undefined}
                >
                  {l.label}
                </Link>
              ))}
              {!isAuth && (
                <Link href={wishlistHref} onClick={() => setMenuOpen(false)} className={studioDrawerLinkMuted}>
                  Wishlist
                </Link>
              )}
              {user && !isAuth && (
                <Link href="/dashboard" onClick={() => setMenuOpen(false)} className={studioDrawerLink}>
                  Dashboard
                </Link>
              )}
            </nav>

            <div className="flex flex-wrap items-center gap-2">
              {/* Below sm the header row has no room for it, so the drawer carries it. */}
              <div className="sm:hidden">
                <ThemeToggle compact />
              </div>
              {isAuth ? (
                <Link href="/products" onClick={() => setMenuOpen(false)} className={studioActionClass}>
                  Back to shop
                </Link>
              ) : user ? (
                <button type="button" onClick={onSignOut} className={studioActionClass}>
                  Sign out
                </button>
              ) : (
                <>
                  <Link href="/login" onClick={() => setMenuOpen(false)} className={studioActionClass}>
                    Sign in
                  </Link>
                  <Link href="/register" onClick={() => setMenuOpen(false)} className={studioAcidClass}>
                    Get started
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}