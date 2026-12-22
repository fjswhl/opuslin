\version "2.26.0"

\header {
  title = "The School of Velocity, Op. 299 — No. 32"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upper = {
  \clef treble
  \key c \major
  \time 2/2
  \tempo "Presto volante" 2 = 100

  \repeat volta 2 {
    r4 \clef bass e16\f([ g c' e'] r4 \clef treble \ottava #1 c'''16[ e''' g''' c'''']) | % m.1
    b'''16([ d'''' b''' g'''] d'''16 \ottava #0 r16 r8 r16 g'16[ d' b] g16) r16 r8 | % m.2

    r4 g16([ b d' g'] r4 \ottava #1 d'''16[ g''' b''' d'''']) | % m.3
    c''''16([ e'''' c'''' g'''] e'''16 \ottava #0 r16 r8 r16 g'16[ e' c'] g16) r16 r8 | % m.4
    r4 g16\sf([ c' e' g'] r4 \ottava #1 e'''16[ g''' c'''' e'''']) \ottava #0 | % m.5

    r4 a16\sf([ d' fis' a'] r4 \ottava #1 d'''16[ fis''' a''' d'''']) | % m.6
    r4 d'''16\ff([ g''' b''' d''''] r4 c'''16[ fis''' a''' d'''']) | % m.7
    r4 g''16([ b'' d''' g''']) r2 \ottava #0 | % m.8
  }

  \repeat volta 2 {
    g'''16\f([ f'''! d''' b''] g''16 r16 r8 r16 f'16[ d' b] g16) r16 r8 | % m.9
    a'''16\sf([ g''' e''' c'''] a''16 r16 r8 r16 g'16[ e' c'] a16) r16 r8 | % m.10
    \ottava #1
    b'''16\sf([ a''' f''' d'''] b''16 \ottava #0 r16 r8 r16 a'16[ f' d'] b16) r16 r8 | % m.11

    \ottava #1
    c''''16([ g''' e''' c'''] \ottava #0 r4 \clef bass e'16[ c' g e] r4) \clef treble | % m.12
    \ottava #1
    c''''16\sf([ bes''' g''' e'''] c'''16 \ottava #0 r16 r8 r16 bes'16[ g' e'] c'16) r16 r8 | % m.13
    \ottava #1
    d''''16\sf([ c'''' a''' f'''] d'''16 \ottava #0 r16 r8 r16 c''16[ a' f'] d'16) r16 r8 | % m.14

    \ottava #1
    e''''16\sf([ d'''' bes''' g'''] e'''16 \ottava #0 r16 r8 r16 d''16[ bes' g'] e'16) r16 r8 | % m.15
    \ottava #1
    f''''16\sf([ c'''' a''' f'''] \ottava #0 r4 a'16_\markup { \italic dim. }[ f' c' a] r4) | % m.16
    r4 \clef bass f16\p([ a d' f'] r16 f'16_\markup { \italic cresc. }[ d' a] f16) r16 r8 | % m.17

    r4 f16([ bes d' f'] r16 f'16[ d' bes] f16) r16 r8 | % m.18
    r4 f16([ g d' f'] r16 f'16[ d' g] f16) r16 r8 | % m.19
    r4 e16([ g c' e'] r16 e'16[ c' g] e16) r16 r8 \clef treble | % m.20

    r16 a16\f[ c' e'] gis'[ a' c'' e''] \ottava #1 gis''[ a'' c''' e'''] gis'''[ a''' e''' c'''] | % m.21
    a''16\sf[ c'''' a''' fis'''] ees'''[ c''' a'' fis''] \ottava #0 ees''[ c'' a' fis'] ees'[ c' a fis] | % m.22
    g8\ff r8 \clef bass c16[ e! g c'] r4 \clef treble \ottava #1 g''16[ c''' e''' g'''] | % m.23

    e'''16[ dis'''' e'''' c''''] g'''[ e''' c''' g''] f''[ f''' g''' d'''!] \ottava #0 b''[ f'' d'' b'] | % m.24
    c''8\fp_\markup { \italic legg. } r8 \clef bass e16([ g c' e'] r8 \clef treble c''16[ e''] g''_\markup { \italic cresc. }[ e'' c'' c''']) | % m.25
    b''8 r8 g16([ b d' f'] r8 f''16[ b''] d'''[ b'' f'' f''']) | % m.26

    e'''8 r8 c'16([ e' g' c''] r8 \ottava #1 c'''16[ e'''] g'''[ e''' c''' c'''']) | % m.27
    b'''8 \ottava #0 r8 g'16([ b' d'' f''] r8 \ottava #1 f'''16[ b'''] d''''[ b''' f''' f'''']) | % m.28
    e''''8\f r8 e''16([ g'' c''' e'''] r16 g'''16[ f''''! d''''] b'''[ g''' f'''! d''']) | % m.29

    e'''8 r8 e''16([ g'' c''' e'''] r16 g'''16[ f''''! d''''] b'''[ g''' f'''! d''']) | % m.30
    e'''16\ff([ c'''' g''' e'''] c'''16 \ottava #0 r16 r8 g'16[ e' c' g] e16) r16 r8 | % m.31
    r4 <c'' e'' g'' c'''>8\sf r8 r2 | % m.32
  }
}

lower = {
  \clef bass
  \key c \major
  \time 2/2

  \repeat volta 2 {
    c,16[ e, g, c] r4 \clef treble g'16[ c'' e'' g''] r4 | % m.1
    <f' g' b' d''>8 r8 r16 b''16[ g'' d''] b'16 r16 r8 \clef bass r16 d16[ b, g,] | % m.2

    f,16[ b, d g] r4 \clef treble b'16[ d'' g'' b''] r4 | % m.3
    <c' e' g' c''>8 r8 r16 c'''16[ g'' e''] c''16 r16 r8 \clef bass r16 e16[ c g,] | % m.4
    e,16[ g, c e] r4 \clef treble c''16[ e'' g'' c'''] r4 \clef bass | % m.5

    fis,16[ a, d fis] r4 \clef treble d''16[ fis'' a'' c'''] r4 \clef bass | % m.6
    g,16[ d g b] r4 d,16[ a, c fis] r4 | % m.7
    g,16[ b, d g] r4 <g,, g,>4\sf r4 | % m.8
  }

  \repeat volta 2 {
    <g,, g,>8 r8 \clef treble r16 f''16[ d'' b'] g'16 r16 r8 \clef bass r16 f16[ d b,] | % m.9
    a,8 r8 \clef treble r16 g''16[ e'' c''] a'16 r16 r8 \clef bass r16 g16[ e c] | % m.10
    g,8 r8 \clef treble r16 a''16[ f'' d''] b'16 r16 r8 \clef bass r16 a16[ f d] | % m.11

    c8 r8 \clef treble g''16[ e'' c'' g'] r4 \clef bass c16[ g, e, c,] | % m.12
    c8 r8 \clef treble r16 bes''16[ g'' e''] c''16 r16 r8 \clef bass r16 bes16[ g e] | % m.13
    d8 r8 \clef treble r16 c'''16[ a'' f''] d''16 r16 r8 \clef bass r16 c'16[ a f] | % m.14

    c8 r8 \clef treble r16 d'''16[ bes'' g''] e''16 r16 r8 \clef bass r16 d'16[ bes g] | % m.15
    f8 r8 \clef treble c'''16[ a'' f'' c''] r4 \clef bass f16[ c a, f,] | % m.16
    d,16[ f, a, d] r4 \clef treble <a' d'' f''>16 r16 r8 \clef bass r16 d16[ a, f,] | % m.17

    c,16[ f, bes, d] r4 \clef treble <bes' d'' f''>16 r16 r8 \clef bass r16 d16[ bes, f,] | % m.18
    b,,!16[ d, g, d] r4 \clef treble <g' d'' f''>16 r16 r8 \clef bass r16 d16[ g, d,] | % m.19
    c,16[ e, g, c] r4 \clef treble <g' c'' e''>16 r16 r8 \clef bass r16 c16[ g, e,] | % m.20

    << { \voiceOne s4 a,4 c4 e4 } \\ { \voiceTwo f,1 } >> | % m.21
    << { \voiceOne s4 a,4 c4 ees4 } \\ { \voiceTwo fis,1 } >> | % m.22
    \oneVoice
    g,,16[ c, e,! g,] r4 \clef treble e'16[ g' c'' e''] r4 | % m.23

    <g c' e' g'>4 r4 \clef bass <g, b, d f>4 r4 | % m.24
    c,16[ e, g, c] r4 \clef treble fis'16[ g'] r8 r4 \clef bass | % m.25
    g,16[ b, d f] r4 \clef treble cis''16[ d''] r8 r4 \clef bass | % m.26

    c16[ e g c'] r4 \clef treble dis''16[ e''] r8 r4 | % m.27
    g16[ b d' f'] r4 cis'''16[ d'''] r8 r4 | % m.28
    c'16[ e' g' c''] r4 fis'''16 r16 r8 <d' f'>4( | % m.29

    c'16)[ e' g' c''] r4 fis'''16 r16 r8 <d' f'>4( | % m.30
    c'8) r8 c'''16[ g'' e'' c''] r4 \clef bass r16 c16[ g, e,] | % m.31
    c,8 r8 <c e g c'>8 r8 r2 | % m.32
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
    \tempo 2 = 100
  }
}
