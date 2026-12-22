\version "2.26.0"

\header {
  title = "Allegrezza"
  subtitle = "12 Études brillantes et mélodiques, Op. 105, No. 9"
  composer = "Friedrich Burgmüller (1806-1874)"
  source = "IMSLP, 12 Études brillantes et mélodiques, Op. 105"
  tagline = ##f
}

global = {
  \key e \major
  \time 2/4
  \tempo "Allegretto non troppo" 4 = 88
}

right = {
  \global
  \clef treble

  % m. 1 (p. 1, sys 1)
  <gis' gis''>16-. <gis' gis''>-. <gis' gis''>-. <gis' gis''>-.
  <gis' gis''>-. <a' a''>-. <ais' ais''>-. <b' b''>-. |
  % m. 2
  <cis'' cis'''>16( <b' b''>-.) <b' b''>-. <b' b''>-.
  <b' b''>-. <cis'' cis'''>-. <dis'' dis'''>-. <e'' e'''>-. |
  % m. 3
  <e'' e'''>16( <dis'' dis'''>-.) <dis'' dis'''>-. <dis'' dis'''>-.
  <dis'' dis'''>-. <e'' e'''>-. <eis'' eis'''>-. <fis'' fis'''>-. |
  % m. 4 (p. 1, sys 2)
  <fis'' fis'''>16-. <e'' e'''>-. <dis'' dis'''>-. <cis'' cis'''>-.
  <b' b''>-. <a' a''>-. <ais' ais''>-. <a' a''>-. |
  % m. 5
  <gis' gis''>16-. <gis' gis''>-. <gis' gis''>-. <gis' gis''>-.
  <gis' gis''>-. <a' a''>-. <ais' ais''>-. <b' b''>-. |
  % m. 6
  <cis'' cis'''>16( <b' b''>-.) <b' b''>-. <b' b''>-.
  <b' b''>-. <cis'' cis'''>-. <dis'' dis'''>-. <e'' e'''>-. |

  % m. 7 (p. 2, sys 1)
  <dis'' dis'''>16( <cis'' cis'''>-.) <cis'' cis'''>-. <cis'' cis'''>-.
  <cis'' cis'''>-. <dis'' dis'''>-. <e'' e'''>-. <eis'' eis'''>-. |
  % m. 8
  <gis'' gis'''>16-. <a' a''>-. <a' a''>-. <a' a''>-.
  <gis' gis''>-. <a' a''>-. <cis'' cis'''>-. <b' b''>-. |
  % m. 9
  <gis' gis''>16-.^\markup { \italic "a tempo" } <gis' gis''>-. <gis' gis''>-. <gis' gis''>-.
  <gis' gis''>-. <a' a''>-. <ais' ais''>-. <b' b''>-. |
  % m. 10 (p. 2, sys 2)
  <cis'' cis'''>16( <b' b''>-.) <b' b''>-. <b' b''>-.
  <b' b''>-. <cis'' cis'''>-. <dis'' dis'''>-. <e'' e'''>-. |
  % m. 11
  <e'' e'''>16( <dis'' dis'''>-.) <dis'' dis'''>-. <dis'' dis'''>-.
  <dis'' dis'''>-. <e'' e'''>-. <dis'' dis'''>-. <cis'' cis'''>-. |
  % m. 12
  <cis'' cis'''>16( <bis' bis''>-.) <bis' bis''>-. <bis' bis''>-.
  <bis' bis''>-. <dis'' dis'''>-. <gis'' gis'''>-. <fis'' fis'''>-. |
  % m. 13 (p. 2, sys 3)
  <fis'' fis'''>16( <e'' e'''>-.) <e'' e'''>-. <e'' e'''>-.
  <dis'' dis'''>-. <e'' e'''>-. <fis'' fis'''>-. <gis'' gis'''>-. |
  % m. 14
  <b'' b'''>16-. <a'' a'''>-. <gis'' gis'''>-. <fis'' fis'''>-.
  <e'' e'''>-. <fis'' fis'''>-. <gis'' gis'''>-. <a'' a'''>-. |
  % m. 15
  <b'' b'''>16-. <b'' b'''>-. <a'' a'''>-. <fis'' fis'''>-.
  <dis'' dis'''>-. <b' b''>-. <a' a''>-. <fis' fis''>-. |
  % m. 16 (p. 2, sys 4)
  <e' e''>16-.^\markup { \italic "a tempo" } <gis' gis''>-. <b' b''>-. <dis'' dis'''>-.
  <e'' e'''>8 r8 |
  % m. 17
  <gis' gis''>16-. <gis' gis''>-. <gis' gis''>-. <gis' gis''>-.
  <gis' gis''>-. <a' a''>-. <ais' ais''>-. <b' b''>-. |
  % m. 18
  <cis'' cis'''>16( <b' b''>-.) <b' b''>-. <b' b''>-.
  <b' b''>-. <cis'' cis'''>-. <dis'' dis'''>-. <e'' e'''>-. |
  % m. 19 (p. 2, sys 5)
  <e'' e'''>16( <dis'' dis'''>-.) <dis'' dis'''>-. <dis'' dis'''>-.
  <dis'' dis'''>-. <e'' e'''>-. <eis'' eis'''>-. <fis'' fis'''>-. |
  % m. 20
  <fis'' fis'''>16-. <e'' e'''>-. <dis'' dis'''>-. <cis'' cis'''>-.
  <b' b''>-. <a' a''>-. <ais' ais''>-. <a' a''>-. |
  % m. 21
  <gis' gis''>16-. <gis' gis''>-. <gis' gis''>-. <gis' gis''>-.
  <gis' gis''>-. <a' a''>-. <ais' ais''>-. <b' b''>-. |

  % m. 22 (p. 3, sys 1)
  <cis'' cis'''>16( <b' b''>-.) <b' b''>-. <b' b''>-.
  <b' b''>-. <cis'' cis'''>-. <dis'' dis'''>-. <e'' e'''>-. |
  % m. 23
  <dis'' dis'''>16( <cis'' cis'''>-.) <cis'' cis'''>-. <cis'' cis'''>-.
  <cis'' cis'''>-. <dis'' dis'''>-. <e'' e'''>-. <eis'' eis'''>-. |
  % m. 24
  <gis'' gis'''>16-. <a' a''>-. <a' a''>-. <a' a''>-.
  <gis' gis''>-. <a' a''>-. <cis'' cis'''>-. <b' b''>-. |
  % m. 25 (p. 3, sys 2)
  <gis' gis''>16-.^\markup { \italic "a tempo" } <gis' gis''>-. <gis' gis''>-. <gis' gis''>-.
  <gis' gis''>-. <a' a''>-. <ais' ais''>-. <b' b''>-. |
  % m. 26
  <cis'' cis'''>16( <b' b''>-.) <b' b''>-. <b' b''>-.
  <b' b''>-. <cis'' cis'''>-. <dis'' dis'''>-. <e'' e'''>-. |
  % m. 27
  <e'' e'''>16( <dis'' dis'''>-.) <dis'' dis'''>-. <dis'' dis'''>-.
  <dis'' dis'''>-. <e'' e'''>-. <dis'' dis'''>-. <cis'' cis'''>-. |
  % m. 28 (p. 3, sys 3)
  <cis'' cis'''>16( <bis' bis''>-.) <bis' bis''>-. <bis' bis''>-.
  <bis' bis''>-. <dis'' dis'''>-. <gis'' gis'''>-. <fis'' fis'''>-. |
  % m. 29
  <fis'' fis'''>16( <e'' e'''>-.) <e'' e'''>-. <e'' e'''>-.
  <dis'' dis'''>-. <e'' e'''>-. <fis'' fis'''>-. <gis'' gis'''>-. |
  % m. 30
  <b'' b'''>16-. <a'' a'''>-. <gis'' gis'''>-. <fis'' fis'''>-.
  <e'' e'''>-. <fis'' fis'''>-. <gis'' gis'''>-. <a'' a'''>-. |
  % m. 31 (p. 3, sys 4)
  <b'' b'''>16-. <b'' b'''>-. <a'' a'''>-. <fis'' fis'''>-.
  <dis'' dis'''>-. <b' b''>-. <a' a''>-. <fis' fis''>-. |
  % m. 32
  <e' e''>16-.^\markup { \italic "a tempo" } <gis' gis''>-. <b' b''>-. <dis'' dis'''>-.
  <e'' e'''>8 r8 |
  % m. 33
  <b' dis'' fis'' a''>2 |
  % m. 34 (p. 3, sys 5)
  <b' e'' b''>4( <cis'' e''>4) |
  % m. 35
  <a' dis'' fis''>2 |
  % m. 36
  <<
    {
      \voiceOne
      ais''8-4( gis''8-3 fis''8-4 e''8)
    }
    \new Voice {
      \voiceTwo
      <ais' e''>4. cis''16-1( e''16-2)
    }
  >> \oneVoice |

  % m. 37 (p. 4, sys 1)
  <cis'' e''>2 |
  % m. 38
  <b' e'' b''>4( <b' dis''>4) |
  % m. 39 (p. 4, sys 2)
  <b' dis'' a''>4.( <dis'' fis''>8-3) |
  % m. 40
  <ais' fis''>16-4-. <fis' fis''>16-5-. <fis' fis''>-. <fis' fis''>-.
  <fis' fis''>-. <fis' fis''>-. <fis' fis''>-. <fis' fis''>-. |
  % m. 41 (p. 4, sys 3)
  <g' g''>16-. <g' g''>-. <g' g''>-. <g' g''>-.
  <g' g''>-. <fis' fis''>-. <e' e''>-. <g' g''>-. |
  % m. 42
  <b' b''>16-. <b' b''>-. <b' b''>-. <b' b''>-.
  <b' b''>-. <b' b''>-. <ais' ais''>-. <b' b''>-. |
  % m. 43 (p. 4, sys 4)
  <c'' c'''>16-. <c'' c'''>-. <c'' c'''>-. <c'' c'''>-.
  <c'' c'''>-. <b' b''>-. <a' a''>-. <c'' c'''>-. |
  % m. 44
  <e'' e'''>16-. <e'' e'''>-. <e'' e'''>-. <e'' e'''>-.
  <e'' e'''>-. <e'' e'''>-. <e'' e'''>-. <e'' e'''>-. |
  % m. 45 (p. 4, sys 5)
  <e'' e'''>16-. <e'' e'''>-. <e'' e'''>-. <e'' e'''>-.
  <dis'' dis'''>-. <e'' e'''>-. <fis'' fis'''>-. <g'' g'''>-. |
  % m. 46
  <g'' g'''>16-. <b' b''>-. <b' b''>-. <b' b''>-.
  <ais' ais''>-. <b' b''>-. <e'' e'''>-. <d'' d'''>-. |

  % m. 47 (p. 5, sys 1)
  <d'' d'''>16-. <f' f''>-. <f' f''>-. <f' f''>-.
  <dis' dis''>-. <f' f''>-. <b' b''>-. <a' a''>-. |
  % m. 48
  <g' g''>16-.^\markup { \italic "a tempo" } <b' b''>-. <b' b''>-. <b' b''>-.
  <b' b''>-. <b' b''>-. <b' b''>-. <b' b''>-. |
  % m. 49 (p. 5, sys 2)
  <c'' c'''>16-. <c'' c'''>-. <c'' c'''>-. <c'' c'''>-.
  <c'' c'''>-. <c'' c'''>-. <c'' c'''>-. <c'' c'''>-. |
  % m. 50
  <c'' c'''>16-. <c'' c'''>-. <c'' c'''>-. <c'' c'''>-.
  <c'' c'''>-. <c'' c'''>-. <c'' c'''>-. <c'' c'''>-. |
  % m. 51 (p. 5, sys 3)
  <b' b''>16-. <b' b''>-. <b' b''>-. <b' b''>-.
  <ais' ais''>-. <b' b''>-. <e'' e'''>-. <g'' g'''>-. |
  % m. 52
  <f'' f'''>4 r8 d''8( |
  % m. 53 (p. 5, sys 4)
  <b' f'' a''>4 <b' d'' g''>8 <a' c'' e''>8 |
  % m. 54
  <a' c'' f''>4-> <g' b' e''>8 <fis' b' dis''>8 |
  % m. 55 (p. 5, sys 5)
  <g' b' e''>4-> <f' a' d''>8 <e' g' c''>8 |
  % m. 56
  <e' g' b'>8) <b' b''>16-. <b' b''>-. <b' b''>-. <b' b''>-.
  <ais' ais''>-. <a' a''>-. |

  % m. 57 (p. 6, sys 1)
  <gis' gis''>16-.^\markup { \italic "a tempo" } <gis' gis''>-. <gis' gis''>-. <gis' gis''>-.
  <gis' gis''>-. <a' a''>-. <ais' ais''>-. <b' b''>-. |
  % m. 58
  <cis'' cis'''>16( <b' b''>-.) <b' b''>-. <b' b''>-.
  <b' b''>-. <cis'' cis'''>-. <dis'' dis'''>-. <e'' e'''>-. |
  % m. 59 (p. 6, sys 2)
  <e'' e'''>16( <dis'' dis'''>-.) <dis'' dis'''>-. <dis'' dis'''>-.
  <dis'' dis'''>-. <e'' e'''>-. <eis'' eis'''>-. <fis'' fis'''>-. |
  % m. 60
  <fis'' fis'''>16-. <e'' e'''>-. <dis'' dis'''>-. <cis'' cis'''>-.
  <b' b''>-. <a' a''>-. <ais' ais''>-. <a' a''>-. |
  % m. 61 (p. 6, sys 3)
  <gis' gis''>16-. <gis' gis''>-. <gis' gis''>-. <gis' gis''>-.
  <gis' gis''>-. <a' a''>-. <ais' ais''>-. <b' b''>-. |
  % m. 62
  <cis'' cis'''>16( <b' b''>-.) <b' b''>-. <b' b''>-.
  <b' b''>-. <cis'' cis'''>-. <dis'' dis'''>-. <e'' e'''>-. |
  % m. 63 (p. 6, sys 4)
  <e'' e'''>16( <dis'' dis'''>-.) <dis'' dis'''>-. <dis'' dis'''>-.
  <dis'' dis'''>-. <e'' e'''>-. <dis'' dis'''>-. <cis'' cis'''>-. |
  % m. 64
  <e' e''>16-. <e' e''>-. <e' e''>-. <e' e''>-.
  <dis' dis''>-. <e' e''>-. <fis' fis''>-. <gis' gis''>-. |
  % m. 65 (p. 6, sys 5)
  <a' c'' e'' a''>16-. <a' a''>-. <a' a''>-. <a' a''>-.
  <gis' gis''>-. <a' a''>-. <c'' c'''>-. <dis'' dis'''>-. |
  % m. 66
  <e'' gis'' b'' e'''>16-. <e'' e'''>-. <e'' e'''>-. <e'' e'''>-.
  <dis'' dis'''>-. <e'' e'''>-. <fis'' fis'''>-. <gis'' gis'''>-. |

  % m. 67 (p. 7, sys 1)
  \ottava #1
  <a'' c''' e''' a'''>16-. <a'' a'''>-. <a'' a'''>-. <a'' a'''>-.
  <gis'' gis'''>-. <a'' a'''>-. <c''' c''''>-. <dis''' dis''''>-. |
  % m. 68
  <e''' gis''' b''' e''''>16-. <ais'' ais'''>-. <b'' b'''>-. <fisis'' fisis'''>-.
  \ottava #0
  <gis'' gis'''>16-. <e'' e'''>-. <fis'' fis'''>-. <dis'' dis'''>-. |
  % m. 69 (p. 7, sys 2)
  <e'' e'''>16-. <cisis'' cisis'''>-. <dis'' dis'''>-. <b' b''>-.
  <cis'' cis'''>-. <ais' ais''>-. <b' b''>-. <gis' gis''>-. |
  % m. 70
  gis'8 r8 <e' gis' b' e''>8-. r8 |
  % m. 71
  <gis' b' e'' gis''>8-. r8 <b' e'' gis'' b''>8-. r8 |
  % m. 72
  <e'' gis'' b'' e'''>4-^ r4 \bar "|."
}

left = {
  \global
  \clef bass

  % m. 1
  <e, e>8\sustainOn r8 <e gis b e'>8\sustainOff r8 |
  % m. 2
  <gis, gis>8\sustainOn r8 <gis b e'>8\sustainOff r8 |
  % m. 3
  <fis, fis>8 r8 <a b dis'>8-4 r8 |
  % m. 4
  <b,, b,>8 r8 <a b dis'>8-3 r8 |
  % m. 5
  <e, e>8 r8 <e gis b e'>8 r8 |
  % m. 6
  <gis, gis>8 r8 <gis b e'>8 r8 |

  % m. 7
  <fis, fis>8 r8 <ais cis' fis'>8-4 r8 |
  % m. 8
  <b,, b,>8 r8 <a b dis'>8-3 r8 |
  % m. 9
  <e, e>8 r8 <e gis b e'>8 r8 |
  % m. 10
  <gis, gis>8 r8 <gis b e'>8 r8 |
  % m. 11
  <fis, fis>8 r8 <fis a dis'>8-4 r8 |
  % m. 12
  <gis, gis>8 r8 <gis dis' fis'>8 r8 |
  % m. 13
  <e, e>8 r8 <b e' gis'>8 r8 |
  % m. 14
  <gis, gis>8 r8 <cis' fis' a'>8-4 r8 |
  % m. 15
  <b,, b,>8 r8 <a b dis'>8-3 r8 |
  % m. 16
  <e, e>8 r8 <e gis b e'>8 r8 |
  % m. 17
  <e, e>8\sustainOn r8 <e gis b e'>8\sustainOff r8 |
  % m. 18
  <gis, gis>8\sustainOn r8 <gis b e'>8\sustainOff r8 |
  % m. 19
  <fis, fis>8 r8 <a b dis'>8-4 r8 |
  % m. 20
  <b,, b,>8 r8 <a b dis'>8-3 r8 |
  % m. 21
  <e, e>8 r8 <e gis b e'>8 r8 |

  % m. 22
  <gis, gis>8 r8 <gis b e'>8 r8 |
  % m. 23
  <fis, fis>8 r8 <ais cis' fis'>8-4 r8 |
  % m. 24
  <b,, b,>8 r8 <a b dis'>8-3 r8 |
  % m. 25
  <e, e>8 r8 <e gis b e'>8 r8 |
  % m. 26
  <gis, gis>8 r8 <gis b e'>8 r8 |
  % m. 27
  <fis, fis>8 r8 <fis a dis'>8-4 r8 |
  % m. 28
  <gis, gis>8 r8 <gis dis' fis'>8 r8 |
  % m. 29
  <e, e>8 r8 <b e' gis'>8 r8 |
  % m. 30
  <gis, gis>8 r8 <cis' fis' a'>8-4 r8 |
  % m. 31
  <b,, b,>8 r8 <a b dis'>8-3 r8 |
  % m. 32
  <e, e>8 r8 <e gis b e'>8 r8 |
  % m. 33
  <b, b>16-. <b, b>-. <b, b>-. <b, b>-.
  <b, b>-. <cis cis'>-. <cisis cisis'>-. <dis dis'>-. |
  % m. 34
  <e e'>16( <gis, gis>-.) <gis, gis>-. <gis, gis>-.
  <gis, gis>-. <a, a>-. <ais, ais>-. <b, b>-. |
  % m. 35
  <b, b>16( <bis, bis>-.) <bis, bis>-. <bis, bis>-.
  <bis, bis>-. <cis cis'>-. <cisis cisis'>-. <dis dis'>-. |
  % m. 36
  <e e'>16( <gis, gis>-.) <gis, gis>-. <gis, gis>-.
  <e, e>-. <e, e>-. <fis, fis>-. <fisis, fisis>-. |

  % m. 37
  <gis, gis>16-. <gis, gis>-. <gis, gis>-. <gis, gis>-.
  <ais, ais>-. <b, b>-. <cis cis'>-. <dis dis'>-. |
  % m. 38
  <fis, fis>16-. <fis, fis>-. <fis, fis>-. <fis, fis>-.
  <fisis, fisis>-. <gis, gis>-. <ais, ais>-. <b, b>-. |
  % m. 39
  <cis, cis>16-. <cis cis'>-. <cis cis'>-. <cis cis'>-.
  <cis cis'>-. <b, b>-. <a, a>-. <cis cis'>-. |
  % m. 40
  <fis, fis>8 r8 r4 |
  % m. 41
  <e, e>8\sustainOn r8 <e g b e'>8-4\sustainOff r8 |
  % m. 42
  <e, e>8\sustainOn r8 <g b e'>8\sustainOff r8 |
  % m. 43
  <e, e>8\sustainOn r8 <e a c' e'>8\sustainOff r8 |
  % m. 44
  <e, e>8 r8 <g c' e'>8 r8 |
  % m. 45
  <c, c>8 r8 <g c' e'>8-4 r8 |
  % m. 46
  <d, d>8 r8 <g b d'>8-4 r8 |

  % m. 47
  <d, d>8 r8
  <<
    { \voiceOne g8-2 c'16-.-1 b16-.-1 }
    \new Voice { \voiceTwo d4 }
  >> \oneVoice |
  % m. 48
  <g b>8-. r8 r8 \clef treble a8( |
  % m. 49
  <d' f'>4-> <c' d'>8 <b d'>8) |
  % m. 50
  \clef bass
  <g b f'>4-> <g b e'>8 <g b d' f'>8~ |
  % m. 51
  <g b d' f'>4 <e g b e'>4 |
  % m. 52
  <b, e g b>16-. <b, b>-. <b, b>-. <b, b>-.
  <b, b>-. <b, b>-. <b, b>-. <b, b>-. |
  % m. 53
  <b, b>16-. <b, b>-. <b, b>-. <b, b>-.
  <b, b>-. <b, b>-. <b, b>-. <b, b>-. |
  % m. 54
  <b, b>16-. <b, b>-. <b, b>-. <b, b>-.
  <b, b>-. <b, b>-. <b, b>-. <b, b>-. |
  % m. 55
  <b, b>16-. <b, b>-. <b, b>-. <b, b>-.
  <b, b>-. <b, b>-. <b, b>-. <b, b>-. |
  % m. 56
  <b, b>16-.\sustainOn <b, b>-. <b, b>-. <b, b>-.
  <b, b>16-.\sustainOff r16 r8 |

  % m. 57
  <e, e>8\sustainOn r8 <e gis b e'>8\sustainOff r8 |
  % m. 58
  <gis, gis>8\sustainOn r8 <gis b e'>8\sustainOff r8 |
  % m. 59
  <fis, fis>8 r8 <a b dis'>8 r8 |
  % m. 60
  <b,, b,>8 r8 <a b dis'>8 r8 |
  % m. 61
  <e, e>8 r8 <e gis b e'>8 r8 |
  % m. 62
  <gis, gis>8 r8 <gis b e'>8 r8 |
  % m. 63
  <fis, fis>8 r8 <e gis b>4( |
  % m. 64
  <e gis b>16-.) <e, e>-. <e, e>-. <e, e>-.
  <dis, dis>-. <e, e>-. <fis, fis>-. <gis, gis>-. |
  % m. 65
  <a, c e a>16-. <a, a>-. <a, a>-. <a, a>-.
  <gis, gis>-. <a, a>-. <c c'>-. <dis dis'>-. |
  % m. 66
  <e gis b e'>16-. <e e'>-. <e e'>-. <e e'>-.
  <dis dis'>-. <e e'>-. <fis fis'>-. <gis gis'>-. \clef treble |

  % m. 67
  <a c' e' a'>16-. <a a'>-. <a a'>-. <a a'>-.
  <gis gis'>-. <a a'>-. <c' c''>-. <dis' dis''>-. |
  % m. 68
  <e' gis' b' e''>16-. <ais ais'>-. <b b'>-. <fisis fisis'>-.
  \clef bass
  <gis gis'>16-. <e e'>-. <fis fis'>-. <dis dis'>-. |
  % m. 69
  <e, e>16-. <cisis, cisis>-. <dis, dis>-. <b,, b,>-.
  <cis, cis>-. <ais,, ais,>-. <b,, b,>-. <gis,, gis,>-. |
  % m. 70
  <e,, e,>8 r8 <e b e'>8-. r8 |
  % m. 71
  <b, e gis b>8-. r8 <gis, b, e gis>8-. r8 |
  % m. 72
  <e, gis, b, e>4-^ r4 \bar "|."
}

dynamics = {
  % m. 1
  s8\p_\markup { \italic "delicato" } s8 s4 |
  % m. 2
  s2 |
  % m. 3
  s4 s4\< |
  % m. 4
  s4\> s4\! |
  % m. 5
  s2\p |
  % m. 6
  s2_\markup { \italic "cresc." } |

  % m. 7
  s4 s4\< |
  % m. 8
  s4\sf\> s4\!_\markup { \italic "dim. rit." } |
  % m. 9
  s2\p |
  % m. 10
  s2 |
  % m. 11
  s2_\markup { \italic "cresc." } |
  % m. 12
  s2 |
  % m. 13
  s4\f s4_\markup { \italic "cresc." } |
  % m. 14
  s2 |
  % m. 15
  s4\sf\> s4\!_\markup { \italic "dim. rit." } |
  % m. 16
  s2\p |
  % m. 17
  s2\p_\markup { \italic "delicato" } |
  % m. 18
  s2 |
  % m. 19
  s4 s4\< |
  % m. 20
  s4\> s4\! |
  % m. 21
  s2\p |

  % m. 22
  s2_\markup { \italic "cresc." } |
  % m. 23
  s4 s4\< |
  % m. 24
  s4\sf\> s4\!_\markup { \italic "dim. rit." } |
  % m. 25
  s2\p |
  % m. 26
  s2 |
  % m. 27
  s2_\markup { \italic "cresc." } |
  % m. 28
  s2 |
  % m. 29
  s4\f s4_\markup { \italic "cresc." } |
  % m. 30
  s2 |
  % m. 31
  s4\sf\> s4\!_\markup { \italic "dim. rit." } |
  % m. 32
  s2\p |
  % m. 33
  s4\p s4\< |
  % m. 34
  s4\> s4\< |
  % m. 35
  s4\> s4\< |
  % m. 36
  s4\> s4\! |

  % m. 37
  s4 s4\< |
  % m. 38
  s4\> s4\! |
  % m. 39
  s4\sf\> s4\! |
  % m. 40
  s4 s4_\markup { \italic "dim." } |
  % m. 41
  s2\p |
  % m. 42
  s2 |
  % m. 43
  s2 |
  % m. 44
  s2_\markup { \italic "cresc." } |
  % m. 45
  s2 |
  % m. 46
  s2\f |

  % m. 47
  s4\f s4_\markup { \italic "dim. rit." } |
  % m. 48
  s2\p |
  % m. 49
  s2 |
  % m. 50
  s2 |
  % m. 51
  s2_\markup { \italic "cresc." } |
  % m. 52
  s2\f |
  % m. 53
  s2\sf |
  % m. 54
  s2 |
  % m. 55
  s2 |
  % m. 56
  s4\f s4_\markup { \italic "dim. rit." } |

  % m. 57
  s2\p |
  % m. 58
  s2 |
  % m. 59
  s4 s4\< |
  % m. 60
  s4\> s4\! |
  % m. 61
  s2 |
  % m. 62
  s2 |
  % m. 63
  s4 s4\< |
  % m. 64
  s2\f |
  % m. 65
  s2\sf |
  % m. 66
  s2\sf |

  % m. 67
  s2\sf |
  % m. 68
  s2\ff |
  % m. 69
  s2 |
  % m. 70
  s4 s4\sf |
  % m. 71
  s4\sf s4\sf |
  % m. 72
  s2\sf |
}

\score {
  \new PianoStaff <<
    \new Staff = "right" \right
    \new Dynamics \dynamics
    \new Staff = "left" \left
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" \right
      \new Staff = "left" \left
    >>
  }
  \midi {
    \tempo 4 = 88
  }
}
