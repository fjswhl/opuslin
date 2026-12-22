\version "2.26.0"

\header {
  title = "The Art of Finger Dexterity, Op. 740 — No. 27"
  subtitle = "Independence of the Fingers"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

\paper {
  max-systems-per-page = 5
}

rf = #(make-dynamic-script "rf")

upper = {
  \clef treble
  \key d \major
  \time 3/4
  \tempo "Allegro." 4 = 108
  \omit Staff.TupletNumber
  \omit Staff.TupletBracket

  \repeat volta 2 {
    <<
      {
        s4 d''4(_\markup { \italic "il canto ben tenuto." } fis''4 | % m.1
        e''2-> d''4) | % m.2
        d''4( cis''4 d''4) | % m.3
        dis''2-> e''4 | % m.4
        s4 e''4( fis''4 | % m.5
        g''2-> fis''4) | % m.6
        fis''4 e''4 fis''4 | % m.7
        eis''2-> fis''4 | % m.8
        d''!4( f''!4 e''4) | % m.9
        e''2. | % m.10
        b'4( d''!4 cis''4) | % m.11
        cis''2. | % m.12
        gis''4 g''!4 eis''4 | % m.13
        fis''4 e''2 | % m.14
        <d'' e''>2. | % m.15
      }
      \\
      {
        \tuplet 6/4 { a'16\p a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } | % m.1
        \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } | % m.2
        \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } | % m.3
        \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } | % m.4
        \tuplet 6/4 { a'16\< a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a''\! } | % m.5
        \tuplet 6/4 { a'16\> a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a''\! } | % m.6
        \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } | % m.7
        \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } | % m.8
        \tuplet 6/4 { gis'16\rf gis'' gis' gis'' gis' gis'' } \tuplet 6/4 { gis'16 gis'' gis' gis'' gis' gis'' } \tuplet 6/4 { gis'16 gis'' gis' gis'' gis' gis'' } | % m.9
        \tuplet 6/4 { a'16\p a'' a' a'' a' a'' } \tuplet 6/4 { b'16 b'' b' b'' b' b'' } \tuplet 6/4 { cis''16 cis''' cis'' cis''' cis'' cis''' } | % m.10
        \tuplet 6/4 { eis'16\sf eis'' eis' eis'' eis' eis'' } \tuplet 6/4 { eis'16 eis'' eis' eis'' eis' eis'' } \tuplet 6/4 { eis'16 eis'' eis' eis'' eis' eis'' } | % m.11
        \tuplet 6/4 { fis'16\p fis'' fis' fis'' fis' fis'' } \tuplet 6/4 { g'16 g'' g' g'' g' g'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } | % m.12
        \tuplet 6/4 { e''16\sf e''' e'' e''' e'' e''' } \tuplet 6/4 { dis''16 dis''' dis'' dis''' dis'' dis''' } \tuplet 6/4 { d''!16 d'''! d'' d''' d'' d''' } | % m.13
        \tuplet 6/4 { cis''16_\markup { \italic "dimin." } cis''' cis'' cis''' cis'' cis''' } \tuplet 6/4 { d''16\> d''' d'' d''' d'' d''' } \tuplet 6/4 { b'16 b'' b' b'' b' b''\! } | % m.14
        \tuplet 6/4 { gis'16 gis'' gis' gis'' gis' gis'' } \tuplet 6/4 { fis'16 fis'' fis' fis'' fis' fis'' } \tuplet 6/4 { gis'16 gis'' gis' gis'' gis' gis'' } | % m.15
      }
    >>
  }
  \alternative {
    {
      \tuplet 6/4 { <a' cis'' e''>16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 g''! a' g'' a' g'' } \tuplet 6/4 { a'16 fis'' a' fis'' a' e'' } | % m.16
    }
    {
      \tuplet 6/4 { <a' cis'' e''>16(\< a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' gis'' gis' a'' a')\! } | % m.17
    }
  }

  <<
    {
      \tuplet 6/4 { bes''16\rf bes' bes'' bes' bes'' bes' } \tuplet 6/4 { bes''16 bes' bes'' bes' bes'' bes' } \tuplet 6/4 { bes''16 bes' bes'' bes' bes'' bes' } | % m.18
      \tuplet 6/4 { bes''16_\markup { \italic "dimin." } bes' bes'' bes' bes'' bes' } \tuplet 6/4 { c'''!16 c''! c''' c'' c''' c'' } \tuplet 6/4 { bes''16 bes' bes'' bes' bes'' bes' } | % m.19
      \tuplet 6/4 { a''16 a' a'' a' a'' a' } \tuplet 6/4 { a''16 a' a'' a' a'' a' } \tuplet 6/4 { a''16 a' a'' a' a'' a' } | % m.20
      \tuplet 6/4 { a''16 a' a'' a' a'' a' } \tuplet 6/4 { bes''16 bes' bes'' bes' bes'' bes' } \tuplet 6/4 { a''16 a' a'' a' a'' a' } | % m.21
      \tuplet 6/4 { g''16_\markup { \italic "dolce." } g' g'' g' g'' g' } \tuplet 6/4 { g''16 g' g'' g' g'' g' } \tuplet 6/4 { g''16 g' g'' g' g'' g' } | % m.22
      \tuplet 6/4 { g''16 g' g'' g' g'' g' } \tuplet 6/4 { a''16 a' a'' a' a'' a' } \tuplet 6/4 { g''16 g' g'' g' g'' g' } | % m.23
      \tuplet 6/4 { f''!16 f'! f'' f' f'' f' } \tuplet 6/4 { e''16 e' e'' e' e'' e' } \tuplet 6/4 { d''!16 d' d'' d' d'' d' } | % m.24
      \tuplet 6/4 { <a' cis'' e'' a''>16\< e'' e''' e'' e''' e''\! } \tuplet 6/4 { e'''16\p e'' e''' e'' e''' e'' } \tuplet 6/4 { e'''16 e'' e''' e'' e''' e'' } | % m.25
      \tuplet 6/4 { e'''16 e'' e''' e'' e''' e'' } \tuplet 6/4 { e'''16 e'' e''' e'' e''' e'' } \tuplet 6/4 { e'''16 e'' e''' e'' e''' e'' } | % m.26
      \tuplet 6/4 { e'''16 e'' e''' e'' e''' e'' } \tuplet 6/4 { e'''16 e'' e''' e'' e''' e'' } \tuplet 6/4 { e'''16 e'' e''' e'' e''' e'' } | % m.27
      \tuplet 6/4 { e'''16 e'' e''' e'' e''' e'' } \tuplet 6/4 { e'''16 e'' e''' e'' e''' e'' } \tuplet 6/4 { e'''16 e'' e''' e'' e''' e'' } | % m.28
    }
    \\
    {
      e''4 g''4 f''!4 | % m.18
      e''2. | % m.19
      e''4 f''!4 d''4 | % m.20
      d''2. | % m.21
      d''4 e''4 cis''4 | % m.22
      cis''!2. | % m.23
      d''4 dis''2 | % m.24
      s4 cis'''4 a''4 | % m.25
      gis''4 fis''4 gis''4 | % m.26
      a''4 cis'''4 a''4 | % m.27
      gis''4 fis''4 gis''4 | % m.28
    }
  >>

  <<
    {
      s4 \ottava #1 s4 d'''4 | % m.29
      d'''4 cis'''4 d'''4 | % m.30
      e'''4 d'''4 e'''4 | % m.31
      fis'''4 e'''4 fis'''4 | % m.32
      fis'''4 dis'''4 e'''4 | % m.33
      g'''4 fis'''4 e'''4 | % m.34
    }
    \\
    {
      \tuplet 6/4 { a''16_\markup { \italic "cresc." } cis''' e''' cis''' a'' a''' } \tuplet 6/4 { a''16\< a''' a'' a''' a'' a''' } \tuplet 6/4 { a''16 a''' a'' a''' a'' a'''\! } | % m.29
      \tuplet 6/4 { a''16 a''' a'' a''' a'' a''' } \tuplet 6/4 { a''16 a''' a'' a''' a'' a''' } \tuplet 6/4 { a''16 a''' a'' a''' a'' a''' } | % m.30
      \tuplet 6/4 { a''16\sf_\markup { \italic "animato." } a''' a'' a''' a'' a''' } \tuplet 6/4 { a''16\< a''' a'' a''' a'' a''' } \tuplet 6/4 { a''16 a''' a'' a''' a'' a'''\! } | % m.31
      \tuplet 6/4 { a''16\sf a''' a'' a''' a'' a''' } \tuplet 6/4 { a''16 a''' a'' a''' a'' a''' } \tuplet 6/4 { a''16 a''' a'' a''' a'' a''' } | % m.32
      \tuplet 6/4 { a''16\ff a''' a'' a''' a'' a''' } \tuplet 6/4 { a''16 a''' a'' a''' a'' a''' } \tuplet 6/4 { a''16 a''' a'' a''' a'' a''' } | % m.33
      \tuplet 6/4 { a''16\sf a''' a'' a''' a'' a''' } \tuplet 6/4 { a''16 a''' a'' a''' a'' a''' } \tuplet 6/4 { a''16 a''' a'' a''' a'' a''' } | % m.34
    }
  >>
  <<
    { \tuplet 6/4 { d'''16_\markup { \italic "dimin." } a''' d''' a''' d''' a''' } \tuplet 6/4 { cis'''16 a''' cis''' a''' cis''' a''' } \tuplet 6/4 { b''16 a''' b'' a''' b'' a''' } }
    \\
    { a''2. }
  >> | % m.35
  \tuplet 6/4 { a''16 a''' a'' a''' a'' a''' } \ottava #0 \tuplet 6/4 { g''16\p a'' fis'' a'' e'' a'' } \tuplet 6/4 { d''16 a'' cis'' a'' b' a'' } | % m.36

  <<
    {
      s4 d''4( fis''4 | % m.37
      e''2 d''4) | % m.38
      d''4 cis''4 d''4 | % m.39
      dis''2-> e''4 | % m.40
      s4 e''4( fis''4 | % m.41
      g''2 fis''4) | % m.42
      fis''4 e''4 fis''4 | % m.43
      eis''2-> fis''4 | % m.44
      d''!4 f''!4 e''4 | % m.45
      e''2. | % m.46
      c''!4 ees''4 d''4 | % m.47
      d''2 d''4 | % m.48
    }
    \\
    {
      \tuplet 6/4 { a'16\< a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a''\! } | % m.37
      \tuplet 6/4 { a'16\> a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a''\! } | % m.38
      \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } | % m.39
      \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } | % m.40
      \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } | % m.41
      \tuplet 6/4 { a'16\> a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a''\! } | % m.42
      \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } | % m.43
      \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } | % m.44
      \tuplet 6/4 { gis'16\< gis'' gis' gis'' gis' gis'' } \tuplet 6/4 { gis'16 gis'' gis' gis'' gis' gis'' } \tuplet 6/4 { gis'16 gis'' gis' gis'' gis' gis''\! } | % m.45
      \tuplet 6/4 { a'16\p a'' a' a'' a' a'' } \tuplet 6/4 { b'16 b'' b' b'' b' b'' } \tuplet 6/4 { cis''16 cis''' cis'' cis''' cis'' cis''' } | % m.46
      \tuplet 6/4 { fis'16 fis'' fis' fis'' fis' fis'' } \tuplet 6/4 { fis'16 fis'' fis' fis'' fis' fis'' } \tuplet 6/4 { fis'16_\markup { \italic "cresc." } fis'' fis' fis'' fis' fis'' } | % m.47
      \tuplet 6/4 { g'16 g'' g' g'' g' g'' } \tuplet 6/4 { a'16 a'' a' a'' a' a'' } \tuplet 6/4 { b'16 b'' b' b'' b' b'' } | % m.48
    }
  >>
  \tuplet 6/4 { <cis''! e''>16\f cis''' <cis'' e''> cis''' <cis'' e''> cis''' }
  \tuplet 6/4 { <d'' f''!>16_\markup { \italic "agitato." } d''' <d'' f''> d''' <d'' f''> d''' }
  \tuplet 6/4 { <f'' a''>16 f'''! <f'' a''> f''' <f'' a''> f''' } | % m.49
  \ottava #1
  \tuplet 6/4 { <gis'' d'''>16\fz <f'''! gis'''> <gis'' d'''> <f''' gis'''> <gis'' d'''> <f''' gis'''> }
  \tuplet 6/4 { <a'' d'''>16 <f''' a'''> <a'' d'''> <f''' a'''> <a'' d'''> <f''' a'''> }
  \tuplet 6/4 { <b''! d'''>16 <f''' b'''!> <b'' d'''> <f''' b'''> <b'' d'''> <f''' b'''> } | % m.50
  \tuplet 6/4 { <a'' d'''>16\ff\> <fis'''! a'''> <a'' d'''> <fis''' a'''> <a'' d'''> <fis''' a'''> }
  \tuplet 6/4 { <fis''! a''>16 <d''' fis'''> <fis'' a''> <d''' fis'''> <fis'' a''> <d''' fis'''> }
  \tuplet 6/4 { <e'' g''>16 <cis''' e'''> <e'' g''> <cis''' e'''> <e'' g''> <cis''' e'''>\! } | % m.51
  \ottava #0

  <<
    {
      d'''2-> a''4 | % m.52
      a''2 a''4 | % m.53
      a''2 a''4 | % m.54
      a''2 \tuplet 3/2 { a''8 b'' cis''' } | % m.55
      d'''2 a''4 | % m.56
      a''2 a''4 | % m.57
      a''2 a''4 | % m.58
      a''2 \tuplet 3/2 { a''8 b'' cis''' } | % m.59
      \once \undo \omit Staff.TupletNumber \tuplet 6/4 { <d'' fis'' a'' d'''>8( d'16 d'' d' d'') } cis''4( c''!4 | % m.60
      bes'4 a'4 g'4) | % m.61
      fis'4( cis''4 c''!4 | % m.62
      bes'4 a'4 g'4) | % m.63
    }
    \\
    {
      \tuplet 6/4 { a''16_\markup { \italic "dolce." } fis'' a'' fis'' a'' fis'' } \tuplet 6/4 { a''16 fis'' a'' fis'' a'' fis'' } \tuplet 6/4 { <d'' fis''>16 a' <cis'' eis''> a' <d'' fis''> a' } | % m.52
      \tuplet 6/4 { <dis'' fis''>16 a' <e'' g''> a' <e'' g''> a' } \tuplet 6/4 { <e'' g''>16 a' <e'' g''> a' <e'' g''> a' } \tuplet 6/4 { <e'' g''>16 a' <cis'' e''> a' <e'' g''> a' } | % m.53
      \tuplet 6/4 { <cis'' eis''>16 a' <cis'' eis''> a' <cis'' eis''> a' } \tuplet 6/4 { <d'' fis''>16 a' <d'' fis''> a' <d'' fis''> a' } \tuplet 6/4 { <d'' fis''>16 a' <d'' g''> a' <d'' fis''> a' } | % m.54
      \tuplet 6/4 { <cis'' g''>16 a' <cis'' g''> a' <cis'' g''> a' } \tuplet 6/4 { <cis'' e''>16 a' <cis'' e''> a' <cis'' e''> a' } \tuplet 6/4 { g''16 e'' g'' e'' g'' e'' } | % m.55
      \tuplet 6/4 { a''16 fis'' a'' fis'' a'' fis'' } \tuplet 6/4 { a''16 fis'' a'' fis'' a'' fis'' } \tuplet 6/4 { <d'' fis''>16 a' <cis'' eis''> a' <d'' fis''> a' } | % m.56
      \tuplet 6/4 { <dis'' fis''>16 b' <dis'' fis''> b' <dis'' fis''> b' } \tuplet 6/4 { <e'' g''>16 b' <e'' g''> b' <e'' g''> b' } \tuplet 6/4 { <e'' g''>16 b' <dis'' fis''> b' <e'' g''> b' } | % m.57
      \tuplet 6/4 { <cis'' eis''>16 a' <cis'' eis''> a' <cis'' eis''> a' } \tuplet 6/4 { <d'' fis''>16 a' <d'' fis''> a' <d'' fis''> a' } \tuplet 6/4 { <d'' fis''>16 a' <d'' g''> a' <d'' fis''> a' } | % m.58
      \tuplet 6/4 { <cis'' g''>16 a' <cis'' g''> a' <cis'' g''> a' } \tuplet 6/4 { <cis'' e''>16 a' <cis'' e''> a' <cis'' e''> a' } \tuplet 6/4 { g''16 e'' g'' e'' g'' e'' } | % m.59
      s4 \tuplet 6/4 { d'16 d'' d' d'' d' d'' } \tuplet 6/4 { d'16 d'' d' d'' d' d'' } | % m.60
      \tuplet 6/4 { d'16 d'' d' d'' d' d'' } \tuplet 6/4 { d'16 d'' d' d'' d' d'' } \tuplet 6/4 { d'16 cis''! d' cis'' d' cis'' } | % m.61
      \tuplet 6/4 { d'16\< d'' d' d'' d' d'' } \tuplet 6/4 { d'16 d'' d' d'' d' d'' } \tuplet 6/4 { d'16 d'' d' d'' d' d''\! } | % m.62
      \tuplet 6/4 { d'16\> d'' d' d'' d' d'' } \tuplet 6/4 { d'16 d'' d' d'' d' d'' } \tuplet 6/4 { d'16 cis''! d' cis'' d' cis''\! } | % m.63
    }
  >>
  <fis' a' d''>2.\pp_\markup { \italic "calando." } | % m.64
  <a d' fis' a'>2. | % m.65
  <fis a d' fis'>2.\fermata \bar "|." | % m.66
}

lower = {
  \clef bass
  \key d \major
  \time 3/4
  \omit Staff.TupletNumber
  \omit Staff.TupletBracket

  \repeat volta 2 {
    <d a>4(\< <fis d'>4 <a d' fis'>4\! | % m.1
    <g b e' g'>2\> <g a cis' e'>4)\! | % m.2
    <<
      {
        <fis a d'>4( <e g a cis'>4 <d fis a d'>4 | % m.3
        <bis dis'>2 <cis' e'>4) | % m.4
        <a, a>4\sustainOn \clef treble <a cis' e'>4( <a d' fis'>4 | % m.5
        <cis' e' g'>2 <d' fis'>4\sustainOff | % m.6
        <a d' fis'>4 <cis' e'>4 <a d' fis'>4 | % m.7
        <a cis' eis'>2 <d' fis'>4) \clef bass | % m.8
        d'!4(\< f'!4 e'4)\! | % m.9
        <a cis' e'>4( <e gis e'>4 <a, e a>4) | % m.10
        b4(\< d'!4 cis'4)\! | % m.11
        <fis a cis'>4( <cis eis cis'>4 <fis, cis fis>4) | % m.12
        <e, b, e gis>4\arpeggio( <b, e g!>4 <eis b d'! eis'>4\arpeggio | % m.13
        <fis a cis' fis'>4 e'4 d'4) | % m.14
      }
      \\
      {
        s2. | % m.3
        a2. | % m.4
        s2. | % m.5
        a2. | % m.6
        s2. | % m.7
        s2. | % m.8
        <e b>2. | % m.9
        s2. | % m.10
        <cis g>2. | % m.11
        s2. | % m.12
        s2. | % m.13
        s4 <b, b>2\arpeggio | % m.14
      }
    >>
    << { e'2. } \\ { e2. } \\ { \voiceThree b4( a4 b4) } >> | % m.15
  }
  \alternative {
    {
      <a, e a>4 r4 r4 | % m.16
    }
    {
      <a, e a>4 r4 r4 | % m.17
    }
  }

  << { r4 <d' g'>2 } \\ { <f,,! f,!>2. } \\ { \voiceThree s4\sustainOn bes4( a4)\sustainOff } >> | % m.18
  << { r4 <c'! e'>2 } \\ { <c,! c!>2. } \\ { \voiceThree s4\sustainOn bes4( g4)\sustainOff } >> | % m.19
  << { r4 <c'! f'!>2 } \\ { <f,,! f,!>2. } \\ { \voiceThree s4\sustainOn a4( f!4)\sustainOff } >> | % m.20
  << { r4 <bes d' f'!>2 } \\ { <bes,, bes,>2. } \\ { \voiceThree s4\sustainOn bes4( f!4)\sustainOff } >> | % m.21
  << { r4 <d' g'>2 } \\ { <e,, e,>2. } \\ { \voiceThree s4\sustainOn bes4( g4)\sustainOff } >> | % m.22
  << { r4 <cis'! e'>2 } \\ { <a,, a,>2. } \\ { \voiceThree s4\sustainOn a4( g4)\sustainOff } >> | % m.23
  << { <d, a, d>4( r4\sustainOn <b, e gis>4)\sustainOff } \\ { s4 <bes,, bes,>2 } >> | % m.24
  << { r4\sustainOn \clef treble <e' cis''>4( <cis' e' a'>4)\sustainOff \clef bass } \\ { <a,, a,>2. } >> | % m.25
  << { r4\sustainOn \clef treble <a d' fis'>4(\sustainOff <b d' gis'>4) \clef bass } \\ { <e,, e,>2. } >> | % m.26
  << { r4\sustainOn \clef treble <e' cis''>4( <cis' e' a'>4)\sustainOff \clef bass } \\ { <a,, a,>2. } >> | % m.27
  << { r4\sustainOn \clef treble <a d' fis'>4( <b d' gis'>4)\sustainOff \clef bass } \\ { <e,, e,>2. } >> | % m.28
  << { r4\sustainOn \clef treble <a fis'>4( <d' fis' a'>4)\sustainOff \clef bass } \\ { <d,, d,>2. } >> | % m.29
  << { r4\sustainOn \clef treble <e' g' a'>4(\sustainOff <fis' a' d''>4) \clef bass } \\ { <a,, a,>2. } >> | % m.30
  << { r4\sustainOn \clef treble <e' g' b'>4( <f'! g' d''>4)\sustainOff \clef bass } \\ { <g,, g,>2. } >> | % m.31
  << { r4\sustainOn \clef treble <e' g' cis''>4( <fis' b' d''>4)\sustainOff \clef bass } \\ { <fis,, fis,>2. } >> | % m.32
  << { r4\sustainOn \clef treble <a' bis' dis''>4( <a' cis'' e''>4)\sustainOff } \\ { <a,, a,>2. } >> | % m.33
  <b'! d''! g''>4( <a' cis'' fis''>4 <g' b' e''>4 | % m.34
  <fis' a' d''>4 <e' g' cis''>4 <d' g' b'>4) | % m.35
  << { <cis' g' a'>4 <a fis'>2 } \\ { s4 d'4 cis'4 } >> \clef bass | % m.36

  <d a>4( <fis d'>4 <a d' fis'>4 | % m.37
  <g b e' g'>2 <g a cis' e'>4) | % m.38
  <<
    {
      <fis a d'>4( <e g a cis'>4 <d fis a d'>4 | % m.39
      <bis dis'>2 <cis' e'>4) | % m.40
      <a, a>4 \clef treble <a cis' e'>4( <a d' fis'>4 | % m.41
      <cis' e' g'>2 <d' fis'>4 | % m.42
      <a d' fis'>4 <cis' e'>4 <a d' fis'>4 | % m.43
      <a cis' eis'>2 <d' fis'>4) \clef bass | % m.44
      d'!4 f'!4 e'4 | % m.45
      <a cis' e'>4( <e gis e'>4 <a, e a>4) | % m.46
      c'!4 ees'4 <c! a d'>4( | % m.47
      <b, d b>4 <a, d fis a>4 <g, d g>4) | % m.48
    }
    \\
    {
      s2. | % m.39
      a2. | % m.40
      s2. | % m.41
      a2. | % m.42
      s2. | % m.43
      s2. | % m.44
      <e b>2. | % m.45
      s2. | % m.46
      <d a>2 s4 | % m.47
      s2. | % m.48
    }
  >>
  <g, bes, e>4 <gis, b,! f!>4 <a, d f a>4 | % m.49
  << { bes4 a4 <gis, d f gis>4 } \\ { bes,4 a,4 s4 } \\ { \voiceThree <d f!>2 s4 } >> | % m.50
  <a, d fis! a>4\sustainOn <a,, a,>4 <a, cis e a>4\sustainOff | % m.51

  << { r4\sustainOn <a d' fis'>4( a4)\sustainOff } \\ { <d, d>2.-> } >> | % m.52
  << { r4\sustainOn <cis' e' g'>4( a4)\sustainOff } \\ { <a,, a,>2. } >> | % m.53
  << { r4\sustainOn <a d' fis'>4( a4)\sustainOff } \\ { <d, d>2. } >> | % m.54
  << { r4\sustainOn <g cis' e'>4( a4)\sustainOff } \\ { <a,, a,>2. } >> | % m.55
  << { r4\sustainOn <a d' fis'>4( a4)\sustainOff } \\ { <d, d>2. } >> | % m.56
  << { r4\sustainOn <b d' g'>4( g4)\sustainOff } \\ { <d, d>2. } >> | % m.57
  << { r4\sustainOn <a d' fis'>4( a4)\sustainOff } \\ { <d, d>2. } >> | % m.58
  << { r4\sustainOn <g cis' e'>4( a4)\sustainOff } \\ { <a,, a,>2. } >> | % m.59

  <<
    {
      d2.( | % m.60
      d2.) | % m.61
      d2.( | % m.62
      d2.) | % m.63
    }
    \\
    {
      d,2.( | % m.60
      d,2.) | % m.61
      d,2.( | % m.62
      d,2.) | % m.63
    }
    \\
    {
      \voiceThree
      d,4\sustainOn e,4\sustainOff fis,4 | % m.60
      g,4( a,4 bes,4) | % m.61
      d,4 e,4 fis,4 | % m.62
      g,4( a,4 bes,4) | % m.63
    }
  >>
  \tuplet 6/4 { d,16\sustainOn d d, d d, d } \tuplet 6/4 { d,16 d d, d d, d } \tuplet 6/4 { d,16 d d, d d, d } | % m.64
  \tuplet 6/4 { d,16 d d, d d, d } \tuplet 6/4 { d,16 d d, d d, d } \tuplet 6/4 { d,16 d d, d d, d } | % m.65
  d,2.\fermata\sustainOff \bar "|." | % m.66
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
    \tempo 4 = 108
  }
}
