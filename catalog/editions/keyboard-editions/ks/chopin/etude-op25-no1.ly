% Pianora edition: local includes expanded into one file for browser use.
\version "2.24.1"
\language "english"


%...+....1....+....2....+....3....+....4....+....5....+....6....+....7....+....
\version "2.24.1"

#(set-global-staff-size 18)

\header {
  title = "Twelve Etudes"
  composer = "Frédéric Chopin (1810-1849)"
  opus = "Opus 25"
  maintainer = "Knute Snortum"
  maintainerEmail = "knute (at) snortum (dot) net"
  source = "https://vmirror.imslp.org/files/imglnks/usimg/d/de/IMSLP60298-PMLP01970-Chopin_Etudes_Schirmer_Mikuli_Op_25_filter.pdf"
  copyright = \markup { 
    \center-column {
      "Copyright © 2023 Knute Snortum. This work is licensed under the" 
      \with-url #"https://creativecommons.org/licenses/by-sa/4.0/" 
      "Creative Commons Attribution-ShareAlike 4.0 International License."
    }
  }
}

\paper {
  ragged-right = ##f
  ragged-last-bottom = ##f

  markup-system-spacing = 
    #'((basic-distance . 1)
       (padding . 0.5)) % defaults: 1, 0.5

  system-system-spacing =
    #'((basic-distance . 8) 
       (minimum-distance . 4)
       (padding . 2)
       (stretchability . 60)) % defaults: 12, 8, 1, 60

  last-bottom-spacing = 
    #'((basic-distance . 6)
       (minimum-distance . 4)
       (padding . 3)
       (stretchability . 30)) % defaults 1, 0, 1, 30
    
  top-system-spacing.minimum-distance = 10
    
  #(set-paper-size "letter")
  
  % These settings are scaled to paper-size
  top-margin = 5\mm % default 5
  bottom-margin = 6\mm % default 6
  left-margin = 10\mm % default 10
  right-margin = 10\mm % default 10
    
  tocTitleMarkup = \markup \huge \column {
    \fill-line { \null "Table of Contents" \null }
    \hspace #1
  }
  
  tocItemMarkup = \tocItemWithDotsMarkup
}

\layout {
  \context {
    \Score
    \omit BarNumber
    \override Slur.details.free-head-distance = 1
  }
  \context {
    \PianoStaff
    \consists #Span_stem_engraver
  } 
}

\midi {
  \context {
    \Staff
    \consists "Dynamic_performer"
  }
  \context {
    \Voice
    \remove "Dynamic_performer"
  }    
}



%...+....1....+....2....+....3....+....4....+....5....+....6....+....7....+....
\version "2.24.1"


\version "2.24.1"

%
% Scheme functions
%

makeSpanner =
#(define-music-function (mrkup) (markup?)
  #{
    \override TextSpanner.Y-offset = -0.25
    \override TextSpanner.bound-details.left.text = #mrkup
    \override TextSpanner.bound-details.left.stencil-align-dir-y = 0.25
    \override TextSpanner.bound-details.left-broken.text = ##f
  #})

spacingSectionOn = 
#(define-music-function (dur) (real?)
   #{
     \newSpacingSection
     \override Score.SpacingSpanner.spacing-increment = #dur
   #})

spacingSectionOff = {
  \newSpacingSection
  \revert Score.SpacingSpanner.spacing-increment
}

%
% Redefine
%

staffUp   = \change Staff = "upper"
staffDown = \change Staff = "lower"

sd = \sustainOn
su = \sustainOff

ohn = \once \hideNotes 
ooa = \once \omit Accidental

textInsideSlur = \once {
  \override TextScript.avoid-slur = #'inside
  \override TextScript.outside-staff-priority = ##f
}

tweakInsideSlur = 
  \tweak avoid-slur #'inside 
  \tweak outside-staff-priority ##f
  \etc

insideSlur = \tweak avoid-slur #'inside \etc
articulationInsideSlur = \override Script.avoid-slur = #'inside
    
