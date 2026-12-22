\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 28"
  subtitle = "A quiet Hand, the Fingers active to the utmost"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key b \minor
  \time 3/2
  \set Staff.beamExceptions = #'()
  \set Staff.baseMoment = #(ly:make-moment 1/4)
  \set Staff.beatStructure = 1,1,1,1,1,1
  \tempo "Allegro vivace." 4 = 144

  <fis' b' d'' fis''>2\f r2 <fis' b' d'' fis''>4 <fis' b' d'' fis''>4 | % m.1
  <fis' cis'' e'' fis''>2 r2 <fis' cis'' e'' fis''>4 <fis' cis'' e'' fis''>4 | % m.2
  <c''! dis'' fis'' c'''!>1 <c'' dis'' fis'' c'''>4 <c'' dis'' fis'' c'''>4 | % m.3
  <g' b' e'' b''>1. | % m.4
  <eis'' b'' d'''>1\sf <b' eis'' b''>4 <b' eis'' b''>4 | % m.5
  <fis'' b'' d''' fis'''>1\fz <e''! fis'' cis''' e'''!>4 <d'' fis'' b'' d'''>4 | % m.6
  <fis'' b'' fis'''>4( <e'' e'''>4) <d'' g'' d'''>4( <cis'' cis'''>4) <b' e'' fis'' b''>4( <ais' ais''>4) | % m.7
  <b' d'' fis'' b''>1 r2 | % m.8
  <fis' b' d'' fis''>2 r2 <fis' b' d'' fis''>4 <fis' b' d'' fis''>4 | % m.9
  <gis' d'' f''! gis''>1 <gis' d'' f'' gis''>4 <gis' d'' f'' gis''>4 | % m.10
  <a' d'' fis''! a''>1 <a' d'' fis'' a''>4 <a' d'' fis'' a''>4 | % m.11
  <b' d'' e'' b''>1. | % m.12

  <e'' a'' cis''' e'''>2_\markup { \italic "più" \dynamic "f" } <a'' cis''' e''' a'''>2 \ottava #1 <cis''' e''' a''' cis''''>2 | % m.13
  <d''' fis''' a''' d''''>2 <b'' d''' g''' d''''>2 <gis'' d''' f'''! gis'''>2 | % m.14
  <a'' d''' fis'''! a'''>1\ff \ottava #0 <g'' cis''' e''' a'''>2 | % m.15
  <fis'' a'' d''' fis'''>2 r2 r2 | % m.16
  \ottava #1
  <d'' fis'' a'' d'''>2\p <fis'' a'' d''' fis'''>2 <a'' d''' fis''' a'''>2 | % m.17
  <e''' gis''' b''' e''''>1-> <b'' e''' gis''' b'''>2 | % m.18
  <gis'' b'' e''' gis'''>2 <b'' e''' gis''' b'''>2 <e''' gis''' b''' e''''>2 | % m.19
  <cis''' e''' a''' cis''''>1_\markup { \italic "cresc." } \ottava #0 <cis'' e'' a'' cis'''>4 <cis'' e'' a'' cis'''>4 | % m.20
  <fis'' ais'' cis''' fis'''>1\sf <e'' ais'' cis''' fis'''>2 | % m.21
  <e'' gis'' b'' d'''>1\sf <fis'' b'' d'''>2 | % m.22
  <cis'' g'' cis'''>2 <d'' gis'' d'''>2 <b' d'' gis'' b''>2 | % m.23
  <ais' cis'' e'' ais''>1 r2 | % m.24

  <fis' b' d'' fis''>2\f r2 <fis' b' d'' fis''>4 <fis' b' d'' fis''>4 | % m.25
  <fis' cis'' e'' fis''>2 r2 <fis' cis'' e'' fis''>4 <fis' cis'' e'' fis''>4 | % m.26
  <c''! dis'' fis'' c'''!>1 <c'' dis'' fis'' c'''>4 <c'' dis'' fis'' c'''>4 | % m.27
  <g' b' e'' b''>1. | % m.28
  <eis'' b'' d'''>1\sf <b' eis'' b''>4 <b' eis'' b''>4 | % m.29
  <fis'' b'' d''' fis'''>1\sf <e''! fis'' cis''' e'''!>4 <d'' fis'' b'' d'''>4 | % m.30
  <<
    { \voiceOne g''2 fis''2 <e'' fis''>2 }
    \new Voice { \voiceTwo <d'' d'''>4^( <cis'' cis'''>4) <cis'' cis'''>4^( <b' b''>4) <b' b''>4^( <ais' ais''>4) }
  >> \oneVoice | % m.31
  <b' dis'' fis'' b''>2.\f <b' dis'' fis'' b''>4 <b' dis'' fis'' b''>4 <b' dis'' fis'' b''>4 | % m.32
  <g'' b'' e''' g'''>1\sf <cis'' e'' g'' ais''>2 | % m.33
  <b' dis'' fis'' b''>2.\f <b' dis'' fis'' b''>4 <b' dis'' fis'' b''>4 <b' dis'' fis'' b''>4 | % m.34
  <g'' b'' e''' g'''>1\sf <cis'' e'' g'' ais''>2 | % m.35

  <b' dis'' fis'' b''>2\ff \clef bass b,16 dis fis dis b fis \clef treble dis' b fis' dis' b' fis' dis'' b' fis'' dis'' | % m.36
  b''16 fis'' dis''' b'' \ottava #1 fis''' dis''' b''' fis''' dis'''' b''' fis''' b''' dis''' fis''' b'' dis''' \ottava #0 fis'' b'' dis'' fis'' b' dis'' fis' b' | % m.37
  dis'16 fis' b dis' \clef bass fis b dis fis b,8 r8 \clef treble <b' dis'' fis'' b''>8\arpeggio r8 <dis'' fis'' b'' dis'''>8\arpeggio r8 \ottava #1 <fis'' b'' dis''' fis'''>8\arpeggio r8 | % m.38
  <b'' dis''' fis''' b'''>8\arpeggio\sf r8 \ottava #0 r4 <b' dis'' fis'' b''>8\arpeggio\sf r8 r4 r2\fermata \bar "|." | % m.39
}

lower = {
  \clef bass
  \key b \minor
  \time 3/2
  \set Staff.beamExceptions = #'()
  \set Staff.baseMoment = #(ly:make-moment 1/4)
  \set Staff.beatStructure = 1,1,1,1,1,1

  b,,16 d, fis, b, d fis b d' \clef treble fis' b' d' fis' \clef bass b d' fis b d fis b, d fis, b, d, fis, | % m.1
  ais,,16 cis, fis, ais, cis fis ais cis' fis' ais' cis' fis' ais cis' fis ais cis fis ais, cis fis, ais, cis, fis, | % m.2
  c,!16 dis, fis, a,! dis fis a! c'! dis' fis' c' dis' a c' fis a dis fis c! dis a, c fis, a, | % m.3
  b,,16 e, g, b, e g b e' g' b' e' g' b e' g b e g b, e g, b, e, g, | % m.4
  g,,16 b,, d, g, b, d g b d' g' b d' g b d g b, d g, b, d, g, b,, d, | % m.5
  fis,,16 b,, d, fis, b,, d, fis, b, d, fis, b, d fis, b, d fis gis, b, d gis b, d gis b | % m.6
  <<
    {
      \mergeDifferentlyHeadedOn
      fis16[ fis' b fis'] d'[ fis' b fis'] fis[ g' e' g'] cis'[ g' e' g'] fis[ fis' e' fis'] cis'[ fis' e' fis']
    }
    \\
    {
      fis2 fis2 fis2
    }
  >> | % m.7
  b16 fis' d' b fis d' b fis d b fis d b, fis d b, fis, d b, fis, d, b, fis, d, | % m.8
  b,,16 d, fis, b, d fis b d' \clef treble fis' b' d' fis' \clef bass b d' fis b d fis b, d fis, b, d, fis, | % m.9
  bes,,16 d, f,! bes, d f! bes d' f'! d' bes d' f bes d f bes, d f, bes, d, f, bes,, d, | % m.10
  a,,16 d, fis,! a, d fis! a d' fis'! d' a d' fis a d fis a, d fis, a, d, fis, a,, d, | % m.11
  gis,,16 b,, d, gis, b, d gis b e' b gis b e gis b, e gis, b, e, gis, b,, e, gis,, b,, | % m.12

  g,,!16 cis, e, g,! cis a, e cis g, g e g a, cis g, a, e, e cis e g, a, e, g, | % m.13
  d,16 d a, d fis, a, d, a, b,, b, g, b, d, g, b,, d, bes,, bes, f,! bes, d, f, bes,, d, | % m.14
  a,,16 d, fis,! a, d fis! a d' fis' a' d' fis' a d' fis a a, a g e cis a, g, e, | % m.15
  d,16 fis, a, fis, d a, fis d a fis d' a fis'_\markup { \italic "dim." } d' a' fis' d' fis' a d' fis a d fis | % m.16
  d16 fis a fis d' a fis' d' \clef treble fis' d' a' fis' d'' a' fis'' d'' a' d'' fis' a' d' fis' a d' \clef bass | % m.17
  e16 gis b gis \clef treble e' b gis' e' b' gis' e'' b' gis'' e'' b'' gis'' e'' gis'' b' e'' gis' b' e' gis' \clef bass | % m.18
  d'16 e' b d' gis b e gis d e b, d gis, b, e, gis, d, e, b,, d, gis,, b,, e,, d, | % m.19
  a,,16 cis, e, cis, a, e, cis a, e cis a e cis' a e' cis' a cis' e a cis e a, cis | % m.20
  fis,16 ais, cis ais, fis cis ais fis cis' ais fis' cis' \clef treble ais' fis' cis'' ais' fis' ais' cis' fis' \clef bass ais cis' fis ais | % m.21
  fis,16 gis, b, d fis gis b gis fis gis d fis b, d gis, b, fis, d b, d gis, b, fis, gis, | % m.22
  e,16 e cis e g, cis e, g, eis, eis d eis b, d gis, b, eis, gis, d, eis, b,, d, eis,, eis, | % m.23
  fis,,16 ais,, cis, fis, ais, cis fis ais cis' fis' ais cis' fis ais cis fis ais, cis fis, ais, e, fis, cis, fis, | % m.24

  b,,16 d, fis, b, d fis b d' \clef treble fis' b' d' fis' \clef bass b d' fis b d fis b, d fis, b, d, fis, | % m.25
  ais,,16 cis, fis, ais, cis fis ais cis' \clef treble fis' ais' cis' fis' \clef bass ais cis' fis ais cis fis ais, cis fis, ais, cis, fis, | % m.26
  c,!16 dis, fis, a,! dis fis a! c'! dis' fis' c' dis' a c' fis a dis fis c! dis a, c fis, a, | % m.27
  b,,16 e, g, b, e g b e' g' b' e' g' b e' g b e g b, e g, b, e, g, | % m.28
  g,,16 b,, d, g, b, d g b d' g' b d' g b d g b, d g, b, d, g, b,, d, | % m.29
  fis,,16 b,, d, fis, b,, d, fis, b, d, fis, b, d fis, b, d fis gis, b, d gis b, d gis b | % m.30
  e,16 e d e g, cis e, g, fis, fis e g b, d fis, b, fis, fis e fis cis e fis, cis | % m.31
  b,16 dis fis b \clef treble dis' fis' b' fis' dis' fis' b dis' \clef bass a b fis a dis fis b, dis a, b, fis, a, | % m.32
  g,16 e, b,, e, g, e, b, g, e b, g e b g e' b g' e' cis' ais g fis g e | % m.33
  b,16 dis fis b \clef treble dis' fis' b' fis' dis' fis' b dis' \clef bass a b fis a dis fis b, dis a, b, fis, a, | % m.34
  g,16 e, b,, e, g, e, b, g, e b, g e b g e' b g' e' cis' ais g fis g e | % m.35

  b,16 dis b fis dis b, fis, dis, b,, dis, fis, dis, b, fis, dis b, fis dis b fis \clef treble dis' b fis' dis' | % m.36
  b'16 fis' dis'' b' fis'' dis'' b'' fis'' dis''' b'' fis'' b'' dis'' fis'' b' dis'' fis' b' dis' fis' \clef bass b dis' fis b | % m.37
  dis16 fis b, dis fis, b, dis, fis, b,,8 r8 <b, dis fis b>8\arpeggio r8 <dis, fis, b, dis>8\arpeggio r8 <fis, b, dis fis>8\arpeggio r8 | % m.38
  <b,, dis, fis, b,>8\arpeggio r8 r4 <b, dis fis b>8\arpeggio r8 r4 r2\fermata \bar "|." | % m.39
}

\score {
  \new PianoStaff <<
    \new Staff = "upper" \upper
    \new Staff = "lower" \lower
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "upper" \upper
      \new Staff = "lower" \lower
    >>
  }
  \midi {
    \tempo 4 = 144
  }
}
