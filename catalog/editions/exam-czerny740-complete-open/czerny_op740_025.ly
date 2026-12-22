\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 25"
  subtitle = "Clearness in running Passages"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key des \major
  \time 4/4
  \tempo "Molto Allegro" 2 = 88

  % Page 1 (p. 31), System 1 (m. 1-2)
  des'16\p ees' f' ges' aes' bes' c'' des'' ees'' des'' c'' bes' aes' ges' f' ees' | % m.1
  f'16_\markup { \italic "cresc. poco a poco." } ges' aes' bes' c'' des'' ees'' f'' ges'' f'' ees'' des'' c'' bes' aes' ges' | % m.2

  % System 2 (m. 3-5)
  aes'16 bes' c'' des'' ees'' f'' ges'' aes'' bes'' aes'' ges'' f'' ees'' des'' c'' bes' | % m.3
  c''16 des'' ees'' f'' ges'' aes'' bes'' c''' des''' c''' bes'' aes'' ges'' f'' ees'' des'' | % m.4
  ees''16 f'' ges'' aes'' bes'' c''' des''' ees''' f''' ees''' des''' c''' bes'' aes'' ges'' f'' | % m.5

  % System 3 (m. 6-8)
  \ottava #1
  g''!16 aes'' bes'' c''' des''' ees''' f''' g'''! aes''' g''' f''' ees''' des''' c''' bes'' aes'' | % m.6
  bes''16\f c''' des''' ees''' f''' g'''! aes''' bes''' c'''' des'''' ees'''' f'''' ees'''' des'''' c'''' bes''' | % m.7
  aes'''16_\markup { \italic "dimin." } g'''! bes''' aes''' ges''' f''' ees''' des''' \ottava #0 c''' des''' c''' bes'' aes'' ges'' f'' ees'' | % m.8

  % System 4 (m. 9-11)
  des''16\p c'' bes' aes' ges' f' ees' des' ees' f' ges' aes' bes' c'' des'' ees'' | % m.9
  f''16 ees'' des'' ces'' bes' aes' ges' f' ges'_\markup { \italic "cresc. poco a poco." } aes' bes' ces'' des'' ees'' f'' ges'' | % m.10
  aes''16 ges'' f'' ees'' des'' ces'' bes' aes' bes' ces'' des'' ees'' f'' ges'' aes'' bes'' | % m.11

  % System 5 (m. 12-14)
  c'''!16 bes'' aes'' ges'' f'' ees'' des'' c''! des'' ees'' f'' ges'' aes'' bes'' c''' des''' | % m.12
  ees'''16 des''' c''' bes'' aes'' ges'' f'' ees'' f'' ges'' aes'' bes'' c''' des''' ees''' f''' | % m.13
  \ottava #1
  ges'''16\f\< f''' ees''' des''' ces''' bes'' aes'' ges'' g''! a''! b''! cis''' d'''! e'''! fis''' g'''!\! | % m.14

  % System 6 (m. 15-17)
  bes'''!16\fz aes'''! ges'''! f'''! ees'''! des'''! c''' bes'' \ottava #0 aes'' ges'' f'' ees'' des'' c'' bes' c'' | % m.15
  des''16(\fp aes' f' aes' c'' des'' ees'' des'' c'' aes' f' aes' c'' des'' ees'' des'') | % m.16
  des''16( aes' f' aes' c'' des'' ees'' des'' c'' aes' f' aes' c'' des'' ees'' c'') | % m.17

  % Page 2 (p. 32), System 1 (m. 18-20)
  ees''16\fp c'' aes' c'' ees'' f'' ges'' f'' ees''_\markup { \italic "cresc." } c'' aes' c'' ees'' f'' ges'' f'' | % m.18
  ees''16 c'' aes' c'' ees'' f'' ges'' f'' ees'' c'' aes' c'' ees'' f'' ges'' ees'' | % m.19
  f''16\fp des'' aes' des'' f'' ges'' aes'' ges'' f''_\markup { \italic "cresc." } des'' aes' des'' f'' ges'' aes'' ges'' | % m.20

  % System 2 (m. 21-23)
  f''16 des'' aes' des'' f'' ges'' aes'' ges'' f'' des'' aes' des'' f'' ges'' aes'' f'' | % m.21
  g''!16\sf ees'' bes' ees'' g'' aes'' bes'' aes'' g'' ees'' bes' ees'' g'' aes'' bes'' aes'' | % m.22
  g''!16 ees'' bes' ees'' g'' aes'' bes'' aes'' g'' ees'' bes' ees'' g'' aes'' bes'' g'' | % m.23

  % System 3 (m. 24-26)
  aes''16\f ees'' c'' ees'' aes'' bes'' c''' ees''' \ottava #1 aes''' bes''' c'''' bes''' aes''' g'''! f''' ees''' \ottava #0 | % m.24
  des'''16 c''' bes'' aes'' g''! f'' ees'' des'' c'' bes' aes' g'! ees''' des''' bes'' g'' | % m.25
  aes''16 ees'' c'' ees'' aes'' bes'' c''' ees''' \ottava #1 aes''' bes''' c'''' bes''' aes''' g'''! f''' ees''' \ottava #0 | % m.26

  % System 4 (m. 27-29)
  des'''16 c''' bes'' aes'' g''! f'' ees'' des'' c'' bes' aes' g'! ees''' des''' bes'' g'' | % m.27
  aes''16\fp bes'' c''' des''' ees''' f''' g'''! aes''' g''' f''' e'''! des''' c''' bes'' aes'' g''! | % m.28
  f''16_\markup { \italic "cresc." } ges''! aes'' bes'' c''' des''' ees''' f''' ees''' des''' c''' bes'' a''! ges'' f'' ees'' | % m.29

  % System 5 (m. 30-32)
  des''16\f ees'' f'' g''! a''! bes'' c''' des''' \ottava #1 ees''' f''' g'''! a'''! bes''' c'''' des'''' f'''' | % m.30
  d''''!16 ees'''' f'''' ees'''' des'''' c'''' bes''' aes''' g'''! f''' ees''' des''' c''' bes'' aes'' g''! \ottava #0 | % m.31
  aes''16\fp bes'' c''' des''' ees''' f''' g'''! aes''' g''' f''' e'''! des''' c''' bes'' aes'' g''! | % m.32

  % System 6 (m. 33-35)
  f''16_\markup { \italic "cresc." } ges''! aes'' bes'' c''' des''' ees''' f''' ees''' des''' c''' bes'' a''! ges'' f'' ees'' | % m.33
  des''16\f ees'' f'' g''! a''! bes'' c''' des''' \ottava #1 ees''' f''' g'''! a'''! bes''' c'''' des'''' f'''' | % m.34
  d''''!16 ees'''' f'''' ees'''' des'''' c'''' bes''' aes''' g'''! f''' ees''' des''' c''' bes'' aes'' g''! \ottava #0 | % m.35

  % Page 3 (p. 33), System 1 (m. 36-38)
  aes''16(\fp g''! bes'' aes'' ees'' aes'' bes'' aes'' g'' aes'' bes'' aes'' ees'' aes'' bes'' aes'' | % m.36
  g''!16 aes'' bes'' aes'' ees'' aes'' bes'' aes'' g'' aes'' bes'' aes'' ees'' aes'' bes'' aes'') | % m.37
  g''!16(_\markup { \italic "cresc." } aes'' bes'' aes'' ees'' aes'' bes'' aes'' g'' aes'' bes'' aes'' ees'' aes'' bes'' aes'') | % m.38

  % System 2 (m. 39-41)
  g''!16( aes'' bes'' aes'' f'' aes'' bes'' aes'' g'' aes'' bes'' aes'' f'' aes'' bes'' aes'') | % m.39
  g''!16\f aes'' bes'' aes'' ges'' aes'' bes'' aes'' g''! aes'' bes'' aes'' ges'' aes'' bes'' aes'' | % m.40
  g''!16 aes'' bes'' aes'' ges'' aes'' bes'' aes'' g''! aes'' bes'' aes'' ges'' aes'' bes'' aes'' | % m.41

  % System 3 (m. 42-44)
  ees''16\< ges'' aes'' c''' \ottava #1 ees''' ges''' aes''' c'''' ees'''' f'''' ees'''' des'''' c''''\!\> bes''' aes''' ges''' | % m.42
  f'''16 ees''' des''' c''' \ottava #0 bes'' aes'' ges'' f'' ees'' des'' c'' bes' aes' ges' f' ees'\! | % m.43
  des'16\p ees' f' ges' aes' bes' c'' des'' ees'' des'' c'' bes' aes' ges' f' ees' | % m.44

  % System 4 (m. 45-47)
  f'16_\markup { \italic "cresc." } ges' aes' bes' c'' des'' ees'' f'' ges'' f'' ees'' des'' c'' bes' aes' ges' | % m.45
  aes'16 bes' c'' des'' ees'' f'' ges'' aes'' bes'' aes'' ges'' f'' ees'' des'' c'' bes' | % m.46
  c''16 des'' ees'' f'' ges'' aes'' bes'' c''' des''' c''' bes'' aes'' ges'' f'' ees'' des'' | % m.47

  % System 5 (m. 48-50)
  ees''16 f'' ges'' aes'' \ottava #1 bes'' c''' des''' ees''' f''' ees''' des''' c''' bes'' aes'' ges'' f'' | % m.48
  g''!16 aes'' bes'' c''' des''' ees''' f''' g'''! aes''' g''' f''' ees''' des''' c''' bes'' aes'' | % m.49
  bes''16\f c''' des''' ees''' f''' g'''! aes''' bes''' c'''' des'''' ees'''' f'''' ees'''' des'''' c'''' bes''' | % m.50

  % System 6 (m. 51-53)
  aes'''16_\markup { \italic "dimin." } g'''! bes''' aes''' ges''' f''' ees''' des''' \ottava #0 c''' des''' c''' bes'' aes'' ges''! f'' ees'' | % m.51
  des''16\p ees'' des'' c'' des'' ees'' f'' des'' ees''_\markup { \italic "cresc." } f'' ees'' d''! ees'' f'' ges'' ees'' | % m.52
  f''16 ges'' f'' e''! f'' ges'' aes'' f'' ges'' aes'' ges'' f'' ges'' aes'' bes'' ges'' | % m.53

  % Page 4 (p. 34), System 1 (m. 54-56)
  aes''16 bes'' aes'' g''! aes'' bes'' c''' aes'' bes'' c''' bes'' a''! bes'' c''' des''' bes'' | % m.54
  c'''16 des''' c''' b''! c''' des''' ees''' c''' des''' ees''' des''' c''' des''' ees''' f''' des''' | % m.55
  \ottava #1
  ges'''16\f des''' ees''' f''' ges''' aes''' bes''' aes''' ges''' f''' ees''' des''' c''' bes'' aes'' ges'' | % m.56

  % System 2 (m. 57-59)
  f''16 aes'' des''' ees''' f''' aes''' des'''' f'''' ees'''' des'''' c'''' bes''' aes''' ges''' f''' ees''' \ottava #0 | % m.57
  des'''16 c''' bes'' aes'' ges'' f'' ees'' des'' c'' bes' aes' ges' f' ees' des' c' | % m.58
  des'16\fp ees' des' c' des' f' aes' f' des' ees' des' c' des' f' aes' f' | % m.59

  % System 3 (m. 60-62)
  ees'16 f' ees' d'! ees' ges' aes' ges' ees' f' ees' d' ees' ges' aes' ges' | % m.60
  f'16 ges' aes' bes' c'' des'' ees'' f'' ees'' f'' ges'' aes'' bes'' c''' d'''! ees''' | % m.61
  des'''!16 c''' bes'' aes'' ges'' f'' ees'' des''! c'' bes' aes' ges' f' ees' des'! c' | % m.62

  % System 4 (m. 63-65)
  des'16\fp ees' des' c' des' f' aes' f' des' ees' des' c' des' f' aes' f' | % m.63
  ees'16 f' ees' d'! ees' ges' aes' ges' ees' f' ees' d' ees' ges' aes' ges' | % m.64
  f'16 ges' aes' bes' c'' des'' ees'' f'' ees''_\markup { \italic "cresc." } f'' ges'' aes'' bes'' c''' d'''! ees''' | % m.65

  % System 5 (m. 66-68)
  des'''!16 c''' bes'' aes'' ges'' f'' ees'' des''! c'' bes' aes' ges' f' ees' des'! c' | % m.66
  des'16\f f' aes' des'' f'' des'' aes' f' des'_\markup { \italic "dimin." } f' aes' des'' f'' des'' aes' f' | % m.67
  des'16 f' aes' des'' f'' des'' aes' f' des' f' aes' des'' f'' des'' aes' f' | % m.68

  % System 6 (m. 69-71)
  des'16 f' aes' des'' f'' des'' aes' f' des' f' aes' des'' f'' des'' aes' f' | % m.69
  des'16\p ees' des' c' des' ees' des' c' des' ees' des' c' des' ees' des' c' | % m.70
  des'8-. r8 r4 <des'' f'' aes'' des'''>8\ff r8 r4\fermata \bar "|." | % m.71
}

