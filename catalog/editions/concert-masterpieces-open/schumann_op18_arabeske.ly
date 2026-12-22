\version "2.26.0"

\header {
  title = "Arabeske in C major, Op. 18"
  composer = "Robert Schumann (1810-1856)"
  tagline = ##f
}

#(set-global-staff-size 18.5)

\paper {
  max-systems-per-page = 5
}

% Source: Robert Schumann, Arabeske Op. 18 (1888 Kunkel Bros. Royal Edition, Pl. 1054-6, public domain)
% Absolute pitch mode throughout; explicit barchecks on every full measure.

% ============================================================================
% SECTION A: Part A1 body (15 full bars + opening beat 2)
% Begins on beat 2 after the 16th-note pickup g'16 and ends at barline before m.16.
% ============================================================================

aOneRhTop = {
  \acciaccatura b'8 a'8.( g'16 | % m.0 b2
  c''8.) <g' e''>16 \acciaccatura b'8 a'8.( g'16 | % m.1
  c''8.) c''16( cis''8.) cis''16( | % m.2
  d''8.) d''16( e''8.) e''16( | % m.3
  f''8) r16 a'16 \acciaccatura c''8 bes'8.( a'16 | % m.4
  d''8.) <a' f''>16 \acciaccatura c''8 bes'8.( a'16 | % m.5
  d''8.) d''16( e''8.) e''16( | % m.6
  f''8.) f''16( fis''8.) fis''16( | % m.7
  g''8) r16 g'16 \acciaccatura b'8 a'8.( g'16 | % m.8
  c''8.) c''16( g'8.) g'16( | % m.9
  a'8.) a'16( f'8.) f'16( | % m.10
  d'8.) e'16( g'8.) g'16( | % m.11
  e'8) r16 g'16 \acciaccatura b'8 a'8.( g'16 | % m.12
  c''8.) c''16( g'8.) g'16( | % m.13
  a'8.) a'16( f'8.) f'16( | % m.14
  d'8.) e'16( g'8.) g'16~ | % m.15
}

aOneRhTopRit = {
  \acciaccatura b'8 a'8.( g'16 | % m.0 b2
  c''8.) <g' e''>16 \acciaccatura b'8 a'8.( g'16 | % m.1
  c''8.) c''16( cis''8.) cis''16( | % m.2
  d''8.) d''16( e''8.) e''16( | % m.3
  f''8) r16 a'16 \acciaccatura c''8 bes'8.( a'16 | % m.4
  d''8.) <a' f''>16 \acciaccatura c''8 bes'8.( a'16 | % m.5
  d''8.) d''16( e''8.) e''16( | % m.6
  f''8.) f''16( fis''8.) fis''16( | % m.7
  g''8) r16 g'16 \acciaccatura b'8 a'8.( g'16 | % m.8
  c''8.) c''16( g'8.) g'16( | % m.9
  a'8.) a'16( f'8.) f'16( | % m.10
  d'8.) e'16( g'8.) g'16( | % m.11
  e'8) r16 g'16 \acciaccatura b'8 a'8.( g'16 | % m.12
  c''8.) c''16( g'8.) g'16( | % m.13
  a'8.) a'16( f'8.) f'16( | % m.14
  d'8.) e'16(^\markup { \italic "ritard." } g'8.) g'16~ | % m.15
}

aOneRhInner = {
  \grace s8 s4 | % m.0 b2
  s4 \grace s8 s4 | % m.1
  s2 | % m.2
  s2 | % m.3
  s4 \grace s8 s4 | % m.4
  s4 \grace s8 s4 | % m.5
  s2 | % m.6
  s2 | % m.7
  s4 \grace s8 s4 | % m.8
  s2 | % m.9
  s2 | % m.10
  s2 | % m.11
  s4 \grace s8 s4 | % m.12
  s2 | % m.13
  s2 | % m.14
  s2 | % m.15
}

aOneLhMid = {
  \grace s8 g16[ b16 \change Staff = "rh" f'16] \change Staff = "lh" s16 | % m.0 b2
  g16[ c'16 \change Staff = "rh" e'16] \change Staff = "lh" s16 \grace s8 g16[ b16 \change Staff = "rh" f'16] \change Staff = "lh" s16 | % m.1
  g16[ c'16 \change Staff = "rh" e'16] \change Staff = "lh" s16 a16[\< cis'16 \change Staff = "rh" e'16] \change Staff = "lh" s16 | % m.2
  a16[ d'16 \change Staff = "rh" f'16] \change Staff = "lh" s16 g16[ c'!16 \change Staff = "rh" g'16]\! \change Staff = "lh" s16 | % m.3
  g16[ d'16 \change Staff = "rh" f'16] \change Staff = "lh" s16 \grace s8 a16[ cis'16 \change Staff = "rh" e'16] \change Staff = "lh" s16 | % m.4
  a16[ d'16 \change Staff = "rh" f'16] \change Staff = "lh" s16 \grace s8 a16[ cis'16 \change Staff = "rh" e'16] \change Staff = "lh" s16 | % m.5
  a16[ d'16 \change Staff = "rh" f'16] \change Staff = "lh" s16 a16[ cis'16 \change Staff = "rh" g'16] \change Staff = "lh" s16 | % m.6
  a16[\< d'16 \change Staff = "rh" f'16] \change Staff = "lh" s16 a16[ d'16 \change Staff = "rh" fis'16]\! \change Staff = "lh" s16 | % m.7
  g16[ d'16 \change Staff = "rh" f'!16] \change Staff = "lh" s16 \grace s8 g16[\> b16 \change Staff = "rh" f'16] \change Staff = "lh" s16 | % m.8
  g16[ c'16 \change Staff = "rh" e'16]\! \change Staff = "lh" s16 c16[ g16 \change Staff = "rh" c'16] \change Staff = "lh" s16 | % m.9
  c16[ a16 \change Staff = "rh" c'16] \change Staff = "lh" s16 d,16[\staccato f16 \change Staff = "rh" c'16] \change Staff = "lh" s16 | % m.10
  c16[\> f16 \change Staff = "rh" c'16] \change Staff = "lh" s16 b,16[ f16 \change Staff = "rh" b16]\! \change Staff = "lh" s16 | % m.11
  g,16[ e16 \change Staff = "rh" c'16] \change Staff = "lh" s16 \grace s8 g16[\< b16 \change Staff = "rh" f'16] \change Staff = "lh" s16 | % m.12
  g16[ c'16 \change Staff = "rh" e'16]\! \change Staff = "lh" s16 c16[ g16 \change Staff = "rh" c'16] \change Staff = "lh" s16 | % m.13
  c16[ a16 \change Staff = "rh" c'16] \change Staff = "lh" s16 d,16[\staccato f16 \change Staff = "rh" c'16] \change Staff = "lh" s16 | % m.14
  c16[\> f16 \change Staff = "rh" c'16] \change Staff = "lh" s16 b,16[ f16 \change Staff = "rh" b16]\! \change Staff = "lh" s16 | % m.15
}

aOneLhBass = {
  \grace s8 d4(\sustainOn | % m.0 b2
  c4)\sustainOff\sustainOn \grace s8 d4(\sustainOff\sustainOn | % m.1
  c4)\sustainOff\sustainOn g4(\sustainOff\sustainOn | % m.2
  f4\sustainOff\sustainOn e4\sustainOff\sustainOn | % m.3
  d4)\sustainOff\sustainOn \grace s8 g4(\sustainOff\sustainOn | % m.4
  f4)\sustainOff\sustainOn \grace s8 g4(\sustainOff\sustainOn | % m.5
  f4\sustainOff\sustainOn e4\sustainOff\sustainOn | % m.6
  d4\sustainOff\sustainOn c!4\sustainOff\sustainOn | % m.7
  b,4)\sustainOff\sustainOn \grace s8 d4(\sustainOff\sustainOn | % m.8
  c4)\sustainOff\sustainOn e,4\staccato\sustainOff\sustainOn | % m.9
  f,4\staccato\sustainOff\sustainOn s4\sustainOff\sustainOn | % m.10
  g,4\staccato\sustainOff\sustainOn g,4\staccato\sustainOff\sustainOn | % m.11
  c,4\staccato\sustainOff\sustainOn \grace s8 d4(\sustainOff\sustainOn | % m.12
  c4)\sustainOff\sustainOn e,4\staccato\sustainOff\sustainOn | % m.13
  f,4\staccato\sustainOff\sustainOn s4\sustainOff\sustainOn | % m.14
  g,4\staccato\sustainOff\sustainOn g,4\staccato\sustainOff\sustainOn | % m.15
}

% ============================================================================
% SECTION A: Part A2 body (m.16 beat 2 through m.24 beat 1)
% ============================================================================

aTwoRhTop = {
  \acciaccatura d''8 c''8.(\p b'16 | % m.16 b2
  fis''8.) <b' e''>16 \acciaccatura d''8 c''8.(^\markup { \italic "ritardando." } b'16 | % m.17
  e''8.) <a' d''>16 \acciaccatura c''8 b'8.( a'16 | % m.18
  b'8.) b'16( a'8.) a'16( | % m.19
  g'8) r16 b'16 \acciaccatura d''8 c''8.(^\markup { \italic "a tempo." } b'16 | % m.20
  fis''8.) <b' e''>16 \acciaccatura d''8 c''8.( b'16 | % m.21
  e''8.)^\markup { \italic "ritardando." } <a' d''>16 \acciaccatura c''8 b'8.( a'16 | % m.22
  b'8.) b'16( a'8.) a'16( | % m.23
  g'8) r16 g'16^\markup { \italic "a tempo." }
}

aTwoRhInner = {
  \grace s8 s4 | % m.16 b2
  s4 \grace s8 s4 | % m.17
  s4 \grace s8 s4 | % m.18
  s2 | % m.19
  s4 \grace s8 s4 | % m.20
  s4 \grace s8 s4 | % m.21
  s4 \grace s8 s4 | % m.22
  s2 | % m.23
  s4
}

aTwoLhMid = {
  \grace s8 b16[ e'16 \change Staff = "rh" a'16] \change Staff = "lh" s16 | % m.16 b2
  b16[ fis'16 \change Staff = "rh" a'16] \change Staff = "lh" s16 \grace s8 b16[ e'16 \change Staff = "rh" a'16] \change Staff = "lh" s16 | % m.17
  g16[ b16 \change Staff = "rh" g'16] \change Staff = "lh" s16 \grace s8 g16[ a16 \change Staff = "rh" g'16] \change Staff = "lh" s16 | % m.18
  g16[ c'!16 \change Staff = "rh" e'16] \change Staff = "lh" s16 fis16[ c'16 \change Staff = "rh" d'16] \change Staff = "lh" s16 | % m.19
  d16[ b16 \change Staff = "rh" d'16] \change Staff = "lh" s16 \grace s8 b16[ e'16 \change Staff = "rh" a'16] \change Staff = "lh" s16 | % m.20
  b16[ fis'16 \change Staff = "rh" a'16] \change Staff = "lh" s16 \grace s8 b16[ e'16 \change Staff = "rh" a'16] \change Staff = "lh" s16 | % m.21
  g16[ b16 \change Staff = "rh" g'16] \change Staff = "lh" s16 \grace s8 g16[ a16 \change Staff = "rh" g'16] \change Staff = "lh" s16 | % m.22
  g16[ c'!16 \change Staff = "rh" e'16] \change Staff = "lh" s16 fis16[ c'16 \change Staff = "rh" d'16] \change Staff = "lh" s16 | % m.23
  d16[ b16 \change Staff = "rh" d'16] \change Staff = "lh" s16
}

aTwoLhBass = {
  \grace s8 e4(\sustainOn | % m.16 b2
  dis4)\sustainOff\sustainOn \grace s8 e4(\sustainOff\sustainOn | % m.17
  d!4\sustainOff\sustainOn \grace s8 cis4\sustainOff\sustainOn | % m.18
  d4)\sustainOff\sustainOn d4\sustainOff\sustainOn | % m.19
  g,4\sustainOff\sustainOn \grace s8 e4(\sustainOff\sustainOn | % m.20
  dis4)\sustainOff\sustainOn \grace s8 e4(\sustainOff\sustainOn | % m.21
  d!4\sustainOff\sustainOn \grace s8 cis4\sustainOff\sustainOn | % m.22
  d4)\sustainOff\sustainOn d4\sustainOff\sustainOn | % m.23
  g,4\sustainOff\sustainOn
}

% ============================================================================
% MINORE I (E minor, 2/4, Etwas langsamer)
% Part 1 (8 bars repeated) + Part 2 (40 bars)
% ============================================================================

minoreOnePartARhTop = {
  b'8(\mf\< c''8 b'8 fis''8 | % m.41
  g''8^>\!\> e''8 d''!8 c''8)\! | % m.42
  b'8(\< c''8 b'8 fis''8 | % m.43
  a''8^>\!\> e''8 d''!8 c''8)\! | % m.44
  b'8(\< c''8 b'8 f''!8 | % m.45
  e''8^>\!\> c''8 b'8 a'8)\! | % m.46
  a'8( b'8 g'!8 a'8 | % m.47
  b'8 fis'8 e'8 dis'8) | % m.48
}

minoreOnePartARhInner = {
  g'4 a'4 | % m.41
  b'4 r4 | % m.42
  g'4 a'4 | % m.43
  c''4 r4 | % m.44
  g'4 gis'4 | % m.45
  a'4 r4 | % m.46
  e'4 e'4 | % m.47
  dis'4 r4 | % m.48
}

minoreOnePartALhMid = {
  b8( c'8 b8 fis'8 | % m.41
  <b g'>8^>\arpeggio e'8 d'!8 c'8) | % m.42
  b8( c'8 b8 fis'8 | % m.43
  <c' a'>8^>\arpeggio e'8 d'!8 c'8) | % m.44
  b8( c'8 b8 f'!8 | % m.45
  e'8^>\arpeggio c'8 b8 a8) | % m.46
  a8( b8 g!8 a8 | % m.47
  b8 fis8 e8 dis8) | % m.48
}

minoreOnePartALhBass = {
  e4 dis4\sustainOn | % m.41
  e4\arpeggio\sustainOff\sustainOn r4\sustainOff | % m.42
  e4 dis4\sustainOn | % m.43
  e4\arpeggio\sustainOff\sustainOn r4\sustainOff | % m.44
  g4 f!4\sustainOn | % m.45
  e4\arpeggio\sustainOff\sustainOn r4\sustainOff | % m.46
  c4\sustainOn c4\sustainOff\sustainOn | % m.47
  b,4\sustainOff\sustainOn r4\sustainOff | % m.48
}

minoreOnePartBRhTop = {
  % System p03_s5 (8 bars: mm.49-56)
  fis'8(\p gis'8 fis'8 cis''8 | % m.49
  dis''8^>\> b'8 ais'8 gis'8)\! | % m.50
  <b dis' fis'>4\staccato <ais e' fis'>4\staccato | % m.51
  <b dis' fis'>4\staccato r4 | % m.52
  fis'4( fis'4 | % m.53
  fis'2\< | % m.54
  e'8\! fis'8 g'!8 e'8) | % m.55
  dis'8 <e' g' c''>8\staccato <fis' a' c''>8\staccato <g' b' c''>8\staccato | % m.56
  % System p03_s6 (8 bars: mm.57-64, reprise of Part 1)
  \minoreOnePartARhTop
  % System p04_s1 (8 bars: mm.65-72)
  a'8(\mf b'8 g'8 a'8 | % m.65
  g'8 b'8 f''!8 d''8 | % m.66
  d''8 e''8 d''8 e''8 | % m.67
  d''4) r4 | % m.68
  a'8( b'8 g'8 a'8 | % m.69
  g'8 b'8 fis''8 d''8 | % m.70
  d''8 e''8 d''8 e''8 | % m.71
  d''4) r4 | % m.72
  % System p04_s2 (8 bars: mm.73-80, f)
  e'8(\f f'!8 e'8 b'8 | % m.73
  c''8^>\> a'8 g'!8 f'!8)\! | % m.74
  e'8( f'!8 e'8 b'8 | % m.75
  d''8^>\> a'8 g'!8 f'!8)\! | % m.76
  e'8\( f'!8 e'8 gis'8 | % m.77
  a'8 b'8 a'8 b'8 | % m.78
  bes'8 c''8 bes'8 d''8 | % m.79
  c''8 bes'8 \grace { ais'16([ c''16)] } b'!8 a'!8\) | % m.80
  % System p04_s3 (8 bars: mm.81-88, ff)
  b'8(\ff c''8 b'8 fis''8 | % m.81
  g''8^>\> e''8 d''!8 c''8)\! | % m.82
  b'8( c''8 b'8 fis''8 | % m.83
  a''8^>\> e''8 d''!8 c''8)\! | % m.84
  b'8( c''8 b'8 f''!8 | % m.85
  e''8^>\> c''8 b'8 a'8)\! | % m.86
  a'8( b'8 g'!8 a'8 | % m.87
  b'8^>\> fis'8 e'8 dis'8)\! | % m.88
}

minoreOnePartBRhInner = {
  % mm.49-56
  dis'4 e'4 | % m.49
  dis'4 r4 | % m.50
  s2 | % m.51
  s2 | % m.52
  b8( c'!8 ais8 c'8 | % m.53
  b8 cis'8 cisis'8 e'!8) | % m.54
  s2 | % m.55
  s2 | % m.56
  % mm.57-64
  \minoreOnePartARhInner
  % mm.65-72
  e'4 es'4 | % m.65
  d'4 r4 | % m.66
  g'4 fis'4 | % m.67
  g'4 s4 | % m.68
  e'4 es'4 | % m.69
  d'4 r4 | % m.70
  g'4 f'!4 | % m.71
  e'4 s4 | % m.72
  % mm.73-80
  c'4 d'4 | % m.73
  e'4 r4 | % m.74
  c'4 d'4 | % m.75
  f'!4 r4 | % m.76
  c'4 cis'4 | % m.77
  e'4 e'4 | % m.78
  e'4 f'!4 | % m.79
  r4 \grace { s16 s16 } fis'4 | % m.80
  % mm.81-88
  g'4 a'4 | % m.81
  b'4 r4 | % m.82
  g'4 a'4 | % m.83
  c''4 r4 | % m.84
  g'4 gis'4 | % m.85
  a'4 r4 | % m.86
  e'4 e'4 | % m.87
  dis'4 r4 | % m.88
}

minoreOnePartBLhMid = {
  % mm.49-56
  fis8( gis8 fis8 cis'8 | % m.49
  fis8 b8 ais8 gis8) | % m.50
  fis4 fis4 | % m.51
  dis8^>\>( b,8 ais,8 gis,8)\! | % m.52
  dis8( e8 cis8 e8 | % m.53
  dis8 e8 eis8 fis8 | % m.54
  g!8 a8 ais8 g8) | % m.55
  b8 <a! b>8\staccato <g b>8\staccato <fis b>8\staccato | % m.56
  % mm.57-64
  \minoreOnePartALhMid
  % mm.65-72
  a8( b8 g8 a8 | % m.65
  g8 b8 f'!8 d'8) | % m.66
  d'4 c'4 | % m.67
  b8([ d'8 \change Staff = "rh" b'8 g'8)] \change Staff = "lh" | % m.68
  a8( b8 g8 a8 | % m.69
  g8 b8 fis'8 d'8) | % m.70
  d'4 c'4 | % m.71
  b8([ d'8 \change Staff = "rh" b'8 e'8)] \change Staff = "lh" | % m.72
  % mm.73-80
  e8( f!8 e8 b8 | % m.73
  c'8^> a8 g!8 f!8) | % m.74
  e8( f!8 e8 b8 | % m.75
  d'8^> a8 g!8 f!8) | % m.76
  e8\( f!8 e8 gis8 | % m.77
  a8 b8 a8 b8 | % m.78
  bes8 c'8 bes8 d'8 | % m.79
  c'8 bes8 \grace { ais16([ c'16)] } b!8 a!8\) | % m.80
  % mm.81-88
  b8( c'8 b8 fis'8 | % m.81
  g'8^> e'8 d'!8 c'8) | % m.82
  b8( c'8 b8 fis'8 | % m.83
  a'8^> e'8 d'!8 c'8) | % m.84
  b8( c'8 b8 f'!8 | % m.85
  e'8^> c'8 b8 a8) | % m.86
  a8( b8 g!8 a8 | % m.87
  b8 fis8 e8 dis8) | % m.88
}

minoreOnePartBLhBass = {
  % mm.49-56
  b,4 ais,4\sustainOn | % m.49
  b,4\sustainOff\sustainOn r4\sustainOff | % m.50
  fis,8(\< gis,8 fis,8 cis8)\! | % m.51
  fis,4 r4 | % m.52
  fis,4 fis,4 | % m.53
  b,2~ | % m.54
  b,4 r4 | % m.55
  s2 | % m.56
  % mm.57-64
  \minoreOnePartALhBass
  % mm.65-72
  c2~ | % m.65
  c4 r4 | % m.66
  <b, d>4(\sustainOn <a, c>4\sustainOff\sustainOn | % m.67
  <g, b,>4)\sustainOff\sustainOn r4\sustainOff | % m.68
  d2~ | % m.69
  d4 r4 | % m.70
  <c e>4(\sustainOn <b, d>4\sustainOff\sustainOn | % m.71
  <gis, b,>4)\sustainOff\sustainOn r4\sustainOff | % m.72
  % mm.73-80
  a,4 gis,4\sustainOn | % m.73
  a,4\sustainOff\sustainOn r4\sustainOff | % m.74
  a,4 gis,4\sustainOn | % m.75
  a,4\sustainOff\sustainOn r4\sustainOff | % m.76
  a,4 ais,4 | % m.77
  b,4 c!4 | % m.78
  c4 d4 | % m.79
  r4 \grace { s16 s16 } dis4 | % m.80
  % mm.81-88
  <e g>4 <dis fis>4\sustainOn | % m.81
  <e g b>4\sustainOff\sustainOn r4\sustainOff | % m.82
  <e g>4 <d! fis>4\sustainOn | % m.83
  <e a c'>4\sustainOff\sustainOn r4\sustainOff | % m.84
  g4 f!4\sustainOn | % m.85
  <e a>4\sustainOff\sustainOn r4\sustainOff | % m.86
  c4 c4 | % m.87
  b,2 | % m.88
}

% ============================================================================
% TRANSITION: Ruhiger (C major, 2/4, 15 bars + beat 1 of m.104)
% ============================================================================

ruhigerRhTop = {
  % Phrase 1: mm.89-92 (p04_s4 bars 1-4)
  c''2(^\markup { \italic "ritard." } | % m.89
  bes'2~ | % m.90
  bes'8 a'8 \acciaccatura bes'8 g'8. f'16) | % m.91
  f'4(^\markup { \italic "ritard." } bes'4)\fermata | % m.92
  % Phrase 2: mm.93-96 (p04_s4 bars 5-8)
  b'!2(^\markup { \italic "ritard." } | % m.93
  a'2~ | % m.94
  a'8 gis'8 \acciaccatura a'8 f'8. e'16) | % m.95
  e'4(^\markup { \italic "ritard." } a'4)\fermata | % m.96
  % Phrase 3: mm.97-100 (p04_s5 bars 1-4)
  \grace s8 a'2(^\markup { \italic "ritard." } | % m.97
  \grace s8 c''2~ | % m.98
  c''8 a'4~ a'16 g'16) | % m.99
  g'4.( fis'8)\fermata | % m.100
  % Phrase 4: mm.101-104 beat 1 (p04_s5 bars 5-8 beat 1)
  \grace s8 f''!2(^\markup { \italic "ritard." } | % m.101
  \grace s8 as''2~ | % m.102
  as''8 f''4~_\markup { \italic "ritard." } f''16 des''16) | % m.103
  b'!8.\fermata g'16\pp % m.104 b1 -> leads into Tempo I on beat 2
}

ruhigerRhInner = {
  s2 | % m.89
  c'4 s4 | % m.90
  c'2~ | % m.91
  c'4. d'8\fermata | % m.92
  s2 | % m.93
  b4 s4 | % m.94
  b2~ | % m.95
  b4. c'8\fermata | % m.96
  \grace s8 s2 | % m.97
  \grace s8 <c' g'>4 s4 | % m.98
  c'2~ | % m.99
  c'4 c'4\fermata | % m.100
  \grace s8 s2 | % m.101
  \grace s8 f'4 s4 | % m.102
  f'2~ | % m.103
  f'8 f'8\fermata % m.104 b1
}

ruhigerLhMid = {
  r8 a8[(\< \change Staff = "rh" c'8 es'8)]\! \change Staff = "lh" | % m.89
  a8([ a8 \change Staff = "rh" c'8 es'8)] \change Staff = "lh" | % m.90
  a2 | % m.91
  d8 f4.\fermata | % m.92
  r8 gis8[(\< \change Staff = "rh" b8 d'8)]\! \change Staff = "lh" | % m.93
  gis8([ gis8 \change Staff = "rh" b8 d'8)] \change Staff = "lh" | % m.94
  gis2 | % m.95
  c8 e4.\fermata | % m.96
  \grace s8 r8 f8([ \change Staff = "rh" c'8 g'8)] \change Staff = "lh" | % m.97
  \grace s8 r8 es8([ \change Staff = "rh" c'8 a'8)] \change Staff = "lh" | % m.98
  c8 c8~ \grace s8 c4 | % m.99
  r8 fis4.\fermata | % m.100
  \grace s8 r8 des'8([ \change Staff = "rh" f'!8 bes'8)] \change Staff = "lh" | % m.101
  \grace s8 r8 des'8([ \change Staff = "rh" f'8 bes'8)] \change Staff = "lh" | % m.102
  g8 g8~ \grace s8 g4~ | % m.103
  g4\fermata % m.104 b1
}

ruhigerLhBass = {
  <f,! es>2~\sustainOn | % m.89
  <f, es>2~\sustainOff\sustainOn | % m.90
  << { <f, es>2 } { s4 \grace s8 s4\sustainOff } >> | % m.91
  << { <f, d>2 } { s4\sustainOn s4\sustainOff } >> | % m.92
  <e, d>2~\sustainOn | % m.93
  <e, d>2~\sustainOff\sustainOn | % m.94
  << { <e, d>2 } { s4 \grace s8 s4\sustainOff } >> | % m.95
  << { <e, c>2 } { s4\sustainOn s4\sustainOff } >> | % m.96
  \acciaccatura des,8 des2\sustainOn | % m.97
  \acciaccatura c,8 c2\sustainOff\sustainOn | % m.98
  r8 c,8( \acciaccatura d,8 c,8. es,16) | % m.99
  <d, d>2\sustainOff\sustainOn | % m.100
  \acciaccatura as,8 as2\sustainOff\sustainOn | % m.101
  \acciaccatura g,8 g2 | % m.102
  r8 f,8(\sustainOff \acciaccatura g,8 f,8. as,16) | % m.103
  << { g,4 } { s8.\sustainOn s16\sustainOff } >> % m.104 b1
}

% ============================================================================
% MINORE II (A minor, 2/4, Etwas langsamer)
% Part 1 (\repeat volta 2, 5/16..3/16) + Part 2 (\repeat volta 2, 5/16..3/16)
% + Part 3 (5/16 + 7 full bars + 3/16 fermata)
% ============================================================================

minoreTwoPartARhTop = {
  e'16(\f \acciaccatura g'8 f'8) r16 e'16 | % pickup 5/16
  g'!4(\p a'4 | % bar 1
  ais'4 b'4 | % bar 2
  d''4 c''4~ | % bar 3
  c''4 b'4~ | % bar 4
  b'4 a'4~ | % bar 5
  \grace s8 a'4 gis'4~ | % bar 6
  \grace s8 gis'4^\markup { \italic "ritard." } b'4 | % bar 7
  a'8) r16\fermata % close 3/16
}

minoreTwoPartARhInner = {
  s16 \grace s8 s4 | % pickup 5/16
  s2 | % bar 1
  s2 | % bar 2
  s2 | % bar 3
  e'4 s4 | % bar 4
  d'4 s4 | % bar 5
  \grace s8 c'4 s4 | % bar 6
  \grace s8 b4 s4 | % bar 7
  c'8 r16 % close 3/16
}

minoreTwoPartALhMid = {
  e16( \acciaccatura g8 f8) r16 e16 | % pickup 5/16
  \override Beam.positions = #'(3.5 . 5.5)
  e8[ r16 a16 \change Staff = "rh" \stemDown c'8. e'16] \change Staff = "lh" \stemUp | % bar 1
  f8[\< r16 b16 \change Staff = "rh" \stemDown d'8. f'16]\! \change Staff = "lh" \stemUp | % bar 2
  f8[\< r16 c'16 \change Staff = "rh" \stemDown e'8. a'!16]\! \change Staff = "lh" \stemUp | % bar 3
  f8[\< r16 b16 \change Staff = "rh" \stemDown d'8. g'16]\! \change Staff = "lh" \stemUp | % bar 4
  e8[\< r16 a16 \change Staff = "rh" \stemDown c'8. f'16]\! \change Staff = "lh" \stemUp | % bar 5
  \grace s8 e8.[ gis16 \change Staff = "rh" \stemDown b8. e'16] \change Staff = "lh" \stemUp | % bar 6
  \grace s8 e8.[ a16 \change Staff = "rh" \stemDown c'8. e'16] \change Staff = "lh" \stemUp | % bar 7
  \revert Beam.positions
  c8 r16\fermata % close 3/16
}

minoreTwoPartALhBass = {
  s16 \grace s8 s4 | % pickup 5/16
  a,4 r4 | % bar 1
  g,!4 r4 | % bar 2
  a,4 r4 | % bar 3
  d4 r4 | % bar 4
  e4 r4 | % bar 5
  \acciaccatura e,8 <e, e>2\sustainOn | % bar 6
  \acciaccatura a,8 <a, c>2\sustainOff | % bar 7
  a,8 r16 % close 3/16
}

minoreTwoPartBRhTop = {
  c'16(\f^\markup { \italic "a tempo." } \acciaccatura e'8 d'8) r16 c'16 | % pickup 5/16
  f'2^> | % bar 1
  e'2 | % bar 2
  d'4( g'4~ | % bar 3
  g'4 f'4) | % bar 4
  e'4( a'4~ | % bar 5
  a'4 g'4 | % bar 6
  fis'4 dis'4 | % bar 7
  e'8) r16 % close 3/16
}

minoreTwoPartBRhInner = {
  s16 \grace s8 s4 | % pickup 5/16
  a2 | % bar 1
  d'4 c'4 | % bar 2
  c'4 bes4 | % bar 3
  a4 d'4 | % bar 4
  d'4 c'4 | % bar 5
  b4 e'4~ | % bar 6
  <c' e'>4 a4 | % bar 7
  g8 r16 % close 3/16
}

minoreTwoPartBLhMid = {
  c16( \acciaccatura e8 d8) r16 c16 | % pickup 5/16
  s2 | % bar 1
  \change Staff = "rh" \stemDown g2 \change Staff = "lh" \stemUp | % bar 2
  g4 r4 | % bar 3
  \change Staff = "rh" \stemDown d'2 \change Staff = "lh" \stemUp | % bar 4
  a4 r4 | % bar 5
  \change Staff = "rh" \stemDown e'2 \change Staff = "lh" \stemUp | % bar 6
  s2 | % bar 7
  s8. % close 3/16
}

minoreTwoPartBLhBass = {
  s16 \grace s8 s4 | % pickup 5/16
  f,8.(\f\< g,16 a,8. bes,16)\! | % bar 1
  c8.( d16 e8. f16) | % bar 2
  g,8.(\< a,16 bes,8. c16)\! | % bar 3
  d8.( e16 f8. g16) | % bar 4
  a,8.(\< b,!16 c8. d16)\! | % bar 5
  e8.( fis16 g8. e16) | % bar 6
  a8.(\ff a,16 b,8. b,,16) | % bar 7
  e,8 r16 % close 3/16
}

minoreTwoPartCRhTop = {
  b'16(\f \acciaccatura d''8 c''8) r16 b'16 | % pickup 5/16
  dis''4(\p e''4 | % bar 1
  eis''4 fis''4 | % bar 2
  a''4 g''4~^> | % bar 3
  g''4 fis''4~^> | % bar 4
  fis''4 e''4~^> | % bar 5
  \grace s8 e''4 dis''4^> | % bar 6
  \grace s8 d''!4^\markup { \italic "ritard." } f''4 | % bar 7
  e''8.)\fermata g'16\pp % close 3/16 + Tempo I pickup g'16
}

minoreTwoPartCRhInner = {
  s16 \grace s8 s4 | % pickup 5/16
  s2 | % bar 1
  s2 | % bar 2
  s2 | % bar 3
  b'4 s4 | % bar 4
  a'4 s4 | % bar 5
  \grace s8 g'4 s4 | % bar 6
  \grace s8 f'4 s4 | % bar 7
  g'8.\fermata s16 % close 3/16 + s16
}

minoreTwoPartCLhMid = {
  b16( \acciaccatura d'8 c'8) r16 b16 | % pickup 5/16
  \override Beam.positions = #'(4.5 . 6.5)
  b8[ r16 e'16 \change Staff = "rh" \stemDown g'8. b'16] \change Staff = "lh" \stemUp | % bar 1
  b8[\< r16 fis'16 \change Staff = "rh" \stemDown a'8. c''16]\! \change Staff = "lh" \stemUp | % bar 2
  c'8[\< r16 g'16 \change Staff = "rh" \stemDown b'8. e''16]\! \change Staff = "lh" \stemUp | % bar 3
  c'8[\< r16 fis'16 \change Staff = "rh" \stemDown a'8. d''16]\! \change Staff = "lh" \stemUp | % bar 4
  b8.[ e'16 \change Staff = "rh" \stemDown g'8. c''16] \change Staff = "lh" \stemUp | % bar 5
  \grace s8 b8.[ dis'16 \change Staff = "rh" \stemDown fis'8. b'16] \change Staff = "lh" \stemUp | % bar 6
  \grace s8 g8.[\> c'16 \change Staff = "rh" \stemDown g'8. c''16]\! \change Staff = "lh" \stemUp | % bar 7
  \revert Beam.positions
  s4 % close 3/16 + s16
}

minoreTwoPartCLhBass = {
  s16 \grace s8 s4 | % pickup 5/16
  e4 r4 | % bar 1
  dis4 r4 | % bar 2
  e4 r4 | % bar 3
  a4 r4 | % bar 4
  b4 r4 | % bar 5
  \acciaccatura b,8 <b, b>2\sustainOn | % bar 6
  \acciaccatura e8 <e g>2~\sustainOff | % bar 7
  <e g>8.\fermata s16 % close 3/16 + s16
}

% ============================================================================
% CODA: Zum Schluss (C major, 4/4, Langsam, 16 bars)
% ============================================================================

zumSchlussRhTop = {
  e''2(\p d''2~ | % z1
  d''2) g''2^>( | % z2
  e''2 d''2~ | % z3
  d''2) a''4.^>( f''8 | % z4
  e''2 d''2 | % z5
  d''4^\markup { \italic "ritard." } e''16 d''16 c''16 d''16 e''4. c''8 | % z6
  e''1^\markup { \italic "ritard." } | % z7
  d''2) r2 | % z8
  f''2(^\markup { \italic "a tempo." }\< e''2~\!\> | % z9
  e''2\! b'2 | % z10
  c''2\> g'!2~\! | % z11
  g'2) g'2( | % z12
  a'1 | % z13
  g'2) <f' g'>8.(\< g'16 \acciaccatura b'8 a'8. g'16)\! | % z14
  e''2^\f\fermata r2 | % z15
  r1 | % z16
}

zumSchlussRhInner = {
  s1 | % z1
  s1 | % z2
  s1 | % z3
  s2 r4 a'4 | % z4
  s1 | % z5
  s1 | % z6
  s1 | % z7
  s1 | % z8
  s1 | % z9
  s1 | % z10
  s1 | % z11
  s1 | % z12
  s1 | % z13
  <d' f'>4 s4 s4 \grace s8 r4 | % z14
  g'8_\p^( g'8 e'8 c'8 \clef bass g8 e8 c8 \change Staff = "lh" g,8) \change Staff = "rh" | % z15
  s1 | % z16
}

zumSchlussLhMid = {
  g8[ c'8 \change Staff = "rh" g'8 c''8] \change Staff = "lh" c'8[ b8 \change Staff = "rh" g'8 c''8] \change Staff = "lh" | % z1
  b8[ a8 \change Staff = "rh" g'8 c''8] \change Staff = "lh" a8[ d'8 \change Staff = "rh" g'8 c''8] \change Staff = "lh" | % z2
  d'8[ c'8 \change Staff = "rh" g'8 c''8] \change Staff = "lh" c'8[ b8 \change Staff = "rh" g'8 c''8] \change Staff = "lh" | % z3
  b8[ a8 \change Staff = "rh" g'8 c''8] \change Staff = "lh" a8 f'4 d'8~ | % z4
  d'8[ c'8 \change Staff = "rh" g'8 c''8] \change Staff = "lh" c'8[ b8 \change Staff = "rh" g'8 c''8] \change Staff = "lh" | % z5
  \tupletDown \tuplet 3/2 { d'4 d'4 \change Staff = "rh" a'4 } \change Staff = "lh" c'8[ d'8 \change Staff = "rh" a'8 s8] \change Staff = "lh" | % z6
  c'8[ d'8 \change Staff = "rh" g'8 c''8] \change Staff = "lh" d'8[ d'8 \change Staff = "rh" g'8 c''8] \change Staff = "lh" | % z7
  e'8[ d'8 \change Staff = "rh" a'8 c''8] \change Staff = "lh" d'8[ d'8 \change Staff = "rh" a'8 c''8] \change Staff = "lh" | % z8
  a8[ c'8 \change Staff = "rh" f'8 a'8] \change Staff = "lh" a8[ c'8 \change Staff = "rh" g'8 b'8] \change Staff = "lh" | % z9
  r8 c'8[ \change Staff = "rh" e'8 a'8] \change Staff = "lh" e8[ b8 \change Staff = "rh" d'8 f'8] \change Staff = "lh" | % z10
  e8[ a8 \change Staff = "rh" c'8 e'8] \change Staff = "lh" d8[ g8 \change Staff = "rh" d'8 f'8] \change Staff = "lh" | % z11
  r8 g8[ \change Staff = "rh" d'8 f'8] \change Staff = "lh" e8[ g8 \change Staff = "rh" c'8 e'8] \change Staff = "lh" | % z12
  cis8[ a8 \change Staff = "rh" cis'8 e'8] \change Staff = "lh" r8 d8[ \change Staff = "rh" d'8 f'8] \change Staff = "lh" | % z13
  d8[ g8 \change Staff = "rh" b8 d'8] \change Staff = "lh" s4 \grace s8 s4 | % z14
  s1 | % z15
  s1 | % z16
}

zumSchlussLhBass = {
  <c g>2~\sustainOn <c g>2\sustainOff\sustainOn | % z1
  <c a>2 <c a>2\sustainOff\sustainOn | % z2
  <c g>2~\sustainOff\sustainOn <c g>2\sustainOff\sustainOn | % z3
  <c a>2 <c a>2\sustainOff\sustainOn | % z4
  <c g>2~\sustainOff\sustainOn <c g>2\sustainOff\sustainOn | % z5
  <d b>2 <dis b>2\sustainOff\sustainOn | % z6
  <e b>1\sustainOff\sustainOn | % z7
  <f c'>2~\sustainOff\sustainOn <f c'>2\sustainOff\sustainOn | % z8
  <d a>2\sustainOff\sustainOn <e a>2~\sustainOff\sustainOn | % z9
  <e a>2 <gis, e>2\sustainOff\sustainOn | % z10
  <a, e>2\sustainOff\sustainOn <b, d>2~\sustainOff\sustainOn | % z11
  <b, d>2 <c e>2\sustainOff\sustainOn | % z12
  <f, cis>2_\markup { \italic "ritardando." }\sustainOff\sustainOn <f, d>2\sustainOff\sustainOn | % z13
  <g, d>2\sustainOff\sustainOn r4 \grace s8 r4 | % z14
  <c, g, e>2\arpeggio\sustainOff\sustainOn r2 | % z15
  c,4\sustainOff r4 r2 | % z16
}

% ============================================================================
% COMPLETE ASSEMBLY (4 synchronized voices across 2 staves)
% ============================================================================

rhTop = {
  \clef treble
  \key c \major
  \time 2/4
  \tempo "Leicht und zart" 4 = 108

  % --- Section A (Statement 1) ---
  \partial 16*5
  g'16\pp \aOneRhTop
  g'8 r16 b'16 \bar "||" \aTwoRhTop
  \aOneRhTop
  g'4 r4\fermata | \bar "||"

  % --- Minore I (E minor) ---
  \key e \minor
  \tempo "Etwas langsamer" 4 = 92
  \mark \markup { \bold "Minore I." }
  \repeat volta 2 {
    \minoreOnePartARhTop
  }
  \minoreOnePartBRhTop
  \bar "||"

  % --- Ruhiger Transition (C major) ---
  \key c \major
  \tempo "Ruhiger" 4 = 78
  \ruhigerRhTop

  % --- Section A (Statement 2, Tempo I) ---
  \tempo "Tempo I" 4 = 108
  \aOneRhTop
  g'8 r16 b'16 \bar "||" \aTwoRhTop
  \aOneRhTop
  g'8 r16\fermata

  % --- Minore II (A minor) ---
  \tempo "Etwas langsamer" 4 = 92
  \mark \markup { \bold "Minore II." }
  \repeat volta 2 {
    \minoreTwoPartARhTop
  }
  \repeat volta 2 {
    \minoreTwoPartBRhTop
  }
  \minoreTwoPartCRhTop

  % --- Section A (Statement 3, Tempo I) ---
  \tempo "Tempo I" 4 = 108
  \aOneRhTop
  g'8 r16 b'16 \bar "||" \aTwoRhTop
  \aOneRhTopRit
  g'4 r4 | \bar "||"

  % --- Coda: Zum Schluss (4/4, Langsam) ---
  \time 4/4
  \tempo "Langsam" 4 = 56
  \mark \markup { \bold "Zum Schluss." }
  \zumSchlussRhTop
  \bar "|."
}

rhInner = {
  \clef treble
  \key c \major
  \time 2/4

  % --- Section A (Statement 1) ---
  \partial 16*5
  s16 \aOneRhInner
  c'8 s8 \aTwoRhInner
  \aOneRhInner
  c'4 s4 |

  % --- Minore I ---
  \key e \minor
  \repeat volta 2 {
    \minoreOnePartARhInner
  }
  \minoreOnePartBRhInner

  % --- Ruhiger ---
  \key c \major
  \ruhigerRhInner

  % --- Section A (Statement 2) ---
  \aOneRhInner
  c'8 s8 \aTwoRhInner
  \aOneRhInner
  c'8 s16

  % --- Minore II ---
  \repeat volta 2 {
    \minoreTwoPartARhInner
  }
  \repeat volta 2 {
    \minoreTwoPartBRhInner
  }
  \minoreTwoPartCRhInner

  % --- Section A (Statement 3) ---
  \aOneRhInner
  c'8 s8 \aTwoRhInner
  \aOneRhInner
  c'4 s4 |

  % --- Zum Schluss ---
  \time 4/4
  \zumSchlussRhInner
}

lhMid = {
  \clef bass
  \key c \major
  \time 2/4

  % --- Section A (Statement 1) ---
  \partial 16*5
  s16 \aOneLhMid
  s4 \aTwoLhMid
  \aOneLhMid
  s2 |

  % --- Minore I ---
  \key e \minor
  \repeat volta 2 {
    \minoreOnePartALhMid
  }
  \minoreOnePartBLhMid

  % --- Ruhiger ---
  \key c \major
  \ruhigerLhMid

  % --- Section A (Statement 2) ---
  \aOneLhMid
  s4 \aTwoLhMid
  \aOneLhMid
  s8.

  % --- Minore II ---
  \repeat volta 2 {
    \minoreTwoPartALhMid
  }
  \repeat volta 2 {
    \minoreTwoPartBLhMid
  }
  \minoreTwoPartCLhMid

  % --- Section A (Statement 3) ---
  \aOneLhMid
  s4 \aTwoLhMid
  \aOneLhMid
  s2 |

  % --- Zum Schluss ---
  \time 4/4
  \zumSchlussLhMid
}

lhBass = {
  \clef bass
  \key c \major
  \time 2/4
  \set Staff.pedalSustainStyle = #'text

  % --- Section A (Statement 1) ---
  \partial 16*5
  r16 \aOneLhBass
  <c, g, e>8\staccato\sustainOff r8 \aTwoLhBass
  \aOneLhBass
  <c, g, e>4\staccato\sustainOff r4\fermata |

  % --- Minore I ---
  \key e \minor
  \repeat volta 2 {
    \minoreOnePartALhBass
  }
  \minoreOnePartBLhBass

  % --- Ruhiger ---
  \key c \major
  \ruhigerLhBass

  % --- Section A (Statement 2) ---
  \aOneLhBass
  <c, g, e>8\staccato\sustainOff r8 \aTwoLhBass
  \aOneLhBass
  <c, g, e>8\staccato\sustainOff r16\fermata

  % --- Minore II ---
  \repeat volta 2 {
    \minoreTwoPartALhBass
  }
  \repeat volta 2 {
    \minoreTwoPartBLhBass
  }
  \minoreTwoPartCLhBass

  % --- Section A (Statement 3) ---
  \aOneLhBass
  <c, g, e>8\staccato\sustainOff r8 \aTwoLhBass
  \aOneLhBass
  <c, g, e>4\staccato\sustainOff r4 |

  % --- Zum Schluss ---
  \time 4/4
  \zumSchlussLhBass
}

music = \new PianoStaff \with { connectArpeggios = ##t } <<
  \new Staff = "rh" <<
    \new Voice = "rhTop" { \voiceOne \rhTop }
    \new Voice = "rhInner" { \voiceTwo \rhInner }
  >>
  \new Staff = "lh" <<
    \new Voice = "lhMid" { \voiceOne \lhMid }
    \new Voice = "lhBass" { \voiceTwo \lhBass }
  >>
>>

\score {
  \music
  \layout { }
}

\score {
  \unfoldRepeats \music
  \midi {
    \tempo 4 = 108
  }
}
