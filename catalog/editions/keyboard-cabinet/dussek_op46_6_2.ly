% Kris Van Bruwaene (2008) · Mutopia Project / WIMA · IMSLP #241634
% https://imslp.org/wiki/6_Sonates_faciles,_Op.46_(Dussek,_Jan_Ladislav)#IMSLP241634
% Source CC BY-SA 2.5 · https://creativecommons.org/licenses/by-sa/2.5/
% Adaptation by Opuslin · CC BY-SA 3.0 · https://creativecommons.org/licenses/by-sa/3.0/
% Updated LilyPond syntax, separated movements and turned engraved repeat
% bars into playable repeats. The original violin part is optional.
% Six SONATES Faciles Pour le Piano Forte AVEC ACCOMPAGNEMENT de Violon Ad Libitum; à Paris Chez RICHAULT, Editeur de Musique, Boulevard Poissonnière N° 26 au Ier 663.R. (undated, apparently first half 19th Century)
\version "2.26.0"

#(set-global-staff-size 18.5)
\paper { ragged-last-bottom = ##f }
\header {
  title = "Six sonates faciles"
  subtitle = "Sonata No. 6 in G major"
  opus = "Op. 46 No. 6 · C. 22"
  composer = "Jan Ladislav Dussek"
  piece = "II. Tempo di minuetto con variazioni"
  copyright = "Kris Van Bruwaene · Mutopia Project · Adapted by Opuslin · CC BY-SA 3.0"
}

globalMinuetto = {
   \time 3/4
   \key g \major
}

TopVoiceThema = \relative g' {
  \repeat volta 2 {
\partial 4*1 g
%1
<b d>2 <c a>4 |
%2
<< {\stemDown g4} \\ {\stemUp b8 a} >> b8 c d4 |
%3
<c e>4 <c e> <c e> |
%4
<c e>2 <b d>4 |
%5
<< {\stemDown a a a} \\ {\stemUp c c8 d c4} >> |
%6
<< {\stemDown g g g} \\ {\stemUp b b8 c b4} >> |
%7
a4 a8 g a b |
%8
g2
  }
  \repeat volta 2 {
  d'8 b |
%9
a4 a b | c c8 d c4 |
%11
b4 b c | cis2 d4 |
%13
e4 fis8( g) fis( g) |
%14
d4 fis8( g) fis( g) |
%15
d4 <a' c> <g b> |
%16
<fis a>2 r4 | <b, d>2 <a c>4 |
%18
<b g>8 a b c d4 |
%19
<c e> <c e> <c e> |
%20
<c e>2 <b d>4 |
%21
<a c>4 <a c>8 d <c a>4 |
%22
<g b> <g b>8 c <g b>4 |
%23
a4 a8 g a b |
%24
g2
  }
  }

BottomVoiceThema = \relative a {
  \repeat volta 2 {
\partial 4*1 r4
%1
g,4 b d |
%2
g2.
%3
c,4 c8 d e fis |
%4
g fis g fis g4 |
%5
fis4 d' d | g, d' d |
%7
<d, a' c>2. | g4 g,
  }
  \repeat volta 2 {
  r4 |
%9
d'8 d' fis, d' g, d' |
%10
a d a d a d | g, d' g, d' a d |
%12
a d a d b d | c4 r r |
%14
<g b>4 r r | r fis g |
%16
d4 d8[ c b a] | g4 b d | g2. |
%19
c,4 c8 d e fis |
%20
g[ fis g fis] g4 |
%21
fis4 d' d | g, d' d |
%23
<c a d,>2. | g4 g,
  }
  }

TopVoiceVarOne = \relative g' {
  \repeat volta 2 {
\partial 4*1 d4
%1
<d' b>8[ d, <d' b>8 d, <c' a> d,] |
%2
b'[ g c a d b] |
%
<< {\stemDown c4 c c} \\ {\stemUp e4 e e} >> |
%
<< {\stemDown c2 b4} \\ {\stemUp e2 d4} >> |
%
r8 c[ a' c, a' c,] |
%
r b[ g' b, g' b,] |
%
r a-\staccatissimo [ a( g a b)] |
%
g2
  }
  \repeat volta 2 {
  d'8 b |
%
a[ d, a' d, d' d,] |
%
c'[ b c d] c4 |
%
b8[ d, b' d, c' d,] |
% (Original print has cis4 here)
cis'2 d4 |
%
r8 e[ dis e c' e,] |
%
r d[ cis d b' d,] |
%
<b' d>[ d, <a' c> d, <g b> d] |
%
<fis a>4 r r |
%
<d b>8[ d, <d' b> d, <a' c> d,] |
%
b'[ g c a d b] |
%
<< {\stemDown c4 c c} \\ {\stemUp e4 e e} >> |
%
<< {\stemDown c2 b4} \\ {\stemUp e2 d4} >> |
%
r8 c[ a' c, a' c,] |
%
r b[ g' b, g' b,] |
%
r a[( a g a b)] |
%
g2
  }
  }

