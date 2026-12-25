\version "2.26.0"

% Source: Robert Schumann — Faschingsschwank aus Wien, Op. 26, III. Scherzino
% Edition: Robert Schumann's Werke, ed. Clara Schumann (1819-1896), Serie VII No. 62 (Serie 7 No. 24),
%          Breitkopf & Härtel, Leipzig, plate R. S. 62., Ausgegeben 1887 (Componirt 1839).
% Scan: Bayerische Staatsbibliothek (BSB) via Wikimedia Commons.
% License: Public Domain (composer d. 1856, editor d. 1896, published 1887).
% Commons: https://upload.wikimedia.org/wikipedia/commons/7/76/Faschingsschwank_aus_Wien%2C_Op.26_%28IA_imslp-aus-wien-op26-schumann-robert%29.pdf
% Source PDF SHA-256: accb13f22187091a565a8e42feee2488492524e49812f7c678dca9aad5ef39d1
% PDF pp. 13-14 (printed pp. 13-14): 56 + 72 tuples (127 full 2/4 bars + 1 closing 1/4 bar; 129 printed boxes due to mid-bar || split at m. 68).
% Editorial notes:
%   - Absolute pitches only (no \relative). No printed fingerings to omit.
%   - Persistent named voices (rh1/rh2/lh1/lh2) + Dynamics context; Span_stem_engraver enabled for cross-staff 7-tuplet & m. 126.
%   - mm. 49-56 edition quirk: Breitkopf 1887 prints 4 sharps (\key e \major) after m. 48 || and 4 cancelling naturals + 2 flats after m. 56 ||,
%     yet the notes are in A major (natural d/d'/d'' in mm. 50, 52, 54, 56 with no natural signs printed).
%     This file keeps \key e \major to match the printed key signatures and writes natural d/d'/d'' (cautionary naturals rendered).
%   - mm. 33, 35, 37, 39 LH b.2 print 5-note alternating-octave 16th figures under 2 beams (encoded with hidden \tuplet 5/4).

\header {
  title = "Faschingsschwank aus Wien, Op. 26 · III. Scherzino"
  composer = "Robert Schumann"
  opus = "Op. 26"
  source = "Breitkopf & Härtel, Serie VII No. 62 (1887), ed. Clara Schumann — Public Domain"
  tagline = ##f
}

\paper {
  indent = 12\mm
  line-width = 185\mm
  ragged-last-bottom = ##t
  system-system-spacing.basic-distance = #10
  markup-system-spacing.basic-distance = #8
  #(set-paper-size "a4")
}

rhOne = {
  \clef treble
  \key bes \major
  \time 2/4
  \tempo \markup { \bold "M. M." \smaller \note {4} #UP \bold "= 112." }
  \override DynamicTextSpanner.style = #'dashed-line
  \oneVoice
  <f' bes'>8-. r16 <f' d''>16-. <f' f''>8-. <f' bes'>8-. | % m1 p13_s1_b1
  <g' ees'' g''>4( <f' d'' f''>4) | % m2 p13_s1_b2
  s2 | % m3 p13_s1_b3
  s2 | % m4 p13_s1_b4
  <f' bes'>8-. r16 <f' d''>16-. <f' f''>8-. <f' bes'>8-. | % m5 p13_s1_b5
  <g' ees'' g''>4( <f' d'' f''>4) | % m6 p13_s1_b6
  s2 | % m7 p13_s1_b7
  s2 | % m8 p13_s1_b8
  <c' f'>8-. r16 <c' a'>16-. <c' c''>8-. <c' f'>8-. | % m9 p13_s2_b1
  <g' b'>8 r16 d''16 <g' f''>8 b'8 | % m10 p13_s2_b2
  <e' c''>8 r16 <g' e''>16( <a' a''>8) <g' e''>8 | % m11 p13_s2_b3
  <f' f''>4-. <f' c'' f''>4-> | % m12 p13_s2_b4
  <c' f'>8-. r16 <c' a'>16-. <c' c''>8-. <c' f'>8-. | % m13 p13_s2_b5
  <g' b'>8-. r16 d''16-. <g' f''>8-. b'8-. | % m14 p13_s2_b6
  <e' c''>8 r16 <g' e''>16( <a' a''>8) <g' e''>8 | % m15 p13_s2_b7
  <f' f''>4-. <f' c'' f''>4-> | % m16 p13_s2_b8
  <g' f''>2( | % m17 p13_s3_b1
  <c' bes'>8) r16 des'16( fes'8) des'8-. | % m18 p13_s3_b2
  <f' f''>2( | % m19 p13_s3_b3
  <a f'>8) r16 bes16( des'8) bes8-. | % m20 p13_s3_b4
  <ees' ees''>2( | % m21 p13_s3_b5
  <ees ees'>8) r16 ges16( bes8) ges8-. | % m22 p13_s3_b6
  <bes bes'>2( | % m23 p13_s3_b7
  des'8) s8 s4 | % m24 p13_s4_b1
  <c' d''>8 r16 ees'16( ges'8) ees'8-. | % m25 p13_s4_b2
  f'2( | % m26 p13_s4_b3
  <bes bes'>8) r16 des'16( ees'8) des'8-. | % m27 p13_s4_b4
  c'2( | % m28 p13_s4_b5
  <aes b'>8) r16 c'16( ees'8) c'8-. | % m29 p13_s4_b6
  bes2( | % m30 p13_s4_b7
  ees'8) s8 s4 | % m31 p13_s4_b8
  s2 | % m32 p13_s5_b1
  s2 | % m33 p13_s5_b2
  s8 r8 r4 | % m34 p13_s5_b3
  <g e'>8 r16 bes16( des'8) bes8-. | % m35 p13_s5_b4
  <aes des' f'>8 r8 r4 | % m36 p13_s5_b5
  <d' bes'>8 r16 f'16( aes'8) f'8-. | % m37 p13_s5_b6
  <g' bes' ees''>8 r8 r4 | % m38 p13_s5_b7
  <g' f''>8 r16 bes'16( des''8) bes'8-. | % m39 p13_s5_b8
  <bes' ees'' g''>8 r8 r4 | % m40 p13_s6_b1
  <aes' aes''>8 r16 ces''16( des''8) ces''8-. | % m41 p13_s6_b2
  d''2( | % m42 p13_s6_b3
  <ees' f''>8) r16 ges'16( aes'8) ges'8-. | % m43 p13_s6_b4
  g'2( | % m44 p13_s6_b5
  <aes aes'>8) r16 ces'16( des'8) ces'8-. | % m45 p13_s6_b6
  bes2( | % m46 p13_s6_b7
  ees'8) s8 s4 | % m47 p13_s6_b8
  s2 | % m48 p13_s7_b1
  \key e \major <e' a'>8 r16 <e' cis''>16 <e' e''>8 <e' a'>8 | % m49 p13_s7_b2
  <fis' d'' fis''>4( <e' cis'' e''>4) | % m50 p13_s7_b3
  s2 | % m51 p13_s7_b4
  s2 | % m52 p13_s7_b5
  <e' a'>8 r16 <e' cis''>16 <e' e''>8 <e' a'>8 | % m53 p13_s7_b6
  <fis' d'' fis''>4( <e' cis'' e''>4) | % m54 p13_s7_b7
  s2 | % m55 p13_s7_b8
  s2 \bar "||" \key bes \major | % m56 p13_s7_b9
  <f' bes'>8 r16 <f' d''>16 <f' f''>8 <f' bes'>8 | % m57 p14_s1_b1
  <g' ees'' g''>4( <f' d'' f''>4) | % m58 p14_s1_b2
  s2 | % m59 p14_s1_b3
  s2 | % m60 p14_s1_b4
  <c' f'>8-. r16 <c' a'>16-. <c' c''>8-. <c' f'>8-. | % m61 p14_s1_b5
  <g' b'>8-. r16 d''16-. <g' f''>8-. b'8-. | % m62 p14_s1_b6
  <e' c''>8-. r16 <g' e''>16-.( <a' a''>8-.) <g' e''>8-. | % m63 p14_s1_b7
  <f' f''>4-. <f' c'' f''>4_> | % m64 p14_s1_b8
  <c' f'>8-. r16 <c' a'>16-. <c' c''>8-. <c' f'>8-. | % m65 p14_s1_b9
  <g' b'>8-. r16 d''16-. <g' f''>8-. b'8-. | % m66 p14_s1_b10
  <e'! c''>8-. r16 <g' e''!>16-. <a' a''>8-. <g' e''>8-. | % m67 p14_s2_b1
  <f' f''>4 \bar "||" <bes' d'' f'' bes''>4 | % m68 p14_s2_b2_b3
  <bes' ees'' g'' bes''>4_> <bes' d'' f'' bes''>4 | % m69 p14_s2_b4
  <bes' ees'' g'' bes''>4_> <bes' d'' f'' bes''>4 | % m70 p14_s2_b5
  <bes' ees'' g'' bes''>8_> ees''8 bes'8 c''8 | % m71 p14_s2_b6
  d''8 ees''8 <f' bes' d''>8.( f''16 | % m72 p14_s2_b7
  <f' d''>4) <f' bes' d''>8.( f''16 | % m73 p14_s2_b8
  <f' d''>4) <f' bes'>8._( c''16) | % m74 p14_s2_b9
  <f' a'>8._( bes'16) <e' g'>8._( a'16) | % m75 p14_s2_b10
  f'4 <bes' d'' f'' bes''>4 | % m76 p14_s2_b11
  <bes' ees'' g'' bes''>4_> <bes' d'' f'' bes''>4 | % m77 p14_s3_b1
  <bes' ees'' g'' bes''>4_> <bes' d'' f'' bes''>4 | % m78 p14_s3_b2
  <bes' ees'' g'' bes''>8_> ees''8 bes'8 c''8 | % m79 p14_s3_b3
  d''8 ees''8 <f' bes' d''>8.( f''16 | % m80 p14_s3_b4
  <f' d''>4) <f' bes' d''>8.( f''16 | % m81 p14_s3_b5
  <f' d''>4) <f' bes'>8.^( c''16) | % m82 p14_s3_b6
  <f' a'>8.^( bes'16) <e' g'>8.^( a'16) | % m83 p14_s3_b7
  f'4 <f' f''>4 \bar "||" | % m84 p14_s3_b8
  <f' bes'>8-. r16 <f' d''>16-. <f' f''>8-. <f' bes'>8-. | % m85 p14_s3_b9
  <g' ees'' g''>4( <f' d'' f''>4) | % m86 p14_s3_b10
  s2 | % m87 p14_s4_b1
  s2 | % m88 p14_s4_b2
  <f' bes'>8-. r16 <f' d''>16-. <f' f''>8-. <f' bes'>8-. | % m89 p14_s4_b3
  <g' ees'' g''>4( <f' d'' f''>4) | % m90 p14_s4_b4
  s2 | % m91 p14_s4_b5
  s2 | % m92 p14_s4_b6
  <a' ees''>4( <bes' d''>4) | % m93 p14_s4_b7
  s2 | % m94 p14_s4_b8
  <a' ees''>4( <bes' d''>4 | % m95 p14_s4_b9
  <a' ees''>4 <bes' d''>4) | % m96 p14_s4_b10
  <f' a' ees''>2 | % m97 p14_s5_b1
  <dis' a' dis''>2 | % m98 p14_s5_b2
  <e'! b'! e''!>2 | % m99 p14_s5_b3
  <e' bes' e''>2 | % m100 p14_s5_b4
  <ees'! c'' g''>2~ | % m101 p14_s5_b5
  <ees' c'' g''>2~ | % m102 p14_s5_b6
  <ees' c'' g''>8 ees''!8_( c''8 a'8 | % m103 p14_s5_b7
  f'8 ees'8 c'8) \change Staff = "lh" a8 \change Staff = "rh" | % m104 p14_s5_b8
  <bes' bes''>8-. r16 <d'' bes''>16( <f'' bes''>8) <bes' bes''>8-. | % m105 p14_s5_b9
  <aes' aes''>8-. r16 <c'' aes''>16( <ees'' aes''>8) <aes' aes''>8-. | % m106 p14_s5_b10
  <g' g''>8-. r16 <c'' g''>16( <ees'' g''>8) <ges' ees'' ges''>8-. | % m107 p14_s5_b11
  <f' c'' ees'' f''>8-. r8 <c' f' a'>8-. r8 | % m108 p14_s5_b12
  <bes bes'>8 r16 <d' bes'>16( <f' bes'>8) <bes bes'>8 | % m109 p14_s6_b1
  <aes aes'>8 r16 <c' aes'>16( <ees' aes'>8) <aes aes'>8 | % m110 p14_s6_b2
  <g g'>8 r16 <c' g'>16( <ees' g'>8) <ges ees' ges'>8-. | % m111 p14_s6_b3
  <f d' f'>8-. r8 s4 | % m112 p14_s6_b4
  R2 | % m113 p14_s6_b5
  <f d' f'>8-. r8 s4 | % m114 p14_s6_b6
  R2 \bar "||" | % m115 p14_s6_b7
  d''8.-> bes'16 f'8. a'16 | % m116 p14_s6_b8
  a'8. bes'16 c''8. d''16 | % m117 p14_s6_b9
  bes'8.-> f'16 d'8. f'16 | % m118 p14_s6_b10
  f'8. g'16 a'8. bes'16 | % m119 p14_s6_b11
  g'8.-> ees'16 bes8. c'16 | % m120 p14_s7_b1
  d'8. ees'16 f'4 | % m121 p14_s7_b2
  R2 | % m122 p14_s7_b3
  R2 | % m123 p14_s7_b4
  R2^\markup { \italic "accelerando" } | % m124 p14_s7_b5
  R2 | % m125 p14_s7_b6
  r4 <g' ees'' g''>8-. r8 | % m126 p14_s7_b7
  <f' d'' f''>8-. r8 <c' f' a'>8-. r8 | % m127 p14_s7_b8
  \set Timing.measureLength = #1/4 <d' f' bes'>8-. r8 \bar "|." | % m128 p14_s7_b9
}

rhTwo = {
  \voiceTwo
  s2 | % m1 p13_s1_b1
  s2 | % m2 p13_s1_b2
  s2 | % m3 p13_s1_b3
  s2 | % m4 p13_s1_b4
  s2 | % m5 p13_s1_b5
  s2 | % m6 p13_s1_b6
  s2 | % m7 p13_s1_b7
  s2 | % m8 p13_s1_b8
  s2 | % m9 p13_s2_b1
  s2 | % m10 p13_s2_b2
  s2 | % m11 p13_s2_b3
  s2 | % m12 p13_s2_b4
  s2 | % m13 p13_s2_b5
  s2 | % m14 p13_s2_b6
  s2 | % m15 p13_s2_b7
  s2 | % m16 p13_s2_b8
  s2 | % m17 p13_s3_b1
  s2 | % m18 p13_s3_b2
  s2 | % m19 p13_s3_b3
  s2 | % m20 p13_s3_b4
  s2 | % m21 p13_s3_b5
  s2 | % m22 p13_s3_b6
  s2 | % m23 p13_s3_b7
  s2 | % m24 p13_s4_b1
  s2 | % m25 p13_s4_b2
  f8 s8 s4 | % m26 p13_s4_b3
  s2 | % m27 p13_s4_b4
  s2 | % m28 p13_s4_b5
  s2 | % m29 p13_s4_b6
  s2 | % m30 p13_s4_b7
  s2 | % m31 p13_s4_b8
  s2 | % m32 p13_s5_b1
  s2 | % m33 p13_s5_b2
  s2 | % m34 p13_s5_b3
  s2 | % m35 p13_s5_b4
  s2 | % m36 p13_s5_b5
  s2 | % m37 p13_s5_b6
  s2 | % m38 p13_s5_b7
  s2 | % m39 p13_s5_b8
  s2 | % m40 p13_s6_b1
  s2 | % m41 p13_s6_b2
  bes8 s8 s4 | % m42 p13_s6_b3
  s2 | % m43 p13_s6_b4
  f8 s8 s4 | % m44 p13_s6_b5
  s2 | % m45 p13_s6_b6
  s2 | % m46 p13_s6_b7
  s2 | % m47 p13_s6_b8
  s2 | % m48 p13_s7_b1
  s2 | % m49 p13_s7_b2
  s2 | % m50 p13_s7_b3
  s2 | % m51 p13_s7_b4
  s2 | % m52 p13_s7_b5
  s2 | % m53 p13_s7_b6
  s2 | % m54 p13_s7_b7
  s2 | % m55 p13_s7_b8
  s2 | % m56 p13_s7_b9
  s2 | % m57 p14_s1_b1
  s2 | % m58 p14_s1_b2
  s2 | % m59 p14_s1_b3
  s2 | % m60 p14_s1_b4
  s2 | % m61 p14_s1_b5
  s2 | % m62 p14_s1_b6
  s2 | % m63 p14_s1_b7
  s2 | % m64 p14_s1_b8
  s2 | % m65 p14_s1_b9
  s2 | % m66 p14_s1_b10
  s2 | % m67 p14_s2_b1
  s2 | % m68 p14_s2_b2_b3
  s2 | % m69 p14_s2_b4
  s2 | % m70 p14_s2_b5
  s2 | % m71 p14_s2_b6
  s2 | % m72 p14_s2_b7
  s2 | % m73 p14_s2_b8
  s2 | % m74 p14_s2_b9
  s2 | % m75 p14_s2_b10
  s2 | % m76 p14_s2_b11
  s2 | % m77 p14_s3_b1
  s2 | % m78 p14_s3_b2
  s2 | % m79 p14_s3_b3
  s2 | % m80 p14_s3_b4
  s2 | % m81 p14_s3_b5
  s2 | % m82 p14_s3_b6
  s2 | % m83 p14_s3_b7
  s2 | % m84 p14_s3_b8
  s2 | % m85 p14_s3_b9
  s2 | % m86 p14_s3_b10
  s2 | % m87 p14_s4_b1
  s2 | % m88 p14_s4_b2
  s2 | % m89 p14_s4_b3
  s2 | % m90 p14_s4_b4
  s2 | % m91 p14_s4_b5
  s2 | % m92 p14_s4_b6
  f'2 | % m93 p14_s4_b7
  \change Staff = "lh" \voiceOne <a ees'>4( <bes d'>4) \change Staff = "rh" \voiceTwo | % m94 p14_s4_b8
  f'2 | % m95 p14_s4_b9
  f'2 | % m96 p14_s4_b10
  s2 | % m97 p14_s5_b1
  s2 | % m98 p14_s5_b2
  s2 | % m99 p14_s5_b3
  s2 | % m100 p14_s5_b4
  s2 | % m101 p14_s5_b5
  s2 | % m102 p14_s5_b6
  s2 | % m103 p14_s5_b7
  s2 | % m104 p14_s5_b8
  s2 | % m105 p14_s5_b9
  s2 | % m106 p14_s5_b10
  s2 | % m107 p14_s5_b11
  s2 | % m108 p14_s5_b12
  s2 | % m109 p14_s6_b1
  s2 | % m110 p14_s6_b2
  s2 | % m111 p14_s6_b3
  s2 | % m112 p14_s6_b4
  s2 | % m113 p14_s6_b5
  s2 | % m114 p14_s6_b6
  s2 | % m115 p14_s6_b7
  s2 | % m116 p14_s6_b8
  s2 | % m117 p14_s6_b9
  s2 | % m118 p14_s6_b10
  s2 | % m119 p14_s6_b11
  s2 | % m120 p14_s7_b1
  s2 | % m121 p14_s7_b2
  s2 | % m122 p14_s7_b3
  s2 | % m123 p14_s7_b4
  s2 | % m124 p14_s7_b5
  \override TupletNumber.stencil = ##f \override TupletBracket.stencil = ##f \override Beam.stencil = ##f \override Flag.stencil = ##f \stemDown \tuplet 7/4 { s8 s8 \crossStaff { f'8 fis'8 g'8 gis'8 a'8 } } \stemNeutral \revert TupletNumber.stencil \revert TupletBracket.stencil \revert Beam.stencil \revert Flag.stencil | % m125 p14_s7_b6
  \override Flag.stencil = ##f \stemDown \crossStaff { bes'8 } \stemNeutral \revert Flag.stencil s8 s4 | % m126 p14_s7_b7
  s2 | % m127 p14_s7_b8
  s4 | % m128 p14_s7_b9
}

