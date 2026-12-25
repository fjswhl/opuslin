\version "2.26.0"

% Source: Robert Schumann — Fantasiestücke, Op. 12, No. 3 "Warum?"
% Edition: Rob. Schumann's Werke für Pianoforte solo, Band II, Edition Peters No. 7003
%          (plate 7005 for Op. 12), Leipzig: C. F. Peters (1887), rev. Alfred Dörffel (1821-1905),
%          fingering by Richard Schmidt (1839-1920).
% License: Public Domain (globally PD: composer d. 1856, editor d. 1905, Schmidt d. 1920, pub. 1887).
% Commons: https://upload.wikimedia.org/wikipedia/commons/7/71/Rob._Schumann%27s_Werke_f%C3%BCr_Pianoforte_solo_%28IA_31761040751125%29.pdf
% Source PDF SHA-256: afd3b0c982f05313484fdd93b7d554b233ef5890a1a6fef904becaa4a7a920ca
% PDF p. 156 (printed p. 334), systems 1-5, 42 written bars (84 unfolded bars with repeats).
% Editorial notes: Richard Schmidt editorial fingerings omitted; Schumann's printed dynamics,
% hairpins, slurs, ties, articulations, pedal markings, grace notes, tempo indications, and repeats kept.
% Note: m. 1 adds sustainOff at end of bar (Peters prints Pedal without explicit *).
% Note: m. 31 LH restores the urtext/parallel reading matching m. 13 (aes, ees g bes des' -> ees'2
%       with <ees g> chords); Peters 7005 misprints all 8 noteheads one staff line (-2 diatonic steps)
%       too low as f, c e g bes -> c'2 with <c e> chords.

\header {
  title = "Warum?"
  subtitle = "Fantasiestücke, Op. 12, No. 3"
  composer = "Robert Schumann"
  opus = "Op. 12, No. 3"
  source = "C. F. Peters (Edition Peters 7003, plate 7005, 1887), rev. Alfred Dörffel — Public Domain"
  tagline = ##f
}

#(set-global-staff-size 16)

\paper {
  indent = 10\mm
  line-width = 188\mm
  top-margin = 10\mm
  bottom-margin = 10\mm
  ragged-last-bottom = ##t
  system-system-spacing.basic-distance = #10
  markup-system-spacing.basic-distance = #8
  #(set-paper-size "a4")
}

