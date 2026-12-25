\version "2.26.0"

% Source: Wikimedia Commons: File:Fantasien und Rondos - fur Pianoforte(1900) -- BY-NLB-br0000219474 -- 6344826.pdf
% Source URL: https://upload.wikimedia.org/wikipedia/commons/f/f7/Fantasien_und_Rondos_-_fur_Pianoforte%281900%29_--_BY-NLB-br0000219474_--_6344826.pdf
% Source SHA-256: bd4c37dec8304ffaf99bee77a98f41aab35934bbafc7a051b55dfd3b3f3dc459

\header {
  title = "Fantasia in C minor, K. 396"
  composer = "Wolfgang Amadeus Mozart (1756–1791)"
  editor = "Ignaz Brüll (1846–1907)"
  publisher = "Universal Edition, U.E. 238, Wien–Leipzig, 1900"
  copyright = "Public Domain (composer d. 1791, editor d. 1907, pub. 1900)"
  source = "Wikimedia Commons: Fantasien und Rondos (1900), U.E. 238; SHA-256 bd4c37dec8304ffaf99bee77a98f41aab35934bbafc7a051b55dfd3b3f3dc459"
  sourceUrl = "https://upload.wikimedia.org/wikipedia/commons/f/f7/Fantasien_und_Rondos_-_fur_Pianoforte%281900%29_--_BY-NLB-br0000219474_--_6344826.pdf"
  tagline = ##f
}

#(set-global-staff-size 16.5)

\paper {
  indent = 10\mm
  line-width = 188\mm
  top-margin = 11\mm
  bottom-margin = 11\mm
  ragged-last-bottom = ##t
  system-system-spacing.basic-distance = #8
  system-system-spacing.minimum-distance = #5
  markup-system-spacing.basic-distance = #7
  #(set-paper-size "a4")
}

