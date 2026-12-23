# Tracked Completions Open Batch (Batch 7A, CC0 1.0)

Open-licensed (CC0 1.0 Universal, `https://creativecommons.org/publicdomain/zero/1.0/`) solo piano visual transcriptions completing the remaining gaps in Opuslin's tracked non-priority albums.

## Completed (8 scores)

1. **Anton Rubinstein · *2 Mélodies*, Op. 3 (`6766`, `rubinstein-40af80d38b2e` — 2/2 Complete):**
   - `rubinstein_op3_2`: No. 2 *Andante non troppo* — Moscow: P. Jurgenson, IMSLP `#629185`, PDF pp. 6–8, source SHA-256 `bd7cdd1965ed700f9c5aaec70396ca445789ede4b29a1cd1fd6168f37f348ac1`. Final SHA-256 `e37920441aa05aa3918e62e2c4fce7f3f74a9c90b45f84d6d62a32b88eb234dc` (`46` bars, `1,147` notes, `126.36s`, `0` issues).

2. **Theodore Oesten · *Kinderscenen*, Op. 202 (`505972`, `oesten-d3adf49b06d8` — 6/6 Complete):**
   - `oesten_op202_1`: No. 1 *Die Ziegenpost* (*La Poste aux Chèvres*) — University of Warsaw scan (M 1893), IMSLP `#722626`, PDF pp. 3–5, source SHA-256 `34a9b3a9bfd458223310dcdb2d30ac67225977cbbe5ab902abe8c4d0801d03d9`. Final SHA-256 `98c94b4aea95fc8de4d2686a5db69b0e35dbadcfa566df4178fef8cc1fd4ede1` (pickup + `109` bars, `1,290` notes, `147.5s`, `0` issues).
   - `oesten_op202_2`: No. 2 *Auf der Schaukel* — Henry Hsieh PD-dedicated typeset (2021), IMSLP `#781302`, source SHA-256 `37cd58cd5954af32eb0a38e563b5278f2856511dec22a9853305f519d2176db0`. Final SHA-256 `883815afeb355a9adce06cd307c0483eda89bf05207855d7e65e2e8345be3f91` (`121` written / `185` unfolded bars, `1,228` notes, `295.98s`, `0` issues).
   - `oesten_op202_3`: No. 3 *Der gestörte Nachtwächter* — Henry Hsieh PD-dedicated typeset (2021), IMSLP `#780721`, source SHA-256 `2b1dcb590a46f0be3c3a816b2ba5c3383e03d8a94e7ff5e4656a40623640d0a0`. Final SHA-256 `9c3e5242a088c4e259ff14509c06b702b9dbcf8da818a6b60f5e54f87423a0c7` (`90` bars, `836` notes, `255s`, `0` issues).
   - `oesten_op202_5`: No. 5 *Was sich der Wald erzählt* — Henry Hsieh PD-dedicated typeset (2021), IMSLP `#780722`, source SHA-256 `08a3b42c02fe5f32b7bceba5dbc86945922dace44c454ab9d59f26a0ab082f0c`. Final SHA-256 `3ae9e4d9c4f9aa17ae41b3acb2665c39b989a96f61a47948b09137e19e1d6a57` (`108` bars, `1,163` notes, `207.4s`, `0` issues).
   - `oesten_op202_6`: No. 6 *Die kleine Tyrolerin* — Henry Hsieh PD-dedicated typeset (2021), IMSLP `#780723`, source SHA-256 `5cd24f2410eebf62236f56c565f6d77704a5679048520d6c7d5be9732f4a0ddc`. Final SHA-256 `5cc002c9fb2d70db0294e28a2ec7984253aa189745dd2f671ebc8bdaa587f43f` (`98` written / `138` unfolded bars, `1,465` notes, `237.69s`, `0` issues).
   - Joins existing `oesten_op202_4` to complete **6/6** (zero gaps).

3. **Albert Ellmenreich · *Musikalische Genrebilder*, Op. 14 (`192896`, `ellmenreich-64f1a657186e` — 3/6):**
   - `ellmenreich_op14_1`: No. 1 *Jagdzug* (*Hunter’s Start*) — New York: G. Schirmer (Pl. 15432, printed pp. 52–53), IMSLP `#872256`, source SHA-256 `15097b074b9fc9c6ca4b51a1ee447cb03ed9199070768ce8be2a846137427437`. Final SHA-256 `044efebdfe39d575cc7083627f17f50c234f7c39fe32722a6c7b47cdfc947561` (`49` bars, `606` notes, `50.62s`, `0` issues).
   - `ellmenreich_op14_2`: No. 2 *Tiefes Leid und Trost* (*Sorrow and Consolation*) — New York: G. Schirmer (c1901, ed. Louis Oesterle, Pl. 15567, printed pp. 19–21), Sibley `1802/26577` (full anthology SHA-256 `b0e6a90402319d1bce26815c1c6b31015fd9a442f5af2c15b19c0c3fe8b34f20`) & IMSLP `#872257` (SHA-256 `fab6a5f1f3c2e010f091a7e0a355b0747684e716405406030932b8ff1c17d5e5`). Final SHA-256 `81c3c39a6b1aedf560c2b1267da19cf010435608fdcafa7a22616f6ccd1f0d1e` (`59` bars, `802` notes, `146.67s`, `0` issues).
   - Joins existing `ellmenreich_op14_4` (`3/6`). Nos. 3 (*Schmetterlings-Schwärmen*), 5 (*Savoyardentanz*), and 6 (*Trauermarsch*) remain paused pending public-domain scans.

## Validation

All 8 LilyPond 2.26.0 scores passed `npm run --silent scores:check -- --strict-ornaments catalog/editions/tracked-completions-open/*.ly` (exit `0`, `0` ornament issues) and explicit single-voice per-bar duration checks (`0` mismatches).
