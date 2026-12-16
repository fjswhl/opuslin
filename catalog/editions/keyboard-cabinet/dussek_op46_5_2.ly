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
  piece = "II. Rondo · Allegro"
  copyright = "Kris Van Bruwaene · Mutopia Project · Adapted by Opuslin · CC BY-SA 3.0"
}

globalRondo = {
   \time 2/4
   \key d \major
}

TopVoiceRondo = \relative g' {
  \repeat volta 2 {
\partial 4*1 a8 a |
%1
fis'8. g32 fis e8 r |
%2
g8. a32 g fis8 r |
%3
<b d,>8 r <a d,> r |
%4
<g e>4( <fis d>8) r |
%5
r e d16 cis b a |
%6
a'8. fis16 d4 |
%7
r8 cis16 e d cis b a |
%8
a' fis a fis d4 |
%9
<e g>8 r <d fis> r |
%10
<cis e>4 a8 a |
%11
fis'8. g32 fis e8 r |
%12
g8. a32 g fis8 r |
%13
<d b'> r <d a'> r |
%14
<cis g'> r <d fis> r |
%15
r8 e d16 cis b a |
%16
a'8. fis16 d4 |
%17
r8 dis16 e d cis b a |
%18
a' fis a fis d4 |
%19
<e b>8 r <cis g> r |
%20
<d fis,>4
  }
  \repeat volta 2 {
  a8 a |
%21
fis'4 \grace a16 gis8 fis16 gis |
%22
a8 e e' e |
%23
e4 e16 d cis d |
%24
cis4 a8 a |
%25
fis4 \grace a16 gis8 fis16 gis |
%26
a8 e cis' e, |
%27
e4 \grace e16 d8 cis16 d |
%28
cis4 e8 e |
%29
e8 cis b a |
%30
a gis e' e |
%31
e cis b a |
%
cis b e e |
%
d16 cis b a a'8 a |
%
a16 gis fis e d8 fis16 d |
%35
<cis a>4 cis16 b a b |
%36
a4 e''8 e |
%37
e[ cis b a] |
%38
a[ gis e' e] |
%39
e[ cis b a] |
%40
cis[ b e e] |
%41
e4 d16 cis b a |
%42
r8 a gis16 fis e d |
%43
<cis a>4 cis16 b a b |
%44
a4\fermata % The nine optional grace notes must fit inside the preceding beat.
\grace { \scaleDurations 2/3 { a'8[_"ad libit." gis e] g[ fis d] fis[ e cis] } } r4  \bar"|"
%45
d8[ dis e f] |
%46
fis8. g32 fis e8 r |
%47
g8. a32 g fis8 r |
%48
<d b'> r <d a'> r |
%49
<e g>4 <d fis>8 r |
%50
r e d16 cis b a |
%51
a'8. fis16 d4 |
%52
r8 dis16 e d cis b a |
%53
a' fis a fis d4 |
%54
<e g>8 r <d fis> r |
%55
<cis e>4 a8 a |
%56
fis'8. g32 fis e8 r |
%57
g8. a32 g fis8 r |
%58
<d b'>8 r <d a'> r |
%59
<cis g'> r <d fis> r |
%60
r e d16 cis b a |
%61
a'8. fis16 d4 |
%62
r8 dis16 e d cis b a |
%63
a' fis a fis d4 |
%
<e b>8 r <cis g> r |
%
\override Score.RehearsalMark.break-visibility = #begin-of-line-invisible
<d fis,>4
  }
  \mark \markup { \musicglyph #"scripts.ufermata" }
}

BottomVoiceRondo = \relative a {
  \repeat volta 2 { \clef treble
\partial 4*1 r4
%1
d8 a' cis, a' |
%2
e a d, a' |
%3
g d fis d |
%4
cis a d4 |
%5
<a e' g>2 |
%6
r8 <d fis> <d fis> <d fis>|
%7
<a e' g>2 |
%8
r8 <d fis> <d fis> <d fis>|
%9
cis r d r | \clef bass
%10
a4 r | d,8 a' cis, a' |
%12
e a d, a' |
%13
g, g' fis, fis' |
%14
e, e' d, d' |
%15
a4 g' |
%16
r8 <d fis> <d fis> <d fis>|
%17
<a e' g>2 | r8 <fis' d> <fis d> <fis d> |
%19
g r a r | d,4
  }
  \repeat volta 2 {
  r4 |
%21
d'8 a d a |
%22
cis a cis a |
%23
gis16 e' b e gis, e' b e |
%
a,4 r |
%25
d8 a d a |
%26
cis a cis a |
%27
gis16 e' b e gis, e' b e |
%28
a,4 r |
%29
<a cis>8[ e' <a, cis> e'] |
%30
<b d>[ e <b d> e] |
%31
<a, cis>[ e' <a, cis> e'] |
%32
<gis, d'>[ e' <gis, d'> e'] |
%33
<cis a>4 r | \clef treble
%34
<d fis>4 r | \clef bass
%35
e4 e, |
%36
<a cis> r |
%37
<fis a>8[ e' <fis, a> e'] |
%38
<b d>[ e <b d> e] |
%39
<a, cis>[ e' <a, cis> e'] |
%40
<gis, d'>[ e' <gis, d'> e'] |
%41
<cis a>4 r | \clef treble
%42
<d fis> r | \clef bass
%43
e e, |
%44
<a cis>4\fermata  r \bar"|"
%45
r2 | \clef treble
%46
d8 a' cis, a' |
%47
e a d, a' |
%48
g[ d fis d] |
%49
cis a d4 |
%50
<a e' g>2 |
%51
r8 <d fis>8[ <d fis> <d fis>] |
%52
<a e' g>2 |
%53
r8 <d fis>8[ <d fis> <d fis>] |
%54
cis r d r | \clef bass
%55
a4 r |
%56
d,8 a' cis, a' |
%57
e a d, a' |
%58
g, g' fis, fis' |
%59
e, e' d, d' |
%60
a4 g' |
%61
r8 <fis d>[ <fis d> <fis d>] |
%62
<g e a,>2 |
%63
r8 <fis d>[ <fis d> <fis d>] |
%64
g r a r |
%65
d,4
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
  \midi { \tempo 4 = 105 }
}
