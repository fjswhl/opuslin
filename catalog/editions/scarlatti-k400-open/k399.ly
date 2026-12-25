% Opuslin edition: standalone piece extracted from ksnortum/scarlatti-sonatas-k391-k400 (CC BY-SA 4.0)
% Source commit: 84723c3ea1dbbdbf1e81ebc1a550abc68175f7ae (v0.1) — sonata-k399.ly
% Typeset by Knute Snortum (https://github.com/ksnortum)
% License: CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/)
% Changes: Flattened local include(s) globals.ily into a standalone LilyPond 2.26.0 file (source declared LilyPond 2.26); removed articulate.ly include and replaced \articulate with \unfoldRepeats for browser LilyPond compatibility (matching sonata-k204b.ly and piano-scarlatti-recovered); added tagline = ##f; preserved all notes, repeats, dynamics, pedal, tempi, and ornaments verbatim.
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

\header { 
  title  = "Sonata in C major"
  opus   = "K.399"
  source = "https://s9.imslp.org/files/imglnks/usimg/f/f3/IMSLP914545-PMLP539113-E4489_10-12-Scarlatti_-_Keyboard_Sonatas,_L.272-285.pdf"
  tagline = ##f
}

%
% Positions and shapes
%

slurShapeA = \shape #'((0 . 0) (0 . -1) (0 . 0) (0 . 0)) \etc
slurShapeB = \shape #'((0 . -2) (0 . 0) (1 . 1.5) (0 . -2)) \etc
slurShapeC = \shape #'((0 . 2.5) (0 . 0) (0 . -0.5) (-0.25 . 0.5)) \etc
slurShapeD = \shape #'((0 . 0) (0 . 0) (0 . 1) (0 . -1.5)) \etc
slurShapeE = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . -2.5) (0 . -1.5) (0 . 1.5))
                      ) \etc
slurShapeF = \shape #'((0 . 0) (0 . 0) (1 . 1.5) (-0.25 . -1.5)) \etc
slurShapeG = \shape #'((0 . 0) (0 . 0.5) (0 . -1.5) (0 . 0)) \etc
slurShapeH = \shape #'((0 . 0) (0 . 0) (0 . -1) (0 . 2)) \etc
slurShapeI = \shape #'((0 . -0.5) (0 . 0) (0 . 1) (0 . -0.5)) \etc
slurShapeJ = \shape #'((0 . 0) (0 . 0.5) (0 . 0.5) (0 . 0)) \etc
slurShapeK = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0.5) (-0.25 . 1))
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeL = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0.5) (0 . 1) (0 . -1))
                      ) \etc
