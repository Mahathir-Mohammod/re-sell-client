"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { createProduct, fetchResalePriceGuide, updateProduct, uploadImage } from "@/lib/api/products";
import { CONDITIONS } from "@/lib/constants";
import { Button } from "@/components/ui/Button";
import { ResalePricePanel } from "@/components/products/ResalePricePanel";

const schema = z.object({
  title: z.string().trim().min(3, "At least 3 characters").max(120),
  description: z.string().trim().min(10, "At least 10 characters").max(2000),
  category: z.string().min(2, "Pick a category"),
  condition: z.enum(CONDITIONS),
  price: z.coerce.number().positive("Must be greater than 0"),
  stock: z.coerce.number().int().min(0).max(999),
  location: z.string().trim().min(2, "Where is it?").max(80),
});

const field =
  "studio-input";

// The API answers validation failures with { message: "Validation failed", errors: [{ field, message }] }.
// Reading only `message` turned every bad field into an unexplained "Validation failed".
function describeApiError(err, fallback) {
  const data = err?.response?.data;
  const fields = Array.isArray(data?.errors) ? data.errors : [];
  if (fields.length) {
    return fields
      .map((entry) => (entry.field ? `${entry.field}: ${entry.message}` : entry.message))
      .filter(Boolean)
      .join(" · ");
  }
  return data?.message ?? err?.message ?? fallback;
}

