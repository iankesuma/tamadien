from PIL import Image, ImageDraw, ImageFont
import pathlib, math

res = pathlib.Path(r'C:\Users\lenovo\Projects\tamadien\client\android\app\src\main\res')
FONT_B = r'C:\Windows\Fonts\arialbd.ttf'

def egg_sprite(size):
    S = 32
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    def R(x, y, w, h, c): d.rectangle([x, y, x + w - 1, y + h - 1], fill=c)
    # egg body
    R(11, 4, 10, 3, '#f3ebd8')
    R(9, 7, 14, 5, '#f3ebd8')
    R(8, 12, 16, 8, '#f3ebd8')
    R(10, 20, 12, 3, '#f3ebd8')
    R(12, 23, 8, 2, '#e8dcc8')
    # highlight
    R(11, 8, 4, 4, '#fffdf7')
    # face
    R(13, 13, 2, 2, '#243028')
    R(18, 13, 2, 2, '#243028')
    R(15, 17, 3, 1, '#243028')
    # theme dots
    R(10, 17, 2, 2, '#35c79c')
    R(21, 18, 2, 2, '#f2a93b')
    return im.resize((size, size), Image.NEAREST)

def rounded_bg(size, color='#0d201b', radius_ratio=0.22):
    im = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    r = int(size * radius_ratio)
    d.rounded_rectangle([0, 0, size - 1, size - 1], radius=r, fill=color)
    return im

densities = {'mdpi': (48, 108), 'hdpi': (72, 162), 'xhdpi': (96, 216), 'xxhdpi': (144, 324), 'xxxhdpi': (192, 432)}
for name, (icon_px, fg_px) in densities.items():
    folder = res / f'mipmap-{name}'
    folder.mkdir(parents=True, exist_ok=True)
    bg = rounded_bg(icon_px)
    egg = egg_sprite(int(icon_px * 0.72))
    bg.alpha_composite(egg, ((icon_px - egg.width) // 2, (icon_px - egg.height) // 2))
    bg.save(folder / 'ic_launcher.png')
    # round icon: circular mask
    mask = Image.new('L', (icon_px, icon_px), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, icon_px - 1, icon_px - 1], fill=255)
    rnd = Image.new('RGBA', (icon_px, icon_px), (0, 0, 0, 0))
    rnd.paste(bg, (0, 0), mask)
    rnd.save(folder / 'ic_launcher_round.png')
    # adaptive foreground (transparent, safe zone)
    fg = Image.new('RGBA', (fg_px, fg_px), (0, 0, 0, 0))
    e2 = egg_sprite(int(fg_px * 0.56))
    fg.alpha_composite(e2, ((fg_px - e2.width) // 2, (fg_px - e2.height) // 2))
    fg.save(folder / 'ic_launcher_foreground.png')

# background colour for adaptive icon
(res / 'values' / 'ic_launcher_background.xml').write_text(
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0D201B</color>\n</resources>\n',
    encoding='utf-8')

# colours referenced by styles.xml
(res / 'values' / 'colors.xml').write_text(
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
    '    <color name="colorPrimary">#0D201B</color>\n'
    '    <color name="colorPrimaryDark">#08150F</color>\n'
    '    <color name="colorAccent">#35C79C</color>\n</resources>\n',
    encoding='utf-8')

def make_splash(w, h, path):
    im = Image.new('RGB', (w, h))
    d = ImageDraw.Draw(im)
    stops = [(0.0, (93, 162, 222)), (0.62, (127, 176, 105)), (1.0, (74, 80, 55))]
    for y in range(h):
        t = y / max(1, h - 1)
        for i in range(len(stops) - 1):
            a, ca = stops[i]; b, cb = stops[i + 1]
            if a <= t <= b:
                k = (t - a) / (b - a)
                c = tuple(int(ca[j] + (cb[j] - ca[j]) * k) for j in range(3))
                d.line([(0, y), (w, y)], fill=c)
                break
    egg = egg_sprite(int(min(w, h) * 0.42))
    im.paste(egg, ((w - egg.width) // 2, int(h * 0.32) - egg.height // 2), egg)
    try:
        f1 = ImageFont.truetype(FONT_B, int(min(w, h) * 0.085))
        f2 = ImageFont.truetype(FONT_B, int(min(w, h) * 0.032))
    except Exception:
        f1 = f2 = ImageFont.load_default()
    title = 'TAMADIEN'
    sub = 'TELURNYA IMAN'
    tw = d.textbbox((0, 0), title, font=f1)
    d.text(((w - (tw[2] - tw[0])) / 2, h * 0.56), title, font=f1, fill='#fffdf7')
    sw = d.textbbox((0, 0), sub, font=f2)
    d.text(((w - (sw[2] - sw[0])) / 2, h * 0.66), sub, font=f2, fill='#f6f1e3')
    im.save(path)

make_splash(1280, 1920, res / 'drawable' / 'splash.png')
make_splash(1920, 1280, res / 'drawable-land-hdpi' / 'splash.png')
for folder, size in [('drawable-port-mdpi', (320, 480)), ('drawable-port-hdpi', (480, 800)), ('drawable-port-xhdpi', (720, 1280)), ('drawable-port-xxhdpi', (960, 1600)), ('drawable-port-xxxhdpi', (1280, 1920))]:
    make_splash(size[0], size[1], res / folder / 'splash.png')
for folder, size in [('drawable-land-mdpi', (480, 320)), ('drawable-land-xhdpi', (800, 480)), ('drawable-land-xxhdpi', (1280, 720)), ('drawable-land-xxxhdpi', (1600, 960))]:
    make_splash(size[0], size[1], res / folder / 'splash.png')

print('icons + splash generated')
