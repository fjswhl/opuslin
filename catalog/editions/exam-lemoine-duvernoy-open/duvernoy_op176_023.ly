\version "2.26.0"

\header {
  title = "École primaire, Op. 176 — No. 23"
  composer = "Jean-Baptiste Duvernoy (1802-1880)"
  tagline = ##f
}

global = {
  \key c \major
  \time 2/4
  \tempo "Allegretto"
}

rh = {
  \clef treble
  \repeat segno 2 {
    % System 1 (mm. 1-4)
    g''16(\p a'' g'' e'' c'' b' c'' e'') | % m. 1
    g''16( a'' g'' e'' c'' b' c'' e'') | % m. 2
    g''16( a'' g'' f'' d'' cis'' d'' f'') | % m. 3
    g''16( a'' g'' f'' d'' cis'' d'' f'') | % m. 4

    % System 2 (mm. 5-9)
    g''16( a'' g'' e'' c''! b' c'' e'') | % m. 5
    g''16( a'' g'' e'' c''! b' c'' e'') | % m. 6
    fis''16(\< g'' a'' b'' c''' d''' e''' fis''') | % m. 7
    g'''16(\> f'''! e''' d''' c''' b'' a'' g'')\! | % m. 8
    g''16( a'' g'' e'' c'' b' c'' e'') | % m. 9

    % System 3 (mm. 10-14)
    g''16( a'' g'' e'' c'' b' c'' e'') | % m. 10
    g''16( a'' g'' f'' d'' cis'' d'' f'') | % m. 11
    g''16( a'' g'' f'' d'' cis'' d'' f'') | % m. 12
    g''16(\cresc a'' g'' e'' c''! b' c'' e'') | % m. 13
    f''16( g'' f'' d'' cis'' d'' e'' f'') | % m. 14

    % System 4a (mm. 15-16, Fine)
    a''16(\f g'' e'' c''! b' c'' d'' b') | % m. 15
    c''4 r4 | % m. 16
    \volta 2 \fine
    \volta 1 {
      \bar "||"

      % System 4b (mm. 17-19)
      c'''16(\f d''' c''' a'' f'' e'' f'' a'' | % m. 17
      g''16 a'' g'' e'' c''8) r8 | % m. 18
      c''16(\p d'' c'' a' f' e' f' a' | % m. 19

      % System 5 (mm. 20-24, D.C. al Fine)
      g'16 a' g' e' c'8) r8 | % m. 20
      a''16(\f b'' a'' fis'' d'' cis'' d'' fis'') | % m. 21
      g''16( a'' g'' d'' cis'' d'' fis'' g'') | % m. 22
      a''16( b'' a'' fis'' d'' cis'' d'' fis'' | % m. 23
      g''8-.) fis''16(\> g'' fis'' g'' a'' g'')\! | % m. 24
    }
  }
}

lh = {
  \clef bass
  \repeat segno 2 {
    % System 1 (mm. 1-4)
    c8 r8 <e g>8 r8 | % m. 1
    c8 r8 <e g>8 r8 | % m. 2
    g,8 r8 <f g>8 r8 | % m. 3
    g,8 r8 <f g>8 r8 | % m. 4

    % System 2 (mm. 5-9)
    c8 r8 <e g>8 r8 | % m. 5
    c8 r8 <e g>8 r8 | % m. 6
    d8 r8 <a c'>8 r8 | % m. 7
    <g b>8 r8 r4 | % m. 8
    c8 r8 <e g>8 r8 | % m. 9

    % System 3 (mm. 10-14)
    c8 r8 <e g>8 r8 | % m. 10
    g,8 r8 <f g>8 r8 | % m. 11
    g,8 r8 <f g>8 r8 | % m. 12
    c8 r8 <g c'>8 r8 | % m. 13
    f8 r8 <a d'>8 r8 | % m. 14

    % System 4a (mm. 15-16, Fine)
    g8 r8 <d' f'>8 r8 | % m. 15
    <c' e'>4 r4 | % m. 16
    \volta 2 \fine
    \volta 1 {
      \bar "||"

      % System 4b (mm. 17-19)
      c8 r8 <f a>8 r8 | % m. 17
      c8 r8 <e g>8 r8 | % m. 18
      c8 r8 <f a>8 r8 | % m. 19

      % System 5 (mm. 20-24, D.C. al Fine)
      c8 r8 <e g>8 r8 | % m. 20
      d8 r8 <a c'>8 r8 | % m. 21
      d8 r8 <g b>8 r8 | % m. 22
      d8 r8 <a c'>8 r8 | % m. 23
      <g b>4 r4 | % m. 24
    }
  }
}

music = \new PianoStaff <<
  \new Staff = "rh" << \global \rh >>
  \new Staff = "lh" << \global \lh >>
>>

\score {
  \music
  \layout {}
}

\score {
  \unfoldRepeats \music
  \midi {
    \tempo 4 = 88
  }
}
