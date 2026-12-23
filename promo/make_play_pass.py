#!/usr/bin/env python3
"""Google Play listing graphics for VaultSpec Pass (com.vaultspec.pass).

  python promo/make_play_pass.py

Reads the emulator captures in promo/play-pass/raw/ (debug build, demo vault, 1080×2424) and writes to
promo/play-pass/:
  icon-512.png              512×512 app icon (Google applies the rounded mask itself)
  feature-graphic.png       1024×500
  phone/01-….png …          1440×2560 (9:16) phone screenshots, 24-bit PNG without alpha
  alt-text.txt              caption and alt text for every screenshot

Google's rules for the screenshots: text no more than 20% of the image (here it stays in the top 18%), no
"best", "#1", "free", "new" or calls to action, no other store's badge, no notifications in the status bar.
Needs Pillow and NumPy.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent / "play-pass"
RAW = ROOT / "raw"
FONT = RAW / "SchibstedGrotesk-Variable.ttf"

INK = (11, 11, 14)
EMBER, PINK = (255, 75, 31), (255, 45, 120)
WHITE, MUTED = (250, 250, 252), (168, 168, 178)

W, H = 1440, 2560
TEXT_LIMIT = int(H * 0.18)            # Google allows 20%
SCREEN_W, SCREEN_TOP = 1100, 560      # the phone runs off the bottom edge
BAR = 128                             # status bar height in the 1080-wide captures

# Order matters: the first two do most of the converting.
SHOTS = [
    dict(raw="home", eyebrow="VaultSpec Pass", title="Every login,\none private vault",
         alt="VaultSpec Pass vault with favourite logins and their one-time codes, ready to copy with a tap"),
    dict(raw="autofill", eyebrow="AutoFill", title="Sign in straight\nfrom your keyboard",
         alt="A website sign-in form with a VaultSpec Pass suggestion shown above the keyboard"),
    dict(raw="detail", eyebrow="Passwords, passkeys, 2FA", title="All it takes to\nsign in, in one place",
         alt="A login with username, hidden password, a live one-time code, the website and a saved passkey"),
    dict(raw="codes", eyebrow="Two-factor codes", title="Your 2FA codes,\nbuilt right in",
         alt="One-time codes for five accounts with countdown rings, no separate authenticator app needed"),
    dict(raw="gen", eyebrow="Generator", title="Strong passwords\nin a single tap",
         alt="Password generator showing a strong 20-character password with length and character options"),
    dict(raw="settings_crypto", eyebrow="Post-quantum encryption", title="Locked on your phone\nbefore it syncs",
         alt="Encryption settings: AES-256-GCM, X-Wing and ML-DSA-65, with the vault key fingerprint"),
    dict(raw="new", eyebrow="More than passwords", title="Cards, IDs, notes,\nkeys and more",
         alt="New item menu with logins, passwords, secure notes, codes, API keys, cards, bank accounts and IDs"),
    dict(raw="home_dark", eyebrow="Light or dark", title="Easy on the eyes,\nday or night",
         alt="The VaultSpec Pass vault in the dark theme"),
]


def font(weight, size):
    f = ImageFont.truetype(str(FONT), size)
    f.set_variation_by_name(weight)
    return f


def gradient(w, h, a=EMBER, b=PINK):
    t = np.linspace(0, 1, w)[None, :, None]
    row = (np.array(a) * (1 - t) + np.array(b) * t).astype(np.uint8)
    return Image.fromarray(np.repeat(row, h, axis=0), "RGB")


def gradient_text(img, xy, text, fnt, anchor="la"):
    """Text filled with the ember-to-pink brand gradient."""
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).text(xy, text, font=fnt, fill=255, anchor=anchor)
    box = mask.getbbox()
    if not box:
        return
    fill = gradient(box[2] - box[0], box[3] - box[1])
    img.paste(fill, box[:2], mask.crop(box))


def backdrop(w, h, glows):
    """Ink with soft ember and pink glows: [(cx, cy, radius, colour, strength), …] in fractions of the size."""
    base = np.full((h, w, 3), INK, dtype=np.float32)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    for cx, cy, r, colour, k in glows:
        d = np.sqrt((xx - cx * w) ** 2 + (yy - cy * h) ** 2) / (r * max(w, h))
        a = (np.clip(1 - d, 0, 1) ** 2.2 * k)[..., None]
        base = base * (1 - a) + np.array(colour, np.float32) * a
    noise = np.random.default_rng(7).normal(0, 1.6, base.shape)    # a little grain stops banding
    return Image.fromarray(np.clip(base + noise, 0, 255).astype(np.uint8), "RGB")


def clean_status_bar(shot):
    """Replaces the emulator's status bar with a plain one: 9:41, Wi-Fi, full signal and battery, no icons."""
    w = shot.width
    bg = shot.getpixel((300, 16))
    ink = (245, 245, 247) if sum(bg) / 3 < 128 else (20, 20, 24)
    d = ImageDraw.Draw(shot)
    d.rectangle((0, 0, w, BAR), fill=bg)
    cy = 70
    d.text((58, cy), "9:41", font=font("SemiBold", 42), fill=ink, anchor="lm")
    x = w - 60 - 58
    d.rounded_rectangle((x, cy - 16, x + 54, cy + 16), radius=8, outline=ink, width=3)
    d.rounded_rectangle((x + 5, cy - 11, x + 49, cy + 11), radius=4, fill=ink)
    d.rectangle((x + 55, cy - 6, x + 59, cy + 6), fill=ink)
    bx = x - 78
    for i, hgt in enumerate((10, 17, 24, 31)):
        d.rounded_rectangle((bx + i * 12, cy + 15 - hgt, bx + i * 12 + 8, cy + 15), radius=2, fill=ink)
    wx, wy = bx - 36, cy + 13
    for r in (32, 21, 10):
        d.arc((wx - r, wy - r, wx + r, wy + r), 225, 315, fill=ink, width=6)
    return shot


