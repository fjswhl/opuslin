\version "2.26.0"

\header {
  title = "Sonatina in C major, Op. 55 No. 6 — I. Allegro maestoso"
  composer = "Friedrich Kuhlau (1786–1832)"
  tagline = ##f
}

upper = {
  \clef treble
  \key c \major
  \time 4/4
  \tempo "Allegro maestoso"

  \repeat volta 2 {
    c'2\f_\markup { \italic "marcato." } g4. c'8 | % m.1
    e'4 c'8.[ e'16] g'4 g'8.[\p g'16] | % m.2
    g'4(_\markup { \italic "dol:" } e''2\> d''16[ c''16 b'16 a'16\!]) | % m.3
    g'16[ a'16 g'16 f'16] g'16[ a'16 b'16 c''16] d''8[ d''8 d''8 d''8] | % m.4
    d''4( c'''4.\> b''16[ a''16\!] g''16[ f''16 e''16 d''16]) | % m.5
    c''4.( d''16[ c''16] b'4) r4 \clef bass | % m.6
    g2\f_\markup { \italic "marcato." } g'4. fis'8 | % m.7
    g'8.[ dis'16] e'8.[ cis'16] d'4 \clef treble g'8.[\p g'16] | % m.8
    g'4(_\markup { \italic "dol:" } a''2\> g''16[ f''16 e''16 d''16\!]) | % m.9
    c''16[ d''16 c''16 b'16] c''16[ d''16 e''16 f''16] g''8[ <c'' g''>8 <b' g''>8 <bes' g''>8] | % m.10
    << { g''8[( f''8) e''8-. d''8-.] c''4 d''4 } \\ { a'4 g'8[ f'8] e'4 b'4 } >> | % m.11
    << { d''4.( dis''8 e''4) } \\ { b'2\> c''4\! } >> r4 | % m.12
    <c''' e'''>2\mf~ <c''' e'''>8[ <c''' e'''>8 <c''' e'''>8 <c''' e'''>8] | % m.13
    <c''' e'''>4 <b'' d'''>8-.[ <a'' c'''>8-. <g'' b''>8-. <f'' a''>8-. <e'' g''>8-. <d'' f''>8-.] | % m.14
    <c'' e''>2~ <c'' e''>8[ <c'' e''>8 <c'' e''>8 <c'' e''>8] | % m.15
    <c'' e''>4 <b' d''>8-.[ <a' c''>8-. <g' b'>8-. <f' a'>8-. <e' g'>8-. <d' f'>8-.] | % m.16
    <c' e'>2~ <c' e'>8[ <c' e'>8 <c' e'>8 <c' e'>8] | % m.17
    <c' d'>4 r8 <c' d'>8 <c' d'>4 r8 <c' d'>8 | % m.18
    g'8[_\markup { \italic "cresc." } a'16 bes'16] c''16[ d''16 e''16 fis''16] g''8-.[ a''8-. bes''8-. g''8-.] | % m.19
    cis'''16[ d'''16 e'''16 d'''16] cis'''8 r8 cis''16[ d''16 e''16 d''16] cis''8 r8 | % m.20
    d''16[\f d'''16 a''16 fis''16] d''16[ ees''16 c''16 d''16] bes'16[ c''16 a'16 bes'16] g'16[ bes'16 a'16 g'16] | % m.21
    fis'16[ d''16 a'16 fis'16] d'16[ ees'16 c'16 d'16] \clef bass bes16[ c'16 a16 bes16] g16[ bes16 a16 g16] | % m.22
    fis16[ d16 e16 fis16] g16[ a16 b16 cis'16] \clef treble d'16[ e'16 fis'16 g'16] a'16[ b'16 c''16 cis''16] | % m.23
    d''8[_\markup { \italic "dim:" } d''8 d''8 d''8] d''8[ d''8 d''8 d''8] | % m.24
    a''4.(\p_\markup { \italic "con anima." } gis''8 b''8[ a''8 d'''8 c'''8]) | % m.25
    d'''4.( b''16[ a''16] g''4) r4 \clef bass | % m.26
    d'4.( e'16[ d'16] c'8[ b8-. a8-. g8-.]) | % m.27
    g2( fis4) r4 \clef treble | % m.28
    fis''4.\turn( g''8 a''8[ c'''8 e'''8 d'''8]) | % m.29
    d'''4.( c'''16[ b''16] a''4) r4 \clef bass | % m.30
    c'4.( b16[ c'16] d'8[ c'8-. b8-. a8-.]) | % m.31
    a16[ g16 b16 a16] g8[ g8] g4 r4 \clef treble | % m.32
    g'''8[\f d'''16 b''16] g''16[ d'''16 b''16 g''16] d''16[ b''16 g''16 d''16] b'8[ b'8] | % m.33
    cis''16[\p d''16 e''16 d''16] c''16[ b'16 a'16 g'16] g'16[ fis'16 a'16 g'16] fis'8 r8 | % m.34
    a'''8[\f fis'''16 d'''16] a''16[ fis'''16 d'''16 a''16] fis''16[ d'''16 a''16 fis''16] d''8[ d''8] | % m.35
    d''16[\p dis''16 fis''16 e''16] d''16[ c''16 b'16 a'16] a'16[ g'16 b'16 a'16] g'8 r8 | % m.36
    g8[\f a16 b16] c'16[ d'16 e'16 fis'16] g'16[ a'16 b'16 c''16] d''16[ e''16 fis''16 g''16] | % m.37
    g''8[ fis''16 e''16] dis''16[ e''16 fis''16 e''16] d''16[_\markup { \italic "dim:" } c''16 b'16 a'16] gis'16[ a'16 c''16 e''16] | % m.38
    e''8.[(_\markup { \italic "dol:" } g'16] g'2) a'4 | % m.39
    a'4.( ais'8 b'4) r4 | % m.40
    g'8[\f a'16 b'16] c''16[ d''16 e''16 fis''16] g''16[ a''16 b''16 c'''16] d'''16[ e'''16 fis'''16 g'''16] | % m.41
    g'''8[ fis'''16 e'''16] dis'''16[ e'''16 fis'''16 e'''16] d'''16[_\markup { \italic "dim:" } c'''16 b''16 a''16] gis''16[ a''16 c'''16 e'''16] | % m.42
    e'''8.[(_\markup { \italic "dol:" } g''16] g''2\turn b''8.[ a''16]) | % m.43
    g''16[\f b''16 a''16 g''16] fis''16[ e''16 d''16 cis''16] e''16[ d''16 b'16 g'16] fis'16[ c''16 a'16 fis'16] | % m.44
    g'16[ b'16 a'16 g'16] fis'16[ e'16 d'16 cis'16] e'16[ d'16 b16 g16] fis16[ c'16 a16 fis16] | % m.45
    g8[ a16 b16] c'16[ d'16 e'16 fis'16] g'8[ a'16 b'16] c''16[ d''16 e''16 fis''16] | % m.46
    g''4 <b' d'' g''>4 <b' d'' g''>4 r4 | % m.47
  }

  \repeat volta 2 {
    \clef bass
    g2\f g4. g8 | % m.48
    aes4(\> f4 d4 c4\! | % m.49
    b,4)\p r8 \tuplet 3/2 { g,16[( a,16 b,16)] } c4 r8 c32[ d32 ees32 f32] | % m.50
    g8 \tuplet 3/2 { g16[ a16 b16] } \clef treble c'16[_\markup { \italic "cresc." } d'16 e'16 fis'16] g'8 \tuplet 3/2 { g'16[ a'16 b'16] } c''16[ d''16 e''16 fis''16] | % m.51
    g''2\f g''4. g''8 | % m.52
    aes''4(\> f''4 d''4 c''4\! | % m.53
    b'4)\p <d'' g''>8.[ <d'' g''>16] <c'' ees''>4 <d'' c'''>8.[ <d'' c'''>16] | % m.54
    <d'' b''>4 r4 r4 \clef bass g8.[ g16] | % m.55
    <ees g>2\p_\markup { \italic "sostenuto." } <ees g>4. <ees g>8 | % m.56
    <d f>4 \clef treble bes'8.[ bes'16] bes'4 bes'8.[ bes'16] | % m.57
    <ees' g' bes'>2 <ees' g' bes'>4.. <ees' g' bes'>16 | % m.58
    <d' f' bes'>4 <f' b'>4.\sf <aes' b'>8-.[ <g' b'>8-. <f' b'>8-.] | % m.59
    <ees' c''>4-. \clef bass <c ees>2\p\> <c ees>8.[ <c ees>16\!] | % m.60
    <b, d>4 \clef treble g'8.[ g'16] g'4 g'8.[ g'16] | % m.61
    <c' ees' g'>2 <c' ees' g'>4.. <c' ees' g'>16 | % m.62
    <b d' g'>4 g'8.[ g'16] g'4 g'8.[ g'16] | % m.63
    g'4(_\markup { \italic "con espress:" } g''2\> f''16[ ees''16 d''16 c''16\!]) | % m.64
    b'16[ c''16 b'16 a'16] b'16[ c''16 d''16 ees''16] f''4 g'8.[ g'16] | % m.65
    g'4( aes''2\> g''16[ f''16 ees''16 d''16\!]) | % m.66
    c''16[ d''16 c''16 b'16] c''16[ d''16 ees''16 f''16] g''4 c''8.[ c''16] | % m.67
    c''4( des'''2\> c'''16[ bes''16 aes''16 g''16\!]) | % m.68
    f''16[\< g''16 f''16 e''16] f''16[ g''16 aes''16 g''16\!] f''16[\> g''16 ees''16 f''16] d''16[ ees''16 c''16 d''16\!] | % m.69
    g'4\p r8 \tuplet 3/2 { d'16[( e'16 f'16)] } g'4 r8 c''32[ d''32 ees''32 f''32] | % m.70
    g''4 r8 \ottava #1 g'''32[ f'''32 ees'''32 d'''32] c'''4 r8 \tuplet 3/2 { c'''16[( bes''16 aes''16)] } | % m.71
    g''4 \ottava #0 r8 g''32[ f''32 ees''32 d''32] c''4 r8 \tuplet 3/2 { c''16[( bes'16 aes'16)] } | % m.72
    g'4_\markup { \italic "cresc." } r8 \tuplet 3/2 { g'16[( b'16 d''16)] } g''4 r8 \tuplet 3/2 { g''16[( b''16 d'''16)] } | % m.73
    g'''4\f~ g'''16[ g'''16 d'''16 b''16] g''16[ d'''16 b''16 g''16] d''16[ b''16 g''16 d''16] | % m.74
    b'16[ g''16 d''16 b'16] g'16[ d''16 b'16 g'16] d'16[ b'16 g'16 d'16] b16[ g'16 d'16 b16] | % m.75
    g8 r8 r4 r2 | % m.76
    R1 | % m.77
    d''4.(\p_\markup { \italic "con anima." } cis''8 e''8[ d''8 g''8 f''8]) | % m.78
    g''4.( e''16[ d''16] c''4) r4 \clef bass | % m.79
    g4.( a16[ g16] f8[ e8-. d8-. c8-.]) | % m.80
    c2( b,4) r4 \clef treble | % m.81
    b'4.\turn( c''8 d''8[ f''8 a''8 g''8]) | % m.82
    g''4.( f''16[ e''16] d''4) r4 \clef bass | % m.83
    f4.( e16[ f16] g8[ f8-. e8-. d8-.]) | % m.84
    d16[ c16 e16 d16] c8[ c8] c4 r4 \clef treble | % m.85
    c'''8[\f g''16 e''16] c''16[ g''16 e''16 c''16] g'16[ e''16 c''16 g'16] e'8[ e'8] | % m.86
    fis'16[\p g'16 a'16 g'16] f'16[ e'16 d'16 c'16] c'16[ b16 d'16 c'16] b8 r8 | % m.87
    d'''8[\f b''16 g''16] d''16[ b''16 g''16 d''16] b'16[ g''16 d''16 b'16] g'8[ g'8] | % m.88
    g'16[\p gis'16 b'16 a'16] g'16[ f'16 e'16 d'16] d'16[ c'16 e'16 d'16] c'8 r8 | % m.89
    c'8[\f d'16 e'16] f'16[ g'16 a'16 b'16] c''16[ d''16 e''16 f''16] g''16[ a''16 b''16 c'''16] | % m.90
    c'''8[ b''16 a''16] gis''16[ a''16 b''16 a''16] g''16[_\markup { \italic "dim:" } f''16 e''16 d''16] cis''16[ d''16 f''16 a''16] | % m.91
    a''8.[(_\markup { \italic "dol:" } c''16] c''2) d''4 | % m.92
    d''4.( dis''8 e''4) r4 | % m.93
    c''8[\f d''16 e''16] f''16[ g''16 a''16 b''16] \ottava #1 c'''16[ d'''16 e'''16 f'''16] g'''16[ a'''16 b'''16 c''''16] | % m.94
    c''''8[ b'''16 a'''16] gis'''16[ a'''16 b'''16 a'''16] g'''16[_\markup { \italic "dim:" } f'''16 e'''16 d'''16] cis'''16[ d'''16 f'''16 a'''16] | % m.95
    a'''8.[(_\markup { \italic "dol:" } c'''16] c'''2\turn e'''8.[ d'''16]) | % m.96
    \ottava #0 c''16[\f e''16 d''16 c''16] b''16[ a''16 g''16 fis''16] a''16[ g''16 e''16 c''16] b'16[ f''16 d''16 b'16] | % m.97
    c''16[ e''16 d''16 c''16] b'16[ a'16 g'16 fis'16] a'16[ g'16 e'16 c'16] b16[ f'16 d'16 b16] | % m.98
    c'8[ d'16 e'16] f'16[ g'16 a'16 b'16] c''8[ d''16 e''16] f''16[ g''16 a''16 b''16] | % m.99
  }
  \alternative {
    {
      c'''4 <e'' g'' c'''>4 <e'' g'' c'''>4 r4 | % m.100
    }
    {
      c'''8[ b''16 a''16] g''16[ f''16 e''16 d''16] c''8[ b'16 a'16] g'16[ f'16 e'16 d'16] | % m.101
    }
  }
  c'2\ff g4. c'8 | % m.102
  e'4 c'8.[ e'16] g'4 g'8.[\p g'16] | % m.103
  g'4(_\markup { \italic "dol:" } e''2\> d''16[ c''16 b'16 a'16\!]) | % m.104
  g'16[ a'16 g'16 f'16] g'16[ a'16 b'16 c''16] d''8[ d''8 d''8 d''8] | % m.105
  d''4( c'''4.\> b''16[ a''16\!] g''16[ f''16 e''16 d''16]) | % m.106
  d''8[( c''8) c''8 c''8] c''4\turn e''8.[ d''16] | % m.107
  c''16[\ff c'''16 b''16 a''16] g''16[ f''16 e''16 d''16] c''16[ c''16 b'16 a'16] g'16[ f'16 e'16 d'16] | % m.108
  c'16[ c''16 b'16 a'16] g'16[ f'16 e'16 d'16] \clef bass c'16[ c'16 b16 a16] g16[ f16 e16 d16] | % m.109
  c4 r8 \tuplet 3/2 { g,16[( a,16 b,16)] } c8-.[ g,8-. c8-. g,8-.] | % m.110
  c4 <e g c'>8.[ <e g c'>16] <e g c'>4 r4 \bar "|." | % m.111
}

