\version "2.26.0"

% Source: Wolfgang Amadeus Mozart — Rondo in A minor, K. 511
% Edition: Fantasien und Rondos für Pianoforte, Universal Edition U.E. 238 (plate U.E. 238. 339),
%          Wien-Leipzig, 1900, ed. Ignaz Brüll (1846-1907).
% License: Public Domain (globally PD: composer d. 1791, editor d. 1907, pub. 1900).
% Commons: https://upload.wikimedia.org/wikipedia/commons/f/f7/Fantasien_und_Rondos_-_fur_Pianoforte%281900%29_--_BY-NLB-br0000219474_--_6344826.pdf
% Source PDF SHA-256: bd4c37dec8304ffaf99bee77a98f41aab35934bbafc7a051b55dfd3b3f3dc459
% PDF pp. 46-53 (printed pp. 42-49), 53 systems, 182 bars.
% Editorial notes: Ignaz Brüll editorial fingerings omitted; Mozart's printed dynamics, hairpins,
% slurs, ties, articulations, pedal markings, grace notes, trills, turns, and key/clef changes kept.
% Note: F major episode (mm. 31-70) stays at 0 sharps/flats (flats explicit) per Brüll 1900;
% A major episode (mm. 89-128) uses 3 sharps with repeat volta around mm. 89-96 (p50_s1_p..p50_s3_b3).

