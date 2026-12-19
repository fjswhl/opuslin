# Opuslin · See the Music

Opuslin is an **open, interactive, listenable, and page-turnable public digital library for classical piano**.

Opuslin does not aim to replace streaming music apps or compete with concert recordings by great pianists. Instead, it turns the classical piano repertoire into a living, interactive library in the browser — free to listen, follow, dissect, and practice from, with no paywalls or ads.

This roadmap defines Opuslin’s product positioning, target audiences, design principles, and next three phases of work. See the [README](README.md) for current technical capabilities and the [repertoire plan](catalog/REPERTOIRE.md) for catalogue coverage and score contributions.

---

## Who Opuslin is for

Opuslin serves two distinct groups who share the same classical repertoire and often grow from one into the other:

1. **Classical music listeners (active listening & discovery).** People who love classical piano — even if they have never played an instrument or read music — and want to *understand* what they hear: follow the score at a glance, hear how themes return and harmonies resolve, compare expressive interpretations, and identify an unfamiliar passage down to the exact bar.
2. **Music learners & practicing pianists.** Self-learners, students, hobbyists, and teachers who place a laptop or tablet on the music desk to find pieces at their level, slow down and isolate difficult passages, practice hands separately, keep personal markings, and turn pages hands-free.

Both groups benefit from the same underlying library and on-device engines, **but they should never be forced through the same cluttered interface**. Listeners need calm, curated simplicity; learners need focused, dependable practice tools; advanced audio/AI utilities belong neatly in a secondary toolbox.

---

## What is already built

Opuslin already has a deep technical and editorial foundation:

- **Structured classical repertoire.** Over 3,100 playable classical piano editions across 860+ albums and 220+ composers — including 126 completed priority sets (all 32 Beethoven sonatas, 18 Mozart sonatas, 48 Bach *Well-Tempered Clavier* pieces, 209 Chopin solo works, 82 Debussy pieces, 48 Mendelssohn *Songs Without Words*, 24 Rachmaninoff preludes, and core pedagogical albums) — searchable across 7 interface languages (`zh-CN`, `zh-TW`, `en`, `ja`, `ko`, `de`, `fr`) with alias and catalogue-number disambiguation.
- **On-device expressive playback & engraving.** Browser-side LilyPond WASM and MusicXML rendering; default `OpuslinRubato` expressive engine (~11 MiB, 16 musical styles) plus optional VirtuosoNet, PianoFlow, Pianist Transformer, and DExter models; compact SF3 concert grand banks, physical sympathetic string resonance, and concert hall convolution; transposition and smart mode conversion.
- **On-device music tools.** Full-screen Music Stand with half-page alternating turns and real-time acoustic/MIDI neural score following (`OpuslinStreamCRNN`), continuous classical piece identification to the exact printed bar, and on-device audio-to-score transcription (`Transkun 2.0 + MIDI2ScoreTransformer` and `MuScriptor Q4`), all packaged on a < 1 MiB offline PWA shell.

What Opuslin needs next is **not more disconnected AI models**, but sharper focus: simplifying the listener surface, building deep interactive listening guides for flagship works, and completing the everyday practice loop for learners.

---

## Product architecture: two primary modes + on-demand tools

To remove cognitive friction for first-time visitors, Opuslin converges its experience around clear entry points and two distinct working modes rather than exposing separate engineering views (Record / Editor / Studio / Stand) at equal weight:

### Entry points

| Entry point | Primary purpose | Design choices |
| --- | --- | --- |
| **Discover** | Start listening immediately or explore guided masterworks | Lead with curated editorial selections, interactive listening guides, themed programmes, and a unified resume dock. Zero engineering jargon on the front screen. |
| **Library** | Browse by composer, album, period, genre, or learning difficulty | Keep suites and cycles in original movement order, show missing movements transparently, and support bilingual/alias/catalogue-number search (`月光`, `肖邦夜曲`, `Op. 9/2`, `BWV 846`). |
| **My music** | Return to favourites, recent listening, saved takes, and offline scores | Work fully locally without an account; offer optional private cloud sync for saved scores, annotations, and shareable takes. |
| **Tools** *(quiet secondary menu)* | Access specialized creation and utility workflows on demand | Group **Identify** (listen & find bar), **Transcribe** (audio to score), **Import score** (`.ly`, `.musicxml`, `.mxl`, `.mid`), and **Advanced Studio** (model selection, PianoFlow editing, soundfonts, WAV/MIDI/PDF export) without cluttering everyday listening. |

### Two primary playback modes

| Mode | Primary audience | What stays front and centre | What stays tucked away |
| --- | --- | --- | --- |
| **Listening & Study** | Classical listeners & curious learners | Complete uninterrupted playback, synchronized score following, **Interactive Listening Guide** (form timeline & bar cues), one-tap **Harmony** toggle, and simple musical comparisons (style presets, mode flip, voice spotlight). | Model checkpoints, CFM/CFG/seed parameters, LilyPond source, multi-take batching, WAV/SF2 mixing. |
| **Stand & Practice** | Practicing pianists & students | Full-screen readable score, half-page alternating turns, hands-free acoustic/MIDI score following, tempo slider (50–150%), **A–B measure loop**, **metronome & count-in**, **hands-separate mute/solo**, and **personal annotations/fingerings**. | Editorial browsing chrome, discovery cards, sharing/export panels, advanced AI synthesis controls. |

