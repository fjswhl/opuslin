\version "2.26.0"

\header {
  title = "Sechs Kinderstücke, Op. 72 — No. 5"
  composer = "Felix Mendelssohn (1809-1847)"
  tagline = ##f
}

global = {
  \key g \minor
  \time 4/4
}

rh = {
  \global
  \clef treble
  \tempo "Allegro assai." 4 = 160
  \partial 2
  <g' d''>4-!\p <g' a'>8.( bes'16 | % m.0
  g'4)-! r8 g'8-. <g' a'>8-. <g' bes'>8-. <g' c''>8-. <g' d''>8-. | % m.1
  <g' d''>4( g''8) r8 <g' d''>4-! <fis' a'>8.( bes'16 | % m.2
  g'4)-! <d' fis'>8.( g'16 <es' a'>4)-! <c' es' g'>8.( a'16 | % m.3
  <a c' d'>2) <d' g' bes' d''>4-!\f <g' a'>8.( bes'16 | % m.4
  g'4)-! r8 g'8-. <g' a'>8-. <g' bes'>8-. <g' c''>8-. <g' d''>8-. | % m.5
  <g' d''>4( g''8) r8 <d' d''>4-!\sf <fis' a'>8.( bes'16 | % m.6
  g'4)-! <d' fis'>8.( g'16 <c' es' a'>4)-! <c' d'>4 | % m.7
  <<
    { \voiceOne g'2~^\sf g'4 r4 }
    \new Voice { \voiceTwo bes4.\pp bes8-. c'8-. d'8-. es'8-. c'8-. }
  >> \oneVoice | % m.8
  d'8( c'8) bes8-. bes8-. c'8-. d'8-. es'8-. c'8-. | % m.9
  d'8( c'8) bes8-._\markup { \italic "cresc." } bes8-. d'8-. e'!8-. f'8-. g'8-. | % m.10
  a'8(\f g'8) f'8-. f'8-. g'8-.\pp a'8-. bes'8-. g'8-. | % m.11
  a'8( g'8) f'8-. f'8-. g'8-. a'8-. bes'8-. g'8-. | % m.12
  a'8( g'8) f'8-._\markup { \italic "cresc." } g'8-. a'8-. bes'8-. c''8-. d''8-. | % m.13
  es''!8(\f d''8) c''8-. c''8-. d''8-. es''8-. f''8-. d''8-. | % m.14
  es''8(_\markup { \italic "sempre" \dynamic "f" \italic "e stacc." } d''8) c''8-. c''8-. d''8-. es''8-. f''8-. d''8-. | % m.15
  es''8(\sf d''8) c''8-. g''8-. d''8(\sf c''8) bes'8-. f''8-. | % m.16
  c''8(\sf bes'8) a'8-. es''8-. bes'8(\sf a'8) g'8-. d''8-. | % m.17
  a'8(\sf g'8) fis'8-. c''8-. r8 g'8-._\markup { \italic "dimin." } es'8-. c''8-. | % m.18
  r8 g'8-. fis'8-. c''8-. r8 g'8-. es'8-. c''8-. | % m.19
  r8\pp g'8-. fis'8-. eis'8-. fis'8-. g'8-. gis'8-. a'8-. | % m.20
  bes'!8-. b'!8-. c''8-. cis''8-. d''4-! <fis' a'>8.( bes'!16 | % m.21
  g'4)-! r8 g'8-. <g' a'>8-. <g' bes'>8-. <g' c''>8-. <g' d''>8-. | % m.22
  <g' d''>4( g''8) r8 d''4-! <fis' a'>8.( bes'16 | % m.23
  g'4)-! <d' fis'>8.( g'16 <es' a'>4)-! <c' es' g'>8.( a'16 | % m.24
  <a c' d'>2) <d' g' bes' d''>4-!\f <g' a'>8.( bes'16 | % m.25
  g'4)-! r8 g'8-. <g' a'>8-. <g' bes'>8-. <g' c''>8-. <g' d''>8-. | % m.26
  <g' d''>4( g''8) r8 <d' d''>4-! <fis' a'>8.( bes'16 | % m.27
  g'4)-! <d' fis'>8.( g'16 <c' es' a'>4)-! <c' d'>4 | % m.28
  <<
    { \voiceOne g'2~^\sf g'4 r4 }
    \new Voice { \voiceTwo <bes d'>4.\pp c'8-. d'8-. es'8-. f'!8-. d'8-. }
  >> \oneVoice | % m.29
  es'8( d'8) c'8-. c'8-. d'8-. es'8-. f'8-. d'8-. | % m.30
  es'8( d'8) c'8-. d'8-. es'8-._\markup { \italic "cresc." } f'8-. g'8-. as'8-. | % m.31
  bes'8(\f as'8) g'8-. <es' g'>8-.\p <es' as'>8-. <es' bes'>8-. <es' c''>8-. <es' as'>8-. | % m.32
  <es' bes'>8( as'8) g'8-. <es' g'>8-. <es' as'>8-. <es' bes'>8-. <es' c''>8-. <es' as'>8-. | % m.33
  <es' bes'>8( as'8) g'8-. as'8-. bes'8-._\markup { \italic "sempre" \dynamic "f" } c''8-. des''8-. bes'8-. | % m.34
  es''8( des''8) c''8-. c''8-. bes'8-. c''8-. des''8-. bes'8-. | % m.35
  es''8( des''8) c''8-. c''8-. bes'8-. c''8-. des''8-. bes'8-. | % m.36
  es''8(\sf des''8) c''8-. es''8-. des''8(\sf c''8) bes'8-. es''8-. | % m.37
  c''8(\ff bes'8) as'8 des''8 c''8( bes'8) g'8 c''8 | % m.38
  r8\p as'8-. g'8-. des''8-. r8 as'8-. g'8-. c''8-. | % m.39
  bes'8(\f as'8) g'8-. c''8-. bes'8(\> as'8) g'8-. c''8-.\! | % m.40
  r8 g'8-._\markup { \italic "sempre dimin." } fis'8-. c''8-. r8 g'8-. es'8-. c''8-. | % m.41
  r8 g'8-. fis'8-. c''8-. r8 g'8-. es'8-. c''8-. | % m.42
  r8\pp g'8-. fis'8-. eis'8-. fis'8-. g'8-. gis'8-. a'8-. | % m.43
  bes'!8-. b'!8-. c''8-. cis''8-. d''4-! <c'! d' a'>8.(\p bes'!16 | % m.44
  <bes d' g'>4)-! r8 g'8-. <g' a'>8-. <g' bes'>8-. <g' c''>8-. <g' d''>8-. | % m.45
  <g' d''>4( g''8) r8 d''4-! <c' d' a'>8.( bes'16 | % m.46
  <bes g'>4)-! <d' fis'>8.( g'16 <es' a'>4)-! <c' es' g'>8.( a'16 | % m.47
  <a c' d'>2) <d' g' bes' d''>4-!\f <g' a'>8.( bes'16 | % m.48
  g'4)-! r8 g'8-. <g' a'>8-. <g' bes'>8-. <g' c''>8-. <g' d''>8-. | % m.49
  <g' d''>4( g''8) r8 <d' d''>4-!\sf <fis' a'>8.( bes'16 | % m.50
  g'4)-! <d' fis'>8.( g'16 <c' es' a'>4)-! d'4 | % m.51
  <d' g' bes' d''>2 d''4-!\sf <c' fis' a'>8.(_\markup { \italic "più" \dynamic "f" } bes'16 | % m.52
  <bes g'>4)-! <d' fis'>8.( g'16 <es' a'>4)-! d'4 | % m.53
  <d' g' bes' d''>2 <d' a' d''>4-!\ff <c' d' a'>8.( bes'16 | % m.54
  <bes g'>4)-! fis'8.( g'16 a'4) <fis c' d'>4 | % m.55
  <g bes d' g'~>2\sf g'2~\p | % m.56
  <<
    { \voiceOne g'1\( }
    \new Voice { \voiceTwo r4 r8 g8-. a8-. bes8-. c'8-. d'8-. }
  >> \oneVoice | % m.57
  <d' g'>4\) g'4~\sf g'2~\p | % m.58
  <<
    { \voiceOne g'1~\( }
    \new Voice { \voiceTwo r4 r8 g8-. a8-. bes8-. c'8-. d'8-. }
  >> \oneVoice | % m.59
  <<
    { \voiceOne g'1\)\( }
    \new Voice { \voiceTwo <bes d'>4_\markup { \italic "dimin." } r8 g8-. a8-. bes8-. c'8-. d'8-. }
  >> \oneVoice | % m.60
  <<
    { \voiceOne g'1\) }
    \new Voice { \voiceTwo <bes d'>4_\markup { \italic "cresc." } r8 g8-. a8-. bes8-. c'8-. d'8-. }
  >> \oneVoice | % m.61
  g8-._\markup { \italic "dimin." } a8-. bes8-. d'8-. g8-. a8-. bes8-. d'8-. | % m.62
  g8-. a8-. bes8-. d'8-. g8-. a8-. bes8-. d'8-. | % m.63
  g4\pp r4 g4 r4 | % m.64
  g4 r4\fermata \bar "|." % m.65
}

lh = {
  \global
  \clef bass
  \partial 2
  <g bes d'>4 <g c' es'>4( | % m.0
  <g bes d'>4) r8 <g bes d'>8-. <g c' es'>8-. <g c' es'>8-. <g c' es'>8-. <g c' es'>8-. | % m.1
  <g bes d'>4. r8 <g bes d'>4 <d c'>4( | % m.2
  <es bes>4) <bes, g>4( <c g>4) <a, a>4( | % m.3
  fis,2) g,4-! <g c' es'>4( | % m.4
  <g bes d'>4) r8 <g bes d'>8-. <g c' es'>8-. <g c' es'>8-. <g c' es'>8-. <g c' es'>8-. | % m.5
  <g bes d'>4. r8 d,4-! <d c'>4( | % m.6
  <es bes>4) bes,4( c4) <d fis>4 | % m.7
  <g, g>4. g8-. <g a>8-. <g bes>8-. <g c'>8-. <g a>8-. | % m.8
  <g bes>8( <g a>8) g8-. g8-. <g a>8-. <g bes>8-. <g c'>8-. <g a>8-. | % m.9
  <g bes>8( <g a>8) g8-. a8-. bes8-. \clef treble c'8-. d'8-. e'!8-. | % m.10
  <d' f'>8( e'!8) d'8-. d'8-. <d' e'>8-. <d' f'>8-. <d' g'>8-. <d' e'>8-. | % m.11
  <d' f'>8( e'!8) d'8-. d'8-. <d' e'>8-. <d' f'>8-. <d' g'>8-. <d' e'>8-. | % m.12
  <d' f'>8( e'!8) d'8-. e'8-. f'8-. g'8-. a'8-. bes'8-. | % m.13
  c''8( bes'8) a'8-. <f' a'>8-. <f' bes'>8-. <f' c''>8-. <f' d''>8-. <f' bes'>8-. | % m.14
  <f' c''>8( bes'8) a'8-. <f' a'>8-. <f' bes'>8-. <f' c''>8-. <f' d''>8-. <f' bes'>8-. | % m.15
  <f' c''>8( bes'8) a'8-. a'8-. bes'8( a'8) g'8-. g'8-. | % m.16
  a'8( g'8) f'8-. f'8-. g'8( f'8) es'8 es'8 | % m.17
  f'8( es'8) d'8 d'8 f'!8( es'8) d'8 d'8 | % m.18
  f'!8( es'8) d'8 d'8 f'8( es'8) d'8 d'8 | % m.19
  f'!8( es'8) d'8 r8 r2 | % m.20
  r2 r4 \clef bass <d c'>4( | % m.21
  <g bes>4) r8 <g bes d'>8-. <g c' es'>8-. <g c' es'>8-. <g c' es'>8-. <g c' es'>8-. | % m.22
  <g bes d'>4. r8 d,4-! <d c'>4( | % m.23
  <es bes>4) bes,4( c4) a,4( | % m.24
  <fis, d>2) g,4-! <g c' es'>4( | % m.25
  <g bes d'>4) r8 <g bes d'>8-. <g c' es'>8-. <g c' es'>8-. <g c' es'>8-. <g c' es'>8-. | % m.26
  <g bes d'>4. r8 d,4-! <d c'>4( | % m.27
  <es bes>4) bes,4( c4) <d fis>4 | % m.28
  <g, g>4. <a, g>8-. <b,! g>8-. <c g>8-. <d g>8-. <b, g>8-. | % m.29
  <c g>8( d8) es8-. <es g>8-. <b,! g>8-. <c g>8-. <d g>8-. <b, g>8-. | % m.30
  <c g>8( d8) es8-. b,!8-. c8-. d8-. es8-. f8-. | % m.31
  g8( f8) es8-. es8-. f8-. g8-. as8-. f8-. | % m.32
  g8( f8) es8-. es8-. f8-. g8-. as8-. f8-. | % m.33
  g8( f8) es8-. <f es'>8-. <g es'>8-. <as es'>8-. <bes es'>8-. <g es'>8-. | % m.34
  <c' es'>8( bes8) as8-. <as es'>8-. <g es'>8-. <as es'>8-. <bes es'>8-. <g es'>8-. | % m.35
  <c' es'>8( bes8) as8-. <as es'>8-. <g es'>8-. <as es'>8-. <bes es'>8-. <g es'>8-. | % m.36
  <c' es'>8( bes8) as8-. as8-. <bes g'>8( as8) g8-. g8-. | % m.37
  \clef treble as'8( g'8) f'8 f'8 as'8( g'8) f'8 f'8 | % m.38
  g'8( f'8) es'8 es'8 g'8( f'8) es'8 es'8 | % m.39
  g'8( f'8) es'8 es'8 g'8( f'8) es'8 es'8 | % m.40
  f'8( es'8) d'8 d'8 f'!8( es'8) d'8 d'8 | % m.41
  f'!8( es'8) d'8 d'8 f'8( es'8) d'8 d'8 | % m.42
  f'!8( es'8) d'8 r8 r2 | % m.43
  r2 r8 \clef bass a,8-. fis,8-. d,8-. | % m.44
  g,8-. bes,8-. d8-. g8-. c'8-. es'8-. c'8-. g8-. | % m.45
  bes8_\markup { \italic "sempre stacc." } d'8 bes8 g8 bes8 g8 fis8 d8 | % m.46
  es8 g8 bes,8 d8 c8 es8 a,8 c8 | % m.47
  fis,8 a,8 d,8 fis,8 <g,, g,>4 <g c' es'>4( | % m.48
  <g bes d'>4) r8 <g bes d'>8-. <g c' es'>8-. <g c' es'>8-. <g c' es'>8-. <g c' es'>8-. | % m.49
  <g bes d'>4. r8 d,4-! <d c'>4( | % m.50
  <es bes>4) bes,4( c4) <d fis>4 | % m.51
  bes,8 d8-. bes,8-. g,8-. <d, d>4-! d4( | % m.52
  es4) bes,4( <c a>4) <d fis>4 | % m.53
  bes,8-. d8-. bes,8-. g,8-. fis,8-. a,8-. fis,8-. d,8-. | % m.54
  es,8 g,8 es,8 c,8 d,4 <d, d>4 | % m.55
  <g,, g,>2 g,4-. d,8.-. es,16-. | % m.56
  d,4 r8 <g bes d'>8 <g c' es'>8 <g c' es'>8 <g c' es'>8 <g c' es'>8 | % m.57
  <d g bes d'>4 r4 g,4-. d,8.-. es,16-. | % m.58
  d,4 r4 r4 r8 bes,8-. | % m.59
  g,8-. a,8-. bes,8-. d8-. bes,4 r8 bes,8-. | % m.60
  g,8-. a,8-. bes,8-. d8-. bes,4 r8 bes,8-. | % m.61
  g,8-. a,8-. bes,8-. d8-. g,8-. a,8-. bes,8-. d8-. | % m.62
  g,8-. a,8-. bes,8-. d8-. g,8-. a,8-. bes,8-. d8-. | % m.63
  <g,, g,>4 r4 <g,, g,>4 r4 | % m.64
  <g,, g,>4 r4\fermata \bar "|." % m.65
}

music = \new PianoStaff <<
  \new Staff = "rh" \rh
  \new Staff = "lh" \lh
>>

\score {
  \music
  \layout {}
}

\score {
  \unfoldRepeats \music
  \midi {
    \tempo 4 = 160
  }
}