export function ProductForm({ categories = [], product, onDone }) {
  const router = useRouter();
  const isEdit = Boolean(product?._id);
  const [images, setImages] = useState(product?.images ?? []);
  const [uploading, setUploading] = useState(false);
  const [imageError, setImageError] = useState("");
  // The tuple the seller explicitly asked about; null until they press the button.
  const [requested, setRequested] = useState(null);

  const defaults = useMemo(
    () => ({
      title: product?.title ?? "",
      description: product?.description ?? "",
      category: product?.category ?? "",
      condition: product?.condition ?? "Used",
      price: product?.price ?? "",
      stock: product?.stock ?? 1,
      location: product?.location ?? "",
    }),
    [product]
  );

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: defaults });

  // Only the fields the guide depends on; the price input itself is never written.
  const watched = useWatch({ control, name: ["title", "category", "condition", "price"] });
  const [title, category, condition, watchedPrice] = watched ?? [];
  const excludeId = product?._id ?? null;
  const canCheck = Boolean(title && title.trim().length >= 3 && category && condition);

  const guideQuery = useQuery({
    queryKey: ["resale-price", requested?.title, requested?.category, requested?.condition, requested?.excludeId ?? ""],
    queryFn: ({ signal }) => fetchResalePriceGuide(requested, { signal }),
    enabled: Boolean(requested),
    staleTime: 60_000,
    retry: false,
  });

  // A result is only shown while the form still matches what was asked for; editing a
  // field hides it without clearing the input or firing another request.
  const matchesRequest =
    Boolean(requested) &&
    requested.title === title &&
    requested.category === category &&
    requested.condition === condition &&
    requested.excludeId === excludeId;

  const checkPrices = () => {
    if (!canCheck) return;
    const current = { title: title.trim(), category, condition, excludeId };
    // Same tuple again re-runs the read; nothing is auto-filled or auto-submitted.
    if (matchesRequest) guideQuery.refetch();
    else setRequested(current);
  };

  const onFiles = async (files) => {
    setImageError("");
    const room = 6 - images.length;
    if (room <= 0) {
      setImageError("Up to 6 images");
      return;
    }

    setUploading(true);
    try {
      for (const file of [...files].slice(0, room)) {
        if (!file.type.startsWith("image/")) throw new Error("Only image files are allowed");
        if (file.size > 5 * 1024 * 1024) throw new Error("Images must be under 5 MB");

        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error("Could not read that file"));
          reader.readAsDataURL(file);
        });

        const url = await uploadImage(dataUrl, file.name.replace(/\.[^.]+$/, ""));
        setImages((prev) => [...prev, url]);
      }
    } catch (err) {
      const message = describeApiError(err, err.message);
      setImageError(message);
      toast.error(message);
    } finally {
      setUploading(false);
    }
  };

  const addImageUrl = (value) => {
    if (!value) return;
    try {
      new URL(value);
    } catch {
      setImageError("That does not look like a URL");
      return;
    }
    setImages((prev) => [...prev, value].slice(0, 6));
  };

  const submit = async (values) => {
    if (images.length === 0) {
      setImageError("Add at least one image");
      return;
    }

    try {
      const payload = { ...values, images };
      const saved = isEdit
        ? await updateProduct(product._id, payload)
        : await createProduct(payload);
      toast.success(isEdit ? "Listing updated" : "Listing submitted for review");
      if (onDone) onDone(saved);
      else router.push("/dashboard/seller/my-products");
    } catch (err) {
      // Keep the server's own payload visible in DevTools; it never contains secrets.
      console.error("[listing] save failed", err.response?.status, err.response?.data);
      toast.error(describeApiError(err, "Could not save the listing"));
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-5">
      <div className="space-y-1.5">
        <label htmlFor="title" className="studio-label mb-1.5 block text-[var(--studio-muted)]">Title</label>
        <input id="title" className={field} {...register("title")} />
        {errors.title && <p className="text-xs text-red-600">{errors.title.message}</p>}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="description" className="studio-label mb-1.5 block text-[var(--studio-muted)]">Description</label>
        <textarea id="description" rows={5} className={field} {...register("description")} />
        {errors.description && <p className="text-xs text-red-600">{errors.description.message}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="category" className="studio-label mb-1.5 block text-[var(--studio-muted)]">Category</label>
          <select id="category" className={field} {...register("category")}>
            <option value="">Select…</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
          </select>
          {errors.category && <p className="text-xs text-red-600">{errors.category.message}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="condition" className="studio-label mb-1.5 block text-[var(--studio-muted)]">Condition</label>
          <select id="condition" className={field} {...register("condition")}>
            {CONDITIONS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="price" className="studio-label mb-1.5 block text-[var(--studio-muted)]">Price (USD)</label>
          <input id="price" type="number" step="0.01" min="0" className={field} {...register("price")} />
          {errors.price && <p className="text-xs text-red-600">{errors.price.message}</p>}
          <div className="pt-1">
            <button
              type="button"
              onClick={checkPrices}
              disabled={!canCheck || guideQuery.isFetching}
              className="rounded-xl border border-ink-200 px-3 py-2 text-xs font-semibold hover:bg-ink-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-ink-700 dark:hover:bg-ink-800"
            >
              {guideQuery.isFetching ? "Checking…" : "Check similar prices"}
            </button>
            {!canCheck && (
              <p className="mt-1 text-xs text-ink-400">Add a title, category and condition to check prices.</p>
            )}
          </div>
          {matchesRequest && (
            <div className="pt-2">
              <ResalePricePanel
                guide={guideQuery.data}
                price={watchedPrice}
                mode="seller"
                busy={guideQuery.isFetching}
                failed={guideQuery.isError}
              />
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="stock" className="studio-label mb-1.5 block text-[var(--studio-muted)]">Stock</label>
          <input id="stock" type="number" min="0" className={field} {...register("stock")} />
          {errors.stock && <p className="text-xs text-red-600">{errors.stock.message}</p>}
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="location" className="studio-label mb-1.5 block text-[var(--studio-muted)]">Location</label>
        <input id="location" className={field} {...register("location")} />
        {errors.location && <p className="text-xs text-red-600">{errors.location.message}</p>}
      </div>

      <fieldset className="space-y-2">
        <legend className="studio-label mb-1.5 block text-[var(--studio-muted)]">Images ({images.length}/6)</legend>

        <div className="flex flex-wrap gap-3">
          {images.map((src) => (
            <div key={src} className="relative size-24 overflow-hidden rounded-xl border border-ink-200 dark:border-ink-700">
              {/* eslint-disable-next-line @next/next/no-img-element -- user-provided hosts, preview only */}
              <img src={src} alt="" className="size-full object-cover" />
              <button
                type="button"
                onClick={() => setImages((prev) => prev.filter((i) => i !== src))}
                aria-label="Remove image"
                className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-black/60 text-white"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            </div>
          ))}

          {images.length < 6 && (
            <label className="grid size-24 cursor-pointer place-items-center rounded-xl border border-dashed border-ink-300 text-ink-500 hover:border-ink-900 hover:text-ink-900 dark:border-ink-500">
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                disabled={uploading}
                onChange={(e) => onFiles(e.target.files)}
              />
              {uploading ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <ImagePlus className="size-5" aria-hidden />}
              <span className="sr-only">Upload images</span>
            </label>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <input
            type="url"
            placeholder="…or paste an image URL"
            aria-label="Image URL"
            className={`${field} max-w-xs`}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              addImageUrl(e.currentTarget.value.trim());
              e.currentTarget.value = "";
            }}
          />
          <span className="text-xs text-ink-400">Press Enter to add</span>
        </div>

        {imageError && <p className="text-xs text-red-600">{imageError}</p>}
      </fieldset>

      <div className="flex gap-3">
        <Button type="submit" loading={isSubmitting}>
          {isEdit ? "Save changes" : "Submit listing"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>
    </form>
  );
}