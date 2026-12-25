% Opuslin edition: standalone piece extracted from ksnortum/scarlatti-sonatas-k381-k390 (CC BY-SA 4.0)
% Source commit: e390fe6a01a68a002b5f8065c5cff87650beab16 (v0.1) — sonata-k390.ly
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
  title  = "Sonata in G major"
  opus   = "K.390"
  source = "https://s9.imslp.org/files/imglnks/usimg/c/c2/IMSLP914555-PMLP536944-E4486_4-7-Scarlatti_-_Keyboard_Sonatas,_L.233-245.pdf"
  tagline = ##f
}

%
% Positions and shapes
%

slurShapeA = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.3 . 0) (0.3 . 1) (0 . 1) (0 . -1))
                      ) \etc
slurShapeB = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 3) (0 . 3) (0 . 3) (0 . 3))
                      ) \etc
slurShapeC = \shape #'((0 . -0.5) (0 . 0.5) (0 . 0.5) (0 . -0.5)) \etc
slurShapeD = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . 0) (0 . -1))
                      ) \etc
slurShapeE = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.3 . 0) (0.3 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeF = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.3 . 0) (0.3 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeG = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 1) (0 . 1) (0 . -1))
                      ) \etc
slurShapeH = \shape #'((0 . -0.5) (0 . 0.5) (0 . 0.5) (0 . -0.5)) \etc

%
% Music
%

global = {
  \time 2/2
  \key g \major
}

