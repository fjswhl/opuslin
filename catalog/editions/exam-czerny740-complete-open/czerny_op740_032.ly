\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 32"
  subtitle = "Uniformity in raising the Fingers"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key c \major
  \time 4/4
  \tempo "Allegro maestoso, ma con fuoco." 4 = 104

  \repeat volta 2 {
    <<
      { <e' g' c''>1^\markup { \italic "ten." } }
      \\
      { c'16 c' c' c' c' c' c' c' c' c' c' c' c' c' c' c' }
    >> | % m.1
    <<
      { <a' c'' d''>1^\sf }
      \\
      { d'16 d' d' d' d' d' d' d' d' d' d' d' d' d' d' d' }
    >> | % m.2
    <<
      { <c'' e'' g''>1^\sf }
      \\
      { g'16 g' g' g' g' g' g' g' g' g' g' g' g' g' g' g' }
    >> | % m.3
    <<
      { <c'' e''>1^\sf }
      \\
      { e'16 e' e' e' e' e' e' e' e' e' e' e' e' e' e' e' }
    >> | % m.4
    <<
      { <e' d'' e''>1 }
      \\
      { gis'16 gis' gis' gis' gis' gis' gis' gis' gis' gis' gis' gis' gis' gis' gis' gis' }
    >> | % m.5
    <<
      { <e' c'' e''>1 }
      \\
      { a'16 a' a' a' a' a' a' a' a' a' a' a' a' a' a' a' }
    >> | % m.6
    <<
      { fis''16 fis'' fis'' fis'' g'' g'' g'' g'' g'' g'' g'' g'' fis'' fis'' fis'' fis'' }
      \\
      { <a' c''>4-> <g' b'>4-> <a' e''>4-> <a' c'' d''>4-> }
    >> | % m.7
    <<
      { g''16 g'' g'' g'' g'' g'' g'' g'' g'8 r8 r4 }
      \\
      { <g' b' d''>2\arpeggio\sf s2 }
    >> | % m.8
  }

  <<
    { r16 <e'' g''>16 <e'' g''> <e'' g''> <e'' g''> <e'' g''> <e'' g''> <e'' g''> <e'' g''> <e'' g''> <e'' g''> <e'' g''> <e'' g''> <e'' g''> <e'' g''> <e'' g''> }
    \\
    { a'1 }
  >> | % m.9
  <<
    { <d'' f''!>1 }
    \\
    { r16 <f' a'>16 <f' a'> <f' a'> <f' a'> <f' a'> <f' a'> <f' a'> <f' a'> <f' a'> <f' a'> <f' a'> <f' a'> <f' a'> <f' a'> <f' a'> }
  >> | % m.10
  <<
    { <e' e''>4 <e' e''>4 <e' e''>4 <e' e''>4 }
    \\
    { r16 <bes' d''>16 <bes' d''> <bes' d''> r16 <bes' d''> <bes' d''> <bes' d''> r16 <a' cis''> <a' cis''> <a' cis''> r16 <a' cis''> <a' cis''> <a' cis''> }
  >> | % m.11
  <<
    { <d'' f''>1 }
    \\
    { r16 a'16 a' a' a' a' a' a' a' a' a' a' a' a' a' a' }
  >> | % m.12
  <<
    { r16 <d'' f''>16 <d'' f''> <d'' f''> <d'' f''> <d'' f''> <d'' f''> <d'' f''> <d'' f''> <d'' f''> <d'' f''> <d'' f''> <d'' f''> <d'' f''> <d'' f''> <d'' f''> }
    \\
    { g'1 }
  >> | % m.13
  <<
    { r16 <c'' ees''>16 <c'' ees''> <c'' ees''> <c'' ees''> <c'' ees''> <c'' ees''> <c'' ees''> <c'' ees''> <c'' ees''> <c'' ees''> <c'' ees''> <c'' ees''> <c'' ees''> <c'' ees''> <c'' ees''> }
    \\
    { ges'1 }
  >> | % m.14
  <<
    { r16 <aes' c'' d''>16 <aes' c'' d''> <aes' c'' d''> <aes' c'' d''> <aes' c'' d''> <aes' c'' d''> <aes' c'' d''> r16 <a'! c'' d''> <a' c'' d''> <a' c'' d''> <a' c'' d''> <a' c'' d''> <a' c'' d''> <a' c'' d''> }
    \\
    { d'2 d'2 }
  >> | % m.15

  <e' g' c'' e''>4.\fp
  <<
    { g''8 f''!8( ees''8) d''8( c''8) }
    \\
    { <c'' e''>8 <g' c''>4 <ees' g'>4 }
  >> | % m.16
  <<
    { c''8( b'8) d''8( c''8) bes'8( aes'8) g'8( fis'8) }
    \\
    { <d' g'>4 <ees' g'>4 <c' f'>4 <c' d'>4 }
  >> | % m.17
  <<
    { g'4 aes''8( g''8) f''8( ees''8) d''8( c''8) }
    \\
    { <b! d'>4 <c'' e''>4 <g' c''>4 <ees' g'>4 }
  >> | % m.18
  <<
    { c''8( b'!8) d''8( c''8) bes'8( aes'8) g'8( fis'8) }
    \\
    { <d' g'>4 <ees' g'>4 <c' f'>4 <c' d'>4 }
  >> | % m.19

  <<
    {
      g'4( a'8 g'8 g'4 c''4 | % m.20
      b'4) a'8( g'8 g'4 c''4 | % m.21
      b'8)
    }
    \\
    {
      <b! d'>4 <d' f'!>4_\markup { \italic "dimin." } <c' ees'>4 <c' fis' g'>4 | % m.20
      <d' g'>4 <d' f'!>4 <c' ees'>4 <c' fis' g'>4 | % m.21
      <d' g'>8\pp
    }
  >>
  r8 <c' ees' aes'>4( <b d' g'>4) <c' ees' aes'>4( | % m.22
  <b d' g'>4) <g g'>16-!_\markup { \italic "cresc." } <fis fis'>-! <g g'>-! <a! a'!>-! <b b'>-! <c' c''>-! <d' d''>-! <e'! e''!>-! <f'! f''!>-!\< <g' g''>-! <a' a''>-! <b' b''>-! | % m.23

  <c'' e'' g'' c'''>16\ff <c'' e'' g'' c'''> <c'' e'' g'' c'''> <c'' e'' g'' c'''> <c'' e'' g'' c'''> <c'' e'' g'' c'''> <c'' e'' g'' c'''> <c'' e'' g'' c'''> <c'' e'' g'' c'''> <c'' e'' g'' c'''> <c'' e'' g'' c'''> <c'' e'' g'' c'''> <c'' e'' g'' c'''> <c'' e'' g'' c'''> <c'' e'' g'' c'''> <c'' e'' g'' c'''> | % m.24
  <d'' a'' c''' d'''>16\sf <d'' a'' c''' d'''> <d'' a'' c''' d'''> <d'' a'' c''' d'''> <d'' a'' c''' d'''> <d'' a'' c''' d'''> <d'' a'' c''' d'''> <d'' a'' c''' d'''> <d'' a'' c''' d'''> <d'' a'' c''' d'''> <d'' a'' c''' d'''> <d'' a'' c''' d'''> <d'' a'' c''' d'''> <d'' a'' c''' d'''> <d'' a'' c''' d'''> <d'' a'' c''' d'''> | % m.25
  <e'' g'' c''' e'''>16\sf <e'' g'' c''' e'''> <e'' g'' c''' e'''> <e'' g'' c''' e'''> <e'' g'' c''' e'''> <e'' g'' c''' e'''> <e'' g'' c''' e'''> <e'' g'' c''' e'''> <e'' g'' c''' e'''> <e'' g'' c''' e'''> <e'' g'' c''' e'''> <e'' g'' c''' e'''> <e'' g'' c''' e'''> <e'' g'' c''' e'''> <e'' g'' c''' e'''> <e'' g'' c''' e'''> | % m.26
  <e'' b'' d''' e'''>16\sf <e'' b'' d''' e'''> <e'' b'' d''' e'''> <e'' b'' d''' e'''> <e'' b'' d''' e'''> <e'' b'' d''' e'''> <e'' b'' d''' e'''> <e'' b'' d''' e'''> <e'' b'' d''' e'''> <e'' b'' d''' e'''> <e'' b'' d''' e'''> <e'' b'' d''' e'''> <e'' b'' d''' e'''> <e'' b'' d''' e'''> <e'' b'' d''' e'''> <e'' b'' d''' e'''> | % m.27
  <e'' g''! a'' cis''' e'''>16 <e'' g'' a'' cis''' e'''> <e'' g'' a'' cis''' e'''> <e'' g'' a'' cis''' e'''> <d'' fis'' a'' c'''! d'''> <d'' fis'' a'' c''' d'''> <d'' fis'' a'' c''' d'''> <d'' fis'' a'' c''' d'''> <d'' f''! g'' b'' d'''> <d'' f'' g'' b'' d'''> <d'' f'' g'' b'' d'''> <d'' f'' g'' b'' d'''> <c'' e'' g'' bes'' c'''> <c'' e'' g'' bes'' c'''> <c'' e'' g'' bes'' c'''> <c'' e'' g'' bes'' c'''> | % m.28
  <c'' f'' a'' c'''>16\fz <c'' f'' a'' c'''> <c'' f'' a'' c'''> <c'' f'' a'' c'''> <c'' ees'' a'' c'''> <c'' ees'' a'' c'''> <c'' ees'' a'' c'''> <c'' ees'' a'' c'''> <c'' ees'' g'' c'''> <c'' ees'' g'' c'''> <c'' ees'' g'' c'''> <c'' ees'' g'' c'''> <c'' ees'' fis'' c'''> <c'' ees'' fis'' c'''> <c'' ees'' fis'' c'''> <c'' ees'' fis'' c'''> | % m.29
  <e''! g'' c''' e'''!>16\fz <e'' g'' c''' e'''> <e'' g'' c''' e'''> <e'' g'' c''' e'''> <e'' g'' c''' e'''> <e'' g'' c''' e'''> <e'' g'' c''' e'''> <e'' g'' c''' e'''> <d'' g'' c''' d'''> <d'' g'' c''' d'''> <d'' g'' c''' d'''> <d'' g'' c''' d'''> <d'' f'' b'' d'''> <d'' f'' b'' d'''> <d'' f'' b'' d'''> <d'' f'' b'' d'''> | % m.30

  <c'' e'' g'' c'''>16\noBeam\fz <c' e' g' c''>16[\p <c' e' g' c''> <c' e' g' c''>] <c' e' g' c''>( <c' f' a'>-.) <c' f' a'>-. <c' f' a'>-. <c' f' a'>(_\markup { \italic "cresc." } <d' fis' a' d''>-.) <d' fis' a' d''>-. <d' fis' a' d''>-. <d' fis' a' d''>( <d' g' b'>-.) <d' g' b'>-. <d' g' b'>-. | % m.31
  <d' g' b'>16(\< <e' gis' b' e''>-.) <e' gis' b' e''>-. <e' gis' b' e''>-. <e' gis' b' e''>( <e' a' c''>-.) <e' a' c''>-. <e' a' c''>-. <e' a' c''>( <f' a' f''>-.) <f' a' f''>-. <f' a' f''>-. <f' a' f''>( <f' a' d'' f''>-.) <f' a' d'' f''>-. <f' a' d'' f''>-. | % m.32
  <a' cis'' e'' a''>16\ff <a' cis'' e'' a''> <a' cis'' e'' a''> <a' cis'' e'' a''> <a' cis'' e'' a''> <a' cis'' e'' a''> <a' cis'' e'' g''> <a' cis'' e'' g''> <a' c''! d'' g''> <a' c'' d'' g''> <a' c'' d'' fis''> <a' c'' d'' fis''> <g' b' d'' g''> <g' b' d'' g''> <g' b' d'' f''!> <g' b' d'' f''> | % m.33
  <g' c'' g''>16 <g' c'' g''> <g' c'' f''> <g' c'' f''> <a' c'' f''> <f'' a'' f'''> <e'' g'' e'''> <d'' f'' d'''> <c'' e'' c'''> <e'' g'' e'''> <d'' f'' d'''> <c'' e'' c'''> <b' d'' b''> <d'' f'' d'''> <c'' e'' c'''> <b' d'' b''> | % m.34

  <c'' e'' g'' c'''>16\noBeam\fz <c' e' g' c''>16[\p <c' e' g' c''> <c' e' g' c''>] <c' e' g' c''>( <c' f' a'>-.) <c' f' a'>-. <c' f' a'>-. <c' f' a'>(_\markup { \italic "cresc." } <d' fis' a' d''>-.) <d' fis' a' d''>-. <d' fis' a' d''>-. <d' fis' a' d''>( <d' g' b'>-.) <d' g' b'>-. <d' g' b'>-. | % m.35
  <d' g' b'>16(\< <e' gis' b' e''>-.) <e' gis' b' e''>-. <e' gis' b' e''>-. <e' gis' b' e''>( <e' a' c''>-.) <e' a' c''>-. <e' a' c''>-. <e' a' c''>( <f' a' f''>-.) <f' a' f''>-. <f' a' f''>-. <f' a' f''>( <f' a' d'' f''>-.) <f' a' d'' f''>-. <f' a' d'' f''>-. | % m.36
  <a' cis'' e'' a''>16\ff <a' cis'' e'' a''> <a' cis'' e'' a''> <a' cis'' e'' a''> <a' cis'' e'' a''> <a' cis'' e'' a''> <a' cis'' e'' g''> <a' cis'' e'' g''> <a' c''! d'' g''> <a' c'' d'' g''> <a' c'' d'' fis''> <a' c'' d'' fis''> <g' b' d'' g''> <g' b' d'' g''> <g' b' d'' f''!> <g' b' d'' f''> | % m.37
  <g' c'' g''>16 <g' c'' g''> <g' c'' f''> <g' c'' f''> <a' c'' f''> <f'' a'' f'''> <e'' g'' e'''> <d'' f'' d'''> <c'' e'' c'''> <e'' g'' e'''> <d'' f'' d'''> <c'' e'' c'''> <b' d'' b''> <d'' f'' d'''> <c'' e'' c'''> <b' d'' b''> | % m.38

  <c'' e'' g'' c'''>16\noBeam\fz <c' c''>16[ <d' d''> <e' e''>] <f' f''> <g' g''> <a' a''> <b' b''> <c'' c'''> <d'' d'''> <e'' e'''> <f'' f'''> <g'' g'''> <f'' f'''> <e'' e'''> <d'' d'''> | % m.39
  <c'' e'' g'' c'''>16\noBeam <c' c''>16[ <d' d''> <e' e''>] <f' f''> <g' g''> <a' a''> <b' b''> <c'' c'''> <d'' d'''> <e'' e'''> <f'' f'''> <g'' g'''> <f'' f'''> <e'' e'''> <d'' d'''> | % m.40

  \ottava #1
  <e''' g''' c'''' e''''>16\fff <e''' g''' c'''' e''''> <e''' g''' c'''' e''''> <e''' g''' c'''' e''''> <e''' g''' c'''' e''''> <c''' g''' c''''> <c''' g''' c''''> <c''' g''' c''''> <c''' g''' c''''> <g'' e''' g'''> <g'' e''' g'''> <g'' e''' g'''> <g'' e''' g'''> <e'' c''' e'''> <e'' c''' e'''> <e'' c''' e'''> | % m.41
  \ottava #0
  <e'' c''' e'''>16 <c'' g'' c'''> <c'' g'' c'''> <c'' g'' c'''> <c'' g'' c'''> <g' e'' g''> <g' e'' g''> <g' e'' g''> <g' e'' g''> <g' c'' e''> <g' c'' e''> <g' c'' e''> <g' c'' e''> <g' c'' e''> <g' c'' e''> <g' c'' e''> | % m.42
  <g' c'' e''>8-!\sf <e' c'' e''>16[ <f' d'' f''>] <g' e'' g''> <a' f'' a''> <b' g'' b''> <c'' a'' c'''>
  \ottava #1
  <d'' b'' d'''> <e'' c''' e'''> <f'' d''' f'''> <g'' e''' g'''> <a'' f''' a'''> <b'' g''' b'''> <c''' a''' c''''> <d''' b''' d''''> | % m.43
  <e''' c'''' e''''>8\sf r8 <c''' e''' g''' c''''>8\sf r8 \ottava #0 <c' e' g' c''>8\sf r8 r4 | % m.44
  \bar "|."
}

lower = {
  \clef bass
  \key c \major
  \time 4/4

  \repeat volta 2 {
    <c, c>4.~\ff <c, c>8 <e, e>8-! <d, d>8-! <e, e>8-! <c, c>8-! | % m.1
    <g, g>4.~ <g, g>8 <d, d>8-! <e, e>8-! <f, f>8-! <fis, fis>8-! | % m.2
    <<
      { g1^\markup { \italic "sempre" \dynamic "ff" } }
      \\
      { c4. e8-! dis8( e8) c8-! a,8-! }
    >> | % m.3
    <<
      { c4. g,8-! c8-! g,8-! e,8-! c,8-! }
      \\
      { c,1 }
    >> | % m.4
    <e, e>4.\sf <b, b>8-! <ais, ais>8( <b, b>8-!) <gis, gis>8-! <e, e>8-! | % m.5
    <a, a>4.\sf <c c'>8 <a, a>8 <e, e>8 <c, c>8 <a,, a,>8 | % m.6
    <d, d>8 <dis, dis>8 <e, e>8 <b,, b,>8 <c, c>8 <a,, a,>8 <d,! d!>8 d8 | % m.7
    <g,, g,>8\noBeam b,8-![ d8-! g8-!] <g,, g,>8 r8 r4 | % m.8
  }

  <cis, cis>4.\ff( <e, e>8) <a,, a,>8-! <b,, b,>8-! <c,! c!>8-! <cis, cis>8-! | % m.9
  <d, d>4. <cis, cis>8 <d, d>8 <e, e>8 <f, f>8 <d, d>8 | % m.10
  <g, g>8 <e, e>8 <f, f>8 <g, g>8 <a, a>8 <e, e>8 <cis, cis>8 <a,, a,>8 | % m.11
  <d, d>4.. \tuplet 3/2 { a32( b!32 cis'32) } d'8-![ a8-! f8-! d8-!] | % m.12
  <b,, b,>4.\sf <d, d>8 <g,, g,>8-! <a,, a,>8-! <bes,, bes,>8-! <b,,! b,!>8-! | % m.13
  <c, c>8 <c c'>4-> <bes,, bes,>8 <aes,, aes,>8 <aes, aes>4-> <f,, f,>8 | % m.14
  <g,, g,>8 <g, g>4-> <g,, g,>8 <fis,, fis,>8 <fis, fis>4-> <g,, g,>8 | % m.15

  <<
    {
      g,16 g, g, g, g, g, g, g, g, g, g, g, g, g, g, g, | % m.16
      g,16 g, g, g, g, g, g, g, g, g, g, g, g, g, g, g, | % m.17
    }
    \\
    {
      g,,1~ | % m.16
      g,,1 | % m.17
    }
  >>
  <<
    {
      g,16 g, g, g, g, g, g, g, g, g, g, g, g, g, g, g, | % m.18
      g,16 g, g, g, g, g, g, g, g, g, g, g, g, g, g, g, | % m.19
    }
    \\
    {
      g,,1~ | % m.18
      g,,1 | % m.19
    }
  >>

  <<
    { g,,16 g, g, g, b,,! g, g, g, c, g, g, g, ees, g, g, g, }
    \\
    { g,,4( b,,!4 c,4 ees,4) }
  >> | % m.20
  <<
    { g,,16 g, g, g, b,, g, g, g, c, g, g, g, ees, g, g, g, }
    \\
    { g,,4( b,,4 c,4 ees,4) }
  >> | % m.21
  <<
    { g,,16 g, g, g, c, g, g, g, g,, g, g, g, c, g, g, g, }
    \\
    { g,,4 c,4 g,,4 c,4 }
  >> | % m.22
  <<
    { g,,16 g, g, g, g,8 }
    \\
    { g,,4~ g,,8 }
  >> r8 r2 | % m.23

  <c, c>4.~ <c, c>8 <e, e>8-! <d, d>8-! <e, e>8-! <c, c>8-! | % m.24
  <g, g>4.~ <g, g>8 <d, d>8-! <e, e>8-! <f, f>8-! <fis, fis>8-! | % m.25
  <g, g>4. <e e'>8 <dis dis'>8( <e e'>8-!) <c c'>8-! <a, a>8-! | % m.26
  <gis, gis>4. <b, b>8 <e, e>8 <fis, fis>8 <gis, gis>8 <e, e>8 | % m.27
  <a, a>4( <d d'>8-!) <d, d>8-. <g,! g!>4( <c c'>8-!) <c, c>8-. | % m.28
  <f, f>8 <f,, f,>8 <fis,, fis,>8 <fis, fis>8 <g, g>8 <g,, g,>8 <aes,, aes,>8 <aes, aes>8 | % m.29
  <g, c e! g>4( <e, e>8-!) <c, c>8-! <g, d g>4-> <g,, g,>4-> | % m.30

  <c, c>16\noBeam <c g>16[ <c g> <c g>] <c g>( <f a>-.) <f a>-. <f a>-. <f a>-. <d a> <d a> <d a> <d a>( <g b>-.) <g b>-. <g b>-. | % m.31
  <g b>16-. <e b> <e b> <e b> <e b>( <a c'>-.) <a c'>-. <a c'>-. <a c'>-. <f c'> <f c'> <f c'> <f c'> <d a d'> <d a d'> <d a d'> | % m.32
  <g,, g,>2->( <d, d>4-> <g,, g,>4->) | % m.33
  <c, c>4 <f, a, c f>4 <g, c e g>4 <g,, d, g,>4 | % m.34

  <c, c>16\noBeam <c g>16[ <c g> <c g>] <c g>( <f a>-.) <f a>-. <f a>-. <f a>-. <d a> <d a> <d a> <d a>( <g b>-.) <g b>-. <g b>-. | % m.35
  <g b>16-. <e b> <e b> <e b> <e b>( <a c'>-.) <a c'>-. <a c'>-. <a c'>-. <f c'> <f c'> <f c'> <f c'> <d a d'> <d a d'> <d a d'> | % m.36
  <g,, g,>2->( <d, d>4-> <g,, g,>4->) | % m.37
  <c, c>4 <f, a, c f>4 <g, c e g>4 <g,, d, g,>4 | % m.38

  <c, e, g, c>4( <g, g>8-!) <f, f>8-! <e, e>8-! <c, c>8-! <g,, g,>8-! <g, b, f>8-! | % m.39
  <c, e, g, c>4( <g, g>8-!) <f, f>8-! <e, e>8-! <c, c>8-! <g,, g,>8-! <g, b, f>8-! | % m.40

  <c, g, c>16\sustainOn <c, g, c> <c, g, c> <c, g, c> <c, g, c> <e, c e> <e, c e> <e, c e> <e, c e> <g, e g> <g, e g> <g, e g> <g, e g> <c g c'> <c g c'> <c g c'> | % m.41
  <c g c'>16 <e c' e'> <e c' e'> <e c' e'> <e c' e'> <g c' e'> <g c' e'> <g c' e'> <g c' e'> <c' e'> <c' e'> <c' e'> <c' e'> <c' e'> <c' e'> <c' e'> | % m.42
  <c' e'>8-! <c c'>16[\sustainOff <b, b>] <a, a> <g, g> <f, f> <e, e> <d, d> <c, c> <b,, b,> <a,, a,> <g,, g,> <f,, f,> <e,, e,> <d,, d,> | % m.43
  <c,, c,>8 r8 <c, e, g, c>8 r8 <c e g c'>8 r8 r4 | % m.44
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
    \tempo 4 = 104
  }
}
