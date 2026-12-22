\version "2.26.0"

\header {
  title = "Suite española, Op. 47 — No. 8. Cuba (Notturno)"
  composer = "Isaac Albéniz (1860-1909)"
  tagline = ##f
}

#(set-global-staff-size 18.5)

% Source: Isaac Albéniz, Suite espagnole, Op. 47, No. 8 Cuba (Notturno)
% 1912 Friedrich Hofmeister, Leipzig, Pl. H. 8885 (public domain), pp. 45-50 (155 printed bars; 181 unfolded).
% Strict absolute pitch mode throughout; explicit barchecks on every measure.

% Reusable Intro vamp bars (Eb major / Bb7 over F)
vampOddRh = {
  <<
    { \voiceOne <ees' g'>4. r8 <ees' g'>4 }
    \new Voice { \voiceTwo bes8 a!8 bes8 g8 g8 bes8 }
  >> \oneVoice |
}

vampEvenRh = {
  <<
    { \voiceOne <d' aes'!>4. r8 aes'4 }
    \new Voice { \voiceTwo a!8 bes8 c'8 cis'8 d'8 bes8 }
  >> \oneVoice |
}

vampOddLh = { <ees, ees>4. r8 <bes,, bes,>4 | }
vampEvenLh = { <f, f>4. r8 <bes,, bes,>4 | }

right = {
  \clef treble
  \key ees \major
  \time 6/8
  \tempo "Allegretto." 4. = 66
  \set Staff.connectArpeggios = ##t

  % === Page 45, System 1: mm. 1-4 (Intro) ===
  % m. 1
  <<
    { \voiceOne <ees' g'>4. r8 <ees' g'>4 }
    \new Voice { \voiceTwo bes8_\markup { \dynamic p \italic "legato" } a!8 bes8 g8 g8 bes8 }
  >> \oneVoice |
  % m. 2-4
  \vampEvenRh
  \vampOddRh
  \vampEvenRh

  % === Page 45, Systems 2-4: mm. 5-16 (Repeat 1) ===
  \repeat volta 2 {
    % m. 5
    <ees' ees''>8_\markup { \dynamic p \italic "espr." }( <f' f''>8 <g' g''>8) \tuplet 2/3 { <bes' bes''>8( <bes' bes''>8) } |
    % m. 6
    r8 <bes' bes''>8( <c'' c'''>8 <d'' d'''>8 <ees'' ees'''>8 <c'' c'''>8) |
    % m. 7
    <c'' c'''>8( <d'' d'''>8 <c'' c'''>8) \tuplet 2/3 { <g' g''>8( <g' g''>8) } |
    % m. 8
    r8 <f' f''>8( <g' g''>8 <aes' aes''>8 <bes' bes''>8 <aes' aes''>8) |
    % m. 9
    <aes' aes''>8( <g' g''>8 <f' f''>8) \tuplet 2/3 { <c' c''>8( <c' c''>8) } |
    % m. 10
    <<
      { \voiceOne r8 f'8( g'8 aes'8 bes'8 aes'8) }
      \new Voice { \voiceTwo s8 d'4~ d'4. }
    >> \oneVoice |
    % m. 11
    <<
      { \voiceOne g'8\prall( f'8 ees'8 bes8 c'8 ees'8 }
      \new Voice { \voiceTwo ees'4 s8 r4 r8 }
    >> \oneVoice |
    % m. 12
    <aes d'>8 f'8 d'8 \tuplet 2/3 { c'8\prall <aes bes>8) } |
    % m. 13-16
    \vampOddRh
    \vampEvenRh
    \vampOddRh
    \vampEvenRh
  }

  % === Page 46, Systems 1-2: mm. 17-24 (Theme A2) ===
  % m. 17
  <ees' ees''>8( <f' f''>8 <g' g''>8 <bes' bes''>4.) |
  % m. 18
  r8 <bes' bes''>8( <c'' c'''>8 <des'' des'''>8 <ees'' ees'''>8 <c'' c'''>8 |
  % m. 19
  <c'' c'''>8 <bes' bes''>8 <ees' ees''>8) <ees' ees''>8 <f' f''>4 |
  % m. 20
  r8 <aes' aes''>8( <bes' bes''>8 <c'' c'''>8 <ees'' ees'''>8 <c'' c'''>8 |
  % m. 21
  <c'' c'''>8 <bes' bes''>8 <ees' ees''>8 <ees' ees''>8 <aes' aes''>4)~ |
  % m. 22
  <aes' aes''>8 <aes' c'' f'' aes''>4.\accent <c'' f'' aes'' c'''>4 |
  % m. 23
  r8 <ees' ees''>4._\mf\<( <aes' aes''>4~ |
  % m. 24
  <aes' aes''>8 <ces'' ees'' aes'' ces'''>4.\! <ees'' aes'' ces''' ees'''>4) |

  % === Page 46, Systems 2-4: mm. 25-32 (Theme A1 Climax) ===
  % m. 25
  <ees' ees''>8_\f( <f' f''>8 <g' g''>8) \tuplet 2/3 { <bes' bes''>8( <bes' bes''>8) } |
  % m. 26
  r8 <bes' bes''>8( <c'' c'''>8 <d'' d'''>8 <ees'' ees'''>8 <c'' c'''>8) |
  % m. 27
  <c'' c'''>8( <d'' d'''>8 <c'' c'''>8 \tuplet 2/3 { <aes' aes''>8 <g' g''>8) } |
  % m. 28
  r8 <bes' bes''>8( <c'' c'''>8 <bes' bes''>8 <aes' aes''>8 <g' g''>8) |
  % m. 29
  <f' f''>8( <g' g''>8 <aes' aes''>8 \tuplet 2/3 { <ees'' ees'''>8 <c'' c'''>8) } |
  % m. 30
  r8 <c'' c'''>8( <ees'' ees'''>8 <c'' c'''>8 <aes' aes''>8 <g' g''>8 |
  % m. 31
  <f' f''>8 <g' g''>8 <aes' aes''>8) \tuplet 2/3 { <d'' d'''>8( <c'' c'''>8 } |
  % m. 32
  <d'' d'''>8) <a'! a''!>8( <bes' bes''>8_\markup { \italic "poco rit." } \tuplet 2/3 { <c'' c'''>8 <bes' bes''>8) } |

  % === Page 46, System 4: mm. 33-36 (Intro return) ===
  % m. 33
  <<
    { \voiceOne <ees' g'>4.^\markup { \italic "a tempo" } r8 <ees' g'>4 }
    \new Voice { \voiceTwo bes8_\p a!8 bes8 g8 g8 bes8 }
  >> \oneVoice |
  % m. 34-36
  \vampEvenRh
  \vampOddRh
  \vampEvenRh

  % === Page 46, System 5 & Page 47, System 1: mm. 37-44 (Theme A1 pp) ===
  % m. 37
  <ees' ees''>8_\pp( <f' f''>8 <g' g''>8) \tuplet 2/3 { <bes' bes''>8( <bes' bes''>8) } |
  % m. 38
  r8 <bes' bes''>8( <c'' c'''>8 <d'' d'''>8 <ees'' ees'''>8 <c'' c'''>8) |
  % m. 39
  <c'' c'''>8( <d'' d'''>8 <c'' c'''>8) \tuplet 2/3 { <g' g''>8( <g' g''>8) } |
  % m. 40
  r8 <f' f''>8( <g' g''>8 <aes' aes''>8 <bes' bes''>8 <aes' aes''>8) |
  % m. 41
  <aes' aes''>8( <g' g''>8 <f' f''>8) \tuplet 2/3 { <c' c''>8( <c' c''>8) } |
  % m. 42
  <<
    { \voiceOne r8 f'8( g'8 aes'8 bes'8 aes'8) }
    \new Voice { \voiceTwo s8 d'4~ d'4. }
  >> \oneVoice |
  % m. 43
  <<
    { \voiceOne g'8\prall( f'8 ees'8 bes8 c'8 ees'8 }
    \new Voice { \voiceTwo ees'4 s8 r4 r8 }
  >> \oneVoice |
  % m. 44
  <aes d'>8 f'8 d'8 \tuplet 2/3 { c'8\prall <aes bes>8) } |

  % === Page 47, Systems 1-3: mm. 45-52 (Theme A1 pp repeat) ===
  % m. 45
  <ees' ees''>8_\pp( <f' f''>8 <g' g''>8) \tuplet 2/3 { <bes' bes''>8( <bes' bes''>8) } |
  % m. 46
  r8 <bes' bes''>8( <c'' c'''>8 <d'' d'''>8 <ees'' ees'''>8 <c'' c'''>8) |
  % m. 47
  <c'' c'''>8( <d'' d'''>8 <c'' c'''>8) \tuplet 2/3 { <g' g''>8( <g' g''>8) } |
  % m. 48
  r8 <f' f''>8( <g' g''>8 <aes' aes''>8 <bes' bes''>8 <aes' aes''>8) |
  % m. 49
  <aes' aes''>8( <g' g''>8 <f' f''>8) \tuplet 2/3 { <c' c''>8( <c' c''>8) } |
  % m. 50
  <<
    { \voiceOne r8 f'8( g'8 aes'8 bes'8 aes'8) }
    \new Voice { \voiceTwo s8 d'4~ d'4. }
  >> \oneVoice |
  % m. 51
  <<
    { \voiceOne g'8\prall( f'8 ees'8 bes8 c'8 ees'8 }
    \new Voice { \voiceTwo ees'4 s8 r4 r8 }
  >> \oneVoice |
  % m. 52
  <aes d'>8 f'8 d'8 \tuplet 2/3 { c'8\prall <aes bes>8) } |

  % === Page 47, Systems 3-4: mm. 53-60 (Vamp transition to Trio) ===
  % m. 53-57
  \vampOddRh
  \vampEvenRh
  \vampOddRh
  \vampEvenRh
  \vampOddRh
  % m. 58
  <<
    { \voiceOne <ees' g'>4.^\markup { \italic "poco rit." } r8 <ees' g'>4 }
    \new Voice { \voiceTwo bes8 a!8 bes8 g8 g8 bes8 }
  >> \oneVoice |
  % m. 59-60
  <bes ees' g'>2.~ |
  <bes ees' g'>4. r4 r8 |

  % === Page 47, Systems 4-5: mm. 61-69 (Trio B1 in B major) ===
  \key b \major
  \repeat volta 2 {
    % m. 61
    <b' dis''>2._\markup { \dynamic p \italic "cantabile" } |
    % m. 62
    cis''8(\< dis''8 e''8 fis''8 ais''8 gis''8)\! |
    % m. 63
    <b' dis''>2.\> |
    % m. 64
    cis''8(\!\< dis''8 e''8 fis''8 gis''8 e''8 |
    % m. 65
    dis''8\! cis''8 b'8 gis'8 ais'8 b'8 |
    % m. 66
    <gis' dis''>8\> e''8 dis''8 fis''8^\markup { \italic "poco rit." } gis''8 fis''8)\! |
    % m. 67
    <fis' ais' cis'' fis''>2._\pp |
  }
  \alternative {
    {
      % m. 68 (1. ending)
      e''2. |
    }
    {
      % m. 69 (2. ending)
      R2. |
    }
  }

  % === Page 48, Systems 1-2: mm. 70-78 (Trio B2 in G-sharp minor / B major) ===
  \repeat volta 2 {
    % m. 70
    \acciaccatura cis''8 dis''2._\p\< |
    % m. 71
    r8\!\> cis''8^\markup { \italic "tenuto" }( dis''8 e''8 fis''8 gis''8)\! |
    % m. 72
    \acciaccatura cis''8 dis''2. |
    % m. 73
    r8_\mf b'8(\< dis''8 cis''8\prall b'8 ais'8) |
    % m. 74
    \grace s8 fisis'8(\!\> gis'8 ais'8 dis''8 eis''8 fisis''8)\! |
    % m. 75
    <gis' gis''>8(\> dis''8 cis''8 b'8\prall ais'8 gis'8)\! |
    % m. 76
    \acciaccatura cisis'8 <dis' dis''>2. |
  }
  \alternative {
    {
      % m. 77 (1. ending)
      <cisis' gis'>2. |
    }
    {
      % m. 78 (2. ending)
      <dis'\repeatTie dis''\repeatTie>2. |
    }
  }

  % === Page 48, Systems 2-4: mm. 79-86 (Trio B1 return) ===
  % m. 79
  <b' dis''>2._\p |
  % m. 80
  cis''8(\< dis''8 e''8\! fis''8\> ais''8 gis''8)\! |
  % m. 81
  <b' dis''>2. |
  % m. 82
  cis''8(\< dis''8 e''8 fis''8 gis''8 e''8)\! |
  % m. 83
  dis''8(\> cis''8 b'8 gis'8 ais'8 b'8)\! |
  % m. 84
  <gis' dis''>8(\> e''8 dis''8 fis''8^\markup { \italic "poco rit." } gis''8 fis''8)\! |
  % m. 85
  <fis' ais' cis'' fis''>2._\pp |
  % m. 86
  ais'8( gis'8 fis'8 dis'8 b8 gis8) |

  % === Page 48, Systems 4-5: mm. 87-94 (Enharmonic bridge to Eb major) ===
  % m. 87
  <<
    { \voiceOne <dis' gis'>4. r4 r8 }
    \new Voice { \voiceTwo b8( ais8 b8 gis8 b8 dis'8) }
  >> \oneVoice |
  % m. 88
  <<
    { \voiceOne <dis' gis'>4.^\markup { \italic "poco stretto" }\< r4 r8 }
    \new Voice { \voiceTwo b8( ais8 b8 gis8 b8 dis'8) }
  >> \oneVoice |
  % m. 89
  <<
    { \voiceOne <dis' gis'>4. r4 r8\! }
    \new Voice { \voiceTwo b8( ais8 b8 gis8 b8 dis'8) }
  >> \oneVoice |
  % m. 90
  <<
    { \voiceOne <dis' gis'>4.^\markup { \italic "rit. molto" } r4 r8\fermata }
    \new Voice { \voiceTwo b8( ais8 b8 gis8 b8 dis'8\fermata) }
  >> \oneVoice |
  % m. 91
  <<
    { \voiceOne <ees' g'!>4. r4 r8 }
    \new Voice { \voiceTwo bes8(_\pp a!8 bes8 g!8 bes8 ees'8) }
  >> \oneVoice |
  % m. 92
  <<
    { \voiceOne <ees' g'!>4.^\markup { \italic "poco cresc." } r4 r8 }
    \new Voice { \voiceTwo bes8( a!8 bes8 g!8 bes8 ees'8) }
  >> \oneVoice |
  % m. 93
  <d'! bes' c''!>8 <d' aes' bes'>8 <d' bes' c''>8 <d' aes' bes'>8 <d' bes' c''>8 <d' aes' bes'>8 |
  % m. 94
  <d''! bes'' c'''!>8 <d'' aes'' bes''>8 <d'' bes'' c'''>8 <d'' aes'' bes''>8 <d'' bes'' c'''>8 <d'' aes'' bes''>8 |

  % === Page 49, Systems 1-3: mm. 95-110 (Tempo I. Recapitulation) ===
  \bar "||"
  \key ees \major
  % m. 95
  <<
    { \voiceOne <ees' g'>4.^\markup { \bold "Tempo I." } r8 <ees' g'>4 }
    \new Voice { \voiceTwo bes8_\p a!8 bes8 g8 g8 bes8 }
  >> \oneVoice |
  % m. 96-97
  \vampEvenRh
  \vampOddRh
  % m. 98
  <<
    { \voiceOne <d' aes'!>4. r8 aes'4 }
    \new Voice { \voiceTwo a!8 bes8 c'8 cis'8\< d'8 bes8\! }
  >> \oneVoice |
  % m. 99
  <ees' ees''>8( <f' f''>8 <g' g''>8) \tuplet 2/3 { <bes' bes''>8( <bes' bes''>8) } |
  % m. 100
  r8 <bes' bes''>8( <c'' c'''>8 <d'' d'''>8 <ees'' ees'''>8 <c'' c'''>8) |
  % m. 101
  <c'' c'''>8(\> <d'' d'''>8 <c'' c'''>8) \tuplet 2/3 { <g' g''>8( <g' g''>8)\! } |
  % m. 102
  r8 <f' f''>8( <g' g''>8 <aes' aes''>8 <bes' bes''>8 <aes' aes''>8) |
  % m. 103
  <aes' aes''>8( <g' g''>8 <f' f''>8) \tuplet 2/3 { <c' c''>8( <c' c''>8) } |
  % m. 104
  <<
    { \voiceOne r8 f'8( g'8 aes'8 bes'8 aes'8) }
    \new Voice { \voiceTwo s8 d'4~ d'4. }
  >> \oneVoice |
  % m. 105
  <<
    { \voiceOne g'8\prall( f'8 ees'8 bes8 c'8 ees'8 }
    \new Voice { \voiceTwo ees'4 s8 r4 r8 }
  >> \oneVoice |
  % m. 106
  <aes d'>8 f'8 d'8 \tuplet 2/3 { c'8\prall <aes bes>8) } |
  % m. 107-110
  \vampOddRh
  \vampEvenRh
  \vampOddRh
  \vampEvenRh

  % === Page 49, Systems 3-4: mm. 111-118 (Theme A2 Recap) ===
  % m. 111
  <ees' ees''>8( <f' f''>8 <g' g''>8 <bes' bes''>4.) |
  % m. 112
  r8 <bes' bes''>8( <c'' c'''>8 <des'' des'''>8 <ees'' ees'''>8 <c'' c'''>8 |
  % m. 113
  <c'' c'''>8 <bes' bes''>8 <ees' ees''>8) <ees' ees''>8 <f' f''>4 |
  % m. 114
  r8 <aes' aes''>8( <bes' bes''>8 <c'' c'''>8 <ees'' ees'''>8 <c'' c'''>8 |
  % m. 115
  <c'' c'''>8 <bes' bes''>8 <ees' ees''>8 <ees' ees''>8 <aes' aes''>4\accent)~ |
  % m. 116
  <aes' aes''>8 <aes' c'' f'' aes''>4.\accent <c'' f'' aes'' c'''>4 |
  % m. 117
  r8 <ees' ees''>4._\mf\<( <aes' aes''>4~ |
  % m. 118
  <aes' aes''>8 <ces'' ees'' aes'' ces'''>4.\! <ees'' aes'' ces''' ees'''>4) |

  % === Page 49, System 5 & Page 50, System 1: mm. 119-126 (Climax Recap) ===
  % m. 119
  <ees' ees''>8( <f' f''>8 <g' g''>8) \tuplet 2/3 { <bes' bes''>8( <bes' bes''>8) } |
  % m. 120
  r8 <bes' bes''>8( <c'' c'''>8 <d'' d'''>8 <ees'' ees'''>8 <c'' c'''>8) |
  % m. 121
  <c'' c'''>8( <d'' d'''>8 <c'' c'''>8 \tuplet 2/3 { <aes' aes''>8 <g' g''>8) } |
  % m. 122
  r8 <bes' bes''>8( <c'' c'''>8 <bes' bes''>8 <aes' aes''>8 <g' g''>8) |
  % m. 123
  <f' f''>8( <g' g''>8 <aes' aes''>8 \tuplet 2/3 { <ees'' ees'''>8 <c'' c'''>8) } |
  % m. 124
  r8 <c'' c'''>8( <ees'' ees'''>8 <c'' c'''>8 <aes' aes''>8 <g' g''>8 |
  % m. 125
  <f' f''>8 <g' g''>8 <aes' aes''>8) \tuplet 2/3 { <d'' d'''>8( <c'' c'''>8 } |
  % m. 126
  <d'' d'''>8) <a'! a''!>8( <bes' bes''>8_\markup { \italic "poco rit." } <c'' c'''>4 <bes' bes''>8) |

  % === Page 50, System 1: mm. 127-130 (Intro return) ===
  % m. 127
  <<
    { \voiceOne <ees' g'>4.^\markup { \italic "a tempo" } r8 <ees' g'>4 }
    \new Voice { \voiceTwo bes8_\p a!8 bes8 g8 g8 bes8 }
  >> \oneVoice |
  % m. 128-130
  \vampEvenRh
  \vampOddRh
  \vampEvenRh

  % === Page 50, Systems 2-3: mm. 131-138 (Theme A1 pp) ===
  % m. 131
  <ees' ees''>8_\pp( <f' f''>8 <g' g''>8) \tuplet 2/3 { <bes' bes''>8( <bes' bes''>8) } |
  % m. 132
  r8 <bes' bes''>8( <c'' c'''>8 <d'' d'''>8 <ees'' ees'''>8 <c'' c'''>8) |
  % m. 133
  <c'' c'''>8( <d'' d'''>8 <c'' c'''>8) \tuplet 2/3 { <g' g''>8( <g' g''>8) } |
  % m. 134
  r8 <f' f''>8( <g' g''>8 <aes' aes''>8 <bes' bes''>8 <aes' aes''>8) |
  % m. 135
  <aes' aes''>8( <g' g''>8 <f' f''>8) \tuplet 2/3 { <c' c''>8( <c' c''>8) } |
  % m. 136
  <<
    { \voiceOne r8 f'8( g'8 aes'8 bes'8 aes'8) }
    \new Voice { \voiceTwo s8 d'4~ d'4. }
  >> \oneVoice |
  % m. 137
  <<
    { \voiceOne g'8\prall( f'8 ees'8 bes8 c'8 ees'8 }
    \new Voice { \voiceTwo ees'4 s8 r4 r8 }
  >> \oneVoice |
  % m. 138
  <aes d'>8 f'8 d'8 \tuplet 2/3 { c'8\prall <aes bes>8) } |

  % === Page 50, Systems 3-4: mm. 139-146 (Theme A1 pp repeat) ===
  % m. 139
  <ees' ees''>8_\pp( <f' f''>8 <g' g''>8) \tuplet 2/3 { <bes' bes''>8( <bes' bes''>8) } |
  % m. 140
  r8 <bes' bes''>8( <c'' c'''>8 <d'' d'''>8 <ees'' ees'''>8 <c'' c'''>8) |
  % m. 141
  <c'' c'''>8( <d'' d'''>8 <c'' c'''>8) \tuplet 2/3 { <g' g''>8( <g' g''>8) } |
  % m. 142
  r8 <f' f''>8( <g' g''>8 <aes' aes''>8 <bes' bes''>8 <aes' aes''>8) |
  % m. 143
  <aes' aes''>8( <g' g''>8 <f' f''>8) \tuplet 2/3 { <c' c''>8( <c' c''>8) } |
  % m. 144
  <<
    { \voiceOne r8 f'8( g'8 aes'8 bes'8 aes'8) }
    \new Voice { \voiceTwo s8 d'4~ d'4. }
  >> \oneVoice |
  % m. 145
  <<
    { \voiceOne g'8\prall( f'8 ees'8 bes8 c'8 ees'8 }
    \new Voice { \voiceTwo ees'4 s8 r4 r8 }
  >> \oneVoice |
  % m. 146
  <aes d'>8 f'8 d'8 \tuplet 2/3 { c'8\prall <aes bes>8) } |

  % === Page 50, Systems 4-5: mm. 147-155 (Coda) ===
  % m. 147
  <<
    { \voiceOne <ees' g'>4. r8 <ees' g'>4 }
    \new Voice { \voiceTwo bes8\< a!8 bes8 g8 g8 bes8\! }
  >> \oneVoice |
  % m. 148-151
  \vampEvenRh
  \vampOddRh
  \vampEvenRh
  \vampOddRh
  % m. 152
  <<
    { \voiceOne <ees' g'>4.^\markup { \italic "poco rit." } r8 <ees' g'>4 }
    \new Voice { \voiceTwo bes8 a!8 bes8 g8 g8 bes8 }
  >> \oneVoice |
  % m. 153
  <bes ees' g'>2.~ |
  % m. 154
  <bes ees' g'>4. <ees'' g'' bes'' ees'''>4. |
  % m. 155
  \ottava #1 <ees''' g''' bes''' ees''''>2.\fermata \ottava #0 | \bar "|."
}

left = {
  \clef bass
  \key ees \major
  \time 6/8
  \set Staff.connectArpeggios = ##t

  % === Page 45, System 1: mm. 1-4 ===
  \vampOddLh
  \vampEvenLh
  \vampOddLh
  \vampEvenLh

  % === Page 45, Systems 2-4: mm. 5-16 (Repeat 1) ===
  \repeat volta 2 {
    % m. 5
    ees8 g'4~ g'8 ees'8 bes8 |
    % m. 6
    f8 aes'4~ aes'8 d'8 bes8 |
    % m. 7
    ees8 g'4~ g'8 ees'8 bes8 |
    % m. 8
    f8 aes'4~ aes'8 d'8 bes8 |
    % m. 9
    ees8 g'4~ g'8 ees'8 bes8 |
    % m. 10
    aes,8 aes4~ aes8 e!8 f8 |
    % m. 11
    bes,8 g4~ g8 bes8 g8 |
    % m. 12
    bes,8 aes4~ aes8 e!8 f8 |
    % m. 13-16
    \vampOddLh
    \vampEvenLh
    \vampOddLh
    \vampEvenLh
  }

  % === Page 46, Systems 1-2: mm. 17-24 (Theme A2) ===
  % m. 17
  ees8 g'4~ g'8 ees'8 bes8 |
  % m. 18
  ees8 aes'4~ aes'8 des'8 bes8 |
  % m. 19
  ees8 g'4~ g'8 des'8 bes8 |
  % m. 20
  ees8 des'4~ des'8 aes8 f8 |
  % m. 21
  aes,8 c'4~ c'8 aes8 ees8 |
  % m. 22
  aes,8 f'4~ f'8 c'8 aes8 |
  % m. 23
  bes,8 ces'4~ ces'8 aes8 f8 |
  % m. 24
  bes,8 ees'4~ ees'8 ces'8 aes8 |

  % === Page 46, Systems 2-4: mm. 25-32 (Theme A1 Climax) ===
  % m. 25
  bes,8 g'4~ g'8 ees'8 bes8 |
  % m. 26
  bes,8 aes'4~ aes'8 d'8 bes8 |
  % m. 27
  ees8 g'4~ g'8 ees'8 bes8 |
  % m. 28
  c8 des'4~ des'8 c'8 e'!8 |
  % m. 29
  f,8 des'4~ des'8 f8 c'8 |
  % m. 30
  aes,8 aes4~ aes8 f8 c'8 |
  % m. 31
  bes,8 c'4~ c'8 aes8 f'8 |
  % m. 32
  d8 aes8 bes8 \tuplet 2/3 { d'8( c'8) } |

  % === Page 46, System 4: mm. 33-36 ===
  \vampOddLh
  \vampEvenLh
  \vampOddLh
  \vampEvenLh

  % === Page 46, System 5 & Page 47, System 1: mm. 37-44 ===
  % m. 37
  ees8 g'4~ g'8 ees'8 bes8 |
  % m. 38
  f8 aes'4~ aes'8 d'8 bes8 |
  % m. 39
  ees8 g'4~ g'8 ees'8 bes8 |
  % m. 40
  f8 aes'4~ aes'8 d'8 bes8 |
  % m. 41
  ees8 g'4~ g'8 ees'8 bes8 |
  % m. 42
  aes,8 aes4~ aes8 e!8 f8 |
  % m. 43
  bes,8 g4~ g8 bes8 g8 |
  % m. 44
  bes,8 aes4~ aes8 e!8 f8 |

  % === Page 47, Systems 1-3: mm. 45-52 ===
  % m. 45
  ees!8 g'4~ g'8 ees'8 bes8 |
  % m. 46
  f8 aes'4~ aes'8 d'8 bes8 |
  % m. 47
  ees8 g'4~ g'8 ees'8 bes8 |
  % m. 48
  f8 aes'4~ aes'8 d'8 bes8 |
  % m. 49
  ees8 g'4~ g'8 ees'8 bes8 |
  % m. 50
  aes,8 aes4~ aes8 e!8 f8 |
  % m. 51
  bes,8 g4~ g8 bes8 g8 |
  % m. 52
  bes,8 aes4~ aes8 e!8 f8 |

  % === Page 47, Systems 3-4: mm. 53-60 ===
  % m. 53
  <ees,! ees!>4. r8 <bes,, bes,>4 |
  % m. 54-58
  \vampEvenLh
  \vampOddLh
  \vampEvenLh
  \vampOddLh
  \vampOddLh
  % m. 59-60
  <ees, ees>2.~ |
  <ees, ees>4. r4 r8 |

  % === Page 47, Systems 4-5: mm. 61-69 (Trio B1 in B major) ===
  \key b \major
  \repeat volta 2 {
    % m. 61
    b,8( fis8 b8 dis'8 e'8 fis'8) |
    % m. 62
    <cis' e' fis'>2. |
    % m. 63
    b,8( fis8 b8 dis'8 e'8 fis'8) |
    % m. 64
    <cis' e' fis'>2. |
    % m. 65
    fis,8( cis8 fis8 ais8 b8 cis'8) |
    % m. 66
    <gis e'>2. |
    % m. 67
    fis,8( cis8 fis8 ais8 b8 cis'8) |
  }
  \alternative {
    {
      % m. 68 (1. ending)
      <ais cisis'>2. |
    }
    {
      % m. 69 (2. ending)
      fis'8(^\markup { \italic "dim." } dis'8 cis'8 b8 ais8 gis8) |
    }
  }

  % === Page 48, Systems 1-2: mm. 70-78 (Trio B2) ===
  \repeat volta 2 {
    % m. 70
    \grace s8 dis,8( ais,8 dis8 fisis8 ais8 dis'8) |
    % m. 71
    <gis e' gis'>2. |
    % m. 72
    \grace s8 dis,8( ais,8 dis8 fisis8 ais8 dis'8) |
    % m. 73
    <dis gis b dis'>2.\arpeggio |
    % m. 74
    \acciaccatura dis,8 dis'8( b8 ais8 fisis8 cisis8 dis8) |
    % m. 75
    gis,8( cisis8 dis8 fisis8 gis8 b8) |
    % m. 76
    \grace s8 dis,8( fisis,8 ais,8 dis8 fisis8 ais8) |
  }
  \alternative {
    {
      % m. 77 (1. ending)
      b8( gis8 e8 b,8 gis,8 e,8) |
    }
    {
      % m. 78 (2. ending)
      cis'8( b8 ais8 fisis8 e8 dis8) |
    }
  }

  % === Page 48, Systems 2-4: mm. 79-86 (Trio B1 return) ===
  % m. 79
  b,8( fis8 b8 dis'8 e'8 fis'8) |
  % m. 80
  <cis' e' fis'>2. |
  % m. 81
  b,8( fis8 b8 dis'8 e'8 fis'8) |
  % m. 82
  <cis' e' fis'>2. |
  % m. 83
  fis,8( cis8 fis8 ais8 b8 cis'8) |
  % m. 84
  <gis e'>2. |
  % m. 85
  fis,8( cis8 fis8 ais8 cis'8 fis'8) |
  % m. 86
  R2. |

  % === Page 48, Systems 4-5: mm. 87-94 (Enharmonic bridge) ===
  % m. 87
  <eis, dis>2. \clef treble |
  % m. 88
  b'2. \clef bass |
  % m. 89
  <eis, b,>2. \clef treble |
  % m. 90
  b'2.\fermata \clef bass |
  % m. 91
  <bes,, bes,>2. \clef treble |
  % m. 92
  bes'2. \clef bass |
  % m. 93
  <bes,, bes,>4. \clef treble \acciaccatura a''!8 bes''4. \clef bass |
  % m. 94
  <bes, bes>4. \clef treble \ottava #1 \acciaccatura a'''!8 bes'''4. \ottava #0 \clef bass |

  % === Page 49, Systems 1-3: mm. 95-110 (Tempo I. Recapitulation) ===
  \bar "||"
  \key ees \major
  % m. 95-98
  \vampOddLh
  \vampEvenLh
  \vampOddLh
  \vampEvenLh
  % m. 99
  ees8 g'4~ g'8 ees'8 bes8 |
  % m. 100
  f8 aes'4~ aes'8 d'8 bes8 |
  % m. 101
  ees8 g'4~ g'8 ees'8 bes8 |
  % m. 102
  f8 aes'4~ aes'8 d'8 bes8 |
  % m. 103
  ees8 g'4~ g'8 ees'8 bes8 |
  % m. 104
  aes,8 aes4~ aes8 e!8 f8 |
  % m. 105
  bes,8 g4~ g8 bes8 g8 |
  % m. 106
  bes,8 aes4~ aes8 e!8 f8 |
  % m. 107-110
  \vampOddLh
  \vampEvenLh
  \vampOddLh
  \vampEvenLh

  % === Page 49, Systems 3-4: mm. 111-118 (Theme A2 Recap) ===
  % m. 111
  ees8 g'4~ g'8 ees'8 bes8 |
  % m. 112
  ees8 aes'4~ aes'8 des'8 bes8 |
  % m. 113
  ees8 g'4~ g'8 des'8 bes8 |
  % m. 114
  ees8 des'4~ des'8 aes8 f8 |
  % m. 115
  aes,8 c'4~ c'8 aes8 ees8 |
  % m. 116
  aes,8 f'4~ f'8 c'8 aes8 |
  % m. 117
  bes,8 ces'4~ ces'8 aes8 f8 |
  % m. 118
  bes,8 ees'4~ ees'8 ces'8 aes8 |

  % === Page 49, System 5 & Page 50, System 1: mm. 119-126 (Climax Recap) ===
  % m. 119
  bes,8 g'4~ g'8 ees'8 bes8 |
  % m. 120
  bes,8 aes'4~ aes'8 d'8 bes8 |
  % m. 121
  ees8 g'4~ g'8 ees'8 bes8 |
  % m. 122
  c8 des'4~ des'8 c'8 e'!8 |
  % m. 123
  f,8 des'4~ des'8 f8 c'8 |
  % m. 124
  aes,8 aes4~ aes8 f8 c'8 |
  % m. 125
  bes,8 c'4~ c'8 aes8 f'8 |
  % m. 126
  d8 aes8 bes8 d'4 c'8 |

  % === Page 50, System 1: mm. 127-130 ===
  \vampOddLh
  \vampEvenLh
  \vampOddLh
  \vampEvenLh

  % === Page 50, Systems 2-3: mm. 131-138 ===
  % m. 131
  ees8 g'4~ g'8 ees'8 bes8 |
  % m. 132
  f8 aes'4~ aes'8 d'8 bes8 |
  % m. 133
  ees8 g'4~ g'8 ees'8 bes8 |
  % m. 134
  f8 aes'4~ aes'8 d'8 bes8 |
  % m. 135
  ees8 g'4~ g'8 ees'8 bes8 |
  % m. 136
  aes,8 aes4~ aes8 e!8 f8 |
  % m. 137
  bes,8 g4~ g8 bes8 g8 |
  % m. 138
  bes,8 aes4~ aes8 e!8 f8 |

  % === Page 50, Systems 3-4: mm. 139-146 ===
  % m. 139
  ees!8 g'4~ g'8 ees'8 bes8 |
  % m. 140
  f8 aes'4~ aes'8 d'8 bes8 |
  % m. 141
  ees8 g'4~ g'8 ees'8 bes8 |
  % m. 142
  f8 aes'4~ aes'8 d'8 bes8 |
  % m. 143
  ees8 g'4~ g'8 ees'8 bes8 |
  % m. 144
  aes,8 aes4~ aes8 e!8 f8 |
  % m. 145
  bes,8 g4~ g8 bes8 g8 |
  % m. 146
  bes,8 aes4~ aes8 e!8 f8 |

  % === Page 50, Systems 4-5: mm. 147-155 (Coda) ===
  % m. 147
  <ees,! ees!>4. r8 <bes,, bes,>4 |
  % m. 148-152
  \vampEvenLh
  \vampOddLh
  \vampEvenLh
  \vampOddLh
  \vampOddLh
  % m. 153
  <ees, ees>2.~ |
  % m. 154
  <ees, ees>4. <ees ees'>4. |
  % m. 155
  <ees, ees>2.\fermata |
}

music = \new PianoStaff <<
  \new Staff = "right" \right
  \new Staff = "left" \left
>>

\score {
  \music
  \layout {
    \context {
      \Staff
      \consists "Span_arpeggio_engraver"
    }
  }
}

\score {
  \unfoldRepeats \music
  \midi {
    \tempo 4. = 66
  }
}
