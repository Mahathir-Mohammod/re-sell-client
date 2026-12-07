"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  BarChart3,
  ClipboardList,
  DollarSign,
  Flag,
  Heart,
  PackagePlus,
  ShieldAlert,
  ShoppingBag,
  Store,
  Truck,
  Users,
} from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { becomeSeller } from "@/lib/api/products";
import { fetchMyOrders, fetchMyPayments } from "@/lib/api/orders";
import { fetchWishlist } from "@/lib/api/wishlist";
import { fetchSellerStats } from "@/lib/api/seller";
import { fetchAdminStats } from "@/lib/api/admin";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { StatCard } from "@/components/dashboard/StatCard";
import { STATUS_TONE } from "@/lib/orderStatus";
import { formatDate, formatPrice } from "@/lib/utils";

const intro = {
  buyer: "Your orders and payments at a glance.",
  seller: "Your listings, orders and earnings at a glance.",
  admin: "Everything happening on the marketplace, at a glance.",
};

// Reference .community-card: hairline card with a lime icon tile.
const tile = "grid size-10 shrink-0 place-items-center rounded-full bg-brand-200 text-ink-900";
const cardTitle = "studio-h2";

function ActionCard({ href, icon: Icon, title, copy }) {
  return (
    <Link href={href} className="studio-card group flex items-start gap-3 p-4 transition-colors hover:border-ink-900">
      <span className={tile}>
        <Icon className="size-4" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="studio-display block font-bold group-hover:underline group-hover:underline-offset-4">{title}</span>
        <span className="mt-0.5 block text-sm text-ink-500">{copy}</span>
      </span>
    </Link>
  );
}

