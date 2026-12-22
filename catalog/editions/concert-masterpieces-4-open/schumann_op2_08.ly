\version "2.26.0"

\header {
  title = "Papillons, No. 8"
  subtitle = "Op. 2, No. 8"
  composer = "Robert Schumann (1810-1856)"
  source = "Augener's Edition, London (1900), rev. O. Thümer, pl. 6220, p. 8"
  tagline = ##f
}

global = {
  \time 3/4
  \tempo 4 = 132
}

right = {
  \global
  \clef treble

  % Part A (mm. 1-8, C-sharp minor)
  \key cis \minor
  \repeat volta 2 {
    % m. 1
    <cis'' e'' gis'' cis'''>8-. <cis'' e'' gis'' cis'''>-. <cis'' e'' gis'' cis'''>4-. <gis' e'' gis''>4( |
    % m. 2
    <a' e'' a''>4 <gis' e'' gis''>4 <fis' dis'' fis''>4) |
    % m. 3
    <cis'' e'' gis'' cis'''>8-. <cis'' e'' gis'' cis'''>-. <cis'' e'' gis'' cis'''>4-. <gis' e'' gis''>4( |
    % m. 4
    <a' e'' a''>4 <gis' e'' gis''>4 <fis' dis'' fis''>4) |
    % m. 5
    <e' cis'' e''>8 <e' cis'' e''>8 <e' gis' e''>4 <d'! a' d''!>4( |
    % m. 6
    <cis' a' cis''>8) <cis' a' cis''>8 <cis' fis' cis''>4 <b eis'! b'>4( |
    % m. 7
    <a fis' a'>8) <a cis' a'>8 <a cis' dis' a'>4 <ais cis' dis' ais'>4( |
    % m. 8
    <gis bis! dis' gis'>8) <gis bis dis' gis'>8 <gis bis dis' gis'>4 <gis bis dis' gis'>4 |
  }

  % Part B (mm. 9-16, D-flat major)
  \key des \major
  \repeat volta 2 {
    % m. 9
    <aes' des'' f''>8 <aes' des'' f''>8 <aes' des'' f''>4 <a'! des'' f''>4 |
    % m. 10
    <bes' des'' f''>8( <c'' des'' ees''>8) <c'' des'' ees''>4 <c'' des'' ees''>4 |
    % m. 11
    <des'' ees'' bes''>8 <des'' ees'' bes''>8 <des'' ees'' bes''>4 <des'' fes'' bes''>4 |
    % m. 12
    <des'' fes'' bes''>8( <c'' ees'' aes''>8) <c'' ees'' aes''>4 <c'' ees'' aes''>4 |
    % m. 13
    <ees'' f''! c'''>8 <ees'' f'' c'''>8 <ees'' f'' c'''>4 <ees'' aes'' c'''>4 |
    % m. 14
    <ees'' aes'' c'''>8( <des'' f'' des'''>8) <des'' f'' des'''>4 <des'' f'' des'''>4 |
    % m. 15
    <a'! f'' ees'''>8\arpeggio( c''8) <c'' ees''>4 <c'' ees''>4 |
    % m. 16
    <des'' fes'' bes''>8( <bes' des'' aes''>8) <bes' des'' aes''>4 <bes' des'' aes''>4 |
  }

  % Part C (mm. 17-32, D-flat major)
  \repeat volta 2 {
    % m. 17
    <bes' des'' f'' bes''>8 <bes' des'' f'' bes''>8\arpeggio <bes' des'' f'' bes''>4 <c'' ees'' aes''>4 |
    % m. 18
    <a'! c'' ees'' a''!>8 <a' c'' ees'' a''>8\arpeggio <a' c'' ees'' a''>4 <bes' des'' ges''>4 |
    % m. 19
    <bes' ees'' f''>8 <bes' ees'' f''>8 <bes' ees'' f''>4 <bes' des'' ges''>4 |
    % m. 20
    <bes' des'' f''>8( <c'' ees''>8) <c'' ees''>4 <c'' ees''>4 |
    % m. 21
    <bes' des'' f'' bes''>8 <bes' des'' f'' bes''>8 <bes' des'' f'' bes''>4 <bes' des'' aes''>4 |
    % m. 22
    <des'' aes'' ces'''>8 <des'' aes'' ces'''>8 <des'' aes'' ces'''>4 <des'' aes'' des'''>4 |
    % m. 23
    <ees'' bes'' ees'''>8 <ees'' bes'' ees'''>8 <e''! bes'' e'''!>4 <ees'' bes'' ees'''>4 |
    % m. 24
    <a''! c''' f'''>2 <aes' des'' fes'' aes''>4( |
    % m. 25
    <f' des'' f''>8) <aes' des'' f''>8 <aes' des'' f''>4 <a'! des'' f''>4 |
    % m. 26
    <bes' des'' f''>8( <c'' des'' ees''>8) <c'' des'' ees''>4 <c'' des'' ees''>4 |
    % m. 27
    <des'' ees'' bes''>8 <des'' ees'' bes''>8 <des'' ees'' bes''>4 <des'' fes'' bes''>4 |
    % m. 28
    <des'' fes'' bes''>8( <c'' ees'' aes''>8) <c'' ees'' aes''>4 <c'' ees'' aes''>4 |
    % m. 29
    <ees'' f''! c'''>8 <ees'' f'' c'''>8 <ees'' f'' c'''>4 <ees'' aes'' c'''>4 |
    % m. 30
    <ees'' aes'' c'''>8( <des'' f'' des'''>8) <des'' f'' des'''>4 <c'' a''! c'''>4 |
    % m. 31
    <des'' bes'' des'''>8 <des'' bes'' des'''>8 <des'' bes'' des'''>4 <ges' bes' ges''>4 |
    % m. 32
    <<
      { \voiceOne aes''2.-> }
      \new Voice { \voiceTwo <aes' f''>8( <f' des''>8) <f' des''>4 r4 }
    >> |
  }
}

left = {
  \global
  \clef bass

  % Part A (mm. 1-8, C-sharp minor)
  \key cis \minor
  \repeat volta 2 {
    % m. 1
    <cis cis'>8-. <cis cis'>-. <cis cis'>4-. <e e'>4( |
    % m. 2
    <fis fis'>4 <e e'>4 <dis dis'>4) |
    % m. 3
    <cis cis'>8-. <cis cis'>-. <cis cis'>4-. <e e'>4( |
    % m. 4
    <fis fis'>4 <e e'>4 <dis dis'>4) |
    % m. 5
    <cis cis'>4 <cis, cis>4 <b, b>4 |
    % m. 6
    <a, a>4 <a,, a,>4 <gis, gis>4 |
    % m. 7
    <fis, fis>4 <fis,, fis,>4 <fisis,, fisis,>4 |
    % m. 8
    <gis,, gis,>8 <gis,, gis,>8 <gis,, gis,>4 <gis,, gis,>4 |
  }

  % Part B (mm. 9-16, D-flat major)
  \key des \major
  \repeat volta 2 {
    % m. 9
    des4 <aes des' f'>4 <a! des' f'>4 |
    % m. 10
    ges,4 <c' des' ees'>4 <c' des' ees'>4 |
    % m. 11
    g,!4 <bes des' ees'>4 <bes des' fes'>4 |
    % m. 12
    aes,4 <aes c' ees'>4 <aes c' ees'>4 |
    % m. 13
    a,!4 <a! ees' f'>4 <a! ees' ges'>4 |
    % m. 14
    bes,4 <bes des' f'>4 <bes des' f'>4 |
    % m. 15
    f4 <c' ees'>4 <c' ees'>4 |
    % m. 16
    bes,4 <bes des' f'>4 <bes des' f'>4 |
  }

  % Part C (mm. 17-32, D-flat major)
  \repeat volta 2 {
    \clef treble
    % m. 17
    <bes des' f' ges'>8 <bes des' f' ges'>8\arpeggio <bes des' f' ges'>4 <bes des' f'>4 |
    % m. 18
    <a! c' ees' f'>8 <a c' ees' f'>8\arpeggio <a c' ees' f'>4 <a c' ees'>4 |
    % m. 19
    <g! bes c' des'>8 <g bes c' des'>8 <g bes c' des'>4 <g bes des' f'>4 |
    % m. 20
    <g! bes des' f'>8( <aes c' ees'>8) <aes c' ees'>4 <aes c' ees'>4 |
    % m. 21
    <bes des' f' ges'>8 <bes des' f' ges'>8 <bes des' f' ges'>4 <aes c' ees'>4 |
    % m. 22
    <g! bes des' f'>8 <g bes des' f'>8 <g bes des' f'>4 <g bes des'>4 |
    % m. 23
    <g c' ees'>8 <g c' ees'>8 <g! c' des' ees'>4 <g c' des' ees'>4 |
    % m. 24
    <g! bes des' f'>2 \clef bass <aes,, aes,>4->( |
    % m. 25
    <des, des>8) <aes des' f'>8 <aes des' f'>4 <a! des' f'>4 |
    % m. 26
    ges,4 <c' des' ees'>4 <c' des' ees'>4 |
    % m. 27
    g,!4 <bes des' ees'>4 <bes des' fes'>4 |
    % m. 28
    aes,4 <aes c' ees'>4 <aes c' ees'>4 |
    % m. 29
    a,!4 <a! ees' f'>4 <a! ees' ges'>4 |
    % m. 30
    bes,4 <bes des' f'>4 <a! c' f'>4 |
    % m. 31
    ges,4 <aes des' f'>4 <aes ees' ges'>4 |
    % m. 32
    <aes des'>8( <des des'>8) <des des'>4 r4 |
  }
}

dynamics = {
  \repeat volta 2 {
    % m. 1
    s2.\ff |
    % mm. 2-8
    s2. | s2. | s2. | s2. | s2. | s2. | s2. |
  }
  \repeat volta 2 {
    % m. 9
    s8\p s8\> s4 s4\! |
    % m. 10
    s4\> s4 s4\! |
    % m. 11
    s4\> s4 s4\! |
    % m. 12
    s4\> s4 s4\! |
    % m. 13
    s4\> s4 s4\! |
    % m. 14
    s4\> s4 s4\! |
    % m. 15
    s4\> s4 s4\! |
    % m. 16
    s4\> s4 s4\! |
  }
  \repeat volta 2 {
    % m. 17
    s2.^\markup { \italic "poco rit." } |
    % m. 18
    s2. |
    % m. 19
    s2 s4\> |
    % m. 20
    s2.\! |
    % m. 21
    s2.\< |
    % m. 22
    s2. |
    % m. 23
    s2 s4\f\! |
    % m. 24
    s2 s4\> |
    % m. 25
    s2.\! |
    % m. 26
    s2. |
    % m. 27
    s2 s4\> |
    % m. 28
    s2.\! |
    % m. 29
    s2 s4\> |
    % m. 30
    s2.\! |
    % m. 31
    s2^\markup { \italic "riten." } s4\> |
    % m. 32
    s4\> s4 s4\! |
  }
}

\score {
  \new PianoStaff <<
    \new Staff = "right" \right
    \new Dynamics \dynamics
    \new Staff = "left" \left
  >>
  \layout { }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "right" \right
      \new Staff = "left" \left
    >>
  }
  \midi {
    \tempo 4 = 132
  }
}
