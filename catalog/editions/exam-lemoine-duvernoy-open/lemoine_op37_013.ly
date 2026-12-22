\version "2.26.0"

\header {
  title = "Études enfantines, Op. 37 — No. 13"
  composer = "Henry Lemoine (1786-1854)"
  tagline = ##f
}

rh = {
  \clef treble
  \key g \major
  \time 3/4
  \tempo "Mouvement de Valse" 4 = 152

  % System 1 (p. 12)
  <g'' b''>8(\mf c''' d'''8-.) r8 r4 | % m.1
  <d'' g''>8( a'' b''8-.) r8 r4 | % m.2
  <d'' a''>8( b'' c'''8-.) r8 r4 | % m.3
  <d'' fis''>8( g'' a''8-.) r8 r4 | % m.4
  <g'' b''>8( c''' d'''8-.) r8 r4 | % m.5
  <d'' g''>8( a'' b''8-.) r8 r4 | % m.6
  <d'' fis''>8( g'' a''8-.) r8 <a' cis''>4\( | % m.7

  % System 2 (p. 12)
  e''8\)(\> d'' cis'' d'' cis'' d''\!) | % m.8
  e''8(\p d'' cis'' d'' cis'' d'') | % m.9
  cis''8(\< d'' e'' fis'' g'' a''\!) | % m.10
  <g'' b''>8(\mf c''' d'''8-.) r8 r4 | % m.11
  <d'' g''>8( a'' b''8-.) r8 r4 | % m.12
  <d'' a''>8( b'' c'''8-.) r8 r4 | % m.13
  <d'' fis''>8( g'' a''8-.) r8 r4 | % m.14
  <g'' b''>8(_\markup { \italic "cresc." } c''' d'''8-.) r8 r4 | % m.15

  % System 3 left (p. 12)
  <d'' g''>8( a'' b''8-.) r8 r4 | % m.16
  <d'' a''>8(\f b'' c'''8-.) r8 <d'' fis''>4->( | % m.17
  g''8-.) r8 r4 r4 | % m.18

  % Section B — Repeat volta 2 (System 3 right through System 6)
  \repeat volta 2 {
    <d'' a''>8(\p g'' fis''8-.) r8 r4 | % m.19
    <a' fis''>8( e'' d''8-.) r8 r4 | % m.20
    <a' g''>8( fis'' e''8-.) r8 r4 | % m.21
    <a' e''>8( d'' cis''8-.) r8 r4 | % m.22
    <d'' a''>8( g'' fis''8-.) r8 r4 | % m.23

    % System 4 (p. 12)
    <a' fis''>8( e'' d''8-.) r8 r4 | % m.24
    <a' g''>8( fis'' e''8-.) r8 <a' fis''>8( e'' | % m.25
    d''8-.) r8 gis'8(\< a' \acciaccatura { cis''8 } b'8 a'\!) | % m.26
    a''8(\f g'' fis''8-.) r8 r4 | % m.27
    <a' fis''>8( e'' d''8-.) r8 r4 | % m.28
    <a' g''>8( fis'' e''8-.) r8 r4 | % m.29
    <a' e''>8( d'' cis''8-.) r8 r4 | % m.30
    <d'' a''>8( g'' fis''8-.) r8 r4 | % m.31

    % System 5 (p. 12)
    <a' fis''>8( e'' d''8-.) r8 r4 | % m.32
    <a' g''>8( fis'' e''8-.) r8 <a' fis''>8( e'' | % m.33
    d''8-.) r8 d''8(_\markup { \italic "dim." } cis'' d'' cis'' | % m.34
    \acciaccatura { e''8 } d''8 cis'' d'' cis'' d'' cis'' | % m.35
    d''8-.) r8 e''8( fis'' g'' a'') | % m.36
    <g'' b''>8(\p c''' d'''8-.) r8 r4 | % m.37
    <d'' g''>8( a'' b''8-.) r8 r4 | % m.38
    <d'' a''>8( b'' c'''8-.) r8 r4 | % m.39

    % System 6 left (p. 12)
    <d'' fis''>8( g'' a''8-.) r8 r4 | % m.40
    <g'' b''>8(_\markup { \italic "cresc." } c''' d'''8-.) r8 r4 | % m.41
    <d'' g''>8( a'' b''8-.) r8 r4 | % m.42
    <d'' a''>8( b'' c'''8-.) r8 <d'' fis''>4( | % m.43

    \alternative {
      \volta 1 {
        g''8-.) r8 r4 r4 | % m.44a
      }
      \volta 2 {
        g''8-. r8 a''8(\p g'' fis'' g'' | % m.44b
      }
    }
  }

  % Coda — System 6 right (p. 12)
  a''8 g'' fis'' g'' a'' b'' | % m.45
  c'''8 d''' e''' d''' c''' b'' | % m.46

  % System 7 (p. 12)
  a''8 g'' fis'' g'' a'' fis'' | % m.47
  g''8-.) r8 a''8( g'' fis'' g'' | % m.48
  a''8_\markup { \italic "cresc." } g'' fis'' g'' a'' b'' | % m.49
  c'''8 d''' e''' d''' c''' b'' | % m.50
  a''8 g'' fis'' g'' a'' fis'' | % m.51
  g''8-.) r8 a''8(\f g'' fis'' e'' | % m.52
  d''8-.) r8 d''8( c'' b' a' | % m.53
  g'8-.) r8 a''8( g'' fis'' e'' | % m.54

  % System 8 (p. 13)
  d''8-.) r8 d''8( c'' b' a' | % m.55
  g'8-.) r8 fis'8(\f a' d' a' | % m.56
  g'8-.) r8 fis'8( a' d' a' | % m.57
  g'8-.) r8 fis''8(\p a'' d'' a'' | % m.58
  g''8-.) r8 fis''8( a'' d'' a'' | % m.59
  g''8-.) r8 r4 r4 | % m.60
  <g' b'>2 r4 | % m.61
  <b g'>2.\fermata | % m.62
  \bar "|."
}

lh = {
  \clef bass
  \key g \major
  \time 3/4

  % System 1 (p. 12)
  g,8-. r8 d4( <g b>8-.) r8 | % m.1
  g,8-. r8 d4( <g b>8-.) r8 | % m.2
  fis,8-. r8 d4( <a c'>8-.) r8 | % m.3
  d,8-. r8 d4( <a c'>8-.) r8 | % m.4
  g,8-. r8 d4( <g b>8-.) r8 | % m.5
  g,8-. r8 d4( <g b>8-.) r8 | % m.6
  a,8-. r8 \clef treble << { \voiceOne r4 <e' g'>4( } \new Voice { \voiceTwo a2 } >> \oneVoice | % m.7

  % System 2 (p. 12)
  <d' fis'>2.) | % m.8
  R2. | % m.9
  R2. | % m.10
  \clef bass
  g,8-. r8 d4( <g b>8-.) r8 | % m.11
  g,8-. r8 d4( <g b>8-.) r8 | % m.12
  fis,8-. r8 d4( <a c'>8-.) r8 | % m.13
  d,8-. r8 d4( <a c'>8-.) r8 | % m.14
  g,8-. r8 d4( <g b>8-.) r8 | % m.15

  % System 3 left (p. 12)
  g,8-. r8 d4( <g b>8-.) r8 | % m.16
  d,8-. r8 d4( <a c'>4 | % m.17
  <g b>8-.) r8 g,8-. r8 r4 | % m.18

  % Section B — Repeat volta 2
  \repeat volta 2 {
    d8-. r8 a4( <d' fis'>8-.) r8 | % m.19
    d8-. r8 a4( <d' fis'>8-.) r8 | % m.20
    cis8-. r8 a4( <e' g'>8-.) r8 | % m.21
    a,8-. r8 a4( <e' g'>8-.) r8 | % m.22
    d8-. r8 a4( <d' fis'>8-.) r8 | % m.23

    % System 4 (p. 12)
    d8-. r8 a4( <d' fis'>8-.) r8 | % m.24
    a,8-. r8 a4( <cis' g'>4 | % m.25
    <d' fis'>8-.) r8 r4 r4 | % m.26
    d8-. r8 a4( <d' fis'>8-.) r8 | % m.27
    d8-. r8 a4( <d' fis'>8-.) r8 | % m.28
    cis8-. r8 a4( <e' g'>8-.) r8 | % m.29
    a,8-. r8 a4( <e' g'>8-.) r8 | % m.30
    d8-. r8 a4( <d' fis'>8-.) r8 | % m.31

    % System 5 (p. 12)
    d8-. r8 a4( <d' fis'>8-.) r8 | % m.32
    a,8-. r8 a4( <cis' g'>4 | % m.33
    <d' fis'>8-.) r8 r4 r4 | % m.34
    R2. | % m.35
    R2. | % m.36
    g,8-. r8 d4( <g b>8-.) r8 | % m.37
    g,8-. r8 d4( <g b>8-.) r8 | % m.38
    fis,8-. r8 d4( <a c'>8-.) r8 | % m.39

    % System 6 left (p. 12)
    d,8-. r8 d4( <a c'>8-.) r8 | % m.40
    g,8-. r8 d4( <g b>8-.) r8 | % m.41
    g,8-. r8 d4( <g b>8-.) r8 | % m.42
    d,8-. r8 d4( <a c'>4 | % m.43

    \alternative {
      \volta 1 {
        <g b>8-.) r8 g,8-. r8 r4 | % m.44a
      }
      \volta 2 {
        <g b>8-. r8 r4 r4 | % m.44b
      }
    }
  }

  % Coda — System 6 right (p. 12)
  <g d' f'!>2.( | % m.45
  <g c' e'>2. | % m.46

  % System 7 (p. 12)
  <g c' es'>2. | % m.47
  <g b d'>8-.) r8 r4 r4 | % m.48
  <g d' f'!>2.( | % m.49
  <g c' e'>2. | % m.50
  <g c' es'>2. | % m.51
  <g b d'>8-.) r8 r4 r4 | % m.52
  <d fis c'>2.->( | % m.53
  <g b>8-.) r8 r4 r4 | % m.54

  % System 8 (p. 13)
  <d fis c'>2.->( | % m.55
  <g b>8-.) r8 <d a c'>2->( | % m.56
  <g b>8-.) r8 <d a c'>2->( | % m.57
  <g b>8-.) r8 <d a c'>2->( | % m.58
  <g b>8-.) r8 <d a c'>2->( | % m.59
  <g b>8-.) r8 r4 r4 | % m.60
  <g d'>2 r4 | % m.61
  <g, d>2._\fermata | % m.62
  \bar "|."
}

music = \new PianoStaff <<
  \new Staff = "rh" \rh
  \new Staff = "lh" \lh
>>

\score {
  \music
  \layout {}
}

\score {
  \unfoldRepeats \music
  \midi {
    \tempo 4 = 152
  }
}
