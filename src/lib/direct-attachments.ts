import "server-only";
import { isValidAttachmentPath } from "@/lib/attachment-rules";
import { createSignedUrl, ENQUIRY_BUCKET } from "@/lib/storage";

export type DirectAttachments = {
  /** Validated path of the primary attachment in the private bucket. */
  drawingPath: string;
  /** Original file name of the primary attachment. */
  drawingName: string;
  /** Message with signed download links for any additional attachments. */
  message: string;
};

/**
 * Reads the storage paths submitted by DrawingUploader (browser-direct upload)
 * and prepares them for saveEnquiry / notifyEnquiry.
 *
 * The database currently stores one primary `drawing_path` per enquiry, so
 * additional files are surfaced as signed download links appended to the
 * message. This keeps them visible in both the admin inbox and the email
 * notification without a schema migration.
 */
export async function parseDirectAttachments(
  formData: FormData,
  baseMessage: string,
): Promise<DirectAttachments> {
  const rawPath = formData.get("drawingPath")?.toString() || "";
  const drawingPath = isValidAttachmentPath(rawPath) ? rawPath : "";
  const rawName = formData.get("drawingName")?.toString() || "";
  const drawingName = drawingPath ? rawName.slice(0, 255) || "drawing" : "";

  let extra: { name: string; path: string }[] = [];
  const extraRaw = formData.get("extraAttachments")?.toString() || "";
  if (extraRaw) {
    try {
      const parsed = JSON.parse(extraRaw);
      if (Array.isArray(parsed)) {
        extra = parsed
          .slice(0, 4)
          .filter(
            (item): item is { name: string; path: string } =>
              Boolean(item) &&
              typeof item.name === "string" &&
              typeof item.path === "string" &&
              isValidAttachmentPath(item.path),
          )
          .map((item) => ({ name: item.name.slice(0, 255), path: item.path }));
      }
    } catch {
      // Ignore malformed extra attachments; the primary one is still saved.
    }
  }

  if (extra.length === 0) {
    return { drawingPath, drawingName, message: baseMessage };
  }

  const links = await Promise.all(
    extra.map(async (item) => {
      const url = await createSignedUrl(ENQUIRY_BUCKET, item.path);
      return url ? `- ${item.name}: ${url}` : `- ${item.name} (stored in enquiry inbox)`;
    }),
  );
  const suffix = `\n\nAdditional attachments:\n${links.join("\n")}`;
  const trimmedBase = baseMessage.slice(0, Math.max(0, 5000 - suffix.length));
  return { drawingPath, drawingName, message: `${trimmedBase}${suffix}` };
}
