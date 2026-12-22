\version "2.26.0"

\header {
  title = "L'orage"
  subtitle = "No. 13 from 18 Études de genre, Op. 109"
  composer = "Friedrich Burgmüller (1806-1874)"
  tagline = ##f
}

#(set-global-staff-size 18)

\paper {
  #(set-paper-size "a4")
  ragged-last-bottom = ##f
}

global = {
  \key d \minor
  \time 4/4
  \tempo "Allegro." 4 = 152
}

rhMusic = {
  \clef treble
  \repeat volta 2 {
    % Bar 1
    r16 \clef bass d16-1( cis16-2 d16-1) r16 f16-3( e16 f16)
    r16 c16( b,16 c16) r16 e16( d16 e16) |
    % Bar 2
    r16 d16( d'16 d16 d'16 d16 d'16 d16
    d'16 d16 d'16 d16 d'16 d16 d'16 d16) |
    % Bar 3
    r16 d16( cis16 d16) r16 f16( e16 f16)
    r16 c16( b,16 c16) r16 e16( d16 e16) |
    % Bar 4
    r16 d16( d'16 d16 d'16 d16 d'16 d16
    d'16 d16 d'16 d16 d'16 d16 d'16 d16) |
    % Bar 5
    r16 bes16( c'16 bes16) r16 a16( bes16 a16)
    r16 g16( a16 g16) r16 f16( g16 f16) |
    % Bar 6
    r16 e16-1( g16-2 a16 bes16 a16 g16 d16)
    e'16->( f16-1 g16 a16 g16 a16 f16 f16) |
    % Bar 7
    r16 f16( d'16 f16) r16 fis16( d'16 fis16)
    r16 g16( d'16 g16) r16 gis16( d'16 gis16) |
  }
  \alternative {
    \volta 1 {
      % Bar 8
      \clef treble r16 a16-1( d'16-2 f'16-4 a'16-5 f'16-3 d'16-2 bes16-1
      a16-4 aes16-3 g16 f16) \clef bass d'16-2( c'16-1 bes16-3 g16) |
    }
    \volta 2 {
      % Bar 9
      \clef treble r16 a16( d'16 f'16 a'16 f'16 d'16 a16)
      r16 a16( cis'16 e'16 a'16 e'16 cis'16 a16) |
    }
  }
  \repeat volta 2 {
    % Bar 10
    r16 a16-1( b!16-2 a16) g'4\marcato
    r16 c'16-1( f'16-2 c'16) c''4\marcato |
    % Bar 11
    r16 a16( c'16 f'16 a'16\marcato f'16 c'16 a16)
    r16 g16( c'16 e'16 g'16\marcato e'16 c'16 g16) |
    % Bar 12
    r16 bes16-1( d'16-2 bes16) c''4\marcato
    r16 c'16( f'16 c'16) c''4\marcato |
    % Bar 13
    <<
      {
        \voiceOne
        r4 g'2-5->( f'4-4) |
      }
      \new Voice {
        \voiceTwo
        r16 c'16 dis'16 c'16 c'16 d'16 c'16 d'16
        r16 c'16 d'16 c'16 c'16 d'16 c'16 d'16 |
      }
    >>
    % Bar 14
    r16 e'16( g'16 e'16) c''4\marcato
    r16 c''16-1( e''16 c''16) bes''4\marcato |
    % Bar 15
    <bes' d'' g'' c'''>8\arpeggio\staccato r16 \clef bass g16-4( fis16 f16 e16 ees16
    d16 des16 c16 b,16 c16 des16 c16 bes,16) |
    % Bar 16
    \clef treble <a' d'' f''>4 <a' d'' f'' a''>4 <a' d'' f'' aes''>4\arpeggio( <a' d'' f'' gis''>4) |
  }
  \alternative {
    \volta 1 {
      % Bar 17
      <a' d'' f'' a''>4 <a cis' f'>4\marcato <a d' f'>4\marcato <b! d' g'>4\marcato |
    }
    \volta 2 {
      % Bar 18
      <a' d'' f'' a''>16 \clef bass d16( cis16 d16) r16 f16( e16 f16)
      r16 c16( b,16 c16) r16 e16( d16 e16) |
    }
  }
  % Bar 19
  r16 d16( d'16 d16 d'16 d16 d'16 d16
  d'16 d16 d'16 d16 d'16 d16 d'16 d16) |
  % Bar 20
  r16 d16( cis16 d16) r16 f16( e16 f16)
  r16 c16( b,16 c16) r16 e16( d16 e16) |
  % Bar 21
  <<
    {
      \voiceOne
      s2 <f a>2\marcato( |
    }
    \new Voice {
      \voiceTwo
      r16 d16 d'16 d16 d'16 d16 d'16 d16
      r16 d16 d'16 d16 d'16 d16 d'16 d16 |
    }
  >>
  % Bar 22
  \key d \major
  <d fis a>4) r4 \clef treble <a-1 d'-3 fis'-5>2( |
  % Bar 23
  <a-1 b-2 g'-5>2 <g-1 a-1 cis'-2 e'-4>2 |
  % Bar 24
  <<
    {
      \voiceOne
      <c'!-1 d'-2 a'-5>2 <d'-2 g'-5>2 |
    }
    \new Voice {
      \voiceTwo
      s2 b4->( bes4->)-1 |
    }
  >>
  % Bar 25
  <a-1 d'-2 fis'-4>2-> <g-1 cis'-2 d' e'-3>2-> |
  % Bar 26
  <a d' fis'>4\staccato) \clef bass a,4-3->\( \grace { b,16( a,16 } gis,8)-2 a,8-1 cis8-3 d8-1 |
  % Bar 27
  g8-3 fis8 \grace { g16( } b8.) a16 a4\) <fis a d'>4^"a tempo" |
  % Bar 28
  <e g bes d'>1-5( |
  % Bar 29
  <e g a cis'>1-4 |
  % Bar 30
  <d fis a d'>4) r4 <a, d fis>4\tenuto r4 |
  % Bar 31
  d2 r2 |
  \bar "|."
}

dynamics = {
  \repeat volta 2 {
    % Bar 1
    s1\pp_"agitato" |
    % Bar 2
    s2\< s2\sf\> |
    % Bar 3
    s1\pp |
    % Bar 4
    s2\< s2\sf\> |
    % Bar 5
    s1\< |
    % Bar 6
    s4\sf\> s4\< s4\> s4 |
    % Bar 7
    s1_"cresc. assai." |
  }
  \alternative {
    \volta 1 {
      % Bar 8
      s4\f s4\< s4\> s4\dim |
    }
    \volta 2 {
      % Bar 9
      s4\f s4\< s4\> s4 |
    }
  }
  \repeat volta 2 {
    % Bar 10
    s1\f |
    % Bar 11
    s4\sf s4\< s4\> s4 |
    % Bar 12
    s1 |
    % Bar 13
    s4\sf\> s2. |
    % Bar 14
    s1\ff_"con fuoco" |
    % Bar 15
    s4\sf s4\ff\> s2\dim |
    % Bar 16
    s4\p s4\< s4\sf\> s4 |
  }
  \alternative {
    \volta 1 {
      % Bar 17
      s1_"cresc. e riten." |
    }
    \volta 2 {
      % Bar 18
      s1\p_"agitato" |
    }
  }
  % Bar 19
  s2\< s2\sf\> |
  % Bar 20
  s1\p |
  % Bar 21
  s2\< s2\sf_"riten."\> |
  % Bar 22
  s1\p |
  % Bar 23
  s1 |
  % Bar 24
  s1\sf\> |
  % Bar 25
  s2\< s2\sf\> |
  % Bar 26
  s4 s4\f_"espressivo" s2 |
  % Bar 27
  s2.\p_"riten." s4\< |
  % Bar 28
  s1\sf\> |
  % Bar 29
  s1_"dim. e rall." |
  % Bar 30
  s2\p s2\dim |
  % Bar 31
  s1\pp |
}

lhMusic = {
  \clef bass
  \set Staff.pedalSustainStyle = #'text
  \repeat volta 2 {
    % Bar 1
    d,4-4\sustainOn f,4-2 d,4 f,4 |
    % Bar 2
    d,2\sustainOff\sustainOn <bes,, bes,>2 |
    % Bar 3
    <<
      {
        \voiceOne
        bes,4 g,4 e,4 g,4 |
      }
      \new Voice {
        \voiceTwo
        bes,,1 |
      }
    >>
    % Bar 4
    <bes,, bes,>2\sustainOff\sustainOn <a,, a,>2 |
    % Bar 5
    <g,, g,>4\marcato\sustainOff <a,, a,>4\marcato <bes,, bes,>4\marcato <d, d>4\marcato |
    % Bar 6
    <d, d>2-5 <cis, cis>2-4 |
    % Bar 7
    <d, d>4-> <b, c>4-> <a, c>4-> <bes, c>4-> |
  }
  \alternative {
    \volta 1 {
      % Bar 8
      <d, a, d>2\sustainOn <e, a, cis>4\sustainOff r4 |
    }
    \volta 2 {
      % Bar 9
      <d, a, d>2\sustainOn <cis, a, cis>4\sustainOff r4 |
    }
  }
  \repeat volta 2 {
    % Bar 10
    f,4-3~(\sustainOn f,16 f,16 e,16 f,16) a,4->-1~( a,16 a,16-2 gis,16 a,16)\sustainOff |
    % Bar 11
    c2\sustainOn c,2\sustainOff |
    % Bar 12
    a,4->-1~(\sustainOn a,16 a,16-1 gis,16 a,16) dis,4->-3~( dis,16 dis,16 cis,16 d,16)\sustainOff |
    % Bar 13
    e,2\sustainOn e,2\sustainOff |
    % Bar 14
    <gis,, gis,>4.->\sustainOn <a,, a,>8 <bes,, bes,>4.-> <a,, a,>8 |
    % Bar 15
    <gis,, gis,>8 r16 g,16-1( fis,16 f,16 e,16 ees,16
    d,16 des,16 c,16 b,,16 c,16 des,16 c,16 bes,,16)\sustainOff |
    % Bar 16
    a,,16\sustainOn a,16 gis,16 a,16 a,,16 a,16 gis,16 a,16
    a,,16 a,16 gis,16 a,16 a,,16 a,16 gis,16 a,16\sustainOff |
  }
  \alternative {
    \volta 1 {
      % Bar 17
      d,16 a,16 gis,16 a,16 a,,16 a,16 gis,16 a,16
      d,16 a,16 gis,16 a,16 a,,16 b,16 a,16 b,16 |
    }
    \volta 2 {
      % Bar 18
      d,4\sustainOn f,4 d,4 f,4\sustainOff |
    }
  }
  % Bar 19
  d,2\sustainOn <bes,, bes,>2\sustainOff |
  % Bar 20
  <<
    {
      \voiceOne
      bes,4-2 g,4 e,4 g,4 |
    }
    \new Voice {
      \voiceTwo
      bes,,1 |
    }
  >>
  % Bar 21
  d,2\sustainOn <d,, d,>2\sustainOff |
  % Bar 22
  \key d \major
  g,,16\sustainOn d,16 g,,16 d,16 g,,16 d,16 g,,16 d,16
  g,,16 d,16 g,,16 d,16 g,,16 d,16 g,,16 d,16\sustainOff |
  % Bar 23
  g,,16\sustainOn d,16 g,,16 d,16 g,,16 d,16 g,,16 d,16
  g,,16 d,16 g,,16 d,16 g,,16 d,16 g,,16 d,16\sustainOff |
  % Bar 24
  g,,16\sustainOn d,16 g,,16 d,16 g,,16 d,16 g,,16 d,16
  g,,16 d,16 g,,16 d,16 g,,16 d,16 g,,16 d,16 |
  % Bar 25
  a,,16 d,16 a,,16 d,16 a,,16 d,16 a,,16 d,16\sustainOff
  bes,,16\sustainOn d,16 bes,,16 d,16 bes,,16 d,16 bes,,16 d,16\sustainOff |
  % Bar 26
  a,,4\staccato r4 r2 |
  % Bar 27
  r2 r4 <g,, g,>4 |
  % Bar 28
  <g,, g,>8\staccato\sustainOn <g,, g,>8\staccato r8 <g,, g,>8\staccato
  <g,, g,>8\staccato <g,, g,>8\staccato r8 <g,, g,>8\staccato |
  % Bar 29
  <g,, g,>8\staccato <g,, g,>8\staccato r8 <g,, g,>8\staccato
  <g,, g,>8\staccato <g,, g,>8\staccato r8 <g,, g,>8\staccato |
  % Bar 30
  <d,, d,>4 r4 <d,, d,>4\tenuto r4 |
  % Bar 31
  <d,, d,>2\sustainOff r2 |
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
    \tempo 4 = 152
  }
}
