\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 43"
  subtitle = "Skill in the Passing under of the Thumb"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key d \major
  \time 3/4
  \tempo "Allegro vivace" 4 = 116

  % Page 1 (p. 31), Repeat 1 (m. 1-8a/8b)
  \repeat volta 2 {
    % System 1 (m. 1-2)
    \tuplet 6/4 { fis''16(\p a'' d''' a'' fis''' a'' } \tuplet 6/4 { a'''16 a'' fis''' a'' d''' a'' } \tuplet 6/4 { fis''16 a'' d'' a'' a' a'') } | % m.1
    \omit TupletNumber
    \omit TupletBracket
    \tuplet 6/4 { e''16( a'' cis''' a'' g''' a'' } \tuplet 6/4 { a'''16 a'' g''' a'' e''' a'' } \tuplet 6/4 { g''16 a'' e'' a'' cis'' a'') } | % m.2

    % System 2 (m. 3-4)
    \tuplet 6/4 { fis''16( a'' d''' a'' fis''' a'' } \tuplet 6/4 { a'''16 a'' fis''' a'' d''' a'' } \tuplet 6/4 { fis''16 a'' d'' a'' a' a'') } | % m.3
    \tuplet 6/4 { fis''16( a'' a' a'' e'' a'' } \tuplet 6/4 { d''16 a'' a' a'' g'' e'' } \tuplet 6/4 { cis''16 a' g' a' e' a') } | % m.4

    % System 3 (m. 5-6)
    \tuplet 6/4 { fis'16(_\markup { \italic "cresc." } a' d'' a' fis'' a' } \tuplet 6/4 { a''16 a' e'' a' d'' a' } \tuplet 6/4 { b''16 b' gis'' b' e'' b' } | % m.5
    \tuplet 6/4 { e'''16 e'' cis''' e'' a'' e'' } \tuplet 6/4 { a'''16\sf\> a'' dis''' a'' c'''! a'' } \tuplet 6/4 { dis''16 a'' c''! a'' a' a'')\! } | % m.6

    % System 4 (m. 7)
    \tuplet 6/4 { dis''16(\p e'' a'' e'' cis''' a'' } \ottava #1 \tuplet 6/4 { e'''16 cis''' a''' e''' cis'''' a''' } \tuplet 6/4 { e''''16 e''' d'''' e''' b''' e''') } | % m.7
  }
  \alternative {
    {
      \tuplet 6/4 { a'''16 e''' e'''' e''' cis'''' e''' } \tuplet 6/4 { a'''16 e''' cis''' e''' a'' e''' } \ottava #0 \tuplet 6/4 { g''!16 a'' e'' g'' cis'' a'' } | % m.8a
    }
    {
      \ottava #1
      \tuplet 6/4 { a'''16 e''' e'''' e''' cis'''' e''' } \tuplet 6/4 { a'''16 e''' cis''' e''' a'' e''' } \ottava #0 \tuplet 6/4 { e''16 a'' cis'' e'' a' cis'' } | % m.8b
    }
  }

  % Repeat 2 (m. 9-16a/16b)
  \repeat volta 2 {
    % System 5 (m. 9-10)
    \tuplet 6/4 { e''16(\p e' cis' e' a e' } \tuplet 6/4 { cis'16_\markup { \italic "cresc." } e' a' cis'' e'' cis'' } \tuplet 6/4 { fis''16 fis' dis'' fis' b' fis') } | % m.9
    \tuplet 6/4 { g''16( g' e' g' b g' } \tuplet 6/4 { e'16 g' b' e'' g'' e'' } \tuplet 6/4 { a''16 a' g'' a' e'' a') } | % m.10

    % System 6 (m. 11-12)
    \tuplet 6/4 { b''16(\f b' g' b' d' b' } \tuplet 6/4 { g'16 b' d'' g'' b'' g'' } \tuplet 6/4 { d'''16 eis'' b'' eis'' g'' eis'') } | % m.11
    \tuplet 6/4 { ais''16( fis'' e''' fis'' cis''' fis'' } \tuplet 6/4 { ais''16\sf\> fis'' cis'' fis'' ais' fis'' } \tuplet 6/4 { fis'16 fis'' ais' fis'' cis'' fis'')\! } | % m.12

    % Page 2 (p. 32), System 1 (m. 13-14)
    \tuplet 6/4 { dis'16(\p fis'' a'! fis'' b' fis'' } \tuplet 6/4 { dis''16 fis'' b' fis'' a' fis'' } \tuplet 6/4 { gis'16 e'' b' e'' e' e'') } | % m.13
    \tuplet 6/4 { cis'16( e'' g'! e'' a' e'' } \tuplet 6/4 { cis''16 e'' a' e'' g' e'' } \tuplet 6/4 { fis'16 d'' a' d'' d' d'') } | % m.14

    % System 2 (m. 15)
    \tuplet 6/4 { d''16( g'' d''' g'' b'' g'' } \tuplet 6/4 { a''16 a' fis' a' d' a' } \tuplet 6/4 { cis''!16 g' e' g' cis' g') } | % m.15
  }
  \alternative {
    {
      \tuplet 6/4 { d''16 fis' a' d'' fis'' d'' } \tuplet 6/4 { a''16\< fis'' d''' a'' a''' fis'''\! } \tuplet 6/4 { d'''16\> a'' fis'' d'' a' fis''\! } | % m.16a
    }
    {
      \tuplet 6/4 { d'16\< fis' a' d'' fis'' a''\! } \tuplet 6/4 { d'''16\> fis''' eis''' fis''' g''' fis'''\! } \tuplet 6/4 { e'''!16 cis''' ais'' fis'' e'' cis'' } | % m.16b
    }
  }

  % System 3 (m. 17-18)
  \tuplet 6/4 { fis'16(\p_\markup { \italic "dolce." } fis'' b' fis'' d'' fis'' } \tuplet 6/4 { b''16 fis'' d''' fis'' b'' fis'' } \tuplet 6/4 { d''16 fis'' b' fis'' fis' fis'') } | % m.17
  \tuplet 6/4 { fis'16( fis'' cis'' fis'' e'' fis'' } \tuplet 6/4 { cis'''16 fis'' e''' fis'' cis''' fis'' } \tuplet 6/4 { e''16 fis'' cis'' fis'' fis' fis'') } | % m.18

  % System 4 (m. 19-20)
  \tuplet 6/4 { fis'16( fis'' b' fis'' d'' fis'' } \tuplet 6/4 { b''16 fis'' d''' fis'' cis''' fis'' } \tuplet 6/4 { b''16 eis'' gis'' eis'' gis'' eis'' } | % m.19
  \tuplet 6/4 { ais''16 fis'' cis''' ais'' e''' cis''' } \tuplet 6/4 { ais''16 e''' cis''' e''' fis'' e''' } \tuplet 6/4 { e''!16 e''' fis'' e''' e'' e''') } | % m.20

  % System 5 (m. 21-22)
  \tuplet 6/4 { d''16( fis''' fis'' fis''' b'' fis''' } \tuplet 6/4 { d'''16\< fis''' cis''' fis''' b'' fis''' } \tuplet 6/4 { a''!16 fis''' b'' fis''' a'' fis''' } | % m.21
  \tuplet 6/4 { e''16 g''' g'' g''' b'' g'''\! } \tuplet 6/4 { e'''16\> g''' d''' g''' b'' g''' } \tuplet 6/4 { g''16 g''' fis'' fis''' e'' e''')\! } | % m.22

  % System 6 (m. 23-25)
  \tuplet 6/4 { d''16(\p fis''' fis'' fis''' a'' fis''' } \tuplet 6/4 { d'''16 fis''' a'' fis''' fis'' fis''' } \tuplet 6/4 { e''16 gis'' d'' a'' cis'' a'') } | % m.23
  \tuplet 6/4 { b'16(^\markup { \italic "poco calando." }\< b'' d'' b'' fis'' b'' } \tuplet 6/4 { bes'16 bes'' d''\! bes''\> g'' bes'' } \tuplet 6/4 { a'16 a'' d'' a'' g'' a'')\! } | % m.24
  \tuplet 6/4 { fis''16(\p a'' d''' a'' fis''' a'' } \tuplet 6/4 { a'''16 a'' fis''' a'' d''' a'' } \tuplet 6/4 { fis''16 a'' d'' a'' a' a'') } | % m.25

  % Page 3 (p. 33), System 1 (m. 26-28)
  \tuplet 6/4 { e''16( a'' cis''' a'' g''' a'' } \tuplet 6/4 { a'''16 a'' g''' a'' e''' a'' } \tuplet 6/4 { g''16 a'' e'' a'' cis'' a'') } | % m.26
  \tuplet 6/4 { fis''16( a'' d''' a'' fis''' a'' } \tuplet 6/4 { a'''16 a'' fis''' a'' d''' a'' } \tuplet 6/4 { fis''16 a'' d'' a'' a' a'') } | % m.27
  \tuplet 6/4 { fis''16( a'' a' a'' e'' a'' } \tuplet 6/4 { d''16 a'' a' a'' g'' e'' } \tuplet 6/4 { cis''16 a' g' a' e' a') } | % m.28

  % System 2 (m. 29-31)
  \tuplet 6/4 { fis'16(_\markup { \italic "cresc." } a' d'' a' fis'' a' } \tuplet 6/4 { a''16 a' e'' a' d'' a' } \tuplet 6/4 { ais''16 ais' fis'' ais' e'' ais' } | % m.29
  \tuplet 6/4 { b''16 b' fis'' b' d'' b' } \tuplet 6/4 { d'''16\fz\> d'' b'' d'' f''! d'' } \tuplet 6/4 { b'16 d'' f'! d'' d' d'')\! } | % m.30
  \tuplet 6/4 { fis'!16(\p a' d'' fis''! a'' d''' } \ottava #1 \tuplet 6/4 { fis'''16 a'' a''' a'' g''' a'' } \tuplet 6/4 { f'''!16 a'' b'' a'' cis''' a'') } | % m.31

  % System 3 (m. 32-34)
  \tuplet 6/4 { e'''16(\< d''' e''' g''' fis''' e'''\! } \tuplet 6/4 { b''16\sf\> d'''' b'' d'''' b'' d'''' } \tuplet 6/4 { ais''16 cis'''' ais'' cis'''' ais'' cis'''')\! } | % m.32
  \tuplet 6/4 { a''!16 c''''! a'' c'''' a'' c'''' } \tuplet 6/4 { gis''16 b''' gis'' b''' gis'' b''' } \tuplet 6/4 { g''!16 bes''' g'' bes''' g'' bes''' } | % m.33
  \tuplet 6/4 { fis''16 a''' fis'' a''' fis'' a''' } \tuplet 6/4 { e''16 g''' e'' g''' e'' g''' } \tuplet 6/4 { d''16 fis''' d'' fis''' d'' fis''' } | % m.34

  % System 4 (m. 35-37)
  \tuplet 6/4 { e''16(\p e''' g'' e''' b'' e''' } \tuplet 6/4 { d''16 d''' fis'' d''' a'' d''' } \tuplet 6/4 { cis''16 cis''' e'' cis''' g'' cis''') } | % m.35
  \tuplet 6/4 { d''16\< fis'' a'' d''' fis''' a'''\! } \tuplet 6/4 { b''16\fz\> d'''' b'' d'''' b'' d'''' } \tuplet 6/4 { ais''16 cis'''' ais'' cis'''' ais'' cis''''\! } | % m.36
  \tuplet 6/4 { a''!16 c''''! a'' c'''' a'' c'''' } \tuplet 6/4 { gis''16 b''' gis'' b''' gis'' b''' } \tuplet 6/4 { g''!16 bes''' g'' bes''' g'' bes''' } | % m.37

  % System 5 (m. 38-40)
  \tuplet 6/4 { fis''16 a''' fis'' a''' fis'' a''' } \tuplet 6/4 { e''16 g''' e'' g''' e'' g''' } \tuplet 6/4 { dis''16 fis''' dis'' fis''' dis'' fis''' } | % m.38
  \tuplet 6/4 { b'''16(\p b'' g''' b'' e''' b'' } \tuplet 6/4 { a'''16 a'' fis''' a'' d''' a'' } \tuplet 6/4 { g'''16 g'' e''' g'' cis''' g'') } | % m.39
  \tuplet 6/4 { d'''16(_\markup { \italic "dolce." } fis'' a'' d''' fis''' a'' } \tuplet 6/4 { a'''16 a'' fis'' a'' d'' a'' } \tuplet 6/4 { cis''16 a'' g''' a'' cis''' a'') } | % m.40

  % System 6 (m. 41-43)
  \tuplet 6/4 { d'''16( fis'' a'' d''' fis''' a'' } \tuplet 6/4 { a'''16 a'' fis'' a'' d'' a'' } \tuplet 6/4 { cis''16 a'' g''' a'' cis''' a'') } | % m.41
  \tuplet 6/4 { d'''16(\pp fis'' a'' d''' fis''' a'' } \tuplet 6/4 { a'''16 fis''' d''' a'' fis'' d'' } \ottava #0 \tuplet 6/4 { a'16 fis' d' \clef bass a fis a } | % m.42
  d8) r8 \clef treble <d'' fis'' a'' d'''>8-!\ff r8 r4 \bar "|." | % m.43
}

lower = {
  \clef bass
  \key d \major
  \time 3/4

  % Page 1 (p. 31), Repeat 1 (m. 1-8a/8b)
  \repeat volta 2 {
    % System 1 (m. 1-2)
    <d, d>8\sustainOn r8 <d' fis'>4( a8) r8\sustainOff | % m.1
    <cis, cis>8\sustainOn r8 <e' g'>4( a8) r8\sustainOff | % m.2

    % System 2 (m. 3-4)
    <d, d>8\sustainOn r8 <d' fis'>4( a8) r8\sustainOff | % m.3
    <a, d fis a>4(\> <a, cis e a>8)\! r8 r4 | % m.4

    % System 3 (m. 5-6)
    <d, d>4 <d fis a>4 <d e gis b>4 | % m.5
    <cis e a>4 <fis, c! dis fis>2 | % m.6

    % System 4 (m. 7)
    <e, e>8 r8 <e a cis' e'>4 <e gis d'>4 | % m.7
  }
  \alternative {
    {
      <a cis'>8 r8 <a, cis e a>8 r8 r4 | % m.8a
    }
    {
      <a cis'>8 r8 <a, cis e a>8 r8 r4 | % m.8b
    }
  }

  % Repeat 2 (m. 9-16a/16b)
  \repeat volta 2 {
    % System 5 (m. 9-10)
    <a,, a,>4( <g,,! g,!>4 <fis,, fis,>4 | % m.9
    <e,, e,>4) <e, e>4( <d, d>4 | % m.10

    % System 6 (m. 11-12)
    <g, g>4) <g,, g,>4 <g, b, g>4 | % m.11
    <fis, cis e>8 r8 <fis,, fis,>2 | % m.12

    % Page 2 (p. 32), System 1 (m. 13-14)
    <b,, b,>4 <b, fis b>4( <e b d'!>4) | % m.13
    <a,, a,>4 <a, e a>4( <d a c'!>4) | % m.14

    % System 2 (m. 15)
    <g, d g>4 <a, d fis a>4 <a, e g a>4 | % m.15
  }
  \alternative {
    {
      <d, a, d fis>4 r4 r4 | % m.16a
    }
    {
      <d, a, d fis>8 r8 <d' fis'>4 <fis, ais, cis fis>4 | % m.16b
    }
  }

  % System 3 (m. 17-18)
  <b, d fis b>8\sustainOn r8 <fis b d'>4 <fis b d'>4\sustainOff | % m.17
  <ais, ais>4\sustainOn <fis cis' e'>4 <fis cis' e'>4\sustainOff | % m.18

  % System 4 (m. 19-20)
  <b, d b>4\sustainOn <b d'>4 <g, b, g>4\sustainOff | % m.19
  <fis, fis>4\sustainOn <fis ais cis'>4 <ais fis'>4\sustainOff | % m.20

  % System 5 (m. 21-22)
  <b, b>4 \clef treble <b d' fis' b'>4 <b dis' fis' a'>4 \clef bass | % m.21
  <e e'>4 \clef treble <e' g' b' e''>4 \clef bass <g b e'>4 | % m.22

  % System 6 (m. 23-25)
  <a, a>4 <a d' fis' a'>4 <a, e a>4 | % m.23
  <b, d b>4( <c! e c'!>4 <cis! e a cis'!>4) | % m.24
  <d, d>8\sustainOn r8 <d' fis'>4( a8) r8\sustainOff | % m.25

  % Page 3 (p. 33), System 1 (m. 26-28)
  <cis, cis>8\sustainOn r8 <e' g'>4( a8) r8\sustainOff | % m.26
  <d, d>8\sustainOn r8 <d' fis'>4( <fis a>8) r8\sustainOff | % m.27
  <a, d fis a>4(\> <a, cis e a>8)\! r8 r4 | % m.28

  % System 2 (m. 29-31)
  <d, d>4( <fis a d'>4 <cis e fis cis'>4 | % m.29
  <b, d fis b>4 <gis, d f! gis>2) | % m.30
  <a, d fis! a>4 \clef treble <a d' fis' a'>4 <a e' g' a'>4 | % m.31

  % System 3 (m. 32-34)
  <d' fis'>8 r8
  <<
    { \voiceOne <b' d''>4( <ais' cis''>4 | <a'! c''!>4 <gis' b'>4 <g'! bes'>4) | <fis' a'>4 }
    \new Voice { \voiceTwo d'2~ | d'2.~ | d'4 }
  >> \oneVoice % m.32-34 beat 1
  \clef bass <ais, cis e ais>4( <b, fis b>4) | % m.34

  % System 4 (m. 35-37)
  <g, b, e g>8\arpeggio-. r8 <a, d fis a>8\arpeggio-. r8 <a, e g a>8\arpeggio-. r8 | % m.35
  <d, a, d fis>8 r8 \clef treble
  <<
    { \voiceOne <b' d''>4( <ais' cis''>4 | <a'! c''!>4 <gis' b'>4 <g'! bes'>4) | <fis' a'>4 }
    \new Voice { \voiceTwo d'2~ | d'2.~ | d'4 }
  >> \oneVoice % m.36-38 beat 1
  \clef bass <ais, cis e ais>4( <a,! c! dis a!>4) | % m.38

  % System 5 (m. 39-40)
  <g, b, e g>8\arpeggio-. r8 <a, d fis a>8\arpeggio-. r8 <a, e g a>8\arpeggio-. r8 | % m.39
  <d, d>4 <a d' fis'>4 <a,, a,>4( | % m.40

  % System 6 (m. 41-43)
  <d, d>4) <a d' fis'>4 <a,, a,>4( | % m.41
  <d, d>8)\sustainOn r8 \clef treble <d' fis' a' d''>8 r8 \clef bass r4 | % m.42
  <d,, d,>8 r8 <d, a, d fis>8-! r8 r4\sustainOff \bar "|." | % m.43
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
    \tempo 4 = 116
  }
}
