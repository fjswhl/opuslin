\version "2.26.0"

\header {
  title = "Sonatina in G major, Op. 20 No. 1 — II. Rondo"
  subtitle = "Allegretto. Tempo di Minuetto"
  composer = "Jan Ladislav Dussek (1760–1812)"
  tagline = ##f
}

upper = {
  \clef treble
  \key g \major
  \time 3/8
  \tempo "Allegretto. Tempo di Minuetto"

  \partial 8 d''16.\p( b'32 |
  g''8-!) g''8-! b''16.( g''32 | % m.1
  d''4) b'16.( g'32 | % m.2
  c''8-!) c''8-! cis''16( d'' | % m.3
  a'4) b'16( c'' | % m.4
  d''8-!) d''8-! g''16( d'' | % m.5
  c''4) e''16( c'' | % m.6
  a'8-!) \acciaccatura b'8 a'16( g' a' b' | % m.7
  g'8) r8 d''16.\f( b'32 | % m.8

  g''8-!) g''8-! b''16.( g''32 | % m.9
  d''4) b'16.( g'32 | % m.10
  c''8-!) c''8-! cis''16( d'' | % m.11
  a'4) b'16( c'' | % m.12
  d''8-!) d''8-! g''16( d'' | % m.13
  c''4) e''16( c'' | % m.14
  a'8-!) \acciaccatura b'8 a'16( g' a' b' | % m.15
  g'8) r8 d''16_\markup { \italic "dolce" }( fis'' | % m.16

  g''16\p d'' b'' g'' a'' fis'' | % m.17
  g''16 d'' b'' g'' a'' fis'' | % m.18
  g''16 d'' c''' d'' b'' d'' | % m.19
  b''16 a'' fis'' d'' e'' fis'') | % m.20
  g''16( d'' b'' g'' a'' fis'' | % m.21
  g''16 d'' b'' g'' a'' fis'' | % m.22
  g''16 b'' a'' g'' fis'' e'') | % m.23
  e''16\pp( d'' cis'' d'' e'' fis'') | % m.24

  g''8-!\p g''8-! b''16.( g''32 | % m.25
  d''4) b'16.( g'32 | % m.26
  c''8-!) c''8-! cis''16( d'' | % m.27
  a'4) b'16( c'' | % m.28
  d''8-!) d''8-! g''16( b'' | % m.29
  d'''4) b''16( g'') | % m.30
  \acciaccatura b''8 a''16( gis'' a'' b'' c''' a'' | % m.31
  g''!16 fis'' e'' d'' cis'' c''! | % m.32
  b'8-!) b'8-! d''16( b' | % m.33
  g''4) d''16( b' | % m.34
  a'8-!) \acciaccatura b'8 a'16( g' a' b') | % m.35
  g'16(\< a' b' c'' d'' e''\! | % m.36
  d''16\f cis'' d'' e'' fis'' d'' | % m.37
  g''8) r8 \bar "||" \key g \minor g'16\f^\markup { \bold "Minore." }( bes' | % m.38

  d''8-!) cis''8-! d''8-! | % m.39
  a'4(\> bes'8)\! | % m.40
  a'4(\> g'8)\! | % m.41
  g'16( fis' a' g' d'8-!) | % m.42
  g'8-!\p aes'8-! g'8-! | % m.43
  f'!4( g'8) | % m.44
  aes'8-! bes'8-! aes'8-! | % m.45
  g'4( a'!8) | % m.46
  bes'8( a'8) bes'8-! | % m.47
  fis'8( g'8) ees'8-! | % m.48
  d'16( f'! bes' d'' c'' a' | % m.49
  bes'16 c'' bes' a') g'16\f( bes' | % m.50

  d''8-!) cis''8-! d''8-! | % m.51
  a'8(\> c''!8) bes'8-!\! | % m.52
  a'8(\> d''8) g'8-!\! | % m.53
  g'16( fis' a' g' d'8-!) | % m.54
  g'8-!\p aes'8-! g'8-! | % m.55
  f'!4( g'8) | % m.56
  aes'8-! bes'8-! aes'8-! | % m.57
  g'8( aes'8 a'!8) | % m.58
  bes'8( a'8) bes'8-! | % m.59
  fis'8( g'8) ees'8-! | % m.60
  d'16( f'! d' f' ees' c' | % m.61

  bes16 a bes c' d' ees' | % m.62
  f'8-!) g'16( f' g' f' | % m.63
  bes'16 f' d'' bes' f''8-!) | % m.64
  d''8-!_\markup { \italic "cresc." } ees''16( d'' ees'' d'' | % m.65
  fis''16 d'' a'' fis'' d'''8-!) | % m.66
  g''16\f( a'' bes'' c''' bes'' a'' | % m.67
  g''16 a'' bes'' c''' bes'' a'' | % m.68
  g''16 a'' bes'' c''' d''' c''' | % m.69
  bes''16 a'' g'' f''! ees'' d'') | % m.70
  c''16\p( d'' ees'' f'' ees'' d'' | % m.71
  c''16 d'' ees'' f'' ees'' d'' | % m.72
  c''16 d'' ees'' f'' g'' f'' | % m.73
  f''16 ees'' d'' c'' bes' a') | % m.74
  fis'16( g' a' g' fis' g') | % m.75
  a'16_\markup { \italic "cresc." }( g' fis' g' a' g' | % m.76
  fis'16 g' a' g' fis' g' | % m.77
  a'16\< b'! c'' d'' e''! fis''\! | % m.78

  \bar "||" \key g \major
  g''8-!\f^\markup { \bold "Maggiore." }) g''8-! b''16.( g''32 | % m.79
  d''4) b'16.( g'32 | % m.80
  c''8-!) c''8-! cis''16( d'' | % m.81
  a'4) b'16( c'' | % m.82
  d''8-!) d''8-! g''16( d'' | % m.83
  c''4) e''16( c'' | % m.84
  a'8-!) \acciaccatura b'8 a'16( g' a' b' | % m.85
  g'8) r8 d''16_\markup { \italic "dolce" }( fis'' | % m.86

  g''16\p d'' b'' g'' a'' fis'' | % m.87
  g''16 d'' b'' g'' a'' fis'' | % m.88
  g''16 d'' c''' d'' b'' d'' | % m.89
  b''16 a'' fis'' d'' e'' fis'') | % m.90
  g''16( d'' b'' g'' a'' fis'' | % m.91
  g''16 d'' b'' g'' a'' fis'' | % m.92
  g''16 b'' a'' g'' fis'' e'') | % m.93
  e''16\pp( d'' cis'' d'' e'' fis'') | % m.94

  g''8-!\p g''8-! b''16.( g''32 | % m.95
  d''4) b'16.( g'32 | % m.96
  c''8-!) c''8-! cis''16( d'' | % m.97
  a'4) b'16( c'' | % m.98
  d''8-!) d''8-! g''16( b'' | % m.99
  d'''4) b''16( g'') | % m.100
  \acciaccatura b''8 a''16( gis'' a'' b'' c''' a'' | % m.101
  g''!16 fis'' e'' d'' cis'' c''! | % m.102
  b'8-!) b'8-! d''16( b' | % m.103
  g''4) d''16( b' | % m.104
  a'8-!) \acciaccatura b'8 a'16( g' a' b') | % m.105
  g'16(\< a' b' c'' d'' e''\! | % m.106
  d''16\f cis'' d'' e'' fis'' d'' | % m.107
  g''8) r8 r8 | % m.108
  <b d' g'>4 r8 | % m.109
  <b d' g'>4 r8 \bar "|." | % m.110
}

