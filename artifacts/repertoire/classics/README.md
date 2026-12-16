# Piano classics · review

The [edition notes](../../../catalog/editions/classics/README.md) describe the six additions and four replacements. The last two movements of H. 286 are included in these checks and retain their existing scores. The [first-copy digests and system starts](visual.json) refer to the uncompressed XML of the five new visual transcriptions. The [strict import report](checks.jsonl) hashes the actual published files.

## Review evidence

- [Voice and bar durations](voices.json) cover 1,022 written measures. Offsets are in quarter beats. The six additions have no unaccounted gaps within voices. Oesten has a pickup in 31 and Wyman has short or free spans in 4–8 and 160. The older scores include secondary voices starting or ending inside a bar, Boulanger’s opening pickup and the original transitions between the movements of H. 286. Movement I has a silent sixteenth cursor advance at the end. Movement II has an eighth pickup and ends with a sixteenth rest at the meter change.
- [MuseScore 4.7 round trips and Chrome rendering](engraving.json) cover 42 pages in each renderer. For the six additions, re-export preserves all pitch onsets, grace notes and bar starts. Two discrepancies in the older pieces merit attention. Re-export drops the two tie stops across first endings in H. 286. Keep the published XML, which matches the [independent compilation](../trilled-turn/candidate-check.jsonl). In Boulanger I, bar 50, MuseScore normalizes four integer tick offsets to exact ninths. The largest change is below 1/480 of a quarter, without changing the bar length or pitches.
- [Grieg](spring-result.json) and [Boulanger](clair-result.json) cover both widths, the switch from two staves to three, all performed bar positions, score restoration and the repeat back to Grieg bar 3. The layouts have one title each.
- [Tied grace notes](grace-ties.tsv) compare the importer at e230b65 with this revision. Out of 1,998 library MusicXML files, 90 start ties on grace notes. In 74 of these, 506 adjacent pairs now sound once. The browser checks each removed pair for the same pitch and contiguous endpoints. The measured durations and ornament counts agree. The three additional rows without the imslp prefix are the revised Boulanger files. The historical [familiar titles report](../classic-titles/README.md) predates this change.
- There are 14,306 attacks before ornament playback and 49 ornaments across 12 files. A match on note positions cannot validate an interpretation or the accuracy of every marking.

## Repeat the checks

Use Python with Playwright, Chrome, Node 24 and a local Vite server. The second Vite server for the grace-note comparison serves the code at e230b65. Use the same package dependencies for both.

~~~sh
proof=artifacts/repertoire/classics
work=$(mktemp -d)
python3 "$proof/staff-layout.py" http://127.0.0.1:5215 catalog/editions/classics/grieg-op43-6.mxl "$work/spring.json"
python3 "$proof/staff-layout.py" http://127.0.0.1:5215 catalog/editions/piano-editorial/boulanger-dun-jardin-clair.musicxml "$work/clair.json"
cmp "$work/spring.json" "$proof/spring-result.json"
cmp "$work/clair.json" "$proof/clair-result.json"
python3 "$proof/grace-ties.py" http://127.0.0.1:5248 http://127.0.0.1:5215 "$work/ties"
cmp "$work/ties/comparison.tsv" "$proof/grace-ties.tsv"
~~~
