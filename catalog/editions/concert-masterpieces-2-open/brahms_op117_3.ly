\version "2.26.0"

\header {
  title = "Drei Intermezzi, Op. 117 — No. 3. Intermezzo"
  composer = "Johannes Brahms (1833-1897)"
  tagline = ##f
}

rhS = \change Staff = "right"
lhS = \change Staff = "left"

moltoPSotto = \markup { \italic "molto " \dynamic p \italic " e sotto voce sempre" }
senzaPed = \markup { \italic "senza Ped." }
pLegato = \markup { \dynamic p \italic " legato" }
pSempreSotto = \markup { \dynamic p \italic " sempre sotto voce" }
pSempre = \markup { \dynamic p \italic " sempre" }
pedComePrima = \markup { \italic "Ped. come prima" }
pocoCresc = \markup { \italic "poco cresc." }
ritText = \markup { \italic "rit." }
pocoRitText = \markup { \italic "poco rit." }
ritMoltoText = \markup { \italic "rit. molto ed egualemente" }
dimText = \markup { \italic "dim." }
crescText = \markup { \italic "cresc." }
dolceText = \markup { \italic "dolce" }
lungaText = \markup { \italic "lunga" }
mdText = \markup { \italic "m.d." }
legatoText = \markup { \italic "legato" }

global = {
  \key cis \minor
  \time 2/4
  \tempo "Andante con moto" 4 = 62
  \partial 8 s8 | % m. 0 (pickup)
  s2*40 | % m. 1-40
  \tempo "Poco più lento" 4 = 52
  s2*4 | % m. 41-44
  \set Timing.measureLength = #(ly:make-moment 3/8)
  s4. | % m. 45
  \bar "||"
  \key a \major
  \tempo "Più mosso ed espressivo" 4 = 76
  \repeat volta 2 {
    \set Timing.measureLength = #(ly:make-moment 1/16)
    s16 | % pickup to m. 46
    \set Timing.measureLength = #(ly:make-moment 2/4)
    \set Score.currentBarNumber = #46
    s2*9 | % m. 46-54
    \set Timing.measureLength = #(ly:make-moment 7/16)
    s4 s8. | % m. 55
  }
  \repeat volta 2 {
    \set Timing.measureLength = #(ly:make-moment 1/16)
    s16 | % pickup to m. 56
    \set Timing.measureLength = #(ly:make-moment 2/4)
    \set Score.currentBarNumber = #56
    s2*18 | % m. 56-73
  }
  \alternative {
    {
      s2 | % m. 74a
      \set Timing.measureLength = #(ly:make-moment 7/16)
      s4 s8. | % m. 75a
    }
    {
      \set Timing.measureLength = #(ly:make-moment 2/4)
      \set Score.currentBarNumber = #74
      s2 | % m. 74b
      \set Timing.measureLength = #(ly:make-moment 3/8)
      s4. | % m. 75b
    }
  }
  \bar "||"
  \key cis \minor
  \tempo "Tempo I" 4 = 62
  \set Timing.measureLength = #(ly:make-moment 1/8)
  s8 | % pickup to m. 76
  \set Timing.measureLength = #(ly:make-moment 2/4)
  \set Score.currentBarNumber = #76
  s2*27 | % m. 76-102
  \tempo "Più lento" 4 = 48
  s2*5 | % m. 103-107
  \set Timing.measureLength = #(ly:make-moment 3/8)
  s4. | % m. 108
  \bar "|."
}

