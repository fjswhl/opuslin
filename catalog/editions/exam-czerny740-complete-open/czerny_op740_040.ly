\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 40"
  subtitle = "Light Breaking off or Detaching of Chords"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key c \major
  \time 4/4
  \tempo "Molto Allegro." 4 = 152

  \repeat volta 2 {
    \ottava #1
    \tuplet 3/2 { <c''' e''' g'''>8-.\p <c''' e''' a'''>-. <c''' e''' g'''>-. }
    \tuplet 3/2 { <b'' d''' f'''>8-. <b'' d''' g'''>-. <b'' d''' f'''>-. }
    \tuplet 3/2 { <g'' c''' e'''>8-. <g'' c''' f'''>-. <g'' c''' e'''>-. }
    \tuplet 3/2 { <f'' b'' d'''>8-. <f'' b'' e'''>-. <f'' b'' d'''>-. } | % m.1
    \ottava #0
    \omit TupletNumber
    \omit TupletBracket
    \tuplet 3/2 { <e'' g'' c'''>8_\markup { \italic "stacc." }\< <e'' g'' d'''> <e'' g'' c'''> }
    \tuplet 3/2 { <d'' f'' b''>8 <d'' f'' c'''> <d'' f'' b''>\! }
    \tuplet 3/2 { <c'' e'' g''>8\> <c'' e'' a''> <c'' e'' g''> }
    \tuplet 3/2 { <g' c'' e''>8 <g' c'' f''> <g' c'' e''>\! } | % m.2
    \tuplet 3/2 { <g' d'' f''>8 <g' d'' g''> <g' d'' f''> }
    \tuplet 3/2 { <g' c'' e''>8 <g' c'' f''> <g' c'' e''> }
    \tuplet 3/2 { <f' a' d''>8 <f' a' e''> <f' a' d''> }
    \tuplet 3/2 { <ees' a' c''>8 <ees' a' d''> <ees' a' c''> } | % m.3
    \tuplet 3/2 { <d' g' b'>8 <d' g' c''> <d' g' b'> }
    \tuplet 3/2 { <c' fis' a'>8 <c' fis' b'> <c' fis' a'> }
    \tuplet 3/2 { <b g'>8 <g'' b''>-.\< <a'' c'''>-. }
    \tuplet 3/2 { <b'' d'''>8-. <c''' e'''>-. <d''' f'''!>-.\! } | % m.4
    \ottava #1
    \tuplet 3/2 { <c''' e''' g'''>8\> <c''' e''' a'''> <c''' e''' g'''>\! }
    \tuplet 3/2 { <b'' d''' f'''>8\p <b'' d''' g'''> <b'' d''' f'''> }
    \tuplet 3/2 { <g'' c''' e'''>8 <g'' c''' f'''> <g'' c''' e'''> }
    \tuplet 3/2 { <f'' b'' d'''>8 <f'' b'' e'''> <f'' b'' d'''> } | % m.5
    \ottava #0
    \tuplet 3/2 { <e'' g'' c'''>8\< <e'' g'' d'''> <e'' g'' c'''> }
    \tuplet 3/2 { <d'' f'' b''>8 <d'' f'' c'''> <d'' f'' b''>\! }
    \tuplet 3/2 { <c'' e'' g''>8\> <c'' e'' a''> <c'' e'' g''> }
    \tuplet 3/2 { <g' c'' e''>8 <g' c'' f''> <g' c'' e''>\! } | % m.6
    \tuplet 3/2 { <fis' c'' d''>8 <fis' c'' e''> <fis' c'' d''> }
    \tuplet 3/2 { <fis' c'' d''>8 <fis' c'' e''> <fis' c'' d''> }
    \tuplet 3/2 { <g' b' d''>8 <g' b' e''> <g' b' d''> }
    \tuplet 3/2 { <d'' g'' b''>8 <d'' fis'' ais''> <d'' g'' b''> } | % m.7
  }
  \alternative {
    {
      \tuplet 3/2 { <d'' b'' d'''>8 <d'' ais'' cis'''> <d'' b'' d'''> }
      \tuplet 3/2 { <a'! c''! fis''>8\< <a' c'' e''> <a' c'' fis''>\! }
      <g' b' g''>2\> <>\! | % m.8a
    }
    {
      \tuplet 3/2 { <d'' b'' d'''>8 <d'' ais'' cis'''> <d'' b'' d'''> }
      \tuplet 3/2 { <a'! c''! fis''>8\< <a' c'' e''> <a' c'' fis''>\! }
      <g' b' g''>2\> <>\! | % m.8b
    }
  }

  \tuplet 3/2 { <b d' g'>8\pp <a c' fis'> <b d' g'> }
  \tuplet 3/2 { <d' f'! g'>8 <d' f' aes'> <d' f' g'> }
  \tuplet 3/2 { <c' ees' g'>8 <c' ees' fis'> <c' ees' g'> }
  \tuplet 3/2 { <c' g' c''>8 <c' aes' c''> <c' g' c''> } | % m.9
  \tuplet 3/2 { <g' b' d''>8\< <g' cis'' d''> <g' b' d''> }
  \tuplet 3/2 { <g' d'' f''>8 <g' d'' g''> <g' d'' f''>\! }
  \tuplet 3/2 { <g' c''! ees''>8\> <g' c'' f''> <g' c'' ees''> }
  \tuplet 3/2 { <ees' g' c''>8 <ees' g' d''> <ees' g' c''>\! } | % m.10
  \tuplet 3/2 { <f' aes' bes'>8 <f' aes' c''> <f' aes' bes'> }
  \tuplet 3/2 { <d' aes' bes'>8 <d' aes' c''> <d' aes' bes'> }
  \tuplet 3/2 { <ees' g' bes'>8 <ees' g' c''> <ees' g' bes'> }
  \tuplet 3/2 { <ees' bes' ees''>8 <ees' c'' ees''> <ees' bes' ees''> } | % m.11
  \tuplet 3/2 { <bes' d'' f''>8\< <bes' d'' g''> <bes' d'' f''> }
  \tuplet 3/2 { <bes' f'' aes''>8 <bes' f'' bes''> <bes' f'' aes''>\! }
  \tuplet 3/2 { <bes' ees'' g''>8\> <bes' ees'' aes''> <bes' ees'' g''> }
  \tuplet 3/2 { <g' bes' ees''>8 <g' bes' f''> <g' bes' ees''>\! } | % m.12
  \tuplet 3/2 { <ees'' aes'' c'''>8_\markup { \italic "dolce." } <ees'' aes'' d'''> <ees'' aes'' c'''> }
  \tuplet 3/2 { <ees'' aes'' ees'''>8 <ees'' aes'' d'''> <ees'' aes'' c'''> }
  \tuplet 3/2 { <ees'' g'' bes''>8 <ees'' g'' c'''> <ees'' g'' bes''> }
  \tuplet 3/2 { <g' bes' ees''>8 <g' bes' f''> <g' bes' ees''> } | % m.13
  \tuplet 3/2 { <ees'' aes'' c'''>8 <ees'' aes'' d'''> <ees'' aes'' c'''> }
  \tuplet 3/2 { <ees'' aes'' ees'''>8 <ees'' aes'' d'''> <ees'' aes'' c'''> }
  \tuplet 3/2 { <ees'' g'' bes''>8 <ees'' g'' c'''> <ees'' g'' bes''> }
  \tuplet 3/2 { <bes' ees'' g''>8 <bes' ees'' aes''> <bes' ees'' g''> } | % m.14
  \tuplet 3/2 { <b'! f'' g''>8 <b' f'' aes''> <b' f'' g''> }
  \tuplet 3/2 { <b' d'' f''>8 <b' d'' g''> <b' d'' f''> }
  \tuplet 3/2 { <g' c'' ees''>8 <g' c'' f''> <g' c'' ees''> }
  \tuplet 3/2 { <g' c'' g''>8 <g' c'' f''> <g' c'' ees''> } | % m.15
  \tuplet 3/2 { <f' aes' d''>8 <f' aes' ees''> <f' aes' d''> }
  \tuplet 3/2 { <f' aes' f''>8 <f' aes' ees''> <f' aes' d''> }
  \tuplet 3/2 { <ees' a'! c''>8 <ees' a' d''> <ees' a' c''> }
  \tuplet 3/2 { <ees' a' ees''>8 <ees' a' d''> <ees' a' c''> } | % m.16
  \tuplet 3/2 { <d' g' b'!>8_\markup { \italic "dolce." } <d' g' c''> <d' g' b'> }
  \tuplet 3/2 { <g' b' d''>8 <g' b' e''!> <g' b' d''> }
  \tuplet 3/2 { <b' d'' g''>8 <b' d'' a''> <b' d'' g''> }
  \tuplet 3/2 { <d'' g'' b''>8 <d'' g'' c'''> <d'' g'' b''> } | % m.17
  \tuplet 3/2 { <d'' fis'' c'''>8 <d'' fis'' d'''> <d'' fis'' c'''> }
  \ottava #1
  \tuplet 3/2 { <d''' fis'''! c''''>8 <d''' fis''' d''''> <d''' fis''' c''''> }
  \tuplet 3/2 { <fis''' a'''>8 <c''' fis'''> <a'' c'''> }
  \ottava #0
  \tuplet 3/2 { <fis'' a''>8 <c'' fis''> <a' c''> } | % m.18
  \tuplet 3/2 { <d' g' b'>8 <d' g' c''> <d' g' b'> }
  \tuplet 3/2 { <g' b' d''>8 <g' b' e''> <g' b' d''> }
  \tuplet 3/2 { <b' d'' g''>8_\markup { \italic "cresc." } <b' d'' a''> <b' d'' g''> }
  \tuplet 3/2 { <d'' g'' b''>8 <d'' g'' c'''> <d'' g'' b''> } | % m.19
  \tuplet 3/2 { <d'' fis'' c'''>8 <d'' fis'' d'''> <d'' fis'' c'''> }
  \ottava #1
  \tuplet 3/2 { <d''' fis'''! c''''>8 <d''' fis''' d''''> <d''' fis''' c''''> }
  \tuplet 3/2 { <d''' fis''' a'''>8 <d''' fis''' d''''> <d''' fis''' cis''''> }
  \tuplet 3/2 { <d''' fis''' c''''!>8 <d''' fis''' b'''> <d''' fis''' a'''> } | % m.20
  \tuplet 3/2 { <b'' d''' g'''>8_\markup { \italic "dimin." } <b'' d''' a'''> <b'' d''' g'''> }
  \tuplet 3/2 { <g'' b'' d'''>8 <g'' b'' e'''> <g'' b'' d'''> }
  \ottava #0
  \tuplet 3/2 { <d'' fis'' c'''>8 <d'' fis'' d'''> <d'' fis'' c'''> }
  \tuplet 3/2 { <d'' g'' b''>8 <d'' g'' c'''> <d'' g'' b''> } | % m.21
  \tuplet 3/2 { <b' d'' g''>8 <b' d'' a''> <b' d'' g''> }
  \tuplet 3/2 { <g' b' d''>8 <g' b' e''> <g' b' d''> }
  \tuplet 3/2 { <d' fis' c''>8 <d' fis' d''> <d' fis' c''> }
  \tuplet 3/2 { <c' fis' a'>8 <c' fis' b'> <c' fis' a'> } | % m.22
  \tuplet 3/2 { <b d' g'>8\p <b d' fis'> <b d' g'> }
  \tuplet 3/2 { <c' ees' aes'>8 <c' ees' bes'> <c' ees' aes'> }
  \tuplet 3/2 { <b! d' g'>8 <b d' fis'> <b d' g'> }
  \tuplet 3/2 { <c' ees' aes'>8 <c' ees' bes'> <c' ees' aes'> } | % m.23
  \tuplet 3/2 { <b d' g'>8\< <d' b' d''> <e'! c'' e''!> }
  \tuplet 3/2 { <f' d'' f''>8 <g' e'' g''> <a' f'' a''>\! }
  \tuplet 3/2 { <b' g'' b''>8_\markup { \italic "cresc." } <c'' a'' c'''> <d'' b'' d'''> }
  \ottava #1
  \tuplet 3/2 { <e'' c''' e'''>8 <f'' d''' f'''> <fis'' dis''' fis'''> } | % m.24
  \tuplet 3/2 { <g'' e''' g'''>8-.\fp_\markup { \italic "dolce." } <a'' f'''! a'''>-. <g'' e''' g'''>-. }
  \tuplet 3/2 { <b'' d''' f'''>8-. <b'' d''' g'''>-. <b'' d''' f'''>-. }
  \tuplet 3/2 { <g'' c''' e'''>8-. <g'' c''' f'''>-. <g'' c''' e'''>-. }
  \tuplet 3/2 { <f'' b'' d'''>8-. <f'' b'' e'''>-. <f'' b'' d'''>-. } | % m.25
  \ottava #0
  \tuplet 3/2 { <e'' g'' c'''>8\< <e'' g'' d'''> <e'' g'' c'''> }
  \tuplet 3/2 { <d'' f'' b''>8 <d'' f'' c'''> <d'' f'' b''>\! }
  \tuplet 3/2 { <c'' e'' g''>8\> <c'' e'' a''> <c'' e'' g''> }
  \tuplet 3/2 { <g' c'' e''>8 <g' c'' f''> <g' c'' e''>\! } | % m.26
  \tuplet 3/2 { <g' d'' f''>8 <g' d'' g''> <g' d'' f''> }
  \tuplet 3/2 { <g' c'' e''>8 <g' c'' f''> <g' c'' e''> }
  \tuplet 3/2 { <f' a' d''>8 <f' a' e''> <f' a' d''> }
  \tuplet 3/2 { <ees' a' c''>8 <ees' a' d''> <ees' a' c''> } | % m.27
  \tuplet 3/2 { <d' g' b'>8 <d' g' c''> <d' g' b'> }
  \tuplet 3/2 { <c' fis' a'>8 <c' fis' b'> <c' fis' a'> }
  \tuplet 3/2 { <b g'>8 <g'' b''>-.\< <a'' c'''>-. }
  \tuplet 3/2 { <b'' d'''>8-. <c''' e'''>-. <d''' f'''!>-.\! } | % m.28
  \ottava #1
  \tuplet 3/2 { <c''' e''' g'''>8\> <c''' e''' a'''> <c''' e''' g'''>\! }
  \tuplet 3/2 { <b'' d''' f'''>8\p <b'' d''' g'''> <b'' d''' f'''> }
  \tuplet 3/2 { <g'' c''' e'''>8 <g'' c''' f'''> <g'' c''' e'''> }
  \tuplet 3/2 { <f'' b'' d'''>8 <f'' b'' e'''> <f'' b'' d'''> } | % m.29
  \ottava #0
  \tuplet 3/2 { <e'' g'' c'''>8\< <e'' g'' d'''> <e'' g'' c'''> }
  \tuplet 3/2 { <d'' f'' b''>8 <d'' f'' c'''> <d'' f'' b''>\! }
  \tuplet 3/2 { <c'' e'' g''>8\> <c'' e'' a''> <c'' e'' g''> }
  \tuplet 3/2 { <g' c'' e''>8 <g' c'' f''> <g' c'' e''>\! } | % m.30
  \tuplet 3/2 { <a' d'' g''>8\p <a' d'' f''> <a' d'' e''> }
  \tuplet 3/2 { <a' d'' f''>8 <a' d'' g''> <a' d'' f''> }
  \tuplet 3/2 { <f' b' e''>8 <f' b' d''> <f' b' cis''> }
  \tuplet 3/2 { <f' b' d''>8 <f' b' e''> <f' b' d''> } | % m.31
  \tuplet 3/2 { <e' g' c''!>8\p_\markup { \italic "dolce." } <e' g' d''> <e' g' c''> }
  \tuplet 3/2 { <c' e' g'>8 <c' e' a'> <c' e' g'> }
  \tuplet 3/2 { <b f' g'>8 <b f' a'> <b f' g'> }
  \tuplet 3/2 { <f' g' b'>8 <f' g' c''> <f' g' b'> } | % m.32
  \tuplet 3/2 { <e' g' c''>8 <e' g' d''> <e' g' c''> }
  \tuplet 3/2 { <c' e' g'>8 <c' e' a'> <c' e' g'> }
  \tuplet 3/2 { <b f' g'>8 <b f' a'> <b f' g'> }
  \tuplet 3/2 { <f' g' b'>8 <f' g' c''> <f' g' b'> } | % m.33
  \tuplet 3/2 { <e' g' c''>8 <e' g' d''> <e' g' c''> }
  \tuplet 3/2 { <a' d'' f''>8\f\> <a' d'' g''> <a' d'' f''> }
  \tuplet 3/2 { <g' cis'' e''>8 <g' cis'' f''> <g' cis'' e''> }
  \tuplet 3/2 { <f' a' d''>8 <f' a' e''> <f' a' d''>\! } | % m.34
  \tuplet 3/2 { <e' g' d''>8\p <e' g' c''!> <e' g' b'> }
  \tuplet 3/2 { <e' g' c''>8 <e' g' e''> <e' g' c''> }
  \tuplet 3/2 { <f' g' c''>8 <f' g' b'> <f' g' ais'> }
  \tuplet 3/2 { <f' g' b'>8 <f' g' ais'> <f' g' b'> } | % m.35
  \tuplet 3/2 { <e' g' c''>8\p_\markup { \italic "dolce." } <e' g' d''> <e' g' c''> }
  \tuplet 3/2 { <c' e' g'>8 <c' e' a'> <c' e' g'> }
  \tuplet 3/2 { <b f' g'>8 <b f' a'> <b f' g'> }
  \tuplet 3/2 { <f' g' b'>8-> <f' g' c''> <f' g' b'> } | % m.36
  \tuplet 3/2 { <e' g' c''>8 <e' g' d''> <e' g' c''> }
  \tuplet 3/2 { <c' e' g'>8 <c' e' a'> <c' e' g'> }
  \tuplet 3/2 { <b f' g'>8 <b f' a'> <b f' g'> }
  \tuplet 3/2 { <f' g' b'>8-> <f' g' c''> <f' g' b'> } | % m.37
  \tuplet 3/2 { <e' g' c''>8 <e' g' d''> <e' g' c''> }
  \tuplet 3/2 { <a' d'' f''>8\f\> <a' d'' g''> <a' d'' f''> }
  \tuplet 3/2 { <g' cis'' e''>8 <g' cis'' f''> <g' cis'' e''> }
  \tuplet 3/2 { <f' a' d''>8 <f' a' e''> <f' a' d''>\! } | % m.38
  \tuplet 3/2 { <e' g' d''>8\p <e' g' c''!> <e' g' b'> }
  \tuplet 3/2 { <e' g' c''>8 <e' g' e''> <e' g' c''> }
  \tuplet 3/2 { <f' g' c''>8 <f' g' b'> <f' g' ais'> }
  \tuplet 3/2 { <f' g' b'>8 <f' g' ais'> <f' g' b'> } | % m.39
  \tuplet 3/2 { <e' g' c''>8\f <e' g' b'> <e' g' c''> }
  \tuplet 3/2 { <g' c'' e''>8 <g' c'' dis''> <g' c'' e''> }
  \tuplet 3/2 { <b' d''! g''>8 <b' d'' fis''> <b' d'' g''> }
  \tuplet 3/2 { <d'' g'' b''>8 <d'' g'' ais''> <d'' g'' b''> } | % m.40
  \tuplet 3/2 { <e'' g'' c'''>8 <e'' g'' b''> <e'' g'' c'''> }
  \tuplet 3/2 { <g'' c''' e'''>8 <g'' c''' dis'''> <g'' c''' e'''> }
  \ottava #1
  \tuplet 3/2 { <b'' d'''! g'''>8 <b'' d''' fis'''> <b'' d''' g'''> }
  \tuplet 3/2 { <d''' g''' b'''>8 <d''' g''' ais'''> <d''' g''' b'''> } | % m.41
  \tuplet 3/2 { <e''' g''' c''''>8\ff <e''' g''' b'''> <e''' g''' c''''> }
  \tuplet 3/2 { <e''' e''''>8 <d''' d''''> <c''' c''''> }
  \tuplet 3/2 { <b'' b'''>8 <a'' a'''> <g'' g'''> }
  \tuplet 3/2 { <f'' f'''>8 <e'' e'''> <d'' d'''> } | % m.42
  \ottava #0
  \tuplet 3/2 { <c'' c'''>8 <b' b''> <a' a''> }
  \tuplet 3/2 { <g' g''>8 <f' f''> <e' e''> }
  \tuplet 3/2 { <d' d''>8 <c' c''> <b b'> }
  \tuplet 3/2 { <a a'>8 <g g'> <f f'> } | % m.43
  <e e'>8 r8 <e' g' c'' e''>8 r8 <e'' g'' c''' e'''>8 r8
  \ottava #1 <e''' g''' c'''' e''''>8 \ottava #0 r8 | % m.44
  \clef bass <e g c'>1\fermata | % m.45
  \bar "|."
}

lower = {
  \clef bass
  \key c \major
  \time 4/4
  \omit TupletNumber
  \omit TupletBracket

  \repeat volta 2 {
    <c, c>8 r8 <c c'>8 r8 <c, c>8 r8 <c c'>8 r8 | % m.1
    <c, c>8 r8 <g, g>8 r8 <c c'>2 | % m.2
    <b, b>8 r8 <c c'>8 r8 <f, f>8 r8 <fis, fis>8 r8 | % m.3
    <g, g>8 r8 <d, d>8 r8 <g,, g,>2-> | % m.4
    <c, c>8 r8 <c c'>8 r8 <c, c>8 r8 <c c'>8 r8 | % m.5
    <c, c>8 r8 <g, g>8 r8 <c c'>2 | % m.6
    <d, d>8 r8 <c c'>8 r8 <b, b>8 r8 <g, g>8 r8 | % m.7
  }
  \alternative {
    {
      <d, d>8 r8 <d d'>8 r8
      \tuplet 3/2 { <g, g>8-. d-. b,-. }
      \tuplet 3/2 { g,8-. f,!-. d,-. } | % m.8a
    }
    {
      <d, d>8 r8 <d d'>8 r8
      \tuplet 3/2 { <g, g>8-. d-. b,-. }
      \tuplet 3/2 { g,8-. d,-. b,,-. } | % m.8b
    }
  }

  <g,, g,>8 r8 <b,, b,>8 r8 <c, c>8 r8 <ees, ees>8 r8 | % m.9
  <g, g>8 r8 <b, b>8 r8 <c c'>2 | % m.10
  <d, d>8 r8 <bes,, bes,>8 r8 <ees, ees>8 r8 <g, g>8 r8 | % m.11
  <bes, bes>8 r8 <d d'>8 r8 <ees ees'>2 | % m.12
  <aes,, aes,>8 r8 <c, c>8 r8 <ees, ees>2-> | % m.13
  <aes,, aes,>8 r8 <c, c>8 r8 <ees, ees>2-> | % m.14
  <d, d>8 r8 <g,, g,>8 r8 <c, c>8 r8 <ees, ees>8 r8 | % m.15
  <f, f>8 r8 <f,, f,>8 r8 <fis,, fis,>8 r8 <fis, fis>8 r8 | % m.16
  <g, g>8 r8 <d g b>8 r8 <g, g>8 r8 <d g b>8 r8 | % m.17
  <a, a>8 r8 <d fis c'>8 r8 <d, d>8 r8 <d fis a>8 r8 | % m.18
  <g, g>8 r8 <d g b>8 r8 <g, g>8 r8 <d g b>8 r8 | % m.19
  <a, a>8 r8 <d fis c'>8 r8 <d, d>8 r8 <d fis c'>8 r8 | % m.20
  <g, g>8 r8 <b, b>8 r8 <d a>8 r8 <d, d>8 r8 | % m.21
  <g, g>8 r8 <b, b>8 r8 <d a>8 r8 <d, d>8 r8 | % m.22
  <g,, g,>8 r8 <c, c>8 r8 <g,, g,>8 r8 <c, c>8 r8 | % m.23
  <g,, g,>8 r8 <g, g>8 r8 r2 | % m.24
  <c, c>8 r8 <c c'>8 r8 <c, c>8 r8 <c c'>8 r8 | % m.25
  <c, c>8 r8 <g, g>8 r8 <c c'>2 | % m.26
  <b, b>8 r8 <c c'>8 r8 <f, f>8 r8 <fis, fis>8 r8 | % m.27
  <g, g>8 r8 <d, d>8 r8 <g,, g,>2-> | % m.28
  <c, c>8 r8 <c c'>8 r8 <c, c>8 r8 <c c'>8 r8 | % m.29
  <c, c>8 r8 <g, g>8 r8 <c c'>2 | % m.30
  <f, f>8 r8 <f a d'>8 r8 <g,, g,>8 r8 <g b>8 r8 | % m.31
  <c, c>8 r8 <e, e>8 r8 <d, d>8 r8 <g,, g,>8 r8 | % m.32
  <c, c>8 r8 <e, e>8 r8 <d, d>8 r8 <g,, g,>8 r8 | % m.33
  <c, c>8 r8 <d,, d,>4( <e,, e,>4 <f,, f,>4 | % m.34
  <g,, g,>8) r8 <g c'>8 r8 <g,, g,>8 r8 <g d'>8 r8 | % m.35
  <c, c>8 r8 <e, e>8 r8 <d, d>8 r8 <g,, g,>8 r8 | % m.36
  <c, c>8 r8 <e, e>8 r8 <d, d>8 r8 <g,, g,>8 r8 | % m.37
  <c, c>8 r8 <d,, d,>4( <e,, e,>4 <f,, f,>4 | % m.38
  <g,, g,>8) r8 <g c'>8 r8 <g,, g,>8 r8 <g d'>8 r8 | % m.39
  <c, c>8 r8 <g c'>8 r8 <g,, g,>8 r8 <f g b d'>8 r8 | % m.40
  <c, c>8 r8 <e g c'>8 r8 <g,, g,>8 r8 <f g b d'>8 r8 | % m.41
  <c, c>4 \clef treble
  \tuplet 3/2 { <c'' c'''>8 <b' b''> <a' a''> }
  \tuplet 3/2 { <g' g''>8 <f' f''> <e' e''> }
  \tuplet 3/2 { <d' d''>8 <c' c''> <b b'> } | % m.42
  \tuplet 3/2 { <a a'>8 <g g'> <f f'> }
  \clef bass
  \tuplet 3/2 { <e e'>8 <d d'> <c c'> }
  \tuplet 3/2 { <b, b>8 <a, a> <g, g> }
  \tuplet 3/2 { <f, f>8 <e, e> <d, d> } | % m.43
  <c, c>8 r8 <c e g c'>8 r8 \clef treble <c' e' g' c''>8 r8 <c'' e'' g'' c'''>8 r8 \clef bass | % m.44
  <c, g, c>1_\fermata | % m.45
  \bar "|."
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
    \tempo 4 = 152
  }
}
