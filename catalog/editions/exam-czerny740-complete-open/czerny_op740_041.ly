\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 41"
  subtitle = "Action of the Fingers of the Left Hand"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

ffz = #(make-dynamic-script "ffz")

upper = {
  \clef treble
  \key a \minor
  \time 2/4
  \tempo "Vivace." 4 = 100
  \omit TupletNumber
  \omit TupletBracket

  <c' e'>4->\p e'8-. <d' gis'>8-. | % m.1
  <c' a'>4-> e'8-. <d' gis'>8-. | % m.2
  <c' a'>4( e'8) r8 | % m.3
  r8 <e' c''>8-. <d' b'>8-. <c' a'>8-. | % m.4
  <b gis'>4-> b'8-._\markup { \italic "cresc." } <a' dis''>8-. | % m.5
  <gis' e''>4-> b'8-. <a' dis''>8-. | % m.6
  <gis' e''>4\sf <e'' b'' d'''!>4\sf~ | % m.7
  <e'' b'' d'''>8-. <e'' b'' d'''>8-. << { d'''8( e'''8) } \\ { <e'' b''>4 } >> | % m.8
  <e'' a'' c'''>4->\f <a'' e'''>8-. <a'' e''' a'''>8-. | % m.9
  <a'' d''' f''' a'''>4-> <d'' a'' d'''>8-. <d'' a'' c'''!>8-. | % m.10
  <d'' g'' b''>4-> <g'' d'''>8-. <g'' d''' g'''>8-. | % m.11
  <g'' c''' e'''>4-> <c'' g'' c'''>8-. <c'' g'' b''>8-. | % m.12
  <c'' f'' a''>4 <f'' c'''>8-. <f'' c''' f'''>8-. | % m.13
  <f'' b'' d'''>4 <f'' b''>8-. <fis'' a''>8-. | % m.14
  gis''8-. <gis'' b''>8-. <e'' gis'' b'' e'''>4~ | % m.15
  <e'' gis'' b'' e'''>8 <e'' gis''! b'' e'''>8-. <e'' gis'' b'' e'''>8-. <e'' gis'' d''' e'''>8-. | % m.16
  <e'' a'' c''' e'''>4->( <f'' a'' d''' f'''>8-.) <e'' a'' c''' e'''>8-. | % m.17
  <d'' g''! b'' d'''>4-> <e'' g'' c''' e'''>4-> | % m.18
  <e'' a'' c''' e'''>4->( <f'' a'' d''' f'''>8-.) <e'' a'' c''' e'''>8-. | % m.19
  <e'' gis'' b'' d'''>4-> <e'' a'' c''' e'''>4-> | % m.20
  <e'' gis'' b'' e'''>2~ | % m.21
  <e'' gis'' b'' e'''>8 <e'' gis''! b'' e'''>8 <e'' gis'' b'' e'''>8 <e'' gis'' b'' e'''>8 | % m.22
  <e'' a'' c''' e'''>2\fz~ | % m.23
  <e'' a'' c''' e'''>8 <e'' a'' c''' e'''>8 <e'' a'' c''' e'''>8 <e'' a'' c''' e'''>8 | % m.24
  <dis'' a'' c''' dis'''>2~ | % m.25
  <dis'' a'' c''' dis'''>8 <dis''! a'' c''' dis'''!>8 <dis'' a'' c''' dis'''>8 <dis'' a'' c''' dis'''>8 | % m.26
  <e'' a'' c''' e'''>4-> <f''! a'' c''' f'''!>4-> | % m.27
  <e'' a'' c''' e'''>4-> <dis'' a'' c''' dis'''>4-> | % m.28
  <e'' a'' c''' e'''>2\ffz | % m.29
  \ottava #1
  <e''' a''' c'''' e''''>8\arpeggio r8 <c''' e''' a''' c''''>8\arpeggio r8 | % m.30
  <a'' c''' e''' a'''>8\arpeggio \ottava #0 r8 <e'' a'' c''' e'''>8\arpeggio r8 | % m.31
  <c'' e'' a'' c'''>8\arpeggio r8 <a' c'' e'' a''>8\arpeggio r8 | % m.32
  e''8 \tuplet 3/2 { e''16[ a'' c'''] }
  \tuplet 3/2 { e'''16[ c''' a'' } \tuplet 3/2 { e'' c'' a'] } | % m.33
  \tuplet 3/2 { e''16[ c'' a' } \tuplet 3/2 { e' c' a] }
  \tuplet 3/2 { e'16[ c' a } \clef bass \tuplet 3/2 { e c a,] } | % m.34
  e8 \clef treble r8 <c'' e'' a'' c'''>8-> r8 | % m.35
  <b' e'' a'' b''>8-> r8 <b' d'' e'' gis'' b''>8-> r8 | % m.36
  <a' c'' e'' a''>8 r8 r4 | % m.37
  \ottava #1 <a'' c''' e''' a'''>8 \ottava #0 r8 r4 | % m.38
  <a c' e' a'>2\fermata | % m.39
  \bar "|."
}

lower = {
  \clef bass
  \key a \minor
  \time 2/4

  \tuplet 3/2 { a,16[ gis, a, } \tuplet 3/2 { a,, a, b,] }
  \tuplet 3/2 { c16[ d c } \tuplet 3/2 { b, c b,] } | % m.1
  \omit TupletNumber
  \omit TupletBracket
  \tuplet 3/2 { a,16[ gis, a, } \tuplet 3/2 { a,, a, b,] }
  \tuplet 3/2 { c16[ d c } \tuplet 3/2 { b, c b,] } | % m.2
  \tuplet 3/2 { a,16[ gis, a, } \tuplet 3/2 { a,, a, b,] }
  \tuplet 3/2 { c16[ b, c } \tuplet 3/2 { e, c d] } | % m.3
  \tuplet 3/2 { e16[ dis e } \tuplet 3/2 { e, e fis] }
  \tuplet 3/2 { gis16[ fis e } \tuplet 3/2 { a e a,] } | % m.4
  \tuplet 3/2 { e16[ dis e } \tuplet 3/2 { e, e fis] }
  \tuplet 3/2 { gis16[ a gis } \tuplet 3/2 { fis gis fis] } | % m.5
  \tuplet 3/2 { e16[ dis e } \tuplet 3/2 { e, e fis] }
  \tuplet 3/2 { gis16[ a gis } \tuplet 3/2 { fis gis fis] } | % m.6
  \tuplet 3/2 { e16[ dis e } \tuplet 3/2 { e, e fis] }
  \tuplet 3/2 { gis16[ a b } \tuplet 3/2 { c'! d'! e'] } | % m.7
  \clef treble
  \tuplet 3/2 { fis'16[ gis' a' } \tuplet 3/2 { b' gis' e'] }
  \clef bass
  \tuplet 3/2 { b16[ gis e } \tuplet 3/2 { b, gis, e,] } | % m.8
  \tuplet 3/2 { a,16[ gis, a, } \tuplet 3/2 { a,, a, b,] }
  \tuplet 3/2 { c16[ b, c } \tuplet 3/2 { cis bis, cis] } | % m.9
  \tuplet 3/2 { d16[ cis d } \tuplet 3/2 { d, d e] }
  \tuplet 3/2 { f16[ e f } \tuplet 3/2 { fis eis fis] } | % m.10
  \tuplet 3/2 { g16[ fis g } \tuplet 3/2 { g, g a] }
  \tuplet 3/2 { b16[ ais b } \tuplet 3/2 { g a! b] } | % m.11
  \tuplet 3/2 { c'16[ b c' } \tuplet 3/2 { c c' d'] }
  \tuplet 3/2 { e'16[ dis' e' } \tuplet 3/2 { c' d'! e'] } | % m.12
  \tuplet 3/2 { f'16[ e' f' } \tuplet 3/2 { f f' g'] }
  \clef treble
  \tuplet 3/2 { a'16[ gis' a' } \tuplet 3/2 { f' g'! a'] } | % m.13
  \tuplet 3/2 { b'16[ ais' b' } \tuplet 3/2 { b b' c''] }
  \tuplet 3/2 { d''16[ cis'' d'' } \tuplet 3/2 { dis'' cisis'' dis''] } | % m.14
  \tuplet 3/2 { e''16[ dis'' e'' } \tuplet 3/2 { b' gis' e'] }
  \clef bass
  \tuplet 3/2 { b16[ gis e } \tuplet 3/2 { b, gis, e,] } | % m.15
  \tuplet 3/2 { dis,16[ g,! f, } \tuplet 3/2 { d,! e, d,] }
  \tuplet 3/2 { c,16[ d, c, } \tuplet 3/2 { b,, c, b,,] } | % m.16
  \tuplet 3/2 { a,,16[ a, b, } \tuplet 3/2 { c b, a,] }
  \tuplet 3/2 { c,16[ c d } \tuplet 3/2 { e d c] } | % m.17
  \tuplet 3/2 { g,16[ g a } \tuplet 3/2 { b a g] }
  \tuplet 3/2 { c16[ c' d' } \tuplet 3/2 { e' d' c'] } | % m.18
  \tuplet 3/2 { a,16[ a b } \tuplet 3/2 { c' b a] }
  \tuplet 3/2 { c16[ c' d' } \tuplet 3/2 { e' d' c'] } | % m.19
  \tuplet 3/2 { e,16[ e fis } \tuplet 3/2 { gis fis e] }
  \tuplet 3/2 { a,16[ a b } \tuplet 3/2 { c' b a] } | % m.20
  \tuplet 3/2 { dis,16[ a, fis, } \tuplet 3/2 { c a, dis] }
  \tuplet 3/2 { c16[ fis dis } \tuplet 3/2 { a fis c'] } | % m.21
  \tuplet 3/2 { a16[ fis dis } \tuplet 3/2 { c a, fis,] }
  \tuplet 3/2 { dis,16[ fis, a, } \tuplet 3/2 { c a, fis,] } | % m.22
  \tuplet 3/2 { e,16[ c a, } \tuplet 3/2 { e c a] }
  \tuplet 3/2 { e16[ c' a } \tuplet 3/2 { e' c' a'] } | % m.23
  \tuplet 3/2 { e'16[ c' a } \tuplet 3/2 { e c a,] }
  \tuplet 3/2 { e16[ c a, } \tuplet 3/2 { e, a, c] } | % m.24
  \tuplet 3/2 { f,16[ c a, } \tuplet 3/2 { f c a] }
  \tuplet 3/2 { f16[ c' a } \tuplet 3/2 { f' c' a'] } | % m.25
  \tuplet 3/2 { f'16[ c' a } \tuplet 3/2 { f c a,] }
  \tuplet 3/2 { f16[ c a, } \tuplet 3/2 { f, a, c] } | % m.26
  <<
    {
      \omit TupletNumber
      \omit TupletBracket
      \tuplet 3/2 { e,16[ a, c } \tuplet 3/2 { e c a,] }
      \tuplet 3/2 { dis,16[ a, c } \tuplet 3/2 { dis c a,] }
    }
    \\
    { e,8 s8 dis,8 s8 }
  >> | % m.27
  <<
    {
      \omit TupletNumber
      \omit TupletBracket
      \tuplet 3/2 { e,16[ a, c } \tuplet 3/2 { e c a,] }
      \tuplet 3/2 { f,!16[ a, c } \tuplet 3/2 { f c a,] }
    }
    \\
    { e,8 s8 f,!8 s8 }
  >> | % m.28
  \tuplet 3/2 { e,16[ dis, e, } \tuplet 3/2 { e,, e, gis,] }
  \tuplet 3/2 { a,16[ gis, a, } \tuplet 3/2 { a,, a, b,] } | % m.29
  \tuplet 3/2 { c16[ b, c } \tuplet 3/2 { c, c dis] }
  \tuplet 3/2 { e16[ dis e } \tuplet 3/2 { e, e gis] } | % m.30
  \tuplet 3/2 { a16[ gis a } \tuplet 3/2 { a, a b] }
  \tuplet 3/2 { c'16[ b c' } \tuplet 3/2 { c c' dis'] } | % m.31
  \tuplet 3/2 { e'16[ dis' e' } \tuplet 3/2 { e e' gis'] }
  \clef treble
  \tuplet 3/2 { a'16[ gis' a' } \tuplet 3/2 { a a' b'] } | % m.32
  \tuplet 3/2 { c''16[ b' c'' } \tuplet 3/2 { e' a' c''] }
  \tuplet 3/2 { e''16[ c'' a' } \tuplet 3/2 { e' c' a] } | % m.33
  \clef bass
  \tuplet 3/2 { e'16[ c' a } \tuplet 3/2 { e c a,] }
  \tuplet 3/2 { e16[ c a, } \tuplet 3/2 { e, c, a,,] } | % m.34
  <e,, e,>8 r8 <e, e>8-> r8 | % m.35
  <e,, e,>8-> r8 <e, e>8-> r8 | % m.36
  \tuplet 3/2 { a,,16[\sustainOn c, e, } \tuplet 3/2 { a, c e] }
  \clef treble
  \tuplet 3/2 { a16[ c' e' } \tuplet 3/2 { a' c'' e''] } | % m.37
  \tuplet 3/2 { a''16[ e'' c'' } \tuplet 3/2 { a' e' c'] }
  \clef bass
  \tuplet 3/2 { a16[ e c } \tuplet 3/2 { a, e, c,] } | % m.38
  <a,, a,>2_\fermata\sustainOff | % m.39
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
    \tempo 4 = 100
  }
}
