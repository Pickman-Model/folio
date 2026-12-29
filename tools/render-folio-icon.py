#!/usr/bin/env python3
"""Rasterize the Folio silhouette icon to PNG, ICO, and ICNS. Transparent background."""
from __future__ import annotations

import io
import struct
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
ICONS = ROOT / "icons"
BUILD = ROOT / "desktop" / "build"


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(len(a)))


def draw_pixel_book(size: int) -> Image.Image:
    """Hand-placed pixels so 16×16 and 24×24 stay a readable open-book silhouette."""
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    leather = (92, 32, 44, 255)
    leather_d = (58, 20, 28, 255)
    page = (246, 238, 222, 255)
    page_d = (226, 210, 182, 255)
    gold = (214, 164, 68, 255)
    gold_d = (176, 124, 40, 255)
    # Open book, tilted by stepping rows. Coordinates are for 16; scale up for 24.
    s = size / 16

    def rect(x0, y0, x1, y1, fill):
        d.rectangle([round(x0 * s), round(y0 * s), round(x1 * s) - 1, round(y1 * s) - 1], fill=fill)

    # left cover / page
    rect(1, 4, 8, 14, leather)
    rect(2, 5, 7, 13, page)
    # right cover / page
    rect(8, 3, 15, 13, leather)
    rect(9, 4, 14, 12, page)
    # spine
    rect(7, 4, 9, 13, leather_d)
    # ribbon
    rect(11, 1, 13, 8, gold)
    rect(11, 1, 13, 2, gold_d)
    if size >= 24:
        rect(3, 7, 6, 8, page_d)
        rect(10, 6, 13, 7, page_d)
    return img


