\version "2.26.0"

\header {
  title = "Papillons, No. 9"
  subtitle = "Prestissimo — Op. 2, No. 9"
  composer = "Robert Schumann (1810-1856)"
  source = "Augener's Edition, London (1900), rev. O. Thümer, pl. 6220, p. 9"
  tagline = ##f
}

global = {
  \key bes \minor
  \time 3/8
  \tempo "Prestissimo." 4. = 112
}

rightUpper = {
  \global
  \clef treble

  % Pickup (anacrusis)
  \partial 8
  \oneVoice
  f''16( bes''16 |

  % Part A (mm. 1-7 + 1st/2nd endings)
  \repeat volta 2 {
    % m. 1
    des'''16 c''' bes'' f'' bes'' des''' |
    % m. 2
    <f'' f'''>8.) f'''16( f'' f''' |
    % m. 3
    \voiceOne
    r8 r16 des'''16 f'' des''' |
    % m. 4
    r8 r16 c'''16 ees'' c''' |
    % m. 5
    r8 r16 bes''16 des'' bes'' |
    % m. 6
    r8 r16 aes''16 c'' aes'' |
    % m. 7
    r8 r16 aes''16 c'' aes'' |
  }
  \alternative {
    {
      % m. 8 (1st ending)
      \partial 4
      \oneVoice
      <a'! a''!>8) r8 |
    }
    {
      % m. 8b (2nd ending)
      \oneVoice
      <a'! a''!>8 r8 r8 |
    }
  }

  % Part B (mm. 9-24)
  \repeat volta 2 {
    % m. 9
    r4. |
    \clef bass
    \voiceOne
    % m. 10
    bes8-. c'-. des'-. |
    % m. 11
    ees'8-.-- f'-.-- g'!-.-- |
    % m. 12
    aes'8-- aes'-- aes'-- |
    \clef treble
    % m. 13
    des'8 ees' f' |
    % m. 14
    ges'8 ges' ges' |
    % m. 15
    bes'8 aes' aes' |
    % m. 16
    aes'8 aes' aes' |
    % m. 17
    r8 aes'8 aes'8 |
    % m. 18
    aes'8 bes' c'' |
    % m. 19
    des''8 des'' d''! |
    % m. 20
    ees''8 ees'' ees'' |
    % m. 21
    f''8 ees'' aes'' |
    % m. 22
    r8 aes''4 |
    % m. 23
    \oneVoice
    r8 <aes' bes'>8-. <g'! bes'>8-. |
    % m. 24
    aes'8-. r8 r8 |
  }

  % Part C (mm. 25-40)
  \repeat volta 2 {
    \voiceOne
    % m. 25
    r8 aes'8 aes'8 |
    % m. 26
    aes'8 bes' c'' |
    % m. 27
    des''8 des'' d''! |
    % m. 28
    \oneVoice
    << { \voiceOne f''4(-> bes'8) } \new Voice { \voiceTwo bes'4 r8 } >> |
    \voiceOne
    % m. 29
    r8 aes'8 aes'8 |
    % m. 30
    aes'8 bes' c'' |
    % m. 31
    des''8 des'' d''! |
    % m. 32
    \oneVoice
    << { \voiceOne f''4(-> bes'8) } \new Voice { \voiceTwo bes'4 r8 } >> |
    \voiceOne
    % m. 33
    r8 aes''8( ees''8) |
    % m. 34
    des''8 ees'' f'' |
    % m. 35
    ges''8 ges'' g''! |
    % m. 36
    aes''8 aes'' aes'' |
    % m. 37
    f''8( e''!8 c'''8) |
    % m. 38
    \oneVoice
    r8 <bes' e''!>8-. <bes' e''>8-. |
    % m. 39
    r8 <bes' f''>8-. <a'! f''>8-. |
    % m. 40
    <bes' f''>8-. r8 r8 |
  }
}

rightLower = {
  \global
  \clef treble

  % Pickup
  \partial 8
  s8 |

  % Part A
  \repeat volta 2 {
    % m. 1-2
    s4. | s4. |
    \voiceTwo
    % m. 3
    bes''4.-> |
    % m. 4
    aes''4.-> |
    % m. 5
    ges''4.-> |
    % m. 6
    f''4.-> |
    % m. 7
    f''4.-> |
  }
  \alternative {
    {
      % m. 8 (1st ending)
      \partial 4
      s4 |
    }
    {
      % m. 8b (2nd ending)
      s4. |
    }
  }

  % Part B
  \repeat volta 2 {
    % m. 9
    s4. |
    \clef bass
    \voiceTwo
    % m. 10
    aes8 aes aes |
    % m. 11
    aes8 aes aes |
    % m. 12
    aes8 bes c' |
    \clef treble
    % m. 13
    aes8 aes aes |
    % m. 14
    aes8 bes c' |
    % m. 15
    f'8 ges' ges' |
    % m. 16
    ges'8 ges' f' |
    % m. 17
    s8 ges'8 ges'8 |
    % m. 18
    ges'8 ges' ges' |
    % m. 19
    ges'8 ges' ges' |
    % m. 20
    ges'8 aes' bes' |
    % m. 21
    c''8 c'' ees'' |
    % m. 22
    s8 ees''16( d''!16) s8 |
    % m. 23-24
    s4. | s4. |
  }

  % Part C
  \repeat volta 2 {
    \voiceTwo
    % m. 25
    s8 ges'8 ges'8 |
    % m. 26
    ges'8 ges' ges' |
    % m. 27
    ges'8 ges' ges' |
    % m. 28
    s4. |
    % m. 29
    s8 ges'8 ges'8 |
    % m. 30
    ges'8 ges' ges' |
    % m. 31
    ges'8 ges' ges' |
    % m. 32
    s4. |
    % m. 33
    r8 r8 bes'8 |
    % m. 34
    aes'8 aes' aes' |
    % m. 35
    bes'8 bes' bes' |
    % m. 36
    c''8 des'' ees'' |
    % m. 37
    bes'4. |
    % m. 38-40
    s4. | s4. | s4. |
  }
}

left = {
  \global
  \clef bass

  % Pickup
  \partial 8
  r8 \clef treble |

  % Part A
  \repeat volta 2 {
    % m. 1
    << { \voiceOne r8 <f' des''>4 } \new Voice { \voiceTwo bes4. } >> |
    % m. 2
    << { \voiceOne r8 <ges' des''>4 } \new Voice { \voiceTwo bes4. } >> |
    % m. 3
    << { \voiceOne r8 <f' a'!>4 } \new Voice { \voiceTwo bes4. } >> |
    % m. 4
    << { \voiceOne r8 <ees' ges'>4 } \new Voice { \voiceTwo bes4. } >> |
    % m. 5
    << { \voiceOne r8 <des' f'>4 } \new Voice { \voiceTwo bes4. } >> |
    % m. 6
    << { \voiceOne r8 <c' ees'>4 } \new Voice { \voiceTwo bes4. } >> |
    % m. 7
    << { \voiceOne r8 <des' f'>4 } \new Voice { \voiceTwo bes4. } >> |
  }
  \alternative {
    {
      % m. 8 (1st ending)
      \partial 4
      << { \voiceOne r8 <c' f'>8 } \new Voice { \voiceTwo f4 } >> |
    }
    {
      % m. 8b (2nd ending)
      << { \voiceOne r8 <c' f'>8 r8 } \new Voice { \voiceTwo f4 r8 } >> |
    }
  }

  % Part B
  \repeat volta 2 {
    \clef bass
    % m. 9
    << { \voiceOne ges,8-. aes,-. bes,-. } \new Voice { \voiceTwo ees,4.~ } >> |
    % m. 10
    << { \voiceOne c8-. c-. c-. } \new Voice { \voiceTwo ees,8 ees, ees, } >> |
    % m. 11
    << { \voiceOne c8 c c } \new Voice { \voiceTwo ees,8 ees, ees, } >> |
    % m. 12
    << { \voiceOne c8 c c } \new Voice { \voiceTwo ees,8 fes, ges, } >> |
    % m. 13
    << { \voiceOne des8 ees f } \new Voice { \voiceTwo aes,8 aes, aes, } >> |
    % m. 14
    << { \voiceOne ges8 ges ges } \new Voice { \voiceTwo aes,8 bes, c } >> |
    % m. 15
    << { \voiceOne r8 ges8 ges8 } \new Voice { \voiceTwo bes,8 des ees } >> |
    % m. 16
    << { \voiceOne ges8 ges ges } \new Voice { \voiceTwo ees8 des bes, } >> |
    % m. 17
    << { \voiceOne ees8 f ges } \new Voice { \voiceTwo bes,4.~ } >> |
    % m. 18
    << { \voiceOne aes8 aes aes } \new Voice { \voiceTwo bes,8 bes, bes, } >> |
    % m. 19
    << { \voiceOne aes8 aes aes } \new Voice { \voiceTwo bes,8 bes, bes, } >> |
    % m. 20
    << { \voiceOne aes8 aes aes } \new Voice { \voiceTwo c8 des ees } >> |
    % m. 21
    << { \voiceOne bes8 bes c' } \new Voice { \voiceTwo ees8 e! f } >> |
    % m. 22
    << { \voiceOne r8 ees'16( d'!16) s8 } \new Voice { \voiceTwo f4 r8 } >> |
    % m. 23
    \oneVoice
    r8 <f d'!>8-. <ees des'>8-. |
    % m. 24
    <aes c'>8-. r8 r8 |
  }

  % Part C
  \repeat volta 2 {
    % m. 25
    << { \voiceOne ees8 f g! } \new Voice { \voiceTwo bes,4.~ } >> |
    % m. 26
    << { \voiceOne aes8 aes aes } \new Voice { \voiceTwo bes,8 bes, bes, } >> |
    % m. 27
    << { \voiceOne aes8 aes aes } \new Voice { \voiceTwo bes,8 bes, bes, } >> |
    % m. 28
    \oneVoice
    r8 <g bes>8( <ees g,>8) |
    % m. 29
    << { \voiceOne ees8 f g! } \new Voice { \voiceTwo bes,4.~ } >> |
    % m. 30
    << { \voiceOne aes8 aes aes } \new Voice { \voiceTwo bes,8 bes, bes, } >> |
    % m. 31
    << { \voiceOne aes8 aes aes } \new Voice { \voiceTwo bes,8 bes, bes, } >> |
    % m. 32
    \oneVoice
    r8 <g bes>8( <ees g,>8) |
    % m. 33
    << { \voiceOne ees8 f ges } \new Voice { \voiceTwo bes,4.~ } >> |
    % m. 34
    << { \voiceOne aes8 aes aes } \new Voice { \voiceTwo bes,8 bes, bes, } >> |
    % m. 35
    << { \voiceOne aes8 aes aes } \new Voice { \voiceTwo bes,8 bes, bes, } >> |
    % m. 36
    << { \voiceOne aes8 aes aes } \new Voice { \voiceTwo c8 des ees } >> |
    % m. 37
    << { \voiceOne c'4 s8 } \new Voice { \voiceTwo f4 r8 } >> |
    % m. 38
    \oneVoice
    r8 <ees c'>8-. <ees c'>8-. |
    % m. 39
    r8 <f des'>8-. <ees c'>8-. |
    % m. 40
    <bes des'>8-. r8 r8 |
  }
}

dynamics = {
  \partial 8
  s8\mf |
  \repeat volta 2 {
    % m. 1
    s4. |
    % m. 2
    s4.\sf |
    % mm. 3-7
    s4. | s4. | s4. | s4. | s4. |
  }
  \alternative {
    { \partial 4 s4 | }
    { s4. | }
  }
  \repeat volta 2 {
    % m. 9
    s4.\pp |
    % mm. 10-22
    s4. | s4. | s4. | s4. | s4. | s4. | s4. |
    s4. | s4. | s4. | s4. | s4. | s4. |
    % m. 23
    s4.\pp |
    % m. 24
    s4. |
  }
  \repeat volta 2 {
    % mm. 25-36
    s4. | s4. | s4. | s4. | s4. | s4. |
    s4. | s4. | s4. | s4. | s4. | s4. |
    % m. 37
    s4.\> |
    % m. 38
    s4 s8\! |
    % m. 39
    s4.\pp |
    % m. 40
    s4. |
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
    >>
  }
  \midi {
    \tempo 4. = 112
  }
}
