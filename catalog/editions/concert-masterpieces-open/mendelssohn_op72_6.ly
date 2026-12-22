\version "2.26.0"

\header {
  title = "Sechs Kinderstücke, Op. 72 — No. 6"
  composer = "Felix Mendelssohn (1809-1847)"
  tagline = ##f
}

global = {
  \key f \major
  \time 3/8
}

rh = {
  \global
  \clef treble
  \tempo "Vivace." 4. = 88
  \partial 8.
  a'16-.\mf f'16-. c'16-. | % m.0
  <e' c''>8 r16 bes'16-. g'16-. e'16-. | % m.1
  <f' c''>8 r16 c''16-. a'16-. f'16-. | % m.2
  <g' d'' f''>16 r16 <g' c'' e''>16 r16 <g' b'! d''>16 r16 | % m.3
  <g' c''>16 r16 <g' bes'!>16 r16 <f' a'>16 r16 | % m.4
  <e' c''>16 r16 <d' a'>16 r16 <d' g'>16 r16 | % m.5
  g'8( f'16) a'16-. f'16-. c'16-. | % m.6
  <e' c''>8 r16 bes'16-. g'16-. e'16-. | % m.7
  <f' c''>8 r16 c''16-._\markup { \italic "cresc." } a'16-. f'16-. | % m.8
  d''8 r16 d''16-. a'16-. f'16-. | % m.9
  <gis' b'! e''>8 r16 e''16-. d''16-. b'16-. | % m.10
  <a' e'' a''>16\f r16 <d'' g''!>16 r16 <b'! f''>16 r16 | % m.11
  <c'' e''>16 r16 <gis' d''>16 r16 <a' c''>16 r16 | % m.12
  <f' a' d''>16_\markup { \italic "dimin." } r16 <f' a'>16 r16 <d' f' b'!>16 r16 | % m.13
  <e' c''>16-.\p g'16-. <g' e''>8.( <g' d''>16) | % m.14
  <e' c''>16-. e''16-. <f' a'>8.( <e' g'>16) | % m.15
  <c' f'>16-. a'16-. <a' f''>8.( <g' e''>16) | % m.16
  <e' c''>16-. c'16-. d'16-. a'16-. <b! g'>16-. f'!16-. | % m.17
  <c' e'>8 r16 g''16-._\markup { \italic "cresc." } g'16-. b'!16-. | % m.18
  c''8 r16 g''16-. g'16-. b'!16-. | % m.19
  c''8 r16 g''16-. g'16-. f''16-. | % m.20
  g'16 f''16 e''16 g'16 f'16 e''16 | % m.21
  d''16 f'16 e'16 d''16 c''16 e'16 | % m.22
  d'16 c''16 a'16 d''16 <f' a'>16\p b'!16 | % m.23
  <e' c''>8 r16 g'16-. e'16-. c'16-. | % m.24
  bes'!8_\markup { \italic "cresc." } r16 bes'16-. g'16-. e'16-. | % m.25
  d''8 r16 d''16-. bes'16-. g'16-. | % m.26
  g''16\f f''16 e''16 d''16 c''16 bes'16 | % m.27
  a'16 c''16 f''16 c''16\p a'16 f'16 | % m.28
  es''8 r16 es''16_\markup { \italic "cresc." } c''16 a'16 | % m.29
  f''8 r16 f''16 des''16 bes'16 | % m.30
  c'''16 bes''16 a''16 g''16 f''16 es''16 | % m.31
  d''16\p c'''16 bes''16 d''16 c''16 bes''16 | % m.32
  c''16 bes''16 a''16 c''16 bes'16 a''16 | % m.33
  g''16 bes'16 a'16 g''16 f''16 a'16 | % m.34
  f''16 d''16 b'!16 as'16 g'16 f'16 | % m.35
  e'16 g'16 <e' g' c''>16_\markup { \italic "cresc." } r16 r8 | % m.36
  r16 fis'16 <d' fis' a'>16 r16 r8 | % m.37
  r16 g'16 <f'! g' d''>16 r16 r8 | % m.38
  r16 e'16 <bes c' g'>16 r16 r8 | % m.39
  r16 f'16 <f' a' c''>16\f r16 r8 | % m.40
  r16 <g c' e'>16 <e' g'>16 r16 r8 | % m.41
  r16 <a c' f'>16 <f' a'>16 r16 r8 | % m.42
  r16 <d' g' b'!>16_\markup { \italic "più" \dynamic "f" } r16 <e' g' c''>16 r16 <f' b' f''>16 | % m.43
  r16 <g' c'' e''>16 r16 <e' g' c''>16 r16 <f' a' c''>16 | % m.44
  r16 <f' bes'>16 r16 <d' g'>16 r16 <bes' d''>16 | % m.45
  g'8( f'16) a'16-.\p f'16-. c'16-. | % m.46
  <e' c''>8 r16 bes'16-. g'16-. e'16-. | % m.47
  <f' c''>8 r16 c''16-. a'16-. f'16-. | % m.48
  <as' f''>16\sf_\markup { \italic "cresc." } r16 <g' e''>16 r16 <f' a' b'! d''>16 r16 | % m.49
  <e' g' c''>16 r16 <e' g' bes'!>16 r16 <f' a'!>16 r16 | % m.50
  <fis' a' es''>16\sf r16 <g' bes' d''>16 r16 <es' a' c''>16 r16 | % m.51
  <d' g' bes'>16 r16 <c' es' fis' a'>16 r16 <d' g'>16 r16 | % m.52
  <e'! g' d''>16_\markup { \italic "dimin." } r16 <f'! a' c''>16 r16 <c' f' bes'>16 r16 | % m.53
  <c' f' a'>16 r16 <bes e' g'>16 r16 <a d' f'>16 r16 | % m.54
  <bes d' g'>16\p r16 <g bes d'>16 r16 <g bes e'>16 r16 | % m.55
  <a f'>16-. c'16-. <c' a'>8.( <c' g'>16) | % m.56
  <a f'>16-. a'16-. <bes d'>8.( <a c'>16) | % m.57
  <f bes>16-. d'16-. <g' bes'>8.( <f' a'>16) | % m.58
  <f' a'>8-. <bes d' g'>8-. <g c' e'>8-. | % m.59
  <a c' f'>8 r16 c''16-. d'16-. e'16-. | % m.60
  f'8 r16 d''16-. e'16-._\markup { \italic "cresc." } fis'16-. | % m.61
  g'8 r16 bes'16-. c'16-. d'16-. | % m.62
  e'16-._\markup { \italic "cresc." } bes'16-. c'16-. d'16-. e'16-. bes'16-. | % m.63
  c'16-. d'16-. e'16-. bes'16-. c'16-.\ff d'16-. | % m.64
  <c' f'>8-. <c' f'>8-. <c' d' g'>8-. | % m.65
  <c' f' a'>8-. <c' g' bes'>8-. <c' g' bes'>8-. | % m.66
  <c' f' a' c''>16-. f'16-.\p_\markup { \italic "leggiero" } c'16-. a16-. a'16-. f'16-. | % m.67
  c'16-. c''16-. a'16-. f'16-. es''16-. fis'16-. | % m.68
  r16 bes'16-. g'16-. d'16-. d''16-. bes'16-. | % m.69
  g'16-. g''16-. d''16-. bes'16-. as''16-. b'!16-. | % m.70
  r16 c''16-. a'!16-. f'16-. f''16-. c''16-. | % m.71
  a'16-. a''16-. f''16-. c''16-. c'''16-. a''16-. | % m.72
  d'''16-. c'''16-. bes''16-. a''16-. g''16-. f''16-. | % m.73
  e''16-. b'!16-. d''16-. c''16-. bes'!16-. g'16-. | % m.74
  r16 f'16-. c'16-. a16-. a'16-. f'16-. | % m.75
  c'16-._\markup { \italic "cresc." } c''16-. a'16-. f'16-. es''16-. fis'16-. | % m.76
  r16 bes'16-. g'16-. d'16-. d''16-. bes'16-. | % m.77
  g'16-. g''16-. d''16-. bes'16-. as''16-. b'!16-. | % m.78
  r16 c''16-. a'!16-. f'16-. f''16-. c''16-. | % m.79
  a'16-. a''16-. f''16-. c''16-. c'''16-. a''16-. | % m.80
  d'''16-.\sf_\markup { \italic "dimin." } c'''16-. bes''16-. a''16-. g''16-. f''16-. | % m.81
  e''16-. b'!16-. d''16-. c''16-. bes'!16-. g'16-. | % m.82
  f'16-.\p a'16-. g'16-. f'16-. f''8 | % m.83
  r16 a'16-. g'16-. f'16-. f''8 | % m.84
  r16 a'16-. g'16-. f'16-. f''8~ | % m.85
  f''16 e''16-. d''16-. c''16-. bes'16-. g'16-. | % m.86
  f'16-. a'16-. g'16-. f'16-. f''8 | % m.87
  r16 a'16-. g'16-. f'16-. f''8 | % m.88
  r16 a'16-. g'16-. f'16-. f''8~ | % m.89
  f''16 e''16-. d''16-. c''16-. bes'16-. g'16-. | % m.90
  f'16-. f'16-. c'16-. a16-._\markup { \italic "cresc." } a'8 | % m.91
  r16 a'16-. f'16-. c'16-. c''8 | % m.92
  r16 a'16-. f'16-._\markup { \italic "cresc." } c'16-. c''8 | % m.93
  r16 c''16-. a'16-. f'16-. f''8\f | % m.94
  r16 c''16-. a'16-. f'16-._\markup { \italic "assai dimin." } f''16-. c''16-. | % m.95
  a'16-. a''16-. f''16-. c''16-. c'''16-. a''16-. | % m.96
  \grace { f''16( a''16 c'''16 } f'''8)\pp r8 r8\fermata | % m.97
  \bar "|."
}

