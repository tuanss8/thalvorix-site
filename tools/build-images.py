#!/usr/bin/env python3
"""Build assets/images.js for the THALVORIX launch site from the real preview
renders in the SatSea package folder.

Reads paired Public/Private renders from
  ~/workspace/satsea-thalvorix-geode/assets/previews/
plus optional metadata JSON files in
  ~/workspace/satsea-thalvorix-geode/metadata/

Pairs files by shared numeric id (e.g. geode-01-public.png +
geode-01-private.png, or 01_public.png + 01_private.png). Converts each
render to JPEG (max 1024px, quality 82) and embeds it as a base64 data URI
so the site stays 100% static with zero external requests. If the total
base64 payload would exceed the push budget (12 MiB), quality/dimension
are reduced progressively until it fits.

Usage:
  python3 tools/build-images.py [--quality 82] [--max-dim 1024]
Output: assets/images.js (overwrites the scaffold placeholder)
"""
import argparse
import base64
import io
import json
import re
import sys
from pathlib import Path

PKG = Path.home() / "workspace" / "satsea-thalvorix-geode"
PREVIEWS = PKG / "assets" / "previews"
METADATA_DIR = PKG / "metadata"
SITE = Path.home() / "workspace" / "thalvorix-new-site"
OUT = SITE / "assets" / "images.js"

IMG_EXTS = {".png", ".jpg", ".jpeg", ".webp"}
BUDGET_BYTES = 12 * 1024 * 1024  # base64 payload budget inside images.js

DEFAULT_STONES = ["Volcanic Basalt", "Obsidian", "Granite", "Meteorite"]
DEFAULT_CRYSTALS = [
    ("Common", "Quartz"),
    ("Common", "Quartz"),
    ("Common", "Quartz"),
    ("Common", "Quartz"),
    ("Rare", "Emerald"),
    ("Rare", "Amethyst"),
    ("Rare", "Amethyst"),
    ("Epic", "Gold Core"),
    ("Epic", "Magma Core"),
    ("Legendary", "Void Crystal"),
]


def find_pairs():
    files = [p for p in PREVIEWS.rglob("*") if p.suffix.lower() in IMG_EXTS]
    pairs = {}
    for p in files:
        stem = p.stem.lower()
        face = None
        if "public" in stem:
            face = "pub"
        elif "private" in stem:
            face = "priv"
        if not face:
            continue
        m = re.search(r"(\d+)", stem)
        key = m.group(1).zfill(2) if m else stem
        pairs.setdefault(key, {})[face] = p
    complete = {k: v for k, v in pairs.items() if "pub" in v and "priv" in v}
    return complete


def load_metadata():
    """Load per-item metadata files (NNNN.json) with an 'attributes' array
    of {trait_type, value} plus 'name'. Returns {key: {name, rarity, stone,
    crystal, ...}}. Also supports list/dict aggregate files."""
    meta = {}
    if not METADATA_DIR.exists():
        return meta
    for jf in sorted(METADATA_DIR.glob("*.json")):
        try:
            data = json.loads(jf.read_text())
        except Exception:
            continue
        if isinstance(data, dict) and "attributes" in data:
            attrs = {a.get("trait_type"): a.get("value") for a in data["attributes"] if isinstance(a, dict)}
            key = jf.stem.zfill(2)
            name = (data.get("name") or "").replace(" [PLACEHOLDER NAME]", "").strip()
            meta[key] = {
                "name": name or f"Geode #{key}",
                "rarity": attrs.get("Rarity"),
                "stone": attrs.get("Exterior Stone"),
                "crystal": attrs.get("Interior Crystal"),
            }
            continue
        items = data if isinstance(data, list) else data.get("items", data.get("geodes", []))
        if isinstance(items, list):
            for it in items:
                if isinstance(it, dict):
                    key = str(it.get("id", it.get("number", ""))).zfill(2)
                    if key:
                        meta[key] = it
        elif isinstance(data, dict):
            for k, v in data.items():
                if isinstance(v, dict):
                    meta[str(k).zfill(2)] = v
    return meta


def encode_image(path, quality, max_dim):
    from PIL import Image

    img = Image.open(path).convert("RGB")
    if max(img.size) > max_dim:
        img.thumbnail((max_dim, max_dim), Image.LANCZOS)
    buf = io.BytesIO()
    img.save(buf, "JPEG", quality=quality, optimize=True, progressive=True)
    return base64.b64encode(buf.getvalue()).decode("ascii")


def build(quality, max_dim):
    pairs = find_pairs()
    if not pairs:
        print("No complete public/private pairs found in", PREVIEWS)
        return 1
    meta = load_metadata()
    entries = {}
    total = 0
    for idx, key in enumerate(sorted(pairs)):
        m = meta.get(key, {})
        rarity, crystal = DEFAULT_CRYSTALS[idx % len(DEFAULT_CRYSTALS)]
        entry = {
            "pub": "data:image/jpeg;base64," + encode_image(pairs[key]["pub"], quality, max_dim),
            "priv": "data:image/jpeg;base64," + encode_image(pairs[key]["priv"], quality, max_dim),
            "name": m.get("name") or f"Geode #{key}",
            "stone": m.get("stone") or m.get("exterior") or DEFAULT_STONES[idx % len(DEFAULT_STONES)],
            "rarity": m.get("rarity") or rarity,
            "crystal": m.get("crystal") or m.get("interior") or crystal,
        }
        entries[key] = entry
        total += len(entry["pub"]) + len(entry["priv"])
    return entries, total


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--quality", type=int, default=82)
    ap.add_argument("--max-dim", type=int, default=1024)
    args = ap.parse_args()

    quality, max_dim = args.quality, args.max_dim
    for attempt in range(5):
        result = build(quality, max_dim)
        if result == 1:
            return 1
        entries, total = result
        print(f"attempt {attempt}: quality={quality} max_dim={max_dim} images={len(entries)*2} base64={total/1024/1024:.2f} MiB")
        if total <= BUDGET_BYTES:
            break
        quality = max(55, quality - 12)
        if quality == 55 and total > BUDGET_BYTES:
            max_dim = max(768, max_dim - 128)
    else:
        print("WARNING: payload still over budget after reductions", file=sys.stderr)

    header = (
        "/* THALVORIX preview image data — generated from the real preview renders\n"
        "   in the SatSea package (~/workspace/satsea-thalvorix-geode/assets/previews/).\n"
        "   Embedded as base64 JPEG so the site stays 100% static with zero external\n"
        "   requests. Regenerate with: python3 tools/build-images.py */\n"
        "window.GEODE_IMAGES = "
    )
    OUT.write_text(header + json.dumps(entries, indent=2) + ";\n")
    print(f"wrote {OUT} ({OUT.stat().st_size/1024/1024:.2f} MiB, {len(entries)} geodes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
