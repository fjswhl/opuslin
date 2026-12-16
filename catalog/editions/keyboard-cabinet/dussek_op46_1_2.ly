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
  piece = "II. Andante moderato con variazioni"
  copyright = "Kris Van Bruwaene · Mutopia Project · Adapted by Opuslin · CC BY-SA 3.0"
}

globalAndante = {
   \time 2/4
   \key c \major
}

TopVoiceThema = \relative g' {
  \repeat volta 2 {
%1
\partial 8*1
g8 |
%2
c c\turn r16 c e c |
%3
g'8 g\turn r16 g b g |
%4
c g e g f d e c |
%5
<b d>8 <c e>16. <b d>32 <b d>8 g |
%6
c c\turn r16 c e c |
%7
g'8 g\turn r16 g b g |
%8
c g e g g f e d |
%9
c16. e32 c16. e32 c8
  }
  e
%10
d16 e f g f e dis e |
%11
g b, b b d c b c |
%12
d e f g f e d c |
%13
<b d>8 <c e>16. <b d>32 <b d>8 g8 |
%14
c c\turn r16 c e c |
%15
g'8 g\turn r16 g b g |
%16
c g e g g f e d |
%17
c16. e32 c16. e32 c8 \bar "|."
}

BottomVoiceThema = \relative a {
  \repeat volta 2 { \clef treble
\partial 8*1 r8 |
%2
<c e>8 <c e> <c e> <c e> |
%3
<b d g> <b d g> <b d g> <b d g> |
%4
<c e>4 b8 c | \clef bass
%5
g fis g r |\clef treble
%6
<c e>8 <c e> <c e> <c e> |
%7
<b d g> <b d g> <b d g> <b d g> |
%8
<c e>4 r16 g16 g' f |
%9
<e c>16. g32 <e c>16. g32 <e c>8
  }
  r
%10
b8 g' c, g' |
%11
d g e g |
% 12
b, g' c,4 | \clef bass
%13
g8 fis g r | \clef treble
%14
<c e>8 <c e> <c e> <c e> |
%15
<b d g> <b d g> <b d g> <b d g> |
%16
<c e>4 r16 g g' f |
%17
<c e>8 <c e> <c e> \bar "|."
}

TopVoiceVarOne = \relative g' {
  \repeat volta 2 {
% 1er var.
\partial 8*1 g|
%2
c16-\staccatissimo  c b c \times 2/3 {e[ d c]} \times 2/3 { e[ d c]} |
%3
g'16-\staccatissimo  g fis g \times 2/3 {b[ a g]} \times 2/3 { b[ a g]} |
%4
\times 2/3 { r16 c[ g]} \times 2/3 { e[ g e]} \times 2/3 { r f[ d]} \times 2/3 { r e[ c] } |
%5
\times 2/3 { r d b } \times 2/3 { r e c } <b d>8 g |
%6
c16-\staccatissimo  c b c \times 2/3 {e[ d c]} \times 2/3 { e[ d c]} |
%7
g'16-\staccatissimo  g fis g \times 2/3 {b[ a g]} \times 2/3 { b[ a g]} |
%8
\times 2/3 { r16 c[ g]} \times 2/3 { e[ g e]} \times 2/3 { r g[ e]} \times 2/3 { r f[ d] } |
%9
\times 2/3 { r c e} \times 2/3 { r c e} c8
  }
  \repeat volta 2 {
  e |
%10
\times 2/3 {r16 d e } \times 2/3 {f[ g f] } \times 2/3 {r e f } \times 2/3 {g[ a g] } |
%11
\times 2/3 {r b, c } \times 2/3 {d[ e d] } \times 2/3 {r c d } \times 2/3 {e[ f e] } |
%12
\times 2/3 {r d e } \times 2/3 {f[ g f] } \times 2/3 {e[ g f] } \times 2/3 {e[ d c] } |
%13
\times 2/3 {r d b } \times 2/3 {r e c } <b d>8 g |
%14
c16 c b c \times 2/3 {e[ d c] }  \times 2/3 {e[ d c] } |
%15
g' g fis g \times 2/3 {b[ a g] }  \times 2/3 {b[ a g] } |
%16
\times 2/3 {r c g } \times 2/3 {e[ g e] } \times 2/3 {r g e } \times 2/3 {r f d }
%17
\times 2/3 {r c e } \times 2/3 {r c e } c8
  }
  }

