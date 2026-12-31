"use client";

import { cn } from "@/lib/utils";
import { usePageSeoOverride } from "@/lib/page-seo-client";

type SectionHeadingProps = {
  title: string;
  subtitle?: string;
  className?: string;
  center?: boolean;
  /**
   * Heading level. Use "h1" for the page's main heading — several pages were
   * rendering their primary heading as an h2, leaving them with no h1 at all.
   */
  as?: "h1" | "h2" | "h3";
};

export default function SectionHeading({
  title,
  subtitle,
  className,
  center = true,
  as: Tag = "h2",
}: SectionHeadingProps) {
  const seo = usePageSeoOverride();
  const resolvedTitle = Tag === "h1" ? seo.h1?.trim() || title : title;
  const resolvedSubtitle = Tag === "h1" ? seo.firstParagraph?.trim() || subtitle : subtitle;

  return (
    <div className={cn("max-w-2xl", center && "mx-auto text-center", className)}>
      <Tag
        className={cn(
          "text-3xl font-bold tracking-tight text-foreground sm:text-4xl",
          Tag === "h1" && "scroll-mt-24"
        )}
      >
        {resolvedTitle}
      </Tag>
      {resolvedSubtitle && (
        <p className="mt-4 text-lg text-muted">{resolvedSubtitle}</p>
      )}
    </div>
  );
}
