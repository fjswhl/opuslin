\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 31"
  subtitle = "Practice in the Passing under of the Thumb"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key a \minor
  \time 3/4
  \tempo "Vivace." 2. = 58

  % Page 1 (p. 54), System 1 (m. 1-4)
  a16\p c' e' a' a'' e'' c'' a' e' c' a a' | % m.1
  b16 d' gis' b' b'' gis'' e'' b' e' d' b b' | % m.2
  c'16 e' a' c'' c''' a'' e'' c'' a' e' c' c'' | % m.3
  b16 d' gis' b' b'' gis'' e'' b' e' d' b b' | % m.4

  % System 2 (m. 5-8)
  d'16 f' a' d'' d''' a'' f'' d'' a' f' d' d'' | % m.5
  c'16 e' a' c'' c''' a'' e'' c'' a' e' c' c'' | % m.6
  b16 f' a' b' b'' a'' fis'' b' a' fis' b a' | % m.7
  gis'16 b' gis' e' dis'' e'' d''! b' gis' e' d' b | % m.8

  % System 3 (m. 9-12)
  a16 c' e' a' a'' e'' c'' a' e' c' a a' | % m.9
  b16_\markup { \italic "cresc." } d' gis' b' b'' gis'' e'' b' e' d' b b' | % m.10
  c'16 e' a' c'' c''' a'' e'' c'' a' e' c' c'' | % m.11
  d'16 g'! b' d'' d''' b'' g''! d'' b' g' d' d'' | % m.12

  % System 4 (m. 13-16)
  e'16\f g' c'' e'' e''' c''' g'' e'' c'' g' e' e'' | % m.13
  d'16 f' bes' d'' d''' bes'' f'' d'' bes' f' d' d'' | % m.14
  c''16\p e'' a'' c''' d'' gis'' b'' d''' b' e'' gis'' b'' | % m.15
  a'16 c'' a'' e'' c'' a' e' c' a8 r8 | % m.16

  % System 5 (m. 17-20)
  <e' g' c''>8\f r8 <c'' e'' g'' c'''>8 r8 <e' g' c''>8 r8 | % m.17
  <d' f' b' d''>8 r8 <f'' b'' d''' f'''>2\sf | % m.18
  <e'' c''' e'''>8\p r8 <f'' d''' f'''>8 r8 <e'' c''' e'''>8 r8 | % m.19
  <d'' b'' d'''>8 r8 r4 r4 | % m.20

  % Page 2 (p. 55), System 1 (m. 21-24)
  <f' a' d''>8\f r8 <d'' f'' a'' d'''>8 r8 <f' a' d''>8 r8 | % m.21
  <e' g' cis'' e''>8 r8 <e'' g'' cis''' e'''>2\sf | % m.22
  <f'' a'' f'''>8\p r8 <e'' a'' e'''>8 r8 <dis'' a'' dis'''>8 r8 | % m.23
  <e'' gis'' e'''>4 r4 r4 | % m.24

  % System 2 (m. 25-28)
  b'''16^\markup { \italic "leggiero." } b'' a'' fis'' b' fis'' a'' b'' b''' a''' fis''' b'' | % m.25
  b'''16 b'' gis'' e'' b' e'' gis'' b'' b''' gis''' e''' b'' | % m.26
  b'''16 b'' fis'' dis'' b' dis'' fis'' b'' dis''' a''' fis''' dis''' | % m.27
  e'''16 e'' fis'' gis'' a'' b'' cis''' dis''' \ottava #1 e''' fis''' gis''' a''' | % m.28

  % System 3 (m. 29-32)
  b'''16_\markup { \italic "cresc." } b'' a'' fis'' b' fis'' a'' b'' b''' a''' fis''' b'' | % m.29
  b'''16 b'' gis'' e'' b' e'' gis'' b'' b''' gis''' e''' b'' | % m.30
  dis'''16 cis''' b'' cis''' dis''' e''' fis''' gis''' a''' b''' cis'''' dis'''' | % m.31
  e''''16\f b''' gis''' e''' dis''' a'' e'' dis''' d'''! b'' e'' d''' | % m.32
  \ottava #0

  % System 4 (m. 33-36)
  c'''!16 a'' e'' c''' b'' f''! b' b'' a'' fis'' c'' a'' | % m.33
  e'''16\fz b'' gis'' e'' dis'' a' e' dis'' d''! b' e' d'' | % m.34
  c''16 a' e' c'' b' f' b b' a' fis' c' a' | % m.35
  <e' gis' b'>8\ff r8 <e'' gis'' b'' e'''>8 r8 <e' gis' b'>4~ | % m.36

  % System 5 (m. 37-40)
  <e' gis' b'>8 r8 <e'' gis'' b'' e'''>8 r8 <e' gis' b'>4~ | % m.37
  <e' gis' b'>8 r8 <e'' gis'' b'' e'''>8 r8 b'16 e' d'' b' | % m.38
  gis'16^\markup { \italic "dim." } e' d' \change Staff = "lower" b \change Staff = "upper" r2 | % m.39
  a16\p c' e' a' a'' e'' c'' a' e' c' a a' | % m.40

  % System 6 (m. 41-44)
  b16 d' gis' b' b'' gis'' e'' b' e' d' b b' | % m.41
  c'16 e' a' c'' c''' a'' e'' c'' a' e' c' c'' | % m.42
  b16 d' gis' b' b'' gis'' e'' b' e' d' b b' | % m.43
  d'16 f' a' d'' d''' a'' f'' d'' a' f' d' d'' | % m.44

  % Page 3 (p. 56), System 1 (m. 45-48)
  c'16 e' a' c'' c''' a'' e'' c'' a' e' c' c'' | % m.45
  b16 f' a' b' b'' a'' fis'' b' a' fis' b a' | % m.46
  gis'16 b' gis' e' dis'' e'' d''! b' gis' e' d' b | % m.47
  <c' e' a'>8\f r8 <a' c'' e'' a''>8 r8 <c' e' a'>8 r8 | % m.48

  % System 2 (m. 49-52)
  <b d' gis' b'>8 r8 <b' d'' gis'' b''>2-> | % m.49
  <cis' e' bes' cis''>8 r8 <e'' g'' bes'' cis'''>8 r8 <cis' e' bes' cis''>8 r8 | % m.50
  <d' a' d''>8 r8 <d'' a'' d''' f'''>2-> | % m.51
  <f' gis' b'! f''>8 r8 <f'' gis'' b''! f'''>8 r8 <f' gis' b' f''>8 r8 | % m.52

  % System 3 (m. 53-56)
  <e' a' e''>8 r8 <e'' a'' c''' e'''>8 r8 <d'' f'' b'' d'''>8 r8 | % m.53
  <c'' e'' a'' c'''>8 r8 <e'' a'' c''' e'''>2-> | % m.54
  <b' e'' gis'' b''>8 r8 <e'' gis'' b'' e'''>2-> | % m.55
  a'''16\ff a'' e'' c'' a' c'' e'' a'' a''' e''' c''' a'' | % m.56

  % System 4 (m. 57-60)
  g'''!16 g''! e'' cis'' g'! cis'' e'' g'' g''' e''' cis''' g'' | % m.57
  f'''16 f'' d'' a' f' a' d'' f'' f''' d''' a'' f'' | % m.58
  e'''16-> gis'' e'' gis'' d'''-> gis'' e'' gis'' b''-> gis'' e'' gis'' | % m.59
  a'''16 a'' e'' c'' a' c'' e'' a'' a''' e''' c''' a'' | % m.60

  % System 5 (m. 61-64)
  g'''!16 g''! e'' cis'' g'! cis'' e'' g'' g''' e''' cis''' g'' | % m.61
  f'''16 f'' d'' a' f' a' d'' f'' f''' d''' a'' f'' | % m.62
  e'''16-> gis'' e'' gis'' d'''-> gis'' e'' gis'' b''-> gis'' e'' gis'' | % m.63
  \ottava #1
  c'''16 e'' a'' c''' e''' a''' c'''' e'''' e''' d''' c''' b'' | % m.64

  % System 6 (m. 65-68)
  c'''16 e'' a'' c''' e''' a''' c'''' e'''' e''' d''' c''' b'' | % m.65
  c'''16 e'' a'' c''' e''' a''' e'''' c'''' a''' e''' c''' a'' | % m.66
  \ottava #0
  e''16 e''' c''' a'' e'' c'' a' e' \change Staff = "lower" c' a e c \change Staff = "upper" | % m.67
  r4 <a' c'' e'' a''>2\fz\fermata \bar "|." | % m.68
}

