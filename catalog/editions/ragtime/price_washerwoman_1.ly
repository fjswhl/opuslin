% Florence B. Price · Thumbnail Sketches of a Day in the Life of a Washerwoman
% Early four-movement version · Morning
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
  piece = "I. Morning"
  copyright = \markup \with-url #"https://creativecommons.org/licenses/by-sa/4.0/" {
    "© 2021 Owain Evans · CC BY-SA 4.0 · Adapted by Opuslin"
  }
  tagline = \markup \with-url #"https://lilypond.org/" { "Engraved with LilyPond" }
}

global = {
  \key gf \major
  \numericTimeSignature
  \time 4/4
  \tempo "Andante"
}

rhBvii_x = \repeat unfold 4 { \stemNeutral <ef af>2( <f bf>) } |
rhBxxviii_xxxi = \rhBvii_x

lhBvii_x = \repeat unfold 4 { \stemNeutral <gf' df'>2( <ef bf'>) } |
lhBxxviii_xxxi = \lhBvii_x

right = \relative c' {
  \global
  <<
    {
      \distanceBetweenBeams
      \stemNeutral
      <gf bf>2_( <g b> |
      <b ds> <bf d>) |
      <bff df! g>_( <af c fs> |
      <e' af c> <ef g b>) |
      \once \slurDashed
      <gf! bf! d gf!>( <bf c ef gf bf> |
      <ef gf bf ef>1\fermata) |
      \rhBvii_x
      \repeat unfold 2 {
        \shape #'((0 . 0) (0 . 0) (0 . 1) (0 . -1.5)) Slur
        \beamPos #'(0 . -0.3) df'16( af bf gf \beamPos #'(0.3 . -0.3) ef' af, bf gf
        \beamPos #'(0 . -0.3) df' af  bf gf \beamPos #'(0.3 . -0.3) ef' af, bf gf)
      }

      \textLengthOn
      \shape #'((0 . 0) (-4 . -1) (-0.3 . 7) (0 . 0)) Slur
      \pitchedTrill

      e'2\startTrillSpan( fs \grace {

        \beamPos #'(-3.7 . -4.3)
        e8\stopTrillSpan c a \csl e-"  ")
      } \csr bf2\rest |
      \textLengthOff

      \stemUp \grace { \beamPos #'(2.8 . 3) af8( df bf } \stemNeutral ef2)
      \tuplet 3/2 { \once \slurDashed \beamPos #'(3.7 . 4) <ef, af>8_( <f bf> <gf c> } <f af df>4) |
      \stemUp \beamPos #'(3 . 2.7) bf8( \tuplet 3/2 { af16 bf af } gf2.) |
      \stemNeutral \slurNeutral <gf bf!>2( <g b>) |
      \slurDashed <ef g b ef>( <d fs bf d>) |
      <g b ef g>( <fs gs b d fs>) \slurSolid |
      \stemUp <bf! c f! bf!>1 |
      \stemNeutral <e, af c>4 <\accidX #0.6 ds \accidX #0.6 fs cs'>
      \once \override TupletBracket.positions = #'(3.7 . 4)
      %\once \override TupletBracket.staff-padding = 0.5
      \tuplet 3/2 { \once \stemDown < f bf! d>4 <g b ef> <af c e> } |
      \stemUp \once\slurUp f'!( ef! df! bf) |
      gf8( bf4 af8) gf( d ff gf) \clef bass |
      \stemNeutral \tieNeutral \tupletDown
      <bf,, d gf bf>4~( \tuplet 3/2 { \beamPos #'(-4 . -3.7) <bf bf'>8 <b b'> <c c'>) }
      <df f! a df!>4( \tuplet 3/2 { \beamPos #'(-2.3 . -2) <d fs gs b d>8 <e e'> <fs fs'>) } \clef treble |
      \beamPos #'(3 . 3.3) <\accidX #0.2 af! \accidX #0.2 af'!> <a a'>
      \once \tupletUp \tuplet 3/2 {
        \beamPos #'(3.7 . 4.3) <bf df gf bf>8 <\accidX #0.2 df! \accidX #0.2 df'!> <gf gf'>
      } <df' gf bf df>2 |

      \once \override Staff.OttavaBracket.staff-padding = 3.5
      \ottava #1
      \tupletNeutral \tuplet 3/2 { <gf bf d gf>8 <af af'> <a a'> } <bf cf ef gf bf>4
      bf\rest <f \accidX #0.2 af df f> \ottava #0 %\clef bass |
      \stemUp bf,8\rest <df,, df'>4^( <ef ef'>8) q2 \clef treble |
      <bf' df gf bf>2 <b d f gs b>4\fermata bf'\rest |
      \rhBxxviii_xxxi |
      \stemUp \tieUp
      bf,2\rest <df gf bf df>~ |
      q1 |\bar"|."
    }
    \\
    \relative c' {
      s1 * 14 |
      <bf ef>2 c\rest |
      s1 * 3 |
      ef8\rest <bf' d g>4 <af c f!>8~ \beamPos #'(-3.7 . -4.3) q <f! af ef'> <f af bf> <f g b> |
      s1 |
      <gf! bf!>2 gf |
      s1 * 2 |
      <\accidX #0.2 c, gf'>4 s s s |
      s1 |
      s8
      \once \override Stem.length = 7.5
      <gf bf>4. \once \override Slur.positions = #'(-7 . -7) af4( gf) |
      s1 * 5 |
      gf1~ |
      gf |
    }
  >>
}

left = \relative c {
  \global
  <<
    {
      \stemUp
      \override Rest.staff-position = 0
      \override MultiMeasureRest.staff-position = 0
      \distanceBetweenBeams
      df2( d |
      f e) |
      ef!( d |
      <df! bf'> <f b>) |
      \once \slurDashed
      <e bf'! d>_( <ef af c gf'> |
      <bf' ff' af>1\fermata) |
      \clef treble \stemNeutral
      \lhBvii_x |
      \stemUp \repeat unfold 4 { bf'8\rest \beamPos #'(4 . 3.7) bf( df gf,) } |
      \stemNeutral
      <fs c' e>2 c'4 bf\rest \clef bass |
      \grace { s8 s s } <df,, bf' gf'>2
      \once \tupletDown \tuplet 3/2 { \once\slurDashed \beamPos #'(-2 . -1.7) <gf c>8( <af df> <bf ef~> } \stemUp <c ef>4) |
      f,8\rest df( ef df \beamPos #'(5.7 . 6) gf af bf df) |
      <b d>1 |
      \stemNeutral \tuplet 3/2 2 { <g, ef'>4 <b g'> <ef b'>
                                   \once \override TupletBracket.staff-padding = 2
                                   <fs c'> <d bf'> <fs c'>
      } |
      \stemUp <f! b ef>2 <b, e gs d'> |
      gf''8\rest g4 f8~ \beamPos #'(7.3 . 6.7) f ef d <df ef> |
      \stemNeutral <bf c>4 <a b>
      \once \override TupletBracket.positions = #'(6 . 6.3)
      %\once \override TupletBracket.staff-padding = 3
      \tuplet 3/2 { <\accidX #0.3 af c d> <g b ef> <gf c e> } |
      \stemUp f'( ef! df! bf) |
      <d, af' c>1 |
      <gf,, gf'>2 <f f'>4 <e e'> |
      \beamPos #'(0 . -0.3) <ef! ef'!>8 <eff eff'> <df df'>4 \clef treble \stemNeutral <bf''' df ef! gf bf>2 |
      <ff' bf d>4 <ef af cf gf'> \clef bass <df,,, df'> <cf''' df f! af cf> |
      <gf,, gf'>2 <cf gf'>_\markup { \lower #8 " " } |% markup as vertical spacing
      \stemUp <df' gf> <d f>4\fermata d\rest \clef treble |
      \lhBxxviii_xxxi |
      \clef bass
      \stemUp ef2\rest <bf df gf bf>~ |
      q1 |
    }
    \\
    \relative c {
      \repeat unfold 2 { gf1~ | gf | } gf | <gf, gf'>_\fermata |
      s1 * 4 |
      df'''1 |
      df |
      s1 |
      s4 s s df,8\rest \once \slurDashed df( |
      gf,1) |
      gf'2( f) |
      s1 |
      gf,4\rest g c,\rest e |
      \stemUp \slashedGrace { \once\slurDashed <bf! bf'!>8( } <bf' f' af d>1) |
      s1 |
      \stemDown <\accidX #0.3 df! bf'!>1 |
      gf,2\rest gf |
      s1 * 4 |
      gf2~ gf4\fermata s |
      df'''!2 s | % quick fix add cautionary at bar 28
      s1 * 3 |
      <gf,,,, gf'>1~ |
      q |
    }
  >>
}

dynamics = {
  \override DynamicTextSpanner.whiteout = ##t
  s1\pp | s\mycresc "cres" | s\mycresc "cen" | s |
  %\once \override DynamicTextSpanner.to-barline = ##t
  \once \override DynamicTextSpanner.bound-details.right.padding = #1.5
  s\mycresc "do" | s\ff |
  \dynamicTextPos #'(1 . 0) s\mp | s |
  s | s | s\p | s | s\mp |
  s\mf | s8 s\dim s4\! s s |
  s2\mp s\mycresc \markup { \hspace #-1 "cres" } | s1\mycresc "cen" |

  s\mycresc "do" |
  \once \override DynamicTextSpanner.style = #'none
  s\mycresc \markup { \dynamic f } | s | s\mf | s2 s8\> s s s\! |
  s2\mycresc "cres" s\mycresc "cen" |
  \once \override DynamicTextSpanner.to-barline = ##t
  s1\mycresc "do" | s\ff | \dynamicTextPos #'(1.8 . -0.5)s\mf |
  s | \dynamicTextPos #'(0 . 1) s\mp | s | s | s | s\ff | s |


}

myspace = #'(12)
nb = \noBreak
spacing = {

  \repeat unfold 8 { s1 \nb } |\break \noPageBreak

  \systemPos #71
  \staffdist #'(13)
  % attempt at adjusting spacing but not entirely convinced,
  % but better with than without
  \repeat unfold 2 { \spacingTest #5 s | \nb }
  \repeat unfold 2 { \spacingTest #1 s | \nb }|
  \spacingTest #1/2 s | \break \noPageBreak
  \revertSpacingTest

  \systemPos #104
  \staffdist #'(15)
  \grace { s8 s s } \repeat unfold 5 {  s1 \nb } |\break \noPageBreak
  \systemPos #136
  \staffdist #'(15)
  \grace { s8 } \repeat unfold 4 { s1 \nb } |
  \pageBreak

  \staffdist #'(14.5)
  \repeat unfold 4 { s1 \nb } |\break \noPageBreak
  \staffdist #'(15.5)
  \spacingTest #1.5 s1 | \nb \repeat unfold 4 { \spacingTest #1 s \nb }
  \spacingTest #1.5 s\nb \spacingTest #1 s\nb
  \revertSpacingTest \noPageBreak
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
  \midi { \tempo 4 = 88 }
}