def draw_folio(size: int) -> Image.Image:
    if size <= 24:
        return draw_pixel_book(size)
    scale = 4 if size <= 64 else 2
    canvas = size * scale
    img = Image.new("RGBA", (canvas, canvas), (0, 0, 0, 0))
    layer = Image.new("RGBA", (canvas, canvas), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    tiny = size <= 32

    def p(x, y):
        # book space 0..512, then padded into the square canvas
        pad = canvas * (0.02 if tiny else 0.06)
        s = (canvas - 2 * pad) / 512
        return pad + x * s, pad + y * s + canvas * (0.0 if tiny else 0.02)

    def poly(pts, fill):
        d.polygon([p(x, y) for x, y in pts], fill=fill)

    # shadow only at larger sizes; at 16–32 it muddies the silhouette
    if not tiny:
        shadow = Image.new("RGBA", (canvas, canvas), (0, 0, 0, 0))
        sd = ImageDraw.Draw(shadow)
        sd.ellipse(
            [canvas * 0.18, canvas * 0.72, canvas * 0.84, canvas * 0.90],
            fill=(42, 24, 16, 70),
        )
        shadow = shadow.filter(ImageFilter.GaussianBlur(radius=max(2, canvas // 40)))
        img = Image.alpha_composite(img, shadow)

    leather_l = (74, 28, 38, 255)
    leather_r = (92, 36, 48, 255)
    leather_edge = (48, 18, 26, 255)
    page_block_l = (214, 196, 162, 255)
    page_block_r = (226, 210, 180, 255)
    page_l = (244, 236, 220, 255)
    page_r = (250, 244, 232, 255)
    spine = (42, 18, 24, 255)
    gold = (201, 154, 74, 255)
    gold_hi = (232, 196, 118, 255)
    ribbon = (196, 142, 52, 255)
    ribbon_hi = (224, 178, 90, 255)

    # covers
    poly([(70, 108), (236, 86), (248, 102), (248, 392), (236, 408), (70, 386)], leather_l)
    poly([(442, 108), (276, 86), (264, 102), (264, 392), (276, 408), (442, 386)], leather_r)
    # cover inner edge
    poly([(86, 122), (232, 104), (240, 114), (240, 384), (232, 394), (86, 376)], leather_edge)
    poly([(426, 122), (280, 104), (272, 114), (272, 384), (280, 394), (426, 376)], leather_edge)

    # page blocks
    poly([(96, 128), (232, 112), (240, 122), (240, 378), (232, 388), (96, 372)], page_block_l)
    poly([(416, 128), (280, 112), (272, 122), (272, 378), (280, 388), (416, 372)], page_block_r)

    # open leaves
    poly([(108, 136), (230, 122), (238, 132), (238, 370), (230, 380), (108, 366)], page_l)
    poly([(404, 136), (282, 122), (274, 132), (274, 370), (282, 380), (404, 366)], page_r)

    # page rules only when large enough to read
    if size >= 48:
        rule = ImageDraw.Draw(layer)
        col = (196, 176, 140, 150)
        for y in (188, 214, 240, 266):
            rule.line([p(132, y), p(214, y - 4)], fill=col, width=max(2, canvas // 180))
            rule.line([p(298, y - 4), p(380, y)], fill=col, width=max(2, canvas // 180))

    # spine
    poly([(240, 96), (272, 96), (272, 400), (240, 400)], spine)
    poly([(250, 104), (262, 104), (262, 392), (250, 392)], gold)

    # ribbon: thicker at tiny sizes so it still reads as a bookmark
    if tiny:
        poly([(292, 70), (340, 70), (340, 258), (316, 230), (292, 258)], ribbon)
        poly([(292, 70), (340, 70), (340, 88), (292, 88)], ribbon_hi)
    else:
        poly([(300, 78), (332, 78), (332, 248), (316, 228), (300, 248)], ribbon)
        poly([(300, 78), (332, 78), (332, 90), (300, 90)], ribbon_hi)

    # rotate the book so the silhouette is clearly not a square tile
    rotated = layer.rotate(-14 if tiny else -16, resample=Image.Resampling.BICUBIC, expand=False)
    img = Image.alpha_composite(img, rotated)
    if scale != 1:
        img = img.resize((size, size), Image.Resampling.LANCZOS)
    return img


def write_png(path: Path, size: int):
    path.parent.mkdir(parents=True, exist_ok=True)
    draw_folio(size).save(path, "PNG")


def write_ico(path: Path, sizes=(16, 24, 32, 48, 64, 128, 256)):
    images = [draw_folio(s) for s in sizes]
    # Pillow can write multi-size ICO from the largest image plus sizes=...
    images[-1].save(path, format="ICO", sizes=[(s, s) for s in sizes])


def png_bytes(im: Image.Image) -> bytes:
    buf = io.BytesIO()
    im.save(buf, format="PNG")
    return buf.getvalue()


def write_icns(path: Path):
    # PNG-based ICNS types commonly used by macOS.
    mapping = {
        b"icp4": 16,
        b"icp5": 32,
        b"icp6": 64,
        b"ic07": 128,
        b"ic08": 256,
        b"ic09": 512,
        b"ic10": 1024,
        b"ic11": 32,
        b"ic12": 64,
        b"ic13": 256,
        b"ic14": 512,
    }
    chunks = []
    for ostype, size in mapping.items():
        data = png_bytes(draw_folio(size))
        chunks.append(ostype + struct.pack(">I", 8 + len(data)) + data)
    body = b"".join(chunks)
    path.write_bytes(b"icns" + struct.pack(">I", 8 + len(body)) + body)


def write_preview(path: Path):
    sizes = [16, 24, 32, 48, 64, 128, 256]
    pad = 24
    cell = 280
    sheet = Image.new("RGBA", (pad * 2 + cell * 3, pad * 2 + cell * 3), (230, 227, 219, 255))
    draw = ImageDraw.Draw(sheet)
    # checker + dark + warm tiles
    backgrounds = [
        ((230, 227, 219, 255), None),
        ((28, 26, 24, 255), None),
        ((255, 255, 255, 255), (210, 210, 210, 255)),
    ]
    icon = draw_folio(256)
    for i, (bg, check) in enumerate(backgrounds):
        x0 = pad + (i % 3) * cell
        y0 = pad
        tile = Image.new("RGBA", (cell - 16, cell - 16), bg)
        if check:
            td = ImageDraw.Draw(tile)
            step = 16
            for y in range(0, tile.height, step):
                for x in range(0, tile.width, step):
                    if (x // step + y // step) % 2 == 0:
                        td.rectangle([x, y, x + step, y + step], fill=check)
        placed = icon.resize((220, 220), Image.Resampling.LANCZOS)
        tile.alpha_composite(placed, ((tile.width - 220) // 2, (tile.height - 220) // 2))
        sheet.paste(tile, (x0, y0))
    # size ramp
    x = pad
    y = pad + cell + 20
    ramp = Image.new("RGBA", (sheet.width - pad * 2, 220), (247, 244, 238, 255))
    rx = 16
    for s in sizes:
        small = draw_folio(s)
        ramp.alpha_composite(small, (rx, (220 - s) // 2))
        rx += s + 18
    sheet.paste(ramp, (pad, y))
    # large hero
    hero_bg = Image.new("RGBA", (sheet.width - pad * 2, cell - 8), (230, 227, 219, 255))
    hero = draw_folio(256)
    hero_bg.alpha_composite(hero, ((hero_bg.width - 256) // 2, (hero_bg.height - 256) // 2))
    sheet.paste(hero_bg, (pad, pad + cell * 2 - 8))
    path.parent.mkdir(parents=True, exist_ok=True)
    sheet.convert("RGB").save(path, "PNG")


def main():
    ICONS.mkdir(exist_ok=True)
    BUILD.mkdir(exist_ok=True)
    for size, name in (
        (16, "icon-16.png"),
        (24, "icon-24.png"),
        (32, "icon-32.png"),
        (180, "icon-180.png"),
        (192, "icon-192.png"),
        (256, "icon-256.png"),
        (512, "icon-512.png"),
    ):
        write_png(ICONS / name, size)
    write_png(ICONS / "icon-maskable-512.png", 512)
    write_ico(ICONS / "favicon.ico")
    write_ico(BUILD / "icon.ico")
    write_png(BUILD / "icon-mac.png", 1024)
    write_icns(BUILD / "icon.icns")
    preview = Path("/opt/cursor/artifacts/folio-icon-preview.png")
    try:
        write_preview(preview)
    except OSError:
        write_preview(ROOT / "icons" / "icon-preview.png")
    # also keep a repo-local preview the PR can mention if artifacts aren't served
    write_preview(Path("/tmp/folio-icon-preview.png"))
    print("wrote folio icons")


if __name__ == "__main__":
    main()
