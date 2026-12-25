"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  ALLOWED_DRAWING_EXTENSIONS,
  MAX_ATTACHMENT_COUNT,
  isAllowedAttachment,
  type UploadedAttachment,
} from "@/lib/attachment-rules";

export { ALLOWED_DRAWING_EXTENSIONS };
export type { UploadedAttachment };

const IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".avif"];
const ENQUIRY_BUCKET = "enquiries";

type Props = {
  value: UploadedAttachment[];
  onChange: (files: UploadedAttachment[]) => void;
  label?: string;
  hint?: string;
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function isImageFile(file: { name: string; type?: string }): boolean {
  if (file.type?.startsWith("image/")) return true;
  const lower = file.name.toLowerCase();
  return IMAGE_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

function getBrowserSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  return createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

/**
 * Uploads files directly from the browser to the private Supabase Storage
 * bucket using a signed upload URL issued by /api/upload-url. This bypasses
 * Vercel's ~4.5 MB serverless request body limit, so files up to 10 MB (the
 * size advertised on the form) really do upload, and multiple files (e.g. a
 * photo plus a DWG drawing) can be attached at once.
 */
export default function DrawingUploader({
  value,
  onChange,
  label = "📐 Upload Your Drawing / Design File",
  hint = "Attach your drawing, sketch or reference image for a faster quotation",
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const valueRef = useRef<UploadedAttachment[]>(value);
  valueRef.current = value;
  const previewsRef = useRef<Record<string, string>>({});
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState<string[]>([]);

  useEffect(() => {
    return () => {
      Object.values(previewsRef.current).forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const clear = () => {
    Object.values(previewsRef.current).forEach((url) => URL.revokeObjectURL(url));
    previewsRef.current = {};
    setPreviews({});
    onChange([]);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleFilesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    if (inputRef.current) inputRef.current.value = "";
    setError("");
    if (picked.length === 0) return;

    const sb = getBrowserSupabase();
    if (!sb) {
      setError("Upload is temporarily unavailable. Please email your drawing instead.");
      return;
    }

    const remainingSlots = MAX_ATTACHMENT_COUNT - valueRef.current.length;
    if (remainingSlots <= 0) {
      setError(`You can attach up to ${MAX_ATTACHMENT_COUNT} files.`);
      return;
    }
    if (picked.length > remainingSlots) {
      setError(`Only the first ${remainingSlots} file(s) were added (limit: ${MAX_ATTACHMENT_COUNT}).`);
    }

    const batch = picked.slice(0, remainingSlots);
    const errors: string[] = [];
    setUploading(batch.map((f) => f.name));

    for (const file of batch) {
      const validationError = isAllowedAttachment(file.name, file.size, file.type);
      if (validationError) {
        errors.push(`${file.name}: ${validationError}`);
        continue;
      }

      try {
        const signRes = await fetch("/api/upload-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: file.name, size: file.size, type: file.type }),
        });
        const signData = await signRes.json().catch(() => ({}));
        if (!signRes.ok || !signData?.path || !signData?.token) {
          errors.push(`${file.name}: ${signData?.error || "Could not prepare upload."}`);
          continue;
        }

        const { error: uploadError } = await sb.storage
          .from(ENQUIRY_BUCKET)
          .uploadToSignedUrl(signData.path, signData.token, file, {
            contentType: file.type || "application/octet-stream",
          });
        if (uploadError) {
          errors.push(`${file.name}: ${uploadError.message || "Upload failed."}`);
          continue;
        }

        const attachment: UploadedAttachment = {
          name: file.name,
          path: signData.path,
          size: file.size,
          type: file.type || "application/octet-stream",
        };
        if (isImageFile(file)) {
          const previewUrl = URL.createObjectURL(file);
          previewsRef.current[attachment.path] = previewUrl;
          setPreviews({ ...previewsRef.current });
        }
        onChange([...valueRef.current, attachment]);
      } catch {
        errors.push(`${file.name}: Upload failed. Please try again.`);
      }
    }

    setUploading([]);
    if (errors.length > 0) setError(errors.join(" "));
  };

  return (
    <div className="rounded-xl border-2 border-dashed border-blue-300 bg-blue-50/50 p-5">
      <label className="block text-sm font-semibold text-[#0F2744] mb-2">{label}</label>
      <p className="text-xs text-gray-500 mb-3">{hint}</p>

      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex items-center gap-2 rounded-lg bg-white border border-gray-300 px-5 py-3 text-sm font-medium text-[#0F2744] hover:bg-gray-50 cursor-pointer transition-colors shadow-sm">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/></svg>
          {uploading.length > 0 ? "Uploading..." : value.length > 0 ? "Add More Files" : "Choose File"}
          <input
            ref={inputRef}
            type="file"
            name="drawing"
            multiple
            accept={ALLOWED_DRAWING_EXTENSIONS.join(",")}
            onChange={handleFilesChange}
            disabled={uploading.length > 0}
            className="hidden"
          />
        </label>
        <span className="text-xs text-gray-400">
          PDF, DWG, DXF, AI, EPS, STEP, IGES, STL, JPG, PNG, WEBP — up to {MAX_ATTACHMENT_COUNT} files, 10 MB each
        </span>
      </div>

      {uploading.length > 0 && (
        <p className="mt-3 text-xs text-blue-700">Uploading: {uploading.join(", ")}...</p>
      )}

      {value.length > 0 && (
        <div className="mt-4 space-y-2">
          {value.map((file) => {
            const previewUrl = previews[file.path];
            const showImage = !!previewUrl && isImageFile(file);
            const isPdf = file.name.toLowerCase().endsWith(".pdf");
            const extLabel = file.name.includes(".")
              ? file.name.split(".").pop()?.toUpperCase()
              : "FILE";
            return (
              <div key={file.path} className="rounded-lg border border-blue-200 bg-white p-3 flex items-start gap-3">
                {showImage ? (
                  <a
                    href={previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 block h-20 w-20 overflow-hidden rounded-md border border-gray-200 bg-gray-50"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={previewUrl} alt="Selected drawing preview" className="h-full w-full object-contain" />
                  </a>
                ) : (
                  <div className="shrink-0 flex h-20 w-20 flex-col items-center justify-center rounded-md border border-gray-200 bg-gray-50 text-[#0F2744]">
                    <span className="text-sm font-bold tracking-wide">{extLabel}</span>
                    {isPdf && <span className="text-[10px] text-gray-400 mt-0.5">PDF</span>}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-[#0F2744]" title={file.name}>
                    {file.name}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">{formatBytes(file.size)} · Uploaded</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    {showImage && (
                      <a
                        href={previewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-medium text-blue-600 hover:underline"
                      >
                        View full image
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (previewsRef.current[file.path]) {
                          URL.revokeObjectURL(previewsRef.current[file.path]);
                          delete previewsRef.current[file.path];
                          setPreviews({ ...previewsRef.current });
                        }
                        onChange(value.filter((item) => item.path !== file.path));
                      }}
                      className="text-xs font-medium text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}