rightHandUpper = \relative { 
  \repeat volta 2 {
    b''4.(\prall d,8) b'4.(\prall d,8) |
    b'8( d, c' e,  b' d, a' c, |
    b'8 d, a' c,  g' b, fs' a, |
    g'2) r |
    r4 a( g-.) fs-. |
    \addStaccato { g4 a b c } |
    b8( a g fs  e d c b  |
    a8 g fs e  d c b a |
    
    \barNumberCheck 9
    \override Parentheses.font-size = #-3
    \parenthesize g8) r r4  r b''8( d,) |
    <d b'>4( <e c'>)  r a8( c,) |
    <c a'>4( <d b'>)  r g8( b,) |
    <b g'>4( <c a'>)  r fs8( a,) |
    <a fs'>4( <b g'>)  r b'8( d, |
    <b' d>4 <c e>)  r a8( c, |
    <a' c>4 <g b>)  r g8( b, |
    <d b'>4 <c a'>)  r fs8( a, |
    
    \barNumberCheck 17
    <c a'>4 <b g'>) cs( d) |
    \voiceOne fs4( g2.) |
    gs4( a2.) |
    % Second beat, source has just a half note (not dotted)
    gs4( a2.) |
    \oneVoice \osp #'(-0.5 . 0) fs4(\prall e8 fs  g! fs e d |
    cs4-.) a'-.  r a8( d, |
    e4-.) a-.  r a8( d, |
    e4-.) a-.  r a8( d, |
    
    \barNumberCheck 25
    e4-.) a-.  r a8-\slurShapeA ( d, |
    e8 a, gs a  cs-. a d-. a |
    e'8-. a, fs'-. a,  g'!-. a, fs'-. a, |
    e'8-. a, gs a  cs-. a d-. a |
    e'8-. a, fs'-. a,  g'!-. a, fs'-. a, |
    e'2) r |
    r4 a( cs,-.) d-. |
    e2 r |
    
    \barNumberCheck 33
    r4 a( cs,-.) d-. |
    e2 r |
    R1 |
    r4 \osp #'(0 . 2.5) g( a,) g'( |
    fs4 e8 d  e4 d8 cs |
    \voiceOne d2) r |
    cs4( d2.) |
    ds4( e2.) |
    
    \barNumberCheck 41
    gs4( a2.) |
    \oneVoice fs4-\slurShapeC (\prall e8 fs  g! fs e d |
    \stemDown cs8 a gs a  cs-. a d-. a |
    e'8-. a, fs'-. a,  g'!-. a, fs'-. a, |
    e'2) r |
    r4 a( cs,-.) d-. |
    e2 r |
    R1 |
    
    \barNumberCheck 49
    \stemNeutral r4 \osp #'(0 . 2.5) g( a,) g'( |
    fs4 e8d  e4 d8 cs |
    d4-.) d'8( a16 fs  d4-.) <a a'>_(~ |
    <b a'>4) \voiceOne g'( fs) \oneVoice <cs e>-. |
    d4-. d'8( a16 fs  d4-.) <a a'>_(~ |
    <b a'>4) \voiceOne g'( fs) \oneVoice <cs e>-. |
    d2.-> <a fs'>4(~ |
    q4 <g e'>) <fs d'>-. <e cs'>-. |
    
    \barNumberCheck 57
    <fs d'>2 r4 <fs a>(~ |
    q4 <e g>) <d fs>-. <cs e>-. |
    d1-> |
  }
  \repeat volta 2 {
    fs'4.(\prall a,8) fs'4.(\prall a,8) |
    fs'4.(\prall a,8) fs'4.(\prall a,8) |
    fs'4(\prall g8 a  g fs e ds |
    e1) |
    r4 fs( e-.) ds-. |
    
    \barNumberCheck 65
    \addStaccato { e4 fs g a } |
    g4.(\prall b,8)  g'4.(\prall b,8) |
    gs'4.(\prall b,8)  gs'4.(\prall b,8) |
    \osp #'(0 . -1) a'4.(\prall c,8)  b'4.(\prall d,8) |
    c'4-. e,8( c  <e c'>4-.) <d b'>-. |
    r4 d8( b  <d b'>4-.) <c a'>-. |
    r4 e8( c  <e c'>4-.) <d b'>-. |
    r4 d8( b  <d b'>4-.) <c a'>-. |
    
    \barNumberCheck 73
    \voiceOne b'4( c2.) |
    gs4( a2.) |
    e4( f2.) |
    cs4( d2.) |
    fs4( g2.) |
    b4( c2.) |
    cs4( d2.) |
    \oneVoice \osp #'(-0.5 . 0) b4(\prall a8 b  c! b a g |
    fs4-.) d'-. r d8( g, |
    a4-.) d-. r d8( g, |
    a4-.) d-. r d8-\slurShapeG ( g, |
    a8 d, cs d  fs-. d g-. d |
    a'8-. d, b'-. d,  c'!-. d, b'-. d, |
    a'8 d, cs d  fs-. d g-. d |
    a'8-. d, b'-. d,  c'!-. d, b'-. d, |
    a'2) r |
    
    \barNumberCheck 89
    r4 d( fs,-.) g-. |
    a2 r |
    r4 d( fs,-.) g-. |
    a2 r |
    R1 |
    r4 a( d,) c'( |
    b4 a8 g  a4 g8 fs |
    g4-.) b,( c-.) d-. |
    
    \barNumberCheck 97
    \voiceOne fs4( g2.) |
    gs4( a2.) |
    cs4( d2.) |
    \oneVoice b4-\slurShapeH (\prall a8 b  c! b a g |
    fs8 d cs d  fs-. d g-. d |
    a'8-. d, b'-. d,  c'!-. d, b'-. d, |
    a'2) r |
    r4 d( fs,-.) g-. |
    
    \barNumberCheck 105
    a2 r |
    R1 |
    r4 a( d,) c'( |
    b4 a8 g  a4 g8 fs |
    g4-.) g8( d16 b g4-.) <d d'>(^~ |
    <e d'>4) \voiceOne c'( b) \oneVoice <fs a>-. |
    <g b>4-. g'8( d16 b g4-.) <d d'>(^~ |
    <e d'>4) \voiceOne c'( b) \oneVoice <fs a>-. |
    
    \barNumberCheck 113
    <g b>2. q4(~ |
    q4 <c, a'>) <b g'>-. <a fs'>-. |
    <b g'>2. <b d>4(~ |
    q4 <a c>) <g b>-. <fs a>-. |
    g1-> |
  }
}

