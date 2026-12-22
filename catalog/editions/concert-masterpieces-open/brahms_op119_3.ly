\version "2.26.0"

\header {
  title = "Vier Klavierstücke, Op. 119 — No. 3. Intermezzo"
  composer = "Johannes Brahms (1833-1897)"
  tagline = ##f
}

moltoPLeggiero = \tweak DynamicText.self-alignment-X #LEFT #(make-dynamic-script
  #{ \markup {
       \normal-text \italic \bold "molto"
       \hspace #0.4
       \dynamic "p"
       \hspace #0.4
       \normal-text \italic \bold "e leggiero"
     } #})

pDolce = \tweak DynamicText.self-alignment-X #LEFT #(make-dynamic-script
  #{ \markup {
       \dynamic "p"
       \hspace #0.4
       \normal-text \italic \bold "dolce"
     } #})

pLeggiero = \tweak DynamicText.self-alignment-X #LEFT #(make-dynamic-script
  #{ \markup {
       \dynamic "p"
       \hspace #0.4
       \normal-text \italic \bold "leggiero"
     } #})

rhUpper = {
  \clef treble
  \key c \major
  \time 6/8
  \tempo "Grazioso e giocoso"
  \voiceOne

  % Page 8, System 1 (mm. 1-5)
  <c'' e''>8[ <c'' e''> <c'' e''>] <c'' e''>4. | % m.1
  <c'' e''>8[ <c'' e''> <c'' e''> <c'' e''> <c'' e''> <c'' e''>] | % m.2
  <b' e''>4. <b' e''>8[ r8 <e'' g''>8] | % m.3
  <e'' g''>4 <e'' g''>8 <d'' e''>8[ <d'' e''> <d'' e''>] | % m.4
  <d'' f''>4 <d'' f''>8 <c'' d''>8[ <c'' d''> <c'' d''>] | % m.5

  % Page 8, System 2 (mm. 6-10)
  <c'' e''>4 <c'' e''>8 <c'' es''>4 <c'' es''>8 | % m.6
  <c'' d''>4. <c'' d''~>4 <b' d''>8 | % m.7
  <d'' f''!>4 <d'' f''>8 <dis'' fis''>4 <dis'' fis''>8 | % m.8
  <d''! e''>8[ <d'' e''> <d'' e''>] <d'' e''~>4 <c'' e''>8 | % m.9
  \override TextSpanner.bound-details.left.text = \markup { \italic \bold "sost. " }
  <d'' e''>8[\startTextSpan <d'' e''> <d'' e''>] <d'' e''~>4 <cis'' e''>8\stopTextSpan | % m.10

  % Page 8, System 3 (mm. 11-15)
  <d'' e''>8-.[ <d'' e''>-. <d'' e''>-.] <d'' e''>4 <a' d'' e''>8~ | % m.11
  <a' d'' e''>4 <a' cis'' e''>8~ <a' cis'' e''>4 <c''! e''>8~^\markup { \italic \bold "sost." } | % m.12
  <c'' e''>8[ <c'' e''> <c'' e''>] <c'' e''>4. | % m.13
  <c'' e''>8[ <c'' e''> <c'' e''> <c'' e''> <c'' e''> <c'' e''>] | % m.14
  <b' e''>4. <b' e''>8[ r8 <e'' g''>8] | % m.15

  % Page 8, System 4 (mm. 16-20)
  <e'' g''>4 <e'' g''>8 <d'' e''>8[ <d'' e''> <d'' e''>] | % m.16
  <d'' f''>4 <d'' f''>8 <c'' d''>8[ <c'' d''> <c'' d''>] | % m.17
  <c'' e''>4 <c'' e''>8 <c'' es''>4 <c'' es''>8 | % m.18
  <c'' d''>8[ <c'' d''> <c'' d''>] <c'' d''~>4 <b' d''>8 | % m.19
  <d'' f''!>4 <d'' f''>8 <dis'' fis''>4 <dis'' fis''>8 | % m.20

  % Page 8, System 5 (mm. 21-25)
  <d''! e''>8[ <d'' e''> <d'' e''>] <d'' e''~>4 <c'' e''>8 | % m.21
  <d'' e''>8[ <d'' e''> <d'' e''>] <d'' e''~>4 <cis'' e''>8 | % m.22
  <d'' e''>8-.[ <d'' e''>-. <d'' e''>-.] <d'' e''>4 <a' cis'' e''>8~ | % m.23
  <a' cis'' e''>4 <a' c''! e''>8~ <a' c'' e''>4 <gis' b' e''>8( | % m.24
  \oneVoice
  a8-.)[ cis'-. d'-.] cis'4( a8) | % m.25

  % Page 9, System 1 (mm. 26-30)
  \voiceOne
  <fis'' a''>8[ <fis'' a''> <fis'' a''> <fis'' a''> <fis'' a''> <fis'' a''>] | % m.26
  <fis'' a''>4. <b' fis'' gis''>4 <cis'' eis'' gis''>8~ | % m.27
  <cis'' eis'' gis''>4 <cis'' e''! gis''>8~ <cis'' e'' gis''>4 <bis' dis'' gis''>8( | % m.28
  \oneVoice
  des'8-.)[ f'!-. ges'-.] f'4( des'8) | % m.29
  \voiceOne
  <bes' des''>8[ <bes' des''> <bes' des''> <bes' des''> <bes' des''> <bes' des''>] | % m.30

  % Page 9, System 2 (mm. 31-35)
  <des'' f''>8[ <des'' f''> <des'' f''> <des'' f''> <des'' f''> <des'' f''>] | % m.31
  <f'' as''>8[ <f'' as''> <f'' as''> <f'' as''> <f'' as''> <f'' as''>] | % m.32
  \oneVoice
  <es'' as'' c'''>4^>_( <c'' as'' c'''>8) <es' as' c''>4_>_( <c' as' c''>8) | % m.33
  <f'' as'' c'''>4^>_( <c'' as'' c'''>8) <f' as' c''>4_>_( <c' as' c''>8) | % m.34
  <g'' g'''>4 <e''! e'''!>8 <c'' c'''>4 <as' as''>8 | % m.35

  % Page 9, System 3 (mm. 36-40)
  <f' f''>4 <des' des''>8 <bes bes'>4 <g g'>8 | % m.36
  \voiceOne
  c'8[ c' des'~] des'4.~ | % m.37
  des'2. | % m.38
  <as' c''>8[ <as' c''> <as' c''>~] <as' c''>4.~ | % m.39
  <as' c''>2. | % m.40

  % Page 9, System 4 (mm. 41-44)
  <c'' e''!>4( <c'' e''> <c'' e''> | % m.41
  <c'' e''> <c'' e''> <c'' e''> | % m.42
  <b' e''>4.) <b' e''>8-. r8 <e'' g''>8-. | % m.43
  r8 <g'' b''>8-. r8 \oneVoice \tupletUp \once \override TupletBracket.bracket-visibility = ##f \tuplet 6/4 { g''16-5([ f'' d'' b' a' g' } d'8-.)] | % m.44

  % Page 9, System 5 (mm. 45-48)
  \voiceOne
  <c'' e''>8[ <c'' e''> <c'' e''>] <c'' e''>4. | % m.45
  <c'' e''>8[ <c'' e''> <c'' e''> <c'' e''> <c'' e''> <c'' e''>] | % m.46
  <cis'' e''>4. <cis'' e''>8-. r8 <e'' g''>8-. | % m.47
  r8 <g'' cis'''>8-. r8 \oneVoice \tupletUp \once \override TupletBracket.bracket-visibility = ##f \tuplet 5/4 { a''16([ f'' d'' a' f' } d'8-.)] | % m.48

  % Page 10, System 1 (mm. 49-52)
  \voiceOne
  <f' g'>4.~^\markup { \italic \bold "espress. e legato" } <f' g'~>4 <e' g'>8 | % m.49
  c''4( b'8 c''4 b'8) | % m.50
  b'8([ c'' d'']) <f' g'~>4 <e' g'>8 | % m.51
  c''4( b'8 c''4 b'8 | % m.52

  % Page 10, System 2 (mm. 53-56)
  d''4 c''8 d''4 cis''8 | % m.53
  e''4 d''8 e''4 d''8) | % m.54
  g''8([ f'']) b''([ a'']) d'''([ c''']) | % m.55
  <f'' f'''>4.~ <f'' f'''>4 <e'' e'''>8 | % m.56

  % Page 10, System 3 (mm. 57-61)
  <f'' f'''>4.~ <f'' f'''>4 <e'' e'''>8 | % m.57
  <f'' f'''>4.~ <f'' f'''>4 <e'' e'''>8~ | % m.58
  <e'' e'''>4 <d'' d'''>8~ <d'' d'''>4 <c'' c'''>8~ | % m.59
  \override TextSpanner.bound-details.left.text = \markup { \italic \bold "un poco rit. " }
  <c'' f'' c'''>4.~ <c'' f'' c'''>4 <c''~ a'' c'''~>8(\startTextSpan | % m.60
  <c'' f'' c'''>4.~) <c'' f'' c'''>4 <d''~ b'' d'''~>8( | % m.61

  % Page 10, System 4 (mm. 62-65)
  <d'' g'' d'''>4.~) <d'' g'' d'''>8.\stopTextSpan \oneVoice g'''16([ e''' c'''] | % m.62
  a''16[ g'' e'' c'' a' g'] e'[ c' \change Staff = "lh" a g e c)] | % m.63
  g,16([ d f! b] a[ \change Staff = "rh" d' f' a'] \voiceTwo g'[ b' d'' g''] | % m.64
  \voiceOne
  <g'' b'' d''' f'''>8\arpeggio) r8 r8 \oneVoice <b f' b'>8-.\arpeggio r8 r8 | % m.65

  % Page 10, System 5 (mm. 66-70)
  s2. | % m.66
  <e' g' c''>8-.[ e'-. <g' c'' e''>-. g'-. <a' c'' e''>-. a'-.] | % m.67
  \voiceOne
  <e'' g'' c'''>8-.[ e''-. <g'' c''' e'''>-. g''-. <a'' c''' e'''>-. a''-.] | % m.68
  \oneVoice
  \ottava #1 <e''' g''' c'''' e''''>8-.\arpeggio \ottava #0 r8 r8 <c'' g'' c'''>8-. r8 r8 | % m.69
  s2. | % m.70
  \bar "|."
}

rhLower = {
  \voiceTwo

  % Page 8, System 1 (mm. 1-5)
  e'8[-1 g'-2 a'-1] g'4-2 e'8-1 | % m.1
  g'8[ a' g' e' g' a'] | % m.2
  g'4 e'8 g'8[ a' b'] | % m.3
  c''4 b'8 a'8[ b' c''] | % m.4
  b'4 a'8 g'8[ a' b'] | % m.5

  % Page 8, System 2 (mm. 6-10)
  a'4 g'8 a'4 g'8 | % m.6
  fis'8[ g' a'] d'4 g'8 | % m.7
  b'4 a'8 c''4 a'8 | % m.8
  gis'8[ a' b'] e'4 a'8 | % m.9
  gis'8[ a' b'] e'4 a'8 | % m.10

  % Page 8, System 3 (mm. 11-15)
  gis'8-.[ a'-. b'-.] e'4 f'8-> | % m.11
  e'4 f'8-> e'4 fis'8-> | % m.12
  e'8[ g' a'] g'4 e'8 | % m.13
  g'8[ a' g' e' g' a'] | % m.14
  g'4 e'8 g'8[ a' b'] | % m.15

  % Page 8, System 4 (mm. 16-20)
  c''4 b'8 a'8[ b' c''] | % m.16
  b'4 a'8 g'8[ a' b'] | % m.17
  a'4 g'8 a'4 g'8 | % m.18
  fis'8[ g' a'] d'4 g'8 | % m.19
  b'4 a'8 c''4 a'8 | % m.20

  % Page 8, System 5 (mm. 21-25)
  gis'8[ a' b'] e'4 a'8 | % m.21
  gis'8[ a' b'] e'4 a'8 | % m.22
  gis'8-.[ a'-. b'-.] e'4 f'8 | % m.23
  e'4 f'8 e'4 e'8 | % m.24
  s2. | % m.25

  % Page 9, System 1 (mm. 26-30)
  cis''8[ d'' cis'' a' cis'' d''] | % m.26
  cis''4( b'8) gis'4 a'8 | % m.27
  gis'4 a'8 gis'4 gis'8 | % m.28
  s2. | % m.29
  f'8[ ges' f' des' f' ges'] | % m.30

  % Page 9, System 2 (mm. 31-35)
  as'8[ bes' as' f' as' bes'] | % m.31
  c''8[ des'' c'' as' c'' des''] | % m.32
  s2. | % m.33
  s2. | % m.34
  s2. | % m.35

  % Page 9, System 3 (mm. 36-40)
  s2. | % m.36
  s4. g8[ bes g~] | % m.37
  g2. | % m.38
  c'8[ es' f'~] f'4.~ | % m.39
  f'2. | % m.40

  % Page 9, System 4 (mm. 41-44)
  e'!4 g' a'! | % m.41
  g'4 e' a' | % m.42
  g'4( e'8) g'8-._2[ g'-._1 b'-._2 | % m.43
  b'8-._1 e''-._2 e''-._1] s4. | % m.44

  % Page 9, System 5 (mm. 45-48)
  e'8[ g' a'] g'4 e'8 | % m.45
  g'8[ a' g' e' g' a'] | % m.46
  g'4( e'8) g'8-.[ g'-. cis''-. | % m.47
  cis''8-. e''-. e''-.] s4. | % m.48

  % Page 10, System 1 (mm. 49-52)
  b8([ c' d'] g4 c'8) | % m.49
  <f' as'>4. <e' a'!>4. | % m.50
  <f'! g'>4. g4( c'8) | % m.51
  <f' as'>4. <e' a'!>4. | % m.52

  % Page 10, System 2 (mm. 53-56)
  <g' bes'>4. <f' b'!>4. | % m.53
  <a' c''>4. <g' cis''>4. | % m.54
  <g' d''>4 <b' f''> <d'' a''> | % m.55
  b''8([ c''' d'''] g''4 c'''8) | % m.56

  % Page 10, System 3 (mm. 57-61)
  b''8([ c''' d'''] g''4 c'''8) | % m.57
  b''8[ c''' d'''] a''8[ b'' c'''] | % m.58
  g''8[ a'' b''] f''8[ g'' a''] | % m.59
  s2. | % m.60
  s2. | % m.61

  % Page 10, System 4 (mm. 62-65)
  s2. | % m.62
  s2. | % m.63
  s2 \voiceOne g'4~ | % m.64
  \voiceTwo g'8 r8 r8 s4. | % m.65

  % Page 10, System 5 (mm. 66-70)
  s2. | % m.66
  s2. | % m.67
  <c' e' g'>8-. r8 r8 s4. | % m.68
  s2. | % m.69
  s2. | % m.70
}

lhUpper = {
  \clef bass
  \key c \major
  \time 6/8
  \oneVoice

  % Page 8, System 1 (mm. 1-5)
  c,8[ c e c' e c] | % m.1
  c,8[ c e c' e c] | % m.2
  e,8[ e g e' g e] | % m.3
  a,,8[ a, c] f,8[ f a] | % m.4
  d,8[ d f] e,8[ e g] | % m.5

  % Page 8, System 2 (mm. 6-10)
  c,8[ c e] c8[ es a] | % m.6
  d,8[ d fis] \voiceOne a8([ g b]) | % m.7
  \oneVoice d,8[ d f!] a,,8[ a, c] | % m.8
  e,8[ e gis] \voiceOne b8([ a c']) | % m.9
  \oneVoice e,8[ e gis] \voiceOne b8([ a cis']) | % m.10

  % Page 8, System 3 (mm. 11-15)
  \oneVoice
  e,8-.[ <e gis>-. <gis d'>-.] a,8-.[ <e a>-. <a d'>-.] | % m.11
  a,8-.[ <e a>-. <a cis'>-.] a,8-.[ <e a>-. <a c'!>-.] | % m.12
  c,8[ c e c' e c] | % m.13
  c,8[ c e c' e c] | % m.14
  e,8[ e g e' g e] | % m.15

  % Page 8, System 4 (mm. 16-20)
  a,,8[ a, c] f,8[ f a] | % m.16
  d,8[ d f] e,8[ e g] | % m.17
  c,8[ c e] c8[ es a] | % m.18
  d,8[ d fis] \voiceOne a8([ g b]) | % m.19
  \oneVoice d,8[ d f!] a,,8[ a, c] | % m.20

  % Page 8, System 5 (mm. 21-25)
  e,8[ e gis] \voiceOne b8([ a c']) | % m.21
  \oneVoice e,8[ e gis] \voiceOne b8([ a cis']) | % m.22
  \oneVoice
  e,8-.[ <e gis>-. <gis d'>-.] a,8-.[ <e a>-. <a cis'>-.] | % m.23
  a,8-.[ <e a>-. <a c'!>-.] e,8-.[ <e a c'>-. <e gis b>]( | % m.24
  <a,, a,>8-.)[ <cis, cis>-. <d, d>-.] <cis, cis>4( <a,, a,>8) | % m.25

  % Page 9, System 1 (mm. 26-30)
  fis,,8[ fis, a,] fis,8[ fis a] | % m.26
  \voiceOne dis8[ fis' <a cis'>] \oneVoice cis,8-.[ <gis cis'>-. <cis' eis'>-.] | % m.27
  cis8-.[ <gis cis'>-. <cis' e'!>-.] gis,8-.[ <gis cis' e'>-. <gis bis dis'>]( | % m.28
  <des, des>8-.)[ <f,! f!>-. <ges, ges>-.] <f, f>4( <des, des>8) | % m.29
  \voiceOne s4 des4.^2 s8 | % m.30

  % Page 9, System 2 (mm. 31-35)
  s4 f4. s8 | % m.31
  s4 as4. s8 | % m.32
  \oneVoice
  as,8[ <es as> <as c'>] as,,8-.[ <c es> <es as>] | % m.33
  f,8[ <f as> <as c'>] f,,8[ <c f> <f as>] | % m.34
  \voiceOne r8 g'8[ e'!] r8 c'8[ as] | % m.35

  % Page 9, System 3 (mm. 36-40)
  r8 f8[ des] r8 bes,8[ g,] | % m.36
  \oneVoice
  <c,, c, c>8[ c des~] des4 r8 | % m.37
  des8([ c bes,] as,[ f, des,]) | % m.38
  c,8(_\<[ as, c]\! as_\>[ c' as]\! | % m.39
  f8[ es des] c[ as, f,]) | % m.40

  % Page 9, System 4 (mm. 41-44)
  c,8([ c e! c' e c]) | % m.41
  c,8([ c e c' e c]) | % m.42
  e,8([ e g] <e b>8-.) r8 r8 | % m.43
  g,,8-. r8 r8 <g, d f b>8-.\arpeggio r8 r8 | % m.44

  % Page 9, System 5 (mm. 45-48)
  c,8[ c e c' e c] | % m.45
  bes,,8[ bes, c c' c bes,] | % m.46
  a,,8[ a, cis] <a, e a>8-. r8 r8 | % m.47
  f,,8-. r8 r8 <d a d' f'>8-.\arpeggio r8 r8 | % m.48

  % Page 10, System 1 (mm. 49-52)
  g,,8([ g, b,] \voiceOne d8[ c e]) | % m.49
  \oneVoice f,,8([ f, as,] fis,[ fis a!]) | % m.50
  g,,8([ g, b,] \voiceOne d8[ c e]) | % m.51
  \oneVoice f,,8([ f, as,] fis,[ fis a!]) | % m.52

  % Page 10, System 2 (mm. 53-56)
  g,,8([ g, bes,] gis,[ gis b!]) | % m.53
  a,,8([ a, c] ais,[ ais cis']) | % m.54
  b,8([ <g d'>]) d([ <b f'>]) f([ <d' a'>]) | % m.55
  \voiceOne <g g'>2. | % m.56

  % Page 10, System 3 (mm. 57-61)
  <g g'>2. | % m.57
  \oneVoice g,8([ g b] \voiceOne f'[ d' g'] | % m.58
  e'8[ c' f'] d'[ b) d'(] | % m.59
  c'8[ a) e'(] c'[ a) fis'(] | % m.60
  c'8[ a) fis'(] c'[ a)] g'( | % m.61

  % Page 10, System 4 (mm. 62-65)
  e'8[ c' g e c g,]~ | % m.62
  \oneVoice <g, e c'>8\arpeggio) r8 r8 r4 r8 | % m.63
  s2. | % m.64
  s4. <g, d g>8-.\arpeggio r8 r8 | % m.65

  % Page 10, System 5 (mm. 66-70)
  \voiceOne
  <e^2 g^3 c'^5>8-.[ e^1-. <g c' e'>-. g-. <a c' e'>-. a-.] | % m.66
  \oneVoice <c e g>8-. r8 r8 c,8-. r8 r8 | % m.67
  s4. c8-. r8 r8 \clef treble | % m.68
  <c'' e'' g'' c'''>8-.\arpeggio r8 r8 \clef bass <c g e'>8-.\arpeggio r8 r8 | % m.69
  \voiceOne <e g c'>2. | % m.70
  \bar "|."
}

lhLower = {
  \voiceTwo

  % Page 8, System 1 (mm. 1-5)
  s2. | % m.1
  s2. | % m.2
  s2. | % m.3
  s2. | % m.4
  s2. | % m.5

  % Page 8, System 2 (mm. 6-10)
  s2. | % m.6
  s4. d4. | % m.7
  s2. | % m.8
  s4. e4. | % m.9
  s4. e4. | % m.10

  % Page 8, System 3 (mm. 11-15)
  s2. | % m.11
  s2. | % m.12
  s2. | % m.13
  s2. | % m.14
  s2. | % m.15

  % Page 8, System 4 (mm. 16-20)
  s2. | % m.16
  s2. | % m.17
  s2. | % m.18
  s4. d4. | % m.19
  s2. | % m.20

  % Page 8, System 5 (mm. 21-25)
  s4. e4. | % m.21
  s4. e4. | % m.22
  s2. | % m.23
  s2. | % m.24
  s2. | % m.25

  % Page 9, System 1 (mm. 26-30)
  s2. | % m.26
  dis4. s4. | % m.27
  s2. | % m.28
  s2. | % m.29
  bes,,8[ bes, des bes bes, ges,] | % m.30

  % Page 9, System 2 (mm. 31-35)
  es,8[ des f des' des bes,] | % m.31
  f,8[ f as f' f des] | % m.32
  s2. | % m.33
  s2. | % m.34
  g4 e!8 c4 as,8 | % m.35

  % Page 9, System 3 (mm. 36-40)
  f,4 des,8 bes,,4 g,,8 | % m.36
  s2. | % m.37
  s2. | % m.38
  s2. | % m.39
  s2. | % m.40

  % Page 9, System 4 (mm. 41-44)
  s2. | % m.41
  s2. | % m.42
  s2. | % m.43
  s2. | % m.44

  % Page 9, System 5 (mm. 45-48)
  s2. | % m.45
  s2. | % m.46
  s2. | % m.47
  s2. | % m.48

  % Page 10, System 1 (mm. 49-52)
  s4. g,4. | % m.49
  s2. | % m.50
  s4. g,4. | % m.51
  s2. | % m.52

  % Page 10, System 2 (mm. 53-56)
  s2. | % m.53
  s2. | % m.54
  s2. | % m.55
  g8([_\markup { \italic \bold "legato" } a b d' c' e']) | % m.56

  % Page 10, System 3 (mm. 57-61)
  g8([ a b d' c' e']) | % m.57
  s4. g4.~ | % m.58
  g4.~ g4 g8~ | % m.59
  g4.~ g4 g8~ | % m.60
  g4.~ g4 g8~ | % m.61

  % Page 10, System 4 (mm. 62-65)
  g4. s4. | % m.62
  s2. | % m.63
  s2. | % m.64
  s2. | % m.65

  % Page 10, System 5 (mm. 66-70)
  c,8-. r8 r8 c,,8 r8 r8 | % m.66
  s2. | % m.67
  s2. | % m.68
  s2. | % m.69
  <c, g, c>2. | % m.70
}

dynamics = {
  % Page 8 (mm. 1-25)
  s2.\moltoPLeggiero | % m.1
  s2. | % m.2
  s2. | % m.3
  s2. | % m.4
  s2. | % m.5
  s2. | % m.6
  s2. | % m.7
  s4\< s8\! s4\> s8\! | % m.8
  s2. | % m.9
  s4.\< s4 s8\! | % m.10
  s2. | % m.11
  s2. | % m.12
  s2. | % m.13
  s2. | % m.14
  s2. | % m.15
  s2. | % m.16
  s2. | % m.17
  s2. | % m.18
  s2. | % m.19
  s4\< s8\! s4\> s8\! | % m.20
  s2. | % m.21
  s4.\< s4 s8\! | % m.22
  s4._\markup { \italic \bold "cresc." } s4 s8\sf | % m.23
  s4 s8\sf s4 s8\sf | % m.24
  s2.\p | % m.25

  % Page 9 (mm. 26-48)
  s4. s4.\< | % m.26
  s4. s4\! s8\sf | % m.27
  s4 s8\sf s4 s8\sf | % m.28
  s2.\p | % m.29
  s4. s4.\< | % m.30
  s2. | % m.31
  s2. | % m.32
  s2.\f | % m.33
  s2. | % m.34
  s2. | % m.35
  s2. | % m.36
  s4.\sfp s4.\< | % m.37
  s4.\> s4 s8\! | % m.38
  s4. s4.\> | % m.39
  s4. s4 s8\! | % m.40
  s2.\pDolce | % m.41
  s4. s4.\< | % m.42
  s4.\! s4.\f | % m.43
  s4. s4.\sf | % m.44
  s4.\pLeggiero s4 s8\< | % m.45
  s2. | % m.46
  s4.\f s4.\< | % m.47
  s4. s4.\sf | % m.48

  % Page 10 (mm. 49-70)
  s2.\p | % m.49
  s4\< s8\! s4\> s8\! | % m.50
  s2. | % m.51
  s4. s4._\markup { \italic \bold "cresc." } | % m.52
  s2. | % m.53
  s2. | % m.54
  s4.\< s4 s8\! | % m.55
  s8\f s4\> s4 s8\! | % m.56
  s8\f s4\> s4 s8\! | % m.57
  s2.\f | % m.58
  s4. s4_\markup { \italic \bold "dim." } s8\> | % m.59
  s4\! s8 s4 s8\> | % m.60
  s4\! s8 s4 s8\p | % m.61
  s2. | % m.62
  s2. | % m.63
  s2. | % m.64
  s2. | % m.65
  s2. | % m.66
  s2. | % m.67
  s2. | % m.68
  s4. s4.\f | % m.69
  s2. | % m.70
}

music = \new PianoStaff <<
  \new Staff = "rh" <<
    \new Voice = "rhUpper" \rhUpper
    \new Voice = "rhLower" \rhLower
  >>
  \new Dynamics = "dyn" \dynamics
  \new Staff = "lh" <<
    \new Voice = "lhUpper" \lhUpper
    \new Voice = "lhLower" \lhLower
  >>
>>

\score {
  \music
  \layout {}
}

\score {
  \unfoldRepeats \music
  \midi {
    \tempo 4. = 80
  }
}
