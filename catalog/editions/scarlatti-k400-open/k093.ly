% Opuslin edition: standalone piece extracted from ksnortum/scarlatti-sonatas-k91-k100 (CC BY-SA 4.0)
% Source commit: dc1f083460b1d5356ba5d6d865274f874f43d708 (v0.1) — fuga-k93.ly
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

dimERallMarkup = \markup \large \italic "dim. e rall."
dimERall = 
  #(make-music 'DecrescendoEvent 'span-direction START 'span-type 'text
               'span-text dimERallMarkup)

staffUp   = \change Staff = "upper"
staffDown = \change Staff = "lower"

sd =  \sustainOn
su =  \sustainOff
sud = \sustainOff\sustainOn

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

moveLeftParen = 
#(define-music-function (offset) (number?)
  #{
    \once \override Parentheses.stencils =
      #(grob-transformer 'stencils
        (lambda (grob orig)
          (cons (ly:stencil-translate-axis (car orig) offset X) (cdr orig))))
  #})
%% Usage: \moveLeftParen -1.25 \parenthesize e4

beamEighthNotes.24 = {
  \set Staff.beamExceptions = \beamExceptions { 16[ 16 16 16] }
  \set Staff.baseMoment = #(ly:make-moment 1/8)
  \set Staff.beatStructure = 4,0
}

revertBeaming = {
  \unset Staff.beamExceptions
  \unset Staff.baseMoment
  \unset Staff.beatStructure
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

% Subdivide beams, define both sides
% e.g.: a32 \sdbII 2 1 b a b
sdbII = #(define-music-function
   (x y m)
   (integer? integer? ly:music?)
   #{ 
     \set stemRightBeamCount = #x
     #m
     \set stemLeftBeamCount = #y
   #})

insideSlur = \tweak avoid-slur #'inside \etc

%
% Markup
%

trillNatural = \markup \teeny \concat { " " \natural }
pocoRall = \markup \large \italic "poco rall."
rall = \markup \large \italic rall.
aTempo = \markup \large \italic "a tempo"
fSecondaP = \markup \whiteout \pad-markup #0.25 \concat { 
  \dynamic f \large \italic " (La seconda volta " \dynamic p \large \italic ")"
}
% --- end inlined globals.ily ---

\header { 
  title = "Fuga in G minor"
  opus = "K.93"
  source = "https://s9.imslp.org/files/imglnks/usimg/5/58/IMSLP626950-PMLP334674-Sonata_K._93_(as_L._336).pdf"
  tagline = ##f
}

%
% Positions and shapes
%

slurShapeA = \shape #'((0 . 0) (0 . -1) (0 . 0) (-0.25 . 0)) \etc
slurShapeB = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . 1) (0 . 2.5))
                      ) \etc
slurShapeC = \shape #'((0.25 . 0) (0 . 0) (0 . 0) (-0.5 . 0)) \etc
slurShapeD = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . 1) (0 . 2.5))
                      ) \etc
slurShapeE = \shape #'((0.25 . 0) (0 . -1) (0 . -2.) (0 . -2.5)) \etc
slurShapeF = \shape #'((0 . 0) (0 . 4) (0 . 1) (0 . 0)) \etc
slurShapeG = \shape #'(
                        ((0 . -1) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeH = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 1) (0 . 2) (0 . 1.5))
                      ) \etc
slurShapeI = \shape #'((0 . 0) (0 . 0) (0 . 1) (0 . -1)) \etc
slurShapeJ = \shape #'(
                        ((0 . 0) (0 . 1) (0 . 2) (0 . 0))
                        ((0 . 2.5) (0 . 2.5) (0 . 2.5) (0 . 2.5))
                      ) \etc
