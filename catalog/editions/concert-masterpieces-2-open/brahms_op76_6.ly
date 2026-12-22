\version "2.26.0"

\header {
  title = "Acht Klavierstücke, Op. 76 — No. 6. Intermezzo"
  composer = "Johannes Brahms (1833-1897)"
  tagline = ##f
}

rhS = \change Staff = "right"
lhS = \change Staff = "left"

global = {
  \key a \major
  \time 2/4
}

timing = {
  \tempo "Andante con moto" 4 = 66
  \repeat volta 2 {
    \set Timing.measureLength = #(ly:make-moment 1/4)
    s4 | % m.0
    \set Timing.measureLength = #(ly:make-moment 1/2)
    s2*7 | % m.1-7
    \set Timing.measureLength = #(ly:make-moment 1/4)
    s4 | % m.8a
    \set Timing.measureLength = #(ly:make-moment 1/2)
  }
  \repeat volta 2 {
    \set Timing.measureLength = #(ly:make-moment 1/4)
    s4 | % m.8b
    \set Timing.measureLength = #(ly:make-moment 1/2)
    s2*15 | % m.9-23
    \set Timing.measureLength = #(ly:make-moment 1/4)
    s4 | % m.24a
    \set Timing.measureLength = #(ly:make-moment 1/2)
  }
  \set Timing.measureLength = #(ly:make-moment 1/4)
  s4 | % m.24b
  \set Timing.measureLength = #(ly:make-moment 1/2)
  s2*67 | % m.25-91
  \set Timing.measureLength = #(ly:make-moment 1/4)
  s4 \bar "|." | % m.92
}

