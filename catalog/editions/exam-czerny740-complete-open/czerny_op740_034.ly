\version "2.26.0"

rf = #(make-dynamic-script "rf")

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 34"
  subtitle = "Trills in Thirds"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key c \major
  \time 4/4
  \tempo "Allegro comodo" 4 = 138

  % Page 3, System 5 (m.1-2)
  <<
    { \stemDown c''16\p_\markup { \italic "dolce." }( <e'' g''> <f'' a''> <e'' g''> <f'' a''> <e'' g''> <f'' a''> <e'' g''> c'' <f'' a''> <g'' b''> <f'' a''> <g'' b''> <f'' a''> <g'' b''> <f'' a''> }
    \new Voice { \voiceOne c''2 c''2 }
  >> | % m.1
  <<
    { \stemDown c''16 <g'' b''> <a'' c'''> <g'' b''> <a'' c'''> <g'' b''> <f'' a''> <e'' g''> c'' <e'' g''> <f'' a''> <e'' g''> <f'' a''> <e'' g''> <f'' a''> <e'' g''>) }
    \new Voice { \voiceOne c''8 s8 s4 c''2 }
  >> | % m.2

  % Page 3, System 6 (m.3-5)
  <<
    { \stemDown g'16( <d'' f''> <e'' g''> <d'' f''> <e'' g''> <d'' f''> <e'' g''> <d'' f''> g' <c'' e''> <d'' f''> <c'' e''> <d'' f''> <c'' e''> <d'' f''> <c'' e''> }
    \new Voice { \voiceOne g'2 g'2 }
  >> | % m.3
  \stemNeutral
  g'16 <b' d''> <c'' e''> <b' d''> g' <c'' e''> <d'' f''> <c'' e''>) g'( <b' d''> g' <c'' e''> g' <d'' f''> g' <dis'' fis''>) | % m.4
  <<
    { \stemDown c''16\< <e'' g''> <f''! a''> <e'' g''> <f'' a''> <e'' g''> <f'' a''> <e'' g''> c'' <f'' a''> <g'' b''> <f'' a''> <g'' b''> <f'' a''> <g'' b''> <f'' a''>\! }
    \new Voice { \voiceOne c''2 c''2 }
  >> | % m.5

  % Page 4, System 1 (m.6-8)
  <<
    { \stemDown c''16\> <g'' b''> <a'' c'''> <g'' b''> <a'' c'''> <g'' b''> <f'' a''> <e'' g''> c'' <e'' g''> <f'' a''> <e'' g''> <f'' a''> <e'' g''> <f'' a''> <e'' g''>\! }
    \new Voice { \voiceOne c''8 s8 s4 c''2 }
  >> | % m.6
  <<
    { \stemDown a'16 <d'' f''> <e'' g''> <d'' f''> <e'' g''> <d'' f''> <e'' g''> <d'' f''> f' <b' d''> <c'' e''> <b' d''> <c'' e''> <b' d''> <c'' e''> <b' d''> }
    \new Voice { \voiceOne a'2 f'2 }
  >> | % m.7
  \stemNeutral
  g'16( <e'' g''> g' <dis'' fis''> g' <d''! f''!> f' <b' d''> e' <g' c''> <e' d''> <g' c''> <e' d''> <g' c''> <e' b'> <g' c''>) | % m.8

  % Page 4, System 2 (m.9-11)
  <g' e''>16\p <b' d''> <g' e''> <b' d''> <g' e''> <b' d''> <g' e''> <b' d''> <a' e''> <c'' d''> <a' e''> <c'' d''> <a' e''>_\markup { \italic "cresc." } <c'' d''> <a' e''> <c'' d''> | % m.9
  <a' g''>16 <d'' fis''> <a' g''> <d'' fis''> <a' g''> <d'' fis''> <a' g''> <d'' fis''> <b' a''> <d'' g''> <b' a''> <d'' g''> <b' a''> <d'' g''> <b' a''> <d'' g''> | % m.10
  <e'' c'''>16\f <g'' b''> <e'' c'''> <g'' b''> <e'' c'''> <g'' b''> <e'' c'''> <g'' b''> <d'' d'''> <fis'' c'''> <d'' d'''> <fis'' c'''> <d'' d'''> <fis'' c'''> <d'' d'''> <fis'' c'''> | % m.11

  % Page 4, System 3 (m.12-14)
  <d'' b''>16 <fis'' a''> <d'' b''> <fis'' a''> <d'' b''> <fis'' a''> <d'' b''> <fis'' a''> <b' a''>\> <d'' g''> <b' a''> <d'' g''> <b' a''> <d'' g''> <b' a''> <d'' g''>\! | % m.12
  <g' e''>16\p( <b' d''> <g' cis''> <b' d''> <g' e''> <b' d''> <g' cis''> <b' d''> <a' e''> <c''! d''> <a' cis''> <c''! d''> <a' e''>_\markup { \italic "cresc." } <c'' d''> <a' cis''> <c''! d''>) | % m.13
  <a' g''>16(\< <d'' fis''> <a' e''> <d'' fis''> <a' g''> <d'' fis''> <a' e''> <d'' fis''> <b' a''> <d'' g''> <b' fis''> <d'' g''> <b' a''> <d'' g''> <b' fis''> <d'' g''>)\! | % m.14

  % Page 4, System 4 (m.15-16)
  <g' fis''>16\p( <b' e''> <g' dis''> <b' e''> <g' fis''> <b' e''> <g' dis''> <b' e''>) <g' e''>( <b' d''!> <g' cis''> <b' d''> <g' e''> <b' d''> <g' cis''> <b' d''>) | % m.15
  <c' b'>16( <fis' a'> <c' gis'> <fis' a'> <c' b'> <fis' a'> <c' fis'> <fis' a'>) <b g'>( <d' f'!>) <g' b'>( <a' c''> <b' d''> <c'' e''> <d'' f''!> <dis'' fis''>) | % m.16

  % Page 4, System 5 (m.17-19)
  <f''! a''>16_\markup { \italic "dolce." }( <e'' g''> <f'' a''> <e'' g''> <f'' a''> <e'' g''> <f'' a''> <e'' g''> <g'' b''> <f'' a''> <g'' b''> <f'' a''> <g'' b''> <f'' a''> <g'' b''> <f'' a''>) | % m.17
  <a'' c'''>16( <g'' b''> <a'' c'''> <g'' b''> <a'' c'''> <g'' b''> <f'' a''> <e'' g''>) <f'' a''>( <e'' g''> <f'' a''> <e'' g''> <f'' a''> <e'' g''> <f'' a''> <e'' g''>) | % m.18
  <e'' g''>16( <d'' f''> <e'' g''> <d'' f''> <e'' g''> <d'' f''> <e'' g''> <d'' f''>) <d'' f''>( <c'' e''> <d'' f''> <c'' e''> <d'' f''> <c'' e''> <d'' f''> <c'' e''>) | % m.19

  % Page 4, System 6 (m.20-22)
  <c'' e''>16( <b' d''> <c'' e''> <b' d''> <d'' f''> <c'' e''> <d'' f''> <c'' e''> <b' d''>) g' <ais' cis''>( <b' d''> <c''! ees''> <cis'' e''!> <d'' f''> <dis'' fis''>) | % m.20
  <f''! a''>16_\markup { \italic "cresc." } <e'' g''> <f'' a''> <e'' g''> <f'' a''> <e'' g''> <f'' a''> <e'' g''> <g'' b''> <f'' a''> <g'' b''> <f'' a''> <g'' b''> <f'' a''> <g'' b''> <f'' a''> | % m.21
  <a'' c'''>16 <g'' b''> <a'' c'''> <g'' b''> <a'' c'''> <g'' b''> <f'' a''> <e'' g''> <f'' a''> <e'' g''> <f'' a''> <e'' g''> <f'' a''> <e'' g''> <f'' a''> <e'' g''> | % m.22

  % Page 5, System 1 (m.23-25)
  <f'' a''>16\f <e'' g''> <f'' a''> <e'' g''> <d''' f'''> <c''' e'''> <d''' f'''> <c''' e'''> <b'' d'''> <a'' c'''> <g'' b''> <f'' a''> <e'' g''> <d'' f''> <c'' e''> <b' d''> | % m.23
  <a' c''>16 <g' b'> <f' a'> <e' g'> <d' f'> <c' e'> <b d'> <a c'> c' e' g' c'' b' c'' b' c'' | % m.24
  <c'' e''>16\p( <d'' f''> <c'' e''> <d'' f''> <c'' e''> <d'' f''> <c'' e''> <d'' f''> <c'' e''> <b' d''> <c'' e''> <b' d''> <c'' e''> <b' d''> <c'' e''> <b' d''>) | % m.25

  % Page 5, System 2 (m.26-28)
  <a' c''>16( <b' d''> <a' c''> <b' d''> <a' c''> <b' d''> <a' c''> <b' d''> <a' c''> <gis' b'> <a' c''> <gis' b'> <a' c''> <gis' b'> <a' c''> <gis' b'>) | % m.26
  <c'' e''>16( <d'' f''> <c'' e''> <d'' f''> <c'' e''> <d'' f''> <c'' e''> <d'' f''> <c'' e''> <b' d''> <c'' e''> <b' d''> <c'' e''> <b' d''> <c'' e''> <b' d''>) | % m.27
  <d' b'>16 <gis' d''> <d' b'> <gis' d''> <d' b'> <gis' d''> <d' b'> <gis' d''> <c' a'> <e' c''> <c' a'> <e' c''> <b' d''> <c'' e''> <b' d''> <c'' e''> | % m.28

  % Page 5, System 3 (m.29-31)
  <c'' e''>16_\markup { \italic "cresc." } <d'' f''> <c'' e''> <d'' f''> <c'' e''> <d'' f''> <c'' e''> <d'' f''> <c'' e''> <b' d''> <c'' e''> <b' d''> <c'' e''> <b' d''> <c'' e''> <b' d''> | % m.29
  <a' c''>16 <b' d''> <a' c''> <b' d''> <a' c''> <b' d''> <a' c''> <b' d''> <a' c''> <gis' b'> <a' c''> <gis' b'> <a' c''> <gis' b'> <a' c''> <gis' b'> | % m.30
  <c'' e''>16 <d'' f''> <c'' e''> <d'' f''> <c'' e''> <d'' f''> <c'' e''> <d'' f''> <c'' e''> <b' d''> <c'' e''> <b' d''> <c'' e''> <b' d''> <c'' e''> <b' d''> | % m.31

  % Page 5, System 4 (m.32-34)
  <gis' b'>16 <e' d''> <gis' b'> <e' d''> <a' c''> <e' d''> <gis' b'> <e' d''> a' e' a' b' c'' e' a' c'' | % m.32
  <fis' a'>16\f <g'! b'> <a' c''> <b' d''> <c'' e''> <d'' fis''> <e'' g''!> <fis'' a''> \ottava #1 <g'' b''>\< <a'' c'''> <b'' d'''> <c''' e'''> <d''' fis'''> <e''' g'''> <fis''' a'''> <g''' b'''>\! | % m.33
  <a''' c''''>16\rf <g''' b'''> <fis''' a'''> <e''' g'''> <d''' fis'''> <c''' e'''> <b'' d'''> <a'' c'''> \ottava #0 <g'' b''> <fis'' a''> <e'' g''> <d'' fis''> <c'' e''> <b' d''> <a' c''> <g' b'> | % m.34

  % Page 5, System 5 (m.35-37)
  <c'' e''>16\p g' <d'' f''> <dis'' fis''> <e'' g''> g' <c'' e''> g' <b' d''!> d' <b' d''> <ais' cis''> <b' d''> d' <g' b'> d' | % m.35
  <a' c''!>16 d' <a' c''> <gis' b'> <a' c''> d' <fis' d''> d' <g'! b'> d' <a' c''> d' <ais' cis''> d' <b' d''> d' | % m.36
  <fis' a'!>16\f <g' b'> <a' c''!> <b' d''> <c'' e''> <d'' fis''> <e'' g''> <fis'' a''> \ottava #1 <g'' b''> <a'' c'''> <b'' d'''> <c''' e'''> <d''' fis'''> <e''' g'''> <fis''' a'''> <g''' b'''> | % m.37

  % Page 5, System 6 (m.38-40)
  <b''' d''''>16 d''' <d'''' f''''> <cis'''' e''''> <d'''' f''''> d''' <b''' d''''> d''' <a''' c''''> d''' <c''''! e''''> <bis''' dis''''> <c'''' e''''> d''' <a''' c''''> d''' | % m.38
  <b''' d''''>16 <a''' c''''> <g''' b'''> <fis''' a'''> <e''' g'''>_\markup { \italic "dimin." } <d''' fis'''> <c''' e'''> <b'' d'''> \ottava #0 <a'' c'''> <g'' b''> <fis'' a''> <e'' g''> <d'' fis''> <c'' e''> <b' d''> <a' c''> | % m.39
  <g' b'>16 d' <a' c''> d' <a' c''> d' <fis' a'> d' g' a' g' fis' g' g'' f''! d'' | % m.40

  % Page 6, System 1 (m.41-43)
  <<
    { \stemDown c''16\p( <e'' g''> <f'' a''> <e'' g''> <f'' a''> <e'' g''> <f'' a''> <e'' g''> c'' <f'' a''> <g'' b''> <f'' a''> <g'' b''> <f'' a''> <g'' b''> <f'' a''> }
    \new Voice { \voiceOne c''2 c''2 }
  >> | % m.41
  <<
    { \stemDown c''16 <g'' b''> <a'' c'''> <g'' b''> <a'' c'''> <g'' b''> <f'' a''> <e'' g''> c'' <e'' g''> <f'' a''> <e'' g''> <f'' a''> <e'' g''> <f'' a''> <e'' g''>) }
    \new Voice { \voiceOne c''8 s8 s4 c''2 }
  >> | % m.42
  <<
    { \stemDown g'16( <d'' f''> <e'' g''> <d'' f''> <e'' g''> <d'' f''> <e'' g''> <d'' f''> g' <c'' e''> <d'' f''> <c'' e''> <d'' f''> <c'' e''> <d'' f''> <c'' e''> }
    \new Voice { \voiceOne g'2 g'2 }
  >> | % m.43

  % Page 6, System 2 (m.44-46)
  \stemNeutral
  g'16 <b' d''> <c'' e''> <b' d''> g' <c'' e''> <d'' f''> <c'' e''>) g'\< <b' d''> g' <c'' e''> g' <d'' f''> g' <dis'' fis''>\! | % m.44
  <<
    { \stemDown c''16\< <e'' g''> <f''! a''> <e'' g''> <f'' a''> <e'' g''> <f'' a''> <e'' g''> c'' <f'' a''> <g'' b''> <f'' a''> <g'' b''> <f'' a''> <g'' b''> <f'' a''>\! }
    \new Voice { \voiceOne c''2 c''2 }
  >> | % m.45
  <<
    { \stemDown c''16\> <g'' b''> <a'' c'''> <g'' b''> <a'' c'''> <g'' b''> <f'' a''> <e'' g''> c'' <e'' g''> <f'' a''> <e'' g''> <f'' a''> <e'' g''> <f'' a''> <e'' g''>\! }
    \new Voice { \voiceOne c''8 s8 s4 c''2 }
  >> | % m.46

  % Page 6, System 3 (m.47-49)
  <<
    { \stemDown a'16_\markup { \italic "cresc." } <d'' f''> <e'' g''> <d'' f''> <e'' g''> <d'' f''> <e'' g''> <d'' f''> f' <b' d''> <c'' e''> <b' d''> <c'' e''> <b' d''> <c'' e''> <b' d''> }
    \new Voice { \voiceOne a'2 f'2 }
  >> | % m.47
  \stemNeutral
  <e' c''>16\f( <g' d''> <e' c''> <g' d''> <b' d''> <c'' e''> <b' d''> <c'' e''> <d'' f''> <e'' g''> <d'' f''> <e'' g''> <c'' e''>) <g'' e'''>( <e'' c'''> <g'' e'''>) | % m.48
  <f'' d'''>16( <e'' c'''>) <e'' c'''>( <d'' b''>) <d'' b''>( <c'' a''>) <c'' a''>( <b' g''>) <b' g''>( <a' f''>) <a' f''>( <g' e''>) <g' e''>( <f' d''>) <f' d''>( <e' c''>) | % m.49

  % Page 6, System 4 (m.50-52)
  <e' c''>16( <g' d''> <e' c''> <g' d''> <b' d''> <c'' e''> <b' d''> <c'' e''> <d'' f''> <e'' g''> <d'' f''> <e'' g''> <c'' e''>) <g'' e'''>( <e'' c'''> <g'' e'''>) | % m.50
  <f'' d'''>16( <e'' c'''>) <e'' c'''>( <d'' b''>) <d'' b''>( <c'' a''>) <c'' a''>( <b' g''>) <b' g''>( <a' f''>) <a' f''>( <g' e''>) <g' e''>( <f' d''>) <f' d''>( <e' c''>) | % m.51
  <e' c''>8_\markup { \italic "rinf." } <e''' g'''>16( <d''' f'''>) <d''' f'''>( <c''' e'''>) <c''' e'''>( <b'' d'''>) <b'' d'''>(\> <a'' c'''>) <a'' c'''>( <g'' b''>) <g'' b''>( <f'' a''>) <f'' a''>( <e'' g''>)\! | % m.52

  % Page 6, System 5 (m.53-55)
  <f'' a''>16\p <e'' g''> <f'' a''> <e'' g''> <d'' f''> <c'' e''> <d'' f''> <c'' e''> <e'' g''> <d'' f''> <e'' g''> <d'' f''> <c'' e''> <b' d''> <c'' e''> <b' d''> | % m.53
  <c'' e''>8_\markup { \italic "rinf." } <e''' g'''>16( <d''' f'''>) <d''' f'''>( <c''' e'''>) <c''' e'''>( <b'' d'''>) <b'' d'''>(\> <a'' c'''>) <a'' c'''>( <g'' b''>) <g'' b''>( <f'' a''>) <f'' a''>( <e'' g''>)\! | % m.54
  <f'' a''>16( <e'' g''>) <e'' c'''> <g'' b''> <f'' a''> <e'' g''> <d'' f''> <c'' e''> <b' d''> <a' c''> <g' b'> <f' a'> <e' g'> <d' f'> <c' e'> <b d'> | % m.55

  % Page 6, System 6 (m.56-59)
  <e c'>16\ff <g e'> <e c'> <g e'> <g e'> <c' g'> <g e'> <c' g'> <e' c''> <g' e''> <e' c''> <g' e''> <c'' g''> <e'' c'''> <c'' g''> <e'' c'''> | % m.56
  <g'' e'''>16 <c''' g'''> <g'' e'''> <c''' g'''> \ottava #1 <c''' g'''> <e''' c''''> <c''' g'''> <e''' c''''> <g''' e''''> <c'''' g''''> <g''' e''''> <c'''' g''''> <e''' c''''> <g''' e''''> <e''' c''''> <g''' e''''> | % m.57
  <c''' e''' g''' c''''>4 \ottava #0 r4 <c'' e'' g'' c'''>4 r4 | % m.58
  <c' e' g' c''>4 r4 r2 \bar "|." | % m.59
}

lower = {
  \clef bass
  \key c \major
  \time 4/4

  % Page 3, System 5 (m.1-2)
  c8 r8 c'8 r8 d8 r8 c'8 r8 | % m.1
  e8 r8 c'8 r8 c8 r8 c'8 r8 | % m.2

  % Page 3, System 6 (m.3-5)
  g,8 r8 g8 r8 a,8 r8 g8 r8 | % m.3
  <g, g>8 r8 <c g>8 r8 <g, g>8 r8 r4 | % m.4
  c8 r8 c'8 r8 d8 r8 c'8 r8 | % m.5

  % Page 4, System 1 (m.6-8)
  e8 r8 c'8 r8 c8 r8 c'8 r8 | % m.6
  f,8 r8 f8 r8 g,8 r8 f8 r8 | % m.7
  g,8 r8 <g,, g,>8 r8 <c, c>8 r8 r4 | % m.8

  % Page 4, System 2 (m.9-11)
  << { <g d'>2 <fis d'>2 } \\ { g4 d4 fis4 d4 } >> | % m.9
  << { <c' d'>2 <b d'>2 } \\ { c'4 d4 b4 d4 } >> | % m.10
  <g, g>8 r8 <e, e>8 r8 <c a>8 r8 <d, d>8 r8 | % m.11

  % Page 4, System 3 (m.12-14)
  <d d'>8 r8 <d, d>8 r8 <g, g>2-> | % m.12
  <g d'>8 r8 d8 r8 <fis d'>8 r8 d8 r8 | % m.13
  << { c'2 b2 } \\ { d2 g,2 } \\ { \voiceThree c'4 d4 b4 g4 } >> | % m.14

  % Page 4, System 4 (m.15-16)
  <c, c>8 r8 <c c'>8 r8 <d, d>8 r8 <d d'>8 r8 | % m.15
  d,8 r8 d8 r8 g,8 r8 r4 | % m.16

  % Page 4, System 5 (m.17-19)
  <c, c>8 r8 c'8 r8 <f, f>8 r8 c'8 r8 | % m.17
  <e, e>8 r8 c'8 r8 <c, c>8 r8 c'8 r8 | % m.18
  <g,, g,>8 r8 g8 r8 <a,, a,>8 r8 g8 r8 | % m.19

  % Page 4, System 6 (m.20-22)
  <g,, g,>8 r8 <c, c>8 r8 <g,, g,>8 r8 r4 | % m.20
  <c, c>8 r8 <c c'>8 r8 <f, f>8 r8 <c c'>8 r8 | % m.21
  <e, e>8 r8 <c c'>8 r8 <c, c>8 r8 <c c'>8 r8 | % m.22

  % Page 5, System 1 (m.23-25)
  <f, f>8 r8 <f a d'>8 r8 <g, g>8 r8 <g c' e'>8 r8 | % m.23
  <g,, g,>8 r8 <g, d f>8 r8 <c e>8 r8 r4 | % m.24
  << { a4 e4 gis4 e4 } \\ { a,2 gis,2 } >> | % m.25

  % Page 5, System 2 (m.26-28)
  << { a4 e4 e4 e4 } \\ { a,2 e,2 } >> | % m.26
  << { e1 } \\ { gis,4 e,4 a,4 c4 } >> | % m.27
  f4 <e, e>4 <a, e>2 | % m.28

  % Page 5, System 3 (m.29-31)
  << { a4 e4 gis4 e4 } \\ { a,2 gis,2 } >> | % m.29
  << { a4 e4 e4 e4 } \\ { a,2 e,2 } >> | % m.30
  << { e1 } \\ { gis,4 e,4 a,4 c4 } >> | % m.31

  % Page 5, System 4 (m.32-34)
  f4 <e, e>4 <a, c a>4 r4 | % m.32
  <d, d>8 r8 <d a c'>8 r8 <g, g>8 r8 <g b d'>8 r8 | % m.33
  <fis, fis>8 r8 <d a d'>8 r8 <g, g>8 r8 <d g b>8 r8 | % m.34

  % Page 5, System 5 (m.35-37)
  <c, c>8 r8 <c g c'>8 r8 <d, d>8 r8 <d g b>8 r8 | % m.35
  <d, d>8 r8 <d fis a>8 r8 <g, g>8 r8 g8 r8 | % m.36
  << { c'4 d4 b4 d4 } \\ { d2 b,2 } >> | % m.37

  % Page 5, System 6 (m.38-40)
  << { gis4 d4 a4 d4 } \\ { gis,2 a,2 } >> | % m.38
  <b,, b,>8 r8 <b, d g>8 r8 <c, c>8 r8 <c e a>8 r8 | % m.39
  <d, d>8 r8 <d, d>8 r8 <g, b, g>8 r8 r4 | % m.40

  % Page 6, System 1 (m.41-43)
  c8 r8 c'8 r8 d8 r8 c'8 r8 | % m.41
  e8 r8 c'8 r8 c8 r8 c'8 r8 | % m.42
  g,8 r8 g8 r8 a,8 r8 g8 r8 | % m.43

  % Page 6, System 2 (m.44-46)
  <g, g>8 r8 <c g>8 r8 <g, g>8 r8 r4 | % m.44
  c8 r8 c'8 r8 d8 r8 c'8 r8 | % m.45
  e8 r8 c'8 r8 c8 r8 c'8 r8 | % m.46

  % Page 6, System 3 (m.47-49)
  f,8 r8 f8 r8 g,8 r8 f8 r8 | % m.47
  <c c'>4( g4 e4 c4) | % m.48
  <g, g>8 r8 <g g'>8 r8 <g, g>8 r8 <g, g>8 r8 | % m.49

  % Page 6, System 4 (m.50-52)
  <c c'>4( g4 e4 c4) | % m.50
  <g, g>8 r8 <g g'>8 r8 <g, g>8 r8 <g, g>8 r8 | % m.51
  <c, c>8 r8 <e g c'>8 r8 <g, g>8 r8 <g c' e'>8 r8 | % m.52

  % Page 6, System 5 (m.53-55)
  <g, g>8 r8 <g c' e'>8 r8 <g, g>8 r8 <g b d'>8 r8 | % m.53
  <c, c>8 r8 <e g c'>8 r8 <g, g>8 r8 <g c' e'>8 r8 | % m.54
  <g, g>8 r8 <g c' e'>8 r8 <g,, g,>8 r8 <g, d f>8 r8 | % m.55

  % Page 6, System 6 (m.56-59)
  <c, c>8 r8 <g,, g,>8 r8 <c, c>8 r8 <g, c e g>8 r8 | % m.56
  <c e g c'>8 r8 <g c' e' g'>8 r8 <c e g c'>8 r8 <g, c e g>8 r8 | % m.57
  <c, e, g, c>4 r4 <c e g c'>4 r4 | % m.58
  <c, e, g, c>4 r4 r2 \bar "|." | % m.59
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
    \tempo 4 = 138
  }
}