def clean_omnibox(shot):
    """The browser capture used a throwaway local certificate, so Chrome showed a red warning icon in the
    address bar. Draws the ordinary padlock-style site icon in its place."""
    bg = shot.getpixel((190, 176))
    d = ImageDraw.Draw(shot)
    d.ellipse((136, 183, 200, 247), fill=bg)
    ink = (60, 64, 72)
    d.rounded_rectangle((153, 211, 183, 236), radius=4, fill=ink)
    d.arc((158, 192, 178, 220), 180, 360, fill=ink, width=5)
    return shot


def phone(shot, width):
    """The screen with rounded corners inside a slim dark bezel, as RGBA."""
    sh = round(shot.height * width / shot.width)
    screen = shot.resize((width, sh), Image.LANCZOS)
    bezel, radius = max(6, round(width * 0.0145)), round(width * 0.08)
    out = Image.new("RGBA", (width + bezel * 2, sh + bezel * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(out)
    d.rounded_rectangle((0, 0, out.width - 1, out.height - 1), radius=radius + bezel, fill=(6, 6, 8, 255))
    d.rounded_rectangle((1, 1, out.width - 2, out.height - 2), radius=radius + bezel, outline=(58, 58, 66, 255), width=3)
    mask = Image.new("L", (width * 2, sh * 2), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, width * 2 - 1, sh * 2 - 1), radius=radius * 2, fill=255)
    out.paste(screen, (bezel, bezel), mask.resize((width, sh), Image.LANCZOS))
    # punch-hole camera
    cx, cy, r = out.width // 2, bezel + round(width * 0.047), max(4, round(width * 0.0136))
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(0, 0, 0, 255))
    return out


