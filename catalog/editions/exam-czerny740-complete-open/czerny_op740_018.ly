\version "2.26.0"

rf = #(make-dynamic-script "rf")

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 18"
  subtitle = "Crossing the Hands quietly and with delicate Touch"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key aes \major
  \time 2/4
  \tempo "Allegro." 4 = 108

  % Page 1, System 1 (m. 1-4)
  \voiceOne
  s4_\markup { \italic "dolce ed armonioso." } ees''8->^\markup { \italic "m. g." } s8 | % m.1
  s4 ees''8-> s8 | % m.2
  s4 ees''8-> s8 | % m.3
  \oneVoice
  s2 | % m.4

  % System 2 (m. 5-8)
  \voiceOne
  s4 ees''8 s8 | % m.5
  s4 ees''8 s8 | % m.6
  s4 ees''8 s8 | % m.7
  \oneVoice
  s2 | % m.8

  % System 3 (m. 9-12)
  \voiceOne
  s4 f''8 s8 | % m.9
  s4 f''8 s8 | % m.10
  s4 f''8 s8 | % m.11
  \oneVoice
  \tuplet 6/4 { r16 ees'16( g' bes' ees' g' } \tuplet 6/4 { r16 e'!16 g' bes' e'! g') } | % m.12

  % System 4 (m. 13-16)
  \voiceOne
  s4 aes''8 s8 | % m.13
  s4 aes''8 s8 | % m.14
  s4 c'''8 s8 | % m.15
  \oneVoice
  R2 | % m.16

  % System 5 (m. 17-20)
  \voiceOne
  s4 ees'''8 s8 | % m.17
  s4 ees'''8 s8 | % m.18
  s4 ees'''8 s8 | % m.19
  \oneVoice
  s2 | % m.20

  % System 6 (m. 21-24)
  \voiceOne
  s4 ees'''8 s8 | % m.21
  s4 ees'''8 s8 | % m.22
  s4 ees'''8 s8 | % m.23
  \oneVoice
  \tuplet 6/4 { r16 c'16( ges' ees' aes' c' } \tuplet 6/4 { r16 c'16 ges' ees' aes' c') } | % m.24

  % Page 2, System 1 (m. 25-28)
  \voiceOne
  s4 f'''8 s8 | % m.25
  s4 f'''8 s8 | % m.26
  s4 f'''8 s8 | % m.27
  \oneVoice
  \tuplet 6/4 { r16 des'16(\< aes' des'' aes' des' } \tuplet 6/4 { r16 d'!16 aes' d''! aes' d'!)\! } | % m.28

  % System 2 (m. 29-32)
  \voiceOne
  s4 des'''8-> s8 | % m.29
  s4 g''8-> s8 | % m.30
  s4 aes''8-> s8 | % m.31
  \oneVoice
  \tuplet 6/4 { r16 c'16(_\markup { \italic "dimin." } aes' ees' c'' c' } \tuplet 6/4 { r16 c'16 bes' e'! c'' c') } | % m.32

  % System 3 (m. 33-36)
  s4 << { aes''8(^\markup { \italic "m. g." } aes''8 } \\ { \tuplet 6/4 { c''16 aes' c' c'' aes' c' } } >> | % m.33
  <<
    { bes''8 aes'' g'' f'') }
    \\
    { \tuplet 6/4 { des''16 bes' c' c'' aes' c' } \tuplet 6/4 { bes'16 g' c' aes' f' c' } }
  >> | % m.34
  s4 << { e''!8( g''8) } \\ { \tuplet 6/4 { c''16 g' e'! g' e'! c' } } >> | % m.35
  s4 << { g''8( bes''8) } \\ { \tuplet 6/4 { e''!16 c'' g' c'' g' e'! } } >> | % m.36

  % System 4 (m. 37-40)
  s4 << { bes''8( bes''8 } \\ { \tuplet 6/4 { c''16\< g' c' c'' g' c' } } >> | % m.37
  <<
    { c'''8 bes'' aes'' g'') }
    \\
    { \tuplet 6/4 { c''16\> aes' c' c'' g' c' } \tuplet 6/4 { c''16 f' c' c'' e'! c'\! } }
  >> | % m.38
  s4 << { aes''8( c'''8) } \\ { \tuplet 6/4 { c''16 aes' f' aes' f' c' } } >> | % m.39
  s4 << { c'''8( f'''8) } \\ { \tuplet 6/4 { f''16 c'' aes' c'' aes' f' } } >> | % m.40

  % System 5 (m. 41-44)
  \voiceOne
  s4 bes''8 s8 | % m.41
  s4 b''!8 s8 | % m.42
  \oneVoice
  s4 << { g''8-. ees'''8-. } \\ { \tuplet 6/4 { ees''16 c'' g' ees' c'' g' } } >> | % m.43
  <<
    { des'''8-. c'''8-. b''!8-. c'''8-. }
    \\
    { \tuplet 6/4 { aes''16 c'' g' ees' c'' g' } \tuplet 6/4 { g''16 c'' g' ees' c'' g' } }
  >> | % m.44

  % System 6 (m. 45-49)
  \voiceOne
  s4 bes''8 s8 | % m.45
  s4 b''!8 s8 | % m.46
  \oneVoice
  s4 << { g''8-. ees'''8-. } \\ { \tuplet 6/4 { ees''16 c'' g' ees' c'' g' } } >> | % m.47
  <<
    { des'''8-. c'''8-. b''!8-. c'''8-. }
    \\
    { \tuplet 6/4 { aes''16_\markup { \italic "cresc." } c'' g' ees' c'' g' } \tuplet 6/4 { g''16 c'' g' ees' c'' g' } }
  >> | % m.48
  s4 << { <c'' f'' aes''>8 s8 } \\ { \tuplet 6/4 { c''16 aes' f' aes' f' c' } } >> | % m.49

  % Page 3, System 1 (m. 50-53)
  s4 << { <g'' bes'' c'''>8 s8 } \\ { \tuplet 6/4 { e''!16 bes' g' bes' g' e'! } } >> | % m.50
  s4 << { c'''8 f'''8 } \\ { \tuplet 6/4 { aes''16\< f'' c'' aes' f'' c'' } } >> | % m.51
  <<
    { aes'''8\noBeam aes''8([^\markup { \italic "m. d." } g''8 f''8)] }
    \\
    { \tuplet 6/4 { aes''16 f'' c'' f''\ff c'' aes' } \tuplet 6/4 { e''!16 bes' g' c'' aes' f' } }
  >> | % m.52
  \tuplet 6/4 { r16 g16 bes ees'! g' bes' } \tuplet 6/4 { <ees''! g''>16\sf bes' g' ees' bes g } | % m.53

  % System 2 (m. 54-57)
  \tuplet 6/4 { r16 g16 bes c' e'! g' } \tuplet 6/4 { <bes' c''>16\sf g' e'! c' bes g } | % m.54
  <<
    { s8 f''8 }
    \\
    { \tuplet 6/4 { r16 aes16 c' f' aes' f' } }
  >>
  \tuplet 6/4 { \stemDown c'16[\p_\markup { \italic "dolce." } f'] \stemUp c''8\noBeam \stemDown f'16[ c'] } | % m.55
  \tuplet 6/4 { \stemDown e'!16[ bes'] \stemUp c''8\noBeam \stemDown bes'16[ e'!] }
  \tuplet 6/4 { \stemDown g'16[ bes'] \stemUp e''!8\noBeam \stemDown bes'16[ g'] } | % m.56
  \tuplet 6/4 { \stemDown aes'16[ c''] \stemUp f''8\noBeam \stemDown c''16[ aes'] }
  \tuplet 6/4 { \stemDown c'16[ aes'] \stemUp c''8\noBeam \stemDown aes'16[ c'] } | % m.57

  % System 3 (m. 58-61)
  \tuplet 6/4 { \stemDown e'!16[ bes'] \stemUp c''8\noBeam \stemDown bes'16[ e'!] }
  \tuplet 6/4 { \stemDown g'16[ bes'] \stemUp e''!8\noBeam \stemDown bes'16[ g'] } | % m.58
  \tuplet 6/4 { \stemDown aes'16[_\markup { \italic "cresc. ed animato." } c''] \stemUp f''8\noBeam \stemDown c''16[ aes'] }
  \tuplet 6/4 { \stemDown aes'16[ c''] \stemUp f''8\noBeam \stemDown c''16[ aes'] } | % m.59
  \tuplet 6/4 { \stemDown g'16[ bes'] \stemUp ees''8\noBeam \stemDown bes'16[ g'] }
  \tuplet 6/4 { \stemDown fis'16[ a'!] \stemUp ees''8\noBeam \stemDown a'!16[ fis'] } | % m.60
  \tuplet 6/4 { \stemDown aes'16[\f c''] \stemUp ees''8\noBeam \stemDown c''16[ aes'] }
  \tuplet 6/4 { \stemDown aes'16[_\markup { \italic "cresc." } b'!] \stemUp ees''8\noBeam \stemDown b'!16[ aes'] } | % m.61

  % System 4 (m. 62-65)
  \tuplet 6/4 { \stemDown aes'16[ c''] \stemUp ees''8\noBeam \stemDown c''16[ aes'] }
  \tuplet 6/4 { \stemDown a'!16[ c''] \stemUp ees''8\noBeam \stemDown c''16[ a'!] } | % m.62
  \tuplet 6/4 { \stemDown bes'16[\ff_\markup { \italic "con bravura." } des''!] \stemUp ees''8\noBeam \stemDown des''16[ bes'] }
  \tuplet 6/4 { \stemDown bes'16[ des''] \stemUp ees'''8\noBeam \stemDown a'!16[ c''] } | % m.63
  \tuplet 6/4 { \stemDown bes'16[ des''] \stemUp ees''8\noBeam \stemDown des''16[ bes'] }
  \tuplet 6/4 { \stemDown bes'16[ des''] \stemUp ees'''8\noBeam \stemDown a'!16[ c''] } | % m.64
  \tuplet 6/4 { \stemDown bes'16[ des''] \stemUp ees''8\noBeam \stemDown des''16[ bes'] }
  \tuplet 6/4 { \stemDown <bes' des''>16[ ees''] \stemUp ees'''8\noBeam \stemDown <a'! c''>16[ ees''] } | % m.65

  % System 5 (m. 66-69)
  \stemNeutral
  <bes' des''>16 ees'' <a'! c''> ees'' <bes' des''> ees'' <g' bes'> ees'' | % m.66
  <<
    { \tuplet 3/2 { s8 ees'''16 } \tuplet 3/2 { s8 ees'''16 } \tuplet 3/2 { s8 ees'''16 } \tuplet 3/2 { s8 ees'''16 } }
    \\
    { \tuplet 3/2 { <bes' des''>16\< ees'' s16 } \tuplet 3/2 { bes'16 ees'' s16 } \tuplet 3/2 { des''16 g'' s16 } \tuplet 3/2 { ees''16 g'' s16 } }
  >> | % m.67
  <<
    { \tuplet 3/2 { s8 ees'''16 } \tuplet 3/2 { s8 ees'''16 } \tuplet 3/2 { s8 ees'''16 } \tuplet 3/2 { s8 ees'''16 } }
    \\
    { \tuplet 3/2 { g''16\> bes'' s16 } \tuplet 3/2 { ges''16 bes'' s16 } \tuplet 3/2 { f''16_\markup { \italic "dimin." } bes'' s16 } \tuplet 3/2 { ees''16 bes''\! s16 } }
  >> | % m.68
  <<
    { \tuplet 3/2 { s8 ees'''16 } \tuplet 3/2 { s8 ees'''16 } \tuplet 3/2 { s8 ees'''16 } \tuplet 3/2 { s8 ees'''16 } }
    \\
    { \tuplet 3/2 { des''16 g'' s16 } \tuplet 3/2 { c''16 ees'' s16 } \tuplet 3/2 { bes'16 ees'' s16 } \tuplet 3/2 { a'!16 d''! s16 } }
  >> | % m.69

  % System 6 (m. 70-73)
  <<
    { \tuplet 3/2 { s8 ees'''16 } \tuplet 3/2 { s8 ees'''16 } \tuplet 3/2 { s8 ees'''16 } \tuplet 3/2 { s8 ees'''16 } }
    \\
    { \tuplet 3/2 { bes'16 ees'' s16 } \tuplet 3/2 { aes'!16 des''! s16 } \tuplet 3/2 { g'16 bes' s16 } \tuplet 3/2 { ees'16 bes' s16 } }
  >> | % m.70
  \voiceOne
  s4_\markup { \italic "dolce." } ees''8-> s8 | % m.71
  s4 ees''8-> s8 | % m.72
  s4 ees''8-> s8 | % m.73

  % Page 4, System 1 (m. 74-77)
  \oneVoice
  s2 | % m.74
  \voiceOne
  s4 ees''8 s8 | % m.75
  s4 ees''8 s8 | % m.76
  s4 ees''8 s8 | % m.77

  % System 2 (m. 78-81)
  \oneVoice
  s2 | % m.78
  \voiceOne
  s4 f''8 s8 | % m.79
  s4 f''8 s8 | % m.80
  s4 f''8 s8 | % m.81

  % System 3 (m. 82-85)
  \oneVoice
  \tuplet 6/4 { r16 bes'16(_\markup { \italic "cresc." } f'' des'' bes'' bes' }
  \tuplet 6/4 { r16 aes'!16 f'' ces'' aes'' aes') } | % m.82
  \voiceOne
  s4 c'''8-> s8 | % m.83
  s4 g''8-> s8 | % m.84
  \oneVoice
  \tuplet 6/4 { aes''16\fp ees'' c'' aes' ees' c' } \tuplet 6/4 { aes16 ees aes c' ees' aes' } | % m.85

  % System 4 (m. 86-89)
  \tuplet 6/4 { bes'16_\markup { \italic "cresc." } aes' bes' des'' f'' aes'' }
  \ottava #1
  \tuplet 6/4 { bes''16 aes'' bes'' ees''' g''' bes''' } | % m.86
  \tuplet 6/4 { des''''16\sf c'''' bes''' aes''' g''' aes''' }
  \tuplet 6/4 { bes'''16 aes''' g''' f''' ees''' f''' } | % m.87
  \ottava #0
  \tuplet 6/4 { des'''16 c''' bes'' aes'' g'' aes'' }
  \tuplet 6/4 { bes''16 aes'' g'' f'' e''! f'' } | % m.88
  \tuplet 6/4 { aes''16\fp ees'' c'' aes' ees' c' } \tuplet 6/4 { aes16 ees aes c' ees' aes' } | % m.89

  % System 5 (m. 90-94)
  \tuplet 6/4 { bes'16_\markup { \italic "cresc." } aes' bes' des'' f'' aes'' }
  \ottava #1
  \tuplet 6/4 { bes''16 aes'' bes'' ees''' g''' bes''' } | % m.90
  \tuplet 6/4 { des''''16 c'''' bes''' aes''' g''' aes''' }
  \tuplet 6/4 { bes'''16 aes''' g''' f''' ees''' f''' } | % m.91
  \ottava #0
  \tuplet 6/4 { des'''16 c''' bes'' aes'' g'' aes'' }
  \tuplet 6/4 { bes''16 aes'' g'' f'' e''! f'' } | % m.92
  \voiceOne <c'' aes''>8 s8 c'''8^\markup { \italic "m. g." } s8 \oneVoice | % m.93
  <<
    { des'''8 s8 g''8 s8 }
    \\
    { \tuplet 6/4 { des'''16 bes'' ees'' des'' ees'' bes' } \tuplet 6/4 { g''16 ees'' des'' g' des'' bes' } }
  >> | % m.94

  % System 6 (m. 95-99)
  \voiceOne <c'' aes''>8 s8 c'''8 s8 \oneVoice | % m.95
  <<
    { des'''8 s8 g''8 s8 }
    \\
    { \tuplet 6/4 { des'''16 bes'' ees'' des'' ees'' bes' } \tuplet 6/4 { g''16 ees'' des'' g' des'' bes' } }
  >> | % m.96
  <aes' c'' ees'' aes''>8\ff r16 s16 s8^\markup { \italic "m. s." }
  \ottava #1
  aes''32[^\markup { \italic "m. d." } c''' ees''' aes'''] | % m.97
  c''''8\sf \ottava #0 r8 <g' bes' des'' ees'' g''>8 r8 | % m.98
  <aes' c'' ees'' aes''>8 r8 r4\fermata \bar "|." | % m.99
}

lower = {
  \clef bass
  \key aes \major
  \time 2/4

  % Page 1, System 1 (m. 1-4)
  \once \undo \omit TupletNumber
  \tuplet 6/4 { aes,16[\p(\sustainOn ees aes c'] \change Staff = "upper" \voiceTwo aes'[ c''] }
  \tuplet 6/4 { s16 c''16[ aes'] \change Staff = "lower" \oneVoice c'[ aes ees])\sustainOff } | % m.1

  \tuplet 6/4 { g,16[(\sustainOn bes, ees g] \change Staff = "upper" \voiceTwo g'[ bes'] }
  \tuplet 6/4 { s16 bes'16[ g'] \change Staff = "lower" \oneVoice g[ ees bes,])\sustainOff } | % m.2

  \tuplet 6/4 { f,16[(\sustainOn aes, c f] \change Staff = "upper" \voiceTwo aes'[ c''] }
  \tuplet 6/4 { s16 c''16[ aes'] \change Staff = "lower" \oneVoice f[ c aes,])\sustainOff } | % m.3

  <<
    { \tuplet 6/4 { r16 ees16( bes g des' ees } \tuplet 6/4 { r16 ees16 bes g des' ees) } }
    \\
    { g,8( bes, g, ees,) }
  >> | % m.4

  % System 2 (m. 5-8)
  \tuplet 6/4 { aes,16[\sustainOn ees aes c'] \change Staff = "upper" \voiceTwo ees'[ c''] }
  \tuplet 6/4 { s16 c''16[ ees'] \change Staff = "lower" \oneVoice c'[ aes ees]\sustainOff } | % m.5

  \tuplet 6/4 { g,16[\sustainOn des g bes] \change Staff = "upper" \voiceTwo ees'[ des''] }
  \tuplet 6/4 { s16 des''16[ ees'] \change Staff = "lower" \oneVoice bes[ g des]\sustainOff } | % m.6

  \tuplet 6/4 { aes,16[\sustainOn c ees aes] \change Staff = "upper" \voiceTwo ees'[ c''] }
  \tuplet 6/4 { s16 c''16[ ees'] \change Staff = "lower" \oneVoice aes[ ees c]\sustainOff } | % m.7

  <<
    { \tuplet 6/4 { r16 ees16( c' aes ees' ees } \tuplet 6/4 { r16 f16 ees' c' f' f) } }
    \\
    { aes,8( c a,! f,) }
  >> | % m.8

  % System 3 (m. 9-12)
  \tuplet 6/4 { bes,16[\sustainOn f bes] \change Staff = "upper" \voiceTwo f'[ bes' des''] }
  \tuplet 6/4 { s16 des''16[ bes' f'] \change Staff = "lower" \oneVoice bes[ f]\sustainOff } | % m.9

  \tuplet 6/4 { f,16[\sustainOn ees a!] \change Staff = "upper" \voiceTwo ees'[ f' c''] }
  \tuplet 6/4 { s16 c''16[ f' ees'] \change Staff = "lower" \oneVoice a![ ees]\sustainOff } | % m.10

  \tuplet 6/4 { f,16[\sustainOn c f] \change Staff = "upper" \voiceTwo c'[ aes' c''] }
  \tuplet 6/4 { s16 c''16[ aes' c'] \change Staff = "lower" \oneVoice f[ c]\sustainOff } | % m.11

  bes,8( g bes bes,) | % m.12

  % System 4 (m. 13-16)
  \tuplet 6/4 { c16[\sustainOn aes c'] \change Staff = "upper" \voiceTwo f'[ aes' f''] }
  \tuplet 6/4 { s16 f''16[ aes' f'] \change Staff = "lower" \oneVoice c'[ aes]\sustainOff } | % m.13

  \tuplet 6/4 { f,16[\sustainOn f b!] \change Staff = "upper" \voiceTwo f'[ aes' f''] }
  \tuplet 6/4 { s16 f''16[ aes' f'] \change Staff = "lower" \oneVoice b![ f]\sustainOff } | % m.14

  \tuplet 6/4 { g,16[\sustainOn ees g] \change Staff = "upper" \voiceTwo ees'[ g' ees''] }
  \tuplet 6/4 { s16 ees''16[ g' ees'] \change Staff = "lower" \oneVoice g[ ees]\sustainOff } | % m.15

  \tuplet 6/4 { ees16( f ees des! f ees } \tuplet 6/4 { c16 f ees bes, f ees) } | % m.16

  % System 5 (m. 17-20)
  \tuplet 6/4 { aes,16[\sustainOn ees c'] \change Staff = "upper" \voiceTwo aes'[ c'' ees''] }
  \tuplet 6/4 { s16 ees''16[ c'' aes'] \change Staff = "lower" \oneVoice c'[ ees]\sustainOff } | % m.17

  \tuplet 6/4 { g,16[\sustainOn des bes] \change Staff = "upper" \voiceTwo g'[ bes' ees''] }
  \tuplet 6/4 { s16 ees''16[ bes' g'] \change Staff = "lower" \oneVoice bes[ des]\sustainOff } | % m.18

  \tuplet 6/4 { f,16[\sustainOn c aes] \change Staff = "upper" \voiceTwo aes'[ c'' ees''] }
  \tuplet 6/4 { s16 ees''16[ c'' aes'] \change Staff = "lower" \oneVoice aes[ c]\sustainOff } | % m.19

  <<
    { \tuplet 6/4 { r16 ees16( bes g des' ees } \tuplet 6/4 { r16 ees16 bes g des' ees) } }
    \\
    { g,8( bes, g, ees,) }
  >> | % m.20

  % System 6 (m. 21-24)
  \tuplet 6/4 { aes,16[\sustainOn ees c'] \change Staff = "upper" \voiceTwo aes'[ c'' ees''] }
  \tuplet 6/4 { s16 ees''16[ c'' aes'] \change Staff = "lower" \oneVoice c'[ ees]\sustainOff } | % m.21

  \tuplet 6/4 { g,16[\sustainOn_\markup { \italic "cresc." } des bes] \change Staff = "upper" \voiceTwo g'[ bes' ees''] }
  \tuplet 6/4 { s16 ees''16[ bes' g'] \change Staff = "lower" \oneVoice bes[ des]\sustainOff } | % m.22

  \tuplet 6/4 { aes,16[\sustainOn ees aes] \change Staff = "upper" \voiceTwo aes'[ c'' ees''] }
  \tuplet 6/4 { s16 ees''16[ c'' aes'] \change Staff = "lower" \oneVoice aes[ ees]\sustainOff } | % m.23

  ees,8( aes, c ees) | % m.24

  % Page 2, System 1 (m. 25-28)
  \tuplet 6/4 { des16[\rf\sustainOn aes f'] \change Staff = "upper" \voiceTwo aes'[ f'' aes''] }
  \tuplet 6/4 { s16 aes''16[ f'' aes'] \change Staff = "lower" \oneVoice f'[ aes]\sustainOff } | % m.25

  \tuplet 6/4 { c16[\sustainOn ges ees'] \change Staff = "upper" \voiceTwo aes'[ ees'' aes''] }
  \tuplet 6/4 { s16 aes''16[ ees'' aes'] \change Staff = "lower" \oneVoice ees'[ ges]\sustainOff } | % m.26

  \tuplet 6/4 { bes,16[\sustainOn des des'] \change Staff = "upper" \voiceTwo f'[ des'' aes''] }
  \tuplet 6/4 { s16 aes''16[ des'' f'] \change Staff = "lower" \oneVoice des'[ des]\sustainOff } | % m.27

  f,8 <aes, f>8 fes,8 <aes, fes>8 | % m.28

  % System 2 (m. 29-32)
  \tuplet 6/4 { ees,16[\f\sustainOn f! bes] \change Staff = "upper" \voiceTwo f'[ bes' des''] }
  \tuplet 6/4 { f''16[ des'' bes' f'] \change Staff = "lower" \oneVoice bes[ f]\sustainOff } | % m.29

  \tuplet 6/4 { ees,16[\sustainOn bes, g] \change Staff = "upper" \voiceTwo des'[ ees' bes'] }
  \tuplet 6/4 { des''16[ bes' ees' des'] \change Staff = "lower" \oneVoice g[ bes,]\sustainOff } | % m.30

  \tuplet 6/4 { aes,16[\sustainOn ees aes] \change Staff = "upper" \voiceTwo c'[ ees' aes'] }
  \tuplet 6/4 { c''16[ aes' ees' c'] \change Staff = "lower" \oneVoice aes[ ees]\sustainOff } | % m.31

  aes,8( c g, c,) | % m.32

  % System 3 (m. 33-36)
  \tuplet 6/4 { f,16[\p\sustainOn_\markup { \italic "dolce." } c aes] \change Staff = "upper" c'[ f' aes'] }
  \change Staff = "lower" s8 s8\sustainOff | % m.33
  s2 | % m.34
  \tuplet 6/4 { c,16[\sustainOn g, e!] \change Staff = "upper" c'[ e'! g'] }
  \change Staff = "lower" s8 s8\sustainOff | % m.35
  \tuplet 6/4 { c16[\sustainOn g c'] \change Staff = "upper" e'![ g' c''] }
  \change Staff = "lower" s8 s8\sustainOff | % m.36

  % System 4 (m. 37-40)
  \tuplet 6/4 { c,16[\sustainOn g, e!] \change Staff = "upper" c'[ e'! g'] }
  \change Staff = "lower" s8 s8\sustainOff | % m.37
  s2 | % m.38
  \tuplet 6/4 { f,16[\sustainOn_\markup { \italic "cresc." } c aes] \change Staff = "upper" c'[ f' aes'] }
  \change Staff = "lower" s8 s8\sustainOff | % m.39
  \tuplet 6/4 { c16[\sustainOn aes c'] \change Staff = "upper" f'[ aes' c''] }
  \change Staff = "lower" s8 s8\sustainOff | % m.40

  % System 5 (m. 41-44)
  \tuplet 6/4 { bes,16[\f\sustainOn g d'!] \change Staff = "upper" \voiceTwo g'[ bes' g''] }
  \tuplet 6/4 { s16 g''16[ bes' g'] \change Staff = "lower" \oneVoice d'![ g]\sustainOff } | % m.41

  \tuplet 6/4 { b,!16[\sustainOn g f'] \change Staff = "upper" \voiceTwo g'[ aes' aes''] }
  \tuplet 6/4 { s16 aes''16[ aes' g'] \change Staff = "lower" \oneVoice f'[ g]\sustainOff } | % m.42

  \tuplet 6/4 { c16[\sustainOn g c'] \change Staff = "upper" ees'[ g' c''] }
  \change Staff = "lower" s4 | % m.43
  s4 s8 s8\sustainOff | % m.44

  % System 6 (m. 45-49)
  \tuplet 6/4 { bes,16[\p\sustainOn_\markup { \italic "dolce." } g d'!] \change Staff = "upper" \voiceTwo g'[ bes' g''] }
  \tuplet 6/4 { s16 g''16[ bes' g'] \change Staff = "lower" \oneVoice d'![ g]\sustainOff } | % m.45

  \tuplet 6/4 { b,!16[\sustainOn g f'] \change Staff = "upper" \voiceTwo g'[ aes' aes''] }
  \tuplet 6/4 { s16 aes''16[ aes' g'] \change Staff = "lower" \oneVoice f'[ g]\sustainOff } | % m.46

  \tuplet 6/4 { c16[\sustainOn g c'] \change Staff = "upper" ees'[ g' c''] }
  \change Staff = "lower" s4 | % m.47
  s4 s8 s8\sustainOff | % m.48

  \tuplet 6/4 { f,16[\f\sustainOn c aes] \change Staff = "upper" c'[ f' aes'] }
  \change Staff = "lower" s8 s8\sustainOff | % m.49

  % Page 3, System 1 (m. 50-53)
  \tuplet 6/4 { g,16[\sustainOn g c'] \change Staff = "upper" e'![ g' bes'] }
  \change Staff = "lower" s8 s8\sustainOff | % m.50

  \tuplet 6/4 { f16[\sustainOn c' f'] \change Staff = "upper" aes'[ c'' f''] }
  \change Staff = "lower" s4 | % m.51

  s8 <aes, aes>8(\sustainOff <bes, bes>8 <c c'>8) | % m.52

  <des, des>8\sf r8 \clef treble g''8 r8 \clef bass | % m.53

  % System 2 (m. 54-57)
  <c, c>8\sf\sustainOn r8 \clef treble e''!8 r8\sustainOff \clef bass | % m.54
  <f, f>8\sustainOn s8\sustainOff f8 s8 | % m.55
  g8 s8 c8\sustainOn s8\sustainOff | % m.56
  f8\sustainOn s8\sustainOff aes8 s8 | % m.57

  % System 3 (m. 58-61)
  g8 s8 c8\sustainOn s8\sustainOff | % m.58
  f8\sustainOn s8 <f, f>8 s8\sustainOff | % m.59
  ees8\sustainOn s8\sustainOff <ees, ees>8\sustainOn s8\sustainOff | % m.60
  <ees ees'>8\sustainOn s8\sustainOff <ees, ees>8\sustainOn s8\sustainOff | % m.61

  % System 4 (m. 62-65)
  <ees ees'>8\sustainOn s8\sustainOff <ees, ees>8\sustainOn s8\sustainOff | % m.62
  <ees ees'>8\sustainOn s8 \tuplet 3/2 { s4\sustainOff <ees, ees>8 } | % m.63
  <ees ees'>8\sustainOn s8 \tuplet 3/2 { s4\sustainOff <ees, ees>8 } | % m.64
  <ees ees'>8\sustainOn s8 \tuplet 3/2 { s4\sustainOff <ees, ees>8 } | % m.65

  % System 5 (m. 66-69)
  <ees ees'>8 <ees, ees>8 <ees ees'>8 <ees, ees>8 | % m.66
  <ees ees'>8\sustainOn s8 s4 | % m.67
  s8 s8\sustainOff s4 | % m.68
  s2 | % m.69

  % System 6 (m. 70-73)
  s2 | % m.70
  \tuplet 6/4 { aes,16[\p(\sustainOn ees aes c'] \change Staff = "upper" \voiceTwo aes'[ c''] }
  \tuplet 6/4 { s16 c''16[ aes'] \change Staff = "lower" \oneVoice c'[ aes ees])\sustainOff } | % m.71
  \tuplet 6/4 { g,16[(\sustainOn bes, ees g] \change Staff = "upper" \voiceTwo g'[ bes'] }
  \tuplet 6/4 { s16 bes'16[ g'] \change Staff = "lower" \oneVoice g[ ees bes,])\sustainOff } | % m.72
  \tuplet 6/4 { f,16[(\sustainOn aes, c f] \change Staff = "upper" \voiceTwo aes'[ c''] }
  \tuplet 6/4 { s16 c''16[ aes'] \change Staff = "lower" \oneVoice f[ c aes,])\sustainOff } | % m.73

  % Page 4, System 1 (m. 74-77)
  <<
    { \tuplet 6/4 { r16 ees16( bes g des' ees } \tuplet 6/4 { r16 ees16 bes g des' ees) } }
    \\
    { g,8( bes, g, ees,) }
  >> | % m.74
  \tuplet 6/4 { aes,16[\sustainOn ees aes c'] \change Staff = "upper" \voiceTwo ees'[ c''] }
  \tuplet 6/4 { s16 c''16[ ees'] \change Staff = "lower" \oneVoice c'[ aes ees]\sustainOff } | % m.75
  \tuplet 6/4 { g,16[\sustainOn des g bes] \change Staff = "upper" \voiceTwo ees'[ des''] }
  \tuplet 6/4 { s16 des''16[ ees'] \change Staff = "lower" \oneVoice bes[ g des]\sustainOff } | % m.76
  \tuplet 6/4 { aes,16[\sustainOn c ees aes] \change Staff = "upper" \voiceTwo ees'[ c''] }
  \tuplet 6/4 { s16 c''16[ ees'] \change Staff = "lower" \oneVoice aes[ ees c]\sustainOff } | % m.77

  % System 2 (m. 78-81)
  <<
    { \tuplet 6/4 { r16 ees16( c' aes ees' ees } \tuplet 6/4 { r16 f16 ees' c' f' f) } }
    \\
    { aes,8( c a,! f,) }
  >> | % m.78
  \tuplet 6/4 { bes,16[\sustainOn f bes] \change Staff = "upper" \voiceTwo f'[ bes' des''] }
  \tuplet 6/4 { s16 des''16[ bes' f'] \change Staff = "lower" \oneVoice bes[ f]\sustainOff } | % m.79
  \tuplet 6/4 { f,16[\sustainOn ees a!] \change Staff = "upper" \voiceTwo ees'[ f' c''] }
  \tuplet 6/4 { s16 c''16[ f' ees'] \change Staff = "lower" \oneVoice a![ ees]\sustainOff } | % m.80
  \tuplet 6/4 { f,16[\sustainOn c f] \change Staff = "upper" \voiceTwo c'[ aes' c''] }
  \tuplet 6/4 { s16 c''16[ aes' c'] \change Staff = "lower" \oneVoice f[ c]\sustainOff } | % m.81

  % System 3 (m. 82-85)
  des,8 <des f>8 d,!8 <d! f>8 | % m.82
  \tuplet 6/4 { ees,16[\f\sustainOn c aes] \change Staff = "upper" \voiceTwo ees'[ aes' c''] }
  \tuplet 6/4 { ees''16[ c'' aes' ees'] \change Staff = "lower" \oneVoice aes[ c]\sustainOff } | % m.83
  \tuplet 6/4 { ees,16[\sustainOn bes, g] \change Staff = "upper" \voiceTwo des'[ ees' bes'] }
  \tuplet 6/4 { des''16[ bes' ees' des'] \change Staff = "lower" \oneVoice g[ bes,]\sustainOff } | % m.84
  <<
    { aes,,8 <ees, aes,>8 c,8 <ees, c>8 | des,8 <aes, des>8 ees,8 <g, ees>8 }
    \\
    { aes,,4( c,4 | des,4 ees,4) }
  >> | % m.85-86

  % System 4 (m. 87-89)
  << { ees,8-. <aes, ees>8-. ees,8-. <bes, f>8-. } \\ { ees,8 s8 ees,8 s8 } >> | % m.87
  << { g,8-. <des g>8-. g,8-. <des f>8-. } \\ { g,8 s8 g,8 s8 } >> | % m.88
  <<
    { aes,,8 <ees, aes,>8 c,8 <ees, c>8 | des,8 <aes, des>8 ees,8 <g, ees>8 }
    \\
    { aes,,4( c,4 | des,4 ees,4) }
  >> | % m.89-90

  % System 5 (m. 91-94)
  << { ees,8-. <aes, ees>8-. ees,8-. <bes, f>8-. } \\ { ees,8 s8 ees,8 s8 } >> | % m.91
  << { g,8-. <des g>8-. g,8-. <des f>8-. } \\ { g,8 s8 g,8 s8 } >> | % m.92
  \tuplet 6/4 { aes,16[\f\sustainOn ees c'] \change Staff = "upper" \voiceTwo ees'[ aes' c''] }
  \tuplet 6/4 { ees''16[ c'' aes' ees'] \change Staff = "lower" \oneVoice c'[ ees]\sustainOff } | % m.93
  << { ees,8-. <des g>8-. ees,8-. <des g>8-. } \\ { ees,8 s8 ees,8 s8 } >> | % m.94

  % System 6 (m. 95-99)
  \tuplet 6/4 { aes,16[\sustainOn ees c'] \change Staff = "upper" \voiceTwo ees'[ aes' c''] }
  \tuplet 6/4 { ees''16[ c'' aes' ees'] \change Staff = "lower" \oneVoice c'[ ees]\sustainOff } | % m.95
  << { ees,8-. <des g>8-. ees,8-. <des g>8-. } \\ { ees,8 s8 ees,8 s8 } >> | % m.96
  aes,,32[\sustainOn c, ees, aes,] c[ ees aes c'] \change Staff = "upper" ees'[ aes' c'' ees''] \change Staff = "lower" r8 \clef treble | % m.97
  \ottava #1 aes'''8 \ottava #0 r8\sustainOff \clef bass <ees, g, bes, ees>8\sustainOn r8\sustainOff | % m.98
  <aes,, c, ees, aes,>8\sustainOn r8 r4\fermata\sustainOff \bar "|." | % m.99
}

\score {
  \new PianoStaff <<
    \new Staff = "upper" \upper
    \new Staff = "lower" \lower
  >>
  \layout {
    \context {
      \Voice
      \omit TupletBracket
      \omit TupletNumber
    }
  }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "upper" \upper
      \new Staff = "lower" \lower
    >>
  }
  \midi {
    \tempo 4 = 108
  }
}
