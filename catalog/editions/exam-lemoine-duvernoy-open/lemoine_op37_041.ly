\version "2.26.0"

\header {
  title = "Études enfantines, Op. 37 — No. 41"
  composer = "Henry Lemoine (1786-1854)"
  tagline = ##f
}

rh = {
  \clef treble
  \key d \major
  \time 2/2
  \tempo "Allegro moderato" 2 = 56

  a'8-.\mf[ r16 d''16]( e''16 d''16 cis''16 d''16 fis''8-.)[ r16 d''16]( e''16 d''16 cis''16 d''16 | % m.1
  a'8-.)[ r16 d''16]( e''16 d''16 cis''16 d''16 fis''8-.)[ r16 d''16]( e''16 d''16 cis''16 d''16 | % m.2
  a'8-.)[ r16 e''16]( fis''16 e''16 dis''16 e''16 g''8-.)[ r16 e''16]( fis''16 e''16 dis''16 e''16 | % m.3

  a'8-.)[ r16 e''16]( fis''16 e''16 dis''16 e''16 g''8-.)[ r16 e''16]( fis''16 e''16 dis''16 e''16 | % m.4
  a'8-.)[ r16 d''!16]( e''16_\markup { \italic "cresc." } d''16 cis''!16 d''16 fis''8-.)[ r16 d''16]( e''16 d''16 cis''16 d''16 | % m.5
  cis''8-.)\f[ r16 e''16]( fis''16 e''16 dis''16 e''16 b'8-.)[ r16 e''16]( fis''16 e''16 dis''16 e''16 | % m.6

  a'8-.)[ r16 e''16]( fis''16 e''16 dis''16 e''16 a''8-.)[ r16 e''16]( fis''16 e''16 dis''16 e''16 | % m.7
  a'8-.)[ r16 e''16]( fis''16_\markup { \italic "dim." } e''16 dis''16 e''16 g''8-.)[ r16 e''16]( fis''16 e''16 dis''16 e''16 | % m.8
  a'8-.)\mf[ r16 d''16]( e''16 d''16 cis''16 d''16 fis''8-.)[ r16 d''16]( e''16 d''16 cis''16 d''16 | % m.9

  a'8-.)[ r16 d''16]( e''16 d''16 cis''16 d''16 fis''8-.)[ r16 d''16]( e''16 d''16 cis''16 d''16 | % m.10
  a'8-.)[ r16 e''16]( fis''16 e''16 dis''16 e''16 g''8-.)[ r16 e''16]( fis''16 e''16 dis''16 e''16 | % m.11
  a'8-.)[ r16 e''16]( fis''16_\markup { \italic "cresc." } e''16 dis''16 e''16 g''8-.)[ r16 e''16]( fis''16 e''16 dis''16 e''16 | % m.12

  b'8-.)\f[ r16 e''16]( fis''16 e''16 dis''16 e''16 g''8-.)[ r16 e''16]( fis''16 e''16 dis''16 e''16 | % m.13
  a'8-.)[ r16 cis''16]( d''16 cis''16 bis'16 cis''16 e''8-.)[ r16 cis''16]( d''16 cis''16 bis'16 cis''16 | % m.14
  d''8-.)[ r16 d''16]( e''16_\markup { \italic "dim." } d''16 cis''16 d''16 d'''8-.)[ \ottava #1 r16 d'''16]( e'''16 d'''16 cis'''16 d'''16 | % m.15
  d''''8-.)\p \ottava #0 r8 r4 r2 | % m.16
  \bar "||"

  \repeat volta 2 {
    \tempo "Più lento" 2 = 46
    <a' cis'' e''>1\f | % m.17
    <b' d'' fis''>2 <b' d'' fis''>2 | % m.18
    <a' e'' g''>1 | % m.19

    <a' d'' fis''>2 <a' d'' fis''>2 | % m.20
    <a' e'' g''>2 <a' e''>2 | % m.21
    <a' fis''>2 <a' d''>2 | % m.22

    <a' d'' fis''>1 | % m.23
    <a' cis'' e''>1 | % m.24
    \tempo "Tempo I" 2 = 56
    a'8-.\mf[ r16 d''16]( e''16 d''16 cis''16 d''16 fis''8-.)[ r16 d''16]( e''16 d''16 cis''16 d''16 | % m.25

    a'8-.)[ r16 d''16]( e''16 d''16 cis''16 d''16 fis''8-.)[ r16 d''16]( e''16 d''16 cis''16 d''16 | % m.26
    a'8-.)[ r16 e''16]( fis''16 e''16 dis''16 e''16 g''8-.)[ r16 e''16]( fis''16 e''16 dis''16 e''16 | % m.27
    a'8-.)[ r16 e''16]( fis''16_\markup { \italic "cresc." } e''16 dis''16 e''16 g''8-.)[ r16 e''16]( fis''16 e''16 dis''16 e''16 | % m.28

    b'8-.)\f[ r16 e''16]( fis''16 e''16 dis''16 e''16 g''8-.)[ r16 e''16]( fis''16 e''16 dis''16 e''16 | % m.29
    a'8-.)[ r16 cis''16]( d''16 cis''16 bis'16 cis''16 e''8-.)[ r16 cis''16]( d''16 cis''16 bis'16 cis''16 | % m.30
    d''8-.)[ r16 d''16]( e''16_\markup { \italic "dim." } d''16 cis''16 d''16 d'''8-.)[ \ottava #1 r16 d'''16]( e'''16 d'''16 cis'''16 d'''16 | % m.31
    \alternative {
      \volta 1 {
        d''''8-.)\p \ottava #0 r8 r4 r2 | % m.32a
      }
      \volta 2 {
        \ottava #1 d''''8-.)\p \ottava #0 r8 r4 r2 | % m.32b
      }
    }
  }
  \bar "|."
}

