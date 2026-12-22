\version "2.26.0"
#(set-global-staff-size 18)

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 23"
  subtitle = "Light-Touch in the Fingers of the Left Hand"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key e \major
  \time 6/8
  \tempo "Allegro piacevole" 4. = 92

  % Page 23, System 1 (m.1-4)
  <b' gis'' b''>4\p <b' gis'' b''>8 << { <gis'' b''>4( <fis'' a''>8) } \\ { b'4. } >> | % m.1
  << { <e'' gis''>4 gis''8 gis''4( fis''8) } \\ { b'4 b'8 b'4 <a'! b'>8 } >> | % m.2
  << { e''4 e''8 e''8( dis'' e'') } \\ { <gis' b'>4 <gis' b'>8 <gis' b'>4. } >> | % m.3
  <fis' b' dis'' fis''>2. | % m.4

  % Page 23, System 2 (m.5-8)
  <b' gis'' b''>4 <b' gis'' b''>8 << { <gis'' b''>4( <fis'' a''>8) } \\ { b'4. } >> | % m.5
  <a' b' fis''>4 <a' b' fis''>8 <a' b' fis''>4( <gis' b' e''>8) | % m.6
  <fis' b' dis''>4 <b' fis''>8 << { fis''8( e'' fis'') } \\ { <b' dis''>4 <b' dis''>8 } >> | % m.7
  <b' e'' gis''>4.~ <b' e'' gis''>4 e''8 | % m.8

  % Page 23, System 3 (m.9-12)
  <a' e'' a''>8 r8 <a' e'' a''>8( <cis'' e'' cis'''>8) r8 <cis'' e'' cis'''>8 | % m.9
  <b' e'' b''>4.->( <e'' e'''>8-.) r8 e''8 | % m.10
  <a' e'' a''>8 r8 <a' e'' a''>8( <cis'' e'' cis'''>8) r8 <cis'' e'' cis'''>8 | % m.11
  <b' e'' b''>4.->( <e'' e'''>8-.) r8 <b' b''>8 | % m.12

  % Page 23, System 4 (m.13-16)
  << { b''4( ais''8) gis''4( fis''8) } \\ { <cis'' e''>4._\markup { \italic "cresc." } <ais' cis''>4. } >> | % m.13
  << { gis''4( fis''8) cis'''4( b''8) } \\ { <b' dis''>4. <dis'' fis''>4. } >> | % m.14
  <e'' gis'' b'' e'''>4.\f <ais' cis'' e'' ais''>4. | % m.15
  <b' dis'' fis'' b''>2.\> | % m.16

  % Page 23, System 5 (m.17-20)
  <b' gis'' b''>4\p <b' gis'' b''>8 << { <gis'' b''>4( <fis'' a''!>8) } \\ { b'4. } >> | % m.17
  << { <e'' gis''>4 gis''8 gis''4( fis''8) } \\ { b'4 b'8 b'4 <a'! b'>8 } >> | % m.18
  << { e''4 e''8 e''8( dis'' e'') } \\ { <gis' b'>4 <gis' b'>8 <gis' b'>4. } >> | % m.19
  <fis' b' dis'' fis''>2. | % m.20

  % Page 24, System 1 (m.21-24)
  <b' gis'' b''>4 <b' gis'' b''>8 << { <gis'' b''>4( <fis'' a''>8) } \\ { b'4. } >> | % m.21
  <a' b' fis''>4 <a' b' fis''>8 <a' b' fis''>4( <gis' b' e''>8) | % m.22
  <fis' b' dis''>4 <b' fis''>8 << { fis''8( e'' fis'') } \\ { <b' dis''>4 <b' dis''>8 } >> | % m.23
  <b' e'' gis''>4.~ <b' e'' gis''>4 e''8 | % m.24

  % Page 24, System 2 (m.25-28)
  <a' e'' a''>8 r8 <a' e'' a''>8( <cis'' e'' cis'''>8) r8 <cis'' e'' cis'''>8 | % m.25
  <b' e'' b''>4.->( <e'' e'''>8-.) r8 e''8 | % m.26
  <a' e'' a''>8 r8 <a' e'' a''>8( <cis'' e'' cis'''>8) r8 <cis'' e'' cis'''>8 | % m.27
  <b' e'' b''>4.->_\markup { \italic "cresc." }( <e'' gis'' e'''>8-.) r8 <e'' e'''>8 | % m.28

  % Page 24, System 3 (m.29-32)
  << { dis'''4( cis'''8) cis'''4( b''8) } \\ { <e'' a''>4.\f <fis'' a''>4. } >> | % m.29
  << { a''4( gis''8) gis''4( fis''8) } \\ { <b' e''>4. <a' cis''>4._\markup { \italic "dimin." } } >> | % m.30
  << { e''4 e''8 dis''8( fis'' e'') } \\ { <gis' b'>4. <a'! b'>4. } >> | % m.31
  <gis' b' e''>4.\p r4 <fis' fis''>8 | % m.32

  % Page 24, System 4 (m.33-36)
  <fis' b' dis'' fis''>4._\markup { \italic "dolce, legato." } <fis' b' dis'' fis''>4 <fis' b' dis'' fis''>8 | % m.33
  <fis' b' dis'' fis''>4.~ <fis' b' dis'' fis''>4 <b fis' b'>8 | % m.34
  <ais e' fis' ais'>4. <ais e' fis' ais'>4 <ais e' fis' ais'>8 | % m.35
  <ais e' fis' ais'>2. | % m.36

  % Page 24, System 5 (m.37-40)
  <fis' cis'' e'' fis''>4. <fis' cis'' e'' fis''>4\< <fis' cis'' e'' fis''>8 | % m.37
  <fis' cis'' e'' fis''>4.~\> <fis' cis'' e'' fis''>4\! <fis' cis'' e''>8 | % m.38
  <fis' b' dis''>4. <fis' b' dis''>4_\markup { \italic "cresc." } <fis' b' dis''>8 | % m.39
  <fis' b' dis''>2. | % m.40

  % Page 25, System 1 (m.41-43)
  <e' b' e''>4\f <e' b' e''>8 <gis' b' gis''>4 <gis' b' gis''>8 | % m.41
  <fis' b' fis''>4.( <b' dis'' fis'' b''>8-.\arpeggio) r8 r8 | % m.42
  <e' b' e''>4\f <e' b' e''>8 <gis' b' gis''>4 <gis' b' gis''>8 | % m.43

  % Page 25, System 2 (m.44-46)
  <fis' b' fis''>4.( <b' dis'' fis'' b''>8-.\arpeggio) r8 r8 | % m.44
  <b' d''! gis'' b''>4.~\ff <b' d'' gis'' b''>8(\> <b' d'' ais''>8 <b' d'' gis''>8)\! | % m.45
  << { gis''4( fis''8) cis'''4( b''8) } \\ { <b' dis''!>4.\p <dis'' fis''>4. } >> | % m.46

  % Page 25, System 3 (m.47-49)
  << { dis'''4( cis'''8) b''4( ais''8) } \\ { <e'' ais''>4. <cis'' e''>4. } >> | % m.47
  <dis'' fis'' b''>4.( <b' dis'' fis'' b''>4\< <b' dis'' fis'' b''>8 | % m.48
  <b' e'' g''! b''>4.\! <e'' g'' b'' e'''>4\> <e'' ais'' b''>8)\! | % m.49

  % Page 25, System 4 (m.50-53)
  <dis'' fis'' b''>4.( <b' dis'' fis'' b''>4\< <b' dis'' fis'' b''>8 | % m.50
  <b' e'' g''! b''>4.\! <e'' g'' b'' e'''>4\> <e'' ais'' b''>8)\! | % m.51
  <b' dis'' fis'' b''>4\f r8 r4 r8 | % m.52
  R2. | % m.53

  % Page 25, System 5 (m.54-57)
  R2. | % m.54
  R2. | % m.55
  <b' gis'' b''>4\p <b' gis'' b''>8 << { <gis'' b''>4( <fis'' a''>8) } \\ { b'4. } >> | % m.56
  <b' e'' gis''>4 <b' e'' gis''>8 <b' e'' gis''>4( <a' b' fis''>8) | % m.57

  % Page 26, System 1 (m.58-61)
  <gis' b' e''>4 <gis' b' e''>8 <gis' b' e''>8( <a' b' dis''>8 <gis' b' e''>8) | % m.58
  <fis' b' dis'' fis''>4. r4 r8 | % m.59
  <b' gis'' b''>4 <b' gis'' b''>8 << { <gis'' b''>4( <fis'' a''>8) } \\ { b'4. } >> | % m.60
  <a' b' fis''>4 <a' b' fis''>8 <a' b' fis''>4( <gis' b' e''>8) | % m.61

  % Page 26, System 2 (m.62-65)
  <fis' b' dis''>4 <b' dis'' fis''>8 << { fis''8( e'' fis'') } \\ { <b' dis''>4 <b' dis''>8 } >> | % m.62
  <b' e'' gis''>4._\markup { \italic "cresc." } r4 r8 | % m.63
  <a' e'' a''>4( <gis' e'' gis''>8 <a' e'' a''>4 <cis'' e'' cis'''>8) | % m.64
  <b' e'' gis''>4.( <e'' b'' e'''>8-^\arpeggio) r8 r8 | % m.65

  % Page 26, System 3 (m.66-69)
  <a' e'' a''>4( <gis' e'' gis''>8 <a' e'' a''>4 <cis'' e'' cis'''>8) | % m.66
  <b' e'' gis''>4.( <e'' b'' e'''>8-^\arpeggio) r8 r8 | % m.67
  << { e'''4( cis'''8) cis'''4( b''8) } \\ { <e'' a''>4.\f <fis'' a''>4. } >> | % m.68
  << { <b' e'' gis''>4.\> a''8(\p gis'' fis'') } \\ { s4. <a' cis''>4. } >> | % m.69

  % Page 26, System 4 (m.70-73)
  << { e''4( b'8 fis''4 dis''8) } \\ { <gis' b'>4 gis'8 <a' b'>4. } >> | % m.70
  <gis' b' e''>2._\markup { \italic "dolce." } | % m.71
  <b' fis'' a'' b''>4 <b' fis'' a'' b''>8 <b' fis'' a'' b''>4 <b' fis'' a'' b''>8 | % m.72
  <b' e'' gis''>2._\markup { \italic "dimin." } | % m.73

  % Page 26, System 5 (m.74-77)
  <b' fis'' a'' b''>4 <b' fis'' a'' b''>8 <b' fis'' a'' b''>4 <b' fis'' a'' b''>8 | % m.74
  << { <gis' b' e''>2.\pp } \\ { s4. s4._\markup { \italic "rallent." } } >> | % m.75
  <gis b e'>2. | % m.76
  <gis b e'>2.\fermata \bar "|." | % m.77
}

lower = {
  \clef bass
  \key e \major
  \time 6/8

  % Page 23, System 1 (m.1-4)
  e16 fis gis fis e dis cis b, ais, b, cis dis | % m.1
  e16 fis gis fis e dis cis b, ais, b, cis dis | % m.2
  e16 fis gis fis e dis cis b, a,! gis, fis, e, | % m.3
  b,,16 dis, fis, b, dis fis b fis dis b, fis, dis, | % m.4

  % Page 23, System 2 (m.5-8)
  b,,16 cis, dis, e, fis, gis, a, b, cis dis e e, | % m.5
  b,16 cis dis e fis gis a b cis' dis' e' e | % m.6
  b16 ais b fis dis b, a,! b, gis, b, fis, b, | % m.7
  e,16 gis, b, e gis b e' dis' e' fis' e' d'! | % m.8

  % Page 23, System 3 (m.9-12)
  cis'16 e' dis'! e' cis' e' a e' dis' e' a e' | % m.9
  gis16 e' dis' e' b gis e gis b e' gis' e' | % m.10
  cis'16 e' dis' e' cis' e' a e' dis' e' a e' | % m.11
  gis16 e' dis' e' b gis e gis b e' gis' e' | % m.12

  % Page 23, System 4 (m.13-16)
  fis16 cis' bis cis' e' cis' e ais gisis ais cis' ais | % m.13
  dis16 b! ais b dis' b b, fis eis fis b fis | % m.14
  e,16 b, e gis e b, e cis ais, fis, e, cis, | % m.15
  b,,16 dis, fis, b, dis fis b, b ais b a! fis | % m.16

  % Page 23, System 5 (m.17-20)
  e16 fis gis fis e dis cis b, ais, b, cis dis | % m.17
  e16 fis gis fis e dis cis b, ais, b, cis dis | % m.18
  e16 fis gis fis e dis cis b, a,! gis, fis, e, | % m.19
  b,,16 dis, fis, b, dis fis b fis dis b, fis, dis, | % m.20

  % Page 24, System 1 (m.21-24)
  b,,16 cis, dis, e, fis, gis, a, b, cis dis e e, | % m.21
  b,16 cis dis e fis gis a b cis' dis' e' e | % m.22
  b16 ais b fis dis b, a,! b, gis, b, fis, b, | % m.23
  e,16 gis, b, e gis b e' dis' e' fis' e' d'! | % m.24

  % Page 24, System 2 (m.25-28)
  cis'16 e' dis'! e' cis' e' a e' dis' e' a e' | % m.25
  gis16 e' dis' e' b gis e gis b e' gis' e' | % m.26
  cis'16 e' dis' e' cis' e' a e' dis' e' a e' | % m.27
  gis16 e' dis' e' b gis e b ais b gis e | % m.28

  % Page 24, System 3 (m.29-32)
  cis16 a! gis a cis' a dis b ais b dis' b | % m.29
  e16 b ais b e' b a,! a! gis a cis' a | % m.30
  b,16 b ais b gis e b, b ais b dis' b | % m.31
  e'16 b gis e b, gis, e, b, ais, b, fis, dis, | % m.32

  % Page 24, System 4 (m.33-36)
  b,,16( b, dis, dis cis, b, b,, b, dis, dis cis, b, | % m.33
  b,,16 b, dis, dis cis, b, b,, b, cis, cis dis, dis) | % m.34
  cis,16( cis e, e dis, cis cis, cis e, e dis, cis | % m.35
  cis,16 cis e, e dis, cis cis, cis dis, dis e, e) | % m.36

  % Page 24, System 5 (m.37-40)
  fis,16 fis ais, ais gis, gis fis, fis ais, ais gis, gis | % m.37
  fis,16 fis ais, ais gis, gis fis, fis gis, gis ais, ais | % m.38
  b,16 b dis dis' cis cis' b, b dis dis' cis cis' | % m.39
  b,16 b cis cis' b, b ais, ais b, b a,! a! | % m.40

  % Page 25, System 1 (m.41-43)
  gis,16 gis fisis, fisis gis, gis e, e dis, dis e, e | % m.41
  dis,16 dis cisis, cisis dis, dis b,, b, ais,, ais, b,, b, | % m.42
  gis,16 gis fisis, fisis gis, gis e, e dis, dis e, e | % m.43

  % Page 25, System 2 (m.44-46)
  dis,16 dis cisis, cisis dis, dis b,, b, ais,, ais, b,, b, | % m.44
  eis,,16 gis,, b,, d,! eis, gis, b, d! eis gis b d'! | % m.45
  << { fis4. fis4. } \\ { fis16 fis' b fis' dis'! fis' fis fis' b fis' dis' fis' } >> | % m.46

  % Page 25, System 3 (m.47-49)
  << { fis4. fis4. } \\ { fis16 fis' cis' fis' e' fis' fis fis' cis' fis' e' fis' } >> | % m.47
  b,16( b ais b dis' fis' dis' b a! b fis b) | % m.48
  b,16 b ais b e' g'! e' b a! b e b | % m.49

  % Page 25, System 4 (m.50-53)
  b,16 b ais b dis' fis' dis' b a! b fis b | % m.50
  b,16 b ais b e' g'! e' b a! b e b | % m.51
  b,16 dis fis b dis' fis' \clef treble b' dis'' fis'' b'' dis''' fis''' | % m.52
  a'''!16 fis''' dis''' fis''' b'' dis''' a'' b'' dis'' a'' b' fis'' | % m.53

  % Page 25, System 5 (m.54-57)
  b'16^\markup { \italic "dimin." } dis'' a' b' fis' a' \clef bass dis' fis' b dis' a b | % m.54
  fis16 a dis fis b, b ais b cis' b a! fis | % m.55
  e16 gis b e' gis' e' b gis e b, dis b, | % m.56
  e16 gis b e' gis' e' b gis e b, dis b, | % m.57

  % Page 26, System 1 (m.58-61)
  e16 gis b gis e b, gis, b, fis, b, e, b, | % m.58
  b,,16 dis, fis, b, dis fis b dis' fis' dis' b fis | % m.59
  e16 b, b,, b, e gis b gis e b, fis b, | % m.60
  dis16 b, b,, b, dis fis b fis dis b, e e, | % m.61

  % Page 26, System 2 (m.62-65)
  b,16 b,, b, fis dis b, a, b, gis, b, fis, b, | % m.62
  e,16 e gis b e' b gis e d! e b, e | % m.63
  cis16 e cis' e bis, e cis e cis' e a, e | % m.64
  gis,16 e gis e fisis, e gis, e gis e e, e | % m.65

  % Page 26, System 3 (m.66-69)
  cis16 e cis' e bis, e cis e cis' e a, e | % m.66
  gis,16 e gis e fisis, e gis, e gis e e, e | % m.67
  cis,16 a, cis a, cis, a, dis, b, dis b, dis, b, | % m.68
  e,16 gis, b, e gis e a, cis e a cis' a | % m.69

  % Page 26, System 4 (m.70-73)
  b,16 e gis b e' b b, b dis' b b, b | % m.70
  e16 b e' dis' cis' b a gis fis e dis cis | % m.71
  b,16 a, gis, fis, e, dis, cis, b,, dis, fis, b, dis | % m.72
  e16 b e' dis' cis' b a gis fis e dis cis | % m.73

  % Page 26, System 5 (m.74-77)
  b,16 a, gis, fis, e, dis, cis, b,, ais,, b,, cis, dis, | % m.74
  e,16 e,, e, e,, e, e,, e, e,, e, e,, e, e,, | % m.75
  e,16 e,, e, e,, e, e,, e, e,, e, e,, e, e,, | % m.76
  e,4. e,,4.\fermata \bar "|." | % m.77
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
    \tempo 4. = 92
  }
}
