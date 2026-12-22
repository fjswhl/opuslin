\version "2.26.0"

\header {
  title = "École primaire, Op. 176 — No. 24"
  composer = "Jean-Baptiste Duvernoy (1802-1880)"
  tagline = ##f
}

global = {
  \key c \major
  \time 2/4
  \tempo "Allegretto"
}

rh = {
  \clef treble
  % System 1 (mm. 1-8)
  <e' c''>8-.\p_\markup { \italic "staccato" } <e' c''>8-. <e' c''>8-. <f' d''>8-. | % m. 1
  <g' e''>8-. <g' e''>8-. <g' e''>8-. <a' f''>8-. | % m. 2
  <g' e''>8-. <f' d''>8-. <f' d''>8-. <g' e''>8-. | % m. 3
  <f' d''>8-. <e' c''>8-. <e' c''>8 r8 | % m. 4
  <c'' e''>8-. <c'' e''>8-. <c'' e''>8-. <d'' f''>8-. | % m. 5
  <e'' g''>8-. <e'' g''>8-. <e'' g''>8-. <f'' a''>8-. | % m. 6
  <e'' g''>8-. <d'' f''>8-. <d'' f''>8-. <e'' g''>8-. | % m. 7
  <d'' f''>8-. <c'' e''>8-. <c'' e''>8 r8 | % m. 8

  % System 2 (mm. 9-16)
  <c'' c'''>8-.\f <c'' c'''>8-. <c'' c'''>8-. <c'' c'''>8-. | % m. 9
  <b' b''>8-. <b' b''>8-. <b' b''>8-. <b' b''>8-. | % m. 10
  <a' a''>8-. <a' a''>8-. <a' a''>8-. <a' a''>8-. | % m. 11
  <g' g''>8-. <g' g''>8-. <g' g''>8-. <g' g''>8-. | % m. 12
  <f' f''>8-. <f' f''>8-. <f' f''>8-. <f' f''>8-. | % m. 13
  <e' e''>8-. <e' e''>8-. <e' e''>8-. <e' e''>8-. | % m. 14
  <a' d''>8-. <a' d''>8-. <a' c''>8-. <a' c''>8-. | % m. 15
  b'8( a' g' f') | % m. 16

  % System 3 (mm. 17-24)
  <e' c''>8-.\p <e' c''>8-. <e' c''>8-. <f' d''>8-. | % m. 17
  <g' e''>8-. <g' e''>8-. <g' e''>8-. <a' f''>8-. | % m. 18
  <g' e''>8-. <f' d''>8-. <f' d''>8-. <g' e''>8-. | % m. 19
  <f' d''>8-. <e' c''>8-. <e' c''>8-. r8 | % m. 20
  <c'' e''>8-. <c'' e''>8-. <c'' e''>8-. <d'' f''>8-. | % m. 21
  <e'' g''>8-. <e'' g''>8-. <e'' g''>8-. <f'' a''>8-. | % m. 22
  <e'' g''>8-. <d'' f''>8-. <d'' f''>8-. <e'' g''>8-. | % m. 23
  <d'' f''>8-. <c'' e''>8-. <c'' e''>8-. r8 | % m. 24

  % System 4 (mm. 25-32)
  <c'' g''>8\f r8 <c'' g''>8 r8 | % m. 25
  <c'' a''>8 r8 <c'' a''>8 r8 | % m. 26
  <d'' f''>8 r8 <d'' f''>8 r8 | % m. 27
  <c'' e''>2 | % m. 28
  <c'' g''>8-.\cresc <c'' g''>8-. <c'' g''>8-. <c'' g''>8-. | % m. 29
  <a' f''>8-. <a' f''>8-. <a' f''>8-. <a' f''>8-. | % m. 30
  <f' b'>8-. <f' b'>8-. <f' b'>8-. <f' b'>8-. | % m. 31
  <e' c''>4\f r4 \bar "|." | % m. 32
}

lh = {
  \clef bass
  % System 1 (mm. 1-8)
  c8 r8 g8 r8 | % m. 1
  c8 r8 g8 r8 | % m. 2
  g,8 r8 g8 r8 | % m. 3
  c8 r8 g8 r8 | % m. 4
  c8 r8 g8 r8 | % m. 5
  c8 r8 g8 r8 | % m. 6
  g,8 r8 g8 r8 | % m. 7
  c8 r8 g8 r8 | % m. 8

  % System 2 (mm. 9-16)
  c8 r8 c'8 r8 | % m. 9
  g,8 r8 g8 r8 | % m. 10
  a,8 r8 a8 r8 | % m. 11
  e,8 r8 e8 r8 | % m. 12
  f,8 r8 f8 r8 | % m. 13
  c,8 r8 c8 r8 | % m. 14
  f,4 fis,4 | % m. 15
  g,4 r4 | % m. 16

  % System 3 (mm. 17-24)
  <c g>8-._> <c g>8-. <c g>8-. <c g>8-. | % m. 17
  <c g>8-._> <c g>8-. <c g>8-. <c g>8-. | % m. 18
  <c g>8-._> <c g>8-. <c g>8-. <c g>8-. | % m. 19
  <c g>8-._> <c g>8-. <c g>8-. r8 | % m. 20
  <c g>8-._> <c g>8-. <c g>8-. <c g>8-. | % m. 21
  <c g>8-._> <c g>8-. <c g>8-. <c g>8-. | % m. 22
  <c g>8-._> <c g>8-. <c g>8-. <c g>8-. | % m. 23
  <c g>8-._> <c g>8-. <c g>8-. r8 | % m. 24

  % System 4 (mm. 25-32)
  <c c'>8-. <c c'>8-. <c c'>8-. <c c'>8-. | % m. 25
  <f c'>8-. <f c'>8-. <f c'>8-. <f c'>8-. | % m. 26
  <g b>8-. <g b>8-. <g b>8-. <g b>8-. | % m. 27
  <a c'>8-. <a c'>8-. <a c'>8-. <a c'>8-. | % m. 28
  <e c'>8-. <e c'>8-. <e c'>8-. <e c'>8-. | % m. 29
  <f d'>8-. <f d'>8-. <f d'>8-. <f d'>8-. | % m. 30
  <g d'>8-. <g d'>8-. <g d'>8-. <g d'>8-. | % m. 31
  c'4 r4 \bar "|." | % m. 32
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
    \tempo 4 = 104
  }
}
