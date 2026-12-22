\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 48"
  subtitle = "Triller-Uebung (Trill-Exercise)"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

\paper {
  max-systems-per-page = 6
}

upper = {
  \clef treble
  \key aes \major
  \time 4/4
  \tempo "Allegro commodo" 4 = 116

  \repeat volta 2 {
    % Page 47 (b6_p21), System 1 (m. 1-3)
    \grace { s16 s16 } <ees' aes' c'' ees''>8-.\f r8 <ees'' aes'' c''' ees'''>8-. r8 r8 \grace { s16 s16 } r8 <ees' aes' c'' ees''>8-.[ <ees' g' des'' ees''>8-.] | % m.1
    \grace { s16 s16 } <ees' aes' c'' ees''>8-. r8 <ees'' aes'' c''' ees'''>8-. r8 r8 \grace { s16 s16 } r8 <ees' aes' c'' ees''>8-.[ <ees' g' des'' ees''>8-.] | % m.2
    <ees' aes' c'' ees''>8 r8 <ees'' aes'' c''' ees'''>8 r8 <c'' ees'' aes'' c'''>8 r8 <aes' c'' ees'' aes''>8 r8 | % m.3

    % System 2 (m. 4-6)
    <<
      { \voiceOne g''4->( f''8) r8 \grace s8 r2 }
      \new Voice { \voiceTwo <bes' des'' ees''>4. s8 \grace s8 s2 }
    >> \oneVoice | % m.4
    \grace s8 <ees' g' des'' ees''>8-. r8 <ees'' g'' des''' ees'''>8-. r8 r8 \grace { s16 s16 } r8 <ees' g' bes' des''>8-.[ <ees' g' bes' des''>8-.] | % m.5
    \grace { s16 s16 } <ees' g' des'' ees''>8-. r8 <ees'' g'' des''' ees'''>8-. r8 r8 \grace { s16 s16 } r8 <ees' g' bes' des''>8-.[ <ees' g' bes' des''>8-.] | % m.6

    % System 3 (m. 7-8)
    <ees' g' des'' ees''>8 r8 <ees'' g'' des''' ees'''>8 r8 \grace { s16 s16 } <bes' des'' g'' bes''>8 r8 <g' bes' des'' g''>8 r8 | % m.7
    <des'' ees'' aes''>2\>( <c'' ees'' aes''>8-.\!) r8 r4 | % m.8

    % System 4 (m. 9-10)
    <des'' f'' aes'' des'''>8 r8 <f'' aes'' des''' f'''>8 r8 \grace s8 r4 <des'' f'' aes'' des'''>8 r8 | % m.9
    \grace s8 <c'' ees'' aes'' c'''>8 r8 <aes' c'' ees'' aes''>8 r8 \grace { s16 s16 } r4 <ees' aes' c'' ees''>8 r8 | % m.10

    % System 5 (m. 11-13)
    <des'' f'' aes'' des'''>8 r8 <f'' aes'' des''' f'''>8 r8 \grace s8 r4 <des'' f'' aes'' des'''>8 r8 | % m.11
    \grace s8 <c'' ees'' aes'' c'''>8 r8 <aes' c'' ees'' aes''>8 r8 \grace { s16 s16 } r4 <ees' aes' c'' ees''>8 r8 | % m.12
    \grace { s16 s16 } <d''! f'' aes'' d'''!>8 r8 <f'' aes'' d''' f'''>8 r8 <d'' f'' aes'' d'''>8 r8 \grace { s16 s16 } <bes' d'' f'' aes''>8 r8 | % m.13

    % System 6 (m. 14-16)
    <bes' ees'' g'' bes''>8 r8 <ees'' g'' bes'' ees'''>8 \grace s8 r8 \grace { s16 s16 } <c'' ees'' aes'' c'''>8 r8 <ees'' aes'' c''' ees'''>8 \grace s8 r8 | % m.14
    <bes' ees'' g'' bes''>8 r8 <ees'' g'' bes'' ees'''>8 r8 \grace s8 <bes' d''! f'' bes''>8 r8 <bes' d'' aes'' d'''!>8 r8 | % m.15
    <ees'' g'' bes'' ees'''>8 r8 <g' bes' ees'' g''>8 r8 <g bes ees' g'>8 r8 r4 | % m.16
  }

  \repeat volta 2 {
    % Page 48 (b6_p22), System 1 (m. 17-19)
    \clef treble
    \grace { ees'16[\p f'16] } ees'2\startTrillSpan \acciaccatura d'!8 \tuplet 6/4 { ees'16\stopTrillSpan f' g' aes' bes' c'' } \tuplet 6/4 { des''!16 ees'' f'' g'' aes'' bes'' } | % m.17
    \grace { c'''16[ des'''16] } c'''2\startTrillSpan \acciaccatura b''!8 \tuplet 6/4 { c'''16\stopTrillSpan des''' ees''' \ottava #1 f''' g''' aes''' } \tuplet 6/4 { bes'''16 c'''' bes''' aes''' g''' f''' } | % m.18
    \grace { ees'''16[_\markup { \italic "cresc." } f'''16] } ees'''2\startTrillSpan \grace { d'''!16[ ees'''16] } \tuplet 6/4 { f'''16\stopTrillSpan g''' aes''' bes''' c'''' des''''! } \tuplet 6/4 { ees''''16 f'''' ees'''' des'''' c'''' bes''' } | % m.19

    % System 2 (m. 20-21)
    c''''2\startTrillSpan \acciaccatura bes'''8 \tuplet 6/4 { c''''16\stopTrillSpan des'''' ees'''' des'''' c'''' bes''' } \tuplet 6/4 { aes'''16 g''' f''' ees''' des''' c''' } \ottava #0 | % m.20
    ges''2\startTrillSpan \acciaccatura f''8 \tuplet 6/4 { ges''16\stopTrillSpan aes'' bes'' aes'' ges'' f'' } \tuplet 6/4 { ees''16 des'' c'' bes' aes' ges' } | % m.21

    % System 3 (m. 22-23)
    \tuplet 6/4 { f'16 ges' g'! aes' a'! bes' } \tuplet 6/4 { b'!16 c'' des'' d''! ees'' e''! } \tuplet 6/4 { f''16_\markup { \italic "cresc." } ges'' g''! aes'' a''! bes'' } \tuplet 6/4 { b''!16 c''' des''' d'''! ees''' e'''! } | % m.22
    \ottava #1 \tuplet 6/4 { f'''16 ges''' g'''! aes''' a'''! bes''' } \tuplet 6/4 { b'''!16 c'''' des'''' d''''! ees'''' e''''! } \tuplet 6/4 { f''''16\fz\> d'''' ces''''! aes'''! f''' d'''! } \ottava #0 \tuplet 6/4 { ces'''!16 aes'' f'' d''! ces''! aes'\! } | % m.23

    % System 4 (m. 24-25)
    \tuplet 6/4 { g'16\p_\markup { \italic "dolce." } bes' ees'' g'' bes'' c''' } \grace { bes''16[ c'''16] } \afterGrace bes''4\trill { a''!16[ bes''16] } \tuplet 6/4 { f''16 bes'' d'''! \ottava #1 f''' aes''' bes''' } \grace { aes'''16[ bes'''16] } \afterGrace aes'''4\trill { g'''!16[ aes'''16] } | % m.24
    \tuplet 6/4 { g'''16 aes'''! bes''' c'''' d''''! ees'''' } \acciaccatura f''''8 \afterGrace ees''''4\trill { d''''16[ ees''''16] } \tuplet 6/4 { d''''16 f'''' d'''' bes''' aes''' f''' } \ottava #0 \tuplet 6/4 { d'''!16 bes'' aes'' f'' d''! bes' } | % m.25

    % System 5 (m. 26-28)
    \tuplet 6/4 { g'16\pp bes' ees'' g'' bes'' c''' } \grace { bes''16[ c'''16] } \afterGrace bes''4\trill { a''!16[ bes''16] } \tuplet 6/4 { f''16 bes'' d'''! \ottava #1 f''' aes''' bes''' } \grace { aes'''16[ bes'''16] } \afterGrace aes'''4\trill { g'''!16[ aes'''16] } | % m.26
    \tuplet 6/4 { g'''16 aes'''! bes''' c'''' d''''! ees'''' } \acciaccatura f''''8 \afterGrace ees''''4\trill { d''''16[ ees''''16] } \tuplet 6/4 { d''''16 f'''' d'''' bes''' aes''' f''' } \ottava #0 \tuplet 6/4 { d'''!16 bes'' aes'' f'' d''! bes' } | % m.27
    g'8_\markup { \italic "cresc." } r8 <ees'' g'' bes'' ees'''>8 r8 <des' f'>8 r8 <des'' f'' aes'' des'''>8 r8 | % m.28

    % System 6 (m. 29-31)
    <ees' bes'>8 r8 <ees'' bes'' ees'''>8 r8 <ees' c''>8 r8 <ees'' aes'' c''' ees'''>8 r8 | % m.29
    <ees' des''!>8\f r8 <ees'' g'' des''' ees'''>8 r8 <g bes des' ees'>8\mf r8 r4 | % m.30
    R1 | % m.31

    % Page 49 (b6_p23), System 1 (m. 32-34) — Recapitulation
    \grace { s16 s16 } <ees' aes' c'' ees''>8-.\f r8 <ees'' aes'' c''' ees'''>8-. r8 r8 \grace { s16 s16 } r8 <ees' aes' c'' ees''>8-.[ <ees' g' des'' ees''>8-.] | % m.32
    \grace { s16 s16 } <ees' aes' c'' ees''>8-. r8 <ees'' aes'' c''' ees'''>8-. r8 r8 \grace { s16 s16 } r8 <ees' aes' c'' ees''>8-.[ <ees' g' des'' ees''>8-.] | % m.33
    <ees' aes' c'' ees''>8 r8 <ees'' aes'' c''' ees'''>8 r8 <c'' ees'' aes'' c'''>8 r8 <aes' c'' ees'' aes''>8 r8 | % m.34

    % System 2 (m. 35-37)
    <<
      { \voiceOne g''4->( f''8) r8 \grace s8 r2 }
      \new Voice { \voiceTwo <bes' des'' ees''>4. s8 \grace s8 s2 }
    >> \oneVoice | % m.35
    \grace s8 <ees' g' des'' ees''>8-. r8 <ees'' g'' des''' ees'''>8-. r8 r8 \grace { s16 s16 } r8 <ees' g' bes' des''>8-.[ <ees' g' bes' des''>8-.] | % m.36
    \grace { s16 s16 } <ees' g' des'' ees''>8-. r8 <ees'' g'' des''' ees'''>8-. r8 r8 \grace { s16 s16 } r8 <ees' g' bes' des''>8-.[ <ees' g' bes' des''>8-.] | % m.37

    % System 3 (m. 38-39)
    <ees' g' des'' ees''>8 r8 <ees'' g'' des''' ees'''>8 r8 \grace { s16 s16 } <bes' des'' g'' bes''>8 r8 <g' bes' des'' g''>8 r8 | % m.38
    <des'' ees'' aes''>2\>( <c'' ees'' aes''>8-.\!) r8 r4 | % m.39

    % System 4 (m. 40-42)
    <des'' f'' aes'' des'''>8 r8 <f'' aes'' des''' f'''>8 r8 \grace s8 r4 <des'' f'' aes'' des'''>8 r8 | % m.40
    \grace s8 <c'' ees'' aes'' c'''>8 r8 <aes' c'' ees'' aes''>8 r8 \grace { s16 s16 } r4 <ees' aes' c'' ees''>8 r8 | % m.41
    <des'' f'' aes'' des'''>8 r8 <f'' aes'' des''' f'''>8 r8 \grace s8 r4 <des'' f'' aes'' des'''>8 r8 | % m.42

    % System 5 (m. 43-44)
    \grace s8 <c'' ees'' aes'' c'''>8 r8 <aes' c'' ees'' aes''>8 r8 \grace { s16 s16 } r4 <ees' aes' c'' ees''>8 r8 | % m.43
    <d''! f'' aes'' d'''!>2\fz <des''! ees'' g'' des'''!>2\fz | % m.44

    % System 6 (m. 45-47)
    <c'' ees'' aes'' c'''>2\fz <aes' c'' ees'' aes''>8 r8 \grace s8 <bes' des'' f'' bes''>8 r8 | % m.45
    <ees' aes' c'' ees''>8\ff r8 \grace s8 <ees'' aes'' c''' ees'''>8 r8 <g bes des' ees'>8 r8 \grace s8 <g' bes' des'' ees''>8 r8 | % m.46
    <aes' c'' ees'' aes''>8 r8 <c' ees' aes' c''>8 r8 \clef bass <c ees aes>8 r8 r4 | % m.47
  }
}

lower = {
  \clef bass
  \key aes \major
  \time 4/4

  \repeat volta 2 {
    % Page 47 (b6_p21), System 1 (m. 1-3)
    \grace { aes16[\ff bes16] } aes2~\startTrillSpan aes8\stopTrillSpan \grace { g16[ aes16] } \tuplet 3/2 { c'16[ bes16 aes16] } \tuplet 6/4 { g16[ f16 ees16 des16 c16 bes,16] } | % m.1
    \grace { aes,16[ bes,16] } aes,2~\startTrillSpan aes,8\stopTrillSpan \grace { g,16[ aes,16] } \tuplet 3/2 { c16[ bes,16 aes,16] } \tuplet 6/4 { g,16[ f,16 ees,16 des,16 c,16 bes,,16] } | % m.2
    aes,,2~\startTrillSpan aes,,8\stopTrillSpan \tuplet 3/2 { g,,16[ aes,,16 bes,,16] } \tuplet 6/4 { c,16[ des,16 ees,16 f,16 g,16 aes,16] } | % m.3

    % System 2 (m. 4-6)
    ees,2\startTrillSpan \acciaccatura d,!8 \tuplet 6/4 { ees,16\stopTrillSpan[ f,16 g,16 aes,16 bes,16 c16] } \tuplet 6/4 { des!16[ ees16 f16 g16 aes16 bes16] } | % m.4
    \acciaccatura c'8 bes2~\startTrillSpan bes8\stopTrillSpan \grace { a!16[ bes16] } \tuplet 3/2 { des'16[ c'16 bes16] } \tuplet 6/4 { aes!16[ g16 f16 ees16 des16 c16] } | % m.5
    \grace { bes,16[ c16] } bes,2~\startTrillSpan bes,8\stopTrillSpan \grace { a,!16[ bes,16] } \tuplet 3/2 { des16[ c16 bes,16] } \tuplet 6/4 { aes,!16[ g,16 f,16 ees,16 des,16 c,16] } | % m.6

    % System 3 (m. 7-8)
    bes,,2\startTrillSpan \grace { a,,!16[ bes,,16] } \tuplet 6/4 { c,16\stopTrillSpan[ des,16 ees,16 f,16 g,16 aes,!16] } \tuplet 6/4 { bes,16[ c16 des16 ees16 f16 g16] } | % m.7
    \tuplet 6/4 { f16[ g16 f16 ees16 f16 g16] } \tuplet 6/4 { aes16[ bes16 c'16 bes16 aes16 g16] } \tuplet 6/4 { f16[ ees16 des16 c16 bes,16 aes,16] } \tuplet 6/4 { g,16[ aes,16 bes,16 c16 bes,16 aes,16] } | % m.8

    % System 4 (m. 9-10)
    des2\startTrillSpan \acciaccatura c8 \tuplet 6/4 { des16\stopTrillSpan[ ees16 f16 g16 aes16 bes16] } \clef treble \tuplet 6/4 { c'16[ des'16 ees'16 f'16 g'16 aes'16] } | % m.9
    \acciaccatura bes'8 aes'4.\startTrillSpan \grace { g'16[ aes'16] } \tuplet 3/2 { c''16\stopTrillSpan[ bes'16 aes'16] } \tuplet 6/4 { g'16[ f'16 ees'16 des'16 c'16 bes16] } \clef bass \tuplet 6/4 { aes16[ g16 f16 ees16 des16 c16] } | % m.10

    % System 5 (m. 11-13)
    des2\startTrillSpan \acciaccatura c8 \tuplet 6/4 { des16\stopTrillSpan[ ees16 f16 g16 aes16 bes16] } \clef treble \tuplet 6/4 { c'16[ des'16 ees'16 f'16 g'16 aes'16] } | % m.11
    \acciaccatura bes'8 aes'4.\startTrillSpan \grace { g'16[ aes'16] } \tuplet 3/2 { c''16\stopTrillSpan[ bes'16 aes'16] } \tuplet 6/4 { g'16[ f'16 ees'16 des'16 c'16 bes16] } \clef bass \tuplet 6/4 { aes16[ g16 f16 ees16 des16 c16] } | % m.12
    \grace { bes,16[ c16] } bes,2.\sf\startTrillSpan \grace { a,!16[ bes,16] } \tuplet 6/4 { bes,16\stopTrillSpan[ c16 bes,16 a,16 g,16 f,16] } | % m.13

    % System 6 (m. 14-16)
    ees,4.\startTrillSpan \acciaccatura d,!8 \tuplet 3/2 { ees,16\stopTrillSpan[ f,16 g,16] } \grace { aes,16[ bes,16] } aes,4.\startTrillSpan \acciaccatura g,8 \tuplet 3/2 { aes,16\stopTrillSpan[ g,16 f,16] } | % m.14
    bes,2\startTrillSpan \acciaccatura a,!8 \tuplet 3/2 { bes,16\stopTrillSpan[ c16 d!16] } ees32[ f32 g32 aes!32] \tuplet 6/4 { bes16[ c'16 bes16 aes16 g16 f16] } | % m.15
    \tuplet 6/4 { ees16[ d!16 ees16 g16 f16 ees16] } \tuplet 6/4 { d16[ c16 bes,16 aes,16 g,16 f,16] } ees,8 r8 r4 | % m.16
  }

  \repeat volta 2 {
    % Page 48 (b6_p22), System 1 (m. 17-19)
    \grace { s16 s16 } <ees,, ees,>8 r8 <bes des'!>8 r8 \grace s8 <g bes>8 r8 <bes des'>8 r8 | % m.17
    \grace { s16 s16 } <aes,, aes,>8 r8 <aes c' ees'>8 r8 \grace s8 <ees aes c'>8 r8 <aes c' ees'>8 r8 | % m.18
    \grace { s16 s16 } <g,, g,>8 r8 <g des' ees'>8 r8 \grace { s16 s16 } <ees g des'>8 r8 <g des' ees'>8 r8 | % m.19

    % System 2 (m. 20-21)
    <aes,, aes,>8 r8 <aes c' ees'>8 r8 \grace s8 <ees aes c'>8 r8 <aes c' ees'>8 r8 | % m.20
    <aes,, aes,>8 r8 \clef treble <ees' ges' aes' c''>8 r8 \grace s8 <c' ees' ges' aes'>8 r8 <aes c' ees' ges'>8 r8 \clef bass | % m.21

    % System 3 (m. 22-23)
    <des, des>8 r8 <aes des' f'>8 r8 <f aes des'>8 r8 <aes des' f'>8 r8 | % m.22
    <d,! d!>8 r8 <aes ces'! f'>8 r8 <ees, ees>8 r8 <aes ces' f'>8 r8 | % m.23

    % System 4 (m. 24-25)
    <ees, ees>8 r8 \grace { s16 s16 } <bes ees' g'>8 r8 <d,! d!>8 r8 \grace { s16 s16 } <bes f' aes'>8 r8 | % m.24
    <ees, ees>8 r8 \grace s8 <bes ees' g'>8 r8 <bes,, bes,>8 r8 <f aes bes d'!>8 r8 | % m.25

    % System 5 (m. 26-28)
    <ees, ees>8 r8 \grace { s16 s16 } <bes ees' g'>8 r8 <d,! d!>8 r8 \grace { s16 s16 } <bes f' aes'>8 r8 | % m.26
    <ees, ees>8 r8 \grace s8 <bes ees' g'>8 r8 <bes,, bes,>8 r8 <f aes bes d'!>8 r8 | % m.27
    \afterGrace ees,2(\startTrillSpan { d,!16\stopTrillSpan[ ees,16] } \afterGrace f,2\startTrillSpan { e,!16\stopTrillSpan[ f,16] } | % m.28

    % System 6 (m. 29-31)
    \afterGrace g,2\startTrillSpan { f,16\stopTrillSpan[ g,16] } \afterGrace aes,2)\startTrillSpan { g,16\stopTrillSpan[ aes,16] } | % m.29
    \afterGrace bes,2\startTrillSpan { a,!16\stopTrillSpan[ bes,16] } \tuplet 6/4 { ees,16[ f,16 ees,16 d,!16 ees,16 f,16] } \tuplet 6/4 { g,16[ aes,!16 bes,16 c16 des!16 ees16] } | % m.30
    \tuplet 6/4 { f16\<[ g16 aes16 bes16 c'16 des'16] } \clef treble \tuplet 6/4 { ees'16[ f'16 g'16 aes'16 bes'16 c''16] } \tuplet 6/4 { des''16[ c''16 bes'16 aes'16 g'16 f'16] } \tuplet 6/4 { ees'16[ des'16 c'16 bes16 aes16 g16]\! } \clef bass | % m.31

    % Page 49 (b6_p23), System 1 (m. 32-34) — Recapitulation
    \grace { aes16[ bes16] } aes2~\startTrillSpan aes8\stopTrillSpan \grace { g16[ aes16] } \tuplet 3/2 { c'16[ bes16 aes16] } \tuplet 6/4 { g16[ f16 ees16 des16 c16 bes,16] } | % m.32
    \grace { aes,16[ bes,16] } aes,2~\startTrillSpan aes,8\stopTrillSpan \grace { g,16[ aes,16] } \tuplet 3/2 { c16[ bes,16 aes,16] } \tuplet 6/4 { g,16[ f,16 ees,16 des,16 c,16 bes,,16] } | % m.33
    aes,,2~\startTrillSpan aes,,8\stopTrillSpan \tuplet 3/2 { g,,16[ aes,,16 bes,,16] } \tuplet 6/4 { c,16[ des,16 ees,16 f,16 g,16 aes,16] } | % m.34

    % System 2 (m. 35-37)
    ees,2\startTrillSpan \acciaccatura d,!8 \tuplet 6/4 { ees,16\stopTrillSpan[ f,16 g,16 aes,16 bes,16 c16] } \tuplet 6/4 { des!16[ ees16 f16 g16 aes16 bes16] } | % m.35
    \acciaccatura c'8 bes2~\startTrillSpan bes8\stopTrillSpan \grace { a!16[ bes16] } \tuplet 3/2 { des'16[ c'16 bes16] } \tuplet 6/4 { aes!16[ g16 f16 ees16 des16 c16] } | % m.36
    \grace { bes,16[ c16] } bes,2~\startTrillSpan bes,8\stopTrillSpan \grace { a,!16[ bes,16] } \tuplet 3/2 { des16[ c16 bes,16] } \tuplet 6/4 { aes,!16[ g,16 f,16 ees,16 des,16 c,16] } | % m.37

    % System 3 (m. 38-39)
    bes,,2\startTrillSpan \grace { a,,!16[ bes,,16] } \tuplet 6/4 { c,16\stopTrillSpan[ des,16 ees,16 f,16 g,16 aes,!16] } \tuplet 6/4 { bes,16[ c16 des16 ees16 f16 g16] } | % m.38
    \tuplet 6/4 { f16[ g16 f16 ees16 f16 g16] } \tuplet 6/4 { aes16[ bes16 c'16 bes16 aes16 g16] } \tuplet 6/4 { f16[ ees16 des16 c16 bes,16 aes,16] } \tuplet 6/4 { g,16[ aes,16 bes,16 c16 bes,16 aes,16] } | % m.39

    % System 4 (m. 40-42)
    des2\startTrillSpan \acciaccatura c8 \tuplet 6/4 { des16\stopTrillSpan[ ees16 f16 g16 aes16 bes16] } \clef treble \tuplet 6/4 { c'16[ des'16 ees'16 f'16 g'16 aes'16] } | % m.40
    \acciaccatura bes'8 aes'4.\startTrillSpan \grace { g'16[ aes'16] } \tuplet 3/2 { c''16\stopTrillSpan[ bes'16 aes'16] } \tuplet 6/4 { g'16[ f'16 ees'16 des'16 c'16 bes16] } \clef bass \tuplet 6/4 { aes16[ g16 f16 ees16 des16 c16] } | % m.41
    des2\startTrillSpan \acciaccatura c8 \tuplet 6/4 { des16\stopTrillSpan[ ees16 f16 g16 aes16 bes16] } \clef treble \tuplet 6/4 { c'16[ des'16 ees'16 f'16 g'16 aes'16] } | % m.42

    % System 5 (m. 43-44)
    \acciaccatura bes'8 aes'4.\startTrillSpan \grace { g'16[ aes'16] } \tuplet 3/2 { c''16\stopTrillSpan[ bes'16 aes'16] } \tuplet 6/4 { g'16[ f'16 ees'16 des'16 c'16 bes16] } \clef bass \tuplet 6/4 { aes16[ g16 f16 ees16 des16 c16] } | % m.43
    bes,4\trill \acciaccatura a,!8 \tuplet 6/4 { bes,16[ c16 bes,16 aes,!16 g,16 f,16] } ees,4\trill \acciaccatura d,!8 \tuplet 6/4 { ees,16[ f,16 ees,16 des,!16 c,16 bes,,16] } | % m.44

    % System 6 (m. 45-47)
    \tuplet 6/4 { aes,,16[ bes,,16 c,16 des,16 ees,16 f,16] } \tuplet 6/4 { g,16[ aes,16 bes,16 c16 bes,16 aes,16] } \tuplet 6/4 { des,16[ f,16 aes,16 bes,16 aes,16 bes,16] } \acciaccatura c8 \afterGrace bes,4\trill { aes,16[ bes,16] } | % m.45
    \tuplet 6/4 { ees,16[ aes,16 c16 des16 b,!16 c16] } \acciaccatura des8 \afterGrace c4\trill { b,16[ c16] } \tuplet 6/4 { ees,16[ g,16 bes,!16 c16 a,!16 bes,16] } \acciaccatura c8 \afterGrace bes,4\trill { a,16[ bes,16] } | % m.46
    \tuplet 6/4 { aes,16[ g,16 aes,16 c16 bes,16 aes,16] } \tuplet 6/4 { g,16[ f,16 ees,16 des,16 c,16 bes,,16] } aes,,8 r8 r4 | % m.47
  }
}

\score {
  \new PianoStaff <<
    \new Staff = "upper" \upper
    \new Staff = "lower" \lower
  >>
  \layout {}
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "upper" \upper
      \new Staff = "lower" \lower
    >>
  }
  \midi {
    \tempo 4 = 116
  }
}
