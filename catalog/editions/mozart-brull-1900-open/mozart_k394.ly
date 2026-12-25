\version "2.26.0"

% Source: Wikimedia Commons: File:Fantasien und Rondos - fur Pianoforte(1900) -- BY-NLB-br0000219474 -- 6344826.pdf
% Source URL: https://upload.wikimedia.org/wikipedia/commons/f/f7/Fantasien_und_Rondos_-_fur_Pianoforte%281900%29_--_BY-NLB-br0000219474_--_6344826.pdf
% Source SHA-256: bd4c37dec8304ffaf99bee77a98f41aab35934bbafc7a051b55dfd3b3f3dc459

\header {
  title = "Fantasia and Fugue in C major, K. 394"
  composer = "Wolfgang Amadeus Mozart (1756–1791)"
  editor = "Ignaz Brüll (1846–1907)"
  publisher = "Universal Edition, U.E. 238, Wien–Leipzig, 1900"
  copyright = "Public Domain (composer d. 1791, editor d. 1907, pub. 1900)"
  source = "Wikimedia Commons: Fantasien und Rondos (1900), U.E. 238; PDF pp. 26–33 (printed pp. 22–29); SHA-256 bd4c37dec8304ffaf99bee77a98f41aab35934bbafc7a051b55dfd3b3f3dc459"
  sourceUrl = "https://upload.wikimedia.org/wikipedia/commons/f/f7/Fantasien_und_Rondos_-_fur_Pianoforte%281900%29_--_BY-NLB-br0000219474_--_6344826.pdf"
  tagline = ##f
}

\paper {
  indent = 12\mm
  line-width = 185\mm
  ragged-last-bottom = ##f
  system-system-spacing.basic-distance = #10
  markup-system-spacing.basic-distance = #9
  #(set-paper-size "a4")
}

