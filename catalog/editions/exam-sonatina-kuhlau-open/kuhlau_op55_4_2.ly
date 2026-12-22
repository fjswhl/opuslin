\version "2.26.0"

\header {
  title = "Sonatina in F major, Op. 55 No. 4 — II. Andantino con espressione"
  composer = "Friedrich Kuhlau (1786–1832)"
  tagline = ##f
}

upper = {
  \clef treble
  \key bes \major
  \time 3/4
  \tempo "Andantino con espressione"

  \repeat volta 2 {
    <d'' f''>4\p_\markup { \italic "sostenuto." } <d'' f''>4 <d'' f''>4 | % m.1
    <d'' f''>4. <c'' ees''>8 <bes' d''>4 | % m.2
    <bes' d''>4 <c'' ees''>4.\> <bes' d''>8\! | % m.3
    <a' c''>2~ <a' c''>4 | % m.4
    <a c'>4 <a c'>4 <a c'>4 | % m.5
    <bes f'>8.[ d'16 bes'8. f'16 d''8. bes'16] | % m.6
    f''4 <bes d'>4_\markup { \italic "smorz:" } <a c'>4 | % m.7
    <a c'>2( bes4) | % m.8
  }

  \repeat volta 2 {
    c''2_\markup { \italic "ligato e cresc." } cis''4 | % m.9
    d''8.[ f''16] bes''4. d'''8 | % m.10
    c'''8.\>[ a''16] f''4.\!\p f''8 | % m.11
    g''8.\>[ f''16] d''4.\! d''8 | % m.12
    f''8.\>[ ees''16] c''4.\! cis''8 | % m.13
    d''8.\>[ c''16] bes'4.\! bes'8 | % m.14
    a'8.[ c''16] <c'' ees''>4.\> <bes' d''>8\! | % m.15
    <a' c''>4~ <a' c''>8 f'8[_\markup { \italic "dim:" } <e' f'>8 <ees' f'>8] | % m.16
    <d' f'>4 <d' f'>4 <d' f'>4 | % m.17
    <d' f'>4. <c' ees'>8 <bes d'>4 | % m.18
    <bes d'>4 <c' ees'>4.\> <bes d'>8\! | % m.19
    <a c'>2~ <a c'>4 | % m.20
    <a' c''>4 <a' c''>4 <a' c''>4 | % m.21
    <bes' f''>8.[ d''16 bes''8. f''16 d'''8. bes''16] | % m.22
    f'''4 <bes d'>4_\markup { \italic "smorz:" } <a c'>4 | % m.23
    <a c'>2( bes4) | % m.24
  }

  <a' c''>2( bes'4) | % m.25
  <f''~ a''>2.(\pp | % m.26
  <f'' bes''>4) r4 r4 \bar "|." | % m.27
}

lower = {
  \clef bass
  \key bes \major
  \time 3/4

  \repeat volta 2 {
    <bes f'>4 <bes f'>4 <bes f'>4 | % m.1
    <bes f'>2. | % m.2
    <bes f'>4 <a f'>4 <bes f'>4 | % m.3
    <f f'>4 <f f'>4 r4 | % m.4
    <ees f>4 <ees f>4 <ees f>4 | % m.5
    <d f>4 r4 r4 | % m.6
    r4 f4 <f, ees>4 | % m.7
    <f, ees>2( <bes, d>4) | % m.8
  }

  \repeat volta 2 {
    <a ees'>8[ f' <a ees'> f' <a ees'> f'] | % m.9
    <bes d'>8[ f' <bes d'> f' <bes d'> f'] | % m.10
    <a ees'>8[ f' <a ees'> f' <a ees'> f'] | % m.11
    <bes d'>8[ f' <bes d'> f' <bes d'> f'] | % m.12
    <a ees'>8[ f' <a ees'> f' <a ees'> f'] | % m.13
    <bes d'>8[ f' <bes d'> f' <bes d'> f'] | % m.14
    <c' ees'>8[ f' a f' bes f'] | % m.15
    f8[ f' f'] r8 r4 | % m.16
    <bes, f>4 <bes, f>4 <bes, f>4 | % m.17
    <bes, f>2. | % m.18
    <bes, f>4 <a, f>4 <bes, f>4 | % m.19
    <f, f>4 <f, f>4 r4 \clef treble | % m.20
    <ees' f'>4 <ees' f'>4 <ees' f'>4 | % m.21
    <d' f'>4 r4 r4 \clef bass | % m.22
    r4 f4 <f, ees>4 | % m.23
    <f, ees>2( <bes, d>4) | % m.24
  }

  <f ees'>2( <bes d'>4) \clef treble | % m.25
  <f' c'' ees''>2.( | % m.26
  <bes' d''>4) r4 r4 | % m.27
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
    \tempo 4 = 66
  }
}
