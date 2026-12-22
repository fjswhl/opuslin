\version "2.26.0"

\header {
  title = "Drei Intermezzi, Op. 117 — No. 1. Intermezzo"
  subtitle = "Schlaf sanft, mein Kind, schlaf sanft und schön! (Schottisch. Aus Herders Volksliedern.)"
  composer = "Johannes Brahms (1833-1897)"
  tagline = ##f
}

rhS = \change Staff = "right"
lhS = \change Staff = "left"
rf = #(make-dynamic-script "rf")

rhUpper = {
  \clef treble
  \key ees \major
  \time 6/8
  \tempo "Andante moderato" 4. = 38
  \mergeDifferentlyHeadedOn
  \mergeDifferentlyDottedOn

  % Page 1, System 1 (pickup + m. 1-4)
  \partial 8
  \voiceTwo
  bes'8(_\markup { \italic "semplice" } | % m.0
  \voiceOne
  <ees' ees''>4 <ees' ees''>8 <ees' ees''>4) <ees' ees''>8( | % m.1
  ees''4 ees''8 <ees' ees''>4) <ees' ees''>8( | % m.2
  <ees' ees''>4 <ees' ees''>8 <ees' ees''>4) <ees' ees''>8( | % m.3
  ees''4 d''8 ees''4) r8 | % m.4

  % Page 1, System 2 (m. 5-8)
  <f'' aes''>4( <d'' f''>8 <g' g''>4) <g'' bes''>8( | % m.5
  <f'' aes''>4 <d'' f''>8 <ees'' g''>4 <c'' ees''>8) | % m.6
  \oneVoice
  <f' d'' f''>4 <bes' d'' bes''>8~\( <bes' d'' bes''>8[ <bes' d''>8 <bes' f'' a''!>8] | % m.7
  <bes' ees'' g''>8[ <a'! d'' f''>8 <g' c'' ees''>16 <f' bes' d''>16] \voiceOne <ees' aes'! c'' f''>8\arpeggio[ <d' aes' bes'>8]\) c''16([ bes'16)] | % m.8

  % Page 1, System 3 (m. 9-12)
  <ees' ees''>4( <ees' ees''>8 <ees' ees''>4) <ees' ees''>8( | % m.9
  ees''4 ees''8 <ees' ees''>4) <ees' ees''>8( | % m.10
  <ees' ees''>4 <ees' ees''>8 <ees' ees''>4) <ees' ees''>8( | % m.11
  <f' ees''>4 <f' ees''>8 f''4->) bes''8( | % m.12

  % Page 1, System 4 (m. 13-16)
  <ees'' ees'''>4 <ees'' ees'''>8 s4. | % m.13
  f''8[ ees''8 c''8] bes'4) bes'16([ c''16] | % m.14
  <ees' ees''>4^\markup { \italic "poco a poco rit." } <ees' ees''>4 <ees' ees''>4 | % m.15
  ees''4 d''8 ees''4) \oneVoice <fes' fes''>16([ <ges' ges''>16] | % m.16

  % Page 1, System 5 (m. 17-20)
  <aes' aes''>8[ <ges' ges''>8 <fes' fes''>8] <ees' ees''>4) <ees des' ees'>8( | % m.17
  <ees ces' ees'>4 <ees aes ees'>8 <ees ees'>4) <fes' fes''>16([ <ges' ges''>16] | % m.18
  <aes' aes''>8[ <ges' ges''>8 <fes' fes''>8] <ees' ees''>4) <fes' fes''>16([ <ges' ees'' ges''>16] | % m.19
  <aes' fes'' aes''>8[ <ges' ees'' ges''>8 <fes' des'' fes''>8 <ees' ces'' ees''>8 <des' bes' des''>8 <ces' aes' ces''>8)] \bar "||" \once \override Score.RehearsalMark.break-visibility = #begin-of-line-invisible \mark \markup { \musicglyph "scripts.ufermata" } | % m.20

  % Page 2, System 1 (m. 21-24) — Più Adagio
  \key ees \minor
  \tempo "Più Adagio" 4. = 28
  \tag #'layout {
    \voiceOne
    r8 <ges' bes'>8[(\< bes8_. <aes' ces''>8\! ces'8_.\> <f' aes'>8])\! | % m.21
    s8 <f'' aes''>4(\< <ges'' bes''>4\!\> <ees'' ges''>8)\! | % m.22
    s8 <ges' bes'>8[( ges8_. <ces' ees' f'>8 f8_. <ces' ees' f'>8)] | % m.23
    s8 <aes' ces'' ees''>4( <bes' des'' ees''>4 <aes' ces'' des''>8) | % m.24
  }
  \tag #'midi {
    \voiceOne
    r8 <ges' bes'>4(\< <aes' ces''>4\!\> <f' aes'>8)\! | % m.21
    s8 <f'' aes''>4(\< <ges'' bes''>4\!\> <ees'' ges''>8)\! | % m.22
    s8 <ges' bes'>4( <ces' ees' f'>4 <ces' ees' f'>8) | % m.23
    r8 <aes' ces'' ees''>4( <bes' des'' ees''>4 <aes' ces'' des''>8) | % m.24
  }

  % Page 2, System 2 (m. 25-27)
  \tag #'layout {
    s8 <bes c'! e'!>4(\< <bes c' f'>4\!\> <bes c'>8)\! | % m.25
  }
  \tag #'midi {
    r8 <bes c'! e'!>4(\< <bes c' f'>4\!\> <bes c'>8)\! | % m.25
  }
  f''4. f''4. \clef bass | % m.26
  \tag #'layout {
    s8 <bes c'! e'!>4( <bes ees' ges'>4-> <ees ges c'!>8) \clef treble | % m.27
  }
  \tag #'midi {
    r8 <bes c'! e'!>4( <bes ees' ges'>4-> <ees ges c'!>8) \clef treble | % m.27
  }

  % Page 2, System 3 (m. 28-30)
  f''4. <bes' d''!>4. | % m.28
  \tag #'layout {
    r8 <ges' bes'>8[(\< bes8_. <aes' ces''!>8\! ces'8_.\> <fes' aes'>8])\! | % m.29
    s8 <bes' des'' fes'' aes''>4(\< <des'' g''! bes''>4\!\> <ees' bes' des''>8)\! | % m.30
  }
  \tag #'midi {
    r8 <ges' bes'>4(\< <aes' ces''!>4\!\> <fes' aes'>8)\! | % m.29
    s8 <bes' des'' fes'' aes''>4(\< <des'' g''! bes''>4\!\> <ees' bes' des''>8)\! | % m.30
  }

  % Page 2, System 4 (m. 31-33)
  \tag #'layout {
    s8 <c'! ees' ges'!>4( <ces'! ees' ges'>4 <ces' ees' fes'>8) | % m.31
    s8 <bes' des'' fes'' aes''>4( <bes' des'' fes''>4 <bes' des'' ees''>8) | % m.32
    s8 <ces' d'!>4( <bes ees'>4 <ges bes>8) | % m.33
  }
  \tag #'midi {
    r8 <c'! ees' ges'!>4( <ces'! ees' ges'>4 <ces' ees' fes'>8) | % m.31
    r8 <bes' des'' fes'' aes''>4( <bes' des'' fes''>4 <bes' des'' ees''>8) | % m.32
    r8 <ces' d'!>4( <bes ees'>4 <ges bes>8) | % m.33
  }

  % Page 2, System 5 (m. 34-37)
  bes'4. bes'4. | % m.34
  \tag #'layout {
    s8 <ges' bes' fes''>4( <ges' bes' ees''>4 <ges' bes'>8) \clef bass | % m.35
  }
  \tag #'midi {
    r8 <ges' bes' fes''>4( <ges' bes' ees''>4 <ges' bes'>8) \clef bass | % m.35
  }
  \oneVoice
  <d! bes ces'>4.( <d! bes ces'>4. | % m.36
  \voiceOne
  des'!4 ces'!4 bes4) \clef treble \bar "||" | % m.37

  % Page 3, System 1 (m. 38-41) — Un poco più Andante
  \key ees \major
  \tempo "Un poco più Andante" 4. = 42
  \oneVoice
  s4 <ees'' g'' ees'''>8 <ees'' g'' ees'''>4 <aes ees' aes'>16([ <g g'>16] | % m.38
  <f f'>8[ ees'8] <ees'' g'' ees'''>8 <ees'' g'' ees'''>4 <bes bes'>16[ <c' c''>16] | % m.39
  s4 <ees'' g'' ees'''>8 <ees'' g'' ees'''>4 <aes ees' aes'>16[ <g g'>16)] | % m.40
  \voiceOne
  bes'8([ ees'8 \acciaccatura g'8 f'8] ees'8.[ g'16 bes'16 g''16)] | % m.41

  % Page 3, System 2 (m. 42-44)
  <f'' aes''>4( <d'' f''>8 <g' g''>4) <g'' bes''>8( | % m.42
  <f'' aes''>4 <ees'' f''>8 <ees'' g''>4 <c'' ees''>8 | % m.43
  <d'' f''>4 <c'' ees''>8 <d'' f''>4 <f'' a''!>8 | % m.44

  % Page 3, System 3 (m. 45-48)
  <ees'' g''>8[ <d'' f''>8 <c'' ees''>16 <bes' d''>16] <aes'! c''>8[ <g' bes'>8] bes'8) | % m.45
  <ees' ees''>4( <ees' ees''>8 <ees' ees''>4) <ees' ees''>8( | % m.46
  ees''4 ees''8 <ees' ees''>4) <ees' ees''>8( | % m.47
  <ees' ees''>4 <ees' ees''>8 <ees' ees''>4) <ees' ees''>8( | % m.48

  % Page 3, System 4 (m. 49-52)
  <ees' ees''>4 <ees' ees''>8 <ees' ees''>4) bes''8( | % m.49
  ees'''8.[ d'''16 ees'''16 c'''16] ees'''16[ bes''8 aes''8 g''16] | % m.50
  f''16[ ees''16 f''16 g''16] aes''8~ aes''8.) c''16([ d''16 f''16] | % m.51
  <ees' ees''>4 <ees' ees''>4 <ees' ees''>4 | % m.52

  % Page 3, System 5 (m. 53-57)
  ees''4 d''8~ d''4) <ees' ees''>8~^\markup { \italic "espressivo" }( | % m.53
  <ees' ees''>4 <ees' ees''>8~ <ees' ees''>4) ees''8~( | % m.54
  ees''4 d''8~ d''4.) | % m.55
  \oneVoice
  <ees' ees''>4 r8 r4. | % m.56
  \set Timing.measureLength = #(ly:make-moment 5/8)
  <g' ees'' g''>4.\fermata r4 \bar "|." | % m.57
}

rhLower = {
  \clef treble
  \key ees \major
  \time 6/8
  \mergeDifferentlyHeadedOn
  \mergeDifferentlyDottedOn

  % Page 1, System 1 (pickup + m. 1-4)
  \partial 8
  s8 | % m.0
  \voiceTwo
  \tag #'layout { ees''8[ d''8 c''8] bes'4 aes'16[ g'16] | }
  \tag #'midi   { s8 d''8 c''8 bes'4 aes'16 g'16 | } % m.1
  f'8[ ees'8 g'8] bes'4 bes'16[ c''16] | % m.2
  \tag #'layout { ees''8[ d''8 c''8] bes'4 aes'16[ g'16] | }
  \tag #'midi   { s8 d''8 c''8 bes'4 aes'16 g'16 | } % m.3
  bes'8[ ees'8 \acciaccatura g'8 f'8] ees'8.[ g'16 bes'16( g''16)] | % m.4

  % Page 1, System 2 (m. 5-8)
  aes'8[ c''8 f'8] bes'8.[ ees''16 bes'16 ees''16] | % m.5
  aes'8[ c''8 f'8] g'8[ bes'8 g'8] | % m.6
  s4. s4. | % m.7
  s4. s4 <c' ees'>16[ <d' f'>16] | % m.8

  % Page 1, System 3 (m. 9-12)
  \tag #'layout { ees''8[ d''8 c''8] bes'4 aes'16[ g'16] | }
  \tag #'midi   { s8 d''8 c''8 bes'4 aes'16 g'16 | } % m.9
  f'8[ ees'8 g'8] bes'4 bes'16[ c''16] | % m.10
  \tag #'layout { ees''8[ d''8 c''8] bes'4 a'!16[ g'16] | }
  \tag #'midi   { s8 d''8 c''8 bes'4 a'!16 g'16 | } % m.11
  a'!8[ bes'8 c''8] <f' bes' ees''>8.[ d''16 c''16 bes'16] | % m.12

  % Page 1, System 4 (m. 13-16)
  \tag #'layout { ees'''8[ d'''8 c'''8] <d'' bes''>8[ <c'' d'' aes''>8 <bes' g''>8] | }
  \tag #'midi   { s8 d'''8 c'''8 <d'' bes''>8 <c'' d'' aes''>8 <bes' g''>8 | } % m.13
  <aes' ees''>8[ g'16 f'16 ees'16 g'16] s4 ees'8 | % m.14
  \tag #'layout { ees''8[ d''8 c''8] bes'4 aes'!16[ g'16] | }
  \tag #'midi   { s8 d''8 c''8 bes'4 aes'!16 g'16 | } % m.15
  bes'8[ ees'8 \acciaccatura g'8 f'8] ees'4 s8 | % m.16

  % Page 1, System 5 (m. 17-20)
  s2. | % m.17
  s2. | % m.18
  s2. | % m.19
  s2. \bar "||" | % m.20

  % Page 2, System 1 (m. 21-24)
  \key ees \minor
  \tag #'layout {
    s8 <ges' bes'>4 <aes' ces''>4 <f' aes'>8 | % m.21
    aes8-. <f'' aes''>8[ bes'8-. <ges'' bes''>8 ces''8-. <ees'' ges''>8] | % m.22
    bes'8-. <ges' bes'>4 <ces' ees' f'>4 <ces' ees' f'>8 | % m.23
    r8 <aes' ces'' ees''>8[ f'8-. <bes' des'' ees''>8 ees'8-. <aes' ces'' des''>8] | % m.24
  }
  \tag #'midi {
    s4 bes8-. s8 ces'8-. s8 | % m.21
    aes8-. s8 bes'8-. s8 ces''8-. s8 | % m.22
    bes'8-. s8 ges8-. s8 f8-. s8 | % m.23
    s4 f'8-. s8 ees'8-. s8 | % m.24
  }

  % Page 2, System 2 (m. 25-27)
  \tag #'layout {
    r8 <bes c'! e'!>8[ e!8-. <bes c' f'>8 f8-. <bes c'>8] | % m.25
  }
  \tag #'midi {
    s4 e!8-. s8 f8-. s8 | % m.25
  }
  <<
    { \voiceTwo ees''8[( des''8 c''!8)] ees''4( des''8) }
    \new Voice { \voiceFour <f' a'!>4. <f' bes'>4. }
  >> \clef bass | % m.26
  \tag #'layout {
    r8 <bes c'! e'!>8[ e!8-. <bes ees' ges'>8 ges8-. <ees ges c'!>8] \clef treble | % m.27
  }
  \tag #'midi {
    s4 e!8-. s8 ges8-. s8 \clef treble | % m.27
  }

  % Page 2, System 3 (m. 28-30)
  <<
    { \voiceTwo ees''8[( des''8 c''!8)] <aes'! aes''!>8([ <ges' ges''>8 <f' f''>8)] }
    \new Voice { \voiceFour <f' a'!>4. s4. }
  >> | % m.28
  \tag #'layout {
    s8 <ges' bes'>4 <aes' ces''!>4 <fes' aes'>8 | % m.29
    aes8-. <bes' des'' fes'' aes''>8[ bes'8-. <des'' g''! bes''>8 bes'8-. <ees' bes' des''>8] | % m.30
  }
  \tag #'midi {
    s4 bes8-. s8 ces'8-. s8 | % m.29
    aes8-. s8 bes'8-. s8 bes'8-. s8 | % m.30
  }

  % Page 2, System 4 (m. 31-33)
  \tag #'layout {
    r8 <c'! ees' ges'!>8[ ges8-. <ces'! ees' ges'>8 ges8-. <ces' ees' fes'>8] | % m.31
    r8 <bes' des'' fes'' aes''>8[ bes'8-. <bes' des'' fes''>8 fes'8-. <bes' des'' ees''>8] | % m.32
    r8 <ces' d'!>8[ f!8-. <bes ees'>8 ees8-. <ges bes>8] | % m.33
  }
  \tag #'midi {
    s4 ges8-. s8 ges8-. s8 | % m.31
    s4 bes'8-. s8 fes'8-. s8 | % m.32
    s4 f!8-. s8 ees8-. s8 | % m.33
  }

  % Page 2, System 5 (m. 34-37)
  <<
    { \voiceTwo aes'8[( ges'8 f'8)] aes'4( ges'8) }
    \new Voice { \voiceFour <bes d'!>4. <bes ees'>4. }
  >> | % m.34
  \tag #'layout {
    r8 <ges' bes' fes''>8[ fes'8-. <ges' bes' ees''>8 ees'8-. <ges' bes'>8] \clef bass | % m.35
  }
  \tag #'midi {
    s4 fes'8-. s8 ees'8-. s8 \clef bass | % m.35
  }
  s4. s4. | % m.36
  <ees g! ees'>4. <ees g! ees'>4. \clef treble \bar "||" | % m.37

  % Page 3, System 1 (m. 38-41)
  \key ees \major
  <ees' g' ees''>8([ <d' d''>8 \lhS \voiceOne <c' ees' c''>8] <bes ees' bes'>4) s8 \rhS | % m.38
  \voiceTwo
  s4 \lhS \voiceOne <g ees' g'>8 <bes ees' bes'>4 s8 \rhS | % m.39
  \voiceTwo
  <ees' bes' ees''>8([ <d' d''>8 \lhS \voiceOne <c' ees' c''>8] <bes ees' bes'>4) s8 \rhS | % m.40
  \voiceTwo
  bes4 <aes d'>8 g4 g'8 | % m.41

  % Page 3, System 2 (m. 42-44)
  aes'8[ c''8 f'8] bes'8.[ ees''16 bes'16 ees''16] | % m.42
  aes'16[ ees''16 f''16 c''16 f'16 d''16] g'16[ d''16 ees''16 bes'16 g'16 bes'16] | % m.43
  f'16[ c''16 d''16 bes'16 ees'16 bes'16] f'16[ c''16 d''16 bes'16 a'!16 bes'16] | % m.44

  % Page 3, System 3 (m. 45-48)
  bes'16[ g'16 a'!16 f'16 g'16 f'16] ees'16[ c'16 d'16 bes16 <c' ees' aes'>16 <d' f'>16] | % m.45
  \tag #'layout { ees''8[ d''8 c''8] bes'4 aes'16[ g'16] | }
  \tag #'midi   { s8 d''8 c''8 bes'4 aes'16 g'16 | } % m.46
  f'8[ ees'8 g'8] bes'4 bes'16[ c''16] | % m.47
  \tag #'layout { ees''8[ d''8 c''8] bes'4 a'!16[ g'16] | }
  \tag #'midi   { s8 d''8 c''8 bes'4 a'!16 g'16 | } % m.48

  % Page 3, System 4 (m. 49-52)
  a'!8[ bes'8 c''8] bes'8.[ ees''16( d''16 c''16)] | % m.49
  ees''4 ees''8~ ees''16[ d''16 ees''16 c''16 ees''16 bes'16~] | % m.50
  bes'16[ aes'16 g'8 \lhS \voiceOne f'16 ees'16] f'16([ g'16] \rhS \voiceTwo bes'4) | % m.51
  \tag #'layout { ees''8[ d''8 c''8] bes'4 aes'!16[ g'16] | }
  \tag #'midi   { s8 d''8 c''8 bes'4 aes'!16 g'16 | } % m.52

  % Page 3, System 5 (m. 53-57)
  bes'8([ ees'8)] g'16([ f'16~] f'4) c''8( | % m.53
  bes'4 a'!8 aes'!4) <ees' g'>8( | % m.54
  bes'8[ ees'8 g'16 f'16~] f'4~ f'16[ ees'16)] | % m.55
  s4. s4. | % m.56
  \set Timing.measureLength = #(ly:make-moment 5/8)
  s4. s4 \bar "|." | % m.57
}

