import "server-only";
import { getSupabaseAdmin, getSupabase } from "@/lib/supabase";

/**
 * Supabase Storage helpers.
 *
 * Three problems these fix:
 *
 * 1. The admin image upload used the *anon* client against a bucket that did
 *    not exist on the project, so every upload failed and fell back to a local
 *    `/uploads/...` URL. On Vercel the filesystem is read-only, so the URL was
 *    empty and the image was lost.
 * 2. Vercel's filesystem is read-only in production, so anything written to
 *    `public/uploads/...` disappears on the next cold start. Drawings that
 *    visitors attach to an enquiry are business-critical — they were being
 *    dropped on the floor.
 * 3. `storage.objects` RLS means anon clients cannot write. Uploads go
 *    through the service-role client, which bypasses RLS.
 *
 * Bucket policy — deliberately conservative:
 *
 * - `enquiries` is **private**. It holds customer drawings and contact
 *   details; reads go through `createSignedUrl`.
 * - `site-images` is **public**. Admin-uploaded blog/product imagery is
 *   rendered on public marketing pages, so it must be anonymously readable.
 *
 * We never change the visibility of a bucket that already exists. If a bucket
 * exists with the wrong visibility we report the conflict instead of flipping
 * it, because a bucket we did not create may hold content whose exposure was
 * a deliberate decision. Both bucket names above are owned by this codebase
 * and are created public/private from scratch on first use.
 */

/** Private bucket for enquiry drawings and customer-submitted files. */
export const ENQUIRY_BUCKET = "enquiries";

/** Public bucket for admin-uploaded site imagery. */
export const SITE_IMAGE_BUCKET = "site-images";

export type BucketState = {
  /** The bucket exists and is usable. */
  ok: boolean;
  /** The bucket was created by this call. */
  created: boolean;
  /** The bucket's current visibility. `null` when it does not exist. */
  isPublic: boolean | null;
  /** Why the bucket is not usable, when `ok` is false. */
  error?: string;
};

/**
 * Make sure a bucket exists, creating it if necessary.
 *
 * Never modifies the visibility of an existing bucket.
 */
export async function ensureBucket(
  name: string,
  isPublic: boolean,
): Promise<BucketState> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return {
      ok: false,
      created: false,
      isPublic: null,
      error:
        "Supabase service-role client unavailable (SUPABASE_SERVICE_ROLE_KEY missing or not a JWT).",
    };
  }

  try {
    const { error } = await sb.storage.createBucket(name, {
      public: isPublic,
      fileSizeLimit: 25 * 1024 * 1024,
    });

    if (!error) {
      return { ok: true, created: true, isPublic };
    }

    const msg = (error.message || "").toLowerCase();
    const exists = msg.includes("already exists") || msg.includes("bucket_already_exists");
    if (!exists) {
      console.error(`[storage] could not create bucket "${name}":`, error.message);
      return {
        ok: false,
        created: false,
        isPublic: null,
        error: `Could not create bucket "${name}": ${error.message}`,
      };
    }

    // The bucket already exists. Read its actual visibility — we do not
    // change it, we only report whether it works for our purpose.
    const { data: bucket, error: getError } = await sb.storage.getBucket(name);
    if (getError || !bucket) {
      console.error(`[storage] could not read bucket "${name}":`, getError?.message);
      return {
        ok: false,
        created: false,
        isPublic: null,
        error: `Bucket "${name}" exists but could not be read: ${getError?.message ?? "unknown"}`,
      };
    }

    if (bucket.public !== isPublic) {
      return {
        ok: false,
        created: false,
        isPublic: bucket.public,
        error: `Bucket "${name}" already exists with ${bucket.public ? "public" : "private"} visibility, but ${isPublic ? "public" : "private"} is required. Change it in the Supabase dashboard if this is intended.`,
      };
    }

    return { ok: true, created: false, isPublic: bucket.public };
  } catch (e) {
    console.error(`[storage] could not create bucket "${name}":`, e);
    return {
      ok: false,
      created: false,
      isPublic: null,
      error: `Could not create bucket "${name}": ${e instanceof Error ? e.message : String(e)}`,
    };
  }
}

/**
 * Upload a file to a public bucket and return its public URL.
 *
 * Used for images rendered on the site (product photos, blog imagery). The
 * bucket must be public for `getPublicUrl` to resolve without a signature.
 *
 * Returns null when the upload could not be performed.
 */
export async function uploadPublicFile(
  bucket: string,
  path: string,
  body: Buffer,
  contentType: string,
): Promise<string | null> {
  const sb = getSupabaseAdmin();
  if (!sb) return null;

  const state = await ensureBucket(bucket, true);
  if (!state.ok) {
    console.error(`[storage] bucket "${bucket}" unusable:`, state.error);
    return null;
  }

  try {
    const { error } = await sb.storage.from(bucket).upload(path, body, {
      contentType,
      upsert: true,
    });
    if (error) {
      console.error(`[storage] upload to "${bucket}/${path}" failed:`, error.message);
      return null;
    }
    const { data } = sb.storage.from(bucket).getPublicUrl(path);
    return data?.publicUrl ?? null;
  } catch (e) {
    console.error(`[storage] upload to "${bucket}/${path}" failed:`, e);
    return null;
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

  const state = await ensureBucket(bucket, false);
  if (!state.ok) {
    console.error(`[storage] bucket "${bucket}" unusable:`, state.error);
    return null;
  }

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
