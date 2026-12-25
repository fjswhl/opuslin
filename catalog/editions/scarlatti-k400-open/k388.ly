% Opuslin edition: standalone piece extracted from ksnortum/scarlatti-sonatas-k381-k390 (CC BY-SA 4.0)
% Source commit: e390fe6a01a68a002b5f8065c5cff87650beab16 (v0.1) — sonata-k388.ly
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
  title  = "Sonata in D major"
  opus   = "K.388"
  source = "https://ks15.imslp.org/files/imglnks/usimg/f/fa/IMSLP915019-PMLP536514-E4548_25-29-Scarlatti_-_Keyboard_Sonatas,_L.409-420.pdf"
  tagline = ##f
}

%
% Positions and shapes
%

slurShapeA = \shape #'((0 . 0) (0 . 0) (0 . 1) (0 . 1)) \etc
slurShapeB = \shape #'(
                        ((0 . 0.5) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeC = \shape #'((0 . 0) (0 . 0) (0 . 2) (-0.5 . -1.75)) \etc
slurShapeD = \shape #'((0 . -0.75) (0 . 0.25) (0 . 0.25) (0 . 0)) \etc
slurShapeE = \shape #'((0 . 0) (0 . 0.5) (0 . 0.5) (0 . 2.5)) \etc
slurShapeF = \shape #'((0 . -0.5) (0 . 0.25) (0 . 0.25) (0 . 0)) \etc
slurShapeG = \shape #'((0 . 0) (0 . 0.5) (0 . 2.5) (0 . 2.5)) \etc
slurShapeH = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.3 . 2.5) (0.3 . 2.5) (0 . 2.5) (0 . 2.5))
                      ) \etc
slurShapeI = \shape #'(
                        ((0 . -1.75) (0 . 1.5) (0 . 1) (0 . 0))
                        ((0.3 . 2.5) (0.3 . 2.5) (0 . 2.5) (0 . 2.5))
                      ) \etc
slurShapeJ = \shape #'((0 . 0) (1 . 2) (0 . 2.5) (0 . 0)) \etc
slurShapeK = \shape #'((0 . 0) (1 . 2.5) (0 . 3.5) (0 . 0)) \etc
slurShapeL = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.3 . 0) (0.3 . 0) (0 . 0) (0 . -0.75))
                      ) \etc
slurShapeM = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . -0.5) (0 . 1.5) (0 . 2.5))
                      ) \etc
slurShapeN = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.3 . 0) (0.3 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeO = \shape #'(
                        ((0 . 0) (0 . 0) (2.5 . 0) (2.5 . 0))
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeP = \shape #'(
                        ((0 . 0) (0 . 0) (2.5 . 0) (2.5 . 0))
                        ((0.3 . 0) (0.3 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeQ = \shape #'((0 . 0) (1 . 2) (0 . 2.5) (0 . 0)) \etc
slurShapeR = \shape #'((0 . 0) (0 . -0.5) (0 . -0.5) (0 . 0)) \etc
slurShapeS = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.3 . 2.7) (0.3 . 2.7) (0.3 . 2.7) (0.3 . 2.7))
                      ) \etc

%
% Music
%

global = {
  \time 2/2
  \key d \major
}

