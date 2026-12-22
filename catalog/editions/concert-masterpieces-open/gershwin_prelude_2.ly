\version "2.26.0"

\header {
  title = "Three Preludes — Prelude II"
  composer = "George Gershwin (1898-1937)"
  tagline = ##f
}

rh = {
  \clef treble
  \key cis \minor
  \numericTimeSignature \time 4/4
  \tempo "Andante con moto e poco rubato" 4 = 88

  % Bars 1-4 (p10 sys 1)
  R1 |
  R1 |
  R1 |
  r2 r8 gis'8\p( b'8 gis'8 |

  % Bars 5-8 (p10 sys 2)
  b'8 gis'4.) r8 gis'8( b'8 gis'8 |
  b'8 gis'4.) r8 gis'8( b'8 gis'8 |
  b'8 gis'8 cis''8-- gis'8 b'8 gis'8 cis''8-- gis'8 |
  \acciaccatura cis''8 b'8 gis'4.) \tuplet 3/2 { r4 b'4-.( b'4--) } |

  % Bars 9-13 (p10 sys 3)
  cis''4( fis''4 ais''4 fis''4) |
  cis''8( ais'8 gis'!8 g'8 fis'8) cis''4. |
  \grace { cis''16( dis''16) } cis''1~ |
  cis''2 r8 cis''8( e''!8 cis''8 |
  e''8 fis''4.) r8 cis''8( e''8 cis''8) |

  % Bars 14-17 (p10 sys 4)
  r8 cis''8( e''8 cis''8) a'!8( gis'8 e'8) cis'8->~ |
  <<
    { \voiceTwo cis'1~ }
    \new Voice { \voiceOne r8\mf \clef bass cis8( e8 cis8 e8 fis4.) \clef treble }
  >> |
  <<
    { \voiceTwo cis'1 }
    \new Voice { \voiceOne r8 \clef bass cis8( e8 cis8 e8 fis4.) \clef treble }
  >> \oneVoice |
  R1 |

  % Bars 18-21 (p10 sys 5)
  r2 r8 <gis' gis''>8_\markup { \italic "legato" }( <b' b''>8 <gis' gis''>8 |
  <<
    { \voiceOne <b' b''>8 <gis' gis''>4.) r8 <gis' gis''>8( <b' b''>8 <gis' gis''>8 }
    \new Voice { \voiceTwo e''4 dis''4 cis''4 dis''4 }
  >> |
  <<
    { \voiceOne <b' b''>8 <gis' gis''>4.) r8 <gis' gis''>8( <b' b''>8 <gis' gis''>8 }
    \new Voice { \voiceTwo e''4 dis''4 cis''4 dis''4 }
  >> |
  <<
    { \voiceOne <b' b''>8 <gis' gis''>8 <cis'' cis'''>8 <gis' gis''>8 <b' b''>8 <gis' gis''>8 <cis'' cis'''>8 <gis' gis''>8 }
    \new Voice { \voiceTwo e''4 dis''4 cis''4 dis''4 }
  >> |

  % Bars 22-24 (p11 sys 1)
  <<
    { \voiceOne <b' b''>8 <gis' gis''>4.) \tuplet 3/2 { r4 <cis'' b''>4-. <cis'' b''>4-- } }
    \new Voice { \voiceTwo e''4 dis''4 cis''4 r4 }
  >> \oneVoice |
  <cis'' fis'' cis'''>4 <fis'' cis''' fis'''>4 <ais'' e''' ais'''>4 <fis'' cis''' fis'''>4 |
  \acciaccatura dis'''8 <cis'' cis'''>8 <ais' ais''>8 <gis'! gis''!>8 <g' g''>8 <fis' fis''>8
  \afterGrace <cis'' cis'''>4. { <cis'' cis'''>16^( dis'''16) } |

  % Bars 25-27 (p11 sys 2)
  <cis'' cis'''>16( dis'''16 <cis'' cis'''>16 dis'''16) <cis'' cis'''>2.~ |
  <cis'' cis'''>2 r8 <cis'' cis'''>8( <e''! e'''!>8 <cis'' cis'''>8 |
  <<
    { \voiceOne <e'' e'''>8 <fis'' fis'''>4.) r8 <cis'' cis'''>8( <e'' e'''>8 <cis'' cis'''>8) }
    \new Voice { \voiceTwo ais''4 a''!4 gis''4 ais''4 }
  >> |

  % Bars 28-30 (p11 sys 3)
  <<
    { \voiceOne r8 <cis'' cis'''>8( <e'' e'''>8 <cis'' cis'''>8) <a'! a''!>8( <gis' gis''>8 <e' e''>8) cis'8->~ }
    \new Voice { \voiceTwo a''!4 ais''4 b'4( bis'8) r8 }
  >> |
  <<
    { \voiceTwo cis'1~ }
    \new Voice { \voiceOne r8 \clef bass cis8( e8 cis8 e8 fis4.) \clef treble }
  >> |
  <<
    { \voiceTwo cis'1_\markup { \italic "rit." } }
    \new Voice { \voiceOne r8 \clef bass cis8( e8 cis8 e8 fis4-- cis8--) \clef treble }
  >> \oneVoice \bar "||" |

  % Bars 31-34 (p11 sys 4, F# major, Largamente con moto)
  \key fis \major
  <ais fis'>4\p^\markup { \italic "a tempo" }_\markup { \italic "Largamente con moto" } <ais fis'>4 <cis' fis'>4 <cis' fis'>4 |
  <b eis'>4 <b eis'>4 <b eis'>4 <b eis'>4 |
  <cis' fis'>4 <cis' fis'>4 <cis' fis'>4 <b eis'>4 |
  <ais e'!>4 <ais e'>4 <ais e'>4 <ais e'>4 |

  % Bars 35-39 (p11 sys 5)
  <b dis'>4 <b dis'>4 <b dis'>4 <b dis'>4 |
  <b dis'>4 <b dis'>4 <b eis'?>4 <b eis'>4 |
  <ais fis'>4 <ais fis'>4 <ais fis'>4 <ais fis'>4 |
  <ais gis'>4 <ais gis'>4 <ais gis'>4 <ais g'!>4 |
  <bis fis'>4 <bis fis'>4 <bis fis'>4 <bis fis'>4 |

  % Bars 40-44 (p12 sys 1)
  <b! fis'>4 <b fis'>4 <b fis'>4 <b fis'>4 |
  <ais cis'>2( <b? dis'>2 |
  <ais cis'>4) r4 r2 |
  <eis' bis' dis''>2\pp_\markup { \italic "rit." } <e'! b'! d''!>2 |
  <cis' fis' b'>2 <bis dis'! gis'!>2\fermata \bar "||" |

  % Bars 45-48 (p12 sys 2, Tempo I, C# minor)
  \key cis \minor
  R1^\markup { \bold "Tempo I" } |
  r2 r8 gis'8( b'8 gis'8 |
  b'8 gis'4.) r8 gis'8( b'8 gis'8 |
  b'8 gis'4.) r8 gis'8\( b'8 gis'8 |

  % Bars 49-52 (p12 sys 3)
  b'8 gis'8 \acciaccatura bis'8 cis''8-- gis'8 b'!8 gis'8 \acciaccatura bis'8 cis''8-- gis'8 |
  b'!8 gis'4.\) \tuplet 3/2 { r4 b'4-- b'4-- } |
  cis''4( fis''4 ais''4 fis''4) |
  \grace { cis''16( dis''16) } cis''8( ais'8 gis'!8 g'8 fis'8 \afterGrace cis''4.) { cis''16^( dis''16) } |

  % Bars 53-56 (p12 sys 4)
  cis''16( dis''16 cis''16 dis''16) cis''2.~ |
  cis''2 r8 <cis'' cis'''>8\f\<( <e''! e'''!>8 <cis'' cis'''>8 |
  <<
    { \voiceOne <e'' e'''>8 \acciaccatura eis'''8 <fis'' fis'''>4.)\! r8 <cis'' cis'''>8( <e''! e'''!>8 <cis'' cis'''>8) }
    \new Voice { \voiceTwo ais''4 a''!4 gis''!4 ais''4 }
  >> \oneVoice |
  r8\p_\markup { \italic "subito" } cis''8( e''8 cis''8) a'!8( gis'8 e'8) cis'8->~ |

  % Bars 57-61 (p12 sys 5, Coda)
  <<
    {
      \voiceTwo
      cis'1~ |
      cis'1 |
      s1 |
    }
    \new Voice {
      \voiceOne
      r8 \clef bass cis8( e8 cis8 e8 fis4.) \clef treble |
      r8 \clef bass cis8( e8 cis8 e8 fis4.)\( |
      <gis! cis'>4\) \clef treble <dis' gis'>4 r8 <dis'' gis''>4 r8 |
    }
  >>
  \voiceOne
  \ottava #1
  <dis''' gis'''>4 r8 <dis'''' gis''''>8~ <dis'''' gis''''>2~ |
  <dis'''' gis''''>1\fermata \ottava #0 \bar "|." |
}

lh = {
  \clef bass
  \key cis \minor
  \numericTimeSignature \time 4/4

  % Bars 1-4 (p10 sys 1)
  <cis, e>4^\p^\markup { \italic "legato" }\sustainOn( <gis, eis>4\sustainOff\sustainOn <fis cis'>4\sustainOff\sustainOn <gis, eis>4)\sustainOff\sustainOn |
  <cis, e!>4\sustainOff_\markup { \italic "simile" } <gis, eis>4 <fis cis'>4 <gis, eis>4 |
  <cis, e!>4 <gis, eis>4 <fis cis'>4 <gis, eis>4 |
  <cis, e!>4 <gis, eis>4 <fis cis'>4 <gis, eis>4 |

  % Bars 5-8 (p10 sys 2)
  <cis, e!>4 <gis, eis>4 <fis cis'>4 <gis, eis>4 |
  <cis, e!>4 <gis, eis>4 <fis cis'>4 <gis, eis>4 |
  <cis, e!>4 <gis, eis>4 <fis cis'>4 <gis, eis>4 |
  <cis, e!>4 <gis, eis>4 <fis cis'>4 <gis, eis>4 |

  % Bars 9-13 (p10 sys 3)
  <fis, ais>4 <cis b>4 <bis fis'>4 <cis b!>4 |
  <fis, ais>4 <g,! b>4 << { \voiceOne ais2 } \new Voice { \voiceTwo gis,!4 fis4 } >> \oneVoice |
  << { \voiceOne <e ais>4^\>( <eis a!>4 <fis gis>4 <eis a>4)\! } \new Voice { \voiceTwo cis1 } >> \oneVoice |
  << { \voiceOne <e! ais>4^\>( <eis a!>4 <fis gis>4 <eis? a>4)\! } \new Voice { \voiceTwo c!1 } >> \oneVoice |
  <fis, fis>4( <cis a>4 <e! ais>4) <fis, fis>4 |

  % Bars 14-17 (p10 sys 4)
  <<
    { \voiceOne a!4->( ais4 b4 bis4) }
    \new Voice { \voiceTwo <fisis, dis>2 <gis, fis!>2 }
  >> \oneVoice |
  cis,4. \clef treble <e' gis'>8^\markup { \italic "L.H." }\<( ~ <e' gis'>4 <eis' gis'>4)\! \clef bass |
  gis,,4. \clef treble <e' gis'>8( ~ <e' gis'>4 <e' g'!>4) \clef bass |
  <cis, e>4 <gis, eis>4 <fis cis'>4 <gis, eis>4 |

  % Bars 18-21 (p10 sys 5)
  <cis, e!>4 <gis, eis>4 <fis cis'>4 <gis, eis>4 |
  <cis, e!>4 <gis, eis>4 <fis cis'>4 <gis, eis>4 |
  <cis, e!>4 <gis, eis>4 <fis cis'>4 <gis, eis>4 |
  <cis, e!>4 <gis, eis>4 <fis cis'>4 <gis, eis>4 |

  % Bars 22-24 (p11 sys 1)
  <cis, e!>4 <gis, eis>4 <fis cis'>4 <gis, eis>4 |
  <fis, ais>4 <cis b>4 <bis fis'>4 <cis b!>4 |
  <fis, ais>4 <g,! b>4 << { \voiceOne ais2 } \new Voice { \voiceTwo gis,!4 fis4 } >> \oneVoice |

  % Bars 25-27 (p11 sys 2)
  << { \voiceOne <e ais>4\>( <eis a!>4 <fis gis>4 <eis a>4)\! } \new Voice { \voiceTwo cis1 } >> \oneVoice |
  << { \voiceOne <e! ais>4\>( <eis a!>4 <fis gis>4 <eis? a>4)\! } \new Voice { \voiceTwo c!1 } >> \oneVoice |
  <fis, fis>4( <cis a!>4 <e! ais>4) <fis, fis>4 |

  % Bars 28-30 (p11 sys 3)
  <<
    { \voiceOne a!4 ais4 b4( bis8) r8 }
    \new Voice { \voiceTwo <fisis, dis>2 <gis, fis!>2 }
  >> \oneVoice |
  cis,4. \clef treble <e' gis'>8^\markup { \italic "L.H." }( ~ <e' gis'>4 <eis' gis'>4) \clef bass |
  cis,4. \clef treble <e' gis'>8( ~ <e' gis'>4 <eis' b'>4) \clef bass \bar "||" |

  % Bars 31-34 (p11 sys 4, F# major)
  \key fis \major
  <fis, cis>4\mf fis4 a,!4. ais,8 |
  cis8. cis16 dis8. cis16 g!8-. g4-- fis8 |
  g!8( cis8 dis8 fis8 gis8-.) gis4-- fis8 |
  fis8( ais,8 cis8 e!8 fis8-.) fis4-- e8 |

  % Bars 35-39 (p11 sys 5)
  eis?4 fis8( gis,8~ gis,8) ais,8( b,8 dis8) |
  eis8( fis8) dis4 \tuplet 3/2 { \grace { d!16( e!16) } d4-- cis4-- b,4-- } |
  ais,2~ ais,8 gis,8 b,8( cis8 |
  d!8-. d8-. d8-. d8) \acciaccatura fis8^> d8( cis4.) |
  r8 \acciaccatura b8 a!8-.\< a8-. a8-. a8( ais4.)\! |

  % Bars 40-44 (p12 sys 1)
  a!8\>( ais8) cis4\! dis!8\>( fis8) cis,4\! |
  eis,8( fis,8 gis,8) fis,8( fis,8) eis,8( fis,8 gis,8 |
  fis,4 gis,4 ais,4 cis4) |
  fis8( gis8 ais8) gis8( gis8) fis8( gis8 a!8 |
  gis1\fermata) \bar "||" |

  % Bars 45-48 (p12 sys 2, C# minor)
  \key cis \minor
  <cis, e!>4^\p^\markup { \italic "legato" }( <gis, eis>4 <fis cis'>4 <gis, eis>4) |
  <cis, e!>4 <gis, eis>4 <fis cis'>4 <gis, eis>4 |
  <cis, e!>4 <gis, eis>4 <fis cis'>4 <gis, eis>4 |
  <cis, e!>4 <gis, eis>4 <fis cis'>4 <gis, eis>4 |

  % Bars 49-52 (p12 sys 3)
  <cis, e!>4 <gis, eis>4 <fis cis'>4 <gis, eis>4 |
  <cis, e!>4 <gis, eis>4 <fis cis'>4 <gis, eis>4 |
  <fis, ais>4 <cis b>4 <bis fis'>4 <cis b!>4 |
  <fis, ais>4 <g,! b>4 << { \voiceOne ais2 } \new Voice { \voiceTwo gis,!4 fis4 } >> \oneVoice |

  % Bars 53-56 (p12 sys 4)
  << { \voiceOne <e ais>4( <eis a!>4 <fis gis>4 <eis a>4) } \new Voice { \voiceTwo cis1 } >> \oneVoice |
  << { \voiceOne <e! ais>4( <eis a!>4 <fis gis>4 <eis? a>4) } \new Voice { \voiceTwo c!1 } >> \oneVoice |
  <fis, fis>4 <cis a>4 <e ais>4 <fis, fis>4 |
  <<
    { \voiceOne a!4( ais4 b4 bis4) }
    \new Voice { \voiceTwo <fisis, dis>2 <gis, fis!>2 }
  >> \oneVoice |

  % Bars 57-61 (p12 sys 5, Coda)
  cis,4. \clef treble <e' gis'>8^\markup { \italic "L.H." }( ~ <e' gis'>4 <eis' gis'>4) \clef bass |
  gis,,4. \clef treble <e' gis'>8( ~ <e' gis'>4 <e' g'!>4) \clef bass |
  <<
    {
      \voiceOne
      cis,8[ gis,8 eis8 gis8] cis'8[^\markup { \italic "dim." } eis'8 \change Staff = "rh" \voiceTwo gis'8 cis''8] |
      eis''8[_\markup { \italic "L.H." } gis''8 cis'''8 eis'''8~] eis'''2~ |
      eis'''1 |
    }
    \new Voice {
      \voiceTwo
      cis,1~\sustainOn |
      cis,1 |
      <<
        { \voiceTwo r2 \ottava #-1 cis,,2\fermata\sustainOff \ottava #0 }
        \new Voice { \voiceOne b1\fermata }
      >> |
    }
  >> \bar "|." |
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
    \tempo 4 = 88
  }
}
