\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 14"
  subtitle = "Chord-Passages"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key g \minor
  \time 4/4
  \tempo "Allegro" 4 = 160

  \clef bass g16\f d bes g \clef treble d'16 bes g' d' bes'16 g' d'' bes' g''16 d'' bes'' g'' | % m.1
  d'''16 a'' fis'' a'' d''16 fis'' a' d'' fis'16 a' d' fis' a16 d' fis a | % m.2
  d'16 a fis' d' a'16 fis' d'' a' fis''16 d'' a'' fis'' d'''16 a'' fis''' d''' | % m.3
  g'''16 d''' bes'' d''' g''16 bes'' d'' g'' bes'16 d'' g' bes' d'16 g' bes d' | % m.4
  f'!16 d' aes' f' d''16 aes' f'' d'' aes''16 f'' d''' aes'' f'''16 d''' aes''' f''' | % m.5
  ees'''16 g''' c''' ees''' g''16 c''' ees'' g'' c''16 ees'' g' c'' ees'16 g' c' ees' | % m.6
  e'16\fz g' bes' g' e''16 bes' g'' e'' bes''16 g'' e''' bes'' \ottava #1 g'''16 e''' bes''' g''' | % m.7
  fis'''16 a''' d'''' d''' \ottava #0 a''16 fis'' d''' d'' a'16 fis' d'' d' c'16 d' a d' | % m.8
  bes16 d' g' bes' d''16 bes' g'' d'' bes''16 g'' d''' bes'' \ottava #1 g'''16 d''' bes''' g''' | % m.9
  d''''16 a''' fis''' d''' \ottava #0 a''16 d''' fis'' a'' d''16 fis'' a' d'' fis'16 a' d' a' | % m.10
  b'16 aes' d'' b' aes''16 d'' b'' aes'' \ottava #1 d'''16-\markup { \italic "più" \dynamic f } b'' aes''' d''' b'''16 aes''' d'''' b''' | % m.11
  c''''16 g''' e'''! g''' c'''16 e''' g'' c''' \ottava #0 e''16 g'' c'' e'' g'16 c'' c' g' | % m.12
  c''16 g' c'' g' ees''!16 c'' g'' ees'' \ottava #1 c'''16 g'' ees''' c''' g'''16 ees''' c'''' g''' | % m.13
  c''''16\sf a''' fis''' a''' d'''16 a''' c''' d''' bes'''16\sf g''' e'''! g''' bes''16 e''' g'' bes'' \ottava #0 | % m.14
  d'''16 bes'' g'' bes'' d''16 g'' bes' d'' fis''16 d'' c'' d'' a'16 d'' fis' a' | % m.15

  bes'16_\markup { \italic "dim." } d'' g'' d'' bes'16 g' d' bes g16 bes d' g' f!16 c' ees' f'! | % m.16
  d'16\p-\markup { \italic "dolce." } bes f' d' bes'16 f' d'' bes' f''16 d'' bes'' f'' \ottava #1 d'''16 bes'' f''' d''' | % m.17
  c'''16 a'' f''' c''' a'''16 f''' c'''' a''' \ottava #0 f'''16 c''' a'' f'' ees''16 c'' a' c' | % m.18
  f'16 d' bes' f' d''16 bes' f'' d'' bes''16 f'' d''' bes'' f'''16 d''' bes''' f''' | % m.19
  \ottava #1 ees'''16 c''' a''' ees''' c''''16 a''' ees'''' c'''' a'''16 ees''' c''' a'' \ottava #0 ees''16 c'' a' ees' | % m.20
  g'16 ees' bes' g' ees''16 bes' g'' ees'' bes''16 g'' ees''' bes'' \ottava #1 g'''16 ees''' bes''' g''' | % m.21
  f'''16 f'''' bes''' d'''' f'''16 bes''' d''' f''' ees'''16 ees'''' g''' c'''' ees'''16 g''' c''' ees''' | % m.22
  d'''16 d'''' f''' bes''' d'''16 f''' bes'' d''' c'''16 c'''' f''' a''' c'''16 f''' a'' c''' \ottava #0 | % m.23
  bes''16\p-\markup { \italic "dolce." }( d''' f''' f'' bes'16 f' d'' f'' bes''16 d''' f''' f'' bes'16 f' d'' f'') | % m.24
  c'''16\( ees''' f''' f'' c''16\< f' ees'' f'' \ottava #1 a''16 c''' ees''' f''' \grace { a'''16( c'''' } ees''''16-!)\)\! \ottava #0 r16 c'''16 a'' | % m.25
  bes''16( d''' f''' f'' bes'16 f' d'' f'' bes''16 d''' f''' f'' bes'16 f' d'' f'') | % m.26
  bes''16\( ees''' g''' g'' bes'16\< g' ees'' g'' \ottava #1 g''16 bes'' ees''' g''' \grace { bes'''16( ees'''' } g''''16-!)\)\! \ottava #0 r16 ees'''16 bes'' | % m.27

  bes''16\f ees''' g''' ees''' bes''16 ees''' g'' bes'' ees''16 g'' bes' ees'' g'16 bes' ees' g' | % m.28
  r16 b''16\sf d''' b'' g''16 b'' d'' g'' b'16 d'' g' b' d'16 g' b d' | % m.29
  r16 ees'''16 g''' ees''' c'''16 ees''' g'' c''' e''16 g'' c'' e'' g'16 c'' e' g' | % m.30
  r16 cis'''16\sf e''' cis''' a''16 cis''' e''! a'' cis''16 e'' a' cis'' e'!16 a' cis' e' | % m.31
  r16 fis'''16\sf a''' fis''' d'''16 fis''' a'' d''' fis''16\sf a'' d'' fis'' a'16 d'' fis' a' | % m.32
  \ottava #1 r16 g'''16\sf bes''' g''' d'''16 g''' bes'' d''' \ottava #0 g''16\sf bes'' d'' g'' bes'16 d'' g' bes' | % m.33
  \ottava #1 r16 bes'''16\ff e''''! bes''' g'''16 bes''' e'''! g''' bes''16 e''' g'' bes'' \ottava #0 e''!16 g'' bes' e'' | % m.34
  g'16\> bes' e'! g' \clef bass bes16 e'! g bes e!16 g a bes a16 g fis g\! | % m.35
  fis16\f^> d a fis c'!16 a ees'! c' bes16^> g d' bes \clef treble d'16 bes g' d' | % m.36
  fis'16^> d' a' fis' c''16 a' ees'' c'' bes'16^> g' d'' bes' g''16 d'' bes'' g'' | % m.37
  fis''16^> d'' a'' fis'' c'''16 a'' ees''' c''' bes''16^> g'' d''' bes'' \ottava #1 g'''16 d''' bes''' g''' | % m.38
  fis'''16\fz a''' d'''' a''' fis'''16 d''' a'' fis'' \ottava #0 d''16 a' fis' d' c'16 d' a d' \clef bass | % m.39

  g16\f d bes g \clef treble d'16 bes g' d' bes'16 g' d'' bes' g''16 d'' bes'' g'' | % m.40
  d'''16 a'' fis'' a'' d''16 fis'' a' d'' fis'16 a' d' fis' a16 d' fis a | % m.41
  d'16 a fis' d' a'16 fis' d'' a' fis''16 d'' a'' fis'' d'''16 a'' fis''' d''' | % m.42
  g'''16 d''' bes'' d''' g''16 bes'' d'' g'' bes'16 d'' g' bes' d'16 g' bes d' | % m.43
  f'!16 d' aes' f' d''16 aes' f'' d'' aes''16 f'' d''' aes'' f'''16 d''' aes''' f''' | % m.44
  ees'''16 g''' c''' ees''' g''16 c''' ees'' g'' c''16 ees'' g' c'' ees'16 g' c' ees' | % m.45
  e'16\fz g' bes' g' e''16 bes' g'' e'' bes''16 g'' e''' bes'' \ottava #1 g'''16 e''' bes''' g''' | % m.46
  fis'''16 a''' d'''' d''' \ottava #0 a''16 fis'' d''' d'' a'16 fis' d'' d' c'16 d' a d' | % m.47
  bes16 d' g' bes' d''16 bes' g'' d'' bes''16 g'' d''' bes'' \ottava #1 g'''16 d''' bes''' g''' | % m.48
  d''''16 a''' fis''' d''' \ottava #0 a''16 d''' fis'' a'' d''16 fis'' a' d'' fis'16 a' d' a' | % m.49
  b'16 aes' d'' b' aes''16 d'' b'' aes'' \ottava #1 d'''16-\markup { \italic "più" \dynamic f } b'' aes''' d''' b'''16 aes''' d'''' b''' | % m.50
  c''''16 g''' e'''! g''' c'''16 e''' g'' c''' \ottava #0 e''16 g'' c'' e'' g'16 c'' c' g' | % m.51
  c''16 g' c'' g' ees''!16 c'' g'' ees'' \ottava #1 c'''16 g'' ees''' c''' g'''16 ees''' c'''' g''' | % m.52
  c''''16\sf a''' fis''' a''' d'''16 a''' c''' d''' bes'''16\sf g''' e'''! g''' bes''16 e''' g'' bes'' \ottava #0 | % m.53
  d'''16 bes'' g'' bes'' d''16 g'' bes' d'' fis''16 d'' c'' d'' a'16 d'' fis' a' | % m.54

  bes'16\f g' d'' bes'
    <<
      { g''4( fis''4 f''!4 }
      \\
      { g''16\sf_\markup { \italic "legato." } bes' d'' g' fis''16 c'' ees'' fis' f''!16 aes' d'' f'! }
    >> | % m.55
  <<
    { ees''4 d''4 cis''4 c''!4) }
    \\
    { ees''16\> g' c'' ees' d''16 fis' a' d' cis''16 g' bes'! cis' c''!16 ees'! a' c'!\! }
  >> | % m.56
  <<
    { b'!4\mf( bes'!4 aes'4 g'4) }
    \\
    { b'!16 d' g' b! bes'!16 ees' g' bes! aes'16 d' f' aes g'16 bes e'! g }
  >> | % m.57
  d'16_\markup { \italic "cresc." } bes g' d' bes'16 g' d'' bes' c''16 ees'' a' c'' fis'16 a' d' c'' | % m.58
  bes'16\f g' d'' bes'
    <<
      { g''4\sf( fis''4 f''!4 }
      \\
      { g''16 bes' d'' g' fis''16 c'' ees'' fis' f''!16 aes' d'' f'! }
    >> | % m.59
  <<
    { ees''4 d''4 cis''4 c''!4) }
    \\
    { ees''16\> g' c'' ees' d''16 fis' a' d' cis''16 g' bes'! cis' c''!16 ees'! a' c'!\! }
  >> | % m.60
  <<
    { b'!4\mf( bes'!4 aes'4 g'4) }
    \\
    { b'!16 d' g' b! bes'!16 ees' g' bes! aes'16 d' f' aes g'16 bes e'! g }
  >> | % m.61
  d'16_\markup { \italic "cresc." } bes g' d' bes'16 g' d'' bes' c''16 ees'' a' c'' fis'16 a' d' c'' | % m.62
  g'16 d' bes' g' d''16 bes' g'' d'' bes''16 d'' d''' d'' fis''16 d'' c''' d'' | % m.63
  g''16 d'' bes'' g'' \ottava #1 d'''16 bes'' g''' d''' bes'''16 d''' d'''' d''' fis'''16 d''' c'''' d''' | % m.64
  g'''16\ff bes''' d''' g''' bes''16 d''' g'' bes'' \ottava #0 d''16 g'' bes' d'' g'16 bes' d' g' \clef bass | % m.65
  bes16 d' g bes d16 g bes, d g,8-! r8 \clef treble <g' bes' d'' g''>8 r8 | % m.66
  <g' bes' d'' g''>1\fermata \bar "|." | % m.67
}

lower = {
  \clef bass
  \key g \minor
  \time 4/4

  <g,, g,>1 | % m.1
  <fis,, fis,>1 | % m.2
  <c, c>1 | % m.3
  <bes,, bes,>1 | % m.4
  <b,,! b,!>1 | % m.5
  <c, c>1 | % m.6
  <cis, cis>1 | % m.7
  <d, d>1 | % m.8
  <g, d g>1 | % m.9
  <fis, d fis>1 | % m.10
  <f,! aes, d f!>1 | % m.11
  <e,! g, c e!>1 | % m.12
  <ees,! g, c ees!>1 | % m.13
  <fis, a, c d>2 <cis, g, bes, cis>2 | % m.14
  <d, g, bes, d>2 <d, fis, a, d>2 | % m.15

  <g, bes, d g>2( <g,, g,>4 <a,, a,>4) | % m.16
  <bes,, bes,>4 f4( <bes d'>4 f4) | % m.17
  <f,, f,>4 f4( <a c' ees'>4 f4) | % m.18
  <bes,, bes,>4 f4( <bes d'>4 f4) | % m.19
  <f,, f,>4 f4( <a c' ees'>4 f4) | % m.20
  <ees, ees>4 bes4( <ees' g'>4 bes4) | % m.21
  <d, d>4 <bes d' f'>4 <ees, ees>4 <g c' ees'>4 | % m.22
  <f, f>4 <f bes d'>4 <f, f>4 <f a c'>4 | % m.23
  bes,8 r8 <f bes d'>8 r8 bes,8 r8 <f bes d'>8 r8 | % m.24
  a,8 r8 <f c' ees'>8 r8 <f, f>8 r8 <f c' ees'>8 r8 | % m.25
  bes,8 r8 <f bes d'>8 r8 bes,8 r8 <f bes d'>8 r8 | % m.26
  g,8 r8 <ees bes ees'>8 r8 <ees, ees>8 r8 <ees bes ees'>8 r8 | % m.27

  <bes,, bes,>2 <aes,, aes,>2 | % m.28
  <g,, g,>1 | % m.29
  <c, c>2 <bes,,! bes,!>2 | % m.30
  <a,,! a,!>1 | % m.31
  <d, d>2 <c,! c!>2 | % m.32
  <bes,, bes,>2 <g,, g,>2 | % m.33
  <cis, g, bes, cis>1~ | % m.34
  <cis, g, bes, cis>4 <cis,! cis!>4 <cis, cis>4 <cis, cis>4 | % m.35
  d,8-![ fis,8-! a,8-! c!8-!] <d,, d,>8-! bes,8-![ d8-! g8-!] | % m.36
  <d, d>8-. fis8-![ a8-! c'8-!] <g, g>8-. bes8[ d'8 g'8] | % m.37
  <d d'>8-. \clef treble fis'8[ a'8 c''8] <g g'>8-. bes'8[ d''8 g''8] | % m.38
  <d' fis' a' d''>4 r4 r2 \clef bass | % m.39

  <g,, g,>1 | % m.40
  <fis,, fis,>1 | % m.41
  <c, c>1 | % m.42
  <bes,, bes,>1 | % m.43
  <b,,! b,!>1 | % m.44
  <c, c>1 | % m.45
  <cis, cis>1 | % m.46
  <d, d>1 | % m.47
  <g, d g>1 | % m.48
  <fis, d fis>1 | % m.49
  <f,! aes, d f!>1 | % m.50
  <e,! g, c e!>1 | % m.51
  <ees,! g, c ees!>1 | % m.52
  <fis, a, c d>2 <cis, g, bes, cis>2 | % m.53
  <d, g, bes, d>2 <d, fis, a, d>2 | % m.54

  <g, d g>8 r8 <g,, g,>4( <a,, a,>4 <b,,! b,!>4 | % m.55
  <c, c>4 <d, d>4 <e,! e!>4 <fis, fis>4) | % m.56
  <g, g>4( <ees,! ees!>4 <d, d>4 <cis, cis>4) | % m.57
  <d, d>8 r8 <d g bes>8 r8 <d, d>8 r8 <d fis a c'>8 r8 | % m.58
  <g, d g>8 r8 <g,, g,>4( <a,, a,>4 <b,,! b,!>4 | % m.59
  <c, c>4 <d, d>4 <e,! e!>4 <fis, fis>4) | % m.60
  <g, g>4( <ees,! ees!>4 <d, d>4 <cis, cis>4) | % m.61
  <d, d>8 r8 <d g bes>8 r8 <d, d>8 r8 <d fis a c'>8 r8 | % m.62
  <g, g>4 <d g bes>4 <d, d>4 <d fis a c'>4 | % m.63
  <g, g>4 <d g bes>4 <d, d>4 <d fis a c'>4 | % m.64
  <g, bes, d g>1\sustainOn | % m.65
  r8 g,8-![ d,8-! bes,,8-!] g,,8-! r8 <g, bes, d g>8 r8 | % m.66
  << { <g,, g,>1\fermata } { s2. s4\sustainOff } >> \bar "|." | % m.67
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
    \tempo 4 = 160
  }
}
