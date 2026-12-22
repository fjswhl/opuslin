\version "2.26.0"

\header {
  title = "Études enfantines, Op. 37 — No. 37"
  composer = "Henry Lemoine (1786-1854)"
  tagline = ##f
}

rh = {
  \clef treble
  \key c \major
  \time 6/8
  \tempo "Moderato" 4. = 56

  \repeat segno 2 {
    <c'' e''>2.\f^\markup { \italic "ten." }_\markup { \italic "legato e sosten." } | % m.1
    r8 <c'' e''>8(\< <d'' f''>8 <e'' g''>8 <f'' a''>8 <e'' g''>8\! | % m.2
    <d'' g''>2.)^\markup { \italic "ten." } | % m.3
    r8 <b' d''>8( <c'' e''>8 <d'' f''>8 <b' g''>8 <d'' f''>8 | % m.4

    <c'' e''>2.)^\markup { \italic "ten." } | % m.5
    r8 <e'' c'''>8-.( <d'' b''>8-. <c'' a''>8-. <d'' b''>8-. <c'' a''>8-.) | % m.6
    <b' g''>2.^\markup { \italic "ten." } | % m.7
    r8 <e'' c'''>8-.( <d'' b''>8-. <c'' a''>8-. <c'' e''>8-. <c'' fis''>8-.) | % m.8
    <b' g''>2.^\markup { \italic "ten." } | % m.9

    r8 b'8( <a' c''>8 <b' d''>8 <c'' e''>8 <d'' f''!>8 | % m.10
    <c'' e''>2.)\f^\markup { \italic "ten." } | % m.11
    r8 <c'' e''>8(\< <d'' f''>8 <e'' g''>8 <f'' a''>8 <e'' g''>8\! | % m.12
    <d'' g''>2.)\f^\markup { \italic "ten." } | % m.13
    r8 <b' d''>8(\< <c'' e''>8 <d'' f''>8 <b' g''>8 <d'' f''>8\! | % m.14

    <c'' e''>2.)\f^\markup { \italic "ten." } | % m.15
    r8 e''8( <d'' f''>8 <e'' g''>8 <f'' a''>8 <g'' bes''>8 | % m.16
    <f'' a''>2.)\f^\markup { \italic "ten." } | % m.17
    r8 <a'' f'''>8-.( <g'' e'''>8-. <f'' d'''>8-. <g'' e'''>8-. <f'' d'''>8-.) | % m.18
    <e'' c'''>2.\f^\markup { \italic "ten." } | % m.19

    \voiceOne
    r8^\markup { \italic "poco rall. e dim." } f''!8( e''8 d''8 a'8 b'8) | % m.20
    \oneVoice
    c''8( g'8 <b' e''>16 d''16 c''8 g'8 <b' e''>16 d''16) | % m.21
    <b' d''>4.->( c''8-.) r8 r8 | % m.22
    \volta 2 \fine
    \volta 1 {
      e'''16-.\p_\markup { \italic "a tempo" } d'''16-. c'''16-. b''16-. a''16-. gis''16-. a''16-. e''16-. d''16-. c''16-. b'16-. a'16-. | % m.23
    e'''16-. d'''16-. c'''16-. b''16-. a''16-. gis''16-. a''16-. e''16-. d''16-. c''16-. b'16-. a'16-. | % m.24
    gis'16-.\f a'16-. b'16-. c''16-. d''16-. r16 gis''16-.\p a''16-. b''16-. c'''16-. d'''16-. r16 | % m.25

    gis'16-.\f a'16-. b'16-. c''16-. d''16-. r16 gis''16-.\p a''16-. b''16-. c'''16-. d'''16-. b''16-. | % m.26
    e'''16-.\f d'''16-. c'''16-. b''16-. a''16-. gis''16-. a''16-.\> e''16-. d''16-. c''16-. b'16-. a'16-.\! | % m.27
    e'''16-.\f d'''16-. c'''16-. b''16-. a''16-. gis''16-. a''16-.\> e''16-. d''16-. c''16-. b'16-. a'16-.\! | % m.28
    f''16-.\p e''16-. d''16-. c''16-. b'16-. r16 d''16-. c''16-. b'16-. a'16-. gis'16-. r16 | % m.29

    a'16-. b'16-. c''16-. b'16-. a'16-. r16 a''16-._\markup { \italic "cresc." } b''16-. c'''16-. b''16-. a''16-. r16 | % m.30
    f'''16-.\f e'''16-. d'''16-. c'''16-. b''16-. r16 d'''16-. c'''16-. b''16-. a''16-. gis''16-. r16 | % m.31
    a''16-. b''16-. c'''16-. b''16-. a''16-. r16 a'''4.^\markup { \italic "ten." } | % m.32
    gis''16-. a''16-. b''16-. a''16-. gis''16-. r16 gis'''4.^\markup { \italic "ten." }_\markup { \italic "dim." } | % m.33
      g''!16-. a''16-. b''16-. a''16-. g''16-. r16 g'4.\fermata_\markup { \italic "rall." } | % m.34
    }
  }
}

lh = {
  \clef bass
  \key c \major
  \time 6/8

  \repeat segno 2 {
    c,16( e,16 f,16 g,16 a,16 b,16 c16 e16 f16 g16 a16 b16 | % m.1
    c'4.-> c8-.) r8 r8 | % m.2
    g,16( b,16 c16 d16 e16 fis16 g16 b16 c'16 d'16 e'16 fis'16 | % m.3
    g'4.-> g8-.) r8 r8 | % m.4

    c16( e16 f!16 g16 a16 b16 \clef treble c'16 e'16 f'16 g'16 a'16 b'16 | % m.5
    c''4.-> c'8-.) r8 r8 \clef bass | % m.6
    d,16( g,16 a,16 b,16 c16 cis16 d16 g16 a16 b16 c'!16 cis'16 | % m.7
    d'4.-> d8-.) r8 r8 | % m.8
    g,16( b,16 c16 d16 e16 fis16 g16 b16 c'16 d'16 e'16 fis'16 | % m.9

    g'4.-> g8-.) r8 r8 | % m.10
    c,16( e,16 f,16 g,16 a,16 b,16 c16 e16 f16 g16 a16 b16 | % m.11
    c'4.-> c8-.) r8 r8 | % m.12
    g,16( b,16 c16 d16 e16 fis16 g16 b16 c'16 d'16 e'16 fis'16 | % m.13
    g'4.-> g8-.) r8 r8 | % m.14

    c16( e16 f!16 g16 a16 b16 \clef treble c'16 e'16 f'16 g'16 a'16 b'16 | % m.15
    c''4.-> c'8-.) r8 r8 \clef bass | % m.16
    f,16( a,16 bes,16 c16 d16 e16 f16 a16 bes16 c'16 d'16 e'16 | % m.17
    f'4.-> f8-.) r8 r8 | % m.18
    g,16( c16 d16 e16 f16 fis16 g16 c'16 d'16 e'16 \change Staff = "rh" \voiceTwo f'!16 fis'16) | % m.19

    g'8->( a'8 g'8 fis'8 f'!8 d'8) | % m.20
    \change Staff = "lh" \oneVoice
    <c' e'>4( <g f'>8 <c' e'>4 <g f'>8) | % m.21
    <g f'>4.->( <c' e'>8-.) r8 r8 | % m.22
    \volta 2 \fine
    \volta 1 {
      a,8-. r8 <e a c'>8-. <e a c'>4-^ r8 | % m.23
    a,8-. r8 <e a c'>8-. <e a c'>4-^ r8 | % m.24
    <e b d'>8-. r8 <g! b d'>8-. <e b d'>8-. r8 <g b d'>8-. | % m.25

    <e b d'>8-. r8 <g b d'>8-. <e b d'>4.^\markup { \italic "ten." } | % m.26
    a,8-. r8 <e a c'>8-. <e a c'>4-^ r8 | % m.27
    a,8-. r8 <e a c'>8-. <e a c'>4-^ r8 | % m.28
    <d f b>8-. r8 <d f b>8-. <e b d'>8-. r8 <e b d'>8-. | % m.29

    <e a c'>8-. r8 <e a c'>8-. <c e a>8-. r8 <c e a>8-. | % m.30
    <d f b>8-. r8 <d f b>8-. <e b d'>8-. r8 <e b d'>8-. | % m.31
    <f a>2.^\markup { \italic "ten." } | % m.32
    <f b>2.^\markup { \italic "ten." }~ | % m.33
      <f b d'>2.\fermata | % m.34
    }
  }
}

music = \new PianoStaff <<
  \new Staff = "rh" \rh
  \new Staff = "lh" \lh
>>

\score {
  \music
  \layout {}
}

\score {
  \unfoldRepeats \music
  \midi {
    \tempo 4. = 56
  }
}
