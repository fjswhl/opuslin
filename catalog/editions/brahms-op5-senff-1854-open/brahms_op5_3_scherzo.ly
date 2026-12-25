\version "2.26.0"

% Source: Johannes Brahms — Piano Sonata No. 3 in F minor, Op. 5, III. Scherzo (+ Trio)
% Edition: First edition, Bartholf Senff, Leipzig, 1854 (plate 101; Röder'sche Officin).
% License: Public Domain (globally PD: composer d. 1897, pub. 1854).
% Commons: https://upload.wikimedia.org/wikipedia/commons/2/27/Piano_Sonata_No.3%2C_Op.5_%28IA_imslp-sonata-no3-op5-brahms-johannes%29.pdf
% Source PDF SHA-256: 8ce4c05247d0ba928c2ba0b3305000cd7a43aee8e59837e65b962af2d96ed663
% PDF pp. 22-26 (printed pp. 20-24), 25 systems, Scherzo (F minor) + Trio (Db major), D.S. al Fine.
% Editorial notes: Self-contained LilyPond 2.26.0, absolute pitches (no \relative). No editorial
% fingerings added. Dynamics, hairpins, slurs, ties, articulations, pedal, ottava, clefs, repeats,
% Fine, and D.S. al Fine transcribed directly from the 1854 Bartholf Senff first edition.
% D.S. al Fine uses LilyPond \repeat segno 2 { ... \volta 2 \fine \volta 1 { ... } } so
% \unfoldRepeats MIDI plays the full Trio repeat + Scherzo return (343 bars).
% Senff 1854 plate notes:
%  - p22_s4_b2 (m. 20) RH prints no natural on E4; literal ees' retained (C7 implies e').
%  - p24_s3_b1 (m. 80) RH 64th grace prints 7 heads des4-g4-bes4-des5-des5-g5!-bes5 (both
%    4th and 5th heads sit at D5); shifted +1 octave to sounding pitch under active \ottava #1.
%  - p24_s3_b3 (m. 82) RH 64th grace prints 7 heads ges4-c5-ees5-ges5-a5-c6-ees6 leading
%    to ges7 (4th ledger line G6 with flat, y=1042.5); shifted +1 octave under active \ottava #1.
%  - p24_s3_b6 (m. 85) LH b2 prints no natural on D3 (encoded d, matching diminished harmony).
%  - p24_s4_b6 (m. 91) RH b1 prints no natural on A3 (encoded a, matching LH natural on A1/A2).

