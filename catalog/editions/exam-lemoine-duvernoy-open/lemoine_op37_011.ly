\version "2.26.0"

\header {
  title = "Études enfantines, Op. 37 — No. 11"
  composer = "Henry Lemoine (1786-1854)"
  tagline = ##f
}

rh = {
  \clef treble
  \time 3/4
  \tempo "Mouvement de Valse" 4 = 152

  \repeat segno 2 {
    \key c \major
    % System 1 (p. 10)
    fis''8(\p g'' e''' c''' g''8-.) r8 | % m.1
    dis''8( e'' c''' g'' e''8-.) r8 | % m.2
    b'8( c'' g'' e'' c''8-.) r8 | % m.3
    fis'8( g' e'' c'' g'8-.) r8 | % m.4
    fis'8( g' f''! d'' g'8-.) r8 | % m.5
    fis'8( g' d'' b' g'8-.) r8 | % m.6

    % System 2 (p. 10)
    fis'8( g' a' b' c'' d'' | % m.7
    e''8_\markup { \italic "cresc." } f''! fis'' g'' a'' g'') | % m.8
    fis''8(\f g'' e''' c''' g''8-.) r8 | % m.9
    dis''8( e'' c''' g'' e''8-.) r8 | % m.10
    b'8( c'' g'' e'' c''8-.) r8 | % m.11
    fis'8( g' e'' c'' g'8-.) r8 | % m.12
    ais'8( b' g'' d'' b'8-.) r8 | % m.13
    cis''8( d'' b'' g'' d''8-.) r8 | % m.14

    % System 3 (p. 10)
    gis''8( a'' e''' d''' c'''! b'' | % m.15
    a''8_\markup { \italic "dim." } g''! fis'' g'' a'' fis'') | % m.16
    a''8( g'' fis'' g'' fis'' g'' | % m.17
    a''8 g'' fis'' g'' fis'' g'') | % m.18
    fis''8(\p g'' e''' c''' g''8-.) r8 | % m.19
    dis''8( e'' c''' g'' e''8-.) r8 | % m.20
    b'8( c'' g'' e'' c''8-.) r8 | % m.21
    fis'8( g' e'' c'' g'8-.) r8 | % m.22

    % System 4 (p. 10)
    fis'8( g' f''! d'' g'8-.) r8 | % m.23
    fis'8( g' d'' b' g'8-.) r8 | % m.24
    fis'8( g' a' b' c'' d'' | % m.25
    e''8_\markup { \italic "cresc." } f''! fis'' g'' a'' g'') | % m.26
    fis''8(\f g'' e''' c''' g''8-.) r8 | % m.27
    dis''8( e'' c''' g'' e''8-.) r8 | % m.28
    b'8( c'' g'' e'' c''8-.) r8 | % m.29
    fis'8( g' e'' c'' g'8-.) r8 | % m.30

    % System 5 left (p. 10)
    gis'8( a' f'' e'' d'' c'' | % m.31
    ais'8 b' g'' f'' d'' b' | % m.32
    d''8\< c'' b' c'' e'' g''\! | % m.33
    c'''4->) r4 r4 | % m.34
    \volta 2 \fine
    \volta 1 {
      % System 5 right (p. 10) — Section B in G major
      \key g \major
      <b' d''>2.~\f | % m.35
    <b' d''>2. | % m.36
    <a' c'' d''>2.~ | % m.37
    <a' c'' d''>2. | % m.38

    % System 6 (p. 10)
    b'8( c'' d'' e'' fis'' g''-.) | % m.39
    gis'8( a' b' c'' d'' e''-.) | % m.40
    g'!8( a' b' c'' cis'' d'' | % m.41
    e''8 d'' cis'' d'' e'' d'') | % m.42
    <b' d''>2.~ | % m.43
    <b' d''>2. | % m.44
    <a' c'' d''>2.~ | % m.45

    % System 7 (p. 11)
    <a' c'' d''>2. | % m.46
    b'8( c'' d'' e'' fis'' g''-.) | % m.47
    gis'8( a' b' c'' d'' e''-.) | % m.48
    r8 cis'8( d' e' f'! fis' | % m.49
    g'8-.) r8 g'8(\p\< a' b' c'' | % m.50
    d''8 e'' f''! fis'' a'' g''\! | % m.51
      fis''!8_\markup { \italic "rall." }\> g'' a'' g'' fis'' g''\!) | % m.52
    }
  }
}