def drop_shadow(img, layer, xy, blur=46, alpha=200, dy=30):
    a = layer.split()[3].point(lambda v: v * alpha // 255)
    sh = Image.new("RGBA", layer.size, (0, 0, 0, 0))
    sh.putalpha(a)
    pad = blur * 3
    canvas = Image.new("RGBA", (layer.width + pad * 2, layer.height + pad * 2), (0, 0, 0, 0))
    canvas.paste(sh, (pad, pad))
    canvas = canvas.filter(ImageFilter.GaussianBlur(blur))
    img.paste(canvas, (xy[0] - pad, xy[1] - pad + dy), canvas)


def load(name):
    shot = clean_status_bar(Image.open(RAW / f"{name}.png").convert("RGB"))
    return clean_omnibox(shot) if name == "autofill" else shot


def screenshot(spec, i):
    flip = i % 2 == 0
    img = backdrop(W, H, [
        (0.85 if flip else 0.15, 0.30, 0.62, EMBER, 0.42),
        (0.15 if flip else 0.85, 0.78, 0.70, PINK, 0.34),
        (0.50, 1.05, 0.55, (120, 20, 60), 0.5),
    ])
    d = ImageDraw.Draw(img)

    gradient_text(img, (W / 2, 112), spec["eyebrow"].upper(), font("Bold", 44), anchor="mm")
    lines = spec["title"].split("\n")
    size = 112
    while size > 70 and max(d.textlength(l, font=font("ExtraBold", size)) for l in lines) > W - 160:
        size -= 2
    fnt, lead = font("ExtraBold", size), int(size * 1.06)
    y = 176
    for line in lines:
        d.text((W / 2, y), line, font=fnt, fill=WHITE, anchor="ma")
        y += lead
    text_bottom = y - lead + size
    assert text_bottom <= TEXT_LIMIT, f"{spec['raw']}: caption reaches {text_bottom}px, limit {TEXT_LIMIT}"

    ph = phone(load(spec["raw"]), SCREEN_W)
    x = (W - ph.width) // 2
    drop_shadow(img, ph, (x, SCREEN_TOP))
    img.paste(ph, (x, SCREEN_TOP), ph)
    return img.convert("RGB")


def icon():
    src = Image.open(RAW / "vaultspec-pass-icon-1024.png").convert("RGB")
    return src.resize((512, 512), Image.LANCZOS)


def feature_graphic():
    fw, fh = 1024, 500
    img = backdrop(fw, fh, [(0.78, 0.45, 0.55, EMBER, 0.55), (1.0, 1.0, 0.5, PINK, 0.5), (0.05, 0.0, 0.4, (90, 20, 50), 0.5)])
    # Phone on the right, tilted a little and cropped by the bottom edge
    ph = phone(load("home"), 300).rotate(-7, resample=Image.BICUBIC, expand=True)
    px, py = 690, 48
    drop_shadow(img, ph, (px, py), blur=24, dy=14)
    img.paste(ph, (px, py), ph)

    d = ImageDraw.Draw(img)
    mark = Image.open(RAW / "vaultspec-pass-icon-rounded-1024.png").convert("RGBA").resize((84, 84), Image.LANCZOS)
    img.paste(mark, (72, 70), mark)
    d.text((72, 236), "VaultSpec Pass", font=font("ExtraBold", 64), fill=WHITE, anchor="ls")
    d.text((72, 292), "Passwords, passkeys and 2FA codes.", font=font("Medium", 29), fill=(222, 222, 230), anchor="ls")
    gradient_text(img, (72, 336), "Post-quantum encrypted.", font("Bold", 29), anchor="ls")
    d.text((72, 420), "Open source  ·  End-to-end encrypted  ·  Syncs everywhere", font=font("Medium", 19), fill=MUTED, anchor="ls")
    return img


def main():
    out = ROOT / "phone"
    out.mkdir(parents=True, exist_ok=True)
    for old in out.glob("*.png"):
        old.unlink()
    icon().save(ROOT / "icon-512.png", optimize=True)
    feature_graphic().save(ROOT / "feature-graphic.png", optimize=True)
    notes = []
    for i, spec in enumerate(SHOTS, start=1):
        img = screenshot(spec, i)
        slug = "-".join("".join(c.lower() if c.isalnum() else " " for c in spec["title"]).split())
        path = out / f"{i:02d}-{slug}.png"
        img.save(path, optimize=True)
        assert len(spec["alt"]) <= 140, f"alt text too long ({len(spec['alt'])}): {spec['alt']}"
        notes.append(f"{path.name}\n  caption: {spec['eyebrow']}: {spec['title'].replace(chr(10), ' ')}\n"
                     f"  alt ({len(spec['alt'])}): {spec['alt']}\n")
        print(path.name, img.size)
    (ROOT / "alt-text.txt").write_text("\n".join(notes))


if __name__ == "__main__":
    main()
