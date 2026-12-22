\version "2.26.0"

\header {
  title = "Sonatina in G major, Op. 55 No. 2 — III. Allegretto"
  composer = "Friedrich Kuhlau (1786–1832)"
  tagline = ##f
}

upper = {
  \clef treble
  \key g \major
  \time 2/4
  \tempo "Allegretto"
  \partial 8

  g'16[(\p_\markup { \italic "scherz." } a'] | % m.0
  b'16[\< c'' d'' e''] fis''[ g'' a'' b''\!] | % m.1
  c'''16[\> b'' a'' g''\!] fis''8[\< fis''16 g''\!]) | % m.2
  a''16--[(\> g'' fis'' e''\!] d''[ e'' c'' d''] | % m.3
  b'16[ c'' a' b']) g'8[( g'16 a'] | % m.4
  b'16[\< c'' d'' e''] fis''[ g'' a'' b''\!] | % m.5
  c'''16--[\> b'' d''' c'''] b''[ a'' g'' fis''\!]) | % m.6
  d''8[(\< e''16 fis''] g''[ a'' b'' a''\!] | % m.7
  d'''4.->) d''16[(\p e''] | % m.8
  fis''16[\< g'' a'' b''] c'''--[\> b'' a'' g''\!] | % m.9
  fis''16[ e'' d'' c''] b'[ a' g' a'] | % m.10
  b'16[\< c'' d'' e''] fis''[ g'' a'' b''\!] | % m.11
  c'''16[\> b'' a'' g''\!] fis''8[\< fis''16 g''\!]) | % m.12
  a''16--[(\> g'' fis'' e''\!] d''[ e'' c'' d''] | % m.13
  b'16[ c'' a' b']) g'8[( g'16 a'] | % m.14
  b'16[\< c'' d'' e''] fis''[ g'' a'' b''\!] | % m.15
  c'''16--[\> b'' d''' c'''] b''[ a'' g'' fis''\!]) | % m.16
  d''8-. cis''16[( d''] dis''[ e'' eis'' fis''] | % m.17
  g''8) <d'' b''>8-.\f[ <d'' b''>-. <d'' b''>-.] | % m.18
  <d'' b''>8.[(\f\> a''16] g''[ fis'' e'' d''\!] | % m.19
  cis''16[ d'' e'' d''] c''[ b' a' g'] | % m.20
  fis'8)[ g'8 <fis' a'>8 <g' b'>8] | % m.21
  <fis' a'>8 <d'' c'''>8-.\f[ <d'' c'''>-. <d'' c'''>-.] | % m.22
  <d'' c'''>8.[(\f\> b''16] a''[ g'' fis'' e''\!] | % m.23
  d''16--[\> cis'' d'' e''] d''[ c'' b' a'\!]) | % m.24
  g'8-.--[\< <fis' a'>-.-- <g' b'>-.-- <a' c''>-.--\!] | % m.25
  <g' b'>16-.[\p\< c''( d'' e''] fis''[ g'' a'' b''\!] | % m.26
  c'''4.->\> a''16[ fis''\!] | % m.27
  d''4.--)\p cis''16[( e''] | % m.28
  d''8-.) cis''16[( e''] d''8-.) cis''16[( e''] | % m.29
  d''16-.) d''16[(\< e'' fis''] g''[ a'' bes'' g''\!] | % m.30
  d'''4.->\> bes''16[ g''\!] | % m.31
  d''4.--) cis''16[( es''] | % m.32
  d''8-.) c''16[( es''] d''8-.) c''16[( es''] | % m.33
  d''16-.) d''16[(\< e'' fis''] g''[ a'' bes'' g''\!] | % m.34
  d'''4.->\> a''16[ f''\!] | % m.35
  d''4.--) d''8( | % m.36
  bes''4.->\> g''16[ e''\!] | % m.37
  cis''4.--) cis''8( | % m.38
  f''4.->\> d''16[ a'\!] | % m.39
  d''4.->\> a'16[ fis'\!]) | % m.40
  g'8-.[\f a''->(~] a''16[ g'' f'' e''] | % m.41
  d''16[ f'' e'' d''] c''[ bes' a' gis']) | % m.42
  a'8-.[\f a''->(~] a''16[ g'' f'' e''] | % m.43
  d''16[ f'' e'' d''] c''[ bes' a' gis']) | % m.44
  a'8-.\p r8 a''8-. r8 | % m.45
  a'''8-. r8 r8 a'8( | % m.46
  fis''4.->^\markup { \italic "a tempo." }_\markup { \italic "dolce." } d''8 | % m.47
  a'4.-- d''8) | % m.48
  \acciaccatura { fis''8 } e''8-.[ dis''-. e''-. a''-.] | % m.49
  d''4.--(\< d'''8\! | % m.50
  <g'' cis'''>8--\> r8 <fis'' d'''>8-.\!) r8 | % m.51
  <e'' g''>8-- r8 <d'' fis''>8-. r8 | % m.52
  <cis'' e''>4->(~ <cis'' e''>16)[ a'( gis' a'] | % m.53
  ais'16[\< b' bis' cis''] d''[ dis'' e'' eis''\!] | % m.54
  fis''4.->\mf d''8 | % m.55
  a''4.->_\markup { \italic "cresc." } fis''8 | % m.56
  e''4.-> b'8 | % m.57
  g''4->) r8 g''16[( a''] | % m.58
  b''16->[\> a'' g'' fis''] e''[ d'' cis'' b'\!]) | % m.59
  a'8-. gis'16[(\p a'] ais'[ b' bis' cis''] | % m.60
  d''16-.) b'16[( ais' b'] c''[\< cis'' d'' e''\!] | % m.61
  fis''16[\< g'' a'' b''] cis'''[ d''' e''' eis'''\!] | % m.62
  fis'''4.->_\markup { \italic "dolce." } d'''8 | % m.63
  a''4.-> d'''8) | % m.64
  \acciaccatura { fis'''8 } e'''8-.[ dis'''-. e'''-. a'''-.] | % m.65
  d'''4.--(\< d'''8\! | % m.66
  <g'' cis'''>8--\> r8 <fis'' d'''>8-.\!) r8 | % m.67
  <e'' g''>8-- r8 <d'' fis''>8-. r8 | % m.68
  <cis'' e''>4->(~ <cis'' e''>16)[\p a'( gis' a'] | % m.69
  ais'16[\< b' bis' cis''] d''[ dis'' e'' eis''\!] | % m.70
  fis''4.->\mf d''8 | % m.71
  a''4.->_\markup { \italic "cresc." } fis''8 | % m.72
  e''4.-> b'8 | % m.73
  g''4->) r4 | % m.74
  r4 r8\fermata g''16[( a''] | % m.75
  b''16->[\> a'' g'' fis''] e''[ d'' cis'' b'\!]) | % m.76
  a'8 gis'16[(\p a'] ais'[ b' bis' cis''] | % m.77
  d''16-.) b'16[( ais' b'] c''[_\markup { \italic "cresc." } cis'' d'' e''] | % m.78
  fis''16[\< g'' a'' b''] cis'''[ d''' e''' fis'''\!] | % m.79
  a'''16->[\f g''' fis''' e'''] d'''[ cis''' b'' a''] | % m.80
  g''16[_\markup { \italic "dim." } fis'' e'' d''] cis''[ b' a' g']) | % m.81
  fis'4\p r8 d''8( | % m.82
  e'4--) r8 b''8( | % m.83
  d''4--) r8 a''8( | % m.84
  cis''4--) r8 a''8( | % m.85
  d''4--) r8 d''16[( e''] | % m.86
  fis''16[_\markup { \italic "cresc." } g'' a'' b''] cis'''[ d''' e''' fis'''] | % m.87
  a'''16->[\f g''' fis''' e'''] d'''[ cis''' b'' a''] | % m.88
  g''16[_\markup { \italic "dim." } fis'' e'' d''] cis''[ b' a' g']) | % m.89
  fis'4\p r8 d''8( | % m.90
  e'4--) r8 b''8( | % m.91
  d''4--) r8 a''8( | % m.92
  cis''4--) r8 a''8( | % m.93
  d''4--) r8 a''8( | % m.94
  cis''4--) r8 a''8( | % m.95
  d''4--_\markup { \italic "dim." }) r8 a''8( | % m.96
  cis''4--) r8 a''8( | % m.97
  d''4--) r8 d''8( | % m.98
  fis''4--_\markup { \italic "cresc. e rit." }) r8 d''8( | % m.99
  a''4--) r8 d''8( | % m.100
  c'''4.->\fermata) g'16[(\p^\markup { \italic "a tempo." } a'] | % m.101
  b'16[\< c'' d'' e''] fis''[ g'' a'' b''\!] | % m.102
  c'''16[\> b'' a'' g''\!] fis''8[\< fis''16 g''\!]) | % m.103
  a''16--[(\> g'' fis'' e''\!] d''[ e'' c'' d''] | % m.104
  b'16[ c'' a' b']) g'8[( g'16 a'] | % m.105
  b'16[\< c'' d'' e''] fis''[ g'' a'' b''\!] | % m.106
  c'''16--[\> b'' d''' c'''] b''[ a'' g'' fis''\!]) | % m.107
  d''8[(\< e''16 fis''] g''[ a'' b'' a''\!] | % m.108
  d'''4.--) d''16[(\p e''] | % m.109
  fis''16[_\markup { \italic "cresc." } g'' a'' b''] c'''--[ b'' a'' g''] | % m.110
  fis''16[ e'' d'' c''] b'[ a' g' a'] | % m.111
  b'16[\f\< c'' d'' e''] fis''[ g'' a'' b''\!] | % m.112
  c'''16->[\> b'' a'' g''\!] fis''8[\< fis''16 g''\!]) | % m.113
  a''16->[(\> g'' fis'' e''\!] d''[ e'' c'' d''] | % m.114
  b'16[ c'' a' b']) g'8-. r8 | % m.115
  d'''16--[(\p c''' b'' a''] g''[ a'' f'' g''] | % m.116
  e''16[ f'' d'' e'']) c''8-. r8 | % m.117
  b''16--[( a'' gis'' f''] e''[ f'' d'' e''] | % m.118
  c''16[ d'' b' c'']) a'8-. r8 | % m.119
  a''16--[(\mf g'' fis'' e''] d''[_\markup { \italic "cresc." } e'' c'' d''] | % m.120
  b'16[ g'' d'' b'] a'[ e'' c'' a'] | % m.121
  g'8[\f) e'''16( d'''] c'''[ b'' a'' g''] | % m.122
  fis''16[ e'' d'' cis''] e''[ d'' c'' a']) | % m.123
  g'4 r8 d''16[( e''] | % m.124
  fis''16[\< g'' a'' b''] c'''[ d''' e''' fis'''\!] | % m.125
  g'''4) r8 d'16[( e'] | % m.126
  fis'16[\< g' a' b'] c''[ d'' e'' fis''\!]) | % m.127
  g''4-. <b' d'' g''>4-> | % m.128
  \partial 4. <b' d'' g''>4-.-> r8 \bar "|." | % m.129
}

lower = {
  \clef bass
  \key g \major
  \time 2/4
  \partial 8

  r8 | % m.0
  g8[\pp d' b d'] | % m.1
  a8[_\markup { \italic "legato." } d' c' d'] | % m.2
  fis8[ d' a d'] | % m.3
  g8[ d' b d'] | % m.4
  g8[ d' b d'] \clef treble | % m.5
  c'8[ g' e' g'] | % m.6
  d'8[ <g' b'> d' <fis' a'>] | % m.7
  d'16[ a' fis' a'] d'8 r8 | % m.8
  R2 | % m.9
  R2 \clef bass | % m.10
  g8[\pp d' b d'] | % m.11
  a8[_\markup { \italic "legato." } d' c' d'] | % m.12
  fis8[ d' a d'] | % m.13
  g8[ d' b d'] | % m.14
  g8[ d' b d'] \clef treble | % m.15
  c'8[ g' e' g'] | % m.16
  d'8[ a' fis' a'] | % m.17
  <g' b'>8[ <g' b'> <g' b'> <g' b'>] | % m.18
  <g' b'>4 r4 | % m.19
  R2 \clef bass | % m.20
  c'16[( d' b d'] a[ d' g d']) | % m.21
  d8 \clef treble <fis' a'>8[ <fis' a'> <fis' a'>] | % m.22
  <fis' a'>4-- r4 | % m.23
  R2 \clef bass | % m.24
  b16--[( d' a-- d'] g--[ d' fis-- d']) | % m.25
  g8-- r8 r4 \clef treble | % m.26
  r8 <d' fis'>8-.[ \p <d' fis'>-.] r8 | % m.27
  r8 <d' g'>8-.[ <d' g'>-.] r8 | % m.28
  <d' g'>8-. r8 <d' g'>8-. r8 | % m.29
  <d' g'>8-. r8 r4 | % m.30
  r8 <es' g'>8-.[ \p <es' g'>-.] r8 | % m.31
  r8 <es' g'>8-.[ <es' g'>-.] r8 | % m.32
  <es' g'>8-. r8 <es' g'>8-. r8 | % m.33
  <es' g'>8-. r8 r4 | % m.34
  r8 <d' f'>8-.[ <d' f'>-. <d' f'>-.] | % m.35
  r8 <d' f'>8-.[ <d' f'>-. <d' f'>-.] | % m.36
  r8 <e' g'>8-.[ <e' g'>-. <e' g'>-.] | % m.37
  r8 <e' g'>8-.[ <e' g'>-. <e' g'>-.] | % m.38
  r8 <d' f'>8-.[ <d' f'>-. <d' f'>-.] | % m.39
  r8 <d' f'>8-.[ <d' f'>-. <d' f'>-.] \clef bass | % m.40
  g16[(\mf d' cis' d'] g[ d' b d']) | % m.41
  g16[_\markup { \italic "legato." } f' d' f'] g[ f' d' f'] | % m.42
  g16[( d' cis' d'] g[ d' b d']) | % m.43
  g16[ f' d' f'] g[ f' d' f'] | % m.44
  g16[\pp d' cis' d'] g[_\markup { \italic "rit." } d' b d'] | % m.45
  g16[( d' cis' d'] g8-.) r8 | % m.46
  d8[\p a d' a] | % m.47
  fis8[_\markup { \italic "legato." } a d' a] | % m.48
  \grace s8 g8[ a cis' a] | % m.49
  fis8[ a d' a] | % m.50
  e8--[ a d a] | % m.51
  cis8--[ a d a] | % m.52
  a,8--[( a-.] a-.) r8 | % m.53
  R2 | % m.54
  d8--[\p a d' a] | % m.55
  fis8--[ a d' a] | % m.56
  g8--[ b e' b] | % m.57
  e8--[(\f b e'-.]) r8 | % m.58
  R2 | % m.59
  r8 <a e' g'>8-.[ <a e' g'>-. <a e' g'>-.] | % m.60
  <d' fis'>8-. r8 r4 | % m.61
  R2 | % m.62
  d8[\p a d' a] | % m.63
  fis8[_\markup { \italic "legato." } a d' a] | % m.64
  \grace s8 g8[ a cis' a] | % m.65
  fis8[ a d' a] | % m.66
  e8--[ a d a] | % m.67
  cis8--[ a d a] | % m.68
  a,8--[( a-.] a-.) r8 | % m.69
  R2 | % m.70
  d8--[\p a d' a] | % m.71
  fis8--[ a d' a] | % m.72
  g8--[ b e' b] | % m.73
  e8--[(\f b e'-.]) r8 | % m.74
  r4 r8\fermata r8 | % m.75
  R2 | % m.76
  r8 <a e' g'>8-.[ <a e' g'>-. <a e' g'>-.] | % m.77
  <d' fis'>8-. r8 r4 | % m.78
  R2 | % m.79
  <a e'>2~\f | % m.80
  <a e'>2 | % m.81
  r8 <a d'>8-.[ <a d'>-.] r8 | % m.82
  r8 <g d'>8-.[ <g d'>-.] r8 | % m.83
  r8 <a fis'>8-.[ <a fis'>-.] r8 | % m.84
  r8 <a e' g'>8-.[ <a e' g'>-.] r8 | % m.85
  r8 <d' fis'>8-.[ <d' fis'>-.] r8 | % m.86
  R2 | % m.87
  <a e'>2~\f | % m.88
  <a e'>2 | % m.89
  r8 <a d'>8-.[ <a d'>-.] r8 | % m.90
  r8 <g d'>8-.[ <g d'>-.] r8 | % m.91
  r8 <a fis'>8-.[ <a fis'>-.] r8 | % m.92
  r8 <a e' g'>8-.[ <a e' g'>-.] r8 | % m.93
  r8 <d' fis'>8-.[ <d' fis'>-.] r8 | % m.94
  r8 <a e' g'>8-.[ <a e' g'>-.] r8 | % m.95
  r8 <d' fis'>8-.[ <d' fis'>-.] r8 | % m.96
  r8 <a e' g'>8-.[ <a e' g'>-.] r8 | % m.97
  r8 <d' fis'>8-.[ <d' fis'>-.] r8 \clef treble | % m.98
  r8 <c' d' fis'>8--[ <c' d' fis'>--] r8 | % m.99
  r8 <c' d' fis'>8--[ <c' d' fis'>--] r8 | % m.100
  r8 <c' d' fis'>8--[ <c' d' fis'>--\fermata] r8 \clef bass | % m.101
  g8[\pp d' b d'] | % m.102
  a8[_\markup { \italic "legato." } d' c' d'] | % m.103
  fis8[ d' a d'] | % m.104
  g8[ d' b d'] | % m.105
  g8[ d' b d'] \clef treble | % m.106
  c'8[ g' e' g'] | % m.107
  d'8[ <g' b'> d' <fis' a'>] | % m.108
  d'16[ a' fis' a'] d'8 r8 | % m.109
  R2 | % m.110
  R2 \clef bass | % m.111
  g8[\mf d' b d'] | % m.112
  a8[_\markup { \italic "legato." } d' c' d'] | % m.113
  fis8[ d' a d'] | % m.114
  g8[ d' b d'] | % m.115
  b8[\pp g' d' g'] | % m.116
  c'8[ g' e' g'] | % m.117
  gis8[ e' b e'] | % m.118
  a8[ e' c' e'] | % m.119
  fis8[\p d' a d'] | % m.120
  g8 r8 <c' e'>8 r8 | % m.121
  d'4 r4 | % m.122
  <d d'>2(\sf | % m.123
  <g b>4) r4 \clef treble | % m.124
  <c' fis'>2(\sf | % m.125
  <d' g'>4) r4 \clef bass | % m.126
  <d c'>2(\sf | % m.127
  <g b>4) d4 | % m.128
  \partial 4. g,4-. r8 \bar "|." | % m.129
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
    \tempo 4 = 112
  }
}
