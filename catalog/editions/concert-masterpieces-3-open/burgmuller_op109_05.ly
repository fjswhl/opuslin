\version "2.26.0"

\header {
  title = "18 Études de genre, Op. 109 — No. 5. La source"
  composer = "Friedrich Burgmüller (1806-1874)"
  tagline = ##f
}

right = {
  \clef treble
  \key g \major
  \time 2/4
  \tempo "Andante grazioso" 8 = 120
  \set Staff.connectArpeggios = ##t

  % Page 10 (p14), System 1 (m. 1-3)
  b'32[\pp_\markup { \italic "dolce e legato" } d'' d' d''] b'32[ d'' d' d''] a'32[ d'' d' d''] g'32[ d'' d' d''] | % m.1
  fis'32[ d'' d' d''] g'32[\< d'' d' d''] a'32[\!\> d'' d' d''] g'32[ d'' d' d'']\! | % m.2
  b'32[\< d'' e' d''] a'32[ d'' e' d''] g'32[ d'' e' d''] a'32[ d'' e' d'']\! | % m.3

  % Page 10 (p14), System 2 (m. 4-6)
  g'32[\mf b' b b'] des'32[\> b' c' b'] d'32[\!_\markup { \italic dim. } b' dis' b'] e'32[ b' fis' b'] | % m.4
  g'32[\p b' c'' b'] g'32[\< b' c'' b'] fis'32[ b' c'' b'] g'32[ e'' f'' e'']\! | % m.5
  a'32[\sf\> e'' fis'' e''] g'32[\!_\markup { \italic dim. } e'' fis'' e''] fis'32[ e'' fis'' e''] dis'32[\< c''^\markup { \italic riten. } ais' a']\! | % m.6

  % Page 10 (p14), System 3 (m. 7-9)
  g'32[\p^\markup { \italic "a tempo" } b' c'' b'] e'32[ b' c'' b'] d'32[\<^\markup { \italic rall. } b' g' b'] a'32[\!\> b' g' b']\! | % m.7
  <<
    { a'32^\markup { \italic "a tempo" }[ c'' ais' c''] c''32[ b' a' b'] \acciaccatura { g''8 } g'16_\markup { \italic rit. }\< g'32[ a'] b'32[ a' g' a']\! }
    \\
    { a'4(_\markup { \italic dim. } g'16)\p r16 r8 }
  >> | % m.8

  \repeat volta 2 {
    <<
      { g''8(\mf\>^\markup { \italic "a tempo" } e''8) g''8( e''8)\! }
      \\
      { g'32[ c'' g' c''] g'32[ c'' g' c''] g'32[ c'' g' c''] g'32[ c'' g' c''] }
    >> | % m.9

    % Page 10 (p14), System 4 (m. 10-12)
    <<
      { f''8(\> e''8 e''8 d''8)\! }
      \\
      { g'32[ b' g' b'] f'32[ b' f' b'] f'32[ b' f' b'] f'32[ b' f' b'] }
    >> | % m.10
    <<
      { d''8(\<^\markup { \italic "dim. e rit." } e''8 f''8 e''8)\! }
      \\
      { g'32[ a' g' a'] g'32[ ais' g' ais'] g'32[ b' g' b'] g'32[ b' g' b'] }
    >> | % m.11
    <<
      { b'8^\markup { \italic "a tempo" } s8 g''32-. s16. g''32-. s16. }
      \\
      { e'32[ g' e' g'] r32 a'32[ g' a'] g'32[ a' g' a'] g'32[ a' g' a'] }
    >> | % m.12

    % Page 10 (p14), System 5 (m. 13-16)
    <<
      { g''8-^\f( ees''8-^\sf\> d''8-^ cis''8-^)\! }
      \\
      { s32 g'32[ aes' g'] s32 g'32[ a' g'] s32 g'32[ a' g'] s32 g'32[ a' g'] }
    >> | % m.13
    <<
      { c''8-^\f( b'8 a'8 g'8) }
      \\
      { s32 g'32[ f' g'] s32 e'32[ g' e'] s32 e'32[ g' e'] s32 e'32[ g' e'] }
    >> | % m.14
    <<
      { g'8(\> g'8)\! g'8(_\markup { \italic dim. } g'8) }
      \\
      { s32 cis'32[ g' cis'] s32 cis'32[ g' cis'] s32 c'32[ g' c'] s32 c'32[ g' c'] }
    >> | % m.15
    fis'32[\p_\markup { \italic "dim. e ritard." } a c' d'] fis'32[ a c' d'] fis'32[ a c' d'] fis'32[ a c' d'] | % m.16

    % Page 11 (p15), System 1 (m. 17-19)
    b'32[\pp^\markup { \italic "a tempo" }_\markup { \italic dolce } d'' d' d''] b'32[ d'' d' d''] a'32[ d'' d' d''] g'32[ d'' d' d''] | % m.17
    fis'32[ d'' d' d''] g'32[\< d'' d' d''] a'32[\!\> d'' d' d''] g'32[ d'' d' d'']\! | % m.18
    b'32[\< d'' e' d''] a'32[ d'' e' d''] g'32[ d'' e' d''] a'32[ d'' e' d'']\! | % m.19

    % Page 11 (p15), System 2 (m. 20-22)
    g'32[\mf b' b b'] des'32[\> b' c' b'] d'32[\!_\markup { \italic dim. } b' dis' b'] e'32[ b' fis' b'] | % m.20
    g'32[\p b' c'' b'] g'32[\< b' c'' b'] fis'32[ b' c'' b'] g'32[ e'' f'' e'']\! | % m.21
    a'32[\sf\> e'' fis'' e''] g'32[\!_\markup { \italic dim. } e'' fis'' e''] fis'32[ e'' fis'' e''] dis'32[\< c''^\markup { \italic riten. } ais' a']\! | % m.22

    % Page 11 (p15), System 3 (m. 23-25)
    g'32[\p^\markup { \italic "a tempo" } b' c'' b'] e'32[ b' c'' b'] d'32[\<^\markup { \italic rall. } b' g' b'] a'32[\!\> b' g' b']\! | % m.23
  }
  \alternative {
    {
      <<
        { a'32^\markup { \italic "a tempo" }[ c'' ais' c''] c''32[ b' a' b'] \acciaccatura { g''8 } g'16_\markup { \italic riten. }\< g'32[ a'] b'32[ a' g' a']\! }
        \\
        { a'4(_\markup { \italic dim. } g'16)\p r16 r8 }
      >> | % m.24
    }
    {
      g'32[\p^\markup { \italic "a tempo" } d'' d' d''] a'32[\< d'' d' d''] b'32[\!\> e'' e' e''] a'32[ d'' d' d'']\! | % m.25
    }
  }

  % Page 11 (p15), System 4 (m. 26-28)
  b'32[\> d'' d' d''] ais'32[\!_\markup { \italic dim. } d'' d' d''] a'32[ d'' d' d''] g'32[ d'' d' d''] | % m.26
  g'32[ d'' d' d''] a'32[\< d'' d' d''] b'32[\!\> e'' e' e''] a'32[ d'' d' d'']\! | % m.27
  b'32[\> d'' d' d''] ais'32[\!_\markup { \italic dim. } d'' d' d''] a'32[ d'' d' d''] g'32[ d'' d' d''] | % m.28

  % Page 11 (p15), System 5 (m. 29-32)
  g'32[\p d'' b d''] << { \voiceOne r32 b32[( g b)] r32 d'32[( b d')] r32 g'32[( d' g')] } \new Voice { \voiceTwo g32-. s32 s16 b32-. s32 s16 d'32-. s32 s16 } >> \oneVoice | % m.29
  << { \voiceOne r32 b'32[( g' b')] r32 d''32[( b' d'')] r32 g''32[( d'' g'')] r32 b''32[( g'' b'')] } \new Voice { \voiceTwo g'32-._\markup { \italic "dim. e molto rall." } s32 s16 b'32-. s32 s16 d''32-. s32 s16 g''32-. s32 s16 } >> \oneVoice | % m.30
  <b' g'' g'''>8\pp r8 <g' b' d'' g''>8\arpeggio-!_\markup { \italic dim. } r8 | % m.31
  <b g'>4\ppp r4 | % m.32
  \bar "|."
}