lower = {
  \clef bass
  \key g \major
  \time 3/8

  \partial 8 r8 |
  g16( d' b d' b d') | % m.1
  g16( d' b d' b d') | % m.2
  g16( e' c' e' c' e') | % m.3
  fis16( d' c' d' c' d') | % m.4
  g16( d' b d' b d') | % m.5
  c16( a e a e a) | % m.6
  d16[( c' \grace s8 fis16 c' d c')] | % m.7
  <g b>8-. g,8-. r8 | % m.8

  g16( d' b d' b d') | % m.9
  g16( d' b d' b d') | % m.10
  g16( e' c' e' c' e') | % m.11
  fis16( d' c' d' c' d') | % m.12
  g16( d' b d' b d') | % m.13
  c16( a e a e a) | % m.14
  d16[( c' \grace s8 fis16 c' d c')] | % m.15
  <g b>8-. g,8-. r8 \clef treble | % m.16

  <g g'>8 r8 <g' b'>8~ | % m.17
  <g' b'>8 r8 <g' b'>8~ | % m.18
  <g' b'>8 <fis' a'>8( g'8 | % m.19
  d'8) r8 r8 \clef bass | % m.20
  <b d'>8( g8 <c' d'>8) | % m.21
  <b d'>8( g8 <c' d'>8) | % m.22
  <b d'>8 r8 <a cis' g'>8 | % m.23
  <d' fis'>8 r8 r8 | % m.24

  g16( d' b d' b d') | % m.25
  g16( f'! d' f' d' f') | % m.26
  g16( e' c' e' c' e') | % m.27
  fis!16( d' c' d' c' d') | % m.28
  g16( d' b d' b d') | % m.29
  g16( d' b d' b d') | % m.30
  \grace s8 fis16( d' c' d' c' d') | % m.31
  <g b>8 r8 r8 | % m.32
  d16( b g b g b) | % m.33
  d16( b g b g b) | % m.34
  d16[( c' \grace s8 fis16 c' d c')] | % m.35
  <g b>8 r8 r8 | % m.36
  <d a c'>8 <d a c'>8 <d a c'>8 | % m.37
  <g b>8 r8 \bar "||" \key g \minor g16( bes | % m.38

  d'8-!) cis'8-! d'8-! | % m.39
  <fis c'! ees'>4( <g bes d'>8) | % m.40
  <fis c' ees'>4( <g bes d'>8) | % m.41
  <d bes d'>8 r8 r8 | % m.42
  ees16( bes f! bes ees bes | % m.43
  d16 bes d bes ees bes) | % m.44
  f16( bes g bes f bes | % m.45
  ees16 bes ees bes f bes) | % m.46
  g16( bes fis bes g bes | % m.47
  d16 bes ees bes g bes) | % m.48
  f!8 r8 <f ees'>8( | % m.49
  <bes d'>8) r8 g16( bes | % m.50

  d'8-!) cis'8-! d'8-! | % m.51
  <fis c'! ees'>4( <g bes d'>8) | % m.52
  <fis c' d'>4( <g bes d'>8) | % m.53
  d8 r8 r8 | % m.54
  ees16( bes f! bes ees bes | % m.55
  d16 bes d bes ees bes) | % m.56
  f16( bes g bes f bes | % m.57
  ees16 bes ees bes f bes) | % m.58
  g16( bes fis bes g bes | % m.59
  d16 bes ees bes g bes) | % m.60
  f!4 <f, f>8( | % m.61

  <bes, d>8) r8 r8 | % m.62
  <bes d'>8 <bes d'>8 <bes d'>8 | % m.63
  <bes d'>4 r8 | % m.64
  <a c' fis'>8 <a c' fis'>8 <a c' fis'>8 | % m.65
  <a c' fis'>4 r8 | % m.66
  <g bes d'>4 <c' ees'>8( | % m.67
  <bes d'>4) <c' ees'>8( | % m.68
  <bes d'>8) r8 r8 | % m.69
  R4. \clef treble | % m.70
  <c' ees' g'>4 <f' aes'>8( | % m.71
  <ees' g'>4) <f' aes'>8( | % m.72
  <ees' g'>8) r8 r8 | % m.73
  R4. \clef bass | % m.74
  <d a c'>8 r8 r8 | % m.75
  <d a c'>8 r8 r8 | % m.76
  <d a c'>8 r8 r8 | % m.77
  R4. | % m.78

  \bar "||" \key g \major
  g16( d' b d' b d') | % m.79
  g16( d' b d' b d') | % m.80
  g16( e' c' e' c' e') | % m.81
  fis16( d' c' d' c' d') | % m.82
  g16( d' b d' b d') | % m.83
  c16( a e a e a) | % m.84
  d16[( c' \grace s8 fis16 c' d c')] | % m.85
  <g b>8-. g,8-. r8 \clef treble | % m.86

  <g g'>8 r8 <g' b'>8~ | % m.87
  <g' b'>8 r8 <g' b'>8~ | % m.88
  <g' b'>8 <fis' a'>8( g'8 | % m.89
  d'8) r8 r8 \clef bass | % m.90
  <b d'>8( g8 <c' d'>8) | % m.91
  <b d'>8( g8 <c' d'>8) | % m.92
  <b d'>8 r8 <a cis' g'>8 | % m.93
  <d' fis'>8 r8 r8 | % m.94

  g16( d' b d' b d') | % m.95
  g16( f'! d' f' d' f') | % m.96
  g16( e' c' e' c' e') | % m.97
  fis!16( d' c' d' c' d') | % m.98
  g16( d' b d' b d') | % m.99
  g16( d' b d' b d') | % m.100
  \grace s8 fis16( d' c' d' c' d') | % m.101
  <g b>8 r8 r8 | % m.102
  d16( b g b g b) | % m.103
  d16( b g b g b) | % m.104
  d16[( c' \grace s8 fis16 c' d c')] | % m.105
  <g b>8 r8 r8 | % m.106
  <d a c'>8 <d a c'>8 <d a c'>8 | % m.107
  <g b>8 r8 r8 | % m.108
  g4 r8 | % m.109
  g,4 r8 \bar "|." | % m.110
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
  \midi { \tempo 8 = 132 }
}
