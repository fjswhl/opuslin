\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 10"
  subtitle = "Exercise in Thirds"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key c \major
  \time 4/4
  \tempo "Allegro vivace" 4 = 132

  % Page 1 (p. 34), System 1 (m. 1-2)
  r4 \ottava #1 <e''' g'''>16(\f\> <dis''' fis'''> <e''' g'''> <d'''! f'''!> <c''' e'''> <b'' dis'''> <c''' e'''> <b'' d'''!> <a'' c'''> <gis'' b''> <a'' c'''> <g''! b''>\! \ottava #0 | % m.1
  <f'' a''>16\p <e'' gis''> <f'' a''> <e'' g''!> <d'' f''> <cis'' e''> <d'' f''> <c''! e''> <b' d''> <c'' e''> <b' d''> <c'' e''> <d'' f''> g' <b' g''> g') | % m.2

  % System 2 (m. 3-4)
  <c'' e''>16(\f <b' dis''> <c'' e''> <d''! f''> <e'' g''>\> <dis'' fis''> <e'' g''> <d''! f''!> <c'' e''> <b' dis''> <c'' e''> <b' d''!> <a' c''> <gis' b'> <a' c''> <g'! b'>\! | % m.3
  <f' a'>16\p <e' gis'> <f' a'> <e' g'!> <d' f'> <cis' e'> <d' f'> <c'! e'> <b d'> <c' e'> <b d'> <c' e'> <d' f'> g <d' g'> f') | % m.4

  % System 3 (m. 5-6)
  <c' e'>16\pp_\markup { \italic "leggiermente." } <d' f'> <c' e'> <d' f'> <e' g'> <d' f'> <e' g'> <d' f'> <c' e'> <d' f'> <c' e'> <d' f'> <e' g'> a <cis' a'> g' | % m.5
  <d' f'>16 <e' g'> <d' f'> <e' g'> <f' a'> <e' g'> <f' a'> <e' g'> <d' f'> <e' g'> <d' f'> <e' g'> <f' a'> b <dis' b'> a' | % m.6

  % System 4 (m. 7-8)
  <e' g'>16_\markup { \italic "cresc." } <fis' a'> <e' g'> <fis' a'> <g' b'> <fis' a'> <g' b'> <fis' a'> <e' g'> <fis' a'> <e' g'> <fis' a'> <g' b'> c'! <e' c''> bes' | % m.7
  <f'! a'>16 <g' bes'> <f' a'> <g' bes'> <a' c''> <g' bes'> <a' c''> <g' bes'> <f' a'> <g' bes'> <f' a'> <g' bes'> <a' c''> d'\f <fis' d''> c'' | % m.8

  % System 5 (m. 9-10)
  <g' b'!>8\fz r8 \ottava #1 <b''' d''''>16(\> <ais''' cis''''> <b''' d''''> <a'''! c''''!> <g''' b'''> <fis''' ais'''> <g''' b'''> <fis''' a'''!> <e''' g'''> <dis''' fis'''> <e''' g'''> <d'''! fis'''>\! \ottava #0 | % m.9
  <c''' e'''>16\p <b'' dis'''> <c''' e'''> <b'' d'''!> <a'' c'''> <gis'' b''> <a'' c'''> <g''! b''> <fis'' a''> d'' <g'' b''> d'' <a'' c'''> d'' <fis'' d'''> d'') | % m.10

  % Page 2 (p. 35), System 1 (m. 11-12)
  <g'' b''>16(\f <fis'' ais''> <g'' b''> <a''! c'''> <b'' d'''>\> <ais'' cis'''> <b'' d'''> <a''! c'''!> <g'' b''> <fis'' ais''> <g'' b''> <fis'' a''!> <e'' g''> <dis'' fis''!> <e'' g''> <d''! fis''>\! | % m.11
  <c'' e''>16\p <b' dis''> <c'' e''> <b' d''!> <a' c''> <gis' b'> <a' c''> <g'! b'> <fis' a'> d' <g' b'> d' <a' c''> d' <fis' d''> d') | % m.12

  % System 2 (m. 13-14)
  <g' b'>16( <fis' ais'> <g' b'> <a'! c''> <b' d''>_\markup { \italic "cresc." } <ais' cis''> <b' d''> <c''! e''> <d'' f''!> <cis'' e''> <d'' f''> <e'' g''> <f'' a''> g' <d'' f''> g') | % m.13
  <c''! e''>16(\f <b' dis''> <c'' e''> <d''! f''> <e'' g''> <dis'' fis''> <e'' g''> <f''! a''> <g'' bes''> <fis'' a''> <g'' bes''> <a'' c'''> <bes'' d'''> c'' <g'' bes''> c'') | % m.14

  % System 3 (m. 15-17)
  <f''! a''>16\p_\markup { \italic "dolce." } c'' <a'' c'''> <gis'' b''!> <a'' c'''> c'' <f'' a''> c'' <dis'' fis''> c'' <e'' g''!> c'' <e'' g''> c'' <e'' g''> c'' | % m.15
  <f''! a''>16 c'' <a'' c'''> <gis'' b''> <a'' c'''> c'' <f'' a''> c'' <dis'' fis''> c'' <e'' g''!> c'' <e'' g''> c'' <e'' g''> c'' | % m.16
  <d''! f''!>16_\markup { \italic "cresc." } g' <f'' a''> <e'' g''> <d'' f''> <c'' e''> <b' d''> <a' c''> <g' b'> <a' c''> <b' d''> <c'' e''> <d'' f''> <e'' g''> <f'' a''> <g'' b''> | % m.17

  % System 4 (m. 18-20)
  <a'' c'''>16 <gis'' b''> <a'' c'''> <g''! b''> <f'' a''> <e'' g''> <d'' f''> <c'' e''> <b' d''> <c'' e''> <d'' f''> <e'' g''> <f'' a''> <g'' b''> <a'' c'''> <b'' d'''> | % m.18
  <c''' e'''>16\f <b'' dis'''> <c''' e'''> <b'' d'''!> <a'' c'''> <g'' b''> <f'' a''> <e'' g''> <d'' f''> <e'' g''> <f'' a''> <g'' b''> <a'' c'''> <b'' d'''> <c''' e'''> <d''' f'''> | % m.19
  \ottava #1
  <e''' g'''>16 <dis''' fis'''> <e''' g'''> <d'''! f'''!> <c''' e'''> <b'' d'''> <a'' c'''> <g'' b''> <f'' a''> <g'' b''> <a'' c'''> <b'' d'''> <c''' e'''> <d''' f'''> <e''' g'''> <f''' a'''> | % m.20

  % System 5 (m. 21-23)
  <e''' g'''>16\ff <dis''' fis'''> <e''' g'''> <f'''! a'''> <g''' b'''> <fis''' ais'''> <g''' b'''> <a'''! c''''> <d'''' f''''!> <c'''' e''''> <b''' d''''> <a''' c''''> <g''' b'''> <f'''! a'''> <e''' g'''> <d''' f'''> | % m.21
  \ottava #0
  <c''' e'''>16 <b'' d'''> <a'' c'''> <g'' b''> <f'' a''> <e'' g''> <d'' f''> <c'' e''> <b' d''> <a' c''> <g' b'> <f' a'> <e' g'> <d' f'> <cis' e'> <d' f'> | % m.22
  <c'! e'>16 g <b dis'> <c' e'> <d'! f'>\fz <e' g'> <f' a'> <g' b'> <a' c''> <b' d''> <c'' e''> <d'' f''> <e'' g''> <f'' a''> <g'' b''> <a'' c'''> | % m.23

  % System 6 (m. 24-27)
  \ottava #1
  <b'' d'''>16 <c''' e'''> <d''' f'''> <e''' g'''> <f''' a'''> <g''' b'''> <a''' c''''> <b''' d''''> <c'''' e''''> <b''' dis''''> <c'''' e''''> <b''' dis''''> <c'''' e''''> <b''' dis''''> <c'''' e''''> <b''' dis''''> | % m.24
  <c'''' e''''>16\ff g''' <c'''' e''''> <b''' d''''!> <a''' c''''> <g''' b'''> <f''' a'''> <e''' g'''> <d''' f'''> <c''' e'''> <b'' d'''> <a'' c'''> <g'' b''> <f'' a''> <e'' g''> <d'' f''> | % m.25
  <c'' e''>8 r8 <g'' c''' e''' g'''>8 r8 \ottava #0 g8 r8 <b' d'' f'' g'' b''>8 r8 | % m.26
  <c'' e'' g'' c'''>8 r8 c'8 r8 r2 \bar "|." | % m.27
}

lower = {
  \clef bass
  \key c \major
  \time 4/4

  % Page 1 (p. 34), System 1 (m. 1-2)
  <c, c>1 | % m.1
  f,8 r8 <f a d'>8 r8 g,8 r8 <g b d'>8 r8 | % m.2

  % System 2 (m. 3-4)
  <c c'>8 r8 <g,, g,>2. | % m.3
  f,8 r8 <a, d f>8 r8 g,8 r8 <b, d>8 r8 | % m.4

  % System 3 (m. 5-6)
  <c g>8 r8 <b, g>8 r8 <c g>8 r8 r8 <a,, a,>8-. | % m.5
  <d, d>8-. r8 <cis a>8-. r8 <d a>8-. r8 r8 <b,, b,>8-. | % m.6

  % System 4 (m. 7-8)
  <e, e>8-. r8 <dis b>8-. r8 <e b>8-. r8 r8 <c, c>8-. | % m.7
  <f, f>8-. r8 <e c'>8-. r8 <f c'>8-. r8 r8 <d, d>8-. | % m.8

  % System 5 (m. 9-10)
  <g, b, d g>1\arpeggio | % m.9
  c8 r8 <c' e' a'>8 r8 d8 r8 <d' fis' a'>8 r8 | % m.10

  % Page 2 (p. 35), System 1 (m. 11-12)
  <g, g>8 r8 <d,, d,>2. | % m.11
  c,8 r8 <c e a>8 r8 d,8 r8 <d fis a>8 r8 | % m.12

  % System 2 (m. 13-14)
  <g, g>8 r8 <f b>8 r8 r4 <b, g>8 r8 | % m.13
  <c c'>8 r8 <c' g'>8 r8 r4 <e c'>8 r8 | % m.14

  % System 3 (m. 15-17)
  <f, f>8 r8 <f c'>8 r8 <c, c>8 r8 <c c'>8 r8 | % m.15
  <f, f>8 r8 <f c'>8 r8 <c, c>8 r8 <c c'>8 r8 | % m.16
  <d, d>8 r8 r8 <f, f>8 <g, g>8 r8 r8 <e, e>8 | % m.17

  % System 4 (m. 18-20)
  <a, a>8 r8 r8 <f, f>8 <b, b>8 r8 r8 <g, g>8 | % m.18
  <c c'>8 r8 r8 <a, a>8 <d d'>8 r8 r8 <b, b>8 | % m.19
  <e e'>8 r8 r8 <c, c>8 <f, f>8 r8 r8 <d, d>8 | % m.20

  % System 5 (m. 21-23)
  <g, c e g>2 <g,, g,>8 r8 <d g b>8 r8 | % m.21
  <c, c>8 r8 <c g c'>8 r8 <f,, f,>8 r8 <a, d f>8 r8 | % m.22
  <g,, g,>8 r8 <g, g>2.~ | % m.23

  % System 6 (m. 24-27)
  <g, g>2~ <g, g>8 f8-. d8-. b,8-. | % m.24
  g,8 r8 <g,, g,>8 r8 <c, c>8 r8 <e, e>8 r8 | % m.25
  <g, g>8 r8 <g c' e' g'>8 r8 <g,, g,>8 r8 <g, b, d g>8 r8 | % m.26
  <c e g c'>8 r8 <c, c>8 r8 r2 \bar "|." | % m.27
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
    \tempo 4 = 132
  }
}
