\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 42"
  subtitle = "Double-Mordent-Exercise"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key f \major
  \time 6/8
  \tempo "Allegro" 4. = 108

  % Page 1 (p. 27), System 1 (m. 1-3)
  b'!16(\p_\markup { \italic "leggieremente." } c'' d'' c'' b' c'' e'' f'' g'' f'' e'' f'') | % m.1
  b'!16( c'' d'' c'' b' c'' fis'' g'' a'' g'' fis'' g'') | % m.2
  b'!16( c'' d'' c'' b' c'' gis'' a'' bes''! a'' gis'' a'') | % m.3

  % System 2 (m. 4-6)
  fis''16( g''! a'' g'' fis'' g'' b''! c''' d''' c''' b'' c''') | % m.4
  \ottava #1
  fis'''16_\markup { \italic "cresc." } g''' a''' g''' fis''' g''' b''! c''' d''' c''' b'' c''' | % m.5
  b'''!16 c'''' d'''' c'''' b''' c'''' e''' f''' g''' f''' e''' f''' | % m.6

  % System 3 (m. 7-9)
  dis'''16 e''' f''' e''' dis''' e''' g''' g'' f''' g'' d'''! g'' | % m.7
  b''!16_\markup { \italic "dim." } c''' d''' c''' b'' c''' bes''! c''' a'' c''' g'' c''' | % m.8
  b''!16\p c''' d''' c''' b'' c''' e''' f''' g''' f''' e''' f''' | % m.9

  % System 4 (m. 10-12)
  b''!16 c''' d''' c''' b'' c''' fis''' g''' a''' g''' fis''' g''' | % m.10
  b''!16 c''' d''' c''' b'' c''' gis''' a''' bes'''! a''' gis''' a''' | % m.11
  fis'''16 g'''! a''' g''' fis''' g''' b'''! c'''' d'''' c'''' b''' c'''' | % m.12

  % System 5 (m. 13-16)
  dis''''16_\markup { \italic "cresc." } e'''' f'''' e'''' dis'''' e'''' b'''! c'''' d''''! c'''' b''' c'''' | % m.13
  f''''16 e'''' d'''' c'''' bes'''! a''' gis''' a''' bes''' c'''' cis'''' d'''' | % m.14
  b'''!16 c'''' d'''' c'''' b''' c'''' dis''' e''' f''' e''' dis''' e''' | % m.15
  \ottava #0
  f'''16\f c''' a'' f'' c'' a' f'8 r8 r8 | % m.16

  % Page 2 (p. 28), System 1 (m. 17-19)
  fis'16\p g' a' g' fis' g' fis'' g'' a'' g'' fis'' g'' | % m.17
  \ottava #1
  fis'''16 g''' a''' g''' fis''' g''' f''''! d'''' b'''! g''' f'''! d''' | % m.18
  ais''16_\markup { \italic "cresc." } b''! c''' b'' ais'' b'' ais''' b'''! c'''' b''' ais''' b''' | % m.19

  % System 2 (m. 20-23)
  d''''16 c'''' b'''! c'''' e'''' c'''' \ottava #0 g''' e''' c''' g'' e'' c'' | % m.20
  fis'16\f g' a' g' fis' g' fis'' g'' a'' g'' e'' c'' | % m.21
  gis'16 a' b'! a' gis' a' b''! c''' d''' c''' b'' a'' | % m.22
  fis''16 g'' a'' g'' fis'' g'' \ottava #1 fis''' g''' a''' g''' f'''! d''' | % m.23

  % System 3 (m. 24-26)
  c'''16\p_\markup { \italic "dolce." } e''' g''' e''' c''' g'' fis'' g'' a'' g'' fis'' g'' | % m.24
  f''''!16-> d'''' b'''! g''' f''' d''' ais'' b''! c''' b'' ais'' b'' | % m.25
  c'''16 e''' g''' e''' c''' g'' fis'' g'' a'' g'' fis'' g'' | % m.26

  % System 4 (m. 27-29)
  f''''!16-> d'''' b'''! g''' f''' d''' ais'' b''! c''' b'' ais'' b'' | % m.27
  d'''16_\markup { \italic "cresc." } c''' b''! c''' c'''' g''' e''' c''' g'' e'' c'' c''' | % m.28
  e'''16 d''' cis''' d''' d'''' b'''! g''' d''' b''! g'' f'' d''' | % m.29

  % System 5 (m. 30-32)
  f'''16 e''' dis''' e''' e'''' bes'''! g''' e''' bes''! g'' e'' e''' | % m.30
  g'''16 f''' e''' f''' f'''' c'''' a''' f''' c''' a'' f'' f''' | % m.31
  a'''16\f g''' fis''' g''' e''' c''' bes'''! a''' gis''' a''' fis''' d''' | % m.32

  % System 6 (m. 33-35)
  c''''16 bes''' a''' bes''' g''' c''' c'''' b'''! ais''' b''' aes''' d''' | % m.33
  d''''16\ff c'''' b'''! c'''' d'''' c'''' bes'''! a''' g''' f''' e''' d''' | % m.34
  \ottava #0
  c'''16_\markup { \italic "dim." } bes'' a'' g'' f'' e'' d'' c'' b'! c'' d'' c'' | % m.35

  % Page 3 (p. 29), System 1 (m. 36-38)
  b'!16(\p c'' d'' c'' b' c'' e'' f'' g'' f'' e'' f'') | % m.36
  b'!16( c'' d'' c'' b' c'' fis'' g'' a'' g'' fis'' g'') | % m.37
  b'!16( c'' d'' c'' b' c'' gis'' a'' bes''! a'' gis'' a'') | % m.38

  % System 2 (m. 39-41)
  fis''16( g''! a'' g'' fis'' g'' b''! c''' d''' c''' b'' c''') | % m.39
  \ottava #1
  fis'''16_\markup { \italic "cresc." } g''' a''' g''' fis''' g''' b''! c''' d''' c''' b'' c''' | % m.40
  b'''!16 c'''' d'''' c'''' b''' c'''' e''' f''' g''' f''' e''' f''' | % m.41

  % System 3 (m. 42-44)
  dis'''16 e''' f''' e''' dis''' e''' g''' g'' f''' g'' d'''! g'' | % m.42
  b''!16_\markup { \italic "dim." } c''' d''' c''' b'' c''' bes''! c''' a'' c''' g'' c''' | % m.43
  b''!16\p c''' d''' c''' b'' c''' e''' f''' g''' f''' e''' f''' | % m.44

  % System 4 (m. 45-47)
  b''!16 c''' d''' c''' b'' c''' fis''' g''' a''' g''' fis''' g''' | % m.45
  b''!16 c''' d''' c''' b'' c''' gis''' a''' bes'''! a''' gis''' a''' | % m.46
  fis'''16 g'''! a''' g''' fis''' g''' b'''! c'''' d'''' c'''' b''' c'''' | % m.47

  % System 5 (m. 48-50)
  dis''''16_\markup { \italic "cresc." } e'''' f'''' e'''' dis'''' e'''' b'''! c'''' d''''! c'''' b''' c'''' | % m.48
  f''''16 e'''' d'''' c'''' bes'''! a''' gis''' a''' bes''' c'''' cis'''' d'''' | % m.49
  b'''!16 c''''! d'''' c'''' b''' c'''' dis''' e''' f''' e''' dis''' e''' | % m.50

  % System 6 (m. 51-54)
  f'''16\p_\markup { \italic "dolce." } a''' c'''' a''' f''' c''' b''! c''' d''' c''' b'' c''' | % m.51
  e'''16 g''' bes'''! g''' e''' c''' bes'' g'' e'' e''' c''' e''' | % m.52
  f'''16 a''' c'''' a''' f''' c''' b''! c''' d''' c''' b'' c''' | % m.53
  e'''16 g''' bes'''! g''' e''' c''' bes'' g'' e'' e''' c''' e''' | % m.54

  % Page 4 (p. 30), System 1 (m. 55-57)
  f'''16_\markup { \italic "cresc." } a''' c'''' a''' f''' c''' b''! c''' d''' c''' b'' c''' | % m.55
  f'''16 d''' a''' f''' d''' a'' gis'' a'' bes''! a'' gis'' a'' | % m.56
  \ottava #0
  d'''16-> bes'' f''' d''' bes'' f'' a''\p_\markup { \italic "leggiero." } f'' c''' a'' f'' c'' | % m.57

  % System 2 (m. 58-60)
  a''16 f'' c''' a'' f'' c'' g'' e'' c''' g'' e'' c'' | % m.58
  gis'16 a' bes' a' gis' a' gis''\< a'' bes'' a'' gis'' a''\! | % m.59
  \ottava #1
  a'''16\> bes''' c'''' bes''' g'''! e'''\! \ottava #0 c''' bes'' g'' e'' c'' bes' | % m.60

  % System 3 (m. 61-63)
  gis'16 a' bes' a' gis' a' gis''\< a'' bes'' a'' gis'' a''\! | % m.61
  \ottava #1
  a'''16\> bes''' c'''' bes''' g'''! e'''\! \ottava #0 c''' bes'' g'' e'' c'' bes' | % m.62
  a'16 c'' f'' a'' b''! c''' d'''_\markup { \italic "cresc." } c''' b'' c''' c'''' c''' | % m.63

  % System 4 (m. 64-66)
  f''16 a' d'' f'' gis'' a'' bes''! a'' gis'' a'' a''' a'' | % m.64
  d''16 f' bes' d'' e'' f'' g'' f'' e'' f'' f''' f'' | % m.65
  a''16 bes'' a'' g'' f'' e'' d'' c'' bes' a' g' f' | % m.66

  % System 5 (m. 67-70)
  f'16\fz a' c'' f'' a'' c''' \ottava #1 f''' f'' e''! f'' ges'' f'' | % m.67
  bes''16 des''' f''' f'''' des'''' bes''' \ottava #0 f''' des''' bes'' f'' des'' bes' | % m.68
  f'16\fz a' c'' f'' a'' c''' \ottava #1 f''' f'' e''! f'' ges'' f'' | % m.69
  bes''16 des''' f''' f'''' des'''' bes''' \ottava #0 f''' des''' bes'' f'' des'' bes' | % m.70

  % System 6 (m. 71-75)
  f'16 a' c'' f'' a'' c''' f''' c''' a'' f'' c'' a' | % m.71
  f''16 c'' a' f' c' a \clef bass f16 c a, f, a, c | % m.72
  f16 a \clef treble c' f' a' c'' \ottava #1 f'' a'' c''' f''' a''' c'''' | % m.73
  f''''8 \ottava #0 r8 r8 <a' c'' f'' a''>8 r8 r8 | % m.74
  <c' f'>2.^\fermata \bar "|." | % m.75
}