fingeringInsideStaffOn = \override Fingering.staff-padding = #'()
fingeringInsideStaffOff = \revert Fingering.staff-padding

slashFlag = \once \override Flag.stroke-style = "grace"

%
% Markup
%

ritenuto = \markup \large \italic "ritenuto"
riten = \markup \large \italic "riten."
pocoRiten = \markup \large \italic "poco riten."
aTempo = \markup \large \italic "a tempo"
appassionato = \markup \large \italic "appassionato"
fzp = \markup \dynamic fzp
dimMarkup = \markup \large \italic "dim."
diminMarkup = \markup \large \italic "dimin."
smorzando = \markup \large \italic "smorzando"
smorz = \markup \large \italic "smorz."
leggierissimo = \markup \large \italic "leggierissimo"
leggiero = \markup \large \italic \whiteout \pad-markup #0.5 "leggiero"
pMoltoLegato = \markup { 
  \dynamic p \large \italic \whiteout \pad-markup #0.5 "molto legato" 
}
pocoAPocoCresc = \makeSpanner \markup \large \italic "poco a poco cresc."
sempreP = \markup { \large \italic "sempre" \dynamic p }
legato = \markup \large \italic "legato"
stacc = \markup \large \italic "staccato"
ppPocoRiten = \markup { \dynamic pp \large \italic "poco riten." }
rall = \markup \large \italic "rall."
pScherzando = \markup { 
  \dynamic p \large \italic \whiteout \pad-markup #0.5 "scherzando" 
}
muDash = \markup "-"
dolce = \markup \large \italic "dolce"
sostMarkup = \markup \large \italic "sostenuto"
conForza = \markup \large \italic \whiteout \pad-markup #0.5 "con forza"
sottoVoce = \markup \large \italic "sotto voce"
ten = \markup \large \italic "ten."
crescMarkup = \markup \large \italic "cresc."
fMarc = \markup { \dynamic f \large \italic "marc." }
benLegato = \markup \large \italic "ben legato"
accelerando = \markup \large \italic "accelerando"
piuFPossibile = \markup { 
  \large \italic "più" \dynamic f \large \italic "possibile" 
}
fRisoluto = \markup { \dynamic f \large \italic "risoluto" }
ilPuiForte = \markup \large \italic "il più forte possibile"
poco = \markup \large \italic "poco"
aPoco = \markup \large \italic "a poco"

% Fingering

fg.1 = \markup \finger 1
fg.2 = \markup \finger 2
twoToOne = \markup \finger \overtie 21
threeToFive = \markup \finger \overtie 35
fourToFive = \markup \finger \overtie 45
fiveToThree = \markup \finger \overtie 53
fiveToFour = \markup \finger \overtie 54



%%% Positions and shapes %%%

ns = \once \normalsize
sh = \offset positions #'(1 . 1) Beam % stem higher
sl = \offset positions #'(-1 . -1) Beam % stem lower
slh = \offset positions #'(-1.5 . -1.5) Beam % stem lower by half

% normal size, stem higher
nssh = \once {
   \normalsize
   \offset positions #'(1 . 1) Beam
}

% normal size, stem lower
nssl = \once {
   \normalsize
   \offset positions #'(-1 . -1) Beam
}

slurShapeA = \shape #'(
                        ((0 . 0) (0 . 2) (0 . 2) (0 . 0))
                        ((-2 . 0) (0 . 2) (0 . 0) (0 . 0))
                      ) Slur

movePedalA = \override SustainPedal.Y-offset = 2
movePedalB = \override SustainPedal.Y-offset = 2
movePedalC = \override SustainPedal.Y-offset = 2.5
movePedalD = \override SustainPedal.Y-offset = 3.5
movePedalE = \override SustainPedal.Y-offset = 1.5
movePedalF = \override SustainPedal.Y-offset = 1.5
movePedalG = \override SustainPedal.Y-offset = 1.5
movePedalH = \override SustainPedal.Y-offset = 1.5
movePedalI = \override SustainPedal.Y-offset = 1
revertPedal = \revert SustainPedal.Y-offset

