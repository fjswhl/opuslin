% Opuslin edition: standalone piece extracted from ksnortum/scarlatti-sonatas-k381-k390 (CC BY-SA 4.0)
% Source commit: e390fe6a01a68a002b5f8065c5cff87650beab16 (v0.1) — sonata-k384.ly
% Typeset by Knute Snortum (https://github.com/ksnortum)
% License: CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/)
% Changes: Flattened local include(s) globals.ily into a standalone LilyPond 2.26.0 file (source declared LilyPond 2.26); removed articulate.ly include and replaced \articulate with \unfoldRepeats for browser LilyPond compatibility (matching sonata-k204b.ly and piano-scarlatti-recovered); split bars 22 and 37 tied grace-into-trill chords (`\grace { a32~ } <fs a>4\trill`, `\grace { d16_~ } <b d>4\trill`) into layout (tied, verbatim) and midi (untied) tags so all 34 trills link cleanly on playback (kept upstream bar 21 `\tag layout { \acciaccatura { a8 } }` verbatim); added tagline = ##f; preserved all notes, repeats, dynamics, pedal, tempi, and ornaments verbatim.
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

% Suppress warnings produced by articulate.ly
#(expect-warning-times 4 "stealing the entirety")

\header { 
  title  = "Sonata in C major"
  opus   = "K.384"
  source = "https://s9.imslp.org/files/imglnks/usimg/4/40/IMSLP914932-PMLP535625-E4441_4-5-Scarlatti_-_Keyboard_Sonatas,_L.001-015.pdf"
  tagline = ##f
}

%
% Positions and shapes
%

slurShapeA = \shape #'((0 . -2) (0 . 0) (-1 . 1.5) (0 . -2.5)) \etc
slurShapeB = \shape #'((0 . 0) (0 . 1) (0 . 2.5) (0 . 0)) \etc
slurShapeC = \shape #'((0 . -0.5) (0 . 0.5) (0 . 1) (0 . -1.5)) \etc
slurShapeD = \shape #'(
                        ((0 . 0) (0 . 1) (0 . 2) (0 . 0))
                        ((0 . 2.5) (0 . 2.5) (0 . 2.5) (0 . 2.5))
                      ) \etc
slurShapeE = \shape #'((0 . 2) (0 . -2.5) (0 . 0) (0 . 0)) \etc
slurShapeF = \shape #'((0 . -0.5) (0 . 0.5) (0 . 0.25) (0 . 0)) \etc
slurShapeG = \shape #'((0 . -1) (-0.25 . 0.75) (0 . 0.25) (0 . 0)) \etc
slurShapeH = \shape #'((0 . -1) (0 . 1) (1 . 3) (0.5 . -2)) \etc
slurShapeI = \shape #'(
                        ((-0.25 . -1.25) (0 . -1) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeJ = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . 1) (0 . 1.25))
                      ) \etc
