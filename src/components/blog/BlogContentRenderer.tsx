"use client";

/**
 * Shared markdown renderer for blog article bodies.
 *
 * The article body is a restricted markdown dialect stored in Supabase. This
 * component is the single source of truth for turning it into React nodes, so
 * the public article page and the admin live preview render byte-for-byte the
 * same output — what the editor sees is what readers get.
 *
 * Supported syntax (keep in sync with the admin editor help text):
 *   # / ## / ###   → headings (rendered h2/h3, the page owns the h1)
 *   * Title        → h2,  ** Title → h3   (legacy asterisk heading style)
 *   **bold**       → <strong>
 *   [text](url)    → <a> (internal same tab, external new tab)
 *   - item         → <ul><li>  (consecutive lines are grouped)
 *   | a | b |      → <table>   (2nd line of --- marks the header row)
 *   {{image:0}}    → inline cover/gallery image from the post's images array
 *
 * Link correction (correctBlogLink) is applied here so preview and live agree
 * even when an article still carries an old/misdirected link.
 */

import { correctBlogLink } from "@/lib/blog-links";

type Props = {
  content: string;
  images?: string[];
  title?: string;
  postSlug?: string;
  firstParagraphOverride?: string;
};

export default function BlogContentRenderer({
  content,
  images = [],
  title = "Article image",
  postSlug = "",
  firstParagraphOverride = "",
}: Props) {
  // Inline formatter: [text](url) → link, **text** → bold
  function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
    const re = /(\[.+?\]\(.+?\)|\*\*[^*]+\*\*)/g;
    const parts = text.split(re);
    return parts.map((part, j) => {
      if (!part) return null;
      // Link: [text](url)
      if (part.startsWith("[")) {
        const m = part.match(/^\[(.+?)\]\((.+?)\)$/);
        if (m) {
          const link = correctBlogLink(postSlug, m[1], m[2]);
          // Internal links open in the same tab; only genuinely external
          // links open a new one. Splitting the article → product → enquiry
          // path across tabs breaks the back button.
          const isExternal =
            /^https?:\/\//i.test(link.href) &&
            !/^https?:\/\/(www\.)?maxcustomacrylics\.com/i.test(link.href);
          return (
            <a
              key={`${keyPrefix}-a-${j}`}
              href={link.href}
              {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="text-primary-600 hover:underline font-medium"
            >
              {renderInline(link.anchor, `${keyPrefix}-a-${j}`)}
            </a>
          );
        }
      }
      // Bold: **text**
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={`${keyPrefix}-b-${j}`}>{renderInline(part.slice(2, -2), `${keyPrefix}-b-${j}`)}</strong>;
      }
      // Plain text
      return <span key={`${keyPrefix}-s-${j}`}>{part}</span>;
    });
  }

  // Pre-group consecutive table rows and bullet lists into blocks
  const lines = content.split("\n");
  const blocks: { type: "line" | "table" | "list"; data: string | string[] }[] = [];
  for (let li = 0; li < lines.length; li++) {
    const l = lines[li];
    const isTableRow = /^\|.+\|/.test(l) && l.split("|").filter(Boolean).length >= 2;
    const isBullet = /^- /.test(l);
    if (isTableRow) {
      const group: string[] = [];
      while (li < lines.length && /^\|.+\|/.test(lines[li])) {
        group.push(lines[li]);
        li++;
      }
      li--;
      blocks.push({ type: "table", data: group });
    } else if (isBullet) {
      const group: string[] = [];
      while (li < lines.length && /^- /.test(lines[li])) {
        group.push(lines[li].replace(/^- /, ""));
        li++;
      }
      li--;
      blocks.push({ type: "list", data: group });
    } else {
      blocks.push({ type: "line", data: l });
    }
  }

  if (firstParagraphOverride.trim()) {
    const idx = blocks.findIndex(
      (b) =>
        b.type === "line" &&
        typeof b.data === "string" &&
        b.data.trim() !== "" &&
        !/^(#|##|###|\* |\*\*|\{\{image)/.test(b.data.trim()),
    );
    if (idx >= 0) blocks[idx] = { type: "line", data: firstParagraphOverride.trim() };
  }

  return (
    <div className="prose prose-gray max-w-none">
      {blocks.map((block, bi) => {
        // ── List block ──
        if (block.type === "list") {
          return (
            <ul key={`ul-${bi}`} className="ml-5 list-disc space-y-1.5 text-muted leading-relaxed">
              {(block.data as string[]).map((item, ii) => (
                <li key={`li-${bi}-${ii}`}>{renderInline(item, `li-${bi}-${ii}`)}</li>
              ))}
            </ul>
          );
        }

        // ── Table block ──
        if (block.type === "table") {
          const rows = (block.data as string[]).map((r) =>
            r.split("|").slice(1, -1).map((c) => c.trim())
          );
          const separatorIdx = rows.findIndex((r) => r.every((c) => /^:?-{2,}:?$/.test(c)));
          const header = separatorIdx > 0 ? rows[0] : null;
          const body = separatorIdx > 0 ? rows.slice(separatorIdx + 1) : rows;
          if (!header) {
            return rows.map((r, j) => {
              if (r.length < 2) return null;
              return (
                <div key={`t-${bi}-${j}`} className="flex justify-between py-1.5 text-sm border-b border-border">
                  <span className="text-muted">{renderInline(r[0], `t1-${bi}-${j}`)}</span>
                  <span className="font-medium text-foreground">{renderInline(r.slice(1).join(" "), `t2-${bi}-${j}`)}</span>
                </div>
              );
            });
          }
          return (
            <div key={`tbl-${bi}`} className="my-6 overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-gray-50">
                    {header.map((h, j) => (
                      <th key={j} className="px-4 py-3 text-left font-semibold text-[#0F2744] border-b-2 border-gray-200">
                        {renderInline(h, `th-${bi}-${j}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {body.map((r, j) => (
                    <tr key={j} className="hover:bg-gray-50/50">
                      {r.map((c, k) => (
                        <td key={k} className="px-4 py-3 text-gray-600 border-b border-gray-100">
                          {renderInline(c, `td-${bi}-${j}-${k}`)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        const line = block.data as string;
        const i = bi;
        // ── Image markers: {{image:0}}, {{image:1}} etc. ──
        const markerRe = /\{\{image[:：](\d+)\}\}/g;
        const markers = [...line.matchAll(markerRe)];

        if (markers.length > 0) {
          const cleanText = line.replace(markerRe, "").trim();
          const validImages = markers
            .map((m) => ({ idx: parseInt(m[1], 10), url: images?.[parseInt(m[1], 10)] }))
            .filter((m) => m.url);

          if (!cleanText) {
            return validImages.map((m, j) => (
              // eslint-disable-next-line @next/next/no-img-element
              <figure key={`${i}-${j}`} className="my-6">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.url} alt={`${title} — image ${m.idx + 1}`} className="w-full rounded-xl object-cover" />
              </figure>
            ));
          }

          return (
            <div key={i}>
              <p className="text-muted leading-relaxed mt-2">{renderInline(cleanText, `l${i}`)}</p>
              {validImages.map((m, j) => (
                <figure key={`${i}-img-${j}`} className="my-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.url} alt={`${title} — image ${m.idx + 1}`} className="w-full rounded-xl object-cover" />
                </figure>
              ))}
            </div>
          );
        }

        if (line.startsWith("# ")) {
          return (
            <h2 key={i} className="text-3xl font-bold text-foreground mt-10 mb-4">
              {renderInline(line.replace("# ", ""), `h2-${i}`)}
            </h2>
          );
        }
        if (line.startsWith("## ")) {
          return (
            <h2 key={i} className="text-2xl font-bold text-foreground mt-8 mb-4">
              {renderInline(line.replace("## ", ""), `h2-${i}`)}
            </h2>
          );
        }
        if (line.startsWith("### ")) {
          return (
            <h3 key={i} className="text-xl font-semibold text-foreground mt-6 mb-3">
              {renderInline(line.replace("### ", ""), `h3-${i}`)}
            </h3>
          );
        }
        if (/^\*\s+/.test(line) && !/^\*\*/.test(line)) {
          return (
            <h2 key={i} className="text-2xl font-bold text-foreground mt-8 mb-4">
              {renderInline(line.replace(/^\*\s+/, ""), `h2-${i}`)}
            </h2>
          );
        }
        if (/^\*\*\s+/.test(line)) {
          return (
            <h3 key={i} className="text-xl font-semibold text-foreground mt-6 mb-3">
              {renderInline(line.replace(/^\*\*\s+/, ""), `h3-${i}`)}
            </h3>
          );
        }
        if (line.trim() === "") return <br key={i} />;
        return (
          <p key={i} className="text-muted leading-relaxed mt-2">
            {renderInline(line, `p-${i}`)}
          </p>
        );
      })}
    </div>
  );
}
