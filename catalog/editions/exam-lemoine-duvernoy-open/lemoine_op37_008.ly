\version "2.26.0"

\header {
  title = "Études enfantines, Op. 37 — No. 8"
  composer = "Henry Lemoine (1786-1854)"
  tagline = ##f
}

rh = {
  \clef treble
  \key g \major
  \time 4/4
  \tempo "Allegretto moderato" 4 = 104

  \repeat volta 2 {
    \tuplet 3/2 { d'8\ff_\markup { \italic "legato" }( b g) }
    \tuplet 3/2 { a8( b c') }
    \tuplet 3/2 { d'8( b g) }
    \tuplet 3/2 { a8( b c') } | % m.1

    \omit TupletNumber
    \omit TupletBracket
    \tuplet 3/2 { d'8 b g } \tuplet 3/2 { a8 b c' }
    \tuplet 3/2 { d'8 e' fis' } \tuplet 3/2 { g'8 fis' g' } | % m.2
    \tuplet 3/2 { a'8 fis' d' } \tuplet 3/2 { e'8 fis' g' }
    \tuplet 3/2 { a'8 fis' d' } \tuplet 3/2 { e'8 fis' g' } | % m.3
    \tuplet 3/2 { a'8 fis' d' } \tuplet 3/2 { e'8 fis' g' }
    \tuplet 3/2 { a'8 b' c'' } \tuplet 3/2 { d''8 e'' fis'' } | % m.4
    \tuplet 3/2 { g''8 fis'' e'' } \tuplet 3/2 { d''8 e'' d'' }
    \tuplet 3/2 { cis''8 d'' cis'' } \tuplet 3/2 { b'8 cis'' b' } | % m.5
    \tuplet 3/2 { a'8 b' a' } \tuplet 3/2 { g'8 a' g' }
    \tuplet 3/2 { fis'8 g' fis' } \tuplet 3/2 { e'8 fis' e' } | % m.6
    \tuplet 3/2 { a'8 fis' d' } \tuplet 3/2 { e'8 fis' g' }
    \tuplet 3/2 { a'8 fis' d' } \tuplet 3/2 { e'8 fis' g' } | % m.7
    \tuplet 3/2 { a'8 fis' d' } \tuplet 3/2 { e'8 fis' g' }
    \tuplet 3/2 { a'8 b' cis'' } \tuplet 3/2 { d''8 cis'' d'' } | % m.8
    \tuplet 3/2 { e''8 cis'' a' } \tuplet 3/2 { b'8 cis'' d'' }
    \tuplet 3/2 { e''8 cis'' a' } \tuplet 3/2 { b'8 cis'' d'' } | % m.9
    \tuplet 3/2 { e''8 cis'' a' } \tuplet 3/2 { b'8 cis'' d'' }
    \tuplet 3/2 { e''8 fis'' g'' } \tuplet 3/2 { a''8 b'' cis''' } | % m.10
    \tuplet 3/2 { d'''8 cis''' b'' } \tuplet 3/2 { a''8 g'' fis'' }
    \tuplet 3/2 { a''8 g'' fis'' } \tuplet 3/2 { e''8 d'' cis'' } | % m.11
    \tuplet 3/2 { e''8 d'' c''! } \tuplet 3/2 { b'8 a' g' }
    \tuplet 3/2 { fis'8 e' d' } \tuplet 3/2 { c'8 b a } | % m.12
  }

  \mark \markup { \smallCaps "CODA." }
  \tuplet 3/2 { g8 b c' } \tuplet 3/2 { d'8 e' fis' }
  \tuplet 3/2 { g'8 b' c'' } \tuplet 3/2 { d''8 e'' fis'' } | % m.13
  g''4 r4 <b d' g'>4\ff r4 | % m.14
  \bar "|."
}

lh = {
  \clef bass
  \key g \major
  \time 4/4

  \repeat volta 2 {
    \tuplet 3/2 { d8( b, g,) }
    \tuplet 3/2 { a,8( b, c) }
    \tuplet 3/2 { d8( b, g,) }
    \tuplet 3/2 { a,8( b, c) } | % m.1

    \omit TupletNumber
    \omit TupletBracket
    \tuplet 3/2 { d8 b, g, } \tuplet 3/2 { a,8 b, c }
    \tuplet 3/2 { d8 e fis } \tuplet 3/2 { g8 fis g } | % m.2
    \tuplet 3/2 { a8 fis d } \tuplet 3/2 { e8 fis g }
    \tuplet 3/2 { a8 fis d } \tuplet 3/2 { e8 fis g } | % m.3
    \tuplet 3/2 { a8 fis d } \tuplet 3/2 { e8 fis g }
    \tuplet 3/2 { a8 b c' } \tuplet 3/2 { d'8 e' fis' } | % m.4
    \tuplet 3/2 { g'8 fis' e' } \tuplet 3/2 { d'8 e' d' }
    \tuplet 3/2 { cis'8 d' cis' } \tuplet 3/2 { b8 cis' b } | % m.5
    \tuplet 3/2 { a8 b a } \tuplet 3/2 { g8 a g }
    \tuplet 3/2 { fis8 g fis } \tuplet 3/2 { e8 fis e } | % m.6
    \tuplet 3/2 { a8 fis d } \tuplet 3/2 { e8 fis g }
    \tuplet 3/2 { a8 fis d } \tuplet 3/2 { e8 fis g } | % m.7
    \tuplet 3/2 { a8 fis d } \tuplet 3/2 { e8 fis g }
    \tuplet 3/2 { a8 b cis' } \tuplet 3/2 { d'8 cis' d' } | % m.8
    \tuplet 3/2 { e'8 cis' a } \tuplet 3/2 { b8 cis' d' }
    \tuplet 3/2 { e'8 cis' a } \tuplet 3/2 { b8 cis' d' } | % m.9
    \tuplet 3/2 { e'8 cis' a } \tuplet 3/2 { b8 cis' d' }
    \clef treble
    \tuplet 3/2 { e'8 fis' g' } \tuplet 3/2 { a'8 b' cis'' } | % m.10
    \tuplet 3/2 { d''8 cis'' b' } \tuplet 3/2 { a'8 g' fis' }
    \tuplet 3/2 { a'8 g' fis' } \tuplet 3/2 { e'8 d' cis' } | % m.11
    \clef bass
    \tuplet 3/2 { e'8 d' c'! } \tuplet 3/2 { b8 a g }
    \tuplet 3/2 { fis8 e d } \tuplet 3/2 { c8 b, a, } | % m.12
  }

  \tuplet 3/2 { g,8 b, c } \tuplet 3/2 { d8 e fis }
  \tuplet 3/2 { g8 b c' } \tuplet 3/2 { d'8 e' fis' } | % m.13
  g'4 r4 <g, d>4 r4 | % m.14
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
    \tempo 4 = 104
  }
}
