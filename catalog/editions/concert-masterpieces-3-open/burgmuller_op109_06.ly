\version "2.26.0"

\header {
  title = "18 Études de genre, Op. 109 — No. 6. L'enjouée"
  composer = "Friedrich Burgmüller (1806-1874)"
  tagline = ##f
}

right = {
  \clef treble
  \key c \major
  \time 3/8
  \tempo "Allegretto" 8 = 160
  \set Staff.connectArpeggios = ##t

  % Page 12 (p16), System 1 (m. 1-5)
  <b a'>16-.\pp_\markup { \italic leggiero }[ <d' g'>-. <b a'>-. <d' g'>-. <b a'>-. <d' g'>-.] | % m.1
  <c' b'>16-.[ <fis' a'>-. <c' b'>-. <fis' a'>-. <c' b'>-. <fis' a'>-.] | % m.2
  <b a'>16-.[ <d' g'>-. <b a'>-. <d' g'>-. <b a'>-. <d' g'>-.] | % m.3
  <c' b'>16-.[ <fis' a'>-. <c' b'>-. <fis' a'>-. <c' b'>-. <fis' a'>-.] | % m.4
  <b a'>16-.[ <d' g'>-. <b a'>-. <d' g'>-. <b a'>-. <d' g'>-.] | % m.5

  % Page 12 (p16), System 2 (m. 6-11)
  <c' b'>16-.\<[ <e' g'>-. <c' b'>-. <e' g'>-. <c' b'>-. <e' g'>-.] | % m.6
  <d' c''>16-.[ <f' a'>-. <d' c''>-. <e' a'>-. <g' b'>-. <g' b'>-.]\! | % m.7
  <g' g''>16-.\f\>[ <g' f''>-. <g' g''>-. <g' f''>-. <g' g''>-. <g' f''>-.]\! | % m.8

  \repeat volta 2 {
    <c'' g''>16-.\p^\markup { \italic "a tempo" }_\markup { \italic grazioso }[ <d'' f''>-. <c'' g''>-. <d'' f''>-. <e'' c'''>-. <e'' b''>-.] | % m.9
    <g' f''>16-.[ <c'' e''>-. <g' f''>-. <c'' e''>-. <c'' g''>-. <c'' f''>-.] | % m.10
    <b' g''>16-.[ <c'' f''>-. <b' g''>-. <c'' f''>-. <a' e''>-. <g' d''>-.] | % m.11

    % Page 12 (p16), System 3 (m. 12-17)
    <g' f''>16-.[ <d'' e''>-. <g' f''>-. <d'' e''>-. <f' d''>-. <g' c''>-.] | % m.12
    <c'' a''>16-.\<[ <c'' g''>-. <c'' a''>-. <c'' g''>-. <d'' c'''>-. <c'' b''>-.]\! | % m.13
    <c'' b''>16-.\>[ <d'' a''>-. <d'' g''>-. <c'' f''>-. <b' e''>-. <a' d''>-.]\! | % m.14
    <g' g''>16-.\p[ <c'' e''>-. <g' g''>-. <c'' e''>-. <g' f''>-. <a' d''>-.] | % m.15
    <g' d''>16-.[ <g' e''>-. <g' d''>-. <g' e''>-. <g' d''>-. <g' e''>-.] | % m.16
  }

  \repeat volta 2 {
    <<
      { \voiceOne <g' e''>16-.\p[ <b' d''>-. <g' e''>-. <b' d''>-.] r16 <b' d''>16-. }
      \new Voice { \voiceTwo s4 <ais' cis''>16_\markup { \italic m.g. } r16 }
    >> \oneVoice | % m.17

    % Page 12 (p16), System 4 (m. 18-23)
    <b' g''>16-.[ <c'' f''>-. <b' g''>-. <c'' f''>-. <b' g''>-. <c'' f''>-.] | % m.18
    <<
      { \voiceOne <b' g''>16-.\cresc[ <cis'' f''>-. <b' g''>-. <c'' f''>-.] r16 <b' d''>16-. }
      \new Voice { \voiceTwo s4 <ais' cis''>16_\markup { \italic m.g. } r16 }
    >> \oneVoice | % m.19
    <b' g''>16-.[ <c'' f''>-. <b' g''>-. <c'' f''>-. <b' g''>-. <c'' f''>-.] | % m.20
    <<
      { \voiceOne f''16-.\sf\>[ e''-. f''-. e''-. f''-. e''-.]\! }
      \new Voice { \voiceTwo <gis' b'>4~ <gis' b'>16 r16 }
    >> \oneVoice | % m.21
    <<
      { \voiceOne a''16-.\sf\>[ f''-. a''-. f''-. a''-. f''-.]\! }
      \new Voice { \voiceTwo <a' d''>4~ <a' d''>16 r16 }
    >> \oneVoice | % m.22
    <g' f''>16-.\p^\markup { \italic "poco rit." }[ <b' d''>-. <g' e''>-. <a' c''>-. <g' d''>-. <a' b'>-.] | % m.23
  }
  \alternative {
    {
      % Page 12 (p16), System 5 (m. 24-29)
      <g' e''>16-.^\markup { \italic "a tempo" }[ <b' d''>-. <g' e''>-. <b' d''>-. <g' e''>-. <b' d''>-.] | % m.24
    }
    {
      <e' c''>16-.\p^\markup { \italic "a tempo" }[ <g' b'>-. <d' c''>-. <f' b'>-. <e' c''>-. <g' b'>-.] | % m.25
    }
  }
  <e' c''>16-.[ <g' b'>-. <d' c''>-. <f' b'>-. <e' c''>-. <g' b'>-.] | % m.26
  <c' c''>16-.\cresc[ <e' c''>-. <g' e''>-. <c'' e''>-. <c'' g''>-. <e'' g''>-.] | % m.27
  <e'' c'''>16-.[ <g'' c'''>-. \ottava #1 <g'' e'''>-. <b'' d'''>-. <c''' g'''>-. <c''' e'''>-.] | % m.28
  <g'' c''' e''' g''' c''''>8\arpeggio\sf-! \ottava #0 r8 r8 | % m.29
  \bar "|."
}

