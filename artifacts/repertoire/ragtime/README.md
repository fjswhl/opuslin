# Joplin and Price · 56 piano scores

The four editorial groups cover 52 pieces by Scott Joplin and his collaborators. Browse [piano rags](https://opuslin.uk/#albums/joplin-ragtime), [rags from 1900](https://opuslin.uk/#albums/joplin-rags-1900), [rags from 1907](https://opuslin.uk/#albums/joplin-rags-1907) and [marches and waltzes](https://opuslin.uk/#albums/joplin-marches-waltzes). We kept 17 editions, including one bundled score, and added 35. The proposed 53rd work, [Silver Swan Rag](https://opuslin.uk/#works/205389), still needs a verifiable score and transcription history. The piano roll was excluded.

[Florence Price’s four sketches](https://opuslin.uk/#albums/price-8d28f2e7234f) use Owain Evans’s edition of the early cycle. The third piece keeps the independent voices of the [printed score](price.png) while aligning the repeat boundaries for playback. [Supplementary searches](washerwoman.png) cover both the cycle and individual positions.

## Reading and returns

- The [provenance table](../../../catalog/editions/ragtime/provenance.tsv) records the 24 CC0 uploads, including every PDMX conflict flag. The edition notes explain the manual checks of 23 public-domain notices and the 1907 imprint. Nine other Joplin scores came from editable IMSLP files.
- We read *Pleasant Moments* and [*Swipesy*](swipesy.png) from the printed staves. The [first drafts and re-engraving checks](reading.json) cover 98 and 88 measures respectively. The [35-score voice review](voices-audit.json) counts 90,202 heads in 5,503 played bars. Removing 5,155 tied continuations and 733 shared heads leaves 84,314 attacks before ornaments. The [layout review](layout.json) records the changes to isolated measures.
- [Silent cue notes](guides-live.json) in *School of Ragtime* stay on the page. [Ties across voices](voice-audit.json) preserve held notes. In *Harmony Club Waltz* the [return](segno-live.json) goes from bar 162 to 9, then from 55 to [57](waltz-57.png) before stopping at Fine. The [serenade search](serenade.png) also checks that nocturnes have a separate result.

## Browser checks

[Publication and file verification](publication.json) · [Edition credits and changes](../../../catalog/editions/ragtime/README.md) · [Catalogue](catalogue.tsv)

Chrome opened all 56 editions and drew 170 pages. The [import results](checks.jsonl) include the hashes of the files, pitches and timed notes. The [local](local.json) and [production](production.json) checks cover 53 work pages, 5 album queues, seeking and score following. See the [library openings](library.json), [covers](covers.json) and 40 [search cases](search-live.json).

[Full playback](through.json) on the live site took 217 min 17 s in total at normal speed. Across 1,328 sampling windows with sound, Chrome observed 129,790 attacks. Every performance matched its own [MIDI export](exports.json) by pitch counts. The score exports contain 129,793 attacks. The two versions can give different lengths to ornaments. These checks cover continuity and exported notes. Phrasing and balance still need listening.

Follow the [shared procedure](../verify/README.md) at the index revision in the publication report. Set `batch=artifacts/repertoire/ragtime` and run `python "$batch/search.py" "$origin" "$work/search"` for the additional searches.
