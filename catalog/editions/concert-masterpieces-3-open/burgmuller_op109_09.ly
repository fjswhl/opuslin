\version "2.26.0"

\header {
  title = "18 Études de genre, Op. 109 — No. 9. La cloche des mâtines"
  subtitle = "(The Morning Bell)"
  composer = "Friedrich Burgmüller (1806-1874)"
  tagline = ##f
}

right = {
  \clef treble
  \key aes \major
  \time 3/4
  \tempo "Andante sostenuto" 4 = 84
  \set Staff.connectArpeggios = ##t

  % Page 16 (p20), System 1 (m. 0-3)
  \partial 4
  aes'4(\p | % m.0
  \repeat volta 2 {
    <<
      {
        \voiceOne
        c''2_\markup { \italic "espress." } bes'4 | % m.1
        c''2 bes'4 | % m.2
        c''2 bes'4 | % m.3
      }
      \new Voice {
        \voiceTwo
        r8 <c' ees'>8[ <c' ees'>8 <c' ees'>8] r8 <c' ees'>8 | % m.1
        r8 <c' ees'>8[ <c' ees'>8 <c' ees'>8] r8 <c' ees'>8 | % m.2
        r8 <des' ees'>8[ <des' ees'>8 <des' ees'>8] r8 <des' ees'>8 | % m.3
      }
    >>

    % Page 16 (p20), System 2 (m. 4-7)
    <<
      {
        \voiceOne
        aes'2 aes'4 | % m.4
        ees''2\>\! c''4 | % m.5
        c''2\sf\> bes'4\! | % m.6
        aes'2)\p r4 | % m.7
      }
      \new Voice {
        \voiceTwo
        r8 <aes des'>8[ <aes des'>8 <aes des'>8] r8 <aes des'>8 | % m.4
        r8 <ees' aes'>8[ <ees' aes'>8 <ees' aes'>8] r8 <ees' aes'>8 | % m.5
        r8 <ees' aes'>8[ <ees' aes'>8 <ees' aes'>8] r8 <ees' aes'>8 | % m.6
        r8 <c' ees'>8[ <c' ees'>8 <c' ees'>8 <c' ees'>8 <c' ees'>8] | % m.7
      }
    >>
  }
  \alternative {
    % Page 16 (p20), System 3 (m. 8-11)
    {
      <<
        { \voiceOne r4 r4 r8 aes'8( | } % m.8
        \new Voice { \voiceTwo <c' ees'>8[ <c' ees'>8 <c' ees'>8 <des' f'>8 <des' f'>8 <bes des'>8] | }
      >>
    }
    {
      <<
        { \voiceOne r8 aes'8->-.[ aes'8-. bes'8-. bes'8-. c''8-.] | } % m.9
        \new Voice { \voiceTwo <c' ees'>8[ ees'8 ees'8 ees'8 ees'8 ees'8] | }
      >>
    }
  }
  <<
    {
      \voiceOne
      c''4\mf\< ees''4\> d''8[ c''8]\! | % m.10
      r4 g''4-> f''8[ ees''8] | % m.11
    }
    \new Voice {
      \voiceTwo
      c''2. | % m.10
      c''4 b'!2 | % m.11
    }
  >>

  % Page 16 (p20), System 4 (m. 12-15)
  <<
    {
      \voiceOne
      d''4\> c''8\! r8 r4 | % m.12
      r4 r8 c''8[ bes'8 aes'8] | % m.13
      cis''4\< d''8)\! r8 r4 | % m.14
      r4 r8 fis''8([\sf\> g''8 c'''8])\! | % m.15
    }
    \new Voice {
      \voiceTwo
      g'4~ g'8[ g'8 bes'8 aes'8] | % m.12
      aes'4 g'2 | % m.13
      g'4~ g'8[ g'8 g'8 g'8] | % m.14
      aes'4 g'2 | % m.15
    }
  >>

  % Page 16 (p20), System 5 (m. 16-19)
  <<
    {
      \voiceOne
      aes''4\> g''8\! r8 r4 | % m.16
      r4 r8 bes'16.->[ c''64 bes'64] aes'16[ bes'16 c''16 des''16] | % m.17
      \oneVoice
      <aes' ees'' aes''>4\arpeggio\ff-\markup { \italic "a tempo possible" }~
      <aes' ees'' aes''>8[ <aes' ees'' aes''>8 <aes' ees'' g''>8 <aes' ees'' f''>8] | % m.18
      <aes' des'' f''>4\arpeggio\sf\>~
      <aes' des'' f''>8[ <aes' des'' f''>8 <aes' c'' ees''>8 <aes' bes' des''>8]\! | % m.19
    }
    \new Voice {
      \voiceTwo
      c''4~ c''8[ c''8 c''8 f''8] | % m.16
      c''4 bes'8 r8 r4 | % m.17
      s2. | % m.18
      s2. | % m.19
    }
  >>

  % Page 17 (p21), System 1 (m. 20-22)
  <c'' ees''>4\p~ <c'' ees''>8[ <bes' des''>8 c''8-. bes'8-.] | % m.20
  bes'8-.[ aes'8-. bes'8-. aes'8-.]
  aes'16.->\<[ bes'64 aes'64] g'!16[ aes'16]\! | % m.21
  c''16(\mf\< b'!16 d''16 c''16 ees''16 d''16 f''16 ees''16\> ges''16 f''16 ees''16 d''16)\! | % m.22

  % Page 17 (p21), System 2 (m. 23-25)
  d''16(\p ees''16 f''16 ees''16 b'!16 c''16 des''16 c''16 g'!16 a'!16 bes'!16 c''16) | % m.23
  ees'16(\pp-\markup { \italic "a tempo stacc." } des'16-. c'16-. bes16-. aes16-. g16-. f16-. ees16-.) r4 | % m.24
  r4 f'4 f'4( | % m.25

  % Page 17 (p21), System 3 (m. 26-29)
  <<
    {
      \voiceOne
      c''2\p-\markup { \italic "a tempo" } bes'4 | % m.26
      c''2 bes'4 | % m.27
      c''2 bes'4 | % m.28
      aes'2 aes'4 | % m.29
    }
    \new Voice {
      \voiceTwo
      r8 <c' ees'>8[ <c' ees'>8 <c' ees'>8] r8 <c' ees'>8 | % m.26
      r8 <c' ees'>8[ <c' ees'>8 <c' ees'>8] r8 <c' ees'>8 | % m.27
      r8 <des' ees'>8[ <des' ees'>8 <des' ees'>8] r8 <des' ees'>8 | % m.28
      r8 <aes des'>8[ <aes des'>8 <aes des'>8] r8 <aes des'>8 | % m.29
    }
  >>

  % Page 17 (p21), System 4 (m. 30-33)
  <<
    {
      \voiceOne
      ees''2\>\! c''4 | % m.30
      c''2\sf\> bes'4\! | % m.31
      aes'2.)\p | % m.32
      aes'4(\dim g'4 f'4 | % m.33
    }
    \new Voice {
      \voiceTwo
      r8 <ees' aes'>8[ <ees' aes'>8 <ees' aes'>8] r8 <ees' aes'>8 | % m.30
      r8 <ees' aes'>8[ <ees' aes'>8 <ees' aes'>8] r8 <ees' aes'>8 | % m.31
      r8 <c' ees'>8[ <c' ees'>8 <c' ees'>8 <c' ees'>8 <c' ees'>8] | % m.32
      r8 <des' ees'>8 r8 <des' ees'>8 r8 <des' ees'>8 | % m.33
    }
  >>

  % Page 17 (p21), System 5 (m. 34-38)
  <<
    {
      \voiceOne
      aes'2.\! | % m.34
      aes'4 c''4 f'4 | % m.35
      g'2) r4 | % m.36
      s2. | % m.37
      \oneVoice
      s2. \bar "|." | % m.38
    }
    \new Voice {
      \voiceTwo
      r8 <c' ees'>8[ <c' ees'>8 <c' ees'>8 <c' ees'>8 <c' ees'>8] | % m.34
      r8 <des' ees'>8 r8 <des' ees'>8 r8 <des' ees'>8 | % m.35
      r8 <c' ees'>8[ <c' ees'>8 <bes des'>8 <bes des'>8 <aes c'>8] | % m.36
      <aes c'>8 r8 r4 r4 | % m.37
      s2. | % m.38
    }
  >>
}

left = {
  \clef bass
  \key aes \major
  \time 3/4

  % Page 16 (p20), System 1 (m. 0-3)
  \partial 4
  r4 | % m.0
  \repeat volta 2 {
    <aes,, aes,>8\sustainOn r8 \clef treble ees''8-^-.-\sustainOff r8 r4 \clef bass | % m.1
    <aes,, aes,>8\sustainOn r8 \clef treble ees''8-^-.-\sustainOff r8 r4 \clef bass | % m.2
    <ees, ees>8\sustainOn r8 \clef treble ees''8-^-.-\sustainOff r8 r4 \clef bass | % m.3

    % Page 16 (p20), System 2 (m. 4-7)
    <des, des>8\sustainOn r8 \clef treble ees''8-^-.-\sustainOff r8 r4 \clef bass | % m.4
    <aes,, aes,>8\sustainOn r8 \clef treble ees''8-^-.-\sustainOff r8 r4 \clef bass | % m.5
    <f,, c, f,>8\sustainOn\arpeggio r8 \clef treble ees''8-^-.-\sustainOff r8 r4 \clef bass | % m.6
    <aes,, aes,>8\sustainOn r8 \clef treble ees''8-^-.-\sustainOff r8 r4 \clef bass | % m.7
  }
  \alternative {
    % Page 16 (p20), System 3 (m. 8-11)
    { r8 <aes, aes>8[ <aes, aes>8 <g, g>8 <g, g>8 <c ees>8] | } % m.8
    { r8 <aes c'>8[ <aes c'>8 <aes c'>8 <aes c'>8 <aes c'>8] | } % m.9
  }
  f,8\sustainOn[ <aes c' ees'>8\sustainOff <aes c' ees'>8 <aes c' ees'>8 <aes c' ees'>8 <aes c' ees'>8] | % m.10
  g!8\sustainOn \clef treble <g d' f'>8[\sustainOff <g d' f'>8 <g d' f'>8 <g d' f'>8 <g d' f'>8] \clef bass | % m.11

  % Page 16 (p20), System 4 (m. 12-15)
  aes8\sustainOn \clef treble <g c' ees'>8[\sustainOff <g c' ees'>8 <g c' ees'>8 <g c' ees'>8 <g c' ees'>8] \clef bass | % m.12
  g!8\sustainOn \clef treble <g b! d' f'>8[\sustainOff <g b! d' f'>8 <g b! d' f'>8 <g b! d' f'>8 <g b! d' f'>8] \clef bass | % m.13
  aes8\sustainOn \clef treble <g c' ees'>8[\sustainOff <g c' ees'>8 <g c' ees'>8 <g c' ees'>8 <g c' ees'>8] \clef bass | % m.14
  g!8\sustainOn \clef treble <g bes! c' e'!>8[\sustainOff <g bes! c' e'!>8 <g bes! c' e'!>8 <g bes! c' e'!>8 <g bes! c' e'!>8] \clef bass | % m.15

  % Page 16 (p20), System 5 (m. 16-19)
  aes8[ <c' f' aes'>8 <c' f' aes'>8 <c' f' aes'>8 <c' f' aes'>8 <c' f' aes'>8] | % m.16
  ees4. <g des' ees'>8[ <g des' ees'>8 <g des' ees'>8] | % m.17
  <aes,, aes,>8\sustainOn[ <aes c' ees'>8 <aes c' ees'>8]\sustainOff r8 r4 | % m.18
  <aes,, aes,>8\sustainOn[ <aes des' f'>8 <aes des' f'>8]\sustainOff r8 r4 | % m.19

  % Page 17 (p21), System 1 (m. 20-22)
  <c c'>8-.[ c'8-^-. \clef treble <ees' aes'>8-^-. r8] <ees' aes'>8-.[ <ees' aes'>8-.] | % m.20
  <d! f g aes>8-.[ <d! f g aes>8-. <d! f g aes>8-. <d! f g aes>8-.]
  <des! f g aes>8-.[ <des! f g aes>8-.] | % m.21
  <ees aes c'>2. | % m.22

  % Page 17 (p21), System 2 (m. 23-25)
  <aes ces'>4 r4 r4 \clef bass | % m.23
  <f aes c' f'>4 r4 f16-.[ ees16-. des16-. c16-.] | % m.24
  bes,16-.[ aes,16-. g,16-. f,16-.]
  ees,16-.[ des,16-. c,16-. b,,16-.]
  bes,,16-.[ aes,,16-. g,,16-. bes,,16-.] | % m.25

  % Page 17 (p21), System 3 (m. 26-29)
  <aes,, aes,>8\sustainOn r8 \clef treble ees''8-^-.-\sustainOff r8 r4 \clef bass | % m.26
  <aes,, aes,>8\sustainOn r8 \clef treble ees''8-^-.-\sustainOff r8 r4 \clef bass | % m.27
  <ees, ees>8\sustainOn r8 \clef treble ees''8-^-.-\sustainOff r8 r4 \clef bass | % m.28
  <des, des>8\sustainOn r8 \clef treble ees''8-^-.-\sustainOff r8 r4 \clef bass | % m.29

  % Page 17 (p21), System 4 (m. 30-33)
  <aes,, aes,>8\sustainOn r8 \clef treble ees''8-^-.-\sustainOff r8 r4 \clef bass | % m.30
  <f,, c, f,>8\sustainOn\arpeggio r8 \clef treble ees''8-^-.-\sustainOff r8 r4 \clef bass | % m.31
  <aes,, aes,>8\sustainOn r8 \clef treble ees''8-^-.-\sustainOff r8 r4 \clef bass | % m.32
  <ees, ees>8\sustainOn r8 \clef treble ees''8-^-.-\sustainOff r8 r4 \clef bass | % m.33

  % Page 17 (p21), System 5 (m. 34-38)
  <aes,, aes,>8\sustainOn r8 \clef treble ees''8-^-.-\sustainOff r8 r4 \clef bass | % m.34
  <ees, ees>8\sustainOn r8 \clef treble ees''8-^-.-\sustainOff r8 r4 \clef bass | % m.35
  <aes,, aes,>8\sustainOn[ aes8\sustainOff aes8 ees8 ees8 f8] | % m.36
  ees8_\markup { \italic "dim. e rall." }[ <ees aes c'>8 <ees aes c'>8 <ees aes c'>8 <ees aes c'>8 <ees aes des' ees'>8] | % m.37
  <<
    { <ees, aes, ees aes c'>2.\pp\fermata }
    { s2\sustainOn s4\sustainOff }
  >> \bar "|." | % m.38
}

music = \new PianoStaff \with {
  connectArpeggios = ##t
} <<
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
    \tempo 4 = 84
  }
}
