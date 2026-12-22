\version "2.26.0"

\header {
  title = "18 Études de genre, Op. 109 — No. 18. La fileuse"
  composer = "Friedrich Burgmüller (1806-1874)"
  tagline = ##f
}

sxt = #(define-music-function (music) (ly:music?)
  #{ \omit TupletNumber \omit TupletBracket \tuplet 6/4 { #music } #})

right = {
  \clef treble
  \key d \major
  \time 4/4
  \tempo "Allegro moderato" 4 = 112

  % Section A — Page 34 (p38), Systems 1-4a (pickup + mm. 1-8)
  \repeat volta 2 {
    % Page 34 (p38), System 1 (pickup + mm. 1-2)
    \partial 4 fis'8.-2(\pp g'16-3 | % m. 0
    \sxt { a'16-1\marcato_\markup { \italic leggieriss. } d''-2 fis''-4 g''-5 fis'' d'' }
    \sxt { a'16\marcato d'' fis'' g'' fis'' d'' }
    \sxt { a'16\marcato d'' g'' a'' g'' d'' }
    \sxt { a'16\marcato d'' g'' a'' g'' d'' } | % m. 1

    \sxt { a'16\marcato e'' g'' a'' g'' e'' }
    \sxt { a'16\marcato e'' a'' b'' a'' g'' }
    \sxt { g''16-3\> a''-1 b'' c''' d'''-4 e'''-1 }
    \ottava #1 \sxt { e'''16 fis''' g'''-1 gis'''-2 b''' a''' } | % m. 2

    % Page 34 (p38), System 2 (mm. 3-4)
    \sxt { g'''16-2\mf\> a'''-4 g'''-3 fis'''-2 g'''-4 fis''' }
    \sxt { e'''16-2 fis'''-4 e''' d''' e''' d''' }
    \ottava #0 \sxt { c'''16 d''' c''' b'' c''' b'' }
    \sxt { a''16 b'' a'' g'' a'' g''\! } | % m. 3

    \sxt { fis''16 g'' fis'' e'' fis'' e'' }
    \sxt { d''16 e'' d'' cis'' d'' cis'' }
    \sxt { b'16 cis'' b' a' b'-4 a' }
    \sxt { gis'16-2^\markup { \italic espress. } a'-3 b'-4 cis''-5 a'-3 gis'-2 } | % m. 4

    % Page 34 (p38), System 3 (mm. 5-6)
    \sxt { a'16\marcato^\markup { \italic { a tempo } } d'' fis'' g'' fis'' d'' }
    \sxt { a'16\marcato d'' fis'' g'' fis'' d'' }
    \sxt { a'16\marcato d'' g'' a'' g'' d'' }
    \sxt { a'16\marcato d'' g'' a'' g'' d'' } | % m. 5

    \sxt { a'16\marcato e'' g'' a'' g'' e'' }
    \sxt { a'16\marcato e'' a'' b'' a'' g'' }
    \sxt { g''16-3\< a''-1 b'' c''' d'''-4 e'''-1 }
    \ottava #1 \sxt { e'''16 fis''' g'''-1 gis'''-2 b''' a''' } | % m. 6

    % Page 34 (p38), System 4a (mm. 7-8)
    \sxt { d'''16\f d'''' c'''' b''' a''' g'''-1 }
    \sxt { fis'''16-3 e''' d'''-1 cis'''-3 d''' b'' }
    \ottava #0 \sxt { a'16-1 g''-4 fis'' e'' d''-1 cis''-4 }
    \sxt { b''16 a'' g''-1 fis''-3 g'' e'' } | % m. 7

    \set Timing.measureLength = #(ly:make-moment 3/4)
    \sxt { d''16-1\< fis''-2 a''-4 b''-5 a'' fis'' }
    \sxt { d''16-1 fis''-2 a''-3 \ottava #1 d'''-1 fis''' a''' }
    d''''8-.)\sf\! \ottava #0 r8 | % m. 8
    \set Timing.measureLength = #(ly:make-moment 4/4)
  }

  % Section B — Page 34 (p38), System 4b through Page 35 (p39), System 6
  \repeat volta 2 {
    \set Timing.measureLength = #(ly:make-moment 1/4)
    r4 | % m. 8b
    \set Timing.measureLength = #(ly:make-moment 4/4)

    % Page 34 (p38), System 5 (mm. 9-10)
    \sxt { r16 cis''16( d'' e'' d'' cis'') }
    \sxt { r16 e''16-2( fis'' g'' fis'' e'') }
    \sxt { r16 ais'16( g'') r16 b'16( g'') }
    \sxt { r16 cis''16( g'') r16 d''16( g'') } | % m. 9

    \sxt { r16 d''16( fis'' b'' fis'' d'') }
    \sxt { r16 d''16( fis'' b'' fis'' d'') }
    \sxt { r16 cis''16( e'' b'' e'' cis'') }
    \sxt { r16 cis''16( e'' b'' e'' cis'') } | % m. 10

    % Page 34 (p38), System 6 (mm. 11-12)
    <<
      { g''8\marcato\f s8 a''8\marcato s8 \ottava #1 fis'''8\marcato s8 g'''8\marcato s8 \ottava #0 }
      \\
      { \sxt { s16 b'16-1\< e'' g'' e'' b' }
        \sxt { s16 cis''16-1 g'' a'' g'' cis'' }
        \ottava #1 \sxt { s16 a''16-1 d''' fis''' d''' a'' }
        \sxt { s16 b''16-1 e''' g''' e''' b''\! } \ottava #0 }
    >> | % m. 11

    \ottava #1
    <<
      { a'''8\marcato\sf s8 s4 s4 a'''8\marcato s8 }
      \\
      { \sxt { s16\> d'''16 e''' fis''' e''' d'''\! }
        \sxt { r16 e'''16( fis''' g''' fis''' e''') }
        \sxt { r16 e'''16( fis''' g''' fis''' e''') }
        \sxt { s16 d'''16 e''' fis''' e''' d''' } }
    >> | % m. 12

    % Page 35 (p39), System 1 (mm. 13-14)
    <<
      { a'''8\marcato\ff_\markup { \italic energico } s8 a'''8\marcato s8
        \sxt { s16 s16 s16 a'''8\marcato s16 }
        \sxt { s16 s16 s16 g'''8\marcato s16 } }
      \\
      { \sxt { s16 d'''16 e''' fis''' e''' d''' }
        \sxt { s16 d'''16 e''' fis''' e''' d''' }
        \sxt { r16 d'''16 e''' s16 e''' d''' }
        \sxt { r16 cis'''16 e''' s16 e''' cis''' } }
    >> | % m. 13

    <<
      { \sxt { s16 s16 s16 g'''8\marcato s16 }
        \sxt { s16 s16 s16 b'''8\marcato s16 }
        \sxt { s16 s16 s16 b'''8\marcato s16 }
        \sxt { s16 s16 s16 a'''8\marcato s16 } }
      \\
      { \sxt { r16 b''16 e''' s16 e''' b'' }
        \sxt { r16 d'''16 fis''' s16 fis''' d''' }
        \sxt { r16 e'''16 fis''' s16 fis''' e''' }
        \sxt { r16 e'''16 g'''! s16 fis''' e''' } }
    >> | % m. 14
  }

  \alternative {
    \volta 1 {
      % Page 35 (p39), System 2 (mm. 15-16, 1st ending)
      \sxt { a'''16-2\> d'''' b''' a''' g''' fis'''\! }
      \sxt { eis'''16-3 d''' cis''' b''-3 cis''' a'' }
      \sxt { g''16-1 e'''-4 d''' cis''' b'' a''-4 }
      \ottava #0 \sxt { a''16 g'' fis'' e''-3 fis'' d'' } | % m. 15

      \set Timing.measureLength = #(ly:make-moment 3/4)
      \sxt { d''16\< fis'' a'' b'' a'' fis'' }
      \sxt { d''16-1 fis'' a'' \ottava #1 d'''-1 fis''' a''' }
      d''''8-.\sf\! \ottava #0 r8 | % m. 16
      \set Timing.measureLength = #(ly:make-moment 4/4)
    }

    \volta 2 {
      % Page 35 (p39), System 3 (mm. 17-18, 2nd ending)
      \sxt { d''16\pp_\markup { \italic dolcissimo } fis'' a'' b'' a'' fis'' }
      \sxt { d''16 fis'' a'' b'' a'' fis'' }
      \sxt { d''16-1 a''-2 c''' d''' c''' a'' }
      \sxt { d''16 a'' c''' d''' c''' a'' } | % m. 17

      \sxt { d''16-1\< g''-2 b''-4 \ottava #1 d'''-1 g''' b''' }
      \sxt { d''''16 b''' g'''\! e''''-1\> b''' g''' }
      \ottava #0 \sxt { d''16 g''-2 a''-3 bes''-4 a'' g''\! }
      \sxt { d''16 g'' a'' bes'' a'' g'' } | % m. 18

      % Page 35 (p39), System 4 (mm. 19-20)
      \sxt { d''16\< fis'' a'' \ottava #1 d'''-1 fis''' a''' }
      \sxt { d''''16 a''' fis'''\! d''''\> a''' fis'''\! }
      \ottava #0 \sxt { r16 d''16-2( e'' f''! e'' d'') }
      \sxt { r16 d''16( e'' f'' e'' d'') } | % m. 19

      \sxt { r16 d''16-2( e'' f'' e'' d'') }
      \sxt { r16 g'16-2( a' bes' a' g') }
      \sxt { r16 cis'16-2( d' e' d' cis') }
      \clef bass \sxt { r16 g16-1( a bes a g) } | % m. 20

      % Page 35 (p39), System 5 (mm. 21-22)
      \sxt { r16 fis16-2( g a g fis) }
      \sxt { r16 g16-1( a bes a g) }
      \sxt { r16 fis16-2( g a g fis) }
      \sxt { r16 g16-1( a bes a g) } | % m. 21

      \sxt { r16 fis16-2(_\markup { \italic pesante } g a g fis) }
      \sxt { r16 d16-1( e fis e d) }
      \sxt { r16 d16( bes d' bes d) }
      \sxt { r16 d16( e fis e d) } | % m. 22

      % Page 35 (p39), System 6 (mm. 23-25)
      \sxt { r16 g16-2(\f\< a-1 b c'! cis' }
      \clef treble \sxt { d'16-1 e' fis' g'-1 a' b' }
      \sxt { d''16 e'' fis'' g''-1 a'' b'' }
      \ottava #1 \omit TupletNumber \omit TupletBracket \tuplet 9/8 { d'''32-1 e''' fis''' g'''-1 a''' b''' cis'''' d'''' e'''' } | % m. 23

      fis''''4-.)\ff\! \ottava #0 r4 <fis' a' d'' fis''>4-. r4 | % m. 24
      d'2\marcato r2 \bar "|." | % m. 25
    }
  }
}

left = {
  \clef bass
  \key d \major
  \time 4/4

  % Section A — Page 34 (p38), Systems 1-4a (pickup + mm. 1-8)
  \repeat volta 2 {
    % Page 34 (p38), System 1 (pickup + mm. 1-2)
    \partial 4 r4 | % m. 0
    <d, d>8\sustainOn r8 <fis a d'>8 r8\sustainOff d8\sustainOn r8 <g b e'>8 r8\sustainOff | % m. 1
    d8\sustainOn r8 <a cis' e'>8 r8\sustainOff d8\sustainOn r8 <a cis' e'>8 r8\sustainOff | % m. 2

    % Page 34 (p38), System 2 (mm. 3-4)
    a,8\sustainOn r8 <a cis' g'>8 r8\sustainOff a,8\sustainOn r8 <a cis' g'>8 r8\sustainOff | % m. 3
    d8\sustainOn r8 <a d' fis'>8 r8\sustainOff d8\sustainOn r8 <b d' f'!>8^\markup { \italic rall. } r8\sustainOff | % m. 4

    % Page 34 (p38), System 3 (mm. 5-6)
    <d, d>8\sustainOn r8 <fis a d'>8 r8\sustainOff d8\sustainOn r8 <g b e'>8 r8\sustainOff | % m. 5
    d8\sustainOn r8 <a cis' e'>8 r8\sustainOff d8\sustainOn r8 <a cis' e'>8 r8\sustainOff | % m. 6

    % Page 34 (p38), System 4a (mm. 7-8)
    <a, a>8\sustainOn r8 <a d' fis'>8 r8\sustainOff <a, a>8\sustainOn r8 <a cis' g'>8 r8\sustainOff | % m. 7
    \set Timing.measureLength = #(ly:make-moment 3/4)
    d8\sustainOn r8 <a d' fis'>8 r8 <d, d>8-.\sustainOff r8 | % m. 8
    \set Timing.measureLength = #(ly:make-moment 4/4)
  }

  % Section B — Page 34 (p38), System 4b through Page 35 (p39), System 6
  \repeat volta 2 {
    \set Timing.measureLength = #(ly:make-moment 1/4)
    d'8.-4(\p e'16-3 | % m. 8b
    \set Timing.measureLength = #(ly:make-moment 4/4)

    % Page 34 (p38), System 5 (mm. 9-10)
    fis'4-2) a4-5 cis'8-4(\< d'-3 e'-2 g'-1)\! | % m. 9
    fis'4-2\> d'4-1\! b4-2_\markup { \italic cresc. } a4-3 | % m. 10

    % Page 34 (p38), System 6 (mm. 11-12)
    <g, g>8 r8 <g cis' e'>8 r8 <fis, fis>8 r8 <e b e'>8 r8 | % m. 11
    <<
      { s2 a'4-1 fis'4-2 }
      \\
      { <a,, a,>8\sustainOn r8 d'2.\sustainOff }
    >> | % m. 12

    % Page 35 (p39), System 1 (mm. 13-14)
    <a,, a,>8\sustainOn r8 <a d' e'>8 r8\sustainOff <a,, a,>8\sustainOn r8 <cis' e' g'>8 r8\sustainOff | % m. 13
    <ais,, ais,>8\accent\sustainOn r8 <g e'>4\accent( <b d'>4\sustainOff) <gis d' f'!>4\marcato\sf\> | % m. 14
  }

  \alternative {
    \volta 1 {
      % Page 35 (p39), System 2 (mm. 15-16, 1st ending)
      <a, a>8\sustainOn r8 <a d' gis'>8 r8\sustainOff <a, a>8\sustainOn r8 <a cis' g'>8 r8\sustainOff | % m. 15
      \set Timing.measureLength = #(ly:make-moment 3/4)
      d8\sustainOn r8 <a d' fis'>8 r8 <d, d>8-.\sustainOff r8 | % m. 16
      \set Timing.measureLength = #(ly:make-moment 4/4)
    }

    \volta 2 {
      % Page 35 (p39), System 3 (mm. 17-18, 2nd ending)
      d8\sustainOn r8 <a d' fis'>8 r8\sustainOff d8\sustainOn r8 \clef treble <c'! fis' a'>8 r8\sustainOff \clef bass | % m. 17
      d8\sustainOn r8 \clef treble <b d' g'>8 r8\sustainOff \clef bass d8\sustainOn r8 \clef treble <bes d' g'>8 r8\sustainOff \clef bass | % m. 18

      % Page 35 (p39), System 4 (mm. 19-20)
      d8\sustainOn r8 \clef treble <a d' fis'>8 r8\sustainOff \clef bass d8\sustainOn r8 <gis b d' f'!>8 r8\sustainOff | % m. 19
      d8\sustainOn r8 <ais cis' e'>8-. r8 <g bes>8-. r8 <cis! e>4\sf\>(~ | % m. 20

      % Page 35 (p39), System 5 (mm. 21-22)
      cis8-.)\! r8 <cis e>4\sf\>(~ cis8-.)\! r8 <cis e>4\sf\>(~ | % m. 21
      cis4\sustainOn\!) bes,4-2\accent g,4\accent a,4\accent\sustainOff | % m. 22

      % Page 35 (p39), System 6 (mm. 23-25)
      <a, a>4\sustainOn <a,, a,>2\marcato <a,, a,>4\marcato-.\sustainOff | % m. 23
      <d,, d,>4-. r4 <a d' fis'>4-. r4 | % m. 24
      <<
        { <d fis a>2 }
        \\
        { <d,, a,, d,>2\marcato }
      >> r2 \bar "|." | % m. 25
    }
  }
}

music = \new PianoStaff <<
  \new Staff = "right" \right
  \new Staff = "left" \left
>>

#(set-global-staff-size 17)

\paper {
  page-count = 2
}

\score {
  \music
  \layout { }
}

\score {
  \unfoldRepeats { \music }
  \midi {
    \tempo 4 = 112
  }
}
