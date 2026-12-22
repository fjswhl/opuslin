\version "2.26.0"

\header {
  title = "École primaire, Op. 176 — No. 22"
  composer = "Jean-Baptiste Duvernoy (1802-1880)"
  tagline = ##f
}

global = {
  \key ees \major
  \time 4/4
  \tempo "Allegro, ma non troppo"
}

rh = {
  \clef treble
  % System 1 (mm. 1-4)
  r8\p bes'8( c'' bes') r8 ees''8( f'' ees'') | % m. 1
  r8 d''8( ees'' d'') r8 bes''8( c''' bes'') | % m. 2
  r8 bes'8( c'' bes') r8 ees''8( f'' ees'') | % m. 3
  r8 d''8( ees'' d'') r8 bes''8( c''' bes'') | % m. 4

  % System 2 (mm. 5-9)
  r8 bes'8( c'' bes') r8 g''8( aes'' g'') | % m. 5
  r8 c''8( d'' c'') r8 f''8( g'' f'') | % m. 6
  r8 ees''8( f'' ees'') r8 d''8( c'' d'') | % m. 7
  r8 ees''8( bes' g'' ees''4) r4 | % m. 8
  <d'' f''>2\f <d'' f''>2 | % m. 9

  % System 3 (mm. 10-14)
  <ees'' g''>2 <ees'' g''>2 | % m. 10
  <f'' aes''>2 <ees'' g''>2 | % m. 11
  <d'' f''>1 | % m. 12
  r8 d''8( ees'' d'') r8 f''8( g'' f'') | % m. 13
  r8 bes'8( c'' bes') r8 ees''8( f'' ees'') | % m. 14

  % System 4 (mm. 15-19)
  r8 d''8( ees'' d'') r8 c''8( d'' c'') | % m. 15
  r8 bes'8(_\markup { \italic "dim." } a'! bes' a' bes' c'' bes') | % m. 16
  r8\p bes'8( c'' bes') r8 ees''8( f'' ees'') | % m. 17
  r8 d''8( ees'' d'') r8 bes''8( c''' bes'') | % m. 18
  r8 bes'8( c'' bes') r8 ees''8( f'' ees'') | % m. 19

  % System 5 (mm. 20-24)
  r8 d''8( ees'' d'') r8 bes''8( c''' bes'') | % m. 20
  r8 bes'8( c'' bes') r8 g''8( aes'' g'') | % m. 21
  r8 c''8( d'' c'') r8 f''8( g'' f'') | % m. 22
  r8 ees''8( f'' ees'') r8 d''8( c'' d'') | % m. 23
  r8 ees''8( bes' g'' ees''4) r4 \bar "|." | % m. 24
}

lh = {
  \clef bass
  % System 1 (mm. 1-4)
  ees4 r4 <g bes>4 r4 | % m. 1
  f4 r4 <aes bes>4 r4 | % m. 2
  ees4 r4 <g bes>4 r4 | % m. 3
  f4 r4 <aes bes>4 r4 | % m. 4

  % System 2 (mm. 5-9)
  g2 ees2 | % m. 5
  aes2 f2 | % m. 6
  bes2 bes,2 | % m. 7
  <ees g>2. r4 | % m. 8
  r8 bes8( c' bes) r8 bes,8( c bes,) | % m. 9

  % System 3 (mm. 10-14)
  r8 bes8( c' bes) r8 bes,8( c bes,) | % m. 10
  r8 bes8( c' bes) r8 bes,8( c bes,) | % m. 11
  r8 bes8(\> c' bes a! bes c' bes)\! | % m. 12
  aes!2( bes2 | % m. 13
  g2 bes2) | % m. 14

  % System 4 (mm. 15-19)
  f2( ees'2 | % m. 15
  <bes d'>2) r2 | % m. 16
  ees4 r4 <g bes>4 r4 | % m. 17
  f4 r4 <aes bes>4 r4 | % m. 18
  ees4 r4 <g bes>4 r4 | % m. 19

  % System 5 (mm. 20-24)
  f4 r4 <aes bes>4 r4 | % m. 20
  g2 ees2 | % m. 21
  aes2 f2 | % m. 22
  bes2 bes,2 | % m. 23
  <ees g>2. r4 \bar "|." | % m. 24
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
    \tempo 4 = 116
  }
}