rightHandLower = \relative {
  \repeat volta 2 {
    s1*16 |
    
    \barNumberCheck 17
    s1 |
    \voiceFour r4 b'( cs-.) d-. |
    r4 cs( d-.) e-. |
    r4 cs( d-.) e-. |
    s1*4 |
    
    \barNumberCheck 25
    s1*8 |
    
    \barNumberCheck 33
    s1*5 |
    r4 fs,( g-.) a-. |
    r4 fs( g-.) a-. |
    r4 gs4( a-.) b-. |
    
    \barNumberCheck 41
    r4 cs( d!-.) e-. |
    s1*7 |
    
    \barNumberCheck 49
    s1*3 |
    s4 d2 s4 |
    s1 |
    s4 d2 s4 |
    s1*2 |
    
    \barNumberCheck 57
    s1*3 |
  }
  \repeat volta 2 {
    s1*5 |
    
    \barNumberCheck 65
    s1*8 |
    
    \barNumberCheck 73
    r4 c( d-.) e-. |
    r4 a,( b-.) c-. |
    r4 f,( g!-.) a-. |
    r4 d,( e-.) fs!-. |
    r4 g( a-.) b-. |
    r4 c( d-. e-.) |
    r4 fs( g-.) a-. |
    s1 |
    
    \barNumberCheck 81
    s1*16 |
    
    \barNumberCheck 97
    r4 b,( c-.) d-. |
    r4 cs( d-.) e-. |
    r4 fs( g!-.) a-. |
    s1*5 |
    
    \barNumberCheck 105
    s1*5 |
    s4 g,2 s4 |
    s1 |
    s4 g2 s4 |
    
    \barNumberCheck 113
    s1*5 |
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
  \clef bass
  \repeat volta 2 {
    R1*3 |
    \clef treble b'4.(\prall d,8) b'4.(\prall d,8) |
    b'8( d, c' e,  b' d, a' c, |
    b'8 d, a' c,  g' b, fs' a, |
    g2) r |
    \clef bass c,2( d |
    
    \barNumberCheck 9
    g,8 b d g g,2) |
    g'2_( g, |
    g'2 g, |
    g'2 g, |
    g'2 g, |
    g'2 g, |
    g'2 g, |
    g'2 g, |
    
    \barNumberCheck 17
    g'4) \clef treble g'( a b) |
    r4 g( a-.) b-. |
    r4 a( b-.) cs-. |
    r4 a( b-.) cs-. |
    d2( g, |
    a4) 
    \makeOctaves #1 {
      \addStaccato {
        \clef bass a,4 fs d |
        cs4 a fs d |
        a4 a'' fs d |
        
        \barNumberCheck 25
        cs4 a fs d |
      }
      a2->
    }
    r2 |
    a'2( a,) |
    a''2 r |
    a,2( a,) |
    r8 a''-\slurShapeB ( gs a  cs a d a |
    e'8 a, fs' a,  g'! a, fs' a, |
    e'8 a, gs a  cs a d a |
    
    \barNumberCheck 33
    e'8 a, fs' a,  g'! a, fs' a, |
    e'8 g cs, e  g, b e, g |
    cs,8 e g, b  e, g cs, e |
    a,2.) cs''4( |
    d4 fs, g a |
    d,4) d'( e-.) fs-. |
    r4 d( e-.) fs-. |
    r4 e( fs-.) gs-. |
    
    \barNumberCheck 41
    r4 \clef treble a( b-.) cs-. |
    d2( g, |
    a8) r r4 r2 |
    \clef bass a,,2( a,) |
    r8 a''-\slurShapeD ( gs a  cs a d a |
    e'8 a, fs' a,  g'! a, fs' a, |
    e'8 g cs, e  g, b e, g |
    cs,8 e g, b  e, g cs, e |
    
    \barNumberCheck 49
    a,2.) cs''4( |
    d4 fs, g a |
    d,2.) fs4( |
    g4) g,-. a'-. a,-. |
    d2.-> fs4( |
    g4) g,-. a'-. a,-. |
    d4-. d'8( a16 fs  d4-.) d,-. |
    g2( a |
    
    \barNumberCheck 57
    d,4-.) d''8( a16 fs  d4-.) d,-. |
    g2( a |
    d,1) |
  }
  \repeat volta 2 {
    d''1( |
    c!1 |
    b1) |
    g'4.(\prall b,8) g'4.(\prall b,8) |
    g'8-\slurShapeE ( b, a' c,  g' b, fs' a, |
    
    \barNumberCheck 65
    g'8 b, fs' a,  e' g, ds' fs, |
    e1) |
    d'!1-\slurShapeF ( |
    c2 b |
    a1 |
    e1 |
    a,1 |
    e'1) |
    
    \barNumberCheck 73
    r4 \clef treble a'( b-.) c-. |
    r4 f,( g-.) a-. |
    r4 d,( e-.) f-. |
    r4 b,( c-.) d-. |
    r4 e( fs-.) g-. |
    r4 a( b-.) c-. |
    r4 d( e-.) fs-. |
    g2( c, |
    
    \barNumberCheck 81
    d4-.)
    \makeOctaves #1 {
      \addStaccato {
        d,4 b g |
        fs4 \clef bass d b g |
        fs4 d b g |
      }
      d'2->
    }
    r2 |
    d'2( d,) |
    d''2 r |
    d,2( d,) |
    \clef treble r8 d''_( cs d  fs d g d |
    
    \barNumberCheck 89
    a'8 d, b' d, c'! d, b' d, |
    a'8 d, cs d  fs d g d |
    a'8 d, b' d, c'! d, b' d, |
    a'8 c fs, a  c, e a, c |
    \clef bass fs,8 a c, e  a, c fs, a |
    d,2.) fs''4( |
    g4 b, c d |
    g,4) \clef treble g'( a-.) b-. |
    
    \barNumberCheck 97
    r4 g( a-.) b-. |
    r4 a( b-.) cs-. |
    r4 d( e-.) fs-. |
    g2( c, |
    d8) r r4 r2 |
    \clef bass d,,2( d,) |
    \clef treble r8 d''_( cs d  fs d g d |
    a'8 d, b' d, c'! d, b' d, |
    
    \barNumberCheck 105
    a'8 c fs, a  c, e a, c |
    \clef bass fs,8 a c, e  a, c fs, a |
    d,2.) fs''4( |
    g4 b, c d |
    g,2.) b4( |
    c4) c,( d) d,-. |
    g2. b'4( |
    c4) c,( d) d,-. |
    
    \barNumberCheck 113
    g4-. g'8( d16 b  g4-.) g,-. |
    c2( d |
    g4) g'8( d16 b  g4-.) g,-. |
    c2( d |
    g,1) |
  }
}

