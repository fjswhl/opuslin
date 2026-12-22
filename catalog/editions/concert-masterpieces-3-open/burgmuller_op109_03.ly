\version "2.26.0"

\header {
  title = "Le retour du pâtre"
  subtitle = "The Shepherd's Return — 18 Études de genre, Op. 109, No. 3"
  composer = "Friedrich Burgmüller (1806-1874)"
  source = "Edition Wood, B.F.W. 1448-16 (1902)"
  tagline = ##f
}

global = {
  \key g \major
  \time 3/4
  \tempo "Allegretto." 4 = 144
}

rightUpper = {
  \global
  \clef treble
  \partial 4.

  % m. 0 (pickup)
  \oneVoice
  d''8-. d''8( e''8) |

  % m. 1
  \voiceOne
  d''4. d''8-. d''8( e''8) |
  % m. 2
  d''4. d''8-. d''8( e''8) |
  % m. 3
  \oneVoice
  e''8( d''8) e''8( d''8) e''8( d''8) |
  % m. 4
  e''8( d''8) e''8( d''8) d''8( e''8) |

  \repeat volta 2 {
    % m. 5 (a tempo, p grazioso)
    g''8(^\markup { \italic "a tempo" } fis''8 \grace { e''16 fis''16 } e''8 d''8 b'8 g'8 |
    % m. 6
    \grace { g'16 a'16 } g'8 fis'8 e'8 c'8 d'8 g'8 |
    % m. 7
    e'8 a'8 e'8 fis'8 d'8 a'8 |
    % m. 8
    b'8 a'8 g'8 a'8 c''8 d''8) |
    % m. 9
    g''8( fis''8 \grace { e''16 fis''16 } e''8 d''8 b'8 g'8 |
    % m. 10
    \grace { g'16 a'16 } g'8 fis'8 e'8 c'8 d'8 g'8 |
    % m. 11
    e'8 a'8 e'8 fis'8 d'8 a'8) |
  }
  \alternative {
    {
      % m. 12 (1st ending)
      g'4 r8 d''8-. d''8( e''8) |
    }
    {
      % m. 13 (2nd ending)
      g'4 r8 d''8-. d''8-. dis''8-. |
    }
  }

  % m. 14 (mf)
  \grace { e''16 fis''16 } e''8-. cis''8-. d''8-. b''8-. a''8-. g''8-. |
  % m. 15
  g''8-. g''8-. g''8-. d''8-. e''8-. fis''8-. |
  % m. 16
  \grace { e''16 fis''16 } e''8-. cis''8-. d''8-. g''8-. fis''8-. e''8-. |
  % m. 17
  \grace { dis''16 e''16 } d''8-. cis''8-. d''8-. g''8-. g''8-. e''8-. |
  % m. 18
  \grace { e''16 fis''16 } e''8-. cis''8-. d''8-. b''8-. a''8-. g''8-. |
  % m. 19
  g''8-. g''8-. g''8-. d''8-. e''8-. fis''8-. |
  % m. 20
  g''8-. cis''8( d''8 e''8 \acciaccatura d''8 g''8-.) r16 g''16-. |
  % m. 21 (a tempo, pp dolciss.)
  d''4.^\markup { \italic "a tempo" } d''8-. d''8( e''8 |
  % m. 22
  g''8 fis''8 \grace { e''16 fis''16 } e''8 d''8 b'8 g'8 |
  % m. 23
  \grace { g'16 a'16 } g'8 fis'8 e'8 c'8 d'8 g'8 |
  % m. 24
  e'8 a'8 e'8 fis'8 d'8 a'8 |
  % m. 25
  b'8 a'8 g'8 a'8 c''8 d''8) |
  % m. 26
  g''8( fis''8 \grace { e''16 fis''16 } e''8 d''8 b'8 g'8 |
  % m. 27
  \grace { g'16 a'16 } g'8 fis'8 e'8 c'8 d'8 g'8 |
  % m. 28
  e'8 a'8 e'8 fis'8 d'8 a'8) |
  % m. 29
  g'4 r8 g'8-. a'8-. b'8-. |

  \bar "||"
  \key c \major
  \repeat volta 2 {
    % m. 30 (f energico)
    c''8-. d''8-. e''16 r16 e''8( e''8-.) r16 dis''16 |
    % m. 31
    e''4 e''8( c'''8-> b''8-> a''8->) |
    % m. 32
    g''8-. fis''8-. g''16 r16 g''8( g''8-.) r16 g''16 |
    % m. 33
    g''4 g''8( <c''' e'''>8-. <b'' d'''>8-. <a'' c'''>8-.) |
    % m. 34
    <g'' b''>8-. <f'' a''>8-. <e'' g''>8-. <d'' f''>8-. <c'' e''>8-. <b' d''>8-. |
    % m. 35
    <c'' e''>8-. <e'' g'' c'''>8-. <d'' f''>8-. <c'' e''>8-. <b' d''>8-. <a' c''>8-. |
    % m. 36
    <e' g' c''>8-. <d' g' b'>8-. <d' f' g'>8-. <e' g' c''>4.~ |
  }
  \alternative {
    {
      % m. 37 (1st ending)
      <e' g' c''>4 r8 g'8-. a'8-. b'8-. |
    }
    {
      % m. 38 (2nd ending)
      <e' g' c''>4 r8 c''8( d''8 e''8) |
    }
  }

  % m. 39
  e''8( a'8 ais'8 b'8 c''8 d''8) |
  % m. 40
  d''8( dis'8 e'8 f'8 g'8 a'8) |
  % m. 41
  g'8( c'8 c'8 cis'8 d'8 e'8) |
  % m. 42
  e'8 c'8 r8 d''8-. d''8( e''8) |
  % m. 43
  \voiceOne
  d''4. d''8-. d''8( e''8) |
  % m. 44
  d''4. d''8-. d''8( e''8) |
  % m. 45
  \oneVoice
  e''8( d''8) e''8( d''8) e''8( d''8) |
  % m. 46
  e''8( d''8) e''8( d''8) d''8( e''8) |

  \bar "||"
  \key g \major
  % m. 47 (a tempo, p grazioso)
  g''8(^\markup { \italic "a tempo" } fis''8 \grace { e''16 fis''16 } e''8 d''8 b'8 g'8 |
  % m. 48
  \grace { g'16 a'16 } g'8 fis'8 e'8 c'8 d'8 g'8 |
  % m. 49
  e'8 a'8 e'8 fis'8 d'8 a'8 |
  % m. 50
  b'8 a'8 g'8 a'8 c''8 d''8) |
  % m. 51
  g''8( fis''8 \grace { e''16 fis''16 } e''8 d''8 b'8 g'8 |
  % m. 52
  \grace { g'16 a'16 } g'8 fis'8 e'8 c'8 d'8 g'8 |
  % m. 53
  e'8 a'8 e'8 fis'8 d'8 a'8) |
  % m. 54 (p)
  g'4.( b'8 d''8 g''8 |
  % m. 55
  b''4. b''8 d'''8 g'''8) |
  % m. 56
  g'''8 r8 r8 fis'8( g'8 a'8 |
  % m. 57
  \voiceOne
  <g' b'>4-> <ais' cis''>8 <b' d''>8 <a' c''>8 <b' d''>8 |
  % m. 58
  \oneVoice
  <d' g'>4) <b' d'' g'' b''>8-.\arpeggio r8 r4 |
  \bar "|."
}

rightLower = {
  \global
  \clef treble
  \partial 4.

  % m. 0
  s4. |
  % m. 1
  \voiceTwo
  r8 g'8-. g'8-. r8 r4 |
  % m. 2
  r8 g'8-. g'8-. r8 r4 |
  % m. 3-4
  s2.*2 |

  \repeat volta 2 {
    s2.*7 |
  }
  \alternative {
    { s2. | }
    { s2. | }
  }

  s2.*16 |

  \key c \major
  \repeat volta 2 {
    s2.*7 |
  }
  \alternative {
    { s2. | }
    { s2. | }
  }

  s2.*4 |
  % m. 43
  \voiceTwo
  r8 fis'8-. fis'8-. r8 r4 |
  % m. 44
  r8 fis'8-. fis'8-. r8 r4 |
  % m. 45-46
  s2.*2 |

  \key g \major
  s2.*10 |
  % m. 57
  \voiceTwo
  r8 d'8 r8 d'8 r8 d'8 |
  % m. 58
  s2. |
  \bar "|."
}

left = {
  \global
  \clef bass
  \partial 4.

  % m. 0
  r8 r4 |
  % m. 1
  r8\sustainOn <g, g b>8-. <g, g b>8-.\sustainOff r8 r4 |
  % m. 2
  r8\sustainOn <g, g b>8-. <g, g b>8-.\sustainOff c'8( d'8 c'8) |
  % m. 3
  d'8( c'8) d'8( c'8) d'8( c'8) |
  % m. 4
  d'8( c'8) d'8( c'8) b8 r8 |

  \repeat volta 2 {
    % m. 5
    g,4-.\sustainOn d4( <g b>4)\sustainOff |
    % m. 6
    a,4-.\sustainOn d4( <fis c'>4)\sustainOff |
    % m. 7
    a,4-.\sustainOn d4( <fis c'>4)\sustainOff |
    % m. 8
    b,4-.\sustainOn d4( <g b>4)\sustainOff |
    % m. 9
    g,4-.\sustainOn d4( <g b>4)\sustainOff |
    % m. 10
    a,4-.\sustainOn d4( <fis c'>4)\sustainOff |
    % m. 11
    a,4-.\sustainOn d4( <fis c'>4)\sustainOff |
  }
  \alternative {
    {
      % m. 12
      <g b>4( g,8-.) r8 r4 |
    }
    {
      % m. 13
      <g b>4( g,8-.) r8 r4 |
    }
  }

  % m. 14
  d4-.\sustainOn <fis a d'>4-. <fis a d'>4-.\sustainOff |
  % m. 15
  d4-. <fis a d'>4-. <fis a d'>4-. |
  % m. 16
  a,4-.\sustainOn <gis b e'>4-. <gis b e'>4-.\sustainOff |
  % m. 17
  d4-. <fis a d'>4-. <fis a d'>4-. |
  % m. 18
  d4-. <fis a d'>4-. <fis a d'>4-. |
  % m. 19
  d4-. <fis a d'>4-. <fis a d'>4-. |
  % m. 20
  d4-.\sustainOn <g b d'>4 <dis a b>4\sustainOff |
  % m. 21
  <g b>4( g,8-.) r8 r4 |
  % m. 22
  g,4-.\sustainOn d4( <g b>4)\sustainOff |
  % m. 23
  a,4-.\sustainOn d4( <fis c'>4)\sustainOff |
  % m. 24
  a,4-.\sustainOn d4( <fis c'>4)\sustainOff |
  % m. 25
  b,4-.\sustainOn d4( <g b>4)\sustainOff |
  % m. 26
  g,4-.\sustainOn d4( <g b>4)\sustainOff |
  % m. 27
  a,4-.\sustainOn d4( <fis c'>4)\sustainOff |
  % m. 28
  a,4-.\sustainOn d4( <fis c'>4)\sustainOff |
  % m. 29
  <g b>4( g,8-.) r8 r4 |

  \bar "||"
  \key c \major
  \repeat volta 2 {
    % m. 30
    <c, c>4\sustainOn <e g c'>4 <e g c'>4\sustainOff |
    % m. 31
    <c, c>4\sustainOn <e g c'>4 <e g c'>4\sustainOff |
    % m. 32
    <g, g>4\sustainOn <b f' g'>4 <b f' g'>4\sustainOff |
    % m. 33
    <g, g>4\sustainOn <b f' g'>4 <b f' g'>4\sustainOff |
    % m. 34
    <g, g>4\sustainOn <b f' g'>4 <b f' g'>4\sustainOff |
    % m. 35
    <c e g>8 r8 r4 r4 |
    % m. 36
    r8 g8-. f8-. e8-. f8-. g8-. |
  }
  \alternative {
    {
      % m. 37
      c'4( c8-.) r8 r4 |
    }
    {
      % m. 38
      c'4( c8-.) c'8( d'8 e'8) |
    }
  }

  % m. 39
  e'8( a8 ais8 b8 c'8 d'8) |
  % m. 40
  d'8( dis8 e8 f8 g8 a8) |
  % m. 41
  e8 r8 <d f>4 <des f>4 |
  % m. 42
  <cis e g>4 g,8-. r8 r4 |
  % m. 43
  r8\sustainOn <d c'>8-. <d c'>8-.\sustainOff r8 r4 |
  % m. 44
  r8\sustainOn <d c'>8-. <d c'>8-.\sustainOff c'8( d'8 c'8) |
  % m. 45
  d'8( c'8) d'8( c'8) d'8( c'8) |
  % m. 46
  d'8( c'8) d'8( c'8) b8 r8 |

  \bar "||"
  \key g \major
  % m. 47
  g,4-.\sustainOn d4( <g b>4)\sustainOff |
  % m. 48
  a,4-.\sustainOn d4( <fis c'>4)\sustainOff |
  % m. 49
  a,4-.\sustainOn d4( <fis c'>4)\sustainOff |
  % m. 50
  b,4-.\sustainOn d4( <g b>4)\sustainOff |
  % m. 51
  g,4-.\sustainOn d4( <g b>4)\sustainOff |
  % m. 52
  a,4-.\sustainOn d4( <fis c'>4)\sustainOff |
  % m. 53
  a,4-.\sustainOn d4( <fis c'>4)\sustainOff |
  % m. 54
  g,8\sustainOn( d'8 b8 g8 d8 b,8)\sustainOff |
  % m. 55
  g,8\sustainOn( d'8 b8 g8 d8 b,8)\sustainOff |
  % m. 56
  g,8 r8 r4 r4 |
  % m. 57
  <g,, g,>4.\sustainOn <d, d>8-.\sustainOff <e, e>8-. <fis, fis>8-. |
  % m. 58
  <g, g>4\sustainOn <g,, g,>8-. r8 r4\sustainOff |
  \bar "|."
}

dynamics = {
  \partial 4.
  s4.^\markup { \dynamic p \italic "dolce" } |
  s2.*2 |
  s4\f\> s2\! |
  s2.^\markup { \italic "dim. e riten." } |
  \repeat volta 2 {
    s2.^\markup { \dynamic p \italic "grazioso" } |
    s2.*2 |
    s4\< s2\! |
    s4\sf\> s2\! |
    s2. |
    s2.^\markup { \italic "dim." } |
  }
  \alternative {
    { s2.\p | }
    { s4 s2\< | }
  }
  s2.\mf |
  s2. |
  s2.\> |
  s2.\> |
  s2.\> |
  s2.\< |
  s4\f\< s4^\markup { \italic "riten." } s4\> |
  s2.^\markup { \dynamic pp \italic "dolciss." } |
  s2.*7 |
  s2.\< |
  \repeat volta 2 {
    s2.^\markup { \dynamic f \italic "energico" } |
    s4\< s4\sf s4\> |
    s2. |
    s4\< s4\sf s4\> |
    s2. |
    s4\sf s2\> |
    s2.^\markup { \italic "dim." } |
  }
  \alternative {
    { s4 s2\< | }
    { s4 s2\< | }
  }
  s4\mf\< s2 |
  s4\> s2\< |
  s4\> s2\< |
  s4\f s2^\markup { \dynamic p \italic "dolce" } |
  s2.*2 |
  s4\f\> s2\! |
  s2.^\markup { \italic "dim. riten." } |
  s2.^\markup { \dynamic p \italic "grazioso" } |
  s2.*2 |
  s4\< s2\! |
  s4\sf\> s2\! |
  s2. |
  s2.^\markup { \italic "dim." } |
  s2.\p |
  s2.\< |
  s2.\< |
  s4\sf\> s2\! |
  s2.\sf |
}

\score {
  \new PianoStaff <<
    \new Staff = "right" <<
      \new Voice = "rightUpper" \rightUpper
      \new Voice = "rightLower" \rightLower
    >>
    \new Dynamics \dynamics
    \new Staff = "left" \left
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" <<
        \new Voice = "rightUpper" \rightUpper
        \new Voice = "rightLower" \rightLower
      >>
      \new Staff = "left" \left
    >>
  }
  \midi {
    \tempo 4 = 144
  }
}
