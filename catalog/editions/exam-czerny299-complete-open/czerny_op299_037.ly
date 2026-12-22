\version "2.26.0"

\header {
  title = "The School of Velocity, Op. 299 — No. 37"
  composer = "Carl Czerny (1791–1857)"
  tagline = ##f
}

upperHigh = {
  \clef treble
  \key aes \major
  \time 2/4
  \tempo "Molto Allegro e giocoso" 4 = 96

  \repeat volta 2 {
    \voiceOne
    ees'''16-! s16 c'''16-! s16 ees'''16-! s16 c'''16-! s16 | % m.1
    ees'''16-! s16 c'''16-! s16 aes''4->^\markup { \italic "ten." }( | % m.2
    bes''16)-! s16 bes''16-! s16 bes''16-! s16 bes''16-! s16 | % m.3
    c'''4->( aes''16) s16 s8 | % m.4
    ees'''16 s16 c'''16 s16 ees'''16 s16 c'''16 s16 | % m.5
    ees'''16 s16 c'''16 s16 aes''4->^\markup { \italic "ten." }( | % m.6
    g''16) s16 bes''16 s16 f''16 s16 bes''16 s16 | % m.7
    ees''4.( f''8 | % m.8
    ees''8[ d''8 c''8 d''8]) | % m.9
    ees''4.( f''8 | % m.10
    ees''8[ d''8 c''8 d''8]) | % m.11
    ees''8[( g''8 f''8 d''8]) | % m.12
    ees''8[( g''8 f''8 d''8]) | % m.13
    ees''8[( ees''8 g''8 bes''8] | % m.14
    \oneVoice
    <ees'' ees'''>16)\fz ees''32[ g''] f''32[ aes'' g'' bes''] aes''32[_\markup { \italic "dim." } c''' bes'' des'''!] c'''32[ ees''' des''' f'''] | % m.15
  }

  \repeat volta 2 {
    \ottava #1
    \oneVoice
    ees'''32[^\markup { \italic "legg." }_\markup { \italic "dolce." } c''' e''' des'''!] f'''32[ d''' ges''' ees'''] g'''32[ e''' aes''' f'''] a'''32[ fis''' bes''' g'''] | % m.16
    b'''32[ aes'''! c'''' a'''] des''''32[ bes''' d'''' b'''] ees''''32[ c'''' d'''' b'''] ees''''32[ c'''' f'''' a'''] | % m.17
    \voiceOne
    des''''16-! s16 f''''16-! s16 ees''''16-! s16 c''''16-! s16 | % m.18
    des''''16-! s16 f'''16 s16 bes'''4-> | % m.19
    \oneVoice
    des'''32[ bes'' d''' b''] ees'''32[ c''' e''' des'''!] f'''32[ d''' ges''' ees'''] g'''32[ e''' aes''' f'''] | % m.20
    a'''32[ fis''' bes''' g'''] ces''''32[ aes''' c'''' a'''] des''''32[_\markup { \italic "cresc." } bes''' c'''' a'''] des''''32[ bes''' ees'''' g'''] | % m.21
    \voiceOne
    c''''16-! s16 c''''16-! s16 c''''16-! s16 fis'''16-! s16 | % m.22
    \bar "||"
    \key g \major
    s8 <b'' d'''>16-!\pp s16 <ais'' d'''>16-! s16 <b'' d'''>16-! s16 | % m.23
    <b'' d'''>16-! s16 <c''' d'''>16-! s16 s4 | % m.24
    s8 <b'' d'''>16-! s16 <ais'' d'''>16-! s16 <b'' d'''>16-! s16 | % m.25
    <b'' d'''>16-! s16 <c''' d'''>16-! s16 s4 | % m.26
    g'''16 s16 b'''16 s16 c''''16 s16 fis'''16 s16 | % m.27
    g'''16 s16 b'''16 s16 c''''16 s16 fis'''16 s16 | % m.28
    g'''16 s16 g'''16 s16
    \bar "||"
    \key aes \major
    g'''16 s16 s8 | % m.29
    \oneVoice
    g'''32[\> f'''' ees'''' des''''] c''''32[ bes''' aes''' g'''] f'''32[ ees''' des''' c'''] bes''32[ c''' des''' d'''\!] | % m.30
    \ottava #0

    \voiceOne
    ees'''16 s16 c'''16 s16 ees'''16 s16 c'''16 s16 | % m.31
    ees'''16 s16 c'''16 s16 aes''4->^\markup { \italic "ten." }( | % m.32
    bes''16)-! s16 bes''16-! s16 bes''16-! s16 bes''16-! s16 | % m.33
    c'''4( aes''16)-! s16 s8 | % m.34
    <f'' aes''>8[ <aes'' des'''>8 <des''' f'''>8 <f''' aes'''>8] | % m.35
    <ees''' aes'''>4( ees'''16)-! s16 c'''16-! s16 | % m.36
    c'''16 s16 ees'''16 s16 bes''16 s16 ees'''16 s16 | % m.37
    aes''4.( bes''8 | % m.38
    aes''8[ g''8 f''8 g''8]) | % m.39
    aes''8( c'''4-> bes''8 | % m.40
    aes''8[ g''8 f''8 g''8]) | % m.41
    aes''8[( c'''8 bes''8 g''8]) | % m.42
    aes''8[( c'''8 bes''8 g''8]) | % m.43
    aes''8[( aes''8 c'''8 ees'''8] | % m.44

    \alternative {
      \volta 1 {
        \oneVoice
        <aes'' aes'''>16)\fz ees''32[ d''] ees''32[_\markup { \italic "dim." } e'' f'' fis''] g''32[ aes'' a'' bes''] b''32[ c''' des'''! d'''] | % m.45a
      }
      \volta 2 {
        \oneVoice
        <aes'' aes'''>8\ff <aes' c'' ees'' aes''>8-! <aes c' ees' aes'>8-! r8 | % m.45b
      }
    }
  }
}

