\version "2.26.0"

\header {
  title = "Freundliche Landschaft"
  subtitle = "Waldszenen, Op. 82, No. 5"
  composer = "Robert Schumann (1810-1856)"
  source = "Bartholf Senff, Leipzig, 1850 (Pl. 12)"
  tagline = ##f
}

rightHand = {
  \clef treble
  \key bes \major
  \time 2/4
  \tempo "Schnell." 4 = 160

  \partial 4
  % m. 1
  \tuplet 3/2 { d''8\p( ees'' f'') } |
  % m. 2
  \tuplet 3/2 { <b'! g''>8( b' c'') } \tuplet 3/2 { <g' ees''>8( g' a') } |
  % m. 3
  \tuplet 3/2 { <f' c''>8( f' fis') } \tuplet 3/2 { g'8( d'' b') } |
  % m. 4
  <f' c''>2~ |
  % m. 5 (closes intro)
  <f' c''>4

  \repeat volta 2 {
    % m. 6 (pickup after ||:)
    \tuplet 3/2 { d''8\p( f'' f') } |
    % m. 7
    \grace c''8 \tuplet 3/2 { bes'8( a' bes') } \tuplet 3/2 { d''8( f'' f') } |
    % m. 8
    \grace c''8 \tuplet 3/2 { bes'8( a' bes') } \tuplet 3/2 { d''8( c'' bes') } |
    % m. 9
    a'2 |
    % m. 10
    a'4 \tuplet 3/2 { a'8( b'! c'') } |
    % m. 11
    \grace d''8 \tuplet 3/2 { c''8( b'! c'') } \tuplet 3/2 { d''8( g'' c'') } |
    % m. 12
    \grace d''8 \tuplet 3/2 { c''8( b'! c'') } \tuplet 3/2 { aes''8( bes'' ees'') } |
    % m. 13
    aes''2 |
    % m. 14
    <c'' e''>4 \tuplet 3/2 { f''8( ges'' bes') } |
    % m. 15
    \grace c''8 \tuplet 3/2 { bes'8( a' bes') } \tuplet 3/2 { f''8( ges'' bes') } |
    % m. 16
    \grace { bes'16 c'' } \tuplet 3/2 { c''8( bes' c'') } \tuplet 3/2 { c''8( bes' a') } |
    % m. 17
    a'8( g'8) a'8( bes'8) |
    % m. 18
    a'8( g'8) \tuplet 3/2 { f''8( ees'' c'') } |
    % m. 19
    <f' d'' f''>4\f \tuplet 3/2 { e''8( g'' d'') } |
    % m. 20
    \tuplet 3/2 { d''8\prall( c'' d'') } \tuplet 3/2 { d''8( e'' b'!) } |
    % m. 21
    << { d''2~ } \\ { r4 \tuplet 3/2 { f'8( b'! c''!) } } >> |
    % m. 22
    d''4
  }

  % m. 23 (pickup after :||)
  \tuplet 3/2 { d''8( f'' g') } |
  % m. 24
  \grace c''8 \tuplet 3/2 { bes'8( a'! bes') } \tuplet 3/2 { d''8( f'' g') } |
  % m. 25
  \grace c''8 \tuplet 3/2 { bes'8( a'! bes') } \tuplet 3/2 { c''8( b' a') } |
  % m. 26
  << { d''2~ } \\ { r8. \tuplet 3/2 { f'8( a' c''!) } } >> |
  % m. 27
  << { d''4 } \\ { s4 } >> \tuplet 3/2 { c''8\p( d'' f') } |
  % m. 28
  \grace g'8 \tuplet 3/2 { f'8( e'! f') } \tuplet 3/2 { c''8( d'' f') } |

  % m. 29 (Etwas langsamer.)
  \grace g'8 \tuplet 3/2 { f'8^\markup { \bold "Etwas langsamer." }( e'! f') } \tuplet 3/2 { f'8( fis' g') } |
  % m. 30
  << { a'2~ } \\ { r4 \tuplet 3/2 { c'8( ees' g') } } >> |
  % m. 31 (Im Tempo.)
  << { a'4^\markup { \bold "Im Tempo." } } \\ { <cis' f'>4 } >> \tuplet 3/2 { <f' d''>8\p( e'' f'') } |
  % m. 32
  \tuplet 3/2 { <g' g''>8( f'' e''!) } \tuplet 3/2 { <b'! f''>8( b' c'') } |
  % m. 33
  \tuplet 3/2 { <f' c''>8( a' b'!) } \tuplet 3/2 { <e' b'>8( e'' b') } |
  % m. 34
  <g' b'>2~ |
  % m. 35
  <g' b'>4 \tuplet 3/2 { f'8\fp( g' a') } |
  % m. 36
  \tuplet 3/2 { e'8( f' g') } \tuplet 3/2 { a'8( bes' c'') } |
  % m. 37
  \tuplet 3/2 { d''8\prall( cis'' d'') } \tuplet 3/2 { a''8( g'' f'') } |
  % m. 38
  e''!2 |
  % m. 39
  <a' d'' f''>4 <aes' d'' f''>4~ |
  % m. 40
  <aes' d'' f''>4 <g' c'' e''>4 |
  % m. 41
  <a' cis''>4 \tuplet 3/2 { d''8( c'' bes') } |
  % m. 42
  \tuplet 3/2 { <a' c'' e''>8( <e' a'> <e' a'>) } \tuplet 3/2 { <e' a'>8( g' bes') } |
  % m. 43
  <f' b'! d''>4 \tuplet 3/2 { c''8\fp( des'' ees'') } |
  % m. 44
  \tuplet 3/2 { <b'! g''>8( b' c'') } \tuplet 3/2 { <g' ees''>8( g' a') } |
  % m. 45
  \tuplet 3/2 { <f' c''>8( f' fis') } \tuplet 3/2 { g'8( d'' b') } |
  % m. 46
  \tuplet 3/2 { a'8( g' g') } \tuplet 3/2 { a'8( bes' aes'!) } |
  % m. 47
  \tuplet 3/2 { c''8( <g' bes'> <d'' f''>) } \tuplet 3/2 { <d'' f''>8( <c'' e''> <bes' d''>) } |
  % m. 48
  <a' c''>4 \tuplet 3/2 { <d'' f''>8\fp( <c'' e''> <bes' d''>) } |
  % m. 49
  << { <a' c''>4 } \\ { f'4 } >> \tuplet 3/2 { <f' c''>8( g' a') } |

  % m. 50 (Etwas langsamer.)
  << { <f' a'>4 } \\ { e'8( f'8) } >> \tuplet 3/2 { d''8( f'' f') } |
  % m. 51 (Im Tempo.)
  \grace c''8 \tuplet 3/2 { bes'8^\markup { \bold "Im Tempo." }( a' bes') } \tuplet 3/2 { d''8( f'' f') } |
  % m. 52
  \grace c''8 \tuplet 3/2 { bes'8( a' bes') } \tuplet 3/2 { d''8( c'' bes') } |
  % m. 53
  a''4\fp \tuplet 3/2 { g''8( e'' d''!) } |
  % m. 54
  << { g''4 } \\ { d''4 } >> \tuplet 3/2 { f''8( ees'' c'') } |
  % m. 55
  a''4\fp \tuplet 3/2 { g''8( e'' d''!) } |
  % m. 56
  << { g''4 } \\ { d''4 } >> \tuplet 3/2 { f''8( ees'' c'') } |
  % m. 57
  \tuplet 3/2 { f''8( c'' a') } \tuplet 3/2 { f'8( bes' a') } |
  % m. 58
  \tuplet 3/2 { e'!8( g' f') } \tuplet 3/2 { b'!8( d'' f'') } |
  % m. 59
  bes''8 r8 r4 |
  % m. 60
  <bes' d'' f'' bes'' d'''>8\arpeggio r8 r4 |
}

leftHand = {
  \clef bass
  \key bes \major
  \time 2/4

  \partial 4
  % m. 1
  r4_\markup { \italic "Mit Pedal." } |
  % m. 2
  <ees g>8\staccato r8 r4 |
  % m. 3
  r4 f4~ |
  % m. 4
  <f~ c'>2 |
  % m. 5
  <f c'>4

  \repeat volta 2 {
    % m. 6 (pickup)
    \tuplet 3/2 { f8\p( f' a') } |
    % m. 7
    \tuplet 3/2 { f8( d' f') } \tuplet 3/2 { f8( f' a') } |
    % m. 8
    \tuplet 3/2 { f8( d' f') } \tuplet 3/2 { c8( g c') } |
    % m. 9
    << { \tuplet 3/2 { f8( fis g) } \tuplet 3/2 { a8( bes d') } } \\ { f2 } >> |
    % m. 10
    d4 \tuplet 3/2 { e8( g! c') } |
    % m. 11
    \tuplet 3/2 { e8( g c') } \tuplet 3/2 { c8( g c') } |
    % m. 12
    \tuplet 3/2 { c8( f c') } \tuplet 3/2 { c8( f bes) } |
    % m. 13
    << { r4 \tuplet 3/2 { g8( d' f') } } \\ { c4 s4 } >> |
    % m. 14
    c4 \clef treble \tuplet 3/2 { c'8( ees' ges') } |
    % m. 15
    \tuplet 3/2 { c'8( ees' ges') } \tuplet 3/2 { c'8( f' a'!) } |
    % m. 16
    \tuplet 3/2 { c'8( f' a') } \clef bass \tuplet 3/2 { g8( d' f') } |
    % m. 17
    gis8( <d' f'>8) a8( <d' f'>8) |
    % m. 18
    bes8( <ees' g'>8) b!8( <d' f' aes'>8) |
    % m. 19
    \clef treble \tuplet 3/2 { c'8( f' a') } \tuplet 3/2 { c''8( f' a') } |
    % m. 20
    \tuplet 3/2 { e'8( d' e') } \tuplet 3/2 { e'8( g' c') } |
    % m. 21
    \clef bass << { \tuplet 3/2 { f8( g a) } \tuplet 3/2 { bes8( c' d') } } \\ { c2 } >> |
    % m. 22
    <c f>4
  }

  % m. 23 (pickup after :||)
  \tuplet 3/2 { g8( gis a) } |
  % m. 24
  \tuplet 3/2 { d'8( f' a') } \tuplet 3/2 { c8( f' a') } |
  % m. 25
  \tuplet 3/2 { c8( g c') } \tuplet 3/2 { c8( e' g') } |
  % m. 26
  << { f'2 } \\ { g4 } >> |
  % m. 27
  \tuplet 3/2 { f8( a c') } \tuplet 3/2 { f8( a c') } |
  % m. 28
  \tuplet 3/2 { f8( a c') } \tuplet 3/2 { f8( a c') } |

  % m. 29 (Etwas langsamer.)
  \tuplet 3/2 { f8( c' f') } \tuplet 3/2 { bes,8( des' f') } |
  % m. 30
  \tuplet 3/2 { d,8( bes, des) } \tuplet 3/2 { g,8( bes, e) } |
  % m. 31 (Im Tempo.)
  c4 \clef treble <c' f'>4 |
  % m. 32
  <g c'>4 f4 |
  % m. 33
  e4 \clef bass d4 |
  % m. 34
  << { c2~ } \\ { f,2~ } >> |
  % m. 35
  << { c4 <a c'>4 } \\ { f,2~ } >> |
  % m. 36
  << { <a c'>4 <a c'>4 } \\ { f,2~ } >> |
  % m. 37
  << { <gis c'>4 a'4 } \\ { f,4 r4 } >> |
  % m. 38
  \tuplet 3/2 { f8\sustainOn( a! c'!) } \tuplet 3/2 { f'8( a' c'') } |
  % m. 39
  <c f>4\sustainOff \tuplet 3/2 { d8( f a) } |
  % m. 40
  \tuplet 3/2 { g8( a bes) } \tuplet 3/2 { c'8( d' e') } |
  % m. 41
  \tuplet 3/2 { d'8\prall( cis' d') } r4 |
  % m. 42
  \tuplet 3/2 { f8\sustainOn( c' f') } \tuplet 3/2 { a'8( c'' f'') } |
  % m. 43
  <f c'>4\sustainOff <f a c'>4 |
  % m. 44
  <f a c'>4 <f a c'>4 |
  % m. 45
  <f a c'>4 f,4 |
  % m. 46
  \tuplet 3/2 { gis,8( <d' f'>) r8 } \tuplet 3/2 { <a, c' f'>8( c' ees') } |
  % m. 47
  r8 <bes d' f'>8 \tuplet 3/2 { g,8( d f) } |
  % m. 48
  << { \tuplet 3/2 { f8( a c') } s4 } \\ { f2~ } >> |
  % m. 49
  << { <a c'>4 } \\ { f4~ } >> f4 |

  % m. 50
  f4_\markup { \bold "Etwas langsamer." } \tuplet 3/2 { f8( f' a') } |
  % m. 51
  \tuplet 3/2 { f8( d' f') } \tuplet 3/2 { f8( f' a') } |
  % m. 52
  \tuplet 3/2 { f8( d' f') } \tuplet 3/2 { c8( g c') } |
  % m. 53
  \tuplet 3/2 { c8\sustainOn( e! bes) } \tuplet 3/2 { c'8( e'! bes') } |
  % m. 54
  <f ees'>2\sustainOff |
  % m. 55
  \tuplet 3/2 { c8\sustainOn( e! bes) } \tuplet 3/2 { c'8( e'! bes') } |
  % m. 56
  <f ees'>2\sustainOff |
  % m. 57
  <f bes d'>4 f,4 |
  % m. 58
  f'4\sustainOn f,4 |
  % m. 59
  f,8\sustainOff r8 r4 |
  % m. 60
  <bes,, f, bes, d f bes>8\arpeggio r8 r4 |
  \bar "|."
}

\score {
  \new PianoStaff <<
    \new Staff = "right" \rightHand
    \new Staff = "left" \leftHand
  >>
  \layout {
    \context {
      \Voice
      \omit TupletNumber
      \omit TupletBracket
    }
  }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" \rightHand
      \new Staff = "left" \leftHand
    >>
  }
  \midi {
    \tempo 4 = 160
  }
}
