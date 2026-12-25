\version "2.26.0"

% Source: Wikimedia Commons: File:Fantasien und Rondos - fur Pianoforte(1900) -- BY-NLB-br0000219474 -- 6344826.pdf
% Source URL: https://upload.wikimedia.org/wikipedia/commons/f/f7/Fantasien_und_Rondos_-_fur_Pianoforte%281900%29_--_BY-NLB-br0000219474_--_6344826.pdf
% Source SHA-256: bd4c37dec8304ffaf99bee77a98f41aab35934bbafc7a051b55dfd3b3f3dc459

\header {
  title = "Fantasia in C minor, K. 475"
  composer = "Wolfgang Amadeus Mozart (1756–1791)"
  editor = "Ignaz Brüll (1846–1907)"
  publisher = "Universal Edition, U.E. 238, Wien–Leipzig, 1900"
  copyright = "Public Domain (composer d. 1791, editor d. 1907, pub. 1900)"
  source = "Wikimedia Commons: Fantasien und Rondos (1900), U.E. 238; SHA-256 bd4c37dec8304ffaf99bee77a98f41aab35934bbafc7a051b55dfd3b3f3dc459"
  sourceUrl = "https://upload.wikimedia.org/wikipedia/commons/f/f7/Fantasien_und_Rondos_-_fur_Pianoforte%281900%29_--_BY-NLB-br0000219474_--_6344826.pdf"
  tagline = ##f
}

\paper {
  indent = 12\mm
  line-width = 185\mm
  ragged-last-bottom = ##f
  #(set-paper-size "a4")
}

