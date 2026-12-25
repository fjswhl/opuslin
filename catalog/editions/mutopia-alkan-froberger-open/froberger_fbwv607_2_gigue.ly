\version "2.26.0"
\language "italiano"

\header {
  title = "Suite VII in E minor · Gigue"
  subtitle = "(first suite from second book of music edited in 1656)"
  composer = "Johann Jakob Froberger (1616 -- 1667)"
  date = "1656"
  mutopiacomposer = "FrobergerJJ"
  mutopiainstrument = "Harpsichord"
  source = "Schott"
  style = "Baroque"
  license = "CC0-1.0"
  maintainer = "Alexandre Benéteau"
  footer = "Mutopia-2013/02/21-353"
  tagline = ##f
}

% General macros
Up = { \stemUp \tieUp }
Down = { \stemDown \tieDown }
gomd = { \change Staff = md }
gomg = { \change Staff = mg }

global =  {
  \time 4/4 \key mi \minor
}

% Gigue
sop =  \relative do' {
  \global
  \voiceOne
  r8 mi sol fad16 mi si'4 mi,8 la
  sol4 fad sol re8. mi16
  re4 do8. re16 si4 la
  si la8. re16 r8 mi sol fad16 mi
  fad4 ~ fad8 re16 sol mi8 fad16 sol la8 ~ la32_([ sol fad mi])
  r8 si'8 re do16 si do4 si
  si4. la8 la si16 la sol8. fad32 sol fad2 si
  \bar ":|:"
  % Second part
  fad8 sol16 mi red4 mi8 fad16 re dod8 re16 mi
  red4 mi8 fa?16 re do2
  do8. si16 la4 si ~ si8. si16
  dod4. la'16 red, mi4 fad
  r8 si16 fad sol4 r8 la16 mi fad4
  r r8 sol16 si, dod8. re16 re8 mi16 dod
  \barNumberCheck #15
  <fad, la re>4 r8 re''16 la si2 % FIXME : chord accros the two staves (fad la on left and re on right)
  si4. la8 fad sol16 mi mi8. red16
  <sold, si mi>4 ~ <sold si mi>8. <la red>16 <si mi>2\fermata
  \bar ":|"
}

alt =  \relative do' {
  \global
  \voiceTwo
  s1
  s4 mi8. red16 mi4 si8. do16
  do8. si16 si8 la la sol sol8. fad16
  sol8 s s4 re' dod
  re8. \gomg \stemNeutral la16 \gomd \stemDown s2.
  re4 s r8 mi sol8. red16
  mi2 red4 mi
  red2 <red fad>
  % Second part
  s1
  s4 si si la
  la8 s s2.
  s1
  s4 r8 mi'16 si dod4 r8 re16 la
  si2 la4 s4
  s2 r4 r8 mi'16 si
  do4 ~ do8. dod16 si4 s
  s1
}

ten =  \relative do' {
  \global
  \voiceOne
  s1*4
  s4 si4 ~ si la ~
  la << si \\ sold >> la s
  r8 mi sol fad16 mi fad4 sol8 la
  si4 fad8. si16 ~ si2
  % Second part
  r4 \stemNeutral si8 do16 la sold4 la8. sol16
  \Up fad4 s4 r16 mi16_( fad sol) la8. mi16
  fad8. sol16 sol8. fad16 sol4 re8 sol
  \barNumberCheck #12
  la2 sol4 la8. fad16 ~
  <fad si>4 ~ si la s
  r8 re, sol4 sol8. fad16 << sol4 \\ mi >>
  re2 re4 mi
  mi4 ~ mi8. la16 la8. sol16 <fad la>4
  mi si8 mi16 fad sold2\fermata
}

bas =  \relative do' {
  \global
  \voiceTwo
  r2 r8 si do si16 la
  si8 mi,16 mi' s4 r8 mi, sol fad16 mi
  fad8 re16 sol mi8 fad sol8. si,16 do8 la16 re
  \stemUp sol,8 re'16 sol^~ \stemDown sol8 sol16 fad mi2
  re4~ re8 si do2
  si la4 si
  do2 si
  r8 si4. ~ si2
  % Second part
  s1
  si8 do16 la sold4 la2
  r8 re ~ re4 r8 sol,4.
  sol'4 fad sol8. mi16 ~ mi8. red16 ~
  red4 mi la, re
  sol,2 la
  r8 re,8 fad4 sol sold
  la2 red8. mi16 si4
  r8 mi,4. ~ mi2_\fermata
}

md =  { \simultaneous { \alt \sop } }
mg =  {
  \mergeDifferentlyDottedOn
  \simultaneous { \bas \ten }
}

\score {
  \context PianoStaff <<
    \context Staff = "md" { \md }
    \context Staff = "mg" { \clef bass \mg }
  >>
  \header { piece = "Gigue" }
  \layout { }

  \midi {
    \tempo 4 = 69
  }
}
