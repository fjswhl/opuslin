// A hidden BarLine can have no SVG stencil at all. For these scores, retain
// LilyPond's actual meter on the noteheads, including bars beginning with rests.
const measureAttribute = String.raw`
          (cons 'data-measure (format #f "~a:~a"
            (ly:context-property ctx 'currentBarNumber 1)
            (exact->inexact (- (ly:moment-main (ly:context-current-moment ctx))
              (ly:moment-main (ly:context-property ctx 'measurePosition (ly:make-moment 0)))))))`;

const annotationHook = (measureInfo: string) => String.raw`
#(define demo-arp-moments '())

#(define (Demo_arpeggio_collector_engraver ctx)
   (make-engraver
    (listeners
     ((arpeggio-event engraver event)
      (let* ((mom (ly:context-current-moment ctx))
             (main (ly:moment-main mom))
             (num (numerator main))
             (den (denominator main))
             (bar (ly:context-property ctx 'currentBarNumber 1)))
        (set! demo-arp-moments (cons (list bar num den) demo-arp-moments)))))
    ((finalize translator)
     (let ((port (open-output-file "annotations.json")))
       (display "[" port)
       (let loop ((items (reverse demo-arp-moments)) (first #t))
         (when (pair? items)
           (let ((it (car items)))
             (unless first (display "," port))
             (format port "{\"bar\":~a,\"num\":~a,\"den\":~a}" (car it) (cadr it) (caddr it))
             (loop (cdr items) #f))))
       (display "]\n" port)
       (close-output-port port)))))

% Keep the original engraving and expose its line breaks and musical positions to the player.
#(define (pn-moment column)
   (number->string (exact->inexact (ly:moment-main (ly:grob-property column 'when)))))

#(define (pn-staff-attributes grob)
   (let* ((system (ly:grob-system grob))
          (y (ly:grob-relative-coordinate grob system Y))
          (extent (ly:grob-extent system system Y)))
     (list (cons 'data-system (pn-moment (ly:spanner-bound system LEFT)))
           (cons 'data-end (pn-moment (ly:spanner-bound system RIGHT)))
           (cons 'data-top (number->string (- y (cdr extent))))
           (cons 'data-bottom (number->string (- y (car extent)))))))

% Voices and staves may send the same repeat, or only one may carry it.
% Keep a single score-wide sequence for both the SVG and the audio pass.
#(define pn-layout-count 0)
#(define (pn-bar-engraver ctx)
  (let ((repeats '()) (index pn-layout-count))
   (define (sequence) (string-join (delete-duplicates (reverse repeats)) ";"))
   (define (record kind numbers)
     (set! repeats (cons (format #f "~a:~a:~a"
                        (exact->inexact (ly:moment-main (ly:context-current-moment ctx)))
                        kind (string-join (map number->string numbers) ",")) repeats)))
   (set! pn-layout-count (+ 1 index))
   (make-engraver
    ((finalize self)
     (when (pair? repeats)
       (call-with-output-file (format #f "pn-repeats-~a.tsv" index)
         (lambda (port)
           (format port "~a\t~a"
             (exact->inexact (ly:moment-main (ly:context-current-moment ctx))) (sequence))))))
    (listeners
     ((volta-repeat-start-event engraver event)
      (record "start" (list (ly:event-property event 'repeat-count 2))))
     ((volta-repeat-end-event engraver event) (record "end" '()))
     ((alternative-event engraver event) (record "ending" (ly:event-property event 'volta-numbers '()))))
    (acknowledgers
     ((note-head-interface engraver grob source)
      (ly:grob-set-property! grob 'output-attributes
        (list (cons 'data-onset (number->string (exact->inexact
          (ly:moment-main (ly:context-current-moment ctx)))))${measureInfo})))
     ((staff-symbol-interface engraver grob source)
      (ly:grob-set-property! grob 'output-attributes
       (lambda (piece)
         (cons (cons 'data-repeats (sequence)) (pn-staff-attributes piece)))))
     ((bar-line-interface engraver grob source)
      (let ((moment (number->string (exact->inexact (ly:moment-main (ly:context-current-moment ctx)))))
            (number (number->string (ly:context-property ctx 'currentBarNumber 1))))
        (ly:grob-set-property! grob 'output-attributes
          (lambda (piece)
            (list (cons 'data-line (pn-moment (ly:spanner-bound (ly:grob-system piece) LEFT)))
                  (cons 'data-moment moment) (cons 'data-number number))))))))))

% Read the same root-ordered pitches that LilyPond passes to its chord
% formatter, including the separate inversion or slash bass.
#(define pn-chords '())
#(define (pn-chord-collector ctx)
   (let ((original #f) (duration 0))
     (make-engraver
      (listeners
       ((note-event engraver event)
        (let ((d (ly:event-property event 'duration)))
          (when (ly:duration? d)
            (set! duration (exact->inexact (ly:duration->number d)))))))
      ((initialize engraver)
       (set! original (ly:context-property ctx 'chordNameFunction))
       (ly:context-set-property! ctx 'chordNameFunction
        (lambda (pitches bass inversion context)
          (let ((text (original pitches bass inversion context)))
            (when (pair? pitches)
              (let* ((root (car pitches))
                     (low (if (ly:pitch? bass) bass inversion)))
                (set! pn-chords
                  (cons (format #f "~a|~a|~a|~a|~a|~a|~a|~a"
                         (exact->inexact (ly:moment-main (ly:context-current-moment context)))
                         (ly:pitch-notename root)
                         (inexact->exact (round (* 2 (ly:pitch-alteration root))))
                         (string-join (map (lambda (p) (number->string (ly:pitch-semitones p))) pitches) ",")
                         (if (ly:pitch? low) (ly:pitch-notename low) -1)
                         (if (ly:pitch? low) (inexact->exact (round (* 2 (ly:pitch-alteration low)))) 0)
                         duration (markup->string text)) pn-chords))))
            text))))
      ((finalize engraver)
       (call-with-output-file "pn-chords.tsv"
         (lambda (port)
           (for-each (lambda (line) (display line port) (newline port)) (reverse pn-chords))))))))

\layout {
  \context { \Score \consists #pn-bar-engraver }
  \context { \ChordNames \consists #pn-chord-collector }
  \context {
    \Voice
    \consists #Demo_arpeggio_collector_engraver
  }
}
`;