\header {
  title = "Scherzo"
  subtitle = "from Piano Sonata No. 3 in F minor, Op. 5 (III)"
  composer = "Johannes Brahms"
  opus = "Op. 5, III"
  source = "Bartholf Senff, Leipzig (1854, plate 101) — Public Domain"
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

rh = {
  \clef treble
  \key f \minor
  \time 3/4
  \tempo "Allegro energico"

  % ===== p22 =====
  \grace { \change Staff = "lh" \stemDown e64([ g bes c' \change Staff = "rh" \stemDown e' g' bes' c'' e'' g'' bes'' c''']) } \stemNeutral e'''4-.\f r8 <c'' c'''>8-. <bes' bes''>4-. | \bar "||" % p22_s1_b1
  \repeat segno 2 { \key f \minor
  r8 <aes' aes''>8-. <g' g''>4-. <f' f''>4-. | % p22_s1_b2
  <e' bes' d'' e''>4-. <e' e''>4-. <f' f''>4-. | % p22_s1_b3
  <c' f' c''>2-> r8. \tuplet 3/2 { c''32( d'' e'') } | % p22_s1_b4
  <f' f''>4-. r8 <e' e''>8-. <f' f''>4-. | % p22_s1_b5
  r8 <aes' aes''>8-. <g' g''>4-. <ges' ges''>4-. | % p22_s2_b1
  r8 <bes' bes''>8-. <gis' gis''>4-. <a' a''>4-. | % p22_s2_b2
  <c'' c'''>4-. <bes' bes''>2-> | % p22_s2_b3
  \grace { \stemDown des'64([ e' g' bes' des'' e'' g'' bes'']) } \stemNeutral \ottava #1 des''''4-.\sf r8 <bes'' bes'''>8-. <aes'' aes'''>4-. | % p22_s2_b4
  r8 <aes'' aes'''>8-. <g'' g'''>4-. <f'' f'''>4-. | % p22_s2_b5
  <d'' aes'' des''' e'''>4-. <e'' e'''>4-. <f'' f'''>4-. | % p22_s2_b6
  <bes' ees'' bes''>2-> r8. \tuplet 3/2 { a''32( bes'' c''') } | % p22_s3_b1
  <f'' f'''>4-.\>^\markup { \italic "legg." } r8 <a' a''>8-. <bes' bes''>4-. | % p22_s3_b2
  \ottava #0 r8\p <c'' c'''>8-. <g' g''>4-. <aes' aes''>4-. | % p22_s3_b3
  r8 <f'' f'''>8-. <d' d''>4-. <e' e''>4-. | % p22_s3_b4
  \ottava #1 <bes'' bes'''>8\arpeggio( g''' e''' c''') bes'4-. | % p22_s3_b5
  \ottava #0 <aes' c'' f'' aes''>4-.\f r4 r4 | % p22_s3_b6
  <aes' c'' f'' aes''>4-. r4 r4 | % p22_s3_b7
  <aes' c'' f'' aes''>4-. r4 r4 | % p22_s4_b1
  <c' ees' g' bes' c''>2\arpeggio-> r4 | % p22_s4_b2
  << { des''2.-> } \\ { r4 e'4( c''4) } >> | % p22_s4_b3
  << { b'2( c''4 } \\ { r4 e'4( aes'4) } >> | % p22_s4_b4
  << { des''2 c''4 } \\ { r4 e'4( g'4) } >> | % p22_s4_b5
  << { ees''2 d''4) } \\ { r4 f'4( b'4) } >> | % p22_s4_b6
  <aes' c'' f'' aes''>4-.\f r4 r4 | % p22_s4_b7
  <ees' aes' c'' ees''>4-. r4 r4 | % p22_s4_b8
  <ees' aes' c'' ees''>4-. r4 r4 | % p22_s5_b1
  <bes des' f' aes' bes'>2\arpeggio-> r4 | % p22_s5_b2
  << { des''2.\< } \\ { r4 des'4( <aes' c''>4) } >> | % p22_s5_b3
  << { ges''2.\! } \\ { r4 aes'4( <des'' f''>4) } >> | % p22_s5_b4
  << { des''2.\< } \\ { r4 des'4( <aes' c''>4) } >> | % p22_s5_b5
  << { ges''2.\! } \\ { r4 aes'4( <des'' f''>4) } >> | % p22_s5_b6
  << { \voiceOne des'2.(\p^\markup { \bold "a tempo." } } \new Voice { \voiceTwo r4 ges4( bes4) } >> \oneVoice | % p22_s5_b7

  % ===== p23 =====
  << { \voiceOne aes'2. } \new Voice { \voiceTwo r4 ges4( <b c'>4) } >> \oneVoice | % p23_s1_b1
  g'2.) | % p23_s1_b2
  \ottava #1 <bes'' bes'''>8(\pp f''' d''' bes'') bes'4-. | % p23_s1_b3
  R2. | % p23_s1_b4
  aes'''8( ees''' ces''' aes'') aes'4-. | % p23_s1_b5
  R2. | % p23_s1_b6
  ges'''8( ees''' bes'' ges'') ges'4-. | % p23_s1_b7
  R2. | % p23_s1_b8
  f'''8(\pp c''' aes'' f'') des''4-. | % p23_s2_b1
  ees'''8( c''' aes'' f'') c''4-. | % p23_s2_b2
  ges'''8( des''' bes'' ges'') des''4-. | % p23_s2_b3
  ees'''8( ces''' aes'' f'') ces''4-. | % p23_s2_b4
  gis'''8( d''' b'' gis'') e''4-. | % p23_s2_b5
  gis'''8( dis''' b'' gis'') dis''4-. | % p23_s2_b6
  a'''8( fis''' cis''' a'') fis''4-. | % p23_s3_b1
  gis'''8( d''' b'' gis'') e''4-. | % p23_s3_b2
  b'''8(^\markup { \italic "cresc." } f''' d''' b'') f''4-. | % p23_s3_b3
  c''''8( g''' e''' c''') e''4-. | % p23_s3_b4
  cis''''8( bes''' ees''' cis''') ees''4-. | % p23_s3_b5
  d''''8( b''' f''' d''') d''4-. | % p23_s3_b6
  f''''8(\f b''' aes''' f''') b''4-. | % p23_s4_b1
  e''''8( c'''' f''' d''') c'''4-. | % p23_s4_b2
  ees''''8( c'''' a''' ees''') a''4-. | % p23_s4_b3
  d''''8(^\markup { \italic "dim." } b''' aes''' d''') b''4-. | % p23_s4_b4
  c''''8( f''' d''' b'') f''4-. | % p23_s4_b5
  b'''8( fis''' d''' b'') fis''4-. | % p23_s4_b6
  fis'''8( ees''' c''' fis'') ees''4-. | % p23_s5_b1
  ees'''8( c''' fis'' ees'') c''4-. | % p23_s5_b2
  \ottava #0 b''8->( f'' d'' b') g'4-. | % p23_s5_b3
  R2. | % p23_s5_b4
  b'8( f' d' b) g4-. | % p23_s5_b5
  R2. | % p23_s5_b6

  % ===== p24_scherzo =====
  r4 r8 aes8-. g4-. | % p24_s1_b1
  r4 r8 aes8-. g4-. | % p24_s1_b2
  r4 r8 aes8-. g4-. | % p24_s1_b3
  r8 <aes aes'>8-.[ r8 <g g'>8-. r8 <f f'>8-.] | % p24_s1_b4
  <c'' f'' aes'' c'''>4-.\f r8 <bes' bes''>8-. <aes' aes''>4-. | % p24_s1_b5
  r8 <aes' aes''>8-. <g' g''>4-. <f' f''>4-. | % p24_s1_b6
  <e' g' d'' e''>4-. <e' e''>4-. <f' f''>4-. | % p24_s1_b7
  <c' f' c''>2-> r8. \tuplet 3/2 { c''32( d'' e'') } | % p24_s2_b1
  <f' f''>4-. r8 <e' e''>8-. <f' f''>4-. | % p24_s2_b2
  r8 <bes' bes''>8-. <g' g''>4-. <ges' ges''>4-. | % p24_s2_b3
  r8 <c'' c'''>8-. <gis' gis''>4-. <a' a''>4-. | % p24_s2_b4
  <des'' des'''>4-. <c'' c'''>2-> | % p24_s2_b5
  \grace { \stemDown des'64([\< e' g' bes' des'' e'' g'' bes'']) } \stemNeutral \ottava #1 des''''4-. r8 <bes'' bes'''>8-. <aes'' aes'''>4-.\! | % p24_s2_b6
  r8 <ges'' ges'''>8-. <f'' f'''>4-. <ees'' ees'''>4-. | % p24_s2_b7
  \grace { \stemDown des''64([ g'' bes'' des''' des''' g'''! bes''']) } \stemNeutral e''''4-. r8 <c''' c''''>8-. <bes'' bes'''>4-. | % p24_s3_b1
  r8 <aes'' aes'''>8-. <g'' g'''>4-. <f'' f'''>4-. | % p24_s3_b2
  \grace { \stemDown ges''64([ c''' ees''' ges''' a'''! c'''' ees'''']) } \stemNeutral ges''''4-.\ff r8 <e''' e''''>8-. <des''' des''''>4-. | % p24_s3_b3
  r8 <b'' b'''>8-.[ r8 <aes'' aes'''>8-. r8 <f'' f'''>8-.] | % p24_s3_b4
  \ottava #0 r8 <c'' c'''>8-.[ r8 <b' b''>8-. r8 <aes' aes''>8-.] | % p24_s3_b5
  r8 <f' f''>8-.[ r8 <c' c''>8-. r8 <b b'>8-.] | % p24_s3_b6
  r8 <aes aes'>8-.[ r8 <g g'>8-. r8 <f f'>8-.] | % p24_s4_b1
  d'2-> <aes' c'' f'' aes''>4\arpeggio-. | % p24_s4_b2
  des'2-> <aes' c'' f'' aes''>4\arpeggio-. | % p24_s4_b3
  c'2-> <aes' c'' f'' aes''>4\arpeggio-. | % p24_s4_b4
  bes2-> <g' bes' e'' g''>4\arpeggio-. | % p24_s4_b5
  a2-> <aes' c'' f'' aes''>4\arpeggio-. | % p24_s4_b6
  bes2-> <bes' des'' ges'' bes''>4\arpeggio-. | % p24_s4_b7
  c'2-> <f' aes' c'' f''>4\arpeggio-. | % p24_s4_b8
  c'2-> <e' g' c'' e''>4\arpeggio-. | % p24_s4_b9
  <f' aes' c'' f''>4-. r4 <f' aes' c'' f''>4-. | % p24_s4_b10
  <f' aes' c'' f''>4-. r4 <f aes c' f'>4-. | % p24_s5_b1
  <f aes c' f'>4-. r4 r4 | % p24_s5_b2
  <f aes c' f'>4-. r4 r4 | % p24_s5_b3
  R2. | % p24_s5_b4
  R2. | % p24_s5_b5

  % ===== p24_trio =====
  \volta 2 \fine \volta 1 { \key des \major \clef treble \repeat volta 2 {
  <f aes des' f'>2.(\p^\markup { \bold "Trio." \hspace #0.8 \italic "legato" } | % p24_s5_b1
  <aes ees' aes'>2.~ | % p24_s5_b2
  <aes ees' aes'>2.\< | % p24_s5_b3
  <bes ges' bes'>2 <c' aes' c''>4\! | % p24_s5_b4
  <des' bes' des''>2 <bes ges' bes'>4 | % p24_s5_b5
  <ges ees' ges'>2\> <f des' f'>4\! | % p24_s5_b6

  % ===== p25 =====
  <f aes des' f'>2.~\> | % p25_s1_b1
  <f aes des' f'>2)\! r4 | % p25_s1_b2
  <f aes des' f'>2.( | % p25_s1_b3
  <aes ees' aes'>2.~ | % p25_s1_b4
  <aes ees' aes'>2.\< | % p25_s1_b5
  <des' bes' des''>2 <ees' bes' c'' ees''>4\! | % p25_s1_b6
  <f' aes' des''~ f''>2 <des' aes' des''>4 | % p25_s1_b7
  <bes ges' bes'>2\> <aes c' ees'>4 | % p25_s1_b8
  <f aes des' f'>2.~ | % p25_s1_b9
  <f aes des' f'>2)\! r4 | % p25_s1_b10
  <ges bes ees'>2.\pp | % p25_s1_b11
  <aes ees' ges'>2.~ | % p25_s2_b1
  <aes ees' ges'>2(^\markup { \italic "cresc." } <aes ces' d' f'>4) | % p25_s2_b2
  <ces' d' f' aes'>2( <aes c' ees' ges'>4) | % p25_s2_b3
  <d' f' aes' ces''>2~ <d' f' aes' bes'>4 | % p25_s2_b4
  <aes' ces'' d'' f''>2(-\tweak text #"rf" \rfz <f' aes' ces'' ees''>4) | % p25_s2_b5
  << { \voiceTwo <d' f' aes'>2.~(_\markup { \italic "dim." } } \context Voice = "s2u" { \voiceOne d''2.->~ } >> \oneVoice | % p25_s2_b6
  << { \voiceTwo <d' f' aes'>2. } \context Voice = "s2u" { \voiceOne d''4 ees'' c'' } >> \oneVoice | % p25_s2_b7
  << { \voiceTwo <des' f' aes'>2.~ } \new Voice { \voiceOne des''2. } >> \oneVoice | % p25_s2_b8
  << { \voiceTwo <des' f' aes'>2. } \new Voice { \voiceOne bes'4 ces'' aes' } >> \oneVoice | % p25_s2_b9
  << { \voiceTwo <des' f'>2. } \new Voice { \voiceOne bes'2. } >> \oneVoice | % p25_s2_b10
  << { \voiceTwo <des' f'>2.) } \new Voice { \voiceOne bes'4 beses' aes' } >> \oneVoice | % p25_s2_b11
  } \alternative { {
  <des' ees' g'>2.( | % p25_s3_v1_b1
  <ges c' aes'>2.~ | % p25_s3_v1_b2
  <ges c' aes'>2. | % p25_s3_v1_b3
  <ges c' ees'>2.) | % p25_s3_v1_b4
  } {
  <des' ees' g'>2.(\p | % p25_s3_v2_b1
  <aes c' aes'>2.~\< | % p25_s3_v2_b2
  <aes c' aes'>2.\!\> | % p25_s3_v2_b3
  <aes c' ees'>2.) | % p25_s3_v2_b4
  } } \bar "||"
  <f aes des' f'>2.\!\p^\markup { \italic "legato" } | % p25_s3_b1
  <aes ees' aes'>2.~ | % p25_s3_b2
  <aes ees' aes'>2.\< | % p25_s3_b3
  <ees' bes' ees''>2 <f' c'' ees'' ges''>4\! | % p25_s3_b4
  <ges' bes' ees'' ges''>2 <f' aes' c'' e''>4 | % p25_s3_b5
  <ees' bes' ees''>2\> <des' bes' des''>4\! | % p25_s4_b1
  <ces' ees' aes' ces''>2. | % p25_s4_b2
  <ees' bes' ees''>2.~ | % p25_s4_b3
  <ees' bes' ees''>2.\< | % p25_s4_b4
  <aes' des'' ges'' aes''>2 <bes' ges'' bes''>4\! | % p25_s4_b5
  <bes' des'' aes'' ces'''>2 <bes' ges'' bes''>4 | % p25_s4_b6
  <bes' f'' aes''>2 <ges' ees'' ges''>4 | % p25_s4_b7
  <ges' des'' f''>2\> <ees' c'' ees''>4\! | % p25_s4_b8
  <ges' des'' ges''>2.~ | % p25_s4_b9
  <ges' des'' ges''>2^\markup { \italic "sosten." } <ees' c'' ees''>4 | % p25_s4_b10
  <ges' des'' ges''>2.\p | % p25_s4_b11
  <ges' des'' ges''>2.~( | % p25_s5_b1
  <ges' des'' ges''>2.~\> | % p25_s5_b2
  <ges' des'' ges''>2.~ | % p25_s5_b3
  <ges' des'' ges''>2.) | % p25_s5_b4
  <f' des'' f''>2\! r4 | % p25_s5_b5
  <f' aes' des'' f''>2.\pp^\markup { \italic "molto legato" } | % p25_s5_b6
  <aes' ees'' aes''>2.~( | % p25_s5_b7
  <aes' ees'' aes''>2.) | % p25_s5_b8
  <bes' ges'' bes''>2 <c'' aes'' c'''>4 | % p25_s5_b9
  <des'' bes'' des'''>2 <bes' ges'' bes''>4 | % p25_s5_b10
  <ges' ees'' ges''>2 <f' des'' f''>4 | % p25_s5_b11
  <f' des'' f''>2.( | % p25_s5_b12
  <ees' c'' ees''>2) r4 | % p25_s5_b13

  % ===== p26 =====
  <ges' bes' ees'' ges''>2.^\markup { \italic "dim." } | % p26_s1_b1
  <aes' ees'' aes''>2.~( | % p26_s1_b2
  <aes' ees'' aes''>2.) | % p26_s1_b3
  <ees'' ges'' ees'''>2 <ees'' beses'' f'''>4 | % p26_s1_b4
  \ottava #1 <fes'' des''' fes'''>2. | % p26_s1_b5
  <ges'' bes'' ges'''>2.~( | % p26_s1_b6
  <ges'' bes'' ges'''>2.) | % p26_s1_b7
  <aes'' ces''' f''' aes'''>2.~( | % p26_s1_b8
  <aes'' ces''' f''' aes'''>2.) | % p26_s1_b9
  <bes'' fes''' bes'''>2. | % p26_s1_b10
  <ces''' ees''' ces''''>2.~\pp( | % p26_s1_b11
  <ces''' ees''' ces''''>2) <ces''' ees''' ces''''>4-\tweak text #"rf" \rfz~( | % p26_s1_b12
  <ces''' ees''' ces''''>2.~ | % p26_s2_b1
  <ces''' ees''' ces''''>2) <ces''' ees''' ces''''>4-\tweak text #"rf" \rfz~( | % p26_s2_b2
  <ces''' ees''' ces''''>2.~^\markup { \italic "cresc." } | % p26_s2_b3
  <ces''' ees''' ces''''>2) <c''' ees''' c''''>4-\tweak text #"rf" \rfz~( | % p26_s2_b4
  <c''' ees''' c''''>2.~ | % p26_s2_b5
  <c''' ees''' c''''>2) \ottava #0 <c'' ees'' aes'' c'''>4^\markup { \bold "loco" } | % p26_s2_b6
  <des'' aes'' des'''>2\f <aes' aes''>4 | % p26_s2_b7
  <ges' ees'' ges''>2 <f' des'' f''>4 | % p26_s2_b8
  <ees' c'' ees''>2.~( | % p26_s2_b9
  <ees' c'' ees''>4)-.\< <aes' aes''>-. <ees'' ees'''>-. | % p26_s3_b1
  <aes'' des''' f'''>2-\tweak text #"rf" \rfz\! <des'' des'''>4 | % p26_s3_b2
  <aes' f'' aes''>2 <ges' ees'' ges''>4 | % p26_s3_b3
  <ees' c'' ees''>2.~(\< | % p26_s3_b4
  <ees' c'' ees''>4)-. <aes' aes''>-. <ees'' ees'''>-.\! | % p26_s3_b5
  <aes'' des''' aes'''>4\ff r8 <f'' f'''>8-. <des'' des'''>4-. | % p26_s3_b6
  r8 <aes' aes''>8-. r <f' f''>8-. r <des' des''>8-. | % p26_s3_b7
  r8 <aes aes'>8-. r <f f'>8-. r <aes aes'>8-. | % p26_s3_b8
  r8 <des' des''>8-. r <f' f''>8-. r <aes' aes''>8-. | % p26_s3_b9
  <des'' f'' aes'' f'''>2.-> | % p26_s4_b1
  \ottava #1 <f'' aes'' bes'' ees'''>2.^\markup { \italic "cresc." } | % p26_s4_b2
  <f'' aes'' des''' f'''>2. | % p26_s4_b3
  <ges'' des''' ges'''>2. | % p26_s4_b4
  <a'' des''' ees''' a'''>2. | % p26_s4_b5
  <aes'' des''' ees''' aes'''>2.\< | % p26_s4_b6
  <a'' des''' ees''' a'''>2.\! | % p26_s4_b7
  <aes'' des''' ees''' bes'''>2.~( | % p26_s4_b8
  <aes'' des''' ees''' bes'''>2.) | % p26_s4_b9
  <aes'' c''' ees''' aes'''>2. \ottava #0 | % p26_s4_b10
  R2. | % p26_s4_b11
  aes8[(\f\<^\markup { \bold "loco" } c' ees' aes' c'' ees''])\! | % p26_s5_b1
  <aes' des'' f'' aes''>4-. r8 <ges' ges''>8-. <f' f''>4-. | % p26_s5_b2
  r8 <des' des''>8-. <c' c''>4-. <des' des''>4-. | % p26_s5_b3
  <aes c' aes'>2.-> | % p26_s5_b4
  aes8[(\< ces' ees' aes' ces'' ees''])\! | % p26_s5_b5
  <bes' ees'' ges'' bes''>4-. r8 <aes' aes''>8-. <ges' ges''>4-. | % p26_s5_b6
  r8 <ees' ees''>8-. <d' d''>4-. <ees' ees''>4-. | % p26_s5_b7
  <bes d' bes'>2.-> | % p26_s5_b8
  bes8[(\< des' f' bes' des'' f''])\! | % p26_s5_b9
  \bar "||"
  <c'' g'' e'''>4-.\f r8 <c'' c'''>8-. <bes' bes''>4-. | % p26_s5_b10
  } }
}

lh = {
  \clef bass
  \key f \minor
  \time 3/4

  % ===== p22 =====
  \grace { s64*12 } <e,, e,>4-.^\markup { \italic "sempre Ped." } <e bes c' e'>4-. <bes c' e' g'>4-. | \bar "||" % p22_s1_b1
  \repeat segno 2 { \key f \minor
  <f,, f,>4-. <f aes des'>4-. <aes des'>4-. | % p22_s1_b2
  <g,, g,>4-. <f aes des'>4-. <bes c' des' e'>4-. | % p22_s1_b3
  <aes,, aes,>4-. <f aes>4-. <aes c'>4-. | % p22_s1_b4
  <a,, a,>4-. <f c'>4-. <c' ees'>4-. | % p22_s1_b5
  <bes,, bes,>4-. <f bes des'>4-. <bes des'>4-. | % p22_s2_b1
  <c, c>4-. <f c' ees'>4-. <c' ees' f'>4-. | % p22_s2_b2
  <des, des>4-. <f bes des'>4-. <bes des' f'>4-. | % p22_s2_b3
  \grace { s64*8 } <d, d>4-. <f aes c' des' e'>4-. <aes c' des' f'>4-. | % p22_s2_b4
  <ees, ees>4-. <ges bes ees'>4-. <bes ees' ges'>4-. | % p22_s2_b5
  <f, f>4-. <aes c' des' e'>4-. <c' des' e' aes'>4-. | % p22_s2_b6
  <ges, ges>4-. <ges bes ees'>4-. <bes ees' ges'>4-. | % p22_s3_b1
  <g, g>4-. <g bes ees'>4-. <bes c' e' f'>4-. | % p22_s3_b2
  <aes, aes>4-. <f aes des'>4-. <aes des' f'>4-. | % p22_s3_b3
  <a, a>4-. <f c'>4-. <c' ees'>4-. | % p22_s3_b4
  <bes, f des'>4\arpeggio r4 r4 | % p22_s3_b5
  <e,, e,>4\f^\markup { \italic "ben marcato" } r8 <f,, f,>8-. <g,, g,>4-. | % p22_s3_b6
  r8 <aes,, aes,>8-. <bes,, bes,>4-. <c, c>4-. | % p22_s3_b7
  <c, c>4-. <bes,, bes,>4-. <aes,, aes,>4-. | % p22_s4_b1
  <g, g>2_> r4 | % p22_s4_b2
  r8\p^\markup { \italic "leggiero" } ges,8-. e,4-. f,4-. | % p22_s4_b3
  r8\< ges,8-. f,4-. ges,4-. | % p22_s4_b4
  r8 aes,8-. fis,4-. g,4-. | % p22_s4_b5
  r8 bes,8-. g,4-. aes,4-.\! | % p22_s4_b6
  <e,, e,>4 r8 <f,, f,>8-. <g,, g,>4-. | % p22_s4_b7
  r8 <ges,, ges,>8-. <aes,, aes,>4-. <bes,, bes,>4-. | % p22_s4_b8
  <bes,, bes,>4-. <aes,, aes,>4-. <ges,, ges,>4-. | % p22_s5_b1
  <ees, ees>2_> r4 | % p22_s5_b2
  r8\p^\markup { \italic "leggiero" } ges,8-. ees,4-. ges,4-. | % p22_s5_b3
  r8^\markup { \italic "sosten." } ges,8-. d,4-. ees,4-. | % p22_s5_b4
  r8 ges,8-. ees,4-. ges,4-. | % p22_s5_b5
  r8 ges,8-. d,4-. ees,4-. | % p22_s5_b6
  r8 ges,8-. ees,4-. ges,4-. | % p22_s5_b7

  % ===== p23 =====
  r8\< ges,8-. d,4-. ees,4-.\! | % p23_s1_b1
  << { r4 ees4( <a c'>4) } \\ { r8 ges,8 e,4 g,4 } >> | % p23_s1_b2
  g,,4\sustainOn r4 r4\sustainOff | % p23_s1_b3
  <aes,, aes,>2( <bes,, bes,>4~ | % p23_s1_b4
  << { <bes,, bes,>2.) } { s4\sustainOn s4 s4\sustainOff } >> | % p23_s1_b5
  <bes,, bes,>2( <b,, b,>4~ | % p23_s1_b6
  << { <b,, b,>2.) } { s4\sustainOn s4 s4\sustainOff } >> | % p23_s1_b7
  <c, c>2( <des, des>4 | % p23_s1_b8
  <c, c>2)\sustainOn^\markup { \italic "molto leggiero" } <f, f>4\sustainOff | % p23_s2_b1
  <aes, aes>2(\sustainOn <c c'>4)\sustainOff | % p23_s2_b2
  <des, des>2(^\markup { \italic "sempre Ped." } <ges, ges>4) | % p23_s2_b3
  <aes, aes>2( <des des'>4) | % p23_s2_b4
  <e, e>2( <gis, gis>4) | % p23_s2_b5
  <b, b>2( <dis dis'>4) | % p23_s2_b6
  <fis, fis>2( <b, b>4) | % p23_s3_b1
  <b, b>2( <e e'>4) | % p23_s3_b2
  <g, g>2( <b, b>4) | % p23_s3_b3
  <g, g>2( <c c'>4) | % p23_s3_b4
  <g, g>2( <cis cis'>4) | % p23_s3_b5
  <g, g>2( <d d'>4-.) | % p23_s3_b6
  <g, g>4-. r4 <aes aes'>4->(~ | % p23_s4_b1
  <aes aes'>2 <g g'>4) | % p23_s4_b2
  <g, g>4-. r4 <fis fis'>4->(~ | % p23_s4_b3
  <fis fis'>2 <f f'>4) | % p23_s4_b4
  <g, g>4-. r4 <e e'>4->(~ | % p23_s4_b5
  <e e'>2 <ees ees'>4) | % p23_s4_b6
  <g, g>4-. r4 <c c'>4->(~ | % p23_s5_b1
  <c c'>2 <a, a>4) | % p23_s5_b2
  <g, g>4 r4 r4 | % p23_s5_b3
  g,4-.\p r8 aes,8-. g,4-. | % p23_s5_b4
  R2. | % p23_s5_b5
  g,4-. r8 aes,8-. g,4-. | % p23_s5_b6

  % ===== p24_scherzo =====
  r4 r8 aes,8-. g,4-. | % p24_s1_b1
  r4 r8 aes,8-. g,4-. | % p24_s1_b2
  r4 r8 aes,8-.\< g,4-. | % p24_s1_b3
  aes,4-. g,4-. f,4-.\! | % p24_s1_b4
  <e, e>4-. <e bes c'>4-. <bes c' e' g'>4-. | % p24_s1_b5
  <f, f>4-. <f aes c'>4-. <aes c' f'>4-. | % p24_s1_b6
  <c c'>4-> r8 <bes, bes>8-. <aes, aes>4-. | % p24_s1_b7
  r8 <aes, aes>8-. <g, g>4-. <f, f>4-. | % p24_s2_b1
  <ees, ees>4-. <ees f a>4-. <f aes c'>4-. | % p24_s2_b2
  <des, des>4-. <f bes>4-. <bes des'>4-. | % p24_s2_b3
  <c, c>4-. <f c' ees'>4-. <c' ees' f'>4-. | % p24_s2_b4
  <bes,, bes,>4-. <f bes des'>4-. <bes des' f'>4-. | % p24_s2_b5
  \grace { s64*8 } <c, c>4-.^\markup { \italic "più f" } <d, d>4-. <ees, ees>4-. | % p24_s2_b6
  <bes, bes>4-> r8 <aes, aes>8-. <ges, ges>4-. | % p24_s2_b7
  \grace { s64*7 } <e, e>4-. <f, f>4-. <g, g>4-. | % p24_s3_b1
  <c c'>4-> <bes, bes>4-. <aes, aes>4-. | % p24_s3_b2
  \grace { s64*7 } <a, c ees g c'>4\arpeggio r8 \clef treble e''8-. c''4-. | % p24_s3_b3
  b'4-. aes'4-. f'4-. | % p24_s3_b4
  \clef bass c'4-. b4-. aes4-. | % p24_s3_b5
  f4-. d4-. b,4-. | % p24_s3_b6
  aes,4-. g,4-. f,4-. | % p24_s4_b1
  <d, d>2_>\sustainOn <f aes c' f'>4\arpeggio-. | % p24_s4_b2
  <des, des>2_>\sustainOn <f aes c' f'>4\arpeggio-. | % p24_s4_b3
  <c, c>2_>\sustainOn <f aes c' f'>4\arpeggio-. | % p24_s4_b4
  <bes,, bes,>2_>\sustainOn <g bes c' e'>4\arpeggio-. | % p24_s4_b5
  <a,, a,>2_>\sustainOn_\markup { \italic "sempre" } <f aes c' f'>4\arpeggio-. | % p24_s4_b6
  <bes,, bes,>2_> <ges bes des' ges'>4\arpeggio-. | % p24_s4_b7
  <c, c>2_> <f aes c' f'>4\arpeggio-. | % p24_s4_b8
  <c, c>2_> <e g c' e'>4\arpeggio-. | % p24_s4_b9
  <f, c f>4\arpeggio-. r4 <f,, c, f,>4\arpeggio-. | % p24_s4_b10
  <f, f>4-. r4 <f,, c, f,>4-. | % p24_s5_b1
  <f,, c, f,>4-. r4 r4 | % p24_s5_b2
  <f,, c, f,>4-. r4 r4 | % p24_s5_b3
  R2. | % p24_s5_b4
  R2. | % p24_s5_b5

  % ===== p24_trio =====
  \volta 2 \fine \volta 1 { \key des \major \clef bass \repeat volta 2 {
  <des, des>2.( | % p24_s5_b1
  <c, c>2.~ | % p24_s5_b2
  <c, c>2. | % p24_s5_b3
  <bes,, bes,>2 <aes,, aes,>4 | % p24_s5_b4
  <ges,, ges,>2.~ | % p24_s5_b5
  <ges,, ges,>2 <g,, g,>4 | % p24_s5_b6

  % ===== p25 =====
  <aes,, aes,>2.~ | % p25_s1_b1
  <aes,, aes,>2) r4 | % p25_s1_b2
  <des, des>2.( | % p25_s1_b3
  <c, c>2.~ | % p25_s1_b4
  <c, c>2. | % p25_s1_b5
  <bes,, bes,>2 <ges,, ges,>4 | % p25_s1_b6
  <f,, f,>2. | % p25_s1_b7
  <ges,, ges,>2. | % p25_s1_b8
  <g,, g,>2. | % p25_s1_b9
  <aes,, aes,>2) r4 | % p25_s1_b10
  <ees,, ees,>4-.( <ees,, ees,>-. <ees,, ees,>-.) | % p25_s1_b11
  <ees,, ees,>2.-> | % p25_s2_b1
  <ees,, ees,>4-.( <ees,, ees,>-. <ees,, ees,>-.) | % p25_s2_b2
  <ees,, ees,>2.-> | % p25_s2_b3
  <ees,, ees,>4-.( <ees,, ees,>-. <ees,, ees,>-.) | % p25_s2_b4
  <ees,, ees,>2.-> | % p25_s2_b5
  <ees,, ees,>2.( | % p25_s2_b6
  <e,, e,>2. | % p25_s2_b7
  <f,, f,>2. | % p25_s2_b8
  <ges,, ges,>2. | % p25_s2_b9
  <g,, g,>2. | % p25_s2_b10
  <aes,, aes,>2.) | % p25_s2_b11
  } \alternative { {
  <beses,, beses,>2.( | % p25_s3_v1_b1
  <aes,, aes,>2.~ | % p25_s3_v1_b2
  <aes,, aes,>2.~ | % p25_s3_v1_b3
  <aes,, aes,>2.) | % p25_s3_v1_b4
  } {
  <beses,, beses,>2.( | % p25_s3_v2_b1
  <aes,, aes,>2.~ | % p25_s3_v2_b2
  <aes,, aes,>2.~ | % p25_s3_v2_b3
  <aes,, aes,>2.) | % p25_s3_v2_b4
  } } \bar "||"
  <des, des>2. | % p25_s3_b1
  <c, c>2.~ | % p25_s3_b2
  <c, c>2. | % p25_s3_b3
  <ces, ces>2 <aes,, aes,>4 | % p25_s3_b4
  <ees,, ees,>2 <f,, f,>4 | % p25_s3_b5
  <ges,, ges,>2 <g,, g,>4 | % p25_s4_b1
  <aes,, aes,>2. | % p25_s4_b2
  <ges,, ges,>2.~ | % p25_s4_b3
  <ges,, ges,>2. | % p25_s4_b4
  <f,, f,>2 <ees,, ees,>4 | % p25_s4_b5
  <d,, d,>2 <ees,, ees,>4 | % p25_s4_b6
  <f,, f,>2 <ges,, ges,>4 | % p25_s4_b7
  <g,, g,>2 <aes,, aes,>4 | % p25_s4_b8
  <g,, g,>2.~ | % p25_s4_b9
  <g,, g,>2 <aes,, aes,>4 | % p25_s4_b10
  <g,, g,>2. | % p25_s4_b11
  <ges,, ges,>2.~( | % p25_s5_b1
  <ges,, ges,>2.) | % p25_s5_b2
  <g,, g,>2.~( | % p25_s5_b3
  <g,, g,>2.) | % p25_s5_b4
  <aes,, aes,>2 r4 | % p25_s5_b5
  <des, des>2. | % p25_s5_b6
  <c, c>2.~( | % p25_s5_b7
  <c, c>2.) | % p25_s5_b8
  <bes,, bes,>2 <aes,, aes,>4 | % p25_s5_b9
  <ges,, ges,>2.~( | % p25_s5_b10
  <ges,, ges,>2 <g,, g,>4) | % p25_s5_b11
  <aes,, aes,>2.~( | % p25_s5_b12
  <aes,, aes,>2) r4 | % p25_s5_b13

  % ===== p26 =====
  <c, c>2. | % p26_s1_b1
  <ces, ces>2.~( | % p26_s1_b2
  <ces, ces>2.) | % p26_s1_b3
  <beses,, beses,>2 <ges,, ges,>4 | % p26_s1_b4
  <fes,, fes,>2. | % p26_s1_b5
  <ees,, ees,>2.~( | % p26_s1_b6
  <ees,, ees,>2.) | % p26_s1_b7
  <f,, f,>2.~( | % p26_s1_b8
  <f,, f,>2.) | % p26_s1_b9
  <aes,, aes,>2. | % p26_s1_b10
  <bes,, bes,>4-. r8 <bes,, bes,>8-. <bes,, bes,>4->~(\sustainOn | % p26_s1_b11
  <bes,, bes,>2) \clef treble \arpeggioNormal <ces' ees' ges' ces''>4\arpeggio \clef bass | % p26_s1_b12
  <bes,, bes,>4 r8 <ces, ces>8 <bes,, bes,>4~(\sustainOff\sustainOn | % p26_s2_b1
  <bes,, bes,>2) \clef treble <ces' ees' ges' ces''>4\arpeggio \clef bass | % p26_s2_b2
  <a,, a,>4 r8 <bes,, bes,>8 <a,, a,>4~(\sustainOff\sustainOn | % p26_s2_b3
  <a,, a,>2) \clef treble <c' ees' ges' c''>4\arpeggio \clef bass | % p26_s2_b4
  <aes,, aes,>4 r8 <bes,, bes,>8 <aes,, aes,>4~(\sustainOff\sustainOn | % p26_s2_b5
  <aes,, aes,>2) <aes,, aes,>4\sustainOff | % p26_s2_b6
  <f,, f,>2.-> | % p26_s2_b7
  <ges,, ges,>2.-> | % p26_s2_b8
  <g,, g,>2.-> | % p26_s2_b9
  <aes,, aes,>2.-> | % p26_s3_b1
  <f,, f,>2.-> | % p26_s3_b2
  <ges,, ges,>2.-> | % p26_s3_b3
  <g,, g,>2.-> | % p26_s3_b4
  <aes,, aes,>2.-> | % p26_s3_b5
  <f,, des, f,>4\sustainOn r8 <des' f'>8-. <aes des'>4-. | % p26_s3_b6
  aes4-. f-. des-. | % p26_s3_b7
  aes,4-. f,-. aes,-. | % p26_s3_b8
  des4-. f-. aes-. \clef treble | % p26_s3_b9
  <des' aes'>2.-> | % p26_s4_b1
  << { <c' c''>4( <des' des''> <c' c''>) } \\ { <des' aes'>2. } >> | % p26_s4_b2
  <ces' des' aes' ces''>2. | % p26_s4_b3
  << { <bes bes'>4( <ces' ces''> <bes bes'>) } \\ { <des' ees'>2. } >> | % p26_s4_b4
  <beses des' ees' beses'>2. | % p26_s4_b5
  << { <aes aes'>4( <beses beses'> <aes aes'>) } \\ { <des' ees'>2. } >> | % p26_s4_b6
  <a des' ees' a'>2. | % p26_s4_b7
  <aes des' ees' aes'>2. | % p26_s4_b8
  \clef bass <aes,, aes,>2\sustainOn r4 | % p26_s4_b9
  <ees ges aes c' ges'>2.\sustainOff\sustainOn | % p26_s4_b10
  R2.\sustainOff | % p26_s4_b11
  aes,8[( c ees aes c' ees']) | % p26_s5_b1
  <des, des>4-.^\markup { \italic "col Pedale" } <f aes>-. <aes des'>-. | % p26_s5_b2
  f,4-. <des f>-. <f aes>-. | % p26_s5_b3
  <aes, ees>2.-> | % p26_s5_b4
  aes,8[( ces ees aes ces' ees']) | % p26_s5_b5
  <ees, ees>4-. <ges bes>-. <bes ees'>-. | % p26_s5_b6
  ges,4-. <ees ges>-. <ges bes>-. | % p26_s5_b7
  <bes, f>2.-> | % p26_s5_b8
  bes,8[( des f bes des' f']) | % p26_s5_b9
  \bar "||"
  <e,, e,>4-. <e bes c' e'>-. <bes c' e' g'>-. | % p26_s5_b10
  } }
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
    \tempo 4 = 152
  }
}
