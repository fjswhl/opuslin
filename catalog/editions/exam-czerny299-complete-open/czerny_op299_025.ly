\version "2.26.0"

\header {
  title = "The School of Velocity, Op. 299 — No. 25"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key ees \major
  \time 2/2
  \tempo "Molto Allegro" 2 = 96

  \change Staff = "lower" \voiceOne
  ees16^\p[ f g aes] bes[ c'] \change Staff = "upper" \oneVoice d'[ ees'] f'[ g' aes' bes'] c''[ d'' ees'' f''] | % m.1
  g''16[ f'' ees'' d''] c''[ bes' aes' g'] f'[ ees' d' c'] bes[ aes g f] | % m.2
  g16[ aes bes c'] d'_\markup { \italic cresc. }[ ees' f' g'] aes'[ bes' c'' d''] ees''[ f'' g'' aes''] | % m.3

  bes''16[ aes'' g'' f''] ees''[ d'' c'' bes'] aes'[ g' f' ees'] d'[ c' bes aes] | % m.4
  bes16[ c' d' ees'] f'[ g' aes' bes'] c''[ d'' ees'' f''] g''[ aes'' bes'' c'''] | % m.5
  d'''16[ c''' bes'' aes''] g''[ f'' ees'' d''] ees''[ f'' g'' aes''] bes''[ c''' d''' ees'''] | % m.6

  \ottava #1
  f'''16[ ees''' d''' c'''] bes''[ aes'' g'' f''] g''[ aes'' bes'' c'''] d'''[ ees''' f''' g'''] | % m.7
  a'''16\ff[ bes''' c'''' d''''] ees''''[ f'''' ees'''' d''''] c''''[ bes''' a''' g'''] f'''[ ees''' d''' c'''] | % m.8
  bes''4 \ottava #0 r4 <d''' f'''>4-! <d''' f'''>4-! | % m.9

  <ees''' f'''>2 <ees'' f''>4-! <ees'' f''>4-! | % m.10
  <d'' f''>2 <d' f'>4\p <d' f'>4 | % m.11
  <ees' f'>2 <ees' f'>4 <ees' f'>4 | % m.12

  <d' f'>8 r8 bes16_\markup { \italic cresc. }[ a bes c'] d'[ ees' f' g'] a'[ bes' c'' d''] | % m.13
  ees''16[ f'' g'' a''] bes''[ c''' d''' ees'''] \ottava #1 f'''[ g''' a''' bes'''] c''''[ d'''' ees'''' f''''] | % m.14
  d''''16\f[ f'''' ees'''' d''''] c''''[ ees'''' d'''' c''''] bes'''[ d'''' c'''' bes'''] aes'''[ c'''' bes''' aes'''] | % m.15

  g'''16[ bes''' aes''' g'''] f'''[ aes''' g''' f'''] ees'''[ g''' f''' ees'''] d'''[ f''' ees''' d'''] | % m.16
  ees'''16[ f''' g''' aes'''] bes'''[ aes''' g''' f'''] ees'''[ d''' c''' bes''] aes''[ g'' f'' ees''] | % m.17
  \ottava #0
  d''16[ ees'' f'' g''] aes''[ g'' f'' ees''] c''[ bes' a' aes'] g'[ f' ees' d'] | % m.18

  ees'16[ g' f' ees'] d'[ f' ees' d'] c'[ ees' d' c'] bes[ d' c' bes] | % m.19
  \change Staff = "lower" \voiceOne
  a16[ c' bes a] g[ bes a g] fis[ a g fis] ees[ g f ees] | % m.20
  d16^\ff[ e fis g] a[ b cis' d'] c'[ a bes c'] d'[ c' bes a] | % m.21

  \change Staff = "upper" \oneVoice
  g16[ a bes c'] d'[ e' fis' g'] d'[ e' fis' g'] a'[ bes' c'' d''] | % m.22
  g'16[ a' bes' c''] d''[ e'' fis'' g''] f''[ d'' ees'' f''] g''[ f'' ees'' d''] | % m.23
  c''16[ d'' ees'' f''] g''[ a'' b'' c'''] g''[ a'' b'' c'''] \ottava #1 d'''[ ees''' f''' g'''] | % m.24

  c'''16[ d''' ees''' f'''] g'''[ a''' b''' c''''] bes'''[ g''' a''' bes'''] c''''[ bes''' a''' g'''] | % m.25
  f'''16[ g''' a''' bes'''] c''''[ d'''' e'''' f''''] ees''''[ c'''' d'''' ees''''] f''''[ ees'''' d'''' c''''] | % m.26
  d''''16[ ees'''' e'''' f''''] ees''''[ d'''' c'''' bes'''] aes'''[ g''' f''' ees'''] d'''[ c''' bes'' aes''] | % m.27

  \ottava #0
  g''16[ f'' ees'' d''] c''[ bes' aes' g'] f'[ ees' d' c'] \change Staff = "lower" \voiceOne bes[ aes g f] | % m.28
  g16[ ees f g] aes[ f g aes] bes[ g aes bes] c'[ aes bes c'] | % m.29
  \change Staff = "upper" \oneVoice
  d'16[ bes c' d'] ees'[ c' d' ees'] f'[ d' ees' f'] g'[ ees' f' g'] | % m.30

  aes'16[ f' g' aes'] bes'[ g' aes' bes'] c''[ aes' bes' c''] d''[ bes' c'' d''] | % m.31
  ees''16[ c'' d'' ees''] f''[ d'' ees'' f''] g''[ ees'' f'' g''] aes''[ f'' g'' aes''] | % m.32
  bes''16[ g'' aes'' bes''] c'''[ d''' ees''' d'''] \ottava #1 c'''[ d''' ees''' f'''] g'''[ aes''' bes''' aes'''] | % m.33

  g'''16[ f''' ees''' d'''] c'''[ bes'' aes'' g''] \ottava #0 f''[ ees'' d'' c''] bes'[ aes' g' f'] | % m.34
  ees'16[ f' g' f'] ees'[ d' c' bes] \change Staff = "lower" \voiceOne a[ bes c' bes] aes[ g f ees] | % m.35
  ees16[ f g aes] \change Staff = "upper" \oneVoice bes[ c' d' ees'] f'[ g' aes' bes'] c''[ d'' ees'' f''] | % m.36

  ees''16[ f'' g'' f''] ees''[ d'' c'' bes'] a'[ bes' c'' bes'] aes'[ g' f' ees'] | % m.37
  ees'16[ f' g' aes'] bes'[ c'' d'' ees''] f''[ g'' aes'' bes''] c'''[ d''' ees''' f'''] | % m.38
  \ottava #1
  g'''16[ aes''' bes''' c''''] d''''[ ees'''' f'''' ees''''] d''''[ ees'''' d'''' c''''] bes'''[ aes''' g''' f'''] | % m.39

  g'''16[ aes''' bes''' c''''] d''''[ ees'''' f'''' ees''''] d''''[ ees'''' d'''' c''''] bes'''[ aes''' g''' f'''] | % m.40
  ees'''16[ g''' f''' ees'''] d'''[ c''' bes'' aes''] \ottava #0 g''[ f'' ees'' d''] c''[ bes' aes' g'] | % m.41
  f'16[ ees' d' c'] \change Staff = "lower" \voiceOne bes[ aes g f] ees[ f g f] ees[ f g f] | % m.42
  ees8 r8 r4 \change Staff = "upper" \oneVoice <ees'' g'' bes'' ees'''>8 r8 r4 | % m.43
  \bar "|."
}

lower = {
  \clef bass
  \key ees \major
  \time 2/2

  \voiceTwo
  ees,16[ f, g, aes,] bes,[ c \oneVoice d ees] f[ g aes bes] c'[ d' ees' f'] | % m.1
  g'16[ f' ees' d'] c'[ bes aes g] f[ ees d c] bes,[ aes, g, f,] | % m.2
  g,16[ aes, bes, c] d[ ees f g] \clef treble aes[ bes c' d'] ees'[ f' g' aes'] | % m.3

  bes'16[ aes' g' f'] ees'[ d' c' bes] \clef bass aes[ g f ees] d[ c bes, aes,] | % m.4
  bes,16[ c d ees] f[ g aes bes] \clef treble c'[ d' ees' f'] g'[ aes' bes' c''] | % m.5
  d''16[ c'' bes' aes'] g'[ f' ees' d'] ees'[ f' g' aes'] bes'[ c'' d'' ees''] | % m.6

  f''16[ ees'' d'' c''] bes'[ aes' g' f'] g'[ aes' bes' c''] d''[ ees'' f'' g''] | % m.7
  a''16[ bes'' c''' d'''] ees'''[ f''' ees''' d'''] c'''[ bes'' a'' g''] f''[ ees'' d'' c''] | % m.8
  bes'16^\markup { \italic dim. }[ c'' d'' ees''] f''[ ees'' d'' c''] bes'[ a' g' f'] ees'[ d' c' bes] \clef bass | % m.9

  a16[ bes c' d'] ees'[ d' c' bes] a[ g f ees] d[ c bes, a,] | % m.10
  bes,16[ c d ees] f[ ees d c] bes,[ a, g, f,] ees,[ d, c, bes,,] | % m.11
  a,,16[ bes,, c, d,] ees,[ d, c, bes,,] a,,[ bes,, c, d,] ees,[ f, g, a,] | % m.12

  bes,16[ c d c] bes,[ a, bes, c] d[ ees f g] a[ bes c' d'] \clef treble | % m.13
  ees'16[ f' g' a'] bes'[ c'' d'' ees''] f''[ g'' a'' bes''] c'''[ d''' ees''' f'''] | % m.14
  d'''16[ f''' ees''' d'''] c'''[ ees''' d''' c'''] bes''[ d''' c''' bes''] aes''[ c''' bes'' aes''] | % m.15

  g''16[ bes'' aes'' g''] f''[ aes'' g'' f''] ees''[ g'' f'' ees''] d''[ f'' ees'' d''] | % m.16
  ees''16[ f'' g'' aes''] bes''[ aes'' g'' f''] ees''[ d'' c'' bes'] aes'[ g' f' ees'] | % m.17
  d'16[ ees' f' g'] aes'[ g' f' ees'] \clef bass c'[ bes a aes] g[ f ees d] | % m.18

  ees16[ g f ees] d[ f ees d] c[ ees d c] bes,[ d c bes,] | % m.19
  \voiceTwo
  a,16[ c bes, a,] g,[ bes, a, g,] fis,[ a, g, fis,] ees,[ g, f, ees,] | % m.20
  d,16[ e, fis, g,] a,[ b, cis d] c[ a, bes, c] d[ c bes, a,] | % m.21

  \oneVoice
  g,16[ a, bes, c] d[ e fis g] d[ e fis g] a[ bes c' d'] | % m.22
  g16[ a bes c'] \clef treble d'[ e' fis' g'] f'[ d' ees' f'] g'[ f' ees' d'] | % m.23
  c'16[ d' ees' f'] g'[ a' b' c''] g'[ a' b' c''] d''[ ees'' f'' g''] | % m.24

  c''16[ d'' ees'' f''] g''[ a'' b'' c'''] bes''[ g'' a'' bes''] c'''[ bes'' a'' g''] | % m.25
  f''16[ g'' a'' bes''] c'''[ d''' e''' f'''] ees'''[ c''' d''' ees'''] f'''[ ees''' d''' c'''] | % m.26
  d'''16[ ees''' e''' f'''] ees'''[ d''' c''' bes''] aes''[ g'' f'' ees''] d''[ c'' bes' aes'] | % m.27

  g'16[ f' ees' d'] \clef bass c'[ bes aes g] f[ ees d c] \voiceTwo bes,[ aes, g, f,] | % m.28
  g,16[ ees, f, g,] aes,[ f, g, aes,] bes,[ g, aes, bes,] c[ aes, bes, c] | % m.29
  \oneVoice
  d16[ bes, c d] ees[ c d ees] f[ d ees f] g[ ees f g] | % m.30

  aes16[ f g aes] bes[ g aes bes] c'[ aes bes c'] d'[ bes c' d'] \clef treble | % m.31
  ees'16[ c' d' ees'] f'[ d' ees' f'] g'[ ees' f' g'] aes'[ f' g' aes'] | % m.32
  bes'16[ g' aes' bes'] c''[ d'' ees'' d''] c''[ d'' ees'' f''] g''[ aes'' bes'' aes''] | % m.33

  g''16[ f'' ees'' d''] c''[ bes' aes' g'] f'[ ees' d' c'] \clef bass bes[ aes g f] | % m.34
  ees16[ f g f] ees[ d c bes,] \voiceTwo a,[ bes, c bes,] aes,[ g, f, ees,] | % m.35
  ees,16[ f, g, aes,] \oneVoice bes,[ c d ees] f[ g aes bes] c'[ d' ees' f'] | % m.36

  ees'16[ f' g' f'] ees'[ d' c' bes] a[ bes c' bes] aes[ g f ees] | % m.37
  ees16[ f g aes] bes[ c' d' ees'] \clef treble f'[ g' aes' bes'] c''[ d'' ees'' f''] | % m.38
  g''16[ aes'' bes'' c'''] d'''[ ees''' f''' ees'''] d'''[ ees''' d''' c'''] bes''[ aes'' g'' f''] | % m.39

  g''16[ aes'' bes'' c'''] d'''[ ees''' f''' ees'''] d'''[ ees''' d''' c'''] bes''[ aes'' g'' f''] | % m.40
  ees''16[ g'' f'' ees''] d''[ c'' bes' aes'] g'[ f' ees' d'] \clef bass c'[ bes aes g] | % m.41
  f16[ ees d c] \voiceTwo bes,[ aes, g, f,] ees,[ f, g, f,] ees,[ f, g, f,] | % m.42
  ees,8 r8 r4 \oneVoice <ees g bes ees'>8 r8 r4 | % m.43
  \bar "|."
}

\score {
  \new PianoStaff <<
    \new Staff = "upper" \upper
    \new Staff = "lower" \lower
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "upper" \upper
      \new Staff = "lower" \lower
    >>
  }
  \midi {
    \tempo 2 = 96
  }
}
