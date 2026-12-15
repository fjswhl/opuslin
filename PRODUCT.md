# Opuslin · See the Music

Opuslin is for classical piano listeners. Even if you have never played the piano or read a score, you should be able to find a piece you love and hear it all the way through. If a phrase catches your ear, you can look up and see its notes and harmony.

This roadmap describes design choices and acceptance criteria for upcoming work. See the [README](README.md) for features available today and the [repertoire plan](catalog/REPERTOIRE.md) for missing music and ways to contribute.

## A listening session

A listener types `月光` (moonlight) on a phone. The results distinguish Beethoven’s *Moonlight Sonata* from Debussy’s *Clair de lune* and identify the latter as part of *Suite bergamasque*. Pressing play on the sonata starts the first movement and plays all three in order. Searching for `月光第三乐章` (Moonlight, third movement) goes straight to that movement.

The listener wants to hear a phrase again. Expanding the player reveals the score at the current bar. Tapping an earlier note replays the phrase. Turning on harmony shows how tension resolves. The music continues as the listener closes the score and browses the composer’s page. On the next visit, playback can resume at the same point in the same movement and performance.

## Where listeners start

| Entry point | Main action | Design choices |
| --- | --- | --- |
| Discover | Resume listening or play today’s selection | The daily pick and recommendations stream complete, pre-rendered performances. A short listening cue draws attention to one detail. Expanding the player keeps the current position. |
| Browse | Explore composers, periods, genres, albums or themes | Composer pages offer starting points and a full catalogue. Suites and cycles retain their original order and show missing movements. |
| Search | Find a work or movement by a familiar name | Support Chinese queries with or without spaces, aliases, original titles, diacritics, keys and catalogue numbers. Rank exact matches first and distinguish works with similar names. |
| My music | Find favourites, playlists, recent listening and offline music | Let listeners save a complete work, a movement or a particular performance. Anyone can listen locally without an account. |

Keep the player available while browsing, searching, saving favourites or switching views. All views share the same queue and playback position. Play starts the music. The title opens details.

Opening a piano score prepares a local VirtuosoNet performance, also the default for continuous playback. Listeners can switch to the original score at the corresponding phrase, including while the model downloads. If loading fails, fall back to the score and offer to retry. Only performances the listener explicitly generates or saves enter their history.

## Four ways to listen

| View | What listeners can do | Design constraints |
| --- | --- | --- |
| Listening | See the cover, title, movement and performance details and manage the queue | Keep the whole performance available with analysis and tools hidden. |
| Score | Follow the notation, seek by note and revisit adjacent phrases | Prioritize the score in full screen and remember the choice. Pause automatic scrolling during manual page turns and offer a way back to the current bar. Keep the score legible on desktop and landscape phones. |
| Harmony | Show chords, scale degrees and keys on the same score and expand short explanations | Make this a single toggle. Distinguish written markings, estimates and editorial corrections. Leave uncertain results blank and keep playing while analysis loads. |
| Structure | Replay themes, sections, modulations and recapitulations from the timeline | Start with a few well-supported manual annotations. Follow the actual form of each piece and keep the standard progress bar elsewhere. |

Changing views preserves the performance and position. Changing performances uses the written position and repeat pass to align the two versions. If the mapping is uncertain, offer explicit starting points. Keep note highlighting subtle. Tapping a note should leave no selection box. Keyboard navigation needs a visible focus cue.

For example, when listening to a Bach two-part invention, a cue might draw attention to a motif in the right hand and then to its return in the left. Listeners can hide cues at any time. A recommendation can explain how the next piece shares a rhythm, key or accompaniment texture with the current piece.

## Works, editions and performances

- **Works** are the basis of search. Identify a work by composer, catalogue system, catalogue number and sequence within the opus. Record movements and individual pieces in order. Preserve Chinese titles, original names, familiar nicknames and common queries. Give unnumbered works stable IDs.
- **Editions** determine the notation. One movement may have several editions, and one score may cover a whole work. Preserve existing score IDs, sources, engravers, licenses and revision history. Distinguish piano originals, arrangements and piano four hands.
- **Performances** determine what listeners hear. Provide a reliable baseline for each playable entry and curate additional performances for key works. Review dynamics, phrasing, pedal use, noise, note releases and pauses between movements. Label score playbacks, AI interpretations and licensed human recordings separately.
- **Coverage** should eventually extend to as much of the classical piano repertoire as possible. Complete frequently requested sets first. Report progress by work and movement, counting editions and performances separately.

## Development priorities

| Priority | Deliverable | Acceptance criteria |
| --- | --- | --- |
| P0 · Find a piece | Core work catalogue, movement grouping, Chinese and catalogue-number search, list of missing movements | `肖邦夜曲` and `肖邦 夜曲` return identical results. Op. 9 No. 2 excludes Op. 90. Mark unavailable music clearly. Find the second movement of the *Pathétique* using a Chinese query without spaces. |
| P0 · Listen through | One-click playback of complete works, ordered queues, uninterrupted listening and a dependable default performance | Play the *Moonlight Sonata* from I through III. Keep playing while searching. Restore the same performance and position on return. Measure time from play to sound on first and repeat visits. |
| P0 · Follow the music | Switch between score and harmony in the player, starting on mobile | Keep notation and harmony aligned through play, pause, note selection, scrubbing, page turns and repeats. Hiding harmony keeps the music playing. |
| P1 · Return to listening | Composer pages, themed playlists, favourites, history, offline listening, background and lock-screen controls | Save and resume a complete set. Test screen locking, returning to the app and weak connections on target phones. Document platform limitations. |
| P2 · Explore further | Editorial listening guides, structural timelines, alternative performances and recommendations with reasons | Jump from a guide to the phrase it describes and compare the same passage across performances. |
| P3 · Create a performance | Improve transcription, import, AI performance and export | Make tools easy to find from work details or a tools menu. Keep advanced settings out of everyday listening controls. |

Expand the library at every stage. Test each new feature end to end on a multi-movement work, a short piece with repeats and a polyphonic piece before rolling it out across the catalogue. Keep search results, playback and score-following logs and desktop and mobile screenshots from real browsers. Track missing movements in selected sets, first-result accuracy for common searches, time to first sound, queue failures and synchronization errors.

## Free access and open development

Listening is free. Build the public library without paid score sources, subscription APIs or mandatory paid recognition services. Prefer clearly licensed digital editions, on-device playback and community review. Importing a private score does not grant permission to publish it.

Before an open-source release, choose a [license for the project’s own code](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository). Document the sources and licenses of score editions, models, samples and recordings separately. Contributions should give the next maintainer enough information to reproduce an edition, verify its permissions and check playback. Requests for pieces, alias corrections and score reviews are also welcome.
