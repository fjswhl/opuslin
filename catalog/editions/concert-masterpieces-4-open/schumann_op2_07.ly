\version "2.26.0"

\header {
  title = "Papillons, No. 7"
  subtitle = "Semplice — Op. 2, No. 7"
  composer = "Robert Schumann (1810-1856)"
  source = "Augener's Edition, London (1900), rev. O. Thümer, pl. 6220, p. 7"
  tagline = ##f
}

global = {
  \key f \minor
  \time 3/8
  \tempo "Semplice." 4. = 58
}

rightUpper = {
  \global
  \clef treble
  \oneVoice

  % mm. 1-8 (Part A)
  % m. 1
  f'16( g' aes' bes' c'' des'' |
  % m. 2
  c''8 f'' aes'' |
  % m. 3
  g''16 c'' c''' bes'' aes'' g'' |
  % m. 4
  aes''8 g'' f'') |
  % m. 5
  f''16( g'' aes'' bes'' c''' des''' |
  % m. 6
  c'''8 f''' aes''' |
  % m. 7
  g'''16 c''' c'''' bes''' aes''' g''' |
  % m. 8
  f'''4.) |

  % mm. 9-24 (Part B; Augener prints closing repeat barline at m. 24 without opening dots at m. 9)
  \repeat volta 2 {
    \voiceOne
    % m. 9
    c''8.->( f''16 ees''8 |
    % m. 10
    des''8.-> f''16 ees''8 |
    % m. 11
    ees''8.-> bes''16 aes''8 |
    % m. 12
    f''8.-> g''16 f''8 |
    % m. 13
    ees''8.-> f''16 ees''8 |
    % m. 14
    des''8.-> ees''16 des''8 |
    % m. 15
    c''8.-> des''16 c''8 |
    % m. 16
    bes'8.-> c''16 bes'8) |
    % m. 17
    c''8.->( f''16 ees''8 |
    % m. 18
    d''!8.-> aes''?16 aes''8 |
    % m. 19
    <c'' ees''>8.-> f''16 ees''8 |
    % m. 20
    <bes' des''>8.-> ees''16 des''8 |
    % m. 21
    <aes' c''>8.-> f''16 ees''8 |
    % m. 22
    <ees' bes'>8.-> f''16 ees''16 g'16 |
    % m. 23
    <ees' aes'>8.-> des''16 c''8~ |
    % m. 24
    <aes' c''>4.)\fermata |
  }
}

rightLower = {
  \global
  \clef treble

  % mm. 1-8 (single voice in rightUpper)
  s4. | s4. | s4. | s4. |
  s4. | s4. | s4. | s4. |

  % mm. 9-24
  \repeat volta 2 {
    \voiceTwo
    % m. 9
    r16 c'16 f'16 r8 ees'16 |
    % m. 10
    r16 des'16 f'16 r8 ees'16 |
    % m. 11
    r16 ees'16 bes'16 r8 aes'16 |
    % m. 12
    r16 f'16 bes'16 r8 f'16 |
    % m. 13
    r16 ees'16 aes'16 r8 ees'16 |
    % m. 14
    r16 des'16 f'16 r8 des'16 |
    % m. 15
    r16 c'16 ees'16 r8 c'16 |
    % m. 16
    r16 des'16 ees'16 r8 des'16 |
    % m. 17
    r16 c'16 f'16 r8 ees'16 |
    % m. 18
    r16 f'16 b'!16 r8 aes'16 |
    % m. 19
    r16 ees'16 aes'16 r8 ees'16 |
    % m. 20
    r16 f'16 bes'16 r8 f'16 |
    % m. 21
    r16 ees'16 aes'16 r8 ees'16 |
    % m. 22
    r16 des'16 ees'16 r8 s16 |
    % m. 23
    r16 c'16 ees'16 r16 s8 |
    % m. 24
    s4. |
  }
}

left = {
  \global
  \clef bass
  \mergeDifferentlyHeadedOn
  \mergeDifferentlyDottedOn

  % mm. 1-8
  % m. 1
  <f aes c'>8\arpeggio r8 r8 |
  % m. 2
  <f~ c'~ aes'>4.\arpeggio-> |
  % m. 3
  <f bes c' e'!>8 r8 r8 |
  % m. 4
  <f~ aes des'~ f'~>4.\arpeggio-> |
  % m. 5
  <f aes des' f'>8 r8 r8 |
  % m. 6
  <f~ c'~ aes'>4.\arpeggio-> |
  % m. 7
  <f bes c' e'!>8 r8 r8 |
  % m. 8
  <f b! d'! aes'>4.\arpeggio-> |

  % mm. 9-24
  \repeat volta 2 {
    % m. 9
    << { \voiceOne aes,8. s8. } \new Voice { \voiceTwo aes,16 ees aes c' aes ees } >> |
    % m. 10
    << { \voiceOne bes,8. s8. } \new Voice { \voiceTwo bes,16 ees g des' g ees } >> |
    % m. 11
    << { \voiceOne c8. s8. } \new Voice { \voiceTwo c16 ees aes ees' aes ees } >> |
    % m. 12
    << { \voiceOne des8. s8. } \new Voice { \voiceTwo des16 aes bes f' bes aes } >> |
    % m. 13
    << { \voiceOne ees8. s8. } \new Voice { \voiceTwo ees16 aes c' ees' c' aes } >> |
    % m. 14
    << { \voiceOne ees,8. s8. } \new Voice { \voiceTwo ees,16 bes, ees g ees bes, } >> |
    % m. 15
    << { \voiceOne aes,8. s8. } \new Voice { \voiceTwo aes,16 ees aes c' aes ees } >> |
    % m. 16
    << { \voiceOne ees,8. s8. } \new Voice { \voiceTwo ees,16 bes, ees g ees bes, } >> |
    % m. 17
    << { \voiceOne aes,8. s8. } \new Voice { \voiceTwo aes,16 ees aes c' aes ees } >> |
    % m. 18
    << { \voiceOne b,!8. s8. } \new Voice { \voiceTwo b,!16 f aes d'! aes f } >> |
    % m. 19
    << { \voiceOne c8. s8. } \new Voice { \voiceTwo c16 ees aes ees' aes ees } >> |
    % m. 20
    << { \voiceOne des8. s8. } \new Voice { \voiceTwo des16 aes bes f' bes aes } >> |
    % m. 21
    << { \voiceOne ees8. s8. } \new Voice { \voiceTwo ees16 aes c' ees' c' aes } >> |
    % m. 22
    << { \voiceOne ees,8. s8. } \new Voice { \voiceTwo ees,16 bes, ees g ees bes, } >> |
    % m. 23
    \oneVoice
    <<
      { \voiceOne aes,4 s8 }
      \new Voice { \voiceTwo aes,16 ees aes c' \change Staff = "right" ees'^\markup { \italic "l.h." } aes' }
    >> |
    \change Staff = "left"
    % m. 24
    s4._\fermata |
  }
}

dynamics = {
  % m. 1
  s4.\pp |
  % mm. 2-8
  s4. | s4. | s4. | s4. | s4. | s4. | s4. |
  \repeat volta 2 {
    % m. 9
    s4.\f |
    % mm. 10-24
    s4. | s4. | s4. | s4. | s4. | s4. | s4. |
    s4. | s4. | s4. | s4. | s4. | s4. | s4. | s4. |
  }
}

pedal = {
  % mm. 1-7
  s4. | s4. | s4. | s4. | s4. | s4. | s4. |
  % m. 8
  s4\sustainOn s8\sustainOff |
  \repeat volta 2 {
    % m. 9
    s4\sustainOn s8\sustainOff |
    % m. 10
    s4\sustainOn s8\sustainOff |
    % m. 11
    s4\sustainOn-\markup { \italic "simile" } s8\sustainOff |
    % mm. 12-17
    s4. | s4. | s4. | s4. | s4. | s4. |
    % m. 18
    s4\sustainOn s8\sustainOff |
    % mm. 19-24
    s4. | s4. | s4. | s4. | s4. | s4. |
  }
}

\score {
  \new PianoStaff <<
    \new Staff = "right" <<
      \new Voice = "rightUpper" \rightUpper
      \new Voice = "rightLower" \rightLower
    >>
    \new Dynamics \dynamics
    \new Staff = "left" \left
    \new Dynamics \pedal
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" <<
        \new Voice = "rightUpper" \rightUpper
        \new Voice = "rightLower" \rightLower
      >>
      \new Staff = "left" \left
      \new Dynamics \pedal
    >>
  }
  \midi {
    \tempo 4. = 58
  }
}
