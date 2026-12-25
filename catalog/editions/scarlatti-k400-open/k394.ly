% Opuslin edition: standalone piece extracted from ksnortum/scarlatti-sonatas-k391-k400 (CC BY-SA 4.0)
% Source commit: 84723c3ea1dbbdbf1e81ebc1a550abc68175f7ae (v0.1) — sonata-k394.ly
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
  title  = "Sonata in E minor"
  opus   = "K.394"
  source = "https://ks15.imslp.org/files/imglnks/usimg/e/e7/IMSLP914418-PMLP537909-E4489_13-18-Scarlatti_-_Keyboard_Sonatas,_L.272-285.pdf"
  tagline = ##f
}

%
% Positions and shapes
%

slurShapeA = \shape #'((0.3 . 0) (0.3 . 0) (0 . 0) (0 . 0)) \etc
slurShapeB = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.3 . 0) (0.3 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeC = \shape #'((0 . -1.25) (0 . 0) (0 . 0.5) (0 . -1.25)) \etc
slurShapeD = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.3 . 0) (0.3 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeE = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (-0.2 . 0.25))
                        ((0.2 . 0) (0.2 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeF = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . 0) (0 . -2.5))
                      ) \etc
slurShapeG = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.3 . 0) (0.3 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeH = \shape #'((0.5 . 0) (0 . -0.5) (0 . 0) (0 . 0)) \etc
slurShapeI = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.3 . 0) (0.3 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeJ = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.3 . 0) (0.3 . 0) (0 . 1) (0 . 2.5))
                      ) \etc
slurShapeK = \shape #'((0.3 . 0) (0.3 . 0) (0 . 0) (0 . 0)) \etc
slurShapeL = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.3 . 0) (0.3 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeM = \shape #'((0.3 . -0.2) (0.3 . 0) (0 . 0) (0 . 0)) \etc
slurShapeN = \shape #'((0.3 . 0) (0.3 . 1) (0 . 1) (0 . 0)) \etc
slurShapeO = \shape #'((0 . 0) (0 . 1) (0 . 3) (0 . -6)) \etc
slurShapeP = \shape #'((0 . 0) (0 . 1) (0 . 3) (0 . -6)) \etc
slurShapeQ = \shape #'((-0.25 . 2.5) (0 . 2) (0 . -7) (-1 . -4.5)) \etc
slurShapeR = \shape #'((-0.25 . 2.5) (0 . 2) (0 . -8) (-0.5 . -5)) \etc
slurShapeS = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.3 . 0) (0.3 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeT = \shape #'((0.5 . 0) (0 . 0) (0 . 0) (0 . 0)) \etc
slurShapeU = \shape #'((0 . -0.5) (0 . 0) (-0.3 . 0) (-0.3 . 0)) \etc
slurShapeV = \shape #'(
                        ((0 . 0) (0 . 0) (3 . 0) (3 . 0))
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeW = \shape #'(
                        ((0 . 0) (0 . 0) (2.75 . 1.25) (2.75 . 1.25))
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeX = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.3 . 0) (0.3 . 0) (0 . 2.5) (0 . 2.5))
                      ) \etc
slurShapeY = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.3 . 2.5) (0.3 . 2.5) (0 . 2.5) (0 . 2.5))
                      ) \etc
slurShapeZ = \shape #'((0 . 0) (0 . 0.5) (0 . 0.5) (0 . 0)) \etc
slurShapeAA = \shape #'(
                         ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                         ((0.3 . 0) (0.3 . 0) (0 . 0) (0 . 0))
                       ) \etc
slurShapeAB = \shape #'((0 . -0.5) (0 . 0.5) (0 . 0.5) (0 . 0)) \etc
slurShapeAC = 
  \shape #'((-0.3 . 0.2) (-0.3 . 0.2) (-0.3 . 0.3) (-0.3 . 0.3)) \etc
slurShapeAD = \shape #'((0 . 0) (0 . 0.3) (0 . 0.3) (0 . -0.5)) \etc
slurShapeAE = \shape #'((0 . 0) (0 . 0) (0 . 0.2) (0 . 0.2)) \etc

moveNoteA = \once \override Staff.NoteHead.extra-spacing-width  = #'(-0.2 . 0)

%
% Music
%

global = {
  \time 2/2
  \key e \minor
  \beamEighths.22
}

