"""Makes the small versions (480px wide) of the inspiration photos, used in lists and grids.

Run after adding a photo to public/inspiration/ (needs `pip install pillow`):
    python3 scripts/make-thumbs.py
Existing small versions are kept.
"""
from pathlib import Path

from PIL import Image

SRC = Path(__file__).resolve().parent.parent / "public" / "inspiration"
OUT = SRC / "sm"
OUT.mkdir(exist_ok=True)
for f in sorted(SRC.glob("*.webp")):
    to = OUT / f.name
    if to.exists():
        continue
    with Image.open(f) as im:
        w = min(480, im.width)
        im.convert("RGB").resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(to, "WEBP", quality=70, method=6)