rh = {
  \clef treble
  \key c \major
  \time 4/4
  \override Score.TimeSignature.style = #'C
  \override DynamicTextSpanner.style = #'dashed-line
  \override TextSpanner.style = #'dashed-line

  % ===== PDF Page 26 (printed p. 22) =====
  \tempo "Adagio." c'4\f( e'8 g' c''8.\trill b'32 c'' e''8 g''8 | % p26_s1_b1
  bes''8)\p( e'' f'' a'' fis''8. g''16 g''8) r8 | % p26_s1_b2
  g4\f( c'8 d' g'8.\trill fis'32 g' b'8 d''8 | % p26_s1_b3
  << { \voiceOne f''8)\p f''4 <d'' f''>8 <d'' f''>8.( <a' cis''>16 <c''! e''>8) r8 } \new Voice { \voiceTwo r8 b'8( c''8 aes'8) s2 } >> \oneVoice | % p26_s1_b4
  r16\f a''16( e'' g'' f'' cis'' e'' d'') r16 g''16( d'' f'' e'' b' d'' c'') | % p26_s2_b1
  <a' c'' ees'' fis''>8 r8 <c'' ees'' fis'' a''>8 r8 <ees'' fis'' a'' c'''>8 r16 ees''16 d'' c'' b' c'' | % p26_s2_b2
  << { \voiceOne b'16 g''16 r16 c''16( b' a' g' a' g' g'' g' g'~ g'8.~ g'16~ } \new Voice { \voiceTwo s4 s4 r8 r16 ees'16( d' c' b c') } >> \oneVoice | % p26_s2_b3
  << { \voiceOne g'16 g'' g' g'~ g'4~ g'8) r8 g'8 r8 } \new Voice { \voiceTwo c'8 r16 c'16( c' b a b a8) r8 a8 r8 } >> \oneVoice \bar "||" % p26_s3_b1
  \tempo "Andante." \tuplet 3/2 8 { <cis' e' g'>16\f <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 } | % p26_s3_b2
  \tuplet 3/2 8 { <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 <cis' e' g'>16 } | % p26_s4_b1
  \tuplet 3/2 8 { <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 } | % p26_s4_b2
  \tuplet 3/2 8 { <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 <a d' f'>16 } | % p26_s5_b1
  \clef bass \tuplet 3/2 8 { <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 } | % p26_s5_b2
  \tuplet 3/2 8 { <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 <gis b d'>16 } | % p26_s6_b1
  <e a c'>8 r16 \clef treble a'32 b' \tuplet 3/2 8 { c''16-. b'-. d''-. c''-. f''-. e''-. a''-. gis''-. b''-. a''-. c'''-. b''-. a''-. g''!-. f''-. e''-. d''-. c''-. } | % p26_s6_b2
  <cis'' bes''>8 r16 cis''32 d'' \tuplet 3/2 8 { e''16-. d''-. f''-. e''-. g''-. f''-. a''-. g''-. bes''-. a''-. g''-. f''-. e''-. d''-. c''-. a''( g'') d''-. } | % p26_s7_b1
  <d'' f'''>8 r16 f'32 g' \tuplet 3/2 8 { a'16-. g'-. bes'-. a'-. d''-. cis''-. e''-. d''-. f''-. e''-. g''-. f''-. a''-. g''-. f''-. e''-. d''-. c''!-. } | % p26_s7_b2

  % ===== PDF Page 27 (printed p. 23) =====
  <b' aes''>8 r16 b'32 c'' \tuplet 3/2 8 { d''16-. c''-. ees''-. d''-. f''-. d''-. g''-. f''-. aes''-. g''-. f''-. ees''-. d''-. c''-. b'-. g''( f'') c''-. } | % p27_s1_b1
  <c'' c'''>8 r8 r4 r2 | % p27_s1_b2
  <ees'' f'' c'''>8 r16 a32 c' \tuplet 3/2 8 { f'16 c' a' f' c'' a' ees'' c'' a' c'' a' ees' a' f' c' f' c' a } | % p27_s2_b1
  s4 \tuplet 3/2 8 { c'16 \change Staff = "lh" f16 \change Staff = "rh" ges' e' bes g' f' bes a' g' bes bes' a' e' bes' b'! f' c'' } | % p27_s2_b2
  \tuplet 3/2 8 { aes'16( f' c'' g' f' c'' a' f' des'' c'' a' ees'' d'' bes' f'' ees'' c'' aes'' g'' e''! bes'' a''! f'' c''') } | % p27_s3_b1
  <bes' bes''>8 <bes' bes''> <bes' bes''> <bes' bes''> <bes' bes''> <bes' bes''> <bes' bes''> <bes' bes''> | % p27_s3_b2
  \tuplet 3/2 8 { des''16( ees''' des''' c''' bes'' aes'' g'' f'' ees'' des'' c'' bes' aes' g' f' ees' des' c' bes aes g f ees f) } | % p27_s4_b1
  <c'' c'''>8 <c'' c'''> <c'' c'''> <c'' c'''> <c'' c'''> <c'' c'''> <c'' c'''> <c'' c'''> | % p27_s4_b2
  \tuplet 3/2 8 { d''16( f''' e'''! d''' c''' bes'' a'' g'' f'' e''! d'' c'' bes' a' g' f' e' d' c' bes a g f g) } | % p27_s5_b1
  <d'' d'''>8 <d'' d'''> <d'' d'''> <d'' d'''> <d'' d'''> <d'' d'''> <d'' d'''> <d'' d'''> | % p27_s5_b2
  << { \voiceOne r8_\markup { \italic "legato" } c'''8( des''' c''' cis'''8) r8 r4 } \new Voice { \voiceTwo \tuplet 3/2 8 { d''16 bes' g' d'' bes' g' ees'' bes' g' d'' bes' g' cis'' a' e'! cis'' a' e' cis'' a' e' cis'' a' e' } } >> \oneVoice | % p27_s6_b1
  << { \voiceOne r8 c'''8( des''' c''' b''8) r8 r4 } \new Voice { \voiceTwo \tuplet 3/2 8 { d''16 a' fis' c''! aes' f'! des'' aes' f' c'' aes' f' b'! g' d'! b' g' d' b' g' d' b' g' d' } } >> \oneVoice | % p27_s6_b2
  << { \voiceOne r8 bes''8( ces''' bes'' a''8) r8 r4 } \new Voice { \voiceTwo \tuplet 3/2 8 { c''16 g' e'! bes' ges' ees' ces'' ges' ees' bes' ges' ees' a'! f' c'! a' f' c' a' f' c' a' f' c' } } >> \oneVoice | % p27_s7_b1
  bes'8 \tuplet 3/2 { r16 des'16( f' } bes'8) \tuplet 3/2 { r16 des''16( f'' } bes''8) \tuplet 3/2 { r16 f'''16( des''' } \tuplet 3/2 { bes''16 f'' des'' } \tuplet 3/2 { f''16 des'' bes') } | % p27_s7_b2

  % ===== PDF Page 28 (printed p. 24) =====
  aes'8 \tuplet 3/2 { r16 c'( f' } aes'8) \tuplet 3/2 { r16 c''( f'' } aes''8) \tuplet 3/2 { r16 f'''( c''' } \tuplet 3/2 { aes''16 f'' d'' } \tuplet 3/2 { f''16 d'' b') } | % p28_s1_b1
  \tuplet 3/2 { r16 g'( b' } \tuplet 3/2 { d''16 g'' g'~) } \tuplet 3/2 { g'16( aes' aes''\sf~) } \tuplet 3/2 { aes''16( g'' fis'') } \tuplet 3/2 { r16 g'( b' } \tuplet 3/2 { d''16 g'' g'~) } \tuplet 3/2 { g'16( a' a''\sf~) } \tuplet 3/2 { a''16( g'' fis'') } | % p28_s1_b2
  \tuplet 3/2 { r16 g'( b' } \tuplet 3/2 { d''16 g'' g') } \tuplet 3/2 { r16 g'( bes' } \tuplet 3/2 { d''16 g'' g') } <cis'' e'' g''>4 b'8.( g''16) || % p28_s2_b1
  \time 2/4 \grace { fis''32([ g'' a'']) } g''8[( f''!]) b'!8[( fis']) \time 4/4 || % p28_s2_b2
  <b' d'' f''>4 a'8.( f''16) \grace { e''32([ f'' g'']) } f''8[( e'']) bes'8[( e'8]) | % p28_s3_b1
  d''8[( gis'8]) d''8[( gis'8]) e''8[( ais'8]) \tuplet 3/2 { r16 b'( dis'' } \tuplet 3/2 { fis''16 a'' b') } | % p28_s3_b2
  \tuplet 3/2 { r16 c''( b'') } \tuplet 3/2 { r16 a''( c'') } \tuplet 3/2 { r16 b'( d'' } \tuplet 3/2 { fis''16 g'' b') } \tuplet 3/2 { r16 a'( g'') } \tuplet 3/2 { r16 fis''( a') } \tuplet 3/2 { r16 g'( b' } \tuplet 3/2 { dis''16 e'' g') } | % p28_s4_b1
  \tuplet 3/2 { r16 f'( e'') } \tuplet 3/2 { r16 d''( f') } \tuplet 3/2 { r16 e'( g' } \tuplet 3/2 { b'16 c'' e') } \tuplet 3/2 { r16 e'( c'') } \tuplet 3/2 { r16 b'( e') } \tuplet 3/2 { r16 c'( e' } \tuplet 3/2 { gis'16 a' c') } | % p28_s4_b2
  \tuplet 3/2 { r16 bes( a') } \tuplet 3/2 { r16 g'( b) } \tuplet 3/2 { r16 a( g') } \tuplet 3/2 { r16 f'( b) } \tuplet 3/2 { gis16( a d' } \tuplet 3/2 { f'16 e' d') } \tuplet 3/2 { c'16( e' a' } \tuplet 3/2 { c''16 b' a') } | % p28_s5_b1
  \tuplet 3/2 { gis'16( b' d'' } \tuplet 3/2 { f''16 e'' d'') } \tuplet 3/2 { c''16( e'' a'' } \tuplet 3/2 { c'''16 b'' a'') } \tuplet 3/2 { gis''16( a'' gis'' } \tuplet 3/2 { f''16 e'' d'') } \tuplet 3/2 { c''16( e'' d'' } \tuplet 3/2 { c''16 b' a') } | % p28_s5_b2
  \tuplet 3/2 { gis'16( a' gis' } \tuplet 3/2 { f'16 e' d') } \tuplet 3/2 { c'16( e' d' } \tuplet 3/2 { c'16 b a) } \tuplet 3/2 { e'16( f' e' } \tuplet 3/2 { d'16 c' b) } \tuplet 3/2 { e'16( f' e' } \tuplet 3/2 { d'16 c' a) } | % p28_s6_b1
  \tempo "Più adagio." bes8.\ff <d' f' bes'>16 <d' f' bes'>8. <e' g' bes' cis''>16 <e' g' bes' cis''>4 s4  % p28_s6_b2

  % ===== PDF Page 29 (printed p. 25) =====
  d'8. <f' a' d''>16 <f' a' d''>8. <fis' a' c'' dis''>16 <fis' a' c'' dis''>4 s4 | % p29_s1_b1
  e'8. <g' b' e''>16 <g' b' e''>8. <b' d'' f''>16 <b' d'' f''>2\fermata || % p29_s1_b2
  \cadenzaOn s32*57 \bar "" \break % p29_s2_b1
  s32*46 \bar "" \break % p29_s3_b1
  s32*44 \bar "" \break % p29_s4_b1
  s32*39 s4 s8*2 \bar "" \break % p29_s5_b1
  s32*18 s8*4 dis'4\fermata e'32([ f' fis' g' gis' a' ais' b' c'' cis'' d'' dis'' e'' f'' fis'' g'' gis'' a'' ais'' b'' c''' cis''' d''' dis''']) \cadenzaOff \bar "|" % p29_s6_b1

  % ===== PDF Page 30 (printed p. 26) =====
  \omit TupletNumber \omit TupletBracket \tempo "Tempo I." <e'' e'''>8[ <e'' e'''> <e'' e'''> <e'' e'''>] <e'' e'''>[ <e'' e'''> <e'' e'''> <e'' e'''>] | % p30_s1_b1
  \tuplet 3/2 8 { r16 a''( g''! f''! e'' d'' c'' b' a' g'! f' e' d' c' b] \change Staff = "lh" \voiceOne a[ g! f e d c b, c a,)] } \change Staff = "rh" \oneVoice | % p30_s1_b2
  <d'' d'''>8[ <d'' d'''> <d'' d'''> <d'' d'''>] <d'' d'''>[ <d'' d'''> <d'' d'''> <d'' d'''>] | % p30_s2_b1
  \tuplet 3/2 8 { r16 g''( f''! es'' d'' c'' bes' a' g' f'! es' d'] } \change Staff = "lh" \voiceOne \tuplet 4/2 { c'16[ bes a g] } \tuplet 3/2 8 { f!16[ es d c bes, a, a, bes, g,)] } \change Staff = "rh" \oneVoice | % p30_s2_b2
  <c'' c'''>8[ <c'' c'''> <c'' c'''> <c'' c'''>] <c'' c'''>[ <c'' c'''> <c'' c'''> <c'' c'''>] | % p30_s3_b1
  \tuplet 3/2 8 { r16 f'( aes' c'' f'' aes'' c'''^> bes'' aes'' g'' f'' es'') d''!( f'' d'' bes' d'' f'' bes''_> aes'' g'' f'' es'' d'') } | % p30_s3_b2
  \tuplet 3/2 8 { c''16( es'' c'' aes' c'' es'' aes''_> g'' f'' es'' d'' c'') b'!( d'' b' g' b' d'' g''^> f'' es'' d'' c'' bes') } | % p30_s4_b1
  \tuplet 3/2 8 { aes'16( c'' aes' f' aes' c'' f''^> es'' d'' c'' bes' aes') g'( bes' g' es''^> g' es'' f' aes' f' d''_> f' d'') } | % p30_s4_b2
  \tuplet 3/2 8 { es'16( g' es' c''_> es' c'' d' f' d' bes'_> d' bes' c' es' c' aes'_> c' aes' bes d' bes g'_> bes g') } | % p30_s5_b1
  \tuplet 3/2 8 { aes16( c' aes f'_> aes f' g bes g es'_> g es') } r2 | % p30_s5_b2
  \change Staff = "lh" \voiceOne \tuplet 3/2 8 { b!16[( g d'] b[ \change Staff = "rh" \oneVoice g' d'] b'![ g' d''] b'[ g'' d''] es''[ g'' c''] es''[ g' c''] es'[ g' c'] es'[ g c']) } | % p30_s6_b1
  \change Staff = "lh" \voiceOne \tuplet 3/2 8 { b!16[( g d'] b[ \change Staff = "rh" \oneVoice g' d'] b'![ g' d''] b'[ g'' d''] es''[ g'' c''] fis''[ a'! c''] fis'[ a' c'] fis'[ a! c']) } | % p30_s6_b2
  \once \override Staff.TimeSignature.stencil = ##f \time 2/4 \tuplet 3/2 8 { b!16( d' g' a!_\markup { \italic "dim." } c' fis' b d' g' g c' e' } | % p30_s7_b1
  g'8-.)\p <a'! fis''>8[( <b'! g''> <a' fis''>] | % p30_s7_b2
  \once \override Staff.TimeSignature.stencil = ##f \time 7/8 <b' g''>8-.) <c' es' fis'>8[(\pp <b d' g'> <c' es' fis'> <b d' g'>)] r4\fermata \undo \omit TupletNumber \undo \omit TupletBracket \bar "||" \break % p30_s7_b3

  % ===== PDF Page 31 (printed p. 27) =====
  \clef treble \key c \major \time 4/4 \sectionLabel "Fuge." \tempo "Andante maestoso." R1 | % p31_s1_b1
  R1 | % p31_s1_b2
  R1 | % p31_s1_b3
  R1^\markup { \italic "sempre legato" } | % p31_s2_b1
  g'4. f'!8 e'8[ a' d' g'] | % p31_s2_b2
  c'8[ d'16 e'] f'8[ e'] d'[ e'16 f'] g'8[ e'] | % p31_s2_b3
  << { \voiceOne f'8.[ g'16] d'8.[ e'16] c'16[ d' e' f'~] f'[ gis' a' b'] } \new Voice { \voiceTwo s2 a16[ b c' b] s4 } >> \oneVoice | % p31_s3_b1
  << { \voiceOne c''16[ b'! a' g'] g'8[ gis'] a'[ g'!] fis'[ gis'16 a'] } \new Voice { \voiceTwo s2 c'8[ b] a[ b16 c'] } >> \oneVoice | % p31_s3_b2
  << { \voiceOne b'8[ a'] gis'[ a'16 b'] c''[ bes' a' cis''] d''[ c''! b'! dis''] } \new Voice { \voiceTwo d'8[ c'] b[ c'16 d'] e'[ cis' d' g'!] fis'[ es' d' a'] } >> \oneVoice | % p31_s3_b3
  << { \voiceOne e''16[ d''! c'' b'] a'4~ a'16[ cis'' dis'' e''] g''[ fis'' c'' d''] } \new Voice { \voiceTwo gis'8[ d'~] d'16[ e'! dis' dis'] cis'8[ eis'] a'[ fis'] } >> \oneVoice | % p31_s4_b1
  << { \voiceOne fis''16[ e'' d''! c''] e''[ d''! b' c''] d''[ c'' b' c''] d''[ e'' b' c''] } \new Voice { \voiceTwo b'8[ <g' b'>] a'[ <fis' a'>] g'[ <f' a'>] s8 <g' b'> } >> \oneVoice | % p31_s4_b2
  << { \voiceOne e''16[ dis'' c'' cis''] d''[ e'' c'' d''] e''4 r4 } \new Voice { \voiceTwo a'8[ g'~] g'16[ fis' a' f'] b'[ a' g' f'] g'[ a' fis' gis'] } >> \oneVoice | % p31_s4_b3
  << { \voiceOne e''4. d''8 c''8[ f'' b' e''] } \new Voice { \voiceTwo b'16[ a' f' gis'] a'[ gis' e' f'] g'!8[ a' e' g'!] } >> \oneVoice | % p31_s5_b1
  << { \voiceOne a'8[ b'16 c''] d''8[ c''] b'[ c''16 d''] e''8[ d''] } \new Voice { \voiceTwo c'8[ g'] r16[ a' f' g'] d'8[ a'] r16[ b' g' a'] } >> \oneVoice | % p31_s5_b2
  << { \voiceOne cis''8[ d''16 e''] f''8[ e''] d''16[ cis'' d'' e''] f''[ cis'' d'' e''] } \new Voice { \voiceTwo e'8[ a'] r4 a'4. g'8 } >> \oneVoice | % p31_s5_b3
  << { \voiceOne <f' a'>8[ <bes' d''> <e' g'> <a' c''>] f'4 r4 } \new Voice { \voiceTwo s2 d'8[ e'16 f'] g'8[ f'] } >> \oneVoice | % p31_s6_b1
  << { \voiceOne c''4. bes'8 a'8[ d'' g' c''] } \new Voice { \voiceTwo e'8[ f'16 g'] a'8[ g'] g'16[ f' c' d'] f'[ e' bes c'] } >> \oneVoice | % p31_s6_b2
  << { \voiceOne f'8[ g'16 a'] bes'8[ g'] g'[ a'16 bes'] c''8[ a'] } \new Voice { \voiceTwo e'16[ d' bes c'] d'[ e' c' d'] f'[ e' c' d'] e'[ f' d' f'~] } >> \oneVoice | % p31_s6_b3
  << { \voiceOne a'8[ g' f' es'] d'8 d''4 c''8~ } \new Voice { \voiceTwo f'16[ e'8 d'8 bes8 a16\laissezVibrer] s2 } >> \oneVoice | % p31_s7_b1
  << { \voiceOne c''16[ a' b' c''] e''[ d'' a' b'] c''4. b'8~ } \new Voice { \voiceTwo s8 g'!4 f'!8~ f'16[ d' e' f'] g'[ f' d' e'] } >> \oneVoice | % p31_s7_b2
  << { \voiceOne b'16[ a' b' c''] e''[ d'' g' a'] b'4. a'8~ } \new Voice { \voiceTwo f'4. e'8~ e'16[ d' e' f'] g'[ f' c' d'] } >> \oneVoice | % p31_s7_b3

  % ===== PDF Page 32 (printed p. 28) =====
  << { \voiceOne a'16 fis' gis' a' c'' b' f'! g' a'4 gis'8 b'8~ } \new Voice { \voiceTwo e'2 f'!16 e' b c' e' d' \change Staff = "lh" a \change Staff = "rh" b } >> \oneVoice | % p32_s1_b1
  << { \voiceOne b'16 a' e' f' a' g' d' e' f'4 fis'4 } \new Voice { \voiceTwo c'4 cis'4 e'16 d' a b d' c'! g a } >> \oneVoice | % p32_s1_b2
  << { a'16 g' d' e' g' f'! c' d' ees'4 e'!4 } \\ { bes4 b4 d'16 c' \change Staff = "lh" g a \change Staff = "rh" c' bes \change Staff = "lh" f g \change Staff = "rh" } >> | % p32_s1_b3
  d''16 c'' f' g' c'' bes' e' f' <g' bes'>16 <f' a'> <c' e'> <d' f'> <f' a'> <e' g'> <b! d'> <cis' e'> | % p32_s2_b1
  <e' g'>16 <d' f'> <a c'!> <b d'> <d' f'> <c' e'> <g b> <a c'> \clef bass <c' e'>16 <b d'> <fis a> <g b> <b d'> <a c'> <e g> <f a> | % p32_s2_b2
  <a c'>8 <gis b> <f a>8 <g b>16 <a c'> <b d'>8 <a c'> <g b>8 <a c'>16 <b d'> | % p32_s2_b3
  \clef treble d'4. c'8 b8 e' a d' | % p32_s2_b4
  g8 a16 b c'8 b g8 a16 b d'8 f'~ | % p32_s3_b1
  f'16 e' \change Staff = "lh" g a\laissezVibrer \change Staff = "rh" c'8 e'~ e'16 d' \change Staff = "lh" f g\laissezVibrer \change Staff = "rh" b8 d'~ | % p32_s3_b2
  d'4 c'4 r16 e' f' g' a' g' a' g' | % p32_s3_b3
  f'2~ f'16 f' g' a' b' a' b' a' | % p32_s3_b4
  << { a'4 g'8 f' b'4 a'8 g' } \\ { \change Staff = "lh" \stemUp c'16 d' a b c' d' b c' \change Staff = "rh" \stemNeutral e' d' b c' d' e' c' d' } >> | % p32_s4_b1
  << { c''4 b'8 a' c''4. b'8 } \\ { e'16 d' c' d' e' f' d' e' g' fis' e' d' e' g' e' fis' } >> | % p32_s4_b2
  << { b'8 e'' b' d'' a'8 b'16 c'' c''8 b' } \\ { a'16 g' d' e' g' fis' b c' g' f'! b d' e' f' d' e' } >> | % p32_s4_b3
  << { b'8 c''16 d'' e''8 c'' b'8 c''16 d'' e''16 c'' d'' b' } \\ { g'16 fis' d' e' f' g' e' f' a' gis' fis' e' e' a' e' g'!16~ } >> | % p32_s5_b1
  << { c''4( d''16) e'' d'' d''( cis''16) b'8 b'16 a' d''8 c''16~ } \\ { g'16 e' fis' gis' a'4 e'16 f'! g'! g' a' f' g' e' } >> | % p32_s5_b2
  << { c''16 a' b' cis'' d''4 b'8 c''16 d'' d''16 b' c'' a' } \\ { f'4~ f'16 g' a' g' g' fis' e' d' d' g' d' fis'16~ } >> | % p32_s5_b3
  << { b'4~ b'16 c'' d'' c'' b' d'' e'' f''! g''8. f''16 } \\ { fis'16 d' e' g' a'2 r16 a' b' c'' } >> | % p32_s6_b1
  << { e''16 a'' d'' g'' f''8. e''16 d''16 g'' c'' f'' e''8. d''16 } \\ { c''8. b'16 a'16 d'' g' c'' b'8. a'16 g' c'' f' b' } >> | % p32_s6_b2
  << { c''16 f'' b' e'' d''8. c''16 b'16 e'' a' d'' c''8 b' } \\ { a'8. g'16 f' b' e' a' gis'8 fis'8 e'16 a'8 gis'16 } >> | % p32_s6_b3
  << { c''4 r4 r2 } \\ { e'16 a' e' f'! a' g'! d' e' g' f' d' e' f' g' e' f' } >> | % p32_s7_b1
  << { r2 a''4. g''!8 } \\ { a'16 gis' e' fis' gis' a' fis' gis' a'4 r4 } >> | % p32_s7_b2
  << { f''8 bes'' e'' a'' d''8 e''16 f'' g''8 f'' } \\ { d''4. c''8 bes'8 e'' a' d'' } >> | % p32_s7_b3

  % ===== PDF Page 33 (printed p. 29) =====
  << { d''8 a'' e'' g'' c'' d''16 e'' f''8 d'' } \\ { g'8 a'16 b'! c''8 bes' a' d'' g' c'' } >> | % p33_s1_b1
  << { d''8 g'' c'' f''4 f'' ees''16 d'' } \\ { g'8 a'16 b' bes'8 aes'4 aes'8 g'4~ } >> | % p33_s1_b2
  << { c''16 bes' aes' g' fis'4 g' r } \\ { g'16 f' ees' d' c' e' d' c' b!4 r } >> | % p33_s1_b3
  r1 | % p33_s2_b1
  << { r2 c''4. bes'8 } \\ { s2 s4 c'8 c'16 f' } >> | % p33_s2_b2
  << { a'8 d'' a' c'' g' a'16 bes' c''8 a' } \\ { g'16 f' e' c' d' e' f' d' e' d' c' bes e' f' c' e' } >> | % p33_s2_b3
  << { b'8 a'16 bes' c''8 a' a' b'!16 c'' d''16 e'' d'' fis'' } \\ { g'16 f' e' c' d' e' f' d' g' fis' d' e' <f' d''>8 d''~ } >> | % p33_s2_b4
  << { g''16 gis'' e'' fis'' g''! fis'' d'' e'' f''! e'' c'' d'' e'' fis'' d'' e'' } \\ { d''8 cis'' c''! b'~ b' a'4 b'8 } >> | % p33_s3_b1
  << { g''16 fis'' d'' e'' fis'' g'' e'' fis'' g''4. f''!8 } \\ { c''8 b'~ b'16 a' c'' a' g'8. a'16 b' b' c'' d'' } >> | % p33_s3_b2
  << { d''8 a'' d'' f'' c'' d''16 e'' f''8 e'' } \\ { a'8 c'' g'! b' e' b' r16 c'' a' b' } >> | % p33_s3_b3
  << { c''8 d''16 e'' f''8 e'' e''4 r } \\ { e'8 c'' r16 c'' b' c'' g'4 r } >> | % p33_s4_b1
  r2 c''4. bes'8 | % p33_s4_b2
  a'8 d'' g' c'' f' g'16 a' bes'8 a' | % p33_s4_b3
  << { g'8 a'16 bes' c''8 a' a' b'!16 c'' d''8 c'' } \\ { s2 s8 f'16 g' a'8 g' } >> | % p33_s5_b1
  << { b'8_\markup { \italic "rinforzando" } c''16 d'' e''8 d'' c'' d''16 e'' f''8 e'' } \\ { d'8 e'16 f' g'8 f' e' f'16 g' a'8 g' } >> | % p33_s5_b2
  << { d''8 e''16 f'' g''8 f'' f'' a'' e'' g'' } \\ { f'8 g'16 a' b'16 g' a' b' d'' c'' g' a' c'' b' f' g' } >> | % p33_s5_b3
  << { d''8 g'' c'' f'' b' e'' a' b'~ } \\ { b'16 a' e' f' a' g' d' e' g' f' c' d' f' e' fis' d' } >> | % p33_s6_b1
  << { b'16 b' c'' d'' c''8 bes'~ bes'16 g' a' bes' g' c'' d'' e'' } \\ { g'8 e'~ e'16 d' g' f'! e'8 f'~ f'16 e' f' g' } >> | % p33_s6_b2
  << { g''16 e'' c'' d'' f'' e'' b'! c'' e'' d'' a' b' d'' c'' g' a'~ } \\ { c''8 a' b'! g' a' f' g' e' } >> | % p33_s6_b3
  << { a'16 b' c'' d'' c'' g''^\f f'' g'' e''8 a'' d'' g'' } \\ { g'8 a'16 b' e' b' c'' d'' g'8 c'' f' b' } >> | % p33_s7_b1
  << { c''8 f'' b' e'' a' d'' g' c'' } \\ { e'8 a' d' g' c' f' b e' } >> | % p33_s7_b2
  << { <a' c''>4\fermata r8 \tempo "Adagio." <a' c''>8 b'4 c''~ } \\ { ees'4 r8 ees'8 d'4 e'! } \\ { s2 g'2~ } >> | % p33_s7_b3
  << { c''4 b' c''2 } \\ { d'4~ <d' f'> <e' g'>2 } \\ { g'2 s2 } >> \bar "|."  % p33_s7_b4
}

lh = {
  \clef bass
  \key c \major
  \time 4/4
  \override Score.TimeSignature.style = #'C
  \override DynamicTextSpanner.style = #'dashed-line
  \override TextSpanner.style = #'dashed-line

  % ===== PDF Page 26 (printed p. 22) =====
  <c, c>4\f <e, e>8 <g, g> <c c'>4 r4 \clef treble | % p26_s1_b1
  << { e'8(\p bes' a' f' d'8. e'16 e'8) r8 } \\ { c'2( cis'4 c'8) r8 } >> | % p26_s1_b2
  r4 \clef bass <g,, g,>4\f <b,, b,>8 <d, d> <g, g>8.\trill\sustainOn fis32 g\sustainOff | % p26_s1_b3
  g8( gis a b \clef treble <c' g'>4~ <c' g'>8) r8 \clef bass | % p26_s1_b4
  << { r8 a8( c' f') r8 g8( c' e') } \\ { f2\f e2 } >> | % p26_s2_b1
  r16 ees'16-. c'-. a-. fis-. ees-. c-. a,-. fis,4 << { r8 des'8(\p } \\ { r8 gis8 } >> | % p26_s2_b2
  << { c'8) r16 des'16( c' b c' b a8) r16 a16( g f e f } \\ { a8 r8 s4 s4 s8 g,16~ } >> | % p26_s2_b3
  << { d8) r16 ees16( d c b, c) s2 } \\ { g,8 r8 r8 c,8( <g, b,>8) r8 <g, b,>8 r8 } >> \bar "||" % p26_s3_b1
  <a,, a,>8-!\sustainOn \clef treble a'8-! cis''-! e''-! a''-! cis'''-! e'''-! r16. \clef bass g32( | % p26_s3_b2
  bes16.\sustainOff a32 g16. e32) g16.( f32 e16. cis32) e16.( d32 cis16. bes,32) a,16.( g,32 f,16. e,32) | % p26_s4_b1
  d,8-!\sustainOn \clef treble b'8-! d''-! f''-! b''-! d'''-! f'''-! r16. \clef bass f32( | % p26_s4_b2
  a16.\sustainOff g32 f16. d32) f16.( e32 d16. b,32) d16.( cis32 d16. b,32) a,16.( g,32 f,16. e,32) | % p26_s5_b1
  e,8-!\sustainOn \clef treble gis'8-! b'-! e''-! gis''-! b''-! e'''-! r16. \clef bass d32( | % p26_s5_b2
  g16.\sustainOff f32 e16. b,32) d16.( c32 b,16. gis,32) b,16.( a,32 gis,16. g,!32) f,16.( e,32 d,16. b,,32) | % p26_s6_b1
  a,,8-! r8 r4 r2 | % p26_s6_b2
  <g bes cis' e'>8 r8 r4 r2 | % p26_s7_b1
  <f a c'>8 r8 r4 r2 | % p26_s7_b2

  % ===== PDF Page 27 (printed p. 23) =====
  <f aes b d'>8 r8 r4 r2 | % p27_s1_b1
  <ees g c'>8 r16 c32 ees \tuplet 3/2 8 { g16 ees c' g ees' c' g' ees' c' ees' c' g c' g ees g ees c } | % p27_s1_b2
  <f, f>8 r16 a,32 c \tuplet 3/2 8 { f16 c a f c' a ees' c' a c' a ees a f c f c a, } | % p27_s2_b1
  << { \voiceOne \tuplet 3/2 8 { bes16\sustainOn f d' bes f d' } r8 bes8( a8 d8 ees8 c8) } \new Voice { \voiceTwo bes,8 bes,,4 bes,4 bes,4 bes,8~ } >> \oneVoice | % p27_s2_b2
  << { \voiceOne d8 des'8( c'!8 des'8 c'8 g8 aes8 e8) } \new Voice { \voiceTwo bes,8 bes,4 bes,4 bes,4 c8 } >> \oneVoice | % p27_s3_b1
  \clef treble \tuplet 3/2 8 { aes'16( g' f' ees' d' c' \clef bass bes aes g f ees d c bes, aes, g, f, ees, d, ees, f, bes,, c, d,) } | % p27_s3_b2
  <ees, ees>8 <ees, ees> <ees, ees> <ees, ees> <ees, ees> <ees, ees> <ees, ees> <ees, ees> | % p27_s4_b1
  \clef treble \tuplet 3/2 8 { bes'16( a'! g' f' e'! d' \clef bass c' bes a! g f e! d c bes, a, g, f, e,! f, g, c, d, e,) } | % p27_s4_b2
  <g, g>8_\markup { \italic "m.s." } <g, g> <g, g> <g, g> <g, g> <g, g> <g, g> <g, g> | % p27_s5_b1
  \clef treble \tuplet 3/2 8 { c''16( bes' a' g' fis' ees' \clef bass d' c' bes a g fis ees d c bes, a, g, fis, g, a, d, e,! f,) } | % p27_s5_b2
  g,8-. r8 r4 <g, g>8( <a, a> <g, g>) r8 | % p27_s6_b1
  <fis, fis>8 r8 r4 <f,! f!>8( <g, g> <f, f>) r8 | % p27_s6_b2
  <e,! e!>8 r8 r4 <ees,! ees!>8( <f, f> <ees, ees>) r8 | % p27_s7_b1
  \tuplet 3/2 { r16\sustainOn ees16( g } bes8) \clef treble \tuplet 3/2 { r16 des'16( f' } bes'8) \tuplet 3/2 { r16 des''16( f'' } bes''8) r4 \clef bass | % p27_s7_b2

  % ===== PDF Page 28 (printed p. 24) =====
  \tuplet 3/2 { r16\sustainOff c(\sustainOn f } aes8) \clef treble \tuplet 3/2 { r16 c'( f' } aes'8) \tuplet 3/2 { r16 c''( f'' } aes''8) r4 \clef bass | % p28_s1_b1
  <b d'>4\sustainOff <c' ees'>8\sf c'8 <b d'>4 <c' e'!>8\sf c'8 | % p28_s1_b2
  <b d'>8 r8 <bes d'>8 r8 \tuplet 3/2 { r16\sustainOn g,( cis } \tuplet 3/2 { e16 a g,) } \tuplet 3/2 { r16 g,( b, } \tuplet 3/2 { d16 g g,) } || % p28_s2_b1
  \time 2/4 \grace { s32*3 } \tuplet 3/2 { r16\sustainOff d( fis } \tuplet 3/2 { a16 d' d~) } \tuplet 3/2 { d16( ees ees'~) } \tuplet 3/2 { ees'16( d' c') } \time 4/4 || % p28_s2_b2
  \tuplet 3/2 { r16\sustainOn g,( b, } \tuplet 3/2 { d16 g g,) } \tuplet 3/2 { r16 g,( c } \tuplet 3/2 { e16 g g,) } \tuplet 3/2 { r16\sustainOff c( e } \tuplet 3/2 { g16 c' c~) } \tuplet 3/2 { c16( des des'~) } \tuplet 3/2 { des'16( c' bes) } | % p28_s3_b1
  \tuplet 3/2 { r16 a( ees'~ } \tuplet 3/2 { ees'16 d' c') } \tuplet 3/2 { r16 a( f'~ } \tuplet 3/2 { f'16 e' d') } \clef treble \tuplet 3/2 { r16 cis'( g'~ } \tuplet 3/2 { g'16 fis' e') } dis'8 r8 | % p28_s3_b2
  g'8[( gis' a']) r8 eis'8[( fis' g']) r8 \clef bass | % p28_s4_b1
  <a, a>8[( <b, b> <c c'>]) r8 <fis, fis>8[( <gis, gis> <a, a>]) r8 | % p28_s4_b2
  d8[( e f d]) e8~( \tuplet 3/2 { e16 fis gis) } a8~( \tuplet 3/2 { a16 c' d') } \clef treble | % p28_s5_b1
  e'8~( \tuplet 3/2 { e'16 fis' gis') } a'8~( \tuplet 3/2 { a'16 c'' d'') } \tuplet 3/2 { e''16( f'' e'' } \tuplet 3/2 { d''16 c'' b') } \tuplet 3/2 { a'16( c'' b' } \tuplet 3/2 { a'16 g' f') } | % p28_s5_b2
  \tuplet 3/2 { e'16( f' e' } \tuplet 3/2 { d'16 c' b) } \clef bass \tuplet 3/2 { a16( c' b } \tuplet 3/2 { a16 g f) } \tuplet 3/2 { <e, e>16( <f, f> <e, e> } \tuplet 3/2 { <d, d>16 <c, c> <b,, b,>) } \tuplet 3/2 { <c, c>16( <e, e> <d, d> } \tuplet 3/2 { <c, c>16 <b,, b,> <a,, a,>) } | % p28_s6_b1
  <d, d>8. <d, d>16 <d, d>8. <e, e>16 <e, e>4\sustainOn \scaleDurations 8/23 { r32 e32([ g bes] \change Staff = "rh" cis'32[ e' g' bes'] cis''[ e'' g''] bes''[ cis''' e'''] cis'''[ bes''] g''[ e'' cis'' bes'] g'[ e' cis']) \change Staff = "lh" }  % p28_s6_b2

  % ===== PDF Page 29 (printed p. 25) =====
  <f, f>8.\sustainOff <f, f>16 <f, f>8. <fis, fis>16 <fis, fis>4\sustainOn \scaleDurations 8/24 { r32 fis32([ a c'] \change Staff = "rh" dis'32[ fis' a'] c''[ dis'' fis''] a''[ c''' dis'''] c'''[ a'' fis''] dis''[ c'' a'] fis'[ dis'] \change Staff = "lh" c'32[ a fis]) } | % p29_s1_b1
  <g, g>8.\sustainOff <g, g>16 <g, g>8. <gis, gis>16 <gis, gis>2\fermata\sustainOn || % p29_s1_b2
  \cadenzaOn gis32^\f\sustainOn([ b d'] \change Staff = "rh" f'32[ gis' b'] d''[ f'' gis''] b''[ d'''] f'''[ d''' b''] gis''[ f'' d''] b'[ gis' f'] \change Staff = "lh" d'32[ b gis]) g32\sustainOn([ bes cis'] \change Staff = "rh" e'32[ g'] bes'[ cis'' e''] g''[ bes'' cis'''] e'''[ cis''' bes''] g''[ e'' cis''] bes'[ g' e'] \change Staff = "lh" cis'32[ bes g]) fis32\sustainOn([ a c'] \change Staff = "rh" ees'32[ fis'] a'[ c'' ees''] fis''[ a'' c'''] \change Staff = "lh"  \bar "" \break % p29_s2_b1
  \change Staff = "rh" ees'''32[ c''' a''] fis''[ ees'' c''] a'[ fis' ees'] \change Staff = "lh" c'32[ a fis]) f32\sustainOn([ gis b] \change Staff = "rh" d'32[ f'] gis'[ b' d''] f''[ gis'' b''] d'''[ b'' gis''] f''[ d'' b'] gis'[ f' d'] \change Staff = "lh" b32[ gis f]) e32\sustainOn([ g ais] \change Staff = "rh" cis'32[ e'] g'[ ais' cis''] e''[ g'' ais''] \change Staff = "lh"  \bar "" \break % p29_s3_b1
  \change Staff = "rh" cis'''32[ ais'' g''] e''[ cis'' ais'] g'[ e' cis'] \change Staff = "lh" ais32[ g e]) dis32\sustainOn([ fis a] \change Staff = "rh" c'32[ dis' fis'] a'[ c'' dis''] fis''[ a'' c'''] a''[ fis'' dis''] c''[ a' fis'] dis'[ c'] \change Staff = "lh" a32[ fis dis]) e32\sustainOn([ a c'] \change Staff = "rh" e'32[ a'] c'' e''[ a'' c''']) \change Staff = "lh"  \bar "" \break % p29_s4_b1
  f32\sustainOn([ a c'] \change Staff = "rh" f'32[ a'] c'' f''[ a'' c''']) \change Staff = "lh" e32\sustainOn([ a c'] \change Staff = "rh" e'32[ a'] c'' e''[ a'' c''']) \change Staff = "lh" dis32\sustainOn([ fis a] \change Staff = "rh" c'32[ dis' fis' a'] c'' dis''[ fis'' a'' c''']) \change Staff = "lh" e32\sustainOn([ a c'] \change Staff = "rh" e'32[ a'] c'' e''[ a'' c''']) \change Staff = "lh" f,4\sustainOn( a,8[ c8])  \bar "" \break % p29_s5_b1
  dis32\sustainOn([ a c' dis'] \change Staff = "rh" a'32 c''[ dis'' a'' c'''] dis'''[ c''' a'' dis''] c''[ a' dis' c'] \change Staff = "lh" a32) f8[ ees8 c8 a,8] f,4\fermata\sustainOff s32*24 \clef treble \cadenzaOff \bar "|" % p29_s6_b1

  % ===== PDF Page 30 (printed p. 26) =====
  \omit TupletNumber \omit TupletBracket \tuplet 3/2 8 { d''!16( c'' b' a' gis' f'! e' d' c' \clef bass b a gis f! e d c b, a, fis, g, a, e, fis, g,) } | % p30_s1_b1
  \voiceTwo <a,, a,>8[ <a,, a,> <a,, a,> <a,, a,>] <a,, a,>[ <a,, a,> <a,, a,> <a,, a,>] \oneVoice \clef treble | % p30_s1_b2
  \tuplet 3/2 8 { c''16( bes' a' g' fis' es' \clef bass d' c' bes a g fis es d c bes, a, g, fis, a, g, f, es, d,) } | % p30_s2_b1
  \voiceTwo <g,, g,>8[ <g,, g,> <g,, g,> <g,, g,>] <g,, g,>[ <g,, g,> <g,, g,> <g,, g,>] \oneVoice \clef treble | % p30_s2_b2
  \tuplet 3/2 8 { bes'16( aes' g' f' e'! des' \clef bass c' bes aes g f e! des c bes, aes, ges, f, e,! f, g, c, d,! e,) } | % p30_s3_b1
  f,4 r4 \tuplet 3/2 8 { bes,16( d f bes^> c' aes g aes bes es f g) } | % p30_s3_b2
  \tuplet 3/2 8 { aes,16( c es aes^> bes g f g aes c d f) g,( b,! d g^> aes f es f g c d e!) } | % p30_s4_b1
  \tuplet 3/2 8 { f,16( aes, c f^> g es d es f bes, c d) es( g es c^> aes c d f d b,!^> g b,) } | % p30_s4_b2
  \tuplet 3/2 8 { c16( es c aes,_> f aes, bes, d bes, g,_> es g, aes, c aes, f,_> d f, g, bes, g, e,!_> c e,) } | % p30_s5_b1
  \tuplet 3/2 8 { f,16( aes, f, d,_> bes, d, es, g, es, c,_> aes, c, } << \new Voice { \voiceOne \omit TupletNumber \omit TupletBracket \tuplet 3/2 8 { fis16( es') r f!( d') r e!( d') r es( c') r } } { \voiceTwo e,8[ b,! c! fis,]) } >> \oneVoice | % p30_s5_b2
  \voiceTwo <g, d>4 \oneVoice r8 <g, b,! d>8-. <g, c es>4 r8 <g, c es>8-. | % p30_s6_b1
  \voiceTwo <g, b,! d>4 \oneVoice r8 <g, b, d>8-. <g, c es>4 r8 <g, c es>8-. | % p30_s6_b2
  \once \override Staff.TimeSignature.stencil = ##f \time 2/4 <g, b,! d>8( <c es> <g, b, d> <c es>) | % p30_s7_b1
  \tuplet 3/2 8 { g,16( b, d g, c e g, b, d g, c e } | % p30_s7_b2
  \once \override Staff.TimeSignature.stencil = ##f \time 7/8 g,8-.) r8 <g,, g,>8\pp r8 <g,, g,>8 r4\fermata_\markup { \italic "attacca:" } \undo \omit TupletNumber \undo \omit TupletBracket \bar "||" \break % p30_s7_b3

  % ===== PDF Page 31 (printed p. 27) =====
  \clef bass \key c \major \time 4/4 g4.\mf_\markup { \italic "legato" } f8 e8[ a d g] | % p31_s1_b1
  c16[ d e f] g8[ f] d16[ e f g] a8[ g~] | % p31_s1_b2
  << \new Voice { \voiceOne c'4.^\markup { \italic "legato" } c'8 b8[ e' a d'] } { \voiceTwo g16[ f g a] b[ a e gis] a[ g d e] g[ f c d] } >> \oneVoice | % p31_s1_b3
  << { \voiceOne gis8[ a16 b] c'8[ b] a[ b16 c'] d'8[ c'~] } \new Voice { \voiceTwo f16[ e c e] e[ f d f] g[ f d e] f[ g e g] } >> \oneVoice | % p31_s2_b1
  << { \voiceOne c'16[ a b c'] e'[ d' a b] d'[ c' g! a] c'[ b f g] } \new Voice { \voiceTwo g8[ e d g,] a,[ f g e] } >> \oneVoice | % p31_s2_b2
  << { \voiceOne b16[ a g a] a[ b g a] c'[ b a b] b[ c' a b~] } \new Voice { \voiceTwo f4~ f16[ d e f] g4~ g16[ e d g] } >> \oneVoice | % p31_s2_b3
  << { \voiceOne b16[ gis a8.] gis8[ gis16] s4 a8[ dis'] } \new Voice { \voiceTwo c8[ f b, e] a,[ a16 g!] f!4 } >> \oneVoice | % p31_s3_b1
  << { \voiceOne e'16[ a b c'~] c'[ \change Staff = "rh" d'! e' d'] \change Staff = "lh" s2 } \new Voice { \voiceTwo e4~ e16[ d c b,] a,[ b, c d] d8[ c] } >> \oneVoice | % p31_s3_b2
  b,8[ c16 d] e8[ d] d16[ e f es] d[ fis g f!] | % p31_s3_b3
  << { \voiceOne s2 b4. s8 } \new Voice { \voiceTwo e!4 r4 s4. a8 } >> \oneVoice | % p31_s4_b1
  g8[ c'!] fis[ b] e[ f16 g] a8[ g] | % p31_s4_b2
  fis8[ g16 a] b8[ a] g8 e'4 d'!8~ | % p31_s4_b3
  d'8 c'4 b8~ b16[ a e g] a[ g d f] | % p31_s5_b1
  g16[ f d f] f[ g e f] a[ g e g] g[ a f g] | % p31_s5_b2
  bes16[ a f g] a[ bes g a] g[ a g e] d[ a, b,! cis] | % p31_s5_b3
  d16[ c a, bes,] c[ b,! g, a,] bes,[ a, f, g,] a,[ bes, g, a,] | % p31_s6_b1
  c16[ b, g, bes,] bes,[ c d a,] f8[ a16 bes] c'8[ g16 a] | % p31_s6_b2
  bes8 f4 a16[ bes] c'4~ c'16[ a g c'] | % p31_s6_b3
  << { \voiceOne s2 a16\repeatTie[ fis g8.] e8[ f16] } \new Voice { \voiceTwo f16[ bes e a] d[ g c f] bes,8.[ es16] a,8.[ d16] } >> \oneVoice | % p31_s7_b1
  << { \voiceOne a8 r8 r4 r2 } \new Voice { \voiceTwo g,8 s8 s4 s2 } >> \oneVoice | % p31_s7_b2
  R1 | % p31_s7_b3

  % ===== PDF Page 32 (printed p. 28) =====
  e4. d8 c8 g b, e | % p32_s1_b1
  a,2 d2 | % p32_s1_b2
  g,2 c2 | % p32_s1_b3
  a8 c' f c' r2 | % p32_s2_b1
  c4. b,8 a,8 e g, d | % p32_s2_b2
  g,8 a,16 b, c8 b, a,8 b,16 c d8 b, | % p32_s2_b3
  << { r2 g4. f!8~ } \\ { b,8 e a, d g,4 r4 } >> | % p32_s2_b4
  << { f8 b e a d8 e16 f g8 a16 b } \\ { g,2._\markup { \italic "marcato" } f,!4 } >> | % p32_s3_b1
  << { f4 a16\repeatTie g c d e4 g16\repeatTie f b, c } \\ { a,4 e, g, d, } >> | % p32_s3_b2
  << { f16 g a b b c' b a a2~ } \\ { d,4 d,8 e, f,4 e,4 } >> | % p32_s3_b3
  << { a16 a b c' d' c' d' b b2 } \\ { d,4 e,8 f, g,4 f,4 } >> | % p32_s3_b4
  \stemDown d,8 f,16 g, a,8 g, \stemNeutral f,8 g,16 a, b,8 a, | % p32_s4_b1
  f,8 g,16 a, b,8 a, g,8 a,16 b, c16 a, b, g, | % p32_s4_b2
  g,4 r4 r2 | % p32_s4_b3
  r2 e8. d16 c16 f! b, e | % p32_s5_b1
  a,4 r4 a8. g16 f16 bes e a | % p32_s5_b2
  d4 r4 d'8. c'16 b!16 e' a d' | % p32_s5_b3
  a4 r4 <g, g>8. <f,! f!>16 <e, e>16 <a, a> <d, d> <g, g> | % p32_s6_b1
  <c, c>4 r4 r2 | % p32_s6_b2
  r2 <e, e>4. d8 | % p32_s6_b3
  c8 g b, e a,8 b,16 c d8 c | % p32_s7_b1
  b,8 c16 d e8 c cis16 a, b, cis d cis d e | % p32_s7_b2
  f16 e f g bes a f g a g e d cis a d b! | % p32_s7_b3

  % ===== PDF Page 33 (printed p. 29) =====
  c'16 b! a g fis d' g e g f! e d c b,! g a | % p33_s1_b1
  c'16 bes a g f c' g bes ees g d f b,! d g f | % p33_s1_b2
  ees16 d c bes, aes,4 g,8 g4 f!8 | % p33_s1_b3
  << { c'4. bes8 a d' g c' } \\ { f!8 a d a c d16 e f8 e } >> | % p33_s2_b1
  <d f>8 <e g>16 <f a> <g bes>8 <f a> <d f>8 <e g>16 <f a> a8 g | % p33_s2_b2
  g8 bes c' a g r g, a,16 bes, | % p33_s2_b3
  c8 bes,16 c a,8 b,16 c d4. c8 | % p33_s2_b4
  b,!8 e a, d g, a,16 b, c8 b, | % p33_s3_b1
  a,8 b,16 c d8 b, a,16 d e fis g g a b | % p33_s3_b2
  d'16 c' a b c' b g! a b a g a a b g b | % p33_s3_b3
  c'16 b g a b c' a b d' c' g a c' bes f g | % p33_s4_b1
  <bes d'>16 <a c'> <d f> <e g> <a c'> <g bes> <d f> <e g> <g bes> <f a> <c e> <d f> <f a> <e g> <bes, d> <c e> | % p33_s4_b2
  <e g>16 <d f> <a, c> <bes, d> <d f> <c e> <g, bes,> <a, c> <bes, d>8 <a, c> <g, bes,> <a, c>16 <bes, d> | % p33_s4_b3
  <c e>8 <bes, d> <a, c> <bes, d>16 <c e> <d f>8 s r16 d e f | % p33_s5_b1
  g16 a g f e e, f, g, a, b, a, g, f, f g a | % p33_s5_b2
  a16 c' a g g4~ g8 g4 g8~ | % p33_s5_b3
  g8 g4 g g <aes, aes>8 | % p33_s6_b1
  <g, g>4 r <c c'>4.\f <bes, bes>8 | % p33_s6_b2
  <a, a>8 <c c'> <g, g> <c c'> <f, f> <b,! b!> <e, e> <a, a> | % p33_s6_b3
  <d, d>8 <e, e>16 <f, f> <g, g> <a, a> <b, b> <c c'> <d d'> <c c'> <g, g> <a, a> <c c'> <b, b> <f, f> <g, g> | % p33_s7_b1
  <b, b>16 <a, a> <e, e> <f, f> <a, a> <g, g> <d, d> <e, e> <g, g> <f, f> <c, c> <d, d> <f, f> <e, e> <b,, b,> <c, c> | % p33_s7_b2
  <fis,, fis,>4\fermata r8 <fis, fis> <g, g>2 | % p33_s7_b3
  <g,, g,>2 <c, c>2 \bar "|."  % p33_s7_b4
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
  \new PianoStaff <<
    \new Staff = "rh" \with { midiInstrument = "acoustic grand" } \rh
    \new Staff = "lh" \with { midiInstrument = "acoustic grand" } \lh
  >>
  \midi {
    \tempo 4 = 56
  }
}
