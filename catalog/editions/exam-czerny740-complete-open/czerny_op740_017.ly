\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 17"
  subtitle = "Minor-scales in rapid tempo"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key a \minor
  \time 4/4
  \tempo "Molto Allegro." 4 = 132

  % Page 1, System 1 (m. 1-2)
  \ottava #1
  \tuplet 6/4 { c''''16\f\> e'''' d'''' c'''' b''' a''' }
  \tuplet 6/4 { gis'''16 f''' e''' d''' c''' b'' }
  \override TupletNumber.stencil = ##f
  \override TupletBracket.stencil = ##f
  \tuplet 6/4 { a''16 e''' d''' c''' b'' a'' }
  \ottava #0
  \tuplet 6/4 { gis''16 f'' e'' d'' c'' b' } | % m.1

  \tuplet 6/4 { a'16\p e'' d'' c'' b' a' }
  \tuplet 6/4 { gis'16 f' e' d' c' b }
  \tuplet 6/4 { c'16 d' e' d' c' b }
  \tuplet 6/4 { a16 b a c' b a } | % m.2

  % System 2 (m. 3-4)
  \change Staff = "lower" \voiceOne
  \tuplet 6/4 { gis16\f e fis gis a b }
  \change Staff = "upper" \oneVoice
  \tuplet 6/4 { c'16\> d' e' fis' gis' a' }
  \tuplet 6/4 { b'16 e' fis' gis' a' b' }
  \tuplet 6/4 { c''16 d'' e'' fis'' gis'' a'' } | % m.3

  \tuplet 6/4 { b''16\p e'' fis'' gis'' a'' b'' }
  \ottava #1
  \tuplet 6/4 { c'''16 d''' e''' fis''' gis''' a''' }
  \tuplet 6/4 { b'''16 e''' dis''' e''' fis''' gis''' }
  \tuplet 6/4 { a'''16 b''' c'''' d''''! e'''' d'''' } | % m.4

  % System 3 (m. 5-6)
  \tuplet 6/4 { cis''''16\f e'''' d'''' cis'''' bes''' a''' }
  \tuplet 6/4 { g'''!16\> bes''' a''' g''' f''' e''' }
  \tuplet 6/4 { f'''16 a''' g''' f''' e''' d''' }
  \tuplet 6/4 { cis'''16 bes'' a'' g'' f'' e'' } | % m.5

  \ottava #0
  \tuplet 6/4 { d''16\p a'' g'' f'' e'' d'' }
  \tuplet 6/4 { cis''16 bes' a' g' f' e' }
  \tuplet 6/4 { f'16 g' a' g' f' e' }
  \tuplet 6/4 { f'16 e' d' c'! b! a } | % m.6

  % System 4 (m. 7-8)
  \tuplet 6/4 { gis16 a b c' d' e' }
  \tuplet 6/4 { f'16 d' e' f' e' d' }
  \tuplet 6/4 { c'16 b c' d' e' fis' }
  \tuplet 6/4 { gis'16_\markup { \italic "cresc." } a' b' c'' b' a' } | % m.7

  \tuplet 6/4 { gis'16 a' b' c'' d'' e'' }
  \tuplet 6/4 { f''!16 d'' e'' f'' e'' d'' }
  \tuplet 6/4 { c''16 b' c'' d'' e'' fis'' }
  \tuplet 6/4 { gis''16 a'' b'' c''' b'' a'' } | % m.8

  % System 5 (m. 9-10)
  \ottava #1
  \tuplet 6/4 { a'''16\fp g'''! fis''' e''' dis''' c'''! }
  \tuplet 6/4 { b''16 a'' g'' fis'' e'' dis'' }
  \tuplet 6/4 { e''16 fis'' g'' a'' b'' cis''' }
  \tuplet 6/4 { dis'''16 e''' fis''' g''' a''' b''' } | % m.9

  \tuplet 6/4 { a'''16_\markup { \italic "cresc." } g'''! fis''' e''' dis''' c'''! }
  \tuplet 6/4 { b''16 a'' g'' fis'' e'' dis'' }
  \tuplet 6/4 { e''16 fis'' g'' a'' b'' cis''' }
  \tuplet 6/4 { dis'''16 e''' fis''' g''' a''' b''' } | % m.10

  % Page 2, System 1 (m. 11-12)
  \tuplet 6/4 { c''''!16 d''''! c'''' b''' a''' g''' }
  \tuplet 6/4 { fis'''16 e''' d'''! c'''! b'' a'' }
  \tuplet 6/4 { b''16 c''' b'' a'' g'' fis'' }
  \tuplet 6/4 { e''16 d'' c'' b' a' g' } | % m.11

  \tuplet 6/4 { r16 b''' a''' g''' fis''' e''' }
  \tuplet 6/4 { dis'''16 c''' b'' a'' g'' fis'' }
  \ottava #0
  \tuplet 6/4 { g''16 a'' g'' fis'' e'' d''! }
  \tuplet 6/4 { c''16 b' a' g' fis' e' } | % m.12

  % System 2 (m. 13-14)
  \tuplet 6/4 { g'16\f fis' e' dis' e' fis' }
  \tuplet 6/4 { g'16 ais' b' cis'' dis'' e'' }
  \tuplet 6/4 { b'16\sf cis'' dis'' e'' fis'' g'' }
  \tuplet 6/4 { a''!16 b'' cis''' dis''' e''' fis''' } | % m.13

  \ottava #1
  \tuplet 6/4 { g'''16\fz a''' g''' fis''' e''' dis''' }
  \tuplet 6/4 { e'''16 g''' ais''' e'''' ais''' g''' }
  \tuplet 6/4 { e'''16 ais'' g'' e''' ais'' g'' }
  \ottava #0
  \tuplet 6/4 { e''16 ais' g' e' g' e' } | % m.14

  % System 3 (m. 15-16)
  \tuplet 6/4 { b'16\fz b cis' dis' e' fis' }
  \tuplet 6/4 { g'16 a' b' cis'' dis'' e'' }
  \tuplet 6/4 { fis''16 g'' a'' b'' cis''' dis''' }
  \ottava #1
  \tuplet 6/4 { e'''16 fis''' g''' a''' b''' a''' } | % m.15

  \tuplet 6/4 { g'''16 fis''' e''' d'''! c'''! b'' }
  \ottava #0
  \tuplet 6/4 { a''16 g'' fis'' e'' d'' c'' }
  \tuplet 6/4 { b'16 b'' a'' g'' fis'' e'' }
  \tuplet 6/4 { dis''16 c'' b' a' g' fis' } | % m.16

  % System 4 (m. 17-18)
  \tuplet 6/4 { e'16\p fis' g' a' b' c'' }
  \tuplet 6/4 { b'16 a' g' fis' e' dis' }
  \tuplet 6/4 { e'16 fis' g' a' b' c'' }
  \tuplet 6/4 { b'16 a' g' fis' e' dis' } | % m.17

  \tuplet 6/4 { e'16_\markup { \italic "cresc." } fis' g' a' b' cis'' }
  \tuplet 6/4 { dis''16 e'' fis'' g'' fis'' e'' }
  \tuplet 6/4 { d''!16\f\> cis'' e'' d'' cis'' bes' }
  \tuplet 6/4 { a'16 bes' a' g' f'! e' } | % m.18

  % System 5 (m. 19-20)
  \tuplet 6/4 { d'16\p e' f' g' a' bes' }
  \tuplet 6/4 { a'16 g' f' e' d' cis' }
  \tuplet 6/4 { d'16 e' f' g' a' bes' }
  \tuplet 6/4 { a'16 g' f' e' d' cis' } | % m.19

  \tuplet 6/4 { d'16_\markup { \italic "cresc." } e' f' g' a' b'! }
  \tuplet 6/4 { cis''16 d'' e'' f'' e'' d'' }
  \tuplet 6/4 { c''!16\f b' d'' c'' b' a' }
  \tuplet 6/4 { g'16 a' g' f' e' d' } | % m.20

  % Page 3, System 1 (m. 21-22)
  \tuplet 6/4 { e'16 f' e' dis' e' dis'' }
  \tuplet 6/4 { e''16 f'' e'' d''! c'' b' }
  \tuplet 6/4 { d''16 c'' b' c'' d'' c'' }
  \tuplet 6/4 { b'16 a' g' f' e' dis' } | % m.21

  \tuplet 6/4 { e'16 f' e' dis' e' dis'' }
  \tuplet 6/4 { e''16 f'' e'' d''! c'' b' }
  \tuplet 6/4 { d''16 c'' b' c'' d'' c'' }
  \tuplet 6/4 { b'16 a' g' f' e' dis' } | % m.22

  % System 2 (m. 23-24)
  \tuplet 6/4 { e'16 f' e' dis' e' fis' }
  \tuplet 6/4 { gis'16 a' b' c'' d''! dis'' }
  \tuplet 6/4 { e''16 f''! e'' dis'' e'' fis'' }
  \ottava #1
  \tuplet 6/4 { gis''16 a'' b'' c''' d'''! dis''' } | % m.23

  \tuplet 6/4 { e'''16\< f'''! e''' dis''' e''' fis''' }
  \tuplet 6/4 { gis'''16 a''' gis''' fis''' gis''' a''' }
  \tuplet 6/4 { b'''16 c'''' b''' ais''' b''' c'''' }
  \tuplet 6/4 { d''''!16 e'''' d'''' cis'''' d'''' e'''' } | % m.24

  % System 3 (m. 25-26)
  \tuplet 6/4 { c''''!16\f\> e'''' d'''' c'''' b''' a''' }
  \tuplet 6/4 { gis'''16 f''' e''' d''' c''' b'' }
  \tuplet 6/4 { a''16 e''' d''' c''' b'' a'' }
  \ottava #0
  \tuplet 6/4 { gis''16 f'' e'' d'' c'' b' } | % m.25

  \tuplet 6/4 { a'16\p e'' d'' c'' b' a' }
  \tuplet 6/4 { gis'16 f' e' d' c' b }
  \tuplet 6/4 { c'16 d' e' d' c' b }
  \tuplet 6/4 { a16 b a c' b a } | % m.26

  % System 4 (m. 27-28)
  \change Staff = "lower" \voiceOne
  \tuplet 6/4 { gis16\f e fis gis a b }
  \change Staff = "upper" \oneVoice
  \tuplet 6/4 { c'16\> d' e' fis' gis' a' }
  \tuplet 6/4 { b'16 e' fis' gis' a' b' }
  \tuplet 6/4 { c''16 d'' e'' fis'' gis'' a'' } | % m.27

  \tuplet 6/4 { b''16\p e'' fis'' gis'' a'' b'' }
  \ottava #1
  \tuplet 6/4 { c'''16 d''' e''' fis''' gis''' a''' }
  \tuplet 6/4 { b'''16 e''' dis''' e''' fis''' gis''' }
  \tuplet 6/4 { a'''16 b''' c'''' d''''! e'''' d'''' } | % m.28

  % System 5 (m. 29-30)
  \tuplet 6/4 { cis''''16\f e'''' d'''' cis'''' bes''' a''' }
  \tuplet 6/4 { g'''!16\> bes''' a''' g''' f''' e''' }
  \tuplet 6/4 { f'''16 a''' g''' f''' e''' d''' }
  \tuplet 6/4 { cis'''16 bes'' a'' g'' f'' e'' } | % m.29

  \ottava #0
  \tuplet 6/4 { d''16\p a'' g'' f'' e'' d'' }
  \tuplet 6/4 { cis''16 bes' a' g' f' e' }
  \tuplet 6/4 { f'16 g' a' g' f' e' }
  \tuplet 6/4 { f'16 e' d' c'! b! a } | % m.30

  % Page 4, System 1 (m. 31-32)
  \tuplet 6/4 { gis16_\markup { \italic "cresc." } b d' f'! gis' b' }
  \tuplet 6/4 { d''16 f'' gis'' b'' gis'' f'' }
  \tuplet 6/4 { fis''16 c''' a'' fis'' dis'' c'' }
  \tuplet 6/4 { a'16 fis' dis' c' a fis } | % m.31

  \tuplet 6/4 { e16\sf fis gis a b c' }
  \tuplet 6/4 { d'16 e' fis' gis' a' b' }
  \tuplet 6/4 { c''16\sf d'' e'' fis'' gis'' a'' }
  \ottava #1
  \tuplet 6/4 { b''16 c''' d''' e''' fis''' gis''' } | % m.32

  % System 2 (m. 33-34)
  \tuplet 6/4 { a'''16\fz gis''' a''' c'''' b''' a''' }
  \tuplet 6/4 { g'''!16 bes''' a''' g''' f''' e''' }
  \tuplet 6/4 { f'''16 a''' g''' f''' e''' d''' }
  \tuplet 6/4 { cis'''16 bes'' a'' g'' f'' e'' } | % m.33

  \tuplet 6/4 { f''16 e'' f'' g'' a'' b''! }
  \tuplet 6/4 { cis'''16 d''' e''' f''' e''' d''' }
  \tuplet 6/4 { c'''!16 d''' e''' fis''' gis''' a''' }
  \tuplet 6/4 { gis'''16 b''' d'''' e''' fis''' gis''' } | % m.34

  % System 3 (m. 35-36)
  \tuplet 6/4 { a'''16\fz gis''' a''' c'''' b''' a''' }
  \tuplet 6/4 { g'''!16 bes''' a''' g''' f''' e''' }
  \tuplet 6/4 { f'''16 a''' g''' f''' e''' d''' }
  \tuplet 6/4 { cis'''16 bes'' a'' g'' f'' e'' } | % m.35

  \tuplet 6/4 { f''16 e'' f'' g'' a'' b''! }
  \tuplet 6/4 { cis'''16 d''' e''' f''' e''' d''' }
  \tuplet 6/4 { c'''!16 d''' e''' fis''' gis''' a''' }
  \tuplet 6/4 { gis'''16 b''' d'''' e''' fis''' gis''' } | % m.36

  % System 4 (m. 37-38)
  \tuplet 6/4 { a'''16\ff e'''' d'''' c'''' b''' a''' }
  \tuplet 6/4 { gis'''16 f'''! e''' d''' c''' b'' }
  \ottava #0
  \tuplet 6/4 { a''16 e''' d''' c''' b'' a'' }
  \tuplet 6/4 { gis''16 f'' e'' d'' c'' b' } | % m.37

  \tuplet 6/4 { a'16 e'' d'' c'' b' a' }
  \tuplet 6/4 { gis'16 f' e' d' c' b }
  \tuplet 6/4 { a16 e' d' c' b a }
  \change Staff = "lower" \voiceOne
  \tuplet 6/4 { gis16 f e d c b, } | % m.38

  % System 5 (m. 39-40)
  \revert TupletNumber.stencil
  \tuplet 7/4 { a,16 b, c d e fis gis }
  \change Staff = "upper" \oneVoice
  \tuplet 7/4 { a16 b c' d' e' fis' gis' }
  \voiceOne
  \tuplet 7/4 { a'16 b' c'' d'' e'' fis'' gis'' }
  \tuplet 7/4 { a''16 b'' c''' d''' e''' fis''' gis''' } | % m.39

  a'''8 r8 \oneVoice <c'' e'' a'' c'''>8 r8 <a c' e' a'>8 r8 r4 \bar "|." | % m.40
}

lower = {
  \clef bass
  \key a \minor
  \time 4/4

  % Page 1, System 1 (m. 1-2)
  << { e1 } \\ { a,4( b, c d) } >> | % m.1
  << { e8 } \\ { c8 } >> r8 <e, b, e>8 r8 <a, c>8 r8 r4 | % m.2

  % System 2 (m. 3-4)
  <<
    { s4 s4 e2 }
    \\
    { <e, b,>4( <a, c>4 <gis, d>4 <a, c>4) }
  >> | % m.3
  <e, b, e>8 r8 <a, c e>8 r8 <e, gis, b, e>8 r8 r4 | % m.4

  % System 3 (m. 5-6)
  << { e4 a2. } \\ { g,4( cis d e) } >> | % m.5
  << { a8 } \\ { f8 } >> r8 <a, e a>8 r8 <d a>8 r8 r4 | % m.6

  % System 4 (m. 7-8)
  <e, b,>4( <gis, d>4 <a, c>8-.) r8 <c e a>8-. r8 | % m.7
  <e b>4( <gis d'>4 <a c'>8-.) r8 \clef treble <c' e' a'>8-. r8 \clef bass | % m.8

  % System 5 (m. 9-10)
  << { <dis' fis'>2 s8 } \\ { b4( a4 <g b e'>8) } >> r8 <e b e'>8 r8 | % m.9
  << { <dis fis>2 s8 } \\ { b,4( a,4 <g, b, e>8) } >> r8 <e, b, e>8 r8 | % m.10

  % Page 2, System 1 (m. 11-12)
  <a,, e, a,>8 r8 <d, a, c>8 r8 <g, b, d>8 r8 <c g c'>8 r8 | % m.11
  <fis a c' e'>8 r8 \clef treble <b dis' fis' a'>8 r8 \clef bass <e g b e'>8 r8 r4 | % m.12

  % System 2 (m. 13-14)
  <ais, cis e g>2 <b, e g b>2 | % m.13
  <c! e g ais>2 <b,, b,>2 | % m.14

  % System 3 (m. 15-16)
  <b,, e, g, b,>1~ | % m.15
  <b,, e, g, b,>2. <b,, dis, fis, b,>8 r8 | % m.16

  % System 4 (m. 17-18)
  <e, g, b, e>8 r8 <e fis a>8 r8 <e g b>8 r8 <e fis a>8 r8 | % m.17
  <e g b>8 r8 <e, g, b, e>8 r8 <a, cis e g>2 | % m.18

  % System 5 (m. 19-20)
  <d f!>8 r8 <d e g>8 r8 <d f a>8 r8 <d e g>8 r8 | % m.19
  <d f a>8 r8 <d, f, a, d>8 r8 <g, b, d f>2 | % m.20

  % Page 3, System 1 (m. 21-22)
  <c e>8 r8 <gis, b, e>8 r8 <a, c e>8 r8 <f, a, f>8 r8 | % m.21
  <e, gis, e>8 r8 <gis, b, e>8 r8 <a, c e>8 r8 <f, a, f>8 r8 | % m.22

  % System 2 (m. 23-24)
  <e, gis, b, e>8 r8 r4 r2 | % m.23
  R1 | % m.24

  % System 3 (m. 25-26)
  << { e1 } \\ { a,4( b, c d) } >> | % m.25
  << { e8 } \\ { c8 } >> r8 <e, b, e>8 r8 <a, c>8 r8 r4 | % m.26

  % System 4 (m. 27-28)
  <<
    { s4 s4 e2 }
    \\
    { <e, b,>4( <a, c>4 <gis, d>4 <a, c>4) }
  >> | % m.27
  <e, b, e>8 r8 <a, c e>8 r8 <e, gis, b, e>8 r8 r4 | % m.28

  % System 5 (m. 29-30)
  << { e4 a2. } \\ { g,4( cis d e) } >> | % m.29
  << { a8 } \\ { f8 } >> r8 <a, e a>8 r8 <d a>8 r8 r4 | % m.30

  % Page 4, System 1 (m. 31-32)
  <d, f, gis, b,>8 r8 <d f gis b>8 r8 <dis, fis, a, c>8 r8 <dis fis a c'>8 r8 | % m.31
  <e,, e,>8 r8 <e, a, c e>8 r8 <e,, e,>8 r8 <e, b, d e>8 r8 | % m.32

  % System 2 (m. 33-34)
  <<
    { a1 }
    \\
    { a,1 }
    \\
    { \voiceThree <c e>4( <cis e> <d f> <e g>) }
  >> | % m.33
  <d, a, d>8 r8 <d f a d'>8 r8 <e a c' e'>8 r8 <e, b, d e>8 r8 | % m.34

  % System 3 (m. 35-36)
  <<
    { a1 }
    \\
    { a,1 }
    \\
    { \voiceThree <c e>4( <cis e> <d f> <e g>) }
  >> | % m.35
  <d, a, d>8 r8 <d f a d'>8 r8 <e a c' e'>8 r8 <e, b, d e>8 r8 | % m.36

  % System 4 (m. 37-38)
  <a,, c, e, a,>8 r8 <e, gis, b, e>8 r8 <a, c e a>8 r8 <e gis b e'>8 r8 | % m.37
  <a c' e'>8 r8 <e, gis, b, e>8 r8 <a, c e>8 r8 \voiceTwo <e, b,>8 r8 | % m.38

  % System 5 (m. 39-40)
  \override TupletBracket.stencil = ##f
  \tuplet 7/4 { a,,16 b,, c, d, e, fis, gis, }
  \tuplet 7/4 { a,16 b, c d e fis gis }
  \tuplet 7/4 { a16 b c' d' \change Staff = "upper" e' fis' gis' }
  \tuplet 7/4 { a'16 b' c'' d'' e'' fis'' gis'' } | % m.39

  a''8 \change Staff = "lower" \oneVoice r8 <a, e a>8 r8 <a,, a,>8 r8 r4 \bar "|." | % m.40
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
    \tempo 4 = 132
  }
}
