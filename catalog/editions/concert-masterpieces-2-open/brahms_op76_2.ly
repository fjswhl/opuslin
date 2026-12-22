\version "2.26.0"

\header {
  title = "8 Klavierstücke, Op. 76 — No. 2. Capriccio"
  composer = "Johannes Brahms (1833-1897)"
  tagline = ##f
}

rh = \change Staff = "right"
lh = \change Staff = "left"

global = {
  \key b \minor
  \time 2/4
  \set Score.tempoHideNote = ##t
  \tempo "Allegretto non troppo" 4 = 108

  \repeat volta 2 {
    s2*10 | % m. 1-10
  } \alternative {
    {
      s2*2 | % m. 11a-12a
    }
    {
      s2*2 \bar "||" % m. 11b-12b
    }
  }

  \grace s8 s2 | % m. 13
  s2*32 \bar "||" % m. 14-45

  \tempo "più tranquillo" 4 = 88
  s2*15 | % m. 46-60
  \grace s8 s2 | % m. 61
  s2*2 | % m. 62-63
  \tag #'midi { \tempo 4 = 78 }
  s2*3 \bar "||" % m. 64-66

  \grace s8 \tempo "a tempo" 4 = 108
  s2*47 | % m. 67-113
  \tag #'midi { \tempo 4 = 88 }
  s2*3 | % m. 114-116
  \tag #'midi { \tempo 4 = 72 }
  s2*2 | % m. 117-118
  \tag #'midi { \tempo 4 = 56 }
  s2 \bar "|." % m. 119
}

