\version "2.26.0"

\header {
  title = "Sonatina in F major, Op. 55 No. 4 — I. Allegro non tanto"
  composer = "Friedrich Kuhlau (1786–1832)"
  tagline = ##f
}

upper = {
  \clef treble
  \key f \major
  \time 3/4
  \tempo "Allegro non tanto"

  \partial 4
  \repeat volta 2 {
    c''8.[_\markup { \italic "dol: e ligato." } a'16] | % m.0
    f''8.[ c''16] a''4. f''8 | % m.1
    e''8.[ g''16] bes''4. bes''8 | % m.2
    \tuplet 3/2 { bes''8[ a'' g''] } \tuplet 3/2 { g''8[ f'' e''] } \tuplet 3/2 { f''8[ e'' d''] } | % m.3
    c''4( f''4) f''8.[_\markup { \italic "cresc." } c''16] | % m.4
    a''8.[ f''16] c'''4. c'''8 | % m.5
    c'''8.\>[ b''32 a''32] g''4.\!\p g''8 | % m.6
    \tuplet 3/2 { a''8[ f'' d''] } c''4 b'4\trill | % m.7
    \tuplet 3/2 { c''8[ g' a'] } \tuplet 3/2 { b'8[\< c'' d''] } \tuplet 3/2 { e''8[ d'' c''\!] } | % m.8
    g''4\>~ \tuplet 3/2 { g''8\![ e'' c''] } \tuplet 3/2 { f''8[ d'' b'] } | % m.9
    \tuplet 3/2 { c''8[ g' a'] } \tuplet 3/2 { b'8[\< c'' d''] } \tuplet 3/2 { e''8[ d'' c''\!] } | % m.10
    a''4\>~ \tuplet 3/2 { a''8\![ f'' d''] } \tuplet 3/2 { f''8[ d'' b'] } | % m.11
    \tuplet 3/2 { c''8[_\markup { \italic "cresc." } g' c''] } \tuplet 3/2 { e''8[ c'' e''] } \tuplet 3/2 { g''8[ e'' g''] } | % m.12
    c'''4 <e' g' c''>4\sf
  }

  \repeat volta 2 {
    c''8.[(\p c'''16]) | % m.13b
    c'''4._\markup { \italic "espressivo." } bes''8[ a'' g''] | % m.14
    g''4( fis''4) fis''8.[ fis''16] | % m.15
    g''4.. d''16 a''8.[ d''16] | % m.16
    c'''4( bes''4) bes''8.[ bes''16] | % m.17
    bes''4. a''8[ g'' f''] | % m.18
    f''4( e''4) e''8.[ e''16] | % m.19
    f''4.. c''16 g''8.[ c''16] | % m.20
    gis''4( a''4) a''8.[ f''16] | % m.21
    \tuplet 3/2 { e''8[ g'' bes''~] } \tuplet 3/2 { bes''8[ g'' e''] } \tuplet 3/2 { c''8[ d'' bes'] } | % m.22
    \tuplet 3/2 { a'8[ c'' f''] } a''4\>~ \tuplet 3/2 { a''8\![ g'' f''] } | % m.23
    \tuplet 3/2 { e''8[ g'' bes''~] } \tuplet 3/2 { bes''8[ g'' e''] } \tuplet 3/2 { c''8[ d'' bes'] } | % m.24
    \tuplet 3/2 { a'8[ c'' f''] } a''4\>~ \tuplet 3/2 { a''8\![ g'' f''] } | % m.25
    \tuplet 3/2 { e''8[ d'' cis''] } \tuplet 3/2 { e''8\>[ d'' a'\!] } \tuplet 3/2 { c''8\>[ bes' g'\!] } | % m.26
    f'8.[ g'32 f'32] e'4 \tuplet 3/2 { g'8[\< c'' e''] } | % m.27
    g''4\!\>~ \tuplet 3/2 { g''8[ e'' c''] } \tuplet 3/2 { f''8[ d'' b'\!] } | % m.28
    c''4 r4 \tuplet 3/2 { c''8[\< e'' g''] } | % m.29
    bes''4\!\>~ \tuplet 3/2 { bes''8[ g'' c''] } \tuplet 3/2 { aes''8[ f'' c''\!] } | % m.30
    \tuplet 3/2 { g''8[ e'' c''] } r4 c''8.[_\markup { \italic "dol:" } a'16] | % m.31
    f''8.[ c''16] a''4. f''8 | % m.32
    e''8.[ g''16] bes''4. bes''8 | % m.33
    \tuplet 3/2 { bes''8[ a'' g''] } \tuplet 3/2 { g''8[ f'' e''] } \tuplet 3/2 { f''8[ e'' d''] } | % m.34
    c''4( f''4) f''8.[ f''16] | % m.35
    f''8.[_\markup { \italic "cresc." } d''16] bes''8.[ f''16] d'''8.[ bes''16] | % m.36
    f'''8.\>[ e'''32 d'''32] c'''4.\!\p c'''8 | % m.37
    \tuplet 3/2 { d'''8[ bes'' g''] } f''4 e''4\trill | % m.38
    \tuplet 3/2 { f''8[ c'' d''] } \tuplet 3/2 { e''8[\< f'' g''] } \tuplet 3/2 { a''8[ g'' f''\!] } | % m.39
    c'''4\>~ \tuplet 3/2 { c'''8\![ a'' f''] } \tuplet 3/2 { bes''8[ g'' e''] } | % m.40
    \tuplet 3/2 { f''8[ c'' d''] } \tuplet 3/2 { e''8[\< f'' g''] } \tuplet 3/2 { a''8[ g'' f''\!] } | % m.41
    d'''4\>~ \tuplet 3/2 { d'''8\![ bes'' g''] } \tuplet 3/2 { bes''8[ g'' e''] } | % m.42
    \tuplet 3/2 { f''8[_\markup { \italic "cresc." } c'' f''] } \tuplet 3/2 { a''8[ f'' a''] } \tuplet 3/2 { c'''8[ a'' c'''] } | % m.43
    f'''4 <a' c'' f''>4\sf
  }
  r4 \bar "|." | % m.44b
}

lower = {
  \clef bass
  \key f \major
  \time 3/4

  \partial 4
  \repeat volta 2 {
    r4 | % m.0
    \tuplet 3/2 { f8[ a c'] } \tuplet 3/2 { f8[ a c'] } \tuplet 3/2 { f8[ a c'] } | % m.1
    \tuplet 3/2 { g8[ bes c'] } \tuplet 3/2 { g8[ bes c'] } \tuplet 3/2 { g8[ bes c'] } | % m.2
    \tuplet 3/2 { e8[ bes c'] } \tuplet 3/2 { e8[ bes c'] } \tuplet 3/2 { e8[ bes c'] } | % m.3
    \tuplet 3/2 { f8[ a c'] } \tuplet 3/2 { f8[ a c'] } \tuplet 3/2 { f8[ a c'] } | % m.4
    \tuplet 3/2 { f8[ a c'] } \tuplet 3/2 { f8[ a c'] } \tuplet 3/2 { f8[ a c'] } | % m.5
    \tuplet 3/2 { e8[ g c'] } \tuplet 3/2 { e8[ g c'] } \tuplet 3/2 { e8[ g c'] } | % m.6
    \tuplet 3/2 { f8[ a d'] } \tuplet 3/2 { g8[ c' e'] } \tuplet 3/2 { g8[ d' f'] } | % m.7
    <c' e'>4 r4 r4 | % m.8
    \tuplet 3/2 { g8[ c' e'] } \tuplet 3/2 { g8[ c' e'] } \tuplet 3/2 { g8[ d' f'] } | % m.9
    <c' e'>4 r4 r4 | % m.10
    \tuplet 3/2 { f8[ a d'] } \tuplet 3/2 { f8[ a d'] } \tuplet 3/2 { g8[ d' f'] } | % m.11
    <c' e'>4 <c' e'>4 <c' e'>4 | % m.12
    <c' e'>4 <c c'>4
  }

  \repeat volta 2 {
    r4 \clef treble | % m.13b
    \tuplet 3/2 { c'8[ e' g'] } \tuplet 3/2 { c'8[ e' g'] } \tuplet 3/2 { c'8[ ees' g'] } | % m.14
    \tuplet 3/2 { c'8[ d' a'] } \tuplet 3/2 { c'8[ d' a'] } \tuplet 3/2 { c'8[ d' a'] } | % m.15
    \tuplet 3/2 { bes8[ d' g'] } \tuplet 3/2 { bes8[ d' g'] } \clef bass \tuplet 3/2 { g8[ bes d'] } | % m.16
    \tuplet 3/2 { f8[ bes d'] } \tuplet 3/2 { f8[ bes d'] } \tuplet 3/2 { f8[ bes d'] } | % m.17
    \tuplet 3/2 { g8[ bes d'] } \tuplet 3/2 { g8[ bes d'] } \tuplet 3/2 { g8[ bes des'] } | % m.18
    \tuplet 3/2 { g8[ bes c'] } \tuplet 3/2 { g8[ bes c'] } \tuplet 3/2 { g8[ bes c'] } | % m.19
    \tuplet 3/2 { f8[ a c'] } \tuplet 3/2 { f8[ a c'] } \tuplet 3/2 { e8[ bes c'] } | % m.20
    \tuplet 3/2 { e8[ bes c'] } \tuplet 3/2 { f8[ a c'] } \tuplet 3/2 { f8[ a c'] } | % m.21
    \tuplet 3/2 { g8[ bes c'] } \tuplet 3/2 { g8[ bes c'] } \tuplet 3/2 { e8[ bes c'] } | % m.22
    \tuplet 3/2 { f8[ a c'] } \tuplet 3/2 { f8[ a c'] } \tuplet 3/2 { f8[ a c'] } | % m.23
    \tuplet 3/2 { g8[ bes c'] } \tuplet 3/2 { g8[ bes c'] } \tuplet 3/2 { e8[ bes c'] } | % m.24
    \tuplet 3/2 { f8[ a c'] } \tuplet 3/2 { f8[ a c'] } \tuplet 3/2 { f8[ a c'] } | % m.25
    bes2. | % m.26
    << { a4_( g4) } \\ { c2 } >> r4 | % m.27
    r4 \clef treble <c' e' g'>4 <c' f' aes'>4 | % m.28
    <c' e' g'>4 <c' e' g'>4 r4 | % m.29
    r4 <c' e' g'>4 <c' f' aes'>4 | % m.30
    <c' e' g'>4 <c' e' g'>4 r4 \clef bass | % m.31
    \tuplet 3/2 { f8[ a c'] } \tuplet 3/2 { f8[ a c'] } \tuplet 3/2 { f8[ a c'] } | % m.32
    \tuplet 3/2 { g8[ bes c'] } \tuplet 3/2 { g8[ bes c'] } \tuplet 3/2 { g8[ bes c'] } | % m.33
    \tuplet 3/2 { e8[ bes c'] } \tuplet 3/2 { e8[ bes c'] } \tuplet 3/2 { e8[ bes c'] } | % m.34
    \tuplet 3/2 { f8[ a c'] } \tuplet 3/2 { f8[ a c'] } \tuplet 3/2 { a8[ ees' f'] } | % m.35
    \tuplet 3/2 { bes8[ d' f'] } \tuplet 3/2 { bes8[ d' f'] } \tuplet 3/2 { bes8[ d' f'] } | % m.36
    \tuplet 3/2 { a8[ c' f'] } \tuplet 3/2 { a8[ c' f'] } \tuplet 3/2 { a8[ c' f'] } \clef treble | % m.37
    \tuplet 3/2 { bes8[ d' g'] } \tuplet 3/2 { c'8[ f' a'] } \tuplet 3/2 { c'8[ g' bes'] } | % m.38
    <f' a'>4 r4 r4 | % m.39
    \tuplet 3/2 { c'8[ f' a'] } \tuplet 3/2 { c'8[ f' a'] } \tuplet 3/2 { c'8[ g' bes'] } | % m.40
    <f' a'>4 r4 r4 | % m.41
    \tuplet 3/2 { bes8[ d' g'] } \tuplet 3/2 { bes8[ d' g'] } \tuplet 3/2 { c'8[ g' bes'] } | % m.42
    <f' a'>4 <f' a'>4 <f' a'>4 | % m.43
    <f' a'>4 \clef bass <f f'>4
  }
  r4 | % m.44b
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
    \tempo 4 = 116
  }
}