lh = {
  \global
  \clef bass
  \partial 8.
  r16 r8 | % m.0
  r16 c16-. <g bes c'>16-. r16 r8 | % m.1
  r16 c16-. <a c'>16-. r16 r8 | % m.2
  r16 b!16 r16 c'16 r16 f'16 | % m.3
  r16 e'16 r16 c'16 r16 d'16 | % m.4
  r16 <c g>16 r16 <c a>16 r16 <c bes>16 | % m.5
  <c bes>8( a16) r16 r8 | % m.6
  r16 c16-. <g bes c'>16-. r16 r8 | % m.7
  r16 f16-. <a c'>16-. r16 r8 | % m.8
  r16 f16-. <a d'>16-. r16 r8 | % m.9
  r16 e16-. <b! d' e'>16-. r16 r8 | % m.10
  r16 c'16 r16 b!16 r16 <gis d'>16 | % m.11
  r16 <a c'>16 r16 <e b!>16 r16 <f a>16 | % m.12
  r16 <d a>16 r16 g!16 r16 g,16 | % m.13
  c8 r16 g16-. g,16-. b,!16-. | % m.14
  c8 r16 g16-. g,16-. b,!16-. | % m.15
  c8 r16 g16-. g,16-. b,!16-. | % m.16
  c16-. e16-. f16-. fis16-. g16-. g,16-. | % m.17
  c16-. g,16-. <e g>8.( <d f>16) | % m.18
  <c e>16-. g16-. <g e'>8.( <f d'>16) | % m.19
  <e c'>16-. g16-. <e' g'>8.( <d' f'>16) | % m.20
  b!16_\markup { \italic "stacc." } d'16 c'16 b16 a16 c'16 | % m.21
  b!16 a16 gis16 b16 a16 g!16 | % m.22
  f8 g,8 g,8 | % m.23
  c16-. g,16-. c,8 r16 g16-. | % m.24
  e16-. c16-. bes!8 r16 bes16-. | % m.25
  g16-. d16-. d'8 r16 d'16-. | % m.26
  bes16 g16 g'16 f'16 e'16 d'16 | % m.27
  c'16 bes16 a16 c'16 f'16 c'16 | % m.28
  a16 f16 es'8 r16 es'16 | % m.29
  d'16 bes16 f'8 r16 \clef treble f'16 | % m.30
  es'16 c'16 a'16 g'16 f'16 es'16 | % m.31
  fis'16 d'16 g'16 f'!16 e'!16 g'16 | % m.32
  e'16 c'16 f'16 e'16 d'16 f'16 | % m.33
  e'16 d'16 cis'16 e'16 d'16 c'!16 | % m.34
  b!16 d'16 f'16 d'16 b16 d'16 | % m.35
  c'8 r16 \clef bass g,16 e,16 c,16 | % m.36
  c8 r16 a16 fis16 d16 | % m.37
  c'8 r16 b,!16 g,16 d,16 | % m.38
  c8 r16 g16 e16 c16 | % m.39
  c'8 r16 a,16 f,16 c,16 | % m.40
  bes,8 r16 bes,16 g,16 c,16 | % m.41
  a,8 r16 a,16 g,16 f,16 | % m.42
  f16 r16 e16 r16 d16 r16 | % m.43
  c16 r16 bes,16 r16 a,16 r16 | % m.44
  d16 r16 bes,16 r16 g,16 r16 | % m.45
  <c bes>8( a16) r16 r8 | % m.46
  r16 c16-. <g bes c'>16-. r16 r8 | % m.47
  r16 c16-. <a c'>16-. r16 r8 | % m.48
  r16 <c b!>16 r16 <c c'>16 r16 <c c'>16 | % m.49
  r16 <c c'>16 r16 <c c'>16 r16 <c c'>16 | % m.50
  r16 <c c'>16 r16 <c bes>16 r16 <c fis>16 | % m.51
  r16 <c g>16 r16 <c a>16 r16 <c bes>16 | % m.52
  r16 <c bes>16 r16 <c a>16 r16 <c g>16 | % m.53
  r16 <c f>16 r16 cis16 r16 d16 | % m.54
  r16 bes,16 r16 c!16 r16 c,16 | % m.55
  f,8 r16 c16-. c,16-. e,16-. | % m.56
  f,8 r16 c16-. c,16-. e,16-. | % m.57
  f,8 r16 c16-. c,16-. e,16-. | % m.58
  f,16-. a,16-. bes,16-. g,16-. c16-. c,16-. | % m.59
  f,16-. c16-. <a c'>8.( <g bes>16) | % m.60
  <f a>16-. c16-. <bes d'>8.( <a c'>16) | % m.61
  <g bes>16-. c16-. <g bes>8.( <f a>16) | % m.62
  <e g>8 <e g>16-. <d f>16-. <c e>8 | % m.63
  <e g>16-. <d f>16-. <c e>8 <e g>16-. <d f>16-. | % m.64
  <c e>16-. g16-. c16-. bes,16-. g16-. c16-. | % m.65
  bes,16-. g16-. c16-. bes,16-. g16-. c16-. | % m.66
  a,8-. r8 r8 | % m.67
  r8 r8 <a, c es fis>8( | % m.68
  <bes, d g>8) r8 r8 | % m.69
  r8 r8 <d f as b!>8( | % m.70
  <c f a! c'>8) r8 r8 | % m.71
  r8 r8 <c g bes>8 | % m.72
  <c f a>8 r8 r8 | % m.73
  <c e g bes>8 r8 r8 | % m.74
  <f a>8 r16 c16-. a,16-. f,16-. | % m.75
  es8-> r8 <a,, a,>8( | % m.76
  <bes,, bes,>8) r16 d16-. bes,16-. g,16-. | % m.77
  g8 r8 <d f as b!>8( | % m.78
  <c f a! c'>8-.) c'8-. a8-. | % m.79
  f8-. c8-. a,16-. f,16-. | % m.80
  c,8 r8 r8 | % m.81
  <c bes c'>8 r8 r8 | % m.82
  <f a c'>8 r16 c'16( a16 f16) | % m.83
  <bes d'>8 r16 d'16( bes16 f16) | % m.84
  <a c'>8 r16 b!16( as16 f16) | % m.85
  <g bes!>16 r16 <f g bes e'>16 r16 <f g bes e'>16 r16 | % m.86
  <f a! c'>8 r16 es'16( c'16 f16) | % m.87
  <b! d'>8 r16 des'16( bes!16 f16) | % m.88
  <a c'>8 r16 b!16( as16 f16) | % m.89
  <g bes!>16 r16 <f g bes e'>16 r16 <f g bes e'>16 r16 | % m.90
  <f a! c'>8 r16 c16-. a,16-. f,16-. | % m.91
  f8 r16 f16-. c16-. a,16-. | % m.92
  a8 r16 f16-. c16-. a,16-. | % m.93
  a8 r16 a16-. f16-. c16-. | % m.94
  c'8 r8 r8 | % m.95
  R4. | % m.96
  <f,, f,>8 r8 r8\fermata | % m.97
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
    \tempo 4. = 88
  }
}
