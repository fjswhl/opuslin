% Mutopia 804, Brian D. Rude, Public Domain. Separated by movement for Opuslin.
% https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=804
\version "2.18.2"

\header {
title = "Sonatina in C major, Op. 36 No. 1"
subtitle = "III. Vivace"
composer = "Muzio Clementi"
mutopiatitle = "Sonatina"
mutopiacomposer = "ClementiM"
mutopiaopus = "O 36"
mutopiainstrument = "Piano"
date = "19th C."
source = "Sonatina Album, G. Schirmer, Inc.  Copyright 1893"
style = "Classical"
license = "Public Domain"
maintainer = "Brian D. Rude"
maintainerEmail = "brianrude@hotmail.com"
maintainerWeb = "brianrude.com"

 footer = "Mutopia-2016/11/30-804"
 copyright = \markup {\override #'(font-name . "DejaVu Sans, Bold") \override #'(baseline-skip . 0) \right-column {\with-url #"http://www.MutopiaProject.org" {\abs-fontsize #9  "Mutopia " \concat {\abs-fontsize #12 \with-color #white \char ##x01C0 \abs-fontsize #9 "Project "}}}\override #'(font-name . "DejaVu Sans, Bold") \override #'(baseline-skip . 0 ) \center-column {\abs-fontsize #11.9 \with-color #grey \bold {\char ##x01C0 \char ##x01C0 }}\override #'(font-name . "DejaVu Sans,sans-serif") \override #'(baseline-skip . 0) \column { \abs-fontsize #8 \concat {"Typeset using " \with-url #"http://www.lilypond.org" "LilyPond " "by " \maintainer " " \char ##x2014 " " \footer}\concat {\concat {\abs-fontsize #8 { "Placed in the " \with-url #"http://creativecommons.org/licenses/publicdomain" "public domain " "by the typesetter " \char ##x2014 " free to distribute, modify, and perform" }}\abs-fontsize #13 \with-color #white \char ##x01C0 }}}
 tagline = ##f
}


\paper {
%    #(set-paper-size "letter")
%    #(set-paper-size "a4")
 ragged-bottom=##f
 ragged-last-bottom=##f
}


upperthird = \relative c'' {\clef treble   \key c \major       \time 3/8
    e16^\markup {Vivace} d c8 c        %1t
    g'4 f16 e            %2t
    d8 f b,            %3t
     c g g            %4t
    e'16 d c8 c        %5t
    g'4 f16 e             %6t
    d e f e f d            %7t
    c8 r r            %8t
    e16 d c8 c        %9t
     g'4 f16 e            %10t
    d8 f b,            %11t
    c g g            %12t
    e'16 d c8 c        %13t
    g'4 f16 e            %14t
    d e f e f d            %15t
    c8 r r            %16t
    g16 f e8 e        %17t
    a16 g f8 f         %18t
    d16 f b f b f        %19t
    e8 g c            %20t
    g16 f e8 e        %21t
    e'16 d c8 c        %22t
    fis,16 g a b c a        %23t
    g8 r b'16 c        %24t
    d c b a g fis        %25t
    e d c b a g        %26t
    fis g a b c a         %27t
    g8 r b'16 c        %28t
    d c b a g fis        %29t
    f8 f d'16 b        %30t
    f8 f d'16 b        %31t
    f8 r r            %32t
    d r r             %33t
     b16 g a b c d         %34t
    e16 d c8 c        %35t
    g'4 f16 e             %36t
    d8 f b,             %37t
    c g g             %38t
    e'16 d c8 c         %39t
    g'4 f16 e             %40t
    d e f e f d         %41t
    c8 r r             %42t
    e16 d c8 c        %43t
     g'4 f16 e         %44t
    d8 f b,            %45t
    c g g             %46t
    e'16 d c8 c        %47t
    g'4 f16 e             %48t
    d e f e f d         %49t
    c8 r r             %50t
    g16 f e8 e        %51t
    a16 g f8 f            %52t
    d16 f b f b f         %53t
    e8 r e'16 f        %54t
    g f e d c b            %55t
    a g f e d c            %56t
    b c d e f d            %57t
    c4 r8            %58t
    g'16 f e8 e        %59t
    a16 g f8 f            %60t
    d16 f b f b f         %61t
    e8 r e'16 f        %62t
    g f e d c b            %63t
    a g f e d c            %64t
    b c d e f d            %65t
    c8 r r             %66t
    <e g> r r             %67t
    <e g c> r r        %68t
    <e' g> r r            %69t
    <e g c>4 r8  \bar "|."    %70t    end third part, treble
    }

lowerthird = \relative c { \clef bass \key c \major \time 3/8

    c8 e g            %1b            begin third part bass
    c, e g            %2b
    c, d f            %3b
    c e g            %4b
    c, e g            %5b
    c, e g            %6b
    g, d' g            %7b
    c, e g            %8b
    c, e g            %9b
    c, e g            %10b
    c, d f            %11b
    c e g            %12b
    c, e g            %13b
    c, e g            %14b
    g, d' g             %15b
    c, e g            %16b
    c4 r8            %17b
    c4 r8            %18b
    c c c            %19b
    c c c             %20b
    c4 r8            %21b
    <a c>4 r8            %22b
    <d, a'> <d a'> <d a'>    %23b
    <g b> <g b> <g b>        %24b
    <g b> < g b> <g b>    <    %25b
    g c> <g c> <g c>        %26b
    <g c> <g c> <g c>        %27b
    <g b> < g b> <g b>        %28b
    <g b> < g b> <g b>        %29b
    <g b> r r            %30b
    <g b> r r            %31b
    g b d            %32b
    g, b d            %33b
    g,4 r8            %34b
    c, e g            %35b
    c, e g            %36b
    c, d f            %37b
    c e g            %38b
    c, e g            %39b
    c, e g            %40b
    g, d' g            %41b
    c, e g            %42b
    c, e g            %43b
    c, e g            %44b
    c, d f            %45b
    c e g            %46b
    c, e g            %47b
    c, e g            %48b
    g, d' g            %49b
    c, e g            %50b
    c4 r8            %51b
    c4 r8            %52b
    c c c            %53b
    c g e            %54b
    c d e            %55b
    f4 r8            %56b
    g,4 r8            %57b
    c e g            %58b
    c4 r8            %59b
    c4 r8            %60b
    c c c            %61b
    c g e            %62b
    c d e            %63b
    f f f            %64b
    g, g g            %65b
    c e g            %66b
    c, e g            %67b
    c, e g            %68b
    c, e g            %69b
    c,4 r8            %70b        end third part bass

    }

   \score {
    \new PianoStaff <<
    \set PianoStaff.instrumentName = "Piano"
    \new Staff = "upper" \upperthird
    \new Staff = "lower" \lowerthird >>

  \midi {
    \tempo 8 = 160
    }

    \layout { }}
