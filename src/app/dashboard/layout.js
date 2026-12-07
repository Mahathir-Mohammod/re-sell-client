"use client";

import { RequireAuth } from "@/components/auth/RequireAuth";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { useAuth } from "@/providers/AuthProvider";

const roleLabel = { buyer: "Buyer", seller: "Seller", admin: "Admin" };

export default function DashboardLayout({ children }) {
  const { user, role } = useAuth();

  return (
    <RequireAuth>
      <div className="studio-wrap py-8 sm:py-10">
        <div className="grid gap-6 lg:grid-cols-[220px_1fr] lg:gap-10">
          {/* min-w-0: grid items default to min-content, which let the nowrap nav links
              force the whole dashboard wider than a 375px viewport. */}
          <aside className="min-w-0 space-y-5">
            <div className="flex items-center gap-3">
              <span className="studio-display grid size-11 shrink-0 place-items-center rounded-full bg-brand-200 text-lg font-bold text-[#1b1d19]">
                {user?.name?.slice(0, 1).toUpperCase() ?? "?"}
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold">{user?.name}</p>
                <p className="studio-label mt-0.5 text-[var(--studio-muted)]">{roleLabel[role] ?? "Buyer"}</p>
              </div>
            </div>

            <DashboardSidebar role={role} />
          </aside>

          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </RequireAuth>
  );
}
