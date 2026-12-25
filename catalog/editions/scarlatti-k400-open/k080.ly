% Opuslin edition: standalone piece extracted from ksnortum/scarlatti-sonatas-k71-k80 (CC BY-SA 4.0)
% Source commit: 6fde14c9c2d20f4f9b561bb6fc46554e10f33d11 (v0.3) — minuet-k80.ly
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
    \center-column { \concat {
      "Copyright © 2025 " \with-url #"https://github.com/ksnortum" 
      "Knute Snortum." " Licensed under " 
      \with-url #"https://creativecommons.org/licenses/by-sa/4.0/" 
      "CC BY-SA 4.0"
    } }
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

beamQuarterNotes.44 = {
  \set Voice.beamExceptions = #'()
  \set Voice.baseMoment = #(ly:make-moment 1/4)
  \set Voice.beatStructure = 1,1,1,1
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

insideSlur = \tweak avoid-slur #'inside \etc

%
% Markup
%

trillNatural = \markup \teeny \concat { " " \natural }
pocoRit = \markup \large \italic "poco rit."
rall = \markup \large \italic rall.
aTempo = \markup \large \italic "a tempo"
nonLegato = \markup \large \italic "non legato"
pesante = \markup \large \italic pesante
sempreF = \markup { \large \italic sempre \dynamic f }
% --- end inlined globals.ily ---

\header { 
  title = "Minuet in G major"
  opus = "K.80"
  source = "http://vmirror.imslp.org/files/imglnks/usimg/0/08/IMSLP915348-PMLP334467-E387479_177--It.IV.199-_61_Sonate.pdf"
  tagline = ##f
}

global = {
  \time 3/8
  \key g \major
}

rightHand = \relative {
  \global
  \repeat volta 2 {
    g''8 fs16 g d8 |
    b8 g d' |
    g8 fs16 g d8 |
    b8 g ef' |
    d8( cs) g |
    fs16 e d8 d' |
    c8( b) f |
    ef16 d c8 c' |
    
    \barNumberCheck 9
    bf8 a g |
    fs!16 e d8 f' |
    ef8( d c) |
    b!16 a g8 bf' |
    af8 g f |
    ef( d c) |
    bf8 a g |
    fs8 d' g, |
    
    \barNumberCheck 17
    fs8 g8.\trill fs32 g |
    a8 d, b' |
    c8 d, b' |
    a4. |
  }
  \repeat volta 2 {
    d8 cs16 d a8 |
    fs8 d a' |
    d8 cs16 d a8 |
    fs8 d bf'' |
    
    \barNumberCheck 25
    a8 gs d |
    cs16 b a8 a' |
    g8( fs c!) |
    b16 a g8 af' |
    af8 g f |
    ef16 d c8 c' |
    bf8( a g) |
    fs8( e d) |
    
    \barNumberCheck 33
    c8 b a |
    b16 a g8 d' |
    f,( e) d |
    e8 g c |
    b8 a8.\trill g32 a |
    d,8 g' c, |
    b8 a4\trill |
    g4. |
  }
}

leftHand = \relative {
  \global
  \clef bass
  \repeat volta 2 {
    g4 d8 |
    g,4. |
    r8 r d' |
    g,4. |
    r8 r a' |
    d,4. |
    r8 r g |
    c,4. |
    
    \barNumberCheck 9
    cs4. |
    d4. |
    fs!4. |
    g4. |
    b!4. |
    c4. |
    cs4. |
    d4 b!8 |
    
    \barNumberCheck 17
    a8 b g |
    fs8 d g |
    a8 fs g |
    d4. |
  }
  \repeat volta 2 {
    r8 r a |
    d4. |
    r8 r a |
    d4. |
    
    \barNumberCheck 25
    r8 r e |
    a,4. |
    r8 r d |
    g,4. |
    b4. |
    c4. |
    cs4. |
    d4. |
    
    \barNumberCheck 33
    fs4. |
    g4. |
    b,4. |
    c4 c'8 |
    d8 d, c' |
    b8 b, c |
    d4 d,8 |
    g4. |
  }
}

tempi = {
  \repeat volta 2 {
    \tempo "Allegro" 8 = 132
    s4. * 16 |
    
    \barNumberCheck 17
    s4. * 2 |
    s8 s s |
    s4. |
  }
  \repeat volta 2 {
    s4. * 4 |
    
    \barNumberCheck 25
    s4. * 8 |
    
    \barNumberCheck 33
    s4. * 6 |
    \tag layout { s4. * 2 | }
    \tag midi {
      \alternative {
        { s4. * 2 | }
        {
          \tempo 8 = 116 s8 \tempo 8 = 108 s \tempo 8 = 96 s |
          \tempo 8 = 84 s4. |
        }
      }
    }
  }
}

forceBreaks = {
  s4. * 6 \break
  s4. * 7 \break
  s4. * 7 \break
  s4. * 6 \break
  s4. * 7 \break
}

\score {
  \keepWithTag layout  
  \new PianoStaff \with {
    \override StaffGrouper.staff-staff-spacing = 
      #'((basic-distance . 9)
         (padding . 1))
  } <<
    \new Staff = "upper" \rightHand
    \new Staff = "lower" \leftHand
    \new Dynamics \tempi
    \new Devnull \forceBreaks
  >>
  \layout {}
}

% (Removed articulate.ly for browser LilyPond compatibility)

\score {
  \keepWithTag midi
  \unfoldRepeats <<
    \new Staff = "upper" << \rightHand \tempi >>
    \new Staff = "lower" << \leftHand \tempi >>
  >>
  \midi {}
}
