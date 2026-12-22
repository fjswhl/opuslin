\version "2.26.0"

\header {
  title = "18 Études de genre, Op. 109 — No. 16. La séparation"
  composer = "Friedrich Burgmüller (1806-1874)"
  tagline = ##f
}

right = {
  \clef treble
  \key ees \major
  \time 4/4
  \tempo "Allegro agitato" 4 = 152

  % Page 30 (p34), System 1 (m. 0-3)
  \partial 4
  \repeat volta 2 {
    r4 | % m.0
    \tuplet 3/2 { r8 <ees' g'>8[_\markup { \italic "con anima" } <ees' g'>8] }
    \tuplet 3/2 { r8 <ees' g'>8[ <ees' g'>8] }
    \tuplet 3/2 { r8 <ees' g'>8[ <ees' g'>8] }
    \tuplet 3/2 { r8 <ees' g'>8[ <ees' g'>8] } | % m.1
    \omit TupletNumber
    \omit TupletBracket
    \tuplet 3/2 { r8 <ees' g'>8[ <ees' g'>8] }
    \tuplet 3/2 { r8 <ees' g'>8[ <ees' g'>8] }
    \tuplet 3/2 { r8 <ees' g'>8[ <ees' g'>8] }
    \tuplet 3/2 { r8 <ees' g'>8[ <ees' g'>8] } | % m.2
    \tuplet 3/2 { r8 <f' aes'>8[ <f' aes'>8] }
    \tuplet 3/2 { r8 <ees' g'>8[ <ees' g'>8] }
    \tuplet 3/2 { r8 <f' g'>8[ <f' g'>8] }
    \tuplet 3/2 { r8 <ees' g'>8[ <ees' g'>8] } | % m.3

    % Page 30 (p34), System 2 (m. 4-6)
    \tuplet 3/2 { r8 <ees' g'>8[ <ees' g'>8] }
    \tuplet 3/2 { r8 <ees' ges' c''>8->[ <ees' ges' c''>8] }
    \tuplet 3/2 { r8 <d' f'>8[ <d' f'>8] }
    \tuplet 3/2 { r8 <d' g' aes'>8[ <d' g' aes'>8] } | % m.4
    \tuplet 3/2 { r8 <ees' g' ees''>8[\p <ees' g' ees''>8] }
    \tuplet 3/2 { r8 <ees' g' ees''>8[_\markup { \italic "cresc." } <ees' g' ees''>8] }
    \tuplet 3/2 { r8 <ees' aes' ees''>8[ <ees' aes' ees''>8] }
    \tuplet 3/2 { r8 <ees' aes' ees''>8[ <ees' aes' ees''>8] } | % m.5
    \tuplet 3/2 { r8 <ees' aes' ees''>8[ <ees' aes' ees''>8] }
    \tuplet 3/2 { r8 <ees' a'! ees''>8[ <ees' a' ees''>8] }
    \tuplet 3/2 { r8 <ees' bes' ees''>8[ <ees' bes' ees''>8] }
    \tuplet 3/2 { r8 <f' bes' f''>8[ <f' bes' f''>8] } | % m.6

    % Page 30 (p34), System 3 (m. 7-8)
    \tuplet 3/2 { r8 <g' bes' ees'' g''>8[\f <g' bes' ees'' g''>8] }
    \tuplet 3/2 { r8 <g' bes' ees''>8[ <g' bes' ees''>8] }
    \tuplet 3/2 { r8 <c' g' bes'>8[_\markup { \italic "espressivo" } <c' g' bes'>8] }
    \tuplet 3/2 { r8 <ees' g' aes'>8[ <ees' g' aes'>8] } | % m.7
    \tuplet 3/2 { r8 <ees' g' aes'>8[\p <ees' g' aes'>8] }
    \tuplet 3/2 { <ees' g' aes' bes'>8[ <ees' g' aes'>8 <ees' g' aes'>8] }
    <ees' g' ees''>4 % m.8 (3/4 balance with m.0 pickup)
  }

  % Page 30 (p34), System 3 bar 3 (1/4 pickup -> m. 9)
  \tuplet 3/2 { r8 <f' g'>8[^\markup { \italic "a tempo" } <f' g'>8] } |
  \tuplet 3/2 { r8 <f' bes' d''>8[\f <f' bes' d''>8] }
  \tuplet 3/2 { r8 <f' bes' d''>8[ <f' bes' d''>8] }
  \tuplet 3/2 { r8 <f' bes' d''>8[ <f' bes' d''>8] }
  \tuplet 3/2 { r8 <c' f' c''>8[ <c' f' c''>8] } | % m.9

  % Page 30 (p34), System 4 (m. 10-12)
  \tuplet 3/2 { r8 <ees' g' c''>8[-> <ees' g' c''>8] }
  \tuplet 3/2 { r8 <ees' g' c''>8[ <ees' g' c''>8] }
  \tuplet 3/2 { r8 <ees' f' g'>8[ <ees' f' g'>8] }
  \tuplet 3/2 { r8 <ees' g' a'! c''>8[ <ees' g' a' c''>8] } | % m.10
  \tuplet 3/2 { r8 <c' ees' c''>8[ <c' ees' c''>8] }
  \tuplet 3/2 { r8 <f' g' d''>8[ <f' g' d''>8] }
  \tuplet 3/2 { r8 <ees' g' d''>8[ <ees' g' d''>8] }
  \tuplet 3/2 { r8 <g' c'' ees''>8[ <g' c'' ees''>8] } | % m.11
  \tuplet 3/2 { r8 <c'' ees'' a''>8[\ff <c'' ees'' a''>8] }
  \tuplet 3/2 { r8 <cis' e' c''>8[^\markup { \italic "riten." }\sf <cis' e' c''>8] }
  \tuplet 3/2 { r8 <d' f' bes'>8[_\markup { \italic "dim." } <d' f' bes'>8] }
  \tuplet 3/2 { r8 <d' aes' bes'>8[^\markup { \italic "a tempo" } <d' aes' bes'>8] } | % m.12

  % Page 30 (p34), System 5 (m. 13-15)
  \tuplet 3/2 { r8 <ees' g' ees''>8[\p <ees' g' ees''>8] }
  \tuplet 3/2 { r8 <ees' g' ees''>8[_\markup { \italic "cresc." } <ees' g' ees''>8] }
  \tuplet 3/2 { r8 <ees' aes' ees''>8[ <ees' aes' ees''>8] }
  \tuplet 3/2 { r8 <ees' aes' ees''>8[ <ees' aes' ees''>8] } | % m.13
  \tuplet 3/2 { r8 <ees' aes' ees''>8[ <ees' aes' ees''>8] }
  \tuplet 3/2 { r8 <ees' a'! ees''>8[ <ees' a' ees''>8] }
  \tuplet 3/2 { r8 <ees' bes' ees''>8[ <ees' bes' ees''>8] }
  \tuplet 3/2 { r8 <f' bes' f''>8[ <f' bes' f''>8] } | % m.14
  \tuplet 3/2 { r8 <g' bes' ees'' g''>8[\f <g' bes' ees'' g''>8] }
  \tuplet 3/2 { r8 <g' bes' ees''>8[ <g' bes' ees''>8] }
  \tuplet 3/2 { r8 <c' g' bes'>8[_\markup { \italic "espressivo" } <c' g' bes'>8] }
  \tuplet 3/2 { r8 <ees' g' aes'>8[ <ees' g' aes'>8] } | % m.15

  % Page 31 (p35), System 1 (m. 16-18)
  \tuplet 3/2 { r8 <ees' g' aes'>8[\p <ees' g' aes'>8] }
  \tuplet 3/2 { <ees' g' aes' bes'>8[ <ees' g' aes'>8 <ees' g' aes'>8] }
  <ees' g' ees''>4
  \tuplet 3/2 { r8 <f' g'>8[^\markup { \italic "a tempo" } <f' g'>8] } | % m.16
  \tuplet 3/2 { r8 <f' bes' d''>8[\f <f' bes' d''>8] }
  \tuplet 3/2 { r8 <f' bes' d''>8[ <f' bes' d''>8] }
  \tuplet 3/2 { r8 <f' bes' d''>8[ <f' bes' d''>8] }
  \tuplet 3/2 { r8 <c' f' c''>8[ <c' f' c''>8] } | % m.17
  \tuplet 3/2 { r8 <ees' g' c''>8[ <ees' g' c''>8] }
  \tuplet 3/2 { r8 <ees' g' c''>8[ <ees' g' c''>8] }
  \tuplet 3/2 { r8 <ees' f' g'>8[ <ees' f' g'>8] }
  \tuplet 3/2 { r8 <ees' g' a'! c''>8[ <ees' g' a' c''>8] } | % m.18

  % Page 31 (p35), System 2 (m. 19-21)
  \tuplet 3/2 { r8 <c' ees' c''>8[ <c' ees' c''>8] }
  \tuplet 3/2 { r8 <f' g' d''>8[ <f' g' d''>8] }
  \tuplet 3/2 { r8 <ees' g' d''>8[ <ees' g' d''>8] }
  \tuplet 3/2 { r8 <g' c'' ees''>8[ <g' c'' ees''>8] } | % m.19
  \tuplet 3/2 { r8 <c'' ees'' a''>8[\ff <c'' ees'' a''>8] }
  \tuplet 3/2 { r8 <cis' e' c''>8[^\markup { \italic "riten." }\sf <cis' e' c''>8] }
  \tuplet 3/2 { r8 <d' f' bes'>8[_\markup { \italic "dim." } <d' f' bes'>8] }
  \tuplet 3/2 { r8 <d' aes' bes'>8[^\markup { \italic "a tempo" } <d' aes' bes'>8] } | % m.20
  \tuplet 3/2 { r8 <ees' g' ees''>8[\p <ees' g' ees''>8] }
  \tuplet 3/2 { r8 <ees' g' ees''>8[_\markup { \italic "cresc." } <ees' g' ees''>8] }
  \tuplet 3/2 { r8 <ees' aes' ees''>8[ <ees' aes' ees''>8] }
  \tuplet 3/2 { r8 <ees' aes' ees''>8[ <ees' aes' ees''>8] } | % m.21

  % Page 31 (p35), System 3 (m. 22-24)
  \tuplet 3/2 { r8 <ees' aes' ees''>8[ <ees' aes' ees''>8] }
  \tuplet 3/2 { r8 <ees' a'! ees''>8[ <ees' a' ees''>8] }
  \tuplet 3/2 { r8 <ees' bes' ees''>8[ <ees' bes' ees''>8] }
  \tuplet 3/2 { r8 <f' bes' f''>8[ <f' bes' f''>8] } | % m.22
  \tuplet 3/2 { r8 <g' bes' ees'' g''>8[\f <g' bes' ees'' g''>8] }
  \tuplet 3/2 { r8 <g' bes' ees''>8[ <g' bes' ees''>8] }
  \tuplet 3/2 { r8 <c' g' bes'>8[_\markup { \italic "espressivo" } <c' g' bes'>8] }
  \tuplet 3/2 { r8 <ees' g' aes'>8[ <ees' g' aes'>8] } | % m.23
  \tuplet 3/2 { r8 <ees' g' bes'>8[\p <ees' g' bes'>8] }
  \tuplet 3/2 { r8 <c' f' c''>8[ <c' f' c''>8] }
  \tuplet 3/2 { r8 <c' f' a'!>8[ <c' f' a'>8] }
  \tuplet 3/2 { r8 <bes des' aes'>8[ <bes des' aes'>8] } | % m.24

  % Page 31 (p35), System 4 (m. 25-27)
  \tuplet 3/2 { r8 <g ees' g'>8[ <g ees' g'>8] }
  \tuplet 3/2 { r8 <c' f' c''>8[ <c' f' c''>8] }
  \tuplet 3/2 { r8 <c' f' a'!>8[ <c' f' a'>8] }
  \tuplet 3/2 { r8 <bes des' aes'>8[ <bes des' aes'>8] } | % m.25
  \tuplet 3/2 { r8 <bes ees' g'>8[ <bes ees' g'>8] }
  \tuplet 3/2 { r8 <c' ees' f'>8[ <c' ees' f'>8] }
  \tuplet 3/2 { r8 <bes ees' g'>8[ <bes ees' g'>8] }
  \tuplet 3/2 { r8 <bes ees' g'>8[ <bes ees' g'>8] } | % m.26
  \tuplet 3/2 { r8 <ees' aes' bes'>8[->\f <ees' aes' bes'>8] }
  \tuplet 3/2 { r8 <ees' g' bes'>8[ <ees' g' bes'>8] }
  \tuplet 3/2 { r8 <d' f' bes'>8[ <d' f' bes'>8] }
  \tuplet 3/2 { r8 <c' ees' bes'>8[ <c' ees' bes'>8] } | % m.27

  % Page 31 (p35), System 5 (m. 28-31)
  \tuplet 3/2 { r8 <g bes ees'>8[\sf <g bes ees'>8] }
  \tuplet 3/2 { r8 <aes bes d'>8[ <aes bes d'>8] }
  \tuplet 3/2 { r8 <g bes ees'>8[ <g bes ees'>8] }
  \tuplet 3/2 { r8 <aes bes d'>8[ <aes bes d'>8] } | % m.28
  \tuplet 3/2 { r8 <g bes ees'>8[_\markup { \italic "dim." } <g bes ees'>8] }
  \tuplet 3/2 { r8 <aes bes d'>8[ <aes bes d'>8] }
  \tuplet 3/2 { r8 <g bes ees'>8[ <g bes ees'>8] }
  \tuplet 3/2 { r8 <aes bes d'>8[ <aes bes d'>8] } | % m.29
  <g ees' g'>4-.\p <g' bes' ees'' g''>4-.\sf r4 <ees' bes' ees'' g'' bes'' ees''' g'''>4-.\sf | % m.30
  <g bes ees'>2-^\ff r2 \bar "|." | % m.31
}

