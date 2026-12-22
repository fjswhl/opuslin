\version "2.26.0"

\header {
  title = "Jagdlied"
  subtitle = "Waldszenen, Op. 82, No. 8"
  composer = "Robert Schumann (1810-1856)"
  tagline = ##f
}

% Transcribed from the 1850 Bartholf Senff First Edition (Leipzig, Pl. 12), pp. 18-20.
% Key: E-flat major (Trio in A-flat major), 6/8, Rasch, kräftig (dotted quarter = 120).

% Section A: bars 1-48 (bars 1-8 and 9-16 repeated; bars 17-48 through-composed)
% Section B (Trio): bars 49-80 (32 bars in A-flat major, 4 flats)
% Section A': bars 81-128 (48 bars in E-flat major, no repeats, coda ending with fermata)

rhPart = {
  \clef treble
  \key ees \major
  \time 6/8
  \tempo "Rasch, kräftig." 4. = 120

  % ===== Section A (pp. 18-19) =====
  \partial 8
  \repeat volta 2 {
    \set Timing.measureLength = #(ly:make-moment 1/8)
    <ees' bes'>8\f | % m.0 pickup
    \set Timing.measureLength = #(ly:make-moment 6/8)
    % m.1-2 (p.18 sys.1)
    <ees' bes' ees''>4\sf <ees' bes'>8 <d' bes'>8 <d' bes' c''>8 <d' bes' d''>8 | % m.1
    <ees' bes' ees''>4\sf <ees' bes'>8 <d' bes'>8 <d' bes' c''>8 <d' bes' d''>8 | % m.2
    % m.3
    <ees' g' bes' ees''>4-^ r8 <g' bes' ees'' g''>4-^ r8 | % m.3
    % m.4
    <c' ees' aes' c''>4.\sf~ <c' ees' aes' c''>4 <c' ees' aes' c''>8 | % m.4
    % m.5
    <bes' d'' f'' aes''>4-^ <g' bes' ees'' g''>8 <f' c'' f''>4-^ <ees' c'' ees''>8 | % m.5
    % m.6
    <d' bes' d''>4-^ g'8 g'8 a'8 <d' g' bes'>8 | % m.6
    % m.7
    <e' g' a'!>4.-^ <d' fis' a'! d''>4.-^ | % m.7
    % m.8 (5/8 split repeat)
    \set Timing.measureLength = #(ly:make-moment 5/8)
    <bes d' g'>4.-^~ <bes d' g'>4 | % m.8
  }
  % m.8b lead-in (1/8)
  \set Timing.measureLength = #(ly:make-moment 1/8)
  g'8\staccato | % m.8b
  \set Timing.measureLength = #(ly:make-moment 6/8)

  \repeat volta 2 {
    % m.9-10 (p.18 sys.2)
    <c' g' bes'>4-^ g'8 g'8 g'8 <c' g' aes'>8\staccato | % m.9
    <c' g' bes'>4-^ g'8 g'8 g'8 <c' g' aes'>8\staccato | % m.10
    % m.11
    <c' g' bes'>4.-^ <des' f' bes' des''>4.-^ | % m.11
    % m.12
    <bes ees' g' bes'>4.\sf~ <bes ees' g' bes'>4 <ees' ees''>8\staccato | % m.12
    % m.13
    <aes' c'' ees'' aes''>4-^ <bes' ees'' g''>8 <aes' c'' f''>4-^ <g' b' d'' f''>8 | % m.13
    % m.14
    <f' c'' f''>4 c''8 c''8 c''8 d''8 | % m.14
    % m.15 (p.18 sys.3)
    <ees' ees''>4. <f' a' c'' f''>4.-^ | % m.15
    % m.16
    <ees' g' bes'>4-^ c'8 c'8 c'8 c'8 | % m.16
  }

  % m.17-20 (p.18 sys.3)
  <aes c' f' aes'>4\p-> f'8 f'8 f'8 <aes d' f'>8 | % m.17
  <g bes ees' g'>4.->~ <g bes ees' g'>4 c'8 | % m.18
  <aes c' f' aes'>4-> f'8 f'8 f'8 <aes d' f'>8 | % m.19
  <g bes ees' g'>4.->~ <g bes ees' g'>4 c'8 | % m.20

  % m.21-24 (p.18 sys.3-4)
  <ees' g' bes' ees''>4-^ <ees' g'>8 <ees' g'>8 <ees' g'>8 <ees' g' bes'>8 | % m.21
  <ees' g' bes' ees''>4-^ <ees' g'>8 <ees' g'>8 <ees' g'>8 <ees' g' bes'>8 | % m.22
  <c' ees' aes' c''>4.-^ <des' ees' aes' des''>4.-^ | % m.23
  <c' ees' aes' c''>4.-^ <d'! f' aes' b'!>4-^ g'8\ff | % m.24

  % m.25-29 (p.18 sys.4)
  <ees' bes' ees''>4\sf <ees' bes'>8 <d' bes'>8 <d' bes' c''>8 <d' bes' d''>8 | % m.25
  <ees' bes' ees''>4\sf <ees' g' bes'>8 <ees' bes' ees''>8 <ees' bes' ees''>8 <ees' c'' f''>8 | % m.26
  <f' bes' d'' f''>4.-^ <f' aes' bes' d'' aes''>4.-^ | % m.27
  << { <g' bes' ees''>4.-^~ <g' bes' ees''>4 <g' ees''>8\staccato } \\ { ees'4 ees'8 ees'8 ees'8 ees'8 } >> | % m.28
  <bes' ees'' g'' bes''>4-^ <aes' d'' f'' aes''>8 <g' bes' ees'' g''>4-^ <f' bes' d'' f''>8 | % m.29

  % m.30-37 (p.18 sys.5)
  <g' c'' ees'' g''>4-^ <aes' c'' f''>8 <g' bes' ees'' g''>4-^ <f' aes' bes' f''>8 | % m.30
  <aes' c'' ees'' aes''>4.-^ <d' f' bes' d''>4.-^ | % m.31
  <ees' g' bes' ees''>4-^ r8 <bes ees'>8 <d' f'>8 <ees' g'>8 | % m.32
  <c' ees'>4 <c' ees'>8 <b d' f'>4 <c' ees' g'>8 | % m.33
  <bes d' g'>4 <ees' g'>8 <ees' g'>8 <f' aes'>8 <g' bes'>8 | % m.34
  <aes' bes' d''>4\sf <g' bes' ees''>8 <aes' c'' f''>4 <g' bes' c''>8 | % m.35
  <aes' bes' d''>4\sf <g' bes' ees''>8 <aes' c'' f''>4 <ees' aes' c''>8\staccato | % m.36
  <f' bes'>8 <g' bes' ees''>8 <bes' ees'' g''>8 \tuplet 2/3 { <ees'' g''>8-^( <d'' f''>8-^) } | % m.37

  % m.38-45 (p.19 sys.1)
  \tuplet 2/3 { <c'' ees''>8-^( <bes' d''>8-^) } \tuplet 2/3 { <aes' c''>8-^( <g' bes'>8-^) } | % m.38
  <ees' g' bes'>4.-^ <d' f' bes' d''>4.-^ | % m.39
  <ees' g' bes' ees''>4-^ <ees' g'>8 <ees' g'>8 <f' aes'>8 <g' bes'>8 | % m.40
  << { <g' bes' ees''>4.-^~ <g' bes' ees''>4 <g' bes' ees''>8 } \\ { r8 r8 g'8 g'8 g'8 g'8 } >> | % m.41
  << { <g' bes' ees''>4.-^~ <g' bes' ees''>4 <g' bes' ees''>8 } \\ { g'4 g'8 g'8 g'8 g'8 } >> | % m.42
  <g' c'' ees''>4.-^ <f' b' d'' f''>4.-^ | % m.43
  <ees' g' c'' ees''>4-^ c'8\sf \tuplet 2/3 { d''8( bes'8) } | % m.44
  g'8 f'8 ees'8 d'8 c'8 <c' ees'>8-^ | % m.45

  % m.46-48 (p.19 sys.2, ending Section A -> double bar)
  \tuplet 4/6 { <g' bes' g''>8-^ <f' bes' f''>8-^ <ees' bes' ees''>8-^ <g' bes'>8-^ } | % m.46
  bes'4.-^ bes4.-^ | % m.47
  ees'4-^ <des' ees'>8_\markup { \italic "dimin." } <des' ees'>8 <des' ees'>8 <des' ees'>8 | % m.48

  % ===== Section B: Trio (A-flat major, 4 flats, p.19 sys.2-6) =====
  \bar "||"
  \key aes \major

  % t.1-4 (m.49-52, p.19 sys.2)
  << { r8 r8 aes''8\staccato r8 r8 c''8\staccato } \\ { <c' ees'>4\p <c' ees'>8 <c' ees'>8 <c' ees'>8 <c' ees'>8 } >> | % m.49 (t.1)
  <c' des'>4 <c' des'>8 <bes des'>8 <bes des'>8 <bes des'>8 | % m.50 (t.2)
  << { r8 r8 des''8\staccato r8 r8 g'8\staccato } \\ { <aes des'>4 <aes des'>8 <aes des'>8 <aes des'>8 <aes des'>8 } >> | % m.51 (t.3)
  <aes bes>4 <aes bes>8 <aes bes>8 <aes bes>8 <aes bes>8 | % m.52 (t.4)

  % t.5-8 (m.53-56, p.19 sys.3)
  r8 r8 g''8(~ g''4 bes'8~) | % m.53 (t.5)
  bes'4 f''8(~ f''4 g'8) | % m.54 (t.6)
  << { c''4.~ c''4.~ } \\ { <ees' f'>4 <ees' f'>8 <des' ees'>8 <ees' f'>8 <des' ees'>8 } \\ { s8\< s8\! s8\> s4\! } >> | % m.55 (t.7)
  << { c''4 r8 s4. } \\ { <aes' c''>4 <c' ees'>8 <c' ees'>8 <c' ees'>8 <c' ees'>8 } >> | % m.56 (t.8)

  % t.9-12 (m.57-60, p.19 sys.3-4)
  << { r8 r8 aes''8\staccato r8 r8 c''8\staccato } \\ { <c' ees'>4\p <c' ees'>8 <c' ees'>8 <c' ees'>8 <c' ees'>8 } >> | % m.57 (t.9)
  <c' des'>4 <c' des'>8 <bes des'>8 <bes des'>8 <bes des'>8 | % m.58 (t.10)
  << { r8 r8 des''8\staccato r8 r8 g'8\staccato } \\ { <aes des'>4 <aes des'>8 <aes des'>8 <aes des'>8 <aes des'>8 } >> | % m.59 (t.11)
  <aes bes>4 <aes bes>8 <aes bes>8 <aes bes>8 <aes bes>8 | % m.60 (t.12)

  % t.13-16 (m.61-64, p.19 sys.4)
  r8 r8 g''8(~ g''4 bes'8~) | % m.61 (t.13)
  bes'4 f''8(~ f''4 g'8) | % m.62 (t.14)
  << { c''4.~ c''4.~ } \\ { <ees' f'>4 <ees' f'>8 <des' ees'>8 <ees' f'>8 <des' ees'>8 } \\ { s8\< s8\! s8\> s4\! } >> | % m.63 (t.15)
  << { c''4 r8 r8 r8 <f' aes' c''>8 } \\ { <aes' c''>4 <c' ees'>8 <c' ees'>8 <c' ees'>8 <c' ees'>8 } >> | % m.64 (t.16)

  % t.17-24 (m.65-72, p.19 sys.4-5)
  \bar "||"
  <c' f' aes'>4\p <ees' g' bes'>8 <c' f' aes'>8 <bes des' g'>8 <c' f' aes'>8 | % m.65 (t.17)
  <c' f' aes'>4.~ <c' f' aes'>4 <f' aes'>8 | % m.66 (t.18)
  << { aes''8( g''8) f''8 f''8( ees''8) des''8 } \\ { <aes' c''>8 <aes' c''>8 <f' aes'>8 <g' bes'>8 <g' bes'>8 <f' aes'>8 } >> | % m.67 (t.19)
  << { c''8 bes'8 c''8 bes'8 aes'8 g'8 } \\ { <f' aes'>4 <ees' g'>8 <ees' g'>8 <ees' g'>8 <ees' g'>8 } >> | % m.68 (t.20)
  <f' aes'>4 <f' aes'>8 <c' f' aes'>8 <bes des' f'>8 <c' f' aes'>8 | % m.69 (t.21)
  <f' c''>8( <g' bes' d''>8) <e' g' c''>8 <g' bes'>8 <g' bes'>8 <g' bes'>8 | % m.70 (t.22)
  << { aes''8( g''8)\staccato f''8\staccato f''8( ees''8)\staccato des''8\staccato } \\ { <aes' c''>8 <aes' c''>8 <f' aes'>8 <g' bes'>8 <g' bes'>8 <f' aes'>8 } >> | % m.71 (t.23)
  << { f''8( ees''8)\staccato des''8\staccato c''4 <bes' des''>8 } \\ { <g' bes'>8 <g' bes'>8 <ees' g'>8 <ees' aes'>4 <des' g'>8 } >> | % m.72 (t.24)

  % t.25-32 (m.73-80, p.19 sys.5-6)
  << { r8 r8 aes''8\staccato r8 r8 c''8\staccato } \\ { <c' ees'>4\p <c' ees'>8 <c' ees'>8 <c' ees'>8 <c' ees'>8 } >> | % m.73 (t.25)
  <c' des'>4 <c' des'>8 <bes des'>8 <bes des'>8 <bes des'>8 | % m.74 (t.26)
  << { r8 r8 des''8\staccato r8 r8 g'8\staccato } \\ { <aes des'>4 <aes des'>8 <aes des'>8 <aes des'>8 <aes des'>8 } >> | % m.75 (t.27)
  <aes bes>4 <aes bes>8 <aes bes>8 <aes bes>8 <aes bes>8 | % m.76 (t.28)
  r8 r8 g''8(~ g''4 bes'8~) | % m.77 (t.29)
  bes'4 f''8(~ f''4 g'8) | % m.78 (t.30)
  << { c''4.~ c''4.~ } \\ { <ees' f'>4 <ees' f'>8 <des' ees'>8 <ees' f'>8 <des' ees'>8 } \\ { s8\< s8\! s8\> s4\! } >> | % m.79 (t.31)
  <c' ees' aes'>4. r8 r8 <ees' bes'>8\f\staccato | % m.80 (t.32)

  % ===== Section A' (recap in E-flat major, p.20, no repeats) =====
  \bar "||"
  \key ees \major

  % m.81-88 (p.20 sys.1)
  <ees' bes' ees''>4\sf <ees' bes'>8 <d' bes'>8 <d' bes' c''>8 <d' bes' d''>8 | % m.81
  <ees' bes' ees''>4\sf <ees' bes'>8 <d' bes'>8 <d' bes' c''>8 <d' bes' d''>8 | % m.82
  <ees' g' bes' ees''>4-^ r8 <g' bes' ees'' g''>4-^ r8 | % m.83
  <c' ees' aes' c''>4.\sf~ <c' ees' aes' c''>4 <c' ees' aes' c''>8 | % m.84
  <bes' d'' f'' aes''>4-^ <g' bes' ees'' g''>8 <f' c'' f''>4-^ <ees' c'' ees''>8 | % m.85
  <d' bes' d''>4-^ g'8 g'8 a'8 <d' g' bes'>8 | % m.86
  <e' g' a'!>4.-^ <d' fis' a'! d''>4.-^ | % m.87
  <bes d' g'>4.-^~ <bes d' g'>4 g'8\staccato | % m.88

  % m.89-96 (p.20 sys.2)
  <c' g' bes'>4-^ g'8 g'8 g'8 <c' g' aes'>8\staccato | % m.89
  <c' g' bes'>4-^ g'8 g'8 g'8 <c' g' aes'>8\staccato | % m.90
  <c' g' bes'>4.-^ <des' f' bes' des''>4.-^ | % m.91
  <bes ees' g' bes'>4.\sf~ <bes ees' g' bes'>4 <ees' ees''>8\staccato | % m.92
  <aes' c'' ees'' aes''>4-^ <bes' ees'' g''>8 <aes' c'' f''>4-^ <g' b' d'' f''>8 | % m.93
  <f' c'' f''>4 c''8 c''8 c''8 d''8 | % m.94
  <ees' ees''>4. <f' a' c'' f''>4.-^ | % m.95
  <ees' g' bes'>4-^ c'8 c'8 c'8 c'8 | % m.96

  % m.97-104 (p.20 sys.3)
  <aes c' f' aes'>4\p-> f'8 f'8 f'8 <aes d' f'>8 | % m.97
  <g bes ees' g'>4.->~ <g bes ees' g'>4 c'8 | % m.98
  <aes c' f' aes'>4-> f'8 f'8 f'8 <aes d' f'>8 | % m.99
  <g bes ees' g'>4.->~ <g bes ees' g'>4 c'8 | % m.100
  <ees' g' bes' ees''>4-^ <ees' g'>8 <ees' g'>8 <ees' g'>8 <ees' g' bes'>8 | % m.101
  <ees' g' bes' ees''>4-^ <ees' g'>8 <ees' g'>8 <ees' g'>8 <ees' g' bes'>8 | % m.102
  <c' ees' aes' c''>4.-^ <des' ees' aes' des''>4.-^ | % m.103
  <c' ees' aes' c''>4.-^ <d'! f' aes' b'!>4-^ g'8\ff | % m.104

  % m.105-112 (p.20 sys.4)
  <ees' bes' ees''>4\sf <ees' bes'>8 <d' bes'>8 <d' bes' c''>8 <d' bes' d''>8 | % m.105
  <ees' bes' ees''>4\sf <ees' g' bes'>8 <ees' bes' ees''>8 <ees' bes' ees''>8 <ees' c'' f''>8 | % m.106
  <f' bes' d'' f''>4.-^ <f' aes' bes' d'' aes''>4.-^ | % m.107
  << { <g' bes' ees''>4.-^~ <g' bes' ees''>4 <g' ees''>8\staccato } \\ { ees'4 ees'8 ees'8 ees'8 ees'8 } >> | % m.108
  <bes' ees'' g'' bes''>4-^ <aes' d'' f'' aes''>8 <g' bes' ees'' g''>4-^ <f' bes' d'' f''>8 | % m.109
  <g' c'' ees'' g''>4-^ <aes' c'' f''>8 <g' bes' ees'' g''>4-^ <f' aes' bes' f''>8 | % m.110
  <aes' c'' ees'' aes''>4.-^ <d' f' bes' d''>4.-^ | % m.111
  <ees' g' bes' ees''>4-^ r8 <bes ees'>8 <d' f'>8 <ees' g'>8 | % m.112

  % m.113-120 (p.20 sys.5)
  <c' ees'>4 <c' ees'>8 <b d' f'>4 <c' ees' g'>8 | % m.113
  <bes d' g'>4 <ees' g'>8 <ees' g'>8 <f' aes'>8 <g' bes'>8 | % m.114
  <aes' bes' d''>4\sf <g' bes' ees''>8 <aes' c'' f''>4 <g' bes' c''>8 | % m.115
  <aes' bes' d''>4\sf <g' bes' ees''>8 <aes' c'' f''>4 <ees' aes' c''>8\staccato | % m.116
  <f' bes'>8 <g' bes' ees''>8 <bes' ees'' g''>8 \tuplet 2/3 { <ees'' g''>8-^( <d'' f''>8-^) } | % m.117
  \tuplet 2/3 { <c'' ees''>8-^( <bes' d''>8-^) } \tuplet 2/3 { <aes' c''>8-^( <g' bes'>8-^) } | % m.118
  <ees' g' bes'>4.-^ <d' f' bes' d''>4.-^ | % m.119
  <ees' g' bes' ees''>4-^ <ees' g'>8 <ees' g'>8 <f' aes'>8 <g' bes'>8 | % m.120

  % m.121-128 (p.20 sys.6 — coda ending!)
  << { <g' bes' ees''>4.-^~ <g' bes' ees''>4 <g' bes' ees''>8 } \\ { r8 r8 g'8 g'8 g'8 g'8 } >> | % m.121
  << { <g' bes' ees''>4.-^~ <g' bes' ees''>4 <g' bes' ees''>8 } \\ { g'4 g'8 g'8 g'8 g'8 } >> | % m.122
  <g' c'' ees''>4.-^ <f' b' d'' f''>4.-^ | % m.123
  <ees' g' c'' ees''>4-^ c'8\sf \tuplet 2/3 { d''8( bes'8) } | % m.124
  g'8 f'8 ees'8 d'8 c'8 <c' ees'>8-^ | % m.125
  \tuplet 4/6 { <g' bes' g''>8-^ <f' bes' f''>8-^ <ees' bes' ees''>8-^ <g' bes'>8-^ } | % m.126
  bes'4.-^ bes4.-^ | % m.127
  ees'2.\fermata | % m.128
  \bar "|."
}

lhPart = {
  \clef bass
  \key ees \major
  \time 6/8

  % ===== Section A =====
  \partial 8
  \repeat volta 2 {
    \set Timing.measureLength = #(ly:make-moment 1/8)
    <bes, g>8\f | % m.0
    \set Timing.measureLength = #(ly:make-moment 6/8)
    <ees, bes,>4\sf\sustainOn <bes, g>8\sustainOff <bes, aes>8 <bes, aes>8 <bes, aes>8 | % m.1
    <ees, bes,>4\sf\sustainOn <bes, g>8\sustainOff <bes, aes>8 <bes, aes>8 <bes, aes>8 | % m.2
    <ees, bes, g>4-^ r8 <ees, bes, g>4-^ r8 | % m.3
    <aes, ees aes>4.\sf~ <aes, ees aes>4 <aes, ees aes>8\staccato | % m.4
    <f, f>4-^ <g, g>8 <aes, aes>4-^ <a, a>8 | % m.5
    <bes, bes>4-^ g8 g8 a8 <bes, bes>8 | % m.6
    <c a>4.-^ <d a! c'>4.-^ | % m.7
    \set Timing.measureLength = #(ly:make-moment 5/8)
    <g, g>4.-^~ <g, g>4 | % m.8
  }
  \set Timing.measureLength = #(ly:make-moment 1/8)
  g8\staccato | % m.8b
  \set Timing.measureLength = #(ly:make-moment 6/8)

  \repeat volta 2 {
    <f, f>4-^ g8 g8 g8 <c aes>8\staccato | % m.9
    <f aes>4-^ g8 g8 g8 <c aes>8\staccato | % m.10
    <f aes>4.-^ <bes,, bes,>4.-^ | % m.11
    <ees, ees>4\sf ees8 ees8 ees8 ees8 | % m.12
    <aes, aes>4-^ <ees, ees>8 <c c'>4-^ <b, b>8 | % m.13
    <aes, aes>4 c'8 <c c'>8 <c c'>8 <d d'>8 | % m.14
    <f ees'>4. <f, f>4.-^ | % m.15
    <c c'>4. c4 c8 | % m.16
  }

  % m.17-20
  <f, f>4.->~ <f, f>4 <bes,, bes,>8 | % m.17
  <ees, ees>4-> ees8 ees8 ees8 ees8 | % m.18
  <f, f>4.-> r8 r8 <bes,, bes,>8 | % m.19
  <ees, ees>4-> ees8 ees8 ees8 ees8 | % m.20

  % m.21-24
  <g, g>4-^ <g bes>8 <g bes>8 <g bes>8 <ees g>8 | % m.21
  <g, g>4-^ <g bes>8 <g bes>8 <g bes>8 <ees g>8 | % m.22
  <aes, ees aes>4.-^ <aes, des aes>4.-^ | % m.23
  <aes, ees aes>4.-^ <g, d g>4-^ c8 | % m.24

  % m.25-29
  <ees, bes,>4\sf <bes, g>8 <bes, aes>8 <bes, aes>8 <bes, aes>8 | % m.25
  <ees, bes,>4\sf <ees g>8 <ees g>8 <ees g>8 <ees aes>8 | % m.26
  <d bes>4.-^ <d aes>4.-^ | % m.27
  <ees bes>4 ees8 ees8 ees8 ees8 | % m.28
  <ees g>4-^ <f, f>8 <g, g>4-^ <aes, aes>8 | % m.29

  % m.30-37
  <a, a>4-^ <bes, bes>8 <c c'>4-^ <d d'>8 | % m.30
  <ees bes>4.-^ <bes,, bes,>4.-^ | % m.31
  <ees, bes, ees>4-^ r8 <ees g>8 <f aes>8 <g bes>8 | % m.32
  <g, g>8\staccato r8 r8 <f, f>8 r8 r8 | % m.33
  <ees, bes,>4 <g bes>8 <g bes>8 <aes c'>8 <bes d'>8 | % m.34
  <f bes>4.~ <f bes>4 <ees g>8 | % m.35
  <f bes>4.~ <f bes>4 <f aes>8\staccato | % m.36
  <g bes>8 <g bes>8 <g bes>8 \tuplet 2/3 { <f aes>8 <g bes>8 } | % m.37

  % m.38-45
  \tuplet 2/3 { <bes d'>8 <aes c'>8 } \tuplet 2/3 { <f aes>8 <g bes>8 } | % m.38
  <g bes>4.-^ <bes, bes>4.-^ | % m.39
  <ees, bes,>4-^ <g bes>8 <g bes>8 <aes c'>8 <bes d'>8 | % m.40
  \clef treble
  <g bes ees'>4.-^~ <g bes ees'>4 <g bes ees'>8 | % m.41
  <g bes ees'>4.-^~ <g bes ees'>4 <g bes ees'>8 | % m.42
  <aes c' ees'>4.-^ <g b d'>4.-^ | % m.43
  <c ees g>4-^ c8\sf \tuplet 2/3 { <aes, ees aes>8 <bes, d f>8 } | % m.44
  \clef bass
  <ees g bes>8 <f aes>8 <g bes>8 <bes, aes>8 <g bes>8 <ees g>8-^ | % m.45

  % m.46-48
  \tuplet 4/6 { <ees, bes, ees>8-^ <f, bes, d>8-^ <g, bes, ees>8-^ <bes,, bes,>8-^ } | % m.46
  <bes,, bes,>4.-^ <bes,,, bes,,>4.-^ | % m.47
  <ees, ees>2.-^ | % m.48

  % ===== Section B: Trio (A-flat major) =====
  \bar "||"
  \key aes \major

  % t.1-4 (m.49-52)
  aes,8\staccato\sustainOn r8 r8\sustainOff r4. | % m.49
  r8 r8 f8\staccato r8 r8 bes,8\staccato | % m.50
  r4.\sustainOn r4.\sustainOff | % m.51
  r8 r8 c8\staccato r8 r8 g,8\staccato | % m.52

  % t.5-8 (m.53-56)
  << { <aes c'>4 <aes c'>8 <aes c'>8 <aes c'>8 <aes c'>8 } \\ { r4 r8 ees8\staccato r8 r8 } >> | % m.53
  << { <g aes>4 <g aes>8 <aes bes>8 <aes bes>8 <aes bes>8 } \\ { des8\staccato r8 r8 ees8\staccato r8 r8 } >> | % m.54
  << { <aes c'>4 <aes c'>8 <g bes>8 <g bes>8 <g bes>8 } \\ { ees4.~ ees4. } >> | % m.55
  <aes, ees>4 r8 r4. | % m.56

  % t.9-12 (m.57-60)
  aes,8\staccato\sustainOn r8 r8\sustainOff r4. | % m.57
  r8 r8 f8\staccato r8 r8 bes,8\staccato | % m.58
  r4.\sustainOn r4.\sustainOff | % m.59
  r8 r8 c8\staccato r8 r8 g,8\staccato | % m.60

  % t.13-16 (m.61-64)
  << { <aes c'>4 <aes c'>8 <aes c'>8 <aes c'>8 <aes c'>8 } \\ { r4 r8 ees8\staccato r8 r8 } >> | % m.61
  << { <g aes>4 <g aes>8 <aes bes>8 <aes bes>8 <aes bes>8 } \\ { des8\staccato r8 r8 ees8\staccato r8 r8 } >> | % m.62
  << { <aes c'>4 <aes c'>8 <g bes>8 <g bes>8 <g bes>8 } \\ { ees4.~ ees4. } >> | % m.63
  <aes, ees>4 c8 c8 c8 <f aes>8 | % m.64

  % t.17-24 (m.65-72)
  \bar "||"
  <f aes c'>4 <c g>8 <f aes>8 <f aes>8 <f aes>8 | % m.65
  <des aes>4.~ <des aes>4 r8 | % m.66
  f4.~ f4.~ | % m.67
  f8 g8 aes8 bes8 c'8 des'8 | % m.68
  <aes c'>4 <g bes>8 <f aes>8 <f aes>8 <f aes>8 | % m.69
  <des aes>4. <c g>4. | % m.70
  f4.~ f4.~ | % m.71
  f8 g8 aes8 bes8 c'8 des'8 | % m.72

  % t.25-32 (m.73-80)
  aes,8\staccato\sustainOn r8 r8\sustainOff r4. | % m.73
  r8 r8 f8\staccato r8 r8 bes,8\staccato | % m.74
  r4.\sustainOn r4.\sustainOff | % m.75
  r8 r8 c8\staccato r8 r8 g,8\staccato | % m.76
  << { <aes c'>4 <aes c'>8 <aes c'>8 <aes c'>8 <aes c'>8 } \\ { r4 r8 ees8\staccato r8 r8 } >> | % m.77
  << { <g aes>4 <g aes>8 <aes bes>8 <aes bes>8 <aes bes>8 } \\ { des8\staccato r8 r8 ees8\staccato r8 r8 } >> | % m.78
  << { <aes c'>4 <aes c'>8 <g bes>8 <g bes>8 <g bes>8 } \\ { ees4.~ ees4. } >> | % m.79
  <aes, aes>4. r8 r8 <bes, g>8\f\staccato | % m.80

  % ===== Section A' (recap in E-flat major) =====
  \bar "||"
  \key ees \major

  % m.81-88
  <ees, bes,>4\sf\sustainOn <bes, g>8\sustainOff <bes, aes>8 <bes, aes>8 <bes, aes>8 | % m.81
  <ees, bes,>4\sf\sustainOn <bes, g>8\sustainOff <bes, aes>8 <bes, aes>8 <bes, aes>8 | % m.82
  <ees, bes, g>4-^ r8 <ees, bes, g>4-^ r8 | % m.83
  <aes, ees aes>4.\sf~ <aes, ees aes>4 <aes, ees aes>8\staccato | % m.84
  <f, f>4-^ <g, g>8 <aes, aes>4-^ <a, a>8 | % m.85
  <bes, bes>4-^ g8 g8 a8 <bes, bes>8 | % m.86
  <c a>4.-^ <d a! c'>4.-^ | % m.87
  <g, g>4.-^~ <g, g>4 g8\staccato | % m.88

  % m.89-96
  <f, f>4-^ g8 g8 g8 <c aes>8\staccato | % m.89
  <f aes>4-^ g8 g8 g8 <c aes>8\staccato | % m.90
  <f aes>4.-^ <bes,, bes,>4.-^ | % m.91
  <ees, ees>4\sf ees8 ees8 ees8 ees8 | % m.92
  <aes, aes>4-^ <ees, ees>8 <c c'>4-^ <b, b>8 | % m.93
  <aes, aes>4 c'8 <c c'>8 <c c'>8 <d d'>8 | % m.94
  <f ees'>4. <f, f>4.-^ | % m.95
  <c c'>4. c4 c8 | % m.96

  % m.97-104
  <f, f>4.->~ <f, f>4 <bes,, bes,>8 | % m.97
  <ees, ees>4-> ees8 ees8 ees8 ees8 | % m.98
  <f, f>4.-> r8 r8 <bes,, bes,>8 | % m.99
  <ees, ees>4-> ees8 ees8 ees8 ees8 | % m.100
  <g, g>4-^ <g bes>8 <g bes>8 <g bes>8 <ees g>8 | % m.101
  <g, g>4-^ <g bes>8 <g bes>8 <g bes>8 <ees g>8 | % m.102
  <aes, ees aes>4.-^ <aes, des aes>4.-^ | % m.103
  <aes, ees aes>4.-^ <g, d g>4-^ c8 | % m.104

  % m.105-112
  <ees, bes,>4\sf <bes, g>8 <bes, aes>8 <bes, aes>8 <bes, aes>8 | % m.105
  <ees, bes,>4\sf <ees g>8 <ees g>8 <ees g>8 <ees aes>8 | % m.106
  <d bes>4.-^ <d aes>4.-^ | % m.107
  <ees bes>4 ees8 ees8 ees8 ees8 | % m.108
  <ees g>4-^ <f, f>8 <g, g>4-^ <aes, aes>8 | % m.109
  <a, a>4-^ <bes, bes>8 <c c'>4-^ <d d'>8 | % m.110
  <ees bes>4.-^ <bes,, bes,>4.-^ | % m.111
  <ees, bes, ees>4-^ r8 <ees g>8 <f aes>8 <g bes>8 | % m.112

  % m.113-120
  <g, g>8\staccato r8 r8 <f, f>8 r8 r8 | % m.113
  <ees, bes,>4 <g bes>8 <g bes>8 <aes c'>8 <bes d'>8 | % m.114
  <f bes>4.~ <f bes>4 <ees g>8 | % m.115
  <f bes>4.~ <f bes>4 <f aes>8\staccato | % m.116
  <g bes>8 <g bes>8 <g bes>8 \tuplet 2/3 { <f aes>8 <g bes>8 } | % m.117
  \tuplet 2/3 { <bes d'>8 <aes c'>8 } \tuplet 2/3 { <f aes>8 <g bes>8 } | % m.118
  <g bes>4.-^ <bes, bes>4.-^ | % m.119
  <ees, bes,>4-^ <g bes>8 <g bes>8 <aes c'>8 <bes d'>8 | % m.120

  % m.121-128
  \clef treble
  <g bes ees'>4.-^~ <g bes ees'>4 <g bes ees'>8 | % m.121
  <g bes ees'>4.-^~ <g bes ees'>4 <g bes ees'>8 | % m.122
  <aes c' ees'>4.-^ <g b d'>4.-^ | % m.123
  <c ees g>4-^ c8\sf \tuplet 2/3 { <aes, ees aes>8 <bes, d f>8 } | % m.124
  \clef bass
  <ees g bes>8 <f aes>8 <g bes>8 <bes, aes>8 <g bes>8 <ees g>8-^ | % m.125
  \tuplet 4/6 { <ees, bes, ees>8-^ <f, bes, d>8-^ <g, bes, ees>8-^ <bes,, bes,>8-^ } | % m.126
  <bes,, bes,>4.-^ <bes,,, bes,,>4.-^ | % m.127
  <ees, ees>2.\fermata | % m.128
  \bar "|."
}

\score {
  \new PianoStaff <<
    \new Staff = "right" \rhPart
    \new Staff = "left" \lhPart
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" \rhPart
      \new Staff = "left" \lhPart
    >>
  }
  \midi {
    \tempo 4. = 120
  }
}
