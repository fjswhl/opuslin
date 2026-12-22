\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 46"
  subtitle = "Bravura in Touch and Action"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key f \major
  \time 2/2
  \tempo "Molto allegro" 2 = 96

  \repeat volta 2 {
    % Page 40 (b6_p14), System 1 (m. 1-3)
    a'16\ff_\markup { \italic "energico." } c'' f'' a'' c''' a'' f'' c'' a'16 c'' f'' a'' c''' a'' f'' c'' | % m.1
    a'16 c'' f'' a'' c''' a'' f'' c'' a'16 c'' f'' a'' c''' a'' f'' c'' | % m.2
    a'16 c'' f'' a'' c''' a'' f'' c'' \grace s8 a'16 c'' f'' a'' c''' a'' f'' c'' | % m.3

    % System 2 (m. 4-6)
    bes'16 c'' e'' bes'' c''' bes'' e'' c'' bes'16 c'' e'' bes'' c''' bes'' e'' c'' | % m.4
    bes'16 c'' e'' bes'' c''' bes'' e'' c'' bes'16 c'' e'' bes'' c''' bes'' e'' c'' | % m.5
    bes'16 c'' e'' bes'' c''' bes'' e'' c'' bes'16 c'' e'' bes'' c''' bes'' e'' c'' | % m.6

    % System 3 (m. 7-9)
    bes'16 c'' e'' bes'' c''' bes'' e'' c'' \grace s8 bes'16 c'' e'' bes'' c''' bes'' e'' c'' | % m.7
    a'16 c'' f'' a'' c''' a'' f'' c'' a'16 c'' f'' a'' c''' a'' f'' c'' | % m.8
    d''16 f'' bes'' d''' f''' d''' bes'' f'' d''16 f'' bes'' d''' f''' d''' bes'' f'' | % m.9

    % System 4 (m. 10-12)
    c''16 f'' a'' c''' f''' c''' a'' f'' c''16 f'' a'' c''' f''' c''' a'' f'' | % m.10
    des''16 f'' bes'' des''' f''' des''' bes'' f'' des''16 f'' bes'' des''' f''' des''' bes'' f'' | % m.11
    c''16 f'' a'' c''' f''' c''' a'' f'' c''16 f'' a'' c''' f''' c''' a'' f'' | % m.12

    % System 5 (m. 13-15)
    b'!16 d'' g'' b''! d''' b'' g'' d'' b'16 d'' g'' b'' d''' b'' g'' d'' | % m.13
    c''16-> e'' g'' c''' e''' c''' g'' e'' a'16-> c'' f'' a'' c''' a'' f'' c'' | % m.14
    g'16-> c'' e'' g'' c''' g'' e'' c'' g'16-> b'! d'' g'' b''! g'' d'' b' | % m.15

    % System 6, bar 1 (m. 16)
    e''16 c'' c''' g'' e'' c'' g' e' c'8 r8 r4 | % m.16
  }

  % System 6, bars 2-3 (m. 17-18)
  <c' e' g' bes'!>2.\ff <c''' c''''>8 r8 | % m.17
  <bes'' bes'''>8 r8 <g'' g'''>8 r8 <e'' e'''>8 r8 <d'' d'''>8 r8 | % m.18

  % System 7 (m. 19-21)
  <bes' e'' g''>4.. g''16 \acciaccatura aes''8 \afterGrace g''2->\startTrillSpan { f''16[ g''16] } | % m.19
  aes''2\sf(\stopTrillSpan f''8) r8 r4 | % m.20
  <ees' g' bes'! des''>2.\sf \ottava #1 <ees''' ees''''>8 r8 | % m.21

  % Page 41 (b6_p15), System 1 (m. 22-24)
  <bes'' bes'''>8 r8 <g'' g'''>8 r8 \ottava #0 <ees'' ees'''>8 r8 <des'' des'''>8 r8 | % m.22
  <des'' g'' bes''>4.. bes''16 \acciaccatura c'''8 \afterGrace bes''2->\startTrillSpan { aes''16[ bes''16] } | % m.23
  c'''2\sf(\stopTrillSpan aes''8) r8 r4 | % m.24

  % System 2 (m. 25-27)
  <c'' g'' bes'' c'''>2 <g'' g'''>8 r8 <bes'' bes'''>8 r8 | % m.25
  <aes'' aes'''>8 r8 <aes' c'' aes''>8 r8 <aes' c'' g''>8 r8 <aes' c'' f''>8 r8 | % m.26
  <g' c'' e''>8 r8 <c'' c'''>8 r8 <g'' g'''>8 r8 <bes'' bes'''>8 r8 | % m.27

  % System 3 (m. 28-30)
  <aes'' aes'''>8 r8 <aes' c'' aes''>8 r8 <aes' c'' g''>8 r8 <aes' c'' f''>8 r8 | % m.28
  <c'' e'' g'' c'''>2\sf s2 | % m.29
  g16 c' e' g' c'' g' e' c' e'16 g' c'' e'' g'' e'' c'' g' | % m.30

  % System 4 (m. 31-33)
  c''16 e'' g'' c''' e''' c''' g'' e'' \ottava #1 g''16 c''' e''' g''' c'''' g''' e''' c''' | % m.31
  e''''16\sf c'''' bes''' g''' e''' c''' bes'' g'' \ottava #0 e''16 c'' bes' g' e' c'' bes' g' | % m.32
  a'!16\ff c'' f'' a'' c''' a'' f'' c'' a'16 c'' f'' a'' c''' a'' f'' c'' | % m.33

  % System 5 (m. 34-36)
  a'16 c'' f'' a'' c''' a'' f'' c'' a'16 c'' f'' a'' c''' a'' f'' c'' | % m.34
  a'16 c'' f'' a'' c''' a'' f'' c'' \grace s8 a'16 c'' f'' a'' c''' a'' f'' c'' | % m.35
  bes'16 c'' e'' bes'' c''' bes'' e'' c'' bes'16 c'' e'' bes'' c''' bes'' e'' c'' | % m.36

  % System 6 (m. 37-39)
  bes'16 c'' e'' bes'' c''' bes'' e'' c'' bes'16 c'' e'' bes'' c''' bes'' e'' c'' | % m.37
  bes'16 c'' e'' bes'' c''' bes'' e'' c'' bes'16 c'' e'' bes'' c''' bes'' e'' c'' | % m.38
  bes'16 c'' e'' bes'' c''' bes'' e'' c'' \grace s8 bes'16 c'' e'' bes'' c''' bes'' e'' c'' | % m.39

  % System 7 (m. 40-42)
  a'16 c'' f'' a'' c''' a'' f'' c'' a'16 c'' f'' a'' c''' a'' f'' c'' | % m.40
  a'16 c'' f'' a'' c''' a'' f'' c'' a'16 c'' f'' a'' c''' a'' f'' c'' | % m.41
  bes'16 d'' f'' bes'' d''' bes'' f'' d'' bes'16 d'' f'' bes'' d''' bes'' f'' d'' | % m.42

  % System 8 (m. 43-45)
  fis'16 a' d'' fis'' a'' fis'' d'' a' fis'16 a' d'' fis'' a'' fis'' d'' a' | % m.43
  g'16 bes' d'' g'' bes'' g'' d'' bes' g'16 bes' d'' g'' bes'' g'' d'' bes' | % m.44
  bes'16 e'' g'' bes'' e''' bes'' g'' e'' bes'16 e'' g'' bes'' e''' bes'' g'' e'' | % m.45

  % Page 42 (b6_p16), System 1 (m. 46-48)
  b'!16 f'' aes'' b''! f''' b'' aes'' f'' b'16 f'' aes'' b'' f''' b'' aes'' f'' | % m.46
  c''16-> f'' a''! c''' f''' c''' a'' f'' a'16-> c'' f'' a'' c''' a'' f'' c'' | % m.47
  f'16-> a' c'' f'' a'' f'' c'' a' e'16-> g' c'' e'' g'' e'' c'' g' | % m.48

  % System 2 (m. 49-51)
  <f' a' c'' f''>8\ff r8 <f'' f'''>2\sf\>( <e'' e'''>8[ <d'' d'''>8]\!) | % m.49
  <c'' a'' c'''>4->( <a' a''>8) r8 <a' a''>8 r8 <a' a''>8 r8 | % m.50
  <bes' e'' a''>4->( g''8) r8 <g' c'' g''>8\p r8 <bes' bes''>8 r8 | % m.51

  % System 3 (m. 52-54)
  <a' c'' f'' a''>8 r8 <c'' c'''>8 r8 <f' c'' f''>8 r8 <a' a''>8 r8 | % m.52
  <f' a' c'' f''>8\ff r8 <f'' f'''>2\sf\>( <e'' e'''>8[ <d'' d'''>8]\!) | % m.53
  <c'' a'' c'''>4->( <a' a''>8) r8 <a' a''>8 r8 <a' a''>8 r8 | % m.54

  % System 4 (m. 55-57)
  <c'' fis'' c'''>4->( bes''8) r8 <g' d'' g''>8\p r8 <bes' bes''>8 r8 | % m.55
  <f'! a' c'' f''!>8 r8 <a' a''>8 r8 <e' c'' e''>8 r8 <g' g''>8 r8 | % m.56
  a'16\f c'' f'' a'' c''' a'' f'' c'' c''16 f'' a'' c''' f''' c''' a'' f'' | % m.57

  % System 5 (m. 58-60)
  \ottava #1 a''16 c''' f''' a''' c'''' a''' f''' c''' \ottava #0 a''16 bes'' g'' e'' c'' bes' g' e' | % m.58
  a'16 c'' f'' a'' c''' a'' f'' c'' c''16 f'' a'' c''' f''' c''' a'' f'' | % m.59
  \ottava #1 a''16 c''' f''' a''' c'''' a''' f''' c''' \ottava #0 a''16 bes'' g'' e'' c'' bes' g' e' | % m.60

  % System 6 (m. 61-64)
  a'16 c'' f'' a'' c''' a'' f'' c'' c'16 f' a' c'' f'' c'' a' f' | % m.61
  a16 c' f' a' c'' a' f' c' f16 a c' f' a' f' c' a | % m.62
  s1 | % m.63
  s1 | % m.64

  % System 7 (m. 65-68)
  a16 c' f' a' c'' a' f' c' f'16 a' c'' f'' a'' f'' c'' a' | % m.65
  c''16 f'' a'' c''' f''' c''' a'' f'' \ottava #1 a''16 c''' f''' a''' c'''' a''' f''' c''' | % m.66
  <f''' f''''>8 r8 r4 <a'' c''' f''' a'''>8 r8 r4 \ottava #0 | % m.67
  <f a c' f'>8 r8 r4 r2 \bar "|." | % m.68
}

lower = {
  \clef bass
  \key f \major
  \time 2/2

  \repeat volta 2 {
    % Page 40 (b6_p14), System 1 (m. 1-3)
    <f,, f,>2. a,,8 r8 | % m.1
    c,8 r8 f,8 r8 a,8 r8 c8 r8 | % m.2
    <f, f>4..-> f16 \acciaccatura g8 \afterGrace f2\startTrillSpan { e16[ f16] } | % m.3

    % System 2 (m. 4-6)
    g2->(\stopTrillSpan c8) r8 r4 | % m.4
    <c, g, c>2.\sf c,8 r8 | % m.5
    e,8 r8 g,8 r8 bes,8 r8 c8 r8 | % m.6

    % System 3 (m. 7-9)
    <<
      { \voiceOne e4.. e16 \acciaccatura f8 \afterGrace e2->\startTrillSpan { d16[ e16] } }
      \new Voice { \voiceTwo c1-> }
    >> \oneVoice | % m.7
    f2->(\stopTrillSpan c8) r8 r4 | % m.8
    <bes, bes>4..->( f16 <d d'>4..-> bes16) | % m.9

    % System 4 (m. 10-12)
    <f f'>8 r8 c'8 r8 a8 r8 f8 r8 | % m.10
    <bes, bes>4..->( f16 <des des'>4..-> bes16) | % m.11
    <f f'>8 r8 c'8 r8 a8 r8 f8 r8 | % m.12

    % System 5 (m. 13-15)
    <g, g>8 r8 <f b! d'>2->( g8) r8 | % m.13
    <c, c>8 r8 <g c' e'>8 r8 <f, f>8 r8 <a c' f'>8 r8 | % m.14
    <g, g>8 r8 <g c' e'>8 r8 <g, g>8 r8 <g d' f'>8 r8 | % m.15

    % System 6, bar 1 (m. 16)
    <c' e'>8 r8 <c c'>8 r8 <c, c>8 r8 r4 | % m.16
  }

  % System 6, bars 2-3 (m. 17-18)
  e,16 g, c e g e c g, e,16 g, c e g e c g, | % m.17
  e,16 g, c e g e c g, e,16 g, c e g e c g, | % m.18

  % System 7 (m. 19-21)
  e,16 bes, c e c e c bes, \grace s8 e,16 bes, c e c e c bes, | % m.19
  f,16 aes, c f c f c aes, f,16 aes, c f c f c aes, | % m.20
  g,16 bes, ees g bes g ees bes, g,16 bes, ees g bes g ees bes, | % m.21

  % Page 41 (b6_p15), System 1 (m. 22-24)
  g,16 bes, ees g bes g ees bes, g,16 bes, ees g bes g ees bes, | % m.22
  g,16 des ees g ees g ees des \grace s8 g,16 des ees g ees g ees des | % m.23
  aes,16 c ees aes ees aes ees c aes,16 c ees aes ees aes ees c | % m.24

  % System 2 (m. 25-27)
  c,16 e,! g, c e! c g, e, c,16 e, g, c e c g, e, | % m.25
  c,16 f, aes, c f c aes, f, c,16 f, aes, c f c aes, f, | % m.26
  c,16 e, g, c e c g, e, c,16 e, g, c e c g, e, | % m.27

  % System 3 (m. 28-30)
  c,16 f, aes, c f c aes, f, c,16 f, aes, c f c aes, f, | % m.28
  c,16 e, g, c e c g, e, << { \voiceTwo c,2~ } \new Voice { \voiceOne c16 e g c' e' c' g e } >> | % m.29
  c,1~ | % m.30

  % System 4 (m. 31-33)
  <<
    { \voiceTwo c,1~ | c,1 }
    \new Voice { \voiceOne c1~ | c1 }
  >> \oneVoice | % m.31-32
  <f,, f,>2. a,,8 r8 | % m.33

  % System 5 (m. 34-36)
  c,8 r8 f,8 r8 a,8 r8 c8 r8 | % m.34
  <f, f>4..-> f16 \acciaccatura g8 \afterGrace f2->\startTrillSpan { e16[ f16] } | % m.35
  g2->(\stopTrillSpan c8) r8 r4 | % m.36

  % System 6 (m. 37-39)
  <c, g, c>2.\sf c,8 r8 | % m.37
  e,8 r8 g,8 r8 bes,8 r8 c8 r8 | % m.38
  <<
    { \voiceOne e4.. e16 \acciaccatura f8 \afterGrace e2->\startTrillSpan { d16[ e16] } }
    \new Voice { \voiceTwo c1-> }
  >> \oneVoice | % m.39

  % System 7 (m. 40-42)
  f2->(\stopTrillSpan c8) r8 r4 | % m.40
  <ees, ees>4..\sf( c16 <f, f>4 <ees, ees>4) | % m.41
  <d, d>8 r8 <f, f>8 r8 <d, d>8 r8 <bes,, bes,>8 r8 | % m.42

  % System 8 (m. 43-45)
  <c, c>4..\sf( a,16 <d, d>4 <c, c>4) | % m.43
  <bes,, bes,>8 r8 <d, d>8 r8 <bes,, bes,>8 r8 <g,, g,>8 r8 | % m.44
  <des, des>4\sf\sustainOn <des e g bes>2 <des, des>4 | % m.45

  % Page 42 (b6_p16), System 1 (m. 46-48)
  <des, des>4\sf\sustainOff\sustainOn <des f aes b!>2 <des, des>4\sustainOff | % m.46
  <c, c>8 r8 <f a! c'>8 r8 f8 r8 <f a c'>8 r8 | % m.47
  <c, c>8 r8 <f a c'>8 r8 <c, c>8 r8 <e bes c'>8 r8 | % m.48

  % System 2 (m. 49-51)
  f,16 a, c f a f c a, f,16 a, c f a f c a, | % m.49
  f,16 a, c f a f c a, f,16 a, c f a f c a, | % m.50
  g,16 bes, e g c' g e bes, g,16 bes, e g e g e bes, | % m.51

  % System 3 (m. 52-54)
  a,16 f a c' a c' a f a,16 f a c' a c' a f | % m.52
  f,16 a, c f a f c a, f,16 a, c f a f c a, | % m.53
  f,16 a, c f a f c a, f,16 a, c f a f c a, | % m.54

  % System 4 (m. 55-57)
  a,16 c fis a c' a fis c g,16 bes, d g d g d bes, | % m.55
  a,16 c f a f a f c g,16 c e g e g e c | % m.56
  <<
    { \voiceOne f1 }
    \new Voice { \voiceTwo <f, a, c>4\arpeggio( c4 a,4 f,4) }
  >> \oneVoice | % m.57

  % System 5 (m. 58-60)
  <c, c>8 r8 <f a c'>8 r8 <c, c>8 r8 <e g bes>8 r8 | % m.58
  <<
    { \voiceOne f1 }
    \new Voice { \voiceTwo <f, a, c>4\arpeggio( c4 a,4 f,4) }
  >> \oneVoice | % m.59
  <c, c>8 r8 <f a c'>8 r8 <c, c>8 r8 <e g bes>8 r8 | % m.60

  % System 6 (m. 61-64)
  <f, a, c f>2.\sustainOn( c4 | % m.61
  a,4 f,4 c,4 a,,4) | % m.62
  << { \voiceTwo f,,1~ } \new Voice { \voiceOne c16 f a c' f' c' a f a,16 c f a c' a f c } >> | % m.63
  << { \voiceTwo f,,4 f,4( c,4 a,,4 } \new Voice { \voiceOne f,16 a, c f a f c a, c16 f a c' f' c' a f } >> | % m.64

  % System 7 (m. 65-68)
  \oneVoice f,,8) r8 <f, f>8 r8 <c, c>8 r8 <a,, a,>8 r8 | % m.65
  <f,, f,>8 r8 <f f'>8 r8 <c c'>8 r8 <a, a>8 r8 | % m.66
  <f, f>8 r8 r4 \clef treble <f' a' c'' f''>8 r8 r4 \clef bass | % m.67
  <f,, f,>8\sustainOff r8 r4 r2 \bar "|." | % m.68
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
    \tempo 2 = 96
  }
}
