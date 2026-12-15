% Opuslin edition after Allen Garvin · Mutopia Project · public domain.
% Gigue (Mutopia 84). BGA, pp. 28–29. The final return from the segno
% is notated in full, without repeats, then the short Fine ending.
% Initial tempo after Czerny, C.F. Peters, plate 8036.
\include "english.ly"

\header {
  enteredby =   "Allen Garvin"
  maintainer =   "Allen Garvin"
  maintainerEmail =   "AGarvin (at) tribalddb.com"
  copyright =   "Public Domain"
  filename =   "bach-english-suite-2-gigue.ly"
  title =   "English Suite II: Gigue"
  opus =   "BWV 807"
  composer =  "Johann Sebastian Bach (1685-1750)"
  style =  "Baroque"
  source =  "Bach-Gesellschaft"
  lastupdated =  "2001/Apr/24"

  mutopiainstrument = "Harpsichord, Piano, Clavichord"
  mutopiatitle =      "English Suite II: Gigue"
  mutopiacomposer =   "BachJS"
  mutopiaopus =       "BWV 807"
 footer = "Mutopia-2008/06/17-84"
 tagline = \markup { \override #'(box-padding . 1.0) \override #'(baseline-skip . 2.7) \box \center-align { \small \line { Sheet music from \with-url #"http://www.MutopiaProject.org" \line { \teeny www. \hspace #-1.0 MutopiaProject \hspace #-1.0 \teeny .org \hspace #0.5 } • \hspace #0.5 \italic Free to download, with the \italic freedom to distribute, modify and perform. } \line { \small \line { Typeset using \with-url #"http://www.LilyPond.org" \line { \teeny www. \hspace #-1.0 LilyPond \hspace #-1.0 \teeny .org } by \maintainer \hspace #-1.0 . \hspace #0.5 Reference: \footer } } \line { \teeny \line { This sheet music has been placed in the public domain by the typesetter, for details see: \hspace #-0.5 \with-url #"http://creativecommons.org/licenses/publicdomain" http://creativecommons.org/licenses/publicdomain } } } }
}

barSegno = \mark \markup {\musicglyph #"scripts.segno"}

\version "2.11.46"

voiceone =  \relative c' {
  \key a \minor
  \clef "treble"
  \time 6/8
  \tempo 4. = 144

  \partial 8 e8        |\barSegno

  \repeat "volta" 2 {
    a4 a8  a[ b c]        |
    b[ d, b']  e,[ f d]        |
    c[ e a]  d,[ b' a]        |
    gs[ a b]  e,[ e' d]        |
    c[ d e]  a,[ f' e]        |
    d[ e f]  b,[ g' f]        |
    e[ f g]  g[\prall f g]      |
    a[ a, b]  c[ d e]         |
    f[ g a]  a[\prall g a]       |
    b[ b, c]  d[ e f]        |
    g[ a b]  b[\prall a b]      |
    c[ c, d]  e[ f g]        |
    a[ b, c]  d[ e f]        |
    g[ a, b]  c[ d e]        |
    f[ g a]  d,[ e f]        |
    b,[ c d]  g,[ a b]        |
    c4 c8  c[ b c]        |
    d[ f, d']  e,[ f d]        |
    c[ e g]  e[ g c]        |
    g[ b d]  b[ d g]        |
    g[ e c]  bf[ a g]        |
    a4. r8 r a          |
    f'[ d b!]  a[ g f]        |
    g4. r8 r g          |
    e'[ c a]  g[ f e]        |
    d'[ b g]  f[ e d]        |
    e[ g c]  fs,[ d' c]        |
    b[ c d] g,4 d'8        |
    e[ f g]  g,[ a b]        |
    c[ d e]  b[ c d]        |
    e[ f g]  g,[ a b]        |
    \stemUp
    c[ d e]  b[ c d]        |
    e[ f g]  e[\prall d c]      |
    \stemNeutral

  }
  \alternative { {  c[ g e] c4 e8 } {  c'[ g e] c4 g'8 | c4 c8  c[ d e] } }
  \repeat "volta" 2 {
    d[ f, d']  g,[ a f]
    e[ c' e,]  d[ e c]
    b[ c d] g,4 d'8
    e[ fs g]  a[ b c]
    ds,4 c'8 b4.
    d,!8[ e fs]  gs[ a b]
    cs,4 b'8 a4.
    c,!8[ d e]  fs[ g a]
    b,4 a'8 g4.
    a,4 g'8 fs4.
    g,4 fs'8  e[ ds e]
    ds[ e fs]  b,[ b' a]
    g[ a b]  e,[ c' b]
    a[ b c]  fs,[ d' c]
    b[ c d]  g,[ e' d]
    cs[ ds e]  a,[ fs' e]
    ds[ e fs]  fs[\prall e fs]
    g[ g, a]  b[ cs ds]
    e[ fs g]  g[\prall fs g]
    a[ a, b]  cs[ ds e]
    fs[ g a]  a[\prall g a]
    b[ cs, ds]  e[ fs g]
    a[ b, cs]  ds[ e fs]
    g[ a b]  b,[ e ds]
    e4. r8 r e
    e[ cs a]  g[ f! e]
    f[ d f]  a[ f a]
    d[ b g]  f[ e d]
    e[ c e]  g[ e g]
    c[ a f]  e[ d c]
    b'[ gs e]  d[ c b]
    c[ e a]  d,[ b' a]
    gs[ a b] e,4 b'8
    c[ d e]  e,[ fs gs]
    a[ b c]  gs[ a b]
    c[ d e]  e,[ fs gs]
    a[ b c]  gs[ a b]
    c[ d e]  c[ b a]

  }
  \alternative {
    { a[ e c] a4 g'8 | c4 c8 c d e }
    { a,[ e c] a4 e'8 }
  }
}
returnone = \relative c'' {
  \bar "||" \break
  \mark \markup \italic "Dal segno · senza repliche"

    a4 a8  a[ b c]        |
    b[ d, b']  e,[ f d]        |
    c[ e a]  d,[ b' a]        |
    gs[ a b]  e,[ e' d]        |
    c[ d e]  a,[ f' e]        |
    d[ e f]  b,[ g' f]        |
    e[ f g]  g[\prall f g]      |
    a[ a, b]  c[ d e]         |
    f[ g a]  a[\prall g a]       |
    b[ b, c]  d[ e f]        |
    g[ a b]  b[\prall a b]      |
    c[ c, d]  e[ f g]        |
    a[ b, c]  d[ e f]        |
    g[ a, b]  c[ d e]        |
    f[ g a]  d,[ e f]        |
    b,[ c d]  g,[ a b]        |
    c4 c8  c[ b c]        |
    d[ f, d']  e,[ f d]        |
    c[ e g]  e[ g c]        |
    g[ b d]  b[ d g]        |
    g[ e c]  bf[ a g]        |
    a4. r8 r a          |
    f'[ d b!]  a[ g f]        |
    g4. r8 r g          |
    e'[ c a]  g[ f e]        |
    d'[ b g]  f[ e d]        |
    e[ g c]  fs,[ d' c]        |
    b[ c d] g,4 d'8        |
    e[ f g]  g,[ a b]        |
    c[ d e]  b[ c d]        |
    e[ f g]  g,[ a b]        |
    \stemUp
    c[ d e]  b[ c d]        |
    e[ f g]  e[\prall d c]      |
    \stemNeutral

    c[ g e] c4 g'8 | c4 c8 c[ d e]
    d[ f, d']  g,[ a f]
    e[ c' e,]  d[ e c]
    b[ c d] g,4 d'8
    e[ fs g]  a[ b c]
    ds,4 c'8 b4.
    d,!8[ e fs]  gs[ a b]
    cs,4 b'8 a4.
    c,!8[ d e]  fs[ g a]
    b,4 a'8 g4.
    a,4 g'8 fs4.
    g,4 fs'8  e[ ds e]
    ds[ e fs]  b,[ b' a]
    g[ a b]  e,[ c' b]
    a[ b c]  fs,[ d' c]
    b[ c d]  g,[ e' d]
    cs[ ds e]  a,[ fs' e]
    ds[ e fs]  fs[\prall e fs]
    g[ g, a]  b[ cs ds]
    e[ fs g]  g[\prall fs g]
    a[ a, b]  cs[ ds e]
    fs[ g a]  a[\prall g a]
    b[ cs, ds]  e[ fs g]
    a[ b, cs]  ds[ e fs]
    g[ a b]  b,[ e ds]
    e4. r8 r e
    e[ cs a]  g[ f! e]
    f[ d f]  a[ f a]
    d[ b g]  f[ e d]
    e[ c e]  g[ e g]
    c[ a f]  e[ d c]
    b'[ gs e]  d[ c b]
    c[ e a]  d,[ b' a]
    gs[ a b] e,4 b'8
    c[ d e]  e,[ fs gs]
    a[ b c]  gs[ a b]
    c[ d e]  e,[ fs gs]
    a[ b c]  gs[ a b]
    c[ d e]  c[ b a]

    a[^"Fine." e c] a4 \bar "|."
}
voicetwo =  \relative c {
  \key a \minor
  \clef "bass"
  \time 6/8

  \partial 8 r8
  \repeat "volta" 2 {
    a4. a' ~
    a gs
    a f
    e ~  e8[ fs gs]
    a[ b c]  f,[ g a]
    b[ c d]  g,[ a b]
    c[ d e]  e[\prall d e]
    f[ f, g]  a[ b c]
    d[ e f]  f[\prall e f]
    g[ g, a]  b[ c d]
    e[ f g]  g[\prall f g]
    a[ a, b]  c[ d e]
    f[ g, a]  b[ c d]
    e[ f, g]  a[ b c]
    d[ e f]  b,[ c d]
    g,4. r8 r f'
    e[ f g]  c,[ d e]
    b[ c d]  g,[ a b]
    e,[ f g]  c,[ d e]
    b[ c d]  g,[ a b]
    e,4. r8 r e'8
    f[ g a]  a[ b! c]
    d,,4. r8 r d'
    e[ f g]  g[ a b]
    c,,4. c' ~
    c b
    c a
    g ~  g8[ a b]
    c[ d e]  b[ c d]
    e[ f g]  g[ a b]
    c[ d e]  b[ c d]
    \change Staff = treble
    \stemDown
    e[ f g]  g[ a b]
    c4 f,8 g4
    \change Staff = bass
    \stemNeutral
    g,8

  }
  \alternative { { c,4. ~  c8[ e c] } { c4. ~  c8[ g e] | c4. c' ~ } }
  \repeat "volta" 2 {
    c4. b
    c f,
    g ~  g8[ a b]
    c[ d e]  fs[ g a]
    b,[ b' a]  gs[ a fs]
    gs[ fs e]  d[ c b]
    a[ a' g!]  fs[ g e]
    fs[ e d]  c[ b a]
    g[ g' fs]  e[ ds e]
    fs,[ fs' e]  ds[ cs ds]
    e,[ e' d!]  c![ b a]
    b4. ~  b8[ cs ds]
    e[ fs g]  c,![ d! e]
    fs[ g a]  d,[ e fs]
    g[ a b]  e,[ fs g]
    a[ b c!]  fs,[ g a]
    b[ cs ds]  ds[\prall cs ds]
    e[ e, fs]  g[ a b]
    cs[ ds e]  e[\prall ds e]
    fs[ fs, g]  a[ b cs]
    ds[ e fs]  fs[\prall e fs]
    g[ a, b]  cs[ ds e]
    fs[ g, a]  b[ cs ds]
    e4 a,8 b4 b,8
    e[ fs g]  g[ a bf]
    cs,4. r8 r a
    d[ f a] d4 c,!8
    b4. r8 r g
    c[ e g] c4 b,8
    a4. a' ~
    a gs
    a f
    e  e,8[ fs gs]
    a[ b c]  gs[ a b]
    c[ d e]  e[ fs gs]
    a[ b c]  gs[ a b]
    c[ d e]  e[ fs gs]
    a4 d,8 e4 e,8

  }
  \alternative {
    { a4. ~ a8[ g f] | e[ f g] c,4. }
    { a'4. ~ a8[ e c] }
  }
}
returntwo = \relative c {

    a4. a' ~
    a gs
    a f
    e ~  e8[ fs gs]
    a[ b c]  f,[ g a]
    b[ c d]  g,[ a b]
    c[ d e]  e[\prall d e]
    f[ f, g]  a[ b c]
    d[ e f]  f[\prall e f]
    g[ g, a]  b[ c d]
    e[ f g]  g[\prall f g]
    a[ a, b]  c[ d e]
    f[ g, a]  b[ c d]
    e[ f, g]  a[ b c]
    d[ e f]  b,[ c d]
    g,4. r8 r f'
    e[ f g]  c,[ d e]
    b[ c d]  g,[ a b]
    e,[ f g]  c,[ d e]
    b[ c d]  g,[ a b]
    e,4. r8 r e'8
    f[ g a]  a[ b! c]
    d,,4. r8 r d'
    e[ f g]  g[ a b]
    c,,4. c' ~
    c b
    c a
    g ~  g8[ a b]
    c[ d e]  b[ c d]
    e[ f g]  g[ a b]
    c[ d e]  b[ c d]
    \change Staff = treble
    \stemDown
    e[ f g]  g[ a b]
    c4 f,8 g4
    \change Staff = bass
    \stemNeutral
    g,8

    c,4. ~ c8[ g e] | c4. c' ~
    c4. b
    c f,
    g ~  g8[ a b]
    c[ d e]  fs[ g a]
    b,[ b' a]  gs[ a fs]
    gs[ fs e]  d[ c b]
    a[ a' g!]  fs[ g e]
    fs[ e d]  c[ b a]
    g[ g' fs]  e[ ds e]
    fs,[ fs' e]  ds[ cs ds]
    e,[ e' d!]  c![ b a]
    b4. ~  b8[ cs ds]
    e[ fs g]  c,![ d! e]
    fs[ g a]  d,[ e fs]
    g[ a b]  e,[ fs g]
    a[ b c!]  fs,[ g a]
    b[ cs ds]  ds[\prall cs ds]
    e[ e, fs]  g[ a b]
    cs[ ds e]  e[\prall ds e]
    fs[ fs, g]  a[ b cs]
    ds[ e fs]  fs[\prall e fs]
    g[ a, b]  cs[ ds e]
    fs[ g, a]  b[ cs ds]
    e4 a,8 b4 b,8
    e[ fs g]  g[ a bf]
    cs,4. r8 r a
    d[ f a] d4 c,!8
    b4. r8 r g
    c[ e g] c4 b,8
    a4. a' ~
    a gs
    a f
    e  e,8[ fs gs]
    a[ b c]  gs[ a b]
    c[ d e]  e[ fs gs]
    a[ b c]  gs[ a b]
    c[ d e]  e[ fs gs]
    a4 d,8 e4 e,8

    a,4. ~ a4 \bar "|."
}
\score {
  \context GrandStaff <<
    \context Staff = treble<< { \voiceone \returnone } >>
    \context Staff = "bass" << { \voicetwo \returntwo } >>
  >>
  \layout{
%    line-width = 18.0 \cm
  }
  \midi { }
}