rh = {
  \clef treble
  \key c \minor
  \time 4/4
  \override Score.TimeSignature.style = #'C
  \override DynamicTextSpanner.style = #'dashed-line
  \override TextSpanner.style = #'dashed-line

  % ===== PDF Page 20 (printed p. 16) =====
  \tempo "Adagio" r32 \once \omit TupletNumber \once \omit TupletBracket \tuplet 3/2 { s64 s g64(\f } \tuplet 3/2 { c'64[ ees' g'] } c''64[ ees''] g''4 g''32[ f'' ees'' d''] b'!8.[ g''16 c'''8. b'16]) | % p20_s1_b1
  c''8( \grace { d''32[ c'' b'!] } c''16[ b''!16] b''8.[ c'''16]) r8. c''16( \grace { d''32[ c'' b'] } c''8[ c''16 ees''16]) | % p20_s1_b2
  << { \voiceOne ees''8( d''4 aes''4 g''4 f''8~) } \\ { \voiceTwo g'4 c''4 b'!4 d''4 } >> \oneVoice | % p20_s1_b3
  << { \voiceOne f''32([ ees'' aes'' g''] \grace { fis''32[ g'' aes''] } g''4.) r64 c'64(\< d' ees' f'! g' a'! b'! c'' d'' ees'' f'' g'' a''! b''! c'''128[ d'''\!] ees'''4~) } \\ { \voiceTwo <c' c''>4 s2 r8. g''16 } >> \oneVoice | % p20_s2_b1
  << { \voiceOne ees'''8( d'''4 c'''8~ c'''16[ b''!8 aes''8 g''8 f''16~]) } \\ { \voiceTwo aes''4 f''4~ f''16[ aes'' d'' f''] b'![ d'' g' b'!] } >> \oneVoice | % p20_s2_b2
  << { \voiceOne f''32([ ees'' d'' c''] c''4) r16. f'32(\f\staccato ees'8.\trill\> r32 g'32\staccato f'8.\trill r32 g'32\!) } \\ { \voiceTwo c''4 s2. } >> \oneVoice | % p20_s2_b3
  << { \voiceOne r32 \once \omit TupletNumber \once \omit TupletBracket \tuplet 3/2 { s64 s g'64( } c''64[ ees'' g'' c'''] ees'''8) r8 ees'''8~ ees'''16[ d''' cis''' d'''] \grace { c'''32[ d''' ees'''] } d'''8 r8 } \\ { \voiceTwo s8 r8 c''16([ aes'' g'' fis''] <b'! f''>4 <bes' f''>8) r8 } >> \oneVoice | % p20_s3_b1
  << { \voiceOne r32 \once \omit TupletNumber \once \omit TupletBracket \tuplet 3/2 { s64 c'64([ ees'] } aes'64[ c'' ees'' aes''] c'''8) r8 c'''8~ c'''16[ bes'' a''! bes''] \grace { a''32[ bes'' c'''] } bes''8 r8 } \\ { \voiceTwo s8 r8 bes'16([ f'' ees'' d''] <g' ees''>4~ <g' ees''>8) r8 } >> \oneVoice | % p20_s3_b2
  << { \voiceOne r16 \once \omit TupletNumber \once \omit TupletBracket \scaleDurations 4/5 { f'64([ aes' c'' f'' aes''] } c'''8) r8 aes''8~ aes''16[ g'' fis'' g''] r32 g''32[ ees''' d'''!] c'''[ bes''! aes'' g''~] } \\ { \voiceTwo s8 r8 g'16([ ees'' c'' b'!] <e'! c''>4 <ees' g' c''>8) r8 } >> \oneVoice | % p20_s4_b1
  << { \voiceOne \scaleDurations 8/11 { g''32 g''64([ f'' e''! f'' g'']) d'''32[ c'''] } b''!32[\staccato aes''\staccato g''\staccato f''\staccato] \scaleDurations 8/11 { f''32 f''64([ ees'' d'' ees'' f'']) c'''32[ bes''] } aes''32[\staccato g''\staccato f''\staccato ees''\staccato] f''8.([ ees''16] d''8) r8 } \\ { \voiceTwo <d' g' b'!>8 r8 <c' g' c''>4 r2 } >> \oneVoice | % p20_s4_b2
  << { \voiceOne r16 \once \omit TupletNumber \once \omit TupletBracket \scaleDurations 4/5 { c'64([ ees' g' c'' ees''] } g''8) r8 ees''8~ \tuplet 3/2 { ees''16[\staccato cis''\staccato d''\staccato] } \tuplet 3/2 { ees''16[\staccato e''!\staccato f''\staccato] } fis''8[ g''16] r16 } \\ { \voiceTwo s8 r8 r16 a'16([ g' fis'] g'4 g'8) r8 } >> \oneVoice | % p20_s5_b1
  << { \voiceOne r16 \once \omit TupletNumber \once \omit TupletBracket \scaleDurations 4/5 { aes64([ c' ees' aes' c''] } c''8) r8 c''8~ \tuplet 3/2 { c''16[\staccato a'!\staccato bes'\staccato] } \tuplet 3/2 { b'!16[\staccato c''\staccato d''\staccato] } d''8[ ees''16] r16 } \\ { \voiceTwo s8 r8 r16 f'16([ ees' d'] ees'4 ees'8) r8 } >> \oneVoice | % p20_s5_b2
  << { \voiceOne r16 \once \omit TupletNumber \once \omit TupletBracket \scaleDurations 4/5 { \change Staff = "lh" d64([ f aes c'] \change Staff = "rh" f'64) } aes'8 r8 g'8~ g'32[ fis'\staccato g'\staccato aes'\staccato] a'!32[\staccato bes'\staccato b'!\staccato c''\staccato] d''16[( c'' bes' aes']) } \\ { \voiceTwo s8 r8 r16 des'16([ c' b!] c'2_\markup { \italic "m.d." }) } >> \oneVoice | % p20_s6_b1
  << { \voiceOne g'4( fis'4) f'32[ cis'\staccato d'\staccato ees'\staccato] e'!32[\staccato f'!\staccato fis'\staccato g'\staccato] aes'16[( g' f' e'!]) } \\ { \voiceTwo \change Staff = "lh" c'32[ gis\staccato a!\staccato bes\staccato] b!32[\staccato c'\staccato cis'\staccato d'\staccato] \change Staff = "rh" f'!16[( e' d' c'!]) c'4( b!4) } >> \oneVoice | % p20_s6_b2
  << { \voiceOne f'4( e'4) d'16\( \grace { e'32([ d' c']) } c'32[ d'] e'32[ f' \grace { g'32([ e' d'!]) } e' f'\staccato] a'16[ g' f' e']\) } \\ { \voiceTwo \change Staff = "lh" c'32[ fis\staccato g\staccato aes\staccato] a!32[\staccato bes\staccato b!\staccato c'\staccato] \change Staff = "rh" d'16[( c' b! c']) s2 } >> \oneVoice | % p20_s7_b1
  << { \voiceOne e'8.([\> f'32 d'] <b! d'>8\!) r8 r2 } \\ { \voiceTwo c'4 s4 s2 } >> \oneVoice | % p20_s7_b2
  <g' bes'! ees'' g''>8.\f[ <aes c'>16] <aes c'>8.\trill([ g32 aes]) r32 <g bes>32[ <aes c'> <bes d'>] <c' ees'>[ <d' f'> <ees' g'> <f' aes'>] <g' bes'>[ <aes' c''> <bes' d''> <c'' ees''>] <d'' f''>[ <ees'' g''> <f'' aes''> <g'' bes''>] | % p20_s7_b3

  % ===== PDF Page 21 (printed p. 17) =====
  <aes'' c'''>8.[ <aes c'>16] <aes c'>8.\trill([ bes32 c']) r32 <aes c'>32[ <bes d'> <c' ees'>] <d' f'>[ <ees' g'> <f' aes'> <g' bes'>] <aes' c''>[ <bes' d''> <c'' ees''> <d'' f''>] <ees'' g''>[ <f'' aes''> <g'' bes''> <aes'' c'''>] | % p21_s1_b1
  <f'' aes'' d'''>8.[ <f aes d'>16] <f aes d'>8.\trill([ g32 aes]) r32 <bes d'>32[ <c' ees'> <d' f'>] <ees' g'>[ <f' aes'> <g' bes'> <aes' c''>] <bes' d''>[ <c'' ees''> <d'' f''> <ees'' g''>] <f'' aes''>[ <g'' bes''> <aes'' c'''> <f'' d'''>] | % p21_s1_b2
  << { \voiceOne ees'''16.[ bes''32] \afterGrace bes''8\trill( { a''!32[ bes'']) } } \\ { \voiceTwo g''8 r8 } >> \oneVoice r16. bes''32 \afterGrace bes''8\trill( { a''!32[ bes'']) } << { \voiceOne bes''8 r8 } \\ { \voiceTwo aes''32([ g'' f'' ees''] d''[ c'' bes' a'!]) } >> \oneVoice << { \voiceOne bes'8 r8 } \\ { \voiceTwo aes'32([ g' f' ees'] \change Staff = "lh" d'[ c' bes aes]) \change Staff = "rh" } >> \oneVoice | % p21_s2_b1
  \grace { ees'32[ g' bes'] } ees''16.([ bes'32]) \afterGrace bes'8\trill( { a'!32[ bes']) } r16. bes'32 \afterGrace bes'8\trill( { a'!32[ bes']) } << { \voiceOne bes'8 r8 } \\ { \voiceTwo aes'32([ g' f' ees'] \change Staff = "lh" d'[ c' bes a!]) \change Staff = "rh" } >> \oneVoice << { \voiceOne \change Staff = "lh" bes8 r8 \change Staff = "rh" } \\ { \voiceTwo \change Staff = "lh" aes32([ g f ees] d[ c bes, aes,]) \change Staff = "rh" } >> \oneVoice | % p21_s2_b2
  \voiceOne \change Staff = "lh" g,64([ bes, aes, g, aes, bes, c d] ees[ f g aes bes c'] \change Staff = "rh" \oneVoice d'[ ees'] f'[ g' aes' bes' c'' d'' ees'' f''] \tuplet 6/4 { g''32[ aes'' bes'' c''' d''' ees''']) } << { \voiceOne ees'''8 r8 } \\ { \voiceTwo d'''32([ c''' bes'' aes''] g''[ f'' ees'' d''!]) } >> \oneVoice << { \voiceOne ees''8 r8 } \\ { \voiceTwo d''32([ c'' bes' aes'] g'[ f' ees' des']) } >> \oneVoice | % p21_s3_b1
  c'16[ b!16( c'16) e'!16(] f'16)[ g'16( aes'16) b'!16(] c''32)[ e''!( f'') g''( aes'')] b''![( c''') d'''( ees''')] b''![( c''') g''( aes'')] e''![( f'') b'!] | % p21_s4_b1
  c''4( c''32[ bes' aes' g'] aes'[ bes' c'' d''] \scaleDurations 8/9 { ees''64[ f'' ees'' d'' ees'' f'' g'' aes'' bes''] } \scaleDurations 8/7 { c'''64[ bes'' aes'' g'' aes'' bes'' c'''] } ees'''32)[ d'''\staccato c'''\staccato bes''\staccato] a''!\staccato[ bes''\staccato c'''\staccato bes''\staccato] | % p21_s4_b2
  b''!16([ c''' d''' c''']) bes''32[ aes'' g'' f''] e''!32.[ f''64 aes''32. f''64] \grace { ees''64[ f'' g''] } \afterGrace f''2\trill( { ees''32[ f'']) } | % p21_s5_b1
  \tuplet 3/2 { ees''16\staccato([ ees''\staccato d''\staccato] } \tuplet 3/2 { des''\staccato[ c''\staccato ces''\staccato]) } << { \voiceOne bes'4 } \\ { \voiceTwo r16 bes'32\staccato([ a'!\staccato] aes'\staccato[ g'\staccato fis'!\staccato g'\staccato]) } >> \oneVoice <g' bes'>16\staccato[ <g' bes'>\staccato] r16 <aes' c''!>32([ <f'! aes'>] <ees' g'>16\staccato)[ <ees' g'>\staccato] r16 <f' aes'>32([ <d' f'>] | % p21_s5_b2
  \tuplet 3/2 { g'16)([ ees''\staccato d''\staccato] } \tuplet 3/2 { des''\staccato[ c''\staccato ces''\staccato]) } << { \voiceOne bes'4 } \\ { \voiceTwo r16 bes'32\staccato([ a'!\staccato] aes'\staccato[ g'\staccato fis'!\staccato g']) } >> \oneVoice <g' bes'>16\staccato[ <g' bes'>\staccato] r16 <aes' c''!>32([ <f'! aes'>] <ees' g'>16\staccato)[ <ees' g'>\staccato] r16 <f' aes'>32([ <d' f'>] | % p21_s6_b1
  ees'16)[ r32 bes32\staccato] bes8.\trill([ a!32 bes32] g'8)[ <aes d' f'>8\pp] <aes d' f'>8([ <g ees'>8)] r8 \bar ":|." % p21_s6_b2
  r16 \tuplet 3/2 { g64([\f c' e'!] } \tuplet 3/2 { g'64[ c'' e''!] } g''8) f''32([\p e''! d'' c'']) des''8[ \grace { ees''32[ c'' bes'] } c''16 f'' aes''8\staccato] r4 | % p21_s7_b1
  r16 \tuplet 3/2 { des'64([\f e'! g'] } bes'128[ des'' e''! g''] bes''8) aes''32([\p g'' f'' e''!]) f''8[ \grace { g''32[ e'' d''] } f''16 b''! c'''8\staccato] r4 | % p21_s7_b2

  % ===== PDF Page 22 (printed p. 18) =====
  r16 ees'128([\f fis'! a'! c'' ees'' fis''! a''! c'''] \scaleDurations 1/2 { ees'''4) } \scaleDurations 2/1 { d'''32([\p c''' b''64 a''! g'' fis''!] } g''16 \grace { a''32[ g'' fis''] } g''32 cis'''! \scaleDurations 2/1 { d'''16\staccato) } d''16([\< \grace { e''32[ d'' cis''!] } d''32 b''! \scaleDurations 2/1 { c'''16\staccato])\! } | % p22_s1_b1
  d''16([ \grace { e''32[ d'' cis''!] } d''32 a''! \scaleDurations 2/1 { bes''16~] } bes''16[\fz a''32\> bes''] c'''[ bes'' a'' g'']\! fis''!16) cis'''!32([ d'''32]) r16 d'''32([ c'''!32]) r16 c'''32([ bes''32]) r16 a''32([ g''32]) | % p22_s2_b1
  r16_\markup { \italic cresc. } fis''!32([ a''!32]) r16 ees''32([ d''32]) r16 c''32([ bes'32]) r16 a'!32([ g'32]) \slashedGrace { fis'!8 } d''16([\f~ d''16] a'!64[ fis'! d'] \change Staff = "lh" a!64[ fis! d a,! fis,!]) \change Staff = "rh" r4 | % p22_s2_b2
  \tuplet 6/4 { d'32([\p^\markup { \italic legato } g' bes' d'' bes' g'] } \tuplet 6/4 { d'32[ g' bes' d'' bes' g'] } \tuplet 6/4 { d'32[ g' bes' d'' bes' g'] } \tuplet 6/4 { d'32[ g' bes' d'' bes' g'] } \tuplet 6/4 { d'32[ a'! c'' d'' c'' a'] } \tuplet 6/4 { d'32[ a' c'' d'' c'' a'] } \tuplet 6/4 { d'32[ a' c'' d'' c'' a'] } \tuplet 6/4 { d'32[ a' c'' d'' c'' a'] }) | % p22_s3_b1
  \tuplet 6/4 { d'32([ g' bes' d'' bes' g'] } \tuplet 6/4 { d'32[ g' bes' d'' bes' g'] } \tuplet 6/4 { d'32[ g' bes' d'' bes' g'] } \tuplet 6/4 { d'32[ g' bes' d'' bes' g'] } \tuplet 6/4 { d'32[ f' b'! d'' b' f'] } \tuplet 6/4 { d'32[ f' b' d'' b' f'] } \tuplet 6/4 { d'32[ f' b' d'' b' f'] } \tuplet 6/4 { d'32[ f' b' d'' b' f'] }) | % p22_s4_b1
  \tuplet 6/4 { d'32([ f' g' d'' g' f'] } \tuplet 6/4 { d'32[ f' g' d'' g' f'] } \tuplet 6/4 { d'32[ f' g' d'' g' f'] } \tuplet 6/4 { d'32[ f' g' d'' g' f'] } \tuplet 6/4 { ees'32[ g' c'' ees'' c'' g'] } \tuplet 6/4 { ees'32[ g' c'' ees'' c'' g'] } \tuplet 6/4 { ees'32[ aes'! c'' ees'' c'' aes'] } \tuplet 6/4 { ees'32[ aes' c'' ees'' c'' aes'] }) | % p22_s5_b1
  \tuplet 6/4 { des'32[ aes' c'' des'' c'' aes'] } \tuplet 6/4 { des'32[ aes' c'' des'' c'' aes'] } \tuplet 6/4 { des'32[ g' bes' des'' bes' g'] } \tuplet 6/4 { des'32[ g' bes' des'' bes' g'] } \tuplet 6/4 { c'32([ ges' bes' c'' bes' ges'] } \tuplet 6/4 { c'32[ ges' bes' c'' bes' ges'] } \tuplet 6/4 { c'32[ f' a'! c'' a' f'] } \tuplet 6/4 { c'32[ ees' f' a' f' ees'] }) | % p22_s6_b1
  <des' bes'>8 r16. <e'! e''!>32([\< <f' f''>16. <a'! a''!>32 <bes' bes''>16. <c'' c'''>32\! <des'' des'''>16]) r16 \clef bass f,8([\f des,8. bes,,16]) | % p22_s7_b1

  % ===== PDF Page 23 (printed p. 19) =====
  \clef bass a,,!8\staccato\p r16. \clef treble <e'! e''!>32( <f' f''>16.\<[) <a'! a''!>32( <c'' c'''>16.) <des'' des'''>32]( <ees''! ees'''!>8)\! r16 \clef bass ees,8\f[( c,8 a,,!16] | % p23_s1_b1
  bes,,8)\staccato\p r16. \clef treble <e'! e''!>32( <f' f''>16.\<[) <a'! a''!>32( <bes' bes''>16.) <c'' c'''>32]( <des''! des'''!>8)\! r16 \clef bass f,8\f[( des,8 bes,,16] | % p23_s2_b1
  c,8)\staccato r16. \clef treble <fis'! fis''!>32( <g' g''>16.[) <b'! b''!>32( <c'' c'''>16.) <bes' bes''>32]( <aes' aes''>16.[) f''!32( aes''16.) b'!32] << { \voiceOne r16. g''32[( c'''16. bes''32] } \context Voice = "2" { \voiceTwo c''4~ } >> \oneVoice | % p23_s3_b1
  << { \voiceOne aes''16.[) f''32( aes''16.) b'!32] } \context Voice = "2" { \voiceTwo c''16. s32 s8 } >> \oneVoice << { \voiceOne r16. g''32[( c'''16. bes''32] } \context Voice = "2" { \voiceTwo c''4~ } >> \oneVoice << { \voiceOne a''!16.[) c'''32( ees'''16.) a''32(] } \context Voice = "2" { \voiceTwo c''16. s32 s8 } >> \oneVoice <f'' bes''>16.[) des'''32( f'''16.) g''32(] | % p23_s4_b1
  <ees'' aes''>16.[) ees'''32( d'''!16.) <des'' des'''>32(] <c'' c'''>16.[) <bes' bes''>32( <aes' aes''>16.) <g' g''>32(] <fis' fis''>16.[) <c'' c'''>32( <ees'' ees'''>16.) <d''! d'''!>32(] <c'' c'''>16.[) <aes' aes''>32( <g' g''>16.) <fis' fis''>32(] | % p23_s5_b1
  \tuplet 6/4 { <g' g''>32[)\( b'! d'' g'' d'' b'] } \tuplet 6/4 { g'32[ b' d'' g'' d'' b'] } \tuplet 6/4 { g'32[ b' d'' g'' d'' b'] } \tuplet 6/4 { g'32[ b' d'' g'' d'' b'] } \tuplet 6/4 { g'32[ c'' ees'' g'' ees'' c''] } \tuplet 6/4 { g'32[ d'' f'' g'' f'' d''] } \tuplet 6/4 { g'32[ d'' f'' g'' f'' d''] } \tuplet 6/4 { g'32[ d'' f'' g'' f'' d''] } | % p23_s6_b1
  \tuplet 6/4 { g'32[ d'' f'' g'' f'' d''] } \tuplet 6/4 { g'32[ d'' f'' g'' f'' d''] } \tuplet 6/4 { g'32[ d'' f'' g'' f'' d''] } \tuplet 6/4 { g'32[ d'' f'' g'' f'' d''] }  % p23_s6_b2
  \tuplet 6/4 { g'32[ c'' ees'' g'' ees'' c''] } \tuplet 6/4 { g'32[ c'' ees'' g'' ees'' c''] } \tuplet 6/4 { g'32[ c'' ees'' g'' ees'' c''] } \tuplet 6/4 { g'32[ c'' ees'' g'' ees'' c''] } | % p23_s7_b1_cont
  \tuplet 6/4 { g'32[ b'! d'' g'' d'' b'] } \tuplet 3/2 { g'32[ d' b!] } r16 r8 \tuplet 6/4 { r8 b!32[ d'32] } g'8\) r8 r4 | % p23_s7_b2

  % ===== PDF Page 24 (printed p. 20) =====
  r32 \tuplet 3/2 { s64 s g( } \tuplet 3/2 { c'64[ ees' g'] } c''64[ ees''] g''4) g''32([ f'' ees'' d''] b'!8.)[ f''16\( aes''8. b'16] | % p24_s1_b1
  c''8(\) \grace { d''32[ c'' b'!] } c''16[ b''!]) b''8.([ c'''16]) r8. c''16 c''8( \grace { d''32[ c'' b'!] } c''16[ ees''16]) | % p24_s1_b2
  << { \voiceOne ees''8\( d''4 aes''4 g''4 f''8 } \\ { \voiceTwo g'4 c''4 b'!4 d''4 } >> \oneVoice | % p24_s1_b3
  << { \voiceOne f''16([\) ees''\< aes''\> g'']\! \grace { fis''32[ g'' aes''] } g''4) r32 \scaleDurations 2/3 { \change Staff = "lh" d64([^\f ees d c d ees f g aes bes c' \change Staff = "rh" d' ees' f' g' aes' bes'\< c'' d'' ees'' f'']\! } g''4)~ } \\ { \voiceTwo c''4 s4 s4 r8. c''16 } >> \oneVoice | % p24_s2_b1
  << { \voiceOne g''8( f''4 ees''8~ ees''16[ des''8 ces''8 bes'8 aes'16~]) } \\ { \voiceTwo c''4 aes'4( aes'16[ c'' f' aes'] d'[ f' bes d']) } >> \oneVoice | % p24_s2_b2
  << { \voiceOne aes'16([ g' f' ees'] ees'4) } \\ { \voiceTwo ees'4 s4 } >> \oneVoice r16 ees'64([ g' bes' ees''] g''8) << { \voiceOne r8 g''8~ } \\ { \voiceTwo r16 c''!16([ bes' a'!]) } >> \oneVoice | % p24_s3_b1
  << { \voiceOne g''16([ f'' e''! f''] \grace { e''32[ f'' g''] } f''8) r8 } \\ { \voiceTwo bes'4~ bes'8 r8 } >> \oneVoice r16 c'64([ ees' g' bes'] des''8) << { \voiceOne r8 ees''8~ } \\ { \voiceTwo r16 bes'16([ aes' gis'!]) } >> \oneVoice | % p24_s3_b2
  << { \voiceOne ees''16([ d'' cis'' d''] \grace { cis''32[ d'' e''!] } d''8) r8 } \\ { \voiceTwo aes'4~ aes'8 r8 } >> \oneVoice r16 aes64([ c' ees' aes'] b'!8) << { \voiceOne r8 c''8~ } \\ { \voiceTwo r16 aes'16([ g' f']) } >> \oneVoice | % p24_s4_b1
  c''16([ b' a'! b']) r32 b'32([ g''] f''\staccato[ ees''\staccato d''\staccato c''\staccato] b'32)[ b'64( a' g' a']) f''32([ ees''\staccato d''\staccato c''\staccato] b'\staccato[ a'\staccato]) a'64([ g' f' g']) d''32([ c''\staccato b'\staccato a'\staccato] g'\staccato[ f'\staccato]) | % p24_s4_b2
  << { \voiceOne bes'8.([ g'16] f'8) r8 } \\ { \voiceTwo s4. s8 } >> \oneVoice r16 c'64([ ees' g' c''] ees''8) << { \voiceOne r8 ees''8~ } \\ { \voiceTwo r16 aes'16([ g' fis'!]) } >> \oneVoice | % p24_s5_b1
  << { \voiceOne \tuplet 3/2 { ees''16([ cis''!\staccato d''\staccato] } \tuplet 3/2 { ees''\staccato[ e''!\staccato f''\staccato] } fis''8[ g''16] r16) } \\ { \voiceTwo g'4. g'8 } >> \oneVoice r16 aes64([ c' ees' aes'] c''8) << { \voiceOne r8 c''8~ } \\ { \voiceTwo r16 ees'16([ d' c'!]) } >> \oneVoice | % p24_s5_b2
  << { \voiceOne \tuplet 3/2 { c''16([ a'!\staccato bes'\staccato] } \tuplet 3/2 { b'!\staccato[ c''\staccato d''\staccato] } d''8[ ees''16] r16) } \\ { \voiceTwo f'4. f'8 } >> \oneVoice r16 \once \override Beam.auto-knee-gap = ##f \stemUp \change Staff = "lh" ees64([ g bes \change Staff = "rh" f'] \stemNeutral aes'8) << { \voiceOne r8 aes'8~ } \\ { \voiceTwo r16 des'16([ c' b!]) } >> \oneVoice | % p24_s6_b1
  << { \voiceOne aes'32([ fis' g' aes'\staccato] a'!\staccato[ bes'\staccato b'!\staccato c''\staccato] d''[ c'' bes'! aes'!]) g'4.( fis'4) } \\ { \voiceTwo \change Staff = "lh" c'2^\markup { \italic "m.d." } c'32([ gis\staccato a!\staccato bes\staccato] b!\staccato[ c'\staccato cis'\staccato d'\staccato]) \change Staff = "rh" f'!16([ e' d' c']) } >> \oneVoice | % p24_s6_b2
  << { \voiceOne fis'32([ dis' e' f'\staccato] f'!\staccato[ g'\staccato gis'\staccato aes'\staccato] bes'[ aes' g' f'!]) f'4.( ees'4) } \\ { \voiceTwo c'4( b!4) \change Staff = "lh" c'32([ fis\staccato g\staccato aes\staccato] a!\staccato[ bes\staccato b!\staccato c'\staccato]) \change Staff = "rh" d'16([ c' b! c']) } >> \oneVoice | % p24_s7_b1
  d'32([ \grace { e'64[ d' c'] } d'32 e' f'] f'32[ \grace { g'64[ f' e'!] } f'32 g' aes'] bes'16[ aes' g' f']) << { \voiceOne ees'8.([ f'32 ees']) <b! d'>8 r8 } \\ { \voiceTwo c'4\> s8\! s8 } >> \oneVoice \bar "||" \key c \major | % p24_s7_b2

  % ===== PDF Page 25 (printed p. 21) =====
  <e' g' c'' e''>8.\f[ \voiceThree \change Staff = "lh" <e g>16] <e g>8.\trill([ f32 g32]) b32\rest <e g>32[ <f a> <g b>] \oneVoice \change Staff = "rh" <a c'>32[ <b d'> <c' e'> <d' f'>] <e' g'>32[ <f' a'> <g' b'> <a' c''>] <b' d''>32[ <c'' e''> <d'' f''> <e'' g''>] | % p25_s1_b1
  <f'' a''>8.[ \voiceThree \change Staff = "lh" <f a>16] <f a>8.\trill([ g32 a32]) b32\rest <f a>32[ <g b> <a c'>] \oneVoice \change Staff = "rh" <b d'>32[ <c' e'> <d' f'> <e' g'>] <f' a'>32[ <g' b'> <a' c''> <b' d''>] <c'' e''>32[ <d'' f''> <e'' g''> <f'' a''>] | % p25_s1_b2
  <d'' f'' a''>8.[ \voiceThree \change Staff = "lh" <d f a>16] <d f>8.\trill([ g32 a32]) b32\rest <g b>32[ <a c'> <b d'>] \oneVoice \change Staff = "rh" <c' e'>32[ <d' f'> <e' g'> <f' a'>] <g' b'>32[ <a' c''> <b' d''> <c'' e''>] <d'' f''>32[ <e'' g''> <f'' a''> <d'' b''>] | % p25_s2_b1
  <e'' c'''>16.[ g''32] \afterGrace g''8\trill( { fis''32[ g'']) } r16. g''32 \afterGrace g''8\trill( { f''!32[ g'']) } << { \voiceOne g''8 r8 g'8 r8 } \\ { \voiceTwo f''!32([ e'' d'' c''] b'[ a' g' fis'!]) f'!32([ e' d' c'] \change Staff = "lh" b[ a g f]) \change Staff = "rh" } >> \oneVoice | % p25_s2_b2
  \grace { c'32([ e' g']) } c''16.[ g'32] \afterGrace g'8\trill( { fis'!32[ g']) } r16. g'32 \afterGrace g'8\trill( { f'!32[ g']) } << { \voiceOne g'8 r8 \change Staff = "lh" g8 r8 \change Staff = "rh" } \\ { \voiceTwo f'!32([ e' d' c'] \change Staff = "lh" b[ a g fis!]) f!32([ e d c] b,[ a, g, f,]) \change Staff = "rh" } >> \oneVoice | % p25_s3_b1
  \change Staff = "lh" \voiceOne \scaleDurations 8/9 { e,64([ g, f, e, f, g, a, b, c] } \scaleDurations 8/7 { d64[ e f g a b c'] } \change Staff = "rh" d'64[ e' f' g' a' b' c'' d''] \tuplet 6/4 { \scaleDurations 2/1 { e''64[ f'' g'' a'' b'' c''']) } } \oneVoice  % p25_s3_b2
  << { \voiceOne des'''8 r8 ces''8 r8 } \\ { \voiceTwo \scaleDurations 2/1 { bes''64([ a'' g'' f'' e'' d'' c'' b'!] } \scaleDurations 2/1 { b'64[ a' g' f' e' d' c' bes]) } } >> \oneVoice | % p25_s4_b1_cont
  a16[ gis( a) cis'!(] d')[ e'( f') gis'!(] a'32)[ cis''!( d'') e''(] f'')[ gis''!( a'') b''(] c'''![) gis''!( a'') e''(] f'')[ cis''!( d'') gis'!(] | % p25_s4_b2
  g'4)( \scaleDurations 2/1 { a'64[ g' f'! e' f' g' a' b'] } c''64[ d'' c'' b' c'' d'' e'' f''] a''64[ g'' f'' e'' f'' g'' a'' b''] c'''32\staccato)[ b''\staccato a''\staccato g''\staccato] fis''32\staccato[ g''\staccato a''\staccato g''\staccato] | % p25_s5_b1
  gis''16([ a'' b'' a''] g''!32[ f'' e'' d''] cis''32.[ d''64 f''32. d''64]) << { \grace { c''!64([ d'' e'']) } \afterGrace c''2\trill { c''32([ d'']) } } { s4.\< s8\! } >> | % p25_s6_b1
  \tupletDown \tuplet 3/2 { c''16([^\fp c''\staccato b'\staccato] } \tuplet 3/2 { bes'\staccato a'\staccato bes'\staccato]) } \tupletNeutral << { \voiceOne \omit TupletNumber \omit TupletBracket \tuplet 6/4 { r16 g''16[\staccato( fis''\staccato f''!\staccato e''\staccato dis''\staccato]) } } \\ { \voiceTwo g'4 } >> \oneVoice <g' e''>16\staccato[\p <g' e''>\staccato] r16 <a'! f''>32([ <f' d''>] <e' c''>16\staccato[) <e' c''>\staccato] r16 <f' d''>32([ <d' b'>] | % p25_s6_b2
  \omit TupletNumber \omit TupletBracket \tuplet 6/4 { <e' c''>16\staccato[) <c'' c'''>\staccato\fp( <b' b''>\staccato <bes' bes''>\staccato <a' a''>\staccato <bes' bes''>\staccato]) } << { \voiceOne \omit TupletNumber \omit TupletBracket \tuplet 6/4 { <g' g''>16[ g''\staccato(\fp fis''\staccato f''!\staccato e''\staccato dis''\staccato]) } } \\ { \voiceTwo g'4 } >> \oneVoice \undo \omit TupletNumber \undo \omit TupletBracket <g' e'' g''>16\staccato[\p <g' e'' g''>\staccato] r16 <a'! f'' a''>32([ <f' d'' f''>] <e' c'' e''>16\staccato[) <e' c'' e''>\staccato] r16 <f' d'' f''>32([ <d' b' d''>] | % p25_s7_b1
  <c' e' c''>8) \grace { s32 } r8 e'8[ d'8] d'4( c'8) r8 \bar "|."  | % p25_s7_b2
}

lh = {
  \clef bass
  \key c \minor
  \time 4/4
  \override Score.TimeSignature.style = #'C
  \override DynamicTextSpanner.style = #'dashed-line
  \override TextSpanner.style = #'dashed-line

  % ===== PDF Page 20 (printed p. 16) =====
  \tuplet 3/2 { c,64[\sustainOn ees, g,] } \once \omit TupletNumber \once \omit TupletBracket \tuplet 3/2 { c64[ ees r64] } r16\sustainOff r8 r4 <d f aes b!>4 r4 | % p20_s1_b1
  <ees g c'>4 r4 << { \voiceOne <c'~ ees'>2 } \\ { \voiceTwo aes4\p g4 } >> \oneVoice | % p20_s1_b2
  << { \voiceOne c'4( f'4 d'4 b!4) } \\ { \voiceTwo f2 g2 } >> \oneVoice | % p20_s1_b3
  c4 r4 <ees, ees>4~\f <ees, ees>8. <c, c>16 | % p20_s2_b1
  <f, f>4( <aes, aes>4 <g, g>2^\markup { \italic "dim." }) | % p20_s2_b2
  c4 r8 r16. aes32(\staccato g8.\trill r32 f32\staccato ees8.\trill r32 d32) | % p20_s2_b3
  \tuplet 3/2 { c64[\p\sustainOn ees g] } \once \omit TupletNumber \once \omit TupletBracket \tuplet 3/2 { c'64[ ees' s] } r16\sustainOff r8 r4 r2 | % p20_s3_b1
  \tuplet 3/2 { aes,64[\sustainOn c ees] } \once \omit TupletNumber \once \omit TupletBracket \tuplet 3/2 { aes64[ s s] } r16\sustainOff r8 r4 r2 | % p20_s3_b2
  \tuplet 3/2 { f,64[\sustainOn aes, c] } \tuplet 3/2 { f64[ aes c'] } r16\sustainOff r8 r4 r2 | % p20_s4_b1
  r2 <g c' ees'>4( <g b! d'>8) r8 | % p20_s4_b2
  \tuplet 3/2 { c,64[\sustainOn ees, g,] } \tuplet 3/2 { c64[ ees g] } r16\sustainOff r8 c'4( b!4 bes8) r8 | % p20_s5_b1
  \tuplet 3/2 { aes,,64[\sustainOn c, ees,] } \tuplet 3/2 { aes,64[ c ees] } r16\sustainOff r8 aes4( g4 g8) r8 | % p20_s5_b2
  \tuplet 3/2 { f,,64[\sustainOn aes,, c,] } \tuplet 3/2 { f,64[ aes, c] } r16\sustainOff r8 g4( f!4 ees4) | % p20_s6_b1
  <d, d>2 <g, g>2 | % p20_s6_b2
  <c, c>2 <e! g bes c'>2 | % p20_s7_b1
  g4( g,8) r8 r2 | % p20_s7_b2
  << { \voiceOne r8 ees4 ees4 ees4 ees8 } \\ { \voiceTwo s8 ees,8([ g, bes,] g,[ ees, bes, g,]) } >> \oneVoice | % p20_s7_b3

  % ===== PDF Page 21 (printed p. 17) =====
  << { \voiceOne r8 ees4 ees4 ees4 ees8 } \\ { \voiceTwo s8 ees,8( aes, c aes, ees, c aes,) } >> \oneVoice | % p21_s1_b1
  << { \voiceOne r8 d4 d4 d4 d8 } \\ { \voiceTwo s8 ees,8( f, aes, f, ees, aes, f,) } >> \oneVoice | % p21_s1_b2
  ees,8 r8 <g bes ees'>8 r8 f'4( bes8) r8 | % p21_s2_b1
  <ees g>8 r8 <g, bes, ees>8 r8 <f, f>8( r8 bes,,8) r8 | % p21_s2_b2
  \voiceTwo ees,8 \oneVoice r8 r4 bes4( ees8) r8 | % p21_s3_b1
  aes,8 r8 <aes, c>8 r8 <aes, c f>8 r8 <aes, c f aes>8 r8 | % p21_s4_b1
  r16 <bes, ees g>16\staccato([ <bes, ees g>\staccato <bes, ees g>\staccato]) <bes, ees g>8 r8 <bes, ees g>8 r8 <bes, ees g>8 r8 | % p21_s4_b2
  <bes, ees f>8 r8 <bes, ees f>8 r8 \grace { s64*3 } <bes, ees aes>8\<[ <bes, ees aes> <bes, d aes> <bes, d aes>]\! | % p21_s5_b1
  <ees g>8\fp r8 <d, d>4(\fp <ees, ees>8)[ aes,] bes,[ bes,] | % p21_s5_b2
  <ees, ees>8\fp r8 <d, d>4(\fp <ees, ees>8)[ aes,] bes,[ bes,] | % p21_s6_b1
  ees8 r8 r4 <bes,, bes,>8 <bes,, bes,~>8( <ees, bes,>8) r8 \bar ":|." % p21_s6_b2
  \tuplet 3/2 { c,64([\sustainOn e,! g,] } \tuplet 3/2 { c64[ e! g]) } r16 \clef treble r8 <e'! g'>4(\sustainOff <f' aes'>8) r8 r4 \clef bass | % p21_s7_b1
  \tuplet 3/2 { g,64([\sustainOn bes, des] } \tuplet 3/2 { e!64[ g bes]) } r16 r8 \clef treble <g' bes' des''>4(\sustainOff <aes' c''>8) r8 r4 \clef bass | % p21_s7_b2

  % ===== PDF Page 22 (printed p. 18) =====
  \tuplet 6/4 { a,64[\sustainOn c ees fis! a! c'] } r16 \clef treble r8 <c' fis'! a'!>4~\p\sustainOff <c' fis' a'>8 r8 \clef bass <fis a! c' d'>8 r8 | % p22_s1_b1
  <g bes d'>4( <e g cis'>4\fz << { \voiceOne <a! d'>8) <fis! a>8( <g bes>8 cis'8 } \new Voice { \voiceTwo d2 } >> \oneVoice | % p22_s2_b1
  << { \voiceOne <a! d'>8) <fis! a>8( <g bes>8 cis'8 } \new Voice { \voiceTwo d2 } >> \oneVoice <d a d'>8)\sustainOn s8 d,8\staccato\sustainOff r8 | % p22_s2_b2
  g,,8([~ \scaleDurations 8/7 { g,,64\< bes,, d, g, bes, d g] } bes16.[\> c'64 bes a!16) g16\staccato\!] gis16.\sustainOn \clef treble cis'''!32([ d'''16]) r16 r16. \clef bass a,!32([ fis,!16.\sustainOff d,32]) | % p22_s3_b1
  g,,8([~ \scaleDurations 8/7 { g,,64\< bes,, d, g, bes, d g] } bes16.[\> c'64 bes a!16\staccato) g16\staccato\!] aes16.\sustainOn \clef treble e'''!32([ f'''16]) r16 r16. \clef bass aes,!32([ f,16.\sustainOff d,32]) | % p22_s4_b1
  b,,!8([~ \scaleDurations 4/3 { b,,64\< d, g, b,! d g] } b!16.[\> c'64 b! a!16\staccato) g16\staccato\!] c'16.\sustainOn \clef treble d'''32([ ees'''16]) r16 \clef bass aes,!16.\sustainOff\sustainOn \clef treble d'''32([ ees'''16]) r16 \clef bass | % p22_s5_b1
  g,16.\sustainOff\sustainOn \clef treble d'''32([ ees'''!16]) r16 \clef bass ges,16.\sustainOff\sustainOn \clef treble c'''32([ des'''!16]) r16 \clef bass ees,16.\sustainOff\sustainOn \clef treble bes''32([ c'''16]) r16 \clef bass f,16.\sustainOff\sustainOn \clef treble bes''32([ c'''16]) r16 \clef bass | % p22_s6_b1
  \tuplet 6/4 { bes,32^\markup { \italic legato }[\sustainOff\sustainOn des f bes f des] } \tuplet 6/4 { bes,32[ des f bes f des] } \tuplet 6/4 { bes,32[\sustainOff\sustainOn des f bes f des] } \tuplet 6/4 { bes,32[\sustainOff\sustainOn des f bes f des] } \tuplet 6/4 { bes,32[\sustainOff\sustainOn des f bes f des] } \tuplet 6/4 { bes,32[ des f bes f des] } \tuplet 6/4 { bes,32[ des f bes f des] } \tuplet 6/4 { bes,32[\sustainOff des f bes f des] } | % p22_s7_b1

  % ===== PDF Page 23 (printed p. 19) =====
  \tuplet 6/4 { c32[\sustainOn ees f a! f ees] } \tuplet 6/4 { c32[ ees f a! f ees] } \tuplet 6/4 { c32[\sustainOff\sustainOn ees f a! f ees] } \tuplet 6/4 { c32[\sustainOff\sustainOn ees f a! f ees] } \tuplet 6/4 { c32[\sustainOff\sustainOn ees f a! f ees] } \tuplet 6/4 { c32[ ees f a! f ees] } \tuplet 6/4 { c32[ ees f a! f ees] } \tuplet 6/4 { c32[\sustainOff ees f a! f ees] } | % p23_s1_b1
  \tuplet 6/4 { des32[\sustainOn f bes des' bes f] } \tuplet 6/4 { des32[ f bes des' bes f] } \tuplet 6/4 { des32[\sustainOff\sustainOn f bes des' bes f] } \tuplet 6/4 { des32[\sustainOff\sustainOn f bes des' bes f] } \tuplet 6/4 { des32[\sustainOff\sustainOn f bes des' bes f] } \tuplet 6/4 { des32[ f bes des' bes f] } \tuplet 6/4 { des32[ f bes des' bes f] } \tuplet 6/4 { des32[\sustainOff f bes des' bes f] } | % p23_s2_b1
  \tuplet 6/4 { e32[\sustainOn g bes c' bes g] } \tuplet 6/4 { e32[ g bes c' bes g] } \tuplet 6/4 { e32[\sustainOff\sustainOn g bes c' bes g] } \tuplet 6/4 { e32[\sustainOff\sustainOn g bes c' bes g] } \tuplet 6/4 { f32[\sustainOff\sustainOn aes c' f' c' aes] } \tuplet 6/4 { f32[ aes des' f' des' aes] } \tuplet 6/4 { e32[\sustainOff\sustainOn_\markup { \italic "simile" } g c' e' c' g] } \tuplet 6/4 { e32[ g c' e' c' g] }\sustainOff | % p23_s3_b1
  \tuplet 6/4 { f32[ aes c' f' c' aes] } \tuplet 6/4 { f32[ aes des' f' des' aes] } \tuplet 6/4 { e32[ g c' e' c' g] } \tuplet 6/4 { e32[ g c' e' c' g] } \tuplet 6/4 { ees!32[ ges a! c' a! ges] } \tuplet 6/4 { ees32[ ges a! c' a! ges] } \tuplet 6/4 { des32[ f bes des' bes f] } \tuplet 6/4 { d32[ f aes d' aes f] } | % p23_s4_b1
  \tuplet 6/4 { c32[ ees aes c' aes ees] } \tuplet 6/4 { g,32[ bes, ees g ees bes,] } \tuplet 6/4 { aes,32[ c ees aes ees c] } \tuplet 6/4 { aes,32[ c ees aes ees c] } \tuplet 6/4 { aes,32[ c ees aes ees c] } \tuplet 6/4 { aes,32[ c ees aes ees c] } \tuplet 6/4 { aes,32[ c ees aes ees c] } \tuplet 6/4 { aes,32[ c ees aes ees c] } | % p23_s5_b1
  g,16.[ g32( a!16.) fis32(] g16.[) c,32( b,,!16. g,,32)] c,16.[ g32( c'16.) fis32(] g16.[) g,32( ees,16. c,32)] | % p23_s6_b1
  b,,!16.[ g32( d'16.) fis32(] g16.[) d,32( b,,!16. g,,32]  % p23_s6_b2
  c,16.[) g32( ees'16.) b!32(] c'16.[) g,32( ees,16. c,32] | % p23_s7_b1_cont
  g,,8)\staccato\sustainOn r16 \tuplet 3/2 { g32[ d b,!] } \tuplet 6/4 { g,32[ d, b,,! g,, b,, d,] } \tuplet 6/4 { g,32[ b,! d g] r32 r32 } r2\sustainOff | % p23_s7_b2

  % ===== PDF Page 24 (printed p. 20) =====
  \tuplet 3/2 { c,64[\f\sustainOn( ees, g,] } \tuplet 3/2 { c64[ ees) r64] } r16 r8 r4\sustainOff <d f aes b!>4 r4 | % p24_s1_b1
  <ees g c'>4 r4 << { \voiceOne <c'~ ees'>2 } \\ { \voiceTwo aes4(\p g4 } >> \oneVoice | % p24_s1_b2
  << { \voiceOne c'4( f'4 d'4 b!4 } \\ { \voiceTwo f2) g2 } >> \oneVoice | % p24_s1_b3
  << { \voiceOne c'4) } \\ { \voiceTwo c4 } >> \oneVoice r4 <g,, g,>4~\f <g,, g,>8. <ees,, ees,>16 | % p24_s2_b1
  <aes,, aes,>4( <c, c>4 <bes,, bes,>2^\markup { \italic "dim." } ) | % p24_s2_b2
  <ees, ees>4\p r4 \tuplet 3/2 { ees,64[\sustainOn( g, bes,] } \tuplet 3/2 { ees64[ g bes)] } r16 r8 c'4~\sustainOff | % p24_s3_b1
  c'4~ c'8 r8 \tuplet 3/2 { c,64[\sustainOn( ees, g,] } \tuplet 3/2 { c64[ ees g)] } r16 r8 aes4(\sustainOff | % p24_s3_b2
  a!4) aes8 r8 \tuplet 3/2 { aes,,64[\sustainOn( c, f,] } \tuplet 3/2 { aes,64[ c ees)] } r16 r8 g4\sustainOff | % p24_s4_b1
  <g, g ees'>4 <g bes ees'>8 r8 <f aes d'>8 r8 <ees bes ees'>8 r8 | % p24_s4_b2
  <bes, d aes>4~ <bes, d aes>8 r8 \tuplet 3/2 { c,64[\sustainOn( ees, g,] } \tuplet 3/2 { c64[ ees g)] } r16 r8 aes4(\sustainOff | % p24_s5_b1
  a!4) aes8 r8 \tuplet 3/2 { aes,,64[\sustainOn( c, f,] } \tuplet 3/2 { aes,64[ c ees)] } r16 r8 g4~\sustainOff | % p24_s5_b2
  g4~ g8 r8 \tuplet 3/2 { g,,64[\sustainOn( bes,, d,] } \tuplet 3/2 { f,64[ aes, c)] } r16 r8 g4\sustainOff | % p24_s6_b1
  g!4 ges4 <d, d>2 | % p24_s6_b2
  <g, g>2\sustainOn <c, c>2\sustainOn | % p24_s7_b1
  <ees g c'>2\(\sustainOff g4\)( g,8) r8 \bar "||" \key c \major | % p24_s7_b2

  % ===== PDF Page 25 (printed p. 21) =====
  << { \voiceOne r8 c4 c8~ c8 c4 c8 } \\ { \voiceTwo s8 c,8([ e, g,] e,[ c, g, e,]) } >> \oneVoice | % p25_s1_b1
  << { \voiceOne r8 c4 c8~ c8 c4 c8 } \\ { \voiceTwo s8 c,8([ f, a,] f,[ c, a, f,]) } >> \oneVoice | % p25_s1_b2
  << { \voiceOne r8 b,4 b,8~ b,8 b,4 b,8 } \\ { \voiceTwo s8 c,8([ d, g,] d,[ c, g, d,]) } >> \oneVoice | % p25_s2_b1
  c,8 r8 <e g c'>8 r8 d'4( g8) r8 | % p25_s2_b2
  \grace { s32*3 } <c e g>8 r8 <c, g, c>8 r8 d4( g,8) r8 | % p25_s3_b1
  \voiceTwo <c, e,>2 \oneVoice  % p25_s3_b2
  g4( c8) r8 | % p25_s4_b1_cont
  f,8 r8 <f, a,>8 r8 <f, a, d>8 r8 <f, a, d f>8 r8 | % p25_s4_b2
  r16 <g, c e>16\staccato([ <g, c e>\staccato <g, c e>\staccato]) <g, c e>8 r8 <g, c e>8 r8 <g, c e>8 r8 | % p25_s5_b1
  <g, c d>8 r8 <g, c d>8 r8 \grace { s64*3 } <g, c f>8[ <g, c f> <g, b, f> <g, b, f>] | % p25_s6_b1
  <c e>8 r8 <c, c>4~ <c, c>8[ f, g, g,] | % p25_s6_b2
  <c c'>4 \omit TupletNumber \omit TupletBracket \tuplet 6/4 { b16[ g'\staccato( fis'\staccato f'!\staccato e'\staccato dis'\staccato]) } \undo \omit TupletNumber \undo \omit TupletBracket << { \voiceOne e'8 s8 s4 } \\ { \voiceTwo c'8[ g] g[ g,] } >> \oneVoice | % p25_s7_b1
  << { \voiceOne s8 \grace { g32 } g16.\trill\pp([ fis64 g64]) s8 <f! b>8 <f b>4( e8) s8 } \\ { \voiceTwo c8 \grace { s32 } r8 r8 <g,, g,>8 << { g,4~ g,8 } \\ { g,,4( c,8) } >> r8 } >> \oneVoice | % p25_s7_b2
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
    \tempo 4 = 52
  }
}
