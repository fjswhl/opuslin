\version "2.26.0"

\header {
  title = "École primaire, Op. 176 — No. 25"
  subtitle = "Fanfare"
  composer = "Jean-Baptiste Duvernoy (1802-1880)"
  tagline = ##f
}

piuF = #(make-dynamic-script (markup #:normal-text #:italic "più" #:dynamic "f"))

global = {
  \key f \major
  \time 6/8
  \tempo "Fanfare"
}

rh = {
  \clef treble
  % Page 1, System 1 (mm. 1-4)
  r8\f c''16-. c''-. c''8-. r8 c''16-. c''-. c''8-. | % m. 1
  r8 c''16-. c''-. c''8-. r8 c''16-. c''-. c''8-. | % m. 2
  r8\f c''16-. c''-. c''8-. c''8-. c''8-. c''8-. | % m. 3
  c''8-. c'16-.[_\markup { \italic "dim." } c'-. c'8-.] c'8-. c'8-. c'8-. | % m. 4

  % Page 1, System 2 (mm. 5-9)
  c'8-.\p c'16-. c'-. c'8-. c'8-. f'8-. a'8-. | % m. 5
  a'8 c'16-.[ c'-. c'8-.] c'8-. f'8-. a'8-. | % m. 6
  g'8-. c'16-.[ c'-. c'8-.] c'8-. e'8-. g'8-. | % m. 7
  f'8-. f'8-. a'8-. c''4_> r8 | % m. 8
  c'8-. c'16-. c'-. c'8-. c'8-. f'8-. a'8-. | % m. 9

  % Page 1, System 3 (mm. 10-14)
  a'8-. c'16-.[ c'-. c'8-.] c'8-. f'8-. a'8-. | % m. 10
  g'8-. c'16-.[ c'-. c'8-.] c'8-. e'8-. g'8-. | % m. 11
  f'4.~ f'8 r8 r8 | % m. 12
  c''8-.\f c''16-. c''-. c''8-. c''8-. f''8-. a''8-. | % m. 13
  a''8-. c''16-.[ c''-. c''8-.] c''8-. f''8-. a''8-. | % m. 14

  % Page 1, System 4 (mm. 15-19)
  g''8-. c''16-.[ c''-. c''8-.] c''8-. e''8-. g''8-. | % m. 15
  f''8-. f''8-. a''8-. c'''4_> r8 | % m. 16
  c''8-.\f c''16-. c''-. c''8-. c''8-. f''8-. a''8-. | % m. 17
  a''8-. c''16-.[ c''-. c''8-.] c''8-. f''8-. a''8-. | % m. 18
  g''8-. c''16-.[ c''-. c''8-.] c''8-. e''8-. g''8-. | % m. 19

  % Page 1, System 5 (mm. 20-24)
  f''4.~ f''8 r8 r8 | % m. 20
  g'8-.-^ g'16-. g'-. g'8-. g'8-. a'8-. bes'8-. | % m. 21
  a'8-.-^ a'16-. a'-. a'8-. a'8-. bes'8-. c''8-. | % m. 22
  bes'8-. c''8-. bes'8-. a'8-. bes'8-. a'8-. | % m. 23
  g'8 c''16-.[_\markup { \italic "dim." } c''-. c''8-.] c''8-. c''8-. c''8-. | % m. 24

  % Page 2, System 1 (mm. 25-28)
  g'8-.-^ g'16-. g'-. g'8-. g'8-. a'8-. bes'8-. | % m. 25
  a'8-.-^ a'16-. a'-. a'8-. a'8-. bes'8-. c''8-. | % m. 26
  bes'8-. c''8-. bes'8-. a'8-. bes'8-. a'8-. | % m. 27
  g'8-. c''16-.[ c''-. c''8-.] c''8-. c''8-. c''8-. | % m. 28

  % Page 2, System 2 (mm. 29-33)
  r8\f c''16-. c''-. c''8-. c''8-. c''8-. c''8-. | % m. 29
  r8 c''16-. c''-. c''8-. c''8-. c''8-. c''8-. | % m. 30
  r8 c'16-. c'-. c'8-. c'8-. c'8-. c'8-. | % m. 31
  c'8-. c'16-. c'-. c'8-. c'8-. f'8-. a'8-. | % m. 32
  a'8 c'16-.[ c'-. c'8-.] c'8-. f'8-. a'8-. | % m. 33

  % Page 2, System 3 (mm. 34-38)
  g'8-. c'16-.[ c'-. c'8-.] c'8-. e'8-. g'8-. | % m. 34
  f'8-. f'8-. a'8-. c''4^> r8 | % m. 35
  c''8-.\piuF c''16-. c''-. c''8-. c''8-. f''8-. a''8-. | % m. 36
  a''8-. c''16-.[ c''-. c''8-.] c''8-. f''8-. a''8-. | % m. 37
  g''8-. c''16-.[ c''-. c''8-.] c''8-. e''8-. g''8-. | % m. 38

  % Page 2, System 4 (mm. 39-43)
  f''8-. f''16-. f''-. f''8-. f''8-. f''8-. f''8-. | % m. 39
  r8 f'16-. f'-. f'8-. f'8-. f'8-. f'8-. | % m. 40
  r8 f''16-. f''-. f''8-. f''8-. f''8-. f''8-. | % m. 41
  r8 f'16-. f'-. f'8-. f'8-. f'8-. f'8-. | % m. 42
  r8 f'16-. f'-. f'8-. f'8-. f'8-. g'8-. | % m. 43

  % Page 2, System 5 (mm. 44-49)
  a'8 f'16-.[_\markup { \italic "dim." } f'-. f'8-.] f'8-. f'8-. g'8-. | % m. 44
  a'8(_\markup { \italic "sempre dim." } f' g' a' f' g') | % m. 45
  a'8( f' g' a' f' g') | % m. 46
  f'2. | % m. 47
  <f' c''>2.\pp | % m. 48
  <f' a'>2\fermata r4 \bar "|." | % m. 49
}

lh = {
  \clef bass
  % Page 1, System 1 (mm. 1-4)
  \clef treble <c' g'>4. <f' a'>4. | % m. 1
  <c' g'>4. <f' a'>4. | % m. 2
  <c' g'>2. | % m. 3
  R2. \clef bass | % m. 4

  % Page 1, System 2 (mm. 5-9)
  <f a>4 r8 <f a>4 r8 | % m. 5
  <f a>4 r8 <f a>4 r8 | % m. 6
  <c g>4 r8 <c g>4 r8 | % m. 7
  <f a>4 r8 <f a>4 r8 | % m. 8
  <f a>8 r8 <f a>8 <f a>8 r8 <f a>8 | % m. 9

  % Page 1, System 3 (mm. 10-14)
  <f a>8 r8 <f a>8 <f a>8 r8 <f a>8 | % m. 10
  <c g>8 r8 <c g>8 <c g>8 r8 <c g>8 | % m. 11
  <f a>8 r8 <f a>8 <f a>8 r8 r8 | % m. 12
  f8-. <a c'>8-. <a c'>8-. f8-. <a c'>8-. <a c'>8-. | % m. 13
  f8-. <a c'>8-. <a c'>8-. f8-. <a c'>8-. <a c'>8-. | % m. 14

  % Page 1, System 4 (mm. 15-19)
  f8-. <bes c'>8-. <bes c'>8-. f8-. <bes c'>8-. <bes c'>8-. | % m. 15
  f8-. <a c'>8-. <a c'>8-. f8-. <a c'>8-. <a c'>8-. | % m. 16
  f8-. <a c'>8-. <a c'>8-. f8-. <a c'>8-. <a c'>8-. | % m. 17
  f8-. <a c'>8-. <a c'>8-. f8-. <a c'>8-. <a c'>8-. | % m. 18
  f8-. <bes c'>8-. <bes c'>8-. f8-. <bes c'>8-. <bes c'>8-. | % m. 19

  % Page 1, System 5 (mm. 20-24)
  f8-. <a c'>8-. <a c'>8-. f8-. r8 r8 \clef treble | % m. 20
  <c' e'>4.-> e'8-. f'8-. g'8-. | % m. 21
  <c' f'>4.-> f'8-. g'8-. a'8-. | % m. 22
  g'8-. a'8-. g'8-. f'8-. g'8-. f'8-. | % m. 23
  <c' e'>8 r8 r8 r4 r8 | % m. 24

  % Page 2, System 1 (mm. 25-28)
  <c' e'>4.-> e'8-. f'8-. g'8-. | % m. 25
  <c' f'>4.-> f'8-. g'8-. a'8-. | % m. 26
  g'8-. a'8-. g'8-. f'8-. g'8-. f'8-. | % m. 27
  <c' e'>8 r8 r8 r4 r8 \clef bass | % m. 28

  % Page 2, System 2 (mm. 29-33)
  <g bes>2.( | % m. 29
  <f a>2. | % m. 30
  <c g>4.)~ <c g>8 r8 r8 | % m. 31
  <f a>8 r8 <f a>8 <f a>8 r8 <f a>8 | % m. 32
  <f a>8 r8 <f a>8 <f a>8 r8 <f a>8 | % m. 33

  % Page 2, System 3 (mm. 34-38)
  <c g>8 r8 <c g>8 <c g>8 r8 <c g>8 | % m. 34
  <f a>8 r8 <f a>8 <f a>4-> r8 | % m. 35
  f8-. <a c'>8-. <a c'>8-. f8-. <a c'>8-. <a c'>8-. | % m. 36
  f8-. <a c'>8-. <a c'>8-. f8-. <a c'>8-. <a c'>8-. | % m. 37
  f8-. <bes c'>8-. <bes c'>8-. f8-. <bes c'>8-. <bes c'>8-. | % m. 38

  % Page 2, System 4 (mm. 39-43)
  <f a c'>2._> | % m. 39
  <f bes d'>2._> | % m. 40
  <f a c'>2._> | % m. 41
  <f bes d'>2._> | % m. 42
  <f a c'>4._>~ <f a c'>8 a8-. bes8-. | % m. 43

  % Page 2, System 5 (mm. 44-49)
  <f c'>4.~ <f c'>8 a8-. bes8-. | % m. 44
  << { c'8( a bes c' a bes) } \\ { f2. } >> | % m. 45
  << { c'8( a bes c' a bes) } \\ { f2. } >> | % m. 46
  <f c'>2. | % m. 47
  <f a>2. | % m. 48
  <f c'>2\fermata r4 \bar "|." | % m. 49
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
    \tempo 4. = 104
  }
}