rightHandUpper = \relative { 
  \repeat volta 2 {
    R1*3 |
    r4 fs'8( d a'4-.) a-. |
    a4->( d)  d8( cs d e |
    fs8 g a g  fs e d cs |
    \voiceOne d2) s |
    d2 s |
    
    \barNumberCheck 9
    d2 s |
    d2 s |
    a'2 s |
    a2 s |
    a2 s |
    a2~ \oneVoice <a, a'>8  b'8-\slurShapeC ( a g |
    fs8 g fs e  d cs b a |
    \voiceOne g8 g' fs e  fs d e cs |
    
    \barNumberCheck 17
    d1)\fermata |
    \bar "||"
    \oneVoice r4 f,8( d  a'4-.) a-. |
    a4-. g'8( e  f d e cs |
    d4-.) f,8( d  a'4-.) a-. |
    a4-. g'8( e  f d e cs |
    d4-.) f,8( d  bf'4-.) bf-. |
    bf8-\slurShapeE ( f' e d  c bf a gs |
    a4-.) f8( d  bf'4-.) bf-. |
    
    \barNumberCheck 25
    bf8-\slurShapeE ( f' e d  c bf a gs |
    a4-.) f8( d  d'4-.) d-. |
    d8( d') d( c)  c( b a gs |
    a4-.) f,8( d  d'4-.) d-. |
    d8( d') d( c)  c( b a gs |
    a8 g! f e  d c b a) |
    \stemDown a8( gs c b)  b( a d c) |
    c8( b c b)  b( a d c) |
    
    \barNumberCheck 33
    c8( b c b) \stemNeutral b8( a b a) |
    a8( g) g( f)  f( e) e( ds |
    e4) b'8( a)  a( gs cs! b |
    a4) r r2 |
    r4 b8( a)  a( gs cs b |
    a4) r r2 |
    r4 b8( a)  a( gs cs b) |
    b8-\slurShapeI ( a d cs  b a gs fs |
    
    \barNumberCheck 41
    e8 d cs b  a b cs d |
    cs8 e d b cs a b gs |
    a4) b'8( a)  a( gs cs b |
    a4) r r2 |
    r4 b8( a)  a( gs cs b |
    a4) r r2 |
    r4 b8( a)  a( gs cs b) |
    b8-\slurShapeI ( a d cs  b a gs fs |
    
    \barNumberCheck 49
    e8 d cs b  a b cs d |
    cs8 e d b cs a b gs |
    a4) r r2 |
    r8 \osp #'(0 . -1.5) e'''( cs a \afterGrace 15/16 b2-\insideSlur \trill
      { a16 b } |
    a2) r |
    r8 e'( cs a \afterGrace 15/16 b2-\insideSlur \trill { a16 b } |
    a8-.) e'-\slurShapeJ ( a, e \voiceFour fs d' fs, d |
    \oneVoice e8-.) cs'( b a \afterGrace 15/16 b2-\insideSlur \trill { a16 b } |
    
    \barNumberCheck 57
    a8-.) e-\slurShapeK ( a, e \voiceFour fs d' fs, d |
    \oneVoice e8-.) cs'( b a \afterGrace 15/16 b2\trill { a16 b } |
    a1) |
  }
  \repeat volta 2 {
    R1 |
    r4 g8( e \stemDown b'4-.) b-. |
    b4-. d8( b  fs'4-.) fs-. |
    fs4 a8( fs  cs'4-.) cs-. |
    cs8-\slurShapeL ( b a gs  fs e d cs |
    
    \barNumberCheck 65
    d8 cs b a \stemNeutral gs fs es fs |
    cs4) gs'8( fs)  fs( es a gs) |
    gs8( fs gs fs)  fs( es a gs) |
    gs8( fs b a)  a( gs) gs( fs) |
    fs8( e!) e( d)  d( cs) cs( bs |
    cs4) r4 r2 |
    r4 d'4( \appoggiatura { cs8 } b2) |
    r4 ds( \appoggiatura { cs8 } b2) |
    
    \barNumberCheck 73
    r4 e4-\slurShapeR ( \appoggiatura { d!8 } c2) |
    r4 c4( \appoggiatura { b8 } a2) |
    r4 \osp #'(0 . 2.5) e'( a,2) |
    r4 \osp #'(0 . 2.5) e'( g,2) |
    r4 \osp #'(0 . 2.5) g'( g,) g'( |
    cs,!4) \osp #'(0 . 2.5) g'( g,) g'( |
    cs,4) \osp #'(0 . 2.5) g'( g,) g'-\slurShapeN ( |
    g,8) fs'( e d  cs b a g |
    
    \barNumberCheck 81
    fs8 d) fs( g  a b cs d |
    cs8 a b g  a fs g e |
    fs8 d) e'[( d])  d( cs fs e |
    d4) r r2 |
    r4 e8( d)  d( cs fs e |
    d4) r r2 |
    r4 e8( d)  d( cs fs e) |
    e8-\slurShapeO ( d g fs  e d cs b |
    
    \barNumberCheck 89
    a8 g fs e  d e fs g |
    fs8 a g e  fs d e cs |
    d4) e'8( d)  d( cs fs e |
    d4) r r2 |
    r4 e8( d)  d( cs fs e |
    d4) r r2 |
    r4 e8( d)  d( cs fs e) |
    e8-\slurShapeO ( d g fs  e d cs b |
    
    \barNumberCheck 97
    a8 g fs e  d e fs g |
    fs8 a g e  fs d e cs |
    d4) r r2 |
    r8 \osp #'(0 . -1) d''( fs, d \afterGrace 15/16 e2-\insideSlur \trill
      { d16 e } |
    d2) r |
    r8 d'( fs, d \afterGrace 15/16 e2-\insideSlur \trill { d16 e } |
    d8-.) a'-\slurShapeQ ( d, a \voiceFour b g' b, g |
    \oneVoice a8-.) \osp #'(0 . -1) fs'( e d \afterGrace 15/16
      e2-\insideSlur \trill { d16 e } |
    
    \barNumberCheck 105
    d8-.) fs( d a \voiceFour b-.) g( b, g |
    \oneVoice a8-.) fs'( e d \afterGrace 15/16 e2\trill { d16 e } |
    d1) |
  }
}

