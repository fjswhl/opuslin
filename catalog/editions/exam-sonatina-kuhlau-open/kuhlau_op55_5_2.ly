\version "2.26.0"

\header {
  title = "Sonatina in D major, Op. 55 No. 5 — II. Vivace assai"
  composer = "Friedrich Kuhlau (1786–1832)"
  tagline = ##f
}

upper = {
  \clef treble
  \key d \major
  \time 6/8
  \tempo "Vivace assai"

  \partial 8
  \tuplet 3/2 { a'16[( b'16 cis''16)] } | % m.0
  d''4 d''8 \acciaccatura { e''8 } d''8[( cis''8 d''8)] | % m.1
  fis''4.\>( fis''8\!)[ e''16 d''16 cis''16 b'16] | % m.2
  a'4 a'8 b'16[ a'16 g'16 fis'16 e'16 d'16] | % m.3
  \acciaccatura { e'8 } d'8[( cis'8) cis'8] cis'4 a'32[ b'32 cis''32 d''32] | % m.4
  e''4 e''8 \acciaccatura { fis''8 } e''8[( dis''8 e''8)] | % m.5
  a''4.\> g''16[ fis''16 e''16 d''16 cis''16 b'16\!] | % m.6
  a'4 a'8 cis''16[ b'16 a'16 g'16 fis'16 e'16] | % m.7
  \acciaccatura { fis'8 } e'8[( d'8) d'8] d'4 d'8 | % m.8
  cis'16[ d'16 e'16 fis'16 g'16 a'16] b'4\>( g'8\!) | % m.9
  gis'16[ a'16 b'16 cis''16 d''16 e''16] fis''4\>( d''8\!) | % m.10
  cis''16[ d''16 e''16 fis''16 g''16 a''16] b''4\>( g''8\!) | % m.11
  gis''16[ a''16 b''16 cis'''16 d'''16 e'''16] fis'''4\>( e'''16[ d'''16\!]) | % m.12
  cis'''8[( b''8) b''8] \acciaccatura { cis'''8 } b''8[( ais''8 b''8)] | % m.13
  e'''4\> d'''16[ cis'''16\!] b''16[ a''16 gis''16 fis''16 e''16 d''16] | % m.14
  cis''8[( fis''8 e''8)] e''4\>( d''16[ b'16\!]) | % m.15
  a'4 r8 r8 a'8[ a'8] | % m.16
  ais'16[ b'16 cis''16 d''16 e''16 fis''16] g''4\>( e''8\!) | % m.17
  d''16[ e''16 fis''16 d''16] a'8 r8 a'8[ a'8] | % m.18
  ais'16[ b'16 cis''16 d''16 e''16 fis''16] g''4\>( e''8\!) | % m.19
  d''16[ e''16 fis''16 d''16] a'8 g''16[ a''16 b''16 g''16] e''8 | % m.20
  d''16[ e''16 fis''16 d''16] a'8 g''16[ a''16 b''16 g''16] e''8 | % m.21
  d''16[ e''16 fis''16 d''16] a'8 r4 r8 | % m.22
  d''16[ e''16 fis''16 d''16] a'8 r4 r8 | % m.23
  r8 cis'''16[\mf d'''16 e'''16 cis'''16] a''8 g''16[ a''16 b''16 g''16] | % m.24
  fis''8 d''16[ e''16 fis''16 d''16] a'8 a'16[ b'16 cis''16 a'16] | % m.25
  d''4 d''8 \acciaccatura { e''8 } d''8[( cis''8 d''8)] | % m.26
  fis''4.\>( fis''8\!)[ e''16 d''16 cis''16 b'16] | % m.27
  a'4 a'8 b'16[ a'16 g'16 fis'16 e'16 d'16] | % m.28
  \acciaccatura { e'8 } d'8[( cis'8) cis'8] cis'4 a'32[ b'32 cis''32 d''32] | % m.29
  e''4 e''8 \acciaccatura { fis''8 } e''8[( dis''8 e''8)] | % m.30
  a''4.\> g''16[ fis''16 e''16 d''16 cis''16 b'16\!] | % m.31
  a'4 a'8 cis''16[ b'16 a'16 g'16 fis'16 e'16] | % m.32
  \acciaccatura { fis'8 } e'8[( d'8) d'8] d'4 d'8 | % m.33
  cis'16[ d'16 e'16 fis'16 g'16 a'16] b'4\>( g'8\!) | % m.34
  gis'16[ a'16 b'16 cis''16 d''16 e''16] fis''4\>( d''8\!) | % m.35
  cis''16[ d''16 e''16 fis''16 g''16 a''16] b''4\>( g''8\!) | % m.36
  gis''16[ a''16 b''16 cis'''16 d'''16 e'''16] fis'''4\>( e'''16[ d'''16\!]) | % m.37
  cis'''8[( b''8) b''8] \acciaccatura { cis'''8 } b''8[( ais''8 b''8)] | % m.38
  g'''8.[ a'''16 g'''16 fis'''16] e'''16[ d'''16 cis'''16 b''16 a''16 g''16] | % m.39
  fis''8[( b''8 a''8)] a''4\>( g''16[ e''16\!]) | % m.40
  d''4 d''8 \acciaccatura { e''8 } d''8[( cis''8 d''8)] | % m.41
  <a' fis''>4\< <a' fis''>8 <ais' fis''>4 <ais' fis''>8\! | % m.42
  <b' fis''>4.\>~ <b' fis''>8.[ e''16 d''16 cis''16\!] | % m.43
  b'4_\markup { \italic "ritard:" } b'8 \acciaccatura { cis''8 } b'8[ a'8 b'8] | % m.44
  cis''4.\>~ cis''4\! cis''8 | % m.45
  cis''4_\markup { \italic "a tempo." } cis''8 cis''4 cis''8 | % m.46
  fis''8.[ e''16 d''16 e''16] g''16[ fis''16 e''16 d''16 cis''16 b'16] | % m.47
  gis'4 gis'8 gis'4 gis'8 | % m.48
  a'4 e'16[ fis'16] gis'16[ a'16 b'16 cis''16 d''16 dis''16] | % m.49
  e''8[\>_\markup { \italic "dol:" } d''8 b'8\!] d''8[\> c''8 a'8\!] | % m.50
  a'4 e''16[ fis''16] gis''16[ a''16 b''16 cis'''16 d'''16 dis'''16] | % m.51
  e'''8[\> d'''8 b''8\!] d'''8[\> c'''8 a''8\!] | % m.52
  a''16[ cis'''16 b''16 a''16 gis''16 fis''16] e''16[ fis''16 e''16 d''16 cis''16 b'16] | % m.53
  a'16[ b'16 cis''16 d''16 e''16 fis''16] gis''16[ a''16 b''16 cis'''16 d'''16 b''16] | % m.54
  a''16[_\markup { \italic "cresc." } cis'''16 b''16 a''16 gis''16 fis''16] e''16[ fis''16 e''16 d''16 cis''16 b'16] | % m.55
  a'16[ b'16 cis''16 d''16 e''16 fis''16] gis''16[ a''16 b''16 cis'''16 d'''16 b''16] | % m.56
  a''16[ cis'''16 b''16 a''16 gis''16 fis''16] e''16[ a''16 gis''16 fis''16 e''16 d''16] | % m.57
  cis''16[ fis''16 e''16 d''16 cis''16 b'16] a'16[ cis''16 b'16 a'16 gis'16 fis'16] | % m.58
  e'16[ a'16 gis'16 fis'16 e'16 d'16] cis'16[ fis'16 e'16 d'16 cis'16 b16] | % m.59
  a4 a8 \acciaccatura { b8 } a8[( gis8 a8)] | % m.60
  cis'4\f a8( d'4) a8( | % m.61
  e'4) a8( <d' fis'>4) a8( | % m.62
  <cis' g'>4.) g'''16[ fis'''16 e'''16 d'''16 cis'''16 b''16] | % m.63
  a''16[ g''16 fis''16 e''16 d''16 cis''16] b'16[_\markup { \italic "dim:" } a'16 gis'16 a'16 b'16 cis''16] | % m.64
  d''4 d''8 \acciaccatura { e''8 } d''8[( cis''8 d''8)] | % m.65
  fis''4.\>( fis''8\!)[ e''16 d''16 cis''16 b'16] | % m.66
  a'4 a'8 b'16[ a'16 g'16 fis'16 e'16 d'16] | % m.67
  \acciaccatura { e'8 } d'8[( cis'8) cis'8] cis'4 a'32[ b'32 cis''32 d''32] | % m.68
  e''4 e''8 \acciaccatura { fis''8 } e''8[( dis''8 e''8)] | % m.69
  a''4.\> g''16[ fis''16 e''16 d''16 cis''16 b'16\!] | % m.70
  a'4 a'8 cis''16[ b'16 a'16 g'16 fis'16 e'16] | % m.71
  \acciaccatura { fis'8 } e'8[( d'8) d'8] d'4 d'8 | % m.72
  cis'16[ d'16 e'16 fis'16 g'16 a'16] b'4\>( g'8\!) | % m.73
  gis'16[ a'16 b'16 cis''16 d''16 e''16] fis''4\>( d''8\!) | % m.74
  cis''16[ d''16 e''16 fis''16 g''16 a''16] b''4\>( g''8\!) | % m.75
  gis''16[ a''16 b''16 cis'''16 d'''16 e'''16] fis'''4\>( e'''16[ d'''16\!]) | % m.76
  cis'''8[( b''8) b''8] \acciaccatura { cis'''8 } b''8[( ais''8 b''8)] | % m.77
  g'''8.[ a'''16 g'''16 fis'''16] e'''16[ d'''16 cis'''16 b''16 a''16 g''16] | % m.78
  fis''8[( b''8 a''8)] a''4\>( g''16[ e''16\!]) | % m.79
  d''4 r8 r8 d''8[ d''8] | % m.80
  cis''16[ d''16 e''16 fis''16 g''16 a''16] bes''4\>( g''8\!) | % m.81
  g''16[ a''16 b''16 g''16] d''8 r8 d''8[ d''8] | % m.82
  cis''16[ d''16 e''16 fis''16 g''16 a''16] bes''4\>( g''8\!) | % m.83
  g''16[ a''16 b''16 g''16] d''8 bes''16[ c'''16 d'''16 bes''16] g''8 | % m.84
  g''16[ a''16 b''16 g''16] d''8 bes''16[ c'''16 d'''16 bes''16] g''8 | % m.85
  g''16[ a''16 b''16 g''16] d''8 r4 r8 | % m.86
  g''16[\p a''16 b''16 g''16] d''8 r4 r8 | % m.87
  r8 fis''16[\f g''16 a''16 fis''16] d''8 fis'16[ g'16 a'16 fis'16] | % m.88
  d'8 fis''16[ g''16 a''16 fis''16] d''8 fis'16[ g'16 a'16 fis'16] | % m.89
  d'4 r8 <a' d'' fis''>4 r8 | % m.90
  <fis a d'>4 r8 r4 r8 \bar "|." | % m.91
}

lower = {
  \clef bass
  \key d \major
  \time 6/8

  \partial 8
  r8 | % m.0
  d8[ fis a] \grace s8 d8[ fis a] | % m.1
  d8[ fis a] d8[ fis a] | % m.2
  d8[ fis a] d8[ fis a] | % m.3
  \grace s8 e8[ g a] e8[ g a] | % m.4
  cis8[ g a] \grace s8 cis8[ g a] | % m.5
  cis8[ g a] cis8[ g a] | % m.6
  cis8[ g a] cis8[ g a] | % m.7
  \grace s8 d8[ fis a] d8[ fis a] | % m.8
  e8[ g a] cis8[ g a] | % m.9
  d8[ fis a] d8[ fis a] | % m.10
  e8[ g a] cis8[ g a] | % m.11
  d8[ fis a] d8[ fis a] | % m.12
  d8[ e gis] \grace s8 d8[ e gis] | % m.13
  cis8[ e a] d8[ fis b] | % m.14
  e8[ a cis'] e8[ gis d'] | % m.15
  a8[ cis' e'] a8[ cis' e'] | % m.16
  a8[ e' g'] a8[ cis' e'] | % m.17
  a8[ d' fis'] a8[ cis' e'] | % m.18
  a8[ e' g'] a8[ cis' e'] | % m.19
  a8[ d' fis'] a8[ e' g'] | % m.20
  a8[ d' fis'] a8[ e' g'] | % m.21
  a8[ d' fis'] a8[ cis' e'] | % m.22
  a8[ d' fis'] a8[ cis' e'] | % m.23
  a4 r8 r4 r8 | % m.24
  R2. | % m.25
  d8[ fis a] \grace s8 d8[ fis a] | % m.26
  d8[ fis a] d8[ fis a] | % m.27
  d8[ fis a] d8[ fis a] | % m.28
  \grace s8 e8[ g a] e8[ g a] | % m.29
  cis8[ g a] \grace s8 cis8[ g a] | % m.30
  cis8[ g a] cis8[ g a] | % m.31
  cis8[ g a] cis8[ g a] | % m.32
  \grace s8 d8[ fis a] d8[ fis a] | % m.33
  e8[ g a] cis8[ g a] | % m.34
  d8[ fis a] d8[ fis a] | % m.35
  e8[ g a] cis8[ g a] | % m.36
  d8[ fis a] d8[ fis a] | % m.37
  g8[ b d'] \grace s8 g8[ b dis'] | % m.38
  g8[ b e'] g8[ b e'] \clef treble | % m.39
  a8[ d' fis'] a8[ cis' g'] | % m.40
  <d' fis'>4 r8 \grace s8 r4 r8 | % m.41
  <d' fis'>4 <d' fis'>8 <d' fis'>4 <d' fis'>8 | % m.42
  <d' fis'>4.~ <d' fis'>4 r8 | % m.43
  <d' fis'>4 <d' fis'>8 \grace s8 <d' fis'>4 <d' fis'>8 | % m.44
  <cis' eis' gis'>4.~ <cis' eis' gis'>4 <ais e' g'>8 | % m.45
  <a e' g'>4 <a e' g'>8 <a e' g'>4 <a e' g'>8 | % m.46
  <a d' fis'>4.~ <a d' fis'>4 r8 \clef bass | % m.47
  r4 <e d' e'>8 <e d' e'>4 <e d' e'>8 | % m.48
  <cis' e'>4 r8 r4 r8 | % m.49
  r4 r8 <e gis d'>4.( | % m.50
  <a cis'>4) r8 r4 r8 | % m.51
  r4 r8 <e gis d'>4.( | % m.52
  <a cis'>4) r8 <e gis d'>4.( | % m.53
  <a cis'>4) r8 <e gis d'>4.( | % m.54
  <a cis'>4) r8 <e gis d'>4.( | % m.55
  <a cis'>4) r8 <e gis d'>4.( | % m.56
  <a cis'>4) r8 r4 r8 | % m.57
  R2. | % m.58
  R2. | % m.59
  r4. \grace s8 r4. | % m.60
  <a, e g>4 r8 <a, d fis>4 r8 | % m.61
  <a, cis e>4 r8 <a, d>4 r8 | % m.62
  <a, e>4. r4 r8 | % m.63
  R2. | % m.64
  d8[ fis a] \grace s8 d8[ fis a] | % m.65
  d8[ fis a] d8[ fis a] | % m.66
  d8[ fis a] d8[ fis a] | % m.67
  \grace s8 e8[ g a] e8[ g a] | % m.68
  cis8[ g a] \grace s8 cis8[ g a] | % m.69
  cis8[ g a] cis8[ g a] | % m.70
  cis8[ g a] cis8[ g a] | % m.71
  \grace s8 d8[ fis a] d8[ fis a] | % m.72
  e8[ g a] cis8[ g a] | % m.73
  d8[ fis a] d8[ fis a] | % m.74
  e8[ g a] cis8[ g a] | % m.75
  d8[ fis a] d8[ fis a] | % m.76
  g8[ b d'] \grace s8 g8[ b dis'] | % m.77
  g8[ b e'] g8[ b e'] | % m.78
  a8[ d' fis'] a8[ cis' g'] \clef treble | % m.79
  d'8[ fis' a'] d'8[ fis' a'] | % m.80
  d'8[ g' bes'] d'8[ fis' a'] | % m.81
  d'8[ g' b'] d'8[ fis' a'] | % m.82
  d'8[ g' bes'] d'8[ fis' a'] | % m.83
  d'8[ g' b'] d'8[ g' bes'] | % m.84
  d'8[ g' b'] d'8[ g' bes'] | % m.85
  d'8[ g' b'] d'8[ fis' a'] | % m.86
  d'8[ g' b'] d'8[ fis' a'] | % m.87
  d'4 \clef bass r8 r8 fis16[ g16 a16 fis16] | % m.88
  d4 r8 r8 fis16[ g16 a16 fis16] | % m.89
  d4 r8 <d d'>4 r8 | % m.90
  <d, d>4 r8 r4 r8 \bar "|." | % m.91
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
    \tempo 4. = 104
  }
}
