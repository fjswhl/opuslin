% Florence B. Price · Thumbnail Sketches of a Day in the Life of a Washerwoman
% Early four-movement version · A Gay Moment
% Typesetting and editing © Owain Evans (2021). Adaptation by Opuslin.
% Source #677695 · https://imslp.org/wiki/Thumbnail_Sketches_of_a_Day_in_the_Life_of_a_Washerwoman_(Price,_Florence)
% CC BY-SA 4.0 · https://creativecommons.org/licenses/by-sa/4.0/
% Local includes expanded. Separate movement with a new title block,
% page layout and matching MIDI output. Playback tempo is editorial.

% pdfseparate -f 107 -l 111 carter_marquese_dm_voice.pdf %d-wash.pdf

% Thanks Kevin Barry, Ralf Mattes, Schneidy: "building pairs in music functions"
% http://lilypond.1069038.n5.nabble.com/building-pairs-in-music-functions-td173052.html
%
% And thanks always to the Lilypond team:
% Trevor Daniels, Dan Eble, Jonas Hahnfeld, Phil Holmes, David Kastrup, Werner Lemberg,
% James Lowe, Han-Wen Nienhuys, Jan Nieuwenhuizen, Carl Sorensen, Francisco Vila
% and past developers / contributors of Lilypond.

