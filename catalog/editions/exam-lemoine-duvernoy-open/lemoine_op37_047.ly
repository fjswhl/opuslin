\version "2.26.0"

\header {
  title = "Études enfantines, Op. 37 — No. 47"
  composer = "Henry Lemoine (1786-1854)"
  tagline = ##f
}

rh = {
  \clef treble
  \key b \major
  \time 6/8
  \tempo "Andantino" 4. = 52

  b'4.\p_\markup { \italic "grazioso e legato" }\( b''8 ais'' fis'' | % m.1
  e''4.~ e''8 fis'' e'' | % m.2
  dis''4.~ dis''8 fis'' e'' | % m.3
  e''8 fis'' e'' cis'' fis'' e'' | % m.4
  dis''8 b'\) b''8\marcato~\( b''8 ais'' fis'' | % m.5

  e''4.~ e''8 fis'' e'' | % m.6
  dis''8 fis'' e'' cis'' fis'' e'' | % m.7
  b'4.\)~ b'8( cis'' dis'') | % m.8
  cis''4.\mf~ cis''8( ais' fis'') | % m.9
  fis''4( eis''8 gis''8-.) r8 r8 | % m.10
  cis''4.~ cis''8( gis'' ais'' | % m.11

  gis''4 fis''8 ais''8-.) r8 r8 | % m.12
  cis''4._\markup { \italic "cresc." }( ais''8 gis'' fis'') | % m.13
  fis''8( eis'' dis'') dis''( cis'' b') | % m.14
  ais'8\>( dis'' cis'' gis' dis'' cis'' | % m.15
  fis'4)\! r8 fis''8( eis'' fis'') | % m.16

  g''4.^\markup { \italic "accel." }_\markup { \italic "cresc." }\(~ g''8 fis'' g'' | % m.17
  gis''4.~ gis''8 fisis'' gis'' | % m.18
  ais''2.\f~ | % m.19
  ais''8\) gis''8-.\>(_\markup { \italic "rall." } fis''!-. e''-. dis''-. cis''-.) | % m.20
  b'4.\p^\markup { \italic "a tempo" }\( b''8 ais'' fis'' | % m.21

  e''4.~ e''8 fis'' e'' | % m.22
  dis''4.~ dis''8 fis'' e'' | % m.23
  e''8_\markup { \italic "cresc." } fis'' e'' cis'' fis'' e'' | % m.24
  dis''8 b'\) b''8\marcato~\( b''8 ais'' fis'' | % m.25
  e''4.~ e''8 fis'' e'' | % m.26

  dis''8 fis'' e'' cis'' fis'' e'' | % m.27
  b'4.\p\)~ b'8\( dis'' fis'' | % m.28
  dis''4.~ dis''8 b'_\markup { \italic "poco" } fis'' | % m.29
  dis''4.~_\markup { \italic "a" } dis''8 b'_\markup { \italic "poco" } fis'' | % m.30
  dis''8\pp_\markup { \italic "rall." } b' fis'' dis'' fis'' dis''~ | % m.31
  <dis'' b''>2.\)\fermata | % m.32
  \bar "|."
}

lh = {
  \clef bass
  \key b \major
  \time 6/8

  b,8(_\markup { \musicglyph "pedal.Ped" } fis b dis'-.) r8 r8 | % m.1
  b,8(_\markup { \musicglyph "pedal.Ped" \italic " simile" } fis ais cis'-.) r8 r8 | % m.2
  b,8( fis b dis'-.) r8 r8 | % m.3
  b,8( fis ais) b,8( fis ais) | % m.4
  b,8( fis b dis'-.) r8 r8 | % m.5

  b,8( fis ais cis'-.) r8 r8 | % m.6
  b,8( fis b) b,8( fis ais) | % m.7
  b,8( dis fis b-.) r8 r8 | % m.8
  fis8 ais cis' fis ais cis' | % m.9
  gis8 b cis' gis b cis' | % m.10
  eis8 b cis' eis b cis' | % m.11

  fis8 ais cis' fis ais cis' \clef treble | % m.12
  ais8 cis' fis' ais cis' fis' | % m.13
  b8 dis' fisis' b dis' gis' | % m.14
  <cis' fis'!>8-. r8 r8 \clef bass <cis eis b>4. | % m.15
  <<
    { \mergeDifferentlyDottedOn \set tieWaitForNote = ##t fis8 ais~ cis'~ <ais cis'>4. }
    \\
    { fis4. fis4. }
  >> | % m.16

  <<
    { fis8 b~ d'~ <b d'>4. }
    \\
    { fis4. fis4. }
  >> | % m.17
  <<
    { fis8 bis~ dis'~ <bis dis'>4. \unset tieWaitForNote }
    \\
    { fis4. fis4. }
  >> | % m.18
  <<
    { fis8 cis' e' fis cis' e' }
    \\
    { fis4. fis4. }
  >> | % m.19
  fis8 r8 r8 r4 r8 | % m.20
  b,8( fis b dis'-.) r8 r8 | % m.21

  b,8( fis ais cis'-.) r8 r8 | % m.22
  b,8( fis b dis'-.) r8 r8 | % m.23
  b,8( fis ais) b,8( fis ais) | % m.24
  b,8( fis b dis'-.) r8 r8 | % m.25
  b,8( fis ais cis'-.) r8 r8 | % m.26

  b,8( fis b) b,8( fis ais) | % m.27
  b,8(_\markup { \musicglyph "pedal.Ped" } fis b dis'-.) r8 r8 | % m.28
  b,8( fis b dis'-.) r8 r8 | % m.29
  b,8( fis b dis'-.) r8 r8 \clef treble | % m.30
  <b fis'>4. <b fis'>4. | % m.31
  <b fis'>2.\fermata_\markup { \musicglyph "pedal.*" } | % m.32
  \bar "|."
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
    \tempo 4. = 52
  }
}
