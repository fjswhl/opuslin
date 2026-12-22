\version "2.26.0"

\header {
  title = "Vier Klavierstücke, Op. 119 — No. 2. Intermezzo"
  composer = "Johannes Brahms (1833-1897)"
  tagline = ##f
}

rhS = \change Staff = "rh"
lhS = \change Staff = "lh"

sostText = \markup { \italic "sost. - - -" }
sveDolce = \markup { \dynamic p \italic " s. v. e dolce" }
moltoPDolce = \markup { \italic "molto " \dynamic p \italic " e dolce" }
piuP = \markup { \italic "più " \dynamic p }
pDim = \markup { \dynamic p \italic " dim." }

global = {
  \key e \minor
  \time 3/4
  \tempo "Andantino un poco agitato" 4 = 84
  \partial 8 s8 |
  s2.*34 |
  % m. 35: 2 beats in E minor, then double bar into E major pickup (beat 3)
  s2 \bar "||" \key e \major \tempo "Andantino grazioso" 4 = 96 s4 |
  s2.*16 |
  \repeat volta 2 {
    s2.*15 |
  }
  \alternative {
    { s2. | }
    { s2. | }
  }
  s2.*4 |
  \bar "||" \key e \minor \tempo "tempo primo" 4 = 84
  s2.*32 |
  \set Timing.measureLength = #(ly:make-moment 2/4)
  s2 \bar "|."
}

