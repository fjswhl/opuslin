# Pedal and grace timing in Songs Without Words

A Chrome import of the 48 release files (43 MusicXML, five LilyPond) reproduced the strict pitch and timing hashes for all 62,157 base notes. Ornament playback produced 62,446 attacks. Of the 15 scores that initially had no damper events, visual inspection found pedal marks in Nos. 25–27. The other twelve were Nos. 2, 11, 13, 14, 17, 18, 34, 38, 39, 44, 45 and 47. The revised set has 1,013 MIDI CC64 events across 36 pieces.

## Op. 62 pedal marks

Both [Rietz, IMSLP 109661](https://imslp.org/wiki/Lieder_ohne_Worte,_Op.62_(Mendelssohn,_Felix)#IMSLP109661) and [IMSLP 53947](https://imslp.org/wiki/Lieder_ohne_Worte,_Op.62_(Mendelssohn,_Felix)#IMSLP53947) use the PDF pages below. X counts written measures from one, including any pickup. q counts quarter notes from the left barline. Down and up times use 480 ticks per quarter and seconds from the start. All three scores retain identical note starts, lengths, pitches and tempos, including ornament playback.

| No. | Pages | Printed down → up | Before | Revised ticks | Revised seconds |
| --- | --- | --- | --- | --- | --- |
| 25 | 1 | X1 q0 F♯2 → q1¾, final D4 sixteenth | None | 0 → 840 | 0 → 1.750 |
| 25 | 2 | X41 q0 G2 → X42 q1, first rest after G1/G2 | None | 75840 → 78240 | 158 → 163 |
| 26 | 3, 5 | X53 q0 → X57 q6, terminal rest | None | 149760 → 164160 | 141.818 → 155.455 |
| 27 | 6 | X45 q1 G3/B3/E4 over E1/E2 → X49 q2 after E1 | None | 41880 → 46200 | 79.318 → 87.500 |

No. 25 splits an invisible rest to anchor the first release. No. 26 retains the isolated *Ped.* at X3 q3 as text because neither print gives a matching release. The final star follows IMSLP 53947 p. 5, 2.500 seconds after the last key lifts. No. 27 keeps *sempre Ped.* at X47 as a continuation. Both staves in each piece now carry the printed upright fermatas.

## No. 24 · Op. 53 No. 6

[Rietz, IMSLP 109658 p. 16](https://imslp.org/wiki/Lieder_ohne_Worte,_Op.53_(Mendelssohn,_Felix)#IMSLP109658) and [IMSLP 53946 p. 17](https://imslp.org/wiki/Lieder_ohne_Worte,_Op.53_(Mendelssohn,_Felix)#IMSLP53946) place the left-hand D♯3–E3–F♯3 after the X119 barline. Each grace now takes an editorial 2% of the following two-bar E3 trill. The quarter-note tempo is 194.

| Event | Before (start tick / length) | Revised (start tick / length) |
| --- | --- | --- |
| Last E3 in X118 | 169800 / 78 | 169800 / 120 |
| Three grace notes | 169878 / 14, 169892 / 14, 169906 / 14 | 169920 / 58, 169978 / 57, 170035 / 58 |
| Trill host E3 | 169920 / 2765 | 170093 / 2599 |
| Two graces leading to X121 | 172685 / 58, 172743 / 57 | 172692 / 54, 172746 / 54 |

The three graces changed from 9.02 ms each to 37.37, 36.73 and 37.37 ms. The X121 downbeat stays at tick 172800. The closest repeated key in the piece changed from 18.041 to 65.434 ms. The shorter trill gives 2,666 realized attacks instead of 2,668, with 2,636 base notes and a duration of 116.779 seconds in both versions.

## No. 37 · Op. 85 No. 1

The raw MIDI compiled from [Ryan Prince’s Mutopia 1744 edition](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1744) as revised here matched Chrome on every CC64 tick, track and value. Both contain 134 events, 67 presses and 67 releases at 384 ticks per quarter, from tick 0 to 38336 (99.833 seconds). Playback ends at tick 38400 (100 seconds). No pedal change was needed. See [Rietz, IMSLP 109665](https://imslp.org/wiki/Lieder_ohne_Worte,_Op.85_(Mendelssohn,_Felix)#IMSLP109665) and [IMSLP 53949](https://imslp.org/wiki/Lieder_ohne_Worte,_Op.85_(Mendelssohn,_Felix)#IMSLP53949), both pp. 1–2.