left = {
  \clef bass
  \key g \major
  \time 2/4
  \set Staff.connectArpeggios = ##t

  % Page 10 (p14), System 1 (m. 1-3)
  g,8-.\sustainOn_\markup { \italic "una corda" } g8( c'8\sustainOff b8) | % m.1
  g,8-.\sustainOn g8( b8\sustainOff a8) | % m.2
  c,8-.\sustainOn a8( g8\sustainOff a8) | % m.3

  % Page 10 (p14), System 2 (m. 4-6)
  g,8-.\sustainOn d8( <g b>8\sustainOff d8) | % m.4
  g,8-.\sustainOn \clef treble << { \voiceOne e'8(\sustainOff dis'8 d'8) } \new Voice { \voiceTwo g4. } >> \oneVoice | % m.5
  << { c'8( bes8 a8 gis8) } \\ { g2 } >> \clef bass | % m.6

  % Page 10 (p14), System 3 (m. 7-9)
  << { c'8( g8) g16[ c'16 d'16 c'16] } \\ { d4~ d8 r8 } >> | % m.7
  <g d'>4~\sustainOn <g b>16\sustainOff r16 r8 | % m.8

  \repeat volta 2 {
    <c, c>8-.\sustainOn_\markup { \italic "Tre corde" } c'8( e'8 c'8)\sustainOff | % m.9

    % Page 10 (p14), System 4 (m. 10-12)
    << { c'8( b8 a8 g8) } \\ { g2 } >> | % m.10
    << { a8(\sustainOn b8\sustainOff c'8 b8) } \\ { fis2 } >> | % m.11
    <g, g>8 <g b>8( <a c'>8 <b d'>8) | % m.12

    % Page 10 (p14), System 5 (m. 13-16)
    <ees, ees>8-.\sustainOn \clef treble << { \voiceOne ees'8( d'8 cis'8)\sustainOff } \new Voice { \voiceTwo g4. } >> \oneVoice \clef bass | % m.13
    <d, d>8-.\sustainOn << { \voiceOne c'8( b8 a8)\sustainOff } \new Voice { \voiceTwo f4. } >> \oneVoice | % m.14
    << { \voiceOne a8(\sustainOn g8)\sustainOff } \new Voice { \voiceTwo f4 } >> \oneVoice c,8(\sustainOn g8)\sustainOff | % m.15
    << { \voiceOne r8\sustainOn d4.\sustainOff } \new Voice { \voiceTwo d,2 } >> \oneVoice | % m.16

    % Page 11 (p15), System 1 (m. 17-19)
    g,8-.\sustainOn_\markup { \italic "una corda" } g8( c'8\sustainOff b8) | % m.17
    g,8-.\sustainOn g8( b8\sustainOff a8) | % m.18
    c,8-.\sustainOn a8( g8\sustainOff a8) | % m.19

    % Page 11 (p15), System 2 (m. 20-22)
    g,8-.\sustainOn d8( <g b>8\sustainOff d8) | % m.20
    g,8-.\sustainOn \clef treble << { \voiceOne e'8(\sustainOff dis'8 d'8) } \new Voice { \voiceTwo g4. } >> \oneVoice | % m.21
    << { c'8( bes8 a8 gis8) } \\ { g2 } >> \clef bass | % m.22

    % Page 11 (p15), System 3 (m. 23-25)
    << { c'8( g8) g16[ c'16 d'16 c'16] } \\ { d4~ d8 r8 } >> | % m.23
  }
  \alternative {
    {
      <g d'>4~\sustainOn <g b>16\sustainOff r16 r8 | % m.24
    }
    {
      <g b>8-.\sustainOn g8( g,8 g8)\sustainOff | % m.25
    }
  }

  % Page 11 (p15), System 4 (m. 26-28)
  c,8-.\sustainOn <d cis'>8-.( <d c'>8-. <d b>8-.)\sustainOff | % m.26
  <g b>8-.\sustainOn g8( g,8 g8)\sustainOff | % m.27
  c,8-.\sustainOn <d cis'>8-.( <d c'>8-. <d b>8-.)\sustainOff | % m.28

  % Page 11 (p15), System 5 (m. 29-32)
  <b d'>8\sustainOn r8 r4 | % m.29
  R2 | % m.30
  r4 <g, d g b>8\arpeggio-! r8 | % m.31
  <g,, g,>4\sustainOff r4 | % m.32
  \bar "|."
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
    \tempo 8 = 120
  }
}
