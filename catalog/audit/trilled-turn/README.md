# C. P. E. Bach · Trilled turns in H. 286

In [the D major sonata](https://opuslin.uk/#albums/c-p-e-bach-e22c90387d6f), the [source engraving by Ole V. Villumsen, IMSLP #815069](https://imslp.org/wiki/Keyboard_Sonata_in_D_major,_H.286_(Bach,_Carl_Philipp_Emanuel)#IMSLP815069) pairs a prall and a turn six times. The MusicXML uses two symbols on each note. The [Complete Works introduction, table 2 on PDF page 9](https://cpebach.org/pdfs/introductions/I-6-4-Intro.pdf#page=9) illustrates the trilled turn after its upper preparation. In all six passages the upper note already sounds. The host plays the principal, upper neighbour, principal, lower neighbour and principal. The previous reader stopped after the first three attacks.

The [Chrome reproduction](before.json) and [corrected exports](local.json) test movements I (measures 52 and 83), II (18 and 19) and III (12 and 41). The six signs occur nine times with repeats. Ordinary mordents retain three attacks. The [catalogue comparison](regression.json) covers 2,000 MusicXML files. The original note event hashes all agree. The ornament reports change for the three movements only. The recognition rule requires a C. P. E. Bach credit, a single group and exactly the two unqualified signs in source order. Other stacks still receive review warnings.

## Two restored ending ties

The earlier first movement also had a separate transcription issue. At the second endings the original engraving sustains F♯5 into bar 25 and B5 into bar 77. The former MusicXML omitted both stops. This [patch](endings.patch) to the [Artform MusicXML](https://jamescarterpiano.com/notation/?piece=imslp-cpe-bach-sonata-h286-1) adds playback and printed stops. Credit Ole V. Villumsen, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [published revision](../classics/README.md) retains the original score ID and file path.

[Reference comparison](candidate-check.jsonl) · [Browser export with the patch](candidate.json). The two changes reduce 899 unornamented attacks to 897. Their pitch sequence matches the independent LilyPond compilation. Six grace notes differ in onset by about 0.006 quarter notes. Articulation and tempo differ between the two editions. The two endings were checked against the printed score. MuseScore 4.7 drops these nonadjacent stops on re-export.

## Reproduce the browser check

From the repository root with Chrome, Python Playwright and mido available, use a fresh folder. Download the three versions under review using their SHA-256 IDs. The test imports each source in the editor and downloads its score MIDI.

```sh
work=$(mktemp -d)
batch=artifacts/repertoire/trilled-turn
python3 - "$work" "$batch/local.json" <<'PY'
import hashlib, json, pathlib, sys, urllib.request
for row in json.load(open(sys.argv[2]))["movements"]:
    url = "https://opuslin.uk/api/catalog/files/" + row["sha256"] + ".musicxml"
    data = urllib.request.urlopen(url, timeout=60).read()
    assert hashlib.sha256(data).hexdigest() == row["sha256"]
    (pathlib.Path(sys.argv[1]) / row["file"]).write_bytes(data)
PY
python3 "$batch/turns.py" https://opuslin.uk "$work" "$work/browser"
patch -d "$work" -p1 < "$batch/endings.patch"
python3 "$batch/turns.py" https://opuslin.uk "$work" "$work/patched"
```
