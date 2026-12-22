\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 47"
  subtitle = "Delicate and distinct Touch in broken Chords"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key ges \major
  \time 2/4
  \tempo "Molto allegro" 4 = 92

  % Page 43 (b6_p17), System 1 (m. 1-2)
  r32 ges''32(\p bes'' des''' ges''' bes'' des''' ges'' r32 ees'' ges'' ces''' ees''' ges'' ces''' ees'' | % m.1
  r32 des'' ges'' bes'' des''' ges'' bes'' des'' r32 ces'' ees'' aes'' ces''' ees'' aes'' ces'') | % m.2

  % System 2 (m. 3-5)
  r32 bes'32( des'' f'' bes'' des'' f'' bes' r32 aes' des'' f'' aes'' des'' f'' aes' | % m.3
  r32 ges' bes' des'' ges'' bes' des'' ges' r32 f' aes' des'' f'' aes' des'' f') | % m.4
  r32 aes'32(\rfz d''! f'' bes'' d'' f'' aes' r32 aes' d'' f'' aes'' d'' f'' aes') | % m.5

  % System 3 (m. 6-8)
  r32 aes'32(_\markup { \italic "dim." } bes' ees'' aes'' bes' ees'' aes' r32 ges' bes' ees'' ges'' bes' ees'' ges') | % m.6
  r32 f'32(\p aes' des''! f'' aes' des'' f' r32 ees' aes' c''! ees'' aes' c'' ees' | % m.7
  r32 des' f' aes' des'' f' aes' des' r32\< des'' f'' aes'' des''' f'' aes'' des''\!) | % m.8

  % System 4 (m. 9-11)
  r32 ges''32(\f bes'' des''' ges''' bes'' des''' ges'' r32 ees'' ges'' ces''' ees''' ges'' ces''' ees'' | % m.9
  r32 des'' ges'' bes'' des''' ges'' bes'' des'' r32 ces'' ees'' aes'' ces''' ees'' aes'' ces'') | % m.10
  r32 bes'32( des'' f'' bes'' des'' f'' bes' r32 aes' des'' f'' aes'' des'' f'' aes' | % m.11

  % System 5 (m. 12-14)
  r32\> ges' bes' des'' ges'' bes' des'' ges' r32 f' aes' des'' f'' aes' des'' f'\!) | % m.12
  r32 ees'32(\p ges' ces'' ees'' ges' ces'' ees' r32_\markup { \italic "cresc." } ees' g'! bes' des'' g' bes' ees') | % m.13
  r32 ees''32(\fz\> aes'' ces''' ees''' aes'' ces''' ees'' r32 ces'' ees'' aes'' ces''' ees'' aes'' ces''\!) | % m.14

  % System 6 (m. 15-17)
  r32 bes'32(\p des'' ges''! bes'' des'' ges'' bes' r32 aes' des'' f'' aes'' des'' f'' aes') | % m.15
  r32 ges'32( bes' des'' ges'' bes' des'' ges' r32 bes' des'' ges'' bes'' des'' ges'' bes') | % m.16
  r32 bes'32(_\markup { \italic "dolce." } des'' ges'' bes'' des'' ges'' bes' r32 ges'' bes'' des''' ges''' bes'' des''' ges'' | % m.17

  % Page 44 (b6_p18), System 1 (m. 18-20)
  r32 aes'' d'''! f''' bes''' d''' f''' aes'' r32 aes'' d''' f''' aes''' d''' f''' aes'') | % m.18
  r32 aes'32( d''! f'' bes'' d'' f'' aes' r32 aes'' d'''! f''' bes''' d''' f''' aes'' | % m.19
  r32 ges'' bes'' ees''' ges''' bes'' ees''' ges'' r32 ees'' ges'' bes'' ees''' ges'' bes'' ees'') | % m.20

  % System 2 (m. 21-23)
  \ottava #1
  r32 f'''32(_\markup { \italic "cresc." } a'''! c''''! f'''' a''' c'''' f''' r32 ees''' a''' c'''' ees'''' a''' c'''' ees''' | % m.21
  r32 des''' f''' bes''' des'''' f''' bes''' des''' r32 bes'' des''' fes''' bes''' des''' fes''' bes'') | % m.22
  r32 aes''32(_\markup { \italic "dim." } des''' f'''! aes''' des''' f''' aes'' \ottava #0 r32 c''! ees'' ges'' c'''! ees'' ges'' c'') | % m.23

  % System 3 (m. 24-26)
  <<
    { \voiceOne s8 des'''8([ c'''!8 bes''8] }
    \new Voice { \voiceTwo r32\p_\markup { \italic "dolce." } des'' f'' aes'' des''' f'' aes'' des'' c'''! f'' aes'' c''! bes'' des'' f'' bes' }
  >> | % m.24
  <<
    { \voiceOne aes''8[ ges''8 ges''8 ges''8]) }
    \new Voice { \voiceTwo aes''32 ees'' f'' bes' ges'' ees'' f'' aes' ges'' ees'' f'' aes' ges'' ees'' f'' aes' }
  >> | % m.25
  <<
    { \voiceOne s8 des'''8([ c'''!8 bes''8] }
    \new Voice { \voiceTwo r32 des'' f'' aes'' des''' f'' aes'' des'' c'''! f'' aes'' c''! bes'' des'' f'' bes' }
  >> | % m.26

  % System 4 (m. 27-29)
  <<
    { \voiceOne aes''8[ ges''8 ges''8 ges''8]) }
    \new Voice { \voiceTwo aes''32 ees'' f'' bes' ges'' ees'' f'' aes' ges'' ees'' f'' aes' ges'' ees'' f'' aes' }
  >> | % m.27
  <<
    { \voiceOne s8 f'''8 s8 aes'''8 }
    \new Voice { \voiceTwo r32(_\markup { \italic "cresc." } f'' aes'' des''' f''' aes'' des''' f'' r32 aes'' ces'''! f''' aes''' ces''' f''' aes'') }
  >> | % m.28
  <<
    { \voiceOne s8 g'''!8 s8 ges'''!8 }
    \new Voice { \voiceTwo r32( g''! bes'' des'''! g'''! bes'' des''' g'' r32 ges''! c'''! ees''' ges'''! c''' ees''' ges'') }
  >> | % m.29

  % System 5 (m. 30-32)
  <<
    { \voiceOne s8 aes'''8 s8 ges'''8 }
    \new Voice { \voiceTwo r32( aes'' des''' f''' aes''' des''' f''' aes'' r32_\markup { \italic "dim." } ges'' bes'' des''' ges''' bes'' des''' ges'') }
  >> | % m.30
  <<
    { \voiceOne s8 f'''8 s8 c'''!8 }
    \new Voice { \voiceTwo r32( f'' aes'' des''' f''' aes'' des''' f'' r32 c''! ges'' aes'' c'''! ges'' aes'' c'') }
  >> | % m.31
  <<
    { \voiceOne s8 des'''8([ c'''!8 bes''8] }
    \new Voice { \voiceTwo r32\p des'' f'' aes'' des''' f'' aes'' des'' c'''! f'' aes'' c''! bes'' des'' f'' bes' }
  >> | % m.32

  % System 6 (m. 33-35)
  <<
    { \voiceOne aes''8[ ges''8 ges''8 ges''8]) }
    \new Voice { \voiceTwo aes''32 ees'' f'' bes' ges'' ees'' f'' aes' ges'' ees'' f'' aes' ges'' ees'' f'' aes' }
  >> | % m.33
  <<
    { \voiceOne s8 des'''8([ c'''!8 bes''8] }
    \new Voice { \voiceTwo r32 des'' f'' aes'' des''' f'' aes'' des'' c'''! f'' aes'' c''! bes'' des'' f'' bes' }
  >> | % m.34
  <<
    { \voiceOne aes''8[ ges''8 ges''8 ges''8]) }
    \new Voice { \voiceTwo aes''32 ees'' f'' bes' ges'' ees'' f'' aes' ges'' ees'' f'' aes' ges'' ees'' f'' aes' }
  >> | % m.35

  % Page 45 (b6_p19), System 1 (m. 36-38)
  <<
    { \voiceOne s8 f'''8 s8 aes'''8 }
    \new Voice { \voiceTwo r32(_\markup { \italic "cresc." } f'' aes'' des''' f''' aes'' des''' f'' r32 aes'' ces'''! f''' aes''' ces''' f''' aes'') }
  >> | % m.36
  <<
    { \voiceOne s8 g'''!8 s8 ges'''!8 }
    \new Voice { \voiceTwo r32( g''! bes'' des'''! g'''! bes'' des''' g'' r32 ges''! c'''! ees''' ges'''! c''' ees''' ges'') }
  >> | % m.37
  <<
    { \voiceOne s8 aes'''8 s8 ges'''8 }
    \new Voice { \voiceTwo r32( aes'' des''' f''' aes''' des''' f''' aes'' r32_\markup { \italic "dim." } ges'' bes'' des''' ges''' bes'' des''' ges'') }
  >> | % m.38

  % System 2 (m. 39-41)
  <<
    { \voiceOne s8 f'''8 s8 c'''!8 }
    \new Voice { \voiceTwo r32( f'' aes'' des''' f''' aes'' des''' f'' r32 c''! ges'' aes'' c'''! ges'' aes'' c'') }
  >> | % m.39
  <<
    { \voiceOne des'''8 des'''8 des'''8 des'''8 }
    \new Voice { \voiceTwo des'''32\p[ f'' aes'' des''] des'''32[ f'' aes'' des''] des'''32[ f'' aes'' des''] des'''32[ f'' aes'' des''] }
  >> | % m.40
  <<
    { \voiceOne des'''8 des'''8 des'''8 des'''8 }
    \new Voice { \voiceTwo des'''32[ f'' a''! des''] des'''32[ f'' a'' des''] des'''32[_\markup { \italic "cresc." } f'' a'' des''] des'''32[ f'' a'' des''] }
  >> | % m.41

  % System 3 (m. 42-44)
  <<
    { \voiceOne des'''8 des'''8 des'''8 des'''8 }
    \new Voice { \voiceTwo des'''32[ ges'' bes'' des''] des'''32[ ges'' bes'' des''] des'''32[ ges'' bes'' des''] des'''32[ ges'' bes'' des''] }
  >> | % m.42
  <<
    { \voiceOne des'''8 des'''8 des'''8 des'''8 }
    \new Voice { \voiceTwo des'''32[ g''! bes'' des''] des'''32[ g'' bes'' des''] des'''32[ g'' bes'' des''] des'''32[ g'' bes'' des''] }
  >> | % m.43
  <<
    { \voiceOne des'''8 des'''8 des'''8 des'''8 }
    \new Voice { \voiceTwo des'''32[\f aes'' ces'''! des''] des'''32[ aes'' ces''' des''] des'''32[ aes'' ces''' des''] des'''32[ aes'' ces''' des''] }
  >> | % m.44

  % System 4 (m. 45-47)
  <<
    { \voiceOne des'''8 des'''8 ces'''!8 ces'''8 }
    \new Voice { \voiceTwo des'''32[_\markup { \italic "dim." } f'' aes'' des''] des'''32[ f'' aes'' des''] ces'''!32[ f'' aes'' ces''!] ces'''32[ f'' aes'' ces''] }
  >> | % m.45
  <<
    { \voiceOne c'''!8 c'''8 des'''8 des'''8 }
    \new Voice { \voiceTwo c'''!32[\p f'' aes'' c''!] c'''32[ f'' aes'' c''] des'''32[ f'' aes'' des''] des'''32[ f'' aes'' des''] }
  >> \oneVoice | % m.46
  des'''32[ ees''' des''' ces'''] des'''32[ ees''' f''' ges'''] aes'''32[ ges''' f''' ees'''] des'''32[ ces''' bes'' aes''] | % m.47

  % System 5 (m. 48-50) — Recapitulation
  r32 ges''32(\p bes'' des''' ges''' bes'' des''' ges'' r32 ees'' ges'' ces''' ees''' ges'' ces''' ees'' | % m.48
  r32 des'' ges'' bes'' des''' ges'' bes'' des'' r32 ces'' ees'' aes'' ces''' ees'' aes'' ces'') | % m.49
  r32 bes'32( des'' f'' bes'' des'' f'' bes' r32 aes' des'' f'' aes'' des'' f'' aes' | % m.50

  % System 6 (m. 51-53)
  r32 ges' bes' des'' ges'' bes' des'' ges' r32 f' aes' des'' f'' aes' des'' f') | % m.51
  r32 aes'32(\rfz d''! f'' bes'' d'' f'' aes' r32 aes' d'' f'' aes'' d'' f'' aes') | % m.52
  r32 aes'32(_\markup { \italic "dim." } bes' ees'' aes'' bes' ees'' aes' r32 ges' bes' ees'' ges'' bes' ees'' ges') | % m.53

  % Page 46 (b6_p20), System 1 (m. 54-56)
  r32 f'32(\p aes' des''! f'' aes' des'' f' r32 ees' aes' c''! ees'' aes' c'' ees' | % m.54
  r32 des' f' aes' des'' f' aes' des' r32\< des'' f'' aes'' des''' f'' aes'' des''\!) | % m.55
  r32 ges''32(\f bes'' des''' ges'''-> bes'' des''' ges'' r32 ees'' ges'' ces''' ees'''-> ges'' ces''' ees'' | % m.56

  % System 2 (m. 57-59)
  r32 des'' ges'' bes'' des'''-> ges'' bes'' des'' r32 ces'' ees'' aes'' ces'''-> ees'' aes'' ces'') | % m.57
  r32 bes'32( des'' f'' bes''-> des'' f'' bes' r32 aes' des'' f'' aes''-> des'' f'' aes' | % m.58
  r32\> ges' bes' des'' ges'' bes' des'' ges' r32 f' aes' des'' f'' aes' des'' f'\!) | % m.59

  % System 3 (m. 60-62)
  r32 ees'32(\p ges' ces'' ees'' ges' ces'' ees' r32_\markup { \italic "cresc." } ees' g'! bes' des'' g' bes' ees') | % m.60
  r32 ees''32(\fz\> aes'' ces''' ees''' aes'' ces''' ees'' r32 ces'' ees'' aes'' ces''' ees'' aes'' ces''\!) | % m.61
  <<
    { \voiceOne s8 ges''8([ ges''8 ges''8)] }
    \new Voice { \voiceTwo r32\p ges' bes' des'' ges'' bes' des'' ges' ges'' bes' des'' ges' ges'' bes' des'' ges' }
  >> | % m.62

  % System 4 (m. 63-65)
  <<
    { \voiceOne s8 beses''8 s8 aes''8 }
    \new Voice { \voiceTwo r32( beses' c''! ees'' beses'' c'' ees'' beses' r32 aes' ces''! des'' aes'' ces'' des'' aes') }
  >> \oneVoice | % m.63
  r32 ges'32(_\markup { \italic "dolce." } bes' des'' ges'' bes' des'' ges' r32 ees' ges' ces'' ees'' ges' ces'' ees' | % m.64
  r32 des' ges' bes' des'' ges' bes' des' r32 f' aes' ces'' des'' aes' ces'' f') | % m.65

  % System 5 (m. 66-68)
  r32 ges'32( bes' des'' ges'' bes' des'' ges' r32 ees' ges' ces'' ees'' ges' ces'' ees' | % m.66
  r32 des' ges' bes' des'' ges' bes' des' r32 f' aes' ces'' des'' aes' ces'' f') | % m.67
  r32 ges'32(_\markup { \italic "legatissimo e dimin." } bes' des'' ges'' bes' des'' ges' r32 ges' ces'' eeses'' ges'' ces'' eeses'' ges') | % m.68

  % System 6 (m. 69-73)
  r32 ges'32( bes' des'' ges'' bes' des'' ges' r32 ges' ces'' eeses'' ges'' ces'' eeses'' ges') | % m.69
  <<
    { \voiceOne ges''8 ges''8( ges''8 ges''8 | ges''8 ges''8 ges''8 ges''8 }
    \new Voice {
      \voiceTwo
      ges''32[\pp bes' des'' ges'] ges''32[ bes' des'' ges'] ges''32[ bes' des'' ges'] ges''32[ bes' des'' ges'] |
      ges''32[_\markup { \italic "perdendosi." } bes' des'' ges'] ges''32[ bes' des'' ges'] ges''32[ bes' des'' ges'] ges''32[ bes' des'' ges']
    }
  >> \oneVoice | % m.70-71
  ges''8) r8 <des' ges' bes'>8\ppp r8 | % m.72
  <des' ges' bes'>2 \bar "|." | % m.73
}

lower = {
  \clef bass
  \key ges \major
  \time 2/4

  % Page 43 (b6_p17), System 1 (m. 1-2)
  ges8-. \clef treble <bes' des''>8-. ces'8-. <ces'' ees''>8-. | % m.1
  bes8-. <bes' des''>8-. \clef bass aes8-. \clef treble <aes' ces''>8-. | % m.2

  % System 2 (m. 3-5)
  \clef bass bes8-. \clef treble <f' bes'>8-. \clef bass f8-. \clef treble <f' aes'>8-. | % m.3
  \clef bass ges8-.[ <des' ges'>8-.] des8-.[ <aes des'>8-.] | % m.4
  <bes,, bes,>8-. <aes bes d'!>8-.[ f8-. <aes bes d'>8-.] | % m.5

  % System 3 (m. 6-8)
  <ees, ees>8-. <bes ees'>8-.[ ees8-. <bes ees'>8-.] | % m.6
  aes,8-.[ <f aes des'!>8-.] aes,8-.[ <ges aes c'!>8-.] | % m.7
  des,8-. << { \voiceOne f8[( aes8 ces'!8)] } \new Voice { \voiceTwo des4. } >> \oneVoice | % m.8

  % System 4 (m. 9-11)
  <ges, ges>8[ <ges bes des'>8] <ces ces'>8[ <ges ces' ees'>8] | % m.9
  <bes, bes>8[ <ges bes des'>8] <aes, aes>8[ <aes ces' ees'>8] | % m.10
  <bes, bes>8[ <des f bes>8] <f, f>8[ <f aes des'>8] | % m.11

  % System 5 (m. 12-14)
  <ges, ges>8[ <des ges bes>8] <des, des>8[ <des f aes>8] | % m.12
  <ces, ces>8[ <ees ges ces'>8] <ees, ees>8[ <g! bes des' ees'>8] | % m.13
  <aes,, aes,>8 <ees' aes'>8([ ees8 <ees' aes'>8)] | % m.14

  % System 6 (m. 15-17)
  <des, des>8[ <ges! bes des'>8] <des, des>8[ <f ces' des'>8] | % m.15
  <ges, ges>8 <bes des'>8([ ges8 <des' ges'>8)] | % m.16
  ges8-. <des' ges'>8-.[ ges8-. <des' ges'>8-.] | % m.17

  % Page 44 (b6_p18), System 1 (m. 18-20)
  aes8-. <d'! f'>8-.[ f8-. <d' f'>8-.] | % m.18
  bes,8-. <aes d'!>8-.[ f8-. <aes d'>8-.] | % m.19
  ges8-. \clef treble <ees' ges'>8-.[ bes8-. <ees' ges'>8-.] \clef bass | % m.20

  % System 2 (m. 21-23)
  <f, f>8-. \clef treble <ees' f'!>8-.[ c'!8-. <ees' f'>8-.] \clef bass | % m.21
  <f, f>8[ \clef treble <des' f' bes'>8] \clef bass <g,! g!>8[ \clef treble <des' fes' bes'>8] \clef bass | % m.22
  <aes, aes>8[ <aes des' f'!>8] <aes,, aes,>8[ <ges aes ees'>8] | % m.23

  % System 3 (m. 24-26)
  <des, des>8 <des' f'>8([ aes8 <des' f'>8)] | % m.24
  <c,! c!>8 \clef treble <ees' ges'>8([ aes8 <ees' ges'>8)] \clef bass | % m.25
  <des, des>8 <des' f'>8([ aes8 <des' f'>8)] | % m.26

  % System 4 (m. 27-29)
  <c,! c!>8 \clef treble <ees' ges'>8([ aes8 <ees' ges'>8)] \clef bass | % m.27
  <des, des>8[ <aes des' f'>8] <d,! d!>8[ <aes ces'! f'>8] | % m.28
  <ees, ees>8[ <bes des'! ees'>8] <a,! a!>8[ <a c'! ees' ges'>8] | % m.29

  % System 5 (m. 30-32)
  <aes, aes>8[ <aes des' f'>8] <ges, ges>8[ <ges bes des'>8] | % m.30
  <f, f>8[ <aes des' f'>8] <aes,, aes,>8[ <aes ees' ges'>8] | % m.31
  <des, des>8\sustainOn <des' f'>8([ aes8 <des' f'>8)]\sustainOff | % m.32

  % System 6 (m. 33-35)
  <c,! c!>8\sustainOn \clef treble <ees' ges'>8([ aes8 <ees' ges'>8)]\sustainOff \clef bass | % m.33
  <des, des>8\sustainOn <des' f'>8([ aes8 <des' f'>8)]\sustainOff | % m.34
  <c,! c!>8\sustainOn \clef treble <ees' ges'>8([ aes8 <ees' ges'>8)]\sustainOff \clef bass | % m.35

  % Page 45 (b6_p19), System 1 (m. 36-38)
  <des, des>8[ <aes des' f'>8] <d,! d!>8[ <aes ces'! f'>8] | % m.36
  <ees, ees>8[ <bes des'! ees'>8] <a,! a!>8[ <a c'! ees' ges'>8] | % m.37
  <aes, aes>8[ <aes des' f'>8] <ges, ges>8[ <ges bes des'>8] | % m.38

  % System 2 (m. 39-41)
  <f, f>8[ <aes des' f'>8] <aes,, aes,>8[ <aes ees' ges'>8] | % m.39
  <des, des>8\sustainOn \clef treble <f' aes'>4-> \clef bass <des, des>8\sustainOff | % m.40
  <des, des>8\sustainOn \clef treble <f' a'!>4-> \clef bass <des, des>8\sustainOff | % m.41

  % System 3 (m. 42-44)
  <des, des>8\sustainOn \clef treble <ges' bes'>4-> \clef bass <des, des>8\sustainOff | % m.42
  <des, des>8\sustainOn \clef treble <g'! bes'>4-> \clef bass <des, des>8\sustainOff | % m.43
  <des, des>8\sustainOn \clef treble <des' aes' ces''!>4.->~ | % m.44

  % System 4 (m. 45-47)
  <des' aes' ces''>2~ | % m.45
  <des' aes' ces''>2~ | % m.46
  <des' aes' ces''>8 r8 r4\sustainOff \clef bass | % m.47

  % System 5 (m. 48-50)
  ges8-. \clef treble <bes' des''>8-. ces'8-. <ces'' ees''>8-. | % m.48
  bes8-. <bes' des''>8-. \clef bass aes8-. \clef treble <aes' ces''>8-. | % m.49
  \clef bass bes8-. \clef treble <f' bes'>8-. \clef bass f8-. \clef treble <f' aes'>8-. | % m.50

  % System 6 (m. 51-53)
  \clef bass ges8-. \clef treble <des' ges'>8-. \clef bass des8-.[ <aes des'>8-.] | % m.51
  <bes,, bes,>8-. <aes bes d'!>8-.[ f8-. <aes bes d'>8-.] | % m.52
  <ees, ees>8-. <bes ees'>8-.[ ees8-. <bes ees'>8-.] | % m.53

  % Page 46 (b6_p20), System 1 (m. 54-56)
  aes,8-.[ <f aes des'!>8-.] aes,8-.[ <ges aes c'!>8-.] | % m.54
  des,8-. << { \voiceOne f8[( aes8 ces'!8)] } \new Voice { \voiceTwo des4. } >> \oneVoice | % m.55
  <ges, ges>8[ <ges bes des'>8] <ces ces'>8[ <ges ces' ees'>8] | % m.56

  % System 2 (m. 57-59)
  <bes, bes>8[ <ges bes des'>8] <aes, aes>8[ <aes ces' ees'>8] | % m.57
  <bes, bes>8[ <des f bes>8] <f, f>8[ <f aes des'>8] | % m.58
  <ges, ges>8[ <des ges bes>8] <des, des>8[ <des f aes>8] | % m.59

  % System 3 (m. 60-62)
  <ces, ces>8[ <ees ges ces'>8] <ees, ees>8[ <g! bes des' ees'>8] | % m.60
  <aes,, aes,>8 <ees' aes'>8([ ees8 <ees' aes'>8)] | % m.61
  <des, des>8 << { \voiceOne ges8[( bes8 des'8)] } \new Voice { \voiceTwo des4. } >> \oneVoice | % m.62

  % System 4 (m. 63-65)
  des8[ <ees ges c'!>8] des8[ <f aes ces'!>8] | % m.63
  <<
    { \voiceOne des8([ bes,8)] ees8([ ces8)] }
    \new Voice { \voiceTwo ges,4 aes,4 }
  >> | % m.64
  <<
    { \voiceOne des8([ bes,8)] des,8([ aes,8)] }
    \new Voice { \voiceTwo ges,4 des,4 }
  >> | % m.65

  % System 5 (m. 66-68)
  <<
    { \voiceOne des8([ bes,8)] ees8([ ces8)] }
    \new Voice { \voiceTwo ges,4 aes,4 }
  >> | % m.66
  <<
    { \voiceOne des8([ bes,8)] des,8([ aes,8)] }
    \new Voice { \voiceTwo ges,4 des,4 }
  >> \oneVoice | % m.67
  ges,,8[( ges,8 eeses,8 ces,8)] | % m.68

  % System 6 (m. 69-73)
  ges,,8[( ges,8 eeses,8 ces,8)] | % m.69
  ges,,8[(\sustainOn des,8 ges,8 bes,8)] | % m.70
  ges8 \clef treble bes''8-.([ des'''8-. ges'''8-.] | % m.71
  bes'''8-.) r8 \clef bass <ges, ges>8 r8 | % m.72
  <ges,, ges,>2\sustainOff \bar "|." | % m.73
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
    \tempo 4 = 92
  }
}
