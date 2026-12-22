\version "2.26.0"

\header {
  title = "The School of Velocity, Op. 299 — No. 33"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

\paper {
  max-systems-per-page = 6
}

upper = {
  \clef treble
  \key e \major
  \time 3/4
  \tempo "Molto Allegro e veloce." 4 = 138
  \omit TupletBracket

  \repeat volta 2 {
    \ottava #1
    \tuplet 6/4 { b'''16\fp cis'''' b''' a''' b''' a''' }
    \tuplet 6/4 { gis'''16 a''' gis''' fis''' gis''' fis''' }
    \tuplet 6/4 { e'''16 fis''' e''' dis''' e''' dis''' } | % m.1
    \ottava #0
    \tuplet 6/4 { cis'''16 dis''' cis''' b'' cis''' b'' }
    \tuplet 6/4 { a''16 b'' a'' gis'' a'' gis'' }
    \tuplet 6/4 { fis''16 gis'' fis'' e'' fis'' e'' } | % m.2
    \tuplet 6/4 { dis''16 e'' dis'' cis'' dis'' cis'' }
    \tuplet 6/4 { b'16 cis'' b' a' b' a' }
    \tuplet 6/4 { gis'16 a' gis' fis' gis' fis' } | % m.3
    \tuplet 6/4 { e'16 fis' e' dis' cisis' dis' }
    \tuplet 6/4 { fis'16 gis' fis' e' fis' e' }
    \tuplet 6/4 { dis'16 e' dis' cis'! dis' cis' } | % m.4
    \tuplet 6/4 { b16 ais b cis' b cis' }
    \tuplet 6/4 { dis'16 cis' dis' e' dis' e' }
    \tuplet 6/4 { fis'16_\markup { \italic "cresc." } e' fis' gis' fis' gis' } | % m.5
    \tuplet 6/4 { a'!16 gis' a' b' a' b' }
    \tuplet 6/4 { cis''16 b' cis'' dis'' cis'' dis'' }
    \tuplet 6/4 { e''16 dis'' e'' fis'' e'' fis'' } | % m.6
    \tuplet 6/4 { gis''16 fis'' gis'' a'' gis'' a'' }
    \ottava #1
    \tuplet 6/4 { b''16 ais'' b'' cis''' b'' cis''' }
    \tuplet 6/4 { dis'''16 cis''' dis''' e''' dis''' e''' } | % m.7
    \tuplet 6/4 { fis'''16 e''' fis''' gis''' fis''' gis''' }
    \tuplet 6/4 { a'''!16 gis''' a''' b''' ais''' b''' }
    \tuplet 6/4 { cis''''16 b''' cis'''' dis'''' cis'''' dis'''' } | % m.8
    \tuplet 6/4 { e''''16\f dis'''' cis'''' b''' ais''' gis''' }
    \tuplet 6/4 { fis'''16 e''' dis''' cis''' b'' ais'' }
    \ottava #0
    \tuplet 6/4 { gis''16 fis'' e'' dis'' cis'' b' } | % m.9
    \tuplet 6/4 { ais'16 b' cis'' dis'' e'' fis'' }
    \ottava #1
    \tuplet 6/4 { gis''16 ais'' b'' cis''' dis''' e'''_\markup { \italic "dim." } }
    \tuplet 6/4 { fis'''16 gis''' fis''' e''' fis''' e''' } | % m.10
    \tuplet 6/4 { dis'''16\p_\markup { \italic "dolce." } fis''' e''' dis''' e''' fis''' }
    \tuplet 6/4 { gis'''16 ais''' b''' cis'''' dis'''' cis'''' }
    \tuplet 6/4 { b'''16 ais''' gis''' fis''' e''' dis''' } | % m.11
    \tuplet 6/4 { cis'''16 e''' dis''' cis''' dis''' e''' }
    \tuplet 6/4 { fis'''16 gis''' ais''' bis''' cis'''' b'''! }
    \tuplet 6/4 { a'''!16 gis''' fis''' e''' dis''' cis''' } | % m.12
    \tuplet 6/4 { b''16 dis''' cis''' b'' cis''' dis''' }
    \tuplet 6/4 { e'''16 fis''' gis''' ais''' b''' ais''' }
    \tuplet 6/4 { gis'''16 fis''' e''' dis''' cis''' b'' } | % m.13
    \ottava #0
    \tuplet 6/4 { ais''16_\markup { \italic "cresc." } b'' ais'' gis'' ais'' gis'' }
    \tuplet 6/4 { fis''16 gis'' fis'' e'' fis'' e'' }
    \tuplet 6/4 { dis''16 e'' dis'' cis'' dis'' cis'' } | % m.14
    \tuplet 6/4 { b'16\f dis'' fis'' b'' dis''' fis''' }
    \tuplet 6/4 { b'''16\sf fis''' dis''' b'' fis'' dis'' }
    \tuplet 6/4 { b''16\sf fis'' dis'' b' fis' dis' } | % m.15
    \stemUp \tuplet 6/4 { b'16\ff fis' dis' \change Staff = "lower" b fis dis \change Staff = "upper" } \stemNeutral
    r4 r4 | % m.16
  }

  \repeat volta 2 {
    <b fis' a'! b'>8\f r8
    \ottava #1
    <b'' fis''' a''' b'''>8 r8
    <b'' fis''' a''' b'''>8 r8 | % m.17
    <b'' fis''' a''' b'''>2(\sf <e''' gis'''>4) | % m.18
    \tuplet 6/4 { gis'''16\p b''' a''' gis''' fis''' e''' }
    \tuplet 6/4 { dis'''16 cis''' b'' a'' gis'' fis'' }
    \ottava #0
    \tuplet 6/4 { e''16 dis'' cis'' b' a' gis' } | % m.19
    \tuplet 6/4 { fis'16 e' dis' cis' b a }
    \tuplet 6/4 { gis16_\markup { \italic "cresc." } b e' gis' b' e'' }
    \tuplet 6/4 { gis''16 b'' gis'' e'' b' gis' } | % m.20
    e'8\f r8
    \ottava #1
    <e''' b''' d'''' e''''>8 r8
    <e''' b''' d'''' e''''>8 r8 | % m.21
    <e''' b''' d'''' e''''>2( <a''' cis''''>4) | % m.22
    \tuplet 6/4 { cis''''16\p e'''' d'''' cis'''' b''' a''' }
    \tuplet 6/4 { gis'''16 fis''' e''' d''' cis''' b'' }
    \ottava #0
    \tuplet 6/4 { a''16 gis'' fis'' e'' d'' cis'' } | % m.23
    \tuplet 6/4 { b'16 a' gis' fis' e' d' }
    \tuplet 6/4 { cis'16_\markup { \italic "cresc." } e' a' cis'' e'' cis'' }
    \stemUp \tuplet 6/4 { a'16 e' cis' \change Staff = "lower" a e cis \change Staff = "upper" } \stemNeutral | % m.24
    \change Staff = "lower" \stemUp
    \tuplet 6/4 { a,16\ff b, cis dis! eis fis }
    \stemNeutral \change Staff = "upper"
    \tuplet 6/4 { gis16 a b cis' dis' eis' }
    \tuplet 6/4 { fis'16 gis' a' b' cis'' dis'' } | % m.25
    \tuplet 6/4 { eis''16 fis'' gis'' a'' b'' cis''' }
    \ottava #1
    \tuplet 6/4 { dis'''16 eis''' fis''' gis''' a''' b''' }
    \tuplet 6/4 { cis''''16 b''' a''' gis''' fis''' e''' } | % m.26
    \tuplet 6/4 { dis'''16_\markup { \italic "dimin." } gis''' fis''' e''' fis''' e''' }
    \tuplet 6/4 { dis'''16 e''' dis''' cis''' dis''' cis''' }
    \tuplet 6/4 { b''16 cis''' b'' a'' b'' a'' } | % m.27
    \ottava #0
    \tuplet 6/4 { gis''16 a'' gis'' fis'' gis'' fis'' }
    \tuplet 6/4 { e''16 fis'' e'' dis'' e'' dis'' }
    \tuplet 6/4 { cis''16 dis'' cis'' b' cis'' b' } | % m.28
    \tuplet 6/4 { b'16\p cis'' dis'' e'' fis'' gis'' }
    \tuplet 6/4 { a''16 b'' cis''' dis''' e''' fis''' }
    \tuplet 6/4 { gis'''16 fisis''' gis''' a''' gis''' a''' } | % m.29
    \ottava #1
    \tuplet 6/4 { ais'''16_\markup { \italic "cresc." } gisis''' ais''' b''' ais''' b''' }
    \tuplet 6/4 { bis'''16 aisis''' bis''' cis'''' bis''' cis'''' }
    \tuplet 6/4 { d''''16\< cis'''' d'''' dis'''' cisis'''' dis''''\! } | % m.30
    \tuplet 6/4 { e''''16\sf c'''' a''' e''' a''' c'''' }
    \tuplet 6/4 { e''''16\sf b''' gis''' e''' b'' gis'' }
    \ottava #0
    \tuplet 6/4 { e'''16\sf b'' gis'' e'' b' gis' } | % m.31
    \tuplet 6/4 { e''16\ff b' gis' e' b gis }
    r4 r4 | % m.32
  }
}

lower = {
  \clef bass
  \key e \major
  \time 3/4
  \omit TupletBracket

  \repeat volta 2 {
    <e, e>8 r8 <e gis b>8 r8 <e gis b>8 r8 | % m.1
    <a, a>8 r8 <a cis' e'>8 r8 <a cis' e'>8 r8 | % m.2
    <fis, fis>8 r8 <fis a dis'>8 r8 <fis a dis'>8 r8 | % m.3
    <fis, fis>8 r8 <fis a b>8 r8 <fis a b>8 r8 | % m.4
    <dis, dis>8 r8 <b, fis a>8 r8 <b, fis a>8 r8 | % m.5
    <b,, b,>8 r8 <b, dis a>8 r8 <b, dis a>8 r8 | % m.6
    <e, e>8 r8 <b, e gis>8 r8 <b, e gis>8 r8 | % m.7
    <e, e>8 r8 <e gis b>8 r8 <e gis b>8 r8 | % m.8
    <cis, cis>8 r8 <cis e ais>8 r8 <cis e ais>8 r8 | % m.9
    <fis, fis>8 r8 <fis ais cis'>8 r8 <fis ais cis'>8 r8 | % m.10
    <b, b>8 r8 <b dis' fis'>8 r8 <b dis' fis'>8 r8 | % m.11
    <e, e>8 r8 <e gis cis'>8 r8 <e gis cis'>8 r8 | % m.12
    <fis, fis>8 r8 <fis b dis'>8 r8 <fis b dis'>8 r8 | % m.13
    <fis, fis>8 r8 <fis ais e'>8 r8 <fis ais e'>8 r8 | % m.14
    <b, dis fis b>8 r8 \clef treble <b' dis'' fis''>8 r8 <b dis' fis'>8 r8 \clef bass | % m.15
    <b, dis fis>8 r8 <b,, b,>8\sf r8 r4 | % m.16
  }

  \repeat volta 2 {
    \tuplet 6/4 { b,,16 cis, dis, e, fis, gis, }
    \tuplet 6/4 { a,!16 b, cis dis e fis }
    \tuplet 6/4 { gis16 a b cis' dis' e' } \clef treble | % m.17
    \tuplet 6/4 { fis'16 gis' a' b' cis'' dis'' }
    \tuplet 6/4 { e''16_\markup { \italic "dim." } fis'' gis'' a'' b'' cis''' }
    \tuplet 6/4 { dis'''16 cis''' dis''' b'' cis''' dis''' } | % m.18
    \tuplet 6/4 { e'''16 dis''' cis''' b'' a'' gis'' }
    \tuplet 6/4 { fis''16 e'' dis'' cis'' b' a' }
    \tuplet 6/4 { gis'16 b' a' gis' fis' e' } \clef bass | % m.19
    \tuplet 6/4 { dis'16 cis' b a gis fis }
    e8 r8 r4 | % m.20
    \tuplet 6/4 { e,16 fis, gis, a, b, cis }
    \tuplet 6/4 { d16 e fis gis a b } \clef treble
    \tuplet 6/4 { cis'16 d' e' fis' gis' a' } | % m.21
    \tuplet 6/4 { b'16_\markup { \italic "dimin." } cis'' d'' e'' fis'' gis'' }
    \ottava #1
    \tuplet 6/4 { a''16 b'' cis''' d''' e''' fis''' }
    \tuplet 6/4 { gis'''16 fis''' gis''' e''' fis''' gis''' } | % m.22
    \tuplet 6/4 { a'''16 gis''' fis''' e''' d''' cis''' }
    \ottava #0
    \tuplet 6/4 { b''16 a'' gis'' fis'' e'' d'' }
    \tuplet 6/4 { cis''16 e'' d'' cis'' b' a' } | % m.23
    \tuplet 6/4 { gis'16 fis' e' d' cis' b }
    a8 r8 << { r4 } { s8 \clef bass s8 } >> | % m.24
    \stemDown
    \tuplet 6/4 { fis,,16 gis,, a,, b,, cis, dis,! }
    \stemNeutral
    \tuplet 6/4 { eis,16 fis, gis, a, b, cis }
    \tuplet 6/4 { dis16 eis fis gis a b } \clef treble | % m.25
    \tuplet 6/4 { cis'16 dis' eis' fis' gis' a' }
    \tuplet 6/4 { b'16 cis'' dis'' eis'' fis'' gis'' }
    \tuplet 6/4 { a''16 gis'' fis'' e'' dis'' cis'' } | % m.26
    \tuplet 6/4 { b'16 e'' dis'' cis'' dis'' cis'' }
    \tuplet 6/4 { b'16 cis'' b' a' b' a' }
    \tuplet 6/4 { gis'16 a' gis' fis' gis' fis' } | % m.27
    \tuplet 6/4 { e'16 fis' e' dis' e' dis' }
    \tuplet 6/4 { cis'16 dis' cis' b cis' b } \clef bass
    \tuplet 6/4 { a16 b a gis a gis } | % m.28
    gis8 r8 <gis b e'>8 r8 <e gis b>8 r8 | % m.29
    <b, fis a>2 <b, fis a>4 | % m.30
    <e a>8 r8 \clef treble <e'' gis'' b''>8 r8 <e' gis' b'>8 r8 \clef bass | % m.31
    <e gis b>8 r8 <e, e>8\sf r8 r4 | % m.32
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
    \tempo 4 = 138
  }
}
