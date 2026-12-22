\version "2.26.0"

\header {
  title = "Études enfantines, Op. 37 — No. 20"
  composer = "Henry Lemoine (1786-1854)"
  tagline = ##f
}

rh = {
  \clef treble
  \key f \major
  \time 4/4
  \tempo "Allegro moderato" 4 = 108

  \repeat segno 2 {
    % System 1 (p. 18)
    f'''16[(_\markup { \italic "legato" } e''' d''' c'''] d'''[ c''' bes'' a'']
      bes''[\> a'' g'' f''] g''[ f'' e'' d''\!] | % m.1
    e''16[ d'' c'' b'!] c''[ bes' a' g']
      a'[\p g' f' e'] f'[ e' d' c'] | % m.2
    f'16[ e' f' g'] a'[ g' a' bes']
      c''[ b'! c'' d''] e''[ c'' d'' e''] | % m.3

    % System 2 (p. 18)
    f''16[_\markup { \italic "cresc." } e'' f'' g''] a''[ g'' a'' bes'']
      c'''[ b''! c''' d'''] e'''[ c''' d''' e'''] | % m.4
    f'''16[\f b''! c''' d'''] e'''[ c''' d''' e''']
      f'''[ b'' c''' d'''] e'''[ c''' d''' e'''] | % m.5
    f'''16[_\markup { \italic "cresc." } b''! c''' d'''] e'''[ c''' d''' e''']
      f'''[ b'' c''' d'''] e'''[ c''' d''' e''')] | % m.6

    % System 3 left (p. 18)
    f'''8-. r8 r4 <c'' f'' a''>8-.\ff r8 r4 | % m.7
    <a' c'' f''>2. r4 | % m.8
    \volta 2 \fine
    \volta 1 {
      % System 3 right (p. 18) — Section B
      <g' c''>8-. r8 r4 <g' c'' e''>8-. r8 r4 | % m.9
    <g' b'! f''>8-. r8 r4 <g' c'' e''>8-. r8 r4 | % m.10

    % System 4 (p. 18)
    <g' c'' e''>8-. r8 r4 r4 <g' d'' f''>8-. r8 | % m.11
    <g' c'' e''>8-. r8 r4 r4 <g' d'' f''>8-. r8 | % m.12
    <g' c'' e''>8-.\f r8 <g' d'' f''!>8-. r8 <g' c'' e''>8-. r8 <g' d'' f''>8-. r8 | % m.13

    % System 5 (p. 18)
    <g' c'' e''>8-. r8 <g' d'' f''>8-. r8 <g' c'' e''>8-. r8 <g' d'' f''>8-. r8 | % m.14
    <g' c'' e''>4-^ r16 g'16[(\p a' b'!] c''[ b' c'' d''] e''[ d'' e'' f''] | % m.15
    g''16[_\markup { \italic "cresc." } fis'' g'' a''] bes''[ a'' bes'' b''!]
      c'''[ b'' c''' d'''] e'''[ c''' d''' e''')] | % m.16
    }
  }
}

lh = {
  \clef bass
  \key f \major
  \time 4/4

  \repeat segno 2 {
    % System 1 (p. 18)
    <f a c'>8-. r8 r4 r2 | % m.1
    <c g bes>8-. r8 r4 r2 | % m.2
    <f a>8-. r8 r4 r4 <c g bes!>8-. r8 | % m.3

    % System 2 (p. 18)
    <f a>8-. r8 r4 r4 <c g bes!>8-. r8 | % m.4
    <f a>8-. r8 <c g bes!>8-. r8 <f a>8-. r8 <c g bes>8-. r8 | % m.5
    <f a>8-. r8 <c g bes!>8-. r8 <f a>8-. r8 <c g bes>8-. r8 | % m.6

    % System 3 left (p. 18)
    <f a>8-. r8 r4 <f a c'>8-. r8 r4 | % m.7
    <f a c'>2. r4 | % m.8
    \volta 2 \fine
    \volta 1 {
      % System 3 right (p. 18) — Section B
      e'16[(\f d' c' b!] c'[ b a g] a[ g f e] f[ e d c] | % m.9
    d16[_\markup { \italic "dim." } c b,! a,] b,[ a, g, fis,]
      g,[ f,! e, d,] e,[ d, c, b,,!] | % m.10

    % System 4 (p. 18)
    c,16[\p b,,! c, d,] e,[ d, e, f,] g,[ fis, g, a,] b,![ g, a, b,] | % m.11
    c16[_\markup { \italic "cresc." } b,! c d] e[ d e f!] g[ fis g a] b![ g a b] | % m.12
    c'16[ fis g a] b![ g a b] c'[ fis g a] b[ g a b] | % m.13

    % System 5 (p. 18)
    c'16[ fis g a] b![ g a b] c'[ fis g a] b[ g a b] | % m.14
    c'4-> c8-.) r8 r2 | % m.15
      R1 | % m.16
    }
  }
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
    \tempo 4 = 108
  }
}
