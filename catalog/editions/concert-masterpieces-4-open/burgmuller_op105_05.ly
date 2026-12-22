\version "2.26.0"

\header {
  title = "Extase"
  subtitle = "12 Études brillantes et mélodiques, Op. 105, No. 5"
  composer = "Friedrich Burgmüller (1806-1874)"
  source = "IMSLP Public Domain scan (12 Études brillantes et mélodiques, Op. 105)"
  tagline = ##f
}

global = {
  \key bes \major
  \time 3/8
  \tempo "Allegro" 8 = 184
}

rightUpper = {
  \global
  \clef treble
  \repeat volta 2 {
    % m. 0 (pickup)
    \set Timing.measureLength = #(ly:make-moment 1/8)
    \voiceOne
    d''8^\markup { \italic "dolce" } |
    \set Timing.measureLength = #(ly:make-moment 3/8)
    % m. 1
    d''8^\markup { \italic "con leggerezza" } \oneVoice r8 \voiceOne d''8 |
    % m. 2
    d''8 \oneVoice r8 <cis' cis''>16-. <d' d''>16-. |
    % m. 3
    \voiceOne ees''8-^ \oneVoice r8 \voiceOne ees''8 |
    % m. 4
    bes''8-^ \oneVoice r8 \voiceOne d''8 |
    % m. 5
    f''8-^ \oneVoice r8 \voiceOne c''8 |
    % m. 6
    d''8 \oneVoice r8 <a a'>16-. <bes bes'>16-. |
    % m. 7
    \voiceOne c''8 \oneVoice r8 \voiceOne c''8 |
    % m. 8
    c''8 \oneVoice r8 <c' c''>16-. <cis' cis''>16-. |
    % m. 9
    \voiceOne d''8 \oneVoice r8 \voiceOne d''8 |
    % m. 10
    d''8 \oneVoice r8 <cis' cis''>16-. <d' d''>16-. |
    % m. 11
    \voiceOne bes''8-^ \oneVoice r8 \voiceOne d''8-^ |
    % m. 12
    g''8-^ \oneVoice r8 \voiceOne aes'8-^ |
    % m. 13
    f'8 \oneVoice r8 \voiceOne bes'8 |
    % m. 14
    d''8^\markup { \italic "poco rit." } \oneVoice r8 \voiceOne c''8 |
    % m. 15
    bes'8^\markup { \italic "a tempo" } \oneVoice r8 \voiceOne f'8 |
    % m. 16 (partial 2/8)
    \set Timing.measureLength = #(ly:make-moment 2/8)
    \oneVoice r4 |
    \set Timing.measureLength = #(ly:make-moment 3/8)
  }

  \repeat volta 2 {
    % m. 16b (pickup to B, partial 1/8)
    \set Timing.measureLength = #(ly:make-moment 1/8)
    \oneVoice <a a'>16-. <bes bes'>16-. |
    \set Timing.measureLength = #(ly:make-moment 3/8)
    % m. 17
    \voiceOne c''8 \oneVoice r8 \voiceOne e''8 |
    % m. 18
    f''8 \oneVoice r8 \voiceOne f''8 |
    % m. 19
    a''8 \oneVoice r8 \voiceOne g''8 |
    % m. 20
    f''8 \oneVoice r8 \voiceOne f''8 |
    % m. 21
    f''8 \oneVoice r8 <f' f''>16-. <g' g''>16-. |
    % m. 22
    \voiceOne a''8 \oneVoice r8 <a' a''>16-.( <f' f''>16-.) |
    % m. 23
    \voiceOne e''8 \oneVoice r8 <g' g''>16. <f' f''>32 |
    % m. 24
    \voiceOne e''8 \oneVoice r8 \voiceOne e''8 |
    % m. 25
    f''8 \oneVoice r8 \voiceOne f''8 |
    % m. 26
    g''8 \oneVoice r8 \voiceOne g''8 |
    % m. 27
    a''8 \oneVoice r8 \voiceOne a''8 |
    % m. 28
    bes''8 \oneVoice r8 \voiceOne a''8 |
    % m. 29
    g''8 \oneVoice r8 <c'' c'''>16. <bes' bes''>32 |
    % m. 30
    \voiceOne c'''8 \oneVoice r8 \voiceOne b'8 |
  % m. 31
  \autoBeamOff f''8 f''8 f''8 \autoBeamOn |
  % m. 32
  \autoBeamOff f''8^\markup { \italic "poco rit." } f''8 f''8-2( \autoBeamOn |
    % m. 33
    d''8-5)^\markup { \italic "a tempo" } \oneVoice r8 \voiceOne d''8 |
    % m. 34
    d''8 \oneVoice r8 <cis' cis''>16-. <d' d''>16-. |
    % m. 35
    \voiceOne ees''8-^ \oneVoice r8 \voiceOne ees''8 |
    % m. 36
    bes''8-^ \oneVoice r8 \voiceOne d''8 |
    % m. 37
    f''8-^ \oneVoice r8 \voiceOne c''8 |
    % m. 38
    d''8 \oneVoice r8 <a a'>16-. <bes bes'>16-. |
    % m. 39
    \voiceOne c''8 \oneVoice r8 \voiceOne c''8 |
    % m. 40
    c''8 \oneVoice r8 <c' c''>16-. <cis' cis''>16-. |
    % m. 41
    \voiceOne d''8 \oneVoice r8 \voiceOne d''8 |
    % m. 42
    d''8 \oneVoice r8 <cis' cis''>16-. <d' d''>16-. |
    % m. 43
    \voiceOne bes''8-^ \oneVoice r8 \voiceOne d''8-^ |
    % m. 44
    g''8-^ \oneVoice r8 \voiceOne aes'8-^ |
    % m. 45
    f'8 \oneVoice r8 \voiceOne bes'8 |
    % m. 46
    d''8^\markup { \italic "poco rit." } \oneVoice r8 \voiceOne c''8 |
  }
  \alternative {
    {
      % m. 47 (1st ending)
      \voiceOne bes'8^\markup { \italic "a tempo" } \oneVoice r8 \voiceOne f'8 |
      % m. 48 (partial 2/8)
      \set Timing.measureLength = #(ly:make-moment 2/8)
      \oneVoice r4 |
      \set Timing.measureLength = #(ly:make-moment 3/8)
    }
    {
      % m. 49 (2nd ending, a tempo)
      \voiceOne bes'8^\markup { \italic "a tempo" } \oneVoice r8 <d' d''>16-. <ees' ees''>16-. |
    }
  }
  % m. 50
  \voiceOne f''8 \oneVoice r8 <g' g''>16-. <a' a''>16-. |
  % m. 51
  \voiceOne bes''8 \oneVoice r8 <c'' c'''>16-. <d'' d'''>16-. |
  % m. 52
  \voiceOne d'''8 \oneVoice r8 <ees'' ees'''>16-. <f'' f'''>16-. |
  % m. 53
  \voiceOne g'''8 \oneVoice r8 \voiceOne d'''8 |
  % m. 54
  g'''8 \oneVoice r8 \voiceOne d''8 |
  % m. 55
  \oneVoice <bes' bes''>8-. r8 r8 |
  % m. 56
  <bes''-2 d'''-4>16( f''16) g'''8\rest \oneVoice s8 |
  % m. 57
  R4. |
}

