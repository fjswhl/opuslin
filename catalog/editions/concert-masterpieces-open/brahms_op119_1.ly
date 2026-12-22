\version "2.26.0"

\header {
  title = "Vier Klavierstücke, Op. 119 — No. 1. Intermezzo"
  composer = "Johannes Brahms (1833-1897)"
  tagline = ##f
}

rhS = \change Staff = "rh"
lhS = \change Staff = "lh"
piuP = \markup { \italic "più" \dynamic p }

rhUpper = {
  \clef treble
  \key b \minor
  \time 3/8
  \tempo "Adagio" 8 = 54
  \mergeDifferentlyHeadedOn
  \mergeDifferentlyDottedOn

  % Page 1, System 1 (m. 1-5)
  \voiceOne
  fis''4~(^\> fis''16\! a''16) | % m.1
  g''4~(^\> g''16\! fis''16) | % m.2
  d''4~(^\> d''16\! cis''16) | % m.3
  e''8[ d''8 cis''8] | % m.4
  fis''4~\( fis''16 b'16\)( | % m.5

  % Page 1, System 2 (m. 6-11)
  e''8)[ d''8 cis''8] | % m.6
  a''4~( a''16 d''16) | % m.7
  g''4~( g''16 cis''16) | % m.8
  fis''4~(^\> fis''16\! a''16) | % m.9
  g''4~( g''16 fis''16) | % m.10
  cis''4~( cis''16 b'16) | % m.11

  % Page 1, System 3 (m. 12-17)
  d''8-.( cis''8-.) g''16\rest a'!16( | % m.12
  cis''8-.)\( b'8-.\) g''16\rest fis'16( | % m.13
  b'8[ a'8 g'!8] | % m.14
  eis'8[ fis'8)] g''16\rest eis'16~( | % m.15
  <eis' gis'>4^\markup { \italic "rit." } fis'8) \bar "||" | % m.16
  \oneVoice
  r16 <d'~ fis'~>16( <a! d' fis' a'>8.)\> <d'~ fis'~>16(\! | % m.17

  % Page 1, System 4 (m. 18-23)
  <ais d' fis' ais'>16) <d'~ fis'~>16(\> <b d' fis' b'>8.)\! <d'~ e'~>16(\< | % m.18
  <g d' e' g'>8.)\! <cis'~ e'~>16( <gis cis' e' gis'>16) <cis'~ eis'~>16( | % m.19
  <gis cis' eis' b'>16\arpeggio) <d'~ fis'~>16( <a d' fis' a'>8.) <a'~ d''~>16( | % m.20
  <fis' a' d'' fis''>8.)\< <ais'~ dis''~>16( <dis' ais' dis'' fis''>8~)\! | % m.21
  <dis' ais' dis'' fis''>16\> b'16( <e' b' e''>8.)\! <bis'~ eis''~>16( | % m.22
  <eis' bis' eis'' gis''>8.)_\markup { \italic "cresc." } cis''16( <fis' cis'' fis''>8~) | % m.23

  % Page 1, System 5 (m. 24-30)
  \voiceTwo
  <fis' cis'' fis''>16 <d'' g''!>16 <e'' e'''>8.(\f <d'' d'''>16) | % m.24
  <d'' d'''>8[( <cis'' cis'''>8 <b' b''>8)] | % m.25
  <bes' bes''>8[( <a' a''>8) <b'! gis''>8] | % m.26
  \voiceOne
  g''!4.(\fp | % m.27
  e''4) gis'8( | % m.28
  g'!4. | % m.29
  fis'4 eis'8) | % m.30

  % Page 2, System 1 (m. 31-36)
  r16 fis'16~( <fis' a'>8.) fis'16~( | % m.31
  <fis' ais'>16) fis'16~( <fis' b'>8.) <d'~ e'~>16( | % m.32
  \oneVoice
  <a d' e' g'!>8.) \clef bass <g~ cis'~>16(\< <g cis' fis'>16) <fis~ cis'~>16(\! | % m.33
  \voiceOne
  <fis cis' fis'>16)\> s16\! d'8[( a8~)] | % m.34
  \oneVoice
  <d a d'>16( g16) \clef treble e''8.(\< d''16) | % m.35
  r16 s16 a''8.( g''16)\! | % m.36

  % Page 2, System 2 (m. 37-42)
  <a' d'' g''>8.\(\f <g' cis''>16( fis''16) <fis' d''>16\)( | % m.37
  \voiceOne
  s8 d''4~ | % m.38
  d''16[) g'16] \oneVoice <e'' e'''>8.(\> <d'' d'''>16)\! | % m.39
  r16 e'16(\> d''8. cis''16)\! \clef bass | % m.40
  r16 b,16(\< a4~ | % m.41
  a8\!\> g4) | % m.42

  % Page 2, System 3 (m. 43-48)
  \voiceOne
  fis4\!\p r8 | % m.43
  e'4 r8 \clef treble | % m.44
  d''4~(^\markup { \italic "rit." } d''16_\markup { \italic "dim." } dis''16) | % m.45
  e''4~( e''16 eis''16) | % m.46
  fis''4~(^\>^\markup { \italic "in tempo" } fis''16\! a''16) | % m.47
  g''4~(^\> g''16\! fis''16) | % m.48

  % Page 2, System 4 (m. 49-54)
  d''4~(^\> d''16\! cis''16) | % m.49
  e''8[ d''8 cis''8] | % m.50
  fis''4~\( fis''16 b'16\)( | % m.51
  e''8)[ d''8 cis''8] | % m.52
  a''4~( a''16 d''16) | % m.53
  g''4~( g''16 cis''16) | % m.54

  % Page 2, System 5 (m. 55-60)
  fis''4~( fis''16 a''16) | % m.55
  g''4~( \tuplet 3/2 { g''16 eis''16 fis''16) } | % m.56
  c''!4~( \tuplet 3/2 { c''16 ais'16 b'16) } | % m.57
  \oneVoice
  <g' b'>8-.(\pp <cis' a'>8-.) r16 <cis'~ fis'>16( | % m.58
  <cis' a'>8-. <b g'>8-.) r16 <b~ e'>16( | % m.59
  <b g'>8) <a fis'>8-.( <a e'>8-.) | % m.60

  % Page 2, System 6 (m. 61-67)
  \voiceOne
  g'4~(^\markup { \italic "rit." } g'16 fis'16) | % m.61
  \oneVoice
  <d' fis'>8-.(_\piuP <g e'>8-.) r16 <g~ cis'>16( | % m.62
  <g e'>8-. <fis d'>8-.) r16 <fis~ b>16( | % m.63
  <fis d'>8-. <e cis'>8-.) \voiceOne b'16(\>^\markup { \italic "rit." } a'16)\! | % m.64
  g'4.~( | % m.65
  \tag #'layout { \oneVoice <ais cis' e' g'>8 <b d' fis'>8) r8 | }
  \tag #'midi   { g'8 <b d' fis'>8) r8 | } % m.66
  \oneVoice
  <fis d' fis'>4.\fermata \bar "|." | % m.67
}

rhInner = {
  \clef treble
  \key b \minor
  \time 3/8
  \mergeDifferentlyHeadedOn
  \mergeDifferentlyDottedOn

  % Page 1, System 1 (m. 1-5)
  \tag #'layout {
    \voiceTwo
    fis''16[(\p d''16 b'16 \lhS \voiceOne g'16~ <e' g'>8)] \rhS | % m.1
    \voiceTwo
    g''16[( e''16 cis''16 \lhS \voiceOne a'16 fis'16 d'16)] \rhS | % m.2
    \voiceTwo
    d''16[( b'16 g'16 \lhS \voiceOne e'16 cis'16 a16)] \rhS | % m.3
  }
  \tag #'midi {
    \voiceTwo
    s16\p d''16~ d''4 | % m.1
    s16 e''16~ e''4 | % m.2
    s16 b'16~ b'4 | % m.3
  }
  \voiceTwo
  r16\< <g' b'>16 r16 <fis' b'>16 r16 <fis' ais'>16\! | % m.4
  r16\> <cis'' e''>16( <b' d''>16 <a' c''!>16\! <fis' ais'>16 g'16) | % m.5

  % Page 1, System 2 (m. 6-11)
  r16 <g' bes'>16 r16 <fis' a'>16 r16 <e' a'>16 | % m.6
  r16\< <e'' g''>16( <d'' fis''>16 <c''! e''>16 <ais' cis''>16 b'16)\! | % m.7
  r16\> fis''16( e''16 d''16 bis'16\! \tag #'layout { cis''16) } \tag #'midi { s16) } | % m.8
  \tag #'layout {
    \voiceTwo
    fis''16[( d''16 b'16 \lhS \voiceOne g'16~ <e' g'>8)] \rhS | % m.9
    \voiceTwo
    g''16[( e''16 cis''16 \lhS \voiceOne a'16 fis'16 d'16)] \rhS | % m.10
    \voiceTwo
    cis''16[( ais'16 fis'16 \lhS \voiceOne d'16 b16 a!16)] \rhS | % m.11
  }
  \tag #'midi {
    s16 d''16~ d''4 | % m.9
    s16 e''16~ e''4 | % m.10
    s16 ais'16~ ais'8. s16 | % m.11
  }

  % Page 1, System 3 (m. 12-17)
  \voiceTwo
  d'16\rest <fis' b'>16 d'16\rest <eis' gis'>16 d'16\rest <cis' fis'>16 | % m.12
  d'16\rest <e' a'>16 d'16\rest <dis' fis'>16 d'16\rest d'!16 | % m.13
  d'16\rest <cis' eis'>16 d'16\rest <cis' fis'>16 d'16\rest <a cis'>16 | % m.14
  s4. | % m.15
  r16 d'!16(\< cis'16 b16\> ais16 cis'16)\! | % m.16
  s4. | % m.17

  % Page 1, System 4 (m. 18-23)
  s4.*6 | % m.18-23

  % Page 1, System 5 (m. 24-30)
  \voiceOne
  s8 g''4 | % m.24
  g''4 <d'' g''>8 | % m.25
  <cis'' g''>4 s8 | % m.26
  \voiceTwo
  d''8([_\markup { \italic "dim." } cis''8 b'8] | % m.27
  bes'8[ a'8)] r8 | % m.28
  r8 ais8([ b8 | % m.29
  c'!8 cis'8)] r8 | % m.30

  % Page 2, System 1 (m. 31-36)
  r8\p d'8([ cis'8 | % m.31
  c'!8 b8)] r8 | % m.32
  s4. | % m.33
  s16 <d~ fis~>16 <d fis>4\laissezVibrer | % m.34
  s4. | % m.35
  s4. | % m.36

  % Page 2, System 2 (m. 37-42)
  s4. | % m.37
  e''16\( <e' g'>16( \tag #'layout { d''16) } \tag #'midi { s16) } <e' g'>16( <d'~ a'~>8)\) | % m.38
  <d' a'>16 s16 s4 | % m.39
  s4.*3 | % m.40-42

  % Page 2, System 3 (m. 43-48)
  \tag #'layout {
    \voiceTwo
    fis16[( d16 b,16 g,16)] s8 | % m.43
    e'16[( cis'16 a16 fis16)] s8 | % m.44
    d''16[( b'16 g'16 \lhS \voiceOne e'16~ <cis' e'>8)] \rhS | % m.45
    \voiceTwo
    e''16[( cis''16 ais'16 \lhS \voiceOne fis'16~ <d' fis'>8)] \rhS | % m.46
    \voiceTwo
    \tuplet 3/2 { fis''16[( d''16 ais'16 } \lhS \voiceOne \tuplet 3/2 { b'16 g'16 fis'16 } <e' g' b'>8)] \rhS | % m.47
    \voiceTwo
    \tuplet 3/2 { g''16[( e''16 bis'16 } \lhS \voiceOne \tuplet 3/2 { cis''16 a'16 fis'16 } <d' fis' a' cis''>8)] \rhS | % m.48
  }
  \tag #'midi {
    s16 d8. s8 | % m.43
    s16 cis'8. s8 | % m.44
    s16 b'16~ b'4 | % m.45
    s16 cis''16~ cis''4 | % m.46
    \tuplet 3/2 { s16 d''8~ } d''8~ d''8 | % m.47
    \tuplet 3/2 { s16 e''8~ } e''8~ e''8 | % m.48
  }

  % Page 2, System 4 (m. 49-54)
  \tag #'layout {
    \voiceTwo
    \omit TupletNumber \omit TupletBracket
    \once \override Beam.positions = #'(-5 . -6.5)
    \tuplet 3/2 { d''16[( b'16 gis'16 } \lhS \voiceOne \tuplet 3/2 { e'16 cis'16 a16 } <fis a cis' e'>8)] \rhS | % m.49
    \undo \omit TupletNumber \undo \omit TupletBracket
  }
  \tag #'midi {
    \tuplet 3/2 { s16 b'8~ } b'8~ b'8 | % m.49
  }
  \voiceTwo
  r16\< <g' b'>16 r16 <fis' b'>16 r16 <fis' ais'>16\! | % m.50
  r16\> <cis'' e''>16( <b' d''>16 <a' c''!>16\! ais'16 s16) | % m.51
  r16\< <g' bes'>16 r16 <fis' a'>16 r16 <e' a'>16 | % m.52
  r16 <e'' g''>16( <d'' fis''>16 <c''! e''>16 <ais' cis''>16 b'16)\! | % m.53
  r16\> fis''16( e''16 d''16 bis'16\! \tag #'layout { cis''16) } \tag #'midi { s16) } | % m.54

  % Page 2, System 5 (m. 55-60)
  \tag #'layout {
    \voiceTwo
    \tuplet 3/2 { fis''16[( dis''16 ais'16 } \lhS \voiceOne \tuplet 3/2 { b'16 g'16 fis'16 } <e' g' b'>8)] \rhS | % m.55
    \voiceTwo
    \tuplet 3/2 { g''16[( e''16 b'16 } \lhS \voiceOne \tuplet 3/2 { c''!16 a'16 fis'16 } <dis' fis' a' c''>8)] \rhS | % m.56
    \voiceTwo
    \tuplet 3/2 { c''!16[( a'16 eis'16 } \lhS \voiceOne \tuplet 3/2 { fis'16 dis'16 b16 } <g b dis' fis'>8\laissezVibrer)] \rhS | % m.57
  }
  \tag #'midi {
    \tuplet 3/2 { s16 dis''8~ } dis''8~ dis''8 | % m.55
    \tuplet 3/2 { s16 e''8~ } e''8~ e''8 | % m.56
    \tuplet 3/2 { s16 a'8~ } a'8~ a'8 | % m.57
  }
  s4.*3 | % m.58-60

  % Page 2, System 6 (m. 61-67)
  \tag #'layout {
    \voiceTwo
    g'16[( e'16 cis'16 \lhS \voiceOne a16 fis16 <d fis ais>16\laissezVibrer)] \rhS | % m.61
  }
  \tag #'midi {
    s16 e'16~ e'8. d'16 | % m.61
  }
  s4.*2 | % m.62-63
  \voiceTwo
  s4 cis'8 | % m.64
  \tag #'layout {
    \voiceTwo
    g'16[( e'16 cis'16 ais16 \lhS \voiceOne fis16~ <d fis>16\laissezVibrer)] \rhS | % m.65
    s4. | % m.66
  }
  \tag #'midi {
    s16 e'16~ e'4~ | % m.65
    e'8 s4 | % m.66
  }
  s4. | % m.67
}

% Extra sustained inner voices for cascades (layout held-stems + clean MIDI sustain)
rhHold = {
  \clef treble
  \key b \minor
  \time 3/8
  \voiceThree
  \mergeDifferentlyHeadedOn
  \mergeDifferentlyDottedOn

  % m. 1-3
  \tag #'layout { s8 <b' d''>4 | s8 <cis'' e''>4 | s8 <g' b'>4 | }
  \tag #'midi   { s8 b'4 | s8 cis''4 | s8 g'4 | }
  s4. | s4. | % m.4-5

  % m. 6-11
  s4. | s4. | s4. |
  \tag #'layout { s8 <b' d''>4 | s8 <cis'' e''>4 | s8 <fis' ais'>8. b'16 | }
  \tag #'midi   { s8 b'4 | s8 cis''4 | s8 fis'8. s16 | }

  % m. 12-42
  s4.*31 |

  % m. 43-49
  \tag #'layout {
    \voiceOne s16 d8. s8 | s16 cis'8. s8 |
    \voiceThree s8 <g' b'>4 | s8 <ais' cis''>4 |
    \omit TupletNumber \omit TupletBracket
    \tuplet 3/2 { s16 d''8~ } d''8~ d''8 |
    \tuplet 3/2 { s16 e''8~ } e''8~ e''8 |
    \tuplet 3/2 { s16 b'8~ } b'8~ b'8 |
    \undo \omit TupletNumber \undo \omit TupletBracket
  }
  \tag #'midi {
    s8 b,8 s8 | s8 a8 s8 |
    s8 g'4 | s8 ais'4 |
    \tuplet 3/2 { s8 ais'16 } s4 |
    \tuplet 3/2 { s8 bis'16 } s4 |
    \tuplet 3/2 { s8 gis'16 } s4 |
  }

  % m. 50-54
  s4.*5 |

  % m. 55-57
  \tag #'layout {
    \omit TupletNumber \omit TupletBracket
    \tuplet 3/2 { s16 dis''8~ } dis''8~ dis''8 |
    \tuplet 3/2 { s16 e''8~ } e''8~ e''8 |
    \tuplet 3/2 { s16 a'8~ } a'8~ a'8 |
    \undo \omit TupletNumber \undo \omit TupletBracket
  }
  \tag #'midi {
    \tuplet 3/2 { s8 ais'16 } s4 |
    \tuplet 3/2 { s8 b'16 } s4 |
    \tuplet 3/2 { s8 eis'16 } s4 |
  }

  % m. 58-60
  s4.*3 |

  % m. 61-67
  \tag #'layout { s8 <cis' e'>8. d'16 | }
  \tag #'midi   { s8 cis'8. s16 | }
  s4.*3 | % m.62-64
  \tag #'layout { s8 <cis' e'>16 <ais cis' e'>8.\laissezVibrer | s4. | }
  \tag #'midi   { s8 cis'4~ | cis'8 s4 | } % m.65-66
  s4. | % m.67
}

% Tiny 4th voice ONLY for 4-note RH cascades (m. 43, 44, 65)
rhMidiExtra = {
  \clef treble
  \key b \minor
  \time 3/8
  s4.*42 |
  \tag #'layout { \voiceOne s8 b,8 s8 | s8 a8 s8 | }
  \tag #'midi   { s8. g,16 s8 | s8. fis16 s8 | } % m.43-44
  s4.*20 | % m.45-64
  \tag #'layout { s4. | s4. | }
  \tag #'midi   { s8. ais8.~ | ais8 s4 | } % m.65-66
  s4. | % m.67
}

lhUpper = {
  \clef treble
  \key b \minor
  \time 3/8
  \mergeDifferentlyHeadedOn
  \mergeDifferentlyDottedOn

  % Page 1, System 1 (m. 1-5)
  \tag #'layout { s4. | s4. | \clef bass s4. | }
  \tag #'midi   { s8. g'8. | s8. a'8. | \clef bass s8. e'8. | } % m.1-3
  \oneVoice
  r16 cis16([ fis8 e8)] | % m.4
  d8( g4) | % m.5

  % Page 1, System 2 (m. 6-11)
  r16 e16([ a8 g8)] | % m.6
  s4. \clef treble | % m.7 (in lhLower so beam/slur spans m.7-8 cleanly)
  \voiceOne
  r16 a'!16([ g'16 b'16 gisis'16 ais'16)] | % m.8
  \tag #'layout { s4. | s4. | s4. \clef bass | }
  \tag #'midi   { s8. g'8. | s8. a'8. | s8. d'8. \clef bass | } % m.9-11

  % Page 1, System 3 (m. 12-17)
  \oneVoice
  r16 gis16([ b8-. a8-.)] | % m.12
  r16 fis16([ a8-. gis8-.)] | % m.13
  s4. | % m.14 (in lhLower so slur spans m.14-15 cleanly)
  \voiceOne
  r16 <gis b>16 r16 <a dis'>16 r16 <g cis'>16 | % m.15
  r16 b,16([ d8 cis8)] \bar "||" | % m.16
  \oneVoice
  d,4\(\p d8~ | % m.17

  % Page 1, System 4 (m. 18-23)
  <g, d>4 gis,8\) | % m.18
  a,8([ a,,8 a,8~)] | % m.19
  <d, a,>4 fis,8( | % m.20
  g,8) g,,4 | % m.21
  a,8( a,,8) ais,8( | % m.22
  ais,,8) b,8( b,,8) | % m.23

  % Page 1, System 5 (m. 24-30)
  bes,16([ bes,,16)] g'16([ bes16 g16 bes,16)] | % m.24
  a,,16([ a,16 e16 g16)] e,16([ e16)] | % m.25
  a,16([ a16 cis'16 e'16)] <a d'>16([ f'!16)] | % m.26
  \voiceOne
  d'4. | % m.27
  e'4 r8 | % m.28
  r8 d4(\< | % m.29
  e4)\> r8\! | % m.30

  % Page 2, System 1 (m. 31-36)
  \oneVoice
  d,4( d8~) | % m.31
  <g, d>4 gis,8 | % m.32
  \voiceOne
  a,4 ais,8 | % m.33
  \oneVoice
  <b,, b,>8 <c,! c!>4 | % m.34
  b,,16([ b,16)] g'16([ b16 g16 b,16)] | % m.35
  \voiceOne
  s16 <d b>16 \clef treble b'16([ d'16 \clef bass b16 d16)] | % m.36

  % Page 2, System 2 (m. 37-42)
  \tuplet 3/2 { a,,16([ a,16 d16)] } a8[ ais8] | % m.37
  b8[ c'!8 c'8] | % m.38
  b8 \oneVoice d,16([ a,16 d16 fis16 | % m.39
  a16 fis16)] e,,16([ e,16 g,16 e16 | % m.40
  g16 e16)] cis,,16([ cis,16 e,16_2 b,16_1 | % m.41
  cis16_4 e16 b16 \clef treble cis'16 e'16 b'16)] \clef bass | % m.42

  % Page 2, System 3 (m. 43-48)
  \tag #'layout {
    \voiceOne r8. b8.~ | % m.43
    \oneVoice <cis e g b>16 r16 r16 \clef treble \voiceOne g'16([ e'16 cis'16)] | % m.44
    <a cis' e' g'>16\fp r16 r16 s8. | % m.45
    r8 r16 s8. | % m.46
    s4. | % m.47
    s4. \clef bass | % m.48
  }
  \tag #'midi {
    r8. b8.~ | % m.43
    <cis e g b>16 r16 r16 \clef treble g'8.~ | % m.44
    <a cis' e' g'>16\fp r16 r16 e'8. | % m.45
    r8 r16 fis'8. | % m.46
    s8 b'4 | % m.47
    s8 cis''4 \clef bass | % m.48
  }

  % Page 2, System 4 (m. 49-54)
  \tag #'layout { s4. | }
  \tag #'midi   { s8 e'4 | } % m.49
  \oneVoice
  r16 cis16([ fis8 e8)] | % m.50
  \voiceOne
  s4 fis'16[ g'16] | % m.51
  \oneVoice
  r16 e16([ a8 g8)] | % m.52
  s4. \clef treble | % m.53 (in lhLower so slur spans m.53-54 cleanly)
  \voiceOne
  r16 a'!16([ g'16 b'16 gisis'16 ais'16)] | % m.54

  % Page 2, System 5 (m. 55-60)
  \tag #'layout { s4. | s4. \clef bass | s4. | }
  \tag #'midi   { s8 b'4 | s8 c''!4 \clef bass | s8 fis'4 | } % m.55-57
  \voiceOne
  <g b e'>8[ <e a e'>8] r16 <fis~ a~ e'>16 | % m.58
  <fis a d'>8[ <e g d'>8] r16 <e~ g~ d'>16 | % m.59
  <e g cis'>16 s16 <fis cis'>16 s16 <g cis'>16 s16 | % m.60

  % Page 2, System 6 (m. 61-67)
  \tag #'layout { s8. a8 ais16 | }
  \tag #'midi   { s8. a8 ais16 | } % m.61
  \oneVoice
  <d fis cis'>16 g,16 <cis e b>16 cis,16 r16 <e b~>16 | % m.62
  <cis b>16 fis,16 <b, d a>16 b,,16 r16 <d a~>16 | % m.63
  <b, a>16 e,16 <b, g>16 e,,16 <e g>16 e,16 | % m.64
  \tag #'layout { s4.\> | <b, d fis>4\! b,,8 | }
  \tag #'midi   { s4\> fis8~ | <b, fis>4\! b,,8 | } % m.65-66
  <b, d b>4.\fermata \bar "|." | % m.67
}

lhLower = {
  \clef treble
  \key b \minor
  \time 3/8
  \voiceTwo
  \mergeDifferentlyHeadedOn
  \mergeDifferentlyDottedOn

  % Page 1, System 1 (m. 1-5)
  \tag #'layout { s4. | s8. a'8. | \clef bass s8. e'8. | }
  \tag #'midi   { s4 e'8 | s4 fis'8 | \clef bass s4 cis'8 | } % m.1-3
  s4. | s4. | % m.4-5

  % Page 1, System 2 (m. 6-11)
  s4. | % m.6
  \oneVoice fis8([ d'8 g8] \clef treble | % m.7
  \voiceTwo e'8[ cis'8 fis'8)] | % m.8
  \tag #'layout { s4. | s8. a'8. | s8. d'8. \clef bass | }
  \tag #'midi   { s4 e'8 | s4 fis'8 | s4 b8 \clef bass | } % m.9-11

  % Page 1, System 3 (m. 12-17)
  s4.*2 | % m.12-13
  \oneVoice r16 cis16([ fis8 e!8] | % m.14
  \voiceTwo d8[ bis,8 cis8)] | % m.15
  r16 fis,16~ fis,4 \bar "||" | % m.16
  s4. | % m.17

  % Page 1, System 4 (m. 18-23)
  s4.*6 | % m.18-23

  % Page 1, System 5 (m. 24-30)
  s4.*3 | % m.24-26
  a8([ ais8 b8] | % m.27
  c'!8[ cis'8)] r8 | % m.28
  r8 cis8([ b,8 | % m.29
  bes,8 a,8)] r8 | % m.30

  % Page 2, System 1 (m. 31-36)
  s4.*2 | % m.31-32
  r8 a,,8([ ais,,8)] | % m.33
  s4.*2 | % m.34-35
  e,,16([ e,16)] s4 | % m.36

  % Page 2, System 2 (m. 37-42)
  \omit TupletNumber \omit TupletBracket
  s8 \tuplet 3/2 { \tag #'layout { a16 } \tag #'midi { s16 } a,16 e16 } \tuplet 3/2 { \tag #'layout { ais16 } \tag #'midi { s16 } ais,16 fis16 } | % m.37
  \tuplet 3/2 { \tag #'layout { b16 } \tag #'midi { s16 } b,16 g16 } \tuplet 3/2 { \tag #'layout { c'!16 } \tag #'midi { s16 } c!16 a16 } \tuplet 3/2 { \tag #'layout { c'16 } \tag #'midi { s16 } d16 fis16 } | % m.38
  \tuplet 3/2 { \tag #'layout { b16 } \tag #'midi { s16 } b,16 g16 } s4 | % m.39
  \undo \omit TupletNumber \undo \omit TupletBracket
  s4.*3 | % m.40-42

  % Page 2, System 3 (m. 43-48)
  \tag #'layout {
    s8. b16([ g16 e16)] | % m.43
    s8. \clef treble g'8.\laissezVibrer | % m.44
    s4. | % m.45
    s4. | % m.46
    s8 b'8\laissezVibrer s8 | % m.47
    s8 cis''8\laissezVibrer s8 \clef bass | % m.48
  }
  \tag #'midi {
    s4 g8~ | % m.43
    s8. \clef treble s16 e'8~ | % m.44
    s4 cis'8 | % m.45
    s4 d'8 | % m.46
    s8 \tuplet 3/2 { s16 g'8~ } g'8 | % m.47
    s8 \tuplet 3/2 { s16 a'8~ } a'8 \clef bass | % m.48
  }

  % Page 2, System 4 (m. 49-54)
  \tag #'layout { s8 e'8\laissezVibrer s8 | }
  \tag #'midi   { s8 \tuplet 3/2 { s16 cis'8~ } cis'8 | } % m.49
  s4. | % m.50
  d8( g4) | % m.51
  s4. | % m.52
  \oneVoice fis8([ d'8 g8] \clef treble | % m.53
  \voiceTwo e'8[ cis'8 fis'8)] | % m.54

  % Page 2, System 5 (m. 55-60)
  \tag #'layout {
    s8 b'8\laissezVibrer s8 | % m.55
    s8 c''!8\laissezVibrer_\markup { \italic "dim." } s8 \clef bass | % m.56
    s8 fis'8\laissezVibrer s8 | % m.57
  }
  \tag #'midi {
    s8 \tuplet 3/2 { s16 g'8~ } g'8 | % m.55
    s8 \tuplet 3/2 { s16 a'8~ }_\markup { \italic "dim." } a'8 \clef bass | % m.56
    s8 \tuplet 3/2 { s16 dis'8~ } dis'8 | % m.57
  }
  g16-.( cis16-. e16-. fis,16-.) r16 \tag #'layout { fis16 } \tag #'midi { s16 } | % m.58
  fis16-.( b,16-. e16-. e,16-.) r16 \tag #'layout { e16 } \tag #'midi { s16 } | % m.59
  e16 a,16 s16 a,,16 s16 a,16 | % m.60

  % Page 2, System 6 (m. 61-67)
  \tag #'layout { s4. | }
  \tag #'midi   { s4 fis8~ | } % m.61
  s4.*3 | % m.62-64
  \tag #'layout { s4. | s4. | }
  \tag #'midi   { s4 s16 d16~ | d4 s8 | } % m.65-66
  s4. | % m.67
}

% Extra LH voice for 3rd/4th simultaneous sustained tones in cascades
lhExtra = {
  \clef treble
  \key b \minor
  \time 3/8
  \voiceFour
  \mergeDifferentlyHeadedOn
  \mergeDifferentlyDottedOn

  % m. 1-3
  \tag #'layout { s4. | s4 fis'8 | \clef bass s4 cis'8 | }
  \tag #'midi   { s4. | s4 s16 d'16 | \clef bass s4 s16 a16 | } % m.1-3
  s4.*5 | % m.4-8
  \tag #'layout { s4. | s4 fis'8 | s4 b8 \clef bass | }
  \tag #'midi   { s4. | s4 s16 d'16 | s4 s16 a!16 \clef bass | } % m.9-11
  s4.*31 | % m.12-42

  % m. 43-49
  \tag #'layout {
    \voiceOne s4 g8\laissezVibrer | % m.43
    \voiceFour s8. \clef treble s16 e'8\laissezVibrer | % m.44
    s4. | s4. | % m.45-46
    \omit TupletNumber \omit TupletBracket
    s8 \tuplet 3/2 { s16 g'8\laissezVibrer } s8 | % m.47
    s8 \tuplet 3/2 { s16 a'8\laissezVibrer } s8 \clef bass | % m.48
    s8 \tuplet 3/2 { s16 cis'8\laissezVibrer } s8 | % m.49
    \undo \omit TupletNumber \undo \omit TupletBracket
  }
  \tag #'midi {
    s4 s16 e16~ | % m.43
    s8. \clef treble s8 cis'16~ | % m.44
    s4. | s4. | % m.45-46
    s8 \tuplet 3/2 { s8 fis'16 } e'8 | % m.47
    s8 \tuplet 3/2 { s8 fis'16~ } <d' fis'>8 \clef bass | % m.48
    s8 \tuplet 3/2 { s8 a16~ } <fis a>8 | % m.49
  }
  s4.*5 | % m.50-54

  % m. 55-57
  \tag #'layout {
    \omit TupletNumber \omit TupletBracket
    s8 \tuplet 3/2 { s16 g'8\laissezVibrer } s8 | % m.55
    s8 \tuplet 3/2 { s16 a'8\laissezVibrer } s8 \clef bass | % m.56
    s8 \tuplet 3/2 { s16 dis'8\laissezVibrer } s8 | % m.57
    \undo \omit TupletNumber \undo \omit TupletBracket
  }
  \tag #'midi {
    s8 \tuplet 3/2 { s8 fis'16 } e'8 | % m.55
    s8 \tuplet 3/2 { s8 fis'16~ } <dis' fis'>8 \clef bass | % m.56
    s8 \tuplet 3/2 { s8 b16~ } <g~ b~>8 | % m.57
  }
  s4.*3 | % m.58-60
  \tag #'layout { s4. | }
  \tag #'midi   { s4 s16 d16~ | } % m.61
  s4.*6 | % m.62-67
}

music = \new PianoStaff <<
  \new Staff = "rh" <<
    \new Voice = "rh1" \rhUpper
    \new Voice = "rh2" \rhInner
    \new Voice = "rh3" \rhHold
    \new Voice = "rh4" \rhMidiExtra
  >>
  \new Staff = "lh" <<
    \new Voice = "lh1" \lhUpper
    \new Voice = "lh2" \lhLower
    \new Voice = "lh3" \lhExtra
  >>
>>

\score {
  \keepWithTag #'layout \music
  \layout {}
}

\score {
  \unfoldRepeats \keepWithTag #'midi \music
  \midi {
    \tempo 8 = 54
  }
}
