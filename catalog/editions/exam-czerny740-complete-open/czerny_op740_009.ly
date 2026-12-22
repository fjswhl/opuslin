\version "2.26.0"

ffz = #(make-dynamic-script "ffz")

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 9"
  subtitle = "Delicate Skips and Detached Notes"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key e \major
  \time 2/4
  \tempo "Allegro con giocoso" 2 = 80

  % Page 1 (p. 30), System 1 (m. 1-5)
  \acciaccatura gis'''8 b'''8-.\p_\markup { \italic "leggieriss." } b''8-. \acciaccatura gis''8 b''8-. b'8-. | % m.1
  \acciaccatura gis''8 b''8-. b'8-. \acciaccatura fis''8 a''8-. b'8-. | % m.2
  \acciaccatura fis'''8 a'''8-. a''8-. \acciaccatura fis''8 a''8-. b'8-. | % m.3
  \acciaccatura fis''8 a''8-. b'8-. \acciaccatura e''8 gis''8-. b'8-. | % m.4
  \acciaccatura e'''8 gis'''8-. gis''8-. \acciaccatura e''8 gis''8-. b'8-. | % m.5

  % System 2 (m. 6-10)
  \acciaccatura e''8 gis''8-. b'8-. \acciaccatura dis''8 fis''8-. b'8-. | % m.6
  \acciaccatura cis'''8 e'''8-. ais''8-. \acciaccatura cis''8 e''8-. ais'8-. | % m.7
  \acciaccatura b''8 dis'''8-. b''8-. \acciaccatura a''!8 b''8-. fis''8-. | % m.8
  \acciaccatura gis'''8 b'''8-. b''8-. \acciaccatura gis''8 b''8-. b'8-. | % m.9
  \acciaccatura gis''8 b''8-. b'8-. \acciaccatura fis''8 a''8-. b'8-. | % m.10

  % System 3 (m. 11-16)
  \acciaccatura fis'''8 a'''8-. a''8-. \acciaccatura fis''8 a''8-. b'8-. | % m.11
  \acciaccatura fis''8 a''8-. b'8-. \acciaccatura e''8 gis''8-. b'8-. | % m.12
  \acciaccatura e'''8 gis'''8-. gis''8-. \acciaccatura e''8 gis''8-. b'8-. | % m.13
  \acciaccatura e''8 gis''8-. b'8-. \acciaccatura cis'''8 e'''8-. a''8-. | % m.14
  \acciaccatura dis'''8 fis'''8-. b''8-. \acciaccatura b''8 dis'''8-. a''8-. | % m.15
  \acciaccatura gis''8 e'''8-. e''8-. \acciaccatura gis'8 e''8-. e'8-. | % m.16

  % System 4 (m. 17-22)
  \acciaccatura b'8 fis''8-._\markup { \italic "dolce." } fis'8-. \acciaccatura b''8 fis'''8-. fis''8-. | % m.17
  \acciaccatura ais''8 fis'''8-. fis''8-. \acciaccatura ais''8 e'''8-. fis''8-. | % m.18
  \ottava #1
  \acciaccatura e'''8 ais'''8-. ais''8-. \acciaccatura fis'''8 cis''''8-. cis'''8-. | % m.19
  \acciaccatura fis'''8 e''''8-. e'''8-. \acciaccatura fis'''8 dis''''8-. dis'''8-. | % m.20
  \acciaccatura fisis'''8 dis''''8-. dis'''8-. \acciaccatura fisis'''8 cis''''8-. cis'''8-. | % m.21
  \acciaccatura gis'''8 b'''8-. b''8-. \acciaccatura e'''8 gis'''8-. b''8-. | % m.22
  \ottava #0

  % System 5 (m. 23-28)
  \acciaccatura ais''8 fis'''8-. fis''8-. \acciaccatura ais''8 cis'''8-. cis''8-. | % m.23
  \acciaccatura b''8 e'''8-. e''8-. \acciaccatura b''8 dis'''8-. dis''8-. | % m.24
  \acciaccatura b'8 fis''8-._\markup { \italic "cresc." } fis'8-. \acciaccatura b''8 fis'''8-. fis''8-. | % m.25
  \ottava #1
  \acciaccatura b''8 eis'''8-. eis''8-. \acciaccatura gis'''8 b'''8-. b''8-. | % m.26
  \acciaccatura e'''!8 ais'''8-. ais''8-. \acciaccatura ais'''8 e''''8-. e'''8-. | % m.27
  \acciaccatura b'''8 dis''''8-.\f dis'''8-. \acciaccatura gis'''8 b'''8-. b''8-. | % m.28

  % Page 2 (p. 31), System 1 (m. 29-33)
  \acciaccatura fis'''8 ais'''8-._\markup { \italic "dimin." } ais''8-. \acciaccatura fis'''8 gis'''8-. gis''8-. | % m.29
  \acciaccatura d'''8 eis'''8-. eis''8-. \acciaccatura dis'''8 fis'''8-. fis''8-. | % m.30
  \ottava #0
  \acciaccatura ais''8 e'''!8-.\p e''!8-. \acciaccatura e''8 ais''8-. cis''8-. | % m.31
  \acciaccatura dis''8 b''8-. b'8-. \acciaccatura a''!8 b''8-. b'8-. | % m.32
  \acciaccatura g''8 b''8-. b'8-. \acciaccatura g''8 e'''8-.\f e''8-. | % m.33

  % System 2 (m. 34-38)
  \acciaccatura fis''8 dis'''8-. dis''8-. \acciaccatura a''!8 b''8-.\p b'8-. | % m.34
  \acciaccatura g''8 b''8-. b'8-. \acciaccatura cis'''8 g'''8-.\f g''8-. | % m.35
  \acciaccatura dis'''8 fis'''8-. fis''8-. \acciaccatura fis'''8 b'''8-. b''8-. | % m.36
  \acciaccatura g''8 b''8-. b'8-. \acciaccatura gis'''8 b'''8-. b''8-. | % m.37
  \acciaccatura a''!8 b''8-._\markup { \italic "dimin." } b'8-. \acciaccatura fis'''8 b'''8-. b''8-. | % m.38

  % System 3 (m. 39-43)
  \acciaccatura fis'''8 b'''8-. b''8-. \acciaccatura a'''8 b'''8-. b''8-. | % m.39
  \acciaccatura gis'''8 b'''8-.\p b''8-. \acciaccatura gis''8 b''8-. b'8-. | % m.40
  \acciaccatura gis''8 b''8-. b'8-. \acciaccatura fis''8 a''8-. b'8-. | % m.41
  \acciaccatura fis'''8 a'''8-. a''8-. \acciaccatura fis''8 a''8-. b'8-. | % m.42
  \acciaccatura fis''8 a''8-. b'8-. \acciaccatura e''8 gis''8-. b'8-. | % m.43

  % System 4 (m. 44-49)
  \acciaccatura e'''8 gis'''8-. gis''8-. \acciaccatura e''8 gis''8-. b'8-. | % m.44
  \acciaccatura e''8 gis''8-. b'8-. \acciaccatura dis''8 fis''8-. b'8-. | % m.45
  \acciaccatura cis'''8 e'''8-. ais''8-. \acciaccatura cis''8 e''8-. ais'8-. | % m.46
  \acciaccatura b''8 dis'''8-. b''8-. \acciaccatura a''!8 b''8-. fis''8-. | % m.47
  \acciaccatura gis'''8 b'''8-. b''8-. \acciaccatura gis''8 b''8-. b'8-. | % m.48
  \acciaccatura gis''8 b''8-. b'8-. \acciaccatura fis''8 a''8-. b'8-. | % m.49

  % System 5 (m. 50-55)
  \acciaccatura fis'''8 a'''8-. a''8-. \acciaccatura fis''8 a''8-. b'8-. | % m.50
  \acciaccatura fis''8 a''8-. b'8-. \acciaccatura e''8 gis''8-. b'8-. | % m.51
  \acciaccatura e'''8 gis'''8-. gis''8-. \acciaccatura e''8 gis''8-. b'8-. | % m.52
  \acciaccatura e''8 gis''8-. b'8-. \acciaccatura cis'''8 e'''8-. a''8-. | % m.53
  \acciaccatura dis'''8 fis'''8-. b''8-. \acciaccatura b''8 dis'''8-. a''8-. | % m.54
  \acciaccatura gis''8 e'''8-. e''8-. \acciaccatura d''8 e''8-. b'8-. | % m.55

  % System 6 (m. 56-61)
  \acciaccatura b'8 cis''8-._\markup { \italic "dolce." } e'16( a' cis'' e'' a'' cis''') | % m.56
  \acciaccatura gis''8 e'''8-. e''8-. \acciaccatura gis''8 d'''8-. e''8-. | % m.57
  \acciaccatura gis'8 b'8-. e'16( gis' b' e'' gis'' b'') | % m.58
  \acciaccatura a''8 d'''8-. e''8-. \acciaccatura a''8 cis'''8-. e''8-. | % m.59
  \acciaccatura e''8 a''8-. a'16( cis'' e'' a'' cis''' e''') | % m.60
  \acciaccatura d'''8 fis'''8-. a''8-. \acciaccatura fis'''8 a'''8-. a''8-. | % m.61

  % Page 3 (p. 32), System 1 (m. 62-67)
  \ottava #1
  \acciaccatura dis'''8 e'''8-. a''8-. \acciaccatura gis'''8 a'''8-. a''8-. | % m.62
  \acciaccatura gis'''8 b'''8-. e'''8-. \acciaccatura dis'''8 e'''8-. b''8-. | % m.63
  \acciaccatura b''8 cis'''8-. e''16( a'' cis''' e''' a''' cis'''') | % m.64
  \acciaccatura gis'''8 e''''8-. e'''8-. \acciaccatura gis'''8 d''''8-. e'''8-. | % m.65
  \acciaccatura gis''8 b''8-. e''16( gis'' b'' e''' gis''' b''') | % m.66
  \acciaccatura a'''8 d''''8-._\markup { \italic "cresc." } e'''8-. \acciaccatura a'''8 cis''''8-. e'''8-. | % m.67

  % System 2 (m. 68-73)
  \acciaccatura a'''8 e''''8->-. e''''16( cis'''' a''' e''' cis''' a'') | % m.68
  \ottava #0
  \acciaccatura fis'''8 a'''8->-. a'''16( fis''' d''' a'' fis'' d'') | % m.69
  cis''8-. e'''8-. b'8-. e'''8-. | % m.70
  a'4-> \acciaccatura a''8 cis'''8-.\f cis''8-. | % m.71
  \acciaccatura eis''8 cis'''8-. cis''8-. \acciaccatura dis''8 b''8-. b'8-. | % m.72
  \acciaccatura cis''8 a''8-. a'8-. \acciaccatura b'8 gis''8-. gis'8-. | % m.73

  % System 3 (m. 74-79)
  \acciaccatura a'8 fis''8-. fis'8-. \acciaccatura b'8 gis''8-. gis'8-. | % m.74
  \acciaccatura cis''8 a''8-. a'8-. \acciaccatura g''8 c'''8-.\sf c''8-. | % m.75
  \acciaccatura fis''8 b''8-. b'8-. \acciaccatura e''8 a''8-. a'8-. | % m.76
  \acciaccatura e''8 g''8-. g'8-. \acciaccatura c''8 g''8-.\sf g'8-. | % m.77
  \acciaccatura ais'8 fis''8-. fis'8-. \acciaccatura ais'8 e''8-. e'8-. | % m.78
  \acciaccatura b'8 dis''!8-.\ffz b'16( dis'' fis'' b'' dis''' fis''') | % m.79

  % System 4 (m. 80-85)
  \acciaccatura fis'''8 b'''8-. b''8-. \acciaccatura fis'''8 a'''8-. a''8-. | % m.80
  \acciaccatura e'''8 g'''8-. g''8-. \acciaccatura b''8 e'''8-. e''8-. | % m.81
  \acciaccatura g''8 e'''8-. e''8-. \acciaccatura a''8 fis'''8-. fis''8-. | % m.82
  \acciaccatura b''8 dis'''8-.\sf b'16( dis'' fis'' b'' dis''' fis''') | % m.83
  \acciaccatura fis'''8 b'''8-. b''8-. \acciaccatura fis'''8 a'''8-. a''8-. | % m.84
  \acciaccatura e'''8 g'''8-. g''8-. \acciaccatura b''8 e'''8-. e''8-. | % m.85

  % System 5 (m. 86-91)
  \acciaccatura g''8 e'''8-. e''8-. \acciaccatura a''8 fis'''8-. fis''8-. | % m.86
  \acciaccatura b''8 dis'''8-.\ff b'16( dis'' fis'' b'' dis''' fis''') | % m.87
  \acciaccatura e'''8 g'''8-.\sf b'''16( g''' e''' b'' g'' e'') | % m.88
  \acciaccatura dis''8 fis''8-. b'16( dis'' fis'' b'' dis''' fis''') | % m.89
  \ottava #1
  \acciaccatura e'''8 g'''8-.\sf b'''16( g''' e''' b'' g'' e'') | % m.90
  \ottava #0
  \acciaccatura dis''8 fis''8-. b'8-. \ottava #1 \acciaccatura ais'''8 b'''8-. b''8-. | % m.91

  % Page 4 (p. 33), System 1 (m. 92-97)
  \acciaccatura ais'''8 b'''8-._\markup { \italic "dim." } b''8-. \acciaccatura ais'''8 b'''8-. b''8-. | % m.92
  \acciaccatura ais'''8 b'''8-. \ottava #0 b'16\< cis'' dis'' e'' fis'' gis'' | % m.93
  a''!16 b'' cis''' dis''' \ottava #1 e''' fis''' gis''' a'''\! | % m.94
  \acciaccatura gis'''8 b'''8-.\p b''8-. \ottava #0 \acciaccatura gis''8 b''8-. b'8-. | % m.95
  \acciaccatura gis''8 b''8-. b'8-. \acciaccatura fis''8 a''8-. b'8-. | % m.96
  \acciaccatura fis'''8 a'''8-. a''8-. \acciaccatura fis''8 a''8-. b'8-. | % m.97

  % System 2 (m. 98-104)
  \acciaccatura fis''8 a''8-. b'8-. \acciaccatura e''8 gis''8-. b'8-. | % m.98
  \acciaccatura e'''8 gis'''8-. gis''8-. \acciaccatura e''8 gis''8-. b'8-. | % m.99
  \acciaccatura e''8 gis''8-. b'8-. \acciaccatura dis''8 fis''8-. b'8-. | % m.100
  \acciaccatura cis'''8 e'''8-. ais''8-. \acciaccatura cis''8 e''8-. ais'8-. | % m.101
  \acciaccatura b''8 dis'''8-. b''8-. \acciaccatura a''!8 b''8-. fis''8-. | % m.102
  \acciaccatura gis'''8 b'''8-. b''8-. \acciaccatura gis''8 b''8-. b'8-. | % m.103
  \acciaccatura gis''8 b''8-._\markup { \italic "cresc." } b'8-. \acciaccatura fis''8 a''8-. b'8-. | % m.104

  % System 3 (m. 105-111)
  \acciaccatura fis'''8 a'''8-. a''8-. \acciaccatura fis''8 a''8-. b'8-. | % m.105
  \acciaccatura fis''8 a''8-. b'8-. \acciaccatura e''8 gis''8-. b'8-. | % m.106
  \acciaccatura e'''8 gis'''8-. gis''8-. \acciaccatura e''8 gis''8-. b'8-. | % m.107
  \acciaccatura e''8 gis''8-. b'8-. \acciaccatura cis'''8 e'''8-. a''8-. | % m.108
  \acciaccatura dis'''8 fis'''8-. b''8-. \acciaccatura b''8 dis'''8-. a''8-. | % m.109
  \acciaccatura gis''8 e'''8-.\f e''8-. \ottava #1 \acciaccatura dis''''!8 e''''8-. e'''8-. | % m.110
  \acciaccatura dis''''8 e''''8-. e'''8-. \acciaccatura dis''''8 e''''8-. e'''8-. | % m.111

  % System 4 (m. 112-118)
  \acciaccatura a'''8 cis''''8-. e'''8-. \acciaccatura <b'' fis'''>8 a'''8-.\p a''8-. | % m.112
  \ottava #0
  \acciaccatura <gis'' b''>8 e'''8-. e''8-. \acciaccatura <dis'' fis''>8 b''8-. b'8-. | % m.113
  \acciaccatura gis''8 e'''8-.\f e''8-. \ottava #1 \acciaccatura dis''''!8 e''''8-. e'''8-. | % m.114
  \acciaccatura dis''''8 e''''8-. e'''8-. \acciaccatura dis''''8 e''''8-. e'''8-. | % m.115
  \acciaccatura a'''8 cis''''8-. e'''8-. \acciaccatura <b'' fis'''>8 a'''8-.\p a''8-. | % m.116
  \ottava #0
  \acciaccatura <gis'' b''>8 e'''8-. e''8-. \acciaccatura <dis'' fis''>8 b''8-. b'8-. | % m.117
  \acciaccatura b'8 gis''8-.\f b'8-. \acciaccatura gis''8 b''8-. e''8-. | % m.118

  % System 5 (m. 119-125)
  \acciaccatura fis''8 b''8-. b'8-. \acciaccatura b''8 dis'''8-. dis''8-. | % m.119
  \acciaccatura b''8 e'''8-. e''8-. \ottava #1 \acciaccatura e'''8 gis'''8-. b''8-. | % m.120
  \acciaccatura fis'''8 b'''8-. b''8-. \acciaccatura b'''8 dis''''8-. dis'''8-. | % m.121
  <e''' gis''' b''' e''''>8-.\arpeggio\ff e''''16( b''' gis''' e''' b'' gis'' | % m.122
  \ottava #0
  e''16 b' gis' e' \change Staff = "lower" \tuplet 5/4 { b16 gis e b, gis,) } \change Staff = "upper" | % m.123
  r4 <gis' b' e'' gis''>8-.\arpeggio\sf r8 | % m.124
  R2\fermata \bar "|." | % m.125
}

