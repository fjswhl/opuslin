\version "2.26.0"

\header {
  title = "Three Preludes — Prelude I"
  composer = "George Gershwin (1898-1937)"
  tagline = ##f
}

rh = {
  \clef treble
  \key bes \major
  \time 2/4
  \tempo "Allegro ben ritmato e deciso" 4 = 100

  % Bars 1-2 (p06 sys 1)
  cis''16->\f_\markup { \italic "con licenzia" }( d''16) f'8 bes'16 bes'8.\fermata |
  cis''16->( d''16) f'8 aes'16 aes'8.\fermata \bar "||" |

  % Bars 3-6 (p06 sys 1-2, vamp on bass staff)
  \change Staff = "lh" \voiceOne
  r8.^\ff^\markup { \italic "a tempo" } <g bes d' g'>16-> r8 <g bes d' g'>8-> |
  r8. <g bes d' g'>16-> r8 <g bes d' g'>8-> |
  r8. <g bes d' g'>16-> r8 <g bes d' g'>8-> |
  r8. <g bes d' g'>16-> r8 <g bes d' g'>8-> \bar "||" |

  % Bars 7-8 (p06 sys 2)
  \change Staff = "rh" \oneVoice
  cis'''16->\f( d'''16) f''8 bes''16 bes''8.-> |
  cis'''16->( d'''16) f''8 aes''16 aes''8.-> |

  % Bars 9-11 (p06 sys 3)
  f''16( g''16 cis''8--) d''16( f''16 g'8--) |
  ges'16( a'!16 c'16 d'16) ees'16 ees'8. |
  f'32( ees'32 d'32 c'32 d'8--) ees'32( d'32 c'32 bes32 c'8--) |

  % Bars 12-14 (p06 sys 4)
  d'32( c'32 bes32 a32 bes8--) cis'32( b32 a!32 g32 a8--) |
  \clef bass
  c'!32( bes32 aes32 g32 aes8->~) aes4~ |
  aes2_\markup { \italic "decresc." } \clef treble |

  % Bars 15-18 (p07 sys 1)
  R2 |
  <<
    { aes16->\pp( des'16) des'16 des'16 des'16 des'16 des'16 des'16 }
    \\
    { aes2 }
  >> |
  <<
    { des'16( ees'!16) ees'16 ees'16 ees'16( f'16) f'8-- ->~ }
    \\
    { aes2~_\markup { \italic "cresc." } }
  >> |
  <<
    { f'2~ }
    \\
    { aes2~ }
  >> |

  % Bars 19-21 (p07 sys 2)
  <<
    { f'2 }
    \\
    { aes2\f }
  >> |
  \tuplet 3/2 { aes16\p( d'16 g'16) } \tuplet 3/2 { ces'16\<( f'16 bes'16) }
  \tuplet 3/2 { d'16( gis'16 cis''16) } \tuplet 3/2 { f'!16( b'16 e''16)\! } |
  <<
    {
      \voiceOne
      d''8.->\mf\>( c''16~) c''4~ |
      c''4\! r8 \oneVoice d'32( c'32 bes32 a32 |
    }
    \new Voice {
      \voiceTwo
      <e' b'>8. <e' a'>16~ <e' a'>8 <e' g'>8~ |
      <e' g'>8. <e'! a'>16 s4 |
    }
  >>
  \oneVoice
  bes2->~_\markup { \italic "decresc." }) |
  bes2 |
  <<
    { bes16\p( ees'16) ees'16 ees'16 ees'16 ees'16 ees'16 ees'16 }
    \\
    { bes2 }
  >> |

  % Bars 26-29 (p07 sys 4)
  <<
    { ees'16( f'16) f'16 f'16 f'16( g'16) g'8-- ->~ }
    \\
    { bes2~_\markup { \italic "cresc." } }
  >> |
  <<
    { g'2~ }
    \\
    { bes2~ }
  >> |
  <<
    { g'2 }
    \\
    { bes2\f }
  >> |
  \tuplet 3/2 { bes16\p( e'16 a'16) } \tuplet 3/2 { des'16\<( g'16 c''16) }
  \tuplet 3/2 { fes'16( bes'16 ees''16) } \tuplet 3/2 { g'!16( cis''16 fis''16)\! } |

  % Bars 30-33 (p07 sys 5)
  <<
    {
      \voiceOne
      e''8.->\mf\>( d''16~) d''4~ |
      d''2\! |
    }
    \new Voice {
      \voiceTwo
      <fis' cis''>8. <fis' b'>16~ <fis' b'>8 <fis' a'>8~ |
      <fis' a'>8. <fis'! b'!>16~ <fis' b'>16 <fis' b'>16 r8 |
    }
  >>
  \oneVoice
  a16->\mf( d'16) d'16 d'16 d'16 d'16 d'16 d'16 |
  d'16( e'!32 f'32) g'16( f'32 e'32) d'16( e'32 f'32) g'16( f'32 e'32) |

  % Bars 34-37 (p08 sys 1)
  d'16( e'!32 f'32) g'16( f'32 e'32) d'8( e'32 f'32 g'16) |
  a16\f( c'8.~) c'4 |
  <d'' g''>16\p <e''! c'''>8.~ <e'' c'''>4 |
  g16->( c'16) c'16 c'16 c'16 c'16 c'16 c'16 |

  % Bars 38-41 (p08 sys 2)
  c'16( d'32 ees'!32) f'16( ees'32 d'32) c'16( d'32 ees'32) f'16( ees'32 d'32) |
  c'16( d'32 ees'32) f'16( ees'32 d'32) c'8( d'32 ees'32 f'16) |
  g16\f( bes8.~) bes4 |
  <c'' f''>16\p <d'' bes''>8.~ <d'' bes''>4 |

  % Bars 42-45 (p08 sys 3)
  a'?16->\f( d''16) d'8 a'16-. a'8.-- |
  a'16->( d''16) d'8 a'16\<( bes'!32 c''32 d''32 ees''!32 f''32 g''32)\! |
  a''16->( d'''16) d''8 a''16-. a''8.-- |
  a''16->( d'''16) d''8 a''16( bes''32 c'''!32 d'''32 ees'''32 f'''!32 g'''32) |

  % Bars 46-48 (p08 sys 4)
  <<
    { <a'' c''' fis''' a'''>2-> }
    \\
    { r8_\markup { \italic "poco a poco cresc." } <b'! d'' fis''>16-.-> r16 r16 <b' d'' fis''>16-.-> r8 }
  >> |
  <<
    { <c''' ees''' g''' bes'''>2-> }
    \\
    { r8 <des'' ees'' g''>16-.-> r16 r16 <des'' ees'' g''>16-.-> r8 }
  >> |
  <<
    { \voiceOne \ottava #1 <e''' g''' b''' d''''>2-> }
    \new Voice { \voiceTwo r8 \ottava #0 <f'' a'' c'''>16-.-> r16 r16 <f'' a'' c'''>16-.-> r8 }
  >> \oneVoice |

  % Bars 49-52 (p09 sys 1)
  <<
    { \voiceOne \ottava #1 <f''' a''' c'''' ees''''!>2-> }
    \new Voice { \voiceTwo r8 \ottava #0 <bes' f'' bes''>16-.-> r16 r16 <b'! f'' b''!>16-.-> r8 }
  >> \oneVoice |
  <<
    { <cis'' cis'''>16->\ff( <d'' d'''>16) f''8 <bes'! bes''!>16 <bes' bes''>8.-> }
    \\
    { r4 r8 r16 g'16 }
  >> |
  <<
    { <cis'' cis'''>16->( <d'' d'''>16) f''8 <aes' aes''>16 <aes' aes''>8.-> }
    \\
    { r4 r8 r16 f'16 }
  >> |
  f''16( g''16 cis''8--) d''32( f''32 bes''32 d'''32) f'''16-. g'''16-. |

  % Bars 53-55 (p09 sys 2)
  \ottava #1
  <ges'' ges'''>16 <a''! a'''!>16 <c'' c'''>16 <d'' d'''>16 <ees'' ees'''>16 <ees'' ees'''>8.
  \ottava #0 |
  <<
    { f'''32->( ees'''32 d'''32 c'''32 d'''8) ees'''32->( des'''32 ces'''32 a''!32 ces'''8) }
    \\
    { f''4 ees''4 }
  >> |
  <<
    { d'''!32->( c'''32 bes''32 aes''32 bes''8) cis'''32->( b''32 a''!32 g''32 a''8) }
    \\
    { d''!4 cis''4 }
  >> |

  % Bars 56-59 (p09 sys 3)
  <<
    { c'''!32->( bes''32 aes''32 g''32 aes''8~) aes''4 }
    \\
    { c''!4 r16 bes'8-> f''16 }
  >> |
  <<
    { c''32( bes'32 aes'32 g'32 aes'8~) aes'4 }
    \\
    { s4 r16 bes8-> f'16 }
  >> |
  c'8-> bes8-> aes8-> g8-> |
  aes2->~ |

  % Bars 60-62 (p09 sys 4)
  aes2 \caesura |
  \change Staff = "lh" \voiceOne
  g32[\f( aes32 bes32 c'32]
  \change Staff = "rh" \oneVoice
  des'32[\< ees'32 f'32 g'32]
  \voiceOne
  aes'32[ bes'32 c''32 des''32] ees''32[\> f''32 g''32 aes''32] |
  bes''8\p)\! \oneVoice r8 <bes'' d'''! f''' bes'''>8->\ff r8 \bar "|." |
}

lh = {
  \clef bass
  \key bes \major
  \time 2/4

  % Bars 1-2
  R2\fermata |
  R2\fermata \bar "||" |

  % Bars 3-6 (col 8 bass octave doubling)
  \voiceTwo
  <bes,,, bes,,>8-> r16 <bes, f>16-> r8 <bes, f>8-> |
  <bes,,, bes,,>8-> r16 <bes, f>16-> r8 <bes, f>8-> |
  <bes,,, bes,,>8-> r16 <bes, f>16-> r8 <bes, f>8-> |
  <bes,,, bes,,>8-> r16 <bes, f>16-> r8 <bes, f>8-> \bar "||" |

  % Bars 7-8
  \oneVoice
  bes,,8 r16 <f bes d' g'>16 r8 <f bes d' g'>8 |
  bes,,8 r16 <f a? ees' f'>16 r8 <f a ees' f'>8 |

  % Bars 9-11
  bes,,8 r16 <f bes d' g'>16 r8 <f bes d' g'>8 |
  ees,8 r16 <ees bes ges'>16 r8 <ees bes ges'>8 |
  bes,,8 r16 \acciaccatura e8 f16->~ f8 f,8 |

  % Bars 12-14
  bes,,8 r16 \acciaccatura e8 f16->~ f8 f,8 |
  bes,,8 r16 <f, f>16~\sustainOn <f, f>16 bes,8 d16 |
  bes,,8 r16 <f, f>16~ <f, f>16 bes,8 d16 |

  % Bars 15-18
  bes,,8 r16 <f, f>16~ <f, f>16 bes,8 d16\sustainOff |
  bes,,8 r16 <f, f>16~ <f, f>16 bes,8 d?16 |
  bes,,8 r16 <f, f>16~ <f, f>16 bes,8 d?16 |
  bes,,8 r16 <f, f>16~ <f, f>16 bes,8 d16 |

  % Bars 19-21
  bes,,8 r16 <f, f>16~ <f, f>16 bes,8 d16 |
  <bes,, bes,>8 <des, des>8 <e, e>8 <g,! g!>8 |
  c,8 g,16 g16~ g16 g16 g'8-> |

  % Bars 22-25
  c,8 g,16 g16~ g16 g'16 r8 |
  c,8\sustainOn r16 <g, g>16~ <g, g>16 c8 e16 |
  c,8 r16 <g, g>16~ <g, g>16 c8 e16\sustainOff |
  c,8 r16 <g, g>16~ <g, g>16 c8 e?16 |

  % Bars 26-29
  c,8 r16 <g, g>16~ <g, g>16 c8 e16 |
  c,8 r16 <g, g>16~ <g, g>16 c8 e16 |
  c,8 r16 <g, g>16~ <g, g>16 c8 e16 |
  <c, c>8 <ees, ees>8 <ges, ges>8 <a,! a!>8 |

  % Bars 30-33
  d,8 a,16 a16~ a16 a16 a'8-> |
  d,8 a,16 a16~ a16 a'16 r8 |
  d,8 r16 \clef treble <a' d'' g''>16\p~ <a' d'' g''>8 <a' c'' e''>8 \clef bass |
  d,8 r16 \clef treble <aes' c'' e''>16~ <aes' c'' e''>8 <aes' c'' d''>8 \clef bass |

  % Bars 34-37
  g,,8 r16 \clef treble <bes'! d'' f''>16~ <bes' d'' f''>8 <b'! d''>8 \clef bass |
  c,8 r16 \clef treble <e' g' d''>16~ <e' g' d''>8 <e' g' c''>8 \clef bass |
  <c, g,>8 bes8-> ees!8-> e8-> |
  c,8 r16 \clef treble <g' c'' f''>16~ <g' c'' f''>8 <g' c'' ees''!>8 \clef bass |

  % Bars 38-41
  c,8 r16 \clef treble <ges' bes' d''>16~ <ges' bes' d''>8 <ges' bes' c''>8 \clef bass |
  f,8 r16 \clef treble <aes' c'' ees''>16--~ <aes' c'' ees''>8 <a'! c''>8 \clef bass |
  bes,,8 r16 \clef treble <d' f' c''>16~ <d' f' c''>8 <d' f' bes'>8 \clef bass |
  bes,,8 aes8-> d8-> ees8-> |

  % Bars 42-45
  d,8 r16 <gis cis' eis'>16~ <gis cis' eis'>8( <a d' fis'>8) |
  d,8 r16 <bes ees'! g'!>16->~ <bes ees' g'>4 |
  d,8 r16 <gis cis' eis'>16~ <gis cis' eis'>8( <a d' fis'>8) |
  d,8 r16 <bes ees'! g'!>16->~ <bes ees' g'>4 |

  % Bars 46-48
  <d, a,>8\sustainOn r16 <a c' fis' a'>16->~ <a c' fis' a'>8 <a c' fis' a'>8-.->\sustainOff |
  <c, g,>8 r16 \clef treble <c' ees' g' bes'>16->~ <c' ees' g' bes'>8 <c' ees' g' bes'>8-.-> \clef bass |
  <b,, f,>8 r16 \clef treble <e' g' b' d''>16->~ <e' g' b' d''>8 <e' g' b' d''>8-.-> \clef bass |

  % Bars 49-52
  <f,, c,>8 r16 <c' ees' f' a'>16->~ <c' ees' f' a'>8 <c' f' g'>8-.-> |
  bes,,8 <f d' f'>16 <f d' f'>16 r16 <f d' f'>16 <f d' f'>8 |
  bes,,8 <f ees' f'>16 <f ees' f'>16 r16 <f ees' f'>16 <f ees' f'>8 |
  bes,,8 r16 <bes f'>16~ <bes f'>8 <f d'>8 |

  % Bars 53-55
  ees,8 <ees bes! c' ges'>16\arpeggio <ees bes c' ges'>16\arpeggio
  r16 <ees bes c' ges'>16\arpeggio <ees bes c' ges'>8\arpeggio |
  f,,8 f,16 f16-> r16 f16 f'8-> |
  f,,8 f,16 f16-> r16 f16 f'8-> |

  % Bars 56-59
  bes,,8 f,16 <bes, f>16-> r16 f16 <bes f'>8-> |
  bes,,8 f,16 <bes, f>16-> r16 f16 <bes f'>8-> |
  bes,,8 f,16 <bes, f>16-> r16 f16 <bes f'>8-> |
  bes,,8 f,16 <bes, f>16-> r16 f16 <bes f'>8-> |

  % Bars 60-62
  bes,,8 f,16 <bes, f>16-> r16 f16 <bes f'>8-> \caesura |
  \voiceTwo
  des32[( ees32 f32 g32]
  \oneVoice
  aes32[ bes32 c'32 des'32]
  \showStaffSwitch \change Staff = "rh" \voiceTwo
  ees'32[\hideStaffSwitch f'32 g'32 aes'32] bes'32[ c''32 des''32 ees''32] |
  f''8) \change Staff = "lh" \oneVoice s8 <f bes d'! f'>16-> bes,,16-> r8 \bar "|." |
}

music = \new PianoStaff <<
  \new Staff = "rh" \rh
  \new Staff = "lh" \lh
>>

\score {
  \music
  \layout { }
}

\score {
  \unfoldRepeats \music
  \midi {
    \tempo 4 = 100
  }
}
