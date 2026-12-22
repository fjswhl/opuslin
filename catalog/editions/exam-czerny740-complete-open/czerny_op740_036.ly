\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 36"
  subtitle = "Light Arm, the Fingers flexible"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

rf = #(make-dynamic-script "rf")

upper = {
  \clef treble
  \key a \major
  \time 6/8
  \tempo "Allegro leggiero." 4. = 58
  \set Staff.beamExceptions = #'()
  \set Staff.baseMoment = #(ly:make-moment 1/8)
  \set Staff.beatStructure = 1,1,1,1,1,1

  % m.1-2 - p.10 sys1
  e'32\pp cis' e' a' cis'' a' cis'' a''
  \ottava #1 cis''' a'' cis''' a''' cis'''' a''' cis''' a''
  \ottava #0 cis''' a'' cis'' a' cis'' a' e' cis' | % m.1
  d'32 b d' gis' b' gis' b' gis''
  \ottava #1 b'' gis'' b'' gis''' b''' gis''' b'' gis''
  \ottava #0 b'' gis'' b' gis' b' gis' d' b | % m.2

  % m.3-4 - p.10 sys2
  d'32 a d' fis' a' fis' a' fis''
  \ottava #1 a'' fis'' a'' fis''' a''' fis''' a'' fis''
  \ottava #0 a'' fis'' a' fis' a' fis' d' a | % m.3
  cis'32 a cis' e' a' e' a' e''
  \ottava #1 a'' e'' a'' e''' a''' e''' a'' e''
  \ottava #0 a'' e'' a' e' a' e' cis' a | % m.4

  % m.5-6 - p.10 sys3
  d'32 b d' gis' b'_\markup { \italic "cresc." } gis' b' gis''
  \ottava #1 b'' gis'' b'' gis''' b''' gis''' b'' gis''
  \ottava #0 b'' gis'' b' gis' b' gis' d' b | % m.5
  e'32\rf cis' e' cis'' e'' cis'' e'' cis'''
  \ottava #1 e''' cis''' e''' cis'''' e'''' cis'''' e''' cis'''
  \ottava #0 e'''_\markup { \italic "dimin." } cis''' e'' cis'' e'' cis'' e' cis' | % m.6

  % m.7-8 - p.10 sys4
  b32\p ais b gis' b' gis' b' gis'' b'' gis'' b'' gis'''
  b''' fis''' b'' fis'' b'' fis'' b' fis' b' fis' b fis | % m.7
  b32 gis b e' b' e' b' gis''
  \ottava #1 b'' e'' b'' gis''' b''' gis''' d''''! b''' gis''' e''' d''' b''
  \ottava #0 gis'' e'' d'' b' | % m.8

  % m.9-10 - p.10 sys5
  e'32 cis' e' a' cis'' a' cis'' a''
  \ottava #1 cis''' a'' cis''' a''' cis'''' a''' cis''' a''
  \ottava #0 cis''' a'' cis'' a' cis'' a' e' cis' | % m.9
  d'32 b d' gis' b' gis' b' gis''
  \ottava #1 b'' gis'' b'' gis''' b''' gis''' b'' gis''
  \ottava #0 b'' gis'' b' gis' b' gis' d' b | % m.10

  % m.11-12 - p.11 sys1
  d'32 a d' fis' a' fis' a' fis''
  \ottava #1 a'' fis'' a'' fis''' a''' fis''' a'' fis''
  \ottava #0 a'' fis'' a' fis' a' fis' d' a | % m.11
  cis'32_\markup { \italic "cresc." } a cis' e' a' e' a' e''
  \ottava #1 a'' e'' a'' e''' a''' e''' a'' e''
  \ottava #0 a'' e'' a' e' a' e' cis' a | % m.12

  % m.13-14 - p.11 sys2
  d'32 a d' fis' d' a' d'' fis'' d'' fis'' d''' fis'''
  d''' fis''' d''' a'' fis'' a'' fis'' d'' fis' a' fis' a | % m.13
  fis'32_\markup { \italic "dimin." } b d' fis' b' d'' fis'' d''' b'' d''' b'' fis''
  e'' cis'' e'' cis'''
  \ottava #1 e''' cis''' e''' cis'''' e'''' cis'''' e''' cis''' | % m.14

  % m.15-16 - p.11 sys3
  d'''32 a'' d''' fis''' a''' d'''' a''' fis'''
  \ottava #0 d''' a'' fis'' d''
  b' gis' b' gis'' b'' gis'' b'' e''' gis''' e''' b'' gis'' | % m.15
  cis'''32 e''' cis''' a'' e'' a'' e'' cis'' a' cis'' a' e'
  cis' a' e' cis' \stemUp a[ e' cis' \change Staff = "lower" a]
  e[ a cis' e'] \change Staff = "upper" \stemNeutral | % m.16

  % m.17-18 - p.11 sys4
  b32\p a b a' b' a' b' a''
  \ottava #1 b'' a'' b'' a''' b''' a''' b'' a''
  \ottava #0 b'' a'' b' a' b' a' b a | % m.17
  gis32 b e' gis' e' gis' e'' gis'' e'' gis'' e''' gis'''
  e''' gis''' e''' b'' gis'' b'' gis'' e'' gis' b' gis' b | % m.18

  % m.19-20 - p.11 sys5
  dis'32 b dis' a' fis' b' dis'' a'' fis'' b'' dis''' a'''
  dis''' cis''' b'' cis'''
  \ottava #1 dis''' e''' fis''' gis''' a''' b''' cis'''' dis'''' | % m.19
  e''''32 b''' gis''' e''' gis''' b''' e''' b'' e''' gis''' b'' gis''
  \ottava #0 b'' d''' gis'' e'' b' e'' gis' e' d'! e' b e' | % m.20

  % m.21-22 - p.12 sys1
  cis'32_\markup { \italic "cresc." } e' a' cis'' a' cis'' a'' cis'''
  \ottava #1 a'' cis''' a''' cis'''' a''' cis'''' cis''' a''
  \ottava #0 cis''' a'' cis'' a' cis'' a' e' cis' | % m.21
  fis32 a d' fis' d' fis' d'' fis'' d'' fis'' d''' fis'''
  d''' fis''' d''' a'' fis'' a'' fis'' d'' fis' a' fis' a | % m.22

  % m.23-24 - p.12 sys2
  cis'32\p e' cis'' a' e'' cis''' a'' e'' cis'' a' e' cis'
  b e' b' gis' e'' d''' b'' gis'' e'' d'' b' gis' | % m.23
  a'32 a'' e'' cis'' a'_\markup { \italic "dolce." } e' cis' a
  bis e' e'' e' cis' e' e'' e' cis' e' e'' e' cis' e' e'' e' | % m.24

  % m.25-26 - p.12 sys3
  d'32 e' d'' e' d' e' d'' e' cis' e' cis'' e'
  b e' b' e' a e' b' e' b e' b' e' | % m.25
  cis'32 e' a' cis'' a' cis'' a' e' bis e' b' e'
  cis' e' a' cis'' a' cis'' a' e' cis' e' cis'' e' | % m.26

  % m.27-28 - p.12 sys4
  d'32 e' b' d'' b' d'' b' e' cis' e' cis'' e'
  b e' b' e' a e' b' e' b e' b' e' | % m.27
  cis'32_\markup { \italic "cresc." } e' a' cis'' a' cis'' a'' cis'''
  \ottava #1 a'' cis''' a''' cis'''' b''' d'''' gis''' e'''
  \ottava #0 b'' d''' gis'' e'' b' d'' gis' e' | % m.28

  % m.29-31 - p.12 sys5
  cis'32_\markup { \italic "cresc." } e' a' cis'' a' cis'' a'' cis'''
  \ottava #1 a'' cis''' a''' cis'''' b''' d'''' gis''' e'''
  \ottava #0 b'' d''' gis'' e'' b' d'' gis' e' | % m.29
  cis'32\f e' a' cis'' a' cis'' a'' cis'''
  \ottava #1 a''_\markup { \italic "cresc." } cis''' a''' cis'''' e'''' cis'''' e''' cis'''
  \ottava #0 a'' e'' cis'' a' e' cis' a \change Staff = "lower" \stemUp e \change Staff = "upper" \stemNeutral | % m.30
  r8 <a' cis'' e'' a''>8\sf^! r8 r4 r8 \bar "|." | % m.31
}

lower = {
  \clef bass
  \key a \major
  \time 6/8

  % m.1-2 - p.10 sys1
  <<
    { e4_( a8 e4 cis'8^!_-) } \\
    { << a,2. { s4.\sustainOn s4 s8\sustainOff } >> }
  >> | % m.1
  <<
    { d4_( gis8 d4 b8^!_-) } \\
    { << e,2. { s4.\sustainOn s4 s8\sustainOff } >> }
  >> | % m.2

  % m.3-4 - p.10 sys2
  <<
    { r8 <d fis>8_( a8 d'4 fis8_!) } \\
    { <fis, d>2._\markup { \italic "sempre armonioso." } }
  >> | % m.3
  <<
    { r8 e8_( cis'8 a8 e8 cis8_!) } \\
    { <a,, a,>2. }
  >> | % m.4

  % m.5-6 - p.10 sys3
  <<
    { d4_( gis8 <gis, d>4 b8^!_-) } \\
    { e,2. }
  >> | % m.5
  <<
    { g!4 cis'8 e'4_- g8 } \\
    { <ais, e>4.~ <ais, e>4 ais,8 }
  >> | % m.6

  % m.7-8 - p.10 sys4
  <<
    { r8 <gis! b>8_( e'8_-) r8 <a dis'>8_( dis8) } \\
    { <b,, b,>4. <b,, b,>4. }
  >> | % m.7
  <<
    { r8 <e gis>8_( b8 d'!8 b8 gis8) } \\
    { <e,, e,>2. }
  >> | % m.8

  % m.9-10 - p.10 sys5
  <<
    { r8 e8_( cis'8 <a, e>4 cis'8^!_-) } \\
    { <a,, a,>2. }
  >> | % m.9
  <<
    { r8 d8_( b8 <gis, d>4 b8^!_-) } \\
    { <e,, e,>2. }
  >> | % m.10

  % m.11-12 - p.11 sys1
  <<
    { r8 <d fis>8_( a8 d'8 a8 fis8) } \\
    { <fis, d>2. }
  >> | % m.11
  <<
    { r8 <a, e>8_( cis'8 a8 g!8 e8) } \\
    { <a,, a,>2. }
  >> | % m.12

  % m.13-14 - p.11 sys2
  <<
    { r8 <d a>8_( d'8_- a4-> <d a>8) } \\
    { <d, d>2. }
  >> | % m.13
  <<
    { r8 <b, fis>8_( d'8_-) r8 <cis e a>8_( cis'8) } \\
    { <b,, b,>4. <cis, cis>4. }
  >> | % m.14

  % m.15-16 - p.11 sys3
  <<
    { r8 <fis a d'>8_( fis'8_-) r8 <e gis e'>8_( b8) } \\
    { <d, d>4. <d, d>4. }
  >> | % m.15
  <<
    { r8 cis8_( e8 \stemDown a8 e8 cis8) \stemNeutral } \\
    { <a,, a,>2. }
  >> | % m.16

  % m.17-18 - p.11 sys4
  <<
    { r8 <dis fis>8_( a8 fis'4-> dis8) } \\
    { <dis, dis>2. }
  >> | % m.17
  <<
    { r8 gis8_( e'8_- b4_- gis8) } \\
    { <e, e>2. }
  >> | % m.18

  % m.19-20 - p.11 sys5
  <<
    { r8 <fis a>8_( fis'8_- b8 a8 fis8) } \\
    { <b,, b,>2. }
  >> | % m.19
  <<
    { r8 <gis b>8_( e'8_- d'!8 b8 <e gis>8) } \\
    { <e, e>2. }
  >> | % m.20

  % m.21-22 - p.12 sys1
  <<
    { r8 <a, e>8_( cis'8 a4 e8) } \\
    { <a,, a,>2. }
  >> | % m.21
  <<
    { r8 <d a>8_( d'8_- a4\> fis8\!) } \\
    { <d, d>2. }
  >> | % m.22

  % m.23-24 - p.12 sys2
  <<
    { r8 <a cis' e'>8_( e8) r8 <gis b d'>8_( e8) } \\
    { <e, e>4. <e, e>4. }
  >> | % m.23
  <a,, a,>8 r8 <gis, e gis>8
  <<
    { a8^( e8 ais8) } \\
    { a,4\< ais,8\! }
  >> | % m.24

  % m.25-26 - p.12 sys3
  <<
    { b8^( e8 a!8) e4 e8 } \\
    { b,4\> a,!8\! e,4 e,8 } \\
    { s4. \voiceThree gis,8_( fis,8 gis,8) }
  >> | % m.25
  <<
    { a8^( e8 gis8 a8 e8 ais8) } \\
    { a,4 gis,8 a,4\< ais,8\! }
  >> | % m.26

  % m.27-28 - p.12 sys4
  <<
    { b8^( e8 a!8) e4 e8 } \\
    { b,4\> a,!8\! e,4 e,8 } \\
    { s4. \voiceThree gis,8_( fis,8 gis,8) }
  >> | % m.27
  <a, a>8\sustainOn <a cis'>8[( e8-.)]\sustainOff
  <e, e>8\sustainOn <gis d'>8[( e8-.)]\sustainOff | % m.28

  % m.29-31 - p.12 sys5
  <a, a>8\sustainOn <a cis'>8[( e8-.)]\sustainOff
  <e, e>8\sustainOn <gis d'>8[( e8-.)]\sustainOff | % m.29
  a,8\sustainOn( e8 cis8 a,8 e,8 cis,8) | % m.30
  <a,, a,>8\ff^!_! <a, e a cis'>8^! r8 r4 r8\sustainOff \bar "|." | % m.31
}

\score {
  \new PianoStaff <<
    \new Staff = "upper" \upper
    \new Staff = "lower" \lower
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "upper" \upper
      \new Staff = "lower" \lower
    >>
  }
  \midi {
    \tempo 4. = 58
  }
}