\version "2.26.0"
\language "english"
\paper { ragged-last-bottom = ##f }

distanceBetweenBeams = \override Score.Beam.length-fraction = #1.2

fingPos =
#(define-music-function
  (parser location extra-offset)
  (pair?)
  #{
    \once \override Fingering.extra-offset = #extra-offset
  #})


leftBracketAndStaccato = ^\markup \concat {
  { \translate #'(1 . -0.4) \fontsize #-5 "[" }
  \musicglyph #"scripts.staccato"
}
rightBracketAndTenuto = ^\markup \concat {
  { \translate #'(0 . -0.4) \musicglyph #"scripts.tenuto" }
  { \translate #'(0.1 . -0.75) \fontsize #-5 "]" }
}

accidX = #(define-music-function (num m)(number? ly:music?)
            #{
              \tweak Accidental.extra-offset #(cons num 0) #m
            #})

csr = { \change Staff = "right" \stemDown }
csl = { \change Staff = "left" \stemUp }

beamPos =
#(define-music-function
  (parser location beg-end)
  (pair?)
  #{
    \once \override Beam.positions = #beg-end
  #})

mycresc =
#(define-music-function (parser location mymarkup) (markup?)
   (make-music 'CrescendoEvent
     'span-direction START
     'span-type 'text
     'span-text mymarkup))

dynamicTextPos =
#(define-music-function (parser location x-and-y-pos)
   (pair?)
   #{
     \once \override DynamicText.extra-offset = #x-and-y-pos
   #})

barRestCentre =
\once \override Score.MultiMeasureRest.spacing-pair = #'(staff-bar . staff-bar)

spacingTest = #(define-music-function (parser location space-increment)
                 (number?)
                 #{
                   \newSpacingSection
                   \override Score.SpacingSpanner.spacing-increment = #space-increment
                 #})
revertSpacingTest = {
  \newSpacingSection
  \revert Score.SpacingSpanner.spacing-increment
}

nb = \noBreak

staffdist =
#(define-music-function (parser location distances)
   (number-list?)
   #{
     \overrideProperty
     Score.NonMusicalPaperColumn.
     line-break-system-details.alignment-distances
     #distances
   #})

systemPos =
#(define-music-function (parser location y-offset)
   (number?)
   #{
     \overrideProperty
     Score.NonMusicalPaperColumn.
     line-break-system-details.Y-offset
     #y-offset
   #})

\header {
  title = "Thumbnail Sketches"
  subtitle = "of a Day in the Life of a Washerwoman"
  composer = "Florence B. Price"
  arranger = "Edited by Owain Evans"
  piece = "III. A Gay Moment"
  copyright = \markup \with-url #"https://creativecommons.org/licenses/by-sa/4.0/" {
    "© 2021 Owain Evans · CC BY-SA 4.0 · Adapted by Opuslin"
  }
  tagline = \markup \with-url #"https://lilypond.org/" { "Engraved with LilyPond" }
}

global = {
  \key a \major
  %\numericTimeSignature
  \time 2/4
  \tempo "Tempo giusto"
  \distanceBetweenBeams

}

rhTopVoiceBi_iv = {
  \stemNeutral \slurNeutral \tieNeutral
  r16 \beamPos #'(3.7 . 4.3) <e a>8(
  <b' e>16_>) \beamPos #'(-3.3 . -3.3) q <a cs>( <b e>8) |
  r16 \beamPos #'(3.7 . 4.3) <e, a>8( <b' e>16_>) \beamPos #'(-3 . -3.6) q <gs cs>( a8) |
  \stemUp r16 \beamPos #'(5.3 . 5) a'8 e16 e8 e |
  fs16 e8 e16 \once \stemDown e4 |
}
rhBottomVoiceBi_iv = \relative c''' {
  s1 * 2/4 * 2 |
  s16 \beamPos #'(-3 . -3.3) a a, b \beamPos #'(-3.3 . -3.3) b <a cs> b8 |
  gs\rest \beamPos #'(-3.3 . -3) a16 b \beamPos #'(-3 . -3.6) b <gs cs> a8 |
}
rhTopVoiceBix_xii = \rhTopVoiceBi_iv
rhBottomVoiceBix_xii = \rhBottomVoiceBi_iv
rhTopVoiceBxxi_xxiv = \rhTopVoiceBi_iv
rhBottomVoiceBxxi_xxiv = \rhBottomVoiceBi_iv

lhTopVoiceBi_iii = \relative c' {
  <cs fs>4 <a, e'> |
  <cs' fs> r16 \beamPos #'(-2.3 . -2) <e, d'>( <a cs>8) |
  <cs fs>4 <a, e'> |
}
lhTopVoiceBi_iv = \relative c' {
  \lhTopVoiceBi_iii |
  <cs fs> r16 \beamPos #'(-2.3 . -2) <e, d'>( <a cs>8) |
}
lhTopVoiceBix_xii = \lhTopVoiceBi_iv
lhTopVoiceBxxi_xxiv = \lhTopVoiceBi_iv
lhTopVoiceBxxv_xxvii = \lhTopVoiceBi_iii

right = \relative c' {
  \global

  <<
    {
      \override Rest.staff-position = 0
      \repeat volta 2 { \rhTopVoiceBi_iv }
      \slurUp \tieUp
      b8^. b^. \beamPos #'(4 . 3.7) b16^.( cs^. a8^-) |
      \beamPos #'(4 . 3.7) cs16( b fs a_~) a4 |
      <a cs>8_. q_.
      \shape #'((0 . 0.4) (0 . 0.4) (0 . 0.4) (0 . 0.4)) Slur
      \once \override TextScript.extra-offset = #'(-0.5 . -1.92)
      cs16\leftBracketAndStaccato
      ( fs^.
      \once \override TextScript.extra-offset = #'(0.7 . -2.1)
      cs8\rightBracketAndTenuto) |
      \beamPos #'(5 . 4.7) e16( ds bs cs_~ \beamPos #'(4.3 . 4) cs bs fss gs) |
      \rhTopVoiceBix_xii |
      \beamPos #'(2 . 1.7) a,8 \slashedGrace { fs } e r4 |
      c16^( d a c_~ \beamPos #'(1 . 0.7) c b a8) |
      \beamPos #'(0 . -0.3) a \slashedGrace { \once \override Stem.length = 7.5 fs } e r4 |
      r8 r16
      \once \override Script.Y-offset = -3.5
      \shape #'((-0.5 . 2) (-0.5 . 2.3) (0.5 . 2.3) (0.5 . 2)) Tie
      <fs' a fs'>_>^~^( \beamPos #'(5 . 4.7) fs' e cs8) |
      \beamPos #'(2 . 1.7) a \slashedGrace { fs } e r4 |
      \beamPos #'(2.7 . 3.3) cs16( ds fs a~ \stemNeutral \beamPos #'(-3.3 . -2.7)a b cs8) |
      \stemUp b^. b^. \beamPos #'(4 . 3.7) b16^( cs a8) |
      \beamPos #'(4 . 3.7) cs16 b cs a^~ a4 |\bar"||"
      \rhTopVoiceBxxi_xxiv |
      \tieNeutral \slurUp d16\rest \beamPos #'(3.7 . 4.3) a8( <b e>16 q <a cs> <b e>8) |
      d16\rest \beamPos #'(3.7 . 4.3) a8( <b e>16 \beamPos #'(4.3 . 4) q <gs cs> a8_-) |
      fs'\rest \beamPos #'(4 . 4.3) a,16( <b e> q a <b e>8) |
      \stemUp r8 \slashedGrace {
        \once \override Slur.positions = #'(-1.5 . 0)
        cs_( } \beamPos #'(3.3 . 3) <d, gs b>_.[) <cs a'>_.] r |\bar"|."
    }
    \\
    \relative c' {

      \rhBottomVoiceBi_iv
      <fs a>2 |
      e |
      s4 a |
      gs cs,\rest |
      \rhBottomVoiceBix_xii |
      s2 |
      fs, |
      s |
      s4 * 1/4 s s \once \stemUp <fs'_~ a^~> q4 |
      s2 * 2 |
      q2 |
      \beamPos #'(-3.6 . -3.3) gs8. a16 a4 |
      \rhBottomVoiceBix_xii |
      e2~ |
      e |
      cs'_> |
      s
    }
    \\
    \relative c'' {
      % this voice is only for problematic ties that seem difficult to fix
      % only for note E
      \shiftOff
      \override Stem.stencil = ##f
      \override Flag.stencil = ##f
      \repeat unfold 4 {
        s16 s s
        \shape #'((0 . 0.3) (0 . 0.4) (0.8 . 0.4) (0.8 . 0.3)) Tie
        e~  e s s s |
      }

      s1 * 2/4 * 4 |
      \repeat unfold 4 {
        s16 s s
        \shape #'((0.6 . -0.2) (0.5 . -0.2) (0.4 . -0.2) (0.3 . -0.2)) Tie
        e~ e s s s |
      }

      s1 * 2/4 * 8 |
      \repeat unfold 7 {
        s16 s s
        \shape #'((0.6 . -0.2) (0.5 . -0.2) (0.4 . -0.2) (0.3 . -0.2)) Tie
        e~  e s s s |
      }


    }
    \\
    \relative c'' {
      % this voice is only for problematic ties that seem difficult to fix
      % only for note B
      \shiftOff
      \override Stem.stencil = ##f
      \override Flag.stencil = ##f
      \repeat unfold 4 { s16 s s b~ b s s s } |
      s1 * 2/4 * 4 |
      \repeat unfold 4 {
      s16 s s
      \shape #'((0.3 . 0.8) (0.1 . 1) (-0.4 . 1) (-0.6 . 0.8)) Tie
      b~ b s s s
      } |
      s1 * 2/4 * 8 |
      \repeat unfold 7 {
      s16 s s
      \shape #'((0.3 . 0.8) (0.1 . 1) (-0.4 . 1) (-0.6 . 0.8)) Tie
      b~ b s s s
      } |

    }
  >>
}

left = \relative c' {
  \global
  <<
    {
      \stemNeutral
      \override Rest.staff-position = 0
      \lhTopVoiceBi_iv
      \beamPos #'(0.3 . 0) d8^. cs^. \beamPos #'(-0.7 . -1) b^. a^. |
      cs4 \stemUp fs,16( cs e8) |
      \stemNeutral \beamPos #'(0.3 . 0) fs'^. e^. ds4 |
      e <e, gs d'> |
      \lhTopVoiceBix_xii
      r4 \beamPos #'(-0.7 . -1) fs'8 a, |
      <d,, a'>2 |
      r4 \beamPos #'(4 . 3.7) fs'8 a, |
      \stemDown \beamPos #'(-5 . -4.7) fs16( cs' a'8~) a4 |
      \stemNeutral r4 \beamPos #'(0 . -0.3)fs'8 a, |
      \tieNeutral r <b, a'>~ q4 |
      \beamPos #'(0.3 . 0) d'8^. cs^. \beamPos #'(-0.7 . -1) b^. a^. |
      <e d'>4 \beamPos #'(-3.7 . -4) <a cs>8 <a, e'> |

      \lhTopVoiceBxxi_xxiv
      \lhTopVoiceBxxv_xxvii
      r8 <e e'>_.[ <a e'>_.] r |

    }
    \\
    \relative c {
      s2 * 5 |
      s4 a |
    }
  >>
}
moveRightAHalf = \dynamicTextPos #'(0.5 . 0)
moveRightOne = \dynamicTextPos #'(1 . 0)
dynamics = {
  \dynamicTextPos #'(0.5 . 0.5) s2 * 4\mf |
  \dynamicTextPos #'(0.5 . 0.5) s2 * 3\mp |
  \override DynamicLineSpanner.Y-offset = 1
  s2\cresc | \moveRightAHalf s\mf | s |
  s2 * 3 | \moveRightAHalf s2\mp | \moveRightOne s\mf | s |
  s | s |
  % dificult fix whiteout central to "m" not the i
  s8\mycresc \markup { \italic di }
  \override DynamicTextSpanner.whiteout = ##t
  s\mycresc \markup { \hspace #-1 \italic m } s s |
  s4 s\p | \dynamicTextPos #'(0.5 . 0.5) s2\mf | s |
  s | s | \dynamicTextPos #'(0.5 . -0.5) s\mp | s | s | s8 \dynamicTextPos #'(0 . -0.5)s\p s s |

}
myspace = #'(13)
system_six_bars_of_two_four_time = {  \myspace \repeat unfold 6 { s2\nb }\break \noPageBreak }
spacing = {
  % allows b nat at bar 9 + \rhTopVoiceBix_xii, using variable, without having to rewrite it out
  \accidentalStyle Score.modern
  \staffdist \myspace
  \repeat unfold 4 { s2\nb } \break \noPageBreak
  \staffdist #'(14)
  \system_six_bars_of_two_four_time
  \staffdist #'(14)
  \system_six_bars_of_two_four_time
  \staffdist #'(13)
  \system_six_bars_of_two_four_time
  \staffdist #'(13.5)
  \system_six_bars_of_two_four_time
  }

\score {
  \new PianoStaff \with {
    instrumentName = ""
  } <<
    \new Staff = "right" \with {
      midiInstrument = "acoustic grand"
    } \right
    \new Dynamics = "Dynamics_pf" \dynamics
    \new Staff = "left" \with {
      midiInstrument = "acoustic grand"
    } { \clef bass \left }
    \new Dynamics = "spacing" \spacing
  >>
  \layout {
    \context {
      \Staff {
        \set extraNatural = ##f
        \override TupletBracket.bracket-visibility = ##t
      }
    }
  }
}

% Performance for III. Repeat the first four measures in every voice.
% The extra B and E stems in the layout carry ties. Link the notes
% directly in the sounding voices, without adding a second attack.
topPlayBi_iv = {
  \stemNeutral \slurNeutral \tieNeutral
  r16 \beamPos #'(3.7 . 4.3) <e a>8(
  <b' e>16~_>) \beamPos #'(-3.3 . -3.3) q <a cs>( <b e>8) |
  r16 \beamPos #'(3.7 . 4.3) <e, a>8( <b' e>16~_>) \beamPos #'(-3 . -3.6) q <gs cs>( a8) |
  \stemUp r16 \beamPos #'(5.3 . 5) a'8 e16~ e8 e |
  fs16 e8 e16~ \once \stemDown e4 |
}
innerPlayBi_iv = \relative c''' {
  s1 * 2/4 * 2 |
  s16 \beamPos #'(-3 . -3.3) s a, b~ \beamPos #'(-3.3 . -3.3) b <a cs> b8 |
  gs\rest \beamPos #'(-3.3 . -3) a16 b~ \beamPos #'(-3 . -3.6) b <gs cs> a8 |
}
topPlayBix_xii = \topPlayBi_iv
innerPlayBix_xii = \innerPlayBi_iv
topPlayBxxi_xxiv = \topPlayBi_iv
innerPlayBxxi_xxiv = \innerPlayBi_iv

rightPlay = \relative c' {
  \global

  <<
    {
      \override Rest.staff-position = 0
      \repeat volta 2 { \topPlayBi_iv }
      \slurUp \tieUp
      b8^. b^. \beamPos #'(4 . 3.7) b16^.( cs^. a8^-) |
      \beamPos #'(4 . 3.7) cs16( b fs a_~) a4 |
      <a cs>8_. q_.
      \shape #'((0 . 0.4) (0 . 0.4) (0 . 0.4) (0 . 0.4)) Slur
      \once \override TextScript.extra-offset = #'(-0.5 . -1.92)
      cs16\leftBracketAndStaccato
      ( fs^.
      \once \override TextScript.extra-offset = #'(0.7 . -2.1)
      cs8\rightBracketAndTenuto) |
      \beamPos #'(5 . 4.7) e16( ds bs cs_~ \beamPos #'(4.3 . 4) cs bs fss gs) |
      \topPlayBix_xii |
      \beamPos #'(2 . 1.7) a,8 \slashedGrace { fs } e r4 |
      c16^( d a c_~ \beamPos #'(1 . 0.7) c b a8) |
      \beamPos #'(0 . -0.3) a \slashedGrace { \once \override Stem.length = 7.5 fs } e r4 |
      r8 r16
      \once \override Script.Y-offset = -3.5
      \shape #'((-0.5 . 2) (-0.5 . 2.3) (0.5 . 2.3) (0.5 . 2)) Tie
      fs''_>^~^( \beamPos #'(5 . 4.7) fs e cs8) |
      \beamPos #'(2 . 1.7) a \slashedGrace { fs } e r4 |
      \beamPos #'(2.7 . 3.3) cs16( ds fs a~ \stemNeutral \beamPos #'(-3.3 . -2.7)a b cs8) |
      \stemUp b^. b^. \beamPos #'(4 . 3.7) b16^( cs a8) |
      \beamPos #'(4 . 3.7) cs16 b cs a^~ a4 |\bar"||"
      \topPlayBxxi_xxiv |
      \tieNeutral \slurUp d16\rest \beamPos #'(3.7 . 4.3) a8( <b e>16~ q <a cs> <b e>8) |
      d16\rest \beamPos #'(3.7 . 4.3) a8( <b e>16~ \beamPos #'(4.3 . 4) q <gs cs> a8_-) |
      fs'\rest \beamPos #'(4 . 4.3) a,16( <b e>~ q a <b e>8) |
      \stemUp r8 \slashedGrace {
        \once \override Slur.positions = #'(-1.5 . 0)
        cs_( } \beamPos #'(3.3 . 3) <d, gs b>_.[) <cs a'>_.] r |\bar"|."
    }
    \\
    \relative c' {

      \repeat volta 2 { \innerPlayBi_iv }
      <fs a>2 |
      e |
      s4 a |
      gs cs,\rest |
      \innerPlayBix_xii |
      s2 |
      fs, |
      s |
      s4 * 1/4 s s \once \stemUp <fs'_~ a^~> q4 |
      s2 * 2 |
      q2 |
      \beamPos #'(-3.6 . -3.3) gs8. s16 s4 |
      \innerPlayBix_xii |
      e2~ |
      e |
      cs'_> |
      s
    }
  >>
}
leftPlay = \relative c' {
  \global
  <<
    {
      \stemNeutral
      \override Rest.staff-position = 0
      \repeat volta 2 { \lhTopVoiceBi_iv }
      \beamPos #'(0.3 . 0) d8^. cs^. \beamPos #'(-0.7 . -1) b^. a^. |
      cs4 \stemUp fs,16( cs e8) |
      \stemNeutral \beamPos #'(0.3 . 0) fs'^. e^. ds4 |
      e <e, gs d'> |
      \lhTopVoiceBix_xii
      r4 \beamPos #'(-0.7 . -1) fs'8 a, |
      <d,, a'>2 |
      r4 \beamPos #'(4 . 3.7) fs'8 a, |
      \stemDown \beamPos #'(-5 . -4.7) fs16( cs' a'8~) a4 |
      \stemNeutral r4 \beamPos #'(0 . -0.3)fs'8 a, |
      \tieNeutral r <b, a'>~ q4 |
      \beamPos #'(0.3 . 0) d'8^. cs^. \beamPos #'(-0.7 . -1) b^. a^. |
      <e d'>4 \beamPos #'(-3.7 . -4) <a cs>8 <a, e'> |

      \lhTopVoiceBxxi_xxiv
      \lhTopVoiceBxxv_xxvii
      r8 <e e'>_.[ <a e'>_.] r |

    }
    \\
    \relative c {
      s2 * 9 |
      s4 a |
    }
  >>
}
dynamicsPlay = {
  \dynamicTextPos #'(0.5 . 0.5) s2 * 8\mf |
  \dynamicTextPos #'(0.5 . 0.5) s2 * 3\mp |
  \override DynamicLineSpanner.Y-offset = 1
  s2\cresc | \moveRightAHalf s\mf | s |
  s2 * 3 | \moveRightAHalf s2\mp | \moveRightOne s\mf | s |
  s | s |
  % dificult fix whiteout central to "m" not the i
  s8\mycresc \markup { \italic di }
  \override DynamicTextSpanner.whiteout = ##t
  s\mycresc \markup { \hspace #-1 \italic m } s s |
  s4 s\p | \dynamicTextPos #'(0.5 . 0.5) s2\mf | s |
  s | s | \dynamicTextPos #'(0.5 . -0.5) s\mp | s | s | s8 \dynamicTextPos #'(0 . -0.5)s\p s s |

}
myspace = #'(13)

\score {
  \unfoldRepeats
  \new PianoStaff \with {
    instrumentName = ""
  } <<
    \new Staff = "right" \with {
      midiInstrument = "acoustic grand"
    } \rightPlay
    \new Dynamics = "Dynamics_pf" \dynamicsPlay
    \new Staff = "left" \with {
      midiInstrument = "acoustic grand"
    } { \clef bass \leftPlay }

  >>
  \midi { \tempo 4 = 112 }
}