% Right-hand upper voice
rhOne = {
  \clef treble
  \global
  \mergeDifferentlyHeadedOn
  \mergeDifferentlyDottedOn

  % === Section A1 (m.0 - m.8a, repeated) ===
  \repeat volta 2 {
    s4 | % m.0 (pickup)

    \voiceOne
    d'4 s4 | % m.1
    gis'4 s4 | % m.2
    d'4 s4 | % m.3
    gis'4 e'4 | % m.4

    % Page 22, System 2 (m.5 - m.8a)
    \omit TupletNumber \omit TupletBracket
    \tuplet 3/2 { a''4( gis''4 fis''4) } | % m.5
    \oneVoice
    e''8(\> ais'8 cis''8 fis'8)\! | % m.6
    \voiceOne
    b'4 dis'4( | % m.7
    e'4) | % m.8a
  }

  % === Section A2 (m.8b - m.24a, repeated) ===
  \repeat volta 2 {
    s4^\markup { \italic "dolce" } | % m.8b

    \voiceOne
    <dis' fis'>4 s4 | % m.9

    % Page 22, System 3 (m.10 - m.14)
    <dis' fis'>4 s4 | % m.10
    \tuplet 3/2 { cis''4( cis''4 cis''4 } | % m.11
    \tuplet 3/2 { cis''4 cis''4 cis''4) } | % m.12
    \tuplet 3/2 { cis''4( cis''4 cis''4 } | % m.13
    \tuplet 3/2 { cis''4 cis''4 cis''4) } | % m.14

    % Page 22, System 4 (m.15 - m.19)
    \undo \omit TupletNumber
    \tuplet 3/2 { cis''4^\markup { \italic "rit." }( ais'4-- fis'4-- } | % m.15
    \tuplet 3/2 { <b! d'!>4 <bis dis'>8)\fermata } s4 | % m.16
    \omit TupletNumber
    d'!4 s4 | % m.17
    gis'4 s4 | % m.18
    dis'4 s4 | % m.19

    % Page 22, System 5 (m.20 - m.24a)
    a'4 e'4 | % m.20
    \tuplet 3/2 { d''4( cis''4 b'4) } | % m.21
    <b'>8(\arpeggio\< eis''8\> fis''8 a''8)\! | % m.22
    ais'8(\> b'8 d''8 gis'8 | % m.23
    a'4)\! | % m.24a
  }

  % === Section B (m.24b - m.58, F-sharp minor, grazioso) ===
  \oneVoice
  cis''8(\p_\markup { \italic "grazioso" } d''8 | % m.24b

  % Page 23, System 1 (m.25 - m.29)
  cis''8 a''8 gis''8 eis''8 | % m.25
  cis''8 \acciaccatura e''8 d''8 cis''8 b'8 | % m.26
  a'8 \acciaccatura d''8 cis''8 b'8 a'8) | % m.27
  \voiceOne
  s4 cis''8(\< d''8 | % m.28
  \oneVoice
  cis''8\! a''8 gis''8 fis''8 | % m.29

  % Page 23, System 2 (m.30 - m.34)
  bis'8 \acciaccatura gis''8 fis''8 e''8 cis''8 | % m.30
  a'8 \acciaccatura e''8 dis''8 cis''8 gis'8 | % m.31
  \voiceOne
  a'8 fis'8) cis''4~( | % m.32
  cis''8\< d''!8\!\> cis''8) d''8(\! | % m.33
  \oneVoice
  <fis' a' cis''>8\arpeggio a''8 gis''8 eis''8 | % m.34

  % Page 23, System 3 (m.35 - m.40)
  cis''8 \acciaccatura e''8 d''8 cis''8 b'8 | % m.35
  a'8 \acciaccatura d''8 cis''8 b'8 a'8) | % m.36
  \voiceOne
  s4 cis''8(\< d''8 | % m.37
  \oneVoice
  cis''8\! a''8 gis''8 fis''8 | % m.38
  bis'8 \acciaccatura gis''8 fis''8 e''8 cis''8 | % m.39
  a'8 \acciaccatura e''8 dis''8 cis''8 gis'8 | % m.40

  % Page 23, System 4 (m.41 - m.46)
  \voiceOne
  a'8 fis'8) cis''4~( | % m.41
  cis''8\< d''!8\!\> cis''8) d''8(\! | % m.42
  \oneVoice
  <fis' ais' cis''>8\arpeggio\< a''!8 g''!8 e''8)\! | % m.43
  \voiceOne
  s4 cis''8( d''8 | % m.44
  \oneVoice
  d''8\p a''!8 g''!8 e''8) | % m.45
  \voiceOne
  s4 cis''8(\< d''8 | % m.46

  % Page 23, System 5 (m.47 - m.52)
  cis''8 a''8 g''!8 eis''8 | % m.47
  fis''8 d''8 b'8 ais'8)\! | % m.48
  cis''4.(\f\> d''8)\! | % m.49
  cis''4.(\> bis'8)\! | % m.50
  \undo \omit TupletNumber
  cis''4~( \tuplet 3/2 { cis''4 d''8) } | % m.51
  cis''4~( \tuplet 3/2 { cis''4 bis'8) } | % m.52
  \omit TupletNumber

  % Page 23, System 6 (m.53 - m.58)
  cis''4 a'8( fis'8) | % m.53
  fis'2~ | % m.54
  fis'8 gis'8( fis'8) gis'8( | % m.55
  fis'2~) | % m.56
  fis'8\> eis'8( fis'8) eis'8( | % m.57
  fis'4.)\! r8 | % m.58

  % === Section A' (m.59 - m.92, Recapitulation & Coda) ===
  % Page 24, System 1 (m.59 - m.64)
  \oneVoice
  r4 s4 | % m.59
  \voiceOne
  d'4 s4 | % m.60
  gis'4 s4 | % m.61
  d'4 s4 | % m.62
  gis'4 e'4 | % m.63
  \tuplet 3/2 { a''4( gis''4 fis''4) } | % m.64

  % Page 24, System 2 (m.65 - m.69)
  \oneVoice
  e''8(\> ais'8 cis''8 fis'8)\! | % m.65
  \voiceOne
  b'4 dis'4( | % m.66
  e'4) s4^\markup { \italic "dolce" } | % m.67
  <dis' fis'>4 s4 | % m.68
  <dis' fis'>4 s4 | % m.69

  % Page 24, System 3 (m.70 - m.75)
  \tuplet 3/2 { cis''4( cis''4 cis''4 } | % m.70
  \tuplet 3/2 { cis''4 cis''4 cis''4) } | % m.71
  \tuplet 3/2 { cis''4( cis''4 cis''4 } | % m.72
  \tuplet 3/2 { cis''4 cis''4 cis''4) } | % m.73
  \undo \omit TupletNumber
  \tuplet 3/2 { cis''4^\markup { \italic "rit." }( ais'4-- fis'4-- } | % m.74
  \tuplet 3/2 { <b! d'!>4 <bis dis'>8)\fermata } s4 | % m.75
  \omit TupletNumber

  % Page 24, System 4 (m.76 - m.80)
  d'!4 s4 | % m.76
  gis'4 s4 | % m.77
  dis'4 s4 | % m.78
  a'4 e'4 | % m.79
  \tuplet 3/2 { d''4( cis''4 b'4) } | % m.80

  % Page 24, System 5 (m.81 - m.85)
  <b'>8(\arpeggio\< eis''8\> fis''8 a''8)\! | % m.81
  ais'8(\> b'8 d''8 gis'8 | % m.82
  a'4)\! e''8-.(^\markup { \italic "più dolce" } fis''8-.) | % m.83
  e''2~ | % m.84
  e''8 r8 a'8-.( b'8-.) | % m.85

  % Page 24, System 6 (m.86 - m.92)
  a'2~ | % m.86
  a'8 r8 \clef bass b8-.( cis'8-.) | % m.87
  b4 b8-.( cis'8-.) | % m.88
  b4^\markup { \italic "dim." } b8-.( cis'8-.) | % m.89
  \set tieWaitForNote = ##t
  cis'4 \clef treble \tuplet 3/2 { <d'~ e'~>8^\markup { \italic "espr." }(\p\< d''8~ a'8~ } | % m.90
  <d' e' a' d''>4\!\> <cis' a' cis''>4)\!\pp | % m.91
  \unset tieWaitForNote
  \oneVoice
  r4 \bar "|." | % m.92
}

% Right-hand lower / inner voice
rhTwo = {
  \clef treble
  \global
  \voiceTwo
  \omit TupletNumber \omit TupletBracket

  % === Section A1 (m.0 - m.8a) ===
  \repeat volta 2 {
    s4 | % m.0
    s4 cis'4 | % m.1
    s2 | % m.2
    s4 cis'4 | % m.3
    s2 | % m.4
    \tuplet 3/2 { dis''8[ a'8 e''8 } \tuplet 3/2 { gis'8 dis''8 fis'8] } | % m.5
    s2 | % m.6
    s2 | % m.7
    s4 | % m.8a
  }

  % === Section A2 (m.8b - m.24a) ===
  \repeat volta 2 {
    s4 | % m.8b
    s2 | % m.9
    s4 gis4 | % m.10
    \tuplet 3/2 { gis'8[_\markup { \italic "ben legato" } cis'8 gis'8 } \tuplet 3/2 { cis'8 fis'8 cis'8] } | % m.11
    \tuplet 3/2 { eis'8[ cis'8 eis'8 } \tuplet 3/2 { cis'8 dis'8 cis'8] } | % m.12
    \tuplet 3/2 { ais'8[\< cis'8 ais'8 } \tuplet 3/2 { cis'8 gis'8 cis'8] } | % m.13
    \tuplet 3/2 { fisis'8[ cis'8 fisis'8 } \tuplet 3/2 { cis'8 eis'8 cis'8~]\! } | % m.14
    \tuplet 3/2 { <cis' dis'>2. } | % m.15
    s2 | % m.16
    s4 cis'4 | % m.17
    s2 | % m.18
    s4 cis'!4 | % m.19
    s2 | % m.20
    \tuplet 3/2 { a'8[_\markup { \italic "espressivo" } e'8 a'8 } \tuplet 3/2 { d'8 gis'8 cis'8] } | % m.21
    <d' a'>4\arpeggio <a'~ dis''>4 | % m.22
    <d'! a'!>4. s8 | % m.23
    s4 | % m.24a
  }

  % === Section B (m.24b - m.58) ===
  s4 | % m.24b
  s2*3 | % m.25-27
  eis'8[( \acciaccatura b'8 a'8 gis'8)] r8 | % m.28
  s2*3 | % m.29-31
  <bis dis'>4 <cis' eis'>8-.([ <dis' fis'>8-.]) | % m.32
  <e'! g'!>4 <eis' gis'>4 | % m.33
  s2*3 | % m.34-36
  eis'8[( \acciaccatura b'8 a'8 gis'8)] r8 | % m.37
  s2*3 | % m.38-40
  <bis dis'>4 <cis' eis'>8-.([ <dis' fis'>8-.]) | % m.41
  <e'! g'!>4 <eis' gis'>4 | % m.42
  s2 | % m.43
  d''8[(\> cis''8 ais'8)]\! r8 | % m.44
  s2 | % m.45
  d''8[( cis''8 bes'8)] r8 | % m.46
  <g'! a'>2 | % m.47
  <fis' a'>4 <fis' a'>4 | % m.48
  r8 a'8[( gis'8 eis'8)] | % m.49
  r8 gis'8[( fis'8 e'8)] | % m.50
  \undo \omit TupletNumber
  \tuplet 3/2 { r8 cis'8[( fis'8 } \omit TupletNumber \tuplet 3/2 { eis'8 d'8 b'8)] } | % m.51
  \undo \omit TupletNumber
  \tuplet 3/2 { r8 cis'8[( b'8 } \omit TupletNumber \tuplet 3/2 { a'8 bis8 fis'8)] } | % m.52
  r4 <b eis'>4 | % m.53
  s4 <fis ais>8-.([ <gis b>8-.]) | % m.54
  <a! bis>4( <ais cis'>4) | % m.55
  r4 <b d'!>8-.([ <a c'!>8-.]) | % m.56
  <gis b>4 gis4 | % m.57
  fis4. s8 | % m.58

  % === Section A' (m.59 - m.92) ===
  s2 | % m.59
  s4 cis'4 | % m.60
  s2 | % m.61
  s4 cis'4 | % m.62
  s2 | % m.63
  \tuplet 3/2 { dis''8[ a'8 e''8 } \tuplet 3/2 { gis'8 dis''8 fis'8] } | % m.64
  s2*2 | % m.65-66
  s2 | % m.67
  s2 | % m.68
  s4 gis4 | % m.69
  \tuplet 3/2 { gis'8[_\markup { \italic "ben legato" } cis'8 gis'8 } \tuplet 3/2 { cis'8 fis'8 cis'8] } | % m.70
  \tuplet 3/2 { eis'8[ cis'8 eis'8 } \tuplet 3/2 { cis'8 dis'8 cis'8] } | % m.71
  \tuplet 3/2 { ais'8[\< cis'8 ais'8 } \tuplet 3/2 { cis'8 gis'8 cis'8] } | % m.72
  \tuplet 3/2 { fisis'8[ cis'8 fisis'8 } \tuplet 3/2 { cis'8 eis'8 cis'8~]\! } | % m.73
  \tuplet 3/2 { <cis' dis'>2. } | % m.74
  s2 | % m.75
  s4 cis'4 | % m.76
  s2 | % m.77
  s4 cis'!4 | % m.78
  s2 | % m.79
  \tuplet 3/2 { a'8[_\markup { \italic "espressivo" } e'8 a'8 } \tuplet 3/2 { d'8 gis'8 cis'8] } | % m.80
  <d' a'>4\arpeggio <a'~ dis''>4 | % m.81
  <d'! a'!>4. s8 | % m.82
  s2 | % m.83
  r8 cis''8-.([ b'8-. g'!8-.]) | % m.84
  e'8 d'4( cis'8) | % m.85
  r8 fis'8-.([ e'8-. cis'8-.]) | % m.86
  gis!8( f!4) \clef bass e8~ | % m.87
  e8\< f!4 e8~ | % m.88
  e8\!\> f!4 e8~ | % m.89
  e4\! \clef treble s4 | % m.90
  s2 | % m.91
  s4 | % m.92
}

% Left-hand upper / cross-staff triplet voice
lhOne = {
  \clef bass
  \global
  \voiceOne
  \mergeDifferentlyHeadedOn
  \mergeDifferentlyDottedOn

  % === Section A1 (m.0 - m.8a) ===
  \repeat volta 2 {
    \tuplet 3/2 { e8\p[( \rhS \voiceTwo e'8\> a8] } | % m.0
    \tuplet 3/2 { \tag #'layout { d'8[ } \tag #'midi { s8 } \lhS \voiceOne d8\! gis8)] }
      \omit TupletNumber \omit TupletBracket
      \tuplet 3/2 { \rhS \voiceOne \tag #'layout { cis'8[( } \tag #'midi { s8( } a'8\> fis'8] } | % m.1
    \tuplet 3/2 { \voiceTwo \tag #'layout { gis'8[ } \tag #'midi { s8 } a8\! e'8)] }
      \tuplet 3/2 { \lhS \voiceOne e8[( \rhS \voiceTwo e'8\> a8] } | % m.2
    \tuplet 3/2 { \tag #'layout { d'8[ } \tag #'midi { s8 } \lhS \voiceOne d8\! gis8)] }
      \tuplet 3/2 { \rhS \voiceOne \tag #'layout { cis'8[( } \tag #'midi { s8( } a'8\> fis'8] } | % m.3
    \tuplet 3/2 { \voiceTwo \tag #'layout { gis'8[ } \tag #'midi { s8 } a8\! dis'8)] }
      \tuplet 3/2 { \tag #'layout { e'8[(\< } \tag #'midi { s8(\< } e''8 b'8)]\! } \lhS \voiceOne | % m.4

    s2 | % m.5
    s2 | % m.6
    \tuplet 3/2 { \rhS \voiceTwo \tag #'layout { b'8[( } \tag #'midi { s8( } \lhS \voiceOne a8 <a cis'>8~] }
      \tuplet 3/2 { <a cis'>8[ <gis b>8 <fis a>8~)] } | % m.7
    \tuplet 3/2 { <fis a>8[ <e gis>8] r8 } | % m.8a
  }

  % === Section A2 (m.8b - m.24a) ===
  \repeat volta 2 {
    \tuplet 3/2 { eis8[( \rhS \voiceTwo <cis' eis'>8\< gis8] } | % m.8b
    \tuplet 3/2 { \tag #'layout { <dis' fis'>8[\!\> } \tag #'midi { s8\!\> } \lhS \voiceOne fis8\! gis8)] }
      \tuplet 3/2 { eis8[( \rhS \voiceTwo <cis' eis'>8\< gis8] } | % m.9
    \tuplet 3/2 { \tag #'layout { <dis' fis'>8[\!\> } \tag #'midi { s8\!\> } ais8\! dis'8)] }
      \tuplet 3/2 { \voiceOne \tag #'layout { gis8[(\< } \tag #'midi { s8(\< } <eis' gis'>8 cis'8)]\! } \lhS \voiceOne | % m.10

    s2*5 | % m.11-15
    s4 \tuplet 3/2 { e!8[( \rhS \voiceTwo e'!8\> a8] } | % m.16
    \tuplet 3/2 { \tag #'layout { d'8[ } \tag #'midi { s8 } \lhS \voiceOne d8\! gis8)] }
      \tuplet 3/2 { \rhS \voiceOne \tag #'layout { cis'8[( } \tag #'midi { s8( } a'8\> fis'8] } | % m.17
    \tuplet 3/2 { \voiceTwo \tag #'layout { gis'8[ } \tag #'midi { s8 } a8\! e'8)] }
      \tuplet 3/2 { \lhS \voiceOne e8[( \rhS \voiceTwo e'8\> a8] } | % m.18
    \tuplet 3/2 { \tag #'layout { dis'8[ } \tag #'midi { s8 } \lhS \voiceOne dis8\! gis8)] }
      \tuplet 3/2 { \rhS \voiceOne \tag #'layout { cis'!8[( } \tag #'midi { s8( } a'8\< dis'8] } | % m.19
    \tuplet 3/2 { \voiceTwo \tag #'layout { a'8[ } \tag #'midi { s8 } b8 fis'8)] }
      \tuplet 3/2 { \tag #'layout { e'8[( } \tag #'midi { s8( } e''8 bes'8)]\! } \lhS \voiceOne | % m.20

    s2*2 | % m.21-22
    \oneVoice
    \tuplet 3/2 { e,8[( b,8 e8 } \tuplet 3/2 { gis8 e8 \rhS \voiceTwo e'8~)] } | % m.23
    \tuplet 3/2 { e'4 s8 } \lhS \voiceOne | % m.24a
  }

  % === Section B (m.24b - m.58) ===
  s4 | % m.24b
  s2*32 | % m.25-56
  s4 d4 | % m.57 (held inner d4 on beat 2)
  s2 | % m.58

  % === Section A' (m.59 - m.92) ===
  \voiceOne
  s4 \undo \omit TupletNumber \tuplet 3/2 { e8\p[( \rhS \voiceTwo e'8\> a8] } | % m.59
  \tuplet 3/2 { \tag #'layout { d'8[ } \tag #'midi { s8 } \lhS \voiceOne d8\! gis8)] }
    \omit TupletNumber
    \tuplet 3/2 { \rhS \voiceOne \tag #'layout { cis'8[( } \tag #'midi { s8( } a'8\> fis'8] } | % m.60
  \tuplet 3/2 { \voiceTwo \tag #'layout { gis'8[ } \tag #'midi { s8 } a8\! e'8)] }
    \tuplet 3/2 { \lhS \voiceOne e8[( \rhS \voiceTwo e'8\> a8] } | % m.61
  \tuplet 3/2 { \tag #'layout { d'8[ } \tag #'midi { s8 } \lhS \voiceOne d8\! gis8)] }
    \tuplet 3/2 { \rhS \voiceOne \tag #'layout { cis'8[( } \tag #'midi { s8( } a'8\> fis'8] } | % m.62
  \tuplet 3/2 { \voiceTwo \tag #'layout { gis'8[ } \tag #'midi { s8 } a8\! dis'8)] }
    \tuplet 3/2 { \tag #'layout { e'8[(\< } \tag #'midi { s8(\< } e''8 b'8)]\! } \lhS \voiceOne | % m.63

  s2*2 | % m.64-65
  \tuplet 3/2 { \rhS \voiceTwo \tag #'layout { b'8[( } \tag #'midi { s8( } \lhS \voiceOne a8 <a cis'>8~] }
    \tuplet 3/2 { <a cis'>8[ <gis b>8 <fis a>8~)] } | % m.66
  \tuplet 3/2 { <fis a>8[ <e gis>8] r8 } \tuplet 3/2 { eis8[( \rhS \voiceTwo <cis' eis'>8\< gis8] } | % m.67
  \tuplet 3/2 { \tag #'layout { <dis' fis'>8[\!\> } \tag #'midi { s8\!\> } \lhS \voiceOne fis8\! gis8)] }
    \tuplet 3/2 { eis8[( \rhS \voiceTwo <cis' eis'>8\< gis8] } | % m.68
  \tuplet 3/2 { \tag #'layout { <dis' fis'>8[\!\> } \tag #'midi { s8\!\> } ais8\! dis'8)] }
    \tuplet 3/2 { \voiceOne \tag #'layout { gis8[(\< } \tag #'midi { s8(\< } <eis' gis'>8 cis'8)]\! } \lhS \voiceOne | % m.69

  s2*5 | % m.70-74
  s4 \tuplet 3/2 { e!8[( \rhS \voiceTwo e'!8\> a8] } | % m.75
  \tuplet 3/2 { \tag #'layout { d'8[ } \tag #'midi { s8 } \lhS \voiceOne d8\! gis8)] }
    \tuplet 3/2 { \rhS \voiceOne \tag #'layout { cis'8[( } \tag #'midi { s8( } a'8\> fis'8] } | % m.76
  \tuplet 3/2 { \voiceTwo \tag #'layout { gis'8[ } \tag #'midi { s8 } a8\! e'8)] }
    \tuplet 3/2 { \lhS \voiceOne e8[( \rhS \voiceTwo e'8\> a8] } | % m.77
  \tuplet 3/2 { \tag #'layout { dis'8[ } \tag #'midi { s8 } \lhS \voiceOne dis8\! gis8)] }
    \tuplet 3/2 { \rhS \voiceOne \tag #'layout { cis'!8[( } \tag #'midi { s8( } a'8\< dis'8] } | % m.78
  \tuplet 3/2 { \voiceTwo \tag #'layout { a'8[ } \tag #'midi { s8 } b8 fis'8)] }
    \tuplet 3/2 { \tag #'layout { e'8[( } \tag #'midi { s8( } e''8 bes'8)]\! } \lhS \voiceOne | % m.79

  s2*2 | % m.80-81
  \oneVoice
  \tuplet 3/2 { e,8[( b,8 e8 } \tuplet 3/2 { gis8 e8 \rhS \voiceTwo e'8~)] } | % m.82
  \tuplet 3/2 { e'4 s8 } \lhS \voiceOne s4 | % m.83
  s2*8 | % m.84-91
  s4 | % m.92
}

% Left-hand bass / accompaniment voice
lhTwo = {
  \clef bass
  \global
  \voiceTwo
  \omit TupletNumber \omit TupletBracket

  % === Section A1 (m.0 - m.8a) ===
  \repeat volta 2 {
    r8\sustainOn <cis, cis>8~ | % m.0
    <cis, cis>8[ <b,, b,>8\sustainOff] r8\sustainOn <d, d>8~ | % m.1
    <d, d>8[ <cis, cis>8\sustainOff] r8\sustainOn <a, cis>8~ | % m.2
    <a, cis>8[ <b,, b,>8\sustainOff] r8_\markup { \italic "Ped. simile" } <d f!>8~ | % m.3
    <d f!>8[ <bis, dis>8] r8 <cis, cis>8( | % m.4

    % Page 22, System 2 (m.5 - m.8a)
    \oneVoice
    <b,, b,>4 <a,, a,>4) | % m.5
    \tuplet 3/2 { gis,,8[( gis,8 e8 } \tuplet 3/2 { a,8 cis8 a8)] } | % m.6
    \voiceTwo
    <fis,, fis,>4( <b,, b,>4) | % m.7
    \tuplet 3/2 { e,8[( \tag #'layout { e8 } \tag #'midi { s8 } d!8)] } | % m.8a
  }

  % === Section A2 (m.8b - m.24a) ===
  \repeat volta 2 {
    r8 <cis, cis>8~ | % m.8b
    <cis, cis>8[ <bis,, bis,>8] r8 <cis, cis>8~ | % m.9

    % Page 22, System 3 (m.10 - m.14)
    <cis, cis>8[ <bis,, bis,>8] r8 <b,,! b,!>8( | % m.10
    \oneVoice
    <ais,, ais,>4 <a,,! a,!>4 | % m.11
    <gis,, gis,>4 <fisis,, fisis,>4 | % m.12
    <fis,, fis,>4 <eis,, eis,>4 | % m.13
    <dis,, dis,>4\sustainOn <dis fisis>4)\sustainOff | % m.14

    % Page 22, System 4 (m.15 - m.19)
    \undo \omit TupletNumber
    \tuplet 3/2 { gis,,8\sustainOn( dis,4 } \tuplet 3/2 { gis,4 dis8 } | % m.15
    \tuplet 3/2 { <gis,~ eis>4\sustainOff <gis, fis>8)\fermata }
      \omit TupletNumber \voiceTwo r8\sustainOn <cis, cis>8~ | % m.16
    <cis, cis>8[ <b,, b,>8\sustainOff] r8\sustainOn <d, d>8~ | % m.17
    <d, d>8[ <cis, cis>8\sustainOff] r8_\markup { \italic "Ped. simile" } <c,! c!>8~ | % m.18
    <c,! c!>8[ <b,, b,>8] r8 <a, fis>8~ | % m.19

    % Page 22, System 5 (m.20 - m.24a)
    <a, fis>8[ <gis, gis>8] r8 <g,! g!>8( | % m.20
    \oneVoice
    <fis, a, fis>4 <e, a, e>4) | % m.21
    \tuplet 3/2 { eis,8\sustainOn[( b,8 eis8)] } \tuplet 3/2 { b,,8[( b,8 fis8)] } | % m.22
    s4\sustainOff\sustainOn s4 | % m.23 (notes in lhOne)
    \voiceOne
    \tuplet 3/2 { a,8\sustainOff\sustainOn[( e8 \rhS \voiceTwo cis'8)] } \lhS \voiceTwo | % m.24a
  }

  % === Section B (m.24b - m.58) ===
  \oneVoice
  r4\sustainOff | % m.24b

  % Page 23, System 1 (m.25 - m.29)
  \tuplet 3/2 { fis,8_\markup { \italic "col Ped." }[( cis8 cis'8 } \tuplet 3/2 { b8 gis8 d'8)] } | % m.25
  \tuplet 3/2 { fis,8[( cis8 b8 } \tuplet 3/2 { a8 eis8 d'8)] } | % m.26
  \tuplet 3/2 { fis,8[( cis8 a8 } \tuplet 3/2 { eis8 d8 cis'8)] } | % m.27
  \tuplet 3/2 { fis,8[( cis8 b8) } <fis a>8] r8 | % m.28
  \tuplet 3/2 { e,8[( cis8 e8 } \tuplet 3/2 { cis'8 fis8 fis'8)] } | % m.29

  % Page 23, System 2 (m.30 - m.34)
  \tuplet 3/2 { e,8[( dis8 a8 } \tuplet 3/2 { gis8 cis8 fis8)] } | % m.30
  \tuplet 3/2 { e,8[( bis,8 fis8 } \tuplet 3/2 { e8 cis8 e8)] } | % m.31
  \tuplet 3/2 { fis,8[( dis8 a8)] } \tuplet 3/2 { cis,8\sustainOn[( cis8 gis8)] } | % m.32
  \tuplet 3/2 { ais8\sustainOff\sustainOn[( g!8 cis8 } \tuplet 3/2 { b8\sustainOff\sustainOn gis8 cis8)] } | % m.33
  \tuplet 3/2 { fis,8\sustainOff_\markup { \italic "Ped. sempre" }[( cis8 cis'8 } \tuplet 3/2 { b8 gis8 d'8)] } | % m.34

  % Page 23, System 3 (m.35 - m.40)
  \tuplet 3/2 { fis,8[( cis8 b8 } \tuplet 3/2 { a8 eis8 d'8)] } | % m.35
  \tuplet 3/2 { fis,8[( cis8 a8 } \tuplet 3/2 { eis8 d8 cis'8)] } | % m.36
  \tuplet 3/2 { fis,8[( cis8 b8) } <fis a>8] r8 | % m.37
  \tuplet 3/2 { e,8[( cis8 e8 } \tuplet 3/2 { cis'8 fis8 fis'8)] } | % m.38
  \tuplet 3/2 { e,8[( dis8 a8 } \tuplet 3/2 { gis8 cis8 fis8)] } | % m.39
  \tuplet 3/2 { e,8[( bis,8 fis8 } \tuplet 3/2 { e8 cis8 e8)] } | % m.40

  % Page 23, System 4 (m.41 - m.46)
  \tuplet 3/2 { fis,8[( dis8 a8)] } \tuplet 3/2 { cis,8[( cis8 gis8)] } | % m.41
  \tuplet 3/2 { ais8[( g!8 cis8 } \tuplet 3/2 { b8 gis8 cis8)] } | % m.42
  \tuplet 3/2 { fis,,8\sustainOn[( fis,8 cis8 } \tuplet 3/2 { e8 cis8 g!8 } | % m.43
  \tuplet 3/2 { ais8 g!8 cis'8 } e'8)] r8\sustainOff | % m.44
  \tuplet 3/2 { e,8\sustainOn[( ais,8 cis8 } \tuplet 3/2 { e8 cis8 g!8 } | % m.45
  \tuplet 3/2 { bes8 g!8 e'8 } g'!8)] r8\sustainOff | % m.46

  % Page 23, System 5 (m.47 - m.52)
  \tuplet 3/2 { a,,8\sustainOn[( a,8 e8 } \tuplet 3/2 { a8 g!8 cis'8)]\sustainOff } | % m.47
  \tuplet 3/2 { d,8\sustainOn[( a,8 d8 } \tuplet 3/2 { fis8 d8 a8)]\sustainOff } | % m.48
  \tuplet 3/2 { cis,8\sustainOn[( cis8 gis8 } \tuplet 3/2 { eis8\sustainOff\sustainOn cis8 b8)] } | % m.49
  \tuplet 3/2 { cis,8\sustainOff_\markup { \italic "Ped. simile" }[( cis8 b8 } \tuplet 3/2 { a8 cis8 fis8)] } | % m.50
  cis,8 a8[(\< gis8 eis8)]\! | % m.51
  cis,8 gis8[(\< fis8 d8)]\! | % m.52

  % Page 23, System 6 (m.53 - m.58)
  \tuplet 3/2 { cis,8\sustainOn[( cis8 eis8 } \tuplet 3/2 { gis8 cis8 cis'8)]\sustainOff } | % m.53
  \tuplet 3/2 { fis,,8\sustainOn[( fis,8 ais,8 } \tuplet 3/2 { cis8 fis,8 fis8)]\sustainOff } | % m.54
  \tuplet 3/2 { dis8\sustainOn[( fis,8 fis8)] } \tuplet 3/2 { e!8\sustainOff\sustainOn[( fis,8 fis8)]\sustainOff } | % m.55
  \tuplet 3/2 { fis,,8\sustainOn[( fis,8 b,8 } \tuplet 3/2 { dis8 fis,8 fis8)]\sustainOff } | % m.56
  \set tieWaitForNote = ##t
  \voiceTwo
  \tuplet 3/2 { d8\sustainOn[( fis,8 gis8)] } \tuplet 3/2 { b,8[( fis,8~ gis8)] } | % m.57
  \oneVoice
  <fis, a, cis>4.\sustainOff r8 | % m.58
  \unset tieWaitForNote

  % === Section A' (m.59 - m.92) ===
  % Page 24, System 1 (m.59 - m.64)
  \voiceTwo
  r4 r8_\markup { \italic "Ped. come prima" } <cis, cis>8~ | % m.59
  <cis, cis>8[ <b,, b,>8] r8 <d, d>8~ | % m.60
  <d, d>8[ <cis, cis>8] r8 <a, cis>8~ | % m.61
  <a, cis>8[ <b,, b,>8] r8 <d f!>8~ | % m.62
  <d f!>8[ <bis, dis>8] r8 <cis, cis>8( | % m.63
  \oneVoice
  <b,, b,>4 <a,, a,>4) | % m.64

  % Page 24, System 2 (m.65 - m.69)
  \tuplet 3/2 { gis,,8[( gis,8 e8 } \tuplet 3/2 { a,8 cis8 a8)] } | % m.65
  \voiceTwo
  <fis,, fis,>4( <b,, b,>4) | % m.66
  \tuplet 3/2 { e,8[( \tag #'layout { e8 } \tag #'midi { s8 } d!8)] } r8 <cis, cis>8~ | % m.67
  <cis, cis>8[ <bis,, bis,>8] r8 <cis, cis>8~ | % m.68
  <cis, cis>8[ <bis,, bis,>8] r8 <b,,! b,!>8( | % m.69

  % Page 24, System 3 (m.70 - m.75)
  \oneVoice
  <ais,, ais,>4 <a,,! a,!>4 | % m.70
  <gis,, gis,>4 <fisis,, fisis,>4 | % m.71
  <fis,, fis,>4 <eis,, eis,>4 | % m.72
  <dis,, dis,>4 <dis fisis>4) | % m.73
  \undo \omit TupletNumber
  \tuplet 3/2 { gis,,8\sustainOn( dis,4 } \tuplet 3/2 { gis,4 dis8 } | % m.74
  \tuplet 3/2 { <gis,~ eis>4\sustainOff <gis, fis>8)\fermata }
    \omit TupletNumber \voiceTwo r8\sustainOn <cis, cis>8~ | % m.75

  % Page 24, System 4 (m.76 - m.80)
  <cis, cis>8[ <b,, b,>8\sustainOff] r8_\markup { \italic "Ped. simile" } <d, d>8~ | % m.76
  <d, d>8[ <cis, cis>8] r8 <c,! c!>8~ | % m.77
  <c,! c!>8[ <b,, b,>8] r8 <a, fis>8~ | % m.78
  <a, fis>8[ <gis, gis>8] r8 <g,! g!>8( | % m.79
  \oneVoice
  <fis, a, fis>4 <e, a, e>4) | % m.80

  % Page 24, System 5 (m.81 - m.85)
  \tuplet 3/2 { eis,8\sustainOn[( b,8 eis8)] } \tuplet 3/2 { b,,8[( b,8 fis8)] } | % m.81
  s4\sustainOff\sustainOn s4 | % m.82 (notes in lhOne)
  \voiceOne
  \tuplet 3/2 { a,8\sustainOff\sustainOn[( e8 \rhS \voiceTwo cis'8)] } \lhS \oneVoice r4\sustainOff | % m.83
  \tuplet 3/2 { a,8\sustainOn[( e8 e'8 } \tuplet 3/2 { d'8 e8 b8 } | % m.84
  \tuplet 3/2 { g!8 a,8 fis8~ } \tuplet 3/2 { fis8\sustainOff a,8 e8)] } | % m.85

  % Page 24, System 6 (m.86 - m.92)
  \tuplet 3/2 { a,,8\sustainOn[( a,8 a8 } \tuplet 3/2 { fis8 a,8 d8)] } | % m.86
  \tuplet 3/2 { cis8\sustainOff[( a,,8 b,8~] } \tuplet 3/2 { b,8[ a,,8 a,8~)] } | % m.87
  \tuplet 3/2 { a,8[( a,,8 b,8~] } \tuplet 3/2 { b,8[ a,,8 a,8~)] } | % m.88
  \set tieWaitForNote = ##t
  \tuplet 3/2 { a,8[( a,,8 b,8~] } \tuplet 3/2 { b,8[ a,,8~ a,8~)] } | % m.89
  <a,, a,>4\sustainOn <a, e b>4~ | % m.90
  \unset tieWaitForNote
  <a, e b>4 <a, e a>4\sustainOff | % m.91
  r4 \bar "|." | % m.92
}

music = \new PianoStaff \with { connectArpeggios = ##t } <<
  \new Staff = "right" <<
    \new Voice = "rh1" \rhOne
    \new Voice = "rh2" \rhTwo
  >>
  \new Staff = "left" <<
    \new Voice = "lh1" \lhOne
    \new Voice = "lh2" \lhTwo
    \new NullVoice \timing
  >>
>>

\score {
  \keepWithTag #'layout \music
  \layout { }
}

\score {
  \unfoldRepeats \keepWithTag #'midi \music
  \midi {
    \tempo 4 = 66
  }
}
