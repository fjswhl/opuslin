\version "2.26.0"

% Source: Robert Schumann — Fantasiestücke, Op. 12, No. 4 "Grillen"
% Edition: Rob. Schumann's Werke für Pianoforte solo, Band II, Edition Peters No. 7003
%          (plate 7005 for Op. 12), Leipzig: C. F. Peters (1887), rev. Alfred Dörffel (1821-1905),
%          fingering by Richard Schmidt (1839-1920).
% License: Public Domain (globally PD: composer d. 1856, editor d. 1905, Schmidt d. 1920, pub. 1887).
% Commons: https://upload.wikimedia.org/wikipedia/commons/7/71/Rob._Schumann%27s_Werke_f%C3%BCr_Pianoforte_solo_%28IA_31761040751125%29.pdf
% Source PDF SHA-256: afd3b0c982f05313484fdd93b7d554b233ef5890a1a6fef904becaa4a7a920ca
% PDF p. 156 s6 + pp. 157-159 (printed pp. 334-337), 19 systems.
% Editorial notes: Richard Schmidt editorial fingerings omitted; Schumann's printed dynamics,
% hairpins, slurs, ties, articulations, pedal markings, grace notes, tempo indications, meter/key
% changes, repeats, and voltas kept.

#(set-global-staff-size 16)