dynamics = {
  \override TextScript.Y-offset = #-0.5
  \override DynamicTextSpanner.style = #'none
  \repeat volta 2 {
    s1\f |
    s1*7 |
    
    \barNumberCheck 9
    s2. s4\mf |
    s4\> s2.\! |
    s4\> s2.\! |
    s4\> s2.\! |
    s4\> s2.\! |
    s4\> s2.\! |
    s4\> s2.\! |
    s4\> s2.\! |
    
    \barNumberCheck 17
    s4\> s\! s2\p |
    s4-\tweak Y-offset #-1 \> s2.\! |
    s1-\tweak Y-offset #-1 \cresc |
    s1 |
    s1\f |
    s1*3 |
    
    \barNumberCheck 25
    s1 |
    s2\> s\p\< |
    s2 s\f\> |
    s4. s8\! s2\< |
    s4. s8\! s4.\> s8\! |
    s1\< |
    s4 s2.\f |
    s4.\> s8\! s2\< |
    
    \barNumberCheck 33
    s4 s2.\f |
    s1*4 |
    s4 s2.\p |
    s4\> s2.\! |
    s1\cresc
    
    \barNumberCheck 41
    s1 |
    s1\f |
    s4. s8\! s2\< |
    s2 s4.\f\> s8\! |
    s8 s2..-\tweak Y-offset #2 \< |
    s4 s2.-\tweak Y-offset #1.5 \f |
    s1*2 |
    
    \barNumberCheck 49
    s1*4 |
    s4 s2\p s4\mf |
    s1 |
    s1\f |
    s1 |
    
    \barNumberCheck 57
    s4 s2-\tweak Y-offset #1 \p s4-\tweak Y-offset #-1 \mf |
    s1-\tweak Y-offset #-0.5 \cresc |
    s1-\tweak Y-offset #-1 \f |
  }
  \repeat volta 2 {
    s2\p s\cresc |
    s1 |
    s1\mf |
    s1*2 |
    
    \barNumberCheck 65
    s1*2 |
    s1\cresc |
    s1 |
    s4\f s2.\mf |
    s1*3 |
    
    \barNumberCheck 73
    s4-\tweak Y-offset #1 \> s\! s2-\tweak Y-offset #0.5 \p |
    s4\> s2.\! |
    s4\> s2.\! |
    s4\> s2.\! |
    s2\mf\> s\p |
    s1\cresc |
    s1 |
    s1-\tweak Y-offset #0 \f |
    
    \barNumberCheck 81
    s1*3 |
    s4.\> s8\! s2\< |
    s2 s\f\> |
    s4. s8\! s2\< |
    s4. s8\! s4.\> s8\! |
    s1\< |
    
    \barNumberCheck 89
    s2 s\f |
    s4.\> s8\! s2\< |
    s2 s\f |
    s1*4 |
    s4 s2\> s4\p |
    
    \barNumberCheck 97
    s4-\tweak Y-offset #-1 \> s2.\! |
    s1-\tweak Y-offset #-1 \cresc |
    s1 |
    s1\f |
    s4.\> s8\! s2\< |
    s2 s4.\f\> s8\! |
    s1\< |
    s2 s\f |
    
    \barNumberCheck 105
    s1*6 |
    s4 s2\p s4\mf |
    s1 |
    
    \barNumberCheck 113
    s1\f |
    s1 |
    s1^\sempreF |
    s1*2 |
  }
}

