% Opuslin edition: standalone piece extracted from ksnortum/scarlatti-sonatas-k381-k390 (CC BY-SA 4.0)
% Source commit: e390fe6a01a68a002b5f8065c5cff87650beab16 (v0.1) — sonata-k381.ly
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
  title  = "Sonata in E major"
  opus   = "K.381"
  source = "https://s9.imslp.org/files/imglnks/usimg/7/75/IMSLP914935-PMLP534919-E4485_20-23-Scarlatti_-_Keyboard_Sonatas,_L.221-232.pdf"
  tagline = ##f
}

%
% Positions and shapes
%

slurShapeA = \shape #'(
                        ((0 . 0) (0 . 0) (3 . 0) (3 . 0))
                        ((0.3 . 0) (0.3 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeB = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.3 . 0.2) (0.3 . 0.2) (0 . 0) (0 . 0))
                      ) \etc
slurShapeC = \shape #'((0 . 0) (0 . 0) (0 . 0.3) (0 . 0.3)) \etc
slurShapeD = \shape #'((0 . -0.2) (0 . -0.2) (0 . 0) (0 . 0)) \etc
slurShapeE = \shape #'((0 . 0) (0 . 0) (1 . 1) (0 . -2)) \etc
slurShapeF = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0 . 0.2) (0 . 0.2) (0 . 0) (0 . 0))
                      ) \etc
slurShapeG = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.3 . 0.2) (0.3 . 0.2) (0 . 0) (0 . 0))
                      ) \etc
slurShapeH = \shape #'(
                        ((0 . -1) (-2 . 1) (0 . 0) (0 . 0))
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeI = \shape #'(
                        ((0 . 0) (0 . 0.5) (0 . 0) (0 . 0))
                        ((0.3 . 0) (0.3 . 0) (0 . 0.5) (0 . 0))
                      ) \etc
slurShapeJ = \shape #'(
                        ((0 . 0) (0 . 0) (0 . 0) (0 . 0))
                        ((0.3 . 0) (0.3 . 0) (0 . 0) (0 . 0))
                      ) \etc
slurShapeK = \shape #'((0 . 0) (0 . -2) (0 . 3) (0 . -2)) \etc

%
% Music
%

global = {
  \time 3/8
  \key e \major
}

