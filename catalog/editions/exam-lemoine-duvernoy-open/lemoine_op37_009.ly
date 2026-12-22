\version "2.26.0"

\header {
  title = "Études enfantines, Op. 37 — No. 9"
  composer = "Henry Lemoine (1786-1854)"
  tagline = ##f
}

rh = {
  \clef treble
  \key c \major
  \time 6/8
  \tempo "Allegretto" 4. = 84

  % mm. 1-8
  c'4.\ff_\markup { \italic "ben marcato." }^^ d'4.^^ | % m.1
  e'8-.[ c'8-. g'8-.] f'8-.[ d'8-. g'8-.] | % m.2
  e'8-.[ c'8-. g'8-.] f'8-.[ d'8-. g'8-.] | % m.3
  e'8-.[ c'8-. e'8-.] g'4^^ r8 | % m.4
  <<
    {
      \voiceOne
      c''4.\p\( b'4. | % m.5
      c''4. b'4. | % m.6
      c''8[\< g'8 c''8] e''8[ b'8 c''8]\! | % m.7
      e''4.->( d''8-.)\) r8 r8 | % m.8
    }
    \new Voice {
      \voiceTwo
      g'2.~ | % m.5
      g'2.~ | % m.6
      g'8 g'4~ g'4.~ | % m.7
      g'4.~ g'8 r8 r8 | % m.8
    }
  >>
  \oneVoice

  % mm. 9-16
  c'4.\ff^^ d'4.^^ | % m.9
  e'8-.[ c'8-. g'8-.] f'8-.[ d'8-. g'8-.] | % m.10
  e'8-.[ c'8-. g'8-.] f'8-.[ d'8-. g'8-.] | % m.11
  e'8-.[ c'8-. e'8-.] g'4^^ r8 | % m.12
  d''4.\p( c''4. | % m.13
  b'4. c''4. | % m.14
  d''8[ a'8 c''8] b'8[ d''8 b'8] | % m.15
  c''8[ g'8 e''8] c''4) r8 | % m.16

  % mm. 17-24
  g''4.\ff-^ f''4.-^ | % m.17
  e''8-.[ d''8-. c''8-.] d''8-.[ g''8-. f''8-.] | % m.18
  e''8-.[ d''8-. c''8-.] d''8-.[ g''8-. f''8-.] | % m.19
  e''8-.[ d''8-. e''8-.] c''4-^ r8 | % m.20
  f''4.-^ e''4.-^ | % m.21
  d''8-.[ c''8-. b'8-.] c''8-.[ f''8-. e''8-.] | % m.22
  d''8-.[ c''8-. b'8-.] c''8-.[ f''8-. e''8-.] | % m.23
  d''8-.[ c''8-. d''8-.] b'4-^ r8 | % m.24

  % mm. 25-32
  g''4.\p_\markup { \italic "ben sosten." }( fis''4. | % m.25
  e''4. d''4. | % m.26
  a'4. fis'4. | % m.27
  g'8[ b'8 a'8] g'8-.) r8 r8 | % m.28
  g''8_\markup { \italic "legato" }([ a''8 g''8] fis''8[ g''8 fis''8] | % m.29
  e''8[ fis''8 e''8] c''8[ d''8 c''8] | % m.30
  a'8[ b'8 a'8] g'8[ fis'8 a'8] | % m.31
  g'4.~ g'8-.) r8 r8 | % m.32

  % mm. 33-40
  <<
    {
      \voiceOne
      r8 b'8([ c''8 d''8 c''8 b'8]) | % m.33
      r8 c''8(_\markup { \italic "cresc." }[ d''8 e''8 d''8 c''8]) | % m.34
      r8 d''8([ e''8 f''8 e''8 d''8]) | % m.35
      r8 e''8([ f''8 g''8 f''8 e''8]) | % m.36
      r8 f''8([ g''8 a''8 g''8 f''8]) | % m.37
    }
    \new Voice {
      \voiceTwo
      g'2. | % m.33
      g'2. | % m.34
      b'2. | % m.35
      c''2. | % m.36
      d''2. | % m.37
    }
  >>
  \oneVoice
  b'4.\<( c''8[ d''8 e''8]\! | % m.38
  f''8[\> g''8 f''8] e''8[ f''8 e''8]\! | % m.39
  d''4. g''8-.) r8 r8 | % m.40

  % mm. 41-48
  c'4.\ff^^ d'4.^^ | % m.41
  e'8-.[ c'8-. g'8-.] f'8-.[ d'8-. g'8-.] | % m.42
  e'8-.[ c'8-. g'8-.] f'8-.[ d'8-. g'8-.] | % m.43
  e'8-.[ c'8-. e'8-.] g'4^^ r8 | % m.44
  c''4\p( g'8) b'4( g'8) | % m.45
  c''4( g'8) b'4( g'8)~ | % m.46
  <<
    \new Voice {
      \voiceOne
      c''8\([ g'8 c''8] e''8[ b'8 c''8] | % m.47
      e''4.->( d''8-.)\) r8 r8 | % m.48
    }
    {
      \voiceTwo
      g'8 g'4~ g'4.~ | % m.47
      g'4.~ g'8 r8 r8 | % m.48
    }
  >>
  \oneVoice

  % mm. 49-56
  c'4.\ff^^ d'4.^^ | % m.49
  e'8-.[ c'8-. g'8-.] f'8-.[ d'8-. g'8-.] | % m.50
  e'8-.[ c'8-. g'8-.] f'8-.[ d'8-. g'8-.] | % m.51
  e'8-.[ c'8-. e'8-.] g'4^^ r8 | % m.52
  d''4.\p( c''4. | % m.53
  b'4.\< c''4. | % m.54
  d''8[ a'8 c''8]\! b'8[\> d''8 b'8] | % m.55
  c''8[ g'8 e''8] c''4)\! r8 | % m.56
  \bar "|."
}

lh = {
  \clef bass
  \key c \major
  \time 6/8

  % mm. 1-8
  c4.^^ d4.^^ | % m.1
  e8-.[ c8-. g8-.] f8-.[ d8-. g8-.] | % m.2
  e8-.[ c8-. g8-.] f8-.[ d8-. g8-.] | % m.3
  e8-.[ c8-. e8-.] g4^^ r8 | % m.4
  \clef treble
  <c' e'>4.( <d' f'>4. | % m.5
  <c' e'>4. <d' f'>4. | % m.6
  <c' e'>4.)~ <c' e'>8 r8 r8 | % m.7
  \clef bass
  <<
    { \voiceOne c'4.->( b8-.) r8 r8 }
    \new Voice { \voiceTwo g4.~ g8 r8 r8 }
  >> \oneVoice | % m.8

  % mm. 9-16
  c4.^^ d4.^^ | % m.9
  e8-.[ c8-. g8-.] f8-.[ d8-. g8-.] | % m.10
  e8-.[ c8-. g8-.] f8-.[ d8-. g8-.] | % m.11
  e8-.[ c8-. e8-.] g4^^ r8 | % m.12
  \clef treble
  r8 <f' aes'>8-.[ <f' aes'>8-.] r8 <f' aes'>8-.[ <f' aes'>8-.] | % m.13
  r8 <f' g'>8-.[ <f' g'>8-.] r8 <e' g'>8-.[ <e' g'>8-.] | % m.14
  f'4 r8 <g d' f'>4.( | % m.15
  <c' e'>4.)~ <c' e'>4 r8 | % m.16

  % mm. 17-24
  \clef bass
  g4.^^ f4.^^ | % m.17
  e8-.[ d8-. c8-.] d8-.[ g8-. f8-.] | % m.18
  e8-.[ d8-. c8-.] d8-.[ g8-. f8-.] | % m.19
  e8-.[ d8-. e8-.] c4^^ r8 | % m.20
  f4.^^ e4.^^ | % m.21
  d8-.[ c8-. b,8-.] c8-.[ f8-. e8-.] | % m.22
  d8-.[ c8-. b,8-.] c8-.[ f8-. e8-.] | % m.23
  d8-.[ c8-. d8-.] b,4^^ r8 | % m.24

  % mm. 25-32
  <<
    {
      \voiceOne
      b4. d'4. | % m.25
      c'4. e'4. | % m.26
      c'4. d'4. | % m.27
      b4.~ b8[ d'8 c'8] | % m.28
      b4. d'4. | % m.29
      c'4. e'4. | % m.30
      c'4. d'4. | % m.31
      b4. d'4.( | % m.32
    }
    \new Voice {
      \voiceTwo
      g2. | % m.25
      g2. | % m.26
      g2. | % m.27
      g2. | % m.28
      g2. | % m.29
      g2. | % m.30
      g2. | % m.31
      g2. | % m.32
    }
  >>
  \oneVoice

  % mm. 33-40
  <g b d'>2.) | % m.33
  <g c' e'>2. | % m.34
  <g d' f'>2. | % m.35
  <g c' e'>2. | % m.36
  <g b f'>2. | % m.37
  <<
    {
      \voiceOne
      r8 d'8[ f'8] e'8[ d'8 c'8] | % m.38
      d'4. c'4. | % m.39
    }
    \new Voice {
      \voiceTwo
      g4. g4. | % m.38
      g4. g4. | % m.39
    }
  >>
  \oneVoice
  <g b>4.~ <g b>8-. r8 r8 | % m.40

  % mm. 41-48
  c4.^^ d4.^^ | % m.41
  e8-.[ c8-. g8-.] f8-.[ d8-. g8-.] | % m.42
  e8-.[ c8-. g8-.] f8-.[ d8-. g8-.] | % m.43
  e8-.[ c8-. e8-.] g4^^ r8 | % m.44
  \clef treble
  <c' e'>4.( <d' f'>4. | % m.45
  <c' e'>4. <d' f'>4.) | % m.46
  <c' e'>4.~ <c' e'>8 r8 r8 | % m.47
  \clef bass
  <<
    { \voiceOne c'4.( b8-.) r8 r8 }
    \new Voice { \voiceTwo g4.~ g8 r8 r8 }
  >> \oneVoice | % m.48

  % mm. 49-56
  c4.^^ d4.^^ | % m.49
  e8-.[ c8-. g8-.] f8-.[ d8-. g8-.] | % m.50
  e8-.[ c8-. g8-.] f8-.[ d8-. g8-.] | % m.51
  e8-.[ c8-. e8-.] g4^^ r8 | % m.52
  \clef treble
  r8 <f' aes'>8-.[ <f' aes'>8-.] r8 <f' aes'>8-.[ <f' aes'>8-.] | % m.53
  r8 <f' g'>8-.[ <f' g'>8-.] r8 <e' g'>8-.[ <e' g'>8-.] | % m.54
  f'4 r8 \clef bass <g d' f'>4.( | % m.55
  <c' e'>4.)~ <c' e'>4 r8 | % m.56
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
    \tempo 4. = 84
  }
}
