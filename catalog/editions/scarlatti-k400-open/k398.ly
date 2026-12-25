% Opuslin edition: standalone piece extracted from ksnortum/scarlatti-sonatas-k391-k400 (CC BY-SA 4.0)
% Source commit: 84723c3ea1dbbdbf1e81ebc1a550abc68175f7ae (v0.1) — sonata-k398.ly
% Typeset by Knute Snortum (https://github.com/ksnortum)
% License: CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/)
% Changes: Flattened local include(s) globals.ily, initial-clef-engraver.ily into a standalone LilyPond 2.26.0 file (source declared LilyPond 2.26); removed articulate.ly include and replaced \articulate with \unfoldRepeats for browser LilyPond compatibility (matching sonata-k204b.ly and piano-scarlatti-recovered); added tagline = ##f; preserved all notes, repeats, dynamics, pedal, tempi, and ornaments verbatim.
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
      "Copyright © 2026 " \with-url #"https://github.com/ksnortum" 
      "Knute Snortum." " Licensed under " 
      \with-url #"https://creativecommons.org/licenses/by-sa/4.0/" 
      "CC BY-SA 4.0"
    } }
  }
}

\paper {
  ragged-right = ##f
  ragged-last-bottom = ##f
  min-systems-per-page = #5

  markup-system-spacing = 
    #'((basic-distance . 2)
       (padding . 1))
    
  system-system-spacing =
    #'((basic-distance . 8) 
       (minimum-distance . 4)
       (padding . 2)
       (stretchability . 60))

  last-bottom-spacing = 
    #'((basic-distance . 6)
       (minimum-distance . 4)
       (padding . 3)
       (stretchability . 30))
    
  top-system-spacing.minimum-distance = #10
    
  #(set-paper-size "letter")

  two-sided = ##t
  inner-margin = 11\mm
  outer-margin = 9\mm
}

