\version "2.26.0"

\header {
  title = "Acht Klavierstücke, Op. 76 — No. 3. Intermezzo"
  composer = "Johannes Brahms (1833-1897)"
  tagline = ##f
}

pEspressivo = \tweak DynamicText.self-alignment-X #LEFT #(make-dynamic-script
  #{ \markup {
       \dynamic "p"
       \hspace #0.4
       \normal-text \italic "espressivo"
     } #})

global = {
  \key aes \major
  \time 4/4
  \tempo "Grazioso"
}

rhUpper = {
  \clef treble
  \global
  \mergeDifferentlyHeadedOn
  \mergeDifferentlyDottedOn

  % Page 14, System 1 (mm. 1-3)
  \oneVoice
  r8 <c'' c'''>4(\< <d''! ces'''>4\!\> <des'' bes''>4 <des'' fes''>8)\! | % m.1
  r8 <c'' bes'' des'''>4\arpeggio(\< <f'' d'''!>4\!\> <fes'' des'''>4 <des'' g''>8)\! | % m.2
  r8 <aes'' c''' aes'''>4( <g'' c''' g'''>4 <f'' c''' f'''>4 <ees'' c''' ees'''>8~) | % m.3

  % Page 14, System 2 (mm. 4-6)
  \voiceOne
  <ees'' c''' ees'''>8 <ces''' d'''!>4\arpeggio(\< <d''! ces''' f'''>8)\!\arpeggio
    r8 <bes''>4\arpeggio( <ees'' g'' ees'''>8)\arpeggio | % m.4
  r8 <d'''!>4\arpeggio(\< <d''! ces''' f'''>8)\!\arpeggio
    r8 <bes''>4\arpeggio( <des'' b''!>8)\arpeggio | % m.5
  \oneVoice
  r8 <c'' c'''>4(\< <d''! ces'''>4\!\> <des'' bes''>4 <des'' fes''>8)\! | % m.6

  % Page 14, System 3 (mm. 7-9)
  r8 <c'' bes'' des'''>4\arpeggio(\< <f'' d'''!>4\!\> <fes'' des'''>4 <des'' g''>8)\! | % m.7
  r8 <aes'' c''' aes'''>4( <aes'' ees'''>4 <ees'' c'''>4 <c'' aes''>8~ | % m.8
  <c'' aes''>8 <g' ees'' g''>4 <g' d''! f'' g''>4 <g' d'' f'' g''>4 <g' ees'' g''>8) | % m.9

  % Page 14, System 4 (mm. 10-12)
  \voiceOne
  r8^\markup { \italic "rit." } g'4. r8 g'4. | % m.10
  <des' aes' des''>2^\markup { \italic "a piacere" } s2 | % m.11
  f''2^\markup { "< >" } s2 | % m.12

  % Page 14, System 5 (mm. 13-15)
  \oneVoice
  \acciaccatura { ees''8 } <aes' des'' f''>4
    \tuplet 3/2 { c''8[( des''8 ees''8]) }
    \acciaccatura { g''8 } <aes' bes' f'' aes''>4
    \tuplet 3/2 { d''!8[( ees''8 f''8]) } | % m.13
  \acciaccatura { bes''8 } <c'' aes'' c'''>4.( <bes' g'' bes''>8 <aes' f'' aes''>4 <g' e''! g''>4) | % m.14
  <fes' des'' fes''>4.( <ees' c'' ees''>8 <des' bes' des''>4 <des' a'!>4) | % m.15

  % Page 15, System 1 (mm. 16-18)
  r8 <c'' c'''>4(\< <d''! ces'''>4\!\> <des'' bes''>4 <des'' fes''>8)\! | % m.16
  r8 <c'' bes'' des'''>4\arpeggio(\< <f'' d'''!>4\!\> <fes'' des'''>4 <des'' g''>8)\! | % m.17
  r8 <aes'' c''' aes'''>4( <g'' c''' g'''>4 <f'' c''' f'''>4 <ees'' c''' ees'''>8~) | % m.18

  % Page 15, System 2 (mm. 19-21)
  \voiceOne
  <ees'' c''' ees'''>8 <ces''' d'''!>4\arpeggio(\< <d''! ces''' f'''>8)\!\arpeggio
    r8 <bes''>4\arpeggio( <ees'' g'' ees'''>8)\arpeggio | % m.19
  r8 <d'''!>4\arpeggio(\< <d''! ces''' f'''>8)\!\arpeggio
    r8 <bes''>4\arpeggio( <des'' b''!>8)\arpeggio | % m.20
  \oneVoice
  r8 <c'' c'''>4(\< <d''! ces'''>4\!\> <des'' bes''>4 <des'' fes''>8)\! | % m.21

  % Page 15, System 3 (mm. 22-24)
  r8 <c'' bes'' des'''>4\arpeggio(\ottava #1 <f'' d'''! f'''>4\< <fes'' des''' bes'''>4\arpeggio\!\> <g'' ees'''>8)\! | % m.22
  r8 <c''' ees''' c''''>4( <aes'' ees''' aes'''>4 <g'' c''' g'''>4 <f'' c''' f'''>8) \ottava #0 | % m.23
  r8 <ees'' c''' ees'''>4( <d''! f'' d'''!>4 <d'' f'' d'''>4 <c'' ees'' c'''>8) | % m.24

  % Page 15, System 4 (mm. 25-27)
  \voiceOne
  r8^\markup { \italic "rit." } \clef bass ees'4.( r8 ees'4.) \clef treble | % m.25
  \oneVoice
  <ees' aes' ees''>4
    \tuplet 3/2 { a'!8[( bes'8 c''8] }
    \tuplet 3/2 { des''8[ a'8 bes'8] }
    \tuplet 3/2 { c''8[ des''8 a'8]) } | % m.26
  \bar "||"
  \time 3/2
  \voiceOne
  <ees' c''>4.^\markup { \italic "dim. e rit." }( <ees' bes'>8) <ees' bes'>2( <c' aes'>2) \clef bass | % m.27

  % Page 15, System 5 (mm. 28-30)
  f'4.( ees'8 ees'2 des'2) | % m.28
  c'4.^\markup { \italic "lento" }( bes8 bes2 aes2~) | % m.29
  aes4 s4 \oneVoice \clef treble <c'' ees'' aes'' c'''>1\fermata \bar "|." | % m.30
}

rhMid = {
  \global
  \voiceThree
  s1*26 | % mm.1-26
  \time 3/2
  s1. | % m.27
  c'2. \tuplet 3/2 { a!8[( bes8 b!8]) } c'4 bes4 | % m.28
  g2. \tuplet 3/2 { d!8[( ees8 e!8]) } f4 ees4~ | % m.29
  ees4 s4 s1 | % m.30
}

rhLower = {
  \global
  \voiceTwo
  s1*9 | % mm.1-9
  s8 <g ees'>4( <f d'!>8) s8 <f d'>4( <ees c'>8) | % m.10
  s4 \tuplet 3/2 { a'!8[( bes'8 c''8] } \tuplet 3/2 { des''8[ a'8 bes'8] } \tuplet 3/2 { c''8[ des''8 a'8]) } | % m.11
  <f' aes' des''>4 \tuplet 3/2 { bes'8[( c''8 des''8] } \tuplet 3/2 { ees''8[ bes'8 c''8] } \tuplet 3/2 { des''8[ ees''8 bes'8]) } | % m.12
  s1*12 | % mm.13-24
  r8 <ees c'>4( <des bes>8) r8 <des bes>4( <c aes>8) | % m.25
  s1 | % m.26
  \time 3/2
  ges'2.( \tuplet 3/2 { d'!8[ ees'8 f'8] }
    \omit TupletNumber
    \tuplet 3/2 { ges'8[ d'8 ees'8] }
    \tuplet 3/2 { f'8[ ges'8 d'8]) }
    \undo \omit TupletNumber | % m.27
  aes4.( ges8) ges2( f4. fes8) | % m.28
  ees4.( des8) des2( c2~) | % m.29
  c4 <aes, ees>4 s1 | % m.30
}

lhUpper = {
  \global
  \voiceOne
  s1*3 | % mm.1-3
  s8 \change Staff = "right" \stemDown <f''>8-.\arpeggio[ \change Staff = "left" \stemUp ees''8 <ees' aes'>8\arpeggio]
    s8 \change Staff = "right" \stemDown <bes' f''>8-.\arpeggio[ \change Staff = "left" \stemUp ees''8 <ees' bes'>8\arpeggio] | % m.4
  s8 \change Staff = "right" \stemDown <ces'' aes''>8-.\arpeggio[ \change Staff = "left" \stemUp \clef treble ees''8-. <ees' aes' ces''>8-.\arpeggio]
    s8 \change Staff = "right" \stemDown <aes' f''>8-.\arpeggio[ \change Staff = "left" \stemUp \clef treble ees''8-. <ees' g'>8-.\arpeggio] | % m.5
  s1*13 | % mm.6-18
  s8 \change Staff = "right" \stemDown <f''>8-.\arpeggio[ \change Staff = "left" \stemUp ees''8-. <ees' aes'>8-.\arpeggio]
    s8 \change Staff = "right" \stemDown <bes' f''>8-.\arpeggio[ \change Staff = "left" \stemUp ees''8-. <ees' bes'>8-.\arpeggio] | % m.19
  s8 \change Staff = "right" \stemDown <ces'' aes''>8-.\arpeggio[ \change Staff = "left" \stemUp \clef treble ees''8-. <ees' aes' ces''>8-.\arpeggio]
    s8 \change Staff = "right" \stemDown <aes' f''>8-.\arpeggio[ \change Staff = "left" \stemUp \clef treble ees''8-. <ees' g'>8-.\arpeggio] | % m.20
  s1*6 | % mm.21-26
  \time 3/2
  s1. | % m.27
  s1. | % m.28
  s1. | % m.29
  s1. | % m.30
}

lhLower = {
  \clef treble
  \global

  % Page 14, System 1 (mm. 1-3)
  \oneVoice
  <aes ees'>8-.\arpeggio\sustainOn aes'8-. ees''8-. <ees' aes'>8-.\arpeggio
    <aes ees'>8-.\arpeggio\sustainOn aes'8-. ees''8-. <ees' g'>8-.\arpeggio\sustainOff | % m.1
  <aes ees'>8-.\arpeggio\sustainOn aes'8-. aes''8-. <aes' ces''>8-.\arpeggio
    <aes ees'>8-.\arpeggio\sustainOn aes'8-. aes''8-. <aes' bes'>8-.\arpeggio\sustainOff | % m.2
  <aes ees'>8-.\arpeggio\sustainOn aes'8-. ees''8-. <ees' aes'>8-.\arpeggio
    <aes ees'>8-.\arpeggio aes'8-. aes''8-. <aes' c''>8-.\arpeggio | % m.3

  % Page 14, System 2 (mm. 4-6)
  \voiceTwo
  <aes ees'>8-.\arpeggio\sustainOn aes'8-. s4\sustainOn
    <g ees'>8-.\arpeggio\sustainOn g'8-. s4\sustainOn \clef bass | % m.4
  <f ees'>8-.\arpeggio f'8-. s4\sustainOn \clef bass
    <ees bes>8-.\arpeggio ees'8-. s4\sustainOff | % m.5
  \oneVoice
  <aes ees'>8-.\arpeggio_\markup { \italic "Ped. simile" } aes'8-. ees''8-. <ees' aes'>8-.\arpeggio
    <aes ees'>8-.\arpeggio aes'8-. ees''8-. <ees' g'>8-.\arpeggio | % m.6

  % Page 14, System 3 (mm. 7-9)
  <aes ees'>8-.\arpeggio aes'8-. aes''8-. <aes' ces''>8-.\arpeggio
    <aes ees'>8-.\arpeggio aes'8-. aes''8-. <aes' bes'>8-.\arpeggio | % m.7
  <aes ees'>8-.\arpeggio aes'8-. ees''8-. <ees' aes'>8-.\arpeggio
    <aes ees'>8-.\arpeggio aes'8-. aes''8-. <aes' c''>8-.\arpeggio | % m.8
  <g ees'>8-.\arpeggio g'8-. b'!8-. b!8-. \clef bass <c g>8-. c'8-. g'8-. <g c'>8-. | % m.9

  % Page 14, System 4 (mm. 10-12)
  g,,8-.\sustainOn g,8-. b!8-. d!8-. c,,8-.\sustainOn c,8-. g8-. g,8-.\sustainOff | % m.10
  <ees, bes,>8-.\arpeggio\sustainOn ees8-. des'8-.( bes4-. g4-. ees8-.)\sustainOff | % m.11
  des,8-.\sustainOn des8-. ees'8-.( bes4-. g4-. ees8-.)\sustainOff | % m.12

  % Page 14, System 5 (mm. 13-15)
  bes,,8\sustainOn <des' f'>4( <f aes>8) <des,, des,>8\sustainOn <f des' f'>4( <aes bes>8)\sustainOff | % m.13
  <d,,! d,!>8\sustainOn <bes f' aes'>4 <aes bes d'!>4 <e! g bes>4( <c bes>8)\sustainOff | % m.14
  <ees,, ees,>8\sustainOn <bes, g>4 <ees g bes>4\sustainOn <g ees'>4( ees8)\sustainOff \clef treble | % m.15

  % Page 15, System 1 (mm. 16-18)
  <aes ees'>8-.\arpeggio_\markup { \italic "Ped. come prima" } aes'8-. ees''8-. <ees' aes'>8-.\arpeggio
    <aes ees'>8-.\arpeggio aes'8-. ees''8-. <ees' g'>8-.\arpeggio | % m.16
  <aes ees'>8-.\arpeggio aes'8-. aes''8-. <aes' ces''>8-.\arpeggio
    <aes ees'>8-.\arpeggio aes'8-. aes''8-. <aes' bes'>8-.\arpeggio | % m.17
  <aes ees'>8-.\arpeggio aes'8-. ees''8-. <ees' aes'>8-.\arpeggio
    <aes ees'>8-.\arpeggio aes'8-. aes''8-. <aes' c''>8-.\arpeggio | % m.18

  % Page 15, System 2 (mm. 19-21)
  \voiceTwo
  <aes ees'>8-.\arpeggio aes'8-. s4
    <g ees'>8-.\arpeggio g'8-. s4 \clef bass | % m.19
  <f ees'>8-.\arpeggio f'8-. s4 \clef bass
    <ees bes>8-.\arpeggio ees'8-. s4 | % m.20
  \oneVoice
  <aes ees'>8-.\arpeggio aes'8-. ees''8-. <ees' aes'>8-.\arpeggio
    <aes ees'>8-.\arpeggio aes'8-. ees''8-. <ees' g'>8-.\arpeggio | % m.21

  % Page 15, System 3 (mm. 22-24)
  <aes ees'>8-.\arpeggio aes'8-. aes''8-. <aes' ces''>8-.\arpeggio
    <aes ees'>8-.\arpeggio aes'8-. aes''8-. <g' bes'>8-.\arpeggio | % m.22
  <aes ees'>8-.\arpeggio aes'8-. ees''8-. <ees' aes'>8-.\arpeggio
    <aes ees'>8-.\arpeggio aes'8-. aes''8-. <aes' c''>8-.\arpeggio | % m.23
  <g ees'>8-. g'8-. g''8-. <g' b'!>8-. \clef bass <c g>8-. c'8-. g'8-. <g c'>8-. | % m.24

  % Page 15, System 4 (mm. 25-27)
  ees,,8-.\sustainOn ees,8-. g8-. bes,8-. aes,,8-.\sustainOn c8-. ees8-. ees,8-.\sustainOff | % m.25
  ees,,8-.\sustainOn ees,8-. des'8-.( bes4-. g4-. ees8~)\sustainOff | % m.26
  \bar "||"
  \time 3/2
  ees8 aes,,4-.\sustainOn( ees,4-. aes,4-. ees4-.\sustainOff aes4-.\sustainOn) aes,8~ | % m.27

  % Page 15, System 5 (mm. 28-30)
  aes,8 des,,4-.\sustainOn( aes,,4-. des,4-. aes,4-.\sustainOff des4-.\sustainOn ees,8-.)\sustainOff | % m.28
  r8 ees,,4-.\sustainOn( ees,4-.\sustainOff aes,,4-.\sustainOn ees,4-. aes,4-.\sustainOff) ees,8~ | % m.29
  ees,4 aes,,4\sustainOn \clef treble <aes ees' aes'>1\fermata\sustainOff \bar "|." | % m.30
}

dynamics = {
  s1\pEspressivo | % m.1
  s1*7 | % mm.2-8
  s4\< s2 s4\! | % m.9
  s1\pp | % m.10
  s1_\markup { \italic "dolce" } | % m.11
  s2 s2\> | % m.12
  s1\!\<_\markup { \italic "dolce" } | % m.13
  s8\! s8\pp s4 s2\> | % m.14
  s1\! | % m.15
  s1\pEspressivo | % m.16
  s1*4 | % mm.17-20
  s2\p s2\< | % m.21
  s1\! | % m.22
  s1\> | % m.23
  s1\! | % m.24
  s1\pp | % m.25
  s1\p | % m.26
  \time 3/2
  s1._\markup { "< >" } | % m.27
  s2 s2\< s4\!\> s4\! | % m.28
  s2\pp s2\> s2\! | % m.29
  s1. | % m.30
}

music = \new PianoStaff <<
  \new Staff = "right" \with {
    \consists "Span_arpeggio_engraver"
    connectArpeggios = ##t
  } <<
    \new Voice = "rh1" \rhUpper
    \new Voice = "rh3" \rhMid
    \new Voice = "rh2" \rhLower
  >>
  \new Dynamics = "dynamics" \dynamics
  \new Staff = "left" <<
    \new Voice = "lh1" \lhUpper
    \new Voice = "lh2" \lhLower
  >>
>>

\score {
  \music
  \layout { }
}

\score {
  \unfoldRepeats { \music }
  \midi {
    \tempo 4 = 66
  }
}
