"""Rebuild the self-contained SMuFL text subset used in MusicXML images.

Upstream redist/otf/BravuraText.otf at steinbergmedia/bravura@37b194378b710cc40e406ab6c4b07608bb9548ae
uv run --with fonttools==4.69.1 --with brotli python scripts/subset-score-symbols.py BravuraText.otf
"""
import hashlib
from pathlib import Path
import sys
from fontTools import subset
from fontTools.ttLib import TTFont

source = Path(sys.argv[1])
assert hashlib.sha256(source.read_bytes()).hexdigest() == 'e515b9534ee4acce6d64e086b26c872d67507b85586af18b4f77402b695bf6bf'
font = TTFont(source, recalcTimestamp=False)
# Clefs, time signatures, accidentals, articulations, dynamics, pedal signs,
# fingering and metronome characters used in the catalog's text directions.
ranges = ('E048 E050 E062 E080-E089 E094 E095 E201 E203 E260-E264 E4A1 E4C0 E4F4 '
          'E51C E520-E522 E52B E561 E564 E566 E650-E655 E66E E880-E889 EA64 EA66 '
          'EB60-EB64 EB71 EB73 ECA0-ECB7 ED20')
codes = set()
for item in ranges.split():
    bounds = [int(x, 16) for x in item.split('-')]
    codes.update(range(bounds[0], bounds[-1] + 1))
options = subset.Options()
options.layout_features = []
options.name_IDs += [13, 14]
sub = subset.Subsetter(options=options)
sub.populate(unicodes=codes)
sub.subset(font)

# Use our own family and PostScript names for the modified OFL font.
name = 'Pianora Symbols'
for record in font['name'].names:
    if record.nameID in (1, 3, 4, 6):
        record.string = (name.replace(' ', '') if record.nameID == 6 else name).encode(record.getEncoding())
cff = font['CFF '].cff
cff.fontNames[0] = name.replace(' ', '')
cff[0].FamilyName = cff[0].FullName = name
font.flavor = 'woff2'
font.save('src/assets/score-symbols.woff2')
