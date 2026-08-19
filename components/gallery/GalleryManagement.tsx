"use client";

import { useState } from "react";
import GalleryUploadForm from "./GalleryUploadForm";
import GalleryList from "./GalleryList";

export default function GalleryManagement() {
  const [tab, setTab] = useState("gallery");
  const [editingItem, setEditingItem] = useState<any>(null);

  function finishEdit() {
  setEditingItem(null);
}

  return (
    <div className="p-8">
      <h1 className="text-4xl font-bold mb-8">
        Gallery Management
      </h1>

      {/* Tabs */}
      <div className="flex gap-4 mb-10">
        <button
          onClick={() => setTab("gallery")}
          className={`px-6 py-3 rounded-lg font-semibold transition ${
            tab === "gallery"
              ? "bg-blue-700 text-white"
              : "bg-gray-200 hover:bg-gray-300"
          }`}
        >
          Gallery
        </button>

        <button
          onClick={() => setTab("alumni")}
          className={`px-6 py-3 rounded-lg font-semibold transition ${
            tab === "alumni"
              ? "bg-blue-700 text-white"
              : "bg-gray-200 hover:bg-gray-300"
          }`}
        >
          Alumni
        </button>

        <button
          onClick={() => setTab("placement")}
          className={`px-6 py-3 rounded-lg font-semibold transition ${
            tab === "placement"
              ? "bg-blue-700 text-white"
              : "bg-gray-200 hover:bg-gray-300"
          }`}
        >
          Placement Partners
        </button>
      </div>

      {/* Gallery */}
      {tab === "gallery" && (
        <>
        <GalleryUploadForm
          editingItem={editingItem}
          onFinishEdit={finishEdit}
        />

        <GalleryList />
        </>
      )}

      {/* Alumni */}
      {tab === "alumni" && (
        <div className="bg-white rounded-xl shadow-lg p-8">
          <h2 className="text-2xl font-bold mb-4">
            Alumni Management
          </h2>
          <p className="text-gray-600">
            Alumni module will be developed here.
          </p>
        </div>
      )}

      {/* Placement */}
      {tab === "placement" && (
        <div className="bg-white rounded-xl shadow-lg p-8">
          <h2 className="text-2xl font-bold mb-4">
            Placement Partners
          </h2>
          <p className="text-gray-600">
            Placement Partner module will be developed here.
          </p>
        </div>
      )}
    </div>
  );
}