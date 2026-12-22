\version "2.26.0"

\header {
  title = "No. 11 (Polonaise)"
  subtitle = "Papillons, Op. 2"
  composer = "Robert Schumann (1810-1856)"
  source = "Augener's Edition, London (1900), rev. O. Thümer, Pl. 6220"
  license = "Public Domain"
  tagline = ##f
}

\paper {
  #(set-paper-size "a4")
  ragged-last-bottom = ##f
}

rightPolonaise = {
  \clef treble
  \key d \major
  \time 3/4
  \tempo "Vivo" 4 = 112

  % mm. 1-3 (Introduction)
  r8 <g' ais' b' g''>16 <g' ais' b' g''> <g' ais' b' g''>8-> <gis' b' d'' g''>16 <gis' b' d'' g''> <gis' b' d'' g''>8-> <a' c''! e'' g''>16 <a' c'' e'' g''> |
  <a' c''! e'' g''>8->^\markup { \italic "accel." } <ais' cis'' e'' g''>16 <ais' cis'' e'' g''> <ais' cis'' e'' g''>8-> <b' d'' f''! g''>16 <b' d'' f'' g''> <b' d'' f'' g''>8-> <d'' f'' g'' b''>8-.-> |
  <f'! b' d'' g'' b''>8->\> r8 r4 r4\! |

  % mm. 4-11 (repeat volta 2)
  \repeat volta 2 {
    % m. 4 (a tempo, p)
    <<
      { <a' g''>8\arpeggio(\p^\markup { \italic "a tempo" } fis''!16 f''!16 e''8) d''8-. cis''8-. b'8-. }
      \\
      { \hideNotes a'4 \unHideNotes s8 a'8 a' a' }
    >> |
    % m. 5
    <<
      { \acciaccatura { d''8 } b'8->( b'8) \acciaccatura { d''8 } b'8->( b'8) \acciaccatura { d''8 } b'8->( b'8) }
      \\
      { g'8 r8 g'8 r8 g'8 r8 }
    >> |
    % m. 6
    <a' d''>8. <a' d''>16 <a' d''>8(\< <b' d''> <cis'' e''> <d'' fis''>)\! |
    % m. 7
    <e'' g''>8(\> <d'' fis''>16 b'16 <a' cis''>8) <a' cis''>16 <b' d''> <a' cis''>4\! |
    % m. 8
    <<
      { <a' g''>8\arpeggio( fis''!16 f''!16 e''8) d''8-. cis''8-. b'8-. }
      \\
      { \hideNotes a'4 \unHideNotes s8 a'8 a' a' }
    >> |
    % m. 9
    <<
      { \acciaccatura { d''8 } b'8->( b'8) \acciaccatura { d''8 } b'8->( b'8) <fis' a'>8( <g' b'>8) }
      \\
      { g'8 r8 g'8 r8 <d' fis'>8\> <e' g'>8\! }
    >> |
    % m. 10 (4/4)
    \time 4/4
    <<
      { g''8(\sf fis''16 e''16) s4 g''8(\sf fis''16 e''16) b'8 cis''8 }
      \\
      { <a' cis''>4 <dis' fis'>8\> <e' g'>\! <a' cis''>4 <gis' a'>8 <gis' a'> }
    >> |
    % m. 11 (3/4)
    \time 3/4
    <<
      { e''8( eis''16 fis''16) e''8( eis''16 fis''16) e''8 r8 }
      \\
      { <a' cis''>8\< <b' d''> <a' cis''> <b' d''> <a' cis''>8\! r8 }
    >> |
  }

  \bar ".|:"
  % mm. 12-13 (mf)
  bes'16(\mf a' e' g'! a' g' b' d'') <g' g''>4-> |
  bes'16( a' e' g' a' g' b' d'') <g' g''>4-> |
  % m. 14 (12 sixteenth notes = 3/4)
  a''16( gis'' g'' fis'' f'' e'' d'' e'') d''16(\> b' a' b')\! |
  % m. 15 (12 sixteenth notes: 4+4+4; last beat rest + cross-staff pickup)
  ais'16( b' e' g' d' g' c' e') r16 bes'( b' cis'') |
  % m. 16 (pp)
  <bes d'>8\pp r8 \acciaccatura { a'8 } b'8-.-> <c' e'>-. \acciaccatura { e'8 } fis'8-.-> <a c'>-. |
  % m. 17
  <bes d'>8 r8 \acciaccatura { a''8 } b''8-.-> <e' bes'>-. \acciaccatura { cis''8 } d''8-.-> <e' g'>-. |
  % m. 18
  <ees' g'>8 <b' d''>16 <b' d''> <b' d''>8(\< <cis'' e''> <d'' f''> <ees'' g''>)\! |
  % m. 19
  <e''! g''>8(\> <ees'' g''>16 d''16 <cis'' e''>8) <cis'' e''>16 <d'' f''> <cis'' e''>4\! |
  % m. 20 (f)
  <a' cis''>8(\f <b' d''>8) <g'' b''>16( <f''! a''> <ees'' g''>8) <a' cis''>8-. <g'' b''>8-. |
  % m. 21
  <a' cis''>8( <b' d''>8) <g'' b''>16( <f'' a''> <ees'' g''>8) <a' cis''>8-. <g'' b''>8-. |
  % m. 22 (ff, 16th rest + 11 sixteenths = 3/4!)
  r16\ff <gis'' dis''' fis'''>16-> <g'' d''' f'''>-> <e'' b'' d'''>-> <d'' a'' c'''>-> <cis'' gis'' b''>-> <b' fis'' a''>-> <a' e'' g''>-> <gis' dis'' fis''>-> <g' d'' f''>-> <fis' cis'' e''>-> <e' b' d''>-> |
  % m. 23 (p19 s1 bar 1 — ascending chromatic 6ths + cadential chord)
  <ais' gis''>16 <b' a''> <cis'' ais''> <d'' b''> <dis'' c'''!> <e'' cis'''> <eis'' d'''>8 <g'' e'''>8-> <b' d''>8 |
  % m. 24 (mf, return of Theme A)
  <<
    { <a' g''>8\arpeggio(\mf fis''!16 f''!16 e''8) d''8-. cis''8-. b'8-. }
    \\
    { \hideNotes a'4 \unHideNotes s8 a'8 a' a' }
  >> |
  % m. 25
  <<
    { \acciaccatura { d''8 } b'8->( b'8) \acciaccatura { d''8 } b'8->( b'8) \acciaccatura { d''8 } b'8->( b'8) }
    \\
    { g'8 r8 g'8 r8 g'8 r8 }
  >> |
  % m. 26
  <a' d''>8. <a' d''>16 <a' d''>8(\< <b' d''> <cis'' e''> <d'' fis''>)\! |
  % m. 27
  <e'' g''>8(\> <d'' fis''>16 b'16 <a' cis''>8) <a' cis''>16 <b' d''> <a' cis''>4\! |
  % m. 28
  <<
    { <a' g''>8\arpeggio( fis''!16 f''!16 e''8) d''8-. cis''8-. b'8-. }
    \\
    { \hideNotes a'4 \unHideNotes s8 a'8 a' a' }
  >> |
  % m. 29
  <<
    { \acciaccatura { d''8 } b'8->( b'8) \acciaccatura { d''8 } b'8->( b'8) \acciaccatura { g''8 } <b' fis''>8-. \acciaccatura { g''8 } <b' fis''>8-. }
    \\
    { g'8 r8 g'8 r8 s4 }
  >> |
  % m. 30 (p)
  \acciaccatura { g''8 } <b' e''>8-.(\p\> \acciaccatura { g''8 } <b' e''>8-. \acciaccatura { fis''8 } <b' dis''>8-. \acciaccatura { fis''8 } <b' dis''>8-. \acciaccatura { fis''8 } <b' d''>8-. \acciaccatura { fis''8 } <b' d''>8-.)\! |
  % m. 31 (pp)
  r8 r16 <g'' b''>16->(\pp <b' d''>8 <a' cis''>8) r4 |

  % === Più lento (G major, p19 s3 - p20 s1) ===
  \key g \major
  \time 3/4
  \tempo "Più lento" 4 = 84

  % m. 32 (p e sempre legato)
  <<
    { g'''4(\p^\markup { \italic "e sempre legato" } fis'''4 e'''4 }
    \\
    { r8 g''8-> fis''4-> e''8~ }
  >> |
  % m. 33
  <<
    { d'''4 c'''4 b''4 }
    \\
    { e''8 d''4 c''4 b'8~ }
  >> |
  % m. 34
  <<
    { c'''4 b''4 d'''4 }
    \\
    { b'8 a'4 g'4 fis''8~ }
  >> |
  % m. 35
  <<
    { c'''4 b''4 a''4) }
    \\
    { fis''8 e''4 d''4 c''8 }
  >> |
  % m. 36
  <<
    { g'''4( fis'''4 e'''4 }
    \\
    { r8 g''8-> fis''4-> e''8~ }
  >> |
  % m. 37
  <<
    { d'''4 c'''4 b''4 }
    \\
    { e''8 d''4 c''4 b'8~ }
  >> |
  % m. 38
  <<
    { c'''4 b''4 d'''4 }
    \\
    { b'8 a'4 g'4 fis''8 }
  >> |
  % m. 39
  <<
    { g''4 g'''4 g'''4) }
    \\
    { r8 b'8 s4 b'4 }
  >> |
  % m. 40 (f sf — p19 s5 bar 1)
  <g' b' d'' g''>8\f ees''16\sf d''16 cis''8-. d''8-. c''8-. b'8-. |
  % m. 41 (p19 s5 bar 2 — 3/4)
  <<
    { \acciaccatura { c''8 } g'16 a' gis' a' c'' d'' c'' b' <b' g''>4 }
    \\
    { d'8 s4. s4 }
  >> |
  % m. 42 (p — p19 s5 bar 3)
  r8 \acciaccatura { gis'8 } a'8(\p \acciaccatura { eis''8 } fis''8) \acciaccatura { eis'8 } fis'8( \acciaccatura { gis'8 } a'8 \acciaccatura { gis'8 } a'8) |
  % m. 43 (p19 s5 bar 4)
  <fis' a'>8 \acciaccatura { gis'8 } a'8 \acciaccatura { gis'8 } a'8 r8 r4 |

  % m. 44 (p molto legato — p20 s1)
  \acciaccatura { f'''8 } <g'' g'''>8(\p^\markup { \italic "molto legato" } \acciaccatura { e'''8 } <fis'' fis'''> \acciaccatura { d'''8 } <e'' e'''> \acciaccatura { cis'''8 } <d'' d'''> \acciaccatura { b''8 } <c'' c'''> \acciaccatura { a''8 } <b' b''>) |
  % m. 45
  \acciaccatura { g''8 } <aes' aes''>8( \acciaccatura { fis''8 } <g' g''> \acciaccatura { e''8 } <fis' fis''> \acciaccatura { dis''8 } <e' e''> \acciaccatura { cis''8 } <d' d''> \acciaccatura { b'8 } <c' c''>) |
  % m. 46
  \acciaccatura { dis''8 } <e' e''>8( \acciaccatura { cis''8 } <d' d''> \acciaccatura { d'''8 } <e'' e'''> \acciaccatura { c'''8 } <d'' d'''> \acciaccatura { a''8 } <b' b''> \acciaccatura { fis''8 } <g' g''>) |
  % m. 47 (ritenuto)
  <a' a''>8(\<^\markup { \italic "ritenuto" } <g' g''> <g' g''>4)\! r4 |

  % === in Tempo vivo (D major — p20 s2 - s5) ===
  \key d \major
  \time 3/4
  \tempo "in Tempo vivo" 4 = 112

  % m. 48 (mf, sf)
  bes'16(\mf a' e' g'! a' g' b' d'') <g' g''>4->\sf |
  % m. 49
  bes'16( a' e' g' a' g' b' d'') <g' g''>4->\sf |
  % m. 50
  a''16( gis'' g'' fis'' f'' e'' d'' e'') d''16(\> b' a' b')\! |
  % m. 51
  ais'16( b' e' g' d' g' c' e') r16 bes'( b' cis'') |
  % m. 52 (pp)
  <bes d'>8\pp r8 \acciaccatura { a'8 } b'8-.-> <c' e'>-. \acciaccatura { e'8 } fis'8-.-> <a c'>-. |
  % m. 53
  <bes d'>8 r8 \acciaccatura { a''8 } b''8-.-> <e' bes'>-. \acciaccatura { cis''8 } d''8-.-> <e' g'>-. |
  % m. 54
  <ees' g'>8 <b' d''>16 <b' d''> <b' d''>8(\< <cis'' e''> <d'' f''> <ees'' g''>)\! |
  % m. 55
  <e''! g''>8(\> <ees'' g''>16 d''16 <cis'' e''>8) <cis'' e''>16 <d'' f''> <cis'' e''>4\! |
  % m. 56 (f)
  <a' cis''>8(\f <b' d''>8) <g'' b''>16( <f''! a''> <ees'' g''>8) <a' cis''>8-. <g'' b''>8-. |
  % m. 57
  <a' cis''>8( <b' d''>8) <g'' b''>16( <f'' a''> <ees'' g''>8) <a' cis''>8-. <g'' b''>8-. |
  % m. 58 (ff)
  r16\ff <gis'' dis''' fis'''>16-> <g'' d''' f'''>-> <e'' b'' d'''>-> <d'' a'' c'''>-> <cis'' gis'' b''>-> <b' fis'' a''>-> <a' e'' g''>-> <gis' dis'' fis''>-> <g' d'' f''>-> <fis' cis'' e''>-> <e' b' d''>-> |
  % m. 59
  <ais' gis''>16 <b' a''> <cis'' ais''> <d'' b''> <dis'' c'''!> <e'' cis'''> <eis'' d'''>8 <g'' e'''>8-> <b' d''>8 |
  % m. 60
  <<
    { <a' g''>8\arpeggio( fis''!16 f''!16 e''8) d''8-. cis''8-. b'8-. }
    \\
    { \hideNotes a'4 \unHideNotes s8 a'8 a' a' }
  >> |
  % m. 61
  <<
    { \acciaccatura { d''8 } b'8->( b'8) \acciaccatura { d''8 } b'8->( b'8) \acciaccatura { d''8 } b'8->( b'8) }
    \\
    { g'8 r8 g'8 r8 g'8 r8 }
  >> |
  % m. 62
  <a' d''>8. <a' d''>16 <a' d''>8(\< <b' d''> <cis'' e''> <d'' fis''>)\! |
  % m. 63
  <e'' g''>8(\> <d'' fis''>16 b'16 <a' cis''>8) <a' cis''>16 <b' d''> <a' cis''>4\! |
  % m. 64
  <<
    { <a' g''>8\arpeggio( fis''!16 f''!16 e''8) d''8-. cis''8-. b'8-. }
    \\
    { \hideNotes a'4 \unHideNotes s8 a'8 a' a' }
  >> |
  % m. 65
  <<
    { \acciaccatura { d''8 } b'8->( b'8) \acciaccatura { d''8 } b'8->( b'8) \acciaccatura { g''8 } <b' fis''>8-. \acciaccatura { g''8 } <b' fis''>8-. }
    \\
    { g'8 r8 g'8 r8 s4 }
  >> |
  % m. 66 (p)
  \acciaccatura { g''8 } <b' e''>8-.(\p\> \acciaccatura { g''8 } <b' e''>8-. \acciaccatura { fis''8 } <b' dis''>8-. \acciaccatura { fis''8 } <b' dis''>8-. \acciaccatura { fis''8 } <b' d''>8-. \acciaccatura { fis''8 } <b' d''>8-.)\! |
  % m. 67 (pp)
  r8 r16 <g'' b''>16->(\pp <b' d''>8 <a' cis''>8) r4 |
}

