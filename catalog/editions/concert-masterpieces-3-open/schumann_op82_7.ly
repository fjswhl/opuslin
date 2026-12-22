\version "2.26.0"

\header {
  title = "Waldszenen, Op. 82 — No. 7. Vogel als Prophet"
  composer = "Robert Schumann (1810-1856)"
  tagline = ##f
}

% Helper: Schumann's 1850 Bartholf Senff First Edition prints dotted-eighth + three 32nds
% without a triplet numeral, mathematically occupying one quarter-note beat (3/16 + 1/16 = 1/4).
nt = { \omit TupletNumber \omit TupletBracket }

rhMusic = <<
  \new Voice = "rh1" {
    \clef treble
    \key g \minor
    \time 4/4
    \tempo "Langsam, sehr zart." 4 = 63
    \nt

    % Pickup (p15, s1)
    \partial 4
    cis'8.(\pp \tuplet 3/2 { d'32[ g'32 bes'32] }) |

    % Page 1 (p15), System 1 (m. 1-3)
    cis''8.( \tuplet 3/2 { d''32[ g''32 bes''32] }) d'''8-. r8 r4 \acciaccatura a'''8 g'''8.( \tuplet 3/2 { f'''32[ e'''32 f'''32] }) | % m.1
    cis''8.( \tuplet 3/2 { d''32[ g''32 bes''32] }) d'''8-. r8 r4 f'''8.( \tuplet 3/2 { e'''32[ d'''32 e'''32] }) | % m.2
    a''8.( \tuplet 3/2 { g''32[ e''32 d''32] }) cis'8.( \tuplet 3/2 { d'32[ g'32 a'32] }) fis''8.( \tuplet 3/2 { g''32[ b''32 d'''32] }) g'''8.( \tuplet 3/2 { f'''32[ e'''32 d'''32] }) | % m.3

    % Page 1 (p15), System 2 (m. 4-6)
    cis''8.( \tuplet 3/2 { d''32[ g''32 bes''32] }) g'''8-. r8 r4 cis''8.( \tuplet 3/2 { d''32[ g''32 bes''32] }) | % m.4
    fis''8.( \tuplet 3/2 { g''32[ bes''32 d'''32] }) g'''8-. r8 r4 \acciaccatura a''8 f'''8.( \tuplet 3/2 { e'''32[ c'''32 e'''32] }) | % m.5
    fis''8.( \tuplet 3/2 { g''32[ bes''32 d'''32] }) g'''8-. r8 r4 f'''8.( \tuplet 3/2 { e'''32[ c'''32 b''32] }) | % m.6

    % Page 1 (p15), System 3 (m. 7-9)
    a''8.( \tuplet 3/2 { g''32[ e''32 d''32] }) cis'8.( \tuplet 3/2 { d'32[ g'32 a'32] }) fis''8.( \tuplet 3/2 { g''32[ b''32 d'''32] }) g'''8.( \tuplet 3/2 { f'''32[ e'''32 c'''32] }) | % m.7
    b''8.( \tuplet 3/2 { c'''32[ e'''32 g'''32] }) c''''8-. r8 r4 d'8.( \tuplet 3/2 { ees'32[ g'32 bes'32] }) | % m.8
    ees''8.( \tuplet 3/2 { f''32[ a''32 c'''32] }) ees'''8-. r8 r8 g'''16.[( c'''32)] g'''16.[( bes''32)] d'''16.[( g''32)] | % m.9

    % Page 1 (p15), System 4 (m. 10-12)
    \voiceOne a''4~ a''8 s8 s2 | % m.10
    \oneVoice e''4..( d''32[ c''32]) <f' g' g''>4..( <f' d''>16) | % m.11
    <e' e''>8.[ e''32 d''32] <e' g''>8.[ <f' f''>16] <g' e''>8 r8 c'8.(\p \tuplet 3/2 { d'32[ g'32 bes'32] }) | % m.12

    % Page 2 (p16), System 1 (m. 13-15)
    cis''8.( \tuplet 3/2 { d''32[ g''32 bes''32] }) g'''8.( \tuplet 3/2 { f'''32[ d'''32 bes''32] }) a'8.( \tuplet 3/2 { bes'32[ d''32 g''32] }) aes''8.( \tuplet 3/2 { g''32[ e''32 c''32] }) | % m.13
    dis'8.( \tuplet 3/2 { e'32[ a'32 c''32] }) cis'8.( \tuplet 3/2 { d'32[ g'32 bes'32] }) <d' b'>8 g'16[ g'16] \acciaccatura a'8 g'16[ fis'16 g'16 a'16] | % m.14
    dis''8.(\f \tuplet 3/2 { e''32[ a''32 c'''32] }) e'''8-. r8 gis'8.(\sfp \tuplet 3/2 { a'32[ c''32 e''32] }) \afterGrace <c'' fis''>4\trill\sfp { e''16[ fis''16] } | % m.15

    % Page 2 (p16), System 2 (m. 16-18)
    <bes' fis''>8.( \tuplet 3/2 { g''32[ bes''32 d'''32] }) g'''8-. r8 r4 cis'8.(\pp \tuplet 3/2 { d'32[ g'32 bes'32] }) | % m.16
    cis''8.( \tuplet 3/2 { d''32[ g''32 bes''32] }) d'''8-. r8 r4 \acciaccatura a'''8 g'''8.( \tuplet 3/2 { f'''32[ e'''32 f'''32] }) | % m.17
    cis''8.( \tuplet 3/2 { d''32[ g''32 bes''32] }) d'''8-. r8 r4 <b d' g'>8(\p <a c' fis'>8) \bar "||" | % m.18

    % Page 2 (p16), System 3 (m. 19-21) — G major chorale
    \key g \major
    <c' d' g'>8( <b d' g'>8 <c' e' a'>8. <b d' b'>16) <b d' g'>4( <a c' fis'>8 <g b e'>8) | % m.19
    <c' d' g'>8( <b d' g'>8 <c' e' a'>8. <b d' b'>16) <b d' f' g'>4( <c' e' g'>8 <c' e' a'>8) | % m.20
    <f' g' d''>8( <e' g' c''>8 <g' b' f''>8. <a' c'' e''>16) <fis' b' d''>8( <a' c''>8 <g' a' b'>8 <f' g'>8) | % m.21

    % Page 2 (p16), System 4 (m. 22-24)
    <f' a'>8( <f' a'>8 <e' g'>8. <d' f'>16) <c' e'>4( <c' e' a'>8 <c' e' g'>8) | % m.22
    <e' g' d''>8( <e' g' c''>8 <e' g' e''>8. <e' g' d''>16) <e' g' c''>4 \key bes \major <g' bes' ees''>8(\pp_\markup { \italic "(Verschiebung)" } <f' a' ees''>8) | % m.23
    <g' aes' ees''>8(_\markup { \italic "Etwas langsamer." } <g' bes' d''>8 <aes' c'' ges''>8. <g' bes' ees''>16) <g' bes' ees''>4 << { \voiceOne <g' g''>4 } \new Voice { \voiceTwo d''8.[ cis''16] } >> \oneVoice \bar "||" | % m.24

    % Page 2 (p16), System 5 (m. 25-27) — Im Tempo. (G minor reprise)
    \key g \minor
    cis''8.(\pp^\markup { \bold "Im Tempo." } \tuplet 3/2 { d''32[ g''32 bes''32] }) d'''8-. r8 r4 \acciaccatura a'''8 g'''8.( \tuplet 3/2 { f'''32[ e'''32 f'''32] }) | % m.25
    cis''8.( \tuplet 3/2 { d''32[ g''32 bes''32] }) d'''8-. r8 r4 f'''8.( \tuplet 3/2 { e'''32[ d'''32 e'''32] }) | % m.26
    a''8.( \tuplet 3/2 { g''32[ e''32 d''32] }) cis'8.( \tuplet 3/2 { d'32[ g'32 a'32] }) fis''8.( \tuplet 3/2 { g''32[ b''32 d'''32] }) g'''8.( \tuplet 3/2 { f'''32[ e'''32 d'''32] }) | % m.27

    % Page 3 (p17), System 1 (m. 28-30)
    cis''8.( \tuplet 3/2 { d''32[ g''32 bes''32] }) g'''8-. r8 r4 cis''8.( \tuplet 3/2 { d''32[ g''32 bes''32] }) | % m.28
    fis''8.( \tuplet 3/2 { g''32[ bes''32 d'''32] }) g'''8-. r8 r4 \acciaccatura a''8 f'''8.( \tuplet 3/2 { e'''32[ c'''32 e'''32] }) | % m.29
    fis''8.( \tuplet 3/2 { g''32[ bes''32 d'''32] }) g'''8-. r8 r4 f'''8.( \tuplet 3/2 { e'''32[ c'''32 b''32] }) | % m.30

    % Page 3 (p17), System 2 (m. 31-33)
    a''8.( \tuplet 3/2 { g''32[ e''32 d''32] }) cis'8.( \tuplet 3/2 { d'32[ g'32 a'32] }) fis''8.( \tuplet 3/2 { g''32[ b''32 d'''32] }) g'''8.( \tuplet 3/2 { f'''32[ e'''32 c'''32] }) | % m.31
    b''8.( \tuplet 3/2 { c'''32[ e'''32 g'''32] }) c''''8-. r8 r4 d'8.( \tuplet 3/2 { ees'32[ g'32 bes'32] }) | % m.32
    ees''8.( \tuplet 3/2 { f''32[ a''32 c'''32] }) ees'''8-. r8 r8 g'''16.[( c'''32)] g'''16.[( bes''32)] d'''16.[( g''32)] | % m.33

    % Page 3 (p17), System 3 (m. 34-36)
    \voiceOne a''4~ a''8 s8 s2 | % m.34
    \oneVoice e''4..( d''32[ c''32]) <f' g' g''>4..( <f' d''>16) | % m.35
    <e' e''>8.[ e''32 d''32] <e' g''>8.[ <f' f''>16] <g' e''>8 r8 c'8.(\p \tuplet 3/2 { d'32[ g'32 bes'32] }) | % m.36

    % Page 3 (p17), System 4 (m. 37-39)
    cis''8.( \tuplet 3/2 { d''32[ g''32 bes''32] }) g'''8.( \tuplet 3/2 { f'''32[ d'''32 bes''32] }) a'8.( \tuplet 3/2 { bes'32[ d''32 g''32] }) aes''8.( \tuplet 3/2 { g''32[ e''32 c''32] }) | % m.37
    dis'8.( \tuplet 3/2 { e'32[ a'32 c''32] }) cis'8.( \tuplet 3/2 { d'32[ g'32 bes'32] }) <d' b'>8 g'16[ g'16] \acciaccatura a'8 g'16[ fis'16 g'16 a'16] | % m.38
    dis''8.(\f \tuplet 3/2 { e''32[ a''32 c'''32] }) e'''8-. r8 gis'8.(\sfp \tuplet 3/2 { a'32[ c''32 e''32] }) \afterGrace <c'' fis''>4\trill\sfp { e''16[ fis''16] } | % m.39

    % Page 3 (p17), System 5 (m. 40-42)
    <bes' fis''>8.( \tuplet 3/2 { g''32[ bes''32 d'''32] }) g'''8-. r8 r4 cis'8.(\pp \tuplet 3/2 { d'32[ g'32 bes'32] }) | % m.40
    cis''8.( \tuplet 3/2 { d''32[ g''32 bes''32] }) d'''8-. r8 r4 \acciaccatura a'''8 g'''8.( \tuplet 3/2 { f'''32[ e'''32 f'''32] }) | % m.41
    cis''8.( \tuplet 3/2 { d''32[ g''32 bes''32] }) d'''8-. r8 r4 r4 \bar "|." | % m.42
  }
  \new Voice = "rh2" {
    \nt
    \voiceTwo
    s4 | % pickup
    s1*9 | % m.1-9
    d'8. \tuplet 3/2 { e'32[ bes'32 d''32] } g''8 r8 r8 g'16[ g'16] \acciaccatura a'8 g'16[ fis'16 g'16 a'16] | % m.10
    s1*14 | % m.11-24
    s1*9 | % m.25-33
    d'8. \tuplet 3/2 { e'32[ bes'32 d''32] } g''8 r8 r8 g'16[ g'16] \acciaccatura a'8 g'16[ fis'16 g'16 a'16] | % m.34
    s1*8 | % m.35-42
  }
>>

lhMusic = {
  \clef bass
  \key g \minor
  \time 4/4
  \nt

  % Pickup (p15, s1)
  \partial 4
  r4 \clef treble |

  % Page 1 (p15), System 1 (m. 1-3)
  g4(\sustainOn <d' bes'>8-.) r8 r4\sustainOff <f' b' d''>4 | % m.1
  g4(\sustainOn <d' bes'>8-.) r8 r4\sustainOff r4 | % m.2
  r4 \clef bass <g b>4 r4 <bes d' f'>4 | % m.3

  % Page 1 (p15), System 2 (m. 4-6)
  g4(\sustainOn <g' d''>8-.) r8 r4\sustainOff r4 | % m.4
  g4(\sustainOn <g' bes' d'' g''>8-.) r8 r4\sustainOff \clef treble <e' g' bes'>4 \clef bass | % m.5
  g4(\sustainOn <g' bes' d'' g''>8-.) r8 r4\sustainOff r4 | % m.6

  % Page 1 (p15), System 3 (m. 7-9)
  r4 <g b>4 r4 <aes c' f'>4 | % m.7
  d4(\sustainOn <g' b' d'' g''>8-.) r8 r4\sustainOff r4 | % m.8
  c4(\sustainOn <c' ees' g' c''>8-.) r8 r4\sustainOff c8. \tuplet 3/2 { d32[ g32 bes32] } | % m.9

  % Page 1 (p15), System 4 (m. 10-12)
  r2 \clef treble r8 f''16.[ a'32] e''16[ a'16 c''16 f'16] | % m.10
  gis8.(\sustainOn \tuplet 3/2 { a32[ c'32 e'32] } a'8-.) r8\sustainOff \clef bass \acciaccatura g,8 fis8.(\sustainOn \tuplet 3/2 { g32[ b32 d'32] } g'8-.) r8\sustainOff | % m.11
  <c g>8-. r8 <d g b>8-. r8 <c g c'>8-. r8 r4 \clef treble | % m.12

  % Page 2 (p16), System 1 (m. 13-15)
  <fis a c' fis'>2 <g b d' g'>4 <g bes d' g'>4 | % m.13
  <f a>4 <g b>4 <c g>8 r8 <d f bes>8.[ <f bes>16] | % m.14
  a8(\sustainOn r8 g'8. \tuplet 3/2 { a'32[ c''32 e''32] } a''8-.) r8\sustainOff cis'8.(\sfp \tuplet 3/2 { d'32[ fis'32 a'32] }) | % m.15

  % Page 2 (p16), System 2 (m. 16-18)
  g4( <d' bes'>8-.) r8 r4 r4 | % m.16
  g4(\sustainOn <d' bes'>8-.) r8 r4\sustainOff <f' b' d''>8 <d' b'>8 | % m.17
  g4(\sustainOn <d' bes'>8-.) r8 r4\sustainOff \clef bass <b, g>4 \bar "||" | % m.18

  % Page 2 (p16), System 3 (m. 19-21) — G major chorale
  \key g \major
  <b, g>4 <b, g>8( e8) <b, a>8( g8) <b, g>4~ | % m.19
  <b, g>4 <b, g>8( e8) <b, a>8( g8) <c gis>8( a8) | % m.20
  <c b>8( c'8 d'8 c'8) <e e'>8( d'8 c'8 b8) | % m.21

  % Page 2 (p16), System 4 (m. 22-24)
  <d a>8( g8 f8. g16) <c g>4 <c g>8( c'8) | % m.22
  <c c'>4 <c c'>4 \key bes \major <ees bes>4 \clef treble c'8( bes8) | % m.23
  ees'8( des'8 c'8 bes8) \clef bass <ees bes>4 <ees bes>4 \bar "||" | % m.24

  % Page 2 (p16), System 5 (m. 25-27) — Im Tempo. (G minor reprise)
  \key g \minor
  \clef treble
  g4(\sustainOn <d' bes'>8-.) r8 r4\sustainOff <f' b' d''>4 | % m.25
  g4(\sustainOn <d' bes'>8-.) r8 r4\sustainOff \clef bass <g b d' f'>4 | % m.26
  r4 <g b>4 r4 <bes d' f'>4 | % m.27

  % Page 3 (p17), System 1 (m. 28-30)
  g4(\sustainOn <g' d''>8-.) r8 r4\sustainOff r4 | % m.28
  g4(\sustainOn <g' bes' d'' g''>8-.) r8 r4\sustainOff \clef treble <e' g' bes'>4 \clef bass | % m.29
  g4(\sustainOn <g' bes' d'' g''>8-.) r8 r4\sustainOff r4 | % m.30

  % Page 3 (p17), System 2 (m. 31-33)
  r4 <g b>4 r4 <aes c' f'>4 | % m.31
  d4(\sustainOn <g' b' d'' g''>8-.) r8 r4\sustainOff r4 | % m.32
  c4(\sustainOn <c' ees' g' c''>8-.) r8 r4\sustainOff c8. \tuplet 3/2 { d32[ g32 bes32] } | % m.33

  % Page 3 (p17), System 3 (m. 34-36)
  r2 \clef treble r8 f''16.[ a'32] e''16[ a'16 c''16 f'16] | % m.34
  gis8.(\sustainOn \tuplet 3/2 { a32[ c'32 e'32] } a'8-.) r8\sustainOff \clef bass \acciaccatura g,8 fis8.(\sustainOn \tuplet 3/2 { g32[ b32 d'32] } g'8-.) r8\sustainOff | % m.35
  <c g>8-. r8 <d g b>8-. r8 <c g c'>8-. r8 r4 \clef treble | % m.36

  % Page 3 (p17), System 4 (m. 37-39)
  <fis a c' fis'>2 <g b d' g'>4 <g bes d' g'>4 | % m.37
  <f a>4 <g b>4 <c g>8 r8 <d f bes>8.[ <f bes>16] | % m.38
  a8(\sustainOn r8 g'8. \tuplet 3/2 { a'32[ c''32 e''32] } a''8-.) r8\sustainOff cis'8.(\sfp \tuplet 3/2 { d'32[ fis'32 a'32] }) | % m.39

  % Page 3 (p17), System 5 (m. 40-42)
  g4( <d' bes'>8-.) r8 r4 r4 | % m.40
  g4(\sustainOn <d' bes'>8-.) r8 r4\sustainOff <f' b' d''>8 <d' b'>8 | % m.41
  g4(\sustainOn <d' bes'>8-.) r8 r4\sustainOff r4 \bar "|." | % m.42
}

\score {
  \new PianoStaff <<
    \new Staff = "right" \rhMusic
    \new Staff = "left" \lhMusic
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" \rhMusic
      \new Staff = "left" \lhMusic
    >>
  }
  \midi {
    \tempo 4 = 63
  }
}