lh = {
  \clef bass
  \time 3/4

  \repeat segno 2 {
    \key c \major
    % System 1 (p. 10)
    c4 r4 <g c' e'>8-. r8 | % m.1
    <g c' e'>2-> <g c' e'>8-. r8 | % m.2
    c4 r4 <g c' e'>8-. r8 | % m.3
    <g c' e'>2-> <g c' e'>8-. r8 | % m.4
    g,4 r4 <g d' f'!>8-. r8 | % m.5
    <g d' f'!>2-> <g d' f'>8-. r8 | % m.6

    % System 2 (p. 10)
    c4 r4 <g c' e'>8-. r8 | % m.7
    <g c' e'>2-> <g c' e'>8-. r8 | % m.8
    c4 r4 <g c' e'>8-. r8 | % m.9
    <g c' e'>2-> <g c' e'>8-. r8 | % m.10
    c4 r4 <g c' e'>8-. r8 | % m.11
    <g c' e'>2-> <g c' e'>8-. r8 | % m.12
    << { r4 r4 <g b>8-. r8 } \\ { d2.~ } >> | % m.13
    << { <g b>2-> <g b>8-. r8 } \\ { d2. } >> | % m.14

    % System 3 (p. 10)
    << { r4 r4 <a c'>8-. r8 } \\ { d2.~ } >> | % m.15
    << { <a c'>2-> <a c'>8-. r8 } \\ { d2. } >> | % m.16
    <g b>2 r4 | % m.17
    R2. | % m.18
    c4 r4 <g c' e'>8-. r8 | % m.19
    <g c' e'>2-> <g c' e'>8-. r8 | % m.20
    c4 r4 <g c' e'>8-. r8 | % m.21
    <g c' e'>2-> <g c' e'>8-. r8 | % m.22

    % System 4 (p. 10)
    g,4 r4 <g d' f'!>8-. r8 | % m.23
    <g d' f'!>2-> <g d' f'>8-. r8 | % m.24
    c4 r4 <g c' e'>8-. r8 | % m.25
    <g c' e'>2-> <g c' e'>8-. r8 | % m.26
    c4 r4 <g c' e'>8-. r8 | % m.27
    <g c' e'>2-> <g c' e'>8-. r8 | % m.28
    c4 r4 <g c' e'>8-. r8 | % m.29
    <g c' e'>2-> <g c' e'>8-. r8 | % m.30

    % System 5 left (p. 10)
    <f a d'>4 r4 r4 | % m.31
    <g d' f'>4 r4 r4 | % m.32
    <c' e'>2-> r4 | % m.33
    <c e g>4 r4 r4 | % m.34
    \volta 2 \fine
    \volta 1 {
      % System 5 right (p. 10) — Section B in G major
      \key g \major
      g8-. r8 d'8( cis' d' c'! | % m.35
    b8 d' c' b a g | % m.36
    fis8-.) r8 a8( gis a g! | % m.37
    fis8 a g fis e d) | % m.38

    % System 6 (p. 10)
    <g b>2. | % m.39
    <c e a>2. | % m.40
    <d g b>2. | % m.41
    <d fis a c'>2.^\markup { \italic "ten." } | % m.42
    g8-. r8 d'8( cis' d' c'! | % m.43
    b8 d' c' b a g | % m.44
    fis8-.) r8 a8( gis a g! | % m.45

    % System 7 (p. 11)
    fis8 a g fis e d) | % m.46
    <g b>2. | % m.47
    <c e a>2. | % m.48
    <d a c'>2.( | % m.49
    <g b>8-.) r8 r4 r4 | % m.50
    R2. | % m.51
      R2. | % m.52
    }
  }
}

music = \new PianoStaff <<
  \new Staff = "rh" \rh
  \new Staff = "lh" \lh
>>

\score {
  \music
  \layout {}
}

\score {
  \unfoldRepeats \music
  \midi {
    \tempo 4 = 152
  }
}