dynamics = {
  \partial 8
  s8\p_\markup { \italic "dolce" } | % m.0
  s2. | % m.1
  s2. | % m.2
  s2. | % m.3
  s2. | % m.4
  s2. | % m.5
  s4. s4.\< | % m.6
  s4.\! s4.\> | % m.7
  s4.\! s4. | % m.8
  s2. | % m.9
  s2. | % m.10
  s4. s4.\< | % m.11
  s4.\! s4._\markup { \italic "dolce" }\< | % m.12
  s4.\! s4. | % m.13
  s2. | % m.14
  s4._\markup { \italic "dim." } s4. | % m.15
  s4. s4 s8\p | % m.16
  s2. | % m.17
  s4. s4 s8\< | % m.18
  s4.\! s4._\markup { \italic "rit molto." }\> | % m.19
  s4. s4.\! | % m.20
  % Page 2
  s4.\pp_\markup { \italic "sempre, ma molto espressivo" } s4. | % m.21
  s2. | % m.22
  s2. | % m.23
  s2. | % m.24
  s2. | % m.25
  s4.\pp s4. | % m.26
  s4.\p\< s4.\> | % m.27
  s4.\!\pp s4._\markup { \italic "rit. - - -" }\< | % m.28
  s4.\!\p s4. | % m.29
  s2. | % m.30
  s2. | % m.31
  s4.\< s4.\! | % m.32
  s2. | % m.33
  s4.\pp s4. | % m.34
  s4.\< s4.\! | % m.35
  s4.\pp s4. | % m.36
  s4.\> s4.\! | % m.37
  % Page 3
  \tag #'layout { s4._\markup { \italic "sempre" \dynamic pp \italic "e legatissimo" } s4. | }
  \tag #'midi   { s4.\pp s4. | } % m.38
  s2. | % m.39
  s2. | % m.40
  s4. s4 s8\< | % m.41
  s4.\!\> s4 s8\!\p | % m.42
  s2. | % m.43
  s4._\markup { \italic "tranquillo" }\> s4.\! | % m.44
  s4.\> s4.\! | % m.45
  s4._\markup { \italic "dolce" } s4. | % m.46
  s2. | % m.47
  s4. s4.\< | % m.48
  s4.\! s4._\markup { \italic "dolce" } | % m.49
  s2. | % m.50
  s4. s4 s8\< | % m.51
  s4.\!\> s4.\!_\markup { \italic "rit. dim." } | % m.52
  s4. s4 s8\rf\> | % m.53
  s4 s8\! s4._\markup { \italic "dim. rit." } | % m.54
  s2. | % m.55
  s4.\pp s4. | % m.56
  \set Timing.measureLength = #(ly:make-moment 5/8)
  s4. s4 | % m.57
}

