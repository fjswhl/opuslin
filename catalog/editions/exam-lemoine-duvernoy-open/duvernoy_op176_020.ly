\version "2.26.0"

\header {
  title = "École primaire, Op. 176 — No. 20"
  composer = "Jean-Baptiste Duvernoy (1802-1880)"
  tagline = ##f
}

rh = {
  \clef treble
  \key g \major
  \time 4/4
  \tempo "Allegro commodo" 4 = 120

  <<
    {
      b'2(\mf c''2 | % m.1
      d''2 b'2 | % m.2
      e''2 d''2 | % m.3
      c''2 b'2) | % m.4
    }
    \\
    {
      r8 g'8 g' g' r8 g' g' g' | % m.1
      r8 g'8 g' g' r8 g' g' g' | % m.2
      r8 g'8 g' g' r8 g' g' g' | % m.3
      r8 g'8 g' g' r8 g' g' g' | % m.4
    }
  >>

  b'2( c''2 | % m.5
  d''2 b'2 | % m.6
  e''2 d''2 | % m.7
  c''2 b'2) | % m.8

  <<
    {
      r8 g''8 g'' g'' r8 g'' g'' g'' | % m.9
      r8 g''8 g'' g'' r8 g'' g'' g'' | % m.10
      r8 g''8 g'' g'' r8 g'' g'' g'' | % m.11
      r8 g''8 g'' g'' r8 g'' g'' g'' | % m.12
    }
    \\
    {
      b'2 c''2 | % m.9
      d''2 b'2 | % m.10
      e''2 d''2 | % m.11
      c''2 b'2 | % m.12
    }
  >>

  <<
    {
      e''2 e''2 | % m.13
      fis''2 d''2 | % m.14
      g''2 fis''2 | % m.15
    }
    \\
    {
      r8 c''8 c'' c'' r8 c'' c'' c'' | % m.13
      r8 c''8 c'' c'' r8 c'' c'' c'' | % m.14
      r8 b'8 b' b' r8 c'' c'' c'' | % m.15
    }
  >>
  << { g''2 } \\ { b'2 } >> r2 | % m.16
  \bar "||"

  a'2( a'2 | % m.17
  b'2 b'2 | % m.18
  c''2 b'2 | % m.19
  a'2 d''2) | % m.20

  <<
    {
      r8 d''8 d'' d'' r8 d'' d'' d'' | % m.21
      r8 d''8 d'' d'' r8 d'' d'' d'' | % m.22
      r8 d''8 d'' d'' r8 d'' d'' d'' | % m.23
      r8 d''8 d'' d'' r8 d'' d'' d'' | % m.24
      r8 g''8 g'' g'' r8 g'' g'' g'' | % m.25
      r8 g''8 g'' g'' r8 g'' g'' g'' | % m.26
      r8 g''8 g'' g'' r8 g'' g'' g'' | % m.27
      r8 g''8 g'' g'' r8 g'' g'' g'' | % m.28
    }
    \\
    {
      a'2 a'2 | % m.21
      b'2 b'2 | % m.22
      c''2 b'2 | % m.23
      a'2 a'2 | % m.24
      b'2_\markup { \italic "cresc." } c''2 | % m.25
      d''2 b'2 | % m.26
      e''2 d''2_\markup { \italic "cresc." } | % m.27
      c''2 b'2 | % m.28
    }
  >>

  <<
    {
      e''2 e''2 | % m.29
      fis''2 d''2 | % m.30
      g''2 fis''2 | % m.31
    }
    \\
    {
      r8\f c''8 c'' c'' r8 c'' c'' c'' | % m.29
      r8 c''8 c'' c'' r8 c'' c'' c'' | % m.30
      r8 b'8 b' b' r8 c'' c'' c'' | % m.31
    }
  >>
  << { g''2\f } \\ { b'2 } >> r2 | % m.32
  \bar "|."
}

lh = {
  \clef bass
  \key g \major
  \time 4/4

  g2( a2 | % m.1
  b2 g2 | % m.2
  c'2 b2 | % m.3
  a2 g2) | % m.4

  <<
    {
      r8 d'8 d' d' r8 d' d' d' | % m.5
      r8 d'8 d' d' r8 d' d' d' | % m.6
      r8 d'8 d' d' r8 d' d' d' | % m.7
      r8 d'8 d' d' r8 d' d' d' | % m.8
    }
    \\
    {
      g2( a2 | % m.5
      b2 g2 | % m.6
      c'2 b2 | % m.7
      a2 g2) | % m.8
    }
  >>

  g2( a2 | % m.9
  b2 g2 | % m.10
  c'2 b2 | % m.11
  a2 g2) | % m.12

  c'2( a2 | % m.13
  d'2 d'2 | % m.14
  g2 d'2 | % m.15
  g2) r2 | % m.16
  \bar "||"

  <<
    {
      r8 d'8 d' d' r8 d' d' d' | % m.17
      r8 d'8 d' d' r8 d' d' d' | % m.18
      r8 d'8 d' d' r8 d' d' d' | % m.19
      r8 d'8 d' d' r8 d' d' d' | % m.20
    }
    \\
    {
      fis2 fis2 | % m.17
      g2 g2 | % m.18
      a2 g2 | % m.19
      fis2 fis2 | % m.20
    }
  >>

  fis2( d'2 | % m.21
  g2 d'2 | % m.22
  a2 g2 | % m.23
  fis2 d'2) | % m.24

  <<
    {
      r8 d'8 d' d' r8 d' d' d' | % m.25
      r8 d'8 d' d' r8 d' d' d' | % m.26
      r8 e'8 e' e' r8 d' d' d' | % m.27
      r8 d'8 d' d' r8 d' d' d' | % m.28
      r8 a8 a a r8 a a a | % m.29
      r8 a8 a a r8 a a a | % m.30
    }
    \\
    {
      g2 a2 | % m.25
      b2 g2 | % m.26
      c'2 b2 | % m.27
      a2 g2 | % m.28
      c2 c2 | % m.29
      d2 d2 | % m.30
    }
  >>

  g2 d2 | % m.31
  g2 r2 | % m.32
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
    \tempo 4 = 120
  }
}
