"use client";

import { useEffect, useRef, useState } from "react";

export const ALLOWED_DRAWING_EXTENSIONS = [
  ".pdf", ".jpg", ".jpeg", ".png", ".webp", ".avif",
  ".doc", ".docx", ".xls", ".xlsx", ".dxf", ".dwg", ".ai", ".eps",
  ".stp", ".step", ".igs", ".iges", ".stl", ".txt",
];

const IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".avif"];
const MAX_SERVER_BYTES = 10 * 1024 * 1024; // /api/contact & /api/quote
const SAFE_REQUEST_BYTES = 4 * 1024 * 1024; // Vercel serverless body limit ~4.5MB

type Props = {
  value: File | null;
  onChange: (file: File | null) => void;
  label?: string;
  hint?: string;
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function isImageFile(file: File): boolean {
  if (file.type.startsWith("image/")) return true;
  const lower = file.name.toLowerCase();
  return IMAGE_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

/**
 * Shrink large photos in the browser so they stay under Vercel's ~4.5 MB
 * request body limit. CAD/PDF files are never altered.
 */
async function compressImage(file: File): Promise<File | null> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read image"));
      el.src = url;
    });

    let maxSide = 2200;
    let quality = 0.82;
    let blob: Blob | null = null;

    for (let attempt = 0; attempt < 5; attempt++) {
      const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
      const width = Math.max(1, Math.round(img.naturalWidth * scale));
      const height = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.drawImage(img, 0, 0, width, height);
      blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", quality),
      );
      if (blob && blob.size < SAFE_REQUEST_BYTES) break;
      maxSide = Math.round(maxSide * 0.75);
      quality = Math.max(0.5, quality - 0.12);
    }

    if (!blob || blob.size >= file.size) return null;
    const baseName = file.name.replace(/\.[^.]+$/, "");
    return new File([blob], `${baseName}.jpg`, {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function DrawingUploader({
  value,
  onChange,
  label = "📐 Upload Your Drawing / Design File",
  hint = "Attach your drawing, sketch or reference image for a faster quotation",
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (!value && inputRef.current) inputRef.current.value = "";
    if (!value || (!isImageFile(value) && !value.name.toLowerCase().endsWith(".pdf"))) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(value);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [value]);

  const clear = () => {
    onChange(null);
    setError("");
    setNotice("");
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setError("");
    setNotice("");
    if (!file) return;

    const ext = file.name.includes(".") ? `.${file.name.split(".").pop()?.toLowerCase()}` : "";
    if (!ALLOWED_DRAWING_EXTENSIONS.includes(ext)) {
      setError(`Unsupported file type (${ext || "unknown"}). Allowed: PDF, DWG, DXF, AI, EPS, STEP, IGES, STL, JPG, PNG, WEBP, AVIF, DOC, XLS, TXT.`);
      onChange(null);
      e.target.value = "";
      return;
    }
    if (file.size > MAX_SERVER_BYTES) {
      setError("File too large. Maximum size is 10 MB.");
      onChange(null);
      e.target.value = "";
      return;
    }

    let finalFile = file;
    if (file.size > SAFE_REQUEST_BYTES && isImageFile(file)) {
      setProcessing(true);
      const compressed = await compressImage(file);
      setProcessing(false);
      if (compressed) {
        finalFile = compressed;
        setNotice(
          `Image automatically resized for upload: ${formatBytes(file.size)} → ${formatBytes(compressed.size)}`,
        );
      } else {
        setNotice(
          `Large image (${formatBytes(file.size)}). If submission fails, please resize it below 4 MB.`,
        );
      }
    } else if (file.size > SAFE_REQUEST_BYTES) {
      setNotice(
        `Large file (${formatBytes(file.size)}). CAD/PDF files above 4 MB may not upload on mobile networks.`,
      );
    }

    onChange(finalFile);
  };

  const showImage = !!value && !!previewUrl && isImageFile(value);
  const isPdf = !!value && value.name.toLowerCase().endsWith(".pdf");
  const extLabel = value?.name.includes(".")
    ? value.name.split(".").pop()?.toUpperCase()
    : "FILE";

  return (
    <div className="rounded-xl border-2 border-dashed border-blue-300 bg-blue-50/50 p-5">
      <label className="block text-sm font-semibold text-[#0F2744] mb-2">{label}</label>
      <p className="text-xs text-gray-500 mb-3">{hint}</p>

      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex items-center gap-2 rounded-lg bg-white border border-gray-300 px-5 py-3 text-sm font-medium text-[#0F2744] hover:bg-gray-50 cursor-pointer transition-colors shadow-sm">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/></svg>
          {processing ? "Processing..." : value ? "Change File" : "Choose File"}
          <input
            ref={inputRef}
            type="file"
            name="drawing"
            accept={ALLOWED_DRAWING_EXTENSIONS.join(",")}
            onChange={handleFileChange}
            className="hidden"
          />
        </label>
        <span className="text-xs text-gray-400">PDF, DWG, DXF, AI, STEP, JPG, PNG (max 10 MB)</span>
      </div>

      {value && (
        <div className="mt-4 rounded-lg border border-blue-200 bg-white p-3 flex items-start gap-3">
          {showImage ? (
            <a
              href={previewUrl!}
              target="_blank"
              rel="noopener noreferrer"
              title="Open full-size preview"
              className="shrink-0 block h-20 w-20 overflow-hidden rounded-md border border-gray-200 bg-gray-50"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={previewUrl!} alt="Selected drawing preview" className="h-full w-full object-contain" />
            </a>
          ) : (
            <div className="shrink-0 flex h-20 w-20 flex-col items-center justify-center rounded-md border border-gray-200 bg-gray-50 text-[#0F2744]">
              <span className="text-sm font-bold tracking-wide">{extLabel}</span>
              {isPdf && <span className="text-[10px] text-gray-400 mt-0.5">PDF</span>}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-[#0F2744]" title={value.name}>
              {value.name}
            </p>
            <p className="text-xs text-gray-500 mt-0.5">{formatBytes(value.size)}</p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              {showImage && previewUrl && (
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-blue-600 hover:underline"
                >
                  View full image
                </a>
              )}
              {isPdf && previewUrl && (
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-blue-600 hover:underline"
                >
                  Preview PDF
                </a>
              )}
              <button
                type="button"
                onClick={clear}
                className="text-xs font-medium text-red-600 hover:underline"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

      {notice && <p className="mt-2 text-xs text-amber-700">{notice}</p>}
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}
