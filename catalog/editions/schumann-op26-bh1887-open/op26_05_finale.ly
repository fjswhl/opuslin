\version "2.26.0"

% Source: Robert Schumann — Faschingsschwank aus Wien, Op. 26, V. Finale
% Edition: Robert Schumann's Werke, Serie VII No. 62 (Serie 7 No. 24),
%          Breitkopf & Härtel, Leipzig, 1887 (plate R. S. 62.),
%          ed. Clara Schumann (1819-1896). Composed 1839.
% License: Public Domain (globally PD: composer d. 1856, editor d. 1896, pub. 1887).
% Commons: https://upload.wikimedia.org/wikipedia/commons/7/76/Faschingsschwank_aus_Wien%2C_Op.26_%28IA_imslp-aus-wien-op26-schumann-robert%29.pdf
% Source PDF SHA-256: accb13f22187091a565a8e42feee2488492524e49812f7c678dca9aad5ef39d1
% PDF pp. 18-23 (printed pp. 18-23), 42 systems, B-flat major, 2/4.
% Target album: schumann-72050c12eee1 (Carnival Scenes from Vienna, Op. 26).
% Editorial notes: Editorial fingerings omitted; printed dynamics, hairpins, slurs, ties,
% articulations, accents, staccatos, pedal markings, fermatas, clef changes, repeats,
% and tempo markings preserved faithfully from Breitkopf & Härtel 1887 (R. S. 62.).