lh = {
  \clef bass
  \key d \major
  \time 2/2

  <d fis a>1_\markup { \italic "ben sosten. il basso" } | % m.1
  <d fis a>2 <d fis a>2 | % m.2
  <a, g a>1 | % m.3

  <a, g a>2 <a, g a>2 | % m.4
  <d fis a>1 | % m.5
  <e a cis'>2 <e gis d'>2 | % m.6

  <a cis'>1~ | % m.7
  <a cis'>2. r4 | % m.8
  <d fis a>1 | % m.9

  <d fis a>2 <d fis a>2 | % m.10
  <a, g a>1 | % m.11
  <a, g a>2 <a, g a>2 | % m.12

  <e g b>1 | % m.13
  <a, e g>2 <a, e g>2 | % m.14
  <d fis>1~ | % m.15
  <d fis>8 r8 a8-.\f r8 fis8-. r8 d8-. r8 | % m.16
  \bar "||"

  \repeat volta 2 {
    a,8-.[ r16 a16]( b16 a16 gis16 a16 a,8-.)[ r16 a16]( b16 a16 gis16 a16 | % m.17
    a,8-.)[ r16 a16]( b16 a16 gis16 a16 a,8-.)[ r16 a16]( b16 a16 gis16 a16 | % m.18
    a,8-.)[ r16 a16]( b16 a16 gis16 a16 a,8-.)[ r16 a16]( b16 a16 gis16 a16 | % m.19

    a,8-.)[ r16 a16]( b16 a16 gis16 a16 a,8-.)[ r16 a16]( b16 a16 gis16 a16 | % m.20
    cis8-.)[ r16 a16]( b16 a16 gis16 a16 cis8-.)[ r16 a16]( b16 a16 gis16 a16 | % m.21
    d8-.)[ r16 a16]( b16 a16 gis16 a16 fis8-.)[ r16 a16]( b16 a16 gis16 a16 | % m.22

    a,8-.)[ r16 a16]( b16 a16 gis16 a16 a,8-.)[ r16 a16]( b16 a16 gis16 a16 | % m.23
    a,8-.)[ r16 a16]( b16 a16 gis16 a16 a,8-.)[ r16 a16]( b16 a16 gis16 a16) | % m.24
    <d fis a>1 | % m.25

    <d fis a>2 <d fis a>2 | % m.26
    <a, g a>1 | % m.27
    <a, g a>2 <a, g a>2 | % m.28

    <e g b>1 | % m.29
    <a, e g>2 <a, e g>2 | % m.30
    <d fis>1~ | % m.31
    \alternative {
      \volta 1 {
        <d fis>8 r8 a8-.\f r8 fis8-. r8 d8-. r8 | % m.32a
      }
      \volta 2 {
        <d fis>8\repeatTie r8 r4 r2 | % m.32b
      }
    }
  }
  \bar "|."
}

music = \new PianoStaff <<
  \new Staff = "rh" \rh
  \new Staff = "lh" \lh
>>

\score {
  \music
  \layout {}
}

\score {
  \unfoldRepeats \music
  \midi {
    \tempo 2 = 56
  }
}
