\version "2.26.0"

\header {
  title = "Kinderscenen, Op. 202 — No. 1 (La Poste aux Chèvres / Die Ziegenpost)"
  composer = "Theodor Oesten (1813-1870)"
  tagline = ##f
}

rh = {
  \clef treble
  \key c \major
  \time 4/4
  \tempo "Moderato"

  % Page 1 (PDF p. 3), System 1: Le cornet de postillon (pickup + mm. 1-4)
  \partial 4 \tuplet 3/2 { g'8-.\f e'8-. g'8-. } | % pickup
  c''2->~( c''8 r8) \tuplet 3/2 { g'8-. e'8-. g'8-. } | % m.1
  e''2->~( e''8 r8) \tuplet 3/2 { g''8-. e''8-. g''8-. } | % m.2
  g''4-> \tuplet 3/2 { e''8-. c''8-. e''8-. } g''4-> \tuplet 3/2 { e''8-. c''8-. e''8-. } | % m.3
  g''2.-> r4\fermata | % m.4

  % System 2: Les chèvres bèlent (mm. 5-6) & Le fouet claque (mm. 7-8)
  g'16-> g'16 g'16 g'16 g'16-. r16 r8 g'16-> g'16 g'16 g'16 g'16-. r16 r8 | % m.5
  g'16-> g'16 g'16 g'16 g'16-. r16 r8 r2\fermata | % m.6
  \ottava #1 \grace { c'''16( d'''16 e'''16 g'''16 } c''''8->) r8 r4 \grace { c'''16( d'''16 e'''16 g'''16 } c''''8->) r8 r4 | % m.7
  \grace { c'''16( d'''16 e'''16 g'''16 } c''''8->) r8 r4 \ottava #0 r2\fermata \bar "||" | % m.8

  % Allegro moderato, 2/4
  \time 2/4
  \tempo "Allegro moderato"

  % System 3: mm. 9-14
  c'''8-.\f-> c''8( e''8 g''8 | % m.9
  f''8 d''8 c''8-.) r8 | % m.10
  g'16\p g'16 g'16 g'16 g'8-. r8 | % m.11
  g'16 g'16 g'16 g'16 g'8-. r8 | % m.12
  c'''8-.\f-> c''8( e''8 g''8 | % m.13
  f''8 d''8 c''8-.) r8 | % m.14

  % System 4: mm. 15-20
  g'16\p g'16 g'16 g'16 g'8-. c''8-. | % m.15
  c''8-. r8 <e' g' c''>8-.\rfz r8 | % m.16
  a''16(\f g''16 f''16) r16 r16 dis''16-. g''8-. | % m.17
  a''16( g''16 f''16) r16 r16 dis''16-. g''8-. | % m.18
  a''16( g''16 f''16) r16 g''16( f''16 e''16) r16 | % m.19
  d''8-. d''8-. d''8-. r8 | % m.20

  % System 5: mm. 21-26
  a''16( g''16 f''16) r16 r16 dis''16-. g''8-. | % m.21
  a''16( g''16 f''16) r16 r16 dis''16-. g''8-. | % m.22
  a''16( g''16 f''16) r16 g''16( f''16 e''16) r16 | % m.23
  d''8-. d''8( e''8 f''8 | % m.24
  c'''8-.\f->) c''8( e''8 g''8 | % m.25
  f''8 d''8 c''8-.) r8 | % m.26

  % System 6: mm. 27-32
  g'16\p g'16 g'16 g'16 g'8-. r8 | % m.27
  g'16 g'16 g'16 g'16 g'8-. r8 | % m.28
  c'''8-.\f-> c''8( e''8 g''8 | % m.29
  f''8 d''8 c''8-.) r8 | % m.30
  g'16\p g'16 g'16 g'16 g'8-. c''8-. | % m.31
  c''8-. r8 <e' g' c''>8-.\rfz r8 \bar "||" | % m.32

  % Page 2 (PDF p. 4), Trio in F major: mm. 33-64
  \key f \major

  % System 1: mm. 33-40
  c''4->(\p d''8 f''8 | % m.33
  d''16 c''16 d''16 f''16 a''4 | % m.34
  g''4 f''4 | % m.35
  r8 g''8 a''4 | % m.36
  g''4 f''4 | % m.37
  r8 bes''8 c'''4 | % m.38
  bes''4 a''4 | % m.39
  g''4) r4 | % m.40

  % System 2: mm. 41-48
  c''4->(\p d''8 f''8 | % m.41
  d''16 c''16 d''16 f''16 a''4 | % m.42
  g''4 f''4 | % m.43
  r8 g''8 a''4 | % m.44
  g''4 f''4 | % m.45
  d''4 c''4 | % m.46
  f''8-.) r8 <a' c'' f''>8-.\f r8 | % m.47
  <a' c'' f''>8-. r8 r4 | % m.48

  % Repeat section: mm. 49-64
  \repeat volta 2 {
    % System 3: mm. 49-56
    c'''4->(\p bes''8 a''8 | % m.49
    aes''8 g''8 f''8 g''8 | % m.50
    f''4 e''4 | % m.51
    c''4 r4 | % m.52
    bes''4-> a''8 g''8 | % m.53
    aes''8 g''8 f''8 g''8 | % m.54
    f''4 e''4 | % m.55
    c''4 r4 | % m.56

    % System 4: mm. 57-64
    c''4-> d''8 f''8 | % m.57
    d''16 c''16 d''16 f''16 a''4 | % m.58
    g''4 f''4 | % m.59
    r8 g''8 a''4 | % m.60
    g''4 f''4 | % m.61
    d''4 c''4 | % m.62
    f''8-.) r8 <a' c'' f''>8-.\f r8 | % m.63
    <a' c'' f''>8-. r8 r4 | % m.64
  }
  \bar "||"

  % Return to C major: mm. 65-76
  \key c \major

  % System 5: mm. 65-70
  c'''8-.\f-> c''8( e''8 g''8 | % m.65
  f''8 d''8 c''8-.) r8 | % m.66
  g'16\p g'16 g'16 g'16 g'8-. r8 | % m.67
  g'16 g'16 g'16 g'16 g'8-. r8 | % m.68
  c'''8-.\f-> c''8( e''8 g''8 | % m.69
  f''8 d''8 c''8-.) r8 | % m.70

  % System 6: mm. 71-76
  g'16\p g'16 g'16 g'16 g'8-. c''8-. | % m.71
  c''8-. r8 <e' g' c''>8-.\rfz r8 | % m.72
  a''16(\f g''16 f''16) r16 r16 dis''16-. g''8-. | % m.73
  a''16( g''16 f''16) r16 r16 dis''16-. g''8-. | % m.74
  a''16( g''16 f''16) r16 g''16( f''16 e''16) r16 | % m.75
  d''8-. d''8-. d''8-. r8 | % m.76

  % Page 3 (PDF p. 5), System 1: mm. 77-82
  a''16( g''16 f''16) r16 r16 dis''16-. g''8-. | % m.77
  a''16( g''16 f''16) r16 r16 dis''16-. g''8-. | % m.78
  a''16( g''16 f''16) r16 g''16( f''16 e''16) r16 | % m.79
  d''8-. d''8( e''8 f''8 | % m.80
  c'''8-.\f->) c''8( e''8 g''8 | % m.81
  f''8 d''8 c''8-.) r8 | % m.82

  % System 2: mm. 83-88
  g'16\p g'16 g'16 g'16 g'8-. r8 | % m.83
  g'16 g'16 g'16 g'16 g'8-. r8 | % m.84
  c'''8-.\f-> c''8( e''8 g''8 | % m.85
  f''8 d''8 c''8-.) r8 | % m.86
  g'16\p g'16 g'16 g'16 g'8-. c''8-. | % m.87
  g'16_\markup { \italic "riten." } g'16 g'16 g'16 g'8-. r8 | % m.88

  % System 3: a tempo Coda (mm. 89-92)
  r16\f g'16(^\markup { \italic "a tempo" } a'16 b'16 c''16 d''16 e''16 f''16 | % m.89
  g''16 b'16 c''16 d''16 e''16 f''16 g''16 a''16 | % m.90
  b''16 c''16 d''16 e''16 f''16 g''16 a''16 b''16 | % m.91
  c'''8-.) <e'' g'' c'''>8-. <e'' g'' c'''>8-. <e'' g'' c'''>8-. | % m.92

  % System 4: mm. 93-97
  <e'' g''>8-. c''16( d''16 e''16 f''16 g''16 a''16 | % m.93
  b''16 c''16 d''16 e''16 f''16 g''16 a''16 b''16 | % m.94
  c'''16 e''16 f''16 g''16 a''16 b''16 c'''16 d'''16 | % m.95
  e'''8-.) <g'' c''' e'''>8-. <g'' c''' e'''>8-. <g'' c''' e'''>8-. | % m.96
  e'''16( f'''16 g'''16 f'''16 e'''16 d'''16 c'''16 b''16 | % m.97

  % System 5: mm. 98-102
  a''16 b''16 c'''16 b''16 a''16 g''16 f''16 e''16 | % m.98
  d''16 e''16 f''16 e''16 d''16 c''16 b'16 a'16 | % m.99
  g'16 a'16 b'16 a'16 g'16 f'16 e'16 d'16) | % m.100
  c'8-. d'8-. <c' e'>8-. <c' f'>8-. | % m.101
  <c' e'>8-. <c' f'>8-. <d' g'>8-. <e' g'>8-. | % m.102

  % System 6: mm. 103-109
  <d' f'>8-. <e' g'>8-. <f' a'>8-. <g' c''>8-. | % m.103
  <e' c''>8-. <f' c''>8-. <g' c''>8-. <c'' e''>8-. | % m.104
  <g' c''>8-. r8 <g' c'' e''>8-. r8 | % m.105
  <c'' e'' g''>8-. r8 <c'' e'' g''>8-. r8 | % m.106
  <e'' g'' c'''>4-. r4 | % m.107
  \ottava #1 <e''' g''' c''''>4-.\rfz r4 \ottava #0 | % m.108
  c'4-.\rfz r4\fermata \bar "|." | % m.109
}