rightHand = \relative {
  \global
  \repeat volta 2 {
    \osp #'(-0.5 . 0) b''4( a8 b  c4-.) \osp #'(0 . -1) a( |
    b4 fs g ds |
    e4 b c a |
    b4 fs g ds |
    e4 b) \grace { d!16( } c2)(\trill |
    << 
      { \staffDown b4)( a8 b c4-.) s | } 
      \new Voice { R1 | } 
    >>
    \staffUp R1*2 |
    
    \barNumberCheck 9
    r4 ds'-. fs2->~ |
    fs4 ds-. a'2->~ |
    a4 ds,-. fs2->~ |
    fs4 ds-. a'2->~ |
    a4 g8-\slurShapeB \( a  b a g fs |
    \appoggiatura { a8 } g4 fs8 g \appoggiatura { b8 } a4 g8 fs |
    e4 b8 e \grace { ds8( } \afterGrace 15/16 ds2)\trill { cs16 ds } |
    e8\) r r4 r2 |
    
    \barNumberCheck 17
    r8 e,( fs g  a b cs ds |
    e4 d!) \acciaccatura { e8 } d4( c! |
    b8) r r4 r2 |
    r8 g( a b  c d e fs |
    g4 fs) \acciaccatura { g8 } fs4( e |
    d8) r r4 r2 |
    r8 b( cs d  e fs gs as |
    b4 a!) a( g!) |
    
    \barNumberCheck 25
    fs4(\prall e8 fs  g4 fs) |
    e4(\prall d8 e  fs4 e |
    d4) d'( fs, gs |
    a4 cs) cs,-\slurShapeD ( d |
    e4 b') \osp #'(-1.5 . -1.5) b,( cs |
    d4 cs8 b  cs4 b8 as |
    b2) fs'~ |
    fs4 e8( d  cs4) e~ |
    
    \barNumberCheck 33
    e d8-\slurShapeE ( cs b2~ |
    b4) as( b cs |
    d4) b( e fs 
    << 
      { 
        \voiceOne g1~ |
        \oneVoice <cs, g'>4)
      } 
      \new Voice { 
        \voiceFour r4 b( as b |
        \hideNoteHead cs4)
      } 
    >>
    fs8-\slurShapeG ( e d4 cs8 b |
    fs'4 e8 d)  cs4-\slurShapeH (\prall b8 as |
    b1) |
    cs2.( d8 e |
    
    \barNumberCheck 41
    d8 cs b4) as'( b) |
    cs,2.-\slurShapeI ( d8 e |
    d8 cs b4) as'( b) |
    \osp #'(-2.5 . -1) cs,2.( d8 e |
    d4 cs8 d \appoggiatura { fs } e4 d8 cs |
    b4-.) fs8_\( b \grace { as( } \afterGrace 15/16 as2)\trill { gs16 as } |
    b1\) |
    cs,2.( d8 e |
    
    \barNumberCheck 49
    d8 cs b4) as'( b) |
    cs,2.( d8 e |
    d8 cs b4) as'( b) |
    cs,2.( d8 e |
    d4 cs8 d \appoggiatura { fs } e4 d8 cs |
    b2) \grace { as8( } \afterGrace 15/16 as2)-\slurShapeK (\trill { gs16 as } |
    b4) b''( g e) |
    g4( e) g( e) |
    
    \barNumberCheck 57
    d4-\slurShapeL ( cs8 d \appoggiatura { fs } e4 d8 cs |
    b4) fs8_\( b \grace { as8( } \afterGrace 15/16 as2)\trill { gs16 as } |
    b4\) b( g e) |
    g4( e) g( e) |
    d4( cs8 d \appoggiatura { fs } e4 d8 cs |
    % AfterGrace, first sixteenth note is g-natural in the source
    b4) fs8\( b \grace { as8( } \afterGrace 15/16 as2)\trill { gs16 as } |
    b1\) |
  }
  \repeat volta 2 {
    \grace { \moveNoteA e'16( a } cs16)( a e cs  a e a cs  e a, cs e  a e a cs |
    
    \barNumberCheck 65
    d16)-\slurShapeM ( a fs d  a fs d fs  a d fs a  d, fs a d |
    cs16)( a e cs  a e a cs  e a, cs e  a e a cs |
    d16)-\slurShapeN ( a fs d  a fs d fs  a d fs a  d, fs a d |
    cs16)-\slurShapeO ( a e cs  a e cs a 
    << 
      { \staffDown e cs a e a,4) | } 
      \new Voice { r2 | } 
    >>
    \staffUp R1\fermata |
    \graceSpacing \grace { c'''!32( f a } c16)( a f c  a f a c  f c f a32 c
      a16 f c32 f a c) |
    \graceSpacing \grace { d,32( f bf } d16)( bf f d  bf f bf d  f d f bf32 d
      bf16 f d32 f bf d) |
    \graceSpacing \grace { c,32( f a } c16)( a f c  a f a c  f c f a32 c
      a16 f c32 f a c) |
    
    \barNumberCheck 73
    \graceSpacing \grace { d,32( f bf } d16)( bf f d  bf f bf d  f d f bf32 d
      bf16 f d32 f bf d) |
    \grace { c,32([ f a] } c16)-\slurShapeP ( a f c  a f c a 
    << 
      { \staffDown f c a f f,4) | } 
      \new Voice { r2 | } 
    >>
    \staffUp R1\fermata |
    r4 af'''' a2-\tag layout \prallprall -\tag midi \prall ^\trillFlat |
    r4 f f2-\tag layout \prallprall -\tag midi \prall |
    r4 df df2-\tag layout \prallprall -\tag midi \prall ^\trillFlat |
    r4 bf bf2-\tag layout \prallprall -\tag midi \prall |
    r4 gf gf2-\tag layout \prallprall -\tag midi \prall ^\trillFlat |
    
    \barNumberCheck 81
    r4 ef ef2-\tag layout \prallprall -\tag midi \prall ^\trillNatural |
    ef2-\tag layout \prallprall -\tag midi \prall ^\trillNatural
      ef-\tag layout \prallprall -\tag midi \prall |
    ef4(\prall ^\trillNatural d8 ef  f4 bf) |
    bf2-\tag layout \prallprall -\tag midi \prall ^\trillNatural
      b-\tag layout \prallprall -\tag midi \prall |
    bf2-\tag layout \prallprall -\tag midi \prall b-\tag layout \prallprall
      -\tag midi \prall |
    <af c>-\tag layout \prallprall -\tag midi \prall
      << { d8( ef f4) } \\ { g,2 } >> |
    << { ef'16( d c8) ef4 } \\ { g,2 } >> ef'2-\tag layout \prallprall
      -\tag midi \prall ^\trillNatural |
    ef2-\tag layout \prallprall -\tag midi \prall ^\trillNatural 
      ef-\tag layout \prallprall -\tag midi \prall |
    
    \barNumberCheck 89
    ef2-\tag layout \prallprall -\tag midi \prall ^\trillNatural
      e-\tag layout \prallprall -\tag midi \prall |
    <df f>2-\tag layout \prallprall -\tag midi \prall
      << { g8( af bf4) } \\ { c,2 } >> |
    << { af'16( g f8) af4 } \\ { c,2 } >> af'2-\tag layout \prallprall
      -\tag midi \prall ^\trillFlat |
    af2-\tag layout \prallprall -\tag midi \prall ^\trillFlat af |
    af2-\tag layout \prallprall -\tag midi \prall ^\trillFlat 
      af~-\tag layout \prallprall -\tag midi \prall |
    af4 d( g, f) |
    f4 ef8(\prall d) \osp #'(-0.5 . 0) ef4( g |
    c4-.) d,2( c4) |
    
    \barNumberCheck 97
    c4(\prall b8 c d2) |
    \addStaccato {
      r4 b( d b) |
      r4 b( d b) |
    }
    d'2( d,) |
    d4-\slurShapeT (\prall cs8 d e2) |
    \addStaccato {
      r4 cs( e cs) |
      r4 cs( e cs) |
    }
    e'2( e,) |
    
    \barNumberCheck 105
    e4-\slurShapeAE (\prall ds8 e fs2~ |
    fs4) g( a b |
    c8 b a g  fs4) e(~ |
    e4 ds e fs |
    g4) g-\slurShapeV ( a b |
    c4) e,( ds e |
    fs4 a g fs) |
    b4( c) \appoggiatura { b8 } a4( g8 fs |
    
    \barNumberCheck 113
    e4-.) b8-\slurShapeAD \( e \grace { ds8( } \afterGrace 15/16 ds2)\trill
      { cs16 ds } |
    e1\) |
    fs2.( g8 a |
    g8 fs e4)  ds'( e) |
    fs,2.( g8 a |
    g8 fs e4)  ds'( e) |
    fs,2.( g8 a |
    g4 fs8 g \appoggiatura { b } a4 g8 fs |
    
    \barNumberCheck 121
    e4-.) b8-\slurShapeZ \( e \grace { ds8( } ds2)\trill |
    e1\) |
    fs,2.( g8 a |
    g8 fs e4) ds'( e) |
    fs,2.( g8 a |
    g8 fs e4) ds'( e) |
    fs,2.\( g8 a |
    g4 fs8 g \appoggiatura { b } a4 g8 fs |
    
    \barNumberCheck 129
    e2 \grace { ds8( } \afterGrace 15/16 ds2)\trill { cs16 ds } |
    e4\) e''( c a) |
    c4( a) c( a) |
    g4( fs8 g \appoggiatura { b } a4 g8 fs |
    e4) b8-\slurShapeAB \( e \grace { ds( } \afterGrace 15/16 ds2)\trill
      { cs16 ds\) } |
    r4 e( c a) |
    c4( a) c( a) |
    g4( fs8 g \appoggiatura { b } a4 g8 fs |
    
    \barNumberCheck 137
    e4) b8\( e \grace { ds-\slurShapeAC ( } \afterGrace 15/16
      <\parenthesize a ds)>2\trill { cs16 ds } |
    e1\)\fermata |
  }
}

leftHand = \relative {
  \global
  \clef bass
  \repeat volta 2 {
    R1*5 |
    s2. \osp #'(0 . 2) a4( |
    b4 fs g ds |
    e4 b) \grace { d!16( } c2)-\slurShapeA (\trill |
    
    \barNumberCheck 9
    b2.) b'4-. |
    c,2.-> a'4-. |
    b,2.-> b'4-. |
    c,2.-> a'4-. |
    ds,2( b |
    e2) <c a'>( |
    <b e g>2) <b fs' a> |
    r8 e( fs g  a b cs ds |
    
    \barNumberCheck 17
    e8) r r4 r2 |
    e,2( fs |
    \override Parentheses.font-size = #-3
    \parenthesize g8-.)\noBeam g( a b  c d e fs |
    g8) r r4 r2 |
    \clef treble g2( as |
    \parenthesize b8-.)\noBeam b,_( cs d  e fs gs as |
    b8) r r4 r2 |
    b2-\slurShapeC ( cs |
    
    \barNumberCheck 25
    d2 b |
    cs2 as |
    b2) b,( |
    a2) a'( |
    g2) g_( |
    fs2 \clef bass fs, |
    b4-.) b'( fs gs |
    a4) a,( e' fs |
    
    \barNumberCheck 33
    g4) g,-\slurShapeF ( d' e |
    fs8 g e fs  d e cs d |
    b8 cs a! b  g a fs g |
    e8 fs d e  cs d b cs |
    as4) fs_( b e |
    fs2 fs, |
    b4-.) \clef treble fs''( g fs |
    e4 b' as fs |
    
    \barNumberCheck 41
    b,4) fs'( g fs |
    e4 b' as fs |
    b,4) fs'( g fs |
    e4 b' as fs |
    b,2) \clef bass <g e'>2( |
    <fs d'>2 <fs cs'>) |
    b,4 fs'-\slurShapeJ ( g fs |
    e4 b' as fs |
    
    \barNumberCheck 49
    b,4) fs'( g fs |
    e4 b' as fs |
    b,4) fs'( g fs |
    e4 b' as fs |
    b,2) \osp #'(0 . 2) e( |
    fs2 fs, |
    b2) e' |
    <as, e' g>2 q |
    
    \barNumberCheck 57
    <b fs'>2 <g e'>( |
    <fs b d>2) <fs cs' e> |
    <b, b'>2 e |
    << 
      { 
        \voiceThree as,2 as |
        b2 g_( |
        fs2) fs |
      } 
      \new Voice {
        \override Parentheses.font-size = #1
        \voiceThree \parenthesize <e' g>2 \parenthesize q |
        \override Parentheses.font-size = #-2
        \parenthesize fs2 \parenthesize e |
        \override Parentheses.font-size = #1
        \parenthesize <b d>2 \parenthesize <cs e> |
      } 
    >>
    \oneVoice <b, b'>1 |
  }
  \repeat volta 2 {
    \set tieWaitForNote = ##t
    \grace { a'16~ e'_~ } <a, e' a>1 |
    
    \barNumberCheck 65
    \graceSpacing \grace { a16~ d~ fs~ } <a, d fs a>1 |
    \grace { a16~ e'_~ } <a, e' a>1 |
    \graceSpacing \grace { a16~ d~ fs~ } <a, d fs a>1 |
    \graceSpacing \grace { a16~ e'_~ } <a, e' a>2 s |
    R1\fermata |
    \graceSpacing \grace { f32~ c'_~ e } <f, c' f>1 |
    \graceSpacing \grace { f32~ bf~ d~ } <f, bf d f>1 |
    \graceSpacing \grace { f32~ c'_~ e } <f, c' f>1 |
    
    \barNumberCheck 73
    \graceSpacing \grace { f32~ bf~ d~ } <f, bf d f>1 |
    \grace { f32~[ c'_~ e] } <f, c' f>2 s |
    R1\fermata |
    \addStaccato {
      \clef treble <f'' c'>4( q q q) |
      <df af'>4( q q q) |
      <bf f'>4( q q q) |
      \clef bass <gf df'>4( q q q) |
      <ef bf'>4( q q q) |
      
      \barNumberCheck 81
      <cf gf'>4( q q q) |
      <cf af'>4( q) <cf a'>( q) |
    }
    <bf bf'>1 |
    r4 \clef treble <ef' g>( <d f>) <d g>( |
    <ef g>) 
    << 
      { 
        s2. |
        <c f>4-.( q-.) 
      } 
      \new Voice {
        <ef g>4-\slurShapeQ ^( <d f> <d g> |
        \staffUp \hideNoteHead af'2)
      } 
    >>
    <b, f'>4-.( q-.) |
    c2 r4 <af' c>-.-\slurShapeS ( |
    q4-.) q( <g bf>) q( |
    
    \barNumberCheck 89
    <af c>4)
    << 
      { 
        s2. |
        <f bf>4-.( q-.) 
      } 
      \new Voice { 
        <af c>4-\slurShapeR ^( <g bf> <g c> |
        \staffUp \hideNoteHead df'2)
      } 
    >>
    <e, bf'>4-.( q-.) |
    f2 r4 <df f af>-.( |
    \addStaccato {
      q4 q) <c ef af>( q) |
      <df f af>4( q) <c f af>( q) |
      <b! f' g>4( q q q) |
      <c g'>4( q q q) |
      \clef bass <af f'>4( q q q) |
    }
    
    \barNumberCheck 97
    <g ef'>4( <g d'>) q-.( q-.) |
    \addStaccato {
      <g f'>4( <g d'> <g f'> <g d'> |
      <g f'>4 <g d'> <g f'> <g d'> |
      <gs f'>4 <gs d'> <gs f'> <gs d'>) |
      <a e'>4( q q q |
    }
    q4-. q-.) q-\slurShapeU ( <a fs'!> |
    \addStaccato {
      <as g'>4)( <as e'> <as g'> <as e'> |
      <as g'>4 <as e'> <as g'> <as e'>) |
      
      \barNumberCheck 105
      <b fs'>4( q q q) |
    }
    <a a'>4-.( q-.) q( <a g'> |
    <a fs'>4 <a g'> <a a'>) q-. |
    \clef treble b'8-\slurShapeW ( c a b  g a fs g |
    e8 fs d! e  c d b c |
    \clef bass a8 b g a  fs g e fs |
    ds8 a' c, a'  b, g' a, fs') |
    <g, e'>2 <a e' a> |
    
    \barNumberCheck 113
    <b e g>( <b fs'>)_( |
    e4) \clef treble b''-\slurShapeX ( c b |
    a4 e' ds b |
    e,4) \osp #'(0 . 2.5) b'( c b |
    a4 e' ds b |
    e,4) b'-\slurShapeY ( c b |
    a4 e' ds b |
    e,2) <c a'>( |
    
    \barNumberCheck 121
    <b e g>2 <b fs'>) |
    \clef bass e,4 b'( c b |
    a4 e' ds b |
    e,4) b'( c b |
    a4 e' ds b |
    e,4) b'( c b |
    a4 e' ds b |
    <e, e'>2) <c e a>-\slurShapeAA ( |
    
    \barNumberCheck 129
    <b e g>2 <b fs'> |
    e2) \clef treble <e' a c> |
    <ds a' c>2 q |
    <e b'>2 <c e a> |
    <b e g>2 <b fs'> |
    \clef bass <e, g b e>2 <e a c> |
    <ds a' c>2 q |
    <e b'>2 <c e a> |
    
    \barNumberCheck 137
    << 
      { 
        \voiceTwo b2
      } 
      \new Voice {
        \override Parentheses.font-size = #1
        \voiceTwo \parenthesize <e g>2 
      } 
    >>
    
    \barNumberCheck 137
    \oneVoice <b, \parenthesize b'>2 |
    e1_\fermata |
  }
}

