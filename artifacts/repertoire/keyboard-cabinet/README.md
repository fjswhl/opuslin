# Six sonatas and seven piano pieces

[Dussek’s Op. 46](https://opuslin.uk/#albums/dussek-2d4f879adf98) adds twelve movements. [C. P. E. Bach’s Fantasia H. 291](https://opuslin.uk/#works/586215) and [Reicha’s Harmonie rétrograde](https://opuslin.uk/#works/652262) bring the new total to fourteen standalone LilyPond editions. Five existing MusicXML files remain unchanged.

## Reading and order

- The [work page](dussek.png) lists the sonatas in Richault order, C. 17–22. The piano part can stand alone. Violin is optional. The [variations](variations.png) stay with their themes. We compared the [eighteen sections](repeats.json) with the pitch streams from the original engraving. The first theme repeats its first strain only. The second sonata’s rondo plays its coda once. No. 5 fits nine small notes inside the preceding beat.
- The [fantasia](fantasia.png) retains the changes of pulse and the free cadenza. The [palindrome](palindrome.png) preserves the inverted clefs on one page and plays the written sequence once. These fourteen files contain 23,727 attacks before ornamentation.
- The [five retained editions](retained.json) match the reference staves by written pitch, measure onset, duration and staff. They include Bruckner’s WAB 119 and 122, Arnold Mendelssohn’s *Albumblatt*, Josephine Lang’s *Apollo-Marsch* and Hiller’s A minor *Rêverie*. The last corresponds to the Milan score on [page 876037](https://opuslin.uk/#works/876037).
- [Open review cases](review.md) give the source numbers, specific bars and remaining work for the next group.

## Browser checks

[Publication and file verification](publication.json) · [Edition credits and changes](../../../catalog/editions/keyboard-cabinet/README.md) · [Catalogue](catalogue.tsv)

Chrome opened all 19 editions and drew 50 pages. The [import results](checks.jsonl) include the hashes of the files, pitches and timed notes. The [local](local.json) and [production](production.json) checks cover 8 work pages, 7 album queues, seeking and score following. See the [library openings](library.json), [covers](covers.json) and 29 [search cases](search-live.json).

[Full playback](through.json) on the live site took 62 min 41 s in total at normal speed. Across 387 sampling windows with sound, Chrome observed 29,898 attacks. Every performance matched its own [MIDI export](exports.json) by pitch counts. The score exports contain 30,101 attacks. The two versions can give different lengths to ornaments. These checks cover continuity and exported notes. Phrasing and balance still need listening.

Follow the [shared procedure](../verify/README.md) at the index revision in the publication report. Set `batch=artifacts/repertoire/keyboard-cabinet` and run `python "$batch/search.py" "$origin" "$work/search"` for the additional searches.
