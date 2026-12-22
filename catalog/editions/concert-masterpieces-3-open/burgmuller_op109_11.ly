\version "2.26.0"

\header {
  title = "La sérénade"
  subtitle = "No. 11 from 18 Études de genre, Op. 109"
  composer = "Friedrich Burgmüller (1806-1874)"
  tagline = ##f
}

\paper {
  #(set-paper-size "a4")
  ragged-last-bottom = ##f
}

global = {
  \key a \minor
  \time 6/8
  \tempo "Allegretto grazioso." 8 = 176
}

rhOne = {
  \clef treble
  \partial 8
  \voiceOne
  e''8-5\staccato |
  % Bar 1
  e''8-5\marcato s8 e''8 e''8-5\marcato s8 e''8 |
  % Bar 2
  e''8-5\marcato s8 a''8-5
  a''8-5\staccato \grace { a'16( d''16 } f''8)-4\staccato d''8-2\staccato |
  % Bar 3
  \oneVoice
  a'8-5\staccato \grace { c'16(_1 e'16_2 } c''8)\staccato a'8\staccato
  gis'8\staccato \grace { b16( e'16 } gis'8)\staccato gis'8\staccato |
  % Bar 4
  \voiceOne
  a'8\staccato \grace { c'16( e'16 } c''8)\staccato b'8\staccato
  a'8\staccato \grace { b16( e'16 } gis'8)\staccato e''8\staccato |
  % Bar 5
  e''8\marcato s8 e''8\staccato e''8\marcato s8 e''8-2( |
  % Bar 6
  \oneVoice
  a''8)\marcato\staccato \grace { b'16( e''16 } g''8)\staccato e''8\staccato
  b'8\staccato \grace { b'16( e''16 } c''8)->\staccato b'8\staccato |
  % Bar 7
  b'8\staccato \grace { b'16( e''16 } c''8)\staccato b'8\staccato
  b'8\staccato \grace { b'16( dis''16 } g''8)\staccato fis''8\staccato |
  % Bar 8
  e''8\staccato \grace { e'16( a'16 } c''8)\staccato r8
  r8 e'8( e''8)-> |
  % Bar 9
  \voiceOne
  e''8\marcato s8 e''8\staccato e''8\marcato s8 e''8\staccato |
  % Bar 10
  e''8\marcato s8 a''8\marcato
  a''8\staccato \grace { a'16( d''16 } f''8)\staccato d''8\staccato |
  % Bar 11
  \oneVoice
  a'8\staccato \grace { c'16( e'16 } c''8)\staccato a'8\staccato
  gis'8\staccato \grace { b16( e'16 } gis'8)\staccato gis'8\staccato |
  % Bar 12
  \voiceOne
  a'8\staccato \grace { c'16( e'16 } c''8)\staccato b'8\staccato
  a'8\staccato \grace { b16( e'16 } gis'8)\staccato e''8\staccato |
  % Bar 13
  e''8\marcato s8 e''8\staccato e''8\marcato s8 e''8-2( |
  % Bar 14
  \oneVoice
  a''8)\marcato\staccato \grace { b'16( e''16 } g''8)\staccato e''8\staccato
  b'8\staccato \grace { b'16( e''16 } c''8)->\staccato b'8\staccato |
  % Bar 15
  b'8\staccato \grace { b'16( e''16 } c''8)\staccato b'8\staccato
  b'8\staccato \grace { b'16( dis''16 } g''8)\staccato fis''8\staccato |
  % Bar 16
  e''8\staccato \grace { e'16( a'16 } c''8)\staccato r8
  r8 e'8( e''8)-> |
  % Bar 17
  e''8\staccato \grace { e'16( a'16 } d''8)\staccato c''8\staccato
  c''8\staccato \grace { c'16( e'16 } b'8)\staccato a'8\staccato |
  % Bar 18
  a'8\staccato \grace { d'16( f'16 } a'8)\staccato a'8\staccato
  b'8\staccato \grace { d'16( f'16 } a'8)\staccato g'8\staccato |
  % Bar 19
  e''8\staccato \grace { e'16( g'16 } d''8)\staccato c''8\staccato
  b'8\staccato \grace { c'16( ees'16 } a'8)\staccato g'8\staccato |
  % Bar 20
  g'8\staccato \grace { d'16( f'16 } g'8)\staccato a'8\staccato
  b'8\staccato \grace { d'16( f'16 } a'8)\staccato f'8\staccato |
  % Bar 21
  \voiceOne
  e''8\marcato s8 e''8\staccato e''8\marcato s8 e''8\staccato |
  % Bar 22
  e''8\marcato s8 a''8\staccato
  a''8\marcato \grace { a'16( c''16 } f''8)\staccato d''8\staccato |
  % Bar 23
  \oneVoice
  e''8\staccato \grace { e'16( a'16 } c''8)\staccato c''8\staccato
  cis''8\staccato \grace { e'16( a'16 } d''8)\staccato c''8\staccato |
  % Bar 24
  a'8\staccato \grace { c'16( e'16 } a'8)\staccato r8
  r8 <e' a' c''>8\staccato\marcato <f' b' d''>8\staccato\marcato |
  % Bar 25
  <g' c'' e''>8\marcato\staccato \grace { g'16( c''16 } e''8)\staccato d''8\staccato
  d''8\staccato \grace { e'16( a'16 } c''8)\staccato b'8\staccato |
  % Bar 26
  a'8\staccato \grace { d'16( f'16 } a'8)\staccato a'8\staccato
  b'8\staccato \grace { d'16( f'16 } a'8)\staccato g'8\staccato |
  % Bar 27
  e''8\staccato \grace { e'16( g'16 } d''8)\staccato c''8\staccato
  b'8\staccato \grace { c'16( ees'16 } a'8)\staccato g'8\staccato |
  % Bar 28
  g'8\staccato \grace { d'16( f'16 } g'8)\staccato a'8\staccato
  b'8\staccato \grace { d'16( f'16 } a'8)\staccato f'8\staccato |
  % Bar 29
  \voiceOne
  e''8\marcato s8 e''8\staccato e''8\marcato s8 e''8\staccato |
  % Bar 30
  e''8\marcato s8 a''8\staccato
  a''8\marcato \grace { a'16( c''16 } f''8)\staccato d''8\staccato |
  % Bar 31
  \oneVoice
  e''8\staccato \grace { e'16( a'16 } c''8)\staccato c''8\staccato
  cis''8\staccato \grace { e'16( a'16 } d''8)\staccato c''8\staccato |
  % Bar 32
  \voiceOne
  a'8 s8 a'8\staccato a'8\marcato s8 a'8\staccato |
  % Bar 33
  a'8\marcato s8 s8 \grace { c''16-3( d''16 } e''8)\staccato e''8\staccato e''8\staccato |
  % Bar 34
  a'8 s8 a'8\staccato a'8\marcato s8 a'8\staccato |
  % Bar 35
  a'8\marcato s8 s8 \grace { c''16-3( d''16 } e''8)\staccato e''8\staccato e''8\staccato |
  % Bar 36
  a'8\marcato s8 a'8\staccato a'8\marcato s8 a'8\staccato |
  % Bar 37
  a'8\marcato s8 a'8\staccato a'8\marcato s8 a'8\staccato |
  % Bar 38
  \oneVoice
  \grace { a'16-1( c''16 e''16 a''16-1 c'''16 e'''16 } a'''8)\staccato r8 r8 r4 r8 |
  \bar "|."
}

