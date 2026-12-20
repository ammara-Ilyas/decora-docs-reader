"""Generate the flat-color app icon and Android launch assets (requires Pillow)."""

from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
RES = ROOT / "android/app/src/main/res"
TEAL = "#00474B"
AQUA = "#A0E9E9"
ACCENT = "#00A8A8"
WHITE = "#FFFFFF"
SCALE = 4


def render(width, height, kind):
    # Draw at a higher resolution to keep small launcher icons crisp.
    im = Image.new("RGBA", (width * SCALE, height * SCALE), (0, 0, 0, 0))
    draw = ImageDraw.Draw(im)

    def rect(box, fill, radius=0):
        box = tuple(round(v * SCALE) for v in box)
        draw.rounded_rectangle(box, radius=round(radius * SCALE), fill=fill)

    def polygon(points, fill):
        draw.polygon([(round(x * SCALE), round(y * SCALE)) for x, y in points], fill=fill)

    if kind == "splash":
        draw.rectangle((0, 0, width * SCALE, height * SCALE), fill=AQUA)
        size = min(width, height) * 0.40
    else:
        size = min(width, height)
    x, y = (width - size) / 2, (height - size) / 2

    if kind == "round":
        draw.ellipse((0, 0, width * SCALE - 1, height * SCALE - 1), fill=TEAL)
    elif kind in ("icon", "splash"):
        rect((x, y, x + size, y + size), TEAL, size * 0.22)
    elif kind == "legacy":
        draw.rectangle((0, 0, width * SCALE, height * SCALE), fill=TEAL)

    # Adaptive icons are masked by Android; keep the mark within its safe zone.
    factor = 0.66 if kind == "foreground" else 1
    x += size * (1 - factor) / 2
    y += size * (1 - factor) / 2
    size *= factor
    rect((x + size * .25, y + size * .20, x + size * .75, y + size * .82), WHITE, size * .065)
    polygon([(x + size * .57, y + size * .20), (x + size * .75, y + size * .38),
             (x + size * .57, y + size * .38)], AQUA)
    for i, length in enumerate((.36, .36, .36, .27)):
        top = y + size * (.44 + i * .082)
        rect((x + size * .32, top, x + size * (.32 + length), top + size * .033), ACCENT, size * .0165)
    return im.resize((width, height), Image.Resampling.LANCZOS)


render(1254, 1254, "icon").save(ROOT / "src/assets/pdf-reader-app-icon.png")
render(941, 1672, "splash").save(ROOT / "src/assets/pdf-reader-splash.png")
for path in RES.glob("**/splash.png"):
    with Image.open(path) as original:
        width, height = original.size
    render(width, height, "splash").save(path)
for folder in RES.glob("mipmap-*"):
    for path in folder.glob("ic_launcher*.png"):
        with Image.open(path) as original:
            width, height = original.size
        kind = {"ic_launcher.png": "legacy", "ic_launcher_round.png": "round",
                "ic_launcher_foreground.png": "foreground"}[path.name]
        render(width, height, kind).save(path)
