\version "2.26.0"

\header {
  title = "Papillons, Op. 2 — No. 4"
  subtitle = "Presto"
  composer = "Robert Schumann (1810-1856)"
  opus = "Op. 2, No. 4"
  source = "Augener's Edition No. 6220 (London, 1900, rev. O. Thümer)"
  tagline = ##f
}

rightHand = {
  \clef treble
  \key a \major
  \time 3/8

  \repeat volta 2 {
    % m.1–2
    <cis'' cis'''>4\p <cis'' cis'''>8 |
    <cis'' cis'''>8.\< <cis'' cis'''>16 <cis'' cis'''>8\! |
    % m.3–4
    << { \voiceOne fis'''4.~ | fis'''4. } \new Voice { \voiceTwo fis''4\sf fis''8 | fis''4\> fis''8\! } >> |
    % m.5–7
    <e'' e'''>8\arpeggio <cis'' cis'''>8 <ais' ais''>8 |
    <b' b''>4. |
    <b' b''>8. <cis'' cis'''>16 <b' b''>8 |
    % m.8
    <e' e''>4. |
    % m.9–10
    <cis'' cis'''>4 <cis'' cis'''>8 |
    <cis'' cis'''>8. <cis'' cis'''>16 <cis'' cis'''>8 |
    % m.11–12
    <fis'' fis'''>4\cresc <gis'' gis'''>8 |
    <a'' a'''>4 <b'' b'''>8 |
    % m.13–15
    <cis''' cis''''>4\f <cis''' cis''''>8 |
    <cis''' cis''''>8. <cis''' cis''''>16 <cis''' cis''''>8 |
    <cis''' cis''''>4.\>( |
  }
  \alternative {
    \volta 1 {
      % m.16a
      <fis'' fis'''>4.\!) |
    }
    \volta 2 {
      % m.16b
      <fis'' fis'''>8\repeatTie r8 cis''8\p( |
    }
  }

  % Section B (m.17–33)
  % m.17–19
  <bis' gis''>8) r8 fis''8( |
  <dis'' b''!>8) r8 a''8( |
  <fis'' d'''!>8) r8
  << { \voiceOne a''8\accent~ } \new Voice { \voiceTwo r8 } >> |
  % m.20–24
  <<
    { \voiceOne a''4 a''8\accent~ | a''4 a''8\accent~ | a''4 a''8\accent~ | a''4 a''8\accent~ | a''4 c'''!8~ }
    \new Voice { \voiceTwo b'8 r8 bis'8 | cis''8 r8 cis''8 | d''8 r8 d''8 | dis''8 r8 dis''8 | dis''8 r8 e''8~ }
  >> |
  % m.25–28
  <e'' c''' >8 r8 cis''8( |
  <bis' fis''>8) r8 gis''8( |
  <dis'' b''!>8) r8 b''8( |
  <eis'' d'''!>8) r8 <gis'' d'''>8~ |
  % m.29–32
  <gis'' d'''>8 r8 <g'' c'''!>8( |
  <gis'' c''' >8) r8 <gis'' b''>8( |
  <gis'' b''>8) r8 <gis'' b''>8( |
  <gis'' b''>4 <fis'' a''>8) |
  % m.33 (fermata)
  <eis'' gis''>4.\fermata |

  % Section A' — a tempo (m.34–49)
  % m.34–35
  <cis'' cis'''>4^\markup { \italic "a tempo" }\p <cis'' cis'''>8 |
  <cis'' cis'''>8.\< <cis'' cis'''>16 <cis'' cis'''>8\! |
  % m.36–37
  << { \voiceOne fis'''4.~ | fis'''4. } \new Voice { \voiceTwo fis''4\sf fis''8 | fis''4\> fis''8\! } >> |
  % m.38–40
  <e'' e'''>8\arpeggio <cis'' cis'''>8 <ais' ais''>8 |
  <b' b''>4. |
  <b' b''>8. <cis'' cis'''>16 <b' b''>8 |
  % m.41
  <e' e''>4. |
  % m.42–43
  <cis'' cis'''>4 <cis'' cis'''>8 |
  <cis'' cis'''>8. <cis'' cis'''>16 <cis'' cis'''>8 |
  % m.44–45
  <fis'' fis'''>4\cresc <gis'' gis'''>8 |
  <a'' a'''>4 <b'' b'''>8 |
  % m.46–49
  <cis''' cis''''>4 <cis''' cis''''>8 |
  <cis''' cis''''>8.\ff <cis''' cis''''>16 <cis''' cis''''>8 |
  <cis''' cis''''>4.( |
  <fis'' fis'''>8) r8 r8 \bar "|."
}

leftHand = {
  \clef bass
  \key a \major
  \time 3/8

  \repeat volta 2 {
    % m.1–2
    a,8 r8 <a cis'>8 |
    <a cis'>4 <a cis'>8 |
    % m.3–4 (Augener p.3 prints d'4.; compare p.4 m.36 fis'4.)
    << { \voiceOne d'4.~ | d'4. } \new Voice { \voiceTwo <a cis'>4 <a cis'>8 | <a cis'>4 <a cis'>8 } >> |
    % m.5–7
    <fis ais cis' g'!>8\arpeggio r8 fis8 |
    <fis b d' fis'>8 r8 fis8 |
    <fis b d'>4 <f! g! b d'>8 |
    % m.8
    << { \voiceOne gis4 b8 } \new Voice { \voiceTwo <e d'>4. } >> |
    % m.9–10
    a,8 r8 <a cis'>8 |
    <a cis'>4 <a cis'>8 |
    % m.11–12
    \clef treble
    <a cis' fis'>4 <a cis' gis'>8 |
    <a cis' a'>4 <a cis' b'>8 |
    % m.13–15
    \clef bass
    cis4 <cis' eis' gis'>8 |
    <cis' eis' gis'>4 <cis' eis' gis'>8 |
    fis,4 <ais cis' fis' ais'>8~ |
  }
  \alternative {
    \volta 1 {
      % m.16a
      <ais cis' fis' ais'>4. |
    }
    \volta 2 {
      % m.16b
      <ais cis' fis' ais'>8\repeatTie r8 r8 |
    }
  }

  % Section B (m.17–33)
  % m.17–19
  r8 \clef treble <cis' a'!>8\staccato r8 |
  r8 <b! fis'>8\staccato r8 |
  r8 <a fis'>8\staccato r8 |
  % m.20–24
  r8 <b d'>8\staccato r8 |
  r8 <c'! e'>8\staccato r8 |
  r8 <d' fis'>8\staccato r8 |
  r8 <c'! e'>8\staccato r8 |
  r8 <c'! e'>8\staccato r8 |
  % m.25–28
  r8 <d' fis'>8\staccato r8 |
  r8 <ais fis'>8\staccato r8 |
  r8 <a! e'>8\staccato r8 |
  r8 <g! f'!>8\staccato r8 |
  % m.29–32
  r8 <f c' e'>8\staccato r8 |
  r8 <gis d'>8\staccato r8 |
  r8^\markup { \italic "ritenuto" } <fis' a'>8( <gis' b'>8 |
  <fis' a'>4 <e' gis'>8 |
  % m.33 (fermata)
  <cis' gis'>4.\fermata) |

  % Section A' — a tempo (m.34–49)
  \clef bass
  % m.34–35
  a,8 r8 <a cis'>8 |
  <a cis'>4 <a cis'>8 |
  % m.36–37 (Augener p.4 prints fis'4. in treble clef)
  \clef treble
  << { \voiceOne fis'4.~ | fis'4. } \new Voice { \voiceTwo <a cis'>4 <a cis'>8 | <a cis'>4 <a cis'>8 } >> |
  % m.38–40
  \clef bass
  <fis ais cis' g'!>8\arpeggio r8 fis8 |
  <fis b d' fis'>8 r8 fis8 |
  <fis b d'>4 <f! g! b d'>8 |
  % m.41
  << { \voiceOne gis4 b8 } \new Voice { \voiceTwo <e d'>4. } >> |
  % m.42–43
  a,8 r8 <a cis'>8 |
  <a cis'>4 <a cis'>8 |
  % m.44–45
  \clef treble
  <a cis' fis'>4 <a cis' gis'>8 |
  <a cis' a'>4 <a cis' b'>8 |
  % m.46–49
  \clef bass
  cis4 <cis' eis' gis'>8 |
  <cis' eis' gis'>4 <cis' eis' gis'>8 |
  fis,4 <ais cis' fis' ais'>8~ |
  <ais cis' fis' ais'>8 r8 r8 \bar "|."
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
    \tempo 4. = 108
  }
}
