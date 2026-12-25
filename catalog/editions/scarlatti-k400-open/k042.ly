% Opuslin edition: standalone piece extracted from ksnortum/scarlatti-sonatas-k41-k50 (CC BY-SA 4.0)
% Source commit: 1e8b608e5eee43bc2e358bc6839349218654a49b (v0.1) — minuet-k42.ly
% Typeset by Knute Snortum (https://github.com/ksnortum)
% License: CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/)
% Changes: Flattened local include(s) globals.ily into a standalone LilyPond 2.26.0 file (source declared LilyPond 2.24.0); removed articulate.ly include and replaced \articulate with \unfoldRepeats for browser LilyPond compatibility (matching sonata-k204b.ly and piano-scarlatti-recovered); added tagline = ##f; preserved all notes, repeats, dynamics, pedal, tempi, and ornaments verbatim.
\version "2.26.0"
%...+....1....+....2....+....3....+....4....+....5....+....6....+....7....+....

% --- begin inlined globals.ily ---
%...+....1....+....2....+....3....+....4....+....5....+....6....+....7....+....

\language "english"

#(set-global-staff-size 18)

\header { 
  composer = "Domenico Scarlatti (1685-1757)"
  maintainer = "Knute Snortum"
  maintainerEmail = "knute (at) snortum (dot) net"
  copyright = \markup { 
    \center-column {
      "Copyright © 2025 Knute Snortum. This work is licensed under the" 
      \with-url #"https://creativecommons.org/licenses/by-sa/4.0/" 
      "Creative Commons Attribution-ShareAlike 4.0 International License."
    }
  }
}

\paper {
  ragged-right = ##f
  ragged-last-bottom = ##f
  min-systems-per-page = 5

  markup-system-spacing = 
    #'((basic-distance . 2)
       (padding . 1)) % defaults: 1, 0.5
    
  system-system-spacing =
    #'((basic-distance . 8) 
       (minimum-distance . 4)
       (padding . 2)
       (stretchability . 60)) % defaults: 12, 8, 1, 60

  last-bottom-spacing = 
    #'((basic-distance . 6)
       (minimum-distance . 4)
       (padding . 3)
       (stretchability . 30)) % defaults 1, 0, 1, 30
    
  top-system-spacing.minimum-distance = 10
    
  #(set-paper-size "letter")

  two-sided = ##t
  inner-margin = 12\mm
  outer-margin = 8\mm
}

\layout {
  \context {
    \Score
    \omit BarNumber
    \override Slur.details.free-head-distance = 0.75
    \override PhrasingSlur.details.free-head-distance = 0.75
    \override Stem.details.beamed-lengths = #'(3.5 3.9)
  }
  \context {
    \Voice
    \override Tie.minimum-length = 2.5
  }
  % Helps keep dynamics from intersecting the span bar line.
  \context { 
    \Dynamics
    \consists Pure_from_neighbor_engraver
    \remove Bar_engraver
  }
}

\midi {
  % Dynamics are mostly in the staff, not the voice
  \context {
    \Staff
    \consists "Dynamic_performer"
  }
  \context {
    \Voice
    \remove "Dynamic_performer"
  }        
  \context {
    \Score
    midiMinimumVolume = #0.01
    midiMaximumVolume = #0.99
  }
}


%
% Definitions
%

startParenthesis = {
  \once \override Parentheses.stencils = #(lambda (grob)
        (let ((par-list (parentheses-interface::calc-parenthesis-stencils grob)))
          (list (car par-list) point-stencil )))
}

endParenthesis = {
  \once \override Parentheses.stencils = #(lambda (grob)
        (let ((par-list (parentheses-interface::calc-parenthesis-stencils grob)))
          (list point-stencil (cadr par-list))))
} 

%%%%%% Example:
% {
%   \override Parentheses.font-size = #5
%   \startParenthesis <c \parenthesize c'>
%   d' e' f'
%   \endParenthesis \parenthesize g'
% } 
%
% { 
%   \clef bass
%   < f \parenthesize \tweak font-size #-1 f, >2
% }

crescWOMarkup = \markup \large \italic \whiteout \pad-markup #0.25 cresc.
crescWO =
  #(make-music 'CrescendoEvent 'span-direction START 'span-type 'text
               'span-text crescWOMarkup)

staffUp   = \change Staff = "upper"
staffDown = \change Staff = "lower"

voiceUp = {
  \change Staff = "upper"
  \voiceFour 
}
voiceDown = {
  \change Staff = "lower"
  \voiceThree 
}

hideNoteHead = \once {
  \omit Stem
  \omit Dots
  \omit Flag
  \hideNotes
  \override NoteColumn.ignore-collision = ##t
}

tupletOff = {
  \omit TupletBracket
  \omit TupletNumber
}
tupletOn = {
  \undo \omit TupletBracket
  \undo \omit TupletNumber
}

