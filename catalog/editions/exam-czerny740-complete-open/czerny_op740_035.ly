\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 35"
  subtitle = "Changing the Fingers on one and the same Key"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key f \major
  \time 2/4
  \tempo "Molto Allegro." 4 = 120

  % m.1 - p.7 sys1
  \tuplet 6/4 { c''16\p( c'' c'' c'' a'' c'') }
  \tuplet 6/4 { f''16( f'' f'' f'' c''' f'') } | % m.1
  \omit TupletNumber
  \omit TupletBracket
  \ottava #1
  \tuplet 6/4 { bes''16\< bes'' bes'' bes'' g''' bes'' }
  \tuplet 6/4 { e'''16 e''' e''' e''' bes''' e'''\! } | % m.2
  \tuplet 6/4 { g'''16\< g''' g''' g''' c'''' g''' }
  \tuplet 6/4 { e'''16 e''' e''' e''' bes''' e'''\! } | % m.3

  % m.4-7 - p.7 sys2
  \tuplet 6/4 { c'''16 c''' c''' c''' a''' c''' }
  \tuplet 6/4 { a''16 a'' a'' a'' f''' a'' } | % m.4
  \tuplet 6/4 { d'''16\< d''' d''' d''' d'''' d''' }
  \tuplet 6/4 { f'''16 f''' f''' f''' f'''' f'''\! } | % m.5
  \tuplet 6/4 { c'''16\> c''' c''' c''' c'''' c'''\! }
  \tuplet 6/4 { b''!16 c''' d''' c''' a'' f'' } | % m.6
  \tuplet 6/4 { e''16 e'' e'' e'' e''' e'' }
  \tuplet 6/4 { f''16 f'' f'' f'' f''' f'' } | % m.7

  % m.8-11 - p.7 sys3
  \tuplet 6/4 { g''16 g'' g'' g'' g''' g'' }
  \tuplet 6/4 { bes''16 c''' bes'' a'' g'' e'' } | % m.8
  \tuplet 6/4 { c''16 c'' c'' c'' a'' c'' }
  \tuplet 6/4 { f''16 f'' f'' f'' c''' f'' } | % m.9
  \tuplet 6/4 { bes''16\< bes'' bes'' bes'' g''' bes'' }
  \tuplet 6/4 { e'''16 e''' e''' e''' bes''' e'''\! } | % m.10
  \tuplet 6/4 { g'''16\< g''' g''' g''' c'''' g''' }
  \tuplet 6/4 { e'''16 e''' e''' e''' bes''' e'''\! } | % m.11

  % m.12-15 - p.7 sys4
  \tuplet 6/4 { c'''16 c''' c''' c''' a''' c''' }
  \tuplet 6/4 { a''16 a'' a'' a'' f''' a'' } | % m.12
  \tuplet 6/4 { d'''16_\markup { \italic "cresc." } d''' d''' d''' d'''' d''' }
  \tuplet 6/4 { e'''16 e''' e''' e''' e'''' e''' } | % m.13
  \tuplet 6/4 { f'''16 f''' f''' f''' f'''' f''' }
  \tuplet 6/4 { a''16 a'' a'' a'' f''' a'' } | % m.14
  \tuplet 6/4 { c'''16_\markup { \italic "dimin." } c''' c''' c''' a''' c''' }
  \tuplet 6/4 { bes''16 bes'' bes'' bes'' g''' bes'' } \ottava #0 | % m.15

  % m.16-19 - p.7 sys5
  \tuplet 6/4 { f''16\p f'' f'' f'' f''' c''' }
  \tuplet 6/4 { a''16 f'' c'' a' c'' f' } | % m.16
  \tuplet 3/2 { g'16 g' g' } \tuplet 3/2 { a'16 a' a' }
  \tuplet 3/2 { b'!16 b' b' } \tuplet 3/2 { c''16 c'' c'' } | % m.17
  \tuplet 3/2 { d''16_\markup { \italic "cresc." } d'' d'' } \tuplet 3/2 { e''16 e'' e'' }
  \tuplet 3/2 { f''16 f'' f'' } \tuplet 3/2 { g''16 g'' g'' } | % m.18
  \tuplet 3/2 { a''16 a'' a'' } \tuplet 3/2 { b''!16 b'' b'' }
  \tuplet 3/2 { c'''16 c''' c''' } \tuplet 3/2 { d'''16 d''' d''' } | % m.19

  % m.20-23 - p.8 sys1
  \tuplet 3/2 { e'''16\sf e''' e''' } \tuplet 3/2 { e'''16 e''' e''' }
  \tuplet 3/2 { f'''16 f''' f''' } \tuplet 3/2 { e'''16 e''' e''' } | % m.20
  \tuplet 3/2 { d'''16_\markup { \italic "dimin." } d''' d''' } \tuplet 3/2 { c'''16 c''' c''' }
  \tuplet 3/2 { b''!16 b'' b'' } \tuplet 3/2 { a''16 a'' a'' } | % m.21
  \tuplet 6/4 { g''16 g'' g'' g'' e''' g'' }
  \tuplet 6/4 { a''16 a'' a'' a'' f''' a'' } | % m.22
  \tuplet 6/4 { f''16 f'' f'' f'' d''' f'' }
  \tuplet 6/4 { g''16 g'' g'' g'' d''' g'' } | % m.23

  % m.24-27 - p.8 sys2
  \tuplet 6/4 { c''16 c'' c'' c'' c''' g'' }
  \tuplet 6/4 { e'''16 c''' g'' e'' c'' g' } | % m.24
  \tuplet 3/2 { g''16 g'' g'' } \tuplet 3/2 { a''16 a'' a'' }
  \tuplet 3/2 { b''!16 b'' b'' } \tuplet 3/2 { c'''16 c''' c''' } | % m.25
  \tuplet 3/2 { d'''16_\markup { \italic "cresc." } d''' d''' } \tuplet 3/2 { e'''16 e''' e''' }
  \tuplet 3/2 { f'''16 f''' f''' } \tuplet 3/2 { g'''16 g''' g''' } | % m.26
  \ottava #1
  \tuplet 3/2 { a'''16 a''' a''' } \tuplet 3/2 { b'''!16 b''' b''' }
  \tuplet 3/2 { c''''16 c'''' c'''' } \tuplet 3/2 { d''''16 d'''' d'''' } | % m.27

  % m.28-31 - p.8 sys3
  \tuplet 3/2 { e''''16\f\> e'''' e'''' } \tuplet 3/2 { e''''16 e'''' e'''' }
  \tuplet 3/2 { e''''16 e'''' e'''' } \tuplet 3/2 { e''''16 e'''' e''''\! } | % m.28
  \tuplet 3/2 { d''''16_\markup { \italic "dimin." } d'''' d'''' } \tuplet 3/2 { c''''16 c'''' c'''' }
  \tuplet 3/2 { b'''!16 b''' b''' } \tuplet 3/2 { a'''16 a''' a''' } | % m.29
  \tuplet 6/4 { g'''16\p g''' g''' g''' e'''' g''' }
  \tuplet 6/4 { e'''16 e''' e''' e''' c'''' e''' } | % m.30
  \tuplet 6/4 { f'''16 f''' f''' f''' d'''' f''' }
  \tuplet 6/4 { b''!16 b'' b'' b'' b'''! b'' } | % m.31

  % m.32-35 - p.8 sys4
  \tuplet 6/4 { c'''16 c''' c''' c''' c'''' c''' }
  \tuplet 3/2 { c'''16_\markup { \italic "dolce." } c''' a''' } \tuplet 3/2 { c'''16 c''' a''' } | % m.32
  \tuplet 3/2 { c'''16 c''' g''' } \tuplet 3/2 { c'''16 c''' g''' }
  \tuplet 3/2 { c'''16 c''' f''' } \tuplet 3/2 { c'''16 c''' f''' } | % m.33
  \tuplet 3/2 { c'''16 c''' e''' } \tuplet 3/2 { c'''16 c''' e''' }
  \tuplet 3/2 { c'''16 c''' a''' } \tuplet 3/2 { c'''16 c''' a''' } | % m.34
  \tuplet 3/2 { c'''16 c''' g''' } \tuplet 3/2 { c'''16 c''' g''' }
  \tuplet 3/2 { c'''16 c''' f''' } \tuplet 3/2 { c'''16 c''' f''' } | % m.35

  % m.36-39 - p.8 sys5
  \tuplet 3/2 { c'''16 c''' e''' } \tuplet 3/2 { c'''16 c''' e''' }
  \tuplet 3/2 { c'''16 c''' f''' } \tuplet 3/2 { c'''16 c''' f''' } | % m.36
  \tuplet 3/2 { c'''16_\markup { \italic "cresc." } c''' g''' } \tuplet 3/2 { c'''16 c''' g''' }
  \tuplet 3/2 { c'''16 c''' a''' } \tuplet 3/2 { c'''16 c''' a''' } | % m.37
  \tuplet 6/4 { c'''16\sf c''' a''' f''' c'''' bes''' }
  \tuplet 6/4 { a'''16 g''' f''' e''' d''' c''' } \ottava #0 | % m.38
  \tuplet 6/4 { bes''16_\markup { \italic "dimin." } a'' g'' f'' e'' d'' }
  \tuplet 6/4 { c''16 bes' a' f' g' e' } | % m.39

  % m.40-43 - p.9 sys1
  \tuplet 6/4 { c''16 c'' c'' c'' a'' c'' }
  \tuplet 6/4 { f''16 f'' f'' f'' c''' f'' } | % m.40
  \ottava #1
  \tuplet 6/4 { bes''16 bes'' bes'' bes'' g''' bes'' }
  \tuplet 6/4 { e'''16 e''' e''' e''' bes''' e''' } | % m.41
  \tuplet 6/4 { g'''16 g''' g''' g''' c'''' g''' }
  \tuplet 6/4 { e'''16 e''' e''' e''' bes''' e''' } | % m.42
  \tuplet 6/4 { c'''16 c''' c''' c''' a''' c''' }
  \tuplet 6/4 { a''16 a'' a'' a'' f''' a'' } | % m.43

  % m.44-47 - p.9 sys2
  \tuplet 6/4 { d'''16_\markup { \italic "cresc." } d''' d''' d''' d'''' d''' }
  \tuplet 6/4 { f'''16 f''' f''' f''' f'''' f''' } | % m.44
  \tuplet 6/4 { c'''16 c''' c''' c''' c'''' c''' }
  \tuplet 6/4 { d'''16 d''' d''' d''' d'''' d''' } | % m.45
  \tuplet 6/4 { a''16\p a'' a'' a'' a''' a'' }
  \tuplet 6/4 { c'''16 c''' c''' c''' c'''' c''' } | % m.46
  \tuplet 6/4 { bes''16 bes'' bes'' bes'' g''' bes'' }
  \tuplet 6/4 { c'''16 c''' c''' c''' c'''' c''' } \ottava #0 | % m.47

  % m.48-51 - p.9 sys3
  \tuplet 6/4 { f''16_\markup { \italic "cresc." } f'' f'' f'' f''' f'' }
  \tuplet 3/2 { c''16 c'' c'' } \tuplet 3/2 { d''16 d'' d'' } | % m.48
  \tuplet 3/2 { e''16 e'' e'' } \tuplet 3/2 { f''16 f'' f'' }
  \tuplet 3/2 { g''16 g'' g'' } \tuplet 3/2 { a''16 a'' a'' } | % m.49
  \tuplet 3/2 { f''16 f'' f'' } \tuplet 3/2 { a''16 a'' a'' }
  \tuplet 3/2 { c'''16 c''' c''' } \tuplet 3/2 { d'''16 d''' d''' } | % m.50
  \ottava #1
  \tuplet 3/2 { e'''16 e''' e''' } \tuplet 3/2 { f'''16 f''' f''' }
  \tuplet 3/2 { g'''16 g''' g''' } \tuplet 3/2 { a'''16 a''' a''' } | % m.51

  % m.52-55 - p.9 sys4
  \tuplet 6/4 { f'''16\f f''' f''' f''' f'''' f''' }
  \tuplet 6/4 { e'''16 e''' e''' e''' e'''' e''' } | % m.52
  \tuplet 6/4 { d'''16_\markup { \italic "dimin." } d''' d''' d''' d'''' d''' }
  \tuplet 6/4 { c'''16 c''' c''' c''' c'''' c''' } | % m.53
  \tuplet 6/4 { bes''16\p bes'' bes'' bes'' bes''' bes'' }
  \tuplet 6/4 { g''16 g'' g'' g'' g''' g'' } | % m.54
  \tuplet 6/4 { c'''16 c''' c''' c''' c'''' c''' }
  \ottava #0
  \tuplet 6/4 { e''16 e'' e'' e'' e''' e'' } | % m.55

  % m.56-59 - p.9 sys5
  \tuplet 6/4 { f''16\p f'' f'' f'' f''' f'' }
  \tuplet 3/2 { c''16 c'' c'' } \tuplet 3/2 { d''16 d'' d'' } | % m.56
  \tuplet 3/2 { e''16 e'' e'' } \tuplet 3/2 { f''16 f'' f'' }
  \tuplet 3/2 { g''16 g'' g'' } \tuplet 3/2 { a''16 a'' a'' } | % m.57
  \ottava #1
  \tuplet 6/4 { a''16_\markup { \italic "cresc." } a'' a'' a'' a''' a'' }
  \tuplet 3/2 { c'''16 c''' c''' } \tuplet 3/2 { d'''16 d''' d''' } | % m.58
  \tuplet 3/2 { e'''16 e''' e''' } \tuplet 3/2 { f'''16 f''' f''' }
  \tuplet 3/2 { g'''16 g''' g''' } \tuplet 3/2 { a'''16 a''' a''' } | % m.59

  % m.60-63 - p.9 sys6
  \tuplet 6/4 { a'''16\f a''' a''' a''' a'''' a''' }
  \tuplet 6/4 { g'''16 g''' g''' g''' g'''' g''' } | % m.60
  \tuplet 6/4 { f'''16 f''' f''' f''' f'''' f''' }
  \tuplet 6/4 { d'''16 d''' d''' d''' d'''' d''' } | % m.61
  \tuplet 6/4 { c'''16 c''' c''' c''' c'''' c''' }
  \tuplet 6/4 { a''16 a'' a'' a'' a''' a'' } | % m.62
  \tuplet 6/4 { c'''16 c''' c''' c''' c'''' c''' }
  \tuplet 6/4 { g''16 g'' g'' g'' g''' e''' } | % m.63

  % m.64-67 - p.9 sys7
  \tuplet 6/4 { f'''16\ff f''' f''' f''' f'''' f''' }
  \tuplet 6/4 { c'''16 c''' c''' c''' c'''' c''' } \ottava #0 | % m.64
  \tuplet 6/4 { f''16 f'' f'' f'' f''' f'' }
  \tuplet 6/4 { c''16 c'' c'' c'' c''' c'' } | % m.65
  \tuplet 6/4 { f'16 f' f' f'' c'' a' }
  \tuplet 6/4 { f'16 c' a \change Staff = "lower" \stemUp f c a, } \change Staff = "upper" \stemNeutral | % m.66
  R2 \bar "|." | % m.67
}

lower = {
  \clef bass
  \key f \major
  \time 2/4

  % m.1-3 - p.7 sys1
  f8 \clef treble <f' a'>8-. c'8-. <f' a'>8-. \clef bass | % m.1
  e8 \clef treble <g' bes'>8-. c'8-. <g' bes'>8-. \clef bass | % m.2
  c8 \clef treble <e' bes'>8-. c'8-. <e' bes'>8-. | % m.3

  % m.4-7 - p.7 sys2
  f8-. <f' a'>8-. c'8-. <f' a'>8-. | % m.4
  bes8-. <bes' d''>8-. f'8-. <bes' d''>8-. | % m.5
  a8-. <a' c''>8-. f'8-. <a' c''>8-. | % m.6
  g8-. <bes c' g'>8-. \clef bass f8-. <a c' f'>8-. | % m.7

  % m.8-11 - p.7 sys3
  << { <c e>2 } \\ { c8( c'8 g8 c'8) } >> | % m.8
  f8 \clef treble <f' a'>8-. c'8-. <f' a'>8-. \clef bass | % m.9
  e8 \clef treble <g' bes'>8-. c'8-. <g' bes'>8-. \clef bass | % m.10
  c8 \clef treble <e' bes'>8-. c'8-. <e' bes'>8-. | % m.11

  % m.12-15 - p.7 sys4
  f8-. <f' a'>8-. c'8-. <f' a'>8-. \clef bass | % m.12
  bes,8-. <f bes d'>8-. bes,8-. <e g des'>8-. | % m.13
  a,8-. <f a c'>8-. b,!8-. <f aes d'>8-. | % m.14
  c8-. <f a! c'>8-. c8-. <e bes! c'>8-. | % m.15

  % m.16-19 - p.7 sys5
  << { <f a>2 } \\ { f8( c'8 f'8 c'8) } >> | % m.16
  c8-. <c' e'>8-. g8-. <c' e'>8-. | % m.17
  b,!8-. <d' f'>8-. g8-. <d' f'>8-. | % m.18
  g,8-. <d' f'>8-. g8-. <d' f'>8-. | % m.19

  % m.20-23 - p.8 sys1
  c8-. <c' e'>8-. g8-. <c' e'>8-. | % m.20
  <<
    {
      \stemDown
      f8^( <a d'>8 fis8 <c' ees'>8 | % m.21
      g8 <e'! g'>8 g8 <cis' e'>8 | % m.22
      g8 <d' f'>8 g8 <b! d'>8) | % m.23
      \stemNeutral
    }
    \new Voice {
      \voiceOne
      f4 fis4 | % m.21
      g4 g4 | % m.22
      s2 | % m.23
    }
  >>

  % m.24-27 - p.8 sys2
  c8-. <c' e'>8-. g8-. <c' e'>8-. | % m.24
  c8-. <c' e'>8-. g8-. <c' e'>8-. | % m.25
  b,!8-. <d' f'>8-. g8-. <d' f'>8-. | % m.26
  g,8-. <d' f'>8-. g8-. <d' f'>8-. | % m.27

  % m.28-31 - p.8 sys3
  <e, e>8\sustainOn <gis b! e'>8-. e8-. <gis b! e'>8-.\sustainOff | % m.28
  <f, f>8 <a c' f'>8 <fis, fis>8 <a c' ees'>8 | % m.29
  <g, g>8 g8( <c' e'!>8 g8) | % m.30
  g,8 g8( <d' f'>8 g8) | % m.31

  % m.32-35 - p.8 sys4
  <c e g c'>4 \clef treble <f' a'>8( c'8 | % m.32
  <e' bes'!>8 c'8 <f' a'>8 c'8) | % m.33
  <g' bes'>8( c'8 <f' a'>8 c'8 | % m.34
  <e' bes'>8 c'8 <f' a'>8 c'8) | % m.35

  % m.36-39 - p.8 sys5
  <g' bes'>8( c'8 <f' a'>8 c'8 | % m.36
  <e' g'>8 c'8 <ees' fis' a'>8 c'8) | % m.37
  <c' f'! a' c''>2 | % m.38
  R2 \clef bass | % m.39

  % m.40-43 - p.9 sys1
  <f, f>8\sustainOn a8( <c' f'>8 a8)\sustainOff | % m.40
  <e, e>8\sustainOn bes8( <c' g'>8 bes8)\sustainOff | % m.41
  <c, c>8 g8( <bes e'>8 g8) | % m.42
  <f, f>8 a8( <c' f'>8 a8) | % m.43

  % m.44-47 - p.9 sys2
  <bes,, bes,>8 f8( <bes d'>8 f8) | % m.44
  <a,, a,>8 <f c'>8 <bes,, bes,>8 <f bes d'>8 | % m.45
  <c, c>8 <c' f'>8( a8 <c' f'>8) | % m.46
  <c, c>8 <c' e'>8( g8 <c' e'>8) | % m.47

  % m.48-51 - p.9 sys3
  <f, f>8-. <a c' f'>8-. a,8-. <f a c'>8-. | % m.48
  bes,8-. <g bes c'>8-. c8-. <e bes c'>8-. | % m.49
  f,8-. <f a c'>8-. a,8-. <f a c'>8-. | % m.50
  bes,8-. <g bes c'>8-. c8-. <e bes c'>8-. | % m.51

  % m.52-55 - p.9 sys4
  d8-. <a d' f'>8-. a,8-. <g a cis'>8-. | % m.52
  bes,8 <f bes d'>8 fis,8 <c! ees a>8 | % m.53
  g,8 <d g>8 bes,8 <ees g bes>8 | % m.54
  c8 <f a c'>8 c8 <g bes c'>8 | % m.55

  % m.56-59 - p.9 sys5
  f,8 <f a c'>8 a,8 <f a c'>8 | % m.56
  bes,8 <g bes c'>8 c8 <e bes c'>8 | % m.57
  f,8 <f a c'>8 a,8 <f a c'>8 | % m.58
  bes,8 <g bes c'>8 c8 <e bes c'>8 | % m.59

  % m.60-63 - p.9 sys6
  cis8\sustainOn <a cis' e'>8 a,8 <e g cis'>8\sustainOff | % m.60
  bes,8 <f bes d'>8 b,!8 <f aes d'>8 | % m.61
  c8 <f a! c'>8 c8 <fis c' ees'>8 | % m.62
  c8 <g c' e'!>8 <c, c>8 <g bes c' e'>8 | % m.63

  % m.64-67 - p.9 sys7
  <f a c' f'>8 r8 \clef treble <c' f' a' c''>8 r8 \clef bass | % m.64
  <f a c' f'>8 r8 <c f a c'>8 r8 | % m.65
  <f, a, c f>8 r8 <f, f>8 \stemDown r8 \stemNeutral | % m.66
  <f,, f,>8\sf r8 r4 \bar "|." | % m.67
}

\score {
  \new PianoStaff <<
    \new Staff = "upper" \upper
    \new Staff = "lower" \lower
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "upper" \upper
      \new Staff = "lower" \lower
    >>
  }
  \midi {
    \tempo 4 = 120
  }
}
