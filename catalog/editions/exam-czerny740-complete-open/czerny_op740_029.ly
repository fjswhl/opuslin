\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 29"
  subtitle = "Mordent-Exercise"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key d \major
  \time 2/4
  \tempo "Allegretto vivace." 4 = 116
  \override TupletBracket.bracket-visibility = ##f

  % Page 1 (p. 46), System 1 (m. 1-3)
  \tuplet 5/4 { a'32(\p_\markup { \italic "leggieriss." } b' a' gis' a' } a''8-.) \tuplet 5/4 { a''32( b'' a'' gis'' a'' } d'''8-.) | % m.1
  \tuplet 5/4 { e'''32( fis''' e''' dis''' e''' } g'''8-.) \tuplet 5/4 { a''32( b'' a'' gis'' a'' } cis'''8-.) | % m.2
  \omit TupletNumber
  \tuplet 5/4 { d'''32( e''' d''' cis''' d''' } fis'''8-.) \tuplet 5/4 { a''32( b'' a'' gis'' a'' } d'''8-.) | % m.3

  % System 2 (m. 4-7)
  \tuplet 5/4 { fis''32( g''! fis'' eis'' fis'' } a''8-.) \tuplet 5/4 { d''32( e''! d'' cis'' d'' } fis''8-.) | % m.4
  \tuplet 5/4 { e''32( fis'' e'' dis'' e'' } g''8-.) \ottava #1 \tuplet 5/4 { e'''32( fis''' e''' dis''' e''' } g'''8-.) | % m.5
  \tuplet 5/4 { fis''32( g'' fis'' eis'' fis'' } a''8-.) \tuplet 5/4 { fis'''32( g''' fis''' eis''' fis''' } a'''8-.) | % m.6
  \tuplet 5/4 { cis''''32( d'''' cis'''' bis''' cis'''' } e''''8-.) \tuplet 5/4 { b''!32( cis''' b'' ais'' b'' } e'''8-.) | % m.7
  \ottava #0

  % System 3 (m. 8-11)
  \tuplet 5/4 { a'!32( b' a' gis' a' } a''8[ g''!8 e''8]) | % m.8
  \tuplet 5/4 { a'32( b' a' gis' a' } a''8-.) \tuplet 5/4 { a''32( b'' a'' gis'' a'' } d'''8-.) | % m.9
  \tuplet 5/4 { e'''32( fis''' e''' dis''' e''' } g'''8-.) \tuplet 5/4 { a''32( b'' a'' gis'' a'' } cis'''8-.) | % m.10
  \tuplet 5/4 { d'''32( e''' d''' cis''' d''' } fis'''8-.) \tuplet 5/4 { a''32( b'' a'' gis'' a'' } d'''8-.) | % m.11

  % System 4 (m. 12-15)
  \tuplet 5/4 { fis''32(_\markup { \italic "cresc." } g''! fis'' eis'' fis'' } a''8-.) \tuplet 5/4 { d''32( e''! d'' cis'' d'' } d'''8-.) | % m.12
  \tuplet 5/4 { b'32( c''! b' ais' b' } b''8-.) \tuplet 5/4 { b''32( c'''! b'' ais'' b'' } b'''8-.) | % m.13
  \tuplet 5/4 { g''32( a''! g'' fis'' g'' } e'''8-.) \tuplet 5/4 { e''32( fis'' e'' dis'' e'' } cis'''8-.) | % m.14
  \tuplet 5/4 { a''32(\p b'' a'' gis'' a'' } fis'''8-.) \tuplet 5/4 { a'32( b' a' gis' a' } cis''8-.) | % m.15

  % System 5 (m. 16-19)
  \tuplet 5/4 { d''32( e'' d'' cis'' d'' } a''8[ fis''8 d''8]) | % m.16
  \tuplet 5/4 { e''32(_\markup { \italic "dolce." } fis'' e'' dis'' e'' } e'''8-.) \ottava #1 \tuplet 5/4 { e'''32(\< fis''' e''' dis''' e''' } d''''!8-.) | % m.17
  \tuplet 5/4 { e'''32(\> fis''' e''' dis''' e''' } cis''''8-.)\! \tuplet 5/4 { e'''32( fis''' e''' dis''' e''' } a'''8-.) | % m.18
  \tuplet 5/4 { gis'''32(\p a''' gis''' fisis''' gis''' } b'''8-.) \tuplet 5/4 { b''32( cis''' b'' ais'' b'' } e'''8-.) | % m.19

  % Page 2 (p. 47), System 1 (m. 20-23)
  \tuplet 5/4 { cis'''32( d''' cis''' bis'' cis''' } e'''8) \tuplet 5/4 { b''!32( cis''' b'' ais'' b'' } e'''8-.) | % m.20
  \tuplet 5/4 { e''32(_\markup { \italic "cresc." } fis'' e'' dis'' e'' } e'''8-.) \tuplet 5/4 { e'''32( fis''' e''' dis''' e''' } d''''!8-.) | % m.21
  \tuplet 5/4 { e'''32( fis''' e''' dis''' e''' } cis''''8-.) \tuplet 5/4 { fis'''32(_\markup { \italic "dimin." } gis''' fis''' eis''' fis''' } b'''8-.) | % m.22
  \tuplet 5/4 { e'''!32( fis''' e''' dis''' e''' } e''''8-.) \tuplet 5/4 { e''32( fis'' e'' dis'' e'' } gis''8-.) | % m.23

  % System 2 (m. 24-27)
  \tuplet 5/4 { a''32(\p b'' a'' gis'' a'' } a'''8-.) \tuplet 5/4 { a''32(_\markup { \italic "dolce." } b'' a'' gis'' a'' } a'''8-.) | % m.24
  \tuplet 5/4 { a''32( b'' a'' gis'' a'' } a'''8-.) \tuplet 5/4 { a''32( b'' a'' gis'' a'' } a'''8-.) | % m.25
  \tuplet 5/4 { a''32( b'' a'' gis'' a'' } a'''8-.) \tuplet 5/4 { a''32( b'' a'' gis'' a'' } a'''8-.) | % m.26
  \tuplet 5/4 { a''32( b'' a'' gis'' a'' } a'''8-.) \tuplet 5/4 { a''32( b'' a'' gis'' a'' } a'''8-.) | % m.27

  % System 3 (m. 28-31)
  \tuplet 5/4 { a''32( b'' a'' gis'' a'' } a'''8-.) \ottava #0 \tuplet 5/4 { a'32( b' a' gis' a' } a''8-.) | % m.28
  \tuplet 5/4 { a'32(\< b' a' gis' a' } a''8-.) \tuplet 5/4 { a'32( b' a' gis' a' } a''8-.) | % m.29
  \tuplet 5/4 { a'32(\> b' a' gis' a' } a''8-.) \tuplet 5/4 { a'32( b' a' gis' a' } a''8-.)\! | % m.30
  \tuplet 5/4 { a'32( b' a' gis' a' } a''8-.) \tuplet 5/4 { a'32( b' a' gis' a' } a''8-.) | % m.31

  % System 4 (m. 32-35)
  \tuplet 5/4 { a'32(\sfz b' a' gis' a' } a''8-.) \tuplet 5/4 { a'32(\p b' a' gis' a' } a''8-.) | % m.32
  \tuplet 5/4 { b'32( cis'' b' ais' b' } a''!8-.) \tuplet 5/4 { c''!32( d''! c'' b' c'' } a''8-.) | % m.33
  \tuplet 5/4 { cis''32(_\markup { \italic "cresc." } d'' cis'' bis' cis'' } a''8-.) \tuplet 5/4 { cis''32( d'' cis'' bis' cis'' } a''8-.) | % m.34
  \tuplet 5/4 { d''32( e'' d'' cis'' d'' } a''8-.) \tuplet 5/4 { dis''32( e'' dis'' cisis'' dis'' } a''8-.) | % m.35

  % System 5 (m. 36-39)
  \tuplet 5/4 { e''32( fis'' e'' dis'' e'' } a''8-.) \tuplet 5/4 { fis''32( g'' fis'' eis'' fis'' } a''8-.) | % m.36
  \tuplet 5/4 { g''!32( a'' g'' fis'' g'' } a''8-.) \tuplet 5/4 { fis''32( g'' fis'' eis'' fis'' } a''8-.) | % m.37
  \tuplet 5/4 { g''32(\f\> a'' g'' fis'' g'' } g'''8-.) \tuplet 5/4 { cis'''32( d''' cis''' bis'' cis''' } e'''8-.)\! | % m.38
  \tuplet 5/4 { g''32(\p a'' g'' fis'' g'' } b''8-.) \tuplet 5/4 { e''32( fis'' e'' dis'' e'' } a''8-.) | % m.39

  % Page 3 (p. 48), System 1 (m. 40-43)
  \tuplet 5/4 { a'32( b' a' gis' a' } a''8-.) \tuplet 5/4 { a''32( b'' a'' gis'' a'' } d'''8-.) | % m.40
  \tuplet 5/4 { e'''32( fis''' e''' dis''' e''' } g'''8-.) \tuplet 5/4 { a''32( b'' a'' gis'' a'' } cis'''8-.) | % m.41
  \tuplet 5/4 { d'''32( e''' d''' cis''' d''' } fis'''8-.) \tuplet 5/4 { a''32( b'' a'' gis'' a'' } d'''8-.) | % m.42
  \tuplet 5/4 { fis''32( g''! fis'' eis'' fis'' } a''8-.) \tuplet 5/4 { d''32( e''! d'' cis'' d'' } fis''8-.) | % m.43

  % System 2 (m. 44-47)
  \tuplet 5/4 { e''32( fis'' e'' dis'' e'' } g''8-.) \tuplet 5/4 { e'''32( fis''' e''' dis''' e''' } g'''8-.) | % m.44
  \ottava #1
  \tuplet 5/4 { fis''32( g'' fis'' eis'' fis'' } a''8-.) \tuplet 5/4 { fis'''32( g''' fis''' eis''' fis''' } a'''8-.) | % m.45
  \tuplet 5/4 { cis''''32( d'''' cis'''' bis''' cis'''' } e''''8-.) \tuplet 5/4 { b''!32( cis''' b'' ais'' b'' } e'''8-.) | % m.46
  \ottava #0
  \tuplet 5/4 { a'!32( b' a' gis' a' } a''8[ g''!8 e''8-.]) | % m.47

  % System 3 (m. 48-50)
  \tuplet 5/4 { a'32( b' a' gis' a' } a''8-.) \tuplet 5/4 { a''32( b'' a'' gis'' a'' } d'''8-.) | % m.48
  \tuplet 5/4 { e'''32( fis''' e''' dis''' e''' } g'''8-.) \tuplet 5/4 { a''32( b'' a'' gis'' a'' } cis'''8-.) | % m.49
  \tuplet 5/4 { d'''32( e''' d''' cis''' d''' } fis'''8-.) \tuplet 5/4 { a''32( b'' a'' gis'' a'' } d'''8-.) | % m.50

  % System 4 (m. 51-54)
  \tuplet 5/4 { fis''32(_\markup { \italic "cresc." } g''! fis'' eis'' fis'' } a''8-.) \tuplet 5/4 { d''32( e''! d'' cis'' d'' } d'''8-.) | % m.51
  \tuplet 5/4 { b'32( c''! b' ais' b' } b''8-.) \tuplet 5/4 { b''32( c'''! b'' ais'' b'' } b'''8-.) | % m.52
  \tuplet 5/4 { g''32( a''! g'' fis'' g'' } e'''8-.) \tuplet 5/4 { e''32( fis'' e'' dis'' e'' } cis'''8-.) | % m.53
  \tuplet 5/4 { a''32(\p b'' a'' gis'' a'' } fis'''8-.) d'''8-. a''8-. | % m.54

  % System 5 (m. 55-58)
  cis'''8-. a''8-. g''!8-. e''8-. | % m.55
  \tuplet 5/4 { d''32(_\markup { \italic "dolce." } e'' d'' cis'' d'' } d'''8-.) a'8-. a''8-. | % m.56
  \tuplet 5/4 { b'32( cis'' b' ais' b' } b''8-.) cis''8-. cis'''8-. | % m.57
  \tuplet 5/4 { d''32( e'' d'' cis'' d'' } d'''8-.) a'8-. a''8-. | % m.58

  % Page 4 (p. 49), System 1 (m. 59-62)
  \tuplet 5/4 { b'32( cis'' b' ais' b' } b''8-.) cis''8-. cis'''8-. | % m.59
  \tuplet 5/4 { d''32(_\markup { \italic "cresc." } e'' d'' cis'' d'' } d'''8-.) fis''8-.[ \grace { ais''32( cis''' } fis'''8-.)] | % m.60
  \tuplet 5/4 { e''32( fis'' e'' dis'' e'' } e'''8-.) b''8-.[ \grace { d'''!32( f'''! } b'''8-.)] | % m.61
  \tuplet 5/4 { a''32( b'' a'' gis'' a'' } a'''8-.) <fis''! fis'''!>8-._\markup { \italic "dim." } <d'' d'''>8-. | % m.62

  % System 2 (m. 63-66)
  \tuplet 5/4 { a''32( b'' a'' gis'' a'' } g'''!8-.) <cis'' cis'''>8-. <e'' e'''>8-. | % m.63
  \tuplet 5/4 { d''32(_\markup { \italic "dolce." } e'' d'' cis'' d'' } d'''8-.) a'8-. a''8-. | % m.64
  \tuplet 5/4 { b'32( cis'' b' ais' b' } b''8-.) cis''8-. cis'''8-. | % m.65
  \tuplet 5/4 { d''32( e'' d'' cis'' d'' } d'''8-.) a'8-. a''8-. | % m.66

  % System 3 (m. 67-70)
  \tuplet 5/4 { b'32( cis'' b' ais' b' } b''8-.) cis''8-. cis'''8-. | % m.67
  \tuplet 5/4 { d''32(_\markup { \italic "cresc." } e'' d'' cis'' d'' } d'''8-.) fis''8-.[ \grace { ais''32( cis''' } fis'''8-.)] | % m.68
  \tuplet 5/4 { e''32( fis'' e'' dis'' e'' } e'''8-.) b''8-.[ \grace { d'''!32( f'''! } b'''8-.)] | % m.69
  \tuplet 5/4 { a''32( b'' a'' gis'' a'' } a'''8-.) <fis''! fis'''!>8-._\markup { \italic "dim." } <d'' d'''>8-. | % m.70

  % System 4 (m. 71-74)
  \tuplet 5/4 { a''32( b'' a'' gis'' a'' } g'''!8-.) <cis'' cis'''>8-. <e'' e'''>8-. | % m.71
  <d'' d'''>8-.\noBeam\f \tuplet 5/4 { a''32( b'' a'' gis'' a'' } fis'''8-.)\noBeam \ottava #1 \tuplet 5/4 { a'''32( b''' a''' gis''' a''' } | % m.72
  d''''8-.)\noBeam \tuplet 5/4 { d'''32( e''' d''' cis''' d''' } a'''8-.)\noBeam \ottava #0 \tuplet 5/4 { a''32( b'' a'' gis'' a'' } | % m.73
  d'''8-.)\noBeam \tuplet 5/4 { d''32( e'' d'' cis'' d'' } a''8-.)\noBeam \tuplet 5/4 { a''32( b'' a'' gis'' a'' } | % m.74

  % System 5 (m. 75-79)
  d'''8-.)\noBeam \tuplet 5/4 { d''32( e'' d'' cis'' d'' } a''8-.)\noBeam \tuplet 5/4 { a'32( b' a' gis' a' } | % m.75
  d''8-.)\noBeam\ff \tuplet 5/4 { d'32( e' d' cis' d' } d''8-.->)\noBeam \tuplet 5/4 { d''32( e'' d'' cis'' d'' } | % m.76
  fis''8-.->)\noBeam \tuplet 5/4 { fis''32( g''! fis'' eis'' fis'' } a''8-.->)\noBeam \tuplet 5/4 { a''32( b'' a'' gis'' a'' } | % m.77
  <d'' fis'' a'' d'''>8-!)\sf r8 <d' fis' a' d''>8-!\sf r8 | % m.78
  R2\fermata \bar "|." | % m.79
}

