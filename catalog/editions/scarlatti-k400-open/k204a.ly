% Opuslin edition: standalone piece extracted from ksnortum/scarlatti-sonatas-k201-k210 (CC BY-SA 4.0)
% Source commit: b57dbba5a9818125e1ee949fbdd019270ff0e5da (v0.1) — sonata-k204a.ly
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
       (padding . 1)) % defaults: 1, 0.5
    
  system-system-spacing =
    #'((basic-distance . 8) 
       (minimum-distance . 4)
       (padding . 2)
       (stretchability . 60)) % defaults: 12, 8, 1, 60

  last-bottom-spacing = 
    #'((basic-distance . 6)
       (minimum-distance . 4)
       (padding . 3)
       (stretchability . 30)) % defaults 1, 0, 1, 30
    
  top-system-spacing.minimum-distance = #10
    
  #(set-paper-size "letter")

  two-sided = ##t
  inner-margin = 11\mm
  outer-margin = 9\mm
}

\layout {
  \context {
    \Score
    \omit BarNumber
    \override Slur.details.free-head-distance = #0.75
    \override PhrasingSlur.details.free-head-distance = #0.75
    \override Stem.details.beamed-lengths = #'(3.5 3.9)
  }
  \context {
    \Voice
    \override Tie.minimum-length = #2.5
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

pocoCrescMarkup = \markup \large \italic "poco cresc."
pocoCresc =
  #(make-music 'CrescendoEvent 'span-direction START 'span-type 'text
               'span-text pocoCrescMarkup)
  
crescWOMarkup = \markup \large \italic \whiteout \pad-markup #0.25 cresc.
crescWO =
  #(make-music 'CrescendoEvent 'span-direction START 'span-type 'text
               'span-text crescWOMarkup)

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
tupletNumberOn = \undo \omit TupletNumber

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

beamTriplets.38 = \set Timing.beamExceptions = \beamExceptions {
   8[ 8 8] | \tuplet 3/2 { 16[ 16 16]  16[ 16 16]  16[ 16 16] }
}
beamTriplets.22 = \set Timing.beamExceptions = \beamExceptions {
   8[ 8 8 8] 8[ 8 8 8] | \tuplet 3/2 { 8[ 8 8]  8[ 8 8]  8[ 8 8]  8[ 8 8] }
}

insideSlur = \tweak avoid-slur #'inside \etc

%
% Markup
%

trillFlatParen = \markup \teeny \concat { "(" \flat ")" }
rall = \markup \large \italic rall.
% --- end inlined globals.ily ---

% Needed because of a bug in articulate.ly, if a grace note is immediately
% after a time change
#(ly:expect-warning "bar check failed")

\header { 
  title  = "Sonata in F minor"
  opus   = "K.204a"
  source = "https://ks15.imslp.org/files/imglnks/usimg/a/ae/IMSLP914742-PMLP756996-E535557_91-94--F.Psi.I.48-04-_Sonate_Libro_IV.pdf"
  tagline = ##f
}

%
% Positions and shapes
%

moveTrillA = 
  \tweak X-offset #-1.75
  \tweak Y-offset #2.5
  \etc

%
% Music
%

global = {
  \time 2/2
  \key f \minor
  \set Staff.printKeyCancellation = ##f
}

rightHandUpper = \relative { 
  \repeat volta 2 {
    f''2. c8 af |
    f4 c r2 |
    r4 af' c2~ |
    c4 c f af |
    g4 e8 c bf2~ |
    bf4 bf'8 g \appoggiatura { f16 } e2~\trill |
    e4 c'8 af \appoggiatura { g16 } f2~\trill |
    f4 bf8 g \appoggiatura { f16 } e2\trill |
    
    \barNumberCheck 9
    r4 f\trill r f\trill |
    r4 f\trill r \voiceOne af\trill |
    \oneVoice r4 \voiceOne bf \oneVoice r \voiceOne c |
    \oneVoice r4 \voiceOne bf-\moveTrillA \trill \oneVoice r af\trill |
    g4 c~ c8 g e c |
    df1~\trill ^\trillFlatParen |
    df4 \grace { e16 f g } f4~\prall f8 e f g |
    af4 b~ b8 c g c, |
    
    \barNumberCheck 17
    df1~\trill |
    df4 \grace { e16 f g } f4~ f8 e f g |
    \bar "||"
    \time 3/8
    \appoggiatura { bf16 } af8 g f |
    d4 e8 |
    \appoggiatura { bf'16 } af8 g f |
    d4 e8 |
    f8 g af |
    \appoggiatura { bf16 } af8 g16 f ef! d |
    
    \barNumberCheck 25
    \appoggiatura { f16 } ef8 d c |
    a4 b8 |
    \appoggiatura { f'16 } ef8 d c |
    a4 b8 |
    c8 g' g, |
    \appoggiatura { bf!16 } af4.~ |
    af8 g c~ |
    c8 b d |
    
    \barNumberCheck 33
    ef8 f g |
    af8 b, c |
    d4 f8 |
    ef8 d c |
    c8 b c |
    d8 g g, | \break % remove
    \appoggiatura { bf!16 } af4.~ |
    af8 g c~ |
    
    \barNumberCheck 41
    c8 b d |
    ef8 f g |
    af8 b, c |
    d4 f8 |
    ef8 d c |
    c8 b c |
    d8 g g, |
    af4.\prall |
    
    \barNumberCheck 49
    g8 d' b |
    af4.\prall |
    g8 f' ef |
    <f, d'>8 <ef c'> <d b'> |
    <ef c'>8 <af f'> <g ef'> |
    <f d'>8 <ef c'> <d b'> |
    <ef c'>8 <af f'> <g ef'> |
    <f d'>8 <ef c'> <d b'> |
    
    \barNumberCheck 57
    \bar "||"
    \time 6/8
    \key c \major 
    r8 r c'  c d e |
    a,8 f' e  d c b |
    c2.~ |
    c4. \voiceOne <d f> |
    e4 g8 g4 g8 |
    g4 g8 g4 g8 |
    g4 g8 g4 g8 |
    \oneVoice e8 f g  g f e |
    
    \barNumberCheck 65
    d4\prall g8  b,8 g b |
    c8 a c  d b d |
    e8 d e  f d f |
    g8 f e  d e c |
    d4\prall g8 \voiceOne g4 g8 |
    g4 g8 g4 g8 |
    g4 g8 g4 g8 |
    \oneVoice <c, e>8 <d f> <e g>  <d f> <c e> <b d> |
    
    \barNumberCheck 73
    c4 g'8 \voiceOne g4 g8 |
    g4 g8 g4 g8 |
    g4 g8 g4 g8 |
    \oneVoice <c, e>8 <d f> <e g>  <d f> <c e> <b d> |
    c8 c' g  e c b |
    c8 c' g  e c b |
    c8 c g  e c b |
    c8 r8 r r4. |
    
    \barNumberCheck 81
    R2. |
    r8 r g''  c g c, |
    d2.\prall |
    e8 c' g  e c g |
    d2.\prall |
    c4 g''8  c g c, |
    d2.\prall |
    e8 c' g  e c g |
    
    \barNumberCheck 89
    d2.\prall |
    c8 g <c e>  q <g c> <e' g> |
    q8 <c e> <g' c>  q <e g> e' |
    c2.\prall |
  }
  \key f \minor
  \repeat volta 2 {
    r8 r \voiceOne g' g4 af8 |
    g4 af8 g4 af8 |
    \oneVoice \appoggiatura { <f af>16 } <e g>4.~ q4 q8 |
    f8\prall e f  <e g>4 <f af>8 |
    
    \barNumberCheck 97
    <e g>4 c'8  \voiceOne g4 af8 |
    g4 af8 g4 af8 |
    \oneVoice \appoggiatura { <f af> } <e g>4.~ q4 q8 |
    f8\prall e f  <e g>4 <f af>8 |
    \appoggiatura { q } <e g>4.~ q4 g8 |
    d'8 b af~ af4.~ |
    af4 f8 fs4 g8 |
    % First beat, first tie is missing in manuscript, but see measure 98
    d'8 b af~ af4.~ |
    
    \barNumberCheck 105
    af4 f8 fs4 g8 |
    d' bf! fs~ fs4 g8~ |
    g8 a fs  fs4 g8 |
    d'8 bf fs~  fs4 g8 |
    fs4. ef |
    d4. c |
    b4. af |
    g4.~ g8 a16 b c d | \break
    
    \barNumberCheck 113
    \bar "||"
    \time 3/8
    \appoggiatura { f16 } ef8 d c |
    a4 b8 |
    \appoggiatura { f'16 } ef8 d c |
    a4 b8 |
    c8 d16 e f g |
    \appoggiatura { bf!16 } af8 g f |
    d4 e8 |
    \appoggiatura { bf'16 } af8 g f |
    
    \barNumberCheck 121
    d4 e8 |
    f8 c' c, |
    df!4.\prall |
    c4 g'8~ |
    g8 af f |
    g8 c c, |
    df4.\prall |
    c4 g'8~ |
    
    \barNumberCheck 129
    g8 af f |
    g4 c8~ |
    c8 f, c' |
    df16 c bf af g f |
    e16 df c bf af g |
    c16 bf af g f ef! |
    \voiceDown df16 c bf af g f |
    c4.\prall |
    
    \barNumberCheck 137
    \staffUp \oneVoice R4. |
    r8 r c''' |
    f,8\prall e f |
    \appoggiatura { fs8 } g4. |
    r8 r c |
    f,8\prall e f |
    \appoggiatura { fs8 } g4 bf8 |
    af8 g f! |
    
    \barNumberCheck 145
    <g bf> <f af> <e g> |
    f4 r8 |
    f8\prall e f |
    g8 b c~ |
    c8 af g |
    f8\prall e f |
    \appoggiatura { fs8 } g4 bf8 |
    af8 g f! |
        
    \barNumberCheck 153
    <g bf> <f af> <e g> |
    f8 c' c, |
    df4.\prall |
    c8 g' e |
    df4.\prall |
    \voiceOne c8 bf' af |
    \oneVoice <bf, g'>8 <af f'> <g e'> |
    <af f'>8 <df bf'> <c af'> |
    
    \barNumberCheck 161
    <bf g'>8 <af f'> <g e'> |
    <af f'>8 <df bf'> <c af'> |
    <bf g'>8 <af f'> <g e'> |
    \bar "||"
    \time 6/8 
    \key f \major
    r8 r f'  f g a |
    d,8 bf' a  g f e |
    f2.~ |
    f4. <c g' bf> |
    <f a>4 c'8 <c, c'>4 <e c'>8 |
    
    \barNumberCheck 169
    <d c'>4 <f c'>8 <e c'>4 <g c>8 |
    <f c'>4 <a c>8 <g c>4 <bf c>8 |
    a8 bf c  c bf a |
    g4\prall c8  e, c e |
    f8 d f  g e g |
    a8 f a  bf g bf |
    c8 bf a  g a f |
    g4\prall c8 <c, c'>4 <e c'>8 |
    
    \barNumberCheck 177
    <d c'>4 <f c'>8 <e c'>4 <g c>8 |
    <f c'>4 <a c>8 <g c>4 <bf c>8 |
    <f a>8 <g bf> <a c>  <g bf> <f a> <e g> |
    f4 c8 <c c'>4 <e c'>8 |
    <d c'>4 <f c'>8 <e c'>4 <g c>8 |
    <f c'>4 <a c>8 <g c>4 <bf c>8 |
    <f a>8 <g bf> <a c>  <g bf> <f a> <e g> |
    f8 c' a  f c a |
    
    \barNumberCheck 185
    f4 f'8 g4.\prall |
    f8 c' a  f c a |
    f4 f'8 g4.\prall |
    f8 g4\prall f8 g,4\prall |
    f8 g,4\prall f8 g''4\prall | 
    f8 g,4\prall f8 g,4\prall |
    f4 c'''8~  c a f |
    d8. e16 f g g4.\prall |
    
    \barNumberCheck 193
    f8 g4\prall f8 g,4\prall |
    f8 g,4\prall f8 g''4\prall | 
    f8 g,4\prall f8 g,4\prall |
    f4 c'''8~  c a f |
    d8. e16 f g g4.\prall |
    f4 c'8~  c a f |
    d8. e16 f g g4.\prall |
    f8. a16( g f  e d c bf a g |
    
    \barNumberCheck 201
    \voiceOne f16 e d \voiceDown c bf a) g4.\prall |
    f2. |
  }
}

rightHandLower = \relative {
  \repeat volta 2 {
    s1*8 |
    
    \barNumberCheck 9
    s1 |
    s2. \voiceFour f''4 |
    s4 g\trill s af\trill |
    s4 <e g> s2 |
    s1*4 |
    
    \barNumberCheck 17
    s1*2 |
    \time 3/8
    \grace { s16 } s4.*6 |
    
    \barNumberCheck 25
    s4.*32 |
    
    \barNumberCheck 57
    \time 6/8
    \key c \major 
    s2.*3 |
    s4. g, |
    <g c>4. g4 b8 |
    a4 c8 b4 d8 |
    c4 e8 d4 f8 |
    s2. |
    
    \barNumberCheck 65
    s2.*4 |
    s4. g,4 b8 |
    a4 c8 b4 d8 |
    c4 e8 d4 f8 |
    s2. |
    
    \barNumberCheck 73
    s4. g,4 b8 |
    a4 c8 b4 d8 |
    c4 e8 d4 f8 |
    s2.*5 |
    
    \barNumberCheck 81
    s2.*8 |
    
    \barNumberCheck 89
    s2.*4 |
  }
  \key f \minor
  \repeat volta 2 {
    s4 e8  e c f |
    e c f  e c f |
    s2.*2 |
    
    \barNumberCheck 97
    s4. e8 c f |
    e8 c f  e c f |
    s2.*6 |
    
    \barNumberCheck 105
    s2.*8 |
    
    \barNumberCheck 113
    \time 3/8
    \grace { s16 } s4.*40 |
    
    \barNumberCheck 153
    s4.*5
    c4. |
    s4.*2 |
    
    \barNumberCheck 161
    s4.*3 |
    \time 6/8
    \key f \major
    s2.*5 |
    
    \barNumberCheck 169
    s2.*32 |
    
    \barNumberCheck 201
    s2.*2 |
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

leftHandUpper = \relative {
  \repeat volta 2 {
    s1*16 |
    
    \barNumberCheck 17
    s1*2 |
    \time 3/8
    \grace { s16 } s4.*6 |
    
    \barNumberCheck 25
    s4.*32 |

    \barNumberCheck 57
    \time 6/8
    \key c \major 
    s2.*8 |
    
    \barNumberCheck 65
    s2.*4 |
    s4. \voiceThree e8 c e |
    f8 d f  g e g |
    a8 f a  b g b |
    s2. |
    
    \barNumberCheck 73
    s4. e,8 c e |
    f8 d f  g e g |
    a8 f a  b g b |
    s2.*5 |
    
    \barNumberCheck 81
    s2.*8 |
    
    \barNumberCheck 89
    s2.*4 |
  }
  \key f\minor
  \repeat volta 2 {
    s2.*4 |
    
    \barNumberCheck 97
    s2.*16 |
    
    \barNumberCheck 113
    \time 3/8
    \grace { s16 } s4.*8 |
    
    \barNumberCheck 121
    s4.*3 |
    e8 c c'~ |
    c8 bf4 |
    c4 s8 |
    s4. |
    e,8 c c'~ |
    
    \barNumberCheck 129
    c8 bf4 |
    s4.*7 |
    
    \barNumberCheck 137
    s4.*24 |
    
    \barNumberCheck 161
    s4.*3
    \time 6/8
    \key f \major
    s2.*5 |
    
    \barNumberCheck 169
    s2.*7 |
    s4. a,8 f a |
    
    \barNumberCheck 177
    bf8 g bf  c a c |
    d8 bf d  e c e |
    f4 s8 s4. |
    s4. a,8 f a |
    bf8 g bf  c a c |
    d8 bf d  e c e |
    f4 s8 s4. |
    s2. |
    
    \barNumberCheck 185
    s2.*16 |
    
    \barNumberCheck 201
    s2.*2 |
  }
}

leftHandLower = \relative {
  \repeat volta 2 {
    R1 |
    r2 af4 f |
    f'2. c8 af |
    f4 c af f |
    c'2 \clef treble g''4 e8 c |
    bf2. bf'8 g |
    af2. df8 bf |
    g2. bf8 g |
    
    \barNumberCheck 9
    af4 c8 af  f4 af8 f |
    df4 af'8 f  c4 af'8 f |
    bf,4 g'8 e  af,4 \clef bass f'8 c |
    g4 e'8 bf  f4 f'8 c |
    c,2 \clef treble c'' |
    f,4 c' \appoggiatura { c16 } bf4 af8 g |
    af4 bf af g |
    f2 c |
    
    \barNumberCheck 17
    f4 c' \appoggiatura { c16 } bf4 af8 g |
    af4 bf af g |
    \time 3/8
    \grace { s16 } f8 g af |
    bf8 g c |
    f,8 g af |
    bf8 g c |
    af8 g f |
    g8 a b |
    
    \barNumberCheck 25
    c, d ef |
    f8 d g |
    c, d ef |
    f8 d g |
    c,4 r8 |
    r8 \clef bass <f, f'> <d d'> |
    <b b'>8 <g g'> <af af'> |
    <f f'>8 <d d'> <b b'> |
    
    \barNumberCheck 33
    <c c'>8 <d d'> <ef ef'> |
    <f f'>8 < g g'> < af af'> |
    <g g'>8 <a a'> <b b'> |
    <c c'>8 <d d'> <ef ef'> |
    <f f'>8 <g g'> <af af'> |
    <g g'>4 r8 |
    r8 <f f'> <d d'> |
    <b b'>8 <g g'> <af af'> |
    
    \barNumberCheck 41
    <f f'>8 <d d'> <b b'> |
    <c c'>8 <d d'> <ef ef'> |
    <f f'>8 < g g'> < af af'> |
    <g g'>8 <a a'> <b b'> |
    <c c'>8 <d d'> <ef ef'> |
    <f f'>8 <g g'> <af af'> |
    <g g'>4. |
    r8 f'16 ef d c |
    
    \barNumberCheck 49
    b8 g4~ |
    g8 f'16 ef d c |
    b8 g c |
    f,8 g f |
    ef8 d c |
    f8 g f |
    ef8 d c |
    f8 g g, |
    
    \barNumberCheck 57
    \time 6/8
    \key c \major
    c4. e |
    f4. g |
    r8 r c  c d e |
    a,8 f' e  d c b |
    c4. e,8 c e |
    f8 d f  g e g |
    a8 f a  b g b |
    c4 d8 e4 f8 |
    
    \barNumberCheck 65
    g4. g,4 g'8 |
    a,4 g'8 b,4 g'8 |
    c,4 g'8 d4 g8 |
    e4. f |
    g4. \voiceTwo e,, |
    f4. g |
    a4. b |
    \oneVoice c'4 f,8 g4 g,8 |
    
    \barNumberCheck 73
    c4. \voiceTwo e, |
    f4. g |
    a4. b |
    \oneVoice c'4 f,8 g4 g,8 |
    <c, c'>4.~ q4 <g' g'>8 |
    <c, c'>4.~ q4 <g' g'>8 |
    <c, c'>4. r |
    r8 c'' g  e c b |
    
    \barNumberCheck 81
    c8 c g  e c b |
    c4.~ c4 e'8 |
    f4. g |
    c,4.~ c4 e8 |
    f4. g |
    c,4.~ c4 e8 |
    f4. g |
    c,4.~ c4 e8 |
    
    \barNumberCheck 89
    f4. g |
    <c,, c'>4. q |
    q4. q |
    q2. |
  }
  \key f \minor
  \repeat volta 2 {
    q4. r |
    R2. |
    r8 r \clef treble <c'' bf'> q4 q8 |
    <c af'>4 q8 <c g'>4 <c f>8 |
    
    \barNumberCheck 97
    c4 r8 r4. |
    R2. |
    r8 r <c bf'> q4 q8 |
    <c af'>4 q8 <c g'>4 <c f>8 |
    <c e g>4 q8 q4 q8 |
    <b f' g>4 q8 q4 q8 |
    <c f g>4 q8 q4 q8 |
    <b f' g>4 q8 q4 q8 |
    
    \barNumberCheck 105
    <c f g>4 q8 <c e g>4 q8 |
    <bf! d g>4 q8 q4 q8 |
    <a cs e g>4 q8 q4 q8 |
    <bf d g>4 q8 q4 q8 |
    \clef bass <a c! d fs>4 q8 <g c ef>4 q8 |
    <fs c' d>4 q8 <ef g c>4 q8 |
    <d f g b>4 q8 <c f af>4 q8 |
    <b d f g>4 q8 q4 q8 |
    
    \barNumberCheck 113
    \time 3/8
    \grace { s16 } \clef treble c'8 d ef |
    f8 d g |
    c,8 d ef |
    f8 d g |
    c,8 d e |
    f g af |
    bf g c |
    f,8 g af |
    
    \barNumberCheck 121
    bf8 g c |
    f,4. |
    r8 bf16 af g f |
    \voiceTwo s8 c4 |
    df4. |
    c4 \oneVoice r8 |
    r8 bf'16 af g f |
    \voiceTwo s8 c4 |
    
    \barNumberCheck 129
    df4. |
    \oneVoice c8 c'16 bf a g |
    f,8 f'16 ef df c |
    \clef bass <bf, bf'>4. |
    <c c'>4. |
    <f, f'>4. |
    \voiceTwo bf4. |
    c,4. |
    
    \barNumberCheck 137
    \oneVoice <c' c'>8 <d d'> <e e'> |
    <f f'>8 <g g'> <af af'> |
    <df,! df'!>8 <c c'> <df df'> |
    <c c'>8 <d d'> <e e'> |
    % Third beat, upper note is an a natural in the manuscript, but this is
    % probably a mistake
    <f f'>8 <g g'> <af af'> |
    <df,! df'!>8 <c c'> <df df'> |
    <c c'>8 <d d'> <e e'> |
    f8 g af |
    
    \barNumberCheck 145
    bf8 c c, |
    <f f'>8 <g g'> <af af'> |
    <df,! df'!>8 <c c'> <df df'> |
    <c c'>8 <d d'> <e e'> |
    <f f'>8 <g g'> <af af'> |
    <df,! df'!>8 <c c'> <df df'> |
    <c c'>8 <d d'> <e e'> |
    f8 g af |
    
    \barNumberCheck 153
    bf8 c c, |
    <f, f'>4. |
    \clef treble r8 bf''16 af g f |
    e8 c4 |
    r8 bf'16 af g f |
    e8 c f |
    \clef bass bf,8 c bf |
    af8 g f |
    
    \barNumberCheck 161
    bf8 c bf |
    af8 g f |
    bf8 c c, |
    \time 6/8
    \key f \major
    f4. a |
    bf4. c |
    r8 r \clef treble f  f g a |
    d, bf' a  g f e |
    f4. \clef bass a,8 f a |
    
    \barNumberCheck 169
    bf8 g bf  c a c |
    d8 bf d  e c e |
    \clef treble f4 g8 a4 bf8 |
    c4. c,4 c'8 |
    d,4 c'8 e,4 c'8 |
    f,4 c'8 g4 c8 |
    a4. bf |
    c4. \clef bass \voiceTwo a,,4. |
    
    \barNumberCheck 177
    bf4. c |
    d4. e |
    f4 \oneVoice bf8 c4 c,8 |
    f4. \voiceTwo a,4. |
    bf4. c |
    d4. e |
    f4 \oneVoice bf8 c4 c,8 |
    <f, f'>2. |
    
    \barNumberCheck 185
    f'4 f8 c'4 c,8 |
    <f, f'>2. |
    f'4 f8 c'4 c,8 |
    f,4 c'8 f,4 c'8 |
    f,4 c'8 f,4 c'8 |
    f,4 c'8 f,4 c'8 |
    f,4. a |
    bf4. c |
    
    \barNumberCheck 193
    f,4 c'8 f,4 c'8 |
    f,4 c'8 f,4 c'8 |
    f,4 c'8 f,4 c'8 |
    f,4. a |
    bf4. c |
    f,4. a |
    bf4. c |
    f,4. a |
    
    \barNumberCheck 201
    bf4. \voiceTwo c |
    f,2. |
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

tempi = {
  \set Score.tempoHideNote = ##t
  \repeat volta 2 {
    \tempo "Allegro" 2 = 100
    s1*16 |
    
    \barNumberCheck 17
    s1 |
    \tempo 2 = 92 s2 \tempo 2 = 84 s |
    \tempo "Allegro" 4. = 80
    \time 3/8
    \grace { s16 } s4.*6 |
    
    \barNumberCheck 25
    s4.*24 |
    
    \barNumberCheck 49
    s4.*8 |
    
    \barNumberCheck 57
    \tempo "Allegrissimo" 4. = 108
    \time 6/8
    \key c \major 
    s2.*32 |
    
    \barNumberCheck 89
    s2.*4 |
  }
  \repeat volta 2 {
    \tempo 4. = 108
    s2.*4 |
    
    \barNumberCheck 97
    s2.*16 |
    
    \barNumberCheck 113
    \tempo "(Allegro)" 4. = 80
    \time 3/8
    \grace { s16 } s4.*48 |
    
    \barNumberCheck 161
    s4.*3 |
    \tempo "(Allegrissimo)" 4. = 108
    \time 6/8
    s2.*5 |
    
    \barNumberCheck 169
    s2.*32 |
    
    \barNumberCheck 201
    \tag layout { s2.*2 }
    \tag midi {
      \alternative {
        {
          \tempo 4. = 100 s4. \tempo 4. = 92 s |
          s2. |
        }
        {
          \tempo 4. = 96 s4. \tempo 4. = 84 s |
          \tempo 4. = 60 s2. |
        }
      }
    }
  }
}

forceBreaks = {
  % page 1
  s1*6 \break
  s1*6 \break
  s1*6 \break
  \grace { s16 } s4.*10 \break
  s4.*10 \pageBreak
  
  % page 2
  \grace { s 16 } s4.*10 \break
  s4.*8 \break
  s2.*6 \break
  s2.*7 \break
  s2.*7 \pageBreak
  
  % page 3
  s2.*8 \break
  s2.*8 \break
  s2.*7 \break
  s2.*7 \break
  s2.*6 \pageBreak
  
  % page 4
  \grace { s16 } s4.*10 \break
  s4.*10 \break
  s4.*10 \break
  \grace { s8 } s4.*11 \break
  s4.*10 \pageBreak
  
  % page 5
  s2.*6 \break
  s2.*6 \break
  s2.*6 \break
  s2.*7 \break
  s2.*7 \break
}

\score {
  \keepWithTag layout  
  \new PianoStaff \with {
    \override StaffGrouper.staff-staff-spacing = 
      #'((basic-distance . 9)
         (padding . 1))
  } <<
    \new Staff = "upper" \rightHand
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
    \new Staff = "upper" << \rightHand \tempi >>
    \new Staff = "lower" << \leftHand \tempi >>
  >>
  \midi {}
}