rh = {
  \clef treble
  \key des \major
  \time 2/4
  \tempo "Langsam und zart."
  \override DynamicTextSpanner.style = #'dashed-line

  \repeat volta 2 {
    % ===== System 1 (mm. 1-8) =====
    des''4(\p\< c''8.\> des''16)\! | % m1
    ees''4 aes'4 | % m2
    << { \voiceOne f''2~ | f''2~ } \new Voice { \voiceTwo r8 aes'4\< aes'8~ | aes'8 aes'4\> aes'8\! } >> \oneVoice | % m3-m4
    << { \voiceOne f''8 f''4 f''8~ } \new Voice { \voiceTwo aes'4( g'8. aes'16) } >> \oneVoice | % m5
    << { \voiceOne f''8 f''4 f''8 } \new Voice { \voiceTwo ces''4( bes'8. aes'16) } >> \oneVoice | % m6
    << { \voiceOne aes''4( g''8. aes''16) } \new Voice { \voiceTwo aes'4 r4 } >> \oneVoice | % m7
    \acciaccatura bes''8 ees'''8( des''' c''' bes'') \acciaccatura aes''8 | % m8

    % ===== System 2 (mm. 9-16) =====
    << { \voiceOne aes''2 } \new Voice { \voiceTwo aes'4( g'8. aes'16) } >> \oneVoice | % m9
    << { \voiceOne aes''4 \grace { g''32 aes'' } g''4 } \new Voice { \voiceTwo f''8 des'' c'' bes' } >> \oneVoice | % m10
    << { \voiceOne f''4( d''8. ees''16) } \new Voice { \voiceTwo a'2 } >> \oneVoice | % m11
    << { \voiceOne \acciaccatura ees''8 f'''8( des''' c''' bes'') \acciaccatura bes''8 } \new Voice { \voiceTwo s4^\markup { \italic "ritenuto" } ees''4 } >> \oneVoice | % m12
    \once \override Score.MetronomeMark.padding = #2
    \tempo "(a tempo)"
    des''4(\p c''8. des''16) | % m13
    ees''4\< aes'4\! | % m14
    << { \voiceOne f''2~ | f''2 } \new Voice { \voiceTwo r8 aes'4\< aes'8~ | aes'8 aes'4\> aes'8\! } >> \oneVoice | % m15-m16
  }

  \repeat volta 2 {
    % ===== System 3 (mm. 17-25) =====
    << { \voiceOne f''2 } \new Voice { \voiceTwo aes'4( g'8. aes'16) } >> \oneVoice | % m17
    << { \voiceOne c''2 } \new Voice { \voiceTwo a'4 c'4 } >> \oneVoice | % m18
    bes'4 r4 | % m19
    R2 | % m20
    bes'4(_\markup { \italic "R.H." } a'8.\< bes'16)\! | % m21
    d''4( f''4) | % m22
    \acciaccatura ges''8 aes''2\sf | % m23
    R2 | % m24
    bes'4\f(_\markup { \italic "R.H." } a'8.\< bes'16)\! | % m25

    % ===== System 4 (mm. 26-33) =====
    d''4(\< \acciaccatura ees''8 ges''8. f''16)\! | % m26
    << { \voiceOne \acciaccatura ges''8 aes''4\sf s4 } \new Voice { \voiceTwo bes'4( a'8. bes'16) } >> \oneVoice | % m27
    d''4(\< \acciaccatura ees''8 ges''8. f''16)\! | % m28
    << { \voiceOne \acciaccatura ges''8 aes''2~\sf } \new Voice { \voiceTwo bes'4( a'8. bes'16) } >> \oneVoice | % m29
    << { \voiceOne aes''4 s4 } \new Voice { \voiceTwo d''4( c''8.^\markup { \italic "rit." } bes'16) \acciaccatura c''8 } >> \oneVoice | % m30
    \tempo "(a tempo)"
    des''4(\p c''8. des''16) | % m31
    ees''4 aes'4 | % m32
    << { \voiceOne f''2 } \new Voice { \voiceTwo r4 aes'4~ } >> \oneVoice | % m33

    % ===== System 5 (mm. 34-42) =====
    << { \voiceOne f''2 } \new Voice { \voiceTwo ces''4( bes'8. a'16) } >> \oneVoice | % m34
    << { \voiceOne des''4( c''8. ees''16) } \new Voice { \voiceTwo a'4 b'4 } >> \oneVoice | % m35
    << { \voiceOne ees''4 s4 | f''2 } \new Voice { \voiceTwo bes'4 aes'4~ | aes'8 r8 f'4 } >> \oneVoice | % m36-m37
    << { \voiceOne f''2 } \new Voice { \voiceTwo ces''4( bes'8. a'16) } >> \oneVoice | % m38
    << { \voiceOne des''4( c''8. ees''16) } \new Voice { \voiceTwo a'4 b'4 } >> \oneVoice | % m39
    << { \voiceOne ees''4 s4 | f''2~ | f''2 } \new Voice { \voiceTwo bes'4 aes'4~ | aes'8 r8 r4 | f'2 } >> \oneVoice | % m40-m42
  }
}

lh = {
  \clef bass
  \key des \major
  \time 2/4
  \override DynamicTextSpanner.style = #'dashed-line

  \repeat volta 2 {
    % ===== System 1 (mm. 1-8) =====
    bes,8\sustainOn <ees g des'>4 <ees g des'>8\sustainOff | % m1
    aes,8 <ges aes c' ees'>4 <ges aes c' ees'>8 | % m2
    des,8 <aes des' f'>4 <aes des' f'>8~ | % m3
    <aes des' f'>8 <aes des' f'>4 <aes des' f'>8 | % m4
    des8 <aes des' f'>4 <aes des' f'>8 | % m5
    << { \voiceOne r8 f'4. } \new Voice { \voiceTwo d8 aes8[ bes8 ces'8] } >> \oneVoice | % m6
    << { \voiceOne r4 ges'4~ } \new Voice { \voiceTwo ees8 <bes ees'>4 <bes ees'>8~ } >> \oneVoice | % m7
    << { \voiceOne ges'2 } \new Voice { \voiceTwo <bes ees'>8 <bes ees'>4 <bes ees'>8 } >> \oneVoice | % m8

    % ===== System 2 (mm. 9-16) =====
    bes,8 <aes f'>4 <aes f'>8 | % m9
    des8 <aes f'>8 ees8 <ges ges'>8 | % m10
    << { \voiceOne f2 } \new Voice { \voiceTwo ees8 <ees' f'>4 <ees' f'>8 } >> \oneVoice | % m11
    aes,8 <bes f'>8 c8 <g ges'>8 | % m12
    << { \voiceOne \grace { aes,32\sustainOn( ees g bes des' } ees'2\sustainOff) } \new Voice { \voiceTwo r8 <ees g>4 <ees g>8 } >> \oneVoice | % m13
    aes,8 <ges aes c' ees'>4 <ges aes c' ees'>8 | % m14
    des,8 <aes des' f'>4 <aes des' f'>8~ | % m15
    <aes des' f'>8 <aes des' f'>4 <aes des' f'>8 | % m16
  }

  \repeat volta 2 {
    % ===== System 3 (mm. 17-25) =====
    g,8 <f b d'>4 <f b d'>8 | % m17
    c,8 <bes e'>4 <bes e'>8 | % m18
    << { \voiceOne r8 <aes c'>4 <aes c'>8~ } \new Voice { \voiceTwo f,8 s8 e,8. f,16 } >> \oneVoice | % m19
    << { \voiceOne <aes c'>8 <aes f'>4 <aes ees'>8 } \new Voice { \voiceTwo aes,4 bes,4 } >> \oneVoice | % m20
    aes,8 <aes d'>4 <aes d' f'>8~ | % m21
    <aes d' f'>8 <aes d' f'>4 <aes d' f'>8 | % m22
    << { \voiceOne r8 <aes ces'>4 <aes ces'>8~ } \new Voice { \voiceTwo f,8 s8 e,8. f,16 } >> \oneVoice | % m23
    << { \voiceOne <aes ces'>8 <aes f'>4 <aes ees'>8 } \new Voice { \voiceTwo aes,4 bes,4 } >> \oneVoice | % m24
    aes,8 <aes d'>4 <aes d' f'>8~ | % m25

    % ===== System 4 (mm. 26-33) =====
    <aes d' f'>8 <aes d' f'>8 bes,8 <beses des' ees'>8 | % m26
    aes,8 <aes d' f'>4 <aes d' f'>8~ | % m27
    <aes d' f'>8 <aes d' f'>8 bes,8 <beses des' ges'>8 | % m28
    aes,8 <aes d' f'>4 <aes d' f'>8~ | % m29
    <aes d' f'>8 <aes d' f'>8 <aes d' f'>8 <aes d' f'>8 | % m30
    << { \voiceOne \grace { aes,32\sustainOn( ees g bes des' } ees'2\sustainOff) } \new Voice { \voiceTwo r8 <ees g>4 <ees g>8 } >> \oneVoice | % m31
    aes,8 <ges aes c' ees'>4 <ges aes c' ees'>8 | % m32
    des,8 <aes des' f'>4 <aes des' f'>8~ | % m33

    % ===== System 5 (mm. 34-42) =====
    <aes des' f'>8 <aes des' f'>4 <bes des' ees'>8 | % m34
    des8 <aes des' f'>4 <aes des' f'>8~ | % m35
    <aes des' f'>8 <aes des' f'>4 <aes des' f'>8 | % m36
    des,8 <aes des' f'>4 <aes des' f'>8~ | % m37
    <aes des' f'>8 <aes des' f'>4 <bes des' ees'>8 | % m38
    des,8 <aes des' f'>4 <aes des' f'>8~ | % m39
    <aes des' f'>8 <aes des' f'>4 <aes des' f'>8 | % m40
    des,8 <aes des' f'>4 <aes des' f'>8~ | % m41
    <aes des' f'>8 <aes des' f'>4 <aes des' f'>8 | % m42
  }
}

\score {
  \new PianoStaff <<
    \new Staff = "rh" \with { midiInstrument = "acoustic grand" } \rh
    \new Staff = "lh" \with { midiInstrument = "acoustic grand" } \lh
  >>
  \layout {
    \context {
      \Score
      \override BarNumber.padding = #1.5
    }
  }
}

\score {
  \unfoldRepeats {
    \new PianoStaff <<
      \new Staff = "rh" \with { midiInstrument = "acoustic grand" } \rh
      \new Staff = "lh" \with { midiInstrument = "acoustic grand" } \lh
    >>
  }
  \midi {
    \tempo 4 = 56
  }
}