dynamics = {
  \override DynamicTextSpanner.style = #'none
  \repeat volta 2 {
    s2.\f s4\p |
    s1*2 |
    s1\cresc |
    s2 s-\tweak Y-offset #-1.5 \f |
    s2. s4\p |
    s1\cresc |
    s2 s-\tweak Y-offset #0.5 \f |
    
    \barNumberCheck 9
    s4 s2.\p |
    s1\cresc |
    s1 |
    s2 s\f |
    s1*3 |
    s8 s4\p s8\cresc s2 |
    
    \barNumberCheck 17
    s1 |
    s1-\tweak Y-offset #-1.5 \f |
    s8 s4\p s8\cresc s2 |
    s1 |
    s1\f |
    s8 s2..\p |
    s1 |
    \override DynamicLineSpanner.Y-offset = #0.5
    s2\f s\mf |
    
    \barNumberCheck 25
    s1*8 |
    
    \barNumberCheck 33
    s1 |
    s4\> s\p s2\cresc |
    s1 |
    s1\f |
    s1*2 |
    s4 s2.\p |
    s1 |
    
    \barNumberCheck 41
    s2 s4\f\> s\! |
    s1\p |
    s2 s4\f\> s\! |
    s8\p s2..\cresc |
    s1*2 |
    s4\f s2.\p |
    s1 |
    
    \barNumberCheck 49
    s2 s4\f\> s\! |
    s1\p |
    s2 s4\f\> s\! |
    s2.\p s4\cresc |
    s1*2 |
    s1-\tweak Y-offset #-3 \f |
    s1\p |
    
    \barNumberCheck 57
    s1\cresc |
    s1 |
    s1-\tweak Y-offset #0.5 \f |
    s1-\tweak Y-offset #0.5 \p |
    s1\cresc |
    s1 |
    s1\f |
  }
  \repeat volta 2 {
    \grace { s8 } s1\f |
    
    \barNumberCheck 65
    s1 |
    s2\p s-\tweak Y-offset #-1 \cresc |
    s1 |
    s1\f |
    s1*3 |
    s2\p s-\tweak Y-offset #-1 \cresc |
    
    \barNumberCheck 73
    s1 |
    s1\f |
    s1 |
    s1\p |
    s1*4 |
    
    \barNumberCheck 81
    s1\cresc |
    s1 |
    s2.\mf\> s4\! |
    s1\p |
    s1\cresc |
    s2 s\mf |
    s2 s\p |
    s1 |
    
    \barNumberCheck 89
    s1\cresc |
    s2 s\mf |
    s1*6 |
    
    \barNumberCheck 97
    s1 |
    s4 s2.\p |
    s1 |
    s1\f |
    s1 |
    s4 s2.-\tweak Y-offset #-1.5 \p |
    s1 |
    s1\f |
    
    \barNumberCheck 105
    s1 |
    s4 s2.\p |
    s1\mf |
    s4 s2.-\tweak Y-offset #-2.5 \p |
    s1-\tweak Y-offset #-2 \cresc |
    s1\f |
    s1*2 |
    
    \barNumberCheck 113
    s1 |
    s4 s2.\p |
    s1 |
    s2 s4\f\> s\! |
    s1\p |
    s2 s\f |
    s1\p |
    s1\cresc |
    
    \barNumberCheck 121
    s1 |
    s4\f s2.\p |
    s1 |
    s2 s4\f\> s\! |
    s1\p |
    s2 s4\f\> s\! |
    s1\p |
    s1\cresc |
    
    \barNumberCheck 129
    s1 |
    s1-\tweak Y-offset #-1.5 \f |
    s1\p |
    s1\cresc |
    s1 |
    s1\f |
    s1\p |
    s1\cresc |
    
    \barNumberCheck 137
    s1 |
    s1\f |
  }
}

