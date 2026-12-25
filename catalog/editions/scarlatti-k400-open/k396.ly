% Opuslin edition: standalone piece extracted from ksnortum/scarlatti-sonatas-k391-k400 (CC BY-SA 4.0)
% Source commit: 84723c3ea1dbbdbf1e81ebc1a550abc68175f7ae (v0.1) — sonata-k396.ly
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
  title  = "Sonata in D minor"
  opus   = "K.396"
  source = "https://s9.imslp.org/files/imglnks/usimg/a/a0/IMSLP914420-PMLP538281-E4462_39-43-Scarlatti_-_Keyboard_Sonatas,_L.101-117.pdf"
  tagline = ##f
}

%
% Positions and shapes
%

slurShapeA = \shape #'(
                        ((0 . 1) (0 . -1) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . -0.5) (0 . 0.5))
                      ) \etc
slurShapeB = \shape #'(
                        ((0.3 . 0) (0.3 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0) (-0.2 . 0) (-0.2 . 0))
                      ) \etc
slurShapeC = \shape #'((0 . 0) (0 . 0.5) (0 . 0.5) (0 . -0.5)) \etc
slurShapeD = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . 2) (0 . 2.5))
                      ) \etc
slurShapeE = \shape #'((0 . 0) (0 . 0) (-0.3 . 0) (-0.3 . 0)) \etc
slurShapeF = \shape #'((0.4 . 0) (0.4 . 0) (0 . 0) (0 . 0)) \etc
slurShapeG = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 2.5) (0 . 2.5) (0 . 2.5) (0 . 2.5))
                      ) \etc
slurShapeH = \shape #'((0 . 0) (0 . 0) (-0.3 . 0) (-0.3 . 0)) \etc
slurShapeI = \shape #'((0 . 0) (0 . 0) (0 . 0.5) (0 . 0)) \etc
slurShapeJ = \shape #'((0 . 1) (0 . 1.5) (-0.2 . 0.5) (-0.2 . 0)) \etc
slurShapeK = \shape #'((0 . 0) (0 . 0.5) (0 . 0) (0 . 0)) \etc
slurShapeL = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0.4))
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeM = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0.4))
                        ((0 . 0.2) (0 . 0) (-0.3 . 0) (-0.3 . 0))
                      ) \etc
slurShapeN = \shape #'((0 . 0.5) (0 . 0.5) (-0.3 . 0) (-0.3 . 0)) \etc
slurShapeO = \shape #'(
                        ((0 . 0) (0 . 0.5) (0 . 0.5) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeP = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0.2) (0 . 0.2))
                        ((0 . 0) (0 . 0.5) (0 . 0) (0 . 0.5))
                      ) \etc
slurShapeQ = \shape #'((0 . 0) (0 . -0.5) (0 . 0) (0.5 . -2.5)) \etc

%
% Music
%

