\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 15"
  subtitle = "Extension, with great Strength"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key ees \major
  \time 2/4
  \tempo "Allegro agitato energico" 4 = 88
  \override TupletBracket.bracket-visibility = ##f

  bes'32\ff-\markup { \italic "con bravura." }[ ees'' bes'' ees'' bes'' ees'' bes' ees''] bes'32[ ees'' bes'' ees'' bes'' ees'' bes' ees''] | % m.1
  bes'32[ ees'' bes'' ees'' bes'' ees'' bes' ees''] bes'32[ ees'' bes'' ees'' bes'' ees'' bes' ees''] | % m.2
  bes'32[ ees'' bes'' ees'' bes'' ees'' bes' ees''] bes'32[ ees'' bes'' ees'' bes'' ees'' bes' ees''] | % m.3
  bes'32[ f'' bes'' f'' bes'' f'' bes' f''] bes'32[ f'' bes'' f'' bes'' f'' bes' f''] | % m.4
  bes'32[ f'' bes'' f'' bes'' f'' bes' f''] bes'32[ f'' bes'' f'' bes'' f'' bes' f''] | % m.5
  bes'32[ f'' bes'' f'' bes'' f'' bes' f''] bes'32[ f'' bes'' f'' bes'' f'' bes' f''] | % m.6
  bes'32[ f'' bes'' f'' bes'' f'' bes' f''] bes'32[ f'' bes'' f'' bes'' f'' bes' f''] | % m.7
  bes'32[ ees'' bes'' ees'' bes'' ees'' bes' ees''] bes'32[ ees'' bes'' ees'' bes'' ees'' bes' ees''] | % m.8
  ees''32[ g'' des''' g'' des''' g'' ees'' g''] ees''32[ g'' des''' g'' des''' g'' ees'' g''] | % m.9
  c''32[ ees'' c''' ees'' c''' ees'' c'' ees''] c''32[ ees'' c''' ees'' c''' ees'' c'' ees''] | % m.10
  c''32[ f'' ees''' f'' ees''' f'' c'' f''] c''32[ f'' ees''' f'' ees''' f'' c'' f''] | % m.11
  bes'32[ f'' d''' f'' d''' f'' bes' f''] bes'32[ f'' d''' f'' d''' f'' bes' f''] | % m.12
  d''32[ g'' f''' g'' f''' g'' d'' g''] d''32[ g'' f''' g'' f''' g'' d'' g''] | % m.13
  ees''32[ g'' ees''' g'' ees''' g'' ees'' g''] c''32[ ges'' c''' ges'' c''' ges'' c'' ges''] | % m.14
  d''32[ bes'' f''' bes'' f''' bes'' d'' bes''] ees''32[ a''! f''' a'' f''' a'' ees'' a''] | % m.15
  d''32[ bes'' c''' bes'' d''' c''' bes'' aes''!] f''32[ d'' bes' aes' f' d' bes aes] | % m.16

  g16\ff r16 r16. <bes bes'>32-! <ees' ees''>8-![ r16. <bes' bes''>32-!] | % m.17
  <ees'' ees'''>8-![ r16. \ottava #1 <bes'' bes'''>32-!] <ees''' ees''''>4~\sf | % m.18
  <ees''' ees''''>8[ <bes'' bes'''>8-!] <g'' g'''>8-![ <ees'' ees'''>8-!] \ottava #0 | % m.19
  <d'' d'''>8( <bes' bes''>8) r4 | % m.20
  <aes bes d'>8..\sf[ <f f'>32-!] <aes aes'>8-![ r16. <f' f''>32-!] | % m.21
  <aes' aes''>8-![ r16. <f'' f'''>32-!] <aes'' aes'''>4~\sf | % m.22
  <aes'' aes'''>8[ <f'' f'''>8-!] <d'' d'''>8-![ <bes' bes''>8-!] | % m.23
  <bes' bes''>8( <g' g''>8) r4 | % m.24
  <c' ees' aes' c''>8..\fz^>[ <aes' aes''>32] <c'' c'''>8..[ <c' c''>32] | % m.25
  <bes bes'>8-![ <bes' f'' bes''>8-!] r4 | % m.26
  <ees' g' bes' ees''>8..\fz[ <bes' bes''>32] <ees'' ees'''>8..[ <ees' ees''>32] | % m.27
  <f' a'! c'' f''>8-![ <f'' a''! c''' f'''>8-!] r4 | % m.28
  <f' bes' d'' f''>8..[ <d'' d'''>32] <f'' f'''>8..[ <f'' f'''>32] | % m.29
  <f'' c''' ees''' f'''>4.\fz( <ees'' ees'''>16-!)[ <c'' c'''>16-!] | % m.30
  <bes' bes''>8-![ <ees' ees''>8(] <f' f''>8[ <ees' ees''>8)] | % m.31
  <ees' ees''>8-![ <g' bes' ees'' g''>8-!^>\arpeggio] c''8-![ <f' a'! c'' f''>8-!^>\arpeggio] | % m.32

  d'32\p-\markup { \italic "leggiermente." }[ bes' f'' bes' cis' bes' e''! bes'] d'32[ bes' f'' bes' cis' bes' e'' bes'] | % m.33
  d'32[ bes' f'' bes' d' bes' f'' bes'] d'32[ bes' f'' bes' d' bes' fis'' bes'] | % m.34
  ees'32[ bes' g'' bes' d' bes' fis'' bes'] ees'32[ bes' g'' bes' d' bes' fis'' bes'] | % m.35
  d'32[ bes' f'' bes' d' bes' f'' bes'] d'32[ bes' f'' bes' d' bes' f'' bes'] | % m.36
  g'32[ ees'' bes'' ees'' fis' ees'' a''! ees''] g'32[ ees'' bes'' ees'' fis' ees'' a'' ees''] | % m.37
  g'32[ ees'' bes'' ees'' g' ees'' bes'' ees''] g'32[ ees'' bes'' ees'' f' d'' g'' d''] | % m.38
  ees'32[ bes' g'' bes' g'' bes' ees' bes'] d'32_\markup { \italic "cresc." }[ b'! g'' b' g'' b' d' b'] | % m.39
  ees'32[ c'' g'' c'' g'' c'' ees' c''] e'!32[ cis'' a''! cis'' a'' cis'' e' cis''] | % m.40
  f'32[ d'' a''! d'' a'' d'' f' d''] f'32\f\>[ ees''! a'' ees'' a'' ees'' f' ees''\!] | % m.41
  f'32\p[ d'' bes'' d'' bes'' d'' f' d''] ees'32[ c'' f'' c'' f'' c'' ees' c''] | % m.42
  ees'32[ bes' g'' bes' g'' bes' ees' bes'] d'32_\markup { \italic "cresc." }[ b'! g'' b' g'' b' d' b'] | % m.43
  ees'32[ c'' g'' c'' g'' c'' ees' c''] e'!32[ cis'' a''! cis'' a'' cis'' e' cis''] | % m.44
  f'32[ d'' a''! d'' a'' d'' f' d''] f'32\f\>[ ees''! a'' ees'' a'' ees'' f' ees''\!] | % m.45
  f'32\p[ d'' bes'' d'' bes'' d'' f' d''] ees'32[ c'' f'' c'' f'' c'' ees' c''] | % m.46
  d'32[ bes' f'' bes' f' d''_\markup { \italic "dim." } f'' d''] ees'32[ c'' f'' c'' f' a'! f'' a'] | % m.47
  d'32[ bes' f'' bes' f' d'' f'' d''] ees'32[ c'' f'' c'' f' a'! f'' a'] | % m.48
  d'32\<[ bes' f'' bes' d' bes' f'' bes'] ees'32[ bes' ges'' bes' e'! bes' g''! bes'\!] | % m.49
  f'32\>[ bes' aes''! bes' e'! bes' g'' bes'] f'32[ bes' aes'' bes' d' bes' g'' bes'\!] | % m.50
  f'32[ bes' aes'' bes' g' bes' g'' bes'] aes'32[ bes' f'' bes' g' bes' ees''! bes'] | % m.51
  f'32[ aes' d'' aes' ees' aes' c'' aes'] d'32[ aes' bes' aes' ees' aes' ces'' aes'] | % m.52
  d'32\pp[ aes' bes' aes' ees' aes' ces'' aes'] d'32[ aes' bes' aes' ees' aes' d'' aes'] | % m.53
  d'32_\markup { \italic "cresc." }[ aes' bes' aes' d' f' bes' f'] ees'32[ g' bes' g' d' aes' bes' aes'] | % m.54

  bes'32\ff[ ees'' bes'' ees'' bes'' ees'' bes' ees''] bes'32[ ees'' bes'' ees'' bes'' ees'' bes' ees''] | % m.55
  bes'32[ ees'' bes'' ees'' bes'' ees'' bes' ees''] bes'32[ ees'' bes'' ees'' bes'' ees'' bes' ees''] | % m.56
  bes'32[ ees'' bes'' ees'' bes'' ees'' bes' ees''] bes'32[ ees'' bes'' ees'' bes'' ees'' bes' ees''] | % m.57
  bes'32[ f'' bes'' f'' bes'' f'' bes' f''] bes'32[ f'' bes'' f'' bes'' f'' bes' f''] | % m.58
  bes'32[ f'' bes'' f'' bes'' f'' bes' f''] bes'32[ f'' bes'' f'' bes'' f'' bes' f''] | % m.59
  bes'32[ f'' bes'' f'' bes'' f'' bes' f''] bes'32[ f'' bes'' f'' bes'' f'' bes' f''] | % m.60
  bes'32[ f'' bes'' f'' bes'' f'' bes' f''] bes'32[ f'' bes'' f'' bes'' f'' bes' f''] | % m.61
  bes'32[ ees'' bes'' ees'' bes'' ees'' bes' ees''] bes'32[ ees'' bes'' ees'' bes'' ees'' bes' ees''] | % m.62
  ees''32[ g'' des''' g'' des''' g'' ees'' g''] ees''32[ g'' des''' g'' des''' g'' ees'' g''] | % m.63
  c''32[ ees'' c''' ees'' c''' ees'' c'' ees''] c''32[ ees'' c''' ees'' c''' ees'' c'' ees''] | % m.64
  c''32[ f'' ees''' f'' ees''' f'' c'' f''] c''32[ f'' ees''' f'' ees''' f'' c'' f''] | % m.65
  bes'32[ f'' d''' f'' d''' f'' bes' f''] bes'32[ f'' d''' f'' d''' f'' bes' f''] | % m.66

  aes'!32[ f'' d''' f'' d''' f'' aes' f''] aes'32[ f'' d''' f'' d''' f'' aes' f''] | % m.67
  a'!32[ ges'' ees''' ges'' ees''' ges'' a' ges''] a'32[ ges'' ees''' ges'' ees''' ges'' a' ges''] | % m.68
  bes'32[ g''! ees''' g'' ees''' g'' bes' g''] bes'32[ g'' ees''' g'' ees''' g'' bes' g''] | % m.69
  bes'32[ f'' d''' f'' d''' f'' bes' f''] aes'!32[ f'' d''' f'' d''' f'' aes' f''] | % m.70
  <ees'' g'' bes'' ees'''>8.. <bes bes'>32 <bes bes'>8..[ <g' ees'' g''>32] | % m.71
  <d' d''>8.. <d'' d'''>32 <f'' f'''>8..[ <bes' bes''>32] | % m.72
  <ees'' g'' bes'' ees'''>8.. <bes bes'>32 <bes bes'>8..[ <g' ees'' g''>32] | % m.73
  <d' d''>8.. <d'' d'''>32 <f'' f'''>8..[ <bes' bes''>32] | % m.74
  <ees'' g'' bes'' ees'''>8..[ <g'' g'''>32] <bes'' bes'''>8..[ <bes' bes''>32] | % m.75
  <ees'' ees'''>8..[ <g' g''>32] <bes' bes''>8.. <bes bes'>32 | % m.76
  <ees' ees''>4 \tuplet 9/8 { g32[( bes ees' g' bes' ees'' g'' bes'' ees'''] } | % m.77
  g'''8-!) r16. <ees'' g'' bes'' ees'''>32 <ees'' g'' bes'' ees'''>8.. <g bes ees' g'>32 | % m.78
  <g bes ees' g'>2\fermata \bar "|." | % m.79
}

lower = {
  \clef bass
  \key ees \major
  \time 2/4

  <ees, ees>4~\sustainOn <ees, ees>8..[ <bes, bes>32\sustainOff] | % m.1
  <ees ees'>4~\sustainOn <ees ees'>8..[ <bes, bes>32\sustainOff] | % m.2
  <g, g>8-![ <aes, aes>8-!] <g, g>8-![ <ees, ees>8-!] | % m.3
  <d, d>8-![ <bes, bes>8-!] r4 | % m.4
  <bes,, bes,>4~\fz\sustainOn <bes,, bes,>8.. <f f'>32\sustainOff | % m.5
  <aes aes'>4~\sustainOn <aes aes'>8..[ <f f'>32\sustainOff] | % m.6
  <bes, bes>8-![ <aes, aes>8-!] <f, f>8-![ <d, d>8-!] | % m.7
  <ees, ees>8-![ <bes,, bes,>8-!] r4 | % m.8
  <g,, g,>8..\fz\sustainOn <g g'>32\sustainOff <bes bes'>8..\sustainOn <g,, g,>32\sustainOff | % m.9
  <aes,, aes,>8-![ <ees, ees>8-!] r4 | % m.10
  <a,,! a,!>8..\fz\sustainOn <f f'>32\sustainOff <a! a'!>8..\sustainOn <a,, a,>32\sustainOff | % m.11
  <bes,, bes,>8-![ <f, f>8-!] r4 | % m.12
  <b,,! b,!>8..\fz\sustainOn[ \clef treble <g g'>32\sustainOff] <b! b'!>8..\sustainOn[ \clef bass <b,, b,>32\sustainOff] | % m.13
  <c, c>8-![ <c c'>8-!] <ees, ees>8-![ <ees ees'>8-!] | % m.14
  <f, f>8-![ <f f'>8-!] <f,, f,>8-![ <f, f>8-!] | % m.15
  <bes,, bes,>8-![ <bes, d f bes>8\arpeggio] r4 | % m.16

  ees,32\sustainOn[ bes, ees bes, ees bes, ees, bes,] ees,32[ bes, ees bes, ees bes, ees, bes,] | % m.17
  ees,32[ bes, ees bes, ees bes, ees, bes,] ees,32[ bes, ees bes, ees bes, ees, bes,] | % m.18
  ees,32[ bes, ees bes, ees bes, ees, bes,] ees,32[ bes, ees bes, ees bes, ees, bes,\sustainOff] | % m.19
  f,32\sustainOn[ bes, f bes, f bes, f, bes,] f,32[ bes, f bes, f bes, f, bes,\sustainOff] | % m.20
  bes,,32\sustainOn[ f, d f, d f, bes,, f,\sustainOff] bes,,32\sustainOn[ f, d f, d f, bes,, f,\sustainOff] | % m.21
  bes,,32\sustainOn[ f, d f, d f, bes,, f,\sustainOff] bes,,32\sustainOn[ f, d f, d f, bes,, f,\sustainOff] | % m.22
  d,32\sustainOn[ bes, f bes, f bes, d, bes,] d,32[ bes, f bes, f bes, d, bes,\sustainOff] | % m.23
  ees,!32\sustainOn[ bes, des bes, des bes, ees, bes,\sustainOff] ees,32\sustainOn[ bes, des bes, des bes, ees, bes,\sustainOff] | % m.24
  c,32\sustainOn[ aes, ees aes, ees aes, c, aes,\sustainOff] c,32\sustainOn[ aes, ees aes, ees aes, c, aes,\sustainOff] | % m.25
  bes,,32\sustainOn[ f, des f, des f, bes,, f,\sustainOff] bes,,32\sustainOn[ f, des f, des f, bes,, f,\sustainOff] | % m.26
  g,,32\sustainOn[ ees, bes, ees, bes, ees, g,, ees,\sustainOff] g,,32\sustainOn[ ees, bes, ees, bes, ees, g,, ees,\sustainOff] | % m.27
  f,,32\sustainOn[ c, a,! c, a, c, f,, c,\sustainOff] f,,32\sustainOn[ c, a, c, a, c, f,, c,\sustainOff] | % m.28
  d,32\sustainOn[ f, bes, f, bes, f, d, f,\sustainOff] d,32\sustainOn[ f, bes, f, bes, f, d, f,\sustainOff] | % m.29
  a,,!32\sustainOn[ f, c f, c f, a,, f,\sustainOff] a,,32\sustainOn[ f, c f, c f, a,, f,\sustainOff] | % m.30
  bes,,32\sustainOn[ g, ees g, ees g, bes,, g,\sustainOff] bes,,32\sustainOn[ aes,! d! aes, d aes, bes,, aes,\sustainOff] | % m.31
  ees,32\sustainOn[ bes, ees g ees g bes, ees\sustainOff] f,32\sustainOn[ c ees a! ees a c ees\sustainOff] | % m.32

  <bes,, bes,>8 r16. bes,32( <bes, bes>4~ | % m.33
  <bes, bes>8-.)[ f8-. d8-. bes,8-.] | % m.34
  <bes,, bes,>8 r16. bes,32( <bes, bes>4~ | % m.35
  <bes, bes>8-.)[ f8-. d8-. bes,8-.] | % m.36
  <c, c>8 r16. c32( <c c'>4~ | % m.37
  <c c'>8-.)[ <bes,, bes,>8-. <ees, ees>8-. <g, g>8-.] | % m.38
  <bes, bes>8 r8 <g, g>8\sustainOn r8\sustainOff | % m.39
  <c c'>8 r8 <a,! a!>8\sustainOn r8\sustainOff | % m.40
  <d d'>8 r8 <a,! f c'!>4(\sustainOn | % m.41
  <bes, bes>8-.\sustainOff)[ f8-.] <a! c'>8-.[ f,8-.] | % m.42
  <bes, bes>8 r8 <g, g>8\sustainOn r8\sustainOff | % m.43
  <c c'>8 r8 <a,! a!>8\sustainOn r8\sustainOff | % m.44
  <d d'>8 r8 <a,! f c'!>4(\sustainOn | % m.45
  <bes, bes>8-.\sustainOff)[ f8-.] <a! c'>8-.[ f,8-.] | % m.46
  <bes, bes>8-.[ f8-.] <f, f>8-.[ f8-.] | % m.47
  <bes, bes>8-.[ f8-.] <f, f>8-.[ f8-.] | % m.48
  <bes, bes>4 <bes,, bes,>4~^> | % m.49
  <bes,, bes,>2~ | % m.50
  <bes,, bes,>2~ | % m.51
  <bes,, bes,>2~ | % m.52
  <bes,, bes,>2~ | % m.53
  <bes,, bes,>8[ <aes, aes>8-.] <g, g>8-.[ <f, f>8-.] | % m.54

  <ees, ees>4~\sustainOn <ees, ees>8.. <bes, bes>32\sustainOff | % m.55
  <ees ees'>4~\sf\sustainOn <ees ees'>8..[ <bes, bes>32\sustainOff] | % m.56
  <g, g>8-![ <aes, aes>8-!] <g, g>8-![ <ees, ees>8-!] | % m.57
  <d, d>8-![ <bes, bes>8-!] r4 | % m.58
  <bes,, bes,>4~\fz\sustainOn <bes,, bes,>8.. <f f'>32\sustainOff | % m.59
  <aes aes'>4~\sf\sustainOn <aes aes'>8..[ <f f'>32\sustainOff] | % m.60
  <bes, bes>8-![ <aes, aes>8-!] <f, f>8-![ <d, d>8-!] | % m.61
  <ees, ees>8-![ <bes,, bes,>8-!] r4 | % m.62
  <g,, g,>8..\fz\sustainOn <g g'>32\sustainOff <bes bes'>8..\sustainOn <g,, g,>32\sustainOff | % m.63
  <aes,, aes,>8-![ <ees, ees>8-!] r4 | % m.64
  <a,,! a,!>8..\fz\sustainOn <f f'>32\sustainOff <a! a'!>8..\sustainOn <a,, a,>32\sustainOff | % m.65
  <bes,, bes,>8-![ <f, f>8-!] r4 | % m.66

  <ces ces'>8-!\fz\sustainOn[ <aes, aes>8-!] <f, f>8-![ <ces, ces>8-!\sustainOff] | % m.67
  <ces ces'>8-!\fz\sustainOn[ <ges, ges>8-!] <ees, ees>8-![ <ces, ces>8-!\sustainOff] | % m.68
  <bes,, bes,>8-!\sustainOn[ <ees, ees>8-!] <g,! g!>8-![ <bes, bes>8-!\sustainOff] | % m.69
  <bes,, bes,>8\sustainOn[ <f, f>8\sustainOff] <bes,, bes,>8\sustainOn[ <f, f>8\sustainOff] | % m.70
  ees,32\sustainOn[ bes, ees bes, ees, bes, ees bes,\sustainOff] ees,32\sustainOn[ bes, ees bes, ees, bes, ees bes,\sustainOff] | % m.71
  bes,,32\sustainOn[ aes, f aes, bes,, aes, f aes,\sustainOff] bes,,32\sustainOn[ aes, f aes, bes,, aes, f aes,\sustainOff] | % m.72
  ees,32\sustainOn[ bes, ees bes, ees, bes, ees bes,] ees,32[ bes, ees bes, ees, bes, ees bes,\sustainOff] | % m.73
  bes,,32\sustainOn[ aes, f aes, bes,, aes, f aes,] bes,,32[ aes, f aes, bes,, aes, f aes,\sustainOff] | % m.74
  ees,32\sustainOn[ bes, ees bes, ees bes, ees, bes,] ees,32[ bes, ees bes, ees bes, ees, bes,] | % m.75
  ees,32[ bes, ees bes, ees bes, ees, bes,] ees,32[ bes, ees bes, ees bes, ees, bes,] | % m.76
  ees,32[ bes, ees bes,] ees,32[ g, bes, ees] r4 | % m.77
  r8 r16. <ees g bes ees'>32 <ees g bes ees'>8.. <ees,, ees,>32 | % m.78
  << { <ees,, ees,>2\fermata } { s4. s8\sustainOff } >> \bar "|." | % m.79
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
    \tempo 4 = 88
  }
}
