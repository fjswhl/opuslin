"""Build the small manual keyboard bank with FFmpeg. Optional argument: directory of original MP3s.

Salamander Grand Piano v3, Alexander Holm (CC BY 3.0, https://creativecommons.org/licenses/by/3.0/).
The v10 layer is trimmed, downmixed, levelled, faded and encoded for instant playback.
"""
from array import array
from pathlib import Path
import subprocess
import sys
from urllib.request import urlopen

bank = bytearray()
for i in range(15):
    name = ("C" if i % 2 == 0 else "Fs") + str(1 + i // 2) + "v10.mp3"
    source = (Path(sys.argv[1]) / name).read_bytes() if len(sys.argv) > 1 else urlopen(
        "https://tambien.github.io/Piano/audio/" + name, timeout=45).read()
    ffmpeg = ["ffmpeg", "-loglevel", "error"]
    pcm = ["-ar", "24000", "-ac", "1", "-f", "f32le"]
    data = array("f", subprocess.check_output(ffmpeg + ["-i", "-"] + pcm + ["-"], input=source))
    peak = max(map(abs, data))
    start = max(0, next(j for j, x in enumerate(data) if abs(x) > peak / 100) - 48)
    length = min(6, 7 - i * .38, (len(data) - start) / 24000)
    filters = f"volume={0.9/peak},afade=t=out:st={length-.65}:d=0.6"
    mp3 = subprocess.check_output(ffmpeg + pcm + ["-i", "-", "-af", filters, "-b:a", "48k",
        "-codec:a", "libmp3lame", "-f", "mp3", "-"], input=data[start:start+round(length*24000)].tobytes())
    # Each sample decodes independently. No cue-point offsets or codec delays to share.
    bank.extend(len(mp3).to_bytes(4, "little"))
    bank.extend(mp3)

path = Path(__file__).resolve().parents[1] / "src/assets/salamander-keys.bin"
path.write_bytes(bank)
print(path.name, len(bank), "bytes")