lower = {
  \clef bass
  \key f \major
  \time 6/8
  \mergeDifferentlyDottedOn

  % Page 1 (p. 27), System 1 (m. 1-3)
  \clef treble
  <f f'>8 r8 <c' f' a'>8 <c' f' a'>8 r8 <c' f' a'>8 | % m.1
  <e e'>8 r8 <c' g' bes'!>8 <c' g' bes'>8 r8 <c' g' bes'>8 | % m.2
  <f f'>8 r8 <c' f' a'>8 <c' f' a'>8 r8 <c' f' a'>8 \clef bass | % m.3

  % System 2 (m. 4-6)
  <c c'>8 r8 <c' e' g'>8 <c' e' g'>8 r8 <c' e' g'>8 | % m.4
  <g, g>8 r8 <bes c' e'>8 <bes c' e'>8 r8 <bes c' e'>8 | % m.5
  <f, f>8 r8 <a c' f'>8 <a c' f'>8 r8 <a c' f'>8 | % m.6

  % System 3 (m. 7-9)
  <g, g>8 r8 <g c' e'>8 <g b! f'>8 r8 <g b f'>8 | % m.7
  <c' e'>8 r8 r8 r4 r8 \clef treble | % m.8
  <f f'>8 r8 <c' f' a'>8 <c' f' a'>8 r8 <c' f' a'>8 | % m.9

  % System 4 (m. 10-12)
  <e e'>8 r8 <c' g' bes'>8 <c' g' bes'>8 r8 <c' g' bes'>8 | % m.10
  <f f'>8 r8 <c' f' a'>8 <c' f' a'>8 r8 <c' f' a'>8 \clef bass | % m.11
  <c c'>8 r8 <c' e' g'>8 <c' e' g'>8 r8 <c' e' g'>8 | % m.12

  % System 5 (m. 13-16)
  <bes, bes>8 r8 <bes c' e' g'>8 <bes c' e' g'>8 r8 <bes c' e' g'>8 | % m.13
  <a, a>8 r8 <a c' f'>8 <bes, bes>8 r8 <bes d' g'>8 | % m.14
  <c c'>8 r8 \clef treble <c' f' a'>8 <c' g' bes'!>8 r8 <c' g' bes'>8 | % m.15
  <f' a'>8 r8 \clef bass f8-! f,8-! r8 r8 | % m.16

  % Page 2 (p. 28), System 1 (m. 17-19)
  <c c'>8 r8 <g c' e'>8 <g c' e'>8 r8 <g c' e'>8 | % m.17
  <b,! b!>8 r8 <g d' f'>8 <g d' f'>8 r8 <g d' f'>8 | % m.18
  <g, g>8 r8 <g d' f'>8 <g d' f'>8 r8 <g d' f'>8 | % m.19

  % System 2 (m. 20-23)
  <c c'>8 r8 <g c' e'>8 <g c' e'>8 r8 <g c' e'>8 | % m.20
  <e, e>8 r8 <e g c'>8 <e g c'>8 r8 r8 | % m.21
  <f, f>8 r8 <f a c'>8 <f a c'>8 r8 r8 | % m.22
  <g, g>8 r8 <g c' e'>8 <g b! f'>8 r8 <g b f'>8 | % m.23

  % System 3 (m. 24-26)
  c8( g c' e' c' g) | % m.24
  g,8( g d' f' d' g) | % m.25
  c8( g c' e' c' g) | % m.26

  % System 4 (m. 27-29)
  g,8( g d' f' d' g) | % m.27
  <c, c>8 r8 <e g c'>8 <e g c'>8 r8 r8 | % m.28
  <c, c>8 r8 <f g b!>8 <f g b>8 r8 r8 | % m.29

  % System 5 (m. 30-32)
  <c, c>8 r8 <g bes! c'>8 <g bes c'>8 r8 r8 | % m.30
  <c, c>8 r8 <f a c'>8 <f a c'>8 r8 r8 | % m.31
  <c f a c'>4. <c fis a c'>4.-> | % m.32

  % System 6 (m. 33-35)
  <c g bes c'>4.-> <c f! aes d'>4.-> | % m.33
  <c e g c'>8 r8 r8 \clef treble <c' e' g' bes'!>4. | % m.34
  R2. | % m.35

  % Page 3 (p. 29), System 1 (m. 36-38)
  <f f'>8\sustainOn r8 <c' f' a'>8 <c' f' a'>8 r8 <c' f' a'>8\sustainOff | % m.36
  <e e'>8\sustainOn r8 <c' g' bes'>8 <c' g' bes'>8 r8 <c' g' bes'>8\sustainOff | % m.37
  <f f'>8 r8 <c' f' a'>8 <c' f' a'>8 r8 <c' f' a'>8 \clef bass | % m.38

  % System 2 (m. 39-41)
  <c c'>8 r8 <c' e' g'>8 <c' e' g'>8 r8 <c' e' g'>8 | % m.39
  <g, g>8 r8 <bes c' e'>8 <bes c' e'>8 r8 <bes c' e'>8 | % m.40
  <f, f>8 r8 <a c' f'>8 <a c' f'>8 r8 <a c' f'>8 | % m.41

  % System 3 (m. 42-44)
  <g, g>8 r8 <g c' e'>8 <g b! f'>8 r8 <g b f'>8 | % m.42
  <c' e'>8 r8 r8 r4 r8 \clef treble | % m.43
  <f f'>8\sustainOn r8 <c' f' a'>8 <c' f' a'>8 r8 <c' f' a'>8\sustainOff | % m.44

  % System 4 (m. 45-47)
  <e e'>8\sustainOn r8 <c' g' bes'>8 <c' g' bes'>8 r8 <c' g' bes'>8\sustainOff | % m.45
  <f f'>8 r8 <c' f' a'>8 <c' f' a'>8 r8 <c' f' a'>8 \clef bass | % m.46
  <c c'>8 r8 <c' e' g'>8 <c' e' g'>8 r8 <c' e' g'>8 | % m.47

  % System 5 (m. 48-50)
  <bes, bes>8 r8 <bes c' e' g'>8 <bes c' e' g'>8 r8 <bes c' e' g'>8 | % m.48
  <a, a>8 r8 <a c' f'>8 <bes, bes>8 r8 <bes d' g'>8 | % m.49
  <c c'>8 r8 \clef treble <c' f' a'>8 <c' g' bes'>8 r8 <c' g' bes'>8 \clef bass | % m.50

  % System 6 (m. 51-54)
  <<
    { \voiceOne f4. c4. | g4. c4. | }
    \new Voice { \voiceTwo f8( a c' c a c' | g8 bes c' c bes c') | }
  >> \oneVoice % m.51-52
  << { \voiceOne f4. c4. } \new Voice { \voiceTwo f8 a c' c a c' } >> \oneVoice | % m.53
  << { \voiceOne g4. c4. } \new Voice { \voiceTwo g8 bes c' c bes c' } >> \oneVoice | % m.54

  % Page 4 (p. 30), System 1 (m. 55-57)
  << { \voiceOne f4. e4. } \new Voice { \voiceTwo f8 a c' e a c' } >> \oneVoice | % m.55
  << { \voiceOne d4. c4. } \new Voice { \voiceTwo d8 f a c f a } >> \oneVoice | % m.56
  << { \voiceOne bes,4. } \new Voice { \voiceTwo bes,8 d f } >> \oneVoice a,8-. <c f>8-. a8-. | % m.57

  % System 2 (m. 58-60)
  c8-. <f a>8-. c'8-. c8-. <e bes>8-. c'8 | % m.58
  << { \voiceOne f4. fis4. } \new Voice { \voiceTwo f8 c' c fis c' c } >> \oneVoice | % m.59
  << { \voiceOne g4. e4. } \new Voice { \voiceTwo g8 c' c e c' c } >> \oneVoice | % m.60

  % System 3 (m. 61-63)
  << { \voiceOne f4. fis4. } \new Voice { \voiceTwo f8 c' c fis c' c } >> \oneVoice | % m.61
  << { \voiceOne g4. e4. } \new Voice { \voiceTwo g8 c' c e c' c } >> \oneVoice | % m.62
  << { \voiceOne f4. e4. } \new Voice { \voiceTwo f8 a c' e a c' } >> \oneVoice | % m.63

  % System 4 (m. 64-66)
  << { \voiceOne d4. c4. } \new Voice { \voiceTwo d8 f a c f a } >> \oneVoice | % m.64
  << { \voiceOne bes,4. a,4. } \new Voice { \voiceTwo bes,8 d f a, d f } >> \oneVoice | % m.65
  << { \voiceOne g,4. c4. } \new Voice { \voiceTwo g,8 d g c <e bes> c' } >> \oneVoice | % m.66

  % System 5 (m. 67-70)
  <f, c f a>4.\arpeggio( <ees, ees>4. | % m.67
  <des, des>4. <c, c>4.) | % m.68
  <f, c f a>4.\arpeggio( <ees, ees>4. | % m.69
  <des, des>4. <c, c>4.) | % m.70

  % System 6 (m. 71-75)
  <f, c f a>2.~\sustainOn | % m.71
  <f, c f a>4. f,16 c, a,, f,, a,, c, | % m.72
  f,16 a, c f a c' \clef treble f' a' c'' f'' a'' c''' | % m.73
  f'''8\sustainOff r8 r8 \clef bass <f a c' f'>8 r8 r8 | % m.74
  <f,, f, f a>2._\fermata \bar "|." | % m.75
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
    \tempo 4. = 108
  }
}
