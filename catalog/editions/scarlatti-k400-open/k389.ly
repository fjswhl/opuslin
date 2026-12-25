% Opuslin edition: standalone piece extracted from ksnortum/scarlatti-sonatas-k381-k390 (CC BY-SA 4.0)
% Source commit: e390fe6a01a68a002b5f8065c5cff87650beab16 (v0.1) — sonata-k389.ly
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
  opus   = "K.389"
  source = "https://ks15.imslp.org/files/imglnks/usimg/8/88/IMSLP914766-PMLP476195-E4553_5-6-Scarlatti_-_Keyboard_Sonatas,_L.481-500.pdf"
  tagline = ##f
}

%
% Positions and shapes
%

slurShapeA = \shape #'(
                        ((0 . -1) (0 . 0) (0 . 0) (0 . 0.5))
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeB = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.3 . 0.2) (0.3 . 0.2) (0 . 0) (0 . 0))
                      ) \etc
slurShapeC = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . 1) (0 . 1.5))
                      ) \etc
slurShapeD = \shape #'((0.5 . 0) (0 . -1) (0 . -0.5) (0 . 0)) \etc
slurShapeE = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . 1) (0 . 1.75))
                      ) \etc
slurShapeF = \shape #'((0.5 . 0) (0 . -1) (0 . -0.5) (0 . 0)) \etc
slurShapeG = \shape #'((0 . 0) (0 . 0.5) (0 . 0.5) (0 . 0)) \etc
slurShapeH = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.3 . 2.7) (0.3 . 2.7) (0.3 . 2.7) (0.3 . 2.7))
                      ) \etc

moveTrillA = \tweak padding 0.25 \etc

%
% Music
%

global = {
  \time 3/4
  \key d \major
}