lower = {
  \clef bass
  \key d \major
  \time 2/4

  % Page 1 (p. 46), System 1 (m. 1-3)
  d8\noBeam a8[( <d' fis'>8 a8)] | % m.1
  a,8\noBeam a8[( <e' g'>8 a8)] | % m.2
  d8\noBeam a8[( <d' fis'>8 a8)] | % m.3

  % System 2 (m. 4-7)
  d8\noBeam a8[( <d' fis'>8 a8)] | % m.4
  a,8\noBeam a8[( <e' g'>8 a8)] | % m.5
  d8\noBeam a8[( <d' fis'>8 a8)] | % m.6
  e8 <a cis' e'>8 e8 <gis d' e'>8 | % m.7

  % System 3 (m. 8-11)
  << { cis'8[ e'8 cis'8 e'8] } \\ { a2 } >> | % m.8
  d8\noBeam a8[( <d' fis'>8 a8)] | % m.9
  a,8\noBeam a8[( <e' g'>8 a8)] | % m.10
  d8\noBeam a8[( <d' fis'>8 a8)] | % m.11

  % System 4 (m. 12-15)
  fis,8\noBeam fis8[( <a d'>8 fis8)] | % m.12
  g,8 <g b d'>8 b,8 <fis b dis'>8 | % m.13
  e8 <b e'>8 g8 <b e'>8 | % m.14
  a,8 <fis a d'>8 a,8 <g a e'>8 | % m.15

  % System 5 (m. 16-19)
  << { s8 a8[ d'8 a8] } \\ { <d fis>2 } >> | % m.16
  cis8 <a cis' e'>8 b,8 <e gis d'>8 | % m.17
  a,8 <e a cis'>8 cis8 <a cis' e'>8 | % m.18
  e8 <b d' e'>8 d8 <gis b e'>8 | % m.19

  % Page 2 (p. 47), System 1 (m. 20-23)
  a8 <cis' e'>8 e8 <gis d'>8 | % m.20
  cis8 <a cis' e'>8 b,8 <e gis d'>8 | % m.21
  a,8 <e a cis'>8 <d, d>8 <d fis b>8 | % m.22
  <e, e>8 <e a cis'>8 <e, e>8 <e b d'>8 | % m.23

  % System 2 (m. 24-27)
  <a cis'>4 \clef treble << { <e'' g''!>4( } \\ { cis''8 a'8 } >> | % m.24
  << { fis''4 d''4) } \\ { d''8 a'8 fis'8 a'8 } >> | % m.25
  << { d''8 a'8 cis''8 a'8 } \\ { <e' g'>2->( } >> | % m.26
  << { d''8 a'8 fis'8 d'8 } \\ { <d' fis'>4) r4 } >> \clef bass | % m.27

  % System 3 (m. 28-31)
  << { fis'4 <e' g'!>4 } \\ { d'8( a8 cis'8 a8 } >> | % m.28
  << { fis'4 d'4 } \\ { d'8 a8 fis8 a8) } >> | % m.29
  << { d'8 a8 cis'8 a8 } \\ { <e g>2( } >> | % m.30
  << { d'8 a8 fis8 d8 } \\ { <d fis>4) r4 } >> | % m.31

  % System 4 (m. 32-35)
  << { a4 a4 } \\ { <a, d fis>4 cis8 a,8 } >> | % m.32
  << { a4 a4 } \\ { d8 a,8 dis8 a,8 } >> | % m.33
  << { a4 a4 } \\ { e8 a,8 g8 a,8 } >> | % m.34
  << { a4 a4 } \\ { fis8 a,8 c!8 a,8 } >> | % m.35

  % System 5 (m. 36-39)
  << { a4 a4 } \\ { cis!8 a,8 dis8 a,8 } >> | % m.36
  << { a4 a4 } \\ { e8 a,8 dis8 a,8 } >> | % m.37
  <a, e a>2 | % m.38
  R2 | % m.39

  % Page 3 (p. 48), System 1 (m. 40-43)
  d8\noBeam\sustainOn a8[( <d' fis'>8 a8)]\sustainOff | % m.40
  a,8\noBeam\sustainOn a8[( <e' g'>8 a8)]\sustainOff | % m.41
  d8\noBeam a8[( <d' fis'>8 a8)] | % m.42
  d8\noBeam a8[( <d' fis'>8 a8)] | % m.43

  % System 2 (m. 44-47)
  a,8\noBeam a8[( <e' g'>8 a8)] | % m.44
  d8\noBeam a8[( <d' fis'>8 a8)] | % m.45
  e8 <a cis' e'>8 e8 <gis d' e'>8 | % m.46
  << { cis'8[ e'8 cis'8 e'8] } \\ { a2 } >> | % m.47

  % System 3 (m. 48-50)
  d8\noBeam a8[( <d' fis'>8 a8)] | % m.48
  a,8\noBeam a8[( <e' g'>8 a8)] | % m.49
  d8\noBeam a8[( <d' fis'>8 a8)] | % m.50

  % System 4 (m. 51-54)
  fis,8\noBeam fis8[( <a d'>8 fis8)] | % m.51
  g,8 <g b d'>8 b,8 <fis b dis'>8 | % m.52
  e8 <b e'>8 g8 <b e'>8 | % m.53
  a,8\noBeam <d' fis'>8-.[ a8-. <d' fis'>8-.] | % m.54

  % System 5 (m. 55-58)
  a,8\noBeam <e' g'>8-.[ a8-. <e' g'>8-.] | % m.55
  d8-.\noBeam <a fis'>8-.[ fis8-. <a d'>8-.] | % m.56
  f!8-. <gis d'>8-. a,8-. <e g! a>8-. | % m.57
  d8-. <fis! a d'>8-. fis8-. <a d'>8-. | % m.58

  % Page 4 (p. 49), System 1 (m. 59-62)
  f!8 <gis d'>8 a,8 <e g! a>8 | % m.59
  d8 <fis! a d'>8 fis,8 \grace { s32 s32 } <cis fis ais>8 | % m.60
  g,!8 <e g b>8 gis,8 \grace { s32 s32 } <d f! b>8 | % m.61
  a,8\noBeam <fis! a d'>8-.[ d8-. <fis a d'>8-.] | % m.62

  % System 2 (m. 63-66)
  a,8\noBeam <a e' g'>8-.[ g8-. <a e' g'>8-.] | % m.63
  d8\noBeam <a fis'>8-.[ fis8-. <a d'>8-.] | % m.64
  f!8-. <gis d'>8-. a,8-. <e g! a>8-. | % m.65
  d8 <fis! a d'>8-. fis8-. <a d'>8-. | % m.66

  % System 3 (m. 67-70)
  f!8-. <gis d'>8-. a,8-. <e g! a>8-. | % m.67
  d8 <fis! a d'>8 fis,8 \grace { s32 s32 } <cis fis ais>8 | % m.68
  g,!8 <e g b>8 gis,8 \grace { s32 s32 } <d f! b>8 | % m.69
  a,8\noBeam <fis! a d'>8-.[ d8-. <fis a d'>8-.] | % m.70

  % System 4 (m. 71-74)
  a,8\noBeam <a e' g'>8-.[ g8-. <a e' g'>8-.] | % m.71
  <d fis a d'>8 r8 \clef treble <a d' fis' a'>8 r8 | % m.72
  <d' fis' a' d''>8 r8 <a d' fis' a'>8 r8 \clef bass | % m.73
  <d fis a d'>8 r8 <a, d fis a>8 r8 | % m.74

  % System 5 (m. 75-79)
  <d fis a d'>8 r8 <a, d fis a>8 r8 | % m.75
  <d, fis, a, d>8 r8 <d, d>8 r8 | % m.76
  <a,, a,>8 r8 <fis,, fis,>8 r8 | % m.77
  <d,, d,>8-! r8 <d, fis, a, d>8-! r8 | % m.78
  R2\fermata \bar "|." | % m.79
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
