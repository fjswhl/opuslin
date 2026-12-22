\version "2.26.0"

\header {
  title = "Sonatina in F major, Op. 55 No. 4 — III. Alla Polacca"
  composer = "Friedrich Kuhlau (1786–1832)"
  tagline = ##f
}

upperA = {
  f'16[ a'16] | % m.0 / pickup
  c''8 c''4 d''16[ c''16] bes'16[ a'16 g'16 f'16] | % m.1
  e'16[ g'16] bes'4 c''16[ e''16] g''8[ e''16 g''16] | % m.2
  a''8[ a''8~] a''16[ g''16 f''16 e''16] d''16[ c''16 bes'16 a'16] | % m.3
  a'8[ d''16 c''16] g'8[ bes'16 a'16] f'8[ a'16 f'16] | % m.4
  e'16[ g'16] bes'4\> a'16[ g'16\!] f'8[ a'16 f'16] | % m.5
  e'16[ g'16] bes'4\> a'16[ g'16\!] f'8[ a''16 f''16] | % m.6
  e''16[ g''16] c''4 e''16[ c''16] b'16[ f''16 d''16 b'16] | % m.7
  g'16[_\markup { \bold "rf" } f''16 d''16 b'16] g'16[ f''16 d''16 b'16] c''8[ c''16 e''16] | % m.8
  g''8 g''4 a''16[ g''16] e''16[ g''16 f''16 d''16] | % m.9
  c''8[_\markup { \italic "cresc." } c''16 e''16] g''8[ e''16 g''16] c'''8[ g''16 c'''16] | % m.10
  \ottava #1
  e'''8[ e'''8~] e'''16[ g'''16 c'''16 e'''16] d'''16[ f'''16 b''16 d'''16] | % m.11
  c'''8-.[_\markup { \italic "dim:" } b''16( d'''16)] c'''8-.[ b''16( d'''16)] c'''8-.[_\< c'''16 cis'''16\!] | % m.12
  \ottava #0
  d'''16[\mf bes''16 g''16 a''16] bes''16[ g''16 e''16 f''16] g''16[ e''16 c''16 cis''16] | % m.13
  d''16[_\markup { \italic "dim:" } bes'16 g'16 a'16] bes'16[ g'16 e'16 f'16] g'16[ e'16 c'16 d'16] | % m.14
  e'8-.[ f'8-. g'8-. a'8-. bes'8-. b'8-.] | % m.15
  c''8-. \acciaccatura { d''8 } c''16[( b'16)] c''8-. \acciaccatura { d''8 } c''16[( b'16)] c''8-. \acciaccatura { d''8 } c''16[( b'16)] | % m.16
  c''8-. c''4\> d''16[ c''16\!] bes'16[ a'16 g'16 f'16] | % m.17
  e'16[ g'16] bes'4\> c''16[ e''16\!] g''8[ e''16 g''16] | % m.18
  a''8[\> a''8~] a''16[ g''16 f''16 e''16\!] d''16[ c''16 bes'16 a'16] | % m.19
  a'8[ d''16 c''16] g'8[ bes'16 a'16] f'8[ a'16 f'16] | % m.20
  e'16[ g'16] bes'4\> a'16[ g'16\!] f'8[ a'16 f'16] | % m.21
  e'16[ g'16] bes'4\> a'16[ g'16\!] f'8[ a''16 g''16] | % m.22
  f''16[ e''16 d''16 c''16] b'16[ c''16 a'16 f'16] e'16[ bes'16 g'16 e'16] | % m.23
  <e' g'>4\>( f'8\!) \tuplet 3/2 { c''16[ d''16 e''16] } f''16[ g''16 a''16 f''16] | % m.24
  c'''8 c'''4 d'''16[ c'''16] bes''16[ a''16 g''16 f''16] | % m.25
  e''16[ g''16] bes''4 \ottava #1 c'''16[ e'''16] g'''8[ e'''16 g'''16] | % m.26
  a'''8[ a'''8~] a'''16[ g'''16 f'''16 e'''16] d'''16[ c'''16 bes''16 a''16] | % m.27
  \ottava #0
  a''8[ d'''16 c'''16] g''8[ bes''16 a''16] f''8[ a''16 f''16] | % m.28
  e''16[ g''16] bes''4\> a''16[ g''16\!] f''8[ a''16 f''16] | % m.29
  e''16[ g''16] bes''4\> a''16[ g''16\!] f''8[ a'''16 g'''16] | % m.30
  f'''16[ e'''16 d'''16 c'''16] b''16[ c'''16 a''16 f''16] e''16[ bes''16 g''16 e''16] | % m.31
  <e'' g''>4\>( f''8\!)
}

lowerA = {
  r8 | % m.0 / pickup
  <f a>8[ c' <f a> c' <f a> c'] | % m.1
  <g bes>8[ c' <g bes> c' <g bes> c'] | % m.2
  <f a>8[ c' <f a> c' <f a> c'] | % m.3
  <f a>8[ c' <e bes> c' <f a> c'] | % m.4
  <g bes>8[ c' <e bes> c' <f a> c'] | % m.5
  <g bes>8[ c' <e bes> c' <f a> c'] | % m.6
  <g c'>8[ e' <g c'> e' <g d'> f'] | % m.7
  <g d' f'>2( <c' e'>8) r8 \clef treble | % m.8
  r4 <c' e' g'>4 <b f' g'>4 | % m.9
  <c' e' g'>4 r4 r4 | % m.10
  r4 <c'' e''>4 <g' d''>4 | % m.11
  <c'' e''>8-.[ <g' d''>8-. <c'' e''>8-. <g' d''>8-. <c'' e''>8-.] r8 | % m.12
  R2. | % m.13
  R2. | % m.14
  R2. \clef bass | % m.15
  R2. | % m.16
  <f a>8[ c' <f a> c' <f a> c'] | % m.17
  <g bes>8[ c' <g bes> c' <g bes> c'] | % m.18
  <f a>8[ c' <f a> c' <f a> c'] | % m.19
  <f a>8[ c' <e bes> c' <f a> c'] | % m.20
  <g bes>8[ c' <e bes> c' <f a> c'] | % m.21
  <g bes>8[ c' <e bes> c' <f a> c'] | % m.22
  c8 r8 c'8 r8 c8 r8 | % m.23
  <c bes>4( <f a>8) r8 r4 \clef treble | % m.24
  f'16[ c'' a' c''] f'16[ c'' a' c''] f'16[ c'' a' c''] | % m.25
  g'16[ c'' bes' c''] g'16[ c'' bes' c''] g'16[ c'' bes' c''] | % m.26
  f'16[ c'' a' c''] f'16[ c'' a' c''] f'16[ c'' a' c''] | % m.27
  f'16[ c'' a' c''] e'16[ c'' bes' c''] f'16[ c'' a' c''] | % m.28
  g'16[ c'' bes' c''] e'16[ c'' bes' c''] f'16[ c'' a' c''] | % m.29
  g'16[ c'' bes' c''] e'16[ c'' bes' c''] f'16[ c'' a' c''] | % m.30
  c'8 r8 c''8 r8 c'8 r8 | % m.31
  <c' bes'>4( <f' a'>8)
}

upper = {
  \clef treble
  \key f \major
  \time 3/4
  \tempo "Alla Polacca"

  \partial 8
  \upperA
  \bar "||"
  a''16[ g''16] f''16[ e''16 d''16 c''16] | % m.32b
  b'8 b'4 b'8 e''16[ d''16 c''16 d''16] | % m.33
  cis''4\>( d''4\!) r8 d''8 | % m.34
  dis''4\>( e''4\!) r8 e''8 | % m.35
  g''4\>( f''4\!) r8 a'''16[ g'''16] | % m.36
  f'''16[\mf e'''16 d'''16 c'''16] b''16[ a''16 g''16 f''16] e''16[ d''16 c''16 b'16] | % m.37
  d''16[ c''16 b'16 c''16] e''8[ e'''16 d'''16] c'''16[ b''16 a''16 g''16] | % m.38
  fis''16[ e''16 d''16 c''16] b'16[ a'16 g'16 fis'16] e'16[ d'16 e'16 fis'16] | % m.39
  g'8[ g'16\< fis'16] a'16[ g'16 b'16 a'16] c''16[ b'16 d''16 cis''16] | % m.40
  e''16[ d''16 f''16 e''16] g''16[ f''16 a''16 gis''16\!] b''16[\> a''16 g''16 f''16\!] | % m.41
  e''4.(\p_\markup { \italic "dol:" } f''8[ c''8 cis''8]) | % m.42
  d''16-.[ e''16-. f''16-. g''16-.] a''4.\>( g''8\!) | % m.43
  g''4.( c'''8[ e''8 g''8]) | % m.44
  c''8[ c''8] e''16[ d''16 c''16 d''16] e''8 r8 | % m.45
  e''4.( a''8) g''16[ f''16 e''16 d''16] | % m.46
  cis''8[ cis''8] d''16[ cis''16 b'16 cis''16] d''8 r8 | % m.47
  d''4~ d''16[ g''16 a''16 g''16] f''16[ d''16 c''16 b'16] | % m.48
  b'8[ b'8] c''16[ b'16 a'16 b'16] c''8 r8 | % m.49
  r16 a'16[\< b'16 cis''16] d''16[ e''16 f''16 e''16\!] g''16[\> f''16 e''16 d''16\!] | % m.50
  c''8.[ d''32 c''32] b'8 \tuplet 3/2 { g'16[ fis'16 g'16] } a'16[ b'16 c''16 d''16] | % m.51
  e''4.( f''8[ c''8 cis''8]) | % m.52
  d''16[ e''16 f''16 g''16] a''4.\>( g''8\!) | % m.53
  g''4.( c'''8[ e''8 g''8]) | % m.54
  c''8[ c''8] e''16[ d''16 c''16 d''16] e''8 r8 | % m.55
  e''4.( a''8) g''16[ f''16 e''16 d''16] | % m.56
  cis''8[ cis''8] d''16[ cis''16 b'16 cis''16] d''8 r8 | % m.57
  d''4~ d''16[ g''16 a''16 g''16] f''16[ d''16 c''16 b'16] | % m.58
  b'8[ b'8] c''16[ b'16 a'16 b'16] c''8 r8 | % m.59
  r16 a'16[\< b'16 cis''16] d''16[ e''16 f''16 e''16\!] g''16[\> f''16 e''16 d''16\!] | % m.60
  c''16[ b'16 a'16 b'16] <b' d''>4\>( c''8\!) r8 | % m.61
  r8 c'16[\< d'16] e'16[ f'16 g'16 a'16\!] bes'16[\> a'16 g'16 f'16\!] | % m.62
  e'8-.\p[ g'16( f'16)] e'8-.[ g'16( f'16)] e'8-.[ g'16( f'16)] | % m.63
  e'8-. c''16[\< d''16] e''16[ f''16 g''16 a''16\!] bes''16[\> a''16 g''16 f''16\!] | % m.64
  e''8-.\p[ g''16( f''16)] e''8-.[ g''16( f''16)] e''8-.[ g''16( f''16)] | % m.65
  e''8-.[ d'''16 c'''16] bes''8[ bes''16 a''16] g''8[ g''16 f''16] | % m.66
  e''8[ e''16 d''16] c''8[ c''16 b'16] bes'8[ bes'16 a'16] | % m.67
  g'8[ g'16 f'16] e'8[ e'16 d'16] c'8
  \bar "||"
  % Da Capo return of Section A
  \upperA
  \bar "||"
  % Coda
  \mark \markup { \bold "Coda" }
  a''16[ g''16] f''16[ e''16 d''16 c''16] | % m.100b / coda.0
  b'16[_\markup { \bold "rf" } c''16 bes'16 c''16] a'8[ a''16 g''16] f''16[ e''16 d''16 c''16] | % m.101 / coda.1
  b'16[_\markup { \bold "rf" } c''16 bes'16 c''16] a'8[ a''16 g''16] f''16[ e''16 d''16 cis''16] | % m.102 / coda.2
  f''16[ d''16 bes'16 g'16] f'16[ c''16 a'16 f'16] e'16[ bes'16 g'16 e'16] | % m.103 / coda.3
  f'4\f~ f'16[ f'16 a'16 c''16] f''16[ a'16 c''16 f''16] | % m.104 / coda.4
  a''16[ c''16 f''16 a''16] c'''16[ f''16 a''16 c'''16] f'''16[ a''16 c'''16 f'''16] | % m.105 / coda.5
  a'''8 r8 \ottava #1 <f''' a''' c''''>8 r8 <c''' f''' a'''>8 r8 | % m.106 / coda.6
  <a'' c''' f'''>8 r8 \ottava #0 <f'' a'' c'''>8 r8 <c'' f'' a''>8 r8 | % m.107 / coda.7
  <a' c'' f''>2.~ | % m.108 / coda.8
  <a' c'' f''>4 <a c' f'>4\sf r4 \bar "|." | % m.109 / coda.9
}

lower = {
  \clef bass
  \key f \major
  \time 3/4

  \partial 8
  \lowerA
  \bar "||"
  r8 r4 \clef bass | % m.32b
  <d' f'>8[ g <d' f'> g <c' e'> g] | % m.33
  <ais e'>8[ g <b f'> g <b f'> g] | % m.34
  <b f'>8[ g <c' e'> g <c' e'> g] | % m.35
  <cis' e'>8[ g <d' f'> g <d' f'> g] | % m.36
  <d' f'>4 <g d' f'>4 <g d' f'>4 | % m.37
  <c' e'>2. | % m.38
  <d a c'>4 <d a c'>4 <d a c'>4 | % m.39
  <g b>4 r4 r4 | % m.40
  R2. \clef treble | % m.41
  <c' e'>8[ g' <c' e'> g' <c' e'> g'] | % m.42
  <b f'>8[ g' <b f'> g' <b f'> g'] | % m.43
  <c' e'>8[ g' <c' e'> g' <c' e'> g'] | % m.44
  <c' e'>8[ g' <b f'> g' <c' e'> g'] | % m.45
  <cis' g'>8[ a' <cis' g'> a' <d' f'> a'] | % m.46
  <e' g'>8[ a' <e' g'> a' <d' f'> a'] | % m.47
  <b f'>8[ g' <b f'> g' <b d'> g'] | % m.48
  <d' f'>8[ g' <d' f'> g' <c' e'> g'] | % m.49
  f'4. a'4 f'8 | % m.50
  <g g'>4( <g f'>8) r8 r4 | % m.51
  c'16[ g' e' g'] c'16[ g' e' g'] c'16[ g' e' g'] | % m.52
  b16[ g' f' g'] b16[ g' f' g'] b16[ g' f' g'] | % m.53
  c'16[ g' e' g'] c'16[ g' e' g'] c'16[ g' e' g'] | % m.54
  c'16[ g' e' g'] b16[ g' f' g'] c'16[ g' e' g'] | % m.55
  cis'16[ a' g' a'] cis'16[ a' g' a'] d'16[ a' f' a'] | % m.56
  e'16[ a' g' a'] e'16[ a' g' a'] d'16[ a' f' a'] | % m.57
  b16[ g' f' g'] b16[ g' f' g'] b16[ g' d' g'] | % m.58
  d'16[ g' f' g'] d'16[ g' f' g'] c'16[ g' e' g'] | % m.59
  f'4. a'4 f'8 | % m.60
  d'8[ f'8] <g g'>4( <c' e'>8) r8 \clef bass | % m.61
  c8 r8 r4 r4 | % m.62
  r4 <c g bes>8 r8 <c g bes>8 r8 | % m.63
  <c g bes>8 r8 r4 r4 \clef treble | % m.64
  r4 <c' g' bes'>8 r8 <c' g' bes'>8 r8 | % m.65
  <c' g' bes'>8 r8 r4 r4 | % m.66
  R2. | % m.67
  r4 r4 r8 \clef bass
  \bar "||"
  % Da Capo return of Section A
  \lowerA
  \bar "||"
  % Coda
  r8 r4 | % m.100b / coda.0
  <c' e' g'>4( f'8) r8 r4 | % m.101 / coda.1
  <c' e' g'>4( f'8) r8 r4 \clef bass | % m.102 / coda.2
  bes8 r8 c'8 r8 c8 r8 | % m.103 / coda.3
  f16[ c' a c'] f16[ c' a c'] f16[ c' a c'] | % m.104 / coda.4
  f16[ c' a c'] f16[ c' a c'] f16[ c' a c'] | % m.105 / coda.5
  f16[ c' a c'] f16[ c' a c'] f16[ c' a c'] | % m.106 / coda.6
  f16[ c' a c'] f16[ c' a c'] f16[ c' a c'] | % m.107 / coda.7
  f16[ c' a f] c16[ a f c] a,16[ f c a,] | % m.108 / coda.8
  f,4 <f, f>4 r4 \bar "|." | % m.109 / coda.9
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
    \tempo 4 = 96
  }
}