slurShapeM = \shape #'((0.3 . 0) (0.3 . 0) (0 . 0) (0 . 0)) \etc
slurShapeN = \shape #'(
                        ((0 . 0) (0 . 1) (0 . 1) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeO = \shape #'((0 . 0) (0 . 1) (0 . 1) (0 . 0)) \etc
slurShapeP = \shape #'((0 . -0.5) (0 . 0.5) (0 . 0) (0 . 0)) \etc
slurShapeQ = \shape #'((0 . -0.5) (0 . 1) (0 . 1) (0 . 0)) \etc
slurShapeR = \shape #'((0 . -0.5) (0 . 1) (0 . 1) (0 . 0)) \etc

%
% Music
%

global = {
  \time 3/8
  \key c \major
}

rightHand = \relative {
  \global
  \repeat volta 2 {
    e''8( f) g-. |
    e16( f) f( g) g( a) |
    a16( g) g( f) f( e) |
    e16( d) d( c) c-\slurShapeQ ( e |
    d16 f e d c b |
    c16 g e c e g |
    e'8-.) f-. g-. |
    e16( f) f( g) g( a) |
    
    \barNumberCheck 9
    a16( g) g( f) f( e) |
    e16( d) d( c) c-\slurShapeR ( e |
    d16 f e d c b |
    c16 g e c e g) |
    g16( c e g) g( f) |
    f16( e) e( d) d( e) |
    \stemDown e,16( g c e) e( d) |
    d16( c) c( b) b( c) |
    
    \barNumberCheck 17
    g16( c e g) g( f) |
    f16( e) e( d) d( e) |
    e,16( g c e) e( d) |
    d16( c) c( b) b( c) |
    d8( e16 fs8 g16) |
    d8( e16 fs8 g16) |
    d8-\slurShapeB \( e d |
    c8 b8. d16 |
    
    \barNumberCheck 25
    \stemNeutral b8 \grace { a32( } a8.)-\insideSlur \trill g32 a\) |
    a8( b16 c8 d16) |
    a8( b16 c8 d16) |
    g,16( fs g a b g |
    a16 c b a g fs) |
    \appoggiatura { fs8 } g4. |
    a8( b16 c8 d16) |
    a8( b16 c8 d16) |
    
    \barNumberCheck 33
    g,16-\slurShapeD ( fs g a b g |
    a16 c b a g fs |
    g16) a'-\slurShapeE ( g fs e d |
    c16 b e d c b |
    d16 c b a c b |
    a16 g fs g a fs |
    g16) a'-\slurShapeF ( g fs e d |
    c16 b e d c b |
    
    \barNumberCheck 41
    d16 c b a c b |
    a16 g fs g a fs |
    g16) fs'( g d) d( ds) |
    ds16( e) e( c) c( cs) |
    cs16( d) d( b) b-\slurShapeG ( g |
    a16 c b a g fs |
    g16 g') g( d) d( ds) |
    ds16( e) e( c) c( cs) |
    
    \barNumberCheck 49
    cs16( d) d( b) b-\slurShapeH ( g |
    a16 c b a g fs |
    g4.) |
  }
  \repeat volta 2 {
    d'8( e16 f!8 g16) |
    d8( e16 f8 g16) |
    c,16-\slurShapeI ( b c d e c |
    d16 f e a g f~ |
    f8 e16.-\insideSlur \prall d32 c8) |
    
    \barNumberCheck 57
    e8( f16 g8 a16) |
    e8( f16 g8 a16) |
    d,16-\slurShapeJ ( cs d e f d |
    e16 g f bf a g~ |
    g8 f16.\prall e32 d8) |
    r16 g( e d) d( cs) |
    cs16( d) d( cs) cs( d) |
    r16 g( e d) d( cs) |
    
    \barNumberCheck 65
    cs16( d) d( cs) cs( d) |
    r16 f( d c!) c( b) |
    b16( c) c( b) b( c) |
    r16 f( d c) c( b) |
    b16( c) c( b) b( c) |
    r16 bf'( g f) f( e) |
    e16( f) f( e) e( f) |
    r16 bf( g f) f( e) |
    
    \barNumberCheck 73
    e16( f) f( ef) ef( df) |
    df16( c) c( bf) bf( af) |
    af16( g) g( f) f( e!) |
    e16( f) f8.(\trill e32 f) |
    \appoggiatura { f16 } g4. |
    g8( a16 bf8 c16) |
    g8( a16 bf8 c16) |
    f,16-\slurShapeL ( e f g a f |
    
    \barNumberCheck 81
    g16 bf a c b d |
    c16 e d f e g |
    f16 a g e a c,) |
    \grace { b( } b8.)-\slurShapeM (\prall a16 g8) |
    d'8( e16 f8 g16) |
    d8( e16 f8 g16) |
    c,16( b c d e c |
    d16 f e d c b) |
    
    \barNumberCheck 89
    \appoggiatura { b8 } c4. |
    d8( e16 f8 g16) |
    d8( e16 f8 g16) |
    c,16( b c d e c |
    d16 f e d c b |
    c16) e'-\slurShapeN ( d c b a |
    g16 f a g f e |
    g16 f e d f e |
    
    \barNumberCheck 97
    d16 c b c d b |
    c16) e'-\slurShapeO ( d c b a |
    g16 f a g f e |
    g16 f e d f e |
    d16 c b c d b |
    c16) b'( c g) g( gs) |
    gs( a) a( f) f( fs) |
    fs16( g!) g( e) e( c |
    
    \barNumberCheck 105
    d16 f! e d c b |
    c16) b'( c g) g( gs) |
    gs( a) a( f) f( fs) |
    fs16( g!) g( e) e-\slurShapeP ( c |
    d16 f! e d c b |
    c4.) |
  }
}

