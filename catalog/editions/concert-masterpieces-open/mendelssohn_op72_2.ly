\version "2.26.0"

\header {
  title = "Sechs Kinderstücke, Op. 72 — No. 2"
  composer = "Felix Mendelssohn (1809-1847)"
  tagline = ##f
}

rh = {
  \clef treble
  \key ees \major
  \time 2/4
  \tempo "Andante sostenuto"

  r16\p bes16( a!16 bes16 <f' aes'!>16 bes16 <f' aes'>16 bes16) | % m.1
  <ees' g'>16( bes16 a!16 bes16 <aes! d'>16_\markup { \italic "sempre legato" } bes16 <aes d'>16 bes16) | % m.2
  <g ees'>16( bes16 a!16 bes16 <g ees'>16 bes16 a16 bes16 | % m.3
  <g ees'>16 bes16 a!16 bes16) g'8(^\markup { \italic "cantabile" } aes'!8 | % m.4

  bes'8 ees''8 d''8. c''16 | % m.5
  bes'4) g'8 g'8 | % m.6
  \acciaccatura bes'8 aes'8( g'8) f'8( g'16 aes'16) | % m.7
  aes'8( g'8) aes'8(\< bes'8 | % m.8
  c''8 g''8 f''8.\! ees''16 | % m.9

  d''4) f''8\p( bes'8 | % m.10
  c''8 bes'8 aes'8 bes'16 c''16) | % m.11
  c''8( bes'8) ees''8( c''8 | % m.12
  bes'8 aes'8 << { \voiceOne g'8. bes'16) } \new Voice { \voiceTwo g'16 f'16 e'!8 } >> \oneVoice | % m.13
  f'4 g'8(_\markup { \italic "cresc." } aes'8 | % m.14

  aes'8 a'!8
  <<
    { \voiceOne bes'8 d''16 ees''16 | ees''8 d''8) }
    \new Voice { \voiceTwo s8 bes'8~ | bes'8 c''8 }
  >> \oneVoice
  bes'8( c''8 | % m.15-16
  des''8 d''!8
  <<
    { \voiceOne ees''8\f des''16 ees''16 | des''8 c''8) }
    \new Voice { \voiceTwo s8 g'8~ | g'8 aes'8 }
  >> \oneVoice
  aes''8( c''8 | % m.17-18
  <g' des''>8 <aes' c''>8) f''8(_\markup { \italic "dimin." } bes'8) | % m.19

  <e'! bes'>8( <f' aes'>8) c''8\p( bes'16 aes'16) | % m.20
  g'16( f'16 g'16 aes'16 bes'8.^> g'16) | % m.21
  aes'8( g'8) <d' f'>8\p <d' f'>8 | % m.22
  << { \voiceOne bes'8.( ees''16 } \new Voice { \voiceTwo ees'4 } >> \oneVoice <aes' d''>8 <f' aes'>8) | % m.23
  g'8( bes'8) <d' f'>8 <d' f'>8 | % m.24

  <ees' bes'>8.( ees''16 <aes' d''>16 bes'16 aes'16 f'16) | % m.25
  g'8( bes'8) << { \voiceOne ees'8 ees'8 } \new Voice { \voiceTwo des'16 c'16 des'16_\markup { \italic "cresc." } bes16 } >> \oneVoice | % m.26
  << { \voiceOne g'8( f'8) g'8 g'8 } \new Voice { \voiceTwo c'16 ees'16 f'16 ees'16 des'16 ees'16 des'16 ees'16 } >> \oneVoice | % m.27
  << { \voiceOne aes'8.( g'16) } \new Voice { \voiceTwo r16 c'16 ees'16 g'16 } >> \oneVoice f'16\p( ees'16 f'16 g'16 | % m.28
  aes'16 g'16 f'16 ees'16
  <<
    {
      \voiceOne
      d'8 f'8) | % m.29
      g'8( f'8) ees'8 ees'8 | % m.30
    }
    \new Voice {
      \voiceTwo
      s8 d'!16 bes16~ | % m.29
      bes16 bes16 ees'16 d'16 des'16 c'16 des'16 bes16 | % m.30
    }
  >> \oneVoice

  << { \voiceOne g'8( f'8) g'8 g'8 } \new Voice { \voiceTwo c'16_\markup { \italic "cresc." } ees'16 f'16 ees'16 des'16 ees'16 des'16 ees'16 } >> \oneVoice | % m.31
  << { \voiceOne bes'8( a'!8) a'8 a'8 } \new Voice { \voiceTwo c'16 ees'16 ges'16 f'16 ges'16 ees'16 ges'16 ees'16 } >> \oneVoice | % m.32
  <g'! bes'>8.(_\markup { \italic "cresc." } <ees' g'>16) <g' ees''>8.( bes'16) | % m.33

  <g' bes' g''~>4\f g''16 ees''16( f''16 ees''16 | % m.34
  d''16 c''16 bes'16 a'!16 c''16_\markup { \italic "dimin." } bes'16 f''16 fis'16 | % m.35
  aes'!16 g'16 bes'16 d'16 f'!16 ees'16 d'16 ees'16) | % m.36
  << { \voiceOne g'4~\p g'16 g'16 c''16 aes'16 } \new Voice { \voiceTwo <d' f'>4( ees'8) ees'8 } >> \oneVoice | % m.37

  << { \voiceOne g'4~ g'16 f'16 aes'16 d'16 } \new Voice { \voiceTwo ees'4 d'4 } >> \oneVoice | % m.38
  ees'16(\pp bes16 a!16 bes16 <f' aes'!>16 bes16 <f' aes'>16 bes16) | % m.39
  <ees' g'>16( bes16 a!16 bes16 <aes! d'>16 bes16 <aes d'>16 bes16) | % m.40
  <g ees'>16( bes16 a!16 bes16 <g ees'>16 bes16 a16 bes16 | % m.41
  <g ees'>8) r8 r4\fermata \bar "|." | % m.42
}

lh = {
  \clef bass
  \key ees \major
  \time 2/4

  <<
    {
      \voiceOne
      s4 bes,8 bes,8 | % m.1
      bes,8 r8 bes,8 bes,8 | % m.2
    }
    \new Voice {
      \voiceTwo
      ees,4( d,4 | % m.1
      ees,4 bes,,4) | % m.2
    }
  >> \oneVoice
  <ees, bes,>8 r8 <ees, bes,>8 r8 | % m.3
  <ees, bes,>8 r8 g16( ees'16 aes16 ees'16 | % m.4

  g16 ees'16 bes16 ees'16 aes16 ees'16 f16 ees'16) | % m.5
  g16 ees'16 d'16 ees'16 d'16 ees'16 des'16 ees'16 | % m.6
  \grace s8 c'16 f'16 bes16 des'16 aes16 c'16 f16 f'16 | % m.7
  bes16 ees'16 d'!16 bes16 g16 ees'16 aes16 ees'16 | % m.8
  aes16 ees'16 c'16 ees'16 a!16 c'16 f'16 a16 | % m.9

  bes16 f'16 bes16 aes!16 g16 ees'16 d'16 des'16 | % m.10
  c'16 ees'16 bes16 ees'16 aes16 d'!16 bes16 aes16 | % m.11
  g16 bes16 ees'16 bes16 g16 ees'16 d'16 des'16 | % m.12
  c'16 ees'16 bes16 ees'16 << { \voiceOne bes8. bes16 } \new Voice { \voiceTwo bes8 c8 } >> \oneVoice | % m.13
  <<
    {
      \voiceOne
      aes16 c'16 aes16 f16 d16 bes16 e!16 bes16 | % m.14
      f16 bes16 f16 ees!16
    }
    \new Voice {
      \voiceTwo
      f4 bes,4~ | % m.14
      bes,4
    }
  >> \oneVoice d16 bes16 c16 bes16 | % m.15

  bes,16 g16 bes16 aes!16
  <<
    {
      \voiceOne
      g16 ees'16 a!16 ees'16 | % m.16
      bes16 ees'16 bes16 aes!16 g16 ees'16 f16 ees'16 | % m.17
    }
    \new Voice {
      \voiceTwo
      ees4~ | % m.16
      ees4~ ees16 s16 s8 | % m.17
    }
  >> \oneVoice
  aes16 ees'16 aes16 bes16 c'16 ees'16 aes'16 ees'16 | % m.18
  bes16 ees'16 aes16 g16 aes16 c'16 f'16 c'16 | % m.19

  g16 c'16 f16 g16 aes16 c'16 f'16 c'16 | % m.20
  bes16 c'16 d'16 bes16 g16 ees'16 <aes d'>16 f'16 | % m.21
  bes16 ees'16 d'16 bes16 aes16 bes16 aes16 bes16 | % m.22
  << { \voiceOne g16 bes16 g16 bes16 f16 bes16 d16 bes16 } \new Voice { \voiceTwo bes,4( bes,8) r8 } >> \oneVoice | % m.23
  << { \voiceOne ees16 bes16 g16 bes16 aes16 bes16 aes16 bes16 } \new Voice { \voiceTwo bes,4( bes,8) r8 } >> \oneVoice | % m.24

  << { \voiceOne g16 bes16 g16 bes16 f16 bes16 d16 bes16 } \new Voice { \voiceTwo bes,4( bes,8) r8 } >> \oneVoice | % m.25
  ees16 g16 ees16 bes,16 g,8 g,8 | % m.26
  aes,4 bes,8 bes,8 | % m.27
  c4 << { \voiceOne d'!16 bes16 d'16 bes16 } \new Voice { \voiceTwo aes4 } >> \oneVoice | % m.28
  << { \voiceOne ees'16 des'16 c'8 g16 bes16 s8 } \new Voice { \voiceTwo g8 aes8 bes,8 bes,8 } >> \oneVoice | % m.29

  ees4 << { \voiceOne g,8 g,8 } \new Voice { \voiceTwo g,,4 } >> \oneVoice | % m.30
  <a,,! a,!>4 << { \voiceOne bes,8 bes,8 } \new Voice { \voiceTwo bes,,4 } >> \oneVoice | % m.31
  <c, c>4 ces8 ces8 | % m.32
  bes,16\sustainOn bes16 ees'16 bes16 bes,16 bes16 ees'16 bes16 | % m.33

  bes,16 bes16 ees'16 bes16 g'8\sustainOff r8 | % m.34
  R2 | % m.35
  R2 | % m.36
  b,!4( c8) <aes, f>8 | % m.37

  <bes,! bes>4 <bes, aes>4 | % m.38
  <<
    {
      \voiceTwo
      s4 d,4( | % m.39
      ees,4 bes,,4 | % m.40
    }
    \new Voice {
      \voiceOne
      <ees g>4 bes,8 bes,8 | % m.39
      bes,8 r8 bes,8 bes,8 | % m.40
    }
  >> \oneVoice
  <ees, bes,>8) r8 <ees, bes,>8 r8 | % m.41
  <ees, bes,>8 r8 r4\fermata \bar "|." | % m.42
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
  \midi { \tempo 4 = 56 }
}