offsetPositions =
#(define-music-function (offsets) (number-pair?)
  #{
     \once \override Slur.control-points =
       #(lambda (grob)
          (match-let ((((_ . y1) _ _ (_ . y2))
                       (ly:slur::calc-control-points grob))
                      ((off1 . off2) offsets))
            (set! (ly:grob-property grob 'positions)
                  (cons (+ y1 off1) (+ y2 off2)))
            (ly:slur::calc-control-points grob)))
  #})

%% Usage:
%
% \relative c'' {
%   \offsetPositions #'(0 . 2)
%   c4( c, d2)
% }

beamEighthNotes.38 = {
  \set Voice.beamExceptions = #'()
  \set Voice.baseMoment = #(ly:make-moment 1/8)
  \set Voice.beatStructure = 1,1,1
}

revertBeaming = {
  \unset Voice.beamExceptions
  \unset Voice.baseMoment
  \unset Voice.beatStructure
}

% Subdivide beams
% e.g.: a32 \sdb2 b a b
sdb = #(define-music-function
   (n m)
   (integer? ly:music?)
   #{ 
     \set stemRightBeamCount = #n
     #m
     \set stemLeftBeamCount = #n
   #})


strictSpacingOn = {
  \override Score.SpacingSpanner.strict-note-spacing = ##t
  \newSpacingSection
}
strictSpacingOff = {
  \override Score.SpacingSpanner.strict-note-spacing = ##f
  \newSpacingSection
}

trillNatural = \markup \teeny \concat { " " \natural }
trillFlat = \markup \teeny \concat { " " \flat }

accidentalOverTrill = \once {
  \override TextScript.script-priority = -50
  \override Script.script-priority = -100
}

insideSlur = \tweak avoid-slur #'inside \etc
noPriority = \tweak outside-staff-priority ##f \etc

%
% Markup
%

md = \markup \large \italic \halign #-0.4 m.d.
ms = \markup \large \italic \halign #-0.2 m.s.
pocoRit = \markup \large \italic "poco rit."
rit = \markup \large \italic rit.
aTempo = \markup \large \italic "a tempo"
pocoStent = \markup \large \italic "poco stent."
% --- end inlined globals.ily ---

\header { 
  title = "Minuetto in B♭ major"
  opus = "K.42"
  source = "https://ks15.imslp.org/files/imglnks/usimg/3/3d/IMSLP626449-PMLP332520-Sonata_K._42_(as_L._S36).pdf"
  tagline = ##f
}

%
% Positions and shapes
%

slurShapeA = \shape #'((0 . -2) (0 . 0.5) (0 . 0.5) (0 . -2)) \etc
slurShapeB = \shape #'((0 . -1) (0 . 0) (0 . 0) (0 . -1)) \etc
slurShapeC = \shape #'((0 . -2) (0 . 0) (1 . 1) (0 . -1)) \etc
slurShapeD = \shape #'((0 . -0.5) (0 . 0) (0 . 0) (0 . -0.5)) \etc
slurShapeE = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.25 . 0.25) (0 . 0) (0 . 0) (0 . 2))
                      ) \etc

%
% Music
%

global = {
  \time 3/4
  \key bf \major
}

rightHand = \relative {
  \global
  \repeat volta 2 {
    f''4-- bf,-\slurShapeA \( \grace { a16( } \afterGrace 7/8 a4)-\insideSlur
      \trill { g16[ a] } |
    bf4\) bf'-- \grace { g16( } \afterGrace 7/8 g4)(\trill { a16[ g] } |
    f4) bf-- \grace { ef,16( } \afterGrace 7/8 ef4)(\trill { f16[ ef] } |
    d4) bf'-- \grace { c,16( } \afterGrace 7/8 c4)(\trill { d16[ c] } |
    bf4) \grace { g'16( } \afterGrace 7/8 g4)-\slurShapeB (\trill { a16[ g] }
      f4) |
    bf,4-- \grace { g'16( } \afterGrace 7/8 g4)(\trill { a16[ g] } f4) |
    bf,4 \grace { c16[( d] } ef4)( d4) |
    \acciaccatura { d8 } c8( bf c d ef c |
    
    \barNumberCheck 9
    f4) bf,-\slurShapeA \( \grace { a16( } \afterGrace 7/8 a4)-\insideSlur
      \trill { g16[ a] } |
    bf4\) bf'-- \grace { g16( } \afterGrace 7/8 g4)(\trill { a16[ g] } |
    f4) bf-- \grace { ef,16( } \afterGrace 7/8 ef4)(\trill { f16[ ef] } |
    d4) bf'-- \grace { c,16( } \afterGrace 7/8 c4)(\trill { d16[ c] } |
    bf4) \grace { g'16( } \afterGrace 7/8 g4)-\slurShapeC (\trill { a16[ g] }
      f4) |
    e8( d c4) bf-- |
    a8( f' g4) e-- |
    <a, c f>2. |
  }
  \repeat volta 2 {
    \barNumberCheck 17
    c4-- f-- \grace { d16( } \afterGrace 7/8 { \accidentalOverTrill
      d4)(\trill^\trillNatural } { e16[ d] } |
    c4--) f-- \grace{ bf,16( } \afterGrace 7/8 bf4)( { c16[ bf] } |
    a4) f'-- \grace {g,16( } \afterGrace 7/8 g4)-\slurShapeD (\trill
      { a16[ g] } |
    f8 g a bf c d |
    ef4 f,) d'-- |
    \grace { c16[( d] } \offsetPositions #'(0 . 2) ef4)( f,) d'-- |
    ef8( d c g'f ef |
    d8 c bf c d ef |
    
    \barNumberCheck 25
    f4) bf-- \grace { g16( } \afterGrace 7/8 g4)(\trill { a16[ g] } |
    f4) bf-- ef,-- |
    \acciaccatura { ef16 } d4 c8( bf c a |
    \tag layout { bf2.)\prallprall } \tag midi { bf2.)\prall } |
  }
}

