\version "2.26.0"

\header {
  title = "Feu follet"
  subtitle = "12 Études brillantes et mélodiques, Op. 105, No. 7"
  composer = "Friedrich Burgmüller (1806-1874)"
  source = "IMSLP Public Domain scan (imslp-tudes-op105-burgmller-friedrich)"
  tagline = ##f
}

global = {
  \time 2/4
  \key d \minor
  \tempo "Allegro vivo" 4 = 184
}

% Repeated leggiero 8-bar theme (mm. 9-16, mm. 39-46, mm. 106-113)
themeRH = {
  % m. 9
  \acciaccatura g''8 a''8-. d''8-. \acciaccatura c'''8 d'''8-. f''8-. |
  % m. 10
  \acciaccatura d'''8 f'''8-. a''8-. \ottava #1 \acciaccatura g'''8 a'''8-. d'''8-. |
  % m. 11
  \acciaccatura bes'''8 c''''8-. e'''8-. \acciaccatura bes'''8 c''''8-. e'''8-. |
  % m. 12
  \acciaccatura g'''8 a'''8-. d'''8-. \acciaccatura f'''8 g'''8-. a''8-. \ottava #0 |
  % m. 13
  r8 <a' a''>8-. <b' a''>8-. <cis'' a''>8-. |
  % m. 14
  <d'' a''>8-.^\markup { \italic "poco rit." } <e'' a''>8-. <f'' a''>8-. r16 <g'' a''>16-. |
  % m. 15
  <f'' a''>8-.^\markup { \italic "a tempo" } <e'' a''>8-. <f'' a''>8-. <e'' a''>8-. |
  % m. 16
  d''8.( e''32 f''32) a''8-. r8 |
}

themeLH = {
  % m. 9
  f8 r8 <a d' f'>8 r8 |
  % m. 10
  f8 r8 <a d' f'>8 r8 |
  % m. 11
  g8 r8 <bes d' g'>8 r8 |
  % m. 12
  d8 r8 <a d' f'>8 r8 |
  % m. 13
  a,8 r8 <a e' g'>8 r8 |
  % m. 14
  d8 r8 <a d' f'>8 r8 |
  % m. 15
  a,8 r8 <a cis' g'>8 r8 |
  % m. 16
  d8 r8 <a d' f'>8 r8 |
}

% Repeated 19-bar chromatic passage (mm. 47-65 and mm. 114-132)
cadenzaRH = {
  % m. 47
  \acciaccatura g''8 a''8-. d''8-. \acciaccatura c'''8 d'''8-. f''8-. |
  % m. 48
  \acciaccatura d'''8 f'''8-. a''8-. \ottava #1 \acciaccatura g'''8 a'''8-. d'''8-. |
  % m. 49
  \acciaccatura bes'''8 c''''8-. e'''8-. \acciaccatura bes'''8 c''''8-. e'''8-. |
  % m. 50
  \acciaccatura g'''8 a'''8-. d'''8-. \acciaccatura f'''8 g'''8-. d'''8-. |
  % m. 51
  \acciaccatura f'''8 g'''8-. d'''8-. \acciaccatura e'''8 fis'''8-. d'''8-. |
  % m. 52
  \acciaccatura g'''8 a'''8-. d'''8-. \grace { e'''16 f'''16 } f'''8-. d'''8-. |
  % m. 53
  \acciaccatura f'''8 g'''8-. cis'''8-. \acciaccatura eis'''8 fis'''8-. cis'''8-. \ottava #0 |
  % m. 54
  d''8-. a''8-. g''8-. fis''8-. |
  % m. 55
  a''8-. d''8-. f''8-. cis''8-. |
  % m. 56
  d''8-. a'8-. bes'8-. gis'8-. |
  % m. 57
  <d' f'>8-. <c' e'>8-. <b d'>8-. <gis b>8-. |
  % m. 58
  <gis b>8-. d'8-. ees'8-. cis'8-. |
  % m. 59
  d'8-. a8-. bes8-. gis8-. \clef bass |
  % m. 60
  d'8-. a8-. bes8-. gis8-. |
  % m. 61
  <a c'>8-. <g b>8-. <f a>8-. <e gis>8-. |
  % m. 62
  <f a>8-. <e gis>8-. <f a>8-. <g b>8-. |
  % m. 63
  <a c'>8-. <g b>8-. <f a>8-. <e gis>8-. |
  % m. 64
  <f a>8-. <e gis>8-. <f a>8-. <g b>8-. |
  % m. 65
  <a c'>8-. <g b>8-. <f a>8-. <e gis>8-. |
}

cadenzaLH = {
  % m. 47
  f8 r8 <a d' f'>8 r8 |
  % m. 48
  f8 r8 <a d' f'>8 r8 |
  % m. 49
  f8 r8 <gis d' f'>8 r8 |
  % m. 50
  a8 r8 <a d' f'>8 r8 |
  % m. 51
  <f b d'>4 <e bes d'>4 |
  % m. 52
  <d a d'>2 |
  % m. 53
  <a, a>4 <a, a>4 |
  % m. 54
  <d f a>8-. a'8-. bes'8-. gis'8-. |
  % m. 55
  f'8-. d'8-. e'8-. cis'8-. |
  % m. 56
  f8-. d8-. ees8-. cis8-. |
  % m. 57
  a,8 r8 d,8 r8 |
  % m. 58
  a,8-. d8-. ees8-. cis8-. |
  % m. 59
  d8-. a,8-. bes,8-. gis,8-. |
  % m. 60
  a,8-. d,8-. ees,8-. cis,8-. |
  % m. 61
  a,8 r8 d,8 r8 |
  % m. 62
  e,8 r8 a,8 r8 |
  % m. 63
  d,8 r8 a,8 r8 |
  % m. 64
  e,8 r8 a,8 r8 |
  % m. 65
  d,8 r8 a,8 r8 |
}

right = {
  \global
  \clef treble

  % m. 1-4 (Intro)
  r4 \acciaccatura cis'8 e'8-. a8-. |
  r4 \acciaccatura d'8 f'8-. a8-. |
  r4 \acciaccatura dis'8 fis'8-. a8-. |
  r4 \acciaccatura e'8 g'8-. a8-. |
  % m. 5
  r8 <a a'>8-. <b b'>8-. <cis' cis''>8-. |
  % m. 6
  <d' d''>8-. <e' e''>8-. <f' f''>8-. <g' g''>8-. |
  % m. 7
  <a' a''>8-. r8 <d' e' gis'>8-. r8 |
  % m. 8
  <d' f' a'>8-. r8 r4 |

  % m. 9-16 (Theme A, repeated)
  \repeat volta 2 {
    \themeRH
  }
  \bar ":|.|:"

  % m. 17
  \ottava #1 \acciaccatura g'''8 a'''8-. d'''8-. \acciaccatura e'''8 f'''8-. a''8-. \ottava #0 |
  % m. 18
  \acciaccatura d'''8 f'''8-. a''8-. \acciaccatura g''8 a''8-. f''8-. |
  % m. 19
  \acciaccatura d'''8 f'''8-. a''8-. \acciaccatura g''8 a''8-. f''8-. |
  % m. 20
  \acciaccatura d'''8 f'''8-. a''8-. \acciaccatura g''8 a''8-. d''8-. |
  % m. 21
  r8 <c'' c'''>8-. <d'' c'''>8-. <e'' c'''>8-. |
  % m. 22
  <f'' c'''>8-.^\markup { \italic "poco rit." } <g'' c'''>8-. <a'' c'''>8-. r16 <bes'' c'''>16-. |
  % m. 23
  <a'' c'''>8-.^\markup { \italic "a tempo" } <g'' c'''>8-. <a'' c'''>8-. <g'' c'''>8-. |
  % m. 24
  f''8.( g''32 a''32) f'''8-. r8 |
  % m. 25
  \ottava #1 \acciaccatura b'''8 c''''8-. f'''8-. \acciaccatura g'''8 a'''8-. d'''8-. \ottava #0 |
  % m. 26
  \acciaccatura d'''8 f'''8-. a''8-. \acciaccatura b''8 c'''8-. a''8-. |
  % m. 27
  \acciaccatura c'''8 d'''8-. f''8-. \acciaccatura g''8 a''8-. f''8-. |
  % m. 28
  \acciaccatura c'''8 d'''8-. f''8-. \acciaccatura g''8 a''8-. d''8-. |
  % m. 29
  cis''8-. <a' a''>8-. <b' a''>8-. <cis'' a''>8-. |
  % m. 30
  <d'' a''>8-. <e'' a''>8-. <f'' a''>4-^ |
  % m. 31-32
  << { \voiceOne a''8( g''8 f''8 g''8 | <b' f'' a''>2)\arpeggio } \new Voice { \voiceTwo d''2 | s2 } >> \oneVoice |
  % m. 33-34
  << { \voiceOne a''8( g''8 f''8 g''8 | <b' f'' a''>2)\arpeggio } \new Voice { \voiceTwo d''2 | s2 } >> \oneVoice |
  % m. 35
  a''8-. g''8-. d''8-. e''8-. |
  % m. 36
  \acciaccatura g''8 f''8-. e''8-. d''8-. c''8-. |
  % m. 37
  cis''8-. b'8-. a'8-. e''8( |
  % m. 38
  e''4)^\markup { \italic "a tempo" } r4 |

  % m. 39-46 (Theme A returns)
  \themeRH

  % m. 47-65 (Chromatic cadenza)
  \cadenzaRH

  % m. 66 (D major transition)
  \bar "||"
  \key d \major
  a4^\markup { \italic "a tempo" } r4 |
  % m. 67
  R2 |
  % m. 68
  R2 |
  % m. 69
  R2 \clef treble |

  % m. 70-85 (Cantabile, D major, repeated)
  \repeat volta 2 {
    % m. 70
    <fis' fis''>2^\markup { \bold "Cantabile" } |
    % m. 71
    <fis' fis''>4( <g' g''>4 |
    % m. 72
    <fis' fis''>4 <e' e''>4 |
    % m. 73
    <d' d''>4 <e' e''>4 |
    % m. 74
    <fis' fis''>4) <g' g''>4( |
    % m. 75
    <a' a''>4 <b' b''>4) |
    % m. 76
    <b' b''>4( <e' e''>4) |
    % m. 77
    <fis' d''>8( a'8 \acciaccatura cis''8 b'8 a'8 |
    % m. 78
    <fis' fis''>2) |
    % m. 79
    <fis' fis''>4( <g' g''>4 |
    % m. 80
    <a' a''>4 <d'' d'''>4 |
    % m. 81
    <cis'' cis'''>4 <b' b''>4 |
    % m. 82
    <a' a''>4 <fis' fis''>4) |
    % m. 83
    fis''4( e''4 |
  }
  \alternative {
    {
      % m. 84 (1st ending)
      d''8)( b'8 ais'8 b'8 |
      % m. 85
      \acciaccatura cis''8 d''8 b'8 e''8 g''8) |
    }
    {
      % m. 86 (2nd ending)
      fis''4 \acciaccatura e''8 g''8-. c''8-. |
    }
  }
  % m. 87
  r4 \acciaccatura gis''8 a''8-. f''8-. |
  % m. 88
  f'''8-. d'''8-. b''8-. gis''8-. |
  % m. 89
  f''8-. d''8-. b'8-. gis'8-. |
  % m. 90
  b'4 \acciaccatura c''8 d''8-. gis'8-. |
  % m. 91
  r4 \ottava #1 \acciaccatura f'''8 g'''8-. b''8-. |
  % m. 92
  cis''''8-. bes'''8-. g'''8-. e'''8-. |
  % m. 93
  c''''8-. bes'''8-. g'''8-. e'''8-. \ottava #0 |
  % m. 94
  b'4-> \acciaccatura cis''8 d''8-. gis'8-. |
  % m. 95
  r4 \acciaccatura f'''8 g'''8-. d'''8-. |
  % m. 96
  r4 \acciaccatura dis''8 e''8-. b'8-. |
  % m. 97
  r4 \acciaccatura f'''8 g'''8-. d'''8-. |
  % m. 98
  \acciaccatura f'''8 g'''8-. d'''8-. \acciaccatura e'''8 f'''8-. a''8-. |
  % m. 99
  \acciaccatura d'''8 f'''8-. a''8-. \acciaccatura c'''8 d'''8-. f''8-. |
  % m. 100
  \acciaccatura b''8 d'''8-. f''8-. \acciaccatura a''8 b''8-. d''8-. |
  % m. 101
  \acciaccatura f''8 a''8-. d''8-. \acciaccatura e''8 f''8-. a'8-. |
  % m. 102
  \acciaccatura d''8 e''8-. a'8-. f''8-. a'8-. |
  % m. 103
  \acciaccatura d''8 e''8-. a'8-. f''8-. a'8-. |
  % m. 104
  \acciaccatura d''8 e''8-. a'8-. f''8-. a'8-. |
  % m. 105
  \acciaccatura d''8 e''8-. a'8-. f''8-. a'8-. |

  % m. 106-113 (Return to D minor, Theme A)
  \bar "||"
  \key d \minor
  \acciaccatura g''8 a''8-.^\markup { \italic "a tempo" } d''8-. \acciaccatura c'''8 d'''8-. f''8-. |
  % m. 107
  \acciaccatura d'''8 f'''8-. a''8-. \ottava #1 \acciaccatura g'''8 a'''8-. d'''8-. |
  % m. 108
  \acciaccatura bes'''8 c''''8-. e'''8-. \acciaccatura bes'''8 c''''8-. e'''8-. |
  % m. 109
  \acciaccatura g'''8 a'''8-. d'''8-. \acciaccatura f'''8 g'''8-. a''8-. \ottava #0 |
  % m. 110
  r8 <a' a''>8-. <b' a''>8-. <cis'' a''>8-. |
  % m. 111
  <d'' a''>8-.^\markup { \italic "poco rit." } <e'' a''>8-. <f'' a''>8-. r16 <g'' a''>16-. |
  % m. 112
  <f'' a''>8-.^\markup { \italic "a tempo" } <e'' a''>8-. <f'' a''>8-. <e'' a''>8-. |
  % m. 113
  d''8.( e''32 f''32) a''8-. r8 |

  % m. 114-132 (Cadenza repeat)
  \cadenzaRH

  % m. 133-139 (Coda)
  d8-.^\markup { \italic "a tempo" } <d g bes>8-. <d g bes>8-. <d f a>8-. |
  % m. 134
  <d f a>8-. <d g bes>8-. <d g bes>8-. <d f a>8-. |
  % m. 135
  <d f a>8-. <d g bes>8-. <d g bes>8-. <d f a>8-. |
  % m. 136
  <d f a>8-. <d g bes>8-. <d g bes>8-. <d f a>8-. |
  % m. 137
  <d f a>4 r4 \clef treble |
  % m. 138
  \acciaccatura g''8 a''8-. d''8-. r4 |
  % m. 139
  <f'' a'' d''' f'''>4-. r4 \bar "|."
}

left = {
  \global
  \clef bass

  % m. 1-4 (Intro)
  a,8-. a,,8-. r4 |
  a,8-. a,,8-. r4 |
  a,8-. a,,8-. r4 |
  a,8-. a,,8-. r4 |
  % m. 5
  <a,, a,>4-^ <b,, b,>8-. <cis, cis>8-. |
  % m. 6
  <d, d>8-. <e, e>8-. <f, f>8-. <g, g>8-. |
  % m. 7
  <a, a>8-. r8 <a,, a,>8-. r8 |
  % m. 8
  <d, d>8-. r8 <d f a d'>8-. r8 |

  % m. 9-16 (Theme A)
  \repeat volta 2 {
    \themeLH
  }
  \bar ":|.|:"

  % m. 17
  <d, d>8 r8 <f a d'>8 r8 |
  % m. 18
  f8 r8 <a d' f'>8 r8 |
  % m. 19
  d8 r8 <f a d'>8 r8 |
  % m. 20
  f8 r8 <a d' f'>8 r8 |
  % m. 21
  c8 r8 <bes c' e'>8 r8 |
  % m. 22
  f8 r8 <a c' f'>8 r8 |
  % m. 23
  c8 r8 <bes c' e'>8 r8 |
  % m. 24
  f8 r8 <a c' f'>8 r8 |
  % m. 25
  <f, f>8 r8 <a c' f'>8 r8 |
  % m. 26
  f8 r8 <a c' f'>8 r8 |
  % m. 27
  d8 r8 <a d' f'>8 r8 |
  % m. 28
  f8 r8 <a c' f'>8 r8 |
  % m. 29
  e8 r8 <a e' g'>8 r8 |
  % m. 30
  d8 r8 <f a d'>8 r8 |
  % m. 31
  d8 r8 <a d' f'>8 r8 |
  % m. 32
  a,,8 r8 <a d' f'>8 r8 |
  % m. 33
  d8 r8 <a d' f'>8 r8 |
  % m. 34
  a,,8 r8 <a d' f'>8 r8 |
  % m. 35
  f8 r8 <a d' f'>8 r8 |
  % m. 36
  g8 r8 <bes d' g'>8 r8 |
  % m. 37
  e8 r8 <a cis' e'>8 r8 |
  % m. 38
  d8 r8 <a d' f'>8 r8 |

  % m. 39-46 (Theme A returns)
  \themeLH

  % m. 47-65 (Chromatic cadenza)
  \cadenzaLH

  % m. 66 (D major transition)
  \bar "||"
  \key d \major
  d,8(\sustainOn a,8 d8 fis8 |
  % m. 67
  d'8 a8 fis8 d8)\sustainOff |
  % m. 68
  e,8(\sustainOn a,8 e8 g8 |
  % m. 69
  cis'8 a8 g8 e8)\sustainOff |

  % m. 70-85 (Cantabile, D major, repeated)
  \repeat volta 2 {
    % m. 70
    d,8(\sustainOn a,8 d8 fis8)\sustainOff |
    % m. 71
    << { \voiceOne a4 b4 } \new Voice { \voiceTwo g8_\markup { \italic "legato" } g8 g8 g8 } >> |
    % m. 72
    << { \voiceOne a4 b4 } \new Voice { \voiceTwo g8 g8 g8 g8 } >> |
    % m. 73
    << { \voiceOne a4 b4 } \new Voice { \voiceTwo g8 g8 g8 g8 } >> |
    % m. 74
    << { \voiceOne a4 b4 } \new Voice { \voiceTwo g8 g8 g8 g8 } >> |
    % m. 75
    << { \voiceOne fis'4 g'4 } \new Voice { \voiceTwo a8 a8 a8 a8 } >> |
    % m. 76
    << { \voiceOne g'4 b4 } \new Voice { \voiceTwo a8 a8 a8 a8 } >> |
    % m. 77
    \oneVoice d'8 r8 r4 |
    % m. 78
    d,8(\sustainOn a,8 d8 fis8)\sustainOff \clef treble |
    % m. 79
    d'8 a8 d'8 a8 |
    % m. 80
    fis'8 a8 g'8 a8 |
    % m. 81
    g'8 a8 fis'8 a8 |
    % m. 82
    fis'8 a8 e'8 a8 |
    % m. 83
    fis'8 a8 e'8 a8 |
  }
  \alternative {
    {
      % m. 84 (1st ending)
      <d' fis'>4 r4 |
      % m. 85
      R2 |
    }
    {
      % m. 86 (2nd ending)
      <a c' f'>8-. <a c' f'>8-. r4 |
    }
  }
  % m. 87
  <a c' f'>8-. <a c' f'>8-. r4 |
  % m. 88
  <a c' f'>8-.\sustainOn <a c' f'>8-. <a c' f'>8-. <a c' f'>8-. |
  % m. 89
  <a c' f'>8-. <a c' f'>8-. <a c' f'>8-. <a c' f'>8-.\sustainOff |
  % m. 90
  <bes cis' g'>8-. <bes cis' g'>8-. r4 |
  % m. 91
  <bes cis' g'>8-. <bes cis' g'>8-. r4 |
  % m. 92
  <bes cis' g'>8-.\sustainOn <bes cis' g'>8-. <bes cis' g'>8-. <bes cis' g'>8-. |
  % m. 93
  <bes cis' g'>8-. <bes cis' g'>8-. <bes cis' g'>8-. <bes cis' g'>8-.\sustainOff |
  % m. 94
  <b d' gis'>8-. <b d' gis'>8-. r4 |
  % m. 95
  <cis' e' a'>8-. <cis' e' a'>8-. r4 |
  % m. 96
  <bes d' g'>8-. <bes d' g'>8-. r4 |
  % m. 97
  <bes d' g'>8-. <bes d' g'>8-. r4 \clef bass |
  % m. 98
  <a, a>8-.\sustainOn r8 \clef treble <f a c' f'>4~ |
  % m. 99
  <f a c' f'>4 <f a c' f'>4\sustainOff \clef bass |
  % m. 100
  <a, a>8-.\sustainOn r8 <a d' f'>4-^~ |
  % m. 101
  <a d' f'>4 <a d' f'>4\sustainOff |
  % m. 102
  <a, a>8-.\sustainOn r8 <a d' e'>4-^~ |
  % m. 103
  <a d' e'>4 <a d' e'>4\sustainOff |
  % m. 104
  <a, a>8-.\sustainOn r8 <a c' e'>4-^~ |
  % m. 105
  <a c' e'>4 <a c' e'>4\sustainOff |

  % m. 106-113 (Return to D minor, Theme A)
  \bar "||"
  \key d \minor
  f8 r8 <a d' f'>8 r8 |
  % m. 107
  f8 r8 <a d' f'>8 r8 |
  % m. 108
  g8 r8 <bes d' g'>8 r8 |
  % m. 109
  d8 r8 <a d' f'>8 r8 |
  % m. 110
  a,8 r8 <a e' g'>8 r8 |
  % m. 111
  d8 r8 <a d' f'>8 r8 |
  % m. 112
  a,8 r8 <a cis' g'>8 r8 |
  % m. 113
  d8 r8 <a d' f'>8 r8 |

  % m. 114-132 (Cadenza repeat)
  \cadenzaLH

  % m. 133-139 (Coda)
  d,8-. g,8-. g,8-. d,8-. |
  % m. 134
  d,8-. g,8-. g,8-. d,8-. |
  % m. 135
  d,8-. g,8-. g,8-. d,8-. |
  % m. 136
  d,8-. g,8-. g,8-. d,8-. |
  % m. 137
  d,4 r4 \clef treble |
  % m. 138
  <d' f' a'>8-. <d' f' a'>8-. r4 \clef bass |
  % m. 139
  <d, a, d>4-. r4 \bar "|."
}

dynamics = {
  % m. 1-4
  s2\p | s2 | s2^\markup { \italic "cresc." } | s2 |
  % m. 5-8
  s2\f | s2^\markup { \italic "cresc." } | s2 | s4 s4\p |
  % m. 9-16
  \repeat volta 2 {
    s2^\markup { \dynamic p \italic "leggiero" } | s2*3 |
    s8\f s8\> s4\! | s2^\markup { \italic "dim." } |
    s2\p | s2 |
  }
  % m. 17-24
  s2\mf | s2*3 |
  s8\f s8\> s4\! | s2^\markup { \italic "dim." } |
  s2\p | s2 |
  % m. 25-30
  s2 | s2*3 |
  s2^\markup { \italic "cresc." } | s2 |
  % m. 31-38
  s2\sf\> | s2\p | s2\sf\> | s2\p |
  s2 | s2^\markup { \italic "dim. e poco rit." } | s2 | s2\p |
  % m. 39-46
  s2^\markup { \dynamic p \italic "legg." } | s2*3 |
  s8\f s8\> s4\! | s2^\markup { \italic "dim." } |
  s2\p | s2 |
  % m. 47-65
  s2*4 |
  s2^\markup { \italic "cresc." } | s2*2 |
  s8 s4.\f | s2^\markup { \italic "dim." } | s2 |
  s2\p | s2\f | s2^\markup { \italic "dim." } | s2 |
  s2\p | s2*2 | s2^\markup { \italic "dim. e poco rit." } | s2 |
  % m. 66-69
  s2\p | s2*3 |
  % m. 70-85
  \repeat volta 2 {
    s2\p | s2*3 |
    s4\< s4\! | s4\> s4\! | s4\> s4\! | s2 |
    s2 | s4\< s4\! | s8\< s8\sf s4\> | s2 | s4 s4\! |
    s2^\markup { \italic "dim." } |
  }
  \alternative {
    { s2 | s2^\markup { \italic "poco rit." } | }
    { s2\p | }
  }
  % m. 87-105
  s2 | s2\sf\> | s2 | s2\p |
  s2 | s2\sf\> | s2 | s2 |
  s2^\markup { \italic "cresc. e accelerando" } | s2*2 |
  s2\f | s2*5 | s2^\markup { \italic "poco rit." } | s2 |
  % m. 106-113
  s2^\markup { \dynamic p \italic "legg." } | s2*3 |
  s8\f s8\> s4\! | s2^\markup { \italic "dim." } |
  s2\p | s2 |
  % m. 114-132
  s2*4 |
  s2^\markup { \italic "cresc." } | s2*2 |
  s8 s4.\f | s2^\markup { \italic "dim." } | s2 |
  s2\p | s2\f | s2^\markup { \italic "dim." } | s2 |
  s2\p | s2*2 | s2^\markup { \italic "dim. e poco rit." } | s2 |
  % m. 133-139
  s2\pp | s2^\markup { \italic "dim." } | s2*3 | s2\p | s2\sf |
}

\score {
  \new PianoStaff <<
    \new Staff = "right" \right
    \new Dynamics \dynamics
    \new Staff = "left" \left
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" \right
      \new Staff = "left" \left
    >>
  }
  \midi {
    \tempo 4 = 184
  }
}
