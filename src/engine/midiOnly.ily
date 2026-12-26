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
       ;; The performer can be created during the first grace timestep,
       ;; after its start callback. Include that onset in the MIDI origin.
       ((stop-translation-timestep self)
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
% markup and repeats. Ignore prose, legends and ambiguous combinations.
#(define (pn-printed-ornament tree)
   (let ((kind #f) (above #f) (below #f) (column #f) (spaced #f) (ambiguous #f))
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
                     (cond
                       ((not entry) (set! ambiguous #t))
                       ((not kind) (set! kind (cdr entry)))
                       ((and (eq? kind 'mordent) spaced (eq? (cdr entry) 'turn)) (set! kind 'mordentturn))
                       (else (set! ambiguous #t)))))
                  ((hspace-markup) (when (and kind (number? (cadr x)) (> (cadr x) 0)) (set! spaced #t)))
                  ((finger-markup) #f)
                  ((flat-markup sharp-markup natural-markup)
                   (let ((alter (case cmd ((flat-markup) -1/2) ((sharp-markup) 1/2) (else 0))))
                     (if kind (set! below alter) (set! above alter))))
                  (else (when (memq cmd '(column-markup center-column-markup)) (set! column #t))
                        (walk (cdr x)))))
              (begin (walk (car x)) (walk (cdr x)))))))
     (walk tree)
     (and kind (not ambiguous) (not (and (eq? kind 'mordentturn) (or column above below)))
          (list kind (and column above) (and column below)))))

#(define (pn-ornament-voice ctx)
   (let ((highest #f) (marked '()) (mark #f) (printed #f) (span #f) (trill-pitch #f) (previous #f) (pending '()))
     (define (mark-type event)
       (let ((kind (ly:event-property event 'articulation-type)))
         (and (memq kind '(trill prall mordent prallmordent turn reverseturn upprall downprall)) kind)))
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

% Keep expressions on the interpreted performance timeline. The layout pass
% cannot tell which MIDI voice played a unison or when a grace was scheduled.
#(define pn-expression-count 0)
#(define pn-expressions (make-hash-table))
#(define pn-staff-ids (make-hash-table))
#(define pn-next-voice 0)
#(define pn-next-staff 0)
#(define (pn-expression-score ctx)
   (let ((first 0) (rows '()) (index pn-expression-count))
     (set! pn-expression-count (+ index 1))
     (hashq-set! pn-expressions ctx
       (lambda (moment info) (set! rows (cons (cons moment info) rows))))
     (make-performer
       ((stop-translation-timestep self)
        (set! first (min first (pn-midi-moment ctx))))
       ((finalize self)
        (call-with-output-file (format #f "pn-expression-~a.tsv" index)
          (lambda (port)
            (for-each (lambda (row)
              (format port "~a\t~a\n" (exact->inexact (- (car row) first)) (cdr row)))
              (reverse rows))))))))

#(define (pn-expression-staff ctx)
   (set! pn-next-staff (+ pn-next-staff 1))
   (hashq-set! pn-staff-ids ctx pn-next-staff)
   (make-performer))

#(define (pn-expression-voice ctx)
   (let ((voice (+ pn-next-voice 1)) (notes '()) (signs '()))
     (define (emit kind value)
       (let ((put (hashq-ref pn-expressions (ly:context-find ctx 'Score)))
             (staff (hashq-ref pn-staff-ids (ly:context-find ctx 'Staff) 0)))
         (when put (put (pn-midi-moment ctx)
           (format #f "~a\t~a\t~a\t~a" staff voice kind value)))))
     (define (text-of event)
       (let ((text (ly:event-property event 'text)))
         (if (or (string? text) (markup? text))
             (string-map (lambda (c) (if (char-whitespace? c) #\space c))
               (if (string? text) text (markup->string text))) "")))
     (define (span e a b)
       (set! signs (cons (if (= START (ly:event-property e 'span-direction)) a b) signs)))
     (define (art e)
       (let ((k (ly:event-property e 'articulation-type)))
         (when (symbol? k) (set! signs (cons (symbol->string k) signs)))))
     (set! pn-next-voice voice)
     (make-performer
       (listeners
        ((note-event self e)
         (let ((pitch (ly:event-property e 'pitch)))
           (when (ly:pitch? pitch)
             (set! notes (cons (+ 60 (ly:pitch-semitones pitch)) notes)))
           (for-each art (ly:event-property e 'articulations '()))))
        ((rest-event self e)
         (let ((d (ly:event-property e 'duration)))
           (when (ly:duration? d) (emit "r" (exact->inexact (ly:duration->number d))))))
        ((absolute-dynamic-event self e) (emit "d" (text-of e)))
        ((crescendo-event self e) (emit "w" (if (= START (ly:event-property e 'span-direction)) 1 0)))
        ((decrescendo-event self e) (emit "w" (if (= START (ly:event-property e 'span-direction)) -1 0)))
        ((tempo-change-event self e) (emit "t" (text-of e)))
        ((text-script-event self e) (emit "t" (text-of e)))
        ((articulation-event self e) (art e))
        ((slur-event self e) (span e "s" "S"))
        ((phrasing-slur-event self e) (span e "p" "P"))
        ((beam-event self e) (span e "b" "B"))
        ((arpeggio-event self e) (set! signs (cons "arpeggio" signs))))
       ((stop-translation-timestep self)
        (when (or (pair? notes) (pair? signs))
          (when (not (zero? (ly:moment-grace (ly:context-current-moment ctx))))
            (set! signs (cons "grace" signs)))
          (emit "n" (string-append (string-join (map number->string (reverse notes)) ",")
                                   "\t" (string-join signs ","))))
        (set! notes '()) (set! signs '())))))

\midi {
  \context { \Score \consists #pn-expression-score }
  \context { \Staff \consists #pn-expression-staff }
  \context { \Voice \consists #pn-expression-voice }
}

% A separate Dynamics line can exist only in the printed score (e.g.
% Gnossienne No. 1). Keep it separate until we can compare the two clocks.
#(define pn-dynamic-lines (make-hash-table))
#(define pn-dynamic-layout-count 0)
#(define (pn-dynamic-layout ctx)
   (let ((index pn-dynamic-layout-count) (rows '()))
     (set! pn-dynamic-layout-count (+ index 1))
     (hashq-set! pn-dynamic-lines ctx (lambda (row) (set! rows (cons row rows))))
     (make-engraver
       ((finalize self)
        (when (pair? rows)
          (call-with-output-file (format #f "pn-dynamics-~a.tsv" index)
            (lambda (port)
              (format port "~a\n" (exact->inexact (ly:moment-main (ly:context-current-moment ctx))))
              (for-each (lambda (row) (display row port)) (reverse rows)))))))))

#(define (pn-dynamic-line ctx)
   (define (record kind value)
     (let ((put (hashq-ref pn-dynamic-lines (ly:context-find ctx 'Score))))
       (when put (put (format #f "~a\t0\t0\t~a\t~a\n"
                        (exact->inexact (ly:moment-main (ly:context-current-moment ctx))) kind value)))))
   (define (clean-text t)
     (if (or (string? t) (markup? t))
         (string-trim-both
           (string-map (lambda (c) (if (char-whitespace? c) #\space c))
             (if (string? t) t (markup->string t))))
         ""))
   (define (record-span-text e)
     (let ((txt (clean-text (ly:event-property e 'span-text #f))))
       (when (not (string-null? txt)) (record "t" txt))))
   (make-engraver
     (listeners
       ((absolute-dynamic-event self e)
        (let ((label (ly:event-property e 'text)))
          (when (string? label) (record "d" label))))
       ((crescendo-event self e)
        (let ((dir (ly:event-property e 'span-direction)))
          (record "w" (if (= START dir) 1 0))
          (when (= START dir) (record-span-text e))))
       ((decrescendo-event self e)
        (let ((dir (ly:event-property e 'span-direction)))
          (record "w" (if (= START dir) -1 0))
          (when (= START dir) (record-span-text e))))
       ((text-script-event self e)
        (let ((txt (clean-text (ly:event-property e 'text))))
          (when (not (string-null? txt)) (record "t" txt)))))
     (acknowledgers
       ((text-spanner-interface self grob source)
        (let* ((bd (ly:grob-property grob 'bound-details '()))
               (left (if (pair? bd) (assoc-get 'left bd '()) '()))
               (txt (if (pair? left) (clean-text (assoc-get 'text left #f)) "")))
          (when (not (string-null? txt)) (record "t" txt)))))))

\layout {
  \context { \Score \consists #pn-dynamic-layout }
  \context { \Dynamics \consists #pn-dynamic-line }
}
