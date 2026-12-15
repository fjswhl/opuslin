\version "2.18.2"

% After lekro, Revision C (IMSLP #394565) · CC BY 4.0
% https://imslp.org/wiki/Special:ImagefromIndex/394565
% https://creativecommons.org/licenses/by/4.0/
% Opuslin: separated from the combined edition. Explicit time and MIDI tempo.
\pointAndClickOff

\header {
  title = "Einfache Praeludien für Schüler · No. 2"
  subtitle = "(Easy Preludes for Students), c. 1895"
  composer = "Clara Schumann (1819-1896)"
  tagline = "Copyright (c) lekro, 2015. Licensed under Creative Commons Attribution 4.0. Revision C."
}

rightTwo = \relative c' {
  \clef treble
  \time 4/4
  \tempo 4 = 80
  \key as \major
  <es as c>2 (<f as c>
  <f as f'> <es g bes>
  <es as es'> <des f as>
  <des fes g des'> <des fes as des>
  <des es bes' des> <c es as c>
  <f as f'> <fes beses fes'>
  <es as es'> <des g>
  <c as'>1\fermata)\bar "|."
}

leftTwo = \relative c {
  \clef bass
  \time 4/4
  \key as \major
  <as' c>2 (<f c'>
  <des as' des> <des bes'>
  <c as'> <c des f as>
  <bes fes' g> <as fes' as>
  <g es' bes'> <as es' as>
  <des as' des> <des beses' des>
  <es c'> <es bes'>
  <as, as'>1\fermata)
}

\score {
  \new PianoStaff = "piano2" \with {
    instrumentName = \markup{\fontsize #4 {"2."}}
  }
  <<
    \new Staff = "right2" {
      \rightTwo
    }
    \new Staff = "left2" {
      \leftTwo
    }
  >>
  \layout {
    \context {
      \Score
      \override SpacingSpanner.base-shortest-duration = #(ly:make-moment 1/16)
    }
  }
  \midi {
    \context {
      \Score
      tempoWholesPerMinute = #(ly:make-moment 80 4)
    }
  }

}
