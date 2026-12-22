\version "2.26.0"

\header {
  title = "L'héroïque"
  subtitle = "12 Études brillantes et mélodiques, Op. 105, No. 12"
  composer = "Friedrich Burgmüller (1806-1874)"
  source = "IMSLP Public Domain (Op. 105)"
  tagline = ##f
}

global = {
  \key ees \major
  \time 3/4
  \tempo "Moderato" 4 = 92
}

trp = { \omit TupletNumber \omit TupletBracket }

right = {
  \global
  \clef treble
  % Pickup
  \partial 4
  r4 |
  % m. 1-7
  R2. * 7 |
  % m. 8
  r4 r4 r8 g''16->-3 ees''16-2 |
  % m. 9 (legg.)
  r16 a''32(-1 bes'' c''' bes'' a'' bes'' g'''16-.-5)
  \ottava #1 a''32( bes'' c''' bes'' a'' bes'' g'''16-.) \ottava #0
  r16 r8 |
  % m. 10
  r16 a''32( bes'' c''' bes'' a'' bes'' g'''16-.)
  \ottava #1 a''32( bes'' c''' bes'' a'' bes'' g'''16-.) \ottava #0
  r16 r8 |
  % m. 11
  r16 a''32(-1 bes'' c''' bes'' a'' bes'' g'''16-.-5)
  \ottava #1 a''32( bes'' c''' bes'' a'' bes'' g'''16-.) \ottava #0
  r16 r8 |
  % m. 12
  r16 a''32(-1 bes'' c''' bes'' a'' bes'' g'''16-.)
  \ottava #1 a''32( bes'' c''' bes'' a'' bes'' g'''16-.) \ottava #0
  r16 r8 |
  % m. 13
  r16 a''32( bes'' c''' bes'' a'' bes'' g'''16-.)
  \ottava #1 a''32( bes'' c''' bes'' a'' bes'' g'''16-.) \ottava #0
  r16 r8 |
  % m. 14
  r16 a''32( bes'' c''' bes'' a'' bes'' g'''16-.)
  \ottava #1 a''32( bes'' c''' bes'' a'' bes'' g'''16-.) \ottava #0
  r16 r8 |
  % m. 15
  r16 a''32(-1 bes'' c''' bes'' a'' bes'' g'''16-.)
  \ottava #1 a''32( bes'' c''' bes'' a'' bes'' g'''16-.) \ottava #0
  r16 r8 |
  % m. 16
  r16 a''32(-1 bes'' c''' bes'' a'' bes'' g'''16-.)
  d''16(-1 ees''32 d'' c'' bes' a'8-4 g'8) |
  % m. 17 (mf)
  <b' d'' g''>4->-5~ <b' d'' g''>16-.-4
  fis'32(-2 g' a' g'-2 fis'-1 g' d''8-5 c''8-4) |
  % m. 18
  <c'' ees'' aes''>4->-5~ <c'' ees'' aes''>16-.-4
  e'32(-2 f' g' f' e' f' c''8-3 bes'8) |
  % m. 19
  bes'8(-2 a'32-1 bes'-2 c''-3 d'' ees''8-.)
  e''32(-1 g'' bes'' d''' c'''8-. c'''8-.) |
  % m. 20 (tr, poco rit.)
  \ottava #1
  \grace { a''32(-1 b'' c''' d''' }
  e'''8\trill)
  d'''32( e''' f''' e''' d''' c''' b''-1 c'''-4 bes'' a''
  f'''-1 e'''-3 d'''-2 g'''-5 e'''-4 d''' c''' b'' g''16)
  \ottava #0 |
  % m. 21 (a tempo, mf)
  <b' d'' g''>4->-5~ <b' d'' g''>16-.-4
  fis'32(-2 g' a' g' fis' g' d''8-1 c''8) |
  % m. 22
  <c'' ees'' aes''>4->-5~ <c'' ees'' aes''>16-.
  e'32(-2 f' g' f' e' f' c''8-1 bes'8-3) |
  % m. 23
  bes'8(-2 a'32-2 bes' c'' d'' ees''8-.)
  e''32(-1 g'' bes'' d''' c'''8-.) g'8( |
  % m. 24 (trill starts)
  aes'8) r8
  \grace { e''32(-1 f'' g'' }
  f''2\startTrillSpan-23~) |
  % m. 25
  f''2.~ |
  % m. 26
  f''2.~ |
  % m. 27
  f''2.~ \grace { e''32 f'' } |
  % m. 28
  \tuplet 3/2 { f''16(\stopTrillSpan-2 c'' f'' }
  \tuplet 3/2 { aes''-4 f'' aes'' }
  \tuplet 3/2 { c'''-5 aes'' f'' }
  \tuplet 3/2 { c''-1 aes'-4 f' }
  c'8-.) <c' ees'>8-.-1-3 |
  % m. 29 (f)
  <d' f'>8-.-2-4 <c'' c'''>8-. <g'' g'''>8-. r8 <c' ees'>8-.-2-4 <b d'>8-.-1-3 |
  % m. 30
  <c' ees'>8-. <c'' c'''>8-. <g'' g'''>8-. r8 <g bes>8-.-1-3 <a c'>8-.-1-4 |
  % m. 31
  <bes d'>8-.-3-5 <c'' c'''>8-. <g'' g'''>8-. r8 <g bes>8-.-3 <aes c'>8-. |
  % m. 32 (cresc. assai)
  <aes c'>8-.
  \tuplet 3/2 { r16 g'(-3 c') }
  \tuplet 3/2 { r16 g'(-3 c') }
  \tuplet 3/2 { r16 aes'(-3 d') }
  \tuplet 3/2 { r16 aes'(-3 d') }
  \tuplet 3/2 { r16 bes'( ees') } |
  % m. 33 (ff energico)
  <ees' g' bes' ees''>16->(-4 bes'-4 g' ees' bes g)
  r16 r16 <f' aes' d''>8-.-5 <f' a' dis''>8-.-4 |
  % m. 34
  <g' bes' ees''>16->(-4 bes'-4 g' ees' bes g)
  r16 r16 <f' aes' d''>8-. <g' bes' ees''>8-.-4 |
  % m. 35
  <aes' c'' f''>16->(-3 c'32-1 f' aes' c''-1 f'' aes'' c'''8-.)
  r8 <ees' c''>8-.-3 <f' d''>8-. |
  % m. 36
  <g' ees''>16->(-4 bes'-4 g' ees' bes g)
  r16 r16 <f' aes' d''>8-.-3 <g' bes' ees''>8-.-4 |
  % m. 37
  <aes' c'' f''>16->(-4 c''-4 aes' f' c' aes)
  r16 r16 <ges' bes' ees''>8-.-5 <aes' c'' f''>8-.-4 |
  % m. 38
  <bes' d'' g''>16->(-5 d''-4 bes' g' d' bes)
  r16 r16 <aes' c'' f''>8-. <bes' d'' g''>8-.-4 |
  % m. 39
  <c'' ees'' aes''>16->(-3 c'32-1 ees' aes' c''-1 ees'' aes'' c'''8-.)
  r8 <d' bes'>8-.-3 <ees' c''>8-. |
  % m. 40
  <ees' c''>8 r8
  \grace { c''32(-1 d'' }
  d''2\startTrillSpan-23~) |
  % m. 41
  d''2.~ |
  % m. 42
  d''4~ d''32 c''(-1 d'' ees'' \tuplet 6/4 { f''32-1 g'' aes'' bes'' c''' d'''-1 } f'''4\stopTrillSpan\startTrillSpan-23~) |
  % m. 43
  f'''2.~ |
  % m. 44
  f'''4~ \ottava #1 f'''32 ees'''(-1 f''' g''' \tuplet 6/4 { aes'''32-1 bes''' c'''' d'''' ees'''' f''''-1 } g''''4\stopTrillSpan\startTrillSpan-23~) |
  % m. 45 (pp, rit.)
  g''''2.~ \grace { f''''32 g'''' } |
  % m. 46 (f animato)
  \ottava #0
  \tuplet 3/2 { r16 g'''\stopTrillSpan( d''' }
  \tuplet 3/2 { r16 f''' c''' }
  \tuplet 3/2 { r16 ees''' bes'' }
  \tuplet 3/2 { r16 d''' aes'' }
  \tuplet 3/2 { r16 c''' g'' }
  \tuplet 3/2 { r16 bes'' f'') } |
  % m. 47
  \tuplet 3/2 { r16 aes'''( ees''' }
  \tuplet 3/2 { r16 g''' d''' }
  \tuplet 3/2 { r16 f''' c''' }
  \tuplet 3/2 { r16 ees''' bes'' }
  \tuplet 3/2 { r16 d''' aes'' }
  \tuplet 3/2 { r16 c''' g'') } |
  % m. 48 (sf>)
  <f' b' d''>16-> g''32(-3 d''-2 b' g'-1 d'-3 b-2 g8->)
  r8 <ees' g' c''>8-> <f' aes' des''>8->-4 |
  % m. 49 (sf>)
  <f' b' d''>16-> g''32(-3 d''-2 b' g'-1 d'-3 b-2 g8->)
  r8 <ees' g' c''>8-> <f' aes' des''>8->-4 |
  % m. 50 (ff rit. pesante)
  <g' c'' ees''>8-> <g' bes' ees''>8->-4 <aes' c'' ees''>8->
  <f' bes' d''>8->-3 <f' bes' d''>8-> <ees' g' bes'>8->-4 |
  % m. 51 (a tempo)
  <ees' g' bes'>16->-3( bes32-1 ees' g' bes'-1 ees'' g''
  g''' ees''' bes'' g'' ees''-4 bes' g' ees'
  g'' ees'' bes' g' ees'-4 bes g ees) |
  % m. 52
  r16( ees32-1 g bes ees'-1 g' bes'
  ees'' g'' ees'' bes'-1 g' ees'-4 bes-2 g
  ees' bes g ees s8) |
  % m. 53
  r8 <g ees'>8-. <bes g'>8-. <ees' bes'>8-. <g' ees''>8-. <bes' g''>8-. |
  % m. 54 (Lento)
  \ottava #1 <ees''' g''' bes'''>8-. \ottava #0 r8
  <bes ees' g'>4\sf-4 <bes des' ees' g'>4\sf |
  % m. 55
  <bes ees' g' bes' ees''>2.\arpeggio\fermata \bar "|."
}

