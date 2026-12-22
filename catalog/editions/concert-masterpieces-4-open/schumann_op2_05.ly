\version "2.26.0"

\header {
  title = "Papillons, Op. 2 — No. 5"
  subtitle = "Polonaise"
  composer = "Robert Schumann (1810-1856)"
  opus = "Op. 2, No. 5"
  source = "Augener's Edition No. 6220 (London, 1900, rev. O. Thümer)"
  tagline = ##f
}

rightHand = {
  \clef treble
  \key bes \major
  \time 3/4

  \repeat volta 2 {
    % m.1–4 (p.4 bottom)
    d''4.\>( g''16 f'' d'''8 c'''16 bes''16 |
    a''8\accent g''16 f''16 eis''8\accent a''16 g''16 b'!8\accent d''16 c''16\! |
    <<
      { \voiceOne f''2 f''4 | g''4. f''16 g''16 bes''8 g''8) }
      \new Voice { \voiceTwo r4 d''8 des''8 c''8 bes'8 | bes'4. d''8 d''8 d''8 }
    >> |

    % m.5–8 (p.5 sys 1)
    d''4.\( g''16 f'' d'''8 c'''16 bes''16 |
    \grace { g'32( d'' } <g' d'' bes''>8) a''16 g''16 \grace { f'32( c'' } <f' c'' f''>4) \grace { g'32( d'' } <g' d'' g''>8) f''16 ees''16 |
    <<
      { \voiceOne d''4 aes'4 g'4 }
      \new Voice { \voiceTwo d'4 <ees' f'>8 <d' f'>16 <c' ees'>16 <bes d'>8 <a c'>16 <g b!>16 }
    >> |
    <f c' d'>8. <f c' d'>16 <f c' d'>8 <f bes d'>8~ <f bes d'>8 r8\) |
  }

  % Section 2 (m.9–26)
  % m.9–12 (p.5 sys 2)
  <f'' aes'' ces''' d'''!>8\sf \clef bass <<
    { \voiceOne ces'8\accent~ ces'4 d'4 }
    \new Voice { \voiceTwo <f aes>8 <f aes>8 <ees g>8 <ees g>8 <d f>8 }
  >> \clef treble |
  <ees'' ges'' bes'' c'''!>8\sf \clef bass <<
    { \voiceOne bes8\accent~ bes4 ces'4 }
    \new Voice { \voiceTwo <ees ges>8 <ees ges>8 <des f>8 <des f>8 <c ees>8 }
  >> \clef treble |
  <des'' f'' aes'' bes''>8\f \clef bass <<
    { \voiceOne aes8\accent~ aes4 bes4 }
    \new Voice { \voiceTwo <des f>8 <des f>8 <c ees>8 <c ees>8 <bes, d>8 }
  >> \clef treble |
  <<
    { \voiceOne c''2 r4 }
    \new Voice { \voiceTwo r8 <ees' g'>16 <ees' g'>16 <ees' g'>8 <ees' g'>8 <ees' g'>8 r8 }
  >> |

  % m.13–17 (p.5 sys 3)
  <<
    { \voiceOne g''2 g''8 g''8 }
    \new Voice { \voiceTwo r4 b'!4 c''8 b'!8 }
  >> |
  <<
    { \voiceOne g''2 g''8 g''8 }
    \new Voice { \voiceTwo r4 cis''4 d''!8 e''8 }
  >> |
  <<
    { \voiceOne aes''4. aes''8 g''8 f''8 }
    \new Voice { \voiceTwo r8 bes'8 bes'8 bes'8 bes'8 bes'8 }
  >> |
  <<
    { \voiceOne aes''4. aes''8 aes''8 aes''8 }
    \new Voice { \voiceTwo r8 bes'8 bes'8 <bes' f''>8 <bes' e''>8 <a' d''>8 }
  >> |
  <<
    { \voiceOne aes''4. g''16 f''16 aes''8 g''8 }
    \new Voice { \voiceTwo c''8 c''8 c''8 c''8 c''8 c''8 }
  >> |

  % m.18–22 (p.5 sys 4)
  <<
    { \voiceOne bes''4. aes''8 aes''8 aes''8 }
    \new Voice { \voiceTwo r8 d''8 d''8 <d'' g''>8 <d'' f''!>8 <d'' ees''>8 }
  >> |
  <d'' d'''>4.( \ottava #1 <g' g''>16 <f' f''>16 <d'' d'''>8 <c'' c'''>16 <bes' bes''>16 |
  <a' a''>8 <g' g''>16 <f' f''>16 <eis' eis''>8 <a' a''>16 <g' g''>16 \ottava #0 <b'! b''!>8 <d'' d'''>16 <c'' c'''>16 |
  <<
    { \voiceOne f'''2 f''4 | g''4. f''16 g''16 bes''8 g''8) }
    \new Voice { \voiceTwo r4 d''8 des''8 c''8 bes'8 | bes'4. d''8 d''8 d''8 }
  >> |

  % m.23–26 (p.5 sys 5)
  d''4.\pp\( g'16 f'16 d''8 c''16 bes'16 |
  bes'8 a'16 g'16 fis'8 a'16 g'16 b'!8 d''16 c''16\) |
  f''8( <g' bes'>8\staccato\< <a' c''>8\staccato <bes' d''>8\staccato <ees'' g''>8\staccato <f'' aes''>8\staccato\! |
  <g'' bes''>8\staccato\> <f'' aes''>8\staccato <ees'' ges''>8\staccato <bes' d''>8\staccato <g' bes'>4\!) \bar "|."
}

leftHand = {
  \clef bass
  \key bes \major
  \time 3/4

  \repeat volta 2 {
    % m.1–4 (p.4 bottom)
    <<
      { \voiceOne r8 <bes d'>8 <bes d'>8 <bes d'>8 <bes d'>8 <bes d'>8 }
      \new Voice { \voiceTwo bes,8^\markup { \italic "Basso cantando" } r8 g4. fis8 }
    >> |
    <<
      { \voiceOne r8 <bes d'>8 <bes d'>8 <b! d'>8 <c' ees'>8 <g b!>8 }
      \new Voice { \voiceTwo g,8 r8 g4. e!8 }
    >> |
    <<
      { \voiceOne r8 <aes bes>8 <aes bes>8 <aes bes>8 <aes bes>8 <aes bes>8 }
      \new Voice { \voiceTwo ees,8 r8 ees2 }
    >> |
    <<
      { \voiceOne r8 <bes d'>8 <bes d'>8 <bes d'>8 r8 <a ees'>8 }
      \new Voice { \voiceTwo bes,8 r8 g4 ees4 }
    >> |

    % m.5–8 (p.5 sys 1)
    <<
      { \voiceOne r8 <bes d'>8 <bes d'>8 <bes d'>8 <bes d'>8 <bes d'>8 }
      \new Voice { \voiceTwo bes,8 r8 g4. fis8 }
    >> |
    \grace { g32( d' } <g b d' g'>4)\sustainOn \grace { c32( g } <g c' ees'>8)\sustainOff\sustainOn d'16 c'16 \grace { fis,32( d } <d a>4)\sustainOff\sustainOn |
    \grace { g,32( d } <d bes>8)\sustainOff\sustainOn d'16 c'16 << { \voiceOne aes4\sustainOff g4 } \new Voice { \voiceTwo <c, c>4 d4 } >> |
    <<
      { \voiceOne f2 f8 r8 }
      \new Voice { \voiceTwo bes,4 \tuplet 3/2 { bes,8 d ees } d4 }
    >> |
  }

  % Section 2 (m.9–26)
  % m.9–12 (p.5 sys 2)
  \clef treble <g' ces'' d''!>8 \clef bass r8 ees8( d16 c16 bes,4) \clef treble |
  <f' bes' c''>8 \clef bass r8 des8( ces16 bes,16 aes,4) \clef treble |
  <ees' aes' bes'>8 \clef bass r8 c8( bes,16 aes,16 f,8 a,8) |
  bes,2 r8 <f,, f,>8 |

  % m.13–17 (p.5 sys 3)
  <f,, f,>8\sustainOn <b! d'>16 <b! d'>16 <b! d'>8 <b! d'>8\sustainOff <c' d'>8 <cis' d'>8 |
  <fis,, fis,>8\arpeggio <cis' e'>16 <cis' e'>16 <cis' e'>8 <cis' e'>8 <d' f'>8 <ees' g'>8 |
  <<
    { \voiceOne r8 <e' g'>8 <e' g'>8 <e' g'>8 <e' g'>8 <e' g'>8 }
    \new Voice { \voiceTwo c8 r8 g2\accent }
  >> |
  <<
    { \voiceOne r8 <e' g'>8 <e' g'>8 <e' g'>8 <e' g'>8 <e' g'>8 }
    \new Voice { \voiceTwo c8 r8 g2 }
  >> |
  <<
    { \voiceOne r8 \clef treble <e' g'>8 <e' g'>8 <e' g'>8 <e' g'>8 <e' g'>8 }
    \new Voice { \voiceTwo f8 r8 c'2 }
  >> \clef bass |

  % m.18–22 (p.5 sys 4)
  <<
    { \voiceOne r8 \clef treble <f' a'>8 <f' a'>8 <f' a'>8 <f' a'>8 <f' a'>8 }
    \new Voice { \voiceTwo f8 r8 c'2 }
  >> \clef bass |
  <<
    { \voiceOne r8 <bes d'>8 <bes d'>8 <bes d'>8 <bes d'>8 <bes d'>8 }
    \new Voice { \voiceTwo bes,8 r8 g4. fis8 }
  >> |
  <<
    { \voiceOne r8 <bes d'>8 <bes d'>8 <b! d'>8 <c' ees'>8 <g b!>8 }
    \new Voice { \voiceTwo g,8 r8 g4. e!8 }
  >> |
  <<
    { \voiceOne r8 <aes bes>8 <aes bes>8 <aes bes>8 <aes bes>8 <aes bes>8 }
    \new Voice { \voiceTwo ees,8 r8 ees2 }
  >> |
  <<
    { \voiceOne r8 <bes d'>8 <bes d'>8 <bes d'>8 r8 <a ees'>8 }
    \new Voice { \voiceTwo bes,8 r8 g4 ees4 }
  >> |

  % m.23–26 (p.5 sys 5)
  <<
    { \voiceOne r8 <bes d'>8 <bes d'>8 <bes d'>8 <bes d'>8 <bes d'>8 }
    \new Voice { \voiceTwo bes,8 r8 g4. fis8 }
  >> |
  <<
    { \voiceOne r8 <bes d'>8 <bes d'>8\arpeggio <b! d'>8 <c' ees'>8 <d' f'>8 }
    \new Voice { \voiceTwo g,8 r8 g4 d4 }
  >> |
  <aes bes>8\sustainOn d'8 bes8 f8 d8 bes,8 |
  ees,8 g,8 bes,8 ees8 g4\sustainOff \bar "|."
}

\score {
  \new PianoStaff <<
    \new Staff = "right" \rightHand
    \new Staff = "left" \leftHand
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" \rightHand
      \new Staff = "left" \leftHand
    >>
  }
  \midi {
    \tempo 4 = 80
  }
}
