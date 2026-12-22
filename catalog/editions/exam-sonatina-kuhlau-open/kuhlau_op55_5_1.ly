\version "2.26.0"

\header {
  title = "Sonatina in D major, Op. 55 No. 5 — I. Tempo di marcia"
  composer = "Friedrich Kuhlau (1786–1832)"
  tagline = ##f
}

upper = {
  \clef treble
  \key d \major
  \time 4/4
  \tempo "Tempo di marcia"

  \partial 16*5
  a'16-.\p[ b'8.-. cis''16-.] | % m.0

  \repeat volta 2 {
    d''8.-.[ e''16-.] fis''4.. e''16-.[ d''8.-. cis''16-.] | % m.1
    b'8.-.[ dis''16-.] e''4.. d''16-.[ cis''8.-. b'16-.] | % m.2
    a'8.-.[ b'16-.] a'4.. g'16-.[ fis'8.-. e'16-.] | % m.3
    d'16[_\markup { \italic "cresc." } cis'16 d'16 e'16] fis'16[ g'16 a'16 b'16] cis''16[ d''16 e''16 fis''16] g''16[ a''16 b''16 cis'''16] | % m.4
    d'''8.-.[\mf e'''16-.] fis'''4.. e'''16-.[ d'''8.-. cis'''16-.] | % m.5
    b''8.-.[ dis'''16-.] e'''4.. d'''16-.[ cis'''8.-. b''16-.] | % m.6
    a''8[ a''16 cis'''16] b''16[ a''16 gis''16 fis''16] e''16[ dis''16 fis''16 e''16] d''16[_\markup { \italic "dim:" } cis''16 b'16 a'16] | % m.7
    a'8 r8 cis''2(\> d''16[ cis''16 b'16 a'16\!]) | % m.8
    gis'8 r8 f''4\>~ f''16\![ d''16 b'16 a'16] gis'16[ d''16 b'16 gis'16] | % m.9
    a'8[ r16 e''16] e''4.\> dis''16[ e''16\!] d''16[ cis''16 b'16 a'16] | % m.10
    gis'8[ r16 f''16] f''4\>~ f''16\![ d''16 b'16 a'16] gis'16[ d''16 b'16 gis'16] | % m.11
    a'16[_\markup { \italic "cresc." } e''16 cis''16 a'16] gis'16[ b'16 d''16 gis''16] a''16[ e''16 cis''16 a'16] gis'16[ b'16 d''16 gis''16] | % m.12
  }
  \alternative {
    {
      a''16[ a'16 cis''16 e''16] a''16[ a'16 cis''16 e''16] a''8.[\p a'16-.] b'8.-.[ cis''16-.] | % m.13a
    }
    {
      a''16[ a'16 cis''16 e''16] a''16[ a'16 cis''16 e''16] a''8.[_\markup { \italic "dim:" } g''16] fis''8.[ e''16] | % m.13b
    }
  }

  \repeat volta 2 {
    dis''8.-.[ e''16-.] fis''4.. b'16-.[ cis''8.-. dis''16-.] | % m.14
    e''8.-.[ fis''16-.] g''4. b''16[ a''16] g''16[ fis''16 e''16 d''16] | % m.15
    cis''8.-.[ d''16-.] e''4.. a'16-.[ b'8.-. cis''16-.] | % m.16
    d''8.-.[ e''16-.] fis''4. fis''16[_\markup { \italic "leggiere." } e''16] d''16[ cis''16 b'16 a'16] | % m.17
    g'8[ e''16 d''16] cis''16[ b'16 a'16 g'16] fis'8[ d'''16 cis'''16] b''16[ a''16 g''16 fis''16] | % m.18
    e''8[ cis'''16 b''16] a''16[ g''16 fis''16 e''16] d''8[ fis''16 e''16] d''16[ cis''16 b'16 a'16] | % m.19
    g'8[ e''16 d''16] cis''16[ b'16 a'16 g'16] fis'8[ d'''16 cis'''16] b''16[ a''16 g''16 fis''16] | % m.20
    e''8[ cis'''16 b''16] a''16[ g''16 fis''16 e''16] d''8[_\markup { \italic "cresc." } b''16 a''16] g''16[ fis''16 e''16 d''16] | % m.21
    cis''16[ b'16 a'16 g'16] fis'16[ e'16 d'16 cis'16] d'16[ d'16 fis'16 a'16] d''16[ a'16 fis'16 d'16] | % m.22
    cis'16[ a16 b16 cis'16] d'16[ e'16 fis'16 gis'16] a'16[ b'16 cis''16 d''16] e''16[ fis''16 gis''16 a''16] | % m.23
    <b' gis''>4\f <b' gis''>8.[ <b' gis''>16] <b' gis''>4 <b' gis''>4 | % m.24
    a''16[ a'16 b'16 cis''16] d''16[ e''16 fis''16 gis''16] a''16[ b''16 cis'''16 d'''16] e'''16[ fis'''16 gis'''16 a'''16] | % m.25
    <b'' gis'''>4 <b'' gis'''>8.[ <b'' gis'''>16] <b'' gis'''>4 <b'' gis'''>4 | % m.26
    a''16[ a'''16 gis'''16 fis'''16] e'''16[ d'''16 cis'''16 b''16] a''16[ gis''16 fis''16 e''16] d''16[ cis''16 b'16 a'16] | % m.27
    gis'16[ fis'16 e'16 d'16] cis'16[ b16 a16 gis16] a16[ ais16 b16 bis16] cis'16[ d'16 dis'16 e'16] | % m.28
    eis'16[ fis'16 g'16 gis'16] a'16[ ais'16 b'16 bis'16] cis''16[ d''16 dis''16 e''16] eis''16[ fis''16 g''16 gis''16] | % m.29
    a''8.-.[_\markup { \italic "dim:" } ais''16-.] b''8.-.[ a''16-.] g''8.-.[ fis''16-.] e''8.-.[ d''16-.] | % m.30
    cis''8.-.[ e''16-.] g''8.-.[ e''16-.] cis''8.-.[ a'16-.] b'8.-.[ cis''16-.] | % m.31
    d''8.-.[\p e''16-.] fis''4.. e''16-.[ d''8.-. cis''16-.] | % m.32
    b'8.-.[ dis''16-.] e''4.. d''16-.[ cis''8.-. b'16-.] | % m.33
    a'8.-.[ b'16-.] a'4.. g'16-.[ fis'8.-. e'16-.] | % m.34
    d'16[_\markup { \italic "cresc." } cis'16 d'16 e'16] fis'16[ g'16 a'16 b'16] cis''16[ d''16 e''16 fis''16] g''16[ a''16 b''16 cis'''16] | % m.35
    d'''8.-.[\mf e'''16-.] fis'''4.. e'''16-.[ d'''8.-. cis'''16-.] | % m.36
    b''8.-.[ d'''16-.] g'''4~ g'''16[ fis'''16 e'''16 d'''16] cis'''16[ b''16 a''16 gis''16] | % m.37
    b''16[ a''16 g''16 fis''16] e''16[ d''16 cis''16 b'16] a'16[ gis'16 b'16 a'16] g'16[_\markup { \italic "dim:" } fis'16 e'16 d'16] | % m.38
    d'8 r8 fis'2(\> g'16[ fis'16 e'16 d'16\!]) | % m.39
    cis'8 r8 bes'4\>~ bes'16\![ g'16 e'16 d'16] cis'16[ g'16 e'16 cis'16] | % m.40
    d'8[ r16 a''16] a''4.\> gis''16[ a''16\!] g''16[ fis''16 e''16 d''16] | % m.41
    cis''8[ r16 bes''16] bes''4\>~ bes''16\![ g''16 e''16 d''16] cis''16[ g''16 e''16 cis''16] | % m.42
    d''16[_\markup { \italic "cresc." } a''16 fis''16 d''16] cis''16[ e''16 g''16 cis'''16] d'''16[ a''16 fis''16 d''16] cis''16[ e''16 g''16 cis'''16] | % m.43
    d'''8[\f a''16 fis''16] d''16[ a''16 fis''16 d''16] a'16[ fis''16 d''16 a'16] fis'16[ d''16 a'16 fis'16] | % m.44
  }
  \alternative {
    {
      d'8.[ a''16] a''4..\> g''16\![_\markup { \italic "dim:" } fis''8. e''16] | % m.45a
    }
    {
      d'4 <fis a d'>8.[ <fis a d'>16] <fis a d'>4 <fis a d'>4 | % m.45b
      <fis a d'>4 r4 <a' d'' fis''>4 r4 | % m.46b
      <fis a d'>4 r4 r2 \bar "|." | % m.47b
    }
  }
}

lower = {
  \clef bass
  \key d \major
  \time 4/4

  \partial 16*5
  r16 r4 | % m.0

  \repeat volta 2 {
    <d fis a>4-. <d fis a>8.-.[ <d fis a>16-.] <d fis a>4-. <d fis a>4-. | % m.1
    <e g b>4-. <e g b>8.-.[ <e g b>16-.] <e g b>4-. <e g b>4-. | % m.2
    <e g a>4-. <e g a>8.-.[ <e g a>16-.] <e g a>4-. <e g a>4-. | % m.3
    <d fis a>4-. r4 r2 \clef treble | % m.4
    <d' fis' a'>4-. <d' fis' a'>8.-.[ <d' fis' a'>16-.] <d' fis' a'>4-. <d' fis' a'>4-. | % m.5
    <d' e' gis'>4-. <d' e' gis'>8.-.[ <d' e' gis'>16-.] <d' e' gis'>4-. <d' e' gis'>4-. | % m.6
    <cis' e' a'>4-. r4 \clef bass <e e'>4 r4 | % m.7
    <a cis'>8[ e' <a cis'> e'] <a cis'>8[ e' <a cis'> e'] | % m.8
    <b d'>8[ f' <b d'> f'] <b d'>8[ f' <b d'> f'] | % m.9
    <a cis'>8[ e' <a cis'> e'] <a cis'>8[ e' <a cis'> e'] | % m.10
    <b d'>8[ f' <b d'> f'] <b d'>8[ f' <b d'> f'] | % m.11
    <a cis'>8[ e' <b d'> f'] <a cis'>8[ e' <b d'> f'] | % m.12
  }
  \alternative {
    {
      <a cis'>8[ e' <a cis'> e'] <a cis'>4 r4 | % m.13a
    }
    {
      <a cis'>8[ e' <a cis'> e'] <a cis'>4 r4 | % m.13b
    }
  }

  \repeat volta 2 {
    r4 <a b dis'>8.-.[ <a b dis'>16-.] <a b dis'>4-. r4 | % m.14
    r4 <g b e'>8.-.[ <g b e'>16-.] <g b e'>4-. r4 | % m.15
    r4 <g a cis'>8.-.[ <g a cis'>16-.] <g a cis'>4-. r4 | % m.16
    r4 <fis a d'>8.-.[ <fis a d'>16-.] <fis a d'>4-. r4 | % m.17
    cis8[ a e a] d8[ a fis a] | % m.18
    g8[ cis' a cis'] fis8[ d' a d'] | % m.19
    cis8[ a e a] d8[ a fis a] | % m.20
    g8[ cis' a cis'] fis8[ d' a d'] | % m.21
    e8[ a g a] fis8[ a d a] | % m.22
    a,4 r4 r2 | % m.23
    <b d' f'>4 <b d' f'>8.[ <b d' f'>16] <b d' f'>4 <b d' f'>4 | % m.24
    <a cis' e'>4 r4 r2 \clef treble | % m.25
    <b' d'' f''>4 <b' d'' f''>8.[ <b' d'' f''>16] <b' d'' f''>4 <b' d'' f''>4 | % m.26
    <a' cis'' e''>4 r4 r2 | % m.27
    R1 | % m.28
    R1 | % m.29
    R1 | % m.30
    R1 \clef bass | % m.31
    <d fis a>4-. <d fis a>8.-.[ <d fis a>16-.] <d fis a>4-. <d fis a>4-. | % m.32
    <e g b>4-. <e g b>8.-.[ <e g b>16-.] <e g b>4-. <e g b>4-. | % m.33
    <e g a>4-. <e g a>8.-.[ <e g a>16-.] <e g a>4-. <e g a>4-. | % m.34
    <d fis a>4-. r4 r2 \clef treble | % m.35
    <d' fis' a'>4-. <d' fis' a'>8.-.[ <d' fis' a'>16-.] <d' fis' a'>4-. <d' fis' a'>4-. | % m.36
    <g' b'>4-. <g' b'>8.-.[ <g' b'>16-.] <g' b'>4-. <g' b'>4-. | % m.37
    <g g'>4-. r4 \clef bass <a, a>4 r4 | % m.38
    <d fis>8[ a <d fis> a] <d fis>8[ a <d fis> a] | % m.39
    <e g>8[ bes <e g> bes] <e g>8[ bes <e g> bes] | % m.40
    <d fis>8[ a <d fis> a] <d fis>8[ a <d fis> a] | % m.41
    <e g>8[ bes <e g> bes] <e g>8[ bes <e g> bes] | % m.42
    <d fis>8[ a <e g> bes] <d fis>8[ a <e g> bes] | % m.43
    <d fis a>2 <d fis a>4 <d fis a>4 | % m.44
  }
  \alternative {
    {
      <d fis a>4 r4 r2 | % m.45a
    }
    {
      <d fis a>4 <d, d>8.[ <d, d>16] <d, d>4 <d, d>4 | % m.45b
      <d, d>4 r4 <d d'>4 r4 | % m.46b
      <d, d>4 r4 r2 \bar "|." | % m.47b
    }
  }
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
    \tempo 4 = 108
  }
}