rightLower = {
  \global
  \clef treble
  \voiceTwo

  \repeat volta 2 {
    % m. 0
    \set Timing.measureLength = #(ly:make-moment 1/8)
    d'16 <f' bes'>16 |
    \set Timing.measureLength = #(ly:make-moment 3/8)
    % m. 1
    d'16 <f' bes'>16 s8 d'16 <f' bes'>16 |
    % m. 2
    d'16 <f' bes'>16 s8 s8 |
    % m. 3
    ees'16 <a' c''>16 s8 ees'16 <a' c''>16 |
    % m. 4
    bes'16 <d'' f''>16 s8 d'16 <f' bes'>16 |
    % m. 5
    f'16 <a' c''>16 s8 c'16 <f' a'>16 |
    % m. 6
    d'16 <f' bes'>16 s8 s8 |
    % m. 7
    c'16 <f' a'>16 s8 c'16 <f' a'>16 |
    % m. 8
    c'16 <f' a'>16 s8 s8 |
    % m. 9
    d'16 <f' bes'>16 s8 d'16 <f' bes'>16 |
    % m. 10
    d'16 <fis' a'>16 s8 s8 |
    % m. 11
    bes'16 <d'' g''>16 s8 d'16 <g' bes'>16 |
    % m. 12
    g'16 <bes' ees''>16 s8 aes16 <c' ees'>16 |
    % m. 13
    f16 <bes d'>16 s8 bes16 <d' f'>16 |
    % m. 14
    d'16 <g' bes'>16 s8 c'16 <a' c''>16 |
    % m. 15
    bes16 <d' f'>16 s8 f16 <bes d'>16 |
    % m. 16
    \set Timing.measureLength = #(ly:make-moment 2/8)
    s4 |
    \set Timing.measureLength = #(ly:make-moment 3/8)
  }

  \repeat volta 2 {
    % m. 16b
    \set Timing.measureLength = #(ly:make-moment 1/8)
    s8 |
    \set Timing.measureLength = #(ly:make-moment 3/8)
    % m. 17
    c'16 <f' a'>16 s8 e'16 <bes' c''>16 |
    % m. 18
    f'16 <a' c''>16 s8 f'16 <a' c''>16 |
    % m. 19
    a'16 <c'' f''>16 s8 g'16 <c'' ees''>16 |
    % m. 20
    f'16 <a' c''>16 s8 f'16 <a' c''>16 |
    % m. 21
    f'16 <a' c''>16 s8 s8 |
    % m. 22
    a'16 <e''! f''>16 s8 s8 |
    % m. 23
    e'!16 <a' cis''>16 s8 s8 |
    % m. 24
    e'!16 <a' cis''>16 s8 e'16 <a' cis''>16 |
    % m. 25
    f'16 <a' d''>16 s8 f'16 <a' d''>16 |
    % m. 26
    g'16 <bes' des''>16 s8 g'16 <bes' d''>16 |
    % m. 27
    a'16 <c'' f''>16 s8 a'16 <c'' f''>16 |
    % m. 28
    bes'16 <ees''! fis''>16 s8 a'16 <c'' f''>16 |
    % m. 29
    g'16 <bes' d''>16 s8 s8 |
    % m. 30
    c''16 <e''! g''>16 s8 b16 <f' g'>16 |
    % m. 31
    f'16 <bes' d''>16 f'16 <aes' b'!>16 f'16 <a'! c''>16 |
    % m. 32
    f'16 <bes' d''>16 f'16 <b'! ees''>16 f'16 <c'' ees''>16 |
    % m. 33
    d'16 <f' bes'>16 s8 d'16 <f' bes'>16 |
    % m. 34
    d'16 <f' bes'>16 s8 s8 |
    % m. 35
    ees'16 <a' c''>16 s8 ees'16 <a' c''>16 |
    % m. 36
    bes'16 <d'' f''>16 s8 d'16 <f' bes'>16 |
    % m. 37
    f'16 <a' c''>16 s8 c'16 <f' a'>16 |
    % m. 38
    d'16 <f' bes'>16 s8 s8 |
    % m. 39
    c'16 <f' a'>16 s8 c'16 <f' a'>16 |
    % m. 40
    c'16 <f' a'>16 s8 s8 |
    % m. 41
    d'16 <f' bes'>16 s8 d'16 <f' bes'>16 |
    % m. 42
    d'16 <fis' a'>16 s8 s8 |
    % m. 43
    bes'16 <d'' g''>16 s8 d'16 <g' bes'>16 |
    % m. 44
    g'16 <bes' ees''>16 s8 aes16 <c' ees'>16 |
    % m. 45
    f16 <bes d'>16 s8 bes16 <d' f'>16 |
    % m. 46
    d'16 <g' bes'>16 s8 c'16 <a' c''>16 |
  }
  \alternative {
    {
      % m. 47
      bes16 <d' f'>16 s8 f16 <bes d'>16 |
      % m. 48
      \set Timing.measureLength = #(ly:make-moment 2/8)
      s4 |
      \set Timing.measureLength = #(ly:make-moment 3/8)
    }
    {
      % m. 49
      bes16 <d' f'>16 s8 s8 |
    }
  }
  % m. 50
  f'16 <bes' d''>16 s8 s8 |
  % m. 51
  bes'16 <d'' f''>16 s8 s8 |
  % m. 52
  d''16 <f'' bes''>16 s8 s8 |
  % m. 53
  g''16 <bes'' d'''>16 s8 d''16 <f'' bes''>16 |
  % m. 54
  g''16 <bes'' d'''>16 s8 d'16 <f' bes'>16 |
  % m. 55
  s4. |
  % m. 56
  s8 <d''-2 f''-1>16( bes'16-5) s8 |
  % m. 57
  s4. |
}

leftUpper = {
  \global
  \clef bass

  \repeat volta 2 {
    % m. 0
    \set Timing.measureLength = #(ly:make-moment 1/8)
    \oneVoice r8 |
    \set Timing.measureLength = #(ly:make-moment 3/8)
    % m. 1
    <bes,, bes,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 2
    <bes,, bes,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 3
    <a,, a,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 4
    <bes,, bes,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 5
    <f,, f,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 6
    <bes,, bes,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 7
    <f,, f,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 8
    <f,, f,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 9
    <bes,, bes,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 10
    <a,, a,>8 \voiceOne d'8 \oneVoice r8 |
    % m. 11
    <g,, g,>8 \voiceOne g'8-^ \oneVoice r8 |
    % m. 12
    <bes,, bes,>8 \voiceOne g'8-^ \oneVoice r8 |
    % m. 13
    <f,, f,>8 \voiceOne d'8 \oneVoice r8 |
    % m. 14
    <f,, f,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 15
    <bes,, bes,>8 \voiceOne d'8 \oneVoice r8 |
    % m. 16 (partial 2/8)
    \set Timing.measureLength = #(ly:make-moment 2/8)
    <bes,, bes,>4 |
    \set Timing.measureLength = #(ly:make-moment 3/8)
  }

  \repeat volta 2 {
    % m. 16b
    \set Timing.measureLength = #(ly:make-moment 1/8)
    \oneVoice r8 |
    \set Timing.measureLength = #(ly:make-moment 3/8)
    % m. 17
    <f,, f,>8 \voiceOne c'8 \oneVoice r8 |
    % m. 18
    <f,, f,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 19
    <f,, f,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 20
    <f,, f,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 21
    <f,, f,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 22
    <g,, g,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 23
    <f,, f,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 24
    <f,, f,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 25
    <d, d>8 \voiceOne d'8 \oneVoice r8 |
    % m. 26
    <bes,, bes,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 27
    <f,, f,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 28
    <f,, f,>8 \voiceOne fis'8-^ \oneVoice <a a'>8 |
    % m. 29
    <bes,, bes,>8 \voiceOne d'8 \oneVoice r8 |
    % m. 30
    <c, c>8 \voiceOne e'8 \oneVoice r8 |
    % m. 31
    <c, c>8 <a, c'>8->( <aes, des'>8) |
    % m. 32
    <b,! b!>8( <c c'>8) <f, f>8 |
    % m. 33
    <bes,, bes,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 34
    <bes,, bes,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 35
    <a,, a,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 36
    <bes,, bes,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 37
    <f,, f,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 38
    <bes,, bes,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 39
    <f,, f,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 40
    <f,, f,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 41
    <bes,, bes,>8 \voiceOne f'8 \oneVoice r8 |
    % m. 42
    <a,, a,>8 \voiceOne d'8 \oneVoice r8 |
    % m. 43
    <g,, g,>8 \voiceOne g'8-^ \oneVoice r8 |
    % m. 44
    <bes,, bes,>8 \voiceOne g'8-^ \oneVoice r8 |
    % m. 45
    <f,, f,>8 \voiceOne d'8 \oneVoice r8 |
    % m. 46
    <f,, f,>8 \voiceOne f'8 \oneVoice r8 |
  }
  \alternative {
    {
      % m. 47
      <bes,, bes,>8 \voiceOne d'8 \oneVoice r8 |
      % m. 48
      \set Timing.measureLength = #(ly:make-moment 2/8)
      <bes,, bes,>4 |
      \set Timing.measureLength = #(ly:make-moment 3/8)
    }
    {
      % m. 49
      <bes,, bes,>8 \voiceOne f'8 \oneVoice r8 |
    }
  }
  % m. 50
  <bes,, bes,>8 \voiceOne f'8 \oneVoice r8 |
  % m. 51
  <bes,, bes,>8 \voiceOne f'8 \oneVoice r8 |
  % m. 52
  <bes,, bes,>8 \voiceOne f'8 \oneVoice r8 |
  % m. 53
  <bes,, bes,>8 \clef treble \voiceOne f''8 \oneVoice r8 \clef bass |
  % m. 54
  <bes,, bes,>8 \voiceOne f'8 \oneVoice r8 |
  % m. 55
  <bes,, bes,>8-. r8 r8 |
  % m. 56
  s4 <bes-2 d'-4>16( f16) |
  % m. 57
  <bes,, bes,>8\sf r8 r8 |
}

leftLower = {
  \global
  \clef bass
  \voiceTwo

  \repeat volta 2 {
    % m. 0
    \set Timing.measureLength = #(ly:make-moment 1/8)
    s8 |
    \set Timing.measureLength = #(ly:make-moment 3/8)
    % m. 1
    s8\sustainOn f16 <bes d'>16 s8\sustainOff |
    % m. 2
    s8\sustainOn f16 <bes d'>16 s8\sustainOff |
    % m. 3
    s8 f16 <a c'>16 s8 |
    % m. 4
    s8 f16 <bes d'>16 s8 |
    % m. 5
    s8 f16 <a c'>16 s8 |
    % m. 6
    s8 f16 <bes d'>16 s8 |
    % m. 7
    s8 f16 <a c'>16 s8 |
    % m. 8
    s8 f16 <a c'>16 s8 |
    % m. 9
    s8 f16 <bes d'>16 s8 |
    % m. 10
    s8 d16 <fis a>16 s8 |
    % m. 11
    s8 g16 <bes d'>16 s8 |
    % m. 12
    s8 g16 <c' ees'>16 s8 |
    % m. 13
    s8 d16 <f a>16 s8 |
    % m. 14
    s8 f16 <a_4 ees'_2>16 s8 |
    % m. 15
    s8 d16 <f bes>16 s8 |
    % m. 16
    \set Timing.measureLength = #(ly:make-moment 2/8)
    s4 |
    \set Timing.measureLength = #(ly:make-moment 3/8)
  }

  \repeat volta 2 {
    % m. 16b
    \set Timing.measureLength = #(ly:make-moment 1/8)
    s8 |
    \set Timing.measureLength = #(ly:make-moment 3/8)
    % m. 17
    s8 f16 <a c'>16 s8 |
    % m. 18
    s8 f16 <a c'>16 s8 |
    % m. 19
    s8 f16 <a c'>16 s8 |
    % m. 20
    s8 f16 <a c'>16 s8 |
    % m. 21
    s8 f16 <a c'>16 s8 |
    % m. 22
    s8 g16 <b! c'>16 s8 |
    % m. 23
    s8 f16 <gis b!>16 s8 |
    % m. 24
    s8 f16 <cis' e'!>16 s8 |
    % m. 25
    s8 d16 <f a>16 s8 |
    % m. 26
    s8 f16 <bes des'>16 s8 |
    % m. 27
    s8 f16 <a c'>16 s8 |
    % m. 28
    s8 fis16 <c' ees'>16 s8 |
    % m. 29
    s8 f16 <bes d'>16 s8 |
    % m. 30
    s8 g16 <bes c'>16 s8 |
    % m. 31
    s4. |
    % m. 32
    s4. |
    % m. 33
    s8 f16 <bes d'>16 s8 |
    % m. 34
    s8\sustainOn f16 <bes d'>16 s8\sustainOff |
    % m. 35
    s8 f16 <a c'>16 s8 |
    % m. 36
    s8 f16 <bes d'>16 s8 |
    % m. 37
    s8 f16 <a c'>16 s8 |
    % m. 38
    s8 f16 <bes d'>16 s8 |
    % m. 39
    s8 f16 <a c'>16 s8 |
    % m. 40
    s8 f16 <a c'>16 s8 |
    % m. 41
    s8 f16 <bes d'>16 s8 |
    % m. 42
    s8 d16 <fis a>16 s8 |
    % m. 43
    s8 g16 <bes d'>16 s8 |
    % m. 44
    s8 g16 <c' ees'>16 s8 |
    % m. 45
    s8 d16 <f a>16 s8 |
    % m. 46
    s8 f16 <a ees'>16 s8 |
  }
  \alternative {
    {
      % m. 47
      s8 d16 <f bes>16 s8 |
      % m. 48
      \set Timing.measureLength = #(ly:make-moment 2/8)
      s4 |
      \set Timing.measureLength = #(ly:make-moment 3/8)
    }
    {
      % m. 49
      s8 f16 <bes d'>16 s8 |
    }
  }
  % m. 50
  s8 f16 <bes d'>16 s8 |
  % m. 51
  s8 f16 <bes d'>16 s8 |
  % m. 52
  s8 f16 <bes d'>16 s8 |
  % m. 53
  s8 \clef treble f'16 <bes' d''>16 s8 \clef bass |
  % m. 54
  s8 f16 <bes d'>16 s8 |
  % m. 55
  s4. |
  % m. 56
  s4 r8 |
  % m. 57
  s4. |
}

dynamics = {
  \repeat volta 2 {
    % m. 0
    \set Timing.measureLength = #(ly:make-moment 1/8)
    s8\p |
    \set Timing.measureLength = #(ly:make-moment 3/8)
    % m. 1..9
    s4. | s4. | s4. | s4. | s4. | s4. | s4. | s4. | s4. |
    % m. 10
    s4.^\markup { \italic "cresc." } |
    % m. 11..13
    s4.\f | s4. | s4. |
    % m. 14
    s8\sf\> s8\! s8 |
    % m. 15
    s4. |
    % m. 16
    \set Timing.measureLength = #(ly:make-moment 2/8)
    s4 |
    \set Timing.measureLength = #(ly:make-moment 3/8)
  }
  \repeat volta 2 {
    % m. 16b
    \set Timing.measureLength = #(ly:make-moment 1/8)
    s8\< |
    \set Timing.measureLength = #(ly:make-moment 3/8)
    % m. 17
    s4.\mf |
    % m. 18
    s4. |
    % m. 19
    s4.\! |
    % m. 20
    s8\sf\> s8\! s8 |
    % m. 21
    s4. |
    % m. 22
    s4.^\markup { \italic "cresc." } |
    % m. 23
    s8\sf\> s8\! s8\> |
    % m. 24
    s4 s8\> |
    % m. 25
    s4.\! |
    % m. 26
    s4.^\markup { \italic "molto cresc." } |
    % m. 27
    s4. |
    % m. 28
    s4. |
    % m. 29
    s8\sf\> s8\! s8 |
    % m. 30
    s4 s8\> |
    % m. 31
    s8\sf\> s8\! s8 |
    % m. 32
    s4.^\markup { \italic "dim." } |
    % m. 33
    s4.\p |
    % m. 34..41
    s4. | s4. | s4. | s4. | s4. | s4. | s4. | s4. |
    % m. 42
    s4.^\markup { \italic "cresc." } |
    % m. 43..45
    s4.\f | s4. | s4. |
    % m. 46
    s8\sf\> s8\! s8 |
  }
  \alternative {
    {
      % m. 47
      s4. |
      % m. 48
      \set Timing.measureLength = #(ly:make-moment 2/8)
      s4 |
      \set Timing.measureLength = #(ly:make-moment 3/8)
    }
    {
      % m. 49
      s4. |
    }
  }
  % m. 50
  s4.^\markup { \italic "cresc." } |
  % m. 51
  s4. |
  % m. 52
  s4. |
  % m. 53
  s8\sf\> s8\! s8 |
  % m. 54
  s8\sf\> s8\! s8 |
  % m. 55
  s4.\sf |
  % m. 56
  s4.\f |
  % m. 57
  s4. |
}

\score {
  \new PianoStaff <<
    \new Staff = "right" <<
      \new Voice = "rightUpper" \rightUpper
      \new Voice = "rightLower" \rightLower
    >>
    \new Dynamics \dynamics
    \new Staff = "left" <<
      \new Voice = "leftUpper" \leftUpper
      \new Voice = "leftLower" \leftLower
    >>
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" <<
        \new Voice = "rightUpper" \rightUpper
        \new Voice = "rightLower" \rightLower
      >>
      \new Staff = "left" <<
        \new Voice = "leftUpper" \leftUpper
        \new Voice = "leftLower" \leftLower
      >>
    >>
  }
  \midi {
    \tempo 8 = 184
  }
}
