\version "2.18.2"

% After lekro, Revision C (IMSLP #394565) · CC BY 4.0
% https://imslp.org/wiki/Special:ImagefromIndex/394565
% https://creativecommons.org/licenses/by/4.0/
% Opuslin: separated from the combined edition. Explicit time and MIDI tempo.
\pointAndClickOff

\header {
  title = "Einfache Praeludien für Schüler · No. 1"
  subtitle = "(Easy Preludes for Students), c. 1895"
  composer = "Clara Schumann (1819-1896)"
  tagline = "Copyright (c) lekro, 2015. Licensed under Creative Commons Attribution 4.0. Revision C."
}

rightOne = \relative c' {
  \clef treble
  \time 4/4
  \tempo 4 = 60
  <e g c>4\p (<e a c> <f a c> <f a d>
  <e g c>) <f b> (<e c'>) <d gis>
  (<c a'>)\slurUp \shape #'((0 . 1)(0 . 0)(0 . 1)(0 . -5)) Slur <bes e> (<a f'> <as d>
  <g c g'>2 \change Staff = "left1" \voiceOne <f g b>
  <e g c>1) \bar "|."
}

leftOne = \relative c {
  \clef bass
  \time 4/4
  \stemDown
  c'4 (a f d
  g) <gis d'> (<a c>) <e b'>
  (<f a>)\slurDown \shape #'((0 . -.5)(0 . -2)(-1 . -1)(0 . 1)) Slur <cis g'!> (<d f> <f, f'>
  <g e'>2 \voiceTwo <g d'>
  <c, c'>1)
}

\score {
  \new PianoStaff = "piano1" \with {
    instrumentName = \markup{\fontsize #4 {"1."}}
  }
  <<
    \new Staff = "right1" {
      \rightOne
    }
    \new Staff = "left1" {
      \leftOne
    }
  >>
  \layout {
    \context {
      \Score
      \override SpacingSpanner.base-shortest-duration = #(ly:make-moment 1/24)
    }
  }
  \midi {
    \context {
      \Score
      tempoWholesPerMinute = #(ly:make-moment 60 4)
    }
  }
}
