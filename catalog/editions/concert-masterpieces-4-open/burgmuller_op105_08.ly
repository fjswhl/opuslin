\version "2.26.0"

\header {
  title = "Près d'une fontaine"
  subtitle = "12 Études brillantes et mélodiques, Op. 105, No. 8"
  composer = "Friedrich Burgmüller (1806-1874)"
  source = "IMSLP Public Domain scan (imslp-tudes-op105-burgmller-friedrich)"
  tagline = ##f
}

global = {
  \time 6/8
  \key a \major
  \tempo "Allegro" 4. = 92
}

% Opening 8-bar lusingando theme (mm. 1-8 and mm. 9-16)
themeRH = {
  % m. 1
  e'16( cis''16 e''16 e'16 cis''16 e''16 e'16 a'16 cis''16 e'16 a'16 cis''16 |
  % m. 2
  a'16 fis''16 a''16 a'16 fis''16 a''16 fis'16 d''16 fis''16 fis'16 d''16 fis''16 |
  % m. 3
  e'16 cis''16 e''16 e'16 a'16 cis''16 e'16 b'16 d''16 e'16 a'16 cis''16 |
  % m. 4
  e'16 b'16 d''16 e'16 b'16 d''16 e'16 a'16 cis''16 e'16 a'16 cis''16 |
  % m. 5
  e'16 cis''16 e''16 e'16 cis''16 e''16 e'16 a'16 cis''16 e'16 a'16 cis''16 |
  % m. 6
  a'16 b'16 a''16 a'16 b'16 a''16 a'16 cis''16 fis''16 a'16 cis''16 fis''16 |
  % m. 7
  gis'16 cis''16 fis''16 gis'16 cis''16 eis''16 gis'16 b'16 e''16 gis'16 b'16 dis''16 |
  % m. 8
  gis'16 b'16 dis''16 gis'16 b'16 dis''16 eis'16 gis'16 cis''16 eis'16 gis'16 cis''16) |
}

