% Opuslin edition: standalone piece extracted from ksnortum/scarlatti-sonatas-k381-k390 (CC BY-SA 4.0)
% Source commit: e390fe6a01a68a002b5f8065c5cff87650beab16 (v0.1) — sonata-k383.ly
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

#(define (expect-warning-times n . arg)
   (for-each (lambda _ (apply ly:expect-warning arg))
             (iota n)))
% Usage: #(expect-warning-times 4 "omitting tuplet bracket")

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

insideSlur = \tweak avoid-slur #'inside \etc

%
% Markup
%

trillNatural = \markup \teeny \concat { " " \natural }
trillFlat = \markup \teeny \concat { " " \flat }
shapeParen = \markup \concat { \small "(" \teeny \raise #0.6 \sharp \small ")" }
rall = \markup \large \italic rall.
pocoRit = \markup \large \italic "poco rit."
aTempo = \markup \large \italic "a tempo"
sempreF = \markup { \large \italic sempre \dynamic f }
% --- end inlined globals.ily ---

\header { 
  title  = "Sonata in A minor"
  opus   = "K.383"
  source = "https://s9.imslp.org/files/imglnks/usimg/5/55/IMSLP914559-PMLP535406-E4464_7-9-Scarlatti_-_Keyboard_Sonatas,_L.133-145.pdf"
  tagline = ##f
}

%
% Positions and shapes
%

slurShapeA = \shape #'((0 . 0) (0 . -1) (0 . 0.5) (0 . -1)) \etc
slurShapeB = \shape #'((0 . -2.5) (0 . 3) (0 . 2) (0 . -1)) \etc
slurShapeC = \shape #'((0 . -1.5) (0 . 0) (0 . 0.5) (0 . 0)) \etc
slurShapeD = \shape #'((0 . 0) (0 . 0) (0 . 0) (0.25 . 3.25)) \etc
slurShapeE = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((-0.3 . -2.75) (-0.3 . -2.75) (0 . -2.75) (0 . -2.75))
                      ) \etc
slurShapeF = \shape #'((0 . 0) (0 . -0.5) (0 . -1) (0 . 0)) \etc
slurShapeG = \shape #'((0 . 0) (0 . -0.5) (0 . -1) (0 . -0.5)) \etc
slurShapeH = \shape #'((0 . 0) (0 . 0) (0 . 0) (0 . 0.5)) \etc
slurShapeI = \shape #'((0 . 0) (0 . 0) (0 . 0) (0 . -1)) \etc
slurShapeJ = \shape #'((0 . 0) (0 . 0) (0 . 1) (0 . -1)) \etc
slurShapeK = \shape #'((0 . 0) (0 . -0.5) (0 . -0.5) (0 . 0)) \etc
slurShapeL = \shape #'((0 . -1) (0 . 1) (0 . 1) (0 . -1)) \etc
slurShapeM = \shape #'((0 . -0.25) (1 . 1.5) (0 . 0) (0 . 0)) \etc
slurShapeN = \shape #'((0 . -0.25) (1 . 1.5) (0 . 0) (0 . 0)) \etc

%
% Music
%

global = {
  \time 3/8
  \key a \minor
}

