\version "2.26.0"

\header {
  title = "Études enfantines, Op. 37 — No. 46"
  composer = "Henry Lemoine (1786-1854)"
  tagline = ##f
}

rh = {
  \clef treble
  \key fis \major
  \time 2/2
  \tempo "Moderato" 2 = 56

  \repeat segno 2 {
    % Section A (mm. 1-8)
    fis''16\mf( cis''' dis''' cis''' ais'' cis''' dis''' cis'''
      fis'' cis''' dis''' cis''' ais'' cis''' dis''' cis''' | % m.1
    gis''16 cis''' dis''' cis''' b'' cis''' dis''' cis'''
      gis'' cis''' dis''' cis''' b'' cis''' dis''' cis''') | % m.2

    ais''16( cis''' dis''' cis''' fis'' cis''' dis''' cis'''
      ais'' cis''' dis''' cis''' fis'' cis''' dis''' cis''' | % m.3
    gis''16 cis''' dis''' cis''' eis'' cis''' dis''' cis'''
      gis'' cis''' dis''' cis''' eis'' cis''' dis''' cis''' | % m.4
    fis''16 cis''' dis''' cis''' ais'' cis''' dis''' cis'''
      fis'' cis''' dis''' cis''' ais'' cis''' dis''' cis''') | % m.5

    gis''16( cis''' dis''' cis''' b'' cis''' dis''' cis'''
      gis'' cis''' dis''' cis''' b'' cis''' dis''' cis''' | % m.6
    ais''16 cis''' dis''' cis''' fis'' cis''' dis''' cis'''
      gis'' cis''' dis''' cis''' eis'' cis''' dis''' cis''' | % m.7
    fis''16 cis''' dis''' cis''' ais'' cis''' dis''' cis''' fis''2) | % m.8

    \volta 2 \fine

    \volta 1 {
      % Section B (mm. 9-16)
      gis''16\f( ais'' gis'' fis'' eis'' fis'' eis'' dis''
        cis'' dis'' eis'' fis'' gis'' eis'' dis'' cis'') | % m.9
      fis''16( gis'' fis'' eis'' dis'' eis'' dis'' cis''
        bis' cis'' dis'' eis'' fis'' dis'' cis'' bis') | % m.10
      gis''16\mf( ais'' gis'' fis'' eis'' fis'' eis'' dis''
        cis'' dis'' eis'' fis'' gis'' eis'' dis'' cis'') | % m.11

      fis''16( dis'' cis'' bis' fis'' dis'' cis'' bis'
        cis''16)\(\< gis' ais' bis' cis'' dis'' eis'' fis'' | % m.12
      gis''16\f ais'' gis'' fis'' eis'' fis'' eis'' dis''
        cis'' dis'' eis'' fis'' gis'' eis'' dis'' cis''\) | % m.13
      fis''16( gis'' fis'' eis'' dis'' eis'' dis'' cis''
        bis' cis'' dis'' eis'' fis'' dis'' cis'' bis') | % m.14

      gis''16( ais'' gis'' fis'' eis'' fis'' eis'' dis''
        cis'' dis'' eis'' fis'' gis'' eis'' dis'' cis'') | % m.15
      fis''16( dis'' cis'' bis' fis'' dis'' cis'' bis'
        cis''16)\(\> dis'' eis'' fis'' gis'' ais'' b''! gis''\)\! | % m.16
    }
  }
}

lh = {
  \clef bass
  \key fis \major
  \time 2/2

  \repeat segno 2 {
    % Section A (mm. 1-8)
    <fis ais cis'>2 <fis ais cis'>4 <fis ais cis'>4 | % m.1
    <eis b cis'>2 <eis b cis'>4 <eis b cis'>4 | % m.2

    <fis ais cis'>2 <fis ais cis'>4 <fis ais cis'>4 | % m.3
    <cis gis b>2 <cis gis b>4 <cis gis b>4 | % m.4
    << { ais4 cis' ais cis' } \\ { fis1 } >> | % m.5

    << { b4 cis' b cis' } \\ { eis1 } >> | % m.6
    << { ais4 cis' gis b } \\ { fis2 cis2 } >> | % m.7
    << { ais4 cis' } \\ { fis2 } >> <fis ais>2 | % m.8

    \volta 2 \fine

    \volta 1 {
      % Section B (mm. 9-16)
      <cis' eis'>4 gis4 <cis' eis'>4 gis4 | % m.9
      <dis' fis'>4 gis4 <dis' fis'>4 gis4 | % m.10
      <cis' eis'>4 gis4 <cis' eis'>4 gis4 | % m.11

      <dis' fis'>4 gis4 <cis' eis'>2 | % m.12
      cis4-. <gis cis' eis'>2\sf <gis cis' eis'>4 | % m.13
      bis,4-. <gis dis' fis'>2\sf <gis dis' fis'>4 | % m.14

      cis4-. <gis cis' eis'>2\sf <gis cis' eis'>4 | % m.15
      gis,4-. <gis dis' fis'>4( <cis' eis'>2) | % m.16
    }
  }
}

music = \new PianoStaff <<
  \new Staff = "rh" \rh
  \new Staff = "lh" \lh
>>

\score {
  \music
  \layout {}
}

\score {
  \unfoldRepeats \music
  \midi {
    \tempo 2 = 56
  }
}
