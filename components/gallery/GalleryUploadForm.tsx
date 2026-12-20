"use client";

import { useEffect, useState } from "react";
import {
  addGalleryItem,
  deleteStorageFile,
  GALLERY_CATEGORIES,
  updateGalleryItem,
  uploadGalleryFile,
  type GalleryMediaType,
  type GalleryRecord,
} from "@/lib/gallery";

interface GalleryUploadFormProps {
  editingItem: GalleryRecord | null;
  onFinishEdit: () => void;
  onSaved: () => void;
  onCancelEdit: () => void;
}

export default function GalleryUploadForm({
  editingItem,
  onFinishEdit,
  onSaved,
  onCancelEdit,
}: GalleryUploadFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("events");
  const [mediaType, setMediaType] = useState<GalleryMediaType>("image");
  const [featured, setFeatured] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (editingItem) {
      setTitle(editingItem.title ?? "");
      setDescription(editingItem.description ?? "");
      setCategory(editingItem.category?.trim() || "events");
      setMediaType(editingItem.media_type);
      setFeatured(Boolean(editingItem.featured));
    } else {
      resetForm();
    }
    setFile(null);
    // The item ID intentionally controls when the form is populated.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingItem?.id]);

  function resetForm() {
    setTitle("");
    setDescription("");
    setCategory("events");
    setMediaType("image");
    setFeatured(false);
    setFile(null);
  }

  async function handleSubmit() {
    if (!title.trim()) {
      alert("Please enter a title.");
      return;
    }
    if (!editingItem && !file) {
      alert("Please choose an image or video.");
      return;
    }
    if (editingItem && mediaType !== editingItem.media_type && !file) {
      alert("Please select a replacement file when changing the media type.");
      return;
    }
    if (file && mediaType === "image" && !file.type.startsWith("image/")) {
      alert("Please select a valid image file.");
      return;
    }
    if (file && mediaType === "video" && !file.type.startsWith("video/")) {
      alert("Please select a valid video file.");
      return;
    }

    setLoading(true);
    let newlyUploadedUrl = "";

    try {
      let mediaUrl = editingItem?.media_url ?? "";

      if (file) {
        newlyUploadedUrl = await uploadGalleryFile(file, mediaType);
        mediaUrl = newlyUploadedUrl;
      }

      const galleryData = {
        title: title.trim(),
        description: description.trim(),
        category,
        media_type: mediaType,
        media_url: mediaUrl,
        featured,
      };

      if (editingItem) {
        await updateGalleryItem(editingItem.id, galleryData);

        // Remove the previous object only after the database update succeeds.
        if (file) {
          try {
            await deleteStorageFile(editingItem.media_url, editingItem.media_type);
          } catch (cleanupError) {
            console.warn("Updated item, but old media cleanup failed:", cleanupError);
          }
        }

        alert("Gallery item updated successfully.");
        onFinishEdit();
      } else {
        await addGalleryItem(galleryData);
        alert("Gallery item uploaded successfully.");
        resetForm();
      }

      onSaved();
    } catch (error) {
      console.error("Gallery save failed:", error);

      // If saving the database row failed after upload, remove the unused new object.
      if (newlyUploadedUrl) {
        try {
          await deleteStorageFile(newlyUploadedUrl, mediaType);
        } catch (cleanupError) {
          console.warn("Could not clean up the newly uploaded file:", cleanupError);
        }
      }

      alert(error instanceof Error ? error.message : "Gallery save failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-7">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-700">
            {editingItem ? "Update existing media" : "Add new media"}
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">
            {editingItem ? "Edit Gallery Item" : "Upload Gallery Item"}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Supported content: institute photos and videos.
          </p>
        </div>
        {editingItem && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel editing
          </button>
        )}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <label className="block text-sm font-semibold text-slate-700">
          Title
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={150}
            placeholder="Enter gallery title"
            className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 font-normal outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
          />
        </label>

        <label className="block text-sm font-semibold text-slate-700">
          Category
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-4 py-3 font-normal outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
          >
            {GALLERY_CATEGORIES.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-semibold text-slate-700 md:col-span-2">
          Description
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="Add a short description (optional)"
            className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 font-normal outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
          />
        </label>

        <label className="block text-sm font-semibold text-slate-700">
          Media type
          <select
            value={mediaType}
            onChange={(event) => setMediaType(event.target.value as GalleryMediaType)}
            className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-4 py-3 font-normal outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
          >
            <option value="image">Image</option>
            <option value="video">Video</option>
          </select>
        </label>

        <label className="block text-sm font-semibold text-slate-700">
          {editingItem ? "Replace media (optional)" : "Choose media file"}
          <input
            type="file"
            accept={mediaType === "image" ? "image/*" : "video/*"}
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            className="mt-2 block w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm font-normal file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:font-semibold file:text-blue-800 hover:file:bg-blue-100"
          />
          {file && <span className="mt-2 block text-xs font-medium text-emerald-700">Selected: {file.name}</span>}
          {editingItem && !file && <span className="mt-2 block text-xs text-slate-500">Current media will be kept if no replacement is selected.</span>}
        </label>

        <label className="flex items-center gap-3 text-sm font-semibold text-slate-700 md:col-span-2">
          <input
            type="checkbox"
            checked={featured}
            onChange={(event) => setFeatured(event.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
          />
          Mark as featured gallery item
        </label>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading}
          className="rounded-lg bg-blue-800 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Please wait…" : editingItem ? "Save Changes" : "Upload to Gallery"}
        </button>
        {editingItem && (
          <button
            type="button"
            onClick={onCancelEdit}
            disabled={loading}
            className="rounded-lg border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            Cancel
          </button>
        )}
      </div>
    </section>
  );
}
