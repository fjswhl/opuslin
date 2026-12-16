% Florence B. Price · Thumbnail Sketches of a Day in the Life of a Washerwoman
% Early four-movement version · Evening Shadows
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
  piece = "IV. Evening Shadows"
  copyright = \markup \with-url #"https://creativecommons.org/licenses/by-sa/4.0/" {
    "© 2021 Owain Evans · CC BY-SA 4.0 · Adapted by Opuslin"
  }
  tagline = \markup \with-url #"https://lilypond.org/" { "Engraved with LilyPond" }
}

global = {
  \key df \major
  \time 3/4
  \set Timing.beatBase = #1/4
  \set Timing.beamExceptions = #'()
  \tempo "Andantino"
}

laissezVibrerTieFix = \shape #'((0 . 0) (0 . 0) (0 . 0) (10 . 0)) LaissezVibrerTie
tieFix = \shape #'((0 . 0) (0 . 0) (0 . 0) (10 . 0)) Tie
right = \relative c'' {
  \global

  <<
    {
      \override Rest.staff-position = 0
      \stemNeutral
      \once \override Script.padding = 0.5
      <df f>2.\fermata |
      <d g>4( \beamPos #'(-1.3 . -1) <e a>8 <f bf> \tupletDown \tuplet 3/2 { \beamPos #'(-0.7 . -1.3) <g c>8 <f bf> <e a>) } |
      <d g>4( \tuplet 3/2 { \beamPos #'(-1.7 . -2.3) <e a>8 <d g> <c f> } <d_~ g~>4 |
      q) r \stemUp <bf, f'>( |
      af'2) \beamPos #'(1.7 . 2) <c, f>8( <df gf> |
      <bf af'>2) \beamPos #'(3 . 2.7) c'8( af |
      \beamPos #'(3 . 3.3) bf df) \beamPos #'(3.3 . 3) d( b \beamPos #'(2.3 . 1.7)<f! bf> bf,) |
      <g df'! f>2\fermata

      %<\tweak Accidental.extra-offset #'(0.6 . 0) cs es>8(
      \beamPos #'(0.7 . 1) <\accidX #0.6 cs es>8(

      <\accidX #0.15 d \accidX #0.1 fs> |
      <\accidX #0.3 df! g>4 \beamPos #'(2 . 2.3) <ef! af~>8 <f! af> a4) |
      \accidentalStyle Score.no-reset
      b2 b!4~ |
      b8 r\fermata
      \accidentalStyle Score.default
      \shape #'((0 . 0.3) (0 . 0.5) (0.5 . 0.5) (0.5 . 0.3)) Tie
      f!2~ |
      \stemUp f4 \stemNeutral \once \slurDashed ef'( df) |
      \shape #'((0 . 0) (-1 . -0.7) (0 . 0) (0 . 0)) Slur
      \tupletUp \tuplet 3/2 4 { \beamPos #'(2.3 . 1.7) bf8_( af c, \beamPos #'(1 . 1.3) df ef \textLengthOn f-"   ") \textLengthOff}
      bf,4\fermata |
      \beamPos #'(-0.3 . 0) b8( c) ef( d~) <b d~>4 |
      <e, \accidX #0.3 bf'! d>2(
      \once \override TupletBracket.shorten-pair = #'(0.1 . 0)
      \tupletDown \tuplet 3/2 { \beamPos #'(1.7 . 2.3) d'8 fs bf) } |
      <d g>4( \beamPos #'(-1.3 . -1) <e a>8 <f bf>
      \tupletDown \tuplet 3/2 { \beamPos #'(-0.7 . -1.3) <g c>8 <f bf> <e a>) } |
      <d g>4( \tuplet 3/2 { \beamPos #'(-1.7 . -2.3) <e a>8 <d g> <c f> } <d g>4) |
      r8
      \tempo "rit."
      \once \slurDashed <e a>( \beamPos #'(-1.7 . -2) <d g> <c f> <d g>4) |
      \tempo \markup { \hspace #-2 "a tempo" }
      \beamPos #'(-1.7 . -2) <ef! af!>8( <df! f>) <bf ef>4 <df f> |
      <ef, af> <df f> \clef bass \stemUp \beamPos #'(4.7 . 5) af8( bf) |
      \tempo \markup { \hspace #-1 { "poco rit." } \hspace #1 { "a tempo" } }
      \beamPos #'(5.7 . 6) c( ef df4)

      \clef treble df'( |
      ef8 <df f> <ef af>4 <f bf>8 <af df>) |
      \stemNeutral \beamPos #'(0.3 . 0) <bf ef>( <af df f>) \beamPos #'(-0.7 . -1) <ef af df>^.( <df f bf>^. \beamPos #'(-2 . -2.3) <bf ef af>^. <af df f>^.) |
      \stemUp <f bf ef>2_( <ef af df>4 |
      <bf f' bf>2.) |
      \tempo \markup { "meno mosso" \hspace #11 { "a tempo" } \hspace #14 { "rit." } }
      <f' bf ef>2_( <ef af df>4 |
      <bf f' bf>2) r4\fermata |
      \stemNeutral <d' g>4( \beamPos #'(-1.3 . -1) <e a>8 <f bf> \tuplet 3/2 { \beamPos #'(-0.7 . -1.3) <g c>8 <f bf> <e a>) } |
      <d g>4( \tuplet 3/2 { \beamPos #'(-1.7 . -2.3) <e a>8 <d g> <c f> } <d g>4) |
      \stemUp af'!2.~ |
      af2 r4 |\bar"|."
    }
    \\
    \relative c' {
      s1 * 3/4 * 3 |
      s8 s s s c( \accidX #0.2 df!) |
      \beamPos #'(-5 . -5.3) ef( bf~ <bf df>4) bf4( |
      ef8 f df4) <ef gf> |
      f <e a> s |
      s s \accidX #0.6 fs, |
      f!2 \beamPos #'(-6 . -6.3) e'8( a,) |
      \beamPos #'(-6.3 . -5.7) <gs e'!>8( <\accidX #0.15 b~ \accidX #0.1 fs'> <b e gs^~>4 <gs d' gs>~ |
      q8) s af4\rest
      \shape #'((0 . 0) (0 . 0) (-0.6 . 0) (-0.6 . 0)) Tie
      <\accidX #0.2 g \accidX #0.1 df'^~> |
      \once \stemUp df' s s |
      s1 * 3/4 |
      a4 c s |
      s1 * 3/4 * 5 |
      s4 s <c, gf'> |
      f2 \beamPos #'(-3 . -3.3) bff'8 af |
      bf!2. |
      s1 * 3/4 * 7 |
      <f bf ef!>2.~ |
      q2 s4 |

    }
    \\
    \relative c' {
      \stemDown
      s1 * 3/4 * 11 |
      bf!8_( af) s s s s |
    }
  >>
}

left = \relative c' {
  \global
  <<
    {
      \override Rest.staff-position = 0
      \stemNeutral \tieNeutral
      <f af>4 <df,, af'>2_\fermata |
      <g' bf d e>4 <bf d e \accidX #0.2 g>2 |
      <g bf d e>4 <bf d e \accidX #0.2 g>2~ |
      q4 r \tieUp <gf! af~> |
      \stemUp <f af>2 <gf af~>4 |
      <f af>2 <bf c>4 |
      \stemNeutral <af df>
      <\accidX #0.4 a, \accidX #0.4 d \accidX #0.1 fs c'>
      <bf ef g df'!> |
      <ef, bf'>2_\fermata <d a'>4 |
      <df! af'!>2 <c a' e'>4 |
      <b b'>2 <bf_~ bf'^~>4 |
      q8 r\fermata r4 <bff bff'> |
      %\beamPos #'(-1.3 . -0.7)
      %\beamPos #'(-2.3 . -1.7)
      <af af'> \beamPos #'(-1.3 . -0.7) f''8[( af df f]) |
      \override MultiMeasureRest.staff-position = 0
      R1 * 3/4\fermata |
      <fs,, ds'>4
      <\accidX #0.3 a \accidX #0.1 fs'>
      <\accidX #0.3 af \accidX #0.1 f'> |
      <c, g'>2. |
      \repeat unfold 2 { <g'' bf d e>4 <bf d e \accidX #0.2 g>2 } |
      <g bf d e>4 <bf d f g>2 |
      <af df! f af>2 \stemUp c8( df) |
      \once \stemDown af,2 <af, af'>4
      \stemNeutral \slurNeutral \tieNeutral
      <df af'>2 <eff'' gf>4 |
      <df f>2. |
      \clef treble \beamPos #'(3.3 . 3) <af' df>8( <f bf>~) \beamPos #'(2.3 . 2) q <ef af>_.( \beamPos #'(2 . 1.7) <df gf>_. <bf f'>_.) |
      \clef bass <af df>4 <df,, af'>2 |
      <gf df'>2. |
      <af' df>4 <df,, af'>2 |
      <gf df'>2 r4\fermata |
      \repeat unfold 2 { <g' bf d e>4 <bf d e \accidX #0.2 g>2 } |
      r4 <af df!>2~ |
      q r4 |

    }
    \\
    \relative c, {
      \stemDown
      s1 * 3/4 * 4 |
      \repeat unfold 2 { ef4\rest <df af'>2 } |
      s1 * 3/4 * 12 |
      s4 s <f'~ bf f'> |
      \stemUp f af s \stemDown |
    }
  >>
}
barSpace = { s1 * 3/4 }
dynamics = {
  \dynamicTextPos #'(0 . 1) \barSpace\pp |
  s4
  \override DynamicLineSpanner.Y-offset = 1
  \once \override Hairpin.shorten-pair = #'(1 . 0) s\< s |
  \once \override Hairpin.whiteout = ##t
  \once \override Hairpin.shorten-pair = #'(0 . 2.5)
  s\mp\> s s | s s\! s | \barSpace | \barSpace |
  \override DynamicTextSpanner.Y-offset = 2
  \override DynamicTextSpanner.to-barline = ##t
  \override DynamicTextSpanner.bound-details.right.text = \markup { \translate #'(0.64 . -0.6) \fontsize #-1 { " " \dynamic mf } }
  \barSpace \cresc | s2\! s4\p |
  \override DynamicTextSpanner.Y-offset = 0
  \revert DynamicTextSpanner.bound-details.right.text
  \once \override DynamicTextSpanner.whiteout = ##t
  \barSpace\cresc | s4 s s\mf | s \dynamicTextPos #'(0 . 1) s\mp s |
  \alterBroken Y-offset #'(1 0) Hairpin
  s s\< s |
  \override Hairpin.Y-offset = 2
  \barSpace\> | \dynamicTextPos #'(0 . -1)\barSpace\p |
  \override Hairpin.Y-offset = 0
  s4 s s\< |
  \override TextSpanner.whiteout = ##t
  \override TextSpanner.bound-details.left.text = "smorz."
  \override Hairpin.Y-offset = 0
  s\! s\pp\<\startTextSpan s | s\! s\> s\! |
  s4 s s\stopTextSpan | s4\mp s \once \override Hairpin.whiteout = ##t s\< | s s\! s |
  \once \override Hairpin.shorten-pair = #'(0 . 4) s\> s s\p | \barSpace\< | \barSpace\> |
  \barSpace\p | s2. | s\pp | s | \dynamicTextPos #'(0 . 1) s\p | s | \dynamicTextPos #'(0 . -0.2) s\pp | s |

}

mySpace = #'(14)
myStaffDist = \staffdist \mySpace
spacing = {
  \staffdist #'(15)
  \repeat unfold 6 { \barSpace \nb }\break \noPageBreak

  \systemPos #44 % 45
  %\myStaffDist
  \repeat unfold 6 { \barSpace \nb }\break \noPageBreak

  \systemPos #73.5 % 75
  %\myStaffDist
  \repeat unfold 6 { \barSpace \nb }\break \noPageBreak

  \systemPos #103.5 % 103.5
  %\myStaffDist
  \repeat unfold 7 { \barSpace \nb }\break \noPageBreak
  \staffdist #'(13)
  \repeat unfold 6 { s\nb }}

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

\score {
  \unfoldRepeats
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

  >>
  \midi { \tempo 4 = 66 }
}
