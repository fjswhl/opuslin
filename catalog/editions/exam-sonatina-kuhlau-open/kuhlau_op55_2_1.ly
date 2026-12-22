\version "2.26.0"

\header {
  title = "Sonatina in G major, Op. 55 No. 2 — I. Allegretto"
  composer = "Friedrich Kuhlau (1786–1832)"
  tagline = ##f
}

upper = {
  \clef treble
  \key g \major
  \time 3/4
  \tempo "Allegretto"

  \repeat volta 2 {
    g'4.(_\markup { \italic "dolce." } b'8[ g' b']) | % m.1
    d''4--( d''-.\< d''-.) | % m.2
    d''4.->(\p a''8[ g'' fis''-.]) | % m.3
    g''2--( fis''4-.) | % m.4
    a''4.->(\> fis''8[ d'' c''\!] | % m.5
    ais'8[\< b'\! e''\> d'' b' g'\!]) | % m.6
    fis'4-.-- <fis' c''>4-.-- <g' b'>4-.-- | % m.7
    <g' b'>2->( <fis' a'>4-.) | % m.8
    a'4--\p~ \tuplet 3/2 { a'8[(\< b' cis''] } \tuplet 3/2 { d''[ e'' fis''] } | % m.9
    a''2->\!\> g''4-.\!) | % m.10
    a'4--\mf~ a'16[(\< b' cis'' d''] e''[ fis'' g'' a''] | % m.11
    b''2->\!\> a''4-.\!) | % m.12
    d''4--\f~ d''16[(\< e'' fis'' g''] a''[ b'' cis''' d'''] | % m.13
    c'''8->\!\>[ b''-.]) a''--[( g''-.]) fis''--[( e''-.\!]) | % m.14
    d''4(\p e''16[ d'' cis'' d''] fis''8.--[ e''16]) | % m.15
    d''4 r8 fis''16--[(\mf\> e''] d''[ cis'' b' a'\!] | % m.16
    g'8-.) r8 <e' g'>4-. <e' g'>4->( | % m.17
    fis'8-.) a''16--[(\> g''] fis''[ e'' d'' cis''] b'[ a' g' fis'\!]) | % m.18
    e'8-. g''16--[(\> fis''] e''[ d'' cis'' b'] a'[ g' fis' e'\!]) | % m.19
    d'4-. <fis' a' d''>4-.\sf r4 | % m.20
  }

  \repeat volta 2 {
    d''8[(_\markup { \italic "dolce." }\< dis''-- e''\!\> c'' a' g'\!] | % m.21
    fis'4-. fis'-.) fis'4--( | % m.22
    g'4-.) \acciaccatura { a'8 } g'8[(\< fis' g' b'\!] | % m.23
    d''4.->\> c''16[ b'] a'4-.\!) | % m.24
    d'''8[(\< dis'''-- e'''\!\> c''' a'' g''\!] | % m.25
    fis''4-. fis''-.) fis''4--( | % m.26
    g''4-.) \acciaccatura { a''8 } g''8[(\< fis'' g'' b''\!] | % m.27
    d'''8->[\> c'''16 b''] a''[ g'' fis'' e''] d''[ c'' b' a'\!]) | % m.28
    g'4.--(_\markup { \italic "dolce." } b'8[ g' b']) | % m.29
    d''4--( d''-.\< d''-.) | % m.30
    d''4.->(\p a''8[ g'' fis''-.]) | % m.31
    g''2--( fis''4-.) | % m.32
    a'4.--(\mf b'8[\< c'' a'\!] | % m.33
    e''4.-> d''8[\> b' g'-.\!]) | % m.34
    a''4.(\p b''8[ c''' a''] | % m.35
    e'''4.->-- d'''8[ b'' g''-.]) | % m.36
    a'4.--(\mf b'16[\< a'] gis'[ a' b' c''\!] | % m.37
    e''8-.) d''4--( b'8[ c'' a'] | % m.38
    g'4-.)\p <g' b'>4->( <fis' a'>4 | % m.39
    g'4-.) d''4-.( d''4-.) | % m.40
    d''4--\p~ \tuplet 3/2 { d''8[(\< e'' fis''] } \tuplet 3/2 { g''[ a'' b''] } | % m.41
    d'''2->\!\> c'''4-.\!) | % m.42
    d''4--\mf~ d''16[(\< e'' fis'' g''] a''[ b'' c''' d'''] | % m.43
    e'''2->\!\> d'''4-.\!) | % m.44
    g''4--\f~ g''16[(\< a'' b'' c'''] d'''[ e''' fis''' g'''] | % m.45
    fis'''8->\!\>[ e'''-.]) d'''--[( c'''-.]) b''--[( a''-.\!]) | % m.46
    g''4(\p a''16[ g'' fis'' g''] b''8.--[ a''16]) | % m.47
    g''4-. r8 b''16--[(\mf\> a''] g''[ fis'' e'' d''\!] | % m.48
    c''8-.) r8 <a' c''>4-. <a' c''>4->( | % m.49
    b'8-.) d'''16--[(\> c'''] b''[ a'' g'' fis''] e''[ d'' c'' b'\!]) | % m.50
    a'8-. c'''16--[(\> b''] a''[ g'' fis'' e''] d''[ c'' b' a'\!]) | % m.51
    g'4-. <b' d'' g''>4-.\sf r4 | % m.52
  }
}

lower = {
  \clef bass
  \key g \major
  \time 3/4

  \repeat volta 2 {
    g8--\p d' b d' b d' | % m.1
    g8--_\markup { \italic "legato." } d' b d' b d' | % m.2
    g8-- d' b d' b d' | % m.3
    a8-- d' c' d' c' d' | % m.4
    fis8-- d' a d' a d' | % m.5
    g8-- d' b d' b d' | % m.6
    c'8-- d' a-- d' g-- d' | % m.7
    d8--( d' cis' d') d4-. \clef treble | % m.8
    r4 <d' fis'>4-. <d' fis'>4-. | % m.9
    <cis' e'>4-. <cis' e'>4-. r4 | % m.10
    r4 <cis' e' g'>4-. <cis' e' g'>4-. | % m.11
    <d' fis'>4-. <d' fis'>4-. r4 | % m.12
    r4 <fis' a'>4-. <fis' a'>4-. | % m.13
    <g' b'>4-. r4 r4 | % m.14
    a4-. a'4 a4-. \clef bass | % m.15
    d'4-. d4-. r4 | % m.16
    r8 a,16[(\< b,] cis[ d e fis] g[ a b cis'\!]) | % m.17
    d'8-. r8 r4 r4 | % m.18
    <a, a>2.->( | % m.19
    <d fis>4-.) <d, d>4-. r4 | % m.20
  }

  \repeat volta 2 {
    R2. | % m.21
    r4 <d a c'>4-.(\p <d a c'>4-.) | % m.22
    <d g b>4-.( \grace s8 <d g b>4-. <d g b>4-.) | % m.23
    <d fis a>2.-- | % m.24
    R2. \clef treble | % m.25
    r4 <d' a' c''>4-.(\p <d' a' c''>4-.) | % m.26
    <d' g' b'>4-.( \grace s8 <d' g' b'>4-. <d' g' b'>4-.) | % m.27
    <d' fis' a'>4-.-> r4 r4 \clef bass | % m.28
    r8 d'8[( b d' b d']) | % m.29
    g8--_\markup { \italic "legato." } d' b d' b d' | % m.30
    g8-- d' b d' b d' | % m.31
    a8-- d' c' d' c' d' | % m.32
    fis8--\p d' c' d' c' d' | % m.33
    g8-- d' b d' b d' | % m.34
    fis8--\pp d' c' d' c' d' | % m.35
    g8-- d' b d' b d' | % m.36
    fis8--\p d' c' d' c' d' | % m.37
    g8-- d' b d' c' e' | % m.38
    d8[( d' cis'-- d' c'-- d'] | % m.39
    <g b>4-.) r4 r4 \clef treble | % m.40
    r4 <g' b'>4-. <g' b'>4-. | % m.41
    <fis' a'>4-. <fis' a'>4-. r4 | % m.42
    r4 <fis' a' c''>4-. <fis' a' c''>4-. | % m.43
    <g' b'>4-. <g' b'>4-. r4 | % m.44
    r4 <b' d''>4-. <b' d''>4-. | % m.45
    <c'' e''>4-. r4 r4 | % m.46
    d'4-. d''4-. d'4-. | % m.47
    g'4-. g4-. r4 \clef bass | % m.48
    r8 d16[(\< e] fis[ g a b] c'[ d' e' fis'\!]) | % m.49
    g'8-. r8 r4 r4 | % m.50
    <d d'>2.->( | % m.51
    <g b>4-.) <g, g>4-. r4 | % m.52
  }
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
    \tempo 4 = 104
  }
}
