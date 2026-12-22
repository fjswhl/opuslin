\version "2.26.0"

\header {
  title = "Sonatina in C major, Op. 55 No. 6 — II. Menuetto & Trio"
  composer = "Friedrich Kuhlau (1786–1832)"
  tagline = ##f
}

menuettoUpperA = {
  \clef treble
  g''8.[\p( f''16] | % m.0
  cis''4 d''8)[ r16 cis''16-.] d''8.[-. e''16-.] | % m.1
  c''8.[( b'32 c''32] d''16[ c''16 b'16 a'16] g'8)[ r16 <e' g'>16] | % m.2
  <e' g'>4( <e' c''>8)[ r16 e'16-.] e'8.[-. <ees' a'>16-.] | % m.3
  <ees' a'>4(\> <d' g'>8\!) r8 g'8.[-. a'16-.] | % m.4
  b'8.[-. c''16-.] d''8.[-. e''16-.] f''8.[-. d''16-.] | % m.5
  c'''4(\> b''8\!)[ r16 b''16] c'''16[ b''16 ais''16 b''16] | % m.6
  c'''8-.[ r16 e''16(] g''8)[ r16 c''16(] e''8)[ r16 <b' d''>16-.] | % m.7
  <b' d''>4( c''8) r8
}

menuettoLowerA = {
  \clef bass
  r4 | % m.0
  <g b f'>2.( | % m.1
  <c' e'>4) r4 r8. <c c'>16 | % m.2
  <c c'>4(~ <c c'>8)[ r16 c'16-.] c'8.[-. <fis c'>16-.] | % m.3
  <fis c'>4( <g b>8) r8 r4 \clef treble | % m.4
  <f' g'>4.. <f' g' b'>16-.[ <f' g' b'>8.-. <f' g' b'>16-.] | % m.5
  <e' g' c''>4(~ <e' g' c''>8) r8 r4 | % m.6
  r4 r8. d'16[( f'8) r16 <g f'>16] | % m.7
  <g f'>4( <c' e'>8) r8
}

menuettoUpperB = {
  \clef treble
  g'''8.[( f'''16] | % m.8b
  cis'''4 d'''8)[ e'''16 d'''16] c'''16[ b''16 a''16 g''16] | % m.9
  g''4( c'''8)[ c'''16 b''16] a''16[ g''16 f''16 e''16] | % m.10
  f''8.[( g''16] d''8)[ b''16 a''16] g''16[ f''16 e''16 d''16] | % m.11
  e''8.[( f''16] c''8)[ a''16 g''16] f''16[ e''16 d''16 c''16] | % m.12
  b'16[ g'16 fis'16 g'16] gis'16[ a'16 ais'16 b'16] c''16[\< d''16 e''16 fis''16\!] | % m.13
  g''16[ fis''16 a''16 g''16] g''8[ a''16 g''16] f''16[ e''16 d''16 c''16] | % m.14
  b'16[_\markup { \italic "cresc." } g'16 fis'16 g'16] gis'16[ a'16 ais'16 b'16] c''16[ d''16 e''16 fis''16] | % m.15
  g''16[ fis''16 a''16 g''16] g''8 r8 \ottava #1 g'''16[\p fis'''16 a'''16 fis'''16] | % m.16
  g'''16[ fis'''16 a'''16 g'''16] g'''8 r8 \ottava #0 g''16[ fis''16 a''16 fis''16] | % m.17
  g''16[ fis''16 a''16 g''16] g''8 r8 g'16[ fis'16 a'16 fis'16] | % m.18
  g'16[_\markup { \italic "cres." } g''16 g'16 g''16] g'16[ g''16 g'16 g''16] g'16[ g''16 g'16 g''16] | % m.19
  g'8 g'16[ fis'16] a'16[ g'16 b'16 ais'16] c''16[ b'16 d''16 cis''16] | % m.20
  e''16[ d''16 f''16 e''16] g''16[ f''16 a''16 gis''16] c'''16[ b''16 d'''16 cis'''16] | % m.21
  e'''16[ d'''16 f'''16 e'''16] g'''16[ f'''16 e'''16 d'''16] c'''16[ b''16 a''16 g''16] | % m.22
  f''8 r8 <b d' f'>8\sf r8 g''8.[\p( f''16] | % m.23
  cis''4 d''8)[ r16 cis''16-.] d''8.[-. e''16-.] | % m.24
  c''8.[( b'32 c''32] d''16[ c''16 b'16 a'16] g'8)[ r16 <e' g'>16] | % m.25
  <e' g'>4( <e' c''>8)[ r16 e'16-.] e'8.[-. <ees' a'>16-.] | % m.26
  <ees' a'>4(\> <d' g'>8\!) r8 g'8.[-. a'16-.] | % m.27
  b'8.[-. c''16-.] d''8.[-. e''16-.] f''8.[-. d''16-.] | % m.28
  c'''4(\> b''8\!)[ r16 b''16] c'''16[ b''16 ais''16 b''16] | % m.29
  c'''8-.[ r16 e''16(] g''8)[ r16 c''16(] e''8)[ r16 <b' d''>16-.] | % m.30
  <b' d''>4( c''8) r8
}