slurShapeK = \shape #'((0 . 0) (0 . -0.5) (0 . -0.5) (0 . 0)) \etc
slurShapeL = \shape #'((0.3 . 0) (0.3 . 0) (0 . 0) (0 . 0)) \etc
slurShapeM = \shape #'((0 . 2.75) (0 . 2.5) (0 . 2) (0 . 0)) \etc
slurShapeN = \shape #'((0 . 0.2) (0 . 0.2) (0 . 0.2) (0 . 0.2)) \etc
slurShapeO = \shape #'(
                        ((-0.25 . -3.25) (0 . -2) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeP = \shape #'((0 . 0) (0 . 0.5) (1 . 1.5) (0.25 . -1.5)) \etc
slurShapeQ = \shape #'((0 . 0) (0 . 0) (0 . -0.5) (0 . 0)) \etc

%
% Music
%

global = {
  \time 4/4
  \key c \major
}

rightHand = \relative {
  \global
  \repeat volta 2 {
    \tupletDown \tuplet 3/2 4 { e'8( g c  e f g } e4 d) |
    \tupletOff \tuplet 3/2 { e,8( g c  e f g } e4 d) |
    \tuplet 3/2 { e8( d c) } c4( \tuplet 3/2 { d8 c b) } b4( |
    c2) r4 g' |
    g2-\tag layout \prallprall -\tag midi \prall r4 g-\slurShapeC \( |
    \tuplet 3/2 { c8 g e  c d e } \grace { d16( } \afterGrace 15/16
      d2)\trill { c32 d } |
    c4\) \tuplet 3/2 { g'8-\slurShapeB \( e g,~ } g4 \grace { a16( }
      \afterGrace 15/16 a4)\trill { g32 a } |
    g4\) \tuplet 3/2 { e'8\( c e,~ } e4 \grace { f16( } \afterGrace 15/16
      f4)\trill { e32 f } |
    
    \barNumberCheck 9
    e4\) \tuplet 3/2 { g'8-\slurShapeD \( e g,~ } g4 \grace { a16( }
      \afterGrace 15/16 a4)\trill { g32 a } |
    g4\) \tuplet 3/2 { e'8-\slurShapeE \( c e,~ } e4 \grace { f16( }
      \afterGrace 15/16 f4)\trill { e32 f } |
    e4\) \acciaccatura { d'8 } c32( b c d e8)
      \tuplet 3/2 { d8-\slurShapeF ( a' g) } g4-\tag layout \prallprall
      -\tag midi \prall |
    r4 \stemDown \acciaccatura { b,8 } a32( g a b c8)
      \tuplet 3/2 { b8-\slurShapeG ( a' g) } g4-\tag layout \prallprall
      -\tag midi \prall |
    r4 \acciaccatura { d8 } c32( b c d e8)
      \tuplet 3/2 { d8-\slurShapeF ( a' g) } g4-\tag layout \prallprall
      -\tag midi \prall |
    r4 \acciaccatura { b,8 } a32( g a b c8)
      \tuplet 3/2 { b8-\slurShapeG ( a' g) } g4-\tag layout \prallprall
      -\tag midi \prall |
    \tuplet 3/2 { 
      \stemNeutral d,8^\aTempo d d  d d d  d d d  d d d |
      d8 d d  d d d  d d d  d d d-\slurShapeH ( |
      
      \barNumberCheck 17
      e8 fs g  a b c  d e fs  g a b |
      c8 c,) c  c c c  c c c  c c( cs |
    }
    << 
      { \voiceFour \tuplet 3/2 { d8) d, d  d d d  d d d  d( e fs) } | } 
      \new Voice { \voiceOne d'4 d2 c!4 | } 
    >>
    \oneVoice \acciaccatura { c8 } b32( a b c d8) \acciaccatura { fs }
      e32( d e fs! g8~ \tuplet 3/2 { g) b,-\slurShapeK ( d~  d a fs) } |
    % First beat, layout tag needed because of an articulate.ly bug
    \tag layout { \acciaccatura { a8 } } g32-\slurShapeL ( fs g a b8)
      \acciaccatura { c8 } b32( a b c d8) g2~ |
    \tuplet 3/2 { g8 e( c~  c e, c' }  g4) \tag layout { \grace { a32~ } } \tag midi { \grace { a32 } } <fs a>4\trill |
    \acciaccatura { a8 } g32-\slurShapeL ( fs g a b8) \acciaccatura { c }
      b32( a b c d8) g2~ |
    \tuplet 3/2 { \osp #'(0 . 2) g8( a, e'~ \stemDown e e, c' }
      \stemNeutral g4)
    << 
      { 
        \afterGrace 15/16 <fs a>4(\trill { g32 a } |
            
        \barNumberCheck 25
        g1) |
      } 
      \new Voice {
        \hideNoteHead a4-\slurShapeM ^( |
            
        \barNumberCheck 25        
        \hideNoteHead g1) |
      } 
    >>

  }
  \repeat volta 2 {
    r4 \tuplet 3/2 { d'8( bf ef) } \appoggiatura { d16^> } c2 |
    r4 \tuplet 3/2 { d8( bf ef) } \appoggiatura { d16^> } c2 |
    r4 \tuplet 3/2 { ef8( bf g') } \grace { g16^>-\slurShapeN ( } <af, f')>2 |
    r4 \tuplet 3/2 { ef'8( bf g') } \grace { g16^>-\slurShapeN ( } <af, f')>2 |
    \grace { g'16^>( } <af, f')>2 \grace { g'16^>( } <g, f')>2 |
    \appoggiatura { f'16 } ef4 \tuplet 3/2 { d8\( f c } b4 \grace { c16( }
      \afterGrace 15/16 c4)\trill { b32 c } |
    \tuplet 3/2 { 
      d8 g,\) g  g g g  g g g  g g g |
      
      \barNumberCheck 33
      g8 g g  g g g  g g g  g g( gs) |
    }
    \acciaccatura { b8 } a32( g_\shapeParen a b c8) \acciaccatura { e }
      d32( c_\shapeParen d e f8) a2~ |
    \tuplet 3/2 { a8 g( d~  d e g,~ \stemDown g a d }
      b4)-\tag layout \prallprall -\tag midi \prall |
    \acciaccatura { d8 } c32( b c d e8) \acciaccatura { f }
      e32( d e f g8) <c, c'>2~ |
    \tuplet 3/2 { c'8 a( f~  f d c) }  c4 \tag layout { \grace { d16_~ } } \tag midi { \grace { d16 } } <b d>4\trill |
    \acciaccatura { d8 } c32( b c d e8) \acciaccatura { f }
      e32( d e f g8) <c, c'>2~ |
    \tuplet 3/2 { c'8-\slurShapeP ( d, a'~  a c c,) }  c4-\slurShapeQ (
      \afterGrace 15/16 <b d>-\insideSlur \trill { c32 d } |
    \tuplet 3/2 { c8) g'( f  a, d c) } \stemNeutral <c, e>4
      \afterGrace 15/16 <b d>(\trill { c32 d } |
    
    \barNumberCheck 41
    c1) |
  }
}

leftHandUpper = \relative {
  \repeat volta 2 {
    s1*3 |
    \voiceThree \tuplet 3/2 4 { e8-\slurShapeA ( g c  e f g } e4 d) |
    \tupletOff \tuplet 3/2 { \osp #'(0 . -1) e,8( g c  e f g } e4 d) |
    r4 \osp #'(1 . -1.5) e( d2 |
    \hideNoteHead c4) s2. |
    s1 |
    
    \barNumberCheck 9
    s1*8 |
    
    \barNumberCheck 17
    s2. \voiceTwo d4^( |
    c4) c c g-\slurShapeJ ^( |
    \voiceThree a2 g4 fs |
    \hideNoteHead g4) s2. |
    s1*4 |
    
    \barNumberCheck 25
    s1 |
  }
  \repeat volta 2 {
    s1*4 |
    f'2 f4 f |
    s1*2 |
    
    \barNumberCheck 33
    s1*8 |
    
    \barNumberCheck 41
    s1 |
  }
}

leftHandLower = \relative {
  \repeat volta 2 {
    r4 \clef treble c'' c( g) |
    r4 c c( g) |
    r4 e( f g) |
    \clef bass \voiceTwo r4 c,4 c( g) |
    r4 c4 c( g) |
    <e c'>4 q(~ <f c'> <g b> |
    \oneVoice <c, c'>4) <c' e>( < c f>) q( |
    <c e>4) \set doubleSlurs = ##t q( <g c d>) <g d'>( |
    
    \barNumberCheck 9
    c4) \set doubleSlurs = ##f <c e>( < c f>) q( |
    <c e>4) \set doubleSlurs = ##t q( <g c d>) <g d'>( |
    c4) \set doubleSlurs = ##f <c g'>_( <b g'>) q_( |
    <a g'>) \set doubleSlurs = ##t <a c>( <g d'>) q( |
    <c e>) \set doubleSlurs = ##f <c g'>_( <b g'>) q_( |
    <a g'>) \set doubleSlurs = ##t <a c>( <g d'>) q |
    \set doubleSlurs = ##f r4 <fs c'>_( <g c>)( <g b>) |
    r4 <fs c'>_( <g c>)( <g b>) |
    
    \barNumberCheck 17
    c,4 <c' e>( <c d>) \voiceTwo b-\slurShapeI ( |
    a4 g fs e |
    d4 c b a |
    \oneVoice <g g'>4) \set doubleSlurs = ##t <c c'>( <d b'>) <d a'>( |
    <g, g'>4) r \set doubleSlurs = ##f g'32( fs g a b8)  b32( a b c d8) |
    <c,, c'>4 q( <d d'>) q( |
    <g g'>4) r  g'32( fs g a b8)  b32( a b c d8) |
    <c,, c'>4 q( <d d'>) q( |
    
    \barNumberCheck 25
    <g g'>1) |
  }
  \repeat volta 2 {
    \override Parentheses.font-size = #-3
    \parenthesize g4 g'' g( fs |
    g4) g g( fs |
    g4) ef <ef f>_( <d f> |
    <ef g>4) q <ef f>-\slurShapeO _( <d f>_~ |
    \voiceTwo d4 c2 b!4 |
    \oneVoice c4) <f, f'>_( <g f'> <af f'> |
    <g f'>4) <b f'>_( <c f>)( <c e>) |
    
    \barNumberCheck 33
    r4 <b f'>_( <c f>)( <c e>) |
    <f, f'>2 \clef treble f'32( e f g a8)  a32( g a b c8) |
    \clef bass <\parenthesize b,,, b'>4( <c c'>) <f f'>( <g g'>) |
    <c, c'>2 c''32( b c d e8)  e32( d e f g8) |
    <f,, f'>4 q( <g g'>) q( |
    <c, c'>2) c''32( b c d e8)  e32( d e f g8) |
    <f,, f'>4 q( <g g'>) q( |
    <c, c'>4)  f( g) g( |
    
    \barNumberCheck 41
    c,1) |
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
  \override TextScript.Y-offset = #-0.5
  \override DynamicTextSpanner.style = #'none
  \repeat volta 2 {
    s2\p s4\> s\! |
    s2 s4\> s\! |
    s1 |
    s2. s4-\tweak Y-offset #2 \p |
    s1 |
    s1-\tweak Y-offset #0.5 \mf |
    s4 s2.\p |
    s1 |
    
    \barNumberCheck 9
    s4 s2.\pp |
    s1 |
    s1\mf |
    s1 |
    s4 s2.\p |
    s4 s\pp s2^\pocoRit |
    s1\p |
    s1 |
    
    \barNumberCheck 17
    s1\cresc |
    s4\mf\> s2\! \tuplet 3/2 { s4\< s8\! } |
    s1\mf |
    s2. \tuplet 3/2 { s4\< s8\! } |
    s1\p |
    s1 |
    s1\mf |
    s1 |
    
    \barNumberCheck 25
    s1 |
  }
  \repeat volta 2 {
    s1\p |
    s1 |
    s4 s2.\mf |
    s1*3 |
    \tuplet 3/2 { s4\> s8\p } s2. |
    
    \barNumberCheck 33
    s2. \tuplet 3/2 { s4\< s8\! } |
    s1 *2 |
    s1\mf |
    s1 |
    s1\p |
    s1 |
    s1\mf |
    
    \barNumberCheck 41
    s1 |
  }
}

tempi = {
  \repeat volta 2 {
    \tempo "Andante cantabile" 4 = 104
    s1*8 |
    
    \barNumberCheck 9
    s1*5 |
    \set Score.tempoHideNote = ##t
    s2 \tempo 4 = 92 s4 \tempo 4 = 80 s |
    \tempo 4 = 104
    s1*2 
    
    \barNumberCheck 17
    s1*7 |
    s4 \tempo 4 = 96 s4 \tempo 4 = 88 s2 |
    
    \barNumberCheck 25
    \tempo 4 = 80 s1 |
  }
  \repeat volta 2 {
    \tempo 4 = 104
    s1*7 |
    
    \barNumberCheck 33
    s1*7 |
    \tag layout { s1*2 | }
    \tag midi {
      \alternative {
        {
          s4 \tempo 4 = 96 s4 \tempo 4 = 88 s2 |
          
          \barNumberCheck 41
          \tempo 4 = 80 s1 |
        }
        {
          s4 \tempo 4 = 96 s4 \tempo 4 = 88 s \tempo 4 = 76 s |
          
          \barNumberCheck 41
          \tempo 4 = 72 s1 |
        }
      }
    }
  }
}

forceBreaks = {
  % page 1
  s1*4 \break
  s1*5 \break
  s1*5 \break
  s1*4 \break
  s1*3 \pageBreak
  
  % page 2
  s1*4 \break
  s1*4 \break
  \grace { s16 } s1*4 \break
  \grace { s8 } s1*3 \break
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
