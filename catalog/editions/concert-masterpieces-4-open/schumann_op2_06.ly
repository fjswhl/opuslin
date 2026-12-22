\version "2.26.0"

\header {
  title = "Papillons, Op. 2 — No. 6"
  composer = "Robert Schumann (1810-1856)"
  opus = "Op. 2, No. 6"
  source = "Augener's Edition No. 6220 (London, 1900, rev. O. Thümer)"
  tagline = ##f
}

rightHand = {
  \clef treble
  \key d \minor
  \time 3/4
  \tempo 4 = 152

  % Section 1 (p.6 sys 1–2, quarter = 152)
  % Augener prints <ais' bes' d'' f''> (RH) / <ais bes d' f'> (LH) on each sf upbeat.
  \repeat volta 2 {
    \partial 4 <ais' bes' d'' f''>4\sf~ |
    <ais' bes' d'' f''>8 r8 r4 <e'' g'' cis'''>4\sf~ |
    <e'' g'' cis'''>8\staccato r8 r4 <ais' bes' d'' f''>4\sf~ |
    <ais' bes' d'' f''>8\staccato r8 r4 <e'' g'' cis'''>4\sf~ |
    <e'' g'' cis'''>8\staccato r8 <d'' d'''>8\< <e'' e'''>8 <f'' f'''>8 <g'' g'''>8\! |
    <a'' a'''>2 <g'' g'''>4~ |
  }
  \alternative {
    \volta 1 {
      <g'' g'''>8 r8 r4 |
    }
    \volta 2 {
      <g'' g'''>8 r8 r4 r4 |
    }
  }

  % Section 2 (p.6 sys 2–3, quarter = 138, A major)
  \key a \major
  \tempo 4 = 138
  \repeat volta 2 {
    <cis'' e'' a'' cis'''>4\pp <b' d'' gis'' b''>4 <a' cis'' fis'' a''>4 |
    <gis' b' e''>4 <a' e''>8 <a' e''>8 <a' e''>8 r8 |
    <a' fis''>4 <a' e''>4 <fis' a' d''>4 |
    <e' a' cis''>2. |
    <cis'' e'' a'' cis'''>4 <b' d'' gis'' b''>4 <a' cis'' fis'' a''>4 |
    <gis' b' e''>4 <a' e''>8 <a' e''>8 <a' e''>8 r8 |
    <a' fis''>4 <a' e''>4 <e' gis' e''>4 |
  }
  \alternative {
    \volta 1 {
      <e' a' cis'' e''>2. |
    }
    \volta 2 {
      <e' a' cis'' e''>2 \tempo 4 = 152 <ais' bes' d'' f''!>4\sf~ |
    }
  }

  % Section 1 reprise (p.6 sys 3–4, quarter = 152, D minor)
  \key d \minor
  <ais' bes' d'' f''>8 r8 r4 <e'' g'' cis'''>4\sf~ |
  <e'' g'' cis'''>8\staccato r8 r4 <ais' bes' d'' f''>4\sf~ |
  <ais' bes' d'' f''>8\staccato r8 r4 <e'' g'' cis'''>4\sf~ |
  <e'' g'' cis'''>8\staccato r8 <d'' d'''>8\< <e'' e'''>8 <f'' f'''>8 <g'' g'''>8\! |
  <a'' a'''>2 \clef bass <gis b d'>4\sf~ |
  <<
    { \voiceOne a2.~ | a2.\accent | a2.\accent | a2.\accent | a2.\accent }
    \new Voice { \voiceTwo <d f>4\pp <d f>8 <d f>8 <d f>4 | <d f>4 <d f>4 <cis e>4 | <d f>4 <d f>8 <d f>8 <d f>4 | <d f>4 <d f>4 <d f>4 | <a, d>2 r4 }
  >> \clef treble |

  % Section 3 (p.6 sys 4–5, quarter = 138, leggiero)
  \tempo 4 = 138
  \repeat volta 2 {
    <a' f'' a''>4\arpeggio\sf\staccato <g' g''>4\staccato <f' f''>4\staccato |
    <<
      { \voiceOne e''4( d''8 a'8 d''8) r8 }
      \new Voice { \voiceTwo d''4 c''8 f'8 c''8 r8 }
    >> |
    <bes' g'' bes''>4\arpeggio\sf\staccato <a' a''>4\staccato <g' g''>4\staccato |
    <<
      { \voiceOne f''4( e''8 bes'8 e''8) r8 }
      \new Voice { \voiceTwo e''4 d''8 g'8 d''8 r8 }
    >> |
  }
  \alternative {
    \volta 1 {
      <a' f'' a''>4\arpeggio\sf\staccato <g' g''>4\staccato <f' f''>4\staccato |
      <<
        { \voiceOne d''4( c''8 g'8 c''8) r8 }
        \new Voice { \voiceTwo c''4 bes'8 e'8 bes'8 r8 }
      >> |
    }
    \volta 2 {
      <a' f'' a''>4\arpeggio\staccato <a' d''>4\accent\> <a' d''>4\accent\! |
    }
  }

  % Coda (p.7 sys 1, quarter = 152)
  <a' d'' f''>2\marcato \tempo 4 = 152 <ais' bes' d'' f''>4\sf~ |
  <ais' bes' d'' f''>8 r8 r4 <e'' g'' cis'''>4\sf~ |
  <e'' g'' cis'''>8 r8 r4 <ais' bes' d'' f''>4\sf~ |
  <ais' bes' d'' f''>8 r8 r4 <e'' g'' cis'''>4\sf~ |
  <e'' g'' cis'''>8 r8 <d'' d'''>8\ff\marcato <e'' e'''>8\marcato <f'' f'''>8\marcato <g'' g'''>8\marcato |
  <a'' a'''>4 r4 \clef bass <gis b d'>4\sf~ |
  <gis b d'>8 r8\fermata r4 \bar "|."
}

