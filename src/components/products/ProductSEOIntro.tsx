import type { Product } from "@/lib/types";
import { getProductContent } from "@/lib/product-content";
import { buildFieldIntro } from "@/lib/product-seo-content";

const CATEGORY_LABELS: Record<string, string> = {
  "acrylic-displays": "Custom Acrylic Displays",
  "acrylic-boxes": "Custom Acrylic Boxes",
  "acrylic-signage": "Custom Acrylic Signs",
  "acrylic-home-office": "Custom Acrylic Shelves & Trays",
  "acrylic-protective": "Custom Acrylic Protective Products",
  "acrylic-furniture": "Acrylic Furniture",
  "acrylic-trophies": "Custom Acrylic Trophies",
  "acrylic-accessories": "Custom Acrylic Accessories",
  "acrylic-keychains": "Custom Acrylic Keychain",
  "custom-acrylic": "Custom Acrylic Parts",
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
        Custom {product.name} — {catLabel} Supplier
      </h2>

      {longDesc ? (
        <div className="prose prose-gray max-w-none text-gray-600 leading-relaxed space-y-3" style={{textAlign:"justify"}}>
          {longDesc.split("\n\n").map((para, i) => (
            <p key={i} style={{textIndent:"2em"}}>{para}</p>
          ))}
          <p style={{textIndent:"2em"}}>
            <strong>Category:</strong> {catLabel}. <strong>Material:</strong> {material}.
            Supplied by Max Custom Acrylics — 15+ years of experience, ISO 9001:2015 certified
            quality management, worldwide shipping. Contact us for a free quote within 24 hours.
          </p>
        </div>
      ) : (
        <div className="prose prose-gray max-w-none text-gray-600 leading-relaxed space-y-3" style={{textAlign:"justify"}}>
          <p style={{textIndent:"2em"}}>
            At Max Custom Acrylics, we source and manage the production of{" "}
            <strong>{product.name.toLowerCase()}</strong> for {catLabel.toLowerCase()} applications.
            With over 15 years of experience, we work with specialist fabrication partners and
            inspect every order under our ISO 9001:2015 certified quality management system.
          </p>
          <p style={{textIndent:"2em"}}>
            Every {product.name.toLowerCase()} is made from {material}, fully customizable
            in size, shape, color, thickness, and finish. Whether you need a single prototype or
            a production run, our engineering team reviews your design for manufacturability and
            manages consistent quality at competitive pricing.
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