\layout {
  \context {
    \Score
    % \omit BarNumber
    \override Slur.details.free-head-distance = #0.75
    \override PhrasingSlur.details.free-head-distance = #0.75
    \override Stem.details.beamed-lengths = #'(3.5 3.9)
  }
  \context {
    \Voice
    \override Tie.minimum-length = #2.5
    % Switches stem up/down on middle note to match melody line
    \consists "Melody_engraver"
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

#(define make-bracketed
   (grob-transformer
    'stencil
    (lambda (grob orig)
      (let* ((paren-stil (grob-interpret-markup
                          grob 
                          (markup #:musicglyph "accidentals.leftparen")))
             (ext (ly:stencil-extent paren-stil Y))
             (stil (ly:accidental-interface::print grob))
             (thick (ly:output-def-lookup (ly:grob-layout grob)
                                          'line-thickness 0.1))
             (padding thick)
             (protrusion (* 2.5 thick))
             (lb (ly:bracket Y ext thick protrusion))
             (rb (ly:bracket Y ext thick (- protrusion))))
        (set! stil (ly:stencil-combine-at-edge stil X 1 rb padding))
        (set! stil (ly:stencil-combine-at-edge stil X -1 lb padding))
        stil))))

bracketAccidental = 
  \tweak AccidentalCautionary.parenthesized ##f
  \tweak AccidentalCautionary.stencil #make-bracketed \etc
%% Usage:
%% { <c'' \bracketAccidental es''? fis''>1 }

addArticulation =
#(define-music-function (articul music) (symbol? ly:music?)
   (for-some-music
     (lambda (m)
       (if (or (music-is-of-type? m 'note-event)
               (music-is-of-type? m 'event-chord))
           (begin
             (ly:music-set-property!
               m
               'articulations
               (cons
                 (make-music 'ArticulationEvent 'articulation-type articul)
                 (ly:music-property m 'articulations)))
             #t)
           #f))
     music)
   music)
%% Usage:
% \addArticulation #'staccato { c' d' <e' f'> }

addStaccato =
#(define-music-function (music) (ly:music?)
  (addArticulation 'staccato music)) 
%% Usage:
% \addStaccato { c' d' <e' f'> }

parenLeft =
\once\override Parentheses.stencils =
#(grob-transformer 'stencils
                    (lambda (grob stils)
                      (list (first stils) empty-stencil)))
parenRight =
\once\override Parentheses.stencils =
#(grob-transformer 'stencils
                    (lambda (grob stils)
                      (list empty-stencil (second stils))))
%%%%%% Example:
% {
%   \override Parentheses.font-size = #5
%   \parenLeft <c \parenthesize c'>
%   d' e' f'
%   \parenRight \parenthesize g'
% }

staffUp   = \change Staff = "upper"
staffDown = \change Staff = "lower"

sd  = \sustainOn
su  = \sustainOff
sud = \sustainOff\sustainOn

voiceUp = {
  \change Staff = "upper"
  \voiceFour 
}
voiceDown = {
  \change Staff = "lower"
  \voiceThree 
}
oneVoiceUp = {
  \change Staff = "upper"
  \oneVoice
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

% Offset slur positions
osp =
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
%   \osp #'(0 . 2)
%   c4( c, d2)
% }

%% Make Octaves Start

#(define (octave-up m t)
   (let* ((octave (1- t))
          (new-note (ly:music-deep-copy m))
          (new-pitch (ly:make-pitch
                      octave
                      (ly:pitch-notename (ly:music-property m 'pitch))
                      (ly:pitch-alteration (ly:music-property m 'pitch)))))
     (set! (ly:music-property new-note 'pitch) new-pitch)
     new-note))

#(define (octavize-chord elements t)
   (cond ((null? elements) elements)
         ((eq? (ly:music-property (car elements) 'name) 'NoteEvent)
          (cons (car elements)
                (cons (octave-up (car elements) t)
                      (octavize-chord (cdr elements) t))))
         (else (cons (car elements) (octavize-chord (cdr elements ) t)))))

#(define (octavize music t)
   (if (eq? (ly:music-property music 'name) 'EventChord)
       (ly:music-set-property! music 'elements
                               (octavize-chord
                                (ly:music-property music 'elements) t)))
   music)

makeOctaves =
#(define-music-function (arg mus) (integer? ly:music?)
   (music-map (lambda (x) (octavize x arg)) (event-chord-wrap! mus)))

%% Usage:
% \relative c' {
%   \time 3/8
%   \key gis \minor
%   \makeOctaves #1  { dis8( e dis')~ dis8.( cis16 b8}
%   \makeOctaves #-1 { ais' gis dis) cis( dis <dis gis'>) }
% }

%% Make Octaves End

moveLeftParen = 
#(define-music-function (offset) (number?)
  #{
    \once \override Parentheses.stencils =
      #(grob-transformer 'stencils
        (lambda (grob orig)
          (cons (ly:stencil-translate-axis (car orig) offset X) (cdr orig))))
  #})
% Usage: \moveLeftParen #-1.25 \parenthesize e4

beamEighths.22 = \set Timing.beamExceptions = \beamExceptions {
  8[ 8 8 8] 8[ 8 8 8] | 
  16[ 16 16 16] 16[ 16 16 16] 16[ 16 16 16] 16[ 16 16 16] |
}

insideSlur = \tweak avoid-slur #'inside \etc
graceSpacing = \once \override Score.GraceSpacing.spacing-increment = 0

clefAfterBarAtBreak =
  \breakAlignInsert #end-of-line-visible clef after staff-bar

revertBreakAlignment = \revert Score.BreakAlignment.break-align-orders

%
% Markup
%

trillNatural = \markup \teeny \concat { " " \natural }
trillFlat = \markup \teeny \concat { " " \flat }
trillSharp = \markup \teeny \concat { " " \sharp }
rall = \markup \large \italic rall.
pocoRit = \markup \large \italic "poco rit."
pocoRall = \markup \large \italic "poco rall."
aTempo = \markup \large \italic "a tempo"
% --- end inlined globals.ily ---
% --- begin inlined initial-clef-engraver.ily ---
%%% This engraver records the initial clef properties (e.g. what is set by \with { \clef ... })
%%% If in the first timestep these changed, engrave the original clef, and change formatting and break
%%% alignment of the actual clef to mimic a clef change clef. Duplicates some procedure from clef engraver
%%% and could easily be integrated.

#(define (initial-clef-change-engraver context)
   (let ((initial-clef-properties #f) (cclef #f) (keysigs '()))
     ; macro for checking if any clef property has changed
     (define (clef-changed)
       (>
        (length initial-clef-properties)
        (length
         (filter
          (lambda (x) (equal? (cdr x) (ly:context-property context (car x))))
          initial-clef-properties))))
     (make-engraver
      ; Record initials propertis
      ((initialize engraver)
       (set!
        initial-clef-properties
        `((clefGlyph . ,(ly:context-property context 'clefGlyph))
          (clefPosition  . ,(ly:context-property context 'clefPosition))
          (middleCClefPosition . ,(ly:context-property context 'middleCClefPosition))
          (clefTransposition  . ,(ly:context-property context 'clefTransposition)))))
      ; Record the actual clef to adjust. Use details.muted to not acknowledge clef created by this engraver.
      (acknowledgers
       ((clef-interface engraver grob source-engraver)
        (if (not (assoc-get 'muted (ly:grob-property grob 'details) #f))
            (set! cclef grob)))
       ((key-signature-interface engraver grob source-engraver)
        (set! keysigs (cons grob keysigs))))
      ; Create a clef if necessary
      ((process-music engraver)
       (if (and initial-clef-properties (clef-changed))
           (let ((clef (ly:engraver-make-grob engraver 'Clef '())))
             (ly:grob-set-property! clef 'staff-position (assoc-get 'clefPosition initial-clef-properties))
             (ly:grob-set-property! clef 'glyph (assoc-get 'clefGlyph initial-clef-properties))
             (ly:grob-set-nested-property! clef '(details muted) #t)
             (if ((lambda (x) (and (number? x) (not (= 0 x))))
                  (assoc-get 'clefTransposition initial-clef-properties 0))
                 (let ((mod (ly:engraver-make-grob engraver 'ClefModifier '()))
                       (formatter (ly:context-property context 'clefTranspositionFormatter))
                       (style (ly:context-property context 'clefTranspositionStyle))
                       (dir (sign (assoc-get 'clefTransposition initial-clef-properties 0)))
                       (abs_trans (1+ (abs (assoc-get 'clefTransposition initial-clef-properties 0)))))
                   (if (procedure? formatter)
                       (ly:grob-set-property! mod 'text (formatter (number->string abs_trans) style)))
                   (ly:grob-set-object! mod 'side-support-elements (ly:grob-list->grob-array (list clef)))
                   (ly:grob-set-parent! mod X clef)
                   (ly:grob-set-parent! mod Y clef)
                   (ly:grob-set-property! mod 'direction dir))))))
      ; Adjust the actual clef and key signatures
      ((process-acknowledged engraver)
       (if (and cclef initial-clef-properties (clef-changed))
           (begin
            (for-each
             (lambda (keysig)
               (ly:grob-set-property!
                keysig 'c0-position
                (assoc-get 'middleCClefPosition initial-clef-properties)))
             keysigs)

            (ly:grob-set-property! cclef 'non-default #t)
            (ly:grob-set-property! cclef 'break-align-symbol 'cue-clef)
            (if (not (eq? #t (ly:grob-property cclef 'full-size-change)))
                (ly:grob-set-property! cclef 'glyph-name
                                       (format #f "~a_change" (ly:grob-property cclef 'glyph)))))))
      ; Unset parameters
      ((stop-translation-timestep engraver)
       (set! initial-clef-properties #f)
       (set! clef #f)
       (set! keysigs '())))))

%%%
%%% Usage
%%%

% \layout {
%   \context {
%     \Staff
%     \consists #initial-clef-change-engraver
%   }
% }
% 
% <<
%   % Initial treble, then bass
%   \new Staff {
%     \key f\major
%     \clef bass
%     1
%   }
%   % Initial bass, then treble
%   \new Staff \with { \clef bass } {
%     \key f\major
%     \clef treble
%     1
%   }
%   % Just treble
%   \new Staff {
%     \key f\major
%     1
%   }
%   % Just bass
%   \new Staff \with { \clef bass } {
%     \key f\major
%     1
%   }
% >>
% --- end inlined initial-clef-engraver.ily ---

\header { 
  title  = "Sonata in C major"
  opus   = "K.398"
  source = "https://s9.imslp.org/files/imglnks/usimg/4/4d/IMSLP914996-PMLP538777-E4484_46-49-Scarlatti_-_Keyboard_Sonatas,_L.206-220.pdf"
  tagline = ##f
}

%
% Positions and shapes
%

slurShapeA = \shape #'((0 . 0.5) (0 . 6) (3 . 2) (3 . 8)) \etc
slurShapeB = \shape #'((-0.25 . 4) (0 . 9) (3 . 5) (3 . 11)) \etc
slurShapeC = \shape #'((-0.25 . 3.5) (0 . 6) (3 . 5) (3 . 8)) \etc
slurShapeD = \shape #'((-0.25 . 4) (0 . 11) (4 . 5) (4.25 . 13)) \etc
slurShapeE = \shape #'((-0.5 . 0.5) (-1 . 6) (2 . 2) (1 . 8.5)) \etc
slurShapeF = \shape #'((-0.25 . 5) (0 . 11.5) (3 . 6.5) (3 . 12.5)) \etc
slurShapeG = \shape #'((0.25 . 4.5) (0 . 8) (3 . 6) (3 . 9)) \etc
slurShapeH = \shape #'((-0.25 . 5) (0 . 13) (4 . 7) (4.5 . 13.5)) \etc
slurShapeI = \shape #'((-0.25 . 0) (0 . 0) (0 . -0.5) (0 . 2)) \etc
slurShapeJ = \shape #'((-0.25 . 0) (0 . 0) (0 . -1) (0 . 2)) \etc
slurShapeK = \shape #'((0 . 0) (0 . 0) (0 . 0) (0 . -0.75)) \etc
slurShapeL = \shape #'((0 . 0) (1 . 3) (2 . 0) (3 . 4)) \etc
slurShapeM = \shape #'((-1 . 0.5) (0 . 5) (3 . 0) (3.5 . 7.5)) \etc
slurShapeN = \shape #'((-0.25 . 4) (0 . 7) (3 . 4) (3.5 . 8)) \etc
slurShapeO = \shape #'((0 . 5.5) (1 . 13) (5 . 6) (5.5 . 14)) \etc
slurShapeP = \shape #'(
                        ((0 . 2.5) (0 . 2) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0.75) (0 . 0) (0 . 0))
                      ) \etc
slurShapeQ = \shape #'(
                        ((0 . -2) (0 . 1) (0 . 1) (0 . 0))
                        ((0 . 1) (0 . 1) (0 . 1) (0 . 1))
                      ) \etc
slurShapeR = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0.5) (0 . 0.5) (0 . 0))
                      ) \etc
slurShapeS = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . -0.5) (0 . -0.5) (0 . 1))
                      ) \etc

moveDimA = \once \override DynamicTextSpanner.bound-details.left.padding = -0.5
moveDimB = \once \override DynamicTextSpanner.bound-details.left.padding = -1

moveNoteA = 
  \tweak NoteHead.extra-offset #'(-1 . 0) 
  \tweak Stem.extra-offset #'(-1 . 0) 
  \tweak Flag.extra-offset #'(-1 . 0) 
  \etc
  
moveNoteB = 
  \tweak NoteHead.extra-offset #'(-1 . 0) 
  \tweak Stem.extra-offset #'(-1 . 0) 
  \tweak Flag.extra-offset #'(-1 . 0) 
  \etc
  
moveNoteC = 
  \tweak NoteHead.extra-offset #'(-1 . 0) 
  \tweak Stem.extra-offset #'(-1 . 0) 
  \tweak Flag.extra-offset #'(-1 . 0) 
  \etc

%
% Music
%

global = {
  \time 6/8
  \key c \major
}

rightHand = \relative {
  \global
  \repeat volta 2 {
    r4 c'''8 r4 c,8 |
    r4 c,8 r4 \clef bass \moveNoteA c,8 |
    r4. \clef treble bf''~ |
    bf8 a a'(~  a g b, |
    c8) r8 c' r4 c,8 |
    r4 c,8 r4 \clef bass \moveNoteB c,8 |
    r4. \clef treble bf''~ |
    bf8 a a'(~  a g b, |
    
    \barNumberCheck 9
    c4) g'8(  f d b |
    c4 e8)  d( b g |
    c4 g'8)  f( d b |
    c4 e8)  \osp #'(0 . 0.5) d( b g |
    c4 d8  e d e |
    d4.~ d4) \osp #'(0 . 0.5) b8( |
    c4 d8  e d e |
    d4.~ d4) b8( |
    
    \barNumberCheck 17
    c4 d8  e d e |
    d4) <b d>8(  <c e> <b d> <c e> |
    <b d>4) q8(  <c e> <b d> <c e> |
    <b d>8) fs' fs~(  fs g) g(~ |
    g8 fs) fs(~  fs g) g\fermata |
    bf4( e,8) bf'4( e,8) |
    a4( d,8) a'4( d,8) |
    e8( f g \acciaccatura { a } g f e) |
    
    \barNumberCheck 25
    \appoggiatura { e8 } d2. |
    a'4( ds,8) c'4( ds,8) |
    b'4( e,8) b'4( e,8) |
    fs8( g a \acciaccatura { b } a g fs |
    e4) e'8(  d b gs |
    a4 c8)  b( gs e |
    a4 e'8)  d( b gs |
    a4 c8)  b8( gs e |
    
    \barNumberCheck 33
    a4 d8)  c( a fs |
    g4 b8)  a( fs d |
    g4 d'8)  c( a fs |
    g4 d'8)  c( a fs |
    g4 b8)  a( fs d |
    g4) a8(  <g b> <fs a> <g b> |
    <fs a>4) q8(  <g b> <fs a> <g b> |
    <fs a>4) q8(  <g b> <fs a> <g b> |
    
    \barNumberCheck 41
    <fs a>4.) <g b>( |
    <e e'>4. <d d'>) |
    q4.( <e c'>) |
    << { c'4 b8-. } \\ { fs8( d) g-. } >> <a c>8( <g b> <fs a> |
    g4) a8(  <g b> <fs a> <g b> |
    <fs a>4) q8(  <g b> <fs a> <g b> |
    <fs a>4) q8(  <g b> <fs a> <g b> |
    <fs a>4.) <g b>( |
    
    \barNumberCheck 49
    <e e'>4. <d d'>) |
    q4.( <e c'>) |
    << { c'4 b8-. } \\ { fs8( d) g-. } >> <a c>8( <g b> <fs a> |
    g4) g8-. d4.~ |
    d4 g8-. d4.~ |
    d4 g8-. d4.~ |
    d4 g8-. d4.~ |
    d8 d( c  b) b( a |
    
    \barNumberCheck 57
    g8) d''( c  b) b( a |
    g8) d( c  b) b( a |
    g8) d( c  b) b( a |
    g4.) r |
  }
  \repeat volta 2 {
    r4 g''8 r4 g,8 |
    r4 g,8 r4 \clef bass \moveNoteC g,8 |
    \clef treble r4. f'''8( d b |
    c4.) f8( d b |
    
    \barNumberCheck 65
    c4.) bf'8( g e |
    f4.) bf8( g e |
    f4.) c'8( a ef) |
    ef4( d8) c'( a ef) |
    ef4( d8) \grace { bf'16( } bf4.)~\startTrillSpan |
    bf2.~ |
    bf2.~ |
    bf2.~ |
    
    \barNumberCheck 73
    bf4.~ bf4 c8\stopTrillSpan |
    <<
      { 
        \appoggiatura { c16 } b!4.~ b8 b( c |
        d4) s8 s4. |
        s4.
      }
      \\
      {
        \grace { s16 } b,8\rest b!( c d4.~ |
        d8) d^( ef  f ef d |
        ef8 d c)
      }
    >> 
    \grace { g'16( } g4.)~\startTrillSpan ^\trillFlat |
    g2.~ |
    g2.~ |
    g2.~ |
    g4. g8(\stopTrillSpan fs g) |
    
    \barNumberCheck 81
    g8( fs g  a! b! c |
    b4) g8(  f! d b |
    c4 g'8)  f( d b |
    c4 d8  e d e |
    d4) <b d>8(  <c e> <b d> <c e> |
    <b d>4) q8( <c e> <b d> <c e> |
    <b d>4.) <e g>( |
    <f! a>4. <d d'> |
    
    \barNumberCheck 89
    <c c'>4.) <a a'>( |
    <b g'>4.) <c e>(~ |
    q8 <d f> <e g>  <d f> <c e> <b d> |
    c4) d8(  e d e |
    d4) <b d>8(  <c e> <b d> <c e> |
    <b d>4) q8( <c e> <b d> <c e> |
    <b d>4.) <e g>( |
    <f! a>4. <d d'> |
    
    \barNumberCheck 97
    <c c'>4.) <a a'>( |
    <b g'>4.) <c e>(~ |
    q8 <d f> <e g>  <d f> <c e> <b d> |
    c4) c'8 g4.~ |
    g4 c8 g4.~ |
    g4 c8 g4.~ |
    g4 c8 g4.~ |
    g8 g( f  e) e( d |
    
    \barNumberCheck 105
    c8) g''( f  e) e( d |
    c8) g( f  e) e( d |
    c8) g( f  e) e( d |
    c4.) r |
  }
}

leftHandUpper = \relative {
  \repeat volta 2 {
    s2.*2 |
    s4. s4 \voiceThree \hideNoteHead e8-\slurShapeI ( |
    f4 f'8 e4 d8) |
    s2.*2 |
    s4. s4 \voiceThree \hideNoteHead e,8-\slurShapeJ ( |
    f4 f'8 e4 d8) |
    
    \barNumberCheck 9
    s2. |
    e4( c8) s4. |
    e4( c8) s4. |
    e4( c8) s4. |
    e4-\slurShapeK ( d8 c4.~ |
    c8 b c  d e f! |
    e4 d8 c4.~ |
    c8 b c  d e f! |
    
    \barNumberCheck 17
    e4 d8 c4.) |
    s2.*7 |
    
    \barNumberCheck 25
    s2.*5 |
    c'4( a8) s4. |
    c4( a8) s4. |
    c4( a8) s4. |
    
    \barNumberCheck 33
    c4( a8) s4. |
    b4( g8) s4. |
    b4( g8) s4. |
    b4( g8) s4. |
    b4( g8) s4. |
    b4( a8 g4.) |
    s2.*2 |
    
    \barNumberCheck 41
    s2.*16 |
    
    \barNumberCheck 57
    s2.*4 |
  }
  \repeat volta 2 {
    s2.*3 |
    e4( c8) s4. |
    
    \barNumberCheck 65
    e4( c8) s4. |
    \clef treble a'4( f8) s4. |
    a4( f8) s4. |
    s2.*5 |
    
    \barNumberCheck 73
    s2.*8 |
    
    \barNumberCheck 81
    s2.*2 |
    \clef bass e4( c8) s4. |
    e4( d8 c4) s8 |
    s2.*4 |
    
    \barNumberCheck 89
    s2.*16 |
    
    \barNumberCheck 105
    s2.*4 |
  }
}

leftHandLower = \relative {
  \clef treble % Initial bass clef, initial-clef-engraver.ily
  \repeat volta 2 {
    c''4-\slurShapeA \laissezVibrer r8 c,4-\slurShapeB ^\laissezVibrer r8 |
    \clef bass c,4-\slurShapeC ^\laissezVibrer r8
      c,4-\slurShapeD ^\laissezVibrer r8 |
    c4( c'8) r4 e8 |
    \voiceTwo f4. g |
    \oneVoice \clef treble r8 c'-\slurShapeE \laissezVibrer r
      c,4-\slurShapeF \laissezVibrer r8 |
    \clef bass c,4-\slurShapeG \laissezVibrer r8
      c,4-\slurShapeH \laissezVibrer r8 |
    c4( c'8) r4 e8 |
    \voiceTwo f4. g |
    
    \barNumberCheck 9
    \oneVoice <c, c'>4 r8 r4 <g' f'>8-. |
    \voiceTwo g4. \oneVoice r8 r <g f'>-. |
    \voiceTwo g4. \oneVoice r8 r <g f'>-. |
    \voiceTwo g4. \oneVoice r8 r <g f'>-. |
    \voiceTwo g4.(~ g4 fs8 |
    g2.~ |
    g4.~ g4 fs8 |
    g2.~ |
    
    \barNumberCheck 17
    g4.~ g4) \oneVoice fs8( |
    g4.~ g4 fs8 |
    g4.~ g4 fs8 |
    g4.) \osp #'(0 . 2.5) g( |
    g,4.) g\fermata |
    \clef treble <g'' cs>4. q |
    <f d'>4. q |
    <g d'>4.( <a cs> |
    
    \barNumberCheck 25
    d,4.) r |
    <fs a>4. q |
    <g b>4. <g e'> |
    <a e'>4.( <b ds> |
    e,4.) r8 r <e d'!>-. |
    \voiceTwo e4. \oneVoice r8 r <e d'>-. |
    \voiceTwo e4. \oneVoice r8 r <e d'>-. |
    \voiceTwo e4. \oneVoice r8 r <e d'>-. |
    
    \barNumberCheck 33
    \voiceTwo e4. \oneVoice r8 r <d c'>-. |
    \voiceTwo d4. \oneVoice r8 r <d c'>-. |
    \voiceTwo d4. \oneVoice r8 r <d c'>-. |
    \voiceTwo d4. \oneVoice r8 r <d c'>-. |
    \voiceTwo d4. \oneVoice r8 r <d c'>-. |
    \voiceTwo d4.(~ d4 cs8 |
    \oneVoice d4.~ d4) \clef bass cs8( |
    d4.~ d4 cs8 |
    
    \barNumberCheck 41
    d8)( fs d  g b, g |
    c8 e, c  d fs d |
    g8 b, g  c e, c |
    <d d'>4) c'8-. d4( d,8 |
    g4.) r8 r cs'( |
    d4.~ d4 cs8 |
    d4.~ d4 cs8 |
    d8 fs d  g b, g |
    
    \barNumberCheck 49
    c8 e, c  d fs d |
    g8 b, g  c e, c |
    <d d'>4) c'8-. d4( d,8 |
    g4) r8 r4 <fs' c'>8-. |
    <g b>4 r8 r4 <d a'>8-. |
    <g b>4 r8 r4 <fs c'>8-. |
    <g b>4 r8 r4 <d a'>8-. |
    \osp #'(0.5 . 0.5) b4( c8 d4 c8 |
    
    \barNumberCheck 57
    b4 c8 d4 c8 |
    b4 c8 d4 c8 |
    b4 c8 d4 d,8 |
    g4.) r |
  }
  \repeat volta 2 {
    g''4-\slurShapeL \laissezVibrer r8 g,4-\slurShapeM \laissezVibrer r8 |
    g,4-\slurShapeN ^\laissezVibrer r8 g,4-\slurShapeO ^\laissezVibrer r8 |
    g4( g'8) r r <g' f'>-. |
    \voiceTwo g4. \oneVoice r8 r <g f'>-. |
    
    \barNumberCheck 65
    \voiceTwo g4. \oneVoice r8 r \clef treble <c bf'>-. |
    \voiceTwo c4. \oneVoice r8 r <c bf'>-. |
    \voiceTwo c4. \oneVoice r8 r a'( |
    bf4 bf,8) r r a'( |
    bf4 bf,8) r4. |
    <bf' d>4.-\slurShapeS _( <a c> |
    <g bf>4. <f a> |
    <ef g>4. <d f> |
    
    \barNumberCheck 73
    <c ef>4. <bf d> |
    \clef bass <af f'>4. <g f'>) |
    q4. \osp #'(0 . 2.5) q( |
    c,4.) r |
    \clef treble <df' bf'>4.-\slurShapeP ( <c af'> |
    <bf g'>4. <af f'> |
    \clef bass <g e'!>4. <f df'> |
    <e! c'>4. <ef c'> |
    
    \barNumberCheck 81
    <d c'>4.) q( |
    <g, g'>4.) r8 r <g' f'>-. |
    \voiceTwo g4. \oneVoice r8 r <g f'>-. |
    \voiceTwo g4. d8\rest d\rest \oneVoice <g fs'>-. |
    g'4( g,8) r r fs'( |
    g4 g,8) r r \clef treble fs'( |
    g8 b g  c e, c |
    \clef bass f!8 c f,  g b g |
    
    \barNumberCheck 89
    c8 e, c  f c f, |
    g8 b g  c e, c |
    f4. g |
    <c, c'>4.) r8 r fs''( |
    g4 g,8) r r fs'-\slurShapeR ( |
    g4 g,8) r r \clef treble fs'-\slurShapeQ ( |
    g8 b g  c e, c |
    \clef bass f!8 c f,  g b g |
    
    \barNumberCheck 97
    c8 e, c  f c f, |
    g8 b g  c e, c |
    f4. g |
    <c, c'>4.) r8 r <b'' f'>-. |
    <c e>4. r8 r <g d'>-. |
    <c e>4. r8 r <b f'>-. |
    <c e>4. r8 r <g d'>-. |
    e4( f8 g4 f8 |
    
    \barNumberCheck 105
    e4 f8 g4 f8 |
    e4 f8 g4 f8 |
    e4 f8 g4) g,8( |
    <c, c'>4.) r |
  }
}

leftHand = {
  \global
  \clef bass
  \mergeDifferentlyDottedOn
  <<
    \new Voice \leftHandUpper
    \new Voice \leftHandLower
  >>
}

dynamics = {
  \override TextScript.Y-offset = #-0.5
  \override DynamicTextSpanner.style = #'none
  \repeat volta 2 {
    \override DynamicLineSpanner.Y-offset = #-5
    s4.\mf \moveDimA s\dim |
    s4. s\p |
    s2.\mf |
    s2. |
    s4. s-\tweak X-offset #-0.5 \p |
    s2. |
    s2.\mf |
    s2. |
    
    \barNumberCheck 9
    s4 s8\p s4. |
    s2.*7 |
    
    \barNumberCheck 17
    s2.*3 |
    \override DynamicLineSpanner.Y-offset = #0.5
    s4.\< s4 s8\! |
    s4.\> s4 s8\! |
    s2.\p |
    s2.*2 |
    
    \barNumberCheck 25
    s2.*4 |
    s4 s8\mf s4. |
    s2. |
    s4. s\p |
    s2. |
    
    \barNumberCheck 33
    s4. s\mf |
    s2. |
    s4. s\p |
    s2. |
    s4. s\mf |
    s2.*3 |
    
    \barNumberCheck 41
    s2.*4 |
    s4 s8\p s4. |
    s2.*3 |
    
    \barNumberCheck 49
    s2.*3 |
    s4 s8\mf s4. |
    s2. |
    s4 s8\p s4. |
    s2.*2 |
    
    \barNumberCheck 57
    s8 s4\f s4. |
    s8 s4\p s4. |
    s8 s4-\tweak Y-offset #-1 ^\pocoRall s4. |
    s2. |
  }
  \repeat volta 2 {
    s4.-\tweak Y-offset #1.25 \mf \moveDimB s\dim |
    s4. s\p |
    s4.\mf s\p |
    s2. |
    
    \barNumberCheck 65
    s2.*2 |
    s4. s\mf |
    s4\> s8\! s4. |
    s4\> s8\! \grace { s16\f\> } s4 s8\! |
    s2.\p |
    s2.\cresc |
    s2. |
    
    \barNumberCheck 73
    s2. |
    s2.\mf |
    s2. |
    s4. \grace { s16\f\> } s4. |
    s2.\p |
    s2. |
    s2.\cresc |
    s4. s\mf |
    
    \barNumberCheck 81
    s2.*8 |
    
    \barNumberCheck 89
    s2.*3 |
    s4 s8\p s4. |
    s2.*4 |
    
    \barNumberCheck 97
    s2.*3 |
    s4 s8\mf s4. |
    s2. |
    s4 s8\p s4. |
    s2.*2 |
    
    \barNumberCheck 105
    s8 s4\mf s4. |
    s8 s4\p s4. |
    s8 s4^\pocoRall s4. |
    s2. |
  }
}

pedal = {
  \repeat volta 2 {
    s2.\sd |
    s2. |
    s4. s4 s8\su |
    s2. |
    s2.\sd |
    s2. |
    s4. s4 s8\su |
    s2. |
    
    \barNumberCheck 9
    s2.*8 |
    
    \barNumberCheck 17
    s2.*5 |
    s2.\sd |
    s2.-\tag layout \sd -\tag midi \sud |
    s2.\su |
    
    \barNumberCheck 25
    s2. |
    s2.\sd |
    s2.-\tag layout \sd -\tag midi \sud |
    s2.\su |
    s2.*4 |
    
    \barNumberCheck 33
    s2.*8 |
    
    \barNumberCheck 41
    s4.\sd s-\tag layout \sd -\tag midi \sud |
    s4.-\tag layout \sd -\tag midi \sud s-\tweak Y-offset #-1
      -\tag layout \sd -\tag midi \sud |
    s4.-\tag layout \sd -\tag midi \sud s-\tag layout \sd -\tag midi \sud |
    s2.-\tweak Y-offset #-1 \su |
    s2.*3 |
    s4.\sd s-\tag layout \sd -\tag midi \sud |
    
    \barNumberCheck 49
    s4.-\tag layout \sd -\tag midi \sud s-\tweak Y-offset #-0.5
      -\tag layout \sd -\tag midi \sud |
    s4.-\tag layout \sd -\tag midi \sud s-\tag layout \sd -\tag midi \sud |
    s2.-\tweak Y-offset #-1 \su |
    s2.*5 |
    
    \barNumberCheck 57
    s2.*4 |
  }
  \repeat volta 2 {
    s2.\sd |
    s2. |
    s4 s8-\tweak X-offset #0.5 -\tweak Y-offset #-1 \su s4. |
    s2. |
    
    \barNumberCheck 65
    s2.*16 |
    
    \barNumberCheck 81
    s2.*6 |
    s4.\sd s-\tag layout \sd -\tag midi \sud |
    s4.-\tag layout \sd -\tag midi \sud s-\tag layout \sd -\tag midi \sud |
    
    \barNumberCheck 89
    s4.-\tag layout \sd -\tag midi \sud s-\tag layout \sd -\tag midi \sud |
    s4.-\tag layout \sd -\tag midi \sud s-\tag layout \sd -\tag midi \sud |
    s2.\su |
    s2.*3 |
    s4.\sd s-\tag layout \sd -\tag midi \sud |
    s4.-\tag layout \sd -\tag midi \sud s-\tag layout \sd -\tag midi \sud |
    
    \barNumberCheck 97
    s4.-\tag layout \sd -\tag midi \sud s-\tag layout \sd -\tag midi \sud |
    s4.-\tag layout \sd -\tag midi \sud s-\tag layout \sd -\tag midi \sud |
    s2.\su |
    s2.*5 |
    
    \barNumberCheck 105
    s2.*4 |
  }
}

tempi = {
  \repeat volta 2 {
    \tempo "Andante" 4. = 80
    s2.*16 |
    
    \barNumberCheck 17
    s2.*4 |
    \set Score.tempoHideNote = ##t
    s4. s4 \tempo 4. = 20 s8 |
    \tempo 4. = 80
    s2.*3 |
    
    \barNumberCheck 25
    s2.*32 |
    
    \barNumberCheck 57
    s2.*2 |
    \tempo 4. = 72 s4. \tempo 4. = 66 s |
    \tempo 4. = 60 s2. |
  }
  \repeat volta 2 {
    \tempo 4. = 80
    s2.*4 |
    
    \barNumberCheck 65
    s2.*40 |
    
    \barNumberCheck 105
    s2.*2 |
    \tag layout { s2.*2 | }
    \tag midi {
      \alternative {
        {
          \tempo 4. = 72 s4. \tempo 4. = 66 s |
          \tempo 4. = 60 s2. |
        }
        {
          \tempo 4. = 69 s4. \tempo 4. = 60 s |
          \tempo 4. = 30 s4. \tempo 4. = 80 s |
        }
      }
    }
  }
}

forceBreaks = {
  % page 1
  s2.*5 \break
  s2.*6 \break
  s2.*6 \break
  s2.*6 \break
  s2.*6 \pageBreak
  
  % page 2
  s2.*5 \break
  s2.*5 \break
  s2.*5 \break
  s2.*5 \break
  s2.*6 \pageBreak
  
  % page 3
  s2.*5 \break
  s2.*5 \break
  s2.*6 \break
  s2.*6 \break
  s2.*6 \pageBreak
  
  % page 4
  s2.*5 \break
  s2.*5 \break
  s2.*5 \break
  s2.*5 \break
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
    \new Staff = "lower" \with { \clef bass } \leftHand
    \new Dynamics \pedal
    \new Dynamics \tempi
    \new Devnull \forceBreaks
  >>
  \layout {
    \context {
      \Staff
      \consists #initial-clef-change-engraver
    }  
  }
}

% (Removed articulate.ly for browser LilyPond compatibility)

\score {
  \keepWithTag midi
  \unfoldRepeats <<
    \new Staff = "upper" << \rightHand \dynamics \pedal \tempi >>
    \new Staff = "lower" << \leftHand \dynamics \pedal \tempi >>
  >>
  \midi {}
}
