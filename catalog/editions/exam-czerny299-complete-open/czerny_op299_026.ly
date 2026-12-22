\version "2.26.0"

\header {
  title = "The School of Velocity, Op. 299 — No. 26"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

\paper {
  max-systems-per-page = 5
}

upper = {
  \clef treble
  \key a \major
  \time 6/8
  \tempo "Allegro" 4. = 88

  \tuplet 9/12 { cis'32\p([ d' cis' b cis' d' e' fis' gis'] }
  \tuplet 10/12 { a'32[ b' cis'' d'' e'' fis'' gis'' a'' b'' cis'''] } | % m.1
  \tuplet 9/12 { d'''32[ cis''' d''' e''' d''' cis''' b'' a'' gis''] }
  \tuplet 10/12 { fis''32[ e'' d'' cis'' b' a' gis' fis' e' d']) } | % m.2

  \tuplet 9/12 { e'32([ fis' e' dis' e' fis' gis' a' b'] }
  \tuplet 10/12 { cis''32[ d'' e'' fis'' gis'' a'' b'' cis''' d''' e'''] } | % m.3
  \tuplet 9/12 { fis'''32[ eis''' fis''' gis''' fis''' e''' d''' cis''' b''] }
  \tuplet 10/12 { a''32[ gis'' fis'' e'' d'' cis'' b' a' gis' fis']) } | % m.4

  \tuplet 9/12 { gis'32_\markup { \italic cresc. }([ a' gis' fis' gis' a' b' cis'' d''] }
  \tuplet 10/12 { e''32[ fis'' gis'' a'' b'' cis''' d''' e''' fis''' gis'''] } | % m.5
  \ottava #1
  \tuplet 9/12 { a'''32[ gis''' a''' b''' a''' gis''' fis''' e''' d'''] }
  \ottava #0
  \tuplet 10/12 { cis'''32[ b'' a'' gis'' fis'' e'' d'' cis'' b' a']) } | % m.6

  \tuplet 9/12 { b'32[ cis'' b' ais' b' cis'' d'' e'' fis''] }
  \tuplet 10/12 { gis''32[ a'' b'' \ottava #1 cis''' d''' e''' fis''' gis''' a''' b'''] } | % m.7
  \tuplet 9/12 { cis''''32[ bis''' cis'''' d'''' cis'''' b''' a''' gis''' fis'''] }
  \ottava #0
  \tuplet 10/12 { e'''32[ d''' cis''' b'' a'' gis'' fis'' e'' d'' cis''] } | % m.8

  \tuplet 9/12 { dis''32[ e'' dis'' cis'' dis'' e'' fis'' gis'' a''] }
  \tuplet 10/12 { b''32[ \ottava #1 cis''' dis''' e''' fis''' gis''' a''' b''' cis'''' dis''''] } | % m.9
  \tuplet 11/12 { e''''32\f[ dis'''' cis'''' b''' a''' gis''' fis''' e''' dis''' fis''' e'''] }
  dis'''32[ cis''' b'' a'' gis'' fis'' eis'' fis'' gis'' a'' b'' cis'''] | % m.10

  \tuplet 10/12 { b''32[ b''' a''' gis''' fis''' e''' dis''' cis''' b'' a''] }
  \tuplet 11/12 { gis''32[ fis'' e'' e''' dis''' cis''' b'' a'' gis'' fis'' e''] } | % m.11
  \ottava #0
  \tuplet 9/12 { dis''32_\markup { \italic dimin. }[ cis'' b' a' gis' fis' e' dis' cis'] }
  \tuplet 10/12 { b32[ cis' dis' e' fis' gis' a' b' cis'' dis''] } | % m.12

  \tuplet 9/12 { e''32\p[ b' gis' e' fis' gis' a' b' cis''] }
  \tuplet 9/12 { dis''32_\markup { \italic cresc. }[ e'' fis'' gis'' a'' b'' cis''' dis''' e'''] } | % m.13
  \ottava #1
  \tuplet 9/12 { dis'''32[ e''' b'' gis'' e'' fis'' gis'' a'' b''] }
  \tuplet 9/12 { cis'''32[ d''' e''' fis''' gis''' a''' b''' cis'''' d''''] } | % m.14

  \tuplet 8/12 { e''''32\f[ cis'''' ais''' g''' \ottava #0 e''' cis''' ais'' g''] }
  \tuplet 8/12 { e''32[ cis'' ais' g' e' cis' ais g] } \clef bass | % m.15
  \tuplet 9/12 { fis32[ g fis eis fis ais cis' e' \clef treble fis'] }
  \tuplet 11/12 { ais'32[ cis'' e'' fis'' ais'' cis''' e''' \ottava #1 fis''' ais''' cis'''' e''''] } | % m.16

  \tuplet 9/12 { d''''32[ cis'''' d'''' e'''' d'''' cis'''' b''' a''' g'''] }
  \tuplet 9/12 { fis'''32[ e''' d''' cis''' b'' a'' g'' fis'' e''] } | % m.17
  \tuplet 9/12 { d''32[ cis''' d''' e''' d''' cis''' b'' a'' gis''!] }
  \ottava #0
  \tuplet 9/12 { fis''32[ e'' d'' cis'' b' a' gis' fis' e'] } | % m.18

  \tuplet 9/12 { d'32[ e' d' cis' b cis' d' e' fis'] }
  \tuplet 9/12 { gis'32[ a' b' cis'' d'' e'' fis'' gis'' a''] } | % m.19
  \ottava #1
  \tuplet 10/12 { b''32[ cis''' d''' cis''' b'' a'' gis'' a'' b'' cis'''] }
  \tuplet 10/12 { d'''32[ e''' fis''' gis''' a''' b''' cis'''' d'''' e'''' d''''] } | % m.20

  \tuplet 9/12 { cis''''32[ d'''' cis'''' bis''' cis'''' d'''' e'''' d'''' cis''''] }
  \tuplet 9/12 { b'''32_\markup { \italic dimin. }[ a''' gis''' fis''' e''' d''' cis''' b'' a''] } | % m.21
  \ottava #0
  \tuplet 9/12 { gis''32[ fis'' e'' d'' cis'' b' a' gis' fis'] }
  \tuplet 9/12 { e'32[ d' cis' b a cis' e' gis' fis'] } | % m.22

  \tuplet 9/12 { fis'32\p[ gis' fis' eis' fis' g' gis' a' ais'] }
  \tuplet 9/12 { b'32_\markup { \italic cresc. }[ bis' cis'' d'' dis'' e'' eis'' fis'' g''] } | % m.23
  \tuplet 9/12 { gis''32[ a'' b'' a'' gis'' a'' ais'' b'' bis''] }
  \ottava #1
  \tuplet 9/12 { cis'''32[ d''' dis''' e''' eis''' fis''' g''' gis''' a'''] } | % m.24

  \tuplet 9/12 { b'''32[ a''' gis''' a''' ais''' b''' c'''' b''' bes'''] }
  \tuplet 9/12 { a'''32[ gis''' g''' fis''' f''' e''' dis''' d''' cis'''] } | % m.25
  \tuplet 9/12 { c'''32_\markup { \italic dimin. }[ b'' bes'' a'' gis'' g'' \ottava #0 fis'' f'' e''] }
  \tuplet 9/12 { dis''32[ d'' cis'' c'' b' c'' b' a' gis'] } | % m.26

  e''32\p[ d'' cis'' b' a' gis' fis' e' fis' gis' a' b']
  cis''32\<[ d'' e'' fis'' gis'' a'' b'' cis''' \ottava #1 d''' e''' fis''' gis'''] | % m.27
  a'''32\!\>[ b''' cis'''' d'''' e'''' d'''' cis'''' b''' a''' gis''' fis''' e''']
  \ottava #0
  d'''32[ cis''' b'' a'' gis'' fis'' e'' d'' cis'' b' a' gis'\!] | % m.28

  \acciaccatura b'8 a'2.~_\markup { \italic dimin. }\startTrillSpan | % m.29
  a'4.\stopTrillSpan \grace { gis'16[ a'16] }
  \tuplet 13/12 { gis'32[ a' b' cis'' d'' e'' fis'' gis'' a'' b'' cis''' d''' gis''] } | % m.30
  \acciaccatura b''8 a''2.~\startTrillSpan | % m.31
  a''4.\stopTrillSpan \grace { gis''16[ a''16] }
  \tuplet 13/12 { gis''32[ a'' b'' cis''' \ottava #1 d''' e''' fis''' gis''' a''' b''' cis'''' d'''' gis'''] } | % m.32

  \tuplet 9/12 { a'''32\pp[ b''' cis'''' d'''' e'''' d'''' cis'''' b''' a'''] }
  \tuplet 9/12 { gis'''32[ fis''' e''' d''' cis''' b'' a'' gis'' fis''] } | % m.33
  \ottava #0
  \tuplet 9/12 { e''32[ d'' cis'' b' a' gis' fis' e' d'] }
  \clef bass
  \tuplet 9/12 { cis'32[ b a gis fis e d cis b,] } | % m.34
  a,8 r8 r8 \clef treble <a' cis'' e'' a''>8\ff-! r8 r8 | % m.35
  \bar "|."
}

lower = {
  \clef bass
  \key a \major
  \time 6/8

  << { \voiceOne s8 cis8[ e a e cis] } \\ { \voiceTwo a,2. } >> | % m.1
  << { \voiceOne s8 d8[ gis b gis d] } \\ { \voiceTwo b,2. } >> | % m.2

  << { \voiceOne s8 e8[ a cis' a e] } \\ { \voiceTwo cis2. } >> | % m.3
  << { \voiceOne s8 fis8[ a d' a fis] } \\ { \voiceTwo d2. } >> | % m.4

  << { \voiceOne s8 gis8[ b d' b gis] } \\ { \voiceTwo e2. } >> | % m.5
  << { \voiceOne s8 a8[ d' fis' d' a] } \\ { \voiceTwo fis2. } >> \clef treble | % m.6

  << { \voiceOne s8 b8[ d' e' d' b] } \\ { \voiceTwo gis2. } >> | % m.7
  << { \voiceOne s8 cis'8[ e' a' e' cis'] } \\ { \voiceTwo a2. } >> | % m.8

  << { \voiceOne s8 b8[ dis' fis' dis' b] } \\ { \voiceTwo a2. } >> | % m.9
  << { \voiceOne s8 b8[ e'] s8 cis'[ fis'] } \\ { \voiceTwo gis4. a4. } >> | % m.10

  << { \voiceOne s8 e'8[ gis' b' gis' e'] } \\ { \voiceTwo b2. } >> \clef bass | % m.11
  << { \voiceOne s8 a8[ b fis b fis] } \\ { \voiceTwo b,2. } >> | % m.12

  << { \voiceOne s8 gis,8[ b, e b, gis,] } \\ { \voiceTwo e,2. } >> | % m.13
  << { \voiceOne s8 gis,8[ b, d b, gis,] } \\ { \voiceTwo d,2. } >> | % m.14

  << { \voiceOne s8 g,8[ ais, cis ais, g,] } \\ { \voiceTwo cis,2. } >> | % m.15
  << { \voiceOne s8 ais,8[ cis fis cis ais,] } \\ { \voiceTwo fis,2. } >> | % m.16

  << { \voiceOne s8 d8[ fis b fis d] } \\ { \voiceTwo b,2. } >> | % m.17
  << { \voiceOne s8 d8[ fis a fis d] } \\ { \voiceTwo a,2. } >> | % m.18

  << { \voiceOne s8 a,8[ b, d b, a,] } \\ { \voiceTwo fis,2. } >> | % m.19
  << { \voiceOne s8 gis,8[ b, e b, gis,] } \\ { \voiceTwo e,2. } >> | % m.20

  << { \voiceOne s8 cis8[ e a e cis] } \\ { \voiceTwo a,2. } >> | % m.21
  << { \voiceOne s8 e,8[ a, cis a, e,] } \\ { \voiceTwo cis,2. } >> | % m.22

  << { \voiceOne s8 fis,8[ a, d a, fis,] } \\ { \voiceTwo d,2. } >> | % m.23
  << { \voiceOne s8 fis,8[ a, c a, fis,] } \\ { \voiceTwo dis,2. } >> | % m.24

  << { \voiceOne s8 a,8[ c e c a,] } \\ { \voiceTwo e,2. } >> | % m.25
  << { \voiceOne s8 a,8[ c dis c a,] } \\ { \voiceTwo f,2. } >> | % m.26

  << { \voiceOne s8 a,8[ cis e cis a,] } \\ { \voiceTwo e,2. } >> | % m.27
  << { \voiceOne s8 gis,8[ b,] s8 b,[ d] } \\ { \voiceTwo e,4. e,4. } >> | % m.28

  << { \voiceOne s8 cis8[ e] s8 d[ fis] } \\ { \voiceTwo a,4. a,4. } >> | % m.29
  << { \voiceOne s8 cis8[ e] s8 b,[ d] } \\ { \voiceTwo a,4. a,4. } >> | % m.30
  << { \voiceOne s8 cis8[ e] s8 d[ fis] } \\ { \voiceTwo a,4. a,4. } >> | % m.31
  << { \voiceOne s8 cis8[ e] s8 b,[ d] } \\ { \voiceTwo a,4. a,4. } >> | % m.32

  << { \voiceOne s8 cis8[ e a e cis] } \\ { \voiceTwo a,2. } >> | % m.33
  \oneVoice
  a,8([ e cis] a,[ e, cis,] | % m.34
  a,,8) r8 r8 <a, cis e a>8-! r8 r8 | % m.35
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
    \tempo 4. = 88
  }
}