left = {
  \global
  \clef bass
  % Pickup
  \partial 4
  <g ees'>8-.-2-5( <aes f'>8-.-1-4) |
  % m. 1
  <bes ees' g'>8-.-1-2\sustainOn <ees,, ees,>8-. <bes,, bes,>8-.\sustainOff
  r8 <c' f' aes'>8-.-4( <b fis' g'>8-.) |
  % m. 2
  <bes ees' g'>8-.\sustainOn <ees,, ees,>8-. <bes,, bes,>8-.\sustainOff
  r8 \clef treble <d' f' bes'>8-.-5( <ees' g' c''>8-.-4) |
  % m. 3
  <f' aes' bes'>8-.\sustainOn \clef bass <f, f>8-. <bes,, bes,>8-.\sustainOff
  r8 <aes d' f'>8-.-2-4( <bes ees' g'>8-.) |
  % m. 4
  <f aes bes d'>8-.\sustainOn <f, f>8-. <bes,, bes,>8-.\sustainOff
  r8 <g ees'>8-.-2-5( <aes f'>8-.-1-4) |
  % m. 5
  <bes ees' g'>8-.-1-2\sustainOn <ees,, ees,>8-. <bes,, bes,>8-.\sustainOff
  r8 \clef treble <des' g' bes'>8-.( <ees' aes' c''>8-.) |
  % m. 6
  <c' ees' aes'>8-.\sustainOn \clef bass <aes,, aes,>8-. <ees,, ees,>8-.\sustainOff
  r8 \clef treble <d' f' bes'>8-.-4( <ees' g' c''>8-.-3) |
  % m. 7
  <f' aes' bes'>8-.\sustainOn \clef bass <bes,, bes,>8-. <bes,,, bes,,>8-.\sustainOff
  r8 <f' aes'>8-.-2( <g' bes'>8-.) |
  % m. 8
  <bes ees' g'>8-.\sustainOn <ees,, ees,>8-. <bes,, bes,>8-.\sustainOff
  r8 <g ees'>8-.-2-5( <aes f'>8-.-1-4) |
  % m. 9 (legg.)
  <bes ees' g'>8-.-1-2\sustainOn r8 <ees,, ees,>8 r8
  <c' f' aes'>8-.-4\sustainOff( <b fis' g'>8-.) |
  % m. 10
  <bes ees' g'>8-.\sustainOn r8 <ees,, ees,>8 r8
  \clef treble <d' f' bes'>8-.-4\sustainOff( <ees' g' c''>8-.-3) |
  % m. 11
  <f' aes' bes'>8-.\sustainOn r8 \clef bass <bes,, bes,>8 r8
  <aes d' f'>8-.-2\sustainOff( <bes ees' g'>8-.) |
  % m. 12
  <f aes bes d'>8-.\sustainOn r8 <bes,, bes,>8 r8
  <g ees'>8-.-2( <aes f'>8-.) |
  % m. 13
  <bes ees' g'>8-.\sustainOn r8 <ees,, ees,>8 r8
  \clef treble <des' g' bes'>8-.\sustainOff( <ees' aes' c''>8-.) |
  % m. 14
  <c' ees' aes'>8-.\sustainOn r8 \clef bass <aes,, aes,>8 r8
  \clef treble <d' f' bes'>8-.-4\sustainOff( <ees' g' c''>8-.-3) |
  % m. 15
  <f' aes' bes'>8-.\sustainOn r8 \clef bass <bes,, bes,>8 r8
  <f' aes'>8-.-2( <g' bes'>8-.) |
  % m. 16
  <bes ees' g'>8-. r8 <ees,, ees,>8 r8 r4 |
  % m. 17 (mf)
  <g,, g,>16\sustainOn b32(-3 c' d' c' b c' g'16-.)
  r16 r8\sustainOff <c' ees' g'>4 |
  % m. 18
  <f,, f,>16\sustainOn a32(-3 bes c' bes a bes f'16-.-1)
  r16 r8\sustainOff <bes d' f'>4-4 |
  % m. 19
  <ees,, ees,>8\sustainOn r8 <g bes ees'>8 r8 <aes c' ees'>8 r8\sustainOff |
  % m. 20
  <bes,, bes,>8 r8 <bes d' f'>8 r8 <bes d' f'>8 r8 |
  % m. 21 (a tempo)
  <g,, g,>16\sustainOn b32(-3 c' d' c' b c' g'16-.)
  r16 r8\sustainOff <c' ees' g'>4 |
  % m. 22
  <f,, f,>16\sustainOn a32(-3 bes c' bes a bes f'16-.-1)
  r16 r8\sustainOff <bes d' f'>4-4 |
  % m. 23
  <ees,, ees,>8\sustainOn r8 <g bes ees'>8 r8 <aes c' ees'>8 r8\sustainOff |
  % m. 24
  <bes,, bes,>8 r8 <bes,, bes,>8 r8 \clef treble <b f'>8-.-2-5( <c' g'>8-.-3-1) |
  % m. 25
  <d' aes'>8-.-1-2 \clef bass <bes, bes>8-. <bes,, bes,>8-.
  r8 \clef treble <f' aes' c''>8-.-1-3( <ees' g' bes'>8-.-5-2) |
  % m. 26
  <d' f' aes'>8-. \clef bass <bes, bes>8-. <bes,, bes,>8-.
  r8 \clef treble <ees' g' bes'>8-.-2-5( <d' f' aes'>8-.-1-4) |
  % m. 27
  <c' ees' g'>8-.-1-2 \clef bass <bes, bes>8-. <bes,, bes,>8-.
  r8 \clef treble <d' f' aes'>8-.-2-5( <ees' g' c''>8-.-1-3) |
  % m. 28
  <c' ees' aes'>8-.-2-5 r8 r4 r4 |
  % m. 29 (f, LH trill)
  \clef bass
  \grace { g,32(-3 aes, }
  aes,2.\startTrillSpan-21\sustainOn~) |
  % m. 30
  aes,2.~ |
  % m. 31
  aes,2. \grace { g,32 aes, } |
  % m. 32 (cresc. assai)
  <g, g>8->\stopTrillSpan\sustainOff
  <a, a>8-> <bes, bes>8-> <c c'>8-> <d d'>8-> <ees ees'>8-> |
  % m. 33 (ff energico)
  <ees,, ees,>8\sustainOn r8 <ees, ees>8->\sustainOff r8
  <f' aes' d''>8-.-4( <f' a' dis''>8-.) |
  % m. 34
  <g' bes' ees''>8->\sustainOn r8 <ees, ees>8->\sustainOff r8
  \clef treble <d' f' bes'>8-.-4( <ees' g' c''>8-.-3) |
  % m. 35
  <f' aes' bes'>8->\sustainOn r8 \clef bass <bes,, bes,>8->\sustainOff r8
  <bes d' f'>8-.-1-2( <c' ees' g'>8-.-1-3) |
  % m. 36
  <bes ees' g'>8->\sustainOn r8 <ees, ees>8->\sustainOff r8
  \clef treble <d' f' bes'>8-.-2-5( <ees' g' c''>8-.-1-4) |
  % m. 37
  <f' aes' bes'>8->\sustainOn r8 \clef bass <ees, ees>8->\sustainOff r8
  \clef treble <des' ges' bes'>8-.( <ees' aes' c''>8-.) |
  % m. 38
  <g' bes' d''>8->\sustainOn r8 \clef bass <g, g>8->\sustainOff r8
  \clef treble <f' aes' c''>8-.-4( <g' bes' d''>8-.-3) |
  % m. 39
  <aes' c'' ees''>8->\sustainOn r8 \clef bass <aes,, aes,>8->\sustainOff r8
  <bes d' f'>8-.-2-1( <c' ees' g'>8-.-1-3) |
  % m. 40
  <aes, ees aes>8->\sustainOn r8 <bes, bes>8-. r8
  \clef treble <des' f' aes'>8-.-3\sustainOff( <d' f' a'>8-.) |
  % m. 41
  <ees' g' bes'>8-.\sustainOn \clef bass <ees, ees>8-. <bes,, bes,>8-.\sustainOff
  r8 \clef treble <d' f' aes'>8-.-4( <dis' fis' b'>8-.) |
  % m. 42
  <ees' g' bes'>8-.\sustainOn \clef bass <ees, ees>8-. <bes,, bes,>8-.\sustainOff
  r8 \clef treble <des' f' aes'>8-.-3( <d' f' a'>8-.) |
  % m. 43
  <ees' g' bes'>8-.\sustainOn \clef bass <ees, ees>8-. <bes,, bes,>8-.\sustainOff
  r8 \clef treble <d' f' aes'>8-.-4( <dis' fis' b'>8-.) |
  % m. 44
  <ees' g' bes'>8-.\sustainOn \clef bass <ees, ees>8-. <bes,, bes,>8-.\sustainOff
  r8 \clef treble <des' f' bes'>8-.-2-4( <ees' g' c''>8-.) |
  % m. 45 (pp, rit.)
  <ees' g' bes'>8-. \clef bass <ees, ees>8-. r8
  \clef treble <ees g c'>8-. <d f bes>8-. <ees g c'>8-. |
  % m. 46 (f animato)
  \clef bass
  <f, f>8-. <g, g>8-. <aes, aes>8-. <bes, bes>8-. <c c'>8-. <d d'>8-. |
  % m. 47
  <ees ees'>8-. <d d'>8-. <c c'>8-. <bes, bes>8-. <aes, aes>8-. <g, g>8-. |
  % m. 48 (sf>)
  <g, g>8 r8 <g,, g,>8-> r8 <aes, aes>8-> <bes, bes>8-> |
  % m. 49 (sf>)
  <g, g>8 r8 <g,, g,>8-> r8 <aes, aes>8-> <bes, bes>8-> |
  % m. 50 (ff rit. pesante)
  <ees, ees>8-> <des, des>8-> <c, c>8-> <bes,, bes,>8-> <aes,, aes,>8-> <g,, g,>8-> |
  % m. 51 (a tempo)
  <ees,, ees,>8->\sustainOn r8 <g, bes, ees g>4 r4\sustainOff |
  % m. 52
  <ees,, ees,>8->\sustainOn r8 <g, bes, ees g>8-. r8 r8
  bes,32-4( g, ees, bes,,)\sustainOff |
  % m. 53
  <ees,, ees,>8-.\sustainOn <g, ees>8-. <bes, g>8-.
  \clef treble <ees bes>8-. <g ees'>8-. <bes g'>8-. |
  % m. 54 (Lento)
  \clef bass <ees g>8-. r8\sustainOff <ees, bes, ees>4-3 <ees, bes, ees>4 |
  % m. 55
  << { <ees,, bes,, ees, g, bes,>2.\arpeggio\fermata } { s2\sustainOn s4\sustainOff } >> \bar "|."
}

