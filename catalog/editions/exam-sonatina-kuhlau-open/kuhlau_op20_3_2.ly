\version "2.26.0"

\header {
  title = "Sonatina in F major, Op. 20 No. 3 — II. Larghetto"
  composer = "Friedrich Kuhlau (1786–1832)"
  tagline = ##f
}

upper = {
  \clef treble
  \key bes \major
  \time 6/8
  \tempo "Larghetto"

  % === Part A (mm. 1–16) ===
  <bes d'>4(\p_\markup { \italic "sostenuto." }\< <bes d'>8-. <bes d'>8-. <bes d'>8-. <bes d'>8-.)\! | % m.1
  <a f'>8-- r8 <bes f'>8(\cresc <c' a'>8) r8 <d' bes'>8-. | % m.2
  <ees' c''>8.(\sf\> <d' bes'>16 <c' a'>8-.)\! << { \appoggiatura a'8 g'8.(\dim f'16 ees'8)\! } \\ { \grace s8 d'4 r8 } >> | % m.3
  <c' ees' f'>4.(-> <d' bes'>4)\p r8 | % m.4
  d''4(\< d''8-. d''8-. d''8-. d''8-.)\! | % m.5
  <cis'' g''>8--(\cresc r8 <d'' f''>8 <d'' a''>8) r8 <d'' bes''>8-.\! | % m.6
  << { \grace s8 a''8.(\sf\> g''16 f''8)\! f''8..( g''32 e''16.\dim f''32)\! } \\ { \grace s8 d''4 d''8 d''4 cis''8 } >> | % m.7
  << { d''8-. f'8-.([ f'8-.]) f'8(\> e'8 ees'8)\! } \\ { s8 a8-.([ a8-.]) a4. } >> | % m.8
  <bes d'>4(\p\< <bes d'>8-. <bes d'>8-. <bes d'>8-. <bes d'>8-.)\! | % m.9
  <a f'>8-- r8 <bes f'>8(\cresc <c' a'>8) r8 <d' bes'>8-. | % m.10
  <ees' c''>8.(\sf\> <d' bes'>16 <c' a'>8-.)\! << { \appoggiatura a'8 g'8.(\dim f'16 ees'8)\! } \\ { \grace s8 d'4 r8 } >> | % m.11
  <c' ees' f'>4.(-> <d' bes'>4)\p r8 | % m.12
  d''4(\< d''8-. d''8-. d''8-. d''8-.)\! | % m.13
  <cis'' e''>8-- r8 <d'' f''>8(\cresc <d'' f''>8--) r8 <d'' f''>8-.\! | % m.14
  \afterGrace <c'' f''>8\(\< { g''32[( f'' e'' f'')] } a''16--\>[ f'' c'' a'] f'4->\dim << { \voiceOne g'16. f'32\)\! } \new Voice { \voiceTwo e'8 } >> \oneVoice | % m.15
  f'8-.\p <a f'>8-.( <a f'>8-. <a f'>4) r8 | % m.16

  % === Part B & A' (mm. 17–35) ===
  \repeat volta 2 {
    <a' c''>8-.\p\< <a' c''>8( <b' d''>8)\! <b' d''>4(\> <c'' ees''>8)\! \clef bass | % m.17
    r8 <g c' ees'>8-.\f_\markup { \italic "stacc." } <g b d'>8-. <g c' ees'>8-. <g c'>8-. r8 \clef treble | % m.18
    <g' bes'>8-.\p\< <g' bes'>8( <a' c''>8)\! <a' c''>4(\> <bes' d''>8)\! \clef bass | % m.19
    r8 <f bes d'>8-.\f <f a c'>8-. <f bes d'>8-. <f bes>8-. r8 \clef treble | % m.20
    f''8-.\p\< f''8( <e'' c'''>8)\! <e'' c'''>4(\> <f'' a''>8)\! | % m.21
    g''8-.\< g''8( <fis'' d'''>8)\! <fis'' d'''>4(\> <g'' bes''>8)\! | % m.22
    r8 <d' g' bes'>8(\p <d' fis' a'>8) <d' g' d''>8(\cresc <d' a' c''>8 <d' g' bes'>8)\! | % m.23
    << { bes'16.(\sf\> a'32 g'8 fis'8)\! g'4( f'8) } \\ { ees'8( d'8 d'16. c'32) bes4( b8) } >> | % m.24
    <c' ees'>8-.\p <c' ees'>8-. <c' ees'>8-.\cresc <c' ees'>8-. <bes! d'>8-. <bes' bes''>8-.\f | % m.25
    <f' bes' c''>8 \grace { s32*4 f'32[( a' c'')] } f''8(\sf f''32\< e''32 f''32 e''32 f''32 fis''32 g''32 f''32\! ees''32\> d''32 c''32 bes'32\! a'32-.\dim g'32-. f'32-. ees'32-.)\! | % m.26

    % --- Part A' ---
    d'4(\p\< d'8-. d'8-. d'8-. d'8-.)\! | % m.27
    <a f'>8-- r16 <a f'>16-.(\cresc <a f'>16-. <a f'>16-.) <d' bes'>8-- r16 <d' bes'>16-.( <d' bes'>16-. <d' bes'>16-.) | % m.28
    <ees' c''>8.(\sf\> <d' bes'>16 <c' a'>8-.)\! << { \appoggiatura a'8 g'8.(\dim f'16 ees'8)\! } \\ { \grace s8 d'4 r8 } >> | % m.29
    <c' ees' f'>4.(-> <d' bes'>8)\p \tuplet 3/2 { r16 f'16(\< g'16 } \tuplet 3/2 { a'16 bes'16 c''16)\! } | % m.30
    d''4(\p\< d''8-. d''8-. d''8-. d''8-.)\! | % m.31
    <bes' ees''>8-- r16 <bes' ees''>16-.(\cresc <bes' ees''>16-. <bes' ees''>16-.) <bes' e''>8-- r16 <bes' e''>16-.( <bes' e''>16-. <bes' e''>16-.)\! | % m.32
    << { <bes' f''>8.(\sf ees''!16 <bes' d''>8) c''8..( d''32 a'16. c''32) } \\ { s4. a'4 f'8 } >> | % m.33
  }
  \alternative {
    {
      bes'8-.\p bes16-.(\< c'16-. d'16-. ees'16-. f'16-. g'16-. gis'16-. a'16-. bes'16-. b'16-.)\! | % m.34
    }
    {
      bes'4\p r8 r8 \clef bass bes,8-. bes,8-- | % m.35
    }
  }

  % === Coda (mm. 36–46) ===
  <f aes>8.(-> <ees g>16 <d fis>8) <ees g>8.(-> <d f!>16 <cis e>8) | % m.36
  <d f>16(\< f16-. g16-. a16-. bes16-. c'16-. \clef treble d'16-. ees'16-. f'16-. g'16-. a'16-. bes'16-.)\! | % m.37
  b'32( c''32 d''32 c''32 ees''8->) ees''32(\> d''32 c''32 bes'32\! a'32\dim g'32 f'32 ees'32 d'32 c'32 b32 c'32 d'32 c'32 ees'32 a32)\! | % m.38
  bes!8-.(\p bes8-. bes8-. bes8-. bes8-. bes8-.) | % m.39
  << { <f' aes'>8.(\fp <ees' g'>16 <d' fis'>8) <ees' g'>8.(\fp <d' f'!>16 <cis' e'>8) } \\ { bes4. bes4. } >> | % m.40
  <bes d' f'>16(\< f'16-. g'16-. a'16-. bes'16-. c''16-. d''16-. ees''16-. f''16-. g''16-. a''16-. bes''16-.)\! | % m.41
  b''32( c'''32 d'''32 c'''32 ees'''8->) ees'''32(\> d'''32 c'''32 bes''32\! a''32\dim g''32 f''32 ees''32 d''32 c''32 b'32 c''32 d''32 c''32 ees''32 a'32)\! | % m.42
  bes'8(\p f'8-. f'8-.) f'16.( e'32 ees'16.) bes''32( d'''16. a''32) | % m.43
  bes''8( d'8-. d'8-.) d'16.( cis'32 c'16.) bes'32(\dim f''16. a'32)\! | % m.44
  bes'8\pp \clef bass <f d'>8-. <f d'>8-. bes8 <f d'>8-. <f d'>8-. | % m.45
  <f d'>2.\fermata | % m.46
  \bar "|."
}

lower = {
  \clef bass
  \key bes \major
  \time 6/8

  % === Part A (mm. 1–16) ===
  <bes, f>4( <bes, f>8-. <bes, f>8-. <bes, f>8-. <bes, f>8-.) | % m.1
  <ees f>8-- r8 <d f>8( <c f>8) r8 <bes, f>8-. | % m.2
  <ees, ees>4. << { \grace s8 c'8.( bes16 a8) } \\ { \grace s8 f4 f8 } >> | % m.3
  <f a>4.( <bes, bes>4) r8 | % m.4
  <bes f'>4( <bes f'>8-. <bes f'>8-. <bes f'>8-. <bes f'>8-.) | % m.5
  <a e'>8--( r8 <a d'>8 <f d'>8) r8 <g d'>8-. | % m.6
  \appoggiatura f8 f'8.( e'16 d'8-.) \clef treble <a f'>4( <a e'>8) | % m.7
  <d' f'>8-. \clef bass d8-.(\< d8-.)\! d8( cis8 c8) | % m.8
  <bes, f>4( <bes, f>8-. <bes, f>8-. <bes, f>8-. <bes, f>8-.) | % m.9
  <ees f>8-- r8 <d f>8( <c f>8) r8 <bes, f>8-. | % m.10
  <ees, ees>4. << { \grace s8 c'8.( bes16 a8) } \\ { \grace s8 f4 f8 } >> | % m.11
  <f a>4.( <bes, bes>4) r8 \clef treble | % m.12
  <bes f'>4( <bes f'>8-. <bes f'>8-. <bes f'>8-. <bes f'>8-.) | % m.13
  <bes g'>8-- r8 <bes g'>8( <b aes'>8--) r8 <b aes'>8-. | % m.14
  <c' a'!>4 r8 r8 \clef bass <c a>8( <c bes>8) | % m.15
  <f a>8-. <f, c f>8-.( <f, c f>8-. <f, c f>4) r8 | % m.16

  % === Part B & A' (mm. 17–35) ===
  \repeat volta 2 {
    \clef treble
    f'8-. <ees' f'>8( <d' f'>8) <d' f'>4( <c' g'>8) \clef bass | % m.17
    c,16.-. ees,32-. g,8-. <g,, g,>8-. c,8-. <c ees>8-. r8 \clef treble | % m.18
    ees'8-. <d' ees'>8( <c' ees'>8) <c' ees'>4( <bes f'>8) \clef bass | % m.19
    bes,,16.-. d,32-. f,8-. <f,, f,>8-. bes,,8-. <bes, d>8-. r8 \clef treble | % m.20
    <bes' d''>8-. <a' c''>8( <g' bes'>8) <g' bes'>4( <f' c''>8) | % m.21
    <c'' ees''>8-. <bes' d''>8( <a' c''>8) <a' c''>4( <g' d''>8) \clef bass | % m.22
    g,16.( bes,32 d8 c8) bes,8( fis,8 g,8) | % m.23
    << { c'8( bes8 bes16. a32) g4. } \\ { c8( d8 d8) ees4( d8) } >> | % m.24
    <c g>8-. <c g>8-. <bes, ges>8-. <a, f>8-. <bes, f>8-. <d f bes d'>8-. | % m.25
    <f bes c'>8\sustainOn \grace { f32[( a c' ees')] s32*3 } r8\sustainOff r8 r4 r8 | % m.26

    % --- Part A' ---
    <bes, f>4( <bes, f>8-. <bes, f>8-. <bes, f>8-. <bes, f>8-.) | % m.27
    <ees f>8-- r16 <ees f>16-.( <ees f>16-. <ees f>16-.) <bes, f>8-- r16 <bes, f>16-.( <bes, f>16-. <bes, f>16-.) | % m.28
    <ees, ees>4. << { \grace s8 c'8.( bes16 a8) } \\ { \grace s8 f4 f8 } >> | % m.29
    <f a>4.( <bes, bes>8) r8 r8 | % m.30
    <bes f'>4( <bes f'>8-. <bes f'>8-. <bes f'>8-. <bes f'>8-.) | % m.31
    <ges bes>8-- r16 <ges bes>16-.( <ges bes>16-. <ges bes>16-.) <ges des'>8-- r16 <ges des'>16-.( <ges des'>16-. <ges des'>16-.) | % m.32
    << { d'8.( c'16 bes8) f'4( ees'!8) } \\ { f4 f8 f4 f8 } >> | % m.33
  }
  \alternative {
    {
      <bes d'>8-. r8 r8 r4 r8 | % m.34
    }
    {
      <bes d'>8 bes,,8( bes,,8 bes,,8 bes,,8 bes,,8) | % m.35
    }
  }

  % === Coda (mm. 36–46) ===
  <bes,, bes,>4. <bes,, bes,>4. | % m.36
  <bes,, bes,>8 <bes, d>8-.( <bes, d f>8-. <bes, d f>8-. <bes, d f>8-. <bes, d f>8-.) | % m.37
  <bes, ees ges>4.( <bes, ees f>4.) | % m.38
  <bes, d f>8-.( <bes, d f>8-. <bes, d f>8-. <bes, d f>8-. <bes, d f>8-. <bes, d f>8-.) | % m.39
  <bes,, bes,>4. <bes,, bes,>4. | % m.40
  <bes,, bes,>8 <bes d'>8-.( <bes d' f'>8-. <bes d' f'>8-. <bes d' f'>8-. <bes d' f'>8-.) \clef treble | % m.41
  <bes ees' ges'>4.( <bes ees' f'>4.) | % m.42
  <bes d' f'>8( d'8-. d'8-.) d'16.( cis'32 c'8) \clef bass <f c' ees'>8( | % m.43
  <bes d'>8)( f8-. f8-.) f16.( e32 ees8) <f, c ees>8( | % m.44
  <bes, d>8) r8 r8 <bes,, bes, d>4. | % m.45
  <bes,, bes, d>2._\fermata | % m.46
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
    \tempo 8 = 84
  }
}
