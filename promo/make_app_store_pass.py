#!/usr/bin/env python3
"""App Store screenshots for VaultSpec Pass on iPhone and iPad (com.vaultspec.pass).

  python promo/make_app_store_pass.py

Reads the simulator captures in promo/app-store-pass/raw/ (debug build launched with -demo, dark appearance,
status bar set to 9:41) and writes to promo/app-store-pass/:
  iphone/01-….png …   1320×2868, the 6.9" iPhone size App Store Connect asks for (scaled down for smaller phones)
  ipad/01-….png …     2064×2752, the 13" iPad size
  alt-text.txt        caption for every screenshot
Same look as the Google Play set (make_play_pass.py). 24-bit PNG without alpha, as App Store Connect wants.
"""
from pathlib import Path

from PIL import Image, ImageDraw

from make_play_pass import EMBER, PINK, WHITE, backdrop, drop_shadow, font, gradient_text

ROOT = Path(__file__).resolve().parent / "app-store-pass"
RAW = ROOT / "raw"

# Captions lead with the phrases people search for: the App Store reads the text in screenshots too.
IPHONE = [
    dict(raw="iphone-home", eyebrow="Password manager", title="Every login,\none private vault"),
    dict(raw="iphone-item", eyebrow="Passwords · Passkeys · 2FA", title="All it takes to\nsign in, in one place"),
    dict(raw="iphone-codes", eyebrow="2FA authenticator", title="Two-factor codes,\nbuilt right in"),
    dict(raw="iphone-generator", eyebrow="Password generator", title="Strong passwords\nin a single tap"),
    dict(raw="iphone-new", eyebrow="Cards · Notes · SSH keys", title="More than\npasswords"),
]
IPAD = [
    dict(raw="ipad-item", eyebrow="Password manager", title="Your whole vault,\nat full size"),
    dict(raw="ipad-home", eyebrow="Vaults and sharing", title="Personal, work\nand family vaults"),
    dict(raw="ipad-codes", eyebrow="2FA authenticator", title="Two-factor codes,\nbuilt right in"),
    dict(raw="ipad-generator", eyebrow="Password generator", title="Strong passwords\nin a single tap"),
]


