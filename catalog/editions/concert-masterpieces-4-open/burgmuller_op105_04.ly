\version "2.26.0"

\header {
  title = "La campanella"
  subtitle = "12 Études brillantes et mélodiques, Op. 105, No. 4"
  composer = "Friedrich Burgmüller (1806-1874)"
  tagline = ##f
}

global = {
  \key d \major
  \time 4/4
  \tempo "Andante" 4 = 84
}

rightUpper = {
  \global
  \clef treble
  \voiceOne

  \repeat volta 2 {
    % m. 1
    fis''4.( e''8 d''4. e''8 |
    % m. 2
    cis''4. b'8 cis''4) s4 |
    % m. 3
    e''4.( dis''8 e''4. fis''8 |
    % m. 4
    d''4. cis''8 d''4) s4 |
    % m. 5
    g''4.( a''8 fis''4. g''8) |
    % m. 6
    e''4.( fis''8 d''4. e''8) |
    % m. 7
    fis''4.( e''8 \grace { d''16\( e''16\) } fis''4. b'8 |
  }
  \alternative {
    {
      % m. 8
      cis''4) s4 s2 |
    }
    {
      % m. 9
      d''4 s4 s2 |
    }
  }
  % m. 10
  \oneVoice
  <d'' b''>4( <a'' cis'''>8 <g'' b''>8) <cis'' a''>4(-> <b' g''>8 <a' fis''>8) |
  % m. 11
  <e'' gis''>4( <d'' fis''>8 <a' cis''>8 <gis' b'>4) <fis' a'>8( <g' b'>8 |
  % m. 12
  <a' cis''>4 <gis' b'>8 <a' cis''>8 <b' d''>4) <g' b'>8( <e'' gis''>8 |
  % m. 13
  <d'' fis''>4 <cis'' e''>8 <b' d''>8 <d'' fis''>4) r16 e'16( e' d'') |
  % m. 14
  d''16( \ottava #1 d''''16) d'''16( d''''16) d''''8-. \ottava #0 b'8~( b'16 b''16) b''16( b'''16) b'''8-. b'16( cis''16 |
  % m. 15
  d''16)( \ottava #1 d''''16) d'''16( d''''16) d''''8-. \ottava #0 b'8~( b'16 b''16) b''16( b'''16) b'''8-. g'16( a'16 |
  % m. 16
  % m. 16
  a'16 d' fis' a' d'' fis'' g'' a'' b'' a'' gis'' e'' d'' b' \acciaccatura cis''8 d''16 cis''16) |
  % m. 17
  a'16( a'-. a' a'' a'' a' a' a'' a'' a' a' a'' a'' a' a' g''!) |
  % m. 18
  \voiceOne
  fis''4.(^\markup { \italic "a tempo" } e''8 d''4. e''8 |
  % m. 19
  cis''4. b'8 cis''4) s4 |
  % m. 20
  e''4.( dis''8 e''4. fis''8 |
  % m. 21
  d''4. cis''8 d''4) s4 |
  % m. 22
  g''4.( a''8 fis''4. g''8) |
  % m. 23
  e''4.( fis''8 d''4. e''8) |
  % m. 24
  fis''4.( e''8 \grace { d''16\( e''16\) } fis''4. b'8 |
  % m. 25
  d''2) e''4.( fis''8 |
  % m. 26
  cis''2) e''4.( d''8 |
  % m. 27
  d''4) s4 s2 |
  % m. 28
  \oneVoice
  g'''16-. d''-. d''( d''') d'''( e'' e'' e''') e'''( fis'' fis'' fis''') \ottava #1 d'''( a'' a'' a''') |
  % m. 29
  d''''16( b''' a''' d''' \ottava #0 d''' b'' a'' d'') a'( fis' e' d') \change Staff = "left" b( a g fis) |
  % m. 30
  \change Staff = "right"
  r1 \bar "|."
}

rightLower = {
  \global
  \clef treble
  \voiceTwo

  \repeat volta 2 {
    % m. 1
    r16 a'16-.(\p_\markup { \italic "espressivo" } a') a'' a''8-. r8 r16 a'-.( a') a'' a''8-. r8 |
    % m. 2
    r16 a'-.( a') a'' a''8-. r8 r16 a'-.( a') a'' a''16-. a''( a'''8)-. |
    % m. 3
    r16 a'-.( a') a'' a''8-. r8 r16 a'-.( a') a'' a''8-. r8 |
    % m. 4
    r16 a'-.( a') a'' a''8-. r8 r16 a'-.( a') a'' a''16-. a''( a'''8)-. |
    % m. 5
    r16 d''-.(_\markup { \italic "cresc." } d'') d''' d'''8-. r8 r16 d''-.( d'') d''' d'''8-. r8 |
    % m. 6
    r16 d''-.(\sf\> d'') d''' d'''8-. r8\! r16 d''-.( d'') d''' d'''8-. r8 |
    % m. 7
    r16 a'-.(\p a') a'' a''8-. r8 r16 a'-.(_\markup { \italic "dim." } a') a'' a''8-. r8 |
  }
  \alternative {
    {
      % m. 8
      r16 a'-.( a') a'' a''16(\< b') b'( b'') a''( g''-. fis''-. e''-.)\! dis''(\> e'' cis'' d'')\!_\markup { \italic "rit." } |
    }
    {
      % m. 9
      r16 a'-.( a') a'' a''16( b') b'( b'') b''(\< e'' fis'' gis'' a'' g''! b'' cis''')\! |
    }
  }
  % m. 10
  s1 |
  % m. 11
  s1 |
  % m. 12
  s1 |
  % m. 13
  s1 |
  % m. 14
  s1 |
  % m. 15
  s1 |
  % m. 16
  s1 |
  % m. 17
  s1 |
  % m. 18
  r16 a'-.(\p_\markup { \italic "espressivo" } a') a'' a''8-. r8 r16 a'-.( a') a'' a''8-. r8 |
  % m. 19
  r16 a'-.( a') a'' a''8-. r8 r16 a'-.( a') a'' a''16-. a''( a'''8)-. |
  % m. 20
  r16 a'-.( a') a'' a''8-. r8 r16 a'-.( a') a'' a''8-. r8 |
  % m. 21
  r16 a'-.( a') a'' a''8-. r8 r16 a'-.( a') a'' a''16-. a''( a'''8)-. |
  % m. 22
  r16 d''-.(_\markup { \italic "cresc." } d'') d''' d'''8-. r8 r16 d''-.( d'') d''' d'''8-. r8 |
  % m. 23
  r16 d''-.(\sf\> d'') d''' d'''8-. r8\! r16 d''-.( d'') d''' d'''8-. r8 |
  % m. 24
  r16 a'-.(\p a') a'' a''8-. r8 r16 a'-.(_\markup { \italic "dim." } a') a'' a''8-. r8 |
  % m. 25
  r16 a'-.( a') a'' a''( a' a' g'') r16 a'-.(\< a') a''\! a''8-.(\> r8)\! |
  % m. 26
  r16 a'-.( a') a'' a''( a' a' g'') r16 a'-.(\< a') a''\! a''8-.(\> r8)\! |
  % m. 27
  r16 a'-.( a') a'' a''(_\markup { \italic "cresc." } d'' d'' d''') d'''( e'' e'' e''') e'''( fis'' fis'' fis''') |
  % m. 28
  s1 |
  % m. 29
  s1 |
  % m. 30
  s1 \bar "|."
}

