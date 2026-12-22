\version "2.26.0"

\header {
  title = "École primaire, Op. 176 — No. 14"
  composer = "Jean-Baptiste Duvernoy (1802-1880)"
  tagline = ##f
}

rh = {
  \clef treble
  \key a \major
  \time 4/4
  \tempo "Allegro moderato" 4 = 112

  cis''8(\p d'' e'' fis'' e'' fis'' gis'' a'') | % m.1
  cis''8( d'' e'' fis'' e'' fis'' gis'' a'') | % m.2
  gis''8(\< fis'' e'' fis'' gis'' a'' b'' cis''')\! | % m.3
  d'''8(\> cis''' b'' a'' gis'' fis'' e'' d'')\! | % m.4
  cis''8(\p d'' e'' fis'' e'' fis'' gis'' a'') | % m.5
  cis''8( d'' e'' fis'' e'' fis'' gis'' a'') | % m.6
  gis''8(\< fis'' e'' fis'' gis'' a'' b'' cis''')\! | % m.7
  d'''8(\> cis''' b'' a'' gis'' fis'' e'' d'')\! | % m.8
  cis''1 | % m.9
  d''8(\< e'' fis'' gis'' a'' b'' cis''' d''')\! | % m.10
  cis'''1\f | % m.11
  d'''8(\> cis''' b'' a'' gis'' fis'' e'' d'')\! | % m.12
  cis''8(\< d'' e'' fis'' gis'' a'' b'' cis''')\! | % m.13
  d'''8(\> cis''' b'' a'' gis'' fis'' e'' d'')\! | % m.14
  cis''8(\< d'' e'' fis'' gis'' a'' b'' cis''')\! | % m.15
  d'''8(\> cis''' b'' a'' gis'' fis'' e'' d'')\! | % m.16
  cis''8 r8 cis'''8(\f b'' a'' gis'' fis'' e'' | % m.17
  d''8 cis'' b' a' gis' fis' e' d') | % m.18
  cis'4(\f d'8 e' fis' gis' a' b') | % m.19
  cis''4( d''8 e'' fis'' gis'' a'' b'') | % m.20
  cis'''4( b''8 a'' gis'' fis'' e'' d'') | % m.21
  cis''4( b'8 a' gis' fis' e' d') | % m.22
  cis'2 r2 | % m.23
  <cis'' e'' a''>2\f r2 | % m.24
  <cis' e' a'>2\f r2 | % m.25
  \bar "|."
}

lh = {
  \clef bass
  \key a \major
  \time 4/4

  a4 r4 <cis' e'>4 r4 | % m.1
  a4 r4 <cis' e'>4 r4 | % m.2
  b4 r4 <d' e'>4 r4 | % m.3
  gis4 r4 <b e'>4 r4 | % m.4
  a4 r4 <cis' e'>4 r4 | % m.5
  a4 r4 <cis' e'>4 r4 | % m.6
  b4 r4 <d' e'>4 r4 | % m.7
  gis4 r4 <b e'>4 r4 | % m.8
  a8(^\< b cis' d' \clef treble e' fis' gis' a'\! | % m.9
  gis'2\f e'2) | % m.10
  a'8( gis' fis' e' \clef bass d' cis' b a) | % m.11
  e'2 e2 | % m.12
  a2 e2 | % m.13
  b2 e2 | % m.14
  a2 e2 | % m.15
  b2 e2 | % m.16
  a8 r8 a,8( b, cis d e fis) | % m.17
  gis8( a gis fis e d cis b,) | % m.18
  a,4( b,8 cis d e fis gis) | % m.19
  a4( b8 cis' \clef treble d' e' fis' gis') | % m.20
  a'4( gis'8 fis' e' d' cis' b) | % m.21
  \clef bass
  a4( gis8 fis e d cis b,) | % m.22
  a,2 r2 | % m.23
  <a, e>2 r2 | % m.24
  <a, e>2 r2 | % m.25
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
    \tempo 4 = 112
  }
}