\header {
  title = "Rondo in A minor, K. 511"
  composer = "Wolfgang Amadeus Mozart"
  opus = "K. 511"
  source = "Universal Edition U.E. 238 (1900), ed. Ignaz Brüll — Public Domain"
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
  \key a \minor
  \time 6/8
  \tempo "Andante"
  \override DynamicTextSpanner.style = #'dashed-line

  % ===== Page 46 =====
  \partial 8 e''8\p | % pickup
  \grace { dis''32( e'' } f''8. dis''16 e''8 a'8) r8 a'8 | % m.1
  bes'4(\cresc b'8 c''8) r8 cis''8 | % m.2
  d''4( dis''8 e''8) r8 a''8\p | % m.3
  a''16( g'' f'' e'' d'' c'') a'8( gis'8 e''8) | % m.4
  \grace { dis''32( e'' } f''8. dis''16 e''8 a'8) r8 a'8 | % m.5
  c''8(\cresc bes'8 b'8 d''8 c''8) r16 cis''16 | % m.6
  d''8( c''8 e''8 d''8 a''8-\tweak outside-staff-priority #200 ^\turn -\tweak outside-staff-priority #100 ^\markup { \fontsize #-4 \sharp }) r16 a'16\p | % m.7
  << { c''8.( d''16 b'8) a'8 r8 c''8 } \\ { a'4 gis'8 a'8 s4 } >> | % m.8
  \grace { b'32( c'' } c''8. a'16 b'8) e''4\tenuto c''32( b' a' g') | % m.9
  g'8( a'32 g' fis' g' b'16 a') g'8\f r8 f'16.\trill^\markup { \fontsize #-4 \natural }( e'64 f') | % m.10
  g'8\staccato( c''8\staccato e''8\staccato) g''8.\tenuto\>( f''32 e'' d'' c'' b' a'\!) | % m.11
  g'8\staccato(\p fis'8\staccato f'!8\staccato e'8\staccato) r8 e''8 | % m.12
  e''8( d''8 d''8\staccato) d''8 e''32( d'' cis'' d'') e''16( c''!16) | % m.13
  a'4.->(~ a'8 \grace { b'32 a' gis' } a'16 c''32 b' d'' c'' b' a') | % m.14
  g'8\p( g''8\staccato g''8\staccato g''8\staccato g''8\staccato g''8\staccato) | % m.15
  e''4->(~ e''16 f''32 e'' e''8\staccato) r8 e''8 | % m.16
  e''8( d''8 d''8\staccato) d''8 e''32( d'' cis'' d'') e''16( c''!16) | % m.17
  a'4(~ a'32 b' a' gis' a' b' a' gis' a' b' c'' b' d'' c'' b' a') | % m.18
  g'!8\f(\staccato b'8\staccato d''8\staccato g''8\staccato c'''8\staccato) r16 c'''16 | % m.19
  \afterGrace d''2.\startTrillSpan\> { c''32( d'') } | % m.20
  c''4.~\stopTrillSpan\dim c''8 b'8\staccato c''8\staccato | % m.21
  \grace { cis''32( d'' e'' } d''4.~) d''8 cis''8\staccato d''8\staccato | % m.22
  \grace { dis''32( e'' } f''8.\p dis''16 e''8 a'8) r8 a'8 | % m.23
  c''8(\cresc bes'8 b'8 d''8 c''8) r16 cis''16\staccato | % m.24
  d''8( c''8 cis''8 e''8 d''8) r16 a''16\staccato\p | % m.25
  a''16( g'' f'' e'' d'' c'') a'8( gis'8 e''8) | % m.26
  dis''16( e'' f'' e'' d'' e'') e''8( a'8) r16 a'16-\tweak outside-staff-priority #200 ^\turn -\tweak outside-staff-priority #100 ^\markup { \fontsize #-4 \sharp } | % m.27
  c''8(\cresc bes'8. b'16-\tweak outside-staff-priority #200 ^\turn -\tweak outside-staff-priority #100 ^\markup { \fontsize #-4 \sharp }) d''8( c''8. cis''16\turn) | % m.28
  d''8( c''8 e''8) \tuplet 3/2 { d''16\staccato( a''\staccato g''\staccato } \tuplet 3/2 { f''\staccato e''\staccato d''\staccato } \tuplet 3/2 { c''\staccato b'\staccato a'\staccato) } | % m.29
  <>\! << { \grace { d''32( b' a' } c''8.\p d''16 b'8) a'8 r8 c''8 } \\ { a'4 gis'8 a'8 s4 } >> | % m.30

  % ===== Page 47 =====
  << { \grace { b'32( c'' d'' } c''2.~_\markup { \italic cresc. }) } \\ { r16 e'16( f' g' a' bes' a' bes' a' g' f' ees') } >> | % m.31
  << { c''8(\f bes' a') g'8(\p f' e') } \\ { f'16 g'! a' f' c' g' bes d' a c' g c' } >> | % m.32
  << { s16_\markup { \italic cresc. } s8 s8. c''4. } \\ { f'16( e' f' g' a' bes') a'16( bes' a' g' f' ees') } >> | % m.33
  << { c''8(\f bes' a') g'8(\p f' e') } \\ { f'16 g'! a' f' c' g' bes d' a c' g c' } >> | % m.34
  << { f'8( a' cis''_\markup { \italic cresc. } d'' f'' a'') } \\ { a16 c' c' f' g' a' a' b' b' c'' c'' e'' } >> | % m.35
  << { g''4.(\f f''8\p e'' d'') } \\ { d''16 f'' d'' f'' e'' c'' g' c'' f' b' f' b'! } >> | % m.36
  << { c''2.~ } \\ { e'16( c'' b'! bes' a' gis' a' c'' b'! bes' a' gis') } >> | % m.37
  << { c''8(\f g'' e'') d''8( c'' b'!) } \\ { a'16 b'! c'' g' g'! c'' f' a' e' a' d' a' } >> | % m.38
  << { c''2.~ } \\ { e'16(\p c'' b'! bes' a' gis' a' c'' b'! bes' a' gis') } >> | % m.39
  << { c''8(\f a'' f'') f''8(\> e'' d'')\! } \\ { a'16 b'! c'' e'' c'' e'' a' c'' g' b' f' b' } >> | % m.40
  << { c''8(\p c'' d'' c''8) r8 c''8\f } \\ { e'16 g' e' g' f' g' e'8 s4 } >> | % m.41
  << { r8 r8 ees''8 \grace { b'32( c'' d'' } c''8.) r16 a''8~ } \\ { \grace { g'32( a' b' } c''2.) } >> | % m.42
  << { <c'' a''>8( <a' fis''> <bes' g''> <a' ees''> <bes' d''> c'') } \\ { b'8 s8 r8 g'4 fis'8 } >> | % m.43
  << { r8 r8 des''8 \grace { a'32( bes' c'' } c''8.) r16 g''8~ } \\ { \grace { g'32( aes' bes' } bes'2.) } >> | % m.44
  << { <bes' g''>8( <g' e''!> <a' f''> <g' d''!> <a' c''> bes') } \\ { a'8 s8 r8 f'4 e'8 } >> | % m.45
  << { bes'4.\p bes'4. } \\ { r16 e'16( f' c' des' aes) r16 f'16( g' d'! ees' aes) } >> | % m.46
  << { b'!4. des''4._\markup { \italic cresc. } } \\ { r16 f'16( ges' d'! ees' a!) r16 g'16( aes' e'! f' b!) } >> | % m.47
  << { d''!4. d''!4.\f } \\ { r16 g'!16( aes' e'! f' b!) r16 a'16( bes' e'! f' b!) } >> | % m.48
  << { r16 b'16(\p a'! aes' g' aes') b'16( a'! aes' a'! g' aes') } \\ { r4 <f' g'>8( <e' g'>8) r8 <f' g'>8 } >> | % m.49
  << { <e' g'>8 r8 <c' f'>8( <c' f'>8) r16 <c' f'>8( <c' f'>16) } \\ { s2. } >> | % m.50
  g''16( aes'' a'' bes'' b'' c'''\staccato) g''16( aes'' a'' bes'' b'' c'''\staccato) | % m.51
  << { s16*5 c''4. s16 } \\ { g'16( aes' a' bes' b' s16) r16 e'16(_\markup { \italic cresc. } f' fis' g' a') } >> | % m.52

  % ===== Page 48 =====
  << { des''4.( c''8) c''8\staccato c''8\staccato } \\ { r16 b16_\markup { \italic "m.s." }( c' cis' d' dis') e'8_\markup { \italic "m.d." } r8 r8 } \\ { \voiceFour \stemDown bes'4.( bes'8) s4 } >> | % m.53
  << { \grace { b'!32( c'' d'' } c''2.~_\markup { \italic cresc. }) } \\ { r16 e'16(\p f' g' a' bes' a' bes' a' g' f' ees') } >> | % m.54
  << { c''8(\f bes' a') g'8(\p f' e') } \\ { f'16 g'! a' f' c' g' bes d' a c' g c' } >> | % m.55
  << { s16_\markup { \italic cresc. } s8 s8. c''4. } \\ { f'16( e' f' g' a' bes') a'16( aes' g' f' fis' ees') } >> | % m.56
  << { c''8(\f bes' a') g'8(\p f' e') } \\ { d'16 cis' d' e'! f'! c' bes d' a c' g c' } >> | % m.57
  << { g'8( b' d''_\markup { \italic cresc. } g'' bes'' d''') } \\ { b16 d' d' f' fis' a' bes' d'' d'' g'' g'' bes'' } >> | % m.58
  << { c'''4.(\f c'''16 bes'' a''8 g'') } \\ { f''16( bes'' f'' a'' a'' e'') c'' f'' c'' e'' bes' e'' } >> | % m.59
  << { g''2. } \\ { a'16( f'' e'' ees'' d'' cis'') d''16( f'' e''! ees'' d'' cis'') } >> | % m.60
  << { d''8(\f bes'' a'') g''8( f'' e'') } \\ { d''16 e''! f'' c'' b'! f'' bes' d'' a' d'' g' c'' } >> | % m.61
  << { f''8(\p f'4) f'4. } \\ { a'16( f' e' ees' d' cis') d'16( f' e'! ees' d' cis') } >> | % m.62
  << { g'8(\f e'' c'') bes'8( a' g') } \\ { d'16 f' e'! bes' g' a' e' g' c' g' bes e' } >> | % m.63
  << { f'8( a' c'' f'' a'') r8 } \\ { a16 c' c' f' f' a' a' c'' c'' f'' r8 } >> | % m.64
  << { g'8( a' cis'' g'' cis''') r8 } \\ { a16 cis' cis' g' g' a' a' cis'' g'' a'' r8 } >> | % m.65
  << { f'8( a' d'' f'' a'') r8 } \\ { a16 d' d' f' f' a' a' d'' d'' f'' r8 } >> | % m.66
  << { b'!8(\f e'' e'' b''! d''') r8 } \\ { d'16 e' e' b' b' d'' d'' e'' e'' b'' r8 } >> | % m.67
  << { c''8( e'' a'' c''' e''') r8 } \\ { e'16 a' a' c'' c'' e'' e'' a'' a'' c''' r8 } >> | % m.68
  << { bes''4. a''4. } \\ { r16 e''16( f'' cis'' d'' bes') r16 dis''16( e'' b'! c''! a') } >> | % m.69
  << { gis''4. a''4. } \\ { r16 dis''16( e'' ais' b' gis') r16 dis''16( e'' a' b'! g'!) } >> | % m.70

  % ===== Page 49 =====
  << { bes''4. a''4. } \\ { r16 e''16( f''16 cis''16 d''16 bes'16) r16 dis''16( e''16 b'!16 c''!16 a'16) } >> | % p49_s1_b1
  << { \voiceOne gis''4(\cresc g''!8) fis''4( f''!8) } \new Voice { \voiceTwo r16 cis''16( d''!16 a'16 bes'16 g'16) r16 b'!16( c''!16 gis'16 a'16 f'16) } >> \oneVoice | % p49_s1_b2
  << { \voiceOne e''4.( e''4) dis''8( } \new Voice { \voiceTwo r16 ais'16( b'16 fis'16 g'!16 e'16) a'!16( gis'16 a'16 b'16 c''16 a'16) } >> \oneVoice | % p49_s1_b3
  << { \voiceOne e''4.\f) dis''4.( } \new Voice { \voiceTwo r16 gis'16( b'16 fis'16 gis'16 e'16) r16 a'16( c''16 fis'16 g'!16 fis'16) } >> \oneVoice | % p49_s2_b1
  << { \voiceOne e''4.) dis''4. } \new Voice { \voiceTwo r16 gis'16( b'16 fis'16 gis'16 e'16) r16 a'16( c''16 fis'16 g'!16 fis'16) } >> \oneVoice | % p49_s2_b2
  r16\p e''16( dis''16 d''!16 cis''16 c''!16) b'16( e''16 dis''16 d''!16 cis''16 c''!16) | % p49_s3_b1
  b'8 r8 <e' a'>8( <e' gis'>8) r8 <e' a'>8( | % p49_s3_b2
  \grace { <e' gis'>16) } a''16( b''16 bis''16 b''16 c'''16 cis'''16) e'''16\staccato( a''16 b''!16 bis''16 c'''!16 cis'''16) | % p49_s4_b1
  << { \voiceOne s4. d''4.( } \new Voice { \voiceTwo e'''16\staccato g'16( a'16 ais'16 b'16 cis''16) r16 gis'16( a'16 ais'16 b'16 c''!16) } >> \oneVoice | % p49_s4_b2
  << { \voiceOne d''4.) <gis' b' d''>8 e''8\staccato( e''8\staccato) } \new Voice { \voiceTwo r16 dis'16( e'16 f'16 fis'16 g'16) s8 s4 } >> \oneVoice | % p49_s4_b3
  \grace { dis''32( e'') } f''8.(\p dis''16 e''8) a'8 r8 a'8 | % p49_s5_b1
  bes'4(\cresc b'!8) b'8 r8 cis''8 | % p49_s5_b2
  d''4( dis''8) dis''8 r8 a''8\p | % p49_s5_b3
  g''16( f''16) e''16( d''16) c''16( b'16) a'8( gis'8) e''8 | % p49_s5_b4
  \grace { dis''32( e'' f'') } e''8.( dis''16 e''8) a'8 r8 a'8 | % p49_s5_b5
  r16 b'8(\cresc bes'16) r16 b'!16 r16 c''8( b'16) r16 cis''16 | % p49_s6_b1
  r16 d''8( c''16) r16 e''16 e''32\f( fis''32 g''32 gis''32 a''32 g''!32 f''!32 e''32 d''32 c''32 b'32 a'32) | % p49_s6_b2
  \set Score.measureLength = #5/8 \grace { d''32( b' a') } << { c''8.(\p d''16 b'8) a'8 r8 } \\ { a'4 gis'8 a'8 s8 } >> \key a \major  % p49_s6_b3

  % ===== Page 50 =====
  \repeat volta 2 {
  \set Score.measureLength = #1/8 cis''8_\markup { \italic dolce } | % p50_s1_p
  \set Score.currentBarNumber = #89 \set Score.measureLength = #6/8 \grace { d''32( cis'' b') } cis''8.( d''16\staccato) <gis' b'>8\staccato a'8 r8 <a' fis''>8\f | % p50_s1_b1
  \grace { e''32( d'' cis'' bis') } << { d''8.( e''16\staccato) c''!8\staccato b'8 r8 <b' b''>8\p\staccato } \\ { b'4 a'8 gis'8 s8 s8 } >> | % p50_s1_b2
  <cis'' cis'''>8\staccato r8 <c''! c'''!>8\f\staccato <c''! c'''!>8\staccato r8 <b' b''>8\p\staccato | % p50_s1_b3
  << { b''16( ais''16 a''!16 gis''16 fis''16 a''16) e''8 fis''32( e''32 dis''32 e''32) fis''16( e''16) } \\ { b'4 r8 s4. } >> | % p50_s1_b4
  \tuplet 3/2 { e''16\staccato( a'16\staccato b'16\staccato) } \tuplet 3/2 { cis''!16\staccato d''16\staccato e''16\staccato } \tuplet 3/2 { fis''16\staccato gis''16\staccato ais''16\staccato } \tuplet 3/2 { b''16( cis'''16 a''16) } \tuplet 3/2 { b''16( cis'''16 a''16) } \tuplet 3/2 { b''16( cis'''16 a''16) } | % p50_s2_b1
  \tuplet 3/2 { b''16\f\staccato e'''16\staccato dis'''16\staccato } \tuplet 3/2 { cis'''16\staccato\> b''16\staccato a''!16\staccato } \tuplet 3/2 { gis''16\staccato fis''16\staccato e''16\staccato } \tuplet 3/2 { dis''16(\! cis''16 b'16) } \tuplet 3/2 { ais'16( b'16 c''!16) } \tuplet 3/2 { cis''16( d''!16 dis''16) } | % p50_s2_b2
  \tuplet 3/2 { e''16\p\staccato( a'16\staccato b'16\staccato) } \tuplet 3/2 { cis''!16\staccato d''16\staccato e''16\staccato } \tuplet 3/2 { fis''16\staccato gis''16\staccato ais''16\staccato } \tuplet 3/2 { b''16( cis'''16 a''16) } \tuplet 3/2 { b''16( cis'''16 a''16) } \tuplet 3/2 { b''16( cis'''16 a''16) } | % p50_s3_b1
  \tuplet 3/2 { b''16\f\staccato e'''16\staccato dis'''16\staccato } \tuplet 3/2 { cis'''16\staccato\> b''16\staccato a''!16\staccato } \tuplet 3/2 { gis''16\staccato fis''16\staccato e''16\staccato } \tuplet 3/2 { dis''16(\! cis''16 b'16) } \tuplet 3/2 { ais'16( b'16 c''!16) } \tuplet 3/2 { cis''16( d''!16 dis''16) } | % p50_s3_b2
  \set Score.measureLength = #5/8 e''16.\p( b'32 gis''16. b'32 b''16. b'32) e''8\staccato r8 | % p50_s3_b3
  }
  \set Score.measureLength = #1/8 <cis'' e''>8\p | % p50_s4_p
  \set Score.currentBarNumber = #98 \set Score.measureLength = #6/8 \grace { cis''32( d'' e'') } <cis'' e''>8.( <b' d''>16 <ais' cis''>8) <ais' cis''>8\staccato r8 <d'' f''!>8 | % p50_s4_b1
  \grace { e''32( f''! g''!) } <e'' g''!>8.(\cresc <d'' f''!>16 <c''! e''>8) <c''! e''>8\staccato r8 r8 | % p50_s4_b2
  << { \voiceOne d''4.\f( d''8 c''8 g''!8) } \new Voice { \voiceTwo r8 f'8( g'!8) gis'8( a'8) r8 } >> \oneVoice | % p50_s4_b3
  e''16( b'16 a''16\staccato a''16\staccato a''16\staccato a''16\staccato) a''16( d''16 a''16\staccato a''16\staccato a''16\staccato a''16\staccato) | % p50_s4_b4
  a''16( e''16 e''16 a''16 a''16 cis''16) cis''16( e''16 e''16 a'16 a'16 cis''16) | % p50_s5_b1
  a'4. a'16( gis'16 a'16 ais'16 b'16 cis''16) | % p50_s5_b2
  cis''8.\( \grace { d''32( cis'' b' cis'') } d''16\staccato\) <gis' b'>8\staccato a'16\staccato(\cresc cis'''16\staccato b''16\staccato a''16\staccato gis''16\staccato fis''16\staccato) | % p50_s5_b3
  e''32\f( fis''32 e''32 dis''32) e''16\staccato( dis''16\staccato e''16\staccato d''!16\staccato) b'8 r8 e'16(\p e''16) | % p50_s5_b4
  fis'16( fis''16) r8 f'!16(\f f''!16) f'!16( f''!16) r8 e'16(\p e''16) | % p50_s6_b1
  e''16\staccato( a''16\staccato fis''16\staccato f''!16\staccato) dis''32( fis''32 e''32 b'32) a'8 b'32( a'32 gis'32 a'32) cis''16( b'16) | % p50_s6_b2
  \tuplet 3/2 { a'16\staccato e'16\staccato fis'16\staccato } \tuplet 3/2 { gis'16\staccato a'16\staccato b'16\staccato } \tuplet 3/2 { cis''16\staccato d''16\staccato dis''16\staccato } \tuplet 3/2 { e''16( fis''16 d''16) } \tuplet 3/2 { e''16( fis''16 d''16) } \tuplet 3/2 { e''16( fis''16 d''16) } | % p50_s6_b3
  \tuplet 3/2 { e''16\f\staccato a''16\staccato fis''16\staccato } \tuplet 3/2 { e''16\staccato\> d''16\staccato c''!16\staccato } \tuplet 3/2 { b'16\staccato a'16\staccato gis'16\staccato } \tuplet 3/2 { a'16(\! gis'16 fis'16) } \tuplet 3/2 { eis'16( fis'16 g'!16) } \tuplet 3/2 { fis'16( g'!16 gis'16) } | % p50_s7_b1
  \tuplet 3/2 { a'16\p\staccato e'16\staccato fis'16\staccato } \tuplet 3/2 { gis'16\staccato a'16\staccato b'16\staccato } \tuplet 3/2 { cis''16\staccato d''16\staccato dis''16\staccato } \tuplet 3/2 { e''16( fis''16 d''16) } \tuplet 3/2 { e''16( fis''16 d''16) } \tuplet 3/2 { e''16( fis''16 d''16) } | % p50_s7_b2

  % ===== Page 51 =====
  \tuplet 3/2 { e''16\staccato( a''16\staccato gis''16\staccato) } \tuplet 3/2 { fis''16\staccato( e''16\staccato d''16\staccato) } \tuplet 3/2 { cis''16\staccato( b'16\staccato a'16\staccato) } \tuplet 3/2 { gis'16( fis'16 e'16) } \tuplet 3/2 { dis'16( e'16 f'16) } \tuplet 3/2 { fis'16( g'16 gis'16) } | % p51_s1_b1
  a'8 r8 r8 <cis' e' a'>4.~ | % p51_s1_b2
  <cis' e' a'>8 r8 r8 <a cis' e' a'>4.~ | % p51_s1_b3
  <a cis' e' a'>8 r8 r8 <a e' g' a'>4. | % p51_s2_b1
  r16 eis'16( fis'16 \tuplet 3/2 { g'32 gis'32 a'32 } ais'32 b'32 bis'32 cis''32 d''32\> dis''32 e''32 eis''32 fis''32 g''32 gis''32 a''32 \tuplet 3/2 { ais''16 b''16 cis'''16\! }) | % p51_s2_b2
  \tuplet 3/2 { cis'''16\p( gis''16 eis''16) } \tuplet 3/2 { cis''16( gis''16 eis''16) } \tuplet 3/2 { cis'''16( gis''16 eis''16) } \tuplet 3/2 { bis''16( a''16 dis''16) } \tuplet 3/2 { ais'16( a''16 dis''16) } \tuplet 3/2 { bis''16( a''16 dis''16) } | % p51_s3_b1
  \tuplet 3/2 { cis'''16( gis''16 eis''16) } \tuplet 3/2 { cis''16( gis''16 eis''16) } \tuplet 3/2 { cis'''16( gis''16 eis''16) } \tuplet 3/2 { bis''16( a''16 dis''16) } \tuplet 3/2 { ais'16( a''16 dis''16) } \tuplet 3/2 { bis''16( a''16 dis''16) } | % p51_s3_b2
  \tuplet 3/2 { cis'''16( gis''16 eis''16) } \tuplet 3/2 { cis''16( gis''16 eis''16) } \tuplet 3/2 { b''16( gis''16 eis''16) } \tuplet 3/2 { ais''16(\cresc g''16 e''16) } \tuplet 3/2 { ais'16( g''16 e''16) } \tuplet 3/2 { a''16( g''16 e''16) } | % p51_s3_b3
  \tuplet 3/2 { a''16( f''16 d''16) } \tuplet 3/2 { a'16( d''16 f''16) } \tuplet 3/2 { g''16( e''16 c''16) } \tuplet 3/2 { g'16( c''16 e''16) } \tuplet 3/2 { gis''16( f''16 d''16) } \tuplet 3/2 { gis'16( d''16 f''16) } | % p51_s4_b1
  \tuplet 3/2 { g''16( e''16 c''16) } \tuplet 3/2 { g'16( c''16 e''16) } \tuplet 3/2 { g''16( e''16 c''16) } \tuplet 3/2 { fis''16\!( dis''16 c''16) } \tuplet 3/2 { gis'16( d''16 c''16) } \tuplet 3/2 { fis''16( d''16 c''16) } | % p51_s4_b2
  \tuplet 3/2 { f''16\p( d''16 b'16) } \tuplet 3/2 { f'16( d''16 b'16) } \tuplet 3/2 { d''16( c''16 a'16) } \tuplet 3/2 { e'16( c''16 a'16) } \tuplet 3/2 { d''16( bes'16 f'16) } \tuplet 3/2 { d'16( f'16 gis'16) } | % p51_s4_b3
  << { <gis' b'>8\f r8 <b' e''>8 <a' c''>4.~ } \\ { e'8 s8 e'8 e'4.~ } >> | % p51_s5_b1
  << { <a' c''>8\p r8 a''8(~ a''4 a''8) } \\ { e'8 s8 <d'' e''>8( <c'' e''>4.) } >> | % p51_s5_b2
  << { \tuplet 3/2 { gis''16\f( e''16 gis''16) } } \\ { <b' e''>8 } >> \tuplet 3/2 { b''16( d'''16 b''16) } \tuplet 3/2 { gis''16( b''16 gis''16) } \tuplet 3/2 { e''16( gis''16 e''16) } \tuplet 3/2 { d''16( fis''16 d''16) } \tuplet 3/2 { b'16( d''16 b'16) } | % p51_s6_b1
  \tuplet 3/2 { e'16( gis'16 e'16) } \tuplet 3/2 { b16( e'16 b16) } \tuplet 3/2 { gis16( b16 gis16) } r8 r8 r8 | % p51_s6_b2
  r8 r8 \tuplet 3/2 { e'16( ais16 b16) } \tuplet 3/2 { gis'16( dis'16 e'16) } \tuplet 3/2 { fis'16( dis'16 e'16) } \tuplet 3/2 { fis'16( dis'16 e'16) } | % p51_s6_b3
  \tuplet 3/2 { a'16\dim( e'16 f'16 } \tuplet 3/2 { a'16 eis'16 fis'16 } \tuplet 3/2 { a'16 eis'16 fis'16 } \tuplet 3/2 { bes'16 fis'16 g'16 } \tuplet 3/2 { b'16 fisis'16 gis'16 } \tuplet 3/2 { cis''16 gis'16 a'16 } | % p51_s7_b1
  \tuplet 3/2 { c''16\p gis'16 a'16 } \tuplet 3/2 { c''16 gis'16 a'16 } \tuplet 3/2 { cis''16 a'16 ais'16 } \tuplet 3/2 { d''16\pp a'16 b'16 } \tuplet 3/2 { dis''16 b'16 c''16 } \tuplet 3/2 { dis''16 b'16 c''16) } \key a \minor \bar "||" % p51_s7_b2

  % ===== Page 52 =====
  f''8.( dis''16 e''8 a'8) r8 a'8 | % m.129
  bes'4(\cresc b'8) c''8 r8 cis''8 | % m.130
  d''4( dis''8) e''8 r8 a''8\p( | % m.131
  g''16 f'' e'' d'') c''32( a' d'' f'') a'8( gis'8 e''8) | % m.132
  \tuplet 3/2 { dis''16( e'' f'' } \tuplet 3/2 { e''16)\staccato dis''16\staccato d''16\staccato } cis''32\staccato c''32\staccato b'32\staccato bes'32\staccato a'8 r8 a'8 | % m.133
  bes'4(\cresc\startTrillSpan b'8 c''4 cis''8) | % m.134
  d''4( f''8\stopTrillSpan) e''32(\f a'' gis'' g''\staccato fis''\staccato f''\staccato e''\staccato dis''\staccato d''\staccato c''\staccato b'\staccato a'\staccato) | % m.135
  << { c''8(\p \grace { d''32 c'' b' } c''16 d'' b'8) a'8 r8 c''8 } \\ { a'4 gis'8 a'8 s4 } >> | % m.136
  \grace { a'32( b' c'' } c''8. a'16 c''8) e''8\tenuto~( e''32 d'' c'' b' d'' c'' b' a') | % m.137
  g'8( a'32 g' fis' g' b'16 a'16) g'8 r8\f f'16.\trill^\markup { \fontsize #-4 \natural }( e'64 f'64) | % m.138
  g'16( g' c'' c'' e'' e'') g''8.\tenuto\p( f''32 e'' d'' c'' b' a') | % m.139
  g'16\staccato( g'\staccato gis'\staccato gis'\staccato g'\staccato g'\staccato) e'8 r8 e''8 | % m.140
  e''8( d''8) d''8\staccato d''4 \grace { e''32( d'' cis'' d'' } e''16 c''16) | % m.141
  a'4.(~ a'8 \grace { b'32 a' gis' } a'16 c''16 \tuplet 5/4 { b'32 d''32 c''32 b'32 a'32 }) | % m.142
  g'8\p( g''8\staccato g''8\staccato g''8\staccato g''8\staccato g''8\staccato) | % m.143
  f''8.( f''32 e'' d'' e'' f'' e'' e''8) r8 e''8 | % m.144
  e''8( d''8) d''8\staccato d''8 \grace { e''32( d'' cis'' d'' } d''16 dis'' e'' c'') | % m.145
  a'4(~ a'32 b' a' gis' a' b' a' gis' a' b' c'' b' d'' c'' b' a') | % m.146
  g'32(\f a' b' c'' d'' e'' f'' g'' a'' b'' c''' d''' e'''8\staccato) r32 e'''32( d''' c''' \tuplet 3/2 { b''32 a'' g'' } \tuplet 3/2 { f''32 e'' d'' }) | % m.147
  \afterGrace d''2.\startTrillSpan { c''32( d'') } | % m.148
  c''4.~\stopTrillSpan\p c''16( c'' b' b' c'' c''\staccato) | % m.149
  \grace { cis''32( d'' } d''4.~) d''16( d'' cis'' cis'' d'' d''\staccato) | % m.150
  \grace { dis''32( e'' f'' } f''8. dis''16 e''8 a'8) r8 a'8 | % m.151
  c''8(\cresc bes'8. b'16-\tweak script-priority #100 -\tweak outside-staff-priority #100 ^\markup { \fontsize #-4 \sharp }-\tweak script-priority #200 -\tweak outside-staff-priority #200 \turn) d''8( c''8. cis''16\turn) | % m.152
  e''8( dis''8 e''8) e''16\staccato\p( f''\staccato fis''\staccato g''\staccato gis''\staccato a''\staccato) | % m.153
  g''32( f'' e'' f'' e'' d'' cis'' d'' c'' b' d'' b') a'8( gis'8 e''8) | % m.154
  dis''16\staccato( e''\staccato f''\staccato fis''\staccato) \tuplet 3/2 { g''16\staccato gis''\staccato a''\staccato } a''8( a'8) r16 a''16~ | % m.155
  a''16(\cresc bes'8 b'16\turn a''16 b'16) a''16( c''8 c''16\turn a''16 cis''16) | % m.156
  a''16( d''8 d''16-\tweak script-priority #100 -\tweak outside-staff-priority #100 ^\markup { \fontsize #-4 \sharp }-\tweak script-priority #200 -\tweak outside-staff-priority #200 \turn g''16 f''16) e''32(\f a'' c''' gis'' a'' dis'' e'' b' c'' gis' a' e') | % m.157

  % ===== Page 53 =====
  << { c''8.(\p d''16 b'8) a'8 a''4~ } \\ { a'4 gis'8 a'8 s4 } >> | % m.158
  << { a''8( bes'8 f''8) s4 c''16( b'16) } \\ { s4. a'4 gis'8 } >> | % m.159
  a'8( a''4~ a''8 bes'8 f''8) | % m.160
  e''8(\cresc cis''8 g''8 f''8 dis''8 a''8) | % m.161
  f''8( e''8 cis'''8 e'''4\sf\> d'''8\staccato\!) | % m.162
  R2. | % m.163
  r8 r8 e''8\staccato\p \grace { dis''32( e'' f'' } e''8. dis''16 e''8) | % m.164
  a'8 r8 a'8(\cresc bes'4 b'8) | % m.165
  c''8 r8 cis''8( d''4 dis''8) | % m.166
  e''8(\f d''8 c''8~ c''16 b'16 a'8 gis'8) | % m.167
  a'16(\< e'' f'' fis'' g'' gis''\! a''\>\prall g'' a'' b'' c''' e''\!) | % m.168
  dis''16(\p c''' b'' d'' cis'' bes'' a'' c'' b' a'' gis'' d'') | % m.169
  \tuplet 7/6 { c''16( e'' fis'' gis'' a'' a''\staccato cis'' } d''16\cresc bes' a' gis' a' f'') | % m.170
  e''16( bes' a' gis' a' g''\staccato fis'' c'' b' ais' b' a'') | % m.171
  gis''16(\f e'' b'' d'' c'' a'' f'' a' e'' a' e'' gis') | % m.172
  \tuplet 3/2 { a'16\p\staccato e'\staccato fis'\staccato } \tuplet 3/2 { gis'\staccato a'\staccato b'\staccato } \tuplet 3/2 { c''\staccato d''\staccato dis''\staccato } \tuplet 3/2 { e''16( f'' dis'' } \tuplet 3/2 { e'' f'' dis'' } \tuplet 3/2 { e'' f'' dis'' }) | % m.173
  \tuplet 3/2 { e''16\f\staccato a''\staccato g''\staccato } \tuplet 3/2 { f''\staccato e''\staccato d''\staccato } \tuplet 3/2 { c''\staccato b'\staccato a'\staccato } \tuplet 3/2 { gis'16( fis' e' } \tuplet 3/2 { dis' e' f' } \tuplet 3/2 { fis' g' gis' }) | % m.174
  \tuplet 3/2 { a'16\p\staccato e''\staccato fis''\staccato } \tuplet 3/2 { gis''\staccato a''\staccato b''\staccato } \tuplet 3/2 { c'''\staccato d'''\staccato dis'''\staccato } \tuplet 3/2 { e'''16( f''' dis''' } \tuplet 3/2 { e''' f''' dis''' } \tuplet 3/2 { e''' f''' dis''' }) | % m.175
  \tuplet 3/2 { e'''16\f( c''' b'' } \tuplet 3/2 { c''' a'' gis'' } \tuplet 3/2 { a'' e'' dis'' } \tuplet 3/2 { e'' c'' a' } \tuplet 3/2 { b' g' e' } \tuplet 3/2 { a' fis' f' }) | % m.176
  <c' a'>8 r8 r8 r4 r8 | % m.177
  r4 e''8\p \grace { dis''32( e'' f'' } e''8. dis''16 e''8) | % m.178
  a'4 r8 r4 r8 | % m.179
  r4 e'''8\p \grace { dis'''32( e''' f''' } e'''8. dis'''16 e'''8) | % m.180
  a''8\staccato r8 r8 <gis' e''>8\pp\staccato( r8 r8 | % m.181
  a'8\staccato) r8 r8 r4 r8 \bar "|." % m.182
}

lh = {
  \clef bass
  \key a \minor
  \time 6/8
  \override DynamicTextSpanner.style = #'dashed-line

  % ===== Page 46 =====
  \partial 8 \clef bass r8 | % pickup
  \clef treble << { r8 <c' e'> <c' e'> r <c' e'> <c' e'> } \\ { a4. a4. } >> | % m.1
  << { r8 <d' f'> <d' f'> r <e' g'> <e' g'> } \\ { a4. a4. } >> | % m.2
  << { r8 <f' a'> <b a'> r <c' a'> <c' e'> } \\ { a4. a4. } >> | % m.3
  \clef bass << { r8 b( d') c'( b) r } \\ { d4. e4 r8 } >> | % m.4
  \clef treble << { r8 <c' e'> <c' e'> r <cis' e'> <cis' e'> } \\ { a4. a4. } >> | % m.5
  << { r8 <d' f'> <d' f'> r <e' g'> <e' g'> } \\ { a4. a4. } >> | % m.6
  << { r8 <f' a'> <b gis'> <c' a'> r r } \\ { a4.~ a8 r r } >> | % m.7
  \clef bass << { e'4( d'8 c'8) r r } \\ { e4.( a8) r r } >> | % m.8
  << { r8 <e g> <e g> r <e g> <e g> } \\ { c4. c4. } >> | % m.9
  << { r8 <d f g> <d f g> r <e g> <e g> } \\ { b,4. c4. } >> | % m.10
  << { <c e>8 r8 r8 r4 r8 } \\ { c8 r8 r8 r4 r8 } >> | % m.11
  <g, b,>8\staccato( <a, c>8\staccato <b, d>8\staccato c8\staccato) r8 r8 | % m.12
  << { r8 <a c'> <a c'> r <a c'> <a c'> } \\ { f4. f4. } >> | % m.13
  << { r8 <a c' d'> <a c' d'> r <a c' d'> <a c' d'> } \\ { fis4. fis4. } >> | % m.14
  << { r8 <c' e'> <c' e'> r <b d'> <b d'> } \\ { g4. g4. } >> | % m.15
  <gis b e'>4.( <a c'>8\staccato) r8 r8 | % m.16
  << { r8 <a c'> <a c'> r <a c'> <a c'> } \\ { f4. f4. } >> | % m.17
  << { r8 <a c' d'> <a c' d'> r <a c' d'> <a c' d'> } \\ { fis4. fis4. } >> | % m.18
  << { r8 <a c'> <a c'> r <a c'> <a c'> } \\ { f4. f4. } >> | % m.19
  << { r8 <b f'> <b f'> r <b f'> <b f'> } \\ { g4. g4. } >> | % m.20
  \clef treble << { r8 <e' g'> <e' g'> <e' g'> r r } \\ { c'4.~ c'8 r r } >> | % m.21
  << { r8 <d' e' gis'> <d' e' gis'> <d' e' gis'> r r } \\ { b4.~ b8 r r } >> | % m.22
  << { r8 <c' e'> <c' e'> r <c' e'> <c' e'> } \\ { a4. a4. } >> | % m.23
  << { r8 <d' f'> <d' f'> r <e' g'> <e' g'> } \\ { a4. a4. } >> | % m.24
  << { r8 <f' a'> <b a'> r <c' a'> <c' e'> } \\ { a4. a4. } >> | % m.25
  \clef bass << { r8 b( d') c'( b) r } \\ { d4. e4 r8 } >> | % m.26
  \clef treble << { r8 <c' e'> <c' e'> r <cis' e'> <cis' e'> } \\ { a4. a4. } >> | % m.27
  << { r8 <d' f'> <d' f'> r <e' g'> <e' g'> } \\ { a4. a4. } >> | % m.28
  << { r8 <f' a'> <b gis'> <c' a'> r r } \\ { a4.~ a8 r r } >> | % m.29
  \clef bass << { e'4( d'8 c'8) r r } \\ { e4.( a8) r r } >> | % m.30

  % ===== Page 47 =====
  \clef bass << { f2.~ } \\ { f,2.~ } >> | % m.31
  << { f4. bes,8( c c,) } \\ { f,4. s4. } >> | % m.32
  << { r4 r8 f4.~ } \\ { f,2.~ } >> | % m.33
  << { f4. bes,8( c c,) } \\ { f,4. s4. } >> | % m.34
  <f, f>4 <e, e>8 <d, d>4 <c, c>8 | % m.35
  <b,,! b,!>4 <c, c>8 <f, f>8 <g, g>8 <g, g>8 | % m.36
  <c, c>8 r8 d8( e8) r8 d8( | % m.37
  e4) g,8(\f c8 e8 g,8) | % m.38
  a,8\p r8 c'8( d'8) r8 c'8( | % m.39
  e'8) <f, f>8 <e, e>8 <f, f>8 <g, g>8 <g, g>8 | % m.40
  <c, c>8 <c, c>8 <c, c>8 <c, c>8 r8 r8 | % m.41
  r16 c'16(\f ees' d' c' bes a bes c' bes a g) | % m.42
  fis16( ees d c bes, a, c a d bes d a) | % m.43
  r16 g16( bes des' c' bes aes g aes bes aes g!) | % m.44
  e!16( des c bes, aes, g, bes, g c a c g) | % m.45
  <des f>4.( <c ees>4.) | % m.46
  <des f>4.( <d! f>4.) | % m.47
  <des f>4.( <d! f>4.) | % m.48
  <d! f>8\staccato\p r8 b!8( c'8) r8 b!8 | % m.49
  << { r16 c'16( b! bes a! bes) c'16( b! bes a! bes) s16 } \\ { f8 r8 <e g>8( <c g>8) r8 <e g>8 } >> | % m.50
  r8 \clef treble <f' aes'>8( <c' e' g'>8) r8 <f' aes'>8( <c' e' g'>8) | % m.51
  <c' e' g'>8 r8 r8 r4 r8 \clef bass | % m.52

  % ===== Page 48 =====
  r4 r8 r16 c16(\f cis d ees e!) | % m.53
  << { f2.~ } \\ { r4 r8 f,4.~ } >> | % m.54
  << { f4. bes,8( c c,) } \\ { f,4. s4. } >> | % m.55
  <f, f>4. <fis, fis>4. | % m.56
  <g, g>4 <a, a>8 <bes,, bes,>8 <c, c> <cis, cis> | % m.57
  <d, d>4 <b,,! b,!>8 <bes,, bes,>8 <g, g>8\tenuto <f, f>8\tenuto | % m.58
  <c, c>4 <c, c>8 <bes, bes>8(\p <c c'> <c, c>) | % m.59
  <f, f>8 r8 \clef treble a'8( bes'8) r8 a'8( | % m.60
  bes'4) f'8(\f bes8 c'8 cis'8) | % m.61
  d'8 r8 \clef bass a8(\p bes8) r8 a8 | % m.62
  <g,, g,>8 <a,, a,>8 <bes,, bes,>8 <c, c>8 <c, c>8 <c, c>8 | % m.63
  <f, f>4\sustainOn r8 r4 <f, f>8\staccato | % m.64
  <a, a>4\sustainOff\sustainOn r8 r4 <a, a>8\staccato | % m.65
  <d, d>4\sustainOff\sustainOn r8 r4 <d, d>8\staccato | % m.66
  <gis,, gis,>4\sustainOff\sustainOn r8 r4 <gis, gis>8\staccato | % m.67
  <a, a>4\sustainOff\sustainOn r8 r4 \clef treble <c' e'>8(\p | % m.68
  <d' f'>4.\sustainOff <c' e'>4. | % m.69
  <b d'>4. <c' e'>4.) | % m.70

  % ===== Page 49 =====
  \clef treble <d' f'>4.( <cis' e'>4 <c'! ees'>8 | % p49_s1_b1
  <b d'>4 <bes des'>8 <a c'>4.) | % p49_s1_b2
  \clef bass << { b4( bes8 a4.) } \\ { gis4 g!8 fis4 f!8 } >> | % p49_s1_b3
  e8( gis8 b8 e8 a8 c'8) | % p49_s2_b1
  e8( gis8 b8 e8 a8 c'8) | % p49_s2_b2
  <gis b>8\staccato r8 \clef treble <dis' a'>8(\p <e' gis'>8) r8 <dis' a'>8( | % p49_s3_b1
  \grace { <e' gis'>16) } \clef bass << { \voiceTwo r4 g8( e8) r8 g8( } \new Voice { \voiceOne d'16( cis'16 c'!16 cis'16 c'!16 a16) d'16( cis'16 c'!16 cis'16 c'!16 a16) } >> \oneVoice | % p49_s3_b2
  \grace { <gis b>16) } r8 \clef treble <a' c''>8( <e' gis' b'>8) r8 <a' c''>8( <e' gis' b'>8) | % p49_s4_b1
  r8 r8 r8 r4 r8 | % p49_s4_b2
  r4 r8 \clef bass r16 e16( f16 fis16 g16 gis16) \clef treble | % p49_s4_b3
  << { r8 <c' e'>8 <c' e'>8 r8 <c' e'>8 <c' e'>8 } \\ { a4. a4. } >> | % p49_s5_b1
  << { r8 <d' f'>8 <d' f'>8 r8 <e' g'>8 <e' g'>8 } \\ { a4. a4. } >> | % p49_s5_b2
  << { r8 <f' a'>8 <b a'>8 r8 <c' a'>8 <b d'>8 } \\ { a4. a4. } >> | % p49_s5_b3
  \clef bass << { r8 b8( d'8) c'8( b8) r8 } \\ { d4. f4 r8 } >> \clef treble | % p49_s5_b4
  << { r8 <c' e'>8 <c' e'>8 r8 <b d'>8 <b d'>8 } \\ { a4. gis4. } >> | % p49_s5_b5
  << { r8 <d' f'>8 <d' f'>8 r8 <e' g'>8 <e' g'>8 } \\ { a4. a4. } >> | % p49_s6_b1
  << { r8 <f' a'>8 <b gis'>8 <a c' a'>8 r8 r8 } \\ { a4.~ a8 r8 r8 } >> \clef bass | % p49_s6_b2
  \set Score.measureLength = #5/8 << { e'4( d'8 c'8) s8 } \\ { e4.( a8) r8 } >> \key a \major  % p49_s6_b3

  % ===== Page 50 =====
  \repeat volta 2 {
  \set Score.measureLength = #1/8 \clef bass r8 | % p50_s1_p
  \set Score.measureLength = #6/8 <a e'>4 <eis d'>8\staccato <fis cis'>8 r8 <d fis>8\staccato | % p50_s1_b1
  <a e'>4 <fis d'>8\staccato b8 r8 <a e'>8\staccato | % p50_s1_b2
  <a e'>8\staccato r8 <gis dis'>8\staccato <gis dis'>8\staccato r8 <a e'>8\staccato | % p50_s1_b3
  <a e'>4( <b fis'>8) \clef treble << { \voiceTwo a4.( } \new Voice { \voiceOne gis'4( a'8) } >> \oneVoice | % p50_s1_b4
  <e' gis'>8) r8 r8 r4 r8 | % p50_s2_b1
  << { <e' gis'>4.( <d' fis'>4.) } \\ { b2. } >> | % p50_s2_b2
  <e' gis'>8 r8 r8 r4 r8 | % p50_s3_b1
  << { <e' gis'>4.( <d' fis'>4.) } \\ { b2. } >> | % p50_s3_b2
  \set Score.measureLength = #5/8 <e' gis'>8\staccato( <e' gis'>8\staccato <e' gis'>8\staccato) <e' gis'>8\staccato r8 | % p50_s3_b3
  }
  \set Score.measureLength = #1/8 r8 | % p50_s4_p
  \set Score.measureLength = #6/8 r8 r8 <e' g'!>8(\p <e' g'!>8. <d' f'!>16 <c'! e'>8) | % p50_s4_b1
  <c'! e'>8\staccato r8 \clef bass <gis b>8( <a c'>8. <gis b>16 <a c'>8) | % p50_s4_b2
  << { d'4.( e'4) c'8~ } \\ { a4( bes8 a4) r8 } >> | % p50_s4_b3
  c'8 r8 \clef treble <c' e' g'!>8( <d' f'>8) r8 <c' e' g'!>8( | % p50_s4_b4
  <d' fis'>8) r8 r8 r4 r8 \clef bass | % p50_s5_b1
  << { r16 b16( c'!16 cis'16 d'16 dis'16) e'8 r8 r8 } \\ { e4.( e8) r8 r8 } >> | % p50_s5_b2
  <a e'>4 <eis d'>8\staccato <fis cis'>8 r8 r8 | % p50_s5_b3
  <gis b>4 <d fis>8( <e gis>8) r8 <d a>8\staccato | % p50_s5_b4
  <d a>8\staccato r8 <d a>8\staccato <d a>8\staccato r8 <d a>8\staccato | % p50_s6_b1
  << { b4( b8 cis'4 d'8) } \\ { e4 e8 e4. } >> | % p50_s6_b2
  <a cis'>8 r8 r8 r4 r8 | % p50_s6_b3
  << { <a cis'>4.( <b d'>4.) } \\ { e2. } >> | % p50_s7_b1
  <a cis'>8 r8 r8 r4 r8 | % p50_s7_b2

  % ===== Page 51 =====
  << { <a cis'>4.\>( <b d'>4.\!) } \\ { e2. } >> | % p51_s1_b1
  \tuplet 3/2 { r16\f a16\staccato gis16\staccato } \tuplet 3/2 { fis16\staccato e16\staccato d16\staccato } \tuplet 3/2 { cis16\staccato b,16\staccato a,16\staccato } \tuplet 3/2 { gis,16( fis,16 e,16) } \tuplet 3/2 { dis,16( e,16 f,16) } \tuplet 3/2 { fis,16( g,16 gis,16) } | % p51_s1_b2
  \tuplet 3/2 { a,16\staccato e16\staccato d16\staccato } \tuplet 3/2 { cis16\staccato b,16\staccato a,16\staccato } \tuplet 3/2 { gis,16\staccato fis,16\staccato e,16\staccato } \tuplet 3/2 { eis,16( dis,16 cis,16) } \tuplet 3/2 { bis,,16( cis,16 d,16) } \tuplet 3/2 { dis,16( e,16 eis,16) } | % p51_s1_b3
  \tuplet 3/2 { fis,16\staccato d16\staccato cis16\staccato } \tuplet 3/2 { b,16\staccato a,16\staccato g,16\staccato } \tuplet 3/2 { fis,16\staccato e,16\staccato d,16\staccato } \tuplet 3/2 { cis,16( b,,16 a,,16) } \tuplet 3/2 { gis,,16( a,,16 bes,,16) } \tuplet 3/2 { b,,16( c,16 cis,16) } | % p51_s2_b1
  d,4. \clef treble <cis' e'>4. | % p51_s2_b2
  << { s4. gis'8( fis'8 e'8) } \\ { <cis' eis'>4. cis'4. } >> | % p51_s3_b1
  << { s4. gis'8( fis'8 e'8) } \\ { <cis' eis'>4. cis'4. } >> | % p51_s3_b2
  << { s4. g'8( f'8 e'8) } \\ { <cis' eis'>4. c'4. } >> | % p51_s3_b3
  << { e'8( dis'4) f'8( e'8 d'8) } \\ { a4. aes4. } >> | % p51_s4_b1
  << { e'8( c'4) s4. } \\ { a4. \clef bass <a c' dis'>4.\f } >> | % p51_s4_b2
  <gis b d'>4( <a c'>8\staccato) <d a>4( <dis a>8) | % p51_s4_b3
  \tuplet 3/2 { e16\staccato e,16( f,16 } \tuplet 3/2 { fis,16 g,16 gis,16 } \tuplet 3/2 { a,16 bes,16 b,16) } \tuplet 3/2 { c16\staccato g,16( a,16 } \tuplet 3/2 { bes,16 b,16 c16 } \tuplet 3/2 { cis16 d16 dis16) } | % p51_s5_b1
  \tuplet 3/2 { e16\staccato e16( f16 } \tuplet 3/2 { fis16 g16 gis16 } \tuplet 3/2 { a16 bes16 b16) } \tuplet 3/2 { c'16\staccato e16( gis16 } \tuplet 3/2 { bes16 b16 c'16 } \tuplet 3/2 { cis'16 d'16 dis'16) } | % p51_s5_b2
  e'8\sustainOn r8 r8 r8 \tuplet 3/2 { b16( e'16 b16) } \tuplet 3/2 { gis16( b16 gis16) } | % p51_s6_b1
  \tuplet 3/2 { e16( gis16 e16) } \tuplet 3/2 { b,16( e16 b,16) } \tuplet 3/2 { gis,16( b,16 gis,16) } <>\sustainOff << { \tuplet 3/2 { e16 r16 gis,16 } } \\ { e,8 } >> \tuplet 3/2 { fisis,16( gis,16 b,16) } \tuplet 3/2 { ais,16( b,16 d16) } | % p51_s6_b2
  \tuplet 3/2 { fis16( cis16 d16) } \tuplet 3/2 { a16( fisis16 gis16) } r2 | % p51_s6_b3
  R2. | % p51_s7_b1
  R2. \clef treble \key a \minor \bar "||" % p51_s7_b2

  % ===== Page 52 =====
  \clef treble << { r8 <c' e'> <c' e'> r <c' e'> <c' e'> } \\ { a4. a4. } >> | % m.129
  << { r8 <d' f'> <d' f'> r <e' g'> <e' g'> } \\ { a4. a4. } >> | % m.130
  << { r8 <f' a'> <c' a'> r <c' a'> <c' e'> } \\ { a4. a4. } >> | % m.131
  \clef bass << { r8 b d' c' b r } \\ { d4. e4 r8 } >> | % m.132
  \clef treble << { r8 <c' e'> <c' e'> r <cis' e'> <cis' e'> } \\ { a4. a4. } >> | % m.133
  << { r8 <d' f'> <d' f'> r <e' g'> <e' g'> } \\ { a4. a4. } >> | % m.134
  << { r8 <f' a'> <b gis'> <c' a'> r r } \\ { a4.~ a8 r r } >> | % m.135
  \clef bass << { e'4( d'8 c'8) r r } \\ { e4.( a8) r r } >> | % m.136
  << { r8 <e g> <e g> r <e g> <e g> } \\ { c4. c4. } >> | % m.137
  << { r8 <d f g> <d f g> r <e g> <e g> } \\ { g,4. c4. } >> | % m.138
  <c e>8 r8 r8 r4 r8 | % m.139
  <g, b,>8( <a, c>8 <b, d>8 c8) r8 r8 | % m.140
  << { r8 <a c'> <a c'> r <a c'> <a c'> } \\ { f4. f4. } >> | % m.141
  << { r8 <a c' d'> <a c' d'> r <a c' d'> <a c' d'> } \\ { fis4. fis4. } >> | % m.142
  << { r8 <c' e'> <c' e'> r <b d'> <b d'> } \\ { g4. g4. } >> | % m.143
  <gis b d'>4.~ <gis b d'>8\staccato r8 r8 | % m.144
  << { r8 <a c'> <a c'> r <a c'> <a c'> } \\ { f4. f4. } >> | % m.145
  << { r8 <a c' d'> <a c' d'> r <a c' d'> <a c' d'> } \\ { fis4. fis4. } >> | % m.146
  << { r8 <a c'> <a c'> r <a c'>\p <a c'> } \\ { f4. f4. } >> | % m.147
  << { r8 <c' e'>\< <c' e'>\! r <c' e'>\> <c' e'>\! } \\ { g4. g4. } >> | % m.148
  \clef treble << { r8 <e' g'> <e' g'> <c' e' g'> r r } \\ { a4.~ a8 r r } >> | % m.149
  << { r8 <d' e' gis'> <d' e' gis'> <d' e' gis'> r r } \\ { g4.~ g8 r r } >> | % m.150
  << { r8 <c' e'> <c' e'> r <c' e'> <c' e'> } \\ { a4. a4. } >> | % m.151
  << { r8 <d' f'> <d' f'> r <e' g'> <e' g'> } \\ { a4. a4. } >> | % m.152
  << { r8 <f' a'> <b a'> r <c' a'> <c' e'> } \\ { a4. a4. } >> | % m.153
  \clef bass << { r8 b d' c' b r } \\ { d4. e4 r8 } >> | % m.154
  \clef treble << { r8 <c' e'> <c' e'> r <cis' e'> <cis' e'> } \\ { a4. a4. } >> | % m.155
  << { r8 <d' f'> <d' f'> r <e' g'> <e' g'> } \\ { a4. a4. } >> | % m.156
  << { r8 <f' a'> <b gis'> <c' a'> r r } \\ { a4.~ a8 r r } >> | % m.157

  % ===== Page 53 =====
  \clef bass << { c'4 c'8 <a c'>8 r8 <c' e'>8~ } \\ { e4.( a8) r8 r8 } >> | % m.158
  << { <c' e'>8 r8 r8 r8 c'8( d'8) } \\ { s4. r8 f4 } >> | % m.159
  << { <a c'>8 r8 \clef treble <c' e'>8\staccato <d' f'>4. } \\ { s4. s4. } >> | % m.160
  <e' g'>4. <f' a'>4. | % m.161
  <fis' a'>4. r4 r8 | % m.162
  \clef bass r16\f e,16( gis, a, e gis b d' f' e' d' c') | % m.163
  \tuplet 7/6 { b16( a gis f e d c } c16 a d a e gis) | % m.164
  f16( a c' a f ees d c bes, aes, a, f,) | % m.165
  e,16( f a bes a g f e d c b, a,) | % m.166
  gis,16( b, e gis b c d a, b, c e e,) | % m.167
  a,4 r8 r4 r8 | % m.168
  r4 f8\p \grace { dis32( e f } f8. eis16 f8) | % m.169
  a,8 r8 a,8( bes,4 b,8) | % m.170
  c8 r8 cis8( d4 dis8) | % m.171
  << { e4 a8 c'8 c'8 b8 } \\ { s4. d8 e8 e8 } >> | % m.172
  <a c'>8 r8 r8 r4 r8 | % m.173
  <e a c'>4. <e b d'>4.( | % m.174
  <a c'>8) r8 r8 r4 r8 | % m.175
  <f a c'>4. <e, e>4. | % m.176
  << { r8 a4~ a8 bes4~ } \\ { \tuplet 3/2 { a,16\f( c e } \tuplet 3/2 { a e c } \tuplet 3/2 { a, c e } \tuplet 3/2 { a, d f } \tuplet 3/2 { bes f d } \tuplet 3/2 { a, d f }) } >> | % m.177
  << { bes8 a4~ a8 gis4 } \\ { \tuplet 3/2 { a,16( c e } \tuplet 3/2 { a e c } \tuplet 3/2 { a, c e } \tuplet 3/2 { a, b, d } \tuplet 3/2 { gis e b, } \tuplet 3/2 { a, b, d }) } >> | % m.178
  << { r8 a4~ a8 bes4~ } \\ { \tuplet 3/2 { a,16\mf( c e } \tuplet 3/2 { a e c } \tuplet 3/2 { a, c e } \tuplet 3/2 { a, d f } \tuplet 3/2 { bes f d } \tuplet 3/2 { a, d f }) } >> | % m.179
  << { bes8 a4~ a8 gis4 } \\ { \tuplet 3/2 { a,16( c e } \tuplet 3/2 { a e c } \tuplet 3/2 { a, c e } \tuplet 3/2 { a, b, d } \tuplet 3/2 { gis e b, } \tuplet 3/2 { a, b, d }) } >> | % m.180
  << { a8 r8 r8 } \\ { <b, d e>8\staccato r8 r8 } >> <e, e e'>8\staccato_( r8 r8 | % m.181
  <a, a c'>8\staccato) r8 r8 r4 r8 \bar "|." % m.182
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
    \tempo 8 = 96
  }
}
