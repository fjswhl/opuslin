% Opuslin edition: standalone piece extracted from ksnortum/scarlatti-sonatas-k201-k210 (CC BY-SA 4.0)
% Source commit: b57dbba5a9818125e1ee949fbdd019270ff0e5da (v0.1) — sonata-k204b.ly
% Typeset by Knute Snortum (https://github.com/ksnortum)
% License: CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/)
% Changes: Flattened local include(s) globals.ily, initial-clef-engraver.ily into a standalone LilyPond 2.26.0 file (source declared LilyPond 2.26); added tagline = ##f; preserved all notes, repeats, dynamics, pedal, tempi, and ornaments verbatim.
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
    
  top-system-spacing.minimum-distance = #10
    
  #(set-paper-size "letter")

  two-sided = ##t
  inner-margin = 11\mm
  outer-margin = 9\mm
}

\layout {
  \context {
    \Score
    \omit BarNumber
    \override Slur.details.free-head-distance = #0.75
    \override PhrasingSlur.details.free-head-distance = #0.75
    \override Stem.details.beamed-lengths = #'(3.5 3.9)
  }
  \context {
    \Voice
    \override Tie.minimum-length = #2.5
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

pocoCrescMarkup = \markup \large \italic "poco cresc."
pocoCresc =
  #(make-music 'CrescendoEvent 'span-direction START 'span-type 'text
               'span-text pocoCrescMarkup)
  
crescWOMarkup = \markup \large \italic \whiteout \pad-markup #0.25 cresc.
crescWO =
  #(make-music 'CrescendoEvent 'span-direction START 'span-type 'text
               'span-text crescWOMarkup)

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
tupletNumberOn = \undo \omit TupletNumber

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

beamTriplets.38 = \set Timing.beamExceptions = \beamExceptions {
   8[ 8 8] | \tuplet 3/2 { 16[ 16 16]  16[ 16 16]  16[ 16 16] }
}
beamTriplets.22 = \set Timing.beamExceptions = \beamExceptions {
   8[ 8 8 8] 8[ 8 8 8] | \tuplet 3/2 { 8[ 8 8]  8[ 8 8]  8[ 8 8]  8[ 8 8] }
}

insideSlur = \tweak avoid-slur #'inside \etc

%
% Markup
%

trillFlatParen = \markup \teeny \concat { "(" \flat ")" }
rall = \markup \large \italic rall.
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
  title  = "Sonata in F minor"
  opus   = "K.204b"
  source = "https://s9.imslp.org/files/imglnks/usimg/4/48/IMSLP914743-PMLP757010-E535557_95-98--F.Psi.I.48-04-_Sonate_Libro_IV.pdf"
  tagline = ##f
}

%
% Positions and shapes
%

slurShapeA = \shape #'((0 . 0) (0 . 0) (-0.2 . 0) (-0.4 . -0.5)) \etc

moveClefA = \once \override Staff.Clef.X-extent = #'(1 . 1)

%
% Music
%

global = {
  \time 3/8
  \key f \minor
  \beamTriplets.38
}

rightHandUpper = \relative { 
  \repeat volta 2 {
    \appoggiatura { bf''16 } \omit TupletBracket \tuplet 3/2 { af g af }
      af8 af~ |
    af8 bf g |
    \appoggiatura { g16 } \omit TupletNumber \tuplet 3/2 { f e f } f8 f~ |
    f8 g e |
    \appoggiatura { g16 } \tuplet 3/2 { f e f } g8 e |
    \appoggiatura { af16 } \tuplet 3/2 { g f g } af8 f |
    \appoggiatura { bf16 } \tuplet 3/2 { af g af } bf8 g |
    \appoggiatura { c16 } \tuplet 3/2 { bf af bf } c8 af |
    
    \barNumberCheck 9
    g8 c c, |
    af' c c, |
    e8 c' c, |
    f8 c' c, |
    df'8 \appoggiatura { c16 } bf8 \appoggiatura { af16 } g8 |
    \appoggiatura { f8 } e4\prall f8 |
    g8[ af8.\trill g32 af] |
    \appoggiatura { af8*1/2 } g4. |
    
    \barNumberCheck 17
    \appoggiatura { f16 } \tuplet 3/2 { ef d ef } f8 g |
    \appoggiatura { g8 } af4 c,8 |
    \appoggiatura { ef16 } \tuplet 3/2 { df c df } ef8 f |
    \appoggiatura { fs8 } g4 b,8 |
    \appoggiatura { d16 } \tuplet 3/2 { c b c } d8 ef |
    \appoggiatura { e8 } f4 a,8 |
    % Manuscript has af in the tripet
    \appoggiatura { c16 } \tuplet 3/2 { bf a? bf } c8 df |
    \appoggiatura { d8 } ef4 g,8 |
    
    \barNumberCheck 25
    \appoggiatura { bf16 } \tuplet 3/2 { af g af } af8 a\prall |
    bf8\prall c\prall df\prall |
    bf8\prall c\prall d\prall |
    ef8\prall e\prall f\prall |
    g8\prall af\prall b\prall |
    c8 g ef |
    d8[ c8.\trill b32 c] |
    \appoggiatura { c8*1/2 } d4. |
    
    \barNumberCheck 33
    g,8 c g |
    af8 g f |
    ef8 d c\prall |
    \appoggiatura { c8 } d4. |
    \appoggiatura { f'16 } \tuplet 3/2 { ef d ef } ef8 ef |
    \tuplet 3/2 { f16 ef f  ef d ef  d c d } |
    % Manuscript has 32nd note for the last two notes
    \tuplet 3/2 { c16 b c  b c d } c16.\trill b64 c |
    \appoggiatura { c8*1/2 } d4. |
    
    \barNumberCheck 41
    r8 \voiceOne \appoggiatura { bf'16 } af8 g |
    f8 e f |
    \oneVoice r8 \voiceOne \appoggiatura { bf16 } af8 g |
    f8 e f |
    \oneVoice r8 \voiceOne \grace { f16( g } af8) g |
    f4 r8 |
    \oneVoice \appoggiatura { g16 } \tuplet 3/2 { f ef d } c8 b |
    % Manuscript has bf for the appoggiatura
    \appoggiatura { b8 } c4. |
    
    \barNumberCheck 49
    r8 \voiceOne \appoggiatura { bf'16 } af8 g |
    f8 e f |
    \oneVoice r8 \voiceOne \appoggiatura { bf16 } af8 g |
    f8 e f |
    \oneVoice r8 \voiceOne af g
    f4 r8 |
    \oneVoice \appoggiatura { g16 } \tuplet 3/2 { f ef d } c8 b |
    c8 c'4 |
    
    \barNumberCheck 57
    \tuplet 3/2 { af16 f d } c8 b |
    c8 c'4 |
    \tuplet 3/2 { af16 f d } c8 b |
    r8 <g c ef g>4 |
    \tuplet 3/2 { f'16 ef d } <ef, c'>8 <d b'> |
    r8 <g c ef g>4 |
    \appoggiatura { g'16 } \tuplet 3/2 { f ef d } <ef, c'>8 <d b'> |
    % Manuscript has a bf in the appoggiatura
    \appoggiatura { q8 } <c c'>4. |
  }
  \repeat volta 2 {
    \barNumberCheck 65
    \grace { s16 } R4. |
    r8 f4 |
    g8 af bf |
    af8.\prall g16 f8 |
    R4. |
    r8 c'4 |
    d8 e f |
    e8.[\prall d32 e64 f g8] |
    
    \barNumberCheck 73
    r8 g,8.\trill f32 g |
    af32 b c d  c16.\trill b64 c d8 |
    r8 g,8.\trill f32 g |
    af32 b c d  c16.\trill b64 c d8 |
    r8 bf!8.\trill c32 df! |
    c32 d e f  e16.\trill d64 e f8 |
    r8 bf,8.\trill c32 df! |
    c32 d e f  e16.\trill d64 e f8 |
    
    \barNumberCheck 81
    r8 ef!8.\trill f32 gf |
    \grace { a16*1/2([ bf c] } bf8.)\trill a32 bf c8 |
    r8 ef,8.\trill f32 gf |
    \grace { a16*1/2( bf c } bf8.)\trill a32 bf c8~ |
    c16 bf a gf f ef~ |
    ef16 df c df bf'8~ |
    bf16 af! g! f ef df |
    b8 c af'~ |
    
    \barNumberCheck 89
    af16 g f ef df c |
    a8 bf g'~ |
    g16 f e df! c bf |
    g8 af c |
    df8 \appoggiatura { c16 } bf8 \appoggiatura { af16 } g8 |
    \appoggiatura { f8 } e4\prall f8 |
    \tuplet 3/2 { g16 af bf } af8.\trill g32 af |
    <f af>4 <e g>8 |
    
    \barNumberCheck 97
    c'8 f, c' |
    df8 c bf |
    af8 g f\prall |
    \appoggiatura { f8 } g4. |
    \appoggiatura { g'16 } \tuplet 3/2 { af g af } af8 af |
    \tuplet 3/2 { bf16 af bf  af g af  g f g } |
    \tuplet 3/2 { f16 e f  e f g } f16.\trill e64 f |
    \appoggiatura { f8*1/2 } g4. |
    
    \barNumberCheck 105
    r8 <f df'> <gf c>_~ |
    <gf bf>8 a <f bf> |
    r8 <f df'> <gf c>_~ |
    <gf bf>8 a <f bf> |
    r8 \grace { bf16-\slurShapeA ( c } <f, df')>8 <f c'> |
    \voiceOne bf4 r8 |
    \oneVoice \appoggiatura { c16 } \tuplet 3/2 { bf16 af g } f8 e |
    % Manuscript has an ef for the appoggiatura
    \appoggiatura { e8 } f4. |
    
    \barNumberCheck 113
    r8 \voiceOne \appoggiatura { ef16 } df8 c |
    bf8 a bf |
    \oneVoice r8 \voiceOne \appoggiatura { ef16 } df8 c |
    bf8 a bf |
    \oneVoice r8 \voiceOne \grace { bf16( c } df8) c |
    bf4 r8 |
    \oneVoice \tuplet 3/2 { bf16 af g } f8 e |
    f8 f'4 |
    
    \barNumberCheck 121
    \stemUp \tuplet 3/2 { df16 bf g } f8 e |
    \stemNeutral f8 <c' f af c>4 |
    \appoggiatura { c'16 } \tuplet 3/2 { bf af g } f8 e |
    r8 f4 |
    \stemUp \tuplet 3/2 { df16 bf g } f8 e |
    \stemNeutral f8 <c' f af c>4 |
    \appoggiatura { c'16 } \tuplet 3/2 { bf af g } f8 e |
    % Manuscript has ef in the appoggiatura
    \appoggiatura { e8 } f4. |
  }
}

rightHandLower = \relative {
  \repeat volta 2 {
    \grace { s16 } s4.*40 |
    
    \barNumberCheck 41
    s8 \voiceFour c'' df!~ |
    df4 c8 |
    s8 c df~ |
    df4 c8 |
    s8 c4~ |
    c8 b c |
    s4.*2 |
    
    \barNumberCheck 49
    % Manuscript is missing the tie on the df, but see measure 41
    s8 c df!~ |
    df4 c8 |
    % Manuscript is missing the tie on the df
    s8 c df~ |
    df4 c8 |
    s8 c4~ |
    c8 b c |
    s4.*2 |
    
    \barNumberCheck 57
    s4.*8 |
  }
  \repeat volta 2 {
    \barNumberCheck 65
    \grace { s16 } s4.*40 |
    
    \barNumberCheck 105
    s4.*5 |
    f8 e f |
    s4.*2 |
    
    \barNumberCheck 113
    s8 f, gf~ |
    gf4 f8 |
    s8 f gf~ |
    gf4 f8 |
    s8 f f~ |
    f8 e f |
    s4.*2 |
    
    \barNumberCheck 121
    s4.*8 |
  }
}

rightHand = {
  \global
  <<
    \new Voice \rightHandUpper
    \new Voice \rightHandLower
  >>
}

leftHandUpper = \relative {
  \repeat volta 2 {
    \grace { s16 } s4.*24 |
    
    \barNumberCheck 25
    s4.*4 |
    \voiceThree c''4 f,8 |
    g4. |
    g4 f8 |
    s4. |
    
    \barNumberCheck 33
    s4.*6 |
    g4 f8 |
    s4. |
    
    \barNumberCheck 41
    s4.*6 |
    f8 ef d |
    s4. |
    
    \barNumberCheck 49
    s4.*6 |
    f8 ef d |
    s4. |
    
    \barNumberCheck 57
    s4.*8 |
  }
  \repeat volta 2 {
    \barNumberCheck 65
    \grace { s16 } s4.*32 |
    
    \barNumberCheck 97
    s4.*6 |
    c'4 bf8 |
    s4. |
    
    \barNumberCheck 105
    s4.*6 |
    g8 af g |
    s4. |
    
    \barNumberCheck 113
    s4.*6 |
    g,8 af g |
    s4. |
    
    \barNumberCheck 121
    s4.*8 |
  }
}

leftHandLower = \relative {
  \repeat volta 2 {
    \moveClefA \clef treble 
    \grace { s16 } <f' af>8 q q |
    <g bf>8 q q |
    <af c>8 q q |
    <bf df>8 q q |
    % Manuscript has d naturals in the chords
    <bf df?>8 q q |
    <af c>8 q q |
    <g bf>8 q q |
    <f af>8 q q |
    
    \barNumberCheck 9
    \appoggiatura { f16 } \omit TupletNumber \tuplet 3/2 { e d e } e8 e |
    \appoggiatura { g16 } \tuplet 3/2 { f e f } f8 f |
    \appoggiatura { af16 } \tuplet 3/2 { g f g } g8 g |
    \appoggiatura { bf16 } \tuplet 3/2 { af g af } af8 af |
    <bf df>8 q q |
    <bf c>4 <af c>8 |
    <g bf>8 <f af> b |
    c8 c,4 |
    
    \barNumberCheck 17
    c8 d ef |
    f8 g af |
    bf,8 c df |
    ef8 f! g |
    af,8 bf! c |
    df!8 ef f |
    g,8 af! bf |
    <c ef>8 q q |
    
    \barNumberCheck 25
    q8 q q |
    df8 ef f |
    g8 af f |
    g8 <g bf> <af c> |
    \voiceTwo e8 f d |
    ef!8 b c |
    g8 af4 |
    \clef bass \oneVoice g4 g,8 |
    
    \barNumberCheck 33
    \clef treble \appoggiatura { f''16 } \tuplet 3/2 { ef d ef } ef8 ef |
    \omit TupletBracket \tuplet 3/2 { 
      f16 ef f  ef d ef  d c d |
      \clef bass c16 bf c  bf af bf  af g af |
    }
    g8 g,4 |
    <g' ef'>8 q q |
    <af f'>8 <g ef'> <f d'> |
    \voiceTwo g8 af4 |
    \oneVoice g'8 g,4 |
    
    \barNumberCheck 41
    \clef treble \appoggiatura { g'16 } \tuplet 3/2 { f16 e f } f8 f |
    g8 g af |
    \appoggiatura { g16 } \tuplet 3/2 { f16 e f } f8 f |
    g8 g af |
    \appoggiatura { g16 } \tuplet 3/2 { f16 e f } f8 f |
    \clef bass <g, f'>8 q <af ef'!> |
    \voiceTwo f8 g4 |
    \oneVoice c4 c,8 |
    
    \barNumberCheck 49
    \clef treble \appoggiatura { g''16 } \tuplet 3/2 { f e f } f8 f |
    g8 g af |
    \appoggiatura { g16 } \tuplet 3/2 { f e f } f8 f |
    g8 g af |
    \appoggiatura { g16 } \tuplet 3/2 { f e f } f8 f |
    \clef bass <g, f'>8 q <af ef'!> |
    \voiceTwo f8 g4 |
    \oneVoice \clef treble <c ef>8 <d f> <ef g> |
    
    \barNumberCheck 57
    <f af>8 g g, |
    <c ef>8 <d f> <ef g> |
    <f af>8 g g, |
    \clef bass <c, ef> <d f> <ef g> |
    <f af>8 g f |
    <ef g>8 <d f> <c ef> |
    f8 g g, |
    c4. |
  }
  \repeat volta 2 {
    \barNumberCheck 65
    \clef bass \appoggiatura { d'16 } \tuplet 3/2 { c b c } c8 c |
    df!8 d ef |
    e8 f c |
    f8 f,4 |
    \clef treble \appoggiatura { g'16 } \tuplet 3/2 { f e f } f8 g |
    af8 a bf |
    b8 c g |
    c8 c,4 |
    
    \barNumberCheck 73
    <c e>8 q q |
    <b f'>8 q q |
    <c e>8 q q |
    <b f'>8 q q |
    <bf! c e>8 q q |
    <af c f>8 q q |
    <bf c e>8 q q |
    <af c f>8 q q |
    
    \barNumberCheck 81
    \clef bass <gf bf ef!>8 q q |
    <f c' ef>8 q q |
    <gf bf ef>8 q q |
    <f c' ef>8 q q |
    <a ef' f>8 q q |
    <bf df f>8 q q |
    % Manuscript has d naturals
    <ef, df'>8 q q |
    <af c>8 q q |
    
    \barNumberCheck 89
    <df, c'>8 q q |
    <g bf>8 q q |
    <c, bf'>8 q q |
    f8 g af |
    <bf df>4 q8 |
    <bf c>4 <af c>8 |
    <g bf e>8 <f af f'> b |
    c8 c,4 |
    
    \barNumberCheck 97
    \appoggiatura { bf'!16 } \tuplet 3/2 { af g af } af8 af |
    \tuplet 3/2 { 
      bf16 af bf  af g af  g f g |
      \stemDown f16 ef f  ef df ef  df c df |
    }
    \oneVoice \stemNeutral c4 c,8 |
    \clef treble <c'' af'>8 q q |
    <df bf'>8 <c af'> <bf g'> |
    \voiceTwo c8 df4 |
    \oneVoice c'4 c,8 |
    
    \barNumberCheck 105
    \appoggiatura { c'16 } \tuplet 3/2 { bf a bf } bf8 bf |
    c8 c df |
    \appoggiatura { c16 } \tuplet 3/2 { bf a bf } bf8 bf |
    c8 c df |
    \appoggiatura { c16 } \tuplet 3/2 { bf a bf } bf8 bf |
    <c, bf'>8 q <df af'> |
    \voiceTwo bf8 c4 |
    \oneVoice \clef bass f8 f, r |
    
    \barNumberCheck 113
    \appoggiatura { c'16 } \tuplet 3/2 { bf a bf } bf8 bf |
    c8 c df |
    \appoggiatura { c16 } \tuplet 3/2 { bf a bf } bf8 bf |
    c8 c df |
    \appoggiatura { c16 } \tuplet 3/2 { bf a bf } bf8 bf |
    <c, bf'>8 q <df af'!> |
    \voiceTwo bf8 c4 |
    \oneVoice <f af>8 <g bf> <af c> |
    
    \barNumberCheck 121
    <bf df>8 c c, |
    <af' c>8 <g bf> <f af> |
    bf8 c c, |
    <f af>8 <g bf> <af c> |
    <bf df>8 c bf |
    <af c>8 <g bf> <f af> |
    bf8 c c, |
    <f, f'>4. |
  }
}

leftHand = {
  \global
  \clef bass
  <<
    \new Voice \leftHandUpper
    \new Voice \leftHandLower
  >>
}

tempi = {
  \set Score.tempoHideNote = ##t
  \repeat volta 2 {
    \tempo "Allegro" 8 = 152
    \grace { s16 } s4.*56 |
    
    \barNumberCheck 57
    s4.*6 |
    s8 \tempo 8 = 138 s \tempo 8 = 126 s |
    \tempo 8 = 116 s4. |
  }
  \repeat volta 2 {
    \barNumberCheck 65
    \tempo 8 = 152
    \grace { s16 } s4.*56 |
    
    \barNumberCheck 121
    s4.*6 |
    \tag layout { s4.*2 | }
    \tag midi {
      \alternative {
        {
          s8 \tempo 8 = 138 s \tempo 8 = 126 s |
          \tempo 8 = 116 s4. |
        }
        {
          \tempo 8 = 132 s8 \tempo 8 = 116 s \tempo 8 = 104 s |
          \tempo 8 = 80 s4. |
        }
      }
    }
  }
}

forceBreaks = {
  % page 1
  \grace { s16 } s4.*6 \break
  \grace { s16 } s4.*6 \break
  s4.*7 \break
  \grace { s8 } s4.*6 \break
  s4.*7 \pageBreak
  
  % page 2
  \grace { s16 } s4.*5 \break
  s4.*6 \break
  s4.*7 \break
  \grace { s16 } s4.*7 \break
  s4.*7 \pageBreak
  
  % page 3
  \grace { s16 } s4.*6 \break
  s4.*6 \break
  s4.*5 \break
  \grace { s8. } s4.*5 \break
  s4.*6 \break
  s4.*6 \pageBreak
  
  % page 4
  s4.*5 \break
  \grace { s8 } s4.*6 \break
  s4.*6 \break
  s4.*6 \break
}

\score {
  \keepWithTag layout  
  \new PianoStaff \with {
    \override StaffGrouper.staff-staff-spacing = 
      #'((basic-distance . 9)
         (padding . 1))
  } <<
    \new Staff = "upper" \rightHand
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

% Can't use articulate.ly because of the initial grace note bug
% \include "articulate.ly"

\score {
  \keepWithTag midi
  \unfoldRepeats <<
    \new Staff = "upper" << \rightHand \tempi >>
    \new Staff = "lower" << \leftHand \tempi >>
  >>
  \midi {}
}
