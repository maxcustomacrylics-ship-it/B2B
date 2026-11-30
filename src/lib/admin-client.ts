/**
 * Client-side helper for admin write requests.
 *
 * The admin write endpoints return `{ error, table, hint }` when the
 * database write failed. A bare `res.ok` check throws that detail away, so
 * the admin sees "Failed to save" with no idea why. This helper surfaces
 * the server's message.
 *
 * Client-safe: no server-only imports.
 */
export class AdminWriteError extends Error {
  readonly status: number;
  readonly table?: string;
  readonly hint?: string;

  constructor(message: string, status: number, table?: string, hint?: string) {
    super(message);
    this.name = "AdminWriteError";
    this.status = status;
    this.table = table;
    this.hint = hint;
  }
}

async function readError(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (data?.error) {
      const parts = [String(data.error)];
      if (data.hint) parts.push(String(data.hint));
      return parts.join(" — ");
    }
    if (data?.message) return String(data.message);
  } catch {
    /* fall through to the status text */
  }
  return res.statusText || `Request failed (${res.status})`;
}

export async function adminFetch(
  url: string,
  init: RequestInit = {},
): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });

  if (!res.ok) {
    let table: string | undefined;
    let hint: string | undefined;
    let message = await readError(res);
    try {
      const data = await res.clone().json();
      table = data?.table;
      hint = data?.hint;
    } catch {
      /* ignore */
    }
    throw new AdminWriteError(message, res.status, table, hint);
  }

  return res;
}

/** PUT a JSON payload and return the parsed response body. */
export async function adminPut<T = unknown>(
  url: string,
  body: unknown,
): Promise<T> {
  const res = await adminFetch(url, {
    method: "PUT",
    body: JSON.stringify(body),
  });
  return (await res.json()) as T;
}

/** POST a JSON payload and return the parsed response body. */
export async function adminPost<T = unknown>(
  url: string,
  body: unknown,
): Promise<T> {
  const res = await adminFetch(url, {
    method: "POST",
    body: JSON.stringify(body),
  });
  return (await res.json()) as T;
}

/** Turn any thrown value into a message worth showing in a toast. */
export function adminErrorMessage(err: unknown): string {
  if (err instanceof AdminWriteError) return err.message;
  if (err instanceof Error) return err.message;
  return "Unexpected error";
}