dynMid = {
  s2\p | % m1 p13_s1_b1
  s4\> s4\! | % m2 p13_s1_b2
  s2 | % m3 p13_s1_b3
  s4\> s4\! | % m4 p13_s1_b4
  s2 | % m5 p13_s1_b5
  s2 | % m6 p13_s1_b6
  s2 | % m7 p13_s1_b7
  s2 | % m8 p13_s1_b8
  s2\mf | % m9 p13_s2_b1
  s4 s4\< | % m10 p13_s2_b2
  s4 s4\! | % m11 p13_s2_b3
  s2 | % m12 p13_s2_b4
  s2 | % m13 p13_s2_b5
  s2 | % m14 p13_s2_b6
  s4\< s4\! | % m15 p13_s2_b7
  s2 | % m16 p13_s2_b8
  s2\f | % m17 p13_s3_b1
  s2\f | % m18 p13_s3_b2
  s2\f | % m19 p13_s3_b3
  s2\f | % m20 p13_s3_b4
  s2\f | % m21 p13_s3_b5
  s2\f | % m22 p13_s3_b6
  s2\f | % m23 p13_s3_b7
  s2 | % m24 p13_s4_b1
  s2\f | % m25 p13_s4_b2
  s2\f | % m26 p13_s4_b3
  s2\f | % m27 p13_s4_b4
  s2\f | % m28 p13_s4_b5
  s2\f | % m29 p13_s4_b6
  s2\f | % m30 p13_s4_b7
  s4\> s4\! | % m31 p13_s4_b8
  s2 | % m32 p13_s5_b1
  s8\p s8\< s4 | % m33 p13_s5_b2
  s4 s4\! | % m34 p13_s5_b3
  s2 | % m35 p13_s5_b4
  s2 | % m36 p13_s5_b5
  s2 | % m37 p13_s5_b6
  s2\> | % m38 p13_s5_b7
  s4 s4\! | % m39 p13_s5_b8
  s4\> s4\! | % m40 p13_s6_b1
  s2\f | % m41 p13_s6_b2
  s2\f | % m42 p13_s6_b3
  s2\f | % m43 p13_s6_b4
  s2\f | % m44 p13_s6_b5
  s2\f | % m45 p13_s6_b6
  s2\f | % m46 p13_s6_b7
  s4\> s4\! | % m47 p13_s6_b8
  s2 | % m48 p13_s7_b1
  s2\p | % m49 p13_s7_b2
  s2 | % m50 p13_s7_b3
  s2 | % m51 p13_s7_b4
  s2 | % m52 p13_s7_b5
  s2\p | % m53 p13_s7_b6
  s2 | % m54 p13_s7_b7
  s2 | % m55 p13_s7_b8
  s4^\markup { \italic "ritard." }\> s4\! | % m56 p13_s7_b9
  s2\p | % m57 p14_s1_b1
  s2 | % m58 p14_s1_b2
  s2\pp | % m59 p14_s1_b3
  s4\> s8. s16\! | % m60 p14_s1_b4
  s2\mf | % m61 p14_s1_b5
  s2 | % m62 p14_s1_b6
  s8 s4\< s8\! | % m63 p14_s1_b7
  s2 | % m64 p14_s1_b8
  s2 | % m65 p14_s1_b9
  s2 | % m66 p14_s1_b10
  s8 s4\< s8\! | % m67 p14_s2_b1
  s4 s4\ff | % m68 p14_s2_b2_b3
  s2 | % m69 p14_s2_b4
  s2 | % m70 p14_s2_b5
  s2 | % m71 p14_s2_b6
  s2 | % m72 p14_s2_b7
  s2 | % m73 p14_s2_b8
  s2 | % m74 p14_s2_b9
  s4\> s8. s16\! | % m75 p14_s2_b10
  s4 s4\ff | % m76 p14_s2_b11
  s2 | % m77 p14_s3_b1
  s2 | % m78 p14_s3_b2
  s2 | % m79 p14_s3_b3
  s2 | % m80 p14_s3_b4
  s2 | % m81 p14_s3_b5
  s2 | % m82 p14_s3_b6
  s2\> | % m83 p14_s3_b7
  s4\! s4\sf | % m84 p14_s3_b8
  s2\p | % m85 p14_s3_b9
  s4\> s8. s16\! | % m86 p14_s3_b10
  s2 | % m87 p14_s4_b1
  s4\> s8. s16\! | % m88 p14_s4_b2
  s2 | % m89 p14_s4_b3
  s4\> s8. s16\! | % m90 p14_s4_b4
  s2 | % m91 p14_s4_b5
  s2 | % m92 p14_s4_b6
  s4\> s8. s16\! | % m93 p14_s4_b7
  s2 | % m94 p14_s4_b8
  s2\> | % m95 p14_s4_b9
  s4 s8. s16\! | % m96 p14_s4_b10
  s4\pp s4\< | % m97 p14_s5_b1
  s4 s8. s16\! | % m98 p14_s5_b2
  s2 | % m99 p14_s5_b3
  s2 | % m100 p14_s5_b4
  s2\> | % m101 p14_s5_b5
  s4 s8. s16\! | % m102 p14_s5_b6
  s2 | % m103 p14_s5_b7
  s2 | % m104 p14_s5_b8
  s2\p | % m105 p14_s5_b9
  s2 | % m106 p14_s5_b10
  s2 | % m107 p14_s5_b11
  s2 | % m108 p14_s5_b12
  s2\pp | % m109 p14_s6_b1
  s2 | % m110 p14_s6_b2
  s2 | % m111 p14_s6_b3
  s2 | % m112 p14_s6_b4
  s2 | % m113 p14_s6_b5
  s2\pp | % m114 p14_s6_b6
  s2 | % m115 p14_s6_b7
  s2\f | % m116 p14_s6_b8
  s2 | % m117 p14_s6_b9
  s2 | % m118 p14_s6_b10
  s2 | % m119 p14_s6_b11
  s4 s4\> | % m120 p14_s7_b1
  s4 s8. s16\! | % m121 p14_s7_b2
  s2\> | % m122 p14_s7_b3
  s2 | % m123 p14_s7_b4
  s2 | % m124 p14_s7_b5
  s4 s8. s16\! | % m125 p14_s7_b6
  s4 s4\f | % m126 p14_s7_b7
  s4\f s4\f | % m127 p14_s7_b8
  s4\f | % m128 p14_s7_b9
}

