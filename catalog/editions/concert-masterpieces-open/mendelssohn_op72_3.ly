\version "2.26.0"

\header {
  title = "Sechs Kinderstücke, Op. 72 — No. 3"
  composer = "Felix Mendelssohn (1809-1847)"
  tagline = ##f
}

rh = {
  \clef treble
  \key g \major
  \time 2/4
  \tempo "Allegretto"
  \partial 8

  d'8\p( | % m.0
  <g' b'>4) \acciaccatura c''8 <g' b'>16-. a'16-. <g' b'>16-. <g' c''>16-. | % m.1
  <g' d''>8 <g' b'>8 <g' e''>8. <gis' d''>16 | % m.2
  <a' c''>8 <gis' b'>8 a'8 g'!8 | % m.3
  <g' b'>4( <fis' a'>8) d'8( | % m.4
  <g' b'>4) \acciaccatura c''8 <g' b'>16-. a'16-. <g' b'>16-. <g' c''>16-. | % m.5
  <g' d''>8 <g' b'>8 <a' g''>8.\sf <a' fis''>16 | % m.6

  <a' fis''>8 <g' e''>8 <fis' d''>8 <e' g' cis''>8 | % m.7
  <e' g' cis''>4( <fis' d''>8) <fis' d''>8\p | % m.8
  \acciaccatura a'8 <d' a'>16-. <d' g'>16-. <d' a'>16-. <d' g' b'>16-. <d' fis' c''!>8 <d' g' b'>8 | % m.9
  <d' fis' a'>8 <d' g'>8 <d' fis'>8 <d' g'>8 | % m.10
  \acciaccatura a'8 <d' a'>16-._\markup { \italic "cresc." } <d' g'>16-. <d' a'>16-. <d' g' b'>16-. <d' fis' c''>8 <d' g' b'>8 | % m.11
  << { \voiceOne e''4.( d''8) } \new Voice { \voiceTwo e'4\sf fis'8 gis'8 } >> \oneVoice | % m.12
  \acciaccatura d''8 <a' c''>16-. b'16-. <e' c''>16-. <e' d''>16-. <e' e''>8 <e' gis' d''>8 | % m.13

  <e' a' c''>8 <e' gis' b'>8 <e' a'>8 <d' e' gis'>8 | % m.14
  <c' e' a'>8 <d' e' b'>8 <c' e' c''>8_\markup { \italic "dimin." } <e' a' e''>8 | % m.15
  <<
    { \voiceOne \grace s8 fis'4. d'8( }
    \new Voice { \voiceTwo \acciaccatura d'8 c'16-. b16-. c'16-. fis'16-. e'16-. cis'16-. d'16-. c'!16-. }
  >> \oneVoice | % m.16
  <b d' b'>4)\p \acciaccatura c''8 <g' b'>16-. a'16-. <g' b'>16-. <g' c''>16-. | % m.17
  <g' d''>8 <f'! g' b'>8 <f' g' e''>8. <f' g' d''>16 | % m.18
  <g' c''>8 <e' gis' b'>8 <e' a'>8 <e' g'!>8 | % m.19
  <g' b'>4( <fis' a'>8) d'8 | % m.20

  <d' fis'>4 \acciaccatura g'8 <d' fis'>16-. e'16-. <d' fis'>16-. <d' g'>16-. | % m.21
  << { \voiceOne a'8( fis'8) } \new Voice { \voiceTwo d'4_\markup { \italic "cresc." } } >> \oneVoice
  \acciaccatura b'8 <d' a'>16-. g'16-. <d' a'>16-. <d' b'>16-. | % m.22
  << { \voiceOne c''8( a'8) } \new Voice { \voiceTwo <d' fis'>4 } >> \oneVoice
  << { \voiceOne \acciaccatura d''8 c''16-. b'16-. c''16-. d''16-. } \new Voice { \voiceTwo \grace s8 fis'8 fis'16 fis'16 } >> \oneVoice | % m.23
  <<
    { \voiceTwo g'2\f( }
    \new Voice { \voiceOne e''4 d''8 c''8 }
  >> \oneVoice | % m.24
  <g' b'>8)\p <fis' a' b'>8 <g' b'>8 <fis' a' b'>8 | % m.25

  \acciaccatura c''8 <g' b'>16-. ais'16-. b'16-. g''16-. e''16( c''16) a'!16-. fis''16-. | % m.26
  d'8-. <d' g'>8-. <d' fis'>8-. <d' g' d''>8-. | % m.27
  <d' fis' c''>4( <d' g' b'>8) g'16-. a'16-. | % m.28
  b'8 <fis' a' b'>8_\markup { \italic "cresc." } <e' g' b'>8 <fis' a' b'>8 | % m.29
  \acciaccatura c''8 <e' g' b'>16-. ais'16-. b'16-. g''16-. e''16( cis''16) a'!16-. e''16-. | % m.30

  d'8-._\markup { \italic "dimin." } a'8-. <c'! d' fis' c''!>8-. fis'8-. | % m.31
  <b d' g'>8 d'8\p d'8 <fis a d'>8 | % m.32
  <<
    { \voiceOne d'8[ d'8 \grace s8 d'8 d'8] }
    \new Voice { \voiceTwo b4 \acciaccatura c'8 b16-. a16-. b16-. c'16-. }
  >> \oneVoice | % m.33
  d'8[ \change Staff = "lh" \voiceOne <g b>8 <g e'>8. <g d'>16] | % m.34
  <fis c'>8-. <g b>8-. <a c'>8-. r16 <c d fis a>16 | % m.35
  <c d fis a>4( <g, b, d g>8) r8\fermata \bar "|." | % m.36
}

lh = {
  \clef bass
  \key g \major
  \time 2/4
  \partial 8

  r8 | % m.0
  <g d'>4 \grace s8 <g d'>16-. <fis d'>16-. <g d'>16-. <a d'>16-. | % m.1
  <b d'>8 <g d'>8 <c' e'>8. <b e'>16 | % m.2
  <a e'>8 <b d'>8 <c' e'>8 <cis' e'>8 | % m.3
  d'4. d8( | % m.4
  <g d'>4) \grace s8 <g d'>16-. <fis d'>16-. <g d'>16-. <a d'>16-. | % m.5
  <b d'>8 <g d'>8 <e cis'>8. <fis d'>16 | % m.6

  <fis d'>8 <g b>8 a8 a,8 | % m.7
  <d a>4. <d d'>8-. | % m.8
  \grace s8 fis16-. e16-. fis16-. g16-. a8 g8 | % m.9
  c'8 b8 <a c'>8 <g b>8 | % m.10
  \grace s8 fis16-. e16-. fis16-. g16-. a8 g8 | % m.11
  << { \voiceOne c'4.( b8) } \new Voice { \voiceTwo c4 d8 e8 } >> \oneVoice | % m.12
  \grace s8 a16-. gis16-. a16-. b16-. c'8 b8 | % m.13

  e'8 d'8 c'8 b8 | % m.14
  a8 gis8 a8 <c a>8 | % m.15
  <<
    { \voiceOne \acciaccatura b8 a16-. gis16-. a16-. c'16-. b16-. gis16-. a16-. g!16-. }
    \new Voice { \voiceTwo \grace s8 d4 r4 }
  >> \oneVoice | % m.16
  g!16-. d16-. g16-. b16-. \grace s8 d'16-. c'16-. <g d'>16-. <g e'>16-. | % m.17
  <g f'!>8 <g d'>8 <g c'>8. <g b>16 | % m.18
  e'8 d'8 c'8 cis'8 | % m.19
  d'4. d8 | % m.20

  <d a>4 \grace s8 <d a>16-. g16-. <d a>16-. <d b>16-. | % m.21
  << { \voiceOne c'8( a8) } \new Voice { \voiceTwo d4 } >> \oneVoice
  << { \voiceOne \grace s8 fis16-. e16-. fis16-. g16-. } \new Voice { \voiceTwo \grace s8 d8 d16 d16 } >> \oneVoice | % m.22
  << { \voiceOne a8( fis8) } \new Voice { \voiceTwo d4 } >> \oneVoice
  << { \voiceOne \grace s8 a16-. gis16-. a16-. b16-. } \new Voice { \voiceTwo \grace s8 d8 d16 d16 } >> \oneVoice | % m.23
  <<
    { \voiceTwo e2( }
    \new Voice { \voiceOne c'4 b8 a8 }
  >> \oneVoice | % m.24
  g8) dis'8 e'8 dis'8 | % m.25

  \grace s8 e'4 <c' e' g'>4 | % m.26
  r8 <d b>8-. <d a>8-. <d b>8-. | % m.27
  << { \voiceOne a4( b8) } \new Voice { \voiceTwo g4. } >> \oneVoice r8 | % m.28
  r8 <dis b>8 <e b>8 <dis b>8 | % m.29
  \grace s8 <e g b>4 <cis e g a>4 | % m.30

  <d a d'>8 r8 <d, d>8 r8 | % m.31
  <g, d>4 r8 <d, d>8 | % m.32
  <g, d>4 \grace s8 <g, d>16-. <fis, d>16-. <g, d>16-. <a, d>16-. | % m.33
  \voiceTwo <b, d>8 <g, d>8 c8. b,16 | % m.34
  <a, d>8-. <g, d>8-. <fis, d>8-. r16 d,16 | % m.35
  d,4( g,,8) r8\fermata \bar "|." | % m.36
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
  \midi { \tempo 4 = 96 }
}
