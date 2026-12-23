\version "2.26.0"

\header {
  title = "Deux Mélodies, Op. 3 — No. 2 (Andante non troppo)"
  composer = "Anton Rubinstein (1829-1894)"
  tagline = ##f
}

rh = {
  \clef treble
  \key b \major
  \time 3/4
  \tempo "Andante non troppo"

  % Page 7 (PDF p. 6), System 1: mm. 1-3
  <b' dis'' fis''>8\p <b' dis'' fis''>16 <b' dis'' fis''>16 <b' dis'' fis''>8 <b' dis'' fis''>16 <b' dis'' fis''>16 <b' dis'' fis''>8 <b' dis'' fis''>16 <b' dis'' fis''>16 | % m.1
  <b' dis'' fis''>8 <b' dis'' fis''>16 <b' dis'' fis''>16 <b' dis'' fis''>8 <b' dis'' fis''>16 <b' dis'' fis''>16 <b' dis'' fis''>8 <b' dis'' fis''>16 <b' dis'' fis''>16 | % m.2
  <b' cis'' gis''>8 <b' cis'' gis''>16 <b' cis'' gis''>16 <b' dis'' gis''>8 <b' dis'' gis''>16 <b' dis'' gis''>16 <b' dis'' gis''>8 <b' dis'' gis''>16 <b' dis'' gis''>16 | % m.3

  % System 2: mm. 4-6
  <b' d'' gis''>8 <b' d'' gis''>16 <b' d'' gis''>16 <b' d'' gis''>8 <b' d'' gis''>16 <b' d'' gis''>16 <b' d'' gis''>8 <b' d'' gis''>16 <b' d'' gis''>16 | % m.4
  <b' d'' gis''>8 <b' d'' gis''>16 <b' d'' gis''>16 <a' dis'' b''>8 <a' dis'' b''>16 <a' dis'' b''>16 <gis' b'>8 <gis' b'>16 <gis' b'>16 | % m.5
  <gis' b' gis''>8 <gis' b' gis''>16 <gis' b' gis''>16 <gis' b' gis''>8 <gis' b' gis''>16 <gis' b' gis''>16 <gis' b' gis''>8 <gis' b' gis''>16 <gis' b' gis''>16 | % m.6

  % System 3: mm. 7-9
  <gis' b' gis''>8 <gis' b' gis''>16 <gis' b' gis''>16 <gis' b' gis''>8 <gis' b' gis''>16 <gis' b' gis''>16 <ais' cis'' fis''>8 <ais' cis'' fis''>16 <ais' cis'' fis''>16 | % m.7
  r16 <b' dis'' gis'' b''>16 <b' dis'' fis''>16 <fis' b' dis''>16 <fis' b'>8 r8 <cis' fis' ais'>4 | % m.8
  <dis' b'>8 <fis' fis''>8 <fis' fis''>8 <fis' fis''>8 <eis' eis''>8 <e' e''>8 | % m.9

  % System 4: mm. 10-13
  r16 <dis' fis' b'>8 <b' dis'' fis''>8 <b' dis'' fis''>8 <fis'' b'' dis''' fis'''>8 <b' dis'' fis''>8 <dis' fis' b'>16 | % m.10
  r16 <f' g' b'>8 <g' b' d'' f''>8 <g' b' d'' f''>8 <b'' d''' f''' g'''>8 <g' b' d'' f''>8 <f' g' b'>16 | % m.11
  r16 <e' g' b'>8 <b' e'' g''>8 <b' e'' g''>8 <e'' g'' b'' e'''>8 <b' e'' g''>8 <e' g' b'>16 | % m.12
  r16 <e' g' b'>8 <b' e'' g''>8 <b' e'' g''>8 <e'' g'' b'' e'''>8 <b' e'' g''>8 <e' g' b'>16 | % m.13

  % Page 8 (PDF p. 7), System 1: mm. 14-17
  r16 <dis' fis' b'>8 <b' dis'' fis''>8 <b' dis'' fis''>8 <fis'' b'' dis''' fis'''>8 <b' dis'' fis''>8 <dis' fis' b'>16 | % m.14
  r16 <f' g' b'>8 <g' b' d'' f''>8 <g' b' d'' f''>8 <b'' d''' f''' g'''>8 <g' b' d'' f''>8 <f' g' b'>16 | % m.15
  r16 <e' g' b'>8 <b' e'' g''>8 <b' e'' g''>8 <e'' g'' b'' e'''>8 <b' e'' g''>8 <e' g' b'>16 | % m.16
  r16 <e' g' b'>8 <b' e'' g''>8 <b' e'' g''>8 <e'' g'' b'' e'''>8 <b' e'' g''>8 <e' g' b'>16 | % m.17

  % System 2: mm. 18-21
  r16 <eis' ais' cis''>8 <ais' cis'' eis''>8 <ais' cis'' eis''>8 <eis'' ais'' cis''' eis'''>8 <ais' cis'' fisis''>8 <cis' fisis' ais'>16 | % m.18
  r16 <eis' ais' cis''>8 <ais' cis'' eis''>8 <ais' cis'' eis''>8 <eis'' ais'' cis''' eis'''>8 <ais' cis'' fisis''>8 <cis' fisis' ais'>16 | % m.19
  r16 <cis'' e'' gis'' cis'''>16 <ais' cis'' eis'' ais''>16 <fisis' ais' cis'' fisis''>16 r4 <cis' fisis' ais'>4 | % m.20
  <dis' fis' b'>8 <fis''>8 <fis''>8 <fis''>8 <fis''>8 <fis''>8 | % m.21

  % System 3: mm. 22-24
  g''2.\trill | % m.22
  g''2 g''32( fis''32 e''32 dis''32 cis''32 b'32 a'32 gis'32) | % m.23
  fisis'32( gis'32 ais'32 b'32 cis''32 dis''32 eis''32 gis''32) ais''32( b''32 cis'''32 b''32 ais''32 gis''32 fis''32 e''32) dis''32( cis''32 b'32 ais'32 gis'32 fis'32 e'32 dis'32) | % m.24

  % System 4: mm. 25-27
  gis'32( fis'32 e'32 dis'32 gis'32 b'32 e''32 gis''32) fis''32( e''32 dis''32 cis''32 b'32 a'32 gis'32 fis'32) e'32( dis'32 cis'32 b32 a32 gis32 fis32 e32) | % m.25
  g'32( a'32 b'32 c''32 d''32 e''32 f''32 g''32) a''32( b''32 c'''32 d'''32 e'''32 f'''32 g'''32 a'''32) g'''32( f'''32 e'''32 d'''32 c'''32 b''32 a''32 g''32) | % m.26
  f''32( e''32 d''32 c''32 b'32 a'32 g'32 f'32) e'32( f'32 g'32 a'32 b'32 c''32 d''32 e''32) d''32( c''32 b'32 a'32 g'32 f'32 e'32 d'32) | % m.27

  % System 5: mm. 28-29
  e'32( a32 c'32 e'32 g'32 a'32 b'32 c''32) d''32( e''32 f''32 g''32 a''32 b''32 c'''32 d'''32) e'''32( d'''32 c'''32 b''32 a''32 g''32 f''32 e''32) | % m.28
  d''32( c''32 b'32 a'32 g'32 f'32 e'32 d'32) c'32( d'32 e'32 f'32 g'32 a'32 b'32 c''32) b'32( a'32 g'32 f'32 e'32 d'32 c'32 b32) | % m.29

  % Page 9 (PDF p. 8), System 1: mm. 30-31
  c'32( d'32 e'32 g'32 b'32 c''32 d''32 e''32) g''32( a''32 b''32 c'''32 b''32 a''32 g''32 f''32) e''32( d''32 c''32 b'32 a'32 g'32 f'32 e'32) | % m.30
  d'32( e'32 f'32 g'32 a'32 b'32 c''32 d''32) e''32( f''32 g''32 a''32 g''32 f''32 e''32 d''32) c''32( b'32 a'32 g'32 f'32 e'32 d'32 c'32) | % m.31

  % System 2: mm. 32-34
  b'32( c''32 d''32 e''32 f''32 g''32 a''32 b''32) c'''32( b''32 a''32 g''32 f''32 e''32 d''32 c''32) b''32( a''32 g''32 f''32 e''32 d''32 c''32 b'32) | % m.32
  a''32( g''32 f''32 e''32 d''32 c''32 b'32 a'32) <fis'' b'' fis'''>8 <fis'' b'' fis'''>16 <fis'' b'' fis'''>16 <fis'' b'' fis'''>8 <fis'' b'' fis'''>16 <fis'' b'' fis'''>16 | % m.33
  <fis'' b'' fis'''>8\p <fis'' b'' fis'''>16 <fis'' b'' fis'''>16 <fis'' b'' fis'''>8 <fis'' b'' fis'''>16 <fis'' b'' fis'''>16 <fis'' b'' fis'''>8 <fis'' b'' fis'''>16 <fis'' b'' fis'''>16 | % m.34

  % System 3: mm. 35-37
  <fis'' b'' fis'''>8 <fis'' b'' fis'''>16 <fis'' b'' fis'''>16 <fis'' b'' fis'''>8 <fis'' b'' fis'''>16 <fis'' b'' fis'''>16 <fis'' b'' fis'''>8 <fis'' b'' fis'''>16 <fis'' b'' fis'''>16 | % m.35
  r16 <b'' dis''' gis''' b'''>16 <b' dis'' fis''>16 <fis' b' dis''>16 <b dis' fis'>8 r8 <cis' fis' ais'>4 | % m.36
  <b dis'>8 <fis''>8 <fis''>8 <fis''>8 <fis''>8 <fis''>8 | % m.37

  % System 4: mm. 38-41
  dis'16( gis'16 b'16 dis''16) <gis' b' dis''>4 r8 gis'16( b'16) | % m.38
  << { b''4. a''8 } \\ { dis''2 } >> r4 | % m.39
  d'16(_\markup { \italic "cresc." } g'16 b'16 d''16) <g' b' d''>4 r8 g'16( b'16) | % m.40
  << { g''2 fis''4 } \\ { b'2 b'4 } >> | % m.41

  % System 5: mm. 42-46
  << { e''2 } \\ { b'2. } >> <b''' dis''''>16 <b''' dis''''>16 <b''' dis''''>16 <b''' dis''''>16 | % m.42
  <b' dis''>4\p r4 r8 dis'8 | % m.43
  e'8( gis'8 b'8 e''8 gis''8 b''8) | % m.44
  <b'' e''' gis'''>4\pp r8 dis'8( fis'8 b'8) | % m.45
  <dis' b' dis''>4 r4 r4 \bar "|." | % m.46
}

lh = {
  \clef bass
  \key b \major
  \time 3/4

  % Page 7 (PDF p. 6), System 1: mm. 1-3
  r2. | % m.1
  r8_\markup { \italic "molto espressivo" } fis8( b8 ais8 b8 dis'8 | % m.2
  fis'8. cis'16 gis'2~ | % m.3

  % System 2: mm. 4-6
  gis'8) fis'8( gis'8 fis'8 e'8 dis'8 | % m.4
  e'8. b16 fis'2~ | % m.5
  << { fis'8 e'8 fis'8 e'8 dis'8 e'8 } \\ { <b, b>8 b8 r4 r4 } >> | % m.6

  % System 3: mm. 7-9
  << { r8 fis'8 e'8 dis'8 fis'4~ } \\ { e,8 b8 r4 r4 } >> | % m.7
  << { fis'4~ fis'16 <dis' fis'>16 <b dis'>16 <fis b>16 b16 b16 b8. cis'16 } \\ { e,16 <b, e g>16 <e g b>16 <g b e'>16 <b e' g'>4 <fis, fis>4 } >> | % m.8
  <b, fis>4 r4 r4 | % m.9

  % System 4: mm. 10-13
  << { r8 b8 b8 b8 b8 b16 cis'16 } \\ { <b, fis>8 <b, fis>8 r4 r4 } >> | % m.10
  << { d'8. d'16 e'4. c'8 } \\ { r8 <g, g>8 r4 <g, g>8 <g, g>8 } >> | % m.11
  << { b8. b16 c'8. d'16 b8. b16 } \\ { r8 <g, g>8 <c c'>8 r4 <g, g>8 } >> | % m.12
  <g, g>4 r4 r4 | % m.13

  % Page 8 (PDF p. 7), System 1: mm. 14-17
  << { r8 b8 b8 b8 b8 b16 cis'16 } \\ { <b, fis>8 <b, fis>8 r4 r4 } >> | % m.14
  << { d'8. d'16 e'4. c'8 } \\ { r8 <g, g>8 r4 <g, g>8 <g, g>8 } >> | % m.15
  << { b8. b16 c'8. d'16 b8. b16 } \\ { r8 <g, g>8 <c c'>8 r4 <g, g>8 } >> | % m.16
  <g, g>4 r4 r4 | % m.17

  % System 2: mm. 18-21
  << { r8 ais8 ais8 ais8 ais4 } \\ { <cis, cis>4 r4 r8 cis8 } >> | % m.18
  << { r8 ais8. b16 cis'4. cis'8 } \\ { <cis, cis>4 r4 r8 cis8 } >> | % m.19
  << { cis'4~ cis'16 <ais cis'>16 <fisis ais>16 <cis fisis>16 fisis16 fisis16 fisis8. gis16 } \\ { fisis,16 <cis fisis ais>16 <fisis ais cis'>16 <ais cis' fisis'>16 r4 <cis, cis>4 } >> | % m.20
  <fis, fis>4 r4 r4 | % m.21

  % System 3: mm. 22-24
  << { r8 dis'8 dis'8 dis'8 e'8. fis'16 } \\ { <fis ais cis'>2.~ } >> | % m.22
  <fis ais cis'>4 r4 r4 | % m.23
  << { r8 fis'8 fis'8 e'8 dis'16 cis'16 b16 ais16 } \\ { <fis b>2 <fisis ais>4 } >> | % m.24

  % System 4: mm. 25-27
  << { dis'8. cis'16 b4 } \\ { <e b>4 r4 } >> r4 | % m.25
  << { r8 c'8 c'8 c'8. c'16 } \\ { <f, f>2 <g, g>4 } >> | % m.26
  << { c'8. c'16 d'2 } \\ { <g, g>2 r4 } >> | % m.27

  % System 5: mm. 28-29
  << { r8 c'8 c'8 c'8 c'16 c'16 } \\ { <f, f>2 r4 } >> | % m.28
  << { c'8. c'16 d'2 } \\ { <g, g>2 r4 } >> | % m.29

  % Page 9 (PDF p. 8), System 1: mm. 30-31
  r4 r4 r16 \clef treble <e''' g''' c''''>16 <e''' g''' c''''>16 <e''' g''' c''''>16 | % m.30
  r4 r4 r16 <e''' g''' c''''>16 <e''' g''' c''''>16 <e''' g''' c''''>16 \clef bass | % m.31

  % System 2: mm. 32-34
  r2. | % m.32
  r2. | % m.33
  << { r8 fis8 b8 ais8 b8 dis'8 } \\ { <b, fis>4 r4 r4 } >> | % m.34

  % System 3: mm. 35-37
  << { r8 b8 dis'16 cis'16 b16 dis'16 fis'4~ } \\ { <b, fis>4 r4 r4 } >> | % m.35
  << { fis'4~ fis'16 <dis' fis'>16 <b dis'>16 <fis b>16 b16 b16 b8. cis'16 } \\ { e,16 <b, e g>16 <e g b>16 <g b e'>16 r4 <fis, fis>4 } >> | % m.36
  <b, fis>4 r4 r4 | % m.37

  % System 4: mm. 38-41
  <e, b,>4 \clef treble e'16( dis'16 cis'16 b16) cis'16( b16 a16 gis16) \clef bass | % m.38
  << { e'8. d'16 cis'4 r4 } \\ { r8 e8 fis8 gis8 a8 b8 } >> | % m.39
  <d, a,>4 \clef treble d'16( cis'16 b16 a16) b16( a16 gis16 fis16) \clef bass | % m.40
  << { d'4~ d'8 c'8 b4 } \\ { r8 d8 e8 fis8 g4 } >> | % m.41

  % System 5: mm. 42-46
  <cis' fis'>4. fis8 <fis b dis'>4 | % m.42
  <b, fis b>8\p r8 e8( gis8 b8 e'8) | % m.43
  e'8( gis'8 b'8) \clef treble e''8( gis''8 b''8) \clef bass | % m.44
  <b, fis>4 r4 r4 | % m.45
  <b, fis b>4 <b,, b,>4 r4 \bar "|." | % m.46
}

\score {
  \new PianoStaff \with { instrumentName = "Piano" } <<
    \new Staff = "right" \rh
    \new Staff = "left" \lh
  >>
  \layout {}
}

\score {
  \unfoldRepeats \new PianoStaff <<
    \new Staff = "right" \rh
    \new Staff = "left" \lh
  >>
  \midi { \tempo 4 = 66 }
}
