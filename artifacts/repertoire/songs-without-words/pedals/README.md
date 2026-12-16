# Pedal changes in Nos. 1, 3 and 7

At 284 points in the played sequence, a written pedal release and the next press occupied the same tick. The earlier playback kept only the release. The revised editions restore the press 20 ticks later at 480 ticks per quarter. Five overlapping starts continue the line without adding a release. The markings follow the CC0 PDMX editions by hmscomp ([No. 1](https://musescore.com/user/24069/scores/4889297), [No. 3](https://musescore.com/user/24069/scores/5361920)) and fhm22672 ([No. 7](https://musescore.com/user/1704671/scores/5911734)). They include editorial pedalling.

| No. | Played bars | CC64 before → after | Restored presses | Longer sounding notes | Final release tick |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 62 | 183 → 359 | 176 | 823 | 119040 |
| 3 | 127 | 102 → 146 | 44 | 369 | 177360 |
| 7 | 68 | 87 → 151 | 64 | 735 | 126720 |

[Compare the two engravings](comparison.png). Most changes appear as notches in the pedal line. No. 7 retains separate brackets below both endings. Playback instructions at the ends of bars 11 and 13 press again half a MusicXML division later. This keeps the return from bar 31 distinct.

| No. 7 route | Release tick | Press tick |
| --- | ---: | ---: |
| 11 → 12 | 21120 | 21140 |
| 11 → 13 | 42240 | 42260 |
| 13 → 14 | 44160 | 44180 |
| 30 → 31 | 76800 | — |
| 31 → 14 | — | 78720 |
| 30 → 32 | 111360 | — |

## Reproduce

Run from the repository root with Python 3.10+ and the Git history containing `a8daa6f04348d152d0e8640f44c4421077fa6c04`. The first command uses only the standard library and Git. It checks both compressed files against their SHA-256 digests for each piece, compares all XML outside the pedal edits and rebuilds the two CC64 timelines from the [bar routes](../routes.json).

```sh
check=artifacts/repertoire/songs-without-words/pedals/verify.py
python3 "$check"
python3 "$check" --chrome
```

The second command also needs the project's locked Node dependencies, Chrome, Python Playwright and mido. It starts a local Vite instance, renders both page widths and plays 22 short windows across the six imports using the Abbey preview. It then compares the player's pedal events with the MIDI downloads and checks every other MIDI event across editions. Add `--screens DIRECTORY` to save the ten full-width pages used for the comparison.

[Recorded results](evidence.json) cover 5,304 attacks and 10,697 unchanged non-pedal MIDI events. All key durations, bar assignments on 13 wide and 49 compact pages, and pages with visible pedal lines agree. The sampled audio peaks must exceed 0.001 and can vary between runs. The page counts and pedal groups depend on the renderer and fonts.

Event hashes use SHA-256 on compact JSON arrays. The CC64 rows contain tick and value. Other MIDI rows contain track index, absolute tick and message bytes. Player rows contain pitch, onset, key duration and sounding duration, with times in microseconds.
