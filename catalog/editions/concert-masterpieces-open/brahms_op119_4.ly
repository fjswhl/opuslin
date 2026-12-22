\version "2.26.0"

\header {
  title = "Vier Klavierstücke, Op. 119 — No. 4. Rhapsodie"
  composer = "Johannes Brahms (1833-1897)"
  tagline = ##f
}

dolceMark = \markup { \italic "dolce" }
graziosoMark = \markup { \italic "grazioso" }
benMarcMark = \markup { \italic "ben marc." }
piuFMark = \markup { \italic "più" \dynamic "f" }
semprePiuMark = \markup { \italic "sempre più" }
maBenMarcMark = \markup { \italic "ma ben marc." }
sempreMaBenMarcMark = \markup { \italic "sempre ma ben marc." }
crescMark = \markup { \italic "cresc." }
dimMark = \markup { \italic "dim." }
fpp = #(make-dynamic-script "fpp")

global = {
  \key es \major
  \time 2/4
  \tempo "Allegro risoluto"
}

rh = {
  \global
  \clef treble

  % === Page 11 (mm. 1-35) ===
  % Phrase 1 (mm. 1-5)
  <g' bes' es'' g''>4->\f <f' bes' d'' f''>8-. <g' bes' es'' g''>8-. | % m. 1
  <as' c'' es'' as''>4-> <g' bes' es'' g''>8-. <f' c'' es'' f''>8-. | % m. 2
  <g' bes' es'' g''>4-> <f' bes' d'' f''>8-. <es' g' bes' es''>8-. | % m. 3
  <f' d'' f''>8-. bes'8-. <es' c'' es''>4-> | % m. 4
  <es' bes' d'' es''>4-> <es' as' c'' es''>4-> | % m. 5

  % Phrase 2 (mm. 6-10)
  <es' g' bes' es''>4-> <d' f' bes' d''>8-. <es' g' bes' es''>8-. | % m. 6
  <g' c'' es'' g''>4-> <f' as' c'' f''>8-. <es' g' c'' es''>8-. | % m. 7
  <d' g' bes' d''>4-> <c' es' g' c''>8-. <bes d' g' bes'>8-. | % m. 8
  <a! fis' a'!>8-. d'8-. <g g'>4-> | % m. 9
  <g fis' g'>4-> <g f'! g'>4-> | % m. 10

  % Phrase 3 (mm. 11-15)
  <g' bes' es'' g''>4 <f' bes' d'' f''>8 <g' bes' es'' g''>8 | % m. 11
  <as' c'' es'' as''>4 <g' bes' es'' g''>8 <f' c'' es'' f''>8 | % m. 12
  <g' bes' es'' g''>4 <f' bes' d'' f''>8 <es' g' bes' es''>8 | % m. 13
  <f' d'' f''>8 bes'8 <es' es''>4\< | % m. 14
  <es' des'' es''>4 <es' ces'' es''>4 | % m. 15

  % Phrase 4 (mm. 16-20)
  <es'' ges'' bes'' es'''>4\ff <d'' ges'' bes'' d'''>8 <es'' ges'' bes'' es'''>8 | % m. 16
  <ces'' es'' as'' ces'''>4 <bes' es'' g''! bes''>8 <ces'' es'' as'' ces'''>8 | % m. 17
  <as' ces'' es'' as''>4 <g'! ces'' es'' g''!>8 <as' ces'' es'' as''>8 | % m. 18
  <ges' a'! c'' ges''>4\sf f''16->( d''16 bes'16 a'16) | % m. 19
  d''16->( bes'16 f'16 e'!16) bes'16->( f'16 d'16 c'16) | % m. 20

  % Phrase 5 (mm. 21-25)
  \change Staff = "lh" \voiceOne
  bes4->\fp( bes4-> | % m. 21
  bes4-> <a! bes>4-> | % m. 22
  <g bes>4-> <f a! c'>4->) | % m. 23
  \change Staff = "rh" \oneVoice
  r4 f'''16( d'''16 bes''16 a''!16) | % m. 24
  d'''16( bes''16 f''16 e''!16) bes''16( f''16 d''16 c''16) | % m. 25

  % Phrase 6 (mm. 26-30)
  bes'4->\<( <g' bes'>4-> | % m. 26
  <es' g' bes'>4-> <c' es' g' c''>4-> | % m. 27
  <c' es' as'! c''>4-> <f' as' c'' f''>4->)\f | % m. 28
  << { r4 d'''16( b''!16 g''16 fis''16) } \\ { <d' g' b'! d''>2~\fp } >> | % m. 29
  << { b''!16( g''16 d''16 cis''16) g''16( d''16 b'!16 a'!16) } \\ { <d' g' b' d''>2 } >> | % m. 30

  % Phrase 7 (mm. 31-35)
  bes'4\<( <as' bes'>4 | % m. 31
  <g' bes'>4 <f' as' bes'>4 | % m. 32
  <c' f' as'>4 <c' f' a'!>4) | % m. 33
  << { \voiceOne r4 f'''16\>( d'''16 bes''16 a''!16) | d'''16( bes''16 f''16 e''!16) bes''16( f''16 d''16 c''16)\! } \new Voice { \voiceTwo <bes d' f' bes'>2~ | <bes d' f' bes'>2 } >> \oneVoice | % mm. 34-35

  % === Page 12 (mm. 36-74) ===
  % Phrase 8 (mm. 36-40)
  bes'4_\crescMark\<( <ges' bes'>4 | % m. 36
  <es' ges' bes'>4 <es' ges' ces'' es''>4 | % m. 37
  <es' as' ces'' es''>4 <as' ces'' fes'' as''>4)\f | % m. 38
  << { \voiceOne r4 <es'' ces''' es'''>4-.-4( } \new Voice { \voiceTwo <ges' ces'' es'' ges''>2\ff } >> \oneVoice | % m. 39
  <es'' bes'' es'''>4-.-3 <es'' a''! es'''>4-.-2) | % m. 40

  % Reprise of Theme A (mm. 41-55)
  <es'' g''! bes'' es'''>4\sf <f' bes' d'' f''>8-. <g' bes' es'' g''>8-. | % m. 41
  <as' c'' es'' as''>4-> <g' bes' es'' g''>8-. <f' c'' es'' f''>8-. | % m. 42
  <g' bes' es'' g''>4-> <f' bes' d'' f''>8-. <es' g' bes' es''>8-. | % m. 43
  <f' d'' f''>8-. bes'8-. <es' c'' es''>4-> | % m. 44
  <es' bes' d'' es''>4-> <es' as' c'' es''>4-> | % m. 45
  <es' g' bes' es''>4-> <d' f' bes' d''>8-. <es' g' bes' es''>8-. | % m. 46
  <g' c'' es'' g''>4-> <f' as' c'' f''>8-. <es' g' c'' es''>8-. | % m. 47
  <d' g' bes' d''>4-> <c' es' g' c''>8-. <bes d' g' bes'>8-. | % m. 48
  <a! fis' a'!>8-. d'8-. <g g'>4-> | % m. 49
  <g fis' g'>4-> <g f'! g'>4-> | % m. 50
  <g' bes' es'' g''>4 <f' bes' d'' f''>8 <g' bes' es'' g''>8 | % m. 51
  <as' c'' es'' as''>4 <g' bes' es'' g''>8 <f' c'' es'' f''>8 | % m. 52
  <g' bes' es'' g''>4 <f' bes' d'' f''>8 <es' g' bes' es''>8 | % m. 53
  <f' d'' f''>8 bes'8 <es' es''>4\< | % m. 54
  <es' d'' es''>4 <es' c'' es''>4 | % m. 55

  % Transition to Section B (mm. 56-64)
  <g'' c''' es''' g'''>4\ff <d'' b''! d'''>8 <es'' c''' es'''>8 | % m. 56
  <b'! es'' as'' b''!>4\sf <c'' es'' as'' c'''>8 <g' e''! g''>8 | % m. 57
  <as' c'' f'' as''>4\sf <e'! cis'' e''!>8 <f' d'' f''>8 | % m. 58
  <es'! fis' a'! es''!>4~\sf( <es' fis' a' es''>16 d''16 c''16 b'!16) | % m. 59
  <c' es' fis' c''>8-. r8 <b! d' f' g'>8-. r8 \clef bass | % m. 60
  <es c'~>2\sfp( | % m. 61
  <f c' d'>2) \clef treble | % m. 62
  <es' c'' es''>2~\> | % m. 63
  <es' c'' es''>2\! \clef bass | % m. 64

  % === Section B: C minor triplets (mm. 65-92) ===
  \tuplet 3/2 { <es c'>8->\p( g8 <es c'>8) } <es g d'>4-> | % m. 65
  \tuplet 3/2 { <es es'>8->( g8 <es es'>8) } <es g d'>4-> | % m. 66
  \tuplet 3/2 { <g g'>8->( es'8 <f f'>8 } d'4->) | % m. 67
  \tuplet 3/2 { <es es'>8->( as8 <des des'>8 } c'4->) \clef treble | % m. 68
  \tuplet 3/2 { <c' c''>8\>( g'8 <bes bes'>8 } f'4)\! | % m. 69
  \override Staff.TupletNumber.stencil = ##f
  \override Staff.TupletBracket.stencil = ##f
  \tuplet 3/2 { <c' c''>8\>( g'8 <bes bes'>8 } \tuplet 3/2 { f'8 <as as'>8 es'8)\! } | % m. 70
  \tuplet 3/2 { <fis fis'>8( d'8 <fis fis'>8 } <g c' es' g'>4) | % m. 71
  \tuplet 3/2 { <a! a'!>8( d'8 <a! a'!>8 } <g d' g'>4) | % m. 72
  \tuplet 3/2 { <c' c''>8->\<( g'8 <c' c''>8 } <d' g' d''>4->) | % m. 73
  \tuplet 3/2 { <e'! e''!>8->( g'8 <e'! e''!>8 } <d' g' d''>4->)\! | % m. 74

  % === Page 13 (mm. 75-108) ===
  \tuplet 3/2 { <g' g''>8_\crescMark( <e'! e''!>8 <g' g''>8 } <d' g' d''>4) | % m. 75
  \tuplet 3/2 { <e'! e''!>8( c''8 <d' d''>8 } <bes! e'! bes'!>4) | % m. 76
  \tuplet 3/2 { <c'' c'''>8\f_\benMarcMark( <f'' a''!>8 <c'' c'''>8 } <e''! g''>4) | % m. 77
  \tuplet 3/2 { <a'! a''!>8( <d'' f''>8 <a'! a''!>8 } <c'' e''!>4) | % m. 78
  \tuplet 3/2 { <g' g''>8( <c'' e''!>8 <g' g''>8 } \tuplet 3/2 { <d'' f''>8 <g' g''>8 <c'' e''!>8) } | % m. 79
  \tuplet 3/2 { <g' g''>8( <c'' e''!>8 <g' g''>8 } <g' b'! d'' g''>4) | % m. 80
  \tuplet 3/2 { <c'' c'''>8_\piuFMark( <g'' b''!>8 <c'' c'''>8 } \tuplet 3/2 { <f'' a''!>8 <c'' c'''>8 <e''! g''>8) } | % m. 81
  \tuplet 3/2 { <a'! a''!>8( <e''! g''>8 <a'! a''!>8 } \tuplet 3/2 { <d'' f''>8 <a'! a''!>8 <c'' e''!>8) } | % m. 82
  \tuplet 3/2 { <g' g''>8( <d'' f''>8 <g' g''>8 } \tuplet 3/2 { <c'' e''!>8 <g' g''>8 <b'! d''>8) } | % m. 83
  \revert Staff.TupletNumber.stencil
  \revert Staff.TupletBracket.stencil
  <g' b'! d'' g''>4->\sf( <c' c''>4-.) \clef bass | % m. 84
  <es! c'~>2\fp( | % m. 85
  <f c' d'>2) \clef treble | % m. 86
  <es'! c'' es''!>2~ | % m. 87
  <es' c'' es''>2 \clef bass | % m. 88
  << { \voiceOne c'2 \clef treble | as'2 } \new Voice { \voiceTwo <es c'>4\<( <f d'>4\! | <f' f''>4\> <fes' fes''>4)\! } >> \oneVoice | % mm. 89-90
  <es'' as'' c''' es'''>2~\> | % m. 91
  <es'' as'' c''' es'''>2\! | % m. 92

  % === Section C: A-flat major grazioso (mm. 93-132) ===
  \bar "||"
  \key as \major
  <c' es' as' c''>8\arpeggio-5\p_\graziosoMark\<( des''8-4 <c' as' c'' d''!>8\arpeggio-5 es''8-2\! | % m. 93
  \set Staff.connectArpeggios = ##t
  << { \voiceTwo <c'' as''>8\arpeggio\> g''8 <c'' f''>8\arpeggio fes''8)\! } \new Voice { \voiceOne c'''8\arpeggio-. r8 <as'' c'''>8\arpeggio-. r8 } >> \oneVoice | % m. 94
  \set Staff.connectArpeggios = ##f
  << { <c'' as'' c'''>8\arpeggio-. r8 <c'' as'' c'''>8\arpeggio-. r8 } \\ { es''2 } >> | % m. 95
  \grace { bes''16( g''16) } es''8\( des''8 \grace { g''16( es''16) } c''8-2 des''8-1 | % m. 96
  \grace { as''16( f''16) } es''8-2 des''8-1 \grace { f''16( des''16) } c''8 bes'8\) | % m. 97
  \grace { es''16( bes'16) } g'8\( f'8 \grace { des''16( bes'16) } es'8 f'8 | % m. 98
  \grace { es''16( des''16) } g'8 bes'8 \grace { es''16( c''16) } f'8 as'8 | % m. 99
  \grace { es''16( bes'16) } es'8 g'8 \grace { des''16( bes'16) } des'8 f'8\) | % m. 100
  << { <as' c''>8\arpeggio-. r8 <as' c''>8\arpeggio-. r8 | <c'' es''>8\arpeggio-. r8 <c'' es''>8\arpeggio-. r8 } \\ { c'8( es'8 e'!8\< f'8\! | f'8\> as'8 g'8 fis'8)\! } >> | % mm. 101-102
  << { <c'' es''>8\arpeggio-. r8 <c'' es'' g''>8\arpeggio-. r8 } \\ { g'2 } >> | % m. 103
  \grace { b''!16( g''16) } f''8\( e''!8 \grace { g''16( e''!16) } c''8 g'8 | % m. 104
  \grace { f''16( d''!16) } bes'!8 as'8 \grace { c''16( a'!16) } g'8 f'8\) | % m. 105
  \grace { a'!16( f'16) } es'8\( d'!8 \grace { g'16( es'16) } c'8 g8 | % m. 106
  \grace { f'16( des'16) } c'8 bes!8 \grace { es'16( c'16) } as4\) \clef bass | % m. 107
  << { <ces' d'!>2 } \\ { as4\>( g4)\! } >> \clef treble | % m. 108

  % === Page 14 (mm. 109-138) ===
  <bes es' g'>4\p( <c'! fis' a'!>4) | % m. 109
  <bes g' bes'>2_\dolceMark | % m. 110
  <bes' es'' g''>4( <c''! fis'' a''!>4) | % m. 111
  <bes' g'' bes''>2_\dolceMark | % m. 112
  <g e'! g'>4_\crescMark( <a! fis' a'!>4 | % m. 113
  <bes g' bes'>4 <c' a'! c''>4 | % m. 114
  <des'! bes' des''!>4 <e'! bes' e''!>4) | % m. 115
  << { <f' f''>4( <g' g''>4) } \\ { es''2 } >> | % m. 116
  \set Staff.connectArpeggios = ##t
  << { <as'' c'''>8\arpeggio-.\p r8 <as'' c'''>8\arpeggio-. r8 | c'''8\arpeggio-. r8 <as'' c'''>8\arpeggio-. r8 } \\ { c''8( des''8 d''!8 es''8 | <c'' as''>8\arpeggio\> g''8 <c'' f''>8\arpeggio fes''8)\! } >> | % mm. 117-118
  \set Staff.connectArpeggios = ##f
  << { <c'' as'' c'''>8\arpeggio-. r8 <c'' as'' c'''>8\arpeggio-. r8 } \\ { es''2 } >> | % m. 119
  \grace { bes''16( g''16) } es''8_\dolceMark\( des''8 \grace { g''16( es''16) } c''8 des''8 | % m. 120
  \grace { as''16( f''16) } es''8 des''8 \grace { f''16( des''16) } c''8 bes'8\) | % m. 121
  \grace { es''16( bes'16) } g'8\( f'8 \grace { des''16( bes'16) } es'8 f'8 | % m. 122
  \grace { es''16( des''16) } g'8 bes'8 \grace { es''16( c''16) } f'8 as'8 | % m. 123
  \grace { es''16( bes'16) } es'8 g'8 \grace { des''16( bes'16) } des'8 f'8\) | % m. 124
  \set Staff.connectArpeggios = ##t
  << { <as' c''>8\arpeggio-. r8 <as' c''>8\arpeggio-. r8 | c''8\arpeggio-. r8 <as' c''>8\arpeggio-. r8 } \\ { c'8( es'8 e'!8\< f'8\! | <c' as'>8\arpeggio\> g'8 f'8 fes'8)\! } >> | % mm. 125-126
  \set Staff.connectArpeggios = ##f
  <c' es' as' c''>8\arpeggio\<( <es' bes' des''>8 <e'! b'! d''!>8 <f' c'' es''>8)\! | % m. 127
  <es'' ges'' es'''>8\f\>( <c'' as'' c'''>8 <as' es'' as''>8 <ges' es'' ges''>8)\! | % m. 128
  <f' des'' f''>4\p_\dimMark( <fes' des'' fes''>4 | % m. 129
  <es' c'' es''>2) | % m. 130
  <as es' as'>4( <g! es' g'!>4 | % m. 131
  <fis fis' g'>2) | % m. 132

  % === Section B' (mm. 133-152) ===
  \bar "||"
  \key es \major
  <g' c'' g''>4->\p( <g' d'' g''>4-> | % m. 133
  <g' es'' g''>4-> <g' d'' g''>4->) | % m. 134
  << { \tuplet 3/2 { g''8( es''8 f''8 } <d'' g''>4) } \\ { g'4 g'4 } >> | % m. 135
  \override Staff.TupletNumber.stencil = ##f
  \override Staff.TupletBracket.stencil = ##f
  << { \tuplet 3/2 { es''8( c''8 des''8 } bes'4) } \\ { g'4 g'4 } >> | % m. 136
  \tuplet 3/2 { <c'' c'''>8\>( g''8 <bes' bes''>8 } f''4)\! | % m. 137
  \tuplet 3/2 { <c'' c'''>8\>( g''8 <bes' bes''>8 } \tuplet 3/2 { f''8 <as' as''>8 es''8)\! } | % m. 138

  % === Page 15 (mm. 139-167) ===
  \tuplet 3/2 { <fis' fis''>8_\crescMark( d''8 <fis' fis''>8) } <g' d'' g''>4 | % m. 139
  \tuplet 3/2 { <a'! a''!>8( d''8 <a'! a''!>8) } <g' d'' g''>4 | % m. 140
  \tuplet 3/2 { <c'' c'''>8\f_\crescMark( g''8 <c'' c'''>8) } <d'' g'' d'''>4 | % m. 141
  \tuplet 3/2 { <e''! e'''!>8( g''8 <e''! e'''!>8) } <d'' g'' d'''>4 | % m. 142
  \tuplet 3/2 { <g'' g'''>8( e'''!8 <f'' f'''>8) } <d' g' d''>4 | % m. 143
  \tuplet 3/2 { <e''! e'''!>8( c'''8 <d'' d'''>8) } <bes! e'! bes'!>4 | % m. 144
  \tuplet 3/2 { <c'' c'''>8\ff( <f'' a''!>8 <c'' c'''>8) } <g' e''! g''>4 | % m. 145
  \tuplet 3/2 { <a'! a''!>8( <d'' f''>8 <a'! a''!>8) } <e'! c'' e''!>4 | % m. 146
  \tuplet 3/2 { <g' g''>8( <c'' e''!>8 <g' g''>8 } \tuplet 3/2 { <d'' f''>8 <g' g''>8 <c'' e''!>8) } | % m. 147
  \tuplet 3/2 { <g' g''>8( <c'' e''!>8 <g' g''>8 } <g' b'! d'' g''>4) | % m. 148
  \tuplet 3/2 { <c'' c'''>8( <g'' b''!>8 <c'' c'''>8 } \tuplet 3/2 { <f'' a''!>8 <c'' c'''>8 <e''! g''>8) } | % m. 149
  \tuplet 3/2 { <a'! a''!>8( <e''! g''>8 <a'! a''!>8 } \tuplet 3/2 { <d'' f''>8 <a'! a''!>8 <c'' e''!>8) } | % m. 150
  \tuplet 3/2 { <g' g''>8( <d'' f''>8 <g' g''>8 } \tuplet 3/2 { <c'' e''!>8 <g' g''>8 <b'! d''>8) } | % m. 151
  \revert Staff.TupletNumber.stencil
  \revert Staff.TupletBracket.stencil
  <g' c'' e''! g''>4->\sf <g' b'! d'' f'' g''>8-.\sf r8 \clef bass | % m. 152

  % === Section D: C major pp ma ben marc. (mm. 153-216) ===
  r8\pp_\maBenMarcMark <g c' e'!>8-. <g b! d'>8-. <g c' e'!>8-. | % m. 153
  r8 <a! c' f'>8-. <g c' e'!>8-. <a! c' d'>8-. | % m. 154
  r8 <g c' e'!>8-. <f b! d'>8-. <e! g c'>8-. | % m. 155
  <d b! d'>8-. g8-. r8 <c a! c'>8-. \clef treble | % m. 156
  s8 <c' g' b'! c''>8-. s8 <c'' f'' a''! c'''>8-. | % m. 157
  r8 <e''! g'' c'''>8-. <d'' g'' b''!>8-. <e''! g'' c'''>8-. | % m. 158
  r8 <a''! c''' e'''!>8-. <f'' a''! d'''>8-. <e''! a''! c'''>8-. | % m. 159
  r8 <e''! g'' b''!>8-. <c'' e''! a''!>8-. <b'! e''! g''>8-. | % m. 160
  <fis' dis'' fis''>8-. b'!8-. r8 e''!8-. | % m. 161
  s8 <e'! dis'' e''!>8-. \clef bass s8 <e! d'! e'!>8-. | % m. 162
  r8_\dimMark <g c' e'!>8-. <g b! d'>8-. <g c' e'!>8-. | % m. 163
  r8 <a! c' f'>8-. <g c' e'!>8-. <a! c' d'>8-. | % m. 164
  r8 <g c' e'!>8-. <f b! d'>8-. <e! g c'>8-. | % m. 165
  <d b! d'>8-. g8-. r8\< <c c'>8-. \clef treble | % m. 166
  s8 <c' bes'! c''>8-. s8 <c'' as''! c'''>8-.\! | % m. 167

  % === Page 16 (mm. 168-204) ===
  << { r8\pp g''4. } \\ { r8 <es''! c'''>8( <d'' b''!>8 <es'' c'''>8) } >> | % m. 168
  << { r8 <es'' g''>8( <d'' f''>8 <es'' g''>8) } \\ { r8 c''4. } >> | % m. 169
  << { r8 <c'' es''>8( <b'! d''>8 <c'' es''>8) } \\ { r8 g'4. } >> | % m. 170
  << { c''4( c''4 | <as' c''>4 cis''4) } \\ { as'!4 <f' as'>4 | c'4 g'4 } >> | % mm. 171-172
  << { r8 bes''4. } \\ { r8 <f'' d'''>8( <es'' c'''>8 <f'' d'''>8) } >> | % m. 173
  << { r8 <g'' bes''>8( <f'' as''>8 <g'' bes''>8) } \\ { r8 d''4. } >> | % m. 174
  << { r8 <es'' g''>8( <d'' f''>8 <es'' g''>8) } \\ { r8 bes'4. } >> | % m. 175
  << { f''4( f''4 | <d'' f''>4 g''4) } \\ { d''4 <bes' d''>4 | g'4 bes'4 } >> | % mm. 176-177
  \ottava #1
  << { r8 es'''4. } \\ { r8 <c''' g'''>8( <bes'' f'''>8 <c''' g'''>8) } >> | % m. 178
  \acciaccatura s8
  << { r8 <c''' es'''>8( <bes'' d'''>8 <c''' es'''>8) } \\ { r8 g''4. } >> \ottava #0 | % m. 179
  << { r8 <as'' c'''>8( <g'' bes''>8 <as'' c'''>8) } \\ { r8 es''4. } >> | % m. 180
  << { as''4( as''4 | <f'' as''>4 as''4) } \\ { f''4 <d'' f''>4 | bes'4 d''4 } >> | % mm. 181-182
  <c'' fis'' g'' a''!>4( <c'' fis'' g'' a''!>4 | % m. 183
  <c'' fis'' g'' a''!>4 <c'' fis'' g'' a''!>4) | % m. 184
  r4 es'''16-5\<( c'''16-4 a''!16-3 fis''16-2 | % m. 185
  c''16-1 a'!16-4 fis'16 es'16 \change Staff = "lh" \voiceOne a!16-1 fis16-4 es16 c16)\! | % m. 186
  g4\fpp( g4 | % m. 187
  g4 <f g>4 | % m. 188
  <es g>4\< <es ges a!>4\>) | % m. 189
  \change Staff = "rh" \oneVoice
  r4\! \ottava #1 f''''16( d''''16 f'''16-1 cis'''16-3 | % m. 190
  \ottava #0 d'''16-5 bes''16 d''16-1 a'!16-3 bes'16-4 f'16-2 d'16-1 c'16-3) | % m. 191
  \change Staff = "lh" \voiceOne
  as4\pp_\sempreMaBenMarcMark( as4 | % m. 192
  <ges as>4 <es ges ces'>4 | % m. 193
  <es as ces'>4 <as ces' fes'>4) | % m. 194
  \change Staff = "rh" \oneVoice
  r4 \ottava #1 ges''''16( es''''16 ges'''16-1 d'''16-3 | % m. 195
  \ottava #0 es'''16-4 ces'''16 es''16 bes'16-3 ces''16-5 ges'16-3 es'16-2 des'16-1) | % m. 196
  \change Staff = "lh" \voiceOne
  b!4( b4 | % m. 197
  b4 <a! b>4 | % m. 198
  <g b>4\< <d fis bis>4\>) | % m. 199
  \change Staff = "rh" \oneVoice
  r4\! \ottava #1 as''''!16( f''''16 as'''16 e'''!16 | % m. 200
  \ottava #0 f'''16 des'''16 f''16 c''16 des''16 as'16 f'16 es'16) | % m. 201
  \change Staff = "lh" \voiceOne des'4 \change Staff = "rh" \oneVoice <des' des''>4_\crescMark | % m. 202
  <des' bes' des''>4 <ges' bes' des'' ges''>4 | % m. 203
  <ges' ces'' es'' ges''>4 <ces'' es'' as'' ces'''>4 | % m. 204

  % === Page 17 (mm. 205-236) ===
  << { \voiceOne r4 \ottava #1 d''''16-5( bes'''16 f'''16 d'''16-5 } \new Voice { \voiceTwo <bes' d''! f'' bes''>2\f_\semprePiuMark } >> \oneVoice | % m. 205
  \ottava #0 bes''16 d''16 bes'8) <ges'' bes'' es''' ges'''>4-> | % m. 206
  << { \voiceTwo r4 <f' bes'~ d''~ f''~>4 } \new Voice { \voiceOne <f'' bes'' d''' f'''>2-> } >> \oneVoice | % m. 207
  <bes' d'' f''>4 <es'' ges'' ces''' es'''>4-> | % m. 208
  << { \voiceOne r4 \ottava #1 f''''16( des''''16 as'''16 f'''16 } \new Voice { \voiceTwo <des'' f'' as'' des'''>2-> } >> \oneVoice | % m. 209
  \ottava #0 des'''16 f''16 des''8) \ottava #1 <bes'' des''' ges''' bes'''>4-> | % m. 210
  << { \voiceTwo r4 \ottava #0 <as' des''~ f''~ as''~>4 } \new Voice { \voiceOne <as'' des''' f''' as'''>2-> } >> \oneVoice | % m. 211
  <des'' f'' as''>4 <as' des''~ fes''~ as''~>4 | % m. 212
  <des'' fes'' as''>4 \ottava #1 <bes'' des''' ges''' bes'''>4->\ff | % m. 213
  <ges'' bes'' des''' ges'''>4-> <f''! bes'' des''' f'''!>4-> | % m. 214
  <ges'' bes'' des''' ges'''>4-> <es'' ces''' es'''>4-> \ottava #0 | % m. 215
  <es'' bes'' es'''>4-> <es'' a''! es'''>4-> | % m. 216

  % Recapitulation of Theme A (mm. 217-231)
  <g''! bes'' es''' g'''>4->\ff <f' bes' d'' f''>8-. <g' bes' es'' g''>8-. | % m. 217
  <as' c''! es'' as''>4-> <g' bes' es'' g''>8-. <f' c'' es'' f''>8-. | % m. 218
  <g' bes' es'' g''>4-> <f' bes' d'' f''>8-. <es' g' bes' es''>8-. | % m. 219
  <f' d'' f''>8-. bes'8-. <es' c'' es''>4-> | % m. 220
  <es' bes' d'' es''>4-> <es' as' c'' es''>4-> | % m. 221
  <es' g' bes' es''>4 <d' f' bes' d''>8 <es' g' bes' es''>8 | % m. 222
  <g' c'' es'' g''>4 <f' as' c'' f''>8 <es' g' c'' es''>8 | % m. 223
  <d' g' bes' d''>4 <c' es' g' c''>8 <bes d' g' bes'>8 | % m. 224
  <a! fis' a'!>8 d'8 <g g'>4 | % m. 225
  <g fis' g'>4 <g f'! g'>4 | % m. 226
  <g' bes' es'' g''>4 <f' bes' d'' f''>8 <g' bes' es'' g''>8 | % m. 227
  <as' c'' es'' as''>4 <g' bes' es'' g''>8 <f' c'' es'' f''>8 | % m. 228
  <g' bes' es'' g''>4 <f' bes' d'' f''>8 <es' g' bes' es''>8 | % m. 229
  <f' d'' f''>8 bes'8 <es' es''>4\< | % m. 230
  <es' des'' es''>4 <es' bes' es''>4 | % m. 231

  % Dramatic turn to E-flat minor (mm. 232-236)
  <as'' ces''' es''' as'''>4\ff <d''! bes'' d'''!>8-. <es'' ces''' es'''>8-. | % m. 232
  <des'' ges'' bes'' des'''>4-> <g'! es'' g''!>8-. <as' f'' as''>8-. | % m. 233
  <fes' as' des'' fes''>4-> <c'! as' c''!>8-. <des' fes' des''>8-. | % m. 234
  <ces' d'! f'! ces''>4->\sf << { bes'4-> } \\ { <bes es'>8-. <ces' es' as'>8-. } >> | % m. 235
  << { bes'4-> bes'4-> } \\ { <bes es' ges'>4-. <as d'! f'>4-. } >> | % m. 236

  % === Page 18: E-flat minor Coda (mm. 237-262) ===
  <ges bes es'>8-. r16 <bes' bes''>16->-. f'8-. r16 <ges' ges''>16-. | % m. 237
  es'8-. r16 <bes' bes''>16->-. f'8-. r16 <ges' ges''>16-. | % m. 238
  es'8-. r16 <es'' es'''>16->-. f'8-. r16 <f'' f'''>16->-. | % m. 239
  ges'8-. r16 <ges'' ges'''>16->-. a'!8-. r16 <a''! a'''!>16-. | % m. 240
  <bes'' es''' ges''' bes'''>4-> <d' as'! bes' d''>4-> | % m. 241
  <es' ges' es''>8 r16 <des'' des'''>16-.\sf ges'8-. r16 <g'! g''!>16-. | % m. 242
  es'8-. r16 <des'' des'''>16-.\sf ges'8-. r16 <g'! g''!>16-. | % m. 243
  es'8-. r16 <ges'' ges'''>16->-. f'8-. r16 <f'' f'''>16->-. | % m. 244
  es'8-. r16 <es'' es'''>16->-. a!8-. r16 <a''! a'''!>16-. | % m. 245
  <bes'' es''' ges''' bes'''>4-> <es'' as''! ces''' es'''>4-> | % m. 246
  <es' a'! c''! es''>4-> <as! bes d' f' as'>4-> | % m. 247

  % Triplet build-up (mm. 248-253)
  \change Staff = "lh" \voiceOne
  \tuplet 3/2 { r8\fp d8-. es8-. } \tuplet 3/2 { r8_\crescMark es8-. d8-. } | % m. 248
  \override Staff.TupletNumber.stencil = ##f
  \override Staff.TupletBracket.stencil = ##f
  \tuplet 3/2 { r8 <d f>8-. <es ges>8-. } \tuplet 3/2 { r8 <es ges>8-. <d f>8-. } | % m. 249
  \change Staff = "rh" \oneVoice
  \override Staff.TupletNumber.stencil = ##f
  \override Staff.TupletBracket.stencil = ##f
  \set PianoStaff.connectArpeggios = ##t
  << { \tuplet 3/2 { r8 d'8-. es'8-. } \tuplet 3/2 { r8 es'8-. d'8-. } } \\ { \tuplet 3/2 { es'8\arpeggio s4 } \tuplet 3/2 { f'8\arpeggio s4 } } >> | % m. 250
  << { \tuplet 3/2 { r8 <d' f'>8-. <es' ges'>8-. } \tuplet 3/2 { r8 <es' ges'>8-. <d' f'>8-. } } \\ { \tuplet 3/2 { ges'8\arpeggio s4 } \tuplet 3/2 { as'8\arpeggio s4 } } >> | % m. 251
  \set PianoStaff.connectArpeggios = ##f
  \tuplet 3/2 { r8 <d'' d'''>8-. <es'' es'''>8-. } \tuplet 3/2 { r8 <es'' es'''>8-.\< <f'' f'''>8-. } | % m. 252
  \tuplet 3/2 { r8 <f'' f'''>8-. <ges'' ges'''>8-. } \tuplet 3/2 { r8 <ges'' ges'''>8-. <f'' f'''>8-.\! } | % m. 253

  % 3-against-2 Climax (mm. 254-257)
  \tuplet 3/2 { <ges'' bes'' es''' ges'''>8-.\f <f'' f'''>8-. <ges'' ges'''>8-. } \tuplet 3/2 { <as'' ces''' es''' as'''>8-.\sf <ges'' ges'''>8-. <f'' f'''>8-. } | % m. 254
  \tuplet 3/2 { <ges'' bes'' es''' ges'''>8-. <f'' f'''>8-. <ges'' ges'''>8-. } \tuplet 3/2 { <as'' ces''' es''' as'''>8-.\sf <ges'' ges'''>8-. <f'' f'''>8-. } | % m. 255
  \tuplet 3/2 { <ges'' bes'' es''' ges'''>8-. <f'' f'''>8-. <es'' es'''>8-. } \tuplet 3/2 { <ges'' ces''' es''' ges'''>8-. <f'' f'''>8-. <es'' es'''>8-. } | % m. 256
  \tuplet 3/2 { <ges'' a''! c'''! es''' ges'''>8-.\sf <f'' f'''>8-. <es'' es'''>8-. }
  \revert Staff.TupletNumber.stencil
  \revert Staff.TupletBracket.stencil
  <f'' bes'' d''' f'''>8-. <bes' bes''>8-. | % m. 257

  % Final Plagal Cadence in E-flat minor (mm. 258-262)
  <es'' es'''>8-. r8 <es'' ges'' ces''' es'''>4->\ff | % m. 258
  <des'' ges'' bes'' des'''>4-> <ces'' es'' as'' ces'''>4-> | % m. 259
  <bes' es'' ges'' bes''>2->~ | % m. 260
  << { \voiceOne <bes' es'' ges'' bes''>2 } \new Voice { \voiceTwo <es' ges' bes' es''>8-. r8 <es' ges' bes' es''>8-. r8 } >> \oneVoice | % m. 261
  \ottava #1 <es''' ges''' bes''' es''''>2\fermata \ottava #0 \bar "|." | % m. 262
}

lh = {
  \global
  \clef bass

  % === Page 11 (mm. 1-35) ===
  % Phrase 1 (mm. 1-5)
  <es, bes, es>4 <bes,, bes,>8 <es, es>8 | % m. 1
  <as,, as,>4 <es, es>8 <as,, as,>8 | % m. 2
  <es, es>4 <bes,, bes,>8 <es,, es,>8 | % m. 3
  <bes,, bes,>8 <bes, bes>8 <es, es>4 | % m. 4
  <es bes d'>4 <es as c'>4 | % m. 5

  % Phrase 2 (mm. 6-10)
  <es, bes, es>4 <bes,, bes,>8 <es, es>8 | % m. 6
  <c, c>4 <f, f>8 <c, c>8 | % m. 7
  <g, bes, d g>4 <c, c>8 <g,, g,>8 | % m. 8
  <d,, d,>8 <d, d>8 <g,, g,>4 | % m. 9
  <g, fis>4 <g, f!>4 | % m. 10

  % Phrase 3 (mm. 11-15)
  <es, bes, es>4 <bes,, bes,>8 <es, es>8 | % m. 11
  <as,, as,>4 <es, es>8 <as,, as,>8 | % m. 12
  <es, es>4 <bes,, bes,>8 <es,, es,>8 | % m. 13
  <bes,, bes,>8 <bes, bes>8 <es, es>4 | % m. 14
  <des, es, des>4 <ces, es, ces>4 | % m. 15

  % Phrase 4 (mm. 16-20)
  <bes,, es, ges, bes,>4 <ges, ges>8 <es, es>8 | % m. 16
  <ces es as ces'>4 <es, es>8 <ces, ces>8 | % m. 17
  <as, ces es as>4 <ces, ces>8 <as,, as,>8 | % m. 18
  <es, a,! c es>4( <bes,,, bes,,>4-.) | % m. 19
  <bes,,, bes,,>4-. <bes,,, bes,,>4-. | % m. 20

  % Phrase 5 (mm. 21-25)
  \voiceTwo
  bes,4( <a,! bes,>4 | % m. 21
  <g, bes,>4 <f, bes,>4 | % m. 22
  <es, bes,>4 <d, bes,>4) | % m. 23
  \oneVoice
  << { <d, bes, f bes d'>2~ } \\ { r4\sustainOn <d,, d,>4-. } >> | % m. 24
  << { <d, bes, f bes d'>2 } \\ { <d,, d,>4-. <d,, d,>4-.\sustainOff } >> | % m. 25

  % Phrase 6 (mm. 26-30)
  bes4( <g bes>4 | % m. 26
  <es g>4 <c es g>4 | % m. 27
  <as,! c es as!>4 <f, as, c f>4) | % m. 28
  << { <g, b,! d g>2~ } \\ { r4\sustainOn g,,4-. } >> | % m. 29
  << { <g, b, d g>2 } \\ { g,,4-. g,,4-.\sustainOff } >> | % m. 30

  % Phrase 7 (mm. 31-35)
  bes4( <as bes>4 | % m. 31
  <g bes>4 <f as bes>4 | % m. 32
  <c f as>4 <f, c f>4) | % m. 33
  << { <f, bes, d f>2~ } \\ { r4\sustainOn <d,, d,>4-. } >> | % m. 34
  << { <f, bes, d f>2 } \\ { <d,, d,>4-. <d,, d,>4-.\sustainOff } >> | % m. 35

  % === Page 12 (mm. 36-74) ===
  % Phrase 8 (mm. 36-40)
  bes4( <ges bes>4 | % m. 36
  <es ges bes>4 <ces es ges ces'>4 | % m. 37
  <as, ces es as>4 <fes, as, ces fes>4) | % m. 38
  << { \voiceTwo r4\sustainOn es,,16( ges,,16 ces,16 es,16) } \new Voice { \voiceOne <ces es ges ces'>2 } >> \oneVoice | % m. 39
  ges,16(\sustainOff\sustainOn ces16 es16 ges16) \clef treble ces'16(\sustainOff\sustainOn es'16 ges'16 ces''16) | % m. 40

  % Reprise of Theme A (mm. 41-55)
  <bes es' g'! bes'>4\sustainOff \clef bass <bes, bes>8 <es, es>8 | % m. 41
  <es as c' es'>4 <es, es>8 <as,, as,>8 | % m. 42
  <es, bes, es>4 <bes,, bes,>8 <es,, es,>8 | % m. 43
  <bes,, bes,>8 <bes, bes>8 <es, es>4 | % m. 44
  <es bes d'>4 <es as c'>4 | % m. 45
  <es, bes, es>4 <bes,, bes,>8 <es, es>8 | % m. 46
  <c, c>4 <f, f>8 <c, c>8 | % m. 47
  <g, bes, d g>4 <c, c>8 <g,, g,>8 | % m. 48
  <d,, d,>8 <d, d>8 <g,, g,>4 | % m. 49
  <g, fis>4 <g, f!>4 | % m. 50
  <es, bes, es>4 <bes,, bes,>8 <es, es>8 | % m. 51
  <as,, as,>4 <es, es>8 <as,, as,>8 | % m. 52
  <es, bes, es>4 <bes,, bes,>8 <es,, es,>8 | % m. 53
  <bes,, bes,>8 <bes, bes>8 <es, es>4 | % m. 54
  <d, es, d>4 <c, es, c>4 | % m. 55

  % Transition to Section B (mm. 56-64)
  <g,, c, es, g,>4 <es, es>8 <c, c>8 | % m. 56
  <as, es as>4 <c, c>8 <bes,, bes,>8 | % m. 57
  <f, as, c f>4 <g,, g,>8 <f,, f,>8 | % m. 58
  <c es fis a! c'>4( <g,, g,>4) | % m. 59
  <g,, g,>4-. <g,, g,>4-. | % m. 60
  <as,,! c, as,!>2~\sustainOn | % m. 61
  <as,, c, as,>2\sustainOff\sustainOn | % m. 62
  <es as c'>2~\sustainOff\sustainOn | % m. 63
  <es as c'>2\sustainOff | % m. 64

  % === Section B: C minor triplets (mm. 65-92) ===
  << { \tuplet 3/2 { c8( g,8 c8 } g,4) } \\ { c,4-- c,4-- } >> | % m. 65
  << { \tuplet 3/2 { c8( g,8 c8 } g,4) } \\ { c,4-- c,4-- } >> | % m. 66
  << { \tuplet 3/2 { es8( g,8 d8 } g,4) } \\ { c,4-- c,4-- } >> | % m. 67
  << { \tuplet 3/2 { c8( g,8 bes,8 } g,4) } \\ { c,4-- c,4-- } >> | % m. 68
  << { \tuplet 3/2 { as,8( c8 g,8 } bes,4) } \\ { \tuplet 3/2 { c,4-- c,8~ } c,4-- } >> | % m. 69
  \override Staff.TupletNumber.stencil = ##f
  \override Staff.TupletBracket.stencil = ##f
  << { \tuplet 3/2 { as,8( c8 g,8 } \tuplet 3/2 { bes,8 f,8 as,8) } } \\ { \tuplet 3/2 { c,4-- c,4-- c,4-- } } >> | % m. 70
  << { \tuplet 3/2 { es,8( c8 es,8 } g,4) } \\ { c,4-- g,,4-- } >> | % m. 71
  << { \tuplet 3/2 { f,8( b,!8 f,8 } g,4) } \\ { c,4-- g,,4-- } >> | % m. 72
  << { \tuplet 3/2 { e!8 g,8 e!8 } <d f>4 } \\ { c,4->( <g, bes,>4-> } >> | % m. 73
  << { \tuplet 3/2 { c8 g,8 c8 } <d f>4 } \\ { c,4-> <g, bes,>4-> } >> | % m. 74

  % === Page 13 (mm. 75-108) ===
  << { \tuplet 3/2 { e!8 g,8 c8 } <d f>4 } \\ { c,4) <g, bes,>4 } >> | % m. 75
  << { \tuplet 3/2 { c8 g,8 bes,!8 } <c g>4 } \\ { c,4 g,4 } >> | % m. 76
  \tuplet 3/2 { <c, f, a,!>8( c8) <c~ e!~ g~>8( } <c e g c'>4) | % m. 77
  \tuplet 3/2 { <d, f, a,!>8( d8) <a,!~ c~ e!~>8( } <a, c e a>4) | % m. 78
  \tuplet 3/2 { g,,8( g,8 <c e!>8 } \tuplet 3/2 { <g, f>8 <c e!>8 <g, f>8) } | % m. 79
  \tuplet 3/2 { <c e!>8( <g, f>8 <a,! c>8) } <g, b,! d g>4 | % m. 80
  << { \tuplet 3/2 { c,8( c8 <f~ a!~>8 } \tuplet 3/2 { <f a>4 <e! g>8) } } \\ { s4 \tuplet 3/2 { <c c'>4. } } >> | % m. 81
  << { \tuplet 3/2 { a,,!8( a,!8 <d~ f~>8 } \tuplet 3/2 { <d f>4 <c e!>8) } } \\ { s4 \tuplet 3/2 { <a, a>4. } } >> | % m. 82
  \tuplet 3/2 { g,,8 g,8 <c e!>8 } \tuplet 3/2 { <g, f>8 <b,! d>8 <g, f>8 } | % m. 83
  \revert Staff.TupletNumber.stencil
  \revert Staff.TupletBracket.stencil
  <g,, b,,! d, g,>4( <c, c>8) <bes,,! bes,!>8-. | % m. 84
  <as,,! c, as,!>2~\sustainOn | % m. 85
  <as,, c, as,>2\sustainOff\sustainOn | % m. 86
  <es! as c'>2~\sustainOff\sustainOn | % m. 87
  <es as c'>2\sustainOff | % m. 88
  <as,, c, as,>2\sustainOn | % m. 89
  << { \voiceTwo <as, c>2\sustainOff\sustainOn } \new Voice { \voiceOne f4( fes4) } >> \oneVoice | % m. 90
  <es as c' es'>2~\sustainOff\sustainOn | % m. 91
  <es as c' es'>2\sustainOff | % m. 92

  % === Section C: A-flat major grazioso (mm. 93-132) ===
  \bar "||"
  \key as \major
  <as,, as,>8\arpeggio-. es8-. <as, as>8\arpeggio-. c'8-. | % m. 93
  <as as'>8\arpeggio-. c'8-. <as, as>8\arpeggio-. es8-. | % m. 94
  <as,, as,>8\arpeggio-. es8-. <as, as>8\arpeggio-. c'8-. | % m. 95
  \grace { s8 } <bes es'>8\arpeggio-. g'8-. <bes des'>8\arpeggio-. es'8-. | % m. 96
  \grace { s8 } <bes f'>8\arpeggio-. as'8-. <bes des'>8\arpeggio-. f'8-. | % m. 97
  \grace { s8 } <as, des>8\arpeggio-. es8-. <as, es g>8\arpeggio-. bes8-. | % m. 98
  \grace { s8 } <as, es bes>8\arpeggio-. des'8-. <as, es as>8\arpeggio-. c'8-. | % m. 99
  \grace { s8 } <as, es g>8\arpeggio-. bes8-. <as, des g>8\arpeggio-. f8-. | % m. 100
  <as, as>8\arpeggio-. es8-. <as,, as,>8\arpeggio-. es8-. | % m. 101
  <as, as>8\arpeggio-. es8-. <as,, as,>8\arpeggio-. es8-. | % m. 102
  <as,, as,>8\arpeggio-. es8-. <as, as>8\arpeggio-. c'8-. | % m. 103
  \grace { s8 } <f g>8\arpeggio-. b!8-. <f c'>8\arpeggio-. f'8-. | % m. 104
  \grace { s8 } <g e'!>8\arpeggio-. g'8-. <a! c'>8\arpeggio-. e'!8-. | % m. 105
  \grace { s8 } <g, g>8\arpeggio-. b!8-. <es, c>8\arpeggio-. es8-. | % m. 106
  \grace { s8 } <es, des!>8\arpeggio-. es8-. <as, c>8\arpeggio-. es8-. | % m. 107
  <as,, es,>8\arpeggio-. as,8-. r4 | % m. 108

  % === Page 14 (mm. 109-138) ===
  es8-. es,8-. es,,8-. es,8-. | % m. 109
  <es des'!>2 | % m. 110
  es8-. es,8-. es,,8-. es,8-. | % m. 111
  <e! c' d'!>2 | % m. 112
  c8-. c,8-. c,,8-. c8-. | % m. 113
  <c e!>8\arpeggio-. c8-. c,8-. e8-. | % m. 114
  <bes, g>8\arpeggio-. bes,8-. bes,,8-. g8-. | % m. 115
  <des! bes>8\arpeggio-. es,8-. es,,8-. es,8-. | % m. 116
  <as,, as,>8\arpeggio-. es8-. <as, as>8\arpeggio-. c'8-. | % m. 117
  <as as'>8\arpeggio-. c'8-. <as, as>8\arpeggio-. es8-. | % m. 118
  <as,, as,>8\arpeggio-. es8-. <as, as>8\arpeggio-. c'8-. | % m. 119
  \grace { s8 } <bes es'>8\arpeggio-. g'8-. <bes des'>8\arpeggio-. es'8-. | % m. 120
  \grace { s8 } <bes f'>8\arpeggio-. as'8-. <bes des'>8\arpeggio-. f'8-. | % m. 121
  \grace { s8 } <as, des>8\arpeggio-. es8-. <as, es g>8\arpeggio-. bes8-. | % m. 122
  \grace { s8 } <as, es bes>8\arpeggio-. des'8-. <as, es as>8\arpeggio-. c'8-. | % m. 123
  \grace { s8 } <as, es g>8\arpeggio-. bes8-. <as, des g>8\arpeggio-. f8-. | % m. 124
  <as, as>8\arpeggio-. es8-. <as,, as,>8\arpeggio-. es8-. | % m. 125
  <as, as>8\arpeggio-. es8-. <as,, as,>8\arpeggio-. es8-. | % m. 126
  <as, as>8\arpeggio-. es8-. <as,, as,>8\arpeggio-. es8-. | % m. 127
  <as as'>8\arpeggio-. c'8-. <as, as>8\arpeggio-. es8-. | % m. 128
  <des,, des,>8\arpeggio-. as,8-. <des, des>8\arpeggio-. as8-. | % m. 129
  <as c' es' as'>2 | % m. 130
  <c,, c,>8\arpeggio-. g,8-. <c, c>8\arpeggio-. g8-. | % m. 131
  <c g c'>2 | % m. 132

  % === Section B' (mm. 133-152) ===
  \bar "||"
  \key es \major
  << { \tuplet 3/2 { c8( g,8 c8) } <es g d'>4 } \\ { c,4-- s4 } >> | % m. 133
  << { \tuplet 3/2 { es8( g,8 es8) } <es g d'>4 } \\ { c,4-- s4 } >> | % m. 134
  << { \tuplet 3/2 { es8( g,8 d8) } <g, c g>4 } \\ { c,4-- s4 } >> | % m. 135
  \override Staff.TupletNumber.stencil = ##f
  \override Staff.TupletBracket.stencil = ##f
  << { \tuplet 3/2 { c8( g,8 bes,!8) } <g, c g>4 } \\ { c,4-- s4 } >> | % m. 136
  << { \tuplet 3/2 { as,8( c8 g8 } bes4) } \\ { \tuplet 3/2 { c,4-- c8~ } c4 } >> | % m. 137
  << { \tuplet 3/2 { as,8( c8 g8 } \tuplet 3/2 { bes8 f8 as8) } } \\ { \tuplet 3/2 { c,4-- c4 c4 } } >> | % m. 138

  % === Page 15 (mm. 139-167) ===
  << { \tuplet 3/2 { es,8( as,8 es8) } <c d g>4 } \\ { c,4 g,4 } >> | % m. 139
  << { \tuplet 3/2 { es,8( a,!8 es8) } <c d g>4 } \\ { c,4 g,4 } >> | % m. 140
  <c, g, e!>4 \tuplet 3/2 { <c d g>8( g,8 <c d g>8) } | % m. 141
  <c, g, c>4 \tuplet 3/2 { <c d g>8( g,8 <c d g>8) } | % m. 142
  << { e!8( d8) } \\ { <c, g,>4 } >> \tuplet 3/2 { <c d g>8( g,8 <c d g>8) } | % m. 143
  << { c8( bes,!8) } \\ { <c, g,>4 } >> \tuplet 3/2 { <c g>8( g,8 <c g>8) } | % m. 144
  <c, f, a,! c>4 \tuplet 3/2 { <e! g c'>8( c8 <e! g c'>8) } | % m. 145
  <d, f, a,! d>4 \tuplet 3/2 { <c e! a!>8( a,!8 <c e! a!>8) } | % m. 146
  \tuplet 3/2 { <g,, g,>4 <c e!>8( } \tuplet 3/2 { <g, f>8 <c e!>8 <g, f>8) } | % m. 147
  \tuplet 3/2 { <c e!>8( <g, f>8 <a,! c>8) } <g, b,! d g>4 | % m. 148
  << { \tuplet 3/2 { c,8( c8 <f~ a!~>8 } \tuplet 3/2 { <f a>4 <e! g>8) } } \\ { s4 \tuplet 3/2 { <c c'>4. } } >> | % m. 149
  << { \tuplet 3/2 { a,,!8( a,!8 <d~ f~>8 } \tuplet 3/2 { <d f>4 <c e!>8) } } \\ { s4 \tuplet 3/2 { <a, a>4. } } >> | % m. 150
  \tuplet 3/2 { g,,8 g,8 <c e!>8 } \tuplet 3/2 { <g, f>8 <b,! d>8 <g,~ f~>8 } | % m. 151
  \revert Staff.TupletNumber.stencil
  \revert Staff.TupletBracket.stencil
  <g, a,! c f>4 <g, b,! d f>8\arpeggio-. r8 | % m. 152

  % === Section D: C major pp ma ben marc. (mm. 153-216) ===
  c,8-. r8 g,,8-. c,8-. | % m. 153
  f,,8-. r8 c,8-. f,,8-. | % m. 154
  c,8-. r8 g,,8-. c,8-. | % m. 155
  g,,8-. g,8-. c,8-. s8 | % m. 156
  <c g b!>8-. s8 \clef treble <c' f' a'!>8-. s8 | % m. 157
  <c' e'! g'>8-. r8 g8-. c'8-. | % m. 158
  a!8-. r8 d'8-. a!8-. | % m. 159
  e'!8-. r8 a!8-. e'!8-. | % m. 160
  b!8-. r8 e'!8-. s8 \clef bass | % m. 161
  <dis e! dis'>8-. s8 <d,! e,! d!>8-. s8 | % m. 162
  <c,, c,>8-. r8 g,,8-. c,8-. | % m. 163
  f,,8-. r8 c,8-. f,,8-. | % m. 164
  c,8-. r8 g,,8-. c,8-. | % m. 165
  g,,8-. g,8-. c,8-. s8 | % m. 166
  <bes,! c bes!>8-. s8 <as! c' as'!>8-. s8 | % m. 167

  % === Page 16 (mm. 168-204) ===
  << { g,,4( c4 | es!4 g4 | c'4 es'4) } \\ { g,,2 | g,2 | g2 } >> | % mm. 168-170
  g,,2 | % m. 171
  << { s4 bes4 } \\ { g,2 } >> | % m. 172
  << { g,,4( d4 | f4 bes4 | es'4 g'4) } \\ { g,,2 | g,2 | g2 } >> | % mm. 173-175
  g,,2 | % m. 176
  << { s4 c'4 } \\ { g,2 } >> | % m. 177
  << { g,,4( es4 | \acciaccatura s8 c'4 es'4 \clef treble | es'4 g'4) \clef bass } \\ { g,,2 | \acciaccatura g,8~ g,2 | g2 } >> | % mm. 178-180
  g,,2 | % m. 181
  << { s4 es'4 } \\ { g,2 } >> | % m. 182
  << { d'4 c'4 } \\ { g2~ } >> | % m. 183
  << { a!4 fis4 } \\ { g2 } >> | % m. 184
  <g, d g>8\arpeggio-. r8 <g, d g>8\arpeggio-. r8 | % m. 185
  <g, d g>8\arpeggio-. r8 <g, d g>8\arpeggio-. r8 | % m. 186
  \voiceTwo
  g,4( <f, g,>4 | % m. 187
  <es, g,>4 <d, g,>4 | % m. 188
  <c, g,>4 <ces, es,>4) | % m. 189
  \oneVoice
  << { <bes,, f, bes,~ d~ f~ bes~>2 } \\ { r4\sustainOn <bes,,, bes,,>4-. } >> | % m. 190
  << { <bes, d f bes>2 } \\ { <bes,,, bes,,>4-. <bes,,, bes,,>4-.\sustainOff } >> | % m. 191
  \voiceTwo
  as,4( ges,4 | % m. 192
  f,4 des,4 | % m. 193
  bes,,4 <ges,, ges,>4) | % m. 194
  \oneVoice
  << { <ces, ces~ ges~ ces'~ es'~>2 } \\ { r4\sustainOn <ces,, ces,>4-. } >> | % m. 195
  << { <ces ges ces' es'>2 } \\ { <ces,, ces,>4-. <ces,, ces,>4-.\sustainOff } >> | % m. 196
  \voiceTwo
  b,!4( <a,! b,>4 | % m. 197
  <g, b,>4 <fis, b,>4 | % m. 198
  <e,! b,>4 <d, fis,>4) | % m. 199
  \oneVoice
  << { <des, as,!~ des~ f!~ des'~>2 } \\ { r4\sustainOn <des,, des,>4-. } >> | % m. 200
  << { <as, des f des'>2 } \\ { <des,, des,>4-. <des,, des,>4-.\sustainOff } >> | % m. 201
  \voiceTwo des4 \oneVoice <bes, bes>4 | % m. 202
  <ges, bes, ges>4 <es, bes, es>4 | % m. 203
  <ces, es, ces>4 <as,, es, as,>4 | % m. 204

  % === Page 17 (mm. 205-236) ===
  << { \voiceOne r4\sustainOn \clef treble <bes~ d'~ f'~ bes'>4 } \new Voice { \voiceTwo <bes,, d,! f, bes,>2 } >> \oneVoice | % m. 205
  <bes d' f'>4\sustainOff <es ges bes es'>4-> | % m. 206
  << { \voiceTwo r4\sustainOn \clef bass bes,,16( f,16 bes,16_1 d16_5 } \new Voice { \voiceOne <bes d' f' bes'>2-> } >> \oneVoice | % m. 207
  bes16 d'16 f'8)\sustainOff <ces, es, ges, ces>4-> | % m. 208
  << { \voiceTwo r4\sustainOn \clef treble <des'~ f'~ as'~ des''>4 } \new Voice { \voiceOne <des, f, as, des>2-> } >> \oneVoice | % m. 209
  <des' f' as'>4\sustainOff <ges bes des' ges'>4-> | % m. 210
  << { \voiceTwo r4\sustainOn \clef bass des,16( as,16 des16_1 f16_5 } \new Voice { \voiceOne <des' f' as' des''>2-> } >> \oneVoice | % m. 211
  des'16 f'16 as'8) des,16(\sustainOff\sustainOn as,16 des16 fes16 | % m. 212
  des'16 fes'16 as'8) ges,,16(\sustainOff\sustainOn bes,,16 des,16 ges,16) | % m. 213
  bes,16(\sustainOff\sustainOn des16 ges16 bes16) \clef treble des'16(\sustainOff\sustainOn ges'16 bes'16 des''16) | % m. 214
  <ges' bes' des'' ges''>8\arpeggio\sustainOff r8 ces''16(\sustainOn ges'16 es'16 ces'16) \clef bass | % m. 215
  ges16(\sustainOff\sustainOn es16 ces16 ges,16) es,16(\sustainOff\sustainOn ces,16 ges,,16 es,,16) \clef treble | % m. 216

  % Recapitulation of Theme A (mm. 217-231)
  <bes es' g'!>4->\sustainOff \clef bass <bes, bes>8-. <es, es>8-. | % m. 217
  <es as c'! es'>4 <es, es>8 <as,, as,>8 | % m. 218
  <es, bes, es>4 <bes,, bes,>8 <es,, es,>8 | % m. 219
  <bes,, bes,>8 <bes, bes>8 <es, es>4-> | % m. 220
  <es bes d'>4 <es as c'>4 | % m. 221
  <es, bes, es>4 <bes,, bes,>8 <es,, es,>8 | % m. 222
  <c es g c'>4 <f, f>8 <c, c>8 | % m. 223
  <g, bes, d g>4 <c, c>8 <g,, g,>8 | % m. 224
  <d,, d,>8 <d, d>8 <g,, g,>4 | % m. 225
  <g, fis>4 <g, f!>4 | % m. 226
  <es g bes es'>4 <bes, bes>8 <es, es>8 | % m. 227
  <as, es as>4 <es, es>8 <as,, as,>8 | % m. 228
  <es, bes, es>4 <bes,, bes,>8 <es,, es,>8 | % m. 229
  <bes,, bes,>8 <bes, bes>8 <es, es>4 | % m. 230
  <des, es, des>4 <bes,, es, bes,>4 | % m. 231

  % Dramatic turn to E-flat minor (mm. 232-236)
  <as,, es, as,>4-> <ces, ces>8-. <as,, as,>8-. | % m. 232
  <ges, bes, des ges>4-> <bes, bes>8-. <f, f>8-. | % m. 233
  <des fes as des'>4-> <fes, fes>8-. <des, des>8-. | % m. 234
  <as, d! f! as>4-> <ges, es ges>8-. <f, f>8-. | % m. 235
  <bes, bes>4-. <bes,, bes,>4-. | % m. 236

  % === Page 18: E-flat minor Coda (mm. 237-262) ===
  es,16_5( bes,16_2 es16_1 ges16_2 <bes, es bes>4) | % m. 237
  es,16( bes,16 es16 ges16 <bes, es bes>4) | % m. 238
  es,16( ces16 es16 ges16 <ces es a!>4) | % m. 239
  es,16( c!16 es16 a!16 <es ges c'>4) | % m. 240
  <bes,, es, ges, bes,>4-> <bes, f as! bes>4-> | % m. 241
  ces,16( ges,16 ces16 es16 <bes, ges bes>4) | % m. 242
  ces,16( ges,16 ces16 es16 <bes, ges bes>4) | % m. 243
  ces,16( ges,16 ces16 es16~ <c! es a!>4) | % m. 244
  f,,16( f,16 a,!16 c16~ <f, c es>4) | % m. 245
  <bes,, es, ges, bes,>4-> <bes, f as! ces'>4-> | % m. 246
  <bes, f c'!>4-> <bes,, bes,>4-> | % m. 247

  % Triplet build-up (mm. 248-253)
  \voiceTwo
  \omit TupletNumber \omit TupletBracket
  \tuplet 3/2 { <es, ges, bes, es>8\arpeggio-. r8 s8 } \tuplet 3/2 { <es, as, ces f>8\arpeggio-. r8 s8 } | % m. 248
  \undo \omit TupletNumber \undo \omit TupletBracket
  \override Staff.TupletNumber.stencil = ##f
  \override Staff.TupletBracket.stencil = ##f
  \tuplet 3/2 { <es, bes, ges>8\arpeggio-. r8 s8 } \tuplet 3/2 { <es, ces as>8\arpeggio-. r8 s8 } | % m. 249
  \oneVoice
  \tuplet 3/2 { <bes, es ges bes>8\arpeggio-. r8 s8 } \tuplet 3/2 { <bes, f as ces'>8\arpeggio-. r8 s8 } | % m. 250
  \tuplet 3/2 { <es bes>8\arpeggio-. r8 s8 } \tuplet 3/2 { <es ces'>8\arpeggio-. r8 s8 } \clef treble | % m. 251
  \tuplet 3/2 { <es' ges' bes' es''>8\arpeggio-. r8 s8 } \tuplet 3/2 { <es' as' ces'' f''>8\arpeggio-. r8 s8 } | % m. 252
  \tuplet 3/2 { <es' bes' ges''>8\arpeggio-. r8 s8 } \tuplet 3/2 { <es' ces'' as''>8\arpeggio-. r8 s8 } | % m. 253
  \revert Staff.TupletNumber.stencil
  \revert Staff.TupletBracket.stencil

  % 3-against-2 Climax (mm. 254-257)
  <es' ges' bes' es''>8-. <es es'>8-. <es' as' ces'' es''>8-. \clef bass <as, as>8-. | % m. 254
  <es ges bes es'>8-. <es, es>8-. <es as ces' es'>8-. <as,, as,>8-. | % m. 255
  <bes, es ges bes>8-. <es,, es,>8-. <ces es ges ces'>8-. <es,, es,>8-. | % m. 256
  <c! es ges a! c'!>4 <bes, f bes d'>8\arpeggio-. <bes,, bes,>8-. | % m. 257

  % Final Plagal Cadence in E-flat minor (mm. 258-262)
  <es,, es,>8-. r8 <ces, es, ges, ces>4-> | % m. 258
  <ges, bes, des ges>4-> <as, ces es as>4-> | % m. 259
  <es ges bes es'>2->~\sustainOn | % m. 260
  << { \voiceOne <es ges bes es'>2 } \new Voice { \voiceTwo <es,, es,>8-. r8 <bes, es ges bes>8-. r8 } >> \oneVoice \clef treble | % m. 261
  <ges' bes' es'' ges''>2\fermata\sustainOff \bar "|." | % m. 262
}

music = \new PianoStaff <<
  \new Staff = "rh" \with { \consists "Span_arpeggio_engraver" } \rh
  \new Staff = "lh" \lh
>>

\score {
  \music
  \layout {}
}

\score {
  \unfoldRepeats \music
  \midi {
    \tempo 4 = 108
  }
}
