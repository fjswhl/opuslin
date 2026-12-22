\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 30"
  subtitle = "To acquire a firm Touch"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key f \major
  \time 2/4
  \tempo "Vivace." 4 = 126

  % Page 1 (p. 50), System 1 (m. 1-4)
  r8 \ottava #1 <a''' c''''>32(\p <g''' bes'''>) r16 <g''' bes'''>32( <f''' a'''>) r16 <f''' a'''>32( <e''' g'''>) r16 | % m.1
  <e''' g'''>32( <d''' f'''>) r16 <d''' f'''>32( <c''' e'''>) r16 <c''' e'''>32( <bes'' d'''>) r16 <bes'' d'''>32( <a'' c'''>) r16 | % m.2
  \ottava #0
  <a'' c'''>32( <g'' bes''>) r16 <g'' bes''>32( <f'' a''>) r16 <f'' a''>32( <e'' g''>) r16 <e'' g''>32( <d'' f''>) r16 | % m.3
  <d'' f''>32( <c'' e''>) r16 <c'' e''>32( <bes' d''>) r16 <bes' d''>32( <a' c''>) r16 <a' c''>32( <g' bes'>) r16 | % m.4

  % System 2 (m. 5-8)
  <a' c''>32( <g' bes'>) r16 <a' c''>32( <g' bes'>) r16 <a'' c'''>32( <g'' bes''>) r16 <a'' c'''>32( <g'' bes''>) r16 | % m.5
  <g'' bes''>32( <f'' a''>) r16 <g'' bes''>32( <f'' a''>) r16 \ottava #1 <g''' bes'''>32( <f''' a'''>) r16 <g''' bes'''>32( <f''' a'''>) r16 | % m.6
  <f''' a'''>32(_\markup { \italic "cresc." } <e''' g'''>) r16 <e''' g'''>32( <d''' f'''>) r16 <d''' f'''>32( <c''' e'''>) r16 <e''' g'''>32( <d''' f'''>) r16 | % m.7
  <f''' a'''>32(\< <e''' g'''>) r16 <f''' a'''>32( <e''' g'''>) r16 <g''' bes'''>32( <f''' a'''>) r16 <a''' c''''>32( <g''' bes'''>) r16\! | % m.8

  % System 3 (m. 9-12)
  <a''' c''''>32(\f <g''' bes'''>) r16 <a''' c''''>32( <g''' bes'''>) r16 <g''' bes'''>32(_\markup { \italic "dimin." } <f''' a'''>) r16 <f''' a'''>32( <e''' g'''>) r16 | % m.9
  <e''' g'''>32( <d''' f'''>) r16 <d''' f'''>32( <c''' e'''>) r16 <c''' e'''>32( <bes'' d'''>) r16 <bes'' d'''>32( <a'' c'''>) r16 | % m.10
  \ottava #0
  <a'' c'''>32( <g'' bes''>) r16 <g'' bes''>32( <f'' a''>) r16 <f'' a''>32( <e'' g''>) r16 <e'' g''>32( <d'' f''>) r16 | % m.11
  <d'' f''>32( <c'' e''>) r16 <c'' e''>32( <bes' d''>) r16 <bes' d''>32( <a' c''>) r16 <a' c''>32( <g' bes'>) r16 | % m.12

  % System 4 (m. 13-16)
  <a' c''>32(\p <g' bes'>) r16 <a' c''>32( <g' bes'>) r16 <a'' c'''>32( <g'' bes''>) r16 <a'' c'''>32( <g'' bes''>) r16 | % m.13
  <g'' bes''>32( <f'' a''>) r16 <g'' bes''>32( <f'' a''>) r16 \ottava #1 <g''' bes'''>32( <f''' a'''>) r16 <g''' bes'''>32( <f''' a'''>) r16 | % m.14
  <bes'' g'''>32( <a'' f'''>) r16 <bes'' g'''>32( <a'' f'''>) r16 \ottava #0 <g'' d'''>32( <f'' c'''>) r16 <g'' d'''>32( <f'' c'''>) r16 | % m.15
  <d'' bes''>32( <c'' a''>) r16 <d'' bes''>32( <c'' a''>) r16 <bes' g''>32( <a' f''>) r16 <bes' g''>32( <a' f''>) r16 | % m.16

  % System 5 (m. 17-20)
  <dis'' fis''>32(_\markup { \italic "dolce." } <e'' g''>) r16 <dis'' fis''>32( <e'' g''>) r16 \ottava #1 <dis''' fis'''>32( <e''' g'''>) r16 <dis''' fis'''>32( <e''' g'''>) r16 | % m.17
  <c''' e'''>32( c''''32) r16 <a''' c''''>32( <g''' b'''!>) r16 <g''' b'''>32( <f''' a'''>) r16 <f''' a'''>32( <e''' g'''>) r16 | % m.18
  <e''' g'''>32( <d''' f'''>) r16 <cis''' e'''>32( <d''' f'''>) r16 <cis'''' e''''>32( <d'''' f''''>) r16 <cis'''' e''''>32( <d'''' f''''>) r16 | % m.19
  \ottava #0
  <cis''' e'''>32( <d''' f'''>) r16 <cis''' e'''>32( <d''' f'''>) r16 <cis'' e''>32( <d'' f''>) r16 <cis'' e''>32( <d'' f''>) r16 | % m.20

  % Page 2 (p. 51), System 1 (m. 21-23)
  <ais' cis''>32( <b'! d''>) r16 <ais' cis''>32( <b' d''>) r16 <ais'' cis'''>32( <b''! d'''>) r16 <ais'' cis'''>32( <b'' d'''>) r16 | % m.21
  \ottava #1
  <b''! d'''>32( b'''!32) r16 <g''' b'''>32( <f''' a'''>) r16 <f''' a'''>32( <e''' g'''>) r16 <e''' g'''>32( <d''' f'''>) r16 | % m.22
  <d''' f'''>32( <c''' e'''>) r16 <b''! d'''>32( <c''' e'''>) r16 <dis''' fis'''>32( <e''' g'''>) r16 <dis''' fis'''>32( <e''' g'''>) r16 | % m.23
  \ottava #0

  % System 2 (m. 24-27)
  <b''! dis'''>32( <c''' e'''>) r16 <b'' dis'''>32( <c''' e'''>) r16 <dis'' fis''>32( <e'' g''>) r16 <dis'' fis''>32( <e'' g''>) r16 | % m.24
  <c'' e''>32(\< <a' d''!>) r16 <c'' e''>32( <a' d''>) r16 \ottava #1 <b''! e'''>32( <g'' d'''>) r16 <b'' e'''>32( <g'' d'''>) r16 | % m.25
  <e''' a'''>32(\> <c''' g'''>) r16 <e''' a'''>32( <c''' g'''>) r16 \ottava #0 <c'' f''>32( <g' e''>) r16 <c'' f''>32( <g' e''>) r16\! | % m.26
  <c'' e''>32(\< <a' d''>) r16 <c'' e''>32( <a' d''>) r16 <b''! e'''>32( <g'' d'''>) r16 <b'' e'''>32( <g'' d'''>) r16 | % m.27

  % System 3 (m. 28-30)
  \ottava #1 <e''' a'''>32(\> <c''' g'''>) r16 <e''' a'''>32( <c''' g'''>) r16 \ottava #0 <c'' f''>32( <g' e''>) r16 <c'' f''>32( <g' e''>) r16\! | % m.28
  \ottava #1 <es''' d''''>32(_\markup { \italic "poco cresc." } <fis''' c''''>) r16 <es''' d''''>32( <fis''' c''''>) r16 <c''' g'''>32( <es''' fis'''>) r16 <c''' g'''>32( <es''' fis'''>) r16 | % m.29
  <c''' a'''!>32( <e'''! g'''>) r16 <c''' a'''>32( <e''' g'''>) r16 \ottava #0 <d'' c'''>32( <f'' b''!>) r16 <d'' c'''>32( <f'' b''>) r16 | % m.30

  % System 4 (m. 31-34)
  <c'' c'''>8-!\noBeam\fp <f'' a''>32( <e'' g''>) r16 <e'' g''>32( <d'' f''>) r16 <d'' f''>32( <c'' e''>) r16 | % m.31
  <c'' e''>32( <b'! d''>) r16 <g'' b''!>32( <f'' a''>) r16 <f'' a''>32( <e'' g''>) r16 <e'' g''>32( <d'' f''>) r16 | % m.32
  <d'' f''>32(\< <c'' e''>) r16 <b''! d'''>32( <a'' c'''>) r16 <a'' c'''>32(\> <g'' b''>) r16 <g'' b''>32( <f'' a''>) r16\! | % m.33
  <f'' a''>32( <e'' g''>) r16 <e'' g''>32( <d'' f''>) r16 <f'' a''>32( <e'' g''>) r16 <c'' e''>32( <b'! d''>) r16 | % m.34

  % System 5 (m. 35-38)
  <d'' f''>32(_\markup { \italic "cresc." } <c'' e''>) r16 <f'' a''>32( <e'' g''>) r16 <e'' g''>32( <d'' f''>) r16 <d'' f''>32( <c'' e''>) r16 | % m.35
  <c'' e''>32( <b'! d''>) r16 <g'' b''!>32( <f'' a''>) r16 <f'' a''>32( <e'' g''>) r16 <e'' g''>32( <d'' f''>) r16 | % m.36
  <d'' f''>32(\f <c'' e''>) r16 <d''' f'''>32( <c''' e'''>) r16 <b''! d'''>32( <a'' c'''>) r16 <a'' c'''>32( <g'' b''>) r16 | % m.37
  <f'' a''>32( <e'' g''>) r16 <e'' g''>32( <d'' f''>) r16 <f'' a''>32( <e'' g''>) r16 <c'' e''>32( <b'! d''>) r16 | % m.38

  % System 6 (m. 39-42)
  e''32(\f c''32) r16 c''32( c'''32) r16 \ottava #1 c'''32( c''''32) r16 c''''32( c'''32) r16 | % m.39
  c'''32( c''32) r16 c''32( c'''32) r16 c'''32( c''''32) r16 c''''32( c'''32) r16 | % m.40
  c'''32( c''32) r16 c''32( c'''32) r16 c'''32( c''''32) r16 c''''32( c'''32) r16 | % m.41
  c'''32( c''32) r16 c''32( c'''32) r16 c'''32( c''''32) r16 c''''32( c'''32) r16 | % m.42

  % Page 3 (p. 52), System 1 (m. 43-45)
  c'''32( c''32) r16 c''32( c'''32) r16 c'''32( c''''32) r16 c''''32( c'''32) r16 | % m.43
  c'''32( c''32) r16 c''32( c'''32) r16 c'''32( c''''32) r16 c''''32( c'''32) r16 | % m.44
  c'''32(_\markup { \italic "dim." } c''32) r16 c''32( c'''32) r16 c'''32( c''''32) r16 c''''32( c'''32) r16 | % m.45

  % System 2 (m. 46-49)
  c'''32( c''32) r16 c''32( c'''32) r16 c'''32( c''''32) r16 c''''32( c'''32) r16 | % m.46
  c'''32(\p c''''32) r16 c''''32( bes'''32) r16 bes'''32( a'''32) r16 a'''32( g'''32) r16 | % m.47
  g'''32( f'''32) r16 f'''32( e'''32) r16 e'''32( d'''32) r16 d'''32( c'''32) r16 | % m.48
  c'''32( bes''32) r16 bes''32( a''32) r16 a''32( g''32) r16 dis'''32( e'''32) r16 | % m.49

  % System 3 (m. 50-52)
  f'''32( fis'''32) r16 g'''32( a'''32) r16 a'''32( bes'''32) r16 bes'''32( b'''!32) r16 | % m.50
  b'''!32(_\markup { \italic "dolce." } c''''32) r16 <a''' c''''>32( <g''' bes'''!>) r16 <g''' bes'''>32( <f''' a'''>) r16 <f''' a'''>32( <e''' g'''>) r16 | % m.51
  <e''' g'''>32( <d''' f'''>) r16 <d''' f'''>32( <c''' e'''>) r16 <c''' e'''>32( <bes'' d'''>) r16 <bes'' d'''>32( <a'' c'''>) r16 | % m.52
  \ottava #0

  % System 4 (m. 53-56)
  <a'' c'''>32( <g'' bes''>) r16 <g'' bes''>32( <f'' a''>) r16 <f'' a''>32( <e'' g''>) r16 <e'' g''>32( <d'' f''>) r16 | % m.53
  <d'' f''>32( <c'' e''>) r16 <c'' e''>32( <bes' d''>) r16 <bes' d''>32( <a' c''>) r16 <a' c''>32( <g' bes'>) r16 | % m.54
  <a' c''>32( <g' bes'>) r16 <a' c''>32( <g' bes'>) r16 <a'' c'''>32( <g'' bes''>) r16 <a'' c'''>32( <g'' bes''>) r16 | % m.55
  <g'' bes''>32( <f'' a''>) r16 <g'' bes''>32( <f'' a''>) r16 \ottava #1 <g''' bes'''>32( <f''' a'''>) r16 <g''' bes'''>32( <f''' a'''>) r16 | % m.56

  % System 5 (m. 57-60)
  <f''' a'''>32(_\markup { \italic "cresc." } <e''' g'''>) r16 <e''' g'''>32( <d''' f'''>) r16 <d''' f'''>32( <c''' e'''>) r16 <e''' g'''>32( <d''' f'''>) r16 | % m.57
  <f''' a'''>32(\< <e''' g'''>) r16 <f''' a'''>32( <e''' g'''>) r16 <g''' bes'''>32( <f''' a'''>) r16 <a''' c''''>32( <g''' bes'''>) r16\! | % m.58
  <a''' c''''>32(\f <g''' bes'''>) r16 <a''' c''''>32( <g''' bes'''>) r16 <g''' bes'''>32(_\markup { \italic "dimin." } <f''' a'''>) r16 <f''' a'''>32( <e''' g'''>) r16 | % m.59
  <e''' g'''>32( <d''' f'''>) r16 <d''' f'''>32( <c''' e'''>) r16 <c''' e'''>32( <bes'' d'''>) r16 <bes'' d'''>32( <a'' c'''>) r16 | % m.60
  \ottava #0

  % System 6 (m. 61-64)
  <a'' c'''>32( <g'' bes''>) r16 <g'' bes''>32( <f'' a''>) r16 <f'' a''>32( <e'' g''>) r16 <e'' g''>32( <d'' f''>) r16 | % m.61
  <d'' f''>32( <c'' e''>) r16 <c'' e''>32( <bes' d''>) r16 <bes' d''>32( <a' c''>) r16 <a' c''>32( <g' bes'>) r16 | % m.62
  <a' c''>32(\p <g' bes'>) r16 <a' c''>32( <g' bes'>) r16 <a'' c'''>32( <g'' bes''>) r16 <a'' c'''>32( <g'' bes''>) r16 | % m.63
  <g'' bes''>32( <f'' a''>) r16 <g'' bes''>32( <f'' a''>) r16 <g''' bes'''>32( <f''' a'''>) r16 <g''' bes'''>32( <f''' a'''>) r16 | % m.64

  % Page 4 (p. 53), System 1 (m. 65-68)
  <a'' g'''>32(\p <c''' f'''>) r16 <f'' d'''>32( <a'' c'''>) r16 <f'' d'''>32( <a'' c'''>) r16 <e' c''>32( <g' bes'>) r16 | % m.65
  <g' d''>32( <bes' c''>) r16 <g'' d'''>32( <bes'' c'''>) r16 <g'' d'''>32( <bes'' c'''>) r16 <g'' f'''>32( <bes'' e'''>) r16 | % m.66
  <a'' g'''>32( <c''' f'''>) r16 <f'' d'''>32( <a'' c'''>) r16 <f'' d'''>32( <a'' c'''>) r16 <e' c''>32( <g' bes'>) r16 | % m.67
  <g' d''>32( <bes' c''>) r16 <g'' d'''>32( <bes'' c'''>) r16 <g'' d'''>32( <bes'' c'''>) r16 <g'' f'''>32( <bes'' e'''>) r16 | % m.68

  % System 2 (m. 69-72)
  <a'' g'''>32( <c''' f'''>) r16 <a'' g'''>32( <c''' f'''>) r16 <g'' f'''>32(_\markup { \italic "cresc." } <cis''' e'''>) r16 <g'' f'''>32( <cis''' e'''>) r16 | % m.69
  <f'' e'''>32( <bes'' d'''>) r16 <f'' e'''>32( <bes'' d'''>) r16 <es'' d'''>32( <a'' c'''>) r16 <es'' d'''>32( <a'' c'''>) r16 | % m.70
  <d'' c'''>32( <g'' bes''>) r16 \ottava #1 <d''' c''''>32(_\markup { \italic "dimin." } <g''' bes'''>) r16 <d''' c''''>32( <g''' bes'''>) r16 <bes'' a'''>32( <d''' g'''>) r16 | % m.71
  <c''' bes'''>32( <f''' a'''>) r16 <a'' g'''>32( <c''' f'''>) r16 <bes'' a'''>32( <e''' g'''>) r16 <g'' f'''>32( <bes'' e'''>) r16 | % m.72

  % System 3 (m. 73-76)
  <a'' g'''>32(\p <c''' f'''>) r16 \ottava #0 <f'' d'''>32( <a'' c'''>) r16 <f'' d'''>32( <a'' c'''>) r16 <e' c''>32( <g' bes'>) r16 | % m.73
  <g' d''>32( <bes' c''>) r16 <g'' d'''>32( <bes'' c'''>) r16 <g'' d'''>32( <bes'' c'''>) r16 <g'' f'''>32( <bes'' e'''>) r16 | % m.74
  <a'' g'''>32( <c''' f'''>) r16 <f'' d'''>32( <a'' c'''>) r16 <f'' d'''>32( <a'' c'''>) r16 <e' c''>32( <g' bes'>) r16 | % m.75
  <g' d''>32( <bes' c''>) r16 <g'' d'''>32( <bes'' c'''>) r16 <g'' d'''>32( <bes'' c'''>) r16 <g'' f'''>32( <bes'' e'''>) r16 | % m.76

  % System 4 (m. 77-80)
  <a'' g'''>32( <c''' f'''>) r16 <a'' g'''>32( <c''' f'''>) r16 <g'' f'''>32(_\markup { \italic "cresc." } <cis''' e'''>) r16 <g'' f'''>32( <cis''' e'''>) r16 | % m.77
  <f'' e'''>32( <bes'' d'''>) r16 <f'' e'''>32( <bes'' d'''>) r16 <es'' d'''>32( <a'' c'''>) r16 <es'' d'''>32( <a'' c'''>) r16 | % m.78
  <d'' c'''>32( <g'' bes''>) r16 \ottava #1 <d''' c''''>32(_\markup { \italic "dimin." } <g''' bes'''>) r16 <d''' c''''>32( <g''' bes'''>) r16 <bes'' a'''>32( <d''' g'''>) r16 | % m.79
  <c''' bes'''>32( <f''' a'''>) r16 <a'' g'''>32( <c''' f'''>) r16 <bes'' a'''>32( <e''' g'''>) r16 <g'' f'''>32( <bes'' e'''>) r16 | % m.80

  % System 5 (m. 81-84)
  <a'' g'''>32( <c''' f'''>) r16 <a''' c''''>32( <g''' bes'''>) r16 <g''' bes'''>32( <f''' a'''>) r16 <f''' a'''>32( <e''' g'''>) r16 | % m.81
  <d''' f'''>32(_\markup { \italic "cresc." } <c''' e'''>) r16 <c''' e'''>32( <bes'' d'''>) r16 <bes'' d'''>32( <a'' c'''>) r16 <a'' c'''>32( <g'' bes''>) r16 | % m.82
  \ottava #0
  <a'' c'''>32( <g'' bes''>) r16 <a'' c'''>32( <g'' bes''>) r16 <g'' bes''>32( <f'' a''>) r16 <f'' a''>32( <e'' g''>) r16 | % m.83
  <d'' f''>32( <c'' e''>) r16 <c'' e''>32( <bes' d''>) r16 <bes' d''>32( <a' c''>) r16 <a' c''>32( <g' bes'>) r16 | % m.84

  % System 6 (m. 85-89)
  <g' bes'>32(\ff <f' a'>) r16 <a c'>32( f'32) r16 <c' f'>32( a'32) r16 <f' a'>32( c''32) r16 | % m.85
  <a' c''>32( f''32) r16 <c'' f''>32( a''32) r16 <f'' a''>32( c'''32) r16 <a'' c'''>32( f'''32) r16 | % m.86
  \ottava #1
  <c''' f'''>32( a'''32) r16 <a'' c'''>32( f'''32) r16 <c''' f'''>32( a'''32) r16 <f''' a'''>32( c''''32) r16 | % m.87
  <f''' a''' c'''' f''''>8-! r8 <f'' a'' c''' f'''>8 r8 | % m.88
  \ottava #0
  <f a c' f'>2\fermata \bar "|." | % m.89
}

lower = {
  \clef bass
  \key f \major
  \time 2/4

  % Page 1 (p. 50), System 1 (m. 1-4)
  <f, f>8 r8 <f c' f'>8 r8 | % m.1
  <c bes>8 r8 <g c' e'>8 r8 | % m.2
  <f, f>8 r8 <f c'>8 r8 | % m.3
  <f f'>8 r8 <f c'>8 r8 | % m.4

  % System 2 (m. 5-8)
  <e, e>8 r8 <e c'>8 r8 | % m.5
  <f, f>8 r8 <f c'>8 r8 | % m.6
  <c, c>8 r8 <c g c'>8 r8 | % m.7
  R2 | % m.8

  % System 3 (m. 9-12)
  <f, f>8 r8 <f c' f'>8 r8 | % m.9
  <c bes>8 r8 <g c' e'>8 r8 | % m.10
  <f, f>8 r8 <f c'>8 r8 | % m.11
  <f f'>8 r8 <g,, g,>8 r8 | % m.12

  % System 4 (m. 13-16)
  <c, c>8 r8 <g bes c' e'>8 r8 | % m.13
  <c, c>8 r8 <c g bes c'>8 r8 | % m.14
  <f, f>8 r8 <f c' f'>8 r8 | % m.15
  f,8 r8 <f a>8 r8 | % m.16

  % System 5 (m. 17-20)
  <c, c>8 r8 g8 r8 | % m.17
  <c' e'>8 r8 g8 r8 | % m.18
  <g,, g,>8 r8 g8 r8 | % m.19
  <b! d' f'>8 r8 g8 r8 | % m.20

  % Page 2 (p. 51), System 1 (m. 21-23)
  <g,, g,>8 r8 g8 r8 | % m.21
  <b! d' f'>8 r8 g8 r8 | % m.22
  <c, c>8 r8 g8 r8 | % m.23

  % System 2 (m. 24-27)
  <c' e'>8 r8 g8 r8 | % m.24
  <fis, fis>4( <f,! f!>4 | % m.25
  <e, e>4 <c, c>4) | % m.26
  <fis, fis>4( <f,! f!>4 | % m.27

  % System 3 (m. 28-30)
  <e, e>4 <c, c>4) | % m.28
  <a,, a,>4( <as,, as,>4 | % m.29
  <g,, g,>4 <g, g>4) | % m.30

  % System 4 (m. 31-34)
  <c, c>8 r8 <g c' g'>8 r8 | % m.31
  <g,, g,>8 r8 <g b! g'>8 r8 | % m.32
  <c, c>8 r8 <f, f>8 r8 | % m.33
  <g, g>8 r8 <g,, g,>8 r8 | % m.34

  % System 5 (m. 35-38)
  <c, c>8 r8 <g c' g'>8 r8 | % m.35
  <g,, g,>8 r8 <g b! d' g'>8 r8 | % m.36
  <c, c>8 r8 <f, c f a>8\arpeggio r8 | % m.37
  <g, c e g>8\arpeggio r8 <g,, g,>8 r8 | % m.38

  % System 6 (m. 39-42)
  <c, e, g, c>8\arpeggio r8 <e g c'>4( | % m.39
  <f a d'>4 <fis a dis'>4 | % m.40
  <g bes! e'>4) \clef treble <bes c' e'>4( | % m.41
  <a c' f'>4 <a c' es' fis'>4) | % m.42

  % Page 3 (p. 52), System 1 (m. 43-45)
  <bes c' e'! g'>4 <fis c' es' a'>4\arpeggio | % m.43
  <g c' e'! bes'>4\arpeggio <fis c' es' a'>4\arpeggio | % m.44
  <g c' e'! bes'>4\arpeggio <fis c' es' a'>4\arpeggio | % m.45

  % System 2 (m. 46-49)
  <g c' e'! bes'>4\arpeggio <fis c' es' a'>4\arpeggio | % m.46
  <g c' e'! bes'>4\arpeggio r4 \clef bass | % m.47
  <c g bes e'>8\arpeggio r8 r4 | % m.48
  R2 | % m.49

  % System 3 (m. 50-52)
  R2 | % m.50
  <f, f>8 r8 <f c' f'>8 r8 | % m.51
  <c bes>8 r8 <g c' e'>8 r8 | % m.52

  % System 4 (m. 53-56)
  <f, f>8 r8 <f c'>8 r8 | % m.53
  <f f'>8 r8 <f c'>8 r8 | % m.54
  <e, e>8 r8 <e c'>8 r8 | % m.55
  <f, f>8 r8 <f c'>8 r8 | % m.56

  % System 5 (m. 57-60)
  <c, c>8 r8 <c g c'>8 r8 | % m.57
  R2 | % m.58
  <f, f>8 r8 <f c' f'>8 r8 | % m.59
  <c bes>8 r8 <g c' e'>8 r8 | % m.60

  % System 6 (m. 61-64)
  <f, f>8 r8 <f c'>8 r8 | % m.61
  <f f'>8 r8 <g,, g,>8 r8 | % m.62
  <c, c>8 r8 <g bes c' e'>8 r8 | % m.63
  <c, c>8 r8 <c g bes c'>8 r8 | % m.64

  % Page 4 (p. 53), System 1 (m. 65-68)
  <f, f>4( <c, c>4 | % m.65
  <e, e>4 <c, c>4) | % m.66
  <f, f>4( <c, c>4 | % m.67
  <e, e>4 <c, c>4) | % m.68

  % System 2 (m. 69-72)
  <f, f>4( <a,, a,>4 | % m.69
  <bes,, bes,>4 <fis,, fis,>4 | % m.70
  <g,, g,>4 <bes,, bes,>4) | % m.71
  <c, c>4( <c c'>4) | % m.72

  % System 3 (m. 73-76)
  <f, f>4( <c, c>4 | % m.73
  <e, e>4 <c, c>4) | % m.74
  <f, f>4( <c, c>4 | % m.75
  <e, e>4 <c, c>4) | % m.76

  % System 4 (m. 77-80)
  <f, f>4( <a,, a,>4 | % m.77
  <bes,, bes,>4 <fis,, fis,>4 | % m.78
  <g,, g,>4 <bes,, bes,>4) | % m.79
  <c, c>4( <c c'>4) | % m.80

  % System 5 (m. 81-84)
  <f, f>8 r8 <c c'>8 r8 | % m.81
  <c, c>8 r8 <e, e>8 r8 | % m.82
  <f, f>8 r8 <c c'>8 r8 | % m.83
  <c, c>8 r8 <e, e>8 r8 | % m.84

  % System 6 (m. 85-89)
  <f, f>2~ | % m.85
  <f, f>8\noBeam f8-![ c8-! a,8-!] | % m.86
  f,8-!\noBeam <f, f>8-![ <c, c>8-! <a,, a,>8-!] | % m.87
  <f,, f,>8-! r8 <f a c' f'>8 r8 | % m.88
  <f,, f,>2\fermata \bar "|." | % m.89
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
    \tempo 4 = 126
  }
}
