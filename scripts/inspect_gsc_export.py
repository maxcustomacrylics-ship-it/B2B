#!/usr/bin/env python3
"""Unzip GSC exports preserving UTF-8 filenames, and identify each CSV's dimension."""
import os
import zipfile
import csv
import io

SRC = r"E:\独立站\geogle导出"
OUT = r"E:\独立站\geogle导出\_parsed"

def read_csv_rows(path):
    with open(path, "r", encoding="utf-8-sig", errors="replace") as f:
        return list(csv.reader(f))

def main():
    os.makedirs(OUT, exist_ok=True)
    for zipname in sorted(os.listdir(SRC)):
        if not zipname.lower().endswith(".zip"):
            continue
        kind = "performance" if "Performance" in zipname else "coverage"
        dest = os.path.join(OUT, kind)
        os.makedirs(dest, exist_ok=True)
        zpath = os.path.join(SRC, zipname)
        print(f"\n===== {kind} :: {zipname} =====")
        with zipfile.ZipFile(zpath) as z:
            for info in z.infolist():
                # zipfile decodes UTF-8 flagged names correctly
                name = info.filename
                data = z.read(info)
                # save with a clean readable name
                safe = name.replace("/", "_")
                outpath = os.path.join(dest, safe)
                with open(outpath, "wb") as f:
                    f.write(data)
                # parse
                text = data.decode("utf-8-sig", errors="replace")
                rows = list(csv.reader(io.StringIO(text)))
                non_empty = [r for r in rows if any(c.strip() for c in r)]
                print(f"\n--- file: {safe}  ({len(non_empty)} non-empty rows) ---")
                for r in non_empty[:6]:
                    print("   | " + " || ".join(c[:70] for c in r[:8]))

if __name__ == "__main__":
    main()
