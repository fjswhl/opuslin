\version "2.26.0"

\header {
  title = "The School of Velocity, Op. 299 — No. 31"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

\paper {
  max-systems-per-page = 6
}

global = {
  \key bes \major
  \time 3/4
}

upper = {
  \global
  \clef treble
  \tempo "Molto Allegro." 2. = 60

  \repeat volta 2 {
    % Page 71, System 1 (mm. 1–3)
    bes16\p_\markup { \italic "leggiero." } b! c' cis' d' ees' e'! f' fis' g' gis' a' | % m.1
    bes'16 b'! c'' cis'' d'' ees'' e''! f'' fis'' g'' gis'' a'' | % m.2
    \ottava #1 bes''16 b''! c''' cis''' d''' ees''' e'''! f''' fis''' g''' gis''' a''' | % m.3

    % Page 71, System 2 (mm. 4–6)
    bes'''16 a''' bes''' f''' c'''' b'''! c'''' f''' d'''' cis'''' d'''' f''' | % m.4
    ees''''16 d'''' des'''' c''''! b'''! bes''' a''' aes''' g''' ges''' f''' e'''! \ottava #0 | % m.5
    ees'''16 d''' des''' c''' b''! bes'' a'' aes'' g'' ges'' f'' e''! | % m.6

    % Page 71, System 3 (mm. 7–9)
    ees''!16 d'' des'' c'' b'! bes' a' aes' g' ges' f' e'! | % m.7
    ees'!16 f' g'! f' d'! f' g' f' c' f' g' f' | % m.8
    d'8 r r4_\markup { \italic "cresc." } <d'' bes'' d'''>8 r | % m.9

    % Page 71, System 4 (mm. 10–12)
    <<
      {
        \voiceOne
        <bes'' d'''>2( <a'' c'''>4 | % m.10
        <g'' bes''>8)
      }
      \new Voice {
        \voiceTwo
        d''2.~ | % m.10
        d''8
      }
    >>
    \oneVoice r8 r4 \ottava #1 <bes'' g''' bes'''>8 r | % m.11
    <bes'' g''' bes'''>2( <c''' g''' c''''>4) | % m.12

    % Page 71, System 5 (mm. 13–15)
    a'''16\f a'' bes'' b''! c''' cis''' d''' ees''' e'''! f''' fis''' g''' | % m.13
    gis'''16 a''' bes''' b'''! c''''\fz b''' bes''' a''' aes''' g'''! ges''' f''' \ottava #0 | % m.14
    e'''!16 ees''' d''' des''' c''' b''! bes'' a'' aes'' g'' ges'' f'' | % m.15

    % Page 72, System 1 (mm. 16–18)
    e''!16 ees'' d'' des'' c'' b'! bes' a' aes' g' ges' f' | % m.16
    e'!16 ees' d' des' c' des' d'! ees' e'! f' fis' g' | % m.17
    aes'16 a'! bes' b'! c''\< cis'' d'' ees'' e''! f'' fis'' g''\! | % m.18

    % Page 72, System 2 (mm. 19–22)
    gis''16\ff a'' bes'' b''! c''' d'''! e'''! f''' e''' d''' bes'' g''! | % m.19
    d'''16_\markup { \italic "dim." } c''' a'' f'' c'' a'' f'' c'' bes' g'' e''! bes' | % m.20
    <<
      {
        \voiceOne
        f''16 s16 s8 a''16 s16 s8 s4 | % m.21
        \ottava #1 f'''16 s16 s8 a'''16 s16 s8 s4 | % m.22
        c''''16 s16 s8 a'''!16 s16 s8 f'''16 s16 s8 \ottava #0 | % m.23
        c'''16 s16 s8 s4 g''4->( | % m.24
        f''16) s16 s8 a''16 s16 s8 s4 | % m.25
        \ottava #1 f'''16 s16 s8 a'''16 s16 s8 s4 | % m.26
        c''''16 s16 s8 a'''!16 s16 s8 f'''16 s16 s8 \ottava #0 | % m.27
        c'''16 s16 s8 s4 g''4->( | % m.28
        f''16) s16 s8
      }
      \new Voice {
        \voiceTwo
        a'16\p_\markup { \italic "dolce." } bes' b'! c'' cis'' d'' ees'' e''! f'' fis'' g'' gis'' | % m.21
        a''16 bes'' b''! c''' cis''' d''' dis''' e'''! f'''\< fis''' g''' gis'''\! | % m.22
        a'''16\> aes''' g'''! ges'''\! f'''! e'''! ees''' d''' des''' c''' b''! bes'' | % m.23
        a''16 g'' f'' e''! d'' c'' bes' a' g' bes' c'' bes' | % m.24
        a'16 bes' b'! c'' cis'' d'' ees'' e''! f'' fis'' g'' gis'' | % m.25
        a''16 bes'' b''! c''' cis''' d''' dis''' e'''! f'''\< fis''' g''' gis'''\! | % m.26
        a'''16\> aes''' g'''! ges'''\! f'''! e'''! ees''' d''' des''' c''' b''! bes'' | % m.27
        a''16 g'' f'' e''! d'' c'' bes' a' g' bes' c'' bes' | % m.28
        a'16 c'' b'! d''
      }
    >>
    \oneVoice c''16_\markup { \italic "cresc." } f'' e''! g'' f'' a'' gis'' bes'' | % m.29
    \ottava #1 a''16 c''' b''! d''' c''' f''' e'''! g''' f''' a''' gis''' bes''' | % m.30
    a'''16\f c'''' b'''! d'''' c''''8 r <e'''! g''' bes''' c'''' e''''!>8\ff r | % m.31
    <f''' a''' c'''' f''''>8 r \ottava #0 <f' a' c'' f''>8 r r4 | % m.32
  }

  \repeat volta 2 {
    % Page 73, System 1 (mm. 33–35)
    f'16\p e'! ges' f' g'! fis' aes' g' a'! gis' bes' a' | % m.33
    b'!16 ais' c'' b' des'' c'' d''! cis'' ees'' d'' e''! dis'' | % m.34
    f''16 e''! ges'' f'' g''! fis'' aes'' g'' a''! gis'' bes'' a'' | % m.35

    % Page 73, System 2 (mm. 36–38)
    b''!16 ais'' c''' b'' des''' c''' d'''! cis''' ees''' d''' e'''! dis''' | % m.36
    \ottava #1 f'''16 e'''! ges''' f''' g'''! fis''' aes''' g''' a'''!_\markup { \italic "cresc." } gis''' bes''' a''' | % m.37
    b'''!16 ais''' c'''' b''' des'''' c'''' d''''! cis'''' ees'''' d'''' e''''! dis'''' | % m.38

    % Page 73, System 3 (mm. 39–41)
    f''''16 e''''! ees'''' d'''' des'''' c'''' b'''! bes''' a''' aes''' g''' ges''' | % m.39
    f'''16 e'''! ees''' d''' des''' c''' b''! bes'' a''! bes'' c''' bes'' | % m.40
    aes''8\f r <bes'' f''' aes'''>8 r <bes'' f''' aes'''>8 r | % m.41

    % Page 73, System 4 (mm. 42–44)
    <aes'' f''' aes'''>2( <aes'' bes'' d'''>4 | % m.42
    <g'' bes'' ees'''>8)-\staccatissimo \ottava #0 r8 <g'' bes''>8 r <g'' bes''>8 r | % m.43
    <g'' bes''>2( <ees'' g''>4) | % m.44

    % Page 73, System 5 (mm. 45–47)
    <f'' aes''>8 r <aes' bes' f''>8 r <aes' bes' f''>8 r | % m.45
    <aes' bes' f''>2( <f' bes' d''>4) | % m.46
    <ees' bes' ees''>8 r <bes ees' bes'>8 r <bes ees' bes'>8 r | % m.47

    % Page 73, System 6 (mm. 48–50)
    <bes ees' bes'>2\> <bes ees' g'>4\! | % m.48
    f'16\p e'! g' f' a' gis' bes' a' c''_\markup { \italic "cresc." } b'! d'' c'' | % m.49
    ees''16 d''! f'' ees'' g'' fis'' aes'' g'' bes'' a''! c''' bes'' | % m.50

    % Page 74, System 1 (mm. 51–53)
    \ottava #1 f'''16 e'''! g''' f''' bes''' a''' c'''' bes''' d'''' cis'''' ees'''' d'''' | % m.51
    f''''16\f e''''! ees'''' d'''' ees'''' d'''' f'''' ees'''' c'''' b'''! d'''' c'''' | % m.52
    bes'''!16 a''' c'''' bes''' f'''_\markup { \italic "dimin." } e'''! g''' f''' d''' cis''' ees''' d''' \ottava #0 | % m.53

    % Page 74, System 2–4 (mm. 54–62)
    ees'''16 d''' f''' ees''' c'''! b''! d''' c''' a'' gis'' bes'' a'' | % m.54
    <<
      {
        \voiceOne
        bes''16 s16 s8 d'''16 s16 s8 s4 | % m.55
        \ottava #1 bes'''16 s16 s8 d''''16 s16 s8 s4 | % m.56
        f''''16 s16 s8 d''''!16 s16 s8 bes'''16 s16 s8 \ottava #0 | % m.57
        f'''16 s16 s8 s4 c'''4( | % m.58
        bes''16) s16 s8 d'''16 s16 s8 s4 | % m.59
        \ottava #1 bes'''16 s16 s8 d''''16 s16 s8 s4 | % m.60
        f''''16 s16 s8 d''''!16 s16 s8 bes'''16 s16 s8 \ottava #0 | % m.61
        f'''16 s16 s8 s4 c'''4 | % m.62
      }
      \new Voice {
        \voiceTwo
        d''16\p ees'' e''! f'' fis'' g'' gis'' a'' bes'' b''! c''' cis''' | % m.55
        d'''16 ees''' e'''! f''' fis''' g''' gis''' a''' bes'''\< b'''! c'''' cis''''\! | % m.56
        d''''16\> des'''' c'''' b'''!\! bes''' a''' aes''' g''' fis''' f'''! e'''! ees''' | % m.57
        d'''16 c''' bes'' a'' g'' f'' ees'' d'' c'' ees'' f'' ees'' | % m.58
        d''16 ees'' e''! f'' fis'' g'' gis'' a'' bes'' b''! c''' cis''' | % m.59
        d'''16 ees''' e'''! f''' fis''' g''' gis''' a''' bes'''\< b'''! c'''' cis''''\! | % m.60
        d''''16\> des'''' c'''' b'''!\! bes''' a''' aes''' g''' fis''' f'''! e'''! ees''' | % m.61
        d'''16 c''' bes'' a'' g'' f'' ees'' d'' c''( f'' ees'' c'') | % m.62
      }
    >>
    \oneVoice

    % Page 74, System 5 (mm. 63–66)
    bes'16 d'' c'' ees'' d''_\markup { \italic "cresc." } f'' ees'' g'' f'' f''' d''' bes'' | % m.63
    \ottava #1 bes''16 d''' c''' ees''' d''' f''' ees''' g''' f''' f'''' d'''' bes''' | % m.64
    bes'''16\ff f''' d'''' bes''' f''' d''' bes'' f'' \ottava #0 d'' bes' f' d' | % m.65
    bes8 r <bes' d'' f'' bes''>8 r r4 | % m.66
  }
}

