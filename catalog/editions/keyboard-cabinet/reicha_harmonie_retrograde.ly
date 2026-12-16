% Valentin Villenave · IMSLP #402812
% https://imslp.org/wiki/Harmonie_r%C3%A9trograde_(Reicha,_Anton)#IMSLP402812
% CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/
% Opuslin · Added tempo for playback and updated LilyPond syntax.

\language "italiano"
\version "2.26.0"

#(set-global-staff-size 17)
\paper {
  top-margin = 10\mm
  bottom-margin = 10\mm
  page-count = #1
}
\header {
  title = "Harmonie rétrograde"
  composer = "Antoine Reicha (1770 - 1836)"
  dedication = \markup \center-column {
    "Composé pour Monsieur Alphonse de Feltre,"
    "par A. Reicha"
    "Paris le 18 nov. 1825"
    " "
  }
  copyright = \markup \center-column {
    \override #'(line-width . 50)
    \italic \wordwrap {
      En exécutant ce morceau de la fin au commencement,
      la main gauche fait tout ce que la main droite contient
      en allant du commencement à la fin, et Vice-versa.
    }
    " "
    "Valentin Villenave · CC BY 4.0 · Adapted by Opuslin"
  }
}

\pointAndClickOff
inverted = #`((0 . ,SHARP) (1 . ,NATURAL) (2 . ,NATURAL)
    (3 . ,NATURAL) (4 . ,NATURAL) (5 . ,FLAT) (6 . ,FLAT))


md = \relative do' {
  \override Staff.Clef.full-size-change = ##t
  \set Staff.forceClef = ##t
  \once \set Score.tempoHideNote = ##t
  \tempo "Poco Allegretto" 4. = 76
  \time 6/8
  \key la \major
  r4. la' si8 dod re mi4.
  fad red
  <<
    {si' la la la4 fad8 mi2.} \\
    {mi4. fad8 mid fad dod4. re8 dod re la4. sold8 fadd sold}
  >>
  <<
    {sold la si dod re mi} \\
    {mi, fad sold la si dod}
  >> si2.
  <<
    {
      mi4. fad sold4 la8 sold mid4
      fad4. mid mi red re~ re4 dod8
      la'4. la la
    } \\ {
      dod,4. re dod2.
      sid4. si lad la sold mi'
      fad dod re
    }
  >> mi8 fad mi
  << dod2. \\ la >>
  \mark \default
  dod8( re mi fad sold la)
  sold4. fad8 mi fad
  la la, mi' re dod re
  mi mi, sold si mi si
  do fad do dod fad, dod'
  re! sold re red sold, red'
  mid dod' mid, fad dod' mid,
  << la4. \\ {fad8 sold fad} >>
  la mi la, sold fa' sold, si re sold,
  la si dod mi4.~ mi dod8 la' dod,
  fad mid fad mi? la mid
  fad sold la sold mi sold, la si fad
  <<
    {red'4. mi2. mi} \\
    {la,8 sold la sold2. la8 si dod la4.}
  >>
  \override Staff.Clef.stencil = #(lambda (grob)
    (ly:stencil-scale
      (ly:clef::print grob)
      -1 1))
  \bar "|."
  \set Score.keyAlterationOrder = #`(
    (4 . ,SHARP) (0 . ,SHARP) (3 . ,SHARP) (1 . ,SHARP)
     (5 . ,SHARP) (2 . ,SHARP) (6 . ,SHARP)
    (6 . ,FLAT) (2 . ,FLAT) (5 . ,FLAT) (1 . ,FLAT)
     (4 . ,FLAT) (0 . ,FLAT) (3 . ,FLAT))
  \override Score.BreakAlignment.break-align-orders =
    #(make-vector 3 '(
                    time-signature
                    key-cancellation
                    key-signature
                    clef
                    cue-clef
                    staff-bar
                    right-edge))
  \once \override Staff.TimeSignature.space-alist.key-signature = #'(fixed-space . 1.6)
  \once \override Staff.KeySignature.space-alist.clef = #'(fixed-space . 1.8)
  \set Staff.forceClef = ##t
  \key fad \minor
  \time 6/8
  \clef treble
  <>
}

mg = \relative do' {
  \clef bass
  \key la \major
  <<
    {mi,2. mi red4.} \\
    {la4. dod8 si la sold2. la8 sold la}
  >> fad si la sold mi' sold la sold fad
  mid la mi? fad mid fad dod la' dod, mi4.~
  mi dod8 si la sold re' si sold fa' sold,
  la mi' la
  << la4. \\ {fad8 sold fad} >>
  mid dod' fad, mid dod' mid,
  red sold, red' re sold re
  dod fad, dod' do fad do
  si mi, si' sold mi mi'
  re dod re mi la, la'
  fad mi fad sold4.
  la8( sold fad mi re dod)
  << dod2. \\ la >>
  mi'8 fad mi <re la'>4. <dod la'> <fad la>
  << {dod8 re!4~ re4. red mi} \\ {mi sold, la! lad} >>
  <si mid> <sid fad'>
  << {mid4 sold8[ la] sold4 fad4. mi} \\ {dod2. re4. dod} >>
  si2. <dod mi>8 <si re> <la dod> <sold si> <fad la> <mi sold>
  <<
    {mi'2. fad8 la4 la4. la si} \\
    {sold,8 fadd sold la4. re8 dod re dod4. fad8 mid fad mi4.}
  >> red fad mi re8 dod si la4. r
  \override Staff.Clef.full-size-change = ##t
  \set Staff.forceClef = ##t
  \once \override Staff.TimeSignature.space-alist.key-signature = #'(fixed-space . 1.6)
  \once \override Staff.KeySignature.space-alist.clef = #'(fixed-space . 1.8)
  \set Staff.forceClef = ##t
  \key fad \minor
  \override Staff.Clef.stencil = #(lambda (grob)
    (ly:stencil-scale
      (ly:clef::print grob)
      -1 1))
  \clef bass
  <>
}

\score {
  \new PianoStaff <<
    \new Staff \md
    \new Staff \mg
  >>
  \layout {}
  \midi {}
}
