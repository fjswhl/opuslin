\version "2.26.0"

\header {
  title = "Capriccio in C-sharp minor"
  subtitle = "8 Klavierstücke, Op. 76, No. 5"
  composer = "Johannes Brahms (1833-1897)"
  tagline = ##f
}

global = {
  \key cis \minor
  \time 6/8
  \tempo "Agitato, ma non troppo presto" 4. = 84
  \partial 4
}

pocoF = \markup { \italic "poco" \dynamic f }
fSemprePiu = \markup { \dynamic f \italic "sempre più" }
ppSost = \markup { \dynamic pp \italic "sost." }

rightOne = {
  \global
  \clef treble
  \oneVoice

  % m. 0 (pickup)
  gis4^\pocoF |

  % m. 1
  \voiceOne
  cis'4-.( dis'4-. e'4-.) |
  % m. 2
  eis'4-.( fis'4-. gis'4-.) |
  % m. 3
  a'4-.( cis''4-. gis'4-.) |
  % m. 4
  a'4-.( cis''4-. fis'4-.) |
  % m. 5
  gis'8.-.\( r16 fis'4( e'4)\) |
  % m. 6
  gis'8.-.\( r16 fis'4( e'4)\) |
  % m. 7
  e'4-.(\< fis'4-. cis'4-.)\! |
  % m. 8
  e'4-.(\> a4-. gis4-.)\! |
  % m. 9
  cis'4-.( dis'4-. e'4-.) |
  % m. 10
  eis'4-.( fis'4-. gis'4-.~) |
  % m. 11
  gis'4 gis''4-.( gis'4~) |
  % m. 12
  gis'4 a''4-.( b'!4-.) |
  % m. 13
  b'8.-.\( r16 <fis' a'>4( gis'4)\) |
  % m. 14
  b'8.-.\( r16 <fis' a'>4( gis'4)\) |
  % m. 15
  gis'4-.(\< a'4-. gis'4-.)\! |
  % m. 16
  a'4.~(\> a'8 gis'4)\! |
  % m. 17
  gis'4-.(\< a'4-. gis'4-.)\! |
  % m. 18
  gis'4.~(_\markup { \italic "dim." } gis'8 fis'4) |

  % m. 19
  <gis gis'>8-.^\markup { \italic "sostenuto" }\p <gis gis'>4( <gis gis'>4 <gis gis'>8~ |
  % m. 20
  <gis gis'>8 <gis gis'>4 <gis gis'>4 <gis gis'>8) |
  % m. 21
  gis'4.->(_\markup { \italic "ben marc." } gis'4.->) |
  % m. 22
  gis'4.->(\< gis'4-> ais'8->)\! |
  % m. 23
  <b b'>8-.^\markup { \italic "sostenuto" }\fp <b b'>4( <b b'>4 <b b'>8~ |
  % m. 24
  <b b'>8-- <b b'>4-- <b b'>4-- <b b'>8--) |
  % m. 25
  dis''4.->(_\markup { \italic "marc." } dis''4.->) |
  % m. 26
  dis''4.->(\< dis''4-> eis''8->)\! |
  % m. 27
  <fis' fis''>8-.^\fSemprePiu <fis' fis''>4( <fis' fis''>4 <fis' fis''>8) |
  % m. 28
  ais''4.( ais''4 bis''8) |
  % m. 29
  \oneVoice
  <cis'' eis'' gis'' cis'''>8-. <gis' eis'' gis''>8-. <ais' fis'' ais''>4-> <ais' e'' gis''>4-> |
  % m. 30
  \voiceOne
  ais''4.( ais''4 bis''8) |
  % m. 31
  \oneVoice
  <cis'' eis'' cis'''>8-.[ <gis' eis'' gis''>8-. <ais' fis'' ais''>8-.] <b' dis'' b''>8-.[ <fis' dis'' fis''>8-. <gis' dis'' gis''>8-.] |
  % m. 32
  <ais' cisis'' ais''>8-.[ <eis' cisis'' eis''>8-.] <fisis' dis'' fisis''>4-> <fisis' dis'' fisis''>4-> |
  % m. 33
  <gis'' gis'''>4\< <gis' gis''>4 <gis gis'>4\!\sf |
  % m. 34
  <gis'' gis'''>4\< <gis' gis''>4 <gis gis'>4\!\sf |
  % m. 35
  <gis'' gis'''>4\< <gis' gis''>4 <gis gis'>4\!\sf |
  % m. 36
  r4 r8 r4 gis8 |

  % m. 37
  \voiceOne
  cis'4-.( dis'4-. e'4-.) |
  % m. 38
  eis'4-.( fis'4-. gis'4-.) |
  % m. 39
  a'4-.( cis''4-. gis'4-.) |
  % m. 40
  a'4-.( cis''4-. fis'4-.) |
  % m. 41
  gis'8.-.\( r16 fis'4( e'4)\) |
  % m. 42
  gis'8.-.\( r16 fis'4( e'4)\) |
  % m. 43
  e'4-.(\< fis'4-. cis'4-.)\! |
  % m. 44
  e'4-.(\> a4-. gis4-.)\! |
  % m. 45
  cis'4-.(\< dis'4-. e'4-.)\! |
  % m. 46
  eis'4-.(\> fis'4-. gis'4-.)\! |
  % m. 47
  cis'4-.( dis'4-. e'4-.) |
  % m. 48
  fisis'4-.(\< gis'4-. cis''4-.)\! |
  % m. 49
  cis''8.-.\( r16 b'4( ais'4)\) |
  % m. 50
  cis''8.-.\( r16 b'4( ais'4)\) |
  % m. 51
  \oneVoice
  <dis' gis'>4-.(\> <b dis' fis'>4-. <fisis ais dis'>4~) |
  % m. 52
  <fisis ais dis'>4. gis4\! r8 |

  % m. 53 (poco tranquillo)
  \voiceOne
  gis''4-.\(^\markup { \italic "poco tranquillo" }\p fis''4( e''4)\) |
  % m. 54
  << { \voiceOne dis''4-.\( cis''4( b'4~)\) } \new Voice { \voiceTwo ais'4 s2 } >> \voiceOne |
  % m. 55
  << { \voiceTwo b'4 s2 } \new Voice { \voiceOne e''4-.\( dis''4( cis''4)\) } >> \voiceOne |
  % m. 56
  << { \voiceOne b'4-.\( ais'4( gis'4~)\) } \new Voice { \voiceTwo gis'4 s2 } >> \voiceOne |
  % m. 57
  << { \voiceTwo gis'2. } \new Voice { \voiceOne cis''4-.\( cisis''4( dis''4)\) } >> \voiceOne |
  % m. 58
  \oneVoice
  r8 <dis' cis''>4-.(^\markup { \italic "poco" }\p r8 <dis' b'~>4-.) |
  % m. 59
  << { \voiceTwo b'2. } \new Voice { \voiceOne e''4-.\(^\markup { \italic "a" } eis''4( fis''4)\) } >> \voiceOne |
  % m. 60
  \oneVoice
  r8 <e' d''!>4-.(^\markup { \italic "poco" }\p r8 <e' cis''>4-.) |

  % m. 61 (più tranquillo)
  \voiceOne
  b''4.(^\markup { \italic "più tranquillo" }_\markup { \italic "dolce" } ais''8[ fisis''8 gis''8] |
  % m. 62
  << { \voiceOne fis''8[ dis''8 e''8] cisis''8[ dis''8 fis''8]) } \new Voice { \voiceTwo cis''4 s2 } >> \voiceOne |
  % m. 63
  a''!4.( gis''8[ eis''8 fis''8] |
  % m. 64
  e''!8[ cisis''8 dis''8] bis'8[ cis''8 e''8]) |
  % m. 65
  gis''4-.\(^\markup { \italic "rit." } g''!4( fis''4)\) |
  % m. 66
  \oneVoice
  r8 <e' ais'>4-.(\p r8 <dis' b'>4-.) |
  % m. 67
  gis8[(\< cisis'8 <cis'! gis'>8]\> cis''8[ <b' gis''>8 b''8])\! |
  % m. 68
  r4 r8\p <fisis ais cis' fisis'>4.\fermata |

  % m. 69 (Tempo I.)
  <gis gis'>8-.^\markup { \bold "Tempo I." }_\ppSost <gis gis'>4( <gis gis'>4 <gis gis'>8~ |
  % m. 70
  <gis gis'>8 <gis gis'>4 <gis gis'>4 <gis gis'>8) \bar "||"

  % m. 71 (2/4 agitato)
  \time 2/4
  \voiceOne
  r16^\markup { \italic "agitato" }\p gis'16[( fis'16 gis'16)] r16 gis'16[( cis'16 gis'16)] |
  % m. 72
  r16\< gis'16[( fis'16 gis'16)] r16 gis'16[( cis'16 ais'16)]\! \bar "||"

  % m. 73 (6/8 sostenuto)
  \time 6/8
  <b b'>8-.^\markup { \italic "sostenuto" }\fp <b b'>4( <b b'>4 <b b'>8~ |
  % m. 74
  <b b'>8-- <b b'>4-- <b b'>4-- <b b'>8--) \bar "||"

  % m. 75 (2/4 cresc.)
  \time 2/4
  r16_\markup { \italic "cresc." } dis''16[( cis''16 dis''16)] r16 dis''16[( gis'16 dis''16)] |
  % m. 76
  r16\< dis''16[( cis''16 dis''16)] r16 dis''16[( gis'16 eis''16)]\! \bar "||"

  % m. 77 (6/8 f sempre più)
  \time 6/8
  <fis' fis''>8-.^\fSemprePiu <fis' fis''>4( <fis' fis''>4 <fis' fis''>8) \bar "||"

  % m. 78 (2/4)
  \time 2/4
  r16 ais''16[( gis''16 ais''16)] r16 ais''16[( dis''16 bis''16)] |
  % m. 79
  \oneVoice
  r16 <cis'' eis'' cis'''>16[( <gis' eis'' gis''>16) <ais' fis'' ais''>16~] <ais' fis'' ais''>16[ <ais' fis'' ais''>16~ <ais' fis'' ais''>16 <ais' fis'' ais''>16] |
  % m. 80
  \voiceOne
  r16 ais''16[( gis''16 ais''16)] r16 ais''16[( dis''16 bis''16)] |
  % m. 81
  \oneVoice
  r16 <cis'' eis'' cis'''>16[( <gis' eis'' gis''>16) <ais' fis'' ais''>16-.] r16 <b' dis'' b''>16[( <fis' dis'' fis''>16) <gis' dis'' gis''>16-.] |
  % m. 82
  r16 <ais' cisis'' ais''>16[( <eis' cisis'' eis''>16) <fisis' dis'' fisis''>16~] <fisis' dis'' fisis''>16[ <fisis' dis'' fisis''>16~ <fisis' dis'' fisis''>16 <fisis' dis'' fisis''>16] |
  % m. 83
  gis''16[( gis'16 a'!16 ais'16)] gis'16[(\< b16 bis16 <gis dis'>16-.)]\!\sf |
  % m. 84
  gis''16[( a'16 ais'16 b'16)] gis'16[(\< bis16 cis'16 <ais e'>16-.)]\!\sf |
  % m. 85
  gis''16[( b'16 bis'16 cis''16)] gis'16[(\< cisis'16 dis'16 <bis fis'>16-.)]\!\sf |
  % m. 86
  r4 r8. s16 |
  % m. 87
  r8 <cis' cis''>8[(\< <dis' dis''>8.\> <e' e''>16)]\! |
  % m. 88
  r8 <eis' eis''>8[(\< <fis' fis''>8.\> <gis' gis''>16)]\! |
  % m. 89
  r8 <a' a''>8[(\< <cis'' cis'''>8.\> <fisis' fisis''>16)]\! |
  % m. 90
  r8 <a' a''>8[(\< <cis'' cis'''>8.\> <fis' fis''>16)]\! |

  % m. 91
  \voiceOne
  r8 gis''8[(\< fis''8.\> e''16)]\! |
  % m. 92
  r8 gis''8[(\< fis''8.\> e''16)]\! |
  % m. 93
  r8 <cis'' e''>8[(\< <dis'' e''>8.\> cis''16)]\! |
  % m. 94
  r8 cis''8[(\< <fis' gis'>8.\> gis'16)]\! |

  % m. 95 (espress. ben sost.)
  r8^\markup { \italic "espress." } cis'8[(\< dis'8.\> e'!16)]\! |
  % m. 96
  r8 eis'8[( fis'8. bis16)] |
  % m. 97
  r8_\markup { \italic "cresc." } <cis' gis' cis''>8[( <dis' cis'' dis''>8. <e'! c''! e''>16)] |
  % m. 98
  \oneVoice
  r8 <gis'! cis'' eis''>8[(\< <a' fis''>8.\> bis'16)]\! |
  % m. 99
  r8\f <eis'' eis'''>8[(\< <fis'' fis'''>8.\> <bis' bis''>16)]\! |
  % m. 100
  r8 <cis'' cis'''>8[(\< <eis'' eis'''>8.\> <gisis' gisis''>16)]\! |
  % m. 101
  r8 <ais' ais''>8[(\< <cis'' cis'''>8.\> eis''16)]\! |
  % m. 102
  <cis'' cis'''>8.[(\> fis''16)]\! <cis'' cis'''>8.[(\> fisis''16)]\! |
  % m. 103
  <gis' cis'' dis'' gis''>4.\arpeggio(\f <fisis' fisis''>8) |
  % m. 104
  <ais' cis'' dis'' ais''>4.\arpeggio( <e' e''>8) |
  % m. 105
  <fis'! cis'' dis'' fis''!>4.\arpeggio( <fisis' fisis''>8) |
  % m. 106
  <gis' bis' dis'' gis''>4.\arpeggio(^\markup { \italic "rit." }\> <bis gis' bis'>8)\! |
  % m. 107
  \voiceOne
  r8^\markup { \italic "poco" }_\markup { \italic "dim." } cis''4( gis'8) |
  % m. 108
  r8^\markup { \italic "a" } gis'4( cis'8) |
  % m. 109
  \oneVoice
  r8 <fisis cis' dis'>4. |
  % m. 110
  r8^\markup { \italic "poco" } <fis! bis dis'>4. \clef bass
  \once \override Score.RehearsalMark.break-visibility = #begin-of-line-invisible
  \mark \markup { \musicglyph "scripts.ufermata" } \bar "||"

  % m. 111 (6/8 cresc. e string.)
  \time 6/8
  \voiceOne
  s16^\markup { \italic "cresc. e string." } cis'4( cis'4 f'!16) cis'8[( |
  % m. 112
  cis'8] dis'4 e'!8) s16 \clef treble cis''8.~( |
  % m. 113
  cis''16 cis''4 f''!16) cis''4( dis''8~ |
  % m. 114
  dis''8 d''!4) e''4( ais''8[ |
  % m. 115
  ais''8]) cis'''4( cis'''8[ cis'''8 cis'''8]) |
  % m. 116 (ff)
  \oneVoice
  r8 <gis'' cis''' e''' gis'''>8-. r8 r8 <bis' dis'' fis'' bis''>8-. r8 |
  % m. 117 (final incomplete bar: 5 eighths)
  \partial 8*5
  r8 <cis'' e'' gis'' cis'''>4~ <cis'' e'' gis'' cis'''>4\fermata \bar "|."
}

rightTwo = {
  \global
  \clef treble
  \voiceTwo

  % m. 0
  s4 |
  % m. 1
  s2. |
  % m. 2
  bis8[( b!8 ais8 a!8 dis'8 cis'8)] |
  % m. 3
  bis8[( fis'8 eis'8 e'!8 fisis'8 dis'8)] |
  % m. 4
  bis8[( b!8 \change Staff = "left" \voiceOne ais8 a!8 gis8 fisis8)] \change Staff = "right" \voiceTwo |
  % m. 5
  s4.\< a4.\!\> |
  % m. 6
  s4.\!\< a4.\!\> |
  % m. 7
  s4.\! a4( \change Staff = "left" \voiceOne fis8) \change Staff = "right" \voiceTwo |
  % m. 8
  s4. fis4( \change Staff = "left" \voiceOne dis8) \change Staff = "right" \voiceTwo |
  % m. 9
  s2. |
  % m. 10
  <<
    { \voiceThree s2 c'!4 }
    \new Voice { \voiceTwo bis8[( b!8 ais8 a!8 \change Staff = "left" \voiceOne fis8 e8)] }
  >> \change Staff = "right" \voiceTwo |
  % m. 11
  b4 s2 |
  % m. 12
  s2. |
  % m. 13
  s4. c'!4. |
  % m. 14
  s4. c'!4. |
  % m. 15
  fis'2. |
  % m. 16
  fis'2. |
  % m. 17
  fis'2. |
  % m. 18
  e'4. dis'4. |

  % m. 19
  b2.~ |
  % m. 20
  b2. |
  % m. 21
  <a dis'>8.[ fis'16 e'16 dis'16] e'16[ dis'16 cis'16 dis'16 e'16 fis'16] |
  % m. 22
  <a dis'>8.[ fis'16 e'16 dis'16] <b e'>16[ dis'16 cis'16 dis'16 <ais e'>16 fis'16] |
  % m. 23
  dis'2.~ |
  % m. 24
  dis'2. |
  % m. 25
  <e' ais'>8.[ cis''16 b'16 ais'16] b'16[ ais'16 gis'16 ais'16 b'16 cis''16] |
  % m. 26
  <e' ais'>8.[ cis''16 b'16 ais'16] <fis' b'>16[ ais'16 gis'16 ais'16 <eis' b'>16 cis''16] |
  % m. 27
  ais'2. |
  % m. 28
  <ais' e''>8.[ gis''16 fis''16 e''16] <cis'' fis''>16[ e''16 dis''16 e''16 <bis' fis''>16 gis''16] |
  % m. 29
  s2. |
  % m. 30
  <ais' e''>8.[ gis''16 fis''16 e''16] <cis'' fis''>16[ e''16 dis''16 e''16 <bis' fis''>16 gis''16] |
  % m. 31-36
  s2. | s2. | s2. | s2. | s2. | s2. |

  % m. 37
  s2. |
  % m. 38
  bis8[( b!8 ais8 a!8 dis'8 cis'8)] |
  % m. 39
  bis8[( fis'8 eis'8 e'!8 fisis'8 dis'8)] |
  % m. 40
  bis8[( b!8 \change Staff = "left" \voiceOne ais8 a!8 gis8 fisis8)] \change Staff = "right" \voiceTwo |
  % m. 41
  s4. a4. |
  % m. 42
  s4. a4. |
  % m. 43
  s4. a4( \change Staff = "left" \voiceOne fis8) \change Staff = "right" \voiceTwo |
  % m. 44
  s4. fis4( \change Staff = "left" \voiceOne dis8) \change Staff = "right" \voiceTwo |
  % m. 45
  s2. |
  % m. 46
  bis8[( b!8 ais8 a!8 \change Staff = "left" \voiceOne fis8 e8)] \change Staff = "right" \voiceTwo |
  % m. 47
  s2. |
  % m. 48
  \once \override Beam.positions = #'(-5 . -5)
  b8[( bis8 fis'8 e'8 \change Staff = "left" \voiceOne a8 gis8)] \change Staff = "right" \voiceTwo |
  % m. 49
  s4. dis'4. |
  % m. 50
  s4. dis'4. |
  % m. 51-52
  s2. | s2. |

  % m. 53
  \change Staff = "left" \voiceOne b8[( e'8 \change Staff = "right" \voiceTwo b'8~)] b'4. |
  % m. 54
  \change Staff = "left" \voiceOne fis8[( ais8 \change Staff = "right" \voiceTwo fis'8~)] fis'4. |
  % m. 55
  \change Staff = "left" \voiceOne gis8[( b8 \change Staff = "right" \voiceTwo gis'8~)] gis'4. |
  % m. 56
  \change Staff = "left" \voiceOne dis8[( fis8 \change Staff = "right" \voiceTwo b8~)] b4. |
  % m. 57
  s2. |
  % m. 58
  s2. |
  % m. 59
  s2. |
  % m. 60
  s2. |

  % m. 61
  \change Staff = "left" \voiceOne cis'8[( e'8 \change Staff = "right" \voiceTwo cis''8~)] cis''4. |
  % m. 62
  \change Staff = "left" \voiceOne ais8[( cis'8 \change Staff = "right" \voiceTwo a'8~)] a'4. |
  % m. 63
  s4. g'!4. |
  % m. 64
  a'8[( eis'8 fis'8)] gis'!8[( a'8 a8)] |
  % m. 65
  dis''2. |
  % m. 66-70
  s2. | s2. | s2. | s2. | s2. |

  % m. 71 (2/4)
  \time 2/4
  r16 <a dis'>8[ <a dis'>16] r16 <a e'>8[ <a e'>16] |
  % m. 72
  r16 <a dis'>8[ <a dis'>16] r16 <a e'>8[ <ais e'>16] |
  % m. 73 (6/8)
  \time 6/8
  dis'2.~ |
  % m. 74
  dis'2. |
  % m. 75 (2/4)
  \time 2/4
  r16 <e' ais'>8[ <e' ais'>16] r16 <e' b'>8[ <e' b'>16] |
  % m. 76
  r16 <e' ais'>8[ <e' ais'>16] r16 <e' b'>8[ <eis' b'>16] |
  % m. 77 (6/8)
  \time 6/8
  ais'2. |
  % m. 78 (2/4)
  \time 2/4
  r16 <ais' e''>8[ <ais' e''>16] r16 <cis'' fis''>8[ <bis' fis''>16] |
  % m. 79
  s2 |
  % m. 80
  r16 <ais' e''>8[ <ais' e''>16] r16 <cis'' fis''>8[ <bis' fis''>16] |
  % m. 81-90
  s2 | s2 | s2 | s2 | s2 | s2 | s2 | s2 | s2 | s2 |

  % m. 91
  s8 gis'8( <a' a''>4) |
  % m. 92
  s8 gis'8( <a' a''>4) |
  % m. 93
  s8 gis'8( fis'4) |
  % m. 94
  s8 e'8 a8.[ gis16] |

  % m. 95
  <<
    { \voiceFour s4 cis'4 }
    \new Voice { \voiceTwo s8 eis8[( fis8 fisis8)] }
  >> |
  % m. 96
  s8 cis'8 gis4 |
  % m. 97
  s8 eis'8[( fis'8 fisis'8)] |
  % m. 98-106
  s2 | s2 | s2 | s2 | s2 | s2 | s2 | s2 | s2 |
  % m. 107
  s8 <cis' gis'>8 s4 |
  % m. 108
  s8 <gis cis'>8 s4 |
  % m. 109-110
  s2 | s2 \clef bass |

  % m. 111 (6/8)
  \time 6/8
  g!16[\p cis'16 gis16 e16 a16 cis'16 gisis16 fis16 b16 f'!16] g!16[ e'16 |
  % m. 112
  gis16 eis'16 a16 fis'16 gisis16 fisis'16 b16 gis'16] \clef treble gis'16[ cis''16 gis'!16 cis'16 |
  % m. 113
  a'16 cis''16 gisis'16 fis'16 b'16 f''!16] g'!16[\f e''16 gis'16 eis''16 ais'16 fis''16] |
  % m. 114
  fisis'16[ fisis''16 gis'16 gis''16 b'16 a''16] <ais' cis''>16[ ais''16 ais'16 ais''16] <cis'' e''>16[ cis'''16 |
  % m. 115
  <cis'' e''>16 cis'''16] <e'' gis''!>16[ e'''16 e''16 e'''16 eis''16 eis'''16 fis''16 fis'''16 fisis''16 fisis'''16] |
  % m. 116
  s2. |
  % m. 117
  \partial 8*5
  s8*5 |
}