Keep playback continuous while browsing, searching, or switching between views. Switching views preserves position, edition, and repeat pass. Keep note highlighting subtle, leave no sticky selection boxes on tap, and maintain clear keyboard focus indicators.

---

## Four listening lenses (within Listening & Study)

| Lens | What listeners can do | Design constraints |
| --- | --- | --- |
| **Listening** | Follow cover, title, movement, and queue calmly | Keep the whole work playable with analysis and notation tools hidden until asked for. |
| **Score** | Follow notation in real time, tap any note to replay a phrase, jump by bar | Pause auto-scroll during manual page turns and provide a clear return-to-playback control. Keep notation legible on desktop and landscape phones. |
| **Harmony** | Display chords, scale degrees, and key changes directly on the score | Single toggle. Distinguish written markings, heuristics, and editorial notes; leave uncertain chords blank rather than misleading beginners. |
| **Guide & Structure** | See formal sections on the timeline, read short plain-language cues, and jump to themes or modulations | Follow the real musical form of each piece; allow one-tap interactive demonstrations (isolate a voice, compare styles, hear a modulation); fall back cleanly to the standard progress bar on unguided works. |

---

## Works, editions, and performances

- **Works** anchor discovery and search. Identify each work by composer, catalogue number, opus sequence, and movement order. Preserve Chinese titles, original titles, familiar nicknames, and common no-space queries (`肖邦夜曲`, `月光第三乐章`).
- **Editions** govern notation. Separate piano originals, four-hand duets, and arrangements. Preserve stable score IDs, source provenance, engraver credits, licenses, and revision history.
- **Performances** govern sound. Provide a reliable default (`OpuslinRubato` or curated pre-rendered takes) for every playable entry with automatic fallback to original score timing if model loading stalls. Label score playback, on-device AI interpretations, and human recordings clearly.

---

## Three-phase development roadmap

### Phase 1 · Simplify for Listeners & Unify the Surface (P0 — Immediate)

*Goal: Make Opuslin immediately clear, calm, and welcoming to a first-time classical listener, while keeping power tools one click away.*

| Deliverable | Scope | Acceptance criteria |
| --- | --- | --- |
| **Public library positioning** | Align copy on Discover, About, and onboarding around *an open, interactive public digital library for classical piano*. | A new visitor understands within 5 seconds what Opuslin is, that it is free to listen and read, and how it differs from a streaming app. |
| **Decluttered top navigation** | Trim primary navigation to `Discover`, `Library`, `My music`, and a consolidated `Tools` menu (housing Identify, Transcribe, Import, and Advanced Studio). | Mobile and desktop navigation stay consistent across views; zero duplicate wide-nav items inside the overflow menu; listeners are not confronted with AI/engraving jargon on entry. |
| **Dual-mode playback convergence** | Unify the fragmented Discover recording / Editor / Studio / Stand transitions into **Listening & Study** vs. **Stand & Practice**, moving model tuning, soundfont mixing, and batch takes into an explicit *Studio settings* drawer. | Opening any featured track or catalogue piece lands in a consistent Listening & Study experience; switching to Stand preserves the exact bar and queue; returning keeps playback state intact. |
| **Reliable listening baseline** | Maintain fast cold start, ordered multi-movement playback, resume-on-return, and clear unavailable/offline states. | Clicking play on *Moonlight Sonata* plays I → III in order; median tap-to-sound stays under 3 s on emulated 10 Mbps; offline PWA core stays under 1 MiB uncompressed. |

---

### Phase 2 · Deep Interactive Listening Guides for 50–100 Masterworks (P1 — Signature Differentiation)

*Goal: Deliver the true “See the Music” magic that static streaming recordings and YouTube scrolling-score videos cannot offer.*

| Deliverable | Scope | Acceptance criteria |
| --- | --- | --- |
| **Open guide data schema** | Create a versioned, human-editable guide format (e.g., `catalog/guides/`) anchored to printed bar numbers, repeat passes, and stable score IDs, with multilingual prose (`zh-CN`, `en`, extensible to all 7 locales). | Guides load on demand without bloating the core bundle; bar anchors stay synchronized across tempo changes, expressive style switches, and repeat playback. |
| **Form timeline & bar-level cues** | Render labelled musical sections (e.g., *Introduction, Theme I, Development, Recapitulation, Coda*) directly on the player timeline, plus non-intrusive bar cues explaining motifs, texture, and key shifts in plain language. | Clicking any section jumps cleanly to its bar; cues can be toggled off without interrupting audio; cues remain legible on 390 px mobile and desktop viewports. |
| **Interactive “dissect the music” actions** | Embed one-tap interactive comparisons inside guides: highlight/isolate a hand or voice, A/B compare two `OpuslinRubato` styles on the current phrase, or preview a mode shift (e.g., minor → major). | Triggering an interactive cue auditions the exact phrase and offers a one-tap return to normal playback without losing place in the piece. |
| **Pilot batch (10–15 cornerstones) → Scale to 50–100 works** | Ship a high-craft pilot covering iconic entries (Beethoven *Moonlight* I & III, *Pathétique* II, *Für Elise*; Chopin Op. 9 No. 2, *Fantaisie-Impromptu*, *Raindrop*; Bach BWV 846, Invention No. 1, *Goldberg* Aria; Debussy *Clair de lune*; Schumann *Träumerei*; Mozart K. 545 & *Rondo alla Turca*; Satie *Gymnopédie No. 1*), then establish a contributor review template to expand to 50–100 works. | Every pilot guide is verified end-to-end against real playback, repeats, bar jumps, and mobile layout; Discover features a dedicated **Guided Listening** shelf. |

