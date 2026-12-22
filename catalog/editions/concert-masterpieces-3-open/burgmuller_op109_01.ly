\version "2.26.0"

\header {
  title = "Confidence"
  subtitle = "18 Études de genre, Op. 109, No. 1"
  composer = "Friedrich Burgmüller (1806-1874)"
  source = "Edition Wood, B.F.W. 1448-16 (1902)"
  tagline = ##f
}

global = {
  \key a \minor
  \time 4/4
  \tempo "Allegro non troppo." 4 = 152
}

% Helper for implicit triplets (printed without 3/bracket throughout)
trp = { \omit TupletNumber \omit TupletBracket }

rightUpper = {
  \global
  \clef treble
  \trp

  \repeat volta 2 {
    % m. 1
    \voiceOne
    c''4( c''4 b'4 c''4 |
    % m. 2
    dis''4 e''4 e''4 d''4 |
    % m. 3
    c''4 b'4 e''4-> c''4) |
    % m. 4
    c''4( b'4 b'4 c''4 |
    % m. 5
    c''4 c''4 c''4 c''4 |
    % m. 6
    f''4 d''4 d''4 c''4 |
    % m. 7
    e''4 c''4 b'4 b'4 |
  }
  \alternative {
    {
      % m. 8 (1st ending)
      a'4 e'4) r2 |
    }
    {
      % m. 9 (2nd ending)
      \oneVoice
      \tuplet 3/2 { a'8( e'8 c'8 }
      \tuplet 3/2 { c''8 a'8 e'8 }
      \tuplet 3/2 { e''8 c''8 a'8 }
      \tuplet 3/2 { a''8 e''8 c''8) } |
    }
  }

  \repeat volta 2 {
    % m. 10
    \oneVoice
    r4 g''4->( g''4-> d''4 |
    % m. 11
    ees''4 b'4 d''4 c''4) |
    % m. 12
    r4 g''4->( g''4-> d''4) |
    % m. 13
    \grace { ees''32 d''32 c''32 d''32 } ees''4( b'4 \acciaccatura c''8 d''4-> c''4) |
    % m. 14
    \tuplet 3/2 { c''8( b''8 c'''8 }
    \tuplet 3/2 { c''8 g''8 aes''8 }
    \tuplet 3/2 { c''8 fis''8 g''8 }
    \tuplet 3/2 { c''8 d''8 ees''8) } |
    % m. 15
    \tuplet 3/2 { c''8( b''8 c'''8 }
    \tuplet 3/2 { c''8 g''8 aes''8 }
    \tuplet 3/2 { c''8 fis''8 g''8 }
    \tuplet 3/2 { c''8 d''8 ees''8) } |
    % m. 16
    \tuplet 3/2 { c''8( d''8 ees''8 }
    \tuplet 3/2 { c''8 e''8 e''8 }
    \tuplet 3/2 { c''8 e''8 f''8 }
    \tuplet 3/2 { c''8 f''8 fis''8 } |
    % m. 17
    \tuplet 3/2 { c''8 g''8 f''8 }
    \tuplet 3/2 { d''8 b'8 g'8) } r2 |

    % m. 18 (a tempo)
    \voiceOne
    c''4(^\markup { \italic "a tempo" } c''4 b'4 c''4 |
    % m. 19
    dis''4 e''4 e''4 d''4 |
    % m. 20
    c''4 b'4 e''4-> c''4) |
    % m. 21
    c''4( b'4 b'4 c''4 |
    % m. 22
    c''4 c''4 c''4 c''4 |
    % m. 23
    f''4 d''4 d''4 c''4 |
    % m. 24
    e''4 c''4 b'4 b'4) |
  }
  \alternative {
    {
      % m. 25 (1st ending)
      \oneVoice
      \tuplet 3/2 { a'8( e'8 c'8 }
      \tuplet 3/2 { c''8 a'8 e'8 }
      \tuplet 3/2 { e''8 c''8 a'8 }
      \tuplet 3/2 { a''8 e''8 c''8) } |
    }
    {
      % m. 26 (2nd ending)
      \voiceOne
      c''4(^\markup { \italic "tranquillo" } b'4 b'4 a'4 |
    }
  }
  % m. 27
  a'4 a'4 gis'4 g'4) |
  % m. 28
  \oneVoice
  \tuplet 3/2 { e'8( c'8 e'8 }
  \tuplet 3/2 { f'8 d'8 c'8 }
  \tuplet 3/2 { a'8 e'8 c'8 }
  \tuplet 3/2 { c''8 a'8 e'8 } |
  % m. 29
  \tuplet 3/2 { e''8 c''8 a'8 }
  \tuplet 3/2 { a''8 e''8 c''8 }
  \tuplet 3/2 { c'''8 a''8 e''8 }
  \tuplet 3/2 { a''8 e''8 c''8 } |
  % m. 30
  <a' c'' e'' a''>2\arpeggio) r2 |
  \bar "|."
}

rightLower = {
  \global
  \clef treble
  \trp

  \repeat volta 2 {
    \voiceTwo
    % m. 1
    \tuplet 3/2 { c''8 a'8 e'8 }
    \tuplet 3/2 { c''8 a'8 e'8 }
    \tuplet 3/2 { b'8 a'8 e'8 }
    \tuplet 3/2 { c''8 a'8 e'8 } |
    % m. 2
    \tuplet 3/2 { dis''8 a'8 e'8 }
    \tuplet 3/2 { e''8 a'8 e'8 }
    \tuplet 3/2 { e''8 a'8 e'8 }
    \tuplet 3/2 { d''8 a'8 e'8 } |
    % m. 3
    \tuplet 3/2 { c''8 a'8 e'8 }
    \tuplet 3/2 { b'8 a'8 e'8 }
    \tuplet 3/2 { e''8 a'8 e'8 }
    \tuplet 3/2 { c''8 a'8 e'8 } |
    % m. 4
    \tuplet 3/2 { c''8 f'8 d'8 }
    \tuplet 3/2 { b'8 f'8 d'8 }
    \tuplet 3/2 { b'8 f'8 d'8 }
    \tuplet 3/2 { c''8 a'8 e'8 } |
    % m. 5
    \tuplet 3/2 { c''8 a'8 e'8 }
    \tuplet 3/2 { c''8 a'8 e'8 }
    \tuplet 3/2 { c''8 a'8 e'8 }
    \tuplet 3/2 { c''8 gis'8 e'8 } |
    % m. 6
    \tuplet 3/2 { f''8 d''8 bes'8 }
    \tuplet 3/2 { d''8 b'8 f'8 }
    \tuplet 3/2 { d''8 a'8 f'8 }
    \tuplet 3/2 { c''8 g'8 d'8 } |
    % m. 7
    \tuplet 3/2 { e''8 c''8 a'8 }
    \tuplet 3/2 { c''8 aes'8 c'8 }
    \tuplet 3/2 { b'8 a'8 c'8 }
    \tuplet 3/2 { b'8 g'8 c'8 } |
  }
  \alternative {
    {
      % m. 8 (1st ending)
      \tuplet 3/2 { a'8 e'8 c'8 }
      \tuplet 3/2 { e'8 c'8 a8 } s2 |
    }
    {
      % m. 9 (2nd ending)
      s1 |
    }
  }

  \repeat volta 2 {
    % m. 10-17 single voice
    s1*8 |
    % m. 18
    \voiceTwo
    \tuplet 3/2 { c''8 a'8 e'8 }
    \tuplet 3/2 { c''8 a'8 e'8 }
    \tuplet 3/2 { b'8 a'8 e'8 }
    \tuplet 3/2 { c''8 a'8 e'8 } |
    % m. 19
    \tuplet 3/2 { dis''8 a'8 e'8 }
    \tuplet 3/2 { e''8 a'8 e'8 }
    \tuplet 3/2 { e''8 a'8 e'8 }
    \tuplet 3/2 { d''8 a'8 e'8 } |
    % m. 20
    \tuplet 3/2 { c''8 a'8 e'8 }
    \tuplet 3/2 { b'8 a'8 e'8 }
    \tuplet 3/2 { e''8 a'8 e'8 }
    \tuplet 3/2 { c''8 a'8 e'8 } |
    % m. 21
    \tuplet 3/2 { c''8 f'8 d'8 }
    \tuplet 3/2 { b'8 f'8 d'8 }
    \tuplet 3/2 { b'8 f'8 d'8 }
    \tuplet 3/2 { c''8 a'8 e'8 } |
    % m. 22
    \tuplet 3/2 { c''8 a'8 e'8 }
    \tuplet 3/2 { c''8 a'8 e'8 }
    \tuplet 3/2 { c''8 a'8 e'8 }
    \tuplet 3/2 { c''8 gis'8 e'8 } |
    % m. 23
    \tuplet 3/2 { f''8 d''8 bes'8 }
    \tuplet 3/2 { d''8 b'8 f'8 }
    \tuplet 3/2 { d''8 a'8 f'8 }
    \tuplet 3/2 { c''8 g'8 d'8 } |
    % m. 24
    \tuplet 3/2 { e''8 c''8 a'8 }
    \tuplet 3/2 { c''8 aes'8 c'8 }
    \tuplet 3/2 { b'8 a'8 c'8 }
    \tuplet 3/2 { b'8 g'8 c'8 } |
  }
  \alternative {
    {
      % m. 25
      s1 |
    }
    {
      % m. 26 (2nd ending)
      \tuplet 3/2 { c''8 f'8 c'8 }
      \tuplet 3/2 { b'8 f'8 c'8 }
      \tuplet 3/2 { b'8 g'8 c'8 }
      \tuplet 3/2 { a'8 g'8 c'8 } |
    }
  }
  % m. 27
  \tuplet 3/2 { a'8 e'8 c'8 }
  \tuplet 3/2 { a'8 e'8 c'8 }
  \tuplet 3/2 { gis'8 ges'8 c'8 }
  \tuplet 3/2 { g'8 e'8 c'8 } |
  % m. 28-30 single voice
  s1*3 |
  \bar "|."
}

left = {
  \global
  \clef bass
  \trp

  \repeat volta 2 {
    % m. 1
    a,4\sustainOn e4 e'4\sustainOff c'4 |
    % m. 2
    gis4\sustainOn b4\sustainOff b4 c'4 |
    % m. 3
    e'4\sustainOn e4\sustainOff g4 e4 |
    % m. 4
    c'4\sustainOn g4 e4\sustainOff g4 |
    % m. 5
    c'4 g4 aes4-> g4 |
    % m. 6
    d4\sustainOn a4\sustainOff d'4 f4 |
    % m. 7
    a4 gis4 a4 e,4 |
  }
  \alternative {
    {
      % m. 8 (1st ending)
      a,4 r4
      \tuplet 3/2 { e8 f8 fis8 }
      \tuplet 3/2 { g8 a8 g8 } |
    }
    {
      % m. 9 (2nd ending)
      a,4\sustainOn r4 r2\sustainOff |
    }
  }

  \repeat volta 2 {
    % m. 10
    \clef treble
    \tuplet 3/2 { g8\sustainOn b8\sustainOff g'8 }
    \tuplet 3/2 { a8 c'8 g'8 }
    \tuplet 3/2 { ais8 cis'8 g'8 }
    \tuplet 3/2 { b8 d'8 g'8 } |
    % m. 11
    \tuplet 3/2 { c'8 ees'8 g'8 }
    \tuplet 3/2 { d'8 f'8 g'8 }
    \tuplet 3/2 { ees'8 fis'8 g'8 }
    \tuplet 3/2 { d'8 fis'8 g'8 } |
    % m. 12
    \tuplet 3/2 { g8\sustainOn b8\sustainOff g'8 }
    \tuplet 3/2 { a8 c'8 g'8 }
    \tuplet 3/2 { ais8 cis'8 g'8 }
    \tuplet 3/2 { b8 d'8 g'8 } |
    % m. 13
    \tuplet 3/2 { c'8 ees'8 g'8 }
    \tuplet 3/2 { d'8 f'8 g'8 }
    \tuplet 3/2 { ees'8 fis'8 g'8 }
    \tuplet 3/2 { d'8 fis'8 g'8 } |
    % m. 14
    bes'4(\sustainOn g'4 aes'4\sustainOff c'4) |
    % m. 15
    bes'4(\sustainOn g'4 aes'4\sustainOff c'4) |
    % m. 16
    aes'4\sustainOn g'2->\sustainOff g'4 |
    % m. 17
    f'4\sustainOn r4
    \clef bass
    \tuplet 3/2 { f'8\sustainOff d'8 b8 }
    \tuplet 3/2 { g8 f8 d8 } |

    % m. 18 (a tempo)
    a,4\sustainOn e4 e'4\sustainOff c'4 |
    % m. 19
    gis4\sustainOn b4\sustainOff b4 c'4 |
    % m. 20
    e'4\sustainOn e4\sustainOff g4 e4 |
    % m. 21
    c'4\sustainOn g4 e4\sustainOff g4 |
    % m. 22
    c'4 g4 aes4-> g4 |
    % m. 23
    d4\sustainOn a4\sustainOff d'4 f4 |
    % m. 24
    a4 gis4 a4 e,4 |
  }
  \alternative {
    {
      % m. 25 (1st ending)
      a,4\sustainOn r4 r2\sustainOff |
    }
    {
      % m. 26 (2nd ending)
      a,4\sustainOn e4\sustainOff a4 f,4 |
    }
  }
  % m. 27
  a,4\sustainOn e4\sustainOff b4 bes4 |
  % m. 28
  <c a>4\sustainOn r4
  \tuplet 3/2 { e8( a8 c'8 }
  \tuplet 3/2 { a8 c'8 e'8\sustainOff } |
  % m. 29
  \clef treble
  \tuplet 3/2 { a8\sustainOn c'8 e'8 }
  \tuplet 3/2 { c'8 e'8 a'8 }
  \tuplet 3/2 { e'8 a'8 c''8 }
  \tuplet 3/2 { a'8 c''8 e''8 } |
  % m. 30
  <a e' a' c''>2\arpeggio) r2\sustainOff |
  \bar "|."
}

dynamics = {
  \repeat volta 2 {
    % m. 1
    s1^\markup { \dynamic p \italic "dolce e legato" } |
    % m. 2
    s4\< s4 s4\! s4^\markup { \italic "cresc." } |
    % m. 3-4
    s1*2 |
    % m. 5
    s4\< s2. |
    % m. 6
    s4\sf\> s2 s4\! |
    % m. 7
    s1^\markup { \italic "dim." } |
  }
  \alternative {
    {
      % m. 8
      s2\p s2^\markup { \italic "poco riten." } |
    }
    {
      % m. 9
      s2\p\< s4\! s4\> |
    }
  }
  \repeat volta 2 {
    % m. 10
    s4\p\< s4 s4\fz\> s4\! |
    % m. 11
    s1^\markup { \italic "p espress." } |
    % m. 12
    s4\< s4 s4\fz\> s4\! |
    % m. 13
    s1^\markup { \italic "p espress." } |
    % m. 14
    s4\sf\> s4 s4\! s4 |
    % m. 15
    s4\sf\> s4 s4\! s4 |
    % m. 16
    s4\< s2 s4\! |
    % m. 17
    s4\f\> s4\! s2^\markup { \italic "dim. riten." } |
    % m. 18
    s1^\markup { \dynamic p \italic "dolce" } |
    % m. 19
    s4\< s4 s4\! s4^\markup { \italic "cresc." } |
    % m. 20-21
    s1*2 |
    % m. 22
    s4\< s2. |
    % m. 23
    s4\sf\> s2 s4\! |
    % m. 24
    s1^\markup { \italic "dim." } |
  }
  \alternative {
    {
      % m. 25
      s2\p\< s4\! s4\> |
    }
    {
      % m. 26
      s1\p |
    }
  }
  % m. 27
  s2 s2^\markup { \italic "dim." } |
  % m. 28
  s1\p |
  % m. 29
  s1^\markup { \italic "dim. e poco rall." } |
  % m. 30
  s1\pp |
}

\score {
  \new PianoStaff <<
    \new Staff = "right" <<
      \new Voice = "rightUpper" \rightUpper
      \new Voice = "rightLower" \rightLower
    >>
    \new Dynamics \dynamics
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
    \tempo 4 = 152
  }
}
