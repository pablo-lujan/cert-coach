#!/usr/bin/env python3
"""Build one contact sheet per question so a vision pass reads one image per item."""
import json
import os
import sys
from pathlib import Path

from PIL import Image, ImageDraw

CERT = (sys.argv[1] if len(sys.argv) > 1 else "DP600").upper()
root = Path.cwd()
manifest = json.loads((root / CERT / "vision_manifest.json").read_text(encoding="utf-8"))
if "--pending" in sys.argv:
    bank = json.loads((root / CERT / "bank.json").read_text(encoding="utf-8"))
    pending = {q["id"] for q in bank if (q.get("verification") or {}).get("status") == "pending"}
    manifest = [m for m in manifest if m["id"] in pending]
MAX_W = 1100
LABEL_H = 34
PAD = 8
BG = (245, 245, 245)

made = 0
for item in manifest:
    qdir = root / CERT / "vision_assets" / item["id"]
    files = [root / str(p).replace("\\", "/") for p in item["images"]]
    files = [p for p in files if p.exists() and p.stat().st_size > 0]
    if not files:
        continue
    out = qdir / "sheet.jpg"
    if out.exists() and out.stat().st_mtime >= max(p.stat().st_mtime for p in files):
        continue
    parts = []
    for i, p in enumerate(files, 1):
        try:
            im = Image.open(p).convert("RGB")
        except Exception as e:
            print(f"  skip {p}: {e}")
            continue
        if im.width > MAX_W:
            im = im.resize((MAX_W, round(im.height * MAX_W / im.width)), Image.LANCZOS)
        bar = Image.new("RGB", (im.width, LABEL_H), (30, 34, 42))
        d = ImageDraw.Draw(bar)
        d.text((8, 10), f"IMG {i}/{len(files)}  {p.name}", fill=(180, 220, 120))
        parts.append((bar, im))
    if not parts:
        continue
    width = max(w for bar, im in parts for w in [im.width])
    height = sum(LABEL_H + im.height + PAD for bar, im in parts) + PAD
    sheet = Image.new("RGB", (width, height), BG)
    y = PAD
    for bar, im in parts:
        sheet.paste(bar, (0, y))
        y += LABEL_H
        sheet.paste(im, (0, y))
        y += im.height + PAD
    sheet.save(out, "JPEG", quality=88, optimize=True)
    made += 1

print(f"contact sheets: {made} made, {len(manifest)} items")
