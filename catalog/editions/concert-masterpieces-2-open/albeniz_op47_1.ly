\version "2.26.0"

\header {
  title = "Suite española, Op. 47 — No. 1. Granada (Serenata)"
  composer = "Isaac Albéniz (1860-1909)"
  tagline = ##f
}

right = {
  \clef treble
  \key f \major
  \time 3/8
  \tempo "Allegretto" 8 = 114
  \set Staff.connectArpeggios = ##t

  % Page 3 (p05), System 1 (m. 1-6)
  \repeat volta 2 {
    <c'' f'' a'' c'''>8\arpeggio\p[ <c'' f'' a'' c'''>8 <c'' f'' a'' c'''>8] | % m.1
    <c'' f'' a'' c'''>8\arpeggio[ <c'' f'' a'' c'''>8 <c'' f'' a'' c'''>8] | % m.2
    <c'' f'' a'' c'''>8\arpeggio[ <c'' f'' a'' c'''>8 <c'' f'' a'' c'''>8] | % m.3
    <c'' f'' a'' c'''>8\arpeggio[ <c'' f'' a'' c'''>8 <c'' f'' a'' c'''>8] | % m.4
  }
  <c'' e'' bes'' c'''>8\arpeggio[ <c'' e'' bes'' c'''>8 <c'' e'' bes'' c'''>8] | % m.5
  <c'' e'' bes'' c'''>8\arpeggio[ <c'' e'' bes'' c'''>8 <c'' e'' bes'' c'''>8] | % m.6

  % Page 3 (p05), System 2 (m. 7-12)
  <c'' e'' bes'' c'''>8[ <c'' e'' bes'' c'''>8 <c'' e'' bes'' c'''>8] | % m.7
  <c'' e'' bes'' c'''>8[ <c'' e'' bes'' c'''>8 <c'' e'' bes'' c'''>8] | % m.8
  <c'' e'' bes'' c'''>8[ <c'' e'' bes'' c'''>8 <c'' e'' bes'' c'''>8] | % m.9
  <c'' e'' bes'' c'''>8[ <c'' e'' bes'' c'''>8 <c'' e'' bes'' c'''>8] | % m.10
  <c'' e'' bes'' c'''>8[ <c'' e'' bes'' c'''>8 <c'' e'' bes'' c'''>8] | % m.11
  <c'' e'' bes'' c'''>8[ <c'' e'' bes'' c'''>8 <c'' e'' bes'' c'''>8] | % m.12

  % Page 3 (p05), System 3 (m. 13-18)
  <c'' f'' a'' c'''>8\arpeggio[ <c'' f'' a'' c'''>8 <c'' f'' a'' c'''>8] | % m.13
  <c'' f'' a'' c'''>8[ <c'' f'' a'' c'''>8 <c'' f'' a'' c'''>8] | % m.14
  <c'' f'' a'' c'''>8[ <c'' f'' a'' c'''>8 <c'' f'' a'' c'''>8] | % m.15
  <c'' f'' a'' c'''>8[ <c'' f'' a'' c'''>8 <c'' f'' a'' c'''>8] | % m.16
  <c'' ees'' aes'' c'''>8\arpeggio[ <c'' ees'' aes'' c'''>8 <c'' ees'' aes'' c'''>8] | % m.17
  <c'' ees'' aes'' c'''>8[ <c'' ees'' aes'' c'''>8 <c'' ees'' aes'' c'''>8] | % m.18

  % Page 3 (p05), System 4 (m. 19-25)
  <c'' ees'' aes'' c'''>8[ <c'' ees'' aes'' c'''>8 <c'' ees'' aes'' c'''>8] | % m.19
  <c'' ees'' aes'' c'''>8[ <c'' ees'' aes'' c'''>8 <c'' ees'' aes'' c'''>8] | % m.20
  <c'' e''! bes'' c'''>8\p[ <c'' e'' bes'' c'''>8 <c'' e'' bes'' c'''>8] | % m.21
  <c'' e'' bes'' c'''>8[ <c'' e'' bes'' c'''>8 <c'' e'' bes'' c'''>8] | % m.22
  <c'' f'' a'' c'''>8[ <c'' f'' a'' c'''>8 <c'' f'' a'' c'''>8] | % m.23
  <c'' d'' fis'' a'' d'''>8\mf[ <c'' d'' fis'' a'' d'''>8 <c'' d'' fis'' a'' d'''>8] | % m.24
  <bes' d'' g'' bes''>8[ <bes' d'' g'' bes''>8 <bes' d'' g'' bes''>8] | % m.25

  % Page 3 (p05), System 5 (m. 26-32)
  <bes' c'' e'' bes''>8[ <bes' c'' e'' bes''>8 <bes' c'' e'' bes''>8] | % m.26
  <a' c'' f'' a''>8[ <a' c'' f'' a''>8 <a' c'' f'' a''>8] | % m.27
  \repeat volta 2 {
    <a' c'' f'' a''>8[ <a' c'' f'' a''>8 <a' c'' f'' a''>8] | % m.28
    <a' cis'' f'' a''>8\p[ <a' cis'' f'' a''>8 <a' cis'' f'' a''>8] | % m.29
    <a' cis'' f'' a''>8[ <a' cis'' f'' a''>8 <a' cis'' f'' a''>8] | % m.30
    <a' c''! f'' a''>8[ <a' c'' f'' a''>8 <a' c'' f'' a''>8] | % m.31
  }
  <a' c'' f'' a''>8 r8 r8\fermata \bar "||" | % m.32

  % Page 4 (p06), System 1 (m. 33-40)
  \key f \minor
  R4. | % m.33
  R4. | % m.34
  R4. | % m.35
  R4. | % m.36
  f''4.(_\markup { \italic "dolce legato" } | % m.37
  e''!4 c''8 | % m.38
  c'''4.) | % m.39
  r16 g''16( aes''16 bes''16 aes''16\prall g''16) | % m.40

  % Page 4 (p06), System 2 (m. 41-47)
  c'''16(\( f''16 g''16 aes''16 g''16\prall f''16) | % m.41
  e''!16( c''16 b'!16 c''16 e''16 des''16) | % m.42
  <<
    { \voiceOne c''4.~ \) | c''4. | } % m.43-44
    \new Voice { \voiceTwo r16 g'16(_\markup { \italic "marcato" } aes'16 bes'16 aes'16\prall g'16 | e'!16 des'16 c'16 bes16 aes16 g16) | }
  >>
  \oneVoice
  \key f \major
  \grace f8 f''4.(\pp | % m.45
  e''4 c''8 | % m.46
  c'''4.) | % m.47

  % Page 4 (p06), System 3 (m. 48-54)
  r16 g''16(\( a''16 bes''16 a''16\prall g''16) | % m.48
  c'''16( f''16 g''16 a''16 g''16\prall f''16) | % m.49
  <<
    { \voiceOne a''4 g''8 | f''4.~ \) | f''4. | } % m.50-52
    \new Voice { \voiceTwo e''16( d''16 e''16 c''16 bes'16 c''16 | a'4.~) | a'4. | }
  >>
  \oneVoice
  \key des \major
  f'4.\(_\markup { \italic "cantando" } | % m.53
  f'4 beses8 | % m.54

  % Page 4 (p06), System 4 (m. 55-61)
  \acciaccatura aes8 bes'4.\) | % m.55
  r16 ges'16(_\markup { \italic "poco rubato" } aes'16 beses'16\prall aes'16 ges'16 | % m.56
  f'16 ges'16 aes'16 ges'16 f'16 aes'16 | % m.57
  ges'16\prall f'16 ees'16 f'16 ges'16 ees'16 | % m.58
  f'8. aes16 des'8) | % m.59
  r16 ces'16( beses16 aes16 beses16 ces'16) | % m.60
  \acciaccatura aes8 aes'4.\( | % m.61

  % Page 4 (p06), System 5 (m. 62-68)
  f'4 beses8 | % m.62
  \acciaccatura aes8 bes'4.\) | % m.63
  r16 ges'16(_\markup { \italic "cresc." } aes'16 beses'16 ces''16 des''16 | % m.64
  ces''16\prall beses'16 aes'16 ges'16 aes'16 beses'16 | % m.65
  ges'16\prall_\markup { \italic "dim." } f'16 ees'16 f'16 ges'16 aes'16) | % m.66
  <f' aes' des'' f''>8\pp[ <f' aes' des'' f''>8 <f' aes' des'' f''>8] | % m.67
  <f' aes' des'' f''>8[ <f' aes' des'' f''>8 <f' aes' des'' f''>8] | % m.68

  % Page 5 (p07), System 1 (m. 69-75)
  <f' aes' des'' f''>8[ <f' aes' des'' f''>8 <f' aes' des'' f''>8] | % m.69
  <f' aes' des'' f''>8[ <f' aes' des'' f''>8 <f' aes' des'' f''>8] | % m.70
  <f' aes' des'' f''>8[ <f' aes' des'' f''>8 <f' aes' des'' f''>8] | % m.71
  <f' aes' des'' f''>8[ <f' aes' des'' f''>8 <f' aes' des'' f''>8] | % m.72
  <f' aes' des'' f''>8[ <f' aes' des'' f''>8 <f' aes' des'' f''>8] | % m.73
  <f' aes' des'' f''>8[ <f' aes' des'' f''>8 <f' aes' des'' f''>8] | % m.74
  <f' g'! des'' f''>8[ <f' g' des'' f''>8 <f' g' des'' f''>8] | % m.75

  % Page 5 (p07), System 2 (m. 76-82)
  <f' g'! des'' f''>8[ <f' g' des'' f''>8 <f' g' des'' f''>8] | % m.76
  <f' g'! des'' f''>8[ <f' g' des'' f''>8 <f' g' des'' f''>8] | % m.77
  <g'! bes' c'' e''!>8[ <g' bes' c'' e''>8 <g' bes' c'' e''>8] | % m.78
  \key f \minor
  f''4.(^\markup { \italic "a tempo" }_\markup { \dynamic p \italic "dolce legato" } | % m.79
  e''!4 c''8 | % m.80
  c'''4.) | % m.81
  r16 g''16( aes''16 bes''16 aes''16\prall g''16) | % m.82

  % Page 5 (p07), System 3 (m. 83-89)
  c'''16(\( f''16 g''16 aes''16 g''16\prall f''16) | % m.83
  e''!16( c''16 b'!16 c''16 e''16 des''16) | % m.84
  <<
    { \voiceOne c''4.~ \) | c''4. | } % m.85-86
    \new Voice { \voiceTwo r16 g'16( aes'16 bes'16 aes'16\prall g'16 | e'!16 des'16 c'16 bes16 aes16 g16) | }
  >>
  \oneVoice
  \key f \major
  \grace f8 f''4.( | % m.87
  e''4 c''8 | % m.88
  c'''4.) | % m.89

  % Page 5 (p07), System 4 (m. 90-96)
  r16 g''16(\( a''16 bes''16 a''16\prall g''16) | % m.90
  c'''16( f''16 g''16 a''16 g''16\prall f''16) | % m.91
  <<
    { \voiceOne a''4 g''8 | f''4.~ \) | f''4. | } % m.92-94
    \new Voice { \voiceTwo e''16( d''16 e''16 c''16 bes'16 c''16 | a'4.~)_\markup { \italic "ritard." } | a'4. | }
  >>
  \oneVoice
  \repeat volta 2 {
    <<
      { \voiceOne a'16(^\markup { \italic "a tempo" } g'16 f'4)~ | } % m.95
      \new Voice { \voiceTwo <a cis'>4. | }
    >>
    \oneVoice
    f'4. | % m.96

    % Page 5 (p07), System 5 (m. 97-104)
    <<
      { \voiceOne a'16( g'16 f'4)~ | } % m.97
      \new Voice { \voiceTwo <a c'!>4. | }
    >>
    \oneVoice
    f'4. | % m.98
  }
  <<
    { \voiceOne f'16( ees'16 des'4) | f'16( ees'16 des'4) | } % m.99-100
    \new Voice { \voiceTwo <f aes des'>4. | <f g des'>4._\markup { \italic "ritard." } | }
  >>
  \oneVoice
  r4 <g c' e'! g'>8~ | % m.101
  <g c' e' g'>8 <g des' f' g'>4 | % m.102
  r4 <g c' e' g'>8~ | % m.103
  <g c' e' g'>8 <g des' f' g'>4 | % m.104

  % Page 6 (p08), System 1 (m. 105-110)
  r8 \clef bass f16( g16 bes16 des'16 | % m.105
  <e g>16 c'16) \clef treble f'16( g'16 bes'16 des''16 | % m.106
  <e' g'>16 c''16) f''16( g''16 bes''16 des'''16 | % m.107
  <e'' c'''>16 g''16) <d''! bes''>16( e''16) <bes' a''!>16( c''16) | % m.108
  \repeat volta 2 {
    <c'' f'' a'' c'''>8\arpeggio\pp[ <c'' f'' a'' c'''>8 <c'' f'' a'' c'''>8] | % m.109
    <c'' f'' a'' c'''>8\arpeggio[ <c'' f'' a'' c'''>8 <c'' f'' a'' c'''>8] | % m.110

    % Page 6 (p08), System 2 (m. 111-118)
    <c'' f'' a'' c'''>8\arpeggio[ <c'' f'' a'' c'''>8 <c'' f'' a'' c'''>8] | % m.111
    <c'' f'' a'' c'''>8\arpeggio[ <c'' f'' a'' c'''>8 <c'' f'' a'' c'''>8] | % m.112
  }
  <c'' e'' bes'' c'''>8[ <c'' e'' bes'' c'''>8 <c'' e'' bes'' c'''>8] | % m.113
  <c'' e'' bes'' c'''>8[ <c'' e'' bes'' c'''>8 <c'' e'' bes'' c'''>8] | % m.114
  <c'' e'' bes'' c'''>8[ <c'' e'' bes'' c'''>8 <c'' e'' bes'' c'''>8] | % m.115
  <c'' e'' bes'' c'''>8[ <c'' e'' bes'' c'''>8 <c'' e'' bes'' c'''>8] | % m.116
  <c'' e'' bes'' c'''>8[ <c'' e'' bes'' c'''>8 <c'' e'' bes'' c'''>8] | % m.117
  <c'' e'' bes'' c'''>8[ <c'' e'' bes'' c'''>8 <c'' e'' bes'' c'''>8] | % m.118

  % Page 6 (p08), System 3 (m. 119-126)
  <c'' e'' bes'' c'''>8[ <c'' e'' bes'' c'''>8 <c'' e'' bes'' c'''>8] | % m.119
  <c'' e'' bes'' c'''>8[ <c'' e'' bes'' c'''>8 <c'' e'' bes'' c'''>8] | % m.120
  <c'' f'' a'' c'''>8\mf[ <c'' f'' a'' c'''>8 <c'' f'' a'' c'''>8] | % m.121
  <c'' f'' a'' c'''>8[ <c'' f'' a'' c'''>8 <c'' f'' a'' c'''>8] | % m.122
  <c'' f'' a'' c'''>8[ <c'' f'' a'' c'''>8 <c'' f'' a'' c'''>8] | % m.123
  <c'' f'' a'' c'''>8[ <c'' f'' a'' c'''>8 <c'' f'' a'' c'''>8] | % m.124
  <c'' ees'' aes'' c'''>8\arpeggio\pp[ <c'' ees'' aes'' c'''>8 <c'' ees'' aes'' c'''>8] | % m.125
  <c'' ees'' aes'' c'''>8[ <c'' ees'' aes'' c'''>8 <c'' ees'' aes'' c'''>8] | % m.126

  % Page 6 (p08), System 4 (m. 127-134)
  <c'' ees'' aes'' c'''>8[ <c'' ees'' aes'' c'''>8 <c'' ees'' aes'' c'''>8] | % m.127
  <c'' ees'' aes'' c'''>8[ <c'' ees'' aes'' c'''>8 <c'' ees'' aes'' c'''>8] | % m.128
  <c'' e''! bes'' c'''>8\p[ <c'' e'' bes'' c'''>8 <c'' e'' bes'' c'''>8] | % m.129
  <c'' e'' bes'' c'''>8[ <c'' e'' bes'' c'''>8 <c'' e'' bes'' c'''>8] | % m.130
  <c'' f'' a'' c'''>8[ <c'' f'' a'' c'''>8 <c'' f'' a'' c'''>8] | % m.131
  <c'' d'' fis'' a'' d'''>8[ <c'' d'' fis'' a'' d'''>8 <c'' d'' fis'' a'' d'''>8] | % m.132
  <bes' d'' g'' bes''>8[ <bes' d'' g'' bes''>8 <bes' d'' g'' bes''>8] | % m.133
  <bes' c'' e'' bes''>8[ <bes' c'' e'' bes''>8 <bes' c'' e'' bes''>8] | % m.134

  % Page 6 (p08), System 5 (m. 135-144)
  <a' c'' f'' a''>8[ <a' c'' f'' a''>8 <a' c'' f'' a''>8] | % m.135
  \repeat volta 2 {
    <a' c'' f'' a''>8[ <a' c'' f'' a''>8 <a' c'' f'' a''>8] | % m.136
    <a' cis'' f'' a''>8_\markup { \italic "dim." }[ <a' cis'' f'' a''>8 <a' cis'' f'' a''>8] | % m.137
    <a' cis'' f'' a''>8_\markup { \italic "rall." }[ <a' cis'' f'' a''>8 <a' cis'' f'' a''>8] | % m.138
    <a' c''! f'' a''>8_\markup { \italic "molto" }[ <a' c'' f'' a''>8 <a' c'' f'' a''>8] | % m.139
  }
  <a' c'' f'' a''>8 r8 r8\fermata | % m.140
  r16 a16( c'16 f'16 a'16 c''16 | % m.141
  f''16) a'16( c''16 f''16 a''16 c'''16 | % m.142
  f'''4.) | % m.143
  <a c' f' a'>4.\fermata \bar "|." | % m.144
}

left = {
  \clef bass
  \key f \major
  \time 3/8
  \set Staff.connectArpeggios = ##t

  % Page 3 (p05), System 1 (m. 1-6)
  \repeat volta 2 {
    <f, c a f'>4.\arpeggio_\markup { \musicglyph "pedal.Ped" } | % m.1
    r16 e'16(_\markup { \italic "cantabile" } d'16 c'16 d'16 e'16) | % m.2
    <<
      { \voiceOne \tuplet 3/2 { d'16( e'16 d'16) } c'8~ c'8~ | } % m.3
      \new Voice { \voiceTwo f4. | }
    >>
    \oneVoice
    c'4. | % m.4
  }
  <<
    { \voiceOne g16( a16 bes8) bes16( c'16 | } % m.5
    \new Voice { \voiceTwo <f, c>8\arpeggio r8 r8 | }
  >>
  \oneVoice
  d'8.) e'16( g'16 e'16) | % m.6

  % Page 3 (p05), System 2 (m. 7-12)
  \tuplet 3/2 { d'16( e'16 d'16) } c'8~ c'8~ | % m.7
  c'4. | % m.8
  <<
    { \voiceOne g16( a16 bes8) bes16( c'16 | } % m.9
    \new Voice { \voiceTwo <f, c>8\arpeggio r8 r8 | }
  >>
  \oneVoice
  d'8) e'16(\< g'16 f'16 e'16)\! | % m.10
  \tuplet 3/2 { d'16(\> e'16 d'16) } c'8~ c'8~\! | % m.11
  c'4. | % m.12

  % Page 3 (p05), System 3 (m. 13-18)
  <f, c a f'>4.\arpeggio | % m.13
  r16 e'16( d'16 c'16 d'16 e'16) | % m.14
  <<
    { \voiceOne \tuplet 3/2 { d'16( e'16 d'16) } c'8~ c'8~ | } % m.15
    \new Voice { \voiceTwo f4. | }
  >>
  \oneVoice
  c'4. | % m.16
  <ees c' aes'>4.\arpeggio\pp | % m.17
  r16 g'16( f'16 ees'16 f'16 g'16) | % m.18

  % Page 3 (p05), System 4 (m. 19-25)
  \tuplet 3/2 { f'16( g'16 f'16) } ees'8~ ees'8~ | % m.19
  ees'4. | % m.20
  <<
    { \voiceOne g16( a16 bes8) bes16(\< c'16 | } % m.21
    \new Voice { \voiceTwo c8 r8 r8 | }
  >>
  \oneVoice
  g'4)\! d'8 | % m.22
  <<
    { \voiceOne \tuplet 3/2 { d'16( e'16 d'16) } c'8~ c'8 | } % m.23
    \new Voice { \voiceTwo f4. | }
  >>
  <<
    { \voiceOne r8 a8( d'8)\< | } % m.24
    \new Voice { \voiceTwo d4. | }
  >>
  \oneVoice
  <g d'>16( e'16 f'8) d'16( g16)\! | % m.25

  % Page 3 (p05), System 5 (m. 26-32)
  \tuplet 3/2 { <c g d'>16(\arpeggio e'16 d'16) } c'8 c8 | % m.26
  <f, c a>16(\arpeggio g16 f4)\>~ | % m.27
  \repeat volta 2 {
    f4.\! | % m.28
    <f, cis a>16(\arpeggio g16 f4)~ | % m.29
    f4. | % m.30
    <f, c! a>16(_\markup { \italic "rit." }\arpeggio g16 f4)~ | % m.31
  }
  f8 r8 c8\fermata \bar "||" | % m.32

  % Page 4 (p06), System 1 (m. 33-40)
  \key f \minor
  f,8(\p c8 <aes c'>8 | % m.33
  <bes des'>8 g'4) | % m.34
  f,8( c8 <aes c'>8 | % m.35
  <bes des'>8 g'4) | % m.36
  f,8( c8 <aes c'>8 | % m.37
  <bes c'>8 g'4) | % m.38
  f,8( c8 <aes c'>8 | % m.39
  <bes c'>8 e'!4) | % m.40

  % Page 4 (p06), System 2 (m. 41-47)
  f,8( c8 <aes c'>8 | % m.41
  <bes c'>8 g'4) | % m.42
  f,8( c8 <aes c'>8 | % m.43
  <bes c'>8 g'4) | % m.44
  \key f \major
  f,8( c8 <aes c'>8 | % m.45
  <bes c'>8 g'4) | % m.46
  f,8( c8 <a! c'>8 | % m.47

  % Page 4 (p06), System 3 (m. 48-54)
  <bes c'>8 e'4) | % m.48
  f,8( c8 <a c'>8 | % m.49
  <bes c'>8 g'4) | % m.50
  f,8( c8 <a~ c'>8) | % m.51
  <<
    { \voiceTwo a4. | } % m.52
    \new Voice { \voiceOne f'8( a'4) | }
  >>
  \oneVoice
  \key des \major
  des,8( aes,8 f8 | % m.53
  <des beses>8 <ges ees'>4) | % m.54

  % Page 4 (p06), System 4 (m. 55-61)
  des,8( aes,8 f8) | % m.55
  <des beses>8( <ges des'>4) | % m.56
  des,8( aes,8 f8) | % m.57
  <des beses>8( <ges ees'>4) | % m.58
  des,8( aes,8 f8) | % m.59
  <des beses>8( <ges ees'>4)_\markup { \italic "oben" } | % m.60
  des,8( aes,8 f8) | % m.61

  % Page 4 (p06), System 5 (m. 62-68)
  <des beses>8( <ges ees'>4) | % m.62
  des,8( aes,8 f8) | % m.63
  <des beses>8( <ges ees'>4) | % m.64
  des,8( aes,8 f8) | % m.65
  <des beses>8( <ges ees'>4) | % m.66
  <des, f des'>4. | % m.67
  r16 c'16( bes16 aes16 bes16 c'16) | % m.68

  % Page 5 (p07), System 1 (m. 69-75)
  \tuplet 3/2 { bes16( c'16 bes16) } aes8~ aes8~ | % m.69
  aes4. | % m.70
  <des, des'>4. | % m.71
  r16 c'16( bes16 aes16 bes16 c'16) | % m.72
  \tuplet 3/2 { bes16( c'16 bes16) } aes8~ aes8~ | % m.73
  aes4. | % m.74
  <<
    { \voiceOne \tuplet 3/2 { des'16( ees'16 des'16) } g8~ g8~ | } % m.75
    \new Voice { \voiceTwo <bes, g!>4.\arpeggio | }
  >>
  \oneVoice

  % Page 5 (p07), System 2 (m. 76-82)
  g!4. | % m.76
  <<
    { \voiceOne \tuplet 3/2 { bes16(\( c'16 bes16) } g!8~ g8 | } % m.77
    \new Voice { \voiceTwo c4. | }
  >>
  \oneVoice
  c'4.\)^\markup { \italic "rit." } | % m.78
  \key f \minor
  f,8( c8 <aes c'>8 | % m.79
  <bes c'>8 g'4) | % m.80
  f,8( c8 <aes c'>8 | % m.81
  <bes c'>8 e'!4) | % m.82

  % Page 5 (p07), System 3 (m. 83-89)
  f,8( c8 <aes c'>8 | % m.83
  <bes c'>8 g'4) | % m.84
  f,8( c8 <aes c'>8 | % m.85
  <bes c'>8 g'4)_\markup { \italic "oben" } | % m.86
  \key f \major
  f,8( c8 <aes c'>8 | % m.87
  <bes c'>8 g'4) | % m.88
  f,8( c8 <a! c'>8 | % m.89

  % Page 5 (p07), System 4 (m. 90-96)
  <bes c'>8 e'4) | % m.90
  f,8( c8 <a c'>8 | % m.91
  <bes c'>8 g'4) | % m.92
  f,8( c8 <a~ c'>8) | % m.93
  <<
    { \voiceTwo a4. | } % m.94
    \new Voice { \voiceOne f'8( a'4) | }
  >>
  \oneVoice
  \repeat volta 2 {
    f,8(\( cis8 f8) | % m.95
    a8( cis'4)\) | % m.96

    % Page 5 (p07), System 5 (m. 97-104)
    f,8( c!8 f8 | % m.97
    a8 c'4) | % m.98
  }
  des4. | % m.99
  bes,4. | % m.100
  c,8 g,4 | % m.101
  r16 bes,16( aes,16 g,16 aes,16 bes,16) | % m.102
  c,8 g,4 | % m.103
  r16 bes,16( aes,16 g,16 aes,16 bes,16) | % m.104

  % Page 6 (p08), System 1 (m. 105-110)
  c,8 des8_\marcato( bes,8) | % m.105
  c8 des'8^\marcato( bes8) \clef treble | % m.106
  c'8 des''8_\marcato( bes'8) | % m.107
  c''4 c'8 \clef bass | % m.108
  \repeat volta 2 {
    <f, c a f'>4.\arpeggio | % m.109
    r16 e'16( d'16 c'16 d'16 e'16) | % m.110

    % Page 6 (p08), System 2 (m. 111-118)
    <<
      { \voiceOne \tuplet 3/2 { d'16( e'16 d'16) } c'8~ c'8~ | } % m.111
      \new Voice { \voiceTwo f4. | }
    >>
    \oneVoice
    c'4. | % m.112
  }
  <<
    { \voiceOne g16( a16 bes8) bes16( c'16 | } % m.113
    \new Voice { \voiceTwo <f, c>8\arpeggio r8 r8 | }
  >>
  \oneVoice
  d'8.) e'16( g'16 e'16) | % m.114
  \tuplet 3/2 { d'16( e'16 d'16) } c'8~ c'8~ | % m.115
  c'4. | % m.116
  <<
    { \voiceOne g16( a16 bes8) bes16( c'16 | } % m.117
    \new Voice { \voiceTwo <f, c>8\arpeggio r8 r8 | }
  >>
  \oneVoice
  d'8) e'16(\< g'16 f'16\> e'16)\! | % m.118

  % Page 6 (p08), System 3 (m. 119-126)
  \tuplet 3/2 { d'16(\> e'16 d'16) } c'8~ c'8~\! | % m.119
  c'4.\< | % m.120
  <f, c a f'>4.\!\arpeggio | % m.121
  r16 e'16( d'16 c'16 d'16 e'16) | % m.122
  <<
    { \voiceOne \tuplet 3/2 { d'16( e'16 d'16) } c'8~ c'8~ | } % m.123
    \new Voice { \voiceTwo f4. | }
  >>
  \oneVoice
  c'4.\> | % m.124
  <ees c' aes'>4.\!\arpeggio | % m.125
  r16 g'16( f'16 ees'16 f'16 g'16) | % m.126

  % Page 6 (p08), System 4 (m. 127-134)
  \tuplet 3/2 { f'16( g'16 f'16) } ees'8~ ees'8~ | % m.127
  ees'4. | % m.128
  <<
    { \voiceOne g16(\< a16 bes8) bes16( c'16 | } % m.129
    \new Voice { \voiceTwo c8 r8 r8 | }
  >>
  \oneVoice
  g'4)\! d'8 | % m.130
  <<
    { \voiceOne \tuplet 3/2 { d'16(\< e'16 d'16) } c'8~ c'8\! | } % m.131
    \new Voice { \voiceTwo f4. | }
  >>
  <<
    { \voiceOne r8 a8( d'8) | } % m.132
    \new Voice { \voiceTwo d4. | }
  >>
  \oneVoice
  <g d'>16( e'16 f'8) d'16( g16) | % m.133
  \tuplet 3/2 { <c g d'>16(\arpeggio e'16 d'16) } c'8 c8 | % m.134

  % Page 6 (p08), System 5 (m. 135-144)
  <f, c a>16(\arpeggio g16 f4)~ | % m.135
  \repeat volta 2 {
    f4. | % m.136
    <f, cis a>16(\arpeggio g16 f4)~ | % m.137
    f4. | % m.138
    <f, c! a>16(\arpeggio g16 f4)~ | % m.139
  }
  f8 r8 c8\fermata | % m.140
  f,16( c16 f16 a16 c'16 f'16 \clef treble | % m.141
  a'16) c'16( f'16 a'16 c''16 f''16 | % m.142
  a''4.) \clef bass | % m.143
  <f, c f>4.\fermata \bar "|." | % m.144
}

music = \new PianoStaff <<
  \new Staff = "right" \right
  \new Staff = "left" \left
>>

\score {
  \music
  \layout { }
}

\score {
  \unfoldRepeats { \music }
  \midi {
    \tempo 8 = 114
  }
}