menuettoLowerB = {
  \clef bass
  r4 | % m.8b
  <b f'>8[ g8 <b f'>8 g8 <b f'>8 g8] | % m.9
  <c' e'>8[ g8 <c' e'>8 g8 <c' e'>8 g8] | % m.10
  <b f'>8[ g8 <b f'>8 g8 <b f'>8 g8] | % m.11
  <c' e'>8[ g8 <c' e'>8 g8 <c' e'>8 g8] | % m.12
  <d' f'>8[ g8 <d' f'>8 g8 <c' e'>8 g8] | % m.13
  <b d'>8[ g8 <b d'>8 g8 <c' e'>8 g8] | % m.14
  <d' f'>8[ g8 <d' f'>8 g8 <c' e'>8 g8] | % m.15
  <b d'>8[ g8 <b d'>8 g8 <c' ees'>8 g8] | % m.16
  <b d'>8[ g8 <b d'>8 g8 <c' ees'>8 g8] | % m.17
  <b d'>8[ g8 <b d'>8 g8 <c' ees'>8 g8] | % m.18
  <b d'>8[ g8 <c' ees'>8 g8 <cis' e'>8 g8] | % m.19
  <d' f'>8 r8 r4 r4 | % m.20
  R2. | % m.21
  R2. | % m.22
  r4 <g, g>8 r8 r4 | % m.23
  <g b f'>2.( | % m.24
  <c' e'>4) r4 r8. <c c'>16 | % m.25
  <c c'>4(~ <c c'>8)[ r16 c'16-.] c'8.[-. <fis c'>16-.] | % m.26
  <fis c'>4( <g b>8) r8 r4 \clef treble | % m.27
  <f' g'>4.. <f' g' b'>16-.[ <f' g' b'>8.-. <f' g' b'>16-.] | % m.28
  <e' g' c''>4(~ <e' g' c''>8) r8 r4 | % m.29
  r4 r8. d'16[( f'8) r16 <g f'>16] | % m.30
  <g f'>4( <c' e'>8) r8
}

