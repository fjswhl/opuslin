\version "2.26.0"

\header {
  title = "No. 12 (Finale)"
  subtitle = "Papillons, Op. 2"
  composer = "Robert Schumann (1810-1856)"
  source = "Augener's Edition, London (1900), rev. O. Thümer, Pl. 6220"
  license = "Public Domain"
  tagline = ##f
}

\paper {
  #(set-paper-size "a4")
  ragged-last-bottom = ##f
}

rightFinale = {
  \clef treble
  \key d \major
  \time 3/4
  \tempo 4 = 120

  % === Part 1: Großvatertanz (p21 s1) ===
  \partial 4 a'4-^\f |
  \repeat volta 2 {
    <a' d''>4. <a' d''>8 <a' d''>4 |
    <a' d''>4 <a' cis'' e''> <a' d'' g''> |
    <a' d'' g''>4 <a' cis'' e''> <a' cis'' e''> |
    <a' cis'' e''>2 <a' cis'' e''>4 |
    <a' d'' fis''>4. <a' d'' g''>8 <a' d'' a''>4 |
    <a' d'' a''>4 <a' d'' g''> <a' d'' fis''> |
    <a' d'' fis''>4 <a' cis'' e''> <a' cis'' e''> |
  }
  \alternative {
    { <fis' a' d''>2 a'4 | }
    { <fis' a' d''>2\fermata r8 d'''8( | }
  }

  % === Part 2: 2/4 Interlude (p21 s2) ===
  \time 2/4
  \repeat volta 2 {
    a''8)\mf fis'' g'' e'' |
    \acciaccatura { g''8 } fis''16 e'' fis'' g'' fis''8 d'''8( |
    a''8) e'' fis'' d'' |
  }
  \alternative {
    { e''4 r8 d'''8\laissezVibrer | }
    { e''4 r8 a'8-^ | }
  }

  % === Part 3: Großvatertanz return (p21 s2 b6 - s3 b2) ===
  \time 3/4
  <a' d''>4.\f <a' d''>8 <a' d''>4 |
  <a' d''>4 <a' cis'' e''> <a' d'' g''> |
  <a' d'' g''>4 <a' cis'' e''> <a' cis'' e''> |
  <a' cis'' e''>2 <a' cis'' e''>4 |
  <a' d'' fis''>4. <a' d'' g''>8 <a' d'' a''>4 |
  <a' d'' a''>4 <a' d'' g''> <a' d'' fis''> |

  % === Part 4: Più lento (p21 s3 b3 - s5 b7) ===
  \tempo "Più lento" 4 = 96
  R2. |
  R2. |
  % p21 s3 b5-b10 (Papillons No. 1 theme in octaves)
  <a' a''>8(\mf <b' b''> <cis'' cis'''> <d'' d'''> <e'' e'''> <fis'' fis'''> |
  <g'' g'''>4 <fis'' fis'''> <e'' e'''> |
  <d'' d'''>4. <cis'' cis'''>8 <b' b''>4 |
  <a'! a''!>2.) |
  <g' g''>8( <a' a''> <b' b''> <cis'' cis'''> <d'' d'''> <e'' e'''> |
  <fis'' fis'''>4 <e'' e'''> <d'' d'''> |
  % p21 s4 b1-b9
  <b' b''>8 <cis'' cis'''> <d'' d'''> <e'' e'''> <fis'' fis'''> <g'' g'''> |
  <a'' a'''>4) r4 r4 |
  <fis' fis''>8(\mf <g' g''> <a' a''> <b' b''> <cis'' cis'''> <d'' d'''> |
  <g'' g'''>4 <fis'' fis'''> <e'' e'''> |
  <d'' d'''>4. <cis'' cis'''>8 <b' b''>4 |
  <fis' fis''>2.~) |
  <fis' fis''>8( <g' g''> <a' a''> <b' b''> <cis'' cis'''> <d'' d'''> |
  <g'' g'''>4 <fis'' fis'''> <d'' d'''> |
  <a' a''>8 <b' b''> <cis'' cis'''> <d'' d'''> <e'' e'''> <fis'' fis'''> |
  % p21 s5 b1-b7 (poco rit.)
  <g'' g'''>4) r4 r4 |
  <fis' fis''>8(^\markup { \italic "poco rit." } <g' g''> <a' a''> <b' b''> <cis'' cis'''> <d'' d'''> |
  <g'' g'''>4 <fis'' fis'''> <d'' d'''> |
  <d'' d'''>4. <cis'' cis'''>8 <b' b''>4 |
  <a'! a''!>2.) |
  <<
    {
      a''2.-> |
      a''2.~ |
      a''4 s2 |
      % === Part 5: sfz D pedal & 6 clock chimes (p21 s5 b8 - p22 s3 b8) ===
      s2. |
      s2. |
      % p22 s1 b1-b8
      s2. | s2. | s2. | s2. | s2. | s2. | s2. | s2. |
    }
    \\
    {
      a'8( b' cis'' d'' e'' fis'' |
      g'2.) |
      a'8( b' cis'' d'' e'' fis'' |
      % p21 s5 b8-b9
      d''8 e'' fis'' g'' a'' b'' |
      d'''4) r4 r4 |
      % p22 s1 b1-b8
      \slurUp a'8( b' cis'' d'' e'' fis''~ |
      fis''8 g''4 fis'' e''8~ |
      e''8 d''4 cis'' b'8~ |
      b'8 g' a'2~ |
      a'8)( b' cis'' d'' e'' fis''~ |
      fis''8 g''4 fis'' e''8~ |
      e''8\> d'' fis'' g'' a'' b''~ |
      b''8 d'''4) r4 r8\! |
    }
    \\
    {
      s2. |
      \voiceFour \once \override NoteColumn.force-hshift = #1.2 a''4 g'' e'' |
      s2. |
      s2. | s2. |
      s2. | s2. | s2. | s2. | s2. | s2. | s2. | s2. |
    }
  >> |

  % p22 s2 b1-b9 (The noise of the Carnival-night dies away.)
  a'8(^\markup { \italic "poco -" } b' cis'' d'' e'' fis'' |
  g''8) r8 r4 r4 |
  a'8(^\markup { \italic "a -" } b' cis'' d'' e'' fis'') |
  R2.^\markup { \italic "poco -" } |
  a'8( b' cis'' d'' e'') r8 |
  a''2-> r4 |
  a'8(^\markup { \italic "dimi-" } b' cis'' d'') r4 |
  a''2-> r4 |
  a'8( b' cis'') r8 r4 |

  % p22 s3 b1-b8 (The church clock strikes six. / Die Thurmuhr schlägt sechs.)
  a''2->^\markup { \italic "nuen-" } r4 |
  a'8( b') r4 r4 |
  a''2-> r4 |
  a'8 r8 r4 r4 |
  a''2->^\markup { \italic "-do" } r4 |
  R2. |
  a''2->\pp r4 |
  R2.\fermata |

  % === Part 6: Fading chorale (p22 s3 b9 - s5 b3) ===
  g'2.~->\p |
  g'2.~ |
  g'2.~ |
  g'2. |
  a'2.~-> |
  a'2.~ |
  a'2.~ |
  a'2. |
  <<
    {
      c''!2.~-> |
      c''2.~ |
      c''2.~ |
      c''2. |
      % p22 s5 b1-b3 (ritard.)
      a'2.~^\markup { \italic "ritard." } |
      a'2.~ |
      a'2. |
    }
    \\
    {
      r4 <e' g'> <e' g'> |
      r4 <fis' a'> <fis' a'> |
      r4 <cis' b'> <cis' b'> |
      r4 <fis' a'> <fis' a'> |
      r4 <cis' g'> <cis' g'> |
      r4 <d' fis'> <d' fis'> |
      r4 <cis' g'> <cis' g'> |
    }
  >> |

  % === Part 7: ppp arpeggio, fading A7 chord, and Fine. (p22 s5 b4-b12) ===
  r2\ppp \tuplet 6/4 { s16 s16 a16( cis' e' g' } |
  <a cis' e' g' a'>2.~) |
  <a cis' e' g' a'>2.~ |
  <a cis' e' g' a'>2.~ |
  <cis' e' g' a'>2.~ |
  <e' g' a'>2.~ |
  <g' a'>2.~ |
  a'2.\fermata~ |
  \set Score.measureLength = #(ly:make-moment 1 4)
  a'8^\markup { \italic "Fine." } r8 \bar "|."
}

leftFinale = {
  \clef bass
  \key d \major
  \time 3/4

  % === Part 1: Großvatertanz (p21 s1) ===
  \partial 4 a4-^ |
  \repeat volta 2 {
    <fis d'>4. <fis d'>8 <fis d'>4 |
    <fis d'>4 <a e'> <d' fis'> |
    <d' fis'>4 <a e'> <a e'> |
    <a e'>2 <a e'>4 \clef treble |
    <d' fis'>4. <e' g'>8 <fis' a'>4 |
    <fis' a'>4 <e' g'> <d' fis'> |
    <d' fis'>4 <a e'> <a e'> |
  }
  \alternative {
    { <a d'>2 a4 | }
    { <a d'>2\fermata r4 \clef bass | }
  }

  % === Part 2: 2/4 Interlude (p21 s2) ===
  \time 2/4
  \repeat volta 2 {
    <fis d'>8 r8 <a e'>8 r8 |
    <d' fis'>8 <d' fis'> <d' fis'> r8 |
    <fis d'>8 r8 <a fis'>8 r8 |
  }
  \alternative {
    { <fis d'>16 <fis d'> <fis d'>8 r4 | }
    { <fis d'>16 <fis d'> <fis d'>8 r8 a8-^ | }
  }

  % === Part 3: Großvatertanz return (p21 s2 b6 - s3 b2) ===
  \time 3/4
  <fis d'>4. <fis d'>8 <fis d'>4 |
  <fis d'>4 <a e'> <d' fis'> |
  <d' fis'>4 <a e'> <a e'> |
  <a e'>2 <a e'>4 \clef treble |
  <d' fis'>4. <e' g'>8 <fis' a'>4 |
  <fis' a'>4 <e' g'> <d' fis'> |

  % === Part 4: Più lento (p21 s3 b3 - s5 b7) ===
  <d' fis'>4 <a e'> <a e'> \clef bass |
  a,4\sustainOn <g a cis' e'> <g a cis' e'>\sustainOff |
  % p21 s3 b5-b10
  a,4 <g cis' e'> <g cis' e'> |
  ais,4 <g cis' e'> <g cis' e'> |
  b,4 <fis b cis'> <fis b d'> |
  <<
    { r4 <b d'>2 | r4 g'2 | r4 <cis' e'>2 }
    \\
    { fis,2 fis4 | b4 cis' bes | b2 a4 }
  >> |
  % p21 s4 b1-b9
  <d fis d'>4. <fis d'>8 <fis d'>4 |
  <fis d'>4 <a e'> <d' fis'> |
  <d' fis'>4 <a e'> <a e'> |
  <a e'>2 <a e'>4 |
  <d' fis'>4. <e' g'>8 <fis' a'>4 |
  <fis' a'>4 <e' g'> <d' fis'> |
  <d' fis'>4 <a e'> <a e'> |
  <a e'>2 a4 |
  <d fis d'>4. <fis d'>8 <fis d'>4 |
  % p21 s5 b1-b7
  <fis d'>4 <a e'> <d' fis'> |
  <d' fis'>4 <a e'> <a e'> |
  ais,4->\sustainOn <fis cis' e'> <fis cis' e'>\sustainOff |
  b,4-> <fis b d'> <fis b e'> |
  e,4-> <g b cis'> <g b cis'> |
  g,4-> <a d' fis'> <a d' e'> |
  a,4-> <g cis' e'> <g cis' e'> |

  % === Part 5: sfz D pedal & 6 clock chimes (p21 s5 b8 - p22 s3 b8) ===
  <<
    {
      % p21 s5 b8-b9
      r4 r8 <d d'>8 <d d'>4 |
      <d d'>4 <fis e'> <d' fis'> |
      % p22 s1 b1-b8
      <d' fis'>4 <a e'> <a e'> |
      <a e'>2 <a e'>4 |
      <d' fis'>4. <e' g'>8 <fis' a'>4 |
      <fis' a'>4 <e' g'> <d' fis'> |
      <d' fis'>4 <a e'> <a e'> |
      <a e'>2 a4-> |
      <d fis d'>4. <d d'>8 <d d'>4 |
      <fis d'>4 <a e'> <d' fis'> |
      % p22 s2 b1-b9
      <d' fis'>4 <a e'> <a e'> |
      <a e'>2 <a e'>4 |
      <d' fis'>4. <e' g'>8 <fis' a'>4 |
      <fis' a'>4 <e' g'> <d' fis'> |
      <d' fis'>4 <a e'> <a e'> |
      <a e'>2 a4-> |
      <fis d'>4. <fis d'>8 <fis d'>4 |
      <fis d'>4 <a e'> <d' fis'> |
      <d' fis'>4 <a e'> <a e'> |
      % p22 s3 b1-b7
      <a e'>2 a4 |
      <d' fis'>4. <e' g'>8 <fis' a'>4 |
      <fis' a'>4 <e' g'> <d' fis'> |
      r4 <a e'> <a e'> |
      r4 <a e'> <a e'> |
      r4 <a d'> <a d'> |
      r4 <a d'> <a d'> |
    }
    \\
    {
      d,2.\sfz\sustainOn~ | d,2.~ |
      d,2.~ | d,2.~ | d,2.~ | d,2.~ | d,2.~ | d,2.~ | d,2.~ | d,2.~ |
      d,2.~ | d,2.~ | d,2.~ | d,2.~ | d,2.~ | d,2.~ | d,2.~ | d,2.~ | d,2.~ |
      d,2.~ | d,2.~ | d,2.~ | d,2.~ | d,2.~ | d,2.~ | d,2.\sustainOff |
    }
  >> |
  R2.\fermata |

  % === Part 6: Fading chorale (p22 s3 b9 - s5 b3) ===
  r4\p <c! d fis a>-. <c! d fis a>-. |
  r4 <b, d g b>-. <b, d g b>-. |
  r4 <a, d fis c'!>-. <a, d fis c'!>-. |
  r4 <g, d g b>-. <g, d g b>-. |
  r4 <d e gis b> <d e gis b> |
  r4 <d fis a d'> <d fis a d'> |
  r4 <cis fis a e'> <cis fis a e'> |
  r4 <a, e a cis'> <a, e a cis'> |
  r4 <b c'!> <b c'!> |
  r4 <b d'> <b d'> |
  r4 <g d'> <g d'> |
  r4 <fis d'> <fis d'> |
  % p22 s5 b1-b3 (ritard., pp)
  r4\pp <a, e> <a, e> |
  r4 <d, a,> <d, a,> |
  r4 <a,, e,> <a,, e,> |

  % === Part 7: ppp arpeggio, fading A7 chord, and Fine. (p22 s5 b4-b12) ===
  r2 \tuplet 6/4 { a,16( e16 s16 s16 s16 s16 } |
  <a, e>2.~) |
  e2. |
  R2. |
  R2. |
  R2. |
  R2. |
  r4 a,,4-. a,,4-. |
  \set Score.measureLength = #(ly:make-moment 1 4)
  <d, fis d'>8 r8 \bar "|."
}

\score {
  \new PianoStaff <<
    \new Staff = "right" { \rightFinale }
    \new Staff = "left" { \leftFinale }
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" { \rightFinale }
      \new Staff = "left" { \leftFinale }
    >>
  }
  \midi {
    \tempo 4 = 120
  }
}