rh = {
  \clef treble
  \key e \minor
  \time 3/4
  \set Staff.connectArpeggios = ##t
  % Pickup
  \partial 8 <g' b'>16_\sveDolce\( <g' b'>16( |

  % m. 1
  <e' b'>8) <e' g'>16 <e' g'>16( <d' a'>8) <c' a'>16 <c' a'>16( <e' fis'>8) <dis' a'>16 <dis' a'>16( |
  % m. 2
  <e' b'>8) <e' g'>16 <e' g'>16( <dis' b'>8)\)
  <<
    { \voiceOne cis''4^\sostText( b'8) }
    \new Voice { \voiceTwo <g' b'>16_\sf\> <g' b'>16 <fis' a'>8 <e' g'>16 <e' g'>16\! }
  >> \oneVoice |
  % m. 3
  <e' b'>8( <e' g'>16 <e' g'>16 <d' a'>8 <c' a'>16 <c' a'>16 <e' fis'>8 <dis' a'>16 <dis' a'>16 |
  % m. 4
  <e' b'>8\< <e' g'>16 <e' g'>16 <d'! a'>8 <c' a'>16 <c' a'>16\! <e' b'>8\> <es' g'>16 <es' g'>16\! |
  % m. 5
  <d' a'>8 <c' a'>16 <c' a'>16 <b a'>8)
  <<
    { \voiceOne dis''4( dis''8~\< }
    \new Voice { \voiceTwo <fis' b'>16 <fis' b'>16 r8 \once \override Arpeggio.positions = #'(-2.5 . 3.5) <e' ais'>16\arpeggio <e' ais'>16 }
  >> \oneVoice |
  % m. 6
  <<
    { \voiceOne dis''8 dis''4 <dis'' fis''>4_\sf\!\> <cis''~ fis''~>8 }
    \new Voice {
      \voiceTwo r8
      \once \override Arpeggio.positions = #'(-2 . 3.5) <fis' b'>16\arpeggio <fis'~ b'~>16 <fis' b'>8
      \once \override Arpeggio.positions = #'(-2.5 . 4.5) <e' ais'>16\arpeggio <e'~ ais'~>16 <e' ais'>8
      \once \override Arpeggio.positions = #'(-2.5 . 4.5) <e' ais'>16\arpeggio <e'~ ais'~>16
    }
  >> \oneVoice |
  % m. 7
  <<
    { \voiceOne <cis'' fis''>8) b'8_\p\!( c''!4.) b'8\<( }
    \new Voice { \voiceTwo <e' ais'>8 <dis' fis'>16 <dis' fis'>16 r8 <e' a'!>16 <e' a'!>16 r8 <e' g'>16 <e' g'>16 }
  >> \oneVoice |
  % m. 8
  <<
    { \voiceOne d''!8 c''8 e''8)\! d''4^\sostText\> c''8~\!\( }
    \new Voice { \voiceTwo r8 <e' a'>16 <e' a'>16 r8 <e' b'>16 <e'~ b'~>16 <e' b'>8 <dis' a'>16 <dis'~ a'~>16 }
  >> \oneVoice |
  % m. 9
  <dis' a' c''>8 <e' g'>16 <e' g'>16( <d'! a'>8) <c' a'>16 <c' a'>16( <e' fis'>8) <dis' a'>16 <dis' a'>16( |
  % m. 10
  <e' b'>8) <e' g'>16 <e' g'>16( <dis' b'>8)\)
  <<
    { \voiceOne cis''4^>( b'8~) }
    \new Voice { \voiceTwo <g' b'>16\> <g' b'>16 <fis' a'>8 <e' g'>16 <e' g'>16\! }
  >> \oneVoice |
  % m. 11
  <e' b'>8\( <e' g'>16 <e' g'>16 <d'! a'>8 <c' a'>16 <c' a'>16 <e' fis'>8 <dis' a'>16 <dis' a'>16( |
  % m. 12
  <g' c''>8) <e' cis''>16\< <e' cis''>16( <a' d''>8)
  <<
    { \voiceOne dis''4 e''8~\! }
    \new Voice {
      \voiceTwo
      \once \override Arpeggio.positions = #'(-2 . 3.5) <fis' a' c''!>16\arpeggio <fis'~ a'~ c''~>16 <fis' a' c''>8
      \once \override Arpeggio.positions = #'(-1.5 . 4) <gis' b' d''!>16_\fp\arpeggio <gis'~ b'~ d''~>16
    }
  >> \oneVoice |
  % m. 13 (triplets)
  <<
    { \voiceOne \tuplet 3/2 { e''8 f''!8 c''8~ } \tuplet 3/2 { c''8 d''8 c''8~ } \tuplet 3/2 { c''8 b'8 d''8~ } }
    \new Voice { \voiceTwo \omit TupletNumber \omit TupletBracket \tuplet 3/2 { <gis' b' d''>8_\piuP a'4~ } \tuplet 3/2 { a'8 g'!8 f'!8~ } \tuplet 3/2 { f'8 a'8 gis'8~ } }
  >> \oneVoice |
  % m. 14
  <<
    { \voiceOne \omit TupletNumber \omit TupletBracket \tuplet 3/2 { d''8 f''!8 b'8~ } \tuplet 3/2 { b'8 d''8 c''8 } \tuplet 3/2 { a'4.~ } }
    \new Voice { \voiceTwo \omit TupletNumber \omit TupletBracket \tuplet 3/2 { gis'8 a'4~ } \tuplet 3/2 { a'8 g'!8 f'!8 } \tuplet 3/2 { g'4\< gis'8~\! } }
  >> \oneVoice |
  % m. 15
  <<
    { \voiceOne \omit TupletNumber \omit TupletBracket \tuplet 3/2 { a'8\) a''8( d''8~ } \tuplet 3/2 { d''8 g''8 f''!8~ } \tuplet 3/2 { f''8 d''4~ } }
    \new Voice { \voiceTwo \omit TupletNumber \omit TupletBracket \tuplet 3/2 { gis'8\> a'4~\! } \tuplet 3/2 { a'8 b'8 a'8~ } \tuplet 3/2 { a'8 c''8 b'8~ } }
  >> \oneVoice |
  % m. 16
  <<
    { \voiceOne \omit TupletNumber \omit TupletBracket \tuplet 3/2 { d''8 f''!8 e''8~ } \tuplet 3/2 { e''8 c''4~ } \tuplet 3/2 { c''8) e''8( d''8 } }
    \new Voice { \voiceTwo \omit TupletNumber \omit TupletBracket \tuplet 3/2 { b'8 a'8 g'8~ } \tuplet 3/2 { g'8\< b'8 a'8~ } \tuplet 3/2 { a'8 g'8 f'!8\! } }
  >> \oneVoice |
  % m. 17
  <<
    { \voiceOne c''4 b'4) }
    \new Voice { \voiceTwo a'8\> aes'8 g'8 f'!8\! }
  >> \oneVoice r8 r16 <c' g' bes'>16_\pp( |
  % m. 18
  r16 <c' bes' des''>16[ r16 <c' f'! aes'>16 r16 <es' g' bes'>16 r16 <des' f' aes'>16 r16 <e'! g'>16) r16 <e' g' c''>16]( |
  % m. 19
  r16 <f'! des''>16[ r16 <f' aes'>16 r16 <e' g' c''>16])
  <<
    { \voiceOne r16 e''16~^>\( e''4~ }
    \new Voice { \voiceTwo r16 <e' g'>16[\< r16 <fis' a'!>16\!\> r16 <g' b'!>16]\! }
  >> \oneVoice |
  % m. 20
  <<
    { \voiceOne e''8 s8 s2 }
    \new Voice { \voiceTwo r16 <g' b'>16[ r16 <e' g'>16 r16 <e' g' b'>16 r16 <c' e' a'>16 r16 <b e' fis'>16 r16 <dis' fis' b'>16] }
  >> \oneVoice |
  % m. 21
  r16 <e' b'>16[\) r16 <e' g'>16 r16 <dis' a'>16]
  <<
    { \voiceOne r16 dis''4^>\<( dis''16~ }
    \new Voice { \voiceTwo r16 <dis' b'>8 <dis' b'>8 <dis'~ b'~>16 }
  >> \oneVoice |
  % m. 22
  <<
    { \voiceOne dis''8. dis''8 <dis'' fis''>4^\sostText_\f\!\> <cis''~ fis''~>8.\! }
    \new Voice { \voiceTwo <dis' b'>16 <dis' b'>8 <dis' b'>8 \once \override Arpeggio.positions = #'(-2.5 . 4.5) <e' ais'>8\arpeggio <e' ais'>8 <e' ais'>8 <e'~ ais'~>16 }
  >> \oneVoice |
  % m. 23
  <<
    { \voiceOne <cis'' fis''>8) b'8_\f( g'4.) b'8 }
    \new Voice { \voiceTwo <e' ais'>8 <b dis'>16 <b dis'>16 r8 <ais cis'>16 <ais cis'>16 r8 <b dis'>16 <b dis'>16 }
  >> \oneVoice |
  % m. 24
  <<
    { \voiceOne a'!8 g'4 fis'4 e'8 }
    \new Voice { \voiceTwo r8 <ais cis'>16 <ais cis'>16 r8 <ais cis'>16 <ais cis'>16 r8 <ais cis'>16 <ais cis'>16 }
  >> \oneVoice |
  % m. 25
  <<
    { \voiceOne r8 b'8_\f dis''4. b'8( }
    \new Voice { \voiceTwo r8 <b dis'>16 <b dis'>16 r8 <e' gis' a'>16 <e' gis' a'>16 r8 <dis' fis'>16 <dis' fis'>16 }
  >> \oneVoice |
  % m. 26
  <<
    { \voiceOne dis''8 cis''8 fis''8) e''4 b'8~ }
    \new Voice { \voiceTwo r8 <e' gis' a'>16 <e' gis' a'>16 r8 <gis' a' cis''>16 <gis' a' cis''>16 r8 <fis' a'>16 <fis'~ a'~>16 }
  >> \oneVoice |
  % m. 27
  <<
    { \voiceOne b'8 c''8( b'8 a'8) fis'4~ }
    \new Voice { \voiceTwo <fis' a'>8\> a'8 g'!8 fis'8\! e'4~_\pDim }
  >> \oneVoice |
  % m. 28
  <<
    { \voiceOne fis'8 g'8( fis'4.) b'8_\pp( }
    \new Voice { \voiceTwo e'4 dis'4. g'8 }
  >> \oneVoice |
  % m. 29
  <<
    { \voiceOne b'8 g'8 a'8 a'8 fis'8) a'8( }
    \new Voice { \voiceTwo e'8 e'8 d'!8 c'8 e'8 dis'8 }
  >> \oneVoice |
  % m. 30
  <<
    { \voiceOne b'8\< g'8 c''8 b'8 a'8) d''8( }
    \new Voice { \voiceTwo fis'8 e'8 fis'8 e'8 g'8 fis'8 }
  >> \oneVoice |
  % m. 31
  <<
    { \voiceOne c''8 a'8 e''8 d''8 cis''8)\! }
    \new Voice { \voiceTwo a'8 g'8 b'8 a'8 fis'8 }
  >> \oneVoice <b' a''>8_\f( |
  % m. 32
  <b' g''>8 <a' dis''>8 <gis' e''>8 <g'! ais'>8 <fis' b'>8 <b a'!>8) |
  % m. 33
  <<
    { \voiceOne <b gis'>2\> <ais dis' g'!>4~ }
    \new Voice { \voiceTwo e'4~ e'4 s4 }
  >> \oneVoice |
  % m. 34
  <<
    { \voiceOne <ais cis' g'>4 <b fis'>2~ }
    \new Voice { \voiceTwo s4 e'2 }
  >> \oneVoice |
  % m. 35 (split bar: 2 beats in E minor -> double bar -> E major pickup beat 3)
  <<
    { \voiceOne <b fis'>2\!\p }
    \new Voice { \voiceTwo dis'2 }
  >> \oneVoice
  \bar "||" \key e \major
  b'4( |

  % === B SECTION: Andantino grazioso (E major, m. 36-72) ===
  % m. 36
  <<
    { \voiceOne cis''4. a'8 b'4 }
    \new Voice { \voiceTwo gis'2_\moltoPDolce s4 }
  >> \oneVoice |
  % m. 37
  <<
    { \voiceOne b'4. gis'8 cis''4 }
    \new Voice { \voiceTwo fis'2 s4 }
  >> \oneVoice |
  % m. 38
  <<
    { \voiceOne cis''4. a'8 b'4 }
    \new Voice { \voiceTwo gis'2 s4 }
  >> \oneVoice |
  % m. 39
  <fis' b' dis''>2) <gis' b'>4( |
  % m. 40
  <<
    { \voiceOne gis''4. dis''8 <fis' ais' fis''>4 }
    \new Voice { \voiceTwo <gis' b'>2 s4 }
  >> \oneVoice |
  % m. 41
  <e' cis'' e''>4. gis'8 <g'! dis''>4) |
  % m. 42
  <e' ais' cis''>4.\>( fis'8~ <fis' b'>4)\! |
  % m. 43
  <<
    { \voiceOne cis''4.\>( fis'8\! <b' b''>4) }
    \new Voice { \voiceTwo <e' a'!>2 s4 }
  >> \oneVoice |
  % m. 44
  <<
    { \voiceOne cis'''4._\markup { \italic "teneramente" }( a''8 <e'' b''>4 }
    \new Voice { \voiceTwo e''4. s8 s4 }
    \new Voice { \voiceFour \once \override NoteColumn.force-hshift = #0.8 gis''2 s4 }
  >> \oneVoice |
  % m. 45
  <<
    { \voiceOne b''4. gis''8 <dis'' cis'''>4 }
    \new Voice { \voiceTwo dis''4. s8 s4 }
    \new Voice { \voiceFour \once \override NoteColumn.force-hshift = #0.8 fis''2 s4 }
  >> \oneVoice |
  % m. 46
  <<
    { \voiceOne cis'''4. a''8 <e'' b''>4 }
    \new Voice { \voiceTwo e''4. s8 s4 }
    \new Voice { \voiceFour \once \override NoteColumn.force-hshift = #0.8 gis''2 s4 }
  >> \oneVoice |
  % m. 47
  <fis'' b'' dis'''>2) <b' b''>4( |
  % m. 48
  <gis'' b'' gis'''>4. dis'''8 <fis'' ais'' fis'''>4 |
  % m. 49
  <e'' cis''' e'''>4. gis''8 <dis'' g''! dis'''>4) |
  % m. 50
  <cis'' e'' ais'' cis'''>4.( fis''8 <b' b''>4~ |
  % m. 51
  <b' b''>4. fis''8 <b' b''>4~) |

  % m. 52-66 (volta repeat)
  \repeat volta 2 {
    % m. 52
    <b' b''>4.\<( e''8 <a'! a''!>4~)\! |
    % m. 53
    <a' a''>8\> <fis'' fis'''>8( <e'' e'''>8 c'''!8 gis''8 a''8~)\! |
    % m. 54
    <a' a''>4.\<( d''!8 <g'! g''!>4~)\! |
    % m. 55
    <g' g''>8\> <e'' e'''>8( <d''! d'''!>8 b''8 fis''8 g''!8~)\! |
    % m. 56
    <g'! g''>4._\markup { \italic "cresc." }^> cis''8( eis''8 fis''8~ |
    % m. 57
    <fis' fis''>4.)^> b'8( <a'! a''!>8 <g'! g''!>8~) |
    % m. 58
    <g' g''>4\< cis''8( <g'! g''!>8 <fis' fis''>8 b'8 |
    % m. 59
    <e' e''>8 b'8\!\> <d'! d''!>8 a'8 <bis bis'>8 a'8)\! |
    % m. 60
    <cis' cis''>4._\markup { \italic "dolce" }( gis'8 <b b'>4 |
    % m. 61
    <a a'>4. <c'! fis'>8 <b b'>4 |
    % m. 62
    <cis''! cis'''>4. a''8 <b' b''>4)\< |
    % m. 63
    <<
      { \voiceOne <a'' dis'''!>2(\! <b' b''>4) }
      \new Voice { \voiceTwo dis''!4.\< <cis'' cis'''>8\!\> <gis'' b''>8 <fis'' a''>8\! }
    >> \oneVoice |
    % m. 64
    <gis'' b'' gis'''>4.( d'''!8 <fis'' bis'' fis'''>4) |
    % m. 65
    <cis'' a'' cis'''>4.( <e'' e'''>8 <c''! a'' c'''!>4) |
    % m. 66
    <e'' gis'' e'''>4.( b''8 <a' dis'' a''>8 fis''8) |
  }
  \alternative {
    {
      % m. 67 (1st ending)
      <e' gis' e''>4.( gis''8 <b' e'' b''>4~) |
    }
    {
      % m. 68 (2nd ending)
      <e' gis' e''>2 b'4( |
    }
  }
  % m. 69
  <<
    { \voiceOne cis''4. a'8 b'4~ }
    \new Voice { \voiceTwo s2 e'4~_> }
  >> \oneVoice |
  % m. 70
  <<
    { \voiceOne b'4^\markup { \italic "dim." } cis''4 a'4 }
    \new Voice { \voiceTwo e'2 b4~_> }
  >> \oneVoice |
  % m. 71
  <<
    { \voiceOne b'2^\markup { \italic "poco rit. - - -" }\> cis''4 }
    \new Voice { \voiceTwo b4 s2 }
  >> \oneVoice |
  % m. 72
  gis'2) <g'! b'>8^\markup { \italic "in tempo" }_\p\!( <g' b'>8 |

  % === A' REPRISE (E minor, m. 73-100) ===
  \bar "||" \key e \minor
  % m. 73
  <e' b'>8) <e' g'>16 <e' g'>16( <d' a'>8) <c' a'>16 <c' a'>16( <e' fis'>8) <dis' a'>16 <dis' a'>16( |
  % m. 74
  <e' b'>8) <e' g'>16 <e' g'>16( <dis' b'>8)
  <<
    { \voiceOne cis''4^>( b'8~) }
    \new Voice { \voiceTwo <g' b'>16_\sf\> <g' b'>16 <fis' a'>8 <e' g'>16 <e' g'>16\! }
  >> \oneVoice |
  % m. 75
  <e' b'>8\( <e' g'>16 <e' g'>16( <d'! a'>8) <c' a'>16 <c' a'>16( <e' fis'>8) <dis' a'>16\< <dis' a'>16(\! |
  % m. 76 (new bar in reprise)
  <g' c''>8)\)\< <e' cis''>16 <e' cis''>16(\! <a' d''>8)\> a'4\! <dis' b'>16 <dis' b'>16( |
  % m. 77
  <g' c''!>8) <e' cis''>16\< <e' cis''>16( <a' d''>8)
  <<
    { \voiceOne dis''4 e''8~\! }
    \new Voice {
      \voiceTwo
      \once \override Arpeggio.positions = #'(-2 . 3.5) <fis' a' c''!>16\arpeggio <fis'~ a'~ c''~>16 <fis' a' c''>8
      \once \override Arpeggio.positions = #'(-1.5 . 4) <gis' b' d''!>16_\fp\arpeggio <gis'~ b'~ d''~>16
    }
  >> \oneVoice |
  % m. 78 (8 16 16 rhythm replacing triplets!)
  <<
    { \voiceOne e''8( f''!16 c''16~ c''8 d''16 c''16~ c''8 b'16 d''16~ }
    \new Voice { \voiceTwo <gis' b' d''>8_\piuP a'4 g'!16 f'!16~ f'8 a'16 gis'16~ }
  >> \oneVoice |
  % m. 79
  <<
    { \voiceOne d''8 f''!16 b'16~ b'8 d''16 c''16 a'4~ }
    \new Voice { \voiceTwo gis'8 a'8~ a'8 g'!16 f'!16 g'8\< gis'8~\! }
  >> \oneVoice |
  % m. 80
  <<
    { \voiceOne a'8) a''16( d''16~ d''8 g''16 f''!16~ f''8 d''8~ }
    \new Voice { \voiceTwo gis'8\> a'8~\! a'8 b'16 a'16~ a'8 c''16 b'16~ }
  >> \oneVoice |
  % m. 81
  <<
    { \voiceOne d''8 f''!16 e''16~ e''8 c''8~ c''8 e''16 d''16 }
    \new Voice { \voiceTwo b'8 a'16 g'16~ g'8 b'16 a'16~ a'8\< g'16 f'!16\! }
  >> \oneVoice |
  % m. 82
  <<
    { \voiceOne c''4 b'4) }
    \new Voice { \voiceTwo a'8\> aes'8 g'8 f'!8\! }
  >> \oneVoice r8 r16 <c' g' bes'>16_\pp( |
  % m. 83 (= m. 18)
  r16 <c' bes' des''>16[ r16 <c' f'! aes'>16 r16 <es' g' bes'>16 r16 <des' f' aes'>16 r16 <e'! g'>16) r16 <e' g' c''>16]( |
  % m. 84 (= m. 19)
  r16 <f'! des''>16[ r16 <f' aes'>16 r16 <e' g' c''>16])
  <<
    { \voiceOne r16 e''16~^>\( e''4~ }
    \new Voice { \voiceTwo r16 <e' g'>16[\< r16 <fis' a'!>16\!\> r16 <g' b'!>16]\! }
  >> \oneVoice |
  % m. 85 (= m. 20)
  <<
    { \voiceOne e''8 s8 s2 }
    \new Voice { \voiceTwo r16 <g' b'>16[ r16 <e' g'>16 r16 <e' g' b'>16 r16 <c' e' a'>16 r16 <b e' fis'>16 r16 <dis' fis' b'>16] }
  >> \oneVoice |
  % m. 86 (= m. 21)
  r16 <e' b'>16[\) r16 <e' g'>16 r16 <dis' a'>16]
  <<
    { \voiceOne r16 dis''4^>\<( dis''16~ }
    \new Voice { \voiceTwo r16 <dis' b'>8 <dis' b'>8 <dis'~ b'~>16 }
  >> \oneVoice |
  % m. 87 (= m. 22)
  <<
    { \voiceOne dis''8. dis''8 <dis'' fis''>4^\sostText_\f\!\> <cis''~ fis''~>8.\! }
    \new Voice { \voiceTwo <dis' b'>16 <dis' b'>8 <dis' b'>8 \once \override Arpeggio.positions = #'(-2.5 . 4.5) <e' ais'>8\arpeggio <e' ais'>8 <e' ais'>8 <e'~ ais'~>16 }
  >> \oneVoice |
  % m. 88 (= m. 23)
  <<
    { \voiceOne <cis'' fis''>8) b'8_\f( g'4.) b'8 }
    \new Voice { \voiceTwo <e' ais'>8 <b dis'>16 <b dis'>16 r8 <ais cis'>16 <ais cis'>16 r8 <b dis'>16 <b dis'>16 }
  >> \oneVoice |
  % m. 89 (= m. 24)
  <<
    { \voiceOne a'!8 g'4 fis'4 e'8 }
    \new Voice { \voiceTwo r8 <ais cis'>16 <ais cis'>16 r8 <ais cis'>16 <ais cis'>16 r8 <ais cis'>16 <ais cis'>16 }
  >> \oneVoice |
  % m. 90 (= m. 25)
  <<
    { \voiceOne r8 b'8_\f dis''4. b'8( }
    \new Voice { \voiceTwo r8 <b dis'>16 <b dis'>16 r8 <e' gis' a'>16 <e' gis' a'>16 r8 <dis' fis'>16 <dis' fis'>16 }
  >> \oneVoice |
  % m. 91 (= m. 26)
  <<
    { \voiceOne dis''8 cis''8 fis''8) e''4 b'8~ }
    \new Voice { \voiceTwo r8 <e' gis' a'>16 <e' gis' a'>16 r8 <gis' a' cis''>16 <gis' a' cis''>16 r8 <fis' a'>16 <fis'~ a'~>16 }
  >> \oneVoice |
  % m. 92 (= m. 27)
  <<
    { \voiceOne b'8 c''8( b'8 a'8) fis'4~ }
    \new Voice { \voiceTwo <fis' a'>8\> a'8 g'!8 fis'8\! e'4~_\pDim }
  >> \oneVoice |
  % m. 93 (= m. 28)
  <<
    { \voiceOne fis'8 g'8( fis'4.) b'8_\pp( }
    \new Voice { \voiceTwo e'4 dis'4. g'8 }
  >> \oneVoice |
  % m. 94 (= m. 29)
  <<
    { \voiceOne b'8 g'8 a'8 a'8 fis'8) a'8( }
    \new Voice { \voiceTwo e'8 e'8 d'!8 c'8 e'8 dis'8 }
  >> \oneVoice |
  % m. 95 (= m. 30)
  <<
    { \voiceOne b'8\< g'8 c''8 b'8 a'8) d''8( }
    \new Voice { \voiceTwo fis'8 e'8 fis'8 e'8 g'8 fis'8 }
  >> \oneVoice |
  % m. 96 (= m. 31)
  <<
    { \voiceOne c''8 a'8 e''8 d''8 cis''8)\! }
    \new Voice { \voiceTwo a'8 g'8 b'8 a'8 fis'8 }
  >> \oneVoice <b' a''>8_\f( |
  % m. 97 (= m. 32)
  <b' g''>8 <a' dis''>8 <gis' e''>8 <g'! ais'>8 <fis' b'>8 <b a'!>8) |
  % m. 98 (= m. 33)
  <<
    { \voiceOne <b gis'>2\> <ais dis' g'!>4~ }
    \new Voice { \voiceTwo e'4~ e'4 s4 }
  >> \oneVoice |
  % m. 99 (= m. 34)
  <<
    { \voiceOne <ais cis' g'>4 <b fis'>2~ }
    \new Voice { \voiceTwo s4 e'2~ }
  >> \oneVoice |
  % m. 100 (full 3/4 bar leading into E major coda)
  <<
    { \voiceOne <b fis'>2\! b'4( }
    \new Voice { \voiceTwo e'4( dis'4 cis'4)_\pp }
  >> \oneVoice |

  % === E MAJOR CODA (still 1-sharp key sig, m. 101-105) ===
  % m. 101
  <<
    { \voiceOne cis''4. a'8 b'4~ }
    \new Voice { \voiceTwo \once \override Arpeggio.positions = #'(-4.5 . 2) <b e' gis'>4\arpeggio r4 e'4~_> }
  >> \oneVoice |
  % m. 102
  <<
    { \voiceOne b'4 cis''4 gis'4 }
    \new Voice { \voiceTwo e'2 b4~_> }
  >> \oneVoice |
  % m. 103
  <<
    { \voiceOne b'2^\markup { \italic "dim. rit. - - -" } cis''4 }
    \new Voice { \voiceTwo b4. s4. }
  >> \oneVoice |
  % m. 104-105
  <<
    { \voiceOne s2 b'4~ | \set Timing.measureLength = #(ly:make-moment 2/4) b'2)\fermata | }
    \new Voice { \voiceTwo gis'2.~\> | \set Timing.measureLength = #(ly:make-moment 2/4) gis'2\! | }
  >> \oneVoice
}

lh = {
  \clef bass
  \key e \minor
  \time 3/4
  % Pickup
  \partial 8 r8 |

  % m. 1
  <e g>16(-. <e g>16)-. r8 <a, c>16(-. <a, c>16)-. r8 <b, b>16(-. <b, b>16)-. r8 |
  % m. 2
  <e g>16 <e g>16 r8 <b, fis>16 <b, fis>16 r8 b16 b16 r8 |
  % m. 3
  <e g>16 <e g>16 r8 <a, e>16 <a, e>16 r8 <b, b>16 <b, b>16 r8 |
  % m. 4
  <e g>16 <e g>16 r8 <a, e>16 <a, e>16 r8 <b, g>16 <b, g>16 r8 |
  % m. 5
  <d fis>16 <d fis>16 r8 <dis fis>16 <dis fis>16 r8 <fis, fis>16 <fis, fis>16 r8 |
  % m. 6
  <b, fis>16 <b, fis>16 r8 <fis, fis>16 <fis, fis>16 r8 <fis,, fis,>16 <fis,, fis,>16 r8 |
  % m. 7
  <b,, b,>16 <b,, b,>16 r8 <fis, fis>16 <fis, fis>16 r8 <b, fis>16 <b, fis>16 r8 |
  % m. 8
  <fis a>16 <fis a>16 r8 <a, fis>16 <a, fis>16 r8 <fis a>16 <fis a>16 r8 |
  % m. 9
  <e g>16 <e g>16 r8 <a, c>16 <a, c>16 r8 <b, b>16 <b, b>16 r8 |
  % m. 10
  <e g>16 <e g>16 r8 <b, fis>16 <b, fis>16 r8 b16 b16 r8 |
  % m. 11
  <e g>16 <e g>16 r8 <a, e>16 <a, e>16 r8 <b, b>16 <b, b>16 r8 |
  % m. 12
  <e g>16 <e g>16 r8 <fis a>16 <fis a>16 r8 <e b>16 <e b>16 r8 |
  % m. 13
  \tuplet 3/2 { a8( c'8) r8 } \tuplet 3/2 { d8( a8) r8 } \tuplet 3/2 { e8( d'8) r8 } |
  % m. 14
  \omit TupletNumber \omit TupletBracket
  \tuplet 3/2 { b8( d'8) r8 } \tuplet 3/2 { e8( b8) r8 } \tuplet 3/2 { a8( e'8 d'8 } |
  % m. 15
  \tuplet 3/2 { c'8 e'8) r8 } \tuplet 3/2 { f!8( d'8) r8 } \tuplet 3/2 { g8( f'!8) r8 } |
  % m. 16
  \tuplet 3/2 { e8( c'8) r8 } \tuplet 3/2 { f!8( d'8) r8 } \tuplet 3/2 { d8( b8) r8 } |
  % m. 17
  \tuplet 3/2 { f!8( d'8 f'!8 } \tuplet 3/2 { g8 d'8 c'8) } r8 c,8( |
  \undo \omit TupletNumber \undo \omit TupletBracket
  % m. 18
  <c bes>8 <c aes>8 <c g>8 <c f!>8 <c c'>8) <b c'>8( |
  % m. 19
  <bes c'>8 <f! c'>8 <c c'>8) <b,! e>8( <a, c>8 <e, b,>8 |
  % m. 20
  <b,, b,>8 <b,, b,>8 <b,, b,>8 <b,, b,>8 <b,, b,>8) <b, b>8( |
  % m. 21
  <b, g>8 <b, e>8 <b, b>8 <ais, ais>8 <gis, gis>8 <dis, dis>8 |
  % m. 22
  <b,, b,>8 <g,,! g,!>8 <fis,, fis,>4) <fis, fis>4 |
  % m. 23
  <b,, b,>16 <b,, b,>16 r8 <e, b,>16 <e, b,>16 r8 <b,, b,>16 <b,, b,>16 r8 |
  % m. 24
  <e, b,>16 <e, b,>16 r8 <fis, b,>16 <fis, b,>16 r8 <g, b,>16 <g, b,>16 r8 |
  % m. 25
  <b, fis>16 <b, fis>16 r8 <e, b,>16 <e, b,>16 r8 <b,, b,>16 <b,, b,>16 r8 |
  % m. 26
  <e, b,>16 <e, b,>16 r8 <b, e>16 <b, e>16 r8 <e, b,>16 <e, b,>16 r8 |
  % m. 27
  <<
    { \voiceOne s2 r8 c'!8~( }
    \new Voice { \voiceTwo <b,, b,>16 <b,, b,>16 <b,, b,>4. b,4~ }
  >> \oneVoice |
  % m. 28
  <<
    { \voiceOne c'4. ais8 a!4) }
    \new Voice { \voiceTwo b,2. }
  >> \oneVoice |
  % m. 29
  r16 e,16[( b,16 g16] a,16[ c16 e16
  <<
    { \voiceTwo b,16 a16 fis16]) }
    \new Voice { \voiceOne b,8 s16 }
  >> \oneVoice r8 |
  % m. 30
  r16 e,16[( b,16 g16] \once \override Beam.positions = #'(-5 . -3.5) c,16[ e16 a16
  <<
    { \voiceTwo d16 c'16 a16]) }
    \new Voice { \voiceOne d8 s16 }
  >> \oneVoice r8 |
  % m. 31
  r16 g,16[( d16 b16] a,16[ e16 cis'16 b,16 a16 dis'16]) r8 |
  % m. 32
  <<
    { \voiceOne r8 b8( c'8 cis'8 d'8 dis'8) }
    \new Voice { \voiceTwo e,4 e4 e4 }
  >> \oneVoice |
  % m. 33
  e,16( b,16 e16 gis16) r4 e,16( cis16 e16 g!16) |
  % m. 34
  r4 b,,8( fis,8
  <<
    { \voiceOne b,8 fis8 }
    \new Voice { \voiceTwo b,4~ }
  >> \oneVoice |
  % m. 35 (split bar)
  <b, a!>2)
  \bar "||" \key e \major
  r4 |

  % === B SECTION: Andantino grazioso (E major, m. 36-72) ===
  % m. 36
  e,8( b,8 gis8 b8 <gis e'>4) |
  % m. 37
  e,8( b,8 fis8 b8 <a dis'>4) |
  % m. 38
  e,8( b,8 gis8 b8 <gis e'>4) |
  % m. 39
  e,8( b,8 fis8 b8 <a dis'>4) |
  % m. 40
  e,8( b,8 gis8 cis'8 <fis ais cis'>4) |
  % m. 41
  b,,8( fis,8 e8 cis'8 <dis g!>4) |
  % m. 42
  fis,8( fis8 ais8 e'8 <fis dis'>4) |
  % m. 43
  b,,8( b,8 fis8 b8 <a! dis'>4) |
  % m. 44
  e,8( b,8 gis8 b8 <gis e'>4) |
  % m. 45
  e,8( b,8 fis8 b8 <a dis'>4) |
  % m. 46
  e,8( b,8 gis8 b8 <gis e'>4) |
  % m. 47
  e,8( b,8 fis8 b8 <a dis'>4) |
  % m. 48
  e,8( b,8 gis8 cis'8 <fis ais cis'>4) |
  % m. 49
  b,,8( fis,8 e8 cis'8 <dis g!>4) |
  % m. 50
  fis,8( fis8 ais8 e'8 <fis dis'>4) |
  % m. 51
  b,,8( fis,8 b,8 dis8 b4) |

  % m. 52-66 (volta repeat)
  \repeat volta 2 {
    % m. 52
    c,!8( c!8 e8 a!8 c'!8) fis'8( |
    % m. 53
    e'8 c'!8 gis8 a8 b8 c'8) |
    % m. 54
    d,!8( b,8 d!8 g!8 b8) e'8( |
    % m. 55
    d'!8 b8 fis8 g!8 a8 b8) |
    % m. 56
    e,8( cis8 e8 g!8) r4 |
    % m. 57
    d,!8( b,8 d!8 fis8) r4 |
    % m. 58
    e,8( b,8 e8 d,!8 a,8 d!8) |
    % m. 59
    <g,! b,>8( g!8 <fis, a,>8 fis8 <fis, dis>8 fis8) |
    % m. 60
    <<
      { \voiceOne r8 a8( gis8 eis8 d!8 cis8) }
      \new Voice { \voiceTwo <eis, cis>4\arpeggio s2 }
    >> \oneVoice |
    % m. 61
    <<
      { \voiceOne r8 gis8( fis8 e!8 dis8 cis8) }
      \new Voice { \voiceTwo fis,4 r4 a,4 }
    >> \oneVoice |
    % m. 62
    <<
      { \voiceOne b,8( e8 dis8 b,8 gis,8 e,8) }
      \new Voice { \voiceTwo gis,2 s4 }
    >> \oneVoice |
    % m. 63
    b,,8( b,8) \clef treble
    <<
      { \voiceOne \once \override Beam.positions = #'(3 . 2.5) b8( fis'8 e'8 dis'8) }
      \new Voice { \voiceTwo b4 b4 }
    >> \oneVoice \clef bass |
    % m. 64
    \stemDown <e, b,>8( e8 gis8 b8 \stemNeutral <e gis d'!>4) |
    % m. 65
    a,8( e8 a8 cis'8 <e a e'>4) |
    % m. 66
    <<
      { \voiceOne b,,8( b,8 e8 gis8 fis8 a8) }
      \new Voice { \voiceTwo s2 b,4 }
    >> \oneVoice |
  }
  \alternative {
    {
      % m. 67 (1st ending)
      <e, b,>8( e8 gis8 b8 e'4) |
    }
    {
      % m. 68 (2nd ending)
      <e, b,>8( e8 gis8 b8 e'4) |
    }
  }
  % m. 69
  e,8( b,8 gis8 b8) s4 |
  % m. 70
  e,8( b,8 gis8 b8) s4 |
  % m. 71
  e,8( b,8 gis4) r4 |
  % m. 72
  e,8( b,8 gis4) r4 |

  % === A' REPRISE (E minor, m. 73-100) ===
  \bar "||" \key e \minor
  % m. 73
  <e g>16 <e g>16 r8 <a, c>16 <a, c>16 r8 <b, b>16 <b, b>16 r8 |
  % m. 74
  <e g>16 <e g>16 r8 <b, fis>16 <b, fis>16 r8 b16 b16 r8 |
  % m. 75
  <e g>16 <e g>16 r8 <a, e>16 <a, e>16 r8 <b, b>16 <b, b>16 r8 |
  % m. 76 (new bar with cross-staff descending 16ths)
  <e g>16 <e g>16 r8 <fis a>16 <fis a>16
  \rhS \voiceTwo fis'16( d'16 \lhS \oneVoice a16 fis16 a,16 a16) |
  % m. 77 (new flowing 16th-note LH)
  g16( e16 a,16 a16 fis16 d16 b,16 b16 e16 e'16) r8 |
  % m. 78
  a16( c'16) r8 d16( a16) r8 e16( d'16) r8 |
  % m. 79
  b16( d'16) r8 e16( b16) r8 a16( e'8 d'16 |
  % m. 80
  c'16 e'16) r8 f!16( d'16) r8 g16( f'!16) r8 |
  % m. 81
  e16( c'16) r8 f!16( d'16) r8 d16( b16) r8 |
  % m. 82
  f!16( d'8 f'!16 g16 d'8 c'16) r8 c,8( |
  % m. 83 (= m. 18)
  <c bes>8 <c aes>8 <c g>8 <c f!>8 <c c'>8) <b c'>8( |
  % m. 84 (= m. 19)
  <bes c'>8 <f! c'>8 <c c'>8) <b,! e>8( <a, c>8 <e, b,>8 |
  % m. 85 (= m. 20)
  <b,, b,>8 <b,, b,>8 <b,, b,>8 <b,, b,>8 <b,, b,>8) <b, b>8( |
  % m. 86 (= m. 21)
  <b, g>8 <b, e>8 <b, b>8 <ais, ais>8 <gis, gis>8 <dis, dis>8 |
  % m. 87 (= m. 22)
  <b,, b,>8 <g,,! g,!>8 <fis,, fis,>4) <fis, fis>4 |
  % m. 88 (= m. 23)
  <b,, b,>16 <b,, b,>16 r8 <e, b,>16 <e, b,>16 r8 <b,, b,>16 <b,, b,>16 r8 |
  % m. 89 (= m. 24)
  <e, b,>16 <e, b,>16 r8 <fis, b,>16 <fis, b,>16 r8 <g, b,>16 <g, b,>16 r8 |
  % m. 90 (= m. 25)
  <b, fis>16 <b, fis>16 r8 <e, b,>16 <e, b,>16 r8 <b,, b,>16 <b,, b,>16 r8 |
  % m. 91 (= m. 26)
  <e, b,>16 <e, b,>16 r8 <b, e>16 <b, e>16 r8 <e, b,>16 <e, b,>16 r8 |
  % m. 92 (= m. 27)
  <<
    { \voiceOne s2 r8 c'!8~( }
    \new Voice { \voiceTwo <b,, b,>16 <b,, b,>16 <b,, b,>4. b,4~ }
  >> \oneVoice |
  % m. 93 (= m. 28)
  <<
    { \voiceOne c'4. ais8 a!4) }
    \new Voice { \voiceTwo b,2. }
  >> \oneVoice |
  % m. 94 (= m. 29)
  r16 e,16[( b,16 g16] a,16[ c16 e16
  <<
    { \voiceTwo b,16 a16 fis16]) }
    \new Voice { \voiceOne b,8 s16 }
  >> \oneVoice r8 |
  % m. 95 (= m. 30)
  r16 e,16[( b,16 g16] \once \override Beam.positions = #'(-5 . -3.5) c,16[ e16 a16
  <<
    { \voiceTwo d16 c'16 a16]) }
    \new Voice { \voiceOne d8 s16 }
  >> \oneVoice r8 |
  % m. 96 (= m. 31)
  r16 g,16[( d16 b16] a,16[ e16 cis'16 b,16 a16 dis'16]) r8 |
  % m. 97 (= m. 32)
  <<
    { \voiceOne r8 b8( c'8 cis'8 d'8 dis'8) }
    \new Voice { \voiceTwo e,4 e4 e4 }
  >> \oneVoice |
  % m. 98 (= m. 33)
  e,16( b,16 e16 gis16) r4 e,16( cis16 e16 g!16) |
  % m. 99 (= m. 34)
  r4 b,,8( fis,8
  <<
    { \voiceOne b,8 fis8 }
    \new Voice { \voiceTwo b,4~ }
  >> \oneVoice |
  % m. 100
  <b, a!>2.) |

  % === E MAJOR CODA (m. 101-105) ===
  % m. 101
  e,8(\sustainOn b,8 gis8 b8) s4 |
  % m. 102
  e,8(\sustainOff\sustainOn b,8 e8 gis8) s4 |
  % m. 103
  <<
    { \voiceTwo e,8(\sustainOff\sustainOn b,8 e8 gis8) r4 }
    \new Voice { \voiceOne s4. gis4.^> }
  >> \oneVoice |
  % m. 104-105
  <<
    { \voiceTwo e,,8(\sustainOff\sustainOn e,8 b,8 e8\sustainOff\sustainOn gis8 b8~ |
      \set Timing.measureLength = #(ly:make-moment 2/4)
      <b e'>2)\sustainOff | }
    \new Voice { \voiceOne s4. e4.~^> | \set Timing.measureLength = #(ly:make-moment 2/4) e2\fermata | }
    \new Voice { \voiceThree \stemUp s2 gis4~ | \set Timing.measureLength = #(ly:make-moment 2/4) \once \override NoteColumn.force-hshift = #0 gis2 | }
  >> \oneVoice
}

music = \new PianoStaff <<
  \new Staff = "rh" << \global \rh >>
  \new Staff = "lh" << \global \lh >>
>>

\score {
  \music
  \layout { }
}

\score {
  \unfoldRepeats \music
  \midi {
    \tempo 4 = 84
  }
}
