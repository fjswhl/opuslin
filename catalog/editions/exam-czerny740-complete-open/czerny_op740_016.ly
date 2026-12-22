\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 16"
  subtitle = "Changing the Fingers in rapid Playing"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key c \major
  \time 2/4
  \tempo "Allegro vivace" 4 = 112
  \override TupletBracket.bracket-visibility = ##f

  % m.1-4
  r8 \ottava #1 \tuplet 3/2 { e''''16\p[ b''' c''''] }
    \tuplet 3/2 { g'''16[ fis''' g''' } \tuplet 3/2 { c''''16 e''' g'''] } | % m.1
  \omit TupletNumber
  \tuplet 3/2 { e'''16[ dis''' e''' } \tuplet 3/2 { g'''16 c''' e'''] }
    \tuplet 3/2 { c'''16[ b'' c''' } \tuplet 3/2 { e'''16 g'' c'''] } \ottava #0 | % m.2
  \tuplet 3/2 { g''16_\markup { \italic "cresc." }[ fis'' g'' } \tuplet 3/2 { c'''16 e'' g''] }
    \tuplet 3/2 { e''16[ dis'' e'' } \tuplet 3/2 { g''16 c'' e''] } | % m.3
  \tuplet 3/2 { c''16[ b' c'' } \tuplet 3/2 { e''16 g' c''] }
    \tuplet 3/2 { g'16[ fis' g' } \tuplet 3/2 { c''16 e' g'] } | % m.4

  % m.5-8
  f'8\fp \ottava #1 \tuplet 3/2 { f''''16[ cis'''' d''''] }
    \tuplet 3/2 { a'''16[ gis''' a''' } \tuplet 3/2 { d''''16 f''' a'''] } | % m.5
  \tuplet 3/2 { f'''16[ e''' f''' } \tuplet 3/2 { a'''16 d''' f'''] }
    \tuplet 3/2 { d'''16[ cis''' d''' } \tuplet 3/2 { f'''16 a'' d'''] } | % m.6
  \tuplet 3/2 { b''16[ ais'' b'' } \tuplet 3/2 { d'''16 g'' b''] } \ottava #0
    \tuplet 3/2 { g''16_\markup { \italic "cresc." }[ fis'' g'' } \tuplet 3/2 { b''16 d'' g''] } | % m.7
  \tuplet 3/2 { f''!16[ e'' f'' } \tuplet 3/2 { g''16 d'' f''] }
    \tuplet 3/2 { d''16[ cis'' d'' } \tuplet 3/2 { f''16 b' d''] } | % m.8

  % m.9-12
  e''8\fp \tuplet 3/2 { g'16[ c'' b'] }
    \tuplet 3/2 { a'16[ gis' a' } \tuplet 3/2 { cis''16 d'' c''!] } | % m.9
  \tuplet 3/2 { b'16_\markup { \italic "cresc." }[ ais' b' } \tuplet 3/2 { dis''16 e'' d''!] }
    \tuplet 3/2 { c''16[ f'' e'' } \tuplet 3/2 { d''16 g'' f''] } | % m.10
  <c'' e''>8\fp \tuplet 3/2 { g'16[ c'' b'] }
    \tuplet 3/2 { gis'16[ a' cis'' } \tuplet 3/2 { d''16 e'' c''!] } | % m.11
  \tuplet 3/2 { ais'16_\markup { \italic "cresc." }[ b' dis'' } \tuplet 3/2 { e''16 f''! d''!] }
    \tuplet 3/2 { c''16[ g'' f'' } \tuplet 3/2 { d''16 a''! g''] } | % m.12

  % m.13-16
  \tuplet 3/2 { e''16\f[ g'' e''' } \tuplet 3/2 { d'''16 b'' f'''] }
    \tuplet 3/2 { e''16[ a'' c''' } \tuplet 3/2 { b''16 g'' d'''] } | % m.13
  \tuplet 3/2 { c''16[ f'' a'' } \tuplet 3/2 { g''16 e'' c'''] }
    \tuplet 3/2 { a'16[ d'' f'' } \tuplet 3/2 { e''16 cis'' a''] } | % m.14
  \tuplet 3/2 { a'16[ f'' d'' } \tuplet 3/2 { cis''16 bes' cis''] }
    \tuplet 3/2 { a'16[ f'' d'' } \tuplet 3/2 { cis''16 bes' cis''] } | % m.15
  \tuplet 3/2 { a'16[ f'' d'' } \tuplet 3/2 { a''16 f'' d''] }
    \tuplet 3/2 { a'16[ d'' c''! } \tuplet 3/2 { a''16 d'' c''] } | % m.16

  % m.17-20
  b'8\fp \tuplet 3/2 { cis'16[ d' fis'] }
    \tuplet 3/2 { g'16[ ais' b' } \tuplet 3/2 { fis'16 g' ais'] } | % m.17
  \tuplet 3/2 { b'16_\markup { \italic "cresc." }[ cis'' d'' } \tuplet 3/2 { ais'16 b' cis''] }
    \tuplet 3/2 { d''16[ fis'' g'' } \tuplet 3/2 { cis''16 d'' fis''] } | % m.18
  \tuplet 3/2 { g''16[ ais'' b'' } \tuplet 3/2 { fis''16 g'' b''] }
    \ottava #1 \tuplet 3/2 { b''16[ cis''' d''' } \tuplet 3/2 { g'''16 b''' d''''] } | % m.19
  \tuplet 3/2 { c''''!16\f[ a''' fis''' } \tuplet 3/2 { d'''16 c''' a''] } \ottava #0
    \tuplet 3/2 { fis''16[ d'' c'' } \tuplet 3/2 { a'16 fis' d'] } | % m.20

  % m.21-24
  c'8\fp \tuplet 3/2 { cis'16[ d' fis'] }
    \tuplet 3/2 { gis'16[ a' c''! } \tuplet 3/2 { fis'16 gis' a'] } | % m.21
  \tuplet 3/2 { c''16_\markup { \italic "cresc." }[ d'' fis'' } \tuplet 3/2 { gis'16 a' c''] }
    \tuplet 3/2 { d''16[ fis'' a'' } \tuplet 3/2 { c''16 d'' fis''] } | % m.22
  \tuplet 3/2 { fis''16[ a'' d''' } \tuplet 3/2 { gis''16 a'' c'''] }
    \ottava #1 \tuplet 3/2 { d'''16[ fis''' a''' } \tuplet 3/2 { cis'''16 d''' c''''!] } | % m.23
  b'''8\fp \tuplet 3/2 { g'''16[ fis''' g'''] }
    \tuplet 3/2 { aes'''16[ b'''! c'''' } \tuplet 3/2 { f'''!16 bes''' aes'''] } \ottava #0 | % m.24

  % m.25-28
  \tuplet 3/2 { g'''16[ fis''' g''' } \tuplet 3/2 { ees'''16 d''' ees'''] }
    \tuplet 3/2 { f'''!16[ g''' aes''' } \tuplet 3/2 { d'''16 g''' f'''] } | % m.25
  \tuplet 3/2 { ees'''16[ d''' ees''' } \tuplet 3/2 { c'''16 b''! c'''] }
    \tuplet 3/2 { des'''16_\markup { \italic "cresc." }[ e'''! f''' } \tuplet 3/2 { bes''16 ees''' des'''] } | % m.26
  \tuplet 3/2 { c'''16[ b''! c''' } \tuplet 3/2 { ees'''16 d'''! c'''] }
    \tuplet 3/2 { bes''16[ cis''' d''' } \tuplet 3/2 { g''16 c'''! bes''] } | % m.27
  \tuplet 3/2 { aes''16[ g'' aes'' } \tuplet 3/2 { b''!16 c''' ees'''] }
    \tuplet 3/2 { g''16_\markup { \italic "dimin." }[ aes'' a''! } \tuplet 3/2 { bes''16 c''' bes''] } | % m.28

  % m.29-31
  \tuplet 3/2 { aes''16[ g'' aes'' } \tuplet 3/2 { b''!16 c''' ees'''] }
    \tuplet 3/2 { g''16[ aes'' a''! } \tuplet 3/2 { bes''16 c''' bes''] } | % m.29
  \tuplet 3/2 { aes''16_\markup { \italic "cresc." }[ g'' aes'' } \tuplet 3/2 { b''!16 c''' ees'''] }
    \tuplet 3/2 { g''16\f[ fis'' g'' } \tuplet 3/2 { a''!16 bes'' e'''!] } | % m.30
  \ottava #1
  \tuplet 3/2 { g''16[ bes'' e''' } \tuplet 3/2 { g'''16 dis''' e'''] }
    \tuplet 3/2 { g'''16[ bes''' fis''' } \tuplet 3/2 { g'''16 bes''' e''''] } | % m.31

  % m.32-35
  \tuplet 3/2 { b'''!16\ff[ ais''' b''' } \tuplet 3/2 { cis''''16 d'''' fis'''] }
    \tuplet 3/2 { g'''16[ ais''' b''' } \tuplet 3/2 { cis'''16 d''' g'''] } \ottava #0 | % m.32
  \tuplet 3/2 { g'''16[ ais'' b'' } \tuplet 3/2 { cis'''16 d''' fis''] }
    \tuplet 3/2 { g''16[ ais''! b'' } \tuplet 3/2 { cis''16 d'' g''] } | % m.33
  \tuplet 3/2 { g''16[ ais' b' } \tuplet 3/2 { cis''16 d'' fis'] }
    \tuplet 3/2 { g'16[ ais' b' } \tuplet 3/2 { d'16 fis' g'] } | % m.34
  \tuplet 3/2 { b16[ d' ais' } \tuplet 3/2 { b'16 g' d'] }
    \tuplet 3/2 { c'!16[ d' gis' } \tuplet 3/2 { a'!16 fis' d'] } | % m.35

  % m.36-39
  <b d' g'>8 \tuplet 3/2 { cis''16\p[ d'' g'] }
    \tuplet 3/2 { fis'16[ a' c''! } \tuplet 3/2 { b''16 c''' fis''] } | % m.36
  \tuplet 3/2 { g''16[ b' c'' } \tuplet 3/2 { cis''16 d'' g'] }
    \tuplet 3/2 { fis'16[ a' c''! } \tuplet 3/2 { b''16 c''' fis''] } | % m.37
  \tuplet 3/2 { d'''16->[ gis'' d'' } \tuplet 3/2 { e''16 f''! d''] }
    \tuplet 3/2 { dis'''16->[ e''' e'' } \tuplet 3/2 { c'''16 b'' a''] } | % m.38
  \tuplet 3/2 { ais''16[ b'' d''' } \tuplet 3/2 { d''16 b'' g''] }
    \tuplet 3/2 { gis''16[ a''! c''' } \tuplet 3/2 { e''16 fis'' d''] } | % m.39

  % m.40-43
  \tuplet 3/2 { g''16[ gis'' a'' } \tuplet 3/2 { cis''16 d'' g'] }
    \tuplet 3/2 { fis'16[ bes' a' } \tuplet 3/2 { b''16 c'''! fis''] } | % m.40
  \tuplet 3/2 { g''16[ gis'' a'' } \tuplet 3/2 { cis''16 d'' g'] }
    \tuplet 3/2 { fis'16[ bes' a' } \tuplet 3/2 { b''16 c'''! fis''] } | % m.41
  \tuplet 3/2 { d''16_\markup { \italic "cresc." }[ f''! cis''' } \tuplet 3/2 { d'''16 gis'' f'''!] }
    \tuplet 3/2 { e''16[ a'' dis''' } \tuplet 3/2 { e'''16 c'''! a''] } | % m.42
  \tuplet 3/2 { d''16[ cis''' d''' } \tuplet 3/2 { ais''16 b'' g''!] }
    \tuplet 3/2 { d''16[ b'' c'''! } \tuplet 3/2 { e''16 g'' fis''] } | % m.43

  % m.44-47
  \tuplet 3/2 { g''16\fp[ b'' d''' } \tuplet 3/2 { fis'''16 g''' g''] }
    \tuplet 3/2 { f''!16[ g'' f'' } \tuplet 3/2 { e''16 e''' e''] } | % m.44
  \tuplet 3/2 { d''16[ e'' d'' } \tuplet 3/2 { c''16 d''' c''] }
    \tuplet 3/2 { b'16[ c'' b' } \tuplet 3/2 { a'16 c''' a'] } | % m.45
  \tuplet 3/2 { g'16\fp[ b' d'' } \tuplet 3/2 { fis''16 g'' g'] }
    \tuplet 3/2 { f'!16[ g' f' } \tuplet 3/2 { e'16 e'' e'] } | % m.46
  \tuplet 3/2 { d'16[ e' d' } \tuplet 3/2 { c'16 d'' c'] }
    \tuplet 3/2 { b16[ c' b } \tuplet 3/2 { a16 c'' a] } | % m.47

  % m.48-51
  \tuplet 3/2 { fis16_\markup { \italic "cresc." }([ g b } \tuplet 3/2 { d'16 fis' g'] }
    \tuplet 3/2 { gis16[ a c' } \tuplet 3/2 { e'16 gis' a')] } | % m.48
  \tuplet 3/2 { ais16[ b d' } \tuplet 3/2 { f'!16 ais' b'] }
    \tuplet 3/2 { b16[ c' e' } \tuplet 3/2 { g'16 b' c''] } | % m.49
  \tuplet 3/2 { cis'16[ d' f' } \tuplet 3/2 { a'16 cis'' d''] }
    \tuplet 3/2 { dis'16[ e' g' } \tuplet 3/2 { bes'16 dis'' e''] } | % m.50
  \tuplet 3/2 { f'16[ g' b'! } \tuplet 3/2 { d''16 e'' f''] }
    \tuplet 3/2 { fis'16[ g' b' } \tuplet 3/2 { d''16 fis'' g''] } | % m.51

  % m.52-55
  <g' c'' e''>8\fp \ottava #1 \tuplet 3/2 { dis''''16[ e'''' c''''] }
    \tuplet 3/2 { g'''16[ fis''' g''' } \tuplet 3/2 { b'''16 c'''' g'''] } | % m.52
  \tuplet 3/2 { e'''16[ dis''' e''' } \tuplet 3/2 { fis'''16 g''' e'''] }
    \tuplet 3/2 { c'''16[ b'' c''' } \tuplet 3/2 { d'''16 e''' c'''] } \ottava #0 | % m.53
  \tuplet 3/2 { g''16_\markup { \italic "cresc." }[ fis'' g'' } \tuplet 3/2 { b''16 c''' g''] }
    \tuplet 3/2 { e''16[ dis'' e'' } \tuplet 3/2 { fis''16 g'' e''] } | % m.54
  \tuplet 3/2 { cis''16\f[ e'' cis'' } \tuplet 3/2 { a'16 a'' a'] }
    \tuplet 3/2 { g'16[ a' g' } \tuplet 3/2 { e'16 a' e'] } | % m.55

  % m.56-59
  d'8\fp \ottava #1 \tuplet 3/2 { e''''16[ f'''' d''''] }
    \tuplet 3/2 { a'''16[ gis''' a''' } \tuplet 3/2 { cis''''16 d'''' a'''] } | % m.56
  \tuplet 3/2 { f'''16[ e''' f''' } \tuplet 3/2 { gis'''16 a''' f'''] }
    \tuplet 3/2 { d'''16[ cis''' d''' } \tuplet 3/2 { e'''16 f''' d'''] } \ottava #0 | % m.57
  \tuplet 3/2 { b''16[ ais'' b'' } \tuplet 3/2 { cis'''16 d''' b''] }
    \tuplet 3/2 { g''16_\markup { \italic "cresc." }[ fis'' g'' } \tuplet 3/2 { a''16 b'' g''] } | % m.58
  \tuplet 3/2 { f'''!16[ d''' b'' } \tuplet 3/2 { g''16 f''! d''] }
    \tuplet 3/2 { b'16[ g' f' } \tuplet 3/2 { d'16 b g] } | % m.59

  % m.60-63
  \tuplet 3/2 { e'16\fp^([ b c' } \tuplet 3/2 { g16 b c'] }
    \tuplet 3/2 { a16[ b c' } \tuplet 3/2 { f'16 b c'] } | % m.60
  \tuplet 3/2 { fis'16_\markup { \italic "cresc." }[ b c' } \tuplet 3/2 { gis16 b c'] }
    \tuplet 3/2 { a16[ b c' } \tuplet 3/2 { g'16 b c'] } | % m.61
  \tuplet 3/2 { a'16[ e' f'! } \tuplet 3/2 { c'16 e' f'] }
    \tuplet 3/2 { b16[ e' f' } \tuplet 3/2 { b'16 e' f'] } | % m.62
  \tuplet 3/2 { c''16[ e' f' } \tuplet 3/2 { c'16 e' f'] }
    \tuplet 3/2 { d'16[ e' f' } \tuplet 3/2 { d''16 e' f')] } | % m.63

  % m.64-67
  \tuplet 3/2 { e'16\f[ g' c'' } \tuplet 3/2 { e''16 g'' e'''] }
    \tuplet 3/2 { f''16[ cis''' d''' } \tuplet 3/2 { d''16 a'' g''] } | % m.64
  \tuplet 3/2 { e'16\f[ g' c'' } \tuplet 3/2 { e''16 g'' e'''] }
    \tuplet 3/2 { f''16[ cis''' d''' } \tuplet 3/2 { d''16 a'' g''] } | % m.65
  \tuplet 3/2 { e'16[ g' c'' } \tuplet 3/2 { e''16 g'' e'''] }
    \tuplet 3/2 { gis'16[ a' cis'' } \tuplet 3/2 { d''16 f'' a''] } | % m.66
  \tuplet 3/2 { dis''16[ e'' g'' } \tuplet 3/2 { c'''16 d''' e'''] }
    \tuplet 3/2 { fis''16[ g'' b'' } \tuplet 3/2 { d'''!16 fis''' g'''] } | % m.67

  % m.68-71
  \ottava #1
  \tuplet 3/2 { e'''16[ dis'''' e'''' } \tuplet 3/2 { c''''16 g''' e'''] }
    \tuplet 3/2 { f'''16[ d'''! b'' } \tuplet 3/2 { g''16 a''' g'''] } | % m.68
  \tuplet 3/2 { e'''16[ dis'''' e'''' } \tuplet 3/2 { c''''16 g''' e'''] }
    \tuplet 3/2 { f'''16[ d'''! b'' } \tuplet 3/2 { g''16 a''' g'''] } | % m.69
  \tuplet 3/2 { e'''16[ dis'''' e'''' } \tuplet 3/2 { c''''16 g''' e'''] }
    \tuplet 3/2 { d'''!16[ gis''' a''' } \tuplet 3/2 { f'''16 d''' b''] } \ottava #0 | % m.70
  \tuplet 3/2 { g''16[ dis''' e''' } \tuplet 3/2 { c'''16 g'' e''] }
    \tuplet 3/2 { f''16[ d''! b' } \tuplet 3/2 { g'16 f' d'] } | % m.71

  % m.72-76
  \tuplet 3/2 { c'16[ b c' } \tuplet 3/2 { dis'16_\markup { \italic "dimin." } e' f'] }
    \tuplet 3/2 { e'16[ d'! a } \tuplet 3/2 { ais16 b g] } | % m.72
  \tuplet 3/2 { c'16[ b c' } \tuplet 3/2 { dis'16 e' f'] }
    \tuplet 3/2 { e'16[ d'! a } \tuplet 3/2 { ais16 b g] } | % m.73
  \tuplet 3/2 { c'16\p[ b c' } \tuplet 3/2 { dis'16 e' f'] }
    \tuplet 3/2 { e'16[ d'! a } \tuplet 3/2 { ais16 b g] } | % m.74
  \tuplet 3/2 { c'16[ b c' } \tuplet 3/2 { d'16 a b] }
    \tuplet 3/2 { c'16[ b c' } \tuplet 3/2 { d'16 a b] } | % m.75
  c'8 r8 <c'' e'' g'' c'''>8\ff r8 \bar "|." | % m.76
}

lower = {
  \clef bass
  \key c \major
  \time 2/4

  % m.1-4
  c8-.[ <g c' e'>8-.] c8-.[ <g c' e'>8-.] | % m.1
  c8-.[ <g c' e'>8-.] c8-.[ <g c' e'>8-.] | % m.2
  c8[ <g c' e'>8] c8[ <g c' e'>8] | % m.3
  c8[ <g c' e'>8] c8[ <g c' e'>8] | % m.4

  % m.5-8
  d8-.[ <a d' f'>8-.] d8-.[ <a d' f'>8-.] | % m.5
  d8-.[ <a d' f'>8-.] d8-.[ <a d' f'>8-.] | % m.6
  g,8[ <d f g b>8] g,8[ <d f g b>8] | % m.7
  g,8[ <d f g b>8] g,8[ <d f g b>8] | % m.8

  % m.9-12
  <c g c' e'>8 \clef treble e'8-.[ f'8-. fis'8-.] | % m.9
  g'8-.[ gis'8-. a'8-. b'8-.] \clef bass | % m.10
  <c g c' e'>8 \clef treble e'8-.[ f'8-. fis'8-.] | % m.11
  g'8-.[ gis'8-. a'8-. b'8-.] | % m.12

  % m.13-16
  c''8-.[ <g' d''>8-.] <a' c''>8-.[ <e' b'>8-.] | % m.13
  <f' a'>8-.[ <c' g'>8-.] <d' f'>8-.[ <a e'>8-.] \clef bass | % m.14
  <f d'>8-.[ <g e'>8-.] <f d'>8-.[ <g e'>8-.] | % m.15
  <f, f>8-.[ <f a d'>8-.] <fis, fis>8-.[ <fis a d'>8-.] | % m.16

  % m.17-20
  <g, g>8[ <d g b>8] g,8[ <d g b>8] | % m.17
  g,8[ <d g b>8] g,8[ <d g b>8] | % m.18
  g,8[ <d g b>8] g,8[ <d g b>8] | % m.19
  d,8[ <d fis a c'>8] d,8[ <d fis a c'>8] | % m.20

  % m.21-24
  d,8[ <d fis a c'>8] d,8[ <d fis a c'>8] | % m.21
  d,8[ <d fis a c'>8] d,8[ <d fis a c'>8] | % m.22
  d,8[ <d fis a c'>8] d,8[ <d fis a c'>8] | % m.23
  <g, b, d g>8 \clef treble <b' d''>8-.[ <c'' ees''>8-. <d'' f''!>8-.] | % m.24

  % m.25-28
  <ees'' g''>8-.[ <g' bes'>8-.] <aes' c''>8-.[ <b'! d''>8-.] | % m.25
  <c'' ees''>8-.[ <ees' g'>8-.] <f' aes'>8-.[ <g' bes'>8-.] | % m.26
  <aes' c''>8-.[ <fis' a'!>8-.] <g' bes'>8-.[ <bes d'>8-.] | % m.27
  <<
    {
      ees'8[ aes'8] ees'8[ g'8] | % m.28
      ees'8[ aes'8] ees'8[ g'8] | % m.29
      ees'8[ aes'8]
    }
    \\
    {
      c'4( des'4 | % m.28
      c'4 des'4 | % m.29
      c'4)
    }
  >> <cis' e'! g' bes'>4~ | % m.30
  <cis' e' g' bes'>2 | % m.31

  % m.32-35
  <d' g' b'!>4 <b''! d'''>8-.[ <g'' b''>8-.] | % m.32
  <d'' g''>8-.[ <b' d''>8-.] <g' b'>8-.[ <d' g'>8-.] \clef bass | % m.33
  <b d'>8-.[ <g b>8-.] <d g>8-.[ <b, d>8-.] | % m.34
  d,8[ <d g>8] d,8[ <d fis>8] | % m.35

  % m.36-39
  <g, b, d g>8 <b d'>8([ <a c'>8-.]) <d a c'>8-. | % m.36
  <g b>8-. <b d'>8([ <a c'>8-.]) <d a c'>8-. | % m.37
  b,8-.[ <gis d'>8-.] c8-.[ <a c'>8-.] | % m.38
  d8-.[ <b d'>8] d8-.[ <a c'>8-.] | % m.39

  % m.40-43
  <g b>8-. <b d'>8([ <a c'>8-.]) <d a c'>8 | % m.40
  <g b>8-. <b d'>8([ <a c'>8-.]) <d a c'>8-. | % m.41
  b,8-.[ <f! gis d'>8-.] c8-.[ <e a c'>8-.] | % m.42
  d8-.[ <g! b d'>8-.] d8-.[ <a c' d'>8-.] | % m.43

  % m.44-47
  <g b>8-.\noBeam \clef treble <b' d''>8(\noBeam <a' c''>8-.[) <g' b'>8-.] | % m.44
  <f' a'>8-.[ <e' g'>8-.] <d' f'>8-.[ <c' ees' fis'>8-.] | % m.45
  <g b d'>8-.\noBeam \clef bass <b d'>8(\noBeam <a c'!>8-.[) <g b>8-.] | % m.46
  <f a>8-.[ <e g>8-.] <d f>8-.[ <c ees fis>8-.] | % m.47

  % m.48-51
  <<
    { d4 e4 }
    \\
    { b,8[( g,8] c8[ g,8] }
  >> | % m.48
  <<
    { f!4 g4 }
    \\
    { d8[ g,8] e8[ g,8] }
  >> | % m.49
  <<
    { g4 g4 }
    \\
    { b,8[ g,8] cis8[ g,8] }
  >> | % m.50
  <<
    { g4 g4 }
    \\
    { d8[ g,8] b,8[ g,8)] }
  >> | % m.51

  % m.52-55
  c8-.[ <g c' e'>8-.] c8-.[ <g c' e'>8-.] | % m.52
  c8[ <g c' e'>8] c8[ <g c' e'>8] | % m.53
  c8[ <g c' e'>8] c8[ <g c' e'>8] | % m.54
  a,8[ <e g a cis'>8] a,8[ <e g a cis'>8] | % m.55

  % m.56-59
  d8[ <a d' f'>8] d8[ <a d' f'>8] | % m.56
  d8[ <a d' f'>8] d8[ <a d' f'>8] | % m.57
  g,8[ <d f g b>8] g,8[ <d f g b>8] | % m.58
  g,8-.[ <d f g b>8-.] g,8-.[ <b, d f g>8-.] | % m.59

  % m.60-63
  <<
    { c,8[ c8] d,8[ c8] }
    \\
    { c,4( d,4 }
  >> | % m.60
  <<
    { dis,8[ c8] e,8[ c8] }
    \\
    { dis,4 e,4 }
  >> | % m.61
  <<
    { f,8[ f8] g,8[ g8] }
    \\
    { f,4 g,4 }
  >> | % m.62
  <<
    { a,8[ a8] b8[ g8] }
    \\
    { a,4 b,4) }
  >> | % m.63

  % m.64-67
  c8-.[ <g c' e'>8-.] g,8-.[ <d f g b>8] | % m.64
  c8[ <g c' e'>8] g,8[ <d f g b>8] | % m.65
  c8[ <g c' e'>8] f8[ <a d' f'>8] | % m.66
  g8[ <c' e' g'>8] g,8[ <d f g b>8] | % m.67

  % m.68-71
  c8[ <g c' e'>8] g,8[ <g b d' f'>8] | % m.68
  c8[ <g c' e'>8] g,8[ <g b d' f'>8] | % m.69
  c8->[ <g c' e'>8] f,8->[ <f a d'>8] | % m.70
  g,8->[ <e g c'>8] g,8->[ <d f g b>8] | % m.71

  % m.72-76
  <<
    { e8([ g8 fis8 f!8] }
    \\
    { c2 }
  >> | % m.72
  <<
    { e8[ g8 fis8 f!8)] }
    \\
    { c2 }
  >> | % m.73
  <<
    { e8([ g8 fis8 f!8] }
    \\
    { c2 }
  >> | % m.74
  <<
    { e8[ g8 e8 g8)] }
    \\
    { c4 c4 }
  >> | % m.75
  <<
    { e8 }
    \\
    { c8 }
  >> r8 <c, e, g, c>8 r8 \bar "|." | % m.76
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
    \tempo 4 = 112
  }
}