rightHandLower = \relative {
  \repeat volta 2 {
    s1*6 |
    \voiceFour r4 fs'8-. g-.  a( fs) b-. g-. |
    a4 fs8-. g-.  a( fs) b-. g-. |
    
    \barNumberCheck 9
    a4 fs8-. g-.  a( fs) b-. g-. |
    fs8( e fs g  a b cs d |
    cs4) cs8-. d-.  e( cs) fs-. d-. |
    cs4 cs8-. d-.  e( cs) fs-. d-. |
    cs4 cs8-. d-.  e( cs) fs-. d-. |
    cs8( d cs b \hideNoteHead a) s4. |
    s1 |
    g4 a2( g4 |
    
    \barNumberCheck 17
    \override Parentheses.font-size = #-3
    \parenthesize fs1) |
    s1*7 |
    
    \barNumberCheck 25
    s1*24 |
    
    \barNumberCheck 49
    s1*6 |
    s2 s8 \voiceOne d''4. |
    s1 |
    
    \barNumberCheck 57
    s2 s8 \voiceOne d,4. |
    s1*2 |
  }
  \repeat volta 2 {
    s1*5 |
    
    \barNumberCheck 65
    s1*32 |
    
    \barNumberCheck 97
    s1*6 |
    s2 s8 g4. |
    s1 |
    
    \barNumberCheck 105
    s2 s8 g,4. |
    s1*2 |
  }
}

rightHand = {
  \global
  \mergeDifferentlyDottedOn
  <<
    \new Voice \rightHandUpper
    \new Voice \rightHandLower
  >>
}