slurShapeK = \shape #'((0 . 0) (0 . 1) (0 . 1) (-0.25 . 0)) \etc
slurShapeL = \shape #'((0 . 0) (0 . -2) (0 . 2) (0.5 . 0)) \etc
slurShapeM = \shape #'((0 . -0.5) (0 . 1) (0 . 1) (0 . 1.5)) \etc
slurShapeN = \shape #'((0.5 . 0) (0 . 0) (0 . 0) (-0.5 . 0)) \etc
slurShapeO = \shape #'((0 . -0.5) (0 . 1) (0 . 2) (0 . 1.5)) \etc
slurShapeP = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 1) (0 . 1.5) (0 . 2.5) (0 . -1))
                      ) \etc
slurShapeQ = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 2.5) (0 . 2.5) (0 . 2.5) (0 . 2.5))
                      ) \etc
slurShapeR = \shape #'((0 . -2) (0 . 0) (0 . 0) (0 . 0)) \etc
slurShapeS = \shape #'((0 . -1) (0 . 1) (0 . -1) (0 . 0)) \etc
slurShapeT = \shape #'(
                        ((0.25 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 1) (0 . 2) (0 . -2))
                      ) \etc
slurShapeU = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 2.5) (0 . 2.5) (0 . 2.5) (0 . 2.5))
                      ) \etc
slurShapeV = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 1))
                      ) \etc
slurShapeW = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . 0.5) (-1 . 0))
                      ) \etc
slurShapeX = \shape #'((0 . 0) (0 . 1) (0 . 0) (0 . 0)) \etc
slurShapeY = \shape #'((0 . 0) (0 . 0) (0 . -1) (0 . 0)) \etc
slurShapeZ = \shape #'((0 . 2) (0 . 0) (0 . 0) (-0.25 . 0)) \etc
slurShapeAA = \shape #'(
                         ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                         ((0 . 2) (0 . 2) (0 . 2) (0 . 2))
                       ) \etc
slurShapeAB = \shape #'(
                         ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                         ((0 . 0) (0 . 1) (0 . 2) (-0.25 . 0))
                       ) \etc
slurShapeAC = \shape #'((0 . 0) (0 . -4) (0 . -2) (-0.25 . 1)) \etc
slurShapeAD = \shape #'((0 . 0) (0 . 0) (0 . 0) (0 . -0.25)) \etc
slurShapeAE = \shape #'((0 . 0) (0 . -3) (0 . -1) (0 . 1)) \etc
slurShapeAF = \shape #'((0 . 0) (0 . -3) (0 . -1) (0 . 1)) \etc
slurShapeAG = \shape #'((0 . 0) (0 . 0) (0 . 3.5) (0 . 1)) \etc
slurShapeAH = \shape #'((0 . 0) (0 . 0) (0 . 1) (0 . -1.5)) \etc
slurShapeAI = \shape #'((0 . 0) (0 . 0) (0 . 2) (0 . -1.5)) \etc
slurShapeAJ = \shape #'((0 . 0) (0 . 0) (0 . 1.5) (0 . -1.5)) \etc
slurShapeAK = \shape #'(
                         ((0 . 2) (0 . 1) (0 . 0) (0 . 0))
                         ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                       ) \etc
slurShapeAL = \shape #'(
                         ((0 . -1.5) (0 . 1) (0 . 0) (0 . 0))
                         ((0 . 0) (0 . 0) (0 . 1) (0 . 2.5))
                       ) \etc
slurShapeAM = \shape #'(
                         ((0 . 0) (0 . 1) (0 . 3.5) (0 . 0.5))
                         ((0.5 . 3) (0.5 . 3) (0 . 3) (0 . 3))
                       ) \etc
slurShapeAN = \shape #'((0 . 0) (0 . 1) (0 . 1) (0 . 1)) \etc
slurShapeAO = \shape #'((0 . 0) (0 . 0) (0 . -1) (0 . 1)) \etc
slurShapeAP = \shape #'((0 . 0) (0 . 0) (0 . 0) (0 . -1)) \etc