turnSharp = \markup { \center-column { \musicglyph "scripts.turn" \vspace #-0.4 \fontsize #-4 \sharp } }
turnFlat = \markup { \center-column { \musicglyph "scripts.turn" \vspace #-0.4 \fontsize #-4 \flat } }
turnNat = \markup { \center-column { \musicglyph "scripts.turn" \vspace #-0.4 \fontsize #-4 \natural } }

rh = {
  \clef treble
  \key c \major
  \time 4/4
  \override Score.TimeSignature.style = #'C
  \override DynamicTextSpanner.style = #'dashed-line
  \override TextSpanner.style = #'dashed-line

  % ===== PDF Page 6 (printed p. 2) =====
  \tempo "Adagio" c'4.\f( ees'8\p fis' g' aes' c' | % p06_s1_b1 (m.1)
  b8) r8 <c'' ees''>8( <b' d''>16) r16 <c'' fis''>8\pp( <b' g''>16) r16 r4 | % p06_s1_b2 (m.2)
  bes4.\f( des'8\p e'!8 \grace { f'32[ e' d'!] } e'16[ f'] g'8 bes | % p06_s1_b3 (m.3)
  a!8) r8 <bes' des''>8( <a' c''>16) r16 <c'' d''!>8\pp( <c'' f''>16) r16 r4 | % p06_s2_b1 (m.4)
  aes4.\f( c'8\p des' f' aes' des') | % p06_s2_b2 (m.5)
  c'4._\markup { \italic legato }( d'!8 ees' ges' bes' c' | % p06_s2_b3 (m.6)
  des'4. e'!8 f' aes' des'' des' | % p06_s3_b1 (m.7)
  c'4.\fp) ges''8( c'' a'! ges' ees' | % p06_s3_b2 (m.8)
  ces'4.\fp) aes''8( ees'' bes' ges' ees' | % p06_s4_b1 (m.9)
  b!16\fp) <dis' fis'> <dis' fis'> <dis' fis'> <dis' fis'> <dis' fis'> <dis' fis'> <dis' fis'> <dis' fis'> <dis' fis'> <dis' fis'> <dis' fis'> <dis' fis'> <dis' fis'> <dis' fis'> <dis' fis'> | % p06_s4_b2 (m.10)
  <fis' g'>16\fp <fis' g'> <fis' g'> <fis' g'> <fis' g'> <fis' g'> <fis' g'> <fis' g'> <fis' g'> <fis' g'> <fis' g'> <fis' g'> <fis' g'> <fis' g'> <fis' g'> <fis' g'> | % p06_s5_b1 (m.11)
  <cis' e' g'>16\fp <cis' e' g'> <cis' e' g'> <cis' e' g'> <cis' e' g'> <cis' e' g'> <cis' e' g'> <cis' e' g'> <cis' e' g'> <cis' e' g'> <cis' e' g'> <cis' e' g'> <cis' e' g'> <cis' e' g'> <cis' e' g'> <cis' e' g'> | % p06_s5_b2 (m.12)

  % ===== PDF Page 7 (printed p. 3) =====
  <c'! f'!>16\fp <c' f'> <c' f'> <c' f'> <c' f'> <c' f'> <c' f'> <c' f'> <c' f'> <c' f'> <c' f'> <c' f'> <c' f'> <c' f'> <c' f'> <c' f'> | % p07_s1_b1 (m.13)
  <c' e' g'>16\fp <c' e' g'> <c' e' g'> <c' e' g'> <c' e' g'> <c' e' g'> <c' e' g'> <c' e' g'> <c' e' g'> <c' e' g'> <c' e' g'> <c' e' g'> <c' e' g'> <c' e' g'> <c' e' g'> <c' e' g'> | % p07_s1_b2 (m.14)
  <bes ees'>16\fp <bes ees'> <bes ees'> <bes ees'> <bes ees'> <bes ees'> <bes ees'> <bes ees'> <bes ees'> <bes ees'> <bes ees'> <bes ees'> <bes ees'> <bes ees'> <bes ees'> <bes ees'> | % p07_s2_b1 (m.15)
  << { dis'16( cis'-.) cis'-. cis'-. cis'( b!-.) b-. b-. fis'( e'-.) e'-. e'-. e'( dis'-.) dis'-. dis'-. } \\ { ais2 a4 b4 } >> | % p07_s2_b2 (m.16)
  << { dis'16( cis'-.) cis'-. cis'-. cis'( b!-.) b-. b-. fis'( e'-.) e'-. e'-. e'( d'!-.) d'-. d'-. } \\ { ais2 a4 b4 } >> | % p07_s3_b1 (m.17)
  << { d'16 d' d' d' d' d' d' d' <c'! d'> <c' d'> <c' d'> <c' d'> <c' d'> <c' d'> <c' d'> <c' d'> } \\ { b2 s2 } >> | % p07_s3_b2 (m.18)
  <b d'>16 <b d'> <b d'> <b d'> <c' d'> <c' d'> <c' d'> <c' d'> <b d'>\fp <c' d'> <c' d'> <c' d'> <b d'>\fp <c' d'> <c' d'> <c' d'> | % p07_s4_b1 (m.19)
  <b d'>16 g32(_\markup { \italic cresc. } a b c' d' c') a16 g'32( a' b' c'' d'' c'') b'16 g''32( a'' b'' c''' d''' c''') b''16-. a''-. g''-. eis''-. | % p07_s4_b2 (m.20)
  << { fis''2 e''8 b'8~ b'16 d''16 cis''16 b'16 } \\ { r16\f b'32( ais' b' cis'' d'' cis'') d''16-. c''-. b'-. a'-. b'-. a'!-. g'-. fis'-. fis'4 } >> | % p07_s5_b1 (m.21)
  <fis' ais'>8 r8 <g' b' d'' fis''>8.\fp( e''32 d'') <fis' ais'>8 r8 << { b'16.( g'!32 a'16. g'32) } \\ { fis'4 } >> | % p07_s5_b2 (m.22)
  <fis' ais'>8 r8 fis'8-. fis'-. g'8-. r8 r8 <b d'>16 <cis' e'>16 | % p07_s6_b1 (m.23)
  <ais cis' fis'>8 r8 r8 <b d'>16 <cis' e'>16 <ais cis' fis'>8_\markup { \italic dim. } r8\pp r8 <b d'>16 <cis' e'>16 | % p07_s6_b2 (m.24)
  << { fis'8 r8 fis'8 r8 fis'8-.\> fis'-. fis'-. fis'-.\! } \\ { <ais cis'>8 r8 <ais cis'>8 r8 <ais cis'>4 r4 } >> | % p07_s6_b3 (m.25)

  % ===== PDF Page 8 (printed p. 4) =====
  \bar ".|:" \tempo "cantabile" fis'4 fis'8-.( fis'-.) e'16( a'32 g') g'4( fis'8) | % p08_s1_b1
  e'8( e'32) g'32 \tuplet 3/2 { b'32 g' e' } d'8( cis') d'16.( e'64 fis' d'8-.) \tuplet 3/2 { r16 g'16 a' } \tuplet 3/2 { cis''16 d'' e'' } | % p08_s1_b2
  fis''4 fis''8-.( fis''-.) e''16( a''32 g'') g''4( fis''8) | % p08_s2_b1
  c''8(\p \tuplet 3/2 { c''32 e'' g'' } \tuplet 3/2 { c''' g'' e'' }) d''8 <ais' fis''>16 e'' \set Score.repeatCommands = #'((volta "1.")) e''8 r16 \acciaccatura a'8 d''16 \acciaccatura g'8 cis''16 \acciaccatura f'8 b'16 \acciaccatura eis'8 a'16 \acciaccatura e'8 g'16 \bar ":|." % p08_s2_b2
  \set Score.repeatCommands = #'((volta #f) (volta "2.")) \set Timing.measureLength = #1/2 d''8 r16 a'16( gis' a' b' a') \bar ".|:" % p08_s3_b1
  \set Score.repeatCommands = #'((volta #f)) \set Timing.measureLength = #1 <e'' g''>16-. <e'' g''>-. r16 a'16( <dis'' f''>-.) <dis'' f''>-. r16 a'16( <cis'' e''>-.) <cis'' e''>-. r16 a'16( gis' a' b' a') | % p08_s3_b2
  <e' g'!>16-. <e' g'>-. r16 a'16( <dis' f'>-.) <dis' f'>-. r16 a'16( <cis' e'>-.) <cis' e'>-. r32 gis'32( a' b' cis'' b' cis'' d'' e'' d'' dis'' e'') | % p08_s4_b1
  f''32( dis'' e''8.) e''8-.( e''-.) d''16( g''32 fis'') fis''4( e''8) | % p08_s4_b2
  e''8( \tuplet 3/2 { e''32 g'' b'' } \tuplet 3/2 { g'' f'' e'' }) d''8 <a' dis'' fis''>16 e''16 e''8( r32 f''32 e'' d'' c'' e'' d'' b' gis' b' a' fis') | % p08_s5_b1
  \set Score.repeatCommands = #'((volta "1.")) fis'4 fis'16-.( fis'-. fis'-. fis'-.) e'16( a'32 g') g'4( fis'8) | % p08_s5_b2
  d'8( \tuplet 3/2 { d'32 f' a' } \tuplet 3/2 { d'' a' f' }) e'16( gis' <e' a' cis''>16) gis' fis'8 r16 a'16( gis' a' b' a') \bar ":|." % p08_s6_b1
  \set Score.repeatCommands = #'((volta #f) (volta "2.")) fis'4 fis'16-.( fis'-. fis'-. fis'-.) e'16( a'32 g' g'8-.) r4 | % p08_s6_b2
  \set Timing.measureLength = #1/2 gis'16(\mf e''32 d''! d''8-.) r4 | % p08_s6_b3
  b'16(\p a''32 g'' g''8-.) r4\fermata | % p08_s6_b4

  % ===== PDF Page 9 (printed p. 5) =====
  \set Score.repeatCommands = #'((volta #f)) \set Timing.measureLength = #1 \tempo "Allegro." r1 | % p09_s1_b1
  r1 | % p09_s1_b2
  <a' c''>16 dis'' <a' c''> e'' <a' c''> e'' <a' c''> e'' <a' c''> e'' <a' c''> e'' <a' c''> e'' <a' c''> e'' | % p09_s1_b3
  <a' c''>16 dis'' <a' c''> e'' <a' c''> e'' <a' c''> e'' <a' c''> e'' <a' c''> e'' <a' c''> e'' <a' c''> e'' | % p09_s1_b4
  <a' c''>16 <a' c''> <fis'' a''>4. <c'' fis''>8 <a'' c'''>4.~ | % p09_s2_b1
  <a'' c'''>8 <g'' b''> <fis'' a''> <f''! a''> <e'' g''>-. <d'' f''>-. <c'' e''>-. <b' d''>-. | % p09_s2_b2
  << { <g' b'>8-. \acciaccatura c''8 b'16( a') a'8( b') c''4 r8. g'16\p } \\ { d'8 s8 s2. } >> | % p09_s2_b3
  aes'8.( fis'16 g'8) r16 g'-. aes'8.( fis'16 g'8) r16 g'-. | % p09_s2_b4
  <gis' d''>4-. <a' c''>-. r2 | % p09_s3_b1
  r1 | % p09_s3_b2
  r1 | % p09_s3_b3
  <a' c''>16 dis'' <a' c''> e'' <a' c''> e'' <a' c''> e'' <a' c''> e'' <a' c''> e'' <a' c''> e'' <a' c''> e'' | % p09_s3_b4
  <a' c''>16 dis'' <a' c''> e'' <a' c''> e'' <a' c''> e'' <a' c''> e'' <a' c''> e'' <a' c''> e'' <a' c''> e'' | % p09_s3_b5
  <a' c''>16 <a' c''> <fis'' a''>4. <dis'' fis''>8 <a'' c'''>4.~ | % p09_s4_b1
  <a'' c'''>8 <g'' bes''> <fis'' a''> <f'' aes''> <e'' g''>-. <d'' f''>-. <c'' ees''>-. <b' d''>-. | % p09_s4_b2
  << { <g' bes'>8-. \acciaccatura c''8 bes'16( a') a'8( b') c''4 r8. g'16\p } \\ { d'8 s8 s2. } >> | % p09_s4_b3
  aes'8.( fis'16 g'8) r16 g'-. aes'8.( fis'16 g'8) r16 g'-. | % p09_s4_b4
  <fis' d''>4-. <g' bes'>-. r4 r8. g'16 | % p09_s5_b1
  <e' e''>4-. <f'! d''>-. r4 r8. c''16\f | % p09_s5_b2
  <f' b' f''>4-. <g' c'' e''>-. r2 | % p09_s5_b3
  r1 | % p09_s5_b4
  r1 | % p09_s5_b5
  c''2.( \grace { d''32 c'' b' } c''8 d'') | % p09_s5_b6
  g'2( f'4) r4 | % p09_s6_b1
  r8\< f'8( a' c'' f'' a'' c''' c'''-.)\! | % p09_s6_b2
  \grace { a''32 b'' c''' } c'''2 bes''16(\> a'' g''8)\! r4 | % p09_s6_b3
  c''2.( \grace { des''32 c'' b' } c''8 d'') | % p09_s6_b4
  g'2( f'4) r4 | % p09_s6_b5

  % ===== PDF Page 10 (printed p. 6) =====
  r8 d'8(_\markup{\italic cresc.} aes' b' d'' aes'' c''' c'''-.) | % p10_s1_b1
  c'''2\f r8 aes''8(-.\p bes''-. c'''-.) | % p10_s1_b2
  des'''2 r8 bes''8(-. des'''-. ees'''-.) | % p10_s1_b3
  ees'''2 r8 aes''8(-. des'''-. ees'''-.) | % p10_s1_b4
  f'''4 r8 f'''8( ees'''4) r8 ees'''8( | % p10_s1_b5
  e'''2) r8 bes''8(-. c'''-. d'''-.) | % p10_s2_b1
  ees'''8( ges'') r8 ges''8( ees''' ges'') r8 ges''8( | % p10_s2_b2
  c'''8 ges'') r4 r8 aes''8(-. bes''-. c'''-.) | % p10_s2_b3
  cis'''8( e''!) e''\trill^\markup{\sharp} dis''16 e'' c'''!8( e'') e''\trill^\markup{\sharp} dis''16 e'' | % p10_s2_b4
  \tuplet 3/2 { r8\f cis''8( e'' } \tuplet 3/2 { gis'' d'' b' } \tuplet 3/2 { b'' c''! a' } \tuplet 3/2 { a''! c'' a') } | % p10_s3_b1
  \tuplet 3/2 { r8 b'8( d'' } \tuplet 3/2 { gis'' d'' b' } \tuplet 3/2 { a'' c''! a' } \tuplet 3/2 { g''! c'' a') } | % p10_s3_b2
  \tuplet 3/2 { r8 a'8( c'' } \tuplet 3/2 { fis'' c'' a' } \tuplet 3/2 { g'' bes' g' } \tuplet 3/2 { f''! bes' g') } | % p10_s3_b3
  \omit TupletNumber \tuplet 3/2 { e''8( bes' g' } \tuplet 3/2 { f'' a' f' } \tuplet 3/2 { dis'' a' fis' } \tuplet 3/2 { e'' g' e') } | % p10_s4_b1
  \omit TupletNumber \tuplet 3/2 { cis''8( g' e' } \tuplet 3/2 { d'' f'! d' } \tuplet 3/2 { b' f' d' } \tuplet 3/2 { c''! e' c') } | % p10_s4_b2
  r8 c'''8( ees''' a'' c''' fis'' a'' ees'') | % p10_s4_b3
  fis''8( c'' ees'' a' c'' fis' a' ees') | % p10_s4_b4
  \undo \omit TupletNumber \tuplet 3/2 { fis'8( c' ees' } \clef bass \tuplet 3/2 { a c' fis } \tuplet 3/2 { a ees fis } \tuplet 3/2 { c ees a,) } | % p10_s5_b1
  c8( fis, a, ees, fis, c, ees, aes,,) | % p10_s5_b2
  a,,2\fermata~ a,,16( c, ees, f,! a, c ees f) \clef treble | % p10_s5_b3
  \set Timing.measureLength = #17/8 a16( c' ees' f' a' c'' ees'' f'' a'' c''' ees'''2)~ ees'''16( d''' c''' bes'' a'' g'' f'' e''! ees'' d'' c'' bes' a' g' f' e'!) | % p10_s6_b1
  \set Timing.measureLength = #3/2 <ees' ees''>2~ <ees' ees''>16 <d' d''> <c' c''> <bes bes'> a' g' f' e'! ees' d' c' bes s4 | \set Timing.measureLength = #1 % p10_s6_b2

  % ===== PDF Page 11 (printed p. 7) =====
  \cadenzaOn s2 s8*5 s2 s2 \cadenzaOff \bar "||" \break % cad_p11_s1
  \key bes \major \time 3/4 \tempo "Andantino." << { d''8.\p( c''32 bes' a'8) r8 r8 r16. <a' c''>32 } \\ { f'4~ f'8 s8 s4 } >> | % p11_s2_b1
  << { ees''8.( d''32 c'' bes'8) r16. <bes' d''>32\f f''8.( d''32 c'' } \\ { a'4~ a'8 s8 <g'~ b'!>4 } >> | % p11_s2_b2
  << { c''8 <d'' g''>8\staccato) r8 f''16(\p ees'') ees''( d'') d''( c'') } \\ { g'8 g'8 s8 g'8 f'8 ees'8 } >> | % p11_s2_b3
  bes'4( a'8) r16. f'32( g'16 a' bes' c'') | % p11_s2_b4
  << { d''8.( c''32 bes' a'8) r16. c''32 d''8.\<( c''32 bes' } \\ { a'4~ a'8 r8 a'4 } >> | % p11_s3_b1
  << { d''8. c''32 bes' cis''!4~\!) cis''16(\> d'' bes' g') } \\ { <g' b'!>4 s2 } >> | % p11_s3_b2
  << { bes'16( a' a'8~) a'16( c''8 d''8 c''8 bes'16)\! } \\ { f'2. } >> | % p11_s3_b3
  <f' d''>8( <f' c''>8) <f' c''>8 r8 r4 | % p11_s3_b4
  g'8.( f'32 ees' d'8) r8 r8 r16. c'32 | % p11_s3_b5
  << { g'8.( f'32 ees' d'8) r16. f'32\f a'8.( g'32 f' } \\ { bes4~ bes8 s8 <g b!>4 } >> | % p11_s4_b1
  << { e'8)\staccato <c' g'>8\staccato r8 \clef bass g'16(\p f') f'( ees') ees'( d') } \\ { <g c'>8 <g c'>8 s8 bes8 a8 g8 } >> | % p11_s4_b2
  << { d'4( c'8) } \\ { g4~ g8 } >> r16. f32( g16 a bes c') | % p11_s4_b3
  g8.( f32 ees d8) r16. f32 a8.( g32 f) | % p11_s4_b4
  f16( bes g aes) fis8( g8~) g16(\< a!64 g fis g a16 bes16)\! | % p11_s5_b1
  c'8( g8.) <d f>16(\> <e g> <d f> <d f> <c e> <bes, d> <a, c>)\! | % p11_s5_b2
  <bes, d>8( <a, c>8) c4 r4 \clef treble | % p11_s5_b3
  <a' c''>4~ <a' c''>16( <a' c''> <bes' d''> <c'' ees''> <d'' f''> <ees'' g''> <d'' f''>8) | % p11_s5_b4
  <cis''! e''!>8(\staccato <c''! ees''!>\staccato <b'! d''>\staccato <bes'! des''>\staccato <a' c''>8\staccato) r8 | % p11_s6_b1
  <c' c''>4~ <c' c''>16( <d' d''> <e' e''> <f' f''>) <g' g''>8( <f' f''>8) | % p11_s6_b2
  <e'! cis''!>8(\staccato <ees'! c''!>\staccato <d'! b'!>\staccato <des' bes'!>\staccato <c' a'>8\staccato) r8 | % p11_s6_b3
  << { d''8.( c''32 bes' a'8) r16. a''32 f'''8.( d'''32 bes'') } \\ { f'4~ f'8 s8 s4 } >> | % p11_s6_b4

  % ===== PDF Page 12 (printed p. 8) =====
  f'''16.( d'''32 bes''8.) a''64( g'' f'' g'') bes''16( a'') g''( f'' e'' d'') | % p12_s1_b1
  << { c''16( e'' f''8~) f''16( e''! ees'' d'' f'' e'' d'' c'') } \\ { s2 r8 bes'8 } >> | % p12_s1_b2
  << { <a' c''>8( <bes' d''>8) a'4. b'!8 } \\ { f'16( g') g'8 s2 } >> | % p12_s1_b3
  <a' c''>4~ <a' c''>16( <bes' d''> <c'' ees''> <d'' f''> <ees'' g''>) <ees'' g''>( <d'' f''>) <d'' f''>( | % p12_s1_b4
  <cis''! e''!>16) <cis'' e''>( <c''! ees''>) <c'' ees''>( <b'! d''>) <b' d''>( <bes' des''>) <bes' des''>( <a' c''>8) r8 | % p12_s2_b1
  <c' c''>4~ <c' c''>16( <d' d''> <e' e''> <f' f''>) <g' g''>( <f' f''>) <e' e''>( <e' e''>~) | % p12_s2_b2
  <e'! cis''!>16( <e' cis''>) <ees'! c''!>( <ees' c''>) <d'! b'!>( <d' b'>) <des' bes'!>( <des' bes'>) <c' a'>8 r8 | % p12_s2_b3
  e'!8.( d'32 c' b8) r16. b'32 e''8.( c''32 a') | % p12_s3_b1
  f''16.( d''32 bes'8.) bes'64( a' g' a') c''16( bes') a'( g' f' e') | % p12_s3_b2
  << { d'16( f' f'8~) f'16( f' g' f' f' e' d' e') } \\ { s4 c'4 bes4 } >> | % p12_s3_b3
  <a e'>4( <bes d'>8) r8 r4 \clef bass | % p12_s3_b4
  f8.\mf( ees32 d c8) r16. bes32\p f'8.( d'32 bes) | % p12_s4_b1
  f'16.( d'32 bes8) \clef treble d''8.( bes'32 g'!) r4 \clef bass | % p12_s4_b2
  f8.\mf( ees32 d c!8) r16. b!32\p f'8.( d'32 b) | % p12_s4_b3
  f'16.( d'32 b8) \clef treble d''8.( b'!32 gis'!) r4 \clef bass | % p12_s4_b4
  a8.\mf( g!32 f eis8) r16. cis'!32\p g'8.( e'!32 c'!) | % p12_s5_b1
  \clef treble g'8.( e'32 c') e''8.( c''32 a') r4 | % p12_s5_b2
  a'8.( g'32 e') g''8.( e''32 c'') r4 \bar "||" % p12_s5_b3
  \key c \major \tempo "Più allegro." c''32\f_\markup { \italic legato }[ bes'' g'' bes''] c''[ bes'' g'' bes''] b'[ bes'' f'' bes''] b'[ bes'' f'' bes''] a'[ bes'' e''! bes''] a'[ bes'' e'' bes''] | % p12_s6_b1
  g'32[ bes'' d'' bes''] g'[ bes'' d'' bes''] g'[ bes'' e''! bes''] g'[ bes'' e'' bes''] g'[ bes'' f'' bes''] g'[ bes'' f'' bes''] | % p12_s6_b2

  % ===== PDF Page 13 (printed p. 9) =====
  c''32 aes'' g'' aes'' c'' aes'' g'' aes'' c'' aes'' f'' aes'' c'' aes'' f'' aes'' c'' aes'' ees'' aes'' c'' aes'' d'' aes'' | % p13_s1_b1
  bes'32 aes'' ees'' aes'' bes' aes'' d'' aes'' bes' aes'' c'' aes'' bes' aes'' c'' aes'' bes' aes'' ees'' aes'' bes' aes'' f'' aes'' | % p13_s1_b2
  bes'32 ges'' f'' ges'' bes' ges'' f'' ges'' bes' ges'' ees'' ges'' bes' ges'' ees'' ges'' bes' ges'' des'' ges'' bes' ges'' c'' ges'' | % p13_s2_b1
  aes'32 ges'' des'' ges'' aes' ges'' des'' ges'' aes' ges'' c'' ges'' aes' ges'' c'' ges'' aes' ges'' des'' ges'' aes' ges'' ees'' ges'' | % p13_s2_b2
  aes'32 f'' ees'' f'' aes' f'' des'' f'' bes' ees'' des'' ees'' aes' ees'' des'' ees'' f' des'' c'' des'' f' des'' c'' des'' | % p13_s3_b1
  f'32 des'' c'' des'' f' des'' aes' des'' ges' des'' bes' des'' ges' des'' bes' des'' des' des'' aes' des'' des' des'' aes' des'' | % p13_s3_b2
  des'32 bes' aes' bes' des' bes' ges' bes' ees' aes' ges' aes' ees' aes' ges' aes' ces' aes' f' aes' ces' aes' f' aes' | % p13_s4_b1
  ces'32 aes' f' aes' ces' aes' f' aes' ces' ges' ees' ges' ces' ges' ees' ges' aes f' des' f' aes f' des' f' \clef bass | % p13_s4_b2
  aes32 f' bes f' aes f' bes f' ges ees' bes ees' ges ees' bes ees' f des' bes des' f des' bes des' | % p13_s5_b1
  f32 ees' aes ees' f ees' aes ees' ees c' g c' ees c' g c' des bes f bes des bes f bes | % p13_s5_b2
  ees32 bes g bes ees bes g bes c aes ees aes c aes ees aes bes, g des g bes, g des g | % p13_s6_b1
  c16( aes ees c aes, ees c aes, ees, c aes, ees, | % p13_s6_b2
  c,16 aes, ees, c aes, ees c aes ees c' aes ees' \clef treble | % p13_s6_b3

  % ===== PDF Page 14 (printed p. 10) =====
  c'16 aes' ees' c'' aes' ees'' c'' aes'' ees'' c''' aes'' ees''' | % p14_s1_b1
  e'''4) r16 bes''( des''') g''( bes'') e''( g'') des''( | % p14_s1_b2
  e''16) bes'( des'') g'( bes'8) <e' bes' des''>8-.[ <e' bes' des''>-. <f' bes' des''>-.] | % p14_s1_b3
  <g' bes' c''>4 r4 r4 | % p14_s1_b4
  r4 r8 <g' des'' e''>8-.[ <aes' c'' f''>-. <bes' e'' g''>-.] | % p14_s2_b1
  <c'' f'' aes''>4 r16 aes( f') c'( aes') f'( c'') aes'( | % p14_s2_b2
  f''16) c''( aes'') f''( c'''8) <f' aes' c''>8-.[ <f' aes' c''>-. <g' c''>-.] | % p14_s2_b3
  <fis' a'! c'' d''>4 r4 r4 | % p14_s2_b4
  r4 r8 <a' ees'' fis''>8-.[ <bes' d'' g''>-. <c'' fis'' a''>-.] | % p14_s3_b1
  <d'' g'' bes''>4 r16 g'( ees'') bes'( g'') ees''( bes'' g'' | % p14_s3_b2
  bes''4) r16 f'( d'') bes'( f'') d''( bes'') f''( | % p14_s3_b3
  d'''4) r16 d'''( f''') b''( d''') aes''( b'') f''( | % p14_s3_b4
  aes''16) d''( f'') b'( d'') aes'( b') f'( aes'8) \clef bass <d f aes b>8 | % p14_s4_b1
  << { aes4~ aes8 } \\ { <d f>4. } >> <d f c'>8-.[ <d f c'>-. <d f c'>-.] | % p14_s4_b2
  << { c'4( b!8) } \\ { <d f>4. } >> <fis c' ees'>8-.[ <fis c' ees'>-. <fis c' ees'>-.] | % p14_s4_b3
  <fis ees'>4( <g d'>8) \clef treble <g c' g'>8-.[ <g c' g'>-. <g c' g'>-.] | % p14_s4_b4
  << { g'4( f'8) } \\ { <g c'>4 <g b!>8 } >> <ees' f' aes'>8-.[ <ees' f' aes'>-. <ees' f' aes'>-.] | % p14_s5_b1
  << { aes'4( g'8) } \\ { <d' f'>4. } >> \once \override TextScript.padding = #1.5 <a'! c''>8-._\markup { \italic dim. }[ <a' c''>-. <a' c''>-.] | % p14_s5_b2
  <c'' e''>4 r8 <d'' b''>8-.[ <d'' b''>-. <d'' b''>-.] | % p14_s5_b3
  <f'' d'''>4_\pp r8 <a'' c'''>8-.[ <a'' c'''>-. <a'' c'''>-.] | % p14_s5_b4
  <c''' e'''>4 r4 r4\fermata \time 4/4 \bar "||" % p14_s5_b5
  \tempo "Tempo primo" c'4.\f( ees'8\p fis' g' aes' c' | % p14_s6_b1
  b8) r8 <c'' ees''>8( <b' d''>16) r16 <c'' fis''>8\pp( <b' g''>16) r16 r4 | % p14_s6_b2
  bes4.\f( b!8\p c'8 \grace { des'32[ c' b!] } c'16[ d'] ees'8 c' | % p14_s6_b3
  a8) r8 <aes' des''>8( <g' bes'>16) r16 <c'' d''!>8\pp( <a' ees''>16) r16 r4 | % p14_s6_b4

  % ===== PDF Page 15 (printed p. 11) =====
  ees'4.\fp ees'''8( bes'' g'' ees'' bes') | % p15_s1_b1
  <a c' ees'>4.\fp c'''8( a'' fis'' ees'' c'') | % p15_s1_b2
  r16 <c' ees'>-. <c' ees'>-. <c' ees'>-. r16 <c' ees'> <c' ees'> <c' ees'> r16 <c' d'> <c' d'> <c' d'> r16 <b d'> <b d'> <b d'> | % p15_s2_b1
  c'16 g' g' g' <f' g'> <f' g'> <f' g'> <f' g'> <ees' g'> <ees' g'> <ees' g'> <ees' g'> <f' g'> <f' g'> <f' g'> <f' g'> | % p15_s2_b2
  <ees' g'>16\f_\markup { \italic p } <f' g'> <f' g'> <f' g'> <ees' g'>\f_\markup { \italic p } <f' g'> <f' g'> <f' g'> <ees' g'>\f <d'! d''> <f' d''> <ees' g' c''> <f' aes' c''> <g' bes' c''> <f' aes' c''> <g' bes' c''> | % p15_s3_b1
  <f' aes' c''>8(\p <g' bes'>32 <f' aes'> <ees' g'> <d' f'> <c' ees'>8 <b! d'> c'16) r16 r8 r4 | % p15_s3_b2
  r4 r16 g''32( a'' b'' c''' d''' b'' c'''4) r16 g''32( a'' b'' c''' d''' b'' | % p15_s4_b1
  c'''16)\f g''32(\p a'' b'' c''' d''' b'' c'''16)\f g''32(\p a'' b'' c''' d''' b'' c'''16)\f <c'' g'' bes'' c'''>16 <c'' g'' bes'' c'''> <c'' g'' bes'' c'''> <c'' f'' aes'' c'''> <c'' g'' bes'' c'''> <c'' g'' bes'' c'''> <c'' g'' bes'' c'''> | % p15_s4_b2
  <c'' f'' aes'' c'''>8(\p <g'' bes''>32 <f'' aes''> <ees'' g''> <d'' f''> <c'' ees''>8 <b'! d''> c''4)\< c''8( c'' | % p15_s5_b1
  c''8)\!\f \grace { d''32 c'' b'! } c''16 d'' ees''8\> <f' b'!> <ees' c''>4\!\p\< \clef bass c'8( c' | % p15_s5_b2
  c'8)\f \grace { d'32 c' b } c'16 d' ees'8\> <f b> <ees c'>8\! r8 <c e>8( <b, d> | % p15_s5_b3
  c8~)\f( c32 d64 ees f g a b \clef treble c'32 d'64 ees' f' g' a' b' c''32 d''64 ees'' f'' g'' a'' b'' c'''4) r4 \bar "|." % p15_s6_b1
}

lh = {
  \clef bass
  \key c \major
  \time 4/4
  \override Score.TimeSignature.style = #'C
  \override DynamicTextSpanner.style = #'dashed-line
  \override TextSpanner.style = #'dashed-line

  % ===== PDF Page 6 (printed p. 2) =====
  <c, c>4.\sustainOn( <ees, ees>8\sustainOff <fis, fis> <g, g> <aes, aes> <c, c> | % p06_s1_b1 (m.1)
  <b,, b,>8) r8 \clef treble fis'8( g'16) r16 aes'8( g'16) r16 r4 \clef bass | % p06_s1_b2 (m.2)
  <bes,, bes,>4.\sustainOn( <des, des>8\sustainOff <e,! e!>8. <f, f>16 <g, g>8 <bes,, bes,> | % p06_s1_b3 (m.3)
  <a,, a,>8) r8 \clef treble e'!8( f'16) r16 bes'8( a'16) r16 r4 \clef bass | % p06_s2_b1 (m.4)
  <aes,, aes,>4.\sustainOn( <c, c>8\sustainOff <des, des> <f, f> <aes, aes>) r8 | % p06_s2_b2 (m.5)
  aes,16\sustainOn ges ees ges aes,\sustainOff ges ees ges aes, ges ees ges aes, ges ees ges | % p06_s2_b3 (m.6)
  aes,16\sustainOn f des f aes,\sustainOff f des f aes, f des f aes, f des f | % p06_s3_b1 (m.7)
  a,!16\sustainOn ges ees ges a,\sustainOff ges ees ges a, ges ees ges a, ges ees ges | % p06_s3_b2 (m.8)
  bes,16\sustainOn ges ees ges bes,\sustainOff ges ees ges bes, ges ees ges bes, ges ees ges | % p06_s4_b1 (m.9)
  b,!4.\sustainOn( dis8\sustainOff fis gis b b,) | % p06_s4_b2 (m.10)
  <ais,, ais,>4.\sustainOn cis8\sustainOff( fis gis cis' ais,) | % p06_s5_b1 (m.11)
  <a,, a,>4.\sustainOn cis8\sustainOff( e gis a a,) | % p06_s5_b2 (m.12)

  % ===== PDF Page 7 (printed p. 3) =====
  <aes,, aes,>4.\sustainOn c!8\sustainOff( f! g aes aes,) | % p07_s1_b1 (m.13)
  <g,, g,>4.\sustainOn b,8\sustainOff( d fis g g,) | % p07_s1_b2 (m.14)
  <aes,, aes,>4.\sustainOn bes,8\sustainOff( des ees ges aes,) | % p07_s2_b1 (m.15)
  << { fis2 g2 } \\ { e4.( dis8) cis4.( b,8) } \\ { fis,2 fis,2 } >> | % p07_s2_b2 (m.16)
  << { fis2 g2 } \\ { e4.( d!8) cis4.( b,8) } \\ { fis,2 fis,2 } >> | % p07_s3_b1 (m.17)
  <g, g>4 r4 r4 r16 d,32( e, fis, g, a, fis,) | % p07_s3_b2 (m.18)
  << { r4 r16 d,32( e, fis, g, a, fis,) g,16 d,32( e, f,! g, a, f,) g,16 d,32( e, f, g, a, f,) } \\ { g,2 s2 } >> | % p07_s4_b1 (m.19)
  g,4 r4 r2 | % p07_s4_b2 (m.20)
  << { r4 r16 b32( ais b cis' d' cis') d'16-. c'-. b-. a-. g!16( a ais b) } \\ { g1 } >> | % p07_s5_b1 (m.21)
  <fis cis'>8 r8 <b,, b,>8 <c, c> <dis, dis>8 r8 << { a16.( c'!32 a16. c'32) } \\ { dis4 } >> | % p07_s5_b2 (m.22)
  <fis cis'>8 r8 r4 r4 <dis, dis fis b>16 b b,, b, | % p07_s6_b1 (m.23)
  <fis, fis>8 r8 <dis, dis fis b>16 b b,, b, <fis, fis>8 r8 <dis, dis fis b>16 b b,, b, | % p07_s6_b2 (m.24)
  <fis, fis>8 r8 <fis, fis>8 r8 <fis, fis>4 r4 | % p07_s6_b3 (m.25)

  % ===== PDF Page 8 (printed p. 4) =====
  \bar ".|:" << { s2 g16 cis' e cis' e cis' fis d' } \\ { d16(\p a! fis a d a fis a d2) } >> | % p08_s1_b1
  << { g16( e g e gis b a e) g8 <cis e>-. } \\ { g,4 a, a,8 a, } >> r4 \clef treble | % p08_s1_b2
  << { s2 g'16 cis'' e' cis'' e' cis'' fis' d'' } \\ { d'16( a' fis' a' d' a' fis' a' d'2) } >> | % p08_s2_b1
  << { g16( e' c' e') a16( cis' e' d') } \\ { s4 a4 } >> <a cis' fis'>8 r8 r4 \bar ":|." % p08_s2_b2
  <fis' a'>8 r8 r4 \bar ".|:" % p08_s3_b1
  <cis' a'>16-. <cis' a'>-. r8 <d' a'>16-. <d' a'>-. r8 <a a'>16-. <a a'>-. r8 r4 \clef bass | % p08_s3_b2
  <cis a>16-. <cis a>-. r8 <d a>16-. <d a>-. r8 <a, a>16-. <a, a>-. r8 r4 \clef treble | % p08_s4_b1
  << { s2 g'16 cis'' e' cis'' e' cis'' fis' d'' } \\ { d'16( a' fis' a' d' a' fis' a' d'2) } >> | % p08_s4_b2
  << { a16( f' d' f' a cis' g' f') } \\ { s2 } >> <a cis' e'>8 r8 r4 \clef bass | % p08_s5_b1
  << { s2 g16 cis' e cis' e cis' fis d' } \\ { d16( a fis a d a fis a d2) } >> | % p08_s5_b2
  << { a16( f a f gis b a b) } \\ { d4 e } >> <d fis>8 r8 r4 \bar ":|." % p08_s6_b1
  d16( a fis a d a fis a) <e g cis'>8 <e g cis'> r4 | % p08_s6_b2
  <b, f b!>8 <b, e gis> r4 \clef treble | % p08_s6_b3
  <dis' fis'>8 <d' g' b'> r4\fermata \clef bass | % p08_s6_b4

  % ===== PDF Page 9 (printed p. 5) =====
  <e, e>2.(\f <f,! f!>4) | % p09_s1_b1
  <e, e>2.( <f, f>4) | % p09_s1_b2
  <e, e>2.\sustainOn <f, f>4\sustainOff | % p09_s1_b3
  <e, e>4\sustainOn <f, f>4\sustainOff <e, e>4\sustainOn <f, f>4\sustainOff | % p09_s1_b4
  <e, e>4.\sustainOn <f, f>8\sustainOff <e, e>4.\sustainOn <f, f>8\sustainOff | % p09_s2_b1
  <f, f>4 r4 r2 | % p09_s2_b2
  <f, f>4 r4 r4 r8. \clef treble <c' e'>16( | % p09_s2_b3
  <d' f'>4 <c' e'> <d' f'> <c' e'>) | % p09_s2_b4
  <b e'>4-. <a e'>-. r2 \clef bass | % p09_s3_b1
  <d, d>2.(\f <ees, ees>4) | % p09_s3_b2
  <d, d>2.( <ees, ees>4) | % p09_s3_b3
  <d, d>2.\sustainOn <ees, ees>4\sustainOff | % p09_s3_b4
  <d, d>4\sustainOn <ees, ees>4\sustainOff <d, d>4\sustainOn <ees, ees>4\sustainOff | % p09_s3_b5
  <d, d>4.\sustainOn <ees, ees>8\sustainOff <d, d>4.\sustainOn <ees, ees>8\sustainOff | % p09_s4_b1
  <e, e>4 r4 r2 | % p09_s4_b2
  <e, e>4 r4 r4 r8. <bes des'>16( | % p09_s4_b3
  <bes des'>4 <aes c'> <bes des'> <aes c'>) | % p09_s4_b4
  <a d'>4-. <g d'>-. r2 | % p09_s5_b1
  <bes c'>4-. <a c'>-. r2 | % p09_s5_b2
  <d c'>4-. <c c'>-. r2 | % p09_s5_b3
  f8(\p\sustainOn a c' a f a c' a) | % p09_s5_b4
  e8(\sustainOn bes c' bes e bes c' bes) | % p09_s5_b5
  f8(\sustainOn a c' a f a c' a) | % p09_s5_b6
  g8(\sustainOn bes c' bes g\sustainOn bes c' bes) | % p09_s6_b1
  f8(\sustainOn a c' a f a c' a) | % p09_s6_b2
  e8(\sustainOn bes c' bes e\sustainOn bes c' bes) | % p09_s6_b3
  f8(\sustainOn bes c' bes f bes c' bes) | % p09_s6_b4
  g8(\sustainOn bes c' bes g\sustainOn bes c' bes) | % p09_s6_b5

  % ===== PDF Page 10 (printed p. 6) =====
  f8(\sustainOn aes c' aes f aes c' aes) | % p10_s1_b1
  ees8(\sustainOn ges bes ges f aes bes aes) | % p10_s1_b2
  ees8(\sustainOn g bes g ees g bes g) | % p10_s1_b3
  c8(\sustainOn ges bes ges c ges bes ges) | % p10_s1_b4
  des8(\sustainOn f aes f ces\sustainOn f aes f) | % p10_s1_b5
  bes,8(\sustainOn f aes f bes, f aes f) | % p10_s2_b1
  bes,8(\sustainOn ees ges ees beses,\sustainOn ees ges ees) | % p10_s2_b2
  aes,8(\sustainOn ees ges ees aes, ees ges ees) | % p10_s2_b3
  gis,8(\sustainOn cis e! cis g,!\sustainOn c e c) | % p10_s2_b4
  <fis, fis>2.\sustainOff <f,! f!>4 | % p10_s3_b1
  <e, e>2. <ees, ees>4 | % p10_s3_b2
  <d, d>2. <des, des>4 | % p10_s3_b3
  <c, c>2 <b,,! b,!>2 | % p10_s4_b1
  <a,, a,>2 <g,, g,>2 | % p10_s4_b2
  <fis,, fis,>1~\sustainOn | % p10_s4_b3
  <fis,, fis,>1~ | % p10_s4_b4
  <fis,, fis,>4 r4 r2 | % p10_s5_b1
  r2 r4 r4\sustainOff | % p10_s5_b2
  f,,!2\fermata\sustainOn r2 | % p10_s5_b3
  s16*10 <f a c' ees'>2\sustainOff s1 | % p10_s6_b1
  <f, a, c>2 s4 a16 g f e! ees d c bes, <a, a> <g, g> <f, f> <e,! e!> | \set Timing.measureLength = #1 % p10_s6_b2

  % ===== PDF Page 11 (printed p. 7) =====
  \cadenzaOn \newSpacingSection \override Score.SpacingSpanner.packed-spacing = ##t \set fontSize = #-3 <f,, a,, c, ees, ees~>2\fermata \once \override Beam.positions = #'(4 . 7) ees64[ f ees d ees e f fis g aes a bes b c' cis' \change Staff = "rh" d' ees' e' f' fis' g' aes' a' bes' b' c'' cis'' d'' ees'' e'' f'' fis'' g'' aes'' a'' bes'' b'' c''' cis''' d'''] ees'''8\staccato_\dim( c'''!\staccato a''\staccato f''!\staccato) e''!4\fermata ees''4\fermata\! \unset fontSize \newSpacingSection \revert Score.SpacingSpanner.packed-spacing \change Staff = "lh" \cadenzaOff \bar "||" \break % cad_p11_s1
  \key bes \major \time 3/4 <bes d'>4~ <bes d'>8 r8 r4 | % p11_s2_b1
  <c' f'>4~ <c' f'>8 r8 <ees ees'>4~ | % p11_s2_b2
  <ees ees'>8\staccato <b, b>8\staccato r8 c8( d8 ees8) | % p11_s2_b3
  << { c'4~ c'8 } \\ { f4~ f8 } >> r8 r4 | % p11_s2_b4
  c'8.( d'32 ees' f'8) r8 a8.( bes32 c') | % p11_s3_b1
  << { s4 r4 c'8( ees'8\tenuto) } \\ { d8.( ees32 f g2) } >> | % p11_s3_b2
  << { c'4 a8( c'8 bes8 g8) } \\ { f4 f4 f4 } >> | % p11_s3_b3
  << { a16( bes) bes8 } \\ { c4 } >> <c a>8 r8 r4 | % p11_s3_b4
  <bes, d f>4( <bes, d f>8) r8 r4 | % p11_s3_b5
  <ees bes>4~ <ees bes>8 r8 <ees, ees>4~ | % p11_s4_b1
  <ees, ees>8\staccato <b,,! b,!>8\staccato r8 c,8( d,8 ees,8) | % p11_s4_b2
  f,4( f,,8) r8 r4 | % p11_s4_b3
  bes,,8.( c,32 d, ees,8) r8 c,8.( d,32 ees,) | % p11_s4_b4
  << { bes,2 des4 } \\ { d,4( ees,4) e,!4 } >> | % p11_s5_b1
  << { e!4 } \\ { e,!4 } >> f,4 <f,, f,>4 | % p11_s5_b2
  << { g,8( a,8) <f, a,>4 } \\ { c,8 c,8 c,4 } >> r4 | % p11_s5_b3
  f16 f' f' f' f' f' f' f' f' f' f' f' | % p11_s5_b4
  f'16 f' f' f' f' f' f' f' f' f' f' f' | % p11_s6_b1
  f,16 f f f f f f f f f f f | % p11_s6_b2
  f16 f f f f f f f f8 r8 | % p11_s6_b3
  bes8.( c'32 d' ees'8) r8 r4 \clef treble | % p11_s6_b4

  % ===== PDF Page 12 (printed p. 8) =====
  << { g'2. } \\ { bes4 d'4 f'4 } >> | % p12_s1_b1
  <bes d'>8 r8 \clef bass <a f'>8 r8 << { <g bes>8 c'8 } \\ { e4 } >> | % p12_s1_b2
  << { <a c'>16( <bes d'> <bes d'>8) <a c'>4 } \\ { f4 f4 } >> r4 | % p12_s1_b3
  f16 f' f' f' f' f' f' f' f' f' f' f' | % p12_s1_b4
  f'16 f' f' f' f' f' f' f' f' f' f' f' | % p12_s2_b1
  f,16 f f f f f f f f f f f | % p12_s2_b2
  f16 f f f f f f f f8 r8 | % p12_s2_b3
  << { a4~ a8 } \\ { c8.( d32 ees f8) } >> r8 r4 | % p12_s3_b1
  << { c'2. } \\ { c4 d4 g4 } >> | % p12_s3_b2
  << { a8 r8 f4 ees4 } \\ { f8 r8 c2 } >> | % p12_s3_b3
  <fis, d>4( <g, c>8) r8 r4 | % p12_s3_b4
  << { g,4~ g,8 } \\ { c,8.( d,32 ees, f,8) } >> r8 r4 | % p12_s4_b1
  <d f>8 r8 <d' f'>8\staccato r8 r4 | % p12_s4_b2
  << { g,4~ g,8 } \\ { c,8.( d,32 ees, f,8) } >> r8 r4 | % p12_s4_b3
  <f a>8 r8 \clef treble <e'! g'>8 r8 r4 \clef bass | % p12_s4_b4
  << { d4~ d8 } \\ { d,8.( e,!32 f, g,8) } >> r8 r4 | % p12_s5_b1
  <f a>8 r8 \clef treble <e' g'>8 r8 r4 \clef bass | % p12_s5_b2
  <fis d'>8 r8 \clef treble <fis' d''>8 r8 r4 \clef bass \bar "||" % p12_s5_b3
  \key c \major <g, g>4\sustainOn r8\sustainOff g,32([ g fis g] a,[ g fis g] bes,[ aes g aes]) | % p12_s6_b1
  <c c'>4\sustainOn r8\sustainOff c,32([ c b,! c] d,[ d c d] e,[ e d e]) | % p12_s6_b2

  % ===== PDF Page 13 (printed p. 9) =====
  <f, f>4\sustainOn r8\sustainOff f,32( e d e g, f e f bes, aes g aes) | % p13_s1_b1
  <bes, bes>4\sustainOn r8\sustainOff bes,,32( aes, g, aes, c, bes, aes, bes, d, c bes, c) | % p13_s1_b2
  <ees, ees>4\sustainOn r8\sustainOff ees,32( d c d f, ees d ees aes, ges f ges) | % p13_s2_b1
  <aes, aes>4\sustainOn r8\sustainOff aes,,32( ges, f, ges, bes,, aes, ges, aes, c, bes, aes, bes,) | % p13_s2_b2
  <des, des>8\sustainOn r16\sustainOff \tuplet 3/2 { des32( ees f } g8) r16 \tuplet 3/2 { ees32( f g } a8) r16 \tuplet 3/2 { f32( g a } | % p13_s3_b1
  bes8) r16 \omit TupletBracket \tuplet 3/2 { bes,32( c des } ees8) r16 \tuplet 3/2 { ces32( des ees } f8) r16 \tuplet 3/2 { ces32( des ees } | % p13_s3_b2
  ges8) r16 \tuplet 3/2 { ges,32( aes, bes, } c8) r16 \tuplet 3/2 { aes,32( bes, c } d8) r16 \tuplet 3/2 { bes,32( c d } | % p13_s4_b1
  ees4)\sustainOn ees,4\sustainOff\sustainOn f,4\sustainOff\sustainOn | % p13_s4_b2
  bes,4\sustainOff\sustainOn ges,,4 g,,4\sustainOff\sustainOn | % p13_s5_b1
  << { aes,,2. } { s4\sustainOff\sustainOn s4\sustainOff\sustainOn s4\sustainOff\sustainOn } >> | % p13_s5_b2
  << { aes,,2. } { s4 s4\sustainOff\sustainOn s4\sustainOff\sustainOn } >> | % p13_s6_b1
  aes,,4\sustainOff\sustainOn r4 r4 | % p13_s6_b2
  R2. | % p13_s6_b3

  % ===== PDF Page 14 (printed p. 10) =====
  R2. | % p14_s1_b1
  <g bes des'>4\sustainOff r4\sustainOn r4 | % p14_s1_b2
  r4 r8\sustainOff <g, g>8-.[ <g, g>-. <f, f>-.] | % p14_s1_b3
  <e, e>4 r16 c( g) e bes(\sustainOn g) des'( bes \clef treble | % p14_s1_b4
  e'16) des'( g') e'( bes'8) \clef bass <bes, bes>8-.\sustainOff[ <aes, aes>-. <g, g>-.] | % p14_s2_b1
  <f, f>4 r4\sustainOn r4 | % p14_s2_b2
  r4 r8\sustainOff <f, f>8-.[ <f, f>-. <ees, ees>-.] | % p14_s2_b3
  <d, d>4 r16\sustainOn \clef treble a'( c'') fis'( a') ees'( fis') c'( \clef bass | % p14_s2_b4
  ees'16) a( c') fis( a8) <c c'>8-.\sustainOff[ <bes, bes>-. <a, a>-.] | % p14_s3_b1
  <g, g>4 r4\sustainOn r4 | % p14_s3_b2
  r8 <g bes d'>8\sustainOff\sustainOn <g bes d'>4 r4 | % p14_s3_b3
  r8 <g b f'>8\sustainOff\sustainOn <g b f'>4 r4 | % p14_s3_b4
  r4 r4 r8 <g,, g,>8\sustainOff | % p14_s4_b1
  <g,, g,>4.\sustainOn <aes,, aes,>8-.\sustainOff([ <aes,, aes,>-. <aes,, aes,>-.]) | % p14_s4_b2
  <f,, f,>4.\sustainOn <c, c>8-.\sustainOff([ <c, c>-. <c, c>-.]) | % p14_s4_b3
  <c, c>4(\sustainOn <b,,! b,!>8)\sustainOff <ees, ees>8-.([ <ees, ees>-. <ees, ees>-.]) | % p14_s4_b4
  <aes,, aes,>4(\sustainOn <g,, g,>8)\sustainOff <f,, f,>8-.([ <f,, f,>-. <f,, f,>-.]) | % p14_s5_b1
  <g,, g,>2\sustainOn r4\sustainOff | % p14_s5_b2
  r8 aes8( g4) r4 | % p14_s5_b3
  r8 \clef treble aes'8( g'4) r4 | % p14_s5_b4
  r8 aes''8( g''4) r4\fermata \clef bass \time 4/4 \bar "||" % p14_s5_b5
  \clef bass <c, c>4.\sustainOn( <ees, ees>8\sustainOff <fis, fis> <g, g> <aes, aes> <c, c> | % p14_s6_b1
  <b,, b,>8) r8 \clef treble fis'8( g'16) r16 aes'8( g'16) r16 r4 \clef bass | % p14_s6_b2
  <bes,, bes,>4.\sustainOn( <b,, b,>8\sustainOff <c, c>8. <des, des>16 <ees, ees>8 <a,, a,>8 | % p14_s6_b3
  <g,, g,>8) r8 \clef treble e'!8( fes'16) r16 aes'8( g'16) r16 r4 \clef bass | % p14_s6_b4

  % ===== PDF Page 15 (printed p. 11) =====
  g,16\sustainOn ees bes, ees g,\sustainOff ees bes, ees g, ees bes, ees g, ees bes, ees | % p15_s1_b1
  fis,16\sustainOn c a, c fis,\sustainOff c a, c fis, c a, c fis, c a, c | % p15_s1_b2
  g,8 r8 aes,8 r8 f,8 r8 g,8 r8 | % p15_s2_b1
  c,4 r16 g,32( a, b, c d b, c4) r16 g,32( a, b, c d b, | % p15_s2_b2
  c16) g,32( a, b, c d b, c16) g,32( a, b, c d b, c16) <bes, bes> <aes, aes> <g, g> <f, f> <e, e> <f, f> <e, e> | % p15_s3_b1
  <f, f>8( f g g, c16) \clef treble g'16 g' g' g' <fis' g'> g' <fis' g'> | % p15_s3_b2
  <fis' g'>16 <f' g'> <f' g'> <f' g'> <f' g'> <f' g'> <f' g'> <f' g'> <ees' g'> <ees' g'> <ees' g'> <ees' g'> <f' g'> <f' g'> <f' g'> <f' g'> | % p15_s4_b1
  <ees' g'>16 <f' g'> <f' g'> <f' g'> <ees' g'> <f' g'> <f' g'> <f' g'> <ees' g'>16 \clef bass c32( d e! f g e f16) c32( d e f g e) | % p15_s4_b2
  << { \voiceOne s2 r16 a!16( b c' des' d'! e' fis') } \\ { \voiceTwo f8 f( g g) aes2 } >> \oneVoice | % p15_s5_b1
  <g f'>4\f g,4 << { \voiceOne r16 a,!16( b, c des d! e fis) } \\ { \voiceTwo aes,2 } >> \oneVoice | % p15_s5_b2
  <c c'>4 g,,4~ g,,8 r8 <g,, g,>8( f, | % p15_s5_b3
  <c, ees,>4) r4 <c ees g c'>4 r4 \bar "|." % p15_s6_b1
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
  \midi {
    \tempo 4 = 60
  }
}
