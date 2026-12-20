import { supabase } from "./supabase";

export type GalleryMediaType = "image" | "video";

export interface GalleryItem {
  id?: string;
  title: string;
  description: string;
  category: string;
  media_type: GalleryMediaType;
  media_url: string;
  featured: boolean;
  created_at?: string;
}

export type GalleryRecord = GalleryItem & { id: string };

export const GALLERY_CATEGORIES = [
  { value: "events", label: "Events" },
  { value: "activities", label: "Activities" },
  { value: "workshops", label: "Workshops" },
  { value: "practical", label: "Practical Classes" },
  { value: "industrial-visits", label: "Industrial Visits" },
  { value: "sports", label: "Sports" },
  { value: "placement-drives", label: "Placement Drives" },
  { value: "cultural", label: "Cultural Programs" },
] as const;

export function normalizeGalleryCategory(category: string | null | undefined) {
  return (category ?? "").trim().toLocaleLowerCase();
}

export function getGalleryCategoryLabel(category: string | null | undefined) {
  const normalized = normalizeGalleryCategory(category);
  return (
    GALLERY_CATEGORIES.find((item) => item.value === normalized)?.label ||
    (category ?? "Institute Gallery").trim() ||
    "Institute Gallery"
  );
}

function getBucket(mediaType: GalleryMediaType) {
  return mediaType === "image" ? "gallery-images" : "gallery-videos";
}

function getStorageObjectPath(mediaUrl: string, mediaType: GalleryMediaType) {
  try {
    const url = new URL(mediaUrl);
    const marker = `/object/public/${getBucket(mediaType)}/`;
    const markerIndex = url.pathname.indexOf(marker);

    if (markerIndex === -1) {
      throw new Error("The media URL does not match the expected public storage URL.");
    }

    return decodeURIComponent(url.pathname.slice(markerIndex + marker.length));
  } catch (error) {
    if (error instanceof Error) throw error;
    throw new Error("Unable to read the gallery storage path.");
  }
}

// Upload an image/video to the existing Supabase storage buckets.
export async function uploadGalleryFile(
  file: File,
  mediaType: GalleryMediaType
): Promise<string> {
  const bucket = getBucket(mediaType);
  const safeOriginalName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}-${safeOriginalName}`;

  const { error } = await supabase.storage.from(bucket).upload(fileName, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type || undefined,
  });

  if (error) throw error;

  const { data } = supabase.storage.from(bucket).getPublicUrl(fileName);
  if (!data.publicUrl) throw new Error("Supabase did not return a public media URL.");
  return data.publicUrl;
}

export async function addGalleryItem(item: Omit<GalleryItem, "id" | "created_at">) {
  const { error } = await supabase.from("gallery").insert([item]);
  if (error) throw error;
}

export async function getGalleryItems(): Promise<GalleryRecord[]> {
  const { data, error } = await supabase
    .from("gallery")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as GalleryRecord[];
}

// Delete the database row first so the public gallery never points to a file
// that has already been removed. A storage cleanup failure leaves only an
// unused object, which is safer than a broken gallery record.
export async function deleteGalleryItem(
  id: string,
  mediaUrl: string,
  mediaType: GalleryMediaType
) {
  const { error: rowError } = await supabase.from("gallery").delete().eq("id", id);
  if (rowError) throw rowError;

  try {
    await deleteStorageFile(mediaUrl, mediaType);
  } catch (storageError) {
    console.warn("Gallery row was deleted, but its storage file could not be removed:", storageError);
  }
}

export async function updateFeatured(id: string, featured: boolean) {
  const { error } = await supabase.from("gallery").update({ featured }).eq("id", id);
  if (error) throw error;
}

export async function deleteStorageFile(
  mediaUrl: string,
  mediaType: GalleryMediaType
) {
  const filePath = getStorageObjectPath(mediaUrl, mediaType);
  const { error } = await supabase.storage.from(getBucket(mediaType)).remove([filePath]);
  if (error) throw error;
}

export async function updateGalleryItem(
  id: string,
  item: Partial<Omit<GalleryItem, "id" | "created_at">>
) {
  const { error } = await supabase.from("gallery").update(item).eq("id", id);
  if (error) throw error;
}