lower = {
  \clef bass
  \key e \major
  \time 2/4

  % Page 1 (p. 30), System 1 (m. 1-5)
  \grace s8 <e, e>8\sustainOn r8 <b e' gis'>8 r8\sustainOff | % m.1
  <dis, dis>8\sustainOn r8 <b fis' a'>8 r8\sustainOff | % m.2
  <b,, b,>8\sustainOn r8 <a dis' fis'>8 r8\sustainOff | % m.3
  <e, e>8\sustainOn r8 <b e' gis'>8 r8\sustainOff | % m.4
  <e, e>8_\markup { \italic "simile." } r8 <b e' gis'>8 r8 | % m.5

  % System 2 (m. 6-10)
  <a,, a,>8 r8 <a cis' fis'>8 r8 | % m.6
  <fis,, fis,>8 r8 <fis cis' e'>8 r8 | % m.7
  <b,, b,>8 r8 <a dis' fis'>8 r8 | % m.8
  <e, e>8 r8 <b e' gis'>8 r8 | % m.9
  <dis, dis>8 r8 <b fis' a'>8 r8 | % m.10

  % System 3 (m. 11-16)
  <b,, b,>8 r8 <a dis' fis'>8 r8 | % m.11
  <e, e>8 r8 <b e' gis'>8 r8 | % m.12
  <gis,, gis,>8 r8 <gis b e'>8 r8 | % m.13
  <a,, a,>8 r8 <a cis' fis'>8 r8 | % m.14
  <b,, b,>8 r8 <fis a b dis'>8 r8 | % m.15
  <e, e>8 r8 <gis b>8 r8 | % m.16

  % System 4 (m. 17-22)
  <dis, dis>8 r8 <dis fis b>8 r8 | % m.17
  <cis, cis>8 r8 <cis fis ais>8 r8 | % m.18
  <fis,, fis,>8 r8 <fis ais e'>8 r8 | % m.19
  <b,, b,>8 r8 <fis b dis'>8 r8 | % m.20
  <dis, dis>8 r8 <ais cis' dis' fisis'>8 r8 | % m.21
  <e, e>8 r8 <b e' gis'>8 r8 | % m.22

  % System 5 (m. 23-28)
  <fis, fis>8 r8 <cis' e' fis' ais'>8 r8 | % m.23
  <b, b>8 r8 \clef treble <b dis' fis'>8 r8 \clef bass | % m.24
  \grace s8 <dis, dis>8 r8 <dis fis b>8 r8 | % m.25
  <cis, cis>8 r8 <gis b cis' eis'>8 r8 | % m.26
  <fisis, fisis>8 r8 <fisis ais cis' e'!>8 r8 | % m.27
  <gis, gis>8 r8 <gis b dis'>8 r8 | % m.28

  % Page 2 (p. 31), System 1 (m. 29-33)
  <e, e>8 r8 <b e' gis'>8 r8 | % m.29
  <fis, fis>8 r8 <fis b dis'>8 r8 | % m.30
  <fis,, fis,>8 r8 <fis cis' e'>8 r8 | % m.31
  <b,, b,>8 r8 <dis' fis' a'!>8 r8 | % m.32
  <e' g'>8 r8 <ais,, ais,>8 r8 | % m.33

  % System 2 (m. 34-38)
  <b,, b,>8 r8 <dis' fis' a'!>8 r8 | % m.34
  <e' g'>8 r8 <ais,, ais,>8 r8 | % m.35
  <b,, b,>8 r8 <dis fis b>8 r8 | % m.36
  <e g cis'>8 r8 <eis gis d'>8 r8 | % m.37
  <fis a! dis'>8 r8 <b,, b,>8 r8 | % m.38

  % System 3 (m. 39-43)
  <dis, dis>8 r8 <fis, fis>8 r8 | % m.39
  <e, e>8 r8 <b e' gis'>8 r8 | % m.40
  <dis, dis>8 r8 <b fis' a'>8 r8 | % m.41
  <b,, b,>8 r8 <a dis' fis'>8 r8 | % m.42
  <e, e>8 r8 <b e' gis'>8 r8 | % m.43

  % System 4 (m. 44-49)
  <e, e>8 r8 <b e' gis'>8 r8 | % m.44
  <a,, a,>8 r8 <a cis' fis'>8 r8 | % m.45
  <fis,, fis,>8 r8 <fis cis' e'>8 r8 | % m.46
  <b,, b,>8 r8 <a dis' fis'>8 r8 | % m.47
  <e, e>8 r8 <b e' gis'>8 r8 | % m.48
  <dis, dis>8 r8 <b fis' a'>8 r8 | % m.49

  % System 5 (m. 50-55)
  <b,, b,>8 r8 <a dis' fis'>8 r8 | % m.50
  <e, e>8 r8 <b e' gis'>8 r8 | % m.51
  <gis,, gis,>8 r8 <gis b e'>8 r8 | % m.52
  <a,, a,>8 r8 <a cis' fis'>8 r8 | % m.53
  <b,, b,>8 r8 <fis a b dis'>8 r8 | % m.54
  <e, e>8 r8 <e gis d'>8 r8 | % m.55

  % System 6 (m. 56-61)
  a,8-.\sustainOn e8-. <a cis'>8-. e8-.\sustainOff | % m.56
  a,8-.\sustainOn e8-. <gis d'>8-. e8-.\sustainOff | % m.57
  e,8-.\sustainOn e8-. <gis d'>8-. e8-.\sustainOff | % m.58
  a,8-.\sustainOn e8-. <a cis'>8-. e8-.\sustainOff | % m.59
  cis8-.\sustainOn a8-. <cis' e'>8-. a8-.\sustainOff | % m.60
  d8-.\sustainOn a8-. <d' fis'>8-. a8-.\sustainOff | % m.61

  % Page 3 (p. 32), System 1 (m. 62-67)
  cis8\sustainOn \clef treble a8 <cis' e'>8 a8\sustainOff \clef bass | % m.62
  \grace s8 e8\sustainOn \clef treble gis8 <b e'>8 gis8\sustainOff | % m.63
  a8\sustainOn e'8 <a' cis''>8 e'8\sustainOff | % m.64
  a8\sustainOn e'8 <gis' d''>8 e'8\sustainOff \clef bass | % m.65
  \grace s8 e8\sustainOn \clef treble e'8 <gis' d''>8 e'8\sustainOff | % m.66
  a8\sustainOn e'8 <a' cis''>8 e'8\sustainOff \clef bass | % m.67

  % System 2 (m. 68-73)
  \grace s8 cis8-.\sustainOn a8-. <cis' e'>8-. a8-.\sustainOff | % m.68
  d8-.\sustainOn a8-. <d' fis'>8-. a8-.\sustainOff | % m.69
  e8-. <a cis' e'>8-. e8-. <gis d' e'>8-. | % m.70
  a8-. <cis' e'>8-. a8-. <cis' e'>8-. | % m.71
  gis8-. <b cis' eis'>8-. cis8-. <gis cis' eis'>8-. | % m.72
  fis8-. <cis' fis'>8-. b,8-. <fis a d'>8-. | % m.73

  % System 3 (m. 74-79)
  cis8 <a cis'>8 cis8 <eis b cis'>8 | % m.74
  fis8 <a cis'>8 e8 <g c' e'>8 | % m.75
  dis!8 <fis b dis'>8 b,8 <fis a dis'>8 | % m.76
  e8 <g b e'>8 c8 <e ais>8 | % m.77
  c8 <e ais>8 c8 <e ais>8 | % m.78
  b,8 <fis b>8 dis!8 <fis b>8 | % m.79

  % System 4 (m. 80-85)
  <b,, b,>8 <fis b dis'>8 <dis, dis>8 <fis a dis'>8 | % m.80
  <e, e>8 <e g b>8 <b,, b,>8 <b, e g>8 | % m.81
  <c, c>8 <c e g>8 <a,, a,>8 <c fis a>8 | % m.82
  <b,, b,>8 <dis fis b>8 b,8 <dis fis b>8 | % m.83
  <b,, b,>8 <fis b dis'>8 <dis, dis>8 <fis a dis'>8 | % m.84
  <e, e>8 <e g b>8 <b,, b,>8 <b, e g>8 | % m.85

  % System 5 (m. 86-91)
  <c, c>8 <c e g>8 <a,, a,>8 <c fis a>8 | % m.86
  <b,, b,>8\sustainOn r8 <fis b dis'>8 r8\sustainOff | % m.87
  <e, e>8\sustainOn r8 <g b e'>8 r8\sustainOff | % m.88
  <b,, b,>8\sustainOn r8 <fis b dis'>8 r8\sustainOff | % m.89
  <e, e>8\sustainOn r8 <g b e'>8 r8\sustainOff | % m.90
  <b,, b,>8\sustainOn r8 <b dis'>8-. r8\sustainOff | % m.91

  % Page 4 (p. 33), System 1 (m. 92-97)
  <dis' fis'>8-. r8 <eis' gis'>8-. r8 | % m.92
  <fis' a'!>8-. r8 <b,, b,>8 r8 | % m.93
  R2 | % m.94
  <e, e>8_\markup { \italic "col Ped." } r8 <b e' gis'>8 r8 | % m.95
  <dis, dis>8 r8 <b fis' a'>8 r8 | % m.96
  <b,, b,>8 r8 <a dis' fis'>8 r8 | % m.97

  % System 2 (m. 98-104)
  <e, e>8 r8 <b e' gis'>8 r8 | % m.98
  <e, e>8 r8 <b e' gis'>8 r8 | % m.99
  <a,, a,>8 r8 <a cis' fis'>8 r8 | % m.100
  <fis,, fis,>8 r8 <fis cis' e'>8 r8 | % m.101
  <b,, b,>8 r8 <a dis' fis'>8 r8 | % m.102
  <e, e>8 r8 <b e' gis'>8 r8 | % m.103
  <dis, dis>8 r8 <b fis' a'>8 r8 | % m.104

  % System 3 (m. 105-111)
  <b,, b,>8 r8 <a dis' fis'>8 r8 | % m.105
  <e, e>8 r8 <b e' gis'>8 r8 | % m.106
  <gis,, gis,>8 r8 <gis b e'>8 r8 | % m.107
  <a,, a,>8 r8 <a cis' fis'>8 r8 | % m.108
  <b,, b,>8 r8 <fis a b dis'>8 r8 | % m.109
  <e, e>8 r8 \clef treble \grace s8 <b' d''>8 r8 | % m.110
  <a' cis''>8 r8 <gis' bis'>8 r8 | % m.111

  % System 4 (m. 112-118)
  <a' cis''>8 r8 \clef bass \grace s8 <b,, b,>8 r8 | % m.112
  <b,, b,>8 r8 <b e' gis'>8 r8 | % m.113
  <e, e>8 r8 \clef treble \grace s8 <b' d''>8 r8 | % m.114
  <a' cis''>8 r8 <gis' bis'>8 r8 | % m.115
  <a' cis''>8 r8 \clef bass \grace s8 <b,, b,>8 r8 | % m.116
  <b,, b,>8 r8 <b e' gis'>8 r8 | % m.117
  <e, e>8 r8 <e gis b>8 r8 | % m.118

  % System 5 (m. 119-125)
  <b,, b,>8 r8 <fis a b dis'>8 r8 | % m.119
  <e, e>8 r8 <gis b e' gis'>8 r8 | % m.120
  <b,, b,>8 r8 <fis a b dis'>8 r8 | % m.121
  <e, gis, b, e>2\sustainOn | % m.122
  \once \override MultiMeasureRest.staff-position = #-6 R2 | % m.123
  <e,, e,>8\sf r8 <e gis b e'>8-.\arpeggio r8 | % m.124
  << { R2\fermata } { s4. s8\sustainOff } >> \bar "|." | % m.125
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
    \tempo 2 = 80
  }
}
