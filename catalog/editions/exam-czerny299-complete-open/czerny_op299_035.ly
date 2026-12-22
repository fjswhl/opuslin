\version "2.26.0"

\header {
  title = "The School of Velocity, Op. 299 — No. 35"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

\paper {
  max-systems-per-page = 6
}

upper = {
  \clef treble
  \key a \major
  \time 6/8
  \tempo "Allegro vivacissimo." 4. = 108

  \repeat volta 2 {
    e'''16^\markup { \italic "legg." }\p_\markup { \italic "dolce." } e'' cis''' cis'' d''' d''
    e'''16 e'' fis''' fis'' gis''' gis'' | % m.1
    \ottava #1
    a'''16 a'' gis''' gis'' fis''' fis''
    e'''16 e'' fis''' fis'' e''' e'' | % m.2
    d'''16 d'' e''' e'' d''' d''
    cis'''16 cis'' d''' d'' cis''' cis'' | % m.3
    ais''16 ais' b'' b' c'''! c''!
    cis'''16 cis'' d''' d'' dis''' dis'' | % m.4
    e'''16 e'' cis''' cis'' d'''! d''!
    e'''16 e'' fis''' fis'' gis''' gis'' | % m.5
    a'''16_\markup { \italic "cresc." } a'' gis''' gis'' fis''' fis''
    e'''16 e'' b''' b'' cis'''' cis''' | % m.6
    b'''16_\markup { \italic "dim." } b'' gis''' gis'' e''' e''
    a'''16 a'' fis''' fis'' dis''' dis'' | % m.7
    e'''16_\markup { \italic "dolce." } e'' dis''' dis'' cis''' cis''
    b''16 b' cis''' cis'' b'' b' | % m.8
    gis'''16 gis'' a''' a'' ais''' ais''
    b'''16 b'' a'''! a''! fis''' fis'' | % m.9
    e'''16 e'' dis''' dis'' cis''' cis''
    b''16 b'_\markup { \italic "cresc." } cis''' cis'' b'' b' | % m.10
    gis'''16 gis'' a''' a'' ais''' ais''
    b'''16 b'' cis'''' cis''' dis'''' dis''' | % m.11
    e''''16 e''' b''' b'' gis''' gis''
    fis'''16 fis'' gis''' gis'' fis''' fis'' | % m.12
    \ottava #0
    e'''16 e'' b'' b' gis'' gis'
    fis''16 fis' gis'' gis' fis'' fis' | % m.13
    e''16\f b' gis' e' gis' b'
    e''16 gis'' b'' \ottava #1 e''' gis''' b''' | % m.14
    e''''16 b''' gis''' e''' b'' gis'' e''8 \ottava #0 r8 r8 | % m.15
  }

  \repeat volta 2 {
    <b'' d'''!>16\f d''! b' d'' <b'' d'''> d''
    <a'' c'''!>16 c''! b' c'' <a'' c'''> c'' | % m.16
    <gis'' b''>16 b' gis' b' <gis'' b''> b'
    <gis'' b''>16_\markup { \italic "dim." } e'' <fis'' a''> e'' <gis'' b''> e'' | % m.17
    <a'' c'''!>16\p e'' c''! e'' <a'' c'''> e''
    <a'' e'''>16 e'' c'' e'' <a'' c'''> e'' | % m.18
    <gis'' b''>16 e'' dis'' e'' b' gis'
    e'16 gis' b' e'' dis'' e'' | % m.19
    <b'' d'''!>16\f d''! b' d'' <b'' d'''> d''
    <a'' c'''!>16 c''! b' c'' <a'' c'''> c'' | % m.20
    <gis'' b''>16 b' gis' b' <gis'' b''> b'
    <gis'' b''>16 e'' <a'' c'''!> e'' <b'' d'''> e'' | % m.21
    <c'''! e'''>16 e'' c''! e'' <b'' dis'''> e''
    <c''' e'''>16 e'' c'' e'' <a'' c'''> e'' | % m.22
    <gis''! b''>16 e'' dis''' e''' e'' e'''
    e''16_\markup { \italic "dim." } e''' f''! f'''! fis'' fis''' | % m.23
    \bar "||"
    \key c \major
    \ottava #1
    g''16\pp g''' a'' a''' b'' b'''
    c'''16 c'''' b'' b''' a'' a''' | % m.24
    g''16 g''' a'' a''' g'' g'''
    f''16 f''' g'' g''' f'' f''' | % m.25
    e''16 e''' dis'' dis''' e'' e'''
    g''16 g''' fis'' fis''' g'' g''' | % m.26
    \ottava #0
    d''!16_\markup { \italic "cresc." } d'''! cis'' cis''' d'' d'''
    dis''16 dis''' c''' dis''' b'' dis''' | % m.27
    \bar "||"
    \key a \major
    e''16\sf e''' dis'' dis''' d''! d'''!
    cis''16 cis''' bis' bis'' cis'' cis''' | % m.28
    fis''16\sf fis''' eis'' eis''' e''! e'''!
    d''16 d''' cis'' cis''' d'' d''' | % m.29
    a''16 a''' gis'' gis''' g''! g'''!
    fis''16 fis''' e'' e''' dis'' dis''' | % m.30
    e'''16\sf cis''' a'' e'' cis'' a'
    d''!16\sf b' gis'! e' d' b | % m.31
    <a' cis''>16\ff e' cis' e' a' cis''
    e''16 a'' \ottava #1 cis''' e''' a''' e'''' | % m.32
    <gis''' d''''>16 b''' gis''' e''' d''' b''
    \ottava #0
    gis''16 e'' d'' b' <gis' e''> d'' | % m.33
    <a' cis''>16 e' cis' e' a' cis''
    e''16 a'' \ottava #1 cis''' e''' a''' e'''' | % m.34
    <gis''' d''''>16 b''' gis''' e''' d''' b''
    \ottava #0
    gis''16 e'' d'' b' <gis' e''> d'' | % m.35
    <a' cis''>16 e'' a'' cis''' e''' e''
    e'''16 e'' fis''' fis'' gis''' gis'' | % m.36
    a'''16 a'' cis''' cis'' d''' d''
    e'''16 e'' fis''' fis'' gis''' gis'' | % m.37
    a'''16 a'' e''' e'' cis''' cis''
    a''16 a' e'' e' cis'' cis' | % m.38
    \voiceOne a'16 a e' \change Staff = "lower" e cis' cis \change Staff = "upper" \oneVoice
    a8 r8 r8 | % m.39
  }
}

lower = {
  \clef bass
  \key a \major
  \time 6/8

  \repeat volta 2 {
    \clef treble
    << { \voiceOne a'2.~ | % m.1
         a'2. }
       \new Voice { \voiceTwo cis'8( a b cis' d' e' | % m.1
         fis'8 e' d' cis' d' cis') } >> | % m.2
    << { \voiceOne e'4. e'4. } \new Voice { \voiceTwo b8( cis' b a b a) } >> \oneVoice \clef bass | % m.3
    << { \voiceOne g8 gis a! ais b c'! } \new Voice { \voiceTwo e2. } >> \oneVoice \clef treble | % m.4
    << { \voiceOne a'2.~ | % m.5
         a'2. }
       \new Voice { \voiceTwo cis'!8 a b cis' d' e' | % m.5
         fis'8 e' d' cis' d' a } >> \oneVoice \clef bass | % m.6
    << { \voiceOne gis8 b gis fis a fis } \new Voice { \voiceTwo b,2. } >> \oneVoice | % m.7
    \mergeDifferentlyDottedOn
    << { \voiceOne <e gis>4. <dis a>4. } \new Voice { \voiceTwo e8 b b, dis b b, } >> | % m.8
    << { \voiceOne <e gis>4. <dis a>4. } \new Voice { \voiceTwo e8 b b, dis b b, } >> | % m.9
    << { \voiceOne <e gis>4. <dis a>4. } \new Voice { \voiceTwo e8 b b, dis b b, } >> | % m.10
    << { \voiceOne <e gis>4. <fis a>4. } \new Voice { \voiceTwo e8 b b, fis b b, } >> \oneVoice | % m.11
    <e gis>4 r8 \clef treble <b dis' a'>8 <b dis' a'> <b dis' a'> | % m.12
    <e' gis'>8 r8 r8 \clef bass <b, dis a>8 <b, dis a> <b, dis a> | % m.13
    <e gis>8 r8 r8 e'16 b gis e b, gis, | % m.14
    e,16 gis, b, e gis b e'8 r8 r8 | % m.15
  }

  \repeat volta 2 {
    e,16 e e'4~ e'4. | % m.16
    e,16 e e'4~ e'4. | % m.17
    a,,16( a, a8)-! r8 c,!16( c! c'!8)-! r8 | % m.18
    e,16( e e'8)-! r8 r4 r8 | % m.19
    e,16 e e'4->~ e'4. | % m.20
    e,16 e e'4->~ e'4. | % m.21
    a,,16( a, a8)-! r8 c,!16( c! c'!8)-! r8 | % m.22
    <e, e>8 r8 r8 r4 r8 \clef treble | % m.23
    \bar "||"
    \key c \major
    << { \voiceOne e'16 c'' f' c'' g' c'' a' c'' g' c'' f' c'' } \new Voice { \voiceTwo c'2. } >> \oneVoice | % m.24
    e'16 c'' f' c'' e' c'' d' g' e' g' d' g' | % m.25
    c'16 g' b g' c' g' e' g' dis' g' e' g' | % m.26
    << { \voiceOne b16 g' ais g' b g' } \new Voice { \voiceTwo g4. } >> \clef bass
    << { \voiceOne a!16 f'! gis f' a f' } \new Voice { \voiceTwo f!4. } >> \oneVoice | % m.27
    \bar "||"
    \key a \major
    <e gis>16 e' <fis a> e' <gis b> e' a e' gis e' a e' | % m.28
    <fis ais>16 fis' <gis b> fis' <ais cis'> fis' b fis' ais fis' b fis' \clef treble | % m.29
    <a! cis'>16 a'! <b d'> a' <cis' e'> a' d' a' e' a' fis' a' \clef bass | % m.30
    e8-! <a cis'>8-! e'8-! e,8-! <b, d>8-! e8-! | % m.31
    a,,8-! a,8-! a8-! cis,8-! cis8-! cis'8-! | % m.32
    b,,8-! b,8-! b8-! e,8-! e8-! e'8-! | % m.33
    a,,8-! a,8-! a8-! cis,8-! cis8-! cis'8-! | % m.34
    b,,8-! b,8-! b8-! e,8-! e8-! e'8-! | % m.35
    a,8-! <a cis'>8-! e'8-! <e, e>8-! <b d'>8-! e'8-! | % m.36
    <a, a>8-! <a cis'>8-! e'8-! <e, e>8-! <b d'>8-! e'8-! | % m.37
    <a, cis a>8-! e'8-! cis'8-! a8-! e8-! cis8-! | % m.38
    \voiceTwo a,8-! e,8-! cis,8-! \oneVoice <a,, a,>8-! r8 r8 | % m.39
  }
}

\score {
  \new PianoStaff <<
    \new Staff = "upper" \upper
    \new Staff = "lower" \lower
  >>
  \layout {}
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "upper" \upper
      \new Staff = "lower" \lower
    >>
  }
  \midi {
    \tempo 4. = 108
  }
}
