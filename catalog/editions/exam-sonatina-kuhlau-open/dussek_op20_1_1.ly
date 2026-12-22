\version "2.26.0"

\header {
  title = "Sonatina in G major, Op. 20 No. 1 — I. Allegro non tanto"
  composer = "Jan Ladislav Dussek (1760–1812)"
  tagline = ##f
}

upper = {
  \clef treble
  \key g \major
  \time 4/4
  \tempo "Allegro non tanto"

  g'4\f <b g'>2 <c' a'>8.( <b g'>16) | % m.1
  <b g'>8-! r8 <e' c''>4( <d' b'>8-!) r8 <b' d''>4~ | % m.2
  <b' d''>8-! r8 <e'' g''>4. <d'' fis''>8-! <c'' e''>8-! <b' d''>8-! | % m.3
  <a' c''>4.( <g' b'>8) b'16( g' a' b' c'' d'' e'' fis'' | % m.4

  g''4.\p) b''8( d''' b'' e''' c''' | % m.5
  d'''4.) b''8( g'' d'' g'' e'' | % m.6
  d''8) b''4( g''8 fis'' e'' a'' cis'' | % m.7

  d''16 e'' d'' cis'' d'' e'' fis'' g'' a'' g'' fis'' e'' d'' c''! b' a' | % m.8
  g'4) <b g'>2 <c' a'>8.( <b g'>16) | % m.9
  <b g'>8-! r8 <e' c''>4( <d' b'>8-!) r8 <b' d''>4~ | % m.10
  <b' d''>8-! r8 \appoggiatura g'8 <e'' g''>4. <d'' fis''>8-! <c'' e''>8-! <b' d''>8-! | % m.11

  <a' c''>4.( <g' b'>8) b'16( g' a' b' c'' d'' e'' fis'' | % m.12
  g''4.\p) b''8( d''' b'' e''' c''' | % m.13
  d'''4.) b''8( g'' d'' g'' e'' | % m.14

  d''8) b''4( g''8 fis'' e'' a'' cis'' | % m.15
  d''16 e'' d'' cis'' d'' e'' fis'' g'' a'' g'' fis'' e'' d'' c''! b' a' | % m.16
  gis'4.\p) b'16( a' gis'8-.) b'8-. e''8-. gis''8-. | % m.17
  a''4. e''16( c'' a' c'' e'' d'' c'' b' a' g'! | % m.18

  fis'4.)_\markup { \italic "cresc." } a'16( g' fis'8-.) a'8-. d''8-. fis''8-. | % m.19
  g''4. d''16( b' g' a' b' a' g' fis' e' d' | % m.20
  cis'4.\f) e'8( g'4.) a'8( | % m.21
  cis''4.\p) e''8( a''4.) cis'''8( | % m.22
  d'''4.\pp) d''8( ees''4.) cis''8( | % m.23

  d''4.) c''!8( a'4.) fis'8( | % m.24
  g'4\f) <b g'>2 <c' a'>8.( <b g'>16) | % m.25
  <b g'>8-! r8 <e' c''>4( <d' b'>8-!) r8 <b' d''>4~ | % m.26
  <b' d''>8-! r8 \appoggiatura g'8 <e'' g''>4. <d'' fis''>8-! <c'' e''>8-! <b' d''>8-! | % m.27
  <a' c''>4.( <g' b'>8) b'16( g' a' b' c'' d'' e'' fis'' | % m.28

  g''4.\p) e''8( c'' e'' d'' b' | % m.29
  a'4.) c''8( b'16) g'16( a' b' c'' d'' e'' fis'') | % m.30

  g''8\f( e'' g'' d'' c'' e'' d'') g''8( | % m.31
  fis''8 a'' a' d'') b'8 d''8( c'' e'' | % m.32

  d''8 dis'' e'' c'' b' d''! c'' a' | % m.33
  g'8) r8 <e' c''>2\p( <d' b'>4) | % m.34
  <c' a'>8 r8 <b' g''>4\f( <c'' a''>4) <b' g''>4~ | % m.35

  <b' g''>8 r8 <c'' e''>2\p( <b' d''>4 | % m.36
  <a' c''>8) r8 <b d' g'>4\f <b d' g'>4 <b d' g'>4 | % m.37
  <b g'>8 r8 <c' fis'>8 r8 <b g'>8 r8 <c' fis'>8 r8 | % m.38
  <c' fis'>2( <b g'>4) r4 \bar "|." | % m.39
}

lower = {
  \clef bass
  \key g \major
  \time 4/4

  << { r8 g8 g g g g g g } \\ { g,1 } >> | % m.1
  << { r8 g8 g g g g g g } \\ { g,1 } >> | % m.2
  g,8[( g8) g8 g8] g4 r4 | % m.3
  fis8( d e fis g4) r4 \clef treble | % m.4

  b16( g' d' g' b g' d' g' b g' d' g' c' g' e' g') | % m.5
  b16( g' d' g' b g' d' g' b g' d' g' c' g' e' g') | % m.6
  b16( g' d' g' b g' d' g' a g' e' g' a g' e' g') | % m.7

  <d' fis'>4 r4 r2 \clef bass | % m.8
  << { r8 g8 g g g g g g } \\ { g,1 } >> | % m.9
  << { r8 g8 g g g g g g } \\ { g,1 } >> | % m.10
  g,8[( g8) \grace s8 g8 g8] g4 r4 | % m.11

  fis8( d e fis g4) r4 \clef treble | % m.12
  b16( g' d' g' b g' d' g' b g' d' g' c' g' e' g') | % m.13
  b16( g' d' g' b g' d' g' b g' d' g' c' g' e' g') | % m.14

  b16( g' d' g' b g' d' g' a g' e' g' a g' e' g') | % m.15
  <d' fis'>4 r4 r2 \clef bass | % m.16
  r8 <b d' e'>8 <b d' e'> <b d' e'> <b d' e'>4 r4 | % m.17
  r8 <c'! e'>8 <c' e'> <c' e'> <c' e'>4 r4 | % m.18

  r8 <d a c'>8 <d a c'> <d a c'> <d a c'>4 r4 | % m.19
  r8 <d g b>8 <d g b> <d g b> <d g b>4 r4 | % m.20
  r8 <e g a>8 <e g a>8 r8 r8 <a cis'>8 <a cis'>8 r8 | % m.21
  r8 \clef treble <e' g' a'>8 <e' g' a'>8 r8 r8 <a e' g'>8 <a e' g'>8 r8 | % m.22
  r8 <d' fis' a'>8 <d' fis' a'>8 r8 r8 <g' bes'>8 <g' bes'>8 r8 | % m.23

  r8 <d' g'>8 <d' g'>8 r8 r8 \clef bass <a c'!>8 <a c'>8 r8 | % m.24
  << { r8 g8 g g g g g g } \\ { g,1 } >> | % m.25
  << { r8 g8 g g g g g g } \\ { g,1 } >> | % m.26
  g,8[( g8) \grace s8 g8 g8] g4 r4 | % m.27
  fis8( d e fis g4) r4 | % m.28

  g16( e' c' e' g e' c' e' g e' c' e' g d' b d') | % m.29
  fis16( d' a d' fis d' a d' g d' b d' g d' b d') | % m.30

  g16( e' c' e' g e' c' e' g e' c' e' g d' b d') | % m.31
  a16( d' c' d' fis d' a d' g d' b d' g e' c' e') | % m.32

  g16( d' b d') c16( a e a d b g b d a fis a) | % m.33
  g,8( g8) g8 g8 g8 g8 g8 g8 | % m.34
  g,8( g8) g8 g8 g8 g8 g8 g8 | % m.35

  g,8( g8) g8 g8 g8 g8 g8 g8 | % m.36
  g,8( g8) g8 g8 g8 g8 g8 g8 | % m.37
  g,8( b, d d, g, b, d d, | % m.38
  g,4 d, g,,) r4 \bar "|." | % m.39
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
  \midi { \tempo 4 = 120 }
}
