#!/usr/bin/env python3
"""Puts the narration (narrate.py) on the screen recording.

  python3 mix.py recording.mov times.json [out.mp4]

times.json maps each step (see vo/lines.json) to the second in the recording where its line should start,
e.g. {"launch": 0.5, "signup": 6.0, ...}. Steps left out are skipped. A line that would overlap the next one is
moved later and the clash is reported, so the times can be adjusted. The recording's own sound is kept, quieter.
"""
import json, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    video, times = Path(sys.argv[1]), json.loads(Path(sys.argv[2]).read_text())
    out = Path(sys.argv[3]) if len(sys.argv) > 3 else video.with_name(video.stem + "-narrated.mp4")
    lines = [l for l in json.loads((ROOT / "vo/lines.json").read_text()) if l["step"] in times]
    lines.sort(key=lambda l: times[l["step"]])
    starts, free = [], 0.0
    for l in lines:
        start = max(float(times[l["step"]]), free)
        if start > times[l["step"]] + 0.05:
            print(f"  {l['step']}: moved from {times[l['step']]:.1f}s to {start:.1f}s (previous line still speaking)")
        starts.append(start)
        free = start + l["seconds"] + 0.3
    inputs = ["-i", str(video)]
    filters = []
    for i, (l, start) in enumerate(zip(lines, starts), start=1):
        inputs += ["-i", str(ROOT / "vo" / l["file"])]
        ms = int(start * 1000)
        filters.append(f"[{i}:a]adelay={ms}|{ms},aformat=channel_layouts=stereo[v{i}]")
    has_audio = bool(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index",
                                     "-of", "csv=p=0", str(video)], capture_output=True, text=True).stdout.strip())
    voices = "".join(f"[v{i}]" for i in range(1, len(lines) + 1))
    if has_audio:
        filters.append(f"[0:a]volume=0.25,aformat=channel_layouts=stereo[bg]")
        filters.append(f"[bg]{voices}amix=inputs={len(lines) + 1}:duration=first:normalize=0[a]")
    else:
        filters.append(f"{voices}amix=inputs={len(lines)}:normalize=0,apad[a]")
    cmd = ["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", ";".join(filters),
           "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-shortest", str(out)]
    subprocess.run(cmd, check=True)
    print(f"→ {out}")


if __name__ == "__main__":
    main()