leftHand = \relative {
  \global
  \clef bass
  \repeat volta 2 {
    bf,4-- bf'( c |
    d2) ef4( |
    d2) c4( |
    bf2) ef4( |
    d4) ef( d) |
    r4 ef( d) |
    r4 c( bf) |
    f4( f, f' |
    
    \barNumberCheck 9
    d2)( c4 |
    bf2) ef4-\slurShapeE ( |
    d2 c4 |
    bf2 a4 |
    g4) \strictSpacingOn g'8( a bf g \strictSpacingOff |
    c4) c,8( d e c |
    f8 a, bf4) c-- |
    <f, f'>2. |
  }
  \repeat volta 2 {
    \barNumberCheck 17
    <f' a>2 bf4( |
    a2) g4( |
    f2) e4( |
    f4  ef!8 d c bf |
    a2) bf4-- |
    a2 bf4-- |
    a2 <f' a>4( |
    bf4) bf,-- c-- |
    
    \barNumberCheck 25
    d2 ef4( |
    d2) c4( |
    bf4) ef( f) |
    <bf, d f>2. |
  }
}

dynamics = {
  \override DynamicTextSpanner.style = #'none
  \override Hairpin.after-line-breaking = ##f
  \repeat volta 2 {
    s2.\p |
    s2 s4\> |
    s2\! s4\> |
    s2\! s4\> |
    s4\! \tag layout { s2\mf } \tag midi { s2\mp } |
    s4\p \tag layout { s2-\tweak Y-offset 0.5 \mf } \tag midi { s2\mp } |
    s4\p s2\mf |
    s2\p\< s8 s\! |
    
    \barNumberCheck 9
    \tag layout { s2.\mf } \tag midi { s2\mf s4\mp } |
    s4 s\p s\> |
    s2\! s4\> |
    s2\! s4\> |
    s4\! \tag layout { s2\mf } \tag midi { s4\mp s\mf } |
    s2. * 3 |
  }
  \repeat volta 2 {
    \barNumberCheck 17
    s2\p s4\> |
    s2\! s4\> |
    s2\! s4\> <>\! |
    s2\< s8 s\! |
    s4\> s\! s\p\< |
    \tag layout { s2\> } \tag midi { s2\mf\> } s4\p |
    s2. |
    s2\< s8 s\! |
    
    \barNumberCheck 25
    s2\mf s4\> |
    s2\! s4\> |
    s2.\! |
    s2. |
  }
}

tempi = {
  \repeat volta 2 {
    \tempo "Moderato" 4 = 138
    s2. * 16 |
  }
  \repeat volta 2 {
    \barNumberCheck 17
    s2. * 8 |
    
    \barNumberCheck 25
    s2. * 2 |
    \tag layout { s2. * 2 }
    \tag midi {
      \alternative {
        { s2. * 2 }
        {
          s4 \tempo 4 = 120 s \tempo 4 = 108 s |
          s2. |
        }
      }
    }
  }
}

forceBreaks = {
  s2. * 5 \break |
  s2. * 5 \break |
  s2. * 6 \break |
  s2. * 6 \break |
}

\score {
  \keepWithTag layout  
  \new PianoStaff \with {
    \override StaffGrouper.staff-staff-spacing = 
      #'((basic-distance . 10)
         (padding . 1))
  } <<
    \new Staff = "upper" \rightHand
    \new Dynamics \dynamics
    \new Staff = "lower" \with { \clef bass } \leftHand
    \new Dynamics \tempi
    \new Devnull \forceBreaks
  >>
  \layout {}
}

% (Removed articulate.ly for browser LilyPond compatibility)

\score {
  \keepWithTag midi
  \unfoldRepeats <<
    \new Staff = "upper" << \rightHand \dynamics \tempi >>
    \new Staff = "lower" << \leftHand \dynamics \tempi >>
  >>
  \midi {}
}
