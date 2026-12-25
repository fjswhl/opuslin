\version "2.26.0"

% Source: Robert Schumann — Faschingsschwank aus Wien, Op. 26, II. Romanze
% Edition: Robert Schumann's Werke, ed. Clara Schumann (1819-1896), Serie VII No. 62 (Serie 7 No. 24),
%          Breitkopf & Härtel, Leipzig, plate R. S. 62., Ausgegeben 1887 (Componirt 1839).
% Scan: Bayerische Staatsbibliothek (BSB) via Wikimedia Commons.
% License: Public Domain (composer d. 1856, editor d. 1896, published 1887).
% Commons: https://upload.wikimedia.org/wikipedia/commons/7/76/Faschingsschwank_aus_Wien%2C_Op.26_%28IA_imslp-aus-wien-op26-schumann-robert%29.pdf
% Source PDF SHA-256: accb13f22187091a565a8e42feee2488492524e49812f7c678dca9aad5ef39d1
% PDF p. 12 (printed p. 12), 6 systems, pickup (1/8) + 25 full bars (final Adagio bar 3/8 completes pickup).
% Editorial notes: Absolute pitches (no \relative). No printed fingerings to omit.
% All printed dynamics, hairpins, slurs, ties, articulations, pedal markings, clefs, key/time changes kept.

\header {
  title = "Faschingsschwank aus Wien, Op. 26 · II. Romanze"
  composer = "Robert Schumann"
  opus = "Op. 26"
  source = "Breitkopf & Härtel, Serie VII No. 62 (1887), ed. Clara Schumann — Public Domain"
  tagline = ##f
}

\paper {
  indent = 12\mm
  line-width = 185\mm
  ragged-last-bottom = ##t
  system-system-spacing.basic-distance = #11
  markup-system-spacing.basic-distance = #9
  #(set-paper-size "a4")
}

rhOne = {
  \clef treble
  \key g \minor
  \time 2/4
  \tempo "Ziemlich langsam." 8 = 92
  \override DynamicTextSpanner.style = #'dashed-line

  % ===== System 1 (pickup + mm. 1-4) =====
  \partial 8
  \oneVoice d''8\p( ~ | % pickup
  \voiceOne d''8 c''16. bes'32) a'8( g'16. f'32) | % m1
  fis'16( g'32 fis') \tuplet 3/2 { e'16( fis' g') } g'8 d''8( ~ | % m2
  d''8 c''16. bes'32) a'8( g'16. f'32) | % m3
  fis'16( g'32 fis') \tuplet 3/2 { e'16( fis' g') } g'8 d''8( ~ | % m4

  % ===== System 2 (mm. 5-8) =====
  d''8 c''16. bes'32) a'8( g'16. f'32) | % m5
  fis'16( g'32 fis' \tuplet 3/2 { e'16 fis' g') } g'8 f''8( ~ | % m6
  f''8 e''16. d''32) d''8( des''16. c''32) | % m7
  \oneVoice b'16( c''32 b' \tuplet 3/2 { ais'16 b' c'') } c''8 e''8( ~ | % m8

  % ===== System 3 (mm. 9-12) =====
  \voiceOne e''8 d''16. c''32) c''8( b'16. a'32) | % m9
  gis'16( a'32 gis' \tuplet 3/2 { fisis'16 gis' a') } a'8 r8 | % m10
  e'2 ~ | % m11
  e'4. <g c' e'>8 ~ | % m12

  % ===== System 4 (mm. 13-17, 3/4, C major) =====
  \bar "||"
  \key c \major
  \time 3/4
  \oneVoice
  <g c' e'>8.\p \change Staff = "lh" \stemUp <g c' d'>16 <f c'>8 \change Staff = "rh" \stemUp <bes cis' e' g'>8\staccato( <a d' f'>8\staccato \change Staff = "lh" \stemUp <g b d'>8\staccato) \change Staff = "rh" \stemNeutral | % m13
  \stemUp s8 g'8( a'4 g'4) \stemNeutral | % m14
  <g c' e'>8. \change Staff = "lh" \stemUp <g c' d'>16 <f c'>8 \change Staff = "rh" \stemUp <bes cis' e' g'>8\staccato( <a d' f'>8\staccato \change Staff = "lh" \stemUp <g b d'>8\staccato) \change Staff = "rh" \stemNeutral | % m15
  c'8 \acciaccatura { <f c' d'>8 } <f c' e' g'>8( \acciaccatura { <c' g'>8 } <c' g' e''>4 \acciaccatura { <b fis'>8 } <b c' g' d''>4) | % m16
  <d' g' b'>8.( <c' fis' a'>16) <a g'>8( <ais cis' e' g' bes'>8 \acciaccatura { <c'! fis' a' d''>8 } <c' e' g' e''>8-> d''8\staccato) | % m17

  % ===== System 5 (mm. 18-21) =====
  <d' g' b'>8.( <c' fis' a'>16) <a g'>8( <ais cis' e' g' bes'>8 \acciaccatura { <c'! fis' a' d''>8 } <c' e' g' e''>8-> d''8\staccato) | % m18
  \acciaccatura { <d' f' b'>8 } b''8.( a''16 g''8 f''8 e''8) d''8( | % m19

  \bar "||"
  \key g \minor
  \time 2/4
  \voiceOne d''8 c''16. bes'32) a'8( g'16. f'32) | % m20
  fis'16( g'32 fis' \tuplet 3/2 { e'16 fis' g') } g'8 d''8( ~ | % m21

  % ===== System 6 (mm. 22-25) =====
  d''8 c''16. bes'32) a'8( g'16. f'32) | % m22
  fis'16( g'32 fis' \tuplet 3/2 { e'16 fis' g') } g'4 | % m23
  aes'2^\markup { \italic "ritard." } | % m24
  \set Timing.measureLength = #3/8
  \clef bass
  d'4 d'8\staccato\fermata \bar "|." % m25
}