forceHShiftA = \tweak NoteColumn.force-hshift -1.5 \etc
forceHShiftB = \tweak NoteColumn.force-hshift -1 \etc

beamPositionsA = \once \override Beam.positions = #'(2.5 . 1)
beamPositionsB = \once \override Beam.positions = #'(1.5 . 1)
beamPositionsC = \once \override Beam.positions = #'(2.5 . 1)
beamPositionsD = \once \override Beam.positions = #'(1.5 . 0)
beamPositionsE = \once \override Beam.positions = #'(1 . -0.5)

stemLengthA = \once \override Stem.length = 5.5

%
% Music
%

global = {
  \time 2/2
  \key g \minor
}

rightHandUpper = \relative { 
  R1 * 3 |
  d'2\(^\mf g |
  f4 d \grace { bf8( } \afterGrace 7/8 bf2)\trill { c16[ bf] } |
  a8\)-\slurShapeC ( b cs d  e f g e |
  f2 e4 fs |
  g2)_\(^\mf d' |
  
  \barNumberCheck 9
  bf4 g \grace { ef8( } \afterGrace 7/8 ef2)\trill { f16[ ef] } |
  d8\)-\slurShapeE _( e fs g  a bf c a |
  bf2)-\slurShapeF \( \grace { a8( } \afterGrace 7/8 a2)\trill { bf16[ a] } |
  g8 a bf c  d ef! f d |
  <c ef>2\) <bf g'>2-\slurShapeH \( |
  <a f'>4 d \grace { bf8( } \afterGrace 7/8 bf2)\trill { c16[ bf] } |
  a8 b cs d \voiceOne e4\) r |
  d8(^\p a d c  bf a bf g |
  
  \barNumberCheck 17
  \oneVoice a8 g f e  d e f g |
  a4. b8  cs d e cs |
  d4) c!(  bf8 c d e |
  f4) ef!(  d8 ef f d |
  c8 bf a g  f ef d c |
  bf8 c d ef f2) |
  ef8_( f g a bf2)-\slurShapeK \( |
  f'2 d4 bf |
  
  \barNumberCheck 25
  \grace { g8( } \afterGrace 7/8 g2)\trill { a16[ g] }  f8\)( g a bf |
  c8 d ef c <bf d>2 |
  <a c>2) <c ef>( |
  d8 c bf a  g f \voiceOne g4) |
  a8-\slurShapeL \=1( bf c a  bf c d bf |
  \oneVoice \beamPositionsA a8 g fs e  <d\=1) d'>^( c' bf a |
  g8 bf a g  fs g a bf |
  \voiceOne c2) bf8( c d e |
  
  \barNumberCheck 33
  f!2) e8( d cs b |
  \oneVoice a8 g f e) d'2-\slurShapeM \( |
  g2 f4 d |
  \grace { bf8( } bf2)\trill a8 b cs d |
  \voiceOne e4\) s2. |
  \voiceFour r8 \oneVoice cs,( d e  a g f e |
  d8 e f g a2) |
  g8_( a b cs  d4 c) |
  
  \barNumberCheck 41
  \voiceOne g'4( f ef) d( |
  f4 ef  d8 ef f g |
  c,8 d ef f  g4) f( |
  ef8 d c ef  d c b a |
  \forceHShiftA g4) s2. |
  \oneVoice b8-\slurShapeN ( c d4~  d8 c b d |
  c2)-\slurShapeP \( g' |
  ef4 c \grace { a8( } \afterGrace 7/8 a2)\trill { g16[ a] } |
  
  \barNumberCheck 49
  bf2\)-\slurShapeO \( f' |
  ef4 c \grace { g8( } \afterGrace 7/8 g2)\trill { f16[ g] } |
  a8\)-\slurShapeQ ( bf c a  bf c d g, |
  fs8 a d c  bf d bf g |
  \forceHShiftA a4) s2. |
  s1 |
  \voiceFour r4 f'8([ e d c] bf4 |
  c4-.) \oneVoice <f a>( <e g>2) |
  
  \barNumberCheck 57
  <g bf>2-\slurShapeU ( <f! a>8 g f! e |
  \voiceOne d2.) cs4( |
  d4 a)  d8_( c bf a |
  \forceHShiftA g4) s2 c4->~ |
  c4 d8[-\slurShapeV ( c bf a] g4~ |
  g4 a  bf8 c d bf |
  \oneVoice a8 g fs e  d c bf a |
  g8 a bf c  d4-.) \offsetPositions #'(1 . 0) e-.( |
  
  \barNumberCheck 65
  fs8 g a fs  g a bf c |
  d4-.) c-.  b8( c d ef! |
  \override Parentheses.font-size = -2
  \voiceOne \parenthesize f4) s2. |
  s1 |
  f4.-\slurShapeX _( ef8  df c bf af |
  \beamPositionsB g8 f e4) f'4.-\slurShapeZ \=1( ef!8 |
  \oneVoice d!8 c bf af  <\parenthesize g\=1) ef' g>2( |
  <d' f>2) <f af>( |
  
  \barNumberCheck 73
  <ef g>2) <g bf>( |
  a!8 g fs ef  d c bf a |
  g8 fs g4.) <a c>8( <g bf> <fs a>) |
  r8 <g bf>( <f! a> <e g>)  r <f a>( <e g> <d f>) |
  r8 <e g>( <d f> <cs e>)  \voiceOne f8-\slurShapeAA ( a d4~ |
  d8) cs( d e \oneVoice a,4-.) a'-. |
  \voiceOne g8( f e d  cs d e f |
  g2) f8( e d c16 bf |
  
  \barNumberCheck 81
  a4-.) g-. d'2( |
  ef!2 d4-.) g->(~ |
  g4 fs  g8 f ef d |
  \oneVoice <ef, c'>8 <d bf'> <c a'> <bf g'>  <a fs'>4 <bf g'>8 <c a'> |
  <d bf'>4 <ef c'>8 <f d'>  <g ef'>4 <a f'>8 <bf g'> |
  <c a'>4) <d bf'>8( <c a'>  <d bf'> <c a'> <bf g'> <a f'> |
  <g ef'>8 <f d'> <ef c'> <d bf'>  <c a'>4 <d b'>8 <ef c'> |
  <f d'>8) <ef c'>4( <d b'>8  <c c'>4) d'8( ef |
  
  \barNumberCheck 89
  <d f>8-.) <c ef>4-\slurShapeAD ( <b d>8  <c ef>8 d c bf |
  \voiceFour a!8 g f2) \oneVoice <e cs'>8( <f d'> |
  \stemUp <g e'>8-.) <f d'>4( <e cs'>8  <d d'>4) \stemNeutral e'8( f |
  <e g>8-.) <d f>4( <cs e>8  <d fs>4) <e g>8-\slurShapeAG ( <fs a> |
  <\parenthesize g bf>8 a g f! \voiceFour ef! d c4) |
  s2 \voiceOne bf'4.-\slurShapeAI ( a8 |
  \voiceFour g8 f ef d  c bf a4) |
  s2 \voiceOne g'4.-\slurShapeAK ( f!8 |
  
  \barNumberCheck 97
  ef8 d c bf  a4 d8 c |
  bf8 a g bf  a c bf a) |
  g'2( fs8 a g fs |
  \parenthesize g2) s |
  s1 |
  \oneVoice d,8( e <d fs> <e g>  <fs a> <g bf> <a c> <fs a> |
  <g bf>8 <a c> <bf d> <g e'>  <a fs'> <bf g'> <c a'> <a fs'> |
  <bf g'>8 <c a'> <d bf'> <e g>  <fs a> <g bf> <a c> <fs a> |
  
  \barNumberCheck 105
  <g bf>8) <f! a>( <ef! g> <d bf'>  <c a'> <ef g> <d fs> <c a'> |
  <bf g'>8 <a f'!> <g ef'> <bf d>  <a cs> <g e'> <fs d'> <a c> |
  <g bf>8 <f! a> <ef! g> <d bf'>  <c a'> <ef g> <d fs> <c a'> |
  <bf g'>8 <a f'!> <g ef'> <bf d>  <a cs> <g e'> <fs d'> <a c> |
  <g bf>8) <a c>( <bf d> <c e>  <d fs> <ef g> <d a'> <c fs> |
  <bf g'>8 <c a'> <d bf'> <e g>  <fs a> <g bf> < a c> <fs a> |
  <g bf>8 <a c> <bf d> <g e'>  <a fs'> <bf g'> <c a'> <a fs'> |
  \voiceOne g'8 d) ef4-\slurShapeAN ( d c |
  
  \barNumberCheck 113
  bf4. c8  bf g a fs |
  g1~ |
  g2~ g8) a-\slurShapeAP ( g fs |
  g1)\fermata |
  \bar "|."
}

