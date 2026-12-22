\version "2.26.0"

#(set-global-staff-size 18)

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 22"
  subtitle = "Trill-Study"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key b \major
  \time 2/4
  \tempo "Molto Allegro" 4 = 88

  % Page 19, System 1 (m. 1-3)
  << { s32 b'32(\p_\markup { \italic "dolce." } cis'' b' fis'' b' cis'' b' s32 cis''32 dis'' cis'' fis'' cis'' dis'' cis'' } \\ { fis'4 fis'4 } >> | % m.1
  << { s32 dis''32 e'' dis'' fis'' dis'' e'' dis'' s32 cis''32 dis'' cis'' fis'' cis'' dis'' cis'') } \\ { fis'4 fis'4 } >> | % m.2
  << { s32 b'32( cis'' b' fis'' b' cis'' b' s32 cis''32 dis'' cis'' fis'' cis'' dis'' cis'' } \\ { fis'4 fis'4 } >> | % m.3

  % Page 19, System 2 (m. 4-6)
  << { s32 dis''32 e'' dis'' fis'' dis'' e'' dis'' s32 cis''32 dis'' cis'' fis'' cis'' dis'' cis'') } \\ { fis'4 fis'4 } >> | % m.4
  << { s32 b'32(_\markup { \italic "cresc." } cis'' b' fis'' b' cis'' b' s32 fis''32 gis'' fis'' b'' fis'' gis'' fis'' } \\ { fis'4 fis'16 s8. } >> | % m.5
  << { s32 fis''32 gis'' fis'' cis''' fis'' gis'' fis'' s32 fis''32 gis'' fis'' dis''' fis'' gis'' fis'') } \\ { ais'16 s8. b'16 s8. } >> | % m.6

  % Page 19, System 3 (m. 7-9)
  << { s32 fis''32( gis'' fis'' cis''' fis'' gis'' fis'') e'''8-^ cis'''8-^ } \\ { b'16 s8. s32 fis''32 gis'' fis'' s32 fis''32 gis'' fis'' } >> | % m.7
  << { ais''8-^ s32 fis''32 gis'' fis'' s32 fis''32 gis'' fis'' s32 fis''32 gis'' fis'' } \\ { s32 fis''32 gis'' fis'' e''16 s16 cis''16 s16 ais'16 s16 } >> | % m.8
  << { s32 fis''32(\f gis'' fis'' b'' fis'' gis'' fis'' s32 fis''32\< gis'' fis'' cis''' fis'' gis'' fis''\! } \\ { b'4 cis''4 } >> | % m.9

  % Page 19, System 4 (m. 10-12)
  << { s32 fis''32\> gis'' fis'' dis''' fis'' gis'' fis''\! s32 fis''32 gis'' fis'' cis''' fis'' gis'' fis'') } \\ { dis''4 cis''4 } >> | % m.10
  << { s32 fis''32( gis'' fis'' b'' fis'' gis'' fis'' s32 fis''32\< gis'' fis'' cis''' fis'' gis'' fis''\! } \\ { b'4 cis''4 } >> | % m.11
  << { s32 fis''32\> gis'' fis'' dis''' fis'' gis'' fis''\! s32 fis''32 gis'' fis'' cis''' fis'' gis'' fis'') } \\ { dis''4 cis''4 } >> | % m.12

  % Page 19, System 5 (m. 13-15)
  << { s32 e'''32\sf fis''' e''' gis''' e''' fis''' e''' fis'''8-^ e'''8-^ } \\ { gis''4 s32 e''32 ais'' e'' s32 cis''32 ais'' cis'' } >> | % m.13
  << { dis'''4( cis'''4 } \\ { s32 fis''32 gis'' fis'' dis'' fis'' gis'' fis'' s32 fis''32 gis'' fis'' cis'' fis'' gis'' fis'' } >> | % m.14
  << { b''2) } \\ { s32\> fis''32 gis'' fis'' b' fis'' gis'' fis'' dis'' fis'' gis'' fis'' b' fis'' gis'' fis''\! } >> | % m.15

  % Page 20, System 1 (m. 16-18)
  << { s32 fis''32 gis'' fis'' s32 fis''32 gis'' fis'' s32 fis''32 gis'' fis'' s32 fis''32 gis'' fis'' } \\ { fis'16_\markup { \italic "dimin." } s16 b'16 s16 dis''16 s16 b'16 s16 } >> | % m.16
  << { s32 cis'''32 dis''' cis''' dis''' cis''' dis''' cis''' s32 cis'''32 dis''' cis''' s32 cis'''32 dis''' cis''' } \\ { cis''4(\p_\markup { \italic "dolce." } b''8) ais''8 } >> | % m.17
  << { s32 cis'''32 dis''' cis''' dis''' cis''' dis''' cis''' s32 cis'''32 dis''' cis''' dis''' cis''' dis''' cis''' } \\ { gis''4 fis''4 } >> | % m.18

  % Page 20, System 2 (m. 19-21)
  << { s32 cis'''32 dis''' cis''' dis''' cis''' dis''' cis''' s32 cis'''32 dis''' cis''' dis''' cis''' dis''' cis''' } \\ { eis''4\< fis''4\! } >> | % m.19
  << { s32 cis'''32 dis''' cis''' dis''' cis''' dis''' cis''' s32 cis'''32 dis''' cis''' dis''' cis''' dis''' cis''' } \\ { fisis''4\> gis''4\! } >> | % m.20
  << { s32 cis'''32 dis''' cis''' dis''' cis''' dis''' cis''' s32 cis'''32 dis''' cis''' s32 cis'''32 dis''' cis''' } \\ { cis''4 gis''8 fis''8 } >> | % m.21

  % Page 20, System 3 (m. 22-24)
  << { s32 cis'''32 dis''' cis''' dis''' cis''' dis''' cis''' s32 cis'''32 dis''' cis''' dis''' cis''' dis''' cis''' } \\ { ais''4 gis''4 } >> | % m.22
  << { s32 cis'''32 dis''' cis''' dis''' cis''' dis''' cis''' s32 cis'''32 dis''' cis''' dis''' cis''' dis''' cis''' } \\ { fis''4\< gis''4\! } >> | % m.23
  << { s32 cis'''32 dis''' cis''' dis''' cis''' dis''' cis''' s32 cis'''32 dis''' cis''' dis''' cis''' dis''' cis''' } \\ { a''!4\> ais''4\! } >> | % m.24

  % Page 20, System 4 (m. 25-27)
  << { fis'''8-^\fp\> s8 dis'''8-^ dis'''8-^\! } \\ { s32 fis''32 gis'' fis'' gis'' fis'' gis'' fis'' dis''32 fis'' gis'' fis'' dis''32 fis'' gis'' fis'' } >> | % m.25
  << { bis''4(\> cis'''16) r16 r8\! } \\ { bis'32 fis'' gis'' fis'' gis'' fis'' gis'' fis'' cis''32 fis'' gis'' fis'' gis'' fis'' gis'' fis'' } >> | % m.26
  << { e'''8-^\fp\> s8 cis'''8-^ cis'''8-^\! } \\ { s32 e''32 fis'' e'' fis'' e'' fis'' e'' cis''32 e'' fis'' e'' cis''32 e'' fis'' e'' } >> | % m.27

  % Page 20, System 5 (m. 28-30)
  << { bis''4(\> cis'''16) r16 r8\! } \\ { bis'32 fis'' gis'' fis'' gis'' fis'' gis'' fis'' cis''32 fis'' gis'' fis'' gis'' fis'' gis'' fis'' } >> | % m.28
  << { b''8-^\p s8 cis'''8-^ b''8-^ } \\ { cis''32 gis'' ais'' gis'' ais'' gis'' ais'' gis'' b'32 gis'' ais'' gis'' ais'32 gis'' ais'' gis'' } >> | % m.29
  << { ais''8-^ s8 b''8-^ ais''8-^ } \\ { b'32 fis'' gis'' fis'' gis'' fis'' gis'' fis'' gis'32 fis'' gis'' fis'' fis'32 fis'' gis'' fis'' } >> | % m.30

  % Page 21, System 1 (m. 31-33)
  << { gis''8-^ s8 b''8-^ gis''8-^ } \\ { cis''32 eis'' fis'' eis'' fis'' eis'' fis'' eis'' b'32 eis'' fis'' eis'' b'32 eis'' fis'' eis'' } >> | % m.31
  << { ais''8 s8 cis'''8 s8 } \\ { ais'32 fis'' gis'' fis'' gis'' fis'' gis'' fis'' cis''32 fis'' gis'' fis'' gis'' fis'' gis'' fis'' } >> | % m.32
  \ottava #1
  << { s32 fis'''32 gis''' fis''' gis''' fis''' gis''' fis''' r32 fis'''32 gis''' fis''' r32 fis'''32 gis''' fis''' } \\ { fis''4_\markup { \italic "cresc." } <fis'' dis'''>8 <fis'' dis'''>8 } >> | % m.33

  % Page 21, System 2 (m. 34-36)
  << { r32 fis'''32 gis''' fis''' gis''' fis''' gis''' fis''' r32 fis'''32 gis''' fis''' gis''' fis''' gis''' fis''' } \\ { <fis'' bis''>4 <fis'' cis'''>4 } >> | % m.34
  << { r32 fis'''32 gis''' fis''' gis''' fis''' gis''' fis''' r32 fis'''32 gis''' fis''' r32 fis'''32 gis''' fis''' } \\ { fis''4 <fis'' dis'''>8 <fis'' dis'''>8 } >> | % m.35
  << { r32 fis'''32 gis''' fis''' gis''' fis''' gis''' fis''' r32 fis'''32 gis''' fis''' gis''' fis''' gis''' fis''' } \\ { <fis'' bis''>4 <fis'' cis'''>4 } >> | % m.36

  % Page 21, System 3 (m. 37-39)
  dis'''32\f eis''' fisis''' gis''' ais''' b''' cis'''' dis'''' eis'''' dis'''' cis'''' b''' ais''' gis''' fis'''! e''' \ottava #0 | % m.37
  dis'''32 cis''' b'' ais'' gis'' fis'' eis'' dis'' cis''_\markup { \italic "dimin." } b' ais' gis' fis' eis' dis' cis' | % m.38
  b32 ais gis fis eis gis b cis' eis' gis' b' cis'' eis'' gis'' eis'' cis'' | % m.39

  % Page 21, System 4 (m. 40-42)
  << { fis''32 eis'' gis'' fis'' s32 fis''32 gis'' fis'' s32 fis''32 gis'' fis'' s32 fis''32 gis'' fis'' } \\ { s8 cis''16 s16 e''!16 s16 ais'16 s16 } >> | % m.40
  << { s32 b'32(\p_\markup { \italic "dolce." } cis'' b' fis'' b' cis'' b' s32 cis''32 dis'' cis'' fis'' cis'' dis'' cis'' } \\ { fis'4 fis'4 } >> | % m.41
  << { s32 dis''32 e'' dis'' fis'' dis'' e'' dis'' s32 cis''32 dis'' cis'' fis'' cis'' dis'' cis'') } \\ { fis'4 fis'4 } >> | % m.42

  % Page 21, System 5 (m. 43-45)
  << { s32 b'32( cis'' b' fis'' b' cis'' b' s32 cis''32 dis'' cis'' fis'' cis'' dis'' cis'' } \\ { fis'4 fis'4 } >> | % m.43
  << { s32 dis''32 e'' dis'' fis'' dis'' e'' dis'' s32 cis''32 dis'' cis'' fis'' cis'' dis'' cis'') } \\ { fis'4 fis'4 } >> | % m.44
  << { s32 b'32( cis'' b' fis'' b' cis'' b' s32 fis''32 gis'' fis'' b'' fis'' gis'' fis'' } \\ { fis'4 fis'16 s8. } >> | % m.45

  % Page 21, System 6 (m. 46-48)
  << { s32 fis''32 gis'' fis'' cis''' fis'' gis'' fis'' s32 fis''32 gis'' fis'' dis''' fis'' gis'' fis'') } \\ { ais'16 s8. b'16 s8. } >> | % m.46
  << { cis''8 cis'''8 e'''8 cis'''8 } \\ { s32 fis''32 gis'' fis'' s32 fis''32 gis'' fis'' s32 fis''32 gis'' fis'' s32 fis''32 gis'' fis'' } >> | % m.47
  << { ais''8 s8 e''!8 cis''8 } \\ { s32 fis''32 gis'' fis'' eis''32 fis'' gis'' fis'' s32 fis''32 gis'' fis'' s32 fis''32 gis'' fis'' } >> | % m.48

  % Page 22, System 1 (m. 49-51)
  << { b''4( cis'''16-^) r16 cis'''16-^ r16 } \\ { b'32_\markup { \italic "cresc." } fis'' gis'' fis'' gis'' fis'' gis'' fis'' ais'32 fis'' gis'' fis'' ais'32 fis'' gis'' fis'' } >> | % m.49
  << { dis'''4( cis'''4) } \\ { b'32 fis'' gis'' fis'' gis'' fis'' gis'' fis'' ais'32 fis'' gis'' fis'' gis'' fis'' gis'' fis'' } >> | % m.50
  << { b''4( cis'''16-^) r16 cis'''16-^ r16 } \\ { b'32 fis'' gis'' fis'' gis'' fis'' gis'' fis'' ais'32 fis'' gis'' fis'' ais'32 fis'' gis'' fis'' } >> | % m.51

  % Page 22, System 2 (m. 52-54)
  << { dis'''4( cis'''4) } \\ { b'32 fis'' gis'' fis'' gis'' fis'' gis'' fis'' ais'32 fis'' gis'' fis'' gis'' fis'' gis'' fis'' } >> | % m.52
  << { fis'''8\f s8 <cis''' e'''>8 s8 } \\ { s32 fis''32 gis'' fis'' gis'' fis'' gis'' fis'' s32 e''32 fis'' e'' fis'' e'' fis'' e'' } >> | % m.53
  << { <b'' dis'''>8 s8 <ais'' cis'''>8 s8 } \\ { s32 dis''32 e'' dis'' e'' dis'' e'' dis'' s32 cis''32 dis'' cis'' dis'' cis'' dis'' cis'' } >> | % m.54

  % Page 22, System 3 (m. 55-57)
  \acciaccatura b''8 b'32(\fp_\markup { \italic "dolce." } fis'' gis'' fis'' gis'' fis'' gis'' fis'' fis' gis' fis' gis' fis' gis' fis' gis') | % m.55
  ais'32( fis'' gis'' fis'' gis'' fis'' gis'' fis'' fis' gis' fis' gis' fis' gis' fis' gis') | % m.56
  << { s4 e'''8( e'''8 } \\ { gis'32_\markup { \italic "cresc." } fis'' gis'' fis'' gis'' fis'' gis'' fis'' e'' fis'' gis'' fis'' dis'' fis'' gis'' fis'' } >> | % m.57

  % Page 22, System 4 (m. 58-60)
  << { e'''4 cis'''4) } \\ { e''32 fis'' gis'' fis'' gis'' fis'' gis'' fis'' cis''32 fis'' gis'' fis'' gis'' fis'' gis'' fis'' } >> | % m.58
  \acciaccatura b''8 b'32(\fp_\markup { \italic "dolce." } fis'' gis'' fis'' gis'' fis'' gis'' fis'' fis' gis' fis' gis' fis' gis' fis' gis') | % m.59
  ais'32( fis'' gis'' fis'' gis'' fis'' gis'' fis'' fis' gis' fis' gis' fis' gis' fis' gis') | % m.60

  % Page 22, System 5 (m. 61-63)
  << { s4 e'''8( e'''8 } \\ { gis'32_\markup { \italic "cresc." } fis'' gis'' fis'' gis'' fis'' gis'' fis'' e'' fis'' gis'' fis'' dis'' fis'' gis'' fis'' } >> | % m.61
  << { e'''4 cis'''4) } \\ { e''32 fis'' gis'' fis'' gis'' fis'' gis'' fis'' cis''32 fis'' gis'' fis'' gis'' fis'' gis'' fis'' } >> | % m.62
  << { b''4(\p dis'''4) } \\ { b'32 fis'' gis'' fis'' gis'' fis'' gis'' fis'' dis''32 fis'' gis'' fis'' gis'' fis'' gis'' fis'' } >> | % m.63

  % Page 22, System 6 (m. 64-68)
  << { b''4(_\markup { \italic "dim." } dis'''4) } \\ { b'32 fis'' gis'' fis'' gis'' fis'' gis'' fis'' dis''32 fis'' gis'' fis'' gis'' fis'' gis'' fis'' } >> | % m.64
  << { <b' b''>2\pp } \\ { s32 fis''32( gis'' fis'' gis'' fis'' gis'' fis'' gis'' fis'' gis'' fis'' gis'' fis'' gis'' fis'') } >> | % m.65
  << { <b' b''>2 } \\ { s32 fis''32(_\markup { \italic "smorz." } gis'' fis'' gis'' fis'' gis'' fis'' gis'' fis'' gis'' fis'' gis'' fis'' gis'' fis'') } >> | % m.66
  <b' b''>8 r8 r4 | % m.67
  R2\fermata \bar "|." | % m.68
}

lower = {
  \clef bass
  \key b \major
  \time 2/4

  % Page 19, System 1 (m. 1-3)
  <dis b>4( <fis cis'>8-.) <fis cis'>8-. | % m.1
  <b dis'>4( <fis cis'>4) | % m.2
  <dis b>4( <fis cis'>8-.) <fis cis'>8-. | % m.3

  % Page 19, System 2 (m. 4-6)
  <b dis'>4( <fis cis'>4) | % m.4
  <dis b>4( <dis fis dis'>4 | % m.5
  <cis fis e'>4\arpeggio <b, fis dis'>4)\arpeggio | % m.6

  % Page 19, System 3 (m. 7-9)
  <fis, b, fis>8-. fis,,8-. ais,,8-. cis,8-. | % m.7
  fis,8-. ais,8-. cis8-. e8-. | % m.8
  <b, dis b>4( <fis ais fis'>8-.) <fis ais fis'>8-. | % m.9

  % Page 19, System 4 (m. 10-12)
  << { fis'2 } \\ { b4( <fis ais>4) } >> | % m.10
  <b, dis b>4( <fis ais fis'>8-.) <fis ais fis'>8-. | % m.11
  << { fis'2 } \\ { b4( <fis ais>4) } >> | % m.12

  % Page 19, System 5 (m. 13-15)
  <e b e'>4( <fis cis' e'>8-.) <ais cis'>8-. | % m.13
  <gis b fis'>4->( <fis ais e'>4)-> | % m.14
  <b dis'>2~ | % m.15

  % Page 20, System 1 (m. 16-18)
  <b dis'>2 | % m.16
  <fis, fis>8 \clef treble cis'8( <fis' ais'>8 cis'8 | % m.17
  <eis' b'>8 cis'8 <fis' ais'>8 cis'8) | % m.18

  % Page 20, System 2 (m. 19-21)
  <gis' b'>8( cis'8 <fis' ais'>8 cis'8) | % m.19
  <e'! ais'>8( cis'8 <eis' b'>8 cis'8) \clef bass | % m.20
  <cis, cis>8 \clef treble cis'8( <eis' gis'>8 cis'8 | % m.21

  % Page 20, System 3 (m. 22-24)
  <fis' ais'>8 cis'8 <eis' b'>8 cis'8 | % m.22
  <fis' ais'>8 cis'8 <eis' b'>8 cis'8) \clef bass | % m.23
  << { eis'8( cis'8 fis'8 cis'8) } \\ { fis2 } >> | % m.24

  % Page 20, System 4 (m. 25-27)
  << { dis'8( fis8 b8 fis8 } \\ { dis4 b,4 } >> | % m.25
  << { a!8 fis8 ais8 fis8) } \\ { a,!4 ais,4 } >> | % m.26
  << { cis'8( e8 ais8 e8 } \\ { cis4 ais,4 } >> | % m.27

  % Page 20, System 5 (m. 28-30)
  << { a!8 fis8 ais8 fis8) } \\ { a,!4 ais,4 } >> | % m.28
  <ais,, ais,>8-. <ais, cis e>8-. <cis e ais>8 r8 | % m.29
  <gis,, gis,>8-. <b, e gis>8-. <e gis b>8-. r8 | % m.30

  % Page 21, System 1 (m. 31-33)
  <cis, cis>8-. <cis gis b>8-. <gis b cis'>8-. r8 | % m.31
  <fis, fis>8-. cis8-. ais,8-. fis,8-. | % m.32
  << { dis'8( fis8 b8 fis8 } \\ { dis4 b,4 } >> | % m.33

  % Page 21, System 2 (m. 34-36)
  << { a!8 fis8 ais8 fis8) } \\ { a,!4 ais,4 } >> | % m.34
  << { dis'8( fis8 b8 fis8 } \\ { dis4 b,4 } >> | % m.35
  << { a!8 fis8 ais8 fis8) } \\ { a,!4 ais,4 } >> | % m.36

  % Page 21, System 3 (m. 37-39)
  <b,, b,>8-. <b, dis fis>8-. <dis fis b>8-. r8 | % m.37
  <cis, cis>8-. <cis e gis>8-. <e gis cis'>8-. r8 | % m.38
  cis,8-. <gis, b, cis>8-. <cis gis b>8-. r8 | % m.39

  % Page 21, System 4 (m. 40-42)
  <fis, cis fis>8 r8 r4 | % m.40
  <b, dis b>4( <fis cis'>8-.) <fis cis'>8-. | % m.41
  <b dis'>4( <fis cis'>4) | % m.42

  % Page 21, System 5 (m. 43-45)
  <b, dis b>4( <fis cis'>8-.) <fis cis'>8-. | % m.43
  <b dis'>4( <fis cis'>4) | % m.44
  <b, dis b>4 dis,8-. <dis fis b>8-. | % m.45

  % Page 21, System 6 (m. 46-48)
  cis,8-. <cis e ais>8-. b,,8-. <dis fis b>8-. | % m.46
  <fis, b, fis>8-. fis,,8-. ais,,8-. cis,8-. | % m.47
  fis,8-. ais,8-. cis8-. e8-. | % m.48

  % Page 22, System 1 (m. 49-51)
  b,8-. <fis b dis'>8-. ais,8-. <fis cis' e'>8-. | % m.49
  b,8-. <fis b dis'>8-. fis,8-. <fis ais cis'>8-. | % m.50
  b,8-. <fis b dis'>8-. ais,8-. <fis cis' e'>8-. | % m.51

  % Page 22, System 2 (m. 52-54)
  b,8-. <fis b dis'>8-. fis,8-. <fis ais cis'>8-. | % m.52
  <dis, dis>8-. <dis fis b>8-. <e, e>8-. <e gis cis'>8-. | % m.53
  <fis, fis>8-. <fis b dis'>8-. <fis, fis>8-. <fis ais e'>8-. | % m.54

  % Page 22, System 3 (m. 55-57)
  \grace s8 <b, fis b>8 fis8( <b dis'>8 fis8 | % m.55
  <ais e'>8 fis8 <ais cis'>8 fis8 | % m.56
  <b dis'>8 fis8) << { fis4 } \\ { b,8( fis,8 } >> | % m.57

  % Page 22, System 4 (m. 58-60)
  << { fis4 <e fis>4 } \\ { cis8 fis,8 cis8 fis,8) } >> | % m.58
  \grace s8 <b, fis b>8 fis8( <b dis'>8 fis8 | % m.59
  <ais e'>8 fis8 <ais cis'>8 fis8 | % m.60

  % Page 22, System 5 (m. 61-63)
  <b dis'>8 fis8) << { fis4 } \\ { b,8( fis,8 } >> | % m.61
  << { fis4 <e fis>4 } \\ { cis8 fis,8 cis8 fis,8) } >> | % m.62
  << { r8 <b dis'>8( <fis fis'>8 <b dis'>8) } \\ { <b,, b,>2 } >> | % m.63

  % Page 22, System 6 (m. 64-68)
  << { r8 <b dis'>8( <fis fis'>8 <b dis'>8) } \\ { <b,, b,>2 } >> | % m.64
  <<
    {
      r8 dis'8( b8 fis8 | % m.65
      dis8 b,8 fis,8 dis,8) | % m.66
    }
    \\
    {
      <b,, b,>2 | % m.65
      s2 | % m.66
    }
  >>
  b,,8 r8 <b,, fis, b, dis fis b>4 | % m.67
  <b,, fis, b, dis fis b>2\fermata \bar "|." | % m.68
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
    \tempo 4 = 88
  }
}
