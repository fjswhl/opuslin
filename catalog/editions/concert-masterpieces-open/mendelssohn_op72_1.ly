\version "2.26.0"

\header {
  title = "Sechs Kinderstücke, Op. 72 — No. 1"
  composer = "Felix Mendelssohn (1809-1847)"
  tagline = ##f
}

rh = {
  \clef treble
  \key g \major
  \time 3/4
  \tempo "Allegro non troppo"
  \partial 4

  g'4\mf( | % m.0
  <g' b'>8. <g' c''>16 <g' d''>4) <g' g''>4\sf( | % m.1
  <g' fis''>8. <g' e''>16 <g' d''>4) <g' e''>4\sf( | % m.2
  <g' d''>8. b'16 g'4) <e' c''>4\sf | % m.3
  <d' fis' a'>2\sf <d' g' b'>4\p( | % m.4
  \acciaccatura a'8 <d' g'>8. <d' fis'>16 <d' g'>4) <c' a'>4( | % m.5
  <c' fis'>8. <c' e'>16 <c' d'>4) <b d' g'>4( | % m.6

  <c' fis'>8. <c' e'>16 <c' d'>4) <c' d' fis' a'>4 | % m.7
  <b d' g'>2 <b d'>4\p( | % m.8
  <g e'>8. d'16 <c' e'>8-.) <c' fis'>8-. <c' g'>8-. <c' a'>8-. | % m.9
  << { b'4( g'4) } \\ { b2 } >> <b d'>4( | % m.10
  <g e'>8. d'16 <c' e'>8-.) <c' fis'>8-. <c' g'>8-. <c' a'>8-. | % m.11
  <b d''>2 <b d'>4( | % m.12
  \acciaccatura a'8 <b g'>8._\markup { \italic "cresc." } fis'16 <e' g'>8-.) <e' a'>8-. <e' b'>8-. <e' cis''>8-. | % m.13
  << { d''4( b'4) } \\ { d'2 } >> <d' fis'>4( | % m.14

  \acciaccatura a'8 <d' g'>8._\markup { \italic "cresc." } <d' fis'>16 <d' g'>4) <d' g' b'>4 | % m.15
  <d' fis' a'>2\f <g' b' d''>4( | % m.16
  <e' g' cis''>8. <d' g' b'>16 <cis' g' a'>4) <d' g' b'>4( | % m.17
  <e' g' cis''>8. <fis' a' d''>16 <g' b' e''>4) <fis' a' d''>4( | % m.18
  <e' g' cis''>8. <d' g' b'>16 <cis' g' a'>8-.) <d' g' b'>8-. <e' g' cis''>8-. <fis' a' d''>8-. | % m.19
  <g' b' e''>2 <fis' a' d''>4( | % m.20
  <b' d'' g''>8.\f <a' cis'' fis''>16 <g' b' e''>4) <fis' a' d''>4( | % m.21

  <e' g' cis''>8._\markup { \italic "dimin." } b'16 a'4) <cis' e' g'>4\p( | % m.22
  <d' fis'>8. fis'16 <d' e' b'>4) \change Staff = "lh" \voiceOne <g a cis'>4( | % m.23
  <fis a d'>2) \change Staff = "rh" \oneVoice <g' b' d''>4\p( | % m.24
  <fis' a' c''!>8. <e' g' b'>16 <c' fis' a'>4) <b d' g'>4( | % m.25
  <c' fis'>8. <c' g'>16 <c' a'>4) <g' b' d''>4( | % m.26
  <fis' a' c''>8. <e' g' b'>16 <c' fis' a'>8-.)_\markup { \italic "cresc." } <b d' g'>8-. <a c' fis'>8-. <b e'>8-. | % m.27
  <a d'>4 r4 g'4\f( | % m.28
  <d' g' b'>8. <g' c''>16 <g' d''>4) <g' g''>4\sf( | % m.29

  <g' fis''>8. <g' e''>16 <g' d''>4) <g' e''>4\sf( | % m.30
  <g' d''>8. b'16 g'4) <e' c''>4\sf | % m.31
  <d' fis' a'>2\sf <d' g' b'>4\p( | % m.32
  \acciaccatura a'8 <d' g'>8. <d' fis'>16 <d' g'>4) <c' a'>4( | % m.33
  <c' fis'>8. <c' e'>16 <c' d'>4) <b d' g'>4( | % m.34
  <c' fis'>8. <c' e'>16 <c' d'>4) <c' d' fis' a'>4 | % m.35
  << { \voiceOne g'2.~^\sf } \new Voice { \voiceTwo <b d'>2 s4\p } >> \oneVoice | % m.36
  g'2.~ | % m.37

  g'2.~ | % m.38
  g'2 c'4( | % m.39
  <c' e'>8._\markup { \italic "cresc." } <d' f'!>16 <e' g'>4) c'4( | % m.40
  <a c' d' fis'!>8.\f <e' g'>16 <fis' a'>8-.) <g' b'>8-. <a' c''>8-. <b' d''>8-. | % m.41
  <c'' e''>8-._\markup { \italic "dimin." } <d'' fis''>8-. <e'' g''>8-. <fis'' a''>8-. <g'' b''>8-. <a'' c'''>8-. | % m.42
  <b'' d'''>8\p r8 <g'' b''>8 r8 <g'' b'' d'''>8 r8 | % m.43
  <g'' b'' d''' g'''>8 r8 r4 r4\fermata \bar "|." | % m.44
}

lh = {
  \clef bass
  \key g \major
  \time 3/4
  \partial 4

  <b d'>4( | % m.0
  <g d'>8. <a d'>16 <b d'>4) e'4( | % m.1
  d'8. c'16 b4) c'4( | % m.2
  b8. g16 e4) <a, a>4 | % m.3
  <d a>2 <b, b>4( | % m.4
  \grace s8 <e b>8. <e b>16 <e b>4) <a, a>4( | % m.5
  <d a>8. <d g>16 <d fis>4) <g, g>4( | % m.6

  <d a>8. <d g>16 <d fis>4) d,4 | % m.7
  <<
    {
      \voiceOne
      r4 r4 d4~ | % m.8
      d4 c8-. d8-. e8-. fis8-. | % m.9
      g4( d4) d4~ | % m.10
      d4 c8-. d8-. e8-. fis8-. | % m.11
      g4( d4) g4~ | % m.12
      \grace s8 g4. fis8-. g8-. ais8-. | % m.13
      b4( fis4)
    }
    \new Voice {
      \voiceTwo
      g,2. | % m.8
      g,2. | % m.9
      g,2. | % m.10
      g,2. | % m.11
      g,2. | % m.12
      \grace s8 e2. | % m.13
      b,2
    }
  >> \oneVoice <b, fis b>4( | % m.14

  \grace s8 <b, g>8. <ais, g>16 <b, g>4) <g, g>4 | % m.15
  d8. a,16 a2~^\sf | % m.16
  a4 a2~^\sf | % m.17
  a4 a2~^\sf | % m.18
  a4 a2~^\sf | % m.19
  a4 a2~^\sf | % m.20
  a4 a2~ | % m.21

  << { \voiceOne a4 a4 } \new Voice { \voiceTwo r8. d16 cis4 } >> \oneVoice a,4( | % m.22
  b,8. a,16 g,4) \voiceTwo a,4( | % m.23
  d4) \oneVoice d2~ | % m.24
  d4 d2~ | % m.25
  << { \voiceTwo d4 d2~ } \new Voice { \voiceOne a8. g16 fis4 s4 } >> \oneVoice | % m.26
  d4 d4. g8-. | % m.27
  fis8-. e8-. d8-. c8-. b,8-. a,8-. | % m.28
  g,8.( a16 b4) e'4( | % m.29

  d'8. c'16 b4) c'4( | % m.30
  b8. g16 e4) <a, a>4 | % m.31
  <d a>2 <b, b>4( | % m.32
  \grace s8 <e b>8. <e b>16 <e b>4) <a, a>4( | % m.33
  <d a>8. <d g>16 <d fis>4) <g, g>4( | % m.34
  <d a>8. <d g>16 <d fis>4) d,4 | % m.35
  << { s2 <b e'>4 } \\ { g,2 <e, e g>4 } >> | % m.36
  << { <a c'>8. b16 <a c'>4 d'4 } \\ { <a, g>8. a,16 <a, g>4 <d f!>4 } >> | % m.37

  << { b8. a16 g4 c'4 } \\ { <g, d f!>8. <g, c>16 <g, b, d f>4 <c e g>4 } >> | % m.38
  << { b8. a16 g4 <e g>4 } \\ { <g, d f!>8. <g, c>16 <g, b,>4 g,,4 } >> | % m.39
  << { g,8. g,16 g,4 g,4 } \\ { g,,2 g,,4 } >> | % m.40
  <g, d>2.~ | % m.41
  <g, d>2.~ | % m.42
  <g, d>8 r8 <d, d>8 r8 <b,, b,>8 r8 | % m.43
  <g,, g,>8 r8 r4 r4\fermata \bar "|." | % m.44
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
  \midi { \tempo 4 = 126 }
}
