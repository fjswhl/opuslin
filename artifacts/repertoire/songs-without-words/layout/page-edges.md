# Score page edges in Chrome

The application imported each score and rendered it at 1080 and 640 CSS pixels with 0.5 staff spaces at the top of continuation pages and at the bottom of all pages. The normal renderer may widen a crowded passage by 15%. Each page was displayed against white. Compact screenshots used up to 1.5× magnification.

| Inputs | Measures | Wide pages | Compact pages | Wide systems | Compact systems |
| --- | ---: | ---: | ---: | ---: | ---: |
| 40 distinct score files | 4,613 | 268 | 748 | 1,132 | 2,136 |
| Songs without Words Nos. 5, 10 and 29 | 295 | 15 | 50 | 69 | 155 |

The [measurement table](page-edges.tsv) identifies the bytes checked. R covers the three Ravel volumes, C and B cover the 24 and 13 release inputs, and A covers Ravel’s M. 30 and M. 19. Identical files for Grieg Op. 43 No. 6 and Dvořák Op. 101 No. 7 share rows. The two versions of Grieg Op. 43 No. 1 have distinct hashes. D rows identify the three refreshed MusicXML sources.

The outermost rows and columns were clear on all 1,081 pages. LTRB gives the smallest clear border in screenshot pixels on the left, top, right and bottom across the pages of each file. Ink includes grayscale levels 0–204. The check also required consecutive physical measures from first to last on the expected staves, including pickups and staff changes. No page or system was empty.

All twelve Ravel movement headings appeared over the expected opening measures. Some begin mid-system. In *Gaspard de la nuit*, staves 2 and 3 remain visible throughout. Staff 1 enters at measures 60–64 and 85–88. Both outer staves enter at 111–151. Staff 4 returns at 766 and stays through 778.

## Interior spacing

The pass column covers edges and measure order. Dense runs can still have touching noteheads inside a page. Two examples illustrate the issue. The [Ondine crop](gaspard-compact.png) shows the auxiliary staff in physical measure 63 on compact page 22. The [Jeux d’eau crop](jeux-compact.png) shows the crossing runs in physical measure 48 on compact page 22. Ondine measure 69 also has crowding at the wider setting. The captures preserve the original notes and spacing.
