\version "2.26.0"

\header {
  title = "Kinderscenen, Op. 202 — No. 6 (Die kleine Tyrolerin)"
  composer = "Theodor Oesten (1813-1870)"
  tagline = ##f
}

rh = {
  \clef treble
  \key g \major
  \time 3/4
  \tempo "Moderato"

  % Page 15 (p01), System 1: mm. 1-8
  <b d' g'>2.\f-> | % m.1
  <b d' g'>2.-> | % m.2
  <b d' g'>2.~-> | % m.3
  <b d' g'>2 r4 \bar "||" | % m.4
  \tuplet 3/2 { b'8^\markup { \italic "leggiero" }\p\>-.-- b'8-. b'8-. } b'4-!\! \tuplet 3/2 { g'8( b'8 e''8 } | % m.5
  d''8-!) r8 <b' g''>2-^ | % m.6
  \tuplet 3/2 { b'8\>-.-- b'8-. b'8-. } b'4-!\! \tuplet 3/2 { g'8( b'8 e''8 } | % m.7
  d''8-!) r8 <d'' a''>2-^ | % m.8

  % System 2: mm. 9-14
  \tuplet 3/2 { b''8(\< a''8 gis''8\! } a''4--\> c''8-.)\! r8 | % m.9
  \tuplet 3/2 { a''8(\< g''8 fis''8\! } g''4--\> b'8-.)\! r8 | % m.10
  \tuplet 3/2 { a'8( g'8 fis'8 } g'4\< \tuplet 3/2 { e''8 fis''8 e''8 }\! | % m.11
  d''4->~\> \tuplet 3/2 { d''8 e''8 d''8 } \tuplet 3/2 { c''8 d''8 c''8 }\! | % m.12
  \tuplet 3/2 { b'8)\>-.-- b'8-. b'8-. } b'4-!\! \tuplet 3/2 { g'8( b'8 e''8 } | % m.13
  d''8-!) r8 <b' g''>2-^ | % m.14

  % System 3: mm. 15-20
  \tuplet 3/2 { b'8\>-.-- b'8-. b'8-. } b'4-!\! \tuplet 3/2 { g'8( b'8 e''8 } | % m.15
  d''8-!) r8 <d'' a''>2-^ | % m.16
  \tuplet 3/2 { b''8(\< a''8 gis''8\! } a''4--\> c''8-.)\! r8 | % m.17
  \tuplet 3/2 { a''8(\< g''8 fis''8\! } g''4--\> b'8-.)\! r8 | % m.18
  \tuplet 3/2 { e'''8(\< d'''8 cis'''8\! } d'''4--\> \tuplet 3/2 { a''8 b''8 a''8 } | % m.19
  g''4)\! r4 r4 | % m.20

  % System 4: mm. 21-26
  \repeat volta 2 {
    g''8(\f e''8-.) e''8( b'8-.) b'8( g'8-.) | % m.21
    g'8( e'8 g'8 c''8) b'8-. r8 | % m.22
    b'8( dis''8 fis''4.-> d''8 | % m.23
    e''8 fis''8 g''2->) | % m.24
    g''8( e''8-.) e''8( b'8-.) b'8( g'8-.) | % m.25
    g'8( e'8 g'8 c''8) b'8-. r8 | % m.26

    % System 5: mm. 27-32
    a'8( gis'8 a'4.->\< ais'8\! | % m.27
    b'4-.) r4 r4 | % m.28
    \tuplet 3/2 { b'8\p\>-.-- b'8-. b'8-. } b'4-!\! \tuplet 3/2 { g'8( b'8 e''8 } | % m.29
    d''8-!) r8 <b' g''>2-^ | % m.30
    \tuplet 3/2 { b'8\>-.-- b'8-. b'8-. } b'4-!\! \tuplet 3/2 { g'8( b'8 e''8 } | % m.31
    d''8-!) r8 <d'' a''>2-^ | % m.32

    % Page 16 (p02), System 1: mm. 33-38
    \tuplet 3/2 { b''8(\< a''8 gis''8\! } a''4--\> c''8-.)\! r8 | % m.33
    \tuplet 3/2 { a''8(\< g''8 fis''8\! } g''4--\> b'8-.)\! r8 | % m.34
    \tuplet 3/2 { a'8( g'8 fis'8 } g'4\< \tuplet 3/2 { e''8 fis''8 e''8 }\! | % m.35
    d''4->~\> \tuplet 3/2 { d''8 e''8 d''8 } \tuplet 3/2 { c''8 d''8 c''8 }\! | % m.36
    \tuplet 3/2 { b'8)\>-.-- b'8-. b'8-. } b'4-!\! \tuplet 3/2 { g'8( b'8 e''8 } | % m.37
    d''8-!) r8 <b' g''>2-^ | % m.38

    % System 2: mm. 39-44
    \tuplet 3/2 { b'8\>-.-- b'8-. b'8-. } b'4-!\! \tuplet 3/2 { g'8( b'8 e''8 } | % m.39
    d''8-!) r8 <d'' a''>2-^ | % m.40
    \tuplet 3/2 { b''8(\< a''8 gis''8\! } a''4--\> c''8-.)\! r8 | % m.41
    \tuplet 3/2 { a''8(\< g''8 fis''8\! } g''4--\> b'8-.)\! r8 | % m.42
    \tuplet 3/2 { e'''8(\< d'''8 cis'''8\! } d'''4--\> \tuplet 3/2 { a''8 b''8 a''8 } | % m.43
    g''4-.)\! r4 r4 | % m.44
  }

  % System 3: mm. 45-51 (C major)
  \key c \major
  \repeat volta 2 {
    <e' g'>2.-^\f | % m.45
    <e' c''>2.-^ | % m.46
    <f' a'>4 f'8(\< a'8 c''8 f''8\! | % m.47
    e''8--\> c''8 f'2)\! | % m.48
    a''8(\> gis''8 a''8 c'''8 g''8-.)\! r8 | % m.49
    f''8(\> e''8 f''8 g''8 e''8-.)\! r8 | % m.50
    d''8( c''8 b'8 a'8 g'8 fis'8 | % m.51

    % System 4: mm. 52-58
    g'8 fis'8 g'8 fis'8 g'8 fis'8) | % m.52
    <e' g'>2.-^ | % m.53
    <e' c''>2.-^ | % m.54
    <f' a'>4 f'8(\< a'8 c''8 f''8\! | % m.55
    e''8--\> c''8 f'2)\! | % m.56
    a''8(\> gis''8 a''8 c'''8 g''8-.)\! r8 | % m.57
    f''8(\> e''8 f''8 g''8 e''8-.)\! r8 | % m.58

    % System 5: mm. 59-60
    e''8(-> d''8 cis''8 d''8 g'8 a'8 | % m.59
    c''4) r4 r4 | % m.60
  }

  % System 5 (cont.): mm. 61-64 (G major)
  \key g \major
  \tuplet 3/2 { b'8\p\>-.-- b'8-. b'8-. } b'4-!\! \tuplet 3/2 { g'8( b'8 e''8 } | % m.61
  d''8-!) r8 <b' g''>2-^ | % m.62
  \tuplet 3/2 { b'8\>-.-- b'8-. b'8-. } b'4-!\! \tuplet 3/2 { g'8( b'8 e''8 } | % m.63
  d''8-!) r8 <d'' a''>2-^ | % m.64

  % System 6: mm. 65-70
  \tuplet 3/2 { b''8(\< a''8 gis''8\! } a''4--\> c''8-.)\! r8 | % m.65
  \tuplet 3/2 { a''8(\< g''8 fis''8\! } g''4--\> b'8-.)\! r8 | % m.66
  \tuplet 3/2 { a'8( g'8 fis'8 } g'4\< \tuplet 3/2 { e''8 fis''8 e''8 }\! | % m.67
  d''4->~\> \tuplet 3/2 { d''8 e''8 d''8 } \tuplet 3/2 { c''8 d''8 c''8 }\! | % m.68
  \tuplet 3/2 { b'8)\>-.-- b'8-. b'8-. } b'4-!\! \tuplet 3/2 { g'8( b'8 e''8 } | % m.69
  d''8-!) r8 <b' g''>2-^ | % m.70

  % Page 17 (p03), System 1: mm. 71-75
  \tuplet 3/2 { b'8\>-.-- b'8-. b'8-. } b'4-!\! \tuplet 3/2 { g'8( b'8 e''8 } | % m.71
  d''8-!) r8 <d'' a''>2-^ | % m.72
  \tuplet 3/2 { b''8(\<_\markup { \italic "cresc." } a''8 gis''8\! } a''4--\> c''8-.)\! r8 | % m.73
  \tuplet 3/2 { a''8(\< g''8 fis''8\! } g''4--\> b'8-.)\! r8 | % m.74
  \tuplet 3/2 { g''8(\f e''8 dis''8 } \tuplet 3/2 { e''8 c'''8 b''8 } \tuplet 3/2 { a''8 g''8 fis''8 } | % m.75

  % System 2: mm. 76-80
  \tuplet 3/2 { e''8\> d''8 cis''8 } \tuplet 3/2 { d''8 e''8 d''8 } \tuplet 3/2 { c''8_\markup { \italic "dim." } b'8 a'8 }\! | % m.76
  g'4->~\p) \tuplet 3/2 { g'8( fis'8 g'8 } \tuplet 3/2 { d'8 g'8 b'8 } | % m.77
  a'4->~) \tuplet 3/2 { a'8( gis'8 a'8 } \tuplet 3/2 { d'8 a'8 c''8 } | % m.78
  b'4->~) \tuplet 3/2 { b'8( ais'8 b'8 } \tuplet 3/2 { g'8_\markup { \italic "cresc." } b'8 e''8 } | % m.79
  \tuplet 3/2 { d''8 cis''8 d''8 } \tuplet 3/2 { e''8 dis''8 e''8 } \tuplet 3/2 { fis''8 e''8 fis''8 } | % m.80

  % System 3: mm. 81-84
  g''4->~) \tuplet 3/2 { g''8( fis''8 g''8 } \tuplet 3/2 { d''8 g''8 b''8 } | % m.81
  a''4->~) \tuplet 3/2 { a''8( gis''8 a''8 } \tuplet 3/2 { d''8 a''8 c'''8 } | % m.82
  b''4->~) \tuplet 3/2 { b''8( ais''8 b''8 } \tuplet 3/2 { g''8 b''8 e'''8 } | % m.83
  \tuplet 3/2 { d'''8\< cis'''8 d'''8 } \tuplet 3/2 { e'''8 dis'''8 e'''8 } \tuplet 3/2 { fis'''8 e'''8 fis'''8 }\! | % m.84

  % System 4: mm. 85-88
  \ottava #1
  \tuplet 3/2 { g'''8\f-!) b'''8( e''''8 } \tuplet 3/2 { d''''8 c''''8 b'''8 } \tuplet 3/2 { a'''8 g'''8 fis'''8 } | % m.85
  \ottava #0
  \tuplet 3/2 { e'''8 d'''8 c'''8 } \tuplet 3/2 { b''8 a''8 g''8 } \tuplet 3/2 { fis''8 e''8 fis''8) } | % m.86
  \tuplet 3/2 { g''8( b''8 e'''8 } \tuplet 3/2 { d'''8 c'''8 b''8 } \tuplet 3/2 { a''8 g''8 fis''8 } | % m.87
  \tuplet 3/2 { e''8 d''8 c''8 } \tuplet 3/2 { b'8 a'8 g'8 } \tuplet 3/2 { fis'8 e'8 fis'8 } | % m.88

  % System 5: mm. 89-93
  \tuplet 3/2 { g'8-.--) g'8-. g'8-. } g'8-! r8 \tuplet 3/2 { g'8( b'8 d''8 } | % m.89
  \tuplet 3/2 { d''8-.--) d''8-. d''8-. } d''8-! r8 \tuplet 3/2 { d''8( fis''8 a''8 } | % m.90
  \tuplet 3/2 { g''8-.--) g''8-. g''8-. } g''8-! r8 \tuplet 3/2 { g''8( b''8 d''8 } | % m.91
  \ottava #1
  \tuplet 3/2 { d'''8-.--) d'''8-. d'''8-. } d'''8-! r8 \tuplet 3/2 { d'''8( fis'''8 a'''8 } | % m.92
  \tuplet 3/2 { g'''8\sf d'''8 b'''8 } \tuplet 3/2 { g'''8 d'''8 b'''8 } \tuplet 3/2 { g'''8 d'''8 b'''8 } | % m.93

  % System 6: mm. 94-98
  \tuplet 3/2 { g'''8_\markup { \italic "dim." } d'''8 b'''8 } \tuplet 3/2 { g'''8 d'''8 b'''8 } \tuplet 3/2 { g'''8 d'''8 b'''8 } | % m.94
  g'''4) \ottava #0 r4 r4 | % m.95
  <b' d'' g''>4-^-! r4 r4 | % m.96
  <b d' g'>2.-^~ | % m.97
  <b d' g'>4 r4 r4 \bar "|." | % m.98
}

lh = {
  \clef bass
  \key g \major
  \time 3/4

  % Page 15 (p01), System 1: mm. 1-8
  g,2 \tuplet 3/2 { b,8 g,8 d,8 } | % m.1
  g,2 \tuplet 3/2 { b,8 g,8 d,8 } | % m.2
  g,2.~ | % m.3
  g,2 r4 \bar "||" | % m.4
  g4_\markup { \italic "staccato" } <b d'>4 <b d'>4 | % m.5
  g4 <b d'>4 <b d'>4 | % m.6
  g4 <b d'>4 <b d'>4 | % m.7
  g4 <b d'>4 <b d'>4 | % m.8

  % System 2: mm. 9-14
  d4 <fis c'>4 <fis c'>4 | % m.9
  g4 <b d'>4 <b d'>4 | % m.10
  a4 <cis' g'>4 <cis' g'>4 | % m.11
  d4 <d' fis'>4 <d' fis'>4 | % m.12
  g4 <b d'>4 <b d'>4 | % m.13
  g4 <b d'>4 <b d'>4 | % m.14

  % System 3: mm. 15-20
  g4 <b d'>4 <b d'>4 | % m.15
  g4 <b d'>4 <b d'>4 | % m.16
  d4 <fis c'>4 <fis c'>4 | % m.17
  g4 <b d'>4 <b d'>4 | % m.18
  d4 <fis c'>4 <fis c'>4 | % m.19
  g4 <b d'>4 <b d'>4 | % m.20

  % System 4: mm. 21-26
  \repeat volta 2 {
    <e g b>4 <e g b>4 <e g b>4 | % m.21
    <e g b>4 <e g b>4 <e g b>4 | % m.22
    b,4 <fis a b>4 <fis a b>4 | % m.23
    e4 <g b>4 <g b>4 | % m.24
    <e g b>4 <e g b>4 <e g b>4 | % m.25
    <e g b>4 <e g b>4 <e g b>4 | % m.26

    % System 5: mm. 27-32
    c4 <c' e'>4 <c' e'>4 | % m.27
    <b dis'>4 b4 b,4 | % m.28
    g4 <b d'>4 <b d'>4 | % m.29
    g4 <b d'>4 <b d'>4 | % m.30
    g4 <b d'>4 <b d'>4 | % m.31
    g4 <b d'>4 <b d'>4 | % m.32

    % Page 16 (p02), System 1: mm. 33-38
    d4 <fis c'>4 <fis c'>4 | % m.33
    g4 <b d'>4 <b d'>4 | % m.34
    a4 <cis' g'>4 <cis' g'>4 | % m.35
    d4 <d' fis'>4 <d' fis'>4 | % m.36
    g4 <b d'>4 <b d'>4 | % m.37
    g4 <b d'>4 <b d'>4 | % m.38

    % System 2: mm. 39-44
    g4 <b d'>4 <b d'>4 | % m.39
    g4 <b d'>4 <b d'>4 | % m.40
    d4 <fis c'>4 <fis c'>4 | % m.41
    g4 <b d'>4 <b d'>4 | % m.42
    d4 <fis c'>4 <fis c'>4 | % m.43
    <g b>4 g4 g,4 | % m.44
  }

  % System 3: mm. 45-51 (C major)
  \key c \major
  \repeat volta 2 {
    <c e g>8 <c e g>8 <c e g>4 <c e g>4 | % m.45
    <c e g>8 <c e g>8 <c e g>4 <c e g>4 | % m.46
    <d f g>4 <d f g>4 <b, d g>4 | % m.47
    <c e g>4 <c e g>4 <c e g>4 | % m.48
    <c g b>2( <c e g>4-.) | % m.49
    <b, d g>2( <c e g>4-.) | % m.50
    <d g b>2( <d a c'>4 | % m.51

    % System 4: mm. 52-58
    <g b>2) r4 | % m.52
    <c e g>8 <c e g>8 <c e g>4 <c e g>4 | % m.53
    <c e g>8 <c e g>8 <c e g>4 <c e g>4 | % m.54
    <d f g>4 <d f g>4 <b, d g>4 | % m.55
    <c e g>4 <c e g>4 <c e g>4 | % m.56
    <c g b>2( <c e g>4-.) | % m.57
    <b, d g>2( <c e g>4-.) | % m.58

    % System 5: mm. 59-60
    <g b d'>2( <g c' f'>4 | % m.59
    <c' e'>4-.) c'4-. c4-. | % m.60
  }

  % System 5 (cont.): mm. 61-64 (G major)
  \key g \major
  g4 <b d'>4 <b d'>4 | % m.61
  g4 <b d'>4 <b d'>4 | % m.62
  g4 <b d'>4 <b d'>4 | % m.63
  g4 <b d'>4 <b d'>4 | % m.64

  % System 6: mm. 65-70
  d4 <fis c'>4 <fis c'>4 | % m.65
  g4 <b d'>4 <b d'>4 | % m.66
  a4 <cis' g'>4 <cis' g'>4 | % m.67
  d4 <d' fis'>4 <d' fis'>4 | % m.68
  g4 <b d'>4 <b d'>4 | % m.69
  g4 <b d'>4 <b d'>4 | % m.70

  % Page 17 (p03), System 1: mm. 71-75
  g4 <b d'>4 <b d'>4 | % m.71
  g4 <b d'>4 <b d'>4 | % m.72
  d4 <fis c'>4 <fis c'>4 | % m.73
  g4 <b d'>4 <b d'>4 | % m.74
  << { r4 <e a>4-. <e a>4-. } \\ { c2. } >> | % m.75

  % System 2: mm. 76-80
  << { r4 <fis c'>4-. <fis c'>4-. } \\ { c2. } >> | % m.76
  <g b>4-. <g b>4-. <g b>4-. | % m.77
  <d fis c'>4-. <d fis c'>4-. <d fis c'>4-. | % m.78
  <g b>4-. <g b>4-. <g b>4-. | % m.79
  <d a c'>2.( | % m.80

  % System 3: mm. 81-84
  <g b>4-.) <g b>4-. <g b>4-. | % m.81
  <d fis c'>4-. <d fis c'>4-. <d fis c'>4-. | % m.82
  <g b>4-. <g b>4-. <g b>4-. | % m.83
  <d a c'>2.-^( | % m.84

  % System 4: mm. 85-88
  <g b>4-.) r4 r4 | % m.85
  r4 r4 <d a c'>4-^-. | % m.86
  <g b>4-^-! r4 r4 | % m.87
  r4 r4 <d a c'>4-^-. | % m.88

  % System 5: mm. 89-93
  <g b>4-^-! r4 <g b>4-. | % m.89
  <d fis c'>4-. r4 <d fis c'>4-. | % m.90
  <g b>4-. r4 <g b>4-. | % m.91
  <d fis c'>4-. r4 <d fis c'>4-. | % m.92
  <g b>2.-^~ | % m.93

  % System 6: mm. 94-98
  <g b>2.~ | % m.94
  <g b>4\p r4 \tuplet 3/2 { g8\f d8 b8 } | % m.95
  g4-^-! r4 \tuplet 3/2 { g,8 d,8 b,8 } | % m.96
  g,2.-^~ | % m.97
  g,4 r4 r4 \bar "|." | % m.98
}

\score {
  \new PianoStaff \with { instrumentName = "Piano" } <<
    \new Staff = "right" \rh
    \new Staff = "left" \lh
  >>
  \layout {}
}

\score {
  \unfoldRepeats \new PianoStaff <<
    \new Staff = "right" \rh
    \new Staff = "left" \lh
  >>
  \midi { \tempo 4 = 104 }
}
