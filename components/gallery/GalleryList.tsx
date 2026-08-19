"use client";

import { useEffect, useState } from "react";
import {
  getGalleryItems,
  deleteGalleryItem,
  updateGalleryItem,
  uploadGalleryFile,
  deleteStorageFile,
} from "@/lib/gallery";

export default function GalleryList() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Editing
  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [saving, setSaving] =
    useState(false);

  const [editTitle, setEditTitle] =
    useState("");

  const [editDescription, setEditDescription] =
    useState("");

  const [editCategory, setEditCategory] =
    useState("");

  const [editFeatured, setEditFeatured] =
    useState(false);

  const [editMediaType, setEditMediaType] =
    useState<"image" | "video">("image");

  const [editFile, setEditFile] =
    useState<File | null>(null);

  useEffect(() => {
    loadGallery();
  }, []);

  async function loadGallery() {
    try {
      const data = await getGalleryItems();
      setItems(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function startEditing(item: any) {
    setEditingId(item.id);

    setEditTitle(item.title || "");
    setEditDescription(item.description || "");
    setEditCategory(item.category || "");
    setEditFeatured(Boolean(item.featured));

    // Remember whether this is an image or video
    setEditMediaType(
      item.media_type === "video"
        ? "video"
        : "image"
    );

    // No replacement file selected initially
    setEditFile(null);
  }

  function cancelEditing() {
    setEditingId(null);

    setEditTitle("");
    setEditDescription("");
    setEditCategory("");

    setEditFeatured(false);

    setEditMediaType("image");

    setEditFile(null);
  }

async function handleUpdate(item: any) {
  try {
    setSaving(true);

    // Keep the existing media unless a new file is selected
    let mediaUrl = item.media_url;

    // Remember old media so we can remove it AFTER
    // the new media has been successfully uploaded
    const oldMediaUrl = item.media_url;
    const oldMediaType = item.media_type;

    // ---------------------------------------
    // 1. Upload replacement file, if selected
    // ---------------------------------------
    if (editFile) {
      mediaUrl = await uploadGalleryFile(
        editFile,
        editMediaType
      );
    }

    // ---------------------------------------
    // 2. Update database
    // ---------------------------------------
    await updateGalleryItem(item.id, {
      title: editTitle,
      description: editDescription,
      category: editCategory,
      featured: editFeatured,
      media_url: mediaUrl,
      media_type: editMediaType,
    });

    // ---------------------------------------
    // 3. Delete old file AFTER successful
    //    database update
    // ---------------------------------------
    if (editFile) {
      try {
        await deleteStorageFile(
          oldMediaUrl,
          oldMediaType
        );
      } catch (storageError) {
        console.error(
          "Old media deletion failed:",
          storageError
        );
      }
    }

    // ---------------------------------------
    // 4. Reload gallery
    // ---------------------------------------
    await loadGallery();

    // ---------------------------------------
    // 5. Exit edit mode
    // ---------------------------------------
    setEditingId(null);
    setEditFile(null);

    alert("Gallery updated successfully.");

  } catch (error: any) {
    console.error(
      "Gallery update failed:",
      error
    );

    alert(
      error?.message ||
      "Gallery update failed."
    );

  } finally {
    setSaving(false);
  }
}


async function handleDelete(
  id: string,
  mediaUrl: string,
  mediaType: "image" | "video"
) {
  const ok = confirm(
    "Are you sure you want to delete this gallery item?"
  );

  if (!ok) return;

  try {
    await deleteGalleryItem(id, mediaUrl, mediaType);
    await loadGallery();
    alert("Gallery item deleted successfully.");
  } catch (err) {
    console.error(err);
    alert("Delete failed.");
  }
}
  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-8 mt-8">
        Loading gallery...
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-8 mt-8">
      <h2 className="text-5xl font-bold text-red-600"
      >
        GALLERY UPLOADED LIST
      </h2>

      {items.length === 0 ? (
        <div className="text-gray-500">
          No gallery items uploaded.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {items.map((item) => (
            <div
              key={item.id}
              className="border rounded-xl overflow-hidden shadow"
            >
              {item.media_type === "image" ? (
                <img
                  src={item.media_url}
                  alt={item.title}
                  className="w-full h-52 object-cover"
                />
              ) : (
                <video
                  controls
                  className="w-full h-52"
                >
                  <source src={item.media_url} />
                </video>
              )}

              <div className="p-4">
                {editingId === item.id ? (
                  <>
                    <input
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="border rounded-lg p-2 w-full mb-3"
                      placeholder="Title"
                    />

                    <textarea
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      className="border rounded-lg p-2 w-full mb-3"
                      rows={3}
                      placeholder="Description"
                    />
                  </>
                ) : (
                  <>
                    <h3 className="font-bold text-lg">
                      {item.title}
                    </h3>

                    <p className="text-gray-600 text-sm mt-2">
                      {item.description}
                    </p>
                  </>
                )}

                <div className="mt-3"
                >
                  {editingId === item.id ? (
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="border rounded-lg p-2 w-full mt-3"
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
                  ) : (
                  <div className="mt-3">
                    <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs">
                      {item.category}
                    </span>
                  </div>
                  )}
                </div>


                
                {editingId === item.id ? (
                   <label className="flex items-center gap-2 mt-3">

                    <div className="mt-4">
                      <label className="block text-sm font-semibold mb-2">
                        Replace Image / Video
                      </label>

                      <input
                        type="file"
                        accept={
                          editMediaType === "image"
                            ? "image/*"
                            : "video/*"
                        }
                        onChange={(e) => {
                          const selectedFile =
                            e.target.files?.[0] || null;

                          setEditFile(selectedFile);
                        }}
                        className="block w-full border border-gray-300 rounded-lg p-2 bg-white"
                      />

                      {editFile && (
                        <p className="mt-2 text-sm text-green-600 font-medium">
                          New file selected: {editFile.name}
                        </p>
                      )}
                    </div>

                    <input
                      type="checkbox"
                      checked={editFeatured}
                      onChange={(e) =>
                        setEditFeatured(e.target.checked)
                      }
                    />
                      Featured
                    </label>
                  ) : (
                    item.featured && (
                      <div className="mt-3 text-yellow-600 font-semibold">
                        ⭐ Featured
                      </div>
                    )
                  )}
                    <div className="mt-5 flex flex-wrap gap-2">
                     {editingId === item.id ? (
                      <>
                        <button
                          onClick={() => handleUpdate(item)}
                          className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
                        >
                          {saving ? "Saving..." : "Save"}
                        </button>

                        <button
                          type="button"
                          onClick={cancelEditing}
                          style={{
                            background: "#6b7280",
                            color: "#ffffff",
                            padding: "10px 18px",
                            borderRadius: "8px",
                            fontWeight: 600,
                            border: "none",
                            cursor: "pointer",
                            minWidth: "110px",
                          }}
                        >
                          Cancel
                        </button>

                        <button
                          onClick={() =>
                            handleDelete(
                              item.id,
                              item.media_url,
                              item.media_type
                            )
                          }
                          className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600"
                        >
                          Delete
                        </button>
                      </>
                      ) : (
                      <>
                        <button
                          onClick={() => startEditing(item)}
                          className="bg-yellow-500 text-white px-4 py-2 rounded-lg hover:bg-yellow-600"
                        >
                          Edit
                        </button>

                        <button
                          onClick={() =>
                            handleDelete(
                              item.id,
                              item.media_url,
                              item.media_type
                            )
                          }
                          className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600"
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}