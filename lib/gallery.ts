import { supabase } from "./supabase";

export interface GalleryItem {
  id?: string;
  title: string;
  description: string;
  category: string;
  media_type: "image" | "video";
  media_url: string;
  featured: boolean;
}

// ==============================
// Upload Image / Video
// ==============================

export async function uploadGalleryFile(
  file: File,
  mediaType: "image" | "video"
) {
  const bucket =
    mediaType === "image"
      ? "gallery-images"
      : "gallery-videos";

  const fileName = `${Date.now()}-${file.name}`;

  const { error } = await supabase.storage
    .from(bucket)
    .upload(fileName, file);

  if (error) throw error;

  const { data } = supabase.storage
    .from(bucket)
    .getPublicUrl(fileName);

  return data.publicUrl;
}

// ==============================
// Add Gallery Item
// ==============================

export async function addGalleryItem(
  item: GalleryItem
) {
  const { error } = await supabase
    .from("gallery")
    .insert([item]);

  if (error) throw error;
}

// ==============================
// Get Gallery Items
// ==============================

export async function getGalleryItems() {
  const { data, error } = await supabase
    .from("gallery")
    .select("*")
    .order("created_at", {
      ascending: false,
    });

  if (error) throw error;

  return data;
}

// ==============================
// Delete Gallery Item + Storage
// ==============================

export async function deleteGalleryItem(
  id: string,
  mediaUrl: string,
  mediaType: "image" | "video"
) {
  const bucket =
    mediaType === "image"
      ? "gallery-images"
      : "gallery-videos";

  const fileName = decodeURIComponent(
    mediaUrl.substring(mediaUrl.lastIndexOf("/") + 1)
  );

  console.log("Bucket:", bucket);
  console.log("File Name:", fileName);

  const { data, error: storageError } =
    await supabase.storage
      .from(bucket)
      .remove([fileName]);

  console.log("Storage delete data:", data);
  console.log("Storage delete error:", storageError);

  if (storageError) {
    throw storageError;
  }

  const { error } = await supabase
    .from("gallery")
    .delete()
    .eq("id", id);

  if (error) throw error;
}
// ==============================
// Update Featured Status
// ==============================

export async function updateFeatured(
  id: string,
  featured: boolean
) {
  const { error } = await supabase
    .from("gallery")
    .update({
      featured,
    })
    .eq("id", id);

  if (error) throw error;
}
// ==============================
// Delete Storage File Only
// ==============================

export async function deleteStorageFile(
  mediaUrl: string,
  mediaType: "image" | "video"
) {
  const bucket =
    mediaType === "image"
      ? "gallery-images"
      : "gallery-videos";

  const fileName = decodeURIComponent(
    mediaUrl.substring(mediaUrl.lastIndexOf("/") + 1)
  );

  const { error } = await supabase.storage
    .from(bucket)
    .remove([fileName]);

  if (error) throw error;
}

// ==============================
// Update Gallery Item
// ==============================

export async function updateGalleryItem(
  id: string,
  item: GalleryItem
) {
  const { error } = await supabase
    .from("gallery")
    .update(item)
    .eq("id", id);

  if (error) throw error;
}

