\version "2.26.0"

fz = #(make-dynamic-script "fz")

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 20"
  subtitle = "Double Octaves"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key g \major
  \time 6/8
  \tempo "Molto vivace." 4. = 100
  \mergeDifferentlyHeadedOn

  % Page 13, System 1 (m. 1-4)
  b'16\p_\markup { \italic "leggiermente." } g' g'' g' b' g'
  c''16 g' g'' g' c'' g' | % m.1
  cis''16 g' g'' g' cis'' g'
  d''16 g' g'' g' d'' g' | % m.2
  e''16 g' g'' g' e'' g'
  cis''16_\markup { \italic "cresc." } g' g'' g' cis'' g' | % m.3
  d''16 g' g'' g' d'' g'
  b''16 d'' d''' d'' b'' d'' | % m.4

  % System 2 (m. 5-8)
  c'''16 d'' d''' d'' c''' d''
  b''16 d'' d''' d'' b'' d'' | % m.5
  a''16_\markup { \italic "dimin." } d'' c''' d'' a'' d''
  g''16 e'' a'' e'' g'' e'' | % m.6
  fis''16\p a' a'' a' <d'' fis''> a'
  <cis'' e''>16 a' g'' a' <cis'' e''> a' | % m.7
  d''16 fis' e'' fis' d'' fis'
  <a' c''!>16 d'' <g' b'> d'' <fis' a'> d'' | % m.8

  % System 3 (m. 9-12)
  b'16 g'' g' g'' b' g''
  c''16 g'' g' g'' c'' g'' | % m.9
  cis''16 g'' g' g'' cis'' g''
  d''16_\markup { \italic "cresc." } g'' g' g'' d'' g'' | % m.10
  e''16 g'' g' g'' e'' g''
  cis''16 g'' g' g'' cis'' g'' | % m.11
  d''16 g'' g' g'' d'' g''
  gis''16\f d''' e'' d''' gis'' d''' | % m.12

  % System 4 (m. 13-16)
  g''!16 cis''' e'' cis''' g'' cis'''
  fis''16 c'''! c'' c''' fis'' c''' | % m.13
  g''16 b'' b' b'' g'' b''
  e''16_\markup { \italic "dimin." } a'' c'' a'' e'' a'' | % m.14
  b'16 g'' d'' g'' b' g''
  a'16 fis'' c'' fis'' a' fis'' | % m.15
  b'16 d'' g'' d'' b'' g''
  d''16 b' g' d' b g' | % m.16

  % System 5 (m. 17-20)
  a16\p d' a' d' a d'
  gis16 d' b' d' gis d' | % m.17
  e'16_\markup { \italic "cresc." } g'! cis'' g' e' g'
  d'16 fis' d'' fis' d' fis' | % m.18
  e'16\< g' c'' g' e' g'
  eis'16 g' cis'' g' eis' g'\! | % m.19
  fis'16\sf ais' fis'' ais' fis' ais'
  a'!16\p dis'' fis'' dis'' b' dis'' | % m.20

  % System 6 (m. 21-24)
  gis'16\> d''! e'' d'' gis' d''
  g'!16 cis'' e'' cis'' g' cis''\! | % m.21
  fis'16\< d'' a'' d'' ais'' d''
  b'16 d'' b'' d'' g'' d''\! | % m.22
  fis''16\p d'' fis'' a''! b'' a''
  e''16 cis'' e'' a'' b'' a'' | % m.23
  d''16_\markup { \italic "cresc." } fis'' a''
  \ottava #1
  d'''16 fis''' a'''
  d''''16 c''''! a''' fis''' d''' c''' | % m.24

  % Page 14, System 1 (m. 25-28) — still 8va
  b''16\f_\markup { \italic "con fuoco." } g'' g''' g'' b'' g''
  c'''16 g'' g''' g'' c''' g'' | % m.25
  cis'''16 g'' g''' g'' cis''' g''
  d'''16 g'' g''' g'' d''' g'' | % m.26
  e'''16 g'' g''' g'' e''' g''
  cis'''16 g'' g''' g'' cis''' g'' | % m.27
  d'''16 g'' g''' g'' d''' g''
  gis'''16 e''' d'''' e''' gis''' e''' | % m.28

  % System 2 (m. 29-32) — still 8va until m. 32 beat 2.0
  g'''!16_\markup { \italic "più" \dynamic "f" } e''' cis'''' e''' g''' e'''
  <fis''' a'''>16 c'''! c''''! c''' <fis''' a'''> c''' | % m.29
  <e''' g'''>16 b'' b''' b'' <e''' g'''> b''
  <c''' e'''>16 a'' a''' a'' <c''' e'''> a'' | % m.30
  <b'' d'''>16 g'' g''' g'' <b'' d'''> g''
  <c''' d'''>16 fis'' fis''' fis'' <c''' d'''> fis'' | % m.31
  <b'' g'''>16 d''' b'' g'' d'' b'
  g'8 \ottava #0 r8 r8 | % m.32

  % System 3 (m. 33-36) — 8va
  \ottava #1
  <e'' e'''>8\p\arpeggio-.[_\markup { \italic "leggieriss." } <e''' e''''>8\arpeggio-.] r8
  <c'' c'''>8\arpeggio-.[ <c''' c''''>8\arpeggio-.] r8 | % m.33
  <a' a''>8-.[^\markup { \italic "simile." } <a'' a'''>8-.] r8
  <g' g''>8-.[ <g'' g'''>8-.] r8 | % m.34
  <f''! f'''!>8-.[ <f''' f''''!>8-.] r8
  <d'' d'''>8-.[ <d''' d''''>8-.] r8 | % m.35
  <c'' c'''>8-.[ <c''' c''''>8-.] r8
  <d'' d'''>8-.[ <d''' d''''>8-.] r8 | % m.36

  % System 4 (m. 37-40) — 8va ends after m. 39 beat 1
  <g'' g'''>8-.[ <g''' g''''>8-.] r8
  <f''! f'''!>8-.[ <f''' f''''!>8-.] r8 | % m.37
  <e'' e'''>8-.[ <e''' e''''>8-.] r8
  <a' a''>8-.[ <a'' a'''>8-.] r8 | % m.38
  <d'' d'''>8-.[ <d''' d''''>8-.] r8
  \ottava #0
  <fis'! fis''!>8-.[ <fis'' fis'''!>8-.] r8 | % m.39
  <g' g''>8-.[ <g'' g'''>8-.] r8
  r4 r8 | % m.40

  % System 5 (m. 41-44) — 8va with acciaccaturas
  \ottava #1
  \acciaccatura e''''8 e'''8\noBeam\staccatissimo e''8\noBeam\staccatissimo r8
  \acciaccatura c''''8 c'''8\noBeam\staccatissimo c''8\noBeam\staccatissimo r8 | % m.41
  \acciaccatura a'''8 a''8\noBeam\staccatissimo a'8\noBeam\staccatissimo r8
  \acciaccatura e''''8 e'''8\noBeam\staccatissimo e''8\noBeam\staccatissimo r8 | % m.42
  \acciaccatura f''''!8 f'''!8\noBeam\staccatissimo f''!8\noBeam\staccatissimo r8
  \acciaccatura d''''8 d'''8\noBeam\staccatissimo d''8\noBeam\staccatissimo r8 | % m.43
  \acciaccatura c''''8 c'''8\noBeam\staccatissimo c''8\noBeam\staccatissimo r8
  \acciaccatura d''''8 d'''8\noBeam\staccatissimo d''8\noBeam\staccatissimo r8 | % m.44

  % System 6 (m. 45-48) — 8va ends after m. 48 beat 1
  \acciaccatura g''''8 g'''8\noBeam\staccatissimo_\markup { \italic "cresc." } g''8\noBeam\staccatissimo r8
  \acciaccatura f''''!8 f'''!8\noBeam\staccatissimo f''!8\noBeam\staccatissimo r8 | % m.45
  \acciaccatura e''''8 e'''8\noBeam\staccatissimo e''8\noBeam\staccatissimo r8
  \acciaccatura d''''8 d'''8\noBeam\staccatissimo d''8\noBeam\staccatissimo r8 | % m.46
  \acciaccatura c''''8 c'''8\noBeam\staccatissimo c''8\noBeam\staccatissimo r8
  \acciaccatura b'''8 b''8\noBeam\staccatissimo b'8\noBeam\staccatissimo r8 | % m.47
  \acciaccatura c''''8 c'''8\noBeam\staccatissimo c''8\noBeam\staccatissimo r8
  \ottava #0
  g'16\< c'' e'' g'' c''' e'''\! | % m.48

  % Page 15, System 1 (m. 49-52)
  e'''16\f e'' gis'' e'' e''' e''
  d'''16 e'' b'' e'' d''' e'' | % m.49
  c'''16 e'' a'' e'' c''' e''
  b''16 b' f''! b' b'' b' | % m.50
  a''16 c'' e'' c'' a'' c''
  <gis'' b''>16 b' e'' b' <gis'' b''> b' | % m.51
  <a'' c'''>16 e'' c'' a' e' c'
  e'16 a' c'' e'' c''' a'' | % m.52

  % System 2 (m. 53-56)
  d'''16 d'' fis''! d'' d''' d''
  c'''16 d'' a'' d'' c''' d'' | % m.53
  b''16 d'' g'' d'' b'' d''
  bes''16 cis'' g'' cis'' bes'' cis'' | % m.54
  bes''16 d'' g'' d'' bes'' d''
  a''16 e''! g'' e'' fis'' e'' | % m.55
  fis''16 a'' d''' a'' fis'' d''
  c''!16 d'' bes' d'' a' d'' | % m.56

  % System 3 (m. 57-60)
  bes'16 d'' bes'' d'' a'' d''
  g''16 cis'' e'' cis'' g'' cis'' | % m.57
  fis''16 a'' d''' a'' fis'' d''
  c''!16 d'' bes' d'' a' d'' | % m.58
  bes'16 d'' bes'' d'' a'' d''
  g''16 cis'' e'' cis'' g'' cis'' | % m.59
  fis''16\fz_\markup { \italic "dimin." } a'' d''' a'' fis'' d''
  a'16[ fis' d'] \change Staff = "lower" \voiceOne a16[ fis d] | % m.60

  % System 4 (m. 61-64)
  e16[ fis g a b \change Staff = "upper" \oneVoice c'!]
  d'16[ e' fis' g' a' ais'] | % m.61
  b'16\p g' g'' g' b' g'
  c''16 g' g'' g' c'' g' | % m.62
  cis''16 g' g'' g' cis'' g'
  d''16 g' g'' g' d'' g' | % m.63
  e''16 g' g'' g' e'' g'
  cis''16_\markup { \italic "cresc." } g' g'' g' cis'' g' | % m.64

  % System 5 (m. 65-68)
  d''16 g' g'' g' d'' g'
  b''16 d'' d''' d'' b'' d'' | % m.65
  c'''16 d'' d''' d'' c''' d''
  b''16 d'' d''' d'' b'' d'' | % m.66
  a''16_\markup { \italic "dimin." } d'' c''' d'' a'' d''
  g''16 e'' a'' e'' g'' e'' | % m.67
  fis''16\p a' a'' a' <d'' fis''> a'
  <cis'' e''>16 a' g'' a' <cis'' e''> a' | % m.68

  % System 6 (m. 69-72)
  d''16 fis' e'' fis' d'' fis'
  <a' c''!>16 d'' <g' b'> d'' <fis' a'> d'' | % m.69
  b'16 g'' g' g'' b' g''
  c''16 g'' g' g'' c'' g'' | % m.70
  cis''16 g'' g' g'' cis'' g''
  d''16 g'' g' g'' d'' g'' | % m.71
  e''16 g'' g' g'' e'' g''
  cis''16_\markup { \italic "cresc." } g'' g' g'' cis'' g'' | % m.72

  % Page 16, System 1 (m. 73-76)
  d''16 g'' g' g'' d'' g''
  gis''16\f d''' e'' d''' gis'' d''' | % m.73
  g''!16 cis''' e'' cis''' g'' cis'''
  fis''16 c'''! c'' c''' fis'' c''' | % m.74
  g''16 b'' b' b'' g'' b''
  e''16_\markup { \italic "dimin." } a'' c'' a'' e'' a'' | % m.75
  b'16 g'' d'' g'' b' g''
  a'16 fis'' c'' fis'' a' fis'' | % m.76

  % System 2 (m. 77-80) — Coda part 1 (p dolce.)
  <<
    { g''4 g''8 g''8[ fis''8 e''8] }
    \\
    { g''16\p_\markup { \italic "dolce." } b' d'' b' g'' b' g'' b' fis'' b' e'' b' }
  >> | % m.77
  <<
    { e''4 d''8 e''4 d''8 }
    \\
    { e''16 fis' c'' fis' d'' fis' e'' a' c'' a' d'' a' }
  >> | % m.78
  <<
    { d''4 g''8 g''8[ fis''8 e''8] }
    \\
    { d''16 b' d'' b' g'' b' g'' b' fis'' b' e'' b' }
  >> | % m.79
  <<
    { e''4 d''8 e''4 d''8 }
    \\
    { e''16 fis' c'' fis' d'' fis' e'' a' c'' a' d'' a' }
  >> | % m.80

  % System 3 (m. 81-84)
  <<
    { b''4 g''8 f''!4 e''8 }
    \\
    { b''16 d'' b'_\markup { \italic "cresc." } d'' g'' d'' f''! d'' b' d'' e'' d'' }
  >> | % m.81
  <<
    { c'''4 a''8 g''4 fis''8 }
    \\
    { c'''16 e'' c'' e'' a'' e'' g'' e'' cis'' e'' fis'' e'' }
  >> | % m.82
  <<
    { <b'' d'''>8 s8 s4. }
    \\
    { <b'' d'''>16 g'' d''_\markup { \italic "dimin." } g'' <b'' d'''> g'' <a'' c'''!> e'' c'' e'' <a'' c'''> e'' }
  >> | % m.83
  <g'' b''>16 d'' b' d'' <g'' b''> d''
  <fis'' a''>16 c'' a' c'' <fis'' a''> c'' | % m.84

  % System 4 (m. 85-88) — Coda part 2 (p)
  <<
    { g''4 g''8 g''8[ fis''8 e''8] }
    \\
    { g''16\p b' d'' b' g'' b' g'' b' fis'' b' e'' b' }
  >> | % m.85
  <<
    { e''4 d''8 e''4 d''8 }
    \\
    { e''16 fis' c'' fis' d'' fis' e'' a' c'' a' d'' a' }
  >> | % m.86
  <<
    { d''8[ b''8 a''8] g''8[ fis''8 e''8] }
    \\
    { d''16\< b' b'' b' a'' b'\! g'' b' fis'' b' e'' b' }
  >> | % m.87
  <<
    { e''4 d''8 e''4 d''8 }
    \\
    { e''16 fis' c'' fis' d'' fis' e'' a' c'' a' d'' a' }
  >> | % m.88

  % System 5 (m. 89-92)
  <<
    { b''4 g''8 f''!4 e''8 }
    \\
    { b''16 d'' b'_\markup { \italic "cresc." } d'' g'' d'' f''! d'' b' d'' e'' d'' }
  >> | % m.89
  <<
    { c'''4 a''8 g''4 fis''8 }
    \\
    { c'''16 e'' c'' e'' a'' e'' g'' e'' cis'' e'' fis'' e'' }
  >> | % m.90
  <<
    { <b'' d'''>8 s8 s4. }
    \\
    { <b'' d'''>16 g'' d''_\markup { \italic "dimin." } g'' <b'' d'''> g'' <a'' c'''!> e'' c'' e'' <a'' c'''> e'' }
  >> | % m.91
  <g'' b''>16 d'' b' d'' <g'' b''> d''
  <fis'' a''>16 c'' a' c'' <fis'' a''> c'' | % m.92

  % System 6 (m. 93-97)
  g''16_\markup { \italic "cresc." } d'' b' g' d' b
  a16 c' fis' a' c'' fis'' | % m.93
  g''16 d'' b' g' d' b
  a16 c' fis' a' c'' fis'' | % m.94
  g''16\ff d'' b' g' d' b
  g'16[ d' b g] \change Staff = "lower" \voiceOne d16[ b,] | % m.95
  \change Staff = "upper" \oneVoice
  s4. <b' d'' g'' b''>8 r8 r8 | % m.96
  s2. \bar "|." | % m.97
}

lower = {
  \clef bass
  \key g \major
  \time 6/8

  % Page 13, System 1 (m. 1-4)
  g,,16( g, g8\staccatissimo) r8 a,,16( a, a8\staccatissimo) r8 | % m.1
  ais,,16( ais, ais8\staccatissimo) r8 b,,16( b, b8\staccatissimo) r8 | % m.2
  c,!16( c! c'!8\staccatissimo) r8 ais,,16( ais, ais8\staccatissimo) r8 | % m.3
  b,,16( b, b8\staccatissimo) r8 g,,16( g, g8\staccatissimo) r8 | % m.4

  % System 2 (m. 5-8)
  fis,,16( fis, fis8\staccatissimo) r8 g,,16( g, g8\staccatissimo) r8 | % m.5
  c,16( c c'8\staccatissimo) r8 cis,16( cis cis'8\staccatissimo) r8 | % m.6
  d,16( d d'8\staccatissimo) r8 a,,16( a, a8\staccatissimo) r8 | % m.7
  d,16( d d'8\staccatissimo) r8 r4 r8 | % m.8

  % System 3 (m. 9-12)
  g,,16( g, g8\staccatissimo) r8 a,,16( a, a8\staccatissimo) r8 | % m.9
  ais,,16( ais, ais8\staccatissimo) r8 b,,16( b, b8\staccatissimo) r8 | % m.10
  c,!16( c! c'!8\staccatissimo) r8 ais,,16( ais, ais8\staccatissimo) r8 | % m.11
  b,,16( b, b8\staccatissimo) r8 e,16( e e'8\staccatissimo) r8 | % m.12

  % System 4 (m. 13-16)
  a,16( a a'8\staccatissimo) r8 dis,16( dis dis'8\staccatissimo) r8 | % m.13
  e,16( e e'8\staccatissimo) r8 c,16( c c'8\staccatissimo) r8 | % m.14
  d,16( d d'8\staccatissimo) r8 d,16( d d'8\staccatissimo) r8 | % m.15
  g,16( g g'8\staccatissimo) r8 r4 r8 | % m.16

  % System 5 (m. 17-20)
  fis,,16( fis, fis8\staccatissimo) r8 e,,16( e, e8\staccatissimo) r8 | % m.17
  cis,16( cis cis'8\staccatissimo) r8 d,16( d d'8\staccatissimo) r8 | % m.18
  g,,16( g, g8\staccatissimo) r8 g,,16( g, g8\staccatissimo) r8 | % m.19
  fis,,16(\sustainOn fis, fis8\staccatissimo) r8\sustainOff b,,16( b, b8\staccatissimo) r8 | % m.20

  % System 6 (m. 21-24)
  e,16( e e'8\staccatissimo) r8 a,,16( a, a8\staccatissimo) r8 | % m.21
  d,16( d d'8\staccatissimo) r8 g,16( g g'8\staccatissimo) r8 | % m.22
  a,16( a a'8\staccatissimo) r8 a,16( a a'8\staccatissimo) r8 | % m.23
  d,16( d d'8\staccatissimo) r8 r4 r8 | % m.24

  % Page 14, System 1 (m. 25-28)
  <g,, g,>8\staccatissimo[ <g, g>8\staccatissimo] r8 <a,, a,>8\staccatissimo[ <a, a>8\staccatissimo] r8 | % m.25
  <ais,, ais,>8\staccatissimo[ <ais, ais>8\staccatissimo] r8 <b,, b,>8\staccatissimo[ <b, b>8\staccatissimo] r8 | % m.26
  <c,! c!>8\staccatissimo[ <c c'>8\staccatissimo] r8 <ais,, ais,>8\staccatissimo[ <ais, ais>8\staccatissimo] r8 | % m.27
  <b,, b,>8\staccatissimo[ <b, b>8\staccatissimo] r8 <e, e>8\staccatissimo[ <e e'>8\staccatissimo] r8 | % m.28

  % System 2 (m. 29-32)
  <a,, a,>8\staccatissimo[ <a, a>8\staccatissimo] r8 <dis, dis>8\staccatissimo[ <dis dis'>8\staccatissimo] r8 | % m.29
  <e, e>8\staccatissimo[ <e e'>8\staccatissimo] r8 <c, c>8\staccatissimo[ <c c'>8\staccatissimo] r8 | % m.30
  <d, d>8\staccatissimo[ <d d'>8\staccatissimo] r8 <d, d>8\staccatissimo[ <d d'>8\staccatissimo] r8 | % m.31
  <g, g>8\staccatissimo r8 r8 r16\> g16 fis g f! d\! | % m.32

  % System 3 (m. 33-36)
  c16 c' g c' e c' e16 c' g c' e c' | % m.33
  f!16 f'! c' f' f f' g16 e' cis' e' g e' | % m.34
  d16 d' a d' d d' f!16 d' b d' g d' | % m.35
  g16 g' e' g' g g' f!16 d' b d' g d' | % m.36

  % System 4 (m. 37-40)
  e16 e' c' e' e e' d16 b g b d b | % m.37
  c16 c' g c' c c' cis16 a g a cis a | % m.38
  d16 b g b d b d16 c'! a c' d c' | % m.39
  g,16 b, d g b d' f'!16 d' b g f! d | % m.40

  % System 5 (m. 41-44) — grace s8 syncs with upper acciaccaturas
  \grace s8 c16 c' g c' e c' \grace s8 e16 e' c' e' g e' | % m.41
  \grace s8 f!16 f'! c' f' f f' \grace s8 g16 e' cis' e' g e' | % m.42
  \grace s8 d16 d' a d' d d' \grace s8 f!16 f'! d' f' g f' | % m.43
  \grace s8 g16 g' e' g' g g' \grace s8 f!16 d' b d' g d' | % m.44

  % System 6 (m. 45-48)
  \grace s8 e16 c' g c' e c' \grace s8 d16 b g b d b | % m.45
  \grace s8 c16 c' g c' c c' \grace s8 f,!16 f! b, f d f | % m.46
  \grace s8 g,16 g c g e g \grace s8 g,16 g d g f! g | % m.47
  \grace s8 c16 e g c' g e c8 r8 r8 | % m.48

  % Page 15, System 1 (m. 49-52)
  e,16( e e'8\staccatissimo) r8 gis,16( gis gis'8\staccatissimo) r8 | % m.49
  a,16( a a'8\staccatissimo) r8 d,16( d d'8\staccatissimo) r8 | % m.50
  e,16( e e'8\staccatissimo) r8 e,16( e e'8\staccatissimo) r8 | % m.51
  a,,16( a, a8\staccatissimo) r8 r4 r8 | % m.52

  % System 2 (m. 53-56)
  d,16( d d'8\staccatissimo) r8 fis,16( fis fis'8\staccatissimo) r8 | % m.53
  g,16( g g'8\staccatissimo) r8 ees,16( ees ees'8\staccatissimo) r8 | % m.54
  d,16( d d'8\staccatissimo) r8 cis,16( cis cis'8\staccatissimo) r8 | % m.55
  d,16( d d'8\staccatissimo) r8 g,,16( g, g8\staccatissimo) r8 | % m.56

  % System 3 (m. 57-60)
  g,,16( g, g8\staccatissimo) r8 ees,16( ees ees'8\staccatissimo) r8 | % m.57
  d,16( d d'8\staccatissimo) r8 g,,16( g, g8\staccatissimo) r8 | % m.58
  g,,16( g, g8\staccatissimo) r8 ees,16( ees ees'8\staccatissimo) r8 | % m.59
  d,16( d d'8\staccatissimo) r8 \voiceTwo r4 r8 \oneVoice | % m.60

  % System 4 (m. 61-64)
  R2. | % m.61
  g,,16( g, g8\staccatissimo) r8 a,,16( a, a8\staccatissimo) r8 | % m.62
  ais,,16( ais, ais8\staccatissimo) r8 b,,16( b, b8\staccatissimo) r8 | % m.63
  c,!16( c! c'!8\staccatissimo) r8 ais,,16( ais, ais8\staccatissimo) r8 | % m.64

  % System 5 (m. 65-68)
  b,,16( b, b8\staccatissimo) r8 g,,16( g, g8\staccatissimo) r8 | % m.65
  fis,,16( fis, fis8\staccatissimo) r8 g,,16( g, g8\staccatissimo) r8 | % m.66
  c,16( c c'8\staccatissimo) r8 cis,16( cis cis'8\staccatissimo) r8 | % m.67
  d,16( d d'8\staccatissimo) r8 a,,16( a, a8\staccatissimo) r8 | % m.68

  % System 6 (m. 69-72)
  d,16( d d'8\staccatissimo) r8 r4 r8 | % m.69
  g,,16( g, g8\staccatissimo) r8 a,,16( a, a8\staccatissimo) r8 | % m.70
  ais,,16( ais, ais8\staccatissimo) r8 b,,16( b, b8\staccatissimo) r8 | % m.71
  c,!16( c! c'!8\staccatissimo) r8 ais,,16( ais, ais8\staccatissimo) r8 | % m.72

  % Page 16, System 1 (m. 73-76)
  b,,16( b, b8\staccatissimo) r8 e,16( e e'8\staccatissimo) r8 | % m.73
  a,16( a a'8\staccatissimo) r8 dis,16( dis dis'8\staccatissimo) r8 | % m.74
  e,16( e e'8\staccatissimo) r8 c,16( c c'8\staccatissimo) r8 | % m.75
  d,16( d d'8\staccatissimo) r8 d,16( d d'8\staccatissimo) r8 | % m.76

  % System 2 (m. 77-80)
  g,,16( g, g8\staccatissimo) r8 b,,16( b, b8\staccatissimo) r8 | % m.77
  d,16( d d'8\staccatissimo) r8 fis,16( fis fis'8\staccatissimo) r8 | % m.78
  g,,16( g, g8\staccatissimo) r8 b,,16( b, b8\staccatissimo) r8 | % m.79
  d,16( d d'8\staccatissimo) r8 fis,16( fis fis'8\staccatissimo) r8 | % m.80

  % System 3 (m. 81-84)
  g,16( g g'8\staccatissimo) r8 gis,16( gis gis'8\staccatissimo) r8 | % m.81
  a,16( a a'8\staccatissimo) r8 ais,16( ais ais'8\staccatissimo) r8 | % m.82
  b,16( b b'8\staccatissimo) r8 c,!16( c! c'!8\staccatissimo) r8 | % m.83
  d,16( d d'8\staccatissimo) r8 d,16( d d'8\staccatissimo) r8 | % m.84

  % System 4 (m. 85-88)
  g,,16( g, g8\staccatissimo) r8 b,,16( b, b8\staccatissimo) r8 | % m.85
  d,16( d d'8\staccatissimo) r8 fis,16( fis fis'8\staccatissimo) r8 | % m.86
  g,,16( g, g8\staccatissimo) r8 b,,16( b, b8\staccatissimo) r8 | % m.87
  d,16( d d'8\staccatissimo) r8 fis,16( fis fis'8\staccatissimo) r8 | % m.88

  % System 5 (m. 89-92)
  g,16( g g'8\staccatissimo) r8 gis,16( gis gis'8\staccatissimo) r8 | % m.89
  a,16( a a'8\staccatissimo) r8 ais,16( ais ais'8\staccatissimo) r8 | % m.90
  b,16( b b'8\staccatissimo) r8 c,!16( c! c'!8\staccatissimo) r8 | % m.91
  d,16( d d'8\staccatissimo) r8 d,16( d d'8\staccatissimo) r8 | % m.92

  % System 6 (m. 93-97)
  g,,16( g, g8\staccatissimo) r8 <d,, d,>4. | % m.93
  g,,16( g, g8\staccatissimo) r8 <d,, d,>4. | % m.94
  <g,, g,>8 r8 r8 \voiceTwo g16 d b, g, d, b,, \oneVoice | % m.95
  << { g,8 r8 r8 } \\ { g,,8 r8 r8 } >> <g b d' g'>8 r8 r8 | % m.96
  <g,, g, b, d g>2.\fermata \bar "|." | % m.97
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
    \tempo 4. = 100
  }
}