lower = {
  \global
  \clef bass

  \repeat volta 2 {
    % Page 71, System 1 (mm. 1–3)
    <bes, d f>8 r r4 <a, ees f>8 r | % m.1
    <bes, d f>8 r r4 \clef treble <a ees' f'>8 r | % m.2
    <bes d' f'>8 r r4 <a' ees'' f''>8 r | % m.3

    % Page 71, System 2 (mm. 4–6)
    <bes' d'' f''>8 r <a' c'' f''>8 r <bes' f''>8 r | % m.4
    <ees' g' bes'>8 r r4 <d' aes' bes'>8 r | % m.5
    <ees' g' bes'>8 r r4 \clef bass <d aes bes>8 r | % m.6

    % Page 71, System 3 (mm. 7–9)
    <ees g bes>8 r r4 <f, bes,! d>8 r | % m.7
    <f, a, c>8 r <f, bes,>8 r <f, a,>8 r | % m.8
    bes,,16 b,,! c, cis, d, ees, e,! f, fis, g, gis, a, | % m.9

    % Page 71, System 4 (mm. 10–12)
    bes,16 b,! c cis d ees e! f fis d e fis | % m.10
    g16 gis a bes \clef treble b! c' cis' d' ees' e'! f' fis' | % m.11
    g'16 gis' a' bes' b'! c'' cis'' d'' e''! c''! d'' e'' | % m.12

    % Page 71, System 5 (mm. 13–15)
    f''16 fis'' g'' gis'' a'' bes'' b''! c''' cis''' d''' ees'''! e'''! | % m.13
    f'''16 fis''' g''' gis''' a''' gis''' g'''! fis''' f'''! e'''! ees''' d''' | % m.14
    des'''16 c''' b''! bes'' a'' gis'' g''! fis'' f''! e''! ees'' d''! | % m.15

    % Page 72, System 1 (mm. 16–18)
    des''16 c'' b'! bes' a' aes' g' fis' f'! e'! ees' d'! \clef bass | % m.16
    cis'16 c'! b! bes a aes g ges f e! ees d | % m.17
    des16 c b,! bes, a, aes, g, ges, f, e,! ees, d,! | % m.18

    % Page 72, System 2 (mm. 19–22)
    des,16 c, b,,! bes,, a,,8 r <bes,, bes,>8 r | % m.19
    <c, c>8 r <c c'>8 r <c, c>8 r | % m.20
    <f, f>8 r <f a c'>8 r <f a c'>8 r | % m.21
    <f, f>8 r <f a c'>8 r <f a c'>8 r | % m.22

    % Page 72, System 3 (mm. 23–25)
    <c, c>8 r <c f a>8 r <c f a>8 r | % m.23
    <c, c>8 r <c f a>8 r <c g c'>8 r | % m.24
    <f, f>8 r <f a c'>8 r <f a c'>8 r | % m.25

    % Page 72, System 4 (mm. 26–28)
    <f, f>8 r <f a c'>8 r <f a c'>8 r | % m.26
    <c, c>8 r <c f a>8 r <c f a>8 r | % m.27
    <c, c>8 r <c f a>8 r <c g c'>8 r | % m.28

    % Page 72, System 5 (mm. 29–32)
    <f, c f>8 r \clef treble <f' a'>8 r <c' f'>8 r \clef bass | % m.29
    <a c'>8 r <f a>8 r <c f>8 r | % m.30
    <a, c>8 r <f, a,>8 r <c, g, c>8 r | % m.31
    <f,, f,>8 r <f, f>8 r r4 | % m.32
  }

  \repeat volta 2 {
    % Page 73, System 1 (mm. 33–35)
    f,8 r <f c' ees'!>8 r <f c' ees'>8 r | % m.33
    f,8 r <f c' ees'>8 r <f c' ees'>8 r | % m.34
    g,8 r <f bes d'>8 r <f bes d'>8 r | % m.35

    % Page 73, System 2 (mm. 36–38)
    g,8 r <f bes d'>8 r <f bes d'>8 r | % m.36
    a,8 r <f a ees'!>8 r <f a ees'>8 r | % m.37
    a,8 r <f a ees'>8 r <f a ees'>8 r | % m.38

    % Page 73, System 3 (mm. 39–41)
    d8 r <bes d' f'>8 r <bes d' f'>8 r | % m.39
    d8 r <bes d' f'>8 r <bes d' f'>8 r | % m.40
    bes,,16 b,,! c, cis, d, ees, e,! f, fis, g, aes, a,! | % m.41

    % Page 73, System 4 (mm. 42–44)
    bes,16 b,! c! cis d ees e! f fis g aes a! \clef treble | % m.42
    bes16 b! c' cis' d' ees' e'! f' fis' g' aes' a'! | % m.43
    bes'16 a'! bes' a' bes' a' c'' bes' aes' g' f' ees' \clef bass | % m.44

    % Page 73, System 5 (mm. 45–47)
    d'16 des' c' b! bes a aes g ges f e! ees | % m.45
    d16 des c ces bes, a,! aes, g, aes, g, bes, aes, | % m.46
    g,16 ges, f, e,! ees, d, des, c, ces, bes,, a,,! aes,, | % m.47

    % Page 73, System 6 (mm. 48–50)
    g,,16 aes,, a,,! bes,, b,,! c, cis, d, ees, d, g, ees, | % m.48
    <a,,! a,!>8 r <c ees f>8 r <c ees f>8 r | % m.49
    <c, c>8 r <ees f a c'>8 r <ees f a c'>8 r | % m.50

    % Page 74, System 1 (mm. 51–53)
    <d, d>8 r <d f bes>8 r <d f bes>8 r | % m.51
    <ees, ees>8 r <ees g c'>8 r <ees g c'>8 r | % m.52
    <f, f>8 r <f bes d'>8 r <f bes d'>8 r | % m.53

    % Page 74, System 2 (mm. 54–56)
    <f, f>8 r <f c' ees'>8 r <f c' ees'>8 r | % m.54
    <bes, bes>8 r <bes d' f'>8 r <bes d' f'>8 r | % m.55
    <bes, bes>8 r <bes d' f'>8 r <bes d' f'>8 r | % m.56

    % Page 74, System 3 (mm. 57–59)
    <f, f>8 r <f bes d'>8 r <f bes d'>8 r | % m.57
    <f, f>8 r <f bes d'>8 r <f c' f'>8 r | % m.58
    <bes, bes>8 r <bes d' f'>8 r <bes d' f'>8 r | % m.59

    % Page 74, System 4 (mm. 60–62)
    <bes, bes>8 r <bes d' f'>8 r <bes d' f'>8 r | % m.60
    <f, f>8 r <f bes d'>8 r <f bes d'>8 r | % m.61
    <f, f>8 r <f bes d'>8 r <f c' f'>8 r | % m.62

    % Page 74, System 5 (mm. 63–66)
    <bes d'>4 r <f c' ees'>4( | % m.63
    <bes d'>8)-\staccatissimo r8 r4 \clef treble <f' c'' ees''>4( | % m.64
    <bes' d''>8)-\staccatissimo r8 <f bes d' f'>8 r \clef bass <bes, d f bes>8 r | % m.65
    <bes,, bes,>8 r <bes, d f bes>8 r r4 | % m.66
  }
}

\score {
  \new PianoStaff <<
    \new Staff = "upper" \upper
    \new Staff = "lower" \lower
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "upper" \upper
      \new Staff = "lower" \lower
    >>
  }
  \midi {
    \tempo 2. = 60
  }
}