lhMusic = {
  \clef bass
  \key ees \major
  \time 6/8
  \mergeDifferentlyHeadedOn
  \mergeDifferentlyDottedOn

  % Page 1, System 1 (pickup + m. 1-4)
  \partial 8
  ees,8\sustainOn | % m.0
  <ees g>4 <ees g>8 <ees g>4\sustainOn ees,8 | % m.1
  <ees g>4\sustainOn <ees g>8\sustainOff <ees g>4\sustainOn g,,8 | % m.2
  <g, ees g>4\sustainOn <g, ees g>8 <g, ees g>4\sustainOn bes,,8 | % m.3
  <bes, g>4\sustainOn <bes, aes>8\sustainOff <ees g>4\sustainOn ees,8 | % m.4

  % Page 1, System 2 (m. 5-8)
  <ees c'>4\sustainOn <d aes>8 <ees bes>4\sustainOn ees,8 | % m.5
  <ees c'>4\sustainOn <d aes>8\sustainOff <ees bes>4\sustainOn <ees, ees>8\sustainOff | % m.6
  <bes, bes>8(_\markup { \italic "espr." }_\markup { \italic "col Ped." }[ <a,! a!>8 <g, g>8] <f, f>4) <ees, ees>16([ <d, d>16] | % m.7
  <f, f>4 <bes,, bes,>8) <bes,, bes,>4 <bes, aes>8 | % m.8

  % Page 1, System 3 (m. 9-12)
  <ees, g>4\arpeggio\sustainOn <ees g>8 <ees g>4\sustainOn ees,8 | % m.9
  <ees g>4\sustainOn <ees g>8\sustainOff <ees g>4\sustainOn c,8\sustainOn | % m.10
  <c g>4 <c g>8 <c g>4 f,8\sustainOn | % m.11
  <f c'>4 <f a!>8\sustainOff <bes, bes>4\sustainOn <bes d' aes'!>8\sustainOn | % m.12

  % Page 1, System 4 (m. 13-16)
  <ees bes g'>4(\arpeggio\sustainOn <ees bes g'>4\arpeggio <ees bes>4)\sustainOff | % m.13
  <ees bes>4( <ees g>4 <ees, ees g>4)\sustainOn | % m.14
  <a,! ees g>4(\sustainOn <bes, ees g>4\sustainOn <c ees g>4\sustainOn | % m.15
  <bes, g>4\sustainOn <bes, aes>8\sustainOff <ees g>4) <fes, fes>16(_\markup { \italic "senza Ped." }[ <ges, ges>16] | % m.16

  % Page 1, System 5 (m. 17-20)
  <aes, aes>8[ <ges, ges>8 <fes, fes>8] <ees, ees>4) <des, des>16(_\markup { \italic "col Ped." }[ <ces, ces>16] | % m.17
  <bes,, bes,>8[ <aes,, aes,>8 <ces, ces>8] ees,4) <ees des'>8( | % m.18
  <ees ces'>4 <ees bes>8 <ees ees'>4) <des, des>8( | % m.19
  <bes,, bes,>4 <g,,! g,!>4 <aes,, aes,>4) \bar "||" | % m.20

  % Page 2, System 1 (m. 21-24)
  \key ees \minor
  bes,,16([\sustainOn bes,16 ees16 ges16)] r8 bes,,16([\sustainOn bes,16 f16 aes16)] r8 | % m.21
  bes,,16([\sustainOn bes,16 d!16 f16)] r8 bes,,16([\sustainOn bes,16 ees16 ges16)] r8 | % m.22
  bes,,16([\sustainOn bes,16 ces16 ees16)] r8 aes,,16([\sustainOn aes,16 ces16 ees16)] r8 | % m.23
  aes,,16([\sustainOn aes,16 bes,16 des16)] r8 ges,,16([\sustainOn ges,16 bes,16 des16)] r8 | % m.24

  % Page 2, System 2 (m. 25-27)
  ges,,16([\sustainOn ges,16 bes,16 c!16)] r8 f,,16([\sustainOn f,16 bes,16 c!16)] r8\sustainOff | % m.25
  <<
    { \voiceOne f4. f4. }
    \new Voice { \voiceThree ees8[( des8 c!8)] ees4( des8) }
    \new Voice { \voiceTwo <f, a,!>4. <f, bes,>4. }
  >> | % m.26
  ges,,16([\sustainOn ges,16 bes,16 c!16)] r8 c,,!16([\sustainOn c,!16 ees,16 ges,16)] r8\sustainOff | % m.27

  % Page 2, System 3 (m. 28-30)
  <<
    { \voiceOne f4. <bes, d!>4. }
    \new Voice { \voiceThree ees8[( des8 c!8)] s4. }
    \new Voice { \voiceTwo <f, a,!>4. <aes,! aes!>8([ <ges, ges>8 <f, f>8)] }
  >> | % m.28
  ees,16([\sustainOn bes,16 ees16 ges16)] r8 bes,,16([\sustainOn bes,16 des16 fes16)] r8 | % m.29
  bes,,16([\sustainOn bes,16 des16 fes16)] r8 <\parenthesize ees,, ees,>16([\sustainOn bes,16 ees16 g!16)] r8 | % m.30

  % Page 2, System 4 (m. 31-33)
  aes,,16([\sustainOn ees,16 aes,16 c!16)] r8 aes,,16([\sustainOn ees,16 aes,16 ces!16)] r8\sustainOff | % m.31
  bes,,16([\sustainOn bes,16 des16 fes16)] r8 g,,!16([\sustainOn g,!16 bes,16 ees16)] r8\sustainOff | % m.32
  aes,,16([\sustainOn ees,16 aes,16 ces16)] r8 ges,,!16([\sustainOn ees,16 ges,16 bes,16)] r8\sustainOff | % m.33

  % Page 2, System 5 (m. 34-37)
  <<
    { \voiceOne bes4. s4. }
    \new Voice { \voiceThree aes8[( ges8 f8)] aes4( ges8) }
    \new Voice { \voiceTwo <bes, d!>4. <bes, ees>4. }
  >> | % m.34
  bes,,16([\sustainOn bes,16 des16 fes16)] r8 bes,,16([\sustainOn bes,16 des16 ees16)] r8\sustainOff | % m.35
  <<
    { \voiceOne bes,4.( bes,4. | des!4 ces!4 bes,4) }
    \new Voice { \voiceTwo aes,4(\< ges,4\> f,4)\! | ees,4. ees,4. }
  >> \bar "||" | % m.36-37

  % Page 3, System 1 (m. 38-41)
  \key ees \major
  \oneVoice
  <ees, bes, g>4\arpeggio_\markup { \italic "col Ped. come prima" } \clef treble s8 s4 \clef bass <ees, bes, ees>8 | % m.38
  <ees, bes, g>8[ ees8] \clef treble s8 s4 \clef bass <g, ees>8 | % m.39
  <g, ees>4 \clef treble s8 s4 \clef bass <bes,, bes,>8 | % m.40
  <bes, ees g>4 <bes,, bes,>8 <ees, bes,>4 ees,8 | % m.41

  % Page 3, System 2 (m. 42-44)
  <ees c'>4 <d aes>8 <ees bes>4 ees,8 | % m.42
  <ees c'>4 <d aes>8 <ees bes>4 <ees, ees>8( | % m.43
  <bes, bes>8[ <a,! a!>8 <g, bes, g>8] <f, bes, f>4) <ees, ees>16([ <d, d>16)] | % m.44

  % Page 3, System 3 (m. 45-48)
  <f, f>4 <bes,, bes,>8 <bes,, bes,>4 << { \voiceOne bes,16([ aes16)] } \new Voice { \voiceTwo bes,8 } >> | % m.45
  <ees, g>4\arpeggio <ees g>8 <ees g>4 ees,8 | % m.46
  <ees g>4 <ees g>8 <ees g>4 c,8 | % m.47
  <c g>4 <c g>8 <c g>4 f,8 | % m.48

  % Page 3, System 4 (m. 49-52)
  <d fis c'>4 <d fis a!>8 <g, g>4 <bes d' aes'!>8 | % m.49
  <ees bes g'>4\arpeggio <ees bes g'>8\arpeggio <ees bes g'>4\arpeggio <ees bes>8 | % m.50
  <ees bes>4 \voiceTwo <ees bes>8\arpeggio <ees g>4\arpeggio \oneVoice <aes, ees~ g~>8 | % m.51
  <a,! ees g>4 <bes, ees g>4 <c ees g>4 | % m.52

  % Page 3, System 5 (m. 53-57)
  <bes, g>4 <bes, aes>8~( <bes, aes>4) <aes, ees c'>8~(\arpeggio | % m.53
  <aes, ees c'>4 <c ees>8~ <c ees>4) <bes, g>8~( | % m.54
  <bes, g>4 <bes, aes>8~ <bes, aes>4.) | % m.55
  <ees g>4\sustainOn r8 << { \voiceOne <bes, g bes>4 r8 } \new Voice { \voiceTwo <ees,, ees,>4 r8 } >> | % m.56
  \set Timing.measureLength = #(ly:make-moment 5/8)
  <ees g ees'>4.\fermata r4 \bar "|." | % m.57
}

music = \new PianoStaff <<
  \new Staff = "right" <<
    \new Voice = "rh1" \rhUpper
    \new Voice = "rh2" \rhLower
  >>
  \new Dynamics \dynamics
  \new Staff = "left" \lhMusic
>>

\score {
  \keepWithTag #'layout \music
  \layout { }
}

\score {
  \unfoldRepeats \keepWithTag #'midi \music
  \midi {
    \tempo 4. = 38
  }
}
