\version "2.26.0"

\header {
  title = "Einsame Blumen"
  subtitle = "Waldszenen, Op. 82, No. 3"
  composer = "Robert Schumann (1810-1856)"
  source = "Bartholf Senff, Leipzig (1850), Pl. 12"
  license = "Public Domain"
  tagline = ##f
}

\paper {
  #(set-paper-size "a4")
  ragged-last-bottom = ##f
}

rightHand = {
  \clef treble
  \key bes \major
  \time 2/4
  \tempo "Einfach" 4 = 96

  % mm. 1-7 (p06_s1)
  % m. 1
  bes'8(\p d''8 c''8 bes'8) |
  % m. 2
  bes'8( f''8 d''8 c''8) |
  % m. 3
  a'8( c''8 bes'8 a'8) |
  % m. 4
  << { g'4 f'4 } \\ { e'8(_\markup { \italic dimin. } f'8 e'8 d'8) } >> |
  % m. 5
  a'8( g'8 f'8 g'8) |
  % m. 6
  << { a'4 s4 } \\ { g'8( f'8 e'!8 f'8) } >> |
  % m. 7
  bes'8(\< a'8 b'!8 c''8)\! |

  % mm. 8-14 (p06_s2)
  % m. 8
  d''!8( c''8 bes'8 a'8) |
  % m. 9
  << { g'8( g'8 f'8 g'8) } \\ { d'8(\> e'8 d'8 c'8)\! } >> |
  % m. 10
  << { a'2 } \\ { g'4 f'4 } >> |
  % m. 11
  bes'8( d''8 c''8 bes'8) |
  % m. 12
  << { d''8( c''8) s4 } \\ { g'8( a'!8 bes'8 f'8) } >> |
  % m. 13
  a'8( c''8 bes'8 a'8) |
  % m. 14
  << { g'4 f'4 } \\ { e'8(_\markup { \italic dimin. } f'8 e'8 d'8) } >> |

  % mm. 15-21 (p06_s3)
  % m. 15
  bes'8(\< d''8 c''8 bes'8)\! |
  % m. 16
  d''8(\> g'8 a'8 bes'8)\! |
  % m. 17
  << { c''4. bes'8 } \\ { f'8( g'8 f'8 e'8) } >> |
  % m. 18
  << { bes'4 a'4 } \\ { r4 f'4 } >> |
  \bar "||"
  % m. 19
  d''8( bes'8 g''8 ees''8) |
  % m. 20
  d''8(\fp c''8 bes'8 a'8) |
  % m. 21
  c''8( bes'8 a'8 g'8) |

  % mm. 22-28 (p06_s4)
  % m. 22
  g'4( fis'4) |
  % m. 23
  <bes' d''>8( <g' bes'>8 <ees'' g''>8 <c'' ees''>8) |
  % m. 24
  << { <g' d''>8(\fp <g' c''>8 <d' bes'>8 <d' a'>8) } \\ { s4 s4 } >> |
  % m. 25
  << { a'8( g'8 f'8 g'8) } \\ { c'4 d'8( e'!8) } >> |
  % m. 26
  << { f'2 } \\ { e'4 e'!8( f'8) } >> |
  % m. 27
  << { c''8( d''8 c''8 bes'8) } \\ { g'8 r8 r4 } >> |
  % m. 28
  << { d''8( c''8 d''8 bes'8) } \\ { f'8( ees'8 f'8 d'8) } >> |

  % mm. 29-35 (p06_s5)
  % m. 29
  << { bes'8( d''8 c''8 bes'8) } \\ { g'8( fis'8 g'8 d'8) } >> |
  % m. 30
  << { a'4 a'4 } \\ { d'8( g'8 fis'8 d'8) } >> |
  % m. 31
  << { bes'8( a'8 bes'8 c''8) } \\ { g'8( f'!8 e'8 g'8) } >> |
  % m. 32
  << { a'2 } \\ { g'8( f'8 e'8 f'8) } >> |
  % m. 33
  d''8(\< c''8 cis''8 d''8)\! |
  % m. 34
  f''8( e''8 d''8 c''8) |
  % m. 35
  << { <bes' d''>8( <a' c''>8 <bes' d''>8 <a' c''>8) } \\ { f'8(\> g'8 f'8 e'8)\! } >> |

  % mm. 36-42 (p07_s1)
  % m. 36
  << { c''2 } \\ { bes'4 a'4 } >> |
  % m. 37
  bes'8( d''8 c''8 bes'8) |
  % m. 38
  << { d''8( c''8) s4 } \\ { g'8( a'!8 bes'8 f'8) } >> |
  % m. 39
  a'8( c''8 bes'8 a'8) |
  % m. 40
  << { g'4 f'4 } \\ { e'8(_\markup { \italic dimin. } f'8 e'8 d'8) } >> |
  % m. 41
  bes'8(\< d''8 c''8 bes'8)\! |
  % m. 42
  d''8(\> g'8 a'8 bes'8)\! |

  % mm. 43-49 (p07_s2)
  % m. 43
  << { c''4. bes'8 } \\ { f'8( g'8 f'8 e'8) } >> |
  % m. 44
  << { bes'4 a'4 } \\ { r4 f'4 } >> |
  \bar "||"
  % m. 45
  c''8(\< d''8 cis''8 f''8)\! |
  % m. 46
  f''8(\> e''8 d''8 bes'8)\! |
  % m. 47
  << { d''4. c''8 } \\ { g'8(\< a'!8 bes'8 a'8)\! } >> |
  % m. 48
  << { c''8( d''8 c''8 bes'8) } \\ { g'8(\> a'8 g'8 f'8)\! } >> |
  % m. 49
  ees''8(\p g''8 f''8 ees''8) |

  % mm. 50-56 (p07_s3)
  % m. 50
  << { g''8( f''8 ees''8 f''8) } \\ { c''4 <d' bes'>8 r8 } >> |
  % m. 51
  << { ees''!8( g''8 f''8 ees''8) } \\ { s4 <d' bes'>8 r8 } >> |
  % m. 52
  << { d''8( c''8 d''8 bes'8) } \\ { s4 <d' bes'>8 r8 } >> |
  % m. 53
  g'8( b'!8 cis''8 f''8) |
  % m. 54
  e''8( c''8 b'8 c''8) |
  % m. 55
  << { d''4. ees''8 } \\ { g'8( a'!8 c''8 b'!8) } >> |
  % m. 56
  << { d''8( ees''8 c''8 bes'8) } \\ { a'8( bes'8 a'8 g'8) } >> |

  % mm. 57-63 (p07_s4)
  % m. 57
  g'8(\fp bes'8 a'8 g'8) |
  % m. 58
  g''8(\p d''8 ees''8 f''8) |
  % m. 59
  a'8( f'8 g'8 aes'8) |
  % m. 60
  g''8( d''8 e'!8 f''8) |
  % m. 61
  e''8( c''8 b'8 c''8) |
  % m. 62
  << { <d' bes'>4 r8 a'8 } \\ { s8 bes'8( bes'8 a'8) } >> |
  % m. 63
  << { <d' a'>8( g'8 f'8 g'8) } \\ { s4 g'8( f'8) } >> |

  % mm. 64-70 (p07_s5)
  % m. 64
  << { a'4 r4 } \\ { d'4 s4 } >> |
  % m. 65
  bes'8(\pp d''8 c''8 bes'8) |
  % m. 66
  << { d''8( f''8 ees''8 d''8) } \\ { bes'4 fis'4 } >> |
  % m. 67
  << { d''8( c''8 bes'8 a'8) } \\ { bes'4 f'4 } >> |
  % m. 68
  << { g'4 g'4 } \\ { d'4 c'4 } >> |
  % m. 69
  << { <bes' d''>8( <a' c''>8 <bes' d''>8 <a' c''>8) } \\ { f'8( g'8 f'8 e'8) } >> |
  % m. 70
  <f' bes'>8-. r8 r4 |

  % mm. 71-76 (p07_s6)
  % m. 71
  <f' bes' d''>8-. r8 r4 |
  % m. 72
  << { c''2 } \\ { g'8( a'8 g'8 f'8) } >> |
  % m. 73
  << { bes'2 } \\ { e'!4. f'8 } >> |
  % m. 74
  << { d''2~ } \\ { g'8( a'8 g'8 f'8) } >> |
  % m. 75
  << { d''2~ } \\ { fis'8( g'8 a'8 d''8) } >> |
  % m. 76
  d''8 r8 <f' bes' d'' f''>8 r8 |
  \bar "|."
}

leftHand = {
  \clef bass
  \key bes \major
  \time 2/4

  % mm. 1-7 (p06_s1)
  % m. 1
  bes,8-.( r8 <bes d'>8-.) r8 |
  % m. 2
  c8-.( r8 <bes ees'>8-.) r8 |
  % m. 3
  bes,8-.( r8 <bes d'>8-.) r8 |
  % m. 4
  c!8-.( r8 bes8-.) r8 |
  % m. 5
  bes,8-.( r8 <b! d'>8-.) r8 |
  % m. 6
  f,8-.( r8 <bes d'>8-.) r8 |
  % m. 7
  bes,8-. r8 \clef treble <bes d'>8-. r8 \clef bass |

  % mm. 8-14 (p06_s2)
  % m. 8
  d8-. r8 \clef treble <g d' g'>8-. r8 \clef bass |
  % m. 9
  e8-.( r8 <c' ees'>8-.) r8 |
  % m. 10
  bes,8-.( r8 <bes d'>8-.) r8 |
  % m. 11
  d8-.( r8 <bes f'>8-.) r8 |
  % m. 12
  d8-.( r8 bes8-.) r8 |
  % m. 13
  bes,8-.( r8 <bes d'>8-.) r8 |
  % m. 14
  c!8-.( r8 bes8-.) r8 |

  % mm. 15-21 (p06_s3)
  % m. 15
  bes,8-.( r8 <b! d'>8-.) r8 |
  % m. 16
  << { r4 r8 bes8 } \\ { c2 } >> |
  % m. 17
  c2 |
  % m. 18
  f,2 |
  \bar "||"
  % m. 19
  <d g bes>4 <d a c'>4 |
  % m. 20
  << { d'4. bes8 } \\ { g4.\fp f8 } >> |
  % m. 21
  << { g4. c'8 } \\ { ees4. c8 } >> |

  % mm. 22-28 (p06_s4)
  % m. 22
  << { a8( b!8 c'8 a8) } \\ { d2 } >> |
  % m. 23
  << { d'4~ d'8 c'8 } \\ { g2 } >> |
  % m. 24
  <ees g c'>4 g8( f8) |
  % m. 25
  c4 d8( dis8) |
  % m. 26
  << { g8( b!8 c'8 a8) } \\ { e2 } >> |
  % m. 27
  f,8-. r8 <bes d'>8-. r8 |
  % m. 28
  bes,8-. r8 <bes d'>8-. r8 |

  % mm. 29-35 (p06_s5)
  % m. 29
  d8-. r8 a8-. r8 |
  % m. 30
  bes,8-. r8 <bes d'>8-. r8 |
  % m. 31
  c8-. r8 bes8-. r8 |
  % m. 32
  f,8-. r8 ees'8-. r8 |
  % m. 33
  bes,8-. r8 \clef treble <aes' bes'>8-. r8 \clef bass |
  % m. 34
  d8-. r8 \clef treble <g d' g'>8-. r8 \clef bass |
  % m. 35
  e8-.( r8 <c' ees'>8-.) r8 |

  % mm. 36-42 (p07_s1)
  % m. 36
  bes,8-.( r8 <bes d'>8-.) r8 |
  % m. 37
  d8-.( r8 <bes f'>8-.) r8 |
  % m. 38
  d8-.( r8 bes8-.) r8 |
  % m. 39
  bes,8-.( r8 <bes d'>8-.) r8 |
  % m. 40
  c!8-.( r8 bes8-.) r8 |
  % m. 41
  bes,8-.( r8 <b! d'>8-.) r8 |
  % m. 42
  << { r4 r8 bes8 } \\ { c2 } >> |

  % mm. 43-49 (p07_s2)
  % m. 43
  c2 |
  % m. 44
  f,2 |
  \bar "||"
  % m. 45
  <f c'>2~ |
  % m. 46
  <f c'>2 |
  % m. 47
  << { r4 a4~ } \\ { f2 } >> |
  % m. 48
  << { a4 c'4 } \\ { f2 } >> |
  % m. 49
  b,!8-. r8 r4 |

  % mm. 50-56 (p07_s3)
  % m. 50
  c8-. r8 r4 |
  % m. 51
  d8-. r8 r4 |
  % m. 52
  ees8-. r8 r4 |
  % m. 53
  << { s4.\sustainOn s8\sustainOff } \\ { g2 } >> |
  % m. 54
  << { s4.\sustainOn s8\sustainOff } \\ { c2 } >> |
  % m. 55
  << { r8 c'8( b!8 g8) } \\ { f2 } >> |
  % m. 56
  << { g8( a8 bes8 c'8) } \\ { c2 } >> |

  % mm. 57-63 (p07_s4)
  % m. 57
  << { c'!2~ } \\ { ees2~\fp } >> |
  % m. 58
  << { c'2~ } \\ { ees2 } >> |
  % m. 59
  << { c'2 } \\ { ees2 } >> |
  % m. 60
  << { bes4 a!4 } \\ { f2~ } >> |
  % m. 61
  << { a4 c'4 } \\ { f2 } >> |
  % m. 62
  bes,2~ |
  % m. 63
  bes,2 |

  % mm. 64-70 (p07_s5)
  % m. 64
  bes,8-.( r8 <bes d'>8-.) r8 |
  % m. 65
  c8-.( r8 <bes ees'>8-.) r8 |
  % m. 66
  d8-.( r8 d!8-.) r8 |
  % m. 67
  ees8-.( r8 <fis c'>8-.) r8 |
  % m. 68
  <g bes>2 |
  % m. 69
  <f bes>8-. r8 r4 |
  % m. 70
  <f bes d'>8-. r8 r4 |

  % mm. 71-76 (p07_s6)
  % m. 71
  <d f bes>8-. r8 r4 |
  % m. 72
  f,2 |
  % m. 73
  << { r8 bes8( a8 g8) } \\ { f,2 } >> |
  % m. 74
  <f, d>2 |
  % m. 75
  << { g8( a8 g8 f8) } \\ { <f, d>2 } >> |
  % m. 76
  bes,,8\sustainOn r8 <bes, d f bes>8 r8\sustainOff |
  \bar "|."
}

\score {
  \new PianoStaff \with {
    instrumentName = "Piano"
  } <<
    \new Staff = "right" \rightHand
    \new Staff = "left" \leftHand
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" \rightHand
      \new Staff = "left" \leftHand
    >>
  }
  \midi {
    \tempo 4 = 96
  }
}
