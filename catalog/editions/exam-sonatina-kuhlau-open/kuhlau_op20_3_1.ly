\version "2.26.0"

\header {
  title = "Sonatina in F major, Op. 20 No. 3 — I. Allegro con spirito"
  composer = "Friedrich Kuhlau (1786–1832)"
  tagline = ##f
}

upper = {
  \clef treble
  \key f \major
  \time 4/4
  \tempo "Allegro con spirito"
  \repeat volta 2 {
    r4 <f' f''>4(\sf <f' f''>8) d''8(\< cis'' d'' | % m.1
    c''8--\> bes'-. a'-. g'-.\! f'-. e'-. d'-. c'-.) | % m.2
    c'4.(\p d'8) e'8-.\< f'-. g'-. a'-.\! | % m.3
    bes'4.--(\> \tuplet 3/2 { a'16 g' f' } e'4-.\!) r4 | % m.4
    r4 <bes' bes''>4(\sf <bes' bes''>8) g''8(\< fis'' g'' | % m.5
    f''8--\> e''-. d''-. c''-.\! bes'-. a'-. g'-. f'-.) | % m.6
    g'4.(\p a'8) bes'8-.\< b'-. c''-. bes'-.\! | % m.7
    a'4.--(\> \tuplet 3/2 { g'16 f' e' } f'4-.\!) r4 | % m.8
    r4 <f'' f'''>4(\sf \tuplet 3/2 { <f'' f'''>8) c'''8( b'' } \tuplet 3/2 { c'''8-> a'' gis'' } | % m.9
    \tuplet 3/2 { a''8 f'' e'' } \tuplet 3/2 { f''8 c'' b' } \tuplet 3/2 { c''8\dim a' gis' } \tuplet 3/2 { a'8 f' e') } | % m.10
    f'4-. <f' f''>4.(\sf\> <f' f''>8-. <f' f''>-. <f' f''>-.\! | % m.11
    <f' f''>4-.) <f' f''>4.(\sf\> f''8-> e''-- d''-.\! | % m.12
    d''8--_\markup { \italic "dolce." } c''-. c''-. c''-.) c''8--( bes'-. bes'-. bes'-.) | % m.13
    bes'8--( a'-. a'-. a'-.) \acciaccatura bes'8 a'8(\p g'-. g'-. g'-.) | % m.14
    \acciaccatura a'8 g'8( f'-. f'-. f'-.) \acciaccatura g'8 f'8( e'-. e'-. e'-.) | % m.15
    f'4-. a''4.(\sf\> f''16 e'' g'' f'' e'' d''\! | % m.16
    cis''8.-.) a'16( d''8.-.) a'16( e''4-.) r4 | % m.17
    d''8.-.( a'16) f''4.(\sf\> f''16 e'' g'' f'' d'' cis''\! | % m.18
    c''8.-.\p) g'16( d''8.-.) g'16( e''4-.) r4 | % m.19
    e'4-. e''4.->_\markup { \italic "poco a poco cresc." } e''16( d'' c'' b' a' g' | % m.20
    f'4-.) f''4.-> f''16( e'' d'' c'' b' a' | % m.21
    g'4-.) g''4->(~ g''16 fis'' g'' f'' e'' d'' c'' b' | % m.22
    a'4-.) a''4->(~ a''16 gis'' a'' g'' f'' e'' d'' c'' | % m.23
    b'4-.\f) g'''2(\sf e'''16 d''' c''' b'' | % m.24
    c'''8-.-> c'''-. c'''-. c'''-. b''8\dim c'''16 d''' c''' b'' a'' g'' | % m.25
    g''8-.) fis''16( g'' a'' g'' f'' e'' e''8-.) e''16( f'' g'' f'' e'' d'' | % m.26
    c''4-.\p) \clef bass g2->(\mf f16 e d c | % m.27
    b,4-.) \clef treble d'''16(\p c''' b'' a'' g''4-.) g'''16( f''' e''' d''' | % m.28
    c'''4-.) \clef bass g2->(\sf f16 e d c | % m.29
    b,4-.) \clef treble d'''16(\p c''' b'' a'' g''4-.) g'''16( f''' e''' d''' | % m.30
    c'''4-.) r4 r2 | % m.31
    r4 c'16( d' e' f' g'4-.) f'16( g' a' bes' | % m.32
    c''4-.) r4 r2 | % m.33
    r4 c''16(\p d'' e'' f'' g''4-.) f''16( g'' a'' bes'' | % m.34
    c'''4-.) r4 <c'' aes''>4^\markup { \italic "ten." }\dim r4 | % m.35
    <des'' ges''>4 r4 <d'' f''>4\! r4 | % m.36
  }
  \alternative {
    {
      <c'' e''>4 r4 <g' f''>4 r4 | % m.37
      <g' f''>4 r4 <g' e''>4 r4 | % m.38
    }
    {
      \tuplet 3/2 { r8\p g'8( c'' } \tuplet 3/2 { e''8 c'' g') } \tuplet 3/2 { r8 f'8( b' } \tuplet 3/2 { f''8 b' f') } | % m.39
    }
  }
  \tuplet 3/2 { r8_\markup { \italic "poco a poco cresc." } g'8( des'' } \tuplet 3/2 { f''8 des'' g') } \tuplet 3/2 { r8 g'8( bes' } \tuplet 3/2 { ees''8 bes' g') } | % m.40
  \tuplet 3/2 { r8 f'8( a' } \tuplet 3/2 { ees''8 a' f') } \tuplet 3/2 { r8 f'8( bes' } \tuplet 3/2 { d''8 bes' f') } | % m.41
  \tuplet 3/2 { r8 ees'8( bes' } \tuplet 3/2 { des''8 bes' ees') } \tuplet 3/2 { r8 ees'8( aes' } \tuplet 3/2 { c''8 aes' ees') } | % m.42
  r4 <ees' ees''>4(\sf <ees' ees''>8) c''8(\< b' c'' | % m.43
  bes'8\> aes' g' f'\! ees'-.\dim d'-. c'-. bes-.) | % m.44
  a4-.\! <ges' ges''>4(\sf <ges' ges''>8) f''8-. ees''-. des''-. | % m.45
  c''8-. bes'-. a'-. ges'-. f'-.\dim ees'-. d'-. c'-. | % m.46
  bes4-.\! <bes' bes''>4(\sf <bes' bes''>8) g''8(\< fis'' g'' | % m.47
  g''8--\> f''-. e''-. d''-.\! c''-.\dim bes'-. c''-. f'-.) | % m.48
  e'4-.\! <g'' g'''>4(\sf <g'' g'''>8) c'''8(\< b'' c''' | % m.49
  des'''8--\> bes''-. g''-. f''-.\! e''-.\dim g''-. c''-. bes'-.) | % m.50
  aes'4-.\! <aes' aes''>4(\sf <aes' aes''>8) g''8(\< f'' ees'' | % m.51
  f''8\> ees''-. des''-. c''-. b'-. a'-. g'-. f'-.\!) | % m.52
  e'4-. <c'' c'''>4(\sf \tuplet 3/2 { <c'' c'''>8) g''8( fis'' } \tuplet 3/2 { g''8-> e'' dis'' } | % m.53
  \tuplet 3/2 { e''8 c'' b' } \tuplet 3/2 { c''8 g' fis' } \tuplet 3/2 { g'8\dim e' dis' } \tuplet 3/2 { e'8 c' b) } | % m.54
  c'4-. <c' c''>4.(\sf\> <c' c''>8-. <c' c''>-. <c' c''>-.\! | % m.55
  <c' c''>4-.) <c'' c'''>4(\sf \tuplet 3/2 { <c'' c'''>8) g''8( fis'' } \tuplet 3/2 { g''8-> e'' dis'' } | % m.56
  \tuplet 3/2 { e''8 c'' b' } \tuplet 3/2 { c''8 g' fis' } \tuplet 3/2 { g'8\dim e' dis' } \tuplet 3/2 { e'8 c' b) } | % m.57
  c'4-. <c' c''>4.(\sf\> <c' c''>8-. <c' c''>-. <c' c''>-.\! | % m.58
  <c' c''>8-.) c'8( c'' c'-.) r8 c'8(\p_\markup { \italic "con espress." } c'' c'-.) | % m.59
  r8 c'8( c'' c'-.) r8 c'8( c'' c'-.) | % m.60
  r8 c'8( c'' c'-.) r8 c'8( c'' c'-.) | % m.61
  r8 c'8( c'' c' c'' c' c'' c'-.) | % m.62
  r8 f'8(\p f'' f'-.) r8 f'8( f'' f'-.) | % m.63
  r8 f'8( f'' f'-.) r8 f'8( f'' f'-.) | % m.64
  r8 f'8( f'' f'-.) r8 f'8( f'' f'-.) | % m.65
  r8 f'8( f'' f' f'' f' f'' f'-.) | % m.66
  r8 f'8(\p f'' f'-.) r8 c''8( c''' c''-.) | % m.67
  r8 bes'8(\< bes'' bes' bes''\> bes' a'' a'\!) | % m.68
  r8\dim g'8( g'' g'-.) r8 f'8( f'' f'-.) | % m.69
  r8 f'8( f'' f'-.) r8 e'8( e'' e'-.) | % m.70
  r4 <f' f''>4(\sf <f' f''>8) d''8(\< cis'' d'' | % m.71
  c''8--\> bes'-. a'-. g'-.\! f'-. e'-. d'-. c'-.) | % m.72
  c'4.(\p d'8) e'8-.\< f'-. g'-. a'-.\! | % m.73
  bes'4.--(\> \tuplet 3/2 { a'16 g' f' } e'4-.\!) r4 | % m.74
  r4 <bes' bes''>4(\sf <bes' bes''>8) g''8(\< fis'' g'' | % m.75
  f''8--\> e''-. d''-. c''-.\! bes'-. a'-. g'-. f'-.) | % m.76
  g'4.(\p a'8) bes'8-.\< b'-. c''-. bes'-.\! | % m.77
  a'4.--(\> \tuplet 3/2 { g'16 f' e' } f'4-.\!) r4 | % m.78
  r4 <f'' f'''>4(\sf \tuplet 3/2 { <f'' f'''>8) c'''8( b'' } \tuplet 3/2 { c'''8-> a'' gis'' } | % m.79
  \tuplet 3/2 { a''8 f'' e'' } \tuplet 3/2 { f''8 c'' b' } \tuplet 3/2 { c''8\dim a' gis' } \tuplet 3/2 { a'8 f' e') } | % m.80
  f'4-. <f' f''>4.(\sf\> <f' f''>8-. <f' f''>-. <f' f''>-.\! | % m.81
  <f' f''>4-.) <f' f''>4.(\sf\> f''8-> e''-- d''-.\! | % m.82
  d''8--_\markup { \italic "dolce." } c''-. c''-. c''-.) c''8--( bes'-. bes'-. bes'-.) | % m.83
  bes'8--( a'-. a'-. a'-.) \acciaccatura bes'8 a'8(\p g'-. g'-. g'-.) | % m.84
  \acciaccatura a'8 g'8(\cresc f'-. f'-. f'-.) \acciaccatura g'8 f'8( ees'-. ees'-. ees'-.) | % m.85
  d'4-.\f d'''4.(\f\> d'''16 c''' bes'' a'' g'' fis''\! | % m.86
  g''8.-.\p) d''16( <fis'' a''>8.-.) d''16( <g'' bes''>4-.) r4 | % m.87
  g''8.-.(\f c''16) c'''4.(\sf\> c'''16 bes'' a'' g'' f'' e''\! | % m.88
  f''8.-.\p) c''16( <e'' g''>8.-.) c''16( <f'' a''>4-.) r4 | % m.89
  a4-. a'4.->_\markup { \italic "poco a poco cresc." } a'16( g' f' e' d' c' | % m.90
  bes4-.) bes'4.-> bes'16( a' g' f' e' d' | % m.91
  c'4-.) c''4->(~ c''16 b' c'' bes' a' g' f' e' | % m.92
  d'4-.) d''4->(~ d''16 cis'' d'' c'' bes' a' g' f' | % m.93
  e'4-.\f) c'''2(\sf a''16 g'' f'' e'' | % m.94
  f''8-.-> f''-. f''-. f''-. e''8\dim f''16 g'' f'' e'' d'' c'' | % m.95
  c''8-.) b'16( c'' d'' c'' bes' a' a'8-.) a'16( bes' c'' bes' a' g' | % m.96
  f'4-.\p) \clef bass c2->(\mf bes,16 a, g, f, | % m.97
  e,4-.) \clef treble g''16(\p f'' e'' d'' c''4-.) c'''16( bes'' a'' g'' | % m.98
  f''4-.) \clef bass c2->(\mf bes,16 a, g, f, | % m.99
  e,4-.) \clef treble g''16(\p f'' e'' d'' c''4-.) c'''16( bes'' a'' g'' | % m.100
  f''4-.) r4 r2 \clef bass | % m.101
  r4 f16( g a bes c'4-.) a16( bes c' d' | % m.102
  ees'4-.) r4 r2 \clef treble | % m.103
  r4 f''16(\p g'' a'' bes'' c'''4-.) a''16( bes'' c''' d''' | % m.104
  ees'''4-.) r4 <f' bes' des''>4^\markup { \italic "ten." } r4 | % m.105
  <f' a' c''>4 r4 <f' aes' f''>4 r4 | % m.106
  <f' a' c''>4-. <c'' c'''>4(\sf \tuplet 3/2 { <c'' c'''>8) a''8( gis'' } \tuplet 3/2 { a''8-> f'' e'' } | % m.107
  \tuplet 3/2 { f''8 c'' b' } \tuplet 3/2 { c''8 a' gis' } \tuplet 3/2 { a'8 f' e' } \tuplet 3/2 { f'8 c' b) } | % m.108
  c'4-. <c' f' a'>4-. <c' f' g'>-. <c' e' bes'>-. | % m.109
  <c' f' a'>4-. <f'' f'''>4(\sf \tuplet 3/2 { <f'' f'''>8) c'''8( b'' } \tuplet 3/2 { c'''8-> a'' gis'' } | % m.110
  \tuplet 3/2 { a''8 f'' e'' } \tuplet 3/2 { f''8 c'' b' } \tuplet 3/2 { c''8 a' gis' } \tuplet 3/2 { a'8 f' e') } | % m.111
  f'4-. <b' d'' f''>4-. <a' c'' f''>-. <bes' c'' e''>-. | % m.112
  <a' c'' f''>4-. r4 <a' c'' f'' a''>4-.\ff r4 | % m.113
  <a c' f'>4-. r4 r2 \bar "|." | % m.114
}

lower = {
  \clef bass
  \key f \major
  \time 4/4
  \repeat volta 2 {
    f,4-.\f <f a c' f'>4( <f a c' f'>8) r r4 | % m.1
    R1 | % m.2
    r4 <f a>4-. <f a>-. <f a>-. | % m.3
    <c g>2( <c g>4-.) r4 | % m.4
    g,4-.\f <bes e' g'>4( <bes e' g'>8) r r4 | % m.5
    R1 | % m.6
    r4 <g bes c'>4-. <g bes c'>-. <g bes c'>-. | % m.7
    <f a c'>2( <f a c'>4-.) r4 | % m.8
    f4-.\f \clef treble <a c' f' a'>4(\sf <a c' f' a'>8) r r4 | % m.9
    R1 \clef bass | % m.10
    r4 <ees c'>4( <d b> <des bes> | % m.11
    <c a>4-.) <b, aes>2.( | % m.12
    <c a>2 <cis g>2 | % m.13
    <d f>2) bes,4-. \grace s8 <bes d'>4-. | % m.14
    \grace s8 c4-. <a c'>4-. \grace s8 c4-. <g bes>4-. | % m.15
    <f a>4-. \clef treble r8 <f' a'>8-. <f' a'>-. <f' a'>-. <f' a'>-. <f' a'>-. | % m.16
    <e' g'>4-. <d' f'>-. <cis' e'>-. r4 | % m.17
    <d' f'>4.( <d' f'>8-.) <d' f'>-. <d' f'>-. <d' f'>-. <d' f'>-. | % m.18
    <d' f'>4-. <c' e'>-. <b d'>-. r4 \clef bass | % m.19
    c8--( d16\< e f g a b c'4-.\!) r4 | % m.20
    d8--( e16\< f g a b c' d'4-.\!) r4 | % m.21
    e8--( f16\< g a b c' d' e'4-.\!) r4 | % m.22
    f8--( g16\< a b c' d' e' f'4-.\!) r4 | % m.23
    <g f'>2 <gis f'>2(\sf | % m.24
    <a e'>2 <fis ees'>2) | % m.25
    <g c' e'>4-. r4 <g b d'>4-. r4 \clef treble | % m.26
    <c' e'>8\pp g' <c' e'> g' <c' e'> g' <c' e'> g' | % m.27
    <d' f'>8 g' <d' f'> g' <b f'> g' <b f'> g' | % m.28
    <c' e'>8 g' <c' e'> g' <c' e'> g' <c' e'> g' | % m.29
    <d' f'>8 g' <d' f'> g' <b f'> g' <b f'> g' | % m.30
    <c' e'>4-. \clef bass c16(\mf d e f g4-.) e16( f g a | % m.31
    bes2.-> g4 | % m.32
    e4-.) \clef treble c'16(\mf d' e' f' g'4-.) e'16( f' g' a' | % m.33
    bes'2.-> g'4 | % m.34
    e'4-.) r4 f'4^\markup { \italic "ten." } r4 | % m.35
    <bes bes'>4 r4 <b aes'>4 r4 | % m.36
  }
  \alternative {
    {
      <c' g'>4 r4 <b d'>4 r4 \clef bass | % m.37
      <bes d'>4 r4 <c bes>4 r4 | % m.38
    }
    {
      \clef bass c'4-- r4 d'4-- r4 | % m.39
    }
  }
  bes4-- r4 c'4-- r4 | % m.40
  ees'4-- r4 bes4-- r4 | % m.41
  g4-- r4 aes4-- r4 | % m.42
  ees,4-.\f <ees g bes ees'>4( <ees g bes ees'>8) r r4 | % m.43
  R1 | % m.44
  r4 <c ees f a>4( <c ees f a>8) r r4 | % m.45
  R1 | % m.46
  r4 <c e g bes>4( <c e g bes>8) r r4 | % m.47
  R1 | % m.48
  r4 <e g bes c'>4( <e g bes c'>8) r r4 | % m.49
  R1 | % m.50
  r4 <f c'>4( <f c'>8) r r4 | % m.51
  r4 <des f>4-. <des f>-. <des f>-. | % m.52
  <c g>4-. r4 <c, c>2~(\f-> | % m.53
  <c, c>1~ | % m.54
  <c, c>4) <bes, g>4( <a, fis> <aes, f> | % m.55
  <g, e>4-.) r4 <c, c>2~(\f-> | % m.56
  <c, c>1~ | % m.57
  <c, c>4) <g bes>4(\< <fis a> <f aes>\! | % m.58
  <e g>4-.) r4 <fis a>2( | % m.59
  <g bes>2 <f a>2 | % m.60
  <e g>2 <d bes>2 | % m.61
  <c a>2 <bes, g>2 | % m.62
  <a, f>4) r4 <b d'>2( | % m.63
  <c' ees'>2\< <bes d'>2 | % m.64
  <a c'>2\! <g ees'>2->\> | % m.65
  <f d'>2 <e c'>2\! | % m.66
  <d bes>4) r4 << { \voiceOne <ees g>2( | % m.67
    <d f>2 <e g>2 | % m.68
    <c bes>2 <b, aes>2 | % m.69
    g2 bes2) } \new Voice { \voiceTwo s2 | s1 | s1 | c1 } >> \oneVoice | % m.70
  f,4-.\f <f a c' f'>4( <f a c' f'>8) r r4 | % m.71
  R1 | % m.72
  r4 <f a>4-. <f a>-. <f a>-. | % m.73
  <c g>2( <c g>4-.) r4 | % m.74
  g,4-.\f <bes e' g'>4( <bes e' g'>8) r r4 | % m.75
  R1 | % m.76
  r4 <g bes c'>4-. <g bes c'>-. <g bes c'>-. | % m.77
  <f a c'>2( <f a c'>4-.) r4 | % m.78
  f4-.\f \clef treble <a c' f' a'>4(\sf <a c' f' a'>8) r r4 | % m.79
  R1 \clef bass | % m.80
  r4 <ees c'>4( <d b> <des bes> | % m.81
  <c a>4-.) <b, aes>2.( | % m.82
  <c a>2 <cis g>2 | % m.83
  <d f>2) bes,4-. \grace s8 <bes d'>4-. | % m.84
  \grace s8 c4-. <a c'>4-. \grace s8 c4-. <g bes>4-. | % m.85
  <c fis a>4-. \clef treble r8 <c' d' fis'>8-. <c' d' fis'>-. <c' d' fis'>-. <c' d' fis'>-. <c' d' fis'>-. \clef bass | % m.86
  <g bes d' g'>4-. <d c' d'>-. <g bes d'>-. r4 | % m.87
  c4-. \clef treble r8 <bes c' e'>8-. <bes c' e'>-. <bes c' e'>-. <bes c' e'>-. <bes c' e'>-. \clef bass | % m.88
  <f a c' f'>4-. <c bes c'>-. <f a c'>-. r4 | % m.89
  f,8--( g,16\< a, bes, c d e f4-.\!) r4 | % m.90
  g,8--( a,16\< bes, c d e f g4-.\!) r4 | % m.91
  a,8--( bes,16\< c d e f g a4-.\!) r4 | % m.92
  bes,8--( c16\< d e f g a bes4-.\!) r4 | % m.93
  <c bes>2 <cis bes>2(\sf | % m.94
  <d a>2 <b, aes>2) | % m.95
  <c f a>4-. r4 <c e g>4-. r4 | % m.96
  <f a>8\pp c' <f a> c' <f a> c' <f a> c' | % m.97
  <g bes>8 c' <g bes> c' <e bes> c' <e bes> c' | % m.98
  <f a>8 c' <f a> c' <f a> c' <f a> c' | % m.99
  <g bes>8 c' <g bes> c' <e bes> c' <e bes> c' | % m.100
  <f a>4-. f,16(\mf g, a, bes, c4-.) a,16( bes, c d | % m.101
  ees2.-> c4 | % m.102
  a,4-.) \clef treble f'16(\mf g' a' bes' c''4-.) a'16( bes' c'' d'' | % m.103
  ees''2.-> c''4 | % m.104
  a'4-.) r4 \clef bass <bes, bes>4\f r4 | % m.105
  <c c'>4 r4 <b, b>4 r4 | % m.106
  <c c'>4-. \clef treble <a c' f'>4(\sf <a c' f'>8) r r4 | % m.107
  R1 \clef bass | % m.108
  r4 c4-. c,-. c-. | % m.109
  f,4-. \clef treble <a c' f'>4(\sf <a c' f'>8) r r4 | % m.110
  R1 \clef bass | % m.111
  r4 b4-. c'-. c-. | % m.112
  f,4-. r4 <f a c' f'>4-. r4 | % m.113
  <f, c f>4-. r4 r2 \bar "|." | % m.114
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
    \tempo 4 = 132
  }
}
