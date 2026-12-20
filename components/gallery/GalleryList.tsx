"use client";

import { useEffect, useMemo, useState } from "react";
import {
  deleteGalleryItem,
  getGalleryItems,
  getGalleryCategoryLabel,
  normalizeGalleryCategory,
  type GalleryRecord,
} from "@/lib/gallery";

interface GalleryListProps {
  refreshKey: number;
  onEdit: (item: GalleryRecord) => void;
}

export default function GalleryList({ refreshKey, onEdit }: GalleryListProps) {
  const [items, setItems] = useState<GalleryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const data = await getGalleryItems();
        if (active) setItems(data);
      } catch (loadError) {
        console.error("Admin gallery loading failed:", loadError);
        if (active) setError("Unable to load gallery items. Please refresh and try again.");
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => { active = false; };
  }, [refreshKey]);

  const categories = useMemo(() => {
    const values = new Set(items.map((item) => normalizeGalleryCategory(item.category)).filter(Boolean));
    return Array.from(values).sort();
  }, [items]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return items.filter((item) => {
      const matchesCategory = category === "all" || normalizeGalleryCategory(item.category) === category;
      const matchesSearch = !query || [item.title, item.description, item.category]
        .some((value) => (value ?? "").toLocaleLowerCase().includes(query));
      return matchesCategory && matchesSearch;
    });
  }, [items, category, search]);

  async function handleDelete(item: GalleryRecord) {
    if (!window.confirm(`Delete "${item.title}" from the gallery? This cannot be undone.`)) return;

    setDeletingId(item.id);
    try {
      await deleteGalleryItem(item.id, item.media_url, item.media_type);
      setItems((current) => current.filter((entry) => entry.id !== item.id));
    } catch (deleteError) {
      console.error("Gallery delete failed:", deleteError);
      alert(deleteError instanceof Error ? deleteError.message : "Delete failed. Please try again.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-7">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-700">Media library</p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Uploaded Gallery Items</h2>
          <p className="mt-1 text-sm text-slate-500">{items.length} {items.length === 1 ? "item" : "items"} in your gallery</p>
        </div>
        <div className="grid w-full gap-3 sm:w-auto sm:grid-cols-2">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search title or description"
            className="min-w-0 rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
          />
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
          >
            <option value="all">All categories</option>
            {categories.map((value) => (
              <option key={value} value={value}>{getGalleryCategoryLabel(value)}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-slate-500">Loading gallery items…</div>
      ) : error ? (
        <div role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 px-4 py-16 text-center">
          <p className="font-semibold text-slate-700">No gallery items found</p>
          <p className="mt-1 text-sm text-slate-500">Try another category or search term, or upload new media.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {filteredItems.map((item) => (
            <article key={item.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
              <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                {item.media_type === "video" ? (
                  <video src={item.media_url} controls preload="metadata" className="h-full w-full object-contain" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.media_url} alt={item.title || "Institute gallery photo"} loading="lazy" className="h-full w-full object-contain" />
                )}
                <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-slate-700 shadow">
                  {item.media_type === "video" ? "Video" : "Image"}
                </span>
                {item.featured && <span className="absolute right-3 top-3 rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-slate-900 shadow">★ Featured</span>}
              </div>

              <div className="p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">{getGalleryCategoryLabel(item.category)}</span>
                </div>
                <h3 className="line-clamp-1 text-lg font-bold text-slate-900">{item.title}</h3>
                {item.description && <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">{item.description}</p>}
                <div className="mt-4 flex gap-2 border-t border-slate-100 pt-4">
                  <button type="button" onClick={() => onEdit(item)} className="flex-1 rounded-lg bg-amber-500 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-600">Edit</button>
                  <button type="button" onClick={() => handleDelete(item)} disabled={deletingId === item.id} className="flex-1 rounded-lg bg-red-600 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60">
                    {deletingId === item.id ? "Deleting…" : "Delete"}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
