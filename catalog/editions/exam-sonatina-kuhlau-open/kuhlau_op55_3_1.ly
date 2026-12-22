\version "2.26.0"

\header {
  title = "Sonatina in C major, Op. 55 No. 3 — I. Allegro con spirito"
  composer = "Friedrich Kuhlau (1786–1832)"
  tagline = ##f
}

upper = {
  \clef treble
  \key c \major
  \time 4/4
  \tempo "Allegro con spirito"

  \repeat volta 2 {
    \partial 4.
    <e' c''>8-.[_\markup { \italic "dolce." } <f' d''>-.-- <g' e''>-.--] | % m.0
    \set Timing.measureLength = #(ly:make-moment 4/4)
    <a' f''>4.->( <g' e''>8-.) <f' d''>4.--( <fis' dis''>8-.) | % m.1
    <g' e''>4.->( <f'! d''!>8-.) <e' c''>4.-- c''8-. | % m.2
    b'16--[( a' g' f'] fis'[_\markup { \italic "cresc." } g' a' b'] c''[ d'' e'' f''!]) g''8-. <b' g''>8-.\mf | % m.3
    <b' g''>8-.[ <c'' g''>-. <b' g''>-. <c'' g''>-.] <b' g''>8-. g'16[(\p a'] b'[ c'' d'' e''] | % m.4
    <d'' f''>4.->_\markup { \italic "dolce." } <c'' e''>8-.) <b' d''>4.--( <b' d''>8-.) | % m.5
    <e'' g''>4.->( <d'' f''>8-.) <cis'' e''>4.--(\< <cis'' e''>8-.\! | % m.6
    <d'' f''>8-.)[\mf a''16->( g''] f''[ e'' d'' c''] b'8-.)[ b''16->( a''] g''[ f'' e'' d'']) | % m.7
    c''8-.[ <g' b'>-. <g' c''>-. <g' b'>-.] <g' c''>4-- r4 | % m.8
    c'''8[\sf(\> b''16 a''] g''[ f'' e'' d''] c''[ b' a' g'] f'[ e' d' c'\!]) | % m.9
    b8-.[ b-.] d'16[( c' b c'] d'4-.) r4 | % m.10
    d'''8[\sf(\> c'''16 b''] a''[ g'' f'' e''] d''[ c'' b' a'] g'[ f' e' d'\!]) | % m.11
    c'8-.[ c'-.] e'16[( d' c' d'] e'4-.) r8 e''8-.\p | % m.12
    e''8-.[ e''-.] e''8--[( fis''16 gis''] a''8-.) c'''4->( a''8 | % m.13
    b''8-.) e'''4->( b''8) c'''16[( d''' c''' b''] a''8-. c'''16--[ b'']) | % m.14
    a''16[( g'' fis'' e''] d''[ e'' f''! fis''] g''8-.) b''4->( g''8 | % m.15
    a''8-.) d'''4->( a''8) b''16[( c''' b'' a''] g''8-. b''16[ a'']) | % m.16
    g''16[\f( fis'' e'' d''] cis''[ d'' e'' d''] c''![ b' a' g'] fis'[ g' a' g'] | % m.17
    fis'16[ e' dis' e'] fis'[_\markup { \italic "cresc." } gis' a' b'] c''[ b' a' gis'] a'[ b' c'' d''!] | % m.18
    e''16--[ d'' c'' b'] c''--[ b' a' g'] fis'[ g' a' b'] c''[ d'' e'' fis'']) | % m.19
    g''4-. <b' d'' g''>4-.\ff <b' d'' g''>4-. <b g'>8-.[\p <c' a'>-.--] | % m.20
    <d' b'>2--~ <d' b'>8[ <b g'>-. <c' a'>-.-- <d' b'>-.--] | % m.21
    <e' c''>2--~ <e' c''>8[_\markup { \italic "cresc." } <c' a'>-. <d' b'>-.-- <e' c''>-.--] | % m.22
    <f' d''>2->~ <f' d''>8[ <d' b'>-. <e' c''>-. <f' d''>-.] | % m.23
    \set Timing.measureLength = #(ly:make-moment 5/8)
    <g' e''>2\sf~ <g' e''>8-. | % m.24
  }

  \repeat volta 2 {
    \set Timing.measureLength = #(ly:make-moment 3/8)
    <e' c''>8-.[_\markup { \italic "dolce." } <f' d''>-.-- <g' e''>-.--] | % m.25
    \set Timing.measureLength = #(ly:make-moment 4/4)
    <a' f''>4.->( <g' e''>8-.) <f' d''>4.--( <fis' dis''>8-.) | % m.26
    <g' e''>2->~ <g' e''>8-.[ <gis' e''>-.-- <a' e''>-.-- <ais' e''>-.--] | % m.27
    <b' e''>4.->--( <b' e''>8-.) <dis'' fis''>4.--( <dis'' fis''>8-.) | % m.28
    <e'' g''>2->~ <e'' g''>8-.[ <b' g''>-. <c'' g''>-.-- <cis'' g''>-.--] | % m.29
    <d''! g''>4.->(_\markup { \italic "poco a poco cresc." } <d'' g''>8-.) <fis'' a''>4.--( <fis'' a''>8-.) | % m.30
    <g'' b''>2->~ <g'' b''>8-.[ <g'' b''>-. <a'' c'''>-. <ais'' cis'''>-.] | % m.31
    <b'' d'''>2->~ <b'' d'''>8-.[ <b'' d'''>-. <c''' es'''>-. <cis''' e'''!>-.] | % m.32
    <d''' f'''>2->\f~ <d''' f'''>8-.[ <c'''! e'''>-. <b'' d'''>-. <a'' c'''>-.] | % m.33
    <g'' b''>8-. r8 <f'' a''>8-. r8 <e'' g''>8-. r8 <dis'' fis''>8-. r8 | % m.34
    <d''! f''!>4--\p r4 <cis'' e''>4-- r4 | % m.35
    <d'' f''>4-- r4 <b' d''>4-- r4 | % m.36
    c'''8[\f(\> b''16 a''] g''[ f'' e'' d''] c''[ b' a' g'] f'[ e' d' c'\!]) | % m.37
    b8-.[(\p b-.] d'16[ c' b c'] d'4-.) r4 | % m.38
    d'''8[\f(\> c'''16 b''] a''[ g'' f'' e''] d''[ c'' b' a'] g'[ f' e' d'\!]) | % m.39
    c'8-.[ c'-.] e'16[( d' c' d'] e'4-.) r8 e''8-.\p | % m.40
    e''8-.[ e''-.] e''8--[( fis''16 gis''] a''8-.) c'''4->( a''8 | % m.41
    b''8-.) e'''4->( b''8) c'''16[( d''' c''' b''] a''8-. c'''8->) | % m.42
    c''8-.[ c''-.] c''8--[( d''16 e''] f''8-.) a''4->( f''8 | % m.43
    g''8-.) c'''4->( g''8) a''16[( bes'' a'' g''] f''8) r8 | % m.44
    r8 d'''4->( a''8) b''!16[( c''' b'' a''] g''8) r8 | % m.45
    r8 g'''4->( d'''8) e'''16[( f''' e''' d'''] c'''8-. e'''16->[ d''']) | % m.46
    c'''16[\f( b'' a'' g''] fis''[ g'' a'' g''] f''![ e'' d'' c''] b'[ c'' d'' c''] | % m.47
    b'16[ a' gis' a'] b'[_\markup { \italic "cresc." } cis'' d'' e''] f''->[ e'' d'' cis''] d''[ e'' f'' g''!] | % m.48
    a''16->[ g'' f'' e''] f''->[ e'' d'' c''] b'[ c'' d'' e''] f''[ g'' a'' b'']) | % m.49
    c'''4-.\ff <g'' d'''>4-. <g'' e'''>4-. r8 g'''16->[( f'''] | % m.50
    e'''16[\f d''' c''' b''] c'''[ d''' e''' d'''] c'''[ b'' a'' g''] fis''[ g'' a'' g''] | % m.51
    f''!16[ e'' d'' cis''] d''[ e'' f'' e''] d''[ e'' c''! d''] b'[ c'' a' b']) | % m.52
    g'8-. r8 r4 r8 <d'' f''>8-.[ <e'' g''>-. <b' d''>-.] | % m.53
    c''8-.[ e''16( g''] c'''--[ e''' c''' g''] e''--[ c''' g'' e''] c''--[ g'' e'' c'']) | % m.54
    g'8-. r8 r4 r8 <d'' f''>8-.[ <e'' g''>-. <b' d''>-.] | % m.55
    c''8-.[ e''16( g''] c'''--[ e''' c''' g''] e''--[ c''' g'' e''] c''--[ g'' e'' c'']) | % m.56
    g'8-. r8 r4 r8 <d'' f''>8-.[ <e'' g''>-. <b' d''>-.] | % m.57
  }
  \alternative {
    {
      \set Timing.measureLength = #(ly:make-moment 5/8)
      c''4-. <e' g' c''>4-. <e' g' c''>8-. | % m.58a
    }
    {
      \set Timing.measureLength = #(ly:make-moment 4/4)
      c''4-. <e' g' c''>4-. <e' g' c''>4-. r4 \bar "|." | % m.58b
    }
  }
}

lower = {
  \clef bass
  \key c \major
  \time 4/4

  \repeat volta 2 {
    \partial 4.
    r8 r4 | % m.0
    \set Timing.measureLength = #(ly:make-moment 4/4)
    r8 c'8-.[ c'-.] r8 r8 c'8-.[ c'-.] r8 | % m.1
    r8 c'8-.[ c'-.] r8 r8 c'8-.[ c'-.] r8 | % m.2
    <g d'>2->( <b d'>4.) <b d'>8-. | % m.3
    <g d'>8-.[ <c' e'>-. <g d'>-. <c' e'>-.] <g d'>8-. r8 r4 \clef treble | % m.4
    r8 g'8-.[ g'-.] r8 r8 <f' g'>8-.[ <f' g'>-.] r8 | % m.5
    r8 <e' g'>8-.[ <e' g'>-.] r8 r8 <a g'>8-.[ <a g'>-.] r8 | % m.6
    <d' f'>4 r4 \clef bass <g f'>2->( | % m.7
    <c' e'>8-.)[ <g d'>-. <c' e'>-. <g d'>-.] <c' e'>4-- r4 | % m.8
    <c e g>1(\sf | % m.9
    <d f g>4-.) <c e g>4-. <d f g>4-. r4 | % m.10
    <b, f g>1(\f | % m.11
    <c e g>4-.) <d f g>4-. <c e g>4-. r4 | % m.12
    c'8[\pp e' <b d'> e'] <a c'>[ e' <a c'> e'] | % m.13
    <gis d'>8[_\markup { \italic "legato." } e' <gis d'> e'] <a c'>[ e' <a c'> e'] | % m.14
    <a c'>8[ d' <a c'> d'] <g b>[ d' <g b> d'] | % m.15
    <fis c'>8[ d' <fis c'> d'] <g b>[ d' <g b> d'] | % m.16
    <a c'>1(\sf | % m.17
    c'1) | % m.18
    r4 <d g b>4-. <d g b>4-. <d g b>4-. | % m.19
    <g b>4-. g4-. g,4-. r4 | % m.20
    r8 g,8-.[ b,-. d-.] g4-- r4 | % m.21
    r8 g,8-.[ c-. e-.] g4-- r4 | % m.22
    r8 g,8-.[ b,-. d-.] g4-- r4 | % m.23
    \set Timing.measureLength = #(ly:make-moment 5/8)
    r16 c16[\f(\< d e] f[ g a b\!]) c'8-. | % m.24
  }

  \repeat volta 2 {
    \set Timing.measureLength = #(ly:make-moment 3/8)
    r8 r4 | % m.25
    \set Timing.measureLength = #(ly:make-moment 4/4)
    r8 c'8-.[ c'-.] r8 r8 c'8-.[ c'-.] r8 | % m.26
    r16 c16[(\< d e] f[ g a b\!]) c'8-. r8 r4 | % m.27
    r8 b,8-.[ b,-.] r8 r8 b8-.[ b-.] r8 | % m.28
    r16 e16[(\< fis g] a[ b cis' dis'\!]) e'8-. r8 r4 | % m.29
    r8 d!8-.[ d-.] r8 r8 d'8-.[ d'-.] r8 | % m.30
    r16 g16[(\< a b] c'[ d' e' fis'\!]) g'8-. r8 r4 | % m.31
    r16 g16[(\< a b] c'[ d' e' fis'\!]) g'8-. r8 r4 | % m.32
    r16 g16[\f(\< a b] c'[ d' e' fis'\!]) g'8-.[ g'-. g'-. g'-.] | % m.33
    g'8-. r8_\markup { \italic "dim." } g'8-. r8 g'8-. r8 g'8-. r8 | % m.34
    g'4--\p r4 g'4-- r4 | % m.35
    g'4-- r4 g'4-- r4 | % m.36
    <c e g>1(\f | % m.37
    <d f g>4-.) <c e g>4-. <d f g>4-. r4 | % m.38
    <b, f g>1(\f | % m.39
    <c e g>4-.) <d f g>4-. <c e g>4-. r4 | % m.40
    c'8[\pp e' <b d'> e'] <a c'>[ e' <a c'> e'] | % m.41
    <gis d'>8[ e' <gis d'> e'] <a c'>[ e' <a c'> e'] | % m.42
    <a c'>8[ c' <g bes> c'] <f a>[ c' <f a> c'] | % m.43
    <e bes>8[ c' <e bes> c'] <f a>[ c' <f a> c'] | % m.44
    <fis c'>8--[_\markup { \italic "cresc." } d' <fis c'> d'] <g b!>[ d' <g b> d'] \clef treble | % m.45
    <b f'>8--[ g' <b f'> g'] <c' e'>[ g' <c' e'> g'] | % m.46
    <d' f'>1(\sf | % m.47
    f'1) | % m.48
    r4 <g c' e'>4-. <g c' e'>4-. <g c' e'>4-. | % m.49
    <g c' e'>4-. <b f' g'>4-. <c' e' g'>4-. r4 | % m.50
    <d' f'>1~(\sf | % m.51
    <d' f'>2) r2 \clef bass | % m.52
    r16 g16[(\< a b] c'[ d' e' f'\!]) g'8-.[ g'-. g'-. g'-.] | % m.53
    c'4-. r4 r2 | % m.54
    r16 g16[(\< a b] c'[ d' e' f'\!]) g'8-.[ g'-. g'-. g'-.] | % m.55
    c'4-. r4 r2 | % m.56
    r16 g16[(\< a b] c'[ d' e' f'\!]) g'8-.[ g'-. g'-. g'-.] | % m.57
  }
  \alternative {
    {
      \set Timing.measureLength = #(ly:make-moment 5/8)
      c'4-. c'4-. c8-. | % m.58a
    }
    {
      \set Timing.measureLength = #(ly:make-moment 4/4)
      c'4-. c'4-. c4-. r4 \bar "|." | % m.58b
    }
  }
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
    \tempo 4 = 132
  }
}
