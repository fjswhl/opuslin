\version "2.26.0"
\language "italiano"

\header {
  title = "Suite VII in E minor · Allemande"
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

% Allemande
global =  {
  \time 4/4 \key mi \minor \partial 8
}

sop =  \relative do'' {
  \global
  \voiceOne
  sol8
  sol2 r8 si8[ mi,8. fad16]
  sol2 fad ~
  fad4 mi ~ mi8 fad16 dod re4 ~
  re8 mi do4 si16 si[( do re)] mi8 fad
  sol4. la8 si2 ~
  si4 la sol2
  fad4 sol8. la16 r8 mi'[ si8. dod16]
  re8 mi16 re dod8. dod16 re2 ~
  re4. do8 si2 ~
  \barNumberCheck #10
  si4 la sol2
  fad4 ~ fad8 sold32 la si16 r8 dod ~ dod la ~
  la la sol!4 fad2
  mi re8 la' lad8. lad16
  si2 r8 fad'[ dod8. mi16]
  re8 re[ sol,8. la16] si4 la
  sol2 sol4. \bar ":|:"
  % Second part
  \barNumberCheck #16
  si8
  <<
    {
      <si sol>4 ~ si16 si_([ la sol)] la4~ \once\shiftOn la8 la ~
      la si16 do sold8. sold16 la4. sol8
    }
    \\
    {
      s4 s2 \once\stemUp re'4
      la s2.
    }
  >>
  fad2 ~ fad16 fad mi8 fa4 ~
  fa8. fa16 mi4 re ~ re
  mi2 fad4 sol
  la ~ la16 si la si do8. do16 si8. sol'16
  dod,8. dod16 re8 mi fa2 ~
  fa4 ~ fa8 mi16 mi <dod mi>4 ~ mi8 re ~
  re4 <la do> si2 ~
  si4 la la ~ la8 sold
  la8 ~ la32[ la_( si do?)] re8. do16 si8 s mi,8. re16
  do4 r16 la'8 si32 do red,8 si' ~ si32 si dod re? mi8
  s sol, la16[ si32 la] sol8 ~ sol sol fad4
  mi2 mi4.\fermata s8
  \bar ":|"
}

alt =  \relative do' {
  \global
  \voiceTwo
  s8
  <si mi>2 s
  r8 mi8[ si8. dod16] red2
  r8 si4. s4 si ~
  si8. si16 si8 la s2
  si2 r8 mi[ si8. dod16]
  re8 dod fad4 ~ fad8 fad mi4
  re do! si'2
  s2 r8 si8[ fad8. sol16]
  \barNumberCheck #9
  <<
    {
      \once\stemDown la4 la s2
      s2 la,8\rest mi'_[ si8. dod16]
    }
    \\
    {
      r8 re4. sol2
      fad2~ \stemUp\once\shiftOn fad8 mi^~ mi4 \stemNeutral
    }
  >>
  dod4 s mid ~ mid16 fad8. ~
  fad8 fad fad mi re2
  re4 dod re mi
  \barNumberCheck #14
  r8 fad[ re8. mi16] fad2
  <<
    { s2 \once\shiftOn r16 fad sol8 \once\shiftOn sol8. fad16 }
    \\
    { fad4 re ~ re2 }
  >>
  s2 <si re>4.
  % Second part
  s8
  re2 r8 re4.
  \once\shiftOn re4 re r mi
  r8 re8[ \gomg \stemNeutral fad,8. la16] \gomd \stemDown si8. dod16 ~ dod dod re8 ~
  re8. re16 re8 dod re4 si ~
  si16 si la16. sol32 do4 do8 re16 do si8 do16 re
  re4 ~ re la'8. la16 sol4
  la2 la4 r16 la si do
  \Up \shiftOn sib4 ~ sib16 sib8. la4 ~ la16 la8. ~
  la16 sold la si s4 s4. mi,8
  do mi ~ mi4 mi ~ \autoBeamOff mi8. re16
  \autoBeamOn \Down dod8 s8 r16 re8. re8 ~ re32[ si^( do re)] s4
  do8 \gomg \stemNeutral la \gomd \stemDown s4 red s
  r8 mi ~ mi8. mi16 ~ mi8 mi mi8. red16
  s2
}

ten =  \relative do {
  \global
  \voiceOne
  s8
  mi1
  mi2 r8 si'8[ fad8. la16]
  sol4 ~ sol8 la16 mi fad2
  mi4 ~ mi8. fad16 sol4 sol8 la
  s1*2
  s2 si~
  si8[ si~] si[ lad] si2
  s1*2
  lad8 fad si4 ~ si la8. si16
  dod2 s
  r16 mi,16 fad sol la8 sol fad4 dod'
  re2 dod
  si s
  sol4 re8 sol s2
  sol s
  r4 si r8 la4.
  s1
  r4 la8. sol16 fad8. re16 sol4 ~
  sol16 sol fad16. mi32 la4 la si
  r8 re,8 la'4 re re
  la2 r16 la si do re4
  \gomd
  \Down r16 re mi fa sol4 ~ sol16 sol fa mi fa8. re16
  mi4 ~ mi8 mi ~ mi mi re mi16 si
  do4 ~ do do ~ do16 si8.
  \gomg
  \Up la8 s8 s4 s r8 si
  mi,4 <mi la> <fad la> sol
  s2 r4 si
  mi, si8. mi16 <sold si>4.\fermata s8
}

bas =  \relative do, {
  \global
  \voiceTwo
  s8
  r2 mi ~
  mi si' ~
  si si4 ~ si8 do16 la
  sold4 la mi2
  r16 si'[( do re]) mi8 fad sol2
  fad4. fad8 si4 dod8. si32 dod
  r8 si,8[ mi8. fad16] sol2
  fad2 si,
  fad sol8 sol'[si,8. dod16]
  red8 mi fad mi16. red32 mi2
  mi4 re dod2 ~
  dod r8 \stemNeutral re[ fad,8. sol16]
  \stemDown la2 re4 dod
  si2 lad si re4 \stemNeutral re, \stemDown
  r8 sol4. ~ sol
  % Second part
  r8
  r sol4. fad2
  si dod
  re sol,
  la si4 ~ si8. sol16
  do4 ~ do16 do si16. la32 re4 sol,
  fad2 fad4 sol8 sol'
  sol4 fa8 mi re2
  \stemNeutral sol la
  la, sold
  la4 ~ la16 la sol16. fa32 mi8 re mi4
  \stemDown fad2 sold
  la4 do si2
  \stemNeutral la \stemDown si
  r8 mi,4. ~ mi_\fermata s8
}

md =  { \simultaneous { \alt \sop } }
mg =  { \simultaneous { \bas \ten } }

\score {
  \new PianoStaff <<
    \context Staff = "md" { \md }
    \context Staff = "mg" { \clef bass \mg }
  >>
  \header { piece = "Allemande" }
  \layout { }

  \midi {
    \tempo 4 = 60
  }
}
