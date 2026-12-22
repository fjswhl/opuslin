\version "2.26.0"

\header {
  title = "Fantasia (Caprice) in A minor, Op. 16 No. 1"
  subtitle = "Trois Fantaisies ou Caprices"
  composer = "Felix Mendelssohn (1809–1847)"
  tagline = ##f
}

upper = {
  \clef treble
  \key a \minor
  \time 4/4
  \tempo "Andante con moto" 4 = 72

  % === Part I: Andante con moto (mm. 1-20) ===
  <c' e'>4\p( <a c'>8. <b d'>16 <c' e'>4 <c' a'>4\< | % m.1
  <e' b'>4\> <d' a'>8.\! <c' g'>16 <c' g'>4 e'4) | % m.2
  <c' g'>4 <c' g'>8.( <e' c''>16 <g' b'>4) <g' b'>4 | % m.3
  << { c''8( b'-. a'-. b'-.) b'2 } \\ { <e' a'>2( <e' gis'>4) r4 } >> | % m.4

  <e' a' c'' e''>4\mf\arpeggio( <b' d''>8. <a' c''>16 <f' a' b'>4) <f' a' b'>4 | % m.5
  << { <b' d''>4( <a' c''>8. <gis' b'>16) <e' gis' b'>8( <a' c''>8) <a' c''>4 } \\ { e'2 s2 } >> | % m.6
  <e' a'>4\cresc a'8. a'16 <a' d''>8( c''!8 b'8-. a'8-.) | % m.7
  <a' d''>8(\> c''8 b'8-. a'8-.)\! <e' g' c'' e''>2\pp\arpeggio | % m.8

  <a' c''>4( <g' b'>8 <f' a'>8-.) <f' a'>4( <e' g'>4) | % m.9
  <a' c''>8-.( <a' c''>8-. <g' b'>8-. <f' a'>8-.) <f' a'>8( <e' g'>8) <e' g'>4 | % m.10
  << { a8-.\cresc( b8-. c'8-. cis'8-.) d'8( e'8 <f' a'>8->\f <e' g'>8) } \\ { a4 a4 a4 a4 } >> | % m.11
  <a c'! e'>8( <c' a'>8 <e' c''>8 <d' b'>8) <d' b'>4( <c' a'>4) | % m.12

  <a' cis'' e'' a''>8\f( g''!8) <d'' f''>8-. <cis'' e''>8-. <e'' g''>8(\dim <d'' f''>8 <c''! e''>8 <b' d''>8) | % m.13
  <a' c''>4\p( \acciaccatura c''8 b'8 r16 a'16) e''8 r8 <d' gis'>8\pp r8 | % m.14
  s4 s8 dis'16\pp( fis'16 a'16 c''16 dis''16 fis''16 a''16 c'''16 b''16 a''16) | % m.15
  <gis'' e'''>8( d'''!8 b''8) gis''8-. e''8-. e''8(\> \acciaccatura g''!8 f''!8 e''8)\! | % m.16

  << { a''2 s2 } \\ { s4 s8 dis'16( fis'16 a'16 c''16 dis''16 fis''16 a''16 c'''16 b''16 a''16) } >> | % m.17
  << { <gis'' e'''>8( d'''!8 b''8) gis''8-. e''8-. e''8-.( e''8-. e''8-.) } \\ { s2 r8 <b' d''!>8-.( <a' c''>8-. <e' gis' b'>8-.) } >> | % m.18
  << { <e'' a''>8 r8 e''8 r8 c''8 r8 <e' a'>8 r8 } \\ { <c' e' a'>8 r8 s4\p s2 } >> | % m.19
  <e' a'>8\dim r8 r4 r2 \bar "||" | % m.20

  % === Part II: Allegro vivace (mm. 21-116) ===
  \key a \major
  \time 6/8
  \tempo "Allegro vivace" 4. = 108

  r8 a'8-.(\mf <a' b'>8-.) <a' cis''>4. | % m.21

  \repeat volta 2 {
    r8 <a' cis''>8-.(\< <a' d''>8-. <a' e''>8-. <a' fis''>8-. <a' gis''>8-.)\! | % m.22
    <a' d'' fis'' a''>4.\f( <d'' fis''>4) <cis'' e''>8(\> | % m.23
    <b' d'' e''>4)\! <d'' fis''>8( <cis'' e''>4) <b' d''>8( | % m.24
    <a' cis''>4.) <e' e''>4\p( <a' cis''>8) | % m.25
    <e' cis''>4( b'8 a'4 gis'8) | % m.26

    a'4( a'8) <b' fis''>4(\sf e''8) | % m.27
    <b' d'' e''>4.( <gis' b' e''>4\> d''8)\! | % m.28
    << { cis''4. e''4( cis''8) } \\ { r8 e'8 e'8 r8\p <e' a'>8 <e' a'>8 } >> | % m.29
    << { cis''4( b'8 a'4 gis'8) } \\ { r8 <e' gis'>8 <e' gis'>8 r8 e'8 e'8 } >> | % m.30
    a'4(\cresc a'8) <c''! dis'' fis''>4(\sf e''8) | % m.31

    <b' e''>4( d''8) <b' dis'' b''>4(\sf a''8) | % m.32
    <e'' a''>4( gis''8) <c''! dis'' fis''>4(\sf e''8) | % m.33
    <b' e''>4( d''8) cis'''!8(\sf b''8 fis''8) | % m.34
    a''8\p( b'8 <d'' f''!>8) a''8( b'8 <d'' f''>8) | % m.35
    a''8(\cresc b'8 <dis'' fis''>8) a''8( b'8 <dis'' fis''>8) | % m.36

    b''8( e''8 gis''8 cis'''8 b''8 a''8) | % m.37
    <e'' ais'' e'''>8\ff <e'' ais'' e'''>8 <e'' ais'' e'''>8 <e'' ais'' e'''>8 <e'' ais'' e'''>8 <e'' ais'' e'''>8 | % m.38
    <e'' gis''! e'''>8( b''8 gis''8 e''8 b'8 gis'8 | % m.39
    e'8\dim gis'8 b'8) e''8-. gis''8-. b''8-. | % m.40
    e'''8-.\p r8 gis''8-. b''8-. r8 e''8-. | % m.41

    gis''8-. r8 <b e'>8-.\pp <dis' a'>8-. r8 <dis' fis'>8-. | % m.42
    <b e'>8-. r8 e'16( gis'16 b'4) e''16( gis''16 | % m.43
    b''2.~ | % m.44
    b''8) r8 e'16( gis'16 b'4) e''16( gis''16 | % m.45
    b''2.) | % m.46

    r4 e''16\pp( b''16 e'''4.) | % m.47
    r4^\markup { \italic "poco riten." } e''16( g''!16 cis'''4.) | % m.48
    r4 cis''16( fis''16 ais''4.) | % m.49
    \appoggiatura { fis''16 gis''!16 } a''!8^\markup { \italic "a tempo." }\p( fis''8) dis''8-. b'8-. a'8-. fis'8-. | % m.50
    e'8-.\p <e' gis'>8-. <e' a'>8-. <e' b'>4.-> | % m.51
    r8 <e' b'>8-.(\< <e' cis''>8-. <e' d''!>4.\!)\> | % m.52
    r8 <gis' b'>8-.\cresc <a' cis''>8-. <b' d''>8-. <b' d''>8-. <cis'' e''>8-. | % m.53
    <cis'' e''>4.\sf(\> <b' d''>4)\! <a' cis''>8 | % m.54
  }

  r8 <a' cis''>8-.\cresc <b' d''>8-. <cis'' e''>8-. <d'' fis''>8-. <e'' g''!>8-. | % m.55
  <f''! a''>4.\ff( <e'' g''!>4) <d'' f''>8 | % m.56
  <d'' fis''>4.\p~ <d'' fis''>8( <cis'' e''>8 <b' d''>8) | % m.57
  <a' cis''>4(\> <gis'! b'>8)\! <a' cis''>4(\> <gis' b'>8)\! | % m.58
  <d'' fis''>4.~(\> <d'' fis''>8 <cis'' e''>8 <b' d''>8)\! | % m.59

  <a' cis''>8(\> <gis'! b'>8)\! <gis' b'>8-. <a' cis''>8(\> <gis' b'>8)\! <gis' b'>8-. | % m.60
  <b' fis''>8\p <fis' b'>8-. <fis' cis''>8-. <fis' d''>4.-> | % m.61
  <fis' d''>8-.\cresc <fis' d''>8-. <fis' e''>8-. <fis' fis''>4.-> | % m.62
  <a' dis''>8-.(\< <a' dis''>8-. <a' e''>8-. <a' fis''>8-. <a' fis''>8-. <a' gis''>8-.)\! | % m.63
  <a' a''>4.\sf( gis''4) fis''8 | % m.64

  r8 a'8-.^\markup { \italic "sempre cresc. al ff" } <a' b'>8-. <a' cis''>4.-> | % m.65
  r8 <a' cis''>8-. <a' d''>8-. <a' e''>8-. <a' fis''>8-. <a' gis''>8-. | % m.66
  <a' d'' fis'' a''>4.\ff( <d'' fis''>4) <cis'' e''>8( | % m.67
  <d'' e''>4)\> <d'' fis''>8( <cis'' e''>4) <b' d''>8(\! | % m.68
  <a' cis''>4) r8 e''4->\p( cis''8) | % m.69

  e''4->^\markup { \italic "espressivo." }( cis''8 b'4 ais'8) | % m.70
  cis''4\cresc( b'8) f''!4->( d''8) | % m.71
  f''!4\f( d''8 cis''4 b'8) | % m.72
  d''4\p^\markup { \italic "con fuoco." }( cis''8) a''4 a''8 | % m.73
  a''4( b'8) a''4 a''8 | % m.74
  a''4\cresc( b'8) a''4 a''8 | % m.75

  a''4( b'8) a''4 a''8 | % m.76
  a''4( b'8) a''8-.\p gis''8-. fis''8-. | % m.77
  \acciaccatura fis''8 e''8-. dis''8-. e''8-. gis''8-. fis''8-. d''!8-. | % m.78
  \acciaccatura d''8 cis''8-. b'8-. cis''8-. e''8-. d''8-. gis'8-. | % m.79
  a'4.(\cresc cis''4.~ | % m.80

  cis''4.) <a'' a'''>8-.\f <gis'' gis'''>8-. <fis'' fis'''>8-. | % m.81
  <e'' e'''>8-.^\markup { \italic "con fuoco" } <dis'' dis'''>8-. <e'' e'''>8-. <gis'' gis'''>8-. <fis'' fis'''>8-. <d''! d'''!>8-. | % m.82
  <cis'' cis'''>8-. <b' b''>8-. <cis'' cis'''>8-. <e'' e'''>8-. <d'' d'''>8-. <gis' gis''>8-. | % m.83
  <a' a''>4.\f( <b' b''>4. | % m.84
  <cis'' cis'''>2.\sf) | % m.85

  <d'' d'''>4.(\cresc <dis'' dis'''>4. | % m.86
  <e'' e'''>2.\sf) | % m.87
  <e'' e'''>4.(\dim <eis'' eis'''>4. | % m.88
  <fis'' fis'''>2.\p | % m.89
  fis'''8)( cis'''8 ais''8 fis''8 ais''8 cis'''8) | % m.90

  fis'''8\pp( dis'''8 b''8 fis''8 b''8 dis'''8) | % m.91
  <fis'' fis'''>4.~\ff <fis'' fis'''>8 <e'' e'''>8-. <fis'' fis'''>8-. | % m.92
  <gis'' gis'''>4.~ <gis'' gis'''>8 <e'' e'''>8-. <cis'' cis'''>8-. | % m.93
  <e'' e'''>4.~ <e'' e'''>8 <d'' d'''>8-. <b' b''>8-. | % m.94
  <a' a''>4.->( <ais' ais''>4.-> | % m.95

  <b' b''>4.-> <fis'' fis'''>4.-> | % m.96
  <a' a''>2.\ff | % m.97
  <gis' gis''>2.) | % m.98
  e'''8-.\p d'''8-. cis'''8-. b''8-. a''8-. gis''8-. | % m.99
  g''!8-. fis''8-. e''8-. d''8-. cis''8-. e''8-. | % m.100

  a''8-.\dim gis''8-. fis''8-. e''8-. d''8-. cis''8-. | % m.101
  c''!8-. b'8-. a'8-. gis'8-. a'8-. fis'8-. | % m.102
  fis''8-. e''8-. d''8-. cis''8-. b'8-. a'8-. | % m.103
  gis'8-.\prall fis'8-. e'8-. d'8-.\prall cis'8-. b8-. | % m.104
  a8-. r8 cis'16(\pp e'16 a'8) r8 cis''16( e''16 | % m.105

  << { \voiceOne a''2.)~ } \new Voice { \voiceTwo r4 r8 <d'' fis''>8-. <cis'' e''>8-. <d'' fis''>8-. } >> | % m.106
  << { \voiceOne a''4. s8 } \new Voice { \voiceTwo <cis'' e''>8 r8 a'16( cis''16 e''8) } >> \oneVoice r8 a''16( cis'''16 | % m.107
  e'''2.)~ | % m.108
  e'''8\< e''8 e'''8\> e''8 e'''8 e''8\! | % m.109
  e'''2.~\p | % m.110
  e'''8\< e''8 e'''8\> e''8 e'''8 e''8\! | % m.111

  e'''2.~ | % m.112
  e'''8_\markup { \italic "dimin." } e''8 e'''8 e''8 e'''8 e''8 | % m.113
  e'''8 e''8 e'''8 e''8 e'''8 e''8 | % m.114
  e'''8^\markup { \italic "poco ritard." } e''8 e'''8 e''8 e'''8 e''8 | % m.115
  e'''8 e''8 e'''8 e''8 e'''8 e''8 \bar "||" | % m.116

  % === Part III: Tempo dell' Andante (mm. 117-140) ===
  \key a \minor
  \time 4/4
  \tempo "Tempo dell' Andante" 4 = 72

  \tuplet 3/2 { e'''8( e''8 e'''8) } \tuplet 3/2 { e''8( e'''8 e''8) } e'''2~ | % m.117
  \tuplet 3/2 { e'''8( e''8 e'''8) } \tuplet 3/2 { e''8( e'''8 e''8) } e'''2~ | % m.118
  \tuplet 3/2 { e'''8\pp( e''8 e'''8) } e''4~ \tuplet 3/2 { e''8( e'''8 e''8) } e'''4 | % m.119
  e''8( d''8) c''8-. d''8-. e''2 | % m.120

  <e' a' c'' e''>4\mf\arpeggio( <b' d''>8. <a' c''>16 <f' a' b'>4) <f' a' b'>4 | % m.121
  << { <b' d''>4( <a' c''>8. <gis' b'>16) <e' gis' b'>8( <a' c''>8) <a' c''>4 } \\ { e'2 s2 } >> | % m.122
  <e' a'>4 a'8. a'16 <a' d''>8( c''!8 b'8 a'8-.) | % m.123
  <a' d''>8(\cresc c''8 b'8 a'8-.) \tuplet 3/2 { <g' e''>8-.( <g' c''>8-. <g' d''!>8-.) } <g' e''>4 | % m.124

  \tuplet 3/2 { r8 <c'' e''>8-.(\< <c'' f''>8-. } \tuplet 3/2 { <c'' g''>8-. <c'' a''>8-. <c'' b''>8-.)\! } <c'' f'' a'' c'''>4\sf( \tuplet 3/2 { <g'' b''>4) <f'' a''>8 } | % m.125
  \tuplet 3/2 { <d'' f'' g''>4\dim <f'' a''>8( } \tuplet 3/2 { <e'' g''>4) <d'' f''>8( } <c'' e''>4) r4 | % m.126
  <a' c''>4\p( <g' b'>8 <f' a'>8-.) <f' a'>4( <e' g'>4) | % m.127
  <a' c''>8( <a' c''>8-. <g' b'>8-. <f' a'>8-.) <f' a'>4( <e' g'>4) | % m.128

  << { a8-.\cresc( b8-. c'8-. cis'8-.) d'8( e'8 <f' a'>8\f <e' g'>8) } \\ { a4 a4 a4 a4 } >> | % m.129
  <a c'! e'>8( <c' a'>8 <e' c''!>8 <d' b'>8) <d' b'>4( <c' a'>4) | % m.130
  <a' cis'' e'' a''>8\f( g''!8) <d'' f''>8 <cis'' e''>8 <e'' g''>8(\> <d'' f''>8 <c''! e''>8 <b' d''>8)\! | % m.131
  <a' c''>4\pp( \acciaccatura c''8 b'8. a'16) e''8 r8 <d' gis'>8 r8 | % m.132

  s4 s8 dis'16\pp( fis'16 a'16 c''16 dis''16 fis''16 a''16 c'''16 b''16 a''16) | % m.133
  <gis'' e'''>8( d'''!8 b''8) gis''8-. e''8-. e''8(\> \acciaccatura g''!8 f''8 e''8)\! | % m.134
  << { a''2 s2 } \\ { s4 s8 dis'16( fis'16 a'16 c''16 dis''16 fis''16 a''16 c'''16 b''16 a''16) } >> | % m.135

  <gis'' e'''>8( d'''!8 b''8) gis''8-. e''8-. e''8-.( e''8-. e''8-.) | % m.136
  e''8\dim( a''8) r8 g''!8 r8 f''8 r8 <bes' cis'' e''>8\p | % m.137
  r8 <a' d''>8 r8 <e' g' a'>8 r8 <d' f'>8\< <f' a'>8\> <d' f'>8\! | % m.138
  cis'16( e'16 a'16 cis''16 e''16 a''16 cis'''16 e'''16 a'''4) <e' cis'' e''>4(\pp | % m.139
  <e' a' cis''>1) \bar "|." | % m.140
}