rightHandUpper = \relative { 
  \repeat volta 2 {
    <e'' e'>4.-> |
    q16( ds' cs b a gs |
    fs16 e ds e fs ds) |
    <e e'>4.-> |
    q16-\slurShapeA ( ds' cs b a gs |
    fs16 e ds e fs ds |
    e16 ds cs b a gs |
    fs16 e ds e fs ds) |
    
    \barNumberCheck 9
    \appoggiatura { ds8 } e4. |
    gs'16( e b b' a fs |
    gs8 e) ds-. |
    gs16( e b b' a fs |
    gs8 e) ds-. |
    gs16-\slurShapeB ( e fs ds e cs |
    ds16 b cs fs e cs |
    ds8 b) as-. |
    
    \barNumberCheck 17
    ds16( b fs fs' e cs |
    ds8 b) as-. |
    b16( ds cs fs b, es |
    cs16 fs cs gs' cs, as' |
    cs,16 b' cs, as' cs, b') |
    as8.-\slurShapeC (\prall gs16 fs e! |
    <ds fs>4.)-\slurShapeD ( |
    <e gs>4.~ |
    
    \barNumberCheck 25
    \override Parentheses.font-size = #-3
    <\parenthesize e gs>8) cs'-. e,-. |
    ds16( cs b as b8-.) |
    <ds fs>4.-\slurShapeF ( |
    <e gs>4.~ |
    <\parenthesize e gs>8) cs'-. e,-. |
    b'16( as gs fs e ds |
    gs16 fs e ds cs b |
    as16 gs fs e ds cs |
    
    \barNumberCheck 33
    ds16 fs b, es cs fs |
    cs16 gs' cs, as' cs, b' |
    cs,16 as' cs, b' cs, as' |
    cs,16 b' cs, as' cs, b') |
    as8.(\prall gs16 fs8) |
    <as cs>8( <b ds> <cs e> |
    <b ds>8 cs16 b <as cs>8) |
    \hideNoteHead cs8( s4 |
    
    \barNumberCheck 41
    s4 \voiceOne cs16 fs) |
    fs4 gs16( as) |
    as4 \osp #'(0 . -2) b16( fs |
    \oneVoice gs16 e ds cs b as |
    b16 cs d e fs g) |
    <as, cs>8-\slurShapeG ( <b d> <cs e> |
    <b d>8 cs16 b <as cs>8) |
    \hideNoteHead \osp #'(-2 . 0) cs8( s4 |
    
    \barNumberCheck 49
    s4 \voiceOne cs16 fs) |
    fs4 g16( as) |
    as4 \osp #'(0 . -2) b16( fs |
    \oneVoice g16 e d cs b as) |
    b'4. |
    ds!4. |
    ds4. |
    ds16( cs b as gs fs |
    
    \barNumberCheck 57
    e16 ds cs b as cs) |
    b'4. |
    ds4. |
    ds4. |
    ds16( cs b as gs fs |
    e16 ds cs b as e' |
    ds16 cs b as gs fs |
    e16 ds cs b as cs |
    
    \barNumberCheck 65
    b4.) |
  }
  \repeat volta 2 {
    r8 fs''( ds) |
    r8 fs( ds) |
    r8 fs( ds) |
    r8 fs( ds |
    bs8 ds fs |
    a8 gs ds) |
    ds8( e4) |
    
    \barNumberCheck 73
    e8( g b, |
    as8 cs e |
    g8 fs cs) |
    cs8( d4) |
    b'8-\slurShapeI ( d fs, |
    es8 gs! b |
    d8 cs gs) |
    gs8( a4) |
    
    \barNumberCheck 81
    cs8( a fs) |
    fs8( gs4) |
    gs4. |
    gs4. |
    gs8( b gs) |
    gs8 ( fss4) |
    fss8( as cs |
    b8 gs4) |
    
    \barNumberCheck 89
    b8-\slurShapeI ( d fs, |
    es8 gs b |
    d8 cs gs) |
    gs8( a4) |
    cs8( a fs |
    ds8 fs a |
    cs8 a fs |
    gs8) e'-. cs-. |
    
    \barNumberCheck 97
    \addStaccato {
      a8 fs b |
      gs8 b gs |
      e8 cs a |
      fs8 b fs |
      gs8 b gs |
    }
    e8-. a-. cs(~ |
    cs8 b) fs-. |
    gs16-\slurShapeK ( e a fs b gs |
    
    \barNumberCheck 105
    cs16 a ds b e cs |
    fs16 ds b fs \staffDown ds[ b]) |
    \staffUp <ds' fs>8( <e gs> <fs a> |
    <e gs>8 fs16 e <ds fs>8) |
    \hideNoteHead \osp #'(-2 . 0) fs8( s4 |
    s4 \voiceOne fs16 b) |
    b4 cs16( ds) |
    ds4 \osp #'(0 . -1.5) e16( b |
    
    \barNumberCheck 113
    \oneVoice cs16 a gs fs e ds |
    e fs g a b c) |
    <ds, fs>8( <e g> <fs a> |
    <e g>8 fs16 e <ds fs>8) |
    \hideNoteHead \osp #'(-2 . 0) fs8( s4 |
    s4 \voiceOne fs16 b) |
    b4 c16( ds) |
    ds4 \osp #'(0 . -1) e16( b |
    
    \barNumberCheck 121
    \oneVoice c16 a g fs e ds) |
    e'4. |
    e4. |
    e4. |
    e16( ds cs b a gs |
    fs16 e ds e fs ds) |
    e'4. |
    e4. |
    
    \barNumberCheck 129
    e4. |
    e16( ds cs b a gs |
    fs16 e ds e fs ds |
    e16 ds cs b a gs |
    fs16 e ds e fs ds
    e4.) |
  }
}