\header {
  title = "Grillen"
  subtitle = "Fantasiestücke, Op. 12, No. 4"
  composer = "Robert Schumann"
  opus = "Op. 12, No. 4"
  source = "C. F. Peters (Edition Peters 7003, plate 7005, 1887), rev. Alfred Dörffel — Public Domain"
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
  \key des \major
  \time 3/4
  \tempo "Mit Humor."
  \override DynamicTextSpanner.style = #'dashed-line
  \repeat volta 2 {

  % --- Section A part 1 (pickup + mm. 1-8) ---
  \partial 4 r4 | % A_p
  R2. | % A_m1
  r4 <aes des' f' aes'>4-. <aes ees' ges' aes'>4-. | % A_m2
  << { \voiceOne <ces' des' f' aes'>2.~\sf | <ces' des' f' aes'>4 <c' ges'>4( <aes f'>4) } \new Voice { \voiceTwo \set tieWaitForNote = ##t s4 <ces' des'>4\marcato~ s4 | <ces' des'>4 des'2 } >> \oneVoice | % A_m3_m4
  << { \voiceOne <ges c' ees'>4( f'4\>^> ees'4)\! } \new Voice { \voiceTwo s4 <f c'>2 } >> \oneVoice | % A_m5
  << { \voiceOne <f bes des'>4( f'4\>^> ees'4)\! } \new Voice { \voiceTwo s4 <f c'>2 } >> \oneVoice | % A_m6
  <f aes c'>4( <a c' ees'>-. <g' bes' ees''>-.) | % A_m7
  <ees' aes'>4-. r4 <c' f' a' c''>4-.\ff | % A_m8

  % --- Section A part 2 (mm. 9-16) ---
  <des' f' bes' des''>4-. <c' f' a' c''>-. <des' f' bes' des''>-. | % A_m9
  <ees' ges' bes' ees''>4-. <f' aes' c'' f''>-. <ges' aes' bes' ges''>-. | % A_m10
  << { \voiceOne <aes' ces'' des'' aes''>2.~\sf | <aes' ces'' des'' f'' aes''>4 <ges' bes' des'' ges''>4( <f' f''>4) } \new Voice { \voiceTwo \set tieWaitForNote = ##t s4 <aes' ces'' des''>4\marcato~ s4 | <aes' ces'' des''>4 s2 } >> \oneVoice | % A_m11_m12
  << { \voiceOne <ees' c'' ees''>4( <f' f''>4\>^> <ees' ees''>4)\! } \new Voice { \voiceTwo s4 c''2 } >> \oneVoice | % A_m13
  << { \voiceOne <des' bes' des''>4( <f' f''>4\>^> <ees' ees''>4)\! } \new Voice { \voiceTwo s4 c''2 } >> \oneVoice | % A_m14
  <c' ges' aes' c''>8\< <des' ges' aes' des''>8 <ees' ges' aes' ees''>4 <f' aes' c'' f''>4-.\! | % A_m15
  <des' f' aes' des''>4-. r4 % A_m16
  }

  % ===== Section B (F minor, 4 flats) =====
  \key f \minor
  c'4_> | % b_p
  << { \voiceOne c''2 g'4 } \new Voice { \voiceTwo c'2.~\p } >> \oneVoice | % b1_t1
  << { \voiceOne aes'4 aes'8-. g'-. f'4 } \new Voice { \voiceTwo c'2 r4 } >> \oneVoice | % b1_t2
  << { \voiceOne bes'4 bes'8-. c''-. des''4 } \new Voice { \voiceTwo g'4 g'4 g'4 } >> \oneVoice | % b1_t3
  << { \voiceOne c''2 c'4_> } \new Voice { \voiceTwo e'2 s4 } >> \oneVoice | % b1_t4
  << { \voiceOne c''2 g'4 } \new Voice { \voiceTwo c'2.~ } >> \oneVoice | % b1_t5
  << { \voiceOne aes'4 aes'8-. g'-. f'4 } \new Voice { \voiceTwo c'4 s2 } >> \oneVoice | % b1_t6
  << { \voiceOne g'8-. aes'8-. bes'4-. g'4 } \new Voice { \voiceTwo f'2 e'4 } >> \oneVoice | % b1_t7
  f'4 r4 aes'4_> \bar "||" % b_m24
  << { \voiceOne aes''4 r4 c''4_> } \new Voice { \voiceTwo r4 <ees' aes'>8( d'8) <ees' aes' c''>4 } >> \oneVoice | % b_m25
  << { \voiceOne c''4 r4 c''4_> } \new Voice { \voiceTwo s4 r2 } >> \oneVoice | % b_m27
  << { \voiceOne c'''4 r4 f''4_> } \new Voice { \voiceTwo r4 <aes' c''>8( g'8) <aes' c'' f''>4 } >> \oneVoice | % b_m28
  << { \voiceOne f''4 r4 g''4_> } \new Voice { \voiceTwo r4 <bes' des''>8( g'8) <bes' des'' g''>4 } >> \oneVoice | % b_m29
  << { \voiceOne g''4 r4 des''4_> } \new Voice { \voiceTwo r4 <g' bes'>8( e'8) <g' bes'>4 } >> \oneVoice | % b_m30
  << { \voiceOne des''4 r4 c''4 } \new Voice { \voiceTwo s4 r2 } >> \oneVoice | % b_m31
  << { \voiceOne c'''2.~ | c'''2 c''4 } \new Voice { \voiceTwo s4 r4 ees'4( | ees''2) s4 } >> \oneVoice | % b_m32_m33
  << { \voiceOne c'''2.~ | c'''2 c'4_> } \new Voice { \voiceTwo s4 r4 e'4( | e''2) s4 } >> \oneVoice \acciaccatura d'8 | % b_m34_m35
  << { \voiceOne c''2 g'4 } \new Voice { \voiceTwo c'2.~\p } >> \oneVoice | % b2_t1
  << { \voiceOne aes'4 aes'8-. g'-. f'4 } \new Voice { \voiceTwo c'2 r4 } >> \oneVoice | % b2_t2
  << { \voiceOne bes'4 bes'8-. c''-. des''4 } \new Voice { \voiceTwo g'4 g'4 g'4 } >> \oneVoice | % b2_t3
  << { \voiceOne c''2 c'4_> } \new Voice { \voiceTwo e'2 s4 } >> \oneVoice | % b2_t4
  << { \voiceOne c''2 g'4 } \new Voice { \voiceTwo c'2.~ } >> \oneVoice | % b2_t5
  << { \voiceOne aes'4 aes'8-. g'-. f'4 } \new Voice { \voiceTwo c'4 s2 } >> \oneVoice | % b2_t6
  << { \voiceOne g'8-. aes'8-. bes'4-. g'4 } \new Voice { \voiceTwo f'2 e'4 } >> \oneVoice | % b2_t7
  f'4 r4 \bar "||" % b_m44

  % ===== Section A' (D-flat major, no repeat) =====
  \key des \major

  % --- Section Ap part 1 (pickup + mm. 1-8) ---
  r4 | % Ap_p
  R2. | % Ap_m1
  r4 <aes des' f' aes'>4-. <aes ees' ges' aes'>4-. | % Ap_m2
  << { \voiceOne <ces' des' f' aes'>2.~\sf | <ces' des' f' aes'>4 <c' ges'>4( <aes f'>4) } \new Voice { \voiceTwo \set tieWaitForNote = ##t s4 <ces' des'>4\marcato~ s4 | <ces' des'>4 des'2 } >> \oneVoice | % Ap_m3_m4
  << { \voiceOne <ges c' ees'>4( f'4\>^> ees'4)\! } \new Voice { \voiceTwo s4 <f c'>2 } >> \oneVoice | % Ap_m5
  << { \voiceOne <f bes des'>4( f'4\>^> ees'4)\! } \new Voice { \voiceTwo s4 <f c'>2 } >> \oneVoice | % Ap_m6
  <f aes c'>4( <a c' ees'>-. <g' bes' ees''>-.) | % Ap_m7
  <ees' aes'>4-. r4 <c' f' a' c''>4-.\ff | % Ap_m8

  % --- Section Ap part 2 (mm. 9-16) ---
  <des' f' bes' des''>4-. <c' f' a' c''>-. <des' f' bes' des''>-. | % Ap_m9
  <ees' ges' bes' ees''>4-. <f' aes' c'' f''>-. <ges' aes' bes' ges''>-. | % Ap_m10
  << { \voiceOne <aes' ces'' des'' aes''>2.~\sf | <aes' ces'' des'' f'' aes''>4 <ges' bes' des'' ges''>4( <f' f''>4) } \new Voice { \voiceTwo \set tieWaitForNote = ##t s4 <aes' ces'' des''>4\marcato~ s4 | <aes' ces'' des''>4 s2 } >> \oneVoice | % Ap_m11_m12
  << { \voiceOne <ees' c'' ees''>4( <f' f''>4\>^> <ees' ees''>4)\! } \new Voice { \voiceTwo s4 c''2 } >> \oneVoice | % Ap_m13
  << { \voiceOne <des' bes' des''>4( <f' f''>4\>^> <ees' ees''>4)\! } \new Voice { \voiceTwo s4 c''2 } >> \oneVoice | % Ap_m14
  <c' ges' aes' c''>8\< <des' ges' aes' des''>8 <ees' ges' aes' ees''>4 <f' aes' c'' f''>4-.\! | % Ap_m15
  <des' f' aes' des''>4-. r4 \bar "||" % Ap_m16

  % ===== Section C (E-flat minor, 6 flats) =====
  \key ees \minor
  r4 | % c_p
  R2. | % c_m1
  R2. | % c_m2
  R2. | % c_m3
  R2. | % c_m4
  R2. | % c_m5
  R2. | % c_m6
  R2. | % c_m7
  \time 2/4
  R2 \bar "||" % c_m8
  \time 3/4
  r4 <bes des' e' g' bes'>2_>\< | % c_m9
  <des' e' g' bes' des''>2_> <e' g' bes' des'' e''>4_>\! | % c_m10
  r4 <f' aes' des'' f''>4\ff <ges' aes' c'' ees''>4 | % c_m11
  <ees' ges' ces'' ees''>2 % c_m11b
  \repeat volta 2 {
  <eeses' f' ces''>4\p~ | % c_m12_p
  <eeses' f' ces''>4 <eeses' f' ces''> <eeses' f' bes'>~ | % c_m13
  <eeses' f' bes'>4 <eeses' f' aes'> <eeses' f' ges'> | % c_m14
  <eeses' f'>4-. <eeses' ges'>-. <eeses' g'>-. | % c_m15
  <eeses' aes'>2 <d' fis'>4\p~ | % c_m15b
  <d' fis'>4 \acciaccatura { a'8 } <cis' g'>4 <b eis'>4~ | % c_m16
  <b eis'>4 \acciaccatura { gis'8 } <ais fis'>4 <a ees'>4~ | % c_m17
  <a ees'>4 \acciaccatura { f'8 } <aes ees'>2~ | % c_m18
  <aes ees'>4 \acciaccatura { ees'8 } <g ees'>4\pp <des'' ges'' bes''>4\mf~ | % c_m19
  <des'' ges'' bes''>4 <des'' f'' aes''>-. <des'' ges'' bes''>-. | % c_m20
  <des'' f'' aes''>2( <d'' f'' aes'' bes''>4~) | % c_m21
  <d'' f'' aes'' bes''>4 <ees'' aes'' ces'''>-. <ees'' aes'' ces''' ees'''>-. | % c_m22
  <ees'' aes'' bes''>4 r4 <des' f' aes' des''>4\f~ | % c_m23
  <des' f' aes' des''>2 <ges' bes' ees'' ges''>4~ | % c_m24
  <ges' bes' ees'' ges''>4^\markup { \italic "ritardando" } <aes' c'' ees''>4 des'4\sf | % c_m25
  <aes' ces'' des'' aes''>2.\sfz\fermata | % c_m26
  <ces' aes' ces''>4\p^\markup { "(a tempo)" }( <ces' aes' ces''> <bes ees' ges'>) | % c_m27
  <aes f'>4( <ges ges'> <ges ces' ees'>~) | % c_m28
  <ges ces' ees'>4 <ges bes des'>-. <f aes des'>-. | % c_m29
  <ges bes des'>4 r4 <ces' des' aes' ces''>4\mf~ | % c_m30
  <ces' des' aes' ces''>4 <bes ees' ges' bes'> <f aes des' f'>~ | % c_m31
  <f aes des' f'>4 <ges des' ges'> <ges ces' ees'>~ | % c_m32
  <ges ces' ees'>4^\markup { \italic "rit." } <ges bes des'>-. <f aes des'>-. | % c_m33
  \alternative {
    \volta 1 {
  <ges bes des'>4 r4 % c_v1
    }
    \volta 2 {
  <ges bes des'>4-. bes4-. \bar "||" % c_v2
    }
  }
  }

  % ===== Section A'' (D-flat major, a tempo) =====
  \key des \major

  % --- Section App part 1 (pickup + mm. 1-8) ---
  r4^\markup { "(a tempo)" } | % App_p
  R2. | % App_m1
  r4 <aes des' f' aes'>4-. <aes ees' ges' aes'>4-. | % App_m2
  << { \voiceOne <ces' des' f' aes'>2.~\sf | <ces' des' f' aes'>4 <c' ges'>4( <aes f'>4) } \new Voice { \voiceTwo \set tieWaitForNote = ##t s4 <ces' des'>4\marcato~ s4 | <ces' des'>4 des'2 } >> \oneVoice | % App_m3_m4
  << { \voiceOne <ges c' ees'>4( f'4\>^> ees'4)\! } \new Voice { \voiceTwo s4 <f c'>2 } >> \oneVoice | % App_m5
  << { \voiceOne <f bes des'>4( f'4\>^> ees'4)\! } \new Voice { \voiceTwo s4 <f c'>2 } >> \oneVoice | % App_m6
  <f aes c'>4( <a c' ees'>-.\f <g' bes' ees''>-.) | % App_m7
  <ees' aes'>4-. r4 <c' f' a' c''>4-.\ff | % App_m8

  % --- Section App part 2 (mm. 9-16) ---
  <des' f' bes' des''>4-. <c' f' a' c''>-. <des' f' bes' des''>-. | % App_m9
  <ees' ges' bes' ees''>4-. <f' aes' c'' f''>-. <ges' aes' bes' ges''>-. | % App_m10
  << { \voiceOne <aes' ces'' des'' aes''>2.~\sf | <aes' ces'' des'' f'' aes''>4 <ges' bes' des'' ges''>4( <f' f''>4) } \new Voice { \voiceTwo \set tieWaitForNote = ##t s4 <aes' ces'' des''>4\marcato~ s4 | <aes' ces'' des''>4 s2 } >> \oneVoice | % App_m11_m12
  << { \voiceOne <ees' c'' ees''>4( <f' f''>4\>^> <ees' ees''>4)\! } \new Voice { \voiceTwo s4 c''2 } >> \oneVoice | % App_m13
  << { \voiceOne <des' bes' des''>4( <f' f''>4\>^> <ees' ees''>4)\! } \new Voice { \voiceTwo s4 c''2 } >> \oneVoice | % App_m14
  <c' ges' aes' c''>8\< <des' ges' aes' des''>8 <ees' ges' aes' ees''>4 <f' aes' c'' f''>4-.\! | % App_m15
  <des' f' aes' des''>4-. r4 \bar "||" % App_m16

  % ===== Section B' (5 flats, transposed up a 4th from B) =====
  f'4_> | % bp_p
  << { \voiceOne f''2 c''4 } \new Voice { \voiceTwo f'2.~\p } >> \oneVoice | % bp1_t1
  << { \voiceOne des''4 des''8-. c''-. bes'4 } \new Voice { \voiceTwo f'2 r4 } >> \oneVoice | % bp1_t2
  << { \voiceOne ees''4 ees''8-. f''-. ges''4 } \new Voice { \voiceTwo c''4 c''4 c''4 } >> \oneVoice | % bp1_t3
  << { \voiceOne f''2 f'4_> } \new Voice { \voiceTwo a'2 s4 } >> \oneVoice | % bp1_t4
  << { \voiceOne f''2 c''4 } \new Voice { \voiceTwo f'2.~ } >> \oneVoice | % bp1_t5
  << { \voiceOne des''4 des''8-. c''-. bes'4 } \new Voice { \voiceTwo f'2 r4 } >> \oneVoice | % bp1_t6
  << { \voiceOne c''8-. des''8-. ees''4-. c''4 } \new Voice { \voiceTwo bes'2 a'4 } >> \oneVoice | % bp1_t7
  bes'4 r4 des''4_> \bar "||" % bp_m24
  << { \voiceOne des'''4 r4 f''4_> } \new Voice { \voiceTwo r4 <aes' des''>8( g'8) <aes' des'' f''>4 } >> \oneVoice | % bp_m25
  << { \voiceOne f''4 r4 f''4_> } \new Voice { \voiceTwo s4 r2 } >> \oneVoice | % bp_m27
  << { \voiceOne f'''4 r4 bes''4_> } \new Voice { \voiceTwo r4 <des'' f''>8( c''8) <des'' f'' bes''>4 } >> \oneVoice | % bp_m28
  << { \voiceOne bes''4 r4 c'''4_> } \new Voice { \voiceTwo r4 <ees'' ges''>8( c''8) <ees'' ges'' c'''>4 } >> \oneVoice | % bp_m29
  << { \voiceOne c'''4 r4 ges''4_> } \new Voice { \voiceTwo r4 <c'' ees''>8( a'8) <c'' ees''>4 } >> \oneVoice | % bp_m30
  << { \voiceOne ges''4 r4 f''4 } \new Voice { \voiceTwo s4 r2 } >> \oneVoice | % bp_m31
  << { \voiceOne f'''2.~ | f'''2 f''4 } \new Voice { \voiceTwo s4 r4 aes'4( | aes''2) s4 } >> \oneVoice | % bp_m32_m33
  << { \voiceOne f'''2.~ | f'''2 f'4_> } \new Voice { \voiceTwo s4 r4 a'4( | a''2) s4 } >> \oneVoice \acciaccatura g'8 | % bp_m34_m35
  << { \voiceOne f''2 c''4 } \new Voice { \voiceTwo f'2.~\p } >> \oneVoice | % bp2_t1
  << { \voiceOne des''4 des''8-. c''-. bes'4 } \new Voice { \voiceTwo f'2 r4 } >> \oneVoice | % bp2_t2
  << { \voiceOne ees''4 ees''8-. f''-. ges''4 } \new Voice { \voiceTwo c''4 c''4 c''4 } >> \oneVoice | % bp2_t3
  << { \voiceOne f''2 f'4_> } \new Voice { \voiceTwo a'2 s4 } >> \oneVoice | % bp2_t4
  << { \voiceOne f''2 c''4 } \new Voice { \voiceTwo f'2.~ } >> \oneVoice | % bp2_t5
  << { \voiceOne des''4 des''8-. c''-. bes'4 } \new Voice { \voiceTwo f'2 r4 } >> \oneVoice | % bp2_t6
  << { \voiceOne c''8-. des''8-. ees''4-. c''4 } \new Voice { \voiceTwo bes'2 a'4 } >> \oneVoice | % bp2_t7
  bes'4 r4 \bar "||" % bp_m44

  % ===== Section A''' (Final return) =====

  % --- Section Appp part 1 (pickup + mm. 1-8) ---
  r4 | % Appp_p
  R2. | % Appp_m1
  r4 <aes des' f' aes'>4-. <aes ees' ges' aes'>4-. | % Appp_m2
  << { \voiceOne <ces' des' f' aes'>2.~\sf | <ces' des' f' aes'>4 <c' ges'>4( <aes f'>4) } \new Voice { \voiceTwo \set tieWaitForNote = ##t s4 <ces' des'>4\marcato~ s4 | <ces' des'>4 des'2 } >> \oneVoice | % Appp_m3_m4
  << { \voiceOne <ges c' ees'>4( f'4\>^> ees'4)\! } \new Voice { \voiceTwo s4 <f c'>2 } >> \oneVoice | % Appp_m5
  << { \voiceOne <f bes des'>4( f'4\>^> ees'4)\! } \new Voice { \voiceTwo s4 <f c'>2 } >> \oneVoice | % Appp_m6
  <f aes c'>4( <a c' ees'>-. <g' bes' ees''>-.) | % Appp_m7
  <ees' aes'>4-. r4 <c' f' a' c''>4-.\ff | % Appp_m8

  % --- Section Appp part 2 (mm. 9-16) ---
  <des' f' bes' des''>4-. <c' f' a' c''>-. <des' f' bes' des''>-. | % Appp_m9
  <ees' ges' bes' ees''>4-. <f' aes' c'' f''>-. <ges' aes' bes' ges''>-. | % Appp_m10
  << { \voiceOne <aes' ces'' des'' aes''>2.~\sf | <aes' ces'' des'' f'' aes''>4 <ges' bes' des'' ges''>4( <f' f''>4) } \new Voice { \voiceTwo \set tieWaitForNote = ##t s4 <aes' ces'' des''>4\marcato~ s4 | <aes' ces'' des''>4 s2 } >> \oneVoice | % Appp_m11_m12
  << { \voiceOne <ees' c'' ees''>4( <f' f''>4\>^> <ees' ees''>4)\! } \new Voice { \voiceTwo s4 c''2 } >> \oneVoice | % Appp_m13
  << { \voiceOne <des' bes' des''>4( <f' f''>4\>^> <ees' ees''>4)\! } \new Voice { \voiceTwo s4 c''2 } >> \oneVoice | % Appp_m14
  <c' ges' aes' c''>8\< <des' ges' aes' des''>8 <ees' ges' aes' ees''>4 <f' aes' c'' f''>4-.\f\! | % Appp_m15
  <des' f' aes' des''>4-.\f r4 \bar "|." % Appp_m16
}

lh = {
  \clef bass
  \key des \major
  \time 3/4
  \override DynamicTextSpanner.style = #'dashed-line
  \repeat volta 2 {

  % --- Section A part 1 (pickup + mm. 1-8) ---
  << { \voiceOne <f a c'>4-.\mf } \new Voice { \voiceTwo <f,, f,>4-. } >> \oneVoice | % A_p
  << { \voiceOne <f bes des'>4-. <f a c'>-. <f bes des'>-. } \new Voice { \voiceTwo <bes,, bes,>2._\markup { \italic "Pedal" } } >> \oneVoice | % A_m1
  << { \voiceOne <ges bes des'>4-. s2 } \new Voice { \voiceTwo <aes,, aes,>8\< <ges,, ges,>8 <f,, f,>4 <ees,, ees,>4\! } >> \oneVoice | % A_m2
  <des,, des,>2.( | <aes,, aes,>2.) | % A_m3_m4
  <aes,, aes,>4 <a,, a,>2_>~ | % A_m5
  <a,, a,>4 <aes,, aes,>2_>( | % A_m6
  <bes,, bes,>4) <ees, ees>4-.\< <ees ees'>4-.\! | % A_m7
  <aes c'>4-. <aes,>4-. <f, f>4-. | % A_m8

  % --- Section A part 2 (mm. 9-16) ---
  <bes, bes>2 <bes, bes>4 | % A_m9
  <aes, aes>8\< <ges, ges> <f, f>4 <ees, ees>4\! | % A_m10
  <des, des>2.( | <aes, aes>2.) | % A_m11_m12
  <aes, aes>4 <a, f c'>2_>( | % A_m13
  <bes, f bes>4) <aes, ees bes>2_>( | % A_m14
  <aes, ees aes>8-.) <bes, ees bes>8-. <c ees c'>4-. <aes, ees aes>4-. | % A_m15
  <des, aes, des>4-. r4 % A_m16
  }

  % ===== Section B (F minor, 4 flats) =====
  \key f \minor
  r4 | % b_p
  <c, g,>4 <c, g,>8 e8 g4 | % b1_t1
  \acciaccatura g,8 f4-. aes4-. c'4-. | % b1_t2
  \acciaccatura bes,8 des'4 des'8-. c'8-. bes4 | % b1_t3
  << { \voiceOne aes4 g4 s4 } \new Voice { \voiceTwo c2 r4 } >> \oneVoice | % b1_t4
  <c, g,>4 <c, g,>8 e8 g4 | % b1_t5
  \acciaccatura g,8 f4-. aes4-. c'4-. | % b1_t6
  \acciaccatura g,8 des'8-. c'8-. bes4-. <c g>4 | % b1_t7
  << { \voiceOne f,4 g4 s4 } \new Voice { \voiceTwo f,2 r4 } >> \oneVoice \bar "||" % b_m24
  aes,,4\sf <ees aes ees'>8( d8) <ees aes ees'>4 | % b_m25
  aes,4 <ees aes c'>8( d8) <ees aes c'>4 | % b_m27
  <aes,, aes,>4 <aes c' ees'>8( f8) <aes c' ees'>4 | % b_m28
  aes,4 <aes des' f'>8( f8) <aes des' f'>4 | % b_m29
  g,4 <g bes ees'>8( d8) <g bes ees'>4 | % b_m30
  g,4\sustainOn <ees aes c'>8( d8) <ees aes c'>4 | % b_m31
  g,4 <ees aes c'>8( d8) <ees aes c'>4 | g,4 <ees aes c'>8( d8) <ees aes c'>4\sustainOff | % b_m32_m33
  g,4\sustainOn <bes c'>8( e8) <bes c'>4 | g,4 <bes c'>8( e8) <bes c'>4\sustainOff | % b_m34_m35
  <c, g,>4 <c, g,>8 e8 g4 | % b2_t1
  \acciaccatura g,8 f4-. aes4-. c'4-. | % b2_t2
  \acciaccatura bes,8 des'4 des'8-. c'8-. bes4 | % b2_t3
  << { \voiceOne aes4 g4 s4 } \new Voice { \voiceTwo c2 r4 } >> \oneVoice | % b2_t4
  <c, g,>4 <c, g,>8 e8 g4 | % b2_t5
  \acciaccatura g,8 f4-. aes4-. c'4-. | % b2_t6
  \acciaccatura g,8 des'8-. c'8-. bes4-. <c g>4 | % b2_t7
  << { \voiceOne f,4 g4 } \new Voice { \voiceTwo f,2 } >> \oneVoice \bar "||" % b_m44

  % ===== Section A' (D-flat major, no repeat) =====
  \key des \major

  % --- Section Ap part 1 (pickup + mm. 1-8) ---
  << { \voiceOne <f a c'>4-.\f } \new Voice { \voiceTwo <f,, f,>4-. } >> \oneVoice | % Ap_p
  << { \voiceOne <f bes des'>4-. <f a c'>-. <f bes des'>-. } \new Voice { \voiceTwo <bes,, bes,>2. } >> \oneVoice | % Ap_m1
  << { \voiceOne <ges bes des'>4-. s2 } \new Voice { \voiceTwo <aes,, aes,>8\< <ges,, ges,>8 <f,, f,>4 <ees,, ees,>4\! } >> \oneVoice | % Ap_m2
  <des,, des,>2.( | <aes,, aes,>2.) | % Ap_m3_m4
  <aes,, aes,>4 <a,, a,>2_>~ | % Ap_m5
  <a,, a,>4 <aes,, aes,>2_>( | % Ap_m6
  <bes,, bes,>4) <ees, ees>4-.\< <ees ees'>4-.\! | % Ap_m7
  <aes c'>4-. <aes,>4-. <f, f>4-. | % Ap_m8

  % --- Section Ap part 2 (mm. 9-16) ---
  <bes, bes>2 <bes, bes>4 | % Ap_m9
  <aes, aes>8\< <ges, ges> <f, f>4 <ees, ees>4\! | % Ap_m10
  <des, des>2.( | <aes, aes>2.) | % Ap_m11_m12
  <aes, aes>4 <a, f c'>2_>( | % Ap_m13
  <bes, f bes>4) <aes, ees bes>2_>( | % Ap_m14
  <aes, ees aes>8-.) <bes, ees bes>8-. <c ees c'>4-. <aes, ees aes>4-. | % Ap_m15
  <des, aes, des>4-. r4 \bar "||" % Ap_m16

  % ===== Section C (E-flat minor, 6 flats) =====
  \key ees \minor
  << { \voiceOne <des ges bes>4\p~ } \new Voice { \voiceTwo ges,4~ } >> \oneVoice | % c_p
  << { \voiceOne <des ges bes>4 <des f aes> <des ges bes> } \new Voice { \voiceTwo ges,4 des, ges, } >> \oneVoice | % c_m1
  << { \voiceOne <des f aes>2 <des ees a>4~ } \new Voice { \voiceTwo des,4 ees,8 des,8 des,4~ } >> \oneVoice | % c_m2
  << { \voiceOne <des ees a>4 <ees aes c'> <ees aes ees'> } \new Voice { \voiceTwo des,4 aes,,8 bes,,8 ces,8 des,8 } >> \oneVoice | % c_m3
  << { \voiceOne <ees ges bes>2 <ces ees ges ces' des'>4~ } \new Voice { \voiceTwo ees,2 ces,4~ } >> \oneVoice | % c_m4
  << { \voiceOne <ces ees ges ces' des'>4 <des ges bes ces'> <ces ees ges ces' des'> } \new Voice { \voiceTwo ces,4 <ges,, ges,>4 ces,4 } >> \oneVoice | % c_m5
  << { \voiceOne <ces ees ges ces' des'>2 <aes ces' ees' ges'>4_>~ } \new Voice { \voiceTwo <ges,, ges,>4 <f,, f,>8 <ees,, ees,>8 <f,, f,>4~ } >> \oneVoice | % c_m6
  << { \voiceOne <aes ces' ees' ges'>4 <a c' ees'>4 <bes des' ees' aes'>4_>~ } \new Voice { \voiceTwo <f,, f,>4 <bes,, bes,>8 <aes,, aes,>8 <f,, f,>4~ } >> \oneVoice | % c_m7
  \time 2/4
  << { \voiceOne <bes des' ees' aes'>4 <bes ces' ges'>4_> } \new Voice { \voiceTwo <f,, f,>4 <bes,, bes,>8 <aes,, aes,>8 } >> \oneVoice \bar "||" % c_m8
  \time 3/4
  r4 <g,, g,>2_> | % c_m9
  <bes,, bes,>2_> <des, des>4_> | % c_m10
  <aes,, aes,>4 <aes des'>4 <aes c'>4 | % c_m11
  <des aes des'>2 % c_m11b
  \repeat volta 2 {
  <des ces'>4~ | % c_m12_p
  <des ces'>4 <des ces'> <des bes ces'>~ | % c_m13
  <des bes ces'>4 <des aes ces'> <des ges ces'> | % c_m14
  <des f ces'>4-. <des ges ces'>-. <des g ces'>-. | % c_m15
  <des aes ces'>2 <d a>4~ | % c_m15b
  <d a>4 <e a>4 <cis g>4~ | % c_m16
  <cis g>4 <b, fis>4 <c ges>4~ | % c_m17
  <c ges>4 <ees, ees>2~ | % c_m18
  <aes, ees>4 <des, des>4 \clef treble <des' ges' bes'>4~ | % c_m19
  <des' ges' bes'>4 <des' f' aes'>-. <des' ges' bes'>-. | % c_m20
  << { \voiceOne <f' aes'>2 <ees' g'>4~ } \new Voice { \voiceTwo des'4 des'8 c'8 bes4~ } >> \oneVoice | % c_m21
  << { \voiceOne <ees' g'>4 aes'4-. ees'4-. } \new Voice { \voiceTwo bes4 aes8 bes8 ces'8 des'8 } >> \oneVoice | % c_m22
  ees'4 r4 \clef bass <ges, ges>4~ | % c_m23
  <ges, ges>4 <ges, ges>8 <f, f>8 <ees, ees>4~ | % c_m24
  <ees, ees>4 <aes, aes>8 <ges, ges>8 \tuplet 5/4 { f,16\sustainOn des16 f16 aes16 ces'16 } | % c_m25
  <f, des f aes ces' des'>2.\fermata\sustainOff | % c_m26
  <f, f>4( <f, f> <bes, des>) | % c_m27
  <ces des>4( <aes, ees> ces~) | % c_m28
  ces4 des-. <ces, des>-. | % c_m29
  <ges, des>4 r4 <f, des>4~ | % c_m30
  <f, des>4 <ges, des> <ces des>~ | % c_m31
  <ces des>4 <aes, des> <bes, ees>~ | % c_m32
  <bes, ees>4 des-. <ces, des>-. | % c_m33
  \alternative {
    \volta 1 {
  <f, des>4 r4 % c_v1
    }
    \volta 2 {
  <f, des>4-. bes,4-. \bar "||" % c_v2
    }
  }
  }

  % ===== Section A'' (D-flat major, a tempo) =====
  \key des \major

  % --- Section App part 1 (pickup + mm. 1-8) ---
  << { \voiceOne <f a c'>4-.\f } \new Voice { \voiceTwo <f,, f,>4-. } >> \oneVoice | % App_p
  << { \voiceOne <f bes des'>4-. <f a c'>-. <f bes des'>-. } \new Voice { \voiceTwo <bes,, bes,>2. } >> \oneVoice | % App_m1
  << { \voiceOne <ges bes des'>4-. s2 } \new Voice { \voiceTwo <aes,, aes,>8\< <ges,, ges,>8 <f,, f,>4 <ees,, ees,>4\! } >> \oneVoice | % App_m2
  <des,, des,>2.( | <aes,, aes,>2.) | % App_m3_m4
  <aes,, aes,>4 <a,, a,>2_>~ | % App_m5
  <a,, a,>4 <aes,, aes,>2_>( | % App_m6
  <bes,, bes,>4) <ees, ees>4-.\< <ees ees'>4-.\! | % App_m7
  <aes c'>4-. <aes,>4-. <f, f>4-. | % App_m8

  % --- Section App part 2 (mm. 9-16) ---
  <bes, bes>2 <bes, bes>4 | % App_m9
  <aes, aes>8\< <ges, ges> <f, f>4 <ees, ees>4\! | % App_m10
  <des, des>2.( | <aes, aes>2.) | % App_m11_m12
  <aes, aes>4 <a, f c'>2_>( | % App_m13
  <bes, f bes>4) <aes, ees bes>2_>( | % App_m14
  <aes, ees aes>8-.) <bes, ees bes>8-. <c ees c'>4-. <aes, ees aes>4-. | % App_m15
  <des, aes, des>4-. r4 \bar "||" % App_m16

  % ===== Section B' (5 flats, transposed up a 4th from B) =====
  r4 | % bp_p
  <f, c>4 <f, c>8 a8 c'4 | % bp1_t1
  \acciaccatura c8 bes4-. des'4-. f'4-. | % bp1_t2
  \acciaccatura ees8 ges'4 ges'8-. f'8-. ees'4 | % bp1_t3
  << { \voiceOne des'4 c'4 s4 } \new Voice { \voiceTwo f2 r4 } >> \oneVoice | % bp1_t4
  <f, c>4 <f, c>8 a8 c'4 | % bp1_t5
  \acciaccatura c8 bes4-. des'4-. f'4-. | % bp1_t6
  \acciaccatura c8 ges'8-. f'8-. ees'4-. <f c'>4 | % bp1_t7
  << { \voiceOne bes,4 c'4 s4 } \new Voice { \voiceTwo bes,2 r4 } >> \oneVoice \bar "||" % bp_m24
  des,4\sf <aes des' aes'>8( g8) <aes des' aes'>4 | % bp_m25
  des4 <aes des' f'>8( g8) <aes des' f'>4 | % bp_m27
  <des, des>4 <des' f' aes'>8( bes8) <des' f' aes'>4 | % bp_m28
  des4 <des' ges' bes'>8( bes8) <des' ges' bes'>4 | % bp_m29
  c4 <c' ees' aes'>8( g8) <c' ees' aes'>4 | % bp_m30
  c4\sustainOn <aes des' f'>8( g8) <aes des' f'>4 | % bp_m31
  c4 <aes des' f'>8( g8) <aes des' f'>4 | c4 <aes des' f'>8( g8) <aes des' f'>4\sustainOff | % bp_m32_m33
  c4\sustainOn <ees' f'>8( a8) <ees' f'>4 | c4 <ees' f'>8( a8) <ees' f'>4\sustainOff | % bp_m34_m35
  <f, c>4 <f, c>8 a8 c'4 | % bp2_t1
  \acciaccatura c8 bes4-. des'4-. f'4-. | % bp2_t2
  \acciaccatura ees8 ges'4 ges'8-. f'8-. ees'4 | % bp2_t3
  << { \voiceOne des'4 c'4 s4 } \new Voice { \voiceTwo f2 r4 } >> \oneVoice | % bp2_t4
  <f, c>4 <f, c>8 a8 c'4 | % bp2_t5
  \acciaccatura c8 bes4-. des'4-. f'4-. | % bp2_t6
  \acciaccatura c8 ges'8-. f'8-. ees'4-. <f c'>4 | % bp2_t7
  << { \voiceOne bes,4 c'4 } \new Voice { \voiceTwo bes,2 } >> \oneVoice \bar "||" % bp_m44

  % ===== Section A''' (Final return) =====

  % --- Section Appp part 1 (pickup + mm. 1-8) ---
  << { \voiceOne <f a c'>4-.\f } \new Voice { \voiceTwo <f,, f,>4-. } >> \oneVoice | % Appp_p
  << { \voiceOne <f bes des'>4-. <f a c'>-. <f bes des'>-. } \new Voice { \voiceTwo <bes,, bes,>2. } >> \oneVoice | % Appp_m1
  << { \voiceOne <ges bes des'>4-. s2 } \new Voice { \voiceTwo <aes,, aes,>8\< <ges,, ges,>8 <f,, f,>4 <ees,, ees,>4\! } >> \oneVoice | % Appp_m2
  <des,, des,>2.( | <aes,, aes,>2.) | % Appp_m3_m4
  <aes,, aes,>4 <a,, a,>2_>~ | % Appp_m5
  <a,, a,>4 <aes,, aes,>2_>( | % Appp_m6
  <bes,, bes,>4) <ees, ees>4-.\< <ees ees'>4-.\! | % Appp_m7
  <aes c'>4-. <aes,>4-. <f, f>4-. | % Appp_m8

  % --- Section Appp part 2 (mm. 9-16) ---
  <bes, bes>2 <bes, bes>4 | % Appp_m9
  <aes, aes>8\< <ges, ges> <f, f>4 <ees, ees>4\! | % Appp_m10
  <des, des>2.( | <aes, aes>2.) | % Appp_m11_m12
  <aes, aes>4 <a, f c'>2_>( | % Appp_m13
  <bes, f bes>4) <aes, ees bes>2_>( | % Appp_m14
  <aes, ees aes>8-.) <bes, ees bes>8-. <c ees c'>4-. <aes, ees aes>4-. | % Appp_m15
  <des, aes, des>4-. r4 \bar "|." % Appp_m16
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
    \tempo 4 = 126
  }
}