export const SCHEME_ARP_HOOK = annotationHook('');

export function injectSchemeHook(lyCode: string): string {
  // lilypond-wasm bundles only Emmentaler + default TeX Gyre Latin fonts;
  // custom system font overrides (e.g. Mutopia's "DejaVu Sans"), exotic \char ##x.... glyphs,
  // and non-Latin/CJK Unicode characters can abort HarfBuzz/Pango inside WASM.
  let safeLy = lyCode
    // Remove external font-name overrides not bundled in lilypond-wasm
    .replace(/\\override\s+#'\(\s*font-name\s*\.\s*"[^"]*"\s*\)/g, '')
    .replace(/\\override\s+#\(\s*font-name\s*\.\s*"[^"]*"\s*\)/g, '')
    // Replace exotic \char ##x.... (e.g. Mutopia's \char ##x01C0 dental click) with safe ASCII
    .replace(/\\char\s+##x([0-9A-Fa-f]+)/g, (_, hex: string) => {
      const cp = parseInt(hex, 16);
      if (cp >= 0x20 && cp <= 0x7e) return `"${String.fromCharCode(cp).replace(/["\\]/g, '')}"`;
      if (cp === 0x2014 || cp === 0x2013) return '"-"';
      return '" "';
    })
    // Keep replacements within a line. Historical Scheme comments sometimes contain
    // an unmatched quote; consuming its newline would comment out the following music.
    .replace(/"(?:[^"\\\r\n]|\\[^\r\n])*"/g, (quoted) =>
      quoted
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/[\u201C\u201D]/g, "'")
        .replace(/[\u2013\u2014]/g, '-')
        .replace(/\u266D/g, 'b')
        .replace(/\u266F/g, '#')
        .replace(/[\u3000-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]+/g, '')
        .replace(/[^\x20-\x7E\u00A0-\u00FF]/g, '')
        .replace(/\(\s*\)/g, ''),
    )
    // LilyPond 2.18 -> 2.24 compatibility: \consists #Span_stem_engraver -> \consists "Span_stem_engraver"
    .replace(/\\consists\s+#([A-Z][A-Za-z0-9_]*engraver)\b/g, '\\consists "$1"');

  return withPerformanceAnnotations(safeLy);
}

export function withPerformanceAnnotations(safeLy: string): string {
  const hiddenBars = /\\(?:hide|omit)\s+(?:\w+\.)?BarLine\b|\bBarLine\.stencil\s*=\s*##f/.test(
    safeLy,
  );
  const hook = hiddenBars ? annotationHook(measureAttribute) : SCHEME_ARP_HOOK;
  const m = safeLy.match(/\\version\s+"[^"]+"\s*/);
  if (m && m.index !== undefined) {
    const pos = m.index + m[0].length;
    return safeLy.slice(0, pos) + '\n' + hook + '\n' + safeLy.slice(pos);
  }
  return '\\version "2.24.3"\n' + hook + '\n' + safeLy;
}
