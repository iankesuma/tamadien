"""Aset listing Play Store: ikon 512 dan feature graphic 1024x500."""
from PIL import Image, ImageDraw, ImageFont
import pathlib

OUT = pathlib.Path(r'C:\Users\lenovo\Documents\Tamadien\playstore')
OUT.mkdir(parents=True, exist_ok=True)

BG = (13, 32, 27)
DEEP = (9, 24, 20)
GREEN = (53, 199, 156)
CREAM = (253, 246, 233)
AMBER = (242, 169, 59)
SHELL = (245, 236, 214)
SHELL_DK = (214, 199, 168)
INK = (27, 42, 36)

FONT_BOLD = r'C:\Windows\Fonts\segoeuib.ttf'
FONT_REG = r'C:\Windows\Fonts\segoeui.ttf'


def px_block(d, x, y, w, h, s, c):
    d.rectangle([x * s, y * s, (x + w) * s - 1, (y + h) * s - 1], fill=c)


def egg(size, bg, with_chick=True):
    """Telur pixel 16x16 diperbesar ke `size`."""
    s = size // 16
    im = Image.new('RGB', (size, size), bg)
    d = ImageDraw.Draw(im)
    # cangkang
    shape = [
        (6, 3, 4, 1), (5, 4, 6, 1), (4, 5, 8, 1), (3, 6, 10, 1),
        (3, 7, 10, 1), (3, 8, 10, 1), (3, 9, 10, 1), (4, 10, 8, 1),
        (5, 11, 6, 1), (6, 12, 4, 1),
    ]
    for (x, y, w, h) in shape:
        px_block(d, x, y, w, h, s, SHELL)
    # bayangan kanan
    for (x, y, w, h) in [(12, 6, 1, 4), (11, 10, 1, 1), (10, 11, 1, 1)]:
        px_block(d, x, y, w, h, s, SHELL_DK)
    # retak di atas
    px_block(d, 8, 3, 1, 1, s, SHELL_DK)
    px_block(d, 9, 4, 1, 1, s, SHELL_DK)
    # mata + paruh anak ayam
    if with_chick:
        px_block(d, 5, 6, 2, 2, s, INK)
        px_block(d, 9, 6, 2, 2, s, INK)
        px_block(d, 5, 6, 1, 1, s, CREAM)
        px_block(d, 9, 6, 1, 1, s, CREAM)
        px_block(d, 7, 8, 2, 1, s, AMBER)
        px_block(d, 4, 9, 1, 1, s, (240, 190, 180))  # pipi
        px_block(d, 11, 9, 1, 1, s, (240, 190, 180))
    return im


# ---------- ikon 512 (tanpa sudut membulat: Play yang memotong) ----------
icon = egg(512, BG)
d = ImageDraw.Draw(icon)
# cincin aksen tipis supaya tidak terlihat kosong di tepi
d.rectangle([0, 0, 511, 511], outline=(20, 49, 41), width=16)
icon.save(OUT / 'icon-512.png')

# ---------- feature graphic 1024x500 ----------
fg = Image.new('RGB', (1024, 500), BG)
d = ImageDraw.Draw(fg)
for y in range(500):
    t = y / 500
    c = (int(DEEP[0] + (BG[0] - DEEP[0]) * t), int(DEEP[1] + (BG[1] - DEEP[1]) * t), int(DEEP[2] + (BG[2] - DEEP[2]) * t))
    d.line([(0, y), (1023, y)], fill=c)
# glow
d.ellipse([600, -260, 1160, 300], fill=(17, 44, 37))
d.ellipse([-120, 250, 420, 700], fill=(15, 38, 32))

# telur besar di kiri
egg_img = egg(330, BG)
fg.paste(egg_img, (70, 90))
# alas telur
d.rounded_rectangle([90, 410, 380, 432], radius=11, fill=(26, 61, 51))

# judul
title_font = ImageFont.truetype(FONT_BOLD, 92)
sub_font = ImageFont.truetype(FONT_BOLD, 40)
small_font = ImageFont.truetype(FONT_REG, 27)
d.text((430, 118), 'Tamadien', font=title_font, fill=CREAM)
d.text((434, 222), 'Telurnya Iman', font=sub_font, fill=GREEN)
d.text((434, 288), 'Hewan peliharaan tumbuh dari amal harian', font=small_font, fill=(219, 233, 226))
d.text((434, 322), 'yang diverifikasi orang tua.', font=small_font, fill=(219, 233, 226))

# chip
chips = [('Tanpa iklan', GREEN), ('100 karakter', AMBER), ('9 mini-game', (231, 127, 146))]
x = 434
for label, color in chips:
    w = d.textlength(label, font=small_font) + 34
    d.rounded_rectangle([x, 372, x + w, 414], radius=21, fill=(26, 61, 51), outline=color, width=2)
    d.text((x + 17, 382), label, font=small_font, fill=color)
    x += w + 12

fg.save(OUT / 'feature-1024x500.png')
print('ok', [p.name for p in sorted(OUT.glob('*.png'))])
