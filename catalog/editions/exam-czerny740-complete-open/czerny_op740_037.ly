\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 37"
  subtitle = "Clearness in great Strength"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key d \minor
  \time 3/8
  \tempo "Vivace." 4. = 72

  \repeat volta 2 {
    % Page 13, System 1 (m. 1-4)
    <a' f'' a''>8-!\f r8 \tuplet 3/2 { a'16( f'' a'' } | % m.1
    \omit TupletNumber
    \omit TupletBracket
    <gis' f'' gis''>8-!) r8 \tuplet 3/2 { gis'16( f'' gis'' } | % m.2
    <a' f'' a''>4-> \tuplet 3/2 { a'16 d'' f'' } | % m.3
    <f' a' d''>8-!) r8\> \tuplet 3/2 { d'16(\! f' a' } | % m.4

    % System 2 (m. 5-8)
    <e' cis'' e''>8-!\p) r8 \tuplet 3/2 { e'16( cis'' e'' } | % m.5
    <f' d'' f''>8-!) r8 \tuplet 3/2 { f'16 d'' f'' } | % m.6
    <e' cis'' e''>4.~ | % m.7
    <e' cis'' e''>8( <f' d'' f''>8_\markup { \italic "cresc." } <g'! e'' g''!>8) | % m.8

    % System 3 (m. 9-12)
    <a' f'' a''>8-!\f r8 \tuplet 3/2 { a'16( f'' a'' } | % m.9
    <gis' f'' gis''>8-!) r8 \tuplet 3/2 { gis'16( f'' gis'' } | % m.10
    <a' f'' a''>4-> \tuplet 3/2 { a'16 d'' f'' } | % m.11
    <f' a' d''>8-!) r8 \tuplet 3/2 { <f' a'>16( d'' f'' } | % m.12

    % System 4 (m. 13-15)
    <a' c''! e''>8-!) r8 \tuplet 3/2 { <c'' e''>16( a'' c''' } | % m.13
    <d'' gis'' b''!>8-!) r8 \tuplet 3/2 { <d'' gis''>16( e''' gis'' } | % m.14
    <c'' a''>4.\>) | % m.15
  }
  \alternative {
    {
      % System 4, m. 16a (1st ending)
      \tuplet 3/2 { a'16\!\< b'! c'' } \tuplet 3/2 { cis''16 d'' dis'' } \tuplet 3/2 { e''16 f'' g''!\! } | % m.16a
    }
    {
      % System 5, m. 16b (2nd ending)
      \tuplet 3/2 { a16\!\< gis a } \tuplet 3/2 { c'16 e' gis' } \tuplet 3/2 { a'16 c'' e''\! } | % m.16b
    }
  }

  \repeat volta 2 {
    % System 5 (m. 17-19)
    <a' c'' f'' a''>4\f <a' c'' f'' a''>8 | % m.17
    <c'' f'' c'''>4 <c'' f'' c'''>8 | % m.18
    <g' c'' e'' g''>4.(\sf | % m.19

    % System 6 (m. 20-23)
    <c'' d'' fis'' a''>4.)\fz | % m.20
    <bes' d'' g'' bes''>4 <bes' d'' g'' bes''>8 | % m.21
    <d'' g'' d'''>4 <d'' g'' d'''>8 | % m.22
    <a' d'' fis'' a''>4.\sf~ | % m.23

    % Page 14, System 1 (m. 24-27)
    <a' d'' fis'' a''>4. | % m.24
    <bes' d'' g'' bes''>8-! \tuplet 3/2 { d'16( g' bes' } \tuplet 3/2 { d''16 g'' bes'' } | % m.25
    <d'' f''! a''>8-!) \tuplet 3/2 { d'16( f' a' } \tuplet 3/2 { d''16 f'' a'' } | % m.26
    <d'' f'' gis''>8-!\sf) \tuplet 3/2 { d'16( f' gis' } \tuplet 3/2 { d''16 f'' gis'' } | % m.27

    % System 2 (m. 28-31)
    <bes' e'' g''>8-!\sf) \tuplet 3/2 { e'16( g' bes' } \tuplet 3/2 { e''16 bes' g'' } | % m.28
    <a' d'' f''>8-!\sf) \tuplet 3/2 { f'16( a' d'' } \tuplet 3/2 { f''16 d'' a' } | % m.29
    <gis' d'' f''>8-!\sf) \tuplet 3/2 { d'16( gis' d'' } \tuplet 3/2 { f''16 e'' d'' } | % m.30
    <a' cis''>8-!\ff) <a' cis'' e'' a''>8-! r8 | % m.31

    % System 3 (m. 32-35)
    R4. | % m.32
    <a' f'' a''>8-!\p_\markup { \italic "leggiero." } r8 \tuplet 3/2 { a'16( f'' a'' } | % m.33
    <gis' f'' gis''>8-!) r8 \tuplet 3/2 { gis'16( f'' gis'' } | % m.34
    <a' f'' a''>4-> \tuplet 3/2 { a'16 d'' f'' } | % m.35

    % System 4 (m. 36-40)
    <f' a' d''>8-!) r8 \tuplet 3/2 { f'16( a' d'' } | % m.36
    <e' cis'' e''>8-!) r8 \tuplet 3/2 { e'16( cis'' e'' } | % m.37
    <f' d'' f''>8-!) r8 \tuplet 3/2 { f'16( d'' f'' } | % m.38
    <e' cis'' e''>4.~) | % m.39
    <e' cis'' e''>8( <f' d'' f''>8_\markup { \italic "cresc." } <g'! e'' g''!>8) | % m.40

    % System 5 (m. 41-45)
    <a' f'' a''>8-!\f r8 \tuplet 3/2 { a'16( f'' a'' } | % m.41
    <d'' fis'' a'' d'''>4-> \tuplet 3/2 { <c''! fis''>16 a'' c''' } | % m.42
    <bes' d'' g'' bes''>4.\sf) | % m.43
    \tuplet 3/2 { <bes' d''>16(_\markup { \italic "dimin." } g'' bes'' } \tuplet 3/2 { <a' d''>16 f''! a'' } \tuplet 3/2 { <gis' d''>16 f'' gis'') } | % m.44
    <<
      { <f'' a''>8( <e'' g''!>8 <d'' f''>8) }
      \\
      { a'4.\p }
    >> | % m.45

    % System 6 (m. 46)
    <<
      { e''8( g''8 cis''8) }
      \\
      { <bes'! d''>4 <e' g' a'>8 }
    >> | % m.46
  }
  \alternative {
    {
      % System 6, m. 47a-48a (1st ending)
      <f' a' d''>4.~ | % m.47a
      <f' a' d''>8_\markup { \italic "cresc." } <g' c''! e''>8 <c'' e'' g''>8 | % m.48a
    }
    {
      % System 6, m. 47b-48b (2nd ending)
      <f' a' d''>4.\p~ | % m.47b
      <f' a' d''>8 r8 r8 \bar "|." | % m.48b
    }
  }
}

lower = {
  \clef bass
  \key d \minor
  \time 3/8

  \repeat volta 2 {
    % Page 13, System 1 (m. 1-4)
    \tuplet 3/2 { d,16( d cis } \tuplet 3/2 { d16 f a } d'8-!) | % m.1
    \omit TupletNumber
    \omit TupletBracket
    \tuplet 3/2 { d,16( d cis } \tuplet 3/2 { d16 f gis } d'8-!) | % m.2
    \tuplet 3/2 { d,16( d cis } \tuplet 3/2 { d16 f a } d'8-!) | % m.3
    \tuplet 3/2 { d,16( d cis } \tuplet 3/2 { d16 f a } d'8-!) | % m.4

    % System 2 (m. 5-8)
    \tuplet 3/2 { a,,16( a, gis, } \tuplet 3/2 { a,16 cis e } a8-!) | % m.5
    \tuplet 3/2 { a,,16( a, gis, } \tuplet 3/2 { a,16 d f } a8-!) | % m.6
    \tuplet 3/2 { a,,16 a, gis, } \tuplet 3/2 { a,16 cis e } \tuplet 3/2 { a16 g! f } | % m.7
    \tuplet 3/2 { e16 d cis } \tuplet 3/2 { bes,16 a, gis, } \tuplet 3/2 { g,!16 f, e, } | % m.8

    % System 3 (m. 9-12)
    \tuplet 3/2 { d,16( d cis } \tuplet 3/2 { d16 f a } d'8-!) | % m.9
    \tuplet 3/2 { d,16( d cis } \tuplet 3/2 { d16 f gis } d'8-!) | % m.10
    \tuplet 3/2 { d,16( d cis } \tuplet 3/2 { d16 f a } d'8-!) | % m.11
    \tuplet 3/2 { d,16( d cis } \tuplet 3/2 { d16 f a } d'8-!) | % m.12

    % System 4 (m. 13-15)
    \tuplet 3/2 { e,16( e dis } \tuplet 3/2 { e16 a c'! } e'8-!) | % m.13
    \tuplet 3/2 { e,16( e dis } \tuplet 3/2 { e16 gis b! } e'8-!) | % m.14
    \tuplet 3/2 { a,16 a gis } \tuplet 3/2 { a16 e c } \tuplet 3/2 { a,16 e, c, } | % m.15
  }
  \alternative {
    {
      % System 4, m. 16a (1st ending)
      a,,8 r8 r8 | % m.16a
    }
    {
      % System 5, m. 16b (2nd ending)
      a,,8 r8 r8 | % m.16b
    }
  }

  \repeat volta 2 {
    % System 5 (m. 17-19)
    \tuplet 3/2 { f,16 f c } \tuplet 3/2 { a,16 f, e, } \tuplet 3/2 { f,16 f,, f, } | % m.17
    \tuplet 3/2 { a,16 a f } \tuplet 3/2 { c16 a, gis, } \tuplet 3/2 { a,16 a,, a, } | % m.18
    \tuplet 3/2 { c16 c' g } \tuplet 3/2 { e16 c b,! } \tuplet 3/2 { c16 c, c } | % m.19

    % System 6 (m. 20-23)
    \tuplet 3/2 { a,16 a g } \tuplet 3/2 { fis16 ees d } \tuplet 3/2 { c16 bes, a, } | % m.20
    \tuplet 3/2 { g,16 g d } \tuplet 3/2 { bes,16 g, fis, } \tuplet 3/2 { g,16 g,, g, } | % m.21
    \tuplet 3/2 { bes,,16 d, g, } \tuplet 3/2 { bes,16 d g } \tuplet 3/2 { bes16 a g } | % m.22
    \tuplet 3/2 { d16 d' a } \tuplet 3/2 { fis16 d cis } \tuplet 3/2 { d16 d, d } | % m.23

    % Page 14, System 1 (m. 24-27)
    \tuplet 3/2 { b,!16 a, g, } \tuplet 3/2 { fis,16 ees, d, } \tuplet 3/2 { c,16 bes,, a,, } | % m.24
    \tuplet 3/2 { g,,16( g, g, } g8-!) r8 | % m.25
    \tuplet 3/2 { a,,16( a, a, } a8-!) r8 | % m.26
    \tuplet 3/2 { b,,!16( b,! b, } b!8-!) r8 | % m.27

    % System 2 (m. 28-31)
    \tuplet 3/2 { cis,16( cis cis } cis'8-!) r8 | % m.28
    \tuplet 3/2 { d,16( d d } d'8-!) r8 | % m.29
    \tuplet 3/2 { a,,16( a, a, } a8-!) r8 | % m.30
    \tuplet 3/2 { a,,16 cis, e, } \tuplet 3/2 { a,16 cis e } \tuplet 3/2 { a16 cis' e' } | % m.31

    % System 3 (m. 32-35)
    \tuplet 3/2 { g'!16_\markup { \italic "dimin." } e' cis' } \tuplet 3/2 { a16 e cis } \tuplet 3/2 { a,16 g, e, } | % m.32
    \tuplet 3/2 { d,16( d cis } \tuplet 3/2 { d16 f a } d'8-!) | % m.33
    \tuplet 3/2 { d,16( d cis } \tuplet 3/2 { d16 f gis } d'8-!) | % m.34
    \tuplet 3/2 { d,16( d cis } \tuplet 3/2 { d16 f a } d'8-!) | % m.35

    % System 4 (m. 36-40)
    \tuplet 3/2 { d,16( d cis } \tuplet 3/2 { d16 f a } d'8-!) | % m.36
    \tuplet 3/2 { a,,16( a, gis, } \tuplet 3/2 { a,16 cis e } a8-!) | % m.37
    \tuplet 3/2 { a,,16( a, gis, } \tuplet 3/2 { a,16 d f } a8-!) | % m.38
    \tuplet 3/2 { a,,16 a, gis, } \tuplet 3/2 { a,16 cis e } \tuplet 3/2 { a16 g! f } | % m.39
    \tuplet 3/2 { e16 d cis } \tuplet 3/2 { bes,16 a, gis, } \tuplet 3/2 { g,!16 f, e, } | % m.40

    % System 5 (m. 41-45)
    \tuplet 3/2 { d,16( d cis } \tuplet 3/2 { d16 f a } d'8-!) | % m.41
    \tuplet 3/2 { d,16( d cis } \tuplet 3/2 { d16 fis a } d'8-!) | % m.42
    \tuplet 3/2 { g,,16( g, fis, } \tuplet 3/2 { g,16 bes, d } \tuplet 3/2 { g16 bes d' } | % m.43
    g'8-!) <a,, a,>8( <bes,, bes,>8) | % m.44
    \tuplet 3/2 { a,,16 a, gis, } \tuplet 3/2 { a,16 b,! cis } \tuplet 3/2 { d16 e f } | % m.45

    % System 6 (m. 46)
    \tuplet 3/2 { g16 fis g } \tuplet 3/2 { e16 f! g } \tuplet 3/2 { a16 a, a } | % m.46
  }
  \alternative {
    {
      % System 6, m. 47a-48a (1st ending)
      \tuplet 3/2 { d16 d' cis' } \tuplet 3/2 { d'16 a f } \tuplet 3/2 { d16 a, f, } | % m.47a
      \tuplet 3/2 { d,16 cis, d, } \tuplet 3/2 { c,!16 b,,! c, } \tuplet 3/2 { c16 bes,! g, } | % m.48a
    }
    {
      % System 6, m. 47b-48b (2nd ending)
      \tuplet 3/2 { d16 a f } \tuplet 3/2 { d16 a, f, } \tuplet 3/2 { d,16 a,, f,, } | % m.47b
      d,,8 r8 r8 \bar "|." | % m.48b
    }
  }
}

\score {
  \new PianoStaff <<
    \new Staff = "upper" \upper
    \new Staff = "lower" \lower
  >>
  \layout {}
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "upper" \upper
      \new Staff = "lower" \lower
    >>
  }
  \midi {
    \tempo 4. = 72
  }
}
