\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 19"
  subtitle = "Extension, the Hand quiet"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key bes \major
  \time 3/4
  \tempo "Vivace." 4 = 76
  \mergeDifferentlyHeadedOn

  % Page 9, System 1 (m. 1-2)
  d'32(^\markup { \italic "Tranquillamente legato." }_\markup { \italic "dolce ed armonioso." }
  f'' f' f'' bes' f'' d'' f''
  bes'32 f'' f' f'' d' f'' bes' f''
  a'32 f'' f' f'' ees' f'' a' f'' | % m.1

  d'32 f'' f' f'' bes' f'' d'' f''
  bes'32\> f'' f' f'' d' f'' bes' f''\!
  b'!32 g'' g' g'' f' g'' b'! g'') | % m.2

  % System 2 (m. 3-4)
  ees'32( g'' g' g'' c'' g'' ees'' g''
  c''32 g'' g' g'' ees' g'' c'' g''
  b'!32 g'' g' g'' f' g'' b'! g'' | % m.3

  ees'32_\markup { \italic "simile." } g'' g' g'' c'' g'' ees'' g''
  c''32 g'' g' g'' ees' g'' c'' g''
  d''32 bes'' bes' bes'' aes' bes'' d'' bes'') | % m.4

  % System 3 (m. 5-6)
  g'32( bes'' bes' bes'' ees'' bes'' g'' bes''
  ees''32 bes'' bes' bes'' g' bes'' f'' bes''
  ees''32_\markup { \italic "cresc." } a'' c'' a'' a' a'' ees'' a'') | % m.5

  bes'32( d''' d'' d''' f'' d''' bes'' d'''
  f''32 d''' d'' d''' bes' d''' f'' d'''
  f''32 ees''' c'' ees''' a' ees''' f'' ees''') | % m.6

  % System 4 (m. 7-8)
  bes''32(\f f''' f'' f''' d'' f''' c''' f'''
  d'''32 f''' c''' f''' bes'' f''' f'' f''')
  c'''32( e'''! bes'' e''' g'' e''' e''! e''' | % m.7

  a''32\sf f'' c''' f'' f''' f'' e'''! f'')
  ees'''32(_\markup { \italic "dimin." } f'' c''' f'' a'' f'' ees'' f''
  c''32 f'' a' f'' f' f'' ees' f'') | % m.8

  % Page 10, System 1 (m. 9-10)
  d'32(\p f'' f' f'' bes' f'' d'' f''
  bes'32 f'' f' f'' d' f'' bes' f''
  a'32 f'' f' f'' ees' f'' a' f'' | % m.9

  d'32 f'' f' f'' bes' f'' d'' f''
  bes'32 f'' f' f'' d' f'' bes' f''
  b'!32 g'' g' g'' f' g'' b'! g'') | % m.10

  % System 2 (m. 11-12)
  ees'32( g'' g' g'' c'' g'' ees'' g''
  c''32 g'' g' g'' ees' g'' c'' g''
  b'!32 g'' g' g'' f' g'' b'! g'' | % m.11

  ees'32 g'' g' g'' c'' g'' ees'' g''
  c''32 g'' g' g'' ees' g'' c'' g''
  d''32 bes''? bes' bes'' aes' bes'' d'' bes'') | % m.12

  % System 3 (m. 13-14)
  g'32(_\markup { \italic "cresc." } bes'' bes' bes'' ees'' bes'' g'' bes''
  ees''32 bes'' bes' bes'' g' bes'' ees'' bes''
  a'32 c''' ees'' c''' f'' c''' a'' c''' | % m.13

  bes'32 d''' d'' d''' f'' d''' bes'' d'''
  a'32 ees''' ees'' ees''' f'' ees''' c''' ees'''
  bes'?32\sf e'''! e''! e''' bes'' e''' des''' e''') | % m.14

  % System 4 (m. 15-16)
  d''!32\f f''' f'' f''' bes'' f''' d'''! f'''
  bes''32 f''' f'' f''' d''_\markup { \italic "dimin." } f''' bes'' f'''
  a''32 c''' f'' c''' ees'' c''' a' c''' | % m.15

  <<
    { bes'4 d''4 fis'8 s8 }
    \\
    {
      \stemDown
      bes'32^(\mf_\markup { \italic "simile." } bes'' d'' bes'' f'' bes'' d'' bes''
      d''32 d''' f'' d''' bes'' d''' f'' d''')
      fis'32\> fis'' d'' fis'' c'' fis'' a' fis''\!
      \stemNeutral
    }
  >> | % m.16

  % System 5 (m. 17-18)
  g'32(\p g'' bes' g'' d'' g'' cis'' g''
  d''32 g'' bes' g'' g' g'' d' g''
  fis'32 a'' a' a'' d'' a'' c''! a'') | % m.17

  <<
    { bes'4 a'4 g'4 }
    \\
    {
      \stemDown
      bes'32 bes'' d'' bes'' g'' bes'' d'' bes''
      a'32 a'' c'' a'' ees'' a'' c'' a''
      g'32 g'' bes' g'' e''! g'' bes' g''
      \stemNeutral
    }
  >> | % m.18

  % Page 11, System 1 (m. 19-20)
  fis'32 a'' a' a'' d'' a'' cis'' a''
  ees''?32 a'' d'' a'' c''! a'' a' a''
  g'32 bes'' bes' bes'' d'' bes'' bes' bes'' | % m.19

  <<
    { s4 bes'4 c''4 }
    \\
    {
      \stemDown
      a'32 c''' ees'' c''' a'' c''' ees'' c'''
      bes'32 bes'' d'' bes'' g'' bes'' d'' bes''
      c''32 a'' d'' a'' fis'' a'' d'' a''
      \stemNeutral
    }
  >> | % m.20

  % System 2 (m. 21-22)
  bes'32 bes'' d'' bes'' g'' bes'' f''! bes''
  e''!32_\markup { \italic "cresc." } g''' f''' g''' e'''! g''' d''' g'''
  \ottava #1
  c'''32 g''' b''! g''' c''' g''' bes'' g''' | % m.21

  a''32 c'''' c''' c'''' a''' c'''' g''' c''''
  f'''32 f'''' e''''! f'''' d'''' f'''' c'''' f''''
  bes'''32 f'''' a''' f'''' g''' f'''' f''' f'''' | % m.22

  % System 3 (m. 23-24)
  e'''!32\f g'''' d''' f'''' c''' e''''! bes'' d''''
  a''32 c'''' gis'' b'''! g''! bes''' f'' a'''
  bes''32 c'''' a'' bes''' g'' a''' e''! g''' | % m.23

  f''32 f''' e'''! f''' ees''' f''' c''' f'''
  bes''32\> f''' a'' f''' g'' f''' f'' f'''\!
  \ottava #0
  f''32_\markup { \italic "poco cal." } f''' e''! f''' ees'' f''' c'' f''' | % m.24

  % System 4 (m. 25-26)
  d''32_\markup { \italic "dolce." } f'' bes'' f'' d''' f'' f''' f''
  d'''32 f'' bes'' f'' d'' f'' bes' f''
  a'32 f'' c'' f'' ees'' f'' c'' f'' | % m.25

  d''32 f'' bes'' f'' d''' f'' f''' f''
  d'''32 f'' bes'' f'' d'' f'' bes' f''
  b'!32 g'' d'' g'' f'' g'' d'' g'' | % m.26

  % System 5 (m. 27-28)
  ees''32_\markup { \italic "cresc." } g'' c''' g'' ees''' g'' g''' g''
  ees'''32 g'' c''' g'' ees'' g'' c'' g''
  b'!32 g'' d'' g'' f'' g'' d'' g'' | % m.27

  ees''32 g'' c''' g'' ees''' g'' g''' g''
  ees'''32 g'' c''' g'' ees'' g'' c'' g''
  d''32 bes'' f'' bes'' aes'' bes'' f'' bes'' | % m.28

  % Page 12, System 1 (m. 29-30)
  \ottava #1
  g''32 bes''' bes'' bes''' ees''' bes''' g''' bes'''
  f''32 bes''' bes'' bes''' d''' bes''' f''' bes'''
  a''32 c'''' ees''' c'''' f''' c'''' a''' c'''' | % m.29

  bes''32_\markup { \italic "più cresc." } d'''' d''' d'''' f''' d'''' bes''' d''''
  a''32 ees'''' ees''' ees'''' f''' ees'''' c'''' ees''''
  bes''32 e''''! e'''! e'''' bes''' e'''' des'''' e'''' | % m.30

  % System 2 (m. 31-32)
  d'''!32\f f'''' f''' f'''' bes''' f'''' d''''! f''''
  bes'''32 f'''' f''' f'''' d''' f'''' bes'' d''''
  a''32\> ees'''' c'''' a''' f''' ees''' c''' a''\! | % m.31
  \ottava #0

  bes''32\p f'' d'' bes' f' bes' d' bes'
  ges'32 a' ees' a' c' a' ges' a'
  f'32 aes' d' aes' bes? aes' f' aes' | % m.32

  % System 3 (m. 33-34)
  ees'32 g'! c' g' g g' ees' g'
  ees'32 ges' c' ges' a! ges' ees' ges'
  c'32 f' a f' f ees' a ees' | % m.33

  d'32 bes d' f' bes' d'' f'' bes''
  ges'32 a''! a' a'' ees'' a'' ges'' a''
  f'32 aes'' aes' aes'' d'' aes'' f'' aes'' | % m.34

  % System 4 (m. 35-36)
  ees'32 g''! g'! g'' bes' g'' ees'' g''
  ees'32 ges'' ges' ges'' bes' ges'' ees'' ges''
  a'32 f'' c'' f'' f' f'' ees' f'' | % m.35

  d'32\pp f'' f' f'' bes' f'' d'' f''
  bes'32 f'' f' f'' d' f'' bes' f''
  a'32 f'' f' f'' ees' f'' a' f'' | % m.36

  % System 5 (m. 37-39)
  d'32 f'' f' f'' bes' f'' d'' f''
  bes'32 f'' f' f'' d' f'' bes' f''
  a'32 f'' f' f'' ees' f'' a' f'' | % m.37

  d'32_\markup { \italic "calando." } f'' f' f'' bes' f'' d'' f''
  bes'32 d'' f' bes' d' f' bes d'
  s4 | % m.38

  s4 <bes' d'' f'' bes''>8\ff\arpeggio\staccatissimo r8 r4 \bar "|." | % m.39
}

lower = {
  \clef bass
  \key bes \major
  \time 3/4

  % Page 9, System 1 (m. 1-2)
  <bes,, bes,>8\sustainOn f8([ <bes d'>8 f8)]\sustainOff <f,, f,>8\sustainOn <f c'>8-.\sustainOff | % m.1
  <bes,, bes,>8\sustainOn f8([ <bes d'>8 f8)]\sustainOff <f,, f,>8\sustainOn <g d'>8-.\sustainOff | % m.2

  % System 2 (m. 3-4)
  <c, c>8\sustainOn g8([ <c' ees'>8 g8)]\sustainOff <f,, f,>8\sustainOn <g d'>8-.\sustainOff | % m.3
  <c, c>8 g8([ <c' ees'>8 g8)] <aes,, aes,>8 <bes f'>8-. | % m.4

  % System 3 (m. 5-6)
  <g, g>8 bes8([ <ees' g'>8 bes8)] <c, c>8 <c' f'>8 | % m.5
  <d, d>8 f8([ <bes f'>8 f8)] <a,, a,>8 <f c' ees'>8 | % m.6

  % System 4 (m. 7-8)
  <bes,, bes,>8 bes8([ <d' f'>8 bes8)] <g,, g,>8 <bes c' e'!>8 | % m.7
  <f, f>8 <a c' f'>8([ f8)] r8 r4 | % m.8

  % Page 10, System 1 (m. 9-10)
  <bes,, bes,>8\sustainOn f8([ <bes d'>8 f8)]\sustainOff <f,, f,>8\sustainOn <f c'>8\sustainOff | % m.9
  <bes,, bes,>8\sustainOn f8([ <bes d'>8 f8)]\sustainOff <f,, f,>8\sustainOn <g d'>8\sustainOff | % m.10

  % System 2 (m. 11-12)
  <c, c>8\sustainOn g8([ <c' ees'>8 g8)]\sustainOff <f,, f,>8\sustainOn <g d'>8\sustainOff | % m.11
  <c, c>8\sustainOn g8([ <c' ees'>8 g8)]\sustainOff <aes,, aes,>8\sustainOn <bes f'>8\sustainOff | % m.12

  % System 3 (m. 13-14)
  <g, g>8\sustainOn <bes ees' g'>8\sustainOff <ees, ees>8\sustainOn <bes ees' g'>8\sustainOff <c, c>8\sustainOn <f a ees'>8\sustainOff | % m.13
  <d, d>8\sustainOn <f bes d'>8\sustainOff <f,, f,>8\sustainOn <a c' f'>8\sustainOff <ges,, ges,>8\sustainOn <ges bes des' e'!>8\sustainOff | % m.14

  % System 4 (m. 15-16)
  <f,, f,>8\sustainOn f8([ <bes d' f'>8 f8)]\sustainOff <f,, f,>8\sustainOn <f c' ees'>8\sustainOff | % m.15
  <bes,, bes,>8 <bes d'>8([ f8 <bes d'>8)] <d, d>8 <d a d'>8 | % m.16

  % System 5 (m. 17-18)
  <g,, g,>8 g8([ <bes d'>8 g8)] <c, c>8[ <fis a d'>8] | % m.17
  <g, g>8[ <g bes d'>8] <ees, ees>8[ <a c' ees'>8] <cis, cis>8[ <g bes e'!>8] | % m.18

  % Page 11, System 1 (m. 19-20)
  <d, d>8 a8([ <d' fis'>8 a8)] <g, g>8[ <g bes d'>8] | % m.19
  <fis, fis>8[ <a c' ees'>8] <g, g>8[ <bes d' g'>8] <d, d>8[ <a c' d' fis'>8] | % m.20

  % System 2 (m. 21-22)
  <g, g>8[ <bes d' g'>8] <c, c>8 g8([ <bes c' e'!>8 g8)] | % m.21
  <f, f>8[\sustainOn <a c' f'>8]\sustainOff <bes,, bes,>8\sustainOn bes8([ <d' f'>8 bes8)]\sustainOff | % m.22

  % System 3 (m. 23-24)
  <bes,, bes,>8[\sustainOn <bes d' g'>8]\sustainOff <c, c>8[\sustainOn <a c' f'>8]\sustainOff <c, c>8[\sustainOn <bes c' e'!>8]\sustainOff | % m.23
  <f,, f,>8\sustainOn f8([ <a c' f'>8 f8)]\sustainOff f,8[\sustainOn <a ees'? f'>8]\sustainOff | % m.24

  % System 4 (m. 25-26)
  <bes,, bes,>8\sustainOn f8([ <bes d'>8 f8)]\sustainOff <f,, f,>8\sustainOn <f a c' ees'>8\sustainOff | % m.25
  <bes,, bes,>8 f8([ <bes d'>8 f8)] <f,, f,>8 <g b! d' f'>8 | % m.26

  % System 5 (m. 27-28)
  <c, c>8 g8([ <c' ees'>8 g8)] <f,, f,>8 <g b! d' f'>8 | % m.27
  <c, c>8 g8([ <c' ees'>8 g8)] <aes,, aes,>8 <f aes bes? d'>8 | % m.28

  % Page 12, System 1 (m. 29-30)
  <g, g>8\sustainOn <g bes ees'>8\sustainOff <f, f>8\sustainOn <f bes d'>8\sustainOff <ees, ees>8\sustainOn <f a c' ees'>8\sustainOff | % m.29
  <d, d>8 <f bes d'>8 <f,, f,>8 <f a ees'>8 <ges,, ges,>8 <ges bes des' e'!>8 | % m.30

  % System 2 (m. 31-32)
  <f,, f,>8\sustainOn f8([ <bes d'! f'>8 f8)]\sustainOff <f,, f,>8\sustainOn <f a c' ees'>8\sustainOff | % m.31
  <bes,, bes,>8 <d f bes>8 <bes,, bes,>8 <ees ges a>8 <bes,, bes,>8 <d f aes>8 | % m.32

  % System 3 (m. 33-34)
  <bes,, bes,>8 <bes, ees>8 <bes,, bes,>8 <bes, c ees>8 <bes,, bes,>8 <bes, c ees>8 | % m.33
  <bes,, bes,>8 <d f bes d'>8 <bes,, bes,>8 <ees ges a c'>8 <bes,, bes,>8 <d f aes ces'>8 | % m.34

  % System 4 (m. 35-36)
  <bes,, bes,>8 <ees g! bes>8 <bes,, bes,>8 <ees ges bes>8 <bes,, bes,>8 <c ees f a>8 | % m.35
  <bes,, bes,>8 f8([ <bes d'>8 f8)] <f,, f,>8 <f c'>8 | % m.36

  % System 5 (m. 37-39)
  <bes,, bes,>8 f8([ <bes d'>8 f8)] <f,, f,>8 <f c'>8 | % m.37
  <bes,, bes,>8 f8([ <bes d'>8)] r8
  <<
    { f32 bes d f bes, d f, bes, }
    \\
    { bes,8 r8 }
  >> | % m.38
  <<
    { bes,8 r8 }
    \\
    { bes,,8_\markup { \italic "8" } r8 }
  >>
  <bes, f bes d'>8\arpeggio\staccatissimo r8 r4 \bar "|." | % m.39
}

\score {
  \new PianoStaff <<
    \new Staff = "upper" \upper
    \new Staff = "lower" \lower
  >>
  \layout {}
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "upper" \upper
      \new Staff = "lower" \lower
    >>
  }
  \midi {
    \tempo 4 = 76
  }
}
