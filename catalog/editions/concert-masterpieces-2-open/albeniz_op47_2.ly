\version "2.26.0"

\header {
  title = "Suite española, Op. 47 — No. 2. Cataluña (Curranda)"
  composer = "Isaac Albéniz (1860-1909)"
  tagline = ##f
}

right = {
  \clef treble
  \key g \minor
  \time 6/8
  \tempo "Allegro" 4. = 108

  % Page 7 (p09), System 1 (m. 1-5)
  <<
    { \voiceOne d'2.\f^\accent~ | d'2.~ | d'2.~ | d'4. \oneVoice d'8. d'16 d'8 | } % m.1-4
    \new Voice { \voiceTwo r4 r8 cis'4. | c'!4.~ <a c'>4.~ | <fis a c'>2.~ | <fis a c'>4. s4. | }
  >>
  \oneVoice
  \repeat volta 2 {
    <bes d' g'>4\p\< a'8 <fis' g' bes'>4\> a'8\! | % m.5

    % Page 7 (p09), System 2 (m. 6-10)
    <d' g'>4 g'8 <c' d'>8. <c' d'>16 <c' d'>8 | % m.6
    <bes d' g'>4\< a'8 <fis' g' bes'>4\> a'8 | % m.7
    <d' g'>4 g'8\! <bes d'>8. <bes d'>16 <bes d'>8 | % m.8
    <bes f'>4 f'8 <a f'>4 d'8 \clef bass | % m.9
    <f bes>4 bes8 << { \voiceOne bes8. bes16 c'8 } \new Voice { \voiceTwo a4. } >> \oneVoice | % m.10

    % Page 7 (p09), System 3 (m. 11-15)
    <f a c'>4. << { \voiceOne bes8. bes16 c'8 } \new Voice { \voiceTwo aes4. } >> \oneVoice | % m.11
    <g bes d'>4 ees'8 <bes d' f'>4 ees'8 | % m.12
    <g bes d'>4 c'8 << { \voiceOne bes8. bes16 c'8 } \new Voice { \voiceTwo g4 g8 } >> \oneVoice | % m.13
    <fis a d'>2.~ | % m.14
    <fis a d'>4. \clef treble d'8.^\accent\> d'16 d'8\! | % m.15

    % Page 7 (p09), System 4 (m. 16-20)
    <bes' d'' g''>4\p\< a''8 <fis'' g'' bes''>4\> a''8 | % m.16
    <d'' g''>4 g''8\! <c'' d''>8. <c'' d''>16 <c'' d''>8 | % m.17
    <bes' d'' g''>4\< a''8 <fis'' g'' bes''>4\> a''8 | % m.18
    <d'' g''>4 g''8\! <bes' d''>8. <bes' d''>16 <bes' d''>8 | % m.19
    <bes' f''>4 f''8 <a' f''>4 d''8 | % m.20

    % Page 8 (p10), System 1 (m. 21-25)
    <f' bes'>4 bes'8 << { \voiceOne bes'8. bes'16 c''8 } \new Voice { \voiceTwo a'4. } >> \oneVoice | % m.21
    <f' a' c''>4. << { \voiceOne bes'8. bes'16 c''8 } \new Voice { \voiceTwo aes'4.\p } >> \oneVoice | % m.22
    <g' bes' d''>4\< ees''8 <bes' d'' f''>4\! ees''8 | % m.23
    <g' bes' d''>4 c''8 << { \voiceOne bes'8. bes'16 c''8 } \new Voice { \voiceTwo g'4 g'8 } >> \oneVoice | % m.24
    <fis' a' d''>2.~ | % m.25

    % Page 8 (p10), System 2 (m. 26-30)
    <fis' a' d''>4. d'8.\p d'16 d'8 | % m.26
    <b! d' f'>4 g'8 \acciaccatura bes'8 <b d' aes'>4 g'8 | % m.27
    <b! d' f'>4 g'8 << { \voiceOne b!8. c'16 d'8 } \new Voice { \voiceTwo aes4. } >> \oneVoice | % m.28
    <b! d' f'>4 g'8 \acciaccatura bes'8 <b d' aes'>4 g'8 | % m.29
    <b! d' f'>4 g'8 <g' d'' f'' g''>8.\< <g' ais' f'' g''>16 <g' b'! f'' g''>8\! | % m.30

    % Page 8 (p10), System 3 (m. 31-34)
    <g'' c''' ees''' g'''>4\f <ees'' g'' ees'''>8 <ees'' g'' ees'''>8. <d'' g'' d'''>16 <c'' g'' c'''>8 | % m.31
    <d'' f'' d'''>8. <b'! d'' f''>16 <b' d'' g''>8 \acciaccatura bes''8 <b' d'' aes''>8. <b' d'' g''>16 <b' d'' f''>8 | % m.32
    <c'' ees''>8. <c'' ees'' fis''>16 <c'' ees'' g''>8 <ees'' g'' ees'''>8. <d'' g'' d'''>16 <c'' g'' c'''>8 | % m.33
    <d'' f'' d'''>8. <b'! d'' f''>16 <b' d'' g''>8 \acciaccatura bes''8 <b' d'' aes''>8. <b' d'' g''>16 <b' d'' f''>8 | % m.34

    % Page 8 (p10), System 4 (m. 35-38)
    <c'' ees''>8. <c'' ees'' fis''>16 <c'' ees'' g''>8
    << { \voiceOne d'''4. } \new Voice { \voiceTwo <d'' g''>8. g''16 d''8 } >> | % m.35
    <<
      { \voiceOne c'''4. \grace { a''16( bes''16 } a''4.) } % m.36
      \new Voice { \voiceTwo <c'' g''>8. g''16 c''8 <c'' d'' fis''>8. g''16 a''8 }
    >> | % m.36
    <<
      { \voiceOne bes''4. <bes'' d'''>4. } % m.37
      \new Voice { \voiceTwo <bes' d''>8. g''16 d''8 <d'' g''>8. g''16 d''8 }
    >> | % m.37
    <<
      { \voiceOne a''4. a''8. bes''16 a''8 } % m.38
      \new Voice { \voiceTwo <c'' ees''>8. ees''16 a'8 <cis'' g''>4. }
    >> | % m.38
    \oneVoice

    % Page 8 (p10), System 5 (m. 39-42)
    <d'' a'' d'''>4.\> r8. d''16 d''8\! | % m.39
    <<
      { \voiceOne d''8.(\p g''16 a''8) bes''8.( a''16 g''8) } % m.40
      \new Voice { \voiceTwo <g' bes'>4. <d'' g''>4. }
    >> | % m.40
    <<
      { \voiceOne g''8. a''16 g''8 bes''8. a''16 g''8 } % m.41
      \new Voice { \voiceTwo <c'' d''>4. <cis'' d''>8. <c'' ees''>16 <bes' d''>8 }
    >> | % m.41
    <<
      { \voiceOne g''8. a''16 g''8 f''8. g''16 ees''8 } % m.42
      \new Voice { \voiceTwo <bes' d''>8. <c'' ees''>16 <bes' d''>8 <a' c''>8. <bes' d''>16 <g' bes'>8 }
    >> | % m.42
    \oneVoice

    % Page 9 (p11), System 1 (m. 43-46)
    <fis' a' d''>4.\> r8 r16\! d'16\p d'8 | % m.43
    <<
      { \voiceOne d'8. g'16 a'8 bes'8. a'16 g'8 } % m.44
      \new Voice { \voiceTwo <g bes>4. <d' g'>4. }
    >> | % m.44
    <<
      { \voiceOne g'8. a'16 g'8 bes'8. a'16 g'8 } % m.45
      \new Voice { \voiceTwo <c' d'>4. <cis' d'>4. }
    >> | % m.45
    <<
      { \voiceOne g'8. a'16 g'8 f'8. g'16 ees'8 } % m.46
      \new Voice { \voiceTwo <bes d'>8. <c' ees'>16 <bes d'>8 <a c'>8. <bes d'>16 <g bes>8 }
    >> | % m.46
    \oneVoice

    % Page 9 (p11), System 2 (m. 47-49)
    <a d'>4. << { \voiceOne d'8._\markup { \dynamic p \italic "sempre" } d'16 d'8 } \new Voice { \voiceTwo c'4. } >> \oneVoice | % m.47
    <bes d' g'>4\< a'8 <d' fis' g' bes'>4\> a'8\! | % m.48
    <bes d' g'>4 g'8 <c' d'>8. <c' d'>16 <c' d'>8 | % m.49

    % Page 9 (p11), System 3 (m. 50-52)
    <bes d' g'>4\< a'8 <d' fis' g' bes'>4\> a'8\! | % m.50
    <bes d' g'>4 g'8 <bes d'>8. <bes d'>16 <bes d'>8 | % m.51
    <bes f'>4 f'8 <a f'>4 d'8 \clef bass | % m.52

    % Page 9 (p11), System 4 (m. 53-55)
    <f bes>4 bes8 << { \voiceOne bes8. bes16 c'8 } \new Voice { \voiceTwo a4. } >> \oneVoice | % m.53
    <f a c'>4. << { \voiceOne bes8. bes16 c'8 } \new Voice { \voiceTwo aes4. } >> \oneVoice | % m.54
    <g bes d'>4 ees'8 <bes d' f'>4 ees'8 | % m.55

    % Page 9 (p11), System 5 (m. 56-58)
    <g bes d'>4 c'8 << { \voiceOne bes8.\< bes16 c'8 } \new Voice { \voiceTwo g4 g8 } >> \oneVoice | % m.56
    <fis a d'>2.\!~ | % m.57
    <fis a d'>4. \clef treble d'8.\> d'16 d'8\! | % m.58

    % Page 10 (p12), System 1 (m. 59-63)
    <b! d' f'>4\p g'8 \acciaccatura bes'8 <b d' aes'>4 g'8 | % m.59
    <b! d' f'>4 g'8 << { \voiceOne b!8. c'16 d'8 } \new Voice { \voiceTwo aes4. } >> \oneVoice | % m.60
    <b! d' f'>4 g'8 \acciaccatura bes'8 <b d' aes'>4 g'8 | % m.61
    <b! d' f'>4 g'8 <g' d'' f'' g''>8.\< <g' ais' f'' g''>16 <g' b'! f'' g''>8\! | % m.62
    <g'' c''' ees''' g'''>2.\f | % m.63

    % Page 10 (p12), System 2 (m. 64-68)
    r4 r8 <ees' g' a'>8. <ees' g' bes'>16 <ees' g' c''>8 | % m.64
    <ees' g' c'' ees''>4. <g' a' c''>8. <g' a' d''>16 <g' a' ees''>8 | % m.65
    <g' a' d'' a''>4.\fermata << { \voiceOne g'8. a'16 g'8 } \new Voice { \voiceTwo <c' ees'>4. } >> \oneVoice | % m.66
    <d' g' d''>4. r8 r16 d'16 d'8 | % m.67
    <<
      { \voiceOne ees'8. g'16 a'8 bes'8. c''16 d''8 } % m.68
      \new Voice { \voiceTwo <a c'>4. <ees' g'>4. }
    >> | % m.68
    \oneVoice

    % Page 10 (p12), System 3 (m. 69-71)
    <ees' g' d''>4. << { \voiceOne g'8. d''16 bes'8 } \new Voice { \voiceTwo des'4. } >> \oneVoice | % m.69
    <<
      { \voiceOne aes'8. d''16 g'8 \grace { fis'16( g'16 } f'8.)\> e'!16 f'8 } % m.70
      \new Voice { \voiceTwo c'4. c'4. }
    >> | % m.70
    \oneVoice
    <bes g'>4. << { \voiceOne <c' d'>8.\!\p <c' d'>16 <c' d'>8 } \new Voice { \voiceTwo a4. } >> \oneVoice | % m.71
  }

  % Coda: Page 10 (p12), System 3 bar 4 - System 5 (m. 72-82)
  <bes d' g'>4 a'8 <d' fis' g' bes'>4 a'8 | % m.72

  % Page 10 (p12), System 4 (m. 73-76)
  <bes d' g'>4 g'8 << { \voiceOne <c' d'>8._\markup { \italic "dim." } <c' d'>16 <c' d'>8 } \new Voice { \voiceTwo a4. } >> \oneVoice | % m.73
  <bes d' g'>4 a'8 \acciaccatura bes'8 <d' fis' g' bes'>4 a'8 | % m.74
  <bes d' g'>8 fis16(\< g16 a16 bes16 cis'16 d'16)\! a16( bes16 cis'16 d'16 | % m.75
  fis'16 g'16) cis'16( d'16 fis'16 g'16 a'16 bes'16) fis'16(_\markup { \italic "cresc." } g'16 a'16 bes'16 | % m.76

  % Page 10 (p12), System 5 (m. 77-82)
  cis''16 d'') a'16( bes'16 cis''16 d''16 fis''16 g'')_\markup { \italic "cresc." } cis''16( d''16 fis''16 g''16 | % m.77
  a''16 bes'') fis''16( g''16 a''16 bes''16 cis'''16 d''') a''16( bes''16 cis'''16 d'''16 | % m.78
  g'''4.) <c'' d'' fis'' a'' d'''>4.\f | % m.79
  <bes' d'' g'' bes''>4. <a' c'' d'' fis''>4. | % m.80
  <g' bes' d'' g''>2. | % m.81
  <g'' bes'' d''' g'''>2.\fermata^\marcato \bar "|." | % m.82
}

left = {
  \clef bass
  \key g \minor
  \time 6/8

  % Page 7 (p09), System 1 (m. 1-5)
  R2. | % m.1
  R2.\> | % m.2
  r4 r8 d4.\!\p | % m.3
  \acciaccatura f8 ees4. d4. | % m.4
  \repeat volta 2 {
    <g, d g>4. <g, c'>4.\arpeggio | % m.5

    % Page 7 (p09), System 2 (m. 6-10)
    <g, bes>4.\arpeggio <g, d a>4.\arpeggio | % m.6
    <g, d g>4. <g, c'>4.\arpeggio | % m.7
    <g, bes>4.\arpeggio <ges, ges>4. | % m.8
    << { \voiceOne d4. ees4. } \new Voice { \voiceTwo f,2. } >> \oneVoice | % m.9
    <bes, d>4. <ees, bes,>4. | % m.10

    % Page 7 (p09), System 3 (m. 11-15)
    <bes,, bes,>4. <ees, bes,>4. | % m.11
    <bes,, bes,>4. <g, c>4. | % m.12
    bes,4. <ees, ees>4 g,8 | % m.13
    <d, d>2.~ | % m.14
    <d, d>2. \clef treble | % m.15

    % Page 7 (p09), System 4 (m. 16-20)
    <g d' g'>4. <g c''>4.\arpeggio | % m.16
    <g bes'>4.\arpeggio <g d' a'>4.\arpeggio | % m.17
    <g d' g'>4. <g c''>4.\arpeggio | % m.18
    <g bes'>4.\arpeggio <ges ges'>4. \clef bass | % m.19
    << { \voiceOne d'4. ees'4. } \new Voice { \voiceTwo f2. } >> \oneVoice | % m.20

    % Page 8 (p10), System 1 (m. 21-25)
    <bes d'>4. <ees ees'>4. | % m.21
    <bes, bes>4. <ees bes>4. | % m.22
    <bes, bes>4. <g c'>4. | % m.23
    bes4. <ees ees'>4 g8 | % m.24
    <d d'>2.~ | % m.25

    % Page 8 (p10), System 2 (m. 26-30)
    <d d'>4. r4 r8 | % m.26
    <g, aes>2. | % m.27
    << { \voiceOne aes4. f8. ees16 d8 } \new Voice { \voiceTwo g,4.~ g,4. } >> \oneVoice | % m.28
    <g, aes>2. | % m.29
    << { \voiceOne aes4. b!8. cis'16 d'8 } \new Voice { \voiceTwo g,4. \acciaccatura f,8 g,4. } >> \oneVoice | % m.30

    % Page 8 (p10), System 3 (m. 31-34)
    <c, c>4 \clef treble <c' g' c''>8 <c' g' c''>8. <c' g' c''>16 <c' g'>8 | % m.31
    <c' aes' b'!>8. <c' aes'>16 <c' aes'>8 <c' aes'>8. <c' aes'>16 <c' aes'>8 | % m.32
    <c' g'>8. <c' g'>16 <c' g'>8 <c' g' c''>8. <c' g' c''>16 <c' g'>8 | % m.33
    <c' aes' b'!>8. <c' aes'>16 <c' aes'>8 <c' aes'>8. <c' aes'>16 <c' aes'>8 | % m.34

    % Page 8 (p10), System 4 (m. 35-38)
    <c' g'>4. <bes g'>4. | % m.35
    << { \voiceOne c'4. a4. } \new Voice { \voiceTwo g2. } >> \oneVoice | % m.36
    << { \voiceOne bes4. b!4. } \new Voice { \voiceTwo g4.~ g4. } >> \oneVoice | % m.37
    << { \voiceOne c'4. b!4 d'8 } \new Voice { \voiceTwo g2. } >> \oneVoice | % m.38

    % Page 8 (p10), System 5 (m. 39-42)
    << { \voiceOne fis'4. s4. } \new Voice { \voiceTwo d'8. cis'16 d'8 d'4. } >> \oneVoice | % m.39
    << { \voiceOne g'2. } \new Voice { \voiceTwo d'8. cis'16 d'8 d'4. } >> \oneVoice | % m.40
    << { \voiceOne gis'2. } \new Voice { \voiceTwo d'8. cis'16 d'8 d'4. } >> \oneVoice | % m.41
    d'8. d'16 d'8 d'4. | % m.42

    % Page 9 (p11), System 1 (m. 43-46)
    d'8. ees'16 d'8 d'8 r8 r8 \clef bass | % m.43
    << { \voiceOne g2. } \new Voice { \voiceTwo d8. cis16 d8 d4. } >> \oneVoice | % m.44
    << { \voiceOne gis2. } \new Voice { \voiceTwo d8. cis16 d8 d4. } >> \oneVoice | % m.45
    d8. d16 d8 d4. | % m.46

    % Page 9 (p11), System 2 (m. 47-49)
    << { \voiceOne fis4. g4. } \new Voice { \voiceTwo d16 cis16 d16 cis16 d16 cis16 ees16 d16 cis16 d16 ees16 d16 } >> \oneVoice | % m.47
    << { \voiceOne g16( fis16 f!16 e!16 ees16 d16) cis16( d16 ees16 e!16 f16 fis16) } \new Voice { \voiceTwo g,4. r4 r8 } >> \oneVoice | % m.48
    << { \voiceOne g16( fis16 g16 d16 cis16 d16 fis16 d16 cis16 d16 ees16 d16) } \new Voice { \voiceTwo g,4. r4 r8 } >> \oneVoice | % m.49

    % Page 9 (p11), System 3 (m. 50-52)
    << { \voiceOne g16( fis16 f!16 e!16 ees16 d16 cis16 d16 ees16 e!16 f!16 fis16) } \new Voice { \voiceTwo g,4. r4 r8 } >> \oneVoice | % m.50
    << { \voiceOne g16( fis16 g16 d16 cis16 d16) ges,16( d16 cis16 d16 ees16 d16) } \new Voice { \voiceTwo g,4. ges,4. } >> \oneVoice | % m.51
    << { \voiceOne d16( cis16 d16 cis16 d16 bes,16) ees16( d16 ees16 c!16 f16 ees16) } \new Voice { \voiceTwo f,4. f,4. } >> \oneVoice | % m.52

    % Page 9 (p11), System 4 (m. 53-55)
    << { \voiceOne d16( cis16 d16 cis16 d16 bes,16) } \new Voice { \voiceTwo bes,4. } >> \oneVoice
    ees,16( a,16 bes,16 ees16 f16 ees16) | % m.53
    bes,16( e!16 f16 cis16 d16 bes,16) ees,16( a,16 bes,16 ees16 ges16 ees16) | % m.54
    bes,16( a,16 bes,16 cis16 d16 bes,16) g,16( b,!16 c!16 d16 ees16 g,16) | % m.55

    % Page 9 (p11), System 5 (m. 56-58)
    bes,16( a,16 bes,16 cis16 d16 bes,16) ees,16( g,16 bes,16 c!16 ees16 g,16) | % m.56
    d,16( cis16 d16 fis,16 a,16 g,16) eis,16( fis,16 cis,16 d,16 gis,,16 a,,16) | % m.57
    d,2. | % m.58

    % Page 10 (p12), System 1 (m. 59-63)
    <g, aes>2. | % m.59
    << { \voiceOne aes4. f8. ees16 d8 } \new Voice { \voiceTwo g,4.~ g,4. } >> \oneVoice | % m.60
    <g, aes>2. | % m.61
    << { \voiceOne aes4. b!8. cis'16 d'8 } \new Voice { \voiceTwo g,4. g,4. } >> \oneVoice | % m.62
    c,16( g,16 c16 ees16 g16 c'16 \clef treble ees'16 g'16 c''16 ees''16 g''16 c'''16 | % m.63

    % Page 10 (p12), System 2 (m. 64-68)
    ees'''4.) \clef bass c'8. bes16 a8 | % m.64
    a4. ees'8. d'16 c'8 | % m.65
    c'4.\fermata a4. | % m.66
    << { \voiceOne bes4. r4 r8 } \new Voice { \voiceTwo d8. cis16 d8 d4. } >> \oneVoice | % m.67
    << { \voiceOne g2. } \new Voice { \voiceTwo d8. cis16 d8 d4. } >> \oneVoice | % m.68

    % Page 10 (p12), System 3 (m. 69-71)
    << { \voiceOne c'4. bes4. } \new Voice { \voiceTwo d8. cis16 d8 ees4. } >> \oneVoice | % m.69
    <aes, f>4. d4. | % m.70
    << { \voiceOne d8. ees16 d8 d4. } \new Voice { \voiceTwo g,4. s4. } >> \oneVoice | % m.71
  }

  % Coda: Page 10 (p12), System 3 bar 4 - System 5 (m. 72-82)
  << { \voiceOne d8. ees16 d8 d4. } \new Voice { \voiceTwo g,4. s4. } >> \oneVoice | % m.72

  % Page 10 (p12), System 4 (m. 73-76)
  << { \voiceOne d8. ees16 d8 d4. } \new Voice { \voiceTwo g,4. s4. } >> \oneVoice | % m.73
  << { \voiceOne d8. ees16 d8 d4. } \new Voice { \voiceTwo g,4. s4. } >> \oneVoice | % m.74
  <g, d>8 fis,16( g,16 a,16 bes,16 cis16 d16) a,16( bes,16 cis16 d16 | % m.75
  fis16 g16) cis16( d16 fis16 g16 a16 bes16) fis16( g16 a16 bes16 \clef treble | % m.76

  % Page 10 (p12), System 5 (m. 77-82)
  cis'16 d') a16( bes16 cis'16 d'16 fis'16 g') cis'16( d'16 fis'16 g'16 | % m.77
  a'16 bes') fis'16( g'16 a'16 bes'16 cis''16 d'') a'16( bes'16 cis''16 d''16 | % m.78
  g''4.) \clef bass <d, d>4. | % m.79
  <g, g>4. <d, d>4. | % m.80
  <g,, g,>2. \clef treble | % m.81
  <g d' g'>2.\fermata_\marcato\arpeggio \bar "|." | % m.82
}

music = \new PianoStaff <<
  \new Staff = "right" \right
  \new Staff = "left" \left
>>

\score {
  \music
  \layout { }
}

\score {
  \unfoldRepeats { \music }
  \midi {
    \tempo 4. = 108
  }
}