trioUpperA = {
  c''8.[(_\markup { \italic "dol:" } a''16]) | % t.0
  a''4. bes''16[ a''16] g''16[ f''16 e''16 d''16] | % t.1
  c''4. d''16[ c''16] bes'16[ a'16 g'16 f'16] | % t.2
  e'4. e'16[ f'16] g'16[ a'16 bes'16 c''16] | % t.3
  d''4(\> c''8\!) r8 c''8.[( a''16]) | % t.4
  a''4. bes''16[ a''16] a''16[ g''16 f''16 e''16] | % t.5
  d''4. e''16[ d''16] c''16[ b'16 a'16 g'16] | % t.6
  f'4. f''8[ f''8 f''8] | % t.7
  <b' f''>4(\> c''8\!) r8
}

trioLowerA = {
  \clef bass
  r4 | % t.0
  <f a>8[ c'8 <f a>8 c'8 <f a>8 c'8] | % t.1
  <f a>8[ c'8 <f a>8 c'8 <f a>8 c'8] | % t.2
  <g bes>8[ c'8 <g bes>8 c'8 <g bes>8 c'8] | % t.3
  <e bes>8[ c'8 <e bes>8 c'8 <e bes>8 c'8] | % t.4
  <f a>8[ c'8 <f a>8 c'8 <f a>8 cis'8] | % t.5
  <f a>8[ d'8 <f a>8 d'8 <f a>8 d'8] | % t.6
  <g b d'>8[ f'8 <g b d'>8 f'8 <g b d'>8 f'8] | % t.7
  <g d' f'>4 <c' e'>8 r8
}

trioUpperB = {
  c''8.[( bes''16]) | % t.8b
  bes''4~ bes''16[ bes''16 e'''16 d'''16] c'''16[ bes''16 a''16 g''16] | % t.9
  f''16[ g''16 a''16 g''16] c''8 r8 c'''8.[( g'''16]) | % t.10
  g'''8.[ f'''16] e'''16[ d'''16 c'''16 bes''16] a''16[ g''16 f''16 e''16] | % t.11
  fis''8.[(\> g''32 a''32] g''8\!) r8 c''8.[( bes''16]) | % t.12
  bes''4~ bes''16[ bes''16 e'''16 d'''16] c'''16[ bes''16 a''16 g''16] | % t.13
  f''16[ g''16 a''16 g''16] f''16[ e''16 d''16 c''16] b'16[ c''16 e''16 d''16] | % t.14
  c''16[ bes'16 a'16 g'16] f'8[ f'8\< <e' bes'>8 <f' a'>8\!] | % t.15
  <f' a'>4(\> <e' g'>8\!) r8 c''8.[( a''16]) | % t.16
  a''4. bes''16[ a''16] g''16[ f''16 e''16 d''16] | % t.17
  c''4. d''16[ c''16] bes'16[ a'16 g'16 f'16] | % t.18
  e'4. e'16[ f'16] g'16[ a'16 bes'16 c''16] | % t.19
  d''4(\> c''8\!) r8 c'''8.[( a'''16]) | % t.20
  a'''8.[ g'''16] f'''16[ e'''16 d'''16 c'''16] bes''16[ a''16 g''16 f''16] | % t.21
  e''16[\< d''16 cis''16 d''16] e''16[ fis''16 g''16 a''16] bes''16[ a''16 c'''16 bes''16\!] | % t.22
  d'''16[\> cis'''16 e'''16 d'''16] c'''16[ bes''16 a''16 g''16] f''16[ e''16 d''16 e''16\!] | % t.23
  <c'' e'' g''>4(\> <c'' f''>8\!) r8
}

trioLowerB = {
  \clef treble
  r4 | % t.8b
  <e' g'>8[ c'8 <e' g'>8 c'8 <e' g'>8 c'8] | % t.9
  <f' a'>8[ c'8 <f' a'>8 c'8 <f' a'>8 c'8] | % t.10
  <e' g'>8[ c'8 <e' g'>8 c'8 <e' g'>8 c'8] | % t.11
  <fis' c''>8[ c'8 <g' c''>8 c'8 <g' c''>8 c'8] | % t.12
  <e' g'>8[ c'8 <e' g'>8 c'8 <e' g'>8 c'8] | % t.13
  <f' a'>4 r4 r4 \clef bass | % t.14
  r4 r8 <a c'>8-.[ <g c'>8-. <f c'>8-.] | % t.15
  c'4( c8) r8 r4 | % t.16
  <f a>8[ c'8 <f a>8 c'8 <f a>8 c'8] | % t.17
  <f a>8[ c'8 <f a>8 c'8 <f a>8 c'8] | % t.18
  <g bes>8[ c'8 <g bes>8 c'8 <g bes>8 c'8] | % t.19
  <e bes>8[ c'8 <e bes>8 c'8 <e bes>8 c'8] | % t.20
  <f a>8[ c'8 <f a>8 c'8 <f a>8 c'8] | % t.21
  <bes d'>4 r4 r4 | % t.22
  r4 \clef treble <c' g' bes'>4 <c' g' bes'>4 | % t.23
  <c' bes'>4( <f' a'>8) r8
}

upper = {
  \clef treble
  \key c \major
  \time 3/4
  \tempo "Menuetto"
  \partial 4

  \repeat volta 2 {
    \menuettoUpperA
  }
  \repeat volta 2 {
    \menuettoUpperB
  }

  \key f \major
  \mark \markup { \bold "Trio" }
  \repeat volta 2 {
    \trioUpperA
  }
  \repeat volta 2 {
    \trioUpperB
  }

  \key c \major
  \mark \markup { \bold "Menuetto D.C. senza replica" }
  \menuettoUpperA
  \menuettoUpperB

  \bar "||"
  \mark \markup { \bold "Coda" }
  f'8.[\pp( e'16] | % c.0
  cis'4 d'8) r16 <b' g''>16-.\f[ <b' g''>8.-. <b' g''>16-.] | % c.1
  <c'' g''>8.[\(\> \tuplet 3/2 { f''32( e''32 d''32)] } c''8\!\) r8 f'''8.[\pp( e'''16] | % c.2
  cis'''4 d'''8) r16 <b' g''>16-.\f[ <b' g''>8.-. <b' g''>16-.] | % c.3
  c''8-. r8 <c'' e'' g'' c'''>8-.\sf r8 r4 \bar "|." | % c.4
}

lower = {
  \clef bass
  \key c \major
  \time 3/4
  \partial 4

  \repeat volta 2 {
    \menuettoLowerA
  }
  \repeat volta 2 {
    \menuettoLowerB
  }

  \key f \major
  \repeat volta 2 {
    \trioLowerA
  }
  \repeat volta 2 {
    \trioLowerB
  }

  \key c \major
  \menuettoLowerA
  \menuettoLowerB

  \bar "||"
  \clef bass
  r4 | % c.0
  <g, b, f>4(~ <g, b, f>8) r16 <g d' f'>16-.[ <g d' f'>8.-. <g d' f'>16-.] | % c.1
  <c' e'>4(~ <c' e'>8) r8 r4 \clef treble | % c.2
  <g' b' f''>4(~ <g' b' f''>8) r16 \clef bass <g d' f'>16-.[ <g d' f'>8.-. <g d' f'>16-.] | % c.3
  <c' e'>8-. r8 <c e g c'>8-. r8 r4 \bar "|." | % c.4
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
    \tempo 4 = 112
  }
}
