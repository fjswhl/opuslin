\version "2.26.0"

ffz = #(make-dynamic-script "ffz")

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 39"
  subtitle = "Exercise in Thirds"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key g \major
  \time 3/4
  \tempo "Allegro vivace." 2. = 66

  % Page 18, System 3 (m. 1-4)
  \tuplet 3/2 { d'8\p_\markup { \italic "leggiero non legato." } <fis' ais'>8 <g' b'>8 } \tuplet 3/2 { d'8 <gis' b'>8 <a'! c''>8 } \tuplet 3/2 { d'8 <ais' cis''>8 <b' d''>8 } | % m.1
  \omit TupletNumber
  \omit TupletBracket
  \tuplet 3/2 { d'8 <gis' b'>8 <a'! c''>8 } \tuplet 3/2 { d'8 <fis' ais'>8 <g'! b'>8 } \tuplet 3/2 { d'8 <eis' gis'>8 <fis' a'!>8 } | % m.2
  \tuplet 3/2 { d'8 <fis' ais'>8 <g' b'>8 } \tuplet 3/2 { d'8 <gis' b'>8 <a'! c''>8 } \tuplet 3/2 { d'8 <ais' cis''>8 <b' d''>8 } | % m.3
  \tuplet 3/2 { d'8 <gis' b'>8 <a'! c''>8 } \tuplet 3/2 { d'8 <fis' ais'>8 <g'! b'>8 } \tuplet 3/2 { d'8 <eis' gis'>8 <fis' a'!>8 } | % m.4

  % System 4 (m. 5-8)
  \tuplet 3/2 { d'8 <fis' ais'>8 <g' b'>8 } \tuplet 3/2 { d'8 <gis' b'>8 <a'! c''>8 } \tuplet 3/2 { d'8 <ais' cis''>8 <b' d''>8 } | % m.5
  \tuplet 3/2 { e'8_\markup { \italic "cresc." } <b' dis''>8 <c'' e''>8 } \tuplet 3/2 { e'8 <gis' b'>8 <a' c''>8 } \tuplet 3/2 { e'8 <fis' ais'>8 <g'! b'>8 } | % m.6
  \tuplet 3/2 { d'8\< <fis' ais'>8 <g' b'>8 } \tuplet 3/2 { d''8 <fis'' ais''>8 <g'' b''>8 } \ottava #1 \tuplet 3/2 { d'''8 <fis''' ais'''>8 <g''' b'''>8\! } | % m.7
  \tuplet 3/2 { <a''' c''''>8\f_\markup { \italic "dimin." } d'''8 b''8 } \ottava #0 \tuplet 3/2 { <a'' c'''>8 d''8 b'8 } \tuplet 3/2 { <a' c''>8 fis'8 d'8 } | % m.8

  % System 5 (m. 9-12)
  \tuplet 3/2 { <g' b'>8\p d'8 <fis' ais'>8 } \tuplet 3/2 { <g' b'>8 d'8 <a'! c''>8\< } \tuplet 3/2 { <ais' cis''>8 d'8 <b' d''>8\! } | % m.9
  \tuplet 3/2 { <c''! e''>8\> d'8 <b' d''>8\! } \tuplet 3/2 { <a' c''>8 d'8 <gis' b'>8 } \tuplet 3/2 { <a' c''>8 d'8 <fis' a'>8 } | % m.10
  \tuplet 3/2 { <g'! b'>8 d'8 <fis' ais'>8 } \tuplet 3/2 { <g' b'>8 d'8 <a'! c''>8 } \tuplet 3/2 { <ais' cis''>8\< d'8 <b' d''>8\! } | % m.11
  \tuplet 3/2 { <c''! e''>8\> d'8 <b' d''>8\! } \tuplet 3/2 { <a' c''>8 d'8 <gis' b'>8 } \tuplet 3/2 { <a' c''>8 d'8 <fis' a'>8( } | % m.12

  % System 6 (m. 13-16)
  \tuplet 3/2 { <g' b'>8)_\markup { \italic "cresc." } <a' c''>8 <ais' cis''>8 } \tuplet 3/2 { <b' d''>8 <c''! ees''>8 <cis'' e''!>8 } \tuplet 3/2 { <d'' f''!>8 <dis'' fis''>8 <e'' g''>8 } | % m.13
  \tuplet 3/2 { <eis'' gis''>8\sf <fis'' a''>8 <g''! bes''>8 } \tuplet 3/2 { <gis'' b''!>8 <a'' c'''>8 <ais'' cis'''>8 } \tuplet 3/2 { <b'' d'''>8 <c'''! ees'''>8 <cis''' e'''!>8 } | % m.14
  \ottava #1
  \tuplet 3/2 { <d''' f'''!>8\f <dis''' fis'''>8 <e''' g'''>8 } \tuplet 3/2 { <eis''' gis'''>8 <fis''' a'''>8 <g'''! bes'''>8 } \tuplet 3/2 { <gis''' b'''!>8 <a''' c''''>8 <fis''' d''''>8 } | % m.15
  \tuplet 3/2 { <g''' b'''>8\sf d'''8 <fis''' a'''>8 } \tuplet 3/2 { <g''' b'''>8 d'''8 <g'' b''>8 } <d'' g''>8 r8 | % m.16

  % Page 19, System 1 (m. 17-20)
  \tuplet 3/2 { <fis''' a'''>8\p a''8 <eis''' gis'''>8 } \tuplet 3/2 { <fis''' a'''>8 a''8 <eis'' gis''>8 } \ottava #0 \tuplet 3/2 { <fis'' a''>8 a'8 <d'' fis''>8 } | % m.17
  \tuplet 3/2 { <e''! g''!>8 a'8 <dis'' fis''>8 } \tuplet 3/2 { <e'' g''>8 a'8 <dis' fis'>8 } \tuplet 3/2 { <e' g'>8 a8 <cis' e'>8 } | % m.18
  \tuplet 3/2 { <cis' e'>8 a8 <dis' fis'>8 } \tuplet 3/2 { <e' g'>8 a'8 <cis'' e''>8 } \tuplet 3/2 { <d'' fis''>8 a''8 <e''' g'''>8 } | % m.19
  \tuplet 3/2 { <d'''! fis'''>8 a''8 <cis''' eis'''>8 } \tuplet 3/2 { <d''' fis'''>8 a''8 <cis'' eis''>8 } \tuplet 3/2 { <d'' fis''>8 a'8 <cis' eis'>8 } | % m.20

  % System 2 (m. 21-24)
  \tuplet 3/2 { <d' fis'>8_\markup { \italic "dolce." } <e' g'>8 <eis' gis'>8 } \tuplet 3/2 { <fis' a'>8 <d' fis'>8 <fis' a'>8 } \tuplet 3/2 { <g'! b'>8 <a' cis''>8 <g' b'>8 } | % m.21
  \tuplet 3/2 { <fis' a'>8 <g' b'>8 <a' cis''>8 } \tuplet 3/2 { <b' d''>8 <cis'' e''>8 <d'' fis''>8 } \tuplet 3/2 { <e'' g''>8_\markup { \italic "cresc." } <fis'' a''>8 <e'' g''>8 } | % m.22
  \tuplet 3/2 { <d'' fis''>8 <e'' g''>8 <eis'' gis''>8 } \tuplet 3/2 { <fis'' a''>8 <d'' fis''>8 <fis'' a''>8 } \tuplet 3/2 { <g''! b''>8 <a'' cis'''>8 <g'' b''>8 } | % m.23
  \tuplet 3/2 { <fis'' a''>8 <g'' b''>8 <a'' cis'''>8 } \tuplet 3/2 { <b'' d'''>8 <cis''' e'''>8 <d''' fis'''>8 } \ottava #1 \tuplet 3/2 { <e''' g'''>8 <fis''' a'''>8 <e''' g'''>8 } | % m.24

  % System 3 (m. 25-27)
  \tuplet 3/2 { <d''' fis'''>8\f <e''' g'''>8 <fis''' a'''>8 } \tuplet 3/2 { <b''' d''''>8(\sf <ais''' cis''''>8 <a'''! c''''!>8 } \tuplet 3/2 { <gis''' b'''>8 <g'''! bes'''>8 <fis''' a'''>8 } | % m.25
  \tuplet 3/2 { <eis''' gis'''>8 <e'''! g'''!>8 <dis''' fis'''>8 } \tuplet 3/2 { <d'''! f'''!>8 <cis''' e'''>8 <c'''! ees'''>8 } \tuplet 3/2 { <b'' d'''>8 <ais'' cis'''>8 <a''! c'''!>8 } | % m.26
  \tuplet 3/2 { <gis'' b''>8 <g''! bes''>8 <fis'' a''>8 } \tuplet 3/2 { <eis'' gis''>8 <e''! g''!>8 <dis'' fis''>8 } \ottava #0 \tuplet 3/2 { <d''! f''!>8_\markup { \italic "dimin." } <cis'' e''>8 <c''! ees''>8) } | % m.27

  % System 4 (m. 28-31)
  \tuplet 3/2 { <b' d''>8( <ais' cis''>8 <a'! c''!>8 } \tuplet 3/2 { <gis' b'>8 <g'! bes'>8 <fis' a'>8 } \tuplet 3/2 { <eis' gis'>8 <e'! g'!>8 <dis' fis'>8) } | % m.28
  \tuplet 3/2 { <e' g'>8(\p a8 <dis' fis'>8 } \tuplet 3/2 { <e' g'>8 a8 <gis' b'>8 } \tuplet 3/2 { <a' c''>8 a8 <e' g'!>8) } | % m.29
  \tuplet 3/2 { <e' g'!>8( a8 <dis' fis'>8 } \tuplet 3/2 { <e' g'>8 a8 <g' b'>8 } \tuplet 3/2 { <f'! a'>8 a8 <e' g'>8) } | % m.30
  \tuplet 3/2 { <d' fis'>8_\markup { \italic "dolce." } <e' g'>8 <eis' gis'>8 } \tuplet 3/2 { <fis' a'>8 <d' fis'>8 <fis' a'>8 } \tuplet 3/2 { <g'! b'>8 <a' cis''>8 <g' b'>8 } | % m.31

  % System 5 (m. 32-35)
  \tuplet 3/2 { <fis' a'>8 <g' b'>8 <a' cis''>8 } \tuplet 3/2 { <b' d''>8 <cis'' e''>8 <d'' fis''>8 } \tuplet 3/2 { <e'' g''>8_\markup { \italic "cresc." } <fis'' a''>8 <e'' g''>8 } | % m.32
  \tuplet 3/2 { <d'' fis''>8 <e'' g''>8 <eis'' gis''>8 } \tuplet 3/2 { <fis'' a''>8 <d'' fis''>8 <fis'' a''>8 } \tuplet 3/2 { <g''! b''>8 <a'' cis'''>8 <g'' b''>8 } | % m.33
  \ottava #1
  \tuplet 3/2 { <fis'' a''>8 <g'' b''>8 <a'' cis'''>8 } \tuplet 3/2 { <b'' d'''>8 <cis''' e'''>8 <d''' fis'''>8 } \tuplet 3/2 { <e''' g'''>8 <fis''' a'''>8 <e''' g'''>8 } | % m.34
  \tuplet 3/2 { <d''' fis'''>8\f <e''' g'''>8 <fis''' a'''>8 } \tuplet 3/2 { <b''' d''''>8-.\sf <ais''' cis''''>8-. <a'''! c''''!>8-. } \tuplet 3/2 { <gis''' b'''>8-. <g'''! bes'''>8-. <fis''' a'''>8-. } | % m.35

  % System 6 (m. 36-39)
  \tuplet 3/2 { <eis''' gis'''>8-. <e'''! g'''!>8-. <dis''' fis'''>8-. } \tuplet 3/2 { <d'''! f'''!>8-. <cis''' e'''>8-. <c'''! ees'''>8-. } \tuplet 3/2 { <b'' d'''>8-. <ais'' cis'''>8-. <a''! c'''!>8-. } | % m.36
  \tuplet 3/2 { <gis'' b''>8_\markup { \italic "staccato." } <g''! bes''>8 <fis'' a''>8 } \tuplet 3/2 { <eis'' gis''>8 <e''! g''!>8 <dis'' fis''>8 } \ottava #0 \tuplet 3/2 { <d''! f''!>8_\markup { \italic "dimin." } <cis'' e''>8 <c''! ees''>8 } | % m.37
  \tuplet 3/2 { <b' d''>8 <ais' cis''>8 <a'! c''!>8 } \tuplet 3/2 { <gis' b'>8 <g'! bes'>8 <fis' a'>8 } \tuplet 3/2 { <eis' gis'>8 <e'! g'!>8 <dis' fis'>8 } | % m.38
  \tuplet 3/2 { <e' g'>8(\p a8 <dis' fis'>8 } \tuplet 3/2 { <e' g'>8 a8 <gis' b'>8 } \tuplet 3/2 { <a' c''>8 a8 <e' g'!>8) } | % m.39

  % Page 20, System 1 (m. 40-43)
  \tuplet 3/2 { <e' g'!>8( a8 <dis' fis'>8 } \tuplet 3/2 { <e' g'>8 a8 <g' b'>8 } \tuplet 3/2 { <f'! a'>8 a8 <e' g'>8) } | % m.40
  \tuplet 3/2 { <e' g'>8\f <dis' fis'>8 <e' g'>8 } \tuplet 3/2 { <e'' g''>8 <dis'' fis''>8 <e'' g''>8 } \ottava #1 \tuplet 3/2 { <e''' g'''>8 <dis''' fis'''>8 <e''' g'''>8 } | % m.41
  \ottava #0
  \tuplet 3/2 { <fis' a'>8\sf <eis' gis'>8 <fis' a'>8 } \tuplet 3/2 { <fis'' a''>8 <eis'' gis''>8 <fis'' a''>8 } \ottava #1 \tuplet 3/2 { <fis''' a'''>8 <eis''' gis'''>8 <fis''' a'''>8 } | % m.42
  \ottava #0
  \tuplet 3/2 { <b dis'>8\sf <cis' e'>8 <d'! eis'>8 } \tuplet 3/2 { <dis' fis'>8_\markup { \italic "dimin." } <e'! g'!>8 <eis' gis'>8 } \tuplet 3/2 { <fis' a'>8 <g'! ais'>8 <gis' b'>8 } | % m.43

  % System 2 (m. 44-47)
  \tuplet 3/2 { <a' c''>8 <b' d''>8 <a' c''>8 } \tuplet 3/2 { <g'! b'>8 <a' c''>8 <g' b'>8 } \tuplet 3/2 { <fis' a'>8 <g' b'>8 <fis' a'>8 } | % m.44
  \tuplet 3/2 { <fis' a'>8\f <eis' gis'>8 <fis' a'>8 } \tuplet 3/2 { <fis'' a''>8 <eis'' gis''>8 <fis'' a''>8 } \ottava #1 \tuplet 3/2 { <fis''' a'''>8 <eis''' gis'''>8 <fis''' a'''>8 } | % m.45
  \ottava #0
  \tuplet 3/2 { <gis' b'>8\sf <fisis' ais'>8 <gis' b'>8 } \tuplet 3/2 { <gis'' b''>8 <fisis'' ais''>8 <gis'' b''>8 } \ottava #1 \tuplet 3/2 { <gis''' b'''>8 <fisis''' ais'''>8 <gis''' b'''>8 } | % m.46
  \ottava #0
  \tuplet 3/2 { <cis' eis'>8\sf <dis' fis'>8 <e'! g'!>8 } \tuplet 3/2 { <eis' gis'>8 <fis' a'>8 <fisis' ais'>8 } \tuplet 3/2 { <gis' b'>8 <a'! c''!>8 <ais' cis''>8 } | % m.47

  % System 3 (m. 48-51)
  \tuplet 3/2 { <b' d''>8 <cis'' e''>8 <b' d''>8 } \tuplet 3/2 { <a'! cis''>8 <b' d''>8 <a' cis''>8 } \tuplet 3/2 { <gis' b'>8 <a' cis''>8 <gis' b'>8 } | % m.48
  \tuplet 3/2 { a'8\f <fis'' a''>8 <eis'' gis''>8 } \tuplet 3/2 { <fis'' a''>8 a'8 <eis' gis'>8 } \tuplet 3/2 { <fis' a'>8 a8 <fis' a'>8 } | % m.49
  \tuplet 3/2 { a'8 <fis'' a''>8 <eis'' gis''>8 } \tuplet 3/2 { <fis'' a''>8 a'8 <eis' gis'>8 } \tuplet 3/2 { <fis' a'>8 a8 <fis' a'>8 } | % m.50
  \tuplet 3/2 { b'8 <g''! b''>8 <fis'' a''>8 } \tuplet 3/2 { <g'' b''>8 b'8 <fis' a'>8 } \tuplet 3/2 { <g' b'>8 b8 <g' b'>8 } | % m.51

  % System 4 (m. 52-55)
  \tuplet 3/2 { b'8 <gis'' b''>8 <fisis'' ais''>8 } \tuplet 3/2 { <gis'' b''>8 b'8 <fisis' ais'>8 } \tuplet 3/2 { <gis' b'>8 b8 <gis' b'>8 } | % m.52
  \tuplet 3/2 { c''!8 <a'' c'''>8 <gis'' b''!>8 } \tuplet 3/2 { <a'' c'''>8 <g''! bes''>8 <f''! a''>8 } \tuplet 3/2 { <ees'' g''>8 <d'' f''>8 <c'' ees''>8 } | % m.53
  \tuplet 3/2 { <bes' d''>8 <bes'' d'''>8 <a'' cis'''>8 } \tuplet 3/2 { <bes'' d'''>8 <a'' c'''!>8 <g'' bes''>8 } \tuplet 3/2 { <f''! a''>8 <e''! g''>8 <d'' f''>8 } | % m.54
  \ottava #1
  \tuplet 3/2 { <c'' e''>8 <e''' g'''>8 <dis''' fis'''>8 } \tuplet 3/2 { <e''' g'''>8 <d'''! f'''!>8 <c''' e'''>8 } \tuplet 3/2 { <bes'' d'''>8 <a'' c'''>8 <g'' bes''>8 } | % m.55

  % System 5 (m. 56-59)
  \tuplet 3/2 { <f''! a''>8 <a''' c''''>8 <gis''' b'''!>8 } \tuplet 3/2 { <a''' c''''>8 <g'''! bes'''>8 <f'''! a'''>8 } \tuplet 3/2 { <ees''' g'''>8 <d''' f'''>8 <c''' ees'''>8 } | % m.56
  \tuplet 3/2 { <bes'' d'''>8 <c''' ees'''>8 <bes'' d'''>8 } \tuplet 3/2 { <a'' c'''>8 <bes'' d'''>8 <a'' c'''>8 } \tuplet 3/2 { <g'' bes''>8 <a'' c'''>8 <g'' bes''>8 } | % m.57
  \ottava #0
  \tuplet 3/2 { <f''! aes''>8 <g'' bes''>8 <f'' aes''>8 } \tuplet 3/2 { <ees'' g''>8 <f'' aes''>8 <ees'' g''>8 } \tuplet 3/2 { <d'' f''>8 <ees'' g''>8 <d'' f''>8 } | % m.58
  \tuplet 3/2 { <c'' ees''>8 <d'' f''!>8 <c'' ees''>8 } \tuplet 3/2 { <bes' d''>8 <c'' ees''>8 <bes' d''>8 } \tuplet 3/2 { <g' cis''>8\sf <bes' g''>8 <g' cis''>8 } | % m.59

  % System 6 (m. 60-63)
  \tuplet 3/2 { <bes' g''>8\< <g' cis''>8 <bes' g''>8 } \tuplet 3/2 { <bes' g''>8 <g' d''>8 <bes' g''>8 } \tuplet 3/2 { <bes' g''>8 <g' e''!>8 <bes' g''>8\! } | % m.60
  \tuplet 3/2 { <b'! d''>8(\p <c''! e''>8 <b' d''>8 } \tuplet 3/2 { <fis'' ais''>8 <g'' b''>8 d''8 } \tuplet 3/2 { \acciaccatura e''8 <b' d''>8 <a'! c''>8 <g' b'>8) } | % m.61
  \tuplet 3/2 { <a' c''>8( <b' d''>8 <a' c''>8 } \tuplet 3/2 { <eis'' gis''>8 <fis'' a''>8 c''8 } \tuplet 3/2 { \acciaccatura d''8 <a' c''>8 <g'! b'>8 <fis' a'>8) } | % m.62
  \tuplet 3/2 { <b' d''>8( <c'' e''>8 <b' d''>8 } \tuplet 3/2 { <fis'' ais''>8 <g'' b''>8 d''8 } \tuplet 3/2 { \acciaccatura e''8 <b' d''>8 <a'! c''>8 <g' b'>8) } | % m.63

  % Page 21, System 1 (m. 64-67)
  \tuplet 3/2 { <a' c''>8( <b' d''>8 <a' c''>8 } \tuplet 3/2 { <eis'' gis''>8 <fis'' a''>8 c''8 } \tuplet 3/2 { \acciaccatura d''8 <a' c''>8 <g'! b'>8 <fis' a'>8) } | % m.64
  \tuplet 3/2 { <g' b'>8 <a' c''>8 <b' d''>8 } \tuplet 3/2 { <d' g'>8( <cis' fis'>8 <d' g'>8 } \tuplet 3/2 { <ees' aes'>8 <d' g'>8 <ees' aes'>8 } | % m.65
  \tuplet 3/2 { <e'! a'!>8_\markup { \italic "cresc." } <dis' gis'>8 <e' a'>8 } \tuplet 3/2 { <f'! bes'>8 <e' a'>8 <f' bes'>8 } \tuplet 3/2 { <fis' b'!>8 <f'! bes'>8 <fis' b'!>8) } | % m.66
  \tuplet 3/2 { <g' c''>8 <fis' b'>8 <g' c''>8 } \tuplet 3/2 { <gis' cis''>8 <fisis' bis'>8 <gis' cis''>8 } \tuplet 3/2 { <a' d''!>8 <gis' cis''>8 <a' d''>8 } | % m.67

  % System 2 (m. 68-71)
  \tuplet 3/2 { <bes' ees''>8 <a' d''>8 <bes' ees''>8 } \tuplet 3/2 { <b'! e''!>8 <ais' dis''>8 <b' e''>8 } \tuplet 3/2 { <c'' f''!>8 <b' e''>8 <c'' f''>8 } | % m.68
  \tuplet 3/2 { <cis'' fis''>8 <bis' eis''>8 <cis'' fis''>8 } \tuplet 3/2 { <d'' g''>8 <cis'' fis''>8 <d'' g''>8 } \tuplet 3/2 { <g'' a''>8 e''8 <gis'' a''>8 } | % m.69
  \tuplet 3/2 { <g'' b''>8\ff d''8 <ais'' cis'''>8 } \tuplet 3/2 { <b'' d'''>8 d''8 <f''! b''>8 } \tuplet 3/2 { <fis'' c'''!>8 d''8 <c'' fis''>8 } | % m.70
  \tuplet 3/2 { <b' g''>8 <fis'' ais''>8 <g'' b''>8 } \tuplet 3/2 { d''8 <ais'' cis'''>8 <b'' d'''>8 } \ottava #1 \tuplet 3/2 { b''8 <fis''' ais'''>8 <g''' b'''>8 } | % m.71

  % System 3 (m. 72-75)
  \tuplet 3/2 { c'''!8 <gis''' b'''>8 <a'''! c''''!>8 } \tuplet 3/2 { a''8 <fis''' ais'''>8 <g''' b'''>8 } \tuplet 3/2 { d''8 <fis'' ais''>8 <g'' b''>8 } | % m.72
  \tuplet 3/2 { d''8 <fis'' ais''>8 <g'' b''>8 } \tuplet 3/2 { d''8 <gis'' b''>8 <a''! c'''>8 } \tuplet 3/2 { d'''8 <fis''' ais'''>8 <g''' b'''>8 } | % m.73
  \tuplet 3/2 { d'''8 <ais''' cis''''>8 <b''' d''''>8 } \tuplet 3/2 { a''8 <fis''' ais'''>8 <g''' b'''>8 } \tuplet 3/2 { d''8 <fis'' ais''>8 <g'' b''>8 } | % m.74
  \tuplet 3/2 { d''8 <fis'' ais''>8 <g'' b''>8 } \tuplet 3/2 { <b''' d''''>8(\fz <ais''' cis''''>8 <a'''! c''''!>8 } \tuplet 3/2 { <gis''' b'''>8 <g'''! bes'''>8 <fis''' a'''>8 } | % m.75

  % System 4 (m. 76-78)
  \tuplet 3/2 { <eis''' gis'''>8 <e'''! g'''!>8 <dis''' fis'''>8 } \tuplet 3/2 { <d'''! f'''!>8 <cis''' e'''>8 <c'''! ees'''>8 } \tuplet 3/2 { <b'' d'''>8 <ais'' cis'''>8 <a''! c'''!>8 } | % m.76
  \ottava #0
  \tuplet 3/2 { <gis'' b''>8 <g''! bes''>8 <fis'' a''>8 } \tuplet 3/2 { <eis'' gis''>8 <e''! g''!>8 <dis'' fis''>8 } \tuplet 3/2 { <d''! f''!>8 <cis'' e''>8 <c''! ees''>8) } | % m.77
  \tuplet 3/2 { <b' d''>8( ais''8 b''8 } \tuplet 3/2 { <e'' a''!>8 dis'''8 e'''8 } \tuplet 3/2 { <fis'' c'''>8 d''!8 <c'' fis''>8) } | % m.78

  % System 5 (m. 79-82)
  \tuplet 3/2 { <b' g''>8 <fis'' ais''>8 <g'' b''>8 } \ottava #1 \tuplet 3/2 { d''8 <fis'' ais''>8 <g'' b''>8 } \tuplet 3/2 { a''8 <fis''' ais'''>8 <g''' b'''>8 } | % m.79
  \tuplet 3/2 { c'''!8 <gis''' b'''>8 <a'''! c''''!>8 } \tuplet 3/2 { a''8 <fis''' ais'''>8 <g''' b'''>8 } \tuplet 3/2 { d''8 <fis'' ais''>8 <g'' b''>8 } | % m.80
  \tuplet 3/2 { d''8 <fis'' ais''>8 <g'' b''>8 } \tuplet 3/2 { d''8 <gis'' b''>8 <a''! c'''>8 } \tuplet 3/2 { d'''8 <fis''' ais'''>8 <g''' b'''>8 } | % m.81
  \tuplet 3/2 { d'''8 <ais''' cis''''>8 <b''' d''''>8 } \tuplet 3/2 { a''8 <fis''' ais'''>8 <g''' b'''>8 } \tuplet 3/2 { d''8 <fis'' ais''>8 <g'' b''>8 } | % m.82

  % System 6 (m. 83-85)
  \tuplet 3/2 { d''8 <fis'' ais''>8 <g'' b''>8 } \tuplet 3/2 { <b''' d''''>8-.\fz <ais''' cis''''>8-. <a'''! c''''!>8-. } \tuplet 3/2 { <gis''' b'''>8-. <g'''! bes'''>8-. <fis''' a'''>8-. } | % m.83
  \tuplet 3/2 { <eis''' gis'''>8-. <e'''! g'''!>8-. <dis''' fis'''>8-. } \tuplet 3/2 { <d'''! f'''!>8-. <cis''' e'''>8-. <c'''! ees'''>8-. } \tuplet 3/2 { <b'' d'''>8-. <ais'' cis'''>8-. <a''! c'''!>8-. } | % m.84
  \ottava #0
  \tuplet 3/2 { <gis'' b''>8_\markup { \italic "stacc." } <g''! bes''>8 <fis'' a''>8 } \tuplet 3/2 { <eis'' gis''>8 <e''! g''!>8 <dis'' fis''>8 } \tuplet 3/2 { <d''! f''!>8 <cis'' e''>8 <c''! ees''>8 } | % m.85

  % Page 22, System 1 (m. 86-88)
  \tuplet 3/2 { <b' d''>8( ais''8 b''8 } \tuplet 3/2 { <e'' a''!>8 dis'''8 e'''8 } \tuplet 3/2 { <fis'' c'''>8 d''!8 <c'' fis''>8) } | % m.86
  \tuplet 3/2 { <g' b' d'' g''>8-!\fp <g'' b''>8( <fis'' a''>8 } \tuplet 3/2 { <f''! aes''>8 <e'' g''>8 <dis'' fis''>8 } \tuplet 3/2 { <d''! f''!>8 <cis'' e''>8 <c''! ees''>8) } | % m.87
  \tuplet 3/2 { <b' d''>8( <ais' cis''>8 <b' d''>8) } \tuplet 3/2 { e'8-._\markup { \italic "cresc." } <gis' b'>8( <a'! c''!>8) } \tuplet 3/2 { d'8-. <fis' a'>8( <g'! b'>8) } | % m.88

  % System 2 (m. 89-91)
  \tuplet 3/2 { <g'! b' d'' g''>8-!\fp <g'' b''>8( <fis'' a''>8 } \tuplet 3/2 { <f''! aes''>8 <e'' g''>8 <dis'' fis''>8 } \tuplet 3/2 { <d''! f''!>8 <cis'' e''>8 <c''! ees''>8) } | % m.89
  \tuplet 3/2 { <b' d''>8( <ais' cis''>8 <b' d''>8) } \tuplet 3/2 { e'8-._\markup { \italic "cresc." } <gis' b'>8( <a'! c''!>8) } \tuplet 3/2 { d'8-. <fis' a'>8( <g'! b'>8) } | % m.90
  \tuplet 3/2 { <g'! b' d'' g''>8-!\f g8 \clef bass d8 } \tuplet 3/2 { b,8_\markup { \italic "molto cresc." } <fis ais>8 <g b>8 } \tuplet 3/2 { d8 <ais cis'>8 <b d'>8 } | % m.91

  % System 3 (m. 92-97)
  \clef treble
  \tuplet 3/2 { g8 <cis' fis'>8 <d' g'>8 } \tuplet 3/2 { b8 <fis' ais'>8 <g' b'>8 } \tuplet 3/2 { d'8 <ais' cis''>8 <b' d''>8 } | % m.92
  \tuplet 3/2 { g'8 <cis'' fis''>8 <d'' g''>8 } \tuplet 3/2 { b'8 <fis'' ais''>8 <g'' b''>8 } \tuplet 3/2 { d''8 <ais'' cis'''>8 <b'' d'''>8 } | % m.93
  \ottava #1
  \tuplet 3/2 { g''8 <cis''' fis'''>8 <d''' g'''>8 } \tuplet 3/2 { b''8 <fis''' ais'''>8 <g''' b'''>8 } <d''' g''' b''' d''''>8\arpeggio\ffz r8 | % m.94
  <b'' d''' g''' b'''>4\arpeggio \ottava #0 r4 r4 | % m.95
  <b' d'' g'' b''>4 r4 r4 | % m.96
  <g b d' g'>4 r4 r4 \bar "|." | % m.97
}

lower = {
  \clef bass
  \key g \major
  \time 3/4

  % Page 18, System 3 (m. 1-4)
  R2. | % m.1
  r4 d8 r8 d,8 r8 | % m.2
  g,8 r8 r4 r4 | % m.3
  r4 d8 r8 d,8 r8 | % m.4

  % System 4 (m. 5-8)
  g,8 r8 r4 <g, g>8 r8 | % m.5
  <c, c>8 r8 r4 <cis, cis>8 r8 | % m.6
  <d, d>8 r8 g,8 r8 d,8 r8 | % m.7
  d,8 r8 r4 r4 | % m.8

  % System 5 (m. 9-12)
  g,8 r8 d8 r8 g,8 r8 | % m.9
  d,8 r8 d8 r8 d,8 r8 | % m.10
  g,8 r8 d8 r8 g,8 r8 | % m.11
  d,8 r8 d8 r8 d,8 r8 | % m.12

  % System 6 (m. 13-16)
  <g, b, d g>8 r8 <g g'>8 r8 r4 | % m.13
  <c, g, c>8 r8 <c c'>8 r8 r4 | % m.14
  <d, a, d>8 r8 \clef treble <d' fis' a'>8 r8 \clef bass <d d'>8 r8 | % m.15
  <g, b, d g>8 r8 <g g'>8 r8 r4 | % m.16

  % Page 19, System 1 (m. 17-20)
  <d, d>8 r8 <d fis>8 r8 a,8 r8 | % m.17
  <cis, cis>8 r8 <e g>8 r8 g,8 r8 | % m.18
  <a,, a,>8 r8 <cis e>8 r8 g,8 r8 | % m.19
  <d, d>8 r8 <d fis>8 r8 a,8 r8 | % m.20

  % System 2 (m. 21-24)
  << { s4 d'2~ } \\ { <d, d>8 r8 d4( fis4) } >> | % m.21
  << { d'8 r8 a2~ } \\ { d8 r8 b,4( cis4) } >> | % m.22
  << { a8 r8 d'2~ } \\ { d8 r8 d4( fis4) } >> | % m.23
  << { d'8 r8 a2~ } \\ { d8 r8 b,4( cis4) } >> | % m.24

  % System 3 (m. 25-27)
  << { a8 r8 } \\ { d8 r8 } >> \clef treble
  \omit TupletNumber
  \omit TupletBracket
  \tuplet 3/2 { <b'' d'''>8( <ais'' cis'''>8 <a''! c'''!>8 } \tuplet 3/2 { <gis'' b''>8 <g''! bes''>8 <fis'' a''>8 } | % m.25
  \tuplet 3/2 { <eis'' gis''>8 <e''! g''!>8 <dis'' fis''>8 } \tuplet 3/2 { <d''! f''!>8 <cis'' e''>8 <c''! ees''>8 } \tuplet 3/2 { <b' d''>8 <ais' cis''>8 <a'! c''!>8 } | % m.26
  \tuplet 3/2 { <gis' b'>8 <g'! bes'>8 <fis' a'>8 } \tuplet 3/2 { <eis' gis'>8 <e'! g'!>8 <dis' fis'>8 } \tuplet 3/2 { <d'! f'!>8 <cis' e'>8 <c'! ees'>8) } \clef bass | % m.27

  % System 4 (m. 28-31)
  \tuplet 3/2 { <b d'>8( <ais cis'>8 <a! c'!>8 } \tuplet 3/2 { <gis b>8 <g! bes>8 <fis a>8 } \tuplet 3/2 { <eis gis>8 <e! g!>8 <dis fis>8) } | % m.28
  <e g>8 r8 <a, a>8 r8 <a,, a,>8 r8 | % m.29
  <a,, a,>8 r8 <a,, a,>8 r8 <a,, a,>8 r8 | % m.30
  << { s4 d'2~ } \\ { <d, d>8 r8 d4( fis4) } >> | % m.31

  % System 5 (m. 32-35)
  << { d'8 r8 a2~ } \\ { d8 r8 b,4( cis4) } >> | % m.32
  << { a8 r8 d'2~ } \\ { d8 r8 d4( fis4) } >> | % m.33
  << { d'8 r8 a2~ } \\ { d8 r8 b,4( cis4) } >> | % m.34
  << { a8 r8 } \\ { d8 r8 } >> \clef treble \tuplet 3/2 { <b'' d'''>8-. <ais'' cis'''>8-. <a''! c'''!>8-. } \tuplet 3/2 { <gis'' b''>8-. <g''! bes''>8-. <fis'' a''>8-. } | % m.35

  % System 6 (m. 36-39)
  \tuplet 3/2 { <eis'' gis''>8-. <e''! g''!>8-. <dis'' fis''>8-. } \tuplet 3/2 { <d''! f''!>8-. <cis'' e''>8-. <c''! ees''>8-. } \tuplet 3/2 { <b' d''>8-. <ais' cis''>8-. <a'! c''!>8-. } | % m.36
  \tuplet 3/2 { <gis' b'>8 <g'! bes'>8 <fis' a'>8 } \tuplet 3/2 { <eis' gis'>8 <e'! g'!>8 <dis' fis'>8 } \tuplet 3/2 { <d'! f'!>8 <cis' e'>8 <c'! ees'>8 } \clef bass | % m.37
  \tuplet 3/2 { <b d'>8 <ais cis'>8 <a! c'!>8 } \tuplet 3/2 { <gis b>8 <g! bes>8 <fis a>8 } \tuplet 3/2 { <eis gis>8 <e! g!>8 <dis fis>8 } | % m.38
  <e g>8 r8 <a, a>8 r8 <a,, a,>8 r8 | % m.39

  % Page 20, System 1 (m. 40-43)
  <a,, a,>8 r8 <a,, a,>8 r8 <a,, a,>8 r8 | % m.40
  <e, e>2. | % m.41
  <d,! d!>2. | % m.42
  <b,, b,>2.~ | % m.43

  % System 2 (m. 44-47)
  <b,, b,>8 r8 <dis, dis>8 r8 <eis, eis>8 r8 | % m.44
  <fis, fis>2. | % m.45
  <e,! e!>2. | % m.46
  <cis, cis>2.~ | % m.47

  % System 3 (m. 48-51)
  <cis, cis>8 r8 <dis, dis>8 r8 <eis, eis>8 r8 | % m.48
  <fis, fis>8 r8 <fis a cis'>8 r8 <fis, fis>8 r8 | % m.49
  <d,! d!>8 r8 <fis a d'>8 r8 <d, d>8 r8 | % m.50
  <g, g>8 r8 <g b d'>8 r8 <g, g>8 r8 | % m.51

  % System 4 (m. 52-55)
  <e, e>8 r8 <gis b e'>8 r8 <e, e>8 r8 | % m.52
  <a, a>8 r8 <f! a c' f'!>2\sf | % m.53
  <bes d' f'!>8 r8 \clef treble <g bes d' g'>2\sf | % m.54
  <c' e' g'>8 r8 \clef bass <e g c'>2\sf | % m.55

  % System 5 (m. 56-59)
  <f! a c'>8 r8 <a, f a>2\sf | % m.56
  <bes, f! bes>8 r8 <fis d'>8 r8 <g d'>8 r8 | % m.57
  <d bes>8 r8 <ees bes>8 r8 <b,! g>8 r8 | % m.58
  <c g>8 r8 <d g>8 r8 <ees, ees>4\sf~ | % m.59

  % System 6 (m. 60-63)
  <ees, ees>4( <d, d>4 <cis, cis>4) | % m.60
  <d, d>8 r8 <d g b! d'>8 r8 \grace s8 <d, d>8 r8 | % m.61
  <d, d>8 r8 <d fis a c' d'>8 r8 \grace s8 <d, d>8 r8 | % m.62
  <d, d>8 r8 <d g b d'>8 r8 \grace s8 <d, d>8 r8 | % m.63

  % Page 21, System 1 (m. 64-67)
  <d, d>8 r8 <d fis a c' d'>8 r8 \grace s8 <d, d>8 r8 | % m.64
  <g, g>8 r8 \tuplet 3/2 { b,,8 ais,8 b,8 } \tuplet 3/2 { c,!8 b,8 c!8 } | % m.65
  \tuplet 3/2 { cis,8 bis,8 cis8 } \tuplet 3/2 { d,8 cis8 d8 } \tuplet 3/2 { dis,8 d!8 dis8 } | % m.66
  \tuplet 3/2 { e,8 dis8 e8 } \tuplet 3/2 { eis,8 e!8 eis8 } \tuplet 3/2 { fis,8 eis8 fis8 } | % m.67

  % System 2 (m. 68-71)
  \tuplet 3/2 { g,8 fis8 g8 } \tuplet 3/2 { gis,8 fisis8 gis8 } \tuplet 3/2 { a,8 gis8 a8 } | % m.68
  \tuplet 3/2 { ais,8 a!8 ais8 } \tuplet 3/2 { b,8 ais8 b8 } \tuplet 3/2 { cis8 g8 cis'8 } | % m.69
  \tuplet 3/2 { d8 a8 d'8 } \tuplet 3/2 { d8 gis8 d'8 } \tuplet 3/2 { d8 a8 d'8 } | % m.70
  <g, g>8 r8 <d, d>8 r8 <g, g>8 r8 | % m.71

  % System 3 (m. 72-75)
  <g, g>8 r8 <d, d>8 r8 <g, g>8 r8 | % m.72
  <g, g>8 r8 <d, d>8 r8 <g, g>8 r8 | % m.73
  <g, g>8 r8 <d, d>8 r8 <g, g>8 r8 | % m.74
  <g, g>8 r8 \tuplet 3/2 { g,,8( gis,,8 a,,8 } \tuplet 3/2 { ais,,8 b,,8 c,8 } | % m.75

  % System 4 (m. 76-78)
  \tuplet 3/2 { cis,8 d,8 dis,8 } \tuplet 3/2 { e,8 eis,8 fis,8 } \tuplet 3/2 { g,8 gis,8 a,8 } | % m.76
  \tuplet 3/2 { ais,8 b,8 c8 } \tuplet 3/2 { cis8 d8 dis8 } \tuplet 3/2 { e8 eis8 fis8) } | % m.77
  g8 r8 <c e a>8 r8 <d a d'>8 r8 | % m.78

  % System 5 (m. 79-82)
  <g, g>8 r8 <d, d>8 r8 <g, g>8 r8 | % m.79
  <g, g>8 r8 <d, d>8 r8 <g, g>8 r8 | % m.80
  <g, g>8 r8 <d, d>8 r8 <g, g>8 r8 | % m.81
  <g, g>8 r8 <d, d>8 r8 <g, g>8 r8 | % m.82

  % System 6 (m. 83-85)
  <g, g>8 r8 \tuplet 3/2 { g,,8-. gis,,8-. a,,8-. } \tuplet 3/2 { ais,,8-. b,,8-. c,8-. } | % m.83
  \tuplet 3/2 { cis,8-. d,8-. dis,8-. } \tuplet 3/2 { e,8-. eis,8-. fis,8-. } \tuplet 3/2 { g,8-. gis,8-. a,8-. } | % m.84
  \tuplet 3/2 { ais,8 b,8 c8 } \tuplet 3/2 { cis8 d8 dis8 } \tuplet 3/2 { e8 eis8 fis8 } | % m.85

  % Page 22, System 1 (m. 86-88)
  g8 r8 <c e a>8 r8 <d a d'>8 r8 | % m.86
  \tuplet 3/2 { <g, b, d g>8-! \clef treble <g' b'>8( <fis' a'>8 } \tuplet 3/2 { <f'! aes'>8 <e' g'>8 <dis' fis'>8 } \tuplet 3/2 { <d'! f'!>8 <cis' e'>8 <c'! ees'>8) } \clef bass | % m.87
  \tuplet 3/2 { <b d'>8( <ais cis'>8 <b d'>8) } \tuplet 3/2 { c!8-. <dis gis>8( <e a!>8) } \tuplet 3/2 { d!8-. <a c'>8( <b d'!>8) } | % m.88

  % System 2 (m. 89-91)
  \tuplet 3/2 { <g,! b, d g>8-! \clef treble <g' b'>8( <fis' a'>8 } \tuplet 3/2 { <f'! aes'>8 <e' g'>8 <dis' fis'>8 } \tuplet 3/2 { <d'! f'!>8 <cis' e'>8 <c'! ees'>8) } \clef bass | % m.89
  \tuplet 3/2 { <b d'>8( <ais cis'>8 <b d'>8) } \tuplet 3/2 { c!8-. <dis gis>8( <e a!>8) } \tuplet 3/2 { d!8-. <a c'>8( <b d'!>8) } | % m.90
  <g,! b, d g>8-! r8 \tuplet 3/2 { g,,8 d,8 g,8 } \tuplet 3/2 { g,,8 d,8 g,8 } | % m.91

  % System 3 (m. 92-97)
  \tuplet 3/2 { d,8 b,8 d8 } \tuplet 3/2 { g,8 d8 g8 } \tuplet 3/2 { b,8 g8 b8 } | % m.92
  \tuplet 3/2 { d8 b8 d'8 } \tuplet 3/2 { g8 d'8 g'8 } \clef treble \tuplet 3/2 { b8 g'8 b'8 } | % m.93
  \tuplet 3/2 { d'8 b'8 d''8 } \tuplet 3/2 { g'8 d''8 g''8 } <g' b' d'' g''>8 r8 | % m.94
  <g' b' d'' g''>4 r4 r4 | % m.95
  <g b d' g'>4 r4 r4 \clef bass | % m.96
  <g,, g,>4 r4 r4 \bar "|." | % m.97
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
    \tempo 2. = 66
  }
}
