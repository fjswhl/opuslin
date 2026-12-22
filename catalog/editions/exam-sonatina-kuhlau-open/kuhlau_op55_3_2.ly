\version "2.26.0"

\header {
  title = "Sonatina in C major, Op. 55 No. 3 — II. Allegretto grazioso"
  composer = "Friedrich Kuhlau (1786–1832)"
  tagline = ##f
}

upper = {
  \clef treble
  \key c \major
  \time 2/4
  \tempo "Allegretto grazioso"
  \partial 8

  fis''16[(\p g''] | % m.0
  a''8-.->)[ g''-. f''!-. e''-.] | % m.1
  cis''4->( d''8-.) e''16[( f''] | % m.2
  g''8-.->)[ f''-. e''-. d''-.] | % m.3
  c''16[( b' a' b'] e''8-.) b''16[( c'''] | % m.4
  d'''8-.->)[ c'''-. b''-. a''-.] | % m.5
  \grace { a''16[( b''] } c'''8-.->)[ b''-. a''-. g''-.] | % m.6
  fis''16[(\< g'' a'' g''] d''[ e'' f''! d''\!]) | % m.7
  g''8-.\p fis''16[(\< g''] fis''[ g'' fis'' g''\!]) | % m.8
  a''8-.->[ g''-. f''!-. e''-.] | % m.9
  cis''4->( d''8-.) e''16[( f''] | % m.10
  g''8-.->)[ f''-. e''-. d''-.] | % m.11
  c''16[( b' a' b'] e''8-.) c'''16[(\mf d'''] | % m.12
  e'''16[\> d''' c''' b''] a''[ g'' f'' e''\!]) | % m.13
  d''16[( gis'' a'' g''!] f''[ e'' d'' c'']) | % m.14
  b'8-.\p[ <b' g''>-. <b' g''>-. <b' g''>-.] | % m.15
  c''8-. g'16[(\< a'] b'[ c'' d'' e''\!]) | % m.16

  \repeat volta 2 {
    f''8-.->[\p g''16( f''] e''8-.)[ f''16( e''] | % m.17
    d''8-.)[ e''16( d''] c''8-.)[ d''16( c''] | % m.18
    b'8-.)[ b'-. b'-. b'-.] | % m.19
    d''16--[( c'' b' c''] e''8-.) bes''16[( a''] | % m.20
    g''8-.->)[ a''16( g''] f''8-.)[ g''16( f''] | % m.21
    e''8-.)[ f''16( e''] d''8-.)[ e''16( d''] | % m.22
    cis''8-.)[ cis''-. cis''-. cis''-.] | % m.23
    e''16--[( d'' cis'' d''] f''8-.\mf) a'''16[( g'''] | % m.24
    f'''8-.) r8 r8 f'''16[( e'''] | % m.25
    d'''8-.) r8 r8 d'''16[( c'''] | % m.26
    b''8-.) r8_\markup { \italic "dim." } r8 b''16[( a''] | % m.27
    g''8-.) r8 r8 fis''16[(\p g''] | % m.28
    a''8-.->)[ g''-. f''!-. e''-.] | % m.29
    cis''4->( d''8-.) e''16[( f''] | % m.30
    g''8-.->)[ f''-. e''-. d''-.] | % m.31
    c''16[( b' a' b'] e''8-.) c'''16[(\mf d'''] | % m.32
    e'''16->[\> d''' c''' b''] a''[ g'' f'' e''\!]) | % m.33
    d''16[( gis'' a'' g''!] f''[ e'' d'' c'']) | % m.34
    b'8-.\p[ <b' g''>-. <b' g''>-. <b' g''>-.] | % m.35
  }
  \alternative {
    {
      c''8-. g'16[(\< a'] b'[ c'' d'' e''\!]) | % m.36a
    }
    {
      c''8-.[ c''-. c''-. c''-.] | % m.36b
    }
  }

  e''16--[(\p d'' cis'' d''] a''8-.[ e''-.]) | % m.37
  c'''4.->( a''8-.) | % m.38
  \acciaccatura { b''8 } a''8-.[ gis''-. a''-. c'''-.] | % m.39
  e''4.-- e''8-. | % m.40
  e''16--[( d'' cis'' d''] a''8-.[ a''-.]) | % m.41
  a''8-. g''4->( f''8) | % m.42
  e''8-.[ e''-.] e''16--[( d'' c'' d'']) | % m.43
  e''4.-> e''8-. | % m.44
  e''16--[( d'' cis'' d''] a''8-.[ c'''-.]) | % m.45
  e'''4.->( e''8-.) | % m.46
  e''16--[( d'' cis'' d'']_\markup { \italic "smorz." } a''8-.[ c'''-.]) | % m.47
  e'''2--~( | % m.48
  e'''4. e''8-.) | % m.49
  e''16--[(\p d'' cis'' d''] a''8-.[ e''-.]) | % m.50
  c'''4.->( a''8-.) | % m.51
  \acciaccatura { b''8 } a''8-.[ gis''-. a''-. c'''-.] | % m.52
  e''4.-- e''8-. | % m.53
  e''16--[( d'' cis'' d''] a''8-.[ c'''-.]) | % m.54
  e'''4.->( c'''16[ a'']) | % m.55
  f''8-.[ f''-.] b''8-.[ b''16( c''']) | % m.56
  a''8-.[\mf\> a''16--( c'''] b''[ a'' g'' f''\!]) | % m.57
  e''8-.[ <d'' e''>-. <d'' e''>-. <d'' e''>-.] | % m.58
  <c'' e''>8-. a'16--[(\< c''] b'[ a' g' f'\!]) | % m.59
  e'8-.[ <d' e'>-. <d' e'>-. <d' e'>-.] | % m.60
  <c' e'>8-. a16[( b] c'[ d' e' fis'] | % m.61
  gis'16[_\markup { \italic "cresc." } a' b' c''] d''[ e'' fis'' gis''] | % m.62
  a''16[ e'' fis'' gis''] a''[ b'' c''' a'']) | % m.63
  e'''2->(\f\>~ | % m.64
  e'''4. e''8-.\!\p) | % m.65
  e''16--[( d'' cis'' d''] a''8-.[ e''-.]) | % m.66
  c'''4.->( a''8-.) | % m.67
  \acciaccatura { b''8 } a''8-.[ gis''-. a''-. c'''-.] | % m.68
  e''4.-- e''8-. | % m.69
  e''16--[( d'' cis'' d''] a''8-.[ c'''-.]) | % m.70
  e'''4.->( c'''16[ a'']) | % m.71
  f''8-.[ f''-.] b''8-.[ b''16( c''']) | % m.72
  a''8-.[\f\> a''16--( c'''] b''[ a'' g'' f''\!]) | % m.73
  e''8-.[ <d'' e''>-. <d'' e''>-. <d'' e''>-.] | % m.74
  <c'' e''>8-. c'''16--[( e'''] d'''[ c''' b'' a'']) | % m.75
  g''8-.[ <f'' g''>-. <f'' g''>-. <f'' g''>-.] | % m.76
  <e'' g''>8-.[\f e'''16--( g'''] f'''[ e''' d''' c'''] | % m.77
  b''16[ a'' g'' f''] e''[ d'' c'' b'] | % m.78
  c''16[_\markup { \italic "dim." } e'' d'' c''] b'[ a' g' fis']) | % m.79
  g'8[ g'16( a'] b'8)[ b'16( c''] | % m.80
  d''8-.)[ d''16( e''] f''8-.\fermata) fis''16[(\p g''] | % m.81
  a''8-.->)[ g''-. f''!-. e''-.] | % m.82
  cis''4->( d''8-.) e''16[( f''] | % m.83
  g''8-.->)[ f''-. e''-. d''-.] | % m.84
  c''16[( b' a' b'] e''8-.) b''16[( c'''] | % m.85
  d'''8-.->)[ c'''-. b''-. a''-.] | % m.86
  \grace { a''16[( b''] } c'''8-.->)[ b''-. a''-. g''-.] | % m.87
  fis''16[(\< g'' a'' g''] d''[ e'' f''! d''\!]) | % m.88
  g''8-.\p fis''16[(\< g''] fis''[ g'' fis'' g''\!]) | % m.89
  a''8-.->[ g''-. f''!-. e''-.] | % m.90
  cis''4->( d''8-.) e''16[( f''] | % m.91
  g''8-.->)[ f''-. e''-. d''-.] | % m.92
  c''16[( b' a' b'] e''8-.) c'''16[(\f d'''] | % m.93
  e'''16->[\> d''' c''' b''] a''[ g'' f'' e''\!]) | % m.94
  d''16[( gis'' a'' g''!] f''[ e'' d'' c'']) | % m.95
  b'8-.\p[ <b' g''>-. <b' g''>-. <b' g''>-.] | % m.96
  c''8-. g'16[(\< a'] b'[ c'' d'' e''\!]) | % m.97
  f''8-.->[\p g''16( f''] e''8-.)[ f''16( e''] | % m.98
  d''8-.)[ e''16( d''] c''8-.)[ d''16( c''] | % m.99
  b'8-.)[ b'-. b'-. b'-.] | % m.100
  d''16--[( c'' b' c''] e''8-.) bes''16[( a''] | % m.101
  g''8-.->)[ a''16( g''] f''8-.)[ g''16( f''] | % m.102
  e''8-.)[ f''16( e''] d''8-.)[ e''16( d''] | % m.103
  cis''8-.)[ cis''-. cis''-. cis''-.] | % m.104
  e''16--[( d'' cis'' d''] f''8-.\mf) a'''16[( g'''] | % m.105
  f'''8-.) r8 r8 f'''16[( e'''] | % m.106
  d'''8-.) r8 r8 d'''16[( c'''] | % m.107
  b''8-.) r8_\markup { \italic "dim." } r8 b''16[( a''] | % m.108
  g''8-.) r8 r8 fis''16[(\p g''] | % m.109
  a''8-.->)[ g''-. f''!-. e''-.] | % m.110
  cis''4->( d''8-.) e''16[( f''] | % m.111
  g''8-.->)[ f''-. e''-. d''-.] | % m.112
  c''16[( b' a' b'] e''8-.) c'''16[(\mf d'''] | % m.113
  e'''16->[\> d''' c''' b''] a''[ g'' f'' e''\!]) | % m.114
  d''16[( gis'' a'' g''!] f''[ e'' d'' c'']) | % m.115
  b'8-.\p[ <b' g''>-. <b' g''>-. <b' g''>-.] | % m.116
  c''8-.[ c''16( e''] d''[_\markup { \italic "cresc." } c'' b' a']) | % m.117
  g'8-.[ <f' g'>-. <f' g'>-. <f' g'>-.] | % m.118
  <e' g'>8-.[\f g'16( a'] b'[ c'' d'' e''] | % m.119
  f''16[ cis'' d'' e''] f''[ g'' a'' b'']) | % m.120
  \partial 4. c'''!8-.\sf r8 r8 \bar "|." | % m.121
}

lower = {
  \clef bass
  \key c \major
  \time 2/4
  \partial 8

  r8 | % m.0
  r8 \clef treble <c' e'>8-.[ <d' f'>-. <e' g'>-.] | % m.1
  <f' a'>4.-- r8 | % m.2
  r8 \clef bass <g b f'>8-.[ <g b f'>-. <g b f'>-.] | % m.3
  <c' e'>4-- r4 | % m.4
  R2 \clef treble | % m.5
  \grace { a'16[( b'] } c''8-.->)[ b'-. a'-. g'-.] | % m.6
  g'8-. r8 <b f' g'>4->( | % m.7
  <e' g'>8-.) r8 r4 | % m.8
  r8 <c' e'>8-.[ <d' f'>-. <e' g'>-.] | % m.9
  <f' a'>4.-- r8 | % m.10
  r8 \clef bass <g b f'>8-.[ <g b f'>-. <g b f'>-.] | % m.11
  <c' e'>4-- r4 | % m.12
  r8 <d f>8-.[ <e g>-. <f a>-.] | % m.13
  <f a>8-.[ <f a>-. <f a>-.] r8 | % m.14
  r8 <g d' f'>8-.[ <g d' f'>-. <g d' f'>-.] | % m.15
  <c' e'>4-. r4 | % m.16

  \repeat volta 2 {
    <g b>8-.-> r8 <g a c'>8-. r8 | % m.17
    <g b d'>8-. r8 <g c' e'>8-. r8 | % m.18
    <g d' f'>8-.[ <g d' f'>-. <g d' f'>-. <g d' f'>-.] | % m.19
    <c' e'>4-- r4 | % m.20
    <a cis'>8-.-> r8 <a b d'>8-. r8 | % m.21
    <a cis' e'>8-. r8 <a d' f'>8-. r8 | % m.22
    <a e' g'>8-.[ <a e' g'>-. <a e' g'>-. <a e' g'>-.] | % m.23
    <d' f'>4-- r4 | % m.24
    r8 <g b d' f'>8-.[ <g b d' f'>-.] r8 | % m.25
    r8 <g b d' f'>8-.[ <g b d' f'>-.] r8 | % m.26
    r8 <g b d' f'>8-.[ <g b d' f'>-.] r8 | % m.27
    r8 <g b d' f'>8-.[ <g b d' f'>-.] r8 | % m.28
    r8 \clef treble <c' e'>8-.[ <d' f'>-. <e' g'>-.] | % m.29
    <f' a'>4.-- r8 | % m.30
    r8 \clef bass <g b f'>8-.[ <g b f'>-. <g b f'>-.] | % m.31
    <c' e'>4-- r4 | % m.32
    r8 <d f>8-.[ <e g>-. <f a>-.] | % m.33
    <f a>8-.[ <f a>-. <f a>-.] r8 | % m.34
    r8 <g d' f'>8-.[ <g d' f'>-. <g d' f'>-.] | % m.35
  }
  \alternative {
    {
      <c' e'>4-. r4 | % m.36a
    }
    {
      <c' e'>4-. r4 | % m.36b
    }
  }

  <a c'>8[\pp e' <a c'> e'] | % m.37
  <a c'>8[_\markup { \italic "legato." } e' <a c'> e'] | % m.38
  \grace s8 <a c'>8[ e' <a c'> e'] | % m.39
  <a c'>8[ e' <a c'> e'] | % m.40
  <b d'>8[ e' <b d'> e'] \clef treble | % m.41
  <g b>8[ d' <g b> d'] | % m.42
  a8[ c' b d'] | % m.43
  <gis b e'>2->( | % m.44
  << { \voiceOne <c' e'>4) <d' f'>4( } \new Voice { \voiceTwo a2 } >> \oneVoice | % m.45
  <gis b e'>2->)( | % m.46
  << { \voiceOne <c' e'>4) <d' f'>4( } \new Voice { \voiceTwo a2 } >> \oneVoice | % m.47
  <gis b e'>2~)( | % m.48
  <gis b e'>4.) r8 \clef bass | % m.49
  <a c'>8[\pp e' <a c'> e'] | % m.50
  <a c'>8[_\markup { \italic "legato." } e' <a c'> e'] | % m.51
  \grace s8 <a c'>8[ e' <a c'> e'] | % m.52
  <a c'>8[ e' <gis d'> e'] | % m.53
  <a c'>8[ e' <a c'> e'] | % m.54
  <a c'>8[ e'] \clef treble <a c'>8[ e'] | % m.55
  <a d'>8[( f'] <gis b>[ e']) | % m.56
  <a' c''>8-. r8 r4 | % m.57
  r8 gis'16[( a'] b'[ e' fis' gis'] | % m.58
  a'8-.) r8 r4 \clef bass | % m.59
  r8 gis16[( a] b[ e fis gis] | % m.60
  a8-.) r8 r4 | % m.61
  R2 | % m.62
  r8 <c' e'>8-.[ <c' e'>-. <c' e'>-.] | % m.63
  <a c' e'>2->( | % m.64
  <gis b e'>4.) r8 | % m.65
  <a c'>8[\pp e' <a c'> e'] | % m.66
  <a c'>8[_\markup { \italic "legato." } e' <a c'> e'] | % m.67
  \grace s8 <a c'>8[ e' <a c'> e'] | % m.68
  <a c'>8[ e' <gis d'> e'] | % m.69
  <a c'>8[ e' <a c'> e'] | % m.70
  <a c'>8[ e'] \clef treble <a c'>8[ e'] | % m.71
  <a d'>8[( f'] <gis b>[ e']) | % m.72
  <a' c''>8-. r8 r4 | % m.73
  r8 gis'16[( a'] b'[ e' fis' gis'] | % m.74
  a'8-.) r8 r4 | % m.75
  r8 b'16[( c''] d''[ g'! a' b'] | % m.76
  c''8-.) r8 r4 \clef bass | % m.77
  <g d' f'>2->( | % m.78
  <g c' e'>2) | % m.79
  <g b d' f'>8-. r8 <g b d' f'>8-. r8 | % m.80
  <g b d' f'>8-. r8 <g b d' f'>8-.\fermata r8 | % m.81
  r8 \clef treble <c' e'>8-.[ <d' f'>-. <e' g'>-.] | % m.82
  <f' a'>4.-- r8 | % m.83
  r8 \clef bass <g b f'>8-.[ <g b f'>-. <g b f'>-.] | % m.84
  <c' e'>4-- r4 | % m.85
  R2 \clef treble | % m.86
  \grace { a'16[( b'] } c''8-.->)[ b'-. a'-. g'-.] | % m.87
  g'8-. r8 <b f' g'>4->( | % m.88
  <e' g'>8-.) r8 r4 | % m.89
  r8 <c' e'>8-.[ <d' f'>-. <e' g'>-.] | % m.90
  <f' a'>4.-- r8 | % m.91
  r8 \clef bass <g b f'>8-.[ <g b f'>-. <g b f'>-.] | % m.92
  <c' e'>4-- r4 | % m.93
  r8 <d f>8-.[ <e g>-. <f a>-.] | % m.94
  <f a>8-.[ <f a>-. <f a>-.] r8 | % m.95
  r8 <g d' f'>8-.[ <g d' f'>-. <g d' f'>-.] | % m.96
  <c' e'>4-. r4 | % m.97
  <g b>8-.-> r8 <g a c'>8-. r8 | % m.98
  <g b d'>8-. r8 <g c' e'>8-. r8 | % m.99
  <g d' f'>8-.[ <g d' f'>-. <g d' f'>-. <g d' f'>-.] | % m.100
  <c' e'>4-- r4 | % m.101
  <a cis'>8-.-> r8 <a b d'>8-. r8 | % m.102
  <a cis' e'>8-. r8 <a d' f'>8-. r8 | % m.103
  <a e' g'>8-.[ <a e' g'>-. <a e' g'>-. <a e' g'>-.] | % m.104
  <d' f'>4-- r4 | % m.105
  r8 <g b d' f'>8-.[ <g b d' f'>-.] r8 | % m.106
  r8 <g b d' f'>8-.[ <g b d' f'>-.] r8 | % m.107
  r8 <g b d' f'>8-.[ <g b d' f'>-.] r8 | % m.108
  r8 <g b d' f'>8-.[ <g b d' f'>-.] r8 | % m.109
  r8 \clef treble <c' e'>8-.[ <d' f'>-. <e' g'>-.] | % m.110
  <f' a'>4.-- r8 | % m.111
  r8 \clef bass <g b f'>8-.[ <g b f'>-. <g b f'>-.] | % m.112
  <c' e'>4-- r4 | % m.113
  r8 <d f>8-.[ <e g>-. <f a>-.] | % m.114
  <f a>8-.[ <f a>-. <f a>-.] r8 | % m.115
  r8 <g d' f'>8-.[ <g d' f'>-. <g d' f'>-.] | % m.116
  <c' e'>4-. r4 | % m.117
  r8 b,16[( c] d[ g, a, b,] | % m.118
  c8-.) r8 r4 | % m.119
  r8 <g d' f'>8-.[ <g d' f'>-. <g d' f'>-.] | % m.120
  \partial 4. <c' e'>8-. r8 r8 \bar "|." | % m.121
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
    \tempo 4 = 108
  }
}
