"""Compare Pianora's actual MXL import with the matching Mutopia MIDI in Chrome."""
from argparse import ArgumentParser
from base64 import b64encode
from collections import Counter
from fractions import Fraction
from hashlib import sha256
import json
from pathlib import Path

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parent
PARSE = """async ([name, data]) => {
    const {parseDirectScoreFile} = await import('/src/engine/scoreImport.ts');
    const file = new File([Uint8Array.from(atob(data), c => c.charCodeAt(0))], name);
    const {midi} = await parseDirectScoreFile(file);
    return [midi.header.ppq, midi.tracks.flatMap(track =>
        track.notes.map(n => [n.midi, n.ticks, n.durationTicks]))];
}"""


def read_notes(page, path, expected):
    data = path.read_bytes()
    if sha256(data).hexdigest() != expected:
        raise ValueError(f"Unexpected file digest for {path.name}")
    ppq, rows = page.evaluate(PARSE, [path.name, b64encode(data).decode()])
    return [(pitch, Fraction(start, ppq), Fraction(length, ppq))
            for pitch, start, length in rows]


def compare(reference, imported):
    # Exact rational quarter-note positions. Count each chord tone independently.
    def matches(size):
        left = Counter(row[:size] for row in reference)
        right = Counter(row[:size] for row in imported)
        return sum((left & right).values())

    report = dict(referenceAttacks=len(reference), importedAttacks=len(imported),
                  samePitchCounts=matches(1), exactPitchAndOnset=matches(2),
                  exactPitchOnsetDuration=matches(3))
    if len(reference) == len(imported) == report['samePitchCounts']:
        # Compare the nth occurrence of each pitch, retaining duplicate strikes.
        differences = []
        for ref, actual in zip(sorted(reference), sorted(imported)):
            if ref != actual:
                pitch, beat, length = ref
                differences.append(dict(pitch=pitch, referenceBeat=float(beat),
                                        startDelta=float(actual[1] - beat),
                                        durationDelta=float(actual[2] - length)))
        report['differencesInQuarterNotes'] = sorted(differences, key=lambda d: d['referenceBeat'])
    return report


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('origin', help='Local Vite development server')
    parser.add_argument('midi', type=Path)
    args = parser.parse_args()
    meta = json.loads((ROOT / 'draft.json').read_text())
    score = meta['scores'][0]
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome')
        page = browser.new_page()
        page.goto(args.origin, wait_until='domcontentloaded')
        imported = read_notes(page, ROOT / score['file'], score['sha256'])
        reference = read_notes(page, args.midi, meta['referenceMidi']['sha256'])
        browser.close()
    print(json.dumps(compare(reference, imported), indent=2))


if __name__ == '__main__':
    main()