rhUpper = {
  \clef treble
  \key b \minor
  \time 2/4
  \mergeDifferentlyHeadedOn
  \mergeDifferentlyDottedOn

  % Page 1, System 1 (m. 1-5)
  \repeat volta 2 {
    \oneVoice
    b'16-.\p_\markup { \italic "grazioso" } d''-. fis''-. g''-. fis''-. b'-. fis''-. g''-. | % m. 1
    fis''16-. a'!-. fis''-. g''-. \acciaccatura fis''8 <b' fis'' b''>8.( e''16) | % m. 2
    b'16-. e''-. b''-. c'''!-. ais''-. e''-. ais''-. b''-. | % m. 3
    a''!16-. dis''-. a''-. b''-. \acciaccatura gis''8 <e'' gis'' e'''>8.( g''!16) | % m. 4
    <e'' g''>8 <fis'' a''>16-. <g'' b''>-. <e'' g''>16( <d''! fis''>) \acciaccatura <e'' g''>8 <d'' fis''>16-. <cis'' e''>16 | % m. 5

    % Page 1, System 2 (m. 6-10)
    <b' d''>8-. <cis'' e''>16-. <d'' fis''>-. <b' d''>16( <ais' cis''>) \acciaccatura <b' d''>8 <ais' cis''>16-. <gis' b'>-. | % m. 6
    \voiceOne
    ais'8-. dis''16->( cis'') b'8-. d''!16->( cis'') | % m. 7
    ais'8-. dis''16->( cis'') b'8-. d''!16->( cis'') | % m. 8
    ais'8-. cis''16( a'!) gis'8-. b'16( g'!) | % m. 9
    fis'8-. a'16( eis') r8 gis'16( d') | % m. 10
  } \alternative {
    {
      \oneVoice
      <ais cis'>16-.\arpeggio fis'-. ais'-. fis''-. eis''-.[ fis'-.] e''!-.[ fis''-.] | % m. 11a
      % Page 1, System 3 (m. 12a)
      dis''16-.[ fis'-.] d''!-.[ fis''-.] cis''-.[ fis'-.] c''!-.[ fis''-.] | % m. 12a
    }
    {
      <ais cis'>16-.\arpeggio fis'-. ais'-. fis''-. eis''-.[ fis'-.] e''!-.[ fis''-.] | % m. 11b
      fis''16-.[ g'-.] fis''-.[ g''-.] g''-.[ gis'-.] g''!-.[ gis''-.] | % m. 12b
    }
  }

  % Page 1, System 3 (m. 13-14)
  \acciaccatura gis''8 <a' fis'' a''>8\mp <d'' fis''>16-. <e'' g''>-. <e'' g''!>16( <d'' fis''>) <cis'' e''>-. <d'' fis''>-. | % m. 13
  <fis' a'>8-. <g' b'>16-. <a' cis''>-. <a' cis''>16( <g' b'>) <fis' a'>-. <g' b'>-. | % m. 14

  % Page 1, System 4 (m. 15-20)
  <cis' e'>8 <d' fis'>16-. <cis' e'>-. \acciaccatura a'8 <e' g'>8-> <d' fis'>16-. <cis' e'>-. | % m. 15
  <d' fis'>8 <b d'>16-. <a cis'>-. \acciaccatura fis'8 <b d'>8-> <a cis'>16-. <gis b>-. \clef bass | % m. 16
  \voiceOne
  e'8-. a16( gis) e'8-. a16( gis) | % m. 17
  \set PianoStaff.connectArpeggios = ##t
  e'8-. a16( gis) <e'>8-.\arpeggio a16( gis) | % m. 18
  \set PianoStaff.connectArpeggios = ##f
  \oneVoice
  <fis ais cis' e'>16-.\arpeggio\p \clef treble ais'16-. cis''-. e''-. dis''-.[ e'-.] d''!-.[ e''-.] | % m. 19
  <g! cis'>16-.[ g'!-. cis''-. g''-.] fis''-.[ g'-.] cis''-.[ e''-.] | % m. 20

  % Page 2, System 1 (m. 21-25)
  <a' fis'' a''>8\arpeggio <d'' fis''>16-. <e'' g''>-. <e'' g''>16( <d'' fis''>) <cis'' e''>-. <d'' fis''>-. | % m. 21
  <fis' a'>8-. <g' b'>16-. <a' cis''>-. <a' cis''>16( <g' b'>) <fis' a'>-. <g' b'>-. | % m. 22
  <cis' e'>8 <d' fis'>16-. <cis' e'>-. \acciaccatura a'8 <e' g'>8-> <d' fis'>16-. <cis' e'>-. | % m. 23
  <d' fis'>8 <b d'>16-. <a cis'>-. \acciaccatura fis'8 <b d'>8-> <a cis'>16-. <gis b>-. \clef bass | % m. 24
  \voiceOne
  e'8-. a16( gis) e'8-. a16( gis) | % m. 25

  % Page 2, System 2 (m. 26-30)
  \set PianoStaff.connectArpeggios = ##t
  e'8-. a16( gis) <e'>8-.\arpeggio a16( gis) | % m. 26
  \set PianoStaff.connectArpeggios = ##f
  \oneVoice
  <fis ais cis' e'>16-.\arpeggio\p \clef treble ais'16-. cis''-. e''-. dis''-.[ e'-.] d''!-.[ e''-.] | % m. 27
  cis''16-.[ e'-.] c''!-.[ e''-.] b'-.[ e'-.] bes'-.[ e''-.] | % m. 28
  \set PianoStaff.connectArpeggios = ##t
  \lh \stemUp <a>16-.\arpeggio \rh \stemNeutral f'!16-._\markup { \italic "sempre leggiero" } a'-. f''!-. e''-. f'-. ees''-. f''-. | % m. 29
  \set PianoStaff.connectArpeggios = ##f
  d''16-. f'!-. des''-. f''!-. c''!-. f'-. b'!-. f''-. | % m. 30

  % Page 2, System 3 (m. 31-35)
  \set PianoStaff.connectArpeggios = ##t
  \lh \stemUp <bis>16-.\arpeggio \rh \stemNeutral gis'16-. bis'-. gis''-. fis''!-. gis'-. f''!-. gis''-. | % m. 31
  \set PianoStaff.connectArpeggios = ##f
  eis''16-. fis'-. cis''-. fis''-. ais'-. fis'-. eis''-. fis''-. | % m. 32
  eis''16-. fis'-. cis''-. fis''-. ais'-. fis'-. eis''-. fis''-. | % m. 33
  eis''16-. fis'-. d''!-.-> g''!-. fis''-. fis'-. cis''-.-> g''-. | % m. 34
  fis''16-. fis'-. c''!-.-> g''-. \acciaccatura fis''8 <b' fis'' b''>8.( e''16) | % m. 35

  % Page 2, System 4 (m. 36-40)
  b'16-. e''-. b''-. c'''!-. ais''-. e''-. ais''-. b''-. | % m. 36
  a''!16-. dis''-. a''-. b''-. \acciaccatura gis''8 <e'' gis'' e'''>8.( g''!16) | % m. 37
  <e'' g''>8 <fis'' a''>16-. <g'' b''>-. <e'' g''>16( <d'' fis''>) \acciaccatura g''8 <d'' fis''>16-. <cis'' e''>-. | % m. 38
  <b' d''>8 <cis'' e''>16-. <d'' fis''>-. <b' d''>16( <ais' cis''>) <gis' b'>-. <ais' cis''>-. | % m. 39
  \voiceOne
  dis''8-. gis''16( fis'') e''8-. g''!16( fis'') | % m. 40

  % Page 2, System 5 (m. 41-45)
  dis''8-. gis''16( fis'') e''8-. g''!16( fis'') | % m. 41
  dis''8-. fis''16( d''!) cis''8-. e''16( c''!) | % m. 42
  b'8-. d''16( ais') r8 cis''16( g') | % m. 43
  \oneVoice
  \set PianoStaff.connectArpeggios = ##t
  <dis' fis'>16\arpeggio\p dis'-. fis'-. gis'-.^\markup { \italic "poco" } fis'-. dis'-. fis'-. gis'-. | % m. 44
  \set PianoStaff.connectArpeggios = ##f
  fis'16-.^\markup { \italic "a" } dis'-. fis'-. g'!-.^\markup { \italic "poco" } fis'-. d'!-. fis'-. g'-. | % m. 45

  % Page 3, System 1 (m. 46-50) — più tranquillo
  \voiceOne
  b'4^\markup { \italic "espress." } e''8(^\markup { \italic "m.d." } d'') | % m. 46
  c''!4 f''!8(^\markup { \italic "m.d." } e'') | % m. 47
  cis''4^\markup { \italic "sempre dolce" } bes''4->~ | % m. 48
  bes''8 cis''8(^\< d'' <c''! aes''>8\arpeggio\!~ | % m. 49
  <c'' aes''>8^\> b'8)\! c''!8(^\< <bes' g''>8\arpeggio\!~ | % m. 50
  % Page 3, System 2 (m. 51-54)
  <bes' g''>8^\> <a' fis''!>8)\!(^\< c'''! a''\! | % m. 51
  fis''8^\> ees'' c''!\! a') | % m. 52
  fis'8( g'4 a'8~ | % m. 53
  a'8)^\markup { \italic "dolce" } ais'(^\< \acciaccatura b'8 d''\!^\> cis'')\! | % m. 54

  % Page 3, System 3 (m. 55-58)
  r8 b'8(^\< \acciaccatura c''!8 f''!\!^\> e'')\! | % m. 55
  r8 c''!8( \acciaccatura cis''8 <cis'' bes''>4~ | % m. 56
  <cis'' bes''>8) bes''!4 bes''8(~ | % m. 57
  bes''8 f''! ees'' d'') | % m. 58

  % Page 3, System 4 (m. 59-62)
  r8 ais'8( \acciaccatura bis'8 <cis'' ais''>4~ | % m. 59
  <cis'' ais''>8) cis''8 \acciaccatura cisis''8 <cisis'' ais''>8 cisis''8( | % m. 60
  \acciaccatura dis''8 <e'' ais''>8) <dis''! ais''>4-> <cis''! ais''>8(^\markup { \italic "cantando" } | % m. 61
  b''8 fis'' e''! dis'') | % m. 62

  % Page 3, System 5 (m. 63-66)
  \oneVoice
  <gis' bis'>8( \tuplet 5/4 { cis''32 dis'' cis'' bis' cis'' } gis''8 bis') | % m. 63
  \tuplet 5/4 { cis''16(_\markup { \italic "dolce" } dis'' cis'' bis' cis'' } a''!4)~ | % m. 64
  \voiceOne
  a''8 b'8(^\> e''4~ | % m. 65
  e''4 ais'4)\! | % m. 66

  % Page 4, System 1 (m. 67-70) — a tempo
  \oneVoice
  \acciaccatura fis'8 <dis'' fis''>8->\p <b' dis''>16-. <cis'' e''>-. <cis'' e''>16( <b' dis''>) <ais' cis''>-. <b' dis''>-. | % m. 67
  <dis' fis'>8 <e' gis'>16-. <gis' b'>-. <fis' ais'>16( <e' gis'>) <dis' fis'>-. <e' gis'>-. | % m. 68
  <ais cis'>8 <b dis'>16-. <ais cis'>-. \acciaccatura fis'8 <cis' e'>8 <b dis'>16-. <ais cis'>-. | % m. 69
  <ais cis'>8 \clef bass <gis b>16 <fisis ais> \acciaccatura d'8 <gis b>8-> <fis! ais>16-. <eis gis>-. | % m. 70

  % Page 4, System 2 (m. 71-74)
  \voiceOne
  cis'8-. fis16( eis) cis'8-. fis16( eis) | % m. 71
  \set PianoStaff.connectArpeggios = ##t
  cis'8-. fis16( eis) <cis'>8-.\arpeggio fis16( eis) | % m. 72
  \set PianoStaff.connectArpeggios = ##f
  \oneVoice
  <cis eis gis cis'>16-.\arpeggio gis16-. eis-. cis-. s8 dis16-. cis'-. | % m. 73
  s8 eis16-. cis'-. s8 gis16-. cis'-. | % m. 74

  % Page 4, System 3 (m. 75-78)
  <d fis a d'>16-.\arpeggio-> a16-. fis-. d-. s8 e!16-. d'!-. | % m. 75
  s8 fis16-. d'-. s8 a16-. d'-. \clef treble | % m. 76
  <gis b e' gis'>16-.\arpeggio\sf e'-. b-. gis-. \voiceOne s16 <b gis'>16-.[ s16 <d' gis'>16-.] | % m. 77
  \oneVoice <cis' e' gis' cis''>16-.\arpeggio\sf gis'-. e'-. cis'-. \voiceOne s16 <dis' cis''>16-.[ s16 <eis' cis''>16-.] | % m. 78

  % Page 4, System 4 (m. 79-82)
  \oneVoice <fis' ais' cis'' fis''>16-.\arpeggio\rfz cis''-. ais'-. fis'-. \voiceOne s16 <gis' fis''>16-.[ s16 <ais' fis''>16-.] | % m. 79
  s16 <bis' fis''>16-.[ s16 <d'' fis''>-. s16 <e'' fis''>-. s16 <e''! fis''>-.] | % m. 80
  s16 <e'' fis''>16-.[ s16 <e''! fis''>-. s16 <e'' fis''>-. s16 <e''! fis''>-.] | % m. 81
  s16 <e'' fis''>16-.[ s16 <e'' fis''>-. s16 <cis'' e''>-. s16 <cis'' e'' fis''>-.] | % m. 82

  % Page 4, System 5 (m. 83-86) — p leggiero
  \oneVoice <b' b''>16-.\p_\markup { \italic "leggiero" } <d'' b''>-. <fis'' b''>-. <g'' b''>-. \voiceOne ais''16-. ais''-. ais''-. ais''-. | % m. 83
  a''!16 a'' a'' a'' gis'' gis'' gis'' gis''~ | % m. 84
  gis''16 g''! <e'' g''> <e'' g''> <e'' fis''> <e'' fis''> <e'' fis''> <e'' fis''> | % m. 85
  <dis'' f''!>16 <dis'' f''> <dis'' f''> <dis'' f''> <b' e''> <b' e''> <b' e''> <b' e''>~ | % m. 86

  % Page 4, System 6 (m. 87-90)
  <b' e''>16 b' b' b' b' b' b' b' | % m. 87
  r16 fis'16 fis' fis' fis' eis' eis' eis' \clef bass | % m. 88
  \oneVoice
  r16\p <fis ais>16-. dis'-. cis'-. r16 <eis b>-. d'!-. cis'-. | % m. 89
  r16 <fis ais>16-. dis'-. cis'-. r16 <eis b>-. d'!-. cis'-. | % m. 90

  % Page 5, System 1 (m. 91-94)
  r16 <fis ais>16-. cis'-. a!-. r16 <d! gis>-. b-. g!-. | % m. 91
  r16 <cis fis>16-. a-. eis-. r16 <b, fis>-. gis-. d-. | % m. 92
  r16 <ais, cis>16-. fis-. r16 r16 cis-. fis-. r16 | % m. 93
  r16 b,16-. fis-. r16 r16 fis,-. fis-. r16 | % m. 94

  % Page 5, System 2 (m. 95-99)
  r4_\markup { \italic "sempre" \dynamic p } r16 \clef treble \voiceOne cis'16-.[ fis'-.] r16 | % m. 95
  r16 c''!16-.[ fis''-.] r16 r16 b''16[ e''] r16 | % m. 96
  \oneVoice r4 r16 \voiceOne e'16-.[ ais'-.] r16 | % m. 97
  r16 dis''16-.[ a''-.] r16 r16 e'''16[ b'' g''!] | % m. 98
  \oneVoice
  r16 <e'' g''>16-. <fis'' a''>-. <g'' b''>-. <e'' g''>16( <d'' fis''>) \acciaccatura g''8 <d'' fis''>16-. <cis'' e''>-. | % m. 99

  % Page 5, System 3 (m. 100-104)
  r16 <b' d''>16-. <cis'' e''>-. <d'' fis''>-. <b' d''>16(_\markup { \italic "dim. sempre" } <ais' cis''>) <gis' b'>-. <ais' cis''>-. | % m. 100
  \voiceOne
  dis''8-. gis''16( fis'') e''8-. g''!16( fis'') | % m. 101
  dis''8-. gis''16( fis'') e''8-. g''!16( fis'') | % m. 102
  dis''8-. fis''16( d''!) r8 e''16( ais') | % m. 103
  r8 d''!16( gis') r8 cis''16( g'!) | % m. 104

  % Page 5, System 4 (m. 105-109)
  r8 b'16( fis') r8 a'16( e') | % m. 105
  r8 fis'16( d'!) r8 e'16( ais) | % m. 106
  r8 e'16( ais) r8 e'16( ais) | % m. 107
  \oneVoice
  <dis'' fis''>8_\markup { \italic "sempre più" \dynamic p } <b' dis''>16-. <cis'' e''>-. <cis'' e''>16( <b' dis''>) <ais' cis''>-. <b' dis''>-. | % m. 108
  \voiceOne
  fis'8 b'16( g'!) fis'8 b'16( g') | % m. 109

  % Page 5, System 5 (m. 110-114)
  \oneVoice
  <dis' fis'>8 <b dis'>16-. <cis' e'>-. <cis' e'>16( <b dis'>) <ais cis'>-. <b dis'>-. | % m. 110
  \voiceOne
  r8 e'16( ais) r8 e'16( ais) | % m. 111
  r8 e'16( bes) r8 f'!16( b!) | % m. 112
  r8 g'16( e') r8 f'!16( b!) | % m. 113
  r8^\markup { \italic "rit. dim." } e'16( bes) r8 f'!16( b!) | % m. 114

  % Page 5, System 6 (m. 115-119)
  r8 g'16( e') r8 fis'16( dis') | % m. 115
  r8 fis'16( dis') r8 fis'16( dis') | % m. 116
  r4 gis'16( e') r8 | % m. 117
  r4 a'16( e') r8 | % m. 118
  r4 dis''8( fis')\fermata | % m. 119
}

rhLower = {
  \clef treble
  \key b \minor
  \time 2/4
  \voiceTwo

  \repeat volta 2 {
    s2*6 | % m. 1-6
    fis'4 eis' | % m. 7
    fis'4 eis' | % m. 8
    fis'4(\> d' | % m. 9
    cis'4 b)\! | % m. 10
  } \alternative {
    {
      s2*2 | % m. 11a-12a
    }
    {
      s2*2 | % m. 11b-12b
    }
  }

  \grace s8 s2 | % m. 13
  s2*3 | % m. 14-16
  e8(\< f! e f | % m. 17
  e8\! d\> <cis>\arpeggio dis)\! | % m. 18
  s2*6 | % m. 19-24
  e8( f! e f | % m. 25
  e8 d <cis>\arpeggio dis) | % m. 26
  s2*13 | % m. 27-39
  b'4 ais' | % m. 40
  b'4 ais' | % m. 41
  b'4( g'\> | % m. 42
  fis'4 e')\! | % m. 43
  s2*2 | % m. 44-45

  % Page 3, System 1 (m. 46-50)
  f'!16-.\p d'-. f'-. g'-. f'-._\markup { \italic "m.s." } d'-. f'-. g'-. | % m. 46
  g'16-. e'-. g'-. a'-. g'-._\markup { \italic "m.s." } e'-. g'-. a'-. | % m. 47
  g'16-. e'-. g'-. a'-. s4 | % m. 48
  s2 | % m. 49
  s2 | % m. 50

  % Page 3, System 2 (m. 51-54)
  s2 | % m. 51
  s2 | % m. 52
  s2 | % m. 53
  f'!16-. d'-. f'-. g'-. f'-._\markup { \italic "m.s." } d'-. f'-. g'-. | % m. 54

  % Page 3, System 3 (m. 55-58)
  g'16-. e'-. g'-. a'-. g'-._\markup { \italic "m.s." } e'-. g'-. a'-. | % m. 55
  g'16-. e'-. g'-. a'-. s4 | % m. 56
  s2 | % m. 57
  s2 | % m. 58

  % Page 3, System 4 (m. 59-62)
  s2 | % m. 59
  s2 | % m. 60
  \grace s8 s2 | % m. 61
  b'2 | % m. 62

  % Page 3, System 5 (m. 63-66)
  s2*4 | % m. 63-66

  % Page 4, System 1 (m. 67-70)
  \grace s8 s2 | % m. 67
  s2*3 | % m. 68-70

  % Page 4, System 2 (m. 71-74)
  cis8( d! cis d | % m. 71
  cis8 b, <ais,>\arpeggio bis,) | % m. 72
  s2*2 | % m. 73-74

  % Page 4, System 3 (m. 75-78)
  s2*2 | % m. 75-76
  s4 ais16-.[ s16 cis'-.] s16 | % m. 77
  s4 d'16-.[ s16 e'!-.] s16 | % m. 78

  % Page 4, System 4 (m. 79-82)
  s4 g'16-.[_\< s16 a'!-.] s16 | % m. 79
  b'16-.[ s16 cis''-. s16 dis''-. s16\! eis''-.] s16 | % m. 80
  g''16-._\markup { \italic "dim. (senza rit.)" }[ s16 eis''-. s16 g''-. s16 eis''-.] s16 | % m. 81
  g''16-.[ s16 gis''-. s16 a''-. s16 ais''-.] s16 | % m. 82

  % Page 4, System 5 (m. 83-86)
  s4 fis''16 b' fis'' g'' | % m. 83
  fis''16 a'! fis'' g'' e'' d'' cis''! e''~ | % m. 84
  e''16 e'' c''! b' ais' fis' ais' b' | % m. 85
  a'!16 f'! a' b' a' gis' g'! fis'~ | % m. 86

  % Page 4, System 6 (m. 87-90)
  fis'16 <e' g'> <fis' a'> <g' b'> <e' g'> <d' fis'> <d' fis'> <cis' e'> | % m. 87
  <b d' fis'>8 <cis' e'>16 <d' fis'> <b d'> <ais cis'> <ais cis'> <gis b> | % m. 88
  s2*2 | % m. 89-90

  % Page 5, System 1 (m. 91-94)
  s2*4 | % m. 91-94

  % Page 5, System 2 (m. 95-99)
  s4 s8. g'16-. | % m. 95
  <a! c'! fis'>16-.\arpeggio r16 r16 g''16-. <gis' b' fis''>16-.\arpeggio r16 r8 | % m. 96
  s4 s8. b'16-. | % m. 97
  <f'! a'!>16-.\arpeggio r16 r16 b''16-. <e'' gis''>16-.\arpeggio r16 r8 | % m. 98
  s2 | % m. 99

  % Page 5, System 3 (m. 100-104)
  s2 | % m. 100
  b'8( ais' b' gis') | % m. 101
  b'8( ais' b' gis') | % m. 102
  b'8( a'! gis' g'! | % m. 103
  fis'8 eis' fis' e'!) | % m. 104

  % Page 5, System 4 (m. 105-109)
  dis'8( d'! cis' c'! | % m. 105
  b8 a gis g!) | % m. 106
  fis8( g fis g) | % m. 107
  s2 | % m. 108
  dis'8( e' dis' e') | % m. 109

  % Page 5, System 5 (m. 110-114)
  s2 | % m. 110
  fis8( g fis g) | % m. 111
  fis8(\< g gis a)\! | % m. 112
  bes4.(\> a8)\! | % m. 113
  fis8(\p_\markup { \italic "una corda" } g gis a) | % m. 114

  % Page 5, System 6 (m. 115-119)
  bes4.( a8~ | % m. 115
  a4) a4( | % m. 116
  gis2-> | % m. 117
  g!2-> | % m. 118
  fis4->\fermata) dis'4\fermata | % m. 119
}

lhUpper = {
  \clef bass
  \key b \minor
  \time 2/4
  \oneVoice

  % Page 1, System 1 (m. 1-5)
  \repeat volta 2 {
    b,8-. <fis b d'>8-.-> ais,8-. <fis ais cis'>8-.-> | % m. 1
    a,!8-. <fis a! c'!>8-.-> gis,8-. <gis b>8-. | % m. 2
    g,!8-. <g! b e'>8-.-> fis,8-. <fis cis' e'>8-.-> | % m. 3
    f,!8-. <f! b dis'>8-.-> e,8-. <e b e'>8-. | % m. 4
    e,8-. <g b e'>8-. fis,8-. <fis b d'!>8-. | % m. 5

    % Page 1, System 2 (m. 6-10)
    gis,8-. <gis b d'>8-. eis,8-. <eis b cis'>8-. | % m. 6
    fis,8-. <cis cis'>8-. d,8-. <cis cis'>8-. | % m. 7
    fis,8-. <cis cis'>8-. d,8-. <cis cis'>8-. | % m. 8
    fis,8-. <cis cis'>8-. b,,8-. <b, b>8-. | % m. 9
    cis,8-. <cis a>8-. cis,8-. <cis eis>8-. | % m. 10
  } \alternative {
    {
      <fis, cis>8-. r8 s4 | % m. 11a
      s2 | % m. 12a
    }
    {
      <fis, cis>8-. r8 s4 | % m. 11b
      s2 | % m. 12b
    }
  }

  % Page 1, System 3 (m. 13-14)
  \grace s8 d,8-. <a d' a'>8-.-> d,8-. <a d' a'>8-.-> | % m. 13
  d,8-. <d a d'>8-.-> d,8-. <d a d'>8-.-> | % m. 14

  % Page 1, System 4 (m. 15-20)
  d,8-. <a, d a>8-.-> d,8-. <a, d a>8-.-> | % m. 15
  d,8-. d8-.-> d,8-. d8-.-> | % m. 16
  <cis, cis>8-. <d, d>8-. <cis, cis>8-. <d, d>8-. | % m. 17
  <cis, cis>8-. <b,, b,>8-. <a,, a,>8-. <g,, g,>8-. | % m. 18
  <fis,, fis,>8-. r8 s4 | % m. 19
  <g,, g,>8-. r8 s4 | % m. 20

  % Page 2, System 1 (m. 21-25)
  d,8-. <a d' a'>8-.-> d,8-. <a d' a'>8-.-> | % m. 21
  d,8-. <d a d'>8-.-> d,8-. <d a d'>8-.-> | % m. 22
  d,8-. <a, d a>8-.-> d,8-. <a, d a>8-.-> | % m. 23
  d,8-. d8-.-> d,8-. d8-.-> | % m. 24
  <cis, cis>8-. <d, d>8-. <cis, cis>8-. <d, d>8-. | % m. 25

  % Page 2, System 2 (m. 26-30)
  <cis, cis>8-. <b,, b,>8-. <a,, a,>8-. <g,, g,>8-. | % m. 26
  <fis,, fis,>8-. r8 s4 | % m. 27
  s2 | % m. 28
  \set PianoStaff.connectArpeggios = ##t
  <f!>8\arpeggio f,!8-.[ g,-. a,-.] | % m. 29
  \set PianoStaff.connectArpeggios = ##f
  bes,8-. b,!-. c!-. des-. | % m. 30

  % Page 2, System 3 (m. 31-35)
  \set PianoStaff.connectArpeggios = ##t
  <gis>8\arpeggio gis,8-.[ ais,-. bis,-.] | % m. 31
  \set PianoStaff.connectArpeggios = ##f
  cis8-. dis-. fis-. ais-. \clef treble | % m. 32
  b8-. dis'-. fis'-. ais'-. | % m. 33
  b'8-. b-. ais'-. ais-. | % m. 34
  a'!8-. a!-. gis'-. gis-. \clef bass | % m. 35

  % Page 2, System 4 (m. 36-40)
  g'!8-. g!-. fis'-. fis-. | % m. 36
  f'!8-. f!-. e'-. e-. | % m. 37
  e,8-. <g b e'>8-. fis,8-. <fis b d'>8-. | % m. 38
  gis,8-. <gis b d'>8-. eis,8-. <eis b cis'>8-. | % m. 39
  fis,8-. <fis fis'>8-> fis,8-. <fis fis'>8-> | % m. 40

  % Page 2, System 5 (m. 41-45)
  fis,8-. <fis fis'>8-> fis,8-. <fis fis'>8-> | % m. 41
  b,8-. <fis b>8-. e,8-. <e g>8-. | % m. 42
  fis,8-. <fis b>8-. fis,8-. <fis ais>8-. | % m. 43
  \set PianoStaff.connectArpeggios = ##t
  <b, fis>8-.\arpeggio b8-. r4 | % m. 44
  \set PianoStaff.connectArpeggios = ##f
  b,,8-. b,8-. r4 | % m. 45

  % Page 3, System 1 (m. 46-50) — più tranquillo
  g,8-. g8-. r4 | % m. 46
  g,8-. g8-. r4 | % m. 47
  g,8-. g8-. g'16-. e'-. cis'-. g,-. | % m. 48
  \stemDown g16-.^\markup { \italic "m.s." } \rh e'16-. g'-. a'-. f'!-. d'-. \lh g16-. g,-. | % m. 49
  g16-. \rh d'16-. f'!-. g'-. e'-. c'!-. \lh g16-. g,-. | % m. 50

  % Page 3, System 2 (m. 51-54)
  g16-. c'!-. <g ees'>-. \rh c''!16-. a'-. fis'!-. ees'-. c'!-. \lh | % m. 51
  \stemNeutral
  a16-. c'!-. fis-. a-. ees-. fis-. c!-. ees-. | % m. 52
  \voiceOne
  \rh \stemDown c'!16 a \lh \stemUp b16-. d'-. des'-. c'!-. cis'-. d'!-. | % m. 53
  \oneVoice
  g,8-. g8-. s4 | % m. 54

  % Page 3, System 3 (m. 55-58)
  g,8-. g8-. s4 | % m. 55
  g,8-. g8-. g'16-. e'-. cis'-. bes-. | % m. 56
  g16-.\< e-. g,-. cis-. e-. g-. bes-. cis'-.\! | % m. 57
  f,!16-.\> d-. f!-. bes-. d'-. f'!-. \rh \stemDown bes'16-. f'!16-.\! \lh \stemNeutral | % m. 58

  % Page 3, System 4 (m. 59-62)
  \voiceOne
  \rh \stemDown gis'16-. e'!-. \lh \stemUp cis'16-. ais-. fis!-. e-. cis-. fis,-. | % m. 59
  \rh \stemDown ais'16-. \lh \stemUp eis'16-. cis'-. gis-. ais,,16-.\< gis-. eis-. ais,-. | % m. 60
  \oneVoice
  \grace s8 fis,16-. dis'-. ais-. fis-. e,!-. b-. g-. e-.\! | % m. 61
  dis,16-. b,-. dis-. fis-. b-. dis'-. fis'-. fis-. | % m. 62

  % Page 3, System 5 (m. 63-66)
  e,16-.\< cis-. e-. gis-. cis'-. e'-. gis'-. gis-.\! | % m. 63
  eis,16-. cis-. eis-. gis-. cis,16-.^\markup { \italic "poco rit." } fis-. a-. cis'-. | % m. 64
  fis,,16-.\> fis,-. e!-. fis-. b-. d'-. \rh \stemDown g'16-._\markup { \italic "m.d." } b'-. | % m. 65
  ais'16 e' \lh \stemNeutral cis'16-. ais-. fis-. e-. cis-. fis,-.\! | % m. 66

  % Page 4, System 1 (m. 67-70) — a tempo
  \grace s8 b,,16-. fis,-. b,-. fis-. fis'4-> | % m. 67
  b,,16-. fis,-. b,-. fis-. b4-> | % m. 68
  b,,16-. fis,-. b,-. fis-. <b, g!>4-> | % m. 69
  b,,16-. fis,-. b,-. fis-. <b, d!>4-> | % m. 70

  % Page 4, System 2 (m. 71-74)
  ais,,16-. ais,-. <b,, b,>8-. ais,,16-. ais,-. <b,, b,>8-. | % m. 71
  ais,,16-. ais,-. <gis,, gis,>8-. fis,,16-. fis,-. <eis,, eis,>8-. | % m. 72
  <cis,, cis,>8-. r8 d!16-.\p cis,-. s8 | % m. 73
  e!16-.\< cis,-. s8 fis16-. cis,-. s8\! | % m. 74

  % Page 4, System 3 (m. 75-78)
  <d,, d,>8-. r8 dis16-.\p d,-. s8 | % m. 75
  eis16-.^\markup { \italic "cresc." } d,-. s8 gis16-. d,-. s8 | % m. 76
  <e,, e,>8-. r8 s4 | % m. 77
  <cis, cis>8-. r8 s4 | % m. 78

  % Page 4, System 4 (m. 79-82)
  <fis,, fis,>16-. cis-. ais-. fis-. s4 | % m. 79
  s2*3 | % m. 80-82

  % Page 4, System 5 (m. 83-86) — p leggiero
  b,16-. fis'-. d'-. fis-. b,-. e'-. cis'-. fis-. | % m. 83
  b,16-. dis'-. c'!-. fis-. b,-. e'-. b-. gis-. | % m. 84
  b,16-. b-. g!-. e-. b,-. cis'-. ais-. fis-. | % m. 85
  b,16-. dis'-. b-. a!-. b,-. e'-. <e b>-. g!-. | % m. 86

  % Page 4, System 6 (m. 87-90)
  e,16-. d'-. b-. r16 fis,-. d'-. a-. r16 | % m. 87
  gis,16-. gis-. d-. r16 cis,-. eis-. cis-. r16 | % m. 88
  fis,,16-. fis,-. cis-. r16 d,-. gis,-. cis-. r16 | % m. 89
  fis,,16-. fis,-. cis-. r16 d,-. gis,-. cis-. r16 | % m. 90

  % Page 5, System 1 (m. 91-94)
  fis,,16-. fis,-. cis-. r16 b,,-. b,-. d-. r16 | % m. 91
  cis,16-. a,-. cis-. r16 cis,-. gis,-. cis-. r16 | % m. 92
  <fis,, fis,>16-. r16 r16 <fis fis'>-. <gis eis'>-. r16 r16 <ais e'!>-. | % m. 93
  <b dis'>16-. r16 r16 <gis d'!>-. <ais cis'>-. r16 r16 fis,,-. | % m. 94

  % Page 5, System 2 (m. 95-99)
  \voiceOne
  s16 d16-.[ fis-.] s16 s4 | % m. 95
  \oneVoice s4 s8. e16-. | % m. 96
  \voiceOne
  s16 e16-.[ b-.] s16 s4 | % m. 97
  \oneVoice s2 | % m. 98
  e,8-. <g b>8-. fis,8-. <fis b>8-. | % m. 99

  % Page 5, System 3 (m. 100-104)
  gis,8-. <gis b>8-. eis,8-. <gis cis'>8-. | % m. 100
  fis,8-. <fis dis'>8-. fis,8-. <fis cis'>8-. | % m. 101
  fis,8-. <fis dis'>8-. fis,8-. <fis cis'>8-. | % m. 102
  b,8-. <b dis'>8-. e,8-. <e b>8-. | % m. 103
  fis,8-. <fis b>8-. fis,8-. <fis ais>8-. | % m. 104

  % Page 5, System 4 (m. 105-109)
  b,8-. <fis b>8-. e,8-. <e g>8-. | % m. 105
  eis,8-. <cis eis>8-. fis,8-. <cis fis>8-. | % m. 106
  b,,8-. b,8-. b,,8-. b,8-. | % m. 107
  \voiceOne fis2 | % m. 108
  \oneVoice b,,8-. b,8-. b,,8-. b,8-. | % m. 109

  % Page 5, System 5 (m. 110-114)
  \voiceOne fis2 | % m. 110
  \oneVoice b,,8-. b,8-. b,,8-. b,8-. | % m. 111
  c,!8-. c!8-. c,8-. c8-. | % m. 112
  c,!8-. c!8-. c,8-. c8-. | % m. 113
  c,!8-. c!8-. c,8-. c8-. | % m. 114

  % Page 5, System 6 (m. 115-119)
  c,!8-. c!8-. c,8-. c8-. | % m. 115
  c,!8-. c!8-. b,,8-. b,8-. | % m. 116
  b,,8-. b,8-. b,,8-. b,8-. | % m. 117
  b,,8-. b,8-. b,,8-. b,8-. | % m. 118
  b,,8-. r8 <b, fis b>4\fermata | % m. 119
}

lhLower = {
  \clef bass
  \key b \minor
  \time 2/4
  \voiceTwo

  \repeat volta 2 {
    s2*10 | % m. 1-10
  } \alternative {
    { s2*2 | } % m. 11a-12a
    { s2*2 | } % m. 11b-12b
  }

  \grace s8 s2 | % m. 13
  s2*39 | % m. 14-52
  g,8-. s4. | % m. 53
  s2*5 | % m. 54-58
  fis,!8-. s4. | % m. 59
  eis,8-. s4. | % m. 60
  \grace s8 s2 | % m. 61
  s2*5 | % m. 62-66
  \grace s8 s2 | % m. 67
  s2*27 | % m. 68-94

  % Page 5, System 2 (m. 95-97)
  b,,16-. r16 r16 b16-. <ais, cis fis>16-.\arpeggio r16 r8 | % m. 95
  s2 | % m. 96
  <g,! b,>16-.\arpeggio r16 r16 c'!16-. <fis ais>16-.\arpeggio r16 r8 | % m. 97
  s2*10 | % m. 98-107

  % Page 5, System 4-5 (m. 108, 110)
  b,8-. b-. b,-. b-. | % m. 108
  s2 | % m. 109
  b,8-. r8 b,8-. r8 | % m. 110
  s2*9 | % m. 111-119
}

pedal = {
  \repeat volta 2 {
    s2_\markup { \italic "senza Ped." } | % m. 1
    s4 s8\sustainOn s8\sustainOff | % m. 2
    s2 | % m. 3
    s4 s8\sustainOn s8\sustainOff | % m. 4
    s2*2 | % m. 5-6
    s4\sustainOn s4\sustainOff\sustainOn | % m. 7
    s4\sustainOff\sustainOn s4\sustainOff\sustainOn | % m. 8
    s8\sustainOff\sustainOn s8\sustainOff s8\sustainOn s8\sustainOff | % m. 9
    s8\sustainOn s8\sustainOff s8\sustainOn s8\sustainOff | % m. 10
  } \alternative {
    {
      s4\sustainOn s8 s8\sustainOff | % m. 11a
      s2 | % m. 12a
    }
    {
      s4\sustainOn s8 s8\sustainOff | % m. 11b
      s2 | % m. 12b
    }
  }

  \grace s8 s2 | % m. 13
  s2*3 | % m. 14-16
  s2_\markup { \italic "senza Ped." } | % m. 17
  s2 | % m. 18
  s4\sustainOn s8 s8\sustainOff | % m. 19
  s4\sustainOn s8 s8\sustainOff | % m. 20
  s2*6 | % m. 21-26
  s4\sustainOn s8 s8\sustainOff | % m. 27
  s2*7 | % m. 28-34
  s4 s8\sustainOn s8\sustainOff | % m. 35
  s2 | % m. 36
  s4 s8\sustainOn s8\sustainOff | % m. 37
  s2*2 | % m. 38-39
  s4\sustainOn s4\sustainOff\sustainOn | % m. 40
  s4\sustainOff\sustainOn s8\sustainOff\sustainOn s8\sustainOff | % m. 41
  s2*2 | % m. 42-43
  s4\sustainOn s8\sustainOff s8 | % m. 44
  s4\sustainOn s8\sustainOff s8 | % m. 45

  % più tranquillo (m. 46-66)
  s4\sustainOn s8\sustainOff s8 | % m. 46
  s4\sustainOn s8\sustainOff s8 | % m. 47
  s2\sustainOn | % m. 48
  s8 s8\sustainOff s4\sustainOn | % m. 49
  s8 s8\sustainOff s4\sustainOn | % m. 50
  s8\sustainOff s8\sustainOn s4 | % m. 51
  s4 s8\sustainOff s8 | % m. 52
  s2 | % m. 53
  s4\sustainOn s8\sustainOff s8 | % m. 54
  s4\sustainOn s8 s8\sustainOff | % m. 55
  s8\sustainOn s8\sustainOff s4\sustainOn | % m. 56
  s4 s8 s8\sustainOff | % m. 57
  s4\sustainOn s8 s8\sustainOff | % m. 58
  s4\sustainOn s8 s8\sustainOff | % m. 59
  s4\sustainOn s4\sustainOff\sustainOn | % m. 60
  \grace s8 s2\sustainOff\sustainOn | % m. 61
  s4\sustainOff\sustainOn s8 s8\sustainOff | % m. 62
  s4\sustainOn s8 s8\sustainOff | % m. 63
  s4\sustainOn s4\sustainOff\sustainOn | % m. 64
  s2\sustainOff\sustainOn | % m. 65
  s4\sustainOff\sustainOn s8 s8\sustainOff | % m. 66

  % a tempo (m. 67-119)
  \grace s8 s4\sustainOn s4\sustainOff | % m. 67
  s4\sustainOn s4\sustainOff | % m. 68
  s4\sustainOn s4\sustainOff | % m. 69
  s4\sustainOn s4\sustainOff | % m. 70
  s2*2 | % m. 71-72
  s4\sustainOn s4\sustainOff | % m. 73
  s2 | % m. 74
  s4\sustainOn s4\sustainOff | % m. 75
  s2 | % m. 76
  s4\sustainOn s8\sustainOff s8 | % m. 77
  s4\sustainOn s8\sustainOff s8 | % m. 78
  s4\sustainOn s8\sustainOff s8 | % m. 79
  s2*3 | % m. 80-82
  s2_\markup { \italic "un poco col Ped." } | % m. 83
  s2*5 | % m. 84-88
  s8.\sustainOn s16\sustainOff s8.\sustainOn s16\sustainOff | % m. 89
  s2_\markup { \italic "simile" } | % m. 90
  s2*4 | % m. 91-94
  s8.\sustainOn s16\sustainOff s8.\sustainOn s16\sustainOff | % m. 95
  s8.\sustainOn s16\sustainOff s8.\sustainOn s16\sustainOff | % m. 96
  s2_\markup { \italic "Ped. simile" } | % m. 97
  s2 | % m. 98
  s2_\markup { \italic "senza Ped." } | % m. 99
  s2 | % m. 100
  s8\sustainOn s8\sustainOff s8\sustainOn s8\sustainOff | % m. 101
  s8\sustainOn s8\sustainOff s8\sustainOn s8\sustainOff | % m. 102
  s2_\markup { \italic "simile" } | % m. 103
  s2*3 | % m. 104-106
  s2_\markup { \italic "senza Ped." } | % m. 107
  s4\sustainOn s4\sustainOff\sustainOn | % m. 108
  s2\sustainOff | % m. 109
  s4\sustainOn s4\sustainOff\sustainOn | % m. 110
  s2\sustainOff | % m. 111
  s2*6 | % m. 112-117
  s2\sustainOn | % m. 118
  s4\sustainOff\sustainOn s8 \tag #'midi { s8\sustainOff } \tag #'layout { s8 } | % m. 119
}

\score {
  \removeWithTag #'midi
  \new PianoStaff <<
    \new Staff = "right" <<
      \global
      \new Voice = "rhUpper" \rhUpper
      \new Voice = "rhLower" \rhLower
    >>
    \new Staff = "left" <<
      \global
      \new Voice = "lhUpper" \lhUpper
      \new Voice = "lhLower" \lhLower
      \new Voice = "pedal" \pedal
    >>
  >>
  \layout { }
}

\score {
  \removeWithTag #'layout
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" <<
        \global
        \new Voice = "rhUpper" \rhUpper
        \new Voice = "rhLower" \rhLower
      >>
      \new Staff = "left" <<
        \global
        \new Voice = "lhUpper" \lhUpper
        \new Voice = "lhLower" \lhLower
        \new Voice = "pedal" \pedal
      >>
    >>
  }
  \midi {
    \tempo 4 = 108
  }
}
