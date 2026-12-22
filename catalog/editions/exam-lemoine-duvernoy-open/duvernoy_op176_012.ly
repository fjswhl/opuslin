\version "2.26.0"

\header {
  title = "École primaire, Op. 176 — No. 12"
  composer = "Jean-Baptiste Duvernoy (1802-1880)"
  tagline = ##f
}

rh = {
  \clef treble
  \key g \major
  \time 6/8
  \tempo "Moderato" 4. = 66

  r4_\markup { \italic "dolce leggiero" } r8 g''8( d'' b') | % m.1
  r4 r8 fis''8( d'' c'') | % m.2
  r4 r8 a''8( d'' c'') | % m.3
  r4 r8 g''8( d'' b') | % m.4
  r4_\markup { \italic "cresc." } r8 b''8( g'' d'') | % m.5
  r4_\markup { \italic "cresc." } r8 a''8( g'' e'') | % m.6
  r4_\markup { \italic "dim." } r8 a''8( g'' e'') | % m.7
  r4 r8 a''8( fis'' d'') | % m.8
  r4_\markup { \italic "dolce" } r8 g''8( d'' b') | % m.9
  r4 r8 fis''8( d'' c'') | % m.10
  r4 r8 a''8( d'' c'') | % m.11
  r4 r8 g''8( d'' b') | % m.12
  r4 r8 b''8( g'' d'') | % m.13
  r4 r8 a''8( e'' c'') | % m.14
  r4 r8 a''8( fis'' d'') | % m.15
  g''4. r4 r8 | % m.16
  r4\f r8 a''8( fis'' d'') | % m.17
  r4 r8 a''8( e'' cis'') | % m.18
  r4 r8 a''8( e'' cis'') | % m.19
  r4 r8 a''8( fis'' d'') | % m.20
  r4\f r8 d'''8( a'' fis'') | % m.21
  r4\f r8 b''8( g'' e'') | % m.22
  r4_\markup { \italic "dim." } r8 e''8( cis'' a') | % m.23
  d''4.~ d''8 r8 r8 | % m.24
  r4_\markup { \italic "dolce leggiero" } r8 g''8( d'' b') | % m.25
  r4 r8 fis''8( d'' c'') | % m.26
  r4 r8 a''8( d'' c'') | % m.27
  r4 r8 g''8( d'' b') | % m.28
  r4_\markup { \italic "cresc." } r8 b''8( g'' d'') | % m.29
  r4_\markup { \italic "cresc." } r8 a''8( g'' e'') | % m.30
  r4_\markup { \italic "dim." } r8 a''8( g'' e'') | % m.31
  r4_\markup { \italic "dim." } r8 a''8( fis'' d'') | % m.32
  r4_\markup { \italic "dolce" } r8 g''8( d'' b') | % m.33
  r4 r8 fis''8( d'' c'') | % m.34
  r4 r8 a''8( d'' c'') | % m.35
  r4 r8 g''8( d'' b') | % m.36
  r4 r8 b''8( g'' d'') | % m.37
  r4 r8 a''8( e'' c'') | % m.38
  r4 r8 a''8( fis'' d'') | % m.39
  r4 r8 g''8( d'' b') | % m.40
  r4 r8 g''8( e'' c'') | % m.41
  r4 r8 g''8( d'' b') | % m.42
  r4 r8 g''8( es'' c'') | % m.43
  r4 r8 g''8( d'' b') | % m.44
  r4_\markup { \italic "dim." } r8 b''8( g'' d'') | % m.45
  r4_\markup { \italic "ritard." } r8 g''8( d'' b') | % m.46
  r4 r8 b''8( g'' d'') | % m.47
  <g' b' d'' g''>2\pp\arpeggio\fermata r4 | % m.48
  \bar "|."
}

lh = {
  \clef bass
  \key g \major
  \time 6/8

  g8( b d') r4 r8 | % m.1
  a8( c' d') r4 r8 | % m.2
  fis8( a d') r4 r8 | % m.3
  g8( b d') r4 r8 | % m.4
  b,8( d g) r4 r8 | % m.5
  c8( e a) r4 r8 | % m.6
  cis8( e a) r4 r8 | % m.7
  d8( fis a) r4 r8 | % m.8
  g8( b d') r4 r8 | % m.9
  a8( c' d') r4 r8 | % m.10
  fis8( a d') r4 r8 | % m.11
  g8( b d') r4 r8 | % m.12
  b,8( d g) r4 r8 | % m.13
  c8( e a) r4 r8 | % m.14
  d8( a c') r4 r8 | % m.15
  <g b>4. r4 r8 | % m.16
  fis8( a d') r4 r8 | % m.17
  g8( a cis') r4 r8 | % m.18
  g8( a cis') r4 r8 | % m.19
  fis8( a d') r4 r8 | % m.20
  fis8( a d') r4 r8 | % m.21
  g8( b e') r4 r8 | % m.22
  a8( e' g') r4 r8 | % m.23
  fis'8(\> e' d' c'! b a)\! | % m.24
  g8( b d') r4 r8 | % m.25
  a8( c' d') r4 r8 | % m.26
  fis8( a d') r4 r8 | % m.27
  g8( b d') r4 r8 | % m.28
  b,8( d g) r4 r8 | % m.29
  c8( e a) r4 r8 | % m.30
  cis8( e a) r4 r8 | % m.31
  d8( fis a) r4 r8 | % m.32
  g8( b d') r4 r8 | % m.33
  a8( c' d') r4 r8 | % m.34
  fis8( a d') r4 r8 | % m.35
  g8( b d') r4 r8 | % m.36
  b,8( d g) r4 r8 | % m.37
  c8( e a) r4 r8 | % m.38
  d8( a c') r4 r8 | % m.39
  g8( b d') r4 r8 | % m.40
  g8( c' e') r4 r8 | % m.41
  g8( b d') r4 r8 | % m.42
  g8( c' es') r4 r8 | % m.43
  g8( b d') r4 r8 | % m.44
  g8( b d') r4 r8 | % m.45
  g8( b d') r4 r8 | % m.46
  g8( b d') r4 r8 | % m.47
  <g b d'>2\arpeggio\fermata r4 | % m.48
  \bar "|."
}

music = \new PianoStaff <<
  \new Staff = "rh" \rh
  \new Staff = "lh" \lh
>>

\score {
  \music
  \layout {}
}

\score {
  \unfoldRepeats \music
  \midi {
    \tempo 4. = 66
  }
}
