% Opuslin original visual transcription from public-domain first edition:
% Maurice Ravel, Miroirs, M. 43: V. La vallée des cloches (E. Demets, Paris, 1906, pp. 44-48).
% 54 measures, 19 systems. Mapped faithfully from 3 staves to 2-staff PianoStaff
% preserving all pitches, accidentals, ties, slurs, dynamics, pedal/ringing cues,
% and m.d./m.g. hand indications. Self-contained LilyPond 2.26.0.
%
% v2 revision: audited all 54 measures bar-by-bar against Demets 1906 400-DPI scans,
% black-line-anchored pitch rulers, and post-draft1 Muz. Ukraina reprint (IMSLP01274).
\version "2.26.0"
\language "english"

\header {
  title = "Miroirs · V. La vallée des cloches"
  composer = "Maurice Ravel"
  opus = "M. 43"
  tagline = ##f
}

\paper {
  #(set-paper-size "letter")
  ragged-last-bottom = ##f
  system-system-spacing.basic-distance = #15
  system-system-spacing.minimum-distance = #11
}

#(set-global-staff-size 15)

% Shimmer pattern A (mm. 3-5, 49-51): 6 cycles of [gs' <cs'' gs''> <b' e''> <cs'' gs''>]
% packed into four 6:4 sixteenth-note sextuplet beats.
shimmerA = {
  \tuplet 6/4 4 {
    gs'16 <cs'' gs''> <b' e''> <cs'' gs''> gs' <cs'' gs''>
    <b' e''> <cs'' gs''> gs' <cs'' gs''> <b' e''> <cs'' gs''>
    gs' <cs'' gs''> <b' e''> <cs'' gs''> gs' <cs'' gs''>
    <b' e''> <cs'' gs''> gs' <cs'' gs''> <b' e''> <cs'' gs''>
  }
}

% Shimmer pattern B (mm. 7-9): 6 cycles of [gs' <cs'' fs''> b' <cs'' fs''>]
shimmerB = {
  \tuplet 6/4 4 {
    gs'16 <cs'' fs''> b' <cs'' fs''> gs' <cs'' fs''>
    b' <cs'' fs''> gs' <cs'' fs''> b' <cs'' fs''>
    gs' <cs'' fs''> b' <cs'' fs''> gs' <cs'' fs''>
    b' <cs'' fs''> gs' <cs'' fs''> b' <cs'' fs''>
  }
}

