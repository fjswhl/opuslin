\version "2.26.0"

\header {
  title = "18 Études de genre, Op. 109 — No. 14. Refrain du gondolier"
  composer = "Friedrich Burgmüller (1806-1874)"
  tagline = ##f
}

right = {
  \clef treble
  \key a \major
  \time 6/8
  \tempo "Andantino con moto" 4. = 56
  \set Staff.connectArpeggios = ##t

  % Page 26 (p30), System 1 (m. 1-3)
  r2. | % m.1
  r4 r8 r8 a'8\( b'8 | % m.2
  \repeat volta 2 {
    cis''4-. b'8-. cis''4-. b'8-.\) | % m.3

    % Page 26 (p30), System 2 (m. 4-7)
    \grace { cis''16([ e''16] } d''8-.[) cis''8-.] b'4\( b'8[ cis''8] | % m.4
    d''4 e''8 fis''4 gis''8 | % m.5
    \acciaccatura gis''8 b''8[ a''8 gis''8] fis''8-.[ fis''8 e''8]\) | % m.6
    cis''4\( <e' cis''>8 <e' cis''>4 <e' cis''>8 | % m.7

    % Page 26 (p30), System 3 (m. 8-11)
    <<
      {
        \voiceOne
        e''8->[ d''8 ais'8] cis''8[ b'8 fis''8] | % m.8
        fis''8[ e''8 cis''8] cis''4^\markup { \italic "rall." } <gis' b'>8 | % m.9
      }
      \new Voice {
        \voiceTwo
        g'!8 fis'4 fis'4 <a'! c''!>8 |
        <a' cis''!>4\arpeggio r8 r8 fis'8[ gis'8] |
      }
    >>
    \oneVoice
  }
  \alternative {
    {
      <cis' a'>4\) r8 r8 a'8\( b'8 | % m.10
    }
    {
      <cis' a'>4\) r8 r8 cis''8\( d''8 | % m.11
    }
  }

  % Page 26 (p30), System 4 (m. 12-15)
  e''4-. e''8-. e''8[ fis''8 cis''8] | % m.12
  e''8[ \grace { d''16([ e''16] } d''8) cis''8] d''8[ a''8 fis''8] | % m.13
  cis''8[ b'8 cis''8~] cis''8[ b'8 gis'8] | % m.14
  a'8[ \grace { gis'16([ a'16] } gis'8) fis'8] gis'8[ gis'8 a'8]\) | % m.15

  % Page 26 (p30), System 5 (m. 16-19)
  cis''4-.\( cis''8-. b'8[ cis''8 d''8] | % m.16
  d''4-> a'8 \acciaccatura a'8 a''8[ a'8 b'8] | % m.17
  <<
    {
      \voiceOne
      cis''4-. cis''8-. cis''4^\markup { \italic "rall." } b'8 | % m.18
    }
    \new Voice {
      \voiceTwo
      s4. r8 e'8[ gis'8] |
    }
  >>
  \oneVoice
  <cis' a'>4\)^\markup { \italic "a tempo" } r8 r8 cis''8\( d''8 | % m.19

  % Page 27 (p31), System 1 (m. 20-23)
  e''4-- e''8-. e''8[ fis''8 cis''8] | % m.20
  e''8[ \grace { d''16([ e''16] } d''8) cis''8] d''8[ a''8 fis''8] | % m.21
  cis''8[ b'8 cis''8~] cis''8[ b'8 gis'8] | % m.22
  a'8[ \grace { gis'16([ a'16] } gis'8) fis'8] gis'8[ gis'8 a'8]\) | % m.23

  % Page 27 (p31), System 2 (m. 24-27)
  cis''4--\( cis''8-. b'8[ cis''8 d''8] | % m.24
  d''4-> a'8 \acciaccatura a'8 a''8[ a'8 b'8] | % m.25
  <<
    {
      \voiceOne
      cis''4-. cis''8-. cis''4^\markup { \italic "rall." } b'8 | % m.26
    }
    \new Voice {
      \voiceTwo
      s4. r8 e'8[ gis'8] |
    }
  >>
  \oneVoice
  <cis' a'>4\)^\markup { \italic "a tempo" } r8 r16 a'16\([ cis''16 e''16 a''16 cis'''16] | % m.27

  % Page 27 (p31), System 3 (m. 28-30)
  \grace { a''16([ cis'''16] } b''8[) a''8]\) r8 r16 e'16\([ a'16 cis''16 e''16 a''16] | % m.28
  \grace { gis''16([ a''16] } gis''8[) fis''8]\) r8 r16 fis'16\([ a'16 d''16 e''16 fis''16] | % m.29
  gis''8[ gis'8 gis'8-.] \afterGrace gis'4.\trill\) { fis'16([ gis'16]) } | % m.30

  % Page 27 (p31), System 4 (m. 31-33)
  \acciaccatura gis'8 a'8\([ gis'8 fis'8]\) e'16-.\([ e'16 a'16 cis''16 e''16 cis'''16] | % m.31
  \grace { a''16([ cis'''16] } b''8[) a''8]\) r8 r16 e'16\([ a'16 cis''16 e''16 a''16] | % m.32
  \grace { gis''16([ a''16] } gis''8[) fis''8]\) r8 r16 fis'16\([ a'16 d''16 e''16 fis''16] | % m.33

  % Page 27 (p31), System 5 (m. 34-38)
  gis''8[ gis'8 gis'8-.] \afterGrace gis'4.\trill\) { fis'16([ gis'16]) } | % m.34
  a'4-. <a cis' gis'>8-.( <a cis' fis'>4-. <a cis' e'>8-.) | % m.35
  <a cis' e'>4-.( <a b d'>8-. <a cis'>4-. <a cis'>8-.) | % m.36
  <a cis'>8-. r8 r8 <a cis'>8-. r8 r8 | % m.37
  <e a cis'>4 r8 r4 r8 \bar "|." | % m.38
}

left = {
  \clef bass
  \key a \major
  \time 6/8
  \mergeDifferentlyDottedOn

  % Page 26 (p30), System 1 (m. 1-3)
  a,8-.\p\sustainOn[ e8 a8(] e'8->[ a8\sustainOff e8)] | % m.1
  a,8-.\sustainOn[ e8 a8(] e'8->[ a8\sustainOff e8)] | % m.2
  \repeat volta 2 {
    a,8-.\sustainOn[_\markup { \italic "cantabile" } e8 a8(] e'8->[ a8\sustainOff e8)] | % m.3

    % Page 26 (p30), System 2 (m. 4-7)
    a,8-.\sustainOn[ e8 gis8(] d'8[ gis8\sustainOff e8)] | % m.4
    a,8-.\sustainOn[ e8\< gis8(] d'8[ gis8\sustainOff e8)]\! | % m.5
    a,8-.\sustainOn\>[ e8 a8(\!] cis'8[_\markup { \italic "dim." } e8\sustainOff a8)] | % m.6
    <<
      {
        \voiceOne
        a,8\p[ a8( gis8] g!8[ fis8 a,8)] | % m.7
      }
      \new Voice {
        \voiceTwo
        a,8 r8 r8 ais,4 a,8 |
      }
    >>
    \oneVoice

    % Page 26 (p30), System 3 (m. 8-11)
    b,8\sustainOn\<[ a8 b8] cis'4\sustainOff dis'8\! | % m.8
    e'4\sf\>\sustainOn e8 e'8\!_\markup { \italic "dim." }[ dis'8\sustainOff d'!8] | % m.9
  }
  \alternative {
    {
      a,8-.\p\sustainOn[ e8 a8(] cis'8[ a8\sustainOff e8)] | % m.10
    }
    {
      a,8-.\sustainOn[ e8 a8(] cis'8[ a8\sustainOff e8)] | % m.11
    }
  }

  % Page 26 (p30), System 4 (m. 12-15)
  a,8-.\mf\sustainOn[ a8 cis'8(] g'!8[ cis'8\sustainOff a8)] | % m.12
  d8-.\sustainOn[ a8 d'8(] fis'8\p_\markup { \italic "dolce" }[ d'8\sustainOff a8)] | % m.13
  <<
    {
      \voiceOne
      b,8[ gis8 b8] cis8[ eis8 b8] | % m.14
    }
    \new Voice {
      \voiceTwo
      b,4. cis4. |
    }
  >>
  \oneVoice
  fis,8-.\sustainOn[ cis8 fis8(] a8[ fis8\sustainOff cis8)] | % m.15

  % Page 26 (p30), System 5 (m. 16-19)
  <<
    {
      \voiceOne
      e,8-.\mf\sustainOn[ e8 a8] d!8[_\markup { \italic "cresc." } e8\sustainOff gis8] | % m.16
      b,8[ d8 a8] fis8\sf\>[ a8 dis'8\!] | % m.17
      cis8\p[ e8 d'8] r8 dis'8_\markup { \italic "dim." }[ d'!8] | % m.18
    }
    \new Voice {
      \voiceTwo
      s4. d!4. |
      b,4. fis4. |
      cis4. cis4. |
    }
  >>
  \oneVoice
  a,8-.\sustainOn[ e8 a8(] cis'8[ a8\sustainOff e8)] | % m.19

  % Page 27 (p31), System 1 (m. 20-23)
  a,8-.\mf\sustainOn[ a8 cis'8(] g'!8[ cis'8\sustainOff a8)] | % m.20
  d8-.\sustainOn[ a8 d'8(] fis'8\p_\markup { \italic "dolce" }[ d'8\sustainOff a8)] | % m.21
  <<
    {
      \voiceOne
      b,8[ gis8 b8] cis8[ eis8 b8] | % m.22
    }
    \new Voice {
      \voiceTwo
      b,4. cis4. |
    }
  >>
  \oneVoice
  fis,8-.\sustainOn[ cis8 fis8(] a8[ fis8\sustainOff cis8)] | % m.23

  % Page 27 (p31), System 2 (m. 24-27)
  <<
    {
      \voiceOne
      e,8-.\mf\sustainOn[ e8 a8] d!8[_\markup { \italic "cresc." } e8\sustainOff gis8] | % m.24
      b,8[ d8 a8] fis8\sf\>[ a8 dis'8\!] | % m.25
      cis8\p[ e8 d'8] r8 dis'8_\markup { \italic "dim." }[ d'!8] | % m.26
    }
    \new Voice {
      \voiceTwo
      s4. d!4. |
      b,4. fis4. |
      cis4. cis4. |
    }
  >>
  \oneVoice
  a,8-.\pp\sustainOn[_\markup { \italic "una corda lusingando" } e8 a8(] cis'8[ a8\sustainOff e8)] | % m.27

  % Page 27 (p31), System 3 (m. 28-30)
  a,8-.\sustainOn[ e8 a8(] cis'8[ a8\sustainOff e8)] | % m.28
  a,8-.\sustainOn[ e8 a8(] d'8[ a8\sustainOff e8)] | % m.29
  a,8-.\sustainOn\sf\>[ e8 b8(\!] d'8_\markup { \italic "dim." }[ b8\sustainOff e8)] | % m.30

  % Page 27 (p31), System 4 (m. 31-33)
  a,8-.\pp\sustainOn[ e8 a8(] cis'8[ a8\sustainOff e8)] | % m.31
  a,8-.\sustainOn[ e8 a8(] cis'8[ a8\sustainOff e8)] | % m.32
  a,8-.\sustainOn[ e8 a8(] d'8[ a8\sustainOff e8)] | % m.33

  % Page 27 (p31), System 5 (m. 34-38)
  a,8-.\sustainOn\sf\>[ e8 b8(\!] d'8_\markup { \italic "dim." }[ b8\sustainOff e8)] | % m.34
  a,8\pp\sustainOn e4 a,8 e4\sustainOff | % m.35
  a,8\sustainOn e4\sustainOff
  <<
    {
      \voiceOne
      a,8\sustainOn[ fis8 e8] | % m.36
      a,8[_\markup { \italic "dim. e rall." } dis8 e8] a,8[ dis8 e8\sustainOff] | % m.37
    }
    \new Voice {
      \voiceTwo
      a,4. |
      a,4. a,4. |
    }
  >>
  \oneVoice
  <a,, a,>4\sustainOn r8\sustainOff r4 r8 \bar "|." | % m.38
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
    \tempo 4. = 56
  }
}