lhOne = {
  \clef bass
  \key bes \major
  \time 2/4
  \oneVoice
  bes,,8-.^\markup { \italic "Pedal." } r16 <bes d'>16-. <bes d'>8-. <bes d'>8-. | % m1 p13_s1_b1
  <ees ees'>4( <bes d'>4) | % m2 p13_s1_b2
  \voiceOne <f bes>8-. r16 <f d'>16-. <f f'>8-. <f bes>8-. | % m3 p13_s1_b3
  <f a ees'>4( <bes d'>4) | % m4 p13_s1_b4
  \oneVoice bes,,8-. r16 <bes d'>16-. <bes d'>8-. <bes d'>8-. | % m5 p13_s1_b5
  <ees ees'>4( <bes d'>4) | % m6 p13_s1_b6
  \voiceOne <f bes>8-. r16 <f d'>16-. <f f'>8-. <f bes>8-. | % m7 p13_s1_b7
  <f a ees'>4( <bes d'>4) | % m8 p13_s1_b8
  \oneVoice f,8-. r16 <f a>16-. <f a>8-. <f a>8-. | % m9 p13_s2_b1
  <d g b>4 g,4( | % m10 p13_s2_b2
  c,8) r16 <bes c'>16-. <bes c'>8-. <bes c'>8-. | % m11 p13_s2_b3
  <a c'>4-. <f, c a>4-> | % m12 p13_s2_b4
  f,8-. r16 <f a>16-. <f a>8-. <f a>8-. | % m13 p13_s2_b5
  <d g b>4 g,4( | % m14 p13_s2_b6
  c,8) r16 <bes c'>16-. <bes c'>8-. <bes c'>8-. | % m15 p13_s2_b7
  <a c'>4-. <f, c a>4-> \bar "||" | % m16 p13_s2_b8
  <f, f>8 r16 aes16( ces'8) aes8-. | % m17 p13_s3_b1
  s2 | % m18 p13_s3_b2
  s8 r16 g16( bes8) g8-. | % m19 p13_s3_b3
  s2 | % m20 p13_s3_b4
  s8 r16 aes,16( ces8) aes,8-. | % m21 p13_s3_b5
  s2 | % m22 p13_s3_b6
  s8 r16 aes,16( c8) aes,8-. | % m23 p13_s3_b7
  s8 r16 f16( aes8) f8-. | % m24 p13_s4_b1
  s2 | % m25 p13_s4_b2
  s8 r16 g16( b8) g8-. | % m26 p13_s4_b3
  s2 | % m27 p13_s4_b4
  s8 r16 bes,16( d8) bes,8-. | % m28 p13_s4_b5
  s2 | % m29 p13_s4_b6
  bes,8 r16 g,16( bes,8) g,8-. | % m30 p13_s4_b7
  ees8 r16 a16( c'8) a8-. | % m31 p13_s4_b8
  bes2 | % m32 p13_s5_b1
  <e bes>8 r16 f16( aes8) f8-. | % m33 p13_s5_b2
  <f aes des'>8 r16 c16( ees8) c8-. | % m34 p13_s5_b3
  s2 | % m35 p13_s5_b4
  bes,8 r16 d16( f8) d8-. | % m36 p13_s5_b5
  s2 | % m37 p13_s5_b6
  s8 r16 ees'16( ges'8) ees'8-. | % m38 p13_s5_b7
  s2 | % m39 p13_s5_b8
  s8 r16 ces'16( ees'8) ces'8-. | % m40 p13_s6_b1
  s2 | % m41 p13_s6_b2
  s8 r16 bes16( des'8) bes8-. | % m42 p13_s6_b3
  s2 | % m43 p13_s6_b4
  s8 r16 f16( aes8) f8-. | % m44 p13_s6_b5
  s2 | % m45 p13_s6_b6
  <ges, bes,>8 r16 bes,16( des8) bes,8-. | % m46 p13_s6_b7
  ees8 r16 ges16( aes8) ges8-. | % m47 p13_s6_b8
  g2 | % m48 p13_s7_b1
  \key e \major a,,!8 r16 <a cis'>16 <a cis'>8 <a cis'>8 | % m49 p13_s7_b2
  <d d'>4( <a cis'>4) | % m50 p13_s7_b3
  \voiceOne <e a>8 r16 <e cis'>16 <e e'>8 <e a>8 | % m51 p13_s7_b4
  <e gis d'>4( <a cis'>4) | % m52 p13_s7_b5
  \oneVoice a,,8 r16 <a cis'>16 <a cis'>8 <a cis'>8 | % m53 p13_s7_b6
  <d d'>4( <a cis'>4) | % m54 p13_s7_b7
  \voiceOne <e a>8 r16 <e cis'>16 <e e'>8 <e a>8 | % m55 p13_s7_b8
  <e gis d'>4( <f a ees'>4) \bar "||" \key bes \major | % m56 p13_s7_b9
  \oneVoice bes,,8 r16 <bes d'>16 <bes d'>8 <bes d'>8 | % m57 p14_s1_b1
  <ees ees'>4( <bes d'>4) | % m58 p14_s1_b2
  \voiceOne <f bes>8 r16 <f d'>16 <f f'>8 <f bes>8 | % m59 p14_s1_b3
  <f a ees'>4( <f bes d'>4) \bar "||" | % m60 p14_s1_b4
  \oneVoice f,8-. r16 <f a>16-. <f a>8-. <f a>8-. | % m61 p14_s1_b5
  <d g b>4 g,4_( | % m62 p14_s1_b6
  c,8-.) r16 <bes! c'>16-. <bes c'>8-. <bes c'>8-. | % m63 p14_s1_b7
  <a c'>4-. <f, c a>4 | % m64 p14_s1_b8
  f,8-. r16 <f a>16-. <f a>8-. <f a>8-. | % m65 p14_s1_b9
  <d g b>4 g,4_( | % m66 p14_s1_b10
  c,8-.) r16 <bes! c'>16-. <bes c'>8-. <bes c'>8-. | % m67 p14_s2_b1
  <a c'>4 <bes, f d'>4 | % m68 p14_s2_b2_b3
  <ees bes g'>4 <bes, f d'>4 | % m69 p14_s2_b4
  <ees bes g'>4 <bes, f d'>4 | % m70 p14_s2_b5
  <ees bes g'>8 ees'8 bes8 c'8 | % m71 p14_s2_b6
  d'8 ees'8 <bes, f d'>4( | % m72 p14_s2_b7
  <f, c a>4) <bes, f d'>4( | % m73 p14_s2_b8
  <f, c a>4) <bes, f c'>8 des'8 | % m74 p14_s2_b9
  <c c'>4 <c bes>4 | % m75 p14_s2_b10
  <f, c a>4 <bes, f d'>4 | % m76 p14_s2_b11
  <ees bes g'>4 <bes, f d'>4 | % m77 p14_s3_b1
  <ees bes g'>4 <bes, f d'>4 | % m78 p14_s3_b2
  <ees bes g'>8 ees'8 bes8 c'8 | % m79 p14_s3_b3
  d'8 ees'8 <bes, f d'>4( | % m80 p14_s3_b4
  <f, c a>4) <bes, f d'>4( | % m81 p14_s3_b5
  <f, c a>4) <bes, f c'>8 des'8 | % m82 p14_s3_b6
  <c c'>4 <c bes>4 | % m83 p14_s3_b7
  <f, c a>4 <f, f>4 | % m84 p14_s3_b8
  bes,,8-. r16 <bes d'>16-. <bes d'>8-. <bes d'>8-. | % m85 p14_s3_b9
  <ees ees'>4( <bes d'>4) | % m86 p14_s3_b10
  \voiceOne <f bes>8-. r16 <f d'>16-. <f f'>8-. <f bes>8-. | % m87 p14_s4_b1
  <f a ees'>4( <f bes d'>4) | % m88 p14_s4_b2
  \oneVoice bes,,8-. r16 <bes d'>16-. <bes d'>8-. <bes d'>8-. | % m89 p14_s4_b3
  <ees ees'>4( <bes d'>4) | % m90 p14_s4_b4
  \voiceOne <f bes>8-. r16 <f d'>16-. <f f'>8-. <f bes>8-. | % m91 p14_s4_b5
  <f a ees'>4( <f bes d'>4) | % m92 p14_s4_b6
  f2 | % m93 p14_s4_b7
  \voiceThree f2 | % m94 p14_s4_b8
  \voiceOne f2 | % m95 p14_s4_b9
  f2 | % m96 p14_s4_b10
  \oneVoice <f c'>2 | % m97 p14_s5_b1
  <b,!~ fis b!>2 | % m98 p14_s5_b2
  <b, e! gis d'!>2 | % m99 p14_s5_b3
  <c! g! c'!>2 | % m100 p14_s5_b4
  <f, c a>2~ | % m101 p14_s5_b5
  <f, c a>2~ | % m102 p14_s5_b6
  <f, c a>4 r4 | % m103 p14_s5_b7
  r4 r8 s8 | % m104 p14_s5_b8
  bes,8-. r8 r8 e'8-. | % m105 p14_s5_b9
  f'8-. r8 r8 b8-. | % m106 p14_s5_b10
  c'8-. r8 r8 ees!8-. | % m107 p14_s5_b11
  f8-. r8 f,8-. r8 | % m108 p14_s5_b12
  bes,,8-. r8 r8 e8-. | % m109 p14_s6_b1
  f8-. r8 r8 b,8-. | % m110 p14_s6_b2
  c8-. r8 r8 ees,8-. | % m111 p14_s6_b3
  f,8-. r8 \voiceOne <c f a>8-. r8 | % m112 p14_s6_b4
  \oneVoice R2 | % m113 p14_s6_b5
  f,8-. r8 \voiceOne <c f a>8-. r8 | % m114 p14_s6_b6
  \oneVoice R2 | % m115 p14_s6_b7
  <bes,, bes,>8 r8 d'8.-> bes16 | % m116 p14_s6_b8
  f8. g16 a8. bes16 | % m117 p14_s6_b9
  c'8. d'16 bes8.-> f16 | % m118 p14_s6_b10
  d8. ees16 f8. g16 | % m119 p14_s6_b11
  a8. bes16 f8.-> d16 | % m120 p14_s7_b1
  bes,8.\< c16 d8. ees16\! | % m121 p14_s7_b2
  f4 <g, g>4^> | % m122 p14_s7_b3
  <fis, fis>4^> <a, a>4^> | % m123 p14_s7_b4
  <bes, bes>8 <c c'>8 <cis cis'>8 <d d'>8 | % m124 p14_s7_b5
  \stemDown \tupletDown \override TupletBracket.bracket-visibility = ##f \tuplet 7/4 { <ees ees'>8_( <e e'>8 f8 fis8 g8 gis8 a8) } \revert TupletBracket.bracket-visibility \tupletNeutral \stemNeutral | % m125 p14_s7_b6
  \stemDown bes8 r8 \stemNeutral <ees, ees>8-. r8 | % m126 p14_s7_b7
  <f, f>8-. r8 <f,, f,>8-. r8 | % m127 p14_s7_b8
  <bes,, bes,>8-. r8 | % m128 p14_s7_b9
}

