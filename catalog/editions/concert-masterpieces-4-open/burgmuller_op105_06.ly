\version "2.26.0"

\header {
  title = "L'heure du soir"
  subtitle = "12 Études brillantes et mélodiques, Op. 105, No. 6"
  composer = "Friedrich Burgmüller (1806-1874)"
  source = "IMSLP Public Domain scan (12 Études brillantes et mélodiques, Op. 105)"
  tagline = ##f
}

global = {
  \key g \major
  \time 3/4
  \tempo "Andante" 4 = 76
}

rightUpper = {
  \global
  \clef bass

  % m. 1
  \oneVoice
  g32-4 g-3 g-2 g-1 g-4 g-3 g-2 g-1
  g-4 g g g g g g g~
  <g b g'>4-^ |
  % m. 2
  g32 g g g g g g g
  g g g g g g g g~
  <g c' ees'>4-^ |
  % m. 3
  \voiceOne
  <g bes>8.-3( c'16)
  <f! b! d'>4
  <g c'>8.-4( e'16-5) |
  % m. 4
  \oneVoice
  <fis a d' fis'>2\arpeggio\fermata
  \clef treble d'4 |

  \repeat volta 2 {
    % m. 5 (p molto espressivo)
    b'!32-4 b'-3 b'-2 b'-1 b'-4 b'-3 b'-2 b'-1
    b' b' b' b' a'-4 a'-3 a'-2 a'-1
    g'-4 g'-3 g'-2 g'-1 d'-4 d'-3 d'-2 d'-1 |
    % m. 6
    d'32-4 d'-3 d'-2 d'-1 d'-4 d' d' d'
    d' d' d' d' d' d' d' d'
    e'-4 e'-3 e'-2 e'-1 fis'-4 fis'-3 fis'-2 fis'-1 |
    % m. 7
    g'32-4 g' g' g' g' g' g' g'
    a' a' a' a' b' b' b' b'
    c'' c'' c'' c'' d'' d'' d'' d'' |
    % m. 8
    d''32 d'' d'' d'' d'' d'' d'' d''
    c'' c'' c'' c'' b' b' b' b'
    a' a' a' a' g' g' g' g' |
    % m. 9
    g''32 g'' g'' g'' g'' g'' g'' g''
    g'' g'' g'' g'' g'' g'' g'' g''
    a'' a'' a'' a'' b'' b'' b'' b'' |
    % m. 10
    b''32 b'' b'' b'' b'' b'' b'' b''
    b'' b'' b'' b'' a'' a'' a'' a''
    d'' d'' d'' d'' e'' e'' e'' e'' |
    % m. 11
    g''32 g'' g'' g'' g'' g'' g'' g''
    g'' g'' g'' g'' fis'' fis'' fis'' fis''
    e'' e'' e'' e'' d'' d'' d'' d'' |
  }
  \alternative {
    {
      % m. 12 (1st ending)
      c''32 c'' c'' c'' b' b' b' b'
      a' a' a' a' g' g' g' g'
      g' g' g' g' a' a' a' a' |
    }
    {
      % m. 13 (2nd ending)
      g''32 g'' g'' g'' b'' b'' b'' b''
      e''' e''' e''' e''' d''' d''' d''' d'''
      g'''8 r8 |
    }
  }

  % m. 14 (p legg., espress.)
  d''32-2( g''-4 b''-5 g'' d'' b'-1 g'-4 d' b8-.)
  g'8-1( d''8-4 c''8) |
  % m. 15
  d''32-^( g'' b'' g'' d'' b' g' d' b8-.)
  d''4->( cis''16 a'16) |
  % m. 16 (f, dim.)
  b'32-^( e''-3 a'' e'' cis''-2 a' e'-3 cis'-2 a8-.)
  a'8-5( fis'8-2 e'8) |
  % m. 17 (p, poco rit.)
  a'32-^-1( fis''-3 a'' fis'' cis'' a'-1 e'-3 cis' a8-.)
  e'8-3( \acciaccatura { fis'16 e' } d'8 \acciaccatura g'8 fis'16-4 e'16-3) |
  % m. 18 (a tempo)
  g'32-^-1( d''-4 g'' d'' b'-2 g'-1 d'-4 b g8-.)
  b'8-1( d''8 dis''8) |
  % m. 19 (cresc. e accelerando)
  e''32-^-1( g''-4 c''' g'' e''-2 c''-1 g'-4 e' c'8-.)
  e''8-2( fis''8 g''8) |
  % m. 20 (f, dim.)
  g''32-^-1( e'''-4 g''' e''' c'''-2 g''-1 e''-4 c'' g'8-.)
  f''4->( b'16-3 c''16) |
  % m. 21 (p, rit.)
  fis''32-.( d'''-3 a''' d''' c'''-2 a''-1 fis''-3 d'' a'8-.)
  d''4->( c''16-3 d''16-4) |

  % m. 22 (a tempo)
  <d' d''>2( <d' d''>8.. <d' d''>32) |
  % m. 23
  <d' d''>2 <d' d''>8.. <d' d''>32 |
  % m. 24 (f)
  <f'! f''!>2 <aes' c'' ees'' aes''>8.. <aes' c'' ees'' aes''>32 |
  % m. 25
  <f' a' c'' f''>2 <aes' c'' ees'' aes''>8.. <aes' c'' ees'' aes''>32 |
  % m. 26 (ff vibrato)
  aes'32( aes'' aes' aes'' aes' aes'' aes' aes''
  aes' aes'' aes' aes'' aes' aes'' aes' aes''
  aes' aes'' aes' aes'' aes' aes'' aes' aes'' |
  % m. 27 (dim.)
  ees'32 ees'' ees' ees'' ees' ees'' ees' ees''
  ees' ees'' ees' ees'' ees' ees'' ees' ees''
  ges' ges'' ges' ges'' ges' ges'' ges' ges'') |
  % m. 28 (p, cresc.)
  <g'! g''!>2 <bes' d'' g''>4 |
  % m. 29 (dim., poco rit.)
  <g'! b'! f''!>4 <a' c'' f''>4 <c'' ees'' f''>4 |

  % m. 30 (a tempo, p)
  b'32-4 b'-3 b'-2 b'-1 b'-4 b'-3 b'-2 b'-1
  b' b' b' b' a' a' a' a'
  g' g' g' g' d' d' d' d' |
  % m. 31
  d'32 d' d' d' d' d' d' d'
  d' d' d' d' d' d' d' d'
  e' e' e' e' fis' fis' fis' fis' |
  % m. 32 (cresc.)
  g'32 g' g' g' g' g' g' g'
  a' a' a' a' b' b' b' b'
  c'' c'' c'' c'' d'' d'' d'' d'' |
  % m. 33
  d''32 d'' d'' d'' d'' d'' d'' d''
  c'' c'' c'' c'' b' b' b' b'
  a' a' a' a' g' g' g' g' |
  % m. 34 (f, dim.)
  g''32 g'' g'' g'' g'' g'' g'' g''
  g'' g'' g'' g'' g'' g'' g'' g''
  a'' a'' a'' a'' b'' b'' b'' b'' |
  % m. 35 (pp dolcissimo)
  b''32 b'' b'' b'' b'' b'' b'' b''
  b'' b'' b'' b'' a'' a'' a'' a''
  d'' d'' d'' d'' e'' e'' e'' e'' |
  % m. 36
  g''32 g'' g'' g'' g'' g'' g'' g''
  g'' g'' g'' g'' fis'' fis'' fis'' fis''
  e'' e'' e'' e'' d'' d'' d'' d'' |

  % m. 37 (p legg.)
  d''32-2( g''-4 b'' g'' d'' b'-1 g'-4 d' b8-.)
  g'8-3( d''8 b'8) |
  % m. 38
  b'32-2( e''-3 a'' e'' cis'' a'-3 e'-2 cis' a8-.)
  a'8-5( fis'8 e'8) |
  % m. 39
  g'32-^-1( d''-4 g'' d'' b'-2 g'-1 d'-4 b g8-.)
  <b d' g'>8( \arpeggio <d' g' b'>8 <b d' g'>8) |
  % m. 40
  fis''32-^( d'''-3 a''' d''' c'''-2 a''-1 fis''-3 d'' a'8-.)
  <d' fis' a'>8( <fis' a' d''>8 <d' fis' a'>8) |

  % m. 41 (p)
  <d' d''>2 <d' d''>8.. <d' d''>32 |
  % m. 42
  <d' d''>2 <d' d''>8.. <d' d''>32 |
  % m. 43 (sf >, dim.)
  <d' d''>2( <fis' a' d''>4-4 |
  % m. 44 (rall.)
  <f'! b'! d''>2-5 <b d' g'>4-4) |

  % m. 45 (a tempo, p)
  b'32 b' b' b' b' b' b' b'
  b' b' b' b' a' a' a' a'
  g' g' g' g' d' d' d' d' |
  % m. 46
  d'32 d' d' d' d' d' d' d'
  d' d' d' d' d' d' d' d'
  e' e' e' e' fis' fis' fis' fis' |
  % m. 47
  g'32 g' g' g' g' g' g' g'
  a' a' a' a' b' b' b' b'
  c'' c'' c'' c'' d'' d'' d'' d'' |
  % m. 48
  d''32 d'' d'' d'' d'' d'' d'' d''
  c'' c'' c'' c'' b' b' b' b'
  a' a' a' a' g' g' g' g' |
  % m. 49 (cresc.)
  g''32 g'' g'' g'' g'' g'' g'' g''
  g'' g'' g'' g'' g'' g'' g'' g''
  a'' a'' a'' a'' b'' b'' b'' b'' |
  % m. 50 (sf >, dim.)
  b''32 b'' b'' b'' b'' b'' b'' b''
  b'' b'' b'' b'' a'' a'' a'' a''
  d'' d'' d'' d'' e'' e'' e'' e'' |
  % m. 51 (p dolce)
  g''32 g'' g'' g'' g'' g'' g'' g''
  g'' g'' g'' g'' fis'' fis'' fis'' fis''
  e'' e'' e'' e'' d'' d'' d'' d'' |

  % m. 52 (p legg.)
  d''32->-2( g'' b'' g'' d'' b'-1 g'-4 d' b8-.)
  <d' g' b'>8-4( <d' g' d''>8-5\arpeggio <d' g' b'>8-4) |
  % m. 53
  b'32->-1( g''-3 b'' g''-2 d'' b'-1 g'-3 d' b8-.)
  <d' g' b'>8-3( <d' g' d''>8-5\arpeggio <d' g' b'>8-4) |
  % m. 54
  d''32->-1( g''-4 b'' g'' d''-2 b'-1 g'-4 d' b8-.)
  <d' g' b'>8-5( <d' g'>8-3 d'8) |

  % m. 55 (cadenza, sf, rall.)
  \tuplet 9/8 { cis'32-2->( e'-1 g'-2 bes' cis'' d''-4 f''-1 a'' c''' }
  des'''32 bes'' g'' d''-4 bes' g' e' cis'-3)
  d'!32( c' d' c' d' \acciaccatura d'8 e'16\fermata-1 d'32) |

  % m. 56 (a tempo, p)
  b8 d'32-4 d'-3 d'-2 d'-1
  g'-4 g' g' g' g' g' g' g'
  b' b' b' b' b' b' b' b' |
  % m. 57 (dim. e rit.)
  d''32 d'' d'' d'' d'' d'' d'' d''
  g'' g'' g'' g'' g'' g'' g'' g''
  b'' b'' b'' b'' b'' b'' b'' b'' |
  % m. 58 (pp, ff)
  g'''4 r4 <g' b' d'' g''>8.. <b' d'' g'' b''>32 |
  % m. 59 (energico)
  <g' b' d'' g''>2.\fermata |
}

rightLower = {
  \global
  \clef bass
  \voiceTwo

  % m. 1-2
  s2. | s2. |
  % m. 3
  s2. |
  % m. 4
  s2. |

  \repeat volta 2 {
    s2. | s2. | s2. | s2. | s2. | s2. | s2. |
  }
  \alternative {
    { s2. | }
    { s2. | }
  }
  s2. | s2. | s2. | s2. | s2. | s2. | s2. | s2. |
  s2. | s2. | s2. | s2. | s2. | s2. | s2. | s2. |
  s2. | s2. | s2. | s2. | s2. | s2. | s2. |
  s2. | s2. | s2. | s2. |
  s2. | s2. | s2. | s2. |
  s2. | s2. | s2. | s2. | s2. | s2. | s2. |
  s2. | s2. | s2. |
  s2. |
  s2. | s2. | s2. | s2. |
}

left = {
  \global
  \clef bass

  % m. 1
  r4\sustainOn <b,, b,>4( <g,, g,>4)\sustainOff |
  % m. 2
  r4\sustainOn <aes,, aes,>4( <g,, g,>4)\sustainOff |
  % m. 3
  <ees, ees>4 <bes,, bes,>4 <g,, g,>4 |
  % m. 4
  <d, a, d>2\arpeggio\fermata\sustainOn r4\sustainOff |

  \repeat volta 2 {
    % m. 5
    <g,, g,>8\sustainOn r8 <d g b!>4 <d g b>4\sustainOff |
    % m. 6
    <g,, g,>8\sustainOn r8 <cis g bes>4 <d g b!>4\sustainOff |
    % m. 7
    <g,, g,>8 r8 <d g b>4 <d g b>4 |
    % m. 8
    <g,, g,>8 r8 <d g b>4 <d g b>4 |
    % m. 9
    <c, c>8 r8 <e g c'>4 <e g c'>4 |
    % m. 10
    <d, d>8 r8 <d g b>4 <d fis a>4 |
    % m. 11
    <g,, g,>8 r8 <d g b>4 <d g b>4 |
  }
  \alternative {
    {
      % m. 12
      <g,, g,>8 r8 <d g b>4 <d g b>4 |
    }
    {
      % m. 13
      <g,, g,>8 r8 <d g b>4 <d g b>4 |
    }
  }

  % m. 14
  <g,, g,>4\sustainOn r8 <d g b>8-5( <d g b>8 <d g b>8)\sustainOff |
  % m. 15
  <g,, g,>4 r8 <d g b>8( <d f! gis>8 <d g a>8) |
  % m. 16
  <fis,, fis,>4 r8 <d fis a>8( <d fis a>8 <d fis a>8) |
  % m. 17
  <d,, d,>4 r8 <dis fis a>8( <dis fis a>8 <dis fis a>8) |
  % m. 18
  <g,, g,>4 r8 <d g b>8( <d g b>8 <d g b>8) |
  % m. 19
  <c,, c,>4 r8 <g c' e'>8-4( <g c' e'>8 <g c' e'>8) |
  % m. 20
  <c, c>4 r8 <g c' e'>8( <g c' e'>8 <g c' ees'>8) |
  % m. 21
  <d,, d,>4 r8 <fis c' d'>8( <fis c' d'>8 <fis c' d'>8) |

  % m. 22
  d,32-4\sustainOn d ees,-5 d e,-4 d f, d
  fis,-3 d g,-5 d gis,-4 d a,-3 d
  bes,-2 d g, d a, d f,-4 d\sustainOff |
  % m. 23
  d,32\sustainOn d ees, d e, d f, d
  fis, d g, d gis, d a, d
  bes, d g, d a, d f, d\sustainOff |
  % m. 24
  f,!32\sustainOn f! ges,-4 f g,-5 f aes,-4 f
  a,-5 f bes,-4 f b,-3 f c-3 f
  des-2 f bes, f c f aes,-3 f\sustainOff |
  % m. 25
  f,32\sustainOn f ges, f g, f aes, f
  a, f bes, f b, f c f
  des f bes, f c f aes, f\sustainOff |
  % m. 26
  aes,32\sustainOn aes aes, aes aes, aes aes, aes
  aes, aes aes, aes aes, aes aes, aes
  aes, aes aes, aes aes, aes aes, aes\sustainOff |
  % m. 27
  ees,32\sustainOn ees ees, ees ees, ees ees, ees
  ees, ees ees, ees ees, ees ees, ees
  ges, ges ges, ges ges, ges ges, ges\sustainOff |
  % m. 28
  g,!32\sustainOn g! g, g g, g g, g
  g, g g, g g, g g, g
  g, g g, g g, g g, g |
  % m. 29
  g,32 g g, g g, g g, g
  g, g g, g g, g g, g
  g, g g, g g, g g, g\sustainOff |

  % m. 30
  <g,, g,>8\sustainOn r8 <d g b>4 <d g b>4\sustainOff |
  % m. 31
  <g,, g,>8 r8 <cis g bes>4 <d g b>4 |
  % m. 32
  <g,, g,>8 r8 <d g b>4 <d g b>4 |
  % m. 33
  <g,, g,>8 r8 <d g b>4 <d g b>4 |
  % m. 34
  <c, c>8 r8 <e g c'>4 <e g c'>4 |
  % m. 35
  <d, d>8 r8 <d g b>4 <d fis a>4 |
  % m. 36
  <g,, g,>8 r8 <d g b>4 <d g b>4 |

  % m. 37
  <g,, g,>4\sustainOn r8 <d g b>8( <d g b>8 <d g b>8)\sustainOff |
  % m. 38
  <d, d>4 r8 <d fis a>8( <d fis a>8 <d fis a>8) |
  % m. 39
  <g,, g,>4 r8 <d g b>8( <d g b>8 <d g b>8) |
  % m. 40
  <d, d>4 r8 <d fis a>8( <d fis a>8 <d fis a>8) |

  % m. 41
  d,32\sustainOn d ees,-4 d e,-5 d f,-4 d
  fis,-3 d g,-5 d gis,-4 d a,-3 d
  bes,-2 d g, d a, d f,-4 d\sustainOff |
  % m. 42
  d,32\sustainOn d ees, d e, d f, d
  fis, d g, d gis, d a, d
  bes, d g, d a, d f, d\sustainOff |
  % m. 43
  d,32\sustainOn d d, d d, d d, d
  d, d d, d d, d d, d
  d, d d, d d, d d, d |
  % m. 44
  d,32 d d, d d, d d, d
  d, d d, d d, d d, d
  d, d d, d d, d d, d\sustainOff |

  % m. 45
  <g,, g,>8\sustainOn r8 <d g b>4 <d g b>4\sustainOff |
  % m. 46
  <g,, g,>8 r8 <cis g bes>4 <d g b>4 |
  % m. 47
  <g,, g,>8 r8 <d g b>4 <d g b>4 |
  % m. 48
  <g,, g,>8 r8 <d g b>4 <d g b>4 |
  % m. 49
  <c, c>8 r8 <e g c'>4 <e g c'>4 |
  % m. 50
  <d, d>8 r8 <d g b>4 <d fis a>4 |
  % m. 51
  <g,, g,>8 r8 <d g b>4 <d g b>4 |

  % m. 52
  <g,, g,>4\sustainOn r8 <d g b>8( <d g b>8 <d g b>8)\sustainOff |
  % m. 53
  <g,, g,>4\sustainOn r8 <d g b>8( <d g b>8 <d g b>8)\sustainOff |
  % m. 54
  <g,, g,>4\sustainOn r8 <d g b>8( <d g b>8 <d g b>8)\sustainOff |
  % m. 55
  <g,, g,>4\sustainOn <d g bes>4-4 <fis a>4-3\fermata\sustainOff |
  % m. 56
  <g,, g,>8\sustainOn r8 <d g b>4 <d g b>4\sustainOff |
  % m. 57
  <g,, g,>8\sustainOn r8 <d g b>4 <d g b>4 |
  % m. 58
  <g, d b>4\arpeggio r4\sustainOff <b,, g, d>8.. <g,, d, b,>32 |
  % m. 59
  <g,, d, g,>2.\fermata |
}

dynamics = {
  % m. 1
  s4\p s4\sf\> s4\! |
  % m. 2
  s4\p s4\sf\> s4\! |
  % m. 3
  s4\f s4^\markup { \italic "cresc." } s4^\markup { \italic "rall." } |
  % m. 4
  s2\sf s4\p |

  \repeat volta 2 {
    % m. 5
    s2.\p^\markup { \italic "molto espressivo" } |
    % m. 6
    s2.\> |
    % m. 7
    s4 s2\< |
    % m. 8
    s2\> s4\! |
    % m. 9
    s4\> s2^\markup { \italic "cresc." } |
    % m. 10
    s4\sf\> s4\! s4^\markup { \italic "dim." } |
    % m. 11
    s2.\p^\markup { \italic "dolce" } |
  }
  \alternative {
    { s2. | }
    { s2.^\markup { \italic "dim." } | }
  }

  % m. 14
  s4\p^\markup { \italic "legg." } s8 s8^\markup { \italic "espress." }\< s8\> s8\! |
  % m. 15
  s4 s8 s8\< s4\! |
  % m. 16
  s4\f\< s8 s8\> s4^\markup { \italic "dim." } |
  % m. 17
  s4\p s8 s8^\markup { \italic "poco rit." }\< s8\> s8\! |
  % m. 18
  s2.^\markup { \italic "a tempo" } |
  % m. 19
  s2.^\markup { \italic "cresc. e accelerando" } |
  % m. 20
  s2\f s4^\markup { \italic "dim." } |
  % m. 21
  s2\p s4^\markup { \italic "rit." } |

  % m. 22
  s2^\markup { \italic "a tempo" }\< s8\sf\> s8\! |
  % m. 23
  s2\< s8\sf\> s8\! |
  % m. 24
  s2\f\< s8\sf\> s8\! |
  % m. 25
  s2\< s8\sf\> s8\! |
  % m. 26
  s2.\ff^\markup { \italic "vibrato" } |
  % m. 27
  s2.^\markup { \italic "dim." } |
  % m. 28
  s4\p s2^\markup { \italic "cresc." } |
  % m. 29
  s4^\markup { \italic "dim." } s2^\markup { \italic "poco rit." } |

  % m. 30
  s2.\p^\markup { \italic "a tempo" } |
  % m. 31
  s2. |
  % m. 32
  s4 s2^\markup { \italic "cresc." } |
  % m. 33
  s2. |
  % m. 34
  s4\f s2^\markup { \italic "dim." } |
  % m. 35
  s2.\pp^\markup { \italic "dolcissimo" } |
  % m. 36
  s2. |

  % m. 37
  s4\p^\markup { \italic "legg." } s8 s8\< s8\> s8\! |
  % m. 38
  s4 s8 s8\< s8\> s8\! |
  % m. 39
  s4 s8 s8\< s8\sf\> s8\! |
  % m. 40
  s4 s8 s8\< s8\> s8\! |

  % m. 41
  s4\p s4\< s8\sf\> s8\! |
  % m. 42
  s2\< s8\sf\> s8\! |
  % m. 43
  s4\sf\> s4\! s4^\markup { \italic "dim." } |
  % m. 44
  s2.^\markup { \italic "rall." } |

  % m. 45
  s2.\p^\markup { \italic "a tempo" } |
  % m. 46
  s2. |
  % m. 47
  s2. |
  % m. 48
  s2. |
  % m. 49
  s2.^\markup { \italic "cresc." } |
  % m. 50
  s4\sf\> s4\! s4^\markup { \italic "dim." } |
  % m. 51
  s2.\p^\markup { \italic "dolce" } |

  % m. 52
  s4 s8 s8\< s8\> s8\! |
  % m. 53
  s4 s8 s8\< s8\> s8\! |
  % m. 54
  s4 s8 s8\< s8\> s8\! |
  % m. 55
  s4\< s4\sf\> s4^\markup { \italic "rall." } |
  % m. 56
  s2.\p^\markup { \italic "a tempo" } |
  % m. 57
  s2.^\markup { \italic "dim. e rit." } |
  % m. 58
  s2\pp s4\ff |
  % m. 59
  s2.^\markup { \italic "energico" } |
}

\score {
  \new PianoStaff <<
    \new Staff = "right" <<
      \new Voice = "rightUpper" \rightUpper
      \new Voice = "rightLower" \rightLower
    >>
    \new Dynamics \dynamics
    \new Staff = "left" \left
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" <<
        \new Voice = "rightUpper" \rightUpper
        \new Voice = "rightLower" \rightLower
      >>
      \new Staff = "left" \left
    >>
  }
  \midi {
    \tempo 4 = 76
  }
}