leftHand = \relative {
  \global
  \clef bass
  \repeat volta 2 {
    c'4 b8-. |
    c8-\slurShapeA ( d e |
    f8 b,) g-. |
    c4 e,8( |
    \stemDown f8 g) g,-. |
    \stemNeutral c,4 r8 |
    c''4 b8-. |
    c8-\slurShapeA ( d e |
    
    \barNumberCheck 9
    f8 b,) g-. |
    c4 e,8( |
    \stemDown f8 g) g,-. |
    \stemNeutral c,4 r8 |
    c'4 g8-. |
    c,4. |
    c'4 g8-. |
    c,4. |
    
    \barNumberCheck 17
    c'4 g8-. |
    c,4. |
    c'4 g8-. |
    c,4. |
    \clef treble r16 b'''( c a g8) |
    r16 b( c a g8) |
    r16 b-\slurShapeC _( c a b g |
    a16 fs g e b g |
    
    \barNumberCheck 25
    \clef bass d'4 d,8) |
    r16 fs'( g e d8) |
    r16 fs( g e d8~ |
    d16 c b a g8-.) |
    c8( d) d,-. |
    g4. |
    r16 fs'( g e d8) |
    r16 fs( g e d8~ |
    
    \barNumberCheck 33
    d16 c b a g8-.) |
    c8( d) d,-. |
    \makeOctaves #1 {
      g,4. |
      a4. |
      b4. |
      c8-. d4 |
      g,4. |
      a4. |
      
      \barNumberCheck 41
      b4. |
      c8-. d4_( |
    }
    g4) b8( |
    \addStaccato {
      c8) a fs |
      b8 g b, |
    }
    c8( d-.) d,-. |
    g4 b'8( |
    \addStaccato {
      c8) a fs |
      
      \barNumberCheck 49
      b8 g b, |
    }
    c8( d-.) d,-. |
    <g g'>4. |
  }
  \repeat volta 2 {
    \clefAfterBarAtBreak
    \clef treble 
    r16 b''( c a g8) |
    \revertBreakAlignment
    r16 b( c a g8~ |
    g16 f e d c8-.) |
    \clef bass b8( c) g-. |
    c,4. |
    
    \barNumberCheck 57
    \clef treble r16 cs''( d bf a8) |
    r16 cs-\slurShapeK ( d bf a8~ |
    a16 g f e d8) |
    \clef bass cs8( d) a-. |
    d,4. |
    \clef treble <g' bf>8 q q |
    <f a>8 q q |
    <g bf>8 q q |
    
    \barNumberCheck 65
    <f a>8 q q |
    <f af>8 q q |
    <ef g>8 q q |
    <f af>8 q q |
    <e! g>8 q q |
    <g bf>8 q q |
    <af c>8 q q |
    <g bf>8 q q |
    
    \barNumberCheck 73
    <af c>8 q <g bf> |
    <f af>8 <ef g> <df f> |
    \clef bass <c ef>8 <bf df> <af c> |
    << 
      { \voiceTwo g8 af( f | } 
      \new Voice { \voiceThree bf8 c4 | } 
    >>
    \oneVoice c8 c,) r |
    r16 e'( f d c8) |
    r16 e( f d c8~ |
    c16 bf a g f8-.) |
    
    \barNumberCheck 81
    e8( f d |
    e8 b c |
    a8 e) f-. |
    g4. |
    \clef treble r16 b''( c a g8) |
    r16 b( c a g8~ |
    g16 f e d c8-.) |
    \clef bass f,8( g) g,-. |
    
    \barNumberCheck 89
    c4. |
    \clef treble r16 b''( c a g8) |
    r16 b( c a g8~ |
    g16 f e d c8-.) |
    \clef bass f,8( g) g,-. |
    \makeOctaves #1 {
      c,4. |
      d4. |
      e4. |
      
      \barNumberCheck 97
      f8-. g4 |
      c,4. |
      d4. |
      e4. |
      f8-. g4 |
    }
    <c, c'>4 e''8( |
    f8-.) d-. b-. |
    e8-. c-. e,( |
    
    \barNumberCheck 105
    \stemDown f8) g-. g,-. |
    \stemNeutral c4 e8( 
    f8-.) d-. b-. |
    e8-. c-. e,( |
    f8 g-.) g,-. |
    <c c'>4.-> \clef treble |
  }
}

dynamics = {
  \override DynamicTextSpanner.style = #'none
  \repeat volta 2 {
    s4.-\tweak Y-offset #-2 \f |
    s8 s8.\< s16\! |
    s8.\> s8.\! |
    s4.*3 |
    s8 s4-\tweak Y-offset #-2 \p |
    s8 s8.-\tweak Y-offset #2 \< s16\! |
    
    \barNumberCheck 9
    s8.-\tweak Y-offset #2 \> s8.\! |
    s4.*2 |
    s4\< s16 s\! |
    s4.\mf |
    s4\> s16 s\! |
    s4.\p |
    s4. |
    
    \barNumberCheck 17
    s4.\mf |
    s4\> s16 s\! |
    s4.\p |
    s4.*2 |
    s4.-\tweak Y-offset #-0.5 \cresc |
    s4.*2 |
    
    \barNumberCheck 25
    s4.-\tweak Y-offset #-1 \mf |
    s4.\p |
    s4.\cresc |
    s4.*2 |
    s4.-\tweak Y-offset #-2 \f |
    s4.\p |
    s4.\cresc |
    
    \barNumberCheck 33
    s4.*2 |
    s4.-\tweak Y-offset #-2 \f |
    s4.*3 |
    s16 s\p s4 |
    s4.\cresc |
    
    \barNumberCheck 41
    s4.*2 |
    s4.\f |
    s4.*3 |
    s16 s\p s4 |
    s4.\cresc |
    
    \barNumberCheck 49
    s4.*2 |
    s4.\f |
  }
  \repeat volta 2 {
    s4.\p |
    s4.\cresc |
    s4.*2 |
    s4.\f |
    
    \barNumberCheck 57
    s4.\p |
    s4.\cresc |
    s4.*2 |
    s4.\f |
    s4.\p |
    s4.*2 |
    
    \barNumberCheck 65
    s4.*5 |
    s4.\mf |
    s4. |
    s4.\p |
    
    \barNumberCheck 73
    s4.\cresc |
    s4.*2 |
    s4.\f |
    s8\> s4\! |
    s4.\p |
    s4.\cresc |
    s4. |
    
    \barNumberCheck 81
    s4.*3 |
    s4.\f |
    s4.\p |
    s4.\cresc |
    s4.*2 |
    
    \barNumberCheck 89
    s4.\f |
    s4.\p |
    s4.\cresc |
    s4.*2 |
    s4.\f |
    s4.*2 |
    
    \barNumberCheck 97
    s4. |
    s16 s\p s4 |
    s4.\cresc |
    s4.*2 |
    s4.\f |
    s4.*2 |
    
    \barNumberCheck 105
    s4. |
    s16 s\p s4 |
    s4.\cresc |
    s4.*2 |
    s4.\f |
  }
}

tempi = {
  \repeat volta 2 {
    \tempo "Allegro" 4. = 80
    s4.*48 |
    
    \barNumberCheck 49
    s4. |
    \set Score.tempoHideNote = ##t
    \tempo 4. = 72 s8 \tempo 4. = 66 s \tempo 4. = 60 s |
    \tempo 4. = 56 s4. |
  }
  \repeat volta 2 {
    \tempo 4. = 80
    s4.*5 |
    
    \barNumberCheck 57
    s4.*48 |
    
    \barNumberCheck 105
    s4.*4 |
    \tag layout { s4.*2 | }
    \tag midi {
      \alternative {
        {
          \tempo 4. = 72 s8 \tempo 4. = 66 s \tempo 4. = 60 s |
          \tempo 4. = 56 s4. |
        }
        {
          \tempo 4. = 69 s8 \tempo 4. = 60 s \tempo 4. = 54 s |
          \tempo 4. = 30 s4. |
        }
      }
    }
  }
}

forceBreaks = {
  % page 1
  s4.*7 \break
  s4.*7 \break
  s4.*7 \break
  s4.*8 \break
  \grace { s8 } s4.*8 \pageBreak
  
  % page 2
  s4.*7 \break
  s4.*7 \break
  s4.*7 \break
  s4.*6 \break
  s4.*6 \break
  s4.*6 \pageBreak
  
  % page 3
  \grace { s16 } s4.*6 \break
  s4.*7 \break
  s4.*7 \break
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