rightHandLower = \relative {
  s1 * 8 |
  
  \barNumberCheck 9
  s1 * 6 |
  s2 \voiceFour e''8( g, f e |
  f4) s2. |
  
  \barNumberCheck 17
  s1 * 8 |
  
  \barNumberCheck 25
  s1 * 3 |
  s2. ef8( d |
  c8 d e fs g4) r |
  s1 * 2 |
  c,8( d e fs  g4) r |
  
  \barNumberCheck 33
  a2 r |
  s1 * 3 |
  r8 g^( f e  f a d c |
  bf2) s |
  s1 * 2 |
  
  \barNumberCheck 41
  r8 b( c d  c4) bf |
  r8 a( bf c  d) r r4 |
  r2 r8 b( c d |
  g,4) r r2 |
  g'8^( f ef d  c ef d c |
  \hideNoteHead b8) s2.. |
  s1 * 2 |
  
  \barNumberCheck 49
  s1 * 4 |
  \oneVoice a'8-\slurShapeR ( g f! e  d f e d |
  cs8 d e4~  e8 d cs e |
  \voiceOne d8 e f2 g4 |
  a4-.) s2. |
  
  \barNumberCheck 57
  s1 |
  \voiceFour d,8( c bf a  g f e g |
  fs8 g a4) s2 |
  g'8( f ef d  c bf a g |
  fs8 e d4) r g8[( f |
  ef!8 d] c4 d) r |
  s1 * 2 |
  
  \barNumberCheck 65
  s1 * 2 |
  f8( g a b  c d ef f |
  g4. f8  e df c bf |
  af8 g f4) s2 |
  \stemLengthA \forceHShiftB c'4.-\slurShapeY ^( bf8 af g f4) |
  s1 * 2 |
  
  \barNumberCheck 73
  s1 * 4 |
  s2 d4. a'8( |
  bf2) s |
  bf8( a g f  e4) r |
  g8( a b cs  d8) s4. |
  
  \barNumberCheck 81
  s2 fs,8( g a bf |
  c8 bf c a  bf a bf g |
  c8 ef d c  bf a g f) |
  s1 * 5 |
  
  \barNumberCheck 89
  s1 |
  \voiceOne f'4.( ef8 d4) s |
  s1 * 2 |
  s2 c'4.-\slurShapeAH ( bf8 |
  \voiceFour a8 g f ef  d c bf4) |
  s2 \voiceOne a'4.-\slurShapeAJ ( g8 |
  \voiceFour fs8 ef d c bf a g4) |
  
  \barNumberCheck 97
  c8( bf a g  fs e d4) |
  r2 a'4( g8 fs) |
  bf8( a g bf  a c bf a |
  g2)-\slurShapeAM ^\( d' |
  \oneVoice bf4 g \grace { ef8( } \afterGrace 7/8 ef2)\trill { f16[ ef] } |
  \hideNoteHead d8\) s2.. |
  s1 * 2 |
  
  \barNumberCheck 105
  s1 * 7 |
  \voiceFour bf'4 c8( a bf[ g] a fs |
  g8 d ef4 d c |
  b8 c d4~  d8 c4.~ |
  c8) ef-\slurShapeAO ( d c  b c b a |
  <b d>1) |
}

