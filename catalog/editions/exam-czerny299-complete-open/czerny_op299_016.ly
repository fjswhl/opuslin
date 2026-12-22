\version "2.26.0"

\header {
  title = "The School of Velocity, Op. 299 — No. 16"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key g \major
  \time 12/8
  \tempo "Presto" 4. = 92

  \repeat volta 2 {
    \scaleDurations 2/3 {
      b'16[\p d'' b' ais' cis'' ais' b' d'' b']
      c''16[ e'' c'' b' d'' b' ais' cis'' ais']
      b'16[ d'' b' ais' cis'' ais' b' d'' b']
      c''16[ e'' c'' b' d'' b' ais' cis'' ais']
    } | % m.1
    \scaleDurations 2/3 {
      b'16[ d'' b' d'' b'' d'' c''! e'' c'']
      b'16[ g'' b' ais' fis'' ais' b' g'' b']
      d''16[ b'' d'' c'' a''! c'' b' gis'' b']
      c''16[ a'' c'' a' fis'' a' c'' a'' c'']
    } | % m.2
    \scaleDurations 2/3 {
      fis'16[ a' fis' eis' g' eis' fis' a' fis']
      g'16[ b' g' fis' a' fis' e' g' e']
      fis'16[ a' fis' eis' g' eis' fis' a' fis']
      g'16[ b' g' fis' a' fis' e' g' e']
    } | % m.3
    \scaleDurations 2/3 {
      a'16[ c'' a' c'' a'' c'' b' g''! b']
      a'16[ fis'' a' c'' a'' c'' a' fis'' a']
      b'16[ g'' b' ais' fis'' ais' b' g'' b']
      g'16[ b' g' a' c'' a' b' d'' b']
    } | % m.4
    \scaleDurations 2/3 {
      c''16[ e'' c'' d'' fis'' d'' e'' g'' e'']
      dis''16[ fis'' dis'' e'' g'' e'' c'' e'' c'']
      b'16[ d''! b' ais' cis'' ais' b' d'' b']
      g'16[ b' g' a' c'' a' b' d'' b']
    } | % m.5
    \scaleDurations 2/3 {
      c''16[ e'' c'' d'' fis'' d'' e'' g'' e'']
      dis''16[ fis'' dis'' e'' g'' e'' c'' e'' c'']
      b'16[ d''! b' ais' cis'' ais' b' d'' b']
      d''16[_\markup { \italic "cresc." } b'' d'' cis'' ais'' cis'' d'' b'' d'']
    } | % m.6
    \scaleDurations 2/3 {
      cis''16[ e'' cis'' a'! a''! a' d'' fis'' d'']
      e''16[ g'' e'' d'' fis'' d'' cis'' e'' a'']
      fis''16[\f a'' fis'' d'' d''' d'' fis'' a'' fis'']
      e''16[ g'' e'' b' b'' b' e'' g'' e'']
    } | % m.7
    \scaleDurations 2/3 {
      d''16[ fis'' d'' a' a'' a' d'' fis'' d'']
      cis''16[ e'' cis'' g' g'' g' cis'' e'' cis'']
      d''16[ a' d'' fis'' d'' fis'' a'' fis'' a'']
    }
    d'''8-!\sf r8 r8 | % m.8
  }

  \scaleDurations 2/3 {
    a'16[\p fis' a' b' g' b' cis'' e' cis'']
    d''16[ fis' d'' e'' g' e'' fis'' a' fis'']
    e''16[ a' e'' fis'' b' fis'' e'' a' e'']
    d''16[ g' d'' cis'' fis' cis'' b' e' b']
  } | % m.9
  \scaleDurations 2/3 {
    a'16[_\markup { \italic "cresc." } cis' a' cis'' a' cis'' d'' b' d'']
    e''16[ cis'' e'' fis'' d'' fis'' g'' e'' g'']
    fis''16[ d'' fis'' g'' e'' g'' a'' fis'' a'']
    d'''16[\f b'' d''' cis''' a'' cis''' b'' g'' b'']
  } | % m.10
  \scaleDurations 2/3 {
    a''16[ fis'' a'' gis'' eis'' gis'' a'' fis'' a'']
    e''16[ cis'' e'' fis'' d'' fis'' g'' e'' g'']
    fis''16[ d'' fis'' g'' e'' g'' a'' fis'' a'']
    d'''16[\f b'' d''' cis''' a'' cis''' b'' g'' b'']
  } | % m.11
  \scaleDurations 2/3 {
    a''16[ fis'' a'' gis'' eis'' gis'' a'' fis'' a'']
    e''16[\p cis'' e'' fis'' d'' fis'' g'' e'' g'']
    fis''16[ d'' fis'' a'' fis'' d'' a' fis' d']
    fis'16[_\markup { \italic "cresc." } d'' fis' a' fis'' a' fis' d'' fis']
  } | % m.12
  \scaleDurations 2/3 {
    g'16[ e'' g' b' g'' b' g' e'' g']
    a'16[ fis'' a' c''! a'' c'' a' fis'' a']
    b'16[ g'' b' d'' b'' d'' b' g'' b']
    fis''16[ a'' d'' a'' c''' d'' fis'' a'' d'']
  } | % m.13
  \scaleDurations 2/3 {
    g''16[ b'' d'' b'' d''' d'' g'' b'' d'']
    gis''16[ b'' d'' b'' d''' d'' gis'' b'' d'']
    a''16[ c''' d'' fis'' a'' d'' a'' c''' d'']
    fis''16[ a'' d'' a'' c''' d'' fis'' a'' d'']
  } | % m.14
  \ottava #1
  \scaleDurations 2/3 {
    d'''16[\ff a'' c''' fis''' c''' fis''' a''' fis''' a''']
    c''''16[ a''' c'''' b''' g'''! b''' a''' fis''' a''']
    g'''16[_\markup { \italic "dimin." } e''' g''' fis''' d''' fis''' e''' c''' e''']
    d'''16[ b'' d''' c''' a'' c''' b'' g'' b'']
  }
  \ottava #0 | % m.15
  \scaleDurations 2/3 {
    a''16[ fis'' a'' g'' e'' g'' fis'' d'' fis'']
    e''16[ c'' e'' d'' b' d'' cis'' ais' cis'']
    c''16[\p a' c'' b' gis' b' c'' a' c'']
    b'16[ gis' b' c'' a' c'' b' gis' b']
  } | % m.16
  \scaleDurations 2/3 {
    c''16[ a' fis' d' cis' d' e' d' e']
    f'16[ d' f' fis' dis' fis' g' e' g']
    gis'16[ eis' gis' a' fis' a' ais' g' ais']
    b'16[ g' b' c'' a' c'' cis'' ais' cis'']
  } | % m.17
  \grace s8
  \scaleDurations 2/3 {
    d''16[\p b' d'' cis'' ais' cis'' d'' b' d'']
    e''16[ c'' e'' d'' b' d'' cis'' ais' cis'']
  }
  \grace s8
  \scaleDurations 2/3 {
    d''16[ b' d'' cis'' ais' cis'' d'' b' d'']
    e''16[ c'' e'' d'' b' d'' cis'' ais' cis'']
  } | % m.18
  \grace s8
  \scaleDurations 2/3 {
    d''16[ b' d'' b'' d'' b'' a''! c''! a'']
    g''16[ b' g'' fis'' ais' fis'' g'' b' g'']
  }
  \grace s8
  \scaleDurations 2/3 {
    gis''16[ b' gis'' a''! c'' a'' fis'' a' fis'']
    a''16[ c'' a'' fis'' a' fis'' a'' c'' a'']
  } | % m.19
  \grace s8
  \scaleDurations 2/3 {
    a'16[ fis' a' g' eis' g' a' fis' a']
    b'16[ g' b' a' fis' a' g' e' g']
  }
  \grace s8
  \scaleDurations 2/3 {
    a'16[ fis' a' g' eis' g' a' fis' a']
    b'16[ g' b' a' fis' a' g' e' g']
  } | % m.20
  \grace s8
  \scaleDurations 2/3 {
    c''16[ a' c'' a'' c'' a'' g''! b' g'']
    fis''16[ a' fis'' a'' c'' a'' fis'' a' fis'']
    g''16[ g' d' b g' b c' g' c']
    d'16[ g' d' e' g' e' d' g' d']
  } | % m.21
  \scaleDurations 2/3 {
    c'16[ g' c' \grace s8 fis'16 d' fis' a' d' a']
    c''16[ d' c'' a' d' a' fis' d' fis']
    g'16[ d' g' b' g'' b' c'' g'' c'']
    d''16[ g'' d'' e'' g'' e'' d'' g'' d'']
  } | % m.22
  \scaleDurations 2/3 {
    c''16[ g'' c'' \grace s8 fis''16\sf d'' fis'' a'' d'' a'']
    c'''16[ d'' c''' a'' d'' a'' fis'' d'' fis'']
    g''16[\f b'' g'' d'' d''' d'' g'' b'' g'']
    e''16[ g'' e'' c'' c''' c'' e'' g'' e'']
  } | % m.23
  \scaleDurations 2/3 {
    d''16[_\markup { \italic "dimin." } g'' d'' b' b'' b' d'' g'' d'']
    c''16[ e'' c'' a' a'' a' cis'' e'' cis'']
    d''16[ e'' d'' c'' d'' e'' fis'' g'' a'']
    b''16[ cis''' d''' e''' fis''' g''' a''' fis''' d''']
  } | % m.24
  \ottava #1
  \scaleDurations 2/3 {
    d'''16[ cis''' d''' g''' fis''' g''' b''' ais''' b''']
    d''''16[ e'''' d'''' c''''! d'''' c'''' a'''! gis''' a''']
    b'''16[\pp g'''! b''' d'''' d''' d'''' b''' g''' b''']
    g'''16[ e''' g''' c'''' c''' c'''' fis''' dis''' fis''']
  } | % m.25
  \scaleDurations 2/3 {
    e'''16[ c''' e''' g''' g'' g''' d'''! b'' d''']
    c'''16[ a'' c''' e''' e'' e''' b'' gis'' b'']
    a''16[_\markup { \italic "cresc." } gis'' a'' c''' b'' c''' fis''' eis''' fis''']
    a'''16[ gis''' a''' d'''' c''''! b''' a''' b''' a''']
  } | % m.26
  \scaleDurations 2/3 {
    d''''16[\f c'''' b''' a''' g'''! fis''' e''' d''' c''']
  }
  \ottava #0
  \scaleDurations 2/3 {
    b''16[\sf a'' g'' fis'' e'' d'' c'' b' a']
    g'16[ b' g' b' g'' b' g' b' g']
    a'16[ c'' a' c'' a'' c'' a' c'' a']
  } | % m.27
  \scaleDurations 2/3 {
    g'16[_\markup { \italic "dimin." } b' g' b' g'' b' g' b' g']
    a'16[ c'' a' c'' a'' c'' a' c'' a']
    g'16[ b' g' b' g'' b' g' b' g']
    a'16[ c'' a' c'' a'' c'' a' c'' a']
  } | % m.28
  \scaleDurations 2/3 {
    g'16[\p b' g' b' g'' b' g' b' g']
    d'16[ g' d' g' d'' g' d' g' d']
    b16[ d' b d' b' d' b d' b]
    g16[ b g b g' b g b g]
  } | % m.29
  \scaleDurations 2/3 {
    b16[ d' b d' b' d' b d' b]
    g16[ b g b g' b g b g]
    \change Staff = "lower" \voiceOne
    d16[ g d g d' g d g d]
    b,16[ d b, d b d b, d b,]
  } | % m.30
  \scaleDurations 2/3 {
    g,16[^\markup { \italic "cresc." } fis, g, b, ais, b, d cis d]
    g16[ fis g b ais b] \change Staff = "upper" \oneVoice d'16[ cis' d']
    g'16[ fis' g' b' ais' b' d'' cis'' d'']
    g''16[\< fis'' g'' b'' ais'' b'' d''' cis''' d''']\!
  } | % m.31
  \ottava #1
  g'''8\ff r8 r8 <g'' b'' d''' g'''>8 r8 r8
  \ottava #0
  <g b d' g'>8 r8 r8 r4 r8 | % m.32
  \bar "|."
}

lower = {
  \clef bass
  \key g \major
  \time 12/8
  \mergeDifferentlyHeadedOn
  \mergeDifferentlyDottedOn

  \repeat volta 2 {
    <g, g>8 r8 r8 <g g'>8 r8 r8 <fis, fis>8 r8 r8 <fis fis'>8 r8 r8 | % m.1
    <g, g>8 r8 r8 <g g'>8 r8 r8 <d, d>8 r8 r8 <d d'>8 r8 r8 | % m.2
    <d, d>8 r8 r8 <d d'>8 r8 r8 <d, d>8 r8 r8 <d d'>8 r8 r8 | % m.3
    <d, d>8 r8 r8 <d d'>8 r8 r8 <g, g>8 r8 r8 g8 r8 r8 | % m.4
    <c c'>8 r8 r8 <c' c''>8 r8 r8 <g, g>8 r8 r8 g8 r8 r8 | % m.5
    <c c'>8 r8 r8 <c' c''>8 r8 r8 <g, g>8 r8 r8 <g g'>8 r8 r8 | % m.6
    <a, a>8 \clef treble
    <<
      { <e' g'>8[( <d' fis'>] <cis' e'>[ <d' fis'> <e' g'>)] <d' fis'>8 }
      \\
      { a4~ a4. d'8 }
    >>
    r8 r8 <g b e'>8 r8 r8 | % m.7
    <a d' fis'>8 r8 r8 <g e' g'>8 r8 r8
    \clef bass <d' fis'>8[ <a d'> <fis a>] <d fis>8-! r8 r8 | % m.8
  }

  <d, d>8 r8 r8 <d d'>8 r8 r8 <a,, a,>8 r8 r8 <a, a>8 r8 r8 | % m.9
  <a, a>8 r8 r8 \clef treble <a a'>8 r8 r8 \clef bass <d d'>8 r8 r8 \clef treble <d' fis' a'>8 r8 r8 | % m.10
  <d' fis' a'>8 r8 r8 \clef bass a,8-![ a8-! a,8-!] d8-! r8 r8 \clef treble <d' fis' a'>8 r8 r8 | % m.11
  <d' fis' a'>8 r8 r8 \clef bass a,8-![ a8-! a,8-!] d8-! r8 d8-! d,8-! r8 d8-! | % m.12
  d,8-! r8 d8-! d,8-! r8 d8-! d,8-! r8 d8-! d,8-! r8 d8-! | % m.13
  d,8-! r8 d8-! d,8-! r8 d8-! d,8-![ d8-! d,8-!] d8-![ d,8-! d8-!] | % m.14
  <d, a, d fis>2. r2. | % m.15
  R1. | % m.16
  R1. | % m.17
  <<
    { \grace s8 r8 r8 g'8 g'4. \grace s8 r8 r8 fis'8 fis'4. }
    \\
    { \acciaccatura g,8 g2. \acciaccatura fis,8 fis2. }
  >> | % m.18
  <<
    { \grace s8 r8 r8 d'8 d'4. \grace s8 r8 r8 d'8 d'4. }
    \\
    { \acciaccatura g,8 g2. \acciaccatura d,8 d2. }
  >> | % m.19
  <<
    { \grace s8 r8 r8 d'8 d'4. \grace s8 r8 r8 d'8 d'4. }
    \\
    { \acciaccatura d,8 d2. \acciaccatura d,8 d2. }
  >> | % m.20
  <<
    { \grace s8 r8 r8 d'8 d'4 d'8 b8 }
    \\
    { \acciaccatura d,8 d2. g8 }
  >>
  <g,, g,>8-![ <a,, a,>8-!] <b,, b,>8-![ <c, c>8-! <b,, b,>8-!] | % m.21
  <g,, g,>8
  <<
    { \grace s8 d8->[( fis] a[ c' a)] b8 }
    \\
    { \acciaccatura d,8 d4~ d4. g8 }
  >>
  <g, g>8-![ <a, a>8-!] <b, b>8-![ <c c'>8-! <b, b>8-!] | % m.22
  <g, g>8 \clef treble
  <<
    { \grace s8 d'8[( fis'] a'[ c'' a')] }
    \\
    { \acciaccatura d8 d'4~ d'4. }
  >>
  <d' g'>8-! r8 <b g'>8-! <c' e'>8-! r8 <g c'>8-! | % m.23
  <g b>8-! r8 \clef bass <g d'>8-! <a c'>8-! r8 <e a>8-!
  <<
    { d2. }
    \\
    { d8[ fis a] c'[ a fis] }
  >> | % m.24
  <d g b>8 r8 <d g b>8 <d fis a>8 r8 r8
  \clef treble <d'' g''>8-! r8 <b' g''>8-! <c'' e''>8-! r8 <g' c''>8-! | % m.25
  <c''! e''>8-! r8 <g' d''>8-! <a' c''>8-! r8 <e' a'>8-!
  <<
    { c'8[ fis' a'] c'8[ fis' a'] }
    \\
    { c'4. c'4. }
  >> | % m.26
  <b d' g'>8 r8 r8 \clef bass <d fis c'>8 r8 r8 <g b>8 r8 <g d'>8
  <<
    { d'4. }
    \\
    { fis8[ d fis] }
  >> | % m.27
  g8 r8 <g d'>8
  <<
    { d'4. }
    \\
    { fis8[ d fis] }
  >>
  g8 r8 <g d'>8
  <<
    { d'4. }
    \\
    { fis8[ d fis] }
  >> | % m.28
  <g d'>8 r8 r8 <g b>8 r8 r8 <g, d g>8 r8 r8 <g, b, d>8 r8 r8 | % m.29
  <g, d g>8 r8 r8 <g, b, d>8 r8 r8
  \voiceTwo
  <g, b,>8 r8 r8 g,8 r8 r8 | % m.30
  g,,8 b,, d, g, b, d
  \oneVoice
  g8 b d' \clef treble g'8 b' d'' | % m.31
  g''8 r8 r8 <g b d' g'>8 r8 r8 \clef bass <g,, g,>8 r8 r8 r4 r8 | % m.32
  \bar "|."
}

\score {
  \new PianoStaff <<
    \new Staff = "upper" \upper
    \new Staff = "lower" \lower
  >>
  \layout {}
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "upper" \upper
      \new Staff = "lower" \lower
    >>
  }
  \midi {
    \tempo 4. = 92
  }
}
