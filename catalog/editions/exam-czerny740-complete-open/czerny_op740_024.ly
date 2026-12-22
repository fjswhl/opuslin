\version "2.26.0"
#(set-global-staff-size 17)

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 24"
  subtitle = "The Thumb on the Black Keys, the Position of the Hand perfectly quiet"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key aes \major
  \time 2/4
  \tempo "Molto vivace con velocità" 4 = 110

  % Page 27, System 1 (pickup m.0, m.1-2)
  \partial 4
  \ottava #1
  \tuplet 3/2 { c'''16\pp[ ees''' c''' } \tuplet 3/2 { b''! d'''! aes''] } | % m.0
  \tuplet 3/2 { c'''16[ ees''' c''' } \tuplet 3/2 { ees''' c'''' ees'''] }
  \omit TupletNumber
  \omit TupletBracket
  \tuplet 3/2 { d'''!16[ b'''! c''' } \tuplet 3/2 { ees''' c'''' ees'''] } | % m.1
  \tuplet 3/2 { c'''16[ a'''! c''' } \tuplet 3/2 { ees''' ges''' ees'''] }
  \tuplet 3/2 { des'''!16[ c'''' c''' } \tuplet 3/2 { ees''' bes''' ees'''] } | % m.2

  % Page 27, System 2 (m.3-5)
  \tuplet 3/2 { c'''16[ aes'''! bes'' } \tuplet 3/2 { des''' g''' des'''] }
  \tuplet 3/2 { aes''16[ f''' aes'' } \tuplet 3/2 { des''' ees''' des'''] } | % m.3
  \tuplet 3/2 { bes''16[ f''' bes'' } \tuplet 3/2 { des''' ees''' des'''] }
  \tuplet 3/2 { ees''16[ c''' ees'' } \tuplet 3/2 { aes'' bes'' aes''] } | % m.4
  \tuplet 3/2 { d''!16[ bes'' d'' } \tuplet 3/2 { aes'' bes'' aes''] }
  \tuplet 3/2 { f''16[ ees''' f'' } \tuplet 3/2 { bes'' d'''! bes''] } | % m.5

  % Page 27, System 3 (m.6-8)
  \tuplet 3/2 { g''16[ f''' g'' } \tuplet 3/2 { bes'' ees''' bes''] }
  \tuplet 3/2 { bes''16[ aes''' bes'' } \tuplet 3/2 { ees''' g''' ees'''] } | % m.6
  \tuplet 3/2 { d'''!16[ c'''' d''' } \tuplet 3/2 { aes''' bes''' aes'''] }
  \tuplet 3/2 { d'''16[ c'''' d''' } \tuplet 3/2 { aes''' bes''' aes'''] } | % m.7
  \tuplet 3/2 { ees'''16[ g''' bes''' } \tuplet 3/2 { ees'''' g''' f''''] }
  \tuplet 3/2 { ees''''16[ des''''! bes''' } \tuplet 3/2 { g''' ees''' des'''] } | % m.8

  % Page 27, System 4 (m.9-11)
  \tuplet 3/2 { c'''16[ ees''' c''' } \tuplet 3/2 { ees''' c'''' ees'''] }
  \tuplet 3/2 { d'''!16[ b'''! c''' } \tuplet 3/2 { ees''' c'''' ees'''] } | % m.9
  \tuplet 3/2 { c'''16[ a'''! c''' } \tuplet 3/2 { ees''' ges''' ees'''] }
  \tuplet 3/2 { des'''!16[ c'''' c''' } \tuplet 3/2 { ees''' bes''' ees'''] } | % m.10
  \tuplet 3/2 { c'''16[ aes'''! bes'' } \tuplet 3/2 { des''' g''' des'''] }
  \tuplet 3/2 { aes''16[ f''' aes'' } \tuplet 3/2 { des''' ees''' des'''] } | % m.11

  % Page 27, System 5 (m.12-14)
  \tuplet 3/2 { bes''16[ f''' bes'' } \tuplet 3/2 { des''' ees''' des'''] }
  \tuplet 3/2 { ees''16[ c''' ees'' } \tuplet 3/2 { aes'' bes'' aes''] } | % m.12
  \tuplet 3/2 { ees''16[ bes'' ees'' } \tuplet 3/2 { ges''! aes'' ges''] }
  \tuplet 3/2 { ees''16[ bes'' ees'' } \tuplet 3/2 { ges'' aes'' ges''] } | % m.13
  \tuplet 3/2 { f''16[ aes''' f'' } \tuplet 3/2 { des''' f''' des'''] }
  \tuplet 3/2 { f''16[ des''' f'' } \tuplet 3/2 { des'' bes'' des''] } | % m.14

  % Page 28, System 1 (m.15-17)
  \ottava #0
  \tuplet 3/2 { c''16[ aes'' c'' } \tuplet 3/2 { ees'' g'' ees''] }
  \tuplet 3/2 { g''16[ ees''' g'' } \tuplet 3/2 { bes'' des''' bes''] } | % m.15
  \tuplet 3/2 { c'''16[ f''' ees''' } \tuplet 3/2 { c''' aes'' ees'''] }
  \tuplet 3/2 { c'''16[ aes'' ees'' } \tuplet 3/2 { c'' aes' ees''] } | % m.16
  \tuplet 3/2 { d'!16\p[ bes' d' } \tuplet 3/2 { aes' bes' aes'] }
  \tuplet 3/2 { f'16[ ees'' f' } \tuplet 3/2 { bes' d''! bes'] } | % m.17

  % Page 28, System 2 (m.18-20)
  \tuplet 3/2 { g'16[ f'' g' } \tuplet 3/2 { bes' ees'' bes'] }
  \tuplet 3/2 { bes'16[ aes'' bes' } \tuplet 3/2 { ees'' g'' ees''] } | % m.18
  \tuplet 3/2 { d''!16_\markup { \italic "cresc." }[ c''' d'' } \tuplet 3/2 { aes'' bes'' aes''] }
  \tuplet 3/2 { aes''16[ g''' aes'' } \tuplet 3/2 { bes'' f''' bes''] } | % m.19
  \tuplet 3/2 { g''16[ f''' g'' } \tuplet 3/2 { bes'' ees''' bes''] }
  \tuplet 3/2 { f''16[ d'''! f'' } \tuplet 3/2 { g'' c''' g''] } | % m.20

  % Page 28, System 3 (m.21-23)
  \tuplet 3/2 { d''!16[ bes'' d'' } \tuplet 3/2 { aes'' bes'' aes''] }
  \tuplet 3/2 { f''16[ ees''' f'' } \tuplet 3/2 { bes'' d'''! bes''] } | % m.21
  \tuplet 3/2 { g''16[ f''' g'' } \tuplet 3/2 { bes'' ees''' bes''] }
  \tuplet 3/2 { bes''16[ aes''' bes'' } \tuplet 3/2 { ees''' g''' ees'''] } | % m.22
  \ottava #1
  \tuplet 3/2 { d'''!16\f[ bes''' d''' } \tuplet 3/2 { aes''' bes''' aes'''] }
  \tuplet 3/2 { f'''16[ ees'''' f''' } \tuplet 3/2 { bes''' d''''! bes'''] } | % m.23

  % Page 28, System 4 (m.24-26)
  \tuplet 3/2 { g'''16[ f'''' g''' } \tuplet 3/2 { bes''' ees'''' bes'''] }
  \tuplet 3/2 { ees'''16[ f'''' ees''' } \tuplet 3/2 { a'''! c'''' a'''] } | % m.24
  \tuplet 3/2 { ees'''16[ ees'''' ees''' } \tuplet 3/2 { bes''' des'''' bes'''] }
  \tuplet 3/2 { des'''16[ ees'''' des''' } \tuplet 3/2 { g''' bes''' g'''] } | % m.25
  \tuplet 3/2 { c'''16[ des'''' c''' } \tuplet 3/2 { aes''' c'''' aes'''] }
  \tuplet 3/2 { aes''16[ des'''' aes'' } \tuplet 3/2 { f''' aes''' f'''] } | % m.26

  % Page 28, System 5 (m.27-30)
  \tuplet 3/2 { des'''16[ c'''' des''' } \tuplet 3/2 { g''' bes''' g'''] }
  \tuplet 3/2 { c'''16[ bes''' c''' } \tuplet 3/2 { ees''' aes''' ees'''] } | % m.27
  \tuplet 3/2 { bes''16[ aes''' bes'' } \tuplet 3/2 { ees''' g''' ees'''] }
  \tuplet 3/2 { aes''16[ g''' aes'' } \tuplet 3/2 { ces''' f''' ces'''] } | % m.28
  \tuplet 3/2 { g''16[ f''' g'' } \tuplet 3/2 { bes'' ees''' bes''] }
  \tuplet 3/2 { f''16[ ees''' f'' } \tuplet 3/2 { ces''' d'''! ces'''] } | % m.29
  \tuplet 3/2 { g''16[ f''' g'' } \tuplet 3/2 { bes'' ees''' bes''] }
  \tuplet 3/2 { g''16[ f''' g'' } \tuplet 3/2 { bes'' ees''' bes''] } | % m.30

  % Page 29, System 1 (m.31-34)
  \tuplet 3/2 { aes''16[ f''' aes'' } \tuplet 3/2 { c''' ees''' c'''] }
  \tuplet 3/2 { g''16[ f''' g'' } \tuplet 3/2 { des''' ees''' des'''] } | % m.31
  \tuplet 3/2 { c'''16\p[ ees''' c''' } \tuplet 3/2 { ees''' c'''' ees'''] }
  \tuplet 3/2 { d'''!16[ b'''! c''' } \tuplet 3/2 { ees''' c'''' ees'''] } | % m.32
  \tuplet 3/2 { c'''16[ a'''! c''' } \tuplet 3/2 { ees''' ges''' ees'''] }
  \tuplet 3/2 { des'''!16[ c'''' c''' } \tuplet 3/2 { ees''' bes''' ees'''] } | % m.33
  \tuplet 3/2 { c'''16[ aes'''! bes'' } \tuplet 3/2 { des''' g''' des'''] }
  \tuplet 3/2 { aes''16[ f''' aes'' } \tuplet 3/2 { des''' ees''' des'''] } | % m.34

  % Page 29, System 2 (m.35-38)
  \tuplet 3/2 { bes''16[ f''' bes'' } \tuplet 3/2 { des''' ees''' des'''] }
  \tuplet 3/2 { ees''16[ c''' ees'' } \tuplet 3/2 { aes'' bes'' aes''] } | % m.35
  \tuplet 3/2 { e''!16_\markup { \italic "cresc." }[ c''' e'' } \tuplet 3/2 { bes'' c''' bes''] }
  \tuplet 3/2 { g''16[ f''' g'' } \tuplet 3/2 { c''' e'''! c'''] } | % m.36
  \tuplet 3/2 { aes''16[ g''' aes'' } \tuplet 3/2 { c''' f''' c'''] }
  \tuplet 3/2 { c'''16[ bes''' c''' } \tuplet 3/2 { f''' aes''' f'''] } | % m.37
  \tuplet 3/2 { aes''16[ g''' aes'' } \tuplet 3/2 { d'''! f''' d'''] }
  \tuplet 3/2 { d'''16[ c'''' d''' } \tuplet 3/2 { f''' bes''' f'''] } | % m.38

  % Page 29, System 3 (m.39-42)
  \tuplet 3/2 { g''16[ f''' g'' } \tuplet 3/2 { bes'' ees''' bes''] }
  \tuplet 3/2 { des'''!16[ ees''' des''' } \tuplet 3/2 { bes'' ees''' bes''] } | % m.39
  \tuplet 3/2 { c'''16\f[ ees''' c''' } \tuplet 3/2 { ees''' c'''' ees'''] }
  \tuplet 3/2 { f'''16[ des'''' f''' } \tuplet 3/2 { ees''' c'''' ees'''] } | % m.40
  \tuplet 3/2 { c'''16[ a'''! c''' } \tuplet 3/2 { ees''' ges''' ees'''] }
  \tuplet 3/2 { des'''16[ c'''' c''' } \tuplet 3/2 { ees''' bes''' ees'''] } | % m.41
  \tuplet 3/2 { c'''16[ aes'''! bes'' } \tuplet 3/2 { des''' g''' des'''] }
  \tuplet 3/2 { aes''16[ f''' aes'' } \tuplet 3/2 { des''' ees''' des'''] } | % m.42

  % Page 29, System 4 (m.43-46)
  \ottava #0
  \tuplet 3/2 { aes''16[ f''' aes'' } \tuplet 3/2 { c''' ees''' c'''] }
  \tuplet 3/2 { ees''16[ des''' ees'' } \tuplet 3/2 { aes'' c''' aes''] } | % m.43
  \tuplet 3/2 { des''16[ bes'' des'' } \tuplet 3/2 { f'' a''! f''] }
  \tuplet 3/2 { a''16[ ges''' a'' } \tuplet 3/2 { c''' f''' c'''] } | % m.44
  \tuplet 3/2 { f''16[ ees''' f'' } \tuplet 3/2 { bes'' des''' bes''] }
  \tuplet 3/2 { des''16[ c''' des'' } \tuplet 3/2 { f'' bes'' f''] } | % m.45
  \tuplet 3/2 { ees''16[ ees''' ees'' } \tuplet 3/2 { aes'' c''' aes''] }
  \tuplet 3/2 { c''16[ c''' c'' } \tuplet 3/2 { ees'' aes'' ees''] } | % m.46

  % Page 29, System 5 (m.47-50)
  \tuplet 3/2 { des''16[ des''' des'' } \tuplet 3/2 { g'' bes'' g''] }
  \tuplet 3/2 { bes'16[ bes'' bes' } \tuplet 3/2 { ees'' g'' ees''] } | % m.47
  \tuplet 3/2 { c''16(\p_\markup { \italic "dolce." }[ aes'' c'' } \tuplet 3/2 { aes' ees'' aes'] }
  \tuplet 3/2 { ees'16[ c'' ees' } \tuplet 3/2 { aes' ees'' aes'] } | % m.48
  \tuplet 3/2 { g'16[ f'' g' } \tuplet 3/2 { des'' ees'' des''] }
  \tuplet 3/2 { bes'16[ aes'' bes' } \tuplet 3/2 { ees'' g'' ees'']) } | % m.49
  \tuplet 3/2 { c''16([ aes'' c'' } \tuplet 3/2 { aes' ees'' aes'] }
  \tuplet 3/2 { ees'16[ c'' ees' } \tuplet 3/2 { aes' ees'' aes'] } | % m.50

  % Page 30, System 1 (m.51-54)
  \tuplet 3/2 { g'16[ f'' g' } \tuplet 3/2 { des'' ees'' des''] }
  \tuplet 3/2 { bes'16[ aes'' bes' } \tuplet 3/2 { ees'' g'' ees'']) } | % m.51
  \tuplet 3/2 { c''16_\markup { \italic "cresc." }[ aes'' c'' } \tuplet 3/2 { aes' ees'' aes'] }
  \tuplet 3/2 { ees'16[ c'' ees' } \tuplet 3/2 { aes' ees'' aes'] } | % m.52
  \tuplet 3/2 { a'!16[ ges'' a' } \tuplet 3/2 { ees'' f'' ees''] }
  \tuplet 3/2 { c''16[ bes'' c'' } \tuplet 3/2 { ees'' a''! ees''] } | % m.53
  \tuplet 3/2 { des''16\p[ c''' des'' } \tuplet 3/2 { f'' bes'' f''] }
  \tuplet 3/2 { c''16[ c''' c'' } \tuplet 3/2 { ees'' aes'' ees''] } | % m.54

  % Page 30, System 2 (m.55-58)
  \tuplet 3/2 { c''16[ c''' c'' } \tuplet 3/2 { ees'' aes'' ees''] }
  \tuplet 3/2 { bes'16[ bes'' bes' } \tuplet 3/2 { ees'' g'' ees''] } | % m.55
  \ottava #1
  \tuplet 3/2 { c'''16_\markup { \italic "leggiermente." }[ aes''' c''' } \tuplet 3/2 { ees''' c'''' ees'''] }
  \tuplet 3/2 { c'''16[ aes''' c''' } \tuplet 3/2 { aes'' ees''' aes''] } | % m.56
  \tuplet 3/2 { g''16[ f''' g'' } \tuplet 3/2 { des''' ees''' des'''] }
  \tuplet 3/2 { bes''16[ des'''' bes'' } \tuplet 3/2 { des''' g''' des'''] } | % m.57
  \tuplet 3/2 { c'''16[ aes''' c''' } \tuplet 3/2 { ees''' c'''' ees'''] }
  \tuplet 3/2 { c'''16[ aes''' c''' } \tuplet 3/2 { aes'' ees''' aes''] } | % m.58

  % Page 30, System 3 (m.59-62)
  \tuplet 3/2 { g''16[ f''' g'' } \tuplet 3/2 { des''' ees''' des'''] }
  \tuplet 3/2 { bes''16[ des'''' bes'' } \tuplet 3/2 { des''' g''' des'''] } | % m.59
  \tuplet 3/2 { c'''16_\markup { \italic "cresc." }[ aes''' c''' } \tuplet 3/2 { ees''' c'''' ees'''] }
  \tuplet 3/2 { c'''16[ aes''' c''' } \tuplet 3/2 { ges'''! ees'''' ges'''] } | % m.60
  \tuplet 3/2 { f'''16[ des'''' f''' } \tuplet 3/2 { ees''' c'''' ees'''] }
  \tuplet 3/2 { des'''16[ bes''' des''' } \tuplet 3/2 { c''' a'''! c'''] } | % m.61
  \tuplet 3/2 { ees'''16\p[ c'''' ees''' } \tuplet 3/2 { des''' bes''' des'''] }
  \tuplet 3/2 { bes''16[ f''' bes'' } \tuplet 3/2 { f'' des''' f''] } | % m.62

  % Page 30, System 4 (m.63-65)
  \ottava #0
  \tuplet 3/2 { g''16[ ees''' g'' } \tuplet 3/2 { f'' des''' f''] }
  \tuplet 3/2 { ees''16[ bes'' ees'' } \tuplet 3/2 { f'' g'' f''] } | % m.63
  \tuplet 3/2 { c''16([ aes'' c'' } \tuplet 3/2 { aes' ees'' aes'] }
  \tuplet 3/2 { ees'16[ c'' ees' } \tuplet 3/2 { aes' ees'' aes'] } | % m.64
  \tuplet 3/2 { c'16_\markup { \italic "dimin." }[ aes' c' } \tuplet 3/2 { ees' c'' ees'] }
  \tuplet 3/2 { aes16[ ees' aes } \tuplet 3/2 { c' aes' c'] } | % m.65

  % Page 30, System 5 (m.66-70)
  \clef bass
  \tuplet 3/2 { ees16[ c' ees } \tuplet 3/2 { aes ees' aes] }
  \tuplet 3/2 { c16[ aes c } \tuplet 3/2 { ees c' ees] } | % m.66
  \tuplet 3/2 { aes,16[ ees aes, } \tuplet 3/2 { c aes c] }
  \tuplet 3/2 { ees,16[ c ees, } \tuplet 3/2 { aes, ees aes,] } | % m.67
  aes,8) r8 \clef treble <c' ees' aes' c''>8\ff r8 | % m.68
  <c'' ees'' aes'' c'''>8 r8 \ottava #1 <c''' ees''' aes''' c''''>8 \ottava #0 r8 | % m.69
  s2 \bar "|." | % m.70
}

