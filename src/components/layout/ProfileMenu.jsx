"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, Heart, LayoutDashboard, LogOut, Receipt, UserRound, ClipboardList } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { cn } from "@/lib/utils";

// Same destinations for every role — the dashboard itself is role-aware.
const items = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/orders", label: "My orders", icon: ClipboardList },
  { href: "/dashboard/wishlist", label: "Wishlist", icon: Heart },
  { href: "/dashboard/payments", label: "Payments", icon: Receipt },
  { href: "/dashboard/profile", label: "Profile", icon: UserRound },
];

const roleLabel = { buyer: "Buyer", seller: "Seller", admin: "Admin" };

export function ProfileMenu() {
  const { user, role, logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const triggerRef = useRef(null);

  // Close on Escape or a click outside; Escape puts focus back on the trigger.
  useEffect(() => {
    if (!open) return;
    const onKey = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onPointer = (event) => {
      if (!wrapRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  if (!user) return null;

  const initial = user.name?.slice(0, 1).toUpperCase() ?? "?";
  const first = user.name?.split(" ")[0] ?? "Account";

  const signOut = async () => {
    setOpen(false);
    await logout();
    router.push("/");
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls="profile-menu"
        className="flex items-center gap-2 rounded-xl border border-ink-200 py-1.5 pl-1.5 pr-2 text-sm font-medium hover:bg-ink-100 dark:border-ink-700 dark:hover:bg-ink-800"
      >
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-600 text-xs font-semibold text-white">
          {initial}
        </span>
        <span className="hidden max-w-[9rem] truncate sm:inline">{first}</span>
        <ChevronDown className={cn("size-4 shrink-0 text-ink-400 transition-transform", open && "rotate-180")} aria-hidden />
        <span className="sr-only">Account menu</span>
      </button>

      {open && (
        <div
          id="profile-menu"
          role="menu"
          aria-label="Account"
          className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-lg dark:border-ink-800 dark:bg-ink-900"
        >
          <div className="border-b border-ink-100 px-4 py-3 dark:border-ink-800">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-ink-500">{user.email}</p>
            <p className="mt-1 text-xs font-medium text-brand-700 dark:text-brand-300">
              {roleLabel[role] ?? "Buyer"}
            </p>
          </div>

          <ul className="py-1">
            {items.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 px-4 py-2 text-sm text-ink-700 hover:bg-ink-100 dark:text-ink-200 dark:hover:bg-ink-800"
                >
                  <Icon className="size-4 text-ink-400" aria-hidden />
                  {label}
                </Link>
              </li>
            ))}
          </ul>

          <button
            type="button"
            role="menuitem"
            onClick={signOut}
            className="flex w-full items-center gap-2 border-t border-ink-100 px-4 py-2.5 text-sm font-medium text-ink-600 hover:bg-ink-100 dark:border-ink-800 dark:text-ink-300 dark:hover:bg-ink-800"
          >
            <LogOut className="size-4 text-ink-400" aria-hidden />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
