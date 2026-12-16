% Ole Vedel Villumsen (2022) · IMSLP #821383
% https://imslp.org/wiki/Fantasia_in_C_major,_H.291_(Bach,_Carl_Philipp_Emanuel)#IMSLP821383
% CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/
% Edited by Opuslin for standalone playback and display.
% The original editorial notes follow as comments. Tempi for playback are editorial.
\version "2.26.0"
\language "deutsch"
#(set-global-staff-size 18.5)
\paper { ragged-last-bottom = ##f }
\header {
  title = "Fantasia in C major"
  subtitle = "Für Kenner und Liebhaber · Wq 61/6"
  composer = "Carl Philipp Emanuel Bach"
  opus = "H. 291"
  copyright = "Edited by Ole Vedel Villumsen · CC BY 4.0 · Adapted by Opuslin"
}
% \markup \column {
%   \wordwrap {
%     This retypeset by Ole V. Villumsen is licensed under the
%     Creative Commons Attribution 4.0 License.
%     To view a copy of the license,
%     visit http://creativecommons.org/licenses/by/4.0/.
%   }
%   \vspace #0.95
%   \wordwrap {
%     \bold "Sources"
%   }
%   \vspace #0.4
%   \wordwrap {
%     \italic { Primary source: }
%     Clavier-Sonaten und Freye Fantasien nebst einigen Rondos
%     fürs Fortepiano für Kenner und Liebhaber.
%     Sechste Sammlung.
%     Leipzig: im Verlage des Autors, 1787.
%     Scan from IMSLP.
%   }
%   \vspace #0.7
%   \wordwrap {
%     \italic { Supplementary source: }
%     Carl Philipp Emanuel Bach:
%     Die sechs Sammlungen von Sonaten, freien Fantasien und Rondos
%     für Kenner und Liebhaber
%     für Klavier.
%     Sechste Sammlung:
%     Zwei Sonaten, zwei Rondos und zwei Fantasien Wotq 61.
%     Breitkopf & Hertel, Wiesbaden, 1953, reprinted 1985.
%   }
%   \vspace #0.92
%   \wordwrap {
%     \bold "This edition"
%   }
%   \vspace #0.4
%   \wordwrap {
%     Bar 40:
%     In the first edition the a is set on the lower staff
%     and therefore with its own stem.
%   }
%   \vspace #0.4
%   \wordwrap {
%     In bar 56 the flat is given in the lower voice only,
%     and in bar 57 for the upper voice.
%     I took it to have effect for both voices in bar 56 too.
%   }
%   \vspace #0.87
%   \wordwrap {
%     Bar 62:
%     In the first edition the turn is set
%     closer to the first than to the second note,
%     so it just might have been meant for the note.
%     I opted to follow bar 68 even though the melody is different.
%   }
%   \vspace #0.7
%   \wordwrap {
%     Bar 69:
%     In the first edition the slur at the end of the bar
%     could alternatively be interpreted to begin on c’’.
%   }
%   \vspace #0.4
%   \wordwrap {
%     Bars 71 and 153:
%     I have adapted \italic { “(volti subito)” } from the first edition
%     where it says “volti subito” at the bottom of each right-hand page,
%     that is, before bars 49, 125 and 191.
%   }
%   \vspace #0.7
%   \wordwrap {
%     Bar 80:
%     The rest in the lower staff
%     was in the first half of the measure in the first edition.
%     I moved it to the second half
%     so that the two-part writing is consistent.
%   }
%   \vspace #0.7
%   \wordwrap {
%     Bar 112:
%     I have set only one quaver rest on the lower staff
%     where the first edition mistakenly had two.
%   }
%   \vspace #0.4
%   \wordwrap {
%     Bar 129:
%     In the first edition I could not determine the stem direction
%     (up or down) of the two g in the middle of the chords.
%     Like the Breitkopf edition
%     I opted to follow the a between them and set the stems downward.
%   }
%   \vspace #0.84
%   \wordwrap {
%     Bar 131, right hand:
%     In the Breitkopf edition
%     the turn is between the first two notes of the bar.
%   }
%   \vspace #0.4
%   \wordwrap {
%     Bars 133, 141, 142 and 143:
%     In both the first edition and the Breitkopf edition
%     \dynamic mf and \concat { \dynamic p , } respectively,
%     are given on the second quaver of the mentioned measures.
%     I considered it an inaccuracy
%     and moved them to the beginning of the measure.
%   }
%   \vspace #0.7
%   \wordwrap {
%     Bar 153:
%     I added the missing quaver rest
%     in the middle of the measure in the lowest voice.
%   }
%   \vspace #0.4
%   \wordwrap {
%     Bar 198:
%     In the first edition \dynamic f
%     is on the third note on the upper staff, the f’.
%     In the Breitkopf edition in the middle of the bar, on d’.
%   }
%   \vspace #0.72
%   \wordwrap {
%     Bar 216, the closing cadenza:
%     In the last system, lower staff, topmost part,
%     I have added a missing quaver rest after \concat { \dynamic f , }
%     before \concat { e \flat . }
%   }
%   \vspace #0.62
%   \wordwrap {
%     In both sources after the end of the Fantasia it says “Il Fine”.
%     I took it to signify the end of the collection rather than just the
%     end of the Fantasia, so I have omitted it here.
%   }
% }
%
%
global = {
  \accidentalStyle voice
  % Set \prall\turn above slurs
  % (must still be repeated inside << >> since new voices are instantiated)
  \override Voice.Script.avoid-slur = #'outside
}

mainKey = { \key c \major }

globalRh = {
  \global
  \clef treble
  \mainKey
}

globalLh = {
  \global
  \clef bass
  \override Stem.neutral-direction = #up
  \mainKey
}

% For Presto di molto without upbeat
prestoDiMoltoTime = {
  \time 2/4
}

% For Presto di molto with upbeat
prestoDiMoltoGlobal = {
  \prestoDiMoltoTime
  \partial 8
}

andanteGlobal = {
  \time 3/4
}


fantasia = \new PianoStaff <<
    \new Staff = upper {
      \globalRh

      % =========== Presto di molto =============
      \once \set Score.tempoHideNote = ##t
      \tempo "Presto di molto" 4 = 156
      \prestoDiMoltoGlobal
      \relative c' {
        c16 e | g8 g g g |
        << { g8. a16 g8 c |
             % If just doing h4-!, Lilypond sets the staccato wedge too
             % too close to the stem.
             h4-\tweak extra-offset #'(-0.6 . 0.4) \staccatissimo
             d-\tweak extra-offset #'(-0.6 . 0.4) \staccatissimo |
             \grace {
               \footnote "*"
                 #'(-1 . 3.5)
                 \markup \column {
                   \wordwrap {
                     * Approximate execution:
                     \score {
                       \layout {
                         indent = 0
                         \context {
                           \Staff
                           \remove "Time_signature_engraver"
                         }
                       }
                       \relative c' {
                         << { r32 d' e d c8 } \\ { f,8[ e] } >>
                       }
                     }
                   }
                   \line { (my interpretation of the Remarks in the
                     Breitkopf edition
                   }
                   \line { in turn taken from the
                     foreword of the Carl Krebs edition from 1895).
                   }
                 }
                 d16
               e
             }
             d8 c \oneVoice r c,16 e |
           }
          \\ { r4 r8 e |
               d4-\tweak extra-offset #'(0.6 . -0.4) \staccatissimo
               f-\tweak extra-offset #'(0.6 . -0.4) \staccatissimo |
               f8 e s4 |
             }
        >>
        g8 g g g | g8. a16 g8 g' | f e d c | h a g f | e d c h |
        a4-! r | d-! r | g,-! r8 g'16 h |
        d8 d d d | d8. e16 d8 g16 h | d4-! r | r r8 g,,,16 h |
        d8 d d d | d8. e16 d8 g | fis4-! a-! |
        \grace { a16 h } a8 g r g,16 h |
        d8 d d d | d8. e16 d8 d' | c h a f | fis e' d c | g a' g f? |
        \barNumberCheck #26
        e d' c b | a4-! r | <f' c a f>\arpeggio r | r r8 f,,16 a |
        c8 c c c | c2 | r8 c16 d c8 c | c2 | r8 c16 d c8 c | c4 r8 c16 d |

        \pageBreak

        c4 r8 c16 f |
        \barNumberCheck #37
        << { f4( e8) d | d4( c8) b | b8\trill a a\trill g |
             g\trill f \oneVoice r4 |
           }
          \\ { r8 <c' a> <b g> <a f> | r <a f> <g e> <f d> |
               <e c>4 <d b> | <c a> s |
             }
        >>
        \barNumberCheck #41
        << { \oneVoice r4 r8 \voiceOne c' | h? d c \oneVoice r |
             r4 r8 \voiceOne e | d f e\noBeam c,16 e |
           }
          \\ { s4. e8 d f e s | s4. c'8 | h d c s | }
        >>
        g8 e16 c g'8 a16 c | e8 c16 a e'8 s | s2*2 |
      }

      % =========== Andante =============
      \andanteGlobal
      \once \set Score.tempoHideNote = ##t
      \tempo "Andante" 4 = 78
      \relative c' {
        << { \oneVoice r4 r \voiceOne d' |

             \noBreak

             d( c) es8. a,16 |
             c4( b) r8 b | a8( g4 f es8) | \grace { d16 f } es4( d) d' |
             f( es) ~ es8 d | c4( b) e? ~ | e8. f16 g8 b, b b |
             \grace { a16 c } b4( a) fis' ~ | fis8. g16 a8 c, c c |
           }
          \\ { s2 f,4 | g2 r8. es16 | d2 r4 | r8 es4 d c8 | c4 b f' |
               as g s | a g g ~ | g8. a16 b8 g g g | g4 f a ~ |
               a8. b16 c8 a a a |
             }
        >>
        b8 b'( a g d e?) | g( f4 c d8) | f( es4 d c8) |
        \barNumberCheck #62
        << { g8.*1/2 \hideNotes c_\turn \unHideNotes c16
             c4( b16\prall a b8) ~ b a16*2/3 g f f4 d'( |
             c <h? g> <a fis>) |
           }
          \\ { s2.*2 | s4 d, c | }
        >>
        << { \grace { g'16 h } a4 ( g) \oneVoice g' ~ |
             g8 <fis d>16( <e c>) \voiceOne d4.( c8\prall) ~ |
             c a( c h) \oneVoice d4 ~ | d8. e16 g!8 f4 e8 |
           }
           % Creating a delayed turn where the lower note of the turn uses
           % the accidental
           % https://lilypond.org/doc/v2.22/Documentation/notation/expressive-marks-attached-to-notes#articulations-and-ornamentations
           \new Voice {
             s2.*3 |
             s16.
             \once \set suggestAccidentals = ##t
             \once \override AccidentalSuggestion.outside-staff-priority
                               = ##f
             \once \override AccidentalSuggestion.avoid-slur = #'inside
             \once \override AccidentalSuggestion.font-size = -3
             \once \override AccidentalSuggestion.script-priority = -1
             \single \hideNotes
             cis\noBeam-\turn
             s16
           }
          \\ { d,2 r4 | s h'4. a8 ~ | a fis a g s4 | s2. | }
        >>
        d'4( c16\prall) h( c d) e( c h\prall a) |
        << { \hideNotes g8^( s \unHideNotes e'8 d c h) |
           }
          \\ { \voiceOne g8 fis ~ \voiceTwo fis2 | }
        >>
        \set Timing.measureLength = #1/2
        << { a4( gis) } \\ { h,2 }
        >>
        \unset Timing.measureLength
      }

      % Repaginated for this edition.

      % =========== Presto di molto =============
      \once \set Score.tempoHideNote = ##t
      \tempo "Presto di molto" 4 = 156
      \prestoDiMoltoTime
      \relative c' {
        R2 |
        <<
          { \oneVoice r8 gis'16 h \voiceOne e8 s | }
          \\ { s4 r8 e,16( gis!) | }
        >>
        << { r8 gis'16 h e8 h16 gis | } \\ { h,8 r r4 | } >>
        e8 s s4 | s2 |
        e,8 e e e |
        << {  e8. f16 e8 a | } \\ { r4 r8 c, | } >>
        << { gis'4-\tweak extra-offset #'(-0.6 . 0.4) \staccatissimo
             h-\tweak extra-offset #'(-0.6 . 0.4) \staccatissimo |
           }
          \\ { h,4-\tweak extra-offset #'(0.6 . -0.4) \staccatissimo
               d-\tweak extra-offset #'(0.6 . -0.4) \staccatissimo |
             }
        >>
        << { \grace { h'16 c } h8 a \oneVoice r8 a,16 c | }
          \\ { d8 c s4 | }
        >>
        e8 e e e | e8. f16 e8 e' | d c h f' | e d c g' | f e d a' |
        g f e c,16 e | g8 g g g |
        << { g8. a16 g8 c | } \\ { r4 r8 e, | } >>
        << { h'8-\tweak extra-offset #'(-0.6 . 0.4) \staccatissimo
             \oneVoice r r4 |
           }
           \\ { d,8-\tweak extra-offset #'(0.6 . -0.4) \staccatissimo
                s s4 | |
              }
        >>
        r4 r8 c16 e | g8 g g g | g8. a16 g8 e' | d-! r r f |
        << { \oneVoice e8-! r r \voiceOne g | f e d c | h a' g f |
             e d' c b | a c c c | c8. d16 c8 f | c f,16 a c8 c |
             c8. d16 c8 f |
             c-\tweak extra-offset #'(-0.6 . 0.4) \staccatissimo r8 r4 |
             r8 d, c b | a g' f es | d c' b a | gis f' e d |
           }
          \\ { s2 | r8 g,, f e | d c h a' | g f e d' | c b a g |
               a f' a, r | r a f c | a f' a, r | r4 r8 d | c b a g' |
               f es d c' | b a g f | e? r s4 |
             }
        >>
        cis''4-! r | <d, f,>8( <cis e,>) r4 | R2 |
        <f, d>8( <e cis>) r d16 f | a8 f16 d a'8 g16 b |
        d8 b16 g d'8 c,16 e | g8 e16 c g'8 f16 a | c8 a16 f c'8 s8 |
        \barNumberCheck #115
        s2 |

        \pageBreak

        << { s4 s8 es |
             d4-\tweak extra-offset #'(-0.6 . 0.4) \staccatissimo
             f-\tweak extra-offset #'(-0.6 . 0.4) \staccatissimo |
             \grace { f16 g } f8 es s4 |
           }
          \\ { s4 s8 g,8 |
               f4-\tweak extra-offset #'(0.6 . -0.4) \staccatissimo
               as-\tweak extra-offset #'(0.6 . -0.4) \staccatissimo |
               as8 g s4 |
             }
        >>
        s2 | s4 s8 <b' g>8 | <as f> <g es> <f d> <es! c> |
        <d b> <c as> <b! g> <as! f> | <g es>4-! r |
        R2 |
      }

      % =========== Larghetto sostenuto =============
      \once \set Score.tempoHideNote = ##t
      \tempo "Larghetto sostenuto" 4 = 66
      \relative c' {
        s2*6 |
        d8.\turn g16 fis( <e c>) <d h>( <c a>) | s2 |
        << { h'8 h h h | c h h a | d d e d |
             d16( c) c( h) <h g>8( <a fis>) |
           }
          \\ { r8 a( g fis) | e( d cis4) |
               <fis c?>8 <f h,> <e c> \change Staff = lower gis, |
               \change Staff = upper h'16 a a g s4 | |
             }
         \\ { s2 | g4 s | s2*2 | }
         \\ { s2 | s4 g8 g | s4 s8 h | s2 | }
        >>
        r4 r16 g( d h) | h( a) e'( d) g,8( fis\prall\turn) |
        % mf
        d''16( h) a( g) fis <e c> <d h> <c a> | s2 |
        << { h'8 e e( dis) | a' dis, fis( e) | }
          \\ { r8 <h g>( <a fis>4) | r8 <a fis>( <h g>4) | }
        >>
        \barNumberCheck #143
        << { h'4. a8 | g?( fis) e( dis) | }
          \\ { d?4( cis) | cis fis, | }
        >>
        h8 h h h | h h h h |
        << { \override Voice.Script.avoid-slur = #'outside
              eis4 eis | fis8 a, a( gis\prall\turn) |
           }
          \\ { h8 h h h | a fis fis eis | }
        >>
        cis'16 cis8 e?32 d cis16( his8) his16 |
        h? h8 d32 cis h16( ais8) ais16 |
        % f
        a?16 a8 a a a16 |
        << { s4 dis,16( fis) r c' ~ | <fis c>8. s16 s4 | }
          \\ { s4 s8 a, ~ | a8. es'16 ~ <c' es,>4^\fermata | }
        >>
      }

      % Repaginated for this edition.

      % =========== Presto di molto =============
      \once \set Score.tempoHideNote = ##t
      \tempo "Presto di molto" 4 = 156
      \prestoDiMoltoGlobal
      \relative c' {
        b16 d | f8 f f f |
        << { f8. g16 f8\noBeam b' |
             a4-\tweak extra-offset #'(-0.6 . 0.4) \staccatissimo
             c-\tweak extra-offset #'(-0.6 . 0.4) \staccatissimo |
             \grace { c16 d } c8 b r c,,16 e? |
           }
          \\ { s4. d'8 |
               c4-\tweak extra-offset #'(0.6 . -0.4) \staccatissimo
               es-\tweak extra-offset #'(0.6 . -0.4) \staccatissimo |
               es8 d s4 |
             }
        >>
        g,8 g g g |
        << { g8. a16 g8\noBeam c' |
             h?4-\tweak extra-offset #'(-0.6 . 0.4) \staccatissimo
             d-\tweak extra-offset #'(-0.6 . 0.4) \staccatissimo |
             \grace { d16 e } d8 c r e,,16 g |
           }
          \\ { s4. e'8 |
               d4-\tweak extra-offset #'(0.6 . -0.4) \staccatissimo
               f-\tweak extra-offset #'(0.6 . -0.4) \staccatissimo |
               f8 e s4 |
             }
        >>
        h8 h h h | h8. c16 h8 g'16 h, | a8 fis'16 a, g8 e'16 g, |
        fis8 d'16 fis, e8 c'16 e, | d8 h'16 d, c8 a'16 c, |
        << { h8 g'16 d h8 s | s g'16 h d8 s | s g16 e c8 s |
             s a16 cis e8 s | s a16 f d8 s | s h'16 f d8 s |
             s c'16 g e8 s | s d'16 a f8 s |
           }
          \\ { s4 r8 h,,16 d | f?8 s s c16 e | g8 s s cis,16 e |
               g8 s s d16 f | a8 s s d,16 f | h8 s s e,16 g |
               c8 s s f,16 a | d8 s s g,16 h |
             }
        >>
        <f'' d h g d>4-!\arpeggio r | r r8 c,,16 e |
        % Reprise
        g8 g g g |
        << { g8. a16 g8 c |
             h4-\tweak extra-offset #'(-0.6 . 0.4) \staccatissimo
             d-\tweak extra-offset #'(-0.6 . 0.4) \staccatissimo |
             \grace { d16 e } d8 c \oneVoice r c,16 e |
           }
          \\ { r4 r8 e |
               d4-\tweak extra-offset #'(0.6 . -0.4) \staccatissimo
               f-\tweak extra-offset #'(0.6 . -0.4) \staccatissimo |
               f8 e s4 |
             }
        >>
        g8 g g g | g8. a16 g8 g' | f e d c | h a g f | e d c h |
        a4-! r | d-! r | s2 | s4 r8 g,16 h |

        \pageBreak

        \barNumberCheck #191
        d8 d d d | g8. a16 g8 c | r f, f f | e8. f16 e8 a | r d, d d |
        c8. d16 c8 f | b,8. c16 b8 g'16 b, |
        a8 a'16 f d8 c | h? d'16 h g8 f' |
        e c'16 e, d8 h'16 d, | c8 a'16 c, h8 g'16 h, |
        a8 f'16 a, g8 e'16 g, | f8 d'16 f, e8 g16 e |
        c8 e e e | f8. g16 f8 fis | g8. a16 g8 gis | a8. h16 a8 h |
        c g' g g | g8. a16 g8 g16 c | e4-! r8 e,, |
        f4-! g-! |
        r8 e' e e | e8. f16 e8 e16 a | c4 s | s2 |
        \cadenzaOn % remainder set without bar lines
        r2 r8 as,,[ c es] as[ c es g] as[ c es des]
        \bar ""
        % highest note
        f[ b, des! g,] b![ des, f b,] des![ g,] b![ des,] f[ g, b des!]
        \bar ""
        % 1st edition has on 6 quavers over a semibreve in the left hand;
        % give the last quaver with the fermata more time to compensate.
        c r r4
        \bar ""
        r8 c''[( fis, es!] c[) es'!8*3\fermata]
        \bar ""
        s1*3
      }

      \bar "|."
    }

    \new Dynamics {

      % =========== Presto di molto =============
      s8 | s2 s4. s8\p | s2 | s4. s8\f | s2 | s4. s8\p | s2 | s4. s8\f |
      s2*3 | s4. s8\pp | s2*3 | s4. s8\f | s2 | s4. s8\p | s2 | s4. s8\f |
      s2 | s4. s8\p | s2 | s4. s8\f | s2*4 | s4. s8\p | s2*10 |
      s4. s8\f | s2*4 | s4. s8\p | s4. s8\f | s2*2 |

      % =========== Andante =============
      s2 s4\p | s2.*5 | s2 s4\f | s2. | s2\p s4\f | s2.*2 | s4. s8\p s4 |
      s2.*2 | s2 s4\f | s2. | s2 s4\p | s2. | s2 s4\f | s2.*2 |
      \barNumberCheck #70
      s2 s4\p | s2

      % =========== Presto di molto =============
      s4. s8\f | s2*5 | s4. s8\p | s2 | s4. s8\f | s2 | s4. s8\p | s2*3 |
      s4. s8\f | s2 | s4. s8\p | s2 | s4. s8\f | s2 | s4. s8\p | s2 |
      s4. s8\f | s2*7 | s4. s8\p | s2*3 | s4. s8\f | s2 | s4. s8\p | s2 |
      \barNumberCheck #110
      s4. s8\f | s4. s8\p | s4. s8\f | s4. s8\p | s4. s8\f | s2 |
      s4. s8\p | s2 | s4. s8\f | s2 | s4. s8\p | s2*4 |

      % =========== Larghetto sostenuto =============
      s2\p | s2*3 | s2\mf | s | s\p | s | s\mf | s2*3 | s2\f | s |
      s\mf | s | s\p| s\p | s\mf | s | s\p | s | s\f | s | s\p | s |
      s\f | s | s\p |

      % =========== Presto di molto =============
      s8\f | s2 | s4. s8\p | s2 | s4. s8\f | s2 | s4. s8\p | s2 |
      s4. s8\f |  s2*6 | s4. s8\p | s4. s8\f | s4. s8\p | s4. s8\f |
      s4. s8\p | s4. s8\f | s2*4 | s4. s8\p | s2 | s4. s8\f | s2 |
      s4. s8\p | s2 | s4. s8\f | s2*4 | s4. s8\p |
      % 1st edition page 30
      \barNumberCheck #191
      s2*7 | s8 s\f s4 | s2*9 |
      \barNumberCheck #208
      s8 s\pp s4 | s2 | s4. s8\f | s2 | s8 s\pp s4 | s2 | s4. s8\f | s2 |
      % remainder set without bar lines
      s2*5 s2\p s2*2 s8 s\f s4 s1 s\p s s\pp
    }

    \new Staff = lower {
      \globalLh

      % =========== Presto di molto =============
      \prestoDiMoltoGlobal
      \relative c {
        r8 | R2 | s2*3 | R2 | r4 r8 e' | d c h a | g f e d | c h a g |
        fis4-! r | <d' d,>-! r | <g, g,>-! r | R2*5 |
        r4 r8 h' | a4-! c-! | c8 h r4 | R2 | r4 r8 h | a g fis e |
        \barNumberCheck #24
        d c h a | g f? e d | c b a g | f4-! r | R2*3 |
        r8 <b'' g e> q q | q4 r | r8 <c a f> q q | q4 r |
        r8 <e b g> q r | r <f c a> q r | s2*3 |
        s4 r8 c,16 e | g8 g g g | g8. a16 g8 c,16 e |
        g8 g g g | g8. a16 g8 c,16 e | g8 e16 c g'8 r |
        << { \oneVoice r4 r8 \voiceOne f16 a |
             c8 a16 f c'8 a16 f | c'8 f, r4 |
           }
          \\ { s4. f,16 a | c8 a16 f c'8 a16 f | c'8 f, r4 | }
        >>
      }

      % =========== Andante =============
      \andanteGlobal
      \relative c {
        r4 r b | es2 r8. f16 | g2 d4 | es f f, | b,2 b''4 |
        << { s2 a?4 | } \\ { es2 fis4 | } >>
        g2 r4 |
        << { c,2. | } \\ { c,2. | } >>
        f'2 r4 | <d d,>2. |
        << { s2 b'4 | } \\ { g2. | } >>
        << { c2 b4 | } \\ { a4 as2 | } >>
        << { b4( as g) | } \\ { g4 f es | } >>
        << { s2 c'4 ~ c a s | }
          \\ { \oneVoice r4 r \voiceTwo e? | f2 \oneVoice r4 | }
        >>
        << { \oneVoice r4 \voiceOne <g d h> <a fis c> | }
           \\ { s4 g,( a) | }
        >>
        <h' h,>2. | c,4 d d, | g,2 r4 |
        << { h''4 h h | } \\ { gis4 gis gis | } >>
        << { a2. | } \\ { r8 a,4. c4 | } >>
        d2 dis4 | e2_\markup \italic { (volti subito) }
      }

      % =========== Presto di molto =============
      \prestoDiMoltoTime
      \relative c {
        r4 r8 e16 gis | h8 s s4 | s2 |
        << { s8 e, e e | e8. f16 e8 a16 c | }
          \\ { \oneVoice r8 \voiceTwo e,, e e | e8. f16 e8 r | }
        >>
        R2 | s2*2 | s4 r | R2 | r4 r8 c'' | h a gis d' | c h a e' |
        d c h f' | e d c r | R2 | s2*2 | R2*2 |
        r4 r8 c | h-! r r d | c-! r r4 | s2*11 |
        \barNumberCheck #106
        s4 r8 d,16 f | a8 a a a | a8. b16 a8 d,16 f | a8 a a a |
        a a, r d16 f | a8 f16 d a'8 r | r4 r8 c,16 e | g8 e16 c g'8 r |
        << { s4 r8 es16 g | b8 b b b | b8. c16 b8 s | }
          \\ { \oneVoice r4 \voiceTwo r8 es,,16 g |
               b8 b b b | b8. c16 b8 s |
             }
        >>
        s2
        << { s4 r8 es16 g | b8 b b b | b8. c16 b8 s | }
          \\ { s4 r8 es,,16 g | b8 b b b | b8. c16 b8 \oneVoice r |
             }
        >>
        R2*4 |
      }

      % =========== Larghetto sostenuto =============
      \relative c {
        << { \override Voice.Script.avoid-slur = #'outside
             <h'? g>8 q q q | <c a> <h g> h a\prall\turn |
             d d e d | d16( c) c( h) <h g>8( <a fis>\prall\turn) |
           }
          \\ { <d, g,>8 q q q | <d fis,> <d g,> <fis c>4 |
               <g h,>8 q <g c,> <g h,> | <fis a,> <g g,> d,4 |
             }
        >>
        << { \override Voice.Script.avoid-slur = #'outside
             h''8 h h h | \grace { h16 d } c8 h h( a\prall\turn) |
           }
          \\ { r8 <g e>( <a dis,> <g e>) | r8 <fis d?> <e c>4 | }
        >>
        <g h,>8 q c, c |
        << { \override Voice.Script.avoid-slur = #'outside
             <h' g>8( <a fis>\prall\turn) g4 | }
          \\ { d8 d, g g, | }
        >>
        s2*3 |
        a''8 h16( cis) d8 d, |
        % f
        <h h,>8 q q q | <c c,> <h h,> q <a a,> | h h c c |
        << { \override Voice.Script.avoid-slur = #'outside
              <h' g>8( <a fis>\prall\turn) g4 |
           }
          \\ { d8 d, g g, | }
        >>
        s2*2 |
        r8 <e''' gis,>_( ~ <e a,>4) | ais, h |
        % p
        \barNumberCheck #145
        r <eis gis,> | r <eis d> | cis d | his cis |
        r8 <fis a,> <fis gis,> q | r <eis gis,> <e fis,> q |
        r <dis fis,> <c? e,?> <c e,> |
        << { d'8\rest h16\rest c, ~ c4 | }
          \\ { dis,2 }
          \\ { g'8\rest a,_~ \voiceOne a4 | }
          \\ \\ { c16\rest fis,8._~ \voiceOne fis4 | }
        >>
        << { r8 a, ~ a16 \change Staff = upper \voiceTwo ges'' ~ ges8 | }
          \\ { r16 a,,,8.
               r8_\markup \italic { (volti subito) } a''\fermata |
             }
        >>
      }

      % =========== Presto di molto =============
      \prestoDiMoltoGlobal
      \relative c {
        b16 d | f8 f f f | f8. g16 f8 s | s2 |
        s4 r8 c16 e? | g8 g g g | g8. a16 g8 s | s2 |
        s4 r8 e16 g | h8 h h h | h8. c16 h8 g' |
        a, fis' g, e' | fis, d' e, c' | d, h' c, a' | h,4 s |
        s2*8 | R2*2 | s2*3 | R2 |
        r4 r8 e' | d c h a | g f e d | c h a g | fis4-! r | <d' d,>-! r |
        << { f?2 ~ | f8 r s4 }
          \\ { <f,? f,?>2 ~ | <f f,>8 r r4 | }
        >>
        % 1st edition page 30
        \barNumberCheck #191
        r4 r8 f' |
        << { s4 c'8 c | c c h h |r4 a8 a | a a gis gis |
             r4 f8 f | f f e e |
           }
          \\ { e8 e e e | d d d d | c c c c |
               h h h h | a a a a | g g g g |
             }
        >>
        f8 f f' f | g g h h | c a' h, g' | a, f' g, e' | f, d' e, c' |
        d, h' c, g'16 e | c8 e e e | f8. g16 f8 fis | g8. a16 g8 gis |
        a8. h16 a8 h | c4 r | R2 |
        r4 r8 e, | f4-! g-! | <a a,> r | R2 |
        << { s4 r8 e |
             f4-\tweak extra-offset #'(-0.6 . 0.4) \staccatissimo
             g-\tweak extra-offset #'(-0.6 . 0.4) \staccatissimo |
           }
          \\ { r4 r8 e, |
               f4-\tweak extra-offset #'(0.6 . -0.4) \staccatissimo
               g-\tweak extra-offset #'(0.6 . -0.4) \staccatissimo |
             }
        >>
        \cadenzaOn
        << { as\breve ~ as } \\ { as,\breve ~ as } >>
        << { h''4\rest h8\rest es,_~ <fis es>1 }
          \\ { d,8\rest as'4. ~ as1 }
          \\ { c4\rest c_~ \voiceTwo c1 }
        >>
        << { e'4\rest e!( d c h! a g f) \grace { e16 g } f2( e4) a\rest }
          \\ { <g, g,>\breve  c,1 }
          \\ \\ { e'4\rest g( f e d f e d) d2( c4) a\rest }
        >>
        \bar "|."
      }

    }

  >>

\score {
  \fantasia
  \layout {}
  \midi {}
}