rightHandUpper = \relative { 
  \repeat volta 2 {
    \time 4/4
    a''4.-\tag layout \prallprall -\tag midi \prall a8 a4.
      -\tag layout \prallprall -\tag midi \prall a8 |
    a8.([ f16 g8. e16)] \appoggiatura { e8^>( } f2)~ |
    f8.[ e16\( g8. bf16]  d,4 \grace { cs32( } \afterGrace 15/16 cs4)\trill
      { b32 cs } |
    \bar "||"
    \time 6/8
    d4.\) f8( d a |
    bf8 g a' g4.~ |
    g4.) f8( d a |
    bf8 g a' g4.~ |
    g4.) a8( fs d |
    
    \barNumberCheck 9
    ef8 c d' c4.~ |
    c4.) bf8( g d |
    ef8 c d' c4.~ |
    c4.) bf8( g d |
    ef8 c d' c4.~ |
    c4.) bf8( f d |
    ef8 c d' c4.~ 
    c8) cs( d~  d a bf~ |
    
    \barNumberCheck 17
    bf8 b c!~  c f, g~ |
    g8 gs a~  a bf c |
    d,8 bf' a~  a g f |
    e4.) c'(~ |
    c8 bf af  g f ef |
    df4.) df'(~ |
    df8 c bf  af g f) |
    f8( e! g)  g( f af) |
    
    \barNumberCheck 25
    af8( g c  bf af g |
    af8 g f) f4.(~ |
    f8 ef df  c bf af |
    gf4.) gf'-\slurShapeL (~ |
    gf8 f ef  df c bf) |
    \stemDown bf8( a! c)  c( bf df) |
    df8( c f  ef d c |
    df8 c bf bf'4.)-\slurShapeB (~ |
    
    \barNumberCheck 33
    bf8 g e!  c g' bf |
    a8 g f c'4.)-\slurShapeC (~ |
    c8 a f  c f c' |
    d8 d, bf'  c c, a' |
    bf8 bf, g'  a a, f' |
    e4.) <e g>~ |
    q4. <f a>~ |
    q4. <g bf>~ |
    
    \barNumberCheck 41
    q4. <a c>~ |
    c8 g( bf \voiceOne a bf c |
    \oneVoice <f, a>4. <e g>-\tag layout \prallprall -\tag midi \prall |
    f4.) <e g>~ |
    q4. <f a>~ |
    q4. <g bf>~ |
    q4. <a c>~ |
    c8 g-\slurShapeE ( bf \voiceOne a bf c |
    
    \barNumberCheck 49
    \oneVoice <f, a>4. <e g>-\tag layout \prallprall -\tag midi \prall |
    f8)( c' a  f) f f |
    f8( d e  f) f f |
    f8( c' a  f) f f |
    f8( d e  f) f f |
    f8( bf a  d c f,) |
    <f a>4.( <e g>)-\tag layout \prallprall -\tag midi \prall |
    f8( c a  f) f f |
    
    \barNumberCheck 57
    f8( d e  f) f f |
    f8( c' a  f) f f |
    f8( d e  f) f f |
    f8( bf a  d c f,) |
    <f a>4._( <e g>-\tag layout \prallprall -\tag midi \prall |
    f8) f'( c  a f c' |
    bf8 g a' g4.) |
    r8 f( c  a f c' |
    
    \barNumberCheck 65
    bf8 g a' g4.) |
    r8 f( c  a f c' |
    bf8 g a' g4.) |
    r8 f( c  d bf g |
    f4.) \grace { g8( } \afterGrace 15/16 g4.)-\slurShapeF (\trill { f8 g } |
    \alternative {
      { f2.) | }
      {  
        \repeat volta 2 {
          \once \override Score.VoltaBracket.musical-length = \musicLength 2.
          f4.\repeatTie f'4.(~ |
          f8 e d  c bf a |
          
          \barNumberCheck 73
          g4.) g'4.(~ |
          g8 f e  d c bf |
          a4.) f'-\slurShapeG (~ |
          f8 e d  c b a |
          g4.) c-\slurShapeH ( |
          d4.~ d8 e f |
          e8 d c f4.)(~ |
          f8 e d  c bf! a |
          
          \barNumberCheck 81
          g4.) g'(~ |
          g8 f ef  d c bf |
          a4.) \grace { bf8(} \afterGrace 15/16 bf4.)-\slurShapeJ (\trill
            { a8 bf } |
          c4.~ c8 d ef |
          d8 c bf \osp #'(0 . 1.5) f'4.)(~ |
          f8 e! d  cs bf a |
          g4.) g'-\slurShapeM (~ |
          g8 cs, d  e f g |
          
          \barNumberCheck 89
          f8 e d f4.)-\slurShapeN (~ |
          f8 e d  c b a |
          gs8 b d d'4.)-\slurShapeO (~ |
          d8 b e,  d' c b |
          c8 c, a'  b b, gs' |
          a8 a, f'  g! g, e' |
          f8 f, d'  e e, c' |
          \voiceOne s8 f4~  f8) e( d |
          
          \barNumberCheck 97
          \oneVoice \stemUp c8 b a)  c8( a e |
          f8 d e' \stemNeutral d4.~ |
          d4.) c8( a e |
          f8 d e' d4.~ |
          d4.) e8( cs a |
          bf8 g a' g4.~ |
          g4.) f8( d a |
          bf8 g a' g4.~ |
          
          \barNumberCheck 105
          g4.) a8-\slurShapeP ( fs d |
          ef8 c d' c4.~ |
          c8) a( bf~  bf g a~ |
          a8 f g~  g e f~ |
          f8 e g~  g bf d, |
          cs4.)\prall <cs e>~ |
          q4. <d f>~ |
          q4. <e g>~ |
          
          \barNumberCheck 113
          q4. <f a>~ |
          a8 a,( g' \voiceOne f4.~ |
          f8 g e~  e d cs |
          \oneVoice d4.) <cs e>~ |
          q4. <d f>~ |
          q4. <e g>~ |
          q4. <f a>~ |
          a8 a,( g' \voiceOne f4.~ |
          
          \barNumberCheck 121
          f8 g e~  e d cs |
          \oneVoice d8)( a' f  d) d d |
          d8( bf cs  d) d d |
          d8( a' f  d) d d |
          d8( bf cs  d) d d |
          \osp #'(-1.5 . 0) d8( g f  bf g e |
          d8 a' d,~  d e cs |
          d8)( a f  d) d d |
          
          \barNumberCheck 129
          d8( bf cs  d) d d |
          d8( a' f  d) d d |
          d8( bf cs  d) d d |
          d8_( g f  bf g e |
          d8 a' d,~  d e cs |
          \stemDown d8) f'( d  a f f' |
          bf,8 g g' <cs, e>4.) |
          r8 f( d  a f f' |
          
          \barNumberCheck 137
          bf,8 g g' <cs, e>4.) |
          r8 f( d  a f f' |
          bf,8 g g' <cs, e>4. |
          <d f>8) \osp $'(-1 . 0) d( a \stemNeutral bf d e, |
          f8 a d,  a d cs |
          d8 f a,  bf g' e |
          a,8 f' d  g, e' cs) |
          d2.-\tag layout \prallprall -\tag midi \prall |
        }
      }
    }
  }
}

