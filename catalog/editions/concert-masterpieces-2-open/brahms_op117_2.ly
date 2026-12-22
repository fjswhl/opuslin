\version "2.26.0"

\header {
  title = "Intermezzo in B-flat minor, Op. 117, No. 2"
  subtitle = "from Drei Intermezzi, Op. 117"
  composer = "Johannes Brahms (1833-1897)"
  tagline = ##f
}

rf = #(make-dynamic-script "rf")
rhS = \change Staff = "right"
lhS = \change Staff = "left"

global = {
  \key bes \minor
  \time 3/8
  \partial 32*5
  \tempo "Andante non troppo e con molta espressione"
  s32*5 |
  s4.*68 |
  \grace { s8 } s4.*3 |
  \tempo "Più Adagio"
  s4.*14 |
  \bar "|."
}

midiTempo = {
  \tempo 8 = 64
  s32*5 |
  s4.*68 |
  \grace { s8 } s4.*3 |
  \tempo 8 = 46
  s4.*14 |
}

rightHand = {
  \clef treble
  \mergeDifferentlyHeadedOn
  \mergeDifferentlyDottedOn

  % m.0 (pickup = 5/32)
  des''32\noBeam\((\p_\markup { \italic "dolce" } c''32[) ges'32 c'32 c''32(] |

  % m.1
  <<
    { \voiceOne bes'32[) f'32 bes32]\) r32 }
    \new Voice { \voiceTwo \tag #'layout { bes'8 } \tag #'midi { s8 } }
  >>
  \oneVoice r16. bes'32\noBeam\((( c''32[) ges'32 c'32 c''32(] |

  % m.2
  des''32[) bes'32 f'32]\) r32 r16. f''32\noBeam\((( aes''32[) des''32 aes'32 aes''32(] |

  % m.3
  ges''32[) des''32 ges'32]\) r32 r16. ees''32\noBeam\((( ges''32[) c''32 ges'32 ges''32(] |

  % m.4
  f''32[) des''32 f'32]\) r32 r16. c''32\noBeam\((( f''32[) bes'32 f'32 f''32(] |

  % m.5
  ees''32[) bes'32 ees'32 des''32(] c''32[) aes'32 c'32]\) r32 r16. f''32\noBeam\(( |

  % m.6
  ees''32[) g'!32 ees'32 des''32(] c''32[) aes'32 ees'32]\) r32 r16. ges''32\noBeam\(( |

  % m.7
  <<
    {
      \voiceTwo
      f''32[) c''32 a'!32] f'32\noBeam e''!32[ c''32 a'!32] f'32\noBeam ees''!32[ c''32 a'!32] f'32\noBeam\)
    }
    \new Voice { \voiceOne \tag #'layout { f''8[ e''!8 ees''!8] } \tag #'midi { s4. } }
  >> \oneVoice |

  % m.8-9
  <<
    {
      \voiceTwo
      \set tieWaitForNote = ##t
      des''32~[->( a'!32~ ges'32~ des'32 \lhS a!32 ges32 ees32 a,!32 ges,32 ees,32 a,,!32 ges,,32)] \rhS |
      \oneVoice <ges' a'! des''>8..
      \unset tieWaitForNote
    }
    \new Voice {
      \voiceOne
      \tag #'layout { des''4.( | s8..) }
      \tag #'midi { s4. | s8.. }
    }
    \new Voice {
      \voiceThree
      \tag #'layout { s32 a'!4*11/8 | s8.. }
      \tag #'midi { s4. | s8.. }
    }
    \new Voice {
      \voiceFour
      \tag #'layout { s16 ges'4*5/4 | s8.. }
      \tag #'midi { s4. | s8.. }
    }
  >>
  \oneVoice des''32\noBeam\((( c''32[) ges'32 c'32 c''32(] |

  % m.10
  <<
    { \voiceOne bes'32[) f'32 bes32]\) r32 }
    \new Voice { \voiceTwo \tag #'layout { bes'8 } \tag #'midi { s8 } }
  >>
  \oneVoice r16. bes'32\noBeam\((( c''32[) ges'32 c'32 c''32(] |

  % m.11
  <<
    { \voiceOne des''32[) bes'32 f'32]\) r32 }
    \new Voice { \voiceTwo \tag #'layout { des''8 } \tag #'midi { s8 } }
  >>
  \oneVoice r16. f''32\noBeam\((( aes''32[) d''!32 aes'32 aes''32(] |

  % m.12
  a''!32[) des''!32 a'!32]\) r32 r16. f''32\noBeam\((( aes''!32[) d''!32 aes'!32 aes''32(] |

  % m.13
  g''!32[) des''!32 g'!32]\) r32 r16. ees''32\noBeam\((( ges''!32[) c''32 ges'!32 ges''32(] |

  % m.14
  f''32[) a'!32 f'32 des''32(] c''32[) a'!32 f'32]\) r32 r16. e''!32\noBeam\(( |

  % m.15
  f''32[) aes'32 f'32 c''32(] bes'32[) aes'32 f'32]\) r32 r16. c''32\noBeam\( |

  % m.16
  <<
    {
      \voiceTwo
      des''32[ g'!32 e'!32 \lhS c'32] \rhS bes'32[ g'!32 des'32 \lhS c'32] \rhS g'!32[ e'!32 bes32 \lhS c'32\)] \rhS
    }
    \new Voice { \voiceOne \tag #'layout { des''8[ bes'8 g'!8] } \tag #'midi { s4. } }
  >> \oneVoice |

  % m.17
  <<
    {
      \voiceOne
      \tag #'layout { bes'8.[\( aes'32 aes''32] }
      \tag #'midi { s8. aes'32 aes''32 }
      fes''32[ bes'32 fes'32 fes''32(]
    }
    \new Voice {
      \voiceTwo
      bes'32[( aes'32 c'32 \lhS f32] c32[ aes,32 f,32 c,32] aes,,32[ aes,32)] r16 \rhS
    }
  >> \oneVoice |

  % m.18
  ees''32[) ces''32 ees'32 des''32(] ces''32[) bes'32 ees'32]\) r32 r16. eeses''32\noBeam\(( |

  % m.19
  des''32[) ges'32 ees'32 c''!32(] ces''!32[) ges'32 eeses'32]\) r32 r16. des''32\noBeam\( |

  % m.20
  <<
    {
      \voiceTwo
      ces''32[ aes'32 eeses'32 \lhS ges,,32] \rhS beses'32[ ges'32 des'32 \lhS ges,,32] \rhS aes'32[ f'32 ces'32 \lhS ges,,32\)] \rhS
    }
    \new Voice { \voiceOne \tag #'layout { ces''8[ beses'8 aes'8] } \tag #'midi { s4. } }
  >> \oneVoice |

  % m.21-22
  <<
    {
      \voiceTwo
      \set tieWaitForNote = ##t
      ges'32~[( eeses'32~ beses32~ \lhS ges32 eeses32 beses,32 ges,32 eeses,32 beses,,32 ges,,32 beses,,32 eeses,32)] \rhS |
      \oneVoice <beses eeses' ges'>8.
      \unset tieWaitForNote
    }
    \new Voice {
      \voiceOne
      \tag #'layout { ges'8*1/4\noBeam( eeses'16*1/2\noBeam beses32\noBeam <beses ges'>4*9/8) | s8. }
      \tag #'midi { s4. | s8. }
    }
    \new Voice {
      \voiceThree
      \tag #'layout { s32*3 eeses'8*5/4[ eeses'8] | s8. }
      \tag #'midi { s4. | s8. }
    }
  >>
  \oneVoice <aes c'! f'>16[( <ges c' ees'!>16) <ges c' ees'>16(] |

  % m.23
  <f des'>8.) <f' des''>16[( <ges' c'' ees''>16) <ges' c'' ees''>16(] |

  % m.24
  <f' f'' aes''>8.\arpeggio) <des'' f''>16[( <ges' ges'' bes''>16\arpeggio) <c'' ees''>16(] |

  % m.25
  <f' f'' aes''>8.\arpeggio) <des' des'' f''>16\arpeggio[( <aes' c''>16) <bes bes' des''>16\arpeggio(] |

  % m.26
  <<
    { \voiceOne <ges' bes'>8.[ <f' aes'>16)] <f' aes'>8( }
    \new Voice { \voiceTwo s4 r16 bes16 }
  >> \oneVoice |

  % m.27
  <<
    { \voiceOne <ges' bes'>8[ <f' aes'>8 <f' aes'>8] }
    \new Voice { \voiceTwo ces'16[ bes16 a!16 bes16 b!16 c'!16] }
  >> \oneVoice |

  % m.28
  <<
    { \voiceOne aes'8[ ges'8 ges'8] }
    \new Voice { \voiceTwo <bes ges'>16[ ees'16 <bes des'>16 ees'16 <aes des'>16 c'16] }
  >> \oneVoice |

  % m.29
  \clef bass
  <<
    { \voiceOne f'8[ <des' ees'>8 e'!8] }
    \new Voice { \voiceTwo <f a!>16[ bes16 ees16 c'16 <e! c'>16 c'16] }
  >> \oneVoice |

  % m.30
  <<
    { \voiceOne f'8.) }
    \new Voice { \voiceTwo <f c'>8[( a!16)] }
  >>
  \oneVoice <aes! c' f'>16[( <ges c' ees'>16) <ges c' ees'>16(] |

  % m.31
  <f des'>8.) \clef treble <f' des''>16[( <ges' c'' ees''>16) <ges' c'' ees''>16(] |

  % m.32
  <f' f'' aes''>8.\arpeggio) <des'' f''>16[( <ges' ges'' bes''>16\arpeggio) <ces'' ees''>16(] |

  % m.33
  <f' f'' aes''>8.\arpeggio) <des' des'' f''>16\arpeggio[( <aes' ces''>16) <bes bes' des''>16\arpeggio(] |

  % m.34
  <<
    { \voiceOne <f' a'!>8.[ <ges' bes'>16)] <ges' bes'>8( }
    \new Voice { \voiceTwo s4 r16 des'16 }
  >> \oneVoice |

  % m.35
  <<
    { \voiceOne <ges' a'!>8[ <ges' bes'>8 <ges' bes'>8] }
    \new Voice { \voiceTwo eeses'16[ des'16 c'!16 des'16 eeses'16 des'16] }
  >> \oneVoice |

  % m.36
  <<
    { \voiceOne <aes' ces''>8[ <ges' bes'>8 a'!8] }
    \new Voice { \voiceTwo ees'!16[ des'16 c'!16 des'16 <a! ees'>16 des'16] }
  >> \oneVoice |

  % m.37
  <<
    { \voiceOne bes'8 aes'!4 }
    \new Voice { \voiceTwo <bes f'>16[ ees'16 <aes ces'>16 ces'16 bes16 ces'16] }
  >> \oneVoice |

  % m.38
  <<
    { \voiceOne <bes ges'>8..) }
    \new Voice { \voiceTwo f'8[( ees'16.)] }
  >>
  \oneVoice <ees' des''>32-.\noBeam( <c' c''>16-.[ r32 <c' c''>32-.]) |

  % m.39
  <bes bes'>8[( ees'8)] r16. f''32\noBeam\(( |

  % m.40
  fes''32[) des''32 fes'32 fes''32(] ees''32[) des''32 ees'32]\) r32 r16. aes''32\noBeam\(( |

  % m.41
  ges''!32[) des''32 ges'!32 ges''32(] f''32[) ees''32 f'32]\) r32 r16. bes''32\noBeam\(( |

  % m.42
  aes''32[) f''32 bes'32]\) r32 r32 bes''!32[( aes''32 f''32] bes'16) r32 bes''32\noBeam\(( |

  % m.43
  aes''32[) f''32 ces''32]\) r32 r16. s8 s32 |

  % m.44
  s4. |

  % m.45
  g''!32[( d''!32 bes'32)] s32 s4 |

  % m.46
  s4 s32*3 <e''!~ g''!~ bes''~ des'''>32\noBeam( |

  % m.47
  <<
    {
      \voiceOne
      <e''! g''! bes'' c'''>16) r16 r16 <ees'!~ ges'!~ bes'!~ des''>16[(-> <ees'! ges'! bes'! c''>16)] r16
    }
    \new Voice {
      \voiceTwo
      r16 <b! e'!~ g'!~>16[( <c' e'! g'!>16)] s8.
    }
  >> \oneVoice |

  % m.48
  r16 \clef bass <ges~ a!~ c'~ f'>16( <ges a! c' ees'>4) \clef treble |

  % m.49
  r16 des'''32[( ees''32 c'''32 f''32 bes''32 c''32 a''!32 ees''32 aes''!32 a'!32] |

  % m.50
  ges''32[ c''32 f''32 ges'32] ees''32[ a'!32)] r16 r16 des''32[( ees'32] |

  % m.51
  c''32[ ges'32)] r16 r16 des''32[\( f'32] ces''32[ aes'!32 ces'32 ces''32(] |

  % m.52
  bes'32[) aes'32 bes32]\) r32 r16. bes'32\noBeam\((( ces''32[) aes'32 ces'32 ces''32(] |

  % m.53
  des''32[) aes'32 f'32]\) r32 r16. f''32\noBeam\((( aes''32[) d''!32 aes'32 aes''32(] |

  % m.54
  ges''32[) des''32 ges'32]\) r32 r16. ees''!32\noBeam\((( ges''32[) c''!32 ges'32 ges''32(] |

  % m.55
  f''32[) des''32 f'32]\) r32 r16. c''32\noBeam\((( f''32[) bes'32 f'32 f''32(] |

  % m.56
  ees''32[) bes'32 ees'32 des''32(] c''32[) aes'32 c'32]\) r32 r16. f''32\noBeam\(( |

  % m.57
  ees''32[) g'!32 ees'32 des''32(] c''32[) aes'32 ees'32]\) r32 r16. ges''32\noBeam\(( |

  % m.58
  <<
    {
      \voiceTwo
      f''32[) c''32 a'!32] f'32\noBeam e''!32[ c''32 a'!32] f'32\noBeam ees''!32[ c''32 a'!32] f'32\noBeam\)
    }
    \new Voice { \voiceOne \tag #'layout { f''8[ e''!8 ees''!8] } \tag #'midi { s4. } }
  >> \oneVoice |

  % m.59-60
  <<
    {
      \voiceTwo
      \set tieWaitForNote = ##t
      des''32~[->( a'!32~ ges'32~ des'32 \lhS a!32 ges32 ees32 a,!32 ges,32 ees,32 a,,!32 ges,,32)] \rhS |
      <ges' a'! des''>8 s8
      \unset tieWaitForNote
    }
    \new Voice {
      \voiceOne
      \tag #'layout { des''4.( | r32) c'''32[( ces'''32 beses''32 aes''!32 ges''32 ees''32 des''32)] }
      \tag #'midi { s4. | r32 c'''32[( ces'''32 beses''32 aes''!32 ges''32 ees''32 des''32)] }
    }
    \new Voice {
      \voiceThree
      \tag #'layout { s32 a'!4*11/8 | s4 }
      \tag #'midi { s4. | s4 }
    }
    \new Voice {
      \voiceFour
      \tag #'layout { s16 ges'4*5/4 | s4 }
      \tag #'midi { s4. | s4 }
    }
  >>
  % m.60 beat 3
  \oneVoice c''!32[\( ges'32 c'32 c''32(] |

  % m.61
  bes'32[) f'32 bes32]\) r32 r16. bes'32\noBeam\((( des''32[) ges'32 bes32 des''32(] |

  % m.62
  ges''32[) ces''32 ges'32]\) r32 r16. ees''32\noBeam\((( des''32[) aeses'32 bes32 des''32(] |

  % m.63
  ces''32[) ges'32 ces'32]\) r32 r16. des''32\noBeam\((( <c''! ees''>32[) aes'32 c'!32 ees''32(] |

  % m.64
  aes''32[) ees''32 bes'32]\) r32 r16. ees''32\noBeam\((( aes''32[) ees''32 aes'32 aes''32(] |

  % m.65
  c'''32[) g''!32 ees''32]\) r32 r16. des''32\noBeam\((( ges''!32[) c''!32 ges'32 ges''32(] |

  % m.66
  ces'''32[) ges''32 ces''32]\) r32 r16. b'!32\noBeam\((( e''!32[) gis'32 e'!32 e''!32]\) |

  % m.67-68
  <<
    {
      \voiceTwo
      a''!32[ dis''32 b'!32 \lhS b!32] \rhS fis''32[ dis''32 b'!32 \lhS b,!32] \rhS dis''32[ b'!32 fis'32 \lhS b,,!32] \rhS |
      b'!32[ fis'32 b!32 \lhS b,!32] \rhS ais'32[ fis'32 b!32 \lhS b,,!32] \rhS gis'32[ fis'32 b!32 \lhS b,!32] \rhS
    }
    \new Voice {
      \voiceOne
      \tag #'layout { a''!8[( fis''8 dis''8] | b'!8[ ais'8 gis'8)] }
      \tag #'midi { s4. | s4. }
    }
  >> \oneVoice |

  % m.69
  \grace { <a! ees'! f'!>8 }
  <<
    {
      \voiceTwo
      ees'''32[ a''!32 ees''32 \lhS <c' f'>32] \rhS a''!32[ ees''32 a'!32 \lhS <f c'>32] \rhS ees''32[ a'!32 ees'32 \lhS <c f>32] \rhS
    }
    \new Voice { \voiceOne \tag #'layout { ees'''8[( a''!8 ees''8)] } \tag #'midi { s4. } }
  >> \oneVoice |

  % m.70-71
  <<
    {
      \voiceTwo
      a'!32[ ees'32 a!32 \lhS <f, c>32] \rhS aes'!32[ ees'32 a!32 \lhS f,,32] \rhS ges'!32[ ees'32 a!32 \lhS <f, c>32] \rhS |
      f'32[ c'32 a!32 \lhS f,,32] \rhS e'!32[ c'32 a!32 \lhS <f, c>32] \rhS
      \set tieWaitForNote = ##t
      \tuplet 3/2 { ees'!16~[ c'16~ a!16~] }
    }
    \new Voice {
      \voiceOne
      \tag #'layout { a'!8[( aes'!8 ges'!8] | f'8[ e'!8 ees'!8)] }
      \tag #'midi { s4. | s4. }
    }
  >> \oneVoice |

  % m.72-76 (Più Adagio)
  <a! c' ees'>8.
  \unset tieWaitForNote
  <g! bes d'!>16[( <f a! c'>16) <f a! c'>16(] |

  % m.73-76
  <<
    {
      \voiceTwo
      <f bes>4.) |
      s8. <aes ces'~ fes'>16[( <beses ces' ees'>16) <beses ces' ees'>16(] |
      <aes des'>4.) |
      s4 <c' aes'!>8
    }
    \new Voice {
      \voiceOne
      r8. e''!16[( f''16 d''!16] |
      bes'16[ f'16 d'!16)] s8. |
      r8. g''!16[( aes''16 f''16] |
      des''16[ bes'16 ges'16)] c''16[( bes'16) bes'16~]
    }
  >> \oneVoice |

  % m.77
  <<
    { \voiceOne bes'8.[\( bes'16( b'!16) b'!16(] }
    \new Voice { \voiceTwo <bes f'>4 <b! f'>8 }
  >> \oneVoice |

  % m.78
  <<
    { \voiceOne c''8.[) c''16( ces''16) ces''16(] }
    \new Voice { \voiceTwo <c' e'!>4 <bes ees'!>8 }
  >> \oneVoice |

  % m.79
  <<
    { \voiceOne aes'8.[) aes'16( a'!16) a'!16(] }
    \new Voice { \voiceTwo <aes f'>4 <a! f'>8 }
  >> \oneVoice |

  % m.80
  <<
    { \voiceOne bes'8.[) c'16( ees'!16) des'16(] }
    \new Voice { \voiceTwo <c' e'!>4 c'8 }
  >> \oneVoice \clef bass |

  % m.81
  <f bes c' f'>8.) f16[( c'16) c'16] |

  % m.82
  <ges a! f'>8[ <f a! ees'>8 <f bes des'>8~] |

  % m.83
  <f bes des'>4 bes8\) \clef treble |

  % m.84
  s4. |

  % m.85
  <bes'' bes'''>4.\fermata |
}

leftHand = {
  \clef bass
  \mergeDifferentlyHeadedOn
  \mergeDifferentlyDottedOn

  % m.0 (pickup = 5/32)
  r32 ees,16\sustainOn r16 |

  % m.1
  des,16\sustainOn r32 e!32\noBeam( f32[ bes32 f'32)] r32 ees,16\sustainOn r16 |

  % m.2
  des,16\sustainOn r32 a!32\noBeam( \once \override Beam.positions = #'(4 . 5.5) \stemUp bes32[ \rhS \stemDown f'32 bes'32)] \stemNeutral \lhS r32\sustainOff bes,,16\sustainOn r16 |

  % m.3
  ees,16\sustainOn r32 a!32\noBeam( \once \override Beam.positions = #'(4 . 5.5) \stemUp bes32[ \rhS \stemDown des'32 bes'32)] \stemNeutral \lhS r32\sustainOff aes,,!16\sustainOn r16 |

  % m.4
  des,16\sustainOn r32 g!32\noBeam( \once \override Beam.positions = #'(4 . 5.5) \stemUp aes!32[ c'32 \rhS \stemDown aes'32)] \stemNeutral \lhS r32\sustainOff ges,,!16\sustainOn r16 |

  % m.5
  c,16\sustainOn r16 ees,16\sustainOn r32 f32\noBeam( \once \override Beam.positions = #'(3.5 . 5) \stemUp ges32[ bes32 \rhS \stemDown ges'32)] \stemNeutral \lhS r32\sustainOff |

  % m.6
  aes,,16\sustainOn r16 aes,16 r32 e!32\noBeam( \once \override Beam.positions = #'(3.5 . 5) \stemUp f32[ a!32 \rhS \stemDown f'32)] \stemNeutral \lhS r32\sustainOff |

  % m.7
  s4\sustainOn s8\sustainOn |

  % m.8
  s4.\sustainOn |

  % m.9
  ees,,32[( ees,32 ges,32 a,!32 ees32 ges32 a!32)] r32\sustainOff ees,16\sustainOn r16 |

  % m.10
  des,16\sustainOn r32 e!32\noBeam( \once \override Beam.positions = #'(3.5 . 5) \stemUp f32[ bes32 \rhS \stemDown f'32)] \stemNeutral \lhS r32\sustainOff ees,!16\sustainOn r16 |

  % m.11
  des,16\sustainOn r32 a!32\noBeam( \once \override Beam.positions = #'(4 . 5.5) \stemUp bes32[ \rhS \stemDown f'32 bes'32)] \stemNeutral \lhS r32\sustainOff bes,,16\sustainOn r16 |

  % m.12
  f,16\sustainOn r32 a!32\noBeam( \once \override Beam.positions = #'(4.5 . 6) \stemUp c'32[ \rhS \stemDown f'32 c''32)] \stemNeutral \lhS r32\sustainOff aes,,!16\sustainOn r16 |

  % m.13
  ees,16\sustainOn r32 a!32\noBeam( \once \override Beam.positions = #'(4 . 5.5) \stemUp bes32[ \rhS \stemDown des'!32 bes'32)] \stemNeutral \lhS r32\sustainOff aes,,!16\sustainOn r16 |

  % m.14
  des,16\sustainOn r16 f16 r32 a!32\noBeam( \once \override Beam.positions = #'(4 . 5.5) \stemUp bes32[ b!32 \rhS \stemDown bes'32)] \stemNeutral \lhS r32\sustainOff |

  % m.15
  bes,,16\sustainOn r16 des16 r32 e!32\noBeam( \once \override Beam.positions = #'(3.5 . 5) \stemUp f32[ aes32 \rhS \stemDown f'32)] \stemNeutral \lhS r32\sustainOff |

  % m.16
  s4\sustainOn s8\sustainOn |

  % m.17
  s4\sustainOn s8\sustainOff\sustainOn |

  % m.18
  ees,16\sustainOn r16 ees16 r32 a!32\noBeam( \once \override Beam.positions = #'(4.5 . 6) \stemUp bes32[ ces'32 \rhS \stemDown bes'32)] \stemNeutral \lhS r32\sustainOff |

  % m.19
  ees,16\sustainOn r16 ees16 r32 g!32\noBeam( aes32[ bes32 f'32)] r32\sustainOff |

  % m.20
  s8\sustainOn s8\sustainOn s8\sustainOn |

  % m.21
  s4\sustainOn s8\sustainOn |

  % m.22
  \tuplet 3/2 { ges,16[( beses,16 eeses16] } ges16) aes,,8[\sustainOff des,16~] |

  % m.23
  <<
    { \voiceOne \tag #'layout { des,8.[( aes8.~] } \tag #'midi { s8. aes8.~ } }
    \new Voice { \voiceTwo des,16[ a,!16 bes,8. f16~] }
  >> \oneVoice |

  % m.24
  <<
    { \voiceOne aes16[ c'16] des'8) aes8~ }
    \new Voice { \voiceTwo f4 f8~ }
  >> \oneVoice |

  % m.25
  <<
    { \voiceOne aes16[( g!16] aes8) <des ges>8 }
    \new Voice { \voiceTwo f4 s8 }
  >> \oneVoice |

  % m.26
  ees,16[(\sustainOn bes,16 ees16 bes16)]\sustainOff r16\sustainOn bes,16( |

  % m.27
  <<
    { \voiceTwo e,!8[\sustainOff e,!8 e,!8] }
    \new Voice { \voiceOne ces16[ bes,16 a,!16 bes,16 b,!16 c!16] }
  >> \oneVoice |

  % m.28
  <<
    { \voiceTwo f,8[ f,8 ees,8] }
    \new Voice { \voiceOne f16[ ees16 des16 ees16 des16 c16] }
  >> \oneVoice |

  % m.29
  <<
    { \voiceTwo ges,8[ ges,8 ges,8] }
    \new Voice { \voiceOne a,!16[ bes,16 des16 c16 bes,16 c16~] }
  >> \oneVoice |

  % m.30
  <f, c>8.) aes,,!8[( des,16~] |

  % m.31
  <<
    { \voiceOne \tag #'layout { des,8.[ aes8.~] } \tag #'midi { s8. aes8.~ } }
    \new Voice { \voiceTwo des,16[ a,!16 bes,8. f16~] }
  >> \oneVoice |

  % m.32
  <<
    {
      \voiceOne
      \tag #'layout { aes16[ bes16] ces'4~ }
      \tag #'midi { s16 bes16 ces'4~ }
    }
    \new Voice { \voiceThree aes4.~ }
    \new Voice { \voiceTwo f4 f8~ }
  >> \oneVoice |

  % m.33
  <<
    {
      \voiceOne
      \tag #'layout { <aes ces'>16[ bes16] ces'8[ aes8)] }
      \tag #'midi { ces'16[ bes16 ces'8 aes8] }
    }
    \new Voice { \voiceTwo f4 f8 }
    \new Voice {
      \voiceThree
      \tag #'layout { s4. }
      \tag #'midi { aes4 s8 }
    }
  >> \oneVoice |

  % m.34
  ges,16[(\sustainOn des16 ges16 des'16)]\sustainOff r16\sustainOn des16( |

  % m.35
  <<
    { \voiceTwo ges,8[\sustainOff ges,8 ges,8] }
    \new Voice { \voiceOne eeses16[ des16 c!16 des16 eeses16 des16] }
  >> \oneVoice |

  % m.36
  <<
    { \voiceTwo ges,8[ aes,8 c8] }
    \new Voice { \voiceOne ees!16[ des16 c!16 des16 ees16 des16~] }
  >> \oneVoice |

  % m.37
  <<
    { \voiceTwo bes,8 bes,4 }
    \new Voice { \voiceOne des16[ f16 ees16 des16 c16 bes,16~] }
  >> \oneVoice |

  % m.38
  <ees, bes,>8..) ees32-.\noBeam( c16-.[ r32 c32-.]) |

  % m.39
  bes,16.\sustainOn e,!32\noBeam\((( f,32[\sustainOn) a,!32 f32 f,32(] ges,32[\sustainOn) bes,32 ges32]\) r32 |

  % m.40
  r16. ges32\noBeam\((( g!32[\sustainOn) bes32 g'!32 g!32(] aes32[\sustainOn) c'32 aes'32]\) r32 |

  % m.41
  r16. aes,32\noBeam\((( a,!32[\sustainOn) des32 a!32 a,!32(] bes,32[\sustainOn) e!32 bes32]\) r32 \clef treble |

  % m.42
  r32 bes32[( b!32\sustainOn d'!32] g'!32[ b!32 c'32\sustainOn f'32] aes'32[ c'32 des'!32\sustainOn f'32)] |

  % m.43
  <<
    {
      \voiceOne
      ces''16 r32 aes'32\noBeam[( f'32 des'32 ces'32] \clef bass bes32\noBeam[ aes32 f32 ces32] d,!32\noBeam\sustainOff)
    }
    \new Voice {
      \voiceTwo
      \tag #'layout { s8. s32 r32 r16. s32 }
      \tag #'midi { s4. }
    }
  >> \oneVoice |

  % m.44
  ees,32[(\sustainOn bes,32 des!32 d!32] ees32\noBeam_\markup { \italic "m.d." } aes32[ ces'32] \rhS c'!32\noBeam_\markup { \italic "m.s. dim." } des'32[ bes'32 des''!32] aes''32\noBeam) \lhS |

  % m.45
  s16.\sustainOff\sustainOn \clef treble bes'32\noBeam[( g'!32 d'!32 bes32] \clef bass bes32\noBeam[ g!32 d!32 bes,32] d,!32~\noBeam\sustainOff) |

  % m.46
  <<
    {
      \voiceOne
      d,!32[(\sustainOn g,!32 bes,32] b,!32\noBeam c32[ g!32 bes!32] b!32\noBeam \stemDown c'32[\sustainOff\sustainOn \rhS g'!32 bes'!32] \stemNeutral \lhS s32)
    }
    \new Voice {
      \voiceTwo
      \tag #'layout { s32*3 r32 r16. s32 s8 }
      \tag #'midi { s4. }
    }
  >> \oneVoice |

  % m.47
  s8.\sustainOff r16 r16 <a,! ees!~ ges!~>16( |

  % m.48
  <c ees ges>16) r16 r16 e,,!16[( f,,16.\sustainOn f,32] |

  % m.49
  a,!32[ c32 ees32 ges32] a!32[ c'32 ges'32 ees'32] ges32[ a!32 ees'32 c'32] |

  % m.50
  ees32[ ges32 c'32 a!32 c32 ees32 a!32 ges32 ees32 c32 a,!32 ges,32)]\sustainOff |

  % m.51
  ees,32[(\sustainOn a,!32 f32)] r32 r16 ees,32[(\sustainOn aes,!32] f16) r16 |

  % m.52
  d,!16\sustainOn r32 e!32\noBeam( f32[ aes32 f'32)] r32\sustainOff ees,!16\sustainOn r16 |

  % m.53
  d,!16\sustainOn r32 a!32\noBeam( \once \override Beam.positions = #'(4 . 5.5) \stemUp bes32[ \rhS \stemDown f'32 bes'32)] \stemNeutral \lhS r32\sustainOff bes,,16\sustainOn r16 |

  % m.54
  ees,16\sustainOn r32 a!32\noBeam( \once \override Beam.positions = #'(4 . 5.5) \stemUp bes32[ \rhS \stemDown des'!32 bes'32)] \stemNeutral \lhS r32\sustainOff aes,,!16\sustainOn r16 |

  % m.55
  des,16\sustainOn r32 g!32\noBeam( \once \override Beam.positions = #'(4 . 5.5) \stemUp aes!32[ c'32 \rhS \stemDown aes'32)] \stemNeutral \lhS r32\sustainOff ges,,!16\sustainOn r16 |

  % m.56
  c,16\sustainOn r16 ees,16\sustainOn r32 f32\noBeam( \once \override Beam.positions = #'(3.5 . 5) \stemUp ges32[ bes32 \rhS \stemDown ges'32)] \stemNeutral \lhS r32\sustainOff |

  % m.57
  aes,,16\sustainOn r16 aes,16\sustainOn r32 e!32\noBeam( \once \override Beam.positions = #'(3.5 . 5) \stemUp f32[ a!32 \rhS \stemDown f'32)] \stemNeutral \lhS r32\sustainOff |

  % m.58
  s4\sustainOn s8\sustainOn |

  % m.59
  s4.\sustainOn |

  % m.60
  ees,,32[(\sustainOff\sustainOn ees,32 ges,32 a,!32 ees32 ges32 a!32)] s32\sustainOff ees,16\sustainOn r16 |

  % m.61
  des,16\sustainOn r32 e!32\noBeam( f32[ bes32 f'32)] r32\sustainOff fes,16\sustainOn r16 |

  % m.62
  ees,16\sustainOn r32 f32\noBeam( ges32[ ces'32 ges'32)] r32\sustainOff fes,16\sustainOn r16 |

  % m.63
  ees,16\sustainOn r32 f!32\noBeam( ges32[ ces'32 ges'32)] r32\sustainOff f,16\sustainOn r16 |

  % m.64
  g,!16\sustainOn r32 a!32\noBeam( bes32[ ees'32 aes'32)] r32\sustainOff ges,!16\sustainOn r16 |

  % m.65
  f,16\sustainOn r32 a!32\noBeam( bes32[ ees'32 bes'32)] r32\sustainOff eeses,16\sustainOn r16 |

  % m.66
  des,16\sustainOn r32 g!32\noBeam( aes32[ ces'32 aes'32)] r32\sustainOff b,,!16\sustainOn r16 |

  % m.67
  b,,!16\sustainOn r32 s32 s4 |

  % m.68
  s4 s8\sustainOff |

  % m.69
  \grace { s8 }
  <c,! f,! c!>16\sustainOn r32 s32 s4 |

  % m.70
  s8\sustainOff\sustainOn s8\sustainOff\sustainOn s8\sustainOff\sustainOn |

  % m.71
  s8\sustainOff\sustainOn s8\sustainOff\sustainOn s8 |

  % m.72-76 (Più Adagio)
  <<
    {
      \voiceTwo
      f,,8. f,8[\sustainOff f,16~] |
      f,16[( e,!16)] f,4~\sustainOn |
      f,8.[ f,8\sustainOff f,16~] |
      f,16[( e,!16)] f,4~\sustainOn |
      f,8.[ f,8_\markup { \italic "ten." }\sustainOff f,16~]
    }
    \new Voice {
      \voiceOne
      s8.
      \tag #'layout { f,16[( ees16) ees16(] }
      \tag #'midi { s16 ees16 ees16 } |
      d!4.~) |
      d!8.
      \tag #'layout { f,16[( ges16) ges16(] }
      \tag #'midi { s16 ges16 ges16 } |
      f4.~) |
      f8.
      \tag #'layout { f,16[( <f a!>8)] }
      \tag #'midi { s16 <f a!>8 }
    }
  >> \oneVoice |

  % m.77
  <<
    { \voiceTwo f,16[( e,!16)] f,4~ }
    \new Voice { \voiceOne <d! f>4 <des! f>8 }
  >> \oneVoice |

  % m.78
  <<
    { \voiceTwo f,16[( e,!16)] f,4~ }
    \new Voice { \voiceOne <c a!>4 <c a!>8 }
  >> \oneVoice |

  % m.79
  <<
    { \voiceTwo f,16[( e,!16)] f,4~ }
    \new Voice { \voiceOne <des! f>4 <ces f>8 }
  >> \oneVoice |

  % m.80
  <<
    { \voiceTwo f,16[( e,!16)] f,4~ }
    \new Voice { \voiceOne <bes, f>4 <bes, f>8 }
  >> \oneVoice |

  % m.81
  <<
    { \voiceTwo f,16[( e,!16)] f,4 }
    \new Voice { \voiceOne des4. }
  >> \oneVoice |

  % m.82
  f,,4~ f,,16 r16 |

  % m.83
  bes,,,16[(\sustainOn bes,,16) f,16-.( bes,16-. des16-.\sustainOn f16-.] |

  % m.84
  <<
    { \voiceOne bes16[) \rhS des'16-.( f'16-. bes'16-. des''16-. <f'' f'''>16-.)] \lhS }
    \new Voice { \voiceTwo <bes, des>4 bes,,8 }
  >> \oneVoice |

  % m.85
  <bes,, f, des>4.\fermata |
}

dynamics = {
  % m.0
  s32*5 |
  % m.1-6
  s4.*6 |
  % m.7
  s32\< s8. s8 s32\! |
  % m.8
  s16 s16\> s8 s16 s16\! |
  % m.9
  s8..\pp s32\p_\markup { \italic "sempre legatiss." } s8 |
  % m.10
  s4. |
  % m.11
  s8. s8._\markup { \italic "espressivo" } |
  % m.12-14
  s4.*3 |
  % m.15
  s4._\markup { \italic "dim." } |
  % m.16
  s4. |
  % m.17
  s16 s16\< s8\> s16 s16\! |
  % m.18
  s4. |
  % m.19
  s4._\markup { \italic "dim." } |
  % m.20
  s4. |
  % m.21
  s8 s4^\markup { \italic "rit.  -  -  -  -  -" }\> |
  % m.22
  s8.\! s8.\p |
  % m.23
  s4. |
  % m.24
  s8. s16\< s16\> s16\! |
  % m.25
  s4. |
  % m.26
  s4 s8_\markup { \italic "legato" } |
  % m.27
  s4._\markup { \italic "espress. e sosten." } |
  % m.28
  s16\< s4 s16\! |
  % m.29
  s16\> s4^\markup { \italic "rit.  -  -  -  -" } s16 |
  % m.30
  s8.\! s8.\p_\markup { \italic "dolce" } |
  % m.31
  s4. |
  % m.32
  s8 s16\< s16\> s16 s16\! |
  % m.33-34
  s4.*2 |
  % m.35
  s4_\markup { \italic "espress. e sostenuto" } s8\< |
  % m.36
  s4 s8\! |
  % m.37
  s8\f s4^\markup { \italic "rit.  -  -  -  -" }\> |
  % m.38
  s8..\! s32\p_\markup { \italic "dolce" } s8 |
  % m.39-41
  s4.*3 |
  % m.42
  s16\< s4 s16\! |
  % m.43
  s4.\p |
  % m.44-45
  s4.*2 |
  % m.46
  s4 s8\< |
  % m.47
  s16\! s8 s16\> s16\! s16 |
  % m.48
  s16 s16\pp s4 |
  % m.49
  s4_\markup { \italic "delicatiss." } s8\< |
  % m.50
  s8. s8.\> |
  % m.51
  s8\! s8._\markup { \italic "dolce" } s16\p |
  % m.52-57
  s4.*6 |
  % m.58
  s32\< s8. s8 s32\! |
  % m.59
  s16 s16\> s8 s16 s16\! |
  % m.60
  s4\pp s8\p |
  % m.61
  s8. s8._\markup { \italic "cresc." } |
  % m.62
  s4. |
  % m.63
  s8. s8.\< |
  % m.64
  s8.\! s8._\markup { \italic "sempre cresc." } |
  % m.65-66
  s4.*2 |
  % m.67
  s4.\f |
  % m.68
  s4. |
  % m.69
  \grace { s8 }
  s4.\rf |
  % m.70
  s4 s8\> |
  % m.71
  s4^\markup { \italic "rit.  -  -  -  -  -  -" } s8\! |
  % m.72
  s8.\p s16\> s16 s16\! |
  % m.73
  s8. s8._\markup { \italic "dolce" } |
  % m.74
  s8. s16\rf\> s16 s16\! |
  % m.75
  s4.\p |
  % m.76
  s8. s8.\f_\markup { \italic "legato" } |
  % m.77
  s4._\markup { \italic "espress." } |
  % m.78
  s8. s8._\markup { \italic "dim." } |
  % m.79
  s4. |
  % m.80
  s4._\markup { \italic "molto ritardando  -" } |
  % m.81
  s4.\> |
  % m.82
  s4 s8\! |
  % m.83
  s4.\p |
  % m.84
  s16 s16\> s8 s16 s16\! |
  % m.85
  s4.\pp |
}

\score {
  \removeWithTag #'midi
  \new PianoStaff <<
    \new Staff = "right" << \global \rightHand >>
    \new Dynamics \dynamics
    \new Staff = "left" << \global \leftHand >>
  >>
  \layout { }
}

\score {
  \unfoldRepeats
  \removeWithTag #'layout
  \new PianoStaff <<
    \new Staff = "right" << \global \midiTempo \rightHand >>
    \new Dynamics \dynamics
    \new Staff = "left" << \global \leftHand >>
  >>
  \midi { }
}