export default function DashboardOverview() {
  const { user, role } = useAuth();
  const queryClient = useQueryClient();

  const isBuyer = role === "buyer";
  const isSeller = role === "seller";
  const isAdmin = role === "admin";

  const buyerOrders = useQuery({
    // one request feeds both the Orders count and the recent-purchases list
    queryKey: ["my-orders", "summary"],
    queryFn: () => fetchMyOrders({ limit: 5 }),
    enabled: isBuyer,
  });
  const buyerPayments = useQuery({
    queryKey: ["my-payments", "summary"],
    queryFn: () => fetchMyPayments({ limit: 1 }),
    enabled: isBuyer,
  });
  const buyerWishlist = useQuery({
    // distinct key: the saved-ids cache (limit 50) and this count must not clash
    queryKey: ["wishlist", "summary"],
    queryFn: () => fetchWishlist({ limit: 1 }),
    enabled: isBuyer,
  });
  const sellerStats = useQuery({
    queryKey: ["seller-stats"],
    queryFn: fetchSellerStats,
    enabled: isSeller,
  });
  const adminStats = useQuery({
    queryKey: ["admin-stats"],
    queryFn: fetchAdminStats,
    enabled: isAdmin,
  });

  const recentOrders = buyerOrders.data?.items ?? [];

  const upgrade = useMutation({
    mutationFn: becomeSeller,
    onSuccess: () => {
      toast.success("You are a seller now — add your first listing");
      // the role lives in the session record; refetch so the sidebar updates
      queryClient.invalidateQueries();
      window.location.reload();
    },
    onError: (error) => toast.error(error.response?.data?.message ?? "Could not upgrade"),
  });

  return (
    <div className="space-y-7">
      <div>
        <p className="studio-label text-[var(--studio-muted)]">Overview</p>
        <h1 className="studio-h1 mt-2">
          Hi {user?.name?.split(" ")[0]}
          <span className="text-[#4e5640] dark:text-brand-300">.</span>
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-500">{intro[role] ?? intro.buyer}</p>
      </div>

      {isBuyer && (
        <div className="grid gap-3 sm:grid-cols-3">
          <StatCard
            label="Orders"
            value={buyerOrders.data?.meta.total ?? 0}
            hint="all time"
            icon={ShoppingBag}
            loading={buyerOrders.isLoading}
          />
          <StatCard
            label="Wishlist"
            value={buyerWishlist.data?.meta.total ?? 0}
            hint="saved items"
            icon={Heart}
            tone="neutral"
            loading={buyerWishlist.isLoading}
          />
          <StatCard
            label="Payments"
            value={buyerPayments.data?.meta.total ?? 0}
            hint="completed checkouts"
            icon={DollarSign}
            tone="neutral"
            loading={buyerPayments.isLoading}
          />
        </div>
      )}

      {isBuyer && (
        <section className="studio-card p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className={cardTitle}>Recent purchases</h2>
            <Link href="/dashboard/orders" className="studio-link text-sm">
              All orders
            </Link>
          </div>

          {buyerOrders.isLoading ? (
            <div className="mt-3 space-y-2">
              {Array.from({ length: 2 }, (_, i) => (
                <div key={i} className="h-12 animate-pulse rounded-xl bg-ink-100 dark:bg-ink-800" />
              ))}
            </div>
          ) : recentOrders.length === 0 ? (
            <p className="mt-3 text-sm text-ink-500">
              No purchases yet.{" "}
              <Link href="/products" className="studio-link">
                Browse products
              </Link>
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-[var(--studio-line)]">
              {recentOrders.map((order) => (
                <li key={order._id} className="flex flex-wrap items-center gap-3 py-3">
                  <Link href={`/dashboard/orders/${order._id}`} className="min-w-0 flex-1 font-semibold hover:underline hover:underline-offset-4">
                    <span className="line-clamp-1">
                      {order.items?.map((i) => i.title).join(", ") || "Order"}
                    </span>
                    <span className="mt-0.5 block text-xs font-normal text-ink-500">{formatDate(order.createdAt)}</span>
                  </Link>
                  <Badge tone={STATUS_TONE[order.orderStatus] ?? "neutral"}>{order.orderStatus}</Badge>
                  <span className="studio-display w-20 text-right font-bold tabular-nums">{formatPrice(order.total)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {isSeller && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Revenue"
              value={formatPrice(sellerStats.data?.revenue ?? 0)}
              icon={DollarSign}
              loading={sellerStats.isLoading}
            />
            <StatCard
              label="Units sold"
              value={sellerStats.data?.unitsSold ?? 0}
              icon={ShoppingBag}
              tone="neutral"
              loading={sellerStats.isLoading}
            />
            <StatCard
              label="Live listings"
              value={sellerStats.data?.liveListings ?? 0}
              hint={`${sellerStats.data?.totalProducts ?? 0} total`}
              icon={PackagePlus}
              tone="neutral"
              loading={sellerStats.isLoading}
            />
            <StatCard
              label="In review"
              value={sellerStats.data?.pendingReview ?? 0}
              hint="waiting on an admin"
              icon={ShieldAlert}
              tone="amber"
              loading={sellerStats.isLoading}
            />
          </div>

          {sellerStats.data?.pendingOrders > 0 && (
            <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">
              {sellerStats.data.pendingOrders} order(s) need your action.{" "}
              <Link href="/dashboard/seller/manage-orders" className="font-bold underline underline-offset-4">
                Review now
              </Link>
            </p>
          )}
        </>
      )}

      {isAdmin && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
          <StatCard
            label="Users"
            value={adminStats.data?.users.total ?? 0}
            hint={`${adminStats.data?.users.byRole.seller ?? 0} sellers`}
            icon={Users}
            loading={adminStats.isLoading}
          />
          <StatCard
            label="Listings"
            value={adminStats.data?.products.total ?? 0}
            icon={ShoppingBag}
            tone="neutral"
            loading={adminStats.isLoading}
          />
          <StatCard
            label="Orders"
            value={adminStats.data?.orders.total ?? 0}
            hint="all time"
            icon={ClipboardList}
            tone="neutral"
            loading={adminStats.isLoading}
          />
          <StatCard
            label="Awaiting review"
            value={adminStats.data?.products.byModeration.pending ?? 0}
            hint="moderation queue"
            icon={ShieldAlert}
            tone="amber"
            loading={adminStats.isLoading}
          />
          <StatCard
            label="Open reports"
            value={adminStats.data?.reports.open ?? 0}
            hint="flagged listings"
            icon={Flag}
            tone="red"
            loading={adminStats.isLoading}
          />
          <StatCard
            label="Net revenue"
            value={formatPrice(adminStats.data?.revenue.net ?? 0)}
            icon={DollarSign}
            loading={adminStats.isLoading}
          />
        </div>
      )}

      {isBuyer && (
        <section className="studio-card-olive p-6">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-200 text-ink-900">
              <Store className="size-5" aria-hidden />
            </span>
            <div>
              <h2 className={cardTitle}>Start selling.</h2>
              <p className="mt-1 text-sm text-[#4e5640] dark:text-ink-200">
                Turn your account into a seller account and list your first item.
              </p>
            </div>
          </div>
          <Button className="mt-4" loading={upgrade.isPending} onClick={() => upgrade.mutate()}>
            Become a seller
          </Button>
        </section>
      )}

      {(isSeller || isAdmin) && (
        <section className="studio-card-olive p-6">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-200 text-ink-900">
              <PackagePlus className="size-5" aria-hidden />
            </span>
            <div>
              <h2 className={cardTitle}>Sell an item.</h2>
              <p className="mt-1 text-sm text-[#4e5640] dark:text-ink-200">Listings go live after a quick review.</p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <ButtonLink href="/dashboard/seller/add-product">Add product</ButtonLink>
            <ButtonLink href="/dashboard/seller/my-products" variant="secondary">
              My listings
            </ButtonLink>
          </div>
        </section>
      )}

      {isSeller && (
        <section className="grid gap-3 sm:grid-cols-2">
          <ActionCard
            href="/dashboard/seller/manage-orders"
            icon={Truck}
            title="Manage orders"
            copy="Accept, ship and deliver by hand."
          />
          <ActionCard
            href="/dashboard/seller/analytics"
            icon={BarChart3}
            title="Sales analytics"
            copy="Revenue, units and best performers."
          />
        </section>
      )}

      {isAdmin && (
        <section className="grid gap-3 sm:grid-cols-2">
          <ActionCard
            href="/dashboard/admin/products"
            icon={ShieldAlert}
            title="Moderation queue"
            copy="Approve or reject new seller listings."
          />
          <ActionCard
            href="/dashboard/orders"
            icon={ShoppingBag}
            title="Your own purchases"
            copy="Admins can buy and sell too."
          />
        </section>
      )}

      <section className="studio-card p-6">
        <h2 className={cardTitle}>Buying</h2>
        <p className="mt-1 text-sm text-ink-500">Orders and payments are listed under your dashboard.</p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <ButtonLink href="/dashboard/orders" variant="secondary" size="sm">
            My orders
          </ButtonLink>
          <ButtonLink href="/dashboard/payments" variant="secondary" size="sm">
            Payment history
          </ButtonLink>
          <Link href="/products" className="studio-link text-sm">
            Browse products →
          </Link>
        </div>
      </section>

      {isBuyer && (
        <p className="text-xs text-ink-400">
          Seller tools unlock as soon as you upgrade. <Badge tone="neutral">you can do this once</Badge>
        </p>
      )}
    </div>
  );
}
