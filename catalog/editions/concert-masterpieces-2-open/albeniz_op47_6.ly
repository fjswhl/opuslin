\version "2.26.0"

\header {
  title = "Suite española, Op. 47 — No. 6. Aragón (Fantasía)"
  composer = "Isaac Albéniz (1860-1909)"
  tagline = ##f
}

toR = \change Staff = "right"
toL = \change Staff = "left"

global = {
  \time 3/8
}

rhOne = {
  \clef treble
  \key f \major
  \tempo "Allegro" 4. = 64

  % Page 30 (p32), System 1 (m. 1-5)
  \voiceOne
  f''8-^(\p \tuplet 3/2 { e''16 f''16 e''16 } d''16 e''16 | % m.1
  f''16 d''16 e''8-.) c''8-. | % m.2
  f''8-^( \tuplet 3/2 { e''16 f''16 e''16 } d''16 e''16 | % m.3
  f''16 d''16 e''8-.) c''8-. | % m.4
  d''16(_\markup { \italic "poco" \dynamic rf } e''16) c''8 d''16( e''16 | % m.5

  % Page 30 (p32), System 2 (m. 6-11)
  f''8->) d''16( e''16 c''8) | % m.6
  d''16(_\markup { \italic "poco cresc." } e''16) c''8 d''16( e''16 | % m.7
  g''16 f''16 d''16 e''16 c''8) | % m.8
  \bar "||"
  \key a \major
  a''8-^(\pp \tuplet 3/2 { gis''16 a''16 gis''16 } fis''16 gis''16 | % m.9
  a''16 fis''16 gis''8-.) e''8-. | % m.10
  a''8( \tuplet 3/2 { gis''16 a''16 gis''16 } fis''16 gis''16 | % m.11

  % Page 30 (p32), System 3 (m. 12-18)
  a''16 fis''16 gis''8-.) e''8-. | % m.12
  fis''16( gis''16) e''8 fis''16( gis''16 | % m.13
  a''8-^) fis''16( gis''16 e''8) | % m.14
  fis''16(_\markup { \italic "cresc." } gis''16) e''8 fis''16( gis''16 | % m.15
  b''16 a''16 fis''16 gis''16 e''8) | % m.16
  \bar "||"
  \key c \major
  c'''8-^(^\markup { \italic "Con brio." }\ff \tuplet 3/2 { b''16 c'''16 b''16 } a''16 b''16 | % m.17
  c'''16 a''16 b''8-.) g''8-. | % m.18

  % Page 30 (p32), System 4 (m. 19-24)
  c'''8( \tuplet 3/2 { b''16 c'''16 b''16 } a''16 b''16 | % m.19
  c'''16 a''16 b''8-.) g''8-. | % m.20
  \oneVoice
  <c' e'>16(\mf <d' f'>16 <e' g'>8) <e' g'>16( <d' f'>16 | % m.21
  <c' e'>16\< <d' f'>16 <e' g'>16 <f' aes'>16 <g' bes'>16 <aes' c''>16\! | % m.22
  <g' bes'>16 <bes' des''>16 <aes' c''>16 <f' aes'>16 <g' bes'>16 <e' g'>16 | % m.23
  <c' f'>16\> <des' g'>16 <bes e'>16 <c' f'>16 <aes des'>16 <bes ees'>16)\! | % m.24

  % Page 31 (p33), System 1 (m. 25-30)
  \voiceOne
  c'''8(\ff_\markup { \italic "con brio" } \tuplet 3/2 { b''16 c'''16 b''16 } a''16 b''16 | % m.25
  c'''16 a''16 b''8-.) g''8-. | % m.26
  c'''8( \tuplet 3/2 { b''16 c'''16 b''16 } a''16 b''16 | % m.27
  c'''16 a''16 b''8-.) g''8-. | % m.28
  \oneVoice
  <c'' e''>16(\< <d'' f''>16 <e'' g''>8)\!\> <e'' g''>16( <d'' f''>16\! | % m.29
  <c'' e''>16\pp\< <d'' f''>16 <e'' g''>16 <f'' aes''>16 <g'' bes''>16 <aes'' c'''>16\! | % m.30

  % Page 31 (p33), System 2 (m. 31-36)
  <g'' bes''>16\p <bes'' des'''>16 <aes'' c'''>16 <f'' aes''>16 <g'' bes''>16 <e'' g''>16 | % m.31
  <c'' f''>16\> <des'' g''>16 <bes' e''>16 <c'' f''>16 <aes' des''>16 <bes' ees''>16)\! | % m.32
  \voiceOne
  c''8( \tuplet 3/2 { b'16 c''16 b'16 } a'16 b'16 | % m.33
  c''16 a'16 b'8-.) g'8-. | % m.34
  c''8(_\markup { \italic "più" \dynamic f } \tuplet 3/2 { b'16 c''16 b'16 } a'16 b'16 | % m.35
  c''16 a'16 b'8-.) g'8-. | % m.36

  % Page 31 (p33), System 3 (m. 37-42)
  c''8-._\markup { \italic "cresc." } \tuplet 3/2 { d''16-^( e''16 d''16 } c''8) | % m.37
  \tuplet 3/2 { d'''16-^( e'''16 d'''16 } c'''8) \ottava #1 \tuplet 3/2 { d''''16-^( e''''16 d''''16 } | % m.38
  c''''8) \ottava #0 \tuplet 3/2 { d'''16-^( e'''16 d'''16 } c'''8) | % m.39
  \tuplet 3/2 { d''16-^( e''16 d''16 } c''8) <bes'' c'''>8 | % m.40
  \bar "||"
  \key f \major
  f''8-^(\ff \tuplet 3/2 { e''16 f''16 e''16 } d''16 e''16 | % m.41
  f''16 d''16 e''8-.) c''8-. | % m.42

  % Page 31 (p33), System 4 (m. 43-48)
  f''8-^( \tuplet 3/2 { e''16 f''16 e''16 } d''16 e''16 | % m.43
  f''16 d''16 e''8-.) c''8-. | % m.44
  d''16(_\markup { \italic "ben marcato" } e''16) c''8 d''16( e''16 | % m.45
  f''8-^) d''16( e''16 c''8) | % m.46
  d''16(\< e''16) c''8 d''16( e''16 | % m.47
  g''16 f''16 d''16 e''16 c''8)\! | % m.48

  % Page 31 (p33), System 5 (m. 49-54)
  \bar "||"
  \key aes \major
  aes''8(_\markup { \italic "sempre più" \dynamic ff } \tuplet 3/2 { g''16 aes''16 g''16 } f''16 g''16 | % m.49
  aes''16 f''16 g''8-.) ees''8-. | % m.50
  aes''8( \tuplet 3/2 { g''16 aes''16 g''16 } f''16 g''16 | % m.51
  aes''16 f''16 g''8-.) ees''8-. | % m.52
  f''16(_\markup { \italic "marcato" } g''16) ees''8 f''16( g''16 | % m.53
  aes''8-^) f''16( g''16 ees''8) | % m.54

  % Page 32 (p34), System 1 (m. 55-60)
  f''16( g''16) ees''8 f''16( g''16 | % m.55
  bes''16 aes''16 f''16 g''16 ees''8) | % m.56
  \oneVoice
  r8 <bes des' f'>16(\f g16) r8 | % m.57
  <bes' des'' f''>16( g'16) r8 <bes'' des''' f'''>16( g''16) | % m.58
  r8 <f'' bes''>16-.\ff <f'' bes''>16-. <bes'' f'''>8-. | % m.59
  <f'' bes''>8-. <bes'' f'''>8-. <f'' bes''>8-. | % m.60

  % Page 32 (p34), System 2 (m. 61-67)
  r8 <bes des' f'>16( g16) r8 | % m.61
  <bes' des'' f''>16( g'16) r8 <bes'' des''' f'''>16( g''16) | % m.62
  r8 <f'' bes''>16-. <f'' bes''>16-. <bes'' f'''>8-. | % m.63
  <f'' bes''>8-. <bes'' f'''>8-. <f'' bes''>8-. | % m.64
  \voiceOne
  e'''8( \tuplet 3/2 { d'''16 e'''16 d'''16 } c'''16 d'''16 | % m.65
  e'''16 c'''16 d'''16 c'''16 d'''16 f'''16 | % m.66
  e'''8 \tuplet 3/2 { d'''16 e'''16 d'''16 } c'''16 d'''16 | % m.67

  % Page 32 (p34), System 3 (m. 68-72)
  e'''16 c'''16 d'''16 c'''16 d'''16 f'''16) | % m.68
  e''8( \tuplet 3/2 { d''16 e''16 d''16 } c''16-. d''16-.) | % m.69
  \oneVoice
  e''16-.\< f''16-. g''16-. aes''16-. bes''16-. c'''16-.\! | % m.70
  \tuplet 9/6 { bes''16( c'''16 bes''16 aes''16 bes''16 aes''16 g''16 aes''16 g''16 } | % m.71
  \tuplet 9/6 { f''16 g''16 f''16 ees''16 f''16 ees''16 des''16 ees''16 c''16)\fermata } | % m.72

  % Page 32 (p34), System 4 (m. 73-78)
  r8^\markup { \bold "Tempo I." } <bes' des'' f''>16( g'16) r8 | % m.73
  <bes'' des''' f'''>16( g''16) r8 <bes' des'' f''>16( g'16) | % m.74
  r8 <f'' bes''>16-. <f'' bes''>16-. <bes'' f'''>8-. | % m.75
  <f'' bes''>8-. <bes'' f'''>8-. <f'' bes''>8-. | % m.76
  r8_\markup { \italic "dim." } <bes' des'' f''>16( g'16) r8 | % m.77
  <bes'' des''' f'''>16( g''16) r8 <bes' des'' f''>16( g'16) | % m.78

  % Page 32 (p34), System 5 (m. 79-85)
  r8 <f' bes'>16-. <f' bes'>16-. <bes' f''>8-. | % m.79
  <f' bes'>8-. <bes' f''>8-. <f' bes'>8-. | % m.80
  r8_\markup { \italic "dim. sempre" } <bes' des'' f''>16( g'16) r8 | % m.81
  <bes' des'' f''>16(_\markup { \italic "dim. e rit." } g'16) r8 <bes' des'' f''>16( g'16) | % m.82
  R4._\markup { \italic "molto" } | % m.83
  R4. | % m.84
  \bar "||"
  \key f \major
  R4.\fermata | % m.85
  \bar "||"

  % Page 33 (p35), System 1 (m. 86-90) - COPLA.
  <a' c''>8(^\markup { \bold "COPLA." }_\markup { \italic "ben cantato" } <a' c''>16 <a' c''>16 <d'' f''>8~ | % m.86
  <d'' f''>4~ <d'' f''>16 <c'' e''>16 | % m.87
  \voiceOne
  \tuplet 3/2 { d''16 e''16 d''16) } s4 | % m.88
  \oneVoice
  s4. | % m.89
  <f'' a''>8( <e'' g''>16 <d'' f''>16 <d'' f''>8~ | % m.90

  % Page 33 (p35), System 2 (m. 91-95)
  <d'' f''>8 <c'' ees''>16 <d'' fis''>16 <a' c''>16 <bes' d''>16 | % m.91
  \voiceOne
  \tuplet 3/2 { c''16 d''16 c''16) } s4 | % m.92
  \oneVoice
  s4. | % m.93
  <a' c''>8( <a' c''>16 <a' c''>16 <d'' f''>8-^~ | % m.94
  <d'' f''>4~_\markup { \italic "rit. molto" } <d'' f''>16 <c'' e''>16 | % m.95

  % Page 33 (p35), System 3 (m. 96-100)
  \voiceOne
  \tuplet 3/2 { d''16 e''16 d''16) } s4 | % m.96
  \oneVoice
  s4. | % m.97
  \acciaccatura { <a' c''>8 } <a'' c'''>8( <g'' bes''>16 <f'' a''>16 <f'' a''>8 | % m.98
  <e'' g''>16 <d'' f''>16 <f'' a''>16)\fermata r16 <e'' g''>16( <c'' e''>16 | % m.99
  \voiceOne
  d''8 \tuplet 3/2 { c''16 d''16 c''16 } bes'8) | % m.100

  % Page 33 (p35), System 4 (m. 101-106)
  \oneVoice
  s4. | % m.101
  <a' c''>8( <a' c''>16 <a' c''>16 <d'' f''>8~ | % m.102
  <d'' f''>4~ <d'' f''>16 <c'' e''>16 | % m.103
  \voiceOne
  \tuplet 3/2 { d''16 e''16 d''16) } s4 | % m.104
  \oneVoice
  s4. | % m.105
  <f'' a''>8( <e'' g''>16 <d'' f''>16 <d'' f''>8~ | % m.106

  % Page 33 (p35), System 5 (m. 107-112)
  <d'' f''>8 <c'' ees''>16 <d'' fis''>16 <a' c''>16 <bes' d''>16 | % m.107
  \voiceOne
  \tuplet 3/2 { c''16 d''16 c''16) } s4 | % m.108
  \oneVoice
  s4. | % m.109
  <g'' bes''>8-.( <e'' g''>16 <c'' e''>16 <g' bes'>8~ | % m.110
  <g' bes'>4 <a' c''>8 | % m.111
  \voiceOne
  \tuplet 3/2 { bes'16 c''16 bes'16) } <f' a'>4 | % m.112

  % Page 34 (p36), System 1 (m. 113-118)
  r8_\markup { \italic "sotto voce" } \tuplet 3/2 { f'16 g'16 f'16 } e'16 d'16 | % m.113
  f'8 e'16 d'16 c'16 e'16 | % m.114
  d'16 e'16 \tuplet 3/2 { f'16 g'16 f'16 } e'16 d'16 | % m.115
  f'8 e'16 d'16 c'16 e'16 | % m.116
  d'16 e'16 \tuplet 3/2 { f'16 g'16 f'16 } e'16 d'16 | % m.117
  f'16-^ e'16 d'16-^_\markup { \italic "cresc." } e'16 c'16-^ e'16 | % m.118

  % Page 34 (p36), System 2 (m. 119-123)
  \oneVoice
  d'16 e'16 \tuplet 3/2 { f'16 g'16 f'16 } e'16 d'16 | % m.119
  \voiceOne
  f'16 e'16 d'16 f'16 e'8 | % m.120
  r8_\markup { \italic "ben marcato" } \tuplet 3/2 { bes''16( c'''16 bes''16 } \tuplet 3/2 { a''16 bes''16 a''16 } | % m.121
  aes''8)\f f'''16-^ <f'' aes''>16-. b'''8-. | % m.122
  r8 \tuplet 3/2 { aes''16( bes''16 aes''16 } \tuplet 3/2 { g''16 aes''16 g''16 } | % m.123

  % Page 34 (p36), System 3 (m. 124-128)
  fis''8)\f ees'''16-^ <ees'' fis''>16-. a'''8-. | % m.124
  r8 \tuplet 3/2 { fis''16\ff gis''16 fis''16 } \tuplet 3/2 { eis''16_\markup { \italic "dim." } fis''16 eis''16 } | % m.125
  \tuplet 3/2 { e''16 fis''16 e''16 } \tuplet 3/2 { ees''16 fis''16 ees''16 } \tuplet 3/2 { d''16 ees''16 d''16 } | % m.126
  \tuplet 3/2 { des''16 ees''16 des''16 } \tuplet 3/2 { bes'16 c''!16 bes'16 } bes''8( | % m.127
  a''8\> f''16\prall e''16 c''8)\! | % m.128

  % Page 34 (p36), System 4 (m. 129-133)
  r8^\markup { \italic "legato" }_\markup { \italic "sotto voce" } \tuplet 3/2 { f'16 g'16 f'16 } e'16 d'16 | % m.129
  f'8 e'16 d'16 c'16 e'16 | % m.130
  d'16 e'16 \tuplet 3/2 { f'16 g'16 f'16 } e'16 d'16 | % m.131
  f'8 e'16 d'16 c'16 e'16 | % m.132
  d'16 e'16 \tuplet 3/2 { f'16 g'16 f'16 } e'16 d'16 | % m.133

  % Page 34 (p36), System 5 (m. 134-138)
  f'16_\markup { \italic "cresc." } e'16 d'16 e'16 c'16 e'16 | % m.134
  d'16 e'16 \tuplet 3/2 { f'16 g'16 f'16 } e'16_\markup { \italic "cresc." } d'16 | % m.135
  f'16 e'16 d'16 f'16 e'8 | % m.136
  r8 \tuplet 3/2 { a''16(\ff bes''16 a''16 } \tuplet 3/2 { g''16 a''16 g''16 } | % m.137
  \oneVoice
  f''8) <d''' e'''>16( g''16) g'''8 | % m.138

  % Page 35 (p37), System 1 (m. 139-143)
  r8 \tuplet 3/2 { <e'' g''>16(\ff a''16 g''16 } \tuplet 3/2 { f''16 g''16 f''16 } | % m.139
  cis''8) <a'' e'''>16( g''16) <cis''' a'''>8 | % m.140
  \voiceOne
  r8 \tuplet 3/2 { f''16 g''16 f''16 } \tuplet 3/2 { e''16\sf f''16 e''16 } | % m.141
  \tuplet 3/2 { cis''16_\markup { \italic "dim." } d''16 cis''16 } \tuplet 3/2 { bes'16 c''!16 bes'16 } \tuplet 3/2 { a'16 bes'16 a'16 } | % m.142
  \tuplet 3/2 { g'16 a'16 g'16 } \tuplet 3/2 { f'16 g'16 f'16 } \tuplet 3/2 { e'16 f'16 e'16 } | % m.143

  % Page 35 (p37), System 2 (m. 144-149)
  \oneVoice
  r8 <d'' f'' a''>16-^(\f a'16) r8 | % m.144
  \voiceOne
  r8 \tuplet 3/2 { a''16(\p_\markup { \italic "dolce" } bes''16 a''16 } g''16 fis''16 | % m.145
  g''8 f''!16 e''!16 d''16 e''16 | % m.146
  d''16 e''16 \tuplet 3/2 { f''16 g''16 f''16 } e''16 d''16 | % m.147
  f''8 d''16 e''16 cis''8) | % m.148
  r8 \tuplet 3/2 { a''16( bes''16 a''16 } g''16 fis''16 | % m.149

  % Page 35 (p37), System 3 (m. 150-155)
  g''8 f''!16 e''!16 d''16 e''16 | % m.150
  d''16 e''16 \tuplet 3/2 { f''16 g''16 f''16 } e''16 d''16 | % m.151
  f''8 d''16 e''16 cis''8) | % m.152
  r8 \tuplet 3/2 { a''16(\p bes''16 a''16 } g''16 fis''16 | % m.153
  a''8) ees'''16( ees''16) a'''8-. | % m.154
  r8 \tuplet 3/2 { a''16(_\markup { \italic "cresc." } bes''16 a''16 } g''16 fis''16 | % m.155

  % Page 35 (p37), System 4 (m. 156-160)
  a''8) ees'''16( ees''16) a'''8-. | % m.156
  r8 \tuplet 3/2 { a''16( bes''16 a''16 } g''16 fis''16 | % m.157
  a''8-.)_\markup { \italic "cresc." } \tuplet 3/2 { a''16( bes''16 a''16 } g''16 fis''16 | % m.158
  a''8-.)\f\< \tuplet 3/2 { a''16( b''!16 a''16 } gis''16 a''16 | % m.159
  <a'' dis'''>8-.)\! \ottava #1 \tuplet 3/2 { a'''16( b'''!16 a'''16 } gis'''16 a'''16) | % m.160

  % Page 35 (p37), System 5 (m. 161-166)
  \bar "||"
  \key a \major
  \oneVoice
  <a''' cis'''' e''''>8\arpeggio_\markup { \italic "subito" \dynamic pp \italic "la mano destra" } \ottava #0 <a'' cis''' e'''>8\arpeggio <a'' cis''' e'''>8\arpeggio | % m.161
  <a'' cis''' e'''>8\arpeggio <a'' cis''' e'''>8\arpeggio <a'' cis''' e'''>8\arpeggio | % m.162
  <e'' gis'' d''' e'''>8\arpeggio <e'' gis'' d''' e'''>8\arpeggio <e'' gis'' d''' e'''>8\arpeggio | % m.163
  <e'' gis'' d''' e'''>8\arpeggio <e'' gis'' d''' e'''>8\arpeggio <e'' gis'' d''' e'''>8\arpeggio | % m.164
  <b'' d''' e'''>8\arpeggio <b'' d''' e'''>8\arpeggio <b'' d''' e'''>8\arpeggio | % m.165
  <b'' d''' e'''>8\arpeggio <b'' d''' e'''>8\arpeggio <b'' d''' e'''>8\arpeggio | % m.166

  % Page 36 (p38), System 1 (m. 167-172)
  <a'' cis''' e'''>8\arpeggio <a'' cis''' e'''>8\arpeggio <a'' cis''' e'''>8\arpeggio | % m.167
  <a'' cis''' e'''>8\arpeggio <a'' cis''' e'''>8\arpeggio <a'' cis''' e'''>8\arpeggio | % m.168
  <b'' d''' e'''>8\arpeggio <b'' d''' e'''>8\arpeggio <b'' d''' e'''>8\arpeggio | % m.169
  <b'' d''' e'''>8\arpeggio <b'' d''' e'''>8\arpeggio <b'' d''' e'''>8\arpeggio | % m.170
  <b'' d''' e'''>8\arpeggio_\markup { \italic "cantato" } <b'' d''' e'''>8\arpeggio <b'' d''' e'''>8\arpeggio | % m.171
  <b'' d''' e'''>8\arpeggio <b'' d''' e'''>8\arpeggio <b'' d''' e'''>8\arpeggio | % m.172

  % Page 36 (p38), System 2 (m. 173-178)
  <a'' cis''' e'''>8\arpeggio <a'' cis''' e'''>8\arpeggio <a'' cis''' e'''>8\arpeggio | % m.173
  <a'' cis''' e'''>8\arpeggio <a'' cis''' e'''>8\arpeggio <a'' cis''' e'''>8\arpeggio | % m.174
  <a'' cis''' e'''>8\arpeggio_\markup { \italic "cresc." } <a'' cis''' e'''>8\arpeggio <a'' cis''' e'''>8\arpeggio | % m.175
  <a'' cis''' e'''>8\arpeggio <a'' cis''' e'''>8\arpeggio <a'' cis''' e'''>8\arpeggio | % m.176
  <e'' gis'' d''' e'''>8\arpeggio <e'' gis'' d''' e'''>8\arpeggio <e'' gis'' d''' e'''>8\arpeggio | % m.177
  <e'' gis'' d''' e'''>8\arpeggio <e'' gis'' d''' e'''>8\arpeggio <e'' gis'' d''' e'''>8\arpeggio | % m.178

  % Page 36 (p38), System 3 (m. 179-184)
  <e'' gis'' d''' e'''>8\arpeggio <e'' gis'' d''' e'''>8\arpeggio <e'' gis'' d''' e'''>8\arpeggio | % m.179
  <e'' gis'' d''' e'''>8\arpeggio <e'' gis'' d''' e'''>8\arpeggio <e'' gis'' d''' e'''>8\arpeggio | % m.180
  <a'' cis''' e'''>8\arpeggio <a'' cis''' e'''>8\arpeggio <a'' cis''' e'''>8\arpeggio | % m.181
  <a'' cis''' e'''>8\arpeggio <a'' cis''' e'''>8\arpeggio <a'' cis''' e'''>8\arpeggio | % m.182
  <a'' c'''! e'''>8\arpeggio\pp_\markup { \italic "molto rit." } <a'' c''' e'''>8\arpeggio <a'' c''' e'''>8\arpeggio | % m.183
  <a'' c'''! e'''>8\arpeggio <a'' c''' e'''>8\arpeggio <a'' c''' e'''>8\arpeggio | % m.184

  % Page 36 (p38), System 4 (m. 185-190)
  \voiceOne
  r8^\markup { \italic "subito tempo" }\f \tuplet 3/2 { d''16-^( e''16 d''16 } cis''8-.) | % m.185
  \tuplet 3/2 { d'''16-^( e'''16 d'''16 } cis'''8-.) \ottava #1 \tuplet 3/2 { d''''16-^( e''''16 d''''16 } | % m.186
  cis''''8) \ottava #0 \tuplet 3/2 { d'''16-^( e'''16 d'''16 } cis'''8-.) | % m.187
  \tuplet 3/2 { d''16-^( e''16 d''16 } c''!8) \ottava #1 <bes''' c''''!>8 \ottava #0 | % m.188
  \bar "||"
  \key f \major
  f''8(^\markup { \italic "Con brio." }\ff \tuplet 3/2 { e''16 f''16 e''16 } d''16 e''16 | % m.189
  f''16 d''16 e''8-.) c''8-. | % m.190

  % Page 36 (p38), System 5 (m. 191-196)
  f''8-^( \tuplet 3/2 { e''16 f''16 e''16 } d''16 e''16 | % m.191
  f''16 d''16 e''8-.) c''8-. | % m.192
  d''16( e''16) c''8 d''16( e''16 | % m.193
  f''8) d''16( e''16 c''8) | % m.194
  d''16( e''16) c''8 d''16( e''16 | % m.195
  g''16 f''16 d''16 e''16 c''8) | % m.196

  % Page 37 (p39), System 1 (m. 197-202)
  \oneVoice
  r8_\markup { \italic "sempre" \dynamic pp } <bes d' f'>16( g16) r8 | % m.197
  <bes' d'' f''>16( g'16) r8 <bes'' d''' f'''>16( g''16) | % m.198
  r8 <f'' bes''>16-. <f'' bes''>16-. <bes'' f'''>8-. | % m.199
  <f'' bes''>8-. <bes'' f'''>8-. <f'' bes''>8-. | % m.200
  r8 <bes d' f'>16( g16) r8 | % m.201
  <bes' d'' f''>16( g'16) r8 <bes'' d''' f'''>16( g''16) | % m.202

  % Page 37 (p39), System 2 (m. 203-207)
  r8 <g'' bes'' d'''>16-. <g'' bes'' d'''>16-. <g'' bes'' g'''>8-. | % m.203
  <g'' bes'' d'''>16-. <g'' bes'' d'''>16-. <g'' bes'' g'''>8-. <g'' bes'' c'''>8-. | % m.204
  \voiceOne
  f''8-^(\ff \tuplet 3/2 { e''16 f''16 e''16 } d''16 e''16 | % m.205
  f''16 d''16 e''8-.) c''8-. | % m.206
  f''8-^( \tuplet 3/2 { e''16 f''16 e''16 } d''16 e''16 | % m.207

  % Page 37 (p39), System 3 (m. 208-212)
  f''16 d''16 e''8-.) c''8-. | % m.208
  d''16( e''16) c''8 d''16( e''16 | % m.209
  f''8) d''16( e''16 c''8) | % m.210
  d''16( e''16) c''8 d''16( e''16 | % m.211
  g''16 f''16 d''16 e''16 c''8) | % m.212

  % Page 37 (p39), System 4 (m. 213-218)
  \oneVoice
  r8_\markup { \italic "sempre" \dynamic ff } <bes d' f'>16( g16) r8 | % m.213
  <bes' d'' f''>16( g'16) r8 <bes'' d''' f'''>16( g''16) | % m.214
  r8 <f'' bes''>16-. <f'' bes''>16-. <bes'' f'''>8-. | % m.215
  <f'' bes''>8-. <bes'' f'''>8-. <f'' bes''>8-. | % m.216
  r8 <bes d' f'>16( g16) r8 | % m.217
  <bes' d'' f''>16( g'16) r8 <bes'' d''' f'''>16( g''16) | % m.218

  % Page 37 (p39), System 5 (m. 219-223)
  r8 <g'' bes'' d'''>16-. <g'' bes'' d'''>16-. <g'' bes'' g'''>8-. | % m.219
  <g'' bes'' d'''>16-. <g'' bes'' d'''>16-. <g'' bes'' g'''>8-. <g'' bes'' c'''>8-. | % m.220
  <c'' f'' a''>8_\markup { \italic "subito" \dynamic pp } g''16\prall( f''16 c''16 f''16 | % m.221
  a''16 g''16 f''16 c''16 a'16_\markup { \italic "cresc." } c''16) | % m.222
  <c'' f'' a''>8 g''16\prall( f''16 c''16 f''16 | % m.223

  % Page 38 (p40), System 1 (m. 224-228)
  a''16 g''16 f''16 c''16 a'16 c''16) | % m.224
  <c'' f'' a''>8 g''16\prall( f''16 c''16 f''16) | % m.225
  <d'' f'' a''>8 g''16\prall( f''16 a'16 g'16) | % m.226
  \voiceOne
  c''16( a'16) f''16(_\markup { \italic "cresc." } c''16) c'''16( a''16) | % m.227
  d'''16(\ff c'''16) \ottava #1 d''''16( c''''16) \ottava #0 d'''16( c'''16) | % m.228

  % Page 38 (p40), System 2 (m. 229-233)
  \oneVoice
  <c'' f'' a''>8\pp g''16\prall( f''16 c''16 f''16 | % m.229
  a''16 g''16 f''16 c''16 a'16 c''16) | % m.230
  <c'' f'' a''>8_\markup { \italic "cresc." } g''16\prall( f''16 c''16 f''16 | % m.231
  a''16 g''16 f''16 c''16 a'16 c''16) | % m.232
  <c'' f'' a''>8 g''16\prall(_\markup { \italic "cresc." } f''16 c''16 f''16) | % m.233

  % Page 38 (p40), System 3 (m. 234-239)
  <d'' f'' a''>8 g''16\prall( f''16 a'16 g'16) | % m.234
  \voiceOne
  c''16( a'16) f''16( c''16) c'''16( a''16) | % m.235
  d'''16(\ff c'''16) \ottava #1 d''''16( c''''16) \ottava #0 d'''16( c'''16) | % m.236
  \oneVoice
  r8 <aes des' f'>16(\fff f16) r8 | % m.237
  <aes' des'' f''>16( f'16) r8 <aes'' des''' f'''>16( f''16) | % m.238
  r8_\markup { \italic "con brio" } <des''' f'''>16-. <des''' f'''>16-. <f''' aes'''>8-. | % m.239

  % Page 38 (p40), System 4 (m. 240-245)
  <des''' f'''>8-. <f''' aes'''>8-. <des''' f'''>8-. | % m.240
  r8 <aes des' f'>16( f16) r8 | % m.241
  <aes' des'' f''>16( f'16) r8 <aes'' des''' f'''>16( f''16) | % m.242
  r8 <des''' f'''>16-. <des''' f'''>16-. <f''' a'''!>8-. | % m.243
  <des''' f'''>8-. <f''' a'''!>8-. <des''' f'''>8-. | % m.244
  \ottava #1 <f''' b'''! d''''>8-._\markup { \italic "sempre" \dynamic ff } \ottava #0 g'''16\prall( f'''16 d'''16[ \toL c'''16] | % m.245

  % Page 38 (p40), System 5 (m. 246-252)
  a''8)\noBeam \toR g''16\prall( f''16 d''16[ \toL g'16] | % m.246
  f'8)\noBeam \toR g'16\prall( f'16 d'16[ \toL c'16] | % m.247
  a8-.)\noBeam \toR \clef bass g16\prall( f16 d16[ \toL g,16] | % m.248
  f,4.) \toR \clef treble | % m.249
  <f' bes' des'' f''>4.\arpeggio\ff | % m.250
  <f'' a'' c''' f'''>4. | % m.251
  r8\fff <a'' c''' f''' a'''>8-. \clef bass f8\fermata | % m.252
  \bar "|."
}

rhTwo = {
  \voiceTwo
  % Page 30 (p32), System 1 (m. 1-5)
  a'8[ a'8 a'8] | % m.1
  a'8[ a'8 a'8] | % m.2
  a'8[ a'8 a'8] | % m.3
  a'8[ a'8 a'8] | % m.4
  a'8[ a'8 a'8] | % m.5

  % Page 30 (p32), System 2 (m. 6-11)
  a'8[ a'8 a'8] | % m.6
  a'8[ a'8 a'8] | % m.7
  a'8[ a'8 a'8] | % m.8
  cis''8[ cis''8 cis''8] | % m.9
  cis''8[ cis''8 cis''8] | % m.10
  cis''8[ cis''8 cis''8] | % m.11

  % Page 30 (p32), System 3 (m. 12-18)
  cis''8[ cis''8 cis''8] | % m.12
  cis''8[ cis''8 cis''8] | % m.13
  cis''8[ cis''8 cis''8] | % m.14
  cis''8[ cis''8 cis''8] | % m.15
  cis''8[ cis''8 cis''8] | % m.16
  e''8[ e''8 e''8] | % m.17
  f''8[ f''8 f''8] | % m.18

  % Page 30 (p32), System 4 (m. 19-24)
  e''8[ e''8 e''8] | % m.19
  f''8[ f''8 f''8] | % m.20
  s4.*4 | % m.21-24

  % Page 31 (p33), System 1 (m. 25-30)
  e''8[ e''8 e''8] | % m.25
  f''8[ f''8 f''8] | % m.26
  e''8[ e''8 e''8] | % m.27
  f''8[ f''8 f''8] | % m.28
  s4.*2 | % m.29-30

  % Page 31 (p33), System 2 (m. 31-36)
  s4.*2 | % m.31-32
  g'8[ g'8 g'8] | % m.33
  g'8[ g'8 f'8] | % m.34
  g'8[ g'8 g'8] | % m.35
  g'8[ g'8 f'8] | % m.36

  % Page 31 (p33), System 3 (m. 37-42)
  g'8[ <g' bes'>8 g'8] | % m.37
  <g'' bes''>8[ g''8] <g''' bes'''>8 | % m.38
  g'''8[ <g'' bes''>8 g''8] | % m.39
  <g' bes'>8[ <g' bes'>8 <c'' e''>8] | % m.40
  a'8[ a'8 a'8] | % m.41
  a'8[ a'8 a'8] | % m.42

  % Page 31 (p33), System 4 (m. 43-48)
  a'8[ a'8 a'8] | % m.43
  a'8[ a'8 a'8] | % m.44
  a'8[ a'8 a'8] | % m.45
  a'8[ a'8 a'8] | % m.46
  a'8[ a'8 a'8] | % m.47
  a'4 r8 | % m.48

  % Page 31 (p33), System 5 (m. 49-54)
  c''8[ c''8 c''8] | % m.49
  c''8[ des''8 des''8] | % m.50
  c''8[ c''8 c''8] | % m.51
  c''8[ des''8 des''8] | % m.52
  c''8[ c''8 c''8] | % m.53
  c''8[ c''8 c''8] | % m.54

  % Page 32 (p34), System 1 (m. 55-60)
  c''8[ c''8 c''8] | % m.55
  c''8[ c''8 c''8] | % m.56
  s4.*4 | % m.57-60

  % Page 32 (p34), System 2 (m. 61-67)
  s4.*4 | % m.61-64
  c'''4.~ | % m.65
  c'''8[ aes''8 aes''8] | % m.66
  c'''4.~ | % m.67

  % Page 32 (p34), System 3 (m. 68-72)
  c'''8[ aes''8 aes''8] | % m.68
  c''4 r8 | % m.69
  s4.*3 | % m.70-72

  % Page 32 (p34), System 4 (m. 73-78)
  s4.*6 | % m.73-78

  % Page 32 (p34), System 5 (m. 79-85)
  s4.*7 | % m.79-85

  % Page 33 (p35), System 1 (m. 86-90)
  s4.*2 | % m.86-87
  bes'8 <a' c''>8 s8 | % m.88
  s4.*2 | % m.89-90

  % Page 33 (p35), System 2 (m. 91-95)
  s4. | % m.91
  a'8 <g' bes'>8 s8 | % m.92
  s4.*3 | % m.93-95

  % Page 33 (p35), System 3 (m. 96-100)
  bes'8 <a' c''>8 s8 | % m.96
  s4.*3 | % m.97-99
  bes'8[ a'8 g'8] | % m.100

  % Page 33 (p35), System 4 (m. 101-106)
  s4.*3 | % m.101-103
  bes'8 <a' c''>8 s8 | % m.104
  s4.*2 | % m.105-106

  % Page 33 (p35), System 5 (m. 107-112)
  s4. | % m.107
  a'8 <g' bes'>8 s8 | % m.108
  s4.*3 | % m.109-111
  g'8 s4 | % m.112

  % Page 34 (p36), System 1 (m. 113-118)
  s8 a8[ a8] | % m.113
  a8[ a8 a8] | % m.114
  a8[ a8 a8] | % m.115
  a8[ a8 a8] | % m.116
  a8[ a8 a8] | % m.117
  a8[ a8 a8] | % m.118

  % Page 34 (p36), System 2 (m. 119-123)
  s4. | % m.119
  bes8[ bes8 bes8] | % m.120
  s8 g''8[ fis''8] | % m.121
  f''!8 r8 r8 | % m.122
  s8 f''8[ e''8] | % m.123

  % Page 34 (p36), System 3 (m. 124-128)
  ees''8 r8 r8 | % m.124
  s8 dis''8 d''!8 | % m.125
  cis''8 c''!8 b'!8 | % m.126
  bes'8 a'8 \tuplet 3/2 { c''16 bes'16 c''16 } | % m.127
  c''8[ g'8 a'8] | % m.128

  % Page 34 (p36), System 4 (m. 129-133)
  s8 a8[ a8] | % m.129
  a8[ a8 a8] | % m.130
  a8[ a8 a8] | % m.131
  a8[ a8 a8] | % m.132
  a8[ a8 a8] | % m.133

  % Page 34 (p36), System 5 (m. 134-138)
  a8[ a8 a8] | % m.134
  a8[ a8 a8] | % m.135
  bes8[ bes8 bes8] | % m.136
  s8 f''8[ g''8] | % m.137
  s4. | % m.138

  % Page 35 (p37), System 1 (m. 139-143)
  s4.*2 | % m.139-140
  s8 d''8[ c''8] | % m.141
  a'8[ g'8 f'8] | % m.142
  cis'4. | % m.143

  % Page 35 (p37), System 2 (m. 144-149)
  s4. | % m.144
  r8 ees''4 | % m.145
  d''8 d''4 | % m.146
  cis''8[ cis''8 cis''8] | % m.147
  cis''4 a'8 | % m.148
  r8 ees''4 | % m.149

  % Page 35 (p37), System 3 (m. 150-155)
  d''8 d''4 | % m.150
  cis''8[ cis''8 cis''8] | % m.151
  cis''4 a'8 | % m.152
  r8 ees''4 | % m.153
  ees''8 r8 r8 | % m.154
  r8 ees''4 | % m.155

  % Page 35 (p37), System 4 (m. 156-160)
  ees''8 r8 r8 | % m.156
  r8 ees''4 | % m.157
  ees''8 ees''4 | % m.158
  ees''8 dis''4 | % m.159
  dis''8 dis'''4 | % m.160

  % Page 35 (p37), System 5 (m. 161-166)
  s4.*6 | % m.161-166

  % Page 36 (p38), Systems 1-3 (m. 167-184)
  s4.*18 | % m.167-184

  % Page 36 (p38), System 4 (m. 185-190)
  r8 <gis' b'>8[ <gis' b'>8] | % m.185
  <gis'' b''>8[ <gis'' b''>8] <gis''' b'''>8 | % m.186
  <gis''' b'''>8[ <gis'' b''>8 <gis'' b''>8] | % m.187
  <g'! bes'>8[ <g' bes'>8] <c'''! e'''>8 | % m.188
  a'8[ a'8 a'8] | % m.189
  a'8[ a'8 a'8] | % m.190

  % Page 36 (p38), System 5 (m. 191-196)
  a'8[ a'8 a'8] | % m.191
  a'8[ a'8 a'8] | % m.192
  a'8[ a'8 a'8] | % m.193
  a'8[ a'8 a'8] | % m.194
  a'8[ a'8 a'8] | % m.195
  a'8[ a'8 a'8] | % m.196

  % Page 37 (p39), System 1 (m. 197-202)
  s4.*6 | % m.197-202

  % Page 37 (p39), System 2 (m. 203-207)
  s4.*2 | % m.203-204
  a'8[ a'8 a'8] | % m.205
  a'8[ a'8 a'8] | % m.206
  a'8[ a'8 a'8] | % m.207

  % Page 37 (p39), System 3 (m. 208-212)
  a'8[ a'8 a'8] | % m.208
  a'8[ a'8 a'8] | % m.209
  a'8[ a'8 a'8] | % m.210
  a'8[ a'8 a'8] | % m.211
  a'8[ a'8 a'8] | % m.212

  % Page 37 (p39), Systems 4-5 (m. 213-223)
  s4.*11 | % m.213-223

  % Page 38 (p40), System 1 (m. 224-228)
  s4.*3 | % m.224-226
  <f' a'>8[ <a' c''>8 <f'' a''>8] | % m.227
  <e'' bes''>8[ <e''' bes'''>8 <e'' bes''>8] | % m.228

  % Page 38 (p40), System 2 (m. 229-233)
  s4.*5 | % m.229-233

  % Page 38 (p40), System 3 (m. 234-239)
  s4. | % m.234
  <f' a'>8[ <a' c''>8 <f'' a''>8] | % m.235
  <e'' bes''>8[ <e''' bes'''>8 <e'' bes''>8] | % m.236
  s4.*3 | % m.237-239

  % Page 38 (p40), Systems 4-5 (m. 240-252)
  s4.*6 | % m.240-245
  \oneVoice
  r8 s4 | % m.246
  r8 s4 | % m.247
  r8 s4 | % m.248
  R4. | % m.249
  s4.*3 | % m.250-252
}

lhOne = {
  \clef treble
  \key f \major

  % Page 30 (p32), System 1 (m. 1-5)
  \voiceOne
  f'8-^( \tuplet 3/2 { e'16 f'16 e'16 } d'16 e'16 | % m.1
  \oneVoice
  f'16 d'16 e'8-.) c'8-. | % m.2
  \voiceOne
  f'8-^( \tuplet 3/2 { e'16 f'16 e'16 } d'16 e'16 | % m.3
  \oneVoice
  f'16 d'16 e'8-.) c'8-. | % m.4
  d'16( e'16 c'8) d'16( e'16 | % m.5

  % Page 30 (p32), System 2 (m. 6-11)
  f'8->) d'16( e'16 c'8) | % m.6
  d'16( e'16 c'8) d'16( e'16 | % m.7
  g'16 f'16 d'16 e'16 c'8) | % m.8
  \bar "||"
  \key a \major
  \voiceOne
  a'8-^( \tuplet 3/2 { gis'16 a'16 gis'16 } fis'16 gis'16 | % m.9
  \oneVoice
  a'16 fis'16 gis'8-.) e'8-. | % m.10
  \voiceOne
  a'8( \tuplet 3/2 { gis'16 a'16 gis'16 } fis'16 gis'16 | % m.11

  % Page 30 (p32), System 3 (m. 12-18)
  \oneVoice
  a'16 fis'16 gis'8-.) e'8-. | % m.12
  fis'16( gis'16 e'8) fis'16( gis'16 | % m.13
  a'8-^) fis'16( gis'16 e'8) | % m.14
  fis'16( gis'16 e'8) fis'16( gis'16 | % m.15
  b'16 a'16 fis'16 gis'16 e'8) \clef bass | % m.16
  \bar "||"
  \key c \major
  <c g>8-^-. <g, g>8-. <c g>8-. | % m.17
  <d g>8-. <g, g>8-. <d g>8-. | % m.18

  % Page 30 (p32), System 4 (m. 19-24)
  <c g>8-. <g, g>8-. <c g>8-. | % m.19
  <d g>8-. <g, g>8-. <d g>8-. | % m.20
  \voiceOne
  g16( aes16 bes8) bes16( aes16 | % m.21
  \oneVoice
  g16 aes16 bes16 c'16 des'16 ees'16 | % m.22
  des'16 f'16 e'16 c'16 des'16 bes16 | % m.23
  aes16 bes16 g16 aes16 f16 g16) | % m.24

  % Page 31 (p33), System 1 (m. 25-30)
  <c g>8-. <g, g>8-. <c g>8-. | % m.25
  <d g>8-. <g, g>8-. <d g>8-. | % m.26
  <c g>8-. <g, g>8-. <c g>8-. | % m.27
  <d g>8-. <g, g>8-. <d g>8-. \clef treble | % m.28
  \voiceOne
  g'16( aes'16 bes'8) bes'16 aes'16 | % m.29
  \oneVoice
  g'16( aes'16 bes'16 c''16 des''16 ees''16 | % m.30

  % Page 31 (p33), System 2 (m. 31-36)
  des''16 f''16 e''16 c''16 des''16 bes'16 | % m.31
  aes'16 bes'16 g'16 aes'16 f'16 g'16) | % m.32
  c'8-. c''8-^-. g8-. | % m.33
  d'8-. c''8-^-. g8-. | % m.34
  c'8-. c''8-^-. g8-. | % m.35
  d'8-. c''8-^-. g8-. | % m.36

  % Page 31 (p33), System 3 (m. 37-42)
  <c' e'>8-. <c' g'>8-^( <c' e'>8-.) | % m.37
  <c'' g''>8-^( <c'' e''>8-.) <c''' g'''>8-^( | % m.38
  <c''' e'''>8-.) <c'' g''>8-^( <c'' e''>8-.) | % m.39
  <c' g'>8-^( <c' e'>8-.) \clef bass <c, c>8 \clef treble | % m.40
  \bar "||"
  \key f \major
  \voiceOne
  f'8-^( \tuplet 3/2 { e'16 f'16 e'16 } d'16 e'16 | % m.41
  \oneVoice
  f'16 d'16 e'8-.) c'8-. | % m.42

  % Page 31 (p33), System 4 (m. 43-48)
  \voiceOne
  f'8-^( \tuplet 3/2 { e'16 f'16 e'16 } d'16 e'16 | % m.43
  \oneVoice
  f'16 d'16 e'8-.) c'8-. | % m.44
  d'16( e'16 c'8) d'16( e'16 | % m.45
  f'8-^) d'16( e'16 c'8) | % m.46
  d'16( e'16 c'8) d'16( e'16 | % m.47
  g'16 f'16 d'16 e'16 c'8) | % m.48

  % Page 31 (p33), System 5 (m. 49-54)
  \bar "||"
  \key aes \major
  \voiceOne
  aes'8( \tuplet 3/2 { g'16 aes'16 g'16 } f'16 g'16 | % m.49
  \oneVoice
  aes'16 f'16 g'8-.) ees'8-. | % m.50
  \voiceOne
  aes'8( \tuplet 3/2 { g'16 aes'16 g'16 } f'16 g'16 | % m.51
  \oneVoice
  aes'16 f'16 g'8-.) ees'8-. | % m.52
  \voiceOne
  f'16( g'16) ees'8 f'16( g'16 | % m.53
  \oneVoice
  aes'8-^) f'16( g'16 ees'8) | % m.54

  % Page 32 (p34), System 1 (m. 55-60)
  \voiceOne
  f'16( g'16) ees'8 f'16( g'16 | % m.55
  \oneVoice
  bes'16 aes'16 f'16 g'16 ees'8) \clef bass | % m.56
  c,8-. r8 \clef treble c'8-. | % m.57
  r8 c''8-. r8 | % m.58
  c'''8-. <g' des''>16-. <g' des''>16-. g''8-. | % m.59
  <g' des''>8-. g''8-. <g' des''>8-. \clef bass | % m.60

  % Page 32 (p34), System 2 (m. 61-67)
  c,8-. r8 \clef treble c'8-. | % m.61
  r8 c''8-. r8 | % m.62
  c'''8-. <g' des''>16-. <g' des''>16-. g''8-. | % m.63
  <g' des''>8-. g''8-. <g' des''>8-. | % m.64
  \voiceOne
  g''8 \tuplet 3/2 { f''16 g''16 f''16 } e''!16 f''16 | % m.65
  g''16 e''!16 f''16 e''16 f''16 aes''16 | % m.66
  g''8 \tuplet 3/2 { f''16 g''16 f''16 } e''!16 f''16 | % m.67

  % Page 32 (p34), System 3 (m. 68-72)
  g''16 e''!16 f''16 e''16 f''16 aes''16 | % m.68
  g'8 \tuplet 3/2 { f'16 g'16 f'16 } e'!16 f'16 | % m.69
  \oneVoice
  g'16 aes'16 bes'16 c''16 des''16 ees''16 | % m.70
  \tuplet 9/6 { des''16( ees''16 des''16 c''16 des''16 c''16 bes'16 c''16 bes'16 } | % m.71
  \tuplet 9/6 { aes'16 bes'16 aes'16 g'16 aes'16 g'16 f'16 g'16 ees'16)\fermata } \clef bass | % m.72

  % Page 32 (p34), System 4 (m. 73-78)
  c,8-. r8 \clef treble c''8-. | % m.73
  r8 c'''8-. r8 | % m.74
  c''8-. <g' des''>16-. <g' des''>16-. g''8-. | % m.75
  <g' des''>8-. g''8-. <g' des''>8-. \clef bass | % m.76
  c,8-. r8 \clef treble c''8-. | % m.77
  r8 c'''8-. r8 | % m.78

  % Page 32 (p34), System 5 (m. 79-85)
  c''8-. \clef bass <g des'>16-. <g des'>16-. g'8-. | % m.79
  <g des'>8-. g'8-. <g des'>8-. | % m.80
  c8-. r8 \clef treble c''8-. | % m.81
  r8 c''8-. r8 | % m.82
  c''8-. \clef bass c16 c16 c16 c16 | % m.83
  c16 c16 c16 c16 c16 c16 | % m.84
  \bar "||"
  \key f \major
  c4.\fermata | % m.85
  \bar "||"

  % Page 33 (p35), System 1 (m. 86-90) - COPLA.
  c,4. | % m.86
  c8-. \clef treble g'8-.\pp c'8-. \clef bass | % m.87
  \voiceOne
  s4 \clef treble \stemUp f'16-.[ \toR \stemDown <f' a' c''>16-.] \toL \stemNeutral | % m.88
  \oneVoice
  d'16-.[ \toR <f' a' c''>16-.] \toL e'16-.[ \toR <f' a' c''>16-.] \toL c'16-.[ \toR <f' a' c''>16-.] \toL \clef bass | % m.89
  cis,8-^ \clef treble g'8-. \clef bass bes8-. | % m.90

  % Page 33 (p35), System 2 (m. 91-95)
  d,8-. d8-. fis'8-. | % m.91
  g,4 \clef treble fis'16-.[ \toR <d' g' bes'>16-.] \toL | % m.92
  cis'16-.[ \toR <d' g' bes'>16-.] \toL ees'16-.[ \toR <d' g' bes'>16-.] \toL d'16-.[ \toR <d' g' bes'>16-.] \toL \clef bass | % m.93
  c,4. | % m.94
  c8-. \clef treble g'8-. c'8-. \clef bass | % m.95

  % Page 33 (p35), System 3 (m. 96-100)
  f,4 \clef treble f'16-.[ \toR <f' a' c''>16-.] \toL | % m.96
  d'16-.[ \toR <f' a' c''>16-.] \toL e'16-.[ \toR <f' a' c''>16-.] \toL c'16-.[ \toR <f' a' c''>16-.] \toL \clef bass | % m.97
  f8 c'4-^ | % m.98
  c8 c'4\fermata | % m.99
  fis16 g16 c'8-. c'8-. \clef treble | % m.100

  % Page 33 (p35), System 4 (m. 101-106)
  e'16-.\pp[ \toR <g' bes' c''>16-.] \toL d'16-.[ \toR <g' bes' c''>16-.] \toL c'16-.[ \toR <g' bes' c''>16-.] \toL \clef bass | % m.101
  c,4. | % m.102
  c8-. \clef treble g'8-. c'8-. \clef bass | % m.103
  f,4 \clef treble f'16-.[ \toR <f' a' c''>16-.] \toL | % m.104
  d'16-.[ \toR <f' a' c''>16-.] \toL e'16-.[ \toR <f' a' c''>16-.] \toL c'16-.[ \toR <f' a' c''>16-.] \toL \clef bass | % m.105
  cis,8-^ \clef treble g'8-. \clef bass bes8-. | % m.106

  % Page 33 (p35), System 5 (m. 107-112)
  d,8-. d8-. fis'8-. | % m.107
  g,4 \clef treble fis'16-.[ \toR <d' g' bes'>16-.] \toL | % m.108
  cis'16-.[ \toR <d' g' bes'>16-.] \toL ees'16-.[ \toR <d' g' bes'>16-.] \toL d'16-.[ \toR <d' g' bes'>16-.] \toL \clef bass | % m.109
  c,4. \clef treble | % m.110
  c'8-. g'8-. \clef bass c8-. | % m.111
  f,8 b,!16( c16 f8) | % m.112

  % Page 34 (p36), System 1 (m. 113-118)
  c,8-. \tuplet 3/2 { f16 g16 f16 } e16 d16 | % m.113
  <f, f>8 e16 d16 c16 e16 | % m.114
  d16 e16 \tuplet 3/2 { f16 g16 f16 } e16 d16 | % m.115
  <f, f>8 e16 d16 c16 e16 | % m.116
  d16 e16 \tuplet 3/2 { f16 g16 f16 } e16 d16 | % m.117
  f16 e16 d16 e16 c16 e16 | % m.118

  % Page 34 (p36), System 2 (m. 119-123)
  d16 e16 \tuplet 3/2 { f16 g16 f16 } e16 d16 | % m.119
  \voiceOne
  f16 e16 d16 f16 e8 | % m.120
  \oneVoice
  d,8 \clef treble cis''16( e''16) c''!16( ees''16) | % m.121
  b'!8-. b'16-^-. d''16-. aes'8-. | % m.122
  bes8 b'!16-. d''16-. bes'16-. des''16-. | % m.123

  % Page 34 (p36), System 3 (m. 124-128)
  a'8-. a'16-^-. c''16-. fis'8-. | % m.124
  fis8-. a'16( c''16) gis'16( b'!16) | % m.125
  g'!16( bes'16) fis'16( a'16) f'!16( aes'16) | % m.126
  e'16( g'16) d'16( f'16) \clef bass c8 | % m.127
  f,8 b!16( c'16) a'8 | % m.128

  % Page 34 (p36), System 4 (m. 129-133)
  c,8 \tuplet 3/2 { f16 g16 f16 } e16 d16 | % m.129
  <f, f>8 e16 d16 c16 e16 | % m.130
  d16 e16 \tuplet 3/2 { f16 g16 f16 } e16 d16 | % m.131
  <f, f>8 e16 d16 c16 e16 | % m.132
  d16 e16 \tuplet 3/2 { f16 g16 f16 } e16 d16 | % m.133

  % Page 34 (p36), System 5 (m. 134-138)
  f16 e16 d16 e16 c16 e16 | % m.134
  d16 e16 \tuplet 3/2 { f16 g16 f16 } e16 d16 | % m.135
  \voiceOne
  f16 e16 d16 f16 e8 | % m.136
  \oneVoice
  g,,8 \clef treble d''16( f''16) bes'16( d''16) | % m.137
  g'8 bes'16( d''16 e'8) \clef bass | % m.138

  % Page 35 (p37), System 1 (m. 139-143)
  f8 \clef treble c''16( e''16) g'16( bes'16) | % m.139
  e'8 cis'16( a'16 a8) \clef bass | % m.140
  a,8 \tuplet 3/2 { a16 bes16 a16 } \tuplet 3/2 { g16 a16 g16 } | % m.141
  \tuplet 3/2 { f16 g16 f16 } \tuplet 3/2 { e16 f16 e16 } \tuplet 3/2 { cis16 d16 cis16 } | % m.142
  \voiceOne
  bes8[ a8 g8] | % m.143

  % Page 35 (p37), System 2 (m. 144-149)
  \oneVoice
  d,8-. r8 \clef treble d''8 \clef bass | % m.144
  \voiceOne
  s8 \clef treble c''8( bes'16 a'16 | % m.145
  bes'8 a'16 g'16 f'16 g'16 | % m.146
  f'16 g'16 a'8 g'16 f'16 | % m.147
  a'8 f'16 g'16 e'8) \clef bass | % m.148
  s8 \clef treble c''8( bes'16 a'16 | % m.149

  % Page 35 (p37), System 3 (m. 150-155)
  bes'8 a'16 g'16 f'16 g'16 | % m.150
  f'16 g'16 a'8 g'16 f'16 | % m.151
  a'8 f'16 g'16 e'8) \clef bass | % m.152
  \oneVoice
  g,8 \clef treble c''8( bes'16 a'16 | % m.153
  c''8-.) fis'16( a'16 ees'8) | % m.154
  fis8 c''8( bes'16 a'16 | % m.155

  % Page 35 (p37), System 4 (m. 156-160)
  c''8-.) fis'16( a'16 ees'8) | % m.156
  fis8 c''8( bes'16 a'16 | % m.157
  c''8-.) c''8( bes'16 a'16 | % m.158
  c''8-.) \clef bass <e, e>4~ | % m.159
  <e, e>8 <e,, e,>4 | % m.160

  % Page 35 (p37), System 5 (m. 161-166)
  \bar "||"
  \key a \major
  <e,, e,>4.~\sustainOn | % m.161
  <e,, e,>4.\sustainOff | % m.162
  r8 \clef treble b16( cis'16 d'8~ | % m.163
  d'16 e'16 fis'8~ fis'16 gis'16 | % m.164
  \tuplet 3/2 { fis'16 gis'16 fis'16 } e'8~ e'16 \clef bass b16 | % m.165
  gis8~ gis16 d16 e,8) \clef treble | % m.166

  % Page 36 (p38), System 1 (m. 167-172)
  r8 e'8( a'8~ | % m.167
  a'16 b'16 gis'16 a'16 fis'16 gis'16 | % m.168
  e'32 fis'32 e'32 d'32 b8~ b16 \clef bass b16 | % m.169
  gis8~ gis16 d16 e,8) | % m.170
  r8 \clef treble b16( cis'16 d'8~ | % m.171
  d'16 e'16 fis'8~ fis'16 gis'16 | % m.172

  % Page 36 (p38), System 2 (m. 173-178)
  \tuplet 3/2 { fis'16 gis'16 fis'16 } e'8~ e'16) \clef bass a16( | % m.173
  e8~ e16) e,16( a,,8~ | % m.174
  a,,16) \clef treble e'16( a'16 b'16 cis''8~ | % m.175
  cis''16 b'16 a'16 gis'16 fis'16 gis'16 | % m.176
  e'32 fis'32 e'32 d'32 b8. \clef bass b16 | % m.177
  e8. b,16 e,8) \clef treble | % m.178

  % Page 36 (p38), System 3 (m. 179-184)
  r8 b16( cis'16 d'8~ | % m.179
  d'16 e'16 fis'8~ fis'16 gis'16 | % m.180
  \tuplet 3/2 { fis'16 gis'16 fis'16 } e'4~ | % m.181
  e'4.) | % m.182
  \tuplet 3/2 { f'!16( g'!16 f'16 } e'4~ | % m.183
  e'4.) \clef bass | % m.184

  % Page 36 (p38), System 4 (m. 185-190)
  cis,8-> \clef treble <cis' gis'>8-^( <cis' eis'>8-.) | % m.185
  <cis'' gis''>8-^( <cis'' eis''>8-.) <cis''' gis'''>8-^( | % m.186
  <cis''' eis'''>8-.) <cis'' gis''>8-^( <cis'' eis''>8-.) | % m.187
  <c'! g'!>8-^( <c' e'>8-.) \clef bass <c,! c!>8 | % m.188
  \bar "||"
  \key f \major
  <f, f>8 <a c' f'>8 <a c' f'>8 | % m.189
  <c, c>8 <bes d' f'>8 <bes d' f'>8 | % m.190

  % Page 36 (p38), System 5 (m. 191-196)
  <f, f>8 <a c' f'>8 <a c' f'>8 | % m.191
  <c, c>8 <bes d' f'>8 <bes d' f'>8 | % m.192
  f8 b!16( c'16) c8 | % m.193
  \acciaccatura { d'8 } c'16( b!16 c'16 d'16) c'8 | % m.194
  f8 b!16( c'16) c8 | % m.195
  \acciaccatura { d'8 } c'16( b!16 c'16 d'16) c'8 | % m.196

  % Page 37 (p39), System 1 (m. 197-202)
  c,8-. r8 \clef treble c'8-. | % m.197
  r8 c''8-. r8 | % m.198
  c'''8-. <g' d''>16-. <g' d''>16-. g''8-. | % m.199
  <g' d''>8-. g''8-. <g' d''>8-. \clef bass | % m.200
  c,8-. r8 \clef treble c'8-. | % m.201
  r8 c''8-. r8 | % m.202

  % Page 37 (p39), System 2 (m. 203-207)
  c'''8-. <bes' f''>16-. <bes' f''>16-. <bes' f''>8-. | % m.203
  <bes' f''>16-. <bes' f''>16-. <bes' f''>8-. <bes' e''>8-. \clef bass | % m.204
  <f, f>8 <a c' f'>8 <a c' f'>8 | % m.205
  <c, c>8 <bes d' f'>8 <bes d' f'>8 | % m.206
  <f, f>8 <a c' f'>8 <a c' f'>8 | % m.207

  % Page 37 (p39), System 3 (m. 208-212)
  <c, c>8 <bes d' f'>8 <bes d' f'>8 | % m.208
  f8 b!16( c'16) c8 | % m.209
  \acciaccatura { d'8 } c'16( b!16 c'16 d'16) c'8 | % m.210
  f8 b!16( c'16) c8 | % m.211
  \acciaccatura { d'8 } c'16( b!16 c'16 d'16) c'8 | % m.212

  % Page 37 (p39), System 4 (m. 213-218)
  c,8-. r8 \clef treble c'8-. | % m.213
  r8 c''8-. r8 | % m.214
  c'''8-. <g' d''>16-. <g' d''>16-. g''8-. | % m.215
  <g' d''>8-. g''8-. <g' d''>8-. \clef bass | % m.216
  c,8-. r8 \clef treble c'8-. | % m.217
  r8 c''8-. r8 | % m.218

  % Page 37 (p39), System 5 (m. 219-223)
  c'''8-. <bes' f''>16-. <bes' f''>16-. <bes' f''>8-. | % m.219
  <bes' f''>16-. <bes' f''>16-. <bes' f''>8-. <bes' e''>8-. \clef bass | % m.220
  <f c' f'>8 <f c' f'>8 <f c' f'>8 | % m.221
  <f bes des' f'>8-. <f bes des' f'>8-. <f bes des' f'>8-. | % m.222
  <f bes d'! f'>8 <f bes d' f'>8 <f bes d' f'>8 | % m.223

  % Page 38 (p40), System 1 (m. 224-228)
  <f bes des' f'>8 <f bes des' f'>8 <f bes des' f'>8 | % m.224
  <f c' f'>8 <f c' f'>8 <f c' f'>8 | % m.225
  \voiceOne
  r8 <g b!>8 f'8 | % m.226
  \oneVoice
  c,8 b!16( c'16 a16 f16) | % m.227
  c,8-. \clef treble c''8-. c'8-. \clef bass | % m.228

  % Page 38 (p40), System 2 (m. 229-233)
  <f c' f'>8 <f c' f'>8 <f c' f'>8 | % m.229
  <f bes des' f'>8 <f bes des' f'>8 <f bes des' f'>8 | % m.230
  <f bes d'! f'>8 <f bes d' f'>8 <f bes d' f'>8 | % m.231
  <f bes des' f'>8 <f bes des' f'>8 <f bes des' f'>8 | % m.232
  <f c' f'>8 <f c' f'>8 <f c' f'>8 | % m.233

  % Page 38 (p40), System 3 (m. 234-239)
  \voiceOne
  r8 <g b!>8 f'8 | % m.234
  \oneVoice
  c,8 b!16( c'16 a16 f16) | % m.235
  c,8-. \clef treble c''8-. c'8-. \clef bass | % m.236
  f,8-. r8 des'8-. | % m.237
  r8 \clef treble des''8-. r8 | % m.238
  des'''8-. <f' des''>16-. <f' des''>16-. f''8-. | % m.239

  % Page 38 (p40), System 4 (m. 240-245)
  <f' des''>8-. f''8-. <f' des''>8-. \clef bass | % m.240
  f,8-. r8 des'8-. | % m.241
  r8 \clef treble des''8-. r8 | % m.242
  des'''8-. <f' des''>16-. <f' des''>16-. f''8-. | % m.243
  <f' des''>8-. f''8-. <f' des''>8-. \clef bass | % m.244
  <f, b,! b!>8-. r8 \clef treble s8 | % m.245

  % Page 38 (p40), System 5 (m. 246-252)
  s8 r8 r16 s16 | % m.246
  s8 r8 r16 \clef bass s16 | % m.247
  s8 r8 r16 s16 | % m.248
  s4. | % m.249
  <bes, f des'>4.\arpeggio | % m.250
  <f, c f>4. | % m.251
  r8 \clef treble <f' c'' f''>8-. \clef bass <f,, f,>8\fermata | % m.252
  \bar "|."
}

lhTwo = {
  \voiceTwo
  % Page 30 (p32), System 1 (m. 1-5)
  <f c'>8\sustainOn r8 r8\sustainOff | % m.1
  s4. | % m.2
  <f c'>8 r8 r8 | % m.3
  s4.*2 | % m.4-5

  % Page 30 (p32), System 2 (m. 6-11)
  s4.*3 | % m.6-8
  <a e'>8 r8 r8 | % m.9
  s4. | % m.10
  <a e'>8 r8 r8 | % m.11

  % Page 30 (p32), System 3 (m. 12-18)
  s4.*7 | % m.12-18

  % Page 30 (p32), System 4 (m. 19-24)
  s4.*2 | % m.19-20
  c8 r8 r8 | % m.21
  s4.*3 | % m.22-24

  % Page 31 (p33), System 1 (m. 25-30)
  s4.*4 | % m.25-28
  c'8 r8 r8 | % m.29
  s4. | % m.30

  % Page 31 (p33), System 2 (m. 31-36)
  s4.*6 | % m.31-36

  % Page 31 (p33), System 3 (m. 37-42)
  s4.*4 | % m.37-40
  <f c'>8 r8 r8 | % m.41
  s4. | % m.42

  % Page 31 (p33), System 4 (m. 43-48)
  <f c'>8 r8 r8 | % m.43
  s4.*5 | % m.44-48

  % Page 31 (p33), System 5 (m. 49-54)
  <aes ees'>8 r8 r8 | % m.49
  s4. | % m.50
  <aes ees'>8 r8 r8 | % m.51
  s4. | % m.52
  aes8 r8 r8 | % m.53
  s4. | % m.54

  % Page 32 (p34), System 1 (m. 55-60)
  aes8 r8 r8 | % m.55
  s4.*5 | % m.56-60

  % Page 32 (p34), System 2 (m. 61-67)
  s4.*4 | % m.61-64
  c''4.~ | % m.65
  c''4. | % m.66
  c''4.~ | % m.67

  % Page 32 (p34), System 3 (m. 68-72)
  c''4. | % m.68
  c'4. | % m.69
  s4.*3 | % m.70-72

  % Page 32 (p34), Systems 4-5 (m. 73-85)
  s4.*13 | % m.73-85

  % Page 33 (p35), System 1 (m. 86-90)
  s4.*2 | % m.86-87
  f,4. | % m.88
  s4.*2 | % m.89-90

  % Page 33 (p35), Systems 2-5 (m. 91-112)
  s4.*22 | % m.91-112

  % Page 34 (p36), System 1 (m. 113-118)
  s4.*6 | % m.113-118

  % Page 34 (p36), System 2 (m. 119-123)
  s4. | % m.119
  g,4. | % m.120
  s4.*3 | % m.121-123

  % Page 34 (p36), Systems 3-4 (m. 124-133)
  s4.*10 | % m.124-133

  % Page 34 (p36), System 5 (m. 134-138)
  s4.*2 | % m.134-135
  g,4. | % m.136
  s4.*2 | % m.137-138

  % Page 35 (p37), System 1 (m. 139-143)
  s4.*4 | % m.139-142
  a,4. | % m.143

  % Page 35 (p37), System 2 (m. 144-149)
  s4. | % m.144
  g,8 d'4 | % m.145
  d'4.~ | % m.146
  d'4. | % m.147
  d'4 d'8 | % m.148
  g,8 d'4 | % m.149

  % Page 35 (p37), System 3 (m. 150-155)
  d'4.~ | % m.150
  d'4. | % m.151
  d'4 d'8 | % m.152
  s4.*3 | % m.153-155

  % Page 35 (p37), Systems 4-5 (m. 156-166)
  s4.*11 | % m.156-166

  % Page 36 (p38), Systems 1-5 (m. 167-196)
  s4.*30 | % m.167-196

  % Page 37 (p39), Systems 1-5 (m. 197-223)
  s4.*27 | % m.197-223

  % Page 38 (p40), System 1 (m. 224-228)
  s4.*2 | % m.224-225
  b,!8 s4 | % m.226
  s4.*2 | % m.227-228

  % Page 38 (p40), System 2 (m. 229-233)
  s4.*5 | % m.229-233

  % Page 38 (p40), System 3 (m. 234-239)
  b,!8 s4 | % m.234
  s4.*5 | % m.235-239

  % Page 38 (p40), Systems 4-5 (m. 240-252)
  s4.*13 | % m.240-252
}

pianoScore = \new PianoStaff <<
  \new Staff = "right" <<
    \global
    \new Voice = "rh1" \rhOne
    \new Voice = "rh2" \rhTwo
  >>
  \new Staff = "left" <<
    \global
    \new Voice = "lh1" \lhOne
    \new Voice = "lh2" \lhTwo
  >>
>>

\score {
  \pianoScore
  \layout { }
}

\score {
  \unfoldRepeats {
    \pianoScore
  }
  \midi {
    \tempo 4. = 64
  }
}