lhTwo = {
  \voiceTwo
  s2 | % m1 p13_s1_b1
  s2 | % m2 p13_s1_b2
  bes,,8-. r16 bes,16-. bes,8-. bes,8-. | % m3 p13_s1_b3
  f,4( bes,,4) | % m4 p13_s1_b4
  s2 | % m5 p13_s1_b5
  s2 | % m6 p13_s1_b6
  bes,,8-. r16 bes,16-. bes,8-. bes,8-. | % m7 p13_s1_b7
  f,4( bes,,4) \bar "||" | % m8 p13_s1_b8
  s2 | % m9 p13_s2_b1
  s2 | % m10 p13_s2_b2
  s2 | % m11 p13_s2_b3
  s2 | % m12 p13_s2_b4
  s2 | % m13 p13_s2_b5
  s2 | % m14 p13_s2_b6
  s2 | % m15 p13_s2_b7
  s2 | % m16 p13_s2_b8
  s2 | % m17 p13_s3_b1
  <ges, ges>2( | % m18 p13_s3_b2
  <c, c>8) s8 s4 | % m19 p13_s3_b3
  <des, des>2( | % m20 p13_s3_b4
  <f,, f,>8) s8 s4 | % m21 p13_s3_b5
  <ges,, ges,>2( | % m22 p13_s3_b6
  <aes,, aes,>8) s8 s4 | % m23 p13_s3_b7
  <des, des>4. <g,, g,>8 \bar "||" | % m24 p13_s4_b1
  <aes,, aes,>2( | % m25 p13_s4_b2
  <ees, ees>8) s8 s4 | % m26 p13_s4_b3
  <g,, g,>2( | % m27 p13_s4_b4
  <aes,, aes, c>8) s8 s4 | % m28 p13_s4_b5
  <c,, c,>2( | % m29 p13_s4_b6
  <des,, des,>2)\( | % m30 p13_s4_b7
  <ees,, ees,>2\)( | % m31 p13_s4_b8
  <aes,, aes,>8) r16 c16( ees8) c8-. \bar "||" | % m32 p13_s5_b1
  << \new Voice { \voiceFour <aes,, aes,>2 } { s4 \once \omit TupletNumber \once \omit TupletBracket \tuplet 5/4 { aes,,16[ aes, aes,, aes, aes,,~] } } >> | % m33 p13_s5_b2
  <aes,, aes,>8 s8 s4 | % m34 p13_s5_b3
  << \new Voice { \voiceFour <aes,, aes,>2 } { s4 \once \omit TupletNumber \once \omit TupletBracket \tuplet 5/4 { aes,,16[ aes, aes,, aes, aes,,~] } } >> | % m35 p13_s5_b4
  aes,,8 s8 s4 | % m36 p13_s5_b5
  << \new Voice { \voiceFour <aes, aes>2 } { s4 \once \omit TupletNumber \once \omit TupletBracket \tuplet 5/4 { aes,16[ aes aes, aes aes,~] } } >> | % m37 p13_s5_b6
  <aes, aes>8 s8 s4 | % m38 p13_s5_b7
  << \new Voice { \voiceFour <aes, aes>2 } { s4 \once \omit TupletNumber \once \omit TupletBracket \tuplet 5/4 { aes,16[ aes aes, aes aes,~] } } >> | % m39 p13_s5_b8
  <aes, aes>8 s8 s4 \bar "||" | % m40 p13_s6_b1
  <f, f>2( | % m41 p13_s6_b2
  <ges, ges>8) s8 s4 | % m42 p13_s6_b3
  <c, c>2( | % m43 p13_s6_b4
  <des, des>8) s8 s4 | % m44 p13_s6_b5
  <f,, f,>2( | % m45 p13_s6_b6
  aes,,8) s8 s4 | % m46 p13_s6_b7
  <c,, c,>2( | % m47 p13_s6_b8
  <des,, des, f,>8) r16 f,16( aes,8) f,8-. \bar "||" | % m48 p13_s7_b1
  s2 | % m49 p13_s7_b2
  s2 | % m50 p13_s7_b3
  a,,8 r16 a,16 a,8 a,8 | % m51 p13_s7_b4
  e,4( a,,4) | % m52 p13_s7_b5
  s2 | % m53 p13_s7_b6
  s2 | % m54 p13_s7_b7
  a,,8 r16 a,16 a,8 a,8 | % m55 p13_s7_b8
  e,4( f,4) | % m56 p13_s7_b9
  s2 | % m57 p14_s1_b1
  s2 | % m58 p14_s1_b2
  bes,,8 r16 bes,16 bes,8 bes,8 | % m59 p14_s1_b3
  f,4( bes,,4) | % m60 p14_s1_b4
  s2 | % m61 p14_s1_b5
  s2 | % m62 p14_s1_b6
  s2 | % m63 p14_s1_b7
  s2 | % m64 p14_s1_b8
  s2 | % m65 p14_s1_b9
  s2 | % m66 p14_s1_b10
  s2 | % m67 p14_s2_b1
  s2 | % m68 p14_s2_b2_b3
  s2 | % m69 p14_s2_b4
  s2 | % m70 p14_s2_b5
  s2 | % m71 p14_s2_b6
  s2 | % m72 p14_s2_b7
  s2 | % m73 p14_s2_b8
  s2 | % m74 p14_s2_b9
  s2 | % m75 p14_s2_b10
  s2 | % m76 p14_s2_b11
  s2 | % m77 p14_s3_b1
  s2 | % m78 p14_s3_b2
  s2 | % m79 p14_s3_b3
  s2 | % m80 p14_s3_b4
  s2 | % m81 p14_s3_b5
  s2 | % m82 p14_s3_b6
  s2 | % m83 p14_s3_b7
  s2 | % m84 p14_s3_b8
  s2 | % m85 p14_s3_b9
  s2 | % m86 p14_s3_b10
  bes,,8-. r16 bes,16-. bes,8-. bes,8-. | % m87 p14_s4_b1
  f,4( bes,,4) | % m88 p14_s4_b2
  s2 | % m89 p14_s4_b3
  s2 | % m90 p14_s4_b4
  bes,,8-. r16 bes,16-. bes,8-. bes,8-. | % m91 p14_s4_b5
  f,4( bes,,4) | % m92 p14_s4_b6
  <f c'>4^( <bes, bes>4) | % m93 p14_s4_b7
  \voiceTwo <f, c>4( <bes,, bes,>4) | % m94 p14_s4_b8
  <f c'>4( <bes, bes>4 | % m95 p14_s4_b9
  <f c'>4 <bes, bes>4) | % m96 p14_s4_b10
  s2 | % m97 p14_s5_b1
  s2 | % m98 p14_s5_b2
  s2 | % m99 p14_s5_b3
  s2 | % m100 p14_s5_b4
  s2 | % m101 p14_s5_b5
  s2 | % m102 p14_s5_b6
  s2 | % m103 p14_s5_b7
  s2 | % m104 p14_s5_b8
  s2 | % m105 p14_s5_b9
  s2 | % m106 p14_s5_b10
  s2 | % m107 p14_s5_b11
  s2 | % m108 p14_s5_b12
  s2 | % m109 p14_s6_b1
  s2 | % m110 p14_s6_b2
  s2 | % m111 p14_s6_b3
  s4 f,,8-. r8 | % m112 p14_s6_b4
  s2 | % m113 p14_s6_b5
  s4 f,,8-. r8 | % m114 p14_s6_b6
  s2 | % m115 p14_s6_b7
  s2 | % m116 p14_s6_b8
  s2 | % m117 p14_s6_b9
  s2 | % m118 p14_s6_b10
  s2 | % m119 p14_s6_b11
  s2 | % m120 p14_s7_b1
  s2 | % m121 p14_s7_b2
  s2 | % m122 p14_s7_b3
  s2 | % m123 p14_s7_b4
  s2 | % m124 p14_s7_b5
  s2 | % m125 p14_s7_b6
  s2 | % m126 p14_s7_b7
  s2 | % m127 p14_s7_b8
  s4 | % m128 p14_s7_b9
}

\score {
  \new PianoStaff \with {
    \consists "Span_stem_engraver"
  } <<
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
      \override BarNumber.padding = #1.2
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
    \tempo 4 = 112
  }
}
