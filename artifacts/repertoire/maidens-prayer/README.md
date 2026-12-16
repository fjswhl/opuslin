# 少女的祈祷 · The Maiden’s Prayer

The NIFC score [nifc_05ab2b3304e990](https://opuslin.uk/#stand/score/nifc_05ab2b3304e990) already played from the first position of [钢琴作品选](https://opuslin.uk/#albums/badarzewska-3b36f3f72264). On the release at `1f90a46c8f24`, the Discover search for `少女的祈祷` returned zero scores. The original title found [work 29277](https://opuslin.uk/#works/29277) without a playable edition.

The [source score](https://github.com/pl-wnifc/humdrum-polish-scores/blob/13ac964e0dd8bcd5fffd837169cbf653242c12e8/pl-wn/kern/pl-wn--mus-iii-118-771--001_badarzewska-tekla--la-priere-d-une-vierge.krn) identifies Tekla Bądarzewska and *La prière d’une vierge*. This E-flat major piano piece has 46 written measures in 4/4. The separate *Prière exaucée* in the fourth position has 98 measures in 3/4. Only the first score is linked here. The original MusicXML, album order and edition ID are unchanged. Andrzej Kubiczek transcribed the NIFC edition, published by the Fryderyk Chopin Institute under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Repeat the browser check

Run from the repository root with Python 3.11+, Playwright and Chrome. Use the deployed origin or a local production build with a service worker and the seven existing Bądarzewska editions in the catalogue.

```sh
out="$(mktemp -d)"
python3 artifacts/repertoire/maidens-prayer/verify.py https://opuslin.uk "$out"
cat "$out/verified.json"
```

The check gives a disposable phone-sized Chrome profile a cached empty search result and the previous French-only score metadata. It checks that the first search finds the score and a separate tab opens the old cached score with its Chinese title. It verifies Discover’s work, album and score results together, looks up the composer, loads an old French-only favourite and checks the track order. It opens the work from search with the keyboard, starts playback by touch, verifies the source download against the [manifest](../../../catalog/collections/nifc-piano.json) and seeks near the end to check the follow-along highlight. The output contains four screenshots and a JSON report. Playback is sampled at the beginning and near the end.

The local release build returned exactly one matching score for each of the 11 queries. The strict ornament check found 34 ornaments and no reported issues. The [check record](check.jsonl) includes the source digest and event fingerprint.

## Production evidence

On 16 December 2026 the [deployed revision 7c9ac92286ea](https://github.com/fjswhl/opuslin/actions/runs/49709042579) served both rebuilt indexes byte-for-byte after decompression. The [phone report](verified.json) covers [search](search.png), the [linked work](work.png) and [playback near the end](play.png). All 11 queries returned exactly one edition. The seven original album file URLs and credits were unchanged. To repeat that release's check, use its [original verification script](https://github.com/fjswhl/opuslin/blob/7c9ac92286ea32dca96e96629cc5b88f233ec2aa/artifacts/repertoire/maidens-prayer/verify.py).

During the rollout, an edge location temporarily returned a cached empty list. A browser with an earlier response saved may reuse it even after the edge entry expires. The updated check exercises that first search after an upgrade. The local build passed it with the existing service worker, including an old favourite and cached score detail. No score files or user data need to be cleared.
