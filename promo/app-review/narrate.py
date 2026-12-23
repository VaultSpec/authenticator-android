#!/usr/bin/env python3
"""Narration for the App Review screen recording of VaultSpec Pass for iPhone: one ElevenLabs clip per step.

Key: ELEVENLABS_API_KEY in the environment or promo/.env (never printed). Clips are cached in vo/ by text hash;
vo/lines.json lists each step's file and duration. mix.py places them on the recording.
"""
import hashlib, json, os, subprocess, sys, urllib.error, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "vo"
VOICE_ID = os.environ.get("ELEVENLABS_VOICE_ID", "nPczCjzI2devNBz1zQrb")  # "Brian", as in the other videos
MODEL_ID = "eleven_multilingual_v2"

# One line per step of the recording, in order. Plain and factual: this is for App Review.
LINES = [
    ("launch",   "This is VaultSpec Pass, an end-to-end encrypted password manager. We open the app and sign in with the review account."),
    ("code",     "VaultSpec emails a six-digit code to confirm it's you. We enter it to finish signing in."),
    ("vault",    "The vault opens. Items are encrypted on this iPhone before they sync."),
    ("login",    "Now we add a login. Typing a name suggests known websites, and the generator creates a strong password."),
    ("faceid",   "AutoFill unlocks the vault with Face ID. When it's off, Pass explains where to turn it on, in Settings."),
    ("autofill", "Back in Safari, Pass offers the saved login above the keyboard. One Face ID check, and it fills the username and password."),
    ("card",     "Pass stores cards too. The card's network and bank logos are shown automatically."),
    ("codes",    "The Codes tab shows two-factor codes for accounts that use them."),
    ("generator","The Generator creates strong passwords, usernames and PINs."),
    ("delete",   "To delete the account, open Settings and tap Delete Account. This opens the VaultSpec account deletion page."),
    ("confirm",  "We enter the account's email, and VaultSpec emails a link. Opening it and confirming deletes the account and all of its data."),
    ("end",      "Signing out returns the app to its start screen. That's VaultSpec Pass."),
]


def api_key():
    key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    env = ROOT.parent / ".env"
    if not key and env.exists():
        for line in env.read_text().splitlines():
            name, _, value = line.strip().partition("=")
            if name.strip().removeprefix("export ").strip() == "ELEVENLABS_API_KEY":
                key = value.strip().strip("\"'")
    return key or None


def duration(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                         capture_output=True, text=True, check=True).stdout
    return float(out.strip())


def main():
    key = api_key()
    OUT.mkdir(exist_ok=True)
    lines = []
    for i, (step, text) in enumerate(LINES):
        tag = hashlib.sha256(f"{VOICE_ID}|{MODEL_ID}|{text}".encode()).hexdigest()[:10]
        path = OUT / f"{i:02d}_{step}_{tag}.mp3"
        if not path.exists():
            if not key:
                sys.exit("No ElevenLabs key: set ELEVENLABS_API_KEY or add it to promo/.env")
            request = urllib.request.Request(
                f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE_ID}?output_format=mp3_44100_128",
                data=json.dumps({"text": text, "model_id": MODEL_ID,
                                 "voice_settings": {"stability": 0.5, "similarity_boost": 0.8, "style": 0.1}}).encode(),
                headers={"xi-api-key": key, "Content-Type": "application/json", "Accept": "audio/mpeg"},
            )
            try:
                with urllib.request.urlopen(request, timeout=120) as response:
                    path.write_bytes(response.read())
            except urllib.error.HTTPError as e:
                sys.exit(f"ElevenLabs returned {e.code} for {step}: {e.read().decode(errors='replace')[:300]}")
        lines.append({"step": step, "text": text, "file": path.name, "seconds": round(duration(path), 2)})
        print(f"{i:02d} {step:<9} {lines[-1]['seconds']:5.1f}s")
    (OUT / "lines.json").write_text(json.dumps(lines, indent=1))
    # All lines back to back with a short gap, to listen to the whole script
    listen = OUT / "all-lines.txt"
    listen.write_text("".join(f"file '{l['file']}'\nfile 'gap.mp3'\n" for l in lines))
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono", "-t", "0.6",
                    "-c:a", "libmp3lame", str(OUT / "gap.mp3")], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(listen),
                    "-c:a", "libmp3lame", "-b:a", "160k", str(ROOT / "narration-preview.mp3")], check=True)
    print(f"total {sum(l['seconds'] for l in lines):.0f}s → narration-preview.mp3")


if __name__ == "__main__":
    main()