pedal = {
  \repeat volta 2 {
    s1*56 |
    
    \barNumberCheck 57
    s1*7 |
  }
  \repeat volta 2 {
    \grace { s8\sd } s1 |
    
    \barNumberCheck 65
    \grace { s8.-\tag layout \sd -\tag midi \sud } s1 |
    \grace { s8-\tag layout \sd -\tag midi \sud } s1 |
    \grace { s8.-\tag layout \sd -\tag midi \sud } s1 |
    \grace { s8-\tag layout \sd -\tag midi \sud } s2.. s8\su |
    s1 |
    \grace { s16.\sd } s1 |
    \grace { s16.-\tag layout \sd -\tag midi \sud } s1 |
    \grace { s16.-\tag layout \sd -\tag midi \sud } s1 |
    
    \barNumberCheck 73
    \grace { s16.-\tag layout \sd -\tag midi \sud } s1 |
    \grace { s16.-\tag layout \sd -\tag midi \sud } s2.. s8\su |
    s1 |
    s1\sd |
    s1-\tag layout \sd -\tag midi \sud |
    s1-\tweak Y-offset #-1.5 -\tag layout \sd -\tag midi \sud |
    s1-\tag layout \sd -\tag midi \sud |
    s1-\tag layout \sd -\tag midi \sud |
    
    \barNumberCheck 81
    s1-\tag layout \sd -\tag midi \sud |
    s2-\tag layout \sd -\tag midi \sud s-\tag layout \sd -\tag midi \sud |
    s1\su |
    s1*5 |
    
    \barNumberCheck 89
    s1*2 |
    s2. s4\sd |
    s2 s-\tag layout \sd -\tag midi \sud |
    s2-\tag layout \sd -\tag midi \sud s-\tag layout \sd -\tag midi \sud |
    s1\su |
    s1*2 |
    
    \barNumberCheck 97
    s1 |
    s1-\tweak Y-offset #2 \sd |
    s1 |
    s1-\tag layout \sd -\tag midi \sud |
    s1\su |
    s1 |
    s1\sd |
    s1 |
    
    \barNumberCheck 105
    s1\su |
    s1*7 |
    
    \barNumberCheck 113
    s1*24 |
    
    \barNumberCheck 137
    s1*2 |
  }
}

