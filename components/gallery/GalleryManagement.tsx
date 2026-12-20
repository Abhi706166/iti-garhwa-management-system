"use client";

import { useState } from "react";
import GalleryUploadForm from "./GalleryUploadForm";
import GalleryList from "./GalleryList";
import type { GalleryRecord } from "@/lib/gallery";

export default function GalleryManagement() {
  const [tab, setTab] = useState<"gallery" | "alumni" | "placement">("gallery");
  const [editingItem, setEditingItem] = useState<GalleryRecord | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  function finishEdit() {
    setEditingItem(null);
  }

  function refreshGallery() {
    setRefreshKey((current) => current + 1);
  }

  function startEditing(item: GalleryRecord) {
    setEditingItem(item);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-700">
            Government ITI Garhwa
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">
            Gallery Management
          </h1>
          <p className="mt-2 text-slate-600">
            Upload, organize and manage institute photos and videos.
          </p>
        </div>

        <div className="mb-8 flex flex-wrap gap-3 border-b border-slate-200 pb-4">
          {([
            ["gallery", "Gallery"],
            ["alumni", "Alumni"],
            ["placement", "Placement Partners"],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setTab(value)}
              className={`rounded-lg px-5 py-3 text-sm font-semibold transition ${
                tab === value
                  ? "bg-blue-800 text-white shadow"
                  : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-blue-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "gallery" && (
          <div className="space-y-8">
            <GalleryUploadForm
              editingItem={editingItem}
              onFinishEdit={finishEdit}
              onSaved={refreshGallery}
              onCancelEdit={() => setEditingItem(null)}
            />
            <GalleryList refreshKey={refreshKey} onEdit={startEditing} />
          </div>
        )}

        {tab === "alumni" && (
          <section className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
            <h2 className="text-2xl font-bold text-slate-900">Alumni Management</h2>
            <p className="mt-2 text-slate-600">Alumni module will be developed here.</p>
          </section>
        )}

        {tab === "placement" && (
          <section className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
            <h2 className="text-2xl font-bold text-slate-900">Placement Partners</h2>
            <p className="mt-2 text-slate-600">Placement Partner module will be developed here.</p>
          </section>
        )}
      </div>
    </div>
  );
}
