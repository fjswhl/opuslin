# Dense MusicXML systems in Chrome

The scan covered 2,058 distinct MusicXML and MXL file hashes across the collection, seed and edition manifests, including the 43 Songs without Words release files. The check ran the direct importer, OpenSheetMusicDisplay 3.0.0, the application renderer and the score-following timeline in Chrome 158.0.8127.37.

## Coverage

* At load time 1,573 files had fewer than 20 graphical entries on every staff in every measure. None can pass the density check.
* The other 485 files received both the 640 and 1,080 px layouts, covering 18,479 pages and 1,543,956 played follow points. Only 189 files passed the single-measure and crowding checks in at least one layout. All 225 qualifying layouts were compared with the previous renderer. The last change added space for inline clefs and keys. The final run repeated 160 candidate files and retained the earlier results for 29 whose eligible measures contained no inline clef, key or VexFlow note subgroup.
* The adjustment changed 272 compact measures and 17 wide measures across 82 files. Of those files, 81 contain ties, 75 contain hidden notes or rests, 7 omit a staff field on at least one note, and 5 include staff-detail instructions. A file can have multiple features.
* Counting a measure once across the two widths gives 275 distinct changed measures. These include 76 with sound or notation ties, 22 with a hidden pitched note, 164 with a hidden rest, 23 with an omitted staff field, 67 with a voice on more than one staff and 25 with grace notes.

Beyond Gaspard de la nuit and Jeux d’eau, 80 files changed. These include 18 by Liszt, 14 by Beethoven, 9 by Debussy and 6 by Chopin. None of the 43 Songs without Words inputs changed position.

The [candidate table](spacing-candidates.tsv) gives each score ID, input checksum, features, detected candidate counts and altered measures. The [layout comparison](score-spacing.tsv) lists affected layouts, including remaining issues in other measures. Measure positions count physical MusicXML measures from one, including pickups. Counts of VexFlow tie paths also include grace-note slurs. In the comparison table, `empty` means the cue has no positive width. `off_target` counts anchors outside their own cue. `narrow` counts pitched cue intervals below one quarter of a staff space. These are timeline measurements. The table below measures actual SVG hit targets separately.

## Timing and hit areas

All 491,979 follow points in compared layouts retained their onset, end and rest status, including performed repeats. The test compared the exact sequence of anchor times before and after layout. The comparison checked noteheads, stems, tie paths, braces, system order and page assignments. No unchanged measure acquired a horizontal shift. Comparing the same cue IDs before and after each change found no new backwards step, nonpositive interval or note outside its own interval.

| Display | Pitched targets | Centre hits before | Centre hits after | Smallest before, px | Smallest after, px | Under 4 px after |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Compact at 390 px | 12,717 | 12,297 | 12,717 | 0.07 | 1.36 | 1,967 |
| Wide at 1,080 px | 1,246 | 1,224 | 1,246 | 0.30 | 5.26 | 0 |

For each changed measure the test mounted the application’s ScoreNoteTargets component in an SVG at the stated width. It inspected each pitched target once per printed measure, checked the centre with Chrome hit testing and dispatched a click to verify the recording seek time. Rests have no targets. At 390 pixels, 12 targets are still narrower than two pixels. The narrowest targets can still be hard to tap on phones.

Across all affected layouts, backwards steps fell from 738 to 296 and nonpositive cue intervals from 530 to 227. Those counts include repeats, rests and unchanged measures. Remaining issues are outside the adjusted measures. No score file or playback MIDI was edited.

## Pagination and visual limits

The ordered sequence of physical measures and staves was preserved. The previous renderer already clipped three dynamic labels in the compact Diabelli Variations and noteheads in wide Liszt S. 141 No. 1 measure 60. Direct baseline captures confirmed the same coordinates for those elements. Existing systems moved between pages in 7 layouts. Only 2 of those changed the total number of pages.

| Score ID | Layout | Pages before | Pages after |
| --- | --- | ---: | ---: |
| pdmx_3506976 | compact | 33 | 32 |
| pdmx_5101178 | compact | 132 | 133 |

The [Ravel crops and page-edge measurements](page-edges.md) show specific outcomes. In Gaspard de la nuit, compact measure 94 now leaves room for the clef and tied bass note. A short tie also leads out of measure 587. Individual accidentals and seconds can still touch in very dense bars. In [physical measure 84](gaspard-clef.png) the mid-bar bass clef still touches the chord to its left in both renderings. Spot checks of curves distinguish the leftward slur to a grace note from a sustain tie. No new sustain tie collapsed to zero width in the changed measures.

## Repeating the check

Read each input using the recorded hash. Call parseDirectScoreFile, renderMusicXmlToSvgPages for both compact settings, readFollowScore and followTimeline on the imported MIDI. Compare measure and cue order, times, rest flags, staff IDs in page order and SVG element counts. Check that the anchor lies inside the measure and its own cue. Compare actual note rectangles on the changed rows at both displayed widths. Verify that a measure with grace groups on several distinct beats keeps its original spacing. The compact Debussy examples are L. 136 No. 8 measures 40, 41 and 45 and L. 117 No. 7 measures 54 and 55. Recheck these cases when upgrading OpenSheetMusicDisplay or VexFlow.
