\version "2.26.0"

\header {
  title = "Études enfantines, Op. 37 — No. 24"
  composer = "Henry Lemoine (1786-1854)"
  tagline = ##f
}

rh = {
  \clef treble
  \key c \major
  \time 4/4
  \tempo "Allegro moderato" 4 = 108

  c''8\f( d''16 e'' f'' g'' a'' b'' c'''8-.) r8 <c'' f'' a''>8-. r8 | % m.1
  <c'' e'' g''>2 r4 <c'' e''>4( | % m.2
  <b' d''>8-.) r8 <b' d''>4-.\p(\< <b' d''>4-. <b' d''>4-.)\! | % m.3
  <b' d''>2->\>( <c'' e''>8-.)\! r8 r4 | % m.4
  c''8\f( d''16 e'' f'' g'' a'' b'' c'''8-.) r8 <c'' f'' a''>8-. r8 | % m.5

  <c'' e'' g''>2 r4 <e'' g''>4\p | % m.6
  <<
    {
      fis''4(\< g''4 a''4 fis''4 | % m.7
      g''2\f~ g''8)
    }
    \\
    {
      d''2 e''4 c''4 | % m.7
      b'2~ b'8
    }
  >> r8 r4 | % m.8
  g'8\p(\< a'16 b' c'' d'' e'' fis'' g''8-.) r8 g''8-. r8\! | % m.9
  <e'' g''>2\f r4 <e'' g''>4->( | % m.10
  <d'' f''>8-.) r8 <cis'' e''>4-.\p( <cis'' e''>4-. <cis'' e''>4-.) | % m.11

  <cis'' e''>2->( <d'' f''>8-.) r8 r4 | % m.12
  <d'' f''>2\f( <b' d''>8-.) r8 b'8-. r8 | % m.13
  c''8( d''16 e'' f'' g'' a'' b'' c'''8-.) r8 <c'' e''>4\p( | % m.14
  <c'' d''>4_\markup { \italic "rall." } <c'' d''>2 <c'' d''>4 | % m.15
  <<
    { \voiceOne d''2~ d''4) r4 }
    \new Voice { \voiceTwo c''4( b'8. a'16 b'4) r4 }
  >> \oneVoice | % m.16
  c''8\f^\markup { \italic "a tempo" }( d''16 e'' f'' g'' a'' b'' c'''8-.) r8 <c'' f'' a''>8-. r8 | % m.17

  <c'' e'' g''>2 r4 <c'' e''>4->( | % m.18
  <b' d''>8-.) r8 <b' d''>4-.\p(\< <b' d''>4-. <b' d''>4-.)\! | % m.19
  <b' d''>2->\>( <c'' e''>8-.)\! r8 r4 | % m.20
  c''8\f( d''16 e'' f'' g'' a'' b'' c'''8-.) r8 <c'' e''>8-. r8 | % m.21
  <c'' f''>2_\markup { \italic "sosten." }( <ees'' fis''>2 | % m.22
  <e''! g''>2-> <c'' e''>8-.) r8 <b' d''>4->( | % m.23
  c''8-.) r8 r4 c''4-.\p( c''4-.) | % m.24

  <c'' e''>2( <b' d''>4 <a' c''>4 | % m.25
  <<
    {
      \voiceOne
      g'2.) c''4~ | % m.26
      c''4( b'4 a'4 b'4 | % m.27
      c''2) g'4 gis'4 | % m.28
      a'2.(\< c''4\! | % m.29
      g'!2.)\< c''4-^~\! | % m.30
      c''4(\> b'4 a'4 b'4\! | % m.31
      c''4)
    }
    \new Voice {
      \voiceTwo
      e'1 | % m.26
      f'1 | % m.27
      e'2. e'4 | % m.28
      f'1 | % m.29
      e'1 | % m.30
      f'1 | % m.31
      e'4
    }
  >> \oneVoice r4 g'4-.\mf( g'4-.)~ | % m.32
  <g' c'' e''>1~ | % m.33
  <g' c'' e''>8-. r8 r4 r2 | % m.34
  r4 r8 g'16\p( a' b' c'' d'' e'' f'' g'' a'' b'' | % m.35
  c'''8-.) r8 r4 g'4-.\pp_\markup { \italic "e poco rall." }( g'4-.) | % m.36
  <e' c''>2 g'4-.( g'4-.) | % m.37
  <e' c''>1\fermata | % m.38
  \bar "|."
}

lh = {
  \clef bass
  \key c \major
  \time 4/4

  <c e g>2 r4 <c f a>8-. r8 | % m.1
  c8( d16 e f g a b c'8) r8 r4 | % m.2
  r4 \clef treble <f' g'>4-.( <f' g'>4-. <f' g'>4-.) | % m.3
  <f' g'>2( <e' g'>8-.) r8 r4 \clef bass | % m.4
  <c e g>2 r4 <c f a>8-. r8 | % m.5

  c8( d16 e f g a b c'2->^\markup { \italic "ten." })~\( | % m.6
  c'4 b4 c'4 d'4 | % m.7
  g8 a16 b c' d' e' fis' g'8-.\) r8 r4 | % m.8
  R1 | % m.9
  a,8( b,16 cis d e f g a8-.) r8 \clef treble cis'4->( | % m.10
  d'8-.) r8 <g' a'>4-.( <g' a'>4-. <g' a'>4-.) | % m.11

  <g' a'>2( <f' a'>8-.) r8 r4 \clef bass | % m.12
  g,8( a,16 b, c d e f g8-.) r8 <f g>8-. r8 | % m.13
  <e g>2 r4 \clef treble e'4( | % m.14
  f'4 a'8. g'16 f'4 fis'4 | % m.15
  g'2.) r4 \clef bass | % m.16
  <c e g>2 r4 <c f a>8-. r8 | % m.17

  c8( d16 e f g a b c'8-.) r8 r4 | % m.18
  r4 \clef treble <f' g'>4-.( <f' g'>4-. <f' g'>4-.) | % m.19
  <f' g'>2( <e' g'>8-.) r8 r4 \clef bass | % m.20
  <c e g>2 r4 <bes c'>8-. r8 | % m.21
  <a c'>2 <aes c'>2 | % m.22
  g8( a!16 b c' d' e' f' g'8-.) r8 <g d' f'>4( | % m.23
  <c' e'>8-.) r8 r4 r2 | % m.24

  c8\p( d16 e f g a b c'8-.) r8 r4 | % m.25
  c,8\p( d,16 e, f, g, a, b, c8-.) r8 r4 | % m.26
  <g d'>1^\markup { \italic "ten." } | % m.27
  c'2. r4 | % m.28
  c8( d16 e f g a b c'8-.) r8 r4 | % m.29
  c,8( d,16 e, f, g, a, b, c8-.) r8 r4 | % m.30

  <<
    { d'2 c'4 d'4 }
    \\
    { g1 }
  >> | % m.31
  c'4 r4 r2 | % m.32
  r4 r8 g,16( a, b, c d e f g a b | % m.33
  c'8-.) r8 r4 g4-.\p( g4-.)~ | % m.34
  <g c' e'>1~ | % m.35
  <g c' e'>8 r8 r4 r2 | % m.36
  <c g>2 g4-.( g4-.) | % m.37
  <c g>1\fermata | % m.38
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
    \tempo 4 = 108
  }
}