tempi = {
  \repeat volta 2 {
    \tempo "Allegro" 2 = 126
    s1*56 |
    
    \barNumberCheck 57
    s1 |
    \set Score.tempoHideNote = ##t
    s4 \tempo 2 = 116 s \tempo 2 = 108 s \tempo 2 = 100 s |
    \tempo 2 = 92 s1 |
  }
  \repeat volta 2 {
    \tempo 2 = 126
    s1*5 |
    
    \barNumberCheck 65
    s1*48 |
    
    \barNumberCheck 113
    s1*3 |
    \tag layout { s1*2 | }
    \tag midi {
      \alternative {
        {
          s4 \tempo 2 = 116 s \tempo 2 = 108 s \tempo 2 = 100 s |
          \tempo 2 = 92 s1 |
        }
        {
          s4 \tempo 2 = 112 s \tempo 2 = 92 s \tempo 2 = 88 s |
          \tempo 2 = 60 s1 |
        }
      }
    }
  }
}

forceBreaks = {
  % page 1
  s1*6 \break
  s1*6 \break
  s1*7 \break
  s1*6 \break
  s1*5 \pageBreak
  
  % page 2
  s1*5 \break
  s1*6 \break
  s1*5 \break
  s1*6 \break
  s1*7 \pageBreak
  
  % page 3
  s1*6 \break
  s1*6 \break
  s1*6 \break
  s1*6 \break
  s1*5 \pageBreak
  
  % page 4
  s1*5 \break
  s1*6 \break
  s1*5 \break
  s1*6 \break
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
