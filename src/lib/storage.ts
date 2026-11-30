import "server-only";
import { getSupabaseAdmin, getSupabase } from "@/lib/supabase";

/**
 * Supabase Storage helpers.
 *
 * Two problems this fixes:
 *
 * 1. The `images` bucket did not exist on the project, so every admin image
 *    upload silently fell back to a local `/uploads/...` URL. On Vercel the
 *    filesystem is read-only, so the URL was empty and the image was lost.
 * 2. Vercel's filesystem is read-only in production, so anything written to
 *    `public/uploads/...` disappears on the next cold start. Drawings that
 *    visitors attach to an enquiry are business-critical — they were being
 *    dropped on the floor.
 *
 * Buckets are created on demand with the service-role key, which bypasses
 * RLS. Object-level policies still apply to anon clients, so uploads always
 * go through the admin client.
 */

/** Make sure a bucket exists, creating it if necessary. */
export async function ensureBucket(
  name: string,
  isPublic: boolean,
): Promise<boolean> {
  const sb = getSupabaseAdmin();
  if (!sb) return false;

  try {
    const { error } = await sb.storage.createBucket(name, {
      public: isPublic,
      fileSizeLimit: 25 * 1024 * 1024,
    });
    // "already exists" is a success for our purposes.
    if (!error) return true;
    const msg = (error.message || "").toLowerCase();
    if (msg.includes("already exists") || msg.includes("bucket_already_exists")) {
      return true;
    }
    console.error(`[storage] could not create bucket "${name}":`, error.message);
    return false;
  } catch (e) {
    console.error(`[storage] could not create bucket "${name}":`, e);
    return false;
  }
}

/**
 * Upload a file to a private bucket and return its storage path.
 * Returns null when the upload could not be performed.
 */
export async function uploadPrivateFile(
  bucket: string,
  path: string,
  body: Buffer,
  contentType: string,
): Promise<string | null> {
  const sb = getSupabaseAdmin();
  if (!sb) return null;

  await ensureBucket(bucket, false);

  try {
    const { error } = await sb.storage.from(bucket).upload(path, body, {
      contentType,
      upsert: true,
    });
    if (error) {
      console.error(`[storage] upload to "${bucket}/${path}" failed:`, error.message);
      return null;
    }
    return path;
  } catch (e) {
    console.error(`[storage] upload to "${bucket}/${path}" failed:`, e);
    return null;
  }
}

/**
 * Create a time-limited signed URL for a private object.
 * Returns null when the object cannot be signed (e.g. storage not configured).
 */
export async function createSignedUrl(
  bucket: string,
  path: string,
  expiresInSeconds = 60 * 60 * 24 * 7,
): Promise<string | null> {
  const sb = getSupabaseAdmin() || getSupabase();
  if (!sb || !path) return null;

  try {
    const { data, error } = await sb.storage.from(bucket).createSignedUrl(path, expiresInSeconds);
    if (error || !data?.signedUrl) {
      console.error(`[storage] could not sign "${bucket}/${path}":`, error?.message);
      return null;
    }
    return data.signedUrl;
  } catch (e) {
    console.error(`[storage] could not sign "${bucket}/${path}":`, e);
    return null;
  }
}
