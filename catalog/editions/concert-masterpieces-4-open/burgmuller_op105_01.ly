\version "2.26.0"

\header {
  title = "Chant du printemps"
  subtitle = "12 Études brillantes et mélodiques, Op. 105, No. 1"
  composer = "Friedrich Burgmüller (1806-1874)"
  source = "IMSLP (Public Domain)"
  tagline = ##f
}

global = {
  \key c \major
  \time 6/8
  \tempo "Allegretto" 4. = 76
}

rightUpper = {
  \global
  \clef treble

  % Pickup
  \partial 4
  e'8(\p_\markup { \italic dolce } f'8 |

  \repeat volta 2 {
    % m. 1
    g'16-^ c'' e'' g'' c''' e''' g'''8-.) d''8(\> b'8\! |
    % m. 2
    g'16-^ c'' e'' g'' c''' e''' g'''8-.) c''8( a'8 |
    % m. 3
    g'16-^ c'' f'' a'' c''' f''' a'''8-.) a'8( b'8 |
    % m. 4
    d''16-^_\markup { \italic cresc. } f'' aes'' b''! d''' f''' aes'''8-.) b'8( c''8 |
    % m. 5
    e''16-^ g'' c''' \ottava #1 e''' g''' c'''' e''''8-.) \ottava #0 d''8( c''8 |
    % m. 6
    e''16\f a'' c''' \ottava #1 e''' a''' c'''' e''''8-.) \ottava #0 c''8(_\markup { \italic dim. } a'8 |
    % m. 7
    a'16-^\p d'' fis'' a'' d''' fis''' a'''8-.) a'8(\> dis'8\! |
    % m. 8
    g'16-^ b' d'' g'' b'' d''' g'''8-.) \acciaccatura a'8 g'8( f'8 |
    % m. 9
    g'16-^ c'' e'' g'' c''' e''' g'''8-.) d''8(\> b'8\! |
    % m. 10
    g'16-^ c'' e'' g'' c''' e''' g'''8-.) c''8( a'8 |
    % m. 11
    g'16-^ c'' f'' a'' c''' f''' a'''8-.) a'8( b'8 |
    % m. 12
    d''16-^_\markup { \italic cresc. } f'' aes'' b''! d''' f''' aes'''8-.) b'8( c''8 |
    % m. 13
    e''16-^\f g'' c''' \ottava #1 e''' g''' c'''' e''''8-.) \ottava #0 d''8( c''8 |
    % m. 14
    c''16-^ f'' a'' c''' f''' a''' c''''8-.) a'8(_\markup { \italic dim. } f'8 |
    % m. 15
    d'16-^\p g' b' d'' g'' b'' d'''8-.) f'8(\> e'8\! |
    % m. 16
    c'16^^\p e' g' c'' e'' g'' c'''8-.) g'8( c''8) |
  }

  \repeat volta 2 {
    % m. 17
    <<
      {
        \voiceOne
        e''4.~ e''8 e''8( d''8) |
      }
      \new Voice {
        \voiceTwo
        r8_\markup { \italic cresc. } <e' g'>8 <e' g'>8 <e' g'>8 r8 r8 |
      }
    >>
    \oneVoice
    % m. 18
    <<
      {
        \voiceOne
        d''4.( cis''8 d''8 dis''8 |
      }
      \new Voice {
        \voiceTwo
        r8 <e' a'>8 <e' a'>8 <e' a'>8 r8 r8 |
      }
    >>
    \oneVoice
    % m. 19
    <<
      {
        \voiceOne
        e''4.~) e''8 e''8( d''8) |
      }
      \new Voice {
        \voiceTwo
        r8 <e' g'>8 <e' g'>8 <e' g'>8 r8 r8 |
      }
    >>
    \oneVoice
    % m. 20
    <<
      {
        \voiceOne
        d''4.( cis''8 d''8 dis''8 |
      }
      \new Voice {
        \voiceTwo
        r8 <fis' b'>8 <fis' b'>8 <fis' b'>8 r8 r8 |
      }
    >>
    \oneVoice
    % m. 21
    <<
      {
        \voiceOne
        g''4.~)_\markup { \italic agitato } g''8 fis''8( e''8 |
      }
      \new Voice {
        \voiceTwo
        r8\mf <g' c''>8 <g' c''>8 <g' c''>8 r8 r8 |
      }
    >>
    \oneVoice
    % m. 22
    <<
      {
        \voiceOne
        e''4.~) e''8 dis''8(\< e''8\! |
      }
      \new Voice {
        \voiceTwo
        r8 <a' c''>8 <a' c''>8 <a' c''>8 r8 r8 |
      }
    >>
    \oneVoice
    % m. 23
    <<
      {
        \voiceOne
        g''4.~)\> g''8\! fis''8( f''8 |
      }
      \new Voice {
        \voiceTwo
        r8 <g' b'>8 <g' b'>8 <g' b'>8 r8 r8 |
      }
    >>
    \oneVoice
    % m. 24
    <<
      {
        \voiceOne
        e''4.~) e''8 dis''8(\< e''8\! |
      }
      \new Voice {
        \voiceTwo
        r8 <a' c''>8 <a' c''>8 <a' c''>8 r8 r8 |
      }
    >>
    \oneVoice
    % m. 25
    <<
      {
        \voiceOne
        g''4.~)\> g''8\! <g' g''>8(\< <g' g''>8\! |
      }
      \new Voice {
        \voiceTwo
        r8 <g' b'>8 <g' b'>8 <g' b'>8 r8 r8 |
      }
    >>
    \oneVoice
    % m. 26
    <<
      {
        \voiceOne
        r8 <cis'' e''>8 <cis'' e''>8 <e' a' cis'' e''>8 <a' a''>8\> <d' d''>8\! |
      }
      \new Voice {
        \voiceTwo
        <e' e''>4.\f~ <e' e''>8 s8 s8 |
      }
    >>
    \oneVoice
    % m. 27
    <<
      {
        \voiceOne
        r8 <a' d''>8 <a' d''>8 <f' a' d'' f''>8 <e' e''>8\< <f' f''>8\! |
      }
      \new Voice {
        \voiceTwo
        <f' f''>4.~ <f' f''>8 s8 s8 |
      }
    >>
    \oneVoice
    % m. 28
    <g' g''>8^^)\sf\> <f' f''>8^^ <e' e''>8^^\! <d' d''>8^^_\markup { \italic rit. } <b b'>8^^ <e' e''>8^^ |
    % m. 29
    <g' g''>16^^(\f_\markup { \italic "a tempo" } c'' e'' g'' c''' e''' g'''8-.) <d'' d'''>8-.(\> <b' b''>8-.)\! |
    % m. 30
    <g' g''>16^^( c'' e'' g'' c''' e''' g'''8-.) <c'' c'''>8-.( <a' a''>8-.) |
    % m. 31
    <g' g''>16^^( c'' f'' a'' c''' f''' a'''8-.) <a' a''>8-.( <b' b''>8-.) |
    % m. 32
    <d'' d'''>16^^(_\markup { \italic cresc. } f'' aes'' b''! d''' f''' aes'''8-.) <b' b''>8-.( <c'' c'''>8-.) |
    % m. 33
    <e'' e'''>16^^(\sf g'' c''' \ottava #1 e''' g''' c'''' e''''8-.) \ottava #0 <d'' d'''>8-.( <c'' c'''>8-.) |
    % m. 34
    <c'' c'''>16^^(\sf f'' a'' c''' f''' a''' c''''8-.) <a' a''>8-.( <f' f''>8-.) |
    % m. 35
    <d' d''>16^^( g' b' d'' g'' b'' d'''8-.) <f' f''>8-.(\> <e' e''>8-.)\! |
  }
  \alternative {
    {
      % m. 36
      <c' c''>16^^( e' g' c'' e'' g'' c'''8-.) g'8( c''8) |
    }
    {
      % m. 37
      <c' c''>4 r8 r8 <g' e'' g''>8(\sf\> <b' d'' f''>8)\! |
      % m. 38
      <c'' e''>4. r8 <g' f''>8(\p <f' b' d''>8 |
      % m. 39
      <e' c''>4.) r8 <g' e'' g''>8(\sf\> <b' d'' f''>8)\! |
      % m. 40
      <c'' e''>4. r8 <g' f''>8(\p <f' b' d''>8 |
      % m. 41
      <e' c''>4) r8 e'16(\< g' c'' e'' g'' c''' |
      % m. 42
      g'''8-.)\! r8 r8 <e' g' c'' e''>8-.\f r8 r8 |
      % m. 43
      c'4 r8 r4 r8 |
    }
  }
  \bar "|."
}

left = {
  \global
  \clef bass

  % Pickup
  \partial 4
  r8 r8 |

  \repeat volta 2 {
    % m. 1
    <c, c>8\sustainOn <g c' e'>8 <g c' e'>8 <g c' e'>8 r8\sustainOff r8 |
    % m. 2
    <c, c>8\sustainOn <g c' e'>8 <g c' e'>8 <g c' e'>8 r8\sustainOff r8 |
    % m. 3
    <c, c>8\sustainOn <a c' f'>8 <a c' f'>8 <a c' f'>8 r8\sustainOff r8 |
    % m. 4
    <c, c>8\sustainOn <aes b! d' f'>8 <aes b d' f'>8 <aes b d' f'>8 r8\sustainOff r8 |
    % m. 5
    <c, c>8\sustainOn <g c' e'>8 <g c' e'>8 <g c' e'>8 r8\sustainOff r8 |
    % m. 6
    <a,, a,>8\sustainOn <e a c'>8 <e a c'>8 <e a c'>8 r8\sustainOff r8 |
    % m. 7
    <d, d>8\sustainOn <fis a d'>8 <fis a d'>8 <fis a d'>8 r8\sustainOff r8 |
    % m. 8
    <g,, g,>8\sustainOn <g b d'>8 <g b d'>8 <g b d'>8 r8\sustainOff r8 |
    % m. 9
    <c, c>8\sustainOn <g c' e'>8 <g c' e'>8 <g c' e'>8 r8\sustainOff r8 |
    % m. 10
    <c, c>8\sustainOn <g c' e'>8 <g c' e'>8 <g c' e'>8 r8\sustainOff r8 |
    % m. 11
    <c, c>8\sustainOn <a c' f'>8 <a c' f'>8 <a c' f'>8 r8\sustainOff r8 |
    % m. 12
    <c, c>8\sustainOn <aes b! d' f'>8 <aes b d' f'>8 <aes b d' f'>8 r8\sustainOff r8 |
    % m. 13
    <c, c>8\sustainOn <g bes c' e'>8 <g bes c' e'>8 <g bes c' e'>8 r8\sustainOff r8 |
    % m. 14
    <f,, f,>8\sustainOn <a c' f'>8 <a c' f'>8 <a c' f'>8 r8\sustainOff r8 |
    % m. 15
    <g,, g,>8\sustainOn <f g b>8 <f g b>8 <f g b>8 r8\sustainOff r8 |
    % m. 16
    <c, c>8\sustainOn <e g c'>8 <e g c'>8 <e g c'>8 r8\sustainOff r8 |
  }

  \repeat volta 2 {
    % m. 17
    c,16(\sustainOn e, g, c e g c'4 bes8)\sustainOff |
    % m. 18
    a,,16(\sustainOn cis, e, a, cis e)\sustainOff a8( b!8 cis'8) |
    % m. 19
    c,16(\sustainOn e, g, c e g c'4 b!8)\sustainOff |
    % m. 20
    b,,16(\sustainOn dis, fis, b, dis fis)\sustainOff b8( cis'8 dis'8) |
    % m. 21
    c,16(\sustainOn e, g, c e g c'8)\sustainOff r8 r8 |
    % m. 22
    e,16(\sustainOn a, c e a c' e'8)\sustainOff r8 r8 |
    % m. 23
    c,16(\sustainOn e, g, c e g e'8)\sustainOff r8 r8 |
    % m. 24
    e,16(\sustainOn a, c e a c' e'8)\sustainOff r8 r8 |
    % m. 25
    c,16(\sustainOn e, g, c e g e'8)\sustainOff r8 r8 |
    % m. 26
    a,,16(\sustainOn cis, e, a, cis e a8)\sustainOff r8 r8 |
    % m. 27
    d,16(\sustainOn f, a, d f a d'8)\sustainOff r8 r8 |
    % m. 28
    g,,16(\sustainOn b,, d, g, b, d g8)\sustainOff r8 r8 |
    % m. 29
    <c, c>8\sustainOn <g c' e'>8 <g c' e'>8 <g c' e'>8 r8\sustainOff r8 |
    % m. 30
    <c, c>8\sustainOn <g c' e'>8 <g c' e'>8 <g c' e'>8 r8\sustainOff r8 |
    % m. 31
    <c, c>8\sustainOn <a c' f'>8 <a c' f'>8 <a c' f'>8 r8\sustainOff r8 |
    % m. 32
    <c, c>8\sustainOn <aes b! d' f'>8 <aes b d' f'>8 <aes b d' f'>8 r8\sustainOff r8 |
    % m. 33
    <c, c>8\sustainOn <g bes c' e'>8 <g bes c' e'>8 <g bes c' e'>8 r8\sustainOff r8 |
    % m. 34
    <f,, f,>8\sustainOn <a c' f'>8 <a c' f'>8 <a c' f'>8 r8\sustainOff r8 |
    % m. 35
    <g,, g,>8\sustainOn <f g b>8 <f g b>8 <f g b>8 r8\sustainOff r8 |
  }
  \alternative {
    {
      % m. 36
      <c, c>8\sustainOn <e g c'>8 <e g c'>8 <e g c'>8 r8\sustainOff r8 |
    }
    {
      % m. 37
      c,16(\sustainOn e, g, c e g c'4.)\sustainOff |
      % m. 38
      c,16(\sustainOn e, g, c e g c'4.)\sustainOff |
      % m. 39
      c,16(\sustainOn e, g, c e g c'4.)\sustainOff |
      % m. 40
      c,16(\sustainOn e, g, c e g c'4.)\sustainOff |
      % m. 41
      c,16(\sustainOn e, g, c e g c e g c' e' g' \clef treble |
      % m. 42
      g'8-.)\sustainOff r8 r8 \clef bass <g, c g>8-. r8 r8 |
      % m. 43
      <c, g, c e g>4 r8 r4 r8 |
    }
  }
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
    \tempo 4. = 76
  }
}