rightHandLower = \relative {
  \repeat volta 2 {
    \time 4/4
    s1*3 |
    \time 6/8
    s2.*5 |
    
    \barNumberCheck 9
    s2.*32
    
    \barNumberCheck 41
    s2. |
    s4. \voiceFour f'' |
    s2.*5 |
    s4. f |
    
    \barNumberCheck 49
    s2.*16 |
    
    \barNumberCheck 65
    s2.*5 |
    \alternative {
      { s2. | }
      {
        \repeat volta 2 {
          s2.*2 |
          
          \barNumberCheck 73
          s2.*16 |
          
          \barNumberCheck 89
          s2.*7 |
          d8 f( a, gs4.) |
          
          \barNumberCheck 97
          s2.*16 |
          
          \barNumberCheck 113
          s2. |
          s4. d'8( a d |
          bf4. a |
          \hideNoteHead d4.) s |
          s2.*3 |
          s4. d8( a d |
          
          \barNumberCheck 121
          bf4. a |
          \hideNoteHead d8) s4 s4. |
          s2.*6 |
          
          \barNumberCheck 129
          s2.*16 |
        }
      }
    }
  }
}

rightHand = {
  \key d \minor
  <<
    \new Voice \rightHandUpper
    \new Voice \rightHandLower
  >>
}

