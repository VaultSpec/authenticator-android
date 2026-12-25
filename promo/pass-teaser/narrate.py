#!/usr/bin/env python3
"""Narration for the VaultSpec Pass teaser: one ElevenLabs request per line, with character timings.

Key: ELEVENLABS_API_KEY in the environment, or promo/.env. Output is cached in public/vo by text hash,
and public/vo/lines.json lists each line's file, duration and word timings for the Remotion composition.
"""
import base64, hashlib, json, os, sys, urllib.request, urllib.error
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "public/vo"
VOICE_ID = os.environ.get("ELEVENLABS_VOICE_ID", "nPczCjzI2devNBz1zQrb")  # "Brian", as in the Authenticator video
MODEL_ID = "eleven_multilingual_v2"

LINE_SETS = {
    "teaser": {
        "open":    "Your passwords. Your passkeys. Your two-factor codes.",
        "vault":   "One vault, sealed on your device before anything leaves it.",
        "name":    "This is VaultSpec Pass.",
        "phones":  "Built for iPhone. And for Android.",
        "codes":   "One-time codes, right next to your logins.",
        "gen":     "Strong passwords, in a tap.",
        "dark":    "Light or dark, it feels at home.",
        "crypto":  "Post-quantum encryption. Zero knowledge. Only you can read it.",
        "outro":   "VaultSpec Pass, for iOS and Android. Coming soon.",
    },
    # The Mac SSH agent teaser: SSHTeaser.tsx.
    "ssh": {
        "open":   "Your SSH keys live in a file. Anyone who copies it becomes you.",
        "move":   "Move them into VaultSpec Pass.",
        "agent":  "A built-in SSH agent. ssh, git and GitHub just work.",
        "setup":  "Set it up in one click.",
        "ask":    "When anything reaches for a key, Pass asks you first.",
        "agents": "One touch, and you're through.",
        "sign":   "Every commit, signed.",
        "never":  "And the private key never leaves Pass.",
        "outro":  "VaultSpec Pass. Now on Mac.",
        "release": "Download it today. Open source, signed, and notarized by Apple. iPhone and Android are on their way.",
    },
    # The post-quantum explainer: PQExplainer.tsx.
    "pq": {
        "open":    "Everything you keep online is locked with math.",
        "today":   "Today's locks, like RSA and elliptic curves, rest on problems an ordinary computer would need billions of years to solve.",
        "quantum": "Quantum computers work differently. Their qubits use superposition and interference to find hidden patterns.",
        "shor":    "In 1994, Peter Shor showed that a large enough quantum computer could break those problems. Not in billions of years. In days.",
        "harvest": "Machines that big don't exist yet. But attackers can harvest encrypted data today, and decrypt it later.",
        "pq":      "Post-quantum cryptography is the fix: new locks, built on math that quantum computers can't shortcut.",
        "lattice": "Most are built on lattices. Find one secret point in a grid with hundreds of dimensions, hidden under noise. No known algorithm, classical or quantum, does it fast.",
        "nist":    "In 2024, NIST made them standards. ML-KEM, to agree on keys. And ML-DSA, for signatures.",
        "hybrid":  "The safest design is hybrid. Pair the new lock with a proven classic one, so an attacker has to break both.",
        "pass":    "That's how VaultSpec Pass protects your vault. X-Wing pairs ML-KEM with a classic elliptic curve to guard your keys. ML-DSA signs. And AES-256 seals every item.",
        "outro":   "Safe today. Safe tomorrow. VaultSpec Pass.",
        "visit":   "Visit vaultspec dot me.",
    },
    # The 11 February 2027 launch, for people and for businesses: LaunchTeaser.tsx.
    "ad": {
        "meet":   "Meet Maya. She looks after a team of twelve.",
        "sheet":  "Their passwords live in a spreadsheet.",
        "chat":   "They get pasted into chats.",
        "bank":   "The new designer can open the company bank account.",
        "left":   "And Sam, who left in June, still has every password.",
        "better": "There's a better way.",
        "name":   "This is VaultSpec Pass.",
        "teams":  "Give each team its own vault.",
        "need":   "People open what they need, and nothing else.",
        "admin":  "Set the rules, and see what changed.",
        "leave":  "When someone leaves, their access ends.",
        "dev":    "Developers get a built-in SSH agent.",
        "ask":    "Git, GitHub, even AI coding agents. They all have to ask you first.",
        "home":   "And it's there for you at home, too.",
        "items":  "Passwords, passkeys, cards, notes and two-factor codes, on every device you own.",
        "sealed": "And even we can't read any of it.",
        "quantum": "It's ready for quantum computers, too.",
        "both":   "For your business, and for you.",
        "date":   "February eleventh.",
        "bye":    "VaultSpec Pass.",
    },
    "launch": {
        "open":   "Your passwords. Your passkeys. Your two-factor codes.",
        "vault":  "One vault, sealed on your device before anything leaves it.",
        "name":   "This is VaultSpec Pass.",
        "you":    "Free for you, on every device you own.",
        "team":   "And ready for your whole team.",
        "share":  "Share a vault, not a password in a chat.",
        "invite": "Invite people.",
        "rules":  "Set the rules.",
        "log":    "See what changed.",
        "sealed": "And even we can't read any of it.",
        "both":   "For you, and for your business.",
        "date":   "February eleventh.",
        "bye":    "VaultSpec Pass.",
    },
}


