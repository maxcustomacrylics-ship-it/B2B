"""
Compress the six case-study hero images into the repo.

Why this is repo-side rather than a Supabase Storage upload: the source files
live in the Supabase bucket, and re-uploading needs the service-role key (which
is a placeholder in .env.local). Keeping the optimised copies in
public/images/cases/ means the change ships with the next deploy and the
bucket keeps the originals untouched.

Targets (SEO-RULES 5.6): main image < 200 KB. Aspect ratio is preserved --
no cropping -- so nothing in the photo is lost. The detail template reads the
per-image width/height from case-details.json, so the declared ratio matches
the real one and CLS stays at zero.
"""

import glob
import io
import json
import os

from PIL import Image

SRC_DIR = r"C:\Users\82169\AppData\Local\Temp\caseimg"
OUT_DIR = "public/images/cases"
MAX_WIDTH = 1440
MAX_BYTES = 200 * 1024

SLUGS = [
    "museum-exhibition-acrylic-vitrines",
    "luxury-hotel-acrylic-feature-wall",
    "corporate-office-acrylic-partitions",
    "retail-chain-display-system",
    "cosmetics-brand-retail-displays",
    "exhibition-stand-acrylic-construction",
]

os.makedirs(OUT_DIR, exist_ok=True)

results = {}
for slug in SLUGS:
    matches = glob.glob(os.path.join(SRC_DIR, slug + ".*"))
    if not matches:
        raise SystemExit(f"source not found for {slug}")
    src = matches[0]

    with Image.open(src) as im:
        im = im.convert("RGB")
        if im.width > MAX_WIDTH:
            height = round(im.height * MAX_WIDTH / im.width)
            im = im.resize((MAX_WIDTH, height), Image.LANCZOS)

        out_path = os.path.join(OUT_DIR, f"{slug}.jpg")
        quality = 86
        while True:
            buf = io.BytesIO()
            im.save(buf, "JPEG", quality=quality, optimize=True, progressive=True)
            data = buf.getvalue()
            if len(data) <= MAX_BYTES or quality <= 62:
                break
            quality -= 6

        if len(data) > MAX_BYTES:
            # Still too heavy: shrink the pixel dimensions and retry from q=80.
            im = im.resize((round(im.width * 0.82), round(im.height * 0.82)), Image.LANCZOS)
            quality = 80
            while True:
                buf = io.BytesIO()
                im.save(buf, "JPEG", quality=quality, optimize=True, progressive=True)
                data = buf.getvalue()
                if len(data) <= MAX_BYTES or quality <= 62:
                    break
                quality -= 6

        with open(out_path, "wb") as fh:
            fh.write(data)

    results[slug] = {
        "path": f"/images/cases/{slug}.jpg",
        "width": im.width,
        "height": im.height,
        "bytes": len(data),
        "quality": quality,
        "source_bytes": os.path.getsize(src),
    }
    print(
        f"{slug:42s} {im.width}x{im.height}  "
        f"{os.path.getsize(src)/1024:7.0f} KB -> {len(data)/1024:6.0f} KB (q{quality})"
    )

# ── write the dimensions back into case-details.json ────────────────────────
path = "src/data/case-details.json"
with io.open(path, encoding="utf-8") as fh:
    details = json.load(fh)

for slug, info in results.items():
    entry = details[slug]
    entry["image"] = info["path"]
    entry["image_width"] = info["width"]
    entry["image_height"] = info["height"]
    entry["image_bytes"] = info["bytes"]

with io.open(path, "w", encoding="utf-8", newline="") as fh:
    json.dump(details, fh, ensure_ascii=False, indent=2)
    fh.write("\n")

print("\ncase-details.json updated with image path + dimensions")
