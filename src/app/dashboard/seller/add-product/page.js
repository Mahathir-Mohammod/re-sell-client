"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchCategories } from "@/lib/api/products";
import { ProductForm } from "@/components/forms/ProductForm";
import { RequireAuth } from "@/components/auth/RequireAuth";

export default function AddProductPage() {
  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: fetchCategories,
  });

  return (
    <RequireAuth roles={["seller", "admin"]}>
      <div className="max-w-2xl">
        <header className="mb-6">
          <p className="studio-label text-[var(--studio-muted)]">New listings are reviewed before they appear in search.</p>
          <h1 className="studio-h1 mt-2">Add a product</h1>
        </header>
        <ProductForm categories={categories} />
      </div>
    </RequireAuth>
  );
}