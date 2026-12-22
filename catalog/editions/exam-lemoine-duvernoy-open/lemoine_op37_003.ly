\version "2.26.0"

\header {
  title = "Études enfantines, Op. 37 — No. 3"
  composer = "Henry Lemoine (1786-1854)"
  tagline = ##f
}

rh = {
  \clef treble
  \key c \major
  \time 3/4
  \tempo "Moderato" 4 = 104

  % mm. 1-8
  e''4\p_\markup { \italic "legato." }( g''4 f''4 | % m.1
  e''2\> d''4\! | % m.2
  c''4\< d''4 e''4\! | % m.3
  f''2\> d''4)\! | % m.4
  e''4( g''4 f''4 | % m.5
  e''2\< d''4 | % m.6
  c''4\> d''4 b'4 | % m.7
  c''4)\! r4 r4 | % m.8

  % mm. 9-16
  <<
    {
      \voiceOne
      d''4\f\<( g''4) g''4\! | % m.9
      g''4\>( fis''8[ e''] d''4)\! | % m.10
      d''4\<( g''4) g''4\! | % m.11
      g''4\>( fis''8[ e''] d''4)\! | % m.12
      d''4_\markup { \italic "cresc." }( g''4 fis''4 | % m.13
      e''4 dis''4 e''4 | % m.14
    }
    \new Voice {
      \voiceTwo
      b'2. | % m.9
      c''2. | % m.10
      b'2. | % m.11
      c''2. | % m.12
      b'2. | % m.13
      c''2. | % m.14
    }
  >>
  \oneVoice
  <d'' fis''>4) <d'' fis''>4-. <d'' fis''>4-. | % m.15
  <b' g''>4\> r4 r4\! | % m.16

  % mm. 17-24
  g''4\p( b'4 d''4 | % m.17
  d''4\< c''4 e''4\! | % m.18
  g''4\> f''4 e''4 | % m.19
  e''2 d''4)\! | % m.20
  g''4( b'4 d''4 | % m.21
  d''4 c''8[_\markup { \italic "cresc." } b'8 c''8 ees''8] | % m.22
  g''4^\markup { \italic "rall." }\> f''4 ees''4\! | % m.23
  d''2) r4\fermata | % m.24

  % mm. 25-32
  e''4^\markup { \italic "a tempo" }\p( g''4 f''4 | % m.25
  e''2 d''4 | % m.26
  c''4 d''4 e''4 | % m.27
  f''2 d''4) | % m.28
  e''4( g''4 f''4 | % m.29
  e''2 d''4 | % m.30
  c''4 d''4 b'4 | % m.31
  c''4) r4 c''4( | % m.32

  % mm. 33-40
  bes''2\mf c''4 | % m.33
  a''2 f''8[ c''8] | % m.34
  b'4-.)\< b'4-. b'4-.\! | % m.35
  c''8[\f( e''8] g''8-.) r8 c''4-.\p( | % m.36
  bes''2 c''4 | % m.37
  a''2 f''8[ c''8] | % m.38
  b'4-.) b'4-. b'4-. | % m.39
  c''8-. r8 <c'' e''>2\f-^~ | % m.40

  % mm. 41-48
  <c'' e''>4 <c'' e''>4-. <c'' e''>4-. | % m.41
  <c'' e''>8-. r8 <c'' e''>2-^~ | % m.42
  <c'' e''>4 <c'' e''>4-. <c'' e''>4-. | % m.43
  <c'' f''>8-. r8 <c'' f''>2-^~ | % m.44
  <c'' f''>4 <c'' f''>4-. <c'' f''>4-. | % m.45
  <c'' e''>4-. r4 r4 | % m.46
  <g' b' d''>4-.-> r4 r4 | % m.47
  <g' c''>4-.-> r4 r4 | % m.48

  % mm. 49-56
  \mergeDifferentlyHeadedOn
  <<
    { \voiceOne d''8\p([ g''8 a''8 g''8 a''8 g''8] }
    \new Voice { \voiceTwo d''2. }
  >> \oneVoice | % m.49
  e''4) r4 r4 | % m.50
  <<
    { \voiceOne e''8([ d''8 e''8 d''8 e''8 d''8] }
    \new Voice { \voiceTwo b'2. }
  >> \oneVoice | % m.51
  c''4) r4 r4 | % m.52
  <c'' e'' g'' c'''>2\f r4 | % m.53
  <c'' e'' g'' c'''>2 r4 | % m.54
  <e' g' c''>4-.\ff <e' g' c''>4-. <e' g' c''>4-. | % m.55
  <e' g' c''>2 r4 | % m.56
  \bar "|."
}

lh = {
  \clef treble
  \key c \major
  \time 3/4

  % mm. 1-8
  c'8[ g'8 e'8 g'8 d'8 g'8] | % m.1
  c'8[ g'8 fis'8 g'8 f'!8 g'8] | % m.2
  e'8[ g'8 d'8 g'8 c'8 g'8] | % m.3
  d'8[ g'8 fis'8 g'8 b8 g'8] | % m.4
  c'8[ g'8 e'8 g'8 d'8 g'8] | % m.5
  c'8[ g'8 fis'8 g'8 f'!8 g'8] | % m.6
  e'8[ g'8 f'8 g'8 d'8 g'8] | % m.7
  e'4 g'8[ e'8] c'8-. r8 | % m.8

  % mm. 9-16
  \clef bass
  <g d'>2. | % m.9
  <a d'>2. | % m.10
  <g d'>2. | % m.11
  <a d'>2. | % m.12
  <g d'>2. | % m.13
  c'2. | % m.14
  d'4 d4 d'4~ | % m.15
  <<
    { \voiceOne d'4 s2 }
    \new Voice { \voiceTwo g4 g4 g4 }
  >> \oneVoice | % m.16

  % mm. 17-24
  <<
    {
      r4 d'4 f'4 | % m.17
      r4 e'4 c'4 | % m.18
      r4 d'4 c'4 | % m.19
      r4 c'4 b4 | % m.20
      r4 d'4 f'4 | % m.21
      r4 ees'2~ | % m.22
      ees'4 d'4 c'4 | % m.23
      b4( g8-.) r8
    }
    \\
    {
      g2. | % m.17
      g2. | % m.18
      g2. | % m.19
      g2. | % m.20
      g2. | % m.21
      g2.~ | % m.22
      g2. | % m.23
      g4 r4
    }
  >>
  \clef treble g'4\fermata | % m.24

  % mm. 25-32
  c'8[ g'8 e'8 g'8 d'8 g'8] | % m.25
  c'8[ g'8 fis'8 g'8 f'!8 g'8] | % m.26
  e'8[ g'8 d'8 g'8 c'8 g'8] | % m.27
  d'8[ g'8 fis'8 g'8 b8 g'8] | % m.28
  c'8[ g'8 e'8 g'8 d'8 g'8] | % m.29
  c'8[ g'8 fis'8 g'8 f'!8 g'8] | % m.30
  e'8[ g'8 f'8 g'8 d'8 g'8] | % m.31
  e'8[ g'8] c'8 r8 r4 | % m.32

  % mm. 33-40
  <<
    { e'8([ g'8~] g'2)^\markup { \italic "ten." } }
    \\
    { r4 c'2 }
  >> | % m.33
  <<
    { f'8([ a'8~] a'2)^\markup { \italic "ten." } }
    \\
    { r4 c'2 }
  >> | % m.34
  <<
    { r8 d'8([ g'8 f'8 g'8 f'8] | e'2) r4 }
    \\
    { s8 d'8~ d'2 | c'2 r4 }
  >> | % mm. 35-36
  <<
    { e'8([ g'8~] g'2) }
    \\
    { r4 c'2 }
  >> | % m.37
  <<
    { f'8([ a'8~] a'2) }
    \\
    { r4 c'2 }
  >> | % m.38
  <<
    { r8 d'8[ g'8 f'8 g'8 f'8] }
    \\
    { s8 d'8~ d'2 }
  >> | % m.39
  <c' e'>8-. r8 r4 \clef bass g'8([ f'8] | % m.40

  % mm. 41-48
  e'8[ f'8 g'8 f'8 e'8 d'8] | % m.41
  c'8-.) r8 r4 e'8([ d'8] | % m.42
  c'8[ d'8 e'8 d'8 c'8 b8] | % m.43
  a8-.) r8 r4 a8([ g8] | % m.44
  f8[ g8 a8 f8 g8 a8] | % m.45
  g4) r4 r4 | % m.46
  <g d' f'>4-.-> r4 r4 | % m.47
  <c' e'>4-.-> r4 r4 | % m.48

  % mm. 49-56
  \clef treble
  <g' b'>2.( | % m.49
  c''4) r4 r4 | % m.50
  \clef bass
  <g f'>2.( | % m.51
  <c' e'>4) r4 r4 | % m.52
  <c g>2 r4 | % m.53
  <c g>2 r4 | % m.54
  c4-. g4-. e4-. | % m.55
  c2 r4 | % m.56
  \bar "|."
}

music = \new PianoStaff <<
  \new Staff = "rh" \rh
  \new Staff = "lh" \lh
>>

\score {
  \music
  \layout {}
}

\score {
  \unfoldRepeats \music
  \midi {
    \tempo 4 = 104
  }
}