lower = {
  \clef bass
  \key aes \major
  \time 2/4

  % Page 27, System 1 (pickup m.0, m.1-2)
  \partial 4
  r4 | % m.0
  aes,8(\sustainOn ees aes c') | % m.1
  ees,8-.\sustainOff( ees g! des') | % m.2

  % Page 27, System 2 (m.3-5)
  ees,8-.( ees bes des') | % m.3
  aes,8( ees aes c') | % m.4
  bes,8( f bes d'!) | % m.5

  % Page 27, System 3 (m.6-8)
  bes,8( g bes ees') | % m.6
  bes,8-.\sustainOn <f bes d'!>8-. bes,8-. <f bes d'>8-. | % m.7
  <ees g bes ees'>8\sustainOff r8 r4 | % m.8

  % Page 27, System 4 (m.9-11)
  aes,8(\sustainOn ees aes c') | % m.9
  ees,8(\sustainOff\sustainOn ees g! des') | % m.10
  ees,8(\sustainOff ees bes des') | % m.11

  % Page 27, System 5 (m.12-14)
  aes,8( ees aes c') | % m.12
  des,8-.( bes, ees aes) | % m.13
  des,8-.( des f aes) | % m.14

  % Page 28, System 1 (m.15-17)
  ees,8-.\sustainOn <ees bes des'>8-. ees,8-. <ees bes des'>8-. | % m.15
  <aes, c ees aes>8\sustainOff r8 r4 | % m.16
  << { << { s8 f8( <aes bes>4) } \\ { <bes,, bes,>8 f4. } >> } { s8\sustainOn s4 s8\sustainOff } >> | % m.17

  % Page 28, System 2 (m.18-20)
  << { << { s8 ees8( <g bes>4) } \\ { <bes,, bes,>8 ees4. } >> } { s8\sustainOn s4 s8\sustainOff } >> | % m.18
  bes,8-. <f aes d'!>8-. bes,8-. <f aes d'>8-. | % m.19
  bes,8-. <g bes ees'>8-. bes,8-. <g bes ees'>8-. | % m.20

  % Page 28, System 3 (m.21-23)
  << { << { s8 \clef treble f'8( <aes' bes'>4) \clef bass } \\ { <bes, bes>8 f'4. } >> } { s8\sustainOn s4 s8\sustainOff } >> | % m.21
  << { << { s8 \clef treble ees'8( <g' bes'>4) } \\ { <bes, bes>8 ees'4. } >> } { s8\sustainOn s4 s8\sustainOff } >> | % m.22
  bes8-. <f' aes' bes' d''!>8-. bes8-. <f' aes' bes' d''>8-. | % m.23

  % Page 28, System 4-5 (m.24-30)
  << {
    s4 c''4 | % m.24
    des''!4 bes'4 | % m.25
    c''4 aes'4 | % m.26
    bes'4 c''4 | % m.27
    des''4 d''!4 | % m.28
    ees''4 ces''4 | % m.29
    bes'4
  } \\ {
    \oneVoice <ees' g' bes' ees''>4\sf\> \voiceTwo a'!8(\p_\markup { \italic "dolce." } f'8 | % m.24
    bes'8 f'8 g'8 ees'8 | % m.25
    aes'8 ees'8 f'8 des'8 | % m.26
    g'8 ees'8 aes'8 ees'8 | % m.27
    bes'8 ees'8 ces''8 ees'8 | % m.28
    bes'8 ees'8 aes'8 ees'8 | % m.29
    g'8 ees'8)
  } >>
  des'!8 <g' bes'>8 | % m.30

  % Page 29, System 1 (m.31-34)
  c'8 <aes' c''>8 bes8 <ees' g'>8 \clef bass | % m.31
  aes,8( ees aes c') | % m.32
  ees,8( ees g! des') | % m.33
  ees,8( ees bes des') | % m.34

  % Page 29, System 2 (m.35-38)
  aes,8( ees aes c') | % m.35
  c,8( c g bes) | % m.36
  f,8( c f aes) | % m.37
  bes,8( f bes d'!) | % m.38

  % Page 29, System 3 (m.39-42)
  << { ees2 } \\ { ees8( g bes ees') } >> | % m.39
  aes,8 ees8([ <aes ees'>8 ees8]) | % m.40
  ees,8 ees8([ <g! ees'>8 ees8]) | % m.41
  des,8 des8([ <ees g bes>8 des8]) | % m.42

  % Page 29, System 4 (m.43-46)
  c,8 c8([ <ees aes>8 c8]) | % m.43
  <f, f>8 f8([ <c' ees'>8 f8]) | % m.44
  <bes, bes>8 f8([ <bes des'>8 f8]) | % m.45
  <ees, ees>8 ees8([ <aes c' ees'>8 ees8]) | % m.46

  % Page 29, System 5 (m.47-50)
  <ees, ees>8 ees8([ <bes des' ees'>8 ees8]) | % m.47
  <aes, aes>8 ees8[( <aes c'>8)] r8 | % m.48
  <ees, ees>8 ees8[( <bes des' ees'>8)] r8 | % m.49
  <aes, aes>8 ees8[( <aes c'>8)] r8 | % m.50

  % Page 30, System 1 (m.51-54)
  <ees, ees>8 ees8[( <bes des' ees'>8)] r8 | % m.51
  aes,8 ees8[( <aes c'>8)] r8 | % m.52
  f,8 ees8[( <c' ees' f'>8)] r8 | % m.53
  bes,8-. <f bes des'>8-. ees,8-. <c ees aes>8-. | % m.54

  % Page 30, System 2 (m.55-58)
  ees,8-. <ees aes c'>8-. ees,8-. <ees bes des'>8-. | % m.55
  aes,8-. <aes c'>8-.[ ees8-. <aes c'>8-.] | % m.56
  ees,8-.\sustainOn <bes des'>8-.[ ees8-. <bes des'>8-.] | % m.57
  aes,8-.\sustainOff <aes c'>8-.[ ees8-. <aes c'>8-.] | % m.58

  % Page 30, System 3 (m.59-62)
  ees,8-.\sustainOn <bes des'>8-.[ ees8-. <bes des'>8-.] | % m.59
  aes,8\sustainOff <aes c'>8[ ees8-. <aes c'>8-.] | % m.60
  des,8-.\sustainOn <bes des' ees'>8-.[ ees8-. <bes des' ees'>8-.] | % m.61
  bes,8-.\sustainOff <bes des'>8-.[ f8-. <bes des'>8-.] | % m.62

  % Page 30, System 4 (m.63-65)
  ees,8-.\sustainOn <bes des' ees'>8-.[ ees8-. <bes des' ees'>8-.] | % m.63
  aes,8\sustainOff r8 <ees aes c'>8 r8 | % m.64
  aes,8 r8 <c ees>8 r8 | % m.65

  % Page 30, System 5 (m.66-70)
  aes,,8 r8 <ees, aes,>8 r8 | % m.66
  aes,,8 r8 aes,,8 r8 | % m.67
  aes,,8 r8 <aes, ees aes>8 r8 \clef treble | % m.68
  <aes c' ees' aes'>8 r8 <aes' c'' ees'' aes''>8 r8 \clef bass | % m.69
  <aes,, ees, aes, c ees aes>2\fermata \bar "|." | % m.70
}

\score {
  \new PianoStaff <<
    \new Staff = "upper" \upper
    \new Staff = "lower" \lower
  >>
  \layout {}
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "upper" \upper
      \new Staff = "lower" \lower
    >>
  }
  \midi {
    \tempo 4 = 110
  }
}
