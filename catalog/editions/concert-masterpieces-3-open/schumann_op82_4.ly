\version "2.26.0"

\header {
  title = "Verrufene Stelle"
  subtitle = "Waldszenen, Op. 82, No. 4"
  composer = "Robert Schumann (1810-1856)"
  source = "Bartholf Senff, Leipzig, 1850 (Pl. 12)"
  tagline = ##f
}

rightHandUpper = {
  \clef treble
  \key d \minor
  \time 4/4
  \tempo "Ziemlich langsam." 4 = 60

  % m. 1
  r2 r8..\pp bes'32\( g'8.. a'32 |
  % m. 2
  f'8\) r8 r4 r8.. des''32( a'8.. bes'32) |
  % m. 3
  s4 s8 r16. e''!32( d''8.. c''32) c''8..( e''32) |
  % m. 4
  d''8.. c''32 c''8 r8 r8.. <d' g' bes'>32\staccato r8.. <f' a'>32\staccato |

  % m. 5
  a'2 a'4... bes'32~ |
  % m. 6
  <bes'~ d''>8..( <bes'~ e''>64 <bes' f''>64) b'!8..( d''32) e''8..( cis''32) a'8 r8 |
  % m. 7
  <e' a' c''>8\staccato^\markup { \italic "markirt" } r8 <cis' g' a'>8\staccato r8 <e' a' c''>8\staccato r16. a'32( f'8..) <cis' a' e''>32 |
  % m. 8
  <e' c''>8\staccato r8 <f' g'>8\staccato r8 <cis' g'>8\staccato r8 r8 <e'' g''>16\staccato <f'' a''>16\staccato |

  % m. 9
  <f' bes'>16( d'' bes' g') g''16( c'' ees'' c'') g'16( f' e' d') d'8 <e' g'>16( <d'' f''>16) |
  % m. 10
  <d'' f''>4..._\markup { \italic "cresc." } <a' d'' f''>32 <b' d'' f''>8..^\accent <bes' des'' f''>32 <bes' d'' f''>8.. <d'' f''>32 |
  % m. 11
  <des'' f''>4... <d'' f''>32 <d'' f''>4.\sf <d'' f''>16\staccato <e'' g''>16\staccato |
  % m. 12
  <d'' f''>8\pp d''16\staccato ees''16\staccato <d'' f''>8 cis''16\staccato d''16\staccato <d'' f''>8 cis''16\staccato d''16\staccato <d'' f''>8 d''16\staccato e''16\staccato |

  % m. 13
  ees''8 cis''16\staccato d''16\staccato d''8 f''16\staccato d''16\staccato <c' g' b'! c''>8.. <c' g' b' c''>32 <c' g' b' c''>4 |
  % m. 14
  r2 r4 \f ees''16( c'') a'8 |

  % m. 15
  f'16( bes' a' des'') c''16( a'' f'' a'') a''16\f( g'' des''' bes'') a''8\p a''16( b''16) |
  % m. 16
  <c'' a''>8 fis''16( g'') <b' g''>8 e''!16( f''!) <a' f''>8 d''16( e'') <a' d'' f''>8( <bes' d'' e''>8) |
  % m. 17
  <g' c'' d'' ees''>2 <bes' d''>4. a''16( c'''16) |

  % m. 18
  <bes' bes''>16( gis'' a'' bes'') <bes' bes''>16( fis'' g''! a'') <bes' f''>8. <b'! f''>16 <bes' e''>4 |
  % m. 19
  r8 bes'4 <aes' c''>8 <g' c''>4 r8.. <f' b'!>32 |
  % m. 20
  <f' a'>4... <f' a'>32 <g' b'>8 <e' g' c''>4 f'8 |

  % m. 21
  <a g' d''>8 a16\staccato b!16\staccato a16\staccato cis'16 d'16 a16 bes16( d' g' bes' c'' a' f' d') |
  % m. 22
  <cis' cis''>8 r8 r8.. cis'32( d'8.. f'32) g'8..( e'32) |
  % m. 23
  g'4 r8..\pp g'32( f'8.. aes'32) e'8..( <cis' g'>32) |

  % m. 24
  <d' f'>8 r8 r8.. e''32( d''8.. bes'32) bes'8..( d''32) |
  % m. 25
  s4 s8 r16. e''32( d''8.. c''32) c''8..( e''32) |
  % m. 26
  d''8.. c''32 c''8 r8 r8.. <d' g' bes'>32\staccato r8.. <f' a'>32\staccato |
  % m. 27
  e'16( b'16) b'4. <e' b' e''>16( <a' d'' f''>16) <a' d'' f''>4. |

  % m. 28
  <a' d'' f''>4. g'8 <e' a' d''>4\staccato\tenuto <cis' e' a'>4\staccato\tenuto |
  % m. 29
  r4 <ees' g' bes' des'' f''>2 <g' bes' d''>8. <cis' g'>16 |
  % m. 30
  e'4 <cis' e' g' bes'>2 <c' e' g' bes'>4 |
  % m. 31
  <a cis' e' g'!>8..\< <a cis' e' g'>32 <a cis' e' g'>2\> <a cis' e' g'>4\! |

  % m. 32
  <a e' g'!>4 r8.. <d' b'>32( <a e' g'>4) r8.. <d' b'>32( |
  % m. 33
  <a d' f' gis'>8) r8 <a c' e' a'>2\f <a cis' e' g'>8\p r8 |
  % m. 34
  <a d' f' gis'>8\staccato a32( bes a gis) a16(\< e' f'! gis') a'16( c'' e''! f'')\> a''16( d'' f''! d'')\! |
  % m. 35
  a'8 r8 r8 <f' a' d''>8\pp r8 <f a d'>8\staccato r4\fermata |
}

rightHandLower = {
  \clef treble
  \key d \minor
  \time 4/4

  % m. 1
  s2 r8.. bes32\( bes8.. a32 |
  % m. 2
  d'8\) s8 s4 s8.. g'32( g'8.. fis'32) |
  % m. 3
  <f' a'>8.. <f' a'>32 <f' a'>8~ <f' a'>8~ <f' a'>8.. <g' bes'>32 <g' bes'>8.. <g' bes'>32~ |
  % m. 4
  <g' bes'>8.. <g' bes'>32 <f' a'>8 s8 s2 |

  % m. 5
  f'8..\prall_\markup { \italic "cresc." } e'32 e'8 g'8 f'8..\prall e'32 e'8 a'8 |
  % m. 6
  s4 a'8.. gis'32 <a' cis''>8 r8 s4 |
  % m. 7
  s1 |
  % m. 8
  s2 s8 r16. g'32( a'8.. g'!32) |

  % m. 9
  s4 c'32 a'8.. s2 |
  % m. 10
  s2 s8.. b32( d'8.. f'32) |
  % m. 11
  ees'8 r8 r4 r4 d'16( ees'16 f'16 g'16) |
  % m. 12
  <ees' g' bes'>32( bes'32) r16 r8 <ees' g' bes'>32( bes'32) r16 r8 <d' g' b'>8 r8 <d' g' b'>8 r8 |

  % m. 13
  <ees' g' bes'>32( bes'32) r16 r8 <d' g' b'>8 r8 s2 |
  % m. 14
  s2 s4 r8 <b e'!>16\staccato <c' f'>16\staccato |

  % m. 15
  s4 <b' f''>8 <bes' f''>8 s4 <c'' f''>16\fp( g'16) <a' f''>8 |
  % m. 16
  s1 |
  % m. 17
  s1 |

  % m. 18
  s1 |
  % m. 19
  r16 e'16( bes' c'') aes'16( g' f' g') e'8.. f'32 g'8 s8 |
  % m. 20
  e'8.. e'32 d'!4 s2 |

  % m. 21
  s1 |
  % m. 22
  s1 |
  % m. 23
  s1 |

  % m. 24
  s2 s8.. f'32( f'8.. g'32) |
  % m. 25
  <f' a'>8.. <f' a'>32 <f' a'>8~ <f' a'>8~ <f' a'>8.. <g' bes'>32 <g' bes'>8.. <g' bes'>32~ |
  % m. 26
  <g' bes'>8.. <g' bes'>32 <f' a'>8 s8 s2 |
  % m. 27
  f'8.. e'32 e'8.. g'32 f'8.. e'32 e'8.. g'32 |

  % m. 28
  f'8.. g'32 g'8 g'8 s2 |
  % m. 29
  s1 |
  % m. 30
  s1 |
  % m. 31
  s1 |

  % m. 32
  s1 |
  % m. 33
  s1 |
  % m. 34
  s2 a'2 |
  % m. 35
  s1 |
}

leftHand = {
  \clef bass
  \key d \minor
  \time 4/4

  % m. 1
  r8..\pp d,32( bes,8.. g,32) e,4... a,32 |
  % m. 2
  d,8 r16. d,32( c8.. a,32) g,4... d,32 |
  % m. 3
  f,8 r8 r8.. e'32( d'8.. c'32) c'8..( e'32) |
  % m. 4
  d'8..( c'32) c'8..( c'32) f8..( g64 a64) ais,8..( g32) |

  % m. 5
  d2( b,!2) |
  % m. 6
  g,4 d4 f,4. a,16\staccato b,16\staccato |
  % m. 7
  << { c16\staccato( e\staccato d\staccato c\staccato) bes,16( c a, bes,) c8 r8 r8 a,16\staccato b,16\staccato } \\ { s4 g,8 r8 a,8.. c,32 d,8.. g,32 } >> |
  % m. 8
  << { c16\staccato( e\staccato d\staccato c\staccato) bes,16( c a, bes,) g,8 r8 r8.. g,32 } \\ { d,8\staccato r8 gis,8\staccato r8 a,8 r8 s4 } >> |

  % m. 9
  <f, f>8^\accent r8 r8.. d32( f4)^\accent r8\sustainOn r8 |
  % m. 10
  r8..\sustainOff d,32( bes,8.. g,32) f,8 r8 r4 |
  % m. 11
  r8.. ees,32( bes,8.. g,32) f,8\sf\sustainOn r8 r4\sustainOff |
  % m. 12
  g,8\pp r8 a,8 r8 g,!16( fis,16) r8 g,16( fis,16) r8 |

  % m. 13
  f,8 r8 c16( b,16) r8 <e, e>4. e,16\staccato g,16\staccato |
  % m. 14
  f,16( bes, a, ees) d16( bes e! d) bes16-1( a-1 ees'-2 c'-3) a8 r8 |

  % m. 15
  << { r4 r8 des'8~ des'2 } \\ { f2 fis2 } >> |
  % m. 16
  g16( g'16) r8 ees16( ees'16) r8 d16( d'16) r8 r8 des,16\staccato e,16\staccato |
  % m. 17
  f,16( bes, a, f) d16( a g e') <b d'>4~ <b d'>8 r8 |

  % m. 18
  g,16( g16) r8 f,16( f16) r8 ees,16( ees16) r8 <c, c>8\arpeggio <bes, bes>16 <bes, bes>16 |
  % m. 19
  <aes, ees>4 <f, f>4 b,4 r8.. e,32 |
  % m. 20
  g,4 r8.. e,32 e,4 f,16( a, g, f,) |

  % m. 21
  d16( cis16) r8 r8.. d32( d8.. f32) a8..( e32) |
  % m. 22
  g8 r8 r16 g,32\staccato a,32\staccato a,32\staccato cis32 c!32 a,32 bes,16( e g bes) d'16( bes g e) |
  % m. 23
  <a, cis>8 r16. a,32( e8.. c32) a,4 cis8..( a,32) |

  % m. 24
  d,8 r16. a,,32( a,8.. f,32) d,8.. a,32 a,8.. a,,32 |
  % m. 25
  f,8 r8 r8.. e'32( d'8.. c'32) c'8..( e'32) |
  % m. 26
  d'8..( c'32) c'8..( c'32) f8..( g64 a64) a,!8..( g32) |
  % m. 27
  d2 b,2 |

  % m. 28
  << { r8 c16\staccato d\staccato e\staccato f\staccato e\staccato d\staccato s4 r8.. g32 } \\ { d4 r4 a,4\tenuto b,4\tenuto } >> |
  % m. 29
  << { d8.. c32 c4 c8 c16 d e f g a } \\ { s4 e,2 s4 } >> |
  % m. 30
  << { <d f>4 c4 c8 c16 d ees f g a } \\ { s4 e,2 s4 } >> |
  % m. 31
  <a,, a,>8.. <a,, a,>32 <a,, a,>2 <a,, a,>4 |

  % m. 32
  <d, d>4 r8.. <f a>32( <d f>4) r8.. f32( |
  % m. 33
  <d f>8) r16. a,,32( f,8.. d,32) e,8\staccato r8 a,8\staccato r8 |
  % m. 34
  <d, d>1~\sustainOn |
  % m. 35
  <d, d>2.\fermata\sustainOff s4 |
}

\score {
  \new PianoStaff <<
    \new Staff = "right" <<
      \new Voice = "rh1" { \voiceOne \rightHandUpper }
      \new Voice = "rh2" { \voiceTwo \rightHandLower }
    >>
    \new Staff = "left" \leftHand
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" <<
        \new Voice = "rh1" { \voiceOne \rightHandUpper }
        \new Voice = "rh2" { \voiceTwo \rightHandLower }
      >>
      \new Staff = "left" \leftHand
    >>
  }
  \midi {
    \tempo 4 = 60
  }
}
