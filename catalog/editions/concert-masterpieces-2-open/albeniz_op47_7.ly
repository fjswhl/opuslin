\version "2.26.0"

\header {
  title = "Castilla (Seguidillas)"
  subtitle = "Suite española, Op. 47, No. 7"
  composer = "Isaac Albéniz (1860-1909)"
  tagline = ##f
}

global = {
  \time 3/4
  \key fis \major
  \tempo "Allegro." 4 = 184
  % m.1-53 (F# major)
  s2.*53 |
  \bar "||"
  % m.54-69 (F# major key sig, chromatic transition)
  s2.*16 |
  \bar "||"
  \key c \major
  % m.70-93 (C major / A minor)
  s2.*24 |
  \bar "||"
  \key e \major
  % m.94-101 (E major)
  s2.*8 |
  \bar "||"
  \key fis \major
  % m.102-138 (F# major)
  s2.*37 |
  \bar "|."
}

rh = {
  \clef treble
  % --- Page 39 (p41), m.1-16 ---
  s8 <gis' b' dis''>16(\f fis'16) s8 <gis' b' dis''>16( fis'16) s8 <gis' b' dis''>16( fis'16) | % m.1
  s8 <gis' b' dis''>16( fis'16) s8 <gis' b' dis''>16( fis'16) s8 <gis' b' dis''>16( fis'16) | % m.2
  s8 <fis'' b'' dis'''>16( cis'''16) s8 <fis'' b'' dis'''>16( cis'''16) s8 <fis'' b'' dis'''>16( cis'''16) | % m.3
  s8 <fis'' b'' dis'''>16( cis'''16) s8 <fis'' b'' dis'''>16( cis'''16) s8 <fis'' b'' dis'''>16( cis'''16) | % m.4

  s8 <dis' fis' ais'>16(\p cis'16) s8 <cis' fis' ais'>8-. s8 <cis' fis' ais'>8-. | % m.5
  s8 <dis' fis' ais'>16( cis'16) s8 <cis' fis' ais'>8-. s8 <cis' fis' ais'>8-. | % m.6
  s8 <eis' fis' b'>16(\< cis'16) s8 <eis' fis' b'>16( cis'16) s8 <eis' fis' b'>16( cis'16) | % m.7
  s8 <eis' fis' b'>16( cis'16) s8 <eis' fis' b'>16( cis'16) s8 <eis' fis' b'>16( cis'16)\! | % m.8

  s8 <dis' fis' ais'>16(\p cis'16) s8 <cis' fis' ais'>8-. s8 <cis' fis' ais'>8-. | % m.9
  s8 <dis' fis' ais'>16( cis'16) s8 <cis' fis' ais'>8-. s8 <cis' fis' ais'>8-. | % m.10
  s8 <eis' fis' b'>16(\< cis'16) s8 <eis' fis' b'>16( cis'16) s8 <eis' fis' b'>16( cis'16) | % m.11
  s8 <eis' fis' b'>16( cis'16) s8 <eis' fis' b'>16( cis'16) s8 <eis' fis' b'>16( cis'16)\! | % m.12

  <cis' fis'>8.-^\< <fis' ais'>16-. <ais' cis''>8-. <cis'' fis''>8-. <fis'' ais''>8-. <ais'' cis'''>8-.\! | % m.13
  <cis''' fis'''>4-.\ff \ottava #1 <fis''' cis'''' fis''''>4 \ottava #0 r4 | % m.14
  <fis'' fis'''>8(\mf\< <gis'' gis'''>8 <ais'' ais'''>4)\! <gis'' gis'''>8(\> <fis'' fis'''>8 | % m.15
  << { \voiceOne gis'''4\prall)\! } \new Voice { \voiceTwo gis''4 } >> \oneVoice <fis'' fis'''>8( <dis'' dis'''>8 <cis'' cis'''>4) | % m.16

  % --- Page 40 (p42), m.17-40 ---
  <<
    { <gis' gis''>8(\< <b' ais''>8 <cis'' b''>4)\! <gis' gis''>8( <b' ais''>8) }
    \\
    { e''!4~ e''4 dis''4 }
  >> | % m.17
  <ais' cis'' fis''>8-^ <dis' fis' ais'>16(\p cis'16) s8 <cis' fis' ais'>8-. s8 <cis' fis' ais'>8-. | % m.18
  s8 <dis' fis' ais'>16( cis'16) s8 <cis' fis' ais'>8-. s8 <cis' fis' ais'>8-. | % m.19
  s8 <eis' fis' b'>16(\< cis'16) s8 <eis' fis' b'>16( cis'16) s8 <eis' fis' b'>16( cis'16) | % m.20
  s8 <eis' fis' b'>16( cis'16) s8 <eis' fis' b'>16( cis'16) s8 <eis' fis' b'>16( cis'16)\! | % m.21

  s8 <dis' fis' ais'>16( cis'16) s8 <cis' fis' ais'>8-. s8 <cis' fis' ais'>8-. | % m.22
  s8 <dis' fis' ais'>16( cis'16) s8 <cis' fis' ais'>8-. s8 <cis' fis' ais'>8-. | % m.23
  s8 <eis' fis' b'>16(\< cis'16) s8 <eis' fis' b'>16( cis'16) s8 <eis' fis' b'>16( cis'16) | % m.24
  s8 <eis' fis' b'>16( cis'16) s8 <eis' fis' b'>16( cis'16) s8 <eis' fis' b'>16( cis'16)\! | % m.25

  <cis' fis'>8.-^\< <fis' ais'>16-. <ais' cis''>8-. <cis'' fis''>8-. <fis'' ais''>8-. <ais'' cis'''>8-.\! | % m.26
  <cis''' fis'''>4-. \ottava #1 <fis''' cis'''' fis''''>4 \ottava #0 r4 | % m.27
  <fis'' fis'''>8(\p\< <gis'' gis'''>8 <ais'' ais'''>4)\! <gis'' gis'''>8(\> <fis'' fis'''>8 | % m.28
  << { \voiceOne gis'''4\prall)\! } \new Voice { \voiceTwo gis''4 } >> \oneVoice <fis'' fis'''>8( <dis'' dis'''>8 <cis'' cis'''>4) | % m.29
  <<
    { gis'8(^\markup { \italic "rit." } eis''8 dis''4) bis'8( gis''8) }
    \\
    { gis'4( gis'4) gis'4 }
  >> | % m.30

  <eis' cis''>8-^^\markup { \italic "a tempo" } <ais cis' eis'>16(\p gis16) s8 <gis cis' eis'>8-. s8 <gis cis' eis'>8-. | % m.31
  s8 <ais cis' eis'>16( gis16) s8 <gis cis' eis'>8-. s8 <gis cis' eis'>8-. | % m.32
  s8 <bis cis' fis'>16(\< gis16) s8 <bis cis' fis'>16( gis16) s8 <bis cis' fis'>16( gis16) | % m.33
  s8 <bis cis' fis'>16( gis16) s8 <bis cis' fis'>16( gis16) s8 <bis cis' fis'>16( gis16)\! | % m.34
  s8 <ais cis' eis'>16( gis16) s8 <gis cis' eis'>8-. s8 <gis cis' eis'>8-. | % m.35

  s8 <ais cis' eis'>16( gis16) s8 <gis cis' eis'>8-. s8 <gis cis' eis'>8-. | % m.36
  s8 <bis cis' fis'>16(\< gis16) s8 <bis cis' fis'>16( gis16) s8 <bis cis' fis'>16( gis16) | % m.37
  s8 <bis cis' fis'>16( gis16) s8 <bis cis' fis'>16( gis16) s8 <bis cis' fis'>16( gis16)\! | % m.38
  <gis cis'>8.-^\< <cis' eis'>16-. <eis' gis'>8-. <gis' cis''>8-. <cis'' eis''>8-. <eis'' gis''>8-.\! | % m.39
  <gis'' cis'''>4-. \ottava #1 <cis''' gis''' cis''''>4 \ottava #0 r4 | % m.40

  % --- Page 41 (p43), m.41-69 ---
  <cis'' cis'''>8(\p_\markup { \italic "con anima" } <dis'' dis'''>8 <eis'' eis'''>4) <fis'' fis'''>8( <eis'' eis'''>8 | % m.41
  << { \voiceOne dis'''4\prall) } \new Voice { \voiceTwo dis''4 } >> \oneVoice <cis'' cis'''>8( <dis'' dis'''>8 <b' b''>4) | % m.42
  <<
    { <ais' ais''>8( <cis'' cis'''>8 <b' b''>4) <gis' gis''>8( <b' ais''>8) }
    \\
    { e''!4 dis''4~ dis''4 }
  >> | % m.43
  <ais' cis'' fis''>8-^ <dis' fis' ais'>16(\p cis'16) s8 <cis' fis' ais'>8-. s8 <cis' fis' ais'>8-. | % m.44
  s8 <dis' fis' ais'>16( cis'16) s8 <cis' fis' ais'>8-. s8 <cis' fis' ais'>8-. | % m.45

  s8 <eis' fis' b'>16(\< cis'16) s8 <eis' fis' b'>16( cis'16) s8 <eis' fis' b'>16( cis'16) | % m.46
  s8 <eis' fis' b'>16( cis'16) s8 <eis' fis' b'>16( cis'16) s8 <eis' fis' b'>16( cis'16)\! | % m.47
  s8 <dis' fis' ais'>16( cis'16) s8 <cis' fis' ais'>8-. s8 <cis' fis' ais'>8-. | % m.48
  s8 <dis' fis' ais'>16( cis'16) s8 <cis' fis' ais'>8-. s8 <cis' fis' ais'>8-. | % m.49

  s8 <eis' fis' b'>16(\< cis'16) s8 <eis' fis' b'>16( cis'16) s8 <eis' fis' b'>16( cis'16) | % m.50
  s8 <eis' fis' b'>16( cis'16) s8 <eis' fis' b'>16( cis'16) s8 <eis' fis' b'>16( cis'16)\! | % m.51
  <cis' fis'>8.-^\< <fis' ais'>16-. <ais' cis''>8-. <cis'' fis''>8-. <fis'' ais''>8-. <ais'' cis'''>8-.\! | % m.52
  <cis''' fis'''>4-. \ottava #1 <fis''' cis'''' fis''''>4 \ottava #0 r4 | % m.53
  <cis' fis'>8-.\pp <fis' gis'>8-. <fis' a'!>4-^ <fis' b'>8-. <fis' a'>8-. | % m.54

  << { gis'4\prall } \\ { eis'4 } >> << { d''!8-^( cis''8) fis''4 } \\ { b'4 a'!4 } >> | % m.55
  << { f''!8->(\f a''!8) a''4\> d''!4\! } \\ { <a'! c''!>4 <a' cis''>4 <fis' a'>4 } >> | % m.56
  s8 <g'! b' d''!>16(\p f'!16) s8 <f' b' d''>8-. s8 <f' b' d'' f''!>8-. | % m.57
  <a'! cis''>8-.\p\< <a' d''!>8-. <bes' e''!>4-^\! <bes' f''!>8-.\> <bes' e''>8-.\! | % m.58
  << { d''!4-^\prall } \\ { bes'4 } >> <g'! c''!>8-. <g' b'>8-. <e'! a'!>4-^ | % m.59

  <<
    { e''!8(\< f''!8 g''!4)\! bes'8( a'!8) }
    \\
    { bes'4 <bes' e''>4 g'!4 }
    \\
    { s2 c''!4 }
  >> | % m.60
  s8 <bes' d''! f''!>16(\f a'!16) s8 <a' d'' f''>8-. s8 <a' d'' f'' a''!>8-. | % m.61
  <a'! b' d''!>8-. <a' b' e''!>8-. <a' b' f''!>4-^ <a' b' e''>8-. <a' b' d''>8-. | % m.62
  << { d''!4-^\prall } \\ { <f'! a'!>4 } >> << { b'8( c''!8) } \\ { <f' a'>8 <f' a'>8 } >> <f' a' d''!>4-^ | % m.63
  << { \voiceOne a'!8(^\markup { \italic "rit. molto" } b'8) <a' c''!>4\< } \new Voice { \voiceTwo dis'4 dis'4 } >> \oneVoice <a! b dis' fis' b'>4\! | % m.64

  s8^\markup { \italic "a tempo" } <cis' e'! gis'>16(\f b16) s8 <b e' gis'>8-. s8 <b e' gis' b'>8-. | % m.65
  r8 <e'! d''! e''!>8( <fis' fis''>8 <gis' gis''>8 <gis'~ d'' fis''>8 <gis' b' e''>8) | % m.66
  <e'! a'! e''!>8\< <gis' b'>8-. <a' c''!>8-. <c'' e''>8-. <e'' a''!>8-. <a'' c'''!>8-.\! | % m.67
  <a''! e'''!>8(\ff <e''! c'''!>8) <a'! e''>8( <e'! c''!>8-.) << { gis''8( b'8) } \\ { a'4 } >> | % m.68
  <e'! gis' e''!>4-. <e'' gis'' e'''!>4-. r4 | % m.69

  % --- Page 42 (p44), m.70-93 (C major) ---
  s8 <a c' e'>16(\p g16) s8 <g c' e'>8-. s8 <g c' e'>8-. | % m.70
  s8 <a c' e'>16( g16) s8 <g c' e'>8-. s8 <g c' e'>8-. | % m.71
  s8 <b c' f'>16(\< g16) s8 <b c' f'>16( g16) s8 <b c' f'>16( g16) | % m.72
  s8 <b c' f'>16( g16) s8 <b c' f'>16( g16) s8 <b c' f'>16( g16)\! | % m.73

  s8 <a c' e'>16(\pp g16) s8 <g c' e'>8-. s8 <g c' e'>8-. | % m.74
  s8 <a c' e'>16( g16) s8 <g c' e'>8-. s8 <g c' e'>8-. | % m.75
  s8 <b c' f'>16(\< g16) s8 <b c' f'>16( g16) s8 <b c' f'>16( g16) | % m.76
  s8 <b c' f'>16( g16) s8 <b c' f'>16( g16) s8 <b c' f'>16( g16)\! | % m.77

  <a' a''>8-.\p <b' b''>8-. <c'' c'''>4-^ <b' b''>8-. <a' a''>8-. | % m.78
  << { b''4\prall } \\ { b'4 } >> <a' a''>8-. <e' e''>8-. << { s8 c''8( } \\ { <c' c''>8-^ fis'8 } >> | % m.79
  << { cis''8\< dis''8 e''8 bes''8 a''8 d'''8\! } \\ { a'8 bis'8 cis''8 e''8 g''8 g''8 } >> | % m.80
  << { d'''8 a''8 gis''8 cis'''8 d'''4) } \\ { f''8 ees''8 d''8 e''!8 f''4 } >> | % m.81

  <b' b''>8-.\f <c'' c'''>8-. <d'' d'''>4-^ <c'' c'''>8-. <b' b''>8-. | % m.82
  << { c'''4\prall } \\ { c''4 } >> <b' b''>8-. <g' g''>8-. <d' d''>8-. <a' c''>8-^ | % m.83
  << { dis''8(\p e''8 fis''8 a''8 c'''8 b''8 } \\ { a'8 b'8 cis''8 g''8 fis''8 a''8 } >> | % m.84
  << { e'''8\> b''8 a''8 dis'''8 e'''4)\! } \\ { g''8 dis''8 e''8 g''8 g''4 } >> | % m.85

  <e'' e'''>8-.\mf\< <fis'' fis'''>8-. <g'' g'''>4-^ <fis'' fis'''>8-. <e'' e'''>8-.\! | % m.86
  << { fis'''4\prall } \\ { fis''4 } >> <e'' e'''>8-. <b' b''>8-. <g' g''>4 | % m.87
  <g'' g'''>8-.\f\< <a'' a'''>8-. <bes'' bes'''>4-^ <a'' a'''>8-. <g'' g'''>8-.\! | % m.88
  << { a'''4\prall } \\ { a''4 } >> <g'' g'''>8-. <d'' d'''>8-. <bes' bes''>4-. | % m.89

  \ottava #1
  <bes'' bes'''>8-.\ff <c''' c''''>8-. <des''' des''''>8-. <ees''' ees''''>8-. <des''' des''''>8-. <c''' c''''>8-. | % m.90
  <des''' des''''>8-. <bes'' bes'''>8-. <g'' g'''>8-. <e'' e'''>8-. <cis'' cis'''>8-. <ais' ais''>8-. | % m.91
  \ottava #0
  <e'' e'''>8-. <cis'' cis'''>8-. <ais' ais''>8-. <g' g''>8-. <e' e''>8-. <cis' cis''>8-. | % m.92
  <ais' ais''>8-. <g' g''>8-. <e' e''>8-._\markup { \italic "poco rit." } <cis' cis''>8-. <ais cis' ais'>8 <e' g' b'>8-- | % m.93

  % --- Page 43 (p45), m.94-116 ---
  % m.94-101 (E major)
  <b dis' b'>8(\p^\markup { \italic "a tempo" } <cis' cis''>8 <dis' fis' dis''>4 <cis' cis''>8 <b b'>8 | % m.94
  <cis' g'! cis''>4 <b b'>8 <a a'>8 <g! g'!>4) | % m.95
  <b dis' b'>8( <cis' cis''>8 <dis' fis' dis''>4 <cis' cis''>8 <b b'>8 | % m.96
  <cis' g'! cis''>4 <b b'>8\< <a a'>8 <g! g'!>4)\! | % m.97

  <b dis' b'>8(\f <cis' cis''>8 <dis' fis' dis''>4 <cis' cis''>8 <b b'>8) | % m.98
  <dis' a' dis''>8( <eis' eis''>8 << { \voiceOne <fis' fis''>4-^ <e' e''>8-. <dis' dis''>8-.) } \new Voice { \voiceTwo a'2 } >> \oneVoice | % m.99
  <cis' fis' a' cis''>8-.\ff <dis' dis''>8-. <eis' b' eis''>8-. <fis' fis''>8-. <gis' gis''>8-. <a' a''>8-. | % m.100
  <b' eis'' b''>8-. <bis' bis''>8-. <cis'' eis'' b''! cis'''>8-. <d''! d'''!>8-. <dis'' b'' dis'''>8-. <eis'' eis'''>8-. | % m.101

  % m.102-116 (F# major)
  <fis'' ais'' fis'''>8(_\markup { \italic "marcato" } <gis'' gis'''>8 <ais'' cis''' ais'''>4-^ <gis'' gis'''>8 <fis'' fis'''>8) | % m.102
  << { gis'''4\prall } \\ { <gis'' d'''!>4 } >> <fis'' fis'''>8( <e''! e'''!>8 <d''! fis'' d'''!>4) | % m.103
  <cis'' fis'' ais'' cis'''>8( <dis'' dis'''>8 <eis'' gis'' eis'''>4) <dis'' dis'''>8( <cis'' cis'''>8) | % m.104
  <b' d''! b''>2. | % m.105
  <fis'' ais'' fis'''>8(\ff <gis'' gis'''>8 <ais'' cis''' ais'''>4-^ <gis'' gis'''>8 <fis'' fis'''>8) | % m.106

  << { gis'''4\prall } \\ { <gis'' d'''!>4 } >> <fis'' fis'''>8( <e''! e'''!>8 <d''! fis'' d'''!>4) | % m.107
  <cis'' fis'' ais'' cis'''>8( <dis'' dis'''>8 <eis'' gis'' eis'''>4-^) <dis'' dis'''>8( <cis'' cis'''>8) | % m.108
  <b' d''! b''>2.\ff | % m.109
  s8 <dis' fis' ais'>16(\p cis'16) s8 <cis' fis' ais'>8-. s8 <cis' fis' ais'>8-. | % m.110
  r8 <b' dis'' ais'' b''>8(\f <cis'' cis'''>8 <dis'' dis'''>8 <cis'' cis'''>8 <b' b''>8) | % m.111

  s8 <dis' fis' ais'>16(\p cis'16) s8 <cis' fis' ais'>8-. s8 <cis' fis' ais'>8-. | % m.112
  r8 <b' dis'' ais'' b''>8(\f <cis'' cis'''>8 <dis'' dis'''>8 <cis'' cis'''>8 <b' b''>8) | % m.113
  s8 <dis' fis' ais'>16(\p cis'16) s8 <cis' fis' ais'>8-. s8 <cis' fis' ais'>8-. | % m.114
  r8 <d'! a'! d''!>8-.\f <e'! e''!>8-. <fis' fis''>8-. <g'! d'' g''!>8-. <a'! a''!>8-. | % m.115
  <ais' d''! ais''>8-.\< <b' b''>8-. <d''! d'''!>8-. <g''! g'''!>8-. \ottava #1 <b'' b'''>8-. <d'''! d''''!>8-.\! \ottava #0 | % m.116

  % --- Page 44 (p46), m.117-138 ---
  r8 <b cis'>8-.\p <cis' dis'>8-. <cis' eis'>8-. << { \voiceOne dis'8-.\prall cis'8-. } \new Voice { \voiceTwo cis'8-. b8-. } >> \oneVoice | % m.117
  s8 <dis' fis' ais'>16( cis'16) s8 <cis' fis' ais'>8-. s8 <cis' fis' ais'>8-. | % m.118
  r8 <b' dis'' ais'' b''>8(\f <cis'' cis'''>8 <dis'' dis'''>8 <cis'' cis'''>8 <b' b''>8) | % m.119
  s8 <dis' fis' ais'>16(\p cis'16) s8 <cis' fis' ais'>8-. s8 <cis' fis' ais'>8-. | % m.120

  r8 <b' dis'' ais'' b''>8(\f <cis'' cis'''>8 <dis'' dis'''>8 <cis'' cis'''>8 <b' b''>8) | % m.121
  s8 <dis' fis' ais'>16(\p cis'16) s8 <cis' fis' ais'>8-. s8 <cis' fis' ais'>8-. | % m.122
  r8 <d'! a'! d''!>8-.\f <e'! e''!>8-. <fis' fis''>8-. <g'! d'' g''!>8-. <a'! a''!>8-. | % m.123
  <ais' d''! ais''>8-.\< <b' b''>8-. <d''! d'''!>8-. <g''! g'''!>8-. \ottava #1 <b'' b'''>8-. <d'''! d''''!>8-.\! \ottava #0 | % m.124

  r8 <b cis'>8-.\p <cis' dis'>8-. <cis' eis'>8-. << { \voiceOne dis'8-.\prall cis'8-. } \new Voice { \voiceTwo cis'8-. b8-. } >> \oneVoice | % m.125
  <cis' fis'>8-.\f <ais'' cis''' fis'''>16(\ff fis''16) s8 <ais'' cis''' fis'''>16( fis''16) s8 <ais'' cis''' fis'''>16( fis''16) | % m.126
  s8 <ais'' cis''' fis'''>16( fis''16) s8 <ais'' cis''' fis'''>16( fis''16) s8 <fis'' ais'' cis''' fis'''>8-. | % m.127
  <g''! b'' d'''! g'''!>8-. <g'! b' d''!>16( d'!16) s8 <g' b' d''>16( d'16) s8 <g' b' d''>16( d'16) | % m.128

  s8 <g'! b' d''!>16( d'!16) s8 <g' b' d''>16( d'16) s8 <d' g' b' d''>8-. | % m.129
  <fis' ais' cis'' fis''>8-. <ais'' cis''' fis'''>16( fis''16) s8 <ais'' cis''' fis'''>16( fis''16) s8 <ais'' cis''' fis'''>16( fis''16) | % m.130
  s8 <ais'' cis''' fis'''>16( fis''16) s8 <ais'' cis''' fis'''>16( fis''16) s8 <fis'' ais'' cis''' fis'''>8-. | % m.131
  <ais'' cis''' fis''' ais'''>8-. <gis' b' dis''>16( dis'16) s8 <gis' b' dis''>16( dis'16) s8 <gis' b' dis''>16( dis'16) | % m.132

  s8 <gis' b' dis''>16( dis'16) s8 <gis' b' dis''>16( dis'16) <cis'' eis'' b'' dis'''>8-. <eis'' gis'' cis''' eis'''>8-. | % m.133
  <fis'' ais'' cis''' fis'''>8-. <dis' fis' ais'>16( cis'16) s8 <gis' ais' cis''>16(\< fis'16) s8 <dis'' fis'' ais''>16( cis''16) | % m.134
  s8 <gis'' ais'' cis'''>16( fis''16) s8 \ottava #1 <dis''' fis''' ais'''>16( cis'''16) s8 <gis''' ais''' cis''''>16( fis'''16)\! \ottava #0 | % m.135
  r4 r4 <fis'' b'' d'''! fis'''>4-.\ff | % m.136
  <ais'' cis''' fis''' ais'''>4-. r4 r4 | % m.137
  \ottava #1 <fis''' ais''' cis'''' fis''''>4-. \ottava #0 r4 r4 | % m.138
}

lh = {
  \clef treble
  % --- Page 39 (p41), m.1-16 ---
  cis'8-. s8 fis'8-. s8 ais'8-. s8 | % m.1
  cis''8-. s8 ais'8-. s8 fis'8-. s8 | % m.2
  cis'8-. s8 <fis' ais' cis''>8-. s8 cis'8-. s8 | % m.3
  <fis' ais' cis''>8-. s8 cis'8-. s8 <fis' ais' cis''>8-. s8 \clef bass | % m.4

  fis8-. s8 cis'8-. s8 cis8-. s8 | % m.5
  fis8-. s8 cis'8-. s8 cis8-. s8 | % m.6
  gis8-. s8 \clef treble cis'8-^ s8 dis'8-^ s8 | % m.7
  eis'8-^ s8 fis'8-^ s8 cis'8-^ s8 \clef bass | % m.8

  fis8-. s8 cis'8-. s8 cis8-. s8 | % m.9
  fis8-. s8 cis'8-. s8 cis8-. s8 | % m.10
  gis8-. s8 \clef treble cis'8-^ s8 dis'8-^ s8 | % m.11
  eis'8-^ s8 fis'8-^ s8 cis'8-^ s8 \clef bass | % m.12

  <fis ais>8.-^ cis'16-. \clef treble fis'8-. ais'8-. cis''8-. fis''8-. | % m.13
  ais''4-. \clef bass <fis, cis fis>4\arpeggio r4 \clef treble | % m.14
  fis'8( gis'8 ais'4) gis'8( fis'8 | % m.15
  gis'4) fis'8( dis'8 cis'4) | % m.16

  % --- Page 40 (p42), m.17-40 ---
  <b fis'>4( <gis fis'>4 \clef bass <cis cis' eis'>4\arpeggio) | % m.17
  <fis cis'>4-^ cis'8-. s8 cis8-. s8 | % m.18
  fis8-. s8 cis'8-. s8 cis8-. s8 | % m.19
  gis8-. s8 \clef treble cis'8-^ s8 dis'8-^ s8 | % m.20
  eis'8-^ s8 fis'8-^ s8 cis'8-^ s8 \clef bass | % m.21

  fis8-. s8 cis'8-. s8 cis8-. s8 | % m.22
  fis8-. s8 cis'8-. s8 cis8-. s8 | % m.23
  gis8-. s8 \clef treble cis'8-^ s8 dis'8-^ s8 | % m.24
  eis'8-^ s8 fis'8-^ s8 cis'8-^ s8 \clef bass | % m.25

  <fis ais>8.-^ cis'16-. \clef treble fis'8-. ais'8-. cis''8-. fis''8-. | % m.26
  ais''4-. \clef bass <fis, cis fis>4\arpeggio r4 \clef treble | % m.27
  fis'8( gis'8 ais'4) gis'8( fis'8 | % m.28
  gis'4) fis'8( ais8 \clef bass gis4) | % m.29
  << { r4 \clef treble cis'''4-^ \clef bass } \\ { <cis cis'>2 } >> <gis dis'>4 | % m.30

  <cis gis>4-^ gis8-. s8 gis,8-. s8 | % m.31
  cis8-. s8 gis8-. s8 gis,8-. s8 | % m.32
  bis,8-. s8 gis8-. s8 ais8-. s8 | % m.33
  bis8-. s8 cis'8-. s8 gis8-. s8 | % m.34
  cis8-. s8 gis8-. s8 gis,8-. s8 | % m.35

  cis8-. s8 gis8-. s8 gis,8-. s8 | % m.36
  dis8-. s8 gis8-. s8 ais8-. s8 | % m.37
  bis8-. s8 cis'8-. s8 gis8-. s8 | % m.38
  <cis eis>8.-^ gis16-. \clef treble cis'8-. eis'8-. gis'8-. cis''8-. | % m.39
  <eis' gis' cis''>4\arpeggio \clef bass <cis, cis>4 r4 \clef treble | % m.40

  % --- Page 41 (p43), m.41-69 ---
  ais'8( b'8 cis''4) dis''8( cis''8 | % m.41
  b'4) ais'8( b'8 gis'4) \clef bass | % m.42
  << { fisis'8( eis'8 gis'4) } \\ { <cis cis'>4 <fis dis'>4 } >> <cis cis' eis'>4\arpeggio | % m.43
  <fis cis'>4-^ cis'8-. s8 cis8-. s8 | % m.44
  fis8-. s8 cis'8-. s8 cis8-. s8 | % m.45

  gis8-. s8 \clef treble cis'8-^ s8 dis'8-^ s8 | % m.46
  eis'8-^ s8 fis'8-^ s8 cis'8-^ s8 \clef bass | % m.47
  fis8-. s8 cis'8-. s8 cis8-. s8 | % m.48
  fis8-. s8 cis'8-. s8 cis8-. s8 | % m.49

  gis8-. s8 \clef treble cis'8-^ s8 dis'8-^ s8 | % m.50
  eis'8-^ s8 fis'8-^ s8 cis'8-^ s8 \clef bass | % m.51
  <fis ais>8.-^ cis'16-. \clef treble fis'8-. ais'8-. cis''8-. fis''8-. | % m.52
  ais''4-. \clef bass <fis, cis fis>4\arpeggio r4 | % m.53
  <fis a!>8-. <fis b>8-. <fis cis'>4-^ <fis d'!>8-. <fis cis'>8-. | % m.54

  <fis b>4 <fis eis'>4-^ <fis fis'>4 | % m.55
  << { e'!8( ees'8) d'!4 c'!4-. } \\ { f!4-> e!4 d!4 } >> | % m.56
  g!8 s8 \clef treble g'!8 s8 \clef bass d!8-^ s8 \clef treble | % m.57
  <a! e'!>8-. <a f'!>8-. <a g'!>4-^ <a a'!>8-. <a g'>8-. | % m.58
  <a! f'!>4-^ <a e'!>8-. <a d'!>8-. <a cis'>4-^ | % m.59

  g'!8( e'!8 d'!4) c'!4 | % m.60
  d'!8 s8 a''!8 s8 a'!8-^ s8 | % m.61
  f'!8-. e'!8-. d'!4-^ e'8-. f'8-. | % m.62
  e'!4-^ d'!8( c'!8) b4-^ \clef bass | % m.63
  <e! b>4 \clef treble << { f''!4-- fis''4-- } \\ { r4 r8 \clef bass <b,, b,>8 } >> | % m.64

  <e,,! e,!>8 s8 \clef treble e'!8 s8 \clef bass b,8-^ s8 | % m.65
  <a, e!>4-^ c'!4-. e,!4-. | % m.66
  <a,! e! c'!>8 \clef treble dis'8-. e'!8-. a'!8-. c''!8-. e''!8-. | % m.67
  <fis' c''!>4-. fis''4-^ \clef bass << { dis'4 } \\ { b8( b,8) } >> | % m.68
  e!4-. e,!4-. r4 | % m.69

  % --- Page 42 (p44), m.70-93 (C major) ---
  c8-. s8 g8-. s8 g,8-. s8 | % m.70
  c8-. s8 g8-. s8 g,8-. s8 | % m.71
  d8-. s8 g8-^ s8 a8-^ s8 | % m.72
  b8-^ s8 c'8-^ s8 g8-^ s8 | % m.73

  c8-. s8 g8-. s8 g,8-. s8 | % m.74
  c8-. s8 g8-. s8 g,8-. s8 | % m.75
  d8-. s8 g8-^ s8 a8-^ s8 | % m.76
  b8-^ s8 c'8-^ s8 g8-^ s8 \clef treble | % m.77

  e'8-. g'8-. c''8-. a'8-. aes'8-. g'8-. | % m.78
  aes'8-. fis'8-. g'8-. e'8-. c'8-. bes8( | % m.79
  a8 fis'8 g'8 d'8 cis'8 a8) | % m.80
  << { d'8( a'8 g'8 ges'8 f'4) } \\ { d'2~ d'8 a8 } >> | % m.81

  f'8-. a'8-. d''8-. cis''8-. c''!8-. b'8-. | % m.82
  bes'8-. gis'8-. a'8-. f'8-. d'8-. c'8-. | % m.83
  << { b8( f'8 g'8 d'8 cis'8 b8) } \\ { b2. } >> | % m.84
  << { e'8( g'8 f'8 a'8 g'4) } \\ { e'2~ e'8 b8 } >> | % m.85

  g'8-. b'8-. e''8-. dis''8-. d''!8-. cis''8-. | % m.86
  c''!8-. ais'8-. b'8-. g'8-. e'8-. c'8-. | % m.87
  bes'8-. d''8-. g''8-. fis''8-. f''!8-. e''8-. | % m.88
  ees''8-. cis''8-. d''8-. bes'8-. g'8-. e'8-. | % m.89

  g''8-. a''8-. bes''8-. c'''8-. bes''8-. a''8-. | % m.90
  bes''8-. g''8-. e''8-. cis''8-. ais'8-. g'8-. | % m.91
  cis''8-. ais'8-. g'8-. e'8-. cis'8-. ais8-. | % m.92
  g'8-. e'8-. \clef bass cis'8-. ais8-. g8-- e8-- | % m.93

  % --- Page 43 (p45), m.94-116 ---
  % m.94-101 (E major)
  b,,8( fis,8 g,!8 fis,8) b,8( dis8) | % m.94
  fis8( gis8 g!8 fis8 a8 b8) | % m.95
  b,,8( fis,8 g,!8 fis,8) b,8( dis8) | % m.96
  fis8( gis8 g!8 fis8 a8 b8) | % m.97

  b,,8( fis,8 g,!8 fis,8) b,8( dis8) | % m.98
  bis,8-^( gis8 a!8 bis8 dis'8 fis'8) | % m.99
  cis4-. <a cis' fis'>4 cis4-. | % m.100
  cis,4-. <cis' eis' b'>4 <cis, cis>4 | % m.101

  % m.102-116 (F# major)
  fis,8 <cis ais>4-^ <cis ais>8 fis,8( <cis ais>8) | % m.102
  fis,8 <d! b>4-^ <d b>8 fis,8( <d b>8) | % m.103
  fis,8 <cis ais>4-^ <cis ais>8 fis,8( <cis ais>8) | % m.104
  fis,8 <fis d'!>4-^ <fis d'>8 fis,8( <fis d'>8) | % m.105
  fis,8 <cis ais>4-^ <cis ais>8 fis,8( <cis ais>8) | % m.106

  fis,8 <d! b>4-^ <d b>8 fis,8( <d b>8) | % m.107
  fis,8 <cis ais>4-^ <cis ais>8 fis,8( <cis ais>8) | % m.108
  fis,8 <fis d'!>4-^ <fis d'>8 fis,8( <fis d'>8) | % m.109
  fis8-. s8 cis'8-. s8 cis8-. s8 | % m.110
  gis8 <b dis' gis'>4-^ <b dis' gis'>8 gis,8( <b dis' gis'>8) | % m.111

  fis8-. s8 cis'8-. s8 cis8-. s8 | % m.112
  gis8 <b dis' gis'>4-^ <b dis' gis'>8 gis,8( <b dis' gis'>8) | % m.113
  fis8-. s8 cis'8-. s8 cis8-. s8 | % m.114
  fis,4-^ <d! d'!>4-^ d,!4-^ | % m.115
  g,!4-^ <d! b>4-^ g,4-^ | % m.116

  % --- Page 44 (p46), m.117-138 ---
  << { cis8 eis8-. fis8-. gis8-. fis8-. eis8-. } \\ { cis2. } >> | % m.117
  fis8-. s8 cis'8-. s8 cis8-. s8 | % m.118
  gis8 <b dis' gis'>4-^ <b dis' gis'>8 gis,8( <b dis' gis'>8) | % m.119
  fis8-. s8 cis'8-. s8 cis8-. s8 | % m.120

  gis8 <b dis' gis'>4-^ <b dis' gis'>8 gis,8( <b dis' gis'>8) | % m.121
  fis8-. s8 cis'8-. s8 cis8-. s8 | % m.122
  fis,4-^ <d! d'!>4-^ d,!4-^ | % m.123
  g,!4-^ <d! b>4-^ g,4-^ | % m.124

  << { cis8 eis8-. fis8-. gis8-. fis8-. eis8-. } \\ { cis2. } >> | % m.125
  <fis, ais,>8 r8 \clef treble gis''8-^ s8 gis''8-^ s8 | % m.126
  gis''8-^ s8 gis''8-^ s8 gis''8-^ s8 \clef bass | % m.127
  <g,! b, d!>8 r8 \clef treble d'!8-^ s8 d'8-^ s8 | % m.128

  d'!8-^ s8 d'8-^ s8 d'8-^ s8 \clef bass | % m.129
  <fis, cis fis>8 r8 \clef treble gis''8-^ s8 gis''8-^ s8 | % m.130
  gis''8-^ s8 gis''8-^ s8 gis''8-^ s8 \clef bass | % m.131
  <dis, gis, dis>8 r8 \clef treble dis'8-^ s8 dis'8-^ s8 | % m.132

  dis'8-^ s8 dis'8-^ s8 \clef bass <cis gis b>8-. <cis gis b>8-. | % m.133
  <fis, cis fis>8 r8 \clef treble cis'8-. s8 fis'8-. s8 | % m.134
  cis''8-. s8 fis''8-. s8 cis'''8-. s8 | % m.135
  fis'''4-. r4 \clef bass <b, fis b>4-. | % m.136
  <fis, cis fis>4-.\arpeggio r4 r4 | % m.137
  <fis cis' fis' ais'>4-.\arpeggio r4 r4 | % m.138
}

\score {
  \new PianoStaff <<
    \new Staff = "right" << \global \rh >>
    \new Staff = "left" << \global \lh >>
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" << \global \rh >>
      \new Staff = "left" << \global \lh >>
    >>
  }
  \midi {
    \tempo 4 = 184
  }
}
