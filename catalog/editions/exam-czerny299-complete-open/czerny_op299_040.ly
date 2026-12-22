\version "2.26.0"

\header {
  title = "The School of Velocity, Op. 299 — No. 40"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upperHigh = {
  \clef treble
  \key f \major
  \time 2/4
  \tempo "Allegrissimo, quasi presto" 4 = 120
  \omit TupletNumber
  \omit TupletBracket

  \repeat volta 2 {
    % p096_s1 (m.1-3)
    \ottava #1
    \tuplet 6/4 { f''''16\p-\markup { \italic "leggiero." } f''' g''' a''' g''' f''' } \tuplet 6/4 { c''''16 c''' d''' e''' d''' c''' } | % m.1
    \ottava #0
    \tuplet 6/4 { f'''16 f'' g'' a'' g'' f'' } \tuplet 6/4 { c'''16 c'' d'' e'' d'' c'' } | % m.2
    \tuplet 6/4 { f''16 f' g' a' g' f' } \tuplet 6/4 { c''16 c' d' e' d' c' } | % m.3

    % p096_s2 (m.4-6)
    \tuplet 6/4 { f'16 \change Staff = "lower" \voiceOne f g a g f } \tuplet 6/4 { c'16 c d e d c } | % m.4
    \tuplet 6/4 { f16 e f a gis a } \change Staff = "upper" \oneVoice \tuplet 6/4 { c'16 b! c' f' e' f' } | % m.5
    \tuplet 6/4 { a'16 gis' a' c'' b'! c'' } \tuplet 6/4 { f''16 e'' f'' a'' gis'' a'' } | % m.6

    % p096_s3 (m.7-10)
    \ottava #1
    \tuplet 6/4 { b''!16 ais'' b'' g''' fis''' g''' } \tuplet 6/4 { b''16 ais'' b'' b'''! ais''' b''' } | % m.7
    \tuplet 6/4 { c'''16\f b''! c''' c'''' b'''! c'''' } r4 | % m.8
    <g''' c'''' e'''' g''''>8-!\ff r8 <e''' g''' c'''' e''''>8-! r8 | % m.9
    \ottava #0
    <g'' c''' e''' g'''>8-! r8 <e'' g'' c''' e'''>8-! r8 | % m.10

    % p096_s4 (m.11-13)
    <g' c'' e'' g''>8-! r8 <e' g' c'' e''>8-! r8 | % m.11
    <g c' e' g'>8-! r8 <e g c' e'>8-! r8 | % m.12
    \tuplet 6/4 { g16 fis g c' b! c' } \tuplet 6/4 { e'16 d' e' g' fis' g' } | % m.13

    % p096_s5 (m.14-17)
    \tuplet 6/4 { b'!16\sf ais' b' g'' fis'' g'' } \tuplet 6/4 { d''16 cis'' d'' d''' cis''' d''' } | % m.14
    \tuplet 6/4 { c''!16\sf b'! c'' c'''! b''! c''' } \tuplet 6/4 { bes'!16\sf a' bes' e''' dis''' e''' } | % m.15
    \tuplet 6/4 { f''16\sf e'' f'' f''' e''' f''' } r4 | % m.16
    \tuplet 6/4 { a'16\p gis' a' c'' b'! c'' } \tuplet 6/4 { f''16 e'' f'' a'' gis'' a'' } | % m.17

    % p096_s6 (m.18-20)
    \tuplet 6/4 { g''!16 fis'' g'' c''' b''! c''' } \ottava #1 \tuplet 6/4 { e'''16 dis''' e''' g''' fis''' g''' } | % m.18
    \tuplet 6/4 { f'''!16 e''' f''' b'''! ais''' b''' } \tuplet 6/4 { d''''16 cis'''' d'''' f'''' e'''' f'''' } | % m.19
    \tuplet 6/4 { e''''16 dis'''' e'''' c''''! b'''! c'''' } \tuplet 6/4 { g'''16 fis''' g''' e''' dis''' e''' } | % m.20

    % p097_s1 (m.21-24) — two-voice RH
    \voiceOne
    s8 \tuplet 3/2 { d''''16 cis'''' d'''' } \tuplet 6/4 { cis''''16 d'''' bes''' d'''' cis'''' d'''' } | % m.21
    s8 \tuplet 3/2 { c''''!16 b'''! c'''' } \tuplet 6/4 { b'''16 c'''' a''' c'''' b''' c'''' } | % m.22
    s8 \tuplet 3/2 { g'''16 fis''' g''' } \tuplet 6/4 { fis'''16 g''' e''' g''' fis''' g''' } | % m.23
    \ottava #0
    s8 \tuplet 3/2 { b''!16 ais'' b'' } \tuplet 6/4 { ais''16 b'' g'' b'' ais'' b'' } | % m.24

    % p097_s2 (m.25-28) — flagged 16th melody octaves
    \tuplet 6/4 { c'''16 s16 s s s s } \tuplet 6/4 { e'''16 s16 s s s s } | % m.25
    \tuplet 6/4 { d'''16 s16 s s s s } \tuplet 6/4 { c'''16 s16 s s s s } | % m.26
    \tuplet 6/4 { c'''16 s16 s s s s } \tuplet 6/4 { b''!16 s16 s s s s } | % m.27
    \tuplet 6/4 { f'''16 s16 s s s s } \tuplet 6/4 { b''!16 s16 s s s s } | % m.28

    % p097_s3 (m.29-32) — p dolce echo
    \tuplet 6/4 { c'''16 s16 s s s s } \tuplet 6/4 { e'''16 s16 s s s s } | % m.29
    \tuplet 6/4 { d'''16 s16 s s s s } \tuplet 6/4 { c'''16 s16 s s s s } | % m.30
    \tuplet 6/4 { c'''16 s16 s s s s } \tuplet 6/4 { b''!16 s16 s s s s } | % m.31
    \tuplet 6/4 { f'''16 s16 s s s s } \tuplet 6/4 { b''!16 s16 s s s s } | % m.32

    % p097_s4 (m.33-36)
    \oneVoice
    <c'' e'' g'' c'''>8-\markup { \italic "cresc." } r8 <e'' g'' c''' e'''>8 r8 | % m.33
    <f'' a'' c''' f'''>8 r8 <fis'' c''' ees''' fis'''>8 r8 | % m.34
    \ottava #1
    <g'' c''' e'''! g'''>8\f r8 <a''! c''' ees''' a'''!>8 r8 | % m.35
    <b''! d''' aes''' b'''!>8 r8 <cis''' g''' bes''' cis''''>8 r8 | % m.36

    % p097_s5 (m.37-40)
    <d''' a'''! d''''>8\ff r8 <ees''' a''' c''''! ees''''>8 r8 | % m.37
    <e'''! g''' c'''' e''''!>8 r8 <d''' f''' b'''! d''''>8 r8 | % m.38
    \tuplet 6/4 { <c''' e''' c''''>16\sf g''' e''' c''' g'' e'' } \ottava #0 \voiceOne \tuplet 6/4 { c''16 g' e' \change Staff = "lower" c' g e } \change Staff = "upper" \oneVoice | % m.39
    R2 | % m.40
  }

  \repeat volta 2 {
    % p098_s1 (m.41-44) — sustained half-note octaves over sextuplet inner voice
    \voiceOne
    <c'' c'''>2~\f-\markup { \italic "ten." } | % m.41
    <c'' c'''>2 | % m.42
    <d'' d'''>2~\sf | % m.43
    <d'' d'''>2 | % m.44

    % p098_s2 (m.45-47)
    \tuplet 6/4 { bes''16\sf( c''' bes'' c''' bes'' c''' } \tuplet 6/4 { bes''16 c''' bes'' c''' bes'' c''' } | % m.45
    \tuplet 6/4 { a''16\sf c''' a'' c''' a'' c''' } \tuplet 6/4 { a''16 c''' a'' c''' a'' c''') } | % m.46
    \tuplet 6/4 { g''16( c''' b''! c''' b'' c''' } \tuplet 6/4 { r16 g''16-\markup { \italic "dim." } fis'' g'' fis'' g'') } | % m.47

    % p098_s3 (m.48-50)
    \tuplet 6/4 { r16 e''16( dis'' e'' dis'' e'' } \tuplet 6/4 { r16 c''16 b'! c'' b' c'') } | % m.48
    \oneVoice
    \tuplet 6/4 { c'16\p-\markup { \italic "leggiero." } b! c' g' fis' g' } \tuplet 6/4 { c''16 b'! c'' g'' fis'' g'' } | % m.49
    \ottava #1
    \tuplet 6/4 { c'''16 b''! c''' c'''' bes''' g''' } \ottava #0 \tuplet 6/4 { c'''16 bes'' g'' c'' bes' g' } | % m.50

    % p098_s4 (m.51-53)
    \tuplet 6/4 { c'16 b! c' a' gis' a' } \tuplet 6/4 { c''16 b'! c'' a'' gis'' a'' } | % m.51
    \ottava #1
    \tuplet 6/4 { c'''16 b''! c''' c'''' a''' f''' } \ottava #0 \tuplet 6/4 { c'''16 a'' f'' c'' a' f' } | % m.52
    \tuplet 6/4 { g'16 fis' g' d'' cis'' d'' } \tuplet 6/4 { d'''16 cis''' d''' d'' cis'' d'' } | % m.53

    % p098_s5 (m.54-56)
    \tuplet 6/4 { f'16 e' f' f'' e'' f'' } \tuplet 6/4 { f'''16 e''' f''' f'' e'' f'' } | % m.54
    \tuplet 6/4 { g'16 fis' g' g'' fis'' g'' } \ottava #1 \tuplet 6/4 { g'''16-\markup { \italic "cresc." } fis''' g''' c''' b''! c''' } | % m.55
    \tuplet 6/4 { d'''16\< c''' d''' e''' d''' e''' } \tuplet 6/4 { f'''!16 e''' f''' g''' fis''' g''' } | % m.56

    % p099_s1 (m.57-60) — F major varied recapitulation
    \tuplet 6/4 { a'''16\f c'''' a''' f''' f'''' f''' } \tuplet 6/4 { f'''16 a''' f''' c''' c'''' c''' } | % m.57
    \ottava #0
    \tuplet 6/4 { a''16 c''' a'' f'' f''' f'' } \tuplet 6/4 { f''16 a'' f'' c'' c''' c'' } | % m.58
    \tuplet 6/4 { a'16 c'' a' f' f'' f' } \tuplet 6/4 { f'16-\markup { \italic "dimin." } a' f' c' c'' c' } | % m.59
    \tuplet 6/4 { a16 c' a f f' f } \change Staff = "lower" \voiceOne \tuplet 6/4 { f16 a f c c' c } \change Staff = "upper" \oneVoice | % m.60

    % p099_s2 (m.61-64)
    \tuplet 6/4 { f16\p a gis a c' b! } \tuplet 6/4 { c'16 f' e' f' a' gis' } | % m.61
    \tuplet 6/4 { a'16 c'' b'! c'' f'' e'' } \tuplet 6/4 { f''16 a'' gis'' a'' c''' a'' } | % m.62
    \ottava #1
    \tuplet 6/4 { g''!16 fis''' g''' a''' g''' fis''' } \tuplet 6/4 { g'''16 b'''! d'''' f''''! d'''' b''' } | % m.63
    \tuplet 6/4 { c''''16 g''' e''' c''' g'' e'' } c''8 r8 | % m.64

    % p099_s3 (m.65-68)
    <g''' c'''' e'''' g''''>8\ff r8 <e''' g''' c'''' e''''>8 r8 | % m.65
    \ottava #0
    <g'' c''' e''' g'''>8 r8 <e'' g'' c''' e'''>8 r8 | % m.66
    <a' c'' f'' a''>8 r8 <a' cis'' g''>8 r8 | % m.67
    <a' d'' f''>8 r8 <d'' f'' aes'' d'''>8 r8 | % m.68

    % p099_s4 (m.69-72)
    \tuplet 6/4 { c''16\p b'! c'' d'' c'' b' } \tuplet 6/4 { c''16 b''! c''' d''' c''' b'' } | % m.69
    \ottava #1
    \tuplet 6/4 { c'''16 b'''! c'''' d'''' c'''' b''' } \tuplet 6/4 { c''''16 bes''' g''' e''' c''' e''' } | % m.70
    f'''8\fp\noBeam \ottava #0 \tuplet 3/2 { c'16[ d' e'] } \tuplet 6/4 { f'16-\markup { \italic "leggiero." } g' a' bes' c'' d'' } | % m.71
    \tuplet 6/4 { e''16 f'' g'' a'' bes'' c''' } \ottava #1 \tuplet 6/4 { d'''16 e''' f''' g''' a''' bes''' } | % m.72

    % p099_s5 (m.73-76)
    \tuplet 6/4 { c''''16 c''' c'''' bes''' a''' g''' } \ottava #0 \tuplet 6/4 { c'''16 bes'' g'' e'' c'' b'! } | % m.73
    \tuplet 6/4 { c''16 b''! c''' bes'' a'' g'' } \tuplet 6/4 { c''16 bes' g' e' c' bes } | % m.74
    \tuplet 6/4 { a16 b! c' d' c' b } \tuplet 6/4 { c'16-\markup { \italic "cresc." } b'! c'' d'' c'' b' } | % m.75
    \tuplet 6/4 { c''16 b''! c''' d''' c''' b'' } \ottava #1 \tuplet 6/4 { c'''16 b'''! c'''' d'''' c'''' b''' } | % m.76

    % p099_s6 (m.77-80)
    \tuplet 6/4 { c''''16 e'''' d'''' c'''' bes''' a''' } \tuplet 6/4 { g'''16 f''' e''' d''' c''' b''! } | % m.77
    \ottava #0
    \tuplet 6/4 { c'''16 e''' d''' c''' bes'' a'' } \tuplet 6/4 { g''16 f'' e'' d'' c'' bes' } | % m.78
    <a' c'' f'' a''>4.\f( f''8)-! | % m.79
    <g' bes' e'' g''>4.( e''8)-! | % m.80

    % p100_s1 (m.81-84)
    <bes' d'' g'' bes''>4.\sf( g''8)-! | % m.81
    <g' c'' e'' g''>4.( e''8)-! | % m.82
    <c'' e'' a'' c'''>4.\sf( a''8)-! | % m.83
    <a' d'' f'' a''>4.( f''8)-! | % m.84

    % p100_s2 (m.85-88)
    <d'' f'' bes'' d'''>4\ff <f'' aes'' d''' f'''>4 | % m.85
    <c'' f'' a''! c'''>4 <e' bes' c'' e''>4 | % m.86
    \voiceOne
    \tuplet 6/4 { f''16\fp s16 s s s s } \tuplet 6/4 { a''16 s16 s s s s } | % m.87
    \tuplet 6/4 { s16 c''16( d'' c'' d'' c'' } \tuplet 6/4 { s16 c''16 d'' c'' d'' c'') } | % m.88

    % p100_s3 (m.89-92)
    \tuplet 6/4 { f''16 s16 s s s s } \tuplet 6/4 { a''16 s16 s s s s } | % m.89
    \tuplet 6/4 { s16 c''16( d'' c'' d'' c'' } \tuplet 6/4 { s16 c''16 d'' c'' d'' c'') } | % m.90
    f''4( a''4 | % m.91
    c'''4 f'''4) | % m.92

    % p100_s4 (m.93-96)
    \ottava #1
    a'''4\f( c''''4 | % m.93
    f''''4 f''''4) | % m.94
    \oneVoice
    \tuplet 6/4 { f''''16\ff c'''' a''' \ottava #0 f''' c''' a'' } \tuplet 6/4 { f'''16 c''' a'' f'' c'' a' } | % m.95
    \voiceOne \tuplet 6/4 { f'16 \change Staff = "lower" c' a f c a, } \tuplet 6/4 { f,16 a, c f a c' } \change Staff = "upper" \oneVoice | % m.96

    % p100_s5 (m.97-102)
    \tuplet 6/4 { f'16 a' c'' f'' a'' c''' } \ottava #1 \tuplet 6/4 { f'''16 a''' c'''' f'''' c'''' a''' } | % m.97
    \ottava #0
    \tuplet 6/4 { f'''16 c''' a'' f'' c'' a' } \voiceOne \tuplet 6/4 { f'16 \change Staff = "lower" c' a f c a, } \change Staff = "upper" \oneVoice | % m.98
    r4 <a' c'' f'' a''>8 r8 | % m.99
    <g' bes' e'' g''>8 r8 <a' c'' f'' a''>8 r8 | % m.100
    <g' bes' e'' g''>8 r8 <f'' a'' c''' f'''>8 r8 | % m.101
    <f a c' f'>8 r8 r4 | % m.102
  }
}

upperLow = {
  \key f \major
  \time 2/4
  \omit TupletNumber
  \omit TupletBracket
  \voiceTwo

  \repeat volta 2 {
    s2 | % m.1
    s2 | % m.2
    s2 | % m.3
    s2 | % m.4
    s2 | % m.5
    s2 | % m.6
    s2 | % m.7
    s2 | % m.8
    s2 | % m.9
    s2 | % m.10
    s2 | % m.11
    s2 | % m.12
    s2 | % m.13
    s2 | % m.14
    s2 | % m.15
    s2 | % m.16
    s2 | % m.17
    s2 | % m.18
    s2 | % m.19
    s2 | % m.20

    % p097_s1 (m.21-24) — sustained lower voice under 8va (m.21-23) then loco (m.24)
    \tuplet 3/2 { d'''!16-\markup { \italic "cresc." } cis''' d'''~ } d'''4. | % m.21
    \tuplet 3/2 { c'''!16 b''! c'''~ } c'''4. | % m.22
    \tuplet 3/2 { g''16\f fis'' g''~ } g''4. | % m.23
    \tuplet 3/2 { b'!16 ais' b'~ } b'4. | % m.24

    % p097_s2 (m.25-28)
    \tuplet 6/4 { c''16\ff g'' a''! g'' a'' g'' } \tuplet 6/4 { e''16 g'' a'' g'' a'' g'' } | % m.25
    \tuplet 6/4 { d''16 g'' a'' g'' a'' g'' } \tuplet 6/4 { c''16 g'' a'' g'' a'' g'' } | % m.26
    \tuplet 6/4 { c''16 g'' a'' g'' a'' g'' } \tuplet 6/4 { b'!16 g'' a'' g'' a'' g'' } | % m.27
    \tuplet 6/4 { f''16\sf g'' a'' g'' a'' g'' } \tuplet 6/4 { b'!16 g'' a'' g'' a'' g'' } | % m.28

    % p097_s3 (m.29-32)
    \tuplet 6/4 { c''16\p-\markup { \italic "dolce." } g'' a'' g'' a'' g'' } \tuplet 6/4 { e''16 g'' a'' g'' a'' g'' } | % m.29
    \tuplet 6/4 { d''16 g'' a'' g'' a'' g'' } \tuplet 6/4 { c''16 g'' a'' g'' a'' g'' } | % m.30
    \tuplet 6/4 { c''16 g'' a'' g'' a'' g'' } \tuplet 6/4 { b'!16 g'' a'' g'' a'' g'' } | % m.31
    \tuplet 6/4 { f''16 g'' a'' g'' a'' g'' } \tuplet 6/4 { b'!16 g'' a'' g'' a'' g'' } | % m.32

    s2 | % m.33
    s2 | % m.34
    s2 | % m.35
    s2 | % m.36
    s2 | % m.37
    s2 | % m.38
    s2 | % m.39
    s2 | % m.40
  }

  \repeat volta 2 {
    % p098_s1 (m.41-44) — inner sextuplets under tied half-note octaves
    \tuplet 6/4 { s16 e''16 g'' e'' g'' e'' } \tuplet 6/4 { g''16 e'' g'' e'' g'' e'' } | % m.41
    \tuplet 6/4 { g''16 e'' g'' e'' g'' e'' } \tuplet 6/4 { g''16 e'' g'' e'' g'' e'' } | % m.42
    \tuplet 6/4 { s16 f''16 a'' f'' a'' f'' } \tuplet 6/4 { a''16 f'' a'' f'' a'' f'' } | % m.43
    \tuplet 6/4 { a''16 f'' a'' f'' a'' f'' } \tuplet 6/4 { a''16 f'' a'' f'' a'' f'' } | % m.44

    % p098_s2 (m.45-47)
    <e'' g''>2 | % m.45
    <c'' f''>2 | % m.46
    <c'' e''>4 <c'' e''>4 | % m.47

    % p098_s3 (m.48)
    <g' c''>4 <e' g'>4 | % m.48

    s2 | % m.49
    s2 | % m.50
    s2 | % m.51
    s2 | % m.52
    s2 | % m.53
    s2 | % m.54
    s2 | % m.55
    s2 | % m.56
    s2 | % m.57
    s2 | % m.58
    s2 | % m.59
    s2 | % m.60
    s2 | % m.61
    s2 | % m.62
    s2 | % m.63
    s2 | % m.64
    s2 | % m.65
    s2 | % m.66
    s2 | % m.67
    s2 | % m.68
    s2 | % m.69
    s2 | % m.70
    s2 | % m.71
    s2 | % m.72
    s2 | % m.73
    s2 | % m.74
    s2 | % m.75
    s2 | % m.76
    s2 | % m.77
    s2 | % m.78
    s2 | % m.79
    s2 | % m.80
    s2 | % m.81
    s2 | % m.82
    s2 | % m.83
    s2 | % m.84
    s2 | % m.85
    s2 | % m.86

    % p100_s2-s4 (m.87-94)
    \tuplet 6/4 { f'16 c'' d'' c'' d'' c'' } \tuplet 6/4 { a'16 c'' d'' c'' d'' c'' } | % m.87
    <g' g''>4 <e' e''>4 | % m.88
    \tuplet 6/4 { f'16 c'' d'' c'' d'' c'' } \tuplet 6/4 { a'16 c'' d'' c'' d'' c'' } | % m.89
    <g' g''>4 <e' e''>4 | % m.90
    \tuplet 6/4 { f'16 c'' d'' c'' d'' c'' } \tuplet 6/4 { a'16 f'' g'' f'' g'' f'' } | % m.91
    \tuplet 6/4 { c''16 a'' bes'' a'' bes'' a'' } \tuplet 6/4 { f''16 c''' d''' c''' d''' c''' } | % m.92
    \tuplet 6/4 { a''16 f''' g''' f''' g''' f''' } \tuplet 6/4 { c'''16 a''' bes''' a''' bes''' a''' } | % m.93
    \tuplet 6/4 { f'''16 c'''' d'''' c'''' d'''' c'''' } \tuplet 6/4 { f'''16 c'''' d'''' c'''' d'''' c'''' } | % m.94

    s2 | % m.95
    s2 | % m.96
    s2 | % m.97
    s2 | % m.98
    s2 | % m.99
    s2 | % m.100
    s2 | % m.101
    s2 | % m.102
  }
}

lowerHigh = {
  \clef bass
  \key f \major
  \time 2/4
  \omit TupletNumber
  \omit TupletBracket

  \repeat volta 2 {
    % p096_s1 (m.1-3)
    \clef treble
    <f'' a''>8-! r8 <c'' f'' a'' c'''>8-! r8 | % m.1
    <f' a'>8-! r8 <c' f' a' c''>8-! r8 \clef bass | % m.2
    <f a>8-! r8 <c f a c'>8-! r8 | % m.3

    % p096_s2 (m.4-6)
    \voiceTwo
    <f, a,>8-! r8 <c, f, a, c>8-! r8 | % m.4
    <f, a,>8-! r8 \oneVoice r8 c8-\markup { \italic "cresc." }( | % m.5
    f8)-! c8-! a,8-! f,8-! | % m.6

    % p096_s3 (m.7-10)
    g,8 <g d' f'>8 g,8 <g d' g'>8 | % m.7
    c8 <g c' e'>8 <c, c>8 r8 | % m.8
    \tuplet 6/4 { r16 \clef treble e''16 f'' g'' f'' e'' } \tuplet 6/4 { r16 c''16 d'' e'' d'' c'' } | % m.9
    \tuplet 6/4 { r16 e'16 f' g' f' e' } \tuplet 6/4 { r16 c'16 d' e' d' c' } \clef bass | % m.10

    % p096_s4 (m.11-13)
    \tuplet 6/4 { r16 e16 f g f e } \tuplet 6/4 { r16 c16 d e d c } | % m.11
    \tuplet 6/4 { r16 e,16 f, g, f, e, } \tuplet 6/4 { r16 c,16 d, e, d, c, } | % m.12
    <c,, c,>8 c8-! g,8-! e,8-! | % m.13

    % p096_s5 (m.14-17)
    <b,,! b,!>8-! <d g>8-! b,8-! <d g>8-! | % m.14
    <c, c>8-! <e g c'>8-! c8-! <g bes c'>8-! | % m.15
    f8-!( <a c' f'>8-! <f, f>8) r8 | % m.16
    f8-! \clef treble c'8( <f' a'>8 c'8) \clef bass | % m.17

    % p096_s6 (m.18-20)
    e8-! \clef treble c'8( <e' g'>8 c'8) \clef bass | % m.18
    d8-! g8( <b! f'>8 g8) | % m.19
    c8-! g8( <c' e'>8 g8) | % m.20

    % p097_s1 (m.21-24)
    <g, g>8 <bes f'>8( d8 <bes f'>8) | % m.21
    <fis, fis>8 <a ees'>8( d8 <a ees'>8) | % m.22
    <g, g>8 <c' e'!>8( e8 <c' e'>8) | % m.23
    <g, g>8 <d' f'>8( d8 <d' f'>8) | % m.24

    % p097_s2 (m.25-28)
    c8-! g8-! <c' e'>8-! g8-! | % m.25
    e8-! g8-! <c' e'>8-! g8-! | % m.26
    d8-! g8-! <b! f'>8-! g8-! | % m.27
    g,8-! g8-! <d' f'>8-! g8-! | % m.28

    % p097_s3 (m.29-32)
    c8-! g8-! <c' e'>8-! g8-! | % m.29
    e8-! g8-! <c' e'>8-! g8-! | % m.30
    d8-! g8-! <b! f'>8-! g8-! | % m.31
    g,8-! g8-! <d' f'>8-! g8-! | % m.32

    % p097_s4 (m.33-36)
    \tuplet 6/4 { c16 c' b! c' b c' } \tuplet 6/4 { bes,16 bes a bes a bes } | % m.33
    \tuplet 6/4 { a,16 a gis a gis a } \tuplet 6/4 { aes,16 aes g! aes g aes } | % m.34
    \tuplet 6/4 { g,16 g fis g fis g } \tuplet 6/4 { fis,16 fis eis fis eis fis } | % m.35
    \tuplet 6/4 { f,!16 f! e! f e f } \tuplet 6/4 { e,16 e dis e dis e } | % m.36

    % p097_s5 (m.37-40)
    \tuplet 6/4 { f,16 f e f e f } \tuplet 6/4 { fis,16 fis eis fis eis fis } | % m.37
    \tuplet 6/4 { g,16 g fis g fis g } \tuplet 6/4 { g,,16 g, fis, g, fis, g, } | % m.38
    <c, e, g, c>8 r8 \voiceTwo <c e g c'>8 r8 \oneVoice | % m.39
    <c, c>8\sf-! r8 r4 | % m.40
  }

  \repeat volta 2 {
    % p098_s1 (m.41-44)
    r8 <c c'>8-! <b,! b!>8-! <c c'>8-! | % m.41
    <bes, bes>8-! <c c'>8-! <g, g>8-! <c c'>8-! | % m.42
    r8 <c c'>8-! <b,! b!>8-! <c c'>8-! | % m.43
    <a, a>8-! <c c'>8-! <f, f>8-! <c c'>8-! | % m.44

    % p098_s2 (m.45-47)
    <e, e>8-! <g, g>8-! <e, e>8-! <c, c>8-! | % m.45
    <f, f>8-! <c, c>8-! <a,, a,>8-! <f,, f,>8-! | % m.46
    <c, c>8-! c,8-! e,8-! g,8-! | % m.47

    % p098_s3 (m.48-50)
    c8-! e8-! g8-! c'8-! | % m.48
    <e, e>8-! c8-! <g bes>8-! c8-! | % m.49
    <e, e>8-! c8-! <g bes>8-! c8-! | % m.50

    % p098_s4 (m.51-53)
    <f, f>8-! c8-! <a c'>8-! c8-! | % m.51
    <f, f>8-! c8-! <a c'>8-! c8-! | % m.52
    g,8-! <d bes>8-! bes,8-! <d bes>8-! | % m.53

    % p098_s5 (m.54-56)
    f,8-! <f a>8-! c8-! <f a>8-! | % m.54
    c,8-! c8-! <g bes c'>8-! r8 | % m.55
    R2 \clef treble | % m.56

    % p099_s1 (m.57-60)
    <f'' a''>8 r8 <c'' f'' a'' c'''>8 r8 | % m.57
    <f' a'>8 r8 <c' f' a' c''>8 r8 \clef bass | % m.58
    <f a>8 r8 <c f a c'>8 r8 | % m.59
    <f, a,>8 r8 \voiceTwo <c, f, a, c>8 r8 \oneVoice | % m.60

    % p099_s2 (m.61-64)
    <f,, f,>8 c8( <f a>8 c8) | % m.61
    f,8 c8( <f a>8 c8) | % m.62
    g,8 <e g c'>8 g,8 <d f g b!>8 | % m.63
    c8 <e g c'>8 c,8 r8 | % m.64

    % p099_s3 (m.65-68)
    \tuplet 6/4 { e,,16 e, f, g, f, e, } \tuplet 6/4 { c,16 c d e d c } | % m.65
    \tuplet 6/4 { e,16 e f g f e } \tuplet 6/4 { c16 c' d' e' d' c' } \clef treble | % m.66
    \tuplet 6/4 { f16 f' g' a' g' f' } \tuplet 6/4 { a16 e' f' g' f' e' } \clef bass | % m.67
    \tuplet 6/4 { d16 d' e' f' e' d' } \tuplet 6/4 { b,!16 b! c' d' c' b } | % m.68

    % p099_s4 (m.69-72)
    c8 \clef treble c'8( <e' g'>8 c'8) \clef bass | % m.69
    c8 g8( <bes c' e'>8 g8) | % m.70
    \tuplet 6/4 { f,16 c f a f c } \tuplet 6/4 { a,16 c f a f c } | % m.71
    \tuplet 6/4 { g,16 c e g e c } \tuplet 6/4 { bes,16 c e g e c } | % m.72

    % p099_s5 (m.73-76)
    \tuplet 6/4 { a,16 c f c' f c } \tuplet 6/4 { bes,16 c e g e c } | % m.73
    \tuplet 6/4 { g,16 bes, c e c bes, } \tuplet 6/4 { c,16 g, bes, c bes, g, } | % m.74
    \tuplet 6/4 { f,16 c f a f c } \tuplet 6/4 { a,16 c f a f c } | % m.75
    \tuplet 6/4 { f,16 c f a f c } \tuplet 6/4 { a,16 c f a f c } | % m.76

    % p099_s6 (m.77-80)
    \tuplet 6/4 { a,16 c f c' f c } \tuplet 6/4 { bes,16 c e g e c } | % m.77
    \tuplet 6/4 { g,16 bes, c e c bes, } \tuplet 6/4 { c,16 g, bes, c bes, g, } | % m.78
    \tuplet 6/4 { f,16 e, f, a, gis, a, } \tuplet 6/4 { c16 b,! c f e f } | % m.79
    \tuplet 6/4 { bes16 a c' g f g } \tuplet 6/4 { e16 dis e c bes, c } | % m.80

    % p100_s1 (m.81-84)
    \tuplet 6/4 { g,16 fis, g, bes, a, bes, } \tuplet 6/4 { d16 cis d g fis g } | % m.81
    \tuplet 6/4 { c'!16 b! d' g fis g } \tuplet 6/4 { e16 dis e c b,! c } | % m.82
    \tuplet 6/4 { a,16 gis, a, c b,! c } \tuplet 6/4 { e16 dis e a gis a } | % m.83
    \tuplet 6/4 { d'!16 cis' e' a gis a } \tuplet 6/4 { f16 e f d cis d } | % m.84

    % p100_s2 (m.85-88)
    \tuplet 6/4 { bes,16 d f bes a bes } \tuplet 6/4 { b,!16 f aes b! ais b } | % m.85
    \tuplet 6/4 { c16 f a! c' a f } \tuplet 6/4 { c,16 g, bes,! c bes, g, } | % m.86
    \voiceOne
    s8 \tuplet 3/2 { c'16 d' c' } \tuplet 6/4 { s16 c'16 d' c' d' c' } | % m.87
    \tuplet 6/4 { s16 c'16 d' c' d' c' } \tuplet 6/4 { s16 c'16 d' c' d' c' } | % m.88

    % p100_s3 (m.89-92)
    \tuplet 6/4 { s16 c'16 d' c' d' c' } \tuplet 6/4 { s16 c'16 d' c' d' c' } | % m.89
    \tuplet 6/4 { s16 c'16 d' c' d' c' } \tuplet 6/4 { s16 c'16-\markup { \italic "cresc." } d' c' d' c' } | % m.90
    \tuplet 6/4 { s16 c'16 d' c' d' c' } \tuplet 6/4 { s16 a16 bes a bes a } | % m.91
    \tuplet 6/4 { s16 f16 g f g f } \tuplet 6/4 { s16 c16 d c d c } | % m.92

    % p100_s4 (m.93-96)
    \tuplet 6/4 { s16 a,16 bes, a, bes, a, } \tuplet 6/4 { s16 f,16 g, f, g, f, } | % m.93
    \tuplet 6/4 { s16 c,16 d, c, d, c, } \tuplet 6/4 { s16 c,16 d, c, d, c, } | % m.94
    \oneVoice
    \tuplet 6/4 { f,,16 a,, c, f, a, c } \tuplet 6/4 { f16 a c' f' c' a } | % m.95
    \voiceTwo
    \tuplet 6/4 { f16 c a, f, c, a,, } \tuplet 6/4 { f,,16 a,, c, f, a, c } \clef treble \oneVoice | % m.96

    % p100_s5 (m.97-102)
    \tuplet 6/4 { f16 a c' f' a' c'' } \tuplet 6/4 { f''16 a'' c''' f''' c''' a'' } | % m.97
    \tuplet 6/4 { f''16 c'' a' f' c' a } \clef bass \voiceTwo \tuplet 6/4 { f16 c a, f, c, a,, } \oneVoice | % m.98
    <f,, f,>8 r8 <f a c' f'>8 r8 | % m.99
    <f, f>8 r8 <f a c' f'>8 r8 | % m.100
    <f, f>8 r8 <f, a, c f>8 r8 | % m.101
    <f,, f,>8 r8 r4 | % m.102
  }
}

lowerLow = {
  \key f \major
  \time 2/4
  \omit TupletNumber
  \omit TupletBracket
  \voiceTwo

  \repeat volta 2 {
    s2 | % m.1
    s2 | % m.2
    s2 | % m.3
    s2 | % m.4
    s2 | % m.5
    s2 | % m.6
    s2 | % m.7
    s2 | % m.8
    s2 | % m.9
    s2 | % m.10
    s2 | % m.11
    s2 | % m.12
    s2 | % m.13
    s2 | % m.14
    s2 | % m.15
    s2 | % m.16
    s2 | % m.17
    s2 | % m.18
    s2 | % m.19
    s2 | % m.20
    s2 | % m.21
    s2 | % m.22
    s2 | % m.23
    s2 | % m.24
    s2 | % m.25
    s2 | % m.26
    s2 | % m.27
    s2 | % m.28
    s2 | % m.29
    s2 | % m.30
    s2 | % m.31
    s2 | % m.32
    s2 | % m.33
    s2 | % m.34
    s2 | % m.35
    s2 | % m.36
    s2 | % m.37
    s2 | % m.38
    s2 | % m.39
    s2 | % m.40
  }

  \repeat volta 2 {
    s2 | % m.41
    s2 | % m.42
    s2 | % m.43
    s2 | % m.44
    s2 | % m.45
    s2 | % m.46
    s2 | % m.47
    s2 | % m.48
    s2 | % m.49
    s2 | % m.50
    s2 | % m.51
    s2 | % m.52
    s2 | % m.53
    s2 | % m.54
    s2 | % m.55
    s2 | % m.56
    s2 | % m.57
    s2 | % m.58
    s2 | % m.59
    s2 | % m.60
    s2 | % m.61
    s2 | % m.62
    s2 | % m.63
    s2 | % m.64
    s2 | % m.65
    s2 | % m.66
    s2 | % m.67
    s2 | % m.68
    s2 | % m.69
    s2 | % m.70
    s2 | % m.71
    s2 | % m.72
    s2 | % m.73
    s2 | % m.74
    s2 | % m.75
    s2 | % m.76
    s2 | % m.77
    s2 | % m.78
    s2 | % m.79
    s2 | % m.80
    s2 | % m.81
    s2 | % m.82
    s2 | % m.83
    s2 | % m.84
    s2 | % m.85
    s2 | % m.86

    % p100_s2-s4 (m.87-94) — lower bass melody under LH sextuplets
    f,8 s8 \tuplet 6/4 { a,16 s16 s s s s } | % m.87
    bes,4( c4) | % m.88
    \tuplet 6/4 { f16 s16 s s s s } \tuplet 6/4 { a,16 s16 s s s s } | % m.89
    bes,4( c4) | % m.90
    f4( c4 | % m.91
    a,4 f,4) | % m.92
    c,4( a,,4 | % m.93
    f,,4 f,,4) | % m.94

    s2 | % m.95
    s2 | % m.96
    s2 | % m.97
    s2 | % m.98
    s2 | % m.99
    s2 | % m.100
    s2 | % m.101
    s2 | % m.102
  }
}

\score {
  \new PianoStaff <<
    \new Staff = "upper" <<
      \new Voice = "upperHigh" \upperHigh
      \new Voice = "upperLow" \upperLow
    >>
    \new Staff = "lower" <<
      \new Voice = "lowerHigh" \lowerHigh
      \new Voice = "lowerLow" \lowerLow
    >>
  >>
  \layout {}
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "upper" <<
        \new Voice = "upperHigh" \upperHigh
        \new Voice = "upperLow" \upperLow
      >>
      \new Staff = "lower" <<
        \new Voice = "lowerHigh" \lowerHigh
        \new Voice = "lowerLow" \lowerLow
      >>
    >>
  }
  \midi {
    \tempo 4 = 120
  }
}
