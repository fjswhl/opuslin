\version "2.26.0"

\header {
  title = "Kinderscenen, Op. 202 — No. 5 (Was sich der Wald erzählt)"
  composer = "Theodore Oesten (1813-1870)"
  tagline = ##f
}

rh = {
  \clef bass
  \key f \major
  \time 3/4
  \tempo "Moderato" 4 = 84

  % Page 12, System 1: mm. 1-6
  f,8-.\p_\markup { \italic "r.h." } r8 r4 r4 | % m.1
  \clef treble r4. f'8( a'8 c''8 | % m.2
  c''4.-> bes'8 g'8 c''8 | % m.3
  a'2->) r4 | % m.4
  \clef bass f,8-._\markup { \italic "r.h." } r8 r4 r4 | % m.5
  r4. f,8(_\markup { \italic "marcato" } a,8 c8 | % m.6

  % System 2: mm. 7-12
  c4.-> bes,8 f,8 g,8 | % m.7
  f,2->) \clef treble r4 | % m.8
  r4.\mf d''8( f''8 d''8 | % m.9
  c''2->) r4 | % m.10
  r4. d'''8( f'''8 d'''8 | % m.11
  c'''2->) r4 | % m.12

  % System 3: mm. 13-18
  \clef bass f,8-.\p_\markup { \italic "r.h." } r8 r4 r4 | % m.13
  r4. f,8( a,8 c8 | % m.14
  c4.-> bes,8 f,8 g,8 | % m.15
  f,2->) \clef treble r4 | % m.16
  <c'' g'' bes''>8--\f-. <c'' g'' bes''>8-. <c'' g'' bes''>4-. <c'' g'' bes''>4-. | % m.17
  <c'' f'' a''>4---. <c'' e'' g''>4-. <c'' f''>4-. | % m.18

  % System 4: mm. 19-24
  e''4.->(\p f''16 e''16 d''8 e''8 | % m.19
  f''4-- g''4 a''4-.) | % m.20
  <c'' g'' bes''>8--\f-. <c'' g'' bes''>8-. <c'' g'' bes''>4-. <c'' g'' bes''>4-. | % m.21
  <c'' f'' a''>4---. <c'' e'' g''>4-. <c'' f''>4-. | % m.22
  e''8->(\p b'!8) b'8( c''16 b'16 a'8 b'8 | % m.23
  c''4->) r8 g''8( e''8 c''8 | % m.24

  % System 5: mm. 25-29
  b'!4.-> d''8 g'8 a'8 | % m.25
  c''4->) r8 g'''8(_\markup { \italic "cresc." } e'''8 c'''8 | % m.26
  b''!4.-> d'''8 g''8 a''8 | % m.27
  c'''8)\f b''!8( c'''8 d'''8 g''8 a''8 | % m.28
  c'''8) b''!8( c'''8 d'''8 g''8 a''8 | % m.29

  % Page 13, System 1: mm. 30-36
  c'''8) d'''8(_\markup { \italic "dim." } g''8 bes''8 e''8 g''8 | % m.30
  c''8 d''8 g'8 bes'8 e'8 g'8 | % m.31
  c'4)\p r4 r8. <g' c'' e''>16\ff | % m.32
  <g' c'' e''>2-^ r8. <c'' e'' g''>16 | % m.33
  <c'' e'' g''>2.-^\fermata \bar "||" | % m.34
  \time 6/8
  \tempo "Allegretto" 4. = 66
  r4\fermata r8 c'8\p c'8 c'8 | % m.35
  <a f'>4 c'8 a4 c'8 | % m.36

  % System 2: mm. 37-42
  <a f'>4-. r8 <c' g'>8 <c' g'>8 <c' g'>8 | % m.37
  <f' a'>4-. r8 <f' a'>8 <f' a'>8 <f' a'>8 | % m.38
  <c' g'>4-. r8\mf \acciaccatura { f''8 } e''8( d''8 e''8 | % m.39
  g''8-- f''8 c''8) \acciaccatura { f''8 } e''8( d''8 e''8 | % m.40
  g''8-- f''8 c''8) bes'8( c''8 bes'8 | % m.41
  a'8 gis'8 a'8 c''8 bes'8 a'8 | % m.42

  % System 3: mm. 43-48
  g'4-.) r8 c'8\p c'8 c'8 | % m.43
  <a f'>4 c'8 a4 c'8 | % m.44
  <a f'>4-. r8 <c' g'>8 <c' g'>8 <c' g'>8 | % m.45
  <f' a'>4-. r8 <f' a'>8 <f' a'>8 <f' a'>8 | % m.46
  <c' g'>4-. r8\mf \acciaccatura { f''8 } e''8( d''8 e''8 | % m.47
  g''8-- f''8 c''8) \acciaccatura { f''8 } e''8( d''8 e''8 | % m.48

  % System 4: mm. 49-54
  g''8-- f''8 c''8) bes'8( c''8 bes'8 | % m.49
  a'8 gis'8 a'8 c''8 bes'8 g'!8 | % m.50
  f'4-.) r8 a8\f a8 a8 | % m.51
  <f d'>4 a8 f4 a8 | % m.52
  <f d'>4-. r8 <a e'>8 <a e'>8 <a e'>8 | % m.53
  <d' f'>4-. r8 <c' e' g'>8\sf <c' e' g'>8 <c' e' g'>8 | % m.54

  % System 5: mm. 55-61
  <c' f' a'>4-. r8 a8 a8 a8 | % m.55
  <f d'>4 a8 f4 a8 | % m.56
  <f d'>4-. r8 <a e'>8 <a e'>8 <a e'>8 | % m.57
  <d' f'>4-. r8 <c' e' g'>8\sf <c' e' g'>8 <c' e' g'>8 | % m.58
  <c' f' a'>4-. r8 <e' gis' b'!>8\sf <e' gis' b'!>8 <e' gis' b'!>8 | % m.59
  <e' a' c''>4-. r8 <g' b'! d''>8\sf <g' b'! d''>8 <g' b'! d''>8 | % m.60
  <g' c'' e''>4-. r8 <a' d'' fis''>8\sf <a' d'' fis''>8 <a' d'' fis''>8 | % m.61

  % System 6: mm. 62-68
  <b'! d'' g''>4-. r8 r4 r8 | % m.62
  r2. | % m.63
  e'4.(\p^\markup { \italic "dolce" } g'4 c''8 | % m.64
  b'!4.) r8 r4 | % m.65
  g'4.( d''4 g''8 | % m.66
  e''4.) r8 r4 | % m.67
  e'4.( g'4 c''8 | % m.68

  % Page 14, System 1: mm. 69-74
  b'!4.) r8 r4 | % m.69
  g'4.( d''4 e''8 | % m.70
  c''8-.) c''8(\< d''8 e''8 f''8 fis''8 | % m.71
  g''4-.)\! r8 <d'' g'' b''!>8-.\f <d'' g'' b''!>8-. <d'' g'' b''!>8-. | % m.72
  <e'' g'' c'''>8-. c'''8(\p\< d'''8 e'''8 f'''8 fis'''8 | % m.73
  g'''4-.)\! r8 \ottava #1 <d''' g''' b'''!>8-.\f <d''' g''' b'''!>8-. <d''' g''' b'''!>8-. | % m.74

  % System 2: mm. 75-82
  <e''' g''' c''''>4-. r8 <g''' b'''! d''''>8-.\sf <g''' b'''! d''''>8-. <g''' b'''! d''''>8-. | % m.75
  <g''' c'''' e''''>4-. r8 <g''' b'''! d''''>8-.\sf <g''' b'''! d''''>8-. <g''' b'''! d''''>8-. | % m.76
  <e''' g''' c''''>4-. \ottava #0 r8 <e' g' c''>4-. r8 | % m.77
  <e' g' c''>4-^ r8 c'8\p c'8 c'8 | % m.78
  <a f'>4 c'8 a4 c'8 | % m.79
  <a f'>4-. r8 <c' g'>8 <c' g'>8 <c' g'>8 | % m.80
  <f' a'>4-. r8 <f' a'>8 <f' a'>8 <f' a'>8 | % m.81
  <c' g'>4-. r8\mf \acciaccatura { f''8 } e''8( d''8 e''8 | % m.82

  % System 3: mm. 83-89
  g''8-- f''8 c''8) \acciaccatura { f''8 } e''8( d''8 e''8 | % m.83
  g''8-- f''8 c''8) bes'8( c''8 bes'8 | % m.84
  a'8 gis'8 a'8 c''8 bes'8 a'8 | % m.85
  g'4-.) r8 c'8\p c'8 c'8 | % m.86
  <a f'>4 c'8 a4 c'8 | % m.87
  <a f'>4-. r8 <c' g'>8 <c' g'>8 <c' g'>8 | % m.88
  <f' a'>4-. r8 <f' a'>8 <f' a'>8 <f' a'>8 | % m.89

  % System 4: mm. 90-95
  <c' g'>4-. r8\mf \acciaccatura { f''8 } e''8( d''8 e''8 | % m.90
  g''8-- f''8 c''8) \acciaccatura { f''8 } e''8( d''8 e''8 | % m.91
  g''8-- f''8 c''8) bes'8( c''8 bes'8 | % m.92
  a'8 gis'8 a'8 c''8 bes'8 g'!8 | % m.93
  f'4-.) r8 <c' e' g'>8\f <c' e' g'>8 <c' e' g'>8 | % m.94
  <a c' f'>4-. r8 <c' e' g'>8\sf <c' e' g'>8 <c' e' g'>8 | % m.95

  % System 5: mm. 96-101
  <c' f'>4-. r8 <c' e' g'>8\sf <c' e' g'>8 <c' e' g'>8 | % m.96
  <c' f' a'>4-. r8 <c' e' g'>8\sf <c' e' g'>8 <c' e' g'>8 | % m.97
  f'8-. f'8(\p\< g'8 a'8 bes'8 b'!8 | % m.98
  c''4-.)\! r8 <g' c'' e''>8\f <g' c'' e''>8 <g' c'' e''>8 | % m.99
  <a' c'' f''>8-! f''8(\p\< g''8 a''8 bes''8 b''!8 | % m.100
  c'''4-.)\! r8 <g'' c''' e'''>8\f <g'' c''' e'''>8 <g'' c''' e'''>8 | % m.101

  % System 6: mm. 102-108 (printed final bar is m. 108)
  <a'' c''' f'''>8-^-! f'''8( g'''8 a'''8 gis'''8 a'''8 | % m.102
  f'''8 e'''8 f'''8 c'''8 b''!8 c'''8 | % m.103
  a''8 gis''8 a''8 f''8 e''8 f''8 | % m.104
  c''8 b'!8 c''8 a'8 gis'8 a'8 | % m.105
  f'4-.) r8 r4 r8 | % m.106
  <a' c'' f''>4-^-.\sf r8 r4 r8 | % m.107
  <a c' f'>2.-^\fermata\sf \bar "|." | % m.108
}