rightHand = {
  \global
  <<
    \new Voice \rightHandUpper
    \new Voice \rightHandLower
  >>
}

leftHand = \relative {
  \global
  \clef bass
  g2-\slurShapeA \( d' |
  bf4 g \grace { ef8( } \afterGrace 7/8 ef2)\trill { f16[( ef]) } |
  d8\)-\slurShapeB ( e fs g  a bf c a |
  bf8\p c bf a  g a b cs |
  d8 c! bf! a  g f e d |
  cs4 a) a a |
  d8-\slurShapeD ( e f g  a bf! c a |
  bf8 g bf c  d d, e fs |
  
  \barNumberCheck 9
  g8 f! ef! d  c bf a g |
  fs4 d) d d |
  g8( a bf c  d e f d |
  ef!2) \grace { d8( } \afterGrace 7/8 d2)-\slurShapeG (\trill { ef16[ d] } |
  c8 d ef f  g a bf c |
  d8 c bf a  g f e d |
  cs4. b8 a4) r |
  d2-\slurShapeJ \( g |
  
  \barNumberCheck 17
  f4 d \grace { bf8( } \afterGrace 7/8 bf2)\trill { c16[ bf] } |
  a8\)( b cs d  e f g e |
  f8 d e f g2) |
  a8( f g a bf2)-\slurShapeI \(\mf |
  f'2 d4 bf |
  \grace { g8( } \afterGrace 7/8 g2)\trill { a16[ g] }  f8\)( g a bf |
  c2) d8( bf d ef |
  f8 f, g a  bf a g f |
  
  \barNumberCheck 25
  ef8 d c bf  a4. g8 |
  f8)\noBeam f'( g a  bf c d ef |
  f8) f,( a b  c d ef f |
  g4. f8  ef d c bf |
  a2) g2\(\f |
  d'2 bf4 g |
  \grace { ef8( } \afterGrace 7/8 ef2)\trill { f16[ ef] } d8\)( e fs g |
  a8 bf c d g,2) |
  
  \barNumberCheck 33
  d8( e f! g  a4. b8 |
  cs4 a)  bf!8( a g f |
  e8 f g a  d, e f d |
  g8 f e d  cs4. b8 |
  a2) d2_\(
  g2 f4 d |
  \grace { bf8( } \afterGrace 7/8 bf2)\trill { c16[ bf] } a8 b cs d |
  e2\) fs8( d e fs |
  
  \barNumberCheck 41
  g)\noBeam g,( a b  c)\noBeam c'( d ef |
  f)\noBeam f,( g a bf2 |
  af2 g8)\noBeam g,_\( a b |
  c2 g' |
  ef4 c \grace { af8( } \afterGrace 7/8 af2)\trill { bf16[ af] } |
  g8\)( a! b c  d ef f d |
  ef8 c ef f  g g, a b |
  c8 d ef c  f g f ef |
  
  \barNumberCheck 49
  d8 bf d ef  f f, g a |
  bf8 c d bf  ef f ef d |
  c8 d e fs  g a bf c |
  d2)-\slurShapeT \( g |
  f!4 d \grace { bf8( } \afterGrace 7/8 bf2)\trill { c16[ bf] } |
  a8\)-\slurShapeS ( b cs d  e f g e |
  f8 e d c  bf a g c |
  f,8 g a bf  c d e fs |
  
  \barNumberCheck 57
  g8)\noBeam g,( bf c  d4. c8 |
  bf8 a g f  e4 a |
  \override Parentheses.font-size = -2
  \parenthesize d,4) d'8( c  bf a g f! |
  ef!8 d c bf a4-.) a'-. |
  d8( c bf a  g f ef! d |
  c8 bf a d g,2)_\( |
  d'2 bf4 g |
  % first beat: no trill in source
  % end of second beat: 2nd sixteenth note is d in source
  \grace { ef!8( } \afterGrace 7/8 ef2)\trill { f16[ ef] }
    d8\)-\slurShapeW \=1^( e fs g |
  
  \barNumberCheck 65
  a8 bf c a  bf c d e |
  fs8 g a fs  g a b c |
  d8 ef! f g af2 |
  g8 f e d  c bf af g |
  <\parenthesize f\=1) f'>8( ef' df c  bf af g f |
  e8 d! c e  f g af f |
  bf8 c d bf  ef)\noBeam ef,( g af |
  bf8)\noBeam bf,( d ef  f g af bf |
  
  \barNumberCheck 73
  \clef treble c8 d ef f  g a! bf c |
  d4. c8  bf a g f |
  e8 d c bf  a4-.) d-. |
  \clef bass g,4-.( c-. f,-. bf-. |
  e,4-. a-.) d,2-\slurShapeAB \( |
  g2 f8 e d c |
  \grace { bf8( } \afterGrace 7/8 bf2)\trill { c16[ bf] }  a8\)( b cs d |
  e8 f g e  f4. g8 |
  
  \barNumberCheck 81
  a8 b cs a  d e fs g |
  << 
    { \clef treble \voiceThree a8 g a fs  g4-.) r | } 
    \new Voice { \voiceTwo c,2( bf4-.) ef-. | } 
  >>
  \clef bass \oneVoice a,4-. d-. g,2-\slurShapeAC \=1( |
  \parenthesize c,2 \beamPositionsC d8 c bf a |
  \stemDown <\parenthesize g\=1) g'>8\=1( f'! ef d  <\parenthesize c\=1)
    c'>( bf' a g |
  f8 ef d c \stemNeutral bf2 |
  ef2 f8 g f ef |
  d4-.) g4(  af8 g f ef |
  
  \barNumberCheck 89
  d4-.) g-.  <c, c'>8\=1( bf'! a! g |
  <f\=1) f'>8( ef' d c  bf a g f |
  e4-.) a(  bf8 a g f |
  e4-.) a\=1(  d8 c! bf a |
  <\parenthesize g\=1) g'>8_( f'! ef! d \clef treble
    <c c'>8)-\slurShapeAE \=1^( bf' a g |
  \beamPositionsD f8 ef d c  <bf\=1) bf'>-\slurShapeAF \=1^( a' g f |
  \beamPositionsE ef8 d c bf  <a\=1) a'>^( g' f ef |
  \clef bass d8 c bf a  g f ef d |
  
  \barNumberCheck 97
  c2 d8 c bf a |
  g2)-\slurShapeAL ( d' |
  g2 d'~ |
  d8 ef d c  d c bf a |
  g8 f ef d  c bf a g |
  fs4 d) d d |
  d4 d d d |
  d4 d d d |
  
  \barNumberCheck 105
  d4 d d d |
  d4 d d d |
  d4 d d d |
  d4 d d d |
  d4 d d d |
  d4 d d d( |
  g2 d') |
  g4 <c, c'>_( <d bf'>) \offsetPositions #'(-1 . -1) <d a'>_( |
  
  \barNumberCheck 113
  g4 c, d d, |
  << 
    { 
      \voiceTwo g2) g |
      g2 g |
    } 
    \new Voice { 
      \voiceThree r4 g'8( f  ef4 d8 c |
      d2) d |
    } 
  >>
  \oneVoice <g, d' g>1\fermata |
}