upperLow = {
  \clef treble
  \key aes \major
  \time 2/4

  \repeat volta 2 {
    \voiceTwo
    s32 c''32[ ees'' c''] s32 c''32[ ees'' c''] s32 c''32[ ees'' c''] s32 c''32[ ees'' c''] | % m.1
    s32 c''32[ ees'' c''] s32 c''32[ ees'' c''] s32 aes'32[ ees'' aes'] ees''32[ aes' ees'' aes'] | % m.2
    s32 bes'32[ ees'' bes'] s32 bes'32[ ees'' bes'] s32 bes'32[ ees'' bes'] s32 bes'32[ ees'' bes'] | % m.3
    s32 c''32[ ees'' c''] ees''32[ c'' ees'' c''] s32 c''32[ ees'' c''] ees''32[ c'' ees'' c''] | % m.4
    s32 c''32[ ees'' c''] s32 c''32[ ees'' c''] s32 c''32[ ees'' c''] s32 c''32[ ees'' c''] | % m.5
    s32 c''32[ ees'' c''] s32 c''32[ ees'' c''] s32 c''32[ ees'' c''] ees''32[ c'' ees'' c''] | % m.6
    s32 bes'32[ ees'' bes'] s32 bes'32[ ees'' bes'] s32 aes'32[ d'' aes'] s32 aes'32[ d'' aes'] | % m.7
    g'32[_\markup { \italic "dolce." } bes' g' bes'] g'32[ bes' g' bes'] g'32[ bes' g' bes'] g'32[ bes' g' bes'] | % m.8
    f'32[ bes' f' aes'] f'32[ aes' f' aes'] f'32[ aes' f' aes'] f'32[ aes' f' aes'] | % m.9
    g'32[ bes' g' bes'] g'32[ bes' g' bes'] g'32[ bes' g' bes'] g'32[ bes' g' bes'] | % m.10
    f'32[ bes' f' aes'] f'32[ aes' f' aes'] f'32[ aes' f' aes'] f'32[ aes' f' aes'] | % m.11
    g'32[ bes' g' bes'] g'32[ bes' g' bes'] aes'32[ bes' aes' bes'] aes'32[ bes' aes' bes'] | % m.12
    g'32[_\markup { \italic "cresc." } bes' g' bes'] g'32[ bes' g' bes'] aes'32[ bes' aes' bes'] aes'32[ bes' aes' bes'] | % m.13
    g'32[ bes' g' bes'] g'32[ bes' g' bes'] bes'32[ ees'' bes' ees''] ees''32[ g'' ees'' g''] | % m.14
    s2 | % m.15
  }

  \repeat volta 2 {
    s2 | % m.16
    s2 | % m.17
    \voiceTwo
    s32 f'''32[ bes'''! f'''] s32 f'''32[ bes''' f'''] s32 f'''32[ a''' f'''] s32 f'''32[ a''' f'''] | % m.18
    s32 bes''32[ des''' bes''] s32 bes''32[ des''' bes''] s32 bes''32[ des''' bes''] des'''32[ bes'' des''' bes''] | % m.19
    s2 | % m.20
    s2 | % m.21
    s32 c'''32[ ees''' c'''] s32 c'''32[ ees''' c'''] s32 c'''32[ fis''' c'''] s32 fis''32[ c''' fis''] | % m.22
    \bar "||"
    \key g \major
    g'''32[\f d''' b'' g''] s32 d''32[ g'' d''] s32 d''32[ fis'' d''] s32 d''32[ g'' d''] | % m.23
    s32 d''32[ gis'' d''] s32 d''32[ a''! d''] fis''32[ a'' c''' d'''] fis'''32[ a''' c'''' fis'''] | % m.24
    g'''32[ d''' b'' g''] s32 d''32[ g'' d''] s32 d''32[ fis'' d''] s32 d''32[ g'' d''] | % m.25
    s32 d''32[ gis'' d''] s32 d''32[ a''! d''] fis''32[ a'' c''' d'''] fis'''32[ a''' c'''' fis'''] | % m.26
    s32 b''32[ d''' b''] s32 b''32[ d''' b''] s32 a''32[ c''' a''] s32 a''32[ c''' a''] | % m.27
    s32 b''32[ d''' b''] s32 b''32[ d''' b''] s32 a''32[ c''' a''] s32 a''32[ c''' a''] | % m.28
    s32 b''32[ d''' b''] s32\< b''32[ d''' b'']
    \bar "||"
    \key aes \major
    s32 ees'''32[ des''' bes''] g''32[ bes'' des''' ees'''\!] | % m.29
    s2 | % m.30

    s32 c''32[_\markup { \italic "dolce." } ees'' c''] s32 c''32[ ees'' c''] s32 c''32[ ees'' c''] s32 c''32[ ees'' c''] | % m.31
    s32 c''32[ ees'' c''] s32 c''32[ ees'' c''] s32 aes'32[ ees'' aes'] ees''32[ aes' ees'' aes'] | % m.32
    s32 bes'32[ ees'' bes'] s32 bes'32[ ees'' bes'] s32 bes'32[ ees'' bes'] s32 bes'32[ ees'' bes'] | % m.33
    s32 c''32[ ees'' c''] ees''32[ c'' ees'' c''] s32 c''32[ ees'' c''] ees''32[ c'' ees'' c''] | % m.34
    s32 des''32[ f'' des''] s32 f''32[_\markup { \italic "cresc." } aes'' f''] s32 aes''32[ des''' aes''] s32 aes''32[ f''' aes''] | % m.35
    s32\f aes''32[ ees''' aes''] ees'''32[_\markup { \italic "dim." } aes'' ees''' aes''] s32 ees''32[ aes'' ees''] s32 ees''32[ aes'' ees''] | % m.36
    s32\p ees''32[ aes'' ees''] s32 ees''32[ aes'' ees''] s32 des''32[ g'' des''] s32 des''32[ g'' des''] | % m.37
    c''32[_\markup { \italic "dolce." } ees'' c'' ees''] c''32[ ees'' c'' ees''] c''32[ ees'' c'' ees''] c''32[ ees'' c'' ees''] | % m.38
    bes'32[ ees'' bes' des''] bes'32[ des'' bes' des''] bes'32[ des'' bes' des''] bes'32[ des'' bes' des''] | % m.39
    c''32[ ees'' c'' ees''] c''32[ ees'' c'' ees''] c''32[ ees'' c'' ees''] c''32[ ees'' c'' ees''] | % m.40
    bes'32[ ees'' bes' des''] bes'32[ des'' bes' des''] bes'32[ des'' bes' des''] bes'32[ des'' bes' des''] | % m.41
    c''32[ ees'' c'' ees''] c''32[ ees'' c'' ees''] des''32[_\markup { \italic "cresc." } ees'' des'' ees''] des''32[ ees'' des'' ees''] | % m.42
    c''32[ ees'' c'' ees''] c''32[ ees'' c'' ees''] des''32[ ees'' des'' ees''] des''32[ ees'' des'' ees''] | % m.43
    c''32[ ees'' c'' ees''] c''32[ ees'' c'' ees''] ees''32[\< aes'' ees'' aes''] aes''32[ c''' aes'' c'''\!] | % m.44

    \alternative {
      \volta 1 {
        s2 | % m.45a
      }
      \volta 2 {
        s2 | % m.45b
      }
    }
  }
}

lower = {
  \clef bass
  \key aes \major
  \time 2/4

  \repeat volta 2 {
    <aes, aes>8\p-! <aes ees' aes'>8-! <aes, aes>8-! <aes ees' aes'>8-! | % m.1
    <aes, aes>8-! <aes ees' aes'>8-! <c c'>8-! <c' ees'>8-! | % m.2
    <ees, ees>8-! <ees g des'>8-! <ees, ees>8-! <ees g des'>8-! | % m.3
    <aes, aes>8 <ees aes c'>8 <aes, aes>8 <ees aes c'>8 | % m.4
    <aes, aes>8 <aes ees' aes'>8 <aes, aes>8 <aes ees' aes'>8 | % m.5
    <aes, aes>8 <aes ees' aes'>8 <aes, aes>8 <aes ees' aes'>8 | % m.6
    <bes, bes>8 <g bes ees'>8 <bes,, bes,>8 <f bes d'>8 | % m.7
    <ees, ees>8-! <bes, bes>8-! <g, g>8-! <ees, ees>8-! | % m.8
    <bes,, bes,>8\noBeam-! \clef treble bes''16\noBeam r16 bes''16 r16 bes''16 r16 \clef bass | % m.9
    <ees, ees>8-! <bes, bes>8-! <g, g>8-! <ees, ees>8-! | % m.10
    <bes,, bes,>8\noBeam-! \clef treble bes''16\noBeam r16 bes''16 r16 bes''16 r16 \clef bass | % m.11
    <ees, ees>8\noBeam-! \clef treble bes''8\noBeam-! \clef bass <bes,, bes,>8\noBeam-! \clef treble bes''8\noBeam-! \clef bass | % m.12
    <ees, ees>8\noBeam-! \clef treble bes''8\noBeam-! \clef bass <bes,, bes,>8\noBeam-! \clef treble bes''8\noBeam-! \clef bass | % m.13
    <ees, ees>8\f-! <ees ees'>8-! <bes, bes>8-! <g, g>8-! | % m.14
    <ees, ees>16 r16 r8 r4 | % m.15
  }

  \repeat volta 2 {
    <f, f>8\pp-! <c' ees' f'>8-! f8-! <c' ees' f'>8-! | % m.16
    <f, f>8-! <c' ees' f'>8-! f8-! <c' ees' f'>8-! | % m.17
    <bes, bes>8-! <f bes des'>8-! <f, f>8-! <f c' ees'>8-! | % m.18
    <bes, bes>8-! <f bes des'>8-! <bes, bes>8-! <f bes des'>8-! | % m.19
    <ees, ees>8\pp-! <bes des' ees'>8-! ees8-! <bes des' ees'>8-! | % m.20
    <ees, ees>8-! <bes des' ees'>8-! ees8-! <bes des' ees'>8-! | % m.21
    <aes, aes>8-! <aes c' ees'>8-! <aes, aes>8-! <aes c' fis'>8-! | % m.22
    \bar "||"
    \key g \major
    <g, g>8\noBeam \clef treble <g' b'>8[-! d'8-! <g' b'>8]-! \clef bass | % m.23
    <fis, fis>8\noBeam \clef treble <d' a' c''>8\noBeam \clef bass <d, d>8\noBeam \clef treble <d' a' c''>8\noBeam \clef bass | % m.24
    <g, g>8\noBeam \clef treble <g' b'>8[-! d'8-! <g' b'>8]-! \clef bass | % m.25
    <fis, fis>8\noBeam \clef treble <d' a' c''>8\noBeam \clef bass <d, d>8\noBeam \clef treble <d' a' c''>8\noBeam | % m.26
    <g g'>8[-! <d' g' b'>8]-! \clef bass <d d'>8\noBeam \clef treble <d' a' c''>8\noBeam | % m.27
    <g g'>8[-! <d' g' b'>8]-! \clef bass <d d'>8\noBeam \clef treble <d' a' c''>8\noBeam | % m.28
    <g b d' g'>8 r8 \clef bass
    \bar "||"
    \key aes \major
    <g bes des' ees'>4~ | % m.29
    <g bes des' ees'>2 | % m.30

    <aes, aes>8-! <aes ees' aes'>8-! <aes, aes>8-! <aes ees' aes'>8-! | % m.31
    <aes, aes>8-! <aes ees' aes'>8-! <c c'>8-! <c' ees'>8-! | % m.32
    <ees, ees>8-! <g des' ees'>8-! <ees, ees>8-! <g des' ees'>8-! | % m.33
    <aes, aes>8-! <aes c' ees'>8-! <aes, aes>8-! <aes c' ees'>8-! | % m.34
    <des des'>8-! <aes des' f'>8-! <des des'>8-! <aes des' f'>8-! | % m.35
    <aes, aes>8-! <aes c' ees'>8-! <c c'>8-! <aes c' ees'>8-! | % m.36
    <ees ees'>8\noBeam \clef treble <c' ees' aes'>8\noBeam \clef bass <ees, ees>8\noBeam \clef treble <bes des' g'>8\noBeam \clef bass | % m.37
    <aes, aes>8-! <ees ees'>8-! <c c'>8-! <aes, aes>8-! | % m.38
    <ees, ees>8\noBeam-! \clef treble ees'''16\noBeam-! r16 ees'''16-! r16 ees'''16-! r16 \clef bass | % m.39
    <aes, aes>8-! <ees ees'>8-! <c c'>8-! <aes, aes>8-! | % m.40
    <ees, ees>8\noBeam-! \clef treble ees'''16\noBeam r16 ees'''16 r16 ees'''16 r16 \clef bass | % m.41
    <aes, aes>8\noBeam \clef treble ees'''8\noBeam \clef bass <ees, ees>8\noBeam \clef treble ees'''8\noBeam \clef bass | % m.42
    <aes, aes>8\noBeam \clef treble ees'''8\noBeam \clef bass <ees, ees>8\noBeam \clef treble ees'''8\noBeam \clef bass | % m.43
    <aes, aes>8-! <aes, aes>8-! <ees, ees>8-! <c, c>8-! | % m.44

    \alternative {
      \volta 1 {
        <aes,, aes,>16 r16 r8 r4 | % m.45a
      }
      \volta 2 {
        <aes,, aes,>8-! <aes, aes>8-! <aes,, aes,>8-! r8 | % m.45b
      }
    }
  }
}

\score {
  \new PianoStaff <<
    \new Staff = "upper" <<
      \new Voice = "rhHigh" \upperHigh
      \new Voice = "rhLow" \upperLow
    >>
    \new Staff = "lower" \lower
  >>
  \layout {}
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "upper" <<
        \new Voice = "rhHigh" \upperHigh
        \new Voice = "rhLow" \upperLow
      >>
      \new Staff = "lower" \lower
    >>
  }
  \midi {
    \tempo 4 = 96
  }
}