lh = {
  \clef bass
  \key f \major
  \time 3/4

  % Page 12, System 1: mm. 1-6
  <f a c'>8^\markup { \italic "l.h." } <f a c'>8 <f a c'>4 <f a c'>4 | % m.1
  <f a c'>8 <f a c'>8 <f a c'>4 <f a c'>4 | % m.2
  <e bes c'>8 <e bes c'>8 <e bes c'>4 <e bes c'>4 | % m.3
  <f a c'>8 <f a c'>8 <f a c'>4 <f a c'>4 | % m.4
  <f a c'>8 <f a c'>8 <f a c'>4 <f a c'>4 | % m.5
  <f a c'>8 <f a c'>8 <f a c'>4 <f a c'>4 | % m.6

  % System 2: mm. 7-12
  <e bes c'>8 <e bes c'>8 <e bes c'>4 <e bes c'>4 | % m.7
  <f a c'>8 <f a c'>8 <f a c'>4 <f a c'>4 | % m.8
  <f bes d'>8-> <f bes d'>8 <f bes d'>4 <f bes d'>4 | % m.9
  <f a c'>8 <f a c'>8 <f a c'>4 <f a c'>4 | % m.10
  <f bes d'>8-> <f bes d'>8 <f bes d'>4 <f bes d'>4 | % m.11
  <f a c'>8 <f a c'>8 <f a c'>4 <f a c'>4 | % m.12

  % System 3: mm. 13-18
  <f a c'>8 <f a c'>8 <f a c'>4 <f a c'>4 | % m.13
  <f a c'>8 <f a c'>8 <f a c'>4 <f a c'>4 | % m.14
  <e bes c'>8 <e bes c'>8 <e bes c'>4 <e bes c'>4 | % m.15
  <f a c'>8 <f a c'>8 <f a c'>4 <f a c'>4 | % m.16
  <e g c'>8 <e g c'>8 <e g c'>4 <e g c'>4 | % m.17
  <f a c'>4 <g bes c'>4 <a c'>4 | % m.18

  % System 4: mm. 19-24
  bes8( c'8 bes8 c'8 bes8 c'8 | % m.19
  a8 c'8 e8 c'8 f8 c'8) | % m.20
  <e g c'>8 <e g c'>8 <e g c'>4 <e g c'>4 | % m.21
  <f a c'>4 <g bes c'>4 <a c'>4 | % m.22
  g8( f'8 d'8 f'8 d'8 f'8 | % m.23
  <c' e'>8 <c' e'>8 <c' e'>4 <c' e'>4) | % m.24

  % System 5: mm. 25-29
  <g d' f'>8 <g d' f'>8 <g d' f'>4 <g d' f'>4 | % m.25
  <c' e'>8 <c' e'>8 <c' e'>4 <c' e'>4 | % m.26
  <g d' f'>8 <g d' f'>8 <g d' f'>4 <g d' f'>4 | % m.27
  <c' e'>8-. r8 r4 <c' f'>4->( | % m.28
  <c' e'>8-.) r8 r4 <c' f'>4->( | % m.29

  % Page 13, System 1: mm. 30-36
  <c' e'>8-.) r8 r4 r4 | % m.30
  r2. | % m.31
  r4 r4 r8. <c g bes>16 | % m.32
  <c g bes>2-^ r8. <c g bes>16 | % m.33
  <c g bes>2.-^\fermata \bar "||" | % m.34
  \time 6/8
  r4\fermata r8 r4 r8 | % m.35
  r2. | % m.36

  % System 2: mm. 37-42
  r2. | % m.37
  r2. | % m.38
  r4 r8 <bes c'>4.->( | % m.39
  <a c'>8-.) r8 r8 <bes c'>4.->( | % m.40
  <a c'>8-.) r8 r8 <e c'>8-. r8 r8 | % m.41
  <f c'>8-. r8 r8 <f f'>8-. r8 r8 | % m.42

  % System 3: mm. 43-48
  <c' e'>4-. r8 r4 r8 | % m.43
  r2. | % m.44
  r2. | % m.45
  r2. | % m.46
  r4 r8 <bes c'>4.->( | % m.47
  <a c'>8-.) r8 r8 <bes c'>4.->( | % m.48

  % System 4: mm. 49-54
  <a c'>8-.) r8 r8 <e c'>8-. r8 r8 | % m.49
  <f c'>8-. r8 r8 <c e bes>8-. r8 r8 | % m.50
  <f a>4-. r8 r4 r8 | % m.51
  r2. | % m.52
  r2. | % m.53
  r4 r8 <c bes>4.( | % m.54

  % System 5: mm. 55-61
  <f a>4-.) r8 r4 r8 | % m.55
  r2. | % m.56
  r2. | % m.57
  r4 r8 <c bes>4.( | % m.58
  <f a>4-.) r8 <e d'>4.( | % m.59
  <a c'>4-.) r8 <g f'>4.( | % m.60
  <c' e'>4-.) r8 <d c'>4.( | % m.61

  % System 6: mm. 62-68
  <g b!>4-.) fis8(_\markup { \italic "dim." } g4 a8 | % m.62
  g4 f8 e4 d8 | % m.63
  c8_\markup { \italic "legato" } e8 g8 c8 e8 g8) | % m.64
  c8 f8 g8 c8 f8 g8 | % m.65
  b,!8 d8 g8 b,!8 d8 g8 | % m.66
  c8 e8 g8 c8 e8 g8 | % m.67
  c8 e8 g8 c8 e8 g8 | % m.68

  % Page 14, System 1: mm. 69-74
  d8 f8 g8 d8 f8 g8 | % m.69
  b,!8 f8 g8 b,!8 f8 g8 | % m.70
  <c e>8-. r8 r8 r4 r8 | % m.71
  r4 r8 <g d' f'>4.(\sf | % m.72
  <c' e'>8-.) r8 r8 r4 r8 | % m.73
  r4 r8 <g d' f'>4.(\sf | % m.74

  % System 2: mm. 75-82
  <c' e'>4-.) r8 <g d' f'>4.(\sf | % m.75
  <c' e'>4-.) r8 <g d' f'>4.(\sf | % m.76
  <c' e'>4-.) r8 <c e g>4-. r8 | % m.77
  <c e g>4-^ r8 r4 r8 | % m.78
  r2. | % m.79
  r2. | % m.80
  r2. | % m.81
  r4 r8 <bes c'>4.->( | % m.82

  % System 3: mm. 83-89
  <a c'>8-.) r8 r8 <bes c'>4.->( | % m.83
  <a c'>8-.) r8 r8 <e c'>8-. r8 r8 | % m.84
  <f c'>8-. r8 r8 <f f'>8-. r8 r8 | % m.85
  <c' e'>4-. r8 r4 r8 | % m.86
  r2. | % m.87
  r2. | % m.88
  r2. | % m.89

  % System 4: mm. 90-95
  r4 r8 <bes c'>4.->( | % m.90
  <a c'>8-.) r8 r8 <bes c'>4.->( | % m.91
  <a c'>8-.) r8 r8 <e c'>8-. r8 r8 | % m.92
  <f c'>8-. r8 r8 <c e bes>8-. r8 r8 | % m.93
  <f a>4-. r8 <c bes>4.(\sf | % m.94
  <f a>4-.) r8 <c bes>4.( | % m.95

  % System 5: mm. 96-101
  <f a>4-.) r8 <c bes>4.( | % m.96
  <f a>4-.) r8 <c bes>4.( | % m.97
  <f a>8-.) r8 r8 r4 r8 | % m.98
  r4 r8 <c g bes>4.(\sf | % m.99
  <f a>8-.) r8 r8 r4 r8 | % m.100
  r4 r8 <c g bes>4.(\sf | % m.101

  % System 6: mm. 102-108 (printed final bar is m. 108)
  <f a>4-^-!) r8 <f a c'>4-. r8 | % m.102
  <f a c'>4-. r8 <f a c'>4-. r8 | % m.103
  <f a c'>4-. r8 <f a c'>4-. r8 | % m.104
  <f a c'>4-. r8 <f a c'>4-. r8 | % m.105
  <f a c'>4-. r8 r4 r8 | % m.106
  <f, a, c>4-^-. r8 r4 r8 | % m.107
  <f, a, c>2.-^\fermata \bar "|." | % m.108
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
  \midi { \tempo 4 = 84 }
}
