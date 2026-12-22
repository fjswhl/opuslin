\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 13"
  subtitle = "The utmost Velocity"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key bes \major
  \time 2/4
  \tempo "Vivace" 8 = 152
  \override TupletBracket.bracket-visibility = ##f

  \repeat volta 2 {
    \tuplet 6/4 { r32 f'32\p-\markup { \italic "velocissimo e leggiermente." }[( g' f' e' f'] }
      \tuplet 6/4 { g'32[ a' bes' c'' d'' ees''!] } f''16-.) r16 r8 | % m.1
    \omit TupletNumber
    \tuplet 6/4 { r32 f''32[( g'' f'' e'' f''] }
      \tuplet 6/4 { g''32[ a'' bes'' c''' d''' ees'''!] } f'''16-.) r16 r8 | % m.2
    \ottava #1
    \tuplet 6/4 { r32 f'''32[( g''' f''' e''' f'''] }
      \tuplet 6/4 { g'''32[ a''' bes''' c'''' d'''' ees''''!] } f''''16-.) \ottava #0 r16 <d'' f'' bes'' d'''>16\arpeggio r16 | % m.3
    <ees'' f'' c''' ees'''>16\arpeggio r16 <d'' f'' bes'' d'''>16\arpeggio r16 <c'' f'' a'' c'''>16\arpeggio r16 r8 | % m.4
    \tuplet 6/4 { r32 f'32[( g' f' e' f'] }
      \tuplet 6/4 { g'32[ a' bes' c'' d'' ees''!] } f''16-.) r16 r8 | % m.5
    \tuplet 6/4 { r32 f''32[( g'' f'' e'' f''] }
      \tuplet 6/4 { g''32[ a'' bes'' c''' d''' ees'''!] } f'''16-.) r16 r8 | % m.6
    \ottava #1
    \tuplet 6/4 { r32 f'''32[( g''' f''' e''' f'''] }
      \tuplet 6/4 { g'''32[ a''' bes''' c'''' d'''' ees''''!] } f''''16-.) \ottava #0 r16 <ees'' f'' c''' ees'''>16\arpeggio r16 | % m.7
    <d'' f'' bes'' d'''>16\arpeggio r16 <c'' ees'' a'' c'''>16\arpeggio r16 <bes' d'' f'' bes''>16\arpeggio r16 r8 | % m.8
    \tuplet 6/4 { r32 bes32[( c' bes a bes] }
      \tuplet 6/4 { c'32[ d' ees' f' g' a'] } bes'16-.) r16 r8 | % m.9
    \tuplet 6/4 { r32 bes'32[( c'' bes' a' bes'] }
      \tuplet 6/4 { c''32[ d'' ees'' f'' g'' a''] } bes''16-.) r16 r8 | % m.10
    \ottava #1
    \tuplet 6/4 { r32 bes''32[( c''' bes'' a'' bes''] }
      \tuplet 6/4 { c'''32[ d''' ees''' f''' g''' a'''] } bes'''16-.) r16 r8 | % m.11
    \tuplet 6/4 { r32 f'''32[( g''' f''' e''' f'''] }
      \tuplet 6/4 { g'''32[ a''' bes''' c''''! d'''' ees''''!] } f''''16-.) r16 r8 | % m.12
    \tuplet 6/4 { r32 e'''32\f[( f''' e''' d''' e'''] }
      \tuplet 6/4 { f'''32[ g''' a''' bes''' c'''' d''''] } e''''16-.) r16 <d''' g''' bes''' d''''>16\arpeggio r16 | % m.13
    <c''' f''' a''' c''''>16\arpeggio r16 <bes'' e''' g''' bes'''>16\arpeggio r16 <a'' d''' f''' a'''>16\arpeggio r16 <g'' bes'' d''' g'''>16\arpeggio r16 | % m.14
    \undo \omit TupletNumber
    <c''' f''' a''' c''''>16\ff\arpeggio r16 \tuplet 6/4 { d''''32[ c'''' bes''' a''' g''' f'''] } \ottava #0
      \tuplet 7/4 { e'''32[ d''' c''' bes'' a'' g'' f''] } \tuplet 6/4 { e''32[ d'' c'' bes' a' g'] } | % m.15
    \omit TupletNumber
    f'16 r16 <f'' a'' c''' f'''>16\arpeggio r16 f16 r16 r8 | % m.16
  }

  <bes ees' g' bes'>16\sf\arpeggio r16 <ees' g' bes' ees''>16\arpeggio r16 <ees'' g'' bes'' ees'''>16\arpeggio r16 <ees' g' bes' ees''>16\arpeggio r16 | % m.17
  \tuplet 6/4 { r32 f''32\p[( g'' f'' e'' f''] }
    \tuplet 6/4 { g''32[ a'' bes'' c''' d''' ees'''!] } f'''16) r16 r8 | % m.18
  <g b d' g'>16\f\arpeggio r16 <g' b' d'' g''>16\arpeggio r16 <g'' b'' d''' g'''>16\arpeggio r16 <g' b' d'' g''>16\arpeggio r16 | % m.19
  \tuplet 6/4 { r32 g''32\p[( aes'' g'' fis'' g''] }
    \tuplet 6/4 { a''!32[ b''! c''' d''' ees''' f'''!] } g'''16-.) r16 r8 | % m.20
  <bes cis' g' bes'>16\f\arpeggio r16 <bes' cis'' g'' bes''>16\arpeggio r16 \ottava #1 <bes'' cis''' g''' bes'''>16\arpeggio r16 <a'' cis''' g''' a'''>16\arpeggio r16 | % m.21
  \tuplet 6/4 { r32 d'''32\ff[( ees''' d''' cis''' d'''] }
    \tuplet 6/4 { e'''32[ fis''' g''' a''' bes''' c''''!] } d''''16-.) r16 <d'' g'' bes'' d'''>16\sf r16 \ottava #0 | % m.22
  \tuplet 6/4 { r32 d''32[( ees'' d'' cis'' d''] }
    \tuplet 6/4 { e''32[ fis'' g'' a'' bes'' c'''!] } d'''16-.) r16 <d' g' bes' d''>16\sf r16 | % m.23
  \tuplet 6/4 { r32 d'32[( ees' d' cis' d'] }
    \tuplet 6/4 { e'32[ fis' g' a' bes' c''!] } d''16-.) r16 \clef bass <d g bes d'>16\sf r16 | % m.24
  <d fis a d'>16 r16 r8 r4 \clef treble | % m.25

  \tuplet 6/4 { r32 f'32\p[( g' f' e' f'] }
    \tuplet 6/4 { g'32[ a' bes' c'' d'' ees''!] } f''16-.) r16 r8 | % m.26
  \tuplet 6/4 { r32 f''32[( g'' f'' e'' f''] }
    \tuplet 6/4 { g''32[ a'' bes'' c''' d''' ees'''!] } f'''16-.) r16 r8 | % m.27
  \ottava #1
  \tuplet 6/4 { r32 f'''32[( g''' f''' e''' f'''] }
    \tuplet 6/4 { g'''32[ a''' bes''' c'''' d'''' ees''''!] } f''''16-.) \ottava #0 r16 <d'' f'' bes'' d'''>16\arpeggio r16 | % m.28
  <ees'' f'' c''' ees'''>16\arpeggio r16 <d'' f'' bes'' d'''>16\arpeggio r16 <c'' f'' a'' c'''>16\arpeggio r16 r8 | % m.29
  \tuplet 6/4 { r32 f'32[( g' f' e' f'] }
    \tuplet 6/4 { g'32[ a' bes' c'' d'' ees''!] } f''16-.) r16 r8 | % m.30
  \tuplet 6/4 { r32 f''32[( g'' f'' e'' f''] }
    \tuplet 6/4 { g''32[ a'' bes'' c''' d''' ees'''!] } f'''16-.) r16 r8 | % m.31
  \ottava #1
  \tuplet 6/4 { r32 f'''32[( g''' f''' e''' f'''] }
    \tuplet 6/4 { g'''32[ a''' bes''' c'''' d'''' ees''''!] } f''''16-.) \ottava #0 r16 <ees'' f'' c''' ees'''>16\arpeggio r16 | % m.32
  <d'' f'' bes'' d'''>16\arpeggio r16 <c'' ees'' a'' c'''>16\arpeggio r16 <bes' d'' f'' bes''>16\arpeggio r16 r8 | % m.33
  \tuplet 6/4 { r32 bes32[( c' bes a bes] }
    \tuplet 6/4 { c'32[ d' ees' f' g' a'] } bes'16-.) r16 r8 | % m.34
  \tuplet 6/4 { r32 bes'32[( c'' bes' a' bes'] }
    \tuplet 6/4 { c''32[ d'' ees'' f'' g'' a''] } bes''16-.) r16 r8 | % m.35
  \ottava #1
  \tuplet 6/4 { r32 bes''32[( c''' bes'' a'' bes''] }
    \tuplet 6/4 { c'''32[ d''' ees''' f''' g''' a'''] } bes'''16-.) r16 r8 | % m.36
  \tuplet 6/4 { r32 f'''32\f[( g''' f''' e''' f'''] }
    \tuplet 6/4 { g'''32[ a''' bes''' c''''! d'''' ees''''!] } f''''16-.) r16 r8 | % m.37
  <e''' g''' bes''' e''''>16\ff\arpeggio r16 <e'' g'' bes'' e'''>16\arpeggio r16 <ees''! a'' c''' ees'''!>16\arpeggio r16 <ees''' a''' c'''' ees''''!>16\arpeggio r16 | % m.38
  <d''' g''' bes''' d''''>16\arpeggio r16 <d'' g'' bes'' d'''>16\arpeggio r16 <bes' d'' f'' bes''>16\arpeggio r16 <bes'' d''' f''' bes'''>16\arpeggio r16 | % m.39
  \tuplet 6/4 { f''''32[ ees'''' d'''' c'''' bes''' a'''] } \tuplet 6/4 { g'''32[ f''' ees''' d''' c''' bes''] } \ottava #0
    \undo \omit TupletNumber \tuplet 7/4 { a''32[ g'' f'' ees'' d'' c'' bes'] } \omit TupletNumber \tuplet 6/4 { a'32[ g' f' ees' d' c'] } | % m.40

  bes16\ff r16 <f' bes' d'' f''>16\arpeggio r16 <f'' bes'' d''' f'''>16\arpeggio r16 <bes ees' g' bes'>8->( | % m.41
  <a ees' f' a'>16) r16 <ees'' a'' c''' ees'''>16\arpeggio r16 \ottava #1 <ees''' a''' c'''' ees''''>16\arpeggio \ottava #0 r16 <f a c' ees'>8->( | % m.42
  <f bes d'>16) r16 <f' bes' d'' f''>16\arpeggio r16 <f'' bes'' d''' f'''>16\arpeggio r16 <bes ees' g' bes'>8->( | % m.43
  <a ees' f' a'>16) r16 <ees'' a'' c''' ees'''>16\arpeggio r16 \ottava #1 <ees''' a''' c'''' ees''''>16\arpeggio \ottava #0 r16 <f a c' ees'>8->( | % m.44
  <f bes d'>16) r16 \tuplet 6/4 { bes32\ff[( c' bes a bes c'] } \tuplet 6/4 { d'32[ ees' f' g' a' bes'] } \tuplet 6/4 { c''32[ d'' ees'' f'' g'' a''] } | % m.45
  bes''16-!)\sf r16 \tuplet 6/4 { bes'32[ c'' bes' a' bes' c''] } \tuplet 6/4 { d''32[ ees'' f'' g'' a'' bes''] } \ottava #1 \tuplet 6/4 { c'''32[ d''' ees''' f''' g''' a'''] } | % m.46
  bes'''16-!\sf r16 r8 <d''' f''' bes''' d''''>16 \ottava #0 r16 r8 | % m.47
  <bes d' f' bes'>8 r8 r4 \bar "|." | % m.48
}

lower = {
  \clef bass
  \key bes \major
  \time 2/4

  \repeat volta 2 {
    <bes d'>16 r16 <f c'>16 r16 <d bes>16 r16 <f c'>16 r16 | % m.1
    <bes d'>16 r16 <f c'>16 r16 <d bes>16 r16 <f c'>16 r16 | % m.2
    <bes d'>16 r16 <f c'>16 r16 <d bes>16 r16 <bes, f bes>16\arpeggio r16 | % m.3
    <a, f c'>16\arpeggio r16 <bes, f bes>16\arpeggio r16 <f, a, c f>16\arpeggio r16 <f,, f,>16 r16 | % m.4
    <c' ees'>16 r16 <bes d'>16 r16 <f c'>16 r16 <bes d'>16 r16 | % m.5
    <c' ees'>16 r16 <bes d'>16 r16 <f c'>16 r16 <bes d'>16 r16 | % m.6
    <c' ees'>16 r16 <bes d'>16 r16 <f c'>16 r16 <a, f c'>16\arpeggio r16 | % m.7
    <bes, f bes>16\arpeggio r16 <f, c a>16\arpeggio r16 <bes, f bes>16\arpeggio r16 <bes,, bes,>16 r16 | % m.8
    <g, bes, g>16_\markup { \italic "marcato." } r16 <f, bes, f>16 r16 <g, bes, g>16 r16 <ees, bes, ees>16 r16 | % m.9
    <d, bes, d>16^\markup { \italic "cresc." } r16 <c, bes, c>16 r16 <d, bes, d>16 r16 <bes,, bes,>16 r16 | % m.10
    <g, bes, g>16 r16 <f, bes, f>16 r16 <g, bes, g>16 r16 <ees, bes, ees>16 r16 | % m.11
    <d, bes, d>16 r16 <cis, bes, cis>16 r16 <d, bes, d>16 r16 <bes,, bes,>16 r16 | % m.12
    <c,! g, c!>16 r16 <c g bes>16 r16 \clef treble <c' g' bes'>16 r16 \clef bass <e, g, bes, e>16\arpeggio r16 | % m.13
    <f, a, f>16\arpeggio r16 <cis e g cis'>16\arpeggio r16 <d f d'>16\arpeggio r16 <bes, d g bes>16\arpeggio r16 | % m.14
    <c,! f, a, c!>16\arpeggio r16 <c f a c'>16\arpeggio r16 <c, g, bes, c>16\arpeggio r16 <c g bes e'>16\arpeggio r16 | % m.15
    <f, a, c f>16\arpeggio r16 \clef treble <a c' f' a'>16\arpeggio r16 \clef bass <f,, f,>16 r16 r8 | % m.16
  }

  <ees,! g, bes, ees!>16\arpeggio r16 <ees g bes ees'>16\arpeggio r16 \clef treble <bes ees' g' bes'>16\arpeggio r16 \clef bass <ees g bes ees'>16\arpeggio r16 | % m.17
  <bes, ees g bes>16\arpeggio r16 <ees g bes ees'>16\arpeggio r16 <bes, ees g bes>16\arpeggio r16 <g, bes, ees g>16\arpeggio r16 | % m.18
  <f, b, d f>16\arpeggio r16 <f b d' f'>16\arpeggio r16 \clef treble <f' b' d'' f''>16\arpeggio r16 \clef bass <f b d' f'>16\arpeggio r16 | % m.19
  <ees! g c' ees'!>16 r16 <g c' ees' g'>16 r16 <ees g c' ees'>16 r16 <c ees g c'>16 r16 | % m.20
  <ees, bes, cis g>16\arpeggio r16 <ees bes cis' g'>16\arpeggio r16 \clef treble <ees' bes' cis'' g''>16\arpeggio r16 \clef bass <ees, g, a, ees>16\arpeggio r16 | % m.21
  <fis, a, c d>16 r16 \clef treble <c'! fis' a' c''!>16 r16 <bes d' g' bes'>16 r16 <g bes d' g'>16 r16 \clef bass | % m.22
  <fis a c' d'>16 r16 <d fis a c'>16 r16 <bes, d g bes>16 r16 <g, bes, d g>16 r16 | % m.23
  <fis, a, c d>16 r16 <d, fis, a, c>16 r16 <bes,, d, g, bes,>16 r16 <g,, bes,, d, g,>16 r16 | % m.24
  <d,, d,>16 r16 d'16^\markup { \italic "dimin." } r16 ees'16 r16 e'16 r16 | % m.25

  <bes d'>16 r16 <f c'>16 r16 <d bes>16 r16 <f c'>16 r16 | % m.26
  <bes d'>16 r16 <f c'>16 r16 <d bes>16 r16 <f c'>16 r16 | % m.27
  <bes d'>16 r16 <f c'>16 r16 <d bes>16 r16 <bes, f bes>16\arpeggio r16 | % m.28
  <a, f c'>16\arpeggio r16 <bes, f bes>16\arpeggio r16 <f, a, c f>16\arpeggio r16 <f,, f,>16 r16 | % m.29
  <c' ees'>16 r16 <bes d'>16 r16 <f c'>16 r16 <bes d'>16 r16 | % m.30
  <c' ees'>16 r16 <bes d'>16 r16 <f c'>16 r16 <bes d'>16 r16 | % m.31
  <c' ees'>16 r16 <bes d'>16 r16 <f c'>16 r16 <a, f c'>16\arpeggio r16 | % m.32
  <bes, f bes>16\arpeggio r16 <f, c a>16\arpeggio r16 <bes, f bes>16\arpeggio r16 <bes,, bes,>16 r16 | % m.33
  <g, bes, g>16 r16 <f, bes, f>16 r16 <g, bes, g>16 r16 <ees, bes, ees>16 r16 | % m.34
  <d, bes, d>16^\markup { \italic "cresc." } r16 <c, bes, c>16 r16 <d, bes, d>16 r16 <bes,, bes,>16 r16 | % m.35
  <g, bes, g>16 r16 <f, bes, f>16 r16 <g, bes, g>16 r16 <ees, bes, ees>16 r16 | % m.36
  <d, bes, d>16 r16 <cis, bes, cis>16 r16 <d, bes, d>16 r16 <bes,, bes,>16 r16 | % m.37
  <c,! g, bes, c!>16\arpeggio r16 <c g bes c'>16\arpeggio r16 <fis c' ees'! fis'>16\arpeggio r16 <fis, c ees! fis>16\arpeggio r16 | % m.38
  <g, bes, d g>16\arpeggio r16 <g bes d' g'>16\arpeggio r16 <f bes d' f'>16\arpeggio r16 <f, bes, d f>16\arpeggio r16 | % m.39
  <f, bes, d f>16\arpeggio r16 <f bes d' f'>16\arpeggio r16 <f, a, c ees f>16\arpeggio r16 <f,, a,, c, ees,>16\arpeggio r16 | % m.40

  <bes,, d, f, bes,>16 r16 <d f bes d'>16\arpeggio r16 \clef treble <d' f' bes' d''>16\arpeggio r16 \clef bass <ees, g, bes, ees>8( | % m.41
  <c, f, c>16) r16 \clef treble <c' f' a' c''>16\arpeggio r16 <c'' f'' a'' c'''>16\arpeggio r16 \clef bass <f,, f,>8( | % m.42
  <bes,, bes,>16) r16 <d f bes d'>16\arpeggio r16 \clef treble <d' f' bes' d''>16\arpeggio r16 \clef bass <ees, g, bes, ees>8( | % m.43
  <c, f, c>16) r16 \clef treble <c' f' a' c''>16\arpeggio r16 <c'' f'' a'' c'''>16\arpeggio r16 \clef bass <f,, f,>8( | % m.44
  <bes,, bes,>16) r16 <ees, bes, ees>16 r16 <d, bes, d>16 r16 <c, f, c>16 r16 | % m.45
  <bes,, d, f, bes,>16 r16 <ees, bes, ees>16 r16 <d, bes, d>16 r16 <c, f, c>16 r16 | % m.46
  <bes,, d, f, bes,>16 r16 r8 \clef treble <bes d' f' bes'>16 r16 r8 \clef bass | % m.47
  <bes,, d, f, bes,>8 r8 r4 \bar "|." | % m.48
}

\score {
  \new PianoStaff \with {
    \consists "Span_arpeggio_engraver"
    connectArpeggios = ##t
  } <<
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
    \tempo 8 = 152
  }
}
