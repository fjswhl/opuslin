\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 26"
  subtitle = "The utmost Velocity in Chord-Passages"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key a \major
  \time 4/4
  \tempo "Lento moderato" 4 = 76
  \omit TupletNumber
  \omit TupletBracket

  % Pickup
  \partial 32 e'32->\p | % pickup

  % Page 1 (p. 35), System 1 (m. 1-2)
  e'4->~( \tuplet 12/16 { e'64_\markup { \italic "leggiermente." } a' cis'' e'' a'' cis''' e''' cis''' a'' e'' cis'' a' } e'4->~) e'8.. e'32 | % m.1
  e'4->~( \tuplet 12/16 { e'64_\markup { \italic "leggiermente." } b' d'' e'' b'' d''' e''' d''' b'' e'' d'' b' } e'4~) e'8.. e'32 | % m.2

  % System 2 (m. 3-5)
  e'4~( \tuplet 12/16 { e'64 fis' a' d'' fis'' a'' d''' a'' fis'' d'' a' fis' } e'4~) e'8.. e'32 | % m.3
  e'4~( \tuplet 12/16 { e'64 a' cis'' e'' a'' cis''' e''' cis''' a'' e'' cis'' a' } e'4~) e'8.. a'32 | % m.4
  a'4->~( \tuplet 12/16 { a'64 d'' fis'' a'' d''' fis''' a''' fis''' d''' a'' fis'' d'' } a'4~) a'8.. e''32 | % m.5

  % System 3 (m. 6-8)
  e''4~( \tuplet 12/16 { e''64 a'' cis''' \ottava #1 e''' a''' cis'''' e'''' cis'''' a''' e''' cis''' a'' } e''4~) e''8.. e''32 | % m.6
  d''8.( \tuplet 5/4 { fis''64 b'' d''' fis''' b''' } d''''8-!) r16. d''32 cis''8.( \tuplet 5/4 { e''64 a'' cis''' e''' a''' } cis''''8-!) r16. cis''32 | % m.7
  b'4~( \tuplet 15/16 { b'64 e'' gis'' b'' d''' e''' gis''' b''' gis''' e''' \ottava #0 b'' gis'' e'' d'' b' } gis'4~) gis'8.. <e'' e'''>32-> | % m.8

  % System 4 (m. 9-11)
  <e'' e'''>4->~( \tuplet 12/16 { e'''64 cis''' a'' e'' cis'' a' e' a' cis'' e'' a'' cis''' } e'''4~) e'''8.. <e'' e'''>32-> | % m.9
  <e'' e'''>4->~( \tuplet 12/16 { e'''64 d''' b'' e'' d'' b' e' b' d'' e'' b'' d''' } e'''4~)_\markup { \italic "cresc." } e'''8.. <e'' e'''>32-> | % m.10
  \ottava #1
  <a'' a'''>4->~( \tuplet 12/16 { a'''64 fis''' d''' a'' fis'' d'' a' d'' fis'' a'' d''' fis''' } a'''4~) a'''8.. <a'' a'''>32-> | % m.11

  % System 5 (m. 12-14)
  <cis''' cis''''>4->~( \tuplet 12/16 { cis''''64 a''' e''' cis''' a'' e'' cis'' e'' a'' cis''' e''' a''' } cis''''4~) cis''''8.. <d''' d''''>32-> | % m.12
  <d''' d''''>4~\sf( \tuplet 18/16 { d''''64 b''' ais''' g'''! e''' d''' b'' ais'' g''! e'' g'' ais'' b'' d''' e''' g''' ais''' b''' } d''''4~) d''''8.. <a'' a'''>32-> | % m.13
  <a'' a'''>4->~( \tuplet 12/16 { a'''64 e''' cis''' a'' e'' cis'' a' cis'' e'' a'' cis''' e''' } a'''4~)_\markup { \italic "dimin." } a'''8.. <b'' b'''>32 | % m.14

  % Page 2 (p. 36), System 1 (m. 15-16)
  <b'' b'''>4.\p \tuplet 7/8 { gis''64( b'' d''' e''' gis''' b''' d'''' } <b'' e''' gis'''>4.) \tuplet 7/8 { e''64( gis'' b'' d''' e''' gis''' b''' } | % m.15
  a'''4~)( \tuplet 12/16 { a'''64 e'''' cis'''' a''' e''' cis''' \ottava #0 a'' e'' cis'' a' e' cis' } a8) r8 r8.. b32 | % m.16

  % System 2 (m. 17-18)
  b4->~ \tuplet 11/16 { b64_\markup { \italic "sempre leggierissimo." } cis' dis' e' fis' gis' a' b' cis'' dis'' e'' }
  \tuplet 13/16 { fis''64 gis'' a'' b'' a'' gis'' fis'' e'' dis'' cis'' b' cis'' dis'' }
  \tuplet 12/16 { e''64 fis'' gis'' a'' \ottava #1 b'' cis''' dis''' e''' fis''' gis''' a''' b''' } | % m.17
  a'''4->~( \tuplet 11/16 { a'''64 fis''' dis''' b'' \ottava #0 a'' fis'' dis'' b' a' fis' dis' } b4->~) b8.. b32 | % m.18

  % System 3 (m. 19-20)
  b4->~ \tuplet 11/16 { b64 cis' dis' e' fis' gis' a' b' cis'' dis'' e'' }
  \tuplet 13/16 { fis''64_\markup { \italic "cresc." } gis'' a'' \ottava #1 b'' cis''' dis''' e''' fis''' gis''' a''' gis''' fis''' e''' }
  \tuplet 12/16 { dis'''64 cis''' b'' cis''' dis''' e''' fis''' gis''' a''' b''' cis'''' dis'''' } | % m.19
  e''''4->~( \tuplet 13/16 { e''''64 e''' gis''' b''' e'''' b''' gis''' e''' b'' gis'' \ottava #0 e'' b' gis' } e'4~) e'8.. <b b'>32 | % m.20

  % System 4 (m. 21-22)
  <f'! f''!>4~\sf( \tuplet 13/16 { <f' f''>64 f' gis'! b' d'' f'' gis''! b'' d''' f''' \ottava #1 gis'''! b''' d'''' } <f''' f''''>4~) <f''' f''''>8.. \ottava #0 <e' e''>32 | % m.21
  <e' e''>4~\sf( \tuplet 15/16 { e''64 fis'' e'' dis'' e'' fis'' gis'' a'' \ottava #1 b'' cis''' dis''' e''' eis''' fis''' gis''' }
  \tuplet 15/16 { a'''64 b''' cis'''' dis'''' e'''' f''''! e'''' dis'''' cis'''' b''' a''' gis''' f'''! e''' dis''' }
  \ottava #0 \tuplet 13/16 { cis'''64 b'' a'' gis'' f''! e'' dis'' cis'' b' a' gis' fis' e') } | % m.22

  % System 5 (m. 23-24)
  <b b'>4.-> \tuplet 7/8 { b'64( e'' gis'' b'' e''' gis''' b''' } gis'''4.->) a'64( b' dis'' fis'' a'' b'' dis''' fis''' | % m.23
  e'''4..->) e'64( f'! e' d'! \tuplet 11/16 { c'!64 e' a' c''! e'' a'' \ottava #1 c'''! e''' a''' e''' a'' } c''''!8-!) r16. <c''' a''' c''''>32\sf | % m.24

  % Page 3 (p. 37), System 1 (m. 25-26)
  <c''' a''' c''''>4.. \ottava #0 e'64( f'! e' d' \tuplet 12/16 { c'!64 f' a' c''! f'' a'' \ottava #1 c''' f''' a''' c''''! a''' f''' } f''''8-!) \ottava #0 r16. <c' a' c''>32 | % m.25
  <a a' cis''>4.. e'64( fis'! e' dis' \tuplet 13/16 { e'64_\markup { \italic "velocissimo." } fis' gis' a' b' cis''! d''! e'' fis'' gis'' a'' b'' cis''' }
  \ottava #1 \tuplet 13/16 { dis'''64 e''' dis''' cis''' b'' cis''' dis''' e''' fis''' gis''' a''' b''' cis'''' } | % m.26

  % System 2 (m. 27-28)
  \tuplet 11/16 { d''''64 cis'''' e'''' d'''' cis'''' b''' a''' gis''' fis''' e''' d''' }
  \ottava #0 \tuplet 11/16 { cis'''64 b'' a'' gis'' fis'' e'' d'' cis'' b' a' gis' }
  \clef bass \tuplet 13/16 { fis'64 e' d' cis' b a gis a b cis' d' e' fis' }
  \clef treble e'8-!\f) r16. e'32-.\p | % m.27
  e'4->~( \tuplet 12/16 { e'64 a' cis'' e'' a'' cis''' e''' cis''' a'' e'' cis'' a' } e'4->~) e'8.. e'32 | % m.28

  % System 3 (m. 29-31)
  e'4~( \tuplet 12/16 { e'64 b' d'' e'' b'' d''' e''' d''' b'' e'' d'' b' } e'4~) e'8.. e'32 | % m.29
  e'4~( \tuplet 12/16 { e'64 fis' a' d'' fis'' a'' d''' a'' fis'' d'' a' fis' } e'4~) e'8.. e'32 | % m.30
  e'4~( \tuplet 12/16 { e'64 a' cis'' e'' a'' cis''' e''' cis''' a'' e'' cis'' a' } e'4~) e'8.. a'32 | % m.31

  % System 4 (m. 32-34)
  a'4~( \tuplet 12/16 { a'64 d'' fis'' a'' d''' fis''' a''' fis''' d''' a'' fis'' d'' } a'4~) a'8.. e''32 | % m.32
  e''4~( \tuplet 12/16 { e''64 a'' cis''' \ottava #1 e''' a''' cis'''' e'''' cis'''' a''' e''' cis''' a'' } e''4~) e''8.. e''32 | % m.33
  d''8.( \tuplet 5/4 { fis''64 b'' d''' fis''' b''' } d''''8-!) r16. d''32 cis''8.( \tuplet 5/4 { e''64 a'' cis''' e''' a''' } cis''''8-!) r16. cis''32 | % m.34

  % System 5 (m. 35-37)
  b'4~( \tuplet 15/16 { b'64 e'' gis'' b'' d''' e''' gis''' b''' gis''' e''' \ottava #0 b'' gis'' e'' d'' b' } gis'4~) gis'8.. <e'' e'''>32-> | % m.35
  <e'' e'''>4->~( \tuplet 12/16 { e'''64 cis''' a'' e'' cis'' a' e' a' cis'' e'' a'' cis''' } e'''4~)_\markup { \italic "cresc." } e'''8.. <e'' e'''>32-> | % m.36
  <e'' e'''>4->~( \tuplet 12/16 { e'''64 d''' b'' e'' d'' b' e' b' d'' e'' b'' d''' } e'''4~) e'''8.. <e'' e'''>32-> | % m.37

  % Page 4 (p. 38), System 1 (m. 38-40)
  \ottava #1
  <a'' a'''>4->~( \tuplet 12/16 { a'''64 fis''' d''' a'' fis'' d'' a' d'' fis'' a'' d''' fis''' } a'''4~) a'''8.. <a'' a'''>32-> | % m.38
  <cis''' cis''''>4->~( \tuplet 12/16 { cis''''64 a''' e''' cis''' a'' e'' cis'' e'' a'' cis''' e''' a''' } cis''''4~) cis''''8.. <d''' d''''>32-> | % m.39
  <d''' d''''>4->~\sf( \tuplet 18/16 { d''''64 b''' ais''' g'''! e''' d''' b'' ais'' g''! e'' g'' ais'' b'' d''' e''' g''' ais''' b''' } d''''4~) d''''8.. <a'' a'''>32 | % m.40

  % System 2 (m. 41-42)
  <a'' a'''>8 r8
  \tuplet 13/16 { cis''64\p_\markup { \italic "dolce." } d'' cis'' bis' cis'' d'' e'' fis'' gis'' a'' ais'' b'' bis'' }
  \tuplet 11/16 { cis'''64 d''' e''' fis''' gis''' a''' ais''' b''' cis'''' d'''' cis'''' }
  \tuplet 13/16 { b'''64 a'''! gis''' fis''' e''' d''' cis''' d''' cis''' b'' cis''' d''' b'' } | % m.41
  <e'' e'''>4. \tuplet 7/8 { e''64( a'' cis''' e''' a''' cis'''' e'''' } <e''' gis''' b''' d''''>4.) b'64( e'' fis'' gis'' a'' b'' cis''' d''' | % m.42

  % System 3 (m. 43-44)
  <a'' a'''>2)_\markup { \italic "dimin." } \ottava #0
  \tuplet 10/16 { cis'64( d' cis' b a b cis' d' e' fis' }
  \tuplet 11/16 { g'!64 a' b' cis'' d'' e'' fis'' g''! a'' b'' cis''') } | % m.43
  \tuplet 11/16 { d'''64 d'' e'' fis'' g''! a'' b'' cis''' d''' e''' fis''' }
  \tuplet 14/16 { g'''64 fis''' e''' d''' cis''' b'' a'' g'' fis'' e'' d'' cis'' b' a' }
  \tuplet 13/16 { gis'!64 a' b' a' gis' fis' e' fis' gis' a' b' cis'' d'' }
  \tuplet 10/16 { e''64 fis'' gis''! a'' b'' cis''' d''' e''' fis''' gis'''! } | % m.44

  % System 4 (m. 45-46)
  <a'' a'''>2
  \tuplet 10/16 { cis'64( d' cis' b a b cis' d' e' fis' }
  \tuplet 11/16 { g'!64 a' b' cis'' d'' e'' fis'' g''! a'' b'' cis''') } | % m.45
  \tuplet 11/16 { d'''64 d'' e'' fis'' g''! a'' b'' cis''' d''' e''' fis''' }
  \tuplet 14/16 { g'''64 fis''' e''' d''' cis''' b'' a'' g'' fis'' e'' d'' cis'' b' a' }
  \tuplet 13/16 { gis'!64 a' b' a' gis' fis' e' fis' gis' a' b' cis'' d'' }
  \tuplet 10/16 { e''64 fis'' gis''! a'' b'' cis''' d''' e''' fis''' gis'''! } | % m.46

  % System 5 (m. 47-48)
  \ottava #1
  \tuplet 43/64 {
    a'''64\pp_\markup { \italic "leggierissimo." } b''' cis'''' d'''' e'''' d'''' cis'''' b''' a''' gis''' fis''' e''' d''' cis'''
    \ottava #0 b'' a'' gis'' fis'' e'' d'' cis'' b' a' gis' fis'
    \clef bass e' d' cis' b a gis fis e d cis b, a, gis, fis, e, d, cis, b,,
  } | % m.47
  \clef treble
  r4 <e'' a'' cis''' e''' a'''>8\arpeggio\pp r8 r2\fermata \bar "|." | % m.48
}

lower = {
  \clef bass
  \key a \major
  \time 4/4

  % Pickup
  \partial 32 r32 | % pickup

  % Page 1 (p. 35), System 1 (m. 1-2)
  <a,, a,>8-! r8 <e cis'>8-!_\markup { \italic "staccato molto" } r8 <a e'>8-! r8 <e cis'>8-! r8 | % m.1
  <gis,, gis,>8-! r8 <e d'>8-! r8 <b e'>8-! r8 <e d'>8-! r8 | % m.2

  % System 2 (m. 3-5)
  <fis,, fis,>8 r8 <fis a d'>8 r8 <a d' fis'>8 r8 <fis a d'>8 r8 | % m.3
  <a,, a,>8 r8 <e cis'>8 r8 <a e'>8 r8 <e cis'>8 r8 | % m.4
  <d, d>8 r8 <a d' fis'>8 r8 <d' fis' a'>8 r8 <a d' fis'>8 r8 | % m.5

  % System 3 (m. 6-8)
  <cis, cis>8 r8 <a cis' e'>8 r8 <cis' e' a'>8 r8 <a cis' e'>8 r8 | % m.6
  <b,, b,>8 r8 <d fis d'>8 r8 <a,, a,>8 r8 <e a cis'>8 r8 | % m.7
  <e, e>8 r8 <e gis b>8 r8 <gis b d'>8 r8 <e gis b>8 r8 | % m.8

  % System 4 (m. 9-11)
  <a,, a,>8 r8 <e a cis'>8 r8 <a cis' e'>8 r8 <e a cis'>8 r8 | % m.9
  <gis,, gis,>8 r8 <e d'>8 r8 <b e'>8 r8 <e d'>8 r8 | % m.10
  <fis,, fis,>8 r8 <fis a d'>8 r8 <a d' fis'>8 r8 <fis a d'>8 r8 | % m.11

  % System 5 (m. 12-14)
  <a,, a,>8 r8 <e a cis'>8 r8 <a cis' e'>8 r8 <e a cis'>8 r8 | % m.12
  <e, e>8 r8 <e g! ais b>8 r8 <g ais b d'>8 r8 <e g ais b>8 r8 | % m.13
  <e, e>8 r8 <e a cis'>8 r8 <a cis' e'>8 r8 <e a cis'>8 r8 | % m.14

  % Page 2 (p. 36), System 1 (m. 15-16)
  <e, e>8 r8 <e gis b d'>8 r8 <e, e>8 r8 <e gis b d'>8 r8 | % m.15
  <a,, a,>8 r8 <e a cis'>8 r8 <a, cis>8 r8 <gis, b,>8 r8 | % m.16

  % System 2 (m. 17-18)
  <e,, e,>8 r8 <gis, b, e>8 r8 <b, e gis>8 r8 <gis, b, e>8 r8 | % m.17
  <b,,, b,,>8 r8 <fis, b, dis>8 r8 <b, dis fis a>8 r8 <fis, b, dis>8 r8 | % m.18

  % System 3 (m. 19-20)
  <b,, b,>8 r8 <b, dis fis>8 r8 <dis fis a b>8 r8 <b, fis a>8 r8 | % m.19
  <e, e>8 r8 <e gis>8 r8 <gis b>8 r8 <e gis>8 r8 | % m.20

  % System 4 (m. 21-22)
  <d,, d,>8 r8 <b, d f! gis!>8 r8 <d f! gis! b>8 r8 <b, d f! gis!>8 r8 | % m.21
  <e,, e,>8 r8 <gis, b, e>8 r8 <b, e gis>8 r8 <gis, b, e>8 r8 | % m.22

  % System 5 (m. 23-24)
  <e,, e,>8 r8 <gis, b, e>8 r8 <e,, e,>8 r8 <fis a b dis'>8 r8 | % m.23
  <e,, e,>8 r8 <b, e gis>8 r8 <a,, a,>8 r8 <a, c! e>8 r8 | % m.24

  % Page 3 (p. 37), System 1 (m. 25-26)
  <e,, e,>8 r8 <e a c'>8 r8 <f,, f,>8 r8 <f a c'!>8 r8 | % m.25
  <e, e>4 << { a4 <a cis'>4 <b dis'>4 } \\ { e2.~ } >> | % m.26

  % System 2 (m. 27-28)
  << { <cis' e'>4 <gis, b, e>4\arpeggio( d4 b,4) } \\ { e4 e,2. } >> | % m.27
  <a,, a,>8-! r8 <e cis'>8-! r8 <a e'>8-! r8 <e cis'>8-! r8 | % m.28

  % System 3 (m. 29-31)
  <gis,, gis,>8 r8 <e d'>8 r8 <b e'>8 r8 <e d'>8 r8 | % m.29
  <fis,, fis,>8 r8 <fis a d'>8 r8 <a d' fis'>8 r8 <fis a d'>8 r8 | % m.30
  <a,, a,>8 r8 <e cis'>8 r8 <a e'>8 r8 <e cis'>8 r8 | % m.31

  % System 4 (m. 32-34)
  <d, d>8 r8 <a d' fis'>8 r8 <d' fis' a'>8 r8 <a d' fis'>8 r8 | % m.32
  <cis, cis>8 r8 <a cis' e'>8 r8 <cis' e' a'>8 r8 <a cis' e'>8 r8 | % m.33
  <b,, b,>8 r8 <d fis d'>8 r8 <a,, a,>8 r8 <e a cis'>8 r8 | % m.34

  % System 5 (m. 35-37)
  <e, e>8 r8 <e gis b>8 r8 <gis b d'>8 r8 <e gis b>8 r8 | % m.35
  <a,, a,>8 r8 <e a cis'>8 r8 <a cis' e'>8 r8 <e a cis'>8 r8 | % m.36
  <gis,, gis,>8 r8 <e d'>8 r8 <b e'>8 r8 <e d'>8 r8 | % m.37

  % Page 4 (p. 38), System 1 (m. 38-40)
  <fis,, fis,>8 r8 <fis a d'>8 r8 <a d' fis'>8 r8 <fis a d'>8 r8 | % m.38
  <a,, a,>8 r8 <e a cis'>8 r8 <a cis' e'>8 r8 <e a cis'>8 r8 | % m.39
  <e, e>8 r8 <e g! ais b>8 r8 <g ais b d'>8 r8 <e g ais b>8 r8 | % m.40

  % System 2 (m. 41-42)
  <e, e>8 r8 <e a cis'>8 r8 <a cis' e'>8 r8 <e a cis'>8 r8 | % m.41
  <e, e>8 r8 <a cis' e'>8 r8 <e, e>8 r8 <e gis b d'>8 r8 | % m.42

  % System 3 (m. 43-44)
  <a,, a,>8 r8 <cis e a>8 r8 <a,, a,>8 r8 <a, e g!>8 r8 | % m.43
  <fis,, fis,>8 r8 <a, d fis a>8 r8 <e,, e,>8 r8 <gis, d e b>8 r8 | % m.44

  % System 4 (m. 45-46)
  <a,, a,>8 r8 <cis e a>8 r8 <a,, a,>8 r8 <a, e g!>8 r8 | % m.45
  <fis,, fis,>8 r8 <a, d fis a>8 r8 <e,, e,>8 r8 <gis, d e b>8 r8 | % m.46

  % System 5 (m. 47-48)
  <a, cis e a>8 r8 r4 r2 | % m.47
  a,,8\sustainOn r8 \clef treble <a cis' e' a' cis''>8\arpeggio r8 r2\fermata\sustainOff \bar "|." | % m.48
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
    \tempo 4 = 76
  }
}