leftHand = \relative {
  \key d \minor
  \clef bass
  \repeat volta 2 {
    \time 4/4
    R1 |
    d'4. d8 d4. d8( |
    g,4) g' a( a, |
    \time 6/8
    \override Parentheses.font-size = #-3
    \parenthesize d,4.) r |
    r4. g'8( e cs |
    d4.) r |
    r4. g8( e cs |
    d4.) r |
    
    \barNumberCheck 9
    r4. \clef treble c'8( a fs |
    g4.) r |
    r4. c8( a fs |
    g4.) r |
    r4. c8_( a f! |
    bf4.) r |
    r4. c8-\slurShapeA ( a f |
    bf4. g |
    
    \barNumberCheck 17
    e!4. c |
    f4. d |
    bf4. \bracketAccidental b? |
    c4.) r |
    c'4. c |
    c4.( bf) |
    bf4. bf |
    \osp #'(1.5 . 0) bf4._( af |
    
    \barNumberCheck 25
    g4. c, |
    \clef bass f,4.) r |
    f'4. f |
    f4.( ef) |
    ef4. ef |
    ef4.( df |
    c4. f, |
    bf2.) |
    
    \barNumberCheck 33
    c2.-\slurShapeD ( |
    f,2. |
    a2. |
    bf4. a |
    g4. f |
    c4.) g''8( e c) |
    c,4. a''8( f c) |
    c,4. g''8( e c) |
    
    \barNumberCheck 41
    c,4. a''8( f c) |
    \osp #'(0 . -2.5) c,4._( f |
    c'4. c, |
    f4.) g'8( e c) |
    c,,4. a'''8( f c) |
    c,,4. g'''8( e c) |
    c,,4. a'''8( f c) |
    c,,4.( f |
    
    \barNumberCheck 49
    c'4. c, |
    f4.) r |
    \clef treble <f'' bf>4. <f g bf> |
    <f a>4. r |
    <f bf>4. <f g bf> |
    <f a>4. \clef bass bf,4.( |
    c4. c, |
    f4.) r |
    
    \barNumberCheck 57
    <f bf>4. <f g bf> |
    <f a>4. r |
    <f bf>4. <f g bf> |
    <f a>4. <d bf'>( |
    <c c'>4.) <c, c'>( |
    f4.) r |
    r4. r8 c'( c, |
    f4.) r |
    
    \barNumberCheck 65
    r4. r8 c'( c, |
    f4.) r |
    r4. r8 c'( c, |
    f4.) bf( |
    c4. c, |
    \alternative {
      { f2.) | }
      {
        \repeat volta 2 {
          f2.\repeatTie |
          f''4. f |
          
          \barNumberCheck 73
          f4. f( |
          e4. c |
          f,4.) f' |
          f4. f |
          f4. \osp #'(0 . -1) e( |
          f4. g |
          c,4.) f |
          f4. f |
          
          \barNumberCheck 81
          f4.-\slurShapeI ( ef) |
          ef4. ef |
          ef4. d-\slurShapeK ( |
          ef4. f |
          bf,4.) f' |
          f4. f |
          f4.( e) |
          e4. e( |
          
          \barNumberCheck 89
          d4.) f |
          f4. f |
          f4. \clef treble <f a b> |
          q4. <e b'>( |
          a4. g |
          f4. e |
          d4. c |
          <b d>4.) \clef bass <e, b'>( |
          
          \barNumberCheck 97
          <a, a'>4.) r |
          r4. d'8( b gs |
          a4.) r |
          r4. d8( b gs |
          a4.) r |
          r4. g'8( e cs |
          d4.) r |
          r4. g8( e cs |
          
          \barNumberCheck 105
          d4.) r |
          r4. \clef treble c'8-\slurShapeQ _( a fs |
          g4. f! |
          e4. d |
          \clef bass bf4. g |
          a4.) e'8( cs a) |
          a,4. f''8( d a) |
          a,4. e''8( cs a) |
          
          \barNumberCheck 113
          a,4. f''8( d a) |
          a,4. \osp #'(0.5 . 0.5) <d a'>_( |
          <g, g'>4. <a a'> |
          d4.) e'8( cs a) |
          a,,4. f'''8( d a) |
          a,,4. e'''8( cs a) |
          a,,4. f'''8( d a) |
          a,,4.( d |
          
          \barNumberCheck 121
          g4. a |
          d,4.) r |
          \clef treble <d'' g>4. <d e g> |
          <d f>4. r |
          <d g>4. <d e g> |
          <d f>4. \clef bass <bf d g>_(~ |
          <a d f>4.) <a e'>4.( |
          <d, d'>4.) r |
          
          \barNumberCheck 129
          <d g>4. <d e g> |
          <d f>4. r |
          <d g>4. <d e g> |
          <d f>4. <bf g'>( |
          <a a'>4.) <a, a'>( |
          d4.) r |
          r4. r8 a'( a, |
          d4.) r |
          
          \barNumberCheck 137
          r4. r8 a'( a, |
          d4.) r |
          r4. r8 a'( a, |
          d4.) \osp #'(1.5 . 0) g( |
          a4. a, |
          d4. g |
          a4. a,) |
          d2. |
        }
      }
    }
  }
}