rh = {
  \clef treble
  \mergeDifferentlyHeadedOn
  \mergeDifferentlyDottedOn

  % === SECTION A (m. 0-45) ===
  % Page 1, System 1 (m. 0-5)
  cis'16\( -\tweak stencil ##f \p _\moltoPSotto ( dis'16 ) | % m. 0
  e'8 dis'16( e'16) dis'8 cis'16( dis'16)\) | % m. 1
  e'16\( ( dis'16) cis'16( dis'16) cis'8\) e'16\( ( fis'16) | % m. 2
  gis'8 fis'16( gis'16) a'8 gis'16( a'16) | % m. 3
  <<
    {
      \voiceOne
      b'8 gis'16( a'16) fis'8\) gis'16\( e'16 | % m. 4
      \oneVoice <b dis'>8. <a cis'>16 <gis bis>8\) cis'16( dis'16) | % m. 5
    }
    \new Voice {
      \voiceTwo
      s4 s8 <gis cis'>8\> | % m. 4
      s8\! s4. | % m. 5
    }
  >> \oneVoice

  % Page 1, System 2 (m. 6-11)
  <e e'>8\( dis'16( e'16) <dis dis'>8\) cis'16\( ( dis'16) | % m. 6
  <e e'>16( <dis dis'>16) cis'16( dis'16) <cis cis'>8\) e'16\( ( fis'16) | % m. 7
  <gis gis'>8\< fis'16( gis'16) <ais ais'>8 gis'16( ais'16) | % m. 8
  <b b'>8 gis'16( ais'16)\!\) <fis fis'>8\> e'16( cis'16) | % m. 9
  <gis b>8( <fisis ais>8 gis8)\! gis'8 -\tweak stencil ##f \p _\pLegato^\( | % m. 10
  <g! g'!>8 e'8 cis'8 e'8 | % m. 11

  % Page 1, System 3 (m. 12-17)
  <fis fis'>8 dis'8 b8 dis'8 | % m. 12
  <<
    { \voiceOne e'8 dis'16 cis'16 b8 a16 gis!16 }
    \new Voice { \voiceTwo e8[ \lhS \voiceOne dis16 cis16] b,8[ a,16 gis,!16] \rhS }
  >> \oneVoice \clef bass | % m. 13
  <<
    { \voiceOne dis'8 e'8 cis'8 dis'8 }
    \new Voice { \voiceTwo dis8[ e8 \lhS \voiceOne cis8 \rhS \voiceTwo dis8] }
  >> \oneVoice | % m. 14
  <<
    { \voiceOne s8 s8 s8\) \clef treble <gis' gis''>8\( }
    \new Voice { \voiceTwo <e fisis cis'>8[ <dis gis b>8 <cis fisis ais>8 \lhS \voiceOne <b, gis>8] \rhS }
  >> \oneVoice \clef treble | % m. 15
  <a'! a''!>8 <e' e''>8 <cis' cis''>8 <e' e''>8 | % m. 16
  <gis' gis''>8 <dis' dis''>8 <b b'>8 <dis' dis''>8\) | % m. 17

  % Page 1, System 4 (m. 18-22)
  <fis' fis''>8\( <e' e''>16 <dis' dis''>16 <cis' cis''>8 <dis' dis''>16 <e' e''>16\) \clef bass | % m. 18
  <<
    {
      \voiceOne
      r16 <b dis'>16 r16 <b dis'>16 r16 <b cis'>16 r16 <bis dis'>16 | % m. 19
      cis4. \clef treble cis'16( dis'16) | % m. 20
    }
    \new Voice {
      \voiceTwo
      gis8( a8 fis8\> gis8) | % m. 19
      fis8[^( e8 dis8) \lhS \voiceOne cis8]\! \rhS | % m. 20
    }
  >> \oneVoice \clef treble
  <<
    {
      \voiceOne
      <a' cis''>8\( <a' cis''>8 <a' cis''>4 | % m. 21
      <fis' a' cis''>8 <a' cis''>8 <a' cis''>4\) | % m. 22
      % Page 1, System 5 (m. 23-27)
      <e' cis''>8\( <e' cis''>8 <e' cis''>8 <e' cis''>8 | % m. 23
      <fis' dis''>8 <e' cis''>8 <dis' bis'>8 <cis' cis''>8\) | % m. 24
      <dis' b'!>8.\(\> <cis' a'>16 <bis dis' gis'>8\!\) <a' cis''>8\( | % m. 25
      <a' cis''>8 <a' cis''>8 <a' cis''>8 <a' cis''>8\) | % m. 26
      <fis' a' cis''>8\( <a' cis''>8 <a' cis''>8 <a' cis''>8\) | % m. 27
      % Page 2, System 1 (m. 28-30)
      <e' cis''>8\( <e' cis''>8 <e' e''>8 <e' e''>8 | % m. 28
      <fis' dis''>8 <e' cis''>8 <dis' b'>8 <gis gis'>8 | % m. 29
      \oneVoice <gis b dis'>8\) <fisis ais dis'>8( gis8) <gis gis'>8\pp^\( | % m. 30
    }
    \new Voice {
      \voiceTwo
      e'8 -\tweak stencil ##f \p _\pSempreSotto dis'16( e'16) dis'8 cis'16( dis'16) | % m. 21
      fis'16( e'16 dis'16 e'16 dis'8) e'16( fis'16) | % m. 22
      gis'8\< fis'16( gis'16) a'8 gis'16( a'16) | % m. 23
      b'8 gis'16( a'16)\! fis'8 gis'16( e'16) | % m. 24
      e'4 s8 cis'16( dis'16) | % m. 25
      e'8 dis'16( e'16) dis'8 cis'16( dis'16) | % m. 26
      fis'16( e'16 dis'16 e'16 dis'8) e'16( fis'16) | % m. 27
      gis'8\< fis'16( gis'16) ais'8 gis'16( ais'16)\! | % m. 28
      b'8\> gis'16( ais'16) fis'8 e'16( cis'16) | % m. 29
      s4 s8\! s8 | % m. 30
    }
  >> \oneVoice
  <g! g'!>8 e'8 cis'8 e'8 | % m. 31
  <fis fis'>8 dis'8 b8 dis'8 | % m. 32
  <<
    { \voiceOne e'8 dis'16 cis'16 b8 a16 gis!16 }
    \new Voice { \voiceTwo e8[ \lhS \voiceOne dis16 cis16] b,8[ a,16 gis,!16] \rhS }
  >> \oneVoice \clef bass | % m. 33

  % Page 2, System 2 (m. 34-39)
  <<
    { \voiceOne dis'8 e'8 cis'8 dis'8 }
    \new Voice { \voiceTwo dis8[ e8 \lhS \voiceOne cis8 \rhS \voiceTwo dis8] }
  >> \oneVoice | % m. 34
  <<
    { \voiceOne s8 s8 s8\) \clef treble <gis' gis''>8\( }
    \new Voice { \voiceTwo <e fisis cis'>8[ <dis gis b>8 <cis fisis ais>8 \lhS \voiceOne <b, gis>8] \rhS }
  >> \oneVoice \clef treble | % m. 35
  <a'! a''!>8 <e' e''>8 <cis' cis''>8 <e' e''>8 | % m. 36
  <gis' gis''>8 <dis' dis''>8 <b b'>8 <dis' dis''>8 | % m. 37
  <fis' fis''>8 <e' e''>16 <dis' dis''>16 <cis' cis''>8 <dis' dis''>16 <e' e''>16\) | % m. 38
  <<
    { \voiceOne gis'8(^\ritText a'8 fis'8 gis'8) }
    \new Voice { \voiceTwo r16 <gis b dis'>16 r16 <a b dis'>16 r16 <fis b cis'>16 r16 <gis bis dis'>16 }
  >> \oneVoice \clef bass | % m. 39

  % Page 2, System 3 (m. 40-45, Poco più lento)
  <<
    { \voiceOne cis'4. \clef treble <cis' cis''>16(_\p <dis' dis''>16) }
    \new Voice { \voiceTwo fis8[^( e8 dis8) \lhS \voiceOne cis8] \rhS }
  >> \oneVoice \clef treble | % m. 40
  <e' gis' cis'' e''>4.\> <dis' dis''>16(\! <e' e''>16) | % m. 41
  <dis' gis' cis'' dis''>4.\> <cis' cis''>16(\! <dis' dis''>16) | % m. 42
  <<
    { \voiceOne <e' e''>8.(\> <dis' dis''>16\! <cis' cis''>16 <dis' dis''>16 <e' e''>16 <dis' dis''>16) }
    \new Voice { \voiceTwo <gis' cis''>2 }
  >> \oneVoice | % m. 43
  <<
    { \voiceOne <dis' dis''>16(\> <e' e''>16 <dis' dis''>8~_\dimText^\ritText\! <dis' dis''>8. <cis' cis''>16) }
    \new Voice { \voiceTwo <gis' cis''>4 <fis' bis'>4 }
  >> \oneVoice | % m. 44
  <cis' e' gis' cis''>4.^\fermata^\lungaText | % m. 45 (3/8)

  % === SECTION B: A MAJOR (Più mosso ed espressivo, m. 46-75) ===
  % Page 2, Systems 4-5 (First repeat: pickup + m. 46-55)
  \repeat volta 2 {
    <<
      {
        \voiceOne
        e'16~_\p_\dolceText | % pickup to m. 46 (1/16)
        e'8. <f'! f''!>16~ <f' f''>8. e''16~ | % m. 46
        e''8. <b'' b'''>16~ <b'' b'''>8. gis''16~ | % m. 47
        gis''8. <a' a''>16~ <a' a''>8. <c'! c''!>16~ | % m. 48
        <c' c''>2~^> | % m. 49
        <c' c''>4. r16 e'16~ | % m. 50
        e'8. <f'! f''!>16~ <f' f''>8. e''16~ | % m. 51
        e''8. <cis''' cis''''>16~ <cis''' cis''''>8. fis''16~ | % m. 52
        fis''8. <b' b''>16~ <b' b''>8. <b b'>16~ | % m. 53
        \voiceTwo <b b'>4_\p\> <a a'>4 | % m. 54
        <gis gis'>4.\! s16 | % m. 55 (7/16)
      }
      \new Voice {
        \voiceTwo
        e'16( | % pickup to m. 46 (1/16)
        cis'16 e16 cis'16) s16 s8. e''16( | % m. 46
        cis''16 e'16 cis''16) r16 r8. gis''16(\< | % m. 47
        e''16 a'16 e''16) s16 s8. s16\! | % m. 48
        r8_\p dis'8(\< gis'8 a'8)\! | % m. 49
        b'8(\> a'8 fis'8)\! s16 e'16( | % m. 50
        cis'!16 e16 cis'16) s16 s8. e''16( | % m. 51
        cis''16 e'16 cis''16) s16 s8.\< fis''16( | % m. 52
        dis''16 fis'16 dis''16) s16 s8. s16\! | % m. 53
        \voiceOne r8 cis'8(\< e'8 dis'8)\! | % m. 54
        fis'8(\> e'8 d'!8)\! r16 | % m. 55 (7/16)
      }
    >> \oneVoice
  }

  % Page 3, Systems 1-5 (Second repeat: pickup + m. 56-75)
  \repeat volta 2 {
    <<
      {
        \voiceOne
        \clef bass cis'16~ | % pickup to m. 56 (1/16)
        cis'8. \clef treble <d' d''>16~ <d' d''>8. cis''16~ | % m. 56
        cis''8. <e'' e'''>16~ <e'' e'''>8. cis''16~ | % m. 57
        cis''8. ais'16~ ais'4 | % m. 58
        b'8( a'!8 g'!8 eis'8) | % m. 59
        fis'8( gis'8 a'8) bis16 \clef bass cis'16~ | % m. 60
        cis'8. \clef treble <d'! d''!>16~ <d' d''>8. cis''16~ | % m. 61
        cis''8. <d'' d'''>16~ <d'' d'''>8. cis''16~ | % m. 62
        cis''8( d''8 cis''8 d''8 | % m. 63
        dis''8 e''8 cis''8 b'8) | % m. 64
        g'!4(\> fis'8.)\! e'16~ | % m. 65
        e'8. <f'! f''!>16~ <f' f''>8. e''16~ | % m. 66
        e''8. <b'' b'''>16~ <b'' b'''>8. gis''16~ | % m. 67
        gis''8. <a' a''>16~ <a' a''>8. <c'! c''!>16~ | % m. 68
        <c'! c''!>2~^> | % m. 69
        c''4. r16 e'16~ | % m. 70
        e'8. <f'! f''!>16~ <f' f''>8. e''16~ | % m. 71
        e''8. <cis''' cis''''>16~ <cis''' cis''''>8. ais''16~ | % m. 72
        ais''8. <b' b''>16~ <b' b''>8. \clef bass <f! f'!>16~ | % m. 73
      }
      \new Voice {
        \voiceTwo
        cis'16( | % pickup to m. 56 (1/16)
        gis16 cis16 gis16) s16 s8. cis''16( | % m. 56
        g'!16 cis'16 g'16)_\crescText s16 s8. cis''16( | % m. 57
        g'!16 cis'16 g'16) r16\< r8. d'16~\! | % m. 58
        d'16[_\f cis'8 b8 gis!8 \lhS \voiceOne a16~^\mdText] | % m. 59
        a16[ b8 bis8 dis8] \rhS \voiceTwo cis'16(_\p | % m. 60
        gis16 cis16 gis16) s16 s8. cis''16( | % m. 61
        gis'16 cis'16 gis'16) s16 s4 | % m. 62
        g'!16\< e'16 g'16 d'16 g'16 e'16 g'16 d'16\! | % m. 63
        r16_\f fis'8 g'!8\> e'8 cis'16\! | % m. 64
        a8.( b16 c'!8.) e'16( -\tweak stencil ##f \p _\pSempre | % m. 65
        cis'!16 e16 cis'16) s16 s8. e''16( | % m. 66
        cis''16 e'16 cis''16) s16 s8. gis''16( | % m. 67
        e''16 a'16 e''16) s16 s4 | % m. 68
        r8_\pp dis'8(\< gis'8 a'8)\! | % m. 69
        b'8(\> a'8 fis'8)\! s16 e'16(_\p | % m. 70
        cis'!16 e16 cis'16) s16 s8. e''16( | % m. 71
        cis''16 e'16 cis''16) s16 s8.\< ais''16( | % m. 72
        e''16 ais'16 e''16) s16 s8.\! s16 | % m. 73
      }
    >> \oneVoice
  }
  \alternative {
    {
      % 1st ending (m. 74a-75a)
      <<
        {
          \voiceOne
          <f f'>4( <e e'>4 | % m. 74a
          d'4.) s16 | % m. 75a (7/16)
        }
        \new Voice {
          \voiceTwo
          r8_\p ais8\< d'8\> b8\! | % m. 74a
          a!4 gis8 r16 | % m. 75a (7/16)
        }
      >> \oneVoice
    }
    {
      % 2nd ending (m. 74b-75b)
      <<
        {
          \voiceOne
          <f\repeatTie f'\repeatTie>4( <e e'>4 | % m. 74b
          <b d'>4 <a cis'>8)\fermata | % m. 75b (3/8)
        }
        \new Voice {
          \voiceTwo
          r8_\ritText\> ais8 b8 cis'8 | % m. 74b
          e4.\!_\fermata | % m. 75b (3/8)
        }
      >> \oneVoice \clef treble
    }
  }

  % === SECTION A' (Tempo I, m. 76-108) ===
  % Page 4, Systems 1-3 (pickup + m. 76-91)
  <<
    {
      \voiceOne
      fis''8\( | % pickup to m. 76 (1/8)
      <dis'' fis''>8 <ais' cis''>8 <gis' ais'>8 <e' gis'>8 | % m. 76
      <e' gis'>8 <e' fis'>8 <fis' gis'>8\) <e' gis'>8\(^\pocoRitText | % m. 77
      <e' gis'>8 <e' fis'>8 <fis' gis'>8\) gis''8\fermata\( | % m. 78
      <eis'' gis''>8 <cisis'' eis''>8 <b' cisis''>8 <gis' b'>8 | % m. 79
      <gis' b'>8 <gis' ais'>8 <ais' b'>8\) <gis' b'>8^\ritText\( | % m. 80
      % Page 4, System 2 (m. 81-85)
      <gis' b'>8 <gis' ais'>8 <gis' ais'>8\) <ais' cis''>8\fermata\( | % m. 81
      <ais' cis''>8 ais'8 ais'8\) <ais' cis''>8\( | % m. 82
      <fis'! a'! cis''>8 <ais' b'>8 <ais' b'>8\) <ais' b'>8\( | % m. 83
      <e' cis''>8 <e' cis''>8 <e' cis''>8 <e' cis''>8 | % m. 84
      <fis' dis''>8 <e' cis''>8 <dis' bis'>8 <cis' cis''>8\) | % m. 85
      % Page 4, System 3 (m. 86-90)
      <dis' b'!>8.\(\> <cis' a'>16 <bis dis' gis'>8\!\) <a' cis''>8\( | % m. 86
      <a' cis''>8 <a' cis''>8 <a' cis''>8 <a' cis''>8\) | % m. 87
      <fis' a' cis''>8\( <a' cis''>8 <a' cis''>8 <a' cis''>8\) | % m. 88
      <e' cis''>8\( <e' cis''>8 <e' e''>8 <e' e''>8 | % m. 89
      <fis' dis''>8 <e' cis''>8 <dis' b'>8\) <e' gis' b'>16(_\f <ais' cis''>16) | % m. 90
      % Page 4, System 4 (m. 91)
      dis''16( b'16) cis''16( ais'16) fis'16( dis'16) cis'16( dis'16) | % m. 91
    }
    \new Voice {
      \voiceTwo
      ais'16_\pp b'16 | % pickup to m. 76 (1/8)
      gis'16 a'!16 fis'16 gis'16 dis'16 e'16 bis16 cis'16 | % m. 76
      dis'8 bis16 cis'16 dis'8\> b!16 cis'16 | % m. 77
      d'!8 b16 cis'16 d'8\! cisis''16_\pp dis''!16 | % m. 78
      b'16 cis''16 gis'16 ais'16 eis'16 fis'16 cisis'16 dis'16 | % m. 79
      eis'8 cisis'16 dis'16 eis'8\> cis'!16 dis'16 | % m. 80
      e'!8 cis'16 dis'16 e'8\! cis'16(_\p dis'16) | % m. 81
      e'8 dis'16( e'16) dis'8 cis'16( dis'16) | % m. 82
      fis'16( e'16 dis'16 e'16 dis'8) e'16( fis'16) | % m. 83
      gis'8\< fis'16( gis'16) a'8 gis'16( a'16) | % m. 84
      b'8 gis'16( a'16)\! fis'8 gis'16( e'16) | % m. 85
      e'4 s8 cis'16(_\pocoCresc dis'16) | % m. 86
      e'8 dis'16( e'16) dis'8 cis'16( dis'16) | % m. 87
      fis'16( e'16 dis'16 e'16 dis'8) e'16( fis'16) | % m. 88
      gis'8\< fis'16( gis'16) ais'8 gis'16( ais'16) | % m. 89
      b'8 gis'16( ais'16)\! fis'8 e'8 | % m. 90
      <dis' fis'>8 <e' gis'>16 cis'16 <fis b>8 <eis b>8 | % m. 91
    }
  >> \oneVoice
  <gis b>8(\> <fisis ais>8 gis8)\! gis'8\pp^\( | % m. 92
  <g! g'!>8_\legatoText e'8 cis'8 e'8 | % m. 93
  <fis fis'>8 dis'8 b8 dis'8 | % m. 94
  <<
    { \voiceOne e'8 dis'16 cis'16 b8 a16 gis!16 }
    \new Voice { \voiceTwo e8[ \lhS \voiceOne dis16 cis16] b,8[ a,16 gis,!16] \rhS }
  >> \oneVoice \clef bass | % m. 95
  <<
    { \voiceOne dis'8 e'8 cis'8 dis'8 }
    \new Voice { \voiceTwo dis8[ e8 \lhS \voiceOne cis8 \rhS \voiceTwo dis8] }
  >> \oneVoice | % m. 96

  % Page 4, System 5 (m. 97-102)
  <<
    { \voiceOne s8 s8 s8\) \clef treble <gis' gis''>8\( }
    \new Voice { \voiceTwo <e fisis cis'>8[ <dis gis b>8 <cis fisis ais>8 \lhS \voiceOne <b, gis>8] \rhS }
  >> \oneVoice \clef treble | % m. 97
  <a'! a''!>8_\p <e' e''>8 <cis' cis''>8 <e' e''>8 | % m. 98
  <gis' gis''>8 <dis' dis''>8 <b b'>8 <dis' dis''>8 | % m. 99
  <fis' fis''>8 <e' e''>16 <dis' dis''>16 <cis' cis''>8 <dis' dis''>16 <e' e''>16\) | % m. 100
  <<
    { \voiceOne gis'8(^\ritText a'8 fis'8 gis'8) }
    \new Voice { \voiceTwo r16 <gis b dis'>16 r16 <a b dis'>16 r16 <fis b cis'>16 r16 <gis bis dis'>16 }
  >> \oneVoice \clef bass | % m. 101
  <<
    { \voiceOne cis'4. \clef treble <cis' cis''>16( <dis' dis''>16) }
    \new Voice { \voiceTwo fis8[^(\< e8\> dis8)\! \lhS \voiceOne cis8] \rhS }
  >> \oneVoice \clef treble | % m. 102

  % Page 4, System 6 (m. 103-108, Più lento)
  <e' gis' cis'' e''>4.\> <dis' dis''>16(\! <e' e''>16) | % m. 103
  <dis' fisis' cis'' dis''>4.\> <cis' cis''>16(\! <dis' dis''>16) | % m. 104
  <<
    { \voiceOne <fis'! fis''!>4~\( <fis' fis''>16_\ritMoltoText <e' e''>16 <dis' dis''>16 <e' e''>16 }
    \new Voice { \voiceTwo <a'! cis''>2 }
  >> \oneVoice | % m. 105
  <<
    { \voiceOne <fis' fis''>16 <e' e''>16 <dis' dis''>16 <e' e''>16 <dis' dis''>8. <cis' cis''>16\) }
    \new Voice { \voiceTwo <gis' cis''>4 <fis' bis'>4 }
  >> \oneVoice | % m. 106
  <cis' e' gis' cis''>2~_\p | % m. 107
  <cis' e' gis' cis''>4.\fermata | % m. 108 (3/8)
}

lh = {
  \clef bass
  \mergeDifferentlyHeadedOn
  \mergeDifferentlyDottedOn

  % === SECTION A (m. 0-45) ===
  % Page 1, System 1 (m. 0-5)
  <cis, cis>16\(_\senzaPed ( <dis, dis>16 ) | % m. 0
  <e, e>8 <dis, dis>16( <e, e>16) <dis, dis>8 <cis, cis>16( <dis, dis>16)\) | % m. 1
  <e, e>16\( ( <dis, dis>16) <cis, cis>16( <dis, dis>16) <cis, cis>8\) <e, e>16\( ( <fis, fis>16) | % m. 2
  <gis, gis>8 <fis, fis>16( <gis, gis>16) <a, a>8 <gis, gis>16( <a, a>16) | % m. 3
  <<
    { \voiceTwo <b, b>8 <gis, gis>16( <a, a>16) <fis, fis>8\) e,16( gis,16) }
    \new Voice { \voiceOne s4 s8 <cis e>8 }
  >> \oneVoice | % m. 4
  <fis, fis>8( <dis, dis>8 gis,8) cis16( dis16) | % m. 5

  % Page 1, System 2 (m. 6-11)
  cis,16( cis16) fis16( gis16) b,,16( b,16) e16( fis16) | % m. 6
  a,,16( a,16) fis16( gis16) gis,,16( gis,16) gis16( a16) | % m. 7
  e,16( cis16) fis16( gis16) cis,16( e16) gis16( ais16) | % m. 8
  b,,16( dis16) gis16( ais16) cis,16( gis,16) e16( cis16) | % m. 9
  dis,16( dis16) r8 gis,,16( gis,16) r8 | % m. 10
  g,!8( e,8 <cis, cis>8 e,8 | % m. 11

  % Page 1, System 3 (m. 12-17)
  fis,8 dis,8 <b,, b,>8 dis,8 | % m. 12
  e,8 dis,16 cis,16 b,,8 a,,16 gis,,!16 | % m. 13
  dis,8 e,8 cis,8 dis,8 | % m. 14
  <gis,, gis,>4. gis,8) | % m. 15
  <<
    {
      \voiceOne
      e16 e8 a16 gis4 | % m. 16
      dis16 dis8 gis16 fis4 | % m. 17
      cis16 cis8 fis16 e16 e8 cis16 | % m. 18
      r16 <b, dis>16 r16 <b, dis>16 r16 <b, cis>16 r16 <bis, dis>16 | % m. 19
    }
    \new Voice {
      \voiceTwo
      cis4\> e16\! e8\> cis16\! | % m. 16
      b,4\> dis16\! dis8\> b,16\! | % m. 17
      ais,4\> a,!4\!\> | % m. 18
      gis,8(\! a,8 fis,8 gis,8) | % m. 19
    }
  >> \oneVoice
  <<
    { \voiceOne a,8( gis,8 fis,8 e,8) }
    \new Voice { \voiceTwo cis,4. cis,8 }
  >> \oneVoice | % m. 20
  fis,16( cis16 fis16 a16~) <fis a>4 | % m. 21
  gis,16( cis16 fis16 a16~) <fis a>4 | % m. 22

  % Page 1, System 5 (m. 23-27)
  e,16( e16 gis16 cis'16 cis,16 e16 a16 cis'16) | % m. 23
  b,,16( dis16 cis,16 e16 dis,16 fis16 e,16 gis16) | % m. 24
  fis,16( e16 dis,16 cis16 gis,8) fis,16( cis16 | % m. 25
  fis16 a16 fis16 a16 fis16 cis16 a,16 cis16 | % m. 26
  a16 fis16 a16 fis16 cis16 a,16 dis,16 cis16) | % m. 27

  % Page 2, System 1 (m. 28-33)
  e,16( e16 gis16 cis'16 cis,16 e16 ais16 cis'16) | % m. 28
  b,,16( dis16 cis,16 e16 dis,16 fis16 ais,,16 ais,16) | % m. 29
  dis,16( dis16) r8 gis,,16( gis,16) r8 | % m. 30
  g,!8( e,8 <cis, cis>8 e,8 | % m. 31
  fis,8 dis,8 <b,, b,>8 dis,8 | % m. 32
  e,8 dis,16 cis,16 b,,8 a,,16 gis,,!16 | % m. 33

  % Page 2, System 2 (m. 34-39)
  dis,8 e,8 cis,8 dis,8 | % m. 34
  <gis,, gis,>4. gis,8) | % m. 35
  <<
    {
      \voiceOne
      e16 e8 a16 gis4 | % m. 36
      dis16 dis8 gis16 fis4 | % m. 37
      cis16 cis8 fis16 e16 e8 cis16 | % m. 38
      r16 <b, dis>16 r16 <b, dis>16 r16 <b, cis>16 r16 <bis, dis>16 | % m. 39
    }
    \new Voice {
      \voiceTwo
      cis4\> e16\! e8\> cis16\! | % m. 36
      b,4\> dis16\! dis8\> b,16\! | % m. 37
      ais,4\> a,!4\!\> | % m. 38
      gis,8(\! a,8 fis,8 gis,8) | % m. 39
    }
  >> \oneVoice

  % Page 2, System 3 (m. 40-45, Poco più lento)
  <<
    { \voiceOne a,8( gis,8 fis,8 e,8) }
    \new Voice { \voiceTwo cis,4. cis,8 }
  >> \oneVoice | % m. 40
  <<
    { \voiceOne cis,8 cis8~( <cis e gis>4) }
    \new Voice { \voiceTwo s8 gis,8~ gis,4 }
  >> \oneVoice | % m. 41
  <<
    { \voiceOne cis,8 cis8~( <cis dis gis>4) }
    \new Voice { \voiceTwo s8 gis,8~ gis,4 }
  >> \oneVoice | % m. 42
  <<
    { \voiceOne cis,8 cis8~( <cis e gis>4) }
    \new Voice { \voiceTwo s8 gis,8~ gis,4 }
  >> \oneVoice | % m. 43
  cis,8 <gis, cis>8( <gis, dis gis>8 <fis bis>8) | % m. 44
  <<
    { \voiceOne cis,8 <e~ gis~>8 <cis e gis>8\fermata }
    \new Voice { \voiceTwo s8 gis,8( cis8)_\fermata }
  >> \oneVoice | % m. 45 (3/8)

  % === SECTION B: A MAJOR (Più mosso ed espressivo, m. 46-75) ===
  % Page 2, Systems 4-5 (First repeat: pickup + m. 46-55)
  \repeat volta 2 {
    r16 | % pickup to m. 46 (1/16)
    a,,8 r16 d'16( b16 e16 b16) r16 | % m. 46
    a,8 r16 \clef treble f''!16( d''16 gis'16 d''16) r16 \clef bass | % m. 47
    a,8 r16 dis'16( b16 fis16 b16) r16 | % m. 48
    a,,16( fis,16 a,16 c!16 dis16 fis16 b16 a16 | % m. 49
    fis16 dis16 c!16 b,16 a,16 c16 dis16) r16 | % m. 50
    a,,8 r16 d'!16( b16 e16 b16) r16 | % m. 51
    a,8 r16 \clef treble dis''16( fis'16 dis'16 fis'16) r16 \clef bass | % m. 52
    gis,8 r16 e'16( b16 e16 b16) r16 | % m. 53
    fis,16( cis16 e16 fis,16 b,,16 b,16 fis16 b,16 | % m. 54
    e,,16 e,16 gis,16 b,16 e16 gis16 b16) | % m. 55 (7/16)
  }

  % Page 3, Systems 1-5 (Second repeat: pickup + m. 56-75)
  \repeat volta 2 {
    r16 | % pickup to m. 56 (1/16)
    eis,8 r16 b16( gis16 cis16 gis16) r16 | % m. 56
    e,!8 r16 \clef treble ais'16( g'!16 ais16 g'16) r16 \clef bass | % m. 57
    e,8 r16 e'16( g!16 e16 g16) r16 | % m. 58
    d,,16( d,16) r8 d,16( d16) r8 | % m. 59
    <<
      { \voiceTwo a,,16( a,16) r8 gis,,16( gis,16) r8 }
      \new Voice { \voiceOne s4 s8. r16 }
    >> \oneVoice | % m. 60
    <eis,, eis,>8 r16 b16( gis16 cis16 gis16) r16 | % m. 61
    <b,, b,>8 r16 eis'16( gis16 eis16 gis16) r16 | % m. 62
    <<
      { \voiceOne bes,,16( bes,16 d16 g!16 e16 g16 d16 g16) }
      \new Voice { \voiceTwo bes,,4 bes,4 }
    >> \oneVoice | % m. 63
    a,,16( a,16 cis16 e16 a,16 cis16 e16 a16) | % m. 64
    d,16( a,16 d16 a,16 dis,16 a,16 dis16) r16 | % m. 65
    e,8_\pedComePrima r16 d'!16( b16 e16 b16) r16 | % m. 66
    e,8 r16 \clef treble f''!16( d''16 gis'16 d''16) r16 \clef bass | % m. 67
    a,,8 r16 dis'16( b16 fis16 b16) r16 | % m. 68
    a,,16( fis,16 a,16 c!16 dis16 fis16 b16 a16 | % m. 69
    c'!16 a16 fis16 dis16 c!16 a16 dis'16) r16 | % m. 70
    a,,8 r16 d'!16( b16 e16 b16) r16 | % m. 71
    a,8 r16 \clef treble g''!16( e''16 g'!16 e''16) r16 \clef bass | % m. 72
    e,8 r16 \clef treble d''16( fis'16 d'16 fis'16) r16 \clef bass | % m. 73
  }
  \alternative {
    {
      % 1st ending (m. 74a-75a)
      <<
        {
          \voiceOne
          e,,16( e,16 gis,16 b,16 gis,16 e,16 gis,16 b,16 | % m. 74a
          b,16 e,16 b,16 d16~ d8) r16 | % m. 75a (7/16)
        }
        \new Voice {
          \voiceTwo
          s2 | % m. 74a
          s16 e,8.~ e,8 s16 | % m. 75a (7/16)
        }
      >> \oneVoice
    }
    {
      % 2nd ending (m. 74b-75b)
      <<
        {
          \voiceOne
          e,,16( e,16 gis,16 b,16 gis,16 e,16 gis,16 b,16 | % m. 74b
          a,,16 e,16 gis,16 a,16~ a,8)\fermata | % m. 75b (3/8)
        }
        \new Voice {
          \voiceTwo
          s2 | % m. 74b
          a,,4~ a,,8 | % m. 75b (3/8)
        }
      >> \oneVoice
    }
  }

  % === SECTION A' (Tempo I, m. 76-108) ===
  % Page 4, System 1 (pickup + m. 76-80)
  gis,,8 | % pickup to m. 76 (1/8)
  <gis, dis gis>4. gis,,8 | % m. 76
  <gis, dis gis>4. d,!8 | % m. 77
  <b, d! fis>4. ais,,8\fermata | % m. 78
  <ais, eis ais>4. ais,,8 | % m. 79
  <ais, eis ais>4. e,!8 | % m. 80

  % Page 4, System 2 (m. 81-85)
  <cis e gis>4. r8\fermata | % m. 81
  dis,16( ais,16 fisis8) dis,16( ais,16 fisis8) | % m. 82
  gis,,16( gis,16 fis!8) gis,,16( gis,16 fis8) | % m. 83
  e,16( e16 gis8) cis,16( e16 a8) | % m. 84
  b,,16( dis16 cis,16 e16 dis,16 fis16 e,16 cis16) | % m. 85

  % Page 4, System 3 (m. 86-90)
  fis,16( e16 dis,16 cis16 gis,16 gis16) <cis a>16( e16 | % m. 86
  <<
    { \voiceOne cis16 a,16 cis,16 a,16 fis,16 cis16 a16 e16) }
    \new Voice { \voiceTwo s4 s16 cis8. }
  >> \oneVoice | % m. 87
  cis16( a,16 b,,16 a,16 fis,16 cis16 a16 dis16) | % m. 88
  e,16( e16 gis16 cis'16) cis,16( e16 ais16 cis'16) | % m. 89
  b,,16( dis16 cis,16 e16 dis,16 fis16 cis,16 e16) | % m. 90

  % Page 4, System 4 (m. 91-96)
  b,,16( dis16 cis,16 e16 dis,16 b,16 gis,16 cis,16) | % m. 91
  dis,16( dis16) r8 gis,,16( gis,16) r8 | % m. 92
  g,!8( e,8 <cis, cis>8 e,8 | % m. 93
  fis,8 dis,8 <b,, b,>8 dis,8 | % m. 94
  e,8 dis,16 cis,16 b,,8 a,,16 gis,,!16 | % m. 95
  dis,8 e,8 cis,8 dis,8 | % m. 96

  % Page 4, System 5 (m. 97-102)
  <gis,, gis,>4. gis,8) | % m. 97
  <<
    {
      \voiceOne
      e16 e8 a16 gis4 | % m. 98
      dis16 dis8 gis16 fis4 | % m. 99
      cis16 cis8 fis16 e16 e8 cis16 | % m. 100
      r16 <b, dis>16 r16 <b, dis>16 r16 <b, cis>16 r16 <bis, dis>16 | % m. 101
    }
    \new Voice {
      \voiceTwo
      cis4\> e16\! e8\> cis16\! | % m. 98
      b,4\> dis16\! dis8\> b,16\! | % m. 99
      ais,4\> a,!4\!\> | % m. 100
      gis,8(\! a,8 fis,8 gis,8) | % m. 101
    }
  >> \oneVoice
  <<
    { \voiceOne a,8( gis,8 fis,8 e,8) }
    \new Voice { \voiceTwo cis,2 }
  >> \oneVoice | % m. 102

  % Page 4, System 6 (m. 103-108, Più lento)
  <<
    { \voiceOne \set tieWaitForNote = ##t s16 cis16(~ e16~ gis16~ <cis e gis cis'>4) \set tieWaitForNote = ##f }
    \new Voice { \voiceTwo ais,,8\> s8 s4\! }
    \tag #'layout <<
      \new Voice { \voiceThree \stemDown s16 cis8. s4 }
      \new Voice { \voiceFour \stemDown s8 e8 s4 }
    >>
  >> \oneVoice | % m. 103
  <<
    { \voiceOne \set tieWaitForNote = ##t s16 cis16(~ fisis16~ ais16~ <cis fisis ais cis'>4) \set tieWaitForNote = ##f }
    \new Voice { \voiceTwo dis,8\> s8 s4\! }
    \tag #'layout <<
      \new Voice { \voiceThree \stemDown s16 cis8. s4 }
      \new Voice { \voiceFour \stemDown s8 fisis8 s4 }
    >>
  >> \oneVoice | % m. 104
  <<
    { \voiceOne \set tieWaitForNote = ##t s16 cis16(~ fis!16~ a!16~ <cis fis a cis'>4) \set tieWaitForNote = ##f }
    \new Voice { \voiceTwo fis,,8\> s8 s4\! }
    \tag #'layout <<
      \new Voice { \voiceThree \stemDown s16 cis8. s4 }
      \new Voice { \voiceFour \stemDown s8 fis8 s4 }
    >>
  >> \oneVoice | % m. 105
  <<
    { \voiceTwo gis,,8\> s8 gis,16( <dis gis>16 <fis bis>8)\! }
    \new Voice { \voiceThree \stemDown s16 dis16( gis16 cis'16) s4 }
    \tag #'layout <<
      \new Voice { \voiceOne s16 dis8 s16 s4 }
      \new Voice { \voiceOne s8 gis8 s4 }
    >>
  >> \oneVoice | % m. 106
  <<
    {
      \voiceOne
      cis,8 r8 <e gis>4~ | % m. 107
      <e gis>4.\fermata | % m. 108 (3/8)
    }
    \new Voice {
      \voiceTwo
      s4 gis,4( | % m. 107
      cis4.)_\fermata | % m. 108 (3/8)
    }
  >> \oneVoice
}

pedal = {
  % Section A (m. 0-45)
  s8 | % m. 0
  s2*5 | % m. 1-5 (senza Ped.)
  s8\sustainOn s8\sustainOff s8\sustainOn s8\sustainOff | % m. 6
  s8\sustainOn s8\sustainOff s8\sustainOn s8\sustainOff | % m. 7
  s8\sustainOn s8\sustainOff s8\sustainOn s8\sustainOff | % m. 8
  s8\sustainOn s8\sustainOff s8\sustainOn s8\sustainOff | % m. 9
  s8\sustainOn s8\sustainOff s8\sustainOn s8\sustainOff | % m. 10
  s2*5 | % m. 11-15
  s4\sustainOn s4\sustainOff\sustainOn | % m. 16
  s4\sustainOff\sustainOn s4\sustainOff\sustainOn | % m. 17
  s4\sustainOff\sustainOn s4\sustainOff\sustainOn | % m. 18
  s2\sustainOff | % m. 19
  s2 | % m. 20
  s8.\sustainOn s16\sustainOff s4\sustainOn | % m. 21
  s8.\sustainOff\sustainOn s16\sustainOff s4\sustainOn | % m. 22
  s4\sustainOff\sustainOn s4\sustainOff\sustainOn | % m. 23
  s8\sustainOff\sustainOn s8\sustainOff\sustainOn s8\sustainOff\sustainOn s8\sustainOff\sustainOn | % m. 24
  s8.\sustainOff\sustainOn s16\sustainOff s8\sustainOn s8\sustainOff\sustainOn | % m. 25
  s8 s8\sustainOff\sustainOn s8 s8\sustainOff\sustainOn | % m. 26
  s8 s8\sustainOff\sustainOn s8 s8\sustainOff\sustainOn | % m. 27
  s4\sustainOff\sustainOn s4\sustainOff\sustainOn | % m. 28
  s8\sustainOff\sustainOn s8\sustainOff\sustainOn s8\sustainOff\sustainOn s8\sustainOff\sustainOn | % m. 29
  s8\sustainOff\sustainOn s8\sustainOff s8\sustainOn s8\sustainOff | % m. 30
  s2*5 | % m. 31-35
  s4\sustainOn s4\sustainOff\sustainOn | % m. 36
  s4\sustainOff\sustainOn s4\sustainOff\sustainOn | % m. 37
  s4\sustainOff\sustainOn s4\sustainOff\sustainOn | % m. 38
  s2\sustainOff | % m. 39
  s2 | % m. 40
  s2\sustainOn | % m. 41
  s2\sustainOff\sustainOn | % m. 42
  s4\sustainOff\sustainOn s4\sustainOff\sustainOn | % m. 43
  s4\sustainOff\sustainOn s4\sustainOff\sustainOn | % m. 44
  s4\sustainOff\sustainOn s8\sustainOff | % m. 45 (3/8)

  % Section B (m. 46-75)
  \repeat volta 2 {
    s16 | % pickup
    s8.\sustainOn s4\sustainOff\sustainOn s16\sustainOff | % m. 46
    s8.\sustainOn s4\sustainOff\sustainOn s16\sustainOff | % m. 47
    s8.\sustainOn s4\sustainOff\sustainOn s16\sustainOff | % m. 48
    s2\sustainOn | % m. 49
    s8.\sustainOff\sustainOn s16\sustainOff s8.\sustainOn s16\sustainOff | % m. 50
    s8.\sustainOn s4\sustainOff\sustainOn s16\sustainOff | % m. 51
    s8.\sustainOn s4\sustainOff\sustainOn s16\sustainOff | % m. 52
    s8.\sustainOn s4\sustainOff\sustainOn s16\sustainOff | % m. 53
    s4\sustainOn s8.\sustainOff\sustainOn s16\sustainOff | % m. 54
    s4\sustainOn s8 s16\sustainOff | % m. 55 (7/16)
  }
  \repeat volta 2 {
    s16 | % pickup
    s8\sustainOn s16\sustainOff s4\sustainOn s16\sustainOff | % m. 56
    s8\sustainOn s16\sustainOff s4\sustainOn s16\sustainOff | % m. 57
    s8\sustainOn s16\sustainOff s4\sustainOn s16\sustainOff | % m. 58
    s8\sustainOn s8\sustainOff s8\sustainOn s8\sustainOff | % m. 59
    s8\sustainOn s8\sustainOff s8\sustainOn s8\sustainOff | % m. 60
    s8\sustainOn s16\sustainOff s4\sustainOn s16\sustainOff | % m. 61
    s8\sustainOn s16\sustainOff s4\sustainOn s16\sustainOff | % m. 62
    s2 | % m. 63
    s4\sustainOn s8.\sustainOff\sustainOn s16\sustainOff | % m. 64
    s4\sustainOn s8.\sustainOff\sustainOn s16\sustainOff | % m. 65
    s8.\sustainOn s4\sustainOff\sustainOn s16\sustainOff | % m. 66
    s8.\sustainOn s4\sustainOff\sustainOn s16\sustainOff | % m. 67
    s8.\sustainOn s4\sustainOff\sustainOn s16\sustainOff | % m. 68
    s2\sustainOn | % m. 69
    s4. s8\sustainOff | % m. 70
    s8.\sustainOn s4\sustainOff\sustainOn s16\sustainOff | % m. 71
    s8.\sustainOn s4\sustainOff\sustainOn s16\sustainOff | % m. 72
    s8.\sustainOn s4\sustainOff\sustainOn s16\sustainOff | % m. 73
  }
  \alternative {
    {
      s2\sustainOn | % m. 74a
      s4 s8 s16\sustainOff | % m. 75a (7/16)
    }
    {
      s2\sustainOn | % m. 74b
      s4\sustainOff\sustainOn s8\sustainOff | % m. 75b (3/8)
    }
  }

  % Section A' (m. 76-108)
  s8\sustainOn | % pickup to m. 76
  s4.\sustainOff s8\sustainOn | % m. 76
  s4.\sustainOff s8\sustainOn | % m. 77
  s4.\sustainOff s8\sustainOn | % m. 78
  s4.\sustainOff s8\sustainOn | % m. 79
  s4.\sustainOff s8\sustainOn | % m. 80
  s4.\sustainOff s8 | % m. 81
  s8.\sustainOn s16\sustainOff s8.\sustainOn s16\sustainOff | % m. 82
  s8.\sustainOn s16\sustainOff s8.\sustainOn s16\sustainOff | % m. 83
  s8.\sustainOn s16\sustainOff s8.\sustainOn s16\sustainOff | % m. 84
  s8\sustainOn s8\sustainOff\sustainOn s8\sustainOff\sustainOn s8\sustainOff\sustainOn | % m. 85
  s4\sustainOff\sustainOn s4\sustainOff | % m. 86
  s8.\sustainOn s16\sustainOff s8.\sustainOn s16\sustainOff | % m. 87
  s8.\sustainOn s16\sustainOff s8.\sustainOn s16\sustainOff | % m. 88
  s4\sustainOn s4\sustainOff\sustainOn | % m. 89
  s8\sustainOff\sustainOn s8\sustainOff\sustainOn s8\sustainOff\sustainOn s8\sustainOff\sustainOn | % m. 90
  s8\sustainOff\sustainOn s8\sustainOff\sustainOn s8\sustainOff\sustainOn s8\sustainOff\sustainOn | % m. 91
  s8\sustainOff\sustainOn s8\sustainOff s8\sustainOn s8\sustainOff | % m. 92
  s2*5 | % m. 93-97
  s4\sustainOn s4\sustainOff\sustainOn | % m. 98
  s4\sustainOff\sustainOn s4\sustainOff\sustainOn | % m. 99
  s4\sustainOff\sustainOn s4\sustainOff\sustainOn | % m. 100
  s2\sustainOff | % m. 101
  s2 | % m. 102
  s2\sustainOn | % m. 103
  s2\sustainOff\sustainOn | % m. 104
  s2\sustainOff\sustainOn | % m. 105
  s2\sustainOff\sustainOn | % m. 106
  s2\sustainOff\sustainOn | % m. 107
  s4 s8\sustainOff | % m. 108 (3/8)
}

music = \new PianoStaff <<
  \new Staff = "right" << \global \rh >>
  \new Staff = "left" << \global \lh \pedal >>
>>

\score {
  \music
  \layout { }
}

\score {
  \removeWithTag #'layout \unfoldRepeats {
    \music
  }
  \midi {
    \tempo 4 = 62
  }
}
