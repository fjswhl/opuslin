\version "2.26.0"

\header {
  title = "The School of Velocity, Op. 299 — No. 29"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key e \major
  \time 2/2
  \tempo "Molto Allegro" 2 = 100

  \voiceOne
  gis'16\p_\markup { \italic leggiero }[ a' b' cis''] dis''[ e'' fis'' gis'']
  \ottava #1
  a''16[ b'' cis''' dis'''] e'''[ fis''' gis''' a'''] | % m.1
  b'''16[ a''' gis''' fis'''] e'''[ dis''' cis''' b'']
  \ottava #0
  a''16[ gis'' fis'' e''] dis''[ cis'' b' a'] | % m.2
  gis'16[ b' e'' gis''] b''[ b' e'' b''] a''[ b' dis'' a''] gis''[ b' e'' gis''] | % m.3

  fis''16[ b' dis'' fis''] \oneVoice
  \ottava #1
  b''16\<[ dis''' fis''' b'''\!] a'''\>[ fis''' dis''' b'']
  \ottava #0
  a''16[ fis'' dis'' b'\!] | % m.4
  \voiceOne
  gis'16[ a' b' cis''] dis''[ e'' fis'' gis'']
  \ottava #1
  a''16[ b'' cis''' dis'''] e'''[ fis''' gis''' a'''] | % m.5
  b'''16[ a''' gis''' fis'''] e'''[ dis''' cis''' b'']
  \ottava #0
  a''16[ gis'' fis'' e''] dis''[ cis'' b' a'] | % m.6

  gis'16[ b' e'' gis''] b''[ b' e'' b''] a''[ b' dis'' a''] fis''[ b' dis'' fis''] | % m.7
  e''16[ fis'' gis'' a''] \oneVoice b''[ cis''' dis''' e''']
  \ottava #1
  cis'''16[ dis''' cis''' bis''] cis'''[ e''' dis''' cis'''] | % m.8
  b''16[ cis''' dis''' e'''] fis'''[ gis''' a''' b'''] a'''[ gis''' fis''' e'''] dis'''[ cis''' b'' a''] | % m.9

  gis''16[ fis'' gis'' a''] b''[ cis''' dis''' e'''] fis'''[ e''' a''' gis'''] fis'''[ e''' dis''' cis'''] | % m.10
  b''16[ cis''' dis''' e'''] fis'''[ gis''' a''' b'''] a'''[ gis''' fis''' e'''] dis'''[ cis''' b'' a''] | % m.11
  gis''16_\markup { \italic cresc. }[ fis'' e'' fis''] gis''[ e'' fis'' gis''] ais''[ b'' cis''' dis'''] e'''[ fis''' gis''' ais'''] | % m.12

  b'''16[ ais''' gis''' fis'''] e'''[ dis''' cis''' b''] fis'''[ e''' dis''' cis'''] ais''[ gis'' fis'' e''] | % m.13
  \ottava #0
  dis''16\f[ cis'' b' ais'] gis'[ fis' e' dis'] cis'[ dis' e' fis'] gis'[ ais' bis' cis''] | % m.14
  b'16[ ais' gis' fis'] e'[ dis' cis' b] ais[ b cis' dis'] e'[ fis' gis' ais'] | % m.15

  b'16[ dis' e' fis'] \voiceOne gis'16\<[ ais' b' cis''] dis''[ e'' fis'' gis''] ais''[ b'' cis''' dis'''\!] | % m.16
  e'''16\>[ dis''' cis''' b''] ais''[ gis'' fis'' e''\!] dis''[ fis'' cis'' fis''] b'[ fis'' cis'' fis''] | % m.17
  r16 dis''16[ e'' fis''] gis''[ ais'' b'' cis''']
  \ottava #1
  dis'''16[ e''' fis''' gis'''] ais'''\<[ b''' cis'''' dis''''\!] | % m.18

  e''''16[ dis'''' cis'''' b'''] ais'''[ gis''' fis''' e'''] dis'''[ fis''' cis''' fis'''] b''[ fis''' cis''' fis'''] | % m.19
  \ottava #0 \oneVoice
  dis'''16[ cis''' dis''' e'''] cis'''[ dis''' e''' fis'''] b''_\markup { \italic dimin. }[ cis''' dis''' e'''] a''![ b'' cis''' dis'''] | % m.20
  gis''16[ a'' b'' cis'''] fis''[ gis'' a'' b''] e''[ fis'' gis'' a''] dis''[ e'' fis'' gis''] | % m.21

  cis''16[ dis'' e'' fis''] b'[ cis'' dis'' e''] a'[ b' cis'' dis''] gis'[ a' b' cis''] | % m.22
  fis'16[ gis' a' b'] e'[ fis' gis' a'] gis'[ e' fis' gis'] fis'[ dis' e' fis'] | % m.23
  e'16\p[ fis' gis' a'] b'_\markup { \italic cresc. }[ cis'' dis'' e''] fis''[ gis'' a'' b''] cis'''[ dis''' e''' fis'''] | % m.24

  \ottava #1
  gis'''16[ b''' a''' gis'''] fis'''[ a''' gis''' fis'''] e'''[ gis''' fis''' e'''] dis'''[ fis''' e''' dis'''] | % m.25
  b'''16\f[ a''' gis''' fis'''] e'''[ dis''' cis''' b''] a''[ gis'' fis'' e'']
  \ottava #0
  dis''16_\markup { \italic dimin. }[ cis'' b' a'] | % m.26
  gis'16[ b' a' gis'] fis'[ a' gis' fis'] e'[ gis' fis' e'] dis'[ fis' e' dis'] | % m.27

  e'16\p[ b cis' b] dis'[ b cis' b] e'_\markup { \italic cresc. }[ b cis' b] dis'[ b cis' b] | % m.28
  e'16[ b cis' b] dis'[ b cis' b] e'[ b cis' b] dis'[ b cis' b] | % m.29
  e'8\f e'16[ fis'] gis'[ a' b' cis''] dis''[ e'' fis'' gis''] a''[ b'' cis''' dis'''] | % m.30
  e'''8\ff r8 <gis' b' e''>8\fz r8 r2 | % m.31
  \bar "|."
}

lower = {
  \clef bass
  \key e \major
  \time 2/2

  \change Staff = "upper" \voiceTwo
  e'16[ fis' gis' a'] b'[ cis'' dis'' e''] fis''[ gis'' a'' b''] cis'''[ dis''' e''' fis'''] | % m.1
  gis'''16[ fis''' e''' dis'''] cis'''[ b'' a'' gis''] fis''[ e'' dis'' cis''] b'[ a' gis' fis'] | % m.2
  e'8 r8 gis'8 r8 fis'8 r8 e'8 r8 | % m.3

  <b fis' a'>8 r8 \change Staff = "lower" \oneVoice <b, b>8 r8 r2 | % m.4
  \change Staff = "upper" \voiceTwo
  e'16[ fis' gis' a'] b'[ cis'' dis'' e''] fis''[ gis'' a'' b''] cis'''[ dis''' e''' fis'''] | % m.5
  gis'''16[ fis''' e''' dis'''] cis'''[ b'' a'' gis''] fis''[ e'' dis'' cis''] b'[ a' gis' fis'] | % m.6

  e'8 r8 gis'8 r8 fis'8 r8 <b dis' a'>8 r8 | % m.7
  <e' gis'>8 r8 r4 \change Staff = "lower" \oneVoice \clef treble <e' a' cis''>2->( | % m.8
  <e' gis' b'>8) r8 r4 <b dis' b'>8 r8 <dis' fis' b'>8 r8 | % m.9

  <e' gis' b'>8 r8 r4 <e' a' cis''>2->( | % m.10
  <e' gis' b'>8) r8 r4 <b dis' b'>8 r8 <dis' fis' b'>8 r8 | % m.11
  <e' gis' b'>8 r8 r4 <e' fis' cis''>2-> | % m.12

  <dis' fis' b'>8\sf r8 r4 <cis' fis' ais'>8\sf r8 r4 | % m.13
  <b dis' fis'>8 r8 r4 \clef bass <fis, a, cis>8 r8 r4 | % m.14
  <gis, b, dis>8 r8 r4 <gis, cis e>8 r8 r4 | % m.15

  b,16[ b cis' dis'] \change Staff = "upper" \voiceTwo e'16[ fis' gis' ais'] b'[ cis'' dis'' e''] fis''[ gis'' ais'' b''] | % m.16
  cis'''16[ b'' ais'' gis''] fis''[ e'' dis'' cis''] b'8-![ <fis' ais'>-! <fis' gis'>-! <fis' ais'>-!] | % m.17
  b16[ b' cis'' dis''] e''[ fis'' gis'' ais''] b''[ cis''' dis''' e'''] fis'''[ gis''' ais''' b'''] | % m.18

  cis''''16[ b''' ais''' gis'''] fis'''[ e''' dis''' cis'''] b''8-![ <fis'' ais''>-! <fis'' gis''>-! <fis'' ais''>-!] | % m.19
  \change Staff = "lower" \oneVoice \clef treble
  b''8-![ b'-! a''!-! b'-!] gis''-![ b'-! fis''-! b'-!] | % m.20
  e''8-![ b'-! dis''-! b-!] cis''-![ b-! b'-! b-!] | % m.21

  a'8-![ b-! gis'-! b-!] fis'-![ b-! e'-! b-!] \clef bass | % m.22
  dis'8-![ b,-! cis'-! b,-!] b-![ b,-! a-! b,-!] | % m.23
  << { \voiceOne gis16[ a b cis'] } \\ { \voiceTwo e8 r8 } >> \oneVoice \clef treble dis'16[ e' fis' gis'] a'[ b' cis'' dis''] e''[ fis'' gis'' a''] | % m.24

  b''8-![ b'-! a''-! b'-!] gis''-![ b'-! fis''-! b'-!] | % m.25
  gis''16[ fis'' e'' dis''] cis''[ b' a' gis'] fis'[ e' dis' cis'] \clef bass b[ a gis fis] | % m.26
  e8-![ b-! a,-! <a cis'>-!] b,-![ <gis b>-! b,-! <fis a>-!] | % m.27

  e16[ gis a gis] b,[ fis gis fis] e[ gis a gis] b,[ fis gis fis] | % m.28
  e16[ gis a gis] b,[ fis gis fis] e[ gis a gis] b,[ fis gis fis] | % m.29
  <e gis>8 e'16[ dis'] cis'[ b a gis] fis[ e dis cis] b,[ a, gis, fis,] | % m.30
  e,8 r8 <e b e'>8 r8 r2 | % m.31
  \bar "|."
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
    \tempo 2 = 100
  }
}
