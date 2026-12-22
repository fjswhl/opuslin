\version "2.26.0"

\header {
  title = "Three Preludes — Prelude III"
  composer = "George Gershwin (1898-1937)"
  tagline = ##f
}

global = {
  \key ees \minor
  \time 2/4
  \tempo "Allegro ben ritmato e deciso" 4 = 116
  s2*4 \bar "||"
  s2*54 \bar "|."
}

rh = {
  \clef treble
  \key ees \minor
  \time 2/4

  % System 1 (Bars 1-4): RH plays in bass staff for bars 1-3, leaps to treble on bar 4 beat 2.5
  \change Staff = "lh"
  \voiceOne
  r16 <ges bes c'>8->^\markup { \italic "R.H." }
    r16 <ges bes c'>16->
    r16 <gis b cis'>8-> | % m.1
  r16 <ges! bes! c'>8->
    r16 <ges bes c'>16->
    r16 <aes c' d'>8-> | % m.2
  r16 <bes des' ees'>8->
    r16 <bes des' ees'>16->
    r16 <ces'! ees' f'>8-> | % m.3
  s4 s8
    \change Staff = "rh"
    \oneVoice
    ces''8->\fermata | % m.4

  % System 2 (Bars 5-8)
  \tuplet 3/2 { bes'16( ces'' bes' } ges'16 aes'16
    ges'16 bes8) ees'16( | % m.5
  d'4.^>) ces''!8-> | % m.6
  \tuplet 3/2 { bes'16( ces'' bes' } ges'16 aes'16
    ges'16 bes8) c'16( | % m.7
  ees'4.) ces''!8-> | % m.8

  % System 3 (Bars 9-12)
  \tuplet 3/2 { bes'16( ces'' bes' } ges'16 aes'16
    ges'16 bes8) ees'16( | % m.9
  d'4.^>) ces''!8-> | % m.10
  \tuplet 3/2 { bes'16( ces'' bes' } ges'16 aes'16
    ges'16 bes8) c'16( | % m.11
  ees'2) | % m.12

  % System 4 (Bars 13-16)
  r16 bes16 c'16 des'16
    << { \voiceOne g'16-> f'8. } \\ { \voiceTwo d'4 } >> \oneVoice | % m.13
  r16 ees'16 f'16 g'16
    << { \voiceOne c''16-> b'8. } \\ { \voiceTwo a'4 } >> \oneVoice | % m.14
  r16 aes!16 a16 bes16
    <ces'! aes'!>8->( <bes g'>8) | % m.15
  << { \voiceOne <g ees'>2 }
     \\ { \voiceTwo r16 bes16 des'!8-> r16 bes16 ces'8-> } >> \oneVoice | % m.16

  % System 5 (Bars 17-20)
  r16 bes16 c'16 des'16
    << { \voiceOne g'16-> f'8. } \\ { \voiceTwo d'4 } >> \oneVoice | % m.17
  r16 ees'16 f'16 g'16
    << { \voiceOne c''16-> b'8. } \\ { \voiceTwo a'4 } >> \oneVoice | % m.18
  r16 aes!16 a16 bes16
    <ces'! aes'!>8->( <bes g'>8) | % m.19
  <g ees'>8\noBeam
    \tuplet 7/4 {
      \change Staff = "lh" \stemUp
      \once \override Beam.positions = #'(4.5 . 6.5)
      bes,32[(_\markup { \italic "L.H." } aes32
      \change Staff = "rh" \stemDown
      ces'!32^\markup { \italic "R.H." } d'32 f'32 aes'32 ces''!32]
    }
    bes'8)_\markup { \italic "L.H." }
    r16 \stemDown ces''16->^\markup { \italic "R.H." } \stemNeutral | % m.20

  % System 6 (Bars 21-24)
  \tuplet 3/2 { bes'16( ces'' bes' } ges'16 aes'16
    ges'16 bes8) ees'16( | % m.21
  d'4.^>) ces''!8-> | % m.22
  \tuplet 3/2 { bes'16( ces'' bes' } ges'16 aes'16
    ges'16 bes8) c'16( | % m.23
  ees'4.) ces'''!8-> | % m.24

  % System 7 (Bars 25-28) — upper-octave p statement
  \voiceOne
  \tuplet 3/2 { bes''16( ces'''! bes'' } ees''16 ges''16
    f''16 bes'8) ees''16( | % m.25
  c''4.) ces'''!8 | % m.26
  \tuplet 3/2 { bes''16( ces'''! bes'' } ees''16 ges''16
    f''16 bes'8) c''16( | % m.27
  ees''4)( ees'''8) \caesura
    << { \voiceOne <aes' ces''!>16~ <aes' ces''>16 }
       \\ { \voiceTwo s16 ces'!16 } >> \oneVoice | % m.28

  % System 8 (Bars 29-32) — syncopated B section
  << { \voiceOne <aes' ces''>8.-> <c' ges' aes'>16->~ <c' ges' aes'>16 <aes' ces''!>8.-> }
     \\ { \voiceTwo r16 ces'8 bes16~ bes8. ees'16 } >> | % m.29
  << { \voiceOne <bes' des''>8.-> <aes'! bes' d''>16->~ <aes' bes' d''>16 <d'' f''>8.-> }
     \\ { \voiceTwo r16 ees'8 d'16~ d'8. ges'16 } >> | % m.30
  << { \voiceOne <ees'' ges''>8.-> <ces''! f''>16->~ <ces'' f''>16 <aes'' ces'''!>8.-> }
     \\ { \voiceTwo r16 bes'8 aes'16~ aes'8. des''!16 } >> | % m.31
  << { \voiceOne <aes'' ces'''>8.-> <ges'' bes''>16->~ <ges'' bes''>16 <f'' aes''>8-> <ges'' bes''>16 }
     \\ { \voiceTwo r16 ees''8 des''16~ des''16 ces''8 des''16 } >> | % m.32

  % System 9 (Bars 33-36)
  << { \voiceOne <f'' aes''>8 <ees'' ges''>8 <d'' f''>8 <ees'' ges''>8 }
     \\ { \voiceTwo ces''8 bes'8 aes'8 bes'8 } >> \oneVoice | % m.33
  <bes' ges'' bes''>4--
    \voiceOne
    <ges'' bes'' ees''' bes'''>8\noBeam\arpeggio-.->
    \oneVoice
    \tuplet 3/2 { ces'!16( des'16 e'16 } | % m.34
  d'8->) \tuplet 3/2 { e'16( f'16 aes'16 }
    ges'8->) \tuplet 3/2 { bes'!16( ces''!16 c''16 } | % m.35
  \voiceOne
  d''8->\arpeggio) \tuplet 3/2 { e''16( f''16 bes''16 }
    aes''8->\arpeggio)
    << { \voiceOne <aes' ces''!>16~ <aes' ces''>16 }
       \\ { \voiceTwo s16 ces'!16 } >> \oneVoice | % m.36

  % System 10-12 (Bars 37-44) — repeat of B section
  << { \voiceOne <aes' ces''>8.-> <c' ges' aes'>16->~ <c' ges' aes'>16 <aes' ces''!>8.-> }
     \\ { \voiceTwo r16 ces'8 bes16~ bes8. ees'16 } >> | % m.37
  << { \voiceOne <bes' des''>8.-> <aes'! bes' d''>16->~ <aes' bes' d''>16 <d'' f''>8.-> }
     \\ { \voiceTwo r16 ees'8 d'16~ d'8. ges'16 } >> | % m.38
  << { \voiceOne <ees'' ges''>8.-> <ces''! f''>16->~ <ces'' f''>16 <aes'' ces'''!>8.-> }
     \\ { \voiceTwo r16 bes'8 aes'16~ aes'8. des''!16 } >> | % m.39
  << { \voiceOne <aes'' ces'''>8.-> <ges'' bes''>16->~ <ges'' bes''>16 <f'' aes''>8-> <ges'' bes''>16 }
     \\ { \voiceTwo r16 ees''8 des''16~ des''16 ces''8 des''16 } >> | % m.40
  << { \voiceOne <f'' aes''>8 <ees'' ges''>8 <d'' f''>8 <ees'' ges''>8 }
     \\ { \voiceTwo ces''8 bes'8 aes'8 bes'8 } >> \oneVoice | % m.41
  <bes' ges'' bes''>4--
    \voiceOne
    <ges'' bes'' ees''' bes'''>8\noBeam\arpeggio-.->
    \oneVoice
    \tuplet 3/2 { ces'!16( des'16 e'16 } | % m.42
  d'8->) \tuplet 3/2 { e'16( f'16 aes'16 }
    ges'8->) \tuplet 3/2 { bes'!16( ces''!16 c''16 } | % m.43
  \voiceOne
  d''8->\arpeggio) \tuplet 3/2 { e''16( f''16 bes''16 }
    aes''8->\arpeggio) b''16-. des'''!16-. | % m.44

  % System 12-13 (Bars 45-48): sempre stacc. ostinato
  e'''16^\markup { \italic "sempre stacc." } d'''16 b''16 cis'''16
    e'''16 d'''16 b''16 cis'''16 | % m.45
  e'''16 d'''16 b''16 cis'''16
    e'''16 d'''16 b''16 cis'''16 | % m.46
  e'''16 d'''16 b''16 cis'''16
    e'''16 d'''16 b''16 cis'''16 | % m.47
  e'''16 d'''16 b''16 cis'''16
    e'''16 d'''16 \tuplet 3/2 { b''16 cis'''16 e'''16 } | % m.48

  % System 14 (Bars 49-51): alternating 32nd tremolo & climax
  d'''16[ r32 <ces''! ces'''!>32]
    s32 <ces'' ces'''>32[ s32 <ces'' ces'''>32]
    s32 <ces'' ces'''>32[ s32 <ces'' ces'''>32]
    s32 <ces'' ces'''>32[ s32 <ces'' ces'''>32] | % m.49
  \oneVoice
  r4 <bes' f'' bes''>8 <ces'''! ces''''!>8-> | % m.50

  % Bars 51-58: Triumphant 8va octave finale -> E-flat major ending
  \ottava #1
  \tuplet 3/2 { <bes'' bes'''>16 <ces''' ces''''>16 <bes'' bes'''>16 }
    <ges'' ges'''>16 <aes'' aes'''>16
    <ges'' ges'''>16 <bes' bes''>8 <ees'' ees'''>16
  \ottava #0 | % m.51

  % System 15 (Bars 52-55)
  << { \voiceOne <c'' ges'' bes'' c'''>4 r8 \ottava #1 <ces'''! ces''''!>8 }
     \\ { \voiceTwo r8 <ges' bes'>16^\markup { \italic "R.H." } ees'16 r8 s8 } >> \oneVoice | % m.52
  \tuplet 3/2 { <bes'' bes'''>16 <ces''' ces''''>16 <bes'' bes'''>16 }
    <ges'' ges'''>16 <aes'' aes'''>16
    <ges'' ges'''>16 <bes' bes''>8 <c'' c'''>16
  \ottava #0 | % m.53
  << { \voiceOne <ees'' g'' bes'' ees'''>4 r8 \ottava #1 <ces'''! ces''''!>8 }
     \\ { \voiceTwo r8 <g' bes'>16^\markup { \italic "R.H." } ees'16 r8 s8 } >> \oneVoice | % m.54
  \tuplet 3/2 { <bes'' bes'''>16 <ces''' ces''''>16 <bes'' bes'''>16 }
    <ges'' ges'''>16 <aes'' aes'''>16
    <ges'' ges'''>16 <bes' bes''>8 <ees'' ees'''>16
  \ottava #0 | % m.55

  % System 16 (Bars 56-58)
  << { \voiceOne <c'' ges'' bes'' c'''>4 r8 \ottava #1 <ces'''! ces''''!>8 }
     \\ { \voiceTwo r8 <ges' bes'>16^\markup { \italic "R.H." } ees'16 r8 s8 } >> \oneVoice | % m.56
  \tuplet 3/2 { <bes'' bes'''>16 <ces''' ces''''>16 <bes'' bes'''>16 }
    <ges'' ges'''>16 <aes'' aes'''>16
    <ges'' ges'''>16 <bes' bes''>8 <c'' c'''>16
  \ottava #0 | % m.57
  <ees'' g'' bes'' ees'''>8\noBeam
    s8
    s16
    r16 r8 | % m.58
}

lh = {
  \clef bass
  \key ees \minor
  \time 2/4

  % System 1 (Bars 1-4)
  \voiceTwo
  <ees, bes,>16->^\f r8
    <ees, bes,>16-> r16
    <e, b,>16-> r8 | % m.1
  <ees,! bes,!>16-> r8
    <ees, bes,>16-> r16
    <f, c>16-> r8 | % m.2
  <ges, des>16-> r8
    <ges, des>16-> r16
    <aes, ees>16-> r8 | % m.3
  << { \voiceOne s4^\markup { \italic "meno" } aes8->~ aes8 }
     \\ { \voiceTwo bes,,4->~ bes,,4 }
     \\ { \voiceThree \stemUp s8 bes,8->~ \stemDown \once \override NoteColumn.force-hshift = #0 bes,4 } >> \oneVoice | % m.4

  % System 2 (Bars 5-8)
  ees,8-.^\mf^\markup { \italic "a tempo" } <bes, ges>8-. ees,8-. <bes, aes>8-. | % m.5
  ees,16 <bes, f>8-> ees,16 <bes, f>16-> ees,16 <bes, f>8-> | % m.6
  ees,8-. <bes, ges>8-. ees,8-. <bes, aes>8-. | % m.7
  ees,16 <bes, g>8-> ees,16 <bes, g>16-> ees,16 <bes, g>8-> | % m.8

  % System 3 (Bars 9-12)
  ees,8-. <bes, ges!>8-. ees,8-. <bes, aes>8-. | % m.9
  ees,16 <bes, f>8-> ees,16 <bes, f>16-> ees,16 <bes, f>8-> | % m.10
  ees,8-. <bes, ges>8-. ees,8-. <bes, aes>8-. | % m.11
  ees,16 <bes, g>8-> ees,16 <bes, g>16-> ees,16 <bes, g>8-> | % m.12

  % System 4 (Bars 13-16)
  ees,8-. bes,8-. a8-. <bes, aes!>8-.-> | % m.13
  ees,8-. bes,8-. a8-. <bes, aes!>8-.-> | % m.14
  ees,8-. bes,8-. f8->( <bes, d>8) | % m.15
  ees,16 bes,16 des!8-> ees,16 bes,16 ces8-> | % m.16

  % System 5 (Bars 17-20)
  ees,8-. bes,8-. a8-. <bes, aes!>8-.-> | % m.17
  ees,8-. bes,8-. a8-. <bes, aes!>8-.-> | % m.18
  ees,8-. bes,8-. f8->( <bes, d>8) | % m.19
  ees,8 s8 r8 bes,8 | % m.20

  % System 6 (Bars 21-24)
  ees,8-. <bes, ges>8-. ees,8-. <bes, aes>8-. | % m.21
  ees,16 <bes, f>8-> ees,16 <bes, f>16-> ees,16 <bes, f>8-> | % m.22
  ees,8-. <bes, ges>8-. ees,8-. <bes, aes>8-. | % m.23
  ees,16 <bes, g>8-> ees,16 <bes, g>16-> ees,16 <bes, g>8-> | % m.24

  % System 7 (Bars 25-28): cross-staff accompaniment
  \change Staff = "rh" \voiceTwo
  <bes c' ges'>8_>_\p^\markup { \italic "ten." }[
    \change Staff = "lh" \stemUp ees8-.]
  \change Staff = "rh" \voiceTwo
  <aes bes f'>8_>[
    \change Staff = "lh" \stemUp ees8-.] | % m.25
  \change Staff = "rh" \voiceTwo
  <bes c' ges'>8--[
    \change Staff = "lh" \stemUp ees8-.]
  \change Staff = "rh" \voiceTwo
  <c' d' aes'>8--[
    \change Staff = "lh" \stemUp ees8-.] | % m.26
  \change Staff = "rh" \voiceTwo
  <bes c' ges'>8--[
    \change Staff = "lh" \stemUp ees8-.]
  \change Staff = "rh" \voiceTwo
  <aes bes f'>8--[
    \change Staff = "lh" \stemUp ees8-.] | % m.27
  \change Staff = "rh" \voiceTwo
  <bes c' ges'>8--[
    \change Staff = "lh" \stemUp ees8-.]
  \change Staff = "rh" \voiceTwo
  <bes c' g'>8--
    \change Staff = "lh" \oneVoice r8 | % m.28

  % System 8 (Bars 29-32)
  << { \voiceOne ees8 e8 f8 ges8 }
     \\ { \voiceTwo aes,2 } >> | % m.29
  << { \voiceOne aes8 a8 bes8 b8 }
     \\ { \voiceTwo bes,2 } >> | % m.30
  << { \voiceOne c'8 des'!8 d'8 ees'8 }
     \\ { \voiceTwo <c aes>2 } >> \oneVoice | % m.31
  <aes d' e'>8_> <aes d' f'>8_> <aes d' ges'>8_> bes,8 | % m.32

  % System 9 (Bars 33-36)
  <ees, ees>16 f'16-> r16 bes16->
    r16 ees'16[ r16 <bes, ees>16~] | % m.33
  << { \voiceTwo <bes, ees>4. r8 }
     \new Voice { \voiceOne ces'!8\< \slurDown ees'8(\! \change Staff = "rh" \voiceTwo <ees' bes' ces''!>8)\arpeggio-\tweak extra-offset #'(-0.8 . -2.2) _\markup { \italic "L.H." } \change Staff = "lh" \voiceOne s8 } >> \oneVoice | % m.34
  <bes, f bes>8\arpeggio r8 <d b e'>8\arpeggio r8 | % m.35
  \change Staff = "rh" \voiceTwo
  <aes f' b'>8\arpeggio_\markup { \italic "L.H." } r8
    <d' b' e''?>8\arpeggio r8
  \change Staff = "lh" \oneVoice | % m.36

  % System 10-12 (Bars 37-44)
  << { \voiceOne ees8 e8 f8 ges8 }
     \\ { \voiceTwo aes,2 } >> | % m.37
  << { \voiceOne aes8 a8 bes8 b8 }
     \\ { \voiceTwo bes,2 } >> | % m.38
  << { \voiceOne c'8 des'!8 d'8 ees'8 }
     \\ { \voiceTwo <c aes>2 } >> \oneVoice | % m.39
  <aes d' e'>8_> <aes d' f'>8_> <aes d' ges'>8_> bes,8 | % m.40
  <ees, ees>16 f'16-> r16 bes16->
    r16 ees'16[ r16 <bes, ees>16~] | % m.41
  << { \voiceTwo <bes, ees>4. r8 }
     \new Voice { \voiceOne ces'!8 \slurDown ees'8( \change Staff = "rh" \voiceTwo <ees' bes' ces''!>8)\arpeggio \change Staff = "lh" \voiceOne s8 } >> \oneVoice | % m.42
  <bes, f bes>8\arpeggio r8 <d b e'>8\arpeggio r8 | % m.43
  \change Staff = "rh" \voiceTwo
  <aes f' b'>8\arpeggio r8
    <d' b' e''?>8\arpeggio r8 | % m.44

  % System 12-13 (Bars 45-48): chords under sempre stacc. ostinato
  <bes' f'' aes''!>2\arpeggio->~ | % m.45
  <bes' f'' aes''>2-> | % m.46
  <bes' f'' aes''!>4\arpeggio->
    r16 <d' b' e''>16\arpeggio-> r8 | % m.47
  <aes f' bes'!>4\arpeggio->
    \change Staff = "lh" \oneVoice
    r16 <d b e'>16\arpeggio-> r8 | % m.48

  % System 14 (Bars 49-51): alternating 32nd tremolo
  <bes,! d f bes!>16[
    \change Staff = "rh" \voiceTwo
    bes'32] r32
    bes'32[\< s32 bes'32] s32
    bes'32[ s32 bes'32]\! s32
    bes'32[\> s32 bes'32] s32\! | % m.49
  bes'8[
    \change Staff = "lh" \oneVoice
    \tuplet 3/2 { bes,16( f16 d'16) } ]
    \change Staff = "rh" \voiceTwo
    aes'8[
    \change Staff = "lh" \oneVoice
    bes,8->] | % m.50

  % Bars 51-58: Finale LH
  << { \voiceOne <ges des'!>4--^\markup { \italic "ten." } <f c'>4-- }
     \\ { \voiceTwo r8 <ees, bes,>8[ r8 <ees, bes,>8] } >> | % m.51
  << { \voiceOne <ees bes>4-- <f d'>4--^\markup { \italic "L.H." } }
     \\ { \voiceTwo r8 <ees, bes,>8[ r8 <ees, bes,>8] } >> | % m.52
  << { \voiceOne <ges des'!>4-- <f c'>4-- }
     \\ { \voiceTwo r8 <ees, bes,>8[ r8 <ees, bes,>8] } >> | % m.53
  << { \voiceOne <ees bes>4-- <f d'>4--^\markup { \italic "L.H." } }
     \\ { \voiceTwo r8 <ees, bes,>8[ r8 <ees, bes,>8] } >> | % m.54
  << { \voiceOne <ges des'!>4-- <f c'>4-- }
     \\ { \voiceTwo r8 <ees, bes,>8[ r8 <ees, bes,>8] } >> | % m.55
  << { \voiceOne <ees bes>4-- <f d'>4--^\markup { \italic "L.H." } }
     \\ { \voiceTwo r8 <ees, bes,>8[ r8 <ees, bes,>8] } >> | % m.56
  << { \voiceOne <ges des'!>4-- <f c'>4-- }
     \\ { \voiceTwo r8 <ees, bes,>8[ r8 <ees, bes,>8] } >> \oneVoice | % m.57
  <ees bes>8[
    \once \override TupletBracket.bracket-visibility = ##f
    \tupletUp
    \tuplet 6/4 {
      ees32(_\markup { \italic "L.H." } bes32 g'32
      \change Staff = "rh" \stemDown
      bes'32^\markup { \italic "R.H." } ees''32 bes''32
    } ]
    \stemUp
    ees''32[_\markup { \italic "L.H." }
    \ottava #1
    ees''''32)]-\tweak extra-offset #'(1.0 . 6.2) ^\markup { \italic "R.H." }
    \ottava #0
    \change Staff = "lh" \oneVoice
    s16 s8 | % m.58
}

music = \new PianoStaff \with {
  connectArpeggios = ##t
} <<
  \new Staff = "rh" \with {
    connectArpeggios = ##t
  } <<
    \global
    \new Voice = "rhVoice" \rh
  >>
  \new Staff = "lh" \with {
    connectArpeggios = ##t
  } <<
    \global
    \new Voice = "lhVoice" \lh
  >>
>>

\score {
  \music
  \layout {}
}

\score {
  \unfoldRepeats \music
  \midi {
    \tempo 4 = 116
  }
}
