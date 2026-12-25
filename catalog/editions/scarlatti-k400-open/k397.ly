% Opuslin edition: standalone piece extracted from ksnortum/scarlatti-sonatas-k391-k400 (CC BY-SA 4.0)
% Source commit: 84723c3ea1dbbdbf1e81ebc1a550abc68175f7ae (v0.1) — minuet-k397.ly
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
  title  = "Minuet in D major"
  opus   = "K.397"
  source = "https://s9.imslp.org/files/imglnks/usimg/a/ab/IMSLP914558-PMLP538511-E4484_9-11-Scarlatti_-_Keyboard_Sonatas,_L.206-220.pdf"
  tagline = ##f
}

%
% Positions and shapes
%

slurShapeA = \shape #'((0.5 . -0.5) (0 . -1.5) (0 . -0.5) (0 . 0)) \etc
slurShapeB = \shape #'((0 . 0) (0 . 0) (0 . 0.5) (0 . -1)) \etc
slurShapeC = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.3 . 0) (0.3 . 0) (0 . -0.5) (0 . 0.75))
                      ) \etc
slurShapeD = \shape #'((0 . 0) (0 . 0) (0 . 0) (0 . -2)) \etc
slurShapeE = \shape #'((0 . -1.5) (0 . 0) (0 . 0.5) (0 . -1)) \etc
slurShapeF = \shape #'((0 . -1.5) (-0.5 . 1) (0 . 0) (0 . -0.5)) \etc
slurShapeG = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.3 . 0) (0.3 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeH = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.3 . 0) (0.3 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeI = \shape #'((0 . 0) (0 . 0) (0 . 1) (0 . -2.5)) \etc
slurShapeJ = \shape #'((0.5 . 0) (0 . -0.5) (0 . 0) (0 . 0)) \etc

%
% Music
%

global = {
  \time 3/8
  \key d \major
}

rightHandUpper = \relative { 
  \repeat volta 2 {
    \addStaccato {
      r8 a''( a |
      a8 a a |
      a8 a a |
    }
    a8-.) a( g |
    \set subdivideBeams = ##t
    \tupletOff \tuplet 3/2 8 { fs16 g a  g fs e } d8) |
    b8-. \afterGrace 15/16 e4-\slurShapeA (\trill { d32 e } |
    d8) a'( d |
    a8) a( d |
    
    \barNumberCheck 9
    a8) a( d |
    a8) a( g |
    \tuplet 3/2 8 { fs16 g a  g fs e } d8) |
    b8-. \afterGrace 15/16 e4-\slurShapeA (\trill { d32 e } |
    d8)\noBeam \voiceOne \tuplet 3/2 { fs16( e fs } g8~ |
    g8 fs e |
    d8) \tuplet 3/2 { fs16( e fs } g8~ |
    g8 fs e |
    
    \barNumberCheck 17
    d8) \tuplet 3/2 { fs16( e d } e8~ |
    e8 \tuplet 3/2 { d16 cs b } cs8) |
    \oneVoice <b d>8( <a cs>-. <gs b>-. |
    \addStaccato {
      a8)\noBeam <e' e'>8( q |
      q8) <e d'>( q |
      <e cs'>) <e e'>8( q |
      q8) <e d'>( q) |
    }
    <e cs'>8( <d b'> <cs a'> |
    
    \barNumberCheck 25
    <d b'>8 <cs a'>-. <b gs'>-. |
    \addStaccato {
      <a a'>8) <e' e'>8( q |
      q8) <e d'>( q |
      <e cs'>) <e e'>8( q |
      q8) <e d'>( q) |
    }
    <e cs'>8( <d b'> <cs a'> |
    <d b'>8 <cs a'>-. <b gs'>-. |
    <a a'>8-.)\noBeam \voiceOne \tuplet 3/2 { cs16( b cs } d8~ |
    
    \barNumberCheck 33
    d8 cs b |
    a8) \tuplet 3/2 { cs16-\slurShapeD ( b cs } d8~ |
    d8 cs b |
    \oneVoice \tuplet 3/2 8 { cs16 d e  d cs b } a8) |
    fs8-. \afterGrace 15/16 b4(\trill { a32 b }
    a4.) |
  }
  \repeat volta 2 {
    \tuplet 3/2 { cs16( b cs } d8 e) |
    cs8( d b) |
    
    \barNumberCheck 41
    cs8( d8.\trill cs32 d) |
    d8( e4) |
    \tuplet 3/2 { cs16( b cs } d8 e) |
    cs8( d b) |
    cs8( d8.\trill cs32 d) |
    d8( e4) |
    \voiceOne e8( f g~ |
    \oneVoice <e g>8 <f a> <e g> |
    
    \barNumberCheck 49
    <d f>8 <c e> <b d>) |
    q4( <c e>8) |
    \voiceOne \osp #'(0 . -1) c8( b c~ |
    \oneVoice <a c>8 <b d> <c e> |
    <b d>8 <a c> <gs b>) |
    q4( a8) |
    \voiceOne \osp #'(0 . -1.5) e'8( f g~ |
    \oneVoice <e g>8 <f a> <e g> |
    
    \barNumberCheck 57
    <d f>8 <c e> <b d>) |
    q4( <c e>8) |
    \voiceOne \tuplet 3/2 { \osp #'(0 . -1) e16( ds e } fs8 g~ |
    \oneVoice <e g>8 <fs a> <g b> |
    <fs a>8 <e g> <ds fs>) |
    \tuplet 3/2 8 { \osp #'(-1.5 . 0) e16( ds e  fs e fs } g8~ |
    \voiceOne g8 fs e) |
    \oneVoice \tuplet 3/2 8 { d16-\slurShapeE ( cs d  e d e } fs8~ |
    
    \barNumberCheck 65
    \voiceOne fs8 e d |
    \oneVoice g,8) <cs g'>-\slurShapeG ( <d fs> |
    b8) b'( d, |
    cs8) d8.(\trill { cs32 d) } |
    d8( e4) |
    a,8 <a a'>-.( <b a'>-. |
    \addStaccato {
      <cs a'>8) <g' a>( q |
      <fs a>8) <a, a'>( <b a'> |
      
      \barNumberCheck 73
      <cs a'>8) <g' a> q |
    }
    <fs a>8( <e g> <d fs> |
    <g, e'>8 <fs d'>-. <e cs'>-. |
    \addStaccato {
      \override Parentheses.font-size = #-3
      <\parenthesize d d'>)\noBeam <a' a'>( <b a'> |
      <cs a'>8) <g' a>( q |
      <fs a>8) <a, a'>( <b a'> |
      <cs a'>8) <g' a> q |
    }
    <fs a>8-\slurShapeH ( <e g> <d fs> |
    
    \barNumberCheck 81
    <g, e'>8 <fs d'>-. <e cs'>-. |
    <\parenthesize d d'>)\noBeam \voiceOne \tuplet 3/2 { fs'16( e fs } g8~ |
    g8 fs e |
    d8) \tuplet 3/2 { fs16-\slurShapeI ( e fs } g8~ |
    g8 fs e |
    \tuplet 3/2 { fs16[ g a] } \oneVoice \tuplet 3/2 { g fs e } d8) |
    b8-. \afterGrace 15/16 e4-\slurShapeJ (\trill { d32 e } |
    \tuplet 3/2 8 { fs16 g a  g fs e } d8) |
    
    \barNumberCheck 89
    d'8-. \afterGrace 15/16 e,,4(\trill { d32 e } |
    d4.) |
  }
}