rhTwo = {
  \partial 8 s8 | % pickup
  \voiceTwo ees'2 | % m1
  c'4( bes8) r8 | % m2
  ees'2 | % m3
  c'4( bes8) r8 | % m4

  ees'2 | % m5
  c'4( bes8) r8 | % m6
  bes'4.\p s8 | % m7
  s2 | % m8

  gis'4. s8 | % m9
  s4 s8 e'8\p( ~ | % m10
  e'8 d'16. c'32) c'8( b16. a32) | % m11
  a16( b32 a \tuplet 3/2 { gis16 a b) } b8 s8 | % m12

  \key c \major
  \time 3/4
  s2. | % m13
  s2. | % m14
  s2. | % m15
  s2. | % m16
  s2. | % m17

  s2. | % m18
  s2. | % m19

  \key g \minor
  \time 2/4
  ees'2\p | % m20
  c'4( bes8) r8 | % m21

  ees'2 | % m22
  c'4( bes8) <des' f'>8 ~ | % m23
  <des' f'>8( <c' ees'>16. <bes des'>32) <bes des'>8( <aes c'>16. <g bes>32) | % m24
  \set Timing.measureLength = #3/8
  <fis a>16( <g b!>32 <fis a> \tuplet 3/2 { <e g>16 <fis a> <g b!>) } <g b!>8 \bar "|." % m25
}

dynMid = {
  \partial 8 s8 | % pickup
  s2 | % m1
  s2 | % m2
  s2\> | % m3
  s4 s8 s8\! | % m4

  s2\> | % m5
  s4 s8 s8\! | % m6
  s2 | % m7
  s4 s8 s8\< | % m8

  s4 s8 s8\! | % m9
  s2\> | % m10
  s4 s8 s8\! | % m11
  s2 | % m12

  s4 s4\< s8 s8\! | % m13
  s4\< s8\! s4\> s8\! | % m14
  s4 s4\< s8 s8\! | % m15
  s4\< s8\! s4\> s8\! | % m16
  s2 s8^\markup { \italic "ritard." } s8 | % m17

  s2 s8^\markup { \italic "ritard." } s8 | % m18
  s2.\> | % m19

  s2\! | % m20
  s2 | % m21

  s2 | % m22
  s4 s8 s8\< | % m23
  s8\! s4. | % m24
  \set Timing.measureLength = #3/8
  s4\> s8\! | % m25
}

lhOne = {
  \clef bass
  \key g \minor
  \time 2/4

  % ===== System 1 =====
  \partial 8
  \oneVoice r8^\markup { \italic "Pedal." } | % pickup
  <c g>2( | % m1
  d4 g,8) r8 | % m2
  c2( | % m3
  d4 g,8) r8 | % m4

  % ===== System 2 =====
  c2( | % m5
  d4 g,8) r8 \clef treble | % m6
  <des' f'>2 ~ | % m7
  <des' f'>4 <c' e'>8 d'!8( \clef bass | % m8

  % ===== System 3 =====
  <b d'>2) ~ | % m9
  <b d'>4 <a c'>8 c'8 ~ | % m10
  \voiceOne c'8( b16. a32) a8( gis16. fis32) | % m11
  fis16( gis32 fis \tuplet 3/2 { e16 fis gis) } gis8 g!8 | % m12

  % ===== System 4 (3/4, C major) =====
  \bar "||"
  \key c \major
  \time 3/4
  \oneVoice s2.\p | % m13 (in lhTwo for clean tie)
  \voiceOne <e c'>8 \acciaccatura { e8 } <e c'>8 \acciaccatura { f8 } <f c'>4 \acciaccatura { <f b>8 } <f b d'>4 | % m14
  \oneVoice s2. | % m15 (in lhTwo for clean tie)
  \voiceOne <c e>8 b,8 a,4 d4 | % m16
  \oneVoice <g,, g,>2 d'4-> | % m17

  % ===== System 5 =====
  <g,, g,>2 d'4-> | % m18
  <g,, g,>8\sustainOn \clef treble r16 fis'16( g'8 a'8 ais'8 b'8)\sustainOff \clef bass | % m19

  \bar "||"
  \key g \minor
  \time 2/4
  <c g>2( | % m20
  d4 g,8) r8 | % m21

  % ===== System 6 =====
  c2( | % m22
  d4) f4( | % m23
  <aes, ees>4.) r8 | % m24
  \set Timing.measureLength = #3/8
  \voiceOne d!4^\markup { \bold "Adagio." } g,,8\fermata \bar "|." % m25
}

lhTwo = {
  \partial 8 s8 | % pickup
  s2 | % m1
  s2 | % m2
  s2 | % m3
  s2 | % m4

  s2 | % m5
  s2 | % m6
  s2 | % m7
  s2 | % m8

  s2 | % m9
  s2 | % m10
  \voiceTwo e2( | % m11
  e4) s4 | % m12

  \key c \major
  \time 3/4
  <c, g,>2.~ | % m13
  <c, g,>8 <c, c>8 <f,, f,>4 <g,, g,>4 | % m14
  <c, g,>2.( | % m15
  c,8 b,,8) a,,4 d,4 | % m16
  s2. | % m17

  s2. | % m18
  s2. | % m19

  \key g \minor
  \time 2/4
  s2 | % m20
  s2 | % m21

  s2 | % m22
  s2 | % m23
  s2 | % m24
  \set Timing.measureLength = #3/8
  d,!2*3/4 | % m25
}

\score {
  \new PianoStaff <<
    \new Staff = "rh" \with { midiInstrument = "acoustic grand" } <<
      \new Voice = "rh1" \rhOne
      \new Voice = "rh2" \rhTwo
    >>
    \new Dynamics \dynMid
    \new Staff = "lh" \with { midiInstrument = "acoustic grand" } <<
      \new Voice = "lh1" \lhOne
      \new Voice = "lh2" \lhTwo
    >>
  >>
  \layout {
    \context {
      \Score
      \override BarNumber.padding = #1.5
    }
  }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "rh" \with { midiInstrument = "acoustic grand" } <<
        \new Voice = "rh1" \rhOne
        \new Voice = "rh2" \rhTwo
      >>
      \new Staff = "lh" \with { midiInstrument = "acoustic grand" } <<
        \new Voice = "lh1" \lhOne
        \new Voice = "lh2" \lhTwo
      >>
    >>
  }
  \midi {
    \tempo 8 = 92
  }
}