leftHand = \relative {
  \global
  \clef bass
  \repeat volta 2 {
    r4 fs8( d a'4-.) a-. |
    a4->( d)  d8( cs d e |
    fs8 g a g  fs e d cs |
    d4) d-\slurShapeA ( cs b |
    a4 g fs e |
    d4 g a a, |
    d4) \clef treble d'8-. e-.  fs( d) g-. e-. |
    fs4 d8-. e-.  fs( d) g-. e-. |
    
    \barNumberCheck 9
    fs4 d8-. e-.  fs( d) g-. e-. |
    d8-\slurShapeB ( cs d e  fs g a b |
    a4) a8-. b-.  cs( a) d-. b-. |
    a4 a8-. b-.  cs( a) d-. b-. |
    a4 a8-. b-.  cs( a) d-. b-. |
    a8_( b a g  fs g fs e |
    d8 e d cs \clef bass b a g fs |
    e4) \osp #'(-2 . 0) d_( a' a, |
    
    \barNumberCheck 17
    d,1)\fermata |
    r4 f'8( d  a'4-.) a-. |
    a4-. <bf g'>( <a f'> <g e'> |
    <f d'>4-.) f8( d  a'4-.) a-. |
    a4-. <bf g'>( <a f'> <g e'> |
    <f d'>4-.) f8-\slurShapeD ( d  bf'4-.) bf-. |
    bf4( <d f>) q-. q-. |
    <cs! e>4 f,8-\slurShapeF ( d  bf'4-.) bf-. |
    
    \barNumberCheck 25
    bf4( <d f>) q-. q-. |
    <cs! e>4-. f,8( d  d'4-.) d-. |
    d4( f e d |
    c4-.) f,8( d  d'4-.) d-. |
    d4( f e d |
    c4) c( d d, |
    e4) e'8( d  c4) f8( e |
    d4) e8( d  c4) f8( e |
    
    \barNumberCheck 33
    d4) e8( d  c4) d8( c |
    b4 a g fs! |
    e4) d'8( cs!)  cs( b e d |
    cs8) a'-\slurShapeG ( e cs  a e cs a |
    e4) d''8( cs)  cs( b e d |
    cs8) a'-\slurShapeH ( e cs  a e cs a |
    e4) d''8( cs)  cs( b e d) |
    d8( cs fs e  d cs b a |
    
    \barNumberCheck 41
    gs8 fs e d  cs b a gs |
    a4) d-\slurShapeS ( e e, |
    a4) d'8( cs)  cs( b e d |
    cs8) a'-\slurShapeG ( e cs  a e cs a |
    e4) d''8( cs)  cs( b e d |
    cs8) a'-\slurShapeH ( e cs  a e cs a |
    e4) d''8( cs)  cs( b e d) |
    d8( cs fs e  d cs b a |
    
    \barNumberCheck 49
    gs8 fs e d  cs b a gs |
    a4) d( e e,) |
    a8( cs e a \clef treble cs e a cs |
    e4) \clef bass a,,,-. e-. e-. |
    a8( cs e a \clef treble cs e a cs |
    e4) \clef bass a,,,-. e-. e( |
    a4) cs( d) d'-. |
    gs,4-. a-. e-. e,-. |
    
    \barNumberCheck 57
    a4-. cs( d) d,-. |
    e2 e( |
    <a, a'>1) |
  }
  \repeat volta 2 {
    q4-> cs''8( a  e'4-.) e-. |
    e4-. e( d cs |
    b4) \clef treble b'( a gs |
    fs4) fs( es cs |
    fs4 gs a) \clef bass a,-\slurShapeM ( |
    
    \barNumberCheck 65
    b4 cs d b |
    cs,4) b'8( a  gs4) cs8( b |
    a4) b8( a  gs4) cs8( b |
    a4) d8( cs  b4 a |
    gs4 fs e ds |
    cs4) <cs b'> q q |
    <d! b'>4 q q q |
    <ds a' b>4 q q q |
    
    \barNumberCheck 73
    <e a c>4 q q q |
    <f a c>4 q q q |
    <c e a>4 q q q |
    <b e g>4 q q q |
    <bf d g>4 q q q |
    <a e' g>4 q <bf d g>4 q |
    <a e' g>4 q <bf d g>4 q |
    <a e' a>4 q q q |
    
    \barNumberCheck 81
    d4 \clef treble d'8( e  fs g a b |
    a4 g fs e |
    d4) g8( fs)  fs( e a g |
    fs8) a_( fs d \clef bass a fs d a |
    a,4) \clef treble g'''8( fs)  fs( e a g |
    fs8) a_( fs d \clef bass a fs d a |
    a,4) \clef treble g'''8( fs)  fs( e a g) |
    g8-\slurShapeP _( fs b a  g fs e d |
    
    \barNumberCheck 89
    \clef bass cs8 b a g  fs e d cs |
    d4) g( a a, |
    d4) \clef treble g'8( fs)  fs( e a g |
    fs8) a_( fs d \clef bass a fs d a |
    a,4) \clef treble g'''8( fs)  fs( e a g |
    fs8) a_( fs d \clef bass a fs d a |
    a,4) \clef treble g'''8( fs)  fs( e a g) |
    g8-\slurShapeP _( fs b a  g fs e d |
    
    \barNumberCheck 97
    \clef bass cs8 b a g  fs e d cs |
    d4) g( a a,) |
    d,8( fs a d  fs a d fs |
    a4-.) d,,,-. a-. a-. |
    d8( fs a d  fs a d fs |
    a4-.) d,,,-. a-. a( |
    d4) fs( g) g'-. |
    cs,4-. d-. a'-. a,-. |
    
    \barNumberCheck 105
    d4-. fs( g) g,-. |
    a2 a,( |
    d1) |
  }
}

dynamics = {
  \override DynamicTextSpanner.style = #'none
  \repeat volta 2 {
    s4 s2.\f |
    s1*2 |
    s4 s2.-\tweak Y-offset #0.5 \p |
    s1*2 |
    s4\f s2.\p |
    s4\f s2.\p |
    
    \barNumberCheck 9
    s4\f s2.\p |
    s1-\tweak Y-offset #-1 \cresc |
    s4\f s2.\p |
    s4\f s2.\p |
    s4\f s2.\p |
    s2\< s8 s4.\f |
    s1*2 |
    
    \barNumberCheck 17
    s1*3 |
    s4 s2.\p |
    s1 |
    s4 s2.\f |
    s1 |
    s4 s2.\p |
    
    \barNumberCheck 25
    s1 |
    s4 s2.\f |
    s1 |
    s4 s2.\p |
    s1*4 |
    
    \barNumberCheck 33
    s1*16 |
    
    \barNumberCheck 49
    s1 |
    s1\cresc |
    s1-\tweak Y-offset #-2 \f |
    s1 |
    s1\p |
    s1 |
    s1\cresc |
    s1 |
    
    \barNumberCheck 57
    s1\f |
    s1*2 |
  }
  \repeat volta 2 {
    s1\f |
    s4 s2.\p |
    s1\cresc |
    s4 s2.\f |
    s1 |
    
    \barNumberCheck 65
    s1 |
    s2 s\cresc |
    s1 |
    s4 s2.\f |
    s1 |
    s4 s2.\p |
    s1*2 |
    
    \barNumberCheck 73
    s1*2 |
    s4 s2.\cresc |
    s1*4 |
    s1\f |
    
    \barNumberCheck 81
    s4 s2\p\< s8 s\! |
    s1\> |
    s4 s2.\f |
    s1*5 |
    
    \barNumberCheck 89
    s1*2 |
    s4 s2.\p |
    s1*5 |
    
    \barNumberCheck 97
    s1*2 |
    s1\f |
    s1 |
    s1\p |
    s1 |
    \override DynamicLineSpanner.Y-offset = #-5
    s1\cresc |
    s1 |
    
    \barNumberCheck 105
    s1\f |
    s1*2 |
  }
}

