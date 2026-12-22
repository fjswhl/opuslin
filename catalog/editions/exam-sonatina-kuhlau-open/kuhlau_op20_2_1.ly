\version "2.26.0"

\header {
  title = "Sonatina in G major, Op. 20 No. 2 — I. Allegro"
  composer = "Friedrich Kuhlau (1786–1832)"
  tagline = ##f
}

upper = {
  \clef treble
  \key g \major
  \time 3/4
  \tempo "Allegro"

  \repeat volta 2 {
    g2\p( b4 | % m.1
    d'4.--) d'8-. d'-. d'-. | % m.2
    d'4( b g) | % m.3
    d'4.-- d'8-. d'-. d'-. | % m.4
    d'4(\cresc b g | % m.5
    c'4 a fis | % m.6
    d'2.\sf) | % m.7
    d'2.\f^\markup { \italic "ten." } | % m.8
    d'4.--\sf^\markup { \italic "ten." } d'8-.\dim d'-. d'-. | % m.9
    d'4.-- d'8-. d'-. d'-. | % m.10

    d'8(\< fis' a' g' fis' a' | % m.11
    c''8 b' a' c'' e'' b'\! | % m.12
    d''8\> cis'' c'' b' a' g' | % m.13
    fis'8 d' dis' e' eis' fis')\! | % m.14
    g'2\p( b'4 | % m.15
    d''4.--) d''8-. d''-. d''-. | % m.16
    d''4(\< b' g'\! | % m.17

    d''4.--\>) d''8-. d''-. d''-. | % m.18
    c''4(\< a' fis'\! | % m.19
    c'''4.->\>) c'''8-. c'''-. c'''-. | % m.20
    c'''4->(\> a'' fis'' | % m.21
    c''4 a' fis' | % m.22
    g'4-.\p)\! r8 <b' dis'' fis'' b''>8-.\f_\markup { \italic "risoluto." } <b' dis'' fis'' b''>-. <b' dis'' fis'' b''>-. | % m.23
    <b' dis'' fis'' b''>4-- <b' dis'' fis'' b''>-- <b' dis'' fis'' b''>-- | % m.24

    \tuplet 3/2 { r8 e'8(\p\cresc fis' } \tuplet 3/2 { g'8 a' b' } \tuplet 3/2 { cis''8 d'' dis'' } | % m.25
    \tuplet 3/2 { e''8-.)\< e''( fis'' } \tuplet 3/2 { g''8 a'' b'' } \tuplet 3/2 { cis'''8 d''' dis''' }\! | % m.26
    e'''4->\f) r8 b'8-. b'-. b'-. | % m.27
    b'4--(\dim g' e')\! | % m.28
    \tuplet 3/2 { r8 a'8(\p\cresc b' } \tuplet 3/2 { cis''8 d'' e'' } \tuplet 3/2 { fis''8 g'' gis'' } | % m.29

    \tuplet 3/2 { a''8-.)\< a''( b'' } \tuplet 3/2 { cis'''8 d''' e''' } \tuplet 3/2 { fis'''8 g''' gis''' }\! | % m.30
    a'''4->\f) r8 a'8-. a'-. a'-. | % m.31
    a'4--(\dim g' e')\! | % m.32
    \tuplet 3/2 { f'8(\p_\markup { \italic "legato." } a' d'' } \tuplet 3/2 { f''8 d'' a' } \tuplet 3/2 { f'8 a' d'' } | % m.33
    \tuplet 3/2 { f''8\cresc d'' a' } \tuplet 3/2 { f'8 a' d'' } \tuplet 3/2 { f''8 d'' a' } | % m.34

    \tuplet 3/2 { f'8\< a' d'' } \tuplet 3/2 { f''8 d'' a' } \tuplet 3/2 { f'8 a' d'' }\! | % m.35
    \tuplet 3/2 { e''8\f d'' gis' } \tuplet 3/2 { e'8 gis' d'' } \tuplet 3/2 { e''8\> d'' gis' }\! | % m.36
    \tuplet 3/2 { a'8\p cis'' e'' } \tuplet 3/2 { a''8 e'' cis'' } \tuplet 3/2 { a'8 cis'' e'' } | % m.37
    \tuplet 3/2 { a''8 e'' a' } \tuplet 3/2 { g''8\sf e'' a' } \tuplet 3/2 { f''8 e'' a' } | % m.38
    \tuplet 3/2 { e''8 cis'' a' } \tuplet 3/2 { g''8\sf e'' a' } \tuplet 3/2 { f''8 e'' a' } | % m.39

    \tuplet 3/2 { e''8 cis'' a' } \tuplet 3/2 { g''8\sf e'' a' } \tuplet 3/2 { f''8 d'' a' } | % m.40
    \tuplet 3/2 { e''8 cis'' a' }) a''8(\< gis'' a'' fis''\! | % m.41
    a''8\> gis'' a'' e'' g'' e'')\! | % m.42
    d''2--\p_\markup { \italic "dolce." }( fis''8. d''16-.) | % m.43
    e''2--( g''8. b'16-.) | % m.44
    b'2(\< cis''4\! | % m.45
    e''2->\> d''4-.)\! | % m.46

    \appoggiatura { d'''16 e''' } fis'''8-.\sf\> e'''-. d'''-. cis'''-. b''-. a''-. | % m.47
    g''8-. fis''-. e''-. d''-. cis''-. b'-.\! | % m.48
    a'4-.\< <a' a''>4-.( <a' a''>-.)\! | % m.49
    <a' a''>4.->(\> fis''8 g'' e''\! | % m.50
    d''4.--\p_\markup { \italic "dolce." }) d''8( fis'' d''-.) | % m.51
    e''4.-- e''8( g'' b'-.) | % m.52
    b'4.-- b'8\(\< d'' cis''\! | % m.53
    e''4->\>( e''16 d'' fis'' e'') d''4-.\)\! | % m.54
    \appoggiatura { d'''16 e''' } fis'''8-.\sf e'''-. d'''-. cis'''-. b''-. a''-. | % m.55

    \appoggiatura { g''16 a'' } b''8-.\sf\> a''-. g''-. fis''-. e''-. d''-.\! | % m.56
    e''4.->( fis''8 d'' e'' | % m.57
    \tuplet 3/2 { d''8\f) fis''( e'' } \tuplet 3/2 { d''8 cis'' e'' } \tuplet 3/2 { d''8 cis'' b' } | % m.58
    \tuplet 3/2 { a'8 gis' b' } \tuplet 3/2 { a'8 g' fis' } \tuplet 3/2 { a'8 g' e' } | % m.59
    \tuplet 3/2 { d'8 fis' e' } \tuplet 3/2 { d'8 cis' e' } \tuplet 3/2 { d'8 cis' b } \clef bass | % m.60
    \tuplet 3/2 { a8 gis b } \tuplet 3/2 { a8 g fis } \tuplet 3/2 { a8 g e) } | % m.61

    \tuplet 3/2 { d8-. e-. fis-. } \tuplet 3/2 { g8-. a-. b-. } \clef treble \tuplet 3/2 { cis'8-. d'-. e'-. } | % m.62
    \tuplet 3/2 { fis'8-.\dim g'-. a'-. } \tuplet 3/2 { b'8-. cis''-. d''-. } \tuplet 3/2 { e''8-. fis''-. g''-. } | % m.63
    gis''16( a'' b'' a'' d''4 fis''8.-- e''16 | % m.64
    \tuplet 3/2 { d''8-.) fis''( e'' } \tuplet 3/2 { d''8 cis'' e'' } \tuplet 3/2 { d''8 cis'' b' } | % m.65
    a'8-.) r8 <a' a''>4.->\f(\> cis''8\! | % m.66

    \tuplet 3/2 { d''8-.) fis'''(\p e''' } \tuplet 3/2 { d'''8 cis''' e''' } \tuplet 3/2 { d'''8 cis''' b'' } | % m.67
    a''8-.) r8 <a'' a'''>4.->\f(\> cis'''8\! | % m.68
    d'''8-.) d'''(_\markup { \italic "poco a poco dim." } cis''' d''' e''' d''' | % m.69
    c'''8-.) c'''( b'' c''' d''' c''' | % m.70
    a''8-.) a''( gis'' a'' b'' a'' | % m.71
    fis''8-.) d''( cis'' d'' e'' d'' | % m.72

    c''8-.) c''( b' c'' d'' c'' | % m.73
    a'8-.) a'( gis' a' b' a' | % m.74
    fis'8-.) fis'--( c'') b'-. a'-. g'-. | % m.75
    fis'8-. e'-. d'-. c'-. b-. a-. | % m.76
  }

  % Development
  g2\p( b4 | % m.77
  d'4.--) d'8-. d'-. d'-. | % m.78
  d'4( b g) | % m.79
  d'4.-- d'8-. d'-. d'-. | % m.80
  d'4(\cresc bes g | % m.81

  d'4 bes g | % m.82
  ees'2.\sf) | % m.83
  <c' ees'>2.\sf^\markup { \italic "ten." } | % m.84
  ees'4.--\sf^\markup { \italic "ten." } ees'8-. ees'-. ees'-. | % m.85
  ees'4.--\dim ees'8-. ees'-. ees'-. | % m.86
  dis'4-.\p(\cresc dis'-. dis'-. | % m.87
  dis'4-. dis'-. dis'-.) | % m.88
  e'2\p( gis'4 | % m.89
  b'4.--) b'8-. b'-. b'-. | % m.90
  b'4(\< gis' e'\! | % m.91

  d''4.--\>) d''8-. d''-. d''-. | % m.92
  e''4(\< c'' a'\! | % m.93
  a''4.->\>) a''8-. a''-. a''-. | % m.94
  a''4->(\> fis'' dis'' | % m.95
  a'4 fis' dis' | % m.96
  e'4-.\p)\! r8 <g' b' d'' g''>8-.\f_\markup { \italic "risoluto." } <g' b' d'' g''>-. <g' b' d'' g''>-. | % m.97
  <g' b' d'' g''>4-- <g' b' d'' g''>-- <g' b' d'' g''>-- | % m.98

  \tuplet 3/2 { r8 c'8(\p\cresc d' } \tuplet 3/2 { e'8 f' g' } \tuplet 3/2 { a'8 ais' b' } | % m.99
  \tuplet 3/2 { c''8-.)\< c''( d'' } \tuplet 3/2 { e''8 f'' g'' } \tuplet 3/2 { a''8 ais'' b'' }\! | % m.100
  c'''4--\f) r8 g'8-. g'-. g'-. | % m.101
  g'4--(\dim e' c')\! | % m.102
  \tuplet 3/2 { r8 g'8(\p\cresc a' } \tuplet 3/2 { b'8 c'' d'' } \tuplet 3/2 { e''8 f'' fis'' } | % m.103
  \tuplet 3/2 { g''8-.)\< g''( a'' } \tuplet 3/2 { b''8 c''' d''' } \tuplet 3/2 { e'''8 f''' fis''' }\! | % m.104

  g'''4->\f) r8 g'8-. g'-. g'-. | % m.105
  g'4--(\dim f' d')\! | % m.106
  \tuplet 3/2 { e'8(\p_\markup { \italic "legato." } g' c'' } \tuplet 3/2 { e''8 c'' g' } \tuplet 3/2 { e'8 g' c'' } | % m.107
  \tuplet 3/2 { e''8\cresc c'' g' } \tuplet 3/2 { e'8 g' c'' } \tuplet 3/2 { e''8 c'' g' } | % m.108
  \tuplet 3/2 { e'8\< g' c'' } \tuplet 3/2 { e''8 c'' g' } \tuplet 3/2 { e'8 g' c'' }\! | % m.109
  \tuplet 3/2 { e''8\f d'' gis' } \tuplet 3/2 { e'8 gis' d'' } \tuplet 3/2 { e''8\> d'' gis' }\! | % m.110

  \tuplet 3/2 { a'8\p cis'' e'' } \tuplet 3/2 { a''8 e'' cis'' } \tuplet 3/2 { a'8 cis'' e'' } | % m.111
  \tuplet 3/2 { a''8\cresc e'' cis'' } \tuplet 3/2 { a'8 cis'' e'' } \tuplet 3/2 { a''8 e'' cis'' } | % m.112
  \tuplet 3/2 { a'8\< cis'' e'' } \tuplet 3/2 { a''8 e'' cis'' } \tuplet 3/2 { a'8 cis'' e'' }\! | % m.113
  \tuplet 3/2 { a''8\f e'' cis'' } \tuplet 3/2 { a'8 cis'' e'' } \tuplet 3/2 { a''8 e'' cis'' } | % m.114
  \tuplet 3/2 { d''8\p fis'' a'' } \tuplet 3/2 { d'''8 a'' fis'' } \tuplet 3/2 { d''8 fis'' a'' } | % m.115
  \tuplet 3/2 { d'''8\f a'' fis'' } \tuplet 3/2 { d''8 fis'' a'' } \tuplet 3/2 { d'''8\> a'' fis'' }\! | % m.116

  \tuplet 3/2 { d''8\p g'' bes'' } \tuplet 3/2 { d'''8 bes'' g'' } \tuplet 3/2 { d''8 g'' bes'' } | % m.117
  \tuplet 3/2 { b''8\f a'' g'' } \tuplet 3/2 { cis''8 g'' a'' } \tuplet 3/2 { b''8 a'' g'' } | % m.118
  \tuplet 3/2 { d''8\p fis'' a'' } \tuplet 3/2 { d'''8 a'' fis'' } \tuplet 3/2 { d''8 fis'' a'' } | % m.119
  \tuplet 3/2 { d'''8 a'' d'' } \tuplet 3/2 { c'''8\sf a'' d'' } \tuplet 3/2 { bes''8 a'' d'' } | % m.120
  \tuplet 3/2 { a''8 fis'' d'' } \tuplet 3/2 { c'''8\sf a'' d'' } \tuplet 3/2 { bes''8 a'' d'' } | % m.121
  \tuplet 3/2 { a''8 fis'' d'' } \tuplet 3/2 { c'''8\sf a'' d'' } \tuplet 3/2 { bes''8 g'' d'' } | % m.122

  \tuplet 3/2 { a''8 fis'' d'' }) \tuplet 3/2 { d'''8(\< cis''' c''' } \tuplet 3/2 { b''8 a'' g'' }\! | % m.123
  \tuplet 3/2 { fis''8\> e'' d'' } \tuplet 3/2 { cis''8 e'' d'' } \tuplet 3/2 { b'8 c'' a') }\! | % m.124
  % Recapitulation (second group in G major)
  g'2--\p_\markup { \italic "dolce." }( b'8. g'16-.) | % m.125
  a'2--( c''8. e'16-.) | % m.126
  e'2(\< fis'4\! | % m.127
  a'2->\> g'4-.)\! | % m.128
  \appoggiatura { g''16 a'' } b''8-.\sf\> a''-. g''-. fis''-. e''-. d''-. | % m.129
  c''8-. b'-. a'-. g'-. fis'-. e'-.\! | % m.130

  d'4-.\< <d' d''>4-.( <d' d''>-.)\! | % m.131
  <d' d''>4.->(\> b'8 c'' a'\! | % m.132
  g'4.--\p_\markup { \italic "dolce." }) g'8( b' g'-.) | % m.133
  a'4.-- a'8( c'' e'-.) | % m.134
  e'4.-- e'8\(\< g' fis'\! | % m.135
  a'4->\>( a'16 g' b' a') g'4-.\)\! | % m.136
  \appoggiatura { g''16 a'' } b''8-.\sf a''-. g''-. fis''-. e''-. d''-. | % m.137
  \appoggiatura { c''16 d'' } e''8-.\sf\> d''-. c''-. b'-. a'-. g'-.\! | % m.138
  a'4.->( b'8 g' a' | % m.139

  \tuplet 3/2 { g'8\f) b''( a'' } \tuplet 3/2 { g''8 fis'' a'' } \tuplet 3/2 { g''8 fis'' e'' } | % m.140
  \tuplet 3/2 { d''8 cis'' e'' } \tuplet 3/2 { d''8 c'' b' } \tuplet 3/2 { d''8 c'' a' } | % m.141
  \tuplet 3/2 { g'8 b' a' } \tuplet 3/2 { g'8 fis' a' } \tuplet 3/2 { g'8 fis' e' } | % m.142
  \tuplet 3/2 { d'8 cis' e' } \tuplet 3/2 { d'8 c' b } \tuplet 3/2 { d'8 c' a) } | % m.143
  \tuplet 3/2 { g8-. a-. b-. } \tuplet 3/2 { c'8-. d'-. e'-. } \tuplet 3/2 { fis'8-. g'-. a'-. } | % m.144
  \tuplet 3/2 { b'8-.\dim c''-. d''-. } \tuplet 3/2 { e''8-. fis''-. g''-. } \tuplet 3/2 { a''8-. b''-. c'''-. } | % m.145

  cis'''16( d''' e''' d''' g''4 b''8.-- a''16 | % m.146
  \tuplet 3/2 { g''8-.) b''(\p a'' } \tuplet 3/2 { g''8 fis'' a'' } \tuplet 3/2 { g''8 fis'' e'' } | % m.147
  d''8-.) r8 <d'' d'''>4.->\f(\> fis''8\! | % m.148
  \tuplet 3/2 { g''8-.) b''(\p a'' } \tuplet 3/2 { g''8 fis'' a'' } \tuplet 3/2 { g''8 fis'' e'' } | % m.149
  d''8-.) r8 <d' d''>4.->\f(\> fis'8\! | % m.150
  g'8-.)\p g'( fis' g' a' g' | % m.151

  b'8-.) b'( ais' b' c'' b' | % m.152
  d''8-.)\cresc d''( cis'' d'' e'' d'' | % m.153
  g''8-.) g''( fis'' g'' a'' g'' | % m.154
  \tuplet 3/2 { b''8\f) g'' b'' } \tuplet 3/2 { d'''8 b'' d''' } \tuplet 3/2 { g'''8\> d''' b'' }\! | % m.155
  \tuplet 3/2 { d'''8\> b'' g'' } \tuplet 3/2 { b''8\> g'' d'' } \tuplet 3/2 { g''8 d'' b' }\! | % m.156
  g'4-. <g' b' d'' g''>4-. <g' b' d'' g''>-. | % m.157
  <g' b' d'' g''>4-. r r \bar "|." | % m.158
}

lower = {
  \clef bass
  \key g \major
  \time 3/4

  \repeat volta 2 {
    g,2( b,4 | % m.1
    d4.--) d8-. d-. d-. | % m.2
    d4( b, g,) | % m.3
    d4.-- d8-. d-. d-. | % m.4
    d4( b, g, | % m.5
    c4 a, fis, | % m.6
    d2.) | % m.7
    <g, d g b>2. | % m.8
    << { <d fis a>2.~ } \\ { d,2.~ } >> | % m.9
    << { <d fis a>4 r r } \\ { d,4 r r } >> | % m.10

    R2. | % m.11
    R2. | % m.12
    R2. | % m.13
    R2. | % m.14
    <g b>8_\markup { \italic "legato." } d' <g b> d' <g b> d' | % m.15
    <g b>8 d' <g b> d' <g b> d' | % m.16
    <g b>8 d' <g b> d' <g b> d' | % m.17

    <g b>8 d' <g b> d' <g b> d' | % m.18
    <fis c'>8 d' <fis c'> d' <fis c'> d' | % m.19
    <fis c'>8 d' <fis c'> d' <fis c'> d' | % m.20
    <fis c'>8 ees' <fis c'> ees' <fis c'> ees' | % m.21
    <fis c'>8 ees' <fis c'> ees' <fis c'> ees' | % m.22
    <g b d'>4 r8 <b, b>8-. <b, b>-. <b, b>-. | % m.23
    <b, b>4-- <b, b>-- <b, b>-- | % m.24

    <e g b>4-. r r | % m.25
    <e g b>4-. r r | % m.26
    \tuplet 3/2 { e8( g b } \tuplet 3/2 { e8 g b } \tuplet 3/2 { e8 g b } | % m.27
    \tuplet 3/2 { e8 g b } \tuplet 3/2 { e8 g b } \tuplet 3/2 { e8 g b) } | % m.28
    <cis g a>4-. r r | % m.29

    <cis g a>4-. r r | % m.30
    \tuplet 3/2 { cis8( g a } \tuplet 3/2 { cis8 g a } \tuplet 3/2 { cis8 g a } | % m.31
    \tuplet 3/2 { cis8 g a } \tuplet 3/2 { cis8 g a } \tuplet 3/2 { cis8 g a) } | % m.32
    <d f a>4 r r | % m.33
    d4-. f-. a-. | % m.34

    d'2. | % m.35
    <bes, bes>2.(\sf | % m.36
    <a, a>4-.) r r | % m.37
    r4 cis'4( d' | % m.38
    a4-.) cis'4( d' | % m.39

    a4-.) cis'4( d' | % m.40
    a4-.) r r | % m.41
    R2. \clef treble | % m.42
    <d' fis'>4-.( <d' fis'>-.) r | % m.43
    <d' g' b'>4-.( <d' g' b'>-.) r | % m.44
    <d' e' g'>4-.( <d' e' g'>-.) r | % m.45
    <d' fis'>4-.( <d' fis'>-.) r | % m.46

    \grace { s16 s16 } R2. | % m.47
    R2. | % m.48
    r4 <cis' e' g'>4-.( <d' fis'>-.) | % m.49
    <a cis' e'>2 r4 | % m.50
    <d' fis'>4-.( <d' fis'>-.) r | % m.51
    <d' g' b'>4-.( <d' g' b'>-.) r | % m.52
    <d' e' g'>4-.( <d' e' g'>-.) r | % m.53
    <d' fis'>4-.( <d' fis'>-.) r | % m.54
    \grace { s16 s16 } R2. | % m.55

    \grace { s16 s16 } R2. | % m.56
    r4 g'4-. <a cis' g'>4( | % m.57
    <d' fis'>4) r r | % m.58
    r4 r \clef bass \tuplet 3/2 { a,8( b, cis } | % m.59
    d4-.) r r | % m.60
    r4 r \tuplet 3/2 { a,,8( b,, cis, } | % m.61

    d,4-.) r r | % m.62
    R2. | % m.63
    r4 <a fis'>4(\< <a cis' g'>4\> | % m.64
    <d' fis'>4-.)\! r r | % m.65
    \tuplet 3/2 { r8 a8( cis' } \tuplet 3/2 { e'8 cis' a } \tuplet 3/2 { g'8 e' a } | % m.66

    <d' fis'>4-.) r r \clef treble | % m.67
    \tuplet 3/2 { r8 a'8( cis'' } \tuplet 3/2 { e''8 cis'' a' } \tuplet 3/2 { g''8 e'' a' } | % m.68
    <d'' fis''>4-.) r r | % m.69
    <d' fis' a' c''>4-. r r | % m.70
    <d' fis' a' c''>4-. r r | % m.71
    <d' fis' a' c''>4-. r r \clef bass | % m.72

    <d fis a c'>4-. r r | % m.73
    <d fis a c'>4-. r r | % m.74
    <d fis a c'>4-. r r | % m.75
    R2. | % m.76
  }

  % Development
  g,2( b,4 | % m.77
  d4.--) d8-. d-. d-. | % m.78
  d4( b, g,) | % m.79
  d4.-- d8-. d-. d-. | % m.80
  d4( bes, g, | % m.81

  d4 bes, g, | % m.82
  ees2.) | % m.83
  <aes, ees aes>2. | % m.84
  << { <ees g bes>2.~ } \\ { ees,2.~ } >> | % m.85
  << { <ees g bes>4 r r } \\ { ees,4 r r } >> | % m.86
  <b, fis a>4-.( <b, fis a>-. <b, fis a>-. | % m.87
  <b, fis a>4-. <b, fis a>-. <b, fis a>-.) | % m.88
  <e gis>8_\markup { \italic "legato." } b <e gis> b <e gis> b | % m.89
  <e gis>8 b <e gis> b <e gis> b | % m.90
  <e gis>8 b <e gis> b <e gis> b | % m.91

  <e gis>8 b <e gis> b <e gis> b | % m.92
  <e a>8 c' <e a> c' <e a> c' | % m.93
  <e a>8 c' <e a> c' <e a> c' | % m.94
  <fis a>8 c' <fis a> c' <fis a> c' | % m.95
  <fis a>8 c' <fis a> c' <fis a> c' | % m.96
  <e g b>4 r8 <g, f g>8-. <g, f g>-. <g, f g>-. | % m.97
  <g, f g>4-- <g, f g>-- <g, f g>-- | % m.98

  <c e g>4-. r r | % m.99
  <c e g>4-. r r | % m.100
  \tuplet 3/2 { c8( e g } \tuplet 3/2 { c8 e g } \tuplet 3/2 { c8 e g } | % m.101
  \tuplet 3/2 { c8 e g } \tuplet 3/2 { c8 e g } \tuplet 3/2 { c8 e g) } | % m.102
  <b, f g>4-. r r | % m.103
  <b, f g>4-. r r | % m.104

  \tuplet 3/2 { b,8( f g } \tuplet 3/2 { b,8 f g } \tuplet 3/2 { b,8 f g } | % m.105
  \tuplet 3/2 { b,8 f g } \tuplet 3/2 { b,8 f g } \tuplet 3/2 { b,8 f g) } | % m.106
  <c e g>4 r r | % m.107
  c4-. e-. g-. | % m.108
  c'2. | % m.109
  <bes, bes>2.(\sf | % m.110

  <a, a>4-.) r r | % m.111
  a,4-. cis-. e-. | % m.112
  a2. | % m.113
  <g g'>2.(\sf | % m.114
  <fis fis'>4-.) r r | % m.115
  <c c'>2.(\sf | % m.116

  <bes, bes>4-.) r r | % m.117
  <cis cis'>2.(\sf | % m.118
  <d d'>4-.) r r | % m.119
  r4 \clef treble fis'4( g' | % m.120
  d'4-.) fis'4( g' | % m.121
  d'4-.) fis'4( g' | % m.122

  d'4-.) r r | % m.123
  R2. \clef bass | % m.124
  % Recapitulation
  <g b>4-.( <g b>-.) r | % m.125
  <g c' e'>4-.( <g c' e'>-.) r | % m.126
  <g a c'>4-.( <g a c'>-.) r | % m.127
  <g b>4-.( <g b>-.) r | % m.128
  \grace { s16 s16 } R2. | % m.129
  R2. | % m.130

  r4 <fis a c'>4-.( <g b>-.) | % m.131
  <d fis a>2 r4 | % m.132
  <g b>4-.( <g b>-.) r | % m.133
  <g c' e'>4-.( <g c' e'>-.) r | % m.134
  <g a c'>4-.( <g a c'>-.) r | % m.135
  <g b>4-.( <g b>-.) r | % m.136
  \grace { s16 s16 } R2. | % m.137
  \grace { s16 s16 } R2. | % m.138
  r4 c'4-. <d fis c'>4( | % m.139

  <g b>4) r r | % m.140
  r4 r \tuplet 3/2 { d8( e fis } | % m.141
  g4-.) r r | % m.142
  r4 r \tuplet 3/2 { d,8( e, fis, } | % m.143
  g,4-.) r r | % m.144
  R2. | % m.145

  r4 \clef treble <d' b'>4(\< <d' fis' c''>4\> | % m.146
  <g' b'>4-.)\! r r | % m.147
  \tuplet 3/2 { r8 d'8( fis' } \tuplet 3/2 { a'8 fis' d' } \tuplet 3/2 { c''8 a' d' } | % m.148
  <g' b'>4-.) r r \clef bass | % m.149
  \tuplet 3/2 { r8 d8( fis } \tuplet 3/2 { a8 fis d } \tuplet 3/2 { c'8 a d } | % m.150
  <g b>4-.) r r | % m.151

  <d g b>4-. r r | % m.152
  <d g b>4-. r r | % m.153
  <d g b>4-. r r | % m.154
  <d g b>4-. <d g b>-. <d g b>-. | % m.155
  <d g b>4-. <d g b>-. <d g b>-. | % m.156
  <d g b>4-. <g, g>4-. <g, g>-. | % m.157
  <g, g>4-. r r \bar "|." | % m.158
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
    \tempo 4 = 126
  }
}
