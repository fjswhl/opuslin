\version "2.26.0"

\header {
  title = "Acht Klavierstücke, Op. 76 — No. 7. Intermezzo"
  composer = "Johannes Brahms (1833-1897)"
  tagline = ##f
}

global = {
  \key a \minor
  \time 2/2
  \tempo "Moderato semplice"
}

rhUpper = {
  \clef treble
  \global
  \mergeDifferentlyHeadedOn
  \mergeDifferentlyDottedOn

  \partial 2
  % Page 25, System 1 (mm. 0-5)
  \voiceOne
  <c'' e''>4( a''4 | % m.0
  g''4. f''8 <c'' e''>4) r4 | % m.1
  r2 s4 a'4( | % m.2
  g'4. f'8 e'4. dis'8 | % m.3
  e'4. dis'8 e''4 a''4 | % m.4
  g''4. f''8~ f''4. e''8~ | % m.5

  % Page 25, System 2 (mm. 6-10)
  e''4. d''8 c''4 b'4) | % m.6
  r4 c''4( b'4. a'8) | % m.7
  \oneVoice
  <a a'>4-- -. r8_\markup { \italic "espr." } e''8~[( e''8 dis''8 e''8 c''8] | % m.8

  \repeat volta 2 {
    \voiceOne
    gis'4) r8 a'8( b'4) r8 s8 | % m.9
    r4 r8 e''8~[( e''8 dis''8 e''8 c''8] | % m.10

    % Page 25, System 3 (mm. 11-14)
    gis'4) r8 a'8( b'4) r8 s8 | % m.11
    r4 r8 e''8~[( e''8 dis''8 e''8 c''8] | % m.12
    \oneVoice
    gis'4) r8 <a' e''>8~[( <a' e''>8 dis''8 e''8 c''8] | % m.13
    \voiceOne
    gis'4) r8 e''8~[( e''8 dis''8] e''4~ | % m.14

    % Page 25, System 4 (mm. 15-16a/16b)
    e''4) \oneVoice r8 <g' d'' f''>8~( <g' d'' f''>4) r8 <f' b' dis''>8~ | % m.15
  }
  \alternative {
    {
      <f' b' dis''>4. <e' c'' e''>8~[( <e' c'' e''>8 dis''8 e''8 c''8)] | % m.16a
    }
    {
      <f'\repeatTie b'\repeatTie dis''\repeatTie>4. <e' c''~ e''~ g''~>8\arpeggio[( <c'' e'' g''>8 fis''8 g''8 e''8)] | % m.16b
    }
  }

  \repeat volta 2 {
    % Page 25, System 4 (mm. 17-18)
    <g' cis''>4 r8 cis''8( <fis' d''>4) r8 d''8( | % m.17
    <f'! b'>4) r8 b'8( <e' c''>4) r4 | % m.18

    % Page 25, System 5 (mm. 19-22)
    \voiceOne
    bes'4 r8 c''8( bes'4) r8 bes'8~ | % m.19
    bes'4 r8 c''8( a'4) r8 a'8( | % m.20
    gis'4) s8 c''8~ c''4. <a' c'' fis''>8~ | % m.21
    <a' c'' fis''>4. <a' c'' e'' a''>8~ <a' c'' e'' a''>2~ | % m.22

    % Page 26, System 1 (mm. 23-26)
    \time 3/2
    <a' c'' e'' a''>2. <dis' a' dis''>4( <dis' a' fis''>2~) | % m.23
    \bar "||"
    \time 2/2
    <dis' a' fis''>4. e''8~[( e''8 dis''8 e''8 c''8] | % m.24
    \voiceOne
    gis'4) r8 a'8( b'4) r8 s8 | % m.25
    r4 r8 e''8~[( e''8 dis''8 e''8 cis''8] | % m.26

    % Page 26, System 2 (mm. 27-31)
    gis'4) r8 a'8( cis''4) r8 s8 | % m.27
    r4 r8 a''8~[( a''8 gis''8 a''8 f''8] | % m.28
    \oneVoice
    gis'4) r8 <b' a''>8~[( <b' a''>8 gis''8 a''8 f''8] | % m.29
    \voiceOne
    c''4) r8 a''8~[( a''8 gis''8] a''4~ | % m.30
    a''4) r8 <c''! dis'' a''>8~( <c'' e'' a''>4) r8 <d' gis'>8 | % m.31

    % Page 26, System 3 (mm. 32-35a)
    \oneVoice
    <d' b'>4.( <c' a'>8 <e' c''>4. <d' b'>8) | % m.32
    \voiceOne
    f''4.->( dis''8 e''8[ cis''8 d''!8 b'8~]) | % m.33
  }
  \alternative {
    {
      b'4.( \oneVoice <c' a'>8 <e' c''>4. <d' b'>8) | % m.34a
      \bar "||"
      \time 3/2
      <b' f''>4.( <a' fis''>8~ <a' fis''>4. <g' g''>8~[ <g' g''>8 fis''8 g''8 e''8]) \time 2/2 | % m.35a
    }
    {
      % Page 26, System 4 (m. 34b)
      \voiceOne
      b'4.\repeatTie( a'8~ a'4. <b a'>8~) | % m.34b
    }
  }

  % Page 26, System 4 (mm. 35-38)
  <b a'>1 | % m.35
  r8^\markup { \italic "dimin. e poco rit." } gis'4 r8 r8 gis'4 r8 | % m.36
  r8 e'4 r8 r8 e'4 r8 | % m.37
  r2 <c'' e''>4( a''4 | % m.38

  % Page 26, System 5 (mm. 39-46)
  g''4. f''8 <c'' e''>4) r4 | % m.39
  r2 s4 a'4( | % m.40
  g'4. f'8 e'4. dis'8 | % m.41
  e'4. dis'8 e''4 a''4 | % m.42
  g''4. f''8~ f''4. e''8~ | % m.43
  e''4. d''8 c''4 b'4) | % m.44
  r4 c''4( b'4. a'8) | % m.45
  \oneVoice
  \partial 2
  <a a'>4-- -. r4 \bar "|." | % m.46
}

rhLower = {
  \global
  \voiceTwo

  \partial 2
  <a' c''>4 <a' c''>4 | % m.0
  <g' c''>4. g'8 e'4.( dis'8 | % m.1
  e'4. dis'8 e'4) c'4( | % m.2
  b2 c'4) r4 | % m.3
  s2 e'4 <a' c''>4 | % m.4
  <g' c''>4. <f' c''>8~ <f' c''>4. <e' c''>8~ | % m.5
  <e' c''>4. <d' b'>8 <c' a'>4 <b gis'>4 | % m.6
  s4 <c' a'>4 <b gis'>4. a8 | % m.7
  s1 | % m.8

  \repeat volta 2 {
    s2. s8 dis'8~ | % m.9
    dis'4.( e'8) r2 | % m.10
    s2. s8 fis''8( | % m.11
    fis'4. b'8) r2 | % m.12
    s1 | % m.13
    s4 s8 a'8~[ a'8 s8 e''8 c''8~] | % m.14
    <bes' c''>4 s2. | % m.15
  }
  \alternative {
    { s1 | } % m.16a
    { s1 | } % m.16b
  }

  \repeat volta 2 {
    s1 | % m.17
    s1 | % m.18
    s1 | % m.19
    s1 | % m.20
    e'4. <c' e' f'>8~ <c' e' f'>4. s8 | % m.21
    s1 | % m.22
    \time 3/2
    s1. | % m.23
    \time 2/2
    s4. <e' gis'>8~ <e' gis'>2 | % m.24
    s2. s8 dis'8~ | % m.25
    dis'4.( e'8) r2 | % m.26
    s2. s8 <a' e''>8~ | % m.27
    <a' e'' g''>4. <a' f''>8 r2 | % m.28
    s1 | % m.29
    s4 s8 cis''8~[ cis''8 s8 a''8 f''8] | % m.30
    d''4 s2. | % m.31
    s1 | % m.32
    gis'2. e'8[ d'8~] | % m.33
  }
  \alternative {
    {
      d'4. s8 s2 | % m.34a
      \time 3/2
      s1. \time 2/2 | % m.35a
    }
    {
      d'4.\repeatTie c'8~ <c' f'>4. d'8 | % m.34b
    }
  }

  f'2..( dis'8) | % m.35
  e'8[( cis'8 d'!8 b8)] e'8[( cis'8 d'8 b8)] | % m.36
  d'8[( b8 c'!8 a8)] d'8[( b8 c'8 a8)] | % m.37
  s2 <a' c''>4 <a' c''>4 | % m.38
  <g' c''>4. g'8 e'4.( dis'8 | % m.39
  e'4. dis'8 e'4) c'4( | % m.40
  b2 c'4) r4 | % m.41
  s2 e'4 <a' c''>4 | % m.42
  <g' c''>4. <f' c''>8~ <f' c''>4. <e' c''>8~ | % m.43
  <e' c''>4. <d' b'>8 <c' a'>4 <b gis'>4 | % m.44
  s4 <c' a'>4 <b gis'>4. a8 | % m.45
  \partial 2
  s2 | % m.46
}