lower = {
  \clef bass
  \key a \minor
  \time 4/4

  % === Part I: Andante con moto (mm. 1-20) ===
  <a, a>4 r4 r2 | % m.1
  R1 | % m.2
  R1 | % m.3
  R1 | % m.4

  <a, e a c'>2\arpeggio\sustainOn <d f a b>2\sustainOff | % m.5
  << { <gis b>4( d'4) d'4( c'4) } \\ { e2 a2 } >> | % m.6
  << { c'4 cis'4 d'2~ } \\ { a4 g!4 <f a>2 } >> | % m.7
  << { d'4( dis'4) <c g c'>2\arpeggio } \\ { <f a>2 s4\sustainOn s4\sustainOff } >> | % m.8

  << { e4( a4 c'2) } \\ { c1 } >> | % m.9
  << { e4( a4 c'2) } \\ { c1 } >> | % m.10
  << { a,4 a,4 <a, d>4 d4 } \\ { f,2. d,4 } >> | % m.11
  << { e4( <e gis>4) gis4( a4) } \\ { e,4 s4 f2 } >> | % m.12

  <a, a>2 e4( e'4~ | % m.13
  e'4) \grace s8 r4 r4 <e b>8 r8 | % m.14
  << { a,16( c16 dis16 fis16 a16 c'16) s8 s2 } \\ { << a,,1 { s2.\sustainOn s4\sustainOff } >> } >> | % m.15
  <e, e>4\sustainOn r4 <gis d'!>4 \grace s8 r4\sustainOff | % m.16

  << { a,16( c16 dis16 fis16 a16 c'16) s8 s2 } \\ { << a,,1 { s2.\sustainOn s4\sustainOff } >> } >> | % m.17
  <e, e>4\sustainOn r4 r2\sustainOff | % m.18
  r4 r4 r4 <e e'>8 r8 | % m.19
  <a c'>8 r8 e8 r8 c8 r8 <e, e gis b>8 r8 \bar "||" | % m.20

  % === Part II: Allegro vivace (mm. 21-116) ===
  \key a \major
  \time 6/8

  a,8 <a cis'!>8-. <a d'>8-. <a e'>4. | % m.21

  \repeat volta 2 {
    r8 <a cis' e'>8 <a cis' e'>8 <a cis' e'>8 <a cis' e'>8 <a cis' e'>8 | % m.22
    <fis a d' fis'>4. r4 r8 | % m.23
    <gis b d' e'>4. r4 <gis e'>8 | % m.24
    a8 <cis' e'>8 <cis' e'>8 cis8 <e a>8 <e a>8 | % m.25
    d8 <e gis b>8 <e gis b>8 d8 <e gis b>8 <e gis b>8 | % m.26

    cis8 <e a>8 <e a>8 a8 <d' fis'>8 <d' fis'>8 | % m.27
    gis8 <b d' e'>8 <b d' e'>8 e8 <gis b>8 <gis b>8 | % m.28
    a8 cis'8 cis'8 cis8 <e a>8 <e a>8 | % m.29
    d8 <e gis b>8 <e gis b>8 d8 <e gis b>8 <e gis b>8 | % m.30
    cis8 <e a>8 <e a>8 a8 <c'! dis'>8 <c' dis'>8 | % m.31

    gis8 <b e'>8 <b e'>8 fis8 <a b dis'>8 <a b dis'>8 | % m.32
    e8 <a cis' e'>8 <a cis' e'>8 a8 <c'! dis'>8 <c' dis'>8 | % m.33
    gis8 <b e'>8 <b e'>8 fis8 <a b dis'>8 <a b dis'>8 | % m.34
    d4 r8 <d f! a b>4 r8 | % m.35
    <c! dis fis a>4 r8 <c dis fis a>4 r8 | % m.36

    <b, e b>4 r8 <b, e b>4 r8 | % m.37
    <g,! cis e g!>8\sustainOn <g, cis e g>8 <g, cis e g>8 <g, cis e g>8 <g, cis e g>8 <g, cis e g>8\sustainOff | % m.38
    <gis, e gis b>8\sustainOn r8 r8 r4 r8 | % m.39
    R2. | % m.40
    r4 r8 r4 r8\sustainOff | % m.41

    r4 <b, gis>8-. <b, fis>8-. r8 <b, a>8-. | % m.42
    <e gis>8-. r8 r8 r4 r8 | % m.43
    r4 r8 \clef treble <dis' fis' a' b'>8 <dis' fis' a' b'>8 <dis' fis' a' b'>8 | % m.44
    <e' gis' b'>8 r8 r8 r4 r8 | % m.45
    r4 r8 <dis' fis' a' b'>8 <dis' fis' a' b'>8 <dis' fis' a' b'>8 | % m.46

    <e' gis' b'>8 r8 r8 r4 r8 | % m.47
    <ais cis' e' g'!>8\sustainOn r8 r8 r4 r8 | % m.48
    <ais cis' e' fis'>8 r8 r8 r4 r8\sustainOff \clef bass | % m.49
    \grace { s16 s16 } <b, fis a!>4 r8 r4 r8 | % m.50
    e,8 <e b>8-. <e fis b>8-. <e gis b>4. | % m.51
    r8 <e gis b>8-. <e a cis'>8-. <e b d'!>4. | % m.52
    r8 <e b d'>8-. <e a cis'>8-. <e gis b>8-. <e gis b>8-. <d e gis>8-. | % m.53
    <e a cis' e'>4. r4 r8 | % m.54
  }

  <g! a cis' e'>8-. <g a cis' e'>8-. <g a cis' e'>8-. <g a cis' e'>8-. <g a cis' e'>8-. <g a cis' e'>8-. | % m.55
  <d f! a>2. | % m.56
  d8 <fis a>8 <fis a>8 d8 <fis a>8 <fis a>8 | % m.57
  e8 <g! cis'>8 <g cis'>8 e8 <g cis'>8 <g cis'>8 | % m.58
  d8 <fis a>8 <fis a>8 d8 <fis a>8 <fis a>8 | % m.59

  e8 <g! cis'>8 <g cis'>8 e8 <g cis'>8 <g cis'>8 | % m.60
  <d fis b>8 <d fis b>8 <d fis b>8 <d fis b>4. | % m.61
  <d fis a b>8 <d fis a b>8 <d fis a b>8 <d fis a b>4. | % m.62
  <dis fis a b>8 <dis fis a b>8 <dis fis a b>8 <dis fis a b>8 <dis fis a b>8 <dis fis a b>8 | % m.63
  <dis fis a b>2. | % m.64

  cis8 <cis e a>8 <cis fis b>8 <cis e a cis'>4. | % m.65
  r8 <cis e a>8 <cis e a>8 <cis e a>8 <cis e a>8 <cis e a>8 | % m.66
  <d fis a d'>2. | % m.67
  <e gis d' e'>2. | % m.68
  a,8 <a cis'>8 <a cis'>8 g!8 <a cis' e'>8 <a cis' e'>8 | % m.69

  fis8 <ais cis' e'>8 <ais cis' e'>8 fis,8 <cis' e'>8 <cis' e'>8 | % m.70
  b,8 <b d'>8 <b d'>8 bes8 <d' f'!>8 <d' f'>8 | % m.71
  a8 <b d' f'!>8 <b d' f'>8 g!8 <a cis' e'>8 <a cis' e'>8 | % m.72
  fis8 <a d'>8 <a d'>8 fis8 <a d'>8 <a d'>8 | % m.73
  << { r8 <fis a b>8 <fis a b>8 <fis a b>8 <fis a b>8 <fis a b>8 } \\ { d2. } >> | % m.74
  << { r8 <a d'>8 <a d'>8 <a d'>8 <a d'>8 <a d'>8 } \\ { e2. } >> | % m.75

  << { r8 <fis a b>8 <fis a b>8 <fis a b>8 <fis a b>8 <fis a b>8 } \\ { dis2. } >> | % m.76
  << { r8 <a dis'>8 <a dis'>8 <fis a dis'>8 <fis a dis'>8 <fis a dis'>8 } \\ { e2. } >> | % m.77
  \grace s8 <gis b d'! e'>8 <gis b d' e'>8 <gis b d' e'>8 <e gis b d'>8 <e gis b d'>8 <e gis b d'>8 | % m.78
  \grace s8 <a cis'>8 <a cis'>8 <a cis'>8 <d fis a b>8 <d fis a b>8 <d fis a b>8 | % m.79
  e8 <a cis'>8 <a cis'>8 e8 <a e'>8 <a e'>8 | % m.80

  a8 <cis' e'>8 <cis' e'>8 <fis a c'! dis'>8 <fis a c' dis'>8 <fis a c' dis'>8 | % m.81
  <gis b d'! e'>8 <gis b d' e'>8 <gis b d' e'>8 <gis b d' e'>8 <gis b d' e'>8 <gis b d' e'>8 | % m.82
  <a cis' e'>8 <a cis' e'>8 <a cis' e'>8 <d fis a b>8 <d fis a b>8 <d fis a b>8 | % m.83
  <e a cis'>8 <e a cis'>8 <e a cis'>8 <e gis d'>8 <e gis d'>8 <e gis d'>8 | % m.84
  << { gis8( b8 cis'8) gis8( b8 cis'8) } \\ { eis2. } >> | % m.85

  <fis a d'>8 <fis a d'>8 <fis a d'>8 <fis a c'!>8 <fis a c'>8 <fis a c'>8 | % m.86
  << { b8( d'!8 e'8) b8( d'8 e'8) } \\ { gis2. } >> | % m.87
  <ais cis'>8 <ais cis'>8 <ais cis'>8 <g! b>8 <g b>8 <g b>8 | % m.88
  fis,8(\sustainOn cis8 fis8 ais8 fis8 cis8) | % m.89
  fis,8( cis8 fis8 ais8 fis8 cis8)\sustainOff | % m.90

  b,8( dis8 fis8 b8 fis8 dis8) | % m.91
  <e, e>8 <e gis b d'!>8 <e gis b d'>8 <e gis b d'>8 <e gis b d'>8 <e gis b d'>8 | % m.92
  <e gis b>8 <e gis b>8 <e gis b>8 <e a cis' e'>8 <e a cis' e'>8 <e a cis' e'>8 | % m.93
  <e gis b d'>8 <e gis b d'>8 <e gis b d'>8 <e gis b d'>8 <e gis b d'>8 <e gis b d'>8 | % m.94
  <fis a cis'>8 <fis a cis'>8 <fis a cis'>8 <cis e g! ais>8 <cis e g ais>8 <cis e g ais>8 | % m.95

  <d fis a! b>8 <d fis a b>8 <d fis a b>8 <dis fis a bis>8 <dis fis a bis>8 <dis fis a bis>8 | % m.96
  <e a cis' e'>8 <e a cis' e'>8 <e a cis' e'>8 <e a cis' e'>8 <e a cis' e'>8 <e a cis' e'>8 | % m.97
  <e gis b! d'!>8 <e gis b d'>8 <e gis b d'>8 <e gis b d'>8 <e gis b d'>8 <e gis b d'>8 | % m.98
  <a cis'>4 r8 r4 r8 | % m.99
  << { a,4.( g!4.) } \\ { a,2. } >> | % m.100

  << { fis2. } \\ { a,2. } >> | % m.101
  << { dis4.( a4.) } \\ { a,2.~ } >> | % m.102
  << { a2. } \\ { <a, d!>4. r4 r8 } >> | % m.103
  <gis, d e>4 r8 r4 r8 | % m.104
  <a, cis e>4 r8 r4 r8 | % m.105

  r4 r8 \clef treble <d' a'>8-. <a a'>8-. <d' a'>8-. | % m.106
  <a a'>4 r8 r4 r8 | % m.107
  r4 r8 <b' d''>8-. <a' cis''>8-. <gis' bis'>8-. | % m.108
  <a' cis''>4 r8 r4 r8 | % m.109
  <b' d''>4.( <a' cis''>4 <gis' bis'>8 | % m.110
  <a' cis''>4) r8 r4 r8 | % m.111

  <b' d''>4.( <a' cis''>4 <gis' bis'>8) | % m.112
  <gis' bis'>4.( <a' cis''>4.) | % m.113
  R2. | % m.114
  <e' cis''>4.( <cis' a'>4.) | % m.115
  <e' cis''>4.( <cis' a'>4.) \bar "||" | % m.116

  % === Part III: Tempo dell' Andante (mm. 117-140) ===
  \key a \minor
  \time 4/4

  <c'! e'>4( <a c'>8. <b d'>16 <c' e'>4 <c' a'>4\< | % m.117
  <e' b'>4\> <d' a'>8.\! <c' g'>16 <c' g'>4 e'4) | % m.118
  <c' g'>4 <c' g'>8.( <e' c''>16 <g' b'>4) <g' b'>4 | % m.119
  <e' a'>2( <e' gis'>4) r4 \clef bass | % m.120

  <a, e a c'>2\arpeggio\sustainOn <d f a b>2\sustainOff | % m.121
  << { <gis b>4( d'4) d'4( c'4) } \\ { e2 a2 } >> | % m.122
  << { c'4 cis'4 d'2~ } \\ { a4 g!4 <f a>2 } >> | % m.123
  << { d'4( dis'4) s2 } \\ { <f a>2 \tuplet 3/2 { <c, c>8(\sustainOn <g c' e'>8 <g c' e'>8) } <g c' e'>4\sustainOff } >> | % m.124

  \tuplet 3/2 { r8 <c' e' g'>8 <c' e' g'>8 } \tuplet 3/2 { <c' e' g'>8 <c' e' g'>8 <c' e' g'>8 } <a c' f' a'>2 | % m.125
  <b d' f' g'>2 << { c4( d4) } \\ { c2 } >> | % m.126
  << { e4( a4 c'2) } \\ { c1 } >> | % m.127
  << { e4( a4 c'2) } \\ { c1 } >> | % m.128

  << { a,4 a,4 <a, d>4 d4 } \\ { f,2. d,4 } >> | % m.129
  << { e4( <e gis>4) gis4( a4) } \\ { e,4 s4 f2 } >> | % m.130
  <a, a>2 <e a>4 e'4~ | % m.131
  e'4 \grace s8 r4 r4 <e b>8 r8 | % m.132

  << { a,16( c16 dis16 fis16 a16 c'16) s8 s2 } \\ { << a,,1 { s2.\sustainOn s4\sustainOff } >> } >> | % m.133
  <e, e>4\sustainOn r4 <gis d'!>4 \grace s8 r4\sustainOff | % m.134
  << { a,16( c16 dis16 fis16 a16 c'16) s8 s2 } \\ { << a,,1 { s2.\sustainOn s4\sustainOff } >> } >> | % m.135

  <e, e>4\sustainOn r4 r8\sustainOff \clef treble <b' d''!>8-.( <a' c''>8-. <e' gis' b'>8-.) | % m.136
  <a a'>8 r8 <a cis' a'>8 r8 <a d' a'>8 r8 <a g'!>8 r8 | % m.137
  <a f'>8 r8 \clef bass <cis a>8 r8 <d a>2( | % m.138
  <a, a>4)\sustainOn r4 r4 <a, a>4( | % m.139
  <a,, a,>1)\sustainOff \bar "|." | % m.140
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
    \tempo 4 = 72
  }
}
