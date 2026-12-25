\version "2.26.0"

% Source: Robert Schumann — Faschingsschwank aus Wien, Op. 26, I. Allegro
% Edition: Robert Schumann's Werke, Serie VII No. 62 (Serie 7 No. 24),
%          ed. Clara Schumann (1819-1896), Breitkopf & Härtel, Leipzig,
%          plate R. S. 62., Ausgegeben 1887 (composed 1839), BSB scan.
% License: Public Domain (globally PD: composer d. 1856, editor d. 1896, pub. 1887).
% Commons: https://upload.wikimedia.org/wikipedia/commons/7/76/Faschingsschwank_aus_Wien%2C_Op.26_%28IA_imslp-aus-wien-op26-schumann-robert%29.pdf
% Source PDF SHA-256: accb13f22187091a565a8e42feee2488492524e49812f7c678dca9aad5ef39d1
% PDF pp. 2-11 (printed pp. 2-11), 69 grand-staff systems.
% Editorial notes: Editorial fingerings omitted; Schumann's printed dynamics, hairpins,
% accents, slurs, ties, articulations, pedal markings, tempo/expression marks,
% grace notes, trills, fermatas, key/clef changes, and repeats kept.
% Plate notes: Breitkopf & Härtel R. S. 62. prints a single wide sharp spanning E4..G4
% (hole on F4 = fis') on p02_s2_b5..b6, p04_s6_b3..b4, p06_s6_b1..b2, and p10_s2_b3..b4;
% p06_s2_b1 prints a stray natural on B4 with no B4 notehead (omitted); p07_s5_b7..b8
% omits cautionary naturals on LH E (encoded E natural matching RH e'); p08_s5_b7
% retains printed cross-relation RH G4 vs LH Gb4.

\header {
  title = "Faschingsschwank aus Wien"
  subtitle = "I. Allegro"
  composer = "Robert Schumann"
  opus = "Op. 26"
  source = "Breitkopf & Härtel (1887), ed. Clara Schumann (plate R. S. 62.) — Public Domain"
  tagline = ##f
}

\paper {
  indent = 12\mm
  line-width = 185\mm
  ragged-last-bottom = ##t
  system-system-spacing.basic-distance = #10
  markup-system-spacing.basic-distance = #9
  #(set-paper-size "a4")
}

rh = {
  \clef treble
  \key bes \major
  \time 3/4
  \tempo "Sehr lebhaft." 2. = 76
  \override DynamicTextSpanner.style = #'dashed-line

  % ===== Page 02 (pages_v3.p02) =====
  \repeat volta 2 {
  \partial 4 <f bes d' f'>4\f | % p02_s1_p
  <f bes d' f'>4 f8( bes d' f') | % p02_s1_b1
  <f c' f'>4 c'8( f' a' c'') | % p02_s1_b2
  <d' b'! d''>4-.\< <d' bes' d''>-. <e'! b'! e''!>-. | % p02_s1_b3
  <f' a' f''>2\! <bes ees' g' bes'>4 | % p02_s1_b4
  <bes ees' g' bes'>4 bes8( ees' g' bes') | % p02_s1_b5
  <bes f' bes'>4 f'8( bes' d'' f'') | % p02_s1_b6
  <g' e''! g''>4-.\< <g' ees'' g''>-. <a' ees'' a''>-. | % p02_s2_b1
  \partial 2 <bes' d'' bes''>2\! | % p02_s2_b2
  }
  \repeat volta 2 {
  \partial 4 <g' g''>4\f | % p02_s2_b2_p
  <g' g''>2\< <f' aes' b'!>4 | % p02_s2_b3
  << { \voiceOne b'!2\! } \new Voice { \voiceTwo <f' aes'!>4\sf <ees' g'>8( d') } >> \oneVoice <ees' g' c''>4 | % p02_s2_b4
  <ees' g' c''>2\< <c' ees' fis'>4 | % p02_s2_b5
  << { \voiceOne fis'2\! } \new Voice { \voiceTwo <c' ees'>4\sf <bes d'>8( a) } >> \oneVoice <bes d' g'>4 | % p02_s2_b6
  <bes d' g'>2.-> | % p02_s2_b7
  <aes ees' g'>2.->( | % p02_s3_b1
  <aes c' f'>4)\< <aes c' d' f'> <aes c' ees' f'> | % p02_s3_b2
  <aes c' d' f'>4\! <g f' g'>-. <g ees' g'>-. | % p02_s3_b3
  <g ees' g'>4 g8( c' ees' g') | % p02_s3_b4
  <g d' g'>4 d'8( g' bes' d'') | % p02_s3_b5
  <c' g' c''>4-.\< <c' ges' c''>-. <f' bes' d''>-. | % p02_s3_b6
  <ees' bes' ees''>4->\! <bes ees' g' bes'>-. <bes ees' g' bes'>-. | % p02_s3_b7
  <bes ees' g' bes'>4 bes8( ees' g' bes') | % p02_s4_b1
  <bes f' bes'>4 f'8( bes' d'' f'') | % p02_s4_b2
  <g' e''! g''>4-. <g' ees'' g''>-. <a' ees'' a''>-. | % p02_s4_b3
  \partial 2 <bes' d'' bes''>2 | % p02_s4_b4
  }
  \partial 4 \tempo "M. M." 2. = 84 bes'4\p\( | % p02_s4_b4_p
  << { \voiceOne a'2. } \new Voice { \voiceTwo s2 e'8( bes') } >> \oneVoice | % p02_s4_b5
  << { \voiceOne c''2 a'4 } \new Voice { \voiceTwo fis'4\sf ees'8( c') s4 } >> \oneVoice | % p02_s4_b6
  << { \voiceOne g'2.\) } \new Voice { \voiceTwo s2 bes8( ees') } >> \oneVoice | % p02_s5_b1
  << { \voiceOne g'4 r4 d''4\( } \new Voice { \voiceTwo ees'4\sf d'8( bes) s4 } >> \oneVoice | % p02_s5_b2
  << { \voiceOne c''2. } \new Voice { \voiceTwo s2 g'8( c'') } >> \oneVoice | % p02_s5_b3
  << { \voiceOne d''2 bes'4 } \new Voice { \voiceTwo a'4\sf f'8( ees') s4 } >> \oneVoice | % p02_s5_b4
  << { \voiceOne bes'2.\) } \new Voice { \voiceTwo s2 d'8( g') } >> \oneVoice | % p02_s5_b5
  << { \voiceOne bes'4 r4 bes'4\( } \new Voice { \voiceTwo g'4\sf f'8( c') s4 } >> \oneVoice | % p02_s5_b6
  aes'4 g' aes'8( ees') | % p02_s5_b7
  c''4 bes' aes'8( f') | % p02_s6_b1
  << { \voiceOne g'2.~ } \new Voice { \voiceTwo s2 f'!8( d') } >> \oneVoice | % p02_s6_b2
  g'4\)\< ees' g'8\( c' | % p02_s6_b3
  f'4\prall\> e'! f'8( c')\! | % p02_s6_b4
  aes'4 g' f'!8( d')\) | % p02_s6_b5
  des''4\mf\( c'' des''8( aes') | % p02_s6_b6
  f''4 ees'' des''8( bes')\) | % p02_s6_b7

  % ===== Page 03 (pages_v3.p03) =====
  << { \voiceOne c''2.(~ } \new Voice { \voiceTwo s2 bes'!8 g' } >> \oneVoice | % p03_s1_b1
  << { \voiceOne c''4 bes'!4) c''4( } \new Voice { \voiceTwo s2 c''8 f' } >> \oneVoice | % p03_s1_b2
  << { \voiceOne bes'4\prall a'!4 bes'4 } \new Voice { \voiceTwo s2 bes'8 f' } >> \oneVoice | % p03_s1_b3
  << { \voiceOne ees''4 d''4 c''4) } \new Voice { \voiceTwo s2 c''8 g' } >> \oneVoice || % p03_s1_b4
  << { \voiceOne a'!2.->( } \new Voice { \voiceTwo s2 ees'8 a' } >> \oneVoice | % p03_s1_b5
  << { \voiceOne c''2 a'4 } \new Voice { \voiceTwo fis'4\sf ees'8 c' s4 } >> \oneVoice | % p03_s1_b6
  << { \voiceOne g'2.)~ } \new Voice { \voiceTwo s2 bes8( d') } >> \oneVoice | % p03_s1_b7
  << { \voiceOne g'4 r4 d''4( } \new Voice { \voiceTwo ees'4\sf d'8 bes s4 } >> \oneVoice | % p03_s1_b8
  << { \voiceOne c''2. } \new Voice { \voiceTwo s2 g'8( c'') } >> \oneVoice | % p03_s2_b1
  << { \voiceOne d''2 bes'4 } \new Voice { \voiceTwo a'4\sf f'8 ees' s4 } >> \oneVoice | % p03_s2_b2
  << { \voiceOne bes'2.)~ } \new Voice { \voiceTwo s2 c'8( ees') } >> \oneVoice | % p03_s2_b3
  << { \voiceOne bes'4 r4 d''4( } \new Voice { \voiceTwo g'4\sf f'8 d' s4 } >> \oneVoice | % p03_s2_b4
  << { \voiceOne c''4 b'!4 c''4) } \new Voice { \voiceTwo s2 c''8 g' } >> \oneVoice | % p03_s2_b5
  << { \voiceOne d''4(\> a'4 bes'4 } \new Voice { \voiceTwo s2 bes'8 ees' } >> \oneVoice | % p03_s2_b6
  << { \voiceOne bes'4 a'4 bes'4 } \new Voice { \voiceTwo s2 bes'8 ees' } >> \oneVoice | % p03_s2_b7
  << { \voiceOne c''4 g'4 bes'4)\! } \new Voice { \voiceTwo s2 bes'8 d' } >> \oneVoice | % p03_s2_b8
  << { \voiceOne bes'4( a'4 bes'4 } \new Voice { \voiceTwo s2 bes'8 ees' } >> \oneVoice | % p03_s3_b1
  << { \voiceOne c''4 fis'!4 bes'4) } \new Voice { \voiceTwo s2 bes'8 d' } >> \oneVoice | % p03_s3_b2
  << { \voiceOne g'2.~ } \new Voice { \voiceTwo s2 bes8( d') } >> \oneVoice | % p03_s3_b3
  << { \voiceOne g'2 a'4( } \new Voice { \voiceTwo ees'4-> d'8 bes s4 } >> \oneVoice | % p03_s3_b4
  << { \voiceOne g'2.)~ } \new Voice { \voiceTwo s2 bes8( d') } >> \oneVoice | % p03_s3_b5
  << { \voiceOne g'4 r4 <f bes d' f'>4\f } \new Voice { \voiceTwo ees'4-> d'8 bes s4 } >> \oneVoice || % p03_s3_b6
  <f bes d' f'>4 f8( bes d' f') | % p03_s3_b7
  <f c' f'>4 c'8( f' a' c'') | % p03_s3_b8
  <d' b'! d''>4-. <d' bes'! d''>4-. <e'! bes' e''!>4-. | % p03_s4_b1
  <f' a' f''>2 <bes ees' g' bes'>4 | % p03_s4_b2
  <bes ees' g' bes'>4 bes8( ees' g' bes') | % p03_s4_b3
  <bes f' bes'>4 f'8( bes' d'' f'') | % p03_s4_b4
  <g' e''! g''>4-.\< <g' ees'' g''>4-. <a' ees'' a''>4-.\! | % p03_s4_b5
  <bes' d'' bes''>2 <d'' d'''>4 || % p03_s4_b6
  <d'' d'''>2\f <c'' ees'' fis''>4 | % p03_s4_b7
  << { \voiceOne fis''2 <g' bes' d'' g''>4 } \new Voice { \voiceTwo <c'' ees''>4\sf <bes' d''>8 a' s4 } >> \oneVoice | % p03_s4_b8
  <bes' d'' g''>2 << { \voiceOne cis''4 } \new Voice { \voiceTwo <g' bes'>4 } >> \oneVoice | % p03_s5_b1
  << { \voiceOne cis''2 } \new Voice { \voiceTwo <g' bes'>4\sf <f' a'>8 e'! } >> \oneVoice <f' a' d''>4 | % p03_s5_b2
  <f' a' d''>2.-> | % p03_s5_b3
  <ees' g' bes' ees''>2.->( | % p03_s5_b4
  <ees' c''>4)\> <ees' fis' c''>4 <ees' g' c''>4 | % p03_s5_b5
  <ees' a' c''>4\! <d' c'' d''>4-. <d' bes' d''>4-. | % p03_s5_b6
  <d' g' bes' d''>4 d'8( g' bes' d'') | % p03_s5_b7
  <d' a' d''>4 d'8( fis' a' c'') | % p03_s6_b1
  <d' a' bes'! d''>4-.\< <d' a' bes' d''>4-. <ees' a' bes' ees''>4-. | % p03_s6_b2
  <f' a' bes'! f''>4->\! <bes f' a' bes'>4-. <bes ees' g' bes'>4-. | % p03_s6_b3
  <bes ees' g' bes'>4 bes8( ees' g' bes') | % p03_s6_b4
  <bes f' bes'>4 f'8( bes' d'' f'') | % p03_s6_b5
  <g' e''! g''>4-.\< <g' ees'' g''>4-. <a' ees'' a''>4-. | % p03_s6_b6
  \partial 2 <bes' d'' bes''>2\! || % p03_s6_b7
  \partial 4 \key ees \major <c' aes' c''>4\p(~ | % p03_s7_p
  <c' aes' c''>4 <bes bes'>4) <d' aes' d''>4(~ | % p03_s7_b1
  <d' aes' d''>4 <ees' g' ees''>4) <c' aes' c''>4(~ | % p03_s7_b2
  <c' aes' c''>4 <bes bes'>4) <d' aes' d''>4(~ | % p03_s7_b3
  <d' aes' d''>4 <ees' g' ees''>4) <g ees' g'>4(~ | % p03_s7_b4
  <g ees' g'>4 <f f'>4) <a! ees' a'!>4(~ | % p03_s7_b5
  <a ees' a'>4 <bes d' bes'>4) <g ees' g'>4(~ | % p03_s7_b6
  <g ees' g'>4 <f f'>4) <a! ees' a'!>4(~ | % p03_s7_b7
  \partial 2 <a ees' a'>4 <bes d' bes'>4) || % p03_s7_b8

  % ===== Page 04 (pages_v3.p04) =====
  \repeat volta 2 {
  \partial 4 <bes d' bes'>4~( | % p04_s1_p
  <bes d' bes'>4 <bes ees' bes'>4) <bes g' bes'>4~( | % p04_s1_b1
  <bes g' bes'>4 <bes f' bes'>4) \clef bass <bes, bes>4~( | % p04_s1_b2
  <bes, bes>4 <c bes c'>4) <ees bes ees'>4~( | % p04_s1_b3
  <ees bes ees'>4 <d bes d'>4) \clef treble <bes d' bes'>4~( | % p04_s1_b4
  <bes d' bes'>4 <c' ees' c''>4) <ees' ges' ees''>4~(\< | % p04_s1_b5
  <ees' ges' ees''>4 <d' ges' d''>4) <ees' g'! ees''>4~( | % p04_s1_b6
  <ees' g' ees''>4 <g' bes' ees'' g''>4-.) <a'! c'' ees'' f'' a''!>4-. | % p04_s1_b7
  <bes' d'' f'' bes''>4-.\! r4 <d'' g'' bes''>4~( | % p04_s1_b8
  <d'' g'' bes''>4 <c'' e''! a''!>4) <c'' d'' fis''>4~( | % p04_s2_b1
  <c'' d'' fis''>4 <bes' d'' g''>4) <bes' d'' g''>4~( | % p04_s2_b2
  <bes' d'' g''>4 <aes' c'' f''>4) <aes' bes' d''>4~( | % p04_s2_b3
  <aes' bes' d''>4 <g' bes' ees''>4) <g' bes' ees''>4~( | % p04_s2_b4
  <g' bes' ees''>4 <f' bes' d''>4) <f' b'!>4~(\< | % p04_s2_b5
  <f' b'>4 <f' b'>4) <ees' g' c''>4~( | % p04_s2_b6
  <ees' g' c''>4 <ees' f'>4-.) \acciaccatura { g'8 } <ees' f'>4-. | % p04_s2_b7
  <d' f'>4-.\! r4 <ees' g' ees''>4~( | % p04_s2_b8
  <ees' g' ees''>4 <ees' aes' ees''>4) <ees' c'' ees''>4~( | % p04_s3_b1
  <ees' c'' ees''>4 <ees' bes' ees''>4) <ees ees'>4~( | % p04_s3_b2
  <ees ees'>4 <f ees' f'>4) <g ees' g'>4~( | % p04_s3_b3
  <g ees' g'>4 <f d' f'>4) <ees' g' ees''>4~(\< | % p04_s3_b4
  <ees' g' ees''>4 <f' aes' f''>4) <aes' des'' aes''>4~( | % p04_s3_b5
  <aes' des'' aes''>4 <g' bes' g''>4) <aes' ees'' aes''>4~( | % p04_s3_b6
  <aes' ees'' aes''>4 <c'' f'' aes'' c'''>4)_\markup { \italic rit. } <des'' bes'' des'''>4-> | % p04_s3_b7
  <des'' bes'' des'''>2\p << { \voiceOne <g'' bes'' des'''>4~( } \new Voice { \voiceTwo <e'! g' bes' des''>4~ } >> \oneVoice | % p04_s3_b8
  << { \voiceOne <g'' bes'' des'''>4 <aes'' c'''>4) } \new Voice { \voiceTwo <e' g' bes' des''>4 <f' aes' c''>4 } >> \oneVoice <fes' g'>4~( | % p04_s3_b9
  <fes' g'>4 <ees' aes'>4) << { \voiceOne <d'' f'' a''!>4~( } \new Voice { \voiceTwo <a! c' e'! g' a'!>4~ } >> \oneVoice | % p04_s4_b1
  << { \voiceOne <d'' f'' a''>4 <e'' g''>4) } \new Voice { \voiceTwo <a c' e' g' a'>4 <c' e' g'>4 } >> \oneVoice <des' ees'>4~( | % p04_s4_b2
  <des' ees'>4 <c' ees'>4) <bes' ees''>4~(\< | % p04_s4_b3
  <bes' ees''>4 <bes des' e'!>4-.) << { \voiceOne <ees'' f''>4~( } \new Voice { \voiceTwo c''4~ } >> \oneVoice | % p04_s4_b4
  << { \voiceOne <ees'' f''>4 } \new Voice { \voiceTwo c''4 } >> \oneVoice <c' e'! f' g'>4-.) << { \voiceOne <e'' fis''>4~( } \new Voice { \voiceTwo c''4~ } >> \oneVoice | % p04_s4_b5
  << { \voiceOne <e'' fis''>4 } \new Voice { \voiceTwo c''4 } >> \oneVoice <bes' ees'' g''>4-.) <aes bes d' f'!>4-.\! | % p04_s4_b6
  \partial 2 <g bes ees'>4-. r4 | % p04_s4_b7
  }
  \partial 4 <f bes d' f'>4\f || \key bes \major % p04_s4_b8
  <f bes d' f'>4 f8( bes d' f') | % p04_s5_b1
  <f c' f'>4 c'8( f' a' c'') | % p04_s5_b2
  <d' b'! d''>4-.\< <d' bes' d''>4-. <e'! b'! e''!>4-.\! | % p04_s5_b3
  <f' a' f''>2 <bes ees' g' bes'>4 | % p04_s5_b4
  <bes ees' g' bes'>4 bes8( ees' g' bes') | % p04_s5_b5
  <bes ees' bes'>4 g'8( bes' d'' f'') | % p04_s5_b6
  <g' e''! g''>4-.\< <g' ees'' g''>4-. <a' ees'' a''>4-.\! | % p04_s5_b7
  <bes' d'' bes''>2 <g' g''>4 | % p04_s5_b8
  <g' g''>2\f <f' aes' b'!>4 | % p04_s6_b1
  << { \voiceOne b'!2 } \new Voice { \voiceTwo <f' aes'>4\sf <ees' g'>8( d') } >> \oneVoice <ees' g' c''>4 | % p04_s6_b2
  <ees' g' c''>2 <c' ees' fis'>4 | % p04_s6_b3
  << { \voiceOne fis'2 } \new Voice { \voiceTwo <c' ees'>4\sf <bes d'>8( a) } >> \oneVoice <bes d' g'>4 | % p04_s6_b4
  <bes d' g'>2.-> | % p04_s6_b5
  <aes ees' g'>2.->( | % p04_s6_b6
  <aes c' f'>4)\> <aes c' d' f'>4 <aes c' ees' f'>4 | % p04_s6_b7
  <aes c' d' f'>4 <g f' g'>4-. <g ees' g'>4-.\! | % p04_s6_b8
  <g ees' g'>4 g8( c' ees' g') | % p04_s7_b1
  <g d' g'>4 d'8( g' bes' d'') | % p04_s7_b2
  <c' g' c''>4-.\< <c' ges' c''>4-. <f' bes' d''>4-.\! | % p04_s7_b3
  <ees' bes' ees''>4-. <bes ees' g' bes'>4-. <bes ees' g' bes'>4-. | % p04_s7_b4
  <bes ees' g' bes'>4 bes8( ees' g' bes') | % p04_s7_b5
  <bes ees' bes'>4 g'8( bes' d'' f'') | % p04_s7_b6
  <g' e''! g''>4-.\< <g' ees'' g''>4-. <a' ees'' a''>4-.\! | % p04_s7_b7
  <bes' d'' bes''>2 g'8\mf a' | % p04_s7_b8

  % ===== Page 05 (pages_v3.p05) =====
  \tempo 2. = 86 << { \voiceOne d''2. } \new Voice { \voiceTwo bes'4( a'8 g' fis' a') } >> \oneVoice | % p05_s1_b1
  << { \voiceOne g'2 ees'4 } \new Voice { \voiceTwo d'4( c'8 bes a c') } >> \oneVoice | % p05_s1_b2
  << { \voiceOne d'2. } \new Voice { \voiceTwo bes4( a8 g fis a) } >> \oneVoice | % p05_s1_b3
  g2 g'8 a' | % p05_s1_b4
  << { \voiceOne d''2. } \new Voice { \voiceTwo bes'4( a'8 g' fis' a') } >> \oneVoice | % p05_s1_b5
  << { \voiceOne g'2 ees'4 } \new Voice { \voiceTwo d'4( c'8 bes a c') } >> \oneVoice | % p05_s1_b6
  << { \voiceOne d'2. } \new Voice { \voiceTwo bes4( a8 g fis a) } >> \oneVoice | % p05_s1_b7
  g2-> c''8\< d''\! | % p05_s2_b1
  << { \voiceOne g''2. } \new Voice { \voiceTwo ees''4(\> d''8 c'' b'! d'')\! } >> \oneVoice | % p05_s2_b2
  << { \voiceOne c''2 r4 } \new Voice { \voiceTwo g'4( f'8 ees' d' c') } >> \oneVoice | % p05_s2_b3
  << { \voiceOne d''2. } \new Voice { \voiceTwo bes'4( a'8 g' fis' a') } >> \oneVoice | % p05_s2_b4
  << { \voiceOne g'2 r4 } \new Voice { \voiceTwo d'4( c'8 bes a g) } >> \oneVoice | % p05_s2_b5
  << { \voiceOne g'2. } \new Voice { \voiceTwo ees'4( d'8 c' b! d') } >> \oneVoice | % p05_s2_b6
  << { \voiceOne c'2 r4 } \new Voice { \voiceTwo g4( \clef bass f8 ees d c) } >> \oneVoice | % p05_s2_b7
  << { \voiceOne d'2. } \new Voice { \voiceTwo bes4(\> a8 g fis a)\! } >> \oneVoice | % p05_s3_b1
  << { \voiceOne g2 r4 } \new Voice { \voiceTwo d4( c8 bes, a, g,) } >> \oneVoice | % p05_s3_b2
  aes,4(\p bes,8 c d ees) | % p05_s3_b3
  f4->( ees8 d c b,!) | % p05_s3_b4
  c4( d8 ees f g) | % p05_s3_b5
  aes4->( g8 f ees d) | % p05_s3_b6
  f4( g8 a bes c') | % p05_s3_b7
  c'4->(\< bes8 a g fis)\! | % p05_s3_b8
  c'4->(\< bes8 a! g fis)\! | % p05_s4_b1
  <fis c'>4-> r4 \clef treble g'8 a' | % p05_s4_b2
  << { \voiceOne d''2.-> } \new Voice { \voiceTwo bes'4( a'8 g' fis' a') } >> \oneVoice | % p05_s4_b3
  << { \voiceOne g'2 ees'4 } \new Voice { \voiceTwo d'4( c'8 bes a c') } >> \oneVoice | % p05_s4_b4
  << { \voiceOne d'2. } \new Voice { \voiceTwo bes4( a8 g fis a) } >> \oneVoice | % p05_s4_b5
  g2-> g'8 a' | % p05_s4_b6
  << { \voiceOne d''2.-> } \new Voice { \voiceTwo bes'4( a'8 g' fis' a') } >> \oneVoice | % p05_s4_b7
  << { \voiceOne g'2 ees'4 } \new Voice { \voiceTwo d'4( c'8 bes a c') } >> \oneVoice | % p05_s4_b8
  << { \voiceOne d'2. } \new Voice { \voiceTwo bes4( a8 g fis a) } >> \oneVoice | % p05_s5_b1
  g2-> e''!8 f'' | % p05_s5_b2
  << { \voiceOne bes''2. } \new Voice { \voiceTwo g''4(\f f''8 e''! dis'' g'') } >> \oneVoice | % p05_s5_b3
  c''!4( cis''8 d'' e''! g') | % p05_s5_b4
  << { \voiceOne f''2. } \new Voice { \voiceTwo d''4( c''8 b'! ais' d'') } >> \oneVoice | % p05_s5_b5
  f'4( b'!8 c'' d'' f') | % p05_s5_b6
  << { \voiceOne a'2. } \new Voice { \voiceTwo f'4( e'!8 d' cis' d') } >> \oneVoice | % p05_s5_b7
  << { \voiceOne d''2-> gis'!4 } \new Voice { \voiceTwo gis'4( e'!8 d' cis' d') } >> \oneVoice | % p05_s5_b8
  << { \voiceOne a'2. } \new Voice { \voiceTwo f'4( e'!8 d' cis' e') } >> \oneVoice | % p05_s6_b1
  d'2 g'8\mf a' || % p05_s6_b2
  << { \voiceOne d''2. } \new Voice { \voiceTwo bes'4( a'8 g' fis' a') } >> \oneVoice | % p05_s6_b3
  << { \voiceOne g'2 ees'4 } \new Voice { \voiceTwo d'4( c'8 bes a c') } >> \oneVoice | % p05_s6_b4
  << { \voiceOne d'2. } \new Voice { \voiceTwo bes4( a8 g fis a) } >> \oneVoice | % p05_s6_b5
  g2-> g'8 a' | % p05_s6_b6
  << { \voiceOne d''2. } \new Voice { \voiceTwo bes'4( a'8 g' fis' a') } >> \oneVoice | % p05_s6_b7
  << { \voiceOne g'2 ees'4 } \new Voice { \voiceTwo d'4( c'8 bes a c') } >> \oneVoice | % p05_s6_b8
  << { \voiceOne d'2. } \new Voice { \voiceTwo bes4( a8 g fis a) } >> \oneVoice | % p05_s7_b1
  g2-> fis8 g | % p05_s7_b2
  aes4( bes8 c' d' ees') | % p05_s7_b3
  << { \voiceOne f'!4( ees'8 d' c' b) } \new Voice { \voiceTwo b!2 s4 } >> \oneVoice | % p05_s7_b4
  c'4( d'8 ees' f' g') | % p05_s7_b5
  << { \voiceOne a'2 r4 } \new Voice { \voiceTwo ees'4( d'8 c' bes a) } >> \oneVoice | % p05_s7_b6
  d'4( e'!8 fis' g' aes') | % p05_s7_b7

  % ===== Page 06 (pages_v3.p06) =====
  << { \voiceOne aes'4-> s2 } \new Voice { \voiceTwo g'4( bes'8 c'' d'' ees'') } >> \oneVoice | % p06_s1_b1
  << { \voiceOne f''4( ees''8 d'' c'' b'!) } \new Voice { \voiceTwo b'!2 s4 } >> \oneVoice | % p06_s1_b2
  << { \voiceOne g''4( f''8 ees'' d'' c'') } \new Voice { \voiceTwo c''2 s4 } >> \oneVoice | % p06_s1_b3
  << { \voiceOne g'4( a'!8 b'! c'' des'') } \context Voice = "p06_s1_v2" { \voiceTwo s2 <ees' g'>4( } >> \oneVoice | % p06_s1_b4
  << { \voiceOne des''4->( ees''8 f'' g'' aes'') } \context Voice = "p06_s1_v3" { \voiceThree \stemDown bes'4 s2 } \context Voice = "p06_s1_v2" { \voiceTwo <ees' g'>2) s4 } >> \oneVoice | % p06_s1_b5
  << { \voiceOne bes''4( aes''8 g'' f'' ees'') } \context Voice = "p06_s1_v2" { \voiceTwo d''!2 <g' bes'>4( } >> \oneVoice | % p06_s1_b6
  << { \voiceOne c'''4( bes''8 aes'' g'' f'') } \context Voice = "p06_s1_v2" { \voiceTwo <aes' c'' f''>2) s4 } >> \oneVoice | % p06_s1_b7
  r4 <fis'' c''' ees''' fis'''>2\sf | % p06_s2_b1
  <fis'' c''' ees''' fis'''>2\sf g''8\ff a'' | % p06_s2_b2
  << { \voiceOne d'''2. } \new Voice { \voiceTwo bes''4-> a''8 g'' fis'' a'' } >> \oneVoice | % p06_s2_b3
  << { \voiceOne g''2 ees''4 } \new Voice { \voiceTwo d''4-> c''8 bes' a' c'' } >> \oneVoice | % p06_s2_b4
  << { \voiceOne d''2. } \new Voice { \voiceTwo bes'4-> a'8 g' fis' a' } >> \oneVoice | % p06_s2_b5
  g'2 g''8 a'' | % p06_s2_b6
  << { \voiceOne d'''2. } \new Voice { \voiceTwo bes''4-> a''8 g'' fis'' a'' } >> \oneVoice | % p06_s2_b7
  << { \voiceOne g''2 ees''4 } \new Voice { \voiceTwo d''4-> c''8 bes' a' c'' } >> \oneVoice | % p06_s3_b1
  << { \voiceOne d''2. } \new Voice { \voiceTwo bes'4-> a'8 g' fis' a' } >> \oneVoice | % p06_s3_b2
  g'2 c'''8 d''' | % p06_s3_b3
  << { \voiceOne g'''2. } \new Voice { \voiceTwo ees'''4-> d'''8 c''' b''! d''' } >> \oneVoice | % p06_s3_b4
  << { \voiceOne c'''2 r4 } \new Voice { \voiceTwo g''4-> f''8 ees'' d'' c'' } >> \oneVoice | % p06_s3_b5
  << { \voiceOne d'''2. } \new Voice { \voiceTwo bes''4-> a''8 g'' fis'' a'' } >> \oneVoice | % p06_s3_b6
  << { \voiceOne g''2 r4 } \new Voice { \voiceTwo d''4-> c''8 bes' a' g' } >> \oneVoice | % p06_s3_b7
  << { \voiceOne g''2.^\markup { \italic "ritard." } } \new Voice { \voiceTwo ees''4-> d''8 c'' b'! d'' } >> \oneVoice | % p06_s4_b1
  << { \voiceOne c''2 r4 } \new Voice { \voiceTwo g'4-> f'8 ees' d' c' } >> \oneVoice | % p06_s4_b2
  << { \voiceOne d''2. } \new Voice { \voiceTwo bes'4-> a'8 g' fis' a' } >> \oneVoice | % p06_s4_b3
  << { \voiceOne g'2 <d' f'!>4 } \new Voice { \voiceTwo d'4-> c'8( bes) a( bes) } >> \oneVoice \bar "||" % p06_s4_b4
  \tempo "Erstes Tempo." 2. = 76 <f bes d' f'>4\f-> f8( bes d' f') | % p06_s4_b5
  <f c' f'>4-> c'8( f' a' c'') | % p06_s4_b6
  <d' b'! d''>4-.\< <d' bes' d''>-. <e'! b'! e''!>-.\! | % p06_s4_b7
  <f' a' f''>2 <bes ees' g' bes'>4-. | % p06_s5_b1
  <bes ees' g' bes'>4 bes8( ees' g' bes') | % p06_s5_b2
  <bes f' bes'>4 f'8( bes' d'' f'') | % p06_s5_b3
  <g' e''! g''>4-.\< <g' ees'' g''>-. <a' ees'' a''>-.\! | % p06_s5_b4
  <bes' d'' f'' bes''>2 <g' g''>4-. \bar "||" % p06_s5_b5
  <g' g''>2\f <f' aes' b'!>4 | % p06_s5_b6
  << { \voiceOne b'!2 } \new Voice { \voiceTwo <f' aes'>4\sf <ees' g'>8( d') } >> \oneVoice <ees' g' c''>4 | % p06_s5_b7
  <ees' g' c''>2 <c' ees' fis'>4 | % p06_s6_b1
  << { \voiceOne fis'2 } \new Voice { \voiceTwo <c' ees'>4\sf <bes d'>8( a) } >> \oneVoice <bes d' g'>4 | % p06_s6_b2
  <bes d' g'>2.-> | % p06_s6_b3
  <aes ees' g'>2.->( | % p06_s6_b4
  <aes c' f'>4)\< <aes c' d' f'> <aes c' ees' f'>\! | % p06_s6_b5
  <aes c' d' f'>4 <g f' g'>-. <g ees' g'>-. | % p06_s6_b6
  <g ees' g'>4 g8( c' ees' g') | % p06_s6_b7
  <g d' g'>4 d'8( g' bes' d'') | % p06_s7_b1
  <c' g' c''>4-. <c' ges' c''>-. <f' bes' d''>-. | % p06_s7_b2
  <ees' bes' ees''>4 <bes ees' g' bes'>-. <bes ees' g' bes'>-. | % p06_s7_b3
  <bes ees' g' bes'>4 bes8( ees' g' bes') | % p06_s7_b4
  <bes f' bes'>4 f'8( bes' d'' f'') | % p06_s7_b5
  <g' e''! g''>4-.\< <g' ees'' g''>-. <a' ees'' a''>-.\! | % p06_s7_b6
  \partial 2 <bes' d'' bes''>2\mark \markup { \center-column { \italic "Kurze Pause." \musicglyph "scripts.ufermata" } } \bar "||" % p06_s7_b7

  % ===== Page 07 (pages_v3.p07) =====
  \key fis \major \partial 4 \tempo "Tempo wie vorher." <ais fis' ais'>4\f | % p07_s1_p
  <ais fis' ais'>4-> <ais cis'>8 <ais cis'> <ais cis'>4 | % p07_s1_b1
  <ais cis'>4 <dis' fis' b'>8 <dis' fis' b'> <dis' fis' b'>4 | % p07_s1_b2
  <dis' fis' b'>4-> <cis' fis' ais'>8 <cis' fis' ais'> <cis' fis' ais'>4 | % p07_s1_b3
  <cis' fis' ais'>4 <cis' fis' ais'>8 <cis' fis' ais'> <cis' fis' ais'>4 | % p07_s1_b4
  <cis' eis' ais'>4-> <b gis'>8 <b gis'> <b gis'>4 | % p07_s1_b5
  <b gis'>4 <b dis' fis'> <b eis' gis'> | % p07_s1_b6
  <ais fis' ais'>4-> <ais cis'>8 <ais cis'> <ais cis'>4 | % p07_s1_b7
  <ais cis'>4 <ais cis' fis' ais'>8 <ais cis' fis' ais'> <ais cis' fis' ais'>4 | % p07_s1_b8
  <ais cis' fis' ais'>4-> <ais cis'>8 <ais cis'> <ais cis'>4 | % p07_s2_b1
  <ais cis'>4 <dis' fis' b' dis''>8 <dis' fis' b' dis''> <dis' fis' b' dis''>4 | % p07_s2_b2
  <dis' fis' b' dis''>4-> <cis' fis' ais' cis''>8 <cis' fis' ais' cis''> <cis' fis' ais' cis''>4 | % p07_s2_b3
  <cis' fis' ais' cis''>4\< <cis' fis' ais' cis''>8 <cis' fis' ais' cis''> <cis' fis' ais' cis''>4 | % p07_s2_b4
  <dis' fis' ais' cis''>4->\! <dis' fis' b'>8 <dis' fis' b'> <dis' fis' b'>4 | % p07_s2_b5
  <dis' fis' b'>4 <cis' eis' ais'> <b cis' eis' gis'> | % p07_s2_b6
  <ais cis' fis'>4-> <ais cis'>8 <ais cis'> <ais cis'>4 | % p07_s2_b7
  <ais cis'>4 r4 <b b'>4\f \bar "||" % p07_s2_b8
  <b b'>2\< <b b'>4 | % p07_s3_b1
  <b b'>4. <e' b'>8 <e' b'>4 | % p07_s3_b2
  <e' b'>4.\! <dis' b'>8 <dis' b'>4 | % p07_s3_b3
  <dis' b'>4 r4 <b b'>4-. | % p07_s3_b4
  <b b'>2\< <b b'>4 | % p07_s3_b5
  <b b'>4. <gis' b'>8 <gis' b'>4 | % p07_s3_b6
  <gis' b'>4.->\! <fis' b'>8 <fis' b'>4 | % p07_s3_b7
  <fis' b'>4 r4 b8-. fis8-. | % p07_s3_b8
  b4-. r8 <dis' fis'>8\< <dis' fis'>4 | % p07_s4_b1
  <dis' fis'>4. <dis' fisis'>8 <dis' fisis'>4 | % p07_s4_b2
  <dis' fisis'>4. <dis' gis'>8 <dis' gis'>4 | % p07_s4_b3
  <dis' gis'>4\! r4 \change Staff = "lh" \voiceOne gis8-. dis8-. \change Staff = "rh" \oneVoice | % p07_s4_b4
  \change Staff = "lh" \voiceOne gis4-. \change Staff = "rh" \oneVoice r8 <bis dis'>8\< <bis dis'>4 | % p07_s4_b5
  <bis dis'>4. <cis' eis'>8 <cis' eis'>4 | % p07_s4_b6
  <dis' fis'>4.-> <cis' eis'>8 <cis' eis'>4 | % p07_s4_b7
  <cis' eis'>4\! r4 cis'8-. gis8-. | % p07_s4_b8
  cis'4-. \bar "||" \key des \major  % p07_s4_b9
  r8 <f' aes'>8 <f' aes'>4 | % p07_s5_b1
  <f' aes'>4.\< <a' f''>8 <a' f''>4 | % p07_s5_b2
  <a' f''>4. <bes' f''>8 <bes' f''>4 | % p07_s5_b3
  <bes' f''>4\! r4 bes8-. f8-. | % p07_s5_b4
  bes4-. r8 <d' f'>8\< <d' f'>4 | % p07_s5_b5
  <d' f'>4. <e' g'>8 <e' g'>4 | % p07_s5_b6
  <f' aes'>4.-> <e' g'>8 <e' g'>4 | % p07_s5_b7
  <e' g'>4\! r8 e'8-. e'4-. \bar "||" % p07_s5_b8
  \key aes \major <c' ees' aes'>4.\ff <c' ees' aes'>8 <c' ees' aes'>4 | % p07_s6_b1
  <e' g' bes' c''>4. <ees' f' aes' bes'>8 <ees' f' aes' bes'>4 | % p07_s6_b2
  <ees' aes' c'' ees''>2\sf <ees' aes' c''>4 | % p07_s6_b3
  <ees' aes'>4. <aes ees' aes'>8 <aes ees' aes'>4 | % p07_s6_b4
  <aes des' f'>4. <des' f' bes' des''>8 <des' f' bes' des''>4 | % p07_s6_b5
  <c' ees' aes' c''>4. <des' ees' g' bes'>8 <des' ees' g' bes'>4 | % p07_s6_b6
  <c' ees' aes'>4. <aes c'>8 <aes c'>4 | % p07_s6_b7
  <aes c'>4 r8 ees'8-. aes4-. \bar "||" % p07_s6_b8
  des'2\f <des' des''>4 | % p07_s7_b1
  <des' des''>4.\< <ges' des''>8 <ges' des''>4 | % p07_s7_b2
  <ges' des''>4.->\! <f' des''>8 <f' des''>4 | % p07_s7_b3
  <f' des''>4 r4 des'8-. aes8-. | % p07_s7_b4
  des'2 <des' des''>4 | % p07_s7_b5
  <des' des''>4. <bes' des''>8 <bes' des''>4 | % p07_s7_b6
  <bes' des''>4.-> <aes' des''>8 <aes' des''>4 | % p07_s7_b7
  <aes' des''>4 r4 des'8-. aes8-. | % p07_s7_b8

  % ===== Page 08 (pages_v3.p08) =====
  des'4 r8\< <f' aes'>8 <f' aes'>4 | % p08_s1_b1
  <f' aes'>4. <a'! f''>8 <a' f''>4\! | % p08_s1_b2
  <a'! f''>4. <bes' f''>8 <bes' f''>4 | % p08_s1_b3
  <bes' f''>4 r4 bes8-. f8-. | % p08_s1_b4
  bes4-. r8\< <d'! f'>8 <d' f'>4 | % p08_s1_b5
  <d'! f'>4. <e'! g'>8 <e' g'>4 | % p08_s1_b6
  <f' aes'>4.^>\! <e'! g'>8 <e' g'>4 | % p08_s1_b7
  <e'! g'>4 r4 e'8-. c'8-. | % p08_s1_b8
  ees'4-. r8\< <g' bes'>8 <g' bes'>4 | % p08_s2_b1
  <g' bes'>4. <b'! g''!>8 <b' g''>4\! | % p08_s2_b2
  <b' g''>4._> <c'' g''>8 <c'' g''>4 | % p08_s2_b3
  <c'' g''>4 r4 c'8-. g8-. | % p08_s2_b4
  c'4-. r8\< <e'! g'>8 <e' g'>4 | % p08_s2_b5
  <e'! g'>4. <f' a'! c''>8 <g' bes' c''>4\! | % p08_s2_b6
  <g' bes' c''>4.^> <f' a'! c''>8 <f' a' c''>4 | % p08_s2_b7
  <f' a'! c''>4 <f f'>4-. <f f'>4-. \bar "||" \key bes \major % p08_s2_b8
  \tempo "Höchst lebhaft." g'4\f\< f8 ges a c' | % p08_s3_b1
  ees'4 f'8 ges' a' c'' | % p08_s3_b2
  ees''4^\markup { \dynamic sf } c''8 aes' g' f' | % p08_s3_b3
  ees'4\! s2 | % p08_s3_b4
  s4\sf \change Staff = "lh" a8 bes \change Staff = "rh" ees' g' | % p08_s3_b5
  bes'4 a'8 bes' ees'' g'' | % p08_s3_b6
  bes''4\sf\! g''8 ees'' bes' g' | % p08_s3_b7
  ees'4 bes8 g bes g | % p08_s3_b8
  <g c' ees' f' g'>4 g8 c' ees' f' | % p08_s4_b1
  <g f' g'>2.^> | % p08_s4_b2
  <aes ees' aes'>4\< a!8 ees' ges' a'! | % p08_s4_b3
  <bes f' bes'>2 <b! f' aes' b'!>4 | % p08_s4_b4
  <c' g' c''>4 c'8 g' bes' c'' | % p08_s4_b5
  <cis' g' bes' cis''>2\! <g' bes' c'' g''>4 | % p08_s4_b6
  r4 <f' bes' d'' f''>4-.\f <c' ees' f' a'>4-.\f | % p08_s4_b7
  \partial 2 <d' f' bes'>4-.\f r4 \bar "||" \key ees \major % p08_s4_b8
  \partial 4 <g ees' g'>8-.\p( r8 | % p08_s5_b1_p
  \voiceOne <aes' ees'' aes''>2) <bes' ees'' bes''>8-.( r8 \oneVoice | % p08_s5_b2
  <aes ees' g' bes'>2) <a! e'! a'!>8-.( r8 | % p08_s5_b3
  \voiceOne <a'! e''! a''!>2) <bes' ees'' bes''>8-.( r8 \oneVoice | % p08_s5_b4
  <bes ees' g' bes'>2) <c' g' bes'>8-.( r8 | % p08_s5_b5
  \voiceOne <c'' aes'' c'''>2) <des'' ges'' des'''>8-.( r8 \oneVoice | % p08_s5_b6
  <des' g' bes' des''>2) <c' g' bes'>8-.( r8 | % p08_s5_b7
  \voiceOne <c'' aes'' c'''>2) <bes' ees'' bes''>8-.( r8 \oneVoice | % p08_s5_b8
  <bes ees' g' bes'>2) <g bes ees' g'>8-.( r8 | % p08_s5_b9
  \voiceOne <aes' ees'' aes''>2) <g' ees'' g''>8-.( r8 \oneVoice | % p08_s5_b10
  <aes ees' g'>2) <f bes f'>8-.( r8 | % p08_s6_b1
  \voiceOne <f' bes' d'' g''>2)\> <g' bes' f''>8-.( r8 \oneVoice | % p08_s6_b2
  \voiceOne \change Staff = "lh" <bes c' e'!>2)\! <a c' ees'>8-.( s8 \change Staff = "rh" \oneVoice | % p08_s6_b3
  <f' a' c'' ees''>2) \voiceOne \change Staff = "lh" <g bes c'>8-.( s8 \change Staff = "rh" \oneVoice | % p08_s6_b4
  <g' bes' c'' des''>2) \voiceOne \change Staff = "lh" <ees c'>8-.( s8 \change Staff = "rh" \oneVoice | % p08_s6_b5
  <ees' c''>2) \voiceOne \change Staff = "lh" <d bes>8-.( s8 \change Staff = "rh" \oneVoice | % p08_s6_b6
  \partial 2 <f' d''>2) \bar "||" % p08_s6_b7
  \partial 4 <bes bes'>8-.( r8 | % p08_s6_b8_p
  \voiceOne <bes' bes''>2) <des'' bes''>8-.( r8 \oneVoice | % p08_s6_b9
  <ces' bes'>2) <c'! bes'>8-.( r8 | % p08_s6_b10
  \voiceOne <c'' bes''>2) <ees'' bes''>8-.( r8 \oneVoice | % p08_s7_b1
  <ees' bes'>2) <e'! b'!>8-.( r8 | % p08_s7_b2
  \voiceOne <e'' b''>2) <ees'' bes''>8-.( r8 \oneVoice | % p08_s7_b3
  <ees' bes'>2) <e'! bes'>8-.( r8 | % p08_s7_b4
  \voiceOne <bes' e''! bes''>2) <f' bes'>8-.( r8 \oneVoice | % p08_s7_b5
  \voiceOne <bes' f'' bes''>2) <f'' c''' f'''>8-.\p( r8 \oneVoice | % p08_s7_b6
  <ees' bes' ees''>2) <c' g' d''>8-.( r8 | % p08_s7_b7
  \voiceOne <ees'' aes'' ees'''>2) <d'' f'' bes''>8-.( r8 \oneVoice | % p08_s7_b8
  <c' g' c''>2) <bes g' bes'>8-.( r8 | % p08_s7_b9
  \voiceOne <bes' f'' aes'' c'''>2) <aes' ees'' aes''>8-. r8 \oneVoice | % p08_s7_b10

  % ===== Page 09 (pages_v3.p09) =====
  \context Voice = "rhA" { \oneVoice <aes d' f' aes'>2 <g e'! g'>8\staccato( r8 } | % p09_s1_b1
  << \context Voice = "rhA" { \voiceOne <aes' ees'' g''!>2) <f' c'' f''>8\staccato( r8 } \context Voice = "rhB" { \voiceTwo <bes des'>2 <g bes>8\staccato r8 } >> | % p09_s1_b2
  \context Voice = "rhA" { \oneVoice <f c' f'>2) <f c' ees'>8\staccato( r8 } | % p09_s1_b3
  \context Voice = "rhA" { \oneVoice <f bes d'>8\staccato) r8 r4 <g ees' g'>8\staccato( r8 } | % p09_s1_b4
  \context Voice = "rhA" { \oneVoice <g' ees'' g''>2) <bes' d'' aes''>8\staccato( r8 } | % p09_s1_b5
  \context Voice = "rhA" { \oneVoice <aes d' aes'>2) <a! e'! a'!>8\staccato( r8 } | % p09_s1_b6
  \context Voice = "rhA" { \oneVoice <a'! e''! a''!>2) <bes' f'' bes''>8\staccato( r8 } | % p09_s1_b7
  \context Voice = "rhA" { \oneVoice <bes ees' bes'>2)\< <c' g' c''>8\staccato( r8 } | % p09_s1_b8
  \context Voice = "rhA" { \oneVoice <c'' g'' c'''>2) <des'' aes'' des'''>8\staccato( r8\! } | % p09_s1_b9
  \context Voice = "rhA" { \oneVoice <ees' g' des''>2) <c' g' bes'>8\staccato( r8 } | % p09_s1_b10
  \context Voice = "rhA" { \oneVoice <c'' aes'' c'''>2) <bes' f'' bes''>8\staccato( r8 } | % p09_s2_b1
  \context Voice = "rhA" { \oneVoice <bes ees' g' bes'>2) <aes bes d' g'>8\staccato( r8 } | % p09_s2_b2
  \context Voice = "rhA" { \oneVoice <g' ees'' g''>2)\> <g' ees'' g''>8\staccato( r8\! } | % p09_s2_b3
  \context Voice = "rhA" { \oneVoice <g bes f'>2) <f bes f'>8\staccato( r8 } | % p09_s2_b4
  \context Voice = "rhA" { \oneVoice <ees' g' c'' ees''>2) <g' b'! ees''>8\staccato( r8 } | % p09_s2_b5
  \context Voice = "rhA" { \oneVoice s2) s4 } | % p09_s2_b6
  \context Voice = "rhA" { \oneVoice <f' bes' d'' f''>2 s4 } | % p09_s2_b7
  \context Voice = "rhA" { \oneVoice <g' bes' c'' d''>2\> s4 } | % p09_s2_b8
  \context Voice = "rhA" { \oneVoice <f' c''>2 s4\! } | % p09_s2_b9
  \context Voice = "rhA" { \oneVoice <ees' bes'>2 bes'8\f\staccato r8 } \bar "||" % p09_s2_b10
  \context Voice = "rhA" { \oneVoice c''!2( d''8) r8 } | % p09_s3_b1
  \context Voice = "rhA" { \oneVoice c'2( cis'8) r8 } | % p09_s3_b2
  \context Voice = "rhA" { \oneVoice dis''2(\< e''8) r8 } | % p09_s3_b3
  \context Voice = "rhA" { \oneVoice d'2( e'8) r8 } | % p09_s3_b4
  \context Voice = "rhA" { \oneVoice e''2( f''8) r8 } | % p09_s3_b5
  \context Voice = "rhA" { \oneVoice e'2( e'!8) r8\! } | % p09_s3_b6
  \context Voice = "rhA" { \oneVoice e''!2( g''8) r8 } | % p09_s3_b7
  << \context Voice = "rhA" { \voiceOne c''2 <g ees' g'>8\staccato( r8 } \context Voice = "rhB" { \voiceTwo <g' bes'>2 s4 } >> | % p09_s3_b8
  << \context Voice = "rhA" { \voiceOne <d'' f'' a''>2) <g' bes' d'' a''>8\staccato( r8 } \context Voice = "rhB" { \voiceTwo <ees' g' c''>2 s4 } >> | % p09_s3_b9
  \context Voice = "rhA" { \oneVoice <a c' ees' g'>2) <a! e'! a'!>8\staccato( r8 } | % p09_s3_b10
  << \context Voice = "rhA" { \voiceOne <a'! e''! b''!>2)\> <b'! e'' a''>8\staccato( r8\! } \context Voice = "rhB" { \voiceTwo <gis' b'!>2 <g'! bes'>8\staccato r8 } >> | % p09_s4_b1
  \context Voice = "rhA" { \oneVoice <bes d' bes'>2) <c' g' c''>8\staccato( r8 } | % p09_s4_b2
  << \context Voice = "rhA" { \voiceOne <c'' aes'' c'''>2) <aes' des'' des'''>8\staccato( r8 } \context Voice = "rhB" { \voiceTwo <g' bes'>2 <g' bes'>8\staccato r8 } >> | % p09_s4_b3
  \context Voice = "rhA" { \oneVoice <cis'! fis'! cis''!>2) <c'! g'! c''!>8\staccato\<( r8 } | % p09_s4_b4
  << \context Voice = "rhA" { \voiceOne <cis'' fis'' cis'''>2)\! <d'' gis'' c'''!>8\staccato( r8 } \context Voice = "rhB" { \voiceTwo <a' d''>2_\markup { \italic "ritard." } <a' d''>8\staccato r8 } >> | % p09_s4_b5
  \context Voice = "rhA" { \oneVoice <d' a'! d''>2) <d' bes' d''>8\staccato r8 } | % p09_s4_b6
  \context Voice = "rhA" { \oneVoice <ees'' bes'' ees'''>2. } | % p09_s4_b7
  << \context Voice = "rhA" { \voiceOne f'''2. } \context Voice = "rhB" { \voiceTwo ees''4( c''' bes'') } >> | % p09_s4_b8
  \context Voice = "rhA" { \oneVoice <a''! f'''>4\staccato r4 <d'' aes'' d'''>4\staccato } | % p09_s4_b9
  << \context Voice = "rhA" { \voiceOne <ees'' g'' ees'''>4\staccato r4 s4 } \context Voice = "rhB" { \voiceTwo s2 bes4( } >> \bar "||" % p09_s4_b10
  << \context Voice = "rhA" { \voiceOne r4 r4 f'4\<( } \context Voice = "rhB" { \voiceTwo c'2) b!4~ } >> | % p09_s5_b1
  << \context Voice = "rhA" { \voiceOne g'2\> s4 } \context Voice = "rhB" { \voiceTwo b2 bes4~ } >> | % p09_s5_b2
  << \context Voice = "rhA" { \voiceOne s2)\! s4 } \context Voice = "rhB" { \voiceTwo <bes c'>2 <g bes>4~ } >> | % p09_s5_b3
  << \context Voice = "rhA" { \voiceOne <g g'>4 r4 s4 } \context Voice = "rhB" { \voiceTwo g4 r4 d'4( } >> | % p09_s5_b4
  << \context Voice = "rhA" { \voiceOne r4 r4 g'4\<( } \context Voice = "rhB" { \voiceTwo d'2) cis'!4~ } >> | % p09_s5_b5
  << \context Voice = "rhA" { \voiceOne a'!2\> s4 } \context Voice = "rhB" { \voiceTwo cis'2 <c'! d'>4~ } >> | % p09_s5_b6
  << \context Voice = "rhA" { \voiceOne s2)\! s4 } \context Voice = "rhB" { \voiceTwo <c' d'>2 <bes c'>4~ } >> | % p09_s5_b7
  << \context Voice = "rhA" { \voiceOne bes'4 r4 r4 } \context Voice = "rhB" { \voiceTwo <bes c'>4 r4 bes4~ } >> | % p09_s5_b8
  << \context Voice = "rhA" { \voiceOne r4 r4 ges'4( } \context Voice = "rhB" { \voiceTwo bes2 <ges bes>4 } >> | % p09_s5_b9
  << \context Voice = "rhA" { \voiceOne ges'2.~ } \context Voice = "rhB" { \voiceTwo <aes ces'>2 <ges bes>4~ } >> | % p09_s5_b10
  << \context Voice = "rhA" { \voiceOne ges'2) ges'4( } \context Voice = "rhB" { \voiceTwo <ges bes>2 <aes ces' ees'>4 } >> | % p09_s5_b11
  << \context Voice = "rhA" { \voiceOne ges'2.~ } \context Voice = "rhB" { \voiceTwo <des' f'>2 <bes des'>4~ } >> | % p09_s6_b1
  << \context Voice = "rhA" { \voiceOne ges'2) ges'4( } \context Voice = "rhB" { \voiceTwo <bes des'>2 <aes ces'>4 } >> | % p09_s6_b2
  << \context Voice = "rhA" { \voiceOne ges'2.~ } \context Voice = "rhB" { \voiceTwo <aes ces'>2 <ges bes>4~ } >> | % p09_s6_b3
  << \context Voice = "rhA" { \voiceOne ges'2) ges'4( } \context Voice = "rhB" { \voiceTwo <ges bes>2 <aes ces'>4 } >> | % p09_s6_b4
  << \context Voice = "rhA" { \voiceOne ges'4) r4 f'4( } \context Voice = "rhB" { \voiceTwo <aes c'>4 r4 s4 } >> | % p09_s6_b5
  << \context Voice = "rhA" { \voiceOne r4) r4 f'4( } \context Voice = "rhB" { \voiceTwo e'2 e'!4~ } >> | % p09_s6_b6
  << \context Voice = "rhA" { \voiceOne ges'2) f'4( } \context Voice = "rhB" { \voiceTwo e'2 d'4~ } >> | % p09_s6_b7
  << \context Voice = "rhA" { \voiceOne f'2) g'4( } \context Voice = "rhB" { \voiceTwo d'2 c'4~ } >> | % p09_s6_b8
  << \context Voice = "rhA" { \voiceOne g'4) r4 g'4( } \context Voice = "rhB" { \voiceTwo c'4 r4 s4 } >> | % p09_s6_b9
  << \context Voice = "rhA" { \voiceOne r4) r4 bes'4( } \context Voice = "rhB" { \voiceTwo g'2 g'4~ } >> | % p09_s6_b10
  << \context Voice = "rhA" { \voiceOne c''2 a'!4) } \context Voice = "rhB" { \voiceTwo g'2 g'4~ } >> | % p09_s6_b11
  << \context Voice = "rhA" { \voiceOne a'2 g'4( } \context Voice = "rhB" { \voiceTwo g'2 f'4~ } >> | % p09_s7_b1
  << \context Voice = "rhA" { \voiceOne <f' g'>4) r4 g'4( } \context Voice = "rhB" { \voiceTwo f'4 r4 f'4~ } >> | % p09_s7_b2
  << \context Voice = "rhA" { \voiceOne g'2) a'4( } \context Voice = "rhB" { \voiceTwo f'2 f'4~ } >> | % p09_s7_b3
  << \context Voice = "rhA" { \voiceOne a'2) a'4( } \context Voice = "rhB" { \voiceTwo f'2 e'4~ } >> | % p09_s7_b4
  << \context Voice = "rhA" { \voiceOne g'2) g'4( } \context Voice = "rhB" { \voiceTwo e'2 e'4~ } >> | % p09_s7_b5
  << \context Voice = "rhA" { \voiceOne g'4) r4 f'4( } \context Voice = "rhB" { \voiceTwo e'4 <b! d'>4 <c' ees'>4~ } >> | % p09_s7_b6
  << \context Voice = "rhA" { \voiceOne f'2) ees'4( } \context Voice = "rhB" { \voiceTwo <c' ees'>2 <bes des'>4 } >> | % p09_s7_b7
  << \context Voice = "rhA" { \voiceOne a'2) <e' g'>4 } \context Voice = "rhB" { \voiceTwo <a c'>2 c'4 } >> | % p09_s7_b8
  \context Voice = "rhA" { \oneVoice <c' ees' f'>2 <aes c' ees' g'>4\staccato } | % p09_s7_b9
  \partial 2 \context Voice = "rhA" { \oneVoice <bes ees'>4\staccato r4 } \bar "||" % p09_s7_b10

  % ===== Page 10 (pages_v3.p10) =====
  \key bes \major \partial 4 \tempo "Tempo wie im Anfang." 2. = 76 <f bes d' f'>4\f | % p10_s1_p
  <f bes d' f'>4 f8( bes d' f') | % p10_s1_b1
  <f c' f'>4 c'8( f' a' c'') | % p10_s1_b2
  <d' b' d''>4-._\< <d' bes' d''>4-. <e'! b'! e''!>4-. | % p10_s1_b3
  <f' a' f''>2\! <bes ees' g' bes'>4 | % p10_s1_b4
  <bes ees' g' bes'>4 bes8( ees' g' bes') | % p10_s1_b5
  <bes f' bes'>4 f'8( bes' d'' f'') | % p10_s1_b6
  <g' e'' g''>4-._\< <g' ees'' g''>4-. <a' ees'' a''>4-. | % p10_s1_b7
  <bes' d'' bes''>2\! <g' g''>4 \bar "||" % p10_s1_b8
  <g' g''>2\f <f' aes' b'>4 | % p10_s2_b1
  << { \voiceOne b'!2 } \new Voice { \voiceTwo <f' aes'>4\sf <ees' g'>8( d') } >> \oneVoice <ees' g' c''>4 | % p10_s2_b2
  <ees' g' c''>2 <c' ees' fis'>4 | % p10_s2_b3
  << { \voiceOne fis'2 } \new Voice { \voiceTwo <c' ees'>4\sf <bes d'>8( a) } >> \oneVoice <bes d' g'>4 | % p10_s2_b4
  <bes d' g'>2.-> | % p10_s2_b5
  <aes ees' g'>2.->( | % p10_s2_b6
  <aes c' f'>4) <aes c' d' f'>4 <aes c' ees' f'>4 | % p10_s2_b7
  <aes c' d' f'>4 <g f' g'>4-. <g ees' g'>4-. | % p10_s2_b8
  <f bes d' f'>4 f8( bes d' f') | % p10_s3_b1
  <f c' f'>4 c'8( f' a' c'') | % p10_s3_b2
  <c' g' c''>4-. <c' ges' c''>4-. <f' bes' d''>4-. | % p10_s3_b3
  <ees' bes' ees''>4-> <a c' ees' g'>4-. <a c' ees' g'>4-. | % p10_s3_b4
  <bes ees' g' bes'>4 bes8( ees' g' bes') | % p10_s3_b5
  <bes f' bes'>4 f'8( bes' d'' f'') | % p10_s3_b6
  <g' e'' g''>4-._\< <g' ees'' g''>4-. <a' ees'' a''>4-. | % p10_s3_b7
  <bes' d'' bes''>2\! <c' g' bes'>4\p~ \bar "||" % p10_s3_b8
  \mark \markup { \bold "CODA." } <c' g' bes'>4( <bes bes'>4) <d' aes' d''>4(~ | % p10_s4_b1
  <d' aes' d''>4 <ees' g' ees''>4) <c' aes' c''>4(~ | % p10_s4_b2
  <c' aes' c''>4 <bes bes'>4) <d' aes' d''>4(~ | % p10_s4_b3
  <d' aes' d''>4 <ees' g' ees''>4) <g ees' g'>4(~ | % p10_s4_b4
  <g ees' g'>4 <f f'>4) <b ees' b'>4(~ | % p10_s4_b5
  <b ees' b'>4 <c' ees' c''>4) <g ees' g'>4(~ | % p10_s4_b6
  <g ees' g'>4 <f f'>4) <bes ees' bes'>4(~ | % p10_s4_b7
  <bes ees' bes'>4 <c' ees' c''>4) <a ees' g'>4\pp~ | % p10_s4_b8
  <a ees' g'>4(_\> <bes d' f'>4) <a c' ees'>4(~ | % p10_s5_b1
  <a c' ees'>4\! <bes d'>4) <a ees' g'>4(~ | % p10_s5_b2
  <a ees' g'>4_\> <bes d' f'>4) <a c' ees'>4(~ | % p10_s5_b3
  <a c' ees'>4\! <bes d'>4) << { \voiceOne <ees' c''>4(~ } \context Voice = "rhInner" { \voiceTwo g'4~ } >> | % p10_s5_b4
  << { \voiceOne <ees' c''>2 s4 } \context Voice = "rhInner" { \voiceTwo g'4 a'4 <d' f' bes'>4~ } >> | % p10_s5_b5
  << { \voiceOne <d' bes'>2 s4 } \context Voice = "rhInner" { \voiceTwo f'4 g'4 <c' ees' a'>4~ } >> | % p10_s5_b6
  << { \voiceOne <c' a'>2 s4 } \context Voice = "rhInner" { \voiceTwo ees'4 f'4 <bes d' g'>4~ } >> | % p10_s5_b7
  << { \voiceOne <bes g'>2 s4 } \context Voice = "rhInner" { \voiceTwo d'4_\> ees'4 <a c' f'>4~ } >> | % p10_s5_b8
  << { \voiceOne <a f'>2 s4 } \context Voice = "rhInner" { \voiceTwo c'4 d'4 <g bes ees'>4~\! } >> | % p10_s6_b1
  << { \voiceOne <g ees'>2) s4 } \context Voice = "rhInner" { \voiceTwo bes4 c'4 s4 } >> \oneVoice | % p10_s6_b2
  R2. | % p10_s6_b3
  R2. | % p10_s6_b4
  R2. | % p10_s6_b5
  R2. | % p10_s6_b6
  R2. | % p10_s6_b7
  R2. | % p10_s6_b8
  R2. | % p10_s7_b1
  R2. | % p10_s7_b2
  R2. | % p10_s7_b3
  R2. | % p10_s7_b4
  R2. | % p10_s7_b5
  R2. | % p10_s7_b6
  <d'~ fis' a'(>2._> | % p10_s7_b7
  <d' g' bes')>4 a'8_\<( bes' c'' d'') | % p10_s7_b8
  <ees' bes' ees''>4 d''8( ees'' f'' ges'') | % p10_s7_b9

  % ===== Page 11 (pages_v3.p11) =====
  << { \voiceOne ges''2.( } \context Voice = "s1_v2" { \voiceTwo <a' ees''>2.~ } >> | % p11_s1_b1
  << { \voiceOne f''4) } \context Voice = "s1_v2" { \voiceTwo <a' ees''>4 } >> \oneVoice r4 r4 | % p11_s1_b2
  <aes' ees'' g''>2.(\< | % p11_s1_b3
  <g' d'' ees''>2. | % p11_s1_b4
  <g' c'' ees''>2. | % p11_s1_b5
  <fis' c'' d''>2.)\! | % p11_s1_b6
  <f'! b'! d''>4 cis''8([ d'' e''! f''])\< | % p11_s1_b7
  <bes' g''>4 fis''8([ g'' a'' bes''])\! | % p11_s1_b8
  \grace s8 << { \voiceOne <ees'' a'' c'''>2.^>~ } \context Voice = "s2_v2" { \voiceTwo <ees' a' c''>2._>~ } >> | % p11_s2_b1
  << { \voiceOne <ees'' a'' c'''>4 } \context Voice = "s2_v2" { \voiceTwo <ees' a' c''>4 } >> \oneVoice <f' f''>4\p <f' f''>4 \bar "||" % p11_s2_b2
  << { \voiceOne f''4( } \new Voice { \voiceTwo f'4 } >> \oneVoice g'4) g'4 | % p11_s2_b3
  << { \voiceOne a'2.( } \context Voice = "s2b4_v2" { \voiceTwo r4 <e' g'>4 <e' g'>4 } >> | % p11_s2_b4
  << { \voiceOne a'4) s2 } \context Voice = "s2b4_v2" { \voiceTwo <d' f'>4 \acciaccatura bes'8 <c' e' a'>4-.( <c' e' g'>4-.) } >> \oneVoice | % p11_s2_b5
  <c' e' f'>4 \acciaccatura d'8 d''4 d''4 | % p11_s2_b6
  d''4( e'4) e'4 | % p11_s2_b7
  << { \voiceOne e'2.( } \context Voice = "s2b8_v2" { \voiceTwo r4 <a c'>4 <a c'>4 } >> | % p11_s2_b8
  << { \voiceOne e'4) s2 } \context Voice = "s2b8_v2" { \voiceTwo <bes c'>4 \acciaccatura g'8 <c' f'>4-.( <c' e'>4-.) } >> \oneVoice | % p11_s3_b1
  <c' d'>4 \acciaccatura bes8 bes'4 bes'4 | % p11_s3_b2
  bes'4( c'4) c'4 \clef bass | % p11_s3_b3
  << { \voiceOne c'2.\p\( } \new Voice { \voiceTwo r4 <bes, bes>4 <bes, bes>4 } >> \oneVoice | % p11_s3_b4
  << { \voiceOne c'2. } \new Voice { \voiceTwo \stemDown bes,2 s4 } \new Voice { \voiceThree bes4( a4) <bes, gis>4 } >> \oneVoice | % p11_s3_b5
  << { \voiceOne c'2.\) } \new Voice { \voiceTwo \stemDown bes,2 s4 } \new Voice { \voiceThree gis4( a4) \clef treble bes'4 } { s2 s4\< } >> \oneVoice | % p11_s3_b6
  bes'4(\! c'4) c'4 \clef bass | % p11_s3_b7
  << { \voiceOne c'2.\( } \new Voice { \voiceTwo r4 <bes, bes>4 <bes, bes>4 } >> \oneVoice | % p11_s3_b8
  << { \voiceOne c'2. } \new Voice { \voiceTwo \stemDown bes,2 s4 } \new Voice { \voiceThree bes4( a4) <bes, gis>4 } >> \oneVoice | % p11_s4_b1
  << { \voiceOne c'2.\) } \new Voice { \voiceTwo \stemDown bes,2 s4 } \new Voice { \voiceThree gis4( a4) <f f'>4-.\ff \clef treble } >> \oneVoice \bar "||" % p11_s4_b2
  <f f'>4 f8([\< ges a c']) | % p11_s4_b3
  ees'4-> f'8([ ges' a' c''])\! | % p11_s4_b4
  ees''4-> c''8([ a' ges' f']) | % p11_s4_b5
  ees'4-> s2 | % p11_s4_b6
  s4 \change Staff = "lh" \voiceOne a8([ bes \change Staff = "rh" \oneVoice ees' g']) | % p11_s4_b7
  bes'4-> a'8([\< bes' ees'' g'']) | % p11_s4_b8
  bes''4-> g''8([ ees'' bes' g'])\! | % p11_s5_b1
  ees'4-> bes8([ g bes g]) | % p11_s5_b2
  <f c' ees' f'>4 f8([ c' ees' f']) | % p11_s5_b3
  <g c' f' g'>2. | % p11_s5_b4
  <aes ees' aes'>4 a!8([ ees' ges' a'!]) | % p11_s5_b5
  <bes f' bes'>2 <b! f' aes' b'!>4 | % p11_s5_b6
  <c' g' c''>4 c'8([ g' bes' c'']) | % p11_s5_b7
  << { \voiceOne cis''2 } \new Voice { \voiceTwo <cis' g' bes'>2 } >> \oneVoice <g' bes' c'' g''>4 | % p11_s5_b8
  r4 <f' bes' d'' f''>4 <c' ees' f' a'>4 | % p11_s6_b1
  <d' f' bes'>4 r4 <f f'>4\f | % p11_s6_b2
  <f f'>4\f f8([ ges a c']) | % p11_s6_b3
  \tuplet 7/6 { ees'8([ f' ges' a' c'' ees'' f''])\< } | % p11_s6_b4
  ges''4\sf\! r4 <c' ees' a'>4~ | % p11_s6_b5
  <c' ees' a'>4 <bes d' f' bes'>4 <f' f''>4\f | % p11_s6_b6
  <f' f''>4\f f'8([ ges' a' c''])\< | % p11_s6_b7
  \tuplet 7/6 { ees''8([ f'' ges'' a'' c''' ees''' f'''])\! } | % p11_s6_b8
  ges'''4\sf r4 <c'' ees'' a''>4->~ | % p11_s7_b1
  <c'' ees'' a''>4 <bes' d'' bes''>4 ges'4->~ | % p11_s7_b2
  ges'2 <c' ees' a'>4->~ | % p11_s7_b3
  <c' ees' a'>4 <bes d' bes'>4 ges4->~ | % p11_s7_b4
  ges2 bes4~ | % p11_s7_b5
  bes4 r4 r4 | % p11_s7_b6
  <bes' d'' bes''>4-.\f r4 r4 | % p11_s7_b7
  bes2.\fermata \bar "|." % p11_s7_b8
}

lh = {
  \clef bass
  \key bes \major
  \time 3/4
  \override DynamicTextSpanner.style = #'dashed-line

  % ===== Page 02 (pages_v3.p02) =====
  \repeat volta 2 {
  \partial 4 <bes,, bes,>4 | % p02_s1_p
  <bes,, bes,>2.-> | % p02_s1_b1
  <a,, a,>2.-> | % p02_s1_b2
  <aes,, aes,>4-. <g,, g,>-. <c, c>-. | % p02_s1_b3
  << { \voiceOne f,,4( f,) } \new Voice { \voiceTwo f,,2 } >> \oneVoice <ees, ees>4 | % p02_s1_b4
  <ees, ees>2.-> | % p02_s1_b5
  <d, d>2.-> | % p02_s1_b6
  <des, des>4-. <c, c>-. <f, f>-. | % p02_s2_b1
  \partial 2 << { \voiceOne bes,,4( bes,) } \new Voice { \voiceTwo bes,,2 } >> \oneVoice | % p02_s2_b2
  }
  \repeat volta 2 {
  \partial 4 <g, g>4 | % p02_s2_b2_p
  <g, g>4 f8( aes b! d') | % p02_s2_b3
  r4 <c, c> <c, c> | % p02_s2_b4
  <c, c>4 c8( ees fis a) | % p02_s2_b5
  r4 <g,, g,> <g,, g,> | % p02_s2_b6
  <g,, g,>4 g,8( bes, d g) | % p02_s2_b7
  c4 c,8( ees, a,! c) | % p02_s3_b1
  d,4 d,8( d) c,( c) | % p02_s3_b2
  <b,,! b,!>4 <b,, b,>-. <c, c>-. | % p02_s3_b3
  <c, c>2.-> | % p02_s3_b4
  <bes,, bes,>2.-> | % p02_s3_b5
  <a,,! a,!>4-. <aes,, aes,>-. <g,, g,>-. | % p02_s3_b6
  <g,, g,>4 <bes,, bes,>-. <ees, ees>-. | % p02_s3_b7
  <ees, ees>2.-> | % p02_s4_b1
  <d, d>2.-> | % p02_s4_b2
  <des, des>4-. <c, c>-. <f, f>-. | % p02_s4_b3
  \partial 2 << { \voiceOne bes,,4( bes,) } \new Voice { \voiceTwo bes,,2 } >> \oneVoice | % p02_s4_b4
  }
  \partial 4 r4 | % p02_s4_b4_p
  c4 a8( c') s4 | % p02_s4_b5
  d4 s4 a8( d) | % p02_s4_b6
  g,4 d8( g) s4 | % p02_s5_b1
  s2 g8( d) | % p02_s5_b2
  f4 b!8( c') s4 | % p02_s5_b3
  f4 s4 bes8( f) | % p02_s5_b4
  bes,4 f8( bes) s4 | % p02_s5_b5
  s2 bes8( f) | % p02_s5_b6
  c4 aes8( c') s4 | % p02_s5_b7
  d4 a!8( bes) s4 | % p02_s6_b1
  b,!4 fis8( a) s4 | % p02_s6_b2
  c4 fis8( a) s4 | % p02_s6_b3
  bes,4 f8( aes) s4 | % p02_s6_b4
  b,!4 fis8( a) s4 | % p02_s6_b5
  f4 des'8( f') s4 | % p02_s6_b6
  g4 d'!8( f') s4 | % p02_s6_b7

  % ===== Page 03 (pages_v3.p03) =====
  e!4 b!8( c') s4 | % p03_s1_b1
  f4 b!8( c') s4 | % p03_s1_b2
  des4 f8( c') s4 | % p03_s1_b3
  e!4^\markup { \italic ritard. } g8( c') s4 || % p03_s1_b4
  d4 a!8( c') s4 | % p03_s1_b5
  d4 s4 a8( d) | % p03_s1_b6
  g,4 d8( g) s4 | % p03_s1_b7
  s2 bes8( d) | % p03_s1_b8
  ees!4 b!8( c') s4 | % p03_s2_b1
  f4 s4 a8( ees) | % p03_s2_b2
  bes,4 f8( bes) s4 | % p03_s2_b3
  s2 bes8( ees) | % p03_s2_b4
  << { \voiceOne s4 a!8( c') r4 } \new Voice { \voiceTwo e!2 s4 } >> \oneVoice | % p03_s2_b5
  << { \voiceOne s4 bes8( ees') r4 } \new Voice { \voiceTwo ees!2 s4 } >> \oneVoice | % p03_s2_b6
  << { \voiceOne s4 a8( c') r4 } \new Voice { \voiceTwo d2 s4 } >> \oneVoice | % p03_s2_b7
  << { \voiceOne s4 g8( c') r4 } \new Voice { \voiceTwo d2 s4 } >> \oneVoice | % p03_s2_b8
  << { \voiceOne s4 a8( c') r4 } \new Voice { \voiceTwo d2 s4 } >> \oneVoice | % p03_s3_b1
  << { \voiceOne s4 fis8( c') r4 } \new Voice { \voiceTwo ees2 s4 } >> \oneVoice | % p03_s3_b2
  << { \voiceTwo g,2.~ } \new Voice { \voiceOne s4 d8( g) s4 } >> \oneVoice | % p03_s3_b3
  g,4^\markup { \italic ritard. } r4 g8( d) | % p03_s3_b4
  << { \voiceTwo g,2.~ } \new Voice { \voiceOne s4 d8( g) s4 } >> \oneVoice | % p03_s3_b5
  g,4 r4 <bes,, bes,>4 || % p03_s3_b6
  <bes,, bes,>2.-> | % p03_s3_b7
  <a,, a,>2.-> | % p03_s3_b8
  <aes,, aes,>4-. <g,, g,>4-. <c, c>4-. | % p03_s4_b1
  << { \voiceOne f,,4( f,4) } \new Voice { \voiceTwo f,,2 } >> \oneVoice <ees, ees>4 | % p03_s4_b2
  <ees, ees>2.-> | % p03_s4_b3
  <d, d>2.-> | % p03_s4_b4
  <des, des>4-. <c, c>4-. <f, f>4-. | % p03_s4_b5
  << { \voiceOne bes,,4( bes,4) } \new Voice { \voiceTwo bes,,2 } >> \oneVoice <d d'>4 || % p03_s4_b6
  <d d'>4 c'8\< ees' fis' a' | % p03_s4_b7
  r4\! <g, g>4 <g, g>4 | % p03_s4_b8
  <g, g>4 g8(\< bes cis' e'!) | % p03_s5_b1
  r4\! <d, d>4 <d, d>4 | % p03_s5_b2
  <d, d>4 d8( f a d') | % p03_s5_b3
  g4 g,8( bes, ees g) | % p03_s5_b4
  a,4 a,8 a g,8 g | % p03_s5_b5
  <fis, fis>4 <fis, fis>4-. <g, g>4-. | % p03_s5_b6
  <g, g>2.-> | % p03_s5_b7
  <fis, fis>2.-> | % p03_s6_b1
  <f,! f!>4-. <f, f>4-. <ees, ees>4-. | % p03_s6_b2
  <d, d>4 <d, d>4-. <ees, ees>4-. | % p03_s6_b3
  <ees, ees>2.-> | % p03_s6_b4
  <d, d>2.-> | % p03_s6_b5
  <des, des>4-. <c, c>4-. <f, f>4-. | % p03_s6_b6
  \partial 2 << { \voiceOne bes,,4( bes,4) } \new Voice { \voiceTwo bes,,2 } >> \oneVoice || % p03_s6_b7
  \partial 4 \key ees \major <aes ees'>4(~ | % p03_s7_p
  <aes ees'>4 g4) <f bes>4(~ | % p03_s7_b1
  <f bes>4 ees4) <aes ees'>4(~ | % p03_s7_b2
  <aes ees'>4 g4) <f bes>4(~ | % p03_s7_b3
  <f bes>4 ees4) <ees c'>4(~ | % p03_s7_b4
  <ees c'>4 d4) <c f>4(~ | % p03_s7_b5
  <c f>4 bes,4) <ees c'>4(~ | % p03_s7_b6
  <ees c'>4 d4) <c f>4(~ | % p03_s7_b7
  \partial 2 <c f>4 bes,4) || % p03_s7_b8

  % ===== Page 04 (pages_v3.p04) =====
  \repeat volta 2 {
  \partial 4 <bes,, bes,>4\p~( | % p04_s1_p
  <bes,, bes,>4 <c, c>4) <ees, ees>4~( | % p04_s1_b1
  <ees, ees>4 <d, d>4) <d, d>4~( | % p04_s1_b2
  <d, d>4 <ees, ees>4) <g, g>4~( | % p04_s1_b3
  <g, g>4 <f, f>4) <f, aes>4~( | % p04_s1_b4
  <f, aes>4 <ges, a!>4) <a,! c'>4~( | % p04_s1_b5
  <a, c'>4 <aes, ces'>4) <g,! bes>4~( | % p04_s1_b6
  <g, bes>4 <ees, ees>4-.) <c, c>4-. | % p04_s1_b7
  <bes,, bes,>4-. r4 \clef treble <g bes g'>4~\p( | % p04_s1_b8
  <g d' g'>4 <c' e'! a'!>4) <d' fis' a'>4~( | % p04_s2_b1
  <d' fis' a'>4 <g bes g'>4) <ees bes ees'>4~( | % p04_s2_b2
  <ees bes ees'>4 <ees bes ees'>4) <aes c' f'>4~( | % p04_s2_b3
  <aes c' f'>4 <ees bes ees'>4) \clef bass <bes, f c'>4~( | % p04_s2_b4
  <bes, f c'>4 <ees g c'>4) <g! b! d'>4~( | % p04_s2_b5
  <g b d'>4 <aes c'>4) <aes c'>4~( | % p04_s2_b6
  <aes c'>4 <aes c'>4-.) <a! c'>4-. | % p04_s2_b7
  <bes d'>4-. r4 <ees, ees>4~( | % p04_s2_b8
  <ees, ees>4 <f, f>4) <aes, aes>4~( | % p04_s3_b1
  <aes, aes>4 <g, g>4) <g, g>4~( | % p04_s3_b2
  <g, g>4 <aes, aes>4) <c c'>4~( | % p04_s3_b3
  <c c'>4 <bes, bes>4) <bes, ees'>4~( | % p04_s3_b4
  <bes, ees'>4 <bes,! ees'>4) <d! f'>4~( | % p04_s3_b5
  <d f'>4 <des f'>4) <c! ees'>4~( | % p04_s3_b6
  <c ees'>4 <aes, c'>4) <g, e! bes>4-> | % p04_s3_b7
  <g, e! bes>2 r4 | % p04_s3_b8
  r2 <des bes>4~( | % p04_s3_b9
  <des bes>4 <c aes>4) r4 | % p04_s4_b1
  r2 <aes, f>4~( | % p04_s4_b2
  <aes, f>4 <aes, ees>4) <aes c' ees'>4~->( | % p04_s4_b3
  <aes c' ees'>4 <g, e!>4-.) << { \voiceOne <ees' f'>4~->( } \new Voice { \voiceTwo a!4~ } >> \oneVoice | % p04_s4_b4
  << { \voiceOne <ees' f'>4 } \new Voice { \voiceTwo a4 } >> \oneVoice <g, f>4-.) << { \voiceOne <e'! fis'>4~->( } \new Voice { \voiceTwo a!4~ } >> \oneVoice | % p04_s4_b5
  << { \voiceOne <e' fis'>4 } \new Voice { \voiceTwo a4 } >> \oneVoice <bes ees' g'>4-.) <bes,, bes,>4-. | % p04_s4_b6
  \partial 2 <ees, bes,>4-. r4 | % p04_s4_b7
  }
  \partial 4 <bes,, bes,>4 || \key bes \major % p04_s4_b8
  <bes,, bes,>2.-> | % p04_s5_b1
  <a,, a,>2.-> | % p04_s5_b2
  <aes,, aes,>4-. <g,, g,>4-. <c, c>4-. | % p04_s5_b3
  << { \voiceOne f,,4( f,4) <ees, ees>4 } \new Voice { \voiceTwo f,,2 s4 } >> \oneVoice | % p04_s5_b4
  <ees, ees>2.-> | % p04_s5_b5
  <d, d>2.-> | % p04_s5_b6
  <des, des>4-. <c, c>4-. <f, f>4-. | % p04_s5_b7
  << { \voiceOne bes,,4( bes,4) <g, g>4 } \new Voice { \voiceTwo bes,,2 s4 } >> \oneVoice | % p04_s5_b8
  <g, g>4 f8( aes b! d') | % p04_s6_b1
  r4 <c, c>4 <c, c>4 | % p04_s6_b2
  <c, c>4 c8( ees fis a) | % p04_s6_b3
  r4 <g,, g,>4 <g,, g,>4 | % p04_s6_b4
  <g,, g,>4 g,8( bes, d g) | % p04_s6_b5
  c4 c,8( ees, a,! c) | % p04_s6_b6
  d,4 d,8( d) c,( c) | % p04_s6_b7
  <b,,! b,!>4 <b,, b,>4-. <c, c>4-. | % p04_s6_b8
  <c, c>2.-> | % p04_s7_b1
  <bes,, bes,>2.-> | % p04_s7_b2
  <a,,! a,!>4-. <aes,, aes,>4-. <g,, g,>4-. | % p04_s7_b3
  <g,, g,>4-. <bes,, bes,>4-. <ees, ees>4-. | % p04_s7_b4
  <ees, ees>2.-> | % p04_s7_b5
  <d, d>2.-> | % p04_s7_b6
  <des, des>4-. <c, c>4-. <f, f>4-. | % p04_s7_b7
  << { \voiceOne bes,,4( bes,4) r4 } \new Voice { \voiceTwo bes,,2 s4 } >> \oneVoice | % p04_s7_b8

  % ===== Page 05 (pages_v3.p05) =====
  g,2( d4 | % p05_s1_b1
  bes2 d4) | % p05_s1_b2
  g,2( d4 | % p05_s1_b3
  bes2->) d4 | % p05_s1_b4
  g,2( d4 | % p05_s1_b5
  bes2 d4) | % p05_s1_b6
  g,2( d4 | % p05_s1_b7
  bes2 d4) | % p05_s2_b1
  g,2( d4 | % p05_s2_b2
  c'2 d4) | % p05_s2_b3
  g,2( d4 | % p05_s2_b4
  bes2 d4) | % p05_s2_b5
  g,,2( ees,4 | % p05_s2_b6
  c2 ees,4) | % p05_s2_b7
  g,,2( d,4 | % p05_s3_b1
  bes,2 d,4) | % p05_s3_b2
  bes,,2( aes,4) | % p05_s3_b3
  c,4->( ees,8 f, g, aes,) | % p05_s3_b4
  ees,2( c4) | % p05_s3_b5
  f,4->( g,8 a, bes, ces) | % p05_s3_b6
  g,2( f4) | % p05_s3_b7
  aes,4->( bes,8 c d ees) | % p05_s3_b8
  a,!4->( bes,8 c d ees) | % p05_s4_b1
  << { \voiceOne d4->( d,4) r4 } \new Voice { \voiceTwo d2 s4 } >> \oneVoice | % p05_s4_b2
  g,2( d4 | % p05_s4_b3
  bes2 d4) | % p05_s4_b4
  g,2( d4 | % p05_s4_b5
  bes2) d4 | % p05_s4_b6
  g,2( d4 | % p05_s4_b7
  bes2 d4) | % p05_s4_b8
  g,2( d4 | % p05_s5_b1
  bes2) r4 | % p05_s5_b2
  g,2 <bes cis' e'! g'>8 <bes cis' e'! g'> | % p05_s5_b3
  <bes cis' e'! g'>2-> g,4( | % p05_s5_b4
  gis,4) r4 <f b! d'>8 <f b! d'> | % p05_s5_b5
  <f b! d'>2-> gis,4( | % p05_s5_b6
  a,2) <f a>4( | % p05_s5_b7
  << { \voiceTwo bes,2) s4 } \new Voice { \voiceOne a,4 e!8( d cis d) } >> \oneVoice | % p05_s5_b8
  << { \voiceTwo a,2. } \new Voice { \voiceOne s2 a4 } >> \oneVoice | % p05_s6_b1
  << { \voiceOne d,4( d4) r4 } \new Voice { \voiceTwo d,2 s4 } >> \oneVoice || % p05_s6_b2
  g,2( d4 | % p05_s6_b3
  bes2 d4) | % p05_s6_b4
  g,2( d4 | % p05_s6_b5
  bes2) d4 | % p05_s6_b6
  g,2( d4 | % p05_s6_b7
  bes2 d4) | % p05_s6_b8
  g,2( d4 | % p05_s7_b1
  bes2) d4 | % p05_s7_b2
  bes,,2 <c ees>4( | % p05_s7_b3
  <d f>2) <c, ees,>4( | % p05_s7_b4
  <ees, g,>2) <ees g>4( | % p05_s7_b5
  <fis a>2) <fis, a,>4( | % p05_s7_b6
  <g, bes,>2) <bes d'>4( | % p05_s7_b7

  % ===== Page 06 (pages_v3.p06) =====
  <c' ees'>2)\<( <c ees>4 | % p06_s1_b1
  <d f>2) <d' f'>4( | % p06_s1_b2
  <ees' g'>2) <ees g>4( | % p06_s1_b3
  <ees g>2) r4 | % p06_s1_b4
  r2 <f aes>4( | % p06_s1_b5
  <g bes>2) r4 | % p06_s1_b6
  r2\! <aes d'>4-. | % p06_s1_b7
  r4 \clef treble <d' fis' a' c'' d''>2 | % p06_s2_b1
  <d' fis' a' c'' d''>2. \clef bass | % p06_s2_b2
  <g, d>4->-. r4 <g d'>4-. | % p06_s2_b3
  <c' ees' bes'>4-. r4 <g d'>4-. | % p06_s2_b4
  g,,4->-. r4 <g, d>4-. | % p06_s2_b5
  <d bes>4-. r4 <g, d>4-. | % p06_s2_b6
  g,,4->-. r4 <g d'>4-. | % p06_s2_b7
  <c' ees' bes'>4-. r4 <g d'>4-. | % p06_s3_b1
  g,,4->-. r4 <g, d>4-. | % p06_s3_b2
  <d bes>4-. r4 <g, d>4-. | % p06_s3_b3
  g,,4->-. r4 \clef treble <g ees'>4-. | % p06_s3_b4
  <ees' c''>4-. r4 <g ees'>4-. \clef bass | % p06_s3_b5
  <g, d>4->-. r4 <g d'>4-. | % p06_s3_b6
  <c' ees' bes'>4-. r4 <g d'>4-. | % p06_s3_b7
  g,,4->-. r4 <g, ees>4-. | % p06_s4_b1
  <ees c'>4-. r4 <g, ees>4-. | % p06_s4_b2
  g,,4->-. r4 <g, d>4-. | % p06_s4_b3
  <d bes>4-. r4 <bes,, bes,>4 \bar "||" % p06_s4_b4
  <bes,, bes,>2.-> | % p06_s4_b5
  <a,, a,>2.-> | % p06_s4_b6
  <aes,, aes,>4-. <g,, g,>-. <c, c>-. | % p06_s4_b7
  << { \voiceOne f,,4( f,4) } \new Voice { \voiceTwo f,,2 } >> \oneVoice <ees, ees>4 | % p06_s5_b1
  <ees, ees>2.-> | % p06_s5_b2
  <d, d>2.-> | % p06_s5_b3
  <des, des>4-. <c, c>-. <f, f>-. | % p06_s5_b4
  << { \voiceOne bes,,4( bes,4-.) } \new Voice { \voiceTwo bes,,2 } >> \oneVoice <g, g>4 \bar "||" % p06_s5_b5
  <g, g>4 f8( aes b! d') | % p06_s5_b6
  r4 <c, c>4 <c, c>4 | % p06_s5_b7
  <c, c>4 c8( ees fis a) | % p06_s6_b1
  r4 <g,, g,>4 <g,, g,>4 | % p06_s6_b2
  <g,, g,>4 g,8( bes, d g) | % p06_s6_b3
  c4 c,8( ees, a,! c) | % p06_s6_b4
  d,4 d,8( d) c,( c) | % p06_s6_b5
  <b,,! b,!>4 <b,, b,>-. <c, c>-. | % p06_s6_b6
  <c, c>2.-> | % p06_s6_b7
  <bes,, bes,>2.-> | % p06_s7_b1
  <a,,! a,!>4-. <aes,, aes,>-. <g,, g,>-. | % p06_s7_b2
  <g,, g,>4 <bes,, bes,>-. <ees, ees>-. | % p06_s7_b3
  <ees, ees>2.-> | % p06_s7_b4
  <d, d>2.-> | % p06_s7_b5
  <des, des>4-. <c, c>-. <f, f>-. | % p06_s7_b6
  \partial 2 << { \voiceOne bes,,4( bes,4-.) } \new Voice { \voiceTwo bes,,2 } >> \oneVoice \bar "||" % p06_s7_b7

  % ===== Page 07 (pages_v3.p07) =====
  \key fis \major \partial 4 <fis,, fis,>4 | % p07_s1_p
  <fis,, fis,>4-> <cis fis>8 <cis fis> <cis fis>4 | % p07_s1_b1
  <cis fis>4 <b,, b,> <dis, dis> | % p07_s1_b2
  <fis, fis>4-> <fis ais>8 <fis ais> <fis ais>4 | % p07_s1_b3
  <fis ais>4 <fis,, fis,> <b,, b,> | % p07_s1_b4
  <cis, cis>4-> <cis eis>8 <cis eis> <cis eis>4 | % p07_s1_b5
  <cis eis>4 <dis, dis>8 <dis, dis> <cis, cis>4 | % p07_s1_b6
  <fis,, fis,>4-> <cis fis>8 <cis fis> <cis fis>4 | % p07_s1_b7
  <cis fis>4 <fis,, fis,> <cis,, cis,> | % p07_s1_b8
  <fis,, fis,>4-> <cis fis>8 <cis fis> <cis fis>4 | % p07_s2_b1
  <cis fis>4 <b,, b,> <dis, dis> | % p07_s2_b2
  <fis, fis>4-> <fis ais>8 <fis ais> <fis ais>4 | % p07_s2_b3
  <fis ais>4 <fis,, fis,> <b,, b,> | % p07_s2_b4
  <b,, b,>4-> <fis b>8 <fis b> <fis b>4 | % p07_s2_b5
  <fis b>4 <cis, cis> <cis, cis> | % p07_s2_b6
  <fis,, fis,>4-> <cis fis>8 <cis fis> <cis fis>4 | % p07_s2_b7
  <cis fis>4 r4 <b,, b,>4 \bar "||" % p07_s2_b8
  <b,, b,>2 <b, b>4 | % p07_s3_b1
  <b, b>4. <gis b>8 <gis b>4 | % p07_s3_b2
  <gis b>4. <fis b>8 <fis b>4 | % p07_s3_b3
  <fis b>4 r4 <b,, b,>4-. | % p07_s3_b4
  <b,, b,>2 <e b>4 | % p07_s3_b5
  <e b>4. <b e'>8 <b e'>4 | % p07_s3_b6
  <b e'>4. <b dis'>8 <b dis'>4 | % p07_s3_b7
  <b dis'>4 r4 <b,, b,>8-. <fis,, fis,>8-. | % p07_s3_b8
  <b,, b,>4-. r8 b8 b4 | % p07_s4_b1
  b4. <ais cis'>8 <ais cis'>4 | % p07_s4_b2
  <ais cis'>4. <gis bis>8 <gis bis>4 | % p07_s4_b3
  <gis bis>4 r4 \voiceTwo <gis,, gis,>8-. <dis,, dis,>8-. \oneVoice | % p07_s4_b4
  \voiceTwo <gis,, gis,>4-. \oneVoice r8 gis8 gis4 | % p07_s4_b5
  gis4. <gis gis'>8 <gis gis'>4 | % p07_s4_b6
  <gis gis'>4. <cis' gis'>8 <cis' gis'>4 | % p07_s4_b7
  <cis' gis'>4 r4 <cis, cis>8-. <gis,, gis,>8-. | % p07_s4_b8
  <cis, cis>4-. \bar "||" \key des \major  % p07_s4_b9
  r8 <des' f'>8 <des' f'>4 | % p07_s5_b1
  <des' f'>4. <c' ees' f'>8 <c' ees' f'>4 | % p07_s5_b2
  <c' ees' f'>4. <bes d' f'>8 <bes d' f'>4 | % p07_s5_b3
  <bes d' f'>4 r4 <bes,, bes,>8-. <f,, f,>8-. | % p07_s5_b4
  <bes,, bes,>4-. r8 bes8 bes4 | % p07_s5_b5
  bes4. <bes bes'>8 <bes bes'>4 | % p07_s5_b6
  <bes bes'>4. <e' bes'>8 <e' bes'>4 | % p07_s5_b7
  <e' bes'>4 r4 <e, e>4-. \bar "||" % p07_s5_b8
  \key aes \major <aes,, aes,>4. <ees aes c'>8 <ees aes c'>4 | % p07_s6_b1
  <e g bes c'>4. <ees f aes bes>8 <ees f aes bes>4 | % p07_s6_b2
  <c ees aes c'>2 <c ees aes c'>4 | % p07_s6_b3
  <c ees aes>4. <c, c>8 <c, c>4 | % p07_s6_b4
  <des, des>4. <bes,, bes,>8 <bes,, bes,>4 | % p07_s6_b5
  <ees, ees>4. <des ees g bes>8 <des ees g bes>4 | % p07_s6_b6
  <c ees aes>4. <aes,, aes,>8 <aes,, aes,>4 | % p07_s6_b7
  <aes,, aes,>4 r8 <ees, ees>8-. <aes,, aes,>4-. \bar "||" % p07_s6_b8
  <des, des>2 <des des'>4 | % p07_s7_b1
  <des des'>4. <bes des'>8 <bes des'>4 | % p07_s7_b2
  <bes des'>4. <aes des'>8 <aes des'>4 | % p07_s7_b3
  <aes des'>4 r4 <des, des>8-. <aes,, aes,>8-. | % p07_s7_b4
  <des, des>2 <ges des'>4 | % p07_s7_b5
  <ges des'>4. <des' ges'>8 <des' ges'>4 | % p07_s7_b6
  <des' ges'>4. <des' f'>8 <des' f'>4 | % p07_s7_b7
  <des' f'>4 r4 <des, des>8-. <aes,, aes,>8-. | % p07_s7_b8

  % ===== Page 08 (pages_v3.p08) =====
  <des, des>4 r8 des'8 des'4 | % p08_s1_b1
  des'4. <c' ees' f'>8 <c' ees' f'>4 | % p08_s1_b2
  <c' ees' f'>4. <bes d'! f'>8 <bes d' f'>4 | % p08_s1_b3
  <bes d' f'>4 r4 <bes,, bes,>8-. <f,, f,>8-. | % p08_s1_b4
  <bes,, bes,>4-. r8 bes8 bes4 | % p08_s1_b5
  bes4. <bes bes'>8 <bes bes'>4 | % p08_s1_b6
  <bes bes'>4. <c' e' bes'>8 <c' e' bes'>4 | % p08_s1_b7
  <c' e' bes'>4 r4 <e, e>8-. <c, c>8-. | % p08_s1_b8
  <ees, ees>4-. r8 ees'8 ees'4 | % p08_s2_b1
  ees'4. <des' g' aes'>8 <des' g' aes'>4 | % p08_s2_b2
  <des' g' aes'>4. <c' e'! g'!>8 <c' e' g'>4 | % p08_s2_b3
  <c' e' g'>4 r4 <c, c>8-. <g,, g,>8-. | % p08_s2_b4
  <c, c>4-. r8 c'8 c'4 | % p08_s2_b5
  c'4. c'8 c'4 | % p08_s2_b6
  c'4. <f c'>8 <f c'>4 | % p08_s2_b7
  <f c'>4 <f,, f,>4-. <f,, f,>4-. \bar "||" \key bes \major % p08_s2_b8
  f,,4 f,8 ges, a, c | % p08_s3_b1
  ees4 f8 ges a c' | % p08_s3_b2
  ees'4\sf c'8 aes g f | % p08_s3_b3
  << { \voiceOne s4 c'8 aes g f } \new Voice { \voiceTwo ees4 c8 aes, g, f, } >> \oneVoice | % p08_s3_b4
  <g,,! g,! ees bes ees'>4\sf a,8\< bes, ees g | % p08_s3_b5
  bes4 a8 bes ees' g' | % p08_s3_b6
  bes'4\sf g'8 ees' bes g | % p08_s3_b7
  ees4 bes,8 g, bes, g, | % p08_s3_b8
  <a,, a,>2. | % p08_s4_b1
  <b,,! b,!>4 g,8 b, d f | % p08_s4_b2
  <c, c>2. | % p08_s4_b3
  <d, d>4 d8 f aes d' | % p08_s4_b4
  <ees, ees>2. | % p08_s4_b5
  <e,! e!>4 e8 g bes e'! | % p08_s4_b6
  << { \voiceOne \slurUp f,4( f4) } \new Voice { \voiceTwo f,2 } >> \oneVoice <f,, f,>4-. | % p08_s4_b7
  \partial 2 <bes,, bes,>4-. r4 \bar "||" \key ees \major % p08_s4_b8
  \partial 4 <ees, ees bes>8-.( r8 | % p08_s5_b1_p
  \voiceTwo \change Staff = "rh" <ees' c''>2) <g' bes'>8-.( s8 \change Staff = "lh" \oneVoice | % p08_s5_b2
  <f bes>2) <fis b!>8-.( r8 | % p08_s5_b3
  \voiceTwo \change Staff = "rh" <fis' b'!>2) <g' bes'>8-.( s8 \change Staff = "lh" \oneVoice | % p08_s5_b4
  g2) <aes ees'>8-.( r8 | % p08_s5_b5
  \voiceTwo \change Staff = "rh" <aes' ees''>2) <bes' ees''>8-.( s8 \change Staff = "lh" \oneVoice | % p08_s5_b6
  <c' ges'>2) <aes ees'>8-.( r8 | % p08_s5_b7
  \voiceTwo \change Staff = "rh" <aes' ees''>2) <g' bes'>8-.( s8 \change Staff = "lh" \oneVoice | % p08_s5_b8
  <f bes>2) <ees bes>8-.( r8 | % p08_s5_b9
  \voiceTwo \change Staff = "rh" <ees' c''>2) <ees' bes'>8-.( s8 \change Staff = "lh" \oneVoice | % p08_s5_b10
  <ees bes>2) <d f>8-.( r8 | % p08_s6_b1
  \voiceTwo \change Staff = "rh" <ees' g'>2) <bes f'>8-.( s8 \change Staff = "lh" \oneVoice | % p08_s6_b2
  \voiceTwo <c e! g>2) <f, f>8-.( r8 \oneVoice | % p08_s6_b3
  <a c'>2) \voiceTwo <ees, bes,>8-.( r8 \oneVoice | % p08_s6_b4
  <f bes>2) \voiceTwo <f, a,!>8-.( r8 \oneVoice | % p08_s6_b5
  <f a!>2) \voiceTwo <bes,, f,>8-.( r8 \oneVoice | % p08_s6_b6
  \partial 2 <d bes>2) \bar "||" % p08_s6_b7
  \partial 4 <d f>8-.( r8 | % p08_s6_b8_p
  \voiceTwo \change Staff = "rh" <ees' g'>2) <ges' bes'>8-.( s8 \change Staff = "lh" \oneVoice | % p08_s6_b9
  <f aes>2) <f a!>8-.( r8 | % p08_s6_b10
  \voiceTwo \change Staff = "rh" <f' a'!>2) <f' a'>8-.( s8 \change Staff = "lh" \oneVoice | % p08_s7_b1
  <f aes>2) <fis b!>8-.( r8 | % p08_s7_b2
  \voiceTwo \change Staff = "rh" <fis' b'!>2) <g' bes'>8-.( s8 \change Staff = "lh" \oneVoice | % p08_s7_b3
  <f bes>2) <aes bes>8-.( r8 | % p08_s7_b4
  \voiceTwo \change Staff = "rh" <g' cis''>2)_\markup { \italic ritard. } \change Staff = "lh" \oneVoice <a bes d'>8-.( r8 | % p08_s7_b5
  \voiceTwo \change Staff = "rh" <a' d''>2) <g' bes' c''>8-.( s8 \change Staff = "lh" \oneVoice | % p08_s7_b6
  <g c'>2) <f b!>8-.( r8 | % p08_s7_b7
  \voiceTwo \change Staff = "rh" <g' bes'>2) <f' g'>8-.( s8 \change Staff = "lh" \oneVoice | % p08_s7_b8
  <f bes>2) <ees ges aes>8-.( r8 | % p08_s7_b9
  \voiceTwo \change Staff = "rh" <ees' aes'>2) <c' ees'>8-. s8 \change Staff = "lh" \oneVoice | % p08_s7_b10

  % ===== Page 09 (pages_v3.p09) =====
  \context Voice = "lhA" { \oneVoice <c ees>2 <bes, des>8\staccato( r8 } | % p09_s1_b1
  \context Voice = "lhA" { \oneVoice s2) s4 } | % p09_s1_b2
  \context Voice = "lhA" { \oneVoice <aes, c>2 <a, c>8\staccato( r8 } | % p09_s1_b3
  \context Voice = "lhA" { \oneVoice bes,8\staccato) r8 r4 <ees, bes,>8\mf\staccato( r8 } | % p09_s1_b4
  \context Voice = "lhA" { \oneVoice <ees bes>2) <d f aes>8\staccato( r8 } | % p09_s1_b5
  \context Voice = "lhA" { \oneVoice <f, bes,>2) <fis, c>8\staccato( r8 } | % p09_s1_b6
  \context Voice = "lhA" { \oneVoice <fis b!>2) <g! b!>8\staccato( r8 } | % p09_s1_b7
  \context Voice = "lhA" { \oneVoice <g, ees>2) <aes, ees>8\staccato( r8 } | % p09_s1_b8
  \context Voice = "lhA" { \oneVoice <g bes ees'>2) <aes des' f'>8\staccato( r8 } | % p09_s1_b9
  \context Voice = "lhA" { \oneVoice <bes, ges>2) <aes, f>8\staccato( r8 } | % p09_s1_b10
  \context Voice = "lhA" { \oneVoice <aes c' ees'>2) <aes c' d'>8\staccato( r8 } | % p09_s2_b1
  \context Voice = "lhA" { \oneVoice <g, bes,>2) <f, bes,>8\staccato( r8 } | % p09_s2_b2
  \context Voice = "lhA" { \oneVoice <ees bes>2) <g, ees bes>8\staccato( r8 } | % p09_s2_b3
  \context Voice = "lhA" { \oneVoice <ees, bes,>2) <d, bes,>8\staccato( r8 } | % p09_s2_b4
  \context Voice = "lhA" { \oneVoice <c g>2) <c g>8\staccato( r8 } | % p09_s2_b5
  << \context Voice = "lhA" { \voiceOne <f a! c' e'>2) <f bes c' d'>8\staccato( r8 } \context Voice = "lhB" { \voiceTwo <c, f,>2 <bes,, f,>8\staccato r8 } >> | % p09_s2_b6
  << \context Voice = "lhA" { \voiceOne <bes, f>2) <f aes bes d'>8\staccato( r8 } \context Voice = "lhB" { \voiceTwo s2 <bes,, ees,>8\staccato r8 } >> | % p09_s2_b7
  << \context Voice = "lhA" { \voiceOne <ees bes>2) <f c'>8\staccato( r8 } \context Voice = "lhB" { \voiceTwo s2 <g, b,!>8\staccato r8 } >> | % p09_s2_b8
  << \context Voice = "lhA" { \voiceOne <f a!>2) <ees bes>8\staccato( r8 } \context Voice = "lhB" { \voiceTwo s2 <bes,, f,>8\staccato r8 } >> | % p09_s2_b9
  \context Voice = "lhA" { \oneVoice <bes, g>2) r4 } \bar "||" % p09_s2_b10
  \context Voice = "lhA" { \oneVoice r4 r4 bes4\f( } | % p09_s3_b1
  \context Voice = "lhA" { \oneVoice b!4) r4 a,4( } | % p09_s3_b2
  \context Voice = "lhA" { \oneVoice a,4) r4 b!4( } | % p09_s3_b3
  \context Voice = "lhA" { \oneVoice b!4) r4 b,4( } | % p09_s3_b4
  \context Voice = "lhA" { \oneVoice b,4) r4 b4( } | % p09_s3_b5
  \context Voice = "lhA" { \oneVoice c'4) r4 cis4( } | % p09_s3_b6
  \context Voice = "lhA" { \oneVoice d4) r4 cis'4^\markup { \italic "rit." }( } | % p09_s3_b7
  \context Voice = "lhA" { \oneVoice <bes d'>2) <ees bes>8\staccato( r8 } | % p09_s3_b8
  \context Voice = "lhA" { \oneVoice s2) s4 } | % p09_s3_b9
  \context Voice = "lhA" { \oneVoice <g b!>2 <fis b!>8\staccato( r8 } | % p09_s3_b10
  \context Voice = "lhA" { \oneVoice s2) s4 } | % p09_s4_b1
  \context Voice = "lhA" { \oneVoice g2 <aes c'>8\staccato( r8 } | % p09_s4_b2
  \context Voice = "lhA" { \oneVoice s2) s4 } | % p09_s4_b3
  \context Voice = "lhA" { \oneVoice <a! e'!>2 <a! e'!>8\staccato( r8 } | % p09_s4_b4
  \context Voice = "lhA" { \oneVoice s2) s4 } | % p09_s4_b5
  \context Voice = "lhA" { \oneVoice <a! fis'!>2 <aes f'!>8\staccato r8 \clef treble } | % p09_s4_b6
  << \context Voice = "lhA" { \voiceOne bes'4\p\>( g'' ees'') } \context Voice = "lhB" { \voiceTwo aes'2. } >> | % p09_s4_b7
  \context Voice = "lhA" { \oneVoice <g' bes'>2.\!\< } | % p09_s4_b8
  \context Voice = "lhA" { \oneVoice <f' c'' ees''>4\staccato\!\> r4 <bes f' bes'>4\staccato } | % p09_s4_b9
  \context Voice = "lhA" { \oneVoice <ees' bes'>4\staccato\! r4 \clef bass <bes,, bes,>4\pp( } \bar "||" % p09_s4_b10
  \context Voice = "lhA" { \oneVoice <b,,! b,!>2) <c, c>4~ } | % p09_s5_b1
  \context Voice = "lhA" { \oneVoice <c, c>2 <cis, cis>4( } | % p09_s5_b2
  \context Voice = "lhA" { \oneVoice <d, d>2\< <ees, ees>4~ } | % p09_s5_b3
  \context Voice = "lhA" { \oneVoice <ees, ees>4)\! r4 <d, d>4( } | % p09_s5_b4
  \context Voice = "lhA" { \oneVoice <d, d>2 <e,! e!>4~ } | % p09_s5_b5
  \context Voice = "lhA" { \oneVoice <e, e>2 <f, f>4 } | % p09_s5_b6
  \context Voice = "lhA" { \oneVoice <fis, fis>2 <g, g>4~ } | % p09_s5_b7
  \context Voice = "lhA" { \oneVoice <g, g>4) r4 <aes, aes>4( } | % p09_s5_b8
  \context Voice = "lhA" { \oneVoice <aes, aes>2 <ges, ges>4~ } | % p09_s5_b9
  \context Voice = "lhA" { \oneVoice <ges, ges>2 <ees, ees>4 } | % p09_s5_b10
  \context Voice = "lhA" { \oneVoice <des, des>2 <bes,, bes,>4) } | % p09_s5_b11
  \context Voice = "lhA" { \oneVoice <c, c>4( <bes,, bes,>4 <des, des>4 } | % p09_s6_b1
  \context Voice = "lhA" { \oneVoice <ees, ees>2 <ees, ees>4~ } | % p09_s6_b2
  \context Voice = "lhA" { \oneVoice <ees, ees>2 <fes, fes>4~ } | % p09_s6_b3
  \context Voice = "lhA" { \oneVoice <fes, fes>2 <ees, ees>4) } | % p09_s6_b4
  \context Voice = "lhA" { \oneVoice <des, des>4 r4 <e,! e!>4( } | % p09_s6_b5
  \context Voice = "lhA" { \oneVoice <e,! e!>2 <f, f>4~ } | % p09_s6_b6
  \context Voice = "lhA" { \oneVoice <f, f>2 <fis, fis>4 } | % p09_s6_b7
  \context Voice = "lhA" { \oneVoice <g, g>2 <a, a>4~ } | % p09_s6_b8
  \context Voice = "lhA" { \oneVoice <a, a>4) r4 <g, g>4( } | % p09_s6_b9
  \context Voice = "lhA" { \oneVoice <a, a>2 <a, a>4~ } | % p09_s6_b10
  \context Voice = "lhA" { \oneVoice <a, a>2 <bes, bes>4) } | % p09_s6_b11
  \context Voice = "lhA" { \oneVoice <b, b>2( <c c'>4~ } | % p09_s7_b1
  \context Voice = "lhA" { \oneVoice <c c'>4) r4 <des des'>4( } | % p09_s7_b2
  \context Voice = "lhA" { \oneVoice <c c'>2 <des des'>4~ } | % p09_s7_b3
  \context Voice = "lhA" { \oneVoice <des des'>2 <des des'>4) } | % p09_s7_b4
  \context Voice = "lhA" { \oneVoice <g, g>2( <a,! a!>4 } | % p09_s7_b5
  \context Voice = "lhA" { \oneVoice <aes, aes>2 <g, g>4 } | % p09_s7_b6
  \context Voice = "lhA" { \oneVoice <ges, ges>2 <f, f>4~ } | % p09_s7_b7
  \context Voice = "lhA" { \oneVoice <f, f>2) <g, g>4( } | % p09_s7_b8
  \context Voice = "lhA" { \oneVoice <aes, aes>2)\staccato bes,4\staccato } | % p09_s7_b9
  \partial 2 \context Voice = "lhA" { \oneVoice ees,4\staccato r4 } \bar "||" % p09_s7_b10

  % ===== Page 10 (pages_v3.p10) =====
  \key bes \major \partial 4 <bes,, bes,>4 | % p10_s1_p
  <bes,, bes,>2.-> | % p10_s1_b1
  <a,, a,>2.-> | % p10_s1_b2
  <aes,, aes,>4-. <g,, g,>4-. <c, c>4-. | % p10_s1_b3
  << { f,,4( f,4) } \\ { f,,2 } >> <ees, ees>4-. | % p10_s1_b4
  <ees, ees>2.-> | % p10_s1_b5
  <d, d>2.-> | % p10_s1_b6
  <des, des>4-. <c, c>4-. <f, f>4-. | % p10_s1_b7
  << { bes,,4( bes,4) } \\ { bes,,2 } >> <g, g>4 \bar "||" % p10_s1_b8
  <g, g>4 f8( aes b d') | % p10_s2_b1
  r4 <c, c>4 <c, c>4 | % p10_s2_b2
  <c, c>4 c8( ees fis a) | % p10_s2_b3
  r4 <g,, g,>4 <g,, g,>4 | % p10_s2_b4
  <g,, g,>4 g,8( bes, d g) | % p10_s2_b5
  c4 c,8( ees, a,! c) | % p10_s2_b6
  d,4 d,8( d) c,( c) | % p10_s2_b7
  <b,,! b,!>4 <b,, b,>4-. <c, c>4-. | % p10_s2_b8
  <bes,, bes,>2.-> | % p10_s3_b1
  <aes,, aes,>2.-> | % p10_s3_b2
  <a,,! a,!>4-. <aes,, aes,>4-. <g,, g,>4-. | % p10_s3_b3
  <f,, f,>4-> <bes,, bes,>4 <ees, ees>4-. | % p10_s3_b4
  <ees, ees>2.-> | % p10_s3_b5
  <d, d>2.-> | % p10_s3_b6
  <des, des>4-. <c, c>4-. <f, f>4-. | % p10_s3_b7
  << { \voiceOne bes,,4( bes,4) <aes ees'>4~ } \context Voice = "lhPed" { \voiceTwo bes,,2 s4 } >> \bar "||" % p10_s3_b8
  << { \voiceOne <aes ees'>4( g4) <f bes>4(~ } \context Voice = "lhPed" { \voiceTwo <bes,, bes,>2.\sustainOn~ } >> | % p10_s4_b1
  << { \voiceOne <f bes>4 ees4) <aes ees'>4(~ } \context Voice = "lhPed" { \voiceTwo <bes,, bes,>2.~ } >> | % p10_s4_b2
  << { \voiceOne <aes ees'>4 g4) <f bes>4(~ } \context Voice = "lhPed" { \voiceTwo <bes,, bes,>2.~ } >> | % p10_s4_b3
  << { \voiceOne <f bes>4 ees4) <d g>4(~ } \context Voice = "lhPed" { \voiceTwo <bes,, bes,>4\sustainOff s2 } >> \oneVoice | % p10_s4_b4
  <d g>4 c4) <d f>4(~ | % p10_s4_b5
  <d f>4 bes,4) <ees bes>4(~ | % p10_s4_b6
  <ees bes>4 d4) <c f>4(~ | % p10_s4_b7
  <c f>4 bes,4) <f, f>4~ | % p10_s4_b8
  <f, f>2 <f, f>4~ | % p10_s5_b1
  <f, f>4 bes,4 <f, f>4~ | % p10_s5_b2
  <f, f>2 <f, f>4~ | % p10_s5_b3
  <f, f>4 bes,4 <f, f>4~ | % p10_s5_b4
  <f, f>2.~ | % p10_s5_b5
  <f, f>2.~ | % p10_s5_b6
  <f, f>2.~ | % p10_s5_b7
  <f, f>2.~ | % p10_s5_b8
  <f, f>4 r4 r4 | % p10_s6_b1
  r2 << { \voiceOne <fis d'>4\pp~ } \context Voice = "lhInner" { \voiceTwo a4 } >> | % p10_s6_b2
  << { \voiceOne <fis d'>2 s4 } \context Voice = "lhInner" { \voiceTwo a4 c'4 <fis a d'>4~ } \context Voice = "lhPed" { \voiceFour <d, d>2.\pp~ } >> | % p10_s6_b3
  << { \voiceOne <fis d'>2 s4 } \context Voice = "lhInner" { \voiceTwo a4 c'4 <ges a ees'>4~ } \context Voice = "lhPed" { \voiceFour <d, d>2. } >> | % p10_s6_b4
  << { \voiceOne <ges ees'>2 s4 } \context Voice = "lhInner" { \voiceTwo a4 c'4 <ges a ees'>4~ } \context Voice = "lhPed" { \voiceFour <c, c>2.~ } >> | % p10_s6_b5
  << { \voiceOne <ges ees'>2 s4 } \context Voice = "lhInner" { \voiceTwo a4 c'4 <f a ees'>4~ } \context Voice = "lhPed" { \voiceFour <c, c>2. } >> | % p10_s6_b6
  << { \voiceOne <f ees'>2 s4 } \context Voice = "lhInner" { \voiceTwo a4 c'4 <f a ees'>4~ } \context Voice = "lhPed" { \voiceFour <bes,, bes,>2.~ } >> | % p10_s6_b7
  << { \voiceOne <f ees'>2 <f ees'>4~ } \context Voice = "lhInner" { \voiceTwo a4 c'4 a4 } \context Voice = "lhPed" { \voiceFour <bes,, bes,>2.~ } >> | % p10_s6_b8
  << { \voiceOne <f ees'>2.~ } \context Voice = "lhInner" { \voiceThree bes2 c'4~ } \context Voice = "lhPed" { \voiceFour <bes,, bes,>2.~ } >> | % p10_s7_b1
  << { \voiceOne <f ees'>2.~ } \context Voice = "lhInner" { \voiceThree c'2.~ } \context Voice = "lhPed" { \voiceFour <bes,, bes,>2.~ } >> | % p10_s7_b2
  << { \voiceOne <f ees'>4 r4 r4 } \context Voice = "lhInner" { \voiceThree c'4 s2 } \context Voice = "lhPed" { \voiceTwo <bes,, bes,>4 e,8\p( f, g, a,) } >> | % p10_s7_b3
  << { \voiceOne <f bes d'>4 r4 r4 } \context Voice = "lhPed" { \voiceTwo bes,4 g,8( a, bes, c) } >> \oneVoice | % p10_s7_b4
  d4 c8_\<( d ees f) | % p10_s7_b5
  g4 fis8( g a c'\!) | % p10_s7_b6
  d'2._> | % p10_s7_b7
  g4 r4 r4 | % p10_s7_b8
  <ges bes>2 r4 | % p10_s7_b9

  % ===== Page 11 (pages_v3.p11) =====
  << { \voiceOne <ees' ges'>2( f'4) } \new Voice { \voiceTwo a!2._\p } >> \oneVoice | % p11_s1_b1
  r4 e,!8\p([ f, g, a,]) | % p11_s1_b2
  bes,4 a,8([ bes, c d]) | % p11_s1_b3
  ees4 d8([ ees f g]) | % p11_s1_b4
  g4 fis8([ g a bes]) | % p11_s1_b5
  \grace { cis'16[ d' e'] } \afterGrace d'2.\trill( { cis'16[ d'] } | % p11_s1_b6
  <g g'>2->) r4 | % p11_s1_b7
  <c e'!>2-> r4 | % p11_s1_b8
  \acciaccatura f8 s4 s2 | % p11_s2_b1
  s2. \bar "||" % p11_s2_b2
  s4 a4 a4 | % p11_s2_b3
  << { \voiceOne g2.\( } \new Voice { \voiceTwo r4 b,!4 b,4 } >> \oneVoice | % p11_s2_b4
  <b,! g>4\) <c a>4-.( <bes, g>4-.) | % p11_s2_b5
  <a, f>4 \acciaccatura c8 c'4 c'4 | % p11_s2_b6
  c'4( d4) d4 | % p11_s2_b7
  << { \voiceOne d2.\( } \new Voice { \voiceTwo r4 g,4 g,4 } >> \oneVoice | % p11_s2_b8
  <g, e>4\) <a, f>4-.( <g, e>4-.) | % p11_s3_b1
  <fis, d>4 \acciaccatura a,8 bes4 bes4 | % p11_s3_b2
  bes4( d4) d4 | % p11_s3_b3
  bes,4 <f, f>4 <f, f>4 | % p11_s3_b4
  <f, f>4( <ees, ees>4) <d, d>4 | % p11_s3_b5
  <d, d>4( <ees, ees>4) c'4 | % p11_s3_b6
  c'4( d4) d4 | % p11_s3_b7
  bes,4 <f, f>4 <f, f>4 | % p11_s3_b8
  <f, f>4( <ees, ees>4) <e,! e!>4 | % p11_s4_b1
  <e,! e!>4( <f, f>4) <f,, f,>4-. \bar "||" % p11_s4_b2
  <f,, f,>4 f,8([ ges, a, c]) | % p11_s4_b3
  ees4-> f8([ ges a c']) | % p11_s4_b4
  ees'4-> c'8([ a ges f]) | % p11_s4_b5
  ees4-> <c c'>8([ <a, a> <ges, ges> <f, f>]) | % p11_s4_b6
  <g,,! g,! ees bes ees'>4\sf \voiceTwo a,8([ bes, ees g]) \oneVoice | % p11_s4_b7
  bes4-> a8([ bes ees' g']) | % p11_s4_b8
  bes'4-> g'8([ ees' bes g]) | % p11_s5_b1
  ees4-> bes,8([ g, bes, g,]) | % p11_s5_b2
  <a,, a,>2. | % p11_s5_b3
  <b,,! b,!>4 g,8([ b, d g]) | % p11_s5_b4
  <c, c>2. | % p11_s5_b5
  <d, d>4 d8([ f aes c']) | % p11_s5_b6
  <ees, ees>2. | % p11_s5_b7
  <e,! e!>4 e8([ g bes e'!]) | % p11_s5_b8
  << { \voiceOne f,4( f4) } \new Voice { \voiceTwo f,2 } >> \oneVoice <f,, f,>4 | % p11_s6_b1
  <bes,, bes,>4 r4 <f,, f,>4\f | % p11_s6_b2
  <f,, f,>4\f f,8([ ges, a, c]) | % p11_s6_b3
  \tuplet 7/6 { ees8([ f ges a c' ees' f']) } | % p11_s6_b4
  << { \voiceOne ges'4\sf f,4( f4) } \new Voice { \voiceTwo s4 f,2 } >> \oneVoice | % p11_s6_b5
  << { \voiceOne bes,,4( bes,4) } \new Voice { \voiceTwo bes,,2 } >> \oneVoice <f, f>4\f | % p11_s6_b6
  <f, f>4\f f,8([ ges, a, c]) | % p11_s6_b7
  \tuplet 7/6 { ees8([ f ges a c' ees' f']) } | % p11_s6_b8
  ges'4\sf r4 <f f'>4->~ | % p11_s7_b1
  <f f'>4 <bes, bes>4 ges4->~ | % p11_s7_b2
  ges2-. <f, f>4->~ | % p11_s7_b3
  <f, f>4 <bes,, bes,>4 ges,4->~ | % p11_s7_b4
  ges,2 <f,, f, c ees>4( | % p11_s7_b5
  <bes,, bes, d>4) r4 r4 | % p11_s7_b6
  <f bes d' f'>4-.\f r4 r4 | % p11_s7_b7
  <bes,, bes,>2.\sf\fermata \bar "|." % p11_s7_b8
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
    \tempo 4 = 228
  }
}
