\version "2.26.0"

\header {
  title = "Acht Klavierstücke, Op. 76"
  subtitle = "No. 8. Capriccio"
  composer = "Johannes Brahms (1833-1897)"
  tagline = ##f
}

\paper {
  #(set-paper-size "a4")
}

rhS = \change Staff = "right"
lhS = \change Staff = "left"

global = {
  \key c \major
  \time 6/4
}

timing = {
  \global
  \tempo "Grazioso ed un poco vivace"
  \partial 4 s4 |
  \repeat volta 2 {
    s1.*14
  }
  \alternative {
    { s1. | }
    { s1. | }
  }
  s1.*45
  % m.61
  \bar "|"
  s1.*7
  \bar "|."
}

rhOne = {
  \global
  \clef treble
  \set tieWaitForNote = ##t

  % m.0 (pickup)
  \oneVoice
  \partial 4 a'4->~(\mp |

  \repeat volta 2 {
    % m.1
    \voiceTwo
    a'8 g'8 f''8 f'8 a'8 g'8 f''8 f'8 a'8 g'8 c''8~ fis'8 |
    % m.2
    \voiceOne
    c''8 bes'8 e''8 g'8 c''8 bes'8 e''8 g'8 c''8 bes'8 <d''~ gis''>8 gis'8 |
    % m.3
    d''8 c''8 <d''~ a''>8 a'8 d''8 c''8 <e''~ a''>8 a'8 e''8 d''8 <e''~ a''>8 a'8 |
    % m.4
    \voiceTwo
    e''8 d''8 a''8 c''8~ c''8 b'8~ b'4. a'8) \voiceOne <f''! a''>4~( |
    % m.5
    \voiceTwo
    <f'' a''>8 g''8 e'''8 f''8 e''8 d''8 c'''8 c''8 b'8 a'8 c''8~ fis'8 |
    % m.6
    \voiceOne
    c''8 bes'8 e''8 g'8 f'8 e'8 d''8 d'8 c'8 bes8 <e'~ gis'>8 gis8 |
    % m.7
    e'8 d'8 <e'~ b'>8 b8 e'8 d'8 <f'~ a'>8 b8 f'8 dis'8 <f'~ a'>8 b8 |
    % m.8
    \voiceTwo
    f'8 dis'8 a'8 c'8~ c'8 b8~ b4. a8) \voiceOne <fis' a'>4~ |
    % m.9
    \oneVoice
    <fis' a'>8( g'8 dis''8 fis'8 c''8 e'8 b'8 d'8 a'8 c'8) <g' b'>4~ |
    % m.10
    <g' b'>8( a'8 g''8 a'8 fis''8 fis'8 e''8 e'8 d''8 d'8) <a' c''>4~ |
    % m.11
    <a' c''>8( b'8 a''8 b'8 g''8 a'8 f''!8 f'!8 c''8 c'8~) <c' g' b'>4~ |
    % m.12
    <c' g' b'>8( <e' a'>8 c''8 b8) <dis' fis' c''>4~( <dis' fis' c''>8 b'8 e''8 e'8) <c' f'! a'>4~ |
    % m.13
    <c' f' a'>8( <e' g'>8 b'8 b8) <dis' fis' c''>4~(\< <dis' fis' c''>8 c''4 c''4 c''8~)\! |
    % m.14
    c''8(\> b'8 e''8 f'8 c''8 b'8 e''8 f'8 c''8 b'8 e''8 f'8)\! |
  }
  \alternative {
    {
      % m.15a
      r4 <c' f'! a'>2(\p\< <f' a'>2)\> \tag #'layout { a'4\laissezVibrer\! } \tag #'midi { a'4~\! } |
    }
    {
      % m.15b
      r4 <c' f' a'>2(\p\< <c' f' a'>2\> <c' f' a'>4-.)\! |
    }
  }

  % m.16
  r4 <des' e' g' bes'>2(\< <des' e' g' bes'>2\> <des' e' g' bes'>4-.)\! |
  % m.17
  r4 <c' f' a'>2(\< <c' f' a'>2\> <c' f' a'>4-.)\! |
  % m.18
  r4 <f' bes' d'' f''>2(\< <f' bes' d'' f''>2\> <f' bes' d'' f''>4-.)\! |
  % m.19
  r4 <e' g'>4( <f' a'>4 <g' bes'>4\< <a' c''>4 <bes' des''>4)\! |
  % m.20
  <c'' a''>4(\> <bes' g''>4 <a' f''>4\! <c'' ees''>4 <b'! d''!>4 \voiceOne g''4) |
  % m.21
  c''2( cis''4 d''4 a'4 c''!4 |
  % m.22
  bes'4 d''4 f''4 e''2 d''4) |
  % m.23
  \oneVoice
  r4 <ees' aes' c''>2(\pp\< <ees' aes' c''>2\> <ees' aes' c''>4-.)\! |
  % m.24
  r4 <fes' g' bes' des''>2(\< <fes' g' bes' des''>2\> <fes' g' bes' des''>4-.)\! |
  % m.25
  r4 <ees' aes' c''>2(\< <ees' aes' c''>2\> <ees' aes' c''>4-.)\! |
  % m.26
  r4 <aes' des'' f'' aes''>2(\< <aes' des'' f'' aes''>2\> <aes' des'' f'' aes''>4-.)\! |
  % m.27
  r4 <bes g' bes'>4( <ces' aes' ces''>4 <des' bes' des''>4 <ees' ces'' ees''>4 <e'! cis'' e''!>4~ |
  % m.28
  <e' cis'' e''>4 <cis' ais' cis''>4 <dis' b'! dis''>4 <e' cis'' e''>4 <fis' dis'' fis''>4 <g'! e'' g''!>4 |
  % m.29
  <dis'' fis'' dis'''>4 <e'' cis'''>4 <dis'' b''>4 <a'! fis'' a''!>4 <gis' e'' gis''>4 <cis'' g''! cis'''>4) |
  % m.30
  r4 <fis' b' fis''>2( <fis' b' fis''>2 <fis' b' fis''~>4) |
  % m.31
  fis''8(\< e''8 dis'''8 dis''8 fis''8 e''8 dis'''8 dis''8 fis''8 e''8 cis'''8 cis''8)\! |
  % m.32
  r4 <a'! b' fis'' b''>2( <a' b' fis'' b''>2 <a' b' fis'' b''~>4) |
  % m.33
  b''8(\< a''8 g'''!8 g''8 b''8 a''8 g'''8 g''8 b''8 a''8 fis'''8 fis''8)\! |
  % m.34
  r4 <e' b' e''>2( <e' b' e''>2 <e' b' e''>4) |
  % m.35
  \voiceOne
  r4 <f'! g' d'' f''!>2( <b' d'' f''>2 <f' g' b' d'' f''>4) |
  % m.36
  r4 <c'' d'' f'' a''>2(\f <c'' d'' f'' a''>2 <c'' d'' f'' a''>4) |
  % m.37
  \oneVoice
  \tuplet 3/2 { a'''8( f'''8 d'''8 } \tuplet 3/2 { c'''8 a''8 f''8 } \tuplet 3/2 { d''8 c''8 a'8) } <d' f' a' c''>2-> <d' f' b'>4->~ |
  % m.38
  <d' f' b'>8(\< g'8 d''8 f'8 c''8 b'8 a''8 b'8 g''8 f''8)\! <g'' g'''>4~(\f |
  % m.39
  <g'' g'''>8 <f'' f'''>8 <c'' c'''>4-.) <d'' g'' d'''>4->~( <d'' g'' d'''>8 <c'' c'''>8 <aes' aes''>4-.) d''4->~( |
  % m.40
  d''8 c''8 aes''8 bes'8 g''8\< f''8 d'''8 e''8 c'''8 b''8)\! <c''' c''''>4~(\f |
  % m.41
  <c''' c''''>8 <bes'' bes'''>8 <f'' f'''>4-.) <a'' d''' a'''>4->~( <a'' d''' a'''>8 <g'' g'''>8 <des'' des'''>4-.) g''4~( |
  % m.42
  g''8 f''8 c'''8 d''8 f''8 e''8 b''8 c''8 e''8 d''8 b''8 c''8 |
  % m.43
  f''8 e''8 a''8 b'8 d''8 c''8 a''8 b'8 d''8 c''8 aes''8 bes'8) |
  % m.44
  e''8(\p d''8 bes''8 bes'8 d''8 c''8 bes''8 a'8 d''8 c''8 bes''8 a'8) |
  % m.45
  e''8( d''8 bes''8 bes'8 d''8 c''8 bes''8 a'8 d''8 c''8 bes''8 a'8) |
  % m.46
  f''!8( e''8 c'''8 c''8 e''8 d''8 c'''8 b'8 e''8 d''8 c'''8 b'8) |
  % m.47
  f''8(\< e''8 c'''8 c''8 e''8 d''8 c'''8 b'8 e''8 d''8)\! <c'' d'' c'''~>4->(\f |
  % m.48
  \voiceTwo
  c'''8 b''8 g'''!8 f''8 e''8 d''8 b''8 b'8 a'8 g'8 a'8~ dis'8 |
  % m.49
  \oneVoice
  a'8 g'8 c''8 e'8 d'8 c'8 g'8 g8 f8 e8) <gis d'>4->~\( |
  % m.50
  <gis d'>8 c'8 a'8 a8 <d' f'~>8 c'8 f'8 e'8 bes'8 bes8 <f' g'~>8 e'8 |
  % m.51
  \voiceTwo
  g'8 f'8 \voiceOne c''4 c''4 \grace { b'!16( c''16 d''16) } c''4 b'4 a'4~ |
  % m.52
  \voiceOne
  a'8 g'8 d''8 d'8 <a' b'~>8 g'8 b'8 a'8 e''8 e'8 <b' c''~>8 a'8~ |
  % m.53
  \oneVoice
  <a' c''>8 b'8\) <aes' ees'' aes''>4( <aes' c'' aes''>4)
  \voiceOne
  \grace { g''16( aes''16 bes''16) } aes''4\( \< g''4 <aes' c''~ fis''~>4 |
  % m.54
  \oneVoice
  <g' c'' fis''>8 g''8 c'''8 c''8\)\! <f' b'! cis''>4~(\p <f' b' cis''>8 d''8 f''8 b'8) <aes' c''!~ fis''~>4( |
  % m.55
  <g' c'' fis''>8 g''8 c'''8 c''8) <f' b'! cis''>4~(\p <f' b' cis''>8 <f' b' cis''>4\< <f' b' cis''>4 <f'~ b' cis''~>8)\! |
  % m.56
  \voiceOne
  <f' cis''>8(\> d''8 f''8 f'8 cis''8 d''8 f''8 f'8 cis''8 d''8 f''8 b'8)\! |
  % m.57
  r4 <c''! e''>2(\p\< <c'' e''>2\> <c'' e''>4-.)\! |
  % m.58
  r4 <f' f''>2(\< <f' f''>2\> <f' f''>4-.)\! |
  % m.59
  r4 <a f'>2(\pp\< <a f'>2\> <a f'>4-.)\! |
  % m.60
  r4 <aes aes'>2(\< <aes aes'>2\> <aes aes'>4-.)\!^\fermata |
  % m.61
  \oneVoice
  r4^\markup { \italic "più Adagio" } <d! b! d'!>4(\p <e! c' e'!>4 <f d' f'>4 <g e' g'>4\< <aes f' aes'>4\! |
  % m.62
  <e' g' e''>4\> <d' f' d''>4 <c' fis' c''>4 <bes g' bes'>4 <a! c' a'!>4\! <b! f'!>4) |
  % m.63
  s2. <e'~ f'>8( a8 e'8 d'8 <g'~ a'>8 g8 |
  % m.64
  g'8 f'8 <c''~ d''>8 c'8 c''8 b'8) <f'' g''>8( <e' c''>8) <g'' a''>8( <g' e''>8) <b'' d'''>8( <c'' g''>8) |
  % m.65
  <d''' e'''>8(\< <e'' c'''>8) \ottava #1 <g''' a'''>8( <g'' e'''>8) <b''' d''''>8( <c''' g'''>8)\! <e''' c'''' e''''>4-.\f \ottava #0 r4 r4 |
  % m.66
  r2. <c'' e'' g'' c'''>4-.\f r4 r4 |
  % m.67
  \lhS \voiceOne <c e g c'>2.~\f <c e g c'>2. |
}

rhTwo = {
  \global
  \clef treble
  \set tieWaitForNote = ##t

  % m.0
  \partial 4 s4 |

  \repeat volta 2 {
    % m.1
    \voiceOne
    s2. s2 fis''4 |
    % m.2
    s1. |
    % m.3
    s1. |
    % m.4
    s4 <a'' c'''>4. s8 <g'' b''>4. s8 s4 |
    % m.5
    s2. s2 fis''4 |
    % m.6
    s1. |
    % m.7
    s1. |
    % m.8
    s4 <a' c''>4. s8 <g' b'>4. s8 s4 |
    % m.9 - m.14
    s1.*6
  }
  \alternative {
    { s1. | }
    { s1. | }
  }

  % m.16 - m.19
  s1.*4
  % m.20
  \voiceTwo
  s1 s4 bes'4~ |
  % m.21
  bes'4 a'4 g'4~ g'4 fis'4. a'8~ |
  % m.22
  a'4 g'4 bes'4~ bes'2. |
  % m.23 - m.34
  s1.*12
  % m.35
  \voiceTwo
  s2. <f' g'>4 r4 s4 |
  % m.36 - m.47
  s1.*12
  % m.48
  \voiceOne
  s2. s2 dis''4 |
  % m.49 - m.50
  s1.*2
  % m.51
  \voiceTwo
  s4 <c' g'>4 <c' f'>4 <c' d'>2 <c' d'>4 |
  % m.52
  s1. |
  % m.53
  \voiceTwo
  s2. aes'2 s4 |
  % m.54 - m.55
  s1.*2
  % m.56
  \voiceTwo
  b'1. |
  % m.57
  r4 b'8( g'8) r4 b'8( g'8) r4 b'8( g'8) |
  % m.58
  r4 bes'8( a'8) r4 bes'8( a'8) r4 bes'8( a'8) |
  % m.59
  r4 c'8( bes8) r4 c'8( bes8) r4 c'8( bes8) |
  % m.60
  r4 ees'8( des'8) r4 ees'8( des'8) r4 ees'8( des'8) |
  % m.61 - m.67
  s1.*7
}

