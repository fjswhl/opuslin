\version "2.26.0"

\header {
  title = "Études enfantines, Op. 37 — No. 31"
  composer = "Henry Lemoine (1786-1854)"
  tagline = ##f
}

rh = {
  \clef treble
  \key g \minor
  \time 2/4
  \tempo "Allegro" 4 = 104

  \repeat segno 2 {
    d'''16\f_\markup { \italic "brillante" }( ees''' d''' c''' bes'' c''' bes'' a'' | % m.1
    g''16 a'' g'' f'' ees'' f'' ees'' d'' | % m.2
    c''16 d'' c'' bes' a' bes' a' g' | % m.3
    fis'16 g' a' bes' c'' d'' ees'' c'' | % m.4
    bes'16 d'' c'' bes' a' c'' bes' a') | % m.5

    g'16( a' g' fis' g' bes' a' g' | % m.6
    fis'16_\markup { \italic "dim." } g' a' g' d'8-.) d''8-. | % m.7
    d''8-._\markup { \italic "rall." } d''4-^( d'''8-.) | % m.8
    d'''16\f^\markup { \italic "a tempo" }( ees''' d''' c''' bes'' c''' bes'' a'' | % m.9
    g''16 a'' g'' f'' ees'' f'' ees'' d'' | % m.10
    c''16 d'' c'' bes' a' bes' a' g' | % m.11

    fis'16 g' a' bes' c'' d'' ees'' c'' | % m.12
    bes'16 d'' c'' bes' a' c'' bes' a' | % m.13
    g'16 bes' a' g' fis' d' e'! fis' | % m.14
    g'8-^ a'16 bes' c'' d'' e''! fis'' | % m.15
    g''8-.) r8 r4 | % m.16
    \volta 2 \fine
    \volta 1 {
      <d'' f''!>2\f~ | % m.17
    <d'' f''>4 <c'' ees'' f''>4 | % m.18
    <d'' f''>2~ | % m.19
    <d'' f''>4 <c'' ees'' f''>4 | % m.20
    <d'' f''>16-.\p f''16( e''! f'' g'' f'' e'' f'') | % m.21
    f''16( ees''! d'' ees'') ees''16( d'' cis'' d'') | % m.22

    d''16( c''! b'! c'') c''16( bes'! a' bes') | % m.23
    a'16(\< bes' c'' d'' ees'' f'' g'' a''\! | % m.24
      bes''16\> a'' g'' f'' e''!\!\p f'' g'' f'') | % m.25
    f''16( ees''! d'' ees'') ees''16( d'' cis'' d'') | % m.26
    d''16( c''! b'! c'') c''16( bes'! a' bes') | % m.27

    bes'16( a' gis' a') a'16( g'! fis' g') | % m.28
    g'16( fis' eis' fis' a' g' fis' g' | % m.29
    g'16-.) d'16( e'! fis' g' a' b'! cis'' | % m.30
    d''16-.) d''16( e''! fis'' g'' a'' b''! cis''' | % m.31
      d'''8-.) d'''16_\markup { \italic "cresc." }( cis''' d''' cis''' d''' cis''') | % m.32
    }
  }
}

lh = {
  \clef bass
  \key g \minor
  \time 2/4

  \repeat segno 2 {
    <g bes d'>2~ | % m.1
    <g bes d'>2 | % m.2
    <g c' ees'>2~ | % m.3
    <g c' ees'>2 | % m.4
    <g bes d'>8-. r8 <c ees a>8-. r8 | % m.5

    <cis g bes>2 | % m.6
    <d fis a>4. r8 | % m.7
    <d g bes>4( <d a c'>4 | % m.8
    <g bes>8) r8 <g bes d'>4-^~ | % m.9
    <g bes d'>4 <g bes d'>4 | % m.10
    <g c' ees'>8 r8 <g c' ees'>4-^~ | % m.11

    <g c' ees'>4 <g c' ees'>4 | % m.12
    <g bes d'>8-. r8 <c ees a>8-. r8 | % m.13
    <d g bes>8-. r8 <d a c'>8-. r8 | % m.14
    <g bes>2~ | % m.15
    <g bes>8 r8 r4 | % m.16
    \volta 2 \fine
    \volta 1 {
      bes,16( a, bes, c d c d ees | % m.17
    f16 e! f g a f g a | % m.18
    bes16 a bes c' d' c' d' ees'! | % m.19
    \clef treble f'16 e'! f' g' a' f' g' a' | % m.20
    bes'8-.) r8 <a' c''>8-.\p r8 | % m.21
    <g' bes'>8-. r8 <f' a'>8-. r8 | % m.22

    <ees' g'>8-. r8 <d' f'>8-. r8 | % m.23
    <c' ees'>2~ | % m.24
    <c' ees'>8-. r8 r8 <a' c''>8-.\p | % m.25
    <g' bes'>8-. r8 <f' a'>8-. r8 | % m.26
    <ees' g'>8-. r8 <d' f'>8-. r8 | % m.27

    <c' ees'>8-. r8 <bes d'>8-. r8 \clef bass | % m.28
    <a c'>8-. r8 <g bes>8-. r8 | % m.29
    <d fis a>2~ | % m.30
    <d fis a>2~ | % m.31
      <d fis a>8 r8 r4 | % m.32
    }
  }
}

music = \new PianoStaff <<
  \new Staff = "rh" \rh
  \new Staff = "lh" \lh
>>

\score {
  \music
  \layout {}
}

\score {
  \unfoldRepeats \music
  \midi {
    \tempo 4 = 104
  }
}
