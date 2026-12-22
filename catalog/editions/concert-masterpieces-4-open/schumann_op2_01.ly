\version "2.26.0"

\header {
  title = "Papillons, Op. 2: Introduction & No. 1"
  subtitle = "Introduction (Moderato) & No. 1"
  composer = "Robert Schumann (1810-1856)"
  source = "Augener's Edition 6220 (London, 1900), rev. O. Thümer"
  license = "Public Domain"
  tagline = ##f
}

\paper {
  #(set-paper-size "a4")
  ragged-last-bottom = ##f
}

rightHand = {
  \clef treble
  \key d \major
  \time 3/4
  \tempo "Moderato." 4 = 92

  % === INTRODUCTION (mm. 1-6) ===
  % m. 1
  \change Staff = "left" \voiceOne
  d4.\mf( fis8 b8 a8 |
  % m. 2
  gis8 a8 d'8 fis'8 \change Staff = "right" \oneVoice b'8 a'8 |
  % m. 3
  gis'4.-> a'8 d''8 fis''8 |
  % m. 4
  a''4) r4 r4 |
  % m. 5
  gis4.\p( a8 d'8 fis'8 |
  % m. 6
  a'4) r4 r4\fermata |
  \bar "||"

  % === No. 1 (mm. 7-22) ===
  \tempo "M.M." 4 = 120
  \repeat volta 2 {
    % m. 7 (No. 1 m. 1)
    <a' a''>8\p(^\markup { \italic "dolce" } <b' b''>8 <cis'' cis'''>8 <d'' d'''>8 <e'' e'''>8 <fis'' fis'''>8 |
    % m. 8 (No. 1 m. 2)
    <g'' g'''>4 <fis'' fis'''>4 <e'' e'''>4 |
    % m. 9 (No. 1 m. 3)
    <d'' d'''>4. <b' b''>8 <a' a''>4 |
    % m. 10 (No. 1 m. 4)
    <a'! a''!>2.) |
    % m. 11 (No. 1 m. 5)
    <a' a''>8( <b' b''>8 <cis'' cis'''>8 <d'' d'''>8 <e'' e'''>8 <g'' g'''>8 |
    % m. 12 (No. 1 m. 6)
    <a'' a'''>4 <g'' g'''>4 <fis'' fis'''>4 |
    % m. 13 (No. 1 m. 7)
    <cis'' cis'''>8\< <d'' d'''>8 <e'' e'''>8 <fis'' fis'''>8 <g'' g'''>8 <a'' a'''>8\! |
    % m. 14 (No. 1 m. 8)
    <b'' b'''>8-.)\f r8 <d'' d'''>2-> |
  }

  \repeat volta 2 {
    % m. 15 (No. 1 m. 9)
    \ottava #1
    <c'''! c''''!>4-.\p <des''' des''''>2-> |
    % m. 16 (No. 1 m. 10)
    <b''! b'''!>4-. <c'''! c''''!>2-> |
    % m. 17 (No. 1 m. 11)
    <gis'' gis'''>4( <gis'' gis'''>8) r8 r4 |
    % m. 18 (No. 1 m. 12)
    <gis'' gis'''>4( <g''! g'''!>8) r8 r4 |
    \ottava #0
    % m. 19 (No. 1 m. 13)
    <a' a''>8( <b' b''>8 <cis'' cis'''>8 <d'' d'''>8 <e'' e'''>8 <fis'' fis'''>8 |
    % m. 20 (No. 1 m. 14)
    <g'' g'''>4 <fis'' fis'''>4 <e'' e'''>4 |
    % m. 21 (No. 1 m. 15)
    <d'' d'''>8\< <e'' e'''>8 <fis'' fis'''>8 <g'' g'''>8 <a'' a'''>8 <b'' b'''>8\! |
    % m. 22 (No. 1 m. 16)
    <d''' d''''>8-.) r8 <d''' d''''>2-> |
  }
}

leftHand = {
  \clef bass
  \key d \major
  \time 3/4

  % === INTRODUCTION (mm. 1-6) ===
  % m. 1
  \voiceTwo
  d,4.( fis,8 b,8 a,8 |
  % m. 2
  gis,8 a,8 d8 fis8 \oneVoice b8 a8 |
  % m. 3
  gis4.-> a8 d'8 fis'8 |
  % m. 4
  a'4) r4 r4 |
  % m. 5
  gis,4.( a,8 d8 fis8 |
  % m. 6
  a4) r4 r4\fermata |
  \bar "||"

  % === No. 1 (mm. 7-22) ===
  \repeat volta 2 {
    % m. 7 (No. 1 m. 1)
    a,4 <a d' fis'>4 <a d' fis'>4 |
    % m. 8 (No. 1 m. 2)
    ais,4 <fis cis' e'>4 <fis cis' e'>4 |
    % m. 9 (No. 1 m. 3)
    b,4 <fis b cis'>4 <fis b d'>4 |
    % m. 10 (No. 1 m. 4)
    <<
      { r4 <a cis'>2 }
      \\
      { e,2 fis4 }
    >> |
    % m. 11 (No. 1 m. 5)
    <<
      { r4 <b e'>2 }
      \\
      { g4 s4 bes4 }
    >> |
    % m. 12 (No. 1 m. 6)
    <<
      { r4 <b d'>2 }
      \\
      { b2 a4 }
    >> |
    % m. 13 (No. 1 m. 7)
    <<
      { r4 <a cis'>4 <a cis'>4 }
      \\
      { g2. }
    >> |
    % m. 14 (No. 1 m. 8)
    d8 r8 <fis a d' fis'>2-> |
  }

  \repeat volta 2 {
    % m. 15 (No. 1 m. 9)
    g4 \clef treble <ees' bes' des''>4 <ees' bes' des''>4 |
    % m. 16 (No. 1 m. 10)
    aes4 <ees' aes' c''>4 <ees' aes' c''>4 |
    % m. 17 (No. 1 m. 11)
    gis4 <d'! e'! b'!>4 <d' e' b'>4 \clef bass |
    % m. 18 (No. 1 m. 12)
    <<
      { r4 <cis' e' a'>4 <cis' e' a'>4 }
      \\
      { g!2.~ }
    >> |
    % m. 19 (No. 1 m. 13)
    <<
      { r4 <a cis' e'>4 <a cis' e'>4 }
      \\
      { \voiceThree g2.~ }
      \\
      { \voiceTwo a,4 s2 }
    >> |
    % m. 20 (No. 1 m. 14)
    <<
      { r4 <a cis' e'>4 <a cis' e'>4 }
      \\
      { \voiceThree g2. }
      \\
      { \voiceTwo a,4 s2 }
    >> |
    % m. 21 (No. 1 m. 15)
    d,4 <fis a d'>4 <fis a d'>4 |
    % m. 22 (No. 1 m. 16)
    d,8 r8 <a d' fis' a'>2-> |
  }
}

leftPedal = {
  s2.*6 |
  \repeat volta 2 { s2.*8 | }
  \repeat volta 2 {
    s2.*3 |
    s2.\sustainOn |
    s2. |
    s4 s4\sustainOff s4 |
    s2.*2 |
  }
}

\score {
  \new PianoStaff \with {
    instrumentName = "Piano"
  } <<
    \new Staff = "right" \rightHand
    \new Staff = "left" << \leftHand \leftPedal >>
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" \rightHand
      \new Staff = "left" << \leftHand \leftPedal >>
    >>
  }
  \midi {
    \tempo 4 = 120
  }
}