dynamics = {
  \override DynamicTextSpanner.style = #'none
  s1\mf |
  s1 |
  s2..\> s8\! |
  s1 * 2 |
  s2..\> s8\! |
  s1\p |
  s1 |
  
  \barNumberCheck 9
  s1 * 4 |
  s2 s\f |
  s1 * 3 |
  
  \barNumberCheck 17
  s1 |
  s2\> s\p |
  s1 * 4 |
  s2 s\f |
  s1 |
  
  \barNumberCheck 25
  s1 |
  s2 s4.\> s8\! |
  s1\mf |
  s1 * 4 |
  s2 s\< |
  
  \barNumberCheck 33
  s2\f s\> |
  s2 s\p |
  s1 * 4 |
  s1\cresc |
  s1 |
  
  \barNumberCheck 41
  s1\mf |
  s1 * 7 |
  
  \barNumberCheck 49
  s1 * 5 |
  s1\cresc |
  s1 * 2 |
  
  \barNumberCheck 57
  s2\f s4.\> s8\! |
  s1\mf |
  s1 * 6 |
  
  \barNumberCheck 65
  s2\> s\p |
  s1\cresc |
  s1 * 4 |
  s2 s\f |
  s1 |
  
  \barNumberCheck 73
  s1 |
  s1\dim |
  s2 s8 s4.\p |
  s1 |
  s2 s\mf |
  s1 * 3 |
  
  \barNumberCheck 81
  s1 * 4 |
  s1\cresc |
  s2 s\f |
  s1 |
  s8 s4.\> s4\! s\mf |
  
  \barNumberCheck 89
  s1 * 2 |
  s2 s8. s16\cresc s4 |
  s1 |
  s2 s\f |
  s1 * 3 |
  
  \barNumberCheck 97
  s1 * 3
  s8 s2..\mf |
  s2 s4.\> s8\! |
  s1\p |
  s1\cresc |
  s1 |
  
  \barNumberCheck 105
  s2\f s\dim |
  s1 * 3 |
  s1\p\cresc |
  s1 * 2 |
  s1-\tweak Y-offset 1 \f |
  
  \barNumberCheck 113
  s1\dim |
  s1 |
  s8 s2..-\tweak Y-offset -1 \dimERall |
  s1-\tweak Y-offset 0.5 \p |
}

