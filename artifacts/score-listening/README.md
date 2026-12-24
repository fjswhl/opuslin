# Playback and score following

## Gold playback cursor

Compare the [baseline](cursor/before/cursor.json) and [updated measurements](cursor/cursor.json). At every display refresh, Chrome sampled playback time and the gold line’s screen coordinates. Each JSON sample contains seconds, horizontal position in CSS pixels and the system number, in that order. Checks detect stalls, disappearances, reversals and jumps within a system. At a system break the cursor can return to the start of the next system. Keyboard and touch seeks were also compared with the position reached during playback of the same note.

The [Chopin nocturne on mobile](cursor/nocturne.png) uses MusicXML, a VirtuosoNet performance and the system’s reduced motion setting. The original-score test uses fixed-tempo LilyPond and covers long notes, rests, barlines and system breaks.

## Performance and notation

Switch between [the default VirtuosoNet performance](automatic/listening.png) and the original score above the staff. On mobile you can [skip the first download](automatic/pending.png) or [retry if the model is unavailable](automatic/unavailable.png).

The [automatic performance checks](automatic/listening.json) compare MIDI digests for the automatic, original, reopened and manually generated versions of *Moonlight Miniature*. They also cover track changes, fallback, retries, keyboard and touch. `readyMs` measures the interval from opening the page or using the score selector until the performance selector and play button are available. This local preview used local models and the live catalogue API. Timing varies by network and device. In the [nocturne results](performance/results.json), `automaticMatchesManual` compares automatic and manual performances with identical settings for each of the LilyPond and MusicXML editions.

The [original extreme-register example](before.png) showed fragments of the credit line and neighbouring systems. The [corrected view](keyboard/extremes.png) shows two distinct systems, octave lines and A0 and C8 sounding together.

- [Bach’s prelude](keyboard/bach.png) and [Chopin’s nocturne](keyboard/xml.png) show the actual depressed keys in the selected take. The [mobile screenshot](keyboard/phone.png) uses a 390 × 844 viewport.
- [Measurements by system](keyboard/keyboard.json) express top and bottom margins in staff spaces. The browser reads the SVG used for score following and compares each system’s graphical bounds with its visible area. Negative values indicate clipping. Only `prelude`, `nocturne-ly` and `nocturne-mxl` contribute whole-piece statistics. Other cases check specific passages or devices.
- [Playback and saving](listening.json) covers keyboard seeking, MIDI download, local saves and re-export. [Mobile layout](mobile/walkthrough.json) records page width, the keyboard’s bottom edge, the player bar’s top edge and overflowing elements for each viewport.
- The [Studio screenshot](performance/keyboard-1366.png) shows two systems and the full keyboard at 1366 × 768. [VirtuosoNet results](performance/results.json) compare key presses and releases with exported MIDI during turns, trills and sustain pedal use.

The legacy hash-route verification scripts originally used to capture these historical measurements and screenshots have been retired; use `npm run test:e2e` for current browser checks.
