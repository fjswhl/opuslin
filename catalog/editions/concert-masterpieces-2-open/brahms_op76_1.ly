\version "2.26.0"

\header {
  title = "8 Klavierstücke, Op. 76 — No. 1. Capriccio"
  composer = "Johannes Brahms (1833-1897)"
  tagline = ##f
}

rh = \change Staff = "right"
lh = \change Staff = "left"

global = {
  \key fis \minor
  \time 6/8
  \set Score.tempoHideNote = ##t
  \tempo "Un poco agitato" 4. = 60
  s2.*37 | % m.1-37
  \tempo "a tempo" 4. = 60
  s2.*14 | % m.38-51
  \tempo "poco a poco in tempo" 4. = 58
  s2.*8 | % m.52-59
  \tag #'midi { \tempo 4. = 60 }
  s2.*4 | % m.60-63
  \tag #'midi { \tempo 4. = 54 }
  s2.*22 \bar "|." % m.64-85
}

rhUpper = {
  \clef treble
  \key fis \minor
  \time 6/8
  \mergeDifferentlyHeadedOn
  \mergeDifferentlyDottedOn

  % Page 1, System 1 (m. 1-3)
  \oneVoice
  r4 r8 \voiceOne s4. | % m.1
  \oneVoice <d' a' d''>4. \voiceOne s4. | % m.2
  \oneVoice <bis a' bis'>4. \voiceOne s4. | % m.3

  % Page 1, System 2 (m. 4-6)
  \oneVoice <dis' a' dis''>4. \voiceOne s4. | % m.4
  \oneVoice <cis' gis' cis''>4. \voiceOne s4.^\markup { \italic "poco a poco cresc." } | % m.5
  \oneVoice <g'! ais' g''!>4. \voiceOne s4. | % m.6

  % Page 1, System 3 (m. 7-9)
  \oneVoice <fis' b' fis''>4. \voiceOne s4. | % m.7
  \oneVoice <bis' fis'' bis''>4.\rfz \voiceOne s4.^\markup { \italic "sosten." } | % m.8
  \oneVoice <cis'' eis'' cis'''>4.\ff cis''16[(\> eis'''16 dis'''16 cis'''16 \ottava #1 eis''''16 dis''''16] | % m.9

  % Page 1, System 4 (m. 10-13)
  cis''''16[ gis'''16 eis'''16 dis'''16 \ottava #0 cis'''16 gis''16] eis''16[ dis''16 cis''16 gis'16 eis'16 dis'16] | % m.10
  cis'16[ \lh \voiceOne gis16 eis16 dis16 cis16 gis,16)]\! \rh \oneVoice r4 r8 | % m.11
  \voiceOne <b' cis''>4.-.\sf\>^( <a' cis''>4.-. | % m.12
  <gis' a'>4.-.)\! \oneVoice r4 r8 | % m.13

  % Page 2, System 1 (m. 14-16)
  \voiceOne
  cis''4.(\p^\markup { \italic "espress." } d''4. | % m.14
  fis''4. eis''4.) | % m.15
  gis''4( b'8) <b' d''>8-.( <a' cis''>8-. <gis' b'>8-.) | % m.16

  % Page 2, System 2 (m. 17-19)
  <fis' a'>4( <gis' b'>8) bis'4( cis''8) | % m.17
  dis''4.( e''4.\< | % m.18
  gis''4.\> fisis''4.)\! | % m.19

  % Page 2, System 3 (m. 20-22)
  cis'''4(\f gis''8) fis''8-.( e''8-. dis''8-.) | % m.20
  cis''4(\> a'8) gis'4(\! fis'8) | % m.21
  cis'''4(\f a''8) gis''8-.( fis''8-. e''8-.) | % m.22

  % Page 2, System 4 (m. 23-25)
  <b' dis''>4(\> <a' cis''>8) <gis' b'!>4(\! <fis' a'>8) | % m.23
  <dis' fisis'>4( <e' gis'>8) <cis' a'>4( <a eis'>8) | % m.24
  <dis' e'>4(\< <cis' e'>8)\! <bis gis'>4(\> <fis a>8)\! \clef bass | % m.25

  % Page 2, System 5 (m. 26-28)
  s16 b8^\sfp s8. s16 d'8 s8. | % m.26
  r16 fis'8 s8. s16 eis'8 s8. | % m.27
  s16 cis'4 s16 s16 cis'4 s16 | % m.28

  % Page 3, System 1 (m. 29-31)
  s16 b4 s16 s16 a4 s16 \clef treble | % m.29
  s16 e'8^\sfp s8. s16 f'!8 s8. | % m.30
  s16 a'8 s8. s16 gis'8 s8. | % m.31

  % Page 3, System 2 (m. 32-34)
  s16 e'4 s16 s16 e'4 s16 | % m.32
  s16 e'4 s16 s16 c'!4 s16 | % m.33
  r16 g'!16~ g'!4 r16^\markup { \italic "string. e cresc." } as'16~ as'4 | % m.34

  % Page 3, System 3 (m. 35-37)
  s16 fis''4 s16 s16 g''!4 s16 | % m.35
  s16 a''4 s16 s16 ais''4 s16 | % m.36
  s16 a''!4 s16 s16 gis''4 s16 | % m.37

  % Page 3, System 4 (m. 38-42)
  <bes' g''!>2.(\f | % m.38
  <a' fis''>2.\> | % m.39
  <g'! d''>2. | % m.40
  <fis' cis''>2.)\! | % m.41
  r16\p e''16[( fis''16 gis''16)] r8 r16 dis''16[( e''16 fis''16)] r8 | % m.42

  % Page 3, System 5 (m. 43-45)
  r16 cis''16[( d''!16 e''!16)] r8 r16 d''16[( e''16 fis''16)] r8 | % m.43
  r16 b'16[( cis''16 d''16)] r8 r16 cis''16[( dis''16 eis''16)] r8 | % m.44
  r16 e''16[( fis''16 gis''16)] r8 r16 dis''16[( e''16 fis''16)] r8 | % m.45

  % Page 4, System 1 (m. 46-49)
  r16 fis''16[( gis''16 a''16)] r8 r16 dis''16[( e''16 fis''16)] r8 | % m.46
  r16 gis''16[( bis''16 gis''16)] <a'' cis'''>8 <eis' gis'>8-.( <fis' a'>8-. <gis' b'>8-.) | % m.47
  <gis' bis'>4( <a' cis''>8) \oneVoice <g'! a' cis'' a''>4.->~\f | % m.48
  \voiceOne <g'! a' cis'' a''>4\> a'8 a'4( b'8)\! | % m.49

  % Page 4, System 2 (m. 50-53)
  \oneVoice
  <cis' e' a' cis''>4.(\< \voiceOne <eis' cis''>4.^\markup { \italic "rit." }\arpeggio~\> | % m.50
  <eis' cis''>2.)\! | % m.51
  \oneVoice
  r16\pp_\markup { \italic "sotto voce" } a16[( gis16 fis16 a'16 gis'16)] fis'4.~ | % m.52
  fis'16[( a'16 gis'16 fis'16 a''16 gis''16)] fis''4.~ | % m.53

  % Page 4, System 3 (m. 54-56)
  fis''16[( a''16 gis''16 fis''16 gis'''16 fis'''16] a'''16[ gis'''16 a''16 b''16 a''16 b'16)] | % m.54
  cis'''16[( bis''16 bis'16 bis''16 cis'''16 bis''16] \ottava #1 cis''''16[ bis'''16 \ottava #0 bis''16 cis'''16 bis''16 bis'16)] | % m.55
  dis'''16[( cis'''16 cis''16 cis'''16 dis'''16 cis'''16] \ottava #1 dis''''16[ cis''''16 \ottava #0 cis'''16 dis'''16 cis'''16 cis''16)] | % m.56

  % Page 4, System 4 (m. 57-59)
  b''16[( ais''16 ais'16 ais''16 b''16 ais''16] \ottava #1 b'''16[ ais'''16 \ottava #0 ais''16 b''16 ais''16 ais'16)] | % m.57
  cis'''16[(\< b''16 b'16 b''16 cis'''16 b''16] \ottava #1 cis''''16[ b'''16 \ottava #0 b''16 cis'''16 b''16 b'16)]\! | % m.58
  b''!16[(\f a''16 a'16 a''16 b''16 a''16] \ottava #1 b'''16[ a'''16 \ottava #0 a''16 b''16 <fis'' a''>16 a'16)] | % m.59

  % Page 4, System 5 (m. 60-63)
  fis'''16[(\sf e'''!16 e''16 e'''16 d'''16 d''16] d'''16[\> cis'''16 cis''16 cis'''16 b''16 b'16] | % m.60
  b''16[ a''16 a'16 a''16 gis''16 gis'16] gis''16[ fis''16 fis'16 fis''16 e''16 e'16)]\! | % m.61
  e''16[(\p d''16 d'16 d''16 cis''16 cis'16] cis''16[_\markup { \italic "dim. rit." } b'16 b16 b'16 a'16 a16] | % m.62
  a'16[ gis'16 gis16 fis'16 fis16 e'16] \tuplet 5/3 { \lh \voiceOne e!8[ \rh \oneVoice d'8 \lh \voiceOne d8 \rh \oneVoice cis'8 \lh \voiceOne cis8)] } \rh | % m.63

  % Page 5, System 1 (m. 64-67)
  \oneVoice
  <cis' fis' cis''>4.(\p_\markup { \italic "legato" } <d' a' d''>4. | % m.64
  <fis' gis' fis''>4. <eis' b' eis''>4. | % m.65
  <b eis' b'>4. <cis' a' cis''>4. | % m.66
  <e'! fis' e''!>4. <dis' ais' dis''>4.) | % m.67

  % Page 5, System 2 (m. 68-71)
  <ais dis' ais'>4.( <b fis' b'>4.) | % m.68
  <d'! eis' d''!>4.( <b gis' b'>4.) | % m.69
  <fis' a' fis''>4.( <d' a' d''>4.) | % m.70
  \tuplet 4/6 { <cis' ais' cis''>8-.(\p <b gis' b'>8-. <ais fis' ais'>8-. <b gis' b'>8-.) } | % m.71

  % Page 5, System 3 (m. 72-74)
  \voiceOne
  cis''16[( ais'16 gis'16 fis'16 ais''16 gis''16] fis''16[ \ottava #1 ais'''16 gis'''16 fis'''16 d''''16 cis''''16] | % m.72
  b'''16[ gis'''16 \ottava #0 b''16 gis'''16 b''16 gis''16] b''16[ gis''16 b'16 gis''16 b'16 gis'16)] | % m.73
  b16[( gis'16 fis'16 eis'16 gis''16 fis''16] eis''16[ \ottava #1 gis'''16 fis'''16 eis'''16 cis''''16 b'''16] | % m.74

  % Page 5, System 4 (m. 75-77)
  ais'''16[ fis'''16 \ottava #0 ais''16 fis'''16 ais''16 fis''16] ais''16[ fis''16 ais'16 fis''16 ais'16 fis'16)] | % m.75
  ais16[( fis'16 e'16 dis'16 fis''16 e''16] dis''16[ \ottava #1 fis'''16 e'''16 dis'''16 cis''''16 ais'''16] | % m.76
  gis'''16[ \ottava #0 eis'''16 gis''16 eis'''16 gis''16 eis''16] gis''16[ eis''16 gis'16 eis''16 gis'16 eis'16)] | % m.77

  % Page 5, System 5 (m. 78-80)
  \oneVoice
  fis''16[( cis''16 fis'16 cis''16 fis'16 cis'16] fis'16[ cis'16 a16 \clef bass cis'16 a16 \tag #'layout { fis16->] } \tag #'midi { s16] } | % m.78
  \voiceOne
  cis'16[ ais16 fis16 cis'16 ais16 fis16] b16[ gis16 eis16 b16 gis16 \tag #'layout { fis16->)] } \tag #'midi { s16)] } | % m.79
  cis'16[( ais16 fis16 cis'16 ais16 fis16] b16[_\markup { \italic "dim." } gis16 eis16 b16 gis16 fis16)] | % m.80

  % Page 5, System 6 (m. 81-85)
  ais16[( fis16 ais,16 ais16 fis16 ais,16] ais16[ fis16 ais,16 ais16 fis16 ais,16)] | % m.81
  ais16[( fis16 ais,16 ais16 fis16 ais,16] ais16[ fis16 ais,16 ais16 fis16 ais,16~)] | % m.82
  \oneVoice
  <ais, cis fis ais>2. \clef treble | % m.83
  <ais fis' cis''>2.\p | % m.84
  <cis' fis' ais'>2.\fermata \bar "|." | % m.85
}

rhInner = {
  \clef treble
  \key fis \minor
  \time 6/8
  \mergeDifferentlyHeadedOn
  \mergeDifferentlyDottedOn
  \voiceTwo

  % Page 1 (m. 1-13)
  s2.*11 | % m.1-11
  r8 a'8-.( gis'8-.) r8 gis'8-.( fis'8-.) | % m.12
  r8 fis'8-.( e'8-.) s4. | % m.13

  % Page 2, System 1 (m. 14-16)
  r16 a'16[( gis'16 fis'16)] r8 r16 a'16[( gis'16 fis'16)] r8 | % m.14
  r16 b'16[( a'16 gis'16)] r8 r16 cis''16[( b'16 a'16)] r8 | % m.15
  r16 b'16[( a'16 \lh \voiceOne fis'16 d'16 b16)] \rh \voiceTwo r16 fis'16[( \lh \voiceOne dis'16 a16 fis16 dis16)] \rh \voiceTwo | % m.16

  % Page 2, System 2 (m. 17-19)
  r16 d'16[( \lh \voiceOne cis'16 a16 fis16 d16)] \rh \voiceTwo r16 d'16[( \lh \voiceOne cis'16 a16 gis16 fis16)] \rh \voiceTwo | % m.17
  r16 cis''16[( b'16 \lh \voiceOne e'16 cis'16 a16)] \rh \voiceTwo r16 cis''16[( b'16 \lh \voiceOne fis'16 cis'16 a16)] \rh \voiceTwo | % m.18
  r16 e''16[( cis''16 \lh \voiceOne eis'16 cis'16 ais16)] \rh \voiceTwo r16 dis''16[( cis''16 \lh \voiceOne fis'16 cis'16 a16)] \rh \voiceTwo | % m.19

  % Page 2, System 3 (m. 20-22)
  r16 e''16[( cis''16 \lh \voiceOne e'16 cis'16 gis16)] \rh \voiceTwo r16 cis''16[( gis'16 \lh \voiceOne cis'16 gis16 e16)] \rh \voiceTwo | % m.20
  r16 a'16[( fis'16 \lh \voiceOne dis'16 cis'16 fis16)] \rh \voiceTwo r16 dis'16[( cis'16 \lh \voiceOne bis16 gis16 dis16)] \rh \voiceTwo | % m.21
  r16 e''16[( cis''16 \lh \voiceOne a'16 e'16 cis'16)] \rh \voiceTwo r16 cis''16[( a'16 \lh \voiceOne e'16 cis'16 a16)] \rh \voiceTwo | % m.22

  % Page 2, System 4 (m. 23-25)
  r16 gis'16[( fis'16 \lh \voiceOne dis'16 b16 fis16)] \rh \voiceTwo r16 e'16[( \lh \voiceOne dis'16 a16 fis16 dis16)] \rh \voiceTwo | % m.23
  r16 a16[( \lh \voiceOne gis16 e16 cis16 gis,16)] \rh \voiceTwo r16 b16[( \lh \voiceOne a16 fis16 cis16 a,16)] \rh \voiceTwo | % m.24
  r16 a16[( \lh \voiceOne gis16 e16 cis16 gis,16)] \rh \voiceTwo r16 a16[( \lh \voiceOne gis16 fis16 dis16 gis,16)] \rh \voiceTwo \clef bass | % m.25

  % Page 2, System 5 (m. 26-28)
  r16\p b16[( gis16 eis16 \lh \voiceOne b,16 gis,16)] \rh \voiceTwo r16 d'16[( a16 fis16 \lh \voiceOne cis16 a,16)] \rh \voiceTwo | % m.26
  s16 fis'16[( a16 fis16 \lh \voiceOne dis16 bis,16)] \rh \voiceTwo r16 eis'16[( gis16 eis16 \lh \voiceOne cis16 gis,16)] \rh \voiceTwo | % m.27
  r16 cis'16[( gis16 eis16 \lh \voiceOne cis16 gis,16)] \rh \voiceTwo r16 cis'16[( a16 fis16 \lh \voiceOne cis16 a,16)] \rh \voiceTwo | % m.28

  % Page 3, System 1 (m. 29-31)
  r16 b16[( a16 d16 \lh \voiceOne fis16 gis,16)] \rh \voiceTwo r16 a16[( b16 d16 \lh \voiceOne f!16 gis,16)] \rh \voiceTwo \clef treble | % m.29
  r16\p e'16[( b16 gis16 \lh \voiceOne e16 b,16)] \rh \voiceTwo r16 f'!16[( c'!16 a16 \lh \voiceOne e16 c!16)] \rh \voiceTwo | % m.30
  r16 a'16[( c'!16 a16 \lh \voiceOne dis16 c!16)] \rh \voiceTwo r16 gis'16[( b16 gis16 \lh \voiceOne e16 b,16)] \rh \voiceTwo | % m.31

  % Page 3, System 2 (m. 32-34)
  r16 e'16[( b16 gis16 \lh \voiceOne e16 b,16)] \rh \voiceTwo r16 e'16[( c'!16 a16 \lh \voiceOne f!16 c!16)] \rh \voiceTwo | % m.32
  r16 e'16[( c'!16 g!16 \lh \voiceOne a16 c!16)] \rh \voiceTwo r16 c'!16[( d'16 fis16 \lh \voiceOne as16 c!16)] \rh \voiceTwo | % m.33
  s16 g'!16[( d'16 b16 \lh \voiceOne g!16 d16)] \rh \voiceTwo s16 as'16[( es'16 c'!16 \lh \voiceOne as16 es16)] \rh \voiceTwo | % m.34

  % Page 3, System 3 (m. 35-37)
  r16 c''!16[( a'!16 fis'16)] r8 r16 b'16[( d''16 g'!16)] r8 | % m.35
  r16 cis''16[( eis''16 b'16)] r8 r16 cis''16[( fis''16 ais'16)] r8 | % m.36
  r16 c''!16[( fis''16 a'!16)] r8 r16 b'16[( e''16 gis'16)] r8 | % m.37

  % Page 3, System 4 (m. 38-42)
  r8 e''8[( g'!8 \lh \voiceOne bes8 e8 bes,8)] \rh \voiceTwo | % m.38
  s2. | % m.39
  r8 bes'8[( cis'8 \lh \voiceOne bes8 e8 cis8)] \rh \voiceTwo | % m.40
  s2. | % m.41
  fis'4.(_\markup { \italic "cantando" } eis'4. | % m.42

  % Page 3, System 5 (m. 43-45)
  cis'4. d'4.) | % m.43
  b4( fis'8) dis'8-.( e'8-. fis'8-.) | % m.44
  gis'4(_\markup { \italic "cresc." } fis'8) e'8-.( fis'8-. gis'8-.) | % m.45

  % Page 4, System 1 (m. 46-49)
  a'4( gis'8) fis'8-.( gis'8-. a'8-.) | % m.46
  bis'4(\f cis''8) r16 d'16[( \lh \voiceOne cis'16 b16 gis16 eis16)] \rh \voiceTwo | % m.47
  r16 d'16[( \lh \voiceOne cis'16 a16 fis16 cis16)] \rh \voiceTwo s4. | % m.48
  s4. <d' f'!>4. | % m.49

  % Page 4, System 2 (m. 50-53)
  s4. <cis' a'>4.\arpeggio~ | % m.50
  <cis' a'>4. <b gis'>4. | % m.51
  s2.*2 | % m.52-53

  % Page 4, Systems 3-5 (m. 54-63)
  s2.*10 | % m.54-63

  % Page 5, Systems 1-2 (m. 64-71)
  s2.*8 | % m.64-71

  % Page 5, System 3 (m. 72-74)
  cis'4._\markup { \italic "legato" } s4. | % m.72
  s2. | % m.73
  b4. s4. | % m.74

  % Page 5, System 4 (m. 75-77)
  s2. | % m.75
  ais4. s4. | % m.76
  s2. | % m.77

  % Page 5, System 5 (m. 78-80)
  s4. s8. s8 \clef bass \tag #'layout { \once \hideNotes fis16~ } \tag #'midi { fis16->~ } | % m.78
  <eis fis>2.\arpeggio\> | % m.79
  \tag #'layout { <eis fis>2.\!\arpeggio\> } \tag #'midi { eis2.\!\arpeggio\> } | % m.80

  % Page 5, System 6 (m. 81-85)
  d4.->\!(\> cis4)\! r8 | % m.81
  d4.->(\> cis4)\! r8 | % m.82
  s2. \clef treble | % m.83
  s2.*2 | % m.84-85
}

% Extra RH voice ONLY for the sustained 2-bar dotted halves in m. 17, m. 26-27, m. 30-31
rhPedal = {
  \clef treble
  \key fis \minor
  \time 6/8
  \mergeDifferentlyHeadedOn
  \mergeDifferentlyDottedOn
  s2.*16 | % m.1-16
  \voiceFour s4. a'4. | % m.17
  s2.*8 \clef bass | % m.18-25
  \tag #'layout {
    \voiceThree b2.~ | % m.26
    \voiceFour b2. | % m.27
  }
  \tag #'midi {
    \voiceThree s16 b4.~ b4~ b16~ | % m.26
    b2. | % m.27
  }
  s2.*2 \clef treble | % m.28-29
  \tag #'layout {
    \voiceThree e'2.~ | % m.30
    \voiceFour e'2. | % m.31
  }
  \tag #'midi {
    \voiceThree s16 e'4.~ e'4~ e'16~ | % m.30
    e'2. | % m.31
  }
  s2.*47 \clef bass | % m.32-78
  \voiceFour s4. s8. s8 \tag #'layout { \once \hideNotes fis16~ } \tag #'midi { fis16->~ } | % m.79
  \tag #'layout { \once \hideNotes fis2. } \tag #'midi { fis2. } | % m.80
  s2.*2 | % m.81-82
  s2. \clef treble | % m.83
  s2.*2 | % m.84-85
}

lhUpper = {
  \clef bass
  \key fis \minor
  \time 6/8
  \mergeDifferentlyHeadedOn
  \mergeDifferentlyDottedOn

  % Page 1, System 1 (m. 1-3)
  \oneVoice
  fis,,16[(\p_\markup { \italic "sotto voce" }\sustainOn a,16 gis,16 fis,16 a16 gis16)]\sustainOff
  \voiceOne a,16[( cis16 a16 \rh cis'16 a'16 cis''16)] \lh | % m.1
  \oneVoice
  fis,,16[(\sustainOn a,16 gis,16 fis,16 a16 gis16)]\sustainOff
  \voiceOne a,16[( d16 a16 \rh d'16~\< <d' a' d''>16\arpeggio\!\> <cis' cis''>16)]\! \lh | % m.2
  \oneVoice
  fis,,16[(\sustainOn a,16 gis,16 fis,16 a16 gis16)]\sustainOff
  \voiceOne a,16[( bis,16 a16 \rh bis16 a'16 bis'16)] \lh | % m.3

  % Page 1, System 2 (m. 4-6)
  \oneVoice
  fis,,16[(_\markup { \italic "Ped. simile" } a,16 gis,16 fis,16 a16 gis16)]
  \voiceOne a,16[( bis,16 a16 \rh e'16~\< <e' a' e''>16\arpeggio\!\> <dis' dis''>16)]\! \lh | % m.4
  \oneVoice
  e,,16[( gis,16 fis,16 e,16 gis16 fis16)]
  \voiceOne gis,16[( cis16 gis16 \rh cis'16 gis'16 cis''16)] \lh | % m.5
  \oneVoice
  e,,16[( g,!16 fis,16 e,16 g!16 fis16)]
  \voiceOne ais,16[( cis16 ais16 \rh g'!16 ais'16 g''!16)] \lh | % m.6

  % Page 1, System 3 (m. 7-9)
  \oneVoice
  dis,,16[( fis,16 e,16 dis,16 fis16 e16)]
  \voiceOne fis,16[( b,16 fis16 \rh fis'16 b'16 fis''16)] \lh | % m.7
  \oneVoice
  d,,!16[( fis,16 e,16 d,!16 fis16 e16)]
  \voiceOne bis,16[(\< fis16 bis16 \rh fis''16~\rfz <fis'' fis'''>16 <d'' d'''>16)]\! \lh | % m.8
  \oneVoice
  cis,,16[(\sustainOn eis,16 dis,16 cis,16 eis16 dis16]\sustainOff
  cis16[\sustainOn eis'16 dis'16 cis'16 \clef treble eis''16 dis''16] | % m.9

  % Page 1, System 4 (m. 10-13)
  cis''16[ gis'16 eis'16 dis'16 cis'16 \clef bass gis16] eis16[ dis16 cis16 gis,16 eis,16 dis,16] | % m.10
  \voiceTwo cis,16[ gis,,16)] r8 r8\sustainOff \oneVoice <cis,, gis,, cis,>8-.\arpeggio\sustainOn cis8-. cis'8-.\sustainOff | % m.11
  R2. | % m.12
  r4. r4 r8 | % m.13

  % Page 2, System 1 (m. 14-16)
  fis,8\sustainOn r8 a16[( gis16\sustainOff] fis8)\sustainOn r8 b16[( a16\sustainOff] | % m.14
  gis8)\sustainOn r8 d'16[( cis'16\sustainOff] b8)\sustainOn r8 gis16[( fis16\sustainOff] | % m.15
  \voiceTwo eis8) r16 s8. fis,8 s4 | % m.16

  % Page 2, System 2 (m. 17-19)
  fis,8 s4 s4. | % m.17
  s4. e8 r16 s8. | % m.18
  cis8 r16 s8. bis,8 r16 s8. | % m.19

  % Page 2, System 3 (m. 20-22)
  e,8\sustainOn r16 s8. r8 r16 s8. | % m.20
  fis,8\sustainOn r16 s8. gis,8\sustainOn r16 s8. | % m.21
  a,8\sustainOn r16 s8. r8. s8. | % m.22

  % Page 2, System 4 (m. 23-25)
  b,8\sustainOn s4 bis,8\sustainOn s4\sustainOff | % m.23
  cis,8\sustainOn s4\sustainOff fis,,8\sustainOn s4 | % m.24
  fis,,8\sustainOn s4\sustainOff fis,,8\sustainOn s4\sustainOff | % m.25

  % Page 2, System 5 (m. 26-28)
  e,8\sustainOn r8 s8\sustainOff e,8\sustainOn r8 s8\sustainOff | % m.26
  e,8\sustainOn s4\sustainOff e,8\sustainOn s4\sustainOff | % m.27
  d,4.( e,4.\< | % m.28

  % Page 3, System 1 (m. 29-31)
  fis,4.\> f,!4.)\! | % m.29
  e,8\sustainOn r8 s8\sustainOff e,8\sustainOn r8 s8\sustainOff | % m.30
  e,8\sustainOn r8 s8\sustainOff e,8\sustainOn r8 s8\sustainOff | % m.31

  % Page 3, System 2 (m. 32-34)
  e,4.\sustainOn( f,!4.\<\sustainOff\sustainOn | % m.32
  a,4.\>\sustainOff\sustainOn as,4.)\!\sustainOff\sustainOn | % m.33
  g,!8\sustainOff\sustainOn r8 s8\sustainOff g,!8\sustainOn r8 s8\sustainOff | % m.34

  % Page 3, System 3 (m. 35-37)
  \oneVoice
  g,!8\sustainOn r16 es'16[( c'!16 a!16]\sustainOff g,!8)\sustainOn r16 d'16[( b16 g!16]\sustainOff | % m.35
  eis,8)\sustainOn r16 eis'16[( d'16 b16]\sustainOff fis,8)\sustainOn r16 fis'16[( cis'16 ais16]\sustainOff | % m.36
  dis,8)\sustainOn r16 fis'16[( c'!16 a!16]\sustainOff e,8)\sustainOn r16 e'16[( b16 gis16)] | % m.37

  % Page 3, System 4 (m. 38-42)
  \voiceTwo d,8\sustainOn s8 s2 | % m.38
  \oneVoice d,8[(\sustainOn a,8 fis8 \rh fis'8 \lh d'8 cis'8)] | % m.39
  \voiceTwo e,8\sustainOn s8 s2 | % m.40
  \oneVoice fis,8[(\sustainOn_\markup { \italic "dim." } a,8 cis8 a8 g!8 fis8)]\sustainOff | % m.41
  gis,8\p\sustainOn r16 dis'16[( b16 gis16\sustainOff] b,8)\sustainOn r16 cis'16[( gis16 eis16\sustainOff] | % m.42

  % Page 3, System 5 (m. 43-45)
  ais,8)\sustainOn r16 ais16[( g!16 e16\sustainOff] b,8)\sustainOn r16 b16[( fis16 d16\sustainOff] | % m.43
  eis,8)\sustainOn r16 gis16[( eis16 cis16\sustainOff] cis8)\sustainOn r16 cis'16[( a16 fis16\sustainOff] | % m.44
  fis,8)\sustainOn r16 cis'16[( a16 fis16\sustainOff] bis,8)\sustainOn r16 fis'16[( cis'16 a16\sustainOff] | % m.45

  % Page 4, System 1 (m. 46-49)
  gis,8)\sustainOn r16 dis'16[( b16 gis16\sustainOff] eis8)\sustainOn r16 gis'16[( d'!16 b16\sustainOff] | % m.46
  a,8)\sustainOn r16 fis'16[( cis'16 a16)]\sustainOff \voiceTwo cis8\sustainOn s4 | % m.47
  fis,8\sustainOn s4 \oneVoice a,,16[(\sustainOn a,16 e16 g!16 a16 cis'16)] | % m.48
  d,,8( <d,, d,>4) <d f! a>4.\sustainOff | % m.49

  % Page 4, System 2 (m. 50-53)
  <a, e a>4\sustainOn <a,, a,>8~ <a,, a,>4\sustainOff <b,, b,>8 | % m.50
  <cis, cis>2. | % m.51
  <fis,, cis, fis,>4.->\arpeggio\sustainOn~ <fis,, fis,>16[(\sustainOff\sustainOn cis,16 a,16 cis16 a16 cis'16)]\sustainOff | % m.52
  <d a d'>4.\sustainOn fis,,16[( a,,16 a,16 d16~ <d a d'>16\arpeggio <cis cis'>16)]\sustainOff | % m.53

  % Page 4, System 3 (m. 54-56)
  <bis, a bis>4.\sustainOn_\markup { \italic "poco a poco cresc." } fis,,16[( a,,16 fis,16 a,16 a16 bis16)] | % m.54
  <dis a dis'>4.\arpeggio\sustainOff\sustainOn fis,,16[( a,,16 a,16 e16~ <e a e'>16\arpeggio <dis dis'>16)]\sustainOff | % m.55
  <cis gis cis'>4.\sustainOn e,,16[( cis,16 e,16 cis16 gis16 cis'16)] | % m.56

  % Page 4, System 4 (m. 57-59)
  <g! cis' g'!>4.\arpeggio\sustainOff\sustainOn e,16[( cis16 e16 g!16 cis'16 g'!16)] | % m.57
  <fis b fis'>4.\arpeggio\sustainOff\sustainOn dis,16[( fis,16 dis16 fis16 b16 fis'16)] \clef treble | % m.58
  <bis fis' bis'>4.\arpeggio\sustainOff\sustainOn \clef bass d,!16[(\sustainOn_\markup { \italic "sost." }\< bis,16 d!16 \clef treble fis'16~ <fis' fis''>16\sf <bis bis'>16)]\! \clef bass | % m.59

  % Page 4, System 5 (m. 60-63)
  <cis, cis>8-.\sustainOn \clef treble \voiceOne <fis' a' cis''>4->~ <fis' a' cis''>4.~ | % m.60
  <fis' a' cis''>8 r8 r8 r4 r8\sustainOff \clef bass | % m.61
  \oneVoice <cis, gis, b, eis>2.\arpeggio\sustainOn~ | % m.62
  <cis, gis, b, eis>8 r8 r8\sustainOff \voiceTwo r4 r8 | % m.63

  % Page 5, System 1 (m. 64-67)
  \oneVoice
  fis,,8\sustainOn <a, a>8( <gis, gis>8\sustainOff <fis, fis>4.\sustainOn) | % m.64
  fis,,8\sustainOff\sustainOn <b, b>8( <a, a>8\sustainOff <gis, gis>4.\sustainOn) | % m.65
  fis,,8\sustainOff_\markup { \italic "Ped. simile" } <a, a>8( <gis, gis>8 <eis, eis>4.) | % m.66
  fis,,8 <ais, ais>8( <gis, gis>8 <fis, fis>4.) | % m.67

  % Page 5, System 2 (m. 68-71)
  fis,,8 <gis, gis>8( <fis, fis>8 <dis, dis>4.) | % m.68
  fis,,8 <a, a>8( <gis, gis>8 <eis, eis>4.) | % m.69
  fis,,8 <cis cis'>8( <b, b>8 <a, a>4.) | % m.70
  fis,,8 <eis eis'>4~ <eis eis'>8 <d d'>4 | % m.71

  % Page 5, System 3 (m. 72-74)
  \voiceOne
  s4.^\markup { \italic "molto espress." } d'4. | % m.72
  fis'4.\< eis'4.\!\> | % m.73
  s4.\! cis'4. | % m.74

  % Page 5, System 4 (m. 75-77)
  e'!4. dis'4. | % m.75
  s4. b4. | % m.76
  d'!4. b4 r8 | % m.77

  % Page 5, System 5 (m. 78-80)
  a4.( eis4) r8 | % m.78
  \oneVoice
  <fis,, cis, eis, fis,>2.\arpeggio | % m.79
  <fis,, cis, eis, fis,>2.\arpeggio | % m.80

  % Page 5, System 6 (m. 81-85)
  \voiceOne
  <fis,, fis,>2. | % m.81
  <fis,, fis,>2. | % m.82
  \oneVoice
  <fis,, cis, fis,>2. | % m.83
  <fis, ais, fis>2. | % m.84
  <fis, cis ais>2.\fermata \bar "|." | % m.85
}

lhLower = {
  \clef bass
  \key fis \minor
  \time 6/8
  \mergeDifferentlyHeadedOn
  \mergeDifferentlyDottedOn
  \voiceTwo

  % Page 1 (m. 1-8 held dotted quarters on beat 2!)
  s4. fis4.\sustainOn | % m.1
  s4.\sustainOff fis4.\sustainOn | % m.2
  s4.\sustainOff fis4.\sustainOn | % m.3
  s4.\sustainOff fis4. | % m.4
  s4. e4. | % m.5
  s4. e4. | % m.6
  s4. dis4. | % m.7
  s4. d!4. | % m.8
  s2.*51 | % m.9-59

  % m. 60-61 LH inner held cis' (in treble clef!)
  s8 \clef treble cis'4~ cis'4.~ | % m.60
  cis'8 r8 r8 r4 r8 \clef bass | % m.61
  s2.*10 | % m.62-71

  % Page 5, Systems 3-5 (m. 72-78 sustained chords!)
  <fis, cis ais>2.\< | % m.72
  <fis gis b>2.\! | % m.73
  <fis, eis gis>2. | % m.74
  <fis ais>2. | % m.75
  <fis, dis fis>2. | % m.76
  <fis gis>2. | % m.77
  <fis, cis>2. | % m.78
  s2.*2 | % m.79-80

  % m. 81-82 LH sighing d, -> cis,
  d,4.( cis,4) r8 | % m.81
  d,4.( cis,4) r8 | % m.82
  s2.*3 | % m.83-85
}

music = \new PianoStaff <<
  \set PianoStaff.connectArpeggios = ##t
  \new Staff = "right" <<
    \global
    \new Voice = "rh1" \rhUpper
    \new Voice = "rh2" \rhInner
    \new Voice = "rh3" \rhPedal
  >>
  \new Staff = "left" <<
    \global
    \new Voice = "lh1" \lhUpper
    \new Voice = "lh2" \lhLower
  >>
>>

\score {
  \keepWithTag #'layout \music
  \layout { }
}

\score {
  \unfoldRepeats \keepWithTag #'midi \music
  \midi {
    \tempo 4. = 60
  }
}
