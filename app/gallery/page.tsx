
"use client";

import { useEffect, useMemo, useState } from "react";
import { getGalleryItems } from "@/lib/gallery";

type GalleryItem = {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  featured: boolean;
  media_type: "image" | "video";
  media_url: string;
};

export default function GalleryPage() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("All");
  const [selectedImage, setSelectedImage] =
    useState<GalleryItem | null>(null);

  useEffect(() => {
    async function loadGallery() {
      try {
        const data = await getGalleryItems();
        setItems((data ?? []) as GalleryItem[]);
      } catch (err) {
        console.error("Gallery loading error:", err);
        setError("Unable to load gallery. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    loadGallery();
  }, []);

  const categories = useMemo(
    () => [
      "All",
      ...Array.from(
        new Set(
          items
            .map((item) => item.category?.trim())
            .filter((value): value is string => Boolean(value))
        )
      ),
    ],
    [items]
  );

  const filteredItems = useMemo(() => {
    const matching =
      category === "All"
        ? items
        : items.filter((item) => item.category === category);

    return [...matching].sort(
      (a, b) => Number(b.featured) - Number(a.featured)
    );
  }, [items, category]);

  return (
    <main className="min-h-screen bg-slate-50">
      <section className="bg-gradient-to-r from-blue-950 via-blue-900 to-indigo-900 px-6 py-16 text-center text-white">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-blue-200">
          Government ITI Garhwa
        </p>

        <h1 className="text-4xl font-bold md:text-5xl">
          Our Gallery
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-blue-100">
          Explore institute activities, workshops, practical
          training, events, and memorable moments.
        </p>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="mb-8 flex flex-wrap justify-center gap-3">
          {categories.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setCategory(name)}
              className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
                category === name
                  ? "bg-blue-900 text-white shadow-md"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-blue-50"
              }`}
            >
              {name}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="py-16 text-center text-slate-600">
            Loading gallery...
          </p>
        ) : error ? (
          <p role="alert" className="py-16 text-center text-red-600">
            {error}
          </p>
        ) : filteredItems.length === 0 ? (
          <p className="py-16 text-center text-slate-600">
            No gallery items available in this category.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => (
              <article
                key={item.id}
                className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-slate-200">
                  {item.media_type === "video" ? (
                    <video
                      src={item.media_url}
                      controls
                      preload="metadata"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSelectedImage(item)}
                      aria-label={`View ${item.title}`}
                      className="h-full w-full cursor-zoom-in"
                    >
                      {/* Standard img supports Supabase public URLs without Next.js image configuration. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.media_url}
                        alt={item.title || "Institute gallery photo"}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 hover:scale-105"
                      />
                    </button>
                  )}

                  {item.featured && (
                    <span className="absolute left-3 top-3 rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-slate-900 shadow">
                      ★ Featured
                    </span>
                  )}
                </div>

                <div className="p-5">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-blue-700">
                    {item.category || "Institute Gallery"}
                  </p>

                  <h2 className="text-lg font-bold text-slate-900">
                    {item.title}
                  </h2>

                  {item.description && (
                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      {item.description}
                    </p>
                  )}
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
            className="absolute right-5 top-5 rounded-full bg-white px-4 py-2 text-xl font-bold text-black"
          >
            ×
          </button>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={selectedImage.media_url}
            alt={selectedImage.title}
            onClick={(event) => event.stopPropagation()}
            className="max-h-[85vh] max-w-full rounded-lg object-contain"
          />
        </div>
      )}
    </main>
  );
}
