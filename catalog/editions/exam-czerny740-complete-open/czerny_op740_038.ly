\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 38"
  subtitle = "Uniformity in raising the Hands"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key bes \major
  \time 2/2
  \tempo "Molto Allegro." 2 = 76

  % Page 15, System 1 (m. 1-2)
  \ottava #1
  r16 <bes'' bes'''>16[\f_\markup { \italic "martellato." } r16 <c''' c''''>16] r16 <a'' a'''>16[ r16 <bes'' bes'''>16] r16 <f'' f'''>16[ r16 <a'' a'''>16] r16 <d'' d'''>16[ r16 <f'' f'''>16] | % m.1
  \ottava #0
  r16 <a' a''>16[ r16 <c'' c'''>16] r16 <bes' bes''>16[ r16 <a' a''>16] r16 <g' g''>16[ r16 <bes' bes''>16] r16 <a' a''>16[ r16 <g' g''>16] | % m.2

  % System 2 (m. 3-5)
  r16 <f' f''>16[ r16 <a' a''>16] r16 <g' g''>16[ r16 <bes' bes''>16] r16 <a' a''>16[ r16 <c'' c'''>16] r16 <bes' bes''>16[ r16 <d'' d'''>16] | % m.3
  \ottava #1
  r16 <e''! e'''!>16[ r16 <des''' des''''>16] r16 <c''' c''''>16[ r16 <bes'' bes'''>16] r16 <a'' a'''>16[ r16 <g''! g'''!>16] r16 <f'' f'''>16[ r16 <ees'' ees'''>16] | % m.4
  \ottava #0
  r16 <c'' c'''>16[ r16 <d'' d'''>16] r16 <bes' bes''>16[ r16 <c'' c'''>16] r16 <g' g''>16[ r16 <bes' bes''>16] r16 <f' f''>16[ r16 <a' a''>16] | % m.5

  % System 3 (m. 6-8)
  r16 <d' d''>16[ r16 <f' f''>16] r16 <ees' ees''>16[ r16 <d' d''>16] r16 <c' c''>16[ r16 <ees' ees''>16] r16 <d' d''>16[ r16 <c' c''>16] | % m.6
  r16 <bes bes'>16[ r16 <d' d''>16] r16 <c' c''>16[ r16 <ees' ees''>16] r16 <f' f''>16[ r16 <ees' ees''>16] r16 <d' d''>16[ r16 <e'! e''!>16] | % m.7
  r16 <f' f''>16[ r16 <d'' d'''>16] r16 <cis'' cis'''>16[ r16 <d'' d'''>16] r16 <f'' f'''>16[ r16 <ees'' ees'''>16] r16 <g' g''>16[ r16 <a' a''>16] | % m.8

  % System 4 (m. 9-11)
  r16 <d'' d'''>16[\fp r16 <c' c''>16] r16 <bes bes'>16[ r16 <aes aes'>16] r16 <g g'>16[ r16 <g' g''>16] r16 <f' f''>16[ r16 <ees' ees''>16] | % m.9
  r16 <d' d''>16[ r16 <c' c''>16] r16 <b! b'!>16[ r16 <bes bes'>16] r16 <a a'>16[ r16 <g' g''>16] r16 <f' f''>16[ r16 <ees' ees''>16] | % m.10
  r16 <d' d''>16[_\markup { \italic "cresc." } r16 <ees' ees''>16] r16 <fis' fis''>16[ r16 <g' g''>16] r16 <a' a''>16[\sf r16 <ees'' ees'''>16] r16 <d'' d'''>16[ r16 <c'' c'''>16] | % m.11

  % System 5 (m. 12-14)
  r16 <bes' bes''>16[ r16 <a' a''>16] r16 <gis' gis''>16[ r16 <a' a''>16] r16 <bes' bes''>16[\sf r16 <ees'' ees'''>16] r16 <d'' d'''>16[ r16 <c'' c'''>16] | % m.12
  r16 <bes' bes''>16[ r16 <a' a''>16] r16 <g' g''>16[ r16 <f' f''>16] r16 <e'! e''!>16[\sf r16 <des'' des'''>16] r16 <c'' c'''>16[ r16 <bes' bes''>16] | % m.13
  r16 <aes' aes''>16[\< r16 <aes' aes''>16] r16 <bes' bes''>16[ r16 <c'' c'''>16] r16 <des'' des'''>16[ r16 <aes' aes''>16] r16 <ees'' ees'''>16[ r16 <aes' aes''>16\!] | % m.14

  % System 6 (m. 15-17)
  r16 <f'' f'''>16[\ff r16 <ges'' ges'''>16] r16 <f'' f'''>16[ r16 <des'' des'''>16] r16 <bes' bes''>16[ r16 <f' f''>16] r16 <des' des''>16[ r16 <bes bes'>16] | % m.15
  r16 <g g'>16[ r16 <e'! e''!>16] r16 <f' f''>16[ r16 <g'! g''!>16] r16 <aes' aes''>16[ r16 <a'! a''!>16] r16 <bes' bes''>16[ r16 <b'! b''!>16] | % m.16
  r16 <c'' c'''>16[\sf r16 <c' c''>16] r16 <c' c''>16[ r16 <c' c''>16] r16 <c' c''>16[ r16 <c' c''>16] r16 <e'! e''!>16[ r16 <c' c''>16] | % m.17

  % Page 16, System 1 (m. 18-20)
  r16 <g' g''>16[ r16 <c' c''>16] r16 <g' g''>16[ r16 <c' c''>16] r16 <aes' aes''>16[ r16 <c' c''>16] r16 <a'! a''!>16[ r16 <c' c''>16] | % m.18
  r16 <c'' c'''>16[\sf r16 <c' c''>16] r16 <c' c''>16[ r16 <c' c''>16] r16 <c' c''>16[ r16 <c' c''>16] r16 <e'! e''!>16[ r16 <c' c''>16] | % m.19
  r16 <g' g''>16[ r16 <c' c''>16] r16 <g' g''>16[ r16 <c' c''>16] r16 <aes' aes''>16[ r16 <c' c''>16] r16 <a'! a''!>16[ r16 <c' c''>16] | % m.20

  % System 2 (m. 21-23)
  r16 <c'' c'''>16[ r16 <e'! e''!>16] r16 <g' g''>16[ r16 <f' f''>16] r16 <e' e''>16[ r16 <g' g''>16] r16 <bes' bes''>16[ r16 <a'! a''!>16] | % m.21
  r16 <g' g''>16[ r16 <bes' bes''>16] r16 <d'' d'''>16[ r16 <c'' c'''>16] r16 <bes' bes''>16[ r16 <e''! e'''!>16] r16 <g'' g'''>16[ r16 <f'' f'''>16] | % m.22
  r16 <e''! e'''!>16[_\markup { \italic "dimin." } r16 <g'' g'''>16] r16 <a'' a'''>16[ r16 <g'' g'''>16] r16 <f'' f'''>16[ r16 <g'' g'''>16] r16 <e'' e'''>16[ r16 <f'' f'''>16] | % m.23

  % System 3 (m. 24-26)
  r16 <e''! e'''!>16[ r16 <f'' f'''>16] r16 <d'' d'''>16[ r16 <e'' e'''>16] r16 <c'' c'''>16[ r16 <d'' d'''>16] r16 <bes' bes''>16[ r16 <c'' c'''>16] | % m.24
  r16 <a' f'' a''>16[\p^\markup { \italic "dolce ed un poco legato." } r16 <a' f'' a''>16] r16 <a' f'' a''>16[ r16 <a' f'' a''>16] r16 <a' f'' a''>16[ r16 <a' f'' a''>16] r16 <a' f'' a''>16[ r16 <a' f'' a''>16] | % m.25
  r16 <b'! g''>16[\< r16 <b' g''>16] r16 <b' g''>16[ r16 <b' g''>16\!] r16 <c'' g'' c'''>16[\> r16 <c'' g'' c'''>16] r16 <c'' g'' c'''>16[ r16 <c'' g'' c'''>16\!] | % m.26

  % System 4 (m. 27-29)
  r16 <a' f'' a''>16[ r16 <a' f'' a''>16] r16 <a' f'' a''>16[ r16 <a' f'' a''>16] r16 <a' f'' a''>16[ r16 <a' f'' a''>16] r16 <a' f'' a''>16[ r16 <a' f'' a''>16] | % m.27
  r16 <b'! g''>16[\< r16 <b' g''>16] r16 <b' g''>16[ r16 <b' g''>16\!] r16 <c'' g'' c'''>16[\> r16 <c'' g'' c'''>16] r16 <c'' g'' c'''>16[ r16 <c'' g'' c'''>16\!] | % m.28
  r16 <a' f'' a''>16[^\markup { \italic "mano destra sopra." } r16 <a' f'' a''>16] r16 <a' f'' a''>16[ r16 <a' f'' a''>16] r16 <a' ees'' a''>16[ r16 <a' ees'' a''>16] r16 <a' ees'' a''>16[ r16 <a' ees'' a''>16] | % m.29

  % System 5 (m. 30-32)
  r16 <bes' e''! bes''>16[ r16 <bes' e'' bes''>16] r16 <bes' e'' bes''>16[ r16 <bes' e'' bes''>16] r16 <bes' g''>16[ r16 <bes' g''>16] r16 <bes' e'' bes''>16[ r16 <bes' e'' bes''>16] | % m.30
  r16 <a' f'' a''>16[ r16 <a' f'' a''>16] r16 <a' f'' a''>16[ r16 <a' f'' a''>16] r16 <a' ees'' a''>16[ r16 <a' ees'' a''>16] r16 <a' ees'' a''>16[ r16 <a' ees'' a''>16] | % m.31
  r16 <bes' e''! bes''>16[ r16 <bes' e'' bes''>16] r16 <bes' e'' bes''>16[ r16 <bes' e'' bes''>16] r16 <bes' g''>16[ r16 <bes' g''>16] r16 <bes' e'' bes''>16[ r16 <bes' e'' bes''>16] | % m.32

  % System 6 (m. 33-35)
  r16 <a' a''>16[ r16 <gis' gis''>16] r16 <a' a''>16[ r16 <g'! g''!>16] r16 <f' f''>16[^\markup { \italic "cresc. martellato." } r16 <e'! e''!>16] r16 <d' d''>16[ r16 <c' c''>16] | % m.33
  r16 <bes bes'>16[ r16 <a' a''>16] r16 <bes' bes''>16[ r16 <a' a''>16] r16 <g' g''>16[ r16 <f' f''>16] r16 <e'! e''!>16[ r16 <d' d''>16] | % m.34
  r16 <c' c''>16[ r16 <b'! b''!>16] r16 <c'' c'''>16[ r16 <bes' bes''>16] r16 <a' a''>16[ r16 <g' g''>16] r16 <f' f''>16[ r16 <ees' ees''>16] | % m.35

  % Page 17, System 1 (m. 36-38)
  r16 <d' d''>16[ r16 <cis'' cis'''>16] r16 <d'' d'''>16[ r16 <c''! c'''!>16] r16 <bes' bes''>16[ r16 <a' a''>16] r16 <g' g''>16[ r16 <f' f''>16] | % m.36
  r16 <ees' ees''>16[ \clef bass r16 <a, a>16] r16 <c c'>16[ r16 <ees ees'>16] r16 <f f'>16[ r16 <a a'>16] \clef treble r16 <c' c''>16[ r16 <ees' ees''>16] | % m.37
  r16 <f' f''>16[ r16 <a' a''>16] r16 <c'' c'''>16[ r16 <ees'' ees'''>16] r16 <f'' f'''>16[ r16 <a'' a'''>16] \ottava #1 r16 <c''' c''''>16[ r16 <d''' d''''>16] | % m.38

  % System 2 (m. 39-41)
  r16 <f''' f''''>16[_\markup { \italic "dimin." } r16 <cis''' cis''''>16] r16 <d''' d''''>16[ r16 <b''! b'''!>16] r16 <c'''! c''''!>16[ r16 <a'' a'''>16] r16 <bes'' bes'''>16[ r16 <gis'' gis'''>16] | % m.39
  r16 <a'' a'''>16[\p\< r16 <a'' a'''>16] r16 <bes'' bes'''>16[ r16 <b''! b'''!>16] r16 <c''' c''''>16[ r16 <b'' b'''>16] r16 <c''' c''''>16[ r16 <cis''' cis''''>16\!] | % m.40
  r16 <bes'' bes'''>16[\f r16 <c''' c''''>16] r16 <a'' a'''>16[ r16 <bes'' bes'''>16] r16 <f'' f'''>16[ r16 <a'' a'''>16] r16 <d'' d'''>16[ r16 <f'' f'''>16] | % m.41
  \ottava #0

  % System 3 (m. 42-44)
  r16 <a' a''>16[ r16 <c'' c'''>16] r16 <bes' bes''>16[ r16 <a' a''>16] r16 <g' g''>16[ r16 <bes' bes''>16] r16 <a' a''>16[ r16 <g' g''>16] | % m.42
  r16 <f' f''>16[ r16 <a' a''>16] r16 <g' g''>16[ r16 <bes' bes''>16] r16 <a' a''>16[ r16 <c'' c'''>16] r16 <bes' bes''>16[ r16 <d'' d'''>16] | % m.43
  \ottava #1
  r16 <e''! e'''!>16[ r16 <des''' des''''>16] r16 <c''' c''''>16[ r16 <bes'' bes'''>16] r16 <a'' a'''>16[ r16 <g''! g'''!>16] r16 <f'' f'''>16[ r16 <ees'' ees'''>16] | % m.44
  \ottava #0

  % System 4 (m. 45-47)
  r16 <c'' c'''>16[ r16 <d'' d'''>16] r16 <bes' bes''>16[ r16 <c'' c'''>16] r16 <g' g''>16[ r16 <bes' bes''>16] r16 <f' f''>16[ r16 <a' a''>16] | % m.45
  r16 <d' d''>16[ r16 <f' f''>16] r16 <ees' ees''>16[ r16 <d' d''>16] r16 <c' c''>16[ r16 <ees' ees''>16] r16 <d' d''>16[ r16 <c' c''>16] | % m.46
  r16 <bes bes'>16[ r16 <d' d''>16] r16 <c' c''>16[ r16 <ees' ees''>16] r16 <f' f''>16[ r16 <ees' ees''>16] r16 <d' d''>16[ r16 <e'! e''!>16] | % m.47

  % System 5 (m. 48-50)
  r16 <f' f''>16[ r16 <d'' d'''>16] r16 <cis'' cis'''>16[ r16 <d'' d'''>16] r16 <f'' f'''>16[ r16 <ees'' ees'''>16] r16 <g' g''>16[ r16 <a' a''>16] | % m.48
  r16 <bes' bes''>16[\sf r16 <bes bes'>16] r16 <a a'>16[ r16 <aes aes'>16] r16 <g g'>16[ r16 <ges ges'>16] \clef bass r16 <f f'>16[ r16 <ees ees'>16] | % m.49
  r16 <d d'>16[\sf \clef treble r16 <bes bes'>16] r16 <a a'>16[ r16 <aes aes'>16] r16 <g g'>16[ r16 <ges ges'>16] \clef bass r16 <f f'>16[ r16 <ees ees'>16] | % m.50

  % System 6 (m. 51-53)
  r16 <d d'>16[\sf r16 <f f'>16] \clef treble r16 <bes bes'>16[ r16 <d' d''>16] r16 <fis' fis''>16[ r16 <a' a''>16] r16 <d'' d'''>16[ r16 <c'' c'''>16] | % m.51
  r16 <c'' c'''>16[\ff r16 <bes' bes''>16] r16 <a'! a''!>16[ r16 <g' g''>16] r16 <f' f''>16[ r16 <bes' bes''>16] r16 <ees'' ees'''>16[ r16 <a' a''>16] | % m.52
  r16 <bes' bes''>16[\sf r16 <bes' bes''>16] r16 <c'' c'''>16[ r16 <d'' d'''>16] r16 <ees'' ees'''>16[ r16 <c' c''>16] r16 <g' g''>16[ r16 <a'! a''!>16] | % m.53

  % Page 18, System 1 (m. 54-56)
  r16 <bes' bes''>16[\sf r16 <bes' bes''>16] r16 <c'' c'''>16[ r16 <d'' d'''>16] r16 <ees'' ees'''>16[ r16 <c' c''>16] r16 <g' g''>16[ r16 <a'! a''!>16] | % m.54
  r16 <f'' f'''>16[\ff r16 <ges'' ges'''>16] r16 <f'' f'''>16[ r16 <ees'' ees'''>16] r16 <d''! d'''!>16[ r16 <des'' des'''>16] r16 <c'' c'''>16[ r16 <bes' bes''>16] | % m.55
  r16 <f'' f'''>16[\sf r16 <ees'' ees'''>16] r16 <c'' c'''>16[ r16 <a' a''>16] r16 <ees'' ees'''>16[\sf r16 <c'' c'''>16] r16 <a' a''>16[ r16 <f' f''>16] | % m.56

  % System 2 (m. 57-61)
  r16 <bes' bes''>16[ r16 <d'' d'''>16] r16 <f'' f'''>16[ r16 <d'' d'''>16] r16 <bes' bes''>16[ r16 <f' f''>16] r16 <d' d''>16[ r16 <bes bes'>16] | % m.57
  r16 <f f'>16[ r16 <d d'>16] r16 <f f'>16[ r16 <bes bes'>16] r16 <d' d''>16[ r16 <f' f''>16] r16 <bes' bes''>16[ r16 <d'' d'''>16] | % m.58
  r16 <f'' f'''>16[ r16 <d'' d'''>16] r16 <f'' f'''>16[ r16 <bes'' bes'''>16] \ottava #1 <d''' f''' bes''' d''''>8\arpeggio r8 <f''' bes''' d'''' f''''>8\arpeggio r8 | % m.59
  <d''' f''' bes''' d''''>4\arpeggio \ottava #0 r8. <d'' f'' bes'' d'''>16 <d'' f'' bes'' d'''>4 r8. <bes d' f' bes'>16 | % m.60
  <bes d' f' bes'>1 \bar "|." | % m.61
}

lower = {
  \clef bass
  \key bes \major
  \time 2/2

  % Page 15, System 1 (m. 1-2)
  \clef treble
  <bes' bes''>16[ r16 <a' a''>16] r16 <g' g''>16[ r16 <f' f''>16] r16 <ees' ees''>16[ r16 <d' d''>16] r16 <c' c''>16[ r16 <bes bes'>16] r16 | % m.1
  <a a'>16[ r16 <g g'>16] r16 <fis fis'>16[ r16 <a a'>16] r16 <g g'>16[ r16 <f! f'!>16] r16 <e! e'!>16[ r16 <g g'>16] r16 \clef bass | % m.2

  % System 2 (m. 3-5)
  <f f'>16[ r16 <ees ees'>16] r16 <d d'>16[ r16 <c c'>16] r16 <bes, bes>16[ r16 <a, a>16] r16 <c c'>16[ r16 <bes, bes>16] r16 | % m.3
  <g, g>16[ r16 <bes, bes>16] r16 <ges, ges>16[ r16 <bes, bes>16] r16 <f, f>16[ \clef treble r16 <ees' ees''>16] r16 <d'! d''!>16[ r16 <c' c''>16] r16 | % m.4
  <bes bes'>16[ r16 <a a'>16] r16 <g g'>16[ r16 <f f'>16] r16 \clef bass <ees ees'>16[ r16 <d d'>16] r16 <c c'>16[ r16 <bes, bes>16] r16 | % m.5

  % System 3 (m. 6-8)
  <a, a>16[ r16 <g, g>16] r16 <fis, fis>16[ r16 <a, a>16] r16 <g, g>16[ r16 <f,! f!>16] r16 <e,! e!>16[ r16 <g, g>16] r16 | % m.6
  <f, f>16[ r16 <ees, ees>16] r16 <d, d>16[ r16 <c, c>16] r16 <bes,, bes,>16[ r16 <g,, g,>16] r16 <c, c>16[ r16 <aes,, aes,>16] r16 | % m.7
  <f,, f,>16[ r16 <bes,, bes,>16] r16 <f,, f,>16[ r16 <b,,! b,!>16] r16 <f,, f,>16[ r16 <c,! c!>16] r16 <f,, f,>16[ r16 <ees, ees>16] r16 | % m.8

  % System 4 (m. 9-11)
  <f,, f,>16[ r16 <bes,, bes,>16] r16 <f,, f,>16[ r16 <bes,, bes,>16] r16 <f,, f,>16[ r16 <c, c>16] r16 <f,, f,>16[ r16 <a,, a,>16] r16 | % m.9
  <f,, f,>16[ r16 <bes,, bes,>16] r16 <f,, f,>16[ r16 <bes,, bes,>16] r16 <f,, f,>16[ r16 <c, c>16] r16 <f,, f,>16[ r16 <a,, a,>16] r16 | % m.10
  <bes,, bes,>16[ r16 <bes, bes>16] r16 <a, a>16[ r16 <g, g>16] r16 <fis, fis>16[ r16 <d, d>16] r16 <e,! e!>16[ r16 <f, f>16] r16 | % m.11

  % System 5 (m. 12-14)
  <g, g>16[ r16 <bes, bes>16] r16 <a, a>16[ r16 <g, g>16] r16 <fis, fis>16[ r16 <d, d>16] r16 <e,! e!>16[ r16 <f, f>16] r16 | % m.12
  <g, g>16[ r16 <a, a>16] r16 <bes, bes>16[ r16 <b,! b!>16] r16 <c c'>16[ r16 <c, c>16] r16 <d,! d!>16[ r16 <e,! e!>16] r16 | % m.13
  <f, f>16[ r16 <aes, aes>16] r16 <ges, ges>16[ r16 <aes, aes>16] r16 <f, f>16[ r16 <aes, aes>16] r16 <ees, ees>16[ r16 <aes, aes>16] r16 | % m.14

  % System 6 (m. 15-17)
  <des, des>16[\sustainOn \clef treble r16 <f' f''>16] r16 <ees' ees''>16[ r16 <des' des''>16] r16 \clef bass <f f'>16[ r16 <des des'>16] r16 <bes, bes>16[ r16 <f, f>16] r16\sustainOff | % m.15
  <des, des>16[ r16 <bes, bes>16] r16 <c, c>16[ r16 <d,! d!>16] r16 <c, c>16[ r16 <f, f>16] r16 <c, c>16[ r16 <f, f>16] r16 | % m.16
  <c, c>16[ r16 <c c'>16] r16 <b,! b!>16[ r16 <c c'>16] r16 <bes, bes>16[ r16 <c c'>16] r16 <a, a>16[ r16 <c c'>16] r16 | % m.17

  % Page 16, System 1 (m. 18-20)
  <aes, aes>16[ r16 <c c'>16] r16 <e,! e!>16[ r16 <c c'>16] r16 <f, f>16[ r16 <c c'>16] r16 <ees, ees>16[ r16 <c c'>16] r16 | % m.18
  <c, c>16[ r16 <c c'>16] r16 <b,! b!>16[ r16 <c c'>16] r16 <bes, bes>16[ r16 <c c'>16] r16 <a, a>16[ r16 <c c'>16] r16 | % m.19
  <aes, aes>16[ r16 <c c'>16] r16 <e,! e!>16[ r16 <c c'>16] r16 <f, f>16[ r16 <c c'>16] r16 <ees, ees>16[ r16 <c c'>16] r16 | % m.20

  % System 2 (m. 21-23)
  <c, c>16[ r16 <c c'>16] r16 <e! e'!>16[-> r16 <d d'>16] r16 <c c'>16[ r16 <e e'>16] r16 <g g'>16[-> r16 <f f'>16] r16 | % m.21
  <e! e'!>16[ \clef treble r16 <g g'>16] r16 <bes bes'>16[-> r16 <a a'>16] r16 <g g'>16[ r16 <c' c''>16] r16 <e'! e''!>16[-> r16 <d' d''>16] r16 | % m.22
  <c' c''>16[ r16 <e'! e''!>16] r16 <f' f''>16[ r16 <e' e''>16] r16 <d' d''>16[ r16 <cis' cis''>16] r16 <d' d''>16[ r16 <b! b'!>16] r16 | % m.23

  % System 3 (m. 24-26)
  <c'! c''!>16[ r16 <a a'>16] r16 <bes bes'>16[ r16 <g g'>16] r16 <a a'>16[ r16 <fis fis'>16] r16 <g g'>16[ r16 <e! e'!>16] r16 | % m.24
  <f! f'!>16[ r16 <f' c''>16] r16 <f' c''>16[ r16 <f' c''>16] r16 <f' cis''>16[ r16 <f' cis''>16] r16 <f' cis''>16[ r16 <f' cis''>16] r16 | % m.25
  <f' g' d''>16[ r16 <f' g' d''>16] r16 <f' g' d''>16[ r16 <f' g' d''>16] r16 <f' g' bes' e''!>16[ r16 <f' g' bes' e''>16] r16 <f' g' bes' e''>16[ r16 <f' g' bes' e''>16] r16 | % m.26

  % System 4 (m. 27-29)
  <f f'>16[ r16 <f' c''>16] r16 <f' c''>16[ r16 <f' c''>16] r16 <f' cis''>16[ r16 <f' cis''>16] r16 <f' cis''>16[ r16 <f' cis''>16] r16 | % m.27
  <f' g' d''>16[ r16 <f' g' d''>16] r16 <f' g' d''>16[ r16 <f' g' d''>16] r16 <f' g' bes' e''!>16[ r16 <f' g' bes' e''>16] r16 <f' g' bes' e''>16[ r16 <f' g' bes' e''>16] r16 | % m.28
  <f' c''>16[ r16 <c' c''>16] r16 <f' c''>16[ r16 <c' c''>16] r16 <fis' c''>16[ r16 <c' c''>16] r16 <fis' c''>16[ r16 <c' c''>16] r16 | % m.29

  % System 5 (m. 30-32)
  <g' c''>16[ r16 <c' c''>16] r16 <g' c''>16[ r16 <c' c''>16] r16 <e'! c''>16[ r16 <c' c''>16] r16 <g' c''>16[ r16 <c' c''>16] r16 | % m.30
  <f' c''>16[ r16 <c' c''>16] r16 <f' c''>16[ r16 <c' c''>16] r16 <fis' c''>16[ r16 <c' c''>16] r16 <fis' c''>16[ r16 <c' c''>16] r16 | % m.31
  <g' c''>16[ r16 <c' c''>16] r16 <g' c''>16[ r16 <c' c''>16] r16 <e'! c''>16[ r16 <c' c''>16] r16 <g' c''>16[ r16 <c' c''>16] r16 \clef bass | % m.32

  % System 6 (m. 33-35)
  <f f'>16[ r16 <e! e'!>16] r16 <f f'>16[ r16 <d d'>16] r16 <c c'>16[ r16 <bes, bes>16] r16 <a, a>16[ r16 <g, g>16] r16 | % m.33
  <f, f>16[ r16 <cis cis'>16] r16 <d d'>16[ r16 <c! c'!>16] r16 <b,! b!>16[ r16 <a, a>16] r16 <g, g>16[ r16 <f, f>16] r16 | % m.34
  <g, g>16[ r16 <fis, fis>16] r16 <g, g>16[ r16 <f,! f!>16] r16 <ees, ees>16[ r16 <des, des>16] r16 <c, c>16[ r16 <bes,, bes,>16] r16 | % m.35

  % Page 17, System 1 (m. 36-38)
  <a,, a,>16[ r16 <g,, g,>16] r16 <a,, a,>16[ r16 <g,, g,>16] r16 <f,, f,>16[ r16 <ees,, ees,>16] r16 <des,, des,>16[ r16 <c,, c,>16] r16 | % m.36
  <c,, c,>16[\sustainOn r16 <f,, f,>16] r16 <a,, a,>16[ r16 <c, c>16] r16 <ees, ees>16[ r16 <f, f>16] r16 <a, a>16[ r16 <c c'>16] r16 | % m.37
  <ees ees'>16[ r16 <f f'>16] r16 \clef treble <a a'>16[ r16 <c' c''>16] r16 <ees' ees''>16[ r16 <f' f''>16] r16 <a' a''>16[\sustainOff r16 <b'! b''!>16] r16 | % m.38

  % System 2 (m. 39-41)
  <c'' c'''>16[ r16 <a' a''>16] r16 <bes' bes''>16[ r16 <gis' gis''>16] r16 <a' a''>16[ r16 <fis' fis''>16] r16 <g'! g''!>16[ r16 <e'! e''!>16] r16 | % m.39
  <f'! f''!>16[ r16 <f' f''>16] r16 <g' g''>16[ r16 <gis' gis''>16] r16 <a' a''>16[ r16 <gis' gis''>16] r16 <a' a''>16[ r16 <f' f''>16] r16 | % m.40
  <bes' bes''>16[ r16 <a' a''>16] r16 <g' g''>16[ r16 <f' f''>16] r16 <ees' ees''>16[ r16 <d' d''>16] r16 <c' c''>16[ r16 <bes bes'>16] r16 | % m.41

  % System 3 (m. 42-44)
  <a a'>16[ r16 <g g'>16] r16 <fis fis'>16[ r16 <a a'>16] r16 <g g'>16[ r16 <f! f'!>16] r16 <e! e'!>16[ r16 <g g'>16] r16 \clef bass | % m.42
  <f f'>16[ r16 <ees ees'>16] r16 <d d'>16[ r16 <c c'>16] r16 <bes, bes>16[ r16 <a, a>16] r16 <c c'>16[ r16 <bes, bes>16] r16 | % m.43
  <g, g>16[ r16 <bes, bes>16] r16 <ges, ges>16[ r16 <bes, bes>16] r16 <f, f>16[ \clef treble r16 <ees' ees''>16] r16 <d'! d''!>16[ r16 <c' c''>16] r16 | % m.44

  % System 4 (m. 45-47)
  <bes bes'>16[ r16 <a a'>16->] r16 <g g'>16[ r16 <f f'>16->] r16 \clef bass <ees ees'>16[ r16 <d d'>16->] r16 <c c'>16[ r16 <bes, bes>16->] r16 | % m.45
  <a, a>16[ r16 <g, g>16->] r16 <fis, fis>16[ r16 <a, a>16] r16 <g, g>16[ r16 <f,! f!>16->] r16 <e,! e!>16[ r16 <g, g>16] r16 | % m.46
  <f, f>16[ r16 <ees, ees>16] r16 <d, d>16[ r16 <c, c>16] r16 <bes,, bes,>16[ r16 <g,, g,>16] r16 <c, c>16[ r16 <aes,, aes,>16] r16 | % m.47

  % System 5 (m. 48-50)
  <f,, f,>16[ r16 <bes,, bes,>16] r16 <f,, f,>16[ r16 <b,,! b,!>16] r16 <f,, f,>16[ r16 <c,! c!>16] r16 <f,, f,>16[ r16 <ees, ees>16] r16 | % m.48
  <d, d>16[ r16 <bes,, bes,>16] r16 <c, c>16[ r16 <d, d>16] r16 <ees, ees>16[ r16 <c, c>16] r16 <a,,! a,!>16[ r16 <f,, f,>16] r16 | % m.49
  <bes,, bes,>16[ r16 <bes,, bes,>16] r16 <c, c>16[ r16 <d, d>16] r16 <ees, ees>16[ r16 <c, c>16] r16 <a,,! a,!>16[ r16 <f,, f,>16] r16 | % m.50

  % System 6 (m. 51-53)
  <bes,, bes,>16[ r16 <d, d>16] r16 <f, f>16[ r16 <bes, bes>16] r16 <d, d>16[ r16 <fis, fis>16] r16 <a, a>16[ r16 <d d'>16] r16 | % m.51
  <ees, ees>16[ r16 <g, g>16] r16 <e,! e!>16[ r16 <des des'>16] r16 <f, f>16[ r16 <d! d'!>16] r16 <c c'>16[ r16 <f, f>16] r16 | % m.52
  <bes,, bes,>16[ r16 <bes, bes>16] r16 <a, a>16[ r16 <aes, aes>16] r16 <g, g>16[ r16 <ges, ges>16] r16 <f, f>16[ r16 <ees, ees>16] r16 | % m.53

  % Page 18, System 1 (m. 54-56)
  <d, d>16[ r16 <bes, bes>16] r16 <a, a>16[ r16 <aes, aes>16] r16 <g, g>16[ r16 <ges, ges>16] r16 <f, f>16[ r16 <ees, ees>16] r16 | % m.54
  <d, d>16[ r16 <f, f>16] r16 <b,,! b,!>16[ r16 <g, g>16] r16 <c, c>16[ r16 <g, g>16] r16 <ees, ees>16[ r16 <g, g>16] r16 | % m.55
  <f,, f,>16[ r16 <a,, a,>16] r16 <c, c>16[ r16 <ees, ees>16] r16 <f,, f,>16[ r16 <a,, a,>16] r16 <c, c>16[ r16 <ees, ees>16] r16 | % m.56

  % System 2 (m. 57-61)
  <bes,, bes,>16[\sustainOn \clef treble r16 <bes bes'>16] r16 <d' d''>16[ r16 <bes bes'>16] r16 \clef bass <f f'>16[ r16 <d d'>16] r16 <bes, bes>16[ r16 <f, f>16] r16 | % m.57
  <d, d>16[ r16 <bes,, bes,>16] r16 <d, d>16[ r16 <f, f>16] r16 <bes, bes>16[ r16 <d d'>16] r16 <f f'>16[ r16 <bes bes'>16] r16 | % m.58
  \clef treble <d' d''>16[ r16 <bes bes'>16] r16 <d' d''>16[ r16 <f' f''>16] r16\sustainOff <bes' d'' f'' bes''>8\arpeggio r8 <f' bes' d'' f''>8\arpeggio r8 | % m.59
  <bes d' f' bes'>4\arpeggio\sustainOn \clef bass r8. <bes, d f bes>16 <bes, d f bes>4 r8. <bes,, bes,>16 | % m.60
  << { <bes,, bes,>1 } { s2. s4\sustainOff } >> \bar "|." | % m.61
}

\score {
  \new PianoStaff <<
    \new Staff = "upper" \upper
    \new Staff = "lower" \lower
  >>
  \layout {}
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "upper" \upper
      \new Staff = "lower" \lower
    >>
  }
  \midi {
    \tempo 2 = 76
  }
}