lower = {
  \clef bass
  \key a \minor
  \time 3/4

  % Page 1 (p. 54), System 1 (m. 1-4)
  <a,, a,>8 r8 <c e a c'>8 r8 <a,, a,>8 r8 | % m.1
  <e, e>8 r8 <e gis b>4.->^\markup { \italic "ten." } r8 | % m.2
  <c c'>8 r8 <e a c' e'>8 r8 <c c'>8 r8 | % m.3
  <e, e>8 r8 <e gis b>4.->^\markup { \italic "ten." } r8 | % m.4

  % System 2 (m. 5-8)
  <d, d>8 r8 <f a d' f'>8 r8 <d, d>8 r8 | % m.5
  <c, c>8 r8 <e a c' e'>8 r8 <c, c>8 r8 | % m.6
  <d, d>8 r8 <dis, dis>8 r8 <b,, b,>8 r8 | % m.7
  <e, e>8 r8 <e gis b>8 r8 r4 | % m.8

  % System 3 (m. 9-12)
  <a,, a,>8 r8 <c e a c'>8 r8 <a,, a,>8 r8 | % m.9
  <e, e>8 r8 <e gis b>4.-> r8 | % m.10
  <c c'>8 r8 <e a c' e'>8 r8 <c c'>8 r8 | % m.11
  <g,! g!>8 r8 <g b d'>4.-> r8 | % m.12

  % System 4 (m. 13-16)
  <c, c>8 r8 <g c' e'>8 r8 <c, c>8 r8 | % m.13
  <d, d>8 r8 <f bes d'>8\sf r8 <d, d>8-> r8 | % m.14
  <e, a, e>8 r8 <e gis b e'>8 r8 <e gis b d'>8 r8 | % m.15
  <a, c e a>8 r8 r4 r4 | % m.16

  % System 5 (m. 17-20)
  c,16 c e g c' g e c c, e, g, c | % m.17
  g,16 g b d' f' d' b g g, b, d g | % m.18
  c16 g c' g b, g b g c g c' g | % m.19
  g,16 g b d' f' d' b g g, b, d g | % m.20

  % Page 2 (p. 55), System 1 (m. 21-24)
  d,16 d f a d' a f d d, f, a, d | % m.21
  a,16 a cis' e' g' e' cis' a a, cis e a | % m.22
  d16 a d' a e a e' a f a f' a | % m.23
  e16 gis e' b gis e b, gis, e, gis, b, e | % m.24

  % System 2 (m. 25-28)
  <dis, dis>8^\markup { \italic "dolce." } r8 <fis b>4( dis8) r8 | % m.25
  <e, e>8 r8 <gis b>4( e8) r8 | % m.26
  <b,, b,>8 r8 <fis a b>4( b,8) r8 | % m.27
  <e, e>8 r8 <e gis>4( b,8) r8 | % m.28

  % System 3 (m. 29-32)
  <dis, dis>8 r8 <fis b>4( dis8) r8 | % m.29
  <e, e>8 r8 <gis b>4( e8) r8 | % m.30
  <b,, b,>8 r8 <fis a b>4( b,8) r8 | % m.31
  << { e2.~ | % m.32
       e8 r8 } \\
     { e,4( fis,4 gis,4 | % m.32
       a,8) s8 } >> <d, d>8 r8 <dis, dis>8 r8 | % m.33
  << { e2.~ | % m.34
       e8 r8 } \\
     { e,4( fis,4 gis,4 | % m.34
       a,8) s8 } >> <d, d>8 r8 <dis, dis>8 r8 | % m.35
  e,16 e gis b e' b gis e b, e d b, | % m.36

  % System 5 (m. 37-40)
  e,16 e gis b e' b gis e b, e d b, | % m.37
  e,16 gis, b, e gis b e' gis' r4 | % m.38
  s4 gis16 e d b, gis, e, d, b,, | % m.39
  <a,, a,>8 r8 <c e a c'>8 r8 <a,, a,>8 r8 | % m.40

  % System 6 (m. 41-44)
  <e, e>8\sustainOn r8 <e gis b>4.-> r8\sustainOff | % m.41
  <a,, a,>8 r8 <e a c' e'>8 r8 <a,, a,>8 r8 | % m.42
  <e, e>8\sustainOn r8 <e gis b>4.-> r8\sustainOff | % m.43
  <d, d>8 r8 <f a d' f'>8 r8 <d, d>8 r8 | % m.44

  % Page 3 (p. 56), System 1 (m. 45-48)
  <c, c>8 r8 <e a c' e'>8 r8 <c, c>8 r8 | % m.45
  <d, d>8 r8 <dis, dis>8 r8 <b,, b,>8 r8 | % m.46
  <e, e>8 r8 <e gis b>8 r8 r4 | % m.47
  a,,16 a, c e a e c a, a,, c, e, a, | % m.48

  % System 2 (m. 49-52)
  e,16 e gis b d' b gis e e, gis, b, e | % m.49
  g,!16 g! bes e' g' e' bes g g, bes, e g | % m.50
  f,16 f a d' f' d' a f f, a, d f | % m.51
  d,16 d gis b d' b gis d d, gis, b, d | % m.52

  % System 3 (m. 53-56)
  c,16 c e a c' a e c d, f, a, d | % m.53
  e,16 e a c' e' c' a e e, a, c e | % m.54
  e,16 e gis b e' b gis e e, gis, b, e | % m.55
  a,,16 a, c e a e c a, a,, c, e, a, | % m.56

  % System 4 (m. 57-60)
  a,,16 a, cis e a e cis a, a,, cis, e, a, | % m.57
  a,,16 a, d f a f d a, a,, d, f, a, | % m.58
  a,,16 e, b, e, a,, e, b, e, a,, e, b, e, | % m.59
  a,,16 a, c e a e c a, a,, c, e, a, | % m.60

  % System 5 (m. 61-64)
  a,,16 a, cis e a e cis a, a,, cis, e, a, | % m.61
  a,,16 a, d f a f d a, a,, d, f, a, | % m.62
  a,,16 e, b, e, a,, e, b, e, a,, e, b, e, | % m.63
  <a,, a,>8 r8 <e a c' e'>8 r8 <e, gis, b, e>8 r8 | % m.64

  % System 6 (m. 65-68)
  <a,, a,>8 r8 <e a c' e'>8 r8 <e, gis, b, e>8 r8 | % m.65
  <a,, a,>8\sustainOn r8 <a, c e a>2~ | % m.66
  <a, c e a>2 r4 | % m.67
  <a,, c, e, a,>8\fz r8 <a, c e a>2\fermata\sustainOff \bar "|." | % m.68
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
    \tempo 2. = 58
  }
}
