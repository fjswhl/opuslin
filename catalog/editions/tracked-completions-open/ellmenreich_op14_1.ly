\version "2.26.0"

\header {
  title = "Musikalische Genrebilder, Op. 14 — No. 1 (Jagdzug / Hunter's Start)"
  composer = "Albert Ellmenreich (1816-1905)"
  tagline = ##f
}

rh = {
  \clef treble
  \key es \major
  \time 2/4
  \tempo "Allegro non troppo"

  % Page 52, System 1: mm. 1-5
  <g es'>8\f <g es'>16 <bes g'>16 <es' g'>4 | % m.1
  <f' as'>8\f <es' g'>16 <f' as'>16 <g' bes'>4 | % m.2
  <f' c''>8\p <f' bes'>8 <f' as'>8 <g' bes'>8 | % m.3
  <d' f'>8 <d' f'>16 <es' g'>16 <es' g'>8 <d' f'>8 | % m.4
  <g es'>8\f <g es'>16 <bes g'>16 <es' g'>4 | % m.5

  % System 2: mm. 6-11
  <f' as'>8\f <es' g'>16 <f' as'>16 <g' bes'>4 | % m.6
  <f' c''>8\p <f' bes'>8 <f' as'>8 <g' bes'>8 | % m.7
  <d' bes'>8 <c' as'>16 <d' f'>16 <es' g'>8 r8 | % m.8
  es'8\p( d'16 c'16 d'4~) | % m.9
  d'8( c'16 b16 c'8) g'8 | % m.10
  f'8( es'16 d'16 es'16 d'16 es'16 f'16) | % m.11

  % System 3: mm. 12-17
  g'8(_\markup { \italic "rit. e dim." } fis'8 f'8 d'8) | % m.12
  <g es'>8\f^\markup { \italic "a tempo" } <g es'>16 <bes g'>16 <es' g'>4 | % m.13
  <f' as'>8 <es' g'>16 <f' as'>16 <g' bes'>4 | % m.14
  <f' c''>8 <f' bes'>8 <f' as'>8 <g' bes'>8 | % m.15
  <d' f'>8 <d' f'>16 <es' g'>16 <es' g'>8 <bes g'>8 | % m.16
  <g es'>8\f <g es'>16 <bes g'>16 <es' g'>4 | % m.17

  % System 4: mm. 18-23
  <f' as'>8 <es' g'>16 <f' as'>16 <g' bes'>4 | % m.18
  <f' c''>8\p <f' bes'>8 <f' as'>8 <g' bes'>8 | % m.19
  <d' bes'>8 <c' as'>16 <d' f'>16 <es' g'>8 r8 | % m.20
  <c' es' g'>4\f^\markup { \italic "marcato" } <c' es' c''>4 | % m.21
  <des' es' bes'>4 <c' es' as'>4 | % m.22
  <c' es' as'>8\p <c' es' c''>16 <des' f' des''>16 <c' es' c''>8 <bes des' bes'>8 | % m.23

  % Page 53, System 1: mm. 24-28
  <c' es' as'>8 <bes des' g'>8 <as c' f'>8 <g bes es'>8 | % m.24
  <c' es' g'>4\f <c' es' c''>4 | % m.25
  <des' es' bes'>4 <c' es' as'>8 c''8 | % m.26
  <bes des' g'>16\p <bes des' g'>16 <bes des' g'>16 <bes des' g'>16 <b d' g'>16 <b d' g'>16 <b d' g'>16 <b d' g'>16 | % m.27
  <c' es' g'>16 <c' es' g'>16 <c' es' g'>16 <c' es' g'>16 <des' f' as'>16 <c' es' g'>16 <bes des' f'>16 <as c' es'>16 | % m.28

  % System 2: mm. 29-33
  <c' es' g'>4\f^\markup { \italic "marcato" } <c' es' c''>4 | % m.29
  <des' es' bes'>4 <c' es' as'>4 | % m.30
  <c' es' as'>8\p <c' es' c''>16 <des' f' des''>16 <c' es' c''>8 <bes des' bes'>8 | % m.31
  <c' es' as'>8 <bes des' g'>8 <as c' f'>8 <g bes es'>8 | % m.32
  <c' es' g'>4\f <c' es' c''>4 | % m.33

  % System 3: mm. 34-38
  <des' es' bes'>4 <c' es' as'>8 c''8 | % m.34
  <des' es' bes'>8 <es' c''>16 <f' des''>16 <es' c''>8 <des' bes'>8 | % m.35
  <es' g'>8 <es' g'>8 <es' g'>8 r8 | % m.36
  <g es'>8\f <g es'>16 <bes g'>16 <es' g'>4 | % m.37
  <f' as'>8 <es' g'>16 <f' as'>16 <g' bes'>4 | % m.38

  % System 4: mm. 39-43
  <f' c''>8 <f' bes'>8 <f' as'>8 <g' bes'>8 | % m.39
  <d' f'>8 <d' f'>16 <es' g'>16 <es' g'>8 <bes g'>8 | % m.40
  <g es'>8 <g es'>16 <bes g'>16 <es' g'>4 | % m.41
  <f' as'>8 <es' g'>16 <f' as'>16 <g' bes'>4 | % m.42
  <f' c''>8 <f' bes'>8 <f' as'>8 <g' bes'>8 | % m.43

  % System 5: mm. 44-49
  <d' bes'>8 <c' as'>16 <d' f'>16 <es' g'>8 r8 | % m.44
  <des' es' g'>8\pp r8 <d' f' as'>8 r8 | % m.45
  <bes g'>4 r4 | % m.46
  R2 | % m.47
  R2 | % m.48
  R2 \bar "|." | % m.49
}

