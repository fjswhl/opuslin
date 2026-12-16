% Florence B. Price · Thumbnail Sketches of a Day in the Life of a Washerwoman
% Early four-movement version · Spinning Dreams at the Washtub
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
  piece = "II. Spinning Dreams at the Washtub"
  copyright = \markup \with-url #"https://creativecommons.org/licenses/by-sa/4.0/" {
    "© 2021 Owain Evans · CC BY-SA 4.0 · Adapted by Opuslin"
  }
  tagline = \markup \with-url #"https://lilypond.org/" { "Engraved with LilyPond" }
}

global = {
  \key g \minor
  %\numericTimeSignature
  \time 4/4
  %\once \override MetronomeMark.staff-padding = 4
  \once \override Score.MetronomeMark.Y-offset = #6
  \tempo "Andantino con moto cantabile"
}

right = \relative c'' {
  \global
  <<
    {
      \stemNeutral
      bf4^.( bf^.) f'2 |
      g8( bf4 a8) f4 d |
      c8( d4) g,8_( \stemUp bf2) |
      f2.( fs4) |
      g4^.( g^.) d'2 |
      \stemNeutral df4 df f g |
      \stemUp c,4.( d!8) bf2 |
      c4( b g bf) |
      <b, g'>1 |
      bf'4^.( bf^.) f'2 |
      \stemNeutral g8( bf4 a8) g2 |
      \once \override NoteColumn.force-hshift = 0.3
      <f, f'>1 |
      f |
      <d, bf'> |
      bf''2\rest s |
      s1 |\bar"|."
    }
    \\
    \relative c' {
      s1 * 3 |
      c8( d4 g,8) bf2 |
      a1 |
      s |
      <d fs> |
      <df f!> |
      \once \override Slur.positions = #'(-5 . -5) ef2( d!) |
      <bf! df f>1 |
      s |
      \once \override NoteColumn.force-hshift = -0.3
      \once \override Slur.positions = #'(-3.5 . -4)
      <c'>8( d4 g,8) bf2 |
      c,8( d4 g,8) a2 |
      \once \slurDashed g4_-( g_- d'2_-) |
    }
  >>
}

left = \relative c' {
  \global
  <<
    {
      \stemNeutral
      <bf d f>2 <a d f> |
      <g bf d> <f a d> |
      <f bf ef>1 |
      <ef f~>2 <d f>4 <df ff> |
      <f, c' ef>1 |
      <a' ef' gf> |
      <bf, af'> |
      <ef g> |
      <g, f'> |
      q |
      \beamPos #'(-4.3 . -3.7) <g c e>8( g' bf d \clef treble \beamPos #'(2.7 . 3.3) e g bf d) \clef bass |
      <f,, bf d>1 |
      \stemUp f4.( e8) ef2 |
      <bf, f'>1 |
      \stemNeutral d'8\rest
      \shape #'((0 . -4.5) (2 . 6) (0 . 0) (0 . 0)) Slur
      \beamPos #'(-1.3 . -0.7) f( bf d \csr \beamPos #'(-4.3 . -3.7) f bf d f |
      bf1^-) |
    }
    \\
    \relative c, {
      s1 * 12 |
      f1 |
      s1 |
      s2 d'2\rest |
      \override MultiMeasureRest.staff-position = 0
      R1 |
    }
  >>
}

dynamics = {
  s1\mf | s2 s\> | s1\mp | s | s |
  \once \override DynamicTextSpanner.to-barline = ##t
  s\mycresc "cresc." | s\mf | s\p | s\> | s\mp | s4\< s s s\mf |

}
myspace = #'(13)
spacing = {
  \staffdist \myspace
  \repeat unfold 5 { s1\nb }\break \noPageBreak
  \staffdist #'(14)
  \repeat unfold 6 { s\nb }\break \noPageBreak
  \staffdist \myspace
  \repeat unfold 5 { s\nb }}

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
  \midi { \tempo 4 = 68 }
}