leftHand = {
  \clef bass
  \key d \minor
  \time 3/4

  % Section 1
  \repeat volta 2 {
    \partial 4 <ais bes d' f'>4~ |
    <ais bes d' f'>8 r8 a,8\sustainOn r8\sustainOff <a cis' e' g'>4~ |
    <a cis' e' g'>8\staccato r8 a,8\sustainOn r8\sustainOff <ais bes d' f'>4~ |
    <ais bes d' f'>8\staccato r8 a,8\sustainOn r8\sustainOff <a cis' e' g'>4~ |
    <a cis' e' g'>8\staccato r8 \clef treble <g! b d'>4 <f a c'>4 |
    <f! a d'>2 <g bes ees'>4~ |
  }
  \alternative {
    \volta 1 {
      <g bes ees'>8 r8 r4 |
    }
    \volta 2 {
      <g bes ees'>8 r8 r4 r4 \clef bass |
    }
  }

  % Section 2 (A major)
  \key a \major
  \repeat volta 2 {
    <a,, a,>4 <b,, b,>4 <cis, cis>4 |
    <e, e>4 <cis cis'>8 <cis cis'>8 <cis cis'>8 r8 |
    <d d'>4 <cis cis'>4 <b, b>4 |
    <a, a>4 <gis, gis>8 <fis, fis>8 <e, e>8 r8 |
    <a,, a,>4 <b,, b,>4 <cis, cis>4 |
    <e, e>4 <cis cis'>8 <cis cis'>8 <cis cis'>8 r8 |
    <d d'>4 <cis cis'>4 <b, b>4 |
  }
  \alternative {
    \volta 1 {
      <a,, a,>2. |
    }
    \volta 2 {
      <a,, a,>2 <ais bes d' f'!>4~ |
    }
  }

  % Section 1 reprise (D minor)
  \key d \minor
  <ais bes d' f'>8 r8 a,8 r8 <a cis' e' g'>4~ |
  <a cis' e' g'>8\staccato r8 a,8 r8 <ais bes d' f'>4~ |
  <ais bes d' f'>8\staccato r8 a,8 r8 <a cis' e' g'>4~ |
  <a cis' e' g'>8\staccato r8 <d d'>8 <e e'>8 <f f'>8 <g g'>8 |
  <a, a>2 <a,, a,>4~ |
  <<
    { \voiceOne d2. | bes,2. | a,2. | <g, gis,>2. | d2 r4 }
    \new Voice { \voiceTwo a,,2.~ | a,,2.~ | a,,2.~ | a,,2.~ | a,,2 r4 }
  >> |

  % Section 3 (leggiero)
  \repeat volta 2 {
    <a d' f'>2^\markup { \italic "leggiero" }\mf d4\staccato |
    <bes d' g'>2 cis4\staccato |
    <a d' g'>2 e4\staccato |
    <bes d' a'>2 e4\staccato |
  }
  \alternative {
    \volta 1 {
      <a d' a'>2 f4\staccato |
      <d' f'>2 d4\staccato |
    }
    \volta 2 {
      r4 \clef treble <a f'>4\accent <b g'>4\accent |
    }
  }

  % Coda
  <f' a'>2\marcato \clef bass <ais bes d' f'>4~ |
  <ais bes d' f'>8 r8 a,8 r8 <a cis' e' g'>4~ |
  <a cis' e' g'>8 r8 a,8 r8 <ais bes d' f'>4~ |
  <ais bes d' f'>8 r8 a,8 r8 <a cis' e' g'>4~ |
  <a cis' e' g'>8 r8 <d d'>8\marcato <e e'>8\marcato <f f'>8\marcato <g g'>8\marcato |
  <a, a>4 r4 <a,, a,>4~ |
  <a,, a,>8 r8\fermata r4 \bar "|."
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
    \tempo 4 = 152
  }
}
