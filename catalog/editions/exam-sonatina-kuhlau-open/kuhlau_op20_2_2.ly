\version "2.26.0"

\header {
  title = "Sonatina in G major, Op. 20 No. 2 — II. Adagio e sostenuto"
  composer = "Friedrich Kuhlau (1786–1832)"
  tagline = ##f
}

upper = {
  \clef treble
  \key ees \major
  \time 2/4
  \tempo "Adagio e sostenuto"

  g'4--\p_\markup { \italic "con espress." }( f'8 g') | % m.1
  aes'8..(\< bes'64 c''64 bes'8-.)\! r16. g'32-. | % m.2
  g'8..--( aes'64 g'64 f'8-. g'-.) | % m.3
  fis'4(\> g'8-.)\! r | % m.4
  <g' bes'>4(\< <f' aes'>8 <g' bes'> | % m.5
  <aes' c''>4~\> <aes' c''>16 <g' bes'> <f' aes'> <ees' g'>)\! | % m.6
  <d' f'>8-.\p(\< d'-. <d' aes'>-.\> <ees' g'>-.)\! | % m.7

  <d' f'>8-.(\< bes'8~ bes'16 c''32 bes' bes'32 aes' g' aes'\! | % m.8
  g'4--)(\< f'8 g')\! | % m.9
  \appoggiatura bes'8 aes'8..\trill(\< g'64 aes'64 bes'8-.)\! r16. g'32-. | % m.10
  g'8..--( aes'64 g'64 f'8-. g'-.) | % m.11
  fis'4(\> g'8-.)\! r | % m.12
  <g' bes'>4(\cresc <f' aes'>8 <g' bes'>) | % m.13
  << { \voiceOne c''8(\> d'' ees'')\! } \new Voice { \voiceTwo aes'4 g'8 } >> \oneVoice r16. <ees' g'>32-. | % m.14

  <d' f'>8..--( <c' ees'>64 <d' f'>64 <ees' g'>8-. c'16. d'32-. | % m.15
  ees'8-.)\mf <g g'>16.-- <g g'>32-- <g g'>8-- <g g'>-- | % m.16
  c''4\p(\< ees''8 g'')\! | % m.17
  aes''8--(\>~ aes''32 f'' d'' c'' b'8-.)\! r16. c''32( | % m.18
  c''32\< b' d'' c'' ees'' d'' f'' ees''\! g''16--\> ees'' f'' d''\! | % m.19

  c''8--~ c''32 b' d'' c'' c''8-.) r | % m.20
  bes'4(\< des''8 f'')\! | % m.21
  ges''8--(\>~ ges''32 ees'' c'' bes' a'8-.)\! r16. bes'32( | % m.22
  bes'32\< a' c'' bes' des'' c'' ees'' des''\! f''16--\> des'' ees'' c''\! | % m.23

  bes'8--~ bes'32 aes' c'' bes' bes'8-.) r16. bes'32( | % m.24
  bes'32\< aes' c'' bes'\! c''\> bes' aes' g')\! fis'16-.(\> <ees' fis'>-. <d' fis'>-. <c' fis'>-. | % m.25
  <b g'>8-.)\! d''8(\p\< ees'' e'' | % m.26
  f''8[ fis'' g''-.]) << { \voiceOne g''8~ } \new Voice { \voiceTwo des''8 } >> | % m.27
  << { \voiceOne g''8 f''4 ees''8~\! } \new Voice { \voiceTwo c''8 ces'' bes' a' } >> | % m.28

  << { \voiceOne ees''32 } \new Voice { \voiceTwo bes'32 } >> \oneVoice ees''32[\< g'' f'']\! ees''32[\> d'' c'' bes'-.]\! r32 bes'32[\< d'' c'']\! bes'32[\> c'' aes' bes']\! | % m.29
  g'4--\p( f'8 g') | % m.30
  aes'8..(\< bes'64 c''64 bes'8-.)\! r16. g'32-. | % m.31
  g'8..--( aes'64 g'64 f'8-. g'-.) | % m.32
  fis'4(\> g'8-.)\! r | % m.33
  <g' bes'>4(\< <f' aes'>8 <g' bes'> | % m.34

  <aes' c''>4~\> <aes' c''>16 <g' bes'> <f' aes'> <ees' g'>)\! | % m.35
  <d' f'>8-.\p(\< d'-. <d' aes'>-.\> <ees' g'>-.)\! | % m.36
  <d' f'>8-.(\< bes'8~ bes'16 c''32 bes' bes'32 aes' g' aes'\! | % m.37
  g'4--)(\< f'8 g')\! | % m.38
  \appoggiatura bes'8 aes'8..\trill(\< g'64 aes'64 bes'8-.)\! r16. g'32-. | % m.39
  g'8..--( aes'64 g'64 f'8-. g'-.) | % m.40
  fis'4(\> g'8-.)\! r | % m.41

  <g' bes'>4(\cresc <f' aes'>8 <g' bes'>) | % m.42
  << { \voiceOne c''8(\> d'' ees'')\! } \new Voice { \voiceTwo aes'4 g'8 } >> \oneVoice r16. <ees' g'>32-.\p | % m.43
  <d' f'>8..--( <c' ees'>64 <d' f'>64 <ees' g'>8-. d'8-.) | % m.44
  ees'4(\> f'8-.)\! r | % m.45
  ees''4(\pp f''8-.) r | % m.46
  ees'4\mf ees'8\dim ees'\! | % m.47
  ees'4\p <g' ees''>8..\mf <g bes ees' g'>32-. | % m.48
  <g bes ees' g'>2\fermata \bar "|." | % m.49
}

lower = {
  \clef bass
  \key ees \major
  \time 2/4

  <ees bes>4( <d bes>8 <ees bes>-. | % m.1
  <e bes>4 <f bes>8-.) r16. <ees bes>32-. | % m.2
  <d bes>4( <c bes>8 <d bes>-. | % m.3
  <d bes>4 <ees bes>8-.) r | % m.4
  << { ees4( d8 des } \\ { ees,4 ees,8 ees, } >> | % m.5
  << { c8 d ees) r } \\ { ees,4~ ees,8-. r } >> | % m.6
  <aes bes>8-.( <g bes>-. <f bes>-. <ees bes>-.) | % m.7

  <bes, bes>8-. r r4 | % m.8
  <ees bes>4( <d bes>8 <ees bes>-. | % m.9
  \grace s8 <e bes>4 <f bes>8-.) r16. <ees bes>32-. | % m.10
  <d bes>4( <c bes>8 <d bes>-. | % m.11
  <d bes>4 <ees bes>8-.) r | % m.12
  << { ees4( d8 des } \\ { ees,4 ees,8 ees, } >> | % m.13
  << { c8 ces bes,) r } \\ { ees,4~ ees,8-. r } >> | % m.14

  r8 bes4 <bes, f aes>16.( <f aes>32 | % m.15
  <ees g>8-.) <g,, g,>16.-- <g,, g,>32-- <g,, g,>8-- <g,, g,>-- | % m.16
  r16\pp \clef treble <c' ees' g'>16-.( <c' ees' g'>-. <c' ees' g'>-.) r16 <c' ees' g'>16-.( <c' ees' g'>-. <c' ees' g'>-.) | % m.17
  r16 <c' d' f'>16-.( <c' d' f'>-. <c' d' f'>-.) r16 <c' ees' g'>16-.( <c' ees' g'>-. <c' ees' g'>-.) | % m.18
  <c' ees' g'>8 r r4 \clef bass | % m.19

  r16 <g c' ees'>16-.( <g c' ees'>-. <g c' ees'>-.) r16 <g c' ees'>16-.( <g c' ees'>-. <g c' ees'>-.) | % m.20
  r16 <bes des' f'>16-.( <bes des' f'>-. <bes des' f'>-.) r16 <des' f' bes'>16-.( <des' f' bes'>-. <des' f' bes'>-.) | % m.21
  r16 <bes c' ees'>16-.( <bes c' ees'>-. <bes c' ees'>-.) r16 <des' f' bes'>16-.( <des' f' bes'>-. <des' f' bes'>-.) | % m.22
  <des' f' bes'>8 r r4 | % m.23

  r16 <f bes des'>16-.( <f bes des'>-. <f bes des'>-.) r16 <f bes des'>16-.( <f bes des'>-. <f bes des'>-.) | % m.24
  <aes d'>8 r <g, g>4->( | % m.25
  <g, g>8-.) \clef treble b'8( c'' bes' | % m.26
  a'8 <aes' c''> <g' b'> <e' bes'> | % m.27
  <f' a'>8 <d' aes'> <ees' g'> <c' ges'> | % m.28

  <bes g'>8-.) r <bes d' f' aes'>8 r \clef bass | % m.29
  <ees bes>4( <d bes>8 <ees bes>-. | % m.30
  <e bes>4 <f bes>8-.) r16. <ees bes>32-. | % m.31
  <d bes>4( <c bes>8 <d bes>-. | % m.32
  <d bes>4 <ees bes>8-.) r | % m.33
  << { ees4( d8 des } \\ { ees,4 ees,8 ees, } >> | % m.34

  << { c8 d ees) r } \\ { ees,4~ ees,8-. r } >> | % m.35
  <aes bes>8-.( <g bes>-. <f bes>-. <ees bes>-.) | % m.36
  <bes, bes>8-. r r4 | % m.37
  <ees bes>4( <d bes>8 <ees bes>-. | % m.38
  \grace s8 <e bes>4 <f bes>8-.) r16. <ees bes>32-. | % m.39
  <d bes>4( <c bes>8 <d bes>-. | % m.40
  <d bes>4 <ees bes>8-.) r | % m.41

  << { ees4( d8 des } \\ { ees,4 ees,8 ees, } >> | % m.42
  << { c8 ces bes,) r } \\ { ees,4~ ees,8-. r } >> | % m.43
  r8 bes4 <bes, f aes>8-. | % m.44
  <ees g bes>4( <d f aes>8-.) r \clef treble | % m.45
  <bes ees' g'>4( <d' f'>8-.) r \clef bass | % m.46
  << { <g bes>4 <g bes>8 <g bes> } \\ { <bes,, bes,>4 <bes,, bes,>8 <bes,, bes,> } >> | % m.47
  <ees, ees>4 <ees bes>8..\sustainOn <ees, ees>32-. | % m.48
  <ees, ees>2\fermata\sustainOff \bar "|." | % m.49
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
    \tempo 8 = 72
  }
}
