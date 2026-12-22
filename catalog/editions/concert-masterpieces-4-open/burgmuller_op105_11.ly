\version "2.26.0"

\header {
  title = "Harpe du nord"
  subtitle = "12 Études brillantes et mélodiques, Op. 105, No. 11"
  composer = "Friedrich Burgmüller (1806-1874)"
  source = "IMSLP Public Domain (Op. 105)"
  tagline = ##f
}

global = {
  \key aes \major
  \time 4/4
  \tempo "Adagio" 4 = 72
}

trp = { \omit TupletNumber \omit TupletBracket }

rightUpper = {
  \global
  \clef treble
  % m. 1
  \oneVoice
  aes'32-3( f'-1 aes' f' aes' f' aes' f'
  aes' f' aes' f' aes' f' aes' f'
  aes' f' aes' f' aes' f' aes' f'
  aes' f' aes' f' aes' f' aes' f') |
  % m. 2
  g'32-2( f' g' f' g' f' g' f'
  g' f' g' f' g' f' g' f'
  g' f' g' f' g' f' g' f'
  g' f' g' f' g' f' g' f') |
  % m. 3
  aes'32-4->( f' aes' f' aes' f' aes' f'
  aes' f' aes' f' aes' f' aes' f'
  aes' e' aes' e' aes' e' aes' e'
  aes' e' aes' e' aes' e' aes' e') |
  % m. 4
  <g' bes'>32-> e' <g' bes'> e' <g' bes'> e' <g' bes'> e'
  <g' bes'> e' <g' bes'> e' <g' bes'> e' <g' bes'> e'
  bes' g' bes' g' bes' g' bes' g'
  bes' g' bes' g' bes' g' bes' g' |
  % m. 5
  aes'32-3( f'-1 aes' f' aes' f' aes' f'
  aes' f' aes' f' aes' f' aes' f'
  <aes' c''>32 f' <aes' c''> f' <aes' c''> f' <aes' c''> f'
  <aes' c''> f' <aes' c''> f' <aes' c''> f' <aes' c''> f') |
  % m. 6
  <aes' c''>32->( f' <aes' c''> f' <aes' c''> f' <aes' c''> f'
  <aes' c''> f' <aes' c''> f' <aes' c''> f' <aes' c''> f'
  <g' bes'>32 f' <g' bes'> f' <g' bes'> f' <g' bes'> f'
  <g' bes'> f' <g' bes'> f' <g' bes'> f' <g' bes'> f') |
  % m. 7
  <f' aes'>32->( e' <f' aes'> e' <f' aes'> e' <f' aes'> e'
  <f' aes'> e' <f' aes'> e' <f' aes'> e' <f' aes'> e'
  <f' g'>32 e' <f' g'> e' <f' g'> e' <f' g'> e'
  <f' g'> e' <f' g'> e' <f' g'> e' <f' g'> e') |
  % m. 8 (free cadenza measure: 7/4 with hidden time signature)
  \set Timing.measureLength = #(ly:make-moment 7/4)
  <ees' g' bes'>4 r4\fermata r8
  \change Staff = "left" g,32( bes, \change Staff = "right"
  des' ees' g'-1 bes' des'' ees'' g'' bes'' des''' ees'''
  \ottava #1 g'''-1 bes'''-2 des''''-3 f'''' ees''''8-.) \ottava #0
  r4\fermata ees'4-2( |
  % m. 9 (Cantabile)
  \set Timing.measureLength = #(ly:make-moment 4/4)
  \voiceOne
  c''4-5) bes'8-4 aes'8-3 aes'4-5 bes'8-3 c''8-4 |
  % m. 10
  ees''4-> des''8. c''16 c''4~-5 c''8 aes'8-2 |
  % m. 11
  c''4-> bes'8-4 aes'8-3 aes'4-5 bes'8-4 c''8-3 |
  % m. 12
  des''4-5 d''8.-4 f''16-5 ees''4~-4 ees''8 g''8 |
  % m. 13
  g''4 f''8-4 ees''8-3 ees''4-5 ees''8-3 f''8-4 |
  % m. 14
  g''4-> f''8-4 ees''8-3 ees''4-5 ees''8-3 f''8-4 |
  % m. 15
  ees''4-5 ees''8-5 f''16-2 g''16 f''4-5 ees''8-4 bes'8-1 |
  % m. 16
  \trp
  aes'2-5~ \tuplet 3/2 { aes'16 c'-1 ees' } \tuplet 3/2 { d' ees' e' }
  \tuplet 3/2 { f' ges'-1 g' } \tuplet 3/2 { aes' c'' bes' } |
  % m. 17
  ees''4-5 ees''8-2 f''8-4 g''4-5 f''8-4 ees''8-3 |
  % m. 18
  f''4->-5 d''8-4 c''8-3 d''4->-5 c''8-4 bes'8 |
  % m. 19
  ees''4-5 ees''8-2 f''8-4 g''4-5 f''8-5 ees''8-4 |
  % m. 20
  f''4->-5 d''8-4 c''8-3 d''4->-5 c''8-4 bes'8 |
  % m. 21
  c''4-5 c''8-3 f''8-> ees''4-5 d''8-4 f''8-5 |
  % m. 22
  aes''4-> f''8-3 a''8-4 g''4-> f''8-4 ees''8 |
  % m. 23
  ees''4-5 g''8-5 ees''8 d''4->-5 d''8-5 c''8-3 |
  % m. 24
  ees''4-5 e''8-4 des''8-3 c''4->-5 bes'8-2 aes'8 |
  % m. 25
  \trp
  ees''4-5 ees''8-4 \tuplet 3/2 { d''16-3 f'-1 a'-4 } d''4.->-5 c''8-3 |
  % m. 26 (a tempo / agitato)
  \oneVoice
  \trp
  \tuplet 3/2 { ees'16(-1 d' ees') } f'8->
  \tuplet 3/2 { ees'16(-2 d' ees') } f'8->
  \tuplet 3/2 { ees'16( d' ees') } f'8->
  \tuplet 3/2 { ees'16( d' ees') } f'8-> |
  % m. 27
  \tuplet 3/2 { ees'16( d' ees') } fes'8
  \tuplet 3/2 { f'16(-2 e' f') } ges'8
  \tuplet 3/2 { g'16(-1 bes'-4 aes'-3) } aes'8-2
  \tuplet 3/2 { f'16(-1 aes'-3 g'-2) } ges'8-1 |
  % m. 28
  f'8-.
  \tuplet 3/2 { aes'16(-1 c''-2 ees''-3 }
  \tuplet 3/2 { f''-4 a''-1 c''' }
  \tuplet 3/2 { ees'''-3 f''' ees''' }
  \tuplet 3/2 { des''' bes'' a''-1 }
  \tuplet 3/2 { f''-4 ees'' c'' }
  \tuplet 3/2 { aes' f'-2 g'-1 }
  \tuplet 3/2 { aes'-. bes'-. c''-.) } |
  % m. 29 (a tempo)
  \voiceOne
  c''4-5 bes'8-4 aes'8-3 aes'4-5 bes'8-3 c''8-4 |
  % m. 30
  ees''4-> des''8. c''16 c''4~-5 c''8 aes'8-2 |
  % m. 31
  c''4-> bes'8-4 aes'8-3 aes'4-5 bes'8-4 c''8-3 |
  % m. 32
  des''4-5 d''8.-4 f''16-5 ees''4-4 r8 aes''8-2 |
  % m. 33
  ees''4->-5 des''8-4 c''8-3 c''4->-5 c''8-4 des''8-2 |
  % m. 34
  \trp
  c'''4-- bes''8-5 aes''8-4 g''8-3 \tuplet 3/2 { f''16 c''-1 ees''-4 }
  \tuplet 3/2 { d''16-3 aes'-1 g'-2 } \tuplet 3/2 { aes'16-1 c'' bes' } |
  % m. 35 (a tempo)
  c''4-5 bes'8-3 aes'8 aes'4-> bes'8 c''8-4 |
  % m. 36
  aes'4 r8 f''8-5 bes'4-> bes'8 c''8-4 |
  % m. 37
  aes'4~ aes'8 \tuplet 3/2 { c''16-2 f''-5 ees''-4 } c''4 bes'8 aes'8-4 |
  % m. 38
  \oneVoice
  c''8
  \tuplet 3/2 { ees'16(-2 c'-1 ees' }
  \tuplet 3/2 { aes' c''-1 ees'' }
  \tuplet 3/2 { aes'' c'''-1 ees''' }
  \tuplet 3/2 { aes''' ees''' c''' }
  \tuplet 3/2 { aes''-4 ees'' c'' }
  \tuplet 3/2 { aes'-4 ees' c') }
  r8 |
  % m. 39
  r1\fermata \bar "|."
}

rightLower = {
  \global
  \clef treble
  % m. 1-8: single-voice sections
  s1 * 7 |
  s4 * 7 |
  % m. 9
  \voiceTwo
  r8 \tuplet 3/2 { aes'16( ees' c') } r4
  \trp
  r8 \tuplet 3/2 { g'16( ees' bes) } r4 |
  % m. 10
  r8 \tuplet 3/2 { c''16( aes' f') } r4
  r8 \tuplet 3/2 { aes'16( ees' c') } r4 |
  % m. 11
  r8 \tuplet 3/2 { aes'16( ees' c') } r4
  r8 \tuplet 3/2 { g'16( ees' bes) } r4 |
  % m. 12
  r8 \tuplet 3/2 { aes'16( ees' c') } r4
  r8 \tuplet 3/2 { aes'16( ees' c') } r4 |
  % m. 13
  r8 \tuplet 3/2 { c''16( aes' ees') } r4
  r8 \tuplet 3/2 { b'16( g' d') } r4 |
  % m. 14
  r8 \tuplet 3/2 { c''16( aes' ees') } r4
  r8 \tuplet 3/2 { c''16( aes' ees') } r4 |
  % m. 15
  r8 \tuplet 3/2 { bes'16( g' ees') } r4
  r8 \tuplet 3/2 { bes'16( g' ees') } r4 |
  % m. 16
  r8 \tuplet 3/2 { aes'16( ees' c') } r4 s2 |
  % m. 17
  r8 \tuplet 3/2 { bes'16( g' ees') } r4
  r8 \tuplet 3/2 { c''16( aes' ees') } r4 |
  % m. 18
  r8 \tuplet 3/2 { bes'16( g' ees') } r4
  r8 \tuplet 3/2 { bes'16( g' e') } r4 |
  % m. 19
  r8 \tuplet 3/2 { bes'16( g' ees') } r4
  r8 \tuplet 3/2 { c''16( aes' ees') } r4 |
  % m. 20
  r8 \tuplet 3/2 { bes'16( g' ees') } r4
  r8 \tuplet 3/2 { a'16( f' c') } r4 |
  % m. 21
  r8 \tuplet 3/2 { aes'16( ees' c') } r4
  r8 \tuplet 3/2 { des''16( bes' f') } r4 |
  % m. 22
  r8 \tuplet 3/2 { des''16( bes' f') } r4
  r8 \tuplet 3/2 { c''16( aes' ees') } r4 |
  % m. 23
  r8 \tuplet 3/2 { c''16( aes' ees') } r4
  r8 \tuplet 3/2 { bes'16( g' ees') } r4 |
  % m. 24
  r8 \tuplet 3/2 { aes'16( ees' c') } r4
  r8 \tuplet 3/2 { g'16( ees' bes) } r4 |
  % m. 25
  r8 \tuplet 3/2 { aes'16( ees' c') } r4
  r8 \tuplet 3/2 { g'16( ees' bes) } r4 |
  % m. 26-28: single-voice
  s1 * 3 |
  % m. 29
  r8 \tuplet 3/2 { aes'16( ees' c') } r4
  r8 \tuplet 3/2 { g'16( ees' bes) } r4 |
  % m. 30
  r8 \tuplet 3/2 { c''16( aes' f') } r4
  r8 \tuplet 3/2 { aes'16( ees' c') } r4 |
  % m. 31
  r8 \tuplet 3/2 { aes'16( ees' c') } r4
  r8 \tuplet 3/2 { g'16( ees' bes) } r4 |
  % m. 32
  r8 \tuplet 3/2 { aes'16( ees' c') } r4
  r8 \tuplet 3/2 { aes'16( ees' c') } r4 |
  % m. 33
  r8 \tuplet 3/2 { aes'16( ees' c') } r4
  r8 \tuplet 3/2 { aes'16( ees' c') } r4 |
  % m. 34
  r8 \tuplet 3/2 { c''16( aes' ees') } r4 s2 |
  % m. 35
  r8 \tuplet 3/2 { aes'16( ees' c') } r4
  r8 \tuplet 3/2 { g'16( ees' bes) } r4 |
  % m. 36
  r8 \tuplet 3/2 { aes'16( ees' c') } r4
  r8 \tuplet 3/2 { aes'16( ees' c') } r4 |
  % m. 37
  r8 \tuplet 3/2 { aes'16( ees' c') } r4
  r8 \tuplet 3/2 { aes'16( ees' c') } r4 |
  % m. 38-39: single-voice
  s1 * 2 |
}

left = {
  \global
  \clef bass
  % m. 1
  f32-5\sustainOn( c'-1 f c' f c' f c'
  f c' f c' f c' f c'
  f c' f c' f c' f c'
  f c' f c' f c' f c')\sustainOff |
  % m. 2
  bes32-3\sustainOn( des'-2 bes des' bes des' bes des'
  bes des' bes des' bes des' bes des'
  bes des' bes des' bes des' bes des'
  bes des' bes des' bes des' bes des')\sustainOff |
  % m. 3
  g32-5->\sustainOn( des'-2 g des' g des' g des'
  g des' g des' g des' g des'\sustainOff
  g-5\sustainOn c'-1 g-4 c'-1 g c' g c'
  g c' g c' g c' g c')\sustainOff |
  % m. 4
  g32->\sustainOn( c' g c' g c' g c'
  g c' g c' g c' g c'
  g c' g c' g c' g c'
  g c' g-4 c' g c' g c')\sustainOff |
  % m. 5
  <f des'>2\sustainOn-> <bes, bes>4-> <f, f>8-> <ees, ees>8->\sustainOff |
  % m. 6
  <bes,, bes,>2.\sustainOn-> <des, des>4\sustainOff |
  % m. 7
  <g, g>2\sustainOn( <c, c>4 <c, c>4)\sustainOff |
  % m. 8
  <ees, ees>4\sustainOn ees,4\fermata~ ees,32( g, bes, ees)
  s2 s8\sustainOff
  r4\fermata r4 |
  % m. 9
  <aes,, aes,>8\sustainOn r8 \tuplet 3/2 { ees16-4( aes c' } ees8)\sustainOff
  \trp
  <aes,, aes,>8\sustainOn r8 \tuplet 3/2 { ees16( aes c' } ees8)\sustainOff |
  % m. 10
  <ees,, ees,>8\sustainOn r8 \tuplet 3/2 { g16-3( bes-2 ees' } g8)\sustainOff
  <aes,, aes,>8\sustainOn r8 \tuplet 3/2 { ees16-4( aes c' } ees8)\sustainOff |
  % m. 11
  <c, c>8 r8 \tuplet 3/2 { ees16-3( aes c' } ees8)
  <aes,, aes,>8 r8 \tuplet 3/2 { ees16-4( aes c' } ees8) |
  % m. 12
  <c, c>8 r8 \tuplet 3/2 { fis16-4( a ees' } c8)
  <c, c>8 r8 \tuplet 3/2 { aes16-4( c' f' } c8) |
  % m. 13
  <aes,, aes,>8 r8 \tuplet 3/2 { ees16-3( aes c' } ees8)
  <g,, g,>8-> r8 \tuplet 3/2 { g16-3( b d' } g8) |
  % m. 14
  <aes,, aes,>8 r8 \tuplet 3/2 { ees16-4( aes c' } ees8)
  <c, c>8 r8 \tuplet 3/2 { ees16-3( aes c' } ees8) |
  % m. 15
  <ees, ees>8 r8 \tuplet 3/2 { g16-3( bes ees' } g8)
  <ees, ees>8 r8 \tuplet 3/2 { g16-3( bes ees' } g8) |
  % m. 16
  <aes,, aes,>8 r8 \tuplet 3/2 { ees16-4( aes c' } \tuplet 3/2 { bes,-5 ees-3 bes } aes,8) r8 r4 |
  % m. 17
  <ees, ees>8\sustainOn r8 \tuplet 3/2 { g16-3( bes ees' } g8)\sustainOff
  <aes,, aes,>8\sustainOn r8 \tuplet 3/2 { ees16( aes c' } ees8)\sustainOff |
  % m. 18
  <ees, ees>8 r8 \tuplet 3/2 { g16-3( bes d' } g8)
  <f,, f,>8 r8 \tuplet 3/2 { f16( a c' } f8) |
  % m. 19
  <ees, ees>8 r8 \tuplet 3/2 { g16( bes ees' } g8)
  <aes,, aes,>8 r8 \tuplet 3/2 { ees16( aes c' } ees8) |
  % m. 20
  <ees, ees>8 r8 \tuplet 3/2 { g16-3( bes d' } g8)
  <f,, f,>8 r8 \tuplet 3/2 { f16( a c' } f8) |
  % m. 21
  <aes,, aes,>8 r8 \tuplet 3/2 { ees16( aes c' } ees8)
  <ees, ees>8 r8 \tuplet 3/2 { bes16-3( des' e' } g8) |
  % m. 22
  <ees, ees>8 r8 \tuplet 3/2 { bes16-3( des' e' } g8)
  <aes,, aes,>8 r8 \tuplet 3/2 { ees16( aes c' } ees8) |
  % m. 23
  <aes,, aes,>8 r8 \tuplet 3/2 { ees16-4( aes c' } ees8)
  <ees, ees>8 r8 \tuplet 3/2 { g16-3( bes des' } g8) |
  % m. 24
  <aes,, aes,>8 r8 \tuplet 3/2 { ees16-3( aes c' } ees8)
  <ees, ees>8 r8 \tuplet 3/2 { g16-3( bes ees' } g8) |
  % m. 25
  <aes,, aes,>8 r8 \tuplet 3/2 { ees16( aes c' } ees8)
  <ees, ees>8 r8 \tuplet 3/2 { g16( bes ees' } g8) |
  % m. 26
  <ees, ees>8
  \tuplet 3/2 { c'16(-2 des' c') } bes8-.
  \tuplet 3/2 { c'16( des' c') } bes8-.
  \tuplet 3/2 { c'16( des' c') } bes8-.
  \tuplet 3/2 { c'16( des' c') } |
  % m. 27
  <bes, bes>8(
  <ges bes des'>8-4 <f aes des'>8-5 <fes aes des'>8-4
  <ees ges des'>8-5 <ees g c'>8-4 <d f c'>8-5 <des f c'>8-4) |
  % m. 28
  <ees f a c'>8-.-3 r8 <ees f a c'>2-> r4 |
  % m. 29 (a tempo)
  <aes,, aes,>8\sustainOn r8 \tuplet 3/2 { ees16-4( aes c' } ees8)\sustainOff
  <aes,, aes,>8 r8 \tuplet 3/2 { ees16( aes c' } ees8) |
  % m. 30
  <ees,, ees,>8 r8 \tuplet 3/2 { g16-3( bes-2 ees' } g8)
  <aes,, aes,>8 r8 \tuplet 3/2 { ees16-4( aes c' } ees8) |
  % m. 31
  <c, c>8 r8 \tuplet 3/2 { ees16-3( aes c' } ees8)
  <aes,, aes,>8 r8 \tuplet 3/2 { ees16-4( aes c' } ees8) |
  % m. 32
  <c, c>8 r8 \tuplet 3/2 { fis16-4( a ees' } c8)
  <c, c>8 r8 \tuplet 3/2 { ees16-3( aes c' } ees8) |
  % m. 33
  <aes,, aes,>8 r8 \tuplet 3/2 { ees16-3( aes c' } ees8)
  <aes,, aes,>8 r8 \tuplet 3/2 { ees16-3( aes c' } ees8) |
  % m. 34
  <aes,, aes,>8 r8 \tuplet 3/2 { ees16-3( aes c' } ees8)
  <f,, f,>8 << { \voiceOne a8-1( b8-2 c'8-1) } \\ { \voiceTwo d4. } >> |
  % m. 35 (a tempo)
  <aes,, aes,>8 r8 \tuplet 3/2 { ees16-4( aes c' } ees8)
  <aes,, aes,>8 r8 \tuplet 3/2 { ees16-3( aes c' } ees8) |
  % m. 36
  <aes,, aes,>8 r8 \tuplet 3/2 { ees16-4( aes c' } ees8)
  <aes,, aes,>8 r8 \tuplet 3/2 { ees16-3( aes c' } ees8) |
  % m. 37
  <aes,, aes,>8 r8 \tuplet 3/2 { ees16-3( aes c' } ees8)
  <aes,, aes,>8 r8 \tuplet 3/2 { ees16-3( aes c' } ees8) |
  % m. 38
  <aes,, aes,>8 r8 <ees aes c'>4_( <c ees aes>4 <ees aes c'>8)
  \tuplet 3/2 { aes16-3 ees-1 c'-5 } |
  % m. 39
  \arpeggioBracket
  <aes,, ees, aes, c aes>1\arpeggio\fermata \bar "|."
}

dynamics = {
  % m. 1
  s1\pp |
  % m. 2
  s1 |
  % m. 3
  s1^\markup { \italic "cresc." } |
  % m. 4
  s1 |
  % m. 5
  s1\f |
  % m. 6
  s2. s4^\markup { \italic "dim." } |
  % m. 7
  s2.\p s4^\markup { \italic "rall." } |
  % m. 8
  s4 s4\f s8 s2^\markup { \italic "dim." } s8 s4 s4\p |
  % m. 9
  s1^\markup { \column { \bold "Cantabile" \italic "la melodia sempre marcata" } } |
  % m. 10
  s1\sf |
  % m. 11
  s1 |
  % m. 12
  s1 |
  % m. 13
  s1^\markup { \italic "cresc." } |
  % m. 14
  s1 |
  % m. 15
  s2\< s8\sf\> s4.^\markup { \italic "dim." } |
  % m. 16
  s2 s2\< |
  % m. 17
  s4\mf s4\< s4\> s4\! |
  % m. 18
  s1 |
  % m. 19
  s4 s4\< s4\> s4\! |
  % m. 20
  s1 |
  % m. 21
  s1^\markup { \italic "cresc. accel." } |
  % m. 22
  s1 |
  % m. 23
  s2\f s2^\markup { \italic "dim." } |
  % m. 24
  s1\p^\markup { \italic "dolce" } |
  % m. 25
  s2. s4^\markup { \italic "rall." } |
  % m. 26
  s4^\markup { \italic "a tempo" }^\markup { \italic "cresc." } s4^\markup { \italic "agitato" } s2 |
  % m. 27
  s2\< s8\sf\> s4^\markup { \italic "dim." } s8\! |
  % m. 28
  s8\p s4\< s8\> s4^\markup { \italic "rall." } s4\! |
  % m. 29
  s2^\markup { \italic "a tempo" } s2\> |
  % m. 30
  s1\sf |
  % m. 31
  s1 |
  % m. 32
  s1 |
  % m. 33
  s2\sf s2^\markup { \italic "cresc." } |
  % m. 34
  s2\f^\markup { \italic "appassionato" } s2^\markup { \italic "dim. e rit." } |
  % m. 35
  s1\p^\markup { \italic "a tempo  dolce" } |
  % m. 36
  s1 |
  % m. 37
  s2 s2^\markup { \italic "delicato" } |
  % m. 38
  s8\p s4\< s8\> s8 s4^\markup { \italic "rall." } s8\! |
  % m. 39
  s1 |
}

\score {
  \new PianoStaff <<
    \new Staff = "right" <<
      \new Voice = "rightUpper" \rightUpper
      \new Voice = "rightLower" \rightLower
    >>
    \new Dynamics \dynamics
    \new Staff = "left" \left
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" <<
        \new Voice = "rightUpper" \rightUpper
        \new Voice = "rightLower" \rightLower
      >>
      \new Staff = "left" \left
    >>
  }
  \midi {
    \tempo 4 = 72
  }
}
