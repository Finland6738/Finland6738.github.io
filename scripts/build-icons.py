"""Build a tiny Material Symbols Rounded subset for the site.

Usage:
    python scripts/build-icons.py "C:/path/Material_Symbols_Outlined,Material_Symbols_Rounded,Material_Symbols_Sharp.zip"

Reads the icon names from src/data/icons.json, keeps only those glyphs,
pins GRAD=0 and opsz=24, keeps the FILL (0..1) and wght (300..600) axes so the
site can animate them, and writes:
    public/fonts/material-symbols-rounded.woff2
    src/data/icon-codepoints.json   (name -> codepoint, used by <Icon />)

Icons are rendered by codepoint (no ligatures), so the font stays small.
Requires: fonttools, brotli.
"""
import io
import json
import sys
import zipfile
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parent.parent
FONT_IN_ZIP = "Material_Symbols_Rounded/MaterialSymbolsRounded-VariableFont_FILL,GRAD,opsz,wght.ttf"


def main(zip_path: str) -> None:
    names = json.loads((ROOT / "src/data/icons.json").read_text(encoding="utf-8"))
    data = zipfile.ZipFile(zip_path).read(FONT_IN_ZIP)
    font = TTFont(io.BytesIO(data))

    inv: dict[str, int] = {}
    for cp, glyph in font.getBestCmap().items():
        inv.setdefault(glyph, cp)
    missing = [n for n in names if n not in inv]
    if missing:
        sys.exit(f"Unknown icon names: {missing}")
    codepoints = {n: inv[n] for n in sorted(set(names))}

    opts = subset.Options()
    opts.layout_features = []
    opts.flavor = "woff2"
    opts.name_IDs = ["*"]
    sub = subset.Subsetter(opts)
    sub.populate(unicodes=list(codepoints.values()))
    sub.subset(font)
    font = instancer.instantiateVariableFont(
        font, {"GRAD": 0, "opsz": 24, "wght": (300, 600)}
    )

    out = ROOT / "public/fonts/material-symbols-rounded.woff2"
    out.parent.mkdir(parents=True, exist_ok=True)
    font.flavor = "woff2"
    font.save(out)
    (ROOT / "src/data/icon-codepoints.json").write_text(
        json.dumps(codepoints, indent=1) + "\n", encoding="utf-8"
    )
    print(f"{len(codepoints)} icons -> {out} ({out.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
