\version "2.26.0"

\header {
  title = "Abschied"
  subtitle = "Waldszenen, Op. 82, No. 9"
  composer = "Robert Schumann (1810-1856)"
  tagline = ##f
}

% Transcribed from the 1850 Bartholf Senff First Edition (Leipzig, Pl. 12), pp. 21-23.
% Key: B-flat major, 4/4, Nicht schnell (quarter = 80).
% Total: 53 bars.

% Shared repeated chorale section A (m.3-10, repeated as m.21-28)
sectionARH = {
  % m.3 (p.21 sys.1)
  << { d''4( d''4) c''8( bes'8) a'8( bes'8) } \\ { r8 <f' bes'>8 <f' bes'>8 <f' bes'>8 <f' a'>8 <f' a'>8 <f' a'>8 <f' a'>8 } >> |
  % m.4 (p.21 sys.2)
  << { f''4( bes'4~) bes'4 d''8( ees''8) } \\ { r8 <g' bes'>8 <g' bes'>8 <g' bes'>8 <f' bes'>8 <f' bes'>8 <f' bes'>8 <f' bes'>8 } >> |
  % m.5
  << { d''4 c''8( bes'8) bes'4( c''8 d''8) } \\ { r8 <f' bes'>8 <f' bes'>8 <f' a'>8 r8 <e' g'>8 r8 <e' g'>8 } >> |
  % m.6
  << { a'2~ a'4 c''8( d''8) } \\ { r8 <c' f'>8 <c' f'>8 <c' f'>8 <c' f'>8 <c' f'>8 r8 <f' a'>8 } >> |
  % m.7 (p.21 sys.3)
  << { f''4( f''4) ees''8( d''8) d''8( ees''8) } \\ { r8 <bes' d''>8 <bes' d''>8 <bes' d''>8 <a' c''>8 <a' c''>8 <a' c''>8 <a' c''>8 } >> |
  % m.8
  << { d''4( bes'4) c'''8( a''8 g''8 e''8) } \\ { r8 <g' bes'>8 <g' bes'>8 <g' bes'>8 <g' bes'>8\< <g' bes'>8\! <g' bes'>8\> <g' bes'>8\! } >> |
  % m.9
  << { g''8( f''8 d''8 b'8) f''8( ees''8 c''8 a'8) } \\ { s1 } >> |
  % m.10 (p.21 sys.4)
  << { d''4( bes'2.) } \\ { r8 <f' bes'>8 <f' bes'>8 <f' bes'>8 <f' bes'>8 <f' bes'>8 <f' bes'>4 } >> |
}

sectionALH = {
  % m.3
  << { r8 <f bes>8 <f bes>8 <f bes>8 <f a>8 <f a>8 <f a>8 <f a>8 } \\ { bes,1 } >> |
  % m.4
  << { r8 <ees bes>8 <ees bes>8 <ees bes>8 <d bes>8 <d bes>8 <d bes>8 <d bes>8 } \\ { ees2. d4 } >> |
  % m.5
  << { <f bes>8\sustainOn <f bes>8 <f a>8\sustainOff <f a>8 <g bes>8 <g bes>8 <c g>8 <c g>8 } \\ { bes,4 r4 c4 c4 } >> |
  % m.6
  << { r8 <f a>8 <f a>8 <f a>8 r8 <e a>8 r8 <f a>8 } \\ { f,8 f8 ees,8 ees8 d,8 d8 c,8 c8 } >> |
  % m.7
  << { r8 <f bes>8 <f bes>8 <f bes>8 r8 <f a>8 <f a>8 <f a>8 } \\ { bes,8\sustainOn r8 r4\sustainOff f,2 } >> |
  % m.8
  << { r8 <f bes>8 <f bes>8 <f bes>8 r8 <g bes>8 <g bes>8 <g bes>8 } \\ { ees,2\sustainOn d,2~ } >> |
  % m.9
  << { r8 <f g b>8 <f g b>8 <f g b>8 r8 <f a c'>8 <f a c'>8 <f a c'>8 } \\ { d,2\sustainOff c,2\sustainOn } >> |
  % m.10
  << { r8 <f bes>8 <f bes>8 <f bes>8 <f bes>8 <f bes>8 <f bes>4 } \\ { bes,1\sustainOff } >> |
}

rhPart = {
  \clef treble
  \key bes \major
  \time 4/4
  \tempo "Nicht schnell." 4 = 80

  % ===== m.1-2: Introduction (p.21 sys.1) =====
  << { r4 f'4( ees'4 c''4) } \\ { s1 } >> | % m.1
  << { d''8( f''8 ees''8 c''8 d''8 bes'8 c''8 a'8) } \\ { s8\< s4\! s8\> s4\! s4 } >> | % m.2
  \bar "||"

  % ===== m.3-10: Section A (p.21 sys.1-4) =====
  \sectionARH
  \bar "||"

  % ===== m.11-12: Interlude (p.21 sys.4) =====
  << { r4 aes'4( g'4 d''8 ees''8) } \\ { s1 } >> | % m.11
  << { ees''8( g''8 f''8 d''8 ees''8 c''8 d''8 bes'8) } \\ { s1 } >> | % m.12

  % ===== m.13-20: Development B (p.21 sys.5 - p.22 sys.2) =====
  % m.13 (p.21 sys.5)
  \tuplet 3/2 { c''8\prall( d''8 c''8 } \tuplet 3/2 { d''8 bes''8 d''8 } \tuplet 3/2 { des''8 bes''8 d''8 } \tuplet 3/2 { c''8 b'8 a'8) } | % m.13
  % m.14
  \tuplet 3/2 { a'8( bes'8 e''8 } \tuplet 3/2 { g''8 f''8 d''8) } d''4 c''4 | % m.14
  % m.15
  \tuplet 3/2 { r8 d''8( bes''8 } \tuplet 3/2 { bes''8 d''8 bes''8 } \tuplet 3/2 { bes''8 d''8 bes''8 } \tuplet 3/2 { bes''8 c'''8 aes''8) } | % m.15

  % m.16 (p.22 sys.1)
  \tuplet 3/2 { g''8( c''8 g''8 } \tuplet 3/2 { bes''8 c''8 aes''8 } \tuplet 3/2 { g''8 f''8 ees''8 } \tuplet 3/2 { d''8 ees''8 f''8) } | % m.16
  % m.17
  \tuplet 3/2 { e''8( des''8 c''8 } \tuplet 3/2 { bes'8 a'8 c''8 } \tuplet 3/2 { d''8 ees''8 f''8 } \tuplet 3/2 { g''8 f''8 e''8) } | % m.17
  % m.18
  \tuplet 3/2 { f''8( d''8 c''8 } \tuplet 3/2 { bes'8 a'8 g'8 } \tuplet 3/2 { f'8 g'8 a'8 } \tuplet 3/2 { bes'8 c''8 d''8) } | % m.18

  % m.19 (p.22 sys.2)
  << { f''4( bes'2) c''8( d''8) } \\ { s1 } >> | % m.19
  % m.20
  << { ees''8( d''8 c''8 bes'8 c''8 a'8 bes'8 g'8) } \\ { r8 <f' bes'>8 <f' bes'>8 <f' bes'>8 r8 <e' bes'>8 r8 <ees' a'>8 } >> | % m.20

  % ===== m.21-28: Section A' (exact recap of m.3-10, p.22 sys.2-5) =====
  \sectionARH
  \bar "||"

  % ===== m.29-33: Episode 2 (p.22 sys.5-6) =====
  % m.29 (p.22 sys.5)
  << { r4 bes'4( c''4 d''8 ees''8) } \\ { s2 r8 <c' ees'>8 <c' ees'>8 <c' ees'>8 } >> | % m.29
  % m.30
  << { d''4( ees''8 f''8) f''4( d''8 c''8) } \\ { <c' f'>8 <d' f'>8 <c' f'>8 <d' f'>8 r8 <bes d'>8 r8 <bes d'>8 } >> | % m.30
  % m.31 (p.22 sys.6)
  << { g''2 g''8( f''8) } \\ { r8 <e' g'>8 <e' g'>8 <e' g'>8 r8 <f' g'>8 r8 <f' g'>8 } >> | % m.31
  % m.32
  << { \tuplet 3/2 { a'8( f''8 g''8 } \tuplet 3/2 { a''8 g''8 f''8 } \tuplet 3/2 { e''8 f''8 g''8 } \tuplet 3/2 { a''8 g''8 f''8) } } \\ { s1 } >> | % m.32
  % m.33
  << { c'''4( a''8. bes''16) \tuplet 3/2 { bes''8( a''8 g''8) } f''4 } \\ { s1 } >> | % m.33

  % ===== m.34-45: Cadenza-like Polyphony & Return (p.23 sys.1-4) =====
  % m.34 (p.23 sys.1)
  c'''4 \tuplet 3/2 { a''8( bes''8 a''8 } \tuplet 3/2 { g''8 a''8 f''8 } \tuplet 3/2 { e''8 g''8 d''8) } | % m.34
  % m.35
  \tuplet 3/2 { e''8( f''8 e''8 } \tuplet 3/2 { d''8 f''8 c''8 } \tuplet 3/2 { d''8 e''8 c''8 } \tuplet 3/2 { bes'8 f''8 a'8) } | % m.35
  % m.36
  << { \tuplet 3/2 { g'8( f''8 e''8 } \tuplet 3/2 { d''8 cis''8 d''8 } \tuplet 3/2 { c''8 e''8 fis''8 } \tuplet 3/2 { d''8 c''8 b'8) } } \\ { <g' bes'>2 <a' b'>2 } >> | % m.36

  % m.37 (p.23 sys.2)
  << { \tuplet 3/2 { c''8( e''8 d''8 } \tuplet 3/2 { c''8 bes'8 a'8 } \tuplet 3/2 { a'8\prall g'8 a'8 } \tuplet 3/2 { c''8 a'8 f'8) } } \\ { c''2 s2 } >> | % m.37
  % m.38
  \tuplet 3/2 { f'8( fis'8 g'8 } \tuplet 3/2 { a'8 d''8 f''8) } r16 g''16( f''8) d''4 | % m.38
  % m.39
  << { \tuplet 3/2 { e''8( f''8 e''8 } \tuplet 3/2 { d''8 c''8 bes'8 } a'4 g'4) } \\ { c''4. c''8 bes'4 ees'4 } >> | % m.39

  % m.40 (p.23 sys.3)
  << { f''2\<( g''4 a''4\!) } \\ { r8 <bes' d''>8 <bes' d''>8 <bes' d''>8 <bes' d''>8 <bes' d''>8 <c'' ees''>8 <c'' ees''>8 } >> | % m.40
  % m.41
  << { f''4\p( e''4 d''4 c''4) } \\ { r8 <a' c''>8 <a' c''>8 <a' c''>8 <a' b'>8 <a' b'>8 <fis' a'>8 <fis' a'>8 } >> | % m.41
  % m.42
  << { \tuplet 3/2 { f'8( a'8 c''8 } \tuplet 3/2 { e''8 f''8 g''8 } \tuplet 3/2 { f''8 e''8 d''8 } \tuplet 3/2 { e''8 d''8 c''8) } } \\ { r8 <f' a'>8 <f' a'>8 <f' a'>8 <g' bes'>8 <g' bes'>8 <g' bes'>8 <g' bes'>8 } >> | % m.42

  % m.43 (p.23 sys.4)
  << { f''4( g''4\< a''4 bes''4\!) } \\ { <bes' d''>8 <bes' d''>8 <bes' ees''>8 <bes' ees''>8 <c'' ees''>8 <c'' ees''>8 <d'' f''>8 <d'' f''>8 } >> | % m.43
  % m.44
  << { g''4( f''4\> e''4 d''4\!) } \\ { <bes' d''>8 <bes' d''>8 <a' c''>8 <a' c''>8 <g' bes'>8 <g' bes'>8 <f' a'>8 <f' a'>8 } >> | % m.44
  % m.45
  << { c'8( f'8 a'8 c''8) f''4( d''4) } \\ { s2 r8 <g' bes'>8 <g' bes'>8 <g' bes'>8 } >> | % m.45

  % ===== m.46-53: Immer schwächer & Ending (p.23 sys.5-6) =====
  % m.46 (p.23 sys.5)
  << { f''2^\markup { \bold "Immer schwächer." } bes'2 } \\ { <bes' d''>8 <bes' d''>8 <bes' d''>8 <bes' d''>8 <g' bes'>8 <g' bes'>8 <g' bes'>8 <g' bes'>8 } >> | % m.46
  % m.47
  << { f''2 a'2 } \\ { <a' c''>8 <a' c''>8 <a' c''>8 <a' c''>8 <f' a'>2 } >> | % m.47
  % m.48
  << { d''2( f''2) } \\ { r8 <f' bes'>8 <f' bes'>8 <f' bes'>8 <g' bes'>8 <g' bes'>8 <g' bes'>8 <g' bes'>8 } >> | % m.48

  % m.49 (p.23 sys.6)
  << { <d' bes'>4 r8 d'8( cis'8 d'8 g'8 a'8) } \\ { s4 d'4 s4 d'4 } >> | % m.49
  % m.50
  \tuplet 3/2 { bes'8( f''8 d''8 } \tuplet 3/2 { a'8 bes'8 c''8 } \tuplet 3/2 { d''8 e''8 f''8 } \tuplet 3/2 { g''8 a''8 bes''8) } | % m.50
  % m.51
  \tuplet 3/2 { c'''8( a''8 f''8 } \tuplet 3/2 { d''8 bes'8 f'8 } \tuplet 3/2 { d'8 bes8 f8 } \tuplet 3/2 { g8 a8 bes8) } | % m.51
  % m.52
  r2 <d' f' d''>2\arpeggio | % m.52
  % m.53
  <f bes d'>2\arpeggio r2 | % m.53
  \bar "|."
}

lhPart = {
  \clef bass
  \key bes \major
  \time 4/4

  % ===== m.1-2 (p.21 sys.1) =====
  << { r8\p f8( a8 f8 e8 f8 a8 f8) } \\ { <bes,, bes,>1~ } >> | % m.1
  << { g8( a8 g8 f8 e8 f8 ees8 d8) } \\ { <bes,, bes,>1 } >> | % m.2
  \bar "||"

  % ===== m.3-10: Section A =====
  \sectionALH
  \bar "||"

  % ===== m.11-12 (p.21 sys.4) =====
  << { r8\p f8( bes8 f8 e8 f8 bes8 f8) } \\ { <bes,, bes,>1~ } >> | % m.11
  << { g8( a8 g8 f8 e8 f8 d8 c8) } \\ { bes,,2 fis,2 } >> | % m.12

  % ===== m.13-20 (p.21 sys.5 - p.22 sys.2) =====
  % m.13 (p.21 sys.5)
  <g f'>4\sustainOn \clef treble <c' g'>2\sustainOff f'8 g'8 | % m.13
  % m.14
  f'4 g'8 a'8\sustainOn \clef bass <c, g, bes,>8 d8 ees8 d8\sustainOff | % m.14
  % m.15
  << { bes,4 des2 f8 e8 } \\ { <ees,, bes,,>1 } >> | % m.15

  % m.16 (p.22 sys.1)
  \clef treble
  << { <bes, des>4 c4 \tuplet 3/2 { d8 ees8 f8 } \tuplet 3/2 { g8 f8 ees8 } } \\ { s1 } >> | % m.16
  \clef bass
  % m.17
  << { \tuplet 3/2 { des8\sustainOn <aes c' f'>8 <aes c' f'>8 } \tuplet 3/2 { <aes c' f'>8 <aes c' f'>8\sustainOff <aes c' f'>8 } \tuplet 3/2 { c8\sustainOn <g c' e'>8 <g c' e'>8 } \tuplet 3/2 { <g c' e'>8 <g c' e'>8\sustainOff <g c' e'>8 } } \\ { s1 } >> | % m.17
  % m.18
  << { \tuplet 3/2 { f,8\sustainOn <f c' ees'>8 <f c' ees'>8 } \tuplet 3/2 { <f c' ees'>8 <f c' ees'>8 <f c' ees'>8 } f4 <g bes>8 <g bes>8 } \\ { s2 f2 } >> | % m.18

  % m.19 (p.22 sys.2)
  << { r8\sustainOn <g c' f'>8 <g c' f'>8 <g c' f'>8 <g c' f'>8\sustainOff <g c' f'>8 <g c' f'>8 <g c' f'>8 } \\ { g,1 } >> | % m.19
  % m.20
  << { r8 <f bes>8 <f bes>8 <f bes>8 r8 <e bes>8 r8 <ees a>8 } \\ { f,1 } >> | % m.20

  % ===== m.21-28: Section A' (exact recap of m.3-10) =====
  \sectionALH
  \bar "||"

  % ===== m.29-33 (p.22 sys.5-6) =====
  % m.29 (p.22 sys.5)
  << { r8 <ees bes>8 <ees bes>8 <ees bes>8 <ees bes>8 <ees bes>8 <ees bes>8 <ees bes>8 } \\ { g,1 } >> | % m.29
  % m.30
  << { r8 <f a>8 <f a>8 <f a>8 r8 <d bes>8 <d bes>8 <d bes>8 } \\ { c,4 fis,4 g,2 } >> | % m.30
  % m.31 (p.22 sys.6)
  << { r8 <g bes>8 <g bes>8 <g bes>8 r8 <g bes>8 <g bes>8 <g bes>8 } \\ { c2 d2 } >> | % m.31
  % m.32
  \clef treble
  << { <c' f'>8 <c' f'>8 <c' f'>8 <c' f'>8 <c' f'>8 <c' f'>8 <c' f'>8 <c' f'>8 } \\ { f2 g2 } >> | % m.32
  \clef bass
  % m.33
  << { \tuplet 3/2 { d8\sustainOn <f d' f'>8 <f d' f'>8 } \tuplet 3/2 { <f d' f'>8 <f d' f'>8\sustainOff <f d' f'>8 } \tuplet 3/2 { des8\sustainOn <f des' f'>8 <f des' f'>8 } \tuplet 3/2 { <f des' f'>8 <f des' f'>8\sustainOff <f des' f'>8 } } \\ { s1 } >> | % m.33

  % ===== m.34-45 (p.23 sys.1-4) =====
  % m.34 (p.23 sys.1)
  << { f4 g2 a4~ } \\ { <c f>4 r8 <c ees>8 <d f>4 <f a>4 } >> | % m.34
  % m.35
  << { a4 g4 f4 ees4 } \\ { f4 e4 d4 c4 } >> | % m.35
  % m.36
  << { c'2 d'2 } \\ { bes,2 c2 } >> | % m.36

  % m.37 (p.23 sys.2)
  << { c'2 d'4. cis'8 } \\ { c2 b,2 } >> | % m.37
  % m.38
  << { d'4. g8\sustainOn \tuplet 3/2 { f8( g8 a8) } \tuplet 3/2 { bes8( a8 g8)\sustainOff } } \\ { f2 f2 } >> | % m.38
  % m.39
  << { d'4. g8 g4 f4 } \\ { f2 ees4 <c f>4 } >> | % m.39

  % m.40 (p.23 sys.3)
  << { <f bes>8 <f bes>8 <f bes>8 <f bes>8 <f bes>8 <f bes>8 <f a>8 <f a>8 } \\ { bes,2. f,4 } >> | % m.40
  % m.41
  << { c,4 d,4 ees,4 f,4 } \\ { s1 } >> | % m.41
  % m.42
  << { f,8\sustainOn r8 r4\sustainOff r2 } \\ { s1 } >> | % m.42

  % m.43 (p.23 sys.4)
  << { <f bes>8 <f bes>8 <f bes>8 <f bes>8 <f bes>8 <f bes>8 <f a>8 <f a>8 } \\ { bes,2. f,4 } >> | % m.43
  % m.44
  << { c,2 d,4 ees,4 } \\ { s1 } >> | % m.44
  % m.45
  << { f,2\sustainOn <f bes>8\sustainOn <f bes>8 <f bes>8\sustainOff <f bes>8 } \\ { s1 } >> | % m.45

  % ===== m.46-53: Immer schwächer & Ending (p.23 sys.5-6) =====
  % m.46 (p.23 sys.5)
  << { <f bes>8 <f bes>8 <f bes>8 <f bes>8 <e g>8 <e g>8 <e g>8 <e g>8 } \\ { bes,2 c2 } >> | % m.46
  % m.47
  << { <e g>8 <e g>8 <e g>8 <e g>8 <f a>8 <f a>8 <f a>8 <f a>8 } \\ { c2 f,2 } >> | % m.47
  % m.48
  << { bes,4 c4 d2 } \\ { s1 } >> | % m.48

  % m.49 (p.23 sys.6)
  << { <f bes>2\sustainOn <f bes>2~\sustainOff } \\ { f,4 r4 <bes,, bes,>2~ } >> | % m.49
  % m.50
  << { <f bes>4\sustainOn \clef treble <f bes d'>2\sustainOff <f bes d'>4\sustainOn } \\ { <bes,, bes,>4 s2. } >> | % m.50
  % m.51
  << { <f bes d'>2\sustainOff r2\sustainOn } \\ { s1 } >> | % m.51
  \clef bass
  % m.52
  f4\sustainOff r4 <bes,, bes,>2\arpeggio\sustainOn | % m.52
  % m.53
  <bes,, bes,>2\arpeggio r2\sustainOff | % m.53
  \bar "|."
}

\score {
  \new PianoStaff <<
    \new Staff = "right" \rhPart
    \new Staff = "left" \lhPart
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" \rhPart
      \new Staff = "left" \lhPart
    >>
  }
  \midi {
    \tempo 4 = 80
  }
}
