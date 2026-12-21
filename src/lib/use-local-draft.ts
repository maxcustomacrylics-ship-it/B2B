"use client";

/**
 * Auto-save a blog editor form to localStorage so an unfinished post survives
 * a page refresh, an accidental tab close, or the admin session expiring
 * (the session token is only valid for 24h, but the draft lives in the browser).
 *
 * Design notes:
 *   - Debounced: writing on every keystroke is wasteful; 600ms after the last
 *     change is plenty and keeps typing smooth.
 *   - Storage failures (private mode, quota) are swallowed — a failed draft
 *     save must never interrupt writing.
 *   - `load()` returns the saved snapshot + timestamp so the caller can decide
 *     whether to offer a restore prompt. Nothing is applied automatically.
 *   - The key is namespaced per editor instance ("new" vs a post's slug) so a
 *     fresh post never collides with an existing post's draft.
 */

import { useCallback, useEffect, useRef, useState } from "react";

const PREFIX = "maxacrylic:blog-draft:";

export type SavedDraft<T> = {
  form: T;
  savedAt: number;
};

function storageKey(id: string): string {
  return `${PREFIX}${id}`;
}

/** Read a draft directly (used once on mount to decide whether to offer restore). */
export function readDraft<T>(id: string): SavedDraft<T> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey(id));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.savedAt !== "number" || !parsed.form) return null;
    return parsed as SavedDraft<T>;
  } catch {
    return null;
  }
}

/** Delete a draft (called on successful publish or explicit discard). */
export function clearDraft(id: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(storageKey(id));
  } catch {
    /* storage unavailable — nothing to clear */
  }
}

export function useLocalDraft<T>(
  id: string,
  form: T,
  enabled: boolean = true,
  delay: number = 600
) {
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [status, setStatus] = useState<"idle" | "pending" | "saved">("idle");
  const firstRun = useRef(true);

  // Debounced write whenever the form changes. Skip the very first render so
  // opening an editor does not immediately overwrite an existing draft with
  // the server copy before the user has had a chance to restore it.
  useEffect(() => {
    if (!enabled) return;
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    setStatus("pending");
    const timer = window.setTimeout(() => {
      try {
        const ts = Date.now();
        window.localStorage.setItem(
          storageKey(id),
          JSON.stringify({ form, savedAt: ts } satisfies SavedDraft<T>)
        );
        setSavedAt(ts);
        setStatus("saved");
      } catch {
        setStatus("idle");
      }
    }, delay);
    return () => window.clearTimeout(timer);
  }, [id, form, enabled, delay]);

  const clear = useCallback(() => {
    clearDraft(id);
    setSavedAt(null);
    setStatus("idle");
  }, [id]);

  return { savedAt, status, clear };
}
