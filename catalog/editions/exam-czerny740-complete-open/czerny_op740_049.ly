\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 49"
  subtitle = "Octaves Bravura"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key g \major
  \time 2/4
  \tempo "Vivace" 4 = 116

  % Page 50 (b6_p24), System 1 (m. 1-4)
  \repeat volta 2 {
    <g'' b''>16-.\f <d'' d'''>-. <g'' b''>-. <d'' d'''>-. <g'' b''>-. <d'' d'''>-. <g'' b''>-. <d'' d'''>-. | % m.1
    <a'' c'''>16-. <d'' d'''>-. <a'' c'''>-. <d'' d'''>-. <g'' b''>-. <d'' d'''>-. <g'' b''>-. <d'' d'''>-. | % m.2
    <g'' b''>16_\markup { \italic "sempre staccato." } <d'' d'''> <g'' b''> <d'' d'''> <g'' b''> <d'' d'''> <g'' b''> <d'' d'''> | % m.3
    <a'' c'''>16 <d'' d'''> <a'' c'''> <d'' d'''> <g'' b''> <d'' d'''> <g'' b''> <d'' d'''> | % m.4
  }

  % Systems 2-5 (m. 5-20)
  \repeat volta 2 {
    % System 2 (m. 5-8)
    <b'' d'''>16-.\f <e'' e'''>-. <b'' d'''>-. <e'' e'''>-. <b'' d'''>-. <e'' e'''>-. <b'' d'''>-. <e'' e'''>-. | % m.5
    <a'' c'''>16 <e'' e'''> <a'' c'''> <e'' e'''> <a'' c'''> <e'' e'''> <a'' c'''> <e'' e'''> | % m.6
    <gis'' b''>16 <e'' e'''> <gis'' b''> <e'' e'''> <gis'' b''> <e'' e'''> <gis'' b''> <e'' e'''> | % m.7
    <a'' c'''>16 <e'' e'''> <a'' c'''> <e'' e'''> <a'' c'''> <e'' e'''> <a'' c'''> <e'' e'''> | % m.8

    % System 3 (m. 9-12)
    <a'' c'''>16 <d'' d'''> <a'' c'''> <d'' d'''> <a'' c'''> <d'' d'''> <a'' c'''> <d'' d'''> | % m.9
    <g'' b''>16 <d'' d'''> <g'' b''> <d'' d'''> <g'' b''> <d'' d'''> <g'' b''> <d'' d'''> | % m.10
    <fis'' a''>16 <d'' d'''> <fis'' a''> <d'' d'''> <fis'' a''> <d'' d'''> <fis'' a''> <d'' d'''> | % m.11
    <g'' b''>16 <d'' d'''> <g'' b''> <d'' d'''> <g'' b''> <d'' d'''> <g'' b''> <d'' d'''> | % m.12

    % System 4 (m. 13-16)
    <g' g''>16-. <a' a''>-. <b' b''>-. <c'' c'''>-. <d'' d'''>-. <e'' e'''>-. <fis'' fis'''>-. <g'' g'''>-. | % m.13
    <a'' a'''>16-. <fis'' fis'''>-. <g'' g'''>-. <a'' a'''>-. <b'' b'''>8-. <d''' d''''>8-. | % m.14
    <g' g''>16 <a' a''> <b' b''> <c'' c'''> <d'' d'''> <e'' e'''> <fis'' fis'''> <g'' g'''> | % m.15
    <a'' a'''>16 <fis'' fis'''> <g'' g'''> <a'' a'''> <b'' b'''>4-> | % m.16

    % System 5 (m. 17-20)
    \ottava #1 <g''' b''' d''''>16-.\ff d'''-. <g''' b''' d''''>-. d'''-. <g''' b''' d''''>-. d'''-. <g''' b''' d''''>-. d'''-. | % m.17
    <a''' c'''' d''''>16 d''' <a''' c'''' d''''> d''' <g''' b''' d''''> d''' <g''' b''' d''''> d''' | % m.18
    <g''' b''' d''''>16 d''' <g''' b''' d''''> d''' <g''' b''' d''''> d''' <g''' b''' d''''> d''' | % m.19
    \ottava #0 <a'' c''' d'''>16 d'' <a'' c''' d'''> d'' <b'' g'''>16 d'''16 g''8-. | % m.20
  }

  % Page 51 (b6_p25), Systems 1-2 (m. 21-28)
  \repeat volta 2 {
    % System 1 (m. 21-24)
    <g'' g'''>16\p <fis''! fis'''!> <a'' a'''> <g'' g'''> <f''! f'''!> <e'' e'''> <dis'' dis'''> <e'' e'''> | % m.21
    <f''! f'''!>16 <e'' e'''> <d''! d'''!> <c'' c'''> <b' b''> <d'' d'''> <c'' c'''> <g' g''> | % m.22
    <g' g''>16 <a' a''> <b' b''> <c'' c'''> <d'' d'''> <e'' e'''> <f''! f'''!> <g'' g'''> | % m.23
    \ottava #1 <a'' a'''>16\< <b'' b'''> <c''' c''''> <d''' d''''>\! <e''' e''''>8(\sf <c''' c''''>8-.) \ottava #0 | % m.24

    % System 2 (m. 25-28)
    <g'' g'''>16\p <fis''! fis'''!> <a'' a'''> <g'' g'''> <f''! f'''!> <e'' e'''> <dis'' dis'''> <e'' e'''> | % m.25
    <f''! f'''!>16_\markup { \italic "cresc." } <e'' e'''> <d''! d'''!> <c'' c'''> <b' b''> <d'' d'''> <c'' c'''> <g' g''> | % m.26
    <g' g''>16 <ais' ais''> <b' b''> <cis'' cis'''> <d'' d'''> <fis''! fis'''!> <g'' g'''> <b'' b'''> | % m.27
    \ottava #1 <d''' d''''>16\f <e''' e''''> <f'''! f''''!> <d''' d''''> <c'''! c''''!>4 \ottava #0 | % m.28
  }

  % Systems 3-6 (m. 29-44)
  \repeat volta 2 {
    % System 3 (m. 29-32)
    \ottava #1 <e''' e''''>16-.\p <dis''' dis''''>-. <e''' e''''>-. <f'''! f''''!>-. <e''' e''''>-. <d'''! d''''!>-. <c''' c''''>-. <b'' b'''>-. | % m.29
    <c''' c''''>16 <d''' d''''> <dis''' dis''''> <e''' e''''> <b'' b'''> <c''' c''''> <gis'' gis'''> <a'' a'''> | % m.30
    <b'' b'''>16 <a'' a'''> <gis'' gis'''> <f''! f'''!> <e'' e'''> <f'' f'''> <d'' d'''> <e'' e'''> | % m.31
    \ottava #0 <c'' c'''>16 <d'' d'''> <dis'' dis'''> <e'' e'''> <a' a''>8 r8 | % m.32

    % System 4 (m. 33-36)
    \ottava #1 <d'''! d''''!>16 <cis''' cis''''> <d''' d''''> <e''' e''''> <d''' d''''> <c'''! c''''!> <b'' b'''> <a'' a'''> | % m.33
    <ais'' ais'''>16 <b'' b'''> <cis''' cis''''> <d''' d''''> <ais'' ais'''> <b'' b'''> <fis''! fis'''!> <g'' g'''> | % m.34
    <gis'' gis'''>16 <a'' a'''> <c'''! c''''!> <a'' a'''> \ottava #0 <fis'' fis'''> <d'' d'''> <c'' c'''> <a' a''> | % m.35
    <b' b''>16 <c'' c'''> <cis'' cis'''> <d'' d'''> <g' g''>8 r8 | % m.36

    % System 5 (m. 37-40)
    <g'' g'''>16 <fis''! fis'''!> <a'' a'''> <g'' g'''> <f''! f'''!> <e'' e'''> <dis'' dis'''> <e'' e'''> | % m.37
    <f''! f'''!>16_\markup { \italic "cresc." } <e'' e'''> <d''! d'''!> <c'' c'''> <b' b''> <d'' d'''> <c'' c'''> <g' g''> | % m.38
    <g' g''>16 <a' a''> <b' b''> <c'' c'''> <d'' d'''> <e'' e'''> <f''! f'''!> <g'' g'''> | % m.39
    \ottava #1 <a'' a'''>16\< <b'' b'''> <c''' c''''> <d''' d''''>\! <e''' e''''>8(\sf <c''' c''''>8-.) | % m.40

    % System 6 (m. 41-44)
    <e''' c'''' e''''>16\f <d''' b''' d''''> <c''' a''' c''''> <b'' g''' b'''> <a'' f'''! a'''> <g'' e''' g'''> <f''! d''' f'''> <e'' c''' e'''> | % m.41
    \ottava #0 <d'' b'' d'''>16 <c'' a'' c'''> <b' g'' b''> <a' f''! a''> <g' e'' g''> <f'! d'' f''> <e' cis'' e''> <f' d'' f''> | % m.42
    <e' c''! e''>8-.\ff <g'' e''' g'''>8-. <e'' c''' e'''>8-. <g'' b'' d''' g'''>8-. | % m.43
    <c'' e'' g'' c'''>8 r8 r4 | % m.44
  }

  % Page 52 (b6_p26), System 1 (m. 45-48)
  \repeat volta 2 {
    <g'' b''>16-.\ff <d'' d'''>-. <g'' b''>-. <d'' d'''>-. <g'' b''>-. <d'' d'''>-. <g'' b''>-. <d'' d'''>-. | % m.45
    <a'' c'''>16 <d'' d'''> <a'' c'''> <d'' d'''> <g'' b''> <d'' d'''> <g'' b''> <d'' d'''> | % m.46
    <g'' b''>16 <d'' d'''> <g'' b''> <d'' d'''> <g'' b''> <d'' d'''> <g'' b''> <d'' d'''> | % m.47
    <a'' c'''>16 <d'' d'''> <a'' c'''> <d'' d'''> <g'' b''> <d'' d'''> <g'' b''> <d'' d'''> | % m.48
  }

  % System 2 (m. 49-52)
  <b'' d'''>16\f <e'' e'''> <b'' d'''> <e'' e'''> <b'' d'''> <e'' e'''> <b'' d'''> <e'' e'''> | % m.49
  <a'' c'''>16 <e'' e'''> <a'' c'''> <e'' e'''> <a'' c'''> <e'' e'''> <a'' c'''> <e'' e'''> | % m.50
  <gis'' b''>16 <e'' e'''> <gis'' b''> <e'' e'''> <gis'' b''> <e'' e'''> <gis'' b''> <e'' e'''> | % m.51
  <a'' c'''>16 <e'' e'''> <a'' c'''> <e'' e'''> <a'' c'''> <e'' e'''> <a'' c'''> <e'' e'''> | % m.52

  % System 3 (m. 53-56)
  <a'' c'''>16 <d'' d'''> <a'' c'''> <d'' d'''> <a'' c'''> <d'' d'''> <a'' c'''> <d'' d'''> | % m.53
  <g'' b''>16 <d'' d'''> <g'' b''> <d'' d'''> <g'' b''> <d'' d'''> <g'' b''> <d'' d'''> | % m.54
  <fis'' a''>16 <d'' d'''> <fis'' a''> <d'' d'''> <fis'' a''> <d'' d'''> <fis'' a''> <d'' d'''> | % m.55
  <g'' b''>16 <d'' d'''> <g'' b''> <d'' d'''> <g'' b''> <d'' d'''> <g'' b''> <d'' d'''> | % m.56

  % System 4 (m. 57-60)
  <g' g''>16 <a' a''> <b' b''> <c'' c'''> <d'' d'''> <e'' e'''> <fis'' fis'''> <g'' g'''> | % m.57
  <a'' a'''>16 <fis'' fis'''> <g'' g'''> <a'' a'''> <b'' b'''>8-. <d''' d''''>8-. | % m.58
  <g' g''>16 <a' a''> <b' b''> <c'' c'''> <d'' d'''> <e'' e'''> <fis'' fis'''> <g'' g'''> | % m.59
  <a'' a'''>16 <fis'' fis'''> <g'' g'''> <a'' a'''> <b'' b'''>4-> | % m.60

  % System 5 (m. 61-65)
  \ottava #1 <g''' b''' d''''>16-.\ff d'''-. <g''' b''' d''''>-. d'''-. <g''' b''' d''''>-. d'''-. <g''' b''' d''''>-. d'''-. | % m.61
  <a''' c'''' d''''>16 d''' <a''' c'''' d''''> d''' <g''' b''' d''''> d''' <g''' b''' d''''> d''' | % m.62
  <g''' b''' d''''>16 d''' <g''' b''' d''''> d''' <g''' b''' d''''> d''' <g''' b''' d''''> d''' | % m.63
  <e''' c'''' e''''>16 <e''' c'''' e''''> <d''' d''''> <c''' c''''> <b'' b'''> <a'' a'''> <g'' g'''> <fis'' fis'''> | % m.64
  <g'' b'' d''' g'''>16_\markup { \dynamic "ff" \italic "sempre." } <d'' d'''> <e'' e'''> <fis'' fis'''> <g'' g'''> <a'' a'''> <b'' b'''> <c''' c''''> | % m.65

  % System 6 (m. 66-71)
  <cis''' cis''''>16 <d''' d''''> <ais'' ais'''> <b'' b'''> <c'''! c''''!> <a''! a'''!> <fis'' fis'''> <d'' d'''> | % m.66
  <g'' b'' d''' g'''>16 <d'' d'''> <e'' e'''> <fis'' fis'''> <g'' g'''> <a'' a'''> <b'' b'''> <c''' c''''> | % m.67
  <cis''' cis''''>16 <d''' d''''> <ais'' ais'''> <b'' b'''> <c'''! c''''!> <a''! a'''!> <fis'' fis'''> <d'' d'''> | % m.68
  <g'' b'' d''' g'''>16 <b'' b'''> <fis'' fis'''> <g'' g'''> \ottava #0 <cis'' cis'''> <d'' d'''> <ais' ais''> <b' b''> | % m.69
  <g' g''>8 r8 <g'' b'' d''' g'''>8 r8 | % m.70
  <g b d' g'>2\fermata \bar "|." | % m.71
}

lower = {
  \clef bass
  \key g \major
  \time 2/4

  % Page 50 (b6_p24), System 1 (m. 1-4)
  \repeat volta 2 {
    <g,, g,>16-. <a,, a,>-. <b,, b,>-. <c, c>-. <d, d>-. <e, e>-. <fis, fis>-. <g, g>-. | % m.1
    <a, a>16-. <fis, fis>-. <g, g>-. <a, a>-. <b, b>8-. <d d'>8-. | % m.2
    <g,, g,>16 <a,, a,> <b,, b,> <c, c> <d, d> <e, e> <fis, fis> <g, g> | % m.3
    <a, a>16 <c c'> <fis, fis> <a, a> <g, g>4-> | % m.4
  }

  % Systems 2-5 (m. 5-20)
  \repeat volta 2 {
    % System 2 (m. 5-8)
    <gis,, gis,>16 <a,, a,> <b,, b,> <c, c> <d, d> <e, e> <fis, fis> <gis, gis> | % m.5
    <a, a>16 <gis, gis> <a, a> <b, b> <c c'> <b, b> <c c'> <d d'> | % m.6
    <e e'>16 <dis dis'> <e e'> <f! f'!> <e e'> <d! d'> <c c'> <b, b> | % m.7
    <c c'>8-. <e e'>8-. <a, a>4-> | % m.8

    % System 3 (m. 9-12)
    <fis,, fis,>16 <g,,! g,!> <a,, a,> <b,, b,> <c, c> <d, d> <e, e> <fis, fis> | % m.9
    <g, g>16 <fis, fis> <g, g> <a, a> <b, b> <a, a> <b, b> <c c'> | % m.10
    <d d'>16 <cis cis'> <d d'> <e e'> <d d'> <c! c'!> <b, b> <a, a> | % m.11
    <b, b>8 <d d'>8 <g, g>4-> | % m.12

    % System 4 (m. 13-16)
    g,16-. d-. <g b>-. d-. <g b>-. d-. <g b>-. d-. | % m.13
    <a c'>16 d <a c'> d <g b> d <g b> d | % m.14
    g,16 d <g b> d <g b> d <g b> d | % m.15
    <a c'>16 d <a c'> d <g b> d <g b> d | % m.16

    % System 5 (m. 17-20)
    <g,, g,>16 <a,, a,> <b,, b,> <c, c> <d, d> <e, e> <fis, fis> <g, g> | % m.17
    <a, a>16 <fis, fis> <g, g> <a, a> <b, b> <c c'> <d d'> <c c'> | % m.18
    <b, b>16 <a, a> <g, g> <fis, fis> <e, e> <d, d> <c, c> <b,, b,> | % m.19
    <d, d>8 <d,, d,>8 <g,, g,>8 r8 | % m.20
  }

  % Page 51 (b6_p25), Systems 1-2 (m. 21-28)
  \repeat volta 2 {
    % System 1 (m. 21-24)
    <c, c>8 g8( <c' e'>8 g8 | % m.21
    <c' e'>8 g8 <c' e'>8 g8) | % m.22
    <g,, g,>8 g8( <b f'!>8 g8 | % m.23
    <b f'!>8 g8) <c, c>8 <g c' e'>8 | % m.24

    % System 2 (m. 25-28)
    <c, c>8 g8( <c' e'>8 g8 | % m.25
    <c' e'>8 g8 <c' e'>8 g8) | % m.26
    <g,, g,>8 g8( <b f'!>8 g8 | % m.27
    <b f'!>8 g8) <c' e'>8-. c8-. | % m.28
  }

  % Systems 3-6 (m. 29-44)
  \repeat volta 2 {
    % System 3 (m. 29-32)
    <e, e>8 <gis b e'>8-. e8-. <gis b e'>8-. | % m.29
    <a, a>8 <a c' e'>8-. e8-. <a c' e'>8-. | % m.30
    <gis, gis>8 <b d' e'>8-. e8-. <b d' e'>8-. | % m.31
    <a, a>8 <a c'>8-. e8-. <a c'>8-. | % m.32

    % System 4 (m. 33-36)
    <fis,! fis!>8 <a c' d'>8 d8 <a c' d'>8 | % m.33
    <g, g>8 <g b d'>8 d8 <g b d'>8 | % m.34
    <d, d>8 <fis a d'>8 d8 <fis a d'>8 | % m.35
    <g, g>8 <g b>8 d8 <g b>8 | % m.36

    % System 5 (m. 37-40)
    <c, c>8 g8( <c' e'>8 g8 | % m.37
    <c' e'>8 g8 <c' e'>8 g8) | % m.38
    <g,, g,>8 g8( <b f'!>8 g8 | % m.39
    <b f'!>8 g8) <c, c>8 <g c' e'>8 | % m.40

    % System 6 (m. 41-44)
    <c, c>8 g8( <c' e'>8) r8 | % m.41
    <f,,! f,!>8 f!8( <a d'>8) r8 | % m.42
    <g,, g,>8 <g c' e'>8 <g, g>8 <g d' f'!>8 | % m.43
    <c' e'>8 <c c'>8 <c, c>8 r8 | % m.44
  }

  % Page 52 (b6_p26), System 1 (m. 45-48)
  \repeat volta 2 {
    <g,, g,>16 <a,, a,> <b,, b,> <c, c> <d, d> <e, e> <fis,! fis!> <g, g> | % m.45
    <a, a>16 <fis, fis> <g, g> <a, a> <b, b>8 <d d'>8-. | % m.46
    <g,, g,>16 <a,, a,> <b,, b,> <c, c> <d, d> <e, e> <fis, fis> <g, g> | % m.47
    <a, a>16 <c c'> <fis, fis> <a, a> <g, g>4-> | % m.48
  }

  % System 2 (m. 49-52)
  <gis,, gis,>16 <a,, a,> <b,, b,> <c, c> <d, d> <e, e> <fis, fis> <gis, gis> | % m.49
  <a, a>16 <gis, gis> <a, a> <b, b> <c c'> <b, b> <c c'> <d d'> | % m.50
  <e e'>16 <dis dis'> <e e'> <f! f'!> <e e'> <d! d'> <c c'> <b, b> | % m.51
  <c c'>8-. <e e'>8-. <a, a>4-> | % m.52

  % System 3 (m. 53-56)
  <fis,, fis,>16 <g,,! g,!> <a,, a,> <b,, b,> <c, c> <d, d> <e, e> <fis, fis> | % m.53
  <g, g>16 <fis, fis> <g, g> <a, a> <b, b> <a, a> <b, b> <c c'> | % m.54
  <d d'>16 <cis cis'> <d d'> <e e'> <d d'> <c! c'!> <b, b> <a, a> | % m.55
  <b, b>8-. <d d'>8-. <g, g>4-> | % m.56

  % System 4 (m. 57-60)
  g,16-. d-. <g b>-. d-. <g b>-. d-. <g b>-. d-. | % m.57
  <a c'>16 d <a c'> d <g b> d <g b> d | % m.58
  g,16 d <g b> d <g b> d <g b> d | % m.59
  <a c'>16 d <a c'> d <g b> d <g b> d | % m.60

  % System 5 (m. 61-65)
  <g,, g,>16 <a,, a,> <b,, b,> <c, c> <d, d> <e, e> <fis, fis> <g, g> | % m.61
  <a, a>16 <fis, fis> <g, g> <a, a> <b, b> <c c'> <d d'> <c c'> | % m.62
  <b, b>16 <a, a> <g, g> <fis, fis> <e, e> <d, d> <c, c> <b,, b,> | % m.63
  <c, c>8 <c e g>8 <d, d>8 <d a c'>8 | % m.64
  <g, g>16 <d, d> <e, e> <fis, fis> <g, g> <a, a> <b, b> <c c'> | % m.65

  % System 6 (m. 66-71)
  <cis cis'>16 <d d'> <ais, ais> <b, b> <c! c'!> <a,! a!> <fis, fis> <d, d> | % m.66
  <g, b, d g>16 <d, d> <e, e> <fis, fis> <g, g> <a, a> <b, b> <c c'> | % m.67
  <cis cis'>16 <d d'> <ais, ais> <b, b> <c! c'!> <a,! a!> <fis, fis> <d, d> | % m.68
  <g, b, d g>16 <b, b> <fis, fis> <g, g> <cis, cis> <d, d> <ais,, ais,> <b,, b,> | % m.69
  <g,, g,>8 r8 <b, d g b>8 r8 | % m.70
  <g,, g,>2\fermata \bar "|." | % m.71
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
    \tempo 4 = 116
  }
}