leftPolonaise = {
  \clef bass
  \key d \major
  \time 3/4

  % mm. 1-3 (Introduction)
  <d,, d,>8\sf\sustainOn <g ais b>16 <g ais b> <g ais b>8\sustainOff <gis b d'>16 <gis b d'> <gis b d'>8 <a c'! e'>16 <a c' e'> |
  <a c'! e'>8 <ais cis' e'>16 <ais cis' e'> <ais cis' e'>8 <b d' f'!>16 <b d' f'> <b d' f'>8 <g g'>8-.-> |
  g,8-. <d f! b>16 <d f b> g8-. <d f b>16 <d f b> g8-. <d f b>16 <d f b> |

  % mm. 4-11
  \repeat volta 2 {
    % m. 4
    a,8-.\sustainOn <a e'>4-> <a e'>16\sustainOff <a e'> <a e'>8 <a e'> |
    % m. 5
    <d b>8 <b fis'> <e a> <a e'> <d b> <b fis'> |
    % m. 6
    <d fis d'>8.\sustainOn <d fis d'>16 <d fis d'>8 <e a e'>\sustainOff \clef treble <d' fis'> <d' fis' a'> |
    % m. 7
    << { <e' g'>8 <d' fis'> } \\ { a4 } >> <a e'>8. <a d' fis'>16 <a e'>4 \clef bass |
    % m. 8
    a,8-.\sustainOn <a e'>4-> <a e'>16\sustainOff <a e'> <a e'>8 <a e'> |
    % m. 9
    <d b>8 <b fis'> <d b fis'> r8 <d b> <cis a> |
    % m. 10 (4/4)
    \time 4/4
    <a, a>4 <b, b>8 <cis cis'> <d d'>4 <dis! b>8 <d c'> |
    % m. 11 (3/4)
    \time 3/4
    <d d'>8 <a, a> <d a> a, d, r8 |
  }

  \bar ".|:"
  % m. 12
  <f! d'>8\sustainOn g,4 <b f'>8\sustainOff <b f'> <b f'> |
  % m. 13
  <g e'>8\sustainOn g,4 <c' g'>8\sustainOff <c' g'> <c' g'> |
  % m. 14
  d8 <g b> e <g b> f! <g b> |
  % m. 15
  d8\sustainOn <g b> r8 g\sustainOff r8 g, |
  % m. 16 (3/4)
  g,8 g,16 g,, g,16 a, bes, c! d8-. g,,8-. |
  % m. 17
  g,8 g16 g, g16 a bes c'! d'8-. d8-. |
  % m. 18 (sg_p18_0.77_0.96_L)
  \clef treble <bes ees'>8\sustainOn <bes ees'>16 <bes ees'> <bes ees'>8 <bes f'>\sustainOff <c' g'> <d' aes'> |
  % m. 19
  <ees' aes'>8 <d' g'> <e! bes>8. <e bes>16 <e bes>4 \clef bass |
  % m. 20 (f)
  <bes, bes>8\sustainOn <f! d' f'> <f d' f'>-> r8 <b, g>8\sustainOff <b, d' f'>8 |
  % m. 21
  <bes, bes>8\sustainOn <f! d' f'> <f d' f'>-> r8 \clef treble <a, e!>8\sustainOff <a, e g>8 |
  % m. 22 (ff)
  \clef bass a,,8\sustainOn <e! g> c, <e g> e! <e g>\sustainOff |
  % m. 23
  d8\sustainOn <fis d'>8 d8\sustainOff <fis d'>8 r4 |
  % m. 24 (return of Theme A)
  <a, a>8\sustainOn <a e'>4-> <a e'>16\sustainOff <a e'> <a e'>8 <a e'> |
  % m. 25
  <d b>8 <b fis'> <e a> <a e'> <d b> <b fis'> |
  % m. 26
  <d fis d'>8.\sustainOn <d fis d'>16 <d fis d'>8 <e a e'>\sustainOff \clef treble <d' fis'> <d' fis' a'> |
  % m. 27
  << { <e' g'>8 <d' fis'> } \\ { a4 } >> <a e'>8. <a d' fis'>16 <a e'>4 \clef bass |
  % m. 28
  <a, a>8\sustainOn <a e'>4-> <a e'>16\sustainOff <a e'> <a e'>8 <a e'> |
  % m. 29
  <d b>8 <b fis'> <d b fis'> r8 \clef treble <d' g'>8 <d' g'>8 |
  % m. 30
  <a e'>8 <a e'> <gis dis'> <gis dis'> <g d'> <g d'> |
  % m. 31
  r4 \clef bass <d a d'>8 <d a>8 r4 |

  % === Più lento (G major) ===
  \key g \major
  \time 3/4

  % m. 32
  \clef treble g16\sustainOn g'8 d'16 g16 fis'8 cis'16 g16 f'!8 c'!16\sustainOff |
  % m. 33
  \clef bass g16\sustainOn g'8 d'16 g16 fis'8 cis'16 g16 f'!8 c'!16\sustainOff |
  % m. 34
  g16\sustainOn g'8 d'16 g16 fis'8 cis'16 g16 f'!8 c'!16\sustainOff |
  % m. 35
  g16\sustainOn g'8 d'16 g16 fis'8 cis'16 g16 f'!8 c'!16\sustainOff |
  % m. 36
  \clef treble g16\sustainOn g'8 d'16 g16 fis'8 cis'16 g16 f'!8 c'!16\sustainOff |
  % m. 37
  \clef bass g16\sustainOn g'8 d'16 g16 fis'8 cis'16 g16 f'!8 c'!16\sustainOff |
  % m. 38
  g16\sustainOn g'8 d'16 g16 fis'8 cis'16 g16 f'!8 c'!16\sustainOff |
  % m. 39
  g16\sustainOn bes8 g16 g8 \clef treble <ees g>8 <d fis>4\sustainOff \clef bass |
  % m. 40
  <ees bes>8 <ees bes>16 <ees bes> <cis gis>8 <cis gis> <d a> <d a> |
  % m. 41
  <g, d>8 <g b>8 <g b>8 <g b>8 <g b>4 |
  % m. 42
  <dis, ais,>8 <dis, ais,> <e, b,> <e, b,> <dis, ais,> <dis, ais,> |
  % m. 43
  <dis, ais,>8 <dis, ais,> <dis, ais,> r4. \clef treble |
  % Wait: m. 43 must be 3/4 (3*8 + r4. = 3.0) — OK! Let's verify m. 43 RH!
  % m. 44
  g16\sustainOn g'8 d'16 g16 fis'8 cis'16 g16 f'!8 c'!16\sustainOff |
  % m. 45
  \clef bass g16\sustainOn g'8 d'16 g16 fis'8 cis'16 g16 f'!8 c'!16\sustainOff |
  % m. 46
  g16\sustainOn g'8 d'16 g16 fis'8 cis'16 g16 f'!8 c'!16\sustainOff |
  % m. 47
  g16\sustainOn g'8 d'16 g16 g'8 d'16 g8\sustainOff r8 |

  % === in Tempo vivo (D major) ===
  \key d \major
  \time 3/4

  % m. 48
  <f! d'>8\sustainOn g,4 <b f'>8\sustainOff <b f'> <b f'> |
  % m. 49
  <g e'>8\sustainOn g,4 <c' g'>8\sustainOff <c' g'> <c' g'> |
  % m. 50
  d8 <g b> e <g b> f! <g b> |
  % m. 51
  d8\sustainOn <g b> r8 g\sustainOff r8 g, |
  % m. 52
  g,8 g,16 g,, g,16 a, bes, c! d8-. g,,8-. |
  % m. 53
  g,8 g16 g, g16 a bes c'! d'8-. d8-. |
  % m. 54
  \clef treble <bes ees'>8\sustainOn <bes ees'>16 <bes ees'> <bes ees'>8 <bes f'>\sustainOff <c' g'> <d' aes'> |
  % m. 55
  <ees' aes'>8 <d' g'> <e! bes>8. <e bes>16 <e bes>4 \clef bass |
  % m. 56 (f)
  <bes, bes>8\sustainOn <f! d' f'> <f d' f'>-> r8 <b, g>8\sustainOff <b, d' f'>8 |
  % m. 57
  <bes, bes>8\sustainOn <f! d' f'> <f d' f'>-> r8 \clef treble <a, e!>8\sustainOff <a, e g>8 |
  % m. 58 (ff)
  \clef bass a,,8\sustainOn <e! g> c, <e g> e! <e g>\sustainOff |
  % m. 59
  d8\sustainOn <fis d'>8 d8\sustainOff <fis d'>8 r4 |
  % m. 60
  <a, a>8\sustainOn <a e'>4-> <a e'>16\sustainOff <a e'> <a e'>8 <a e'> |
  % m. 61
  <d b>8 <b fis'> <e a> <a e'> <d b> <b fis'> |
  % m. 62
  <d fis d'>8.\sustainOn <d fis d'>16 <d fis d'>8 <e a e'>\sustainOff \clef treble <d' fis'> <d' fis' a'> |
  % m. 63
  << { <e' g'>8 <d' fis'> } \\ { a4 } >> <a e'>8. <a d' fis'>16 <a e'>4 \clef bass |
  % m. 64
  <a, a>8\sustainOn <a e'>4-> <a e'>16\sustainOff <a e'> <a e'>8 <a e'> |
  % m. 65
  <d b>8 <b fis'> <d b fis'> r8 \clef treble <d' g'>8 <d' g'>8 |
  % m. 66
  <a e'>8 <a e'> <gis dis'> <gis dis'> <g d'> <g d'> |
  % m. 67
  r4 \clef bass <d a d'>8 <d a>8 r4 |
}

\score {
  \new PianoStaff <<
    \new Staff = "right" { \rightPolonaise }
    \new Staff = "left" { \leftPolonaise }
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" { \rightPolonaise }
      \new Staff = "left" { \leftPolonaise }
    >>
  }
  \midi {
    \tempo 4 = 112
  }
}
