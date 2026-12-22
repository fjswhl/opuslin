\version "2.26.0"

\header {
  title = "Le réveil dans les bois"
  subtitle = "No. 12 from 18 Études de genre, Op. 109"
  composer = "Friedrich Burgmüller (1806-1874)"
  tagline = ##f
}

\paper {
  #(set-paper-size "a4")
  ragged-last-bottom = ##f
}

global = {
  \key f \major
  \time 4/4
  \tempo "Allegro." 4 = 168
}

rhMusic = {
  \clef treble
  % Bar 1
  c''8\staccato c'''8\staccato c''8\staccato c'''8\staccato
  c''8\staccato c'''8\staccato c''8\staccato c'''8\staccato |
  % Bar 2
  c''8\staccato c'''8\staccato c''8\staccato c'''8\staccato
  c''8\staccato c'''8\staccato c''8\staccato c'''8\staccato |
  % Bar 3
  c''8\staccato c'''8\staccato c''8\staccato c'''8\staccato
  c''8\staccato c'''8\staccato c''8\staccato c'''8\staccato |
  % Bar 4
  c''8\staccato c'''8\staccato c''8\staccato c'''8\staccato
  c''8\staccato c'''8\staccato c''8\staccato c'''8\staccato |
  \repeat volta 2 {
    % Bar 5
    c''8-1\staccato c'''8-5\staccato f''8-1\staccato f'''8\staccato
    a''8\staccato a'''8\staccato g''8\staccato g'''8\staccato |
    % Bar 6
    f''8\staccato f'''8\staccato d''8\staccato d'''8\staccato
    g''8\staccato g'''8\staccato e''8\staccato e'''8\staccato |
    % Bar 7
    c''8\staccato c'''8\staccato g'8\staccato g''8\staccato
    c'8\staccato c''8\staccato e'8\staccato e''8\staccato |
    % Bar 8
    g'8\staccato g''8\staccato f'8\staccato f''8\staccato
    a'8\staccato a''8\staccato aes'8\staccato aes''8\staccato |
    % Bar 9
    c'8\staccato c''8\staccato f'8\staccato f''8\staccato
    a'8\staccato a''8\staccato g'8\staccato g''8\staccato |
    % Bar 10
    e''8\staccato e'''8\staccato c''8\staccato c'''8\staccato
    b'8\staccato b''8\staccato g'8\staccato g''8\staccato |
    % Bar 11
    c''8\staccato c'''8\staccato f'8\staccato f''8\staccato
    e'8\staccato e''8\staccato d'8\staccato d''8\staccato |
  }
  \alternative {
    \volta 1 {
      % Bar 12
      f'8\staccato f''8\staccato a'8\staccato a''8\staccato
      g'8\staccato g''8\staccato c''8\staccato c'''8\staccato |
    }
    \volta 2 {
      % Bar 13
      f'8\staccato f''8\staccato f'8\staccato f''8\staccato
      f'8\staccato f''8\staccato f'8\staccato f''8\staccato |
    }
  }
  % Bar 14
  <a' d'' f''>8\staccato <a' d'' f''>8\staccato <a' d'' f''>8\staccato <a' d'' f''>8\staccato
  <a' d'' f''>8\staccato <a' d'' f''>8\staccato <a' d'' f''>8\staccato <a' d'' f''>8\staccato |
  % Bar 15
  <a' d'' f''>8\staccato <a' d'' f''>8\staccato <a' d'' f''>8\staccato <a' d'' f''>8\staccato
  <a' d'' f''>8\staccato <a' d'' f''>8\staccato <a' d'' f''>8\staccato <a' d'' f''>8\staccato |
  % Bar 16
  <bes' d'' e''>8\staccato <bes' d'' e''>8\staccato <bes' d'' e''>8\staccato <bes' d'' e''>8\staccato
  <g' d'' e''>8\staccato <g' d'' e''>8\staccato <bes' d'' e''>8\staccato <a' d'' e''>8\staccato |
  % Bar 17
  <a' cis'' e''>8\staccato <a' cis'' e''>8\staccato <a' cis'' e''>8\staccato <a' cis'' e''>8\staccato
  <a' d'' e''>8\staccato <a' d'' e''>8\staccato <a' d'' e''>8\staccato <a' d'' f''>8\staccato |
  % Bar 18
  <a' d'' f''>8\staccato <a' d'' f''>8\staccato <a' cis'' f''>8\staccato <a' d'' f''>8\staccato
  <a' d'' f''>8\staccato <a' d'' f''>8\staccato <b' d'' g''>8\staccato <a' d'' f''>8\staccato |
  % Bar 19
  <c'' e'' g''>8\staccato <c'' e'' g''>8\staccato <c'' fis'' a''>8\staccato <c'' fis'' a''>8\staccato
  <c'' g'' bes''>8\staccato <c'' g'' bes''>8\staccato <c'' g'' b''>8\staccato <c'' g'' c'''>8\staccato |
  % Bar 20
  <f'' a'' c'''>8\staccato <f'' a'' c'''>8\staccato <a''-2 bes''-4>8\staccato <a'' bes''>8\staccato
  <g''-1 a''-3>8\staccato <g'' a''>8\staccato <fis''-2 g''-4>8\staccato <fis'' g''>8\staccato |
  % Bar 21
  <g''-1 aes''-3>8\staccato <g'' aes''>8\staccato <fis''-2 g''-4>8\staccato <fis'' g''>8\staccato
  <f''-3 g''-5>8\staccato <f'' g''>8\staccato <c'' c'''>8\staccato <c'' c'''>8\staccato |
  % Bar 22
  c''8\staccato c'''8\staccato f''8\staccato f'''8\staccato
  a''8\staccato a'''8\staccato g''8\staccato g'''8\staccato |
  % Bar 23
  f''8\staccato f'''8\staccato d''8\staccato d'''8\staccato
  g''8\staccato g'''8\staccato e''8\staccato e'''8\staccato |
  % Bar 24
  c''8\staccato c'''8\staccato g'8\staccato g''8\staccato
  c'8\staccato c''8\staccato e'8\staccato e''8\staccato |
  % Bar 25
  g'8\staccato g''8\staccato f'8\staccato f''8\staccato
  a'8\staccato a''8\staccato aes'8\staccato aes''8\staccato |
  % Bar 26
  c'8\staccato c''8\staccato f'8\staccato f''8\staccato
  a'8\staccato a''8\staccato g'8\staccato g''8\staccato |
  % Bar 27
  e''8\staccato e'''8\staccato c''8\staccato c'''8\staccato
  b'8\staccato b''8\staccato g'8\staccato g''8\staccato |
  % Bar 28
  c''8\staccato c'''8\staccato f'8\staccato f''8\staccato
  e'8\staccato e''8\staccato d'8\staccato d''8\staccato |
  % Bar 29
  f'8\staccato <f' f''>8\staccato <f' f''>8\staccato r8
  r8 <f' f''>8\staccato <f' f''>8\staccato r8 |
  % Bar 30
  r8 <f' f''>8\staccato <f' f''>8\staccato r8
  r8 <f' f''>8\staccato <f' f''>8\staccato r8 |
  % Bar 31
  r8 <f' ees'' f''>8\staccato <f' ees'' f''>8\staccato r8
  r8 <f' ees'' f''>8\staccato <f' ees'' f''>8\staccato r8 |
  % Bar 32
  r8 <f' des'' f''>8\staccato <f' des'' f''>8\staccato r8
  r8 <f' des'' f''>8\staccato <f' des'' f''>8\staccato r8 |
  % Bar 33
  r8 <f'-1 c''-2 f''-5>8\staccato <f' c'' f''>8\staccato <f' c'' f''>8\staccato
  <f' c'' f''>8( <fis'-1 dis''-4 f''-5>8)\staccato <fis' dis'' f''>8\staccato <fis' dis'' f''>8\staccato |
  % Bar 34
  <fis' dis'' f''>8( <g'-1 c''-3 g''-5>8)\staccato <g' c'' g''>8\staccato <g' c'' g''>8\staccato
  <g' c'' g''>8( <a'-1 c''-2 g''-5>8)\staccato <a' c'' g''>8\staccato <a' c'' g''>8\staccato |
  % Bar 35
  <f'-1 a'-2 c'' f''-5>8\arpeggio\staccato r8 <f'-2 a'-4>8\staccato <c'-1 f'-3>8\staccato
  <f' a'>8\staccato <c' f'>8\staccato <f' a'>8\staccato <c'-1 f'-3>8\staccato |
  % Bar 36
  <e'-2 g'-4>8\staccato <c' c''>8\staccato <c' c''>8\staccato <fis'-2 a'-3>8\staccato
  <e'-2 g'-4>8\staccato <c' c''>8\staccato <c' c''>8\staccato r8 |
  % Bar 37
  <f' a' c'' f''>8\arpeggio\staccato r8 <f' a'>8\staccato <c' f'>8\staccato
  <f' a'>8\staccato <c' f'>8\staccato <f' a'>8\staccato <c' f'>8\staccato |
  % Bar 38
  <e' g'>8\staccato <c' c''>8\staccato <c' c''>8\staccato <fis' a'>8\staccato
  <e' g'>8\staccato <c' c''>8\staccato <c' c''>8\staccato r8 |
  % Bar 39
  <f' a' c'' f''>8\arpeggio\staccato <f' f''>8\staccato <f' f''>8\staccato <f' f''>8\staccato
  <f' f''>8\staccato <f' f''>8\staccato <f' f''>8\staccato <f' f''>8\staccato |
  % Bar 40
  <g' f'' g''>8\staccato <g' f'' g''>8\staccato <g' f'' g''>8\staccato <g' f'' g''>8\staccato
  <g' e'' g''>8\staccato <g' e'' g''>8\staccato <a' g'' a''>8\staccato <a' g'' a''>8\staccato |
  % Bar 41
  <a' f'' a''>8\staccato <a' f'' a''>8\staccato <a' f'' a''>8\staccato <a' f'' a''>8\staccato
  <d'' a'' b''>8\staccato <d'' a'' bes''>8\staccato <e'' a'' b''>8\staccato <e'' a'' b''>8\staccato |
  % Bar 42
  <c'' f'' a'' c'''>8\marcato\staccato <c'' c'''>8\staccato <c'' c'''>8\staccato <c'' c'''>8\staccato
  <c'' e'' g'' c'''>8\arpeggio\staccato <c'' c'''>8\staccato <c'' c'''>8\staccato <c'' c'''>8\staccato |
  % Bar 43
  <f'' a'' c''' f'''>4\arpeggio\staccato r4 r2 |
  \bar "|."
}

dynamics = {
  % Bar 1
  s1\pp |
  % Bar 2
  s2\< s2\sf\> |
  % Bar 3
  s1\p |
  % Bar 4
  s1_\markup { \italic "dim." } |
  \repeat volta 2 {
    % Bar 5
    s1\pp_"leggiero" |
    % Bar 6
    s2\< s2\> |
    % Bar 7
    s1 |
    % Bar 8
    s1 |
    % Bar 9
    s1\< |
    % Bar 10
    s1\sf\> |
    % Bar 11
    s1_"dim. e poco riten." |
  }
  \alternative {
    \volta 1 {
      % Bar 12
      s2_"a tempo"\p\> s2 |
    }
    \volta 2 {
      % Bar 13
      s1_"a tempo"\p |
    }
  }
  % Bar 14
  s1\p\< |
  % Bar 15
  s1\sf\> |
  % Bar 16
  s1 |
  % Bar 17
  s1\< |
  % Bar 18
  s4\f s4\> s4\cresc s4\> |
  % Bar 19
  s2\> s2\> |
  % Bar 20
  s4\f s4_\markup { \italic "dim." } s2 |
  % Bar 21
  s2. s4\sf\> |
  % Bar 22
  s1\pp_"leggiero" |
  % Bar 23
  s2\< s2\> |
  % Bar 24
  s1 |
  % Bar 25
  s1 |
  % Bar 26
  s1\< |
  % Bar 27
  s1\sf\> |
  % Bar 28
  s1_"dim. e poco riten." |
  % Bar 29
  s1_"a tempo"\p |
  % Bar 30
  s1\cresc |
  % Bar 31
  s1\sf |
  % Bar 32
  s1\sf |
  % Bar 33
  s2\f s2\cresc |
  % Bar 34
  s4\< s4 s4\< s4 |
  % Bar 35
  s8\sf s8 s8\p_"legg." s8 s2 |
  % Bar 36
  s2. s8 s8\f |
  % Bar 37
  s8\sf s8 s8\p_"legg." s8 s2 |
  % Bar 38
  s2. s8 s8\f |
  % Bar 39
  s1\sf_"con fuoco" |
  % Bar 40
  s2\< s2\f\> |
  % Bar 41
  s2\sf\> s2\< |
  % Bar 42
  s1 |
  % Bar 43
  s1\f |
}

lhMusic = {
  \clef bass
  \set Staff.pedalSustainStyle = #'text
  % Bar 1
  r2\sustainOn \clef treble <c' f' a'>2(_1_2_4 |
  % Bar 2
  <c' d' f' g'>2_1_2_4_5\sustainOff <a c' ees' fis'>2_1_2_4_5 |
  % Bar 3
  <bes c' e' g'>8)\sustainOn r8 r8 \clef bass <c c'>8\staccato
  <c c'>8\staccato r8 r8 <c c'>8\staccato\sustainOff |
  % Bar 4
  <c c'>8\staccato\sustainOn r8 r8 <c c'>8\staccato
  <c c'>8\staccato r8 r8 <c c'>8\staccato\sustainOff |
  \repeat volta 2 {
    % Bar 5
    <f a c'>8\staccato\sustainOn <f a c'>8\staccato <f a c'>8\staccato\sustainOff <f a c'>8\staccato
    <f a c'>8\staccato <f a c'>8\staccato <f a c'>8\staccato <f a c'>8\staccato |
    % Bar 6
    <fis a c'>8\staccato\sustainOn <fis a c'>8\staccato <fis a c'>8\staccato\sustainOff <fis a c'>8\staccato
    <fis a c'>8\staccato <fis a c'>8\staccato <fis a c'>8\staccato <fis a c'>8\staccato |
    % Bar 7
    <g bes c'>8\staccato <g bes c'>8\staccato <g bes c'>8\staccato <g bes c'>8\staccato
    <g bes c'>8\staccato <g bes c'>8\staccato <g bes c'>8\staccato <g bes c'>8\staccato |
    % Bar 8
    <e g c'>8\staccato <e g c'>8\staccato <e g c'>8\staccato <e g c'>8\staccato
    <e g c'>8\staccato <e g c'>8\staccato <e g c'>8\staccato <e g c'>8\staccato |
    % Bar 9
    <f a c'>8\staccato <f a c'>8\staccato <f a c'>8\staccato <f a c'>8\staccato
    \clef treble <bes cis' g'>8\staccato <bes cis' g'>8\staccato <bes cis' g'>8\staccato <bes cis' g'>8\staccato |
    % Bar 10
    <bes cis' g'>8\staccato <bes cis' g'>8\staccato <bes d' f'>8\staccato <bes d' f'>8\staccato
    <bes c' e' a'>8\staccato <bes c' e' a'>8\staccato <bes c' e' g'>8\staccato <bes c' e' g'>8\staccato |
    % Bar 11
    <c' e'>8\staccato <c' e'>8\staccato \clef bass <f a c'>8\staccato <f a c'>8\staccato
    <f bes d'>8\staccato <f bes d'>8\staccato <g bes c'>8\staccato <g bes c'>8\staccato |
  }
  \alternative {
    \volta 1 {
      % Bar 12
      <f a c'>8\staccato <f a c'>8\staccato <f bes d'>8\staccato <f bes d'>8\staccato
      <g bes c'>8\staccato <g bes c'>8\staccato <f a>8\staccato <f a>8\staccato |
    }
    \volta 2 {
      % Bar 13
      <f a c'>8\staccato r8 r8 <f, f>8\staccato
      <f, f>8\staccato r8 r8 <f, f>8\staccato |
    }
  }
  % Bar 14
  d,8\staccato\sustainOn d8\staccato f,8\staccato f8\staccato\sustainOff
  gis,8\staccato gis8\staccato a,8\staccato a8\staccato |
  % Bar 15
  a,8\staccato\sustainOn a8\staccato g,8\staccato g8\staccato\sustainOff
  f,8\staccato f8\staccato c,8\staccato e8\staccato |
  % Bar 16
  g,8\staccato e8\staccato a,8\staccato f8\staccato
  b,8\staccato f8\staccato g,8\staccato d8\staccato |
  % Bar 17
  a,8\staccato e8\staccato g,8\staccato d8\staccato
  f,8\staccato c8\staccato e,8\staccato c8\staccato |
  % Bar 18
  d,8(\sustainOn d8)\sustainOff a,,8( a,8) f,8( d8) b,,8( b,8) |
  % Bar 19
  g,8(\sustainOn f8)\sustainOff f,8( d8) g,8( g8) f,8( g8) |
  % Bar 20
  c8\staccato\sustainOn c'8\staccato c8\staccato c'8\staccato\sustainOff
  c8\staccato c'8\staccato c8\staccato c'8\staccato |
  % Bar 21
  c8\staccato c'8\staccato c8\staccato c'8\staccato
  c8\staccato c'8\staccato c8\staccato c'8\staccato |
  % Bar 22
  <f a c'>8\staccato\sustainOn <f a c'>8\staccato <f a c'>8\staccato\sustainOff <f a c'>8\staccato
  <f a c'>8\staccato <f a c'>8\staccato <f a c'>8\staccato <f a c'>8\staccato |
  % Bar 23
  <fis a c'>8\staccato <fis a c'>8\staccato <fis a c'>8\staccato <fis a c'>8\staccato
  <fis a c'>8\staccato <fis a c'>8\staccato <fis a c'>8\staccato <fis a c'>8\staccato |
  % Bar 24
  <g bes c'>8\staccato <g bes c'>8\staccato <g bes c'>8\staccato <g bes c'>8\staccato
  <g bes c'>8\staccato <g bes c'>8\staccato <g bes c'>8\staccato <g bes c'>8\staccato |
  % Bar 25
  <e g c'>8\staccato <e g c'>8\staccato <e g c'>8\staccato <e g c'>8\staccato
  <e g c'>8\staccato <e g c'>8\staccato <e g c'>8\staccato <e g c'>8\staccato |
  % Bar 26
  <f a c'>8\staccato <f a c'>8\staccato <f a c'>8\staccato <f a c'>8\staccato
  \clef treble <bes cis' g'>8\staccato <bes cis' g'>8\staccato <bes cis' g'>8\staccato <bes cis' g'>8\staccato |
  % Bar 27
  <bes cis' g'>8\staccato <bes cis' g'>8\staccato <bes d' f'>8\staccato <bes d' f'>8\staccato
  <bes c' e' a'>8\staccato <bes c' e' a'>8\staccato <bes c' e' g'>8\staccato <bes c' e' g'>8\staccato |
  % Bar 28
  <c' e'>8\staccato <c' e'>8\staccato \clef bass <f a c'>8\staccato <f a c'>8\staccato
  <f bes d'>8\staccato <f bes d'>8\staccato <g bes c'>8\staccato <g bes c'>8\staccato |
  % Bar 29
  <f a c'>8\staccato\sustainOn r8 r8 <f f'>8\staccato
  <f f'>8\staccato r8 r8 <ees ees'>8\staccato\sustainOff |
  % Bar 30
  <des des'>8\marcato\sustainOn r8 r8 <des des'>8\staccato
  <des des'>8\staccato r8 r8 <c c'>8\staccato\sustainOff |
  % Bar 31
  <c c'>8\marcato\sustainOn r8 r8 <c c'>8\staccato
  <c c'>8\staccato r8 r8 <bes, bes>8\staccato\sustainOff |
  % Bar 32
  <bes, bes>8\marcato\sustainOn r8 r8 <bes, bes>8\staccato
  <bes, bes>8\staccato r8 r8 <a, a>8\staccato\sustainOff |
  % Bar 33
  <a, a>8\marcato\sustainOn <a c'>8\staccato <a c'>8\staccato <a c'>8\staccato
  <a c'>8\staccato <a c'>8\staccato <a c'>8\staccato <a c'>8\staccato\sustainOff |
  % Bar 34
  <a c'>8(_2_4 <a d'>8)_1_3\staccato <a d'>8\staccato <a d'>8\staccato
  <a d'>8(_2_4 <b e'>8)_1_3\staccato <b e'>8\staccato <b e'>8\staccato |
  % Bar 35
  <f c' f'>8\staccato\sustainOn r8 c'8\staccato a8\staccato
  c'8\staccato a8\staccato c'8\staccato a8\staccato\sustainOff |
  % Bar 36
  <bes, bes>8\staccato\sustainOn r8 r8 <bes, bes>8\staccato
  <bes, bes>8\staccato\sustainOff r8 r8 <c, c>8\staccato\sustainOn |
  % Bar 37
  <f c' f'>8\staccato r8 c'8\staccato a8\staccato
  c'8\staccato a8\staccato c'8\staccato a8\staccato\sustainOff |
  % Bar 38
  <bes, bes>8\staccato\sustainOn r8 r8 <bes, bes>8\staccato
  <bes, bes>8\staccato\sustainOff r8 r8 <c, c>8\staccato\sustainOn |
  % Bar 39
  <f, f>4-> <e, e>4-> <d, d>4-> <c, c>4->\sustainOff |
  % Bar 40
  <bes,, bes,>4->\sustainOn <b,, b,>4-> <c, c>4-> <cis, cis>4-> |
  % Bar 41
  <d, d>4-> <ees, ees>4-> <e, e>4-> <ees, ees>4->\sustainOff |
  % Bar 42
  c,8\staccato\sustainOn c8\staccato c'8\staccato\sustainOff c'8\staccato
  c8\staccato\sustainOn c'8\staccato c'8\staccato c'8\staccato\sustainOff |
  % Bar 43
  <f, f>4\staccato\sustainOn r4\sustainOff r2 |
  \bar "|."
}

\score {
  \new PianoStaff <<
    \new Staff = "right" <<
      \global
      \new Voice = "rh" \rhMusic
      \new Dynamics \dynamics
    >>
    \new Staff = "left" <<
      \global
      \new Voice = "lh" \lhMusic
    >>
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" <<
        \global
        \new Voice = "rh" \rhMusic
        \new Dynamics \dynamics
      >>
      \new Staff = "left" <<
        \global
        \new Voice = "lh" \lhMusic
      >>
    >>
  }
  \midi {
    \tempo 4 = 168
  }
}
