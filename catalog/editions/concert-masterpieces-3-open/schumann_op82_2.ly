\version "2.26.0"

\header {
  title = "Jäger auf der Lauer"
  subtitle = "Waldszenen, Op. 82, No. 2"
  composer = "Robert Schumann (1810-1856)"
  source = "Bartholf Senff, Leipzig (1850), Pl. 12"
  license = "Public Domain"
  tagline = ##f
}

\paper {
  #(set-paper-size "a4")
  ragged-last-bottom = ##f
}

rightHand = {
  \clef treble
  \key d \minor
  \time 4/4
  \tempo "Höchst lebhaft" 2 = 78

  % Part A (mm. 1-8)
  \repeat volta 2 {
    % m. 1
    d'2(\p\< <d' f' a' d''>8-.\!) r8 r4 |
    % m. 2
    \tuplet 3/2 { r8 g'8( cis'8 } \tuplet 3/2 { d'8 e'8 f'8 } \tuplet 3/2 { e'8 c'!8 a8 } \tuplet 3/2 { b!8 a8 gis8) } |
    % m. 3
    a2(\< <a d' f' a'>8-.\!) r8 r4 |
    % m. 4
    \tuplet 3/2 { r8 c'8( fis8 } \tuplet 3/2 { g8 a8 bes8 } \tuplet 3/2 { a8 f!8 gis8 } \tuplet 3/2 { a8 r8 r8) } |
    % m. 5
    d'2(\< <d' f' a' d''>8-.\!) r8 r4 |
    % m. 6
    \tuplet 3/2 { r8 g'8( cis'8 } \tuplet 3/2 { d'8 e'8 f'8 } \tuplet 3/2 { e'8 c'!8 a8 } \tuplet 3/2 { b!8 a8 gis8) } |
    % m. 7
    a2(\< <a d' f' a'>8-.\!) r8 r4 |
    % m. 8
    \tuplet 3/2 { r8 c'8( fis8 } \tuplet 3/2 { g8 a8 bes8 } \tuplet 3/2 { a8 f!8 gis8 } \tuplet 3/2 { a8 r8 r8) } |
  }

  % Part B (mm. 9-22)
  \repeat volta 2 {
    % m. 9
    <cis' e' a'>2(\cresc <d' f' d''>8-.) r8 r4 |
    % m. 10
    <cis' e' a'>4\< <fis' c''! e''>4\! << { f''2\f\> } \\ { <g' bes' d''>8( <g' bes' d''>8-. <g' bes' d''>8-. <g' bes' d''>8-.) } >> |
    % m. 11
    <<
      { g''2\! s2 }
      \\
      { \tuplet 3/2 { r8 r8 <g' bes' ees''>8 } \tuplet 3/2 { <g' bes' ees''>8 <g' bes' ees''>8 <g' bes' ees''>8 } \tuplet 3/2 { f'8(\f c''8 d''8 } \tuplet 3/2 { ees''8 d''8 c''8) } }
    >> |
    % m. 12
    <<
      { g''2 s2 }
      \\
      { \tuplet 3/2 { r8 r8 <g' bes' ees''>8 } \tuplet 3/2 { <g' bes' ees''>8 <g' bes' ees''>8 <g' bes' ees''>8 } \tuplet 3/2 { f'8(\f c''8 d''8 } \tuplet 3/2 { ees''8 d''8 c''8) } }
    >> |
    % m. 13
    r4 <g' ees'' g''>8.\< <g' ees'' g''>16 <g' ees'' g''>4 <g' ees'' g''>8. <g' ees'' g''>16\! |
    % m. 14
    <<
      { \tuplet 3/2 { f''8(\f a''8-. g''8-.) } f''4~ f''2 }
      \\
      { <g' c'' ees''>4 <aes' c'' ees''>8 <aes' c'' d''>8 <g' b' d'' f''>2 }
    >> |
    % m. 15
    <<
      { f''4 }
      \\
      { g'4 }
    >>
    \tuplet 3/2 { c''8( b'8 c''8 } \tuplet 3/2 { d''8\< c''8 d''8 } \tuplet 3/2 { e''8 d''8 e''8)\! } |
    % m. 16
    <<
      { \tuplet 3/2 { f''8(\f c''8 a'8 } \tuplet 3/2 { d''8 bes'8 ees''8) } c''2 }
      \\
      { s2 \tuplet 3/2 { bes'8( g'8 a'8 } \tuplet 3/2 { bes'8 g'8 f'8) } }
    >> |
    % m. 17
    \tuplet 3/2 { <cis' a'>4-^ <cis' a'>8 } \tuplet 3/2 { <cis' a'>8 <cis' a'>8 <cis' a'>8 } \tuplet 3/2 { <d' b'>8-^ a'8( b'!8 } \tuplet 3/2 { c''8 b'8 a'8) } |
    % m. 18
    <<
      { e''2-> f''2-> }
      \\
      { \tuplet 3/2 { r8 a'8( b'8 } \tuplet 3/2 { c''8 b'8 a'8) } \tuplet 3/2 { c''8( b'8 a'8 } \tuplet 3/2 { c''8 b'8 a'8) } }
    >> |
    % m. 19
    <<
      { e''8 <e' e''>8 <e' e''>8 <e' e''>8 <e' a' e''>8-> s4. }
      \\
      { s2 \tuplet 3/2 { e'8( a'8 b'8 } \tuplet 3/2 { c''8 b'8 a'8) } }
    >> |
    % m. 20
    \tuplet 3/2 { r8 g'8(\cresc cis'8 } \tuplet 3/2 { d'8 e'8 f'8 } \tuplet 3/2 { e'8 c'!8 a8 } \tuplet 3/2 { b!8 a8 gis8) } |
    % m. 21
    \tuplet 3/2 { a4\f <a g' a'>8 } \tuplet 3/2 { <a g' a'>8 <a g' a'>8 <a g' a'>8 } <g' a'>2 |
    % m. 22
    \tuplet 3/2 { r8 e'8( gis8 } \tuplet 3/2 { a8 b!8 c'8 } \tuplet 3/2 { b8 g!8 fis8 } \tuplet 3/2 { e8 r8 r8) } |
  }

  % Coda (mm. 23-39)
  % m. 23
  <a d'>2(\sf \tuplet 3/2 { <d' f'>8 e'8 f'8 } \tuplet 3/2 { g'8 f'8 e'8) } |
  % m. 24
  <a d' f'>2(\sf \tuplet 3/2 { <d' f'>8 e'8 f'8 } \tuplet 3/2 { g'8 f'8 e'8) } |
  % m. 25
  <d' f' a' d''>4-.\f <d' f' a' d''>4-. <d' gis' d''>2-> |
  % m. 26
  <d' f' a' d''>4-. <d' f' a' d''>4-. <d' gis' d''>2-> |
  % m. 27
  <a' d'' f'' a''>4\p \tuplet 3/2 { f''8 g''8 a''8 } \tuplet 3/2 { d''8( f''8 g''8 } \tuplet 3/2 { a''8 g''8 f''8) } |
  % m. 28
  \tuplet 3/2 { e''8( g''8 a''8 } \tuplet 3/2 { bes''8 a''8 g''8) } \tuplet 3/2 { e''8( g''8 a''8 } \tuplet 3/2 { bes''8 a''8 g''8) } |
  % m. 29
  <cis'' e'' a''>2\sf <a' d'' f''>4 <f' a' d''>4 |
  % m. 30
  <c' e' a'>8-. r8 <cis' e' a'>8-. r8 << { f''2-> } \\ { <f' d''>4 \tuplet 3/2 { c''8( c''8 c''8) } } >> |
  % m. 31
  <a' d'' f'' a''>4\p \tuplet 3/2 { f''8 g''8 a''8 } \tuplet 3/2 { d''8( f''8 g''8 } \tuplet 3/2 { a''8 g''8 f''8) } |
  % m. 32
  \tuplet 3/2 { e''8( g''8 a''8 } \tuplet 3/2 { bes''8 a''8 g''8) } \tuplet 3/2 { e''8( g''8 a''8 } \tuplet 3/2 { bes''8 a''8 g''8) } |
  % m. 33
  <cis'' e'' a''>2\sf <a' d'' f''>4 <f' a' d''>4 |
  % m. 34
  <c' e' a'>8-. r8 <cis' e' a'>8-. r8 << { f''2-> } \\ { <f' d''>4 \tuplet 3/2 { c''8( c''8 c''8) } } >> |
  % m. 35
  <gis' d'' gis''>2.^\markup { \italic ten. } r4 |
  % m. 36
  <gis' d'' gis''>2.^\markup { \italic ten. } r4 |
  % m. 37
  \tuplet 3/2 { d''8( f''8 a''8 } \tuplet 3/2 { bes''8 a''8 g''8 } \tuplet 3/2 { c'''8 bes''8 a''8 } \tuplet 3/2 { g''8 a''8 bes''8) } |
  % m. 38
  \tuplet 3/2 { b''!8(\sf g''8 e''!8 } \tuplet 3/2 { cis''8 bes'8 a'8) } r4 <d' a' d'' f''>8-.\f r8 |
  % m. 39
  <d' f' a' d'' f''>8-.\f r8 r4 r2 |
  \bar "|."
}

leftHand = {
  \clef bass
  \key d \minor
  \time 4/4

  % Part A (mm. 1-8)
  \repeat volta 2 {
    % m. 1
    d2(\p\< <d, d>8-.\!) r8 r4 |
    % m. 2
    \tuplet 3/2 { r8 bes8( cis8 } \tuplet 3/2 { d8 e8 f8 } \tuplet 3/2 { e8 c!8 a,8 } \tuplet 3/2 { b,!8 a,8 gis,8) } |
    % m. 3
    a,2(\< <a,, a,>8-.\!) r8 r4 |
    % m. 4
    \tuplet 3/2 { r8 ees8( fis,8 } \tuplet 3/2 { g,8 a,8 bes,8 } \tuplet 3/2 { a,8 f,!8 gis,8 } \tuplet 3/2 { a,8 r8 r8) } |
    % m. 5
    d2(\< <d, d>8-.\!) r8 r4 |
    % m. 6
    \tuplet 3/2 { r8 bes8( cis8 } \tuplet 3/2 { d8 e8 f8 } \tuplet 3/2 { e8 c!8 a,8 } \tuplet 3/2 { b,!8 a,8 gis,8) } |
    % m. 7
    a,2(\< <a,, a,>8-.\!) r8 r4 |
    % m. 8
    \tuplet 3/2 { r8 ees8( fis,8 } \tuplet 3/2 { g,8 a,8 bes,8 } \tuplet 3/2 { a,8 f,!8 gis,8 } \tuplet 3/2 { a,8 r8 r8) } |
  }

  % Part B (mm. 9-22)
  \repeat volta 2 {
    % m. 9
    <a,, a,>2(\cresc \tuplet 3/2 { <d, d>8-. gis8 a8 } \tuplet 3/2 { bes8 c'8 d'8) } |
    % m. 10
    \tuplet 3/2 { c'8( a8 fis8 } \tuplet 3/2 { d8 c8 fis,8) } g,2\sf |
    % m. 11
    <g, g>4 <ees bes ees'>4( <aes c'>4) r4 |
    % m. 12
    <g, g>4 <ees bes ees'>4( <aes c'>4) r4 |
    % m. 13
    \tuplet 3/2 { bes,,8(\< bes,,8 c,8 } \tuplet 3/2 { d,8 bes,,8 c,8 } \tuplet 3/2 { d,8 bes,,8 c,8 } \tuplet 3/2 { d,8 c,8 d,8)\! } |
    % m. 14
    ees,4 \tuplet 3/2 { ees,8-. ees,8-. c8 } \tuplet 3/2 { r8 g8( a8 } \tuplet 3/2 { bes8 a8 g8) } |
    % m. 15
    f,4 <ees, bes, ees>8. <ees, bes, ees>16 <ees, bes, ees>4 <ees, bes, ees>8. <ees, bes, ees>16 |
    % m. 16
    \tuplet 3/2 { <f, f>8(\f c'8-. d'8-.) } \tuplet 3/2 { ees'8( d'8-. c'8-.) } <f, a, c f>2 |
    % m. 17
    <a,, a,>2-> d,4 <f a d'>4 |
    % m. 18
    <a,, a,>2-> d,4 <fis c' d'>4 |
    % m. 19
    <g,, g,>2(\f <g, d g>8-.) r8 r4 |
    % m. 20
    <d g>2(\p <c e>4) \tuplet 3/2 { d8( c8 bes,8) } |
    % m. 21
    a,2(\f \tuplet 3/2 { a,8 c8 e8 } \tuplet 3/2 { f8 e8 d8) } |
    % m. 22
    \tuplet 3/2 { c8( e8 gis8 } \tuplet 3/2 { a8 b!8 c'8 } \tuplet 3/2 { b8 g!8 fis8 } \tuplet 3/2 { e8 c8 gis,8) } |
  }

  % Coda (mm. 23-39)
  % m. 23
  <d, d>2(\sf \tuplet 3/2 { <d f>8 e8 f8 } \tuplet 3/2 { g8 f8 e8) } |
  % m. 24
  <d, d>2(\sf \tuplet 3/2 { <d f>8 e8 f8 } \tuplet 3/2 { g8 f8 e8) } |
  % m. 25
  <d, d>4-.\f <d, d>4-. <d, d>4-> \tuplet 3/2 { d,8( d,8 d,8) } |
  % m. 26
  <d, d>4-. <d, d>4-. <d, d>4-> \tuplet 3/2 { d,8( d,8 d,8) } |
  % m. 27
  <d,, d,>4\sustainOn \clef treble \tuplet 3/2 { <d f a d'>8 <d f a d'>8 <d f a d'>8 } <d f a>4\sustainOff \clef bass d4 |
  % m. 28
  a,4\sustainOn \clef treble <cis g a cis'>4\sustainOff \clef bass d4 <a c' e'>4 |
  % m. 29
  <a,, a,>4 \tuplet 3/2 { r8 a,8( b,8 } \tuplet 3/2 { c8 b,8 a,8 } \tuplet 3/2 { c8 b,8 a,8) } |
  % m. 30
  a,8-. r8 <a,, a,>8-. r8 <d,, d,>2-> |
  % m. 31
  <d,, d,>4\sustainOn \clef treble \tuplet 3/2 { <d f a d'>8 <d f a d'>8 <d f a d'>8 } <d f a>4\sustainOff \clef bass d4 |
  % m. 32
  a,4\sustainOn \clef treble <cis g a cis'>4\sustainOff \clef bass d4 <a c' e'>4 |
  % m. 33
  <a,, a,>4 \tuplet 3/2 { r8 a,8( b,8 } \tuplet 3/2 { c8 b,8 a,8 } \tuplet 3/2 { c8 b,8 a,8) } |
  % m. 34
  a,8-. r8 <a,, a,>8-. r8 <d,, d,>2-> |
  % m. 35
  <d f bes d'>4\sustainOn \tuplet 3/2 { d,8(\p f,8 a,8 } \tuplet 3/2 { bes,8\sustainOff a,8 g,8) } r4 |
  % m. 36
  <d f bes d'>4\sustainOn \tuplet 3/2 { d,8(\p f,8 a,8 } \tuplet 3/2 { bes,8\sustainOff a,8 g,8) } r4 |
  % m. 37
  r1 |
  % m. 38
  r2\sustainOn a4-.\f\sustainOff r8 <d, d>8-. |
  % m. 39
  <d,, d,>8-.\f r8 r4 r2 |
  \bar "|."
}

\score {
  \new PianoStaff \with {
    instrumentName = "Piano"
  } <<
    \new Staff = "right" \rightHand
    \new Staff = "left" \leftHand
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" \rightHand
      \new Staff = "left" \leftHand
    >>
  }
  \midi {
    \tempo 2 = 78
  }
}