lhOne = {
  \global
  \clef bass
  \set tieWaitForNote = ##t

  % m.0
  \oneVoice
  \partial 4 r4 |

  \repeat volta 2 {
    % m.1
    c,8( c8 e8 a8 c8 e8 a8 d'8 c8 ees8 a8 ees'8) |
    % m.2
    c,8( e,!8 bes,8 e!8 c8 e8 bes8 e'8 c8 e8 bes8 e'8) |
    % m.3
    f,8( c8 f8 a8) f8( a8 c'8 f'8) fis,8( c8 fis8 c'8) |
    % m.4
    d,8( d8 fis8 d'8) g,,8( g,8 d8 g8 b8 d'8 g'8 g8) |
    % m.5
    d,8( a,8 d8 f8 a8 d'8 f'8) r8 c8( ees8 a8 ees'8) |
    % m.6
    c,8( e,!8 bes,8 c8 e8 g8 bes8) r8 e,8( b,8 e8 b,8) |
    % m.7
    f,8( c8 f8 c8) f,8( c8 f8 c8) fis,8( c8 fis8 c8) |
    % m.8
    b,,8( fis,8 b,8 dis8 fis8 a8) dis,,8( dis,8 b,8 dis8 fis8 b8) |
    % m.9
    e,8( b,8 g8 b8 g8) r8 g,8( b,8 dis8 a8 g8 e8) |
    % m.10
    fis,8( c8 a8 c'8 a8) r8 a,8( c8 e8 b8 a8 fis8) |
    % m.11
    g,8( d8 b8 d'8 b8) r8 a,,8( a,8 c8 a8 f!8 c8) |
    % m.12
    b,,8( b,8 e8 g8) a,,8( a,8) g,,8( g,8 b,8 e8) a,,8( a,8) |
    % m.13
    b,,8( b,8 e8 g8) a,,8(\sustainOn a,8 dis8 fis8 c'8 dis'8 fis'8) r8 |
    % m.14
    g,,8(\sustainOff\sustainOn g,8 b,8 d8 f8 b8 f'8) r8 r4 r4\sustainOff |
  }
  \alternative {
    {
      % m.15a
      a,,8(\sustainOn f,!8 a,8 c8 f8 d'8 c'8 a8 f8 c8\sustainOff a,8 f,8) |
    }
    {
      % m.15b
      a,,8(\sustainOn f,8 a,8 c8 f8 d'8 c'8 a8 f8 c8\sustainOff a,8 f,8) |
    }
  }

  % m.16
  a,,8(\sustainOn a,8 c'8 g8 bes8 des8 a8 e8 g8 bes,8\sustainOff) r4 |
  % m.17
  a,,8(\sustainOn f,8 a,8 c8 f8 d'8 c'8 a8 f8 c8\sustainOff a,8 f,8) |
  % m.18
  g,,8(\sustainOn g,8 c'8 f8 bes8 d8 g8 d8 f8 bes,8\sustainOff) r4 |
  % m.19
  c,8(\sustainOn c8 bes8 c'8\sustainOff a8 c8 g8\sustainOn c'8\sustainOff f8 c8 e8\sustainOn c'8) |
  % m.20
  dis8(\sustainOff c8 e8 c'8 f8\sustainOn c8\sustainOff fis8 c'8\sustainOn g8 c8\sustainOff e8\sustainOn c'8) |
  % m.21
  f8(\sustainOff c8 f8\sustainOn ees'8 a8 ees8 d8\sustainOff a,8 d8 c'8 a8 fis8) |
  % m.22
  d8( g,8 bes,8 bes8 des8 c8 c,8 g,8 c8 g8~ g8 c'8) |
  % m.23
  c,8(\sustainOn aes,8 c8 ees8 aes8 f'8 ees'8 c'8 aes8 ees8\sustainOff c8 aes,8) |
  % m.24
  c,8(\sustainOn c8 ees'8 bes8 des'8 fes8 c'8 g8 bes8 des8\sustainOff) r4 |
  % m.25
  c,8(\sustainOn aes,8 c8 ees8 aes8 f'8 ees'8 c'8 aes8 ees8\sustainOff c8 aes,8) |
  % m.26
  bes,,8(\sustainOn bes,8 ees'8 aes8 des'8 f8 bes8 f8 aes8 des8\sustainOff) r4 |
  % m.27
  ees,,8( ees,8 <des, des>8 ees,8 <ces, ces>8 ees,8 <bes,, bes,>8 ees,8 <aes,, aes,>8 ees,8 g,,8 g,8) |
  % m.28
  fis,,8( fis,8 e!8 fis8 dis8 fis,8 cis8 fis8 b,8 fis,8 gis,8 e8) |
  % m.29
  gisis,8( fis,8 ais,8 fis8 b,8 fis,8 bis,8 dis8 cis8 e8 e,8 g!8) |
  % m.30
  dis,8( b,8 dis8 fis8 g8 fis8 dis8 b,8 cis'8 b8 fis8 dis8) |
  % m.31
  <g b g'>2. <fis ais fis'>2. |
  % m.32
  dis,8( b,8 dis8 fis8 c'!8 b8 fis8 dis8 e'8 dis'8 b8 fis8) \clef treble |
  % m.33
  <c' e' c''>2. <b dis' b'>2. \clef bass |
  % m.34
  c,8( g,8 b,8 e8 b8 a8 e8 b,8 d'8 c'8 a8 e8) |
  % m.35
  g,,8( g,8 b,8 f8 d'8 c'8 b8 f8 f'8 e'8 c'8 b8) |
  % m.36
  \rhS \voiceTwo c''8( a'8 f'8 d'8 \lhS \oneVoice c'8 a8 f8 d8 c8 a,8 f,8 d,8) |
  % m.37
  r4 <c' d' f' a'>2-> \tuplet 3/2 { c'8( a8 f8 } \tuplet 3/2 { d8 c8 a,8) } f,4-. |
  % m.38
  <b,, b,>8(\arpeggio d8 g8 d'8 g8 d8) a,8( c8 f8 c'8 f8 c8) |
  % m.39
  <bes, bes>8( c8 <a, a>8 c8 <gis, gis>8 c8) <g,! g!>8( c8 f8 c'8) <c b>8( g8) |
  % m.40
  e,8( c8 g8 c8 e,8 c8) d,8( bes,8 f8 bes,8 d,8 bes,8) |
  % m.41
  <des, des>8( f,8 <c, c>8 f,8 <b,,! b,!>8 f,8) <bes,, bes,>8( f,8 bes,8 f8) <e, e>8( c8) |
  % m.42
  a,,8( c,8 f,8 c8 a,8 e8 a8 bes8 g,8 bes,8 f8 bes8 \clef treble |
  % m.43
  a8 c'8 f'8 a'8 g8 b8 e'8 g'8 \voiceOne s4 d''4) \oneVoice \clef bass |
  % m.44
  <e bes c' g'>2 <f bes c' f'>2 <g bes c' e'>4 <f bes c' f'>4 |
  % m.45
  <e bes c' g'>2 <f bes c' f'>2 <g bes c' e'>4 <d c' g'>4 |
  % m.46
  <fis c' d' a'>2 <g c' d' g'>2 <a c' d' fis'>4 <g c' d' g'>4 |
  % m.47
  <fis c' d' a'>2 <g c' d' g'>2 <a c' d' fis'>4 <e c' d' a'>4\arpeggio |
  % m.48
  g,,8( g,8 b,8 d8 f!8 b8 f'8) r8 b,,8( c8 f,8 f8) |
  % m.49
  c,,8( c,8 g,8 bes,8 e8 g8 bes8) r8 bes,,8( d8 e,,8 e,8) |
  % m.50
  a,,8( e,8 c8 e8 a,,8 a,8 g,,8 g,8 e8 g8 bes,,8 bes,8) |
  % m.51
  a,,8( a,8 <a, a>8 c8 <g, g>8 c8 fis,8 d8 fis8 d8 fis,8 d8) |
  % m.52
  g,8( d8 g8 b,8 e,8 d8 g,8 c8 g8 c8 f,8 e8) |
  % m.53
  ees,8(\sustainOn ees8 c,8 c8 ees,8 ees8\sustainOff c8\sustainOn ees8 aes8 c'8) dis,,8( dis,8 |
  % m.54
  e,,!8 e,!8 g,8 c8) bes,,8(\sustainOff bes,8 a,,8\sustainOn g,8 b,8 d8) dis,8(\sustainOff dis8 |
  % m.55
  e,!8\sustainOn c8 e8 g8) aes,,8(\sustainOff\sustainOn aes,8 des8 f8 aes8 des'8 aes'8) r8\sustainOff |
  % m.56
  g,,8(\sustainOn g,8 b,!8 d!8 f8 b8 d'8) r8 r4 r4\sustainOff |
  % m.57
  c,8(\sustainOn c8) r4 \clef treble bes'8( bes8) r4 bes'8( bes8) r4\sustainOff \clef bass |
  % m.58
  c,8(\sustainOn c8) r4 \clef treble c''8( c'8) r4 c''8( c'8) r4\sustainOff \clef bass |
  % m.59
  c,8(\sustainOn c8) r4 des'8( des8) r4 des'8( des8) r4 |
  % m.60
  f,,8(\sustainOff\sustainOn f,8) r4 f'8( f8) r4 f'8( f8) r4_\fermata\sustainOff |
  % m.61
  \voiceOne
  s2. r4 c4( b,4 |
  % m.62
  ais,4 b,4 c4~ c4 s4 f4~) |
  % m.63
  f8( e8 <a~ b>8 c8 a8 g8) s2. |
  % m.64
  \oneVoice
  <c, c>2 <e, e>4 <g, g>4 <c c'>4 <e e'>4 \clef treble |
  % m.65
  <g g'>4 <c' c''>4 <e' e''>4 <g' c'' e'' g''>4-.\arpeggio r4 r4 |
  % m.66
  r2. \clef bass <c g c' e'>4-.\arpeggio r4 r4 |
  % m.67
  \voiceTwo
  <c,, c,>2.~ <c,, c,>2. |
}

lhTwo = {
  \global
  \clef bass
  \set tieWaitForNote = ##t

  % m.0
  \partial 4 s4 |

  \repeat volta 2 {
    s1.*14
  }
  \alternative {
    { s1. | }
    { s1. | }
  }

  % m.16 - m.42
  s1.*27
  % m.43
  s1 \voiceTwo e'8~ f'8~ <e' f'>4 |
  % m.44 - m.60
  s1.*17
  % m.61
  \voiceTwo
  <g,, g,>2.~ g,2. |
  % m.62
  g,2 fis,4 g,4 <g,, g,>4 <g,, g,>4 |
  % m.63
  <c,, c,>2 <d,, d,>2 <g,, g,>2 |
  % m.64 - m.67
  s1.*4
}

\score {
  \keepWithTag #'layout
  \new PianoStaff <<
    \set PianoStaff.connectArpeggios = ##t
    \new Staff = "right" <<
      \new NullVoice \timing
      \new Voice = "rhOne" \rhOne
      \new Voice = "rhTwo" \rhTwo
    >>
    \new Staff = "left" <<
      \new Voice = "lhOne" \lhOne
      \new Voice = "lhTwo" \lhTwo
    >>
  >>
  \layout { }
}

\score {
  \keepWithTag #'midi
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" <<
        \new NullVoice \timing
        \new Voice = "rhOne" \rhOne
        \new Voice = "rhTwo" \rhTwo
      >>
      \new Staff = "left" <<
        \new Voice = "lhOne" \lhOne
        \new Voice = "lhTwo" \lhTwo
      >>
    >>
  }
  \midi {
    \tempo 4 = 156
  }
}