left = {
  \global
  \clef bass

  \repeat volta 2 {
    % m. 1
    <d, d>8-.\sustainOn a( <d' fis'>)\sustainOff r8 <d, d>8-.\sustainOn a( <d' fis'>)\sustainOff r8 |
    % m. 2
    <a,, a,>8-.\sustainOn a( <e' g'>)\sustainOff r8 <a,, a,>8-.\sustainOn a( <cis' g'>)\sustainOff r8 |
    % m. 3
    <a,, a,>8-. a( <e' g'>) r8 <a,, a,>8-. a( <cis' g'>) r8 |
    % m. 4
    <d, d>8-. a( <d' fis'>) r8 <d, d>8-. a( <d' fis'>) r8 |
    % m. 5
    <d, d>8-. \clef treble c'!8( <d' fis' a'>) r8 \clef bass <d, d>8-. \clef treble b8( <d' g'>) r8 \clef bass |
    % m. 6
    <d, d>8-. \clef treble bes8( <d' g'>) r8 \clef bass <d, d>8-. \clef treble a8( <d' fis'>) r8 \clef bass |
    % m. 7
    <d, d>8-. a( <d' fis'>) r8 <d, d>8-. a( <d' fis'>) r8 |
  }
  \alternative {
    {
      % m. 8
      <d, d>8-. a( <d' fis'>) a( <d' fis'>) r8 r4 |
    }
    {
      % m. 9
      <d, d>8-. a( <d' fis'>) a( <d' fis'>) r8 r4 |
    }
  }
  % m. 10
  <a,, a,>16-.\sustainOn e-. e( e') e'8-.\sustainOff r8 <a,, a,>16-.\sustainOn e-. e( e') e'8-.\sustainOff r8 |
  % m. 11
  <a,, a,>16-. e-. e( e') e'8-. r8 <a,, a,>16-. e-. e( e') e'8-. r8 |
  % m. 12
  <a,, a,>16-. f!-. f( f'!) f'!8-. r8 <a,, a,>16-. e-. e( e') e'8-. r8 |
  % m. 13
  <a,, a,>16-. e-. e( e') e'8-. r8 <a,, a,>16-. e-. e( e') e'8-. r8 |
  % m. 14
  <d, d>8 r8 <a d' fis'>8 r8 <fis, fis>8 r8 <b d' g'>8 r8 |
  % m. 15
  <d, d>8 r8 <a d' fis'>8 r8 <f,! f!>8 r8 <gis b d' f'!>8 r8 |
  % m. 16
  <fis, fis>8 r8 <a d' fis'>8 r8 <g, g>8 r8 <gis d' e'>8 r8 |
  % m. 17
  <a,, a,>8 r8 \clef treble << { \voiceOne <e' g'!>4( <cis' e'>4 <d' fis'>4) } \new Voice { \voiceTwo a2. } >> \oneVoice |
  % m. 18
  \clef bass
  <d, d>8-.\sustainOn a( <d' fis'>)\sustainOff r8 <d, d>8-.\sustainOn a( <d' fis'>)\sustainOff r8 |
  % m. 19
  <a,, a,>8-.\sustainOn a( <e' g'>)\sustainOff r8 <a,, a,>8-.\sustainOn a( <cis' g'>)\sustainOff r8 |
  % m. 20
  <a,, a,>8-. a( <e' g'>) r8 <a,, a,>8-. a( <cis' g'>) r8 |
  % m. 21
  <d, d>8-. a( <d' fis'>) r8 <d, d>8-. a( <d' fis'>) r8 |
  % m. 22
  <d, d>8-. \clef treble c'!8( <d' fis' a'>) r8 \clef bass <d, d>8-. \clef treble b8( <d' g'>) r8 \clef bass |
  % m. 23
  <d, d>8-. \clef treble bes8( <d' g'>) r8 \clef bass <d, d>8-. \clef treble a8( <d' fis'>) r8 \clef bass |
  % m. 24
  <d, d>8-. a( <d' fis'>) r8 <d, d>8-. a( <d' fis'>) r8 |
  % m. 25
  <d, d>8-. a( <d' fis'>) r8 <a,, a,>8-. a( <e' g'>) r8 |
  % m. 26
  <d, d>8-. a( <d' fis'>) r8 <a,, a,>8-. a( <e' g'>) r8 |
  % m. 27
  <d, d>8-.\sustainOn a( <d' fis'>) r8 <d, d>8-. a( <d' fis'>) r8\sustainOff |
  % m. 28
  <d, d>8-.\sustainOn a( <d' fis'>) r8 <d, d>8-. a( <d' fis'>) r8\sustainOff |
  % m. 29
  <d, d>4\sustainOn r4 <a d' fis'>4 r4 |
  % m. 30
  <d, a, d fis d'>1\ppp\sustainOff \bar "|."
}

\score {
  \new PianoStaff <<
    \new Staff = "right" <<
      \new Voice = "rightUpper" \rightUpper
      \new Voice = "rightLower" \rightLower
    >>
    \new Staff = "left" \left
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
      \new Staff = "left" \left
    >>
  }
  \midi {
    \tempo 4 = 84
  }
}
