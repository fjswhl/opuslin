\version "2.26.0"

\header {
  title = "The School of Velocity, Op. 299 — No. 34"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

\paper {
  max-systems-per-page = 6
}

upper = {
  \clef treble
  \key a \minor
  \time 2/4
  \tempo "Allegro molto vivo ed energico." 4 = 88

  \repeat volta 2 {
    <a' c'' a''>4\ff <a c' a'>8.. <a c' a'>32 | % m.1
    <a d' a'>2\sf | % m.2
    <a' e'' a''>4 <a e' a'>8.. <a e' a'>32 | % m.3
    <a f' a'>2\sf | % m.4
    <e'' gis'' e'''>4 <e' gis' e''>8.. <e' gis' e''>32 | % m.5
    << { \voiceOne <e' e''>8 <d' d''>8 } \new Voice { \voiceTwo a'4 } >> \oneVoice
    <d'' a'' c'''>8-! <e'' g''! b''>8-! | % m.6
    <c'' f'' a''>8-! <c'' e'' g''>8-! <c'' d'' fis''>8-! <b' d'' g''>8-! | % m.7
    <e' gis' b' e''>2 | % m.8
    << { \voiceOne a''32 c'' d'' e'' f'' e'' d'' c'' a'' c'' d'' e'' f'' e'' d'' c'' }
       \new Voice { \voiceTwo a'4_\markup { \italic "te - nu -" }\ff a'4 } >> \oneVoice | % m.9
    << { \voiceOne g''!32 d'' e'' f'' g'' f'' e'' d'' g'' d'' e'' f'' g'' f'' e'' d'' }
       \new Voice { \voiceTwo g'!2\sf_\markup { \italic "te." } } >> \oneVoice | % m.10
    << { \voiceOne c'''32 e'' f'' g'' a'' g'' f'' e'' c''' e'' f'' g'' a'' g'' f'' e'' }
       \new Voice { \voiceTwo c''4 c''4 } >> \oneVoice | % m.11
    << { \voiceOne b''32 fis'' g'' a'' b'' a'' g'' fis'' b'' fis'' g'' a'' b'' a'' g'' fis'' }
       \new Voice { \voiceTwo b'2\sf } >> \oneVoice | % m.12
    <b' e'' g''>8-! <f''! gis'' b''>8-! <e'' a'' c'''>8-! <fis'' c''' dis'''>8-! | % m.13
    <g''! b'' e'''>8-! <a'' dis''' fis'''>8-! <b'' e''' g'''>8-! <g ais e'>8 | % m.14
    <g b e' g'>4(\sf <a b dis' fis'>4 | % m.15
    <g b e'>8)-! r8 r4 | % m.16
  }

  \repeat volta 2 {
    <e'' g'' c''' e'''>4\f <e'' g'' c''' e'''>8.. <e'' g'' c''' e'''>32 | % m.17
    <e'' a'' c''' e'''>2\sf | % m.18
    <d'' f'' b'' d'''>4 <d'' f'' b'' d'''>8.. <d'' f'' b'' d'''>32 | % m.19
    <b' e'' g'' b''>2\sf | % m.20
    <a' c'' f''! a''>4 <a' c'' f'' a''>8.. <a' c'' f'' a''>32 | % m.21
    <a' d'' f'' a''>2\sf | % m.22
    <f' a' d'' f''>8-! <e' a' c'' e''>8-! <d' a' b' d''>8-! <c' fis' a' c''>8-! | % m.23
    << { \voiceOne <b e' gis' b'>8-!\ff e''4->( d''8 | % m.24
         <a' c''>8) a''4->( g''8 | % m.25
         <b' e'' gis''>8) c'''4->( b''8 | % m.26
         <a'' c'''>8)-! \ottava #1 a'''4->( g'''8) }
       \new Voice { \voiceTwo s8 <a' c''>4. | % m.24
         s8 <c'' e''>4. | % m.25
         s8 <e'' a''>4. | % m.26
         s8 <c''' e'''>4. } >> \oneVoice | % m.27
    <b'' e''' gis'''>8-!\fz <e''' gis''' b''' e''''>8-! \ottava #0 r4 | % m.28
    R2 | % m.29
    R2 | % m.30
    R2 | % m.31
    << { \voiceOne cis'8(^\markup { \italic "legato." } d' dis' e') }
       \new Voice { \voiceTwo a4.\pp_\markup { \italic "dolce." } a8 } >> \oneVoice | % m.32
    << { \voiceOne fis'8( d'' b' a') }
       \new Voice { \voiceTwo <a d'!>8 <d' fis'>4 <b f'!>8 } >> \oneVoice | % m.33
    << { \voiceOne <b e' gis'>8( e''4-> d''8) }
       \new Voice { \voiceTwo s8 <e' a'>8 ais'8 <e' b'>8 } >> \oneVoice | % m.34
    << { \voiceOne <a' cis''>8(_\markup { \italic "cresc." } a''4-> g''!8) }
       \new Voice { \voiceTwo s8 <a' d''>8 dis''8 <a' e''>8 } >> \oneVoice | % m.35
    <a' d''! f''>8->-!\f <g' d'' g''>8->-! <g' c''! e''>8->-! r16 <e' a' c'' e''>16->-! | % m.36
    <f' b' d''>8->-! <e' b' e''>8->-! <e' a' c''>8->-! r16 <d' a' d''>16->-! | % m.37
    <e' a' c'' e''>4(\fz <c' f' a' c''>4\sf | % m.38
    <b f' a' b'>4\sf <gis b d' e'>4)\sf | % m.39
    << { \voiceOne a'4\ff e''8 e''8 }
       \new Voice { \voiceTwo c'32 a c' e' f' e' d' c' gis' e' a' b' c'' b' a' gis' } >> \oneVoice | % m.40
    << { \voiceOne a''4 e'''8 e'''8 }
       \new Voice { \voiceTwo c''32 a' c'' e'' f'' e'' d'' c'' gis'' e'' a'' b'' c''' b'' a'' gis'' } >> \oneVoice | % m.41
    \ottava #1
    << { \voiceOne a'''4 e''''8 e''''8 }
       \new Voice { \voiceTwo c'''32 a'' c''' e''' f''' e''' d''' c''' gis''' e''' a''' b''' c'''' b''' a''' gis''' } >> \oneVoice | % m.42
    <a'' c''' e''' a'''>8-!\sf \ottava #0 <a' c'' e'' a''>8-!\sf r4 | % m.43
  }
}

lower = {
  \clef bass
  \key a \minor
  \time 2/4

  \repeat volta 2 {
    a,,32 a, b, c d c b, a, a,, a, b, c d c b, a, | % m.1
    b,,32 b, c d e d c b, b,, b, c d e d c b, | % m.2
    c,32 c d e f e d c c, c d e f e d c | % m.3
    d,32 d e f g f e d d, d e f g f e d | % m.4
    e,32 e fis gis a gis fis e e, e fis gis a gis fis e | % m.5
    f,!32 f! g! a b a g f f, f a f e, e g e | % m.6
    d,32 d f d c, c e c a,, a, c a, g,, g, b, g, | % m.7
    e,32 e dis e d! e c e b, e c e b, e a, e | % m.8
    a,32 a b c' d' c' b a a, a b c' d' c' b a | % m.9
    b,32 b c' d' e' d' c' b b, b c' d' e' d' c' b | % m.10
    c32 c' d' e' f' e' d' c' c c' d' e' f' e' d' c' | % m.11
    dis32 dis' e' fis' g' fis' e' dis' dis dis' e' fis' g' fis' e' dis' | % m.12
    e32 e' g' e' d! d'! f'! d' c c' e' c' a, a c' a | % m.13
    g,32 g! b g fis, fis a fis e, e g e c, c e c | % m.14
    b,,32 b, e b, g, b, e, g, b,, b, dis b, fis, dis, b,, b, | % m.15
    e,32 e dis e b, e g, b, e,8 r8 | % m.16
  }

  \repeat volta 2 {
    << { \voiceOne e'4^\markup { \italic "te - nu -" } e'4 }
       \new Voice { \voiceTwo e'32 c d! e f! e d c e' c d e f e d c } >> \oneVoice | % m.17
    << { \voiceOne \once \override NoteColumn.force-hshift = #1.1 a2^\markup { \italic "to." } }
       \new Voice { \voiceTwo a32 a, b, c d c b, a, f e d c d c b, a, } >> \oneVoice | % m.18
    << { \voiceOne b4 b4 }
       \new Voice { \voiceTwo b32 b, c d e d c b, b b, c d e d c b, } >> \oneVoice | % m.19
    << { \voiceOne \once \override NoteColumn.force-hshift = #1.1 e2 }
       \new Voice { \voiceTwo e32 e, fis, g, a, g, fis, e, c b, a, g, a, g, fis, e, } >> \oneVoice | % m.20
    << { \voiceOne f!4 f4 }
       \new Voice { \voiceTwo f!32 f,! g, a, bes, a, g, f, f f, g, a, bes, a, g, f, } >> \oneVoice | % m.21
    << { \voiceOne \once \override NoteColumn.force-hshift = #1.1 d2 }
       \new Voice { \voiceTwo d32 d, e, f, g, f, e, d, b, a, g, f, g, f, e, d, } >> \oneVoice | % m.22
    d,32 d cis d c, e dis e f, f e f dis, dis cisis dis | % m.23
    e,32\< e fis gis a b c'! d'!\! e'\> d' c' b a gis f! e\! | % m.24
    a,32\< a b c' \clef treble d' e' fis' gis'\! a'\> g'! f'! e' d' c' b a\! \clef bass | % m.25
    e,,32 e, fis, gis, a, b, c d e d c b, a, gis, f,! e, \clef treble | % m.26
    a32 a' b' c'' d'' e'' fis'' gis'' a'' g''! f''! e'' d'' c'' b' a' | % m.27
    e'32 e'' fis'' gis'' a'' b'' cis''' dis''' e''' d'''! c'''! b'' a'' gis'' f''! e'' | % m.28
    d''32 c'' b' a' gis' f'! e' d' \clef bass c'^\markup { \italic "dimin." } b a gis f! e d c | % m.29
    b,32 a, gis, f,! e, dis, e, dis, e, dis, e, dis, e, dis, e, dis, | % m.30
    e,32\p dis, fis, e, dis, e, dis, e, d,! e, d, e, c, e, c, e, | % m.31
    a,,32 a, gis, a, b,, b, ais, b, c,! c! b, c cis, cis bis, cis | % m.32
    d,32 d cis d b,, b, ais, b, d, d cis d dis, dis cisis dis | % m.33
    e,32 e dis e fis, fis eis fis g,! g! fis g gis, gis fisis gis | % m.34
    a,32 a gis a b, b ais b c! c'! b c' cis cis' bis cis' | % m.35
    d32 d' f'! d' b, b d' b c! c'! e' c' a, a c' a | % m.36
    b,32 b d' b gis, gis b gis a, a c' a f, f a f | % m.37
    e,32 e a e c e a, c f, f a f c f a, c | % m.38
    d,32 d f d b, d f, b, e, e f e b, gis, e, d | % m.39
    a,,32 a, b, c d c b, a, e, e fis gis a gis fis e | % m.40
    a,32 a b c' d' c' b a \clef treble e e' fis' gis' a' gis' fis' e' | % m.41
    a32 a' b' c'' d'' c'' b' a' e' e'' fis'' gis'' a'' gis'' fis'' e'' | % m.42
    <a' c'' e'' a''>8-! \clef bass <a, c e a>8-! <a,, a,>8-!\sf r8 | % m.43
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
    \tempo 4 = 88
  }
}