lower = {
  \clef bass
  \key c \major
  \time 4/4

  \repeat volta 2 {
    c2 g,4. c8 | % m.1
    e4 c8.[ e16] g4 r4 | % m.2
    r4 <c' e' g'>8.[ <c' e' g'>16] <c' e' g'>4 <c' e' g'>4 | % m.3
    << { <c' e'>4.( <b d'>8) } \\ { g2~ } >> <g b d'>8[ <g b d'>8 <g b d'>8 <g b d'>8] | % m.4
    <a c'>2 <f d'>2 | % m.5
    << { e'4( <ees' fis'>4 <d' g'>4) } \\ { g2~ g4 } >> r4 | % m.6
    g,2 g4. fis8 | % m.7
    g8.[ dis16] e8.[ cis16] d4 r4 | % m.8
    r4 <a c' f'>8.[ <a c' f'>16] <a c' f'>4 <a c' f'>4 | % m.9
    <c' e'>4.( <g d'>8) <g c'>8[ <g c'>8 <g c'>8 <g c'>8] | % m.10
    f2 g4 <g f'>4 | % m.11
    <g f'>2( <c' e'>4) r4 \clef treble | % m.12
    c'8[ d'16 e'16] f'16[ g'16 a'16 b'16] c''8[ e'8-. f'8-. fis'8-.] | % m.13
    g'16[ fis'16 g'16 fis'16] g'8 r8 r2 \clef bass | % m.14
    c8[ d16 e16] f16[ g16 a16 b16] c'8[ e8-. f8-. fis8-.] | % m.15
    g16[ fis16 g16 fis16] g8 r8 r2 | % m.16
    c,8[ d,16 e,16] f,16[ g,16 a,16 b,16] c8[ e8-. f8-. d8-.] | % m.17
    fis16[\p g16 a16 g16] fis8 r8 fis16[ g16 a16 g16] fis8 r8 | % m.18
    <g bes>16[ d'16 <g bes>16 d'16] <g bes>16[ d'16 <g bes>16 d'16] <g bes>16[ d'16 <g bes>16 d'16] <g bes>16[ d'16 <g bes>16 d'16] | % m.19
    <g bes>16[ e'16 <g bes>16 e'16] <g bes>16[ e'16 <g bes>16 e'16] <g bes>16[ e'16 <g bes>16 e'16] <g bes>16[ e'16 <g bes>16 e'16] | % m.20
    fis8[ a8 d'8 fis8] g8[ a8 bes8 c'8] | % m.21
    d'8 r8 r8 fis,8 g,8[ a,8 bes,8 c8] | % m.22
    d8 r8 r4 d8[ e16 fis16] g16[ a16 b16 cis'16] | % m.23
    d'8 r8 r4 r2 \clef treble | % m.24
    <c'' d''>8[ <c'' d''>8 <c'' d''>8 <c'' d''>8] <c'' d''>8[ <c'' d''>8 <c'' d''>8 <c'' d''>8] | % m.25
    <b' d''>8[ <b' d''>8 <b' d''>8 <b' d''>8] <b' d''>8[ <b' d''>8 <b' d''>8 <b' d''>8] | % m.26
    <b' d''>8[ <b' d''>8 <b' d''>8 <b' d''>8] <b' d''>8[ <b' d''>8 <b' d''>8 <b' d''>8] | % m.27
    <a' c'' d''>8[ <a' c'' d''>8 <a' c'' d''>8 <a' c'' d''>8] <a' c'' d''>8[ <a' c'' d''>8 <a' c'' d''>8 <a' c'' d''>8] | % m.28
    <a' c'' d''>8[ <a' c'' d''>8 <a' c'' d''>8 <a' c'' d''>8] <g' b' d''>8[ <g' b' d''>8 <g' b' d''>8 <g' b' d''>8] | % m.29
    <fis' a' d''>8[ <fis' a' d''>8 <fis' a' d''>8 <fis' a' d''>8] <fis' a' d''>8[ <fis' a' d''>8 <fis' a' d''>8 <fis' a' d''>8] | % m.30
    <fis' a' d''>8[ <fis' a' d''>8 <fis' a' d''>8 <fis' a' d''>8] <fis' a' d''>8[ <fis' a' d''>8 <fis' c'' d''>8 <fis' c'' d''>8] | % m.31
    <g' b' d''>8[ <g' b' d''>8 <g' b' d''>8 <g' b' d''>8] <g' b' d''>8[ <g' b' d''>8 <g' b' d''>8 <g' b' d''>8] | % m.32
    <g' b' d''>2~ <g' b' d''>4 r4 \clef bass | % m.33
    r8 <g b d'>8[ <g b d'>8 <g b d'>8] <a c' d'>4~ <a c' d'>8 r8 \clef treble | % m.34
    <fis' c'' d''>2~ <fis' c'' d''>4 r4 \clef bass | % m.35
    r8 <fis c' d'>8[ <fis c' d'>8 <fis c' d'>8] <g b d'>4~ <g b d'>8 r8 | % m.36
    <b, d>2~ <b, d>8[ <b, d>8 <b, d>8 <b, d>8] | % m.37
    <c e>2~ <c e>4 r4 | % m.38
    r8 d8[ <g b>8 d8] <g b>8[ d8 <fis c'>8 d8] | % m.39
    <d fis c'>2(\> <g b>8[\! <g b>8-. <a c'>8-. <ais cis'>8-.] | % m.40
    <b d'>2)~ <b d'>8[ <b d'>8 <b d'>8 <b d'>8] \clef treble | % m.41
    <c' e'>2~ <c' e'>4 r4 | % m.42
    d'16[ b'16 g'16 b'16] d'16[ b'16 g'16 b'16] d'16[ b'16 g'16 b'16] d'16[ c''16 fis'16 c''16] | % m.43
    <g' b'>4 r4 r4 \clef bass <d a c'>4( | % m.44
    <g b>4) r4 r4 <d, a, c>4( | % m.45
    <g, b,>4) r4 g8[ a16 b16] c'16[ d'16 e'16 fis'16] | % m.46
    g'4 <g g'>4 <g g'>4 r4 | % m.47
  }

  \repeat volta 2 {
    \clef bass
    g,2 g,4. g,8 | % m.48
    aes,4( f,4 d,4 c,4 | % m.49
    b,,4) r8 \tuplet 3/2 { g,,16[( a,,16 b,,16)] } c,4 r8 c,32[ d,32 ees,32 f,32] | % m.50
    g,8 \tuplet 3/2 { g,16[ a,16 b,16] } c16[ d16 e16 fis16] g8 \tuplet 3/2 { g16[ a16 b16] } \clef treble c'16[ d'16 e'16 fis'16] | % m.51
    g'2 g'4. g'8 | % m.52
    aes'4( f'4 d'4 c'4 | % m.53
    b4) <b g'>8.[ <b g'>16] <c' g'>4 <fis' a'>8.[ <fis' a'>16] | % m.54
    <g' b'>4 \clef bass g8.[ g16] g4 r4 | % m.55
    <ees, bes,>2 <ees, bes,>4. <ees, bes,>8 | % m.56
    <bes,, bes,>4 r4 r2 | % m.57
    ees4 bes,8.[ ees16] g4 ees8.[ g16] | % m.58
    bes4 <g d'>4. f'8-.[ ees'8-. d'8-.] | % m.59
    c'4-. <c, g,>2 <c, g,>8.[ <c, g,>16] | % m.60
    <g,, g,>4 r4 r2 | % m.61
    c4 g,8.[ c16] ees4 c8.[ ees16] | % m.62
    g4 r4 r2 | % m.63
    r4 <g c' ees'>8.[ <g c' ees'>16] <g c' ees'>4 <g c' ees'>4 | % m.64
    << { <d' f'>4.( <c' ees'>8 <b d'>4) } \\ { g2~ g4 } >> r4 | % m.65
    r4 <g b f'>8.[ <g b f'>16] <g b f'>4 <g b f'>4 | % m.66
    <c' ees'>2~ <c' ees'>4 r4 \clef treble | % m.67
    r4 <c' e' bes'>8.[ <c' e' bes'>16] <c' e' bes'>4 <c' e' bes'>4 | % m.68
    <f' aes'>4 r4 r2 \clef bass | % m.69
    <g d' f'>8.[ <g d' f'>16] <g d' f'>4 <g c' ees'>8.[ <g c' ees'>16] <g c' ees'>4 | % m.70
    <g b d'>8.[ <g b d'>16] <g b d'>4 <g c' ees'>8.[ <g c' ees'>16] <g c' ees'>4 | % m.71
    <g d' f'>8.[ <g d' f'>16] <g d' f'>4 <g c' ees'>8.[ <g c' ees'>16] <g c' ees'>4 | % m.72
    <g b d'>8.[ <g b d'>16] <g b d'>4 <g b d'>8.[ <g b d'>16] <g b d'>4 | % m.73
    <g b d'>8.[ <g b d'>16] <g b d'>4 r2 | % m.74
    R1 \clef treble | % m.75
    r8 g'8[_\markup { \italic "dim:" } g'8 g'8] g'8[ g'8 g'8 g'8] | % m.76
    g'8[ <fis' g'>8 g'8 <fis' g'>8] <fis' g'>8[ <fis' g'>8 <fis' g'>8 <fis' g'>8] | % m.77
    <f' g'>8[ <f' g'>8 <f' g'>8 <f' g'>8] <f' g'>8[ <f' g'>8 <f' g'>8 <f' g'>8] | % m.78
    <e' g'>8[ <e' g'>8 <e' g'>8 <e' g'>8] <e' g'>8[ <e' g'>8 <e' g'>8 <e' g'>8] | % m.79
    <e' g'>8[ <e' g'>8 <e' g'>8 <e' g'>8] <e' g'>8[ <e' g'>8 <e' g'>8 <e' g'>8] | % m.80
    <d' f' g'>8[ <d' f' g'>8 <d' f' g'>8 <d' f' g'>8] <d' f' g'>8[ <d' f' g'>8 <d' f' g'>8 <d' f' g'>8] | % m.81
    <d' f' g'>8[ <d' f' g'>8 <d' f' g'>8 <d' f' g'>8] <c' e' g'>8[ <c' e' g'>8 <c' e' g'>8 <c' e' g'>8] | % m.82
    <b d' g'>8[ <b d' g'>8 <b d' g'>8 <b d' g'>8] <b d' g'>8[ <b d' g'>8 <b d' g'>8 <b d' g'>8] | % m.83
    <b d' g'>8[ <b d' g'>8 <b d' g'>8 <b d' g'>8] <b d' g'>8[ <b d' g'>8 <b f' g'>8 <b f' g'>8] | % m.84
    <c' e' g'>8[ <c' e' g'>8 <c' e' g'>8 <c' e' g'>8] <c' e' g'>8[ <c' e' g'>8 <c' e' g'>8 <c' e' g'>8] | % m.85
    <c' e' g'>2~ <c' e' g'>4 r4 \clef bass | % m.86
    r8 <c e g>8[ <c e g>8 <c e g>8] <d f g>4~ <d f g>8 r8 \clef treble | % m.87
    <b f' g'>2~ <b f' g'>4 r4 \clef bass | % m.88
    r8 <b, f g>8[ <b, f g>8 <b, f g>8] <c e g>4~ <c e g>8 r8 | % m.89
    <e g>2~ <e g>8[ <e g>8 <e g>8 <e g>8] | % m.90
    <f a>2~ <f a>4 r4 | % m.91
    r8 g8[ <c' e'>8 g8] <c' e'>8[ g8 <b f'>8 g8] | % m.92
    <g b f'>2(\> <c' e'>8[\!\< <c' e'>8-. <d' f'>8-. <dis' fis'>8-.\!] \clef treble | % m.93
    <e' g'>2)~ <e' g'>8[ <e' g'>8 <e' g'>8 <e' g'>8] | % m.94
    <f' a'>2~ <f' a'>4 r4 | % m.95
    g'16[ e''16 c''16 e''16] g'16[ e''16 c''16 e''16] g'16[ e''16 c''16 e''16] g'16[ f''16 b'16 f''16] | % m.96
    <c'' e''>4 r4 r4 \clef bass <g d' f'>4( | % m.97
    <c' e'>4) r4 r4 <g, d f>4( | % m.98
    <c e>4) r4 \clef treble c'8[ d'16 e'16] f'16[ g'16 a'16 b'16] | % m.99
  }
  \alternative {
    {
      c''4 <c' c''>4 <c' c''>4 r4 | % m.100
    }
    {
      c''8[ b'16 a'16] g'16[ f'16 e'16 d'16] \clef bass c'8[ b16 a16] g16[ f16 e16 d16] | % m.101
    }
  }
  c2 g,4. c8 | % m.102
  e4 c8.[ e16] g4 r4 | % m.103
  r4 <c' e' g'>8.[ <c' e' g'>16] <c' e' g'>4 <c' e' g'>4 | % m.104
  << { <c' e'>4.( <b d'>8) } \\ { g2~ } >> <g b d'>8[ <g b d'>8 <g b d'>8 <g b d'>8] | % m.105
  <a c'>2 <f d'>2 | % m.106
  <g e'>4 <a ees' fis'>4 <g e' g'>4 <g b f'>4 | % m.107
  <c' e'>4 r4 r16 c'16[ b16 a16] g16[ f16 e16 d16] | % m.108
  c4 r4 r16 c16[ b,16 a,16] g,16[ f,16 e,16 d,16] | % m.109
  c,4 r8 \tuplet 3/2 { g,,16[( a,,16 b,,16)] } c,8-.[ g,,8-. c,8-. g,,8-.] | % m.110
  c,4 <c, c>8.[ <c, c>16] <c, c>4 r4 \bar "|." | % m.111
}

\score {
  \new PianoStaff <<
    \new Staff = "upper" \upper
    \new Staff = "lower" \lower
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "upper" \upper
      \new Staff = "lower" \lower
    >>
  }
  \midi {
    \tempo 4 = 112
  }
}