% Alternating inner triplet ostinato (mm. 24-27, 20 beats total)
bellTriplet = {
  \tuplet 3/2 { r8 <bf ef' af'>8( <c' f' bf'>8\laissezVibrer) }
}

mdCue = ^\markup { \italic "m.d." }
mgCue = _\markup { \italic "m.g." }

global = {
  \key e \major
  \time 4/4
  \tempo "Très lent" 4 = 50
  s1*3 \break
  % p. 44 s2 (mm. 4-5)
  s1*2 \break
  % p. 44 s3 (mm. 6-7)
  s1*2 \pageBreak
  % p. 45 s1 (mm. 8-9)
  s1*2 \break
  % p. 45 s2 (mm. 10-13)
  s1*2
  \tempo "très calme"
  s1*2 \break
  % p. 45 s3 (mm. 14-16)
  \time 6/4 s1.
  \time 3/4 s2.
  \key c \major
  \time 5/4 s1*5/4 \break
  % p. 45 s4 (mm. 17-20)
  s1*5/4
  \time 4/4 s1
  s1
  \key df \major
  \time 5/4 s1*5/4 \pageBreak
  % p. 46 s1 (mm. 21-23)
  s1*5/4 * 3 \break
  % p. 46 s2 (mm. 24-25)
  s1*5/4 * 2 \break
  % p. 46 s3 (mm. 26-28)
  s1*5/4 * 2
  \time 4/4 s1 \break
  % p. 46 s4 (mm. 29-31)
  s1*2
  \time 6/4 s1. \pageBreak
  % p. 47 s1 (mm. 32-33)
  \time 5/4 s1*5/4 * 2 \break
  % p. 47 s2 (mm. 34-36)
  \time 6/4 s1.*2
  \time 4/4 s1 \break
  % p. 47 s3 (mm. 37-40)
  \time 5/4 s1*5/4
  \time 4/4 s1*3 \break
  % p. 47 s4 (mm. 41-43)
  s1
  \key b \major
  \tempo "très calme"
  s1*2 \pageBreak
  % p. 48 s1 (mm. 44-46)
  \key e \major
  \time 6/4 s1.*2
  \time 4/4 s1 \break
  % p. 48 s2 (mm. 47-49)
  s1*3 \break
  % p. 48 s3 (mm. 50-51)
  s1*2 \break
  % p. 48 s4 (mm. 52-54)
  \grace { s16*3 } s1*3
  \bar "|."
}

rightHand = \absolute {
  \clef treble
  % --- Page 44, System 1 (mm. 1-3) ---
  % m. 1
  r4\mdCue <gs'' gs'''>4\pp\laissezVibrer r4 <gs'' gs'''>4\laissezVibrer |
  % m. 2
  r2 r8 <gs'' gs'''>8~ <gs'' gs'''>4\laissezVibrer |
  % m. 3 (très doux et sans accentuation)
  \omit TupletBracket \omit TupletNumber
  \tuplet 6/4 4 {
    gs'16(^\markup { \italic "très doux et sans accentuation" } <cs'' gs''> <b' e''> <cs'' gs''> gs' <cs'' gs''>
    <b' e''> <cs'' gs''> gs' <cs'' gs''> <b' e''> <cs'' gs''>
    gs' <cs'' gs''> <b' e''> <cs'' gs''> gs' <cs'' gs''>
    <b' e''> <cs'' gs''> gs' <cs'' gs''> <b' e''> <cs'' gs''>)
  } |

  % --- Page 44, System 2 (mm. 4-5) ---
  % m. 4
  \shimmerA |
  % m. 5
  \shimmerA |

  % --- Page 44, System 3 (mm. 6-7) ---
  % m. 6 (Demets 1906 & Muz. Ukraina print a floating cautionary (♮) above F5 at G5 on b3.2;
  % the dyad itself remains <cs'' fs''> throughout b2.4-b4.6 — see AUDIT_NOTES.md)
  \tuplet 6/4 4 {
    gs'16( <cs'' gs''> <b' e''> <cs'' gs''> gs' <cs'' gs''>
    <b' e''> <cs'' gs''> gs' <cs'' fs''> b' <cs'' fs''>
    gs' <cs'' fs''> b' <cs'' fs''> gs' <cs'' fs''>
    b' <cs'' fs''> gs' <cs'' fs''> b' <cs'' fs''>)
  } |
  % m. 7
  \shimmerB |

  % --- Page 45, System 1 (mm. 8-9) ---
  % m. 8
  \shimmerB |
  % m. 9
  \shimmerB |

  % --- Page 45, System 2 (mm. 10-13) ---
  % m. 10 (shimmer enters beat 3; two 16th rests + r8 after)
  r2
  \tuplet 6/4 4 {
    gs'16( <cs'' fs''> b' <cs'' fs''> gs' <cs'' fs''>
    b' <cs'' fs''> gs'16 r16 r8)
  } |
  % m. 11 (fermata on beat 4 rest; cautionary (♮) cancels m. 10 es' -> e'!)
  <<
    { \voiceOne r2 r4 r4\fermata }
    \new Voice { \voiceTwo r2 <b e'!>8( <gs cs'>8\laissezVibrer) r4 }
  >> \oneVoice |
  % m. 12 (très calme, pp; Demets middle-staff chords placed here in treble clef for clean 2-staff engraving)
  <<
    { \voiceOne r4 <fs'' cs''' fs'''>4\pp( <cs'' gs'' cs'''>2) }
    \new Voice { \voiceTwo r4 <as cs' fs' as'>4( <gs cs' d' gs'>2) }
    \new Voice { \voiceThree s2 \once \override Rest.staff-position = #-5 r8 <b e'>4( <gs cs'>8\laissezVibrer) }
  >> \oneVoice |
  % m. 13
  <<
    { \voiceOne r4 <fs'' cs''' fs'''>4( <cs'' gs'' cs'''>2) }
    \new Voice { \voiceTwo r4 <as cs' fs' as'>4( <gs cs' d' gs'>2) }
    \new Voice { \voiceThree s2 \once \override Rest.staff-position = #-5 r8 <b e'>4( <gs cs'>8\laissezVibrer) }
  >> \oneVoice |

  % --- Page 45, System 3 (mm. 14-16) ---
  % m. 14 (6/4; b5 top A#5 carries from b4 #)
  <<
    { \voiceOne r4 <fs'' cs''' fs'''>4( <cs'' gs'' cs'''>4 <ds'' as'' ds'''>4 <gs' ds'' as''>2\laissezVibrer) }
    \new Voice { \voiceTwo r4 <as cs' fs' as'>4( <gs cs' d' gs'>4) r4 r2 }
  >> \oneVoice |
  % m. 15 (3/4; Demets prints decrescendo hairpin \> under RH)
  r4 <ds'' as'' ds'''>4(\> <gs' ds'' as''>4\!) |
  % m. 16 (5/4, key c major)
  <<
    { \voiceOne <c'' g'' c'''>2.( <c'' g'' a'' c'''>4)\laissezVibrer r4 }
    \new Voice { \voiceTwo r8\mf <bf bf'>4-> <bf bf'>4-> <bf bf'>8->~ <bf bf'>8 r8 r4 }
  >> \oneVoice |

  % --- Page 45, System 4 (mm. 17-20) ---
  % m. 17 (5/4)
  <<
    { \voiceOne <c'' g'' c'''>2.( <c'' g'' a'' c'''>4)\laissezVibrer r4 }
    \new Voice { \voiceTwo r8\p <bf bf'>4-> <bf bf'>4-> <bf bf'>8->~ <bf bf'>8 r8 r4 }
  >> \oneVoice |
  % m. 18 (4/4)
  <<
    { \voiceOne <c' g' c''>1 }
    \new Voice { \voiceTwo r4\pp <bf bf'>4-> <bf bf'>4-> <bf bf'>4-> }
  >> \oneVoice |
  % m. 19 (4/4)
  r1 |
  % m. 20 (5/4, key df major)
  r8 <gf' af'>4-.->\> <gf' af'>4-. <gf' af'>8-.~ <gf' af'>8\! r8 r4 |

  % --- Page 46, System 1 (mm. 21-23) ---
  % m. 21 (5/4; b5-5.5 m.d. treble pickup from Demets middle staff)
  <<
    { \voiceOne r8 <gf' af'>4-.\> <gf' af'>4-. <gf' af'>8-.~ <gf' af'>8\! r8 r4 }
    \new Voice { \voiceTwo s1 <af af'>8^\markup { \italic "m.d." }( <bf bf'>8) }
  >> \oneVoice |
  % m. 22 (5/4)
  r8 <gf' af'>4-.\> <gf' af'>4-. <gf' af'>8-.~ <gf' af'>8\! r8 r4 |
  % m. 23 (5/4; b5 <c'' c'''> <df'' df'''> p express.)
  r8 <gf' af'>4-.\< <gf'' af''>4-. <gf' af'>8-.\laissezVibrer\! r4
  <c'' c'''>8(^\markup { \dynamic p \italic "express." } <df'' df'''>8) |

  % --- Page 46, System 2 (mm. 24-25) ---
  % m. 24 (5/4, p calme; all 5 inner triplets alternate <bf ef' af'> <c' f' bf'>)
  <<
    {
      \voiceOne
      <f'' c''' f'''>4(^\markup { \dynamic p \italic "calme" }
      <ef'' ef'''>8 <df'' df'''> <c'' f'' c'''> <bf' f'' bf''>
      <c'' f'' c'''>4~\<
      \undo \omit TupletNumber
      \tuplet 3/2 { <c'' f'' c'''>8 <df'' df'''> <ef'' ef'''> } \!)
      \omit TupletNumber
    }
    \new Voice {
      \voiceTwo
      \undo \omit TupletNumber
      \tuplet 3/2 { r8 <bf ef' af'>8( <c' f' bf'>8\laissezVibrer) }
      \omit TupletNumber \omit TupletBracket
      \bellTriplet \bellTriplet \bellTriplet \bellTriplet
    }
    \new Voice { \voiceThree df'4 s1 }
  >> \oneVoice |
  % m. 25 (5/4)
  <<
    {
      \voiceOne
      <f'' c''' f'''>8( <ef'' ef'''> <df'' df'''> <ef'' ef'''>
      <c'' c'''>4 <bf' bf''>4 <af' af''>8 <bf' bf''>)
    }
    \new Voice {
      \voiceTwo
      \omit TupletNumber \omit TupletBracket
      \bellTriplet \bellTriplet \bellTriplet \bellTriplet \bellTriplet
    }
  >> \oneVoice |

  % --- Page 46, System 3 (mm. 26-28) ---
  % m. 26 (5/4)
  <<
    {
      \voiceOne
      <ef'' ef'''>8( <c'' f'' c'''>8 <f' bf' f''>2\<
      <ef' af' ef''>4 <af' df'' af''>4\!)
    }
    \new Voice {
      \voiceTwo
      \omit TupletNumber \omit TupletBracket
      \bellTriplet \bellTriplet \bellTriplet \bellTriplet \bellTriplet
    }
  >> \oneVoice |
  % m. 27 (5/4)
  <<
    {
      \voiceOne
      <f' bf' f''>2.( c''4.\mf\> <c' c''>8\!)
    }
    \new Voice {
      \voiceTwo
      \omit TupletNumber \omit TupletBracket
      \tuplet 3/2 { r8\mdCue <bf ef' af'>8( <c' f' bf'>8\laissezVibrer) }
      \bellTriplet \bellTriplet \bellTriplet \bellTriplet
    }
  >> \oneVoice |
  % m. 28 (4/4, mp)
  <<
    { \voiceOne c''4\mp( bf'4~ bf'8 bf' c'' df'') }
    \new Voice { \voiceTwo r8 <ef' af'>8( <f' bf'>4) r8 <ef' af'>8( <f' bf'>4) }
  >> \oneVoice |

  % --- Page 46, System 4 (mm. 29-31) ---
  % m. 29 (4/4)
  <<
    { \voiceOne c''4( bf'4~\< bf'8 bf' c'' df''\!) }
    \new Voice { \voiceTwo r8 <ef' af'>8( <f' bf'>4) r8 <ef' af'>8( <f' bf'>4) }
  >> \oneVoice |
  % m. 30 (4/4)
  <<
    { \voiceOne df''8( ef'' bf'4~\> bf'8 d'' bf' af'\!) }
    \new Voice { \voiceTwo r8 <ef' af'>8( <f' bf'>4) r8 <ef' af'>8( <f' bf'>4) }
  >> \oneVoice |
  % m. 31 (6/4; Demets middle-staff inner voice r8 af'8~ af'4 x3 placed in LH \voiceOne)
  <<
    { \voiceOne <g d' a'>1~-> <g d' a'>4. <a a'>8 }
    \new Voice { \voiceTwo <c' e'>4 <c' e'>4 <c' e'>4 <c' e'>4 <c' e'>4 <c' e'>4 }
  >> \oneVoice |

  % --- Page 47, System 1 (mm. 32-33) ---
  % m. 32 (5/4; Demets top staff in bass clef)
  \clef bass
  <<
    {
      \voiceOne
      <f f'>2 s4 <f c' f'>8 <df c'>8 <ef c' ef'>8 <g c' g'>8~
    }
    \new Voice {
      \voiceTwo
      r8 <bf ef'!>8~ <bf ef'>4 r8 <bf ef'>8~ <bf ef'>8 r8 r4
    }
  >> \oneVoice |
  % m. 33 (5/4 — fixed r4 -> r8 for exact 5/4!)
  <<
    {
      \voiceOne
      <g c' g'>8( <bf ef' af'>8 <c' ef' f'>8 <bf ef' g'>4~ <bf ef' g'>8 <f c' f'>8 <g c' g'>8) r8
    }
    \new Voice {
      \voiceTwo
      r4 <bf ef'>8 r8 r8 <bf ef'>8 <bf>4. r8
    }
  >> \oneVoice |

  % --- Page 47, System 2 (mm. 34-36) ---
  % m. 34 (6/4; single c' pedal + restored natural-chord v2)
  <<
    { \voiceOne c'1.~-> }
    \new Voice { \voiceTwo r8 <e g>8( <f a>4) r8 <e g>8( <f a>4) r8 <e g>8( <f a>4) }
  >> \oneVoice |
  % m. 35 (6/4)
  <<
    { \voiceOne c'1.~ }
    \new Voice { \voiceTwo r8 <e g>8( <f a>4) r8 <e g>8( <f a>4) r8 <e g>8( <f a>4) }
  >> \oneVoice |
  % m. 36 (4/4; decrescendo hairpin \>)
  <<
    { \voiceOne c'4. c'8->~\> c'4. c'8\!~ }
    \new Voice { \voiceTwo r8 <e g>8( <f a>4) r8 <e g>8( <f a>4) }
  >> \oneVoice |

  % --- Page 47, System 3 (mm. 37-40) ---
  % m. 37 (5/4; b1-2 bass clef, b3-5 treble clef)
  <c' df'!>2\mf r8 \clef treble <ef' ef''>4-_\pp( <ef' ef''>8-_~ <ef' ef''>8) r8 |
  % m. 38 (4/4)
  r2 r8 <bf c' ef' af'>8( <c' f' bf'>4) |
  % m. 39 (4/4)
  r2 r8 <bf c' ef' af'>8( <c' f' bf'>4) |
  % m. 40 (4/4)
  r4 r8 <bf c' ef' af'>4( <c' f' bf'>8\laissezVibrer) r4 |

  % --- Page 47, System 4 (mm. 41-43) ---
  % m. 41 (4/4)
  r4 r8 <af c' f'>4\pp( <af c' f'>8) r4\fermata |
  % m. 42 (4/4, key b major = 5♯, très calme)
  <<
    { \voiceOne r4 <b' gs'' cs'''>4\pp( <gs' cs'' fs''>2) }
    \new Voice { \voiceTwo r2 r4 r8\ppp <cs' gs'>8~ }
  >> \oneVoice |
  % m. 43 (4/4)
  <<
    { \voiceOne r4 <b' gs'' cs'''>4( <gs' cs'' fs''>2) }
    \new Voice { \voiceTwo <cs' gs'>8( <ds' as'>8\laissezVibrer) r4 r4 r8 <cs' gs'>8~ }
  >> \oneVoice |

  % --- Page 48, System 1 (mm. 44-46) ---
  % m. 44 (6/4, key e major = 4♯)
  <<
    { \voiceOne r4 <ds'' a'' ds'''>4( <gs' ds'' gs''>4 <as' es'' as''>4 <e' b' e''>2) }
    \new Voice { \voiceTwo <cs' gs'>16( <ds' as'>8.) r4 s1 }
  >> \oneVoice |
  % m. 45 (6/4)
  <<
    { \voiceOne r4 <as' es'' as''>4( <es' b' e''>4 <fs' cs'' fs''>4 <cs' gs' cs''>2) }
    \new Voice { \voiceTwo s1 r8\mf <c' f'>4-> <gs cs'>8->~ }
  >> \oneVoice |
  % m. 46 (4/4)
  <<
    { \voiceOne r4 <e' b' fs''>4( <cs' gs' b' ds''>2) }
    \new Voice { \voiceTwo <gs cs'>8\laissezVibrer r8 r4 r8 <c' f'>4->\p <gs cs'>8->~ }
  >> \oneVoice |

  % --- Page 48, System 2 (mm. 47-49) ---
  % m. 47 (4/4)
  <<
    { \voiceOne r4 <cs' gs' b' ds''>2.\laissezVibrer }
    \new Voice { \voiceTwo <gs cs'>8\laissezVibrer r8 r4 r8 <c' f'>4->\pp <gs cs'>8\laissezVibrer }
  >> \oneVoice |
  % m. 48 (4/4)
  r1 |
  % m. 49 (4/4, pp shimmer return)
  \shimmerA |

  % --- Page 48, System 3 (mm. 50-51) ---
  % m. 50 (4/4)
  \tuplet 6/4 4 {
    gs'16(\pp <cs'' gs''> <b' e''> <cs'' gs''> gs' <cs'' gs''>
    <b' e''> <cs'' gs''> gs' <cs'' gs''> <b' e''> <cs'' gs''>)
  } r2 |
  % m. 51 (4/4 — starts with 16th rest inside first sextuplet)
  \tuplet 6/4 4 {
    r16 <cs'' gs''> <b' e''> <cs'' gs''> gs' <cs'' gs''>
    <b' e''> <cs'' gs''> gs' <cs'' gs''> <b' e''> <cs'' gs''>
    gs' <cs'' gs''> <b' e''> <cs'' gs''> gs' <cs'' gs''>
    <b' e''> <cs'' gs''> gs' <cs'' gs''> <b' e''> <cs'' gs''>
  } |

  % --- Page 48, System 4 (mm. 52-54) ---
  % m. 52 (4/4) — sync spacer grace with LH rolled bell chord
  \grace { s16*3 }
  r4
  \tuplet 6/4 4 {
    gs'16( <cs'' gs''> <b' e''> <cs'' gs''> gs' r16)
  } r2 |
  % m. 53 (4/4)
  r1 |
  % m. 54 (4/4 — whole-bar rest with fermata)
  r1\fermata |
}

leftHand = \absolute {
  \clef treble
  % --- Page 44, System 1 (mm. 1-3) ---
  % m. 1
  <gs' gs''>2\pp r8 <gs' gs''>8~ <gs' gs''>4\laissezVibrer |
  % m. 2
  r4 <gs' gs''>2 r4 |
  % m. 3
  <gs' gs''>4( <gs'' gs'''>4\laissezVibrer) r8 <gs' gs''>8( <gs'' gs'''>4\laissezVibrer) |

  % --- Page 44, System 2 (mm. 4-5) ---
  % m. 4 (fixed <gs cs'>4 r2)
  <<
    { \voiceOne r2 \clef treble <gs' gs''>4( <gs'' gs'''>4\laissezVibrer) }
    \new Voice { \voiceTwo r8\p \clef bass <b e'>8(^\markup { \italic "un peu marqué" } <gs cs'>4\laissezVibrer) r2 }
  >> \oneVoice |
  % m. 5
  <<
    { \voiceOne r2 \clef treble <gs' gs''>4 r8 <gs'' gs'''>8\laissezVibrer }
    \new Voice { \voiceTwo r4 \clef bass <b e'>8( <gs cs'>8)~ <gs cs'>4 r4 }
  >> \oneVoice |

  % --- Page 44, System 3 (mm. 6-7) ---
  % m. 6 (bass clef kept clean throughout bar; es' = E#4)
  \clef bass
  <<
    { \voiceOne r8 <b e'>8( <gs cs'>4\laissezVibrer) es'4^\markup { \dynamic mf }-> es'4-> }
    \new Voice { \voiceTwo r4 r8 g,,8\p~ g,,2\laissezVibrer }
  >> \oneVoice |
  % m. 7 (fixed exact beat placement: es'4 b1, <gs' gs''>4. b1.5, <gs'' gs'''>4 b3, r4 b4)
  \clef treble
  <<
    { \voiceOne r8 <gs' gs''>4.\laissezVibrer <gs'' gs'''>4\laissezVibrer r4 }
    \new Voice { \voiceTwo es'4-> r4 r2 }
  >> \oneVoice |

  % --- Page 45, System 1 (mm. 8-9) ---
  % m. 8 (fixed tie across barline on <gs' gs''>8~)
  \clef bass
  <<
    { \voiceOne r2 r4 r8 \clef treble <gs' gs''>8~ }
    \new Voice { \voiceTwo r4 r8 g,,8->~ g,,2\laissezVibrer }
    \new Voice { \voiceThree r8 <b e'>8( <gs cs'>4\laissezVibrer) es'4-> es'4-> }
  >> \oneVoice |
  % m. 9 (fixed octave + es'8-> with no hairpin)
  <<
    { \voiceOne <gs' gs''>8 <gs'' gs'''>4.\laissezVibrer r2 }
    \new Voice { \voiceTwo es'8->\laissezVibrer r8 r4 r2 }
  >> \oneVoice |

  % --- Page 45, System 2 (mm. 10-13) ---
  % m. 10 (fixed g,,1 whole note + es'8->~ tied into m. 11)
  \clef bass
  <<
    { \voiceOne r4 r8 es'4-> es'4-> es'8->~ }
    \new Voice { \voiceTwo g,,1\laissezVibrer }
    \new Voice { \voiceThree s8 <b e'>8( <gs cs'>4\laissezVibrer) s2 }
  >> \oneVoice |
  % m. 11 (tied es'8 + B♮1 fermata)
  <<
    { \voiceOne es'8 r8 r4 r2 }
    \new Voice { \voiceTwo r4 b,,2.\fermata }
  >> \oneVoice |
  % m. 12 (très calme; mid chords moved to RH treble clef; fixed F#1-F#2 -> E1-E2)
  <fs,, fs,>2.( <e,, e,>4) |
  % m. 13
  <fs,, fs,>2.( <e,, e,>4) |

  % --- Page 45, System 3 (mm. 14-16) ---
  % m. 14 (6/4; b2-3 mid chords moved to RH treble clef)
  <<
    { \voiceOne r2 r4 <fss as ds' fss'>4( <es b cs' es'>2\laissezVibrer) }
    \new Voice { \voiceTwo <fs,, fs,>2. r4 r4 <e,, e,>4 }
  >> \oneVoice |
  % m. 15 (3/4)
  <<
    { \voiceOne r4 <fss as ds' fss'>4( <es b cs' es'>4) }
    \new Voice { \voiceTwo <e,, e,>2. }
  >> \oneVoice |
  % m. 16 (5/4, key c major, 8vb C1!)
  <<
    { \voiceOne <d f c' e'>2.( <d f g c' e'>4)\laissezVibrer r4 }
    \new Voice { \voiceTwo r4 \ottava #-1 c,2->( c,4\laissezVibrer) r4 \ottava #0 }
  >> \oneVoice |

  % --- Page 45, System 4 (mm. 17-20) ---
  % m. 17 (5/4)
  <<
    { \voiceOne <d f c' e'>2.( <d f g c' e'>4)\laissezVibrer r4 }
    \new Voice { \voiceTwo r4 \ottava #-1 c,2->( c,4\laissezVibrer) r4 \ottava #0 }
  >> \oneVoice |
  % m. 18 (4/4; crescendo hairpin \< into m. 19 <b,, b,>1>)
  <<
    { \voiceOne <e g c'>1 }
    \new Voice { \voiceTwo r2 r8\< b,,8->~ b,,4~\! }
  >> \oneVoice |
  % m. 19 (4/4; largement chanté m.d., > on <b,, b,>1)
  <<
    { \voiceOne r2^\markup { \italic "largement chanté" } \mf c'4.^\markup { \italic "m.d." }( <c c'>8) }
    \new Voice { \voiceTwo <b,, b,>1-> }
  >> \oneVoice |
  % m. 20 (5/4, df major; fixed <af,, ef,> bass fifth)
  <<
    { \voiceOne <bf, ef af c'>4->\>( <df df'>2 <df df'>8 <f f'>4\< <gf gf'>8\!) }
    \new Voice { \voiceTwo r8 <gf af>4-.\> <gf af>4-. <gf af>8-.~ <gf af>8\! r8 r4 }
    \new Voice { \voiceFour <af,, ef,>1~ <af,, ef,>4 }
  >> \oneVoice |

  % --- Page 46, System 1 (mm. 21-23) ---
  % m. 21 (5/4; fixed b4.5 <f f'>8, b5-5.5 m.d. placed in RH)
  <<
    { \voiceOne <c f af c'>4->\>( <df df'>2 <df df'>8 <f f'>8\!) r4 }
    \new Voice { \voiceTwo r8 <gf af>4-.\> <gf af>4-. <gf af>8-.~ <gf af>8\! r8 r4 }
    \new Voice { \voiceFour <af,, ef,>1~ <af,, ef,>4 }
  >> \oneVoice |
  % m. 22 (5/4; fixed <ef, ef>4 and <gf, gf>8)
  <<
    { \voiceOne <ef, ef>4( <af, af>2-> <af, af>4.\< <gf, gf>8\!) }
    \new Voice { \voiceTwo r8 <gf af>4-.\> <gf af>4-. <gf af>8-.~ <gf af>8\! r8 r4 }
    \new Voice { \voiceFour <af,, ef,>1~ <af,, ef,>4 }
  >> \oneVoice |
  % m. 23 (5/4; restored dropped shimmer voice + <gf, df>8~ pickup into m. 24)
  <<
    { \voiceOne <af, af>4->\p( <ef, ef>2) r4 ef,8(^\markup { \italic "m.g." } f,8) }
    \new Voice { \voiceTwo r8 <gf af>4-.\< <gf' af'>4-. <gf af>8-.\laissezVibrer\! r8 r4 }
    \new Voice { \voiceFour <f,, f,>1 r8 <gf, df>8~ }
  >> \oneVoice |

  % --- Page 46, System 2 (mm. 24-25) ---
  % m. 24 (5/4; fixed <gf, df> bass fifth)
  <gf, df>2( <ef, bf,>4 <gf, df>2) |
  % m. 25 (5/4)
  <gf, df>2.( <gf, df>2) |

  % --- Page 46, System 3 (mm. 26-28) ---
  % m. 26 (5/4; fixed <ef, bf,> + bf,)
  <ef, bf,>2. bf,2 |
  % m. 27 (5/4)
  <<
    { \voiceOne r4 bf,4(-_ ef4-_ bf4-_) r4 }
    \new Voice { \voiceTwo <ef, bf,>2.~ <ef, bf,>2 }
  >> \oneVoice |
  % m. 28 (4/4; rolled <f, c ef>1\arpeggio)
  <<
    { \voiceOne <af c'>4( <a c'>4 <a c'>4 <bf c'>4) }
    \new Voice { \voiceTwo <f, c ef>1\arpeggio }
  >> \oneVoice |

  % --- Page 46, System 4 (mm. 29-31) ---
  % m. 29 (4/4)
  <<
    { \voiceOne <af c'>4( <a c'>4 <a c'>4 <bf c'>4) }
    \new Voice { \voiceTwo <f, c ef>1\arpeggio }
  >> \oneVoice |
  % m. 30 (4/4)
  <<
    { \voiceOne <af c'>4( <a c'>4 <a c'>4 <bf c'>4) }
    \new Voice { \voiceTwo <f, c ef>1\arpeggio }
  >> \oneVoice |
  % m. 31 (6/4; fixed <c, g, e>1. naturals + inner r8 af'8~ af'4 x3)
  <<
    { \voiceOne r8 af'8~ af'4 r8 af'8~ af'4 r8 af'8~ af'4 }
    \new Voice { \voiceTwo <c, g, e>1. }
  >> \oneVoice |

  % --- Page 47, System 1 (mm. 32-33) ---
  % m. 32 (5/4; inner af' placed here, bass <c, f,> and <af, gf>2.>)
  <<
    { \voiceOne s2 <af, gf>2.-> }
    \new Voice { \voiceTwo <c, f,>1~ <c, f,>4 }
    \new Voice { \voiceThree r8 af'8~ af'4 r8 af'8~ af'4 af'8~ }
  >> \oneVoice |
  % m. 33 (5/4; tie across barline into m. 34; s2 avoids rest collision with af'8)
  <<
    { \voiceOne s2 <af, gf>2.-> }
    \new Voice { \voiceTwo <c, f,>1 <c, f,>4 }
    \new Voice { \voiceThree af'8 af'8 af'4 r8 af'8~ af'4. r8 }
  >> \oneVoice |

  % --- Page 47, System 2 (mm. 34-36) ---
  % m. 34 (6/4; fixed <f, c> bass + <ef' ef''>4-_ pp)
  <<
    { \voiceOne r2 \clef treble <ef' ef''>4-_\pp( <ef' ef''>4-_ <ef' ef''>4-_) r4 }
    \new Voice { \voiceTwo \clef bass <f, c>1. }
  >> \oneVoice |
  % m. 35 (6/4)
  <<
    { \voiceOne r2 \clef treble <ef' ef''>4-_( <ef' ef''>4-_ <ef' ef''>4-_) r4 }
    \new Voice { \voiceTwo \clef bass <f, c>1. }
  >> \oneVoice |
  % m. 36 (4/4)
  \clef bass <f, c>1 |

  % --- Page 47, System 3 (mm. 37-40) ---
  % m. 37 (5/4; fixed <f, c> bass)
  <<
    { \voiceOne r8\p <af ef' af'>8( <bf f' bf'>4) r4 c4 c4 }
    \new Voice { \voiceTwo <f, c>2.~ <f, c>2 }
  >> \oneVoice |
  % m. 38 (4/4; fixed r4 <gf bf>2. inner voice)
  <<
    { \voiceOne r4 <gf bf>2. }
    \new Voice { \voiceTwo gf2->( ef4 f4) }
    \new Voice { \voiceFour r4 <ef, df>2. }
  >> \oneVoice |
  % m. 39 (4/4)
  <<
    { \voiceOne r4 <gf bf>2. }
    \new Voice { \voiceTwo gf2->( ef4 f4) }
    \new Voice { \voiceFour r4 <ef, df>2. }
  >> \oneVoice |
  % m. 40 (4/4; restored r4 <gf bf>2.)
  <<
    { \voiceOne r4 <gf bf>2. }
    \new Voice { \voiceTwo df'1\p-> }
    \new Voice { \voiceFour r4 <gf,, df, af,>2. }
  >> \oneVoice |

  % --- Page 47, System 4 (mm. 41-43) ---
  % m. 41 (4/4)
  <<
    { \voiceOne <df df'>1 }
    \new Voice { \voiceTwo s2.\> s4\! }
  >> \oneVoice |
  % m. 42 (4/4, key b major = 5♯; exact P4 transposition of mm. 12-13)
  <<
    { \voiceOne r4 <cs es gs b es'>4( <cs g b es'>2) }
    \new Voice { \voiceTwo <cs,, cs,>2.( <b,,, b,,>4) }
  >> \oneVoice |
  % m. 43 (4/4)
  <<
    { \voiceOne r4 <cs es gs b es'>4( <cs g b es'>2) }
    \new Voice { \voiceTwo <cs,, cs,>2.( <b,,, b,,>4) }
  >> \oneVoice |

  % --- Page 48, System 1 (mm. 44-46) ---
  % m. 44 (6/4, key e major = 4♯)
  <<
    {
      \voiceOne
      r4 <es gs cs' es'>4( <cs g a cs'>4 <css es gs b css'>4 <bs, e fs gs>2)
    }
    \new Voice {
      \voiceTwo
      <cs,, cs,>1 r4 <fs,, fs,>4
    }
  >> \oneVoice |
  % m. 45 (6/4)
  <<
    {
      \voiceOne
      r4 <css es gs as css'>4( <cs fs gs as>4 <cs es gs as>4 <fs, c e gs>2)
    }
    \new Voice {
      \voiceTwo
      <gs,, gs,>1 r4 <ds,, ds,>4
    }
  >> \oneVoice |
  % m. 46 (4/4)
  <<
    {
      \voiceOne
      r4 <as, cs fs as>4( <fs, c e gs>2)
    }
    \new Voice {
      \voiceTwo
      <fs,, fs,>2. <e,, e,>4~
    }
  >> \oneVoice |

  % --- Page 48, System 2 (mm. 47-49) ---
  % m. 47 (4/4)
  <<
    { \voiceOne r4 <fs, c e gs>2.\laissezVibrer }
    \new Voice { \voiceTwo <e,, e,>1 }
  >> \oneVoice |
  % m. 48 (4/4; single e,,2.> tied into m. 49)
  r4 e,,2.->~ |
  % m. 49 (4/4; keep bass in outer voice so m. 48 e,,2.->~ tie lands cleanly)
  <<
    { \voiceTwo \clef bass <e,, e,>1\pp }
    \new Voice { \voiceOne r4 r8 \clef treble <gs' gs''>4 <gs'' gs'''>8\laissezVibrer r4 }
  >> \oneVoice |

  % --- Page 48, System 3 (mm. 50-51) ---
  % m. 50 (4/4; half note bell + > accent + m.d.)
  <<
    { \voiceOne r8\pp \clef treble <b e'>8( <gs cs'>4) r2 }
    \new Voice {
      \voiceTwo
      r2 \clef bass
      \grace { gs,,16( cs, fs, } <gs,, cs, fs, b, e>2\mf->\laissezVibrer^\markup { \italic "m.d." })
    }
  >> \oneVoice |
  % m. 51 (4/4)
  \clef treble <gs' gs''>4( <gs'' gs'''>4\laissezVibrer) r8 <b e'>8( <gs cs'>4) |

  % --- Page 48, System 4 (mm. 52-54) ---
  % m. 52 (4/4; half note bell + > accent)
  <<
    { \voiceOne r2 r8\ppp \clef treble <b e'>8( <gs cs'>4) }
    \new Voice {
      \voiceTwo
      \clef bass
      \grace { gs,,16( cs, fs, } <gs,, cs, fs, b, e>2\mp->\laissezVibrer) r2
    }
  >> \oneVoice |
  % m. 53 (4/4 — p bell + pp bell with > accents)
  \clef bass
  \grace { gs,,16( cs, fs, } <gs,, cs, fs, b, e>2\p->)
  \grace { gs,,16( cs, fs, } <gs,, cs, fs, b, e>2\pp->\laissezVibrer) |
  % m. 54 (4/4 — whole-bar rest with fermata)
  r1\fermata |
}

\score {
  \new PianoStaff <<
    \new Staff = "up" {
      \set Staff.midiInstrument = #"acoustic grand"
      << \global \rightHand >>
    }
    \new Staff = "down" {
      \set Staff.midiInstrument = #"acoustic grand"
      << \global \leftHand >>
    }
  >>
  \layout { }
  \midi { \tempo 4 = 50 }
}
