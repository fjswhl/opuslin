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
  subtitle = "Sonata No. 5 in D major"
  opus = "Op. 46 No. 5 · C. 21"
  composer = "Jan Ladislav Dussek"
  piece = "I. Allegro moderato"
  copyright = "Kris Van Bruwaene · Mutopia Project · Adapted by Opuslin · CC BY-SA 3.0"
}

globalAllegro = {
   \time 3/4
   \key d \major
}

TopVoiceAllegro = \relative g' {
  \repeat volta 2 {
\partial 8*1 a8
%1
<fis d>8[ a, <fis' d> a, <fis' d> a,] |
%2
<a' fis>8[ a, <a' fis> a, <gis' eis> a,] |
%3
<a' fis>8[ a, <a' fis> a, <gis' eis> a,] |
%4
<a' fis>4 r8 a a' fis |
%5
d4 d fis16 e d e |
%6
d4 r8 d'8 a fis |
%7
d4 d fis16 e d e |
%8
d4 r8 d fis  a |
%9
<e g>4 <d fis> <fis a>8. <fis a>16 |
%10
<e g>4 <d fis> a'8 fis |
%11
<cis e>4 <cis e> <d fis> |
%12
<cis e>2 e8. e16 |
%13
e4 a, e'8. e16 |
%14
e4 gis,4 e'8. e16 |
%15
e4 << {\stemDown cis cis} \\ {\stemUp a' a} >>
%16
<< {\stemDown cis, b} \\ {\stemUp a' gis} >> e8. e16 |
%17
e4 a, e'8. e16 |
%18
e4 gis, e'8. e16 |
%19
e4 <<{\stemDown c c} \\ {\stemUp a' a} >> |
%20
<< {\stemDown cis, b} \\ {\stemUp a' gis} >> e4 |
%21
r16 a,[ gis a] dis[ a dis a] dis[ a dis a] |
%22
gis4 e'16[ fis gis fis] e4 |
%23
r16 a,[ gis a] dis[ a dis a] dis[ a dis a] |
%24
gis4 <e e'> e'8 cis |
%25
a4 r8 a'16 gis a8 a |
%26
a4 r8 b,16 cis e d cis b |
%27
cis4 r8 a'16 gis a8 a |
%28
a4 r8 d,16 e g fis e d |
%29
e4. fis8 gis a |
%30
g[ fis e d cis b] |
%31
e4. cis16 a b4\trill |
%32
a4 cis16 g' cis, g' cis, g' cis, g' |
%33
<< {\stemDown d4 b b} \\ {\stemUp fis'4 gis gis} >> |
%34
<a cis,>4 cis,16 g' cis, g' cis, g' cis, g' |
%35
<< {\stemDown d4 b b} \\ {\stemUp fis'4 gis gis} >> |
%36
<< {\stemDown cis, cis cis} \\ {\stemUp a'4 a a} >> |
%37
<a cis,>2
  }
  \repeat volta 2 {
  e4 |
%38
<cis a>8[ e, <cis' a> e, <b' d> e,] |
%39
<e' cis>8[ e, <e' cis> e, <bis' dis> e,] |
%40
<e' cis>8[ e, <e' cis> e, <bis' dis> e,] |
%41
<e' cis>4 r8 e e' cis |
%42
a4 a cis16 b a b |
%43
cis4 r8 a8 e' a, |
%44
a4 a cis16 b a b |
%45
a4 r8 gis a fis |
%46
d4 d fis16 e d e |
%47
d4 r8 d'8 a fis |
%48
d4 d fis16 e d e |
%49
d4 r8 d fis a |
%50
d4( d,8) d' d d |
%51
d[ b a g fis g] |
%52
fis4 \grace g16 fis8 e fis4 |
%53
b4 r8 ais b ais |
%54
b4( b,8) b' b b |
%55
b[ g fis e dis e] |
%56
dis4 dis8 cis dis4 |
%57
e4 r8 dis e fis |
%58
<e g>4 <d fis> <fis a>8. <fis a>16 |
%59
<e g>4 <d fis> a'8 fis |
%60
<cis e>4 <cis e>4 <d fis> |
%61
<cis e>2 a8 fis |
%62
<cis e>8 r <cis e>8 r <d fis> r |
%63
<cis e>4 a' a |
%64
a e g |
%65
<fis d>8[ a, <fis' d> a, <e' g> a,] |
%66
<a' fis>8[ a, <a' fis> a, <gis' eis> a,] |
%67
<a' fis>8[ a, <a' fis> a, <gis' eis> a,] |
%68
<a' fis>4 r8 a a' fis |
%69
d4 d fis16 e d e |
%70
d4 r8 d'8 a fis |
%71
d4 d fis16 e d e |
%72
d4 r a'8. a16 |
%73
a4( d,) a'8. a16 |
%74
a4( cis,) a'8. a16 |
%75
a4 <fis d'> <fis d'> |
%76
<fis d'> <e cis'> a8. a16 |
%77
a4 d, a'8. a16 |
%78
a4 cis, a'8. a16 |
%79
a4 <d f,> <d f,> |
%80
<cis e,>4 r r |
%81
d,4 r8 d'16 cis d8 d |
%82
d4 r8 e,16 fis a g fis e |
%83
fis4 r8 d'16 cis d8 d |
%84
d4 r8 g,16 a c b a g |
%85
a4. b8 cis d |
%86
cis[ b a g fis e] |
%87
a4. fis16 d e4\trill |
%88
d4 fis16 c' fis, c' fis, c' fis, c' |
%89
<b g>4 <cis e,> <cis e,> |
%90
<d fis,> fis,16 c' fis, c' fis, c' fis, c' |
%91
<g b>4 <e cis'> <e cis'> |
%92
<fis d'> <fis d'> <fis d'> |
%93
\override Score.RehearsalMark.break-visibility = #begin-of-line-invisible
<fis d'>2
  }
  \mark \markup { \musicglyph #"scripts.ufermata" }
}

BottomVoiceAllegro = \relative g {
  \repeat volta 2 { \clef bass
\partial 8*1 r8
%1
d2. | d2. | d2. d2 r4 | \clef treble
%5
fis'8[ a fis a g a] |
%6
fis8[ a fis a fis a] |
%7
fis8[ a fis a g a] |
%8
fis a fis4 r | \clef bass
%9
cis d r | cis d r | a a gis |
%12
a4 a, r | <e' a cis>2. |
%14
<e b' d>2.
%15
a4 a8 b cis d | e2 r4 |
%17
<c a e>2. |
%18
<d b e,>2. |
%19
<c a>4 a8 b c d |
%20
e2 r4 |
%21
f,,8[ f' f f f f] |
%22
e,[ e' e e e e] |
%23
f,[ f' f f f f] |
%24
e2 r4 |
%25
cis16 a' gis a cis,4 r |
%26
d16 a' gis a d,4 r |
%27
e16 a gis a e4 r |
%28
fis16 a gis a fis4 r |
%29
cis8[ a' cis, a' cis, a'] |
%30
d,[ a' d, a' d, a'] |
%31
<a e> <a e> <a e> <a e> <gis e> <gis e> |
%32
a[ a a a a a] |
%33
a,[ a' a a a a] |
%34
a,[ a' a a a a] |
%35
a,[ a' a a a a] |
%36
a,[ a' e a cis, e] |
%37
a,4 a'
  }
  \repeat volta 2 {
  r |
%38
a2. | a2. | a2. | a4 a, r | \clef treble
%42
cis''8[ e cis e d e] |
%43
cis[ e cis e cis e] |
%44
cis8[ e cis e d e] |
%45
cis e cis4 r |
%46
fis,8[ a fis a g a] |
%47
fis8[ a fis a fis a] |
%48
fis8[ a fis a g a] |
%49
fis a fis4 r |\clef bass
%50
fis,8[ d' fis, d' fis, d'] |
%51
g,[ d' b d g, d'] |
%52
a[ d c d a d] |
%53
b d b4 r |
%54
dis,8[ b' dis, b' dis, b'] |
%55
e,[ b' e, b' e, b'] |
%56
fis[ b fis b fis b] |
%57
g b g4 r |
%58
cis d r | cis d r | a a gis |
%61
a a, r |
%62
a'8 r a r d, r |
%63
a'2 r4 | cis2 r4 |
%65
d,2 r4 |
%66
d2. | d2. | d4 r r | \clef treble
%69
fis'8[ a fis a g a] |
%70
fis8[ a fis a fis a] |
%71
fis8[ a fis a g a] |
%72
fis a fis4 r |
%73
<fis d a>2. | <g e a,>2. |
%75
d4 d8 e fis g |
%76
a2. | <f d a>2. | <g e a,>2. |
%79
d4 d8 e f g |
%80
a4 \clef bass a,8 b a g |
%81
fis16 d' cis d fis,4 r |
%82
g16 d' cis d g,4 r |
%83
a16 d cis d a4 r |
%84
b16 d cis d b4 r |
%85
fis8[ d' a d fis, d'] |
%86
g,[ d' g, d' g, d'] |
%87
<d a>[ <d a> <d a> <d a> <d a> <d a>] |
%88
d[ d d d d d] |
%89
d[ d d d d d] |
%90
d[ d, d d d d] |
%91
d[ d d d d d] |
%92
d[ d' a d fis, a] |
%93
d,4 d'
  }
  }

pianoMusic = \new PianoStaff <<
    \new Staff = "up" {
      \globalAllegro
      \TopVoiceAllegro
    }
    \new Staff = "down" {
      \globalAllegro
      \clef bass
      \BottomVoiceAllegro
    }
>>

\score {
  \pianoMusic
  \layout {}
}

\score {
  \unfoldRepeats \pianoMusic
  \midi { \tempo 4 = 110 }
}
