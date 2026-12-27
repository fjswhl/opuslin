# Transcribing Chopin’s Nocturne in E-flat major, Op. 9 No. 2 by eye

[Compressed MusicXML for import](Nocturne.mxl) · [Three-page print score](Nocturne.pdf) · [Sources and file digests](draft.json) · [Browser engraving](browser.json) · [Note-level differences](comparison.json)

The experiment used three page images from [Mutopia 1590’s A4 score](https://www.mutopiaproject.org/ftp/ChopinFF/O9/chopin_nocturne_op9_n2/chopin_nocturne_op9_n2-a4.pdf). Notes, chords, durations and markings for both hands were entered one system at a time, then converted to MusicXML. The transcription covers the pickup and bars 1–34. The free cadenza in bar 32 spans two systems in print. Pianora laid out the score on four pages.

The first draft reused the opening three bars, previously checked against MIDI. The rest was entered from the images and saved before a detailed comparison with [MIDI from the same edition](https://www.mutopiaproject.org/ftp/ChopinFF/O9/chopin_nocturne_op9_n2/chopin_nocturne_op9_n2.mid). Neither the LilyPond source nor the Audiveris output was used to generate the score. This experiment on a familiar work cannot establish recognition accuracy for other editions or scans.

## First draft and corrections

Of 1,241 attacks in the draft, 1,156 matched pitch and onset at the original beat positions and 1,144 also matched duration. The cadenza began a quarter note early, reducing matches throughout that passage and the ending. Cross-checking the images and reference MIDI led to three main corrections.

- In bar 6 the two high right-hand notes changed to D♭6 and C6. The left-hand chord in bar 24 gained a D4.
- In bars 30 and 32 a previous flat still applied to one C in each bar. Bars 31 and 33 needed separate inner voices to sustain notes.
- Bar 32 retained the eight left-hand eighth notes in the image. A quarter-note gap after the first group of dotted half notes in the right hand brings both hands together at the fermata.

The corrected score passed MusicXML 4.0 XSD validation. Its 1,251 pitched noteheads include nine tie endings, leaving 1,242 attacks, including 15 grace notes. In local Chrome playback the piece ran continuously to 201.8 seconds, highlighted the final chord and returned to the beginning. The tested revision was `c6f1c4f`.

## Results and limitations

| Comparison after import into Pianora against the same edition’s MIDI | Matches |
| --- | ---: |
| Pitch counts regardless of timing | 1,242 / 1,242 |
| Pitch and onset | 1,227 / 1,242 |
| Pitch, onset and duration | 1,217 / 1,242 |

Timing was compared as fractions of a quarter note and each chord tone counted separately. The 25 differences involve 15 grace notes and ten preceding notes. For example, the MIDI plays G, B-flat and E-flat in sequence at the start of bars 13 and 21. The player at the time put each grace-note group at a single beat position. MIDI export also wrote the E-flat major key signature as 11 instead of −3. The MXL retained the original signature. The score-following window clipped some pedal markings.

A [later performance regression check](../virtuoso/README.md) kept the source score and updated grace-note timing and MIDI key signature export for original-score playback. The table above documents the earlier version.

MIDI cannot verify fingering, phrasing, ornament realization or layout details. The sample remains in the review area for independent checking. The library already held the same digital edition, so this experiment left the catalogue and existing version unchanged.

## Reproduce the checks

Start Vite from the repository root and substitute the actual port below. Use Chrome and Python Playwright. After you download the reference, the comparison script verifies both SHA-256 hashes before invoking the browser importer.

```sh
sample=artifacts/repertoire/vision
origin=http://127.0.0.1:5173
work="$(mktemp -d)"
curl -fsS https://www.mutopiaproject.org/ftp/ChopinFF/O9/chopin_nocturne_op9_n2/chopin_nocturne_op9_n2.mid -o "$work/chopin.mid"
uv run --no-project --with playwright python "$sample/compare.py" "$origin" "$work/chopin.mid" > "$work/comparison.json"
diff -u "$sample/comparison.json" "$work/comparison.json"
uv run --no-project --with playwright python scripts/audit-catalog-files.py "$sample/draft.json" "$sample" --dev-origin "$origin" --engrave --output "$work/browser.json"
diff -u "$sample/browser.json" "$work/browser.json"
```

Music by Frédéric Chopin. The source edition was published by G. Schirmer, New York, 1881. Renato Biolcati Rinaldi engraved it in 2014 and published it on the [Mutopia Project](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1590). This visual transcription, revision and new engraving retain [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
