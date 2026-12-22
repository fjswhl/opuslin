\version "2.26.0"

\header {
  title = "Waldszenen, Op. 82 — No. 6. Herberge"
  composer = "Robert Schumann (1810-1856)"
  tagline = ##f
}

rhMusic = <<
  \new Voice = "rh1" {
    \clef treble
    \key ees \major
    \time 4/4
    \tempo "Mässig." 4 = 130
    \voiceOne

    % Page 1 (p12), System 1 (m. 1-4)
    bes'4.(\mf g'8 f'8[ g'8 aes'8 <c' bes'>8]) | % m.1
    g'4-._- g'4-._- f'2 | % m.2
    \oneVoice <bes d'>8.[ <f' bes'>16] <g' bes'>2~ <g' bes'>4 | % m.3
    \voiceOne bes'4( aes'4 g'2) | % m.4

    % Page 1 (p12), System 2 (m. 5-8)
    \acciaccatura bes8 bes'4.( g'8 f'8[ g'8 aes'8 <c' bes'>8]) | % m.5
    g'4-._- g'4-._- f'2 | % m.6
    \oneVoice <b d'>8.[ <g' c''>16] <g' c''>2~ <g' c''>4 | % m.7
    \voiceOne bes'4( a'4 bes'2) \bar "||" | % m.8

    % Page 1 (p12), System 3 (m. 9-12)
    \oneVoice <bes ees'>8.[ <g' bes'>16] <g' bes'>2(\sfp <e' g'>4) | % m.9
    <bes ees'>8.-.[ <g' bes'>16] <g' bes'>2(\sfp <e' g'>4) | % m.10
    <d'' f''>8-.\<[ f''-. g''-. <a' a''>-.]\! <bes' bes''>-.\>[ f''-. d''-. bes'-.]\! | % m.11
    <g' c'' ees''>4. <g' b' f''>8 <c'' ees''>2 | % m.12

    % Page 1 (p12), System 4 (m. 13-16)
    <f' aes' c''>8.-.[ aes''16] aes''4~( aes''8[ g''8 f''8 e''8]) | % m.13
    \voiceOne f''8[ e''8 g''8 f''8] d''2 | % m.14
    \oneVoice <c' ees'>8.-.[ <g' c''>16] <g' c''>8[ <f' aes'>8] <c' ees'>8.-.[ <g' c''>16] <g' c''>8[ <f' aes'>8] | % m.15
    <ees' g'>8.[ <ees'' g''>16] <ees'' g''>2(\f <d'' g''>4) | % m.16

    % Page 2 (p13), System 1 (m. 17-20)
    <c' f'>8.[ <a' c''>16] <a' c''>8[ <g' bes'>8] <c' f'>8.[ <a' c''>16] <a' c''>8[ <g' bes'>8] | % m.17
    \voiceOne g''2( g''8[ f''8 d''8 cis''8]) | % m.18
    f''8-.\p r8 g''8-. r8 f''8-. r8 e''8-. r8 | % m.19
    f''8-. r8 f''8-. r8 f''16^[( ees''16 d''16 ees''16] c''8) r8 | % m.20

    % Page 2 (p13), System 2 (m. 21-24)
    f''8-. r8 g''8-. r8 f''8-. r8 e''8-. r8 | % m.21
    f''8-. r8 f''8-. r8 f''16^[( ees''16 d''16 ees''16] c''8) r8 | % m.22
    \oneVoice ges''16( f''16 ees''16 f''16) des''8. r16 des''16( ces''16 bes'16 ces''16) f'8 r8 | % m.23
    f''16( ees''16 d''16 ees''16) c''8 r8 c''16( bes'16 a'16 bes'16) ees'8 r8 | % m.24

    % Page 2 (p13), System 3 (m. 25-28)
    \voiceOne g'8-. r8 g'8-. r8 f'8-. r8 f'8-. r8 | % m.25
    bes'4.( g'8 f'8[ g'8 aes'8 <c' bes'>8]) | % m.26
    \oneVoice <bes d'>8.[ <f' bes'>16] <g' bes'>2~ <g' bes'>4 | % m.27
    \voiceOne bes'4( aes'4 g'2) | % m.28

    % Page 2 (p13), System 4 (m. 29-32)
    \acciaccatura bes8 bes'4.( g'8 f'8[ g'8 aes'8 <c' bes'>8]) | % m.29
    g'4-._- g'4-._- f'2 | % m.30
    \oneVoice <b d'>8.[ <g' c''>16] <g' c''>2~ <g' c''>4 | % m.31
    \voiceOne bes'4( a'4 bes'2) \bar "||" | % m.32

    % Page 2 (p13), System 5 (m. 33-36)
    \oneVoice <bes ees'>8.-.[ <ees' ges'>16] <ees' bes' ees''>2(\sfp <d' f' bes'>4) | % m.33
    <bes ees'>8.-.[ <ees' bes'>16] <ees' bes' ees''>2(\sfp <d' f' bes'>4) | % m.34
    <f' aes' c''>8.\f[ <aes' c''>16] <g' bes'>8[ <f' aes'>8] <g' bes'>8-.[ <aes' c''>-. <bes' d''>-. <c'' ees''>-.] | % m.35
    <f' aes'>8-.[ <g' bes'>-. <aes' c''>-. <bes' d''>-.] \grace a'8 g'2\trill | % m.36

    % Page 3 (p14), System 1 (m. 37-40)
    f'8-.[ g'-. aes'-. <f' bes'>-.] <ees' g'>8-. r8 <c' f' aes'>8-. r8 | % m.37
    <ees' g' c''>8-. r8 <ees' aes' c''>8-. r8 <ees' g' bes'>2\f | % m.38
    g'16(\p aes'16 bes'16 c''16) f'16( g'16 aes'16 bes'16) ees'16( f'16 g'16 aes'16) d'16( ees'16 f'16 g'16) | % m.39
    <c' ees' aes'>2(\sfp <bes ees' g'>8) r8 <aes d' f'>8-. r8 | % m.40

    % Page 3 (p14), System 2 (m. 41-44)
    <bes ees'>8.[ <g' bes'>16] <g' bes'>4-^ <bes ees'>8.[ <g' bes'>16] <g' bes'>4 | % m.41
    <bes ees'>8.[ <g' bes'>16] <g' bes'>4-^ <bes ees'>8.[ <g' bes'>16] <g' bes'>4 | % m.42
    \voiceOne bes'4.( g'8 f'8[ g'8 aes'8 bes'8]) | % m.43
    \oneVoice f'16( g'16 aes'16 bes'16) <aes c' f'>4(\p <g bes ees'>4) r4 \bar "||" | % m.44

    % Page 3 (p14), System 3 (m. 45-48)
    <aes c' f'>4 <bes ees' g'>4-. <ces' ees' aes'>4-. <bes ees' g'>4-. | % m.45
    <bes des' e' g'>8(\p^\markup { \italic "Etwas zurückhaltend." } des'8 e'8 g'8 bes'8 des''8 e''8 g''8) | % m.46
    <g' bes' ees''>8-. r8 r4 <f' aes' b' d''>8-.^\markup { \italic "Im Tempo." } r8 <ees' g' bes' ees''>8-. r8 | % m.47
    r8 <ees' g' bes'>8-. r8 <ees' aes' bes'>8-. r8 <ees' g' bes'>8-. r8 <ees' g' bes'>8-. | % m.48

    % Page 3 (p14), System 4 (m. 49-52)
    r8 <ees' g' bes'>8-. r8 <ees' g' bes'>8-. r8 <ees' f' aes'>8-. r8 <ees' g' bes'>8-. | % m.49
    r8 <ees' g' bes'>8-. r8 <ees' aes' bes'>8-. r8 <ees' g' bes'>8-. r8 <ees' g' bes'>8-. | % m.50
    r8 <ees' g' bes'>8-. r8 <ees' f' aes'>8-. r8 <ees' g' bes'>8-. r8 <ees' g' bes'>8-. | % m.51
    <d' f' aes' bes'>2^\markup { \italic "ten." } ees'8(\p[ g'8 bes'8 ees''8]) | % m.52

    % Page 3 (p14), System 5 (m. 53-56)
    <d' f' aes' bes'>2^\markup { \italic "ten." } bes8(^\markup { \italic "Etwas langsamer." }[ ees'8 g'8 bes'8-.]) | % m.53
    g8([ bes8 ees'8 g'8-.]) <ees g bes ees'>8-. r8 r4\fermata | % m.54
    <bes ees' g' bes'>4.(\pp^\markup { \italic "Im Tempo." } g'8 f'8[ g'8 aes'8 <c' bes'>8-.]) | % m.55
    <bes ees' g'>8-. r8 <aes d' f'>8-. r8 <g bes ees'>8-. r8 r4 \bar "|." | % m.56
  }
  \new Voice = "rh2" {
    \voiceTwo
    s1 | % m.1
    r8 <bes ees'>8 r8 <aes d'>8 <g bes ees'>2 | % m.2
    s4 s4\< s4\> s4\! | % m.3
    r8 <bes ees'>8 r8 <aes d'>8 <bes ees'>8[ \change Staff = "left" \stemUp bes8 g8 ees8] \change Staff = "right" \stemDown | % m.4

    s1 | % m.5
    r8 <bes ees'>8 r8 <aes d'>8 <g bes ees'>2 | % m.6
    s4 s4\< s4\> s4\! | % m.7
    r8 <ees' g'>8 r8 <d' f'>8 <d' f'>2 | % m.8

    s1*5 | % m.9-13
    s2 g'8[ f'8 a'8 g'8] | % m.14
    s1*3 | % m.15-17
    g'2 s2 | % m.18
    r8 <bes ees'>8 r8 <bes ees'>8 r8 <bes ees'>8 r8 <bes ees'>8 | % m.19
    r8 <bes ees'>8 r8 <bes ees'>8 s2 | % m.20

    r8 <bes ees'>8 r8 <bes ees'>8 r8 <bes ees'>8 r8 <bes ees'>8 | % m.21
    r8 <bes ees'>8 r8 <bes ees'>8 s2 | % m.22
    s1*2 | % m.23-24

    r8 <bes ees'>8 r8 <bes ees'>8 r8 <bes ees'>8 r8 <bes ees'>8 | % m.25
    r8 <bes ees'>8 r8 <bes ees'>8 s2 | % m.26
    s1 | % m.27
    r8 <bes ees'>8 r8 <aes d'>8 <bes ees'>8[ \change Staff = "left" \stemUp bes8 g8 ees8] \change Staff = "right" \stemDown | % m.28

    s1 | % m.29
    r8 <bes ees'>8 r8 <aes d'>8 <g bes ees'>2 | % m.30
    s1 | % m.31
    r8 <ees' g'>8 r8 <d' f'>8 <d' f'>2 | % m.32

    s1*10 | % m.33-42
    <ees' g'>4. s8 s2 | % m.43
    s1*13 | % m.44-56
  }
>>

lhMusic = {
  \clef bass
  \key ees \major
  \time 4/4

  % Page 1 (p12), System 1 (m. 1-4)
  g8(\sustainOn ees8 bes,8 ees,8\sustainOff) bes,4.^( f,8) | % m.1
  g,4 a,4 bes,8( g,8 ees,8 c,8) | % m.2
  f,8 r8 bes,8.[ <bes d'>16] <bes d'>4 <aes c'>4 | % m.3
  ees4 bes,4 ees2 | % m.4

  % Page 1 (p12), System 2 (m. 5-8)
  g8(\sustainOn ees8 bes,8 ees,8\sustainOff) bes,4.^( f,8) | % m.5
  g,4 a,4 bes,8( g,8 ees,8 c,8) | % m.6
  b,8 r8 c8.[ <g c'>16] <g c'>4 <f bes>4 | % m.7
  ees4 f4 bes8( f8 d8 bes,8) \bar "||" | % m.8

  % Page 1 (p12), System 3 (m. 9-12)
  g8 r8 g,8.[ <g bes>16] <g bes>2\sfp | % m.9
  g8 r8 g,8.[ <g bes>16] <g bes>2\sfp | % m.10
  \clef treble <c' f'>4. <d' ees'>8 <c' f'>2 | % m.11
  c'8-.\<[ d'-. ees'-. f'-.]\! g'-.\>[ ees'-. c'-. g-.]\! \clef bass | % m.12

  % Page 1 (p12), System 4 (m. 13-16)
  a4\sustainOn \clef treble a8.[ a'16] a'4\sustainOff <b c'>4 | % m.13
  <f g>1 \clef bass | % m.14
  g,8 r8 r8 g8 g,8 r8 r8 g8 | % m.15
  g8 r8 g,8.[ <g b>16] <g b>2 | % m.16

  % Page 2 (p13), System 1 (m. 17-20)
  f8.[ c'16] c'8[ bes8] f8.[ c'16] c'8[ bes8] | % m.17
  <b d'>4 <d' f'>8.[ <ees' ges'>16] <g c'>2 | % m.18
  bes,8-. r8 bes,8-. r8 bes,8-. r8 bes,8-. r8 | % m.19
  bes,8-. r8 bes,8-. r8 ees8(\sustainOn bes8 g8\sustainOff) r8 | % m.20

  % Page 2 (p13), System 2 (m. 21-24)
  bes,8-. r8 bes,8-. r8 bes,8-. r8 bes,8-. r8 | % m.21
  bes,8-. r8 bes,8-. r8 ees8(\sustainOn bes8 g8\sustainOff) r8 | % m.22
  <ees, ees>2 <des, des>2 | % m.23
  <c, c>2 <bes,, bes,>2 | % m.24

  % Page 2 (p13), System 3 (m. 25-28)
  bes4.( g8 f8[ g8 aes8 bes8]) | % m.25
  g8(\sustainOn ees8 bes,8 ees,8\sustainOff) bes,4.^( f,8) | % m.26
  f,8 r8 bes,8.[ <bes d'>16] <bes d'>4 <aes c'>4 | % m.27
  ees4 bes,4 ees2 | % m.28

  % Page 2 (p13), System 4 (m. 29-32)
  g8(\sustainOn ees8 bes,8 ees,8\sustainOff) bes,4.^( f,8) | % m.29
  g,4 a,4 bes,8( g,8 ees,8 c,8) | % m.30
  b,8 r8 c8.[ <g c'>16] <g c'>4 <f bes>4 | % m.31
  ees4 f4 bes8( f8 d8 bes,8) \bar "||" | % m.32

  % Page 2 (p13), System 5 (m. 33-36)
  g8 r8 bes,8.[ <g bes>16] <g bes>2\sfp | % m.33
  r4 b,8.[ <g b>16] <g b>2\sfp | % m.34
  <c' ees' g'>8->\f[ ees8 <c' ees' g'>8-> ees8] <c' ees' aes'>8-^[ ees8 <c' ees' g'>8 ees8] | % m.35
  <c' ees' aes'>8-^[ ees8 <c' ees' g'>8 ees8] <c' ees' aes'>8-^[ ees8 <bes d' f'>8 ees8] | % m.36

  % Page 3 (p14), System 1 (m. 37-40)
  <c' ees' g'>8 r8 r8 f8 g8 r8 <aes c'>8 r8 | % m.37
  <g c'>8 r8 <aes c'>8 r8 <bes,, bes,>2 | % m.38
  r1 | % m.39
  r4 bes,2(\sfp bes,8) r8 | % m.40

  % Page 3 (p14), System 2 (m. 41-44)
  f,1-^ | % m.41
  ees,2-^ c,2-^ | % m.42
  <ees, bes, ees>8 r8 r4 r2 | % m.43
  r2 bes,4-.( bes,4-.) \bar "||" | % m.44

  % Page 3 (p14), System 3 (m. 45-48)
  bes,4-. bes,4-. bes,4-. bes,4-. | % m.45
  <ees, ees>1\sustainOn | % m.46
  <ees bes ees'>8\sustainOff r8 r4 <bes,, bes,>8-. r8 <ees, ees>8-. r8 | % m.47
  ees,8\sustainOn( bes,8 ees8 g8\sustainOff) bes,4-.( bes,4-.) | % m.48

  % Page 3 (p14), System 4 (m. 49-52)
  bes,4( ees4 bes,4 g,4) | % m.49
  ees,8\sustainOn( bes,8 ees8 g8\sustainOff) bes,4-.( bes,4-.) | % m.50
  bes,4( ees4 bes,4 g,4) | % m.51
  <bes,, bes,>1\sustainOn | % m.52

  % Page 3 (p14), System 5 (m. 53-56)
  <bes,, bes,>1\sustainOff | % m.53
  <ees,, ees,>8 r8 r4 <ees,, ees,>8-. r8 r4\fermata | % m.54
  \acciaccatura ees,8 ees,8\sustainOn( g,8 bes,8 ees8\sustainOff) bes,4.( g,8) | % m.55
  ees,8-. r8 bes,,8-. r8 ees,,8-. r8 r4 \bar "|." | % m.56
}

\score {
  \new PianoStaff <<
    \new Staff = "right" \rhMusic
    \new Staff = "left" \lhMusic
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" \rhMusic
      \new Staff = "left" \lhMusic
    >>
  }
  \midi {
    \tempo 4 = 130
  }
}
