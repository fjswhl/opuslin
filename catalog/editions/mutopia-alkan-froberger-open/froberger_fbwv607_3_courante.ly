\version "2.26.0"
\language "italiano"

\header {
  title = "Suite VII in E minor · Courante"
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

% Courante
global =  {
  \time 6/4 \key mi \minor \partial 4
}

sop =  \relative do'' {
  \global
  \voiceOne
  r8 sol8
  sol4. la8[ sol fad] mi4 si'4. si8
  <sol si>2. mi'4 mi4. red8
  mi4 si4. re8 ~ re4 do4. si8
  la4. la8 si[ dod] re2 ~ re8 dod
  dod2 ~ dod16 dod si lad? si4 si4. lad8
  si2. si2
  \bar ":|:"
  % Second part
  r8 fad8
  fad4. fad8 sol4 la <sold si> <la do>
  do4. do8[ si la] si4 la2
  sol4. do8~ do[ si~] si si si4. la8
  si4. red8 mi2 do4. do8
  si2 sol fad
  mi2. mi2\fermata s4
  \bar ":|"
}

alt =  \relative do' {
  \global
  \voiceTwo
  s4
  <si mi>4 s2. red2 |
  mi2. sol4 la2
  s4 si ~ si mi,2 ~ mi8 sol
  fad2. fad4 sol2 ~
  sol4 fad2 ~ fad4 mi2
  s2. <red fad>2
  % Second part
  s4
  s2. \shiftOn \stemUp mi8 fad s2
  la2. \stemDown sol4 sol4. fad8
  sol4 ~ sol sol fad mi2
  red4. si'8 ~ si4. si8 si4 la
  <<
    {\shiftOn la2 s1}
    \\
    {red,4. red8 mi2 mi4. red8}
  >>
  s2. <sold, si>2 s4
}

ten =  \relative do {
  \global
  \voiceOne
  r4
  mi2. ~ mi4 fad2
  mi1 s2
  r4 r mi ~ mi la2 ~
  la4 la2 si mi4 ~
  mi16 mi re dod re2 ~ re4 dod2
  si fad4 si2
  % Second part
  r4
  si2  si4 \gomd \stemDown do re mi
  re \gomg \stemUp re,2 ~ re4 re2
  s1 s4 mi4
  fad2 mi ~ mi4 fad
  fad2 sol4. la8 si2
  mi,2 si4 mi2 s4
}

bas =  \relative do {
  \global
  \voiceTwo
  s4
  r mi,2 do'4 si2
  r4 mi,2. fad2
  sold2. la
  re2 dod4 si mi2
  fad1 fad2
  r4 si,2 ~ si
  % Second part
  s4
  r4 si4 mi8 re do4 si la8 si16 do
  fad,2. sol4 re2
  \stemNeutral mi4 mi'2 re4 \stemDown do2
  si sold la
  si1 ~ si2
  r4 mi,2 ~ mi_\fermata s4
}

md =  {
  % merge quarter head of quarter dotted and non-dotted
  % (more readable in this piece....)
  \mergeDifferentlyDottedOn
  \simultaneous { \alt \sop }
}
mg =  { \simultaneous { \bas \ten } }

\score {
  \new PianoStaff <<
    \context Staff = "md" { \md }
    \context Staff = "mg" { \clef bass \mg }
  >>
  \header { piece = "Courante" }
  \layout { }

  \midi {
    \tempo 4 = 80
  }
}
