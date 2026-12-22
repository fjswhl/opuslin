\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 12"
  subtitle = "Flexibility of the Left Hand"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key d \minor
  \time 2/4
  \tempo "Vivace." 4 = 76
  \set Staff.connectArpeggios = ##t

  % Page 1 (p. 40): m. 1 - m. 14
  <a d' f' a'>4\f^( <d' f' d''>8..-> a'32) | % m.1
  <d' f' a'>8\p-.^( <d' f' a'>-. <d' f' a'>-. <d' f' a'>-.) | % m.2
  <a cis' g' a'>4\f^( <e' g' e''>8..-> a'32) | % m.3
  <cis' g' a'>8\p-.^( <cis' g' a'>-. <cis' g' a'>-. <cis' g' a'>-.) | % m.4
  <d' f' a'>4\f <f' a' f''>8.. <f' a' f''>32 | % m.5
  << { \voiceOne g''8( f'') e''( d'') } \new Voice { \voiceTwo <g' bes'>4 <e' bes'>8 <f' b'!> } >> \oneVoice | % m.6
  <e' a' cis''>8\noBeam->-. <a' cis'' e'' a''>8->-. r4 | % m.7
  R2 | % m.8
  <a' d'' f'' a''>4\p( <d'' f'' d'''>8..-> a''32) | % m.9
  <d'' f'' a''>8-.( <d'' f'' a''>-. <d'' f'' a''>-. <d'' f'' a''>-.) | % m.10
  <a' cis'' g'' a''>4( <e'' g'' e'''>8..-> a''32) | % m.11
  <cis'' g'' a''>8-.(_\markup { \italic "cresc." } <cis'' g'' a''>-. <cis'' g'' a''>-. <cis'' g'' a''>-.) | % m.12
  <a'' d''' a'''>4\f( <g'' bes'' g'''>8_\markup { \italic "dimin." } <e'' e'''> | % m.13
  <d'' f'' d'''>4 <cis'' e'' cis'''>) | % m.14

  % Page 2 (p. 41): m. 15 - m. 29
  <d''~ f''~ d'''~>2\p | % m.15
  << { <d'' f'' d'''>4 <des'' g'' bes'' des'''>8( <c''! c'''!>) } { s8.\< s16\! s8.\> s16\! } >> | % m.16
  << { \voiceOne <f'' a'' c'''>4.\arpeggio( a''16 g'') } \new Voice { \voiceTwo <c''>2\arpeggio_\markup { \italic "dolce." } } >> \oneVoice | % m.17
  << { \voiceOne a''8( g'') g''-.( g''-.) } \new Voice { \voiceTwo <b'! d''>4 <b' d''>8 <b' d''> } >> \oneVoice | % m.18
  <<
    {
      \voiceOne g''8( a''4 e''8 | % m.19
      \oneVoice <a' c'' f''>4 <a' c''>4)
    }
    \new Voice {
      \voiceTwo <bes'! des''>4. <bes' des''>8 | % m.19
      s4 s8.\> s16\!
    }
  >> \oneVoice | % m.20
  << { \voiceOne <f'' a'' c'''>4.( a''16 g'') } \new Voice { \voiceTwo c''2 } \new Voice { s8\sf\> s4 s8\! } >> \oneVoice | % m.21
  << { \voiceOne a''8( g'') g''-.( g''-.) } \new Voice { \voiceTwo <b'! d''>4 <b' d''>8 <b' d''> } >> \oneVoice | % m.22
  << { \voiceOne g''8( a''4 e''8) } \new Voice { \voiceTwo <bes'! des''>4. <bes' des''>8 } >> \oneVoice | % m.23
  << { \voiceOne <a' c'' f''>4 a''8 a'' } \new Voice { \voiceTwo s4 <a' dis''>4_\markup { \italic "cresc." } } >> \oneVoice | % m.24
  << { \voiceOne a''8( gis'') f'' f'' } \new Voice { \voiceTwo <b'! e''>4 <gis' b'>4 } >> \oneVoice | % m.25
  << { \voiceOne <f''>8\arpeggio( e'') d'' d'' } \new Voice { \voiceTwo <e' a'>4\arpeggio <e' gis'>4 } >> \oneVoice | % m.26
  << { \voiceOne e''8( c'') } \new Voice { \voiceTwo <e' a'>4 } >> \oneVoice <cis' e' bes'! cis''>8\f <cis' e' bes' cis''> | % m.27
  <d' a' d''>8\< <d' a' d''> <e' g' cis'' e''> <e' g' cis'' e''> | % m.28
  <d'~ f'~ a'~ d''~>2\ff | % m.29

  % Page 3 (p. 42): m. 30 - m. 44
  <d' f' a' d''>4 \clef bass <f b! d' f'>8. f'16 | % m.30
  <e cis' e'>8 r8 r8 \clef treble <a' cis'' e'' g''!>8 | % m.31
  << { \voiceOne g''8( f'') } \new Voice { \voiceTwo <a' d''>4 } >> \oneVoice r8 <d'' f'' a'' d'''>8 | % m.32
  << { \voiceOne d'''8( cis''') } \new Voice { \voiceTwo <f'' a''>4 } >> \oneVoice r8 \ottava #1 <bes'' cis'''! e''' g'''>8 | % m.33
  << { \voiceOne g'''8( f''') } \new Voice { \voiceTwo <a'' d'''>4 } >> \oneVoice r8 <d''' f''' a''' d''''>8-.\sf | % m.34
  <cis''' e''' a''' cis''''>8-.\sf \ottava #0 r8 r4 | % m.35
  R2 | % m.36
  R2 | % m.37
  R2 | % m.38

  \bar "||"
  \key d \major
  <fis'' d''' fis'''>4.\p(_\markup { \italic "dolce." } <e'' cis''' e'''>8) | % m.39
  <d'' b'' d'''>8( <cis'' a'' cis'''> <b' g'' b''> <a' fis'' a''>) | % m.40
  << { \voiceOne <fis'' a''>4.( <d'' fis''>8) } \new Voice { \voiceTwo a'2 } >> \oneVoice | % m.41
  << { \voiceOne g''4.( a''8) } \new Voice { \voiceTwo <a' e''>2 } >> \oneVoice | % m.42
  <fis'' d''' fis'''>4.\arpeggio->( <e'' cis''' e'''>8) | % m.43
  <d'' b'' d'''>8( <cis'' a'' cis'''> <b' g'' b''> <a' fis'' a''>) | % m.44

  % Page 4 (p. 43): m. 45 - m. 61
  << { \voiceOne <fis'' a''>4.( <d'' fis''>8) } \new Voice { \voiceTwo a'2 } >> \oneVoice | % m.45
  << { \voiceOne g''4.( a''8) } \new Voice { \voiceTwo <a' e''>2 } >> \oneVoice | % m.46
  <fis' a' d'' fis''>8\noBeam \clef bass <fis fis'>8[-.(_\markup { \italic "sempre dolce." } <fis e' fis'>-. <fis d' fis'>-.)] | % m.47
  <<
    {
      \voiceOne <cis' fis'>8( <c'! dis'> <b e'> <dis' fis'> | % m.48
      \clef treble b'8^\> g'8)\! g''8(^\> e'')\!
    }
    \new Voice {
      \voiceTwo fis4 e8 b8 | % m.48
      <b e'>4 <b' d''>4
    }
  >> \oneVoice | % m.49
  << { \voiceOne e''8( d''4 cis''8) } \new Voice { \voiceTwo <fis' a'>4 <e' g'!>4 } >> \oneVoice | % m.50
  <fis' a' d'' fis''>8\noBeam\arpeggio-.-> \clef bass <fis fis'>8[-.(_\markup { \italic "cresc." } <fis e' fis'>-. <fis d' fis'>-.)] | % m.51
  <<
    {
      \voiceOne <cis' fis'>8( <c'! dis'> <b e'> <dis' fis'> | % m.52
      \clef treble b'8^\> g'8)\! g''8(^\> e'')\!
    }
    \new Voice {
      \voiceTwo fis4 e8 b8 | % m.52
      <b e'>4 <b' d''>4\f
    }
  >> \oneVoice | % m.53
  << { \voiceOne e''8( d''4 cis''8) } \new Voice { \voiceTwo <fis' a'>4_\markup { \italic "dim." } <e' g'!>4 } >> \oneVoice | % m.54
  <fis' a' d''>8\p r8 r4 | % m.55
  << { \voiceOne bes'4. g'8 } \new Voice { \voiceTwo <bes d'>2 } >> \oneVoice | % m.56
  <fis' a' d''>8 r8 r4 | % m.57
  << { \voiceOne bes'4. g'8 } \new Voice { \voiceTwo <bes d'>2 } >> \oneVoice | % m.58
  <d' fis' d''>8\pp r8 <a~ fis' a'>4^(^\markup { \italic "calando." } | % m.59
  <a d' fis'>8) r8 <fis~ a~ fis'>4^( | % m.60
  <fis a d'>2)\fermata \bar "|." | % m.61
}

lower = {
  \clef bass
  \key d \minor
  \time 2/4

  % Page 1 (p. 40): m. 1 - m. 14
  d,32 d f, d a, d f d d, d f, d a, d f d | % m.1
  d,32 d f, d a, d f d d, d f, d a, d f d | % m.2
  e,32 e g, e cis e g e e, e g, e cis e g e | % m.3
  e,32 e g, e cis e g e e, e g, e cis e g e | % m.4
  f,32 f a, f d f a f f, f a, f d f a f | % m.5
  g,32 g bes, g d g bes g
  << { \voiceOne g,32 g bes, g gis, gis b,! gis } \new Voice { \voiceTwo \once \override NoteColumn.ignore-collision = ##t g,8 \once \override NoteColumn.ignore-collision = ##t gis,8 } >> \oneVoice | % m.6
  a,32 a cis a e a cis' a gis a bes! a g! a f a | % m.7
  e32^\markup { \italic "dim." } a d a cis a bes,! a a, a g a f a e a | % m.8
  d32 d' f d' a d' f' d' d d' f d' a d' f' d' | % m.9
  d32 d' f d' a d' f' d' d d' f d' a d' f' d' | % m.10
  e32 e' g e' cis' e' g' e' e e' g e' cis' e' g' e' | % m.11
  e32 e' g e' cis' e' g' e' e e' g e' cis' e' g' e' | % m.12
  f32 f' a f' d' f' a' f' \clef treble f32 f' a f' d' f' a' f' | % m.13
  a32 a' d' a' f' a' bes' a' a a' e' a' g' a' bes' a' \clef bass | % m.14

  % Page 2 (p. 41): m. 15 - m. 29
  d'32 f' d' a f d' a f d a f d a, f d a, | % m.15
  f,32 d a, f, d, f, a, d e, e g, e bes, e c! e | % m.16
  f,32 f a c' f' c' a f f, f a c' f' c' a f | % m.17
  g,32 g b! d' f' d' b g g, g b d' f' d' b g | % m.18
  g,32 g bes! des' e' des' bes g g, g bes des' g' des' bes g | % m.19
  f,32 f a c' f' c' a f f, f a c' f' c' a f | % m.20
  f,32 f a c' f' c' a f f, f a c' f' c' a f | % m.21
  g,32 g b! d' f' d' b g g, g b d' f' d' b g | % m.22
  g,32 g bes! des' e' des' bes g g, g bes des' g' des' bes g | % m.23
  f,32 f a c' f' c' a f f, f a c' f' c' a f | % m.24
  e,32 e b! d'! e' d' b e d, d gis b d' b gis d | % m.25
  c,32 c e a c' a e c b,,! b,! e gis b! gis e b, | % m.26
  a,,32 a, c e a e c a, g,, g, bes,! e g e bes, g, | % m.27
  f,,32 f, a, d f d a, f, e,, e, g, cis e cis g, e, | % m.28
  d,,32[ d, f, a,] d^>[ a, f, d,] f^>[ d a, f,] a^>[ f d a,] | % m.29

  % Page 3 (p. 42): m. 30 - m. 44
  d'32^>[ a f d] a,[ f, d, d] gis,,[ gis, b,,! gis,] d,[ gis, gis,, gis,] | % m.30
  a,,32 a, gis, a, cis e a e cis a, e, cis, a,, cis, e, a, | % m.31
  d,32 d cis d f a d' a f d a, f, d, f, a, d | % m.32
  a,32 a gis a cis' e' a' e' cis' a e cis a, cis e a | % m.33
  d32 d' cis' d' \clef treble d'32 f' a' f' \clef bass f'32 d' a f d f a d' \clef treble | % m.34
  a32 a' gis' a' cis'' e'' a'' e'' cis'' e'' a' cis'' e' a' cis' e' \clef bass | % m.35
  a32 cis' e a cis e a, cis e,^\markup { \italic "dimin." } a, cis, e, a,, a, e, cis, | % m.36
  a,,32( bes,, b,,! bis,, cis, bis,, b,,! bes,, a,, cis, d, dis, e, dis, d,! cis,) | % m.37
  a,,32( e, f, fis, g, fis, f,! e, a,, a, gis, a, g,! a, e, a,) | % m.38

  \bar "||"
  \key d \major
  d,32_\markup { \italic "leggiero." } d cis d fis a d' a fis d a, fis, d, fis, a, d | % m.39
  d,32 d cis d fis a d' a fis d a, fis, d, fis, a, d | % m.40
  d,32 d cis d fis a d' a fis d a, fis, d, fis, a, d | % m.41
  a,,32 a, gis, a, cis e g e cis a, e, cis, a,, cis, e, a, | % m.42
  d,32 d cis d fis a d' a fis d a, fis, d, fis, a, d | % m.43
  d,32 d cis d fis a d' a fis d a, fis, d, fis, a, d | % m.44

  % Page 4 (p. 43): m. 45 - m. 61
  d,32 d cis d fis a d' a fis d a, fis, d, fis, a, d | % m.45
  a,,32 a, gis, a, cis e g e cis a, e, cis, a,, cis, e, a, | % m.46
  d,32( d cis d e d cis d cis, cis bis, cis b,,! b,! ais, b,) | % m.47
  ais,,32 ais, gisis, ais, a,,! a,! gis,! a, g,,! g,! fis, g, b,, b, ais, b, | % m.48
  e,32 e dis e fis e dis e g, g fis g a g fis g | % m.49
  a,32 a gis a b a gis a a, a gis a b a gis a | % m.50
  d,32( d cis d e d cis d cis, cis bis, cis b,,! b,! ais, b,) | % m.51
  ais,,32 ais, gisis, ais, a,,! a,! gis,! a, g,,! g,! fis, g, b,, b, ais, b, | % m.52
  e,32 e dis e fis e dis e g, g fis g a g fis g | % m.53
  a,32 a gis a b a gis a a, a gis a b a gis a | % m.54
  d,32_( d cis d fis a d' a fis d a, fis, d, fis, a, d) | % m.55
  g,,32_( g, fis, g, bes, d g d bes, g, d, bes,, g,, bes,, d, g,) | % m.56
  d,32_( d cis d fis a d' a^\markup { \italic "dimin." } fis d a, fis, d, fis, a, d) | % m.57
  g,,32_( g, fis, g, bes, d g d bes, g, d, bes,, g,, bes,, d, g,) | % m.58
  \repeat tremolo 8 { d,,32\sustainOn d, } | % m.59
  \repeat tremolo 8 { d,,32 d, } | % m.60
  << { d,,2\fermata } { s4. s8\sustainOff } >> \bar "|." | % m.61
}

\score {
  \new PianoStaff <<
    \new Staff = "upper" \upper
    \new Staff = "lower" \lower
  >>
  \layout {
    \context {
      \Staff
      \consists "Span_arpeggio_engraver"
    }
  }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "upper" \upper
      \new Staff = "lower" \lower
    >>
  }
  \midi {
    \tempo 4 = 76
  }
}
