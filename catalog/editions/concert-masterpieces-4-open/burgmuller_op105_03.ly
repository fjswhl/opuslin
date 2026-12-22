\version "2.26.0"

\header {
  title = "L'enchanteresse"
  subtitle = "12 Études brillantes et mélodiques, Op. 105, No. 3"
  composer = "Friedrich Burgmüller (1806-1874)"
  tagline = ##f
}

global = {
  \key f \major
  \time 4/4
  \tempo "Allegro" 4 = 160
}

right = {
  \global
  \clef treble

  % m. 1
  r1 |
  % m. 2
  a'''16(\p^\markup { \italic "con leggerezza" } gis''' g''' fis''' f''' e''' ees''' d''' cis''' c''' b'' bes'' a'' gis'' g'' fis'' |
  % m. 3
  f''16 e'' ees'' d'' cis'' c'' b' bes' a'8-.) r8 g''8.(\> f''!16\! |
  % m. 4
  e''2~->_\markup { \italic "espress." } e''8 d'' c'' bes' |
  % m. 5
  a'4\> g'4)\! r2 |
  % m. 6
  c''16(\p cis'' d'' dis'' e'' f'' fis'' g'' gis'' a'' ais'' b''! c''' cis''' d''' ees''' |
  % m. 7
  \ottava #1 e'''16 f''' fis''' g''' gis''' a''' bes''' b'''! c''''8-.) \ottava #0 r8 a'8.(\< f''16\! |
  % m. 8
  f''2~-> f''8 e'' c'' a' |
  % m. 9
  c''4\> bes'4)\! r2 |
  % m. 10
  a'''16(\mf gis''' g''' fis''' f''' e''' ees''' d''' cis''' c''' b'' bes'' a'' gis'' g'' fis'' |
  % m. 11
  f''16 e'' ees'' d'' cis'' c'' b' bes' a'8-.) r8 a'8.(\< g''16\! |
  % m. 12
  f''2~\sf\> f''8 e'' g'' cis''\! |
  % m. 13
  e''4\> d''4)\! r2 |
  % m. 14
  a'16(\p bes' b'! c'' cis'' d'' dis'' e'' f''_\markup { \italic "cresc." } fis'' g'' gis'' a'' ais'' b''! c''' |
  % m. 15
  \ottava #1 cis'''16 d''' ees''' e'''! f''' fis''' g''' gis''' a'''8-.) \ottava #0 r8 a'8.(\< e''16\! |
  % m. 16
  d''2~-> d''8^\markup { \italic "dim." } b'! g' f'' |
  % m. 17
  c''4) c''-.( c''-. c''-.) |
  % m. 18
  <e' bes' c''>4-.\f( <e' bes' c''>-. <e' bes' c''>-. <e' bes' c''>-.) |
  % m. 19
  <e' bes' c''>4-.( <e' bes' c''>-. <e' bes' c''>-. <e' bes' c''>-.) |
  % m. 20
  <f' a' c''>4-.( <f' a' c''>-. <f' a' c''>-. <f' a' c''>-.) |
  % m. 21
  <fis' g' b'!>4( <f'! a' c''>4) <f' a' c''>-.( <f' a' c''>-.) |
  % m. 22
  <e' bes' c''>4-.\f( <e' bes' c''>-. <e' bes' c''>-. <e' bes' c''>-.) |
  % m. 23
  <e' bes' c''>4-.( <e' bes' c''>-. <e' bes' c''>-. <e' bes' c''>-.) |
  % m. 24
  <f' a' c''>4-.( <f' a' c''>-. <f' a' c''>-. <f' a' c''>-.) |
  % m. 25
  <fis' g' b'!>4( <f'! a' c''>4) <f' a' c''>-. <e' g'! c''>-. |
  % m. 26
  <e' c''>4-. <fis' a' c'' ees''>-.->_\markup { \italic "cresc." } <g' d''>-. <gis' b'! f''!>-.-> |
  % m. 27
  <a' e''>4-. <a' ees'' fis''>-.-> <g' d'' g''>-. <g' d''! ees''>-.-> |
  % m. 28
  <f'! c'' f''!>4-.\f r4 <e' g'>4-.\p r4 |
  % m. 29
  <f' g' d''>4-. r4 <c' e'>4-. r4\fermata |
  % m. 30
  r1 |
  % m. 31
  a'''16(\p^\markup { \italic "con leggerezza" } gis''' g''' fis''' f''' e''' ees''' d''' cis''' c''' b'' bes'' a'' gis'' g'' fis'' |
  % m. 32
  f''16 e'' ees'' d'' cis'' c'' b' bes' a'8-.) r8 a'4( |
  % m. 33
  a'2~->_\markup { \italic "espress." } a'8 g' fis' g' |
  % m. 34
  c''4\> bes'4)\! r2 |
  % m. 35
  f''16(\p fis'' g'' gis'' a'' bes'' b''! c''' \ottava #1 cis'''_\markup { \italic "cresc." } d''' ees''' e'''! f''' fis''' g''' gis''' |
  % m. 36
  a'''16 bes''' b'''! c'''' cis'''' d'''' ees'''' e''''! f''''8-.) \ottava #0 r8 c''8.(\< f''16\! |
  % m. 37
  g''2~\sf\> g''8^\markup { \italic "dim." } d'' c'' bes'\! |
  % m. 38
  c''8\p bes' a' bes') aes''(\> f'' d'' bes'\! |
  % m. 39
  g''8_\markup { \italic "dim. e rall." } f'' b'! c'') des''( bes' g' e') |
  % m. 40
  f'8^\markup { \italic "a tempo" } r8 c'16(\f_\markup { \italic "risoluto" } d'! ees' e'! f' fis' g' gis' a' bes' b'! c'' |
  % m. 41
  cis''16 d'' dis'' e'' f''_\markup { \italic "cresc." } fis'' g'' gis'' a'' bes'' b''! c''' cis''' d''' ees''' e'''! |
  % m. 42
  f'''4-.) r4 <f'' a'' c''' f'''>4-.\sf r4 |
  % m. 43
  <f'' a'' c''' f'''>4-.\sf r4 r2 \bar "|."
}

