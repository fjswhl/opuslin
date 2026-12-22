\version "2.26.0"

\header {
  title = "Sonatina in G major, Op. 20 No. 2 — III. Allegro scherzando"
  composer = "Friedrich Kuhlau (1786–1832)"
  tagline = ##f
}

upper = {
  \clef treble
  \key g \major
  \time 6/8
  \tempo "Allegro scherzando"
  \partial 8
  b'16( c'' | % m.0
  d''8-.\p) g'-. g'-. \acciaccatura a'8 g'8-.( fis'-. g'-.) | % m.1
  b'4(\> a'8 g'4-.)\! b'16( c'' | % m.2
  d''8-.\cresc) g'-. e''16( fis'' g''8-.) g'-. g''16( a'' | % m.3
  b''8-.\> a''-. g''-. fis''-. e''-. d''-.\!) | % m.4
  c''8-.\p c''16( b' d'' c'' b'8-.) b'16( a' c'' b' | % m.5
  a'8-.) a'16( gis' b' a' g'8-.) g'16( fis' a' g' | % m.6
  fis'8-.) fis'-. fis'-. fis'16(\> a' g' fis' g' e'\! | % m.7
  d'8-.)\p r r r d'16( g' b' g' | % m.8
  d'8-.) r r r d'16( g' b' g' | % m.9
  d'8-.)\cresc g'16( b' d'' b' g'8-.) b'16( d'' g'' d'' | % m.10
  c''16\> b' a' g' fis' e'\! \tuplet 7/6 { d'16\< e' fis' g' a' b' c''\! } | % m.11
  d''8-.\p) g'-. g'-. \acciaccatura a'8 g'8-.( fis'-. g'-.) | % m.12
  b'4(\> a'8 g'4-.)\! b'16( c'' | % m.13
  d''8-.\cresc) g'-. e''16( fis'' g''8-.) g'-. g''16( a'' | % m.14
  b''8-.\> a''-. g''-. fis''-. e''-. d''-.\!) | % m.15
  c''8-.\p c''16( b' d'' c'' b'8-.) b'16( a' c'' b' | % m.16
  a'8-.) a'16( gis' b' a' g'8-.) g''16( fis'' a'' g'' | % m.17
  f''8-.) f''16( e'' g'' f'' e''8-.) e''16( d'' f'' e'' | % m.18
  d''8-.) d''16( cis'' e'' d'' c''8-.) e''16(\< dis'' e'' f''\! | % m.19
  g''8-.\cresc) g'-. a''16( b'' c'''8-.) g'-. c'''16( d''' | % m.20
  <e'' e'''>8-.\ff) <e'' e'''>-. <e'' e'''>-. <e'' e'''>-. <e'' e'''>-. <e'' e'''>-. | % m.21
  <d'' d'''>8(\f c'''16 b'' a'' g'' b''8\sf a''16 g'' fis'' e'' | % m.22
  d''8-.) <d' d''>-. <d' d''>-. <d' d''>4-- r8 | % m.23
  r4. \grace s8 r4. | % m.24
  c'4(\> d'8 ees'4-.)\! r8 | % m.25
  << { c''4(\pp d''8 ees''4-.) } \\ { g'4.~ g'4 } >> r8 | % m.26
  r4. \grace s8 r4. | % m.27
  << { fis'4(\< g'8 a'4-.)\! } \\ { <c' ees'>4.~ <c' ees'>4 } >> r8 | % m.28
  << { fis''4(\pp g''8 a''4-.) } \\ { <c'' ees''>4.~ <c'' ees''>4 } >> a''16(\< bes'' | % m.29
  c'''8-.\mf)\! fis''-. r r4 a'16( bes' | % m.30
  c''8-.) fis'-. r r4 d''8-.\p | % m.31
  \acciaccatura e''8 d''8-.( cis''-. d''-.) d''-.\dim d''-. d''-. | % m.32
  \acciaccatura e''8 d''8-.( cis''-. d''-.) \acciaccatura e''8 d''8-.( cis''-. d''-.) | % m.33
  \acciaccatura d''8 bes''8-.(\! r a''-. g''-. r f''-. | % m.34
  ees''8-.) r ees''-. \acciaccatura f''8 ees''8-.( d''-. ees''-.) | % m.35
  g''8-.( r f''-. ees''-. r d''-. | % m.36
  c''8-.) r c''-. \acciaccatura d''8 c''8-.( b'-. c''-.) | % m.37
  f''8-.( r ees''-. d''-. r c''-. | % m.38
  bes'8-.) d'''16(\f\> c''' bes'' a'' g'' f'' ees'' d'' c'' bes' | % m.39
  a'16 g' f' ees' d' c' bes8-.)\! g16(\p a bes g | % m.40
  a8-.) f'''16(\f\> ees''' d''' c''' bes'' a'' g'' f'' ees'' d'' | % m.41
  c''16 bes' a' g' f' ees' d'8-.)\! c'16(\p d' ees' c' | % m.42
  d'8-.) bes16( c' d' ees' f' g' a' bes' c'' d'' | % m.43
  ees''16 f'' g'' aes'' bes'' c''' d'''8-.) d'''-. d'''-. | % m.44
  ees'''8-. g'''16(\> f''' ees''' d''' c''' bes'' a'' g'' f'' ees'' | % m.45
  d''16 c'' bes' a' g' fis' ees' g' d' g' cis' g'\! | % m.46
  g'16-.)\cresc_\markup { \italic "assai." } d'( g' b' d'' c'' bes'-. g' bes' d'' g'' cis'' | % m.47
  d''16-.) d''( g'' b'' d''' c''' bes''-. g'' bes'' d''' g''' cis''' | % m.48
  d'''8-.\f) c'''16( d''' ees'''8-.) a''16(\> bes'' c'''8-.) fis''16( g'' | % m.49
  a''8-.\dim) c''16( d'' ees''8-.) a'16( bes' c''8-.) fis'16( g' | % m.50
  a'8-.\p) d'16(\< ees' e' f' fis' g' gis' a' bes' b' | % m.51
  c''8-.->\! ) eis'16(\< fis' g' gis' a' bes' b' c'' cis'' d'' | % m.52
  ees''4.->\! e''4. | % m.53
  a'4.\> d''4\fermata\!) b'16(\< c'' | % m.54
  d''8-.\p\!) g'-. g'-. \acciaccatura a'8 g'8-.( fis'-. g'-.) | % m.55
  b'4(\> a'8 g'4-.)\! b'16( c'' | % m.56
  d''8-.\cresc) g'-. e''16( fis'' g''8-.) g'-. g''16( a'' | % m.57
  b''8-.\> a''-. g''-. fis''-. e''-. d''-.\!) | % m.58
  c''8-.\p c''16( b' d'' c'' b'8-.) b'16( a' c'' b' | % m.59
  a'8-.) a'16( gis' b' a' g'8-.) g'16( fis' a' g' | % m.60
  fis'8-.) fis'-. fis'-. fis'16(\> a' g' fis' g' e'\! | % m.61
  d'8-.)\p r r r d'16( g' b' g' | % m.62
  d'8-.) r r r d'16( g' b' g' | % m.63
  d'8-.)\cresc g'16( b' d'' b' g'8-.) b'16( d'' g'' d'' | % m.64
  c''16\> b' a' g' fis' e'\! \tuplet 7/6 { d'16\< e' fis' g' a' b' c''\! } | % m.65
  d''8-.\p) g'-. g'-. \acciaccatura a'8 g'8-.( fis'-. g'-.) | % m.66
  b'4(\> a'8 g'4-.)\! b'16( c'' | % m.67
  d''8-.\cresc) g'-. e''16( fis'' g''8-.) g'-. g''16( a'' | % m.68
  b''8-.\> a''-. g''-. fis''-. e''-. d''-.\!) | % m.69
  c''8-.\p c''16( b' d'' c'' b'8-.) b'16( a' c'' b' | % m.70
  a'8-.) a'16( gis' b' a' g'8-.) g''16( fis'' a'' g'' | % m.71
  f''8-.) f''16( e'' g'' f'' e''8-.) e''16( d'' f'' e'' | % m.72
  d''8-.) d''16( cis'' e'' d'' c''8-.) e''16(\< dis'' e'' f''\! | % m.73
  g''8-.\cresc) g'-. a''16( b'' c'''8-.) g'-. c'''16( d''' | % m.74
  <e'' e'''>8-.) <e'' e'''>-. <e'' e'''>-. <e'' e'''>-. <e'' e'''>-. <e'' e'''>-. | % m.75
  <e'' e'''>4--\f\cresc <e'' e'''>8-. <e'' e'''>4-- <e'' e'''>8-. | % m.76
  <e'' e'''>4-- <e'' e'''>8-. <e'' e'''>4-- <e'' e'''>8-. | % m.77
  <e'' e'''>4\sf b''8-.\p \acciaccatura c'''8 b''8-.( ais''-. b''-.) | % m.78
  r4 b'8-.\dim \acciaccatura c''8 b'8-.( ais'-. b'-.) | % m.79
  r4 b'8-. \acciaccatura c''8 b'8-.( ais'-. b'-.) | % m.80
  \acciaccatura c''8 b'8-.( ais'-. b'-.) \acciaccatura c''8 b'8-.( ais'-. b'-.) | % m.81
  \acciaccatura b'8 g''8--(\p r fis''-. e''-. r d''-. | % m.82
  c''8-.) r c''-. \acciaccatura d''8 c''8-.( b'-. c''-.) | % m.83
  e''8--( r d''-. c''-. r b'-. | % m.84
  a'8-.) r a'-. \acciaccatura b'8 a'8-.( gis'-. a'-.) | % m.85
  d''8--( r c''-. b'-. r a'-. | % m.86
  g'8-.) b''16(\f\> a'' g'' fis'' e'' d'' c'' b' a' g' | % m.87
  \stemUp fis'16[ e' d' c' \change Staff = "lower" b16 a] \voiceOne g8-.)\! fis16(\p g a g | % m.88
  fis8-.) \change Staff = "upper" \oneVoice \stemNeutral e'''16(\f\> d''' c''' b'' a'' g'' fis'' e'' d'' c'' | % m.89
  b'16 a' g' fis' e' d' c'8-.)\! b16(\p c' d' c' | % m.90
  b8-.) a'''16(\f\> g''' f''' e''' d''' c''' b'' a'' g'' f'' | % m.91
  e''16 d'' c'' b' a' g' fis'8-.)\! e'16(\p fis' g' fis' | % m.92
  e'8-.) e'8( c''-.) r cis'8(\cresc ais'-.) | % m.93
  r8 d'8( b'-.) r fis'8( d''-.) | % m.94
  <g' d'' g''>8-. b''16(\f\> a'' g'' fis'' e'' d'' c'' b' a' g' | % m.95
  \stemUp fis'16[ e' d' c' \change Staff = "lower" b16 a] \voiceOne g8-.)\! fis16(\p g a g | % m.96
  fis8-.) \change Staff = "upper" \oneVoice \stemNeutral e'''16(\f\> d''' c''' b'' a'' g'' fis'' e'' d'' c'' | % m.97
  b'16 a' g' fis' e' d' c'8-.)\! b16(\p c' d' c' | % m.98
  b8-.) a'''16(\f\> g''' f''' e''' d''' c''' b'' a'' g'' f'' | % m.99
  e''16 d'' c'' b' a' g' fis'8-.)\! e'16(\p fis' g' fis' | % m.100
  e'8-.) e'8(\< c''-.) r d'8( b'-.)\! | % m.101
  r8 c'8(\< a'-.) r cis'8( ais'-.)\! | % m.102
  b'16(\f d' e' fis' g' a' b' g' a' b' c'' cis'' | % m.103
  d''16_\markup { \italic "poco a poco cresc." } b' c'' d'' e'' fis'' g'' d'' e'' fis'' g'' a'' | % m.104
  b''16 g'' a'' b'' c''' cis''' d''' b'' c''' d''' e''' fis''' | % m.105
  g'''16 fis''' e''' d''' c''' b'' a'' g'' fis'' g'' c''' b'') | % m.106
  a''2.~\startTrillSpan | % m.107
  \afterGrace a''2. { g''16([ a'']) } | % m.108
  g''4-.\stopTrillSpan r8 r4 r8 \clef bass | % m.109
  << { c'4.(\< ees'4.\> } \\ { g2.~ } >> | % m.110
  << { d'4-.\!) } \\ { g4 } >> r8 r4 r8 \clef treble | % m.111
  << { c''4.(\< ees''4.\> } \\ { g'2.~ } >> | % m.112
  << { d''4-.\!) } \\ { g'4 } >> r8 r4 r8 | % m.113
  << { c'''4.(\< ees'''4.\> } \\ { g''2.~ } >> | % m.114
  << { d'''4-.\!) } \\ { g''4 } >> r8 <fis'' a'' c'''>4-. r8 | % m.115
  <g'' b''>4-. r8 <ees'' fis'' a''>4-. r8 | % m.116
  <d'' g''>4-. r8 <fis' a' c''>4-. r8 | % m.117
  <g' b'>4-. r8 <ees' fis' a'>4-. r8 | % m.118
  <d' g'>4-. r8 \clef bass <fis a c'>4-.\p r8 | % m.119
  <g b>4-. r8 <ees fis a>4-. r8 | % m.120
  <d g>8-.\f g16(\< a b c' d'8-.\> b-. g-.\! | % m.121
  d8-.) r \clef treble <b g'>8-.\p <a fis'>-. r <c' a'>-. | % m.122
  <b g'>8-. g'16(\f\< a' b' c'' d''8-.\> b'-. g'-.\! | % m.123
  d'8-.) r <d'' g'' b''>8-.\p <d'' fis'' a''>-. r <d'' a'' c'''>-. | % m.124
  <d'' g'' b''>8-. g''16(\f\< a'' b'' c''' d'''8-.\> b''-. g''-.\! | % m.125
  d''8-.) r <b'' g'''>8-.\f <a'' fis'''>-. r <c''' a'''>-. | % m.126
  <b'' g'''>8-.\dim r <b'' g'''>8-. <a'' fis'''>-. r <c''' a'''>-. | % m.127
  <b'' g'''>8-.\p r <b'' g'''>8-. <a'' fis'''>-. r <c''' a'''>-. | % m.128
  <b'' g'''>4-. r8 <g' b' d'' g''>4-.\f r8 | % m.129
  <g' b' d'' g''>4-. r8 r4 \bar "|." % m.130
}

lower = {
  \clef bass
  \key g \major
  \time 6/8
  \partial 8
  r8 | % m.0
  r8 <g b d'>8-. <g b d'>-. \grace s8 <g b d'>8-. <g b d'>-. <g b d'>-. | % m.1
  <fis c' d'>4.( <g b d'>4-.) r8 | % m.2
  r8 <g b d'>8-. r r <g b d'>-. r | % m.3
  r8 <g b d'>8-. <g b d'>-. <g b d'>-. <g b d'>-. <g b d'>-. | % m.4
  <fis a d'>4-. r8 <g d'>4-. r8 | % m.5
  <c' d'>4-. r8 <b d'>4-. r8 | % m.6
  r8 <a d'>8-. <a d'>-. << { d'4( cis'8-.) } \\ { a4. } >> | % m.7
  r8 d16( g b g d8-.) r r | % m.8
  r8 d16( g b g d8-.) r r | % m.9
  R2. | % m.10
  R2. | % m.11
  r8 <g b d'>8-. <g b d'>-. \grace s8 <g b d'>8-. <g b d'>-. <g b d'>-. | % m.12
  <fis c' d'>4.( <g b d'>4-.) r8 | % m.13
  r8 <g b d'>8-. r r <g b d'>-. r | % m.14
  r8 <g b d'>8-. <g b d'>-. <g b d'>-. <g b d'>-. <g b d'>-. | % m.15
  <fis a d'>4-. r8 <g d'>4-. r8 | % m.16
  <c' d'>4-. r8 <b d'>4-. r8 \clef treble | % m.17
  <b g'>4-. r8 <c' g'>4-. r8 | % m.18
  <f' g'>4-. r8 <e' g'>4-. r8 | % m.19
  r8 <c' e' g'>8-. r r <c' e' g'>-. r | % m.20
  r8 <c' e' g'>8-. <c' e' g'>-. <cis' e' g'>-. <cis' e' g'>-. <cis' e' g'>-. | % m.21
  <d' fis' a'>4 r8 <c' e' g'>4( <g' b'>8 | % m.22
  <fis' a'>8) \clef bass d16( a d' a fis4--) d16( e | % m.23
  fis8-.) a,-. a,-. \acciaccatura b,8 a,8-.( gis,-. a,-.) | % m.24
  << { g4.~ g4 } \\ { ees4( d8 c4-.) } >> r8 | % m.25
  ees'4( d'8 c'4-.) ees16(\p\< f | % m.26
  g8-.\!) c-. c-. \acciaccatura d8 c8-.( b,-. c-.) | % m.27
  a4( g8 fis4-.) r8 \clef treble | % m.28
  a'4( g'8 fis'4-.) r8 | % m.29
  r4 d'16( e' fis'8-. c'-.) r | % m.30
  r4 \clef bass fis16( g a8-. d-.) r | % m.31
  \grace s8 R2. | % m.32
  \grace s8 r4. \grace s8 r4. | % m.33
  \grace s8 <g bes d'>8-.( r <g bes d'>-. <g bes d'>-. r <g bes d'>-. | % m.34
  <g c' ees'>8-.) r r \grace s8 r4. | % m.35
  <g c' ees'>8-.( r <g c' ees'>-. <g c' ees'>-. r <g c' ees'>-. | % m.36
  <c' ees' f'>8-.) r r \grace s8 r4. | % m.37
  <c' ees' f'>8-.( r <c' ees' f'>-. <c' ees' f'>-. r <c' ees' f'>-. | % m.38
  <bes d' f'>8-.) r r r4 r8 | % m.39
  r4 r8 r8 <c e>8-. <c e>-. | % m.40
  <ees f>8-. r r r4 r8 | % m.41
  r4 r8 r8 <f, f>8-. <f, f>-. | % m.42
  <bes, f>8-. r r r4 r8 | % m.43
  r4 r8 \clef treble r8 <bes' f'' aes''>8-.\f <bes' f'' aes''>-. | % m.44
  <ees'' g''>8-. r r r4 r8 | % m.45
  r4 r8 \clef bass r8 <ees, ees>8-. <ees, ees>-. | % m.46
  <d, d>4-. r8 <d, d>4-. r8 | % m.47
  <d, d>4-. r8 <d, d>4-. r8 | % m.48
  <d, d>4-. r8 r4 r8 | % m.49
  R2. | % m.50
  <d fis a c'>4-. r8 r4 r8 | % m.51
  <d fis a c'>4-. r8 r4 r8 | % m.52
  r8 <d fis a c'>8-. <d fis a c'>-. r <d fis a c'>-. <d fis a c'>-. | % m.53
  r8 <d fis a c'>8-. <d fis a c'>-. r4\fermata r8 | % m.54
  r8 <g b d'>8-. <g b d'>-. \grace s8 <g b d'>8-. <g b d'>-. <g b d'>-. | % m.55
  <fis c' d'>4.( <g b d'>4-.) r8 | % m.56
  r8 <g b d'>8-. r r <g b d'>-. r | % m.57
  r8 <g b d'>8-. <g b d'>-. <g b d'>-. <g b d'>-. <g b d'>-. | % m.58
  <fis a d'>4-. r8 <g d'>4-. r8 | % m.59
  <c' d'>4-. r8 <b d'>4-. r8 | % m.60
  r8 <a d'>8-. <a d'>-. << { d'4( cis'8-.) } \\ { a4. } >> | % m.61
  r8 d16( g b g d8-.) r r | % m.62
  r8 d16( g b g d8-.) r r | % m.63
  R2. | % m.64
  R2. | % m.65
  r8 <g b d'>8-. <g b d'>-. \grace s8 <g b d'>8-. <g b d'>-. <g b d'>-. | % m.66
  <fis c' d'>4.( <g b d'>4-.) r8 | % m.67
  r8 <g b d'>8-. r r <g b d'>-. r | % m.68
  r8 <g b d'>8-. <g b d'>-. <g b d'>-. <g b d'>-. <g b d'>-. | % m.69
  <fis a d'>4-. r8 <g d'>4-. r8 | % m.70
  <c' d'>4-. r8 <b d'>4-. r8 \clef treble | % m.71
  <b g'>4-. r8 <c' g'>4-. r8 | % m.72
  <f' g'>4-. r8 <e' g'>4-. r8 | % m.73
  r8 <c' e' g'>8-. r r <c' e' g'>-. r | % m.74
  r8 <c' e' g'>8-. <c' e' g'>-. <c' e' gis'>-. <c' e' gis'>-. <c' e' gis'>-. | % m.75
  <c' e' a'>4-- <c' e' a'>8-. <c' e' a'>4-- <c' e' a'>8-. | % m.76
  <c' e' ais'>4-- <c' e' ais'>8-. <c' e' ais'>4-- <c' e' ais'>8-. | % m.77
  <b~ g' b'>2.( | % m.78
  <b~ fis' a'>2. | % m.79
  <b~ e' g'>2. | % m.80
  \grace s8 <b dis' fis'>4-.) r8 r4 r8 \clef bass | % m.81
  \grace s8 <g b d'>8-.( r <g b d'>-. <g b d'>-. r <g b d'>-. | % m.82
  <g c' e'>8-.) r r \grace s8 r4. | % m.83
  <g c' e'>8-.( r <g c' e'>-. <g c' e'>-. r <g c' e'>-. | % m.84
  <fis c' d'>8-.) r r \grace s8 r4. | % m.85
  <fis c' d'>8-.( r <fis c' d'>-. <fis c' d'>-. r <fis c' d'>-. | % m.86
  <g b d'>8-.) r r r4 r8 | % m.87
  \voiceTwo r4 r8 r8 <a, c>8-. <a, c>-. | % m.88
  <c d>8-. \oneVoice r r r4 r8 | % m.89
  r4 r8 r8 <d, d>8-. <d, d>-. | % m.90
  <g, d>8-. r r r4 r8 | % m.91
  r4 r8 r8 <c g>8-. <c g>-. | % m.92
  <c g>4-. r8 <e g bes>4-. r8 | % m.93
  <d g b>4-. r8 <d a c'>4-. r8 | % m.94
  <g b>8-. r r r4 r8 | % m.95
  \voiceTwo r4 r8 r8 <a, c>8-. <a, c>-. | % m.96
  <c d>8-. \oneVoice r r r4 r8 | % m.97
  r4 r8 r8 <d, d>8-. <d, d>-. | % m.98
  <g, d>8-. r r r4 r8 | % m.99
  r4 r8 r8 <c g>8-. <c g>-. | % m.100
  <c g>4-. r8 <d g>4-. r8 | % m.101
  <e a>4-. r8 <e g bes>4-. r8 | % m.102
  <d g b>2. | % m.103
  <d g b>2. | % m.104
  <d g b>2. | % m.105
  <d g b>4. <d g b>4. | % m.106
  <d fis c'>8\f <d fis c'> <d fis c'> <d fis c'> <d fis c'> <d fis c'> | % m.107
  <d fis c'>8\dim <d fis c'> <d fis c'> <d fis c'> <d fis c'> <d fis c'> | % m.108
  <g b>4-.\p b,16( c d8-.) g,-. g,-. | % m.109
  ees8-. g,-. g,-. c-. g,-. g,-. | % m.110
  b,8-. g,16(\< a, b, c d8-.\!) g,-. g,-. | % m.111
  ees8-. g,-. g,-. c-. g,-. g,-. | % m.112
  b,8-. g,16(\< a, b, c d8-.\!) g,-. g,-. | % m.113
  ees8-. g,-. g,-. c-. g,-. g,-. | % m.114
  b,8-. g,-. g,-. ees-._\markup { \italic "poco a poco decresc." } g,-. g,-. | % m.115
  d8-. g,-. g,-. c-. g,-. g,-. | % m.116
  b,8-. g,-. g,-. ees-. g,-. g,-. | % m.117
  d8-. g,-. g,-. c-. g,-. g,-. | % m.118
  b,8-. g,-. g,-. ees-. g,-. g,-. | % m.119
  d8-. g,-. g,-. c-. g,-. g,-. | % m.120
  b,8-. g,16( a, b, c d8-. b,-. g,-. | % m.121
  d,8-.) r <d, d>8-. <d, d>-. r <d, d>-. | % m.122
  <g, d>8-. g16( a b c' d'8-. b-. g-. | % m.123
  d8-.) r <d d'>8-. <d d'>-. r <d d'>-. | % m.124
  <g d'>8-. \clef treble g'16( a' b' c'' d''8-. b'-. g'-. | % m.125
  d'8-.) r <d' d''>8-. <d' d''>-. r <d' d''>-. | % m.126
  <g' d''>8-. r <d' d''>8-. <d' d''>-. r <d' d''>-. | % m.127
  <g' d''>8-. r <d' d''>8-. <d' d''>-. r <d' d''>-. | % m.128
  <g' d''>4-. r8 \clef bass <g b d'>4-. r8 | % m.129
  <g, g>4-. r8 r4 \bar "|." % m.130
}

\score {
  \new PianoStaff <<
    \new Staff = "upper" \upper
    \new Staff = "lower" \lower
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "upper" \upper
      \new Staff = "lower" \lower
    >>
  }
  \midi {
    \tempo 4. = 84
  }
}