lower = {
  \clef bass
  \key des \major
  \time 4/4

  % Page 1 (p. 31), System 1 (m. 1-2)
  <des f aes>4 r4 <c ges aes>4 r4 | % m.1
  <des f aes>4 r4 <ees ges c'>4 r4 | % m.2

  % System 2 (m. 3-5)
  <f aes des'>4 r4 <ges bes des'>4 r4 | % m.3
  <ges aes ees'>4 r4 <f aes des'>4 r4 | % m.4
  <c ges aes>4 r4 <des f aes>4 r4 | % m.5

  % System 3 (m. 6-8)
  <des ees bes>4 r4 <c ees aes>4 r4 | % m.6
  <ees g! bes des'>1 | % m.7
  <aes c'>4 r4 r2 | % m.8

  % System 4 (m. 9-11)
  <des f aes>4 r4 <c ges aes>4 r4 | % m.9
  <ces des aes>4 r4 <bes, des ges>4 r4 | % m.10
  <aes, ces des f>4 r4 <ges, bes, des ges>4 r4 | % m.11

  % System 5 (m. 12-14)
  <ges, aes, ees>4 r4 <f, aes, des>4 r4 | % m.12
  <ees, ges, aes, c>4 r4 <des, aes, des>4 r4 | % m.13
  <bes,, des, bes,>4 r4 <a,,! cis, e,! a,!>4 r4 | % m.14

  % System 6 (m. 15-17)
  <aes,,! des,! f,! aes,!>4 r4 <c ges aes>4 r4 | % m.15
  <des, f, aes, des>4 r4 r4 aes4( | % m.16
  des'4 aes4 f4 des4) | % m.17

  % Page 2 (p. 32), System 1 (m. 18-20)
  <aes, c ees aes>4 r4 r4 ees4( | % m.18
  aes4 ees4 c4 aes,4) | % m.19
  <des, f, aes, des>4 r4 r4 aes,4( | % m.20

  % System 2 (m. 21-23)
  des4 aes,4 f,4 des,4) | % m.21
  <ees, bes, des ees>2. bes4 | % m.22
  <<
    { des'4( bes4 ees'4 des'4) }
    \\
    { ees1 }
  >> | % m.23

  % System 3 (m. 24-26)
  aes,4 <ees aes c'>4 c4 <ees aes c'>4 | % m.24
  bes,4 <ees g! des'>4 ees,4 <ees bes des'>4 | % m.25
  aes,4 <ees aes c'>4 c4 <ees aes c'>4 | % m.26

  % System 4 (m. 27-29)
  bes,4 <ees g! des'>4 ees,4 <ees bes des'>4 | % m.27
  <aes, aes>8 r8 <ees aes c'>8 r8 <c, c>8 r8 <c e! bes>8 r8 | % m.28
  <des, des>8 r8 <des f aes>8 r8 <a,,! a,!>8 r8 <c ees ges!>8 r8 | % m.29

  % System 5 (m. 30-32)
  <bes,, bes,>8 r8 <bes, des f>8 r8 <des, des>8 r8 <des f bes>8 r8 | % m.30
  <ees, ees>8 r8 <ees aes c'>8 r8 <ees, ees>8 r8 <ees bes des'>8 r8 | % m.31
  <aes, aes>8 r8 <ees aes c'>8 r8 <c, c>8 r8 <c e! bes>8 r8 | % m.32

  % System 6 (m. 33-35)
  <des, des>8 r8 <des f aes>8 r8 <a,,! a,!>8 r8 <c ees ges!>8 r8 | % m.33
  <bes,, bes,>8 r8 <bes, des f>8 r8 <des, des>8 r8 <des f bes>8 r8 | % m.34
  <ees, ees>8 r8 <ees aes c'>8 r8 <ees, ees>8 r8 <ees bes des'>8 r8 | % m.35

  % Page 3 (p. 33), System 1 (m. 36-38)
  <aes, c ees aes>2 <aes, c ees aes>8 r8 \clef treble <aes c' aes'>8 r8 | % m.36
  <bes des' aes'>2 \clef bass <bes, des aes>8 r8 \clef treble <bes des' aes'>8 r8 | % m.37
  <c' ees' aes'>2 \clef bass <c ees aes>8 r8 \clef treble <c' ees' aes'>8 r8 | % m.38

  % System 2 (m. 39-41)
  <des' f' aes'>2 \clef bass <des f aes>8 r8 \clef treble <des' f' aes'>8 r8 | % m.39
  <ees' ges'! aes' c''>2 <aes c' ees' ges'>2 | % m.40
  \clef bass
  <ges aes c' ees'>2 <ees ges aes c'>2 | % m.41

  % System 3 (m. 42-44)
  <aes, c ees ges aes>1~ | % m.42
  <aes, c ees ges aes>1 | % m.43
  <des f aes>4 r4 <c ges aes>4 r4 | % m.44

  % System 4 (m. 45-47)
  <des f aes>4 r4 <ees ges c'>4 r4 | % m.45
  <f aes des'>4 r4 <ges bes des'>4 r4 | % m.46
  <ges aes ees'>4 r4 <f aes des'>4 r4 | % m.47

  % System 5 (m. 48-50)
  <c ges aes>4 r4 <des f aes>4 r4 | % m.48
  <des ees bes>4 r4 <c ees aes>4 r4 | % m.49
  <ees g! bes des'>1 | % m.50

  % System 6 (m. 51-53)
  <aes c'>4 r4 r2 | % m.51
  <des f aes>4 r4 <c ges aes>4 r4 | % m.52
  <ces des aes>4 r4 <bes, des ges>4 r4 | % m.53

  % Page 4 (p. 34), System 1 (m. 54-56)
  <aes, c! ees aes>4 r4 <g,! des ees g!>4 r4 | % m.54
  <ges, aes, ees ges>4 r4 <f, aes, des f>4 r4 | % m.55
  <bes,, des, ges, bes,>4 r4 <c, ees, aes, c>4 r4 | % m.56

  % System 2 (m. 57-59)
  <des, f, aes, des>4 r4 <ges, bes, ees ges>4 r4 | % m.57
  <aes, des f aes>4 r4 <aes,, ees, ges, aes,>4 r4 | % m.58
  <des, f, aes, des>4 r4 << { <f aes>2 } \\ { des4 aes,4 } >> | % m.59

  % System 3 (m. 60-62)
  <<
    { <ees aes>2 <ees aes>2 }
    \\
    { c4 aes,4 c4 aes,4 }
  >> | % m.60
  <des f aes>4 r4 <ges, bes, ees ges>4 r4 | % m.61
  <aes, des f aes>4 r4 <aes,, ees, ges, aes,>4 r4 | % m.62

  % System 4 (m. 63-65)
  <des, f, aes, des>4 r4 << { <f aes>2 } \\ { des4 aes,4 } >> | % m.63
  <<
    { <ees aes>2 <ees aes>2 }
    \\
    { c4 aes,4 c4 aes,4 }
  >> | % m.64
  <des f aes>4 r4 <ges, bes, ees ges>4 r4 | % m.65

  % System 5 (m. 66-68)
  <aes, des f aes>4 r4 <aes,, ees, ges, aes,>4 r4 | % m.66
  <des, f, aes, des>8 r8 aes4( f8-.) r8 <aes,, aes,>8-. r8 | % m.67
  <des, des>8-. r8 aes4( f8-.) r8 <aes,, aes,>8-. r8 | % m.68

  % System 6 (m. 69-71)
  <des, des>8-. r8 aes4( f8-.) r8 <aes,, aes,>8-. r8 | % m.69
  <des, des>8-. r8 <aes, aes>8-. r8 <des, des>8-. r8 <aes, aes>8-. r8 | % m.70
  <des, des>8-. r8 r4 <des aes des' f'>8\arpeggio\sustainOn r8 r4\fermata\sustainOff \bar "|." | % m.71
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
    \tempo 2 = 88
  }
}