left = {
  \clef bass
  \key ees \major
  \time 4/4
  \set Staff.connectArpeggios = ##t

  % Page 30 (p34), System 1 (m. 0-3)
  \partial 4
  \repeat volta 2 {
    g,4\p\( | % m.0
    ees4\< g4 bes4 b!4\! | % m.1
    c'4\> a!4 bes4 ees4\! | % m.2
    <<
      {
        \voiceOne
        s4 bes4\sf\> <d~ ces'>4\arpeggio <d bes>4\! | % m.3
      }
      \new Voice {
        \voiceTwo
        d2 s2 |
      }
    >>
    \oneVoice

    % Page 30 (p34), System 2 (m. 4-6)
    c'4\> b!4 bes4\! g4\) | % m.4
    <ees, ees>4-v\p\sustainOn <g, g>4-v\sustainOff <bes, bes>4-^ <c c'>4-^ | % m.5
    <des des'>4-^\sf\< <aes, aes>4-^ <bes, bes>4-^ <b,,! b,!>4-^\! | % m.6

    % Page 30 (p34), System 3 (m. 7-8)
    <c c'>8-^\f\sustainOn r8 <ees,, ees,>4( <aes, aes>4\sustainOff <g, g>4) | % m.7
    <bes, bes>2\p\sustainOn <ees, ees>4\sustainOff % m.8 (3/4 balance with m.0 pickup)
  }

  % Page 30 (p34), System 3 bar 3 (1/4 pickup -> m. 9)
  <f, f>4-v |
  <d, d>4-v\f\sustainOn <f d'>4-^\sustainOff <d bes>4-^ <g, g>4-v | % m.9

  % Page 30 (p34), System 4 (m. 10-12)
  <aes, aes>4-v <f, f>4-v <aes, aes>4-v <g, g>4-v | % m.10
  <aes, aes>4-v\< <f,! f!>4-v <aes, aes>4-v <aes, aes>4-v\! | % m.11
  <ges, ges>4-v\ff\sustainOn <g, des'>2(\sf\>\sustainOff <g,! c'!>4)\! | % m.12

  % Page 30 (p34), System 5 (m. 13-15)
  <ees, ees>4-v\p\sustainOn <g, g>4-v\sustainOff <bes, bes>4-^ <c c'>4-^ | % m.13
  <des des'>4-^\sf\< <aes, aes>4-^ <bes, bes>4-^ <b,,! b,!>4-^\! | % m.14
  <c c'>8-^\f\sustainOn r8 <ees,, ees,>4( <aes, aes>4\sustainOff <g, g>4) | % m.15

  % Page 31 (p35), System 1 (m. 16-18)
  <bes, bes>2\p\sustainOn <ees, ees>4\sustainOff <f, f>4-v | % m.16
  <d, d>4-v\f\sustainOn <f d'>4-^\sustainOff <d bes>4-^ <g, g>4-v | % m.17
  <aes, aes>4-v <f, f>4-v <aes, aes>4-v <g, g>4-v | % m.18

  % Page 31 (p35), System 2 (m. 19-21)
  <aes, aes>4-v\< <f,! f!>4-v <aes, aes>4-v <aes, aes>4-v\! | % m.19
  <ges, ges>4-v\ff\sustainOn <g, des'>2(\sf\>\sustainOff <g,! c'!>4)\! | % m.20
  <ees, ees>4-v\p\sustainOn <g, g>4-v\sustainOff <bes, bes>4-^ <c c'>4-^ | % m.21

  % Page 31 (p35), System 3 (m. 22-24)
  <des des'>4-^\f\< <aes, aes>4-^ <bes, bes>4-^ <b,,! b,!>4-^\! | % m.22
  <c c'>8-^\f\sustainOn r8 <ees,, ees,>4( <aes, aes>4\sustainOff <g, g>4) | % m.23
  <c c'>4\p <aes, aes>4-> <a, f>4 <bes, g>4 | % m.24

  % Page 31 (p35), System 4 (m. 25-27)
  <c c'>4 <aes, aes>4-> <a, f>4 <bes, g>4 | % m.25
  <ees, ees>4\< <e,! e!>4 <f, f>4 <ges, ges>4\! | % m.26
  <bes,, bes,>4\f <ees,, ees,>4 <bes,, bes,>4 <bes,, bes,>4 | % m.27

  % Page 31 (p35), System 5 (m. 28-31)
  <bes, bes>4\sf\> <bes, aes>4 <bes, g>4 <bes, g>4\! | % m.28
  <bes, bes>4 <bes, aes>4 <bes, g>4 <bes, g>4 | % m.29
  <ees, ees>4-.\p\sustainOn <ees bes ees' g'>4-.\sf r4 r4\sustainOff | % m.30
  <ees, bes, ees>2-v\ff\sustainOn r2\sustainOff \bar "|." | % m.31
}

music = \new PianoStaff <<
  \new Staff = "right" \right
  \new Staff = "left" \left
>>

\score {
  \music
  \layout { }
}

\score {
  \unfoldRepeats { \music }
  \midi {
    \tempo 4 = 152
  }
}