%%% Music %%%

global = {
  \time 4/4
  \key af \major
  \accidentalStyle piano
}

rightHand = \relative ef'' {
  \clef treble
  \global
  \tempo "Allegro sostenuto" 4 = 104

  \partial 4 ef4( \noBreak
  \magnifyMusic #3/4 {
    \scaleDurations 2/3 {     
      \stemDown
      \ns ef16-4 af, c ef, af c  \ns ef af, c ef, af c
        \ns ef af, c ef, af c  \ns ef af, c ef, af c |
      \ns f16-5 af, c ef, af c  \ns ef-4 af, c ef, af c
        \ns ef af, c ef, af c  \ns ef af, c ef, af c) |
      \ns ef16(-4 bf df ef, bf' df  \ns ef bf df ef, bf' df
        \ns f-5 bf, df ef, bf' df  \ns ef-4 bf df ef, bf' df |
      \ns bf'16 c, ef ef, c' ef  \ns af c, ef ef, c' ef
        \ns af-5 c, e-4 e, c' e  \ns af c, e e, c' e)-3 |
      \ns af16( df,-2 f-4 af, df f  \ns af df, f af, df f
        \ns af df, f af, df f-3  \ns bf df, f g, df' f |
      \ns c'16 c,-2 f-4 g, c f  \ns bf c, e-3 g, c e
        \ns af c, f-4 af, c f-4  \ns f-5 cf-2 ef f, cf' ef) |
      \stemNeutral
      \ns f16( bf,-2 ef-4 f, bf ef  \ns g bf, ef-4 f, bf ef
        \ns af bf, d-3 f, af bf-3  \nssh bf-4 f af \ns bf, f' af |
      \nssh bf16-4 ef, af bf, ef af  \nssh c ef, af bf, ef af 
        \nssh df ef, g_3 bf, df ef_3  \nssh ef_5 bf df ef, bf' df) |
         
      \barNumberCheck 9
      \stemDown
      \ns ef'16(-5 af, c ef, af c  \ns ef-4 af, c ef, af c
        \ns ef af, c ef, af c  \ns ef af, c ef, af c |
      \ns f-5 af, c ef, af c  \ns ef-4 af, c ef, af c
        \ns ef af, c ef, af c  \ns ef af, c ef, af c) |
      \ns ef16( bf df ef, bf' df  \ns bf' bf, df ef, bf' df
        \ns c' bf, df ef, bf' df  \ns g bf, df ef, bf' df |
      \ns bf'16 c, ef ef, c' ef  \ns af c, ef ef, c' ef
        \ns af c, e e, c' e  \ns af c, e e, c' e) |
      \ns af16(-5 df, f af, df f  \ns af-4 df, f af, df f
        \ns af df, f af, df f  \ns bf df, f g, df' f |
      \ns c'16 c,-2 f g, c f-4  \ns g-5 c, f g, c f
        \ns g c, e g, c e  \ns g c, e g, c e) |
      \ns g16( b, e-4 f, b e  \ns g b, d-3 f, b d
        \ns g b, f' f, b f'  \ns g b, e f, b e) |
      \voiceOne
      \nssh d16(-\threeToFive f, g c, f g  \nssh c e, g c, e g
        \nssh c d, g c, d g  \nssh c e, g c, e g) |
        
      \barNumberCheck 17
      \nssh c16( g_2 bf c, g' bf  \nssh c g bf c, g' bf 
        \nssh df g, bf c, g' bf  \nssh c g bf c, g' bf |
      \nssh c16 f, bf c, f bf  \nssh d f, af c, f af 
        \nssh e' g, c c, g' c  \nssh f af, c c, af' c) |
      \stemDown
      \ns ef16( bf df ef, bf' df  \ns ef bf df ef, bf' df
        \ns f bf, df ef, bf' df  \ns ef bf df ef, bf' df) |
      \ns ef16( af, df ef, af df  \ns f af, c ef, af c
        \ns g' af, c ef, af c  \ns af' af, c ef, af c) |
      \ns g'16( c,-2 ef-3 g, c ef  \ns g c, ef g, c ef
        \ns af c, d af c d  \ns f b, d f, b d) |
      \ns e16( g, c e, g c  \ns d af b d, af' b
        \ns f' af, b f af b  \ns e gs, b e, gs b) |
      \ns e16( g, c e, g c  \ns d gs, b d, gs b
        \ns f' gs, b f gs b  \ns e gs, b e, gs b) |
      \ns e16( a, cs e, a cs  \ns d^\ritenuto a b d, a' b
        \ns fs' a, b fs a b  \ns e gs, d' e, gs d') |
        
      \barNumberCheck 25
      \ns e16( a, cs e, a cs  \ns a' cs, e a, cs e
        \ns b' ds, fs a, ds fs  \ns c' ef, gf af, ef' gf) | 
      \ns c16(^\aTempo df, f f, df' f  \ns bf df, f f, df' f
        \ns df' bf, df f, bf df  \ns f bf, df f, bf df) |
      \ns bf'16(-5 c,-2 ef-3 ef,-1 c' ef  \ns af c, ef ef, c' ef
        \ns c' af, c ef, af c  \ns ef af, c ef, af c) |
      \ns ef( g, bf df, g bf  \ns e g, bf df, g bf 
        \ns f' g, bf df, g bf  \ns ef g, bf df, g bf) |
      \stemUp
      \nssh df16( f, af df, f af  \nssh c f, af c, f af
        \nssh c ef, f c ef f)  \stemDown \ns c''( ef, f c ef f |
      \ns c' df, f f, df' f  \ns bf df, f f, df' f
        \ns df' bf, df ff, bf df  \ns ff bf, df ff, bf df) |
      \ns bf'16( c, ef ef, c' ef  \ns af c, ef ef, c' ef
        \ns c' af, c ef, af c  \ns ef af, c ef, af c) |
      \ns ef16( a, c ef, a c  \ns f a, c ef, a c
        \ns gf' a, c ef, a c  \ns f a, c ef, a c |
        
      \barNumberCheck 33
      \ns f16 bf, df df, bf' df  \ns g bf, df f, bf df 
        \ns af' b, d f, b d  \ns g b, d f, b d) | 
      \ns g16( c, ef ef, c' ef  \ns af c, ef af, c ef
        \ns a c, ef a, c ef  \ns gf'^\appassionato a, c ef, a c |
      \ns f16 f,-2 af-3 bf, f' af  \ns bf f af bf, f' af
        \ns df ff,-2 af-3 bf, ff' af-5  \ns g-5 df ef g, df' ef | 
      \ns af16) af,-2 c-3 ef, af c  \ns ef( af, c ef, af c
        \ns ef af, c ef, af c  \ns ef af, c ef, af c |
      \ns f16 bf, df ef, bf' df  \ns ef bf df ef, bf' df
        \ns c' bf, df ef, bf' df  \ns g bf, df ef, bf' df |
      \ns af'16) af, c ef, af c  \ns ef( af, c ef, af c
        \ns ef af, c ef, af c  \ns ef af, c ef, af c | 
      \ns f16 bf, df ef, bf' df  \ns ef bf df ef, bf' df
        \ns f' bf,, df ef, bf' df  \ns g bf, df ef, bf' df |
      \ns af'16) af, c ef, af c  \ns ef( af, c ef, af c
        \ns f af, c ef, af c  \ns ef af, c ef, af c |
      
      \barNumberCheck 41
      \stemUp
      \nssh df16-5 ef,-2 af-4 df, ef af  \nssh c-5 ef, af c, ef af
        \nssh df ef, af df, ef af  \nssh c ef, af c, ef af |
      \nssh bf c, ef \ns bf c ef  \nssh af c, ef \ns af, c ef
        \nssh bf' c, ef \ns bf c ef  \nssh af c, ef \ns af, c ef |
      \nssh bf'16 c, ef \ns bf c ef  \nssh af c, ef \ns af, c ef
        \nssh bf' c, ef \ns bf c ef  \nssh af c, ef \ns af, c ef) | 
      \staffDown r16 \slurShapeA c,(-1 ef af c-1  \staffUp ef \sh af c_1 ef 
        \ottava 1 af c ef \nssh af ef c af ef c_1  \ns af c_1 ef af c ef |
      \nssh af16 ef c af ef c  \ns af c ef af c ef
        \nssh af ef c af ef c  \ns af c ef af c ef |
      \stemDown
      \nssl af16 ef c af ef c  \ottava 0 \ns \slh af-2 c-1 af'-3 c-5 af c,-1
        \sl af c af' c af c,  \sl af c af' c af c, |
      \sl af c af' c af c,  \sl af c af' c af c,
        \sl af c af' c af c,  \sl af c af' c af c, |
    } 
  }
  \oneVoice
  af4-.) <af' ef' af> r <ef, c'>^( |
  
  \barNumberCheck 49
  <c af'>1)\arpeggio |
  \bar "|."
}

leftHand = \relative af,, {
  \clef bass
  \global
  
  \partial 4 \tag layout { r4 } \tag midi { r4\p }
  \magnifyMusic #3/4 {
    \scaleDurations 2/3 { 
      \stemDown
      \ns af16 ef'' af c af ef  \nssl af, ef' af c af ef
        af, ef' af c af ef  af, ef' af c af ef |
      af,16 ef' af c af ef  af, ef' af c af ef
        af, ef' af c af ef  af, ef' af c af ef |
      af,16 ef' g df' g, ef  af, ef' g df' g, ef
        af, ef' g df' g, ef  af, ef' g df' g, ef |
      af,16 ef' af c af ef  af, ef' af c af ef
        af, e' af c af e  af, e' af c af e |
      \nssl df,16 af'' df f df af  \nssl df, af' df f df af
        df, af' df f df af  \nssl df, g df' f df g, |
      \nssl c,16 g' c f c g  c, g' c e c g 
        f af c f c af  \nssl cf, f af ef' af, f |
      \nssl bf,16 f' af ef' af, f  bf, f' af ef' af, f
        bf, f' af d af f  bf, f' af d af f |       
      \nssl ef,16 bf' ef df'-1 ef, bf  ef, bf' ef af ef bf
        ef, bf' ef g ef bf  ef, bf' df g df bf |
         
      \barNumberCheck 9
      \ns af,16 ef'' af c af ef  \nssl af, ef' af c af ef
        af, ef' af c af ef  af, ef' af c af ef |
      af,16 ef' af c af ef  af, ef' af c af ef
        af, ef' af c af ef  af, ef' af c af ef |
      af,16 ef' g df' g, ef  af, ef' g df' g, ef
        af, ef' g df' g, ef  af, ef' g df' g, ef |
      af,16 ef' af c af ef  af, ef' af c af ef
        af, e' af c af e  af, e' af c af e |
      \nssl df,16 af'' df f df af  df, af' df f df af
        df, af' df f df af  df, g df' f df g, |
      \nssl c,16 g' c f c g  c, g' c f c g
        c, g' c e c g  c, g' c e c g |
      \nssl g,16 d' g b g d  g, d' g b g d
        g, d' g d' g, d  g, d' g d' g, d |
      \voiceThree
      \ns c,16 g' c g' c, g  c, g' c g' c, g
        c, g' c g' c, g  c, g' c g' c, g |
    } 
    
    \barNumberCheck 17
    \voiceFour
    \nssl e16 c' \ns bf' c,  e, c' \ns bf' c,  
      e, c' \ns bf' c,  e, c' \ns bf' c, |
    \nssl f,16 c' \ns bf' c,  f, c' \ns af' c,
      f, c' \ns g' c,  f, c' \ns f c |
    \nssl g16 ef' \ns df' ef,  g, ef' \ns df' ef,
      g, ef' \ns df' ef,  g, ef' \ns df' ef, |
    \nssl af,16 ef' \ns df' ef,  af, ef' \ns c' ef,
      af, ef' \ns bf' ef,  af, ef' \ns af ef |
    \nssl ef,16 g' c g  c, g' c g
      \nssl f, d' c' d,  \scaleDurations 4/5 { \nssl g, d' b' g d } |
    \scaleDurations 2/3 {
      \nssl c16 e g c g e  c f af b af f
        c f af d af f  c e gs d' gs, e |
      \nssl c16 e g c g e  b f' gs b gs f
        b, f' gs d' gs, f  b, e gs d' gs, e |
      \nssl a,16 e' a cs a e  a, fs' a b a fs 
        a, fs' a d a fs  a, e' gs d' gs, e |
        
      \barNumberCheck 25
      \nssl a,16 e' a cs a e  a, e' a cs a e
        a, ds fs c' fs, ds  af ef' gf c gf ef |
      \nssl df,16 af'' bf df bf af  df, af' bf df bf af
        \nssl df,, af'' bf df bf af  df, af' bf df bf af |
      \nssl ef,16 ef' af c af ef  c ef af c af ef
        \nssl ef, ef' af c af ef  c ef af c af ef |
      \nssl ef,16 ef' g ef' g, ef  bf ef g ef' g, ef
        \nssl ef, ef' g ef' g, ef  bf ef g ef' g, ef |
    }
    \nssl f,16 f' af f  \scaleDurations 4/5 { c f af f c }
      \nssl f, f' a f  \scaleDurations 4/5 { c f a f c } |
    \scaleDurations 2/3 {
      \nssl bf, f'' bf df bf f  bf, f' bf df bf f
        \nssl bf,, ff'' af df af ff  bf, ff' af df af ff |
      \nssl ef,16 ef' af c af ef  c ef af c af ef
        \nssl ef, ef' af c af ef  c ef af c af ef |
    }
    \nssl ef,16 a' c a  \scaleDurations 4/5 { ef a c a ef^1 }
      \nssl ef, a' c a  \scaleDurations 4/5 { ef a f' a, ef^1 } |
      
    \barNumberCheck 33
    \nssl ef,16 bf'' f' bf,  \scaleDurations 4/5 { ef, bf' df bf ef,^1 }
      \nssl ef, b'' d b  \scaleDurations 4/5 { ef, b' g' b, ef,^1 } |
    \nssl ef,16 c'' g' c,  \scaleDurations 4/5 { ef, c' ef c ef,^1 }
      \nssl ef, c'' gf' c,  
    \scaleDurations 2/3 { ef, c' ef a ef c | 
      \nssl ef,16 bf' d af' d, bf  \nssl ef, bf' d af' d, bf
        \nssl ef, bf' df af' df, bf  \nssl ef, bf' df ef df bf |
      \nssl af, ef' af c af ef  af, ef' af c af ef
        af, ef' af c af ef  af, ef' af c af ef |
      af,16 ef' g df' g, ef  af, ef' g df' g, ef
        af, ef' g df' g, ef  af, ef' g df' g, ef |
      af,16 ef' af c af ef  af, ef' af c af ef
        af, ef' af c af ef  af, ef' af c af ef |
      af,16 ef' g df' g, ef  af, ef' g df' g, ef
        af, ef' g df' g, ef  af, ef' g df' g, ef |
      af,16 ef' af c af ef  af, ef' af c af ef
        af, ef' af c af ef  af, ef' af c af ef |
      
      \barNumberCheck 41
      \stemUp
      \ns ef,16 af ef' af ef af,  ef af ef' af ef af,
        ef af ef' af ef af,  ef af ef' af ef af, |
      \ns af,16 ef' af ef' af, ef  af, ef' af ef' af, ef
        af, ef' af ef' af, ef  af, ef' af ef' af, ef |
      \ns af,16 ef' af ef' af, ef  af, ef' af ef' af, ef
        af, ef' af ef' af, ef  af, ef' af ef' af, ef |
      \stemDown
      \nssl af,16-5 ef'-3 af-2 c-1 ef-4 af  \clef treble c ef af c ef af
        \ns c af ef-4 c-1 af ef-3  \nssl af, ef' af c ef af |
      \ns c16 af ef c af ef  \nssl af, ef' af c ef af
        \ns c af ef c af ef  \nssl af, ef' af c ef af
      \ns c af ef c af ef  \stemUp \ns af, ef' af ef' af, ef
        af, ef' af ef' af, ef  af, ef' af ef' af, ef |
      af, ef' af ef' af, ef  af, ef' af ef' af, ef
        af, ef' af ef' af, ef  af, ef' af ef' af, ef |
    } 
  }
  \oneVoice
  af,4-. \clef bass <af, ef' c'> r \appoggiatura { d,16[ ef] } ef4(\trill |
  
  \barNumberCheck 49
  <af, af' ef'>1)\arpeggio |
}

dynamics = {
  \override TextScript.Y-offset = -0.5
  \partial 4 s4\p
  s1\< |
  s2\> s8.. s32\! s4 |
  s4...\< s32\! s2\> |
  s4...\> s32\! s2\< |
  s4\! s2.\< |
  s2.\! s4\> |
  s4...\< s32\! s2\> |
  s1\f |
  
  \barNumberCheck 9
  s4\p s2.\< |
  s1\> |
  s4...\< s32\! s2 |
  s2\> s16 s\! s4. |
  s8 s\< s2. |
  s2\> s8 s4.\! |
  s8 s\< s4 s8 s\! s8..\> s32\! |
  s1 |
  
  \barNumberCheck 17
  s8 s\< s4 s8\! s\> s8.. s32\! |
  s2....\< s32\! |
  s8 s\< s4 s8\! s\> s8.. s32\! |
  s2....\< s32\! |
  s4...\< s32\! s4...\> s32\! |
  s8 s\< s4 s8 s\> s8.. s32\! |
  s4...\< s32\! s4...\> s32\! |
  s4...\< s32\! s4...\> s32\! |
  
  \barNumberCheck 25
  s2....\< s32\! |
  s2\f\< s8.. s32\! s4 |
  s4...\< s32\! s2 |
  s2\< s8.. s32\! s4 |
  s4...\> s32\! s2 |
  s2 s4...\> s32\! |
  s4...\< s32\! s4 s8..\> s32\! |
  s4...\p\< s32\! s2\cresc |
  
  \barNumberCheck 33
  s1 |
  s2. s4\f |
  s1 |
  s2^\fzp s4...\< s32\! |
  s8..\> s32\! s2. |
  s2 s4...\< s32\! |
  s8..\> s32\! s2.\pp |
  s2 s^\dimMarkup |
  
  \barNumberCheck 41
  s1 |
  s2 8.. s32\! s4^\smorzando |
  s1 |
  s8..\pp s32^\leggierissimo s2. |
  s1 |
  s4 s2\< s8.. s32\! |
  s2\> s8.. s32\! s4\ppp |
}

pedal = {
  \partial 4 s4
  s1\sd \movePedalA |
  s4 s\su\sd s4... s32\su \revertPedal |
  s2\sd s4... s32\su |
  s2\sd s4...\su\sd s32\su |
  s2.\sd \movePedalB s8..\su\sd s32\su |
  s4\sd s\su\sd s\su\sd s8..\su\sd s32\su \revertPedal |
  s2\sd s4\su\sd s8.. s32\su |
  s4\sd s\su\sd s\su\sd 
    s8..\su\sd s32\su |
    
  \barNumberCheck 9
  s1 \sd \movePedalC |
  s4 s\su\sd s4... s32\su \revertPedal |
  s2\sd s4\su\sd s8.. s32\su |
  s2\sd s4\su\sd s8.. s32\su |
  s2.\sd \movePedalD s8..\su\sd s32\su |
  s2\sd s4\su\sd s8.. s32\su \revertPedal |
  s4\sd s\su\sd s s8..\su\sd s32\su |
  s4\sd s\su\sd s\su\sd s8..\su\sd s32\su |
    
  \barNumberCheck 17
  s4\sd s s\su\sd s8..\su\sd s32\su |
  s4\sd s\su\sd s\su\sd s8..\su\sd s32\su |
  s4\sd s s\su\sd s8..\su\sd s32\su |
  s4\sd s\su\sd s\su\sd s8..\su\sd s32\su |
  s4\sd s s\su\sd s8..\su\sd \movePedalE s32\su |
  s4\sd s\su\sd s s8..\su\sd s32\su \revertPedal
  \repeat unfold 2 {
    s4\sd s\su\sd s s8..\su\sd s32\su
  }
  
  \barNumberCheck 25
  \movePedalF s4\sd s s\su\sd s8..\su\sd s32\su \revertPedal |
  s4\sd \movePedalG s\su\sd s4... s32\su \revertPedal |
  s4\sd s\su\sd s4... s32\su |
  s4\sd s s\su\sd s8..\su\sd s32\su |
  \movePedalH s4\sd s\su\sd s\su\sd s8.. s32\su \revertPedal |
  s4\sd s\su\sd s\su\sd s8.. s32-\tweak Y-offset 3 \su |
  s4\sd s4\su\sd s4... s32\su |
  s4\sd s s\su\sd s8..\su\sd s32\su |
    
  \barNumberCheck 33
  s4\sd s s\su\sd s8.. s32 \su |
  s4\sd s s\su\sd s8.. s32-\tweak Y-offset 3 \su |
  s4\sd s s\su\sd s8.. s32 \su |
  \repeat unfold 4 {
    s4\sd s\su\sd s4... s32\su |
  }
  s4\sd s\su\sd s s8..\su\sd s32\su |
  
  \barNumberCheck 41
  s4\sd s\su\sd s\su\sd s8..\su\sd s32\su |
  s1\sd |
  s2.... s32-\tweak Y-offset 4 \su |
  s1\sd |
  s1 * 2 |
  s2.... \movePedalI s32\su |
  s4\sd s8 s\su \revertPedal s2 |
  
  \barNumberCheck 49
  s2\sd s\su |
}

forceBreaks = {
  \partial 4 s4\noBreak
  \repeat unfold 5 { s1\noBreak s1\break } \pageBreak 
  \barNumberCheck 11
  \repeat unfold 5 { s1\noBreak s1\break } \pageBreak 
  \barNumberCheck 21
  \repeat unfold 5 { s1\noBreak s1\break } \pageBreak 
  \barNumberCheck 31
  \repeat unfold 5 { s1\noBreak s1\break } \pageBreak 
  \barNumberCheck 41
  \repeat unfold 3 { s1\noBreak s1\break } 
  \barNumberCheck 47
  s1\noBreak s1\noBreak s1\pageBreak
}

etudeOneMusic = \score {
  \header {
    opus = "Opus 25, No 1"
  }
  \keepWithTag layout
  \new PianoStaff \with { 
    instrumentName = \markup \huge "No. 1" 
    connectArpeggios = ##t
    \override Fingering.avoid-slur = #'inside
  } <<
    \new Staff = "upper" \rightHand
    \new Dynamics \dynamics
    \new Staff = "lower" \leftHand
    \new Dynamics \pedal
    \new Devnull \forceBreaks
  >>
}

etudeOneMidi = \book {
  \bookOutputName "etude-op25-no1"
  \score { 
    \keepWithTag midi
    <<
      \new Staff = "upper" << \rightHand \dynamics \pedal >>
      \new Staff = "lower" << \leftHand \dynamics \pedal >>
    >>
    \midi {}
  }
}



% \pointAndClickOff % <-- uncomment me for smaller PDF size

\etudeOneMusic
\etudeOneMidi