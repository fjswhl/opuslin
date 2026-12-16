# Five American piano dances and marches

[Stephen C. Foster](https://opuslin.uk/#works/23981) · [William H. Krell](https://opuslin.uk/#works/20644) · [Abe Holzmann](https://opuslin.uk/#albums/holzmann-87571cc2cdff) · [Jelly Roll Morton](https://opuslin.uk/#works/715810)

We compared 480 bars with the reference editions. The [reading notes](reading.json) record the shared notes, repeat signs and changes. [Foster’s polka](soiree.png) retains its written bass octaves, with 31 doubled attacks silenced. In [Krell’s rag](krell.png) both hands share F3 in the second ending at bar 119. [Morton’s blues](morton.png) retains the engraved rhythm.

## Da capo al Fine

[Spirit of Independence](https://opuslin.uk/#works/1037497) returns from bar 119 to [bar 1](march-return.png). On the return, it skips the first ending from 19 to [21](march-21.png) and ends at [53](fine.png). The [browser check](dacapo-live.json) recovers 689 attacks for 3,524 before ornamentation. Run `python "$batch/dacapo.py" "$origin" "$work/dacapo" "$work/release/piano-dances/holzmann_spirit.mxl"` with the path from the manifest.

The [earlier catalogue review](dacapo-audit.json) found 13 changes among 1,995 MusicXML files. The restored passages add 5,879 attacks. The Ogiński edition `nifc_c69c692405fc98` retains an earlier unlinked ornament warning. That issue needs a separate comparison with the printed source. The simplified *Junk Man Rag* was left out.

## Browser checks

[Publication and file verification](publication.json) · [Edition credits and changes](../../../catalog/editions/piano-dances/README.md) · [Catalogue](catalogue.tsv)

Chrome opened all 5 editions and drew 13 pages. The [import results](checks.jsonl) include the hashes of the files, pitches and timed notes. The [local](local.json) and [production](production.json) checks cover 5 work pages, 4 album queues, seeking and score following. See the [library openings](library.json), [covers](covers.json) and 21 [search cases](search-live.json).

[Full playback](through.json) on the live site took 16 min 45 s in total at normal speed. Across 103 sampling windows with sound, Chrome observed 10,940 attacks. Every performance matched its own [MIDI export](exports.json) by pitch counts. The score exports contain 10,940 attacks. These checks cover continuity and exported notes. Phrasing and balance still need listening.

Follow the [shared procedure](../verify/README.md) at the index revision in the publication report. Set `batch=artifacts/repertoire/piano-dances` and run `python "$batch/search.py" "$origin" "$work/search"` for the additional searches.