themeLH = {
  % m. 1
  a,8-.\sustainOn a8( cis'8 e'8 cis'8 a8)\sustainOff |
  % m. 2
  d,8-.\sustainOn a8( d'8 fis'8 d'8 fis'8)\sustainOff |
  % m. 3
  e,8-.\sustainOn a8( e'8)\sustainOff e,8-.\sustainOn b8( d'8)\sustainOff |
  % m. 4
  << { \voiceOne r8 a8( d'8) r8 a8( cis'8) } \new Voice { \voiceTwo a,4. a,4. } >> \oneVoice |
  % m. 5
  a,8-.\sustainOn a8( cis'8 e'8 cis'8 a8)\sustainOff |
  % m. 6
  d,8-.\sustainOn a8( b8 d'8 b8 a8)\sustainOff |
  % m. 7
  gis,8-.\sustainOn cis'8( fis'8)\sustainOff gis,8-.\sustainOn b8( dis'8)\sustainOff |
  % m. 8
  << { \voiceOne r8 b8( dis'8) r8 b8( d'8) } \new Voice { \voiceTwo e,4. e,4. } >> \oneVoice |
}

% Climax 2-bar arpeggio (mm. 25-26 and mm. 27-28)
climaxRH = {
  % m. 25
  b'16( cis''16 d''16 fis''16 b''16 dis'''16 b'''16 gis'''16 e'''16 cis'''16 b''16 gis''16 |
  % m. 26
  a'16 cis''16 a''16 cis''16 e''16 a''16 e'16 a'16 e''16 a'16 cis''16 e''16) |
}

climaxLH = {
  % m. 25
  e,8-.\sustainOn e'8( b8 gis8 e8 e'8)\sustainOff |
  % m. 26
  a,8-.\sustainOn a8( cis'8 e'8 cis'8 a8)\sustainOff |
}

right = {
  \global
  \clef treble

  % m. 1-8 (A1)
  \themeRH

  % m. 9-16 (A2)
  \themeRH

  % m. 17
  g'16( e''16 g''16 g'16 cis''16 eis''16 g'16 c''16 d''16 g'16 b'16 d''16 |
  % m. 18
  a'16 e''16 g''16 a'16 d''16 fis''16 gis'16 dis''16 fis''16 gis'16 d''16 fis''16) |
  % m. 19
  g'16( e''16 g''16 g'16 cis''16 eis''16 g'16 c''16 d''16 g'16 b'16 d''16 |
  % m. 20
  a'16 e''16 g''16 a'16 d''16 fis''16 gis'16 dis''16 fis''16 gis'16 d''16 fis''16) |
  % m. 21
  a'16( cis''16 a''16 a'16 dis''16 gis''16 a'16 cis''16 fis''16 a'16 cis''16 fis''16 |
  % m. 22
  a'16 d''16 a''16 a'16 d''16 a''16 gis'16 cis''16 fis''16 gis'16 cis''16 fis''16 |
  % m. 23
  a'16 d''16 a''16 a'16 d''16 a''16 a'16 cis''16 gis''16 a'16 cis''16 gis''16 |
  % m. 24
  a'16 b'16 fis''16 a'16 b'16 fis''16 a'16 b'16 fis''16 a'16 b'16 fis''16) |

  % m. 25-26
  \climaxRH
  % m. 27-28
  \climaxRH

  % m. 29
  a'16( cis''16 a''16 cis''16 e''16 fis''16 gis'16 b'16 e''16 gis'16 b'16 e''16 |
  % m. 30
  a'16 b'16 e''16 a'16 b'16 e''16 a'16 b'16 e''16 a'16 b'16 e''16 |
  % m. 31
  a'16 b'16 e''16 a'16 b'16 e''16 a'16 b'16 e''16 a'16 b'16 e''16) |

  % m. 32 (a tempo, p)
  c''16-^( f''16 a''16 c''16-^ e''16 a''16 c''16-^ d''16 a''16 c''16-^ d''16 a''16 |
  % m. 33
  b'16-^ f''16 a''16 b'16-^ e''16 a''16 c''16-^ e''16 a''16 c''16-^ d''16 a''16 |
  % m. 34
  c''16-^ e''16 a''16 c''16-^ f''16 a''16 c''16-^ f''16 a''16 c''16-^ e''16 a''16 |
  % m. 35
  c''16-> e''16 a''16 c''16 e''16 a''16 c''16-> e''16 a''16 c''16 e''16 a''16) |
  % m. 36
  a'16( d''16 g''16 a'16 d''16 g''16 a'16 cis''16 f''16 a'16 cis''16 f''16 |
  % m. 37
  ais'16 cis''16 f''16 ais'16 cis''16 f''16 b'16 cis''16 e''16 b'16 cis''16 e''16 |
  % m. 38
  ais'16 cis''16 fis''16 ais'16 cis''16 fis''16 b'16 cis''16 e''16 b'16 cis''16 e''16) |
  % m. 39
  b'16( cis''16 fis''16 b'16 cis''16 fis''16 b'16 cis''16 e''16 b'16 cis''16 e''16 |
  % m. 40
  c''16-> d''16 g''16 c''16 d''16 g''16 b'16 d''16 f''16 b'16 d''16 gis''16 |
  % m. 41
  b'16 cis''16 fis''16 b'16 cis''16 fis''16 b'16 cis''16 e''16 b'16 cis''16 e''16 |
  % m. 42
  c''16-> d''16 g''16 c''16 d''16 g''16 b'16 d''16 f''16 b'16 d''16 gis''16) |
  % m. 43
  ais'16( cis''16 g''16 ais'16 cis''16 fis''16 ais'16 cis''16 f''16 ais'16 cis''16 e''16 |
  % m. 44
  ais'16 dis''16 g''16 ais'16 dis''16 fis''16 ais'16 cis''16 f''16 ais'16 cis''16 e''16 |
  % m. 45
  c''16 d''16 a''16 c''16 d''16 g''16 c''16 d''16 g''16 c''16 d''16 f''16 |
  % m. 46
  c''16 dis''16 a''16 c''16 d''16 g''16 c''16 d''16 g''16 a'16 c''16 f''16 |
  % m. 47
  b'16 d''16 g''16 b'16 d''16 g''16 bes'16 cis''16 g''16 bes'16 cis''16 g''16 |
  % m. 48
  a'16 c''16 g''16 a'16 c''16 g''16 a'16 c''16 f''16 a'16 c''16 e''16) |

  % m. 49-52 (Recapitulation: a tempo pp lusingando)
  e'16(^\markup { \italic "a tempo" } cis''16 e''16 e'16 cis''16 e''16 e'16 a'16 cis''16 e'16 a'16 cis''16 |
  % m. 50
  a'16 fis''16 a''16 a'16 fis''16 a''16 fis'16 d''16 fis''16 fis'16 d''16 fis''16 |
  % m. 51
  e'16 cis''16 e''16 e'16 a'16 cis''16 e'16 b'16 d''16 e'16 a'16 cis''16 |
  % m. 52
  e'16 b'16 d''16 e'16 b'16 d''16 e'16 a'16 cis''16 e'16 a'16 cis''16 |
  % m. 53
  e'16 cis''16 e''16 e'16 cis''16 e''16 e'16 a'16 cis''16 e'16 a'16 cis''16 |
  % m. 54
  a'16-> cis''16 a''16 a'16 cis''16 a''16 ais'16-> dis''16 a''16 ais'16 dis''16 a''16 |
  % m. 55
  b'16 d''16 b''16 b'16 d''16 b''16 c''16 d''16 b''16 c''16 d''16 a''16 |
  % m. 56
  cis''16 e''16 a''16 cis''16 e''16 a''16 cis''16 e''16 a''16 cis''16 e''16 a''16) |

  % m. 57-63 (Coda)
  % m. 57
  cis''16( cis'''16 e'''16 cis''16 dis'''16 fis'''16 cis''16 d'''16 f'''16 cis''16 a''16 cis'''16 |
  % m. 58
  e''16 a''16 cis'''16 e''16 a''16 cis'''16 \ottava #1 a''16 cis'''16 a'''16 a''16 cis'''16 a'''16 |
  % m. 59
  cis'''16 cis''''16 e''''16 cis'''16 dis''''16 fis''''16 cis'''16 d''''16 f''''16 cis'''16 a'''16 cis''''16 |
  % m. 60
  a'''16 cis''''16 a''16 e'''16 a'''16 e'''16 a'''16 cis''''16 a''16 e'''16 a'''16 e'''16 |
  % m. 61
  a'''16 cis''''16 a''16 e'''16 a'''16 e'''16 a'''16 cis''''16 a''16 e'''16 a'''16 e'''16) |
  % m. 62
  a'''8-. r8 r8 <a'' cis''' e'''>8-. r8 r8 \ottava #0 |
  % m. 63
  <a cis' e' a'>4-. r8 r4 r8 \bar "|."
}

left = {
  \global
  \clef bass

  % m. 1-8
  \themeLH

  % m. 9-16
  \themeLH

  % m. 17
  << { \voiceOne r8 a8( b8 c'4 a8) } \new Voice { \voiceTwo e,8-. s8 s8 a4. } >> \oneVoice |
  % m. 18
  a,8-.\sustainOn a8( cis'8 e'8 cis'8 a8)\sustainOff |
  % m. 19
  << { \voiceOne r8 a8( b8 c'4 a8) } \new Voice { \voiceTwo e,8-. s8 s8 a4. } >> \oneVoice |
  % m. 20
  a,8-.\sustainOn a8( cis'8 e'8 cis'8 a8)\sustainOff |
  % m. 21
  a,8-. a8( cis'8) << { \voiceOne e'8( cis'8 a8) } \new Voice { \voiceTwo a4. } >> \oneVoice |
  % m. 22
  d,8-. a8( d'8) << { \voiceOne d'8( b8 gis8) } \new Voice { \voiceTwo e,4. } >> \oneVoice |
  % m. 23
  << { \voiceOne r8 a8( d'8) r8 a8( cis'8) } \new Voice { \voiceTwo a,4. a,4. } >> \oneVoice |
  % m. 24
  b8( e'8 b8 a8 e8 c8) |

  % m. 25-26
  \climaxLH
  % m. 27-28
  \climaxLH

  % m. 29
  a,8-.\sustainOn a8( cis'8 e'8 cis'8 a8)\sustainOff |
  % m. 30
  e,8-.\sustainOn r8 b8( cis'8) r8 d'8( |
  % m. 31
  e'8)\fermata r8 r8 r4 r8\sustainOff |

  % m. 32
  c,8-.\sustainOn a8( c'8 e'8 c'8 a8)\sustainOff |
  % m. 33
  d,8-. a8( c'8) d,8-. a8( b8) |
  % m. 34
  d,8-. a8( c'8) d,8-. a8( b8) |
  % m. 35
  e,8-. a8( cis'8) e,8-. a8( cis'8) |
  % m. 36
  << { \voiceOne r8 a8( cis'8) r8 a8( d'8) } \new Voice { \voiceTwo d4. d4. } >> \oneVoice |
  % m. 37
  a,8-. a8( d'8) a,8-. a8( cis'8) |
  % m. 38
  ais,8-. ais8( cis'8) a,8-. a8( cis'8) |
  % m. 39
  d,8-.\sustainOn d'8( b8 a8 e8 c8)\sustainOff |
  % m. 40
  d,8-.\sustainOn d'8( b8 a8 d8 b,8)\sustainOff |
  % m. 41
  d,8-.\sustainOn d'8( b8 a8 e8 c8)\sustainOff |
  % m. 42
  d,8-.\sustainOn d'8( b8 a8 d8 b,8)\sustainOff |
  % m. 43
  a,,8( a8-^) r8 a,,8( a8-^) r8 |
  % m. 44
  a,,8( a8-^) r8 a,,8( a8-^) r8 |
  % m. 45
  a,,8( a8-^) r8 a,,8( a8-^) r8 |
  % m. 46
  a,,8( a8-^) r8 a,,8( a8-^) r8 |
  % m. 47
  a,,8( a8-^) r8 a,,8( a8-^) r8 |
  % m. 48
  a,,8( a8-^) r8 a,,8( ais8-^) r8 |

  % m. 49-52 (Recapitulation)
  a,8-.\sustainOn a8( cis'8 e'8 cis'8 a8)\sustainOff |
  % m. 50
  d,8-.\sustainOn a8( d'8 fis'8 d'8 fis'8)\sustainOff |
  % m. 51
  e,8-.\sustainOn a8( e'8)\sustainOff e,8-.\sustainOn b8( d'8)\sustainOff |
  % m. 52
  << { \voiceOne r8 a8( d'8) r8 a8( cis'8) } \new Voice { \voiceTwo a,4. a,4. } >> \oneVoice |
  % m. 53
  a,8-.\sustainOn a8( cis'8 e'8 cis'8 a8)\sustainOff |
  % m. 54
  a,8-.\sustainOn a8( cis'8)\sustainOff ais,8-.\sustainOn ais8( cis'8)\sustainOff |
  % m. 55
  b,8-.\sustainOn b8( d'8)\sustainOff c,8-.\sustainOn a8( d'8)\sustainOff |
  % m. 56
  a,8-.\sustainOn a8( cis'8 e'8 cis'8 a8)\sustainOff |

  % m. 57-63 (Coda)
  % m. 57
  a,8-.\sustainOn a8( cis'8 e'8 cis'8 a8)\sustainOff |
  % m. 58
  a,8-.\sustainOn a8( cis'8 e'8 cis'8 a8)\sustainOff |
  % m. 59
  a,8-.\sustainOn a8( cis'8 e'8 cis'8 a8)\sustainOff |
  % m. 60
  a,8-.\sustainOn a8( cis'8 e'8 cis'8 a8)\sustainOff |
  % m. 61
  a,8-.\sustainOn a8( cis'8 e'8 cis'8 a8) |
  % m. 62
  a,8-. r8 r8 <a cis' e' a'>8-. r8 r8 |
  % m. 63
  <a,, a,>4 r8 r4 r8\sustainOff \bar "|."
}

dynamics = {
  % m. 1-8
  s2.^\markup { \dynamic pp \italic "lusingando" } |
  s4.\< s4.\> |
  s2.\! | s2. | s2. |
  s2.^\markup { \italic "cresc." } |
  s2. | s4. s4.^\markup { \italic "dim." } |
  % m. 9-16
  s2.\p |
  s4.\< s4.\> |
  s2.\! | s2. | s2. |
  s2.^\markup { \italic "cresc." } |
  s2. | s4. s4.^\markup { \italic "dim." } |
  % m. 17-24
  s2.\f\< | s4.\> s4.\! |
  s2.\< | s4.\> s4.\! |
  s2.^\markup { \italic "cresc." } | s2. |
  s4. s4.^\markup { \italic "dim." } | s2.\p |
  % m. 25-31
  s4.\< s4.\sf\> | s2.\! |
  s4.\< s4.\sf\> | s2.\! |
  s2. | s2.^\markup { \italic "dim. poco rall." } | s2. |
  % m. 32-38
  s2.\p | s2. | s4.\< s4.\> | s2.\! |
  s2. | s2. | s2.^\markup { \italic "cresc." } |
  % m. 39-48
  s2.\f | s2.\sf\> | s2.\! | s2.\sf\> |
  s2.\! | s2.^\markup { \italic "cresc." } | s2. | s2.\sf\> |
  s2.\! | s4. s4.^\markup { \italic "dim. e poco rall." } |
  % m. 49-56
  s2.^\markup { \dynamic pp \italic "lusingando" } |
  s4.\< s4.\> |
  s2.\! | s2. |
  s2.^\markup { \italic "cresc." } | s2. |
  s2.\sf\> | s2.^\markup { \dynamic p \italic "dolce" } |
  % m. 57-63
  s4.\< s4.\> | s2.\! |
  s4.\< s4.\> | s2.^\markup { \italic "dim." } |
  s2.\pp | s2.*2 |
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
    \tempo 4. = 92
  }
}