left = {
  \global
  \clef bass

  % m. 1
  <f a c' f'>4-.\p <f a c' f'>-. <f a c' f'>-. <f a c' f'>-. |
  % m. 2
  <f a c' f'>4-. <f a c' f'>-. <f a c' f'>-. <f a c' f'>-. |
  % m. 3
  <f a c' f'>4-. <f a c' f'>-. <f a c' f'>-. <f a c' f'>-. |
  % m. 4
  <f g bes d'>4-. <f g bes d'>-. <f g bes d'>-. <f g bes d'>-. |
  % m. 5
  <f g bes d'>4-. <f g bes d'>-. <f g bes d'>-. <f g bes d'>-. |
  % m. 6
  <e g bes c'>4-. <e g bes c'>-. <e g bes c'>-. <e g bes c'>-. |
  % m. 7
  <e g bes c'>4-. <e g bes c'>-. <e g bes c'>-. <e g bes c'>-. |
  % m. 8
  <f a c'>4-. <f a c'>-. <f a c'>-. <f a c'>-. |
  % m. 9
  <f a c'>4-. <f a c'>-. <f a c'>-. <f a c'>-. |
  % m. 10
  <f a c' f'>4-. <f a c' f'>-. <f a c' f'>-. <f a c' f'>-. |
  % m. 11
  <f a c' f'>4-. <f a c' f'>-. <f a c' f'>-. <f a c' f'>-. |
  % m. 12
  <e g bes cis'>4-. <e g bes cis'>-. <e g bes cis'>-. <e g bes cis'>-. |
  % m. 13
  <d f a d'>4-. <d f a d'>-. <d f a d'>-. <d f a d'>-. |
  % m. 14
  <f a d'>4-. <f a d'>-. <f a d'>-. <f a d'>-. |
  % m. 15
  <f a d'>4-. <f a d'>-. <f a d'>-. <g c' e'>-. |
  % m. 16
  <g c' e'>4-. <g c' e'>-. <g c' d' f'>-. <g b! f'>-. |
  % m. 17
  <c' e'>4-. r4 r2 |
  % m. 18
  c,16( cis, d, dis, e, f, fis, g, gis, a, ais, b,! c cis d dis |
  % m. 19
  e16 f fis g gis a ais b! c'8-.) r8 c8.(\< c'16\! |
  % m. 20
  c'2~\sf\> c'8 a f c\! |
  % m. 21
  d4\> c4)\! r2 |
  % m. 22
  c'16( b! bes a aes g fis f e ees d cis c b,! bes, a, |
  % m. 23
  aes,16 g, fis, f, e, ees, d, cis, c,8-.) r8 c8.(\< c'16\! |
  % m. 24
  c'2~\sf\> c'8 a f c\! |
  % m. 25
  d4\> c4)\! r4 <bes, bes>4-. |
  % m. 26
  <bes, bes>4-. <c c'>-. <b,! b!>-. <c c'>-. |
  % m. 27
  <cis cis'>4-. <c! c'!>-. <b,! b!>-. <bes, bes>-. |
  % m. 28
  <g, g>4-. r4 <c c'>4-. r4 |
  % m. 29
  <bes, bes>4-. r4 <c bes>4-. r4\fermata |
  % m. 30
  <f a c' f'>4-.\p <f a c' f'>-. <f a c' f'>-. <f a c' f'>-. |
  % m. 31
  <f a c' f'>4-. <f a c' f'>-. <f a c' f'>-. <f a c' f'>-. |
  % m. 32
  <f a c' f'>4-. <f a c' f'>-. <f a c' f'>-. <f a c' f'>-. |
  % m. 33
  <f g bes d'>4-. <f g bes d'>-. <f g bes d'>-. <f g bes d'>-. |
  % m. 34
  <f a c' f'>4-. <f a c' f'>-. <f a c' f'>-. <f a c' f'>-. |
  % m. 35
  <f c' ees'>4-. <f c' ees'>-. <f c' ees'>-. <f c' ees'>-. |
  % m. 36
  <f c' ees'>4-. <f c' ees'>-. <f c' ees'>-. <f c' ees'>-. |
  % m. 37
  <f bes des'>4-. <f bes des'>-. <f bes des'>-. <f bes des'>-. |
  % m. 38
  <f a c'>4-. <f a c'>-. <f bes des'>-. <f bes des'>-. |
  % m. 39
  <f a c'>4-. <f a c'>-. <f bes des'>-. <f bes des'>-. |
  % m. 40
  <f a c'>8 r8 c16( d dis e f fis g gis a bes b! c' |
  % m. 41
  cis'16 d' dis' e' \clef treble f' fis' g' gis' a' bes' b'! c'' cis'' d'' ees'' e''! |
  % m. 42
  f''4-.) r4 \clef bass <f a c' f'>4-. r4 |
  % m. 43
  <f, a, c f>4-. r4 r2 \bar "|."
}

\score {
  \new PianoStaff <<
    \new Staff = "right" \right
    \new Staff = "left" \left
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" \right
      \new Staff = "left" \left
    >>
  }
  \midi {
    \tempo 4 = 160
  }
}
