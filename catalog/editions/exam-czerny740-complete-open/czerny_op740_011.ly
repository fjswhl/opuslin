\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 11"
  subtitle = "Readiness in changing the Fingers"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key f \major
  \time 4/4
  \tempo "Molto Allegro" 2 = 88

  % Page 1 (p. 36), System 1 (m. 1-2)
  \ottava #1
  a''16\p c''' b''! c''' a''' c''' b'' c''' g'' c''' b'' c''' a''' c''' b'' c''' | % m.1
  f''16_\markup { \italic "simile." } a'' gis'' a'' a''' a'' gis'' a'' e'' a'' gis'' a'' a''' a'' gis'' a'' | % m.2

  % System 2 (m. 3-4)
  d''16 f'' e'' f'' f''' f'' e'' f'' c'' f'' e'' f'' f''' f'' e'' f'' | % m.3
  e''16 g'' fis'' g'' g''' g'' fis'' g'' f''! a'' gis'' a'' a''' a'' gis'' a'' | % m.4

  % System 3 (m. 5-7)
  g''!16_\markup { \italic "cresc." } b''! ais'' b'' b'''! b'' ais'' b'' g'' c''' b'' c''' c'''' c''' b'' c''' | % m.5
  a''16 d''' cis''' d''' d'''' d''' cis''' d''' a'' e''' dis''' e''' e'''' e''' dis''' e''' | % m.6
  bes''16\f f''' e''' f''' f'''' f''' e''' f''' b''! d''' cis''' d''' d'''' d''' cis''' d''' | % m.7

  % System 4 (m. 8-10)
  c'''!16\> c'''' b'''! c'''' d'''' c'''' bes''' a''' g''' f''' e''' d''' c''' d''' bes'' c'''\! | % m.8
  a''16\p c''' b''! c''' a''' c''' b'' c''' g'' c''' b'' c''' a''' c''' b'' c''' | % m.9
  f''16 a'' gis'' a'' a''' a'' gis'' a'' e''_\markup { \italic "cresc." } a'' gis'' a'' a''' a'' gis'' a'' | % m.10

  % System 5 (m. 11-13)
  d''16 f'' e'' f'' f''' f'' e'' f'' c'' f'' e'' f'' f''' f'' e'' f'' | % m.11
  e''16 g'' fis'' g'' g''' g'' fis'' g'' f''! a'' gis'' a'' a''' a'' gis'' a'' | % m.12
  g''16\f d''' cis''' d''' d'''' d''' cis''' d''' b''! f''' e''' f''' f'''' f''' e''' f''' | % m.13

  % Page 2 (p. 37), System 1 (m. 14-16)
  c'''16\sf f''' e''' f''' f'''' f''' e''' f''' a'' c''' b''! c''' c'''' c''' b'' c''' | % m.14
  \ottava #0
  f''16 a'' gis'' a'' a''' a'' gis'' a'' e'' g''! fis'' g'' g''' g'' fis'' g'' | % m.15
  f''!16 a'' f''' c''' a'' f'' c'' a' f'8 r8 r4 | % m.16

  % System 2 (m. 17-19)
  g'''16\p fis''' g''' g'' fis'' g'' a'' g'' g''' fis''' g''' g'' fis'' g'' a'' g'' | % m.17
  g'''16 fis''' g''' g'' fis'' g'' a'' g'' f'''! e''' f''' f''! e'' f'' g'' f'' | % m.18
  d'''16 cis''' d''' d'' cis'' d'' e'' d'' b''! ais'' b'' b'! ais' b' c''! b' | % m.19

  % System 3 (m. 20-22)
  c'''16 b''! c''' c'' b'! c'' d'' c'' g'' fis'' g'' g' fis' g' a' g' | % m.20
  c''16 b'! c'' c''' b''! c''' d''' c''' c'' b' c'' c''' b'' c''' d''' c''' | % m.21
  c''16\< b'! c'' c''' b''! c''' d''' c''' a'' gis'' a'' a''' gis''' a''' b'''! a'''\! | % m.22

  % System 4 (m. 23-25)
  g''!16_\markup { \italic "dim." } fis'' g'' g''' fis''' g''' a''' g''' g'' fis'' g'' b''! ais'' b'' c''' b'' | % m.23
  c'''16\> c'' b'! c'' c''' c'' b' c'' d''' d'' cis'' d'' e''' e'' dis'' e''\! | % m.24
  f'''16 f'' e'' f'' d'''\p d'' cis'' d'' b''! b'! ais' b' g''! g' fis' g' | % m.25

  % System 5 (m. 26-28)
  c'''16\> c'' b'! c'' c''' c'' b' c'' d''' d'' cis'' d'' e''' e'' dis'' e''\! | % m.26
  f'''16 f'' e'' f'' d'''\p d'' cis'' d'' b''! b'! ais' b' g''! g' fis' g' | % m.27
  c'''16 c'' b'! c'' c''' c'' b' c'' c''' d'' cis'' d'' c'''! ees'' d'' ees'' | % m.28

  % System 6 (m. 29-31)
  c'''16 e''! dis'' e'' c'''\< e'' dis'' e'' c''' f'' e'' f'' c''' fis'' eis'' fis''\! | % m.29
  c'''16\f g'' fis'' g'' c''' gis'' fisis'' gis'' c''' a'' gis'' a'' c''' bes'' a'' bes'' | % m.30
  \ottava #1
  c'''16 bes'' a'' bes'' c''' e''' g''' c'''' bes'''_\markup { \italic "dim." } a''' g''' f''' e''' d''' c''' bes'' | % m.31

  % Page 3 (p. 38), System 1 (m. 32-33)
  a''16\p c''' b''! c''' a''' c''' b'' c''' g'' c''' b'' c''' a''' c''' b'' c''' | % m.32
  f''16 a'' gis'' a'' a''' a'' gis'' a'' e'' a'' gis'' a'' a''' a'' gis'' a'' | % m.33

  % System 2 (m. 34-36)
  d''16 f'' e'' f'' f''' f'' e'' f'' c'' f'' e'' f'' f''' f'' e'' f'' | % m.34
  e''16 g'' fis'' g'' g''' g'' fis'' g'' f''! a'' gis'' a'' a''' a'' gis'' a'' | % m.35
  g''!16_\markup { \italic "cresc." } b''! ais'' b'' b'''! b'' ais'' b'' g'' c''' b'' c''' c'''' c''' b'' c''' | % m.36

  % System 3 (m. 37-39)
  a''16 d''' cis''' d''' d'''' d''' cis''' d''' a'' e''' dis''' e''' e'''' e''' dis''' e''' | % m.37
  bes''16\f f''' e''' f''' f'''' f''' e''' f''' b''! d''' cis''' d''' d'''' d''' cis''' d''' | % m.38
  c'''!16\> c'''' b'''! c'''' d'''' c'''' bes''' a''' g''' f''' e''' d''' c''' d''' bes'' c'''\! | % m.39

  % System 4 (m. 40-42)
  a''16\p c''' b''! c''' <a''' c''''> c''' b'' c''' g'' c''' b'' c''' <g''' c''''> c''' b'' c''' | % m.40
  f''16 a'' gis'' a'' <f''' a'''> a'' gis'' a'' e''_\markup { \italic "cresc." } a'' gis'' a'' <e''' a'''> a'' gis'' a'' | % m.41
  d''16 f'' e'' f'' <d''' f'''> f'' e'' f'' c'' f'' e'' f'' <c''' f'''> f'' e'' f'' | % m.42

  % System 5 (m. 43-45)
  e''16 g'' fis'' g'' <bes'' g'''> g'' fis'' g'' f''! a'' gis'' a'' <c''' a'''> a'' gis'' a'' | % m.43
  g''16\f d''' cis''' d''' d'''' d''' cis''' d''' b''! f''' e''' f''' f'''' f''' e''' f''' | % m.44
  c'''16\sf f''' e''' f''' f'''' f''' e''' f''' a'' c''' b''! c''' c'''' c''' b'' c''' | % m.45
  \ottava #0

  % Page 4 (p. 39), System 1 (m. 46-48)
  f''16 a'' gis'' a'' a''' a'' gis'' a'' e'' g''! fis'' g'' g''' g'' fis'' g'' | % m.46
  f''!16(\fp_\markup { \italic "legato." } f''' e''' f''' f''\< f''' e''' f''' f'' f''' e''' f''' f'' f''' e''' f'''\! | % m.47
  f''16\> f''' e''' f''' f'' f''' e''' f''' f'' f''' e''' f''' f'' f''' e''' f'''\!) | % m.48

  % System 2 (m. 49-51)
  f''16-._\markup { \italic "leggiermente." } f''' e''' f''' e''-. f''' e''' f''' d''-. e''' dis''' e''' b'!-. _\markup { \italic "cresc." } d'''! cis''' d''' | % m.49
  c''!16-. c'''! b''! c''' a'-. a'' gis'' a'' bes'-. bes'' a'' bes'' g'!-. g''! fis'' g'' | % m.50
  f''!16(\fp f''' e''' f''' f''\< f''' e''' f''' f'' f''' e''' f''' f'' f''' e''' f'''\! | % m.51

  % System 3 (m. 52-54)
  f''16\> f''' e''' f''' f'' f''' e''' f''' f'' f''' e''' f''' f'' f''' e''' f'''\!) | % m.52
  f''16-. f''' e''' f''' e''-. f''' e''' f''' d''-. _\markup { \italic "cresc." } e''' dis''' e''' b'!-. d'''! cis''' d''' | % m.53
  c''!16-. c'''! b''! c''' a'-. a'' gis'' a'' bes'-. bes'' a'' bes'' g'!-. g''! fis'' g'' | % m.54

  % System 4 (m. 55-57)
  f'!16\f f''! e'' f'' a' a'' gis'' a'' c'' c''' b''! c''' e'' e''' dis''' e''' | % m.55
  \ottava #1
  f''16 f''' e''' f''' a'' a''' gis''' a''' c''' c'''' b'''! c'''' e''' e'''' dis'''' e'''' | % m.56
  f'''16 f'''' e'''' f'''' e'''_\markup { \italic "cresc." } e'''' dis'''' e'''' f''' f'''' e'''' f'''' e''' e'''' dis'''' e'''' | % m.57

  % System 5 (m. 58-61)
  f'''16 f'''' e'''' f'''' e''' e'''' dis'''' e'''' f''' f'''' e'''' f'''' e''' e'''' dis'''' e'''' | % m.58
  f'''16\ff a''' f'''' c'''' a''' f''' c''' a'' \ottava #0 f'' c'' a' f' c' a f r16 | % m.59
  r2 <c'' f'' a'' c'''>8 r8 r4 | % m.60
  <a' c'' f'' a''>8 r8 r4 r2 \bar "|." | % m.61
}

lower = {
  \clef bass
  \key f \major
  \time 4/4

  % Page 1 (p. 36), System 1 (m. 1-2)
  \clef treble
  f'8 r8 <a' c''>8 r8 e'8 r8 <g' c''>8 r8 | % m.1
  d'8 r8 <f' a'>8 r8 c'8 r8 <e' a'>8 r8 | % m.2

  % System 2 (m. 3-4)
  bes8 r8 <d' f'>8 r8 \clef bass a8 r8 <c' f'>8 r8 | % m.3
  g8 r8 <bes c' e'>8 r8 a8 r8 <c' f' a'>8 r8 | % m.4

  % System 3 (m. 5-7)
  <<
    { \voiceOne f4 <g b! d'>4 e4 <g c'>4 | % m.5
      d4 <f g b!>4 c4 <e g c'>4 | % m.6
    }
    \new Voice { \voiceTwo f2( e2 | d2 c2) | }
  >> \oneVoice
  <f, f>8 r8 <f bes d'>8 r8 <g, g>8 r8 <g b! d' f'>8 r8 | % m.7

  % System 4 (m. 8-10)
  <c e g c'>4 r4 r2 | % m.8
  f8 r8 <a c' f'>8 r8 e8 r8 <g c' e'>8 r8 | % m.9
  d8 r8 <f a d'>8 r8 c8 r8 <e a c'>8 r8 | % m.10

  % System 5 (m. 11-13)
  bes,8 r8 <d f bes>8 r8 a,8 r8 <c f a>8 r8 | % m.11
  <c, c>8 r8 <c e bes>8 r8 <f, f>8 r8 <c f a>8 r8 | % m.12
  <b,,! b,!>8\sustainOn r8 <b, f aes>8 r8\sustainOff <d, d>8\sustainOn r8 <d aes b!>8 r8\sustainOff | % m.13

  % Page 2 (p. 37), System 1 (m. 14-16)
  <c, c>8\sustainOn r8 <f a! c'>8 r8 c8 r8 <f a c'>8 r8\sustainOff | % m.14
  <c, c>8\sustainOn r8 <c f a>8 r8\sustainOff <c, c>8\sustainOn r8 <c e bes>8 r8\sustainOff | % m.15
  <f, f>8\sustainOn r8 <a c' f'>8 r8\sustainOff <f, f>8 r8 r4 | % m.16

  % System 2 (m. 17-19)
  c8 r8 <g c' e'>8 r8 cis8 r8 <g bes e'>8 r8 | % m.17
  d8 r8 <g b! f'>8 r8 <g b f'>8 r8 <g b f'>8 r8 | % m.18
  g,8 r8 <g b! f'>8 r8 g,8 r8 <g b f'>8 r8 | % m.19

  % System 3 (m. 20-22)
  c8 r8 <g c' e'>8 r8 <g c' e'>8 r8 <g c' e'>8 r8 | % m.20
  << { \voiceOne e4 <g c'>4 e4 <gis c'>4 } \new Voice { \voiceTwo e2 e2 } >> \oneVoice | % m.21
  << { \voiceOne f4 <a c'>4 fis4 <c' ees'>4 } \new Voice { \voiceTwo f2 fis2 } >> \oneVoice | % m.22

  % System 4 (m. 23-25)
  << { \voiceOne g4 <c' e'!>4 g4 <b! f'>4 } \new Voice { \voiceTwo g2 g2 } >> \oneVoice | % m.23
  <c' e'>8 r8 <<
    { \voiceOne g2. | % m.24
      g8 \oneVoice r8 <g b! f'>8 r8 <g b d'>8 r8 <g b f'>8 r8 | % m.25
    }
    \new Voice { \voiceTwo e4( d4 c4 | <g, b,!>8) s8 s2. | }
  >> \oneVoice

  % System 5 (m. 26-28)
  <c' e'>8 r8 <<
    { \voiceOne g2. | % m.26
      g8 \oneVoice r8 <g b! f'>8 r8 <g b d'>8 r8 <g b f'>8 r8 | % m.27
    }
    \new Voice { \voiceTwo e4( d4 c4 | <g, b,!>8) s8 s2. | }
  >> \oneVoice
  <c' e'>8 r8 <<
    { \voiceOne c'2.~ | % m.28
      <g c'>8 \oneVoice r8 \voiceOne c'2.~ | % m.29
      <e c'>8 \oneVoice r8 \voiceOne c'2 \oneVoice <c fis c'>4 | % m.30
    }
    \new Voice { \voiceFour e4 f4 fis4 | s4 g4 a4 dis4 | s4 e4( f!4) s4 | }
    \new Voice { \voiceTwo c2.~ | c8 s8 c2.~ | c8 s8 c2 s4 | }
  >> \oneVoice
  <c g c'>4 r4 r2 \clef treble | % m.31

  % Page 3 (p. 38), System 1 (m. 32-33)
  f'8 r8 <a' c''>8 r8 e'8 r8 <g' c''>8 r8 | % m.32
  d'8 r8 <f' a'>8 r8 c'8 r8 <e' a'>8 r8 \clef bass | % m.33

  % System 2 (m. 34-36)
  bes8 r8 <d' f'>8 r8 a8 r8 <c' f'>8 r8 | % m.34
  g8 r8 <bes c' e'>8 r8 a8 r8 <c' f' a'>8 r8 | % m.35
  <<
    { \voiceOne f4 <g b! d'>4 e4 <g c'>4 | % m.36
      d4 <f g b!>4 c4 <e g c'>4 | % m.37
    }
    \new Voice { \voiceTwo f2( e2 | d2 c2) | }
  >> \oneVoice
  <f, f>8 r8 <f bes d'>8 r8 <g, g>8 r8 <g b! d' f'>8 r8 | % m.38
  <c e g c'>4 r4 r2 | % m.39

  % System 4 (m. 40-42)
  f8 r8 <a c' f'>8 r8 e8 r8 <g c' e'>8 r8 | % m.40
  d8 r8 <f a d'>8 r8 c8 r8 <e a c'>8 r8 | % m.41
  bes,8 r8 <d f bes>8 r8 a,8 r8 <c f a>8 r8 | % m.42

  % System 5 (m. 43-45)
  <c, c>8 r8 <c e bes>8 r8 <f, f>8 r8 <c f a>8 r8 | % m.43
  <b,,! b,!>8 r8 <b, f aes>8 r8 <d, d>8 r8 <d aes b!>8 r8 | % m.44
  <c, c>8 r8 <f a! c'>8 r8 c8 r8 <f a c'>8 r8 | % m.45

  % Page 4 (p. 39), System 1 (m. 46-48)
  <c, c>8 r8 <c f a>8 r8 <c, c>8 r8 <c e bes>8 r8 | % m.46
  <f, a, c f>8 r8 <<
    { \voiceOne a4 <g bes>4 <a c'>4 | % m.47
      <bes d'>4 <a cis'>4 <bes d'>4 <gis b!>4 | % m.48
      <a c'!>8 \oneVoice r8 <g,, g,>8 r8 <a,, a,>8 r8 <g, d g>8 r8 | % m.49
    }
    \new Voice { \voiceTwo f2.~ | f1~ | f8 s8 s2. | }
  >> \oneVoice
  <c, c>8 r8 <f a c'>8 r8 <c, c>8 r8 <e bes c'>8 r8 | % m.50
  <f, a, c f>8 r8 <<
    { \voiceOne a4 <g bes>4 <a c'>4 | % m.51
      <bes d'>4 <a cis'>4 <bes d'>4 <gis b!>4 | % m.52
      <a c'!>8 \oneVoice r8 <g,, g,>8 r8 <a,, a,>8 r8 <g, d g>8 r8 | % m.53
    }
    \new Voice { \voiceTwo f2.~ | f1~ | f8 s8 s2. | }
  >> \oneVoice
  <c, c>8 r8 <f a c'>8 r8 <c, c>8 r8 <e bes c'>8 r8 | % m.54

  % System 4 (m. 55-57)
  <f, f>8 r8 <f a c'>8 r8 <c, c>8 r8 <e bes c'>8 r8 | % m.55
  <f, f>8 r8 <f a c'>8 r8 <c, c>8 r8 <e bes c'>8 r8 | % m.56
  <f a c'>8 r8 <e bes c'>8 r8 <f a c'>8 r8 <e bes c'>8 r8 | % m.57

  % System 5 (m. 58-61)
  <f a c'>8 r8 <e bes c'>8 r8 <f a c'>8 r8 <e bes c'>8 r8 | % m.58
  <f, a, c f>2.\sustainOn r8 r16 f,16 | % m.59
  f,,8 r8 r4 <f a c' f'>8 r8 r4 | % m.60
  <f,, f,>8 r8 r4\sustainOff r2 \bar "|." | % m.61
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
    \tempo 2 = 88
  }
}
