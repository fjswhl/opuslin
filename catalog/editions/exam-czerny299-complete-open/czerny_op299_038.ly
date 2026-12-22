\version "2.26.0"

\header {
  title = "The School of Velocity, Op. 299 — No. 38"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upperHigh = {
  \clef treble
  \key g \major
  \time 2/2
  \tempo "Molto Allegro, quasi presto" 2 = 84

  \repeat volta 2 {
    \voiceOne
    r16 <b' d''>16[( <c'' e''>16 <b' d''>16] r16 <b' d''>16[ <c''! e''>16 <b' d''>16)] r16 <g'' b''>16[( <a''! c'''!>16 <g'' b''>16] r16 <g'' b''>16[ <a''! c'''>16 <g'' b''>16)] | % m.1
    r16 <b'' d'''>16[ <c''' e'''>16 <b'' d'''>16] r16 <g'' b''>16[ <a''! c'''>16 <g'' b''>16] r16 <b'' d'''>16[ <c'''! e'''>16 <b'' d'''>16] r16 <g'' b''>16[ <a''! c'''>16 <g'' b''>16] | % m.2
    r16 <a'' c'''>16[ <b'' d'''>16 <a'' c'''>16] r16 <fis'' a''>16[ d''16 <fis'' a''>16] r16 <g''! b''>16[ d''16 <g'' b''>16] r16 <b'' d'''>16[ d''16 <b'' d'''>16] | % m.3
    r16 <fis'' a''!>16[ d''16 <fis'' a''>16] r16 <fis' a'>16[\< d'16 <fis' a'>16] r16 <g'! b'>16[ d'16 <g' b'>16] r16 <a' c''>16[ d'16 <a' c''>16\!] | % m.4
    r16 <b' d''>16[ <c'' e''>16 <b' d''>16] r16 <b' d''>16[ <c''! e''>16 <b' d''>16] r16 <g'' b''>16[ <a''! c'''!>16 <g'' b''>16] r16 <g'' b''>16[ <a''! c'''>16 <g'' b''>16] | % m.5
    r16 <b'' d'''>16[ <c''' e'''>16 <b'' d'''>16] r16 <g'' b''>16[ <a''! c'''>16 <g'' b''>16] r16 <b'' d'''>16[ <c'''! e'''>16 <b'' d'''>16] r16 <g'' b''>16[ <a''! c'''>16 <g'' b''>16] | % m.6
    r16 <fis'' a''>16[ <g'' b''>16 <fis'' a''>16] r16 <e'' g''>16[ <fis'' a''>16 <e'' g''>16] r16 <d'' fis''>16[ <e'' g''>16 <d'' fis''>16] r16 <a' e''>16[ <cis'' fis''>16 <a' e''>16] | % m.7
    \oneVoice
    r16 <fis'' a''>16[( <g'' b''>16 <fis'' a''>16] <g'' b''>16[ <fis'' a''>16 <g'' b''>16 <fis'' a''>16] <g'' b''>16[ <fis'' a''>16 <g'' b''>16 <fis'' a''>16] <g'' b''>16[ <fis'' a''>16 <g'' b''>16 <fis'' a''>16)] | % m.8
    r16 <e'' g''>16[( <fis'' a''>16 <e'' g''>16] <fis'' a''>16[ <e'' g''>16 <fis'' a''>16 <e'' g''>16] <fis'' a''>16[ <e'' g''>16 <fis'' a''>16 <e'' g''>16] <fis'' a''>16[ <e'' g''>16 <fis'' a''>16 <e'' g''>16)] | % m.9
    r16 <d'' fis''>16[( <e'' g''>16 <d'' fis''>16] <e'' g''>16[ <d'' fis''>16 <e'' g''>16 <d'' fis''>16)] r16 <g' e''>16[( <b' fis''>16 <g' e''>16] <b' fis''>16[ <g' e''>16 <b' fis''>16 <g' e''>16)] | % m.10
    r16 <fis' d''>16[ <a' e''>16 <fis' d''>16] <a' e''>16[ <fis' d''>16 <a' e''>16 <fis' d''>16] r16 <e' cis''>16[ <g' e''>16 <e' cis''>16] <g' e''>16[ <e' cis''>16 <g' e''>16 <e' cis''>16] | % m.11
    r16 <fis'' a''>16[ <d'' d'''>16 <fis'' a''>16] <d'' d'''>16[ <fis'' a''>16 <d'' d'''>16 <fis'' a''>16] <d'' d'''>16[ <fis'' a''>16 <d'' d'''>16 <fis'' a''>16] <d'' d'''>16[ <fis'' a''>16 <d'' d'''>16 <fis'' a''>16] | % m.12
    r16 <e'' g''>16[ <a' a''>16 <e'' g''>16] <a' a''>16[ <e'' g''>16 <a' a''>16 <e'' g''>16] <a' a''>16[ <e'' g''>16 <a' a''>16 <e'' g''>16] <a' a''>16[ <e'' g''>16 <a' a''>16 <e'' g''>16] | % m.13
    r16 <d'' fis''>16[ <a' a''>16 <d'' fis''>16] <a' a''>16[ <d'' fis''>16 <a' a''>16 <d'' fis''>16] r16 <b' e''>16[ <g' g''>16 <b' e''>16] <g' g''>16[ <b' d''>16 <g' g''>16 <b' d''>16] | % m.14
    r16 <a' d''>16[ <fis' fis''>16 <a' d''>16] <fis' fis''>16[ <a' d''>16 <fis' fis''>16 <a' d''>16] r16 <g' cis''>16[ <e' e''>16 <g' cis''>16] <e' e''>16[ <g' cis''>16 <e' e''>16 <g' cis''>16] | % m.15
    r16 <fis' d''>16[_\markup { \italic "cresc." } <a' e''>16 <fis' d''>16] r16 <a' fis''>16[ <d'' g''>16 <a' fis''>16] r16 <cis'' a''>16[ <e'' b''>16 <cis'' a''>16] r16 <e'' cis'''>16[ <a'' d'''>16 <e'' cis'''>16] | % m.16
    \ottava #1
    r16 <fis'' d'''>16[ <a'' e'''>16 <fis'' d'''>16] r16 <a'' fis'''>16[ <d''' g'''>16 <a'' fis'''>16] r16 <cis''' a'''>16[ <e''' b'''>16 <cis''' a'''>16] r16 <e''' cis''''>16[ <a''' d''''>16 <e''' cis''''>16] | % m.17
    r16 <fis''' d''''>16[\f <a''' e''''>16 <fis''' d''''>16] r16 <e''' cis''''>16[ <a''' d''''>16 <e''' cis''''>16] r16 <fis''' d''''>16[ <a''' e''''>16 <fis''' d''''>16] r16 <e''' cis''''>16[ <a''' d''''>16 <e''' cis''''>16] | % m.18
    r16 d'''16[\ff d''''16 a'''16] fis'''16[ d'''16 a''16 fis''16] d''8 \ottava #0 r8 r4 | % m.19
  }

  \repeat volta 2 {
    \voiceOne
    g''1^\markup { \italic "ten." } | % m.20
    g''16[ a''16 g''16 a''16] g''16[ a''16 g''16 a''16] g''16[ a''16 g''16 a''16] g''16[ a''16 g''16 a''16] | % m.21
    g''1 | % m.22
    g''16[ b''16 g''16 b''16] g''16[ b''16 g''16 b''16] g''16[ b''16 g''16 b''16] g''16[ b''16 g''16 b''16] | % m.23
    fis''16[ g''16 fis''16 g''16] fis''16[ g''16 fis''16 g''16]
    \oneVoice
    <fis'' a''>16[\sf <d'' d'''>16 <fis'' a''>16 <d'' d'''>16] <fis'' a''>16[ <d'' d'''>16 <fis'' a''>16 <d'' d'''>16] | % m.24
    <a'' c'''>16[(\sf <e'' e'''>16 <g'' b''>16 <e'' e'''>16] <g'' b''>16[ <e'' e'''>16 <g'' b''>16 <e'' e'''>16] <bes'' cis'''>16[\sf <e'' e'''>16 <bes'' cis'''>16 <e'' e'''>16] <bes'' cis'''>16[ <e'' e'''>16 <bes'' cis'''>16 <e'' e'''>16)] | % m.25
    <fis'' a''>16[( <d'' d'''>16 <fis'' a''>16 <d'' d'''>16] <fis'' a''>16[_\markup { \italic "dim." } <d'' d'''>16 <fis'' a''>16 <d'' d'''>16] <fis'' a''>16[ <d'' d'''>16 <e'' gis''>16 <d'' d'''>16] <e'' g''!>16[ <d'' d'''>16 <e'' gis''>16 <d'' d'''>16)] | % m.26
    <e'' gis''>16[( <d'' d'''>16 <fis'' a''>16 <d'' d'''>16] <e'' gis''>16[ <d'' d'''>16 <fis'' a''>16 <d'' d'''>16] <gis'' b''>16[ <d'' d'''>16 <a''! c'''!>16 <d'' d'''>16] <g''! b''>16[ <d'' d'''>16 <a'' c'''>16 <d'' d'''>16)] | % m.27
    <b'' d'''>16[( d''16 <b'' d'''>16 <a'' c'''>16] <g'' b''>16[ <fis'' ais''>16 <g'' b''>16 <a''! c'''>16] <b'' d'''>16[ d''16 <b'' d'''>16 <a'' c'''>16] <g'' b''>16[ <fis'' ais''>16 <g'' b''>16 <a''! c'''>16)] | % m.28
    <b'' d'''>16[( d''16 <b'' d'''>16 <a'' c'''>16] <g'' b''>16[ <fis'' ais''>16 <g'' b''>16 <a''! c'''>16] <b'' d'''>16[_\markup { \italic "cresc." } <ais'' cis'''>16 <b'' d'''>16 <c'''! e'''>16] <d''' f'''!>16[ g''16 <b'' d'''>16 g''16)] | % m.29
    <e''' g'''>16[( g''16 <e'' g''>16 <d'' f''!>16] <c''! e''>16[ <b' dis''>16 <c'' e''>16 <d''! f''>16] <e'' g''>16[ g'16 <e'' g''>16 <d'' f''>16] <c'' e''>16[ <b' dis''>16 <c'' e''>16 <d''! f''>16)] | % m.30
    <e'' g''>16[ g'16 <e'' g''>16 <d'' f''!>16] <c'' e''>16[ <b' dis''>16 <c'' e''>16 <d''! f''>16] <e'' g''>16[ <dis'' fis''!>16 <e'' g''>16 c'''16] e'''16[ e''16 <g'' c'''>16 e'''16] | % m.31
    <b'' d'''>16[\f d''16 <ais'' cis'''>16 d''16] <b'' d'''>16[ d''16 <ais'' cis'''>16 d''16] <b'' d'''>16[ d''16 b'16 d''16] <g'' b''>16[ d''16 b'16 d''16] | % m.32
    <a''! c'''!>16[\sf c''16 <gis'' b''>16 c''16] <a'' c'''>16[ c''16 <gis'' b''>16 c''16] <a'' c'''>16[ c''16 a'16 c''16] <fis'' a''>16[ c''16 a'16 c''16] | % m.33
    <b' g''>16[\ff g'16 <b' d''>16 <a' c''>16] <g' b'>16[ <a' c''>16 <b' d''>16 <a' c''>16] <g' b'>16[ <a' c''>16 <b' d''>16 <a' c''>16] <g' b'>16[ <a' c''>16 <b' d''>16 <a' c''>16] | % m.34
    <g' b'>16[ <a' c''>16 <b' d''>16 <a' c''>16] <g' b'>16[ <a' c''>16 <b' d''>16 <a' c''>16] <fis' a'>16[ d''16 <fis' a'>16 d''16] <a' c''>16[ fis''16 <a' c''>16 fis''16] | % m.35
    <b' g''>16[ g'16 <b' d''>16 <a' c''>16] <g' b'>16[ <a' c''>16 <b' d''>16 <a' c''>16] <g' b'>16[ <a' c''>16 <b' d''>16 <a' c''>16] <g' b'>16[ <a' c''>16 <b' d''>16 <a' c''>16] | % m.36
    <g' b'>16[ <a' c''>16 <b' d''>16 <a' c''>16] <g' b'>16[ <a' c''>16 <b' d''>16 <a' c''>16] <fis' a'>16[ d''16 <fis' a'>16 d''16] <a' c''>16[ fis''16 <a' c''>16 fis''16] | % m.37
    \voiceOne
    <b' g''>16[ g'16 <b' d''>16] s16 <b' d''>16[ s16 <b' d''>16] s16 <b' d''>16[ g'16 <b' g''>16] s16 <b' g''>16[ s16 <b' g''>16] s16 | % m.38
    <b' g''>16[\sf d''16 <g'' b''>16] s16 <g'' b''>16[ s16 <g'' b''>16] s16 <g'' b''>16[\sf d''16 <b'' d'''>16] s16 <b'' d'''>16[ s16 <b'' d'''>16] s16 | % m.39
    \ottava #1
    <b'' d'''>16[\sf g''16 <b'' g'''>16] s16 <b'' g'''>16[ s16 <b'' g'''>16] s16 <b'' g'''>16[ s16 <b'' g'''>16] s16 <b'' g'''>16[ s16 <b'' g'''>16] s16 | % m.40
    \oneVoice
    <b'' g'''>8 \ottava #0 r8 <b' d'' g'' b''>8 r8 <g b d' g'>4 r4 | % m.41
  }
}

upperLow = {
  \clef treble
  \key g \major
  \time 2/2

  \repeat volta 2 {
    \voiceTwo
    s4 <ais' cis''>16 r16 r8 s4 <fis'' ais''>16 r16 r8 | % m.1
    <g g'>16 r16 r8 <fis'' ais''>16_\markup { \italic "dim." } r16 r8 <ais'' cis'''>16 r16 r8 <fis'' ais''>16 r16 r8 | % m.2
    <d' d''>16 r16 r8 <eis'' gis''>16\p r16 r8 <fis'' ais''>16 r16 r8 <ais'' cis'''>16 r16 r8 | % m.3
    <eis'' gis''>16 r16 r8 s4 s2 | % m.4
    s4 <ais' cis''>16 r16 r8 s4 <fis'' ais''>16 r16 r8 | % m.5
    <g g'>16 r16 r8 <fis'' ais''>16_\markup { \italic "dim." } r16 r8 <ais'' cis'''>16 r16 r8 <fis'' ais''>16 r16 r8 | % m.6
    s4 <a cis' a'>16\p r16 r8 <a d' a'>16 r16 r8 <a cis' g'>16 r16 r8 | % m.7
    s1 | % m.8
    s1 | % m.9
    s1 | % m.10
    s1 | % m.11
    s1 | % m.12
    s1 | % m.13
    s1 | % m.14
    s1 | % m.15
    s1 | % m.16
    s1 | % m.17
    s1 | % m.18
    s1 | % m.19
  }

  \repeat volta 2 {
    \voiceTwo
    d''16[\f e''16 d''16 e''16] d''16[ e''16 d''16 e''16] d''16[ e''16 d''16 e''16] d''16[ e''16 d''16 e''16] | % m.20
    f''1\sf_\markup { \italic "ten." } | % m.21
    d''16[\sf e''16 d''16 e''16] d''16[ e''16 d''16 e''16] d''16[ e''16 d''16 e''16] d''16[ e''16 d''16 e''16] | % m.22
    e''1\sf | % m.23
    d''2\sf s2 | % m.24
    s1 | % m.25
    s1 | % m.26
    s1 | % m.27
    s1 | % m.28
    s1 | % m.29
    s1 | % m.30
    s1 | % m.31
    s1 | % m.32
    s1 | % m.33
    s1 | % m.34
    s1 | % m.35
    s1 | % m.36
    s1 | % m.37
    s8. <ais' cis''>16[ s16 <ais' cis''>16 s16 <ais' cis''>16] s8. <ais' fis''>16[ s16 <ais' fis''>16 s16 <ais' fis''>16] | % m.38
    s8. <fis'' ais''>16[ s16 <fis'' ais''>16 s16 <fis'' ais''>16] s8. <ais'' cis'''>16[ s16 <ais'' cis'''>16 s16 <ais'' cis'''>16] | % m.39
    s8. <ais'' fis'''>16[ s16 <ais'' fis'''>16 s16 <ais'' fis'''>16] s16 <ais'' fis'''>16[ s16 <ais'' fis'''>16] s16 <ais'' fis'''>16[ s16 <ais'' fis'''>16] | % m.40
    s1 | % m.41
  }
}

lowerHigh = {
  \clef bass
  \key g \major
  \time 2/2

  \repeat volta 2 {
    \oneVoice
    <g, g>16\f r16 r8 s4 <g, g>16 r16 r8 s4 | % m.1
    s1 | % m.2
    s1 | % m.3
    s4 <c c'>16 r16 r8 <b, b>16 r16 r8 <a, a>16 r16 r8 | % m.4
    <g, g>16\f r16 r8 s4 <g, g>16 r16 r8 s4 | % m.5
    s1 | % m.6
    <g, g>16 r16 r8 s4 s2 | % m.7
    <d, d>8\noBeam\fp fis8[-! a8-! d'8-!] fis'4(\> d'8)-!\! r8 | % m.8
    <a,, a,>8\noBeam\fp cis8[-! e8-! a8-!] cis'4(\> a8)-!\! r8 | % m.9
    d,8[\p-! d8-!] d'8-! r8 g,,8[-! g,8-!] g8-! r8 | % m.10
    a,,8[-! a,8-!] a8-! r8 a,,8[-! a,8-!] a8-! r8 | % m.11
    <d, d>8\noBeam\f fis8[-! a8-! d'8-!] fis'4(\sf a'8)-! r8 | % m.12
    <a,, a,>8\noBeam\sf cis8[-! e8-! a8-!] cis'4(\sf\> e'8)-!\! r8 | % m.13
    d,8[\p-! d8-!] d'8-! r8 g,,8[-! g,8-!] g8-! r8 | % m.14
    a,,8[-! a,8-!] a8-! r8 a,,8[-! a,8-!] a8-! r8 | % m.15
    <d, d>8 r8 <a d' fis'>8 r8 <a, a>8 r8 \clef treble <a e' g'>8 r8 \clef bass | % m.16
    <d d'>8 r8 \clef treble <d' fis' a'>8 r8 <a a'>8 r8 <a' e'' g''>8 r8 | % m.17
    <d'' fis'' a''>8\f r8 <a' e'' g''>8 r8 <d'' fis'' a''>8 r8 <a' e'' g''>8 r8 | % m.18
    <d'' fis''>8 r8 \clef bass <d d'>8 r8 <d, d>8 r8 r4 | % m.19
  }

  \repeat volta 2 {
    \clef treble
    \voiceOne
    fis'16[ g'16 fis'16 g'16] fis'16[ g'16 fis'16 g'16] fis'16[ g'16 fis'16 g'16] fis'16[ g'16 fis'16 g'16] | % m.20
    g'16[ e'16 g'16 e'16] g'16[ e'16 g'16 e'16] g'16[ e'16 g'16 e'16] g'16[ e'16 g'16 e'16] | % m.21
    fis'16[ g'16 fis'16 g'16] fis'16[ g'16 fis'16 g'16] fis'16[ g'16 fis'16 g'16] fis'16[ g'16 fis'16 g'16] | % m.22
    g'16[ e'16 g'16 e'16] g'16[ e'16 g'16 e'16] g'16[ e'16 g'16 e'16] g'16[ e'16 g'16 e'16] | % m.23
    fis'16[ g'16 fis'16 g'16] fis'16[ g'16 fis'16 g'16] a'16[ fis'16 a'16 fis'16] a'16[ fis'16 a'16 fis'16] | % m.24
    c''16[ g'16 b'16 g'16] b'16[ g'16 b'16 g'16] bes'16[ g'16 bes'16 g'16] bes'16[ g'16 bes'16 g'16] | % m.25
    \oneVoice
    <d' fis' a'>8 r8 r4 r2 | % m.26
    R1 \clef bass | % m.27
    <g, g>8\p_\markup { \italic "dolce." } r8 r4 <g, g>8 r8 r4 | % m.28
    <g, g>8 r8 r4 r2 | % m.29
    <c c'>8 r8 r4 <c c'>8 r8 r4 | % m.30
    <c c'>8 r8 r4 r2 | % m.31
    r8 d,8[-! g,8-! b,8-!] d8[-! g8-! b8-! d'8-!] | % m.32
    r8 d,8[-! fis,8-! a,8-!] d8[-! fis8-! a8-! d'8-!] | % m.33
    <g, g>4 \clef treble d''8[-! d'8-!] d''8[-! d'8-!] d''8[-! d'8-!] | % m.34
    d''8[-! d'8-!] d''8[-! a''8-!] d'''4 \clef bass <d, d>4\sf | % m.35
    <g, g>4 \clef treble d''8[-! d'8-!] d''8[-! d'8-!] d''8[-! d'8-!] | % m.36
    d''8[-! d'8-!] d''8[-! a''8-!] d'''4 \clef bass <d, d>4\sf | % m.37
    <g, g>8\f r8 r4 r2 | % m.38
    s1 | % m.39
    s1 | % m.40
    r4 <g b d' g'>8 r8 <g,, g,>4 r4 | % m.41
  }
}

lowerLow = {
  \clef bass
  \key g \major
  \time 2/2

  \repeat volta 2 {
    s1 | % m.1
    s1 | % m.2
    s1 | % m.3
    s1 | % m.4
    s1 | % m.5
    s1 | % m.6
    s1 | % m.7
    s1 | % m.8
    s1 | % m.9
    s1 | % m.10
    s1 | % m.11
    s1 | % m.12
    s1 | % m.13
    s1 | % m.14
    s1 | % m.15
    s1 | % m.16
    s1 | % m.17
    s1 | % m.18
    s1 | % m.19
  }

  \repeat volta 2 {
    \voiceTwo
    d'1_\markup { \italic "ten." } | % m.20
    c'1_\markup { \italic "ten." } | % m.21
    d'1 | % m.22
    c'1 | % m.23
    d'2 c'2 | % m.24
    d'2 d'2 | % m.25
    s1 | % m.26
    s1 | % m.27
    s1 | % m.28
    s1 | % m.29
    s1 | % m.30
    s1 | % m.31
    s1 | % m.32
    s1 | % m.33
    s1 | % m.34
    s1 | % m.35
    s1 | % m.36
    s1 | % m.37
    s1 | % m.38
    s1 | % m.39
    s1 | % m.40
    s1 | % m.41
  }
}

\score {
  \new PianoStaff <<
    \new Staff = "upper" <<
      \new Voice = "rhHigh" \upperHigh
      \new Voice = "rhLow" \upperLow
    >>
    \new Staff = "lower" <<
      \new Voice = "lhHigh" \lowerHigh
      \new Voice = "lhLow" \lowerLow
    >>
  >>
  \layout {}
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "upper" <<
        \new Voice = "rhHigh" \upperHigh
        \new Voice = "rhLow" \upperLow
      >>
      \new Staff = "lower" <<
        \new Voice = "lhHigh" \lowerHigh
        \new Voice = "lhLow" \lowerLow
      >>
    >>
  }
  \midi {
    \tempo 2 = 84
  }
}
