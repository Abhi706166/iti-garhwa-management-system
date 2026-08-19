"use client";

import { useEffect, useState } from "react";
import {
  uploadGalleryFile,
  addGalleryItem,
  updateGalleryItem,
  deleteStorageFile,
} from "@/lib/gallery";
interface GalleryUploadFormProps {
  editingItem?: any;
  onFinishEdit?: () => void;
}

export default function GalleryUploadForm({
  editingItem,
  onFinishEdit,
}: GalleryUploadFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("events");
  const [mediaType, setMediaType] = useState<"image" | "video">("image");
  const [featured, setFeatured] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!editingItem) return;

    setTitle(editingItem.title);
    setDescription(editingItem.description);
    setCategory(editingItem.category);
    setMediaType(editingItem.media_type);
    setFeatured(editingItem.featured);

    setFile(null);
  }, [editingItem]); 

async function handleUpload() {
  if (!editingItem && !file) {
    alert("Please choose a file.");
    return;
  }

  try {
    setLoading(true);

    let mediaUrl = editingItem?.media_url || "";

    // Upload new file only if user selected one
    if (file) {
      // Delete old storage file (only while editing)
      if (editingItem) {
        await deleteStorageFile(
          editingItem.media_url,
          editingItem.media_type
        );
      }

      mediaUrl = await uploadGalleryFile(
        file,
        mediaType
      );
    }

    const galleryData = {
      title,
      description,
      category,
      media_type: mediaType,
      media_url: mediaUrl,
      featured,
    };

    if (editingItem) {
      await updateGalleryItem(
        editingItem.id,
        galleryData
      );

      alert("Gallery updated successfully.");

      onFinishEdit?.();
    } else {
      await addGalleryItem(galleryData);

      alert("Gallery uploaded successfully.");
    }

    // Reset form
    setTitle("");
    setDescription("");
    setCategory("events");
    setMediaType("image");
    setFeatured(false);
    setFile(null);

  } catch (err: any) {
    console.error("FULL ERROR:", err);

    alert(
      err?.message ||
      JSON.stringify(err) ||
      "Upload failed."
    );
  } finally {
    setLoading(false);
  }
}

  return (
    <div className="bg-white rounded-xl shadow-lg p-8">
      <h2 className="text-3xl font-bold mb-6 text-red-600">
        {editingItem
          ? `EDITING: ${editingItem.title}`
          : "UPLOAD GALLERY ITEM"}
      </h2>

      <div className="grid gap-5">

        <input
          className="border rounded-lg p-3"
          placeholder="Title"
          value={title}
          onChange={(e)=>setTitle(e.target.value)}
        />

        <textarea
          className="border rounded-lg p-3"
          rows={4}
          placeholder="Description"
          value={description}
          onChange={(e)=>setDescription(e.target.value)}
        />

        <select
          className="border rounded-lg p-3"
          value={category}
          onChange={(e)=>setCategory(e.target.value)}
        >
          <option value="events">Events</option>
          <option value="activities">Activities</option>
          <option value="workshops">Workshops</option>
          <option value="practical">Practical Classes</option>
          <option value="industrial-visits">Industrial Visits</option>
          <option value="sports">Sports</option>
          <option value="placement-drives">Placement Drives</option>
          <option value="cultural">Cultural Programs</option>
        </select>

        <select
          className="border rounded-lg p-3"
          value={mediaType}
          onChange={(e)=>
            setMediaType(e.target.value as "image" | "video")
          }
        >
          <option value="image">Image</option>
          <option value="video">Video</option>
        </select>

        <input
          type="file"
          accept={mediaType === "image" ? "image/*" : "video/*"}
          onChange={(e)=>{
            if(e.target.files)
              setFile(e.target.files[0]);
          }}
        />

        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={featured}
            onChange={(e)=>setFeatured(e.target.checked)}
          />
          Featured Item
        </label>

        <button
          onClick={handleUpload}
          disabled={loading}
          className="bg-blue-700 text-white py-3 rounded-lg hover:bg-blue-800 disabled:bg-gray-400"
        >
          {loading
            ? editingItem
              ? "Updating..."
              : "Uploading..."
            : editingItem
              ? "Update Gallery"
              : "Upload"
          }
        </button>

      </div>
    </div>
  );
}