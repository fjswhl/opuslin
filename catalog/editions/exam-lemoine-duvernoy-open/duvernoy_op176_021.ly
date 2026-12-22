\version "2.26.0"

\header {
  title = "École primaire, Op. 176 — No. 21"
  composer = "Jean-Baptiste Duvernoy (1802-1880)"
  tagline = ##f
}

global = {
  \key ees \major
  \time 4/4
  \tempo "Moderato"
}

rh = {
  \clef treble
  % System 1 (mm. 1-4)
  g''4( aes''8 g'' f'' ees'' d'' c'') | % m. 1
  bes'4( a'!8 bes' c'' d'' ees'' f'') | % m. 2
  g''4( aes''!8 g'' f'' ees'' d'' c'') | % m. 3
  bes'4( a'!8 bes' c'' d'' ees'' f'') | % m. 4

  % System 2 (mm. 5-8)
  g''4( c'''8 bes'' aes''! g'' f'' ees'') | % m. 5
  d''8(\< ees'' f'' g'' aes'' bes'' c''' d''') | % m. 6
  ees'''8(\> d''' c''' bes'' aes'' g'' f'' ees'')\! | % m. 7
  d''8( c'' bes' aes' g' f' ees' d') | % m. 8

  % System 3 (mm. 9-12)
  ees'1\f | % m. 9
  f'8( g' aes' bes' c'' d'' ees'' f'') | % m. 10
  g''1\f | % m. 11
  c''8( d'' ees'' f'' g'' aes'' bes'' c''') | % m. 12

  % System 4 (mm. 13-17)
  bes''4( c'''8 bes'' aes'' g'' f'' ees'') | % m. 13
  d''8( ees'' f'' ees'' d'' c'' bes' aes') | % m. 14
  g'8( f' ees' d' c' d' ees' f') | % m. 15
  g'8( f' ees' f' g' aes' bes' c'') | % m. 16
  ees''8( g'' f'' ees'' d'' f'' ees'' d'') | % m. 17

  % System 5 (mm. 18-23)
  ees''8(_\markup { \italic "cresc." } g'' f'' ees'' d'' f'' ees'' d'') | % m. 18
  ees''8( g'' f'' ees'' d'' f'' ees'' d'') | % m. 19
  ees''8(_\markup { \italic "cresc." } g'' f'' ees'' d'' f'' ees'' d'') | % m. 20
  ees''2 r2 | % m. 21
  <g' g''>2\f r2 | % m. 22
  <ees' ees''>2\f r2 \bar "|." | % m. 23
}

lh = {
  \clef bass
  % System 1 (mm. 1-4)
  <ees g bes>1-> | % m. 1
  <d aes bes>1-> | % m. 2
  <ees g bes>1-> | % m. 3
  <d aes bes>1-> | % m. 4

  % System 2 (mm. 5-8)
  <ees g bes>1-> | % m. 5
  <d aes bes>1-> | % m. 6
  <ees g bes>1-> | % m. 7
  <d aes bes>2-> r2 | % m. 8

  % System 3 (mm. 9-12)
  ees,8( f, g, aes, bes, c d ees) | % m. 9
  f2 r2 | % m. 10
  g,8( aes, bes, c d ees f g) | % m. 11
  aes2 r2 | % m. 12

  % System 4 (mm. 13-17)
  bes,2( ees2 | % m. 13
  f2 ees2) | % m. 14
  bes,2( f2 | % m. 15
  bes,2 ees2) | % m. 16
  <ees g>2 <bes, f>2 | % m. 17

  % System 5 (mm. 18-23)
  <ees g>2 <bes, f>2 | % m. 18
  <ees g>2 <bes, f>2 | % m. 19
  <ees g>2 <bes, f>2 | % m. 20
  <ees g>2 r2 | % m. 21
  <ees g bes>2 r2 | % m. 22
  <ees g bes>2 r2 \bar "|." | % m. 23
}

music = \new PianoStaff <<
  \new Staff = "rh" << \global \rh >>
  \new Staff = "lh" << \global \lh >>
>>

\score {
  \music
  \layout {}
}

\score {
  \unfoldRepeats \music
  \midi {
    \tempo 4 = 96
  }
}
