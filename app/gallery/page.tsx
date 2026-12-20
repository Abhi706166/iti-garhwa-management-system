"use client";

import { useEffect, useMemo, useState } from "react";
import {
  getGalleryItems,
  getGalleryCategoryLabel,
  normalizeGalleryCategory,
  type GalleryRecord,
} from "@/lib/gallery";

export default function GalleryPage() {
  const [items, setItems] = useState<GalleryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("all");
  const [selectedImage, setSelectedImage] = useState<GalleryRecord | null>(null);

  useEffect(() => {
    let active = true;

    async function loadGallery() {
      try {
        const data = await getGalleryItems();
        if (active) setItems(data);
      } catch (loadError) {
        console.error("Gallery loading error:", loadError);
        if (active) setError("Unable to load gallery. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadGallery();
    return () => { active = false; };
  }, []);

  const categories = useMemo(() => {
    const values = new Set(items.map((item) => normalizeGalleryCategory(item.category)).filter(Boolean));
    return Array.from(values).sort();
  }, [items]);

  const filteredItems = useMemo(() => {
    const matching = category === "all"
      ? items
      : items.filter((item) => normalizeGalleryCategory(item.category) === category);

    return [...matching].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  }, [items, category]);

  return (
    <main className="min-h-screen bg-slate-50">
      <section className="bg-gradient-to-r from-blue-950 via-blue-900 to-indigo-900 px-6 py-16 text-center text-white sm:py-20">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-blue-200">Government ITI Garhwa</p>
        <h1 className="text-4xl font-bold md:text-5xl">Our Gallery</h1>
        <p className="mx-auto mt-4 max-w-2xl leading-7 text-blue-100">
          Explore institute activities, workshops, practical training, events, and memorable moments.
        </p>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-14">
        {!loading && !error && categories.length > 0 && (
          <div className="mb-8 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setCategory("all")}
              aria-pressed={category === "all"}
              className={`rounded-full px-5 py-2.5 text-sm font-semibold transition ${category === "all" ? "bg-blue-900 text-white shadow-md" : "border border-slate-200 bg-white text-slate-700 hover:bg-blue-50"}`}
            >All</button>
            {categories.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setCategory(value)}
                aria-pressed={category === value}
                className={`rounded-full px-5 py-2.5 text-sm font-semibold transition ${category === value ? "bg-blue-900 text-white shadow-md" : "border border-slate-200 bg-white text-slate-700 hover:bg-blue-50"}`}
              >
                {getGalleryCategoryLabel(value)}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <p className="py-16 text-center text-slate-600">Loading gallery…</p>
        ) : error ? (
          <p role="alert" className="py-16 text-center text-red-600">{error}</p>
        ) : filteredItems.length === 0 ? (
          <p className="py-16 text-center text-slate-600">No gallery items available in this category.</p>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => (
              <article key={item.id} className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
                <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                  {item.media_type === "video" ? (
                    <video src={item.media_url} controls preload="metadata" className="h-full w-full object-contain" />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSelectedImage(item)}
                      aria-label={`View ${item.title}`}
                      className="h-full w-full cursor-zoom-in"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.media_url} alt={item.title || "Institute gallery photo"} loading="lazy" className="h-full w-full object-contain transition duration-300" />
                    </button>
                  )}
                  {item.featured && <span className="absolute left-3 top-3 rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-slate-900 shadow">★ Featured</span>}
                </div>

                <div className="p-5">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-blue-700">{getGalleryCategoryLabel(item.category)}</p>
                  <h2 className="text-lg font-bold text-slate-900">{item.title}</h2>
                  {item.description && <p className="mt-2 text-sm leading-6 text-slate-600">{item.description}</p>}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {selectedImage && (
        <div
          role="presentation"
          onClick={() => setSelectedImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
        >
          <button
            type="button"
            onClick={() => setSelectedImage(null)}
            aria-label="Close image preview"
            className="absolute right-5 top-5 rounded-full bg-white px-4 py-2 text-2xl font-bold leading-none text-black shadow"
          >×</button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={selectedImage.media_url}
            alt={selectedImage.title}
            onClick={(event) => event.stopPropagation()}
            className="max-h-[88vh] max-w-full rounded-lg object-contain"
          />
        </div>
      )}
    </main>
  );
}
