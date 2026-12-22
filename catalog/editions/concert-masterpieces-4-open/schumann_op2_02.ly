\version "2.26.0"

\header {
  title = "Papillons, Op. 2: No. 2"
  subtitle = "Prestissimo"
  composer = "Robert Schumann (1810-1856)"
  source = "Augener's Edition 6220 (London, 1900), rev. O. Thümer"
  license = "Public Domain"
  tagline = ##f
}

\paper {
  #(set-paper-size "a4")
  ragged-last-bottom = ##f
}

% Note: In Augener's Edition 6220, mm. 9-10 carry an ossia attributed to the composer:
%   m. 9:  aes''16 r16 f''16( c''16) r16 c''16(
%   m. 10: f''16) r16 ees''16( bes'8.)

rightHand = {
  \clef treble
  \key ees \major
  \time 2/4
  \tempo "Prestissimo." 4 = 116

  % Pickup (anacrusis 16th)
  \partial 16
  \change Staff = "left" \voiceOne bes,16\ff( |

  % m. 1
  ees16 g16 bes16 ees'16 \change Staff = "right" \oneVoice g'16 bes'16 ees''16 g''16 |
  % m. 2
  bes''16 ees'''16 g'''16 bes'''16 <c''' c''''>16 s16 <g'' g'''>16 s16 |
  % m. 3
  <c'' c'''>16 s16 <g' g''>16 s16 <ees' ees''>16 s16 <g g'>16 s16) |
  % m. 4
  s16 s16 c'16( aes'16 c''16 aes''16) r16\mf ees''16( |

  \key aes \major
  % m. 5
  aes''8) r16 des''16( c''8) r16 c''16( |
  % m. 6
  f''8) r16 bes'16( f''8.^\markup { \italic "ten." }) aes'16\( |
  % m. 7
  g'8. bes'16 ees''8. des''16 |
  % m. 8
  b'!8. c''16 aes'8.\) ees''16( |
  % m. 9
  aes''8)\pp r16 des''16( c''8) r16 c''16( |
  % m. 10
  f''8) r16 bes'16( f''8.) aes'16\( |
  % m. 11
  g'8. bes'16 ees''8. des''16 |
  % m. 12
  \partial 16*7
  b'!8. c''16 aes'8\) r16\fermata |
  \bar "|."
}

leftHand = {
  \clef bass
  \key ees \major
  \time 2/4

  % Pickup (anacrusis 16th)
  \partial 16
  \voiceTwo bes,,16( |

  % m. 1
  ees,16 g,16 bes,16 ees16 \oneVoice g16 bes16 ees'16 g'16 \clef treble |
  % m. 2
  bes'16 ees''16 g''16 bes''16 s16 <bes' bes''>16 s16 <ees' ees''>16 |
  % m. 3
  s16 <bes bes'>16 s16 \clef bass <ees ees'>16 s16 <bes, bes>16 s16 <ees, ees>16) |
  % m. 4
  <<
    { c16 aes16 s8 s4 }
    \\
    { r8 <aes,, aes,>8-> r4 }
  >> |

  \key aes \major
  % m. 5
  r16\mf aes16( aes'16) r16 r16 g16( g'16) r16 |
  % m. 6
  r16 f16( f'16) r16 r16 e!16( e'!16) r16 |
  % m. 7
  r16 des16( des'16) r16 r16 bes,16( bes16) r16 |
  % m. 8
  r16 c16( c'16) r16 r16 des16( des'16) r16 |
  % m. 9
  r16 aes16( aes'16) r16 r16 g16( g'16) r16 |
  % m. 10
  r16 f16( f'16) r16 r16 e!16( e'!16) r16 |
  % m. 11
  r16 des16( des'16) r16 r16 aes,16( aes16) r16 |
  % m. 12
  \partial 16*7
  r16 c16( c'16) r16 r8 r16\fermata |
  \bar "|."
}

\score {
  \new PianoStaff \with {
    instrumentName = "Piano"
  } <<
    \new Staff = "right" \rightHand
    \new Staff = "left" \leftHand
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" \rightHand
      \new Staff = "left" \leftHand
    >>
  }
  \midi {
    \tempo 4 = 116
  }
}
