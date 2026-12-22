\version "2.26.0"

\header {
  title = "18 Études de genre, Op. 109 — No. 10. La vélocité"
  composer = "Friedrich Burgmüller (1806-1874)"
  tagline = ##f
}

right = {
  \clef treble
  \key c \major
  \time 6/8
  \tempo "Vivo" 4. = 104

  \repeat volta 2 {
    % Page 18 (p22), System 1 (m. 1-3)
    c''16(\p-\markup { \italic "leggiero" } d''16 e''16 f''16 fis''16 g''16
    a''16 g''16 f''16 e''16 g''16 a''16 | % m.1
    \ottava #1
    c'''16\cresc d'''16 e'''16 f'''16 fis'''16 g'''16
    a'''16 g'''16 f'''16 e'''16 g'''16 a'''16 | % m.2
    c''''16\f\< b'''16 g''''16 f''''!16\> e''''16 d''''16\!
    c''''16 a'''16 g'''16 f'''16 e'''16 d'''16 | % m.3

    % Page 18 (p22), System 2 (m. 4-7)
    d''''16 c''''16 e''''16 d''''16 c''''16 b'''16
    a'''16 g'''16 f'''16 e'''16 d'''16 c'''16) | % m.4
    \ottava #0
    c''16(\p d''16 e''16 f''16 fis''16 g''16
    a''16 g''16 f''16 e''16 g''16 a''16 | % m.5
    \ottava #1
    c'''16\cresc d'''16 e'''16 f'''16 fis'''16 g'''16
    a'''16 g'''16 f'''16 e'''16 g'''16 a'''16 | % m.6
    c''''16\f\< b'''16 d''''16 c''''16\> b'''16 a'''16\!
    g'''16 f'''16 g'''16 f'''16 e'''16 d'''16 | % m.7
    \ottava #0
  }
  \alternative {
    % Page 18 (p22), System 3 (m. 8-11)
    {
      fis'''16 e'''16 d'''16 c'''16 b''16 a''16
      g''16 fis''16 a''16 g''16 f''!16 d''16) | % m.8
    }
    {
      fis'''16 e'''16 d'''16 c'''16 b''16 a''16
      g''8-. r8 r8 | % m.9
    }
  }
  f''16(\p g''16 f''16 e''16 d''16 c''16
  b'16 c''16 b'16 a'16 g'16 f'16 | % m.10
  e'16 f'16 e'16 dis'16 e'16 c''16
  b'8-.) r8 r8 \clef bass | % m.11

  % Page 18 (p22), System 4 (m. 12-15)
  dis16(\f e16 f16 e16 d16 e16
  g16 a16 b16 a16 g16 a16 | % m.12
  cis'16 d'16 e'16 d'16 cis'16 d'16
  e'8-.) r8 r8 \clef treble | % m.13
  f''16(\p g''16 aes''16 g''16 f''16 ees''16
  d''16 ees''16 f''16 ees''16 d''16 c''16 | % m.14
  b'16 c''16 b'16 ais'16 b'16 aes''16
  g''8-.) r8 r8 \clef bass | % m.15

  % Page 18 (p22), System 5 (m. 16-19)
  dis16(\f e16 g16 f16 e16 d16
  g16 a16 bes16 a16 g16 a16 | % m.16
  c'16 des'16 ees'16 des'16 c'16 des'16
  ees'8-.) r8 r8 \clef treble | % m.17
  ees''16(\p f''16 ees''16 bes'16 g''8-.)
  r8 aes''8->( c''8) | % m.18
  ees''16( f''16 ees''16 bes'16 g''8-.)
  r8 aes''8->( c''8) | % m.19

  % Page 19 (p23), System 1 (m. 20-23)
  ees''16( f''16 ees''16 bes'16 g''8-.)
  e''!16(\cresc f''16 e''16 b'!16 g''8-.) | % m.20
  f''16( g''16 f''16 c''16 g''8-.)
  fis''16( g''16 fis''16 c''16 g''8-.) | % m.21
  g''16(\f-\markup { \italic "risoluto" } a''16 g''16 f''16 e''16 d''16
  cis''16 d''16 a'16 b'16 gis'16 a'16 | % m.22
  c'16 d'16 e'16 g'16 a16 b16
  cis16 d16 e16 a16 b16 cis'16 | % m.23

  % Page 19 (p23), System 2 (m. 24-27)
  a4\sf) r8 <f' g'>4.\sf\> | % m.24
  <fis' aes' bes'>4.\dim <f' g' b'>4.\!^\markup { \italic "rall." } | % m.25
  c''16(\p-\markup { \italic "a tempo" } d''16 e''16 f''16 fis''16 g''16
  a''16 g''16 f''16 e''16 g''16 a''16 | % m.26
  \ottava #1
  c'''16\cresc d'''16 e'''16 f'''16 fis'''16 g'''16
  a'''16 g'''16 f'''16 e'''16 g'''16 a'''16 | % m.27

  % Page 19 (p23), System 3 (m. 28-31)
  c''''16\f\< b'''16 g''''16 f''''!16\> e''''16 d''''16\!
  c''''16 a'''16 g'''16 f'''16 e'''16 d'''16 | % m.28
  \ottava #0
  c'''16 d'''16 e'''16 d'''16 c'''16 b''16
  a''16 g''16 f''16 e''16 d''16 c''16) | % m.29
  c''16(\cresc d''16 e''16 f''16 fis''16 g''16
  a''16 g''16 f''16 g''16 a''16 g''16) | % m.30
  a''16(\> g''16 fis''16 g''16 a''16 g''16)
  a''16(\> g''16 fis''16 g''16 a''16 g''16)\! | % m.31

  % Page 19 (p23), System 4 (m. 32-35)
  a''16(\> g''16 fis''16 g''16 a''16 g''16)
  aes''16(\sf\> g''16 f''!16 g''16 f''16 g''16)\! | % m.32
  c''16(\cresc f''16 e''16 d''16 c''16 b'16
  a'16 g'16 f'16 e'16 d'16 c'16) | % m.33
  c'16(\f d'16 dis'16 e'16 f'16-.) r16
  c'16( d'16 dis'16 e'16 f'16-.) r16 | % m.34
  c'16( d'16 dis'16 e'16 f'16-.) r16
  c'16( d'16 dis'16 e'16 f'16-.) r16 | % m.35

  % Page 19 (p23), System 5 (m. 36-40)
  c'16( d'16 dis'16 e'16 f'16-.) r16
  r4 r8 | % m.36
  r4. r4. | % m.37
  aes8-^-.\sf r8 r8 <f' g' c''>8-.\sf r8 r8 | % m.38
  g8-^-.\sf r8 r8 <c' e' c''>8-.\sf r8 r8 | % m.39
  c'8-^-.\sf r8 r8 <e' g' c'' e''>8-.\sf r8 r8\fermata \bar "|." | % m.40
}

left = {
  \clef bass
  \key c \major
  \time 6/8

  \repeat volta 2 {
    % Page 18 (p22), System 1 (m. 1-3)
    <c' e'>8-.\sustainOn[ g8-. g8-.\sustainOff]
    <d' f'>8-.[ g8-. g8-.] | % m.1
    <c' e'>8-.\sustainOn[ g8-. g8-.\sustainOff]
    <d' f'>8-.[ g8-. g8-.] | % m.2
    <c' e'>8-.\sustainOn[ <c' e'>8-. r8\sustainOff]
    <g b f'>8-.[ <g b f'>8-. r8] | % m.3

    % Page 18 (p22), System 2 (m. 4-7)
    <g b f'>8-.[ <g c' e'>8-. r8]
    <g c' e'>8-.[ <g d' f'>8-. r8] | % m.4
    <c' e'>8-.\sustainOn[ g8-. g8-.\sustainOff]
    <d' f'>8-.[ g8-. g8-.] | % m.5
    <c' e'>8-.\sustainOn[ g8-. g8-.\sustainOff]
    <d' f'>8-.[ g8-. g8-.] | % m.6
    <c' e'>8-.\sustainOn[ <c' e'>8-. r8\sustainOff]
    <g b f'>8-.[ <g b f'>8-. r8] | % m.7
  }
  \alternative {
    % Page 18 (p22), System 3 (m. 8-11)
    { <fis a d'>8-.[ <fis a d'>8-. r8] <g b d'>8-. r8 r8 | } % m.8
    { <fis a d'>8-.[ <fis a d'>8-. r8] <g b d'>8-.[ g8-. g8-.] | } % m.9
  }
  <g c' e'>8-.\sustainOn[ <g c' e'>8-. <g c' e'>8-.\sustainOff]
  <g c' e'>8-.[ <g c' e'>8-. <g c' e'>8-.] | % m.10
  <g b f'>8-.\sustainOn[ <g b f'>8-. <g b f'>8-.\sustainOff]
  <g b f'>8-.[ <g b f'>8-. <g b f'>8-.] | % m.11

  % Page 18 (p22), System 4 (m. 12-15)
  <g c' e'>8-.[ <g c' e'>8-. <g c' e'>8-.]
  <g c' e'>8-.[ <g c' e'>8-. <g c' e'>8-.] | % m.12
  <g c' e'>8-.[ <g c' e'>8-. <g c' e'>8-.]
  <g c' e'>8-.[ <g c' e'>8-. <g c' e'>8-.] | % m.13
  <f aes d'>8-.\sustainOn[ <f aes d'>8-. <f aes d'>8-.\sustainOff]
  <f aes d'>8-.[ <f aes d'>8-. <f aes d'>8-.] | % m.14
  <g b f'>8-.[ <g b f'>8-. <g b f'>8-.]
  <g b f'>8-.[ <g b f'>8-. <g b f'>8-.] | % m.15

  % Page 18 (p22), System 5 (m. 16-19)
  <g c' e'>8-.[ <g c' e'>8-. <g c' e'>8-.]
  <g c' e'>8-.[ <g c' e'>8-. <g c' e'>8-.] | % m.16
  <ges c' ees'>8-.[ <ges c' ees'>8-. <ges c' ees'>8-.]
  <ges c' ees'>8-.[ <ges c' ees'>8-. <ges c' ees'>8-.] | % m.17
  <aes c' ees'>8-.\sustainOn[ <aes c' ees'>8-. <aes c' ees'>8-.\sustainOff]
  <aes c' ees'>8-.[ <aes c' ees'>8-. <aes c' ees'>8-.] | % m.18
  <aes c' ees'>8-.\sustainOn[ <aes c' ees'>8-. <aes c' ees'>8-.\sustainOff]
  <aes c' ees'>8-.[ <aes c' ees'>8-. <aes c' ees'>8-.] | % m.19

  % Page 19 (p23), System 1 (m. 20-23)
  <aes c' ees'>8-.\sustainOn[ <aes c' ees'>8-. <aes c' ees'>8-.\sustainOff]
  <g c' e'>8-.[ <g c' e'>8-. <g c' e'>8-.] | % m.20
  <f aes c' f'>8-.\sustainOn[ <f aes c' f'>8-. <f aes c' f'>8-.\sustainOff]
  <fis a c' fis'>8-.[ <fis a c' fis'>8-. <fis a c' fis'>8-.] | % m.21
  <<
    { <g b! d' f'!>2. }
    { s2\sustainOn s4\sustainOff }
  >> | % m.22
  g16(\sustainOn a16 b16 c'16 d16 e16
  fis16 g16 a16 d16 e16 fis16\sustainOff | % m.23

  % Page 19 (p23), System 2 (m. 24-27)
  g8-.\sustainOn g8-. g8-.) r8 <g g'>8-.[ <g g'>8-.\sustainOff] | % m.24
  r8 <g g'>8-.[ <g g'>8-.] r8 <g g'>8-.[ <g g'>8-.] | % m.25
  <c' e'>8-.\sustainOn[ g8-. g8-.\sustainOff]
  <d' f'>8-.[ g8-. g8-.] | % m.26
  <c' e'>8-.\sustainOn[ g8-. g8-.\sustainOff]
  <d' f'>8-.[ g8-. g8-.] | % m.27

  % Page 19 (p23), System 3 (m. 28-31)
  <c' e'>8-.\sustainOn[ <c' e'>8-. r8\sustainOff]
  <g b f'>8-.[ <g b f'>8-. r8] | % m.28
  <g b f'>8-.[ <g c' e'>8-. r8]
  <g c' e'>8-.[ <g d' f'>8-. r8] | % m.29
  <c' e'>8-.[ g8-. g8-.]
  <<
    { \voiceOne s8 <c' e'>8 <c' e'>8 }
    \new Voice { \voiceTwo aes4.-> }
  >> | % m.30
  <<
    { \voiceOne s8 <c' e'>8 <c' e'>8 }
    \new Voice { \voiceTwo g4. }
  >>
  <<
    { \voiceOne s8 <c' e'>8 <c' e'>8 }
    \new Voice { \voiceTwo f4. }
  >> | % m.31

  % Page 19 (p23), System 4 (m. 32-35)
  <<
    { \voiceOne s8 <c' e'>8 <c' e'>8 }
    \new Voice { \voiceTwo e4. }
  >>
  <<
    { \voiceOne s8 <c' ees'>8 <c' ees'>8 }
    \new Voice { \voiceTwo <dis fis>4. }
    { s4\sustainOn s8\sustainOff }
  >> | % m.32
  \oneVoice
  <g c' e'>8-. r8 r8 <g b f'>8-. r8 r8 | % m.33
  <c e g>4(\sustainOn c'8-^-.\sustainOff
  <c e g>4\sustainOn c'8-^-.\sustainOff | % m.34
  <c e g>4\sustainOn c'8-^-.\sustainOff
  <c e g>4\sustainOn c'8-^-.\sustainOff | % m.35

  % Page 19 (p23), System 5 (m. 36-40)
  <c e g>4\sustainOn c'8-^-.\sustainOff)
  g16-\markup { \italic "m.d." }( a16 b16 c'16 d'16-.) r16 | % m.36
  g16( a16 b16 c'16 d'16-.) r16
  g16( a16 b16 c'16 d'16-.) r16 | % m.37
  <aes,, aes,>8-^-.\sustainOn r8 r8 <f aes b>8-.\sustainOff r8 r8 | % m.38
  <g,, g,>8-^-.\sustainOn r8 r8 <g c' e'>8-.\sustainOff r8 r8 | % m.39
  <c,, c,>8-^-.\sustainOn r8 r8 \clef treble <c' e' g' c''>8-.\sustainOff r8 r8\fermata \bar "|." | % m.40
}

music = \new PianoStaff <<
  \new Staff = "right" \right
  \new Staff = "left" \left
>>

\paper {
  page-count = 2
}

\score {
  \music
  \layout { }
}

\score {
  \unfoldRepeats { \music }
  \midi {
    \tempo 4. = 104
  }
}