rightHand = \relative {
  \global
  \repeat volta 2 {
    d'8( d') d2 |
    fs,8( fs') fs2 |
    a,8( a') a2 |
    \osp #'(-1 . -1) d,8( d' cs d, cs g~ |
    g4) fs8(\prall e) d4 |
    d8( d') d2 |
    fs,8( fs') fs2 |
    a,8( a') a2 |
    
    \barNumberCheck 9
    \osp #'(-1 . -1) d,8( d' cs d, cs g~ |
    g4) fs8(\prall e) d4 |
    cs''8( d) d2 |
    ds,8( e) e2 |
    as8( b) \acciaccatura { a } g( fs e d) |
    cs4.(-\tag layout \prallprall -\tag midi \prall b8 a4) |
    a'8-. a( a,) a( fs d) |
    a''8-. a( a,) a( fs d) |
    
    \barNumberCheck 17
    a''8-. a( a,) a( fs d |
    a2.) |
    d''8( b d,-.)\noBeam cs'4( e8 |
    d8 b e,-.)\noBeam cs'4( e8 |
    d8 b d,-.)\noBeam cs'4( e8 |
    d8 b e,-.)\noBeam cs'4( e8 |
    d8 b d,-.)\noBeam cs'4( e8 |
    d8 b gs) d( b' d, |
    
    \barNumberCheck 25
    cs'8 a e) \osp #'(-1.5 . 0) cs( a' cs, |
    fs4-.) \afterGrace 15/16 b,2(\trill { a16 b } |
    a2.) |
    d'8( b d,-.)\noBeam cs'4( e8 |
    d8 b e,-.)\noBeam cs'4( e8 |
    d8 b d,-.)\noBeam cs'4( e8 |
    d8 b e,-.)\noBeam cs'4( e8 |
    d8 b d,-.)\noBeam cs'4( e8 |
    
    \barNumberCheck 33
    d8 b gs) d( b' d, |
    cs'8 a e) cs-\slurShapeA ( a' cs, |
    fs4-.) \osp #'(-0.5 . 0) \afterGrace 15/16 b,2(\trill { a16 b } |
    a8-.) gs'( a ds,4 e8 |
    fs,8 d'! \afterGrace 15/16 b2-\insideSlur \trill { a16 b } |
    a8-.) \osp #'(0 . -0.5) gs'( a ds,4 e8 |
    fs,8 d'! \afterGrace 15/16 b2-\insideSlur \trill { a16 b } |
    a2.) |
  }
  \repeat volta 2 {
    \barNumberCheck 41
    cs8( cs') cs2 |
    cs,8( cs') cs2 |
    cs,8\( cs' d, b' e, as |
    \grace { b16( } b8.)\trill as32 b\) \appoggiatura { b8 } cs2 |
    cs,8( cs') cs2 |
    cs,8( cs') cs2 |
    cs,8( cs') cs4.(\trill b16 cs |
    d8 a fs d) d'( cs |
    
    \barNumberCheck 49
    as8 b fs g ds e |
    as8 b) \acciaccatura { a } g-\slurShapeG ( fs e d |
    cs4.-\insideSlur -\tag layout \prallprall -\tag midi \prall b8 a4) |
    a'8-. a( a,) a( fs d) |
    a''8-. a( a,) a( fs d) |
    a''8-. a( a,) a( fs d |
    a2.) |
    \osp #'(0 . 2.5) g''8( e g,-.)\noBeam \osp #'(0 . 2.5) fs'4( a8 |
    
    \barNumberCheck 57
    g8 e a,-.)\noBeam \osp #'(0 . 2.5) fs'4( a8 |
    g8 e g,-.)\noBeam \osp #'(0 . 2.5) fs'4( a8 |
    g8 e a,-.)\noBeam fs'4-\slurShapeC ( a8 |
    g8 e g,-.)\noBeam fs'4( a8 |
    g8 e cs) \osp #'(-1 . 0) a( g' a, |
    fs'8 a, a' d, d' d, |
    b'4-.) \afterGrace 15/16 e,2-\slurShapeD (\trill { d16 e } |
    d2.) |
    
    \barNumberCheck 65
    \osp #'(0 . 2.5) g8( e g,-.)\noBeam fs'4-\slurShapeE ( a8 |
    g8 e a,-.)\noBeam \osp #'(0 . 2.5) fs'4( a8 |
    g8 e g,-.)\noBeam \osp #'(0 . 2.5) fs'4( a8 |
    g8 e a,-.)\noBeam \osp #'(0 . 2.5) fs'4( a8 |
    g8 e g,-.)\noBeam fs'4( a8 |
    g8 e cs) a( g' a, |
    fs'8 a, a' d, d' d, |
    b'4-.) \afterGrace 15/16 e,2-\slurShapeF (\trill { d16 e } |
    
    \barNumberCheck 73
    d8-.) \osp #'(0 . -0.5) cs'( d gs,4 a8 |
    b,8 g'! \afterGrace 15/16 e2-\insideSlur \moveTrillA \trill { d16 e } |
    d8-.) cs'( d cs,4 d8 |
    b16 a g8) fs4\( \grace { e16( } \afterGrace 15/16 e4)\trill { d32 e } |
    d2.\) |
  }
}

leftHand = \relative {
  \global
  \clef bass
  \repeat volta 2 {
    d,2( d'4) |
    d,2( d'4) |
    d,2( d'4) |
    \osp #'(-2.5 . 0) g4_( a a, |
    % Source has only a half note (no dot)
    d,2.) |
    d2( d'4) |
    d,2( d'4) |
    d,2( d'4) |
    
    \barNumberCheck 9
    \osp #'(-2.5 . 0) g4_( a a, |
    d,2.) |
    d'4( e fs |
    g2 g,4) |
    g'2_( g,4 |
    a2.) |
    a4. a'8( fs d |
    a4.) a'8( fs d |
    
    \barNumberCheck 17
    a4.) a'8( fs d |
    a,2.) |
    r4 \clef treble b'''( a |
    gs4 b a |
    gs4 b a |
    gs4 b a |
    gs4 b a |
    gs4) e( gs |
    
    \barNumberCheck 25
    a4) \clef bass cs,( a |
    d,4 e e, |
    a2.) |
    r4 \clef treble b''( a |
    gs4 b a |
    gs4 b a |
    gs4 b a |
    gs4 b a |
    
    \barNumberCheck 33
    gs4) e( gs |
    a4) \clef bass cs,-\slurShapeB ( a |
    d,4 e e,) |
    a'4( b cs |
    d4 e) e,-. |
    a,4( b cs |
    d4 e) e,-. |
    a2. |
  }
  \repeat volta 2 {
    \barNumberCheck 41
    <a' e'>4 q q |
    <g! e'>4 q q |
    <fs e'>4( <fs d'> <fs cs'> |
    <fs b d>4) <fs cs'>2 |
    <fs e'>4 q q |
    <g e'>4 q q |
    <a e'>4 q q |
    <d, d'>4_( e fs |
    
    \barNumberCheck 49
    g2 g,4) |
    g'2_( g,4 |
    a2.) |
    a4. a'8-\slurShapeH ( fs d |
    a4.) a'8( fs d |
    a4.) a'8( fs d) |
    a,2. |
    r4 e'''( d |
    
    \barNumberCheck 57
    cs4 e d |
    cs4 e d |
    cs4 e d |
    cs4 e d |
    cs4) a( cs |
    d4) fs,( d |
    g4 a a, |
    d,2.) |
    
    \barNumberCheck 65
    r4 e''( d |
    cs4 e d |
    cs4 e d |
    cs4 e d |
    cs4 e d |
    cs4) a( cs |
    d4) fs,( d |
    g4 a a,) |
    
    \barNumberCheck 73
    d'4( e fs |
    g4 a) a,-. |
    \osp #'(0 . -0.5) d,4( e fs |
    g4 a a, |
    d,2.) |
  }
}

