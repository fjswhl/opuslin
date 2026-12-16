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
  subtitle = "Sonata No. 1 in C major"
  opus = "Op. 46 No. 1 · C. 17"
  composer = "Jan Ladislav Dussek"
  piece = "I. Allegro"
  copyright = "Kris Van Bruwaene · Mutopia Project · Adapted by Opuslin · CC BY-SA 3.0"
}

globalAllegro = {
   \time 4/4
   \key c \major
}

TopVoiceAllegro = \relative g' {
  \repeat volta 2 {
g'4. e8 c[ c d e] | d4 d8[ e] c4 r | c'4. g8 e[ e f g] |
% m4
f4 f8[ g] e4 r8 g | a8.[ f16] c4 a'16[ c b c] d[ c b c] |
% m6
g8.[ e16] c4 g'16[ c b c] d[ c b c] |
% m7
r f,[ d' f,] d'[ f, d' f,] r e[ c' e,] c'[ e, c' e,] |
% m8
d4 f16[ d c b] c8-\staccatissimo [ e-\staccatissimo ] g r |
% m9
r16 f[ d' f,] d'[ f, d' f,] r e[ c' e,] c'[ e, c' e,] |
% m10
d4 <b g'> <b g'> r |
% m11
d'4 d16[ b a g] d'[ b a g] d'[b a g] |
% m12
fis8[ a] d,4 r8 d[ e fis] |
% m13
g4 d'16[ b a g] d'[ b a g] d'[b a g] |
% m14
fis8[ a] d,4 r8 d[ e fis] |
% m15
<< {g8[ b] b[( a-\staccatissimo )] a[( g-\staccatissimo ) g( fis-\staccatissimo )]} \\ {g8[ g] g[ fis] fis[ e e d]} >> |
% m16
<< {fis( g-\staccatissimo ) g( fis-\staccatissimo )] fis[( e-\staccatissimo )] e[( d-\staccatissimo )]} \\ {d[ e] e[ d] d[ c] c[ b]} >> |
% m17
<d b>4 a16[ c a c] g[ b g b] fis[ a fis a] |
% m18
g8[ b] << { b([ a-\staccatissimo )] a[( g-\staccatissimo ) g( fis-\staccatissimo )] } \\ { g[ fis] fis[ e e d] } >> |
% m19
<< {fis[( g-\staccatissimo ) g( fis-\staccatissimo )] fis[( e-\staccatissimo ) e( d-\staccatissimo )] } {d[ e e d] d[ c c b]} >> |
% m20
<b d>4 e16[ c' e, c'] d,[ b' d, b'] c,[ a' c, a'] |
% m22
g4 <b g'>  <b g'> r
  }
  \repeat volta 2 {
  % m23
d4. b8 g[ g a b] |
% m24
a4 a8[ b] a4 r |
% m25
d4. b8 g[ g a b] |
% m26
c4 c8[ e] c4 r |
% m27
r16 a'[ gis a] b[ a gis a] r g[ fis g] a[ g fis g] |
% m28
r f[ e f] g[ f e f] r e[ dis e] f[ e dis e] |
% m29
r d[ cis d] e[ d cis d] r c[ b c] d[ c b c] |
% m30
b[ c d e] f8 r r f[ f d] |
% m31
b16[ c d e] f8 r r f[ f d] |
% m32
b16[ c d c] b8 r a16[ b c b] a8 r |
gis4 <gis e'> <gis e'> r |
% m33
<c e>4.( <d b>8 <c a>4) r |
% m34
<d f>4.( <c e>8 <b d>4) r |
% m35
<b d>4.( <a c>8 <gis b>4) <c e> |
% m36
<b d>2( <c a>4) r |
% m37
<c a'>4\f r c16[ a' f a] c,[ a' f a] |
% m38
g2 c,16[ g' e g] c,[ g' e g] |
% m39
<d f>8[ <d f>] <d f>4 a'16[ f e d] a'[ f e d] |
% m40
<e c>8[ <e c>] <c e>4 g'16[ e d c] g'[ e d c] |
% 41
g'4 <<{ d8[ d] e[ e fis fis]} \\ { b,8[ b] c[ c a a] }>> |
% 42
<< {g'4 d8[ d] e[ e fis fis] } \\ { b,4 b8[ b] c[ c a a] }>> |
% 43
<g b g'>4 g'16[ b g b] g4 g16[ b g b] |
% 44
g4. fis8 \grace a16 g8[ fis \grace a16 g8 fis] |
% 45-47
g4. e8 c[ c d e] | d4 d8[ e] c4 r | c'4. g8 e[ e f g] |
% 48-49
f4 \turn f8[ g] e4. g8 | a8.[ f16] c4 a'16[ c b c] d[ c b c] |
% 50
g8.[ e16] c4 g'16[ c b c] d[ c b c] |
% 51
r16 f,[ d' f,] d'[ f, d' f,] r e[ c' e,] c'[ e, c' e,] |
% 52
d4 <b g'> <b g'> r |
% 53
g'4 g16[ e d c] g'16[ e d c] g'16[ e d c] |
% 54
b8[ d] g,4 r8 g[ a b] |
% 55
c4 g'16[ e d c] g'16[ e d c] g'16[ e d c] |
% 56
b8[ d] g,4 r8 g'[ a b] |
% 57
<< {c8[ e] e[( d]) d[( c) c( b])} \\ {c8[ c] c[ b] b[ a a g]}>> |
% 58
<< {b[( c) c( b]) b[( a) a( g])} \\ {g[ a a g] g[ f f e]} >> |
% 59
<e g>4 d16[ f d f] c[ e c e] b[ d b d] |
% 60
<< {c8[ e e d] d[ c c b]} \\ {c8[ c c b] b[ a a g]} >> |
% 61
<< {b[ c c b] b[ a a g]} \\ {g[ a a g] g[ f f e]} >> |
% 62
<e g>4 f16[ f' f, f'] e,[ e' e, e'] d,[ d' d, d'] |
% 63
\override Score.RehearsalMark.break-visibility = #begin-of-line-invisible
c,4 <e c'> <e c'> r
  }
  \mark \markup { \musicglyph #"scripts.ufermata" }
}

BottomVoiceAllegro = \relative a {
  \repeat volta 2 { \clef treble
c16[ g' e g] c,[ g' e g] c,[ g' e g] c,[ g' e g] |
% m2
g,[ f' d f] g,[ f' d f] c[ g' e g] c,[ g' e g] |
% m3
c,[ g' e g] c,[ g' e g] c,[ g' e g] c,[ g' e g] |
% m4
b,[ g' d g] b,[ g' d g] c,[ g' e g] c,[ g' e g] |
% m5
<f c>8[ <f c> <f c> <f c>] <f c>[ <f c> <f c> <f c>] |
% m6
<e c>[ <e c> <e c> <e c>] <e c>[ <e c> <e c> <e c>] |
% m7
<b g'>4 r <c g'> r |
% m8
b16[ g' f g] d[ g f g] c,[ g' e g] c,[ g' e g] |
% m9
<b, g'>4 r <c g'> r | \clef bass
% m10
g8 g, b d g4 r | \clef treble
% m11
d'16[ b' g b] d,[ b' g b] d,[ b' g b] d,[ b' g b] |
% m12
d,16[ c' a c] d,[ c' a c] d,[ c' a c] d,[ c' a c] |
% m13
d,16[ b' g b] d,[ b' g b] d,[ b' g b] d,[ b' g b] |
% m14
d,16[ c' a c] d,[ c' a c] d,[ c' a c] d,[ c' a c] |
% m15
g4 r r2 | r1 | \clef bass
% m17
g,8[ g c c] d[ d] d,[ d] |
% m18
g4 r r2 | r1 |
% m20
g4 c,8[ c] d[ d] d,[ d] | d[ g' d b] g4 r
  }
  \repeat volta 2 {
  % m22
g'16[ d' b d] g,[ d' b d] g,[ d' b d] g,[ d' b d] |
% m23
fis,[ d' c d] fis,[ d' c d] fis,[ d' c d] fis,[ d' c d] |
% m24
f,[ d' b d] f,[ d' b d] f,[ d' b d] f,[ d' b d] |
% m25
e,[ c' g c] e,[ c' g c] e,[ c' g c] e,[ c' g c] |
% m26
<c f>4 r <c e> r | \clef treble
% m27
<g' d> r <g c,> r | \clef bass
% m28
<gis, e'> r <a e'> r | \clef treble
% m29-30
d8[ f d f] d8[ f d f] | d8[ f d f] d8[ f d f] |
% m31
d8[ f d f] dis8[ fis dis fis] | \clef bass
% m32
e4 <e e,> <e e,> r |
% m33
a,,8[ a' a a] a[ a a a] |
% m34
d,,[ d' d d] d[ d d d] |
% m35
e,[ e' e e] e[ e e e] |
% m36
f,[ f' f f] f,4 r |
% m37
f'16[\f c' a c] f,[ c' a c] f,4 r |
% m38
e16[ c' g c] e,[ c' g c] e,4 r | \clef treble
% m39
<b' g'>8[ <b g'>] <b g'>4 r2 |
% 40
<c g'>8[ <c g'>] <c g'>4 r2 | \clef bass
% 41 42
g4 r4 r2 | <g g,>4 r4 r2 |
% 43
<g b>4 r <g b> r |
% 44
<g b> r r2 | \clef treble
% 45
c16[ g' e g] c,[ g' e g] c,[ g' e g] c,[ g' e g] |
% 46
g,[ f' d f] g,[ f' d f] c[ g' e g] c,[ g' e g] |
% 47
c,[ g' e g] c,[ g' e g] c,[ g' e g] c,[ g' e g] |
% 48
b,[ g' d g] b,[ g' d g] c,[ g' e g] c,[ g' e g] |
% 49
<f c>8[ <f c> <f c> <f c>] <f c>[ <f c> <f c> <f c>] |
% 50
<e c>[ <e c> <e c> <e c>] <e c>[ <e c> <e c> <e c>] |
% 51
<b g'>4 r <c g'> r | \clef bass
% 52
g8 g, b d g4 r |
% 53
g16[ e' c e] g,16[ e' c e] g,16[ e' c e] g,16[ e' c e] |
% 54
g,[f' d f] g,[f' d f] g,[f' d f] g,[f' d f] |
% 55
g,16[ e' c e] g,16[ e' c e] g,16[ e' c e] g,16[ e' c e] |
% 56
g,[f' d f] g,[f' d f] g,[f' d f] g,[f' d f] |
% 57 58
c4 r r2 | r1 |
% 59-61
c8[ c f, f] g[ g g, g] | c4 r r2 | r1 |
% 62-63
c4 f8[ f] g[ g g, g] | c,[ c' g e] c4 r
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
