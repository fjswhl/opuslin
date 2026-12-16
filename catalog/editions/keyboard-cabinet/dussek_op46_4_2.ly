% Kris Van Bruwaene (2008) · Mutopia Project / WIMA · IMSLP #241634
% https://imslp.org/wiki/6_Sonates_faciles,_Op.46_(Dussek,_Jan_Ladislav)#IMSLP241634
% Source CC BY-SA 2.5 · https://creativecommons.org/licenses/by-sa/2.5/
% Adaptation by Opuslin · CC BY-SA 3.0 · https://creativecommons.org/licenses/by-sa/3.0/
% Updated LilyPond syntax, separated movements and turned engraved repeat
% bars into playable repeats. The original violin part is optional.
% Six SONATES Faciles Pour le Piano Forte AVEC ACCOMPAGNEMENT de Violon Ad Libitum; à Paris Chez RICHAULT, Editeur de Musique, Boulevard Poissonnière N° 26 au Ier 663.R. (undated, apparently first half 19th Century)
\version "2.26.0"

\header {
  title = "Six sonates faciles"
  subtitle = "Sonata No. 4 in C major"
  opus = "Op. 46 No. 4 · C. 20"
  composer = "Jan Ladislav Dussek"
  piece = "II. Rondo · Allegro"
  copyright = "Kris Van Bruwaene · Mutopia Project · Adapted by Opuslin · CC BY-SA 3.0"
}

globalRondo = {
   \time 6/8
   \key c \major
}

TopVoiceRondo = \relative g' {
  \repeat volta 2 {
\partial 8*1 c8 |
%1
e4. \grace g16 f8[ e f] |
%2
g4 e8 c4 e8 |
%3
d8[ f e] d[ e c] |
%4
<c e>4. <b d>4 g8 |
%5
<c e>4. <d f>8[ e f] |
%6
g[ e c] <c c'>4 bes'8 |
%7
a[ f e] d[ c b] |
%8
c[ c c] c4
  }
  \repeat volta 2 {
  g8 |
%9
<< \stemDown { e'4. e8[ d c]} \\ \stemUp {g'4. g8[ fis e]} >>
%10
<< \stemDown {c8[ b b] b4} \\ \stemUp {e8[ d d] d4 } >> dis8 |
%11
<< \stemDown {c4. c8[ b a]} \\ \stemUp {e'4. e8[ d c]} >> |
%12
<< \stemDown {a8[ g g] g4} \\ \stemUp {c8[ b b] b4} >> g'8 |
%13
d8[ d16 e d8] r8 d16[ e d8] |
%14
d'8[ b g] a[ g16 fis e d] |
%15
r8 d16[ e d8] r d16[ e d8] |
%16
d'8[ b g] a[ g16 fis e d] |
%17
g8[ g g] g[ a b] |
%18
b[ e, e] e[ fis g] |
%19
<< \stemDown {e[ d c] c[ b a]} \\ \stemUp {g'[ fis e] e[ d c]} >>
%20
<< \stemDown {a4.( g4)} \\ \stemUp {c4.( b4)} >> d8 |
%21
g[ g g] g[ a b] |
%22
b[ e, e] e( fis g]) |
%23
fis[( e d]) c[( b a]) |
%24
g[ g' g] fis e d |
%25
r g g fis[( e d]) |
%26
g[( a fis]) g[( a fis]) |
%27
g[( a f]) e[( f d]) |
%28
e4. \grace g16 f8 e f |
%29
g4 e8 c4 e8 |
%30
d8[ f e] d[ e c] |
%31
<c e>4. <b d>4 g8 |
%32
<c e>4. <d f>8[ e f] |
%33
g[ e c] <c c'>4 bes'8 |
%34
a[ f e] d[ c b] |
%35
\override Score.RehearsalMark.break-visibility = #begin-of-line-invisible
c[ c c] c4
  }
  \mark \markup { \musicglyph #"scripts.ufermata" }
}

BottomVoiceRondo = \relative a {
  \repeat volta 2 { \clef G
\partial 8*1 r8
%1
c[ e g] b,[ d g] |
%2
c,[ e g] c,[ e g]
%3
<f a>4. <fis a>4. |
%4
g8[ g16 fis g fis] g4 r8 | \clef F
%5
c,,[ e g] b,[ d g] |
%6
c,[ e g] e[ g c] |
%7
f,[ a d] g,[ d' f] |
%8
<c e>8[ <c e> <c e>] <c e>4
  }
  \repeat volta 2 {
  r8 |
%9
g,[ g' g] g[ g g] |
%10
g,[ g' g] g[ g g] |
%11
g,[ g' g] g[ g g] |
%12
g,[ g' g] g[ g g] | \clef G
%13
<g' b>4. <fis a>4. |
%14
<g b>4. <c a d,>4. | \clef F
%15
<b, g>4. <c a fis>4. |
%16
<g b>4. <c a d,>4. |
%17
b,8[ d g] b,8[ d g] |
%18
c,[ e g] b,[ d g] |
%19
c,4. d4 dis8
%20
e8[ e16 dis e dis] e4 r8 |
%21
b8[ d g] b,8[ d g] |
%22
c,[ e g] b,[ d g] |
%23
d[ a' c] d,[ a' c] |
%24
<g b>4. <g c>4. |
%25
<g b>4. <g c>4. |
%26
<g b>4. r4 r8 |
%27
r2. | \clef G
%28
c8[ e g] b,[ d g] |
%29
c,[ e g] c,[ e g]
%30
<f a>4. <fis a>4. |
%31
g8[ g16 fis g fis] g4 r8 | \clef F
%32
c,,[ e g] b,[ d g] |
%33
c,[ e g] e[ g c] |
%34
f,[ a d] g,[ d' f] |
%35
<c e>8[ <c e> <c e>] <c e>4
  }
  }

pianoMusic = \new PianoStaff <<
    \new Staff = "up" {
      \globalRondo
      \TopVoiceRondo
    }
    \new Staff = "down" {
      \globalRondo
      \clef bass
      \BottomVoiceRondo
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