BottomVoiceVarOne = \relative a {
  \repeat volta 2 {
\clef bass
\partial 4*1 r4
%1
g,4 b d | g2 r4 |
%3
e8[ d c d e fis] |
%4
g[ fis g fis] g4 |
%5
fis d' d | g, d' d |
%7
d, << {c' c} \\ {a a} >> |
%8
g g,
  }
  \repeat volta 2 {
  r |
%
fis' d g |
%
<d a'> a'8 b a4 |
g4 d a' |
%
ais8[ d, ais' d, b' d,] |
%
c'4 r r | <g b> r r |
%
g fis g |
%
d d8[ c b a] |
%
g4 b d | g2 r4 |
%3
e8[ d c d e fis] |
%4
g[ fis g fis] g4 |
%5
fis d' d | g, d' d |
%7
d, << {c' c} \\ {a a} >> |
%8
g g,
  }
  }

TopVoiceVarTwo = \relative g' {
  \repeat volta 2 {
\partial 4*1 d'4
%1
r8 b'[ d, b' c, a'] |
%2
b,[ g' c, a' d, b'] |
%3
<< {c4 c c} \\ {e,4 e e} >> |
%4
<< {c'2 b4} \\ {e,2 d4} >> |
%5
r8 c[ d fis a c,] |
%6
r b[ d fis g b,] |
%7
r a[ d c b a] |
%8
g2
  }
  \repeat volta 2 {
  b'8 g |
%9
fis[ d fis d g d] |
%
a'4 a8 b a4 |
%
g8[ d g d a' d,] |
%
ais'[ d, ais' d, b' d,] |
%
r e[ dis e g e] |
%
r d[ cis d g b] |
%
<b d>[ d, <a' c> d, <g b> d] |
%
<fis a>4 r r |
%
r8 b[ d, b' c, a'] |
%
b,[ g' c, a' d, b'] |
%
<< {\stemUp c4 c c} \\ {\stemDown e,4 e e} >> |
%
<< {c'2 b4} \\ {e,2 d4} >> |
%
r8 c[ d fis a c,] |
%
r b[ d fis g b,] |
%
r a[ d c b a] |
%
g2
  }
  }

BottomVoiceVarTwo = \relative a {
  \repeat volta 2 {
\clef bass
\partial 4*1 r4
%1
g, b d | g r r |
%3
c,8[ e g c b c] |
%4
g,[  b d g fis g] |
%5
fis4 r r |
% e (original) should probably read g (compare bar 22)
e r r |
%7
<d a' c>2. |
%8
g4 g,
  }
  \repeat volta 2 {
  r |
%9
<d' a'>4 a' b |
%10
c8[ d c d c d] |
%11
b4 b c |
%12
cis2 d4 |
%13
c r r |
%14
<g b> r r |
%15
g fis g |
%16
d d8[ c b a] |
%17
g4 b d | g r r |
%19
c,8[ e g c b c] |
%20
g,[  b d g fis g] |
%21
fis4 r r | g r r |
%23
<d a' c>2. |
%24
g4 g,
  }
  }

TopVoiceVarThree = \relative g' {
  \repeat volta 2 {
\partial 4*1 d'4
%1
<d' b>2 <c a>4 |
%2
<b g>4 a8 b c d |
%3
<c e>4 <c e> <c e> |
%4
<c e>2 <b d>4 |
%5
<a c> c8 d c4 |
%6
<b g>4 b8 c b4 |
%7
a4 a8 g a b |
%8
g2
  }
  \repeat volta 2 {
  \times 2/3 {d8 b' g} |
%9
\times 2/3 {a fis d} \times 2/3 {a'[ fis d]} \times 2/3 {b'[ g d]} |
%10
<a' c>4 c8 d c4 |
%11
\times 2/3 {b8 g d} \times 2/3 {b'[ g d]} \times 2/3 {c'[ a d,]} |
%12
<ais' cis>2 <b d>4 |
%13
\times 2/3 {r8 dis, e} \times 2/3 {c'[ g e]} \times 2/3 {c'[ g e]} |
%14
\times 2/3 {r cis d} \times 2/3 {b'[ g d]} \times 2/3 {b'[ g d]} |
%15
\times 2/3 {d' b d,} \times 2/3 {c'[ a d,]} \times 2/3 {b'[ g d]} |
%16
<fis a>2 d4 |
%17
<b' d>2 <c a>4 |
%18
<g b>8[ a b c] d4 |
%19
<c e>4 <c e> <c e> |
%20
<c e>2 <b d>4 |
%21
<a c> c8 d c4 |
%22
<g b>4 b8 c b4 |
%23
a4 a8 g a b |
%24 final repeat sign missing in original
\override Score.RehearsalMark.break-visibility = #begin-of-line-invisible
g2\fermata
  }
  \mark \markup { \musicglyph #"scripts.ufermata" }
}

BottomVoiceVarThree = \relative a {
  \repeat volta 2 {
\clef bass
\partial 4*1 r4
%1
\times 2/3 {g8 b d} \times 2/3 {g,[ b d]} \times 2/3 {fis,[ a d]} |
%2
\times 2/3 {g, b d} \times 2/3 {g,[ b d]} \times 2/3 {g,[ b d]} |
%3
\times 2/3 {g, c e} \times 2/3 {g,[ c e]} \times 2/3 {g,[ c e]} |
%4
\times 2/3 {g, c e} \times 2/3 {g,[ c e]} \times 2/3 {g,[ b d]} |
%5
\times 2/3 {fis, a d} \times 2/3 {fis,[ a d]} \times 2/3 {fis,[ a d]} |
%6
\times 2/3 {g, b d} \times 2/3 {g,[ b d]} \times 2/3 {g,[ b d]} |
%7
\times 2/3 {d, c' d} \times 2/3 {d,[ c' d]} \times 2/3 {d,[ c' d]} |
%8
\times 2/3 {g, b d} g,4
  }
  \repeat volta 2 {
  r4 |
%9
d2 r4
%10
\times 2/3 {fis8 a d} \times 2/3 {fis,[ a d]} \times 2/3 {fis,[ a d]} |
%11
g,2 r4 |
%12
\times 2/3 {g8 b d} \times 2/3 {g,[ b d]} \times 2/3 {g,[ b d]} |
%13
c4 r r |
%14
<g b> r r |
%15
g fis g |
%16
d \times 2/3 {d'8[ e d]} \times 2/3 {c[ b a]} |
%17
\times 2/3 {g b d} \times 2/3 {g,[ b d]} \times 2/3 {fis,[ a d]} |
%18
\times 2/3 {g, b d} \times 2/3 {g,[ b d]} \times 2/3 {g,[ b d]} |
%19
\times 2/3 {g, c e} \times 2/3 {g,[ c e]} \times 2/3 {g,[ c e]} |
%20
\times 2/3 {g, c e} \times 2/3 {g,[ c e]} \times 2/3 {g,[ b d]} |
%21
\times 2/3 {fis, a d} \times 2/3 {fis,[ a d]} \times 2/3 {fis,[ a d]} |
%22
\times 2/3 {g, b d} \times 2/3 {g,[ b d]} \times 2/3 {g,[ b d]} |
%23
\times 2/3 {d, c' d} \times 2/3 {d,[ c' d]} \times 2/3 {d,[ c' d]} |
%24 Original terminates with e
\times 2/3 {g, b d} g,4\fermata
  }
  }

pianoMusic = \new PianoStaff <<
    \new Staff = "up" {
      \globalMinuetto
      \TopVoiceThema
      \break
      \sectionLabel "Variation 1"
      \TopVoiceVarOne
      \break
      \sectionLabel "Variation 2"
      \TopVoiceVarTwo
      \break
      \sectionLabel "Variation 3"
      \TopVoiceVarThree
    }
    \new Staff = "down" {
      \globalMinuetto
      \clef bass
      \BottomVoiceThema
      \BottomVoiceVarOne
      \BottomVoiceVarTwo
      \BottomVoiceVarThree
    }
>>

\score {
  \pianoMusic
  \layout {}
}

\score {
  \unfoldRepeats \pianoMusic
  \midi { \tempo 4 = 120 }
}
