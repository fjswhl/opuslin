\version "2.26.0"

\header {
  title = "La dramatique"
  subtitle = "12 Études brillantes et mélodiques, Op. 105, No. 2"
  composer = "Friedrich Burgmüller (1806-1874)"
  source = "IMSLP (Public Domain)"
  tagline = ##f
}

global = {
  \key c \minor
  \time 4/4
  \tempo "Allegro agitato" 4 = 168
}

rightUpper = {
  \global
  \clef treble

  % Pickup
  \partial 8
  g8-.\p |

  \repeat volta 2 {
    % m. 1
    <<
      {
        \voiceOne
        r8 <ees' g'>8 <ees' g'>8 r8 r2 |
      }
      \new Voice {
        \voiceTwo
        c'4. g8-. c'8-. g8-. c'8-. ees'8-. |
      }
    >>
    \oneVoice
    % m. 2
    <<
      {
        \voiceOne
        r8 <ees' g'>8 <ees' g'>8 r8 r2 |
      }
      \new Voice {
        \voiceTwo
        c'4. g8-. c'8-.\< ees'8-. g'8-. c''8-.\! |
      }
    >>
    \oneVoice
    % m. 3
    <<
      {
        \voiceOne
        g''4.\(\sf\> b'!8\! c''8 g'8 aes'8 fis'8 |
      }
      \new Voice {
        \voiceTwo
        r8 <g' ees''>8 <g' ees''>8 r8 r2 |
      }
    >>
    \oneVoice
    % m. 4
    <<
      {
        \voiceOne
        g'4. fis'8 g'8_\markup { \italic dim. } d'8 e'!8 f'8 |
      }
      \new Voice {
        \voiceTwo
        r8 <b! d'>8 <b d'>8 r8 r2 |
      }
    >>
    \oneVoice
    % m. 5
    <<
      {
        \voiceOne
        r8\) <ees' g'>8 <ees' g'>8 r8 r2 |
      }
      \new Voice {
        \voiceTwo
        c'4.\p g8-. c'8-. g8-. c'8-. ees'8-. |
      }
    >>
    \oneVoice
    % m. 6
    <<
      {
        \voiceOne
        r8 <ees' g'>8 <ees' g'>8 r8 r2 |
      }
      \new Voice {
        \voiceTwo
        c'4. g8-. g'8-.\< c''8-. ees''8-. g''8-.\! |
      }
    >>
    \oneVoice
    % m. 7
    <<
      {
        \voiceOne
        r8 <aes'' c'''>8 <aes'' c'''>8 d'8( bes'8 d'8 <fis' bes'>8 a'!8) |
      }
      \new Voice {
        \voiceTwo
        d''4.\f s8 s8 s8 d'4 |
      }
    >>
    \oneVoice
  }
  \alternative {
    {
      % m. 8
      g'8-. g'8( e'!8 g'8 ees'8 g'8 d'8 g'8) |
    }
    {
      % m. 9
      g'4. g'8(_\markup { \italic espress. } fis'8 g'8 b'8 c''8) |
    }
  }

  % m. 10
  c''4.(\< d''8 ees''8 f''8 g''8 aes''8\! |
  % m. 11
  bes''4.\> aes''8)\! g''8 f''!8 aes''8 g''8 |
  % m. 12
  ges''4.( d''8 c'''8 bes''8 a''!8 aes''8) |
  % m. 13
  g''4 r8 c''8( b'!8 c''8 \acciaccatura f''8 d''8 c''8) |
  % m. 14
  f''4.(\< g''8 aes''8 b''8 c'''8 d'''8\! |
  % m. 15
  c'''4.\> a''!8)\! aes''8 g''8 f''8 e''!8 |
  % m. 16
  f''8(_\markup { \italic "dim. e rit." } e''8 g'''8 e'''8 c'''8 a''8 b''8 a''8) |
  % m. 17
  g''8-.\p_\markup { \italic "a tempo" } <f'' g''>8-. <d'' f'' g''>8-. <f'' g''>8-. <d'' f'' g''>8-. <f'' g''>8-. <d'' f'' g''>8-. <f'' g''>8-. |
  % m. 18
  <d'' f'' g''>8-. <f'' g''>8-. <d'' f'' g''>8-. <f'' g''>8-. <d'' f'' g''>8-. <f'' g''>8-. <d'' f'' g''>8-. <f'' g''>8-. |
  % m. 19
  <g' c'' ees''>4\sf r8 c''8-.\p d''8-. c''8-. g''8-. ees''8-. |
  % m. 20
  g''8-. r8 <ees'' ees'''>8-._\markup { \italic cresc. } r8 <g'' g'''>8-. r8 <c'' c'''>8-. r8 |
  % m. 21
  <c'' ees'' c'''>8-.\f <c'' ees'' c'''>8-. <c'' ees'' c'''>8-. <c'' ees'' c'''>8-. <c'' ees'' c'''>8-. <c'' ees'' c'''>8-. <c'' ees'' c'''>8-. <c'' ees'' c'''>8-. |
  % m. 22
  <c'' ees'' c'''>8-. <c'' ees'' c'''>8-. <c'' ees'' c'''>8-. <c'' ees'' c'''>8-. <c'' ees'' c'''>8-. <c'' ees'' c'''>8-. <c'' ees'' c'''>8-. <c'' ees'' c'''>8-. |
  % m. 23
  <d'' b''! d'''>4^^\sf r8 d''8-. fis''8-. e''8-. fis''8-. a''8-. |
  % m. 24
  d'''8-. r8 <d'' d'''>8-._\markup { \italic dim. } r8 <c'' c'''>8-. r8 <b'! b''!>8-. r8 |
  % m. 25
  <<
    {
      \voiceOne
      bes''4. g''8 fis''4. g''8 |
    }
    \new Voice {
      \voiceTwo
      b'8(\p e''8 d''8) r8 r8 ees''8( d''8) r8 |
    }
  >>
  \oneVoice
  % m. 26
  <<
    {
      \voiceOne
      g''4. g''8 a''!4. g''8 |
    }
    \new Voice {
      \voiceTwo
      r8 ees''8( d''8) r8 r8 ees''8( d''8) r8 |
    }
  >>
  \oneVoice
  % m. 27
  <<
    {
      \voiceOne
      g''4.\> g''8\! fis''4.\p g''8 |
    }
    \new Voice {
      \voiceTwo
      r8 ees''8( d''8) r8 r8 ees''8( d''8) r8 |
    }
  >>
  \oneVoice
  % m. 28
  <<
    {
      \voiceOne
      g''4.\< g''8 aes''4. g''8\! |
    }
    \new Voice {
      \voiceTwo
      r8 ees''8( d''8) r8 r8 ees''8( d''8) r8 |
    }
  >>
  \oneVoice
  % m. 29
  <<
    {
      \voiceOne
      a''4. a''8 bes''4. a''8 |
    }
    \new Voice {
      \voiceTwo
      r8_\markup { \italic cresc. } ees''8( d''8) r8 r8 aes''8( g''8) r8 |
    }
  >>
  \oneVoice
  % m. 30
  <<
    {
      \voiceOne
      b''4.-- b''8-- c'''4.-- b''8-- |
    }
    \new Voice {
      \voiceTwo
      r8 aes''8( g''8) r8 r8 aes''8( g''8) r8 |
    }
  >>
  \oneVoice
  % m. 31
  g'''4\f r8 <g' g''>8-. \ottava #1 <ees'' ees'''>8-.\< <f'' f'''>8-. <g'' g'''>8-. <aes'' aes'''>8-.\! |
  % m. 32
  <b'' b'''>8-.\sf r8 <c''' c''''>8-. r8 <d''' d''''>8-. r8 <fis'' fis'''>4(\> |
  % m. 33
  <g'' g'''>8-.)\! \ottava #0 <c'' ees'' c'''>8-. <c'' ees'' c'''>8-. <c'' ees'' c'''>8-. <c'' ees'' c'''>8-. <c'' ees'' c'''>8-. <c'' ees'' c'''>8-. <c'' ees'' c'''>8-. |
  % m. 34
  <c'' ees'' c'''>8-.\sf <c'' ees'' c'''>8-. <c'' ees'' c'''>8-. <c'' ees'' c'''>8-. <c'' ees'' c'''>8-. <c'' ees'' c'''>8-. <c'' ees'' c'''>8-. <c'' ees'' c'''>8-. |
  % m. 35
  <ees'' g'' bes'' c'''>8-. <ees'' g'' bes'' c'''>8-. <ees'' g'' bes'' c'''>8-. <ees'' g'' bes'' c'''>8-. <d'' a''! c''' d'''>8-. <d'' a'' c''' d'''>8-. <d'' a'' c''' d'''>8-. <d'' a'' c''' d'''>8-. |
  % m. 36
  <ees'' g'' c''' d'''>8-. <ees'' g'' c''' d'''>8-. <ees'' g'' c''' d'''>8-. <ees'' g'' c''' d'''>8-. <b'! d'' f'' g''>8-. <b' d'' f'' g''>8-. <b' d'' f'' g''>8-. <b' d'' f'' g''>8-. |
  % m. 37
  <<
    {
      \voiceOne
      r8 <g'' c'''>8 <g'' c'''>8 r8 r2 |
    }
    \new Voice {
      \voiceTwo
      c''4.\f g8-.\p c'8-. g8-. c'8-. ees'8-. |
    }
  >>
  \oneVoice
  % m. 38
  <<
    {
      \voiceOne
      r8 <ees' g'>8 <ees' g'>8 r8 r2 |
    }
    \new Voice {
      \voiceTwo
      c'4. g8-. c'8-.\< ees'8-. g'8-. c''8-.\! |
    }
  >>
  \oneVoice
  % m. 39
  <<
    {
      \voiceOne
      g''4.\(\sf\> b'!8\! c''8 g'8 aes'8 fis'8 |
    }
    \new Voice {
      \voiceTwo
      r8 <g' ees''>8 <g' ees''>8 r8 r2 |
    }
  >>
  \oneVoice
  % m. 40
  <<
    {
      \voiceOne
      g'4. fis'8 g'8_\markup { \italic dim. } d'8 e'!8 f'8 |
    }
    \new Voice {
      \voiceTwo
      r8 <b! d'>8 <b d'>8 r8 r2 |
    }
  >>
  \oneVoice
  % m. 41
  <<
    {
      \voiceOne
      r8\) <ees' g'>8 <ees' g'>8 r8 r2 |
    }
    \new Voice {
      \voiceTwo
      c'4.\p b!8 c'8 g8 c'8 des'8 |
    }
  >>
  \oneVoice
  \clef bass
  % m. 42
  <<
    {
      \voiceOne
      r8 <aes c'>8 <aes c'>8 r8 r2 |
    }
    \new Voice {
      \voiceTwo
      g4. g8 aes8 f8 g8 aes8 |
    }
  >>
  \oneVoice
  % m. 43
  <<
    {
      \voiceOne
      r8 <g c'>8 <g c'>8 r8 r8 <a! c'>8 <a c'>8 r8 |
    }
    \new Voice {
      \voiceTwo
      g4. g8 g4. g8 |
    }
  >>
  \oneVoice
  % m. 44
  <<
    {
      \voiceOne
      r8 <e c'>8 <e c'>8 r8 r2 |
    }
    \new Voice {
      \voiceTwo
      c4. g8 aes8 fis8 g8 d8 |
    }
  >>
  \oneVoice
  % m. 45
  <<
    {
      \voiceOne
      r8 <e c'>8 <e c'>8 r8 r2 |
    }
    \new Voice {
      \voiceTwo
      c4._\markup { \italic "dim. e rall." } f8 dis8 f8 c8 b,8 |
    }
  >>
  \oneVoice
  % m. 46
  c4 r8 \clef treble <c' c''>8-.\ff_\markup { \italic animato }\< <d' d''>8-. <ees' ees''>8-. <f' f''>8-. <g' g''>8-.\! |
  % m. 47
  <aes' aes''>8-.\sf r8 <fis' c'' ees'' fis''>8-.\sf r8 <g' c'' ees'' g''>8-.\sf r8 <d' f'! g' b'!>8-.\sf r8 |
  % m. 48
  <c' ees' g' c''>4-.\sf r4 r2 |
  \bar "|."
}

left = {
  \global
  \clef bass

  % Pickup
  \partial 8
  g,8-. |

  \repeat volta 2 {
    % m. 1
    c4. g,8-. c8-. g,8-. c8-. ees8-. |
    % m. 2
    c4. g,8-. c8-. ees8-. g8-. c'8-. |
    % m. 3
    ees'4. b!8-. c'8-. g8-. aes8-. fis8-. |
    % m. 4
    g4. fis8-. g8-. d8-. e!8-. f8-. |
    % m. 5
    c4. g,8-. c8-. g,8-. c8-. ees8-. |
    % m. 6
    c4. g,8-. ees8-. g8-. c'8-. ees'8-. |
    % m. 7
    d'4. d8( a8 d8~ <d c'>4) |
  }
  \alternative {
    {
      % m. 8
      <g c'>8-. c'8( b!8 c'8 bes8 c'8 aes8 c'8) |
    }
    {
      % m. 9
      <g c'>8-. g,8-. g,8-. r8 r2 |
    }
  }

  % m. 10
  ees8 \clef treble <<
    { \voiceOne <ees' g'>8 s8 <ees' g'>8 s8 <ees' g'>8 s8 <ees' g'>8 }
    \new Voice { \voiceTwo s8 c'8 s8 g8 s8 c'8 s8 }
  >> \oneVoice \clef bass |
  % m. 11
  d8 \clef treble <<
    { \voiceOne <ees' g'>8 s8 <ees' g'>8 s8 <ees' g'>8 s8 <ees' g'>8 }
    \new Voice { \voiceTwo s8 c'8 s8 d'8 s8 c'8 s8 }
  >> \oneVoice \clef bass |
  % m. 12
  bes,8-. \clef treble <<
    { \voiceOne <ees' g'>8 s8 <ees' g'>8 s8 <ees' g'>8 s8 <ees' g'>8 }
    \new Voice { \voiceTwo s8 aes8 s8 des'8 s8 aes8 s8 }
  >> \oneVoice \clef bass |
  % m. 13
  b,!8-. \clef treble <<
    { \voiceOne <d' f'>8 s8 <d' f'>8 s8 <d' f'>8 s8 <d' f'>8 }
    \new Voice { \voiceTwo s8 g8 s8 f8 s8 g8 s8 }
  >> \oneVoice \clef bass |
  % m. 14
  g8-. \clef treble <<
    { \voiceOne <ees' g'>8 s8 <ees' g'>8 s8 <ees' g'>8 s8 <ees' g'>8 }
    \new Voice { \voiceTwo s8 c'8 s8 g8 s8 c'8 s8 }
  >> \oneVoice \clef bass |
  % m. 15
  d8 \clef treble <<
    { \voiceOne <ees' g'>8 s8 <ees' g'>8 s8 <ees' g'>8 s8 <ees' g'>8 }
    \new Voice { \voiceTwo s8 c'8 s8 d'8 s8 c'8 s8 }
  >> \oneVoice \clef bass |
  % m. 16
  g8-. \clef treble <<
    { \voiceOne <ees' g'>8 s8 <ees' g'>8 s8 <ees' g'>8 s8 <ees' g'>8 }
    \new Voice { \voiceTwo s8 g8 s8 c'8 s8 g8 s8 }
  >> \oneVoice \clef bass |
  % m. 17
  <g, b,! d f>4 r8 g,8-. a,!8-. g,8-. b,!8-. c8-. |
  % m. 18
  d8-. r8 e!8-. r8 f8-. r8 d8-. r8 |
  % m. 19
  <c, c>8 <g c' ees'>8-. <g c' ees'>8-. <g c' ees'>8-. <g c' ees'>8-. <g c' ees'>8-. <g c' ees'>8-. <g c' ees'>8-. |
  % m. 20
  g8-. r8 a!8-. r8 c'8-. r8 g8-. r8 |
  % m. 21
  <c c'>4 r8 c,8-. g,8-. c,8-. ees,8-. g,8-. |
  % m. 22
  c8-. r8 g,8-. r8 ees,8-. r8 c,8-. r8 |
  % m. 23
  fis,8-. <fis a! c' d'>8-. <fis a c' d'>8-. <fis a c' d'>8-. <fis a c' d'>8-. <fis a c' d'>8-. <fis a c' d'>8-. <fis a c' d'>8-. |
  % m. 24
  <fis a! c' d'>8-. <fis a c' d'>8-. <fis a c' d'>8-. <fis a c' d'>8-. <fis a c' d'>8-. <fis a c' d'>8-. <fis a c' d'>8-. <fis a c' d'>8-. |
  % m. 25
  <g c' ees'>4. <g c' ees'>8 <g b! d'>4. <g b d'>8 |
  % m. 26
  <c' ees'>4. <c' ees'>8 <fis! c' d'>4. <fis c' d'>8 |
  % m. 27
  <g c' ees'>4. <g c' ees'>8 <g b! d'>4. <g b d'>8 |
  % m. 28
  <g c' ees'>4. <g c' ees'>8 <fis! c' d'>4. <fis c' d'>8 |
  % m. 29
  <g c' ees'>4. <g c' ees'>8 <f! b! d'>4. <f b d'>8 |
  % m. 30
  <g c' ees'>4. <g c' ees'>8 <f! b! d'>4. <f b d'>8 |
  % m. 31
  <c, c>8-. <ees g c'>8-. <ees g c'>8-. <ees g c'>8-. <ees g c'>8-. <ees g c'>8-. <ees g c'>8-. <ees g c'>8-. |
  % m. 32
  <g c' ees'>8-. <g c' ees'>8-. <g c' ees'>8-. <g c' ees'>8-. <g c' ees'>8-. <g c' ees'>8-. <g c' ees'>8-. <g c' ees'>8-. |
  % m. 33
  <g c' ees'>4 r8 <c, c>8-. <d, d>8-. <ees, ees>8-. <f, f>8-. <g, g>8-. |
  % m. 34
  <g, g>8-. r8 <c c'>8-. r8 <g g'>8-. r8 <g, g>8-. r8 |
  % m. 35
  <g, g>2-> <fis, fis>2-> |
  % m. 36
  <g, g>2-> <g,, g,>2-> |
  % m. 37
  <c, c>4. g,8-. c8-. g,8-. c8-. ees8-. |
  % m. 38
  c4. g,8-. c8-. ees8-. g8-. c'8-. |
  % m. 39
  ees'4. b!8-. c'8-. g8-. aes8-. fis8-. |
  % m. 40
  g4. fis8-. g8-. d8-. e!8-. f8-. |
  % m. 41
  c4. b,!8 c8 g,8 c8 des8 |
  % m. 42
  g,4. g,8 aes,8 f,8 g,8 aes,8 |
  % m. 43
  g,4. g,8 g,4. g,8 |
  % m. 44
  c,4. g,8 aes,8 fis,8 g,8 d,8 |
  % m. 45
  c,4. g,8 aes,8 fis,8 g,8 c,8 |
  % m. 46
  c,4 r8 <c, c>8-. <d, d>8-. <ees, ees>8-. <f, f>8-. <g, g>8-. |
  % m. 47
  <aes, aes>8-. r8 <aes, aes>8-. r8 <g, g>8-. r8 <g,, g,>8-. r8 |
  % m. 48
  <c, c>4-. r4 r2 |
  \bar "|."
}

\score {
  \new PianoStaff <<
    \new Staff = "right" \rightUpper
    \new Staff = "left" \left
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" \rightUpper
      \new Staff = "left" \left
    >>
  }
  \midi {
    \tempo 4 = 168
  }
}
