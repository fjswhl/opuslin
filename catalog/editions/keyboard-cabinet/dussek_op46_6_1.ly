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
  subtitle = "Sonata No. 6 in G major"
  opus = "Op. 46 No. 6 · C. 22"
  composer = "Jan Ladislav Dussek"
  piece = "I. Allegro"
  copyright = "Kris Van Bruwaene · Mutopia Project · Adapted by Opuslin · CC BY-SA 3.0"
}

globalAllegro = {
   \time 4/4
   \key g \major
}

TopVoiceAllegro = \relative g' {
  \repeat volta 2 {
<b d g>2 <b d g> |
%2
<b d g>4 <b g> <a c> <b d> |
%3
<b d>2. <a c>4 |
%4
<g b> g'8 fis a g fis e |
%5
<d b>2. <a c>4 |
%6
<g b> r r8 d'16 e d8 d |
%7
d'4 b a g |
%8
<a d,>4 r r8 d,16 e d8 d |
%9
d'4 c b a |
%10
\times 2/3 {b8[ d c]} \times 2/3 {b[ a g]} \times 2/3 {fis[ a g]} \times 2/3 {fis[ e d]} |
%11
\times 2/3 {r d' c} \times 2/3 {b[ a g]} \times 2/3 {r a g} \times 2/3 {fis[ e d]} |
%12
g4 g,16 a b c d8 b a g |
%13
fis4 <fis d'> <fis d'> r |
%14
a'2 g8 fis e d |
%15
cis16 d e d cis4 r8 e' cis a |
%16
d4. a8 g fis e d |
%17
cis16[ d e d] cis4 r8 e' cis a |
%18
d4. a8 b b16 a b8 cis |
%19
d a r a a16 g fis g a8 g |
%20
fis4 r8 a b b16 a b8 cis |
%21
d a \grace cis16 b8 a16 g fis4 e \trill |
%22
fis16 d' fis, d' fis, d' fis, d' fis, d' fis, d' fis, d' fis, d' |
%23
fis,16 d' fis, d' fis, d' fis, d' fis, d' fis, d' fis, d' fis, d' |
%24
<g, b>8 r <b d> r <g b> r <e g> r |
%25
fis16 d' fis, d' fis, d' fis, d' e, cis' e, cis' e, cis' e, cis' |
%26
fis,16 d' fis, d' fis, d' fis, d' fis, d' fis, d' fis, d' fis, d' |
%27
fis,16 d' fis, d' fis, d' fis, d' fis, d' fis, d' fis, d' fis, d' |
%28
<g, b>8 r <b d> r <g b> r <e g> r |
%29
fis16 d' fis, d' fis, d' fis, d' e, cis' e, cis' e, cis' e, cis' |
%30
<d fis,>4 a8 fis a8 fis g e |
%31
d4 a'8 fis a fis g e |
%32
d4 <fis d'> <fis d'> r
  }
  \repeat volta 2 {
  |
%33
<fis, d'>2 <fis d'> |
%34
<fis d'>4 <d' fis> <e g> <fis a> |
%35
<fis a>2. <e g>4 |
%36
<d fis>4 d'8 cis e d cis b |
%37
<fis a>2. <e g>4 |
%38
<d fis>2 r8 a16 b a8 a |
%39
a'4 fis e d | e r r8 a,16 b a8 a |
%41
a'4 g fis e |
%42
d2 r8 a16 b a8 a |
%43
a'4 g fis e |
%44
dis2 r8 b16 c b8 b |
%45
b'4 a g fis |
%46
\times 2/3 {g8 b a} \times 2/3 {g fis e} \times 2/3 {dis fis e} \times 2/3 {dis cis b} |
%47
\times 2/3 {r b' a} \times 2/3 {g fis e} \times 2/3 {r fis e} \times 2/3 {dis c b} |
%48
e4 e,16( fis g a) b8 g fis e |
%49
dis4 <dis b'> <dis b'>  r |
%50
gis'16 e' gis, e' gis, e' gis, e' gis, e' gis, e' gis, e' gis, e' |
%51
gis, e' gis, e' gis, e' gis, e' gis, e' gis, e' gis, e' gis, e' |
%52
<c a>2 <c e>8 r <b d> r |
%53
<a c>8 r <g b> r <a fis> r <g e> r |
%54
fis16 d' fis, d' fis, d' fis, d' fis, d' fis, d' fis, d' fis, d' |
%55
fis,16 d' fis, d' fis, d' fis, d' fis, d' fis, d' fis, d' fis, d' |
%56
<b g>2 <d b>8 r <a c> r |
%57
<g b> r <fis a> r <e g> r <d fis> r |
%58
<c e>4 e16 dis e fis <d fis>4 fis16 e fis a |
%59
g4 g16 fis g b a4 a16 gis16 a c |
%60
<< {b4 d c b} \\ {g4 b8 d, a' d, g d} >>
%61
<fis a>4\p d' d d |
%62
cis8( d e d) d( c b a) |
%63 (Rekapitulatie)
<g b,>2\f <g b,> |
%64
<g b,>4 <g, b> <a c> <b d> |
%65
<b d>2. <a c>4 |
%66
<g b>4 g'8 fis a g fis e |
%67
<d b>2. <c a>4 |
%68
<g b>2 r8 d'16 e d8 d |
%69
d'4 b a g | <a d,> r r8 d,16 e d8 d |
%71
d'4 c b a |
%72
g4 g,16 a b c d8 b a g |
%73
fis4 <fis d'> <fis d'> r |
%74
d'2 c8[ b a g] |
%75
fis16[ g a g] fis4 r8 a' fis d |
%76
g4. d8 c[ b a g] |
%77
fis16 g a g fis4 r8 a' fis d |
%78
g4 r8 d e e16 d e8 fis |
%79
g8 d r d d16 c b c d8 c |
%80
b4 r8 d e e16 d e8 fis |
%81
g-\staccatissimo  d \grace fis16 e8 d16 c b4 a \trill |
%8
b16 g' b, g' b, g' b, g' b, g' b, g' b, g' b, g' |
%83
b, g' b, g' b, g' b, g' b, g' b, g' b, g' b, g' |
%84
<e c>8 r <e g> r <c e> r <a c> r |
%85
b16 g' b, g' b, g' b, g' a, fis' a, fis' a, fis' a, fis' |
%86
b, g' b, g' b, g' b, g' b, g' b, g' b, g' b, g' |
%87
b, g' b, g' b, g' b, g' b, g' b, g' b, g' b, g' |
%88
<e c>8 r <e g> r <c e> r <a c> r |
%89
b16 g' b, g' b, g' b, g' a, fis' a, fis' a, fis' a, fis' |
%90
\override Score.RehearsalMark.break-visibility = #begin-of-line-invisible
<g b,>4 <g b,> <g b,> r
  }
  \mark \markup { \musicglyph #"scripts.ufermata" }
}

BottomVoiceAllegro = \relative a {
  \repeat volta 2 {
g,8[ g' d b] g g' d b |
%
g4 r r2 | r4 d' e fis |
%
g4 r r2 | r4 d e fis |
%6
g16 d' b d g, d' b d g, d' b d g, d' b d |
%7
g, d' b d g, d' b d g, d' b d g, d' b d |
%8
fis, d' a d fis, d' a d fis, d' a d fis, d' a d |
%9
fis, d' a d fis, d' a d fis, d' a d fis, d' a d |
%10
<g, b>4 r <a c> r |
%11
<g b> r <d a' c> r |
%12
<g b>4 g16 a b c d8 b a g |
%13
d[ d' a fis] d4 r | \clef treble
%14
d'8[ a' fis a] d, a' fis a |
%15
e[ a g a] a,[ g' e g] |
%16
d[ a' fis a] d,[ a' fis a] |
%17
e[ a g a] a,[ g' e g] |
%18
d[ a' fis a] d,[ b' g b] |
%19
d,[ a' fis a] cis,[ a' e a] |
%20
d, a' fis a d, b' g b |
%21
<fis d>4 g, <a d> <a cis> |
%22
d2 d4 cis |\clef bass b2 b4 a |
%24
g8[ g g g] g g g g |
%25
a[ a a a] a, a a a |
%26
d2 d4 cis | b2 b4 a |
%28
g8[ g g g] g g g g |
%29
a[ a a a] a' a a a |
%30
d,4 r r \clef treble <g' a> |
%31
<fis a> r r <g a> |
%32
<fis a> \clef bass <d, d'> <d d'> r
  }
  \repeat volta 2 {
  |
%33
d8[ d' a fis] d d' a fis |
%34
d4 r r2 | r4 a' b cis | d r r2 |
%37
r4 a, b cis |
%38
d16 a' fis a d, a' fis a d, a' fis a d, a' fis a |
%39
d,16 a' fis a d, a' fis a d, a' fis a d, a' fis a |
%40
cis, a' e a cis, a' e a cis, a' e a cis, a' e a  |
%41
cis, a' e a cis, a' e a cis, a' e a cis, a' e a |
%42
c, a' fis a c, a' fis a c, a' fis a c, a' fis a |
%43
c, a' fis a c, a' fis a c, a' fis a c, a' fis a |
%44
b, a' fis a b, a' fis a b, a' fis a b, a' fis a |
%45
b, a' fis a b, a' fis a b, a' fis a b, a' fis a |
%46
<g e>4 r <a fis b,>4 r |
%47
<g e>4 r <a fis b,>4 r |
%48
<g e>4 e16[( fis g a]) b8 g fis e |
%49
b b' fis dis b4 r | e2 gis4 b |
%51
e d c b | a8[ a a a] a a a a |
%53
a[ a a a] a a a a |
%54
d,2 fis4 a | d c b a |
%56
g8[ g g g] g g g g |
%57
g8[ g g g] g g g g | \clef treble
%58
c16 g' e g r4 c,16 a' fis a r4 |
%59
b,16 g' d g r4 \clef bass fis,16 d' a d r4 |
%60
g,4 g fis g |
%61
d r r2 | r1 | g,8[ g' d b] g g' d b |
%64
g4 r r2 | r4 d' e fis | g r r2 | r4 d e fis |
%68
g16 d' b d g, d' b d g, d' b d g, d' b d |
%69
g,16 d' b d g, d' b d g, d' b d g, d' b d |
%70
fis, d' a d fis, d' a d fis, d' a d fis, d' a d |
%71
fis, d' a d fis, d' a d fis, d' a d fis, d' a d |
%72
g,4 g16 a b c d8 b a g |
%73
d[ d' a fis] d4 r |
%74
g8[ d' b d] g, d' b d |
%75
a[ d c d] a d c d |
%76
g,8[ d' b d] g, d' b d |
%77
a[ d c d] a[ d c d] |
%78
g,[ d' b d] g, c g c |
%79
g[ d' b d] fis, d' a d |
%80
g,[ d' b d] g, c g c |
%81
<g b>4 c, <d g> <d fis> |
%82
g2 g4 fis |
%83
e2 e4 d |
%84
c8[ c c c] c c c c |
%85
d[ d d d] d,[ d d d] |
%86
g2 g4 fis | e2 e4 d |
%88
c8[ c' c c] c c c c |
%89
d[ d d d] d, d d d |
%90
g[ g' d b] g4 r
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
  \midi { \tempo 4 = 120 }
}
