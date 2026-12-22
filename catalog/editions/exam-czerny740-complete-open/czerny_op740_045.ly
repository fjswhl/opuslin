\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 45"
  subtitle = "Legato Melody with broken Chords"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

global = {
  \key aes \major
  \time 4/4
}

upperOne = {
  \clef treble
  \global
  \tempo "Allegro animato" 4 = 160
  \oneVoice \tuplet 3/2 { r8 c''8\p_\markup { \italic "dolce, sempre legatiss. e cantabile." }( ees''8) }
  \voiceOne c'''4( bes''4 aes''4 | % m.1
  \omit TupletNumber
  \omit TupletBracket
  g''4 f''4 ees''4 des''4) | % m.2
  c''4( c''4 c''4 c''4) | % m.3
  f''4( des''4 c''4 bes'4) | % m.4
  \oneVoice \tuplet 3/2 { r8 c''8\rfz( ees''8) } \voiceOne c'''4(\> bes''4 aes''4 | % m.5
  g''4\! f''4 ees''4 des''4) | % m.6
  c''4\p \tuplet 3/2 { ees''4 des''8 } c''4 bes'4 | % m.7
  aes'4 aes'4 bes'4 c''4 | % m.8
  bes'4( ees''4 d''!4 ees''4 | % m.9
  e''!4_\markup { \italic "cresc." } f''4) aes'4 f'4 | % m.10
  d'!4 g''4 f''4 g''4 | % m.11
  fis''4 g''4\> b'!4 c''4\! | % m.12
  \oneVoice \tuplet 3/2 { <d'! b'! d''!>8 g''8(\> b''!8) } \voiceOne \ottava #1 g'''4 g'''4 f'''4\! | % m.13
  f'''4 ees'''4 d'''!4 c'''4 | % m.14
  bes''4 ees'''4 d'''!4 f'''4 | % m.15
  ees'''4(\p \ottava #0 bes''4 aes''4 g''4 | % m.16
  g''4\sf\> aes''4)\! f''4(\p fis''4 | % m.17
  g''4) bes''4( aes''4\< g''4\! | % m.18
  bes''4\sf\> aes''4)\! c''4(\p d''4 | % m.19
  ees''4) ees''4 ees''4_\markup { \italic "cresc." } ees''4 | % m.20
  ees''4 ees''4 ees''4 ees''4 | % m.21
  ees''4 c''4 des''4\< d''!4\! | % m.22
  ees''4 ees''4 ees''4 des''!4 | % m.23
  \oneVoice \tuplet 3/2 { <c' aes' c''>8\f c''8( ees''8) } \voiceOne c'''4( bes''4 aes''4 | % m.24
  g''4\> f''4 ees''4 des''4)\! | % m.25
  c''4(\p c''4 c''4 c''4) | % m.26
  f''4( des''4 c''4 bes'4) | % m.27
  \oneVoice \tuplet 3/2 { r8 c''8\f( ees''8) } \voiceOne c'''4( c'''4 bes''4 | % m.28
  aes''4\> g''4 f''4 ees''4)\! | % m.29
  ees''4(\p \tuplet 3/2 { f''4 des''8 } c''4 bes'4) | % m.30
  aes'4(_\markup { \italic "dolce." } ees''4 c''4 ees''4 | % m.31
  c''4 des''4) \oneVoice \tuplet 3/2 { g''8(\f\> f'''8 ees'''8 } \tuplet 3/2 { des'''8 f''8 g''8\! } | % m.32
  \tuplet 3/2 { aes''8)\p c'8( aes'8) } \voiceOne ees''4( c''4 ees''4 | % m.33
  c''4 des''4) \oneVoice \tuplet 3/2 { g''8(\f\> f'''8 ees'''8 } \tuplet 3/2 { des'''8 f''8 g''8\! } | % m.34
  \voiceOne aes''4)\f c'''4( b''!4 bes''!4 | % m.35
  a''!4_\markup { \italic "dim." } aes''!4 g''4 ges''4 | % m.36
  f''4\< g''!4 aes''4 bes''4\! | % m.37
  c'''4\sf\> aes''4\! ees''4 \tuplet 3/2 { des''8 bes'8 g'8) } | % m.38
  aes'4(\p ees''4 c''4 ees''4 | % m.39
  c''4 des''4) \oneVoice \tuplet 3/2 { g''8(\f\> f'''8 ees'''8 } \tuplet 3/2 { des'''8 f''8 g''8\! } | % m.40
  \tuplet 3/2 { aes''8)\p c'8( aes'8) } \voiceOne ees''4( c''4 ees''4 | % m.41
  c''4 des''4) \oneVoice \tuplet 3/2 { g''8(\f\> f'''8 ees'''8 } \tuplet 3/2 { des'''8 f''8 g''8\! } | % m.42
  \voiceOne aes''4)\f c'''4( b''!4 bes''!4 | % m.43
  a''!4_\markup { \italic "dim." } aes''!4 g''4 ges''4 | % m.44
  f''4\< g''!4 aes''4 bes''4\! | % m.45
  c'''4\sf\> aes''4\! ees''4 \tuplet 3/2 { des''8 bes'8 g'8) } | % m.46
  aes'4(\p a'!4\< bes'4 c''4\! | % m.47
  ees''4\> des''4\! bes'4 g'4) | % m.48
  aes'4( a'!4\< bes'4 c''4\! | % m.49
  ees''4\> des''4\! bes'4 g'4) | % m.50
  \oneVoice
  \tuplet 3/2 { c'8\p_\markup { \italic "legato." }( aes'8 ees'8 } \tuplet 3/2 { c'8 ees'8 aes'8 }
  \tuplet 3/2 { c''8 ees''8 c'''8 } \tuplet 3/2 { aes''8 ees''8 c''8 } | % m.51
  \tuplet 3/2 { aes'8 ees'8 c'8 } \tuplet 3/2 { ees'8 aes'8 c''8 }
  \tuplet 3/2 { ees''8_\markup { \italic "cresc." } aes''8 ees'''8 } \tuplet 3/2 { c'''8 aes''8 ees''8) } | % m.52
  \tuplet 3/2 { c''8( aes'8 ees'8 } \tuplet 3/2 { aes'8 c''8 ees''8 }
  \tuplet 3/2 { aes''8 c'''8 aes'''8 } \tuplet 3/2 { ees'''8 c'''8 aes''8) } | % m.53
  \tuplet 3/2 { ees''8 c''8 aes'8 } \tuplet 3/2 { c''8 ees''8 aes''8 }
  \ottava #1 \tuplet 3/2 { c'''8 ees'''8 c''''8 } \tuplet 3/2 { aes'''8 ees'''8 c'''8 } | % m.54
  \tuplet 3/2 { aes''8 ees''8 c''8 } \tuplet 3/2 { ees''8 aes''8 c'''8 }
  \tuplet 3/2 { ees'''8 aes'''8 ees''''8 } \tuplet 3/2 { c''''8 aes'''8 ees'''8 } | % m.55
  \tuplet 3/2 { c''''8\f aes'''8 ees'''8 } \tuplet 3/2 { c'''8 aes''8 ees''8 }
  \ottava #0 \tuplet 3/2 { c''8 aes'8 ees'8 } \tuplet 3/2 { c'8 \change Staff = "lower" \voiceOne aes8 ees8 } | % m.56
  c4 r4 \change Staff = "upper" \oneVoice <ees'' g'' bes'' ees'''>4\ff r4 | % m.57
  <c'' ees'' aes'' c'''>4 r4 r2 \bar "|." | % m.58
}

upperTwo = {
  \voiceTwo
  s4 \tuplet 3/2 { s8 c''8 ees''8 } \tuplet 3/2 { s8 bes'8 ees''8 } \tuplet 3/2 { s8 aes'8 ees''8 } | % m.1
  \omit TupletNumber
  \omit TupletBracket
  \tuplet 3/2 { s8 aes'8 des''8 } \tuplet 3/2 { s8 aes'8 des''8 } \tuplet 3/2 { s8 ees'8 bes'8 } \tuplet 3/2 { s8 ees'8 bes'8 } | % m.2
  \tuplet 3/2 { s8 ees'8 aes'8 } \tuplet 3/2 { s8 e'!8 bes'8 } \tuplet 3/2 { s8 f'8 aes'8 } \tuplet 3/2 { s8 ges'8 a'!8 } | % m.3
  \tuplet 3/2 { s8 f'8 bes'8 } \tuplet 3/2 { s8 f'8 bes'8 } \tuplet 3/2 { s8 ees'8 aes'8 } \tuplet 3/2 { s8 ees'8 g'8 } | % m.4
  s4 \tuplet 3/2 { s8 c''8 ees''8 } \tuplet 3/2 { s8 bes'8 d''!8 } \tuplet 3/2 { s8 aes'8 d''8 } | % m.5
  \tuplet 3/2 { s8 g'8 des''!8 } \tuplet 3/2 { s8 g'8 des''8 } \tuplet 3/2 { s8 ees'8 c''8 } \tuplet 3/2 { s8 ees'8 c''8 } | % m.6
  \tuplet 3/2 { s8 ees'8 aes'8 } \tuplet 3/2 { s8 f'8 s8 } \tuplet 3/2 { s8 ees'8 aes'8 } \tuplet 3/2 { s8 ees'8 g'8 } | % m.7
  \tuplet 3/2 { s8 c'8 ees'8 } \tuplet 3/2 { s8 aes8 ees'8 } \tuplet 3/2 { s8 bes8 ees'8 } \tuplet 3/2 { s8 c'8 ees'8 } | % m.8
  \tuplet 3/2 { s8 bes8 ees'8 } \tuplet 3/2 { s8 ees'8 bes'8 } \tuplet 3/2 { s8 d'!8 bes'8 } \tuplet 3/2 { s8 ees'8 g'8 } | % m.9
  \tuplet 3/2 { s8 e'!8 bes'8 } \tuplet 3/2 { s8 f'8 bes'8 } \tuplet 3/2 { s8 c''8 bes'8 } \tuplet 3/2 { s8 c''8 bes'8 } | % m.10
  \tuplet 3/2 { s8 c''8 bes'8 } \tuplet 3/2 { s8 g'8 bes'8 } \tuplet 3/2 { s8 f'8 bes'8 } \tuplet 3/2 { s8 g'8 bes'8 } | % m.11
  \tuplet 3/2 { s8 fis'8 c''8 } \tuplet 3/2 { s8 g'8 c''8 } \tuplet 3/2 { s8 f'!8 g'8 } \tuplet 3/2 { s8 ees'8 g'8 } | % m.12
  s4 \tuplet 3/2 { s8 g''8 b''8 } \tuplet 3/2 { s8 g''8 b''8 } \tuplet 3/2 { s8 f''8 b''8 } | % m.13
  \tuplet 3/2 { s8 ees''8 c'''8 } \tuplet 3/2 { s8 ees''8 c'''8 } \tuplet 3/2 { s8 ees''8 ges''8 } \tuplet 3/2 { s8 ees''8 ges''8 } | % m.14
  \tuplet 3/2 { s8 ees''8 g''!8 } \tuplet 3/2 { s8 ees''8 g''8 } \tuplet 3/2 { s8 f''8 aes''8 } \tuplet 3/2 { s8 f''8 aes''8 } | % m.15
  \tuplet 3/2 { s8 ees''8 g''8 } \tuplet 3/2 { s8 bes'8 ees''8 } \tuplet 3/2 { s8 bes'8 d''!8 } \tuplet 3/2 { s8 bes'8 des''!8 } | % m.16
  \tuplet 3/2 { s8 bes'8 des''!8 } \tuplet 3/2 { s8 bes'8 d''!8 } \tuplet 3/2 { s8 aes'8 bes'8 } \tuplet 3/2 { s8 aes'8 bes'8 } | % m.17
  \tuplet 3/2 { s8 g'8 bes'8 } \tuplet 3/2 { s8 bes'8 ees''8 } \tuplet 3/2 { s8 bes'8 d''!8 } \tuplet 3/2 { s8 bes'8 des''!8 } | % m.18
  \tuplet 3/2 { s8 bes'8 des''!8 } \tuplet 3/2 { s8 bes'8 d''!8 } \tuplet 3/2 { s8 f'8 aes'8 } \tuplet 3/2 { s8 f'8 aes'8 } | % m.19
  \tuplet 3/2 { s8 ees'8 g'8 } \tuplet 3/2 { c''8 ees'8 ges'8 } \tuplet 3/2 { des''!8 ees'8 g'!8 } \tuplet 3/2 { a'!8 ees'8 ges'8 } | % m.20
  \tuplet 3/2 { bes'8 ees'8 g'!8 } \tuplet 3/2 { c''8 ees'8 ges'8 } \tuplet 3/2 { des''8 ees'8 g'!8 } \tuplet 3/2 { a'!8 ees'8 ges'8 } | % m.21
  \tuplet 3/2 { bes'8 ees'8 g'!8 } \tuplet 3/2 { s8 ees'8 ges'8 } \tuplet 3/2 { s8 ees'8 g'!8 } \tuplet 3/2 { s8 f'8 ces''8 } | % m.22
  \tuplet 3/2 { s8 ees'8 c''8 } \tuplet 3/2 { s8 ees'8 g'8 } \tuplet 3/2 { s8 ees'8 g'8 } \tuplet 3/2 { s8 des'!8 g'8 } | % m.23
  s4 \tuplet 3/2 { s8 c''8 ees''8 } \tuplet 3/2 { s8 bes'8 ees''8 } \tuplet 3/2 { s8 aes'8 ees''8 } | % m.24
  \tuplet 3/2 { s8 aes'8 des''8 } \tuplet 3/2 { s8 aes'8 des''8 } \tuplet 3/2 { s8 ees'8 bes'8 } \tuplet 3/2 { s8 ees'8 bes'8 } | % m.25
  \tuplet 3/2 { s8 ees'8 aes'8 } \tuplet 3/2 { s8 e'!8 bes'8 } \tuplet 3/2 { s8 f'8 aes'8 } \tuplet 3/2 { s8 ges'8 a'!8 } | % m.26
  \tuplet 3/2 { s8 f'8 bes'8 } \tuplet 3/2 { s8 f'8 bes'8 } \tuplet 3/2 { s8 ees'8 aes'8 } \tuplet 3/2 { s8 ees'8 g'8 } | % m.27
  s4 \tuplet 3/2 { s8 c''8 ees''8 } \tuplet 3/2 { s8 d''!8 aes''8 } \tuplet 3/2 { s8 bes'8 d''8 } | % m.28
  \tuplet 3/2 { s8 bes'8 des''!8 } \tuplet 3/2 { s8 bes'8 des''8 } \tuplet 3/2 { s8 aes'8 c''8 } \tuplet 3/2 { s8 aes'8 c''8 } | % m.29
  \tuplet 3/2 { s8 ges'8 aes'8 } \tuplet 3/2 { s8 f'8 s8 } \tuplet 3/2 { s8 ees'8 aes'8 } \tuplet 3/2 { s8 ees'8 g'!8 } | % m.30
  \tuplet 3/2 { s8 c'8 ees'8 } \tuplet 3/2 { s8 ees'8 aes'8 } \tuplet 3/2 { s8 c'8 aes'8 } \tuplet 3/2 { s8 ees'8 aes'8 } | % m.31
  \tuplet 3/2 { s8 c'8 ges'8 } \tuplet 3/2 { s8 des'8 g'!8 } s2 | % m.32
  s4 \tuplet 3/2 { s8 ees'8 aes'8 } \tuplet 3/2 { s8 c'8 aes'8 } \tuplet 3/2 { s8 ees'8 aes'8 } | % m.33
  \tuplet 3/2 { s8 c'8 ges'8 } \tuplet 3/2 { s8 des'8 g'!8 } s2 | % m.34
  \tuplet 3/2 { s8 c''8 ees''8 } \tuplet 3/2 { s8 c''8 fis''8 } \tuplet 3/2 { s8 b'!8 g''8 } \tuplet 3/2 { s8 bes'!8 e''!8 } | % m.35
  \tuplet 3/2 { s8 a'!8 ees''!8 } \tuplet 3/2 { s8 aes'!8 d''!8 } \tuplet 3/2 { s8 g'8 des''!8 } \tuplet 3/2 { s8 ges'8 c''8 } | % m.36
  \tuplet 3/2 { s8 f'8 des''8 } \tuplet 3/2 { s8 g'!8 e''!8 } \tuplet 3/2 { s8 aes'8 f''8 } \tuplet 3/2 { s8 bes'8 aes''8 } | % m.37
  \tuplet 3/2 { s8 c''8 ees''8 } \tuplet 3/2 { s8 aes'8 c''8 } \tuplet 3/2 { s8 ees'8 g'8 } s4 | % m.38
  \tuplet 3/2 { s8 c'8 ees'8 } \tuplet 3/2 { s8 ees'8 aes'8 } \tuplet 3/2 { s8 c'8 aes'8 } \tuplet 3/2 { s8 ees'8 aes'8 } | % m.39
  \tuplet 3/2 { s8 c'8 ges'8 } \tuplet 3/2 { s8 des'8 g'!8 } s2 | % m.40
  s4 \tuplet 3/2 { s8 ees'8 aes'8 } \tuplet 3/2 { s8 c'8 aes'8 } \tuplet 3/2 { s8 ees'8 aes'8 } | % m.41
  \tuplet 3/2 { s8 c'8 ges'8 } \tuplet 3/2 { s8 des'8 g'!8 } s2 | % m.42
  \tuplet 3/2 { s8 c''8 ees''8 } \tuplet 3/2 { s8 c''8 fis''8 } \tuplet 3/2 { s8 b'!8 g''8 } \tuplet 3/2 { s8 bes'!8 e''!8 } | % m.43
  \tuplet 3/2 { s8 a'!8 ees''!8 } \tuplet 3/2 { s8 aes'!8 d''!8 } \tuplet 3/2 { s8 g'8 des''!8 } \tuplet 3/2 { s8 ges'8 c''8 } | % m.44
  \tuplet 3/2 { s8 f'8 des''8 } \tuplet 3/2 { s8 g'!8 e''!8 } \tuplet 3/2 { s8 aes'8 f''8 } \tuplet 3/2 { s8 bes'8 aes''8 } | % m.45
  \tuplet 3/2 { s8 c''8 ees''8 } \tuplet 3/2 { s8 aes'8 c''8 } \tuplet 3/2 { s8 ees'8 g'8 } s4 | % m.46
  \tuplet 3/2 { s8 c'8 ees'8 } \tuplet 3/2 { s8 a!8 ees'8 } \tuplet 3/2 { s8 bes8 ees'8 } \tuplet 3/2 { s8 c'8 ges'8 } | % m.47
  \tuplet 3/2 { s8 ees'8 g'!8 } \tuplet 3/2 { s8 des'8 g'8 } \tuplet 3/2 { s8 bes8 des'8 } \tuplet 3/2 { s8 bes8 des'8 } | % m.48
  \tuplet 3/2 { s8 c'8 ees'8 } \tuplet 3/2 { s8 a!8 ees'8 } \tuplet 3/2 { s8 bes8 ees'8 } \tuplet 3/2 { s8 c'8 ges'8 } | % m.49
  \tuplet 3/2 { s8 ees'8 g'!8 } \tuplet 3/2 { s8 des'8 g'8 } \tuplet 3/2 { s8 bes8 des'8 } \tuplet 3/2 { s8 bes8 des'8 } | % m.50
  s1 | % m.51
  s1 | % m.52
  s1 | % m.53
  s1 | % m.54
  s1 | % m.55
  s1 | % m.56
  s1 | % m.57
  s1 | % m.58
}

lowerOne = {
  \clef bass
  \global
  \omit TupletNumber
  \omit TupletBracket
  \oneVoice
  \tuplet 3/2 { aes,8( ees8 aes8 } \tuplet 3/2 { c'8 aes8 ees8 } \tuplet 3/2 { c8 ees8 aes8 } \tuplet 3/2 { c'8 aes8 ees8 } | % m.1
  \tuplet 3/2 { bes,8 f8 aes8 } \tuplet 3/2 { des'8 aes8 f8 } \tuplet 3/2 { g,8 ees8 g8 } \tuplet 3/2 { bes8 g8 ees8) } | % m.2
  \voiceOne
  \tuplet 3/2 { s8 aes8 c8 } \tuplet 3/2 { s8 g8 bes,8 } \tuplet 3/2 { s8 f8 aes,8 } \tuplet 3/2 { s8 ees!8 ges,8 } | % m.3
  \tuplet 3/2 { s8 des8 f,8 } \tuplet 3/2 { s8 des8 bes,8 } \tuplet 3/2 { s8 c8 ees8 } \tuplet 3/2 { s8 des8 ees8 } | % m.4
  \oneVoice
  \tuplet 3/2 { aes,8( ees8 aes8 } \tuplet 3/2 { c'8 aes8 ees8 } \tuplet 3/2 { f,8 bes,8 d!8 } \tuplet 3/2 { aes8 d8 bes,8) } | % m.5
  \tuplet 3/2 { ees,8( bes,8 des!8 } \tuplet 3/2 { g8 des8 bes,8 } \tuplet 3/2 { aes,8 ees8 aes8 } \tuplet 3/2 { c'8 aes8 ees8) } | % m.6
  \voiceOne
  \tuplet 3/2 { s8 ees8 c8 } \tuplet 3/2 { s8 des8 aes,8 } \tuplet 3/2 { s8 c8 ees8 } \tuplet 3/2 { s8 des8 ees8 } | % m.7
  \tuplet 3/2 { s8 aes8 ees8 } \tuplet 3/2 { s8 ees8 c8 } \tuplet 3/2 { s8 g8 ees8 } \tuplet 3/2 { s8 aes8 ees8 } | % m.8
  \tuplet 3/2 { s8 g8 ees8 } \tuplet 3/2 { s8 g8 bes,8 } \tuplet 3/2 { s8 f8 bes,8 } \tuplet 3/2 { s8 ees8 bes,8 } | % m.9
  \tuplet 3/2 { s8 cis8 bes,8 } \tuplet 3/2 { s8 d!8 bes,8 } \tuplet 3/2 { s8 d8 bes,8 } \tuplet 3/2 { s8 d8 bes,8 } | % m.10
  \tuplet 3/2 { s8 d!8 bes,8 } \tuplet 3/2 { s8 g8 bes,8 } \tuplet 3/2 { s8 f8 bes,8 } \tuplet 3/2 { s8 c8 bes,8 } | % m.11
  \tuplet 3/2 { s8 d!8 aes,8 } \tuplet 3/2 { s8 ees8 aes,8 } \tuplet 3/2 { s8 d8 g,8 } \tuplet 3/2 { s8 c8 g,8 } | % m.12
  \oneVoice
  \tuplet 3/2 { <g,, g,>8 d!8 g8 } \tuplet 3/2 { b!8 g8 d8 } \tuplet 3/2 { g,8 d8 g8 } \tuplet 3/2 { b8 g8 d8 } | % m.13
  \tuplet 3/2 { aes,8 ees8 aes8 } \tuplet 3/2 { c'8 aes8 ees8 } \tuplet 3/2 { a,!8 ees8 ges8 } \tuplet 3/2 { c'8 ges8 ees8 } | % m.14
  \tuplet 3/2 { bes,8 g!8 bes8 } \tuplet 3/2 { ees'8 bes8 g8 } \tuplet 3/2 { bes,8 f8 aes8 } \tuplet 3/2 { d'!8 aes8 f8 } | % m.15
  \voiceOne
  \tuplet 3/2 { s8 ees'8 g8 } \tuplet 3/2 { s8 g'8 bes8 } \tuplet 3/2 { s8 f'8 bes8 } \tuplet 3/2 { s8 e'!8 bes8 } | % m.16
  \tuplet 3/2 { s8 e'!8 bes8 } \tuplet 3/2 { s8 f'8 bes8 } \tuplet 3/2 { s8 d'!8 aes8 } \tuplet 3/2 { s8 d'8 aes8 } | % m.17
  \tuplet 3/2 { s8 ees'8 bes8 } \tuplet 3/2 { s8 g'8 bes8 } \tuplet 3/2 { s8 f'8 bes8 } \tuplet 3/2 { s8 e'!8 bes8 } | % m.18
  \tuplet 3/2 { s8 e'!8 bes8 } \tuplet 3/2 { s8 f'8 bes8 } \tuplet 3/2 { s8 f8 aes8 } \tuplet 3/2 { bes8 aes8 f8 } | % m.19
  \tuplet 3/2 { s8 g8 bes8 } \tuplet 3/2 { s8 a!8 ees8 } \tuplet 3/2 { s8 bes8 ees8 } \tuplet 3/2 { s8 c'8 ees8 } | % m.20
  \tuplet 3/2 { s8 des'8 ees8 } \tuplet 3/2 { s8 a!8 ees8 } \tuplet 3/2 { s8 bes8 ees8 } \tuplet 3/2 { s8 c'8 ees8 } | % m.21
  \tuplet 3/2 { s8 des'8 ees8 } \tuplet 3/2 { s8 a!8 ees8 } \tuplet 3/2 { s8 bes8 ees8 } \tuplet 3/2 { s8 ces'8 ees8 } | % m.22
  \tuplet 3/2 { s8 g8 c8 } \tuplet 3/2 { s8 bes,8 ees8 } \tuplet 3/2 { s8 ees,8 des!8 } \tuplet 3/2 { s8 ees,8 bes,8 } | % m.23
  \oneVoice
  \tuplet 3/2 { <aes,, aes,>8 ees8 aes8 } \tuplet 3/2 { c'8 aes8 ees8 } \tuplet 3/2 { c8 ees8 aes8 } \tuplet 3/2 { ees'8 aes8 ees8 } | % m.24
  \tuplet 3/2 { bes,8 f8 aes8 } \tuplet 3/2 { des'8 aes8 f8 } \tuplet 3/2 { g,8 ees8 g8 } \tuplet 3/2 { bes8 g8 ees8 } | % m.25
  \voiceOne
  \tuplet 3/2 { s8 aes8 c8 } \tuplet 3/2 { s8 g8 bes,8 } \tuplet 3/2 { s8 f8 aes,8 } \tuplet 3/2 { s8 ees!8 ges,8 } | % m.26
  \tuplet 3/2 { s8 des8 f,8 } \tuplet 3/2 { s8 des8 bes,8 } \tuplet 3/2 { s8 c8 ees8 } \tuplet 3/2 { s8 des8 ees8 } | % m.27
  \oneVoice
  \tuplet 3/2 { aes,8 ees8 aes8 } \tuplet 3/2 { c'8 aes8 ees8 } \tuplet 3/2 { f,8 bes,8 d!8 } \tuplet 3/2 { aes8 d8 bes,8 } | % m.28
  \voiceOne
  \tuplet 3/2 { s8 bes,8 des!8 } \tuplet 3/2 { ees8 des8 bes,8 } \tuplet 3/2 { s8 f,8 aes,8 } \tuplet 3/2 { c8 aes,8 f,8 } | % m.29
  \tuplet 3/2 { s8 c8 aes,8 } \tuplet 3/2 { s8 des8 aes,8 } \tuplet 3/2 { s8 c8 ees8 } \tuplet 3/2 { s8 des8 ees8 } | % m.30
  \tuplet 3/2 { s8 aes8 ees8 } \tuplet 3/2 { s8 c'8 ees8 } \tuplet 3/2 { s8 aes8 ees8 } \tuplet 3/2 { s8 c'8 ees8 } | % m.31
  \tuplet 3/2 { s8 a!8 ees8 } \tuplet 3/2 { s8 bes8 ees8 } \tuplet 3/2 { s8 bes,8 des8 } \tuplet 3/2 { g8 des8 bes,8 } | % m.32
  \tuplet 3/2 { s8 aes8 ees8 } \tuplet 3/2 { s8 c'8 ees8 } \tuplet 3/2 { s8 aes8 ees8 } \tuplet 3/2 { s8 c'8 ees8 } | % m.33
  \tuplet 3/2 { s8 a!8 ees8 } \tuplet 3/2 { s8 bes8 ees8 } \tuplet 3/2 { s8 bes,8 des8 } \tuplet 3/2 { g8 des8 bes,8 } | % m.34
  \tuplet 3/2 { s8 aes8 ees8 } \tuplet 3/2 { s8 aes'8 c'8 } \tuplet 3/2 { s8 g'8 d'!8 } \tuplet 3/2 { s8 c'8 g8 } | % m.35
  \tuplet 3/2 { s8 f'8 c'8 } \tuplet 3/2 { s8 bes8 f8 } \tuplet 3/2 { s8 ees'8 bes8 } \tuplet 3/2 { s8 aes8 ees8 } | % m.36
  \tuplet 3/2 { s8 des'8 aes8 } \tuplet 3/2 { s8 bes8 e!8 } \tuplet 3/2 { s8 b!8 f8 } \tuplet 3/2 { s8 bes!8 f8 } | % m.37
  \tuplet 3/2 { s8 aes,8 c8 } \tuplet 3/2 { ees8 c8 aes,8 } \tuplet 3/2 { s8 g,8 bes,8 } \tuplet 3/2 { des8 bes,8 g,8 } | % m.38
  \tuplet 3/2 { s8 aes8 ees8 } \tuplet 3/2 { s8 c'8 ees8 } \tuplet 3/2 { s8 aes8 ees8 } \tuplet 3/2 { s8 c'8 ees8 } | % m.39
  \tuplet 3/2 { s8 a!8 ees8 } \tuplet 3/2 { s8 bes8 ees8 } \tuplet 3/2 { s8 bes,8 des8 } \tuplet 3/2 { g8 des8 bes,8 } | % m.40
  \tuplet 3/2 { s8 aes8 ees8 } \tuplet 3/2 { s8 c'8 ees8 } \tuplet 3/2 { s8 aes8 ees8 } \tuplet 3/2 { s8 c'8 ees8 } | % m.41
  \tuplet 3/2 { s8 a!8 ees8 } \tuplet 3/2 { s8 bes8 ees8 } \tuplet 3/2 { s8 bes,8 des8 } \tuplet 3/2 { g8 des8 bes,8 } | % m.42
  \tuplet 3/2 { s8 aes8 ees8 } \tuplet 3/2 { s8 aes'8 c'8 } \tuplet 3/2 { s8 g'8 d'!8 } \tuplet 3/2 { s8 c'8 g8 } | % m.43
  \tuplet 3/2 { s8 f'8 c'8 } \tuplet 3/2 { s8 bes8 f8 } \tuplet 3/2 { s8 ees'8 bes8 } \tuplet 3/2 { s8 aes8 ees8 } | % m.44
  \tuplet 3/2 { s8 des'8 aes8 } \tuplet 3/2 { s8 bes8 e!8 } \tuplet 3/2 { s8 b!8 f8 } \tuplet 3/2 { s8 bes!8 f8 } | % m.45
  \tuplet 3/2 { s8 aes,8 c8 } \tuplet 3/2 { ees8 c8 aes,8 } \tuplet 3/2 { s8 g,8 bes,8 } \tuplet 3/2 { des8 bes,8 g,8 } | % m.46
  \tuplet 3/2 { s8 aes8 ees8 } \tuplet 3/2 { s8 fis8 ees8 } \tuplet 3/2 { s8 g8 ees8 } \tuplet 3/2 { s8 a!8 ees8 } | % m.47
  \tuplet 3/2 { s8 bes8 ees8 } \tuplet 3/2 { s8 ees8 bes,8 } \tuplet 3/2 { s8 ges8 bes,8 } \tuplet 3/2 { s8 ees8 bes,8 } | % m.48
  \tuplet 3/2 { s8 aes8 ees8 } \tuplet 3/2 { s8 fis8 ees8 } \tuplet 3/2 { s8 g8 ees8 } \tuplet 3/2 { s8 a!8 ees8 } | % m.49
  \tuplet 3/2 { s8 bes8 ees8 } \tuplet 3/2 { s8 ees8 bes,8 } \tuplet 3/2 { s8 ges8 bes,8 } \tuplet 3/2 { s8 ees8 bes,8 } | % m.50
  \oneVoice
  \tuplet 3/2 { aes,8\sustainOn( ees8 c8 } \tuplet 3/2 { aes,8 c8 ees8 }
  \tuplet 3/2 { aes8 c'8 aes'8 } \tuplet 3/2 { ees'8 c'8 aes8 } | % m.51
  \tuplet 3/2 { ees8 c8 aes,8 } \tuplet 3/2 { c8 ees8 aes8 }
  \clef treble \tuplet 3/2 { c'8 ees'8 c''8 } \tuplet 3/2 { aes'8 ees'8 c'8 } | % m.52
  \clef bass \tuplet 3/2 { aes8 ees8 c8 } \tuplet 3/2 { ees8 aes8 c'8 }
  \clef treble \tuplet 3/2 { ees'8 aes'8 ees''8 } \tuplet 3/2 { c''8 aes'8 ees'8) } | % m.53
  \tuplet 3/2 { c'8 aes8 ees8 } \tuplet 3/2 { aes8 c'8 ees'8 }
  \tuplet 3/2 { aes'8 c''8 aes''8 } \tuplet 3/2 { ees''8 c''8 aes'8 } | % m.54
  \tuplet 3/2 { ees'8 c'8 aes8 } \tuplet 3/2 { c'8 ees'8 aes'8 }
  \tuplet 3/2 { c''8 ees''8 c'''8 } \tuplet 3/2 { aes''8 ees''8 c''8 } | % m.55
  \tuplet 3/2 { aes''8 ees''8 c''8 } \tuplet 3/2 { aes'8 ees'8 c'8 }
  \clef bass \tuplet 3/2 { aes8 ees8 c8 } \voiceTwo \tuplet 3/2 { aes,8 ees,8 c,8 } | % m.56
  aes,,4 r4\sustainOff \oneVoice <ees,, g,, bes,, ees,>4\sustainOn r4\sustainOff | % m.57
  <aes,, c, ees, aes,>4\sustainOn r4 r2\sustainOff \bar "|." | % m.58
}

lowerTwo = {
  \voiceTwo
  s1 | % m.1
  s1 | % m.2
  aes,4( g,4 f,4 ees,!4) | % m.3
  des,4( bes,,4 ees,4 ees,4) | % m.4
  s1 | % m.5
  s1 | % m.6
  aes,4 des,4 ees,4 ees,4 | % m.7
  aes,4 c4 bes,4 aes,4 | % m.8
  g,4 g,4 f,4 ees,4 | % m.9
  cis,4 d,!4 f,4 d,4 | % m.10
  bes,,4 g,4 f,4 e,!4 | % m.11
  d,!4 ees,4 d,4 c,4 | % m.12
  s1 | % m.13
  s1 | % m.14
  s1 | % m.15
  ees4 g4 f4 e!4 | % m.16
  e!4 f4 bes,4 d!4 | % m.17
  ees4 g4 f4 e!4 | % m.18
  e!4 f4 bes,2 | % m.19
  ees4 a,!4 bes,4 c4 | % m.20
  des!4 a,!4 bes,4 c4 | % m.21
  des4 a,!4 bes,4 aes,!4 | % m.22
  g,4 ees,4 des,!4 bes,,4 | % m.23
  s1 | % m.24
  s1 | % m.25
  aes,4 g,4 f,4 ees,!4 | % m.26
  des,4 bes,,4 ees,4 ees,4 | % m.27
  s1 | % m.28
  ees,2 des,2 | % m.29
  c,4 des,4 ees,4 ees,4 | % m.30
  aes,4 c4 aes,4 c4 | % m.31
  a,!4 bes,4 ees,2 | % m.32
  aes,4 c4 aes,4 c4 | % m.33
  a,!4 bes,4 ees,2 | % m.34
  aes,4 aes4 g4 c4 | % m.35
  f4 bes,4 ees4 aes,4 | % m.36
  des4 des4 des4 d!4 | % m.37
  ees,4 s4 ees,4 s4 | % m.38
  aes,4 c4 aes,4 c4 | % m.39
  a,!4 bes,4 ees,2 | % m.40
  aes,4 c4 aes,4 c4 | % m.41
  a,!4 bes,4 ees,2 | % m.42
  aes,4 aes4 g4 c4 | % m.43
  f4 bes,4 ees4 aes,4 | % m.44
  des4 des4 des4 d!4 | % m.45
  ees,4 s4 ees,4 s4 | % m.46
  aes,4 fis,4 g,4 a,!4 | % m.47
  bes,4 ees,4 ges,4 ees,4 | % m.48
  aes,4 fis,4 g,4 a,!4 | % m.49
  bes,4 ees,4 ges,4 ees,4 | % m.50
  s1 | % m.51
  s1 | % m.52
  s1 | % m.53
  s1 | % m.54
  s1 | % m.55
  s1 | % m.56
  s1 | % m.57
  s1 | % m.58
}

\score {
  \new PianoStaff <<
    \new Staff = "upper" <<
      \new Voice = "upperOne" \upperOne
      \new Voice = "upperTwo" \upperTwo
    >>
    \new Staff = "lower" <<
      \new Voice = "lowerOne" \lowerOne
      \new Voice = "lowerTwo" \lowerTwo
    >>
  >>
  \layout {}
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "upper" <<
        \new Voice = "upperOne" \upperOne
        \new Voice = "upperTwo" \upperTwo
      >>
      \new Staff = "lower" <<
        \new Voice = "lowerOne" \lowerOne
        \new Voice = "lowerTwo" \lowerTwo
      >>
    >>
  }
  \midi {
    \tempo 4 = 160
  }
}
