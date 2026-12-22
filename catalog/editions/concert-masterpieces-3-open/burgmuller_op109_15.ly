\version "2.26.0"

\header {
  title = "18 Études de genre, Op. 109 — No. 15. Les sylphes"
  composer = "Friedrich Burgmüller (1806-1874)"
  tagline = ##f
}

right = {
  \clef treble
  \key g \minor
  \time 3/8
  \tempo "Vivo" 4. = 92
  \set Staff.connectArpeggios = ##t

  % Page 28 (p32), System 1 (m. 1-6)
  \tuplet 3/2 { e''!16\pp([_\markup { \italic "leggierissimo" } bes''16 cis'''16] } d''8-.) r8 | % m.1
  \tuplet 3/2 { d''16([ bes''16 d'''16] } d''8-.) r8 | % m.2
  \tuplet 3/2 { d''16([_\markup { \italic "cresc." } bes''16 c'''!16] } d''8-.) r8 | % m.3
  \tuplet 3/2 { c''!16([ a''16 c'''16] } c''8-.) r8 | % m.4
  \tuplet 3/2 { c''16([ a''16 bes''16] } c''8-.) r8 | % m.5
  <g'' c''' ees''' g'''>8-.\arpeggio\sf r8\fermata r8 | % m.6

  % Page 28 (p32), System 2 (m. 7-13)
  \tuplet 3/2 { d'16(\p[ fis'16 d''16] } d'8-.) r8 | % m.7
  <g bes d' g'>8-. r8 r8 | % m.8
  \repeat segno 2 {
    \ottava #1 \tuplet 3/2 { d'''16\pp([_\markup { \italic "legg." } bes'''16 d''''16] } d'''8-.) \ottava #0 \tuplet 3/2 { d''16([ bes''16 d'''16] } | % m.9
    d''8-.) r8 c''8-- | % m.10
    \grace { c''16([ d''16] } bes'8-.[) r8 a'8--] | % m.11
    \acciaccatura a'8 c''4( bes'8) | % m.12
    \tuplet 3/2 { g''16([ d'''16 g'''16] } g''8-.) \tuplet 3/2 { g'16([ d''16 g''16] } | % m.13

    % Page 28 (p32), System 3 (m. 14-20)
    g'8->) r8 d'8 | % m.14
    d'8([ g'8 fis'8]) | % m.15
    \grace { g'16([ a'16] } g'4 g'8-.) | % m.16
    \ottava #1 \tuplet 3/2 { d'''16([ bes'''16 d''''16] } d'''8-.) \ottava #0 \tuplet 3/2 { d''16([ bes''16 d'''16] } | % m.17
    d''8-.) r8 c''8-- | % m.18
    \grace { c''16([ d''16] } bes'8-.[) r8 a'8--] | % m.19
    \acciaccatura a'8 c''4( bes'8) | % m.20

    % Page 28 (p32), System 4 (m. 21-26)
    \tuplet 3/2 { g''16([ d'''16 g'''16] } g''8-.) \tuplet 3/2 { g'16([ d''16 g''16] } | % m.21
    g'8->) r8 d'8\sf | % m.22
    d'8([ g'8 fis'8]) | % m.23
    \tuplet 3/2 { e''!16([ bes''16 f'''16] } e''8-.) \tuplet 3/2 { e'16([ bes'16 e''16] } | % m.24
    f'8-.) r8 f'8-.\sf | % m.25
    \tuplet 3/2 { f'16([ g'16 f'16] } e'8[ c'8]) | % m.26

    % Page 28 (p32), System 5 (m. 27-32)
    \acciaccatura d'8 f'4( f'8) | % m.27
    \tuplet 3/2 { d''16([ g''16 d'''16] } d''8-.) \tuplet 3/2 { d'16([ a'16 d''16] } | % m.28
    d'8-.) r8 d'8-.\sf | % m.29
    \tuplet 3/2 { c'16([ d'16 c'16] } b8[ a8]) | % m.30
    \acciaccatura a8 c'4( c'8) | % m.31
    \tuplet 3/2 { g'16^\markup { \italic "Animato" }\pp([ ees''16 g''16] } g'8-.) r8 | % m.32
    \tuplet 3/2 { aes'16->([ ees''16 aes''16] } aes'8-.) r8 | % m.33

    % Page 29 (p33), System 1 (m. 34-39)
    \tuplet 3/2 { fis'16->([_\markup { \italic "cresc." } d''16 fis''16] } fis'8-.) r8 | % m.34
    \tuplet 3/2 { g'16->([ d''16 g''16] } g'8-.) r8 | % m.35
    \tuplet 3/2 { ees'16->\f([ g'16 ees''16] } ees'8-.) r8 | % m.36
    \tuplet 3/2 { d'16->([ g'16 bes'16] } d'8-.) r8 | % m.37
    \tuplet 3/2 { d'16\ff([_\markup { \italic "con fuoco" } d''16 d'16] } cis'8-.[ d'8-.]) | % m.38
    g'8-.\sf[ <g' bes'>8-.\sf] r8\fermata | % m.39

    \volta 2 \fine
    \volta 1 {
      % Page 29 (p33), System 2 (m. 40-46)
      d'''8-.\pp[_\markup { \italic "staccato" } d''8-.] r8 | % m.40
      g''8-.[ g'8-.] r8 | % m.41
      d''8-.[ d'8-.] r8 | % m.42
      \repeat volta 2 {
        \key g \major
        <<
          {
            \voiceOne
            d''4.^\markup { \italic "Cantabile" }\p\( | % m.43
            e''4. | % m.44
            e''4.-> | % m.45
            d''8-.\) \tuplet 3/2 { d''16([ b''16 d'''16] } d''8-.) | % m.46

            % Page 29 (p33), System 3 (m. 47-53)
            d''4.\( | % m.47
            c''4 e''8 | % m.48
            c''4. | % m.49
            c''8-.\) \tuplet 3/2 { c''16([ a''16 c'''16] } c''8-.) | % m.50
            d''4.\( | % m.51
            c''4.^> | % m.52
            b'4.^> | % m.53

            % Page 29 (p33), System 4 (m. 54-60)
            e''4.\sf | % m.54
            d''4.^> | % m.55
            c''4.^>\) | % m.56
          }
          \new Voice {
            \voiceTwo
            r8 <g' b'>8[ <g' b'>8] |
            r8 <g' b'>8[ <g' b'>8] |
            r8 <g' b'>8[ <g' b'>8] |
            s4. |
            r8 <a' c''>8[ <a' c''>8] |
            r8 <g' b'>4 |
            r8 <fis' a'>8[ <fis' a'>8] |
            s4. |
            r8 <f'! b'>8[ <f'! b'>8] |
            r8 <e' g'>8[ <e' g'>8] |
            r8 <ees' g'>8[ <ees' g'>8] |
            r8 <a' b'>8[ <a' b'>8] |
            r8 <g' b'>8[ <g' b'>8] |
            r8 <e' fis'>8[ <e' fis'>8] |
          }
        >>
        \oneVoice
      }
      \alternative {
        {
          <<
            {
              \voiceOne
              b'4.~ | % m.57
              b'4. | % m.58
            }
            \new Voice {
              \voiceTwo
              r8 <d' g'>8[ <d' g'>8] |
              <d' g'>8[ <d' g'>8 <d' g'>8] |
            }
          >>
          \oneVoice
        }
        {
          <<
            {
              \voiceOne
              b'4. | % m.59
            }
            \new Voice {
              \voiceTwo
              r8 <d' g'>8[ <d' g'>8] |
            }
          >>
          \oneVoice
          r8 <a a'>8-.[ <a a'>8-.] | % m.60
        }
      }

      % Page 29 (p33), System 5 (m. 61-68)
      <a a'>8-.[ <a a'>8-. <a a'>8-.] | % m.61
      <<
        {
          \voiceOne
          bes'4.-> | % m.62
          a'4._\markup { \italic "dim." } | % m.63
          g'4. | % m.64
        }
        \new Voice {
          \voiceTwo
          r8 <a a'>8-.[ <a a'>8-.] |
          r8 <a a'>8-.[ <a a'>8-.] |
          r8 <a a'>8-.[ <a a'>8-.] |
        }
      >>
      \oneVoice
      <g bes g'>8-.\p r8 r8 | % m.65
      <fis a d'>8-. r8 r8 | % m.66
      g8-. r8 r8 | % m.67
      r4 r8 | % m.68
      \key g \minor
    }
  }
}

left = {
  \clef treble
  \key g \minor
  \time 3/8

  % Page 28 (p32), System 1 (m. 1-6)
  g'8[ r8 g'8(] | % m.1
  fis'8)[ r8 fis'8(] | % m.2
  f'!8)[ r8 f'!8(] | % m.3
  e'!8)[ r8 e'!8(] | % m.4
  ees'8)[ r8 ees'8] | % m.5
  <c' g' a'>8-.\arpeggio\sustainOn r8\fermata r8\sustainOff | % m.6
  \clef bass

  % Page 28 (p32), System 2 (m. 7-13)
  <d a d'>8\sustainOn r8 <d, d>8-.\sustainOff | % m.7
  <g, g>8-.[ <bes d'>8 <bes d'>8] | % m.8
  \repeat segno 2 {
    <<
      {
        \voiceOne
        r8 <bes d'>8[ <bes d'>8] | % m.9
        r8 <a c' ees'>8[ <a c' ees'>8] | % m.10
        r8 <c' d'>8[ <c' d'>8] | % m.11
        r8 <bes d'>8[ <bes d'>8] | % m.12
        r8 <d g>8[ <d g>8] | % m.13

        % Page 28 (p32), System 3 (m. 14-20)
        r8 <g a>8[ <g a>8] | % m.14
        r8 <fis d'>8[ <fis d'>8] | % m.15
        r8 <bes d'>8[ <bes d'>8] | % m.16
        r8 <bes d'>8[ <bes d'>8] | % m.17
        r8 <a c' ees'>8[ <a c' ees'>8] | % m.18
        r8 <c' d'>8[ <c' d'>8] | % m.19
        r8 <bes d'>8[ <bes d'>8] | % m.20

        % Page 28 (p32), System 4 (m. 21-26)
        r8 <d g>8[ <d g>8] | % m.21
        r8 <g a>8[ <g a>8] | % m.22
        r8 <fis d'>8[ <fis d'>8] | % m.23
        r8 <bes! d'>8[ <bes d'>8] | % m.24
        r8 <bes d'>8[ <bes d'>8] | % m.25
        r8 <g c'>8[ <g c'>8] | % m.26

        % Page 28 (p32), System 5 (m. 27-32)
        r8 <a c'>8[ <a c'>8] | % m.27
        r8 <bes d'>8[ <bes d'>8] | % m.28
        r8 <bes d'>8[ <bes d'>8] | % m.29
        r8 <g c'>8[ <g c'>8] | % m.30
        r8 <a c'>8[ <a c'>8] | % m.31
      }
      \new Voice {
        \voiceTwo
        g4.\sustainOn |
        g4.\sustainOff |
        fis4. |
        g4. |
        g,4.\sustainOn |
        d4.\sustainOff |
        c4. |
        g4. |
        g4.\sustainOn |
        g4.\sustainOff |
        fis4. |
        g4. |
        g,4.\sustainOn |
        d4.\sustainOff |
        c4. |
        g4.\sustainOn |
        f4.\sustainOff |
        g,4.\sustainOn |
        bes,4.\sustainOff |
        a,4. |
        bes,4.\sustainOn |
        a,4.\sustainOff |
        f4. |
      }
    >>
    \oneVoice
    <ees, ees>8-.\sustainOn[ <ees, ees>8-. <ees, ees>8-.\sustainOff] | % m.32
    <c, c>8-.[ <b,,! b,!>8-. <c, c>8-.] | % m.33

    % Page 29 (p33), System 1 (m. 34-39)
    <d, d>8-.[ <cis, cis>8-. <d, d>8-.] | % m.34
    <bes,, bes,>8-.[ <g,, g,>8-. <bes,, bes,>8-.] | % m.35
    <c, c>8-.[ <b,,! b,!>8-. <c, c>8-.] | % m.36
    <d, d>8-.[ <d, d>8-. <d, d>8-.] | % m.37
    <d, d>8-.\sustainOn[ <cis, cis>8-. <d, d>8-.\sustainOff] | % m.38
    <g, g>8-.\sustainOn[ <g, bes, d g>8-.-^\sustainOff] r8\fermata | % m.39

    \volta 2 \fine
    \volta 1 {
      % Page 29 (p33), System 2 (m. 40-46)
      r4 d'8-. | % m.40
      r4 g8-. | % m.41
      r4 d8-. | % m.42
      \repeat volta 2 {
        \key g \major
        <<
          {
            \voiceOne
            d'4.\( | % m.43
            e'4. | % m.44
            e'4.-> | % m.45
            d'4.\) | % m.46

            % Page 29 (p33), System 3 (m. 47-53)
            d'4.\( | % m.47
            c'4 d'8 | % m.48
            c'4. | % m.49
            c'4.\) | % m.50
            d'4.\( | % m.51
            c'4.-^ | % m.52
            b4.-^ | % m.53

            % Page 29 (p33), System 4 (m. 54-60)
            d'4.-^ | % m.54
            b4.-^ | % m.55
            a4.-^\) | % m.56
          }
          \new Voice {
            \voiceTwo
            r8\sustainOn <g b>8[ <g b>8\sustainOff] |
            r8 <g b>8[ <g b>8] |
            r8 <g b>8[ <g b>8] |
            r8 <g b>8[ <g b>8] |
            r8 <a c'>8[ <a c'>8] |
            r8 <g b>4 |
            r8 <fis a>8[ <fis a>8] |
            r8\sustainOn <fis a>8[ <fis a>8\sustainOff] |
            r8\sustainOn <f! a>8[ <f! a>8\sustainOff] |
            r8 <e g>8[ <e g>8] |
            r8 <ees g>8[ <ees g>8] |
            r8 <ees a>8[ <ees a>8] |
            r8 <d g>8[ <d g>8] |
            r8 <d fis>8[ <d fis>8] |
          }
        >>
        \oneVoice
      }
      \alternative {
        {
          <<
            {
              \voiceOne
              g4.~ | % m.57
              g4. | % m.58
            }
            \new Voice {
              \voiceTwo
              r8 <b, g>8[ <b, g>8] |
              <b, g>8[ <b, g>8 <b, g>8] |
            }
          >>
          \oneVoice
        }
        {
          <<
            {
              \voiceOne
              g4. | % m.59
            }
            \new Voice {
              \voiceTwo
              r8\sustainOn <b, g>8[ <b, g>8\sustainOff] |
            }
          >>
          \oneVoice
          <ees, ees>4.->\sustainOn | % m.60
        }
      }

      % Page 29 (p33), System 5 (m. 61-68)
      <d, d>4. | % m.61
      <d, d>4. | % m.62
      <des, des>4.\sustainOff | % m.63
      <ees, ees>4. | % m.64
      r8\sustainOn <d, d>8-.[ <d, d>8-.\sustainOff] | % m.65
      r8\sustainOn <d, d>8-.[ <d, d>8-.\sustainOff] | % m.66
      g,8-.\sustainOn[ <bes d'>8-. <bes d'>8-.\sustainOff] | % m.67
      g8-.\sustainOn[ <bes d'>8-. <bes d'>8-.\sustainOff] | % m.68
      \key g \minor
    }
  }
}

music = \new PianoStaff <<
  \new Staff = "right" \right
  \new Staff = "left" \left
>>

\score {
  \music
  \layout { }
}

\score {
  \unfoldRepeats { \music }
  \midi {
    \tempo 4. = 92
  }
}