---

### Phase 3 · Complete the Everyday Practice Loop for Learners (P2 — Core Learner Retention)

*Goal: Fill the essential 0–60 daily practice gaps so learners and teachers can complete an entire practice session on Opuslin without switching apps.*

| Priority & Deliverable | Scope | Acceptance criteria |
| --- | --- | --- |
| **1. A–B measure loop** | Select start and end bars directly on the score (or via compact bar controls) to repeat a difficult passage seamlessly at 50%–150% speed, with an optional brief breath pause before each repeat. | Loop boundaries respect written barlines and repeats; changing speed inside a loop keeps pitch, sustain, and score cursor tightly aligned. |
| **2. Metronome & count-in** | Add a crisp, low-latency WebAudio metronome aligned to the score’s written time signature and beat grid, with an optional 1–2 bar count-in before playback or Stand following begins. | Metronome stays phase-locked with score playback (including in *Even* rubato mode and across meter changes) and can be toggled independently in Listening and Stand modes. |
| **3. Hands-separate mute / solo** | Mute, solo, or attenuate left hand vs. right hand (using MusicXML/LilyPond staff and voice assignments, with clean pitch-split fallback when unassigned). | Learners can mute right hand to play along with left-hand accompaniment (and vice versa) across bundled and library solo scores; also usable inside Phase 2 listening guides. |
| **4. Difficulty grading & learning pathways** | Assign progressive difficulty tiers (e.g., Beginner / Elementary / Intermediate / Advanced / Concert, cross-referenced with standard pedagogical levels) across core library sets and pedagogical albums (Burgmüller, Schumann Op. 68, Tchaikovsky Op. 39, Hanon, Czerny, Clementi, Diabelli, Bach Inventions, Mozart/Beethoven sonatas, Chopin). | Learners can filter Library by difficulty tier and follow curated step-up sets; difficulty badges never clutter pure-listener discovery cards. |
| **5. Personal score annotations & fingerings** | Add a lightweight, non-destructive annotation overlay in Stand (fingering numbers, bar highlights, short text/freehand marks) saved locally in IndexedDB and synced to the private cloud library when signed in. | Markings survive reload, respect score layout reflow/zoom, never mutate underlying public editions, and can be toggled hidden cleanly. |
| **6. Practice ergonomics & proofreading polish** | Improve graphical note editing in transcription proofreading and continue hardening tablet/iPad practice ergonomics (touch targets, Wake Lock resilience, offline caching, and evaluating native/hybrid wrapper options if iOS Web MIDI / Apple Pencil limitations block heavy Stand users). | Document platform limitations honestly; verify Stand + practice controls end-to-end on desktop, 390 px/320 px mobile, and tablet viewports. |

---

## Quality & verification discipline

Continue expanding catalogue completeness alongside product phases. Before rolling out any playback, guide, or practice feature library-wide, verify it end-to-end in real browsers on:

1. A multi-movement work (e.g., Beethoven *Moonlight Sonata*);
2. A short piece with repeats and ornaments (e.g., Chopin Nocturne Op. 9 No. 2);
3. A polyphonic piece with independent voices (e.g., Bach Invention No. 1 or *Well-Tempered Clavier*).

Track core user health metrics across releases: first-result search accuracy for common Chinese and multilingual queries, tap-to-first-sound latency, queue continuity, score/guide synchronization drift, and Stand auto-turn stability.

---

## Free access and open development

Opuslin’s public library identity is a deliberate strength, not a constraint. Listening, score reading, guided study, and everyday practice remain free — built without paywalls, proprietary lock-in, or mandatory paid cloud APIs. Prefer clearly licensed digital editions, on-device playback and recognition, and transparent community curation. Importing a private score or saving personal annotations never grants permission to publish them.

Opuslin’s original software uses [AGPLv3 only](LICENSE). Make each deployment’s source available through **Source & licenses**, and maintain [separate third-party notices](THIRD_PARTY_NOTICES.md) for dependencies, score editions, AI models, soundfonts, and impulse responses. Contributions — whether new scores, interactive listening guides, difficulty tags, alias corrections, translations, or playback reviews — should give the next maintainer enough provenance to verify permissions and reproduce results.
