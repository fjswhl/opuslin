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
  subtitle = "Sonata No. 2 in F major"
  opus = "Op. 46 No. 2 · C. 18"
  composer = "Jan Ladislav Dussek"
  piece = "II. Rondo · Allegro moderato"
  copyright = "Kris Van Bruwaene · Mutopia Project · Adapted by Opuslin · CC BY-SA 3.0"
}

globalRondo = {
   \time 2/4
   \key f \major
}

TopVoiceRondo = \relative g' {
  \repeat volta 2 {
\partial 4*1 c'16^\markup{\large \bold {Allegro moderato}}  a c a |
%1
f4 g16 f bes a |
%2 First E below was F, probably typo (compare with bars 10, 40 and 48)
g4 c16 e, g e |
%3
f8 f a16 g f g |
%4
<a f>8 <g e> bes16 a bes c |
%5
bes8 a g16 f g a |
%6
g8 f c'16 a g f |
%7
e16[ c f c] g' c, a' c, |
%8
<a' f>8 <g e> c16 a c a |
%9
f4 g16 f bes a |
%10
<g e>4 c16 e, g e |
%11
f8 f a16 g f g |
%12
<a f>8 <g e> bes16 a bes c |
%13
bes8( a-\staccatissimo ) g16( f g a) |
%14
g8( f) c'16( a g f) |
%15
e8-\staccatissimo [ d16( e]) c8-\staccatissimo [ d16( e]) |
%16
f8[ a16( f]) a( f) a( f) |
%17
e8 d16 e c8 d16 e |
%18
f4
  }
  \repeat volta 2 {
  a16 gis a gis |
%19
a8 a, a' a |
%20
a f d16 f a d |
%21
d8[ cis b a] |
%
d4 a8 as |
%23
g g, g' g |
%24
g e c16 e g c |
%25
c8[ b a g] |
%26
c4 g8 g |
%27
b,4 g'16 f e d |
%28
c8[ e g c] |
%
b16[ c d e] f d c b |
%
c8[ g-.] g-. g-. |
%31
b,4 g'16[ f e d] |
%32
c8 e g c |
%33
b16[ c d e] f d c b] |
%34
c4 <e, g>8 <e g> |
%35
<f a>4 <d f b> |
%36
<e g c> g16 e d c |
%37
<f a>8 <f a> <d f b> <d f b> |
%38
<e g c>4 c'16 a c a |
%39
f4 g16 f bes a |
%40
g4 c16 e, g e |
%41
f8 f a16 g f g
%42
<a f>8 <g e> bes16 a bes c |
%43
bes8 a g16 f g a |
%44
g8 f c'16 a g f |
%45
e16[ c f c] g' c, a' c, |
%46
<a' f>8 <g e> c16 a c a |
%47
f4 g16 f bes a |
%48
<g e>4 c16 e, g e |
%49
f8 f a16 g f g |
%50
<a f>8 <g e> bes16 a bes c |
%51
bes8 a g16 f g a |
%52
g8 f c'16 a g f |
%53
e8[ d16 e] c8[ d16 e] |
%54
f8[ a16 f] a f a f |
%55
e8 d16 e c8 d16 e |
%56
f4
  }
  c16^\markup{\large \bold {Coda}} a c a |
%57
f4 g16 f g a
%58
f8 c c'16 a c a |
%59
f8 f g16 f g a |
%60
f4 c''16 a c a |
%61
f8 f g16 f g a |
%62
\override Score.RehearsalMark.break-visibility = #begin-of-line-invisible
f4 \bar "|."\mark \markup { \musicglyph #"scripts.ufermata" }
}

BottomVoiceRondo = \relative a' {
  \repeat volta 2 { \clef treble
\partial 4*1 r4 |
%1
a16 c a c a c a c |
%2
bes c bes c bes c bes c |
%3
a c a c e, c' e, c' |
%4
f,8 c d f |
%5
c f bes, d | \clef F
%6
a c r4 |
%7
bes8 a g f |
%8
c' c, r4 |
%9
a'16 c a c a c a c |
%10
bes c bes c bes c bes c |
%11
a c a c e, c' e, c' |
%12
f,8 c d d' |
%13
c, c' bes, bes' |
%14
a, a' r4 |
%15
<bes g c,>8[ <bes g c,> <bes g c,> <bes g c,>] |
%16
<a f>4 r |
%17
<bes g c,>8[ <bes g c,> <bes g c,> <bes g c,>] |
%18
<a f>4
  }
  \repeat volta 2 {
  r4 | \clef G
%19
<cis e>8[ a <cis e>8 a] |
%20
<d f>[ a <d f> a] |
%21
<e' g>[ a, <e' g> a,] |
%22
<d f>4 r |
%23 printing error: final G was A in printed score
<d b>8[ g, <b d> g] |
%24
<c e>[ g <c e> g] |
%25
<d' f>[ g, <d' f> g,] |
%26
<c e>4 r |
%27
<d f>8[ g <d f> g] |
%28
<c, e>[ g' <c, e> g'] |
%29
<f d g,>[ <f d g,> <f d g,> <f d g,>] |
%30
<e c>4 r |
%31
<d f>8 g <d f> g |
%32
<c, e>[ g' <c, e> g'] |
%33
<f d g,>[ <f d g,> <f d g,> <f d g,>] |
%34
<e c>4 r | \clef F
%35
f,,16 f' e f g, g' f g |
%36
c,4 r |
%37
f,16[ f' e f] g, g' f g |
%38
c,4 r | \clef G
%39
a''16[ c a c] a c a c
%40
bes[ c bes c] bes c bes c |
%41
a[ c a c] e, c' e, c' |
%42
f,8 c d f |
%43
c f bes, d | \clef F
%44
a c r4 |
%45
bes8 a g f |
%46
c' c, r4 |
%47
a'16 c a c a c a c |
%48
bes c bes c bes c bes c |
%49
a c a c e, c' e, c' |
%50
f,8 c d d' |
%51
c, c' bes, bes' |
%52
a, a' r4 |
%53
<bes g c,>8[ <bes g c,> <bes g c,> <bes g c,>] |
%54
<a f>4 r |
%55
<bes g c,>8[ <bes g c,> <bes g c,> <bes g c,>] |
%56
<a f>4
  }
  r |
%57
<a f>8[ c, <g' bes> c,] |
%58
<f a>4 r |
%59
<f a>8[ c <g' bes> c,] |
%60
<f a>4 r | \clef G
%61
<f' a>8 <f a> <bes g c,> <bes g c,> |
%62
<a f>4 \bar "|."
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
  \midi { \tempo 4 = 80 }
}