rhTwo = {
  \partial 8
  \voiceTwo
  r8 |
  % Bar 1
  r8 \grace { e'16( a'16 } c''8)\staccato r8
  r8 \grace { e'16( b'16 } d''8)\staccato r8 |
  % Bar 2
  r8 \grace { e'16( a'16 } c''8)\staccato r8 s4. |
  % Bar 3
  s2. |
  % Bar 4
  s4. s4 r8 |
  % Bar 5
  r8 \grace { e'16( a'16 } c''8)\staccato r8
  r8 \grace { e'16( g'16 } cis''8)\staccato r8 |
  % Bars 6-8
  s2. | s2. | s2. |
  % Bar 9
  r8 \grace { e'16( a'16 } c''8)\staccato r8
  r8 \grace { e'16( b'16 } d''8)\staccato r8 |
  % Bar 10
  r8 \grace { e'16( a'16 } c''8)\staccato r8 s4. |
  % Bar 11
  s2. |
  % Bar 12
  s4. s4 r8 |
  % Bar 13
  r8 \grace { e'16( a'16 } c''8)\staccato r8
  r8 \grace { e'16( g'16 } cis''8)\staccato r8 |
  % Bars 14-20
  s2. | s2. | s2. | s2. | s2. | s2. | s2. |
  % Bar 21
  r8 \grace { e'16( g'16 } c''8)\staccato r8
  r8 \grace { e'16( gis'16 } d''8)\staccato r8 |
  % Bar 22
  r8 \grace { e'16( a'16 } c''8)\staccato r8 s4. |
  % Bars 23-28
  s2. | s2. | s2. | s2. | s2. | s2. |
  % Bar 29
  r8 \grace { e'16( g'16 } c''8)\staccato r8
  r8 \grace { e'16( gis'16 } d''8)\staccato r8 |
  % Bar 30
  r8 \grace { e'16( a'16 } c''8)\staccato r8 s4. |
  % Bar 31
  s2. |
  % Bar 32
  r8 \grace { a16( c'16 } e'8)\staccato r8
  r8 \grace { a16( c'16 } e'8)\staccato r8 |
  % Bar 33
  r8 \grace { a16( c'16 } e'8)\staccato r8
  r8 \grace { e'16( gis'16 } d''8)\staccato r8 |
  % Bar 34
  r8 \grace { a16( c'16 } e'8)\staccato r8
  r8 \grace { a16( c'16 } e'8)\staccato r8 |
  % Bar 35
  r8 \grace { a16( c'16 } e'8)\staccato r8
  r8 \grace { e'16( gis'16 } d''8)\staccato r8 |
  % Bar 36
  r8 \grace { a16( c'16 } e'8)\staccato r8
  r8 \grace { a16( c'16 } e'8)\staccato r8 |
  % Bar 37
  r8 \grace { a16( c'16 } e'8)\staccato r8
  r8 \grace { a16( c'16 } e'8)\staccato r8 |
  % Bar 38
  s2. |
}

dynamics = {
  \partial 8
  s8\p |
  % Bar 1
  s2._"il canto marcato" |
  % Bar 2
  s4.\< s4.\sf\> |
  % Bar 3
  s2.\p |
  % Bar 4
  s2. |
  % Bar 5
  s4. s4.\cresc |
  % Bar 6
  s4.\f\> s4. |
  % Bar 7
  s2._"dim. e poco riten." |
  % Bar 8
  s4._"a tempo"\p s4.\< |
  % Bar 9
  s2.\fp |
  % Bar 10
  s4.\< s4.\sf\> |
  % Bar 11
  s2. |
  % Bar 12
  s2. |
  % Bar 13
  s4. s4.\cresc |
  % Bar 14
  s4.\f\> s4. |
  % Bar 15
  s2._"dim. e poco riten." |
  % Bar 16
  s4._"a tempo"\p s4.\< |
  % Bar 17
  s2.\f |
  % Bar 18
  s2. |
  % Bar 19
  s2.\pp_"dolce" |
  % Bar 20
  s2. |
  % Bar 21
  s4. s4.\cresc |
  % Bar 22
  s4.\< s4.\sf\> |
  % Bar 23
  s2._\markup { \italic "dim." } |
  % Bar 24
  s4.\p s4.\< |
  % Bar 25
  s2.\f |
  % Bar 26
  s2. |
  % Bar 27
  s2.\pp_"dolce" |
  % Bar 28
  s2. |
  % Bar 29
  s4. s4.\cresc |
  % Bar 30
  s4.\< s4.\sf\> |
  % Bar 31
  s2._\markup { \italic "dim." } |
  % Bar 32
  s2. |
  % Bar 33
  s2. |
  % Bar 34
  s2. |
  % Bar 35
  s2. |
  % Bar 36
  s2._"Perdendosi e sempre più ritenuto" |
  % Bar 37
  s2. |
  % Bar 38
  s2.\pp |
}

lhMusic = {
  \clef bass
  \set Staff.pedalSustainStyle = #'text
  \partial 8
  r8 |
  % Bar 1
  a,8\staccato\sustainOn r8 \grace { e16(_5 a16_2 } c'8)^1\staccato
  gis,8\staccato\sustainOff\sustainOn r8 \grace { e16(_5 b16_2 } d'8)\staccato |
  % Bar 2
  a,8\staccato\sustainOff\sustainOn r8 \grace { e16( a16 } c'8)\staccato
  d,8\staccato\sustainOff\sustainOn r8 \grace { a16( d'16 } f'8)\staccato |
  % Bar 3
  e,8\staccato\sustainOff\sustainOn r8 \grace { e16( a16 } c'8)\staccato
  e,8\staccato\sustainOff\sustainOn r8 \grace { e16( b16 } d'8)\staccato |
  % Bar 4
  a,8\staccato\sustainOff\sustainOn r8 \grace { e16( a16 } c'8)\staccato
  e,8\staccato\sustainOff\sustainOn r8 \grace { gis16( b16 } e'8)\staccato |
  % Bar 5
  a,8\staccato\sustainOff\sustainOn r8 \grace { e16( a16 } c'8)\staccato
  ais,8\staccato\sustainOff\sustainOn r8 \grace { e16( g16 } cis'8)\staccato |
  % Bar 6
  b,8\staccato\sustainOff\sustainOn r8 \clef treble \grace { c'16( e'16 } g'8)\staccato
  \clef bass b,8\staccato\sustainOff\sustainOn r8 \clef treble \grace { c'16( e'16 } g'8)\staccato |
  % Bar 7
  \clef bass b,8\staccato\sustainOff\sustainOn r8 \clef treble \grace { c'16( e'16 } fis'8)\staccato
  \clef bass b,8\staccato\sustainOff\sustainOn r8 \clef treble \grace { c'16( dis'16 } a'8)\staccato |
  % Bar 8
  \clef bass e8\staccato\sustainOff\sustainOn r8 \grace { c'16( e'16 } a'8)\staccato
  <e e'>8\staccato r8\sustainOff r8 |
  % Bar 9
  <a,, a,>8\staccato\sustainOn r8 \grace { e16( a16 } c'8)\staccato
  gis,8\staccato\sustainOff\sustainOn r8 \grace { e16( b16 } d'8)\staccato |
  % Bar 10
  a,8\staccato\sustainOff\sustainOn r8 \grace { e16( a16 } c'8)\staccato
  d,8\staccato\sustainOff\sustainOn r8 \grace { a16( d'16 } f'8)\staccato |
  % Bar 11
  e,8\staccato\sustainOff\sustainOn r8 \grace { e16( a16 } c'8)\staccato
  e,8\staccato\sustainOff\sustainOn r8 \grace { e16( b16 } d'8)\staccato |
  % Bar 12
  a,8\staccato\sustainOff\sustainOn r8 \grace { e16( a16 } c'8)\staccato
  e,8\staccato\sustainOff\sustainOn r8 \grace { gis16( b16 } e'8)\staccato |
  % Bar 13
  a,8\staccato\sustainOff\sustainOn r8 \grace { e16( a16 } c'8)\staccato
  ais,8\staccato\sustainOff\sustainOn r8 \grace { e16( g16 } cis'8)\staccato |
  % Bar 14
  b,8\staccato\sustainOff\sustainOn r8 \clef treble \grace { c'16( e'16 } g'8)\staccato
  \clef bass b,8\staccato\sustainOff\sustainOn r8 \clef treble \grace { c'16( e'16 } g'8)\staccato |
  % Bar 15
  \clef bass b,8\staccato\sustainOff\sustainOn r8 \clef treble \grace { c'16( e'16 } fis'8)\staccato
  \clef bass b,8\staccato\sustainOff\sustainOn r8 \clef treble \grace { c'16( dis'16 } a'8)\staccato |
  % Bar 16
  \clef bass e8\staccato\sustainOff\sustainOn r8 \grace { c'16( e'16 } a'8)\staccato
  <e e'>8\staccato r8\sustainOff r8 |
  % Bar 17
  <c, c>8\staccato\sustainOn r8 \grace { g16( c'16 } e'8)\staccato
  c8\staccato\sustainOff\sustainOn r8 \grace { g16( c'16 } e'8)\staccato |
  % Bar 18
  a,8\staccato\sustainOff\sustainOn r8 \grace { a16( d'16 } f'8)\staccato
  g,8\staccato\sustainOff\sustainOn r8 \grace { b16( d'16 } g'8)\staccato |
  % Bar 19
  c8\staccato\sustainOff\sustainOn r8 \grace { g16( c'16 } e'8)\staccato
  c8\staccato\sustainOff\sustainOn r8 \grace { fis16( c'16 } ees'8)\staccato |
  % Bar 20
  b,8\staccato\sustainOff\sustainOn r8 \grace { g16( b16 } f'8)\staccato
  g,8\staccato\sustainOff\sustainOn r8 \grace { g16( b16 } f'8)\staccato |
  % Bar 21
  c8\staccato\sustainOff\sustainOn r8 \grace { g16( c'16 } e'8)\staccato
  b,8\staccato\sustainOff\sustainOn r8 \grace { e16( gis16 } d'8)\staccato |
  % Bar 22
  a,8\staccato\sustainOff\sustainOn r8 \grace { e16( a16 } c'8)\staccato
  d,8\staccato\sustainOff\sustainOn r8 \grace { a16( c'16 } f'8)\staccato |
  % Bar 23
  e,8\staccato\sustainOff\sustainOn r8 \grace { g16( c'16 } e'8)\staccato
  e,8\staccato\sustainOff\sustainOn r8 \grace { g16( ais16 } e'8)\staccato |
  % Bar 24
  a,8\staccato\sustainOff\sustainOn r8 \grace { e16( a16 } c'8)\staccato
  <a, a>4\marcato <g, g>8\staccato\marcato\sustainOff |
  % Bar 25
  <c, c>8\staccato\marcato\sustainOn r8 \grace { g16( c'16 } e'8)\staccato
  c8\staccato\sustainOff\sustainOn r8 \grace { g16( c'16 } e'8)\staccato |
  % Bar 26
  a,8\staccato\sustainOff\sustainOn r8 \grace { a16( d'16 } f'8)\staccato
  g,8\staccato\sustainOff\sustainOn r8 \grace { b16( d'16 } g'8)\staccato |
  % Bar 27
  c8\staccato\sustainOff\sustainOn r8 \grace { g16( c'16 } e'8)\staccato
  c8\staccato\sustainOff\sustainOn r8 \grace { fis16( c'16 } ees'8)\staccato |
  % Bar 28
  b,8\staccato\sustainOff\sustainOn r8 \grace { g16( b16 } f'8)\staccato
  g,8\staccato\sustainOff\sustainOn r8 \grace { g16( b16 } f'8)\staccato |
  % Bar 29
  c8\staccato\sustainOff\sustainOn r8 \grace { g16( c'16 } e'8)\staccato
  b,8\staccato\sustainOff\sustainOn r8 \grace { e16( gis16 } d'8)\staccato |
  % Bar 30
  a,8\staccato\sustainOff\sustainOn r8 \grace { e16( a16 } c'8)\staccato
  d,8\staccato\sustainOff\sustainOn r8 \grace { a16( c'16 } f'8)\staccato |
  % Bar 31
  e,8\staccato\sustainOff\sustainOn r8 \grace { g16( c'16 } e'8)\staccato
  e,8\staccato\sustainOff\sustainOn r8 \grace { g16( ais16 } e'8)\staccato |
  % Bar 32
  a,8\staccato\sustainOff\sustainOn r8 \grace { e16( a16 } c'8)\staccato
  a,8\staccato\sustainOff\sustainOn r8 \grace { e16( a16 } c'8)\staccato |
  % Bar 33
  a,8\staccato\sustainOff\sustainOn r8 \grace { e16( a16 } c'8)\staccato
  a,8\staccato\sustainOff\sustainOn r8 \grace { e16( gis16 } d'8)\staccato |
  % Bar 34
  a,8\staccato\sustainOff\sustainOn r8 \grace { e16( a16 } c'8)\staccato
  a,8\staccato\sustainOff\sustainOn r8 \grace { e16( a16 } c'8)\staccato |
  % Bar 35
  a,8\staccato\sustainOff\sustainOn r8 \grace { e16( a16 } c'8)\staccato
  a,8\staccato\sustainOff\sustainOn r8 \grace { e16( gis16 } d'8)\staccato |
  % Bar 36
  a,8\staccato\sustainOff\sustainOn r8 \grace { e16( a16 } c'8)\staccato
  a,8\staccato\sustainOff\sustainOn r8 \grace { e16( a16 } c'8)\staccato |
  % Bar 37
  a,8\staccato\sustainOff\sustainOn r8 \grace { e16( a16 } c'8)\staccato
  a,8\staccato\sustainOff\sustainOn r8 \grace { e16( a16 } c'8)\staccato |
  % Bar 38
  <a,, a,>8\staccato\sustainOff\sustainOn r8 r8\sustainOff r4 r8 |
  \bar "|."
}

\score {
  \new PianoStaff <<
    \new Staff = "right" <<
      \global
      \new Voice = "rhOne" \rhOne
      \new Voice = "rhTwo" \rhTwo
      \new Dynamics \dynamics
    >>
    \new Staff = "left" <<
      \global
      \new Voice = "lh" \lhMusic
    >>
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" <<
        \global
        \new Voice = "rhOne" \rhOne
        \new Voice = "rhTwo" \rhTwo
        \new Dynamics \dynamics
      >>
      \new Staff = "left" <<
        \global
        \new Voice = "lh" \lhMusic
      >>
    >>
  }
  \midi {
    \tempo 8 = 176
  }
}
