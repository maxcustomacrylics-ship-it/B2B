import type { Product } from "@/lib/types";
import { getProductContent } from "@/lib/product-content";
import { buildFieldIntro } from "@/lib/product-seo-content";

const CATEGORY_LABELS: Record<string, string> = {
  "acrylic-displays": "Acrylic Displays",
  "acrylic-boxes": "Acrylic Boxes",
  "acrylic-signage": "Acrylic Signage",
  "acrylic-home-office": "Acrylic Trays & Shelves",
  "acrylic-awards-gifts": "Acrylic Protective Products",
  "acrylic-furniture": "Acrylic Furniture",
  "acrylic-trophies": "Acrylic Trophies",
  "acrylic-accessories": "Acrylic Accessories",
  "custom-acrylic": "Custom Acrylic Products",
};

export default function ProductSEOIntro({ product }: { product: Product }) {
  const catLabel = CATEGORY_LABELS[product.category] || product.category;
  const material = product.specs.find(s => s.label.toLowerCase().includes("material"))?.value || "acrylic";

  // Hand-written copy wins; the database long_description is the fallback;
  // the old hard-coded paragraph is the last resort. See src/lib/product-content.ts.
  const contentIntro = getProductContent(product.slug)?.intro?.trim();
  const longDesc = contentIntro || product.longDescription?.trim();
  // SEO keyword fields rendered as visible copy. Appended after the hand-written
  // intro so existing editorial content is never replaced.
  const fieldParas = buildFieldIntro(product);

  return (
    <section className="mt-16 max-w-3xl" aria-labelledby="seo-intro">
      <h2 id="seo-intro" className="text-2xl font-bold text-[#0F2744] mb-4">
        Custom {product.name} — {catLabel} Manufacturer
      </h2>

      {longDesc ? (
        <div className="prose prose-gray max-w-none text-gray-600 leading-relaxed space-y-3" style={{textAlign:"justify"}}>
          {longDesc.split("\n\n").map((para, i) => (
            <p key={i} style={{textIndent:"2em"}}>{para}</p>
          ))}
          <p style={{textIndent:"2em"}}>
            <strong>Category:</strong> {catLabel}. <strong>Material:</strong> {material}.
            Manufactured by Max Custom Acrylics — 15+ years of expertise, ISO-certified factory,
            worldwide shipping. Contact us for a free quote within 24 hours.
          </p>
        </div>
      ) : (
        <div className="prose prose-gray max-w-none text-gray-600 leading-relaxed space-y-3" style={{textAlign:"justify"}}>
          <p style={{textIndent:"2em"}}>
            At Max Custom Acrylics, we specialize in manufacturing high-quality{" "}
            <strong>{product.name.toLowerCase()}</strong> for {catLabel.toLowerCase()} applications.
            With over 15 years of experience, our ISO-certified factory delivers precision-engineered
            acrylic solutions to businesses worldwide.
          </p>
          <p style={{textIndent:"2em"}}>
            Every {product.name.toLowerCase()} is made from premium {material}, fully customizable
            in size, shape, color, thickness, and finish. Whether you need a single prototype or
            mass production, our engineering team optimizes your design for manufacturability and
            consistent quality at competitive pricing.
          </p>
          <p style={{textIndent:"2em"}}>
            <strong>Category:</strong> {catLabel}. Contact us for a free quote within 24 hours.
          </p>
        </div>
      )}

      {fieldParas.length > 0 && (
        <div className="prose prose-gray max-w-none text-gray-600 leading-relaxed space-y-3 mt-4" style={{textAlign:"justify"}}>
          {fieldParas.map((para, i) => (
            <p key={i} style={{textIndent:"2em"}}>{para}</p>
          ))}
        </div>
      )}
    </section>
  );
}
