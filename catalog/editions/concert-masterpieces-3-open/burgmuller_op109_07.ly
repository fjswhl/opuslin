\version "2.26.0"

\header {
  title = "18 Études de genre, Op. 109 — No. 7. Berceuse (Cradle Song)"
  composer = "Friedrich Burgmüller (1806-1874)"
  tagline = ##f
}

right = {
  \clef treble
  \key f \major
  \time 3/8
  \tempo "Andantino con moto" 8 = 112
  \set Staff.connectArpeggios = ##t

  % Page 13 (p17), System 1 (m. 1-5)
  <<
    {
      \voiceOne
      a'4(\pp-\markup { \italic "Cantabile" } f''8 | % m.1
      \acciaccatura e''8 g''4 bes'8 | % m.2
      e''4 a'8 | % m.3
      a'4 g'8) | % m.4
      a'4(\< g''8\! | % m.5
    }
    \new Voice {
      \voiceTwo
      a'16 f'16 c'4 | % m.1
      \grace s8 g''16 bes'16 a'4 | % m.2
      e''16 g'16 c'4 | % m.3
      a'16 f'16 c'4 | % m.4
      a'16 f'16 c'4 | % m.5
    }
  >>

  % Page 13 (p17), System 2 (m. 6-10)
  <<
    {
      \voiceOne
      \acciaccatura e''8 a''4\> g''8\! | % m.6
      c''4 c''16 bes'16 | % m.7
      c''4.) | % m.8
    }
    \new Voice {
      \voiceTwo
      \grace s8 a''16 c''16 bes'4 | % m.6
      c''16 g'16 e'4 | % m.7
      c''16 a'16 f'4 | % m.8
    }
  >>
  \repeat volta 2 {
    <<
      {
        \voiceOne
        g''4(\f\> e''8\! | % m.9
        c''4 a'8) | % m.10
      }
      \new Voice {
        \voiceTwo
        g''16 d''16 bes'4 | % m.9
        c''16 a'16 g'4 | % m.10
      }
    >>

    % Page 13 (p17), System 3 (m. 11-15)
    <<
      {
        \voiceOne
        a'4( a'8 | % m.11
        \appoggiatura { g'16 a'16 } bes'4\sf\> a'8\! | % m.12
        \acciaccatura f'8 f''4\f\> c''16^\markup { \italic "dim." } bes'16\! | % m.13
        c''4\p f''8) | % m.14
        \oneVoice
        \tupletDown
        \tuplet 5/4 { e''32(_\markup { \italic "dolce e rall." } f''32 e''32 dis''32 e''32) }
        \acciaccatura e''8 d'''!8[ e''8] | % m.15
      }
      \new Voice {
        \voiceTwo
        a'16 f'16 cis'4 | % m.11
        \grace s8 bes'16 f'16 d'4 | % m.12
        \grace s8 f''16 aes'16 f'4 | % m.13
        c''16 a'!16 f'4 | % m.14
        s4. | % m.15
      }
    >>
  }
  \alternative {
    % Page 13 (p17), System 4 (m. 16-20)
    {
      <<
        { \voiceOne f''4.\p-\markup { \italic "a tempo" } | } % m.16
        \new Voice { \voiceTwo f''16 c''16 a'4 | }
      >>
    }
    {
      <<
        { \voiceOne f''4\p-\markup { \italic "a tempo dolce." } a'16\< bes'16\! | } % m.17
        \new Voice { \voiceTwo f''16 c''16 a'4 | }
      >>
    }
  }
  <<
    {
      \voiceOne
      c''4(\> a'8\! | % m.18
      a'4 bes'16\< c''16\! | % m.19
      c''4\> a'8\!) | % m.20
    }
    \new Voice {
      \voiceTwo
      c''16 f'16 c'4 | % m.18
      a'16 f'16 c'4 | % m.19
      c''16 f'16 c'4 | % m.20
    }
  >>

  % Page 13 (p17), System 5 (m. 21-25)
  <<
    {
      \voiceOne
      a'4( a'8) | % m.21
      \acciaccatura g'8 a'4(\dim a'8) | % m.22
      \acciaccatura g'8 a'4\p(~ a'16 bes'16 | % m.23
      a'16 g'16 f'16 e'16 f'8 | % m.24
      \oneVoice
      <a c' f'>4.\pp\arpeggio\fermata) \bar "|." | % m.25
    }
    \new Voice {
      \voiceTwo
      a'16 f'16 c'4 | % m.21
      \grace s8 a'16 f'16 c'4 | % m.22
      \grace s8 a'4 s8 | % m.23
      s4 c'16 bes16 | % m.24
      s4. | % m.25
    }
  >>
}

left = {
  \clef bass
  \key f \major
  \time 3/8

  % Page 13 (p17), System 1 (m. 1-5)
  f,8\sustainOn r16 a16( f16 c16)\sustainOff | % m.1
  \grace s8 f,8\sustainOn r16 a16( f16 c16)\sustainOff | % m.2
  c,8\sustainOn r16 bes16( e16 c16)\sustainOff | % m.3
  f,8\sustainOn r16 a16( f16 c16)\sustainOff | % m.4
  f,8\sustainOn r16 a16( f16 c16)\sustainOff | % m.5

  % Page 13 (p17), System 2 (m. 6-10)
  \grace s8 f,8\sustainOn r16 c'16( g16 c16)\sustainOff | % m.6
  c,8\sustainOn r16 bes16( g16 c16)\sustainOff | % m.7
  f,8\sustainOn r16 a16( f16 c16)\sustainOff | % m.8
  \repeat volta 2 {
    g,8\sustainOn r16 c'16( bes16 g16)\sustainOff | % m.9
    f,8\sustainOn r16 c'16( a16 f16)\sustainOff | % m.10

    % Page 13 (p17), System 3 (m. 11-15)
    e8~\sustainOn e16 a16( g16 e16)\sustainOff | % m.11
    \grace s8 d8~\sustainOn d16 a16( f16 d16)\sustainOff | % m.12
    \grace s8 b,!8\sustainOn r16 d'16(\> aes16 f16)\!\sustainOff | % m.13
    c8\sustainOn r16 c'16( a!16 f16)\sustainOff | % m.14
    c8~\sustainOn c16 \grace s8 bes16( g16 c16)\sustainOff | % m.15
  }
  \alternative {
    % Page 13 (p17), System 4 (m. 16-20)
    { f,8\sustainOn r16 a16( f16 c16)\sustainOff | } % m.16
    { f,8\sustainOn r16 a16( f16 c16)\sustainOff | } % m.17
  }
  f,8\sustainOn r16 a16( f16 c16)\sustainOff | % m.18
  f,8\sustainOn r16 a16( f16 c16)\sustainOff | % m.19
  f,8\sustainOn r16 a16( f16 c16)\sustainOff | % m.20

  % Page 13 (p17), System 5 (m. 21-25)
  f,8\sustainOn r16 a16( f16 c16)\sustainOff | % m.21
  \grace s8 f,8\sustainOn r16 a16( f16 c16)\sustainOff | % m.22
  \grace s8 f,16(\sustainOn\< c16 f16 a16 c'16 d'16)\!\sustainOff | % m.23
  c'16(\> bes16 a16 bes16_\markup { \italic "dim." } a16_\markup { \italic "rall." } g16)\! | % m.24
  <<
    { <f, c f>4.\arpeggio\fermata }
    { s4\sustainOn s8\sustainOff }
  >> \bar "|." | % m.25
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
    \tempo 8 = 112
  }
}
