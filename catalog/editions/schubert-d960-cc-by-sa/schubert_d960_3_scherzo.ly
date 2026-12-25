\version "2.26.0"

ffz = #(make-dynamic-script "ffz")

\header {
  title = "Sonate in B, D. 960"
  subtitle = "III. Scherzo: Allegro vivace con delicatezza"
  composer = "Franz Schubert"
  opus = "D. 960"
  source = "Wikimedia Commons / IMSLP typeset by Karl Paulsson (2011), CC BY-SA 3.0"
  copyright = "Creative Commons Attribution-ShareAlike 3.0"
  tagline = ##f
}

% Visual transcription from d960_src.pdf (pp. 31-36 / printed pp. 30-35).
% Source SHA-256: 33e565d8f8aa92cd73356bdf26dbab3b4eff33b1d862df5273b566270956a6f1
% Provenance: Modern 2011 typeset by Karl Paulsson (b. 1936), CC BY-SA 3.0
%   (https://creativecommons.org/licenses/by-sa/3.0/), mirrored via IA to Wikimedia Commons
%   (IA/Commons mirror mislabels it "Public domain"). NOT a pre-1931 engraving.
% Editorial notes from source:
%   - Source uses continuous bar numbers 496..586 (Scherzo I, 91 bars), resets 1..30 (Trio),
%     then 31..124 (written-out Scherzo Da Capo + Coda, 94 bars) — 215 written bars total.
%   - Source prints NO ":||" repeat at m.511 (end of Scherzo A), only "||:" at m.512
%     with 1st ending m.585 ":||" and 2nd ending m.586. Transcribed faithfully here.
%   - Source writes "q = 240" (missing quarter-note glyph); encoded as \tempo 4 = 240.
%   - Source omits "Trio" heading and Da Capo text, writing out DC explicitly without repeats.
%   - Courtesy 2/4 cue (and trailing bass clef cue) after m.124 omitted for standalone III.
%   - m.502 LH (and DC m.37 LH) prints a stray courtesy (natural) at E4 height; pitches are
%     <c' ees'>8 f' (F7/C harmony).
%   - m.508-509 RH dyad upper note sits in space E5 (ees'', F#dim7 / Eb/G), not F5.
%   - Trio m.3 LH b.2 prints A2 with no natural (aes, under RH <a c' f'>); preserved as printed.
%   - Trio m.21 b.3 -> m.22 b.1 RH ties A4 (a', natural from m.21 b.1, no courtesy accidental after system break).
%   - Coda mm.121-124 LH stays in treble clef (<f' bes'>, <d' f' bes'>, <bes f' bes'>).

% -----------------------------------------------------------------------------
% SCHERZO A (source mm. 496-511, DC mm. 31-46; 16 bars)
% -----------------------------------------------------------------------------
scherzoARH = {
  % m.496
  bes''4(\pp a'' bes'' |
  % m.497
  g''4 a''8 bes'' c''' d''') |
  % m.498
  bes''4( c'''8 bes'' a'' g'') |
  % m.499
  f''4-. f''-. f''-. |
  % m.500
  fis''4( fis''') fis'''-. |
  % m.501
  g'''4( g'') g''-. |
  % m.502 (LilyPond \ottava #1 takes sounding pitches!)
  a''8-. r8 \ottava #1 \acciaccatura bes'''8 a'''8\( g''' a'''4 |
  % m.503
  bes'''8-.\) r8 \acciaccatura c'''8 bes''8( a'' bes'') r8 \ottava #0 |
  % m.504
  <bes' d''>8 f'' <bes' d''> f'' <bes' d''> f'' |
  % m.505
  <bes' ees''>8 g'' <bes' ees''> g'' <bes' ees''> g'' |
  % m.506
  <bes' d''>8 f'' <bes' d''> f'' <bes' d''> f'' |
  % m.507
  <a' ees''>8 f'' <a' ees''> f'' <a' ees''> f'' |
  % m.508
  <a' ees''>8 a'' <a' ees''> a'' <a' ees''> a'' |
  % m.509
  <bes' ees''>8 bes'' <bes' ees''> a'' <bes' ees''> a'' |
  % m.510
  <aes' d''>8 f'' <aes' d''> f'' <aes' d''> f'' |
  % m.511
  <g' ees''>8 g'' <g' ees''> a'' <ees' bes'>8 r8 |
}

scherzoALH = {
  \clef treble
  % m.496
  <bes d'>8 f' <bes d'> f' <bes d'> f' |
  % m.497
  <bes ees'>8 g' <bes ees'> g' <bes ees'> g' |
  % m.498
  <bes d'>8 f' <bes d'> f' <bes d'> f' |
  % m.499
  <a ees'>8 f' <a ees'> f' <a ees'> f' |
  % m.500
  <a ees'>8 fis' <a ees'> fis' <a ees'> fis' |
  % m.501
  <bes ees'>8 g' <bes ees'> g' <bes ees'> g' |
  % m.502
  <c' ees'>8 f' <c' ees'> f' <c' ees'> f' |
  % m.503
  <bes d'>8 f' <bes d'> f' <bes d'> f' |
  \clef bass
  % m.504
  bes4( a bes |
  % m.505
  g4 a8 bes c' d') |
  % m.506
  bes4( c'8 bes a g) |
  % m.507
  f4-. f-. f-. |
  % m.508
  fis4( fis') fis'-. |
  % m.509
  g'4( g) g-. |
  % m.510
  bes8-. r8 \acciaccatura c8 bes,8\( a, bes,4~ |
  % m.511
  bes,8-.\) r8 \acciaccatura f,8 ees,8( d, ees,) r8 |
}

% -----------------------------------------------------------------------------
% SCHERZO B (source mm. 512-563, DC mm. 47-98; 52 bars)
% -----------------------------------------------------------------------------
scherzoBRH = {
  % m.512
  bes''8\p r8 \acciaccatura a''8 g''8\( f'' g''4 |
  % m.513
  bes''8\) r8 \acciaccatura g''8 f''\( e'' f''4\) |
  % m.514
  c'''4( bes''8 aes'' g'' f'') |
  % m.515
  c'''4( c'') c'' |
  % m.516
  <aes' c''>8\< ees'' <aes' c''> ees'' <aes' c''> ees''\! |
  % m.517
  <aes' f''>8\> aes'' <aes' f''> aes'' <aes' f''> aes''\! |
  % m.518
  <aes' c''>8 ees'' <aes' c''> ees'' <aes' c''> ees'' |
  % m.519
  <g' ees''>8 f'' <g' ees''> f'' <g' ees''> f'' |
  % m.520
  <aes' c'' ees''>8 r8 \acciaccatura des''8 c''8\( bes' c''4 |
  % m.521
  ees''8\) r8 \acciaccatura bes'8 aes'8\( g' aes'4\) |
  % m.522
  f''4( ees''8 des'' c'' bes') |
  % m.523
  f''4( g') g' |
  % m.524
  <des'' f''>8\< aes'' <des'' f''> aes'' <des'' f''> aes''\! |
  % m.525
  <des'' bes''>8\> des''' <des'' bes''> des''' <des'' bes''> des'''\! |
  % m.526
  <des'' f''>8 aes'' des'' aes'' <des'' f''> aes'' |
  % m.527
  <bes' ges''>8 aes'' <bes' ges''> aes'' <bes' ges''> aes'' |
  % m.528
  <bes' des'' ges''>4\pp r4 r4 |
  % m.529
  R2. |
  % m.530
  <des'' f'' aes''>8\arpeggio\accent-\staccatissimo r8 ges''8( f'' ees'' des'') |
  % m.531
  <aes' ces'' ees''>8\arpeggio\accent-\staccatissimo r8 des''8( ces'' bes' aes') |
  % m.532
  <des'' f'' aes''>8\arpeggio\accent-\staccatissimo r8 ges''8( f'' ees'' des'') |
  % m.533
  <ges'' bes'' des'''>4-.\f <ges'' bes'' des'''>-.\p <ges'' bes'' des'''>-. |
  % m.534
  R2. |
  % m.535
  R2. |
  % m.536
  ges'4\(\pp \acciaccatura aes'8 ges'4 f' |
  % m.537
  f'4\accent ges'8 aes' bes' ces'' |
  % m.538
  c''4\accent bes'8 c'' des'' ees''\) |
  % m.539
  f''4-. f''-. f''-. |
  % m.540
  R2. |
  % m.541
  R2. |
  % m.542
  <des'' f'' aes''>8\arpeggio\accent-\staccatissimo r8 ges''8( f'' ees'' des'') |
  % m.543
  <aes' ces'' ees''>8\arpeggio\accent-\staccatissimo r8 des''8( ces'' bes' aes') |
  % m.544
  <des'' f'' aes''>8\arpeggio\accent-\staccatissimo r8 ges''8( f'' ees'' des'') |
  % m.545
  <fis'' a'' cis'''>4\f <fis'' a'' cis'''>\p <fis'' a'' cis'''> |
  % m.546
  R2. |
  % m.547
  R2. |
  % m.548
  cis''4\(\pp \acciaccatura e''8 d''4 cis'' |
  % m.549
  b'4\accent cis''8 d'' e'' fis''\) |
  % m.550
  gis''4(\accent fis''8 gis'' a'' b'') |
  % m.551
  cis'''4-. cis'''-. cis'''-. |
  % m.552
  R2. |
  % m.553
  cis''4^\markup{\italic "sempre pp"} cis'' cis'' |
  % m.554
  cis''4( d''8 cis'' b' d'') |
  % m.555
  d''4-. d''-. d''-. |
  % m.556
  d'''4-.( d'''-. d'''-.) |
  % m.557
  R2. |
  % m.558
  d''4 d'' d'' |
  % m.559
  d''4( e''8 d'' c'' f'') |
  % m.560
  d''4-. d''-. d''-. |
  % m.561
  d'''4-. d'''-. d'''-. |
  % m.562
  d''4( cis'' d'' |
  % m.563
  d'''4 cis''' d''') |
}

scherzoBLH = {
  \clef treble
  % m.512
  <f' a'>8 c'' <f' a'> c'' <f' a'> c'' |
  % m.513
  <f' a'>8 c'' <f' a'> c'' <ees' g'> c'' |
  % m.514
  <c' f'>8 aes' <c' f'> aes' <c' f'> aes' |
  % m.515
  <c' f'>8 g' <c' e'> <c' e'> g' r8 |
  \clef bass
  % m.516
  << { \voiceOne c'4( des'4 c'4 | aes4 f4 g4) | \acciaccatura bes8 aes4\( g4 aes4 | bes2 a4\) }
     \new Voice { \voiceTwo aes2. | ees2. | f2.~ | f2. } >> \oneVoice |
  % m.520
  <aes c'>8 ees' <aes c'> ees' <aes c'> ees' |
  % m.521
  <g bes>8 ees' <g bes> ees' <ges bes> ees' |
  % m.522
  <f bes>8 des' <f bes> des' <f bes> des' |
  % m.523
  <f bes>8 c' <f a> c' <f a> c' |
  % m.524
  << { \voiceOne f'4( ges'4 f'4 | des'4 bes4 c'4) | \acciaccatura ees'8 des'4\( c'4 des'4 | ees'2 d'4\) }
     \new Voice { \voiceTwo des'2. | ges2. | aes2.~ | aes2. } >> \oneVoice |
  % m.528
  <bes des'>4-. des-. des-. |
  % m.529
  <bes des'>4-. des-. des-. |
  % m.530
  <bes des'>4-. des-. des-. |
  % m.531
  <ces' ges'>4-. des-. des-. |
  % m.532
  <bes des'>4-. des-. des-. |
  % m.533
  <des' ges'>4-. des-. des-. |
  % m.534
  <ges bes des'>4-.\> des-. des-. |
  % m.535
  <ges bes des'>4-. des-. des-.\! |
  % m.536
  <aes des'>4-. des-. des-. |
  % m.537
  <f aes>4-. ges,-. ges,-. |
  % m.538
  <ges bes des'>4-. ees-. ees-. |
  % m.539
  <aes des'>4-. des-. des-. |
  % m.540
  <aes des'>4 des des |
  % m.541
  <aes des'>4 des des |
  % m.542
  <bes des'>4 des des |
  % m.543
  <ces' ges'>4 des des |
  % m.544
  <bes des'>4 des des |
  % m.545
  <cis' fis'>4 cis cis |
  % m.546
  <a cis' fis'>4\> cis cis |
  % m.547
  <a cis' fis'>4 cis cis\! |
  % m.548
  <a cis' fis'>4 cis cis |
  % m.549
  <cis' e'>4 d d |
  % m.550
  <c' d'>4 c c |
  % m.551
  <cis' e'>4 a a |
  % m.552
  <cis' e'>4 a a |
  % m.553
  <d' f'>4 a a |
  % m.554
  <d' f'>4 gis gis |
  % m.555
  <b c'>4 a a |
  % m.556
  <b c'>4 a a |
  % m.557
  <b c'>4 a a |
  % m.558
  <b c'>4 a a |
  % m.559
  <c' e'>4 a a |
  % m.560
  <c' e'>4 a a |
  % m.561
  <c' e'>4 a a |
  % m.562
  <a c'>8 e' <a c'> e' <a c'> e' |
  % m.563
  <aes c'>8 e' <aes c'> e' <aes c'> e' |
}

% -----------------------------------------------------------------------------
% SCHERZO A' (source mm. 564-584 = 21 bars; endings m.585 (1.), m.586 (2.))
% -----------------------------------------------------------------------------
scherzoAPrimeRH = {
  % m.564
  bes''4( a'' bes'' |
  % m.565
  g''4 a''8 bes'' c''' d''') |
  % m.566
  bes''4( c'''8 bes'' a'' g'') |
  % m.567
  f''4-. f''-. f''-. |
  % m.568
  fis''4( fis''') fis'''-. |
  % m.569
  g'''4( g'') g''-. |
  % m.570
  a''8-. r8 \ottava #1 \acciaccatura bes'''8 a'''8\( g''' a'''4 |
  % m.571
  bes'''8-.\) r8 \acciaccatura c'''8 bes''8( a'' bes'') r8 \ottava #0 |
  % m.572
  <d'' f''>8\mf bes'' <d'' f''> bes'' <d'' f''> bes'' |
  % m.573
  <d'' f''>8 a'' <d'' f''> a'' <d'' f''> a'' |
  % m.574
  <d'' f''>8 g'' <d'' f''> g'' <d'' f''> g'' |
  % m.575
  <bes' f''>8 ges'' <bes' f''> ges'' <bes' f''> ges'' |
  % m.576
  <bes' ges''>8 bes'' <bes' ges''> bes'' <bes' ges''> a'' |
  % m.577
  <d'' f''>8 c''' <d'' f''> c''' <d'' f''> bes'' |
  % m.578
  <c'' f''>8 bes'' <c'' f''> bes'' <c'' f''> bes'' |
  % m.579
  <d'' bes''>8 d''' <d'' bes''> d''' <d'' bes''> d''' |
  % m.580
  <ees'' a''>8 c''' <ees'' a''> c''' <ees'' a''> c''' |
  % m.581
  <d'' bes''>8 d''' <d'' bes''> d''' <d'' bes''> d''' |
  % m.582
  <ees'' a''>8 c''' <ees'' a''> c''' <ees'' a''> c''' |
  % m.583
  <d'' bes''>8 d''' <d'' bes''> d''' <d'' bes''> d''' |
  % m.584
  <ees'' a''>8 c''' <ees'' a''> c''' <ees'' a''> c''' |
}

scherzoAPrimeLH = {
  \clef treble
  % m.564
  <bes d'>8 f' <bes d'> f' <bes d'> f' |
  % m.565
  <bes ees'>8 g' <bes ees'> g' <bes ees'> g' |
  % m.566
  <bes d'>8 f' <bes d'> f' <bes d'> f' |
  % m.567
  <a ees'>8 f' <a ees'> f' <a ees'> f' |
  % m.568
  <a ees'>8 fis' <a ees'> fis' <a ees'> fis' |
  % m.569
  <bes ees'>8 g' <bes ees'> g' <bes ees'> g' |
  % m.570
  <c' ees'>8 f' <c' ees'> f' <c' ees'> f' |
  % m.571
  <bes d'>8 f' <bes d'> f' <bes d'> f' |
  % m.572
  f'4( d' f' |
  % m.573
  c'4 d'8 ees' f' g') |
  % m.574
  f'4( g'8 f' ees' d') |
  % m.575
  c'4-. c'-. c'-. |
  % m.576
  b4( g'-.) g'-. |
  % m.577
  g'4( c'-.) c'-. |
  \clef bass
  % m.578
  f'8-. r8 \acciaccatura c'8 bes8\( a bes4~ |
  % m.579
  bes8-.\) r8 \acciaccatura c8 bes,8( a, bes,4) |
  % m.580
  f,4( g,8 a, bes, c) |
  % m.581
  bes,4 bes, bes, |
  % m.582
  f4( g8 a bes c') |
  % m.583
  bes4 bes bes |
  \clef treble
  % m.584
  d'4( ees'8 f' g' a') |
}

% -----------------------------------------------------------------------------
% TRIO (source mm. 1-30; B-flat minor, 5 flats)
% -----------------------------------------------------------------------------
trioRH = {
  \key bes \minor
  \repeat volta 2 {
    % Trio m.1
    <des' f'>2\p <ees' ges'>4~ |
    % Trio m.2
    <ees' ges'>4-.( <c' ees' f'>-. <bes des' f'>-.) |
    % Trio m.3
    <a c' f'>2 <a c' f'>4~ |
    % Trio m.4
    <a c' f'>4-.( <bes des' f'>-. <c' ees' f'>-.) |
    % Trio m.5
    <des' f'>2 <ees' ges'>4~ |
    % Trio m.6
    <ees' ges'>4-.( <c' ees' f'>-. <bes des' f'>-.) |
    % Trio m.7
    <aes c' f'>2\pp <aes des' f'>4~ |
    % Trio m.8
    <aes des' f'>4 <aes f' aes'> <aes f' aes'> |
    % Trio m.9
    <aes c' f'>2 <aes des' f'>4~ |
    % Trio m.10
    <aes des' f'>4 r4 r4 |
  }
  \repeat volta 2 {
    % Trio m.11
    <bes des' ges'>2\> <bes des' ges'>4~ |
    % Trio m.12
    <bes des' ges'>4 <bes des' aes'> <bes des' bes'> |
    % Trio m.13
    <aes c' f'>2 <aes c' f'>4~ |
    % Trio m.14
    <aes c' f'>4 <g c' e'> <g c' e'>\! |
    % Trio m.15
    <aes c' ees'>2\p <aes c' ees'>4 |
    % Trio m.16
    <bes des' ees'>4 <g bes ees'> <g bes ees'> |
    % Trio m.17
    <c' ees' aes'>2\< <c' ees' aes'>4~\! |
    % Trio m.18
    <c' ees' a'>4\> <c' ees' f'> <c' ees' f'>\! |
    % Trio m.19
    <f' des''>2 <f' des''>4~ |
    % Trio m.20
    <f' des''>4 <ees' f' c''> <des' f' bes'> |
    % Trio m.21
    <c' f' a'>2 <c' f' a'>4~ |
    % Trio m.22
    <c' f' a'>4 <des' f' bes'> <ees' f' c''> |
    % Trio m.23
    <ees' ges'>2 <ees' ges'>4~ |
    % Trio m.24
    <ees' ges'>4 <c' des' f'> <bes des' f'> |
    % Trio m.25
    <aes c' f'>2 <aes c' f'>4~ |
    % Trio m.26
    <aes c' f'>4 <g aes c' ees'>\p <g aes c' ees'> |
    \alternative {
      \volta 1 {
        % Trio m.27
        <f aes des'>2 <f bes des'>4~ |
        % Trio m.28
        <f bes des'>4 r4 r4 |
      }
      \volta 2 {
        % Trio m.29
        <f aes des'>2 <f bes des'>4~ |
        % Trio m.30
        <f bes des'>4 r4 r4 |
      }
    }
  }
}

trioLH = {
  \key bes \minor
  \clef bass
  \repeat volta 2 {
    % Trio m.1
    r4 bes,4-. r4 |
    % Trio m.2
    des4\sfz-\staccatissimo r4 r4 |
    % Trio m.3
    r4 aes,4-. r4 |
    % Trio m.4
    ges,4\sfz-\staccatissimo r4 r4 |
    % Trio m.5
    r4 bes,4-. r4 |
    % Trio m.6
    des4\sfz-\staccatissimo r4 r4 |
    % Trio m.7
    r4 f,4-. r4 |
    % Trio m.8
    aes,,4\sfz-\staccatissimo-\accent r4 r4 |
    % Trio m.9
    r4 des,4 r4 |
    % Trio m.10
    des,4-. des4-. c4-. |
  }
  \repeat volta 2 {
    % Trio m.11
    r4 bes,4 r4 |
    % Trio m.12
    ees4\sfz r4 r4 |
    % Trio m.13
    r4 c4 r4 |
    % Trio m.14
    c,4\sfz-\staccatissimo r4 r4 |
    % Trio m.15
    r4 c4 r4 |
    % Trio m.16
    ees4\sfz-\staccatissimo r4 r4 |
    % Trio m.17
    r4 aes,4-. ges,4-. |
    % Trio m.18
    f,4\sfz-\staccatissimo r4 r4 |
    % Trio m.19
    r4 bes4 r4 |
    % Trio m.20
    des'4\sfz r4 r4 |
    % Trio m.21
    r4 ges4 r4 |
    % Trio m.22
    f4\sfz r4 r4 |
    % Trio m.23
    r4 bes,4 r4 |
    % Trio m.24
    ees4\sfz r4 r4 |
    % Trio m.25
    r4 f,4 r4 |
    % Trio m.26
    f,,4\ffz r4 r4 |
    \alternative {
      \volta 1 {
        % Trio m.27
        r4 bes,,4\p r4 |
        % Trio m.28
        bes,4-. des4-. c4-. |
      }
      \volta 2 {
        % Trio m.29
        r4 bes,,4\p r4 |
        % Trio m.30
        bes,4 r4 r4 |
      }
    }
  }
}

% -----------------------------------------------------------------------------
% FULL MOVEMENT ASSEMBLY
% -----------------------------------------------------------------------------
\score {
  \new PianoStaff \with {
    instrumentName = "Klavier"
  } <<
    \new Staff = "right" {
      \clef treble
      \key bes \major
      \time 3/4
      \tempo "Allegro vivace con delicatezza" 4 = 240
      % Scherzo A (mm. 496-511)
      \scherzoARH
      % Scherzo B + A' (mm. 512-586)
      \repeat volta 2 {
        \scherzoBRH
        \scherzoAPrimeRH
        \alternative {
          \volta 1 {
            % m.585
            <d'' bes''>8 d''' <d'' bes''> d''' <d'' bes''>4 |
          }
          \volta 2 {
            % m.586
            <d'' bes'' d'''>4 r4 r4 |
          }
        }
      }
      % Trio (mm. 1-30)
      \trioRH
      % Scherzo Da Capo (mm. 31-120)
      \key bes \major
      \scherzoARH
      \scherzoBRH
      \scherzoAPrimeRH
      % m.120
      <d'' bes'' d'''>4 r4 r4 |
      % Coda (mm. 121-124)
      \mark \markup { \bold "Coda" }
      % m.121
      <d'' bes'' d'''>4\pp r4 r4 |
      % m.122
      <d'' bes'' d'''>4 r4 r4 |
      % m.123
      <d'' bes'' d'''>2.~ |
      % m.124
      <d'' bes'' d'''>4 r4 r4 \bar "|."
    }
    \new Staff = "left" {
      \clef treble
      \key bes \major
      \time 3/4
      % Scherzo A (mm. 496-511)
      \scherzoALH
      % Scherzo B + A' (mm. 512-586)
      \repeat volta 2 {
        \scherzoBLH
        \scherzoAPrimeLH
        \alternative {
          \volta 1 {
            % m.585
            bes'4 bes' bes' |
          }
          \volta 2 {
            % m.586
            bes'4 r4 r4 |
          }
        }
      }
      % Trio (mm. 1-30)
      \trioLH
      % Scherzo Da Capo (mm. 31-120)
      \key bes \major
      \scherzoALH
      \scherzoBLH
      \scherzoAPrimeLH
      % m.120
      bes'4 r4 r4 |
      % Coda (mm. 121-124; stays in treble clef!)
      % m.121
      <f' bes'>4 r4 r4 |
      % m.122
      <d' f' bes'>4 r4 r4 |
      % m.123
      <bes f' bes'>2.~ |
      % m.124
      <bes f' bes'>4 r4 r4 \bar "|."
    }
  >>
  \layout { }
  \midi { }
}