rightHand = \relative {
  \global
  \repeat volta 2 {
    c'''8-.\noBeam \stemUp c,8.(\trill b32 c |
    \stemNeutral a'8-.)\noBeam a,8.(\trill gs32 a |
    f'8-.)\noBeam f,8.(\trill e32 f |
    e16) d'( c b a gs |
    a16 e c a) r8 |
    c''8-.\noBeam \stemUp c,8.(\trill b32 c |
    \stemNeutral a'8-.)\noBeam a,8.(\trill gs32 a |
    f'8-.)\noBeam f,8.(\trill e32 f |
    
    \barNumberCheck 9
    e16) d'( c b a gs |
    a8) r r |
    << 
      { \voiceOne a16-\slurShapeA ( c e a8 gs16 | } 
      \new Voice { \voiceFour a,4 b8 | } 
    >>
    \oneVoice <c a'>8) r r |
    a16( c e a) b,[-\slurShapeB ( b'] |
    c16 c, b b' a a, |
    g'16 g, f f' e e,) |
    \osp #'(0 . -0.5) g'16( g, f f' e e,) |
    
    \barNumberCheck 17
    \osp #'(0 . -0.5) g'16( g, f f' e e,) |
    a'16-. f8-\slurShapeC ( d c16 |
    b8.-\insideSlur -\tag layout \prallprall -\tag midi \prall a16 g8) |
    r16 g'-. d8.( c16 |
    b16-.) g'-. d8.( c16 |
    b16-.) g'-. d8.( c16 |
    b16-.) f'16-. af,8.( g16 |
    af16-.) f'-. \osp #'(-0.5 . 0) af,8.( g16 |
    
    \barNumberCheck 25
    af16-.) f'-. af,8.( g16 |
    f'16-.) \osp #'(-1 . 0) d8( b c16 |
    d16-.) g-. d8.( c16 |
    b16-.) g'-. d8.( c16 |
    b16-.) f'-. \osp #'(-0.5 . 0) af,8.( g16 |
    af16-.) f'-. \osp #'(-0.5 . 0) af,8.( g16 |
    af16-.) f'( ef d c b) |
    r16 ds-. e!4-> |
    
    \barNumberCheck 33
    r16 gs-. a4-> |
    r16 cs-. d4-> |
    r16 fs-. g8.->( g,16) |
    a16-\slurShapeF ( f'! g, e' f, d') |
    r16 ds,-. e4-> |
    r16 gs-. a4-> |
    r16 cs-. d4-> |
    r16 fs-. g8.->( g,16) |
    
    \barNumberCheck 41
    a16-\slurShapeG ( f'! g, e' f, d') |
    c16( g e c) g[( e'] |
    f,16 d' e, c' d, b' |
    c4.->) |
  } 
  \repeat volta 2 {
    g'8-.\noBeam g,8.(\trill f32 g |
    a'8-.)\noBeam a,8.(\trill g32 a |
    b'8-.)\noBeam b,8.-\slurShapeH (\trill a32 b |
    c'16)( g e c g e |
    
    \barNumberCheck 49
    a'8-.)\noBeam a,8.(\trill g32 a |
    b'8-.)\noBeam b,8.(\trill a32 b |
    cs'8-.)\noBeam \stemUp cs,8.(\trill b32 cs |
    \stemNeutral d'16) a f d a f |
    d8-. r r |
    << 
      { \voiceOne d16-\slurShapeI ( f a d8 cs16 | } 
      \new Voice { \voiceFour d,4 e8 | } 
    >>
    \oneVoice d'4.) |
    << 
      { \voiceOne f,16-\slurShapeK ( a d f8 g16 | } 
      \new Voice { \voiceFour f,4 g8 | } 
    >>
    
    \barNumberCheck 57
    \oneVoice a'16)-\slurShapeJ ( a, g g' f f,) |
    a'16-\slurShapeJ ( a, g g' f f,) |
    a'16( a, g g' f f, |
    <gs e'>8)\noBeam a16-\slurShapeL ( b c d |
    e16 b c gs a b |
    c8 d16 c b a |
    gs8.-\insideSlur \prall fs16 e8) |
    r16 e'-.\noBeam \stemDown b8.( a16 |
    
    \barNumberCheck 65
    gs16-.) e'-. b8.( a16 |
    gs16-.) e'-. b8.( a16 |
    gs16-.[) f'-.] \acciaccatura { e8 } <b d>8.->( <a c>16) |
    r16 f'16-.\noBeam \acciaccatura { e8 } <b d>8.->( <a c>16) |
    r16 f'16-.\noBeam \acciaccatura { e8 } <b d>8.->( <a c>16) |
    a'16-. f8( d b16 |
    gs16-.) e'-. b8.( a16 |
    gs16-.) e'-. b8.( a16 |
    
    \barNumberCheck 73
    gs16-.[) f'-.] \acciaccatura { e8 } <b d>8.( <a c>16) |
    r16 f'16-.\noBeam \acciaccatura { e8 } <b d>8.->( <a c>16 |
    b16 d c a8 gs16) |
    r16 b'16-. c4-> |
    r16 cs-. d4-> |
    r16 ds-. e4->-\slurShapeM (~ |
    e16 b c gs a e |
    f16 d c a gs b) |
    
    \barNumberCheck 81
    r16 b'16-. c4-> |
    r16 cs-. d4-> |
    r16 ds-. e4->-\slurShapeN (~ |
    e16 b c gs a e |
    f16 d c a gs b |
    a16 ds e gs, a e |
    \stemNeutral f16 d c a' b, gs') |
    <a, a'>4.-> |
  }
}

leftHandUpper = \relative {
  \repeat volta 2 {
    s4.*8 |
    
    \barNumberCheck 9
    s4. |
    \voiceThree a16( c e a8 gs16) |
    s4. |
    \voiceThree a,16( c e a8 gs16) |
    s4.*4 |
    
    \barNumberCheck 17
    s4.*3 |
    g8.( ef16 f8) |
    g8.( ef16 f8) |
    g8.( ef16 f8) |
    g8-. r r |
    f8-. r r |
    
    \barNumberCheck 25
    f8-. r r |
    s4. |
    g8.( ef16 f8) |
    g8.( ef16 f8) |
    g8-. r r |
    f8-. r r |
    s4.*2 |
    
    \barNumberCheck 33
    s4.*8 |
    
    \barNumberCheck 41
    s4.*4 |
  }
  \repeat volta 2 {
    s4.*4 |
    
    \barNumberCheck 49
    s4.*4 |
    d,16( f a d8 cs16) |
    s4. |
    f,16( a d f8 e16) |
    s4. |
    
    \barNumberCheck 57
    s4.*5 |
    e4( d8) |
    s4. |
    e8.( c16 d8) |
    
    \barNumberCheck 65
    e8.( c16 d8) |
    e8.( c16 d8) |
    e4 r8 |
    e4 r8 |
    e4 r8 |
    s4. |
    e8.( c16 d8) |
    e8.( c16 d8) |
    
    \barNumberCheck 73
    e4 r8 |
    e4 g8\rest |
    s4.*6 |
    
    \barNumberCheck 81
    s4.*8 |
  }
}

leftHandLower = \relative {
  \repeat volta 2 {
    a8-.\noBeam \osp #'(0 . -1) a'8.(\trill gs32 a |
    f,8-.)\noBeam \osp #'(0 . -1) f'8.(\trill e32 f |
    d,8-.)\noBeam d'8.(\trill cs32 d) |
    e,,4.->( |
    a,4 a'8-.) |
    a'8-.\noBeam a'8.(\trill gs32 a |
    f,8-.)\noBeam \osp #'(0 . -1) f'8.(\trill e32 f |
    d,8-.)\noBeam d'8.(\trill cs32 d) |
    
    \barNumberCheck 9
    e,,4.-> |
    \voiceTwo a'4 b8 |
    \oneVoice <c e>4( <b d>8) |
    \voiceTwo a4 b8 |
    \oneVoice <c e>4 <b d>8( |
    <a a'>8 g'! f |
    e8. d16 c8) |
    e8.( d16 c8) |
    
    \barNumberCheck 17
    e8.( d16 c8) |
    f,8-\slurShapeD ( f' f, |
    g8 g,4) |
    \voiceTwo g'4( af8) |
    g4( af8) |
    g4( af8) |
    g8.-\slurShapeE ( b16 c8 |
    b8.) b16( c8 |
    
    \barNumberCheck 25
    b8.) b16( c8 |
    f,8 g af |
    g4 af8) |
    g4( af8) |
    g8.( b16 c8 |
    b8.) b16( c8 |
    \oneVoice f8 g g,) |
    \makeOctaves #1 {
      \clef treble c8.-> b16-. a-. g-. |
      
      \barNumberCheck 33
      \clef bass f8.-> e16-. d-. c-. |
      b8.-> a16-. g-. f-. |
      e8.-> d16-. c8-> |
    }
    f'8( g g,) |
    \makeOctaves #1 {
      \clef treble c'8.-> b16-. a-. g-. |
      \clef bass f8.-> e16-. d-. c-. |
      b8.-> a16-. g-. f-. |
      e8.-> d16-. c8-> |
    }
    
    \barNumberCheck 41
    f'8( g g, |
    c4) e8-. |
    f,8-. g-. g,-. |
    c4.-> |
  }
  \repeat volta 2 {
    c'8-.\noBeam e'8.(\trill d32 e |
    f,8-.)\noBeam \osp #'(0 . -1) f'8.(\trill e32 f |
    g,8-.)\noBeam \osp #'(0 . -1) g'8.(\trill f32 g |
    c,,4.->) |
    
    \barNumberCheck 49
    f8-.\noBeam \osp #'(0 . -1) f'8.(\trill e32 f |
    g,8-.)\noBeam \osp #'(0 . -1) g'8.(\trill f32 g |
    a,8-.)\noBeam a'8.( g32 a |
    d,,4.->) |
    \voiceTwo d4 e8 |
    \oneVoice <f a>4( <e g>8) |
    \voiceTwo f4 g8 |
    \oneVoice <f a>4( <e g>8) |
    
    \barNumberCheck 57
    <f f'>8.( e'16 d8) |
    f8.( e16 d8) |
    f8.( e16 d8) |
    e16_( b c gs  a f |
    <e e'>8.) d'16_( c b |
    \voiceTwo a16 g! f4) |
    \oneVoice e8( e,4) |
    \voiceTwo e'4( f8) |
    
    \barNumberCheck 65
    e4( f8) |
    e4( f8) |
    e8.( gs16 a8 |
    gs8.) gs16( a8 |
    gs8.) gs16( a8) |
    \oneVoice d,8( d' d,) |
    \voiceTwo e4( f8) |
    e4( f8) |
    
    \barNumberCheck 73
    e8.( gs16 a8 |
    gs8.) gs16^( a8 |
    \oneVoice d16 d, e8 e') |
    \makeOctaves #1 {
      a,8.-> g!16-. f-. e-. |
      d8.-> c16-. b-. a-. |
      gs8.-> fs16-. e-. d-. |
      c8.-> b16-. a8-> |
    }
    d'8( e e,) |
    
    \barNumberCheck 81
    \makeOctaves #1 {
      a'8.-> g!16-. f-. e-. |
      d8.-> c16-. b-. a-. |
      gs8.-> fs16-. e-. d-. |
      c8.-> b16-. a8-> |
    }
    d'8( e e, |
    a8. b16 c8-.) |
    d8-. e-. e,-. |
    <a, a'>4.-> |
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

dynamics = {
  \override DynamicTextSpanner.style = #'none
  \repeat volta 2 {
    \override DynamicLineSpanner.Y-offset = #-5
    s4.\f |
    s4.*4 |
    s4.\p |
    s4.*2 |
    
    \barNumberCheck 9
    s4. |
    s4.-\tweak Y-offset #1 \cresc |
    s4.*3 |
    s4.-\tweak Y-offset #0.5 \f |
    s4. |
    s4.\dim |
    
    \barNumberCheck 17
    s4.\p |
    s4.\f |
    s4. |
    s4.-\tweak Y-offset #1.5 \p |
    s4.*2 |
    s16 s\cresc s4 |
    s4. |
    
    \barNumberCheck 25
    s4. |
    s4.\f |
    s4.-\tweak Y-offset #2 \p |
    s4. |
    s16 s\cresc s4 |
    s4.*2 |
    s8.\f s\p |
    
    \barNumberCheck 33
    s4.\cresc |
    s4. |
    s4.\f |
    s4. |
    s8. s-\tweak Y-offset #0 \p |
    s4.-\tweak Y-offset #1 \cresc |
    s4. |
    s4.-\tweak Y-offset #5 \f |
    
    \barNumberCheck 41
    s4.*4 |
  }
  \repeat volta 2 {
    s4.\f |
    s4.*3 |
    
    \barNumberCheck 49
    s4.*3 |
    s4\> s16 s\! |
    s4.-\tweak Y-offset #0 \p |
    s4. |
    s4.-\tweak Y-offset #2 \cresc |
    s4. |
    
    \barNumberCheck 57
    s4.\f |
    s4.\dim |
    s4. |
    s8\p s8.\< s16\! |
    s4.\mf |
    s4.*2 |
    s4.-\tweak Y-offset #0 \p |
    
    \barNumberCheck 65
    s4. |
    s4.\cresc |
    s4.*2 |
    s4.-\tweak Y-offset #-1 \f |
    s16-\tweak Y-offset #-1 -\tag layout \sf -\tag midi \fff
      s-\tag midi \f s4 |
    s4.\p |
    s4. |
    
    \barNumberCheck 73
    s4.-\tweak Y-offset #-0.75 \cresc |
    s4.*2 |
    s8.-\tweak Y-offset #1 \f s-\tweak Y-offset #1 \p |
    s4.\cresc |
    s4. |
    s4.\f |
    s4. |
    
    \barNumberCheck 81
    s8. s-\tweak Y-offset #1 \p |
    s4.-\tweak Y-offset #0.5 -\tweak extra-offset #'(0 . 0.5) \cresc |
    s4. |
    s4.\f |
    s4.*4 |
  }
}

pedal = {
  \repeat volta 2 {
    s4.\sd |
    s8\su s4\sd |
    s8\su s4\sd |
    s16 s-\tweak Y-offset #-2 \su s4 |
    s4. |
    s4.\sd |
    s8\su s4\sd |
    s8\su s4\sd |
    
    \barNumberCheck 9
    s16 s\su s4 |
    s4.*7 |
    
    \barNumberCheck 17
    s4.*24 |
    
    \barNumberCheck 41
    s4.*4 |
  }
  \repeat volta 2 {
    s4.\sd |
    s8\su s4\sd |
    s8\su s4\sd |
    s4.\su |
    
    \barNumberCheck 49
    s4.\sd |
    s8\su s4\sd |
    s8\su s4\sd |
    s4.\su |
    s4.*4 |
    
    \barNumberCheck 57
    s4.*32 |
  }
}

tempi = {
  \repeat volta 2 {
    \tempo "Allegro" 4. = 72
    s4.*40 |
    
    \barNumberCheck 41
    s4.*2 |
    \set Score.tempoHideNote = ##t
    \tempo 4. = 66 s8 \tempo 4. = 60 s \tempo 4. = 56 s |
    \tempo 4. = 52 s4. |
  }
  \repeat volta 2 {
    \tempo 4. = 72
    s4.*4 |
    
    \barNumberCheck 49
    s4.*32 |
    
    \barNumberCheck 81
    s4.*6 |
    \tag layout { s4.*2 | }
    \tag midi {
      \alternative {
        {
          \tempo 4. = 66 s8 \tempo 4. = 60 s \tempo 4. = 56 s |
          \tempo 4. = 52 s4. |
        }
        {
          \tempo 4. = 63 s8 \tempo 4. = 56 s \tempo 4. = 50 s |
          \tempo 4. = 40 s4. |
        }
      }
    }
  }
}

forceBreaks = {
  % page 1
  s4.*6 \break
  s4.*6 \break
  s4.*5 \break
  s4.*6 \break
  s4.*5 \pageBreak
  
  % page 2
  s4.*5 \break
  s4.*5 \break
  s4.*6 \break
  s4.*7 \break
  s4.*6 \pageBreak
  
  % page 3
  s4.*6 \break
  s4.*6 \break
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
