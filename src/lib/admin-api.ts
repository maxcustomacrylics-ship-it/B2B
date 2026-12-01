import { NextResponse } from "next/server";
import { SupabaseWriteError } from "@/lib/data-store";

/**
 * Run an admin write and turn a failed database write into a real error
 * response.
 *
 * The write helpers used to swallow Supabase failures into the server
 * console, so the admin UI reported "Saved" while the row was never
 * written. They now raise SupabaseWriteError; this wrapper turns that into
 * a 500 with a message the admin can act on.
 *
 * The message deliberately says which table failed and why, but never
 * echoes the service-role key or a raw PostgREST body that could contain
 * column values.
 */
export async function withAdminWrite<T>(
  operation: () => Promise<T>,
  status = 200,
): Promise<NextResponse> {
  try {
    const result = await operation();
    return NextResponse.json(result, { status });
  } catch (err) {
    if (err instanceof SupabaseWriteError) {
      console.error(
        `[admin] write to ${err.table} failed:`,
        err.message,
        err.status ?? "",
        err.detail ?? "",
      );
      return NextResponse.json(
        {
          error: err.message,
          table: err.table,
          hint:
            err.table === "case_documents"
              ? "The project body lives in the case_documents table, which has " +
                "to exist before it can be written. Run " +
                "SEO-Management/case-documents-table.sql in the Supabase SQL " +
                "Editor, then save again."
              : "The database was not written. If SUPABASE_SERVICE_ROLE_KEY is not " +
                "configured (or is a placeholder), every admin save is a no-op — " +
                "check the environment variables.",
        },
        { status: 500 },
      );
    }
    console.error("[admin] write failed:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unexpected error" },
      { status: 500 },
    );
  }
}