dynamics = {
  \override DynamicTextSpanner.style = #'none
  \repeat volta 2 {
    s2.\f |
    s2.*4 |
    s2.\p |
    s2.*2 |
    
    \barNumberCheck 9
    s2.*3 |
    s2.\cresc |
    s2. |
    s2.\mf |
    s2.\p |
    s2.\cresc |
    
    \barNumberCheck 17
    s2. |
    s2.-\tweak Y-offset #-2 \f |
    s2.\mf |
    s2.*5 |
    
    \barNumberCheck 25
    s2.*3 |
    s2.\p |
    s2.*4 |
    
    \barNumberCheck 33
    s2.*2 |
    s4 \afterGrace 15/16 s2\< { s16 s\! } |
    s2.\f |
    s2. |
    s8 s\p s2 |
    s2.*2 |
  }
  \repeat volta 2 {
    \barNumberCheck 41
    s2.\p |
    s2.*2 |
    s4\< s4..\> s16\! |
    s2.\p |
    s2. |
    s2.\cresc |
    s2\f\> s4\mf |
    
    \barNumberCheck 49
    s2.*3 |
    s2.\p |
    s2.\cresc |
    s2. |
    s2.-\tweak Y-offset #-1.5 \f |
    s2.\mf |
    
    \barNumberCheck 57
    s2.*8 |
    
    \barNumberCheck 65
    s2.\p |
    s2.*6 |
    s4 \afterGrace 15/16 s2\< { s16 s\! } |
    
    \barNumberCheck 73
    s2.\f |
    s2. |
    s8 s-\tweak Y-offset #-1 \p s2 |
    s2.*2 |
  }
}

tempi = {
  \repeat volta 2 {
    \tempo "Allegro" 4 = 160
    s2.*32 |
    
    \barNumberCheck 33
    s2.*6 |
    \set Score.tempoHideNote = ##t
    \tempo 4 = 144 s4 \tempo 4 = 132 s \tempo 4 = 120 s |
    \tempo 4 = 112 s2. |
  }
  \repeat volta 2 {
    \barNumberCheck 41
    \tempo 4 = 160
    s2.*32 |
    
    \barNumberCheck 73
    s2.*3 |
    \tag layout { s2.*2 | }
    \tag midi {
      \alternative {
        {
          \tempo 4 = 144 s4 \tempo 4 = 132 s \tempo 4 = 120 s |
          \tempo 4 = 112 s2. |
        }
        {
          \tempo 4 = 138 s4 \tempo 4 = 120 s \tempo 4 = 108 s |
          \tempo 4 = 80 s2. |
        }
      }
    }
  }
}

forceBreaks = {
  % page 1
  s2.*7 \break
  s2.*7 \break
  s2.*7 \break
  s2.*7 \break
  s2.*6 \break
  s2.*6 \pageBreak
  
  % page 2
  s2.*6 \break
  s2.*6 \break
  s2.*7 \break
  s2.*6 \break
  s2.*6 \break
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
