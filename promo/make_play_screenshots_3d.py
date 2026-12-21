#!/usr/bin/env python3
"""Google Play listing graphics for VaultSpec Authenticator, in the 3D style of the App Store set.

  python promo/make_play_screenshots_3d.py

Reads captures of the app with demo data from promo/play/raw/ (1080×2424, status bar in SystemUI demo mode)
and writes to promo/play/listing/:
  icon-512.png           the app icon, the same as on iOS (Google applies the rounded mask itself)
  feature-graphic.png    1024×500
  phone/01-….png …       1440×2560 (9:16), 24-bit PNG without alpha
  alt-text.txt           alt text for every image

Reuses the backdrop and 3D device code of the App Store renderer (auth-ios marketing/appstore/source/
render_store.py) with an Android front: punch-hole camera instead of the Dynamic Island, flatter corners.
Google's rules: text no more than 20% of the image (here the top 17%), no "best", "#1", "free", "new" or
calls to action, no other store's badge, no notifications in the status bar. Needs Pillow and NumPy.
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
RAW, OUT = ROOT / "play" / "raw", ROOT / "play" / "listing"
IOS = Path("/Volumes/Projects/auth-ios")
RENDERER = IOS / "marketing/appstore/source/render_store.py"
APP_ICON = IOS / "VaultSpec/Assets.xcassets/AppIcon.appiconset/AppIcon.png"

# Load the shared part of the App Store renderer (everything above its layouts) with an Android device face
source = RENDERER.read_text()
shared = source[: source.index("def main():")]
island = '''    if kind == "phone":
        iw, ih, top = sw * 0.286, sw * 0.084, sw * 0.025
        cx = W / 2
        d.rounded_rectangle([cx - iw / 2, ring + bezel + top, cx + iw / 2, ring + bezel + top + ih], ih / 2, fill=(0, 0, 0, 255))
'''
punch_hole = '''    if kind == "phone":
        r, cx, cy = sw * 0.021, W / 2, ring + bezel + sw * 0.065
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(0, 0, 0, 255))
'''
assert island in shared, "renderer changed: Dynamic Island block not found"
shared = shared.replace(island, punch_hole).replace("int(sw * 0.125)", "int(sw * 0.085)")
ns = {"__name__": "renderer"}
sys.argv = [str(RENDERER), "", str(OUT)]
exec(compile(shared, str(RENDERER), "exec"), ns)
backdrop, place, badges, font, SS = ns["backdrop"], ns["place"], ns["badges"], ns["font"], ns["SS"]
rounded_mask, Image, ImageDraw = ns["rounded_mask"], ns["Image"], ns["ImageDraw"]

W, H = 1440, 2560
SKY, WHITE, MUTED = (90, 170, 255), (255, 255, 255), (178, 190, 220)
GREEN, BLUE, AMBER, VIOLET = (52, 211, 153), (10, 132, 255), (255, 176, 32), (167, 139, 250)

# Order matters: the first two do most of the converting. Yaw alternates so the set reads as a sequence.
SHOTS = [
    dict(raw="home", name="01-secure-2fa-codes", eyebrow="VaultSpec Authenticator",
         title="Secure 2FA codes at a glance", badges=[("Live countdown", BLUE), ("Tap to copy", GREEN), ("Works offline", VIOLET)],
         alt="Two-factor codes for VaultSpec Pass, Google, GitHub and Proton, each with a live countdown ring"),
    dict(raw="cloud", name="02-encrypted-cloud-backup", eyebrow="Cloud backup",
         title="Encrypted backup and sync", badges=[("AES-256-GCM", GREEN), ("Automatic", BLUE), ("Across devices", VIOLET)],
         alt="Cloud backup settings with auto-backup and auto-sync on, encrypted on the device with the vault password"),
    dict(raw="hidden", name="03-hide-codes", eyebrow="Privacy",
         title="Hide codes until you tap", badges=[("Tap to reveal", BLUE), ("Blocks screenshots", GREEN)],
         alt="Account list with every code hidden behind dots and an eye button to reveal it"),
    dict(raw="security", name="04-fingerprint-unlock", eyebrow="Security",
         title="Fingerprint unlock & auto-lock", badges=[("Fingerprint or face", BLUE), ("Auto-lock", AMBER)],
         alt="Settings with biometric unlock, auto-lock, screenshot blocking, tap to reveal and a password reminder"),
    dict(raw="unlock", name="05-zero-knowledge", eyebrow="Zero knowledge",
         title="Only you can open your vault", badges=[("Your vault password", GREEN), ("We can't read your codes", AMBER)],
         alt="The locked vault asking for the vault password"),
    dict(raw="setup", name="06-restore-any-phone", eyebrow="Switch phones",
         title="Restore on any phone", badges=[("Backup file", BLUE), ("VaultSpec Cloud", GREEN), ("Another device", VIOLET)],
         alt="Create your vault screen with options to restore from a backup file, VaultSpec Cloud or another device"),
    dict(raw="home_light", second="home_black", name="07-themes", eyebrow="Appearance",
         title="Light, dark & pitch black", badges=[("System theme", BLUE), ("AMOLED black", VIOLET)],
         alt="The code list on two phones, one in the light theme and one in the pitch black theme"),
    dict(raw="approval", name="08-approve-sign-ins", eyebrow="VaultSpec Pass",
         title="Approve sign-ins with a tap", badges=[("Match the number", BLUE), ("Deny if it isn't you", AMBER)],
         alt="A request to sign in to VaultSpec Pass on the web, with three numbers to choose from and a Deny button"),
]


def load(name):
    """The capture with its status bar redrawn: the clock clear of the rounded corner, one Wi-Fi icon."""
    shot = Image.open(RAW / f"{name}.png").convert("RGB")
    w, bar = shot.width, 130
    ink = (20, 20, 24) if sum(shot.getpixel((w // 2, bar))) / 3 > 128 else (245, 245, 247)
    # The backdrop changes smoothly, so filling each row across the icons leaves no visible edge
    d = ImageDraw.Draw(shot)
    for x0, x1 in ((0, 110), (780, 1030)):
        for y in range(bar):
            a, b = shot.getpixel((x0 or x1, y)), shot.getpixel((x1, y))
            for x in range(x0, x1):
                t = (x - x0) / (x1 - x0)
                d.point((x, y), tuple(round(p + (q - p) * t) for p, q in zip(a, b)))
    cy = 70
    d.text((62, cy), "9:41", font=font("semibold", 42 / SS), fill=ink, anchor="lm")
    x = w - 118
    d.rounded_rectangle((x, cy - 16, x + 54, cy + 16), radius=8, outline=ink, width=3)
    d.rounded_rectangle((x + 5, cy - 11, x + 49, cy + 11), radius=4, fill=ink)
    d.rectangle((x + 55, cy - 6, x + 59, cy + 6), fill=ink)
    bx = x - 66
    for i, h in enumerate((10, 17, 24, 31)):
        d.rounded_rectangle((bx + i * 12, cy + 15 - h, bx + i * 12 + 8, cy + 15), radius=2, fill=ink)
    wx, wy = bx - 42, cy + 13
    for r in (32, 21, 10):
        d.arc((wx - r, wy - r, wx + r, wy + r), 225, 315, fill=ink, width=6)
    return shot


def header(canvas, eyebrow, title, items):
    """Eyebrow, a one-line headline sized to fit and a badge row, all within the top ~17% of the image."""
    d = ImageDraw.Draw(canvas)
    w = canvas.size[0]
    small = font("semibold", 30)
    text, spacing = eyebrow.upper(), 5 * SS
    widths = [d.textlength(ch, font=small) for ch in text]
    x = (w - sum(widths) - spacing * (len(text) - 1)) / 2
    for ch, cw in zip(text, widths):
        d.text((x, 120 * SS), ch, font=small, fill=SKY)
        x += cw + spacing
    size = 100
    while size > 64 and d.textlength(title, font=font("bold", size)) > 1320 * SS:
        size -= 2
    big = font("bold", size)
    d.text(((w - d.textlength(title, font=big)) / 2, 172 * SS), title, font=big, fill=WHITE)
    badges(canvas, items, 318, scale=1.0)


def feature_graphic():
    fw, fh = 1024, 500
    canvas = backdrop(fw * SS, fh * SS, glow=(0.76, 0.5))
    place(canvas, load("home"), "phone", 800, 330, 620, yaw=-20, pitch=7, roll=-4)
    size = 88 * SS
    mark = Image.open(APP_ICON).convert("RGB").resize((size, size), Image.LANCZOS)
    canvas.paste(mark, (64 * SS, 78 * SS), rounded_mask((size, size), int(size * 0.225)))
    d = ImageDraw.Draw(canvas)
    d.text((64 * SS, 252 * SS), "VaultSpec", font=font("bold", 62), fill=WHITE, anchor="ls")
    d.text((64 * SS, 316 * SS), "Authenticator", font=font("bold", 62), fill=WHITE, anchor="ls")
    d.text((64 * SS, 368 * SS), "Two-factor codes, encrypted on your phone.", font=font("medium", 24), fill=MUTED, anchor="ls")
    return canvas.convert("RGB").resize((fw, fh), Image.LANCZOS)


def main():
    phone = OUT / "phone"
    phone.mkdir(parents=True, exist_ok=True)
    Image.open(APP_ICON).convert("RGB").resize((512, 512), Image.LANCZOS).save(OUT / "icon-512.png", optimize=True)
    feature_graphic().save(OUT / "feature-graphic.png", optimize=True)
    notes = ["feature-graphic.png\n  VaultSpec Authenticator: two-factor codes, encrypted on your phone\n"]
    for i, spec in enumerate(SHOTS):
        canvas = backdrop(W * SS, H * SS, glow=(0.5, 0.66))
        header(canvas, spec["eyebrow"], spec["title"], spec["badges"])
        tilt = 1 if i % 2 else -1
        if "second" in spec:
            place(canvas, load(spec["second"]), "phone", 1010, 1560, 1640, yaw=-18, pitch=7, roll=-3)
            place(canvas, load(spec["raw"]), "phone", 470, 1640, 1640, yaw=18, pitch=7, roll=3, glow=False)
        else:
            place(canvas, load(spec["raw"]), "phone", 720, 1560, 1980, yaw=17 * tilt, pitch=7, roll=3 * tilt)
        img = canvas.convert("RGB").resize((W, H), Image.LANCZOS)
        img.save(phone / f"{spec['name']}.png", optimize=True)
        assert len(spec["alt"]) <= 140, f"alt text too long: {spec['alt']}"
        notes.append(f"{spec['name']}.png\n  {spec['alt']}\n")
        print(spec["name"], img.size)
    (OUT / "alt-text.txt").write_text("\n".join(notes))


if __name__ == "__main__":
    main()