BottomVoiceVarOne = \relative a {
  \repeat volta 2 {\clef treble
% 1er Var.
\partial 8*1 r8 |
c16 e c e c e c e |
%3
b d f d b d f d |
%4
<c e>4 b8 c | \clef bass
%5
g fis g r | \clef treble
%6
c16 e c e c e c e |
%7
b d f d b d f d |
%8
<c e>4 g8 f' |
%9
<c e> <c e> <c e>
  }
  \repeat volta 2 {
  r
%10
b g' c, e |
%11
d g e g |
%12
b, g' c,4 | \clef bass
%13
g8 fis g r | \clef treble
%14
c16 e c e c e c e |
%15
b d f d b d f d |
%16
<c e>4 g8 f' |
%17
<c e> <c e> <c e>
  }
  }

TopVoiceVarTwo = \relative g' {
  \repeat volta 2 {
% 2e var.
\partial 8*1 g|
%2
\times 4/6 {r16 e g c g e} \times 4/6 {r g c e c g} |
%3
\times 4/6 {r g b d b g} \times 4/6 {r b d g d b} |
%4
\times 4/6 {r c e g e c} \times 4/6 {g' f d g e c} |
%5
\times 2/3 {b[ d g]} \times 2/3 {c,[ e g]} <b, d>8 g |
%6
\times 4/6 {r16 e g c g e} \times 4/6 {r g c e c g} |
%7
\times 4/6 {r g b d b g} \times 4/6 {r b d g d b} |
%8
\times 4/6 {r c e g e c} \times 2/3 {r f[ d]} \times 2/3 {r d b} |
%9
\times 2/3 {r c g} \times 2/3 {r e' g,} c8
  }
  \repeat volta 2 {
  e
%10
\times 2/3 {g16[ f d]} \times 2/3 {g[ f d]} \times 2/3 {g[ e c]} \times 2/3 {g'[ e c]} |
%11
\times 2/3 {g'[ d b]} \times 2/3 {g'[ d b]} \times 2/3 {g'[ e c]} \times 2/3 {g'[ e c]} |
%12
\times 2/3 {g'[ f d]} \times 2/3 {g[ f d]} \times 2/3 {g[ e c]} \times 2/3 {g'[ e c]} |
%13
\times 2/3 {r d g} \times 2/3 {c,[ e g]} <d b>8 g, |
%14
\times 4/6 {r16 e g c g e} \times 4/6 {r g c e c g} |
%15
\times 4/6 {r g b d b g} \times 4/6 {r b d g d b} |
%16
\times 4/6 {r c e g e c} \times 2/3 {r f d} \times 2/3 {r d b} |
%17
\times 2/3 {r c g} \times 2/3 {r e' g,} c8
  }
  }

BottomVoiceVarTwo = \relative a {
  \repeat volta 2 { \clef bass
\partial 8*1 r8 |
%2
c,8 r c' r | \clef treble
%3
<b f'>8 r <d f> r |
%4
<c e> r b c | \clef bass
%5
g4 g8 r |
%6
c,8 r c' r | \clef treble
%7
<b f'>8 r <d f> r |
%8
<e g> r f g |
%9
<e c> <e c> <e c>
  }
  \repeat volta 2 {
  r |
%10
b g' c, g' | d g e g |
%12
b, g' c, g' |\clef bass g,4 g8 r |
%14
c, r c' r | \clef treble
%15
<b f'> r <d f> r |
%16
<e g> r f g |
%17
<e c> <e c> <e c>
  }
  }

TopVoiceVarThree = \relative g' {
  \repeat volta 2 {
% 3e var
\partial 8*1 g|
%2
c c r16 c\turn e c |
%3
g'8 g r16 g\turn b g |
%4
c g e g f d e c |
%5
\times 2/3 {d[ b g]} \times 2/3 {e' c g} <b d>8 g |
%6
c c r16 c\turn e c |
%7
g'8 g r16 g\turn b g |
%8
c g e g g f e d |
%9
c e c e c8
  }
  \repeat volta 2 {
  e |
%10
d8 \times 2/3{ d16 e f} e8 \times 2/3 {g16 e c} |
%11
b8 \times 2/3 {b16 c d} c8 \times 2/3 {c16 d e} |
%12
d8 \times 2/3 {d16 e f} \times 2/3 {e16[ g f]} \times 2/3 {e[ d c]} |
%13
\times 2/3 {d[ b g]} \times 2/3 {e'[ c g]} <b d>8 g |
%14
c c r16 c\turn e c |
%15
g'8 g r16 g\turn b g |
%16
c g e g g f e d |
%17
\override Score.RehearsalMark.break-visibility = #begin-of-line-invisible
c e c e c8
  }
  \mark \markup { \musicglyph #"scripts.ufermata" }
}

BottomVoiceVarThree = \relative a {
  \repeat volta 2 { \clef treble
\partial 8*1 r8 |
%2
\times 2/3 {c16[ e g]} \times 2/3 {c,[ e g]} \times 2/3 {c,[ e g]} \times 2/3 {c,[ e g]} |
%3
\times 2/3 {b,[ d f]} \times 2/3 {b,[ d f]} \times 2/3 {b,[ d f]} \times 2/3 {b,[ d f]} |
%4
\times 2/3 {c[ e g]} \times 2/3 {c,[ e g]} \times 2/3 {b,[ d g]} \times 2/3 {c,[ e g]} | \clef bass
%5
g,8 g g r | \clef treble
%6
\times 2/3 {c16[ e g]} \times 2/3 {c,[ e g]} \times 2/3 {c,[ e g]} \times 2/3 {c,[ e g]} |
%7
\times 2/3 {b,[ d f]} \times 2/3 {b,[ d f]} \times 2/3 {b,[ d f]} \times 2/3 {b,[ d f]} |
%8
\times 2/3 {c[ e g]} \times 2/3 {c,[ e g]} \times 2/3 {d[ f g]} \times 2/3 {d[ f g]} |
%9
\times 2/3 {c,[ e g]} \times 2/3 {c,[ e g]} c,8
  }
  \repeat volta 2 {
  r |
%10
\times 2/3 {b16[ d g]} \times 2/3 {b,[ d g]} \times 2/3 {c,[ e g]} \times 2/3 {c,[ e g]} |
%11
\times 2/3 {d[ f g]} \times 2/3 {d[ f g]} \times 2/3 {c,[ e g]} \times 2/3 {c,[ e g]} |
%12
\times 2/3 {b,[ d g]} \times 2/3 {b,[ d g]} \times 2/3 {c,[ e g]} \times 2/3 {c,[ e g]} | \clef bass
%13
g,8 g g r | \clef treble
%14
\times 2/3 {c16[ e g]} \times 2/3 {c,[ e g]} \times 2/3 {c,[ e g]} \times 2/3 {c,[ e g]} |
%15
\times 2/3 {b,[ d f]} \times 2/3 {b,[ d f]} \times 2/3 {b,[ d f]} \times 2/3 {b,[ d f]} |
%16
\times 2/3 {c[ e g]} \times 2/3 {c,[ e g]} \times 2/3 {d[ f g]} \times 2/3 {d[ f g]} |
%17
\times 2/3 {c,[ e g]} \times 2/3 {c,[ e g]} <c, e>8
  }
  }

pianoMusic = \new PianoStaff <<
    \new Staff = "up" {
      \globalAndante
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
      \globalAndante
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
  \midi { \tempo 4 = 60 }
}
