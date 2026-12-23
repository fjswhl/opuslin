\version "2.26.0"

\header {
  title = "Kinderscenen, Op. 202 — No. 3: Der gestörte Nachtwächter"
  composer = "Theodore Oesten (1813-1870)"
  tagline = ##f
}

rh = {
  \clef treble
  \key c \minor
  \time 4/4
  \tempo "Andante sostenuto"

  % Page 6 (p01), System 1: mm. 1-8
  c'2->\mf( g4 c'8)( d'8 | % m.1
  ees'2-> c'4) r4 | % m.2
  c'2->( g4 c'8)( d'8 | % m.3
  ees'2-> c'4) r4 | % m.4
  c'2->( g4 c'4)( | % m.5
  aes2.->) r4 | % m.6
  g2-> g4 g4 | % m.7
  g2.-> r4\fermata | % m.8

  % System 2: mm. 9-15
  \tempo "Adagio"
  R1\fermata | % m.9
  R1\fermata | % m.10
  c'''2->\fermata r2\fermata \bar "||" | % m.11
  \tempo "Allegro moderato"
  c'4\p c'4 c'4 c'4 | % m.12
  <c' d'>4 <c' d'>4 <c' d'>4 <c' d'>4 | % m.13
  <c' ees'>4_\markup { \italic "cresc." } <c' ees'>4 <c' e'>4 <c' e'>4 | % m.14
  <c' f'>4 <c' f'>4 <c' fis'>4 <c' fis'>4 | % m.15

  % System 3: mm. 16-20
  <b d' g'>4-^-!\sf_\markup { \italic "agitato" } r4 r4 <g' b' d''>4-. | % m.16
  <g' c'' ees''>4-. r4 <a' c'' ees'' fis''>4-. r4 | % m.17
  <b' d'' g''>4-!\sf r4 r4 <g'' b'' d'''>4-. | % m.18
  <g'' c''' ees'''>4-. r4 <a'' c''' ees''' fis'''>4-. r4 | % m.19
  <b'' d''' g'''>4-!\sf <b'' d''' g'''>4-. r4 <g'' b'' d'''>4-. | % m.20

  % System 4: mm. 21-27
  r4 <d'' g'' b''>4-. r4 <c'' d'' fis''>4(\sf | % m.21
  <b' d'' g''>4)-!\sf <b' d'' g''>4-. r4 <g' b' d''>4-. | % m.22
  r4 <d' g' b'>4-. r4 <c' d' fis'>4(\sf | % m.23
  <b d' g'>4)-!\sf r4 r4 r8. <g' b' d''>16 | % m.24
  <b' d'' g''>4-!\sf r4 r4 r8. <b d' g'>16 | % m.25
  <b d' g'>4-!\sf r4 r2 | % m.26
  R1\fermata \bar "||" | % m.27

  % System 5: mm. 28-36
  \tempo "Andante sostenuto"
  c'2->\mf( g4 c'8)( d'8 | % m.28
  ees'2-> c'4) r4 | % m.29
  c'2->( g4 c'8)( d'8 | % m.30
  ees'2-> c'4) r4 | % m.31
  c'2->( g4 c'4)( | % m.32
  aes2.->) r4 | % m.33
  g2-> g4 g4 | % m.34
  g2.-> r4\fermata | % m.35
  \tempo "Adagio"
  R1\fermata | % m.36

  % Page 7 (p02), System 1: mm. 37-40
  R1\fermata | % m.37
  c'''2-> c'''2->\fermata \bar "||" | % m.38
  \key c \major
  \time 6/8
  \tempo "Allegretto"
  <e' g'>4\p <e' g'>8 <f' a'>4 <f' b'>8 | % m.39
  <e' c''>4.--( <e' g'>4) r8 | % m.40

  % System 2: mm. 41-43
  \acciaccatura { e''8 } d''8( cis''8 d''8 g''4->) r8 | % m.41
  \acciaccatura { f''8 } e''8( dis''8 e''8 c'''4->) r8 | % m.42
  <e' g'>4 <e' g'>8 <f' a'>4 <f' b'>8 | % m.43

  % System 3: mm. 44-46
  <e' c''>4.--( <e' g'>4) r8 | % m.44
  \acciaccatura { e''8 } d''8( cis''8 d''8 g''4->) r8 | % m.45
  \acciaccatura { f''8 } e''8( dis''8 e''8 c'''4->) r8 | % m.46

  % System 4: mm. 47-50
  a''8->\mf( gis''8 a''8 c'''8 b''8 a''8 | % m.47
  g''4.-- e''4) r8 | % m.48
  a''8->( gis''8 a''8 c'''8 b''8 a''8 | % m.49
  g''4.-- e''4) r8 | % m.50

  % System 5: mm. 51-57
  f''8->( e''8 f''8 a''8 g''8 f''8 | % m.51
  e''8 dis''8 e''8 g''8 f''8 e''8 | % m.52
  d''8 c''8 b'8 a'8 g'8 fis'8 | % m.53
  g'4)-!\f <b' d''>8 <b' d''>4 <b' d''>8 | % m.54
  <b' d''>4 b'8(\sf a'8 b'8 a'8 | % m.55
  g'4)-! <b' d''>8 <b' d''>4 <b' d''>8 | % m.56
  <b' d''>4 b'8(\sf a'8 b'8 a'8 | % m.57

  % System 6: mm. 58-61
  g'8)-! b'8( c''8 d''8 e''8 fis''8 | % m.58
  g''8)-! b''8( c'''8 d'''8 e'''8 fis'''8 | % m.59
  g'''8 fis'''8 a'''8 g'''8 f'''8 e'''8 | % m.60
  d'''8 c'''8 b''8 a''8 g''8 fis''8 | % m.61

  % Page 8 (p03), System 1: mm. 62-65
  <e'' g''>4)-.\p <e'' g''>8 <f'' a''>4 <f'' b''>8 | % m.62
  <e'' c'''>4.--( <e'' g''>4) r8 | % m.63
  \ottava #1 \acciaccatura { e'''8 } d'''8( cis'''8 d'''8 g'''4->) r8 | % m.64
  \acciaccatura { f'''8 } e'''8( dis'''8 e'''8 c''''4->) r8 \ottava #0 | % m.65

  % System 2: mm. 66-69
  <e'' g''>4 <e'' g''>8 <f'' a''>4 <f'' b''>8 | % m.66
  <e'' c'''>4.--( <e'' g''>4) r8 | % m.67
  \ottava #1 \acciaccatura { e'''8 } d'''8( cis'''8 d'''8 e'''4 d'''8 | % m.68
  c'''4) r8 r4 r8 \ottava #0 | % m.69

  % System 3: mm. 70-73
  g'4->( <d'' f''>8-. <d'' f''>4) r8 | % m.70
  g'4->( <c'' e''>8-. <c'' e''>4) r8 | % m.71
  g'4->( d''8-. d''8)( c''8 b'8 | % m.72
  c''4 e''8 g''4) r8 | % m.73

  % System 4: mm. 74-78
  g'4->( <d'' f''>8-. <d'' f''>4) r8 | % m.74
  g'4->( <c'' e''>8-. <c'' e''>4) r8 | % m.75
  g'4->( d''8-. d''8)( c''8 b'8 | % m.76
  c''4)-!\f <e'' g''>8 <e'' g''>4 <e'' g''>8 | % m.77
  <e'' g''>4 e''8(\sf d''8 e''8 d''8 | % m.78

  % System 5: mm. 79-84
  c''4)-! <e'' g''>8 <e'' g''>4 <e'' g''>8 | % m.79
  <e'' g''>4 e''8(\sf d''8 e''8 d''8 | % m.80
  c''8)-! e''8( f''8 g''8 a''8 b''8 | % m.81
  \ottava #1 c''''8)-! e'''8( f'''8 g'''8 a'''8 b'''8 | % m.82
  c''''8)-! g'''8( c''''8 d''''8 e''''8 d''''8 | % m.83
  c''''8)-! g'''8( c''''8 d''''8 e''''8 d''''8 | % m.84

  % System 6: mm. 85-90
  c''''4)-! <g''' b''' d''''>8 <g''' c'''' e''''>4 <g''' b''' d''''>8 | % m.85
  <g''' c'''' e''''>4 <g''' b''' d''''>8 <g''' c'''' e''''>4 <g''' b''' d''''>8 | % m.86
  <g''' c'''' e''''>4-!\ff r8 <e''' g''' c''''>4-. r8 | % m.87
  <c''' e''' g'''>4-! r8 <g'' c''' e'''>4-. r8 \ottava #0 | % m.88
  <e'' g'' c'''>2.-^\sf~ | % m.89
  <e'' g'' c'''>4 r8 r4 r8 \bar "|." | % m.90
}

lh = {
  \clef bass
  \key c \minor
  \time 4/4

  % Page 6 (p01), System 1: mm. 1-8
  r2 r4 <f aes>4 | % m.1
  <c ees g>2. r4 | % m.2
  r2 r4 <f aes>4 | % m.3
  <c ees g>2. r4 | % m.4
  r2 r4 <e, c>4 | % m.5
  <f, c>2. r4 | % m.6
  r2 r4 <g, b, f>4 | % m.7
  <c ees>2. r4\fermata | % m.8

  % System 2: mm. 9-15
  g,4->\f g,4-> g,4-> g,4->\fermata | % m.9
  c,2->\fermata r2\fermata | % m.10
  R1\fermata \bar "||" | % m.11
  R1 | % m.12
  R1 | % m.13
  aes,8_\markup { \italic "legato" } c8 aes,8 c8 aes,8 c8 aes,8 c8 | % m.14
  aes,8 c8 aes,8 c8 aes,8 c8 aes,8 c8 | % m.15

  % System 3: mm. 16-20
  <g, b,>8 d8 <g, b,>8 d8 <g, b,>8 d8 <g, b,>8 d8 | % m.16
  <g, c>8 ees8 <g, c>8 ees8 <g, c>8 ees8 <g, c>8 ees8 | % m.17
  <g, b,>8 d8 <g, b,>8 d8 <g, b,>8 d8 <g, b,>8 d8 | % m.18
  <g, c>8 ees8 <g, c>8 ees8 <g, c>8 ees8 <g, c>8 ees8 | % m.19
  <g, b,>4-! r4 <g, b, d>4-. r4 | % m.20

  % System 4: mm. 21-27
  <g, b, d>4-. r4 <a, c d>2( | % m.21
  <g, b, d>4)-! r4 <g, b, d>4-. r4 | % m.22
  <g, b, d>4-. r4 <a, c d>2( | % m.23
  <g, b, d>4)-! r4 r4 r8. <g b d'>16 | % m.24
  <g b d'>4-! r4 r4 r8. <g, b, d>16 | % m.25
  <g, b, d>4-! r4 r2 | % m.26
  R1\fermata \bar "||" | % m.27

  % System 5: mm. 28-36
  r2 r4 <f aes>4 | % m.28
  <c ees g>2. r4 | % m.29
  r2 r4 <f aes>4 | % m.30
  <c ees g>2. r4 | % m.31
  r2 r4 <e, c>4 | % m.32
  <f, c>2. r4 | % m.33
  r2 r4 <g, b, f>4 | % m.34
  <c ees>2. r4\fermata | % m.35
  g,4->\f g,4-> g,4-> g,4->\fermata | % m.36

  % Page 7 (p02), System 1: mm. 37-40
  c,2-> c,2->\fermata | % m.37
  R1\fermata \bar "||" | % m.38
  \key c \major
  \time 6/8
  << { c8_\markup { \italic "legato" } e8 g8\< c8 f8 g8\! } \\ { c4. c4. } >> | % m.39
  << { c8\> e8 g8 c8 e8 g8\! } \\ { c4. c4. } >> | % m.40

  % System 2: mm. 41-43
  << { b,8 f8 g8 b,8 f8 g8 } \\ { b,4. b,4. } >> | % m.41
  << { c8 e8 g8 c8 e8 g8 } \\ { c4. c4. } >> | % m.42
  << { c8 e8 g8\< c8 f8 g8\! } \\ { c4. c4. } >> | % m.43

  % System 3: mm. 44-46
  << { c8\> e8 g8 c8 e8 g8\! } \\ { c4. c4. } >> | % m.44
  << { b,8 f8 g8 b,8 f8 g8 } \\ { b,4. b,4. } >> | % m.45
  << { c8 e8 g8 c8 e8 g8 } \\ { c4. c4. } >> | % m.46

  % System 4: mm. 47-50
  << { c8 f8 a8\< c8 f8 a8\! } \\ { c4. c4. } >> | % m.47
  << { c8\> e8 g8 c8 e8 g8\! } \\ { c4. c4. } >> | % m.48
  << { c8 f8 a8\< c8 f8 a8\! } \\ { c4. c4. } >> | % m.49
  << { c8\> e8 g8 c8 e8 g8\! } \\ { c4. c4. } >> | % m.50

  % System 5: mm. 51-57
  <b, d g>4_\markup { \italic "cresc." } r8 r4 r8 | % m.51
  <c e g>4-. r8 r4 r8 | % m.52
  <d g b>4-. r8 <d a c'>4-. r8 | % m.53
  <g b>4-! r8 r4 r8 | % m.54
  r4 r8 <d fis c'>4.( | % m.55
  <g b>4)-! r8 r4 r8 | % m.56
  r4 r8 <d fis c'>4.( | % m.57

  % System 6: mm. 58-61
  <g b>8)-! r8 r8 r4 <d a c'>8( | % m.58
  <g b>8)-! r8 r8 r4 <d a c'>8( | % m.59
  <g b>8)-! r8 r8 r4 r8 | % m.60
  R2._\markup { \italic "dim." } \clef treble | % m.61

  % Page 8 (p03), System 1: mm. 62-65
  << { c'8 e'8 g'8\< c'8 f'8 g'8\! } \\ { c'4. c'4. } >> | % m.62
  << { c'8\> e'8 g'8 c'8 e'8 g'8\! } \\ { c'4. c'4. } >> | % m.63
  << { b8 f'8 g'8 b8 f'8 g'8 } \\ { b4. b4. } >> | % m.64
  << { c'8 e'8 g'8 c'8 e'8 g'8 } \\ { c'4. c'4. } >> | % m.65

  % System 2: mm. 66-69
  << { c'8 e'8 g'8\< c'8 f'8 g'8\! } \\ { c'4. c'4. } >> | % m.66
  << { c'8\> e'8 g'8 c'8 e'8 g'8\! } \\ { c'4. c'4. } >> | % m.67
  << { g8 b8 f'8\< g8 b8\! f'8\> } \\ { g4. g4. } >> | % m.68
  << { c'8 e'8 g'8 c'4\! r8 } \\ { c'4. c'4 s8 } >> \clef bass | % m.69

  % System 3: mm. 70-73
  << { b,8 d8 g8 b,8 d8 g8 } \\ { b,4. b,4. } >> | % m.70
  << { c8 e8 g8 c8 e8 g8 } \\ { c4. c4. } >> | % m.71
  << { g,8 d8 f8\< g,8 d8 f8\! } \\ { g,4. g,4. } >> | % m.72
  << { c8\> e8 g8 c8 e8 g8\! } \\ { c4. c4. } >> | % m.73

  % System 4: mm. 74-78
  << { b,8 d8 g8 b,8 d8 g8 } \\ { b,4. b,4. } >> | % m.74
  << { c8 e8 g8 c8 e8 g8 } \\ { c4. c4. } >> | % m.75
  << { g,8_\markup { \italic "cresc." } d8 f8 g,8 d8 f8 } \\ { g,4. g,4. } >> | % m.76
  <c e>4-! r8 r4 r8 | % m.77
  r4 r8 <g b f'>4.( | % m.78

  % System 5: mm. 79-84
  <c' e'>4)-! r8 r4 r8 | % m.79
  r4 r8 <g b f'>4.( | % m.80
  <c' e'>8)-! r8 r8 r4 <g c' e'>8( | % m.81
  <c' e'>8)-! r8 r8 r4 <g c' e'>8( | % m.82
  <c' e'>8)-! r8 r8 <g b d'>4.(\sf | % m.83
  <c' e'>8)-! r8 r8 <g b d'>4.(\sf | % m.84

  % System 6: mm. 85-90
  <c' e'>4)-! <g d'>8 <c' e'>4 <g d'>8 | % m.85
  <c' e'>4 <g d'>8 <c' e'>4 <g d'>8 | % m.86
  <c' e'>4-! r8 <c e g>4-. r8 | % m.87
  <c e g>4-! r8 <c e g>4-. r8 | % m.88
  <c e g>2.-^~ | % m.89
  <c e g>4 r8 r4 r8 \bar "|." | % m.90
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
  \midi { \tempo 4 = 72 }
}
