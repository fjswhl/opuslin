\version "2.26.0"

\header {
  title = "Sonatina in G major, Op. 55 No. 2 — II. Cantabile"
  composer = "Friedrich Kuhlau (1786–1832)"
  tagline = ##f
}

upper = {
  \clef treble
  \key c \major
  \time 3/4
  \tempo "Cantabile"

  \repeat volta 2 {
    g'4(\p c''4 e''8.--[ d''16] | % m.1
    c''4 g'4) g'4( | % m.2
    g''4.-> f''16[ e''] e''8[ d''16 c'']) | % m.3
    cis''8.->([ d''32 e''] d''4) r4 | % m.4
    g'4( c''4 e''8.--[ d''16] | % m.5
    c''4 e''4 a''8.--[\> fis''16\!] | % m.6
    g''16[ d'' b' g'] d'8-.)[ d'-. <d' c''>-. <d' fis'>-.] | % m.7
    <d' fis' a'>4( <d' g'>8-.) g'8[( g' g']) | % m.8
  }

  \repeat volta 2 {
    g'4(\p g''4-> f''16[ e'' d'' c''] | % m.9
    c''4 b'8) r16 g'16[( as' a' bes' b'] | % m.10
    c''8[\< \grace { d''16[ c'' b'] } c''16 d''] es''4->\!\> fis'4\!) | % m.11
    g'4.(\p g''8-.[ g''-. g''-.]) | % m.12
    g''4(\< c'''4\turn\! e'''8.--[\> d'''16\!] | % m.13
    c'''16-.[ b''-. a''-. g''-.] f''-.[ e''-. d''-. c''-.] b'-.[ bes'-. a'-. as'-.]) | % m.14
    g'4.-- g'8[( <g' f''> <g' b'>]) | % m.15
  }
  \alternative {
    {
      <g' b' d''>4( <g' c''>8-.) g'8[( g' g']) | % m.16a
    }
    {
      <g' b' d''>4( <g' c''>8-.) r8 r4 | % m.16b
    }
  }

  <b' g''>4--( <c'' e''>8-.) r8 r4 | % m.17
  \ottava #1
  <d'' b''>4~ <d'' b''>16[ <e'' c'''>-.-- <f'' d'''>-.-- <g'' e'''>-.] <a'' f'''>-.[ <b'' g'''>-. <c''' a'''>-. <d''' b'''>-.] | % m.18
  <e''' c''''>4-. \ottava #0 <e' g' c''>4\pp r4 \bar "|." | % m.19
}

lower = {
  \clef bass
  \key c \major
  \time 3/4

  \repeat volta 2 {
    <c' e'>8[\pp g <c' e'> g <b f'> g] | % m.1
    <c' e'>8[_\markup { \italic "legato." } g <c' e'> g <c' e'> g] | % m.2
    <c' e'>8[ g <c' e'> g <c' e'> g] | % m.3
    <b f'>8[ g <b f'> g <b f'> g] | % m.4
    <c' e'>8[ g <c' e'> g <b f'> g] | % m.5
    <c' e'>8[ g <c' e'> g <c' es'> g] | % m.6
    <b d'>4 r8 <d g b>8[( <d fis a> <d a c'>]) | % m.7
    <d c'>4( <g b>8-.) r8 r4 | % m.8
  }

  \repeat volta 2 {
    <b d'>8[\pp g <b d'> g <c' e'> g] | % m.9
    <d' f'>8[_\markup { \italic "legato." } g <d' f'> g <d' f'> g] | % m.10
    <c' es'>8[ \grace { s16 s16 s16 } g8 <c' es'>8 g8 <c' es'>8 g8] | % m.11
    <b d'>8[ g <b d'> g <b dis'> g] | % m.12
    <c' e'>8[ g <c' e'> g <b f'> g] | % m.13
    <c' e'>4 r4 r4 | % m.14
    r16 g,16[( c e] g8)[ <g c' e'> <g b d'> <g d' f'>] | % m.15
  }
  \alternative {
    {
      <g f'>4( <c' e'>8-.) r8 r4 | % m.16a
    }
    {
      <g f'>4( <c' e'>8-.) r8 r4 | % m.16b
    }
  }

  <g d'>4( <c' e'>8-.) r8 r4 | % m.17
  <g d' f'>2.->(_\markup { \italic "dim. e rit." } | % m.18
  <c' e'>4-.) <c c'>4 r4 \bar "|." | % m.19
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
    \tempo 4 = 68
  }
}