left = {
  \clef bass
  \key c \major
  \time 3/8
  \set Staff.connectArpeggios = ##t

  % Page 12 (p16), System 1 (m. 1-5)
  R4. | % m.1
  r8\sustainOn d,8-. f8-.\sustainOff | % m.2
  g,8-. g8-. r8 | % m.3
  r8\sustainOn d,8-. f8-.\sustainOff | % m.4
  g,8-. g8-. r8 | % m.5

  % Page 12 (p16), System 2 (m. 6-11)
  g,8-. g8-. r8 | % m.6
  g,8-. g8-. r8 | % m.7
  g,8-.\sustainOn <f b d'>8-.\sustainOff r8 | % m.8

  \repeat volta 2 {
    c8-.\sustainOn <c' e'>8-.\sustainOff r8 | % m.9
    c8-.\sustainOn <c' e'>8-.\sustainOff r8 | % m.10
    g,8-.\sustainOn <f b d'>8-.\sustainOff r8 | % m.11

    % Page 12 (p16), System 3 (m. 12-17)
    g,8-.\sustainOn <c' e'>8-.\sustainOff r8 | % m.12
    g,8-.\sustainOn <c' e'>8-.\sustainOff r8 | % m.13
    <g d'>8-. <fis a>8-. <g b>8-. | % m.14
    c,8-. c8-. c,8-. | % m.15
    g,8-. g8-. r8 | % m.16
  }

  \repeat volta 2 {
    g,,8-.\sustainOn g,8-.\sustainOff r8 | % m.17

    % Page 12 (p16), System 4 (m. 18-23)
    g,8-. g8-. r8 | % m.18
    g,8-.\sustainOn g8-.\sustainOff r8 | % m.19
    g,8-. g8-. r8 | % m.20
    R4. | % m.21
    R4. | % m.22
    <<
      { \voiceOne cis'16( d'16) c'8-. }
      \new Voice { \voiceTwo g8 g8 }
    >> \oneVoice g,8-. | % m.23
  }
  \alternative {
    {
      % Page 12 (p16), System 5 (m. 24-29)
      g,8-.\sustainOn g8-.\sustainOff r8 | % m.24
    }
    {
      c8-.\sustainOn aes8(\> g8)\!\sustainOff | % m.25
    }
  }
  c8-.\sustainOn aes8(\> g8)\!\sustainOff | % m.26
  c8-.\sustainOn g8(\sustainOff <c' e'>8) | % m.27
  c8-.\sustainOn g8(\sustainOff <c' e'>8) | % m.28
  <c, c>8\arpeggio-. r8 r8 | % m.29
  \bar "|."
}

\score {
  \new PianoStaff <<
    \new Staff = "right" \right
    \new Staff = "left" \left
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" \right
      \new Staff = "left" \left
    >>
  }
  \midi {
    \tempo 8 = 160
  }
}
