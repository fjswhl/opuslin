\version "2.26.0"

\header {
  title = "Sechs Kinderstücke, Op. 72 — No. 4"
  composer = "Felix Mendelssohn (1809-1847)"
  tagline = ##f
}

global = {
  \key d \major
  \time 6/8
}

rhOne = {
  \tempo "Andante con moto." 4. = 56
  \voiceOne
  r4 r8 r8 a'8( gis'8 | % m.1
  a'4.)~ a'8 \acciaccatura cis''8 b'8 a'8 | % m.2
  fis''4( d''8)~ d''8 a'8 ais'8 | % m.3
  \oneVoice
  <d' g' b'>4 <d' g' d''>8( <e' g' cis''!>4) <e' g' a'~>8 | % m.4
  \voiceOne
  a'4.~ a'8 fis'8(_\markup { \italic "cresc." } eis'8 | % m.5
  fis'4.)~ fis'8 \acciaccatura a'!8 g'8 fis'8 | % m.6
  d''4( b'8)~ b'8 fis'8( f'!8) | % m.7
  \oneVoice
  <b d' e'>4 <b d' gis'>8( <b d' b'>4) <b d' e'>8_( | % m.8
  <cis' e'>4.)^\(_\markup { \italic "dim." } <d' fis'>8 g'!8 gis'8 | % m.9
  \voiceOne
  a'4.\)~ a'8 \acciaccatura cis''8 b'8 a'8 | % m.10
  fis''4( d''8)~ d''8 a'8 ais'8 | % m.11
  \oneVoice
  <d' g' b'>4 <d' g' d''>8( <e' g' cis''!>4) <e' g' a'~>8 | % m.12
  \voiceOne
  a'4.~ a'8 fis'8( e'8) | % m.13
  d'4.~ d'8 \acciaccatura fis'8 e'8 d'8 | % m.14
  b'4( g'8)~ g'8 fis'8 e'8 | % m.15
  \oneVoice
  <a d'>4 <a d' fis'>8( <a cis' g'>4) <g a cis'>8( | % m.16
  d'4.)~ d'8 cis'8-.(^\markup { \italic "cresc." } d'8-.) | % m.17
  <cis' fis'>8( e'8) d'8-. r8 <a cis' e'>8-.( <a d' fis'>8-.) | % m.18
  <a fis' a'>8( <cis' e' g'>8) <d' fis'>8-. r8 <eis' gis'>8-.(\< <fis' a'>8-.) | % m.19
  <e'! g'! cis''>8(\f a'8) <cis' g' a'>8-. <d' fis' d''>8(_\markup { \italic "dimin." } a'8) <d' fis'>8-. | % m.20
  <cis' e'>4._\markup { \italic "cresc." } r8 <e' g' cis''>8\f <fis' a' d''>8 | % m.21
  <a' cis'' fis''>8( <g' e''>8) <fis' d''>8-. <a' d''>8( <g' cis''>8) <fis' b'>8-. | % m.22
  <fis' b'>8( <e' a'>8) <d' gis'>8(_\markup { \italic "dimin." } <cis' g'!>8) <cis' fis'>8 <cis' e'>8 | % m.23
  \acciaccatura e'8 d'8-.(\p cis'8-. d'8-.) \acciaccatura fis'8 e'8-.( d'8-. e'8-.) | % m.24
  <ais cis' fis'>4.~ <ais cis' fis'>8 <b e' g'>8\pp <b e' gis'>8 | % m.25
  \voiceOne
  a'4.~ a'8 \acciaccatura cis''8 b'8 a'8 | % m.26
  fis''4( d''8)~ d''8 a'8 ais'8 | % m.27
  \oneVoice
  <g' b'>4 <g' d''>8( <e' g' cis''!>4) <e' g' a'~>8 | % m.28
  \voiceOne
  a'4.~ a'8 <a d' fis'>8 <a cis' e'>8 | % m.29
  d'4.~ d'8 \acciaccatura fis'8 e'8 d'8 | % m.30
  b'4( g'8)~ g'8 fis'8 e'8 | % m.31
  \oneVoice
  <a d'>4 <a d' fis'>8( <a cis' g'>4) <g a cis'>8( | % m.32
  d'4.)~ d'8 <a cis' e'>8_\markup { \italic "cresc." } <a d' fis'>8 | % m.33
  <a fis' a'>8( <cis' e' g'>8) <d' fis'>8 r8 <d' eis' gis'>8 <d' fis' a'>8 | % m.34
  <e'! g'! cis''>8( <cis' g' b'>8) <d' fis' a'>8 r8 <e' g' cis''>8\f <fis' a' d''>8 | % m.35
  <a' cis'' fis''>8( <g' e''>8) <fis' a' d''>8~ <fis' a' d''>8(_\markup { \italic "dimin." } <e' g' cis''>8) <d' fis' b'>8~ | % m.36
  <d' fis' b'>8( <cis' e' a'>8) <b d' gis'>8~ <b d' gis'>8( <a cis' g'!>8) <a cis' e'>8 | % m.37
  \voiceOne
  d'4.~ d'8 \acciaccatura fis'8 e'8 d'8 | % m.38
  b'4( g'8)~ g'8 c'!8 cis'8 | % m.39
  d'4.~ d'8 \acciaccatura fis'8 e'8 d'8 | % m.40
  b'4( g'8)~ g'8 c'!8 cis'8 | % m.41
  \oneVoice
  d'2.\pp | % m.42
  d'4. d'4. | % m.43
  d'2. | % m.44
  \bar "|."
}

rhTwo = {
  \voiceTwo
  r8\p <d' fis'>8 <d' fis'>8 <d' fis'>4. | % m.1
  r8 <e' g'!>8 <e' g'>8 <e' g'>4. | % m.2
  r8 fis'8 fis'8 fis'4. | % m.3
  s2. | % m.4
  r8 fis'8 fis'8 fis'8 s4 | % m.5
  r8 <cis' e'!>8 <cis' e'>8 <cis' e'>4. | % m.6
  r8 d'8 d'8 d'4. | % m.7
  s2. | % m.8
  s2. | % m.9
  r8\p <e' g'!>8 <e' g'>8 <e' g'>4. | % m.10
  r8 fis'8 fis'8 fis'4. | % m.11
  s2. | % m.12
  r8 fis'8 fis'8 fis'8 s4 | % m.13
  r8\p <a c'>8 <a c'>8 <a c'>4. | % m.14
  r8 b8 b8 b4. | % m.15
  s2. | % m.16
  s2. | % m.17
  s2. | % m.18
  s2. | % m.19
  s2. | % m.20
  s2. | % m.21
  s2. | % m.22
  s2. | % m.23
  s2. | % m.24
  s2. | % m.25
  e'8 <e' g'!>8 <e' g'>8 <e' g'>8_\markup { \italic "cresc." } <e' g'>8 <e' g'>8 | % m.26
  r8 fis'8 fis'8 fis'4 fis'8 | % m.27
  s2. | % m.28
  r8 <d' fis'>8 <d' fis'>8 <d' fis'>8 s4 | % m.29
  r8\p <a c'>8 <a c'>8 <a c'>8_\markup { \italic "dim." } <a c'>8 <a c'>8 | % m.30
  r8 b8 b8 b8 b8 b8 | % m.31
  s2. | % m.32
  s2. | % m.33
  s2. | % m.34
  s2. | % m.35
  s2. | % m.36
  s2. | % m.37
  r8\p <a c'>8 <a c'>8 <a c'>4. | % m.38
  r8 b8 b8 b4 bes8 | % m.39
  r8 <a c'>8 <a c'>8 <a c'>4. | % m.40
  r8 b8 b8 b4 bes8 | % m.41
  s2. | % m.42
  s2. | % m.43
  s2. | % m.44
}

lhOne = {
  \voiceOne
  r8 a8 a8 a4. | % m.1
  r8 a8 a8 a4. | % m.2
  r8 <a d'>8 <a d'>8 <a d'>4 <c'! d'>8 | % m.3
  s2. | % m.4
  r8 <a d'>8 <a d'>8 <a d'>8 s4 | % m.5
  r8 e8 e8 e4. | % m.6
  r8 fis8 fis8 fis8 b,8( a,!8) | % m.7
  s2. | % m.8
  s2. | % m.9
  r8 a8 a8 a4. | % m.10
  r8 <a d'>8 <a d'>8 <a d'>8 d'8 c'!8 | % m.11
  s2. | % m.12
  r8 <a d'>8 <a d'>8 <a d'>8 s4 | % m.13
  r8 d8 d8 d4. | % m.14
  r8 dis8 dis8 e4. | % m.15
  s2. | % m.16
  r8 <d fis a>8 <d fis a>8 <d fis a>8 <e a>8 <fis a>8 | % m.17
  a8 g8 <fis a>8 s4. | % m.18
  s2. | % m.19
  s2. | % m.20
  s2. | % m.21
  a8( cis'8 d'8-.) fis'8( e'8) d'8-. | % m.22
  s2. | % m.23
  s2. | % m.24
  s2. | % m.25
  a8 a8 a8 a8 a8 a8 | % m.26
  r8 <a d'>8 <a d'>8 <a d'>8 d'8 <c'! d'>8 | % m.27
  s2. | % m.28
  r8 a8 a8 a8 s4 | % m.29
  r8 d8 d8 d8 d8 d8 | % m.30
  r8 dis8 dis8 e8 dis8 e8 | % m.31
  s2. | % m.32
  fis8 <fis a>8 <fis a>8 <fis a>8 s4 | % m.33
  s2. | % m.34
  s2. | % m.35
  s2. | % m.36
  s2. | % m.37
  r8 d8 d8 d4. | % m.38
  r8 d8 d8 d4. | % m.39
  r8 d8 d8 d4. | % m.40
  r8 d8 d8 <d a>4. | % m.41
  <fis a>8 <fis a>8 <fis a>8 <fis a>8( <e g>8) <eis gis>8-. | % m.42
  <fis a>8( <e! g!>8) <eis gis>8-. <fis a>8( <e! g!>8) <eis gis>8-. | % m.43
  s2. | % m.44
}

