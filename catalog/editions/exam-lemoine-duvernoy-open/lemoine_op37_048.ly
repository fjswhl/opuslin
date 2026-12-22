\version "2.26.0"

\header {
  title = "Études enfantines, Op. 37 — No. 48"
  composer = "Henry Lemoine (1786-1854)"
  tagline = ##f
}

rh = {
  \clef treble
  \key d \major
  \time 2/4
  \tempo "Allegretto, quasi Allegro" 4 = 104

  \repeat segno 2 {
    % Section A (mm. 1-32)
    \scaleDurations 2/3 {
      a''16[\mf_\markup { \italic "legato" } b'' a''] gis''[ a'' b''] a''[ b'' a''] gis''[ a'' b''] | % m.1
      a''16[ b'' a''] fis''[\< d'' fis''] a''[ b'' a''] fis''[ d'' fis''] | % m.2
      a''16[\mf b'' a''] gis''[ a'' b''] a''[ b'' a''] gis''[ a'' b''] | % m.3
      a''16[ b'' a''] fis''[\< d'' fis''] a''[ b'' a''] fis''[ d'' fis''] | % m.4

      a''16[\mf b'' a''] gis''[ a'' b''] a''[ b'' a''] gis''[ a'' b''] | % m.5
      a''16[ b'' a''] g''![\< e'' g''] a''[ b'' a''] g''[ e'' g''] | % m.6
      a''16[\!_\markup { \italic "cresc." } b'' a''] gis''[ a'' b''] a''[ b'' a''] gis''[ a'' b''] | % m.7
      a''16[ b'' a''] g''![ e'' g''] a''[ b'' a''] g''[ e'' g''] | % m.8

      a''16[\f b'' a''] fis''[ d'' fis''] a''[ b'' a''] fis''[ d'' fis''] | % m.9
      a''16[ b'' a''] fis''[ d'' fis''] a''[ b'' a''] fis''[ d'' fis''] | % m.10
      e''16[ fis'' e''] cis''[ a' cis''] e''[ fis'' e''] cis''[ a' cis''] | % m.11
      e''16[ fis'' e''] cis''[ a' cis''] e''[ fis'' e''] cis''[ a' cis''] | % m.12

      e''16[ fis'' e''] d''[ b' d''] e''[ fis'' e''] d''[ b' d''] | % m.13
      e''16[ fis'' e''] d''[ b' d''] e''[ fis'' e''] d''[ b' d''] | % m.14
      e''16[( fis'' e''] d''[ e'' d''] cis''[ d'' cis''] b'[ cis'' b'] | % m.15
    }
    a'8-.) \scaleDurations 2/3 { gis'16[(\< a' b'] cis''[ d'' e''] fis''[ g''! gis'']) } | % m.16

    \scaleDurations 2/3 {
      a''16[\p b'' a''] gis''[ a'' b''] a''[ b'' a''] gis''[ a'' b''] | % m.17
      a''16[ b'' a''] fis''[ d'' fis''] a''[ b'' a''] fis''[ d'' fis''] | % m.18
      a''16[ b'' a''] gis''[ a'' b''] a''[ b'' a''] gis''[ a'' b''] | % m.19
      a''16[ b'' a''] fis''[ d'' fis''] a''[ b'' a''] fis''[ d'' fis''] | % m.20

      a''16[ b'' a''] gis''[ a'' b''] a''[ b'' a''] gis''[ a'' b''] | % m.21
      a''16[ b'' a''] g''![ e'' g''] a''[ b'' a''] g''[ e'' g''] | % m.22
      a''16[_\markup { \italic "cresc." } b'' a''] gis''[ a'' b''] a''[ b'' a''] gis''[ a'' b''] | % m.23
      a''16[ b'' a''] g''![ e'' g''] a''[ b'' a''] g''[ e'' g''] | % m.24

      a''16[\f b'' a''] fis''[ d'' fis''] a''[ b'' a''] fis''[ d'' fis''] | % m.25
      a''16[ b'' a''] fis''[ d'' fis''] a''[ b'' a''] fis''[ d'' fis''] | % m.26
      e''16[ fis'' e''] d''[ b' d''] e''[ fis'' e''] d''[ b' d''] | % m.27
      e''16[ fis'' e''] d''[ b' d''] e''[ fis'' e''] d''[ b' d''] | % m.28

      fis''16[ g'' fis''] d''[ a' d''] fis''[ g'' fis''] d''[ a' d''] | % m.29
      fis''16[ g'' fis''] d''[ a' d''] e''[ fis'' e''] cis''[ a' cis''] | % m.30
      d''16[( cis'' d''] e''[ fis'' g''] gis''[ a'' ais''] b''[ c'''! cis'''] | % m.31
    }
    d'''8-.) r8 <d' fis' d''>8-.\ff r8\fermata | % m.32

    \volta 2 \fine

    \volta 1 {
      % Section B (mm. 33-54)
      \voiceOne
      <b' d''>8-.\f r8 <b' d''>4\marcato | % m.33
      \scaleDurations 2/3 {
        r16 cis''16[( d''] e''[ fis'' gis''] a''[ gis'' fis''] e''[ d'' cis''] | % m.34
      }
      \oneVoice
      <b' d''>8-.) r8 <b' d''>4\marcato | % m.35

      \scaleDurations 2/3 {
        r16 gis'16[( a'] b'[ cis'' d''] e''[ fis'' gis''] a''[ b'' ais''] | % m.36
      }
      \voiceOne
      b''8-.)\p r8 <b'' d'''>4\marcato | % m.37
      \scaleDurations 2/3 {
        r16 cis'''16[( d'''] e'''[ fis''' gis'''] a'''[ gis''' fis'''] e'''[ d''' cis'''] | % m.38
      }
      \oneVoice

      <b'' d'''>8-.) r8 <b'' d'''>4\marcato | % m.39
      \scaleDurations 2/3 {
        r16 gis''16[( a''] b''[ cis''' d'''] e'''[ fis''' e'''] d'''[ cis''' b'')] | % m.40
        a''16[_\markup { \italic "cresc." }( cis''' b''] a''[ gis'' fis''] e''[ fis'' e''] d''[ cis'' b')] | % m.41

        a'16[( cis'' b'] a'[ gis' fis'] e'[ fis' e'] d'[ cis' b] | % m.42
      }
      a8-.) r8 r4 | % m.43
      R2 | % m.44
      r8 \scaleDurations 2/3 { a'16[\p(\< gis' a'] b'[ a' b'] cis''[ b' cis''] } | % m.45

      \scaleDurations 2/3 {
        d''16[ cis'' d''] e''[ d'' e''] fis''[ e'' fis''] gis''[ fis'' gis''] | % m.46
      }
      a''8-.)\! r8 r4 | % m.47
      R2 | % m.48
      r8 \scaleDurations 2/3 { a'16[\p( gis' a'] b'[ a' b'] cis''[ b' cis''] } | % m.49

      \scaleDurations 2/3 {
        d''16[ cis'' d''] e''[ d'' e''] fis''[ e'' fis''] gis''[ fis'' gis''] | % m.50
      }
      a''8-.) r8 r4 | % m.51
      r8 \scaleDurations 2/3 { gis''16[\p( a'' b''] a''[ b'' a''] gis''[ a'' b''] } | % m.52
      a''8-.)_\markup { \italic "rallent." } r8 r8 \scaleDurations 2/3 { gis'16[( a' b'] } | % m.53
      a'8-.) r8 r8 \scaleDurations 2/3 { gis''16[( a'' b'')] } | % m.54
    }
  }
}

lh = {
  \clef bass
  \key d \major
  \time 2/4

  \repeat segno 2 {
    % Section A (mm. 1-32)
    d8-. r8 a4->( | % m.1
    <d' fis'>8-.) r8 r4 | % m.2
    d8-. r8 a4->( | % m.3
    <d' fis'>8-.) r8 r4 | % m.4

    a,8-. r8 a4->( | % m.5
    <e' g'>8-.) r8 r4 | % m.6
    a,8-. r8 a4->( | % m.7
    <e' g'>8-.) r8 r4 | % m.8

    d8-. r8 <a d' fis'>4\marcato~ | % m.9
    <a d' fis'>4 <a d' fis'>8-. r8 | % m.10
    cis8-. r8 <a cis' e'>4\marcato~ | % m.11
    <a cis' e'>4 <a cis' e'>8-. r8 | % m.12

    e,8-. r8 <e gis b d'>4\f~ | % m.13
    <e gis b d'>4 <e gis b d'>4 | % m.14
    <a cis'>2~ | % m.15
    <a cis'>8-. r8 r4 | % m.16

    d8-. r8 a4->( | % m.17
    <d' fis'>8-.) r8 r4 | % m.18
    d8-. r8 a4->( | % m.19
    <d' fis'>8-.) r8 r4 | % m.20

    a,8-. r8 a4->( | % m.21
    <e' g'>8-.) r8 r4 | % m.22
    a,8-. r8 a4->( | % m.23
    <e' g'>8-.) r8 r4 | % m.24

    d8-. r8 <a d' fis'>4\marcato~ | % m.25
    <a d' fis'>4 <a d' fis'>8-. r8 | % m.26
    g,8-. r8 <g b e'>4\marcato~ | % m.27
    <g b e'>4 <g b e'>8-. r8 | % m.28

    a,8-. r8 <a d' fis'>4\marcato~ | % m.29
    <a d' fis'>4 <a cis' e'>4->~ | % m.30
    <a cis' e'>8-. r8 \clef treble <a' e''>4( | % m.31
    <d'' fis''>8-.) r8 \clef bass <d a>8-. r8\fermata | % m.32

    \volta 2 \fine

    \volta 1 {
      % Section B (mm. 33-54)
      \scaleDurations 2/3 {
        b,16[( d e] fis[ g ais] b[ d' e']
        \change Staff = "rh" \voiceTwo fis'[ g' ais'] | % m.33
      }
      b'8-.) r8 r4 \change Staff = "lh" \oneVoice | % m.34
      \scaleDurations 2/3 {
        e,16[( gis, a,] b,[ cis d] e[ gis a] b[ cis' d'] | % m.35
      }

      e'8-.) r8 r4 | % m.36
      \scaleDurations 2/3 {
        b,16[( d e] fis[ g ais] b[ d' e']
        \change Staff = "rh" \voiceTwo fis'[ g' ais'] | % m.37
      }
      b'8-.) r8 r4 \change Staff = "lh" \oneVoice | % m.38

      \scaleDurations 2/3 {
        e16[( gis a] b[ cis' d'] \clef treble e'[ gis' a'] b'[ cis'' d''] | % m.39
      }
      e''8-.) r8 <e' gis' d''>4( | % m.40
      <a' cis''>8-.) r8 \clef bass <e gis d'>4->( | % m.41

      <a cis'>8-.) r8 <e, gis, d>4( | % m.42
      <a, cis>8-.) \scaleDurations 2/3 { a,16[\f( gis, a,] b,[ a, b,] cis[ b, cis] } | % m.43
      \scaleDurations 2/3 {
        d16[ cis d] e[ d e] fis[ e fis] gis[ fis gis] | % m.44
      }
      a8-.) r8 r4 | % m.45

      R2 \clef treble | % m.46
      r8 \scaleDurations 2/3 { a16[\p(\< gis a] b[ a b] cis'[ b cis'] } | % m.47
      \scaleDurations 2/3 {
        d'16[ cis' d'] e'[ d' e'] fis'[ e' fis'] gis'[ fis' gis'] | % m.48
      }
      a'8-.)\! r8 r4 | % m.49

      R2 | % m.50
      r8 \scaleDurations 2/3 { gis''16[\pp( a'' b''] a''[ b'' a''] gis''[ a'' b''] } | % m.51
      a''8-.) r8 r4 \clef bass | % m.52
      r8 \scaleDurations 2/3 { gis16[\p( a b] } a8-.) r8 | % m.53
      r8 \clef treble \scaleDurations 2/3 { gis'16[( a' b'] } a'8-.) r8 \clef bass | % m.54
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
    \tempo 4 = 104
  }
}
