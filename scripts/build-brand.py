"""Generate the brand assets used by the site from the raw files in _design/brand-raw.

Usage: python scripts/build-brand.py

- src/assets/brand/bear.png         transparent bear logo (from 1.webp)
- public/brand/signature.png        "Finland" signature as a white alpha mask
                                    (extracted from the 4.png banner)
- public/favicon-32.png, apple-touch-icon.png, icon-192.png, icon-512.png
- public/og-image.jpg               1200x630 social preview (from 7.webp)
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "_design/brand-raw"
PUB = ROOT / "public"


def bear() -> None:
    im = Image.open(RAW / "1.webp").convert("RGBA")
    im = im.crop(im.getbbox())
    side = max(im.size)
    sq = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    sq.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
    out = ROOT / "src/assets/brand"
    out.mkdir(parents=True, exist_ok=True)
    sq.save(out / "bear.png", optimize=True)
    for size, name in [(32, "favicon-32.png"), (180, "apple-touch-icon.png"),
                       (192, "icon-192.png"), (512, "icon-512.png")]:
        sq.resize((size, size), Image.LANCZOS).save(PUB / name, optimize=True)


def signature() -> None:
    src = Image.open(RAW / "4.png").convert("RGB")
    red = src.split()[0]  # white text is bright in R, the blue/cyan background is not
    bg = red.filter(ImageFilter.MinFilter(41)).filter(ImageFilter.GaussianBlur(20))
    r = np.asarray(red, dtype=float)
    b = np.asarray(bg, dtype=float)
    a = np.clip((r - b - 8) / (250 - b - 8), 0, 1)
    a[a < 0.06] = 0
    a[338:370, 1030:1160] = 0  # leftover bit of the cyan underline
    alpha = (a * 255).astype(np.uint8)
    rgba = np.zeros((*alpha.shape, 4), np.uint8)
    rgba[..., :3] = 255
    rgba[..., 3] = alpha
    img = Image.fromarray(rgba)
    x0, y0, x1, y1 = img.getbbox()
    pad = 6
    img = img.crop((x0 - pad, y0 - pad, x1 + pad, y1 + pad))
    (PUB / "brand").mkdir(parents=True, exist_ok=True)
    img.save(PUB / "brand/signature.png", optimize=True)
    print("signature", img.size)


def og() -> None:
    im = Image.open(RAW / "7.webp").convert("RGB")
    w, h = im.size
    th = int(w * 630 / 1200)
    top = (h - th) // 2
    im.crop((0, top, w, top + th)).resize((1200, 630), Image.LANCZOS).save(
        PUB / "og-image.jpg", quality=86, optimize=True)


if __name__ == "__main__":
    PUB.mkdir(exist_ok=True)
    bear()
    signature()
    og()
    print("brand assets ok")
