% Opuslin edition: standalone piece extracted from ksnortum/scarlatti-sonatas-k381-k390 (CC BY-SA 4.0)
% Source commit: e390fe6a01a68a002b5f8065c5cff87650beab16 (v0.1) — sonata-k386.ly
% Typeset by Knute Snortum (https://github.com/ksnortum)
% License: CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/)
% Changes: Flattened local include(s) globals.ily into a standalone LilyPond 2.26.0 file (source declared LilyPond 2.26); removed articulate.ly include and replaced \articulate with \unfoldRepeats for browser LilyPond compatibility (matching sonata-k204b.ly and piano-scarlatti-recovered); added tagline = ##f; preserved all notes, repeats, dynamics, pedal, tempi, and ornaments verbatim; kept upstream bar 40 typo `\tag mifi \fff` verbatim (ignored by both layout and midi tags).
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
  title  = "Sonata in F minor"
  opus   = "K.386"
  source = "https://ks15.imslp.org/files/imglnks/usimg/e/e8/IMSLP914821-PMLP535972-E4466_40-43-Scarlatti_-_Keyboard_Sonatas,_L.161-175.pdf"
  tagline = ##f
}

%
% Positions and shapes
%

slurShapeA = \shape #'((0 . 0) (0 . 0) (0 . 0.5) (0 . -1)) \etc
slurShapeB = \shape #'(
                        ((0 . -1.75) (0 . 1) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.4 . 0.5) (0.3 . 0.5) (0 . 0) (0 . 0))
                        ((0.3 . 0) (0.3 . 0.5) (0 . 0.5) (0 . 1.5))
                      ) \etc
slurShapeC = \shape #'(
                        ((0 . -1.5) (-1 . 1) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeD = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 2.75) (0 . 2.75) (0.2 . 2.75) (0.2 . 2.75))
                      ) \etc
slurShapeE = \shape #'((0 . -1) (-1 . 2) (0 . 0) (0 . 0)) \etc
slurShapeF = \shape #'((0 . 1) (-1 . -1.5) (0 . -2) (0 . 0)) \etc
slurShapeG = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0.7) (0 . 0.5) (0.5 . 0.2) (0 . 0.2))
                      ) \etc
slurShapeH = \shape #'((0 . 0) (0 . 0.5) (-3 . 1) (0 . 0)) \etc
slurShapeI = \shape #'((0.5 . 0) (0 . 0) (0 . 0.5) (0 . -1)) \etc
slurShapeJ = \shape #'(
                        ((0.5 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeK = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . -2) (0 . -2.5))
                      ) \etc
slurShapeL = \shape #'(
                        ((0 . 0.75) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . 1) (0 . -1))
                      ) \etc
slurShapeM = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0.5) (0 . 0.5) (0 . -0.5))
                      ) \etc
slurShapeN = \shape #'(
                        ((0 . 1) (0 . -1) (0 . -2) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeO = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.3 . 0) (0.3 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeP = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . 2) (0 . -1.5))
                      ) \etc

%
% Music
%

global = {
  \time 2/2
  \key f \minor
}

