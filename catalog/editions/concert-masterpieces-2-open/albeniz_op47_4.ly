\version "2.26.0"

\header {
  title = "Suite española, Op. 47 — No. 4. Cádiz (Saeta)"
  composer = "Isaac Albéniz (1860-1909)"
  tagline = ##f
}

#(set-global-staff-size 18.5)

% Source: Isaac Albéniz, Suite espagnole, Op. 47, No. 4 Cádiz (Saeta)
% 1912 Friedrich Hofmeister, Leipzig, Pl. H. 8881 (public domain), pp. 18-23 (116 bars).
% Strict absolute pitch mode throughout; explicit barchecks on every measure.

rhS = \change Staff = "right"
lhS = \change Staff = "left"

global = {
  \key des \major
  \time 3/4
  \tempo "Allegretto, ma non troppo." 4 = 92
  s2.*28 |
  \bar "||"
  \key e \major
  s2.*4 |
  \bar "||"
  \key des \major
  s2.*8 |
  \bar "||"
  \key cis \minor
  s2.*32 |
  \bar "||"
  \key des \major
  s2.*28 |
  \bar "||"
  \key e \major
  s2.*4 |
  \bar "||"
  \key des \major
  s2.*12 \bar "|."
}

right = {
  \clef treble
  \key des \major
  \time 3/4
  \set Staff.connectArpeggios = ##t

  % === Page 18, System 1: mm. 1-4 (Intro) ===
  % m. 1
  r8_\p \tuplet 3/2 { aes'16( f'16 des'16 } aes8\staccato) <aes des' f' aes'>4\marcato\< <aes b! f' aes'>8\! |
  % m. 2
  r8 \tuplet 3/2 { aes'16( ges'16 c'16 } aes8\staccato) <aes c' ges' aes'>4\marcato\> <aes e'! aes'>8\! |
  % m. 3
  r8_\pp \tuplet 3/2 { aes'16( f'16 des'16 } aes8\staccato) <aes des' f' aes'>4\marcato <aes b! f' aes'>8 |
  % m. 4
  r8_\markup { \italic "poco rit." } \tuplet 3/2 { aes'16( ges'16 c'16 } aes8\staccato) <aes c' ges' aes'>4\marcato\> <aes e'! aes'>8\! |

  % === Page 18, System 2: mm. 5-8 (Theme A1) ===
  % m. 5
  <f' f''>4\tenuto^\markup { \italic "cantando" }_\markup { \column { \italic "dolce" \line { \dynamic p \italic "a tempo" } } }( <f' f''>4.\marcato <f' f''>8 |
  % m. 6
  <f' f''>8.\< <aes' aes''>16\! <aes' aes''>2) |
  % m. 7
  r8 <ges'! ges''!>8(\< <aes' aes''>8 <bes' bes''>8 <c'' c'''>8 <bes' bes''>8\! |
  % m. 8
  <des'' des'''>8\> <bes' bes''>8 <aes' aes''>2)\! |

  % === Page 18, System 3: mm. 9-12 ===
  % m. 9
  <f' f''>4\tenuto( <f' f''>4.\marcato <f' f''>8 |
  % m. 10
  <f' f''>8.\< <aes' aes''>16\! <aes' aes''>2) |
  % m. 11
  r8_\markup { \italic "cresc." } <ges'! ges''!>8( <aes' aes''>8 <bes' bes''>8 <c'' c'''>8 <bes' bes''>8 |
  % m. 12
  <f'' f'''>8\> <bes' bes''>8 <aes' aes''>2)\! |

  % === Page 18, System 4: mm. 13-16 ===
  % m. 13
  <c'' c'''>4\tenuto_\markup { \italic "poco rit." }\( <c'' c'''>4.\marcato <bes' bes''>8 |
  % m. 14
  <bes' bes''>4_\markup { \italic "a tempo" }( <aes' aes''>8)\) <f' f''>8\( <aes' aes''>8 <bes' bes''>8 |
  % m. 15
  <aes' aes''>4(
  <<
    { \voiceOne ges''8)\) d''!8\marcato\( ges''8\tenuto\arpeggio( f''8\tenuto) }
    \new Voice { \voiceTwo ges'8 ces''8_\markup { \italic "poco rit." } c''8\arpeggio c''8 }
  >> \oneVoice |
  % m. 16
  <<
    { \voiceOne f''4\arpeggio~ f''2\) }
    \new Voice { \voiceTwo f'2.\arpeggio_\markup { \italic "a tempo" } }
  >> \oneVoice |

  % === Page 18, System 5: mm. 17-20 ===
  % m. 17
  <<
    { \voiceOne des''8\tenuto c''8\tenuto c''4\tenuto bes'8\tenuto ees''8\tenuto\arpeggio }
    \new Voice { \voiceTwo <f' g'!>8_\markup { \italic "marcato" } <ees' g'>8 <des'! g'>4 <des' g'>8 <des' g'>8\arpeggio }
  >> \oneVoice |
  % m. 18
  <<
    { \voiceOne aes'8(_\p bes'8 c''8 bes'8 des''8\arpeggio bes'8) }
    \new Voice { \voiceTwo ees'8 f'8 aes'8 g'!8 aes'8\arpeggio g'8 }
  >> \oneVoice |
  % m. 19
  <<
    { \voiceOne bes'4\arpeggio ces''4( bes'4) }
    \new Voice { \voiceTwo <des' g'!>4\arpeggio <f' g'>4 <des' g'>4 }
  >> \oneVoice |
  % m. 20
  <<
    { \voiceOne aes'8( bes'8 c''8 ges''8 f''8 e''!8) }
    \new Voice { \voiceTwo ees'8\< f'8 ges'!8 c''8 c''8 c''8\! }
  >> \oneVoice |

  % === Page 19, System 1: mm. 21-24 ===
  % m. 21
  <f' f''>4\tenuto_\f( <f' f''>4.\marcato <f' f''>8 |
  % m. 22
  <f' f''>8. <aes' aes''>16 <aes' aes''>2) |
  % m. 23
  r8 <ges'! ges''!>8( <aes' aes''>8 <bes' bes''>8 <c'' c'''>8 <bes' bes''>8 |
  % m. 24
  <des'' des'''>8 <bes' bes''>8 <aes' aes''>2)\> |

  % === Page 19, System 2: mm. 25-28 ===
  % m. 25
  <f' f''>4\tenuto_\p\!( <f' f''>4. <f' f''>8 |
  % m. 26
  <f' f''>8. <aes' aes''>16 <aes' aes''>2) |
  % m. 27
  r8_\markup { \italic "cresc." } <ges'! ges''!>8( <aes' aes''>8 <bes' bes''>8 <c'' c'''>8 <bes' bes''>8 |
  % m. 28
  <f'' f'''>8 <bes' bes''>8 <aes' aes''>4\accent\fermata) <a'! dis'' gis''>8_\markup { \dynamic pp \italic "subito" } fisis''8 |

  % === Page 19, System 3: mm. 29-32 (E major episode) ===
  \key e \major
  % m. 29
  <gis' gis''>4\tenuto_\mf( <gis' gis''>4.\marcato <gis' gis''>8 |
  % m. 30
  <a' a''>8 <g'! g''!>8 <a' a''>8_\markup { \italic "cresc." } <b' b''>8 <e'' e'''>8_\markup { \italic "rit." } <dis'' dis'''>8) |
  % m. 31
  <gis' gis''>4\tenuto_\p( <gis' gis''>4.\marcato <gis' gis''>8 |
  % m. 32
  <a' a''>8 <g'! g''!>8 <a' a''>8 <b' b''>8 <e'' e'''>8\arpeggio_\markup { \italic "rit." } <dis'' dis'''>8) |

  % === Page 19, System 4: mm. 33-36 (D-flat major) ===
  \key des \major
  % m. 33-35
  <aes' aes''>4_\mf <aes' ges'' aes''>4
  <<
    { \voiceOne aes''4~ | aes''8 r8 r4 r4 | ges'8( aes'8 g'!8 aes'8 bes'8 f'8) | }
    \new Voice { \voiceTwo <aes'~ e''!>4\accent | <aes' f''>8 <ges' c'' ees''>8( <f' des''>8) <ees' a'! c''>8( <des' bes'>8) <ces' f' aes'>8( | bes2.) | }
  >> \oneVoice
  % m. 36
  <c' ges' bes'>4\arpeggio
  <<
    { \voiceOne des''4.\arpeggio( c''8) }
    \new Voice { \voiceTwo ges'2\arpeggio }
  >> \oneVoice |

  % === Page 19, System 5: mm. 37-40 (Intro return) ===
  % m. 37
  r8^\markup { \italic "a tempo" }_\markup { \italic "sotto voce" } \tuplet 3/2 { aes'16( f'16 des'16 } aes8\staccato) <aes des' f' aes'>4\accent <aes b! f' aes'>8 |
  % m. 38
  r8 \tuplet 3/2 { aes'16( ges'16 c'16 } aes8\staccato) <aes c' ges' aes'>4\accent <aes e'! aes'>8 |
  % m. 39
  r8_\markup { \dynamic pp \italic "morendo" } \tuplet 3/2 { aes'16( f'16 des'16 } aes8\staccato) <aes des' f' aes'>4\accent <aes b! f' aes'>8 |
  % m. 40
  r8 \tuplet 3/2 { aes'16( ges'16 c'16 } aes8\staccato) <aes c' ges' aes'>4\accent_\markup { \italic "rit." } <aes e'! aes'>8 |

  % === Page 20, System 1: mm. 41-44 (C-sharp minor middle section) ===
  \key cis \minor
  % m. 41
  <e' gis'>8\staccato^\markup { \italic "a tempo" }_\markup { \italic "marcato il canto" } <e' gis'>8\staccato <e' gis'>8\staccato\< <e' gis'>8\staccato <e' gis'>8\staccato <e' gis'>8\staccato\! |
  % m. 42
  <e' gis'>8\staccato <e' gis'>8\staccato <e' gis'>8\staccato\> <e' gis'>8\staccato <e' gis'>8\staccato <e' gis'>8\staccato\! |
  % m. 43
  <<
    { \voiceOne gis''2.~ }
    \new Voice { \voiceTwo <e' gis'>8\staccato <e' gis'>8\staccato <e' gis'>8\staccato <e' gis'>8\staccato <e' gis'>8\staccato <e' gis'>8\staccato }
  >> \oneVoice |
  % m. 44
  <<
    { \voiceOne gis''2. }
    \new Voice { \voiceTwo <e' gis'>8\staccato <e' gis'>8\staccato <e' gis'>8\staccato <e' gis'>8\staccato <e' gis'>8\staccato <e' gis'>8\staccato }
  >> \oneVoice |

  % === Page 20, System 2: mm. 45-48 ===
  % m. 45
  <<
    { \voiceOne cis''8\marcato( \tuplet 3/2 { b'16 cis''16 b'16 } a'8 b'8 cis''8 a'8) }
    \new Voice { \voiceTwo gis'2(_\mf\> fis'4)\! }
  >> \oneVoice |
  % m. 46
  <<
    { \voiceOne cis''8\marcato( \tuplet 3/2 { b'16 cis''16 b'16 } a'8 b'8 cis''8 a'8) }
    \new Voice { \voiceTwo gis'2(_\p\> fis'4)\! }
  >> \oneVoice |
  % m. 47
  <<
    { \voiceOne b'8\accent( \tuplet 3/2 { a'16 b'16 a'16 } gis'4\tenuto) a'8( b'!8 }
    \new Voice { \voiceTwo e'4 dis'8 dis'8 e'8\< fis'8\! }
  >> \oneVoice |
  % m. 48
  <<
    { \voiceOne cis''8 b'8 a'8 b'8 gis'4\tenuto) }
    \new Voice { \voiceTwo gis'8\> fis'8 e'8 fis'8 dis'4\! }
  >> \oneVoice |

  % === Page 20, System 3: mm. 49-52 ===
  % m. 49
  <e' gis'>8\staccato^\markup { \italic "a tempo" }_\p <e' gis'>8\staccato <e' gis'>8\staccato <e' gis'>8\staccato <e' gis'>8\staccato <e' gis'>8\staccato |
  % m. 50
  <e' gis'>8\staccato <e' gis'>8\staccato <e' gis'>8\staccato <e' gis'>8\staccato <e' gis'>8\staccato <e' gis'>8\staccato |
  % m. 51
  <<
    { \voiceOne gis''2.~ }
    \new Voice { \voiceTwo <e' gis'>8\staccato <e' gis'>8\staccato <e' gis'>8\staccato <e' gis'>8\staccato <e' gis'>8\staccato <e' gis'>8\staccato }
  >> \oneVoice |
  % m. 52
  <<
    { \voiceOne gis''2. }
    \new Voice { \voiceTwo <e' gis'>8\staccato <e' gis'>8\staccato <e' gis'>8\staccato <e' gis'>8\staccato <e' gis'>8\staccato <e' gis'>8\staccato }
  >> \oneVoice |

  % === Page 20, System 4: mm. 53-56 ===
  % m. 53
  <<
    { \voiceOne cis''8\marcato( \tuplet 3/2 { b'16 cis''16 b'16 } a'8 b'8 cis''8 a'8) }
    \new Voice { \voiceTwo gis'2(_\mf\> fis'4)\! }
  >> \oneVoice |
  % m. 54
  <<
    { \voiceOne cis''8\marcato( \tuplet 3/2 { b'16 cis''16 b'16 } a'8 b'8 cis''8 a'8) }
    \new Voice { \voiceTwo gis'2(_\p\> fis'4)\! }
  >> \oneVoice |
  % m. 55
  <cis' e'>8 <cis' e'>8 <bis e'>8 <cis' e'>8 <dis' gis'>8(\> <cis' fis'>8)\! |
  % m. 56
  <<
    { \voiceOne e'8\accent \tuplet 3/2 { dis'16( e'16 dis'16) } }
    \new Voice { \voiceTwo <ais b>4\arpeggio }
  >> \oneVoice
  \clef bass <gis cis'>8( a8) <gis cis'>4\arpeggio \clef treble |

  % === Page 20, System 5: mm. 57-60 ===
  % m. 57
  <bis dis'>8^\markup { \italic "a tempo" } <bis dis'>8 <cis' dis'>8\marcato\< <cis' dis'>8\! <cis' dis'>8\> <cis' dis'>8\! |
  % m. 58
  <bis dis'>8[\> <cis' dis'>8]( <bis dis'>8)[\! <b' cis''>8]\( <ais' cis''>8[( gis''8])\) |
  % m. 59
  <<
    { \voiceOne gis''4\marcato\arpeggio( fis''8 b'8 e''8 dis''8 }
    \new Voice { \voiceTwo <ais' b'>4\arpeggio_\mf( <ais' b'>8) ais'8 <ais' b'>4 }
  >> \oneVoice |
  % m. 60
  <<
    { \voiceOne \tuplet 3/2 { cis''16 dis''16 cis''16 } b'16 a'16 gis'4 gis'4) }
    \new Voice { \voiceTwo a'8 gis'16 fis'16 e'8 fis'8 e'4 }
  >> \oneVoice |

  % === Page 21, System 1: mm. 61-63 ===
  % m. 61
  <bis dis'>8^\markup { \italic "a tempo" } <bis dis'>8 <cis' dis'>8 <cis' dis'>8 <cis' dis'>8 <cis' dis'>8 |
  % m. 62
  <bis dis'>8[ <cis' dis'>8]( <bis dis'>8)[ <b' cis''>8]( <ais' cis''>8[ <a'! cis''>8\fermata]) |
  % m. 63
  <<
    { \voiceOne e''8( \tuplet 3/2 { dis''16 e''16 dis''16 } cis''8. cis''16 dis''16 fis''16 dis''16 b'16) }
    \new Voice { \voiceTwo b'4_\markup { \italic "dolcissimo" } s4 b'4 }
  >> \oneVoice |

  % === Page 21, System 2: mm. 64-66 ===
  % m. 64
  cis''8\staccato( \tuplet 3/2 { cis''16 dis''16 cis''16 } b'16 e''16 cis''16 dis''16 b'4) |
  % m. 65
  <cis' dis'>4^\markup { \italic "a tempo" }_\mf( <bis dis'>4) <cis' dis'>4( |
  % m. 66
  <bis dis'>8) dis'''16(_\markup { \dynamic p \italic "ma sonoro" } e'''16 fis'''16 gis'''16 fis'''16 dis'''16 bis''16 e'''16 dis'''16 a''16) |

  % === Page 21, System 3: mm. 67-69 ===
  % m. 67
  gis''8_\mf r8 <bis dis'>4 <cis' dis'>4\accent( |
  % m. 68
  <bis dis'>8) dis'''16(_\markup { \dynamic mf \italic "sonoro" } e'''16 fis'''16 gis'''16 fis'''16 dis'''16 bis''16 e'''16 dis'''16 a''16) |
  % m. 69
  gis''8_\f fis''16( gis''16 a''16 b''16 a''16 gis''16 fis''16 a''16 gis''16 e''16) |

  % === Page 21, System 4: mm. 70-72 ===
  % m. 70
  dis''16(_\markup { \italic "rit. molto" } e''16 fis''16 gis''16 fis''16\marcato dis''16 e''16\marcato cis''16 dis''16\marcato b'16 cis''16\marcato a'16) |
  % m. 71-72
  <<
    { \voiceOne gis'8^\markup { \italic "a tempo" }( \tuplet 3/2 { fis'16\marcato gis'16 a'16 } \tuplet 3/2 { gis'16 a'16 gis'16 } \tuplet 3/2 { fis'16\marcato gis'16 a'16 } \tuplet 3/2 { gis'16 a'16 gis'16 } \tuplet 3/2 { fis'16\marcato gis'16 a'16 } | gis'8) r8 r4 r4 | }
    \new Voice { \voiceTwo gis'8 cis'8( dis'8) cis'8( dis'8) cis'8( | dis'8) s8 s2 | }
  >> \oneVoice

  % === Page 21, System 5: mm. 73-76 (Intro return) ===
  \key des \major
  % m. 73
  r8^\markup { \italic "a tempo" }_\f \tuplet 3/2 { aes'16( f'16 des'16 } aes8\staccato) <aes des' f' aes'>4\accent <aes b! f' aes'>8 |
  % m. 74
  r8 \tuplet 3/2 { aes'16( ges'16 c'16 } aes8\staccato) <aes c' ges' aes'>4\accent\> <aes e'! aes'>8\! |
  % m. 75
  r8_\p \tuplet 3/2 { aes'16( f'16 des'16 } aes8\staccato) <aes des' f' aes'>4\accent\< <aes b! f' aes'>8\! |
  % m. 76
  r8 \tuplet 3/2 { aes'16( ges'16 c'16 } aes8\staccato) <aes c' ges' aes'>4\accent\> <aes e'! aes'>8\! |

  % === Page 22, System 1: mm. 77-80 (Recapitulation A') ===
  % m. 77
  <f' f''>4\tenuto^\markup { \italic "a tempo" }_\markup { \dynamic p \italic "dolce" }( <f' f''>4.\marcato <f' f''>8 |
  % m. 78
  <f' f''>8. <aes' aes''>16 <aes' aes''>2\accent) |
  % m. 79
  r8 <ges'! ges''!>8( <aes' aes''>8 <bes' bes''>8 <c'' c'''>8 <bes' bes''>8 |
  % m. 80
  <des'' des'''>8 <bes' bes''>8 <aes' aes''>2) |

  % === Page 22, System 2: mm. 81-84 ===
  % m. 81
  <f' f''>4\tenuto( <f' f''>4.\marcato <f' f''>8 |
  % m. 82
  <f' f''>8. <aes' aes''>16 <aes' aes''>2\accent) |
  % m. 83
  r8_\markup { \italic "cresc." } <ges'! ges''!>8( <aes' aes''>8 <bes' bes''>8 <c'' c'''>8 <bes' bes''>8 |
  % m. 84
  <f'' f'''>8\> <bes' bes''>8 <aes' aes''>2)\! |

  % === Page 22, System 3: mm. 85-88 ===
  % m. 85
  <c'' c'''>4\tenuto_\markup { \italic "poco rit." }\( <c'' c'''>4.\marcato <bes' bes''>8 |
  % m. 86
  <bes' bes''>4^\markup { \italic "a tempo" }( <aes' aes''>8)\) <f' f''>8\( <aes' aes''>8 <bes' bes''>8 |
  % m. 87
  <aes' aes''>4(
  <<
    { \voiceOne ges''8)\) d''!8\marcato\( ges''8\tenuto\arpeggio( f''8\tenuto) }
    \new Voice { \voiceTwo ges'8 ces''8_\markup { \italic "poco rit." } c''8\arpeggio c''8 }
  >> \oneVoice |
  % m. 88
  <<
    { \voiceOne f''4\arpeggio~ f''2\) }
    \new Voice { \voiceTwo f'2.\arpeggio }
  >> \oneVoice |

  % === Page 22, System 4: mm. 89-92 ===
  % m. 89
  <<
    { \voiceOne des''8\tenuto^\markup { \italic "a tempo" } c''8\tenuto c''4\tenuto bes'8\tenuto ees''8\tenuto\arpeggio }
    \new Voice { \voiceTwo <f' g'!>8_\markup { \italic "marcato" } <ees' g'>8 <des'! g'>4 <des' g'>8 <des' g'>8\arpeggio }
  >> \oneVoice |
  % m. 90
  <<
    { \voiceOne aes'8(_\p bes'8 c''8 bes'8 des''8\arpeggio bes'8) }
    \new Voice { \voiceTwo ees'8 f'8 aes'8 g'!8 aes'8\arpeggio g'8 }
  >> \oneVoice |
  % m. 91
  <<
    { \voiceOne bes'4\arpeggio ces''4( bes'4) }
    \new Voice { \voiceTwo <des' g'!>4\arpeggio <f' g'>4\< <des' g'>4\! }
  >> \oneVoice |
  % m. 92
  <<
    { \voiceOne aes'8( bes'8 c''8 ges''8 f''8 e''!8) }
    \new Voice { \voiceTwo ees'8\< f'8 ges'!8 c''8 c''8 c''8\! }
  >> \oneVoice |

  % === Page 22, System 5: mm. 93-96 ===
  % m. 93
  <f' f''>4\staccato^\markup { \italic "a tempo" }_\f( <f' f''>4.\marcato <f' f''>8 |
  % m. 94
  <f' f''>8. <aes' aes''>16 <aes' aes''>2) |
  % m. 95
  r8 <ges'! ges''!>8( <aes' aes''>8 <bes' bes''>8 <c'' c'''>8 <bes' bes''>8 |
  % m. 96
  <des'' des'''>8 <bes' bes''>8 <aes' aes''>2) |

  % === Page 23, System 1: mm. 97-100 ===
  % m. 97
  <f' f''>4\tenuto( <f' f''>4.\marcato <f' f''>8 |
  % m. 98
  <f' f''>8. <aes' aes''>16 <aes' aes''>2) |
  % m. 99
  r8 <ges'! ges''!>8( <aes' aes''>8 <bes' bes''>8 <c'' c'''>8 <bes' bes''>8 |
  % m. 100
  <f'' f'''>8 <bes' bes''>8 <aes' aes''>4\fermata) <a'! dis'' gis''>8_\markup { \dynamic pp \italic "rit." } fisis''8 |

  % === Page 23, System 2: mm. 101-104 (E major episode) ===
  \key e \major
  % m. 101
  <gis' gis''>4\tenuto_\p( <gis' gis''>4. <gis' gis''>8 |
  % m. 102
  <a' a''>8 <g'! g''!>8 <a' a''>8 <b' b''>8 <e'' e'''>8 <dis'' dis'''>8) |
  % m. 103
  <gis' gis''>4\tenuto( <gis' gis''>4.\marcato <gis' gis''>8 |
  % m. 104
  <a' a''>8 <g'! g''!>8 <a' a''>8 <b' b''>8 <e'' e'''>8\arpeggio_\markup { \italic "rit." } <dis'' dis'''>8) |

  % === Page 23, System 3: mm. 105-108 (D-flat major) ===
  \key des \major
  % m. 105-107
  <aes' aes''>4^\markup { \italic "a tempo" }_\mf <aes' ges'' aes''>4
  <<
    { \voiceOne aes''4~ | aes''8 r8 r4 r4 | ges'8( aes'8 g'!8 aes'8 bes'8 f'8) | }
    \new Voice { \voiceTwo <aes'~ e''!>4\accent | <aes' f''>8 <ges' c'' ees''>8( <f' des''>8) <ees' a'! c''>8( <des' bes'>8) <ces' f' aes'>8( | bes2.) | }
  >> \oneVoice
  % m. 108
  <c' ges' bes'>4\arpeggio
  <<
    { \voiceOne des''4.\accent\arpeggio( c''8) }
    \new Voice { \voiceTwo ges'2\arpeggio }
  >> \oneVoice |

  % === Page 23, System 4: mm. 109-112 (Intro return) ===
  % m. 109
  r8^\markup { \italic "a tempo" }_\p \tuplet 3/2 { aes'16( f'16 des'16 } aes8\staccato) <aes des' f' aes'>4\accent\< <aes b! f' aes'>8 |
  % m. 110
  r8\! \tuplet 3/2 { aes'16( ges'16 c'16 } aes8\staccato) <aes c' ges' aes'>4\accent <aes e'! aes'>8\staccato |
  % m. 111
  r8_\pp \tuplet 3/2 { aes'16( f'16 des'16 } aes8\staccato) <aes des' f' aes'>4\accent <aes b! f' aes'>8 |
  % m. 112
  r8 \tuplet 3/2 { aes'16( ges'16 c'16 } aes8\staccato) <aes c' ges' aes'>4\accent <aes e'! aes'>8\staccato |

  % === Page 23, System 5: mm. 113-116 (Coda) ===
  % m. 113 (cross-staff arpeggio carried from left voice)
  <aes f' aes'>8_\pp s8 s2 |
  % m. 114
  s2. |
  % m. 115
  \ottava #1 <des''' f''' aes''' des''''>2.\arpeggio_\pp \ottava #0 \clef bass |
  % m. 116
  <f des' f'>2.\fermata |
}

left = {
  \clef bass
  \key des \major
  \time 3/4
  \set Staff.connectArpeggios = ##t

  % === Page 18, System 1: mm. 1-4 ===
  % m. 1
  des2 aes,8( d!8 |
  % m. 2
  ees2) aes,8( c8 |
  % m. 3
  des2)_\markup { \italic "una corda" } aes,8( d!8 |
  % m. 4
  ees2) aes,8( c8 |

  % === Page 18, System 2: mm. 5-8 ===
  % m. 5
  des8\staccato)_\markup { \italic "tre corde" } \tuplet 3/2 { g!16( aes16 des'16 } r8 f'8\tenuto) aes,8\staccato <aes des' f'>8\staccato |
  % m. 6
  des8\staccato \tuplet 3/2 { g!16( aes16 des'16 } f'8\staccato) <aes des' f'>8\tenuto aes,8\staccato <aes des' f'>8\staccato |
  % m. 7
  ees8\staccato \tuplet 3/2 { g!16( aes16 c'16 } ges'!8\staccato) <aes c' ges'>8\tenuto aes,8\staccato <aes c' ges'>8\staccato |
  % m. 8
  ees8\staccato \tuplet 3/2 { g!16( aes16 c'16 } ges'!8\staccato) <aes c' ges'>8\tenuto aes,8\staccato <aes c' ges'>8\staccato |

  % === Page 18, System 3: mm. 9-12 ===
  % m. 9
  des8\staccato \tuplet 3/2 { g!16( aes16 des'16 } r8 f'8\tenuto) aes,8\staccato <aes des' f'>8\staccato |
  % m. 10
  des8\staccato \tuplet 3/2 { g!16( aes16 des'16 } f'8\staccato) <aes des' f'>8\tenuto aes,8\staccato <aes des' f'>8\staccato |
  % m. 11
  ees8\staccato \tuplet 3/2 { g!16( aes16 c'16 } ges'!8\staccato) <aes c' ges'>8\tenuto aes,8\staccato <aes c' ges'>8\staccato |
  % m. 12
  ees8\staccato \tuplet 3/2 { g!16( aes16 c'16 } ges'!8\staccato) <aes c' ges'>8\tenuto aes,8\staccato <aes c' e'!>8\staccato\tenuto |

  % === Page 18, System 4: mm. 13-16 ===
  % m. 13
  f8\staccato \tuplet 3/2 { a!16( des'16 f'16 } a'!8\staccato) <des' f'>8\tenuto f8\staccato <a! ees'>8\staccato |
  % m. 14
  ges8\staccato \tuplet 3/2 { c'16( des'16 ges'16) } r8 d'!8 b,!8\accent <bes f'>8 |
  % m. 15
  c8\staccato \tuplet 3/2 { g!16( aes16 ees'16) } \clef treble
  <<
    { \voiceOne r4 ees'8( des'8) }
    \new Voice { \voiceTwo r8 aes4.\accent }
  >> \oneVoice \clef bass |
  % m. 16
  des8 \tuplet 3/2 { a!16( bes16 ces'16 } bes8^\< d'!8 f'8 ees'8)\! |

  % === Page 18, System 5: mm. 17-20 ===
  % m. 17
  ees,8 \tuplet 3/2 { d!16( ees16 f16 } ees8\staccato) ees4 ees8 |
  % m. 18
  <<
    { \voiceOne c'8( des'8 ees'8 des'8 g'!8 des'8) }
    \new Voice { \voiceTwo ees2. }
  >> \oneVoice |
  % m. 19
  f8 \tuplet 3/2 { e'!16( f'16 ges'16 } f'8\staccato) f'4\tenuto f'8\staccato \clef treble |
  % m. 20
  <<
    { \voiceOne c'8( des'8 ees'8 aes'8 ges'8 f'8) }
    \new Voice { \voiceTwo c'2._\markup { \italic "rit." } }
  >> \oneVoice \clef bass |

  % === Page 19, System 1: mm. 21-24 ===
  % m. 21
  des8\staccato \tuplet 3/2 { g!16( aes16 des'16 } r8 f'8\tenuto) aes,8\staccato <aes des' f'>8\staccato |
  % m. 22
  des8\staccato \tuplet 3/2 { g!16( aes16 des'16 } f'8\staccato) <aes des' f'>8\tenuto aes,8\staccato <aes des' f'>8\staccato |
  % m. 23
  ees8\staccato \tuplet 3/2 { g!16( aes16 c'16 } ges'!8\staccato) <aes c' ges'>8\tenuto aes,8\staccato <aes c' ges'>8\staccato |
  % m. 24
  ees8\staccato \tuplet 3/2 { g!16( aes16 c'16 } ges'!8\staccato) <aes c' ges'>8\tenuto aes,8\staccato <aes c' ges'>8\staccato |

  % === Page 19, System 2: mm. 25-28 ===
  % m. 25
  des8\staccato \tuplet 3/2 { g!16( aes16 des'16 } r8 f'8\tenuto) aes,8\staccato <aes des' f'>8\staccato |
  % m. 26
  des8\staccato \tuplet 3/2 { g!16( aes16 des'16 } f'8\staccato) <aes des' f'>8\tenuto aes,8\staccato <aes des' f'>8\staccato |
  % m. 27
  ees8\staccato \tuplet 3/2 { g!16( aes16 c'16 } ges'!8\staccato) <aes c' ges'>8\tenuto aes,8\staccato <aes c' ges'>8\staccato |
  % m. 28
  ees8\staccato \tuplet 3/2 { g!16( aes16 c'16 } ges'!8\staccato) <aes c' ges'>8\tenuto\fermata b,!8\accent \acciaccatura ais8 b!8\staccato |

  % === Page 19, System 3: mm. 29-32 (E major episode) ===
  \key e \major
  % m. 29
  e8\staccato \tuplet 3/2 { ais16( b16 cis'16 } b8\staccato) b8\tenuto b,8 <g! b d'!>8\staccato |
  % m. 30
  eis8\staccato \tuplet 3/2 { ais16( b16 cis'16 } b8\staccato) b8\tenuto b,8\staccato \clef treble <b dis' a'!>8 \clef bass |
  % m. 31
  e8\staccato_\markup { \italic "una corda" } \tuplet 3/2 { ais16( b16 cis'16 } b8\staccato) b8\tenuto b,8 <g! b d'!>8\staccato |
  % m. 32
  eis8\staccato \tuplet 3/2 { ais16( b16 cis'16 } b8\staccato) b8\tenuto b,8 <b dis' a'!>8\tenuto \clef treble |

  % === Page 19, System 4: mm. 33-36 (D-flat major) ===
  \key des \major
  % m. 33
  des'!8_\markup { \italic "tre corde" } \tuplet 3/2 { c'16( des'16 c'16) } b!8( c'8) aes8( f8) \clef bass |
  % m. 34
  des'8 g!8( aes8) ees8( f8) d!8( |
  % m. 35
  ees2.) |
  % m. 36
  aes,8 \tuplet 3/2 { g!16( aes16 bes16 } aes8) aes8 aes,8 aes8 |

  % === Page 19, System 5: mm. 37-40 ===
  % m. 37
  des2 aes,8( d!8 |
  % m. 38
  ees2) aes,8( c8 |
  % m. 39
  des2) aes,8( d!8 |
  % m. 40
  ees2) aes,8( c8) |

  % === Page 20, System 1: mm. 41-44 (C-sharp minor middle section) ===
  \key cis \minor
  % m. 41
  cis'8( \tuplet 3/2 { b16 cis'16 b16 } a8 b8 cis'8 dis'8 |
  % m. 42
  cis'8 \tuplet 3/2 { bis16 cis'16 bis16 } gis2) |
  % m. 43
  cis'8(_\markup { \column { \dynamic pp \italic "una corda" } } \tuplet 3/2 { b!16 cis'16 b16 } a8 b8 cis'8 dis'8 |
  % m. 44
  cis'8 \tuplet 3/2 { bis16 cis'16 bis16 } gis2) |

  % === Page 20, System 2: mm. 45-48 ===
  % m. 45
  <gis cis'>2\marcato_\markup { \italic "tre corde" }( <a, fis>4) |
  % m. 46
  <gis cis'>2\accent( <a, fis>4) |
  % m. 47
  <<
    { \voiceOne dis'8 cis'8 bis4 cis'8 dis'8 }
    \new Voice { \voiceTwo gis2.~ }
  >> \oneVoice |
  % m. 48
  <<
    { \voiceOne e'8 dis'8 cis'8 dis'8 bis8 gis8 }
    \new Voice { \voiceTwo gis2. }
  >> \oneVoice |

  % === Page 20, System 3: mm. 49-52 ===
  % m. 49
  cis'8( \tuplet 3/2 { b16 cis'16 b16 } a8 b8 cis'8 dis'8 |
  % m. 50
  cis'8 \tuplet 3/2 { bis16 cis'16 bis16 } gis2) |
  % m. 51
  cis'8(_\markup { \italic "una corda" } \tuplet 3/2 { b!16 cis'16 b16 } a8 b8 cis'8 dis'8 |
  % m. 52
  cis'8 \tuplet 3/2 { bis16 cis'16 bis16 } gis2) |

  % === Page 20, System 4: mm. 53-56 ===
  % m. 53
  <gis cis'>2( <a, fis>4) |
  % m. 54
  <gis cis'>2\marcato( <a, fis>4) |
  % m. 55
  b8\tenuto_\markup { \italic "tre corde" }( \tuplet 3/2 { a16 b16 a16 } gis4\accent) b!8( a8) |
  % m. 56
  <gis, gis>4\arpeggio\marcato
  <<
    { \voiceOne fis8( gis8) fis4 }
    \new Voice { \voiceTwo e2 }
  >> \oneVoice |

  % === Page 20, System 5: mm. 57-60 ===
  % m. 57
  gis4.( fis16 gis16 a16 b16 a16 fis16 |
  % m. 58
  gis8 \tuplet 3/2 { a16 b16 a16 } gis8) \clef treble \tuplet 3/2 { gis'16( a'16 gis'16 } fis'8) r8 \clef bass |
  % m. 59
  gis,8\staccato \tuplet 3/2 { cis'16( dis'16 cis'16 }
  <<
    { \voiceOne gis8) cis'8 fis'8 e'8 }
    \new Voice { \voiceTwo gis2~ }
  >> \oneVoice |
  % m. 60
  <<
    { \voiceOne e'8 dis'16 cis'16 ais8 b8 gis4 }
    \new Voice { \voiceTwo gis2. }
  >> \oneVoice |

  % === Page 21, System 1: mm. 61-63 ===
  % m. 61
  gis4.\tenuto_\p( fis16 gis16 a16 b16 a16 fis16 |
  % m. 62
  gis8 \tuplet 3/2 { a16 b16 a16 } gis8) \clef treble \tuplet 3/2 { gis'16( a'16 gis'16 } fis'8) <b fis'>8\fermata |
  % m. 63
  <<
    { \voiceOne gis'4 a'4 fis'8 a'8 }
    \new Voice { \voiceTwo e'2._\markup { \italic "una corda" } }
  >> \oneVoice |

  % === Page 21, System 2: mm. 64-66 ===
  % m. 64
  <<
    { \voiceOne a'4( gis'8) a'8 gis'4 }
    \new Voice { \voiceTwo e'2. }
  >> \oneVoice \clef bass |
  % m. 65
  a8\tenuto_\markup { \column { \italic "marcato" \italic "tre corde" } } \tuplet 3/2 { a16( b16 a16 } gis8) dis16( a16 a8) \tuplet 3/2 { a16( b16 a16 } |
  % m. 66
  gis8) \clef treble dis'16( e'16 fis'16 gis'16 fis'16 dis'16 \clef bass bis16 e'16 dis'16 a16) |

  % === Page 21, System 3: mm. 67-69 ===
  % m. 67
  gis8\marcato \tuplet 3/2 { a16( b16 a16 } gis8) dis16( a16 a8) \tuplet 3/2 { a16( b16 a16 } |
  % m. 68
  gis8) \clef treble dis'16( e'16 fis'16 gis'16 fis'16 dis'16 \clef bass bis16 e'16 dis'16 a16) |
  % m. 69
  gis8 fis16( gis16 a16 b16 a16 gis16 fis16 a16 gis16 e16) |

  % === Page 21, System 4: mm. 70-72 ===
  % m. 70
  dis16( e16 fis16 gis16 fis16\marcato dis16 e16\marcato cis16 dis16\marcato b,16 cis16\marcato a,16) |
  % m. 71
  gis,8_\mf <dis a>8\marcato( <gis bis>8) <dis a>8\marcato( <gis bis>8) <dis a>8\marcato( |
  % m. 72
  <gis bis>8) gis4\marcato\> gis4\marcato gis8\! |

  % === Page 21, System 5: mm. 73-76 ===
  \key des \major
  % m. 73
  des2 aes,8( d!8 |
  % m. 74
  ees2) aes,8( c8 |
  % m. 75
  des2)_\markup { \italic "una corda" } aes,8( d!8 |
  % m. 76
  ees2) aes,8( c8 |

  % === Page 22, System 1: mm. 77-80 (Recapitulation A') ===
  % m. 77
  des8\staccato)_\markup { \italic "tre corde" } \tuplet 3/2 { g!16( aes16 des'16 } r8 f'8\tenuto) aes,8\staccato <aes des' f'>8\staccato |
  % m. 78
  des8\staccato \tuplet 3/2 { g!16( aes16 des'16 } f'8\staccato) <aes des' f'>8\tenuto aes,8\staccato <aes des' f'>8\staccato |
  % m. 79
  ees8\staccato \tuplet 3/2 { g!16( aes16 c'16 } ges'!8\staccato) <aes c' ges'>8\tenuto aes,8\staccato <aes c' ges'>8\staccato |
  % m. 80
  ees8\staccato \tuplet 3/2 { g!16( aes16 c'16 } ges'!8\staccato) <aes c' ges'>8\tenuto aes,8\staccato <aes c' ges'>8\staccato |

  % === Page 22, System 2: mm. 81-84 ===
  % m. 81
  des8\staccato \tuplet 3/2 { g!16( aes16 des'16 } r8 f'8\tenuto) aes,8\staccato <aes des' f'>8\staccato |
  % m. 82
  des8\staccato \tuplet 3/2 { g!16( aes16 des'16 } f'8\staccato) <aes des' f'>8\tenuto aes,8\staccato <aes des' f'>8\staccato |
  % m. 83
  ees8\staccato \tuplet 3/2 { g!16( aes16 c'16 } ges'!8\staccato) <aes c' ges'>8\tenuto aes,8\staccato <aes c' ges'>8\staccato |
  % m. 84
  ees8\staccato \tuplet 3/2 { g!16( aes16 c'16 } ges'!8\staccato) <aes c' ges'>8\tenuto aes,8\staccato <aes c' e'!>8\staccato\tenuto |

  % === Page 22, System 3: mm. 85-88 ===
  % m. 85
  f8\staccato \tuplet 3/2 { a!16( des'16 f'16 } a'!8\staccato) <des' f'>8\tenuto f8\staccato <a! ees'>8\staccato |
  % m. 86
  ges8\staccato \tuplet 3/2 { c'16( des'16 ges'16) } r8 d'!8 b,!8\staccato <bes f'>8 |
  % m. 87
  c8\staccato \tuplet 3/2 { g!16( aes16 ees'16) } \clef treble
  <<
    { \voiceOne r4 ees'8( des'8) }
    \new Voice { \voiceTwo r8 aes4.\accent }
  >> \oneVoice \clef bass |
  % m. 88
  des8\staccato \tuplet 3/2 { a!16( bes16 ces'16 } bes8^\< d'!8 f'8 ees'8)\! |

  % === Page 22, System 4: mm. 89-92 ===
  % m. 89
  ees,8 \tuplet 3/2 { d!16( ees16 f16 } ees8\staccato) ees4 ees8 |
  % m. 90
  <<
    { \voiceOne c'8( des'8 ees'8 des'8 g'!8 des'8) }
    \new Voice { \voiceTwo ees2. }
  >> \oneVoice |
  % m. 91
  f8\staccato \tuplet 3/2 { e'!16( f'16 ges'16 } f'8\staccato) f'4\tenuto f'8\staccato \clef treble |
  % m. 92
  <<
    { \voiceOne c'8( des'8 ees'8 aes'8 ges'8 f'8) }
    \new Voice { \voiceTwo c'2._\markup { \italic "rit. molto" } }
  >> \oneVoice \clef bass |

  % === Page 22, System 5: mm. 93-96 ===
  % m. 93
  des8\staccato \tuplet 3/2 { g!16( aes16 des'16 } r8 f'8\tenuto) aes,8\staccato <aes des' f'>8\staccato |
  % m. 94
  des8\staccato \tuplet 3/2 { g!16( aes16 des'16 } f'8\staccato) <aes des' f'>8\tenuto aes,8\staccato <aes des' f'>8\staccato |
  % m. 95
  ees8\staccato \tuplet 3/2 { g!16( aes16 c'16 } ges'!8\staccato) <aes c' ges'>8\tenuto aes,8\staccato <aes c' ges'>8\staccato |
  % m. 96
  ees8\staccato \tuplet 3/2 { g!16( aes16 c'16 } ges'!8\staccato) <aes c' ges'>8\tenuto aes,8\staccato <aes c' ges'>8\staccato |

  % === Page 23, System 1: mm. 97-100 ===
  % m. 97
  des8\staccato \tuplet 3/2 { g!16( aes16 des'16 } r8 f'8\tenuto) aes,8\staccato <aes des' f'>8\staccato |
  % m. 98
  des8\staccato \tuplet 3/2 { g!16( aes16 des'16 } f'8\staccato) <aes des' f'>8\tenuto aes,8\staccato <aes des' f'>8\staccato |
  % m. 99
  ees8\staccato \tuplet 3/2 { g!16( aes16 c'16 } ges'!8\staccato) <aes c' ges'>8\tenuto aes,8\staccato <aes c' ges'>8\staccato |
  % m. 100
  ees8\staccato \tuplet 3/2 { g!16( aes16 c'16 } ges'!8\staccato) <aes c' ges'>8\tenuto\fermata b,!8\accent \acciaccatura ais8 b!8 |

  % === Page 23, System 2: mm. 101-104 (E major episode) ===
  \key e \major
  % m. 101
  e8\staccato \tuplet 3/2 { ais16( b16 cis'16 } b8\staccato) b8\tenuto b,8 <g! b d'!>8\staccato |
  % m. 102
  eis8\staccato \tuplet 3/2 { ais16( b16 cis'16 } b8\staccato) b8\tenuto b,8 \clef treble <b dis' a'!>8 \clef bass |
  % m. 103
  e8\staccato \tuplet 3/2 { ais16( b16 cis'16 } b8\staccato) b8\tenuto b,8\staccato <g! b d'!>8\staccato |
  % m. 104
  eis8\staccato \tuplet 3/2 { ais16( b16 cis'16 } b8\staccato) b8\tenuto b,8\staccato <b dis' a'!>8\staccato\tenuto \clef treble |

  % === Page 23, System 3: mm. 105-108 (D-flat major) ===
  \key des \major
  % m. 105
  des'!8\tenuto \tuplet 3/2 { c'16( des'16 c'16) } b!8( c'8) aes8( f8) \clef bass |
  % m. 106
  des'8 g!8( aes8) ees8( f8) d!8( |
  % m. 107
  ees2.) |
  % m. 108
  aes,8 \tuplet 3/2 { g!16( aes16 bes16 } aes8\staccato) aes8\tenuto aes,8 aes8\staccato |

  % === Page 23, System 4: mm. 109-112 (Intro return) ===
  % m. 109
  des2 aes,8( d!8 |
  % m. 110
  ees2) aes,8( c8 |
  % m. 111
  des2) aes,8( d!8 |
  % m. 112
  ees2) aes,8( c8) |

  % === Page 23, System 5: mm. 113-116 (Coda) ===
  % m. 113
  des8\staccato aes16\staccato( \rhS <des' f'>16\staccato \lhS \clef treble
  des'16\staccato \rhS <f' aes'>16\staccato \lhS f'16\staccato \rhS <aes' des''>16\staccato \lhS
  aes'16\staccato \rhS <des'' f''>16\staccato \lhS des''16\staccato \rhS <f'' aes''>16\staccato \lhS |
  % m. 114
  f''16\staccato \rhS <aes'' des'''>16\staccato \lhS aes'16\staccato \rhS <des'' f''>16\staccato \lhS
  des''16\staccato_\markup { \italic "perdendosi" } \rhS <f'' aes''>16\staccato^\markup { \italic "rit." } \lhS f''16\staccato \rhS <aes'' des'''>16\staccato \lhS
  aes''16\staccato \rhS <des''' f'''>16\staccato \lhS des'''16\staccato \rhS <f''' aes'''>16\staccato) \lhS |
  % m. 115
  <des'' aes''>2.\arpeggio \clef bass |
  % m. 116
  <des, aes, des>2.\fermata |
}

music = \new PianoStaff <<
  \new Staff = "right" << \global \right >>
  \new Staff = "left" << \global \left >>
>>

\score {
  \music
  \layout {
    \context {
      \Staff
      \consists "Span_arpeggio_engraver"
    }
  }
}

\score {
  \unfoldRepeats \music
  \midi {
    \tempo 4 = 92
  }
}
