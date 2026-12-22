\version "2.26.0"

\header {
  title = "Les larmes"
  subtitle = "12 Études brillantes et mélodiques, Op. 105, No. 10"
  composer = "Friedrich Burgmüller (1806-1874)"
  source = "IMSLP, 12 Études brillantes et mélodiques, Op. 105"
  tagline = ##f
}

global = {
  \key a \minor
  \time 6/8
  \tempo "Allegro vivace" 4. = 88
}

% Helper shorthand for cross-staff LH note
rhUp = \change Staff = "right"
lhDn = \change Staff = "left"

right = {
  \global
  \clef treble

  % m. 1 (p. 1, sys 1)
  <a' c''>16-53( e'16) r16 e'16( <a' c''>16-42 e'16)
  <c'' e''>16( e'16) r16 e'16( <c'' e''>16 e'16) |
  % m. 2
  <b' d''>16-53->( f'16) r16 f'16( <b' d''>16 f'16)
  <gis' b'>16-42( e'16) r16 e'16( <gis' b'>16 e'16) |
  % m. 3 (p. 1, sys 2)
  <a' c''>16( e'16) r16 e'16( <a' c''>16-42 e'16)
  <c'' e''>16( e'16) r16 e'16( <c'' e''>16 e'16) |
  % m. 4
  <b' d''>16-53( f'16) r16 f'16( <b' d''>16 f'16)
  <gis' b'>16-42( e'16) r16 e'16( <gis' b'>16 e'16) |
  % m. 5 (p. 1, sys 3)
  <a' c''>16-53( e'16) r16 e'16( <a' c''>16 e'16)
  <gis' b'>16( e'16) r16 e'16( <gis' b'>16 e'16) |
  % m. 6
  <a' c''>16( e'16) r16 e'16( <a' c''>16-42 e'16)
  <b' d''>16( g'16-1) r16 g'16( <b' d''>16-42 g'16) |

  % m. 7 (p. 2, sys 1)
  <c'' e''>16( g'16-1) r16 g'16( <c'' e''>16-53 g'16)
  <b' d''>16-42( f'16) r16 f'16( <a' c''>16-53 f'16) |
  % m. 8
  <a' c''>16-42( e'16) r16 e'16( <b' d''>16-53 e'16)
  <gis' b'>16-42( e'16) r16 e'16( <gis' b'>16 e'16) |
  % m. 9 (p. 2, sys 2)
  <a' c''>16( e'16) r16 e'16( <a' c''>16-42 e'16)
  <c'' e''>16( e'16) r16 e'16( <c'' e''>16 e'16) |
  % m. 10
  <b' d''>16-42->( f'16) r16 f'16( <b' d''>16-53 f'16)
  <gis' b'>16-42( e'16) r16 e'16( <gis' b'>16 e'16) |
  % m. 11 (p. 2, sys 3)
  <a' c''>16( e'16) r16 e'16( <a' c''>16-42 e'16)
  <c'' e''>16( e'16) r16 e'16( <c'' e''>16 e'16) |
  % m. 12
  <b' d''>16-53( f'16) r16 f'16( <b' d''>16 f'16)
  <gis' b'>16-42( e'16) r16 e'16( <gis' b'>16 e'16) |
  % m. 13 (p. 2, sys 4)
  <a' c''>16( e'16) r16 e'16( <a' c''>16-42 e'16)
  <ges' ais'>16-53( e'16) r16 e'16( <ges' ais'>16-42 e'16) |
  % m. 14
  <a' d''>16( d'16) r16 d'16( <a' d''>16-53 d'16)
  <a' f''>16-52( e'16) r16 e'16( <a' f''>16 e'16) |
  % m. 15 (p. 2, sys 5)
  <a' c''>16-42( e'16) r16 e'16( <b' d''>16-53 e'16)
  <gis' b'>16-42( e'16) r16 e'16( <a' c''>16-54 e'16) |
  % m. 16
  a'16-5 <c' a'>16-21 r16 c'16 <e' a'>16 c'16 r4 r8 |

  % m. 17 (p. 3, sys 1)
  \voiceOne
  <g' b'>16-42( e'16) r16 e'16( <g' b'>16 e'16)
  <a' c''>16-53( g'16) r16 g'16( <a' c''>16-42 g'16) |
  % m. 18
  <c'' e''>16->( g'16) r16 g'16( <b' d''>16 g'16)
  <a' c''>16( g'16) r16 g'16( <g' b'>16 g'16) |
  % m. 19 (p. 3, sys 2)
  <g' c''>16-52( e'16) r16 e'16( <g' b'>16-42 e'16)
  <a' c''>16-53( g'16) r16 g'16( <a' c''>16-42 g'16) |
  % m. 20
  <b' d''>16->( g'16) r16 g'16( <a' c''>16 g'16)
  <a' c''>16( g'16) r16 g'16( <g' b'>16 g'16) |
  % m. 21 (p. 3, sys 3)
  <g' e''>16-52( g'16) r16 g'16( <g' e''>16 g'16)
  <ais' cis''>16-32( g'16) r16 g'16( <b' d''>16-42 g'16) |
  % m. 22
  <a' c''>16( g'16) r16 g'16( <a' c''>16 g'16)
  <g' b'>16-52( e'16-1) r16 e'16( <g' b'>16 e'16) |
  % m. 23 (p. 3, sys 4)
  <a' c''>16-4( e'16) r16 e'16( <b' d''>16-5 e'16)
  <gis' b'>16-4( d'16) r16 d'16( <a' c''>16-5 d'16) |
  % m. 24
  <g' b'>16-4( c'16) r16 c'16( <e' b'>16 c'16) r4 r8 |
  % m. 25 (p. 3, sys 5)
  <g' b'>16-42( e'16) r16 e'16( <g' b'>16 e'16)
  <a' c''>16-53( g'16-1) r16 g'16( <a' c''>16-42 g'16) |
  % m. 26
  <c'' e''>16-53->( g'16) r16 g'16( <b' d''>16-53 g'16)
  <a' c''>16-42( g'16) r16 g'16( <g' b'>16 g'16) |

  % m. 27 (p. 4, sys 1)
  <g' c''>16-52( e'16) r16 e'16( <g' b'>16-42 e'16)
  <a' c''>16-53( g'16) r16 g'16( <a' c''>16-42 g'16) |
  % m. 28
  <c'' e''>16-52->( g'16) r16 g'16( <b' d''>16-52 g'16)
  <a' c''>16-42( g'16) r16 g'16( <g' b'>16-53 g'16) |
  % m. 29 (p. 4, sys 2)
  <gis' e''>16-52( f'16) r16 f'16( <gis' e''>16 f'16)
  <a' c''>16-42( f'16) r16 f'16( <a' c''>16 f'16) |
  % m. 30
  <gis' b'>16-42( d'16) r16 d'16( <a' c''>16 d'16)
  <e' a'>16-52( c'16-1) r16 c'16( <e' a'>16 c'16) |
  % m. 31 (p. 4, sys 3)
  <dis' a'>16( c'16) r16 c'16( <dis' a'>16 c'16)
  <dis' a'>16-4( b16) r16 b16( <dis' a'>16 b16) |
  % m. 32
  \oneVoice
  <gis e'>8 r8 r8 r4 r8 |

  % m. 33 (p. 4, sys 4)
  \voiceOne
  <f' a'>16-54( a16) r16 a16( <f' a'>16 a16)
  <e' a'>16-53( a16) r16 a16( <e' a'>16 a16) |
  % m. 34
  <c' e'>16-53( g16) r16 g16( <c' e'>16 g16)
  <gis c'>16-42( g16) r16 g16( <gis c'>16 g16) |
  % m. 35 (p. 4, sys 5)
  <a c'>16( g16) r16 g16( <a c'>16 g16)
  <gis b>16-42( g16) r16 g16( <gis b>16 g16) |
  % m. 36
  \oneVoice
  <gis b>8 r8 r8 r4 r8 |

  % m. 37 (p. 5, sys 1)
  \voiceOne
  <c'' f''>16-54( a'16) r16 a'16( <c'' f''>16 a'16)
  <c'' e''>16-53( a'16) r16 a'16( <c'' e''>16 a'16) |
  % m. 38
  <b' e''>16-53( g'16) r16 g'16( <b' e''>16 g'16)
  <gis' d''>16-42( g'16) r16 g'16( <gis' d''>16 g'16) |
  % m. 39 (p. 5, sys 2)
  <a' c''>16( e'16) r16 e'16( <a' c''>16 e'16)
  <gis' b'>16-42( e'16) r16 e'16( <gis' b'>16 e'16) |
  % m. 40
  <gis' b'>16( e'16) r16 e'16( <a' c''>16-42 e'16)
  <b' d''>16->( e'16) r16 e'16( <gis' b'>16-42 e'16) |
  % m. 41 (p. 5, sys 3)
  <gis' b'>16( e'16) r16 e'16( <a' c''>16 e'16)
  <b' d''>16->( e'16) r16 e'16( <gis' b'>16 e'16) |
  % m. 42
  <gis' b'>16( e'16) r16 e'16-1 r16 e'16-2 r16 e'16-1 r16 e'16-2 r16 e'16-1 |

  % m. 43 (p. 5, sys 4)
  \oneVoice
  <a' c''>16-42( e'16) r16 e'16( <a' c''>16 e'16)
  <c'' e''>16( e'16) r16 e'16( <c'' e''>16 e'16) |
  % m. 44
  <b' d''>16-53->( f'16) r16 f'16( <b' d''>16 f'16)
  <gis' b'>16-42( e'16) r16 e'16( <gis' b'>16 e'16) |
  % m. 45 (p. 5, sys 5)
  <a' c''>16( e'16) r16 e'16( <a' c''>16-42 e'16)
  <c'' e''>16( e'16) r16 e'16( <c'' e''>16 e'16) |
  % m. 46
  <b' d''>16->( f'16-1) r16 f'16( <b' d''>16 f'16)
  <gis' b'>16-42( e'16) r16 e'16( <gis' b'>16 e'16) |

  % m. 47 (p. 6, sys 1)
  <a' c''>16-53( e'16) r16 e'16( <a' c''>16-42 e'16)
  <ges' ais'>16-53( e'16) r16 e'16( <ges' ais'>16-42 e'16) |
  % m. 48
  <a' d''>16( d'16) r16 d'16( <a' d''>16 d'16)
  <a' f''>16-52( e'16) r16 e'16( <a' f''>16 e'16) |
  % m. 49 (p. 6, sys 2)
  <a' c''>16-42( e'16) r16 e'16( <b' d''>16-53 e'16)
  <gis' b'>16( e'16) r16 e'16( <a' c''>16-54 e'16) |
  % m. 50
  \voiceOne
  a'16-5 <c' a'>16-21 r16 c'16 <e' a'>16-53 c'16
  <f' a'>16-53( e'16) r16 e'16( <f' a'>16 e'16) |
  % m. 51 (p. 6, sys 3)
  <f' a'>16-53( c'16) r16 c'16( <f' a'>16 c'16)
  <e' a'>16-52( b16) r16 b16( <e' a'>16 b16) |
  % m. 52
  <e' a'>16( c'16) r16 c'16( <e' a'>16 c'16)
  <e' a'>16( c'16) r16 c'16( <e' a'>16 c'16) |
  % m. 53 (p. 6, sys 4)
  <f' a'>16( c'16) r16 c'16( <f' a'>16 c'16)
  <f' a'>16( b16) r16 b16( <f' a'>16 b16) |
  % m. 54
  <e' a'>16( c'16) r16 c'16( <e' a'>16-52 c'16)
  <d' f'>16-42( a16) r16 a16( <d' f'>16-53 a16) |
  % m. 55 (p. 6, sys 5)
  \clef bass
  <a c'>16-42( e16) r16 e16( <a c'>16-53 e16)
  <a c'>16( e16) r16 e16( <a c'>16 e16) |
  % m. 56
  \oneVoice
  \clef treble
  r2.\fermata \bar "|."
}

left = {
  \global
  \clef bass

  % m. 1
  a,16-. r16 e'16-.-2 r16 r8 a,16-. r16 e'16-. r16 r8 |
  % m. 2
  a,16-. r16 f'16-.-2 r16 r8 a,16-. r16 e'16-. r16 r8 |
  % m. 3
  a,16-. r16 e'16-. r16 r8 a,16-. r16 e'16-. r16 r8 |
  % m. 4
  a,16-. r16 f'16-. r16 r8 a,16-. r16 e'16-. r16 r8 |
  % m. 5
  a,16-. r16 e'16-. r16 r8 e,16-. r16 e'16-. r16 r8 |
  % m. 6
  a,16-. r16 e'16-. r16 r8 g,16-. r16 g'16-.-2 r16 r8 |

  % m. 7
  c16-. r16 g'16-. r16 r8 d16-. r16 f'16-. r16 r8 |
  % m. 8
  e16-. r16 e'16-. r16 r8 e,16-. r16 e'16-. r16 r8 |
  % m. 9
  a,16-. r16 e'16-. r16 r8 a,16-. r16 e'16-. r16 r8 |
  % m. 10
  a,16-. r16 f'16-. r16 r8 a,16-. r16 e'16-. r16 r8 |
  % m. 11
  a,16-. r16 e'16-. r16 r8 a,16-. r16 e'16-. r16 r8 |
  % m. 12
  a,16-. r16 f'16-. r16 r8 a,16-. r16 e'16-. r16 r8 |
  % m. 13
  a,16-. r16 e'16-. r16 r8 g,16-. r16 e'16-. r16 r8 |
  % m. 14
  f,16-. r16 d'16-. r16 r8 e,16-. r16 e'16-. r16 r8 |
  % m. 15
  a,16-. r16 e'16-. r16 r8 e,16-. r16 e'16-. r16 r8 |
  % m. 16
  a,16-. r16 a16-.-1 r16 r8 <a,, a,>4-^ r8 |

  % m. 17
  \voiceTwo
  c16 r16 \rhUp e'16-2 \lhDn r16 r8 c16 r16 \rhUp g'16-2 \lhDn r16 r8 |
  % m. 18
  c16 r16 \rhUp g'16 \lhDn r16 r8 c16 r16 \rhUp g'16 \lhDn r16 r8 |
  % m. 19
  c16 r16 \rhUp e'16 \lhDn r16 r8 c16 r16 \rhUp g'16 \lhDn r16 r8 |
  % m. 20
  c16 r16 \rhUp g'16 \lhDn r16 r8 c16 r16 \rhUp g'16 \lhDn r16 r8 |
  % m. 21
  g,16 r16 \rhUp g'16 \lhDn r16 r8 g,16 r16 \rhUp g'16 \lhDn r16 r8 |
  % m. 22
  c16 r16 \rhUp g'16 \lhDn r16 r8 c16 r16 \rhUp e'16 \lhDn r16 r8 |
  % m. 23
  f,16 r16 \rhUp e'16 \lhDn r16 r8 f,16 r16 \rhUp d'16 \lhDn r16 r8 |
  % m. 24
  c16 r16 \rhUp c'16 \lhDn r16 r8 <c, c>4-^ r8 |
  % m. 25
  c16 r16 \rhUp e'16 \lhDn r16 r8 c16 r16 \rhUp g'16 \lhDn r16 r8 |
  % m. 26
  c16 r16 \rhUp g'16 \lhDn r16 r8 c16 r16 \rhUp g'16 \lhDn r16 r8 |

  % m. 27
  c16 r16 \rhUp e'16 \lhDn r16 r8 c16 r16 \rhUp g'16 \lhDn r16 r8 |
  % m. 28
  c16 r16 \rhUp g'16 \lhDn r16 r8 c16 r16 \rhUp g'16 \lhDn r16 r8 |
  % m. 29
  g,16 r16 \rhUp f'16 \lhDn r16 r8 g,16 r16 \rhUp f'16 \lhDn r16 r8 |
  % m. 30
  c16 r16 \rhUp d'16 \lhDn r16 r8 c16 r16 \rhUp c'16 \lhDn r16 r8 |
  % m. 31
  \oneVoice
  d16 r16 a16-1 r16 r8 d16 r16 gis16-2 r16 r8 |
  % m. 32
  e,16( a16-1 gis16-3 a16-2 gis16 a16 b16 a16 gis16 a16 gis16 a16) |

  % m. 33
  \voiceTwo
  e,16 r16 a16-1 r16 r8 e,16 r16 a16-1 r16 r8 |
  % m. 34
  e,16 r16 g16 r16 r8 e,16 r16 g16 r16 r8 |
  % m. 35
  e,16 r16 g16 r16 r8 e,16 r16 g16 r16 r8 |
  % m. 36
  \oneVoice
  e,16( a16 gis16 a16 gis16 a16 bes16 a16 gis16 a16 gis16 a16) |

  % m. 37
  \voiceTwo
  e,16 r16 \rhUp a'16-2 \lhDn r16 r8 e,16 r16 \rhUp a'16-2 \lhDn r16 r8 |
  % m. 38
  e,16 r16 \rhUp g'16 \lhDn r16 r8 e,16 r16 \rhUp g'16 \lhDn r16 r8 |
  % m. 39
  e,16 r16 \rhUp e'16 \lhDn r16 r8 e,16 r16 \rhUp e'16 \lhDn r16 r8 |
  % m. 40
  e,16 r16 \rhUp e'16 \lhDn r16 r8 e,16 r16 \rhUp e'16 \lhDn r16 r8 |
  % m. 41
  e,16 r16 \rhUp e'16 \lhDn r16 r8 e,16 r16 \rhUp e'16 \lhDn r16 r8 |
  % m. 42
  e,16 r16 \rhUp e'16-2 \lhDn r16 \rhUp e'16 r16 e'16 r16 e'16 r16 e'16 \lhDn r16 |

  % m. 43
  \oneVoice
  a,16-. r16 e'16-. r16 r8 a,16-. r16 e'16-. r16 r8 |
  % m. 44
  a,16-. r16 f'16-. r16 r8 a,16-. r16 e'16-. r16 r8 |
  % m. 45
  a,16-. r16 e'16-. r16 r8 a,16-. r16 e'16-. r16 r8 |
  % m. 46
  a,16-. r16 f'16-. r16 r8 a,16-. r16 e'16-. r16 r8 |

  % m. 47
  a,16-. r16 e'16-. r16 r8 g,16-. r16 e'16-.-2 r16 r8 |
  % m. 48
  f,16-. r16 d'16-.-2 r16 r8 e,16-. r16 e'16-.-2 r16 r8 |
  % m. 49
  a,16-. r16 e'16-.-2 r16 r8 e,16-. r16 e'16-.-2 r16 r8 |
  % m. 50
  \voiceTwo
  a,16 r16 \rhUp c'16-2 \lhDn r16 r8 a,16 r16 \rhUp e'16 \lhDn r16 r8 |
  % m. 51
  a,16 r16 \rhUp c'16 \lhDn r16 r8 a,16 r16 \rhUp b16 \lhDn r16 r8 |
  % m. 52
  a,16 r16 \rhUp c'16 \lhDn r16 r8 a,16 r16 \rhUp c'16 \lhDn r16 r8 |
  % m. 53
  a,16 r16 \rhUp c'16 \lhDn r16 r8 a,16 r16 \rhUp b16 \lhDn r16 r8 |
  % m. 54
  a,16 r16 \rhUp c'16 \lhDn r16 r8 a,16 r16 \rhUp a16 \lhDn r16 r8 |
  % m. 55
  \oneVoice
  a,16 r16 e16-1 r16 r8 a,16 r16 e16 r16 r8 |
  % m. 56
  <a,, a,>2.\fermata \bar "|."
}

dynamics = {
  % m. 1
  s8\p_\markup { \italic "agitato" } s8 s2 |
  % m. 2-5
  s2. | s2. | s2. | s2. |
  % m. 6
  s4. s4._\markup { \italic "cresc." } |

  % m. 7
  s4.\f s4._\markup { \italic "dim." } |
  % m. 8
  s2. |
  % m. 9
  s2.\p |
  % m. 10-12
  s2. | s2. | s2. |
  % m. 13
  s4. s4._\markup { \italic "cresc." } |
  % m. 14
  s2. |
  % m. 15
  s2.\f |
  % m. 16
  s2. |

  % m. 17
  s2.\p_\markup { \italic "dolce" } |
  % m. 18-20
  s2. | s2. | s2. |
  % m. 21
  s2._\markup { \italic "cresc." } |
  % m. 22
  s2. |
  % m. 23
  s2.\f |
  % m. 24
  s2. |
  % m. 25
  s2.\p |
  % m. 26
  s2. |

  % m. 27-28
  s2. | s2. |
  % m. 29
  s2._\markup { \italic "cresc." } |
  % m. 30
  s2. |
  % m. 31
  s2. |
  % m. 32
  s4.\f\< s4.\sf\> |

  % m. 33
  s2.\p |
  % m. 34-35
  s2. | s2. |
  % m. 36
  s4.\< s4.\sf\> |

  % m. 37
  s2.\p |
  % m. 38-39
  s2. | s2. |
  % m. 40
  s2._\markup { \italic "cresc." } |
  % m. 41
  s2. |
  % m. 42
  s2.\f |

  % m. 43
  s2.\p |
  % m. 44-46
  s2. | s2. | s2. |

  % m. 47
  s4. s4._\markup { \italic "cresc." } |
  % m. 48
  s2. |
  % m. 49
  s2.\f |
  % m. 50-53
  s2. | s2. | s2. | s2. |
  % m. 54
  s4. s4._\markup { \italic "dim." } |
  % m. 55
  s2. |
  % m. 56
  s2.\p |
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
    \tempo 4. = 88
  }
}