rightHandLower = \relative {
  \repeat volta 2 {
    s4.*32 |
    
    \barNumberCheck 33
    s4.*7 |
    <as' cs>8 <b ds> <cs e> |
    
    \barNumberCheck 41
    \voiceFour <b ds>8 cs16 b as8 |
    % First beat, source does not have the rest
    g4\rest b8~ |
    b4. |
    s4.*4 |
    \oneVoice <as cs>8 <b d> <cs e> |
    
    \barNumberCheck 49
    \voiceFour <b d>8 cs16 b as8 |
    % First beat, source does not have the rest
    g4\rest b8~ |
    b4. |
    s4.*5 |
    
    \barNumberCheck 57
    s4.*8 |
    
    \barNumberCheck 65
    s4. |
  }
  \repeat volta 2 {
    s4.*7 |
    
    \barNumberCheck 73
    s4.*32 |
    
    \barNumberCheck 105
    s4. |
    s4 \oneVoice r8 |
    s4.*2 |
    <ds fs>8 <e gs> <fs a> |
    \voiceFour <e gs>8 fs16 e ds8 |
    b4\rest e8~ |
    e4. |
    
    \barNumberCheck 113
    s4.*4 |
    <ds fs>8 <e g> <fs a> |
    <e g>8 fs16 e ds8 |
    b4\rest e8~ |
    e4. |
    
    \barNumberCheck 121
    s4.*8 |
    
    \barNumberCheck 129
    s4.*6 |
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
    e,16( gs b e gs b |
    \addStaccato {
      \clef treble e8) fs gs
      a8 b b, |
    }
    \clef bass e,,16( gs b e gs b |
    \addStaccato {
      \clef treble e8) fs gs
      a8 b b, |
      \clef bass e, fs gs |
      a8 b b, |
    }
    
    \barNumberCheck 9
    e,4.-> |
    e''4( ds8) |
    e16( b e gs fs b, |
    e4 ds8) |
    e16( b e gs fs b, |
    \addStaccato {
      e8) ds cs |
      b8 as fs |
    }
    b16( fs b ds cs fs, |
    
    \barNumberCheck 17
    b4 as8) |
    \osp #'(-0.5 . 0) b16( fs b ds cs fs, |
    \addStaccato {
      b8) as gs |
      fs <es cs'>( <fs cs'> |
      <es cs'>8 <fs cs'> <es cs'>) |
    }
    \osp #'(0 . -2) fs,8_( fs'4) |
    r16 fs'16-\slurShapeE ( ds fs b, ds |
    gs,16 b e, gs cs, e |
    
    \barNumberCheck 25
    as,16 cs fs, gs as fs |
    b,4.) |
    r16 fs'''16( ds fs b, ds |
    gs,16 b e, gs cs, e |
    as,16 cs fs, gs as fs |
    \addStaccato {
      b8) cs ds |
      e8 fs gs |
      fs8 gs as |
      
      \barNumberCheck 33
      b8 gs as |
      es8 fs es |
      fs8 es fs |
      es8 fs es
    }
    \osp #'(0 . 3) fs8( fs,4) |
    r16 fs''( ds b gs' e |
    fs4 fs,8) |
    r16 fs'( ds b gs' e |
    
    \barNumberCheck 41
    fs4 fs,8) |
    r16 ds'( e ds e8) |
    r16 cs( ds cs ds8 |
    e8-.) fs-. fs,-. |
    b,4.-> |
    r16 fs''( d b g' e |
    fs4 fs,8) |
    r16 fs'( d b g' e |
    
    \barNumberCheck 49
    fs4 fs,8) |
    r16 ds'!( e ds e8) |
    r16 cs( d cs d8 |
    e8-.) fs-. fs,-. |
    \clef treble b16( b' fs b ds,! fs) |
    \clef bass \osp #'(1 . 0) b,,( b' fs b ds, fs) |
    b,,( b' fs b ds, fs |
    \addStaccato {
      <b, b'>8) cs' ds |
      
      \barNumberCheck 57
      e8 fs fs, |
    }
    \clef treble b'16( b' fs b ds, fs) |
    \clef bass \osp #'(1 . 0) b,,( b' fs b ds, fs) |
    b,,( b' fs b ds, fs |
    \addStaccato {
      <b, b'>8) cs' ds |
      e8 fs fs, |
      b8 cs ds |
      e8 fs fs, |
    }
    
    \barNumberCheck 65
    b,4.-> |
  }
  \repeat volta 2 {
    b''16-\slurShapeH ( fs' ds fs ds fs |
    b,16 fs' ds fs ds fs |
    a,16 fs' ds fs ds fs |
    a,16 fs' ds fs ds fs |
    gs,16 fs' ds fs ds fs |
    gs, fs' bs, fs' bs, fs' |
    gs,16 e' cs e cs e |
    
    \barNumberCheck 73
    g, e' b e b e |
    fs,16 e' cs e cs e |
    fs,16 e' as, e' as, e' |
    \clef treble b16) b'( fs b fs b |
    d,16 b' fs b fs b |
    cs,16 b' gs! b gs b |
    cs,16 b' es, b' es, b' |
    cs, a' fs a fs a |
    
    \barNumberCheck 81
    cs, a' fs a fs a |
    cs,16 b' gs b gs b |
    cs,16 b' gs b gs b |
    css,16 b' gs b gs b |
    css,16 b' gs b gs b |
    ds,16 ds' as ds as ds |
    ds,16 ds' as ds as ds |
    ds,16 b' gs b gs b |
    
    \barNumberCheck 89
    d,16 b' fs b fs b |
    cs,16 b' gs b gs b |
    cs,16 b' es, b' es, b' |
    cs,16 a' fs a fs a |
    cs,16 a' fs a fs a |
    b,16 a' fs a fs a |
    b,16 a' ds, a' ds, a' |
    e16) e'-\slurShapeJ _( cs e a, cs |
    
    \barNumberCheck 97
    fs,16 a ds, fs b, ds |
    e16 b' gs b e, gs |
    \clef bass cs,16 e a, cs fs, a |
    ds,16 fs b, b' ds, b' |
    e,16 b' gs b e, gs |
    cs,16 e a, cs fs, a |
    ds,16 fs b, b' ds, b' |
    \addStaccato {
      e,8) fs gs |
      
      \barNumberCheck 105
      a8 b cs |
    }
    b4-> s8 |
    \clef treble r16 b''( gs e cs' a |
    b4 b,8) |
    r16 b'( gs e cs' a |
    b4 b,8) |
    r16 gs'( a gs a8) |
    r16 fs( gs fs gs8 |
    
    \barNumberCheck 113
    a8 b-.) b,-. |
    \clef bass e,4. |
    \clef treble r16 b''( g e c' a |
    b4 b,8) |
    r16 b'( g e c' a |
    b4 b,8) |
    r16 gs'!( a gs a8) |
    r16 fs( g fs g8 |
    
    \barNumberCheck 121
    a8 b-.) b,-. |
    e16( e' b e gs,! b) |
    \clef bass \osp #'(1 . 0) e,,16( e' b e gs, b) |
    e,,16( e' b e gs, b |
    \addStaccato {
      e,8) fs gs |
      a8 b cs |
    }
    \clef treble e'16( e' b e gs, b) |
    \clef bass \osp #'(1 . 0) e,,16( e' b e gs, b) |
    
    \barNumberCheck 129
    e,,16( e' b e gs, b |
    \addStaccato {
      <e, e'>8) fs' gs |
      a8 b b, |
      <e, e'>8 fs gs |
      a8 b b, |
    }
    e4.-> |
  }
}

dynamics = {
  \override DynamicTextSpanner.style = #'none
  \repeat volta 2 {
    s4.\f |
    s4.*7 |
    
    \barNumberCheck 9
    s4. |
    s4.\p |
    s4.*3 |
    s4.\cresc |
    s4. |
    s4.\mf |
    
    \barNumberCheck 17
    s4.*3 |
    s4.\cresc |
    s4. |
    s4-\tweak Y-offset #-1.5 \f-\tweak Y-offset #-1 \> s16 s\! |
    s4.-\tweak Y-offset #-1.5 \p |
    s4.\cresc |
    
    \barNumberCheck 25
    s8 s4\f |
    s4-\tweak Y-offset #-1.5 \> s8\! |
    s4.\p |
    s4.\cresc |
    s8 s4-\tweak Y-offset #0.5 \f |
    s4.*3 |
    
    \barNumberCheck 33
    s8 s4\p\cresc |
    s4.*3 |
    s4\f\> s8\! |
    s4.\p |
    s4.*2 |
    
    \barNumberCheck 41
    s4 s8\< |
    s16 s\cresc s4 |
    s4 s8-\tweak Y-offset #1 \mf |
    s4.*2 |
    s4.\p |
    s4.*2 |
    
    \barNumberCheck 49
    s4 s8\< |
    s16 s\cresc s4 |
    s4 s8-\tweak Y-offset #0.5 \mf |
    s4. |
    s4.\f |
    s4.*3 |
    
    \barNumberCheck 57
    s4. |
    s4.\p |
    s4.\cresc |
    s4. |
    s4.\f |
    s4.*3 |
    
    \barNumberCheck 65
    s4. |
  }
  \repeat volta 2 {
    s4.-\tweak Y-offset #-1 \p |
    s4.*3 |
    s4\< s16 s\! |
    s4\> s16 s\! |
    s8\> s4\! |
    
    \barNumberCheck 73
    s4. |
    s4\< s16 s\! |
    s4\> s16 s\! |
    s8\> s4\! |
    s4.-\tweak Y-offset #-1 \mf |
    s4.*3 |
    
    \barNumberCheck 81
    \override DynamicLineSpanner.Y-offset = #1
    s4.\p |
    s4. |
    s4.\cresc |
    s4. |
    s4.\mf |
    s8\> s4\! |
    s4.\p |
    s4. |
    
    \barNumberCheck 89
    s4.\mf |
    s4\< s16 s\! |
    s4\> s16 s\! |
    s8\> s4\! |
    s4.\mf |
    s4.*2 |
    s4.\f |
    
    \barNumberCheck 97
    s4.*7 |
    \override DynamicLineSpanner.Y-offset = #0
    s4.\p\cresc |
    
    \barNumberCheck 105
    s4. |
    s4.\f |
    s4.\p |
    s4.*2 |
    s4 s16\< s\! |
    s4.\cresc |
    s4 s8\f |
    
    \barNumberCheck 113
    s4. |
    s4\> s16 s\! |
    s4.\p |
    s4.*2 |
    s4 s16\< s\! |
    s4.\cresc |
    s4. |
    
    \barNumberCheck 121
    s4. |
    \override DynamicLineSpanner.Y-offset = #1
    s4.\f |
    s4.*4 |
    s4.\p |
    s4.\cresc |
    
    \barNumberCheck 129
    s4. |
    s4.-\tweak Y-offset #-1.5 \f |
    s4.*4 |
  }
}

pedal = {
  \repeat volta 2 {
    s4.\sd |
    s4.\su |
    s4. |
    s4.\sd |
    s4.\su |
    s4.*3 |
    
    \barNumberCheck 9
    s4.*40 |
    
    \barNumberCheck 49
    s4.*4 |
    s4.\sd |
    s4.*2 |
    s16 s\su s4 |
    
    \barNumberCheck 57
    s4. |
    s4.\sd |
    s4.*2 |
    s16 s-\tweak Y-offset #-1 \su s4 |
    s4.*3 |
    
    \barNumberCheck 65
    s4. |
  }
  \repeat volta 2 {
    s4.*7 |
    
    \barNumberCheck 73
    s4.*48 |
    
    \barNumberCheck 121
    s4. |
    s4.\sd |
    s4.*2 |
    s16 s\su s4 |
    s4. |
    s4.\sd |
    s4. |
    
    \barNumberCheck 129
    s4. |
    s16 s\su s4 |
    s4.*4 |
  }
}

tempi = {
  \repeat volta 2 {
    \tempo "Allegro" 4. = 88
    s4.*56
    
    \barNumberCheck 57
    s4.*7 |
    \set Score.tempoHideNote = ##t
    \tempo 4. = 80 s8 \tempo 4. = 72 s \tempo 4. = 66 s |
    
    \barNumberCheck 65
    \tempo 4. = 60 s4. |
  }
  \repeat volta 2 {
    \tempo 4. = 88
    s4.*7 |
    
    \barNumberCheck 73
    s4.*56 |
    
    \barNumberCheck 129
    s4.*4 |
    \tag layout { s4.*2 | }
    \tag midi {
      \alternative {
        {
          \tempo 4. = 80 s8 \tempo 4. = 72 s \tempo 4. = 66 s |
          \tempo 4. = 60 s4. |
        }
        {
          \tempo 4. = 76 s8 \tempo 4. = 66 s \tempo 4. = 58 s |
          \tempo 4. = 40 s4. |
        }
      }
    }
  }
}

forceBreaks = {
  % page 1
  s4.*6 \break
  s4.*8 \break
  s4.*7 \break
  s4.*7 \break
  s4.*6 \pageBreak
  
  % page 2
  s4.*6 \break
  s4.*6 \break
  s4.*6 \break
  s4.*6 \break
  s4.*7 \pageBreak
  
  % page 3
  s4.*6 \break
  s4.*6 \break
  s4.*6 \break
  s4.*6 \break
  s4.*6 \break
  s4.*6 \pageBreak
  
  % page 4
  s4.*6 \break
  s4.*7 \break
  s4.*7 \break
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