dynamics = {
  \partial 4
  s4\p |
  s2. * 7 |
  s2. |
  s2.^\markup { \italic "legg." } |
  s2. * 7 |
  s2.\mf |
  s2. * 2 |
  s4\< s4\> s4^\markup { \italic "poco rit." } |
  s2.\mf^\markup { \italic "a tempo" } |
  s2. * 2 |
  s2.\p |
  s2. * 4 |
  s2.\f |
  s2. * 2 |
  s2.^\markup { \italic "cresc. assai" } |
  s2.\ff^\markup { \italic "energico" } |
  s2. * 7 |
  s2. * 3 |
  s2.^\markup { \italic "dim." } |
  s4\pp s2^\markup { \italic "rit." } |
  s2.\f^\markup { \italic "animato" } |
  s2. |
  s2.\sf |
  s2.\sf |
  s2.\ff^\markup { \italic "rit. pesante" } |
  s4^\markup { \italic "a tempo" } s8 s8\sf s4 |
  s4 s8 s8\sf s4 |
  s2. |
  s4 s4\sf^\markup { \bold "Lento" } s4\sf |
  s2.\ff |
}

\score {
  \new PianoStaff <<
    \new Staff = "right" \right
    \new Dynamics \dynamics
    \new Staff = "left" \left
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" \right
      \new Staff = "left" \left
    >>
  }
  \midi {
    \tempo 4 = 92
  }
}