lh = {
  \clef bass
  \key es \major
  \time 2/4

  % Page 52, System 1: mm. 1-5
  <es, bes, es>8 r8 r4 | % m.1
  <bes, bes>8 r8 r4 | % m.2
  as8 g8 <bes, as>8 <bes, g>8 | % m.3
  bes,8 bes8 bes,4 | % m.4
  <es, bes, es>8 r8 r4 | % m.5

  % System 2: mm. 6-11
  <bes, bes>8 r8 r4 | % m.6
  as8 g8 <bes, as>8 <bes, g>8 | % m.7
  <bes, bes>8 <bes, as>8 <es g>8 r8 | % m.8
  r4 b8( a16 g16) | % m.9
  b8 r8 c'8( b16 a16) | % m.10
  c'8 g8 b8 f8 | % m.11

  % System 3: mm. 12-17
  <es g>8 <d as>8 <es g>8 r8 | % m.12
  <es, bes, es>8 r8 r8 es,16( es16) | % m.13
  es,8 r8 r8 es16( c'16) | % m.14
  as8 g8 <bes, as>8 <bes, g>8 | % m.15
  bes,8 bes8 bes,4 | % m.16
  <es, bes, es>8 r8 r8 es,16( es16) | % m.17

  % System 4: mm. 18-23
  es,8 r8 r8 es16( c'16) | % m.18
  as8 g8 <bes, as>8 <bes, g>8 | % m.19
  <bes, bes>8 <bes, as>8 <es g>8 r8 | % m.20
  es8( f16 g16) as8 es8 | % m.21
  ges8( f16 es16) des8 as8 | % m.22
  as8 c'16 bes16 as8 g8 | % m.23

  % Page 53, System 1: mm. 24-28
  f8 es8 des'8 c'8 | % m.24
  es8( f16 g16) as8 es8 | % m.25
  ges8( f16 es16) des8 as8 | % m.26
  es8 f16 g16 as16 g16 f16 es16 | % m.27
  as8 bes16 c'16 des'8 c'8 | % m.28

  % System 2: mm. 29-33
  es8( f16 g16) as8 es8 | % m.29
  ges8( f16 es16) des8 as8 | % m.30
  as8 c'16 bes16 as8 g8 | % m.31
  f8 es8 des'8 c'8 | % m.32
  es8( f16 g16) as8 es8 | % m.33

  % System 3: mm. 34-38
  ges8( f16 es16) des8 as8 | % m.34
  es8 f16 g16 as8 bes8 | % m.35
  <es bes>8 r8 r4 | % m.36
  <es, bes, es>8 r8 r8 es,16( es16) | % m.37
  es,8 r8 r8 es16( c'16) | % m.38

  % System 4: mm. 39-43
  as8 g8 <bes, as>8 <bes, g>8 | % m.39
  bes,8 bes8 bes,4 | % m.40
  <es, bes, es>8 r8 r8 es,16( es16) | % m.41
  es,8 r8 r8 es16( c'16) | % m.42
  as8 g8 <bes, as>8 <bes, g>8 | % m.43

  % System 5: mm. 44-49
  <bes, bes>8 <bes, as>8 <es g>8 r8 | % m.44
  <es g>8 r8 <bes, f>8 r8 | % m.45
  <es g>8 g16( f16 es8) r8 | % m.46
  bes,16( as,16 g,8) r8 r8 | % m.47
  es,8 r8 r4 | % m.48
  R2 \bar "|." | % m.49
}

\score {
  \new PianoStaff \with { instrumentName = "Piano" } <<
    \new Staff = "right" \rh
    \new Staff = "left" \lh
  >>
  \layout {}
}

\score {
  \unfoldRepeats \new PianoStaff <<
    \new Staff = "right" \rh
    \new Staff = "left" \lh
  >>
  \midi { \tempo 4 = 112 }
}
