"""Generate the CC-Swiper application icons (plumbob mark on ivory).

Run: python scripts/generate_icons.py
Requires Pillow (PIL).
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ICONS = ROOT / "icons"

IVORY = (247, 245, 240, 255)
PLUMBOB = (53, 106, 39, 255)
PLUMBOB_LIGHT = (77, 138, 53, 255)
HIGHLIGHT = (213, 237, 131, 255)


def render(size: int) -> Image.Image:
    scale = 4
    canvas = size * scale
    img = Image.new("RGBA", (canvas, canvas), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    radius = canvas // 5
    draw.rounded_rectangle(
        (0, 0, canvas - 1, canvas - 1), radius=radius, fill=IVORY, outline=PLUMBOB, width=max(1, canvas // 28)
    )

    cx, cy = canvas / 2, canvas / 2
    top = canvas * 0.14
    mid_low = canvas * 0.86
    half_w = canvas * 0.27
    waist_y = canvas * 0.58

    # Plumbob: two stacked diamonds sharing the waist line.
    draw.polygon([(cx, top), (cx + half_w, waist_y), (cx, mid_low), (cx - half_w, waist_y)], fill=PLUMBOB)
    draw.polygon([(cx, top), (cx + half_w, waist_y), (cx, waist_y)], fill=PLUMBOB_LIGHT)
    facet = canvas * 0.085
    draw.polygon(
        [(cx - facet, top + facet * 1.3), (cx, top + facet * 0.15), (cx - facet * 0.15, top + facet * 1.5)],
        fill=HIGHLIGHT,
    )

    return img.resize((size, size), Image.LANCZOS)


def main() -> None:
    ICONS.mkdir(parents=True, exist_ok=True)
    sizes = {
        "32x32.png": 32,
        "128x128.png": 128,
        "128x128@2x.png": 256,
        "icon-512.png": 512,
    }
    for name, size in sizes.items():
        render(size).save(ICONS / name)

    ico_sizes = [16, 24, 32, 48, 64, 128, 256]
    base = render(256)
    base.save(ICONS / "icon.ico", format="ICO", sizes=[(s, s) for s in ico_sizes])
    print("Icons written to", ICONS)


if __name__ == "__main__":
    main()