tempi = {
  \repeat volta 2 {
    \tempo "Allegro" 2 = 120
    s1*56 |
    
    \barNumberCheck 57
    s1*5 |
    \set Score.tempoHideNote = ##t
    s4 \tempo 2 = 108 s \tempo 2 = 96 s2 |
    \tempo 2 = 88 s1 |
  }
  \repeat volta 2 {
    \tempo 2 = 120
    \grace { s8 } s1 |
    
    \barNumberCheck 65
    s1*4 |
    \tempo 2 = 88 s1 |
    \tempo 2 = 120
    s1*3 |
    
    \barNumberCheck 73
    s1*2 |
    \tempo 2 = 88 s1 |
    \tempo 2 = 120
    s1*5 |
    
    \barNumberCheck 81
    s1*56 |
    
    \barNumberCheck 137
    \tag layout { s1*2 | }
    \tag midi {
      \alternative {
        {
          s4 \tempo 2 = 108 s \tempo 2 = 96 s2 |
          \tempo 2 = 88 s1 |
        }
        {
          s4 \tempo 2 = 104 s \tempo 2 = 88 s2 |
          \tempo 2 = 72 s1 |
        }
      }
    }
  }
}

forceBreaks = {
  % page 1
  s1*5 \break
  s1*5 \break
  s1*5 \break
  s1*4 \break
  s1*4 \pageBreak
  
  % page 2
  s1*5 \break
  s1*5 \break
  s1*4 \break
  s1*5 \break
  s1*5 \pageBreak
  
  % page 3
  s1*5 \break
  s1*5 \break
  s1*6 \break
  \grace { s8 } s1*3 \break
  \grace { s8. } s1*3 \pageBreak
  
  % page 4
  \grace { s16. } s1*2 \break
  \grace { s16. } s1*2 \break
  \grace { s16. } s1*4 \break
  s1*5 \break
  s1*5 \pageBreak
  
  % page 5
  s1*5 \break
  s1*6 \break
  s1*6 \break
  s1*5 \break
  s1*5 \pageBreak
  
  % page 6
  s1*5 \break
  s1*5 \break
  s1*5 \break
  s1*4 \break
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
    \new Dynamics \pedal
    \new Dynamics \tempi
    \new Devnull \forceBreaks
  >>
  \layout {}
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
