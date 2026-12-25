\version "2.26.0"

% Source: Johannes Brahms — Piano Sonata No. 3 in F minor, Op. 5, IV. Intermezzo (Rückblick)
% Edition: First edition, Bartholf Senff, Leipzig, 1854 (plate 101; Röder'sche Officin).
% License: Public Domain (globally PD: composer d. 1897, pub. 1854).
% Commons: https://upload.wikimedia.org/wikipedia/commons/2/27/Piano_Sonata_No.3%2C_Op.5_%28IA_imslp-sonata-no3-op5-brahms-johannes%29.pdf
% Source PDF SHA-256: 8ce4c05247d0ba928c2ba0b3305000cd7a43aee8e59837e65b962af2d96ed663
% PDF pp. 27-28 (printed pp. 25-26), 10 systems, pickup + 53 bars (final bar 3/8 completes \partial 8).
% Editorial notes: Self-contained LilyPond 2.26.0, absolute pitches (no \relative). No editorial
% fingerings added. Dynamics, hairpins, slurs, ties, articulations, pedal, ottava, and clefs
% transcribed directly from the 1854 Bartholf Senff first edition.

\header {
  title = "Intermezzo (Rückblick)"
  subtitle = "from Piano Sonata No. 3 in F minor, Op. 5 (IV)"
  composer = "Johannes Brahms"
  opus = "Op. 5, IV"
  source = "Bartholf Senff, Leipzig (1854, plate 101) — Public Domain"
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

rh = {
  \clef treble
  \key bes \minor
  \time 2/4
  \tempo "Andante molto"

  % ===== PDF Page 27 (printed p. 25) =====
  \partial 8 <des'' f''>8\p(^\markup { \italic legato } | % p27_s1_m0
  <bes' des''>8 <f' bes'> <des' f'> <bes des' f'>) | % p27_s1_m1
  <a c' f'>8. <c' ees' f'>16 <bes des' f'>8 <des'' f''>8( | % p27_s1_m2
  <bes' des''>8 <f' bes'> <des' f'> <bes des' ees'>) | % p27_s1_m3
  <g bes ees'>8. <bes des' ees'>16 <aes c' ees'>8 <ces' ees'>16( f'16 | % p27_s1_m4
  <ees' ges'>8\< <f' bes'> <ges' ees''> <f' ees'' f''>\!) | % p27_s2_m5
  <f' d'' f''>8.\fz <f' bes' d''>16 <d' f' bes'>8 \tuplet 3/2 { bes'16-.\f(^\markup { \italic pesante } <bes' c''>-. <bes' d''>-.) } | % p27_s2_m6
  <bes' ees''>8-.\<( <bes' ees'' ges''>-. <bes' ees'' bes''>-. <c'' e'' g'' bes'' c'''>-.\!) | % p27_s2_m7
  <f'' aes'' c''' f'''>4->( <f' aes' c'' f''>8) r16 \omit TupletNumber \tuplet 3/2 { f''32 f'' f'' } \undo \omit TupletNumber | % p27_s2_m8
  <des'' f'' aes'' des'''>4\ff-> <c'' e'' c'''>4-> | % p27_s3_m9
  <aes' c'' f'' aes''>4 r8 r16 \omit TupletNumber \tuplet 3/2 { f''32 f'' f'' } \undo \omit TupletNumber | % p27_s3_m10
  <des'' f'' aes'' des'''>4-> <c'' e'' c'''>4-> | % p27_s3_m11
  <f'' a'' c''' f'''>4 r8 <ees' ges'>8\p( | % p27_s3_m12
  <c' ees'>8 <a c'> \clef bass <ges a> <ees ges>) | % p27_s4_m13
  <ees ges>8.( <des f>16 <c ees>8) \clef treble <ges' ees''>8( | % p27_s4_m14
  <ees' c''>8 <c' a'> <a f'> <ees' ges'>) | % p27_s4_m15
  <c' ees'>8.( <bes des' ees'>16 <a c' ees'>8) <g' ees''>8( | % p27_s4_m16
  <ges' ees''>8 <c'' a''> <a' ges''> <a'' f'''>) | % p27_s4_m17
  <f'' des'''>8( <c'' b''> <a' ges''> <c'' ees''>) | % p27_s5_m18
  <bes' des''>4^\markup { \italic "una corda" } <des'' bes''>8( <bes' ges''> | % p27_s5_m19
  <ges' des''>8 <bes' ges''> <des'' bes''> <bes' ges''>) | % p27_s5_m20
  \omit TupletNumber \tuplet 6/4 { <ges' des''>8( <bes' ges''> <des'' bes''> <bes' ges''> <ges' des''> <bes' ges''> } \undo \omit TupletNumber | % p27_s5_m21
  \omit TupletNumber \tuplet 6/4 { <des'' bes''>8 <bes' ges''> <ges' des''> <bes' ges''> <des'' bes''> <bes' ges''>) } \undo \omit TupletNumber | % p27_s5_m22
  <ges' des''>8\>( <bes' e''>-. r8 <bes' e''>-.)\! | % p27_s5_m23
  R2 | % p27_s5_m24

  % ===== PDF Page 28 (printed p. 26) =====
  r4 r8 <des'' f''>8( | % p28_s1_m25
  <bes' des''>8 <f' bes'> <des' f'> <bes des' f'>) | % p28_s1_m26
  <a c' f'>8. <c' ees' f'>16 <bes des' f'>8 <des'' f''>8( | % p28_s1_m27
  <bes' des''>8 <f' bes'> <des' f'> <bes des' ees'>) | % p28_s1_m28
  <g bes ees'>8. <bes des' ees'>16 <aes c' ees'>8 <ces' ees'>16( f'16 | % p28_s1_m29
  <ees' ges'>8\< <f' bes'> <ges' ees''> <f' ees'' f''>\!) | % p28_s1_m30
  <f' d'' f''>8.\fz <f' bes' d''>16 <d' f' bes'>8 \tuplet 3/2 { bes'16-.\f(^\markup { \italic pesante } <bes' c''>-. <bes' d''>-.) } | % p28_s2_m31
  <bes' ees''>8-.\<( <bes' ees'' ges''>-. <bes' ees'' bes''>-. <des'' f'' aes'' c''' ees'''>-.\!) | % p28_s2_m32
  <f'' bes'' d''' f'''>8. <d'' f'' bes'' d'''>16 <bes' d'' f'' bes''>8 r16 \omit TupletNumber \tuplet 3/2 { bes''32\ff bes'' bes'' } \undo \omit TupletNumber | % p28_s2_m33
  \ottava #1 <ges' bes' c'' f''>4-> <f' a' c'' ees''>4-> | % p28_s2_m34
  <d' f' bes' d''>4-> r8 r16 \omit TupletNumber \tuplet 3/2 { bes'32 bes' bes' } \undo \omit TupletNumber | % p28_s3_m35
  <ges' bes' ges''>4-> <f' a' f''>4-> | % p28_s3_m36
  <bes' d'' f'' bes''>4-> r4 \ottava #0 \clef bass | % p28_s3_m37
  <ces ces'>2->^\markup { \italic loco }\ff_\markup { \italic accel. } | % p28_s3_m38
  <ees ces' ees'>4-> <f ces' ees' f'>4-> \clef treble | % p28_s3_m39
  <ces' ees' f' aes'>4-> <bes ees' g'>4-> | % p28_s4_m40
  <a c' ees' ges'>4->_\markup { \italic dim. } <bes des' f'>4-> | % p28_s4_m41
  <ges bes ees'>4.->\p_\markup { \italic rit. } r8 \clef bass | % p28_s4_m42
  <ees ges a>4-> \clef treble r8 <des''' f'''>8\pp( | % p28_s4_m43
  <bes'' des'''>8^\markup { \italic "a tempo" } <f'' bes''> <des'' f''> <bes' des''>) | % p28_s4_m44
  <f' bes'>8-.( r8 <d' bes'>8-.) r8 | % p28_s4_m45
  f'4 r4 | % p28_s5_m46
  R2 | % p28_s5_m47
  R2 \clef bass | % p28_s5_m48
  r4 r8 r16 \omit TupletNumber \tuplet 3/2 { f32\pp f f } \undo \omit TupletNumber | % p28_s5_m49
  <des f bes>4-> r8 r16 \omit TupletNumber \tuplet 3/2 { f32 f f } \undo \omit TupletNumber | % p28_s5_m50
  <des f bes>4-> r8 r16 \omit TupletNumber \tuplet 3/2 { f32 f f~ } \undo \omit TupletNumber | % p28_s5_m51
  <des f bes>2->~ | % p28_s5_m52
  <des f bes>4. \bar "|."  % p28_s5_m53
}

lh = {
  \clef bass
  \key bes \minor
  \time 2/4

  % ===== PDF Page 27 (printed p. 25) =====
  \partial 8 r8 | % p27_s1_m0
  r4 r8 r16 \tuplet 3/2 { f,32( f, f,) } | % p27_s1_m1
  <bes,, bes,>8 r16 \tuplet 3/2 { f,32( f, f,) } <bes,, bes,>8 r8 | % p27_s1_m2
  r4 r8 r16 \tuplet 3/2 { ees,32( ees, ees,) } | % p27_s1_m3
  <aes,, aes,>8 r16 \tuplet 3/2 { ees,32( ees, ees,) } <aes,, aes,>8 ges8( | % p27_s1_m4
  <ees bes>8 <des bes> <c bes> <ces a>) | % p27_s2_m5
  <bes, bes>8 r16 \tuplet 3/2 { bes,,32( bes,, bes,,) } bes,8 \clef treble \tuplet 3/2 { <bes bes'>16-.( <a a'>-. <aes aes'>-.) } | % p27_s2_m6
  <f f'>8 \clef bass <ees ees'> <des des'> <c c'> | % p27_s2_m7
  <f, f>8 r16 \omit TupletNumber \tuplet 3/2 { f,,32 f,, f,, } \undo \omit TupletNumber f,8 r8 \clef treble | % p27_s2_m8
  <b f' aes' b'>4-> <c' g' bes'>8-> \clef bass r16 \omit TupletNumber \tuplet 3/2 { f,,32 f,, f,, } \undo \omit TupletNumber | % p27_s3_m9
  f,8 r16 \omit TupletNumber \tuplet 3/2 { f,,32 f,, f,, } \undo \omit TupletNumber f,8 \clef treble r16 \omit TupletNumber \tuplet 3/2 { f'32 f' f' } \undo \omit TupletNumber | % p27_s3_m10
  <aes c' ges'>4-> <bes g' bes'>8-> \clef bass r16 \omit TupletNumber \tuplet 3/2 { f,,32 f,, f,, } \undo \omit TupletNumber | % p27_s3_m11
  f,8 r16 \omit TupletNumber \tuplet 3/2 { f,,32 f,, f,, } \undo \omit TupletNumber f,8 r8 | % p27_s3_m12
  r4 r8 r16 \omit TupletNumber \tuplet 3/2 { f,,32 f,, f,, } \undo \omit TupletNumber | % p27_s4_m13
  f,8 r16 \omit TupletNumber \tuplet 3/2 { f'32 f' f' } \undo \omit TupletNumber f'4->( | % p27_s4_m14
  f'4) r8 r16 \omit TupletNumber \tuplet 3/2 { f,,32 f,, f,, } \undo \omit TupletNumber | % p27_s4_m15
  f,8 r16 \omit TupletNumber \tuplet 3/2 { f'32 f' f' } \undo \omit TupletNumber f'4->~ | % p27_s4_m16
  f'8. f'64 f' f' f' f'4->~ | % p27_s4_m17
  f'4..~ \clef treble \omit TupletNumber \tuplet 3/2 { f'32( f' f') } \undo \omit TupletNumber | % p27_s5_m18
  << { \voiceOne f'4.\sustainOn s8 } \new Voice { \voiceTwo r8 <f c'>8\pp_\markup { \italic "sempre" }^\markup { \italic legato } <aes ees'> <c' ges'> } >> \oneVoice | % p27_s5_m19
  <aes ees'>8(^\markup { \italic accel. } <f c'> <aes ees'> <c' ges'>) | % p27_s5_m20
  \omit TupletNumber \tuplet 6/4 { <aes ees'>8( <f c'> <aes ees'> <c' ges'> <aes ees'> <f c'> } \undo \omit TupletNumber | % p27_s5_m21
  \omit TupletNumber \tuplet 6/4 { <aes ees'>8^\markup { \italic rit. } <c' ges'> <aes ees'> <f c'>_\markup { \italic dim. } <aes ees'> <c' ges'>) } \undo \omit TupletNumber | % p27_s5_m22
  <aes e'>8( <f c'>-. r8 <f c'>-.) | % p27_s5_m23
  R2\sustainOff \clef bass | % p27_s5_m24

  % ===== PDF Page 28 (printed p. 26) =====
  \repeat tremolo 8 { f,,32\pp^\markup { \italic trem. } f, } | % p28_s1_m25
  \repeat tremolo 8 { f,,32 f, } | % p28_s1_m26
  <bes,, bes,>8\arpeggio r16 \tuplet 5/2 { f,,32( f, f,, f, bes,,) } bes,8 r8 | % p28_s1_m27
  r4 r8 r16 \tuplet 5/2 { ees,,32( ees, ees,, ees, aes,,) } | % p28_s1_m28
  aes,8 r16 \tuplet 5/2 { ees,,32( ees, ees,, ees, aes,,) } aes,8 ges8( | % p28_s1_m29
  <ees bes>8 <des bes> <c bes> <ces a>) | % p28_s1_m30
  <bes, bes>8 r16 \omit TupletNumber \tuplet 3/2 { bes,,32 bes,, bes,, } \undo \omit TupletNumber bes,8 \clef treble \tuplet 3/2 { <bes bes'>16-.( <a a'>-. <aes aes'>-.) } | % p28_s2_m31
  <f f'>8 \clef bass <ees ees'>-.( <des des'>-. <c c'>-.) | % p28_s2_m32
  <bes, bes>8 r16 \omit TupletNumber \tuplet 3/2 { bes,,32 bes,, bes,, } \undo \omit TupletNumber bes,8 \clef treble r16 \omit TupletNumber \tuplet 3/2 { bes'32 bes' bes' } \undo \omit TupletNumber | % p28_s2_m33
  <ees' bes' c''>4-> <f' c'' ees''>8-> \clef bass r16 \omit TupletNumber \tuplet 3/2 { f,32 f, f, } \undo \omit TupletNumber | % p28_s2_m34
  <bes,, bes,>8 r16 \omit TupletNumber \tuplet 3/2 { f,32 f, f, } \undo \omit TupletNumber <bes,, bes,>8 \clef treble r16 \omit TupletNumber \tuplet 3/2 { bes'32 bes' bes' } \undo \omit TupletNumber | % p28_s3_m35
  <ees' bes' ces''>4-> <f' aes' b' d''>8-> \clef bass r16 \omit TupletNumber \tuplet 3/2 { f,32 f, f, } \undo \omit TupletNumber | % p28_s3_m36
  <bes,, bes,>8-> r16 \omit TupletNumber \tuplet 3/2 { f,32 f, f, } \undo \omit TupletNumber <bes,, bes,>8-> r16 \omit TupletNumber \tuplet 3/2 { f,32 f, f, } \undo \omit TupletNumber | % p28_s3_m37
  <bes,, bes,>8-> r16 \omit TupletNumber \tuplet 3/2 { f,32 f, f, } \undo \omit TupletNumber <bes,, bes,>8-> r16 \omit TupletNumber \tuplet 3/2 { f,32 f, f, } \undo \omit TupletNumber | % p28_s3_m38
  <bes,, bes,>8 r16 \omit TupletNumber \tuplet 3/2 { f,32 f, f, } \undo \omit TupletNumber <bes,, bes,>8 r16 \omit TupletNumber \tuplet 3/2 { f,32 f, f, } \undo \omit TupletNumber | % p28_s3_m39
  <bes,, bes,>8 r16 \omit TupletNumber \tuplet 3/2 { f,32 f, f, } \undo \omit TupletNumber <bes,, bes,>8 r16 \omit TupletNumber \tuplet 3/2 { f,32 f, f, } \undo \omit TupletNumber | % p28_s4_m40
  <bes,, bes,>8 r16 \omit TupletNumber \tuplet 3/2 { f,32 f, f, } \undo \omit TupletNumber <bes,, bes,>8 r16 \omit TupletNumber \tuplet 3/2 { f,32 f, f, } \undo \omit TupletNumber | % p28_s4_m41
  <bes,, bes,>8 r16 \omit TupletNumber \tuplet 3/2 { f,32 f, f, } \undo \omit TupletNumber <bes,, bes,>8 r16 \omit TupletNumber \tuplet 3/2 { f,32 f, f, } \undo \omit TupletNumber | % p28_s4_m42
  <bes,, bes,>8 r16 \omit TupletNumber \tuplet 3/2 { f,32 f, f, } \undo \omit TupletNumber r4 | % p28_s4_m43
  R2 | % p28_s4_m44
  R2 | % p28_s4_m45
  r4 r8\pp bes8( | % p28_s5_m46
  f8\< des bes, f,\!) | % p28_s5_m47
  f,8-.\>( r8 f,8-.)\! r8 | % p28_s5_m48
  bes,,4-> r8 r16 \omit TupletNumber \tuplet 3/2 { f,32 f, f, } \undo \omit TupletNumber | % p28_s5_m49
  <des, bes,>4-> r8 r16 \omit TupletNumber \tuplet 3/2 { f,32 f, f, } \undo \omit TupletNumber | % p28_s5_m50
  <des, bes,>4-> r8 r16 \omit TupletNumber \tuplet 3/2 { f,32 f, f,~ } \undo \omit TupletNumber | % p28_s5_m51
  <bes,, f, bes,>2~ | % p28_s5_m52
  <bes,, f, bes,>4. \bar "|."  % p28_s5_m53
}

\score {
  \new PianoStaff <<
    \new Staff = "rh" \with { midiInstrument = "acoustic grand" } \rh
    \new Staff = "lh" \with { midiInstrument = "acoustic grand" } \lh
  >>
  \layout {
    \context {
      \Score
      \override BarNumber.padding = #1.5
      \override TupletBracket.bracket-visibility = ##f
    }
  }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "rh" \with { midiInstrument = "acoustic grand" } \rh
      \new Staff = "lh" \with { midiInstrument = "acoustic grand" } \lh
    >>
  }
  \midi {
    \tempo 4 = 66
  }
}