leftOne = {
  \global
  \clef bass
  \voiceOne

  % m. 0
  s4 |
  % m. 1
  e8[( eis8 fis8 fisis8 gis8 cis'8)] |
  % m. 2-4
  s2. | s2. | s2. |
  % m. 5
  bis,8[( dis8 fis8)] cis,8[( cis8 gis8)] |
  % m. 6
  bis,8[( dis8 fis8)] cis,8[( cis8 gis8)] |
  % m. 7
  bis,8[ a8 b,!8] ais,8[ cis8 s8] |
  % m. 8
  a,!8[ fis8 fis,8] bis,,8[ a,8 s8] |
  % m. 9
  e8[( eis8 fis8 fisis8 gis8 cis'8)] |
  % m. 10
  s2. |
  % m. 11
  dis8[( fis8 gis8 bis,8 fis8 dis'8)] |
  % m. 12
  e8[( gis8 cis'8 c!8 gis8 fis'8)] |
  % m. 13
  cis8[( e8 a8)] e,8[( e8 b8)] |
  % m. 14
  cis!8[( e8 a8)] e,8[( e8 b8)] |
  % m. 15
  dis8[( ais8 fis8)] d!8[( a!8 fis8)] |
  % m. 16
  \oneVoice
  cis,8[( a,8 e8)] <cis a>8[( e8 gis8)] |
  % m. 17
  bis,8[( ais8 fis8)] b,!8[( a!8 fis8)] |
  % m. 18
  b,,8[( b,8 fis8)] a4 b,8 |

  % m. 19
  \voiceOne
  r4 gis,4( gis,4 |
  % m. 20
  gis,4 gis,4 gis,4) |
  % m. 21
  gis,8-. gis,4 gis,8-. gis,4 |
  % m. 22
  gis,8-. gis,4 gis,4 cis8-. |
  % m. 23
  b,4( b,4 b,4 |
  % m. 24
  b,4 b,4 b,4) |
  % m. 25
  b,8-. b,4 b,8-. b,4 |
  % m. 26
  b,8-. b,4 b,4 e8-. |
  % m. 27
  cis4 cis4 b,4 |
  % m. 28
  \oneVoice
  <ais,, ais,>8-.[ <ais, ais>8-.] r8 <e, cis>8-.[ <e cis'>8-. <fis, fis>8-.] |
  % m. 29
  <cis, cis>8-. <cis cis'>8-. <fis fis'>8-.[ <fis, e>8-. <cis cis'>8-. <e, cis>8-.] |
  % m. 30
  <ais,, ais,>8-.[ <ais, ais>8-.] r8 <e, cis>8-.[ <e cis'>8-. <fis, fis>8-.] |
  % m. 31
  <cis, cis>8-.[ <cis cis'>8-. <fis, fis>8-.] <b,, b,>8-.[ <b, b>8-. <eis, eis>8-.] |
  % m. 32
  <ais,, ais,>8-.[ <ais, ais>8-. <dis dis'>8-.] <dis, dis>8-.[ <ais, ais>8-. <ais,, ais,>8-.] |
  % m. 33
  <gis,, gis,>8[( <a,, a,>8 <ais,, ais,>8 <b,, b,>8 <bis,, bis,>8 <gis, dis>8-.)] |
  % m. 34
  <a,, a,>8[( <ais,, ais,>8 <b,, b,>8 <bis,, bis,>8 <cis, cis>8 <ais, e>8-.)] |
  % m. 35
  <b,, b,>8[( <bis,, bis,>8 <cis, cis>8 <cisis, cisis>8 <dis, dis>8 <bis, fis>8-.)] |
  % m. 36
  r4 r8 r8 gis,4 |

  % m. 37
  \voiceOne
  e8[( eis8 fis8 fisis8 gis8 cis'8)] |
  % m. 38-40
  s2. | s2. | s2. |
  % m. 41
  bis,8[( dis8 fis8)] cis,8[( cis8 gis8)] |
  % m. 42
  bis,8[( dis8 fis8)] cis,8[( cis8 gis8)] |
  % m. 43
  bis,8[ a8 b,!8] ais,8[ cis8 s8] |
  % m. 44
  a,!8[ fis8 fis,8] bis,,8[ a,8 s8] |
  % m. 45
  e8[( eis8 fis8 fisis8 gis8 cis'8)] |
  % m. 46
  s2. |
  % m. 47
  e8[( eis8 fis8 fisis8 gis8 cis'8)] |
  % m. 48
  s2. |
  % m. 49
  \oneVoice
  e,8[( cis8 e8)] fisis,,8[( fisis,8 cis8)] |
  % m. 50
  e,8[( cis8 e8)] fisis,,8[( fisis,8 cis8)] |
  % m. 51
  dis,8[( b,8 dis,8 dis8 dis,8 dis8)] |
  % m. 52
  gis,,8[( dis,8 gis,8 b,8 dis8 gis8)] |

  % m. 53
  s4. cis,8[( cis8 gis8)] |
  % m. 54
  s4. b,,8[( b,8 fis8)] |
  % m. 55
  s4. ais,,8[( ais,8 fis8)] |
  % m. 56
  s4. gis,,8[( dis,8 b,8)] |
  % m. 57
  \voiceOne
  e8[( gis8 b8)] cis8[( gis8 b8)] |
  % m. 58
  \oneVoice
  dis8[( fisis8 ais8)] gis,8[( dis8 fisis8)] |
  % m. 59
  \voiceOne
  gis8[( b8 cisis'8)] e8[( b8 dis'8)] |
  % m. 60
  \oneVoice
  e8[( gis!8 cis'!8)] a,8[( e8 a8)] |

  % m. 61
  s4. e,8[( e8 a8)] |
  % m. 62
  s4. b,,8[( b,8 dis8)] |
  % m. 63
  fis8[( a8 cis'8)] dis,8[( a,8 cis8)] |
  % m. 64
  e8[( b8 a8)] e,8[( e8 a8)] |
  % m. 65
  eis,8[( d!8 eis8)] fis,8[( dis!8 fis8)] |
  % m. 66
  fisis,,8[( fisis,8 dis8)] gis,,8[( gis,8 dis8)] |
  % m. 67
  <eis, gis, eis>4 <e,! gis, e!>4( <dis, gis, dis>4) |
  % m. 68
  \voiceOne
  s4 r8 <dis, fisis,>4.\fermata |

  % m. 69
  gis,4( gis,4 gis,4 |
  % m. 70
  gis,4 gis,4 gis,4) \bar "||"

  % m. 71 (2/4)
  \time 2/4
  \oneVoice
  a,,16-. <gis, gis>8[( dis16)] a,16-. cis8[( fis16)] |
  % m. 72
  a,,16-. <gis, gis>8[( dis16)] b,,16-. e8[( b,16)] \bar "||"

  % m. 73 (6/8)
  \time 6/8
  \voiceOne
  b,4( b,4 b,4 |
  % m. 74
  b,4 b,4 b,4) \bar "||"

  % m. 75 (2/4)
  \time 2/4
  \oneVoice
  e,16-. <dis dis'>8[( ais16)] e,16-. <b, gis>8[( cis'16)] |
  % m. 76
  e,16-. <dis dis'>8[( ais16)] fis,16-. b8[( fis16)] \bar "||"

  % m. 77 (6/8)
  \time 6/8
  \voiceOne
  cis4 cis4 b,4 \bar "||"

  % m. 78 (2/4)
  \time 2/4
  \oneVoice
  <ais,, ais,>16-. <ais ais'>8[( <ais eis'>16)] <e, e>16-.[ <e cis'>16-.] r16 <fis, fis>16-. |
  % m. 79
  <cis, cis>16-.[ <cis cis'>16-.] r16 <fis fis'>16-. <dis! dis'!>16-.[ <ais, ais>16-. <fis, fis>16-. <dis,! dis!>16-.] |
  % m. 80
  <ais,, ais,>16-. <ais ais'>8[( <ais eis'>16)] <e, e>16-.[ <e cis'>16-.] r16 <fis, fis>16-. |
  % m. 81
  <cis, cis>16-.[ <cis cis'>16-.] r16 <fis, fis>16-. <b,, b,>16-.[ <b, b>16-.] r16 <eis, eis>16-. |
  % m. 82
  <ais,, ais,>16-.[ <ais, ais>16-.] r16 <dis! dis'!>16-. <bis, bis>16-.[ <fisis, fisis>16-. <dis, dis>16-. <bis,, bis,>16-.] |
  % m. 83
  \voiceOne
  gis,,16[( gis16 a!16 ais16)] gis,,16[( b16 bis16 <gis dis'>16-.)] |
  % m. 84
  \oneVoice
  gis,,16[( a16 ais16 b16)] gis,,16[( bis16 cis'16 <ais e'>16-.)] |
  % m. 85
  gis,,16[( b16 bis16 cis'16)] gis,,16[( cisis'16 dis'16 <bis fis'>16-.)] |
  % m. 86
  \voiceOne
  r4 r8 gis,16[( \change Staff = "right" \voiceTwo gis16)] \change Staff = "left" \voiceOne |
  % m. 87
  cis,16[( cis16 e16 eis16)] fis16[( fisis16 gis16 cis'16)] |
  % m. 88
  cis16[( gis16 bis16 b!16)] ais16[( a!16 dis'16 cis'16)] |
  % m. 89
  fis,16[( fis16 bis16 fis'16)] eis'16[( e'!16 dis'16 cis'16)] |
  % m. 90
  fis,16[( cis16 bis16 b!16)] ais16[( a!16 gis16 fisis16)] |
  % m. 91
  \oneVoice
  bis,16[( dis16 fis16 a,16)] cis,16[( cis16 e16 gis16)] |
  % m. 92
  bis,16[( dis16 fis16 a,16)] cis,16[( cis16 e16 gis16)] |
  % m. 93
  \voiceOne
  bis,16[( dis16 a16 b,!16)] ais,16[( cis16 fis16 e16)] |
  % m. 94
  a,!16[( cis16 fis16 fis,16)] bis,,16[( a,16 dis16 fis,16)] |

  % m. 95
  cis,16[( cis16 e!16 cis16)] eis16[( gis16 d!16 gis16)] |
  % m. 96
  cis,16[( cis16 a16 eis16)] fis16[( dis16 bis,16 cis16)] |
  % m. 97
  \oneVoice
  cis,16[( <cis gis>16 <gis e'!>16 e!16)] <fis cis'!>16[( cis!16 c'!16 d!16)] |
  % m. 98
  \voiceOne
  cis,16[( cis16 a16 eis16)] fis16[( dis16 bis,16 cis16)] |
  % m. 99
  cis,16[( cis16 eis16 gis16)] fis'16[( dis'16 bis16 a16)] |
  % m. 100
  cis,16[( cis16 eis16 gis16)] dis'16[( bis16 gisis16 fis16)] |
  % m. 101
  cis,16[( ais,16 cis16 eis16)] c'!16[( a16 fis16 dis16)] |
  % m. 102
  ais16[( e16 cis16 ais,16)] a!16[( e16 c!16 a,16)] |
  % m. 103
  \oneVoice
  <gis,, gis,>16\arpeggio[( cis16 dis16 gis16)] cis'16[( dis'16 gis'16 gis16)] |
  % m. 104
  <gis,, fisis,>16\arpeggio[( cis16 dis16 fisis16)] cis'16[( dis'16 fisis'16 fisis16)] |
  % m. 105
  <gis,, gis,>16\arpeggio[( cis16 dis16 gis16)] cis'16[( dis'16 gis'16 gis16)] |
  % m. 106
  <gis,, eis,>16\arpeggio[( bis,16 dis16 gis16)] bis16[( dis'16 gis'16 gis16)] |
  % m. 107
  <gis,, eis,>16\arpeggio[( gis,16 cis16 eis16)] gis16[( cis'16 eis'16 gis16)] |
  % m. 108
  gis,,16[( cis,16 e,!16 gis,16)] cis16[( e16 gis16 gis,16)] |
  % m. 109
  \tuplet 3/2 { gis,,8[( dis,8 ais,8)] } \tuplet 3/2 { cis8[( ais8 dis8)] } |
  % m. 110
  \tuplet 3/2 { gis,,8[( dis,8 gis,8)] } \tuplet 3/2 { dis8[( fis8 gis,8)] } \bar "||"

  % m. 111 (6/8)
  \time 6/8
  <e, e>8[( <d,! d!>8 <cis,! cis!>8 <c,! c!>8 <b,, b,>8)] <e, e>8[( |
  % m. 112
  <dis, dis>8 <cis,! cis!>8 <c,! c!>8 <b,, b,>8)] <e e'>8[( <dis dis'>8 |
  % m. 113
  <cis! cis'!>8 <c! c'!>8 <b, b>8)] \clef treble <cis' cis''>8[(\f <b b'>8 <ais ais'>8] |
  % m. 114
  <a! a'!>8[ <gis gis'>8 <fisis fisis'>8)] \clef bass <ais ais'>8[( <e e'>8 <ais, ais>8 |
  % m. 115
  <gis, gis>8 <e, e>8 <bis,, bis,>8-. <ais, ais>8-. <b,,! b,!>8-. <a, a!>8-.)] |
  % m. 116 (ff)
  <gis,, gis,>8-.\noBeam\ff <gis cis' e' gis'>8-.\noBeam r8 <gis,, gis,>8-.\noBeam <gis, bis, dis gis>8-.\noBeam r8 |
  % m. 117
  \partial 8*5
  <cis,, cis,>8-. <e gis cis' e'>4~ <e gis cis' e'>4\fermata \bar "|."
}

leftTwo = {
  \global
  \clef bass
  \voiceTwo

  % m. 0
  r8 r8 |
  % m. 1
  <cis, cis>8 r8 r8 <cis,, cis,>8 r8 r8 |
  % m. 2
  <cis, cis>8 r8 r8 <fis,, fis,>8 r8 r8 |
  % m. 3
  <fis, fis>8 r8 r8 <gis,, gis,>8 r8 r8 |
  % m. 4
  a,8 r8 r8 b,8 r8 r8 |
  % m. 5
  bis,4. s4. |
  % m. 6
  bis,4. s4. |
  % m. 7
  s4 b,!8 ais,4. |
  % m. 8
  s4 fis,8 bis,,4. |
  % m. 9
  <cis, cis>8 r8 r8 <cis,, cis,>8 r8 r8 |
  % m. 10
  <cis, cis>8 r8 r8 fis,8 r8 r8 |
  % m. 11
  b,4. bis,4. |
  % m. 12
  cis4. c!4. |
  % m. 13
  cis4. s4. |
  % m. 14
  cis4. s4. |
  % m. 15
  dis4. d!4. |
  % m. 16-18
  s2. | s2. | s2. |

  % m. 19
  e,2. |
  % m. 20
  cis,2. |
  % m. 21
  a,,4. a,,4. |
  % m. 22
  a,,4. b,,8[( e,8 b,,8)] |
  % m. 23
  b,,2. |
  % m. 24
  gis,2. |
  % m. 25
  e,4. e,4. |
  % m. 26
  e,4. fis,8[( b,8 fis,8)] |
  % m. 27
  fis,2( e,4) |
  % m. 28-36
  s2. | s2. | s2. | s2. | s2. | s2. | s2. | s2. | s2. |

  % m. 37
  <cis, cis>8 r8 r8 <cis,, cis,>8 r8 r8 |
  % m. 38
  <cis, cis>8 r8 r8 <fis,, fis,>8 r8 r8 |
  % m. 39
  <fis, fis>8 r8 r8 <gis,, gis,>8 r8 r8 |
  % m. 40
  a,8 r8 r8 b,8 r8 r8 |
  % m. 41
  bis,4. s4. |
  % m. 42
  bis,4. s4. |
  % m. 43
  s4 b,!8 ais,4. |
  % m. 44
  s4 fis,8 bis,,4. |
  % m. 45
  <cis, cis>8 r8 r8 <cis,, cis,>8 r8 r8 |
  % m. 46
  <cis, cis>8 r8 r8 fis,8 r8 r8 |
  % m. 47
  <cis, cis>8 r8 r8 <cis,, cis,>8 r8 r8 |
  % m. 48
  <cis, cis>8 r8 r8 <b,, b,>8 r8 r8 |
  % m. 49-56
  s2. | s2. | s2. | s2. | s2. | s2. | s2. | s2. |
  % m. 57
  e4. cis4. |
  % m. 58
  s2. |
  % m. 59
  gis4. e4. |
  % m. 60-67
  s2. | s2. | s2. | s2. | s2. | s2. | s2. | s2. |
  % m. 68
  dis,,4. s4. |
  % m. 69
  e,2. |
  % m. 70
  cis,2. |

  % m. 71-72 (2/4)
  \time 2/4
  s2 | s2 |
  % m. 73-74 (6/8)
  \time 6/8
  b,,2. |
  gis,2. |
  % m. 75-76 (2/4)
  \time 2/4
  s2 | s2 |
  % m. 77 (6/8)
  \time 6/8
  fis,2( e,4) |
  % m. 78-82 (2/4)
  \time 2/4
  s2 | s2 | s2 | s2 | s2 |
  % m. 83
  gis,,8 s4. |
  % m. 84-85
  s2 | s2 |
  % m. 86
  s4 s8 gis,8 |
  % m. 87
  s4 cis4 |
  % m. 88
  cis4 fis4 |
  % m. 89
  fis,4 gis4 |
  % m. 90
  fis,4 b,4 |
  % m. 91-92
  s2 | s2 |
  % m. 93
  bis,8.[ b,!16] ais,4 |
  % m. 94
  a,!8.[ fis,16] bis,,4 |
  % m. 95
  cis,4 cis,4 |
  % m. 96
  cis,4 cis4 |
  % m. 97
  s2 |
  % m. 98
  cis,4 cis4 |
  % m. 99
  cis,4 fis4 |
  % m. 100
  cis,4 dis4 |
  % m. 101
  cis,4 a,!4 |
  % m. 102
  ais,4 a,!4 |
  % m. 103-110
  s2 | s2 | s2 | s2 | s2 | s2 | s2 | s2 |
  % m. 111-116 (6/8)
  \time 6/8
  s2. | s2. | s2. | s2. | s2. | s2. |
  % m. 117
  \partial 8*5
  s8*5 |
}

\score {
  \new PianoStaff <<
    \new Staff = "right" \with {
      \consists "Span_arpeggio_engraver"
      connectArpeggios = ##t
    } <<
      \mergeDifferentlyHeadedOn
      \mergeDifferentlyDottedOn
      \new Voice = "rightOne" { \rightOne }
      \new Voice = "rightTwo" { \rightTwo }
    >>
    \new Staff = "left" <<
      \new Voice = "leftOne" { \leftOne }
      \new Voice = "leftTwo" { \leftTwo }
    >>
  >>
  \layout {
    \context {
      \Voice
      \override Beam.breakable = ##t
    }
  }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" <<
        \new Voice = "rightOne" { \rightOne }
        \new Voice = "rightTwo" { \rightTwo }
      >>
      \new Staff = "left" <<
        \new Voice = "leftOne" { \leftOne }
        \new Voice = "leftTwo" { \leftTwo }
      >>
    >>
  }
  \midi { }
}