dynamics = {
  \override TextScript.Y-offset = #-0.5
  \override DynamicTextSpanner.style = #'none
  \repeat volta 2 {
    s1-\tweak Y-offset #0 \p |
    s1 |
    s4 s2.-\tweak Y-offset #1 ^\rall |
    \time 6/8
    s4. s\f |
    s2. |
    s4. s\p |
    s2. |
    s4. s\f |
    
    \barNumberCheck 9
    s2. |
    s4. s\p |
    s2. |
    s4. s\f |
    s2. |
    s4. s\p |
    s2. |
    s2.\cresc |
    
    \barNumberCheck 17
    s2.*3 |
    s2.\f |
    s2.*4 |
    
    \barNumberCheck 25
    s2.*2 |
    s2.\p |
    s2.*2 |
    s2.\cresc |
    s2. |
    s2.-\tweak Y-offset #-1 \f |
    
    \barNumberCheck 33
    s2.*8 |
    
    \barNumberCheck 41
    s2.*3 |
    s4. s\p |
    s2.*4 |
    
    \barNumberCheck 49
    s2. |
    s2.\cresc |
    s2.*4 |
    s2.-\tweak Y-offset #0.5 \f |
    s2 s4\p |
    
    \barNumberCheck 57
    s2.-\tweak Y-offset #-1 \cresc |
    s2.*3 |
    s2.\f |
    s2.*2 |
    s8 s4\p s4. |
    
    \barNumberCheck 65
    s2. |
    s8 s4\f s4. |
    s2.*3 |
    \alternative {
      { s2. | }
      {
        \repeat volta 2 {
          s4. s\mf |
          s2. |
          
          \barNumberCheck 73
          s2.*16 |
          
          \barNumberCheck 89
          s2.*2 |
          s4\< s8 s4.\f |
          s2.*5 |
          
          \barNumberCheck 97
          s2.*2 |
          s4. s\p |
          s2. |
          s4. s\f |
          s2. |
          s4. s\p |
          s2. |
          
          \barNumberCheck 105
          s4. s\f |
          s2. |
          s8 s4\p\cresc s4. |
          s2.*2 |
          s2.\f |
          s2.*2 |
          
          \barNumberCheck 113
          s2.*3 |
          s4. s\p |
          s2.*3 |
          s2.\cresc |
          
          \barNumberCheck 121
          s2. |
          s4.\f\> s8 s4\p |
          s2.\cresc |
          s2.*2 |
          s4.\f s8-\tweak Y-offset #1 \sf s4-\tag midi \f |
          s2. |
          s4.\> s8 s4\p |
          
          \barNumberCheck 129
          s2.\cresc |
          s2.*2 |
          s4.\f s8\sf s4-\tag midi \f |
          s2.*3 |
          s8 s4\p s4. |
          
          \barNumberCheck 137
          s2. |
          s8 s4\f s4. |
          s2.*6 |
        }
      }
    }
  }
}