rightHandLower = \relative {
  \repeat volta 2 {
    s4.*8 |
    
    \barNumberCheck 9
    s4.*4 |
    s8 \voiceFour a'4 |
    a4.~ |
    a8 a4 |
    a4.~ |
    
    \barNumberCheck 17
    a8 a4( |
    gs4 a8) |
    s4.*6 |
    
    \barNumberCheck 25
    s4.*7 |
    s8 e4 |
    
    \barNumberCheck 33
    e4.~ |
    e8 e4 |
    e4. |
    s4.*3 |
  }
  \repeat volta 2 {
    s4.*2 |
    
    \barNumberCheck 41
    s4.*6 |
    \tupletOff \tuplet 3/2 { c'16 b c } d8 e~ |
    \hideNoteHead e8 s4 |
    
    \barNumberCheck 49
    s4.*2 |
    \tuplet 3/2 { a,16 gs a } gs8 a~ |
    \hideNoteHead a8 s4 |
    s4.*2 |
    \tuplet 3/2 { c16 b c } d8 e~ |
    \hideNoteHead e8 s4 |
    
    \barNumberCheck 57
    s4.*2 |
    c8 ds e~ |
    \hideNoteHead e8 s4 |
    s4.*2 |
    a,4. |
    s4. |
    
    \barNumberCheck 65
    b4. |
    s4.*7 |
    
    \barNumberCheck 73
    s4.*8 |
    
    \barNumberCheck 81
    s4. |
    s8 a4 |
    a4.~ |
    a8 a4 |
    a4.~ |
    a8 s4 |
    s4.*2 |
    
    \barNumberCheck 89
    s4.*2 |
  }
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
  \clef treble % Initial bass clef, see initial-clef-engraver.ily
  \set subdivideBeams = ##t
  \omit TupletBracket
  \repeat volta 2 {
    d'8 \tuplet 3/2 8 { fs16( e fs  g fs g } |
    \tupletOff a8) \tuplet 3/2 8 { fs16( e fs  g fs g } |
    a8) \tuplet 3/2 8 { fs16( e fs  g fs g } |
    \stemUp a8) \tuplet 3/2 8 { b16( a b  cs b cs } |
    d8) d,( fs |
    g8 a a, |
    d8) \tuplet 3/2 8 { fs16( e fs  g fs g } |
    a8) \tuplet 3/2 8 { fs16( e fs  g fs g } |
    
    \barNumberCheck 9
    a8) \tuplet 3/2 8 { fs16( e fs  g fs g } |
    \stemUp a8) \tuplet 3/2 8 { b16( a b  cs b cs } |
    d8) d,( fs |
    g8 a a, |
    d8)\noBeam \clef bass \stemNeutral d( cs |
    d8) \osp #'(0 . 2.5) d,( a |
    d,8)\noBeam d''( cs |
    d8) \osp #'(0 . 2.5) d,( a |
    
    \barNumberCheck 17
    d,8)\noBeam d''-\slurShapeB ( cs |
    b8 e a,) |
    d,8( e-. e,-. |
    a8-.)\noBeam \tuplet 3/2 8 { cs'16( b cs  d cs d } |
    e8)\noBeam \tuplet 3/2 8 { fs,16( e fs  gs fs gs } |
    a8)\noBeam \tuplet 3/2 8 { cs,16_( b cs  d cs d } |
    e8)\noBeam \tuplet 3/2 8 { fs,16-\slurShapeC ( e fs  gs fs gs } |
    \tuplet 3/2 8 { a16 gs a  b a b  cs b cs } |
    
    \barNumberCheck 25
    \tuplet 3/2 { d16 cs d } e8-. e,-. |
    a8-.)\noBeam \tuplet 3/2 8 { cs'16( b cs  d cs d } |
    e8)\noBeam \tuplet 3/2 8 { fs,16( e fs  gs fs gs } |
    a8)\noBeam \tuplet 3/2 8 { cs,16_( b cs  d cs d } |
    e8)\noBeam \tuplet 3/2 8 { fs,16-\slurShapeC ( e fs  gs fs gs } |
    \tuplet 3/2 8 { a16 gs a  b a b  cs b cs } |
    \tuplet 3/2 { d16 cs d } e8-. e,-. |
    a8-.)\noBeam a'( gs |
    
    \barNumberCheck 33
    a8) a,( e |
    a,8)\noBeam a''( gs |
    a8) a,( e |
    \makeOctaves #1 {
      a,8 b cs) |
      d8 e e( |
      a,4.) |
    }
    \clef treble 
  }
  \repeat volta 2 {
    << { e'''8( fs g!) } \\ { a,4. } >> |
    \revertBreakAlignment
    << 
      { \voiceOne \tuplet 3/2 { e'16( d e } fs8 g) | } 
      \new Voice { \voiceFour a,4. | } 
    >>
    
    \barNumberCheck 41
    << { e'8( fs d) } \\ { a4. } >> |
    \clef bass \oneVoice a,4. |
    \clef treble << { e''8( fs g) } \\ { a,4. } >> |
    << 
      { \voiceOne \tuplet 3/2 { e'16( d e } fs8 g) | } 
      \new Voice { \voiceFour a,4. | } 
    >>
    << { e'8( fs d) } \\ { a4. } >> |
    \clef bass \oneVoice a,4. |
    \clef treble a''8 a( g |
    f8) f f( |
    
    \barNumberCheck 49
    g8) g g( |
    c,8) c c |
    f8 f( e |
    d8-.) d( a |
    e'8) e e( |
    a,8) a a |
    a'8 a( g |
    f8) f f( |
    
    \barNumberCheck 57
    g8) g g( |
    c,8) c c |
    \clef bass c c( b |
    a8) a a( |
    b8) b b |
    e,8-\slurShapeF ( e' d! |
    cs8 d e |
    fs8 e d |
    
    \barNumberCheck 65
    g,8 g' fs |
    e8) e( d |
    g,8) g( g |
    a8 fs d |
    a4.) |
    r8 \clef treble \tuplet 3/2 8 { fs''16( e fs  g fs g } |
    a8)\noBeam \clef bass \tuplet 3/2 8 { b,16( a b  cs b cs } |
    d8) \tuplet 3/2 8 { fs,16( e fs  g fs g } |
    
    \barNumberCheck 73
    a8)\noBeam \tuplet 3/2 8 { b,16( a b  cs b cs } |
    \tuplet 3/2 8 { d16 cs d  e d e  fs e fs } |
    \tuplet 3/2 { g16 fs g } a8-. a,-. |
    d8-.)\noBeam \clef treble \tuplet 3/2 8 { fs'16( e fs  g fs g } |
    a8)\noBeam \clef bass \tuplet 3/2 8 { b,16( a b  cs b cs } |
    d8) \tuplet 3/2 8 { fs,16( e fs  g fs g } |
    a8)\noBeam \tuplet 3/2 8 { b,16( a b  cs b cs } |
    \tuplet 3/2 8 { d16 cs d  e d e  fs e fs } |
    
    \barNumberCheck 81
    \tuplet 3/2 { g16 fs g } a8-. a,-. |
    d8-.) d'( cs |
    d8) \osp #'(0 . 2.5) d,( a |
    d,8)\noBeam d''( cs |
    d8) \osp #'(-1.5 . 0) d,( a |
    d,8 e' fs) |
    g8-. a( a, |
    d,8 e fs) |
    
    \barNumberCheck 89
    g8-. a( a, |
    d4.) \clef treble |
  }
}

dynamics = {
  \override DynamicTextSpanner.style = #'none
  \repeat volta 2 {
    s4.\p |
    s4.*7 |
    
    \barNumberCheck 9
    s4.*4 |
    s8 s4\mf |
    s4. |
    s8 s4\p |
    s4. |
    
    \barNumberCheck 17
    s8 s4-\tweak Y-offset #-1.5 \mf |
    s4.*2 |
    s8 s4-\tweak Y-offset #0.5 \p |
    s4.*3 |
    s4.\cresc |
    
    \barNumberCheck 25
    s4. |
    s8\mf s4-\tweak Y-offset #0 \p |
    s4.*3 |
    s4.\cresc |
    s4. |
    s4.\mf |
    
    \barNumberCheck 33
    s4. |
    s8 s4\p |
    s4. |
    s4.\cresc |
    s4.-\tweak Y-offset #0.5 \mf |
    s4. |
  }
  \repeat volta 2 {
    s4.\p |
    s4. |
    
    \barNumberCheck 41
    s4. |
    s8\> s4\! |
    s4.\pp |
    s4.*3 |
    s4\p\< s8\! |
    s4\> s8\! |
    
    \barNumberCheck 49
    s4. |
    s4\> s8\! |
    s4\< s8\! |
    s4\> s8\! |
    s4. |
    s4\> s8\! |
    s4\< s8\! |
    s4\> s8\! |
    
    \barNumberCheck 57
    s4. |
    s4\> s8\! |
    s4\mf\< s8\! |
    s4. |
    s4\> s8\! |
    s4-\tweak Y-offset #0.5 \< s8\! |
    s4-\tweak Y-offset #0.5 \> s8\! |
    s4-\tweak Y-offset #1 \< s8\! |
    
    \barNumberCheck 65
    s4.-\tweak Y-offset #0.5 \mf |
    s4. |
    s8 s4\> |
    s4.\! |
    s4. |
    s4.\p |
    s4.*2 |
    
    \barNumberCheck 73
    s4. |
    s4.\cresc |
    s4. |
    s8\mf s4\p |
    s4.*3 |
    s4.-\tweak Y-offset #1 \cresc |
    
    \barNumberCheck 81
    s4. |
    s4.-\tweak Y-offset #-1 \mf |
    s4. |
    s8 s4\p |
    s4. |
    s4.\cresc |
    s4.\mf |
    s4. |
    
    \barNumberCheck 89
    s8 s4-\tweak Y-offset #-2.5 ^\rall |
    s4. |
  }
}

tempi = {
  \repeat volta 2 {
    \tempo "Allegretto" 4. = 40
    s4.*32 |
    
    \barNumberCheck 33
    s4.*4 |
    \set Score.tempoHideNote = ##t
    \tempo 4. = 38 s8 \tempo 4. = 36 s \tempo 4. = 34 s |
    \tempo 4. = 32 s4. |
  }
  \repeat volta 2 {
    \tempo 4. = 40
    s4.*2 |
    
    \barNumberCheck 41
    s4.*48 |
    
    \barNumberCheck 89
    \tag layout { s4.*2 | }
    \tag midi {
      \alternative {
        {
          \tempo 4. = 38 s8 \tempo 4. = 36 s \tempo 4. = 34 s |
          \tempo 4. = 32 s4. |
        }
        {
          \tempo 4. = 36 s8 \tempo 4. = 32 s \tempo 4. = 28 s |
          \tempo 4. = 24 s4. |
        }
      }
    }
  }
}

forceBreaks = {
  % page 1
  s4.*5 \break
  s4.*6 \break
  s4.*7 \break
  s4.*6 \break
  s4.*6 \break
  s4.*8 \pageBreak
  
  % page 2
  s4.*9 \break
  s4.*10 \break
  s4.*9 \break
  s4.*8 \break
  s4.*7 \break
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
    \new Staff = "upper" << \rightHand \dynamics \tempi >>
    \new Staff = "lower" << \leftHand \dynamics \tempi >>
  >>
  \midi {}
}
