\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 44"
  subtitle = "The lightest Touch, the Fingers exerted to the utmost"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key g \major
  \time 2/4
  \tempo "Vivacissimo" 4 = 120

  % Page 1 (p. 34), System 1 (m. 1-4)
  \ottava #1
  \tuplet 3/2 { d'''16\p_\markup { \italic "dolce." } d'''' d''' } \tuplet 3/2 { b'' d''' b'' } \tuplet 3/2 { c''' c'''' c''' } \tuplet 3/2 { a'' c''' a'' } | % m.1
  \tuplet 3/2 { b''16 b''' b'' } \tuplet 3/2 { g'' b'' g'' } \tuplet 3/2 { a'' a''' a'' } \tuplet 3/2 { fis'' a'' fis'' } | % m.2
  \omit TupletNumber
  \omit TupletBracket
  \tuplet 3/2 { g''16 g''' g'' } \tuplet 3/2 { d'' g'' d'' } \ottava #0 \tuplet 3/2 { e'' e''' e'' } \tuplet 3/2 { c'' e'' c'' } | % m.3
  \tuplet 3/2 { d''16 d''' d'' } \tuplet 3/2 { b' d'' b' } \tuplet 3/2 { g' g'' g' } \tuplet 3/2 { b' d'' b' } | % m.4

  % System 2 (m. 5-8)
  \tuplet 3/2 { c''16 c''' c'' } \tuplet 3/2 { a' c'' a' } \tuplet 3/2 { b' b'' b' } \tuplet 3/2 { g' b' g' } | % m.5
  \tuplet 3/2 { a'16 a'' a' } \tuplet 3/2 { fis' a' fis' } \tuplet 3/2 { g' g'' g' } \tuplet 3/2 { e' g' e' } | % m.6
  \tuplet 3/2 { fis'16 a' d'' } \tuplet 3/2 { fis'' a' fis'' } \tuplet 3/2 { e'' a' e'' } \tuplet 3/2 { cis'' a' cis'' } | % m.7
  \tuplet 3/2 { d''16 e'' d'' } \tuplet 3/2 { cis'' d'' e'' } \tuplet 3/2 { fis'' g'' a'' } \tuplet 3/2 { b'' c'''! cis''' } | % m.8

  % System 3 (m. 9-12)
  \ottava #1
  \tuplet 3/2 { d'''16 d'''' d''' } \tuplet 3/2 { b'' d''' b'' } \tuplet 3/2 { c'''! c''''! c''' } \tuplet 3/2 { a'' c''' a'' } | % m.9
  \tuplet 3/2 { b''16_\markup { \italic "cresc." } b''' b'' } \tuplet 3/2 { g'' b'' g'' } \tuplet 3/2 { a'' a''' a'' } \tuplet 3/2 { fis'' a'' fis'' } | % m.10
  \ottava #0
  \tuplet 3/2 { g''16 g''' g'' } \tuplet 3/2 { d'' g'' d'' } \tuplet 3/2 { e'' e''' e'' } \tuplet 3/2 { c'' e'' c'' } | % m.11
  \tuplet 3/2 { d''16 d''' d'' } \tuplet 3/2 { b' d'' b' } \tuplet 3/2 { e''\sf e''' e'' } \tuplet 3/2 { d'' e'' d'' } | % m.12

  % System 4 (m. 13-16)
  \tuplet 3/2 { c''16 c''' c'' } \tuplet 3/2 { b' c'' b' } \tuplet 3/2 { a' a'' a' } \tuplet 3/2 { g' a' g' } | % m.13
  \tuplet 3/2 { fis'16 a' d'' } \tuplet 3/2 { fis'' a'' d''' } \ottava #1 \tuplet 3/2 { fis''' a''' d''' } \tuplet 3/2 { c'''' a''' fis''' } | % m.14
  \tuplet 3/2 { g'''16\f b''' g''' } \tuplet 3/2 { d''' d'''' d''' } \tuplet 3/2 { b'' d''' b'' } \tuplet 3/2 { g'' g''' g'' } | % m.15
  \ottava #0
  \tuplet 3/2 { d''16 g'' d'' } \tuplet 3/2 { b' b'' b' } \tuplet 3/2 { g' b' g' } \tuplet 3/2 { d' d'' d' } | % m.16

  % System 5 (m. 17-20)
  \tuplet 3/2 { a'16\p d'' a' } \tuplet 3/2 { d'' a'' d'' } \tuplet 3/2 { fis'' a'' fis'' } \tuplet 3/2 { a'' fis''' a'' } | % m.17
  \tuplet 3/2 { cis''16 e'' cis'' } \tuplet 3/2 { e'' e''' e'' } \tuplet 3/2 { cis'' e'' cis'' } \tuplet 3/2 { e'' e''' e'' } | % m.18
  \tuplet 3/2 { g'16 b' g' } \tuplet 3/2 { b' g'' b' } \tuplet 3/2 { e'' g'' e'' } \tuplet 3/2 { g'' g''' g'' } | % m.19
  \tuplet 3/2 { cis''16 eis'' cis'' } \tuplet 3/2 { eis'' eis''' eis'' } \tuplet 3/2 { d'' fis'' d'' } \tuplet 3/2 { fis'' fis''' fis'' } | % m.20

  % System 6 (m. 21-24)
  \tuplet 3/2 { cis''16 e''! cis''' } \tuplet 3/2 { e''' cis''' e'' } \tuplet 3/2 { cis'' e'' cis'' } \tuplet 3/2 { a' a'' a' } | % m.21
  \tuplet 3/2 { a''16\< d'' fis'' } \tuplet 3/2 { a'' d''' fis'''\! } \tuplet 3/2 { a'''\> fis''' d''' } \tuplet 3/2 { a'' fis'' d''\! } | % m.22
  \tuplet 3/2 { cis''16 e'' cis''' } \tuplet 3/2 { e''' cis''' e'' } \tuplet 3/2 { cis'' e'' cis'' } \tuplet 3/2 { a' a'' a' } | % m.23
  \tuplet 3/2 { a''16 d'' fis'' } \tuplet 3/2 { a'' d''' fis''' } \tuplet 3/2 { a''' fis''' d''' } \tuplet 3/2 { a'' fis'' d'' } | % m.24

  % Page 2 (p. 35), System 1 (m. 25-28)
  \ottava #1
  \tuplet 3/2 { e'''16 b'' e''' } \tuplet 3/2 { b''' e'''' e''' } \tuplet 3/2 { dis''' ais'' dis''' } \tuplet 3/2 { ais''' dis'''' dis''' } | % m.25
  \tuplet 3/2 { d'''16 cis''' d''' } \tuplet 3/2 { b''' d'''' d''' } \tuplet 3/2 { b'' a'' b'' } \tuplet 3/2 { g''' b''' b'' } | % m.26
  \tuplet 3/2 { g''16 fis''! g'' } \tuplet 3/2 { b'' e''' g'' } \tuplet 3/2 { b'' ais'' b'' } \tuplet 3/2 { g''' a''' b'' } | % m.27
  \tuplet 3/2 { a''16 d''' fis''' } \tuplet 3/2 { a''' fis''' d''' } \ottava #0 \tuplet 3/2 { a'' fis'' d'' } \tuplet 3/2 { a' fis' d' } | % m.28

  % System 2 (m. 29-32)
  \tuplet 3/2 { cis'16\p a' cis' } \tuplet 3/2 { e' cis'' e' } \tuplet 3/2 { a' e'' a' } \tuplet 3/2 { cis'' a'' cis'' } | % m.29
  \tuplet 3/2 { d''16_\markup { \italic "cresc." } a'' d'' } \tuplet 3/2 { fis'' d''' fis'' } \ottava #1 \tuplet 3/2 { a'' fis''' a'' } \tuplet 3/2 { d''' a''' d''' } | % m.30
  \tuplet 3/2 { cis'''16 a''' cis''' } \tuplet 3/2 { e''' cis'''' e''' } \tuplet 3/2 { a''' e'''' a''' } \tuplet 3/2 { e''' a''' e''' } | % m.31
  \tuplet 3/2 { d''''16 d''' d'''' } \tuplet 3/2 { a''' d''' a''' } \tuplet 3/2 { fis''' a'' fis''' } \tuplet 3/2 { d''' a'' d''' } | % m.32

  % System 3 (m. 33-36)
  \tuplet 3/2 { c''''!16\f a''' fis''' } \tuplet 3/2 { dis''' c'''! a'' } \ottava #0 \tuplet 3/2 { fis'' dis'' c''! } \tuplet 3/2 { a' fis' dis' } | % m.33
  \tuplet 3/2 { e'16\> dis' e' } \tuplet 3/2 { b' ais' b' } \ottava #1 \tuplet 3/2 { b'' ais'' b'' } \tuplet 3/2 { g''' e''' b''\! } | % m.34
  \tuplet 3/2 { a'''16 gis''' a''' } \tuplet 3/2 { c''' a'' e'' } \ottava #0 \tuplet 3/2 { g''! fis'' g'' } \tuplet 3/2 { a' g' e' } | % m.35
  \tuplet 3/2 { d'16 cis' d' } \tuplet 3/2 { d'' cis'' d'' } \tuplet 3/2 { d'''\p cis''' d''' } \tuplet 3/2 { d'' cis'' d'' } | % m.36

  % System 4 (m. 37-40)
  \tuplet 3/2 { d'16 cis' d' } \tuplet 3/2 { d'' cis'' d'' } \tuplet 3/2 { d''' cis''' d''' } \tuplet 3/2 { d'' cis'' d'' } | % m.37
  \tuplet 3/2 { d'16 cis' d' } \tuplet 3/2 { d'' cis'' d'' } \tuplet 3/2 { d''' cis''' d''' } \tuplet 3/2 { d'' cis'' d'' } | % m.38
  \tuplet 3/2 { d'16_\markup { \italic "cresc." } cis' d' } \tuplet 3/2 { d'' cis'' d'' } \tuplet 3/2 { d''' cis''' d''' } \tuplet 3/2 { d'' cis'' d'' } | % m.39
  \tuplet 3/2 { d'16 cis' d' } \tuplet 3/2 { d'' cis'' d'' } \tuplet 3/2 { d''' cis''' d''' } \tuplet 3/2 { d'' cis'' d'' } | % m.40

  % System 5 (m. 41-44)
  \tuplet 3/2 { d'16 cis' d' } \tuplet 3/2 { d'' cis'' d'' } \tuplet 3/2 { d''' cis''' d''' } \tuplet 3/2 { d'' cis'' d'' } | % m.41
  \tuplet 3/2 { fis'16\f g' a' } \tuplet 3/2 { b' c''! d'' } \tuplet 3/2 { e'' fis'' g'' } \tuplet 3/2 { a'' b'' c'''! } | % m.42
  \ottava #1
  \tuplet 3/2 { d'''16 e''' fis''' } \tuplet 3/2 { g''' a''' b''' } \tuplet 3/2 { d''''_\markup { \italic "dim." } c'''' a''' } \tuplet 3/2 { fis''' d''' c''' } | % m.43
  \tuplet 3/2 { d'''16\p_\markup { \italic "dolce." } d'''' d''' } \tuplet 3/2 { b'' d''' b'' } \tuplet 3/2 { c''' c'''' c''' } \tuplet 3/2 { a'' c''' a'' } | % m.44

  % System 6 (m. 45-48)
  \tuplet 3/2 { b''16 b''' b'' } \tuplet 3/2 { g'' b'' g'' } \tuplet 3/2 { a'' a''' a'' } \tuplet 3/2 { fis'' a'' fis'' } | % m.45
  \tuplet 3/2 { g''16 g''' g'' } \tuplet 3/2 { d'' g'' d'' } \ottava #0 \tuplet 3/2 { e'' e''' e'' } \tuplet 3/2 { c'' e'' c'' } | % m.46
  \tuplet 3/2 { d''16 d''' d'' } \tuplet 3/2 { b' d'' b' } \tuplet 3/2 { g' g'' g' } \tuplet 3/2 { b' d'' b' } | % m.47
  \tuplet 3/2 { c''16 c''' c'' } \tuplet 3/2 { a' c'' a' } \tuplet 3/2 { b' b'' b' } \tuplet 3/2 { g' b' g' } | % m.48

  % System 7 (m. 49-52)
  \tuplet 3/2 { a'16 a'' a' } \tuplet 3/2 { fis' a' fis' } \tuplet 3/2 { g' g'' g' } \tuplet 3/2 { e' g' e' } | % m.49
  \tuplet 3/2 { fis'16 a' d'' } \tuplet 3/2 { fis'' a' fis'' } \tuplet 3/2 { e'' a' e'' } \tuplet 3/2 { cis'' a' cis'' } | % m.50
  \tuplet 3/2 { d''16 e'' d'' } \tuplet 3/2 { cis'' d'' e'' } \tuplet 3/2 { fis'' g'' a'' } \tuplet 3/2 { b'' c'''! cis''' } | % m.51
  \ottava #1
  \tuplet 3/2 { d'''16 d'''' d''' } \tuplet 3/2 { b'' d''' b'' } \tuplet 3/2 { c'''! c''''! c''' } \tuplet 3/2 { a'' c''' a'' } | % m.52

  % Page 3 (p. 36), System 1 (m. 53-56)
  \tuplet 3/2 { b''16_\markup { \italic "cresc." } b''' b'' } \tuplet 3/2 { g'' b'' g'' } \tuplet 3/2 { a'' a''' a'' } \tuplet 3/2 { fis'' a'' fis'' } | % m.53
  \ottava #0
  \tuplet 3/2 { g''16 g''' g'' } \tuplet 3/2 { d'' g'' d'' } \tuplet 3/2 { e'' e''' e'' } \tuplet 3/2 { c'' e'' c'' } | % m.54
  \tuplet 3/2 { d''16 d''' d'' } \tuplet 3/2 { b' d'' b' } \tuplet 3/2 { e''\sf e''' e'' } \tuplet 3/2 { d'' e'' d'' } | % m.55
  \tuplet 3/2 { c''16\< e'' a'' } \ottava #1 \tuplet 3/2 { c''' e''' a'''\! } \tuplet 3/2 { c''''\sf c''' c'''' } \tuplet 3/2 { b''' c''' a''' } | % m.56
  \ottava #0

  % System 2 (m. 57-60)
  \tuplet 3/2 { g'''16 b'' g''' } \tuplet 3/2 { d''' b'' d''' } \tuplet 3/2 { b'' d'' b'' } \tuplet 3/2 { g'' d'' g'' } | % m.57
  \tuplet 3/2 { g''16\f b'' d'' } \tuplet 3/2 { g'' b'' d''' } \ottava #1 \tuplet 3/2 { d'''' e''' dis''' } \tuplet 3/2 { e''' c''' a'' } | % m.58
  \tuplet 3/2 { b''16 g'' b'' } \tuplet 3/2 { d'''! e''' b''' } \tuplet 3/2 { c'''' a''' g''' } \tuplet 3/2 { fis''' e''' d''' } | % m.59
  \tuplet 3/2 { b''16 d''' g'' } \tuplet 3/2 { b'' d''' g''' } \tuplet 3/2 { d'''' e''' dis''' } \tuplet 3/2 { e''' c''' a'' } | % m.60

  % System 3 (m. 61-64)
  \tuplet 3/2 { b''16 g'' b'' } \tuplet 3/2 { d'''! e''' b''' } \tuplet 3/2 { c'''' a''' g''' } \tuplet 3/2 { fis''' e''' d''' } | % m.61
  \tuplet 3/2 { c'''16\p d''' cis''' } \tuplet 3/2 { d''' d'''' d''' } \tuplet 3/2 { a'' b'' ais'' } \tuplet 3/2 { b'' b''' b'' } | % m.62
  \ottava #0
  \tuplet 3/2 { e''16 g'' fis'' } \tuplet 3/2 { g'' g''' g'' } \tuplet 3/2 { c'' d'' cis'' } \tuplet 3/2 { d'' d''' d'' } | % m.63
  \tuplet 3/2 { c''16\< b' c'' } \tuplet 3/2 { c'''! d''' c''' } \tuplet 3/2 { b'' c''' b'' } \tuplet 3/2 { a'' b'' a''\! } | % m.64

  % System 4 (m. 65-68)
  \tuplet 3/2 { d'''16 d'' cis'' } \tuplet 3/2 { d'' b'' g'' } \tuplet 3/2 { c'''! d'' cis'' } \tuplet 3/2 { d'' a'' fis'' } | % m.65
  \tuplet 3/2 { g''16\f b'' d'' } \tuplet 3/2 { g'' b'' d''' } \ottava #1 \tuplet 3/2 { d'''' e''' dis''' } \tuplet 3/2 { e''' c''' a'' } | % m.66
  \tuplet 3/2 { b''16 g'' b'' } \tuplet 3/2 { d'''! e''' b''' } \tuplet 3/2 { c'''' a''' g''' } \tuplet 3/2 { fis''' e''' d''' } | % m.67
  \tuplet 3/2 { b''16 d''' g'' } \tuplet 3/2 { b'' d''' g''' } \tuplet 3/2 { d'''' e''' dis''' } \tuplet 3/2 { e''' c''' a'' } | % m.68

  % System 5 (m. 69-72)
  \tuplet 3/2 { b''16 g'' b'' } \tuplet 3/2 { d'''! e''' b''' } \tuplet 3/2 { c'''' a''' g''' } \tuplet 3/2 { fis''' e''' d''' } | % m.69
  \tuplet 3/2 { c'''16\p d''' cis''' } \tuplet 3/2 { d''' d'''' d''' } \tuplet 3/2 { a'' b'' ais'' } \tuplet 3/2 { b'' b''' b'' } | % m.70
  \ottava #0
  \tuplet 3/2 { e''16 g'' fis'' } \tuplet 3/2 { g'' g''' g'' } \tuplet 3/2 { c'' d'' cis'' } \tuplet 3/2 { d'' d''' d'' } | % m.71
  \tuplet 3/2 { c''16\< b' c'' } \tuplet 3/2 { c'''! d''' c''' } \tuplet 3/2 { b'' c''' b'' } \tuplet 3/2 { a'' b'' a''\! } | % m.72

  % System 6 (m. 73-76)
  \tuplet 3/2 { d'''16 d'' cis'' } \tuplet 3/2 { d'' b'' g'' } \tuplet 3/2 { c'''! d'' cis'' } \tuplet 3/2 { d'' a'' fis'' } | % m.73
  \tuplet 3/2 { g''16_\markup { \italic "cresc." } b'' g'' } \tuplet 3/2 { d'' d''' d'' } \tuplet 3/2 { c'' d'' c'' } \tuplet 3/2 { a' c'' a' } | % m.74
  \tuplet 3/2 { b'16 d'' b' } \tuplet 3/2 { d'' d''' d'' } \tuplet 3/2 { c'' d'' c'' } \tuplet 3/2 { a' c'' a' } | % m.75
  \tuplet 3/2 { b'16\f d'' b' } \tuplet 3/2 { d'' d''' d'' } \tuplet 3/2 { c'' d'' c'' } \tuplet 3/2 { a' c'' a' } | % m.76

  % System 7 (m. 77-81)
  \tuplet 3/2 { b'16 d'' b' } \tuplet 3/2 { d'' d''' d'' } \tuplet 3/2 { c'' d'' c'' } \tuplet 3/2 { a' c'' a' } | % m.77
  \tuplet 3/2 { b'16\ff d'' g'' } \tuplet 3/2 { b'' d''' g''' } \tuplet 3/2 { b''' g''' d''' } \tuplet 3/2 { b'' g'' d'' } | % m.78
  \tuplet 3/2 { b''16 g'' d'' } \tuplet 3/2 { b' g' d' } \tuplet 3/2 { b' g' d' } \clef bass \tuplet 3/2 { b g d } | % m.79
  b,8 r8 \clef treble <b' d'' g'' b''>8 r8 | % m.80
  <g b d' g'>4 r4 \bar "|." | % m.81
}

lower = {
  \clef bass
  \key g \major
  \time 2/4
  \mergeDifferentlyHeadedOn

  % Page 1 (p. 34), System 1 (m. 1-4)
  \clef treble
  <g' b'>8-. d'8-. <fis' a'>8-. d'8-. | % m.1
  <e' g'>8-. d'8-. <d' fis'>8-. d'8-. | % m.2
  g8-. <b d' g'>8-. c'8-. <e' g'>8-. | % m.3
  g8-. <b d'>8-. \clef bass b8-. <g d'>8-. | % m.4

  % System 2 (m. 5-8)
  fis8-. <a d'>8-. g8-. <b d'>8-. | % m.5
  a,8-. <c e a>8-. a,8-. <cis e a>8-. | % m.6
  << { \voiceOne d4 a,4 } \new Voice { \voiceTwo d8( <fis a>8 a,8 <e g a>8) } >> \oneVoice | % m.7
  <d fis>8( d'8 c'!8 a8) | % m.8

  % System 3 (m. 9-12)
  <b d'>8-. d8-. <fis a d'>8-. d8-. | % m.9
  <g b d'>8-. d8-. <a c' d'>8-. d8-. | % m.10
  g,8-. <b, d g>8-. c8-. <e g c'>8-. | % m.11
  g,8-. <b, d g>8-. e,8-. <d gis b>8-. | % m.12

  % System 4 (m. 13-16)
  a,8-. <e a c'>8-. c8-. <a c' e'>8-. | % m.13
  d8-. <a c' d'>8-. d8-. <a c' d'>8-. | % m.14
  g8-. <b d'>8-. d8-. <g b>8-. | % m.15
  b,8-. <d g>8-. g,8-. <g b>8-. | % m.16

  % System 5 (m. 17-20)
  <d, d>8 a8( <d' fis'>8 a8) | % m.17
  g,8 a8( <e' g'>8 a8) | % m.18
  g,8 a8( <cis' e'>8 a8) | % m.19
  d8 a8( <d' fis'>8 a8) | % m.20

  % System 6 (m. 21-24)
  << { \voiceOne g2 } \new Voice { \voiceTwo g8( a8 cis'8 e'8) } >> \oneVoice | % m.21
  << { \voiceOne fis2 } \new Voice { \voiceTwo fis8( a8 d'8 fis'8) } >> \oneVoice | % m.22
  << { \voiceOne g2 } \new Voice { \voiceTwo g8( a8 cis'8 e'8) } >> \oneVoice | % m.23
  << { \voiceOne fis2 } \new Voice { \voiceTwo fis8( a8 d'8 fis'8) } >> \oneVoice | % m.24

  % Page 2 (p. 35), System 1 (m. 25-28)
  g8-. <b e' g'>8-. fis8-. <ais dis' fis'>8-. | % m.25
  << { \voiceOne g4 e4 } \new Voice { \voiceTwo g8( <d' g'>8 e8 <b e'>8) } >> \oneVoice \clef treble | % m.26
  a8( <d' e' g'>8 a8 <cis' e' g'>8) \clef bass | % m.27
  d8-. <a fis'>8-. d8-. a8-. | % m.28

  % System 2 (m. 29-32)
  << { \voiceOne g,2 } \new Voice { \voiceTwo g,8( a,8 cis8 e8) } >> \oneVoice | % m.29
  << { \voiceOne fis,2 } \new Voice { \voiceTwo fis,8( a,8 d8 fis8) } >> \oneVoice | % m.30
  << { \voiceOne g,2 } \new Voice { \voiceTwo g,8( a,8 cis8 e8) } >> \oneVoice | % m.31
  << { \voiceOne fis,2 } \new Voice { \voiceTwo fis,8( a,8 d8 fis8) } >> \oneVoice | % m.32

  % System 3 (m. 33-36)
  << { \voiceOne fis,2 } \new Voice { \voiceTwo fis,8 c!8 dis8 a8 } >> \oneVoice | % m.33
  << { \voiceOne g,2 } \new Voice { \voiceTwo g,8 b,8 e8 g8 } >> \oneVoice | % m.34
  a,8 <e a c'>8-. a,8 <cis e a>8-. | % m.35
  <d fis>4-> d,8-. <d a c'!>8-. | % m.36

  % System 4 (m. 37-40)
  g,8-. <d g bes>8-. bes,8-. <d g>8-. | % m.37
  d,8-. <d fis>8 d,8-. <d a c'!>8-. | % m.38
  g,8-. <d g bes>8-. bes,8-. <d g>8-. | % m.39
  <d, d>8 <fis a>8( d8 <fis a>8) | % m.40

  % System 5 (m. 41-44)
  <d, d>8 <g cis'>8( d8 <g cis'>8) | % m.41
  <d, d>8\sustainOn d8~ <d a c'! fis'>4~ | % m.42
  <d a c' fis'>8\sustainOff r8 r4 \clef treble | % m.43
  <g' b'>8-. d'8-. <fis' a'>8-. d'8-. | % m.44

  % System 6 (m. 45-48)
  <e' g'>8-. d'8-. <d' fis'>8-. d'8-. | % m.45
  g8-. <b d' g'>8-. c'8-. <e' g'>8-. | % m.46
  g8-. <b d'>8-. \clef bass b8-. <g d'>8-. | % m.47
  fis8-. <a d'>8-. g8-. <b d'>8-. | % m.48

  % System 7 (m. 49-52)
  a,8-. <c e a>8-. a,8-. <cis e a>8-. | % m.49
  << { \voiceOne d4 a,4 } \new Voice { \voiceTwo d8( <fis a>8 a,8 <e g a>8) } >> \oneVoice | % m.50
  <d fis>8( d'8 c'!8 a8) | % m.51
  <b d'>8-. d8-. <fis a d'>8-. d8-. | % m.52

  % Page 3 (p. 36), System 1 (m. 53-56)
  <g b d'>8-. d8-. <a c' d'>8-. d8-. | % m.53
  g,8-. <b, d g>8-. c8-. <e g c'>8-. | % m.54
  g,8-. <b, d g>8-. e,8-. <d gis b>8-. | % m.55
  a,8-. <a c'>8-. c8-. <a c'>8-. | % m.56

  % System 2 (m. 57-60)
  <d, d>8 <g b d'>8( d8 <g b d'>8) | % m.57
  g,8-. <d g b>8-. c8-. <e a c'>8-. | % m.58
  d8-. <d g b>8-. d,8-. <d fis a>8-. | % m.59
  g,8-. <d g b>8-. c8-. <e a c'>8-. | % m.60

  % System 3 (m. 61-64)
  d8-. <d g b>8-. d,8-. <d fis a>8-. \clef treble | % m.61
  <g' b' d''>8-. <fis' a' d''>8-. <e' g' b'>8-. <d' fis' b'>8-. | % m.62
  <c' e' g'>8-. <b d' g'>8-. <a c' e'>8-. <fis! a d'>8-. \clef bass | % m.63
  <g d'>8-. <g, d>8-. <a, d>8-. <b, d>8-. | % m.64

  % System 4 (m. 65-68)
  d8-. <g b d'>8-. d8-. <a c' d'>8-. | % m.65
  g,8-. <d g b>8-. c8-. <e a c'>8-. | % m.66
  d8-. <d g b>8-. d,8-. <d fis a>8-. | % m.67
  g,8-. <d g b>8-. c8-. <e a c'>8-. | % m.68

  % System 5 (m. 69-72)
  d8-. <d g b>8-. d,8-. <d fis a>8-. \clef treble | % m.69
  <g' b' d''>8-. <fis' a' d''>8-.-> <e' g' b'>8-. <d' fis' b'>8-.-> | % m.70
  <c' e' g'>8-. <b d' g'>8-.-> <a c' e'>8-. <fis! a d'>8-.-> \clef bass | % m.71
  <g d'>8-. <g, d>8-. <a, d>8-. <b, d>8-. | % m.72

  % System 6 (m. 73-76)
  d8-. <g b d'>8-. d8-. <a c' d'>8-. | % m.73
  <g b d'>8( d8 <fis a d'>8 d8) | % m.74
  <g b d'>8( d8 <fis a d'>8 d8) | % m.75
  << { \voiceOne d4 d4 } \new Voice { \voiceTwo g,8( d,8 fis,8 d,8) } >> \oneVoice | % m.76

  % System 7 (m. 77-81)
  << { \voiceOne d4 d4 } \new Voice { \voiceTwo g,8( d,8 fis,8 d,8) } >> \oneVoice | % m.77
  <g, d g>8\sustainOn r8 \clef treble <g' d'' g''>8 r8 | % m.78
  <g b d'>8 r8 \clef bass <g, d g>8 r8 | % m.79
  <g,, d, g,>8 r8 <g, d g>8 r8 | % m.80
  <g,, g,>4 r4\sustainOff \bar "|." | % m.81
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
    \tempo 4 = 120
  }
}
