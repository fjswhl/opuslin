\version "2.26.0"

\header {
  title = "18 Études de genre, Op. 109 — No. 17. La marche"
  composer = "Friedrich Burgmüller (1806-1874)"
  tagline = ##f
}

right = {
  \clef treble
  \key f \major
  \time 4/4
  \tempo "Allegro maestoso" 4 = 112

  \repeat segno 2 {
    \repeat volta 2 {
      % Section A — Page 32 (p36), System 1 (pickup + mm. 1-3)
      \partial 4 c'8.-1(\f\< d'32 e'32 | % m. 0
      f'8-.\!) r8 <c'' f'' a''>4\arpeggio\staccatissimo\fz <b' f'' gis''>4\arpeggio\staccatissimo\fz <c'' f'' a''>4\arpeggio\staccatissimo\fz | % m. 1
      <c'' f'' a''>8\arpeggio\staccatissimo\f\> r16 bes''16-4( g''8-.-3)\! r16 e''16-2( c''8-.-1) r16 bes'16-4( g'8-.) r16 bes'16( | % m. 2
      a'8-.) r8 <c'' f'' a''>4\arpeggio\staccatissimo\fz <b' f'' gis''>4\arpeggio\staccatissimo\fz <c'' f'' a''>4\arpeggio\staccatissimo\fz | % m. 3

      % Page 32 (p36), System 2 (mm. 4-6)
      <c'' f'' a''>8\arpeggio\staccatissimo\f\> r16 bes''16( g''8-.)\! r16 e''16( c''8-.) r16 bes'16( g'8-.) r16 bes'16( | % m. 4
      a'4-.) <a' a''>8.\marcato\< <b' b''>16-. <c'' c'''>4-. <d'' d'''>4-.\! | % m. 5
      <e'' e'''>4\marcato\f e'16-1( a'-2 c''-4 e''-5 e''-1_\markup { \italic cresc. } a'' c''' e'''-5 \ottava #1 e'''-1 a''' c'''' e''''-5 | % m. 6

      % Page 32 (p36), System 3a (mm. 7-8)
      <e''' e''''>8\marcato\sf) \ottava #0 r8 b'8.-2(\p_\markup { \italic dolce } c''16 e''8-.) r16 d''16( b'8-.) r16 c''16( | % m. 7
      \set Timing.measureLength = #(ly:make-moment 3/4)
      a'8-.) r8 e'''8.-1(\f\< fis'''32 gis'''32 a'''8-.\fz\!) r8 | % m. 8
      \set Timing.measureLength = #(ly:make-moment 4/4)
    }

    \repeat volta 2 {
      % Section B — Page 32 (p36), System 3b (pickup + m. 9)
      \set Timing.measureLength = #(ly:make-moment 1/4)
      a'8.-1(\p\< bes'32 b'32 | % m. 8b
      \set Timing.measureLength = #(ly:make-moment 4/4)
      c''8-.\!) r8 <e' g' c''>4\arpeggio\staccatissimo\p <dis' fis' c''>4\arpeggio\staccatissimo <e' g' c''>4\arpeggio\staccatissimo | % m. 9

      % Page 32 (p36), System 4 (mm. 10-12)
      <f' a' d''>8\arpeggio\staccatissimo_\markup { \italic delicato } r16 a'16-1( g''8-.-4) r16 e''16( a''8-.) r16 e''16( \slashedGrace g''8 f''8-.) r16 c''16( | % m. 10
      c''4-.) <e' g' c''>4\arpeggio\staccatissimo <dis' fis' c''>4\arpeggio\staccatissimo <e' g' c''>4\arpeggio\staccatissimo | % m. 11
      <f' a' d''>8\arpeggio\staccatissimo r16 a'16-1(\< g''8-.) r16 e''16-1( a''8-.) r16 a''16-2( <d'' d'''>8.\accent <c'' c'''>16-.\!) | % m. 12

      % Page 32 (p36), System 5 (mm. 13-15)
      <a' a''>8\marcato\f_\markup { \italic energico } r16 f''16-4( cis''8-.-3) r16 bes'16-2( a'8-.-1) r16 f'16-4(\> e'8. dis'16\! | % m. 13
      e'8-.-1)\< r16 g'16-2( bes'8-.-3) r16 e''16-1( g''8-.) r16 bes''16-3( e'''8-.-5) r16 <bes'' e'''>16-.\! | % m. 14
      <aes'' aes'''>8\marcato\ff r16 <f'' f'''>16-. r16 <d'' d'''>16-. r16 <b' b''>16-. r16 <bes' bes''>16-. r16 <g' g''>16-. r16 <e' e''>16-. r16 <c' c''>16-. | % m. 15

      % Page 33 (p37), System 1 (mm. 16-19)
      <c' c''>8-. r16 <a c' f'>16-.\< <a c' f'>8-. r16 <c' f' a'>16-. <c' f' a'>4-.\sf\! <bes c' g'>4-5(\> | % m. 16
      <a c' f'>8-.-4)\! r8 <c'' f'' a''>4\arpeggio\staccatissimo\fz <b' f'' gis''>4\arpeggio\staccatissimo\fz <c'' f'' a''>4\arpeggio\staccatissimo\fz | % m. 17
      <c'' f'' a''>8\arpeggio\staccatissimo\f\> r16 bes''16( g''8-.)\! r16 e''16( c''8-.) r16 bes'16( g'8-.) r16 bes'16( | % m. 18
      a'8-.) r8 <c'' f'' a''>4\arpeggio\staccatissimo\fz <b' f'' gis''>4\arpeggio\staccatissimo\fz <c'' f'' a''>4\arpeggio\staccatissimo\fz | % m. 19

      % Page 33 (p37), System 2 (mm. 20-22)
      <c'' f'' a''>8\arpeggio\staccatissimo\f\> r16 bes''16( g''8-.)\! r16 e''16( c''8-.) r16 bes'16( g'8-.) r16 bes'16( | % m. 20
      a'4-.) c''8-1\marcato\ff <fis'' a''>8 d''8-1\marcato <fis'' a''>8 ees''8-2\marcato <fis'' a''>8 | % m. 21
      d''8-1\marcato <g'' d'''>8 c''8\marcato <e'' g''>8 c''8\marcato <f'' c'''>8 f''8.(\> g''16\! | % m. 22

      % Page 33 (p37), System 3a (mm. 23-24, Fine)
      <<
        { <c'' f'' a''>8\arpeggio\staccatissimo\sf c'''16-5( a''16-4 f''16-2 c''16-1) r8 r8. a'16 a'8.(\> g'16)\! | }
        \\
        { s4. \once \stemDown a'16-1_\markup { \italic L.H. } f'16-2 c'8-. r8 e'4 | }
      >> % m. 23
      \set Timing.measureLength = #(ly:make-moment 3/4)
      f'8-.) r8 \ottava #1 c''''8.(\f\< d''''32 e''''32 f''''8-.\fz\!) \ottava #0 r8 | % m. 24
      \set Timing.measureLength = #(ly:make-moment 4/4)
    }

    \volta 2 \fine
    \volta 1 {
      \repeat volta 2 {
        % Section C (Trio) — Page 33 (p37), System 3b (pickup + m. 25)
        \key bes \major
        \set Timing.measureLength = #(ly:make-moment 1/4)
        f'4-2(\p_\markup { \italic dolce } | % m. 24b
        \set Timing.measureLength = #(ly:make-moment 4/4)
        f'4-1~ f'16[ d''-4 bes'-2 f'-1] f''8-.) r8 e''!4\tenuto-.( | % m. 25

        % Page 33 (p37), System 4 (mm. 26-29)
        g''4\tenuto-. f''4\tenuto-. \acciaccatura { f''32 g'' a'' } bes''8-.) r8 d''4-3\( | % m. 26
        d''8-2(\> f''8 ees''8 b'8)\! c''8 d''8-. ees''8-.-4 e''8-.-1 | % m. 27
        g''8-3(\> d''8 bes''8 a''8)\! ees''8-2_\markup { \italic dim. } c''8-1 g''8-5 f''8\) | % m. 28
        \acciaccatura f''8 f'4-1(\p~ f'16[ d''16 bes'16 f'16] f''8-.) r16 f''16( a''8.-4\> g''16-3\!) | % m. 29

        % Page 33 (p37), System 5 (mm. 30-32, D.C.)
        \tuplet 3/2 { g''16-2(\sf\> a''16 g''16 } f''8-.) \tuplet 3/2 { f''16-2(_\markup { \italic dim. } a''16 f''16 } ees''8-.)\! \tuplet 3/2 { ees''16-3( f''16 ees''16 } d''8-.) a'8-1( ges''8-5) | % m. 30
        a'8-2(\p d'8 f'8 g'8 b'8-1_\markup { \italic { poco riten. } } c''8 ees''8-.) r16 a'16-3( | % m. 31
        \set Timing.measureLength = #(ly:make-moment 3/4)
        <f' d''>2~ <f' d''>8) r8 | % m. 32
        \set Timing.measureLength = #(ly:make-moment 4/4)
      }
    }
  }
}

left = {
  \clef bass
  \key f \major
  \time 4/4

  \repeat segno 2 {
    \repeat volta 2 {
      % Section A — Page 32 (p36), System 1 (pickup + mm. 1-3)
      \partial 4 c8.-4( d32 e32 | % m. 0
      f8-.\sustainOn) r8 \clef treble <c' f' a'>4\arpeggio\staccatissimo <d' f' gis'>4\arpeggio\staccatissimo\sustainOff <c' f' a'>4\arpeggio\staccatissimo \clef bass | % m. 1
      <c, c>4\sustainOn <bes c' e'>4-.\sustainOff c4-. <bes c' e'>4-. | % m. 2
      <f, f>4-.\sustainOn \clef treble <c' f' a'>4\arpeggio\staccatissimo <d' f' gis'>4\arpeggio\staccatissimo\sustainOff <c' f' a'>4\arpeggio\staccatissimo \clef bass | % m. 3

      % Page 32 (p36), System 2 (mm. 4-6)
      <c, c>4-.\sustainOn <bes c' e'>4-.\sustainOff c4-. <bes c' e'>4-. | % m. 4
      <f, f>4\sustainOn <f a c'>4 <f a c'>4\sustainOff <f a b>4 | % m. 5
      <e a c'>4\sustainOn <e a c'>4 <e a c'>4 <e a c'>4\sustainOff | % m. 6

      % Page 32 (p36), System 3a (mm. 7-8)
      <e, e>8\sustainOn r8 <gis b e'>4 <gis b e'>4\sustainOff <gis b e'>4 | % m. 7
      \set Timing.measureLength = #(ly:make-moment 3/4)
      <a c'>8-. r8 <a, a>8-.\sustainOn r8 <a,, a,>8-.\sustainOff r8 | % m. 8
      \set Timing.measureLength = #(ly:make-moment 4/4)
    }

    \repeat volta 2 {
      % Section B — Page 32 (p36), System 3b (pickup + m. 9)
      \set Timing.measureLength = #(ly:make-moment 1/4)
      a8.-4( bes32 b32 | % m. 8b
      \set Timing.measureLength = #(ly:make-moment 4/4)
      c'8-.) r8 <c bes>4\staccatissimo <c a>4\staccatissimo <c bes>4\staccatissimo | % m. 9

      % Page 32 (p36), System 4 (mm. 10-12)
      <c, c>4\accent\sustainOn <c f a>4 <c f a>4\sustainOff <c f a>4 | % m. 10
      <c, c>4-. <c bes>4\staccatissimo <c a>4\staccatissimo <c bes>4\staccatissimo | % m. 11
      <c, c>4\sustainOn <c g bes>4 <c g bes>4\sustainOff <c g bes>4 | % m. 12

      % Page 32 (p36), System 5 (mm. 13-15)
      <d, d>8-.\sustainOn <d f bes>8-. <d f bes>8-. <d f bes>8-. <d f bes>8-.\sustainOff <d f bes>8-. <d f bes>8-. <d f bes>8-. | % m. 13
      <des f bes>8-. <des f bes>8-. <des f bes>8-. <des f bes>8-. <des f bes>8-. <des f bes>8-. <des f bes>8-. <des f bes>8-. | % m. 14
      <b, d aes>8\marcato\sustainOn <f f'>8\marcato <d d'>8\marcato <b, b>8\marcato <bes, bes>8\marcato <g, g>8\marcato <e, e>8\marcato <c, c>8\marcato\sustainOff | % m. 15

      % Page 33 (p37), System 1 (mm. 16-19)
      <c, c>8-.\accent\sustainOn r16 <c, c>16-. <c, c>8-. r16 <c, c>16-.\sustainOff <c, c>4-. c8.-4( d32 e32 | % m. 16
      f8-.\sustainOn) r8 \clef treble <c' f' a'>4\arpeggio\staccatissimo <d' f' gis'>4\arpeggio\staccatissimo\sustainOff <c' f' a'>4\arpeggio\staccatissimo \clef bass | % m. 17
      <c, c>4\sustainOn <bes c' e'>4-.\sustainOff c4-. <bes c' e'>4-. | % m. 18
      <f, f>4-.\sustainOn \clef treble <c' f' a'>4\arpeggio\staccatissimo <d' f' gis'>4\arpeggio\staccatissimo\sustainOff <c' f' a'>4\arpeggio\staccatissimo \clef bass | % m. 19

      % Page 33 (p37), System 2 (mm. 20-22)
      <c, c>4-.\sustainOn <bes c' e'>4-.\sustainOff c4-. <bes c' e'>4-. | % m. 20
      <f, f>4-. <ees ees'>4\marcato <d d'>4\marcato <c c'>4\marcato | % m. 21
      <b, b>4\marcato <bes, bes>4\marcato <a, a>4\marcato <c c'>4( | % m. 22

      % Page 33 (p37), System 3a (mm. 23-24, Fine)
      <c c'>8-.) r8 r4 r4 <c bes>4( | % m. 23
      \set Timing.measureLength = #(ly:make-moment 3/4)
      <f a>8-.) r8 <f, f>8-.\sustainOn r8 <f,, f,>8-.\sustainOff r8 | % m. 24
      \set Timing.measureLength = #(ly:make-moment 4/4)
    }

    \volta 2 \fine
    \volta 1 {
      \repeat volta 2 {
        % Section C (Trio) — Page 33 (p37), System 3b (pickup + m. 25)
        \key bes \major
        \set Timing.measureLength = #(ly:make-moment 1/4)
        r4 | % m. 24b
        \set Timing.measureLength = #(ly:make-moment 4/4)
        bes,4\sustainOn <f bes d'>4 <f bes d'>4\sustainOff <g bes cis'>4 | % m. 25

        % Page 33 (p37), System 4 (mm. 26-29)
        f,4\sustainOn <f bes d'>4 <f bes d'>4\sustainOff <f bes d'>4 | % m. 26
        <f, f>4\sustainOn <f a ees'>4 <f a ees'>4\sustainOff <f a ees'>4 | % m. 27
        f,4\sustainOn <f bes d'>4 <f bes d'>4\sustainOff <f bes d'>4 | % m. 28
        bes,4\sustainOn <f bes d'>4 <f bes d'>4\sustainOff <d f bes>4 | % m. 29

        % Page 33 (p37), System 5 (mm. 30-32, D.C.)
        <ees g bes>4\sustainOn <e g b>4\sustainOff <f a c'>4 <ees ges c'>4 | % m. 30
        <f, f>4\sustainOn <f bes d'>4-.\sustainOff <f, f>4\sustainOn <f a ees'>4-.\sustainOff | % m. 31
        \set Timing.measureLength = #(ly:make-moment 3/4)
        r4 <bes,, bes,>8-.\sustainOn r8 <bes, bes>8-.\sustainOff r8 | % m. 32
        \set Timing.measureLength = #(ly:make-moment 4/4)
      }
    }
  }
}

music = \new PianoStaff <<
  \new Staff = "right" \right
  \new Staff = "left" \left
>>

\score {
  \music
  \layout { }
}

\score {
  \unfoldRepeats { \music }
  \midi {
    \tempo 4 = 112
  }
}