pedal = {
  \repeat volta 2 {
    s1*2 |
    s2. s4\sd |
    \time 6/8
    s2.-\tweak Y-offset #-0.5 \su |
    s2.*4 |
    
    \barNumberCheck 9
    s2.*24 |
    
    \barNumberCheck 33
    s2.*5 |
    s4. s\sd |
    s4. s-\tag layout \sd -\tag midi \sud |
    s4. s-\tag layout \sd -\tag midi \sud |
    
    \barNumberCheck 41
    s4. s-\tag layout \sd -\tag midi \sud |
    s2.\su |
    s2. |
    s4. s\sd |
    s4. s-\tag layout \sd -\tag midi \sud |
    s4. s-\tag layout \sd -\tag midi \sud |
    s4. s-\tag layout \sd -\tag midi \sud |
    s2.-\tweak Y-offset #-1.5 \su |
    
    \barNumberCheck 49
    s2.*16 |
    
    \barNumberCheck 65
    s2.*5 |
    \alternative {
      { s2. | }
      { 
        \repeat volta 2 {
          s2.*2 |
          
          \barNumberCheck 73
          s2.*32 |
          
          \barNumberCheck 105
          s2.*5 |
          s4. s\sd |
          s4. s-\tag layout \sd -\tag midi \sud |
          s4. s-\tag layout \sd -\tag midi \sud |
          
          \barNumberCheck 113
          s4. s-\tag layout \sd -\tag midi \sud |
          s2.\su |
          s2. |
          s4. s\sd |
          s4. s-\tag layout \sd -\tag midi \sud |
          s4. s-\tag layout \sd -\tag midi \sud |
          s4. s-\tag layout \sd -\tag midi \sud |
          s2.-\tweak Y-offset #-2 \su |
          
          \barNumberCheck 121
          s2.*24
        }
      }
    }
  }
}

tempi = {
  \repeat volta 2 {
    \tempo "Andante" 4 = 84
    s1*2 |
    \set Score.tempoHideNote = ##t
    s4 \tempo 4 = 76 s \tempo 4 = 69 s \tempo 4 = 63 s |
    \tempo "Allegro" 4. = 144
    \time 6/8
    s2.*5 |
    
    \barNumberCheck 9
    s2.*56 |
    
    \barNumberCheck 65
    s2.*4 |
    \tempo 4. = 126 s4. \tempo 4. = 112 s |
    \alternative {
      { \tempo 4. = 100 s2. | }
      {
        \repeat volta 2 {
          \tempo 4. = 144
          s2.*2 |
          
          \barNumberCheck 73
          s2.*64 |
          
          \barNumberCheck 137
          s2.*6 |
          \tag layout { s2.*2 | }
          \tag midi {
            \alternative {
              {
                \tempo 4. = 126 s4. \tempo 4. = 112 s |
                \tempo 4. = 100 s2. |
              }
              {
                \tempo 4. = 120 s4. \tempo 4. = 104 s |
                \tempo 4. = 60 s2. |
              }
            }
          }
        }
      }
    }
  }
}

forceBreaks = {
  % page 1
  s1*3 s2.*2 \break
  s2.*6 \break
  s2.*6 \break
  s2.*6 \break
  s2.*5 \pageBreak
  
  % page 2
  s2.*5 \break
  s2.*6 \break
  s2.*7 \break
  s2.*6 \break
  s2.*6 \pageBreak
  
  % page 3
  s2.*6 \break
  s2.*6 \break
  s2.*6 \break
  s2.*6 \break
  s2.*5 \pageBreak
  
  % page 4
  s2.*6 \break
  s2.*6 \break
  s2.*6 \break
  s2.*6 \break
  s2.*6 \pageBreak
  
  % page 5
  s2.*6 \break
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