def api_key():
    key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    env = ROOT.parent / ".env"
    if not key and env.exists():
        for line in env.read_text().splitlines():
            name, _, value = line.partition("=")
            if name.strip().removeprefix("export ").strip() == "ELEVENLABS_API_KEY":
                key = value.strip().strip("\"'")
    return key or None


def words(alignment):
    """Groups character timings into words: [{w, start, end}]."""
    out, cur, start, end = [], "", None, None
    for ch, s, e in zip(alignment["characters"], alignment["character_start_times_seconds"], alignment["character_end_times_seconds"]):
        if ch.isspace():
            if cur: out.append({"w": cur, "start": start, "end": end})
            cur, start = "", None
            continue
        if start is None: start = s
        cur += ch; end = e
    if cur: out.append({"w": cur, "start": start, "end": end})
    return out


def main():
    """`narrate.py` for the teaser (public/vo/lines.json), `narrate.py ssh` for the SSH teaser (public/vo/ssh.json),
    `narrate.py pq` for the post-quantum explainer (public/vo/pq.json), `narrate.py launch` for the launch teaser (public/vo/launch.json)."""
    which = sys.argv[1] if len(sys.argv) > 1 else "teaser"
    OUT.mkdir(parents=True, exist_ok=True)
    key = api_key()
    manifest = {}
    for name, text in LINE_SETS[which].items():
        tag = hashlib.sha256(f"{VOICE_ID}|{MODEL_ID}|{text}".encode()).hexdigest()[:10]
        prefix = "" if which == "teaser" else f"{which}_"
        mp3, meta = OUT / f"{prefix}{name}_{tag}.mp3", OUT / f"{prefix}{name}_{tag}.json"
        if not (mp3.exists() and meta.exists()):
            if not key: sys.exit("No ElevenLabs key: set ELEVENLABS_API_KEY or promo/.env")
            req = urllib.request.Request(
                f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE_ID}/with-timestamps?output_format=mp3_44100_128",
                data=json.dumps({"text": text, "model_id": MODEL_ID,
                                 "voice_settings": {"stability": 0.4, "similarity_boost": 0.8, "style": 0.3}}).encode(),
                headers={"xi-api-key": key, "Content-Type": "application/json"})
            try:
                with urllib.request.urlopen(req, timeout=120) as r: body = json.load(r)
            except urllib.error.HTTPError as e:
                sys.exit(f"ElevenLabs returned {e.code} for {name}: {e.read().decode(errors='replace')[:300]}")
            mp3.write_bytes(base64.b64decode(body["audio_base64"]))
            meta.write_text(json.dumps(body["alignment"]))
        al = json.loads(meta.read_text())
        w = words(al)
        manifest[name] = {"file": f"vo/{mp3.name}", "text": text, "duration": w[-1]["end"] if w else 0, "words": w}
        print(f"{name:7s} {manifest[name]['duration']:.2f}s  {text}")
    (OUT / ("lines.json" if which == "teaser" else f"{which}.json")).write_text(json.dumps(manifest, indent=1))


if __name__ == "__main__":
    main()