pedal = {
  \repeat volta 2 {
    s1*32 |
    
    \barNumberCheck 33
    s1*3 |
    s1\sd |
    s1-\tweak Y-offset #-0.5 \su |
    s1\sd |
    s1\su |
    s1 |
    
    \barNumberCheck 41
    s1*3 |
    s1\sd |
    s1-\tweak Y-offset #-0.5 \su |
    s1\sd |
    s1\su |
    s1 |
    
    \barNumberCheck 49
    s1*2 |
    s1\sd |
    s2 s-\tag layout \sd -\tag midi \sud  |
    s1-\tag layout \sd -\tag midi \sud 
    s2 s-\tag layout \sd -\tag midi \sud 
    s1\su |
    s1 |
    
    \barNumberCheck 57
    s1*3 |
  }
  \repeat volta 2 {
    s1*5 |
    
    \barNumberCheck 65
    s1*16 |
    
    \barNumberCheck 81
    s1*3 |
    s1\sd |
    s1\su |
    s1-\tweak Y-offset #2 \sd |
    s1\su |
    s1 |
    
    \barNumberCheck 89
    s1*3 |
    s1\sd |
    s1\su |
    s1-\tweak Y-offset #2 \sd |
    s1\su |
    s1 |
    
    \barNumberCheck 97
    s1*2 |
    s1\sd |
    s2 s-\tweak Y-offset #-1.5 -\tag layout \sd -\tag midi \sud |
    s1-\tag layout \sd -\tag midi \sud |
    s2 s-\tag layout \sd -\tag midi \sud |
    s1\su |
    s1 |
    
    \barNumberCheck 105
    s1*3 |
  }
}

tempi = {
  \repeat volta 2 {
    \tempo "Presto" 2 = 108
    s1*16 |
    
    \barNumberCheck 17
    \set Score.tempoHideNote = ##t
    \tempo 2 = 80 s1 
    \tempo 2 = 108
    s1*7 |
    
    \barNumberCheck 25
    s1*32 |
    
    \barNumberCheck 57
    s1 |
    s4 \tempo 2 = 100 s \tempo 2 = 92 s \tempo 2 = 88 s |
    \tempo 2 = 80 s1 |
  }
  \repeat volta 2 {
    \tempo 2 = 108
    s1*5 |
    
    \barNumberCheck 65
    s1*40 |
    
    \barNumberCheck 105
    s1 |
    \tag layout { s1*2 | }
    \tag midi {
      \alternative {
        {
          \tempo 2 = 100 s4 \tempo 2 = 92 s \tempo 2 = 88 s2 |
          \tempo 2 = 80 s1 |
        }
        {
          \tempo 2 = 96 s4 \tempo 2 = 88 s \tempo 2 = 76 s2 |
          \tempo 2 = 60 s1 |
        }
      }
    }
  }
}

forceBreaks = {
  % page 1
  s1*3 \break
  s1*4 \break
  s1*3 \break
  s1*3 \break
  s1*4 \pageBreak
  
  % page 2
  s1*5 \break
  s1*4 \break
  s1*4 \break
  s1*4 \break
  s1*4 \pageBreak
  
  % page 3
  s1*4 \break
  s1*4 \break
  s1*4 \break
  s1*4 \break
  s1*5 \pageBreak
  
  % page 4
  s1*5 \break
  s1*4 \break
  s1*5 \break
  s1*6 \break
  s1*5 \pageBreak
  
  % page 5
  s1*4 \break
  s1*4 \break
  s1*4 \break
  s1*5 \break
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
