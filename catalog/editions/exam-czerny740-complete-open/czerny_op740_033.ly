\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 33"
  subtitle = "Octave Skips, the Hand light"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key aes \major
  \time 6/8
  \tempo "Molto Allegro" 4. = 112
  \partial 8

  % Page 1, System 1 (pickup + m.1-5)
  \ottava #1 <ees''' ees''''>8-.\pp_\markup { \italic "delicatamente." } | % m.0
  <c''' c''''>8-. <aes'' aes'''>8-. <ees'' ees'''>8-. <c'' c'''>8-. <aes' aes''>8-. <ees''' ees''''>8-. | % m.1
  <des''' des''''>8-. <bes'' bes'''>8-. <ees'' ees'''>8-. <des'' des'''>8-. <bes' bes''>8-. <ees''' ees''''>8-. | % m.2
  <bes'' bes'''>8-. <g'' g'''>8-. <ees'' ees'''>8-. <bes' bes''>8-. <g' g''>8-. <ees''' ees''''>8-. | % m.3
  <c''' c''''>8-. <aes'' aes'''>8-. <ees'' ees'''>8-. <c'' c'''>8-. <aes' aes''>8-. <aes'' aes'''>8-. \ottava #0 | % m.4
  <f'' f'''>8-. <des'' des'''>8-. <aes' aes''>8-. <f' f''>8-. <aes' aes''>8-. <f'' f'''>8-. | % m.5

  % Page 1, System 2 (m.6-11)
  <ees'' ees'''>8-. <c'' c'''>8-. <aes' aes''>8-. <ees' ees''>8-. <f'' f'''>8-. <ees'' ees'''>8-. | % m.6
  <des'' des'''>8-. <bes' bes''>8-. <ees'' ees'''>8-. <c'' c'''>8-. <aes' aes''>8-. <ees'' ees'''>8-. | % m.7
  <bes' bes''>8-. <ees'' ees'''>8-. <g'' g'''>8-. \ottava #1 <bes'' bes'''>8-. <f''' f''''>8-. <ees''' ees''''>8-. | % m.8
  <c''' c''''>8-. <aes'' aes'''>8-. <ees'' ees'''>8-. <c'' c'''>8-. <aes' aes''>8-. <ees''' ees''''>8-. | % m.9
  <des''' des''''>8 <bes'' bes'''>8 <ees'' ees'''>8 <des'' des'''>8 <bes' bes''>8 <ees''' ees''''>8 | % m.10
  <bes'' bes'''>8 <g'' g'''>8 <ees'' ees'''>8 <bes' bes''>8 <g' g''>8 <ees''' ees''''>8 | % m.11

  % Page 1, System 3 (m.12-17)
  <c''' c''''>8 <aes'' aes'''>8 <ees'' ees'''>8 <c'' c'''>8 <aes' aes''>8 <aes'' aes'''>8 | % m.12
  <f'' f'''>8 <des'' des'''>8 <aes' aes''>8 <a' a''>8 <c'' c'''>8 <ees'' ees'''>8 | % m.13
  <des'' des'''>8 <f'' f'''>8 <des''' des''''>8 <c''' c''''>8 <f'' f'''>8 <bes'' bes'''>8 | % m.14
  <ees''' ees''''>8 <c''' c''''>8 <aes'' aes'''>8 \ottava #0 <ees'' ees'''>8 <des'' des'''>8 <bes' bes''>8 | % m.15
  <aes' aes''>8 <ees' ees''>8 <c' c''>8 <aes aes'>8 <c' c''>8 <aes aes'>8 | % m.16
  <g g'>8-. <ees ees'>8-. <c' c''>8-. <bes bes'>8-. <g' g''>8-. <ees' ees''>8-. | % m.17

  % Page 1, System 4 (m.18-23)
  <d' d''>8-. <bes bes'>8-. <aes' aes''>8-. <f' f''>8-. <bes' bes''>8-. <aes' aes''>8-. | % m.18
  <aes' aes''>8 <f' f''>8 <d'' d'''>8 <bes' bes''>8 <f'' f'''>8 <d'' d'''>8 | % m.19
  \ottava #1 <ees'' ees'''>8 <bes' bes''>8 <aes'' aes'''>8 <g'' g'''>8 <c''' c''''>8 <bes'' bes'''>8 | % m.20
  <ees''' ees''''>8 <a'' a'''>8 <bes'' bes'''>8 <fis'' fis'''>8 <g'' g'''>8 <d'' d'''>8 \ottava #0 | % m.21
  <ees'' ees'''>8 <b' b''>8 <c'' c'''>8 <g' g''>8 <aes' aes''>8 <f' f''>8 | % m.22
  <bes' bes''>8 <g' g''>8 <g'' g'''>8 <aes'' aes'''>8 <c'' c'''>8 <d'' d'''>8 | % m.23

  % Page 1, System 5 (m.24-29)
  <ees'' ees'''>8-._\markup { \italic "dolce." } <bes'' bes'''>8-. <a'' a'''>8-. <c''' c''''>8-. <bes'' bes'''>8-. <g'' g'''>8-. | % m.24
  <cis'' cis'''>8-. <d'' d'''>8-. <ees'' ees'''>8-. <e'' e'''>8-. <f'' f'''>8-. <bes' bes''>8-. | % m.25
  <bes' bes''>8-. <bes'' bes'''>8-. <a'' a'''>8-. <c''' c''''>8-. <bes'' bes'''>8-. <g'' g'''>8-. | % m.26
  <cis'' cis'''>8-. <d'' d'''>8-. <ees'' ees'''>8-. <e'' e'''>8-. <f'' f'''>8-. <bes' bes''>8-. | % m.27
  <bes' bes''>8-. <fis'' fis'''>8-. <g'' g'''>8-. <d'' d'''>8-._\markup { \italic "cresc." } <ees'' ees'''>8-. <c'' c'''>8-. | % m.28
  <c'' c'''>8-. <g'' g'''>8-. <aes'' aes'''>8-. <e'' e'''>8-. <f'' f'''>8-. <d'' d'''>8-. | % m.29

  % Page 2, System 1 (m.30-35)
  <ees'' ees'''>8-. <a'' a'''>8-. <bes'' bes'''>8-. <fis'' fis'''>8-. <g'' g'''>8-. <ees'' ees'''>8-. | % m.30
  \ottava #1 <c'' c'''>8-.\f <b'' b'''>8-. <c''' c''''>8-. <ees''' ees''''>8-. <d''' d''''>8-. <c''' c''''>8-. | % m.31
  <bes'' bes'''>8-._\markup { \italic "dim." } <c''' c''''>8-. <bes'' bes'''>8-. <g'' g'''>8-. <fis'' fis'''>8-. <g'' g'''>8-. \ottava #0 | % m.32
  <aes'' aes'''>8-. <bes'' bes'''>8-. <aes'' aes'''>8-. <d'' d'''>8-. <c'' c'''>8-. <d'' d'''>8-. | % m.33
  <ees'' ees'''>8-._\markup { \italic "dolce." } <bes'' bes'''>8-. <a'' a'''>8-. <c''' c''''>8-. <bes'' bes'''>8-. <g'' g'''>8-. | % m.34
  <cis'' cis'''>8-. <d'' d'''>8-. <ees'' ees'''>8-. <e'' e'''>8-. <f'' f'''>8-. <bes' bes''>8-. | % m.35

  % Page 2, System 2 (m.36-41)
  <bes' bes''>8-. <bes'' bes'''>8-. <a'' a'''>8-. <c''' c''''>8-. <bes'' bes'''>8-. <g'' g'''>8-. | % m.36
  <cis'' cis'''>8-. <d'' d'''>8-. <ees'' ees'''>8-. <e'' e'''>8-. <f'' f'''>8-. <bes' bes''>8-. | % m.37
  <bes' bes''>8-. <fis'' fis'''>8-. <g'' g'''>8-. <d'' d'''>8-._\markup { \italic "cresc." } <ees'' ees'''>8-. <c'' c'''>8-. | % m.38
  <c'' c'''>8-. <g'' g'''>8-. <aes'' aes'''>8-. <e'' e'''>8-. <f'' f'''>8-. <d'' d'''>8-. | % m.39
  <ees'' ees'''>8-. <a'' a'''>8-. <bes'' bes'''>8-. <fis'' fis'''>8-. <g'' g'''>8-. <ees'' ees'''>8-. | % m.40
  \ottava #1 <c'' c'''>8-.\f <b'' b'''>8-. <c''' c''''>8-. <ees''' ees''''>8-. <d''' d''''>8-. <c''' c''''>8-. | % m.41

  % Page 2, System 3 (m.42-47)
  <bes'' bes'''>8-._\markup { \italic "dim." } <c''' c''''>8-. <bes'' bes'''>8-. <g'' g'''>8-. <fis'' fis'''>8-. <g'' g'''>8-. \ottava #0 | % m.42
  <aes'' aes'''>8-. <bes'' bes'''>8-. <aes'' aes'''>8-. <d'' d'''>8-. <c'' c'''>8-. <d'' d'''>8-. | % m.43
  <ees'' ees'''>8-.\p <ees' ees''>8-. <d' d''>8-. <ees' ees''>8-. <f' f''>8-. <g' g''>8-. | % m.44
  <aes' aes''>8-._\markup { \italic "cresc." } <g' g''>8-. <aes' aes''>8-. <ces'' ces'''>8-. <bes' bes''>8-. <ces'' ces'''>8-. | % m.45
  <bes' bes''>8\f <ees'' ees'''>8 <d'' d'''>8 <ees'' ees'''>8 <f'' f'''>8 <g'' g'''>8 | % m.46
  \ottava #1 <aes'' aes'''>8 <g'' g'''>8 <aes'' aes'''>8 <ces''' ces''''>8 <bes'' bes'''>8 <aes'' aes'''>8 | % m.47

  % Page 2, System 4 (m.48-53)
  <des''' des''''>8\ff <c'''! c''''!>8 <des''' des''''>8 <fes''' fes''''>8 <ees''' ees''''>8 <des''' des''''>8 | % m.48
  <des''' des''''>8\sf <c'''! c''''!>8 <des''' des''''>8 <fes''' fes''''>8 <ees''' ees''''>8 <des''' des''''>8 | % m.49
  <des''' des''''>8 <f'''! f''''!>8 <des''' des''''>8 <ces''' ces''''>8_\markup { \italic "dimin." } <ees''' ees''''>8 <des''' des''''>8 | % m.50
  <c'''! c''''!>8 <ees''' ees''''>8 <des''' des''''>8 <bes'' bes'''>8 <ees''' ees''''>8 <des''' des''''>8 | % m.51
  <c''' c''''>8 <aes'' aes'''>8 <ees'' ees'''>8 <c'' c'''>8 <aes' aes''>8 <ees''' ees''''>8 | % m.52
  <des''' des''''>8 <bes'' bes'''>8 <ees'' ees'''>8 <des'' des'''>8 <bes' bes''>8 <ees''' ees''''>8 | % m.53

  % Page 2, System 5 (m.54-59)
  <bes'' bes'''>8 <g'' g'''>8 <ees'' ees'''>8 <bes' bes''>8 <g' g''>8 <ees''' ees''''>8 | % m.54
  <c''' c''''>8 <aes'' aes'''>8 <ees'' ees'''>8 <c'' c'''>8 <aes' aes''>8 <aes'' aes'''>8 \ottava #0 | % m.55
  <f'' f'''>8 <des'' des'''>8 <aes' aes''>8 <f' f''>8 <aes' aes''>8 <f'' f'''>8 | % m.56
  <ees'' ees'''>8-. <c'' c'''>8-. <aes' aes''>8-. <ees' ees''>8-. <f'' f'''>8-. <ees'' ees'''>8-. | % m.57
  <des'' des'''>8-. <bes' bes''>8-. <ees'' ees'''>8-. <c'' c'''>8-. <aes' aes''>8-. <ees'' ees'''>8-. | % m.58
  <bes' bes''>8-. <ees'' ees'''>8-. <g'' g'''>8-. \ottava #1 <bes'' bes'''>8-. <f''' f''''>8-. <ees''' ees''''>8-. | % m.59

  % Page 2, System 6 (m.60-66)
  <c''' c''''>8-. <aes'' aes'''>8-. <ees'' ees'''>8-. <c'' c'''>8-. <aes' aes''>8-. <ees''' ees''''>8-. | % m.60
  <des''' des''''>8-. <bes'' bes'''>8-. <ees'' ees'''>8-. <des'' des'''>8-. <bes' bes''>8-. <ees''' ees''''>8-. | % m.61
  <bes'' bes'''>8 <g'' g'''>8 <ees'' ees'''>8 <bes' bes''>8 <g' g''>8 <ees''' ees''''>8 | % m.62
  <c''' c''''>8 <aes'' aes'''>8 <ees'' ees'''>8 <c'' c'''>8 <aes' aes''>8 <aes'' aes'''>8 | % m.63
  <f'' f'''>8 <des'' des'''>8 <aes' aes''>8 <a' a''>8 <c'' c'''>8 <ees'' ees'''>8 | % m.64
  <des'' des'''>8 <f'' f'''>8 <des''' des''''>8 <c''' c''''>8 <f'' f'''>8 <bes'' bes'''>8 | % m.65
  <ees''' ees''''>8 <c''' c''''>8 <aes'' aes'''>8 \ottava #0 <ees'' ees'''>8 <des'' des'''>8 <bes' bes''>8 | % m.66

  % Page 3, System 1 (m.67-71)
  <aes' aes''>8-._\markup { \italic "dolce." } <c'' c'''>8-. <ees'' ees'''>8-. \ottava #1 <aes'' aes'''>8-. <c''' c''''>8-. <bes'' bes'''>8-. | % m.67
  <aes'' aes'''>8-._\markup { \italic "stacc." } <g'' g'''>8-. <f'' f'''>8-. <ees'' ees'''>8-. <d'' d'''>8-. <des'' des'''>8-. | % m.68
  <c'' c'''>8-. <ees''' ees''''>8-. <e''' e''''>8-. <f''' f''''>8-. <des''' des''''>8-. <bes'' bes'''>8-. \ottava #0 | % m.69
  <aes'' aes'''>8 <ees''! ees'''!>8 <c'' c'''>8 <ees'' ees'''>8 <des'' des'''>8 <bes' bes''>8 | % m.70
  <aes' aes''>8-. <c'' c'''>8-. <ees'' ees'''>8-. \ottava #1 <aes'' aes'''>8-. <c''' c''''>8-. <bes'' bes'''>8-. | % m.71

  % Page 3, System 2 (m.72-76)
  <aes'' aes'''>8-. <g'' g'''>8-. <f'' f'''>8-. <ees'' ees'''>8-. <d'' d'''>8-. <des'' des'''>8-. | % m.72
  <c'' c'''>8-. <ees''' ees''''>8-. <e''' e''''>8-. <f''' f''''>8-. <des''' des''''>8-. <bes'' bes'''>8-. \ottava #0 | % m.73
  <aes'' aes'''>8 <ees''! ees'''!>8 <c'' c'''>8 <ees'' ees'''>8 <des'' des'''>8 <bes' bes''>8 | % m.74
  <aes' aes''>8_\markup { \italic "cresc." } <c'' c'''>8 <f'' f'''>8 \ottava #1 <ees'' ees'''>8 <bes'' bes'''>8 <des''' des''''>8 | % m.75
  <c''' c''''>8 <aes'' aes'''>8 <c'' c'''>8 \ottava #0 <ees'' ees'''>8 <des'' des'''>8-. <bes' bes''>8-. | % m.76

  % Page 3, System 3 (m.77-81)
  <aes' aes''>8-. <c'' c'''>8-. <f'' f'''>8-. \ottava #1 <ees'' ees'''>8 <bes'' bes'''>8 <des''' des''''>8 | % m.77
  <c''' c''''>8 <aes'' aes'''>8 <c'' c'''>8 \ottava #0 <ees'' ees'''>8 <des'' des'''>8-. <bes' bes''>8-. | % m.78
  <aes' aes''>8\f <c'' c'''>8 <des'' des'''>8 <ees'' ees'''>8 <ees' ees''>8 <g' g''>8 | % m.79
  <aes' aes''>8 <c' c''>8 <des' des''>8 <ees' ees''>8 <ees ees'>8 <g g'>8 | % m.80
  <aes aes'>8\ff <ees ees'>8 <c' c''>8 <aes aes'>8 <ees' ees''>8 <c' c''>8 | % m.81

  % Page 3, System 4 (m.82-87)
  <aes' aes''>8 <ees' ees''>8 <c'' c'''>8 <aes' aes''>8 <ees'' ees'''>8 <c'' c'''>8 | % m.82
  \ottava #1 <aes'' aes'''>8 <ees'' ees'''>8 <c''' c''''>8 <aes'' aes'''>8 <ees''' ees''''>8 <c''' c''''>8 | % m.83
  <aes'' aes'''>8 <ees'' ees'''>8 <c'' c'''>8 \ottava #0 <aes' aes''>8 <ees' ees''>8 <c' c''>8 | % m.84
  <aes aes'>8 r8 r8 <c' ees' aes' c''>8 r8 r8 | % m.85
  <c'' ees'' aes'' c'''>8 r8 r8 \ottava #1 <c''' ees''' aes''' c''''>8 \ottava #0 r8 r8 | % m.86
  <aes c' ees' aes'>2.\fermata \bar "|." | % m.87
}

lower = {
  \clef bass
  \key aes \major
  \time 6/8
  \partial 8

  % Page 1, System 1 (pickup + m.1-5)
  r8 | % m.0
  aes,8\sustainOn r8 ees8( <aes c'>8) r8 r8\sustainOff | % m.1
  g,8\sustainOn r8 ees8( <bes des'>8) r8 r8\sustainOff | % m.2
  ees,8_\markup { \italic "sempre armonioso." } r8 ees8( <g des'>8) r8 r8 | % m.3
  aes,8 r8 ees8( <aes c'>8) r8 r8 | % m.4
  <des, des>8 r8 aes8( des'8) r8 r8 | % m.5

  % Page 1, System 2 (m.6-11)
  <c, c>8 r8 ees8( <aes c'>8) r8 r8 | % m.6
  g,8 r8 <ees bes des'>8 aes,8 r8 <ees aes c'>8 | % m.7
  <ees, ees>8 r8 ees8( <g bes ees'>8) r8 r8 | % m.8
  aes,8 r8 ees8( <aes c'>8) r8 r8 | % m.9
  g,8 r8 ees8( <bes des'>8) r8 r8 | % m.10
  ees,8 r8 ees8( <g des'>8) r8 r8 | % m.11

  % Page 1, System 3 (m.12-17)
  aes,8 r8 ees8( <aes c'>8) r8 r8 | % m.12
  <des, des>8 r8 <f aes des'>8 <f, f>8 r8 <f a c'>8 | % m.13
  <bes,, bes,>8 r8 <bes, f bes>8 <des, des>8 r8 <des f bes>8 | % m.14
  <ees, ees>8 r8 <ees aes c'>8 <ees, ees>8 r8 <ees g des'>8 | % m.15
  <aes, c aes>8^\markup { \italic "sempre dolce." } r8 r8 r4 r8 | % m.16
  ees,8 r8 bes,8( <ees g>8) r8 r8 | % m.17

  % Page 1, System 4 (m.18-23)
  f,8 r8 bes,8( <d aes>8) r8 r8 | % m.18
  bes,,8 r8 bes,8( <d aes>8) r8 r8 | % m.19
  ees,8 r8 bes,8( <ees g>8) r8 r8 | % m.20
  <ees,, ees,>8 r8 g8( <bes ees'>8) r8 r8 | % m.21
  <f,, f,>8 r8 aes8( <c' f'>8) r8 r8 | % m.22
  <bes,, bes,>8 r8 <ees g bes>8 bes,8 r8 <f aes bes>8 | % m.23

  % Page 1, System 5 (m.24-29)
  ees8-. ees'8-. bes8-. g8-. ees'8-. bes8-. | % m.24
  aes8-. f'8-. bes8-. bes,8-. d'8-. bes8-. | % m.25
  ees8 ees'8 bes8 g8 ees'8 bes8 | % m.26
  aes8 f'8 bes8 bes,8 d'8 bes8 | % m.27
  ees8 bes8 ees'8 c8 g8 ees'8 | % m.28
  f8 c'8 f'8 d8 aes8 f'8 | % m.29

  % Page 2, System 1 (m.30-35)
  g8 bes8 ees'8 ees8 bes8 g'8 \clef treble | % m.30
  aes8 ees'8 aes'8 a8 ees'8 ges'8 \clef bass | % m.31
  bes,8 g!8 ees'8 bes,8 e8 des'!8 | % m.32
  bes,8 f8 d'8 bes,8 aes'8 bes8 | % m.33
  ees8-. ees'8-. bes8-. g8-. ees'8-. bes8-. | % m.34
  aes8 f'8-. bes8 bes,8-. d'8-. bes8-. | % m.35

  % Page 2, System 2 (m.36-41)
  ees8 ees'8 bes8 g8 ees'8 bes8 | % m.36
  aes8 f'8 bes8 bes,8 d'8 bes8 | % m.37
  ees8 bes8 ees'8 c8 g8 ees'8 | % m.38
  f8 c'8 f'8 d8 aes8 f'8 | % m.39
  g8 bes8 ees'8 ees8 bes8 g'8 \clef treble | % m.40
  aes8 ees'8 aes'8 a8 ees'8 ges'8 \clef bass | % m.41

  % Page 2, System 3 (m.42-47)
  bes,8 g!8 ees'8 bes,8 e8 des'!8 | % m.42
  bes,8 f8 d'8 bes,8 aes'8 bes8 | % m.43
  \mergeDifferentlyDottedOn
  << { ees4. des!4. } \\ { ees8( g8 bes8 des8 g8 bes8) } >> | % m.44
  << { ces4. bes,4. } \\ { ces8( ees8 ces'8 bes,8 ees8 bes8) } >> | % m.45
  << { ees,8( g,8 ees8 des,8 g,8 des!8) } \\ { ees,4. des,!4. } >> | % m.46
  << { ces,8( ees,8 ces8 bes,,8 ees,8 bes,8) } \\ { ces,4. bes,,4. } >> | % m.47
  \mergeDifferentlyDottedOff

  % Page 2, System 4 (m.48-53)
  <ees,, ees,>8 <g, bes, ees>8 <g, bes, ees>8 <g, bes, des!>4. | % m.48
  <ees, g, bes, ees>8 <ees g bes ees'>8 <ees g bes ees'>8 <g bes des'!>4. | % m.49
  <ees g bes ees'>8 r8 r8 \clef treble <ees' g' bes'>8 r8 r8 | % m.50
  <ees' aes' c''!>8 r8 r8 <ees' g' des''>8 r8 r8 \clef bass | % m.51
  aes,8 r8 ees8( <aes c'>8) r8 r8 | % m.52
  g,8 r8 ees8( <bes des'>8) r8 r8 | % m.53

  % Page 2, System 5 (m.54-59)
  ees,8 r8 ees8( <g des'>8) r8 r8 | % m.54
  aes,8 r8 ees8( <aes c'>8) r8 r8 | % m.55
  <des, des>8 r8 aes8( des'8) r8 r8 | % m.56
  <c, c>8 r8 ees8( <aes c'>8) r8 r8 | % m.57
  g,8 r8 <ees bes des'>8 aes,8 r8 <ees aes c'>8 | % m.58
  <ees, ees>8 r8 ees8( <g bes ees'>8) r8 r8 | % m.59

  % Page 2, System 6 (m.60-66)
  aes,8 r8 ees8( <aes c'>8) r8 r8 | % m.60
  g,8 r8 ees8( <bes des'>8) r8 r8 | % m.61
  ees,8 r8 ees8( <g des'>8) r8 r8 | % m.62
  aes,8 r8 ees8( <aes c'>8) r8 r8 | % m.63
  <des, des>8 r8 <f aes des'>8 <f, f>8 r8 <f a c'>8 | % m.64
  <bes,, bes,>8 r8 <bes, f bes>8 <des, des>8 r8 <des f bes>8 | % m.65
  <ees, ees>8 r8 <ees aes c'>8 <ees, ees>8 r8 <ees g des'>8 | % m.66

  % Page 3, System 1 (m.67-71)
  aes,8-. c'8-. ees8-. c8-. ees'8-. ees8-. | % m.67
  des8 ees'8 g8 bes,8 des'8 g8 | % m.68
  c8 c'8 aes8 des8 f8 bes8 | % m.69
  ees8 c'8 aes8 ees8 bes8 g8 | % m.70
  aes,8 c'8 ees8 c8 ees'8 ees8 | % m.71

  % Page 3, System 2 (m.72-76)
  des8 ees'8 g8 bes,8 des'8 g8 | % m.72
  c8 c'8 aes8 des8 f8 bes8 | % m.73
  ees8 c'8 aes8 ees8 bes8 g8 | % m.74
  aes,8 <aes c'>8 ees8 g,8 <bes des'>8 ees8 | % m.75
  aes,8 <aes c'>8 ees8 ees,8 <g bes>8 ees8 | % m.76

  % Page 3, System 3 (m.77-81)
  aes,8 <aes c'>8 ees8 g,8 <bes des'>8 ees8 | % m.77
  aes,8 <aes c'>8 ees8 ees,8 <g bes>8 ees8 | % m.78
  <aes, c ees aes>8 <c c'>8 <des des'>8 <ees ees'>8 <ees, ees>8 <g, g>8 | % m.79
  <aes, aes>8 <c, c>8 <des, des>8 <ees, ees>8 <ees,, ees,>8 <g,, g,>8 | % m.80
  <aes,, aes,>8\sustainOn <ees,, ees,>8 <c, c>8 <aes,, aes,>8 <ees, ees>8 <c, c>8 | % m.81

  % Page 3, System 4 (m.82-87)
  <aes, aes>8 <ees, ees>8 <c c'>8 <aes, aes>8 <ees ees'>8 <c c'>8 | % m.82
  \clef treble <aes aes'>8 <ees ees'>8 <c' c''>8 <aes aes'>8 <ees' ees''>8 <c' c''>8 \clef bass | % m.83
  <aes aes'>8 <ees ees'>8 <c c'>8 <aes, aes>8 <ees, ees>8 <c, c>8 | % m.84
  <aes,, aes,>8 r8 r8 <c ees aes c'>8 r8 r8 \clef treble | % m.85
  <aes c' ees' aes'>8 r8 r8 <aes' c'' ees'' aes''>8 r8 r8 \clef bass | % m.86
  << { <aes,, aes,>2.\fermata } { s2 s8 s8\sustainOff } >> \bar "|." | % m.87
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
    \tempo 4. = 112
  }
}
