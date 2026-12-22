\version "2.26.0"

\header {
  title = "No. 10 (Vivo)"
  subtitle = "Papillons, Op. 2"
  composer = "Robert Schumann (1810-1856)"
  source = "Augener's Edition, London (1900), rev. O. Thümer, Pl. 6220"
  license = "Public Domain"
  tagline = ##f
}

\paper {
  #(set-paper-size "a4")
  ragged-last-bottom = ##f
}

rightVivo = {
  \clef treble
  \key c \major
  \time 3/8
  \tempo "Vivo" 4. = 108

  % mm. 1-8
  R4. |
  R4. |
  <g c' e' g'>8. <g c' e' g'>16 <g c' e' g'>8 |
  <g c' e' g'>4 <g d' f' g'>8 |
  <g c' e' g'>8. <g c' e' g'>16 <g c' e' g'>8 |
  <g c' e' g'>8 <g d' f' g'> <g c' e' g'> |
  <g d' f' g'>8 <g c' e' g'> <g d' f' g'> |
  <g d' f' g'>8 <c' e'> c' |
  % mm. 9-16
  <<
    { c'8-> d'-. e'-. }
    \\
    { r8 b b }
  >> |
  <<
    { f'8-. g'-. a'-. }
    \\
    { c'8 c' c' }
  >> |
  <<
    { a8-. b-. cis'-. }
    \\
    { r8 a a }
  >> |
  <<
    { d'8-. e'-. f'-. }
    \\
    { a8 a a }
  >> |
  <<
    { a8-. b-. c'-. }
    \\
    { r8 g g }
  >> |
  <<
    { c'8-. d'-. e'-. }
    \\
    { g8 g g }
  >> |
  <<
    { fis'4->( a'8 }
    \\
    { <a dis'>4. }
  >> |
  <<
    { e'4) r8 }
    \\
    { g4 s8 }
  >> |
}

leftVivo = {
  \clef bass
  \key c \major
  \time 3/8

  % mm. 1-8
  <c, c>8.\pp <c, c>16 <c, c>8 |
  <c, c>4-> <g,, g,>8 |
  <c, c>8. <c, c>16 <c, c>8 |
  <c, c>4 <b,, b,>8 |
  <c, c>8. <c, c>16 <c, c>8 |
  <c, c>8 <b,, b,> <c, c> |
  <b,, b,>8 <c, c> <b,, b,> |
  <b,, b,>8 <c, c> r8 |
  % mm. 9-16
  r8 b-. bes-. |
  a8-. g-. f-. |
  r8 gis-. g-. |
  f8-. e-. d-. |
  r8 gis-.\< g-. |
  f8-._\markup { \italic "cresc." } e-. c-.\! |
  b,4.( |
  e4) r8 |
}

rightLentoA = {
  \key g \major
  \time 3/4
  \tempo "Più lento" 4 = 138

  \repeat volta 2 {
    % mm. 17-24
    <g'' b'' d''' g'''>4\ff <d'' g'' b'' d'''> <b' d'' g'' b''> |
    <g' b' d'' g''>4 <d' g' d''>8 <d' g' d''> <d' g' d''> r8 |
    <e' g' e''>4 <e' g' e''> <c' g' c''> |
    <b g' b'>4 <c' a' c''>8 <cis' a' cis''> <d' a' d''> r8 |
    <g'' b'' d''' g'''>4 <d'' g'' b'' d'''> <b' d'' g'' b''> |
    <g' b' d'' g''>4 <d' g' d''>8 <d' g' d''> <d' g' d''> r8 |
    <e' g' e''>4 <e' g' e''> <e' g' c'' d''>-> |
    <d' g' b' d''>2-> r4 |
  }
}

leftLentoA = {
  \key g \major
  \time 3/4

  \repeat volta 2 {
    % mm. 17-24
    <g,, g,>4 <b,, b,> <d, d> |
    <g, g>4 <b, b>8 <b, b> <b, b> r8 |
    <c c'>4 <b, b> <a, a> |
    <g, g>4 <fis, fis>8 <d, d> <d, d> r8 |
    <g,, g,>4 <b,, b,> <d, d> |
    <g, g>4 <b, b>8 <b, b> <b, b> r8 |
    <c c'>4 <b, b> <a, a> |
    <g, g>2-> r4 |
  }
}

rightLentoB = {
  \key c \major
  \time 3/4

  \repeat volta 2 {
    % mm. 25-32
    << { g'2.(\p } \\ { r4 <c' e'> <c' e'> } >> |
    << { g'2. } \\ { r4 <c' dis'> <c' dis'> } >> |
    << { g'2. } \\ { r4 <c' e'> <c' e'> } >> |
    << { gis'2. } \\ { r4 <c' dis'> <c' dis'> } >> |
    << { a'2. } \\ { r4 <c' e'> <c' e'> } >> |
    << { c''2. } \\ { r4 <e' g'> <e' g'> } >> |
    << { e''2.~ } \\ { r4 <g' a'> <g' a'> } >> |
    << { e''2. } \\ { r4 <g' a'> <g' a'> } >> |
    % mm. 33-36
    << { g''2. } \\ { r4 <a' c''> <a' c''> } >> |
    << { e''2. } \\ { r4 <a' c''> <a' c''> } >> |
    << { d''2. } \\ { r4 <g' bes'> <g' bes'> } >> |
    << { d''2-> a'4 } \\ { r4 <g' a'> <g' a'> } >> |
  }
  \alternative {
    {
      % mm. 37-40 (1.)
      << { b'2. } \\ { r4 <e' g'> <e' g'> } >> |
      << { a'2 g'4 } \\ { r4 <c' f'> <c' f' a'> } >> |
      << { g'2. } \\ { r4 <c' g'> <c' g'> } >> |
      << { aes'2 g'4) } \\ { r4 <c' g'> <c' g'> } >> |
    }
    {
      % mm. 41-44 (2.)
      << { b'2.( } \\ { r4 <e' g'> <e' g'> } >> |
      << { b'!2 a'4 } \\ { r4 f' <e' g'> } >> |
      << { b'2. } \\ { r4 <e' g'> <e' g'> } >> |
      << { a'2 g'4) } \\ { r4 e'2 } >> |
    }
  }
  % mm. 45-48 (mf)
  gis'4.->(\mf a'8 e'' c'' |
  gis'4.-> a'8 a''! e'' |
  dis''4.-> e''8 b'' d''' |
  g'''2.) |
  % mm. 49-52 (pp)
  g'4.->(\pp ges'8 des'' bes' |
  gis'4.-> a'!8 ges'' e'' |
  dis''4.->\< e''8 b'' des'''\! |
  g'''2.) |
  % mm. 53-56 (p)
  <<
    { g''2.(\p | fis''2. | g''2. | dis''2.) }
    \\
    { r4 <c'' e''!> <c'' e''> | r4 <c'' dis''> <c'' dis''> | r4 <c'' e''> <c'' e''> | r4 <a' c''> <a' c''> }
  >> |
  % mm. 57-60
  <<
    { e''2.( | d''2. | c''2.~ | c''2.) }
    \\
    { r4 <a' c''> <a' c''> | r4 <gis' b'> <gis' b'> | r4 <gis' b'> <gis' b'> | r4 <gis' b'> <gis' b'> }
  >> |
  % mm. 61-64 (mf)
  <<
    { c''2.(\mf | b'2 e''4 | <c' c''>2.->\arpeggio | <e' e''>2->\arpeggio <g g'>4->\arpeggio) }
    \\
    { r4 <e' g'> <e' g'> | r4 <dis' e'> <dis' e'> | r4 <e' g'> <e' g'> | r4 <gis' b'> s4 }
  >> |
  % mm. 65-68 (dimin.)
  <<
    { <c' c''>2.->(\arpeggio | <c' c''>2.->\arpeggio | <b b'>2.->\arpeggio | <b b'>2.->\arpeggio) }
    \\
    { r4 <e' g'> <e' g'> | r4 <e' gis'> <e' gis'> | r4 <dis' fis'> <dis' fis'> | r4 <e' g'> <e' g'> }
  >> |
  % mm. 69-73 (ff)
  R2. |
  <f' g' d'' g''>4-. <f' g' cis'' g''>8-. <f' g' cis'' g''>-. <f' g' d'' g''>4-. |
  R2. |
  <b' f'' g'' b''>4-. <b' e'' g'' b''>8-. <b' e'' g'' b''>-. <b' f'' g'' b''>4-. |
  R2.\fermata |
  % mm. 74-82 (ritenuto, p)
  <<
    {
      g''2.(\p^\markup { \italic "ritenuto" } |
      a''2. |
      d''2. |
      f''2. |
      b'2. |
      a'2 g'4 |
      c''2.~ |
      <g' c''>2.~ |
      <e' g' c''>2.\fermata)
    }
    \\
    {
      r4 <c'' e''> <c'' e''> |
      r4 <c'' d''> <c'' d''> |
      r4 <g' c''> <g' c''> |
      r4 <g' b'> <g' b'> |
      r4 <e' g'> <e' g'> |
      r4 f' <e' g'> |
      r4 <e' g'> <e' g'> |
      r4 e' <e' g'> |
      s2.
    }
  >> |
}

leftLentoB = {
  \key c \major
  \time 3/4

  \repeat volta 2 {
    % mm. 25-32
    c,8( g, c e g4->) |
    fis8( dis c a, fis,4->) |
    c,8( g, c e g4->) |
    a8( fis dis b, a,4->) |
    c,8( g, c e g4->) |
    a8( g e c g,4->) |
    a,,8( e, a, cis e4->) |
    a8( e cis a, e,4->) |
    % mm. 33-36
    d,8( a, d f a4->) |
    c'8( a f d a,4->) |
    g,8( d g b d'4->) |
    f'8( d' b g c4->) |
  }
  \alternative {
    {
      % mm. 37-40 (1.)
      c,8( g, c e g4->) |
      a8(^\markup { \italic "dimin." } f d b, g,4->) |
      c,8( g, c e g4->) |
      aes8( f d b, g,4->) |
    }
    {
      % mm. 41-44 (2.)
      c,8( g, c e g4->) |
      b!8(^\markup { \italic "dimin." } a f d g,4->) |
      c,8( g, c e g4->) |
      a8( g c'4) r4 |
    }
  }
  % mm. 45-48
  e8\sustainOn a e' r8 r4\sustainOff |
  e8\sustainOn a a' r8 r4\sustainOff |
  d8\sustainOn a a' r8 r4\sustainOff |
  c8\sustainOn g a' r8 r4\sustainOff |
  % mm. 49-52
  e8\sustainOn aes des' f' r4\sustainOff |
  e8\sustainOn b d'! bes' r4\sustainOff |
  ees8\sustainOn g c' g' r4\sustainOff |
  d8\sustainOn g b! f' r4\sustainOff |
  % mm. 53-60
  c8( g c' e' g'4) |
  a'8( fis' dis' c' a4) |
  c8( g c' e' g'4) |
  fis'8( dis' c' a fis4) |
  c8( g c' e' g'4) |
  gis'8( e' c' gis e4) |
  a,8\sustainOn( dis fis b dis'4) |
  dis'8( cis' b gis e4)\sustainOff |
  % mm. 61-68
  c,8( g, c e g4) |
  c'8( a fis d g,4) |
  c,8( g, c e g4) |
  g8( fis d b, g,4) |
  c,8( g, d fis g4) |
  c,8( a, c e gis4)_\markup { \italic "dimin." } |
  c,8( b, c dis fis4) |
  c,8( a, c dis e4) |
  % mm. 69-73 (ff)
  <g, g>8-.\ff <g, g>-. <g, g>4-. <d,! d!>4-. |
  <b, b>4-. <ais, ais>8-. <ais, ais>-. <b, b>4-. |
  <c c'>8-. <c c'>-. <c c'>4-. <f, f>4-. |
  <d d'>4-. <cis cis'>8-. <cis cis'>-. <d d'>4-. |
  R2.\fermata |
  % mm. 74-82 (ritenuto)
  c8( g c' e' g'4) |
  a'8( fis' d' c' a4) |
  g,8( d g b d'4) |
  f'8->( d' b g d4) |
  c,8\sustainOn( g, c e g4) |
  a8->( g f d g,4) |
  c,8( g, c e g4) |
  a8->( g f d g,4~) |
  <c, g,>2.\fermata\sustainOff |
}

\score {
  \new PianoStaff <<
    \new Staff = "right" { \rightVivo \rightLentoA \rightLentoB }
    \new Staff = "left" { \leftVivo \leftLentoA \leftLentoB }
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" { \rightVivo \rightLentoA \rightLentoB }
      \new Staff = "left" { \leftVivo \leftLentoA \leftLentoB }
    >>
  }
  \midi {
    \tempo 4. = 108
  }
}
