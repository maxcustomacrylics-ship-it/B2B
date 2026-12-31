"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { showToast } from "@/components/admin/Toast";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import { Package, Plus, Pencil, Trash2, Star, ChevronUp, ChevronDown, Search } from "lucide-react";
import type { Product } from "@/lib/types";

const catLabel: Record<string, string> = {
  "custom-acrylic": "Custom Acrylic Products",
  "acrylic-displays": "Acrylic Displays",
  "acrylic-boxes": "Acrylic Boxes",
  "acrylic-signage": "Acrylic Signage",
  "acrylic-home-office": "Trays & Shelves",
  "acrylic-protective": "Protective Products",
  "acrylic-furniture": "Acrylic Furniture",
  "acrylic-trophies": "Acrylic Trophies",
  "acrylic-accessories": "Acrylic Accessories",
  "acrylic-keychains": "Custom Acrylic Keychain",
};

// images[0] may be a plain string (legacy) or a { src } object (structured).
function productThumb(product: Product): string {
  const first = product.images?.[0];
  if (!first) return "";
  return typeof first === "string" ? first : (first as { src?: string })?.src ?? "";
}

export default function AdminProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [orderMap, setOrderMap] = useState<Record<string, number>>({});

  const fetchProducts = useCallback(async () => {
    try {
      const [prodRes, setRes] = await Promise.all([
        fetch("/api/admin/products"),
        fetch("/api/admin/settings"),
      ]);
      const data = await prodRes.json();
      const settings = await setRes.json();
      setProducts(Array.isArray(data) ? data : []);
      // Load order map from settings
      try {
        const order: string[] = JSON.parse(settings.productOrder || "[]");
        const map: Record<string, number> = {};
        order.forEach((slug, i) => { map[slug] = i + 1; });
        setOrderMap(map);
      } catch {}
    } catch {
      showToast("Failed to load products", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const getSorted = useCallback(() => {
    return [...products].sort((a, b) => (orderMap[a.slug] || 0) - (orderMap[b.slug] || 0));
  }, [products, orderMap]);

  const visibleProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return getSorted().filter((p) => {
      if (categoryFilter !== "all" && p.category !== categoryFilter) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.slug.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [getSorted, categoryFilter, searchQuery]);

  async function saveOrder(sorted: Product[]) {
    const map: Record<string, number> = {};
    sorted.forEach((p, i) => { map[p.slug] = i + 1; });
    setOrderMap(map);
    // Save order to settings
    await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productOrder: JSON.stringify(sorted.map((p) => p.slug)) }),
    });
  }

  async function moveUp(slug: string) {
    const sorted = getSorted();
    const idx = sorted.findIndex((p) => p.slug === slug);
    if (idx <= 0) return;
    [sorted[idx - 1], sorted[idx]] = [sorted[idx], sorted[idx - 1]];
    await saveOrder(sorted);
  }

  async function moveDown(slug: string) {
    const sorted = getSorted();
    const idx = sorted.findIndex((p) => p.slug === slug);
    if (idx < 0 || idx >= sorted.length - 1) return;
    [sorted[idx], sorted[idx + 1]] = [sorted[idx + 1], sorted[idx]];
    await saveOrder(sorted);
  }

  async function handleDelete(slug: string) {
    try {
      const res = await fetch(`/api/admin/products/${slug}`, { method: "DELETE" });
      if (res.ok) {
        showToast("Product deleted");
        setProducts((prev) => prev.filter((p) => p.slug !== slug));
      } else {
        showToast("Failed to delete product", "error");
      }
    } catch {
      showToast("Failed to delete product", "error");
    } finally {
      setDeleteTarget(null);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Products</h1>
          <p className="mt-1 text-sm text-gray-500">
            {products.length} products · showing {visibleProducts.length}
          </p>
        </div>
        <button
          onClick={() => router.push("/admin/products/new")}
          className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </button>
      </div>

      {products.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <Package className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-3 text-sm font-semibold text-gray-900">No products</h3>
          <p className="mt-1 text-sm text-gray-500">Get started by creating your first product.</p>
        </div>
      ) : (
        <>
          {/* ── Filters ── */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name or slug…"
                className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm text-gray-900 placeholder-gray-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            >
              <option value="all">All Categories</option>
              {Object.entries(catLabel).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>

          {/* ── Card grid ── */}
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {visibleProducts.map((product) => {
              const thumb = productThumb(product);
              return (
                <div
                  key={product.slug}
                  className="group overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm hover:shadow-md transition-shadow"
                >
                  {/* Thumbnail */}
                  <div className="relative aspect-square bg-gray-100">
                    {thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={thumb}
                        alt={product.name}
                        loading="lazy"
                        className="h-full w-full object-cover"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-gray-300">
                        <Package className="h-10 w-10" />
                      </div>
                    )}
                    {product.featured && (
                      <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-amber-400/90 px-2 py-0.5 text-[11px] font-semibold text-white">
                        <Star className="h-3 w-3 fill-current" /> Featured
                      </span>
                    )}
                    <div className="absolute bottom-0 inset-x-0 flex items-center justify-between bg-gradient-to-t from-black/60 to-transparent px-2 pb-1.5 pt-6">
                      <div className="flex flex-col">
                        <button
                          onClick={() => moveUp(product.slug)}
                          className="rounded p-0.5 text-white/80 hover:bg-white/20 hover:text-white"
                          aria-label="Move up"
                        >
                          <ChevronUp className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => moveDown(product.slug)}
                          className="rounded p-0.5 text-white/80 hover:bg-white/20 hover:text-white"
                          aria-label="Move down"
                        >
                          <ChevronDown className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-3">
                    <span className="block text-[11px] font-medium uppercase tracking-wider text-primary-600">
                      {catLabel[product.category] || product.category}
                    </span>
                    <h3
                      className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-gray-900"
                      title={product.name}
                    >
                      {product.name}
                    </h3>
                    <div className="mt-2 flex items-center justify-between border-t border-gray-100 pt-2">
                      <button
                        onClick={() => router.push(`/admin/products/${product.slug}`)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100 transition-colors"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        onClick={() => setDeleteTarget(product.slug)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {visibleProducts.length === 0 && (
            <div className="mt-8 rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center">
              <Package className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-3 text-sm font-semibold text-gray-900">No matching products</h3>
              <p className="mt-1 text-sm text-gray-500">Try adjusting your search or category filter.</p>
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Product"
        message="Are you sure you want to delete this product? This action cannot be undone."
        onConfirm={() => deleteTarget && handleDelete(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
