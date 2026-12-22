\version "2.26.0"

\header {
  title = "Papillons, Op. 2: No. 3"
  subtitle = "Papillons, Op. 2"
  composer = "Robert Schumann (1810-1856)"
  source = "Augener's Edition 6220 (London, 1900), rev. O. Thümer"
  license = "Public Domain"
  tagline = ##f
}

\paper {
  #(set-paper-size "a4")
  ragged-last-bottom = ##f
}

rightHand = {
  \clef treble
  \key fis \minor
  \time 3/4
  \tempo 4 = 120

  % Pickup
  \partial 4
  r4 |

  \repeat volta 2 {
    % m. 1
    R2. |
    % m. 2
    R2. |
    % m. 3
    R2. |
    % m. 4
    R2. |
    % m. 5
    R2. |
    % m. 6
    R2. |
    % m. 7
    R2. |
  }
  \alternative {
    {
      % m. 8 (1st ending)
      R2. |
    }
    {
      % m. 9 (2nd ending)
      r4 r4 <cis' cis''>4-^ |
    }
  }

  \repeat volta 2 {
    % m. 10
    <fis' fis''>4 <gis' gis''>4 <a' a''>4 |
    % m. 11
    <gis' gis''>4 <cis'' cis'''>4 <b' b''>4 |
    % m. 12
    <a' a''>4 <a' a''>8 <gis' gis''>8 <fis' fis''>4 |
    % m. 13
    <fis' fis''>4 <b' b''>4 <a' a''>4 |
    % m. 14
    <gis' gis''>4 <gis' gis''>8 <fis' fis''>8 <e' e''>4 |
    % m. 15
    <f'! f''!>2-> <e' e''>4~ |
    % m. 16
    <e' e''>4 <fis'! fis''!>4 <gis' gis''>4 |
  }
  \alternative {
    {
      % m. 17 (1st ending)
      <a' a''>2 <e' e''>4-^ |
    }
    {
      % m. 18 (2nd ending)
      <a' a''>2 <cis' cis''>4\ff |
    }
  }

  % m. 19
  <fis' fis''>4 <gis' gis''>4 <a' a''>4 |
  % m. 20
  <gis' gis''>4 <cis'' cis'''>4 <b' b''>4 |
  % m. 21
  <a' a''>4 <a' a''>8 <gis' gis''>8 <fis' fis''>4 |
  % m. 22
  <d' d''>2-> <cis' cis''>4 |
  % m. 23
  <b b'>4 <a a'>4 <gis gis'>4 |
  % m. 24
  <fis fis'>4 <b b'>4 <a a'>4 |
  % m. 25
  <gis gis'>4 <gis gis'>8 <fis fis'>8 <e e'>4 |
  % m. 26
  <<
    { fis'2.->~ }
    \\
    { r4 e'4 d'4 }
  >> |
  % m. 27
  <<
    { fis'2.~ }
    \\
    { cis'4 cis'8( b8 a4 | }
  >>
  % m. 28
  \partial 2
  <<
    { fis'4 r4\fermata }
    \\
    { <a cis'>4)\p s4 }
  >> |
  \bar "|."
}

leftHand = {
  \clef bass
  \key fis \minor
  \time 3/4

  % Pickup
  \partial 4
  <cis, cis>4-^\f |

  \repeat volta 2 {
    % m. 1
    <fis, fis>4-^ <gis, gis>4-^ <a, a>4-^ |
    % m. 2
    <gis, gis>4 <cis cis'>4 <b, b>4 |
    % m. 3
    <a, a>4 <a, a>8 <gis, gis>8 <fis, fis>4 |
    % m. 4
    <d, d>2\sf <cis, cis>4 |
    % m. 5
    <b,, b,>4 <a,, a,>4 <gis,, gis,>4 |
    % m. 6
    <fis,, fis,>4 <b,, b,>4 <a,, a,>4 |
    % m. 7
    <gis,, gis,>4 <gis,, gis,>8 <fis,, fis,>8 <e,, e,>4 |
  }
  \alternative {
    {
      % m. 8 (1st ending)
      <d,, d,>2\sf <cis, cis>4-^ |
    }
    {
      % m. 9 (2nd ending)
      <d,, d,>2\sf r4 |
    }
  }

  \repeat volta 2 {
    % m. 10
    <a,, a,>2.-> |
    % m. 11
    <e, e>2.-> |
    % m. 12
    <fis, fis>2.-> |
    % m. 13
    <b, b>2.-> |
    % m. 14
    <d d'>2-> r4 |
    % m. 15
    <f,! f!>2-> <e, e>4 |
    % m. 16
    r4 <b, b>4-^ <b, b>4-^ |
  }
  \alternative {
    {
      % m. 17 (1st ending)
      <b, b>4-^ r4 r4 |
    }
    {
      % m. 18 (2nd ending)
      <b, b>4-^ r4 r4 |
    }
  }

  % m. 19
  R2. |
  % m. 20
  r4 r4 <cis, cis>4\ff |
  % m. 21
  <fis, fis>4 <gis, gis>4 <a, a>4 |
  % m. 22
  <gis, gis>4 <cis cis'>4 <b, b>4 |
  % m. 23
  <a, a>4 <a, a>8 <gis, gis>8 <fis, fis>4 |
  % m. 24
  <d, d>2-> <cis, cis>4 |
  % m. 25
  <b,, b,>4 <a,, a,>4 <gis,, gis,>4 |
  % m. 26
  <<
    { a2.~ }
    \\
    { <fis,, fis,>4\> <b,, b,>4 <a,, a,>4\! }
  >> |
  % m. 27
  <<
    { a2.~ }
    \\
    { <gis,, gis,>4 <gis,, gis,>8 <fis,, fis,>8 <e,, e,>4 }
  >> |
  % m. 28
  \partial 2
  <<
    { a4 s4 }
    \\
    { <fis,, fis,>4 r4\fermata }
  >> |
  \bar "|."
}

\score {
  \new PianoStaff \with {
    instrumentName = "Piano"
  } <<
    \new Staff = "right" \rightHand
    \new Staff = "left" \leftHand
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" \rightHand
      \new Staff = "left" \leftHand
    >>
  }
  \midi {
    \tempo 4 = 120
  }
}