\header {
  title = "Faschingsschwank aus Wien, Op. 26"
  subtitle = "V. Finale"
  composer = "Robert Schumann"
  opus = "Op. 26, No. 5"
  source = "Robert Schumann's Werke, Serie VII No. 62 (Breitkopf & Härtel, 1887, ed. Clara Schumann) — Public Domain"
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
  \time 2/4
  \tempo "Höchst lebhaft." 4 = 138
  \repeat volta 2 {

  % ===== Page 18 =====
  << { \voiceOne <bes' bes''>2^\marcato } \new Voice { \voiceTwo s8\sf d'16[ f'] ees'[ ges'] bes[ c'] } >> \oneVoice | % p18_s1_b1
  <bes bes'>2^\marcato | % p18_s1_b2
  s2 | % p18_s1_b3
  s2 | % p18_s1_b4
  << { \voiceOne <f'' f'''>2^\marcato } \new Voice { \voiceTwo s8 a'16[ c''] bes'[ des''] e'[ g'] } >> \oneVoice | % p18_s1_b5
  <f' f''>2^\marcato | % p18_s1_b6
  <f f'>2^\marcato~ | % p18_s2_b1
  <f f'>4 r4 | % p18_s2_b2
  r8\f bes'16[\< d'] bes'[ ees'] bes'[ f']\! | % p18_s2_b3
  << { \voiceOne s4. f''8 } \new Voice { \voiceTwo bes'16[\> g'] bes'[ f'] bes'[ ees']\! bes'[\f f'] } >> \oneVoice | % p18_s2_b4
  << { \voiceOne d''8 s4. } \new Voice { \voiceTwo bes'16[\f d'] bes'[\< ees'] bes'[ f'] bes'[ g']\! } >> \oneVoice | % p18_s2_b5
  << { \voiceOne s4. f''8 } \new Voice { \voiceTwo bes'16[\> g'] bes'[ f'] bes'[ ees']\! bes'[\f f'] } >> \oneVoice | % p18_s2_b6
  << { \voiceOne d''8 s4. } \new Voice { \voiceTwo bes'16[\f e'] g''[\< g'] g''[ a'] g''[ bes']\! } >> \oneVoice | % p18_s2_b7
  << { \voiceOne s4. d'''8 } \new Voice { \voiceTwo g''16[\> c''] g''[ bes'] g''[ a']\! fis''[\f d''] } >> \oneVoice | % p18_s3_b1
  << { \voiceOne c'''8 s4. } \new Voice { \voiceTwo g''16[\f c''] g''[ g'] g''[ a'] g''[ bes'] } >> \oneVoice | % p18_s3_b2
  << { \voiceOne s4. d'''8 } \new Voice { \voiceTwo g''16[\> c''] g''[ bes'] g''[ a']\! fis''[\f d''] } >> \oneVoice | % p18_s3_b3
  << { \voiceOne bes''8 s4. } \new Voice { \voiceTwo g''16[\f bes'] bes''[\> c''] bes''[ e'']\! bes''[\f c''] } >> \oneVoice | % p18_s3_b4
  << { \voiceOne s4. <c'' g'' c'''>8 } \new Voice { \voiceTwo bes''16[ e''] bes''[ c''] bes''[ e''] s8 } >> \oneVoice | % p18_s3_b5
  << { \voiceOne a''8 s4. } \new Voice { \voiceTwo <c'' f''>16[\f c''] a''[\> d''] a''[ a']\! a''[ d''] } >> \oneVoice | % p18_s3_b6
  << { \voiceOne s4. <bes' bes''>8 } \new Voice { \voiceTwo a''16[ d''] a''[ a'] a''[ d''] s8 } >> \oneVoice | % p18_s3_b7
  << { \voiceOne <g' g''>8 s4. } \new Voice { \voiceTwo g''16[\f bes'] g''[\> c''] g''[ d'']\! <a' a''>8\f } >> \oneVoice | % p18_s4_b1
  << { \voiceOne <f' f''>8 s4. } \new Voice { \voiceTwo f''16[\f bes'] f''[\> bes'] f''[ c'']\! <d' d''>8\f } >> \oneVoice | % p18_s4_b2
  << { \voiceOne <f' f''>8 s4. } \new Voice { \voiceTwo f''16[\f bes'] f''[\> c''] f''[ d'']\! <f' f''>8-.\f } >> \oneVoice | % p18_s4_b3
  <bes' d'' f''>8-.[ <g' bes' ees''>-. <a' c'' f''>-. <g' bes' c'' e''!>-.] | % p18_s4_b4
  <g' bes' d'' f''>8-. r8 <ees' bes'>4->~ | % p18_s4_b5
  <ees' bes'>8( <e' c''> <c' bes'> <ees' bes'>) | % p18_s4_b6
  <ees' bes'>8( <e' c''> <c' bes'> <ees' bes'>) | % p18_s4_b7
  <ees' bes'>8 r8 <g' des''>4->~ | % p18_s4_b8
  <g' des''>8( <g' ees''> <f' c''> <g' des''>) | % p18_s4_b9
  <b' f''>8( <g' d''> <a' ees''> <b' f''>) | % p18_s5_b1
  <b' f''>8 r8\p << { \voiceOne bes''4~ } \new Voice { \voiceTwo d''8[ dis''] } >> \oneVoice | % p18_s5_b2
  << { \voiceOne bes''8[ c''' a'' bes''] } \new Voice { \voiceTwo e''!4 c''8 d'' } >> \oneVoice | % p18_s5_b3
  <e''! c'''>8([ <c'' a''> <d'' bes''> <e'' c'''>]) | % p18_s5_b4
  <c'' a''>8 r8 << { \voiceOne ees'''4~ } \new Voice { \voiceTwo g''8[-> gis''] } >> \oneVoice | % p18_s5_b5
  << { \voiceOne ees'''8[ f''' d''' ees'''] } \new Voice { \voiceTwo a''4 g''8 a'' } >> \oneVoice | % p18_s5_b6
  <bes'' f'''>8([ <g'' ees'''> <a'' ees'''> <bes'' f'''>]) | % p18_s5_b7
  <g'' d'''>8 r8 <g'' ees'''>8-.[ <fis'' ees'''>-.] | % p18_s5_b8
  <g'' d'''>8-.[ <b' d''>-. <c'' ees''>-. <d'' f''>-.] | % p18_s5_b9
  <d'' f''>8->-.[ <c'' ees''>-. <bes' d''>-. <a' c''>-.] | % p18_s6_b1
  <b' d''>8-. <a c'>-.[ <bes d'>-. <c' ees'>-.] | % p18_s6_b2
  <d'' f''>8->-.[ <c'' ees''>-. <bes' d''>-. <a' c''>-.] | % p18_s6_b3
  <g' bes'>8-.[ <b' d''>-. <b' d''>-. <b' d''>-.] | % p18_s6_b4
  <b' d''>8-.[ <b' d''>-. <c'' ees''>-. <c'' ees''>-.] | % p18_s6_b5
  <f' d''>8-.\f^\markup { \italic ritard. }[ <f' b'!>-. <f' c''>-. <f' c''>-.] | % p18_s6_b6
  <e'! c''>8([ cis'' d'' bes']) | % p18_s6_b7
  bes'8([ g' e'! c']) | % p18_s6_b8
  << { \voiceOne bes'2->( } \new Voice { \voiceTwo \tuplet 3/2 { f'8[ c'-. a-.] } \tuplet 3/2 { s8 s8 s8 } } >> \oneVoice | % p18_s7_b1
  \omit Staff.TupletNumber \omit Staff.TupletBracket <g' ees''>4-. <a' f''>-. | % p18_s7_b2
  << { \voiceOne bes'2-> } \new Voice { \voiceTwo \omit TupletNumber \omit TupletBracket \tuplet 3/2 { f'8[ c'-. a-.] } \tuplet 3/2 { s8 s8 s8 } } >> \oneVoice | % p18_s7_b3
  <g' ees''>4 <a' f''>4) | % p18_s7_b4
  <f' bes'>4( bes'4 | % p18_s7_b5
  f''4 e''4 | % p18_s7_b6
  d''4 c''4 | % p18_s7_b7
  \acciaccatura { bes'16 c'' } bes'8[ a' <d' bes'> <e'! c''>]) | % p18_s7_b8

  % ===== Page 19 =====
  << { \voiceOne bes'2->( } \new Voice { \voiceTwo \omit TupletNumber \omit TupletBracket \tuplet 3/2 { f'8[ c'-. a-.] } \tuplet 3/2 { s8 s8 s8 } } >> \oneVoice | % p19_s1_b1
  <g' ees''>4-. <a' f''>-. | % p19_s1_b2
  << { \voiceOne bes'2-> } \new Voice { \voiceTwo \omit TupletNumber \omit TupletBracket \tuplet 3/2 { f'8[ c'-. a-.] } \tuplet 3/2 { s8 s8 s8 } } >> \oneVoice | % p19_s1_b3
  <g' ees''>4-. <a' f''>-.) | % p19_s1_b4
  <f' a'>4( bes'4 | % p19_s1_b5
  c'''4 a''4 | % p19_s1_b6
  g''4 e''4 | % p19_s1_b7
  \acciaccatura { c''16 d'' } c''8[ bes' c'' d'']) | % p19_s1_b8
  << { \voiceOne bes'2->( } \new Voice { \voiceTwo \omit TupletNumber \omit TupletBracket \tuplet 3/2 { f'8[ c'-. a-.] } \tuplet 3/2 { s8 s8 s8 } } >> \oneVoice | % p19_s2_b1
  <g' ees''>4-. <a' f''>-.) | % p19_s2_b2
  << { \voiceOne bes'2->( } \new Voice { \voiceTwo \omit TupletNumber \omit TupletBracket \tuplet 3/2 { f'8[ c'-. a-.] } \tuplet 3/2 { s8 s8 s8 } } >> \oneVoice | % p19_s2_b3
  <g' ees''>4-. <a' f''>-.) | % p19_s2_b4
  << { \voiceOne <f' d''>8 r8\p d''4~ } \new Voice { \voiceTwo s4 f'8 s8 } >> \oneVoice | % p19_s2_b5
  d''4 a'4 | % p19_s2_b6
  c''8([ bes' a' g']) | % p19_s2_b7
  g'4 e'!4 | % p19_s2_b8
  f'4 \clef bass d4~ | % p19_s2_b9
  d4. g,8 | % p19_s3_b1
  bes,8([ a, g, f,]) | % p19_s3_b2
  g,4 e,!4 | % p19_s3_b3
  \tuplet 3/2 { g,8[ fis, g,] } \tuplet 3/2 { gis,[ g, gis,] } | % p19_s3_b4
  \tuplet 3/2 { a,8[ gis, a,] } \tuplet 3/2 { ais,[ a, ais,] } | % p19_s3_b5
  \tuplet 3/2 { bes,8[\< cis e] } \tuplet 3/2 { g-. bes-. \clef treble e'-. }\! | % p19_s3_b6
  cis'8-.[ e'!-. bes'8( a8)] | % p19_s3_b7
  \tuplet 3/2 { a8[ gis a] } \tuplet 3/2 { ais[ a b] } | % p19_s3_b8
  \tuplet 3/2 { c'8[ b c'] } \tuplet 3/2 { cis'[ c' d'] } | % p19_s3_b9
  \tuplet 3/2 { d'8[\< fis' a'] } \tuplet 3/2 { c''-. ees''-. fis''-. }\! | % p19_s4_b1
  \tuplet 3/2 { gis''8[ fis'' g''] } \tuplet 3/2 { b''[ g'' f''] } \clef bass | % p19_s4_b2
  \tuplet 3/2 { r8 gis8[ a] } \tuplet 3/2 { ais[ b ais] } | % p19_s4_b3
  \tuplet 3/2 { b8[ ais b] } \tuplet 3/2 { c'[ b c'] } | % p19_s4_b4
  b,!8([\< dis8] fis8-. b!8-.) \clef treble | % p19_s4_b5
  dis'8-.[ fis'8-. b'!8(\! b!8~)] | % p19_s4_b6
  \tuplet 3/2 { b8[ ais b] } \tuplet 3/2 { cis'[ bis cis'] } | % p19_s4_b7
  \tuplet 3/2 { d'8[ cis' d'] } \tuplet 3/2 { dis'[ cisis' dis'] } | % p19_s4_b8
  \tuplet 3/2 { g'8[\< b' d''] } \tuplet 3/2 { f''-. a''-. b''-. }\! | % p19_s5_b1
  \tuplet 3/2 { cis''8[\f b' d''] } \tuplet 3/2 { f''[ d'' c''] } | % p19_s5_b2
  c'''8 r8\p c''4~ | % p19_s5_b3
  << { \voiceOne c''4 cis''4 } \new Voice { \voiceTwo ees'2-> } >> \oneVoice | % p19_s5_b4
  <d' d''>4 bes'4~ | % p19_s5_b5
  << { \voiceOne bes'4 b'!4 } \new Voice { \voiceTwo des'2-> } >> \oneVoice | % p19_s5_b6
  <c' c''>4 f'4 | % p19_s5_b7
  <e'! g'>4\< <ees' a'>4\! | % p19_s5_b8
  << { \voiceOne <f' a' c''>4\arpeggio s4 } \new Voice { \voiceTwo r4 c'4-> } >> \oneVoice | % p19_s5_b9
  << { \voiceOne g'4. gis'8 } \new Voice { \voiceTwo b!4\< bes4\! } >> \oneVoice | % p19_s6_b1
  <a ees' fis'>8 r8-> e'4~ | % p19_s6_b2
  << { \voiceOne e'4 d'4( } \new Voice { \voiceTwo fis4-> s4 } >> \oneVoice | % p19_s6_b3
  << { \voiceOne f'4) ees'4~ } \new Voice { \voiceTwo <g c'>4 s4 } >> \oneVoice | % p19_s6_b4
  << { \voiceOne ees'4 c'4 } \new Voice { \voiceTwo f4-> s4 } >> \oneVoice | % p19_s6_b5
  <f c' f'>4-.\< <fis ees' fis'>-. | % p19_s6_b6
  <g d' g'>4-. <gis f'! gis'>-.\! | % p19_s6_b7
  <a f' a'>4-.\f <b! f' b'!>-. | % p19_s6_b8
  <c' f' c''>4-.\f <bes c' e'!>-.\f | % p19_s6_b9
  << { \voiceOne bes'2-> } \new Voice { \voiceTwo \omit TupletNumber \omit TupletBracket \tuplet 3/2 { f'8[ c'-. a-.] } \tuplet 3/2 { s8 s8 s8 } } >> \oneVoice | % p19_s7_b1
  <g' ees''>4 <a' f''> | % p19_s7_b2
  << { \voiceOne bes'2-> } \new Voice { \voiceTwo \omit TupletNumber \omit TupletBracket \tuplet 3/2 { f'8[ c'-. a-.] } \tuplet 3/2 { s8 s8 s8 } } >> \oneVoice | % p19_s7_b3
  <g' ees''>4 <a' f''> | % p19_s7_b4
  } \alternative {
    \volta 1 {
  << { \voiceOne bes'2-> } \new Voice { \voiceTwo \omit TupletNumber \omit TupletBracket \tuplet 3/2 { f'8[ c'-. a-.] } \tuplet 3/2 { s8 s8 s8 } } >> \oneVoice | % p19_s7_b5
  << { \voiceOne d''2-> } \new Voice { \voiceTwo \omit TupletNumber \omit TupletBracket \tuplet 3/2 { bes'8[ f' c'] } \tuplet 3/2 { s8 s8 s8 } } >> \oneVoice | % p19_s7_b6
  << { \voiceOne f''2-> } \new Voice { \voiceTwo \omit TupletNumber \omit TupletBracket \tuplet 3/2 { c''8[ a' s8] } \tuplet 3/2 { s8 s8 s8 } } >> \oneVoice | % p19_s7_b7
  << { \voiceOne a''2-> } \new Voice { \voiceTwo \omit TupletNumber \omit TupletBracket \tuplet 3/2 { f''8[ c'' a'] } \tuplet 3/2 { s8 s8 s8 } } >> \oneVoice | % p19_s7_b8
    }

  % ===== Page 20 =====
    \volta 2 {
  << { \voiceOne bes'2 } \new Voice { \voiceTwo \omit TupletNumber \omit TupletBracket \tuplet 3/2 { f'8[ c'-. a-.] } \tuplet 3/2 { s8 s8 s8 } } >> \oneVoice | % p20_s1_b1
  << { \voiceOne bes'2\> } \new Voice { \voiceTwo \omit TupletNumber \omit TupletBracket \tuplet 3/2 { f'8[ c' a] } \tuplet 3/2 { s8 s8 s8 } } >> \oneVoice | % p20_s1_b2
  << { \voiceOne bes'2 } \new Voice { \voiceTwo \omit TupletNumber \omit TupletBracket \tuplet 3/2 { f'8[ c' a] } \tuplet 3/2 { s8 s8 s8 } } >> \oneVoice | % p20_s1_b3
  << { \voiceOne bes'2\! } \new Voice { \voiceTwo \omit TupletNumber \omit TupletBracket \tuplet 3/2 { f'8[ c' a] } \tuplet 3/2 { s8 s8 s8 } } >> \oneVoice | % p20_s1_b4
    }
  }
  \bar "||"
  << { \voiceOne <ees' ees''>8\sf s4. } \new Voice { \voiceTwo s8 <ges' ges''>16[ <bes' bes''>] <aes' aes''>[ <ces'' ces'''>] <ces' ces''>[ <ees' ees''>] } >> \oneVoice | % p20_s1_b5
  << { \voiceOne <des' des''>8\sf s4. } \new Voice { \voiceTwo s8 ges'16[ bes'] aes'[ ces''] ces'[ ees'] } >> \oneVoice | % p20_s1_b6
  <ees' ees''>8\sf r8 r4 | % p20_s1_b7
  s2 | % p20_s2_b1
  << { \voiceOne <aes' aes''>8\sf s4. } \new Voice { \voiceTwo s8 aes'16[ ces''] bes'[ des''] f'[ aes'] } >> \oneVoice | % p20_s2_b2
  <aes' aes''>8\sf r8 r4 | % p20_s2_b3
  s2 | % p20_s2_b4
  s2 | % p20_s2_b5
  r8\sf des''16[\< f'] des''[ ges'] des''[ aes']\! | % p20_s2_b6
  << { \voiceOne s4. ges''8 } \new Voice { \voiceTwo des''16[\> bes'] des''[ aes'] des''[ ges']\! des''[\f aes'] } >> \oneVoice | % p20_s3_b1
  << { \voiceOne f''8 s4. } \new Voice { \voiceTwo des''16[\f f'] des''[\< ges'] des''[ aes'] des''[ bes']\! } >> \oneVoice | % p20_s3_b2
  << { \voiceOne s4. ges''8 } \new Voice { \voiceTwo des''16[\> bes'] des''[ aes'] des''[ ges']\! des''[\f aes'] } >> \oneVoice | % p20_s3_b3
  << { \voiceOne ees''8 s4. } \new Voice { \voiceTwo des''16[\f ges'] bes''[\< bes'] bes''[ c''] bes''[ des'']\! } >> \oneVoice | % p20_s3_b4
  << { \voiceOne s4. f'''8 } \new Voice { \voiceTwo bes''16[\> ees''] bes''[ des''] bes''[ c'']\! a''[\f f''] } >> \oneVoice | % p20_s3_b5
  << { \voiceOne ees'''8 s4. } \new Voice { \voiceTwo bes''16[\f ees''] bes''[\< bes'] bes''[ c''] bes''[ des'']\! } >> \oneVoice | % p20_s3_b6
  << { \voiceOne s4. c'''8 } \new Voice { \voiceTwo bes''16[\> ees''] bes''[ des''] bes''[ c'']\! a''[\f f''] } >> \oneVoice | % p20_s4_b1
  <bes' des'' ges'' bes''>8\f r8 f''4->( | % p20_s4_b2
  bes'4) \clef bass d'4->( | % p20_s4_b3
  a4) \clef treble g'8-.[ r16 a'-.] | % p20_s4_b4
  d''4 \clef bass e!8-.[ r16 f-.] | % p20_s4_b5
  a4 \clef treble ges''4->( | % p20_s4_b6
  c''4) \clef bass des'4->( | % p20_s4_b7
  bes4) \clef treble d''8-.[ r16 d''-.] | % p20_s5_b1
  ees''4 \clef bass a8-.[ r16 a-.] | % p20_s5_b2
  des'4 \clef treble bes''4->( | % p20_s5_b3
  c''4) \clef bass f'4->( | % p20_s5_b4
  a4) \clef treble bes''4->( | % p20_s5_b5
  c''4) \clef bass b,8-.[ r16 c-.] | % p20_s5_b6
  \acciaccatura { des16 ees } d4\sf \clef treble c''8-.[ r16 d''-.] | % p20_s5_b7
  \acciaccatura { des''16 ees'' } d''4\sf \clef bass d8-.[ r16 d-.] | % p20_s6_b1
  \omit TupletNumber \omit TupletBracket \tuplet 3/2 { <a c'>8\p[ f <a c'>] } \tuplet 3/2 { f8[ <a c'> f] } | % p20_s6_b2
  \tuplet 3/2 { <a c'>8[ f <a c'>] } \tuplet 3/2 { f8[ <a c'> f] } | % p20_s6_b3
  \tuplet 3/2 { <a c'>8[ f <a c'>] } \tuplet 3/2 { e8[ <bes des'> e] } | % p20_s6_b4
  \tuplet 3/2 { <bes des'>8[ e <bes des'>] } \tuplet 3/2 { e8[ <bes des'> e] } | % p20_s6_b5
  \tuplet 3/2 { <bes des'>8[ e <bes des'>] } \tuplet 3/2 { e8[ <bes des'> e] } | % p20_s6_b6
  \tuplet 3/2 { <bes des'>8[ e <bes des'>] } \tuplet 3/2 { e8[ <bes des'> e] } | % p20_s6_b7
  \tuplet 3/2 { <bes des'>8[ e <bes des'>] } \tuplet 3/2 { f8[ <bes des'> f] } | % p20_s7_b1
  \tuplet 3/2 { <c' ees'>8[ f <c' ees'>] } \tuplet 3/2 { f8[ <c' ees'> f] } | % p20_s7_b2
  \tuplet 3/2 { <c' ees'>8[ f <c' ees'>] } \tuplet 3/2 { f8[ <c' ees'> f] } | % p20_s7_b3
  \tuplet 3/2 { <c' ees'>8[ f <c' ees'>] } \tuplet 3/2 { f8[ <c' ees'> f] } | % p20_s7_b4
  \tuplet 3/2 { <bes e'>8[ f <bes e'>] } \tuplet 3/2 { f8[ <bes e'> f] } | % p20_s7_b5
  \tuplet 3/2 { <bes ees'>8[ f <bes ees'>] } \tuplet 3/2 { f8[ <bes ees'> f] } | % p20_s7_b6
  \tuplet 3/2 { <gis ees'>8[ f <gis ees'>] } \tuplet 3/2 { f8[ <gis ees'> f] } | % p20_s7_b7

  % ===== Page 21 =====
  \omit Staff.TupletNumber \omit Staff.TupletBracket \tuplet 3/2 { <gis ees'>8(\> f <gis ees'> } \tuplet 3/2 { f <gis ees'> f) } | % p21_s1_b1
  \tuplet 3/2 { <a ees'>8( f <a ees'> } \tuplet 3/2 { f <a ees'> f } | % p21_s1_b2
  \tuplet 3/2 { <a ees'>8 f <a ees'>) } \clef treble <bes' bes''>4-.\sf\! | % p21_s1_b3
  << { \voiceOne <bes bes'>8\sf r8 r4 } \new Voice { \voiceTwo s8 d'16[ f'] ees'[ ges'] bes[ c'] } >> \oneVoice | % p21_s1_b4
  <bes bes'>2\sf | % p21_s1_b5
  r2 | % p21_s1_b6
  r2 | % p21_s1_b7
  << { \voiceOne <f'' f'''>2\sf } \new Voice { \voiceTwo s8 a'16[ c''] bes'[ des''] e'![ g'] } >> \oneVoice | % p21_s2_b1
  <f' f''>2\sf | % p21_s2_b2
  <f f'>2~\sf | % p21_s2_b3
  <f f'>4 r4 | % p21_s2_b4
  r8\f bes'16[\< d'] bes'[ ees'] bes'[ f']\! | % p21_s2_b5
  << { \voiceOne s4. f''8\f } \new Voice { \voiceTwo bes'16[ g']-> bes'[ f'] bes'[ ees'] bes'[ f'] } >> \oneVoice | % p21_s2_b6
  << { \voiceOne d''8\f s4. } \new Voice { \voiceTwo bes'16[ d'] bes'[\< ees'] bes'[ f'] bes'[ g']\! } >> \oneVoice | % p21_s3_b1
  << { \voiceOne s4. f''8\f } \new Voice { \voiceTwo bes'16[ g']-> bes'[ f'] bes'[ ees'] bes'[ f'] } >> \oneVoice | % p21_s3_b2
  << { \voiceOne d''8\f s4. } \new Voice { \voiceTwo bes'16[ ees'] g''[\< g'] g''[ a'] g''[ bes']\! } >> \oneVoice | % p21_s3_b3
  << { \voiceOne s4. d'''8\f } \new Voice { \voiceTwo g''16[ c'']-> g''[ bes'] g''[ a'] fis''[ c''] } >> \oneVoice | % p21_s3_b4
  << { \voiceOne c'''8\f s4. } \new Voice { \voiceTwo g''16[ c''] g''[\< g'] g''[ a'] g''[ bes']\! } >> \oneVoice | % p21_s3_b5
  << { \voiceOne s4. d'''8\f } \new Voice { \voiceTwo g''16[ c'']-> g''[ bes'] g''[ a'] fis''[ c''] } >> \oneVoice | % p21_s3_b6
  << { \voiceOne bes''8\f s4. } \new Voice { \voiceTwo g''16[ bes'] bes''[ bes']-> bes''[ e''!] bes''[ bes'] } >> \oneVoice | % p21_s4_b1
  << { \voiceOne s4. <c'' g'' c'''>8\f } \new Voice { \voiceTwo bes''16[ e''!] bes''[ bes'] bes''[ e''] s8 } >> \oneVoice | % p21_s4_b2
  << { \voiceOne a''8\f s4. } \new Voice { \voiceTwo <c'' f''>16[ a'] a''[ d''] a''->[ a'] a''[ d''] } >> \oneVoice | % p21_s4_b3
  << { \voiceOne s4. <bes' bes''>8-.\f } \new Voice { \voiceTwo a''16[ d''] a''[ a'] a''[ d''] s8 } >> \oneVoice | % p21_s4_b4
  <g' g''>8-.\f g''16[ bes'] g''->[ d''] <a' a''>8-.\f | % p21_s4_b5
  <f' f''>8-.\f f''16[ a'] f''->[ c''] <g' g''>8-.\f | % p21_s4_b6
  <ees' ees''>8-.\f ees''16[ g'] ees''->[ bes'] <f' f''>8-. | % p21_s4_b7
  <bes' d'' f''>8-.[ <g' bes' ees''>-. <a' c'' f''>-. <g' bes' c'' e''!>-.] | % p21_s5_b1
  << { \voiceOne s8 fis''8( g''4)~ } \new Voice { \voiceTwo <g' bes' d'' f''>8 fis'8( g'4)~ } >> \oneVoice | % p21_s5_b2
  << { \voiceOne g''8[\> d''( ees'' b'!] } \new Voice { \voiceTwo g'8[ d' ees' b!] } >> \oneVoice | % p21_s5_b3
  c''8[\! gis'\< a' e'!] | % p21_s5_b4
  f'8[ g' gis' a'])\! | % p21_s5_b5
  << { \voiceOne ees''2( } \new Voice { \voiceTwo \omit Staff.TupletNumber \omit Staff.TupletBracket \tuplet 3/2 { bes'8->[ g'-. ees'-.] } \tuplet 3/2 { s8 s8 s8 } } >> \oneVoice | % p21_s5_b6
  <bes' ees''>4-. <c'' f''>4-.) | % p21_s5_b7
  << { \voiceOne ees''2( } \new Voice { \voiceTwo \tuplet 3/2 { bes'8->[ g'-. ees'-.] } \tuplet 3/2 { s8 s8 s8 } } >> \oneVoice | % p21_s5_b8
  <bes' ees''>4 <c'' f''>4) | % p21_s6_b1
  <bes' d''>4 ees''4( | % p21_s6_b2
  a''4 g''4 | % p21_s6_b3
  f''4 ees''4 | % p21_s6_b4
  \grace { ees''16[ f''] } ees''8[ d'' <g' ees''> f'']) | % p21_s6_b5
  << { \voiceOne ees''2( } \new Voice { \voiceTwo \tuplet 3/2 { bes'8->[ g'-. ees'-.] } \tuplet 3/2 { s8 s8 s8 } } >> \oneVoice | % p21_s6_b6
  <bes' ees''>4-. <c'' f''>4-.) | % p21_s6_b7
  << { \voiceOne ees''2( } \new Voice { \voiceTwo \tuplet 3/2 { bes'8->[ g'-. ees'-.] } \tuplet 3/2 { s8 s8 s8 } } >> \oneVoice | % p21_s6_b8
  <bes' ees''>4 <c'' f''>4) | % p21_s7_b1
  <bes' d''>4 d''4( | % p21_s7_b2
  d'''4 c'''4 | % p21_s7_b3
  bes''4 a''4 | % p21_s7_b4
  \grace { g''16[ a''] } << { \voiceOne g''8[ f'' g'' a'']) } \new Voice { \voiceTwo \tuplet 3/2 { g'8[ a' d''] } \tuplet 3/2 { e'!8[ bes' c''] } } >> \oneVoice | % p21_s7_b5
  << { \voiceOne f''2( } \new Voice { \voiceTwo \tuplet 3/2 { c''8->[ a'-. f'-.] } \tuplet 3/2 { s8 s8 s8 } } >> \oneVoice | % p21_s7_b6
  <d'' g''>4 <e''! a''>4) | % p21_s7_b7

  % ===== Page 22 =====
  \omit Staff.TupletNumber \omit Staff.TupletBracket << { \voiceOne f''2( } \new Voice { \voiceTwo \tuplet 3/2 { c''8[ a'-. f'-.] } s4 } >> \oneVoice | % p22_s1_b1
  <d'' g''>4 <e'' a''>4) | % p22_s1_b2
  <c'' f''>8 r8 g''4~( | % p22_s1_b3
  g''4 d''4 | % p22_s1_b4
  f''8[ ees'' d'' c''] | % p22_s1_b5
  c''4 bes'4 | % p22_s1_b6
  bes'4) \clef bass g4~\p( | % p22_s1_b7
  g4 d4 | % p22_s1_b8
  f8[ ees d c] | % p22_s2_b1
  bes,4 a,4) | % p22_s2_b2
  \tuplet 3/2 { bes,8[ a, bes,] } \tuplet 3/2 { b,[ bes, b,] } | % p22_s2_b3
  \tuplet 3/2 { c8[ b, c] } \tuplet 3/2 { cis[ c cis] } | % p22_s2_b4
  d8(\> fis) a-. d'-. \clef treble | % p22_s2_b5
  fis'8-. a'-. d''8( d'~)\! | % p22_s2_b6
  \tuplet 3/2 { d'8[ cis' d'] } \tuplet 3/2 { e'[ dis' e'] } | % p22_s2_b7
  \tuplet 3/2 { f'8[ e' f'] } \tuplet 3/2 { fis'[ eis' fis'] } | % p22_s2_b8
  g'8(\> b') d''-. g''-. | % p22_s3_b1
  b''8-. d'''-. g'''8( g'')\! \clef bass | % p22_s3_b2
  \tuplet 3/2 { r8 b,[ c] } \tuplet 3/2 { cis[ c cis] } | % p22_s3_b3
  \tuplet 3/2 { d8[ cis d] } \tuplet 3/2 { dis[ d dis] } | % p22_s3_b4
  e8(\< gis) b-. e'-. \clef treble | % p22_s3_b5
  gis'8-. b'-. e''8( e'~)\! | % p22_s3_b6
  \tuplet 3/2 { e'8[ dis' e'] } \tuplet 3/2 { fis'[ eis' fis'] } | % p22_s3_b7
  \tuplet 3/2 { g'8[ fis' g'] } \tuplet 3/2 { gis'[ fisis' gis'] } | % p22_s3_b8
  a'8( cis'') e''-. a''-. | % p22_s4_b1
  cis'''8-. e'''-. a'''8( a'' | % p22_s4_b2
  f'''8) r8 f''4~( | % p22_s4_b3
  << { \voiceOne f''4 fis''4 } \context Voice = "rh_alt" { \voiceTwo aes'2->( } >> \oneVoice | % p22_s4_b4
  << { \voiceOne g''4) } \context Voice = "rh_alt" { \voiceTwo g'4) } >> \oneVoice ees''4~( | % p22_s4_b5
  << { \voiceOne ees''4 e''4 } \context Voice = "rh_alt2" { \voiceTwo aes'2->( } >> \oneVoice | % p22_s4_b6
  << { \voiceOne f''4) } \context Voice = "rh_alt2" { \voiceTwo f'4) } >> \oneVoice bes'4~( | % p22_s4_b7
  << { \voiceOne bes'4 c''4) } \new Voice { \voiceTwo g'4 ges'4 } >> \oneVoice | % p22_s4_b8
  << { \voiceOne <a' c'' ees''>2( } \new Voice { \voiceTwo r4 f'4-> } >> \oneVoice | % p22_s5_b1
  << { \voiceOne c''4. b'8) } \new Voice { \voiceTwo e'4 ees'4 } >> \oneVoice | % p22_s5_b2
  <c' aes' b'>8 r8 aes'4->~( | % p22_s5_b3
  << { \voiceOne aes'4 g'4~ } \new Voice { \voiceTwo b4-> s4 } >> \oneVoice | % p22_s5_b4
  <c' g' c''>4) aes'4~( | % p22_s5_b5
  << { \voiceOne aes'4 f'4~ } \new Voice { \voiceTwo b4-> s4 } >> \oneVoice | % p22_s5_b6
  <bes f' bes'>4) <b aes' b'>4-.( | % p22_s5_b7
  <c' g' c''>4-.\< <cis' bes' cis''>4-. | % p22_s5_b8
  <d' bes' d''>4-.) <e' bes' e''>4-.\f | % p22_s6_b1
  <f' bes' f''>8\f r8 <ees' f' a'>8\f r8 | % p22_s6_b2
  \bar "||"
  <d' f' bes'>8\f r8 r4 | % p22_s6_b3
  r2 | % p22_s6_b4
  r2 | % p22_s6_b5
  \tuplet 3/2 { <a ees'>8[( f' g')] } r4 | % p22_s6_b6
  r2 | % p22_s6_b7
  \tuplet 3/2 { des'8[\< ees' e'] } \tuplet 3/2 { fis'[ g' bes'] }\! | % p22_s6_b8
  <g' b'>8-> r8 \tuplet 3/2 { <ees' bes'>8[( c'' d'')] } | % p22_s7_b1
  \tuplet 3/2 { <g' ees''>8[( f'' g'')] } \tuplet 3/2 { <ees' bes'>8[( c'' d'')] } | % p22_s7_b2
  <d' bes' d''>8-> r8 r4 | % p22_s7_b3
  \tuplet 3/2 { d'8[( g d'] } \tuplet 3/2 { g'[ g g'] } | % p22_s7_b4
  \tuplet 3/2 { f'8[ g f'] } \tuplet 3/2 { e'[ g e'] } | % p22_s7_b5
  \tuplet 3/2 { d'8[ g d'] } \tuplet 3/2 { e'[ g e')] } | % p22_s7_b6
  <f c' f'>8-> r8 r4 | % p22_s7_b7
  \tuplet 3/2 { c'8[( f c'] } \tuplet 3/2 { f'[ f f')] } | % p22_s7_b8

  % ===== Page 23 =====
  \omit Staff.TupletNumber \omit Staff.TupletBracket \tuplet 3/2 { ees'8( f ees' } \tuplet 3/2 { d' f d' } | % p23_s1_b1
  \tuplet 3/2 { c'8 f c' } \tuplet 3/2 { d' f d' } | % p23_s1_b2
  <f ees'>8->) r8 \tuplet 3/2 { bes'8 bes f' } | % p23_s1_b3
  \tuplet 3/2 { bes'8 bes f' } \tuplet 3/2 { ces'' ces' f' } | % p23_s1_b4
  \tuplet 3/2 { bes'8 bes f' } \tuplet 3/2 { b' b f' } | % p23_s1_b5
  \tuplet 3/2 { c''8 c' ees' } \tuplet 3/2 { d'' d' f' } | % p23_s1_b6
  <ees' ees''>8 r8 \tuplet 3/2 { ees''8 ees' g' } | % p23_s1_b7
  \tuplet 3/2 { ees''8 ees' g' } \tuplet 3/2 { e'' e' g' } | % p23_s1_b8
  \tuplet 3/2 { ees''8 f' a' } \tuplet 3/2 { g'' g' bes' } | % p23_s2_b1
  \tuplet 3/2 { a''8 a' c'' } \tuplet 3/2 { c''' c'' ees'' } | % p23_s2_b2
  <b' b''>8-> r8 \tuplet 3/2 { b'8\f g'' aes'' } | % p23_s2_b3
  \tuplet 3/2 { bes'8 fis'' g'' } \tuplet 3/2 { a' f'' ges'' } | % p23_s2_b4
  \tuplet 3/2 { aes'8 e'' f'' } \tuplet 3/2 { g' d'' ees'' } | % p23_s2_b5
  \tuplet 3/2 { f'8 cis'' d'' } \tuplet 3/2 { ees' c'' d'' } | % p23_s2_b6
  <d' b'>8-> r8 \tuplet 3/2 { b8 g' aes' } | % p23_s2_b7
  \tuplet 3/2 { bes8 fis' g' } \tuplet 3/2 { a f' ges' } | % p23_s2_b8
  \tuplet 3/2 { aes8 e' f' } \tuplet 3/2 { g d' ees' } | % p23_s3_b1
  r2 | % p23_s3_b2
  \bar "||"
  \tempo "Presto."
  r4 \undo \omit Staff.TupletNumber \tuplet 3/2 { r8\p bes'8( f' } \omit Staff.TupletNumber | % p23_s3_b3
  \tuplet 3/2 { r8 a'8 f' } \tuplet 3/2 { r8 g' cis' } | % p23_s3_b4
  \tuplet 3/2 { r8 f'8 d' } \tuplet 3/2 { r8 g' d' } | % p23_s3_b5
  \tuplet 3/2 { r8 ees'8 c' } \tuplet 3/2 { r8 f' c' } | % p23_s3_b6
  \tuplet 3/2 { r8 d'8 bes } \tuplet 3/2 { r8 d' bes } | % p23_s3_b7
  \tuplet 3/2 { r8 d'8 a } \tuplet 3/2 { r8 ees' g } | % p23_s3_b8
  \tuplet 3/2 { r8 f'8 a } \tuplet 3/2 { r8 <bes c'>8 g) } | % p23_s4_b1
  r2 | % p23_s4_b2
  r4 \tuplet 3/2 { r8 bes'8( f' } | % p23_s4_b3
  \tuplet 3/2 { r8 a'8 f' } \tuplet 3/2 { r8 g' cis' } | % p23_s4_b4
  \tuplet 3/2 { r8 f'8 d' } \tuplet 3/2 { r8 g' d' } | % p23_s4_b5
  \tuplet 3/2 { r8 ees'8 c' } \tuplet 3/2 { r8 f' c' } | % p23_s4_b6
  \tuplet 3/2 { r8 d'8 bes } \tuplet 3/2 { r8 d' bes } | % p23_s4_b7
  \tuplet 3/2 { r8 d'8 a } \tuplet 3/2 { r8 ees' g } | % p23_s4_b8
  \tuplet 3/2 { r8 f'8 a } \tuplet 3/2 { r8 <bes c'>8 g) } | % p23_s5_b1
  r2 | % p23_s5_b2
  r2 | % p23_s5_b3
  r2 | % p23_s5_b4
  r2 | % p23_s5_b5
  r2 | % p23_s5_b6
  r2 | % p23_s6_b1
  \tuplet 3/2 { r8 ees'8( bes) } \tuplet 3/2 { r8 fis'8( c') } | % p23_s6_b2
  \tuplet 3/2 { r8 bes'8( fis') } \tuplet 3/2 { r8 c''8( a') } | % p23_s6_b3
  \tuplet 3/2 { r8 fis''8( c'') } \voiceOne \tuplet 3/2 { r8 bes''8( fis'') } \oneVoice | % p23_s6_b4
  <bes' g'' bes''>2\f | % p23_s6_b5
  <ees'' c''' ees'''>2\f | % p23_s6_b6
  <d'' bes'' c'''>2\f | % p23_s6_b7
  <f'' a'' c''' f'''>2\f | % p23_s6_b8
  <bes' d'' f'' bes''>8\f r8 r4 | % p23_s7_b1
  <d' f'>4.\f <d' f'>8 | % p23_s7_b2
  \undo \omit Staff.TupletNumber \tuplet 3/2 { <d' f'>4-. <bes d' f' bes'>-. <d' f' bes' d''>-.\< } \omit Staff.TupletNumber | % p23_s7_b3
  \tuplet 3/2 { <f' bes' d'' f''>4-.( <bes' d'' f'' bes''>-. <d'' f'' bes'' d'''>-.) } | % p23_s7_b4
  <bes' d'' f'' bes''>4-.\! r4 | % p23_s7_b5
  <bes bes'>2-> | % p23_s7_b6
  <bes' d'' f'' bes'' d'''>4\f r4 | % p23_s7_b7
  <bes bes'>2-> | % p23_s7_b8
  <bes' d'' f'' bes''>2\f\fermata | % p23_s7_b9
  \bar "|."
}

lh = {
  \clef bass
  \key bes \major
  \time 2/4
  \repeat volta 2 {

  % ===== Page 18 =====
  <bes,, bes,>8^\marcato\sustainOn~ <bes,, bes,>4. | % p18_s1_b1
  r8 d16[ f] ees[ ges] bes,[ c] | % p18_s1_b2
  << { \voiceOne <bes, bes>2^\marcato~ } \new Voice { \voiceTwo r8 d,16[ f,] ees,[ ges,] bes,,[ c,] } >> \oneVoice | % p18_s1_b3
  << { \voiceOne <bes, bes>4 r4 } \new Voice { \voiceTwo bes,,16[ c,] a,,[ c,] bes,,[ c,] c,[ e,] } >> \oneVoice | % p18_s1_b4
  <f,, f,>8^\marcato~ <f,, f,>4. | % p18_s1_b5
  r8 a16[ c'] bes[ des'] e[ g] | % p18_s1_b6
  r8 a,16[ c] bes,[ des] e,[ g,] | % p18_s2_b1
  f,16[ a,] g,[ bes,] gis,[ b,] a,[ c] | % p18_s2_b2
  <bes,, bes,>8[ bes c' c'] | % p18_s2_b3
  d'8[ c' bes <f c'>] | % p18_s2_b4
  <bes, bes>8[ bes c' c'] | % p18_s2_b5
  d'8[ c' bes <f c'>] | % p18_s2_b6
  <bes, bes>8 \clef treble <a c'>[ <c' ees'> <d' f'>] | % p18_s2_b7
  <ees' g'>8[ <d' f'> <c' ees'>] \clef bass <d d'> | % p18_s3_b1
  <ees ees'>8 \clef treble <ees' g'>[ <d' f'> <c' ees'>] | % p18_s3_b2
  <ees' g'>8[ <d' f'> <c' ees'>] \clef bass <d d'> | % p18_s3_b3
  <c c'>8[ <g g'> <c' g'> <g g'>] | % p18_s3_b4
  <c' g'>8[ <g g'> <c' g'> <c c'>] | % p18_s3_b5
  <f c'>8[ <a f'> <bes f'> <a f'>] | % p18_s3_b6
  <a f'>8[ <bes f'> <a f'> <bes, bes>] | % p18_s3_b7
  <bes, bes>8[ <f d'> <bes f'> <bes, bes>] | % p18_s4_b1
  <a, a>8[ <d f> <f bes> <bes, bes>] | % p18_s4_b2
  <a, a>8[ <d f> <f bes> <bes, bes>-.] | % p18_s4_b3
  <bes, bes>8-.[ <f, f>-. <bes, bes>-. <c, c>-.] | % p18_s4_b4
  <f, f>8-. r8 <a c'>4->~ | % p18_s4_b5
  <a c'>8( <d a> <a c'> <d a>) | % p18_s4_b6
  <a c'>8( <d a> <a c'> <d a>) | % p18_s4_b7
  <a c'>8 r8 <c' ees'>4->~ | % p18_s4_b8
  <c' ees'>8( <c' ees'> <b d'> <c' ees'>) | % p18_s4_b9
  <b d'>8( <c' ees'> <d' f'> <b d'>) | % p18_s5_b1
  <b d'>8 \clef treble r8 <c' ees'>4->~ | % p18_s5_b2
  <c' ees'>8( <f' bes'> <g' c''> <f' bes'>) | % p18_s5_b3
  <c' ees'>8( <f' bes'> <g' c''> <f' bes'>) | % p18_s5_b4
  <d' f'>8 r8 <c'' ees''>4->~ | % p18_s5_b5
  <c'' ees''>8( <g' c''> <bes' d''> <c'' ees''>) | % p18_s5_b6
  <c'' ees''>8( <bes' d''> <bes' d''> <c'' ees''>) | % p18_s5_b7
  <bes' d''>8 r8 <bes' d''>8-.[ <aes' c''>-.] | % p18_s5_b8
  <g' b'>8-.[ <f' g'>-. <e' g'>-. <d' g'>-.] | % p18_s5_b9
  <c' bes'>8->-.[ <d' f'>-. <ees' fis'>-. <e' g'>-.] | % p18_s6_b1
  <e' g'>8-. \clef bass <ees a>8-.[ <f a>-. <f a>-.] | % p18_s6_b2
  <g' bes'>8->-.[ <f' a'>-. <e' g'>-. <fis' a'>-.] | % p18_s6_b3
  <e' g'>8-.[ <d' g'>-. <d' g'>-. <d' g'>-.] | % p18_s6_b4
  <d' g'>8-.[ <d' f'>-. <e' g'>-. <f' a'>-.] | % p18_s6_b5
  << { \voiceOne b!8-.[ f-. g-. a-.] } \new Voice { \voiceTwo r8 g,8 r8 g,8 } >> \oneVoice | % p18_s6_b6
  <c c'>8([ cis' d' bes]) | % p18_s6_b7
  bes8([ g e! c]) | % p18_s6_b8
  \tuplet 3/2 { f,8\p s8 s8 } \tuplet 3/2 { f8-. c-. f,-. } | % p18_s7_b1
  \omit Staff.TupletNumber \omit Staff.TupletBracket \tuplet 3/2 { <f, c>8[ ees ees'] } \tuplet 3/2 { <f, d>[ f e'] } | % p18_s7_b2
  \tuplet 3/2 { f,8 s8 s8 } \tuplet 3/2 { f8-. c-. f,-. } | % p18_s7_b3
  \tuplet 3/2 { <f, c>8[ ees ees'] } \tuplet 3/2 { <f, d>[ f e'] } | % p18_s7_b4
  \tuplet 3/2 { <f, d>8[ g c'] } \tuplet 3/2 { <f, d>[ a e'] } | % p18_s7_b5
  \tuplet 3/2 { <f, c>8[ g f'] } \tuplet 3/2 { <f, b,>[ g f'] } | % p18_s7_b6
  \tuplet 3/2 { bes,8[ f f'] } \tuplet 3/2 { a,[ f f'] } | % p18_s7_b7
  \tuplet 3/2 { g,8[ f f'] } \tuplet 3/2 { c[ g c'] } | % p18_s7_b8

  % ===== Page 19 =====
  \tuplet 3/2 { f,8 s8 s8 } \tuplet 3/2 { f8-. c-. f,-. } | % p19_s1_b1
  \tuplet 3/2 { <f, c>8[ ees ees'] } \tuplet 3/2 { <f, d>[ f e'] } | % p19_s1_b2
  \tuplet 3/2 { f,8 s8 s8 } \tuplet 3/2 { f8-. c-. f,-. } | % p19_s1_b3
  \tuplet 3/2 { <f, c>8[ ees ees'] } \tuplet 3/2 { <f, d>[ f e'] } | % p19_s1_b4
  \tuplet 3/2 { <f, c>8[ f c'] } \tuplet 3/2 { f[ c' f'] } | % p19_s1_b5
  \tuplet 3/2 { f8[ c' g'] } \tuplet 3/2 { e[ c' f'] } | % p19_s1_b6
  \tuplet 3/2 { d8[ c' g'] } \tuplet 3/2 { e[ c' f'] } | % p19_s1_b7
  \tuplet 3/2 { <f c'>8[ d' f'] } \tuplet 3/2 { <a b>[ e' g'] } | % p19_s1_b8
  \tuplet 3/2 { f,8 s8 s8 } \tuplet 3/2 { f8-. c-. f,-. } | % p19_s2_b1
  \tuplet 3/2 { <f, c>8[ ees ees'] } \tuplet 3/2 { <f, d>[ f e'] } | % p19_s2_b2
  \tuplet 3/2 { f,8 s8 s8 } \tuplet 3/2 { f8-. c-. f,-. } | % p19_s2_b3
  \tuplet 3/2 { <f, c>8[ ees ees'] } \tuplet 3/2 { <f, d>[ f e'] } | % p19_s2_b4
  << { \voiceOne \tuplet 3/2 { f,8\sustainOn[ c' s8] } \tuplet 3/2 { c'8[ d' c'] } } \new Voice { \voiceTwo s4 bes,4~ } >> \oneVoice | % p19_s2_b5
  << { \voiceOne \tuplet 3/2 { d'8[ c' d'] } \tuplet 3/2 { c'8[ d' c'] } } \new Voice { \voiceTwo bes,2~ } >> \oneVoice | % p19_s2_b6
  << { \voiceOne \tuplet 3/2 { d'8[ c' d'] } \tuplet 3/2 { c'8[ d' c'\sustainOff] } } \new Voice { \voiceTwo bes,4 r4 } >> \oneVoice | % p19_s2_b7
  \tuplet 3/2 { des'8[ bes des'] } \tuplet 3/2 { bes8[ c' bes] } | % p19_s2_b8
  \tuplet 3/2 { c'8[ b c'] } \tuplet 3/2 { d'8[ c' d'] } | % p19_s2_b9
  \tuplet 3/2 { d'8[ c' d'] } \tuplet 3/2 { c'8[ d' c'] } | % p19_s3_b1
  \tuplet 3/2 { d'8[ c' d'] } \tuplet 3/2 { c'8[ d' c'] } | % p19_s3_b2
  \tuplet 3/2 { des'8[ bes des'] } \tuplet 3/2 { bes8[ c' bes] } | % p19_s3_b3
  \tuplet 3/2 { d'8[ g c'] } \tuplet 3/2 { ees'8[ c' ees'] } | % p19_s3_b4
  \tuplet 3/2 { d'8[ g c'] } \tuplet 3/2 { f'8[ d' f'] } | % p19_s3_b5
  \tuplet 3/2 { cis'8[ d' c'] } \tuplet 3/2 { d'8[ c' r8] } | % p19_s3_b6
  \tuplet 3/2 { fis8[ a fis] } \tuplet 3/2 { g8[ b g] } | % p19_s3_b7
  \tuplet 3/2 { g8[ b g] } \tuplet 3/2 { a8[ ees' a] } | % p19_s3_b8
  \tuplet 3/2 { a8[ b g] } \tuplet 3/2 { a8[ ees' a] } | % p19_s3_b9
  \tuplet 3/2 { d8[ f d] } \tuplet 3/2 { e[ f e] } | % p19_s4_b1
  \tuplet 3/2 { dis8[ fis dis] } \tuplet 3/2 { e[ fis e] } | % p19_s4_b2
  \tuplet 3/2 { fis8[ a c'] } \tuplet 3/2 { d'[ c' d'] } | % p19_s4_b3
  \tuplet 3/2 { gis8[ b d'] } \tuplet 3/2 { e'[ d' e'] } | % p19_s4_b4
  \tuplet 3/2 { dis'8[ fis' dis'] } \tuplet 3/2 { fis'[ dis' r8] } \clef bass | % p19_s4_b5
  \tuplet 3/2 { dis8[ fis dis] } \tuplet 3/2 { fis[ dis fis] } | % p19_s4_b6
  \tuplet 3/2 { e!8[ g e] } \tuplet 3/2 { g[ bes g] } | % p19_s4_b7
  \tuplet 3/2 { fis8[ a fis] } \tuplet 3/2 { a[ c'! a] } | % p19_s4_b8
  \tuplet 3/2 { f8[ a f] } \tuplet 3/2 { g[ a g] } | % p19_s5_b1
  \tuplet 3/2 { fis8[ a fis] } \tuplet 3/2 { g[ a g] } | % p19_s5_b2
  \tuplet 3/2 { a8[ c' a] } \tuplet 3/2 { c'[ a c'] } | % p19_s5_b3
  \tuplet 3/2 { a8[ f' a] } \tuplet 3/2 { f'[ a f'] } | % p19_s5_b4
  \tuplet 3/2 { bes8[ f' bes] } \tuplet 3/2 { f'[ bes f'] } | % p19_s5_b5
  \tuplet 3/2 { g8[ e' g] } \tuplet 3/2 { e'[ g e'] } | % p19_s5_b6
  \tuplet 3/2 { a8[ ees' a] } \tuplet 3/2 { ees'[ a ees'] } | % p19_s5_b7
  \tuplet 3/2 { bes,8[ bes bes,] } \tuplet 3/2 { bes[ bes, bes] } | % p19_s5_b8
  \tuplet 3/2 { c8[ c' c] } \tuplet 3/2 { c'[ c c'] } | % p19_s5_b9
  \tuplet 3/2 { c8[ c' c] } \tuplet 3/2 { c'[ c c'] } | % p19_s6_b1
  \tuplet 3/2 { c8[ c' c] } \tuplet 3/2 { ees[ c ees] } | % p19_s6_b2
  \tuplet 3/2 { c8[ d c] } \tuplet 3/2 { d[ c d] } | % p19_s6_b3
  \tuplet 3/2 { b,8[ d b,] } \tuplet 3/2 { des[ bes, des] } | % p19_s6_b4
  \tuplet 3/2 { c8[ d c] } \tuplet 3/2 { d[ c d] } | % p19_s6_b5
  \tuplet 3/2 { a,8[ c a,] } \tuplet 3/2 { c[ ees c] } | % p19_s6_b6
  \tuplet 3/2 { b,8[ d b,] } \tuplet 3/2 { d[ f d] } | % p19_s6_b7
  \tuplet 3/2 { c8[ f c] } \tuplet 3/2 { gis[ c gis] } | % p19_s6_b8
  \tuplet 3/2 { c8[ a c] } \tuplet 3/2 { g![ c g] } | % p19_s6_b9
  \tuplet 3/2 { f,8\f s8 s8 } \tuplet 3/2 { f8-. c-. f,-. } | % p19_s7_b1
  \tuplet 3/2 { <f, c>8[ ees ees'] } \tuplet 3/2 { <f, d>[ f e'] } | % p19_s7_b2
  \tuplet 3/2 { f,8\f s8 s8 } \tuplet 3/2 { f8-. c-. f,-. } | % p19_s7_b3
  \tuplet 3/2 { <f, c>8[ ees ees'] } \tuplet 3/2 { <f, d>[ f e'] } | % p19_s7_b4
  } \alternative {
    \volta 1 {
  << { \voiceOne f,2~ } \new Voice { \voiceTwo \omit TupletNumber \omit TupletBracket \tuplet 3/2 { s8 s8 s8 } \tuplet 3/2 { f8[ c-. f,-.] } } >> \oneVoice | % p19_s7_b5
  << { \voiceOne f,2~ } \new Voice { \voiceTwo \omit TupletNumber \omit TupletBracket \tuplet 3/2 { s8 s8 s8 } \tuplet 3/2 { a8[ f c] } } >> \oneVoice | % p19_s7_b6
  << { \voiceOne f,2~ } \new Voice { \voiceTwo \omit TupletNumber \omit TupletBracket \tuplet 3/2 { s8 s8 f'8 } \tuplet 3/2 { c'8[ a f] } } >> \oneVoice | % p19_s7_b7
  << { \voiceOne f,2 } \new Voice { \voiceTwo \omit TupletNumber \omit TupletBracket \tuplet 3/2 { s8 s8 s8 } \tuplet 3/2 { f'8[ c' a] } } >> \oneVoice | % p19_s7_b8
    }

  % ===== Page 20 =====
    \volta 2 {
  \tuplet 3/2 { f,8 s8 s8 } \tuplet 3/2 { f8-. c-. f,-. } | % p20_s1_b1
  \tuplet 3/2 { s8 s8 s8 } \tuplet 3/2 { f8[ c f,] } | % p20_s1_b2
  \tuplet 3/2 { s8 s8 s8 } \tuplet 3/2 { f8[ c f,] } | % p20_s1_b3
  \tuplet 3/2 { s8 s8 s8 } \tuplet 3/2 { f8[ c f,] } | % p20_s1_b4
    }
  }
  \bar "||"
  <ees, ees>8 r8 r4 | % p20_s1_b5
  r8 ees16[ ges] f[ aes] bes,[ des] | % p20_s1_b6
  << { \voiceOne <ees, ees>8 s4. } \new Voice { \voiceTwo s8 <ges, ges>16[ <bes, bes>] <aes, aes>[ <ces ces>] <ces, ces>[ <ees, ees>] } >> \oneVoice | % p20_s1_b7
  << { \voiceOne ges,8 r16 ges,16 r16 aes,16 r16 c16 } \new Voice { \voiceTwo <ges,, ges,>8[ ges,, b,, c,] } >> \oneVoice | % p20_s2_b1
  <des,, des,>8 r8 r4 | % p20_s2_b2
  r8 des16[ f] ees[ ges] bes,[ des] | % p20_s2_b3
  << { \voiceOne <des des'>8\sf s4. } \new Voice { \voiceTwo s8 des,16[ f,] ees,[ ges,] bes,,[ des,] } >> \oneVoice | % p20_s2_b4
  << { \voiceOne aes,8 r16 aes,16 r16 a,!16 r16 bes,16 } \new Voice { \voiceTwo <aes,, aes,>8[ aes,, a,,! bes,,] } >> \oneVoice | % p20_s2_b5
  <aes,, aes,>8[ des' ees' f'] | % p20_s2_b6
  ges'8[ f' ees' <aes ees'>] | % p20_s3_b1
  <des' aes'>8[ des' ees' f'] | % p20_s3_b2
  ges'8[ f' ees' <aes ees'>] | % p20_s3_b3
  <des' aes'>8 \clef treble <aes ces'>[ <bes des'> <ces' ees'>] | % p20_s3_b4
  <ges' bes'>8[ <f' aes'> <ees' ges'>] \clef bass <f f'> | % p20_s3_b5
  <ges ges'>8 \clef treble <aes ces'>[ <bes des'> <ces' ees'>] | % p20_s3_b6
  <ges' bes'>8[ <f' aes'> <ees' ges'>] \clef bass <f f'> | % p20_s4_b1
  <ges des' ges'>8 \clef treble ees'8[ f' ees'] | % p20_s4_b2
  f'8[ ees' des' ees'] | % p20_s4_b3
  f'8[ ees' f' <c' ees'>] | % p20_s4_b4
  ges'8[ <c' ees'> ges' <c' ees'>] | % p20_s4_b5
  ges'8[ <c' ees'> ges' <c' ees'>] | % p20_s4_b6
  ges'8[ <c' ees'> ges' <c' ees'>] | % p20_s4_b7
  ges'8[ <c' ees'> ges' <c' ees'>] | % p20_s5_b1
  ges'8[ <c' ees'> ges' <c' ees'>] | % p20_s5_b2
  ges'8[ <c' ees'> ges' <c' ees'>] | % p20_s5_b3
  f'8[ e' f' e'] | % p20_s5_b4
  f'8[ e' ges' e'] | % p20_s5_b5
  ges'8[ f' e' f'] | % p20_s5_b6
  e'8[ <d' e'> <cis' e'> <d' e'>] | % p20_s5_b7
  c'8[ g f e] \clef bass | % p20_s6_b1
  f,8-. r8 c4->( | % p20_s6_b2
  g,4) \clef treble f'4->( | % p20_s6_b3
  f'4) \clef bass g,8-.[ r16 g,-.] | % p20_s6_b4
  bes,4 \clef treble e'8-.[ r16 e'-.] | % p20_s6_b5
  g'4 \clef bass ees4->( | % p20_s6_b6
  g,4) \clef treble ges'4->( | % p20_s6_b7
  f'4) \clef bass f8-.[ r16 f-.] | % p20_s7_b1
  f4 \clef treble d'8-.[ r16 d'-.] | % p20_s7_b2
  ees'4-> \clef bass des'4->( | % p20_s7_b3
  a4) \clef treble f'4->( | % p20_s7_b4
  g'4) \clef bass f4->( | % p20_s7_b5
  a,4) \clef treble ees''4->( | % p20_s7_b6
  c''!4) \clef bass ees4->( | % p20_s7_b7

  % ===== Page 21 =====
  a,!4) \clef treble ees''4->( | % p21_s1_b1
  c''4) \clef bass ees4->( | % p21_s1_b2
  c4) <bes, bes>4-. | % p21_s1_b3
  <bes,, bes,>8\sf~ <bes,, bes,>4. | % p21_s1_b4
  r8 d16[ f] ees[ ges] bes,[ c] | % p21_s1_b5
  << { \voiceOne <bes, bes>2~\sf } \new Voice { \voiceTwo r8 d,16[ f,] ees,[ ges,] bes,,[ c,] } >> \oneVoice | % p21_s1_b6
  << { \voiceOne <bes, bes>4 r4 } \new Voice { \voiceTwo bes,,16[ c,] a,,[ c,] bes,,[ c,] c,[ e,!] } >> \oneVoice | % p21_s1_b7
  <f,, f,>8\sf~ <f,, f,>4. | % p21_s2_b1
  r8 a16[ c'] bes[ des'] e![ g] | % p21_s2_b2
  r8 a,16[ c] bes,[ des] e,![ g,] | % p21_s2_b3
  f,16[\< a,] g,[ bes,] gis,[ b,!] a,[ c]\! | % p21_s2_b4
  <bes,, bes,>8[ bes c' d'] | % p21_s2_b5
  ees'8[ d' c' <f c'>] | % p21_s2_b6
  <g, bes>8[ bes c' d'] | % p21_s3_b1
  ees'8[ d' c' <f c'>] | % p21_s3_b2
  <g, bes>8 \clef treble <c' ees'>[ <c' f'> <d' g'>] | % p21_s3_b3
  <ees' g'>8[ <d' f'> <c' ees'>] \clef bass <c d'> | % p21_s3_b4
  <g d'>8 \clef treble <c' ees'>[ <c' f'> <d' g'>] | % p21_s3_b5
  <ees' g'>8[ <d' f'> <c' ees'>] \clef bass <c d'> | % p21_s3_b6
  <g d'>8[ <g g'> <c' g'> <g g'>] | % p21_s4_b1
  <c' g'>8[ <g g'> <c' g'> <c c'>] | % p21_s4_b2
  <f f'>8[ <f f'> <bes f'> <f f'>] | % p21_s4_b3
  <bes f'>8[ <f f'> <bes f'> <bes, bes>-.] | % p21_s4_b4
  <ees ees'>8-.[ <ees ees'> a <a, a>-.] | % p21_s4_b5
  <d d'>8-.[ <d d'> g <g, g>-.] | % p21_s4_b6
  <c c'>8-.[ <c c'> f <f, f>-.] | % p21_s4_b7
  <bes, bes>8-.[ <ees, ees>-. <bes, bes>-. <c, c>-.] | % p21_s5_b1
  <g, g>8 r8 r4 | % p21_s5_b2
  s2 | % p21_s5_b3
  c'8([ gis a e!] | % p21_s5_b4
  f8[ g gis a]) | % p21_s5_b5
  \omit Staff.TupletNumber \omit Staff.TupletBracket \tuplet 3/2 { bes,8 s8 s8 } \tuplet 3/2 { bes8-.[ g-. bes,-.(] } | % p21_s5_b6
  << { \voiceTwo bes,4) bes,4 } \new Voice { \voiceOne \tuplet 3/2 { g8[ bes g'] } \tuplet 3/2 { a8[ c' a'] } } >> \oneVoice | % p21_s5_b7
  \tuplet 3/2 { bes,8 s8 s8 } \tuplet 3/2 { bes8-.[ g-. bes,-.(] } | % p21_s5_b8
  << { \voiceTwo bes,4) bes,4 } \new Voice { \voiceOne \tuplet 3/2 { g8[ bes g'] } \tuplet 3/2 { a8[ c' a'] } } >> \oneVoice | % p21_s6_b1
  << { \voiceTwo bes,4 a4( } \new Voice { \voiceOne \tuplet 3/2 { bes8[ d' f'] } \tuplet 3/2 { a8[ bes bes'] } } >> \oneVoice | % p21_s6_b2
  << { \voiceTwo a4 g4 } \new Voice { \voiceOne \tuplet 3/2 { a8[ bes bes'] } \tuplet 3/2 { g8[ bes bes'] } } >> \oneVoice | % p21_s6_b3
  << { \voiceTwo f4 ees4 } \new Voice { \voiceOne \tuplet 3/2 { f8[ bes bes'] } \tuplet 3/2 { ees8[ bes bes'] } } >> \oneVoice | % p21_s6_b4
  << { \voiceTwo c4 f4) } \new Voice { \voiceOne \tuplet 3/2 { c8[ c' bes'] } \tuplet 3/2 { <f c'>8[ f' bes'] } } >> \oneVoice | % p21_s6_b5
  \tuplet 3/2 { bes,8 s8 s8 } \tuplet 3/2 { bes8-.[ g-. bes,-.(] } | % p21_s6_b6
  << { \voiceTwo bes,4) bes,4 } \new Voice { \voiceOne \tuplet 3/2 { g8[ bes g'] } \tuplet 3/2 { a8[ c' a'] } } >> \oneVoice | % p21_s6_b7
  \tuplet 3/2 { bes,8 s8 s8 } \tuplet 3/2 { bes8-.[ g-. bes,-.(] } | % p21_s6_b8
  << { \voiceTwo bes,4) bes,4 } \new Voice { \voiceOne \tuplet 3/2 { g8[ bes g'] } \tuplet 3/2 { a8[ c' a'] } } >> \oneVoice | % p21_s7_b1
  << { \voiceTwo bes,4 bes,4( } \new Voice { \voiceOne \tuplet 3/2 { bes8[ d' f'] } \tuplet 3/2 { bes8[ f' bes'] } } >> \oneVoice | % p21_s7_b2
  << { \voiceTwo bes4 a4 } \new Voice { \voiceOne \tuplet 3/2 { bes8[ f' d''] } \tuplet 3/2 { a8[ f' c''] } } >> \oneVoice | % p21_s7_b3
  << { \voiceTwo g4 a4 } \new Voice { \voiceOne \tuplet 3/2 { g8[ e'! c''] } \tuplet 3/2 { a8[ f' c''] } } >> \oneVoice | % p21_s7_b4
  d'4 c'4) | % p21_s7_b5
  \tuplet 3/2 { f8 s8 s8 } \tuplet 3/2 { c'8-.[ a-. f-.(] } | % p21_s7_b6
  << { \voiceTwo f4) f4 } \new Voice { \voiceOne \tuplet 3/2 { bes8[ f' bes'] } \tuplet 3/2 { c'8[ a' c''] } } >> \oneVoice | % p21_s7_b7

  % ===== Page 22 =====
  \omit Staff.TupletNumber \omit Staff.TupletBracket << { \voiceTwo f4 s4 } \new Voice { \voiceOne s4 \tuplet 3/2 { c'8[-. a-. f~] } } >> \oneVoice | % p22_s1_b1
  \tuplet 3/2 { <f bes>8[ f' bes'] } \tuplet 3/2 { <f c'>[ g' c''] } | % p22_s1_b2
  << { \voiceTwo f4~ f4~ } \new Voice { \voiceOne \tuplet 3/2 { f8[ f' bes'] } \tuplet 3/2 { f'\p[ g' f'] } } >> \oneVoice | % p22_s1_b3
  << { \voiceTwo f2~ } \new Voice { \voiceOne \tuplet 3/2 { g'8[ f' g'] } \tuplet 3/2 { f'[ g' f'] } } >> \oneVoice | % p22_s1_b4
  << { \voiceTwo f4 r4 } \new Voice { \voiceOne \tuplet 3/2 { g'8[ f' g'] } \tuplet 3/2 { f'[ g' f'] } } >> \oneVoice | % p22_s1_b5
  \tuplet 3/2 { ges'8[ ees' ges'] } \tuplet 3/2 { ees'[ f' ees'] } | % p22_s1_b6
  \tuplet 3/2 { f'8[ d' f'] } \tuplet 3/2 { d'[ f' d'] } | % p22_s1_b7
  \tuplet 3/2 { g'8[ f' g'] } \tuplet 3/2 { f'[ g' f'] } | % p22_s1_b8
  \tuplet 3/2 { g'8[ f' g'] } \tuplet 3/2 { f'[ g' f'] } | % p22_s2_b1
  \tuplet 3/2 { ges'8[ ees' ges'] } \tuplet 3/2 { ees'[ f' ees'] } | % p22_s2_b2
  \tuplet 3/2 { f'8[ d' f'] } \tuplet 3/2 { aes'[ f' aes'] } | % p22_s2_b3
  \tuplet 3/2 { a'8[ e' a'] } \clef treble \tuplet 3/2 { g'8[ e' g'] } | % p22_s2_b4
  \tuplet 3/2 { eis'8[ g' eis'] } \tuplet 3/2 { g'[ eis' r8] } \clef bass | % p22_s2_b5
  \tuplet 3/2 { fis8[ a fis] } \tuplet 3/2 { a[ fis a] } | % p22_s2_b6
  \tuplet 3/2 { g8[ bes g] } \tuplet 3/2 { bes[ des' bes] } | % p22_s2_b7
  \tuplet 3/2 { a8[ c' a] } \tuplet 3/2 { c'[ ees' c'] } | % p22_s2_b8
  \tuplet 3/2 { e8[ g e] } \tuplet 3/2 { g[ e g] } | % p22_s3_b1
  \tuplet 3/2 { e8[ g e] } \tuplet 3/2 { g[ e g] } | % p22_s3_b2
  \tuplet 3/2 { c'8[ a c'] } \tuplet 3/2 { e'[ c' e'] } | % p22_s3_b3
  \tuplet 3/2 { dis'8[ b dis'] } \tuplet 3/2 { f'[ d' f'] } \clef treble | % p22_s3_b4
  \tuplet 3/2 { fis'8[ a' fis'] } \tuplet 3/2 { a'[ fis' r8] } \clef bass | % p22_s3_b5
  \tuplet 3/2 { gis8[ b gis] } \tuplet 3/2 { b[ gis b] } | % p22_s3_b6
  \tuplet 3/2 { a8[ c' a] } \tuplet 3/2 { c'[ ees' c'] } | % p22_s3_b7
  \tuplet 3/2 { b8[ d' b] } \tuplet 3/2 { d'[ f' d'] } | % p22_s3_b8
  \tuplet 3/2 { ais8[ c' ais] } \tuplet 3/2 { c'[ ais c'] } | % p22_s4_b1
  \tuplet 3/2 { ais8[ c' ais] } \tuplet 3/2 { c'[ ais c'] } | % p22_s4_b2
  \tuplet 3/2 { bes8[ d' bes] } \tuplet 3/2 { ees'[ bes ees'] } \clef treble | % p22_s4_b3
  \tuplet 3/2 { d'8[ bes' d'] } \tuplet 3/2 { bes'[ d' bes'] } | % p22_s4_b4
  \tuplet 3/2 { ees'8[ bes' ees'] } \tuplet 3/2 { bes'[ ees' bes'] } | % p22_s4_b5
  \tuplet 3/2 { c'8[ a' c'] } \tuplet 3/2 { a'[ c' a'] } | % p22_s4_b6
  \tuplet 3/2 { d'8[ aes' d'] } \tuplet 3/2 { aes'[ d' aes'] } \clef bass | % p22_s4_b7
  \tuplet 3/2 { ees8[ ees' ees] } \tuplet 3/2 { ees'[ ees ees'] } | % p22_s4_b8
  \tuplet 3/2 { f8[ f' f] } \tuplet 3/2 { f'[ f f'] } | % p22_s5_b1
  \tuplet 3/2 { f8[ f' f] } \tuplet 3/2 { f'[ f f'] } | % p22_s5_b2
  \tuplet 3/2 { f8[ f' f] } \tuplet 3/2 { bes[ f bes] } | % p22_s5_b3
  \tuplet 3/2 { f8[ g f] } \tuplet 3/2 { g[ f g] } | % p22_s5_b4
  \tuplet 3/2 { e8[ g e] } \tuplet 3/2 { aes[ ees aes] } | % p22_s5_b5
  \tuplet 3/2 { ees8[ f ees] } \tuplet 3/2 { f[ ees f] } | % p22_s5_b6
  \tuplet 3/2 { d8[ f d] } \tuplet 3/2 { f[ aes f] } | % p22_s5_b7
  \tuplet 3/2 { e8[ g e] } \tuplet 3/2 { g[ bes g] } | % p22_s5_b8
  \tuplet 3/2 { f8[ bes f] } \tuplet 3/2 { cis'[ f cis'] } | % p22_s6_b1
  <f d'>8 r8 <f, f>8 r8 | % p22_s6_b2
  \bar "||"
  <bes,, bes,>8 r8 \tuplet 3/2 { <a,, a,>8[\< <bes,, bes,> <c, c>] } | % p22_s6_b3
  \tuplet 3/2 { <des, des>8[ <ees, ees> <e, e>] } \tuplet 3/2 { <fis, fis>[ <g, g> <bes, bes>] }\! | % p22_s6_b4
  << { \voiceOne <f a>8 r8 \tuplet 3/2 { <ees a>8[( bes c')] } } \new Voice { \voiceTwo f,8 r8 \tuplet 3/2 { f,8[( g, a,)] } } >> \oneVoice | % p22_s6_b5
  << { \voiceOne \tuplet 3/2 { c8[( d ees)] } \tuplet 3/2 { <ees a>8[( bes c')] } } \new Voice { \voiceTwo s4 \tuplet 3/2 { f,8[( g, a,)] } } >> \oneVoice | % p22_s6_b6
  << { \voiceOne <bes,, bes, d bes d'>8-> r8 \tuplet 3/2 { a8[ bes c'] } } \new Voice { \voiceTwo s4 \tuplet 3/2 { a,8[ bes, c] } } >> \oneVoice | % p22_s6_b7
  \tuplet 3/2 { des8[ ees e] } \tuplet 3/2 { fis[ g bes] } | % p22_s6_b8
  g8-> r8 \tuplet 3/2 { g8[( a bes)] } | % p22_s7_b1
  \tuplet 3/2 { c'8[( d' ees')] } \tuplet 3/2 { g8[( a bes)] } | % p22_s7_b2
  << { \voiceTwo <bes,, bes, bes>8-> r8 <bes,, bes,>4~->( } \new Voice { \voiceOne s4 \tuplet 3/2 { d8[( fis g)] } } >> \oneVoice | % p22_s7_b3
  <bes,, bes,>4 <b,, b,>4 | % p22_s7_b4
  <des, des>4 <c, c>4 | % p22_s7_b5
  <b,, b,>4 <bes,, bes,>4) | % p22_s7_b6
  << { \voiceTwo <a,, a,>8-> r8 <aes,, aes,>4~->( } \new Voice { \voiceOne s4 \tuplet 3/2 { c8[( e f)] } } >> \oneVoice | % p22_s7_b7
  <aes,, aes,>4 <g,, g,>4) | % p22_s7_b8

  % ===== Page 23 =====
  \omit Staff.TupletNumber \omit Staff.TupletBracket <ces, ces>4( <bes,, bes,>4 | % p23_s1_b1
  <a,, a,>4 <aes,, aes,>4 | % p23_s1_b2
  <g,, g,>8) r8 \tuplet 3/2 { g,8\> aes, bes, } | % p23_s1_b3
  \tuplet 3/2 { c8 d ees } \tuplet 3/2 { f g aes }\! | % p23_s1_b4
  \tuplet 3/2 { a8 g f } \tuplet 3/2 { g f ees } | % p23_s1_b5
  \tuplet 3/2 { ees8\< d c } \tuplet 3/2 { d c b, }\! | % p23_s1_b6
  <c, c>8-> r8 \tuplet 3/2 { c8 d ees } | % p23_s1_b7
  \tuplet 3/2 { f8\< g a } \tuplet 3/2 { bes c' des' }\! | % p23_s1_b8
  \tuplet 3/2 { c'8 bes a } \tuplet 3/2 { bes a g } | % p23_s2_b1
  \tuplet 3/2 { a8 g f } \tuplet 3/2 { g f ees } | % p23_s2_b2
  d8 r8 <d b f'>4 | % p23_s2_b3
  <e c' g'>4 <c a ees'>4 | % p23_s2_b4
  <d c' f'>4 <ees c' ees'>4 | % p23_s2_b5
  <f bes d'>4 <f a c'>4 | % p23_s2_b6
  <f aes b>8 r8 <d, f>4-> | % p23_s2_b7
  <e, g>4-> <c, ees>4-> | % p23_s2_b8
  <d, f>4-> <e, bes,>4-> | % p23_s3_b1
  \tuplet 3/2 { <f, bes, f>8-> cis' d' } \tuplet 3/2 { <f, a, ees>8-> b c' } | % p23_s3_b2
  \bar "||"
  <bes,, bes, d bes>8-> r8 << { \voiceTwo bes8( bes, } \new Voice { \voiceOne bes4 } >> \oneVoice | % p23_s3_b3
  << { \voiceTwo a8 bes, e bes, } \new Voice { \voiceOne a4 <e g>4 } >> \oneVoice | % p23_s3_b4
  << { \voiceTwo f8 bes, g b, } \new Voice { \voiceOne f4 g } >> \oneVoice | % p23_s3_b5
  << { \voiceTwo g8 c-> f a, } \new Voice { \voiceOne g4 f } >> \oneVoice | % p23_s3_b6
  << { \voiceTwo f8 bes, g g, } \new Voice { \voiceOne f4 g } >> \oneVoice | % p23_s3_b7
  << { \voiceTwo f8 f, ees ees, } \new Voice { \voiceOne f4 ees } >> \oneVoice | % p23_s3_b8
  << { \voiceTwo d8 d, ees ees, } \new Voice { \voiceOne d4 ees } >> \oneVoice | % p23_s4_b1
  << { \voiceTwo f8\sf f, f, f,,) } \new Voice { \voiceOne \tuplet 3/2 { r8 <bes d'>8 f } \tuplet 3/2 { r8 <a c'>8 ees } } >> \oneVoice | % p23_s4_b2
  << { \voiceTwo bes,8 bes,, bes( bes, } \new Voice { \voiceOne \undo \omit Staff.TupletNumber \tuplet 3/2 { r8 bes8 f } \omit Staff.TupletNumber bes4 } >> \oneVoice | % p23_s4_b3
  << { \voiceTwo a8 bes, e bes, } \new Voice { \voiceOne a4 <e g>4 } >> \oneVoice | % p23_s4_b4
  << { \voiceTwo f8 bes, g b, } \new Voice { \voiceOne f4 g } >> \oneVoice | % p23_s4_b5
  << { \voiceTwo g8 c-> f a, } \new Voice { \voiceOne g4 f } >> \oneVoice | % p23_s4_b6
  << { \voiceTwo f8 bes, g g, } \new Voice { \voiceOne f4 g } >> \oneVoice | % p23_s4_b7
  << { \voiceTwo f8 f, ees ees, } \new Voice { \voiceOne f4 ees } >> \oneVoice | % p23_s4_b8
  << { \voiceTwo d8 d, ees ees, } \new Voice { \voiceOne d4 ees } >> \oneVoice | % p23_s5_b1
  << { \voiceTwo f8\sf f, f, f,,) } \new Voice { \voiceOne \tuplet 3/2 { r8 <bes d'>8 f } \tuplet 3/2 { r8 <a c'>8 ees } } >> \oneVoice | % p23_s5_b2
  << { \voiceTwo bes,8 bes,, bes, fis, } \new Voice { \voiceOne \tuplet 3/2 { r8 bes8 ees } \tuplet 3/2 { r8 bes8( fis) } } >> \oneVoice | % p23_s5_b3
  << { \voiceTwo bes,8 bes,, bes, fis, } \new Voice { \voiceOne \tuplet 3/2 { r8 bes8( ees) } \tuplet 3/2 { r8 bes8( fis) } } >> \oneVoice | % p23_s5_b4
  << { \voiceTwo bes,8 bes,, bes, fis, } \new Voice { \voiceOne \tuplet 3/2 { r8 bes8( ees) } \tuplet 3/2 { r8 bes8( fis) } } >> \oneVoice | % p23_s5_b5
  << { \voiceTwo bes,8 bes,, bes, fis, } \new Voice { \voiceOne \tuplet 3/2 { r8 bes8( ees) } \tuplet 3/2 { r8 bes8( fis) } } >> \oneVoice | % p23_s5_b6
  << { \voiceTwo bes,8 bes,, bes, fis, } \new Voice { \voiceOne \tuplet 3/2 { r8 bes8( ees) } \tuplet 3/2 { r8 bes8( fis) } } >> \oneVoice | % p23_s6_b1
  ees8-> c fis-> d | % p23_s6_b2
  bes8-> fis c'-> a | % p23_s6_b3
  fis'8-> c' \change Staff = "rh" \voiceTwo bes'8-> fis' \oneVoice \change Staff = "lh" | % p23_s6_b4
  <ees bes ees' g'>2 | % p23_s6_b5
  <c ees g c'>2 | % p23_s6_b6
  <f bes c' f'>2 | % p23_s6_b7
  <f, c f>2 | % p23_s6_b8
  <bes, f bes>8 r8 r4 | % p23_s7_b1
  <f bes>4. <f bes>8 | % p23_s7_b2
  <f bes>4-. r4 | % p23_s7_b3
  r2 | % p23_s7_b4
  r2 | % p23_s7_b5
  <bes,, bes,>2-> | % p23_s7_b6
  <f bes d' f'>4 r4 | % p23_s7_b7
  <bes,, bes,>2->~ | % p23_s7_b8
  <bes,, bes, d f bes d' f'>2\fermata | % p23_s7_b9
  \bar "|."
}

\score {
  \new PianoStaff <<
    \set PianoStaff.instrumentName = #""
    \new Staff = "rh" \rh
    \new Staff = "lh" \lh
  >>
  \layout {
    \context {
      \Score
      \override BarNumber.font-size = #-2
    }
  }
  \midi {
    \tempo 4 = 138
  }
}
