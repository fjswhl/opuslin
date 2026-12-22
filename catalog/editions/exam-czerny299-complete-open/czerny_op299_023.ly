\version "2.26.0"

\header {
  title = "The School of Velocity, Op. 299 — No. 23"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key a \major
  \time 6/8
  \tempo "Molto Allegro" 2. = 63

  a'16[\p e'' dis'' e'' bis' cis''] a'[ e'' dis'' e'' bis' cis''] | % m.1
  a'16[ e'' dis'' e'' bis' cis''] a'[ e'' dis'' e'' bis' cis''] | % m.2
  a'16[ a'' gis'' a'' cis'' e''] a'[ a'' gis'' a'' cis'' e''] | % m.3
  d''16[ e'' fis'' e'' d'' cis''] b'[ cis'' b' a' gis' fis'] | % m.4
  e'16[ b' ais' b' fisis' gis'] e'[ b' ais' b' fisis' gis'] | % m.5
  e'16[_\markup { \italic "cresc." } b' ais' b' fisis' gis'] e'[ b' ais' b' fisis' gis'] | % m.6
  e'16[ e'' dis'' e'' gis' b'] e'[ e'' dis'' e'' gis' b'] | % m.7
  e'16[_\markup { \italic "dimin." } e'' dis'' e'' a' cis''] e'[ e'' dis'' e'' b' d''!] | % m.8
  cis''16[\p^\markup { \italic "legg." }\< a' d'' a' e'' a'] fis''[ a' gis'' a' a'' a']\! | % m.9
  gis''16[ b' fis'' b' e'' b'] d''[\> b' gis' b' e'' d'']\! | % m.10
  cis''16[\p a' d'' a' e'' a'] fis''[\< a' gis'' a' a'' a']\! | % m.11
  gis''16[ b' fis'' b' e'' b'] d''[\> b' gis' b' e'' d'']\! | % m.12
  cis''16[\p a' gis' a' cis'' e''] dis''[_\markup { \italic "cresc." } b' ais' b' dis'' fis''] | % m.13
  e''16[ b' ais' b' e'' gis''] fis''[ b' a'! b' fis'' a''!] | % m.14
  gis''16[ e'' dis'' e'' gis'' e'''] a''[ e'' dis'' e'' a'' e'''] | % m.15
  b''16[ e'' dis'' e'' b'' e'''] cis'''[ e'' dis'' e'' cis''' e'''] | % m.16
  \ottava #1
  b''16[\f b''' ais''' b''' fisis''' gis'''] e'''[ gis''' fisis''' gis''' dis''' e'''] | % m.17
  \ottava #0
  b''16[ e''' dis''' e''' gis'' b''] a''![ fis''! dis'' b' a' fis'] | % m.18
  e'16[_\markup { \italic "dimin." } e'' dis'' e'' gis' b'] e'[ e'' dis'' e'' gis' b'] | % m.19
  e'16[ e'' dis'' e'' g'! ais'] e'[ e'' dis'' e'' g' b'] | % m.20
  fis'16[\fp fis'' eis'' fis'' fis' fis''] cis''[ fis'' d''! fis'' e''! fis''] | % m.21
  d''16[ fis'' cis'' fis'' b' fis''] ais'[ fis'' b' fis'' cis'' fis''] | % m.22
  b'16[ fis'' eis'' fis'' g''! fis''] cis'''[_\markup { \italic "cresc." } fis'' d''' fis'' e'''! fis''] | % m.23
  d'''16[ fis'' e''' fis'' d''' fis''] cis'''[ fis'' b'' fis'' a''! fis''] | % m.24
  <gis''! e'''>16[\fp e'' dis'' e'' fis'' e''] b'[ e'' cis'' e'' d''! e''] | % m.25
  cis''16[ e'' b' e'' a' e''] gis'[ e'' a' e'' b' e''] | % m.26
  a'16[ e'' dis'' e'' fis'' e''] b''[_\markup { \italic "cresc." } e'' cis''' e'' d'''! e''] | % m.27
  cis'''16[ e'' d''' e'' cis''' e''] b''[ cis'' a'' cis'' g''! cis''] | % m.28
  fis''16[\mf d'' b'' a'' gis''! a''] d''[ dis''' e''' cis''' a'' g''!] | % m.29
  fis''16[ c''! b'' a'' gis''! a''] cis''[ dis''' e''' cis''' a'' g''!] | % m.30
  e''16[ c''! g''! fis'' eis'' fis''] b'[ bis'' cis''' ais'' fis'' e''!] | % m.31
  e''16[ b' g''! fis'' eis'' fis''] cis''[ bis'' cis''' ais'' fis'' e''!] | % m.32
  d''16[ b' fis'' e'' d'' e''] b'[ ais'' b'' gis'' e'' d''] | % m.33
  cis''16[ a' fis'' e'' dis'' e''] a'[ ais'' b'' gis'' e'' d''!] | % m.34
  cis''16[_\markup { \italic "cresc." } g''! a' g'' cis'' g''] cis''[ g'' a' g'' cis'' g''] | % m.35
  d''16[ fis'' a' fis'' d'' fis''] dis''[ fis'' a' fis'' dis'' fis''] | % m.36
  e''16[\f dis'' fis'' e'' cis'' a'] b''[\sf ais'' c'''! b'' a''! gis''] | % m.37
  gis''16[ fisis'' a'' gis'' fis''! e''] d'''[\sf cis''' e''' d''' cis''' b''] | % m.38
  \ottava #1
  e'''16[ dis''' fis''' e''' cis''' a''] b'''[\sf ais''' c''''! b''' a'''! gis'''] | % m.39
  gis'''16[ fisis''' a''' gis''' fis'''! e'''] d''''[\sf cis'''' e'''' d'''' cis'''' b'''] | % m.40
  cis''''16[ e'''' dis'''' e'''' bis''' cis''''] a'''[ cis'''' bis''' cis'''' gis''' a'''] | % m.41
  fis'''16[ a''' gis''' a''' eis''' fis'''] d'''[ fis''' eis''' fis''' cis''' d'''] | % m.42
  \ottava #0
  b''16[ d''' cis''' d''' ais'' b''] gis''[ b'' ais'' b'' fisis'' gis''] | % m.43
  e''16[ gis'' fisis'' gis'' dis'' e''] cis''[ e'' dis'' e'' bis' cis''] | % m.44
  a'16[ cis'' bis' cis'' gis' a'] fis'[ a' gis' a' eis' fis'] | % m.45
  d'16[ fis' eis' fis' cis' d'] \clef bass b[ d' cis' d' ais b] | % m.46
  gis16[ b ais b fisis gis] e[ b ais b fisis gis] | % m.47
  e16[ cis' bis cis' gis a!] d[ d' cis' d' ais b!] | % m.48
  cis'16[ e' a! e' e e'] cis'[ e' g! e' e e'] | % m.49
  d'16[ e' gis! e' e e'] b[\sf e' gis e' e e'] | % m.50
  cis'16[ e' a e' e e'] cis'[ e' g! e' e e'] | % m.51
  d'16[ e' gis! e' e e'] b[\sf e' gis e' e e'] | % m.52
  cis'16[_\markup { \italic "dimin." } e' e e' cis' e'] b[ d' fis d' b d'] | % m.53
  a16[ cis' e cis' a cis'] gis[ b e b gis b] | % m.54
  a16[\p e cis' a e' cis'] \clef treble cis'[_\markup { \italic "cresc." } a e' cis' a' e'] | % m.55
  a'16[ e' cis'' a' e'' cis''] cis''[ a' e'' cis'' a'' e''] | % m.56
  a''16[ e'' cis''' a'' e''' cis'''] \ottava #1 cis'''[ a'' e''' cis''' a''' e'''] | % m.57
  a'''16[\f e''' cis'''' a''' e'''' cis''''] a'''[ e''' cis'''' a''' e'''' cis''''] | % m.58
  a'''8 r8 r8 <cis''' e''' a''' cis''''>8 \ottava #0 r8 r8 | % m.59
  <a cis' e' a'>8 r8 r8 r4 r8 \bar "|." | % m.60
}

lower = {
  \clef bass
  \key a \major
  \time 6/8

  R2. | % m.1
  a4.( cis'4. | % m.2
  e'2.) | % m.3
  b4. d'4. | % m.4
  e2. | % m.5
  gis4. b4. | % m.6
  d'2. | % m.7
  cis'4. gis4. | % m.8
  a8-![ b-! cis'-!] d'-![ e'-! fis'-!] | % m.9
  e'8-![ d'-! cis'-!] b4( e8) | % m.10
  a8-![ b-! cis'-!] d'-![ e'-! fis'-!] | % m.11
  e'8-![ d'-! cis'-!] b4( e8) | % m.12
  a4 r8 <a b>4 r8 | % m.13
  <gis b>4 r8 <dis b>4 r8 | % m.14
  <e b>4 r8 <cis e a>4. | % m.15
  <b, e gis>4. <ais, e g!>4. | % m.16
  <b, e gis!>2.~ | % m.17
  <b, e gis>4. <b, dis a>4. | % m.18
  <e gis>4. <d! gis b>4. | % m.19
  <cis g! ais>4. <b, g b>4. | % m.20
  <ais, cis fis ais>4. fis8-![ gis-! ais-!] | % m.21
  b8-![ cis'-! d'-!] cis'-![ d'-! e'-!] | % m.22
  d'4 r8 \clef treble ais'8-![ b'-! cis''-!] | % m.23
  b'8-![ ais'-! b'-!] cis''-![ d''-! dis''-!] | % m.24
  e'4. gis8-![ a-! b-!] | % m.25
  a8-![ b-! cis'-!] b-![ cis'-! d'-!] | % m.26
  cis'4 r8 e'8-![ fis'-! gis'-!] | % m.27
  fis'8-![ e'-! fis'-!] << { g'!8[( fis' e')] } \\ { a4. } >> | % m.28
  d'8 r8 r8 <d' a'>4.~-> | % m.29
  <d' a'>8-! r8 r8 <cis' a'>4.~-> | % m.30
  <cis' a'>8-! r8 r8 <b fis'>4.~-> | % m.31
  <b fis'>8-! r8 r8 <ais fis'>4.~-> | % m.32
  <ais fis'>8-! r8 r8 <gis! e'~>4.(-> | % m.33
  <g! e'>8-!) r8 r8 <fis e'>4.-> \clef bass | % m.34
  a,8-![ a-! a,-!] g,!8-![ g!-! g,-!] | % m.35
  fis,8-![ fis-! fis,-!] f,!8-![ f!-! f,-!] | % m.36
  <e, e>8 r8 e8 <a cis' e'>4( e8) | % m.37
  <b d' e'>4( e8) <gis b e'>4( e8) | % m.38
  <a cis' e'>4( e8) <a cis' e'>4( e8) | % m.39
  <b d' e'>4( e8) <gis b e'>4( e8) | % m.40
  <a cis' e'>8 r8 r8 \clef treble fis'8-! r8 fis''8-! | % m.41
  d'8-! r8 d''8-! b8-! r8 b'8-! | % m.42
  gis8-! r8 gis'8-! \clef bass e8-! r8 e'8-! | % m.43
  cis8-! r8 cis'8-! a,8-! r8 a8-! | % m.44
  fis,8-! r8 fis8-! d,8-! r8 d8-! | % m.45
  b,,8-! r8 b,8-! gis,,8-! r8 gis,8-! | % m.46
  e,8-! r8 e8-! d,8-! r8 d8-! | % m.47
  cis,8-! r8 cis8-! b,,!8-! r8 b,8-! | % m.48
  a,,8-![ cis-! a,-!] ais,,-![ cis-! ais,-!] | % m.49
  b,,8-![ d-! b,-!] e,-![ d-! b,-!] | % m.50
  a,,8-![ cis-! a,-!] ais,,-![ cis-! ais,-!] | % m.51
  b,,8-![ d-! b,-!] e,-![ d-! b,-!] | % m.52
  a,,8-![ cis-! a,-!] d,-![ b,-! fis,-!] | % m.53
  e,8-![ a,-! cis-!] e,-![ b,-! d-!] | % m.54
  a,,8-![ a,-! cis-!] e,-![ e-! a-!] | % m.55
  a,8[ a cis'] e[ e' a'] \clef treble | % m.56
  a8[ a' cis''] e'[ e'' a''] | % m.57
  a'8[ a'' cis'''] a'[ a'' cis'''] | % m.58
  a'8 r8 r8 <a cis' e' a'>8 r8 r8 \clef bass | % m.59
  <a,, cis, e, a,>8 r8 r8 r4 r8 \bar "|." | % m.60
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
    \tempo 2. = 63
  }
}
