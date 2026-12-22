\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 21"
  subtitle = "The same Movement in each Hand"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key d \major
  \time 4/4
  \tempo "Molto Allegro" 2 = 80

  \repeat volta 2 {
    % Page 17, System 1 (m. 1-3)
    \clef bass fis16(\f\< a \clef treble d' fis' a' d'' fis'' a''\! d'''\> fis''' a''' fis''' d''' a'' fis'' d''\! | % m.1
    a'16\p fis' d' \clef bass a) fis16_\markup { \italic "legg." } a fis a g a fis a g a e a | % m.2
    g16(\f\< b \clef treble d' g' b' d'' g'' b''\! d'''\> g''' b''' g''' d''' b'' g'' d''\! | % m.3

    % Page 17, System 2 (m. 4-6)
    b'16\p g' d' \clef bass b) fis16_\markup { \italic "legg." } a fis a fis b g b a b fis b | % m.4
    g16(\f\< b \clef treble e' g' b' e'' g'' b''\! \ottava #1 e'''\> g''' b''' g''' e''' b'' g'' e''\! \ottava #0 | % m.5
    b'16\p g' e' \clef bass b) g16 b g b a b g b a b fis b | % m.6

    % Page 17, System 3 (m. 7-9)
    g16(\f\< b \clef treble e' g' b' e'' g'' b''\! \ottava #1 e'''\> g''' b''' g''' e''' b'' g'' e''\! \ottava #0 | % m.7
    b'16\p g' e' \clef bass b) g16 b g b a d' b d' c'! d' a d' | % m.8
    \clef treble b16(\f\< d' g' b' d'' g'' b'' d'''\! \ottava #1 g'''\> b''' d'''' b''' g''' d''' b'' g''\! \ottava #0 | % m.9

    % Page 17, System 4 (m. 10-12)
    d''16\p b' g' d') b16 d' b d' c'! d' b d' c' d' a d' | % m.10
    b16\f\< d' g' b' d'' g'' b'' d'''\! \ottava #1 g'''\> b''' d'''' b''' g''' d''' b'' g''\! \ottava #0 | % m.11
    d''16\p b' g' d' b16 d' b d' b e' cis'! e' d' e' b e' | % m.12

    % Page 17, System 5 (m. 13-16)
    cis'16\f\< e' a' cis'' e'' a'' cis''' e'''\! \ottava #1 a'''\> cis'''' e'''' d'''' cis'''' b''' a''' gis'''\! | % m.13
    fis'''16_\markup { \italic "dimin." } e''' d''' cis''' \ottava #0 b'' a'' gis'' fis'' e'' d'' cis'' b' a' gis' fis' e' | % m.14
    fis'16\p d' fis' b' d'' fis'' b'' d''' r16 e' gis' b' e'' gis'' b'' e''' | % m.15
    r16 a'16 cis'' e'' a'' cis''' e''' a''' r2 | % m.16
  }

  \repeat volta 2 {
    % Page 18, System 1 (m. 17-19)
    \clef bass fis16\f\< a c'! \clef treble dis' fis' a' c''! dis''\! fis''\> a'' c'''! dis''' \ottava #1 fis''' a''' c''''! a'''\! | % m.17
    fis'''16\p dis''' c'''! a'' \ottava #0 fis'' dis'' c''! a' fis' b' a' b' g' b' e' b' | % m.18
    dis'16 dis'' dis' dis'' e'\< e'' eis' eis'' fis' fis'' a' a'' g' g'' b' b''\! | % m.19

    % Page 18, System 2 (m. 20-22)
    a'16 a'' c''! c'''! b'\> b'' a' a'' g' g'' e'' b' g' e' b g\! | % m.20
    \clef bass e16\f\< g bes cis' \clef treble e' g' bes' cis''\! e''\> g'' bes'' cis''' e''' g''' bes''' g'''\! | % m.21
    e'''16\p cis''' bes'' g'' e'' cis'' bes' g' e' a' g' a' f'! a' d' a' | % m.22

    % Page 18, System 3 (m. 23-25)
    d'16 d'' cis'! cis'' d'\< d'' e' e'' f'! f''! fis' fis'' g' g'' gis' gis''\! | % m.23
    a'16\> cis'' e'' a'' a''' e''' cis''' a'' e'' cis'' a' g'! e' cis' a g\! | % m.24
    \clef bass fis16\f\< d fis a \clef treble d' fis' a' d''\! fis''\> a'' d''' fis''' a''' fis''' d''' a''\! | % m.25

    % Page 18, System 4 (m. 26-28)
    fis''16\p d'' a' fis' d' a fis a d' fis d' g d' a d' c'! | % m.26
    \clef bass b16\f\< g b \clef treble d' g' b' d'' g''\! b''\> d''' \ottava #1 g''' b''' d'''' b''' g''' d'''\! \ottava #0 | % m.27
    b''16\p g'' d'' b' g' d' b d' g' g g' b fis' b e' b | % m.28

    % Page 18, System 5 (m. 29-32)
    a'16\f d' fis' a' d'' fis'' a'' d''' \ottava #1 fis''' a''' d'''' a''' fis'''\> d''' a'' fis'' \ottava #0 | % m.29
    d''16 a' fis' d' fis'\! a a' a cis'\< e' g' a' cis'' e'' g'' cis''\! | % m.30
    d''16\ff a' d'' fis'' a'' d''' fis''' a''' r16 d'' fis'' a'' \ottava #1 d''' fis''' a''' d'''' | % m.31
    r16 d''16 fis'' a'' d''' fis''' a''' d'''' \ottava #0 r2 | % m.32
  }
}

lower = {
  \clef bass
  \key d \major
  \time 4/4

  \repeat volta 2 {
    % Page 17, System 1 (m. 1-3)
    d,16( fis, a, d fis a \clef treble d' fis' a' d'' fis'' d'' a' fis' d' \clef bass a | % m.1
    fis16 d a, fis,) d,16 a, d, a, e, a, dis, a, e, a, cis, a, | % m.2
    d,!16( g, b, d g b \clef treble d' g' b' d'' g'' d'' b' g' d' \clef bass b | % m.3

    % Page 17, System 2 (m. 4-6)
    g16 d b, g,) d,16 a, d, a, dis, b, e, b, fis, b, dis, b, | % m.4
    e,16( g, b, e g b e' g' \clef treble b' e'' g'' e'' b' g' e' b \clef bass | % m.5
    g16 e b, g,) e,16 b, e, b, fis, b, e, b, fis, b, dis, b, | % m.6

    % Page 17, System 3 (m. 7-9)
    e,16( g, b, e g b e' g' \clef treble b' e'' g'' e'' b' g' e' b \clef bass | % m.7
    g16 e b, g,) e,16 b, e, b, fis, d g, d a, d fis, d | % m.8
    g,16( b, d g \clef treble b d' g' b' d'' g'' b'' g'' d'' b' g' d' \clef bass | % m.9

    % Page 17, System 4 (m. 10-12)
    b16 g d b,) g,16 d g, d a, d gis, d a, d fis, d | % m.10
    g,!16 b, d g \clef treble b d' g' b' d'' g'' b'' g'' d'' b' g' d' \clef bass | % m.11
    b16 g d b, g,16 d g, d gis, e a, e b, e gis, e | % m.12

    % Page 17, System 5 (m. 13-16)
    a,16 cis! e a \clef treble cis' e' a' cis'' e'' a'' cis''' b'' a'' gis'' fis'' e'' | % m.13
    d''16 cis'' b' a' gis' fis' e' d' \clef bass cis' b a gis fis e d cis | % m.14
    d8 r8 <b,, b,>8 r8 <e gis b d'>8 r8 <e, e>8 r8 | % m.15
    <a cis'>8 r8 <a, a>8 r8 <a,, a,>4-> r4 | % m.16
  }

  \repeat volta 2 {
    % Page 18, System 1 (m. 17-19)
    dis,16 fis, a, c! dis fis a c'! \clef treble dis' fis' a' c''! dis'' fis'' a'' fis'' | % m.17
    dis''16 c''! a' fis' \clef bass dis' c'! a fis dis b fis b e b g b | % m.18
    fis16 b b, b cis! b d! b dis b fis b e b g b | % m.19

    % Page 18, System 2 (m. 20-22)
    fis16 b a b dis b fis b e b g b e8 r8 | % m.20
    cis,!16 e, g, bes, cis! e g bes \clef treble cis' e' g' bes' cis'' e'' g'' e'' | % m.21
    cis''16 bes' g' e' \clef bass cis' bes g e cis a e a d a f! a | % m.22

    % Page 18, System 3 (m. 23-25)
    bes,16 bes e bes f! a cis a d a d a a, a d a | % m.23
    <a, cis! e a>4 r4 r2 | % m.24
    d,16 fis, a, d fis a \clef treble d' fis' a' d'' fis'' a'' d''' a'' fis'' d'' | % m.25

    % Page 18, System 4 (m. 26-28)
    a'16 fis' d' \clef bass a fis d a, fis, d, d e, d fis, d a, d | % m.26
    g,16 b, d g \clef treble b d' g' b' d'' g'' b'' d''' g''' d''' b'' g'' | % m.27
    d''16 b' g' d' \clef bass b g d b, g, b, e, e fis, dis g, e | % m.28

    % Page 18, System 5 (m. 29-32)
    a,16 fis a d' \clef treble d' fis' a' d'' a'' d''' fis''' d''' a'' fis'' d'' a' \clef bass | % m.29
    fis'16 d' a fis d fis a, fis e g a, g e g a, g | % m.30
    <d fis>8 r8 <d, d>8 r8 <a d' fis' a'>8 r8 <a,, a,>8 r8 | % m.31
    <d' fis'>8 r8 <d, fis, a, d>8 r8 <d,, d,>4-> r4 | % m.32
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
    \tempo 2 = 80
  }
}