lhTwo = {
  \voiceTwo
  d2. | % m.1
  d2. | % m.2
  d4.~ d4 d8 | % m.3
  \oneVoice
  <d b>4 <d b>8 d4 <d cis'!>8 | % m.4
  \voiceTwo
  d4.~ d8 r8 r8 | % m.5
  ais,2. | % m.6
  b,4.~ b,8 s4 | % m.7
  \oneVoice
  <gis, e>4 <gis, e>8 <gis, e>4 <gis, e>8 | % m.8
  <a, e>8 a8( g!8 fis8 e8 d8) | % m.9
  \voiceTwo
  cis4.~ cis8 b,8 cis8 | % m.10
  d4.~ d8 r8 r8 | % m.11
  \oneVoice
  <d b>4 <d b>8 d4 <d cis'!>8 | % m.12
  \voiceTwo
  d4.~ d8 a,8( g,8) | % m.13
  fis,4.~ fis,8 e,8 fis,8 | % m.14
  g,4.~ g,8 e,8 g,8 | % m.15
  \oneVoice
  <a, fis>4 <a, d>8 <a, e>4 a,8( | % m.16
  \voiceTwo
  d,4.)~ d,8 r8 r8 | % m.17
  r4 r8 <a,, a,>4.~ | % m.18
  \oneVoice
  <a,, a,>4 r8 <a,, a,>4.~ | % m.19
  <a,, a,>2.~ | % m.20
  <a,, a,>8 <a, a>8 <a, a>8 <a, a~>4. | % m.21
  \voiceTwo
  a2.~ | % m.22
  \oneVoice
  <a d'>8( cis'8) b8( ais8) ais8 ais8 | % m.23
  b4. <g b>4. | % m.24
  fis4.~ fis8 e8 d8 | % m.25
  \voiceTwo
  cis4.~ cis8 b,8 cis8 | % m.26
  d4.~ d8 d8 d8 | % m.27
  \oneVoice
  <d b d'>8 <d b d'>8 <d b d'>8 d8 d8 <d cis'!>8 | % m.28
  \voiceTwo
  d4.~ d8 a,8 g,8 | % m.29
  fis,4.~ fis,8 e,8 fis,8 | % m.30
  g,4.~ g,8 g,8 g,8 | % m.31
  \oneVoice
  <a, fis>4 <a, d!>8 <a, e>4 a,8 | % m.32
  \voiceTwo
  d4.~ d8 r8 r8 | % m.33
  \oneVoice
  r4 r8 <a,, a,>4.~ | % m.34
  <a,, a,>4. <a,, a,>4.~ | % m.35
  <a,, a,>4. <a,, a,>4. | % m.36
  <a,, a,>4. <a,, a,>4 g,8 | % m.37
  \voiceTwo
  fis,4.~ fis,8 e,8 fis,8 | % m.38
  g,4.~ g,8 a,8 g,8 | % m.39
  fis,4.~ fis,8 e,8 fis,8 | % m.40
  g,4. g,4. | % m.41
  d2. | % m.42
  d4. d4. | % m.43
  \oneVoice
  <d fis a>2. | % m.44
  \bar "|."
}

music = \new PianoStaff <<
  \new Staff = "rh" <<
    \global
    \clef treble
    \new Voice = "rhOne" \rhOne
    \new Voice = "rhTwo" \rhTwo
  >>
  \new Staff = "lh" <<
    \global
    \clef bass
    \new Voice = "lhOne" \lhOne
    \new Voice = "lhTwo" \lhTwo
  >>
>>

\score {
  \music
  \layout {}
}

\score {
  \unfoldRepeats \music
  \midi {
    \tempo 4. = 56
  }
}
