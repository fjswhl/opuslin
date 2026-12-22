\version "2.26.0"

\header {
  title = "The School of Velocity, Op. 299 — No. 20"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key c \major
  \time 3/4
  \tempo "Molto vivace" 2. = 63

  e'16[\mf e'' d'' e''] c''[ e'' b' e''] a'[ e'' g' e''] | % m.1
  f'16[ f'' e'' f''] d''[ f'' c'' f''] b'[ f'' a' f''] | % m.2
  g'16[ g'' f'' g''] e''[ g'' d'' g''] c''[ g'' b' g''] | % m.3
  a'16[ a'' g'' a''] f''[ a'' e'' a''] d''[ a'' c'' a''] | % m.4
  b'16[ b'' ais'' b''] b'[ a''! gis'' a''] b'[ g''! fis'' g''] | % m.5
  e'16[ e'' dis'' e''] f'[ e'' dis'' e''] g'[ e'' dis'' e''] | % m.6
  fis'16[ e'' dis'' e''] e'[ d''! cis'' d''] e'[ c''! b' c''] | % m.7
  f'16[_\markup { \italic "cresc." } b' ais' b'] f'[ c'' b' c''] f'[ d'' cis'' d''] | % m.8
  e'16[ e'' fis' e''] g'[ e'' e' e''] fis'[ e'' g' e''] | % m.9
  c''16[ e'' dis'' e''] c''[ a'' c'' g''] c''[ fis'' c'' e''] | % m.10
  d'16[ d'' e' d''] fis'[ d'' d' d''] e'[ d'' fis' d''] | % m.11
  b'16[ d'' cis'' d''] b'[ g'' b' fis''] b'[ e'' b' d''] | % m.12
  c'16[ c'' d' c''] e'[ c'' c' c''] d'[ c'' e' c''] | % m.13
  fis'16[ c'' b' c''] fis'[ fis'' fis' e''] fis'[ d'' fis' c''] | % m.14
  b'16[\f\< g' c'' g'] d''[ g' e'' g'] fis''[ g' g'' g']\! | % m.15
  a''16[\> g' g'' g'] fis''[ g' e'' g'] d''[ d' c'' fis']\! | % m.16
  b'16[\< g' c'' g'] d''[ g' e'' g'] fis''[ g' g'' g']\! | % m.17
  a''16[\> g' g'' g'] fis''[ g' e'' g'] d''[ d' c'' fis']\! | % m.18
  b'16[ g' d'' g'] e''[ g' c'' g'] cis''[ a' e'' a'] | % m.19
  fis''16[ a' d'' a'] dis''[ b' fis'' b'] g''[ b' e'' b'] | % m.20
  e''16[ c'' g'' c''] a''[ c'' fis'' c''] c'''[\ff fis'' c''' g''] | % m.21
  c'''16[ fis'' c''' g''] c'''[ fis'' c''' g''] c'''[ fis'' c''' g''] | % m.22
  c'''16[ fis'' b'' g''] a''[ e'' g'' d''] e''[ c'' d'' b'] | % m.23
  d''16[\sf a' g'' d''] fis''[ c'' e'' b'] d''[ a' cis'' bes'] | % m.24
  d''16[\sf a' g'' d''] fis''[ c''! e'' b'!] d''[ a' cis'' bes'] | % m.25
  d''16[_\markup { \italic "dimin." } a' cis'' bes'] d''[ a' cis'' bes'] d''[ a' b'! a'] | % m.26
  b'!16[\p b''! c'' b''] d''[ b'' b' b''] e''[ a'' c'' b''] | % m.27
  c''16[_\markup { \italic "cresc." } c''' d'' c'''] e''[ c''' c'' c'''] f''![ b'' d'' c'''] | % m.28
  d''16[ d''' e'' d'''] f''[ d''' d'' d'''] g''[ c''' e'' d'''] | % m.29
  e''16[ e''' f'' e'''] g''[ e''' e'' e'''] a''[ d''' f'' e'''] | % m.30
  \ottava #1
  f''16[\f f''' g'' f'''] a''[ f''' f'' f'''] b''[ f''' a'' f'''] | % m.31
  d'''16[ f''' dis''' e'''] d'''!16[ f''' e''' c'''] b''[ d''' c''' a''] | % m.32
  \ottava #0
  g''16[ b'' a'' f''] e''[ g'' f'' d''] c''[ e'' d'' b'] | % m.33
  a'16[ c'' b' g'] f'[ a' g' e'] d'[_\markup { \italic "dimin." } f' e' c'] | % m.34
  \clef bass
  b16[ d' c' a] g[ b a fis] g[ b a fis] | % m.35
  g16[ b a fis] g[ b a fis] g[ b a fis] \clef treble | % m.36
  g16[_\markup { \italic "cresc." } g' a a'] b[ b' c' c''] d'[ d'' e' e''] | % m.37
  f'16[ f'' g' g''] a'[ a'' b' b''] c''[ c''' d'' d'''] | % m.38
  e''16[\f e''' d''' e'''] \ottava #1 c'''[ e''' b'' e'''] a''[ e''' g'' e'''] | % m.39
  f''16[ f''' e''' f'''] d'''[ d'''' c''' c''''] b''[ b''' a'' a'''] | % m.40
  g''16[ g''' f''' g'''] e'''[ e'''' d''' d''''] c'''[ c'''' b'' b'''] | % m.41
  a''16[ a''' g''' a'''] f'''[ f'''' e''' e''''] d'''[ d'''' c''' c''''] | % m.42
  c'''16[\ff b''' d''' c''''] b''[ a''' c''' b'''] a''[ g''' b'' a'''] | % m.43
  g''16[ f''' a'' g'''] f''[ e''' g'' f'''] e''[ d''' f'' e'''] | % m.44
  \ottava #0
  d''16[ c''' e'' d'''] c''[_\markup { \italic "dimin." } b'' d'' c'''] b'[ a'' c'' b''] | % m.45
  a'16[ g'' b' a''] g'[ f'' a' g''] f'[ e'' g' f''] | % m.46
  e'16[ d'' f' e''] d'[ c'' e' d''] c'[ b' d' c''] | % m.47
  b16[ a' c' b'] a[ g' b a'] g[ f' a g'] | % m.48
  e'16[\p\< c' f' c'] g'[ c' c''\!\> c'] b'[ c' a' c']\! | % m.49
  g'16[\< c' fis' c'] g'[ c' c''\!\> c'] b'[ c' a' c']\! | % m.50
  g'16[ c' fis' c'] g'[ c' gis' c'] a'[ g f'! g] | % m.51
  e'16[ g dis' g] e'[ g g' g] f'[ g d'! g] | % m.52
  e'16[\< c' f' c'] g'[ c' c''\!\> c'] b'[ c' a' c']\! | % m.53
  g'16[\< c' fis' c'] g'[ c' c''\!\> c'] b'[ c' a' c']\! | % m.54
  g'16[ c' fis' c'] g'[ c' gis' c'] a'[ g f'! g] | % m.55
  e'16[ g dis' g] e'[ g g' g] f'[ g d'! g] | % m.56
  c'16[ e e' c'] e'[_\markup { \italic "cresc." } g g' e'] g'[ c' c'' g'] | % m.57
  c''16[ e' e'' c''] e''[ g' g'' e''] g''[ c'' c''' g''] | % m.58
  c'''16[ e'' e''' c'''] \ottava #1 e'''[ g'' g''' e'''] g'''[ c''' c'''' g'''] | % m.59
  c''''16[\ff e''' e'''' c''''] e''''8 r8 <c''' e''' g''' c''''>8 r8 | % m.60
  <c''' e''' g''' c''''>8 r8 \ottava #0 <c' e' g' c''>8 r8 r4 | % m.61
  \bar "|."
}

lower = {
  \clef bass
  \key c \major
  \time 3/4

  c16[ c' b c'] a[ c' g c'] f[ c' e c'] | % m.1
  d16[ d' c' d'] b[ d' a d'] g[ d' f d'] | % m.2
  e16[ e' d' e'] c'[ e' b e'] a[ e' g e'] | % m.3
  f16[ f' e' f'] d'[ f' c' f'] b[ f' a f'] | % m.4
  g16[ f' e' f'] g[ e' dis' e'] g[ d'! cis' d'] | % m.5
  c!16[ c'! b c'] d[ c' b c'] e[ c' b c'] | % m.6
  d16[ c' b c'] d[ b ais b] d[ a! gis a] | % m.7
  g,!16[ g! fis g] a,[ a gis a] b,[ b ais b] | % m.8
  c16[ c' d c'] e[ c' c c'] d[ c' e c'] | % m.9
  fis16[ c' b c'] fis[ fis' fis e'] fis[ d' fis c'] | % m.10
  b,16[ b c b] d[ b b, b] c[ b d b] | % m.11
  e16[ b ais b] e[ e' e d'] e[ c' e b] | % m.12
  a,16[ a b, a] c[ a a, a] b,[ a c a] | % m.13
  d16[ a gis a] d[ d' d c'] d[ b d a] | % m.14
  g,16[ g a g] b[ g c' g] d'[ g e' g] | % m.15
  fis'16[ g e' g] d'[ g c' g] b[ d a d] | % m.16
  g,16[ g a g] b[ g c' g] d'[ g e' g] | % m.17
  fis'16[ g e' g] d'[ g c' g] b[ d a d] | % m.18
  g,16[ g b, g] c[ g e g] a,[ a cis a] | % m.19
  d16[ a fis a] b,[ b dis b] e[ b g b] | % m.20
  c16[ c' e c'] fis[ c' a c'] \clef treble d'[ g' es' g'] | % m.21
  d'16[ g' es' g'] d'[ g' es' g'] d'[ g' es' g'] | % m.22
  d'16[ g' d' a'] d'[ c'' d' b'] d'[ a' d' g'] | % m.23
  d'16[ fis' d' b'] d'[ a' d' g'] d'[ fis' d' g'] | % m.24
  d'16[ fis' d' b'] d'[ a' d' g'] d'[ fis' d' g'] | % m.25
  d'16[ fis' d' g'] d'[ fis' d' g'] d'[ fis' d' g'] | % m.26
  g16[ g' a g'] b[ g' g g'] c'[ g' a g'] | % m.27
  a16[ g' b g'] c'[ g' a g'] d'[ g' b g'] | % m.28
  b16[ g' c' g'] d'[ g' b g'] e'[ g' c' g'] | % m.29
  c'16[ c'' d' c''] e'[ c'' c' c''] f'[ b' d' b'] | % m.30
  d'16[ c'' e' c''] f'[ c'' d' c''] g'[ f'' a' f''] | % m.31
  b'16[ g'' c'' g''] f''[ a'' e'' g''] d''[ f'' c'' e''] | % m.32
  g'16[ b' f' a'] e'[ g' d' f'] c'[ e' b d'] \clef bass | % m.33
  a16[ c' g b] f[ a e g] d[ f c e] | % m.34
  d16[ f c e] b,[ d c es] b,[ d c es] | % m.35
  b,16[ d c es] b,[ d c es] b,[ d c es] | % m.36
  b,16[ d c e!] d[ f! e g] f[ a g b] \clef treble | % m.37
  a16[ c' b d'] c'[ e' d' f'] d'[ g' b g'] | % m.38
  c'16[ c'' b' c''] a'[ c'' g' c''] f'[ c'' e' c''] | % m.39
  d'16[ d'' c'' d''] b'[ d'' a' d''] g'[ d'' f' d''] | % m.40
  e'16[ e'' d'' e''] c''[ e'' b' e''] a'[ e'' g' e''] | % m.41
  f'16[ f'' e'' f''] d''[ f'' c'' f''] b'[ f'' a' f''] | % m.42
  g'16[ g'' f'' g''] c''[ f'' d'' f''] b'[ e'' c'' e''] | % m.43
  a'16[ d'' b' d''] g'[ c'' a' c''] f'[ b' g' b'] | % m.44
  e'16[ a' f' a'] d'[ g' e' g'] c'[ f' d' f'] \clef bass | % m.45
  b16[ e' c' e'] a[ d' b d'] g[ c' a c'] | % m.46
  f16[ b g b] e[ a f a] d[ g e g] | % m.47
  c16[ f d f] b,[ e c e] a,[ d b, d] | % m.48
  c,16[ c d c] e[ c a c] g[ c f c] | % m.49
  e16[ c dis c] e[ c a c] g[ c f c] | % m.50
  e16[ c dis c] e[ c e b,] f![ g,! d! g,] | % m.51
  c16[ g, b, g,] c[ g, e g,] d![ g, b, g,] | % m.52
  c,16[ c d c] e[ c a c] g[ c f c] | % m.53
  e16[ c dis c] e[ c a c] g[ c f c] | % m.54
  e16[ c dis c] e[ c e b,] f![ g,! d! g,] | % m.55
  c16[ g, b, g,] c[ g, e g,] d![ g, b, g,] | % m.56
  c16[ c, c g,] c[ e, e c] e[ g, g e] | % m.57
  g16[ c c' g] c'[ e e' c'] \clef treble e'[ g g' e'] | % m.58
  g'16[ c' c'' g'] c''[ e' e'' c''] e''[ g' g'' e''] | % m.59
  g''16[ c'' c''' g''] c'''8 r8 <c' e' g' c''>8 r8 | % m.60
  <c' e' g' c''>8 r8 \clef bass <c, e, g, c>8 r8 r4 | % m.61
  \bar "|."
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
    \tempo 2. = 63
  }
}
