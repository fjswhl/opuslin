\version "2.26.0"

\header {
  title = "18 Études de genre, Op. 109 — No. 4. Les bohémiens"
  composer = "Friedrich Burgmüller (1806-1874)"
  tagline = ##f
}

right = {
  \clef treble
  \key c \minor
  \time 4/4
  \tempo "Allegro non troppo" 4 = 152

  % Page 8 (p12), System 1 (m. 1-4)
  R1 | % m.1
  r4 <c' ees'>4-. <ees' g'>4-. <b d'>4-. | % m.2
  <c' ees'>4-. r4 r2 | % m.3
  r4 <c' ees'>4-. <c' d' aes'>4-. <b d' g'>4-. | % m.4

  % Page 8 (p12), System 2 (m. 5-9)
  c'4-.\mf c''4-> c''4-> c''4-> | % m.5
  c''8-.\< d''-. ees''-. f''-. g''-.\!\> d''( g'' f'')\! | % m.6
  f''8( c'' c''' c'' c''' c'' c''' c'' | % m.7
  c'''8\< c'' ees'' g'' aes''\!\> c'' b' g'')\! | % m.8
  d''8-. r8 <g' g''>4->\fp_\markup { \italic dolce } <g' f''>8-.( <g' ees''>-. <g' d''>4) | % m.9

  % Page 8 (p12), System 3 (m. 10-13)
  \repeat volta 2 {
    <g' c''>4-. <f' aes'>4-.( <aes' c''>4-. <f' ees''>4-. | % m.10
    <f' aes'>4-.)\pp_\markup { \italic delicato } g''8-! aes''-! bes''-! c'''-! d'''-! ees'''-! | % m.11
    \ottava #1
    f'''8-! g'''-! aes'''-! bes'''-! c''''-! d''''-! ees''''-! f''''-! | % m.12
    \acciaccatura { d''''8 } g''''8-!-> \ottava #0 r8 <g' g''>4->\fp <g' f''>8-.( <g' ees''>-. <g' d''>4) | % m.13

    % Page 8 (p12), System 4 (m. 14-18)
    <g' c''>4-. <f' aes'>4-. << { \voiceOne c''2( } \new Voice { \voiceTwo g'4\f\> f'4\! } >> \oneVoice | % m.14
    <g' b'>4-.) g'4(\f <c' c''>4->) <c' c''>8-. <c' c''>8-. | % m.15
    <c' c''>4-> <g' c''>8-. <g' c''>8-. << { c''4(^\markup { \italic rall. } b'4) } \\ { g'8-> aes'8_\markup { \italic dim. } g'8 f'8 } >> | % m.16
  }
  \alternative {
    {
      <ees' c''>8\p^\markup { \italic "a tempo" } r8 <g' g''>4->\fp_\markup { \italic dolce } <g' f''>8-.( <g' ees''>-. <g' d''>4) | % m.17
    }
    {
      <ees' c''>8\p r8 r4 r2 | % m.18
    }
  }

  % Page 8 (p12), System 5 (m. 19-23)
  r4 <c' ees'>4-. <ees' g'>4-. <b d'>4-. | % m.19
  <c' ees'>4-. r4 r2 | % m.20
  r4 <c' ees'>4-. <c' d' aes'>4-. <b d' g'>4-. | % m.21
  c'4-.\ff_\markup { \italic energico } <g g'>4-. <c' c''>4-. <g' b' d''>4-. | % m.22
  \key c \major
  <g' c'' e''>4-. <g' c'' g''>4-. << { \voiceTwo b'2( } \new Voice { \voiceOne <e'' g''>4(^\sf\> <d'' f''>4)\! } >> \oneVoice | % m.23

  % Page 9 (p13), System 1 (m. 24-28)
  <b' d''>4-.) \acciaccatura { d''8 } g''4-!\p_\markup { \italic legg. } \acciaccatura { ais'8 } g''4-! \acciaccatura { a'8 } g''4-! | % m.24
  \acciaccatura { g'8 } g''4-. \tuplet 3/2 { f'''16\> g''' f''' } d'''8-. \tuplet 3/2 { b''16 c''' b'' } g''8-. \tuplet 3/2 { f''16 g'' f'' } d''8-.\! | % m.25
  c''8-. r8 <g g'>4-.\ff <c' c''>4-. <g' b' d''>4-. | % m.26
  <g' c'' e''>4-. <g' c'' g''>4-. << { \voiceTwo b'2( } \new Voice { \voiceOne <e'' g''>4(^\sf\> <d'' f''>4)\! } >> \oneVoice | % m.27
  <b' d''>4-.) \acciaccatura { d''8 } g''4-!\p_\markup { \italic legg. } \acciaccatura { ais'8 } g''4-! \acciaccatura { a'8 } g''4-! | % m.28

  % Page 9 (p13), System 2 (m. 29-33)
  \acciaccatura { g'8 } g''4-. \tuplet 3/2 { e'''16\> f''' e''' } c'''8-. \tuplet 3/2 { a''16 b'' a'' } f''8-. \tuplet 3/2 { e''16 f'' e'' } c''8-.\! | % m.29
  b'8-. r8 <g' g''>4(\sf\> <b' f''>8-.\!) r8 <g' g''>4(\sf\> | % m.30
  <b' f''>8-.\!) r8 <a g'>4(\p\> <c' ees'>8-.\!) r8 <a g'>4(\< | % m.31
  <c' ees'>8-.\!) r8 <c' c''>8-.\f <c' c''>8-. <c' c''>4-^ <c' c''>8-. <c' c''>8-. | % m.32
  <c' c''>4-^ c'8-.(\sf\< d'8-.) <c' ees'>4-^ <c' d' f'>4-^\! | % m.33

  % Page 9 (p13), System 3 (m. 34-38)
  r4\f <c' ees' g'>4-. r4_\markup { \italic dim. } <g c' ees'>4-. | % m.34
  r4 <c' d'>4 r4 b4 | % m.35
  \key c \minor
  c'4-.\p c''4-> c''4-> c''4-> | % m.36
  c''8-.\< d''-. ees''-. f''-. g''-.\!\> d''( g'' f'')\! | % m.37
  f''8( c'' c''' c'' c''' c'' c''' c'' | % m.38

  % Page 9 (p13), System 4 (m. 39-42)
  c'''8 c'' ees'' g'' aes'' c'' b' g'') | % m.39
  g''8(\cresc bes' a' f'') f''( aes' g' ees'') | % m.40
  ees''8( a' gis' d'') d''( g' ges' c'') | % m.41
  \acciaccatura { c'8 } c''8-.(\sf\> aes'-. f'-. d'-.)\! r2 | % m.42

  % Page 9 (p13), System 5 (m. 43-47)
  R1 | % m.43
  R1 | % m.44
  R1 | % m.45
  R1 | % m.46
  R1 | % m.47
  \bar "|."
}

left = {
  \clef bass
  \key c \minor
  \time 4/4

  % Page 8 (p12), System 1 (m. 1-4)
  <<
    { r4 <ees g c'>4-> <f aes c'>8-. <ees g c'>-. <ees g c'>4 }
    \\
    { <c, c>4-.\pp\sustainOn s4\sustainOff s2 }
  >> | % m.1
  <ees g c'>4-. <c g>4-. <b, g>4-. <g, g>4-. | % m.2
  <c g>4-. <ees g c'>4-> <f aes c'>8-. <ees g c'>-. <ees g c'>4 | % m.3
  <ees g c'>4 <c g>4-. <f, f>4 <g, g>4-. | % m.4

  % Page 8 (p12), System 2 (m. 5-9)
  <c, c>4-.\sustainOn \clef treble <ees' g'>4->\sustainOff <f' aes'>8-. <ees' g'>-. <d' f'>4 | % m.5
  <ees' g'>4-. <c' g'>4-. <b g'>4-. <g g'>4-. | % m.6
  <c' g'>4-. <ees' g'>4-> <f' aes'>8-. <ees' g'>-. <d' f'>4 | % m.7
  <d' f'>4-. <c' g'>4-. \clef bass <f d'>4-. <g f'>4( | % m.8
  <c' ees'>8-.) r8 <f bes>4->\sustainOn <f bes>8-.( <f bes>-. <f bes>4)\sustainOff | % m.9

  % Page 8 (p12), System 3 (m. 10-13)
  \repeat volta 2 {
    <c g>4-. <c c'>4-.( <g c'>4-. <aes c'>4-. | % m.10
    <c c'>4-.)\sustainOn \clef treble <aes c' ees'>8-. <aes c' ees'>-. <aes c' ees'>4-. <aes c' ees'>4-.\sustainOff | % m.11
    \clef bass bes8-.\sustainOn r8 \clef treble <aes c' f'>8-. <aes c' f'>-. <aes c' f'>4-. <aes c' f'>4-.\sustainOff | % m.12
    <d' f'>8-.\sustainOn r8 \clef bass <f bes>4-> <f bes>8-.( <f bes>-. <f bes>4)\sustainOff | % m.13

    % Page 8 (p12), System 4 (m. 14-18)
    <c g>4-. <c c'>4-. << { c'4~ c'4 } \\ { g2~ } >> | % m.14
    <g c'>4-. g8-. f-. ees-. d-. c-. bes,-. | % m.15
    aes,8-. g,-. f,-. ees,-. c,4( g4) | % m.16
  }
  \alternative {
    {
      c,8-. r8 <f bes>4->\sustainOn <f bes>8-.( <f bes>-. <f bes>4)\sustainOff | % m.17
    }
    {
      c,8-.\sustainOn r8\sustainOff <ees g c'>4-> <f aes c'>8-. <ees g c'>-. <ees g c'>4 | % m.18
    }
  }

  % Page 8 (p12), System 5 (m. 19-23)
  <ees g c'>4-. <c g>4-. <b, g>4-. <g, g>4-. | % m.19
  <c g>4-. <ees g c'>4-> <f aes c'>8-. <ees g c'>-. <ees g c'>4 | % m.20
  <ees g c'>4 <c g>4-. <f, f>4 <g, g>4-. | % m.21
  <ees, ees>4-.\sustainOn <c, c>4 <ees, ees>4-. <g, g>4-.\sustainOff | % m.22
  \key c \major
  <c c'>4-.\sustainOn <e, e>4-. <f, f>4-. <d, d>4-.\sustainOff | % m.23

  % Page 9 (p13), System 1 (m. 24-28)
  <g, g>4-. \clef treble <g f'>4-.\sustainOn <g e'>4-. <g ees'>4-.\sustainOff | % m.24
  <g d'>4-.\sustainOn <g b f'>2 <g c' e'>4~\sustainOff | % m.25
  <c' e'>8-. r8 \clef bass <g,, g,>4-.\sustainOn <c, c>4-. <g, g>4-.\sustainOff | % m.26
  <c c'>4-.\sustainOn <e, e>4-. <f, f>4-. <d, d>4-.\sustainOff | % m.27
  <g, g>4-. \clef treble <g f'>4-.\sustainOn <g e'>4-. <g ees'>4-.\sustainOff | % m.28

  % Page 9 (p13), System 2 (m. 29-33)
  <g e'>4-.\sustainOn <g c' e'>2 <g c' e'>4(\sustainOff | % m.29
  <a c'>8-.) r8 <g b>4( <a c'>8-.) r8 <g b>4( | % m.30
  <a c'>8-.) r8 \clef bass <e g>4( <f aes>8-.) r8 <e g>4( | % m.31
  <f aes>8-.) r8 <c, c>2->(\sustainOn <bes,, bes,>4 | % m.32
  <aes,, aes,>4-.) <aes, aes>2 <g, g>4\sustainOff | % m.33

  % Page 9 (p13), System 3 (m. 34-38)
  <g, g>4-. r4 <g,, g,>4-. r4 | % m.34
  <g,, g,>4-. <fis a>4 <g,, g,>4-. <f g>4 | % m.35
  \key c \minor
  <c, c>4-.\sustainOn \clef treble <ees' g'>4->\sustainOff <f' aes'>8-. <ees' g'>-. <d' f'>4 | % m.36
  <ees' g'>4-. <c' g'>4-. <b g'>4-. <g g'>4-. | % m.37
  <c' g'>4-. <ees' g'>4-> <f' aes'>8-. <ees' g'>-. <d' f'>4 | % m.38

  % Page 9 (p13), System 4 (m. 39-42)
  <d' f'>4-. <c' g'>4-. \clef bass <f d'>4-. <g f'>4-. | % m.39
  <e c'>4-. <g c'>4-. <ees bes>4-. <f bes>4-. | % m.40
  <d a>4-. <f a>4-. <b, aes>4-. <d aes>4-. | % m.41
  <f aes>4 r4 c'8-. aes-. f-. d-. | % m.42

  % Page 9 (p13), System 5 (m. 43-47)
  <<
    { r2 g4-. <b, d f>4-. }
    \\
    { c8-._\markup { \italic m.g. } aes,-. f,-. d,-. g,4 g,,4 }
  >> | % m.43
  <<
    { <c ees g>4-. <c ees g>4-. <c ees g>4-. <c ees g>4-. }
    \\
    { c,8-.\sustainOn d,8-. ees,4-.\sustainOff r2 }
  >> | % m.44
  <<
    { <c f aes>4->^\markup { \italic perdendosi } <c ees g>4-. <c ees g>4-. <c ees g>4-. }
    \\
    { c,8-.\sustainOn d,8-. ees,4-.\sustainOff r2 }
  >> | % m.45
  <<
    { r4^\markup { \italic rall. } <c ees g>4-.-_ r4 <c ees g>4-.-_ }
    \\
    { c,4\sustainOn r4 c,4 r8\sustainOff r8 }
  >> | % m.46
  <c,, c,>2\ppp\sustainOn r2\sustainOff | % m.47
  \bar "|."
}

\score {
  \new PianoStaff <<
    \new Staff = "right" \right
    \new Staff = "left" \left
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" \right
      \new Staff = "left" \left
    >>
  }
  \midi {
    \tempo 4 = 152
  }
}