rightHand = \relative {
  \global
  \repeat volta 2 {
    f''4.-\slurShapeA ( c8  df f bf, df |
    c8 f af, c  bf df g, bf |
    af8 c f, af g bf e, g |
    f4) f'2 f4~ |
    f4 ef2 df4~\prall |
    df4 c2 bf4-\slurShapeB (~ |
    bf8 af g f  af g f e |
    f8 c' c, c'  c, bf' af g |
    
    \barNumberCheck 9
    f8 af g f  g bf af g |
    af8 c c, c'  c, bf' af g |
    \stemDown af8 c bf af  bf df c bf |
    c8 ef ef, ef'  ef, df' c bf |
    af8 c bf af  bf df c bf |
    c8 ef ef, ef'  ef, df' c bf |
    a8 c bf a  bf df c ef |
    df8 f f, f'  f, ef' d c |
    
    \barNumberCheck 17
    b8 d c b  c ef d f |
    ef8 g g, g'  g, f' ef d |
    c8 bf af g \stemNeutral f ef d c |
    g'4-.) r r2 |
    R1 |
    r8 g-\slurShapeD ( af a  bf b c d |
    ef8 b c d  ef e f fs |
    g8 ef! f! g  af a bf b |
    
    \barNumberCheck 25
    c8 bf! af g f ef d c |
    g8-.) r r4 r2 |
    R1 |
    r8 g( af a  bf b c d |
    ef8 b c d  ef e f fs |
    g8 ef! f! g  af a bf b |
    c8 g af! d,  ef c d b |
    c2) r8 d( g, f') |
    
    \barNumberCheck 33
    \appoggiatura { f8 } ef2 r8 d( g, f') |
    \appoggiatura { f8 } ef2 r8 d( g, f') |
    \appoggiatura { f8 } ef4( d8 c  b4) c8(\prall b16 c |
    d2 f,8) ef'( d c) |
    \appoggiatura { c8 } d2(  f,8) ef'( d c) |
    \appoggiatura { c8 } d2(  f,8) ef'-\slurShapeG ( d c |
    d8 f ef d  ef c d b |
    c8-.) c'4( g8  af c f, af |
    
    \barNumberCheck 41
    g8 c ef, g  f af d, f |
    ef8 g c, ef  d f b, d |
    c8 g af f  ef c' d, b' |
    c1->) |
  }
  \repeat volta 2 {
    r8 c-\slurShapeH ( df! d  ef e f g |
    af1~ |
    af8) g( f ef)  df-\slurShapeI (\prall c df ef |
    c8 af' c, ef)  df-\slurShapeJ (\prall c df ef |
    
    \barNumberCheck 49
    c8 af' ef g  f af df, f |
    ef8 af c, ef  df f bf, df |
    c4-.) \osp #'(-0.5 . 0) f2( g4 |
    af4-.) f2 ef4~ |
    ef4 df2\prall c4-\slurShapeL (~ |
    c8 ef df c  bf af g f |
    ef8 ef' ef, ef'  ef, df' c bf |
    a8 f' f, f'  f, ef' df c |
    
    \barNumberCheck 57
    df8 f bf, df  g, bf e, g |
    c,8 c' c, c'  bf af g f |
    c8 c' c, c'  bf af g f |
    c8 c' c, c'  bf af g f |
    c8-.) r r4 r2 |
    R1 |
    r8 c( df d  ef e f g |
    af8 e f g  af a bf b |
    
    \barNumberCheck 65
    c8 af! bf! c  df d ef e |
    f8 e f g  af a bf b |
    c4-.) r r2 |
    R1 |
    r8 c,,-\slurShapeM ( df d  ef e f g |
    af8 e f g  af a bf b |
    c8 af! bf! c  df d ef e |
    f8 e f g  af a bf b |
    
    \barNumberCheck 73
    c8 g e c  c' bf! af! g |
    bf8 af g f  af g f e |
    f2) r8 g( c, bf') |
    \appoggiatura { bf8 } af2  r8 g( c, bf') |
    \appoggiatura { bf8 } af2  r8 g( c, bf') |
    \appoggiatura { bf8 } af4( g8 f  e4) f8(\prall e16 f) |
    r8 g-\slurShapeO ( e c  bf af' g f |
    bf,) g'( e c  bf af' g f |
    
    \barNumberCheck 81
    bf,) g'-\slurShapeP ( e c  bf af' g f |
    g8 bf af g  af f g e |
    f8 af c, ef!  df f bf, df |
    c8 f af, c  bf df g, bf |
    af8 c f, af  g bf e, g |
    f8 c df f  af, f' g, e' |
    f1->) |
  }
}

leftHand = \relative {
  \global
  \clef bass
  \repeat volta 2 {
    R1*3 |
    f'4.( c8  df f bf, df |
    c8 f af, c  bf df g, bf |
    af8 c f, af g bf e, g |
    \addStaccato {
      f4) af, bf c |
      f,4 f' e c |
      
      \barNumberCheck 9
      df4 af bf c |
      f,4 f' e c |
      f4 c df ef! |
      af,4 af' g ef |
      f4 c df ef |
    }
    af,-. \osp #'(-1 . 0) af'2( gf4 |
    f4-.) ef-. df-. c-. |
    bf4-. bf'2( af4 |
    
    \barNumberCheck 17
    \addStaccato {
      g!) f ef d |
      c4 c' b g |
      af4 ef f af |
    }
    g,8-\slurShapeC ( g' af a  bf b c d |
    ef8 b c d  ef e f fs |
    g8) r g2( f4 |
    ef4-.) d-. c-. c-. |
    b4( c) af-. f-. |
    
    \barNumberCheck 25
    ef4-. c-. f-. af-. |
    g,8-\slurShapeE ( g' af a  bf b c d |
    ef8 b c d  ef e f fs |
    g8) r g2( f4 |
    ef4-.) d-. c-. c-. |
    b4( c) af-. f-. |
    ef4-. f-. g-. g,-. |
    c8-\slurShapeF ( c' af f b,2 |
    
    \barNumberCheck 33
    c8) c'( af f b,2 |
    c8) c'( af f b,2 |
    c4) f( g af) |
    g,8( g' d g, af2 |
    g8) g'( d g, af2 |
    g8) g'( d g, af2 |
    b4) c-. g'-. g,-. |
    c4-. ef'( f d |
    
    \barNumberCheck 41
    ef4 c d b |
    c4-.) ef,( af-.) d,-. |
    ef4-. f-. g-. g,-. |
    c,1-> |
  }
  \repeat volta 2 {
    c4 r r2 |
    \clef treble r8 c''( df! d ef e f g |
    af4-.) \osp #'(0.5 . 0) af( bf g |
    af4-.) \osp #'(0.5 . 0) af( bf g |
    
    \barNumberCheck 49
    af4-.) c,( df bf |
    c4-.) af4( bf g |
    af8-.) c'-\slurShapeK _( f, af  df, f ef g |
    c,8 ef df f bf, df c ef |
    af,8 c bf df  g, bf af c |
    \clef bass df,1 |
    ef2 gf |
    f4-.) ef-. df-. c-. |
    
    \barNumberCheck 57
    bf2 \osp #'(0.5 . 0) bf( |
    c,4-.) c'( df bf) |
    c,4-. c'( df bf) |
    c,4-. c'( df bf) |
    r8 c( df d  ef e f g |
    af8 e f g  af a bf b |
    c8-.) r c2( bf!4 |
    af4) g-. f-. f-. |
    
    \barNumberCheck 65
    e4( f) bf,-. bf-. |
    af4-. g-. f-. df( |
    \override Parentheses.font-size = #-3
    \parenthesize c8-.)\noBeam c'( df d  ef e f g |
    af8 e f g  af a bf b |
    c8-.) r c2( bf!4 |
    af4) g-. f-. f-. |
    e4( f) bf,-. bf-. |
    af4-. g-. f-. df( |
    
    \barNumberCheck 73
    c2.) e'4( |
    f4) af,-. bf-. c-. |
    f8-\slurShapeN ( f' df bf e,2 |
    f8) f'( df bf e,2 |
    f8) f'( df bf e,2 |
    f4) bf( c df) |
    c,,2( df-> |
    c2 df-> |
    
    \barNumberCheck 81
    c2 df-> |
    c4) df( c) c-. |
    f4-. af'( bf g |
    af4 f g e |
    f4) \osp #'(0.5 . 0) af,( bf g |
    af4-.) bf-. c-. c,-. |
    f1-> |
  }
}

