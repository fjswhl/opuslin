\version "2.26.0"

\header {
  title = "École primaire, Op. 176 — No. 17"
  composer = "Jean-Baptiste Duvernoy (1802-1880)"
  tagline = ##f
}

rh = {
  \clef treble
  \key f \major
  \time 3/4
  \tempo "Tempo di Valse" 4 = 138

  a''8-^([\p_\markup { \italic "leggiero" } bes'' a'' bes''] c'''8-.) r8 | % m.1
  f''8-^([ g'' f'' g''] a''8-.) r8 | % m.2
  d''8-^([ e'' d'' e''] f''8-.) r8 | % m.3
  c''2-^ r4 | % m.4
  a''8-^([ g'' a'' g''] c''8-.) r8 | % m.5
  g''8-^([ f'' g'' f''] c''8-.) r8 | % m.6
  f''8-^([ e'' f'' e'' d'' e''] | % m.7
  c''8-.) r8 c'''8(\> b'' c''' bes'')\! | % m.8
  a''8-^([ bes'' a'' bes''] c'''8-.) r8 | % m.9
  f''8-^([ g'' f'' g''] a''8-.) r8 | % m.10
  d''8-^([ e'' d'' e''] f''8-.) r8 | % m.11
  c''2-^ r4 | % m.12
  a''8-^([_\markup { \italic "cresc." } g'' a'' g''] d'''8-.) r8 | % m.13
  g''8-^([ f'' g'' f''] c'''8-.) r8 | % m.14
  f''8-^([\f e'' f'' e'' a'' g''] | % m.15
  f''2)\f r4 | % m.16
  a''8-^([\p g'' a'' g''] e'''8-.) r8 | % m.17
  e'''8-^([ d''' e''' d'''] f''8-.) r8 | % m.18
  g''8-^([ f'' g'' f''] d'''8-.) r8 | % m.19
  d'''8-^([ c''' d''' c'''] e''8-.) r8 | % m.20
  a''8-^([ g'' a'' g''] c'''8) r8 | % m.21
  b''8-^([ a'' b'' a''] d'''8) r8 | % m.22
  c'''8([ b'' c''' b'' e''' d'''] | % m.23
  c'''8) r8 c'''8(\> b'' c''' bes'')\! | % m.24
  a''8-^([\p_\markup { \italic "leggiero" } bes'' a'' bes''] c'''8-.) r8 | % m.25
  f''8-^([ g'' f'' g''] a''8-.) r8 | % m.26
  d''8-^([ e'' d'' e''] f''8-.) r8 | % m.27
  c''2-^ r4 | % m.28
  a''8-^([ g'' a'' g''] c''8-.) r8 | % m.29
  g''8-^([ f'' g'' f''] c''8-.) r8 | % m.30
  f''8-^([ e'' f'' e'' d'' e''] | % m.31
  c''8-.) r8 c'''8(\> b'' c''' bes'')\! | % m.32
  a''8-^([ bes'' a'' bes''] c'''8-.) r8 | % m.33
  f''8-^([ g'' f'' g''] a''8-.) r8 | % m.34
  d''8-^([ e'' d'' e''] f''8-.) r8 | % m.35
  c''2-^ r4 | % m.36
  a''8-^([_\markup { \italic "cresc." } g'' a'' g''] d'''8-.) r8 | % m.37
  g''8-^([ f'' g'' f''] c'''8-.) r8 | % m.38
  f''8-^([\f e'' f'' e'' a'' g''] | % m.39
  f''2)\f r4 | % m.40
  \bar "|."
}

lh = {
  \clef bass
  \key f \major
  \time 3/4

  f8-. r8 <a c'>8-. r8 <a c'>8-. r8 | % m.1
  f8-. r8 <a c'>8-. r8 <a c'>8-. r8 | % m.2
  f8-. r8 <bes d'>8-. r8 <bes d'>8-. r8 | % m.3
  f8-. r8 <a c'>8-. r8 <a c'>8-. r8 | % m.4
  e8-. r8 <bes c'>8-. r8 <bes c'>8-. r8 | % m.5
  f8-. r8 <a c'>8-. r8 <a c'>8-. r8 | % m.6
  g8-. r8 <b d'>8-. r8 <b d'>8-. r8 | % m.7
  <c' e'>4 r4 r4 | % m.8
  f8-. r8 <a c'>8-. r8 <a c'>8-. r8 | % m.9
  f8-. r8 <a c'>8-. r8 <a c'>8-. r8 | % m.10
  f8-. r8 <bes d'>8-. r8 <bes d'>8-. r8 | % m.11
  f8-. r8 <a c'>8-. r8 <a c'>8-. r8 | % m.12
  bes,8-. r8 d8-. r8 f8-. r8 | % m.13
  c8-. r8 f8-. r8 a8-. r8 | % m.14
  c8-. r8 g8-. r8 bes8-. r8 | % m.15
  <f a>2 r4 | % m.16
  c8-. r8 <e g>8-. r8 <e g>8-. r8 | % m.17
  c8-. r8 <f g>8-. r8 <f g>8-. r8 | % m.18
  c8-. r8 <f g>8-. r8 <f g>8-. r8 | % m.19
  c8-. r8 <e g>8-. r8 <e g>8-. r8 | % m.20
  e8-. r8 g8-. r8 c'8-. r8 | % m.21
  f8-. r8 a8-. r8 d'8-. r8 | % m.22
  g8-. r8 d'8-. r8 f'8-. r8 | % m.23
  <c' e'>4 r4 r4 | % m.24
  f8-. r8 <a c'>8-. r8 <a c'>8-. r8 | % m.25
  f8-. r8 <a c'>8-. r8 <a c'>8-. r8 | % m.26
  f8-. r8 <bes d'>8-. r8 <bes d'>8-. r8 | % m.27
  f8-. r8 <a c'>8-. r8 <a c'>8-. r8 | % m.28
  e8-. r8 <bes c'>8-. r8 <bes c'>8-. r8 | % m.29
  f8-. r8 <a c'>8-. r8 <a c'>8-. r8 | % m.30
  g8-. r8 <b d'>8-. r8 <b d'>8-. r8 | % m.31
  <c' e'>4 r4 r4 | % m.32
  f8-. r8 <a c'>8-. r8 <a c'>8-. r8 | % m.33
  f8-. r8 <a c'>8-. r8 <a c'>8-. r8 | % m.34
  f8-. r8 <bes d'>8-. r8 <bes d'>8-. r8 | % m.35
  f8-. r8 <a c'>8-. r8 <a c'>8-. r8 | % m.36
  bes,8-. r8 d8-. r8 f8-. r8 | % m.37
  c8-. r8 f8-. r8 a8-. r8 | % m.38
  c8-. r8 g8-. r8 bes8-. r8 | % m.39
  <f a>2 r4 | % m.40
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
    \tempo 4 = 138
  }
}
