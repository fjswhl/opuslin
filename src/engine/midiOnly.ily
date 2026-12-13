% The MIDI pass still interprets the score and runs the arpeggio event listener.
% It never consumes graphical objects or fitted pages.
\layout { \context { \Score skipTypesetting = ##t } }
\paper { page-breaking = #(lambda (book) '()) }

% Read events from the MIDI voices, where repeats, relative pitches and
% transposition have already been interpreted. Each score has its own sidecar.
#(define pn-performance-count 0)
#(define pn-ornament-keys (make-hash-table))
#(define pn-ornament-scores (make-hash-table))

% Match audio-item.cc moment_to_real in the bundled LilyPond 2.26 MIDI writer.
#(define (pn-midi-moment ctx)
   (let ((m (ly:context-current-moment ctx)))
     (+ (ly:moment-main m) (* 9/40 (ly:moment-grace m)))))

#(define (pn-ornament-score ctx)
   (let ((index pn-performance-count) (first 0) (marks '()))
     (set! pn-performance-count (+ index 1))
     (hashq-set! pn-ornament-scores ctx
       (lambda (entry) (set! marks (cons entry marks))))
     (make-performer
       ((start-translation-timestep self)
        (set! first (min first (pn-midi-moment ctx))))
       ((finalize self)
        (when (pair? marks)
          (call-with-output-file (format #f "pn-ornaments-~a.tsv" index)
            (lambda (port)
              (define (time m) (if m (exact->inexact (- m first)) "-"))
              (for-each (lambda (m)
                (let ((prev (vector-ref m 5)) (next (vector-ref m 6)))
                  (format port "~a\t~a\t~a\t~a\t~a\t~a\t~a\t~a\t~a\t~a\n"
                    (time (vector-ref m 0)) (vector-ref m 1) (vector-ref m 2)
                    (vector-ref m 3) (vector-ref m 4)
                    (time (and prev (car prev))) (and prev (cdr prev))
                    (time (and next (car next))) (and next (cdr next))
                    (vector-ref m 7)))) (reverse marks)))))))))

#(define (pn-ornament-staff ctx)
   (make-performer (listeners
     ((key-change-event self event)
      (hashq-set! pn-ornament-keys ctx (ly:event-property event 'pitch-alist))))))

% Inspect interpreted note annotations, not source text. This also covers named
% markup and repeats. Ignore prose, legends and combinations of multiple signs.
#(define (pn-printed-ornament tree)
   (let ((kind #f) (above #f) (below #f) (column #f) (ambiguous #f))
     (define (walk x)
       (cond
         ((string? x) (unless (string-null? (string-trim-both x)) (set! ambiguous #t)))
         ((pair? x)
          (if (procedure? (car x))
              (let ((cmd (procedure-name (car x))))
                (case cmd
                  ((musicglyph-markup)
                   (let ((entry (assoc (cadr x)
                     '(("scripts.trill" . trill) ("scripts.turn" . turn)
                       ("scripts.reverseturn" . reverseturn) ("scripts.prall" . prall)
                       ("scripts.mordent" . mordent) ("scripts.prallmordent" . prallmordent)))))
                     (if (or kind (not entry)) (set! ambiguous #t) (set! kind (cdr entry)))))
                  ((finger-markup) #f)
                  ((flat-markup sharp-markup natural-markup)
                   (let ((alter (case cmd ((flat-markup) -1/2) ((sharp-markup) 1/2) (else 0))))
                     (if kind (set! below alter) (set! above alter))))
                  (else (when (memq cmd '(column-markup center-column-markup)) (set! column #t))
                        (walk (cdr x)))))
              (begin (walk (car x)) (walk (cdr x)))))))
     (walk tree)
     (and kind (not ambiguous) (list kind (and column above) (and column below)))))

#(define (pn-ornament-voice ctx)
   (let ((highest #f) (marked '()) (mark #f) (printed #f) (span #f) (trill-pitch #f) (previous #f) (pending '()))
     (define (mark-type event)
       (let ((kind (ly:event-property event 'articulation-type)))
         (and (memq kind '(trill prall mordent prallmordent turn reverseturn)) kind)))
     (define (record pitch kind)
       (let* ((staff (ly:context-find ctx 'Staff))
              (key (hashq-ref pn-ornament-keys staff '()))
              (step (ly:pitch-notename pitch))
              (oct (ly:pitch-octave pitch))
              (glyph (pair? kind))
              (neighbor (lambda (delta)
                (let* ((n (+ step delta)) (s (modulo n 7))
                       (alt (and glyph (if (= delta 1) (cadr kind) (caddr kind))))
                       (p (ly:make-pitch (+ oct (floor (/ n 7))) s (or alt (assoc-get s key 0)))))
                  (+ 60 (ly:pitch-semitones p)))))
              (put (hashq-ref pn-ornament-scores (ly:context-find ctx 'Score))))
         (when put
           (let ((entry (vector (pn-midi-moment ctx) (+ 60 (ly:pitch-semitones pitch)) (if glyph (car kind) kind)
                         (if (and span (ly:pitch? trill-pitch))
                             (+ 60 (ly:pitch-semitones trill-pitch)) (neighbor 1))
                         (neighbor -1) previous #f (if glyph "glyph" "event"))))
             (put entry)
             (set! pending (cons entry pending))))))
     (make-performer
       (listeners
        ((note-event self e)
         (let* ((pitch (ly:event-property e 'pitch))
                (kind (any mark-type (ly:event-property e 'articulations '()))))
           (when (or (not highest) (ly:pitch<? highest pitch)) (set! highest pitch))
           (when kind (set! marked (acons pitch kind marked)))))
        ((articulation-event self e)
         (when (mark-type e) (set! mark (mark-type e))))
        ((text-script-event self e)
         (set! printed (or (pn-printed-ornament (ly:event-property e 'text)) printed)))
        ((trill-span-event self e)
         (set! span (= START (ly:event-property e 'span-direction)))
         (set! trill-pitch (ly:event-property e 'pitch))))
       ((stop-translation-timestep self)
        (when highest
          (let ((next (cons (pn-midi-moment ctx) (+ 60 (ly:pitch-semitones highest)))))
            (for-each (lambda (entry) (vector-set! entry 6 next)) pending)
            (set! pending '())))
        (for-each (lambda (entry) (record (car entry) (cdr entry))) marked)
        ;; Written grace notes at the end of a trill are its termination.
        (let ((kind (or mark (and span (zero? (ly:moment-grace (ly:context-current-moment ctx))) 'trill)
                        (and (null? marked) printed))))
          (when (and highest kind (not (assq highest marked))) (record highest kind)))
        (when highest (set! previous (cons (pn-midi-moment ctx) (+ 60 (ly:pitch-semitones highest)))))
        (set! marked '())
        (set! highest #f)
        (set! printed #f)
        (set! mark #f)))))

\midi {
  \context { \Score \consists #pn-ornament-score }
  \context { \Staff \consists #pn-ornament-staff }
  \context { \Voice \consists #pn-ornament-voice }
}
