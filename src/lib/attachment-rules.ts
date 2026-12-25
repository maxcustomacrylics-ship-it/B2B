/**
 * Shared attachment rules for the browser uploader and the API routes.
 *
 * Files are uploaded directly from the browser to the private Supabase
 * Storage bucket (via a short-lived signed upload URL), so a 10 MB attachment
 * never passes through Vercel's ~4.5 MB serverless request body limit.
 * The extension whitelist plus private storage and signed download URLs are
 * the safety boundary; MIME is only used to block actively dangerous types.
 */

export const ALLOWED_DRAWING_EXTENSIONS = [
  ".pdf", ".jpg", ".jpeg", ".png", ".webp", ".avif",
  ".doc", ".docx", ".xls", ".xlsx", ".dxf", ".dwg", ".ai", ".eps",
  ".stp", ".step", ".igs", ".iges", ".stl", ".txt",
];

export const BLOCKED_ATTACHMENT_TYPES = [
  "text/html",
  "application/xhtml+xml",
  "application/javascript",
  "text/javascript",
  "application/x-msdownload",
  "application/x-msdos-program",
  "application/x-sh",
  "application/x-bat",
];

export const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024; // 10 MB per file
export const MAX_ATTACHMENT_COUNT = 5;

export type UploadedAttachment = {
  name: string;
  path: string;
  size: number;
  type: string;
};

/** Storage paths issued by /api/upload-url always live under inquiries/YYYY-MM-DD/. */
export function isValidAttachmentPath(value: string): boolean {
  return (
    /^inquiries\/\d{4}-\d{2}-\d{2}\/[A-Za-z0-9._-]+$/.test(value) &&
    !value.includes("..")
  );
}

export function isAllowedAttachment(name: string, size: number, type = ""): string | null {
  const ext = name.includes(".") ? `.${name.split(".").pop()?.toLowerCase()}` : "";
  if (!ALLOWED_DRAWING_EXTENSIONS.includes(ext)) {
    return `Unsupported file type (${ext || "unknown"}). Allowed: PDF, DWG, DXF, AI, EPS, STEP, IGES, STL, JPG, PNG, WEBP, AVIF, DOC, XLS, TXT.`;
  }
  if (size <= 0 || size > MAX_ATTACHMENT_SIZE) {
    return "File too large. Maximum size is 10 MB per file.";
  }
  if (BLOCKED_ATTACHMENT_TYPES.includes(type.toLowerCase())) {
    return "Unsupported file type.";
  }
  return null;
}
