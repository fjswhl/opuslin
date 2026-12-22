\version "2.26.0"

\header {
  title = "Études enfantines, Op. 37 — No. 10"
  composer = "Henry Lemoine (1786-1854)"
  tagline = ##f
}

rh = {
  \clef treble
  \key a \minor
  \time 3/4
  \tempo "Moderato" 4 = 100

  \repeat segno 2 {
    % Section A: mm. 1-18
    a'8\mf([ c''8 e''8 c''8 d''8 b'8] | % m.1
    a'8[ c''8 e''8 c''8 d''8 b'8] | % m.2
    a'8-.) r8 a'8([ gis'8 a'8 b'8] | % m.3
    c''8[ d''8 e''8 fis''8 gis''8 a''8]) | % m.4
    e''8_\markup { \italic "cresc." }([ gis''8 b''8 gis''8 a''8 f''!8] | % m.5
    e''8[ gis''8 b''8 gis''8 a''8 f''!8] | % m.6
    e''8-.) r8 b''8\f([ a''8 gis''8 f''!8] | % m.7
    e''8[\> f''8 e''8 d''8 c''8 b'8])\! | % m.8
    a'8([ c''8 e''8 c''8 d''8 b'8] | % m.9
    a'8[ c''8 e''8 c''8 d''8 b'8] | % m.10
    a'8-.) r8 a''8([ g''!8 f''8 e''8] | % m.11
    f''8[ e''8 d''8 c''8 b'8 a'8]) | % m.12
    d''8([ c''8 b'8 c''8 b'8 a'8] | % m.13
    gis'8[ a'8 b'8 e'8 fis'8 gis'8] | % m.14
    a'8-.) r8 a'8_\markup { \italic "cresc." }([ e''8 b'8 c''8] | % m.15
    a'8-.) r8 a'8([ e''8 b'8 c''8] | % m.16
    a'8-.) r8 r4 <a' c'' e'' a''>4\f~ | % m.17
    <a' c'' e'' a''>2 r4 | % m.18
    \volta 2 \fine
    \volta 1 {
      % Section B: mm. 19-38
      <c'' e'' g''>2\f <b' d'' g''>4 | % m.19
      <c'' e'' g''>2 <b' d'' g''>4 | % m.20
      <c'' e'' g''>8-. r8 r4 r4 | % m.21
      R2. | % m.22
      <b' d'' g''>2\mf <c'' d'' fis''>4 | % m.23
      <b' d'' g''>2 <c'' d'' fis''>4 | % m.24
      <b' d'' g''>8-. r8 r4 r4 | % m.25
      R2. | % m.26
      <c'' e'' g''>2\f <b' d'' g''>4 | % m.27
      <c'' e'' g''>2 <b' d'' g''>4 | % m.28
      <c'' e'' g''>8-. r8 r4 r4 | % m.29
      R2. | % m.30
      <c'' d'' a''>8-. r8 r4 r4 | % m.31
      <f' g' b'>2.->( | % m.32
      <e' g' c''>8-.) r8 c''8([ d''8 e''8 f''8] | % m.33
      e''8[ f''8 e''8 f''8 e''8 f''8] | % m.34
      e''8-.\p) r8 e''8_\markup { \italic "dim." }([ f''8 e''8 f''8] | % m.35
      e''8-.) r8 e''8([ f''8 e''8 f''8] | % m.36
      e''8-.) r8 b''8([ a''8 gis''8 f''!8] | % m.37
      e''8[ f''8 e''8 d''8 c''8 b'8]) | % m.38
    }
  }
}

lh = {
  \clef bass
  \key a \minor
  \time 3/4

  \repeat segno 2 {
    % Section A: mm. 1-18
    <a c' e'>2 <a d' f'>4 | % m.1
    <a c' e'>2 <a d' f'>4 | % m.2
    <a c' e'>2.~ | % m.3
    <a c' e'>8 r8 r4 r4 | % m.4
    <e gis b>2 <e a c'>4 | % m.5
    <e gis b>2 <e a c'>4 | % m.6
    <e gis b>2.~ | % m.7
    <e gis b>8 r8 r4 r4 | % m.8
    <a c' e'>2 <a d' f'>4 | % m.9
    <a c' e'>2 <a d' f'>4 | % m.10
    <a c' e'>8-. r8 r4 r4 | % m.11
    <d f a>4 r4 r4 | % m.12
    <e g b>4 r4 r4 | % m.13
    <e b d'>2.->( | % m.14
    <a c'>8-.) r8 r4 <e gis d'>4->( | % m.15
    <a c'>8-.) r8 r4 <e gis d'>4->( | % m.16
    <a c'>8-.) r8 r4 r4 | % m.17
    <a c' e'>2 r4 | % m.18
    \volta 2 \fine
    \volta 1 {
      % Section B: mm. 19-38
      c8([ e8 g8 e8 f8 d8] | % m.19
      c8[ e8 g8 e8 f8 d8] | % m.20
      c8-.) r8 c8([ d8 e8 f8] | % m.21
      g8[ a8 b8 c'8 d'8 e'8]) | % m.22
      g8([ b8 d'8 b8 c'8 a8] | % m.23
      g8[ b8 d'8 b8 c'8 a8] | % m.24
      g8-.) r8 d'8([ c'8 b8 a8] | % m.25
      g8_\markup { \italic "cresc." }[ fis8 g8 f!8 e8 d8]) | % m.26
      c8([ e8 g8 e8 f8 d8] | % m.27
      c8[ e8 g8 e8 f8 d8] | % m.28
      c8-.) r8 c'8\f([ b8 a8 g8] | % m.29
      a8[ g8 f8 e8 d8 c8] | % m.30
      f8[ e8 f8 d8 e8 f8] | % m.31
      g8[ g,8 g8 f8 e8 d8] | % m.32
      c8-.) r8 r4 r4 | % m.33
      <c' e'>2.( | % m.34
      <b d'>8) r8 r4 r4 | % m.35
      <a c'>8-. r8 r4 r4 | % m.36
      <e gis b>2.~^\markup { \italic "ten." } | % m.37
      <e gis b>8 r8 r4 r4 | % m.38
    }
  }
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
    \tempo 4 = 100
  }
}
