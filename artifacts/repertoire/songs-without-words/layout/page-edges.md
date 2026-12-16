# Score page edges in Chrome

The application imported each score and rendered it at 1080 and 640 CSS pixels with 0.5 staff spaces at the top of continuation pages and at the bottom of all pages. The normal renderer may widen a crowded passage by 15%. Each page was displayed against white. Compact screenshots used up to 1.5× magnification.

| Inputs | Measures | Wide pages | Compact pages | Wide systems | Compact systems |
| --- | ---: | ---: | ---: | ---: | ---: |
| 40 distinct score files | 4,613 | 268 | 748 | 1,132 | 2,136 |
| Songs without Words Nos. 5, 10 and 29 | 295 | 15 | 50 | 69 | 155 |

The [measurement table](page-edges.tsv) identifies the bytes checked. R covers the three Ravel volumes, C and B cover the 24 and 13 release inputs, and A covers Ravel’s M. 30 and M. 19. Identical files for Grieg Op. 43 No. 6 and Dvořák Op. 101 No. 7 share rows. The two versions of Grieg Op. 43 No. 1 have distinct hashes. D rows identify the three refreshed MusicXML sources.

The outermost rows and columns were clear on all 1,081 pages. LTRB gives the smallest clear border in screenshot pixels on the left, top, right and bottom across the pages of each file. Ink includes grayscale levels 0–204. The check also required consecutive physical measures from first to last on the expected staves, including pickups and staff changes. No page or system was empty.

All twelve Ravel movement headings appeared over the expected opening measures. Some begin mid-system. In *Gaspard de la nuit*, staves 2 and 3 remain visible throughout. Staff 1 enters at measures 60–64 and 85–88. Both outer staves enter at 111–151. Staff 4 returns at 766 and stays through 778.

## Interior spacing and score following

The [Ondine comparison](gaspard-compact.png) shows the upper staff of physical measure 63, numbered 62 in print. The [Jeux d’eau comparison](jeux-compact.png) shows the crossing runs in measure 48. Both crops come from compact page 22. Some accidentals and seconds still touch. In compact measure 84 of Gaspard de la nuit, the existing contact between a bass clef and the preceding chord remains.

| Score | Adjusted measures, wide / compact | Follow points per layout | Measures with backwards movement in the earlier compact layout |
| --- | ---: | ---: | --- |
| Gaspard de la nuit | 1 / 20 | 7,967 | 63, 69, 70, 590 |
| Jeux d’eau | 1 / 15 | 2,630 | 37, 46, 47, 48, 72 |

The two scores retained the same page sizes, system breaks, ordered staves, notehead counts, tie counts and cue times. The system containing physical measure 73 in Jeux d’eau moved from compact page 32 to page 33. The table includes fresh Chrome captures of all 262 pages. All follow points remained inside their measures after reflow. The compact layout had 80 backwards steps and 35 empty note targets before reflow. Both counts fell to zero.

The adjusted compact measures exposed 1,769 note targets. Chrome hit every target at its centre and each click returned the original onset. At a displayed width of 390 CSS pixels the smallest target grew from 0.11 to 2.57 pixels. The wide measures exposed 136 targets at 1,080 pixels and the smallest was 8.96 pixels wide. The smallest targets still require precision on touchscreens. See [the wider catalogue check](score-spacing.md) for the coverage and limitations of this test.
