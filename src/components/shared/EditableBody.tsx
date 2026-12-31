import Link from "next/link";
import { getPageContentBlocks, type ContentBlock } from "@/lib/page-content-blocks";

/**
 * Render inline [anchor](/en/...) links and **bold** inside block body text.
 * Only internal /en/... links are allowed to keep navigation consistent.
 */
function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const parts = text.split(/(\[[^\]]+\]\(\/en\/[^)]+\)|\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    const link = part.match(/^\[([^\]]+)\]\((\/en\/[^)]+)\)$/);
    if (link) {
      return (
        <Link key={`${keyPrefix}-${i}`} href={link[2]} className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700">
          {renderInline(link[1], `${keyPrefix}-${i}`)}
        </Link>
      );
    }
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-${i}`} className="font-semibold text-[#0F2744]">
          {renderInline(part.slice(2, -2), `${keyPrefix}-${i}`)}
        </strong>
      );
    }
    return part;
  });
}

/** Render the admin-authored H2/H3 blocks with template-locked heading levels. */
export function ContentBlocksRenderer({
  blocks,
  className = "",
}: {
  blocks: ContentBlock[];
  className?: string;
}) {
  return (
    <div className={className ? className : "max-w-3xl"}>
      {blocks.map((block, bi) => {
        const lines = block.body.split("\n");
        const nodes: React.ReactNode[] = [];
        let bullets: string[] = [];
        const flushBullets = () => {
          if (bullets.length === 0) return;
          const items = bullets;
          bullets = [];
          nodes.push(
            <ul key={`ul-${bi}-${nodes.length}`} className="ml-5 mt-3 list-disc space-y-1.5 text-base leading-relaxed text-gray-600">
              {items.map((item, ii) => (
                <li key={ii}>{renderInline(item, `li-${bi}-${ii}`)}</li>
              ))}
            </ul>,
          );
        };
        lines.forEach((raw, li) => {
          const line = raw.trim();
          if (line.startsWith("- ")) {
            bullets.push(line.slice(2).trim());
            return;
          }
          flushBullets();
          if (!line) return;
          nodes.push(
            <p key={`p-${bi}-${li}`} className="mt-4 text-base leading-relaxed text-gray-600">
              {renderInline(line, `p-${bi}-${li}`)}
            </p>,
          );
        });
        flushBullets();

        return (
          <div key={`block-${bi}`} className={bi === 0 ? "" : "mt-10"}>
            {block.level === "h2" ? (
              <h2 className="text-2xl font-bold text-[#0F2744]">{block.heading}</h2>
            ) : (
              <h3 className="text-xl font-semibold text-[#0F2744]">{block.heading}</h3>
            )}
            {nodes}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Wrap a template's editorial body region. Default output is byte-for-byte
 * unchanged; only when a page has saved content-block overrides does this
 * replace the region with the locked H2/H3 block renderer.
 */
export default async function EditableBody({
  path,
  children,
  className = "",
}: {
  path: string;
  children: React.ReactNode;
  className?: string;
}) {
  const blocks = await getPageContentBlocks(path);
  if (!blocks) return <>{children}</>;
  return <ContentBlocksRenderer blocks={blocks} className={className} />;
}