lhVoiceOne = {
  \global
  \voiceOne

  \partial 2
  s2 | % m.0
  s1*8 | % mm.1-8

  \repeat volta 2 {
    s1*4 | % mm.9-12
    s4 c'4~ c'8 s8 s4 | % m.13
    s4 c'4~ c'8 s8 s4 | % m.14
    s1 | % m.15
  }
  \alternative {
    { s1 | } % m.16a
    { s1 | } % m.16b
  }

  \repeat volta 2 {
    s1*2 | % mm.17-18
    g8[( bes8 \change Staff = "right" \stemDown g'8 e'8)]
      \change Staff = "left" \stemUp fis8[( a8 \change Staff = "right" \stemDown fis'8 d'8)] | % m.19
    \change Staff = "left" \stemUp f!8[( bes8 \change Staff = "right" \stemDown f'!8 d'8)]
      \change Staff = "left" \stemUp e8[( a8 \change Staff = "right" \stemDown e'8 c'8~)] | % m.20
    c'4. s8 \change Staff = "left" \stemUp s2 | % m.21
    s1 | % m.22
    \time 3/2
    s1. | % m.23
    \time 2/2
    s1*9 | % mm.24-32
    a,8[( f8~] <f d'>4.) e8( <e gis b>4) | % m.33
  }
  \alternative {
    {
      s1 | % m.34a
      \time 3/2
      s1. \time 2/2 | % m.35a
    }
    {
      s1 | % m.34b
    }
  }

  s1*11 | % mm.35-45
  \partial 2
  s2 | % m.46
}

lhVoiceTwo = {
  \clef bass
  \global
  \oneVoice

  \partial 2
  <a,, a,>2( | % m.0
  <b,, b,>2 <c, c>4) r4 | % m.1
  g4.( fis8 g4) <a, e>4( | % m.2
  <b, b>2 <e a>4) r4 | % m.3
  g4.( fis8 <g, g>4) <f,, f,>4( | % m.4
  <g,, g,>2 <a,, a,>2 | % m.5
  <d, d>2) <e, e>4.( <dis, dis>8 | % m.6
  <e, e>4. <dis, dis>8 <e, e>4 <c, c>4) | % m.7
  <a,, a,>4-- -. r4 r2 | % m.8

  \repeat volta 2 {
    c8[\sustainOn( e8 a8\sustainOff c'8)] a,8[\sustainOn( dis8 fis8 c'8)] | % m.9
    gis,8[\sustainOn( b,8 b8 gis8)] e8 r8 r4\sustainOff | % m.10
    c8[\sustainOn( e8 a8\sustainOff c'8)] dis,8[\sustainOn( a,8 fis8 a8)] | % m.11
    e,8[\sustainOn( b,8 b8 gis8)] e8 r8 r4\sustainOff | % m.12
    \voiceTwo
    f,8[\sustainOn( c8 c'8 a8)] <f c'>8 r8 r4\sustainOff | % m.13
    fis,8[\sustainOn( c8 c'8 a8)] <dis c'>8 r8 r4\sustainOff | % m.14
    \oneVoice
    g,8[\sustainOn( c8 c'8\sustainOff g8)] g,8[\sustainOn( b,8 b8\sustainOff g8)] | % m.15
  }
  \alternative {
    {
      c,8[\sustainOn( g,8 g8 e8)] c4 r4\sustainOff | % m.16a
    }
    {
      c,8[\sustainOn( g,8 g8 e8)] c4 r4\sustainOff | % m.16b
    }
  }

  \repeat volta 2 {
    bes,8[_\markup { \italic "Ped. sempre" }( e8 bes8 g8)] a,8[( d8 a8 fis8)] | % m.17
    aes,8[( d8 aes8 f!8)] <g, c g>8[\arpeggio( fis8 g8 e8)] | % m.18
    \voiceTwo
    cis4 r8 cis8( d4) r8 d8( | % m.19
    c!4) r8 c8( c4) r4 | % m.20
    \oneVoice
    a,,8[\sustainOn( e,8 a,8 e,8 a,8 e8 a,8 e8] | % m.21
    a8[ e8 a8 e'8)] <fis,, fis,>4-. r4 | % m.22
    \time 3/2
    b,,8[\sustainOn( fis,8 b,8 fis,8 b,8 fis8 b,8 fis8] b8) r8 r4 | % m.23
    \bar "||"
    \time 2/2
    e,8[( e8 b8 d'!8]\sustainOff c'8[ b8 gis8 e8)] | % m.24
    c8[\sustainOn( e8 a8\sustainOff c'8)] a,8[\sustainOn( dis8 fis8 c'8)] | % m.25
    gis,8[\sustainOn( b,8 b8 gis8)] e8 r8 r4\sustainOff | % m.26
    cis8[\sustainOn( e8 a8\sustainOff cis'8)] a,8[\sustainOn( e8 a8 cis'8)] | % m.27
    d,8[\sustainOn( a,8 a8 f8)] d8 r8 r4\sustainOff | % m.28
    d8[\sustainOn( f8 f'8 d'8)] a8 r8 r4\sustainOff | % m.29
    e8[\sustainOn( a8 g'8 e'8)] a8 r8 r4\sustainOff | % m.30
    f8[\sustainOn( a8 a'8\sustainOff c'8)] b,8[\sustainOn( e8 e'8\sustainOff <e b>8)] | % m.31
    \oneVoice
    \set tieWaitForNote = ##t
    a,8~[( e8~] <a, e c'>4) a,8~[( f8~] <a, f b>4) | % m.32
    \voiceTwo
    a,2 s2 | % m.33
  }
  \alternative {
    {
      \oneVoice
      a,8~[\sustainOn( e8~] <a, e c'>4)\sustainOff aes,8~[\sustainOn( f8~] <aes, f bes>4)\sustainOff | % m.34a
      \bar "||"
      \time 3/2
      g,8[\sustainOn( d8 g8 g,8\sustainOn dis8 g8 g,8\sustainOn e8 g8 c'8 e'8)] r8 \time 2/2 | % m.35a
    }
    {
      \oneVoice
      a,8~[\sustainOn( e8~] <a, e c'>4)\sustainOff f,8~[\sustainOn( f8~] <f, f a>4)\sustainOff | % m.34b
    }
  }
  \unset tieWaitForNote

  \oneVoice
  e,8[\sustainOn( b,8 e8 b8 a8 g8 e8 c8)]\sustainOff | % m.35
  r8 e,8[( e8)] r8 r8 e,8[( e8)] r8 | % m.36
  r8 a,8[( e8)] r8 r8 a,8[( e8)] r8 | % m.37
  r2 <a,, a,>2( | % m.38
  <b,, b,>2 <c, c>4) r4 | % m.39
  g4.( fis8 g4) <a, e>4( | % m.40
  <b, b>2 <e a>4) r4 | % m.41
  g4.( fis8 <g, g>4) <f,, f,>4( | % m.42
  <g,, g,>2 <a,, a,>2 | % m.43
  <d, d>2) <e, e>4.( <dis, dis>8 | % m.44
  <e, e>4. <dis, dis>8 <e, e>4 <c, c>4) | % m.45
  \partial 2
  <a,, a,>4-- -. r4 \bar "|." | % m.46
}

dynamics = {
  \partial 2
  s2\mp | % m.0
  s2 s2\< | % m.1
  s2\!\> s4\!\p s4 | % m.2
  s2 s2\< | % m.3
  s2 s4\! s4\mp | % m.4
  s1 | % m.5
  s2 s2\< | % m.6
  s2 s2\> | % m.7
  s4\!\p s2. | % m.8

  \repeat volta 2 {
    s1*2 | % mm.9-10
    s2\< s2\! | % m.11
    s1 | % m.12
    s2 s2\< | % m.13
    s1\! | % m.14
    s1\p | % m.15
  }
  \alternative {
    { s1 | } % m.16a
    { s1 | } % m.16b
  }

  \repeat volta 2 {
    s1_\markup { \italic "dolce" } | % m.17
    s1*3 | % mm.18-20
    s2 s2\< | % m.21
    s2\! s4\p s4 | % m.22
    \time 3/2
    s1 s2\> | % m.23
    \time 2/2
    s1\! | % m.24
    s1\p | % m.25
    s1 | % m.26
    s2\< s2\! | % m.27
    s2\> s2\!_\markup { \italic "poco cresc." } | % m.28
    s2 s2\< | % m.29
    s1\! | % m.30
    s1\p | % m.31
    s2\< s2\! | % m.32
    s1\> | % m.33
  }
  \alternative {
    {
      s2\! s2\< | % m.34a
      \time 3/2
      s1\! s4\> s4\! \time 2/2 | % m.35a
    }
    {
      s2 s2\< | % m.34b
    }
  }

  s1\!\> | % m.35
  s1\! | % m.36
  s1 | % m.37
  s2 s2\mp | % m.38
  s2 s2\< | % m.39
  s2\!\> s4\!\p s4 | % m.40
  s2 s2\< | % m.41
  s2 s4\! s4\mp | % m.42
  s1 | % m.43
  s2 s2\< | % m.44
  s2 s2\> | % m.45
  \partial 2
  s2\! | % m.46
}

music = \new PianoStaff <<
  \new Staff = "right" <<
    \new Voice = "rh1" \rhUpper
    \new Voice = "rh2" \rhLower
  >>
  \new Dynamics = "dynamics" \dynamics
  \new Staff = "left" <<
    \new Voice = "lh1" \lhVoiceOne
    \new Voice = "lh2" \lhVoiceTwo
  >>
>>

\score {
  \music
  \layout { }
}

\score {
  \unfoldRepeats { \music }
  \midi {
    \tempo 2 = 46
  }
}
