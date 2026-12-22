\version "2.26.0"

\header {
  title = "Eintritt"
  subtitle = "Waldszenen, Op. 82, No. 1"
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
  \key bes \major
  \time 4/4
  \tempo "Nicht zu schnell" 4 = 132

  \repeat volta 2 {
    % m. 1
    r8 <f' bes' d''>8-. <f' bes' d''>8( <a' c''>8) r8 <f' bes' d''>8-. <f' bes' d''>8( <g' ees''>8) |
    % m. 2
    r8 <ees' a' c''>8-. <ees' a' c''>8( <d' d''>8) r8 <d' g' bes'>8-. <d' g' bes'>8( <bes' d''>8) |
    % m. 3
    <<
      { g'4.(\mf bes'8) bes'8( a'8 g'8 a'8) }
      \\
      { r8 <bes ees'>8 <bes ees'>8 r8 r8 <c' ees'>8 <c' ees'>8 r8 }
    >> |
    % m. 4
    <<
      { a'2 d''4.\espressivo c''8 }
      \\
      { r8 <d' f'>8-. <d' f'>8( bes'8) r8 <d' f'>8 <d' f'>8 c'8 }
    >> |
    % m. 5
    <<
      { a'4.( g'8) g'4-.\< f'4-.\! }
      \\
      { r8 <bes d'>8 <bes d'>8 a8 r8 <g c'>8 r8 <g b!>8 }
    >> |
    % m. 6
    <<
      { e'!4-. g'4-. d''2\f\> }
      \\
      { r8 <g c'>8 r8 <c' e'!>8 r8 <c' f'>8 <c' f'>8 bes'8 }
    >> |
    % m. 7
    <<
      { d''4.\!( f''8) f''8( e''!8 d''8 e''8) }
      \\
      { r8 <f' f''>8-. <f' f''>8( bes'8) r8 <g' bes'>8 <g' bes'>8 r8 }
    >> |
  }
  \alternative {
    {
      % m. 8 (Das 1ste mal.)
      <<
        { f''2 s2 }
        \\
        { r8 <a' c''>8-. <a' c''>8( f''8) r8\pp <f' bes' d''>8-. <f' bes' d''>8( <a' c''>8) }
      >> |
    }
    {
      % m. 9 (Das 2te mal.)
      <<
        { f''4 r4 ees''!4.\espressivo c''8 }
        \\
        { r8 ees''!8( ges'8) r8 r8 d''8( g'8) r8 }
      >> |
    }
  }

  % m. 10
  <<
    { d''2 ees''4.\espressivo c''8 }
    \\
    { r8 d''8( g'8) r8 r8 d''8( g'8) r8 }
  >> |
  % m. 11
  <<
    { ees''2 c''4.( bes'8) }
    \\
    { r8 d''8( g'8) r8 r8 bes'8( ees'8) r8 }
  >> |
  % m. 12
  <<
    { bes'2\cresc c''4.( bes'8) }
    \\
    { r8 bes'8( ees'8) r8 r8 bes'8( f'8) r8 }
  >> |
  % m. 13
  <<
    { bes'2\!\pp s2 }
    \\
    { r8 bes'8( g'8) r8 r8 <f' bes' d''>8-. <f' bes' d''>8( <aes' bes'>8) }
  >> |
  % m. 14
  r8 <f' a'!>8-. <f' a'>8( d'8) r8 <d' f' bes'>8-. <d' f' bes'>8( <f' g'>8) |
  % m. 15
  r8 <d' f'>8-. <d' f'>8( g8) r8 <d' g'>8-. <d' g'>8( bes'8) |
  % m. 16
  r8 <g d'>8-. <g d'>8( c''8) r8 <g g'>8-. <g g'>8( c''8) |
  % m. 17
  r8 <a g'>8-. <a g'>8( bes'8) r8\pp <f' bes' d''>8-. <f' bes' d''>8( <f' a' c''>8) |
  % m. 18
  r8 <f' bes' d''>8-. <f' bes' d''>8( <g' bes'>8) r8 <f' bes' d''>8-. r8 <f' bes' d''>8-. |
  % m. 19
  r8 <ees' f' a' bes'>8-. r8 <d' g' bes'>8-. r8 <d' g' bes'>8-. <d' g' bes'>8( <bes' d''>8) |
  % m. 20
  <<
    { g'4.(\mf bes'8) bes'8( a'8 g'8 a'8) }
    \\
    { r8 <bes ees'>8 <bes ees'>8 r8 r8 <c' ees' g'>8 <c' ees' f'>8 r8 }
  >> |
  % m. 21
  <<
    { a'2 ees''4.\espressivo d''8 }
    \\
    { r8 <d' f'>8-. <d' f'>8( bes'8) r8 <aes' bes'>8 <g' bes'>8 f'8 }
  >> |
  % m. 22
  <<
    { c''4.( bes'8) bes'4-. a'4-. }
    \\
    { r8 <f' a'>8 <f' a'>8 e'8 r8 <d' f'>8 <d' f'>8 c'8 }
  >> |
  % m. 23
  <<
    { g'4-. a'4-. f''2\f\> }
    \\
    { r8 <b! d'>8 r8 <c' f' a'>8 r8 <f' a'>8 <f' a'>8 c''8 }
  >> |
  % m. 24
  <<
    { g'4.\!(\p bes'8) bes'8( a'8 g'8 a'8) }
    \\
    { r8 <g c'>8 <bes d'>8 r8 r8 <c' e'! g'>8 <c' e' g'>8 r8 }
  >> |
  % m. 25
  <<
    { a'2 c''4.( bes'8) }
    \\
    { r8 <bes d' f'>8-. <bes d' f'>8( d''8) r8 <d' f'>8 <d' f'>8 r8 }
  >> |
  % m. 26
  <<
    { d''2 c''4.( bes'8) }
    \\
    { r8 <f' a' c''>8 <f' a' c''>8 g'8 r8 <d' f'>8 <d' f'>8 r8 }
  >> |
  % m. 27
  <<
    { d''2 <g' bes' d'' f''>4. a''8-- }
    \\
    { r8 <f' a' c''>8 <f' a' c''>8 g'8 r8 bes'8( bes8) r8 }
  >> |
  % m. 28
  <<
    { <f' g' bes' d''>4. a''8-- <g' bes' d'' f''>4. a''8-- }
    \\
    { r8 g'8( d'8) r8 r8 bes'8( bes8) r8 }
  >> |
  % m. 29
  <f' a' c'' ees'' f''>4 r4 <f' c'' ees''>2~ |
  % m. 30
  <f' c'' ees''>1~ |
  % m. 31
  <f' c'' f''>4. <f' c'' f''>8 <e' bes' e''>4. <f' g' d''>8 |
  % m. 32
  <f' a'>4. f'8( f'8 fes'8 ees'8 f'!8) |
  % m. 33
  bes'8( a'8 bes'8 b'!8) <g' d''>8( <g' c''>8 <g' d''>8 <g' e''>8) |
  % m. 34
  <<
    { <f' f''>4 r8 e''!8(\fp\> f''8 e''8 ges''8 d''8)\! }
    \\
    { s2 g'2~ }
  >> |
  % m. 35
  <<
    { f''8( ees''8 g''8 g'8) <f' bes'>4-. <f' a'>4-. }
    \\
    { g'2 s2 }
  >> |
  % m. 36
  <<
    { <f' f''>4\espressivo r8 e''!8(\fp\> f''8 e''8 ges''8 d''8)\! }
    \\
    { s2 g'2~ }
  >> |
  % m. 37
  <<
    { f''8( ees''8 g''8 g'8) <f' bes'>4-. <f' a'>4-. }
    \\
    { g'2 s2 }
  >> |
  % m. 38
  <f' bes' d'' f''>2 r8\pp <f' bes' d''>8-. <f' bes' d''>8( <g' bes'>8) |
  % m. 39
  r8 <f' bes' d''>8-. <f' bes' d''>8( <f' a' c''>8) r8 <ees' a' c''>8-. <ees' a' c''>8( <d' bes'>8) |
  % m. 40
  r8 <d' g' bes'>8-. <d' g' bes'>8( <bes' d''>8) r8 <d' g' bes'>8-. <d' g' bes'>8( <g' bes'>8) |
  % m. 41
  r8 <d' f'>8-. <d' f'>8( bes'8) r8 <bes d' g'>8-. <bes d' g'>8( <d' f'>8) |
  % m. 42
  <<
    { <d' f'>8-. r8 s2. }
    \\
    { s8 bes8( d'8 c'8 f'8 d'8 bes'8 g'8) }
  >> |
  % m. 43
  <<
    { g'8( f''8) <d'' ees''>4. d''4. }
    \\
    { s4 ees''8( c''8~ c''8 g'8 f'8 d'8) }
  >> |
  % m. 44
  <f' bes' d'' f''>4 r4 <f' bes' d''>4\pp r4 |
  % m. 45
  r1 |
  \bar "|."
}

leftHand = {
  \clef bass
  \key bes \major
  \time 4/4

  \repeat volta 2 {
    % m. 1
    <<
      { s2 bes2 }
      \\
      { <bes d'>4.(\pp <f c'>8 <bes d'>4.) <ees ees'>8 }
    >> |
    % m. 2
    <f a c'>4.( <fis a>8) <g bes>2 |
    % m. 3
    ees4.( c8) f2 |
    % m. 4
    bes,2 bes4.\espressivo a8 |
    % m. 5
    g4.( f8) e!4-.\< d4-.\! |
    % m. 6
    c4-. bes,!4-. a,2\f\> |
    % m. 7
    bes,4.\!( g,8) c2 |
  }
  \alternative {
    {
      % m. 8 (Das 1ste mal.)
      f,2 <bes d'>4.( <f c'>8) |
    }
    {
      % m. 9 (Das 2te mal.)
      <<
        { s4 r8 fis'8~ fis'4. g'!8~ }
        \\
        { f,4 s4 c'2\espressivo }
      >> |
    }
  }

  % m. 10
  <<
    { g'4. fis'8~ fis'4. g'!8~ }
    \\
    { bes2 c'2\espressivo }
  >> |
  % m. 11
  <<
    { g'4. c'8~ c'4. c'8~ }
    \\
    { bes2 aes2 }
  >> |
  % m. 12
  <<
    { c'4. a!8~ a4. b!8~ }
    \\
    { g2 f2 }
  >> |
  % m. 13
  <<
    { b4. c'8 aes4. bes8 }
    \\
    { f2 s2 }
  >> |
  % m. 14
  c'4. r8 f4. ges8 |
  % m. 15
  g4. r8 c'4.\espressivo a8 |
  % m. 16
  <<
    { bes4.-> s8 a4.\espressivo g8 }
    \\
    { e!2 d2 }
  >> |
  % m. 17
  <<
    { c'2 s2 }
    \\
    { g2 <bes d'>4.( <f c'>8) }
  >> |
  % m. 18
  <bes d'>4.( <f c'>8) <bes d'>8-.( r8 <d f bes d'>8-. r8) |
  % m. 19
  <f bes c'>8-.( r8 <fis a>8-.) r8 <g bes>2-> |
  % m. 20
  ees4.( c8) f4.( fis8) |
  % m. 21
  <<
    { s2 <f bes>4.( <ees g>8) }
    \\
    { g2 s2 }
  >> |
  % m. 22
  <<
    { g4 r4 g4.\espressivo f8 }
    \\
    { ees4.( d8) d4.( des8) }
  >> |
  % m. 23
  c4-. g,4-. f,2\f\> |
  % m. 24
  f,4.\!( d,8) f,4 e,4 |
  % m. 25
  f,4.( e,8) c,2 |
  % m. 26
  f,2 c,2 |
  % m. 27
  f,2\sustainOn r2 |
  % m. 28
  s1\sustainOff |
  % m. 29
  r8\p g,8( ges,8 f,8 g,!8 a,8 g,8 a,8) |
  % m. 30
  g,8( f,8 g,8 fis,8 bes,8 a,8 bes,8 b,!8) |
  % m. 31
  c8( b,8 c8 cis8 <d f>8 g8 bes8 <a c'>8) |
  % m. 32
  <f f'>4 r4 <des' ees'>4. a8 |
  % m. 33
  <f a c'>2 <e! g bes d'>2 |
  % m. 34
  <d f a>4 r4 <c e! g bes>2~ |
  % m. 35
  <c e g bes>2 <a c'>4-.( <a c'>4-.) |
  % m. 36
  <d f a>4 r4 <c e! g bes>2~ |
  % m. 37
  <c e g bes>2 <a c'>4-.( <a c'>4-.) |
  % m. 38
  <c f a c'>2 <bes d'>4.( <f c'>8) |
  % m. 39
  <bes d'>4.( <f c'>8) <ees g c'>4.( <fis a>8) |
  % m. 40
  <g bes>2 d4.( e8) |
  % m. 41
  d'2 g4.( a8) |
  % m. 42
  <<
    { r8 <bes c'>2. }
    \\
    { f,1~\sustainOn }
  >>
  % m. 43
  <<
    { s1 }
    \\
    { <f, f>1\sustainOff }
  >> |
  % m. 44
  bes,4\sustainOn r4 <f bes d'>4 r4 |
  % m. 45
  <bes,, f, bes, d f>4 r4 r2\sustainOff |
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
    \tempo 4 = 132
  }
}
