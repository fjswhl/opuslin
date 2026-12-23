\version "2.26.0"

\header {
  title = "Musikalische Genrebilder, Op. 14 — No. 2 (Tiefes Leid und Trost / Sorrow and Consolation)"
  composer = "Albert Ellmenreich (1816-1905)"
  tagline = ##f
}

rh = {
  \clef treble
  \key b \minor
  \time 3/4
  \tempo "Andantino"

  % Page 19 (PDF p. 21), System 1: mm. 1-3
  \tuplet 3/2 { r8 d''8(\p d'''8) } \tuplet 3/2 { r8 d''8( d'''8) } \tuplet 3/2 { r8 cis''8( cis'''8) } | % m.1
  \tuplet 3/2 { r8 b'8( b''8) } \tuplet 3/2 { r8 b'8( b''8) } \tuplet 3/2 { r8 fis'8( fis''8) } | % m.2
  \tuplet 3/2 { r8 a'8( a''8) } \tuplet 3/2 { r8 a'8( a''8) } \tuplet 3/2 { r8 b'8( b''8) } | % m.3

  % System 2: mm. 4-7
  \tuplet 3/2 { r8 g'8( g''8) } \tuplet 3/2 { r8 g'8( g''8) } \tuplet 3/2 { r8 g'8( g''8) } | % m.4
  \tuplet 3/2 { r8 b'8( b''8) } \tuplet 3/2 { r8 b'8( b''8) } \tuplet 3/2 { r8 cis''8( cis'''8) } | % m.5
  \tuplet 3/2 { r8 e''8( e'''8) } \tuplet 3/2 { r8 d''8( d'''8) } \tuplet 3/2 { r8 cis''8( cis'''8) } | % m.6
  \tuplet 3/2 { r8 b'8( b''8) } \tuplet 3/2 { r8 b'8( b''8) } \tuplet 3/2 { r8 cis''8( cis'''8) } | % m.7

  % System 3: mm. 8-10
  \tuplet 3/2 { r8 fis'8( fis''8) } \tuplet 3/2 { r8 \acciaccatura { fis'8 } fis''8 \acciaccatura { gis'8 } gis''8 } \tuplet 3/2 { \acciaccatura { ais'8 } ais''8 \acciaccatura { b'8 } b''8 \acciaccatura { cis''8 } cis'''8 } | % m.8
  \tuplet 3/2 { r8 d''8( d'''8) } \tuplet 3/2 { r8 d''8( d'''8) } \tuplet 3/2 { r8 cis''8( cis'''8) } | % m.9
  \tuplet 3/2 { r8 b'8( b''8) } \tuplet 3/2 { r8 b'8( b''8) } \tuplet 3/2 { r8 fis'8( fis''8) } | % m.10

  % System 4: mm. 11-13
  \tuplet 3/2 { r8 c''8( c'''8) } \tuplet 3/2 { r8 c''8( c'''8) } \tuplet 3/2 { r8 b'8( b''8) } | % m.11
  \tuplet 3/2 { r8 a'8( a''8) } \tuplet 3/2 { r8 a'8( a''8) } \tuplet 3/2 { r8 a'8( a''8) } | % m.12
  \tuplet 3/2 { r8 g'8( g''8) } \tuplet 3/2 { r8 b'8( b''8) } \tuplet 3/2 { r8 cis''8( cis'''8) } | % m.13

  % System 5: mm. 14-16
  \tuplet 3/2 { r8 b'8( b''8) } \tuplet 3/2 { r8 d'8( d''8) } \tuplet 3/2 { r8 e'8( e''8) } | % m.14
  \tuplet 3/2 { r8 g'8( g''8) } \tuplet 3/2 { r8 g'8( g''8) } \tuplet 3/2 { r8 fis'8( fis''8) } | % m.15
  \tuplet 3/2 { r8 e'8( e''8) } \tuplet 3/2 { r8 \acciaccatura { d'8 } d''8 \acciaccatura { cis'8 } cis''8 } \tuplet 3/2 { \acciaccatura { d'8 } d''8 \acciaccatura { e'8 } e''8 \acciaccatura { eis'8 } fis''8 } | % m.16

  % Page 20 (PDF p. 22), System 1: mm. 17-20
  \tuplet 3/2 { r8 g'8( g''8) } \tuplet 3/2 { r8 g'8( g''8) } \tuplet 3/2 { r8 g'8( g''8) } | % m.17
  \tuplet 3/2 { r8 a'8( a''8) } \tuplet 3/2 { r8 a'8( a''8) } \tuplet 3/2 { r8 fis'8( fis''8) } | % m.18
  \tuplet 3/2 { r8 gis'8( gis''8) } \tuplet 3/2 { r8 gis'8( gis''8) } \tuplet 3/2 { r8 eis'8( eis''8) } | % m.19
  \tuplet 3/2 { r8 cis''8( cis'''8) } \tuplet 3/2 { r8 cis''8( cis'''8) } \tuplet 3/2 { r8 b'8( b''8) } | % m.20

  % System 2: mm. 21-24
  \tuplet 3/2 { r8 b'8(\p b''8) } \tuplet 3/2 { r8 a'8( a''8) } \tuplet 3/2 { r8 g'8( g''8) } | % m.21
  \tuplet 3/2 { r8 fis'8( fis''8) } \tuplet 3/2 { r8 fis'8( fis''8) } \tuplet 3/2 { r8 fis'8( fis''8) } | % m.22
  \tuplet 3/2 { r8 g'8( g''8) } \tuplet 3/2 { r8 g'8( g''8) } \tuplet 3/2 { r8 g'8( g''8) } | % m.23
  \tuplet 3/2 { r8 a'8( a''8) } \tuplet 3/2 { r8 b'8( b''8) } \tuplet 3/2 { r8 cis''8( cis'''8) } | % m.24

  % System 3: mm. 25-28 (key change to B major at m. 28)
  \tuplet 3/2 { r8 d''8( d'''8) } \tuplet 3/2 { r8 cis''8( cis'''8) } \tuplet 3/2 { r8 b'8( b''8) } | % m.25
  \tuplet 3/2 { r8 g'8( g''8) } \tuplet 3/2 { r8 fis'8( fis''8) } \tuplet 3/2 { r8 fis'8( fis''8) } | % m.26
  \tuplet 3/2 { r8 g'8(_\markup { \italic "rit." } g''8) } \tuplet 3/2 { r8 fis'8( fis''8) } \tuplet 3/2 { r8 fis'8( fis''8) } | % m.27
  \key b \major
  \tempo "Un poco più animato"
  <fis' fis''>2 <b' b''>4 | % m.28

  % System 4: mm. 29-31
  <gis' gis''>2 <fis' fis''>4 | % m.29
  <fis' fis''>2 <e' e''>4 | % m.30
  <dis' dis''>2 r4 | % m.31

  % System 5: mm. 32-35
  <dis' dis''>2 <fis'' fis'''>4 | % m.32
  <e'' e'''>8 r8 <d'' d'''>4. <c'' c'''>8 | % m.33
  <dis' dis''>2 <fis' fis''>4 | % m.34
  <dis' b' dis''>2 r4 | % m.35

  % System 6: mm. 36-38
  <e' e''>2 <e' e''>4 | % m.36
  <dis' dis''>2 <dis' dis''>4 | % m.37
  <gis' gis''>2 <fis' fis''>4 | % m.38

  % Page 21 (PDF p. 23), System 1: mm. 39-41
  <fis' fis''>2 <b' b''>4 | % m.39
  <a' a''>8\mf r8 <b' b''>4. <gis' gis''>8 | % m.40
  <gis' gis''>2 <fis' fis''>4 | % m.41

  % System 2: mm. 42-44
  <e' e''>8 r8 <gis' gis''>4. <e' e''>8 | % m.42
  <dis' dis''>2 r4 | % m.43
  <e' e''>2\p <e' e''>4 | % m.44

  % System 3: mm. 45-47
  <dis' dis''>2 <dis' dis''>4 | % m.45
  <gis' gis''>2 <fis' fis''>4 | % m.46
  <fis' fis''>2 <b' b''>4 | % m.47

  % System 4: mm. 48-51
  <a' a''>8\mf r8 <b' b''>4. <gis' gis''>8 | % m.48
  <gis' gis''>2 <fis' fis''>4 | % m.49
  <e' e''>2 <dis' dis''>4 | % m.50
  <cis' cis''>4 r4 <cis''' cis''''>8. <b'' b'''>16 | % m.51

  % System 5: mm. 52-54
  <b'' b'''>2 <fis'' fis'''>4 | % m.52
  <gis'' gis'''>4 r4 <e'' e'''>8. <dis'' dis'''>16 | % m.53
  <fis'' fis'''>2 <b' b''>4 | % m.54

  % System 6: mm. 55-59
  <b' b''>4 <cis'' cis'''>4 <dis'' dis'''>4 | % m.55
  <e'' e'''>4 <fis'' fis'''>4 <gis'' gis'''>4 | % m.56
  <b'' b'''>4 r4 <b dis' fis' b'>8. <b dis' fis' b'>16 | % m.57
  <dis' fisis' ais' dis''>4 <dis' fis' b' dis''>4 <dis' fis' b' dis''>4 | % m.58
  <b dis' fis' b'>2 r4 \bar "|." | % m.59
}

lh = {
  \clef bass
  \key b \minor
  \time 3/4

  % Page 19 (PDF p. 21), System 1: mm. 1-3
  <b,, b,>8\p r8 <b d'>4( <fis ais cis'>4) | % m.1
  <b,, b,>8 r8 <b d'>4( <b d'>4) | % m.2
  <b,, b,>8 r8 <cis' e'>4( <cis' e'>4) | % m.3

  % System 2: mm. 4-7
  <b,, b,>8 r8 <b d'>4( <b d'>4) | % m.4
  <b,, b,>8 r8 <b d'>4( <fis ais cis'>4) | % m.5
  <b,, b,>8 r8 <b d'>4( <fis ais>4) | % m.6
  <g,, g,>8 r8 <g b>4( <g b c'>4) | % m.7

  % System 3: mm. 8-10
  <fis,, fis,>8 r8 <fis ais cis' e'>4 r4 | % m.8
  <b,, b,>8 r8 <b d'>4( <fis ais cis'>4) | % m.9
  <b,, b,>8 r8 <b d'>4( <b d'>4) | % m.10

  % System 4: mm. 11-13
  <c, c>8 r8 <c' g'>4( <c' g'>4) | % m.11
  <d, d>8 r8 <b d'>4( <b d'>4) | % m.12
  <e, e>8 r8 <b d'>4( <b d'>4) | % m.13

  % System 5: mm. 14-16
  <fis,, fis,>8 r8 <ais cis'>4( <ais cis'>4) | % m.14
  <g,, g,>8 r8 <b d'>4( <b d'>4) | % m.15
  <fis b d'>8 r8 b,8 r8 r4 | % m.16

  % Page 20 (PDF p. 22), System 1: mm. 17-20
  <fis,, fis,>8 r8 <a cis'>4( <g b>4) | % m.17
  <d, d>8 r8 <a d'>4( <a d'>4) | % m.18
  <cis, cis>8 r8 <gis b>4( <gis b>4) | % m.19
  <fis,, fis,>8 r8 <fis ais>4( <fis ais>4) | % m.20

  % System 2: mm. 21-24
  <g,, g,>8 r8 <g b>4( <g b>4) | % m.21
  <fis,, fis,>8 r8 <fis ais>4( <fis ais>4) | % m.22
  <g,, g,>8 r8 <g b>4( <g b>4) | % m.23
  <e, e>8 r8 <g b>4( <g b>4) | % m.24

  % System 3: mm. 25-28
  <fis,, fis,>8 r8 <fis b>4( <fis b>4) | % m.25
  <fis,, fis,>8 r8 <fis ais>4( <fis ais>4) | % m.26
  <fis,, fis,>8 r8 <fis ais>4( <fis ais>4) | % m.27
  \key b \major
  << { \tuplet 3/2 { r8 fis8 b8 } \tuplet 3/2 { dis'8 b8 fis8 } \tuplet 3/2 { e8 gis8 b8 } } \\ { <b,, b,>8 r8 r4 r4 } >> | % m.28

  % System 4: mm. 29-31
  << { \tuplet 3/2 { r8 e8 a8 } \tuplet 3/2 { cis'8 a8 e8 } \tuplet 3/2 { e8 gis8 b8 } } \\ { <b,, b,>8 r8 r4 r4 } >> | % m.29
  << { \tuplet 3/2 { r8 fis8 a8 } \tuplet 3/2 { cis'8 a8 fis8 } \tuplet 3/2 { e8 gis8 b8 } } \\ { <b,, b,>8 r8 r4 r4 } >> | % m.30
  << { \tuplet 3/2 { r8 fis8 b8 } \tuplet 3/2 { dis'8 b8 fis8 } \tuplet 3/2 { dis8 fis8 b8 } } \\ { <b,, b,>8 r8 r4 r4 } >> | % m.31

  % System 5: mm. 32-35
  << { \tuplet 3/2 { r8 gis8 b8 } \tuplet 3/2 { dis'8 b8 gis8 } \tuplet 3/2 { fis8 ais8 cis'8 } } \\ { <b,, b,>8 r8 r4 r4 } >> | % m.32
  << { \tuplet 3/2 { r8 e8 gis8 } \tuplet 3/2 { cis'8 gis8 e8 } \tuplet 3/2 { e8 gis8 b8 } } \\ { <b,, b,>8 r8 r4 r4 } >> | % m.33
  << { \tuplet 3/2 { r8 fis8 b8 } \tuplet 3/2 { dis'8 b8 fis8 } \tuplet 3/2 { e8 gis8 b8 } } \\ { <b,, b,>8 r8 r4 r4 } >> | % m.34
  << { \tuplet 3/2 { r8 fis8 b8 } \tuplet 3/2 { dis'8 b8 fis8 } \tuplet 3/2 { dis8 fis8 b8 } } \\ { <b,, b,>8 r8 r4 r4 } >> | % m.35

  % System 6: mm. 36-38
  << { \tuplet 3/2 { r8 e8 gis8 } \tuplet 3/2 { cis'8 gis8 e8 } \tuplet 3/2 { e8 gis8 cis'8 } } \\ { <cis,, cis,>8 r8 r4 r4 } >> | % m.36
  << { \tuplet 3/2 { r8 dis8 fis8 } \tuplet 3/2 { b8 fis8 dis8 } \tuplet 3/2 { dis8 fis8 b8 } } \\ { <dis,, dis,>8 r8 r4 r4 } >> | % m.37
  << { \tuplet 3/2 { r8 fis8 ais8 } \tuplet 3/2 { cis'8 ais8 fis8 } \tuplet 3/2 { fis8 ais8 cis'8 } } \\ { <fis,, fis,>8 r8 r4 r4 } >> | % m.38

  % Page 21 (PDF p. 23), System 1: mm. 39-41
  << { \tuplet 3/2 { r8 fis8 b8 } \tuplet 3/2 { dis'8 b8 fis8 } \tuplet 3/2 { e8 gis8 b8 } } \\ { <b,, b,>8 r8 r4 r4 } >> | % m.39
  << { \tuplet 3/2 { r8 eis8 gis8 } \tuplet 3/2 { c'8 gis8 eis8 } \tuplet 3/2 { e8 gis8 b8 } } \\ { <cis,, cis,>8 r8 r4 r4 } >> | % m.40
  << { \tuplet 3/2 { r8 fis8 ais8 } \tuplet 3/2 { cis'8 ais8 fis8 } \tuplet 3/2 { fis8 ais8 cis'8 } } \\ { <fis,, fis,>8 r8 r4 r4 } >> | % m.41

  % System 2: mm. 42-44
  << { \tuplet 3/2 { r8 e8 gis8 } \tuplet 3/2 { b8 gis8 e8 } \tuplet 3/2 { e8 gis8 b8 } } \\ { <e,, e,>8 r8 r4 r4 } >> | % m.42
  << { \tuplet 3/2 { r8 fis8 b8 } \tuplet 3/2 { dis'8 b8 fis8 } \tuplet 3/2 { dis8 fis8 b8 } } \\ { <b,, b,>8 r8 r4 r4 } >> | % m.43
  << { \tuplet 3/2 { r8 e8 gis8 } \tuplet 3/2 { cis'8 gis8 e8 } \tuplet 3/2 { e8 gis8 cis'8 } } \\ { <cis,, cis,>8 r8 r4 r4 } >> | % m.44

  % System 3: mm. 45-47
  << { \tuplet 3/2 { r8 dis8 fis8 } \tuplet 3/2 { b8 fis8 dis8 } \tuplet 3/2 { dis8 fis8 b8 } } \\ { <dis,, dis,>8 r8 r4 r4 } >> | % m.45
  << { \tuplet 3/2 { r8 fis8 ais8 } \tuplet 3/2 { cis'8 ais8 fis8 } \tuplet 3/2 { fis8 ais8 cis'8 } } \\ { <fis,, fis,>8 r8 r4 r4 } >> | % m.46
  << { \tuplet 3/2 { r8 fis8 b8 } \tuplet 3/2 { dis'8 b8 fis8 } \tuplet 3/2 { e8 gis8 b8 } } \\ { <b,, b,>8 r8 r4 r4 } >> | % m.47

  % System 4: mm. 48-51
  << { \tuplet 3/2 { r8 eis8 gis8 } \tuplet 3/2 { c'8 gis8 eis8 } \tuplet 3/2 { e8 gis8 b8 } } \\ { <cis,, cis,>8 r8 r4 r4 } >> | % m.48
  << { \tuplet 3/2 { r8 fis8 ais8 } \tuplet 3/2 { cis'8 ais8 fis8 } \tuplet 3/2 { fis8 ais8 cis'8 } } \\ { <fis,, fis,>8 r8 r4 r4 } >> | % m.49
  << { \tuplet 3/2 { r8 fis8 b8 } \tuplet 3/2 { dis'8 b8 fis8 } \tuplet 3/2 { dis8 fis8 b8 } } \\ { <b,, b,>8 r8 r4 r4 } >> | % m.50
  << { \tuplet 3/2 { r8 gis8 b8 } \tuplet 3/2 { dis'8 b8 gis8 } \tuplet 3/2 { gis8 b8 dis'8 } } \\ { <gis,, gis,>8 r8 r4 r4 } >> | % m.51

  % System 5: mm. 52-54
  << { \tuplet 3/2 { r8 fis8 b8 } \tuplet 3/2 { dis'8 b8 fis8 } \tuplet 3/2 { dis8 fis8 b8 } } \\ { <b,, b,>8 r8 r4 r4 } >> | % m.52
  << { \tuplet 3/2 { r8 e8 gis8 } \tuplet 3/2 { b8 gis8 e8 } \tuplet 3/2 { e8 gis8 b8 } } \\ { <e,, e,>8 r8 r4 r4 } >> | % m.53
  << { \tuplet 3/2 { r8 fis8 b8 } \tuplet 3/2 { dis'8 b8 fis8 } \tuplet 3/2 { dis8 fis8 b8 } } \\ { <b,, b,>8 r8 r4 r4 } >> | % m.54

  % System 6: mm. 55-59
  << { \tuplet 3/2 { r8 fis8 b8 } \tuplet 3/2 { dis'8 b8 fis8 } \tuplet 3/2 { dis8 fis8 b8 } } \\ { <b,, b,>8 r8 r4 r4 } >> | % m.55
  << { \tuplet 3/2 { r8 fis8 b8 } \tuplet 3/2 { dis'8 b8 fis8 } \tuplet 3/2 { dis8 fis8 b8 } } \\ { <b,, b,>8 r8 r4 r4 } >> | % m.56
  <b,, fis, b,>4 r4 <b,, fis, b,>8. <b,, fis, b,>16 | % m.57
  <b,, fis, b,>4 <b,, fis, b,>4 <b,, fis, b,>4 | % m.58
  <b,, fis, b,>2 r4 \bar "|." | % m.59
}

\score {
  \new PianoStaff \with { instrumentName = "Piano" } <<
    \new Staff = "right" \rh
    \new Staff = "left" \lh
  >>
  \layout {}
}

\score {
  \unfoldRepeats \new PianoStaff <<
    \new Staff = "right" \rh
    \new Staff = "left" \lh
  >>
  \midi { \tempo 4 = 72 }
}
