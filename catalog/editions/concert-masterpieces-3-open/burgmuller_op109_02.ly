\version "2.26.0"

\header {
  title = "Les perles"
  subtitle = "18 Études de genre, Op. 109, No. 2"
  composer = "Friedrich Burgmüller (1806-1874)"
  source = "Edition Wood, B.F.W. 1448-16 (1902)"
  tagline = ##f
}

global = {
  \key c \major
  \time 3/4
  \tempo "Moderato." 4 = 84
}

right = {
  \global
  \clef treble

  \repeat volta 2 {
    % m. 1 (pp leggierissimo)
    e''16\( f''32 g''32 a''32 b''32 c'''32 d'''32 e'''32-.\)
    e'''32\( f'''32 g'''32
    \ottava #1 a'''32 b'''32 c''''32 d''''32 e''''16-.\)
    \ottava #0 r16 e''8->\( |

    % m. 2
    g''16 f''32 a''32
    \ottava #1 g''32 a''32 b''32 c'''32 d'''32-.\)
    d'''32\( e'''32 f'''32 g'''32 a'''32 b'''32 c''''32 f''''16-.\)
    \ottava #0 r16 c''8->\( |

    % m. 3
    c''16 d''32 e''32 f''32 g''32 a''32 b''32 c'''32-.\)
    c'''32\( d'''32 e'''32
    \ottava #1 f'''32 g'''32 a'''32 b'''32 c''''16-.\)
    \ottava #0 r16 e''8->\( |

    % m. 4
    b'16 c''32 d''32 e''32 f''32 g''32 a''32 b''32-.\)
    b''32\( c'''32 d'''32
    \ottava #1 e'''32 f'''32 g'''32 a'''32 b'''16-.\)
    \ottava #0 r16 b'8->\( |

    % m. 5 (mf)
    a'16 b'32 c''32 d''32 e''32 f''32 g''32 a''32-.\)
    a''32\( b''32 c'''32 d'''32 e'''32 f'''32 g'''32 a'''16-.\)
    r16 b'8->\( |

    % m. 6 (dim.)
    g'16 a'32 b'32 c''32 d''32 e''32 f''32 g''32-.\)
    g''32\( a''32 b''32 c'''32 d'''32 e'''32 f'''32 g'''16-.\)
    r16 e''8->\( |

    % m. 7
    c''16 d''32 e''32 f''32 g''32 a''32 b''32 c'''32-.\)
    c'''32\( d'''32 e'''32
    \ottava #1 f'''32 g'''32 a'''32 b'''32 c''''16-.\)
    \ottava #0 r16 c''8->\( |

    % m. 8 (p)
    c''16 d''32 e''32 f''32 g''32 a''32 b''32 c'''32-.\)
    c'''32\( d'''32 e'''32
    \ottava #1 f'''32 g'''32 a'''32 b'''32 c''''16-.\)
    \ottava #0 r16 r8 |
  }

  % m. 9 (mf >)
  \acciaccatura a''8 c'''16\( b''32 a''32 g''32 fis''32 e''32 d''32 c''32-.\)
  b'32\( a'32 g'32 fis'32 e'32 d'32 c'32 b16-.\) r16 c'''8-> |

  % m. 10 (>)
  g'''16\( fis'''32 e'''32 d'''32 c'''32 b''32 a''32 g''32-.\)
  fis''32\( e''32 d''32 c''32 b'32 a'32 g'32 fis'16-.\) r16 a''8-> |

  % m. 11 (sfz >)
  \acciaccatura d''8 c'''16\( b''32 a''32 g''32 fis''32 e''32 d''32 c''32-.\)
  b'32\( a'32 g'32 fis'32 e'32 d'32 c'32 b16-.\) r16 a''8-> |

  % m. 12 (dim. e poco riten.) — exact 8+8+8 = 24 thirty-seconds
  a''16\( b''32 c'''32 d'''32 e'''32 fis'''32 g'''32\)
  a'32\( b'32 c''32 d''32 e''32 f''32 g''32 a''32-.\)
  d'32\( e'32 fis'32 g'32 a'32 b'32 c''32 d''32\) |

  % m. 13 (a tempo, pp una corda)
  c'''16\( b''32 a''32 g''32 fis''32 e''32 d''32 c''32-.\)
  b'32\( a'32 g'32 fis'32 e'32 d'32 c'32 b16-.\) r16 c'''8-> |

  % m. 14 (>)
  g'''16\( fis'''32 e'''32 d'''32 c'''32 b''32 a''32 g''32-.\)
  fis''32\( e''32 d''32 c''32 b'32 a'32 g'32 fis'16-.\) r16 a''8-> |

  % m. 15 (sf > riten.)
  \acciaccatura d''8 c'''16\( b''32 a''32 g''32 fis''32 e''32 d''32 c''32-.\)
  b'32\( a'32 g'32 fis'32 e'32 d'32 c'32 b16-.\) r16 b''16.\( c'''32\) |

  % m. 16 (a tempo, f, riten.) — exact 8+8+8 = 24 thirty-seconds
  <<
    { \voiceOne c'''8-. s8 s2 }
    \new Voice { \voiceTwo g16\( a32 b32 c'32 d'32 e'32 f'32\) r32 g'32\( a'32 b'32 c''32 d''32 e''32 f''32\) r32 g'32\( a'32 b'32 c''32 d''32 e''32 fis''32\) }
  >> |

  % m. 17 (tre corde, ff energico)
  e''16\(^\markup { \italic "tre corde" } f''32 g''32 a''32 b''32 c'''32 d'''32 e'''32-.\)
  e'''32\( f'''32 g'''32
  \ottava #1 a'''32 b'''32 c''''32 d''''32 e''''16-.\)
  \ottava #0 r16 e''8->\( |

  % m. 18
  g''16 f''32 a''32
  \ottava #1 g''32 a''32 b''32 c'''32 d'''32-.\)
  d'''32\( e'''32 f'''32 g'''32 a'''32 b'''32 c''''32 f''''16-.\)
  \ottava #0 r16 c''8->\( |

  % m. 19
  c''16 d''32 e''32 f''32 g''32 a''32 b''32 c'''32-.\)
  c'''32\( d'''32 e'''32
  \ottava #1 f'''32 g'''32 a'''32 b'''32 c''''16-.\)
  \ottava #0 r16 e''8->\( |

  % m. 20
  b'16 c''32 d''32 e''32 f''32 g''32 a''32 b''32-.\)
  b''32\( c'''32 d'''32
  \ottava #1 e'''32 f'''32 g'''32 a'''32 b'''16-.\)
  \ottava #0 r16 b'8->\( |

  % m. 21 (mf)
  a'16 b'32 c''32 d''32 e''32 f''32 g''32 a''32-.\)
  a''32\( b''32 c'''32 d'''32 e'''32 f'''32 g'''32 a'''16-.\)
  r16 b'8->\( |

  % m. 22 (dim.)
  g'16 a'32 b'32 c''32 d''32 e''32 f''32 g''32-.\)
  g''32\( a''32 b''32 c'''32 d'''32 e'''32 f'''32 g'''16-.\)
  r16 e''8->\( |

  % m. 23
  c''16 d''32 e''32 f''32 g''32 a''32 b''32 c'''32-.\)
  c'''32\( d'''32 e'''32
  \ottava #1 f'''32 g'''32 a'''32 b'''32 c''''16-.\)
  \ottava #0 r16 c''8->\( |

  % m. 24 (p)
  c''16 d''32 e''32 f''32 g''32 a''32 b''32 c'''32-.\)
  c'''32\( d'''32 e'''32
  \ottava #1 f'''32 g'''32 a'''32 b'''32 c''''16-.\)
  \ottava #0 r16 c''8->\( |

  % m. 25 (dim. e dolce)
  c''16 d''32 e''32 f''32 g''32 a''32 b''32 c'''32-.\)
  c'''32\( d'''32 e'''32
  \ottava #1 f'''32 g'''32 a'''32 b'''32 c''''16-.\)
  \ottava #0 r16 c''8->\( |

  % m. 26 (pp)
  c''16 d''32 e''32 f''32 g''32 a''32 b''32 c'''32-.\)
  c'''32\( d'''32 e'''32
  \ottava #1 f'''32 g'''32 a'''32 b'''32 c''''16-.\)
  \ottava #0 r16 c''8->\( |

  % m. 27 (dim. ppp)
  c''16 d''32 e''32 f''32 g''32 a''32 b''32 c'''32-.\)
  c'''32\( d'''32 e'''32
  \ottava #1 f'''32 g'''32 a'''32 b'''32 c''''16-.\)
  \ottava #0 r16 c''8->\( |

  % m. 28 (vivo e molto cresc.) — exact 8+8+8 = 24 thirty-seconds
  e''16 f''32 g''32 a''32 b''32 c'''32 d'''32
  e'''32 g''32 a''32 b''32 c'''32 d'''32 e'''32 f'''32
  g'''32 a''32 b''32 c'''32 d'''32 e'''32 f'''32 g'''32 |

  % m. 29 (sf) — exact 8+8+8 = 24 thirty-seconds
  \ottava #1 a'''32 b'''32 c''''32 d''''32 e''''32 f''''32 g''''32 a''''32
  \ottava #0 g'''16-.\) r16 r8 <e' g' c'' e''>8-> r8 |

  % m. 30 (f)
  <c' e' g' c''>2 r4 |
  \bar "|."
}

left = {
  \global
  \clef bass

  \repeat volta 2 {
    % m. 1
    <c, c>4\sustainOn <g c' e'>4 <g c' e'>4\sustainOff |
    % m. 2
    <d, d>4\sustainOn <f b d'>4 <f b d'>4\sustainOff |
    % m. 3
    <g,, g,>4\sustainOn <g c' e'>4 <g c' e'>4\sustainOff |
    % m. 4
    <g,, g,>4\sustainOn <f g d'>4 <f g d'>4\sustainOff |
    % m. 5
    <f,, f,>4\sustainOn <e a c'>4 <e a c'>4\sustainOff |
    % m. 6
    <g,, g,>4\sustainOn <g c' e'>4 <g c' e'>4\sustainOff |
    % m. 7
    <c,, c,>4\sustainOn <e g c'>4 <e g c'>4\sustainOff |
    % m. 8
    <c, c>4\sustainOn <e g c'>4 <e g c'>4\sustainOff |
  }

  % m. 9
  g,4\sustainOn <g b d'>4 <g b d'>4\sustainOff |
  % m. 10
  g,4\sustainOn <g b d'>4 <g b d'>4\sustainOff |
  % m. 11
  d4\sustainOn <fis a c'>4 <fis a c'>4\sustainOff |
  % m. 12
  d4\sustainOn <fis a d'>4 <fis a d'>4\sustainOff |
  % m. 13
  g,4\sustainOn <g b d'>4 <g b d'>4\sustainOff |
  % m. 14
  g,4\sustainOn <g b d'>4 <g b d'>4\sustainOff |
  % m. 15
  <d, d>4\sustainOn <fis a c'>4 <fis a c'>4\sustainOff |
  % m. 16 — exact 8+8+8 = 24 thirty-seconds
  <<
    { \voiceOne <c e g>8-.\sustainOn s4. s8\sustainOff s8 }
    \new Voice { \voiceTwo g,16\( a,32 b,32 c32 d32 e32 f32\) r32 g32\( a32 b32 c'32 d'32 e'32 f'32\) r16 r8. }
  >> |

  % m. 17
  <c, c>4\sustainOn <g c' e'>4 <g c' e'>4\sustainOff |
  % m. 18
  <d, d>4\sustainOn <f b d'>4 <f b d'>4\sustainOff |
  % m. 19
  <g,, g,>4\sustainOn <g c' e'>4 <g c' e'>4\sustainOff |
  % m. 20
  <g,, g,>4\sustainOn <f g d'>4 <f g d'>4\sustainOff |
  % m. 21
  <f,, f,>4\sustainOn <e a c'>4 <e a c'>4\sustainOff |
  % m. 22
  <g,, g,>4\sustainOn <g c' e'>4 <g c' e'>4\sustainOff |
  % m. 23
  <c,, c,>4\sustainOn <e g c'>4 <e g c'>4\sustainOff |
  % m. 24
  <c, c>4\sustainOn <e g c'>4 <e g c'>4\sustainOff |
  % m. 25
  <c, c>4\sustainOn <e g c'>4 <e g c'>4\sustainOff |
  % m. 26
  <c, c>4\sustainOn <e g c'>4 <e g c'>4\sustainOff |
  % m. 27
  <c, c>4\sustainOn <e g c'>4 <e g c'>4\sustainOff |
  % m. 28 — exact 8+8+8 = 24 thirty-seconds
  <c, c>4\sustainOn
  \clef treble
  c'32\( d'32 e'32 f'32 g'32 a'32 b'32 c''32
  d''32 e''32 f''32 g''32 a''32 b''32 c'''32 d'''32\) |
  % m. 29 — exact 8+8+8 = 24 thirty-seconds
  d''32\( c''32 d''32 e''32 f''32 g''32 a''32 b''32
  c'''16-.\)\sustainOff r16 r8 \clef bass <c, g, c e g>8->\sustainOn r8\sustainOff |
  % m. 30
  <c, g, c e g c'>2\sustainOn r4\sustainOff |
  \bar "|."
}

dynamics = {
  \repeat volta 2 {
    % m. 1
    s2.^\markup { \dynamic pp \italic "leggierissimo" } |
    % m. 2-4
    s2.*3 |
    % m. 5
    s4\mf\< s2\! |
    % m. 6
    s2.^\markup { \italic "dim." } |
    % m. 7
    s2. |
    % m. 8
    s2.\p |
  }
  % m. 9
  s4\mf\> s2\! |
  % m. 10
  s2. |
  % m. 11
  s4\sfz\> s2\! |
  % m. 12
  s2.^\markup { \italic "dim. e poco riten." } |
  % m. 13
  s2.^\markup { \dynamic pp \italic "una corda" } |
  % m. 14
  s2. |
  % m. 15
  s4\sf\> s4 s4^\markup { \italic "riten." } |
  % m. 16
  s4\f\< s4 s4^\markup { \italic "riten." } |
  % m. 17
  s2.^\markup { \dynamic ff \italic "energico" } |
  % m. 18-20
  s2.*3 |
  % m. 21
  s4\mf\< s2\! |
  % m. 22
  s2.^\markup { \italic "dim." } |
  % m. 23
  s2. |
  % m. 24
  s2.\p |
  % m. 25
  s2.^\markup { \italic "dim. e dolce" } |
  % m. 26
  s2.\pp |
  % m. 27
  s2.\ppp |
  % m. 28
  s2.^\markup { \italic "vivo e molto cresc." } |
  % m. 29
  s2 s4\sf |
  % m. 30
  s2.\f |
}

\score {
  \new PianoStaff <<
    \new Staff = "right" \right
    \new Dynamics \dynamics
    \new Staff = "left" \left
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" \right
      \new Staff = "left" \left
    >>
  }
  \midi {
    \tempo 4 = 84
  }
}
