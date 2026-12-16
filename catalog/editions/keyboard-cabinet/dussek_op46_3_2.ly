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
  subtitle = "Sonata No. 3 in B-flat major"
  opus = "Op. 46 No. 3 · C. 19"
  composer = "Jan Ladislav Dussek"
  piece = "II. Rondo · Allegretto"
  copyright = "Kris Van Bruwaene · Mutopia Project · Adapted by Opuslin · CC BY-SA 3.0"
}

globalRondo = {
   \time 6/8
   \key bes \major
}

TopVoiceRondo = \relative g' {
  \repeat volta 2 {
\partial 8*1 f8 |
%1
<d bes>4 <d bes>8 <es c> <d b> <es c> |
%2
<d f>4 bes'8 <d, f>4 d'16 bes |
%3
a g a f bes8 a16 g a f bes8 |
%4
<c es>4 <bes d>8 <c a>4 f8 |
%5
<d bes>8[ <cis a> <d bes>] <c es> <b d> <c es> |
%6
<f d>4 bes8 <f d>4 d'16 bes |
%7
a[ g a f g a] bes f d' f, f' f, |
%8
a[ g a f g a] bes4
  }
  \repeat volta 2 {
  f8 |
%9
d4 f16 d c8 c16 f a c |
%10
bes8[ bes bes] a4 f8 |
%11
d4 f16 d c8 c16 f a c |
%12 error corrected: last C below is quarter/crotchet in original print
bes8[ bes bes] a r c, |
%13
c4 d16 c f c f c a' c, |
%14
c'8[ c a16 f] c'8 c a16 f |
%15
c4 d16 c e c e c g' e |
%16
c'8[ c g16 e] c'8 c g16 e
%17
c4 des16 c f c f c as' f |
%18
c'8[ c as16 f] c'8 c as16 f |
%19
c4 des16 c e c e c g' e |
%20
c'8[ c g16 e] c'8 c g16 e |
%21
f8[ a16 bes c bes] <a f>4 r8 |
%22
<a f>8[ a16 bes c bes] <a f>4 r8 |
%23
g8[ bes16 g bes g] e8 g16 e g e |
%24
f8[ f16 a g e] f4 c16 a |
%25
g8[ bes16 g bes g] e8 g16 e g e |
%26
f8[ f16 a g e] f4 f8 |
%27
<d bes>4 <d bes>8 <c es> <d b> <c es> |
%28
<d f>4 bes'8 <d, f>4 d'16 bes |
%29
a g a f bes8 a16 g a f bes8 |
%30
<c es>4 <d bes>8 <c a>4 f8 |
%
<d bes>8 <cis a> <d bes> <c es> <b d> <c es> |
%
<d f>4 bes'8 <d, f>4 d'16 bes |
%
a[ g a f g a] bes f d' f, f' f, |
%
a[ g a f g a] bes4
  }
  }

BottomVoiceRondo = \relative a {
  \repeat volta 2 { \clef F
\partial 8*1 r8
%1
bes,8[ d f] a,4. |
%2
bes8[ bes' bes] bes4 r8 | \clef G
%3
<c es>4 <bes d>8 <c es>4 <bes d>8 | \clef F
%4
a[ f bes] f4 r8 |
%5
bes,8[ bes' bes] bes bes bes |
%6
bes,8[ bes' bes] bes bes bes |
%7
f[ c' es] <bes d>4 r8 |
%8
f[ c' es] <bes d>4
  }
  \repeat volta 2 {
  r8 | \clef G
%9
bes16[ f' bes, f' bes, f'] a,16 f' a, f' a, f' |
%10
g,[ e' g, e' g, e'] f, f' e f e f |
%11
bes,16[ f' bes, f' bes, f'] a,16 f' a, f' a, f' | \clef F
%12
g,[ e' g, e' g, e'] f,8 f' r8 | \clef G
%13
c8[ f a] c, f a |
%
c,8[ f a] c, f a |
%15
c,[ g' bes] c, g' bes |
%16
c,[ g' bes] c, g' bes |
%17
c,[ f as] c, f as |
%18
c,[ f as] c, f as |
%19
c,[ g' bes] c, g' bes |
%20
c,[ g' bes] c, g' bes |
%21
<a f>4 r8 f f e |
%22
d4 r8 d d c | \clef F
%23
bes4. <bes g c,>4. |
%24
<a f>4 <bes g>8 <a f>4  r8 |
%25
bes4. <bes g c,>4. |
%26 Original has bass B flat in second chord, corrected to C
<a f>4 <bes g c,>8 <a f>4  r8 |
%27
bes,8[ d f] a,4. |
%28
bes8[ bes' bes] bes4 r8 | \clef G
%29
<c es>4 <d bes>8 <c es>4 <bes d>8 | \clef F
%30
a8[ f bes] f4 r8 |
%
bes,8[ bes' bes] bes[ bes bes] |
%
bes,8[ bes' bes] bes[ bes bes] |
%
f[ c' es] <d bes>4 r8 |
%
f,[ c' es] <d bes>4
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
  \midi { \tempo 4 = 90 }
}