def device(shot, width, radius_frac, bezel_frac):
    """The screen with rounded corners inside a slim dark bezel, as RGBA."""
    sh = round(shot.height * width / shot.width)
    screen = shot.resize((width, sh), Image.LANCZOS)
    bezel, radius = max(8, round(width * bezel_frac)), round(width * radius_frac)
    out = Image.new("RGBA", (width + bezel * 2, sh + bezel * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(out)
    d.rounded_rectangle((0, 0, out.width - 1, out.height - 1), radius=radius + bezel, fill=(6, 6, 8, 255))
    d.rounded_rectangle((1, 1, out.width - 2, out.height - 2), radius=radius + bezel, outline=(58, 58, 66, 255), width=3)
    mask = Image.new("L", (width * 2, sh * 2), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, width * 2 - 1, sh * 2 - 1), radius=radius * 2, fill=255)
    out.paste(screen, (bezel, bezel), mask.resize((width, sh), Image.LANCZOS))
    return out


def island(layer, width, bezel_frac):
    """The iPhone's Dynamic Island, which simulator captures leave out."""
    bezel = max(8, round(width * bezel_frac))
    w, h = round(width * 0.285), round(width * 0.083)
    cx, top = layer.width // 2, bezel + round(width * 0.025)
    ImageDraw.Draw(layer).rounded_rectangle((cx - w // 2, top, cx + w // 2, top + h), radius=h // 2, fill=(0, 0, 0, 255))
    return layer


def compose(spec, i, size, screen_w, screen_top, caption_top, eyebrow_px, title_px, ipad):
    W, H = size
    flip = i % 2 == 0
    img = backdrop(W, H, [
        (0.85 if flip else 0.15, 0.30, 0.62, EMBER, 0.42),
        (0.15 if flip else 0.85, 0.78, 0.70, PINK, 0.34),
        (0.50, 1.05, 0.55, (120, 20, 60), 0.5),
    ])
    d = ImageDraw.Draw(img)
    gradient_text(img, (W / 2, caption_top), spec["eyebrow"].upper(), font("Bold", eyebrow_px), anchor="mm")
    lines = spec["title"].split("\n")
    size_px = title_px
    while max(d.textlength(l, font=font("ExtraBold", size_px)) for l in lines) > W - 160:
        size_px -= 2
    fnt, lead = font("ExtraBold", size_px), int(size_px * 1.06)
    y = caption_top + eyebrow_px * 1.5
    for line in lines:
        d.text((W / 2, y), line, font=fnt, fill=WHITE, anchor="ma")
        y += lead
    assert y - lead + size_px < screen_top - 40, f"{spec['raw']}: caption runs into the device"

    shot = Image.open(RAW / f"{spec['raw']}.png").convert("RGB")
    if ipad:
        dev = device(shot, screen_w, 0.03, 0.022)
    else:
        dev = island(device(shot, screen_w, 0.135, 0.03), screen_w, 0.03)
    x = (W - dev.width) // 2
    drop_shadow(img, dev, (x, screen_top))
    img.paste(dev, (x, screen_top), dev)
    return img.convert("RGB")


def main():
    notes = []
    for folder, specs, args in [
        ("iphone", IPHONE, dict(size=(1320, 2868), screen_w=1000, screen_top=640, caption_top=150,
                                eyebrow_px=46, title_px=112, ipad=False)),
        ("ipad", IPAD, dict(size=(2064, 2752), screen_w=1640, screen_top=560, caption_top=140,
                            eyebrow_px=46, title_px=118, ipad=True)),
    ]:
        out = ROOT / folder
        out.mkdir(parents=True, exist_ok=True)
        for old in out.glob("*.png"):
            old.unlink()
        for i, spec in enumerate(specs):
            name = f"{i + 1:02d}-{spec['raw'].split('-', 1)[1]}.png"
            compose(spec, i, **args).save(out / name, optimize=True)
            notes.append(f"{folder}/{name}: {spec['eyebrow']}: {spec['title'].replace(chr(10), ' ')}")
    (ROOT / "alt-text.txt").write_text("\n".join(notes) + "\n")
    print("\n".join(notes))


if __name__ == "__main__":
    main()


# ── Product page header (App Store Connect › Header and Search Results › Header) ──
# Wide art behind the top of the product page. The page crops it differently in portrait and landscape, so the
# name and line sit in the middle third and the devices only frame them.

def header(W, H):
    img = backdrop(W, H, [
        (0.18, 0.35, 0.55, EMBER, 0.50),
        (0.82, 0.70, 0.60, PINK, 0.42),
        (0.50, 1.10, 0.45, (120, 20, 60), 0.55),
    ])
    k = H / 2950
    # iPad on the left, iPhone on the right, both running off the bottom edge
    ipad = device(Image.open(RAW / "ipad-item.png").convert("RGB"), round(1500 * k), 0.03, 0.022)
    ipad = ipad.rotate(0, expand=True)
    phone = island(device(Image.open(RAW / "iphone-codes.png").convert("RGB"), round(820 * k), 0.135, 0.03),
                   round(820 * k), 0.03)
    for layer, x, y in [(ipad, round(W * 0.03), round(H * 0.30)), (phone, round(W * 0.80) - phone.width // 2, round(H * 0.22))]:
        drop_shadow(img, layer, (x, y), blur=round(60 * k), dy=round(40 * k))
        img.paste(layer, (x, y), layer)

    d = ImageDraw.Draw(img)
    cx = W // 2
    icon = Image.open(RAW / "icon.png").convert("RGBA").resize((round(380 * k),) * 2, Image.LANCZOS)
    mask = Image.new("L", (icon.width * 4, icon.height * 4), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, mask.width - 1, mask.height - 1), radius=round(mask.width * 0.225), fill=255)
    icon.putalpha(mask.resize(icon.size, Image.LANCZOS))
    iy = round(H * 0.20)
    drop_shadow(img, icon, (cx - icon.width // 2, iy), blur=round(40 * k), dy=round(24 * k))
    img.paste(icon, (cx - icon.width // 2, iy), icon)
    y = iy + icon.height + round(120 * k)
    d.text((cx, y), "VaultSpec Pass", font=font("ExtraBold", round(250 * k)), fill=WHITE, anchor="ma")
    y += round(320 * k)
    gradient_text(img, (cx, y), "Save passwords, passkeys & 2FA", font("Bold", round(118 * k)), anchor="ma")
    y += round(190 * k)
    d.text((cx, y), "Post-quantum encrypted · Open source", font=font("Medium", round(84 * k)), fill=(200, 200, 210), anchor="ma")
    return img.convert("RGB")


def headers():
    for w, h in [(5244, 2950), (3840, 1646)]:
        header(w, h).save(ROOT / f"header-{w}x{h}.png", optimize=True)
        print(f"header-{w}x{h}.png")


if __name__ == "__main__":
    headers()


# ── Search results asset: shown small in search, so big type, two phones, little else ──

def search_art(W=5244, H=2950):
    img = backdrop(W, H, [
        (0.20, 0.30, 0.60, EMBER, 0.55),
        (0.85, 0.80, 0.60, PINK, 0.45),
    ])
    k = H / 2950
    d = ImageDraw.Draw(img)
    x0 = round(W * 0.07)
    icon = Image.open(RAW / "icon.png").convert("RGBA").resize((round(460 * k),) * 2, Image.LANCZOS)
    mask = Image.new("L", (icon.width * 4, icon.height * 4), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, mask.width - 1, mask.height - 1), radius=round(mask.width * 0.225), fill=255)
    icon.putalpha(mask.resize(icon.size, Image.LANCZOS))
    iy = round(H * 0.17)
    drop_shadow(img, icon, (x0, iy), blur=round(40 * k), dy=round(24 * k))
    img.paste(icon, (x0, iy), icon)
    y = iy + icon.height + round(130 * k)
    for line in ["Passwords,", "passkeys & 2FA"]:
        d.text((x0, y), line, font=font("ExtraBold", round(300 * k)), fill=WHITE)
        y += round(340 * k)
    y += round(60 * k)
    gradient_text(img, (x0, y), "In one encrypted vault", font("Bold", round(160 * k)), anchor="la")

    for raw, cx, top, rot in [("iphone-home", 0.66, 0.16, 4), ("iphone-codes", 0.86, 0.10, -4)]:
        ph = island(device(Image.open(RAW / f"{raw}.png").convert("RGB"), round(1180 * k), 0.135, 0.03), round(1180 * k), 0.03)
        ph = ph.rotate(rot, resample=Image.BICUBIC, expand=True)
        x, yy = round(W * cx) - ph.width // 2, round(H * top)
        drop_shadow(img, ph, (x, yy), blur=round(70 * k), dy=round(50 * k))
        img.paste(ph, (x, yy), ph)
    return img.convert("RGB")


if __name__ == "__main__":
    search_art().save(ROOT / "search-5244x2950.png", optimize=True)
    print("search-5244x2950.png")
