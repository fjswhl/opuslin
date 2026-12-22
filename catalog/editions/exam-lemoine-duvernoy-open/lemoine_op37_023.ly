\version "2.26.0"

\header {
  title = "Études enfantines, Op. 37 — No. 23"
  composer = "Henry Lemoine (1786-1854)"
  tagline = ##f
}

rh = {
  \clef treble
  \key g \major
  \time 4/4
  \tempo "Moderato" 4 = 88

  \repeat segno 2 {
    % System 1 (p. 21)
    r4 \tuplet 3/2 { g''8(\mf b'' e''' } d'''8-.) r8 \tuplet 3/2 { d''8( g'' c''' } | % m.1
    b''8-.) r8 \tuplet 3/2 { b'8(_\markup { \italic "cresc." } d'' a'' } g''8-.) r8 \tuplet 3/2 { g'8( b' e'' } | % m.2
    \omit TupletNumber
    d''8-.) r8 \tuplet 3/2 { a'8(\f c'' e'' } d''8-.) r8 \tuplet 3/2 { a'8(\p c'' es'' } | % m.3

    % System 2 (p. 21)
    d''8-.) r8 \tuplet 3/2 { b'8(\f\> d'' g'' } \tuplet 3/2 { fis''8 e'' d'' } \tuplet 3/2 { cis''8 d'' c''!\! } | % m.4
    b'8-.) r8 \tuplet 3/2 { g''8(\mf b'' e''' } d'''8-.) r8 \tuplet 3/2 { d''8( g'' c''' } | % m.5
    b''8-.) r8 \tuplet 3/2 { b'8(_\markup { \italic "cresc." } d'' a'' } g''8-.) r8 \tuplet 3/2 { g'8( b' d'' } | % m.6
    es''8-.) r8 \tuplet 3/2 { as'8(\f g' as' } \tuplet 3/2 { bes'8 c'' des'' } \tuplet 3/2 { es''8 f''! g'' } | % m.7

    % System 3 (p. 21)
    \tuplet 3/2 { as''8 g'' as'' } \tuplet 3/2 { c'''8 bes'' as'' }
      \tuplet 3/2 { g''8 fis'' g'' } \tuplet 3/2 { bes''8 a''! g''~ } | % m.8
    \tuplet 3/2 { g''8_\markup { \italic "dim." } fis'' g'' } \tuplet 3/2 { b''!8 a''! g'' }
      \tuplet 3/2 { fis''8 e'' d'' } \tuplet 3/2 { c''8 b' a' } | % m.9
    g'8-.) r8 \tuplet 3/2 { g''8(\p b'' e''' } d'''8-.) r8 \tuplet 3/2 { d''8( b'' a'' } | % m.10
    g''8-.) r8 \tuplet 3/2 { g'8( b' e'' } d''8-.) r8 \tuplet 3/2 { d'8( b' a') } | % m.11
    <fis' a'>2->( g'8-.) r8 r4 | % m.12
    \volta 2 \fine
    \volta 1 {
      % System 4 (p. 21) — Section B
      <a' d'' fis''>2.\f <d'' fis''>8-. r8 | % m.13
    <c''! fis''>2->( <cis'' g''>8-.) r8 r4 | % m.14
    <a' cis'' g''>2.\f <e'' g''>8-. r8 | % m.15
    <e'' g''>2->( <d'' fis''>8-.) r8 r4 | % m.16
    a''8-. r8 \tuplet 3/2 { a'8(\f b' cis'' } \tuplet 3/2 { d''8 e'' fis'' } \tuplet 3/2 { g''8 a'' ais'' } | % m.17

    % System 5 (p. 21)
    b''8-.) r8 \tuplet 3/2 { b'8( cis'' dis'' } \tuplet 3/2 { e''8 fis'' g'' } \tuplet 3/2 { g''8 a''! b'') } | % m.18
    \tuplet 3/2 { a''8(\ff b'' cis''' } \tuplet 3/2 { d'''8 e''' fis''' }
      \tuplet 3/2 { e'''8 d''' cis''' } \tuplet 3/2 { b''8 a'' g'' } | % m.19
    \tuplet 3/2 { fis''8_\markup { \italic "dim." } g'' a'' } \tuplet 3/2 { b''8 cis''' d''' }
      \tuplet 3/2 { cis'''8 b'' a'' } \tuplet 3/2 { g''8 fis'' e'' } | % m.20

    % System 6 (p. 21)
    d''8-.) r8 \tuplet 3/2 { d'''8(\p cis''' e''' } d'''8-.) r8 \tuplet 3/2 { d''8( cis'' e'' } | % m.21
    d''8-.) r8 \tuplet 3/2 { d'''8(_\markup { \italic "cresc." } cis''' e''' } d'''8-.) r8 \tuplet 3/2 { d''8( cis'' e'' } | % m.22
    d''8-.) r8 \tuplet 3/2 { d'''8( cis''' e''' } d'''8-.) r8 \tuplet 3/2 { d''8( cis'' e'' } | % m.23
      d''8-.) r8 \tuplet 3/2 { d'''8(_\markup { \italic "dim. e rall." } cis''' e''' } d'''8-.) r8 \tuplet 3/2 { d''8( cis'' e'') } | % m.24
    }
  }
}

lh = {
  \clef bass
  \key g \major
  \time 4/4

  \repeat segno 2 {
    \clef bass
    % System 1 (p. 21)
    g,8-. r8 <d g b>2\sf <d g b>8-. r8 | % m.1
    g,8-. r8 <d g b>2\sf <d g b>8-. r8 | % m.2
    fis,8-. r8 <d fis a c'>2\sf <d fis a c'>8-. r8 | % m.3

    % System 2 (p. 21)
    g,8-. r8 <d g b>2\sf <d g b>8-. r8 | % m.4
    g,8-. r8 <d g b>2\sf <d g b>8-. r8 | % m.5
    g,8-. r8 <d g b>2\sf <d g b>8-. r8 | % m.6
    c,8-. r8 <c es as>2\sf <des es g bes>4 | % m.7

    % System 3 (p. 21)
    <c es as>2 <cis g bes>2 | % m.8
    <d g b!>2. <d fis c'!>4( | % m.9
    <g b>8-.) r8 r4 r4 <d fis c'>4->( | % m.10
    <g b>8-.) r8 r4 r4 <d fis c'>4 | % m.11
    <d c'>2->( <g b>8-.) r8 r4 | % m.12
    \volta 2 \fine
    \volta 1 {
      % System 4 (p. 21) — Section B
      d,8-. r8 \tuplet 3/2 { a,8( d fis } a8-.) r8 <a d'>8-. r8 | % m.13
    <a dis'>2->( <a e'>8-.) r8 r4 | % m.14
    a,8-. r8 \tuplet 3/2 { e8( a cis' } e'8-.) r8 \clef treble <cis' a'>8-. r8 | % m.15
    <cis' bes'>2->( <d' a'>8-.) r8 r4 \clef bass | % m.16
    fis,8-. r8 <fis a d'>2\sf <fis a d'>8-. r8 | % m.17

    % System 5 (p. 21)
    g,8-. r8 <g b e'>2\sf <g b e'>8-. r8 | % m.18
    a,8-. r8 \clef treble <a d' fis'>2\sf <a cis' g'>8-. r8 \clef bass | % m.19
    a,8-. r8 \clef treble <a d' fis'>2\sf <a cis' g'>8-. r8 | % m.20

    % System 6 (p. 21)
    <d' fis'>2 <d' e' g'>2 | % m.21
    <d' f'! gis'>2 <d' fis' a'>2 | % m.22
    <d' g' bes'>2 <d' gis' b'!>2 | % m.23
      <d' fis' a' c''!>2.-> r4 \clef bass | % m.24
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
    \tempo 4 = 88
  }
}