tempi = {
  \tempo "Allegro" 2 = 80
  s1 * 112 |
  
  \barNumberCheck 113
  s1 * 2 |
  \set Score.tempoHideNote = ##t
  s4 \tempo 2 = 72 s \tempo 2 = 66 s \tempo 2 = 60 s |
  \tempo 2 = 40 s1 |
}

forceBreaks = {
  % page 1
  s1 * 5 \break
  s1 * 4 \break
  s1 * 4 \break
  s1 * 4 \break
  s1 * 5 \break
  s1 * 5 \pageBreak
  
  % page2
  s1 * 5 \break
  s1 * 5 \break
  s1 * 5 \break
  s1 * 5 \break
  s1 * 5 \break
  s1 * 5 \pageBreak
  
  % page 3
  s1 * 5 \break
  s1 * 5 \break
  s1 * 5 \break
  s1 * 5 \break
  s1 * 4 \break
  s1 * 5 \pageBreak
  
  % page 4
  s1 * 5 \break
  s1 * 5 \break
  s1 * 5 \break
  s1 * 5 \break
  s1 * 5 \break
}

\score {
  \keepWithTag layout  
  \new PianoStaff \with {
    \override StaffGrouper.staff-staff-spacing = 
      #'((basic-distance . 9)
         (padding . 1))
  } <<
    \new Staff = "upper" \rightHand
    \new Dynamics \dynamics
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
    \new Staff = "upper" << \rightHand \dynamics \tempi >>
    \new Staff = "lower" << \leftHand \dynamics \tempi >>
  >>
  \midi {}
}