dynamics = {
  \override DynamicTextSpanner.style = #'none
  \repeat volta 2 {
    s1\f |
    s4 s2.\p |
    s1 |
    s1-\tweak Y-offset #1 \f |
    s1*3 |
    s4 s8\p s\cresc s2 |
    
    \barNumberCheck 9
    s1 |
    s8\f s\p s2.\cresc |
    s1 |
    s8-\tweak Y-offset #-1.5 \f s-\tweak Y-offset #-1.5 \p
      s2.-\tweak Y-offset #-1 \cresc |
    s1 |
    s1\f |
    s1*2 |
    
    \barNumberCheck 17
    s1*3 |
    s8 s\p s2.\cresc |
    s1*4 |
    
    \barNumberCheck 25
    s1\f |
    \override DynamicLineSpanner.Y-offset = #-5
    s8 s\p s2.\cresc |
    s1*4 |
    s1-\tweak Y-offset #1 \f |
    s1 |
    
    \barNumberCheck 33
    s1*3 |
    \override DynamicLineSpanner.Y-offset = #0
    s2 s8 s4.\mf |
    s1*2 |
    s1\cresc |
    s8\f s-\tag layout \sf -\tag mifi \fff s2.-\tag midi \f |
    
    \barNumberCheck 41
    s1*4 |
  }
  \repeat volta 2 {
    s1\p\< |
    s8\! s8\< s2 s8 s\! |
    s1\f |
    s4 s2.\p |
    
    \barNumberCheck 49
    s1\cresc |
    s1 |
    s1\f |
    s1*5 |
    
    \barNumberCheck 57
    s1*4 |
    s8 s\p s2.\cresc |
    s1*3 |
    
    \barNumberCheck 65
    s1*2 |
    \override DynamicLineSpanner.Y-offset = #1
    s8\f s\p s2.\cresc |
    s1*5 |
    
    \barNumberCheck 73
    \override DynamicLineSpanner.Y-offset = #-4
    s1\f |
    s1*5 |
    \override DynamicLineSpanner.Y-offset = #0
    s8 s4.\p s2\cresc |
    s1 |
    
    \barNumberCheck 81
    s1 |
    s1\f |
    s1*5 |
  }
}

tempi = {
  \repeat volta 2 {
    \tempo "Presto" 2 = 126
    s1*40 |
    
    \barNumberCheck 41
    s1*2 |
    \set Score.tempoHideNote = ##t
    s4 \tempo 2 = 116 s \tempo 2 = 108 s \tempo 2 = 100 s |
    \tempo 2 = 92 s1 |
  }
  \repeat volta 2 {
    \tempo 2 = 126
    s1*4 |
    
    \barNumberCheck 49
    s1*32 |
    
    \barNumberCheck 81
    s1*5 |
    \tag layout { s1*2 | }
    \tag midi {
      \alternative {
        {
          s4 \tempo 2 = 116 s \tempo 2 = 108 s \tempo 2 = 100 s |
          \tempo 2 = 92 s1 |
        }
        {
          s4 \tempo 2 = 112 s \tempo 2 = 100 s \tempo 2 = 88 s |
          \tempo 2 = 60 s1 |
        }
      }
    }
  }
}

forceBreaks = {
  % page 1
  s1*4 \break
  s1*4 \break
  s1*4 \break
  s1*4 \break
  s1*4 \pageBreak
  
  % page 2
  s1*5 \break
  s1*5 \break
  s1*5 \break
  s1*4 \break
  s1*5 \pageBreak
  
  % page 3
  s1*5 \break
  s1*5 \break
  s1*5 \break
  s1*4 \break
  s1*4 \pageBreak
  
  % page 4
  s1*4 \break
  s1*4 \break
  \grace { s8 } s1*4 \break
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