lh = {
  \clef bass
  \key c \major
  \time 4/4

  % Page 1 (PDF p. 3), System 1: pickup + mm. 1-4
  \partial 4 r4 | % pickup
  R1 | % m.1
  R1 | % m.2
  R1 | % m.3
  r2. r4\fermata | % m.4

  % System 2: mm. 5-8
  <g bes cis' e'>8-.-> r8 r4 r2 | % m.5
  r2 r2\fermata | % m.6
  <e g c' e'>8-.-> r8 r4 <e g c' e'>8-.-> r8 r4 | % m.7
  <e g c' e'>8-.-> r8 r4 r2\fermata \bar "||" | % m.8

  % Allegro moderato, 2/4
  \time 2/4

  % System 3: mm. 9-14
  <c e g>8-. r8 <c e g>8-. r8 | % m.9
  <c e g>8-. <c e g>8-. <c e g>8-. r8 | % m.10
  g,8-. <f g>8-. g,8-. <f g>8-. | % m.11
  b,8-. <f g>8-. b,8-. <f g>8-. | % m.12
  <c e g>8-. r8 <c e g>8-. r8 | % m.13
  <c e g>8-. <c e g>8-. <c e g>8-. r8 | % m.14

  % System 4: mm. 15-20
  g,8-. <f g>8-. g,8-. <f g>8-. | % m.15
  <c e g>8-. r8 <c e g c'>8-.\rfz r8 | % m.16
  <g b d'>4-> <g c' e'>8-. <g c' e'>8-. | % m.17
  <g b d'>4-> <g c' e'>8-. <g c' e'>8-. | % m.18
  <g c' e'>8-. r8 <g b d'>8-. r8 | % m.19
  <g b d'>8-. <g b d'>8-. <g b d'>8-. r8 | % m.20

  % System 5: mm. 21-26
  <g b d'>4-> <g c' e'>8-. <g c' e'>8-. | % m.21
  <g b d'>4-> <g c' e'>8-. <g c' e'>8-. | % m.22
  <g c' e'>8-. r8 <g b d'>8-. r8 | % m.23
  <g b d'>8-. r8 r4 | % m.24
  <c e g>8-. r8 <c e g>8-. r8 | % m.25
  <c e g>8-. <c e g>8-. <c e g>8-. r8 | % m.26

  % System 6: mm. 27-32
  g,8-. <f g>8-. g,8-. <f g>8-. | % m.27
  b,8-. <f g>8-. b,8-. <f g>8-. | % m.28
  <c e g>8-. r8 <c e g>8-. r8 | % m.29
  <c e g>8-. <c e g>8-. <c e g>8-. r8 | % m.30
  g,8-. <f g>8-. g,8-. <f g>8-. | % m.31
  <c e g>8-. r8 <c e g c'>8-.\rfz r8 \bar "||" | % m.32

  % Page 2 (PDF p. 4), Trio in F major: mm. 33-64
  \key f \major
  \clef treble

  % System 1: mm. 33-40
  <f' a'>8( c'8 <f' a'>8 c'8) | % m.33
  <e' g'>8( c'8 <e' g'>8 c'8) | % m.34
  <e' g'>8( c'8 <e' g'>8 c'8) | % m.35
  <e' g'>8( c'8 <e' g'>8 c'8) | % m.36
  <e' g'>8( c'8 <e' g'>8 c'8) | % m.37
  <e' g'>8( c'8 <e' g'>8 c'8) | % m.38
  <e' g'>8( c'8 <e' g'>8 c'8) | % m.39
  <f' a'>8( c'8 <f' a'>8 c'8) | % m.40

  % System 2: mm. 41-48
  <f' a'>8( c'8 <f' a'>8 c'8) | % m.41
  <e' g'>8( c'8 <e' g'>8 c'8) | % m.42
  <e' g'>8( c'8 <e' g'>8 c'8) | % m.43
  <e' g'>8( c'8 <e' g'>8 c'8) | % m.44
  <e' g'>8( c'8 <e' g'>8 c'8) | % m.45
  <e' g'>8( c'8 <e' g'>8 c'8) | % m.46
  <f' a'>8-. r8 \clef bass <f a c'>8-.\f r8 | % m.47
  <f a c'>8-. r8 r4 | % m.48

  % Repeat section: mm. 49-64
  \repeat volta 2 {
    \clef treble
    % System 3: mm. 49-56
    <f' a'>8( c'8 <f' a'>8 c'8) | % m.49
    <f' aes'>8( c'8 <f' aes'>8 c'8) | % m.50
    <f' a'>8( c'8 <f' a'>8 c'8) | % m.51
    <f' a'>8( c'8 <f' a'>8 c'8) | % m.52
    <f' a'>8( c'8 <f' a'>8 c'8) | % m.53
    <f' aes'>8( c'8 <f' aes'>8 c'8) | % m.54
    <f' a'>8( c'8 <f' a'>8 c'8) | % m.55
    <f' a'>8( c'8 <f' a'>8 c'8) | % m.56

    % System 4: mm. 57-64
    <f' a'>8( c'8 <f' a'>8 c'8) | % m.57
    <e' g'>8( c'8 <e' g'>8 c'8) | % m.58
    <e' g'>8( c'8 <e' g'>8 c'8) | % m.59
    <e' g'>8( c'8 <e' g'>8 c'8) | % m.60
    <e' g'>8( c'8 <e' g'>8 c'8) | % m.61
    <e' g'>8( c'8 <e' g'>8 c'8) | % m.62
    <f' a'>8-. r8 \clef bass <f a c'>8-.\f r8 | % m.63
    <f a c'>8-. r8 r4 | % m.64
  }
  \bar "||"

  % Return to C major: mm. 65-76
  \key c \major
  \clef bass

  % System 5: mm. 65-70
  <c e g>8-. r8 <c e g>8-. r8 | % m.65
  <c e g>8-. <c e g>8-. <c e g>8-. r8 | % m.66
  g,8-. <f g>8-. g,8-. <f g>8-. | % m.67
  b,8-. <f g>8-. b,8-. <f g>8-. | % m.68
  <c e g>8-. r8 <c e g>8-. r8 | % m.69
  <c e g>8-. <c e g>8-. <c e g>8-. r8 | % m.70

  % System 6: mm. 71-76
  g,8-. <f g>8-. g,8-. <f g>8-. | % m.71
  <c e g>8-. r8 <c e g c'>8-.\rfz r8 | % m.72
  <g b d'>4-> <g c' e'>8-. <g c' e'>8-. | % m.73
  <g b d'>4-> <g c' e'>8-. <g c' e'>8-. | % m.74
  <g c' e'>8-. r8 <g b d'>8-. r8 | % m.75
  <g b d'>8-. <g b d'>8-. <g b d'>8-. r8 | % m.76

  % Page 3 (PDF p. 5), System 1: mm. 77-82
  <g b d'>4-> <g c' e'>8-. <g c' e'>8-. | % m.77
  <g b d'>4-> <g c' e'>8-. <g c' e'>8-. | % m.78
  <g c' e'>8-. r8 <g b d'>8-. r8 | % m.79
  <g b d'>8-. r8 r4 | % m.80
  <c e g>8-. r8 <c e g>8-. r8 | % m.81
  <c e g>8-. <c e g>8-. <c e g>8-. r8 | % m.82

  % System 2: mm. 83-88
  g,8-. <f g>8-. g,8-. <f g>8-. | % m.83
  b,8-. <f g>8-. b,8-. <f g>8-. | % m.84
  <c e g>8-. r8 <c e g>8-. r8 | % m.85
  <c e g>8-. <c e g>8-. <c e g>8-. r8 | % m.86
  g,8-. <f g>8-. g,8-. <f g>8-. | % m.87
  g,8-. <f g>8-. g,8-. <f g>8-. | % m.88

  % System 3: a tempo Coda (mm. 89-92)
  <c e g>8-. r8 r4 | % m.89
  R2 | % m.90
  R2 | % m.91
  r8 <c e g>8-. <c e g>8-. <c e g>8-. | % m.92

  % System 4: mm. 93-97
  <c e g>8-. r8 r4 | % m.93
  R2 | % m.94
  R2 | % m.95
  r8 <c e g>8-. <c e g>8-. <c e g>8-. | % m.96
  <c e g>8-. r8 r4 | % m.97

  % System 5: mm. 98-102
  r8 <c e g>8-. <c e g>8-. <c e g>8-. | % m.98
  <c e g>8-. r8 r4 | % m.99
  r8 <c e g>8-. <c e g>8-. <c e g>8-. | % m.100
  <c e g>8-. <c e g>8-. <c e g>8-. <c e g>8-. | % m.101
  <c e g>8-. <c e g>8-. <c e g>8-. <c e g>8-. | % m.102

  % System 6: mm. 103-109
  <c e g>8-. <c e g>8-. <c e g>8-. <c e g>8-. | % m.103
  <c e g>8-. <c e g>8-. <c e g>8-. <c e g>8-. | % m.104
  <c e g>8-. r8 <c e g>8-. r8 | % m.105
  <c e g>8-. r8 <c e g>8-. r8 | % m.106
  <c e g>4-. r4 | % m.107
  <c e g c'>4-.\rfz r4 | % m.108
  <c e g c'>4-.\rfz r4\fermata \bar "|." | % m.109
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
  \midi { \tempo 4 = 108 }
}
