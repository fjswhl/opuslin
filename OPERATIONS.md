# Operating Opuslin

## Public contact

Set the public repository variable `OPUSLIN_SUPPORT_EMAIL` only after confirming that the inbox receives external mail and can reply. Use a public alias. Keep its private destination out of source control and build settings. For [Cloudflare Email Routing](https://developers.cloudflare.com/email-routing/get-started/enable-email-routing/), verify the destination and inspect existing mail records before enabling the route. Test forwarding and outbound replies separately. Redeploy and check the mail link in both languages. Without a verified address the [help page](https://opuslin.uk/help/en/) offers GitHub feedback, private security reports and account requests.

Check new reports daily. Keep private reports private. For a takedown request, record the affected file or shared link, source, asserted rights and action. A maintainer can revoke the specific link by clearing its `share_id` after confirming the matching record. Verify that the link and its attachments stop responding. Do not upload private data or tokens to public issues or CI logs.

## Account requests

Only a signed-in owner can submit or withdraw a request. The Worker immediately revokes that owner’s links. The request stays in the private accounts database. Check the queue daily, including during a release pause. An hourly maintenance job logs the pending count, clears prior-day counters and retries unfinished object deletions. Unfinished uploads expire after 24 hours.

1. Check `SELECT COUNT(*) FROM account_closures` using an operator account. Inspect a pending request privately and match its owner and timestamp to the Clerk user. Verify the request with the account holder over a trusted channel. A public issue or display name is insufficient.
2. Claim the verified request with a conditional update of `processing` from 0 to 1 for that owner and the exact request timestamp. Stop if the row no longer matches. Allow active uploads to finish. Check for any remaining share links. Keep the account blocked from new cloud writes during processing.
3. Record the exact list of owned entries and R2 keys in a restricted temporary workspace. Remove only that owner’s library files in `pianora-private-scores`. Verify the owner prefix is empty, including incomplete uploads. Then remove their `saved_scores` and `library_saves` rows. Keep the request pending on failure so processing can resume safely.
4. Remove the matching account in Clerk and verify its sessions can no longer access the service. Leave the write block in place until outstanding session tokens have expired. Confirm the deletion privately, clear the processed request and remove temporary files. Do not restore revoked shares or deleted accounts during recovery.

## Abuse protection and alerts

[Worker rate limits](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) apply per location. The initial values in `wrangler.jsonc` separate catalogue reads and score files, direct binaries, audio and pack requests, and cloud writes. Review shared-network traffic and genuine player downloads before tuning. Account storage, daily additions and active shares are enforced in D1. Full playback, local imports and automatic playback preparation are outside the manual guest counter.

Check [Clerk’s sign-up protection](https://clerk.com/docs/guides/protect/bot-protection) and sign-in verification limits independently. Review the primary and fallback entry points in Cloudflare. Keep authentication and private data out of shared caches. Avoid interactive challenges on streaming, static chunks and API responses.

The [production workflow](.github/workflows/production-check.yml) schedules hourly checks. Public availability requires no Cloudflare credentials. Each analytics command receives only its own read-only token for the duration of that step. Neither command reads the deployment token. A missing, expired or insufficient credential fails the affected check. The other checks still run unless the job is cancelled.

- [Account usage](scripts/production-check.mjs) checks Worker, D1 and R2 totals for the current UTC day. Set the Actions secret `CLOUDFLARE_ANALYTICS_TOKEN` to a dedicated token with only [Account Analytics Read](https://developers.cloudflare.com/fundamentals/api/reference/permissions/) on the hosting account. The check also needs the `CLOUDFLARE_ACCOUNT_ID` secret and the `PIANORA_D1_ID` repository variable. Run `node scripts/production-check.mjs --usage-only` with these names for a private check.
- [HTTP monitoring](scripts/production-http.mjs) uses the separate Actions secret `CLOUDFLARE_ZONE_ANALYTICS_TOKEN` with Zone Read and Analytics Read on opuslin.uk only. Run `node scripts/production-http.mjs` with that same variable for a private check.

Keep tokens in Actions secrets or a private secret manager. Keep private keys, API tokens and private destination addresses out of build variables and artifacts. When rotating either token, verify the replacement on a manual run of **Production health and usage** on `main` before retiring the previous token. Check the result of each step.

The HTTP check flags 100 or more visitor responses with status 429 or 10 or more with status 5xx in the last two hours. Hourly checks overlap to allow for delayed runs. The query filters by `requestSource: "eyeball"` to exclude [internal cache lookups](https://developers.cloudflare.com/workers/observability/errors/#504-responses-from-cache-api-lookups). Review traffic across the main and backup sites before adjusting limits. Check verification email volumes in Clerk separately.

Subscribe maintainers to Actions failures and confirm notification delivery. Aggregated metrics can lag. Configure separate [billing alerts](https://developers.cloudflare.com/billing/manage/budget-alerts/) with the account owner’s approved budget and recipients. Usage thresholds do not cap spending.

## Release and recovery

Workflows that use production credentials run those jobs only on `main`. Pull request checks use local fixtures and read-only repository access. Before merging workflow changes, review every script that receives credentials and verify action commit hashes against the publisher's repository. Keep the version comments in sync with those hashes. Review write access separately because a contributor who can change workflow definitions can also change their branch checks.

- Production deployments in `.github/workflows/deploy.yml` split into an unprivileged `build` job (no Cloudflare secrets, uploads `./dist` as a workflow artifact) and a privileged `deploy` job (`needs: build`) in the GitHub `production` environment (`https://opuslin.uk`) with job-level non-cancelling concurrency (`group: deploy-production`, `cancel-in-progress: false`). The `deploy` job installs dependencies with `npm ci --ignore-scripts`, downloads the `./dist` artifact, publishes any missing verified release binaries to R2, runs `node scripts/deploy-accounts.mjs`, and then runs an unprivileged read-only verification step (`node scripts/production-check.mjs --site-only` with bounded retries) to confirm the live apex endpoints and `https://www.opuslin.uk/` canonical redirect before succeeding. Newer pushes to `main` and manual `workflow_dispatch` recovery runs queue behind an active deployment instead of cancelling mid-flight R2 uploads, D1 migrations or Worker deploys, while superseded `ci` and `accounts` validation runs cancel independently.
- Under **Settings → Environments → production**, configure a custom deployment branch policy (`selected_branches`) allowing only `main` so only `main` can record deployments or read `production` environment secrets (do not add a mandatory reviewer gate unless pausing every automated push to `main` is desired). All four Cloudflare write workflows (`deploy.yml`, `catalog-objects.yml`, `setup-accounts.yml`, and `retire-classical-midi.yml`) target `environment: production` and read `CLOUDFLARE_API_TOKEN` from `production` environment secrets. After verifying all four write workflows succeed against the `production` environment secret, remove `CLOUDFLARE_API_TOKEN` from repository secrets while keeping `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_ANALYTICS_TOKEN`, and `CLOUDFLARE_ZONE_ANALYTICS_TOKEN` at repository scope so `production-check.yml` continues running hourly without entering `environment: production` or gaining write-token access.
- Run `npm ci`, `npm run setup:runtime`, `npm run typecheck` and `npm run build`. With Chromium and Playwright installed run `bash scripts/ci-accounts.sh`. The local suite restores a synthetic score and MIDI into new D1 and R2 stores and checks the row and file hashes. The separate UI fixture lives only in the temporary test directory. The authentication regression uses synthetic sessions. Test email sign-in with an authorized test mailbox separately.
- Confirm the target account, [D1 recovery bookmarks](https://developers.cloudflare.com/d1/reference/time-travel/) for both databases, prior Worker version and release-specific assets before deployment. Preserve independently recoverable object copies according to the data retention policy. Database bookmarks alone cannot recover deleted R2 objects.
- For an incident set `PAUSE_WRITES` or `PAUSE_SHARING` to `1` in GitHub repository variables and rerun deployment on the current release. The first pauses cloud saves and new shares. The second also suspends link access. Existing owners retain deletion and revocation controls. Remove the flag and redeploy after recovery.
- If the release itself is broken, check binding and schema compatibility before using [Worker rollback](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/). Keep the additive schema. Older binaries do not enforce closure requests or the new quotas. Freeze affected routes upstream if reverting to a version without those checks. Reconcile object versions and owner permissions before restoring access. Never replay a previously revoked share.
- `.github/workflows/deploy.yml` automatically runs `node scripts/production-check.mjs --site-only` (verifying the five apex endpoints and the `https://www.opuslin.uk/` HTTP 301 redirect to `https://opuslin.uk/`) with bounded retries after deployment. To run the same smoke and redirect check locally after a release, run `node scripts/production-check.mjs --site-only`, along with the browser checks `python3 scripts/verify-release.py https://opuslin.uk artifacts/release-live`, `python3 scripts/verify-opuslin.py https://opuslin.uk artifacts/playback-live` and `python3 scripts/verify-licenses.py https://opuslin.uk artifacts/licenses-live --revision "$(git rev-parse HEAD)"`. Verify the new version with a fresh browser and an upgraded installation.

## Public listening acceptance

Keep browser reports outside the public site. Use a built preview with its public catalogue proxy or the live site. The browser checks intercept playback reports or opt out, so repeated measurements do not count as listener traffic.

```sh
python3 scripts/verify-pwa.py --output artifacts/pwa --playback
```

The build fails if the files precached by the service worker total 1 MiB or more before HTTP compression. The PWA test uses a local server and requires the runtime and packs for playback. It compares the installed cache entries with the build files and records the byte counts in `pwa.json`. It also checks a delayed first install from the editor shortcut, failed installs, an upgrade while another tab is open, offline playback and retained asset chunks.

Use `bash scripts/ci-accounts.sh` for the independent guest gates, local account saves, quotas and restoration. The fixture sends no sign-in messages.

For device sign-off use iPhone Safari, Android Chrome, WeChat and a HarmonyOS browser on actual hardware. Record the OS, browser, carrier, region, timestamp and outcome. Open the programme from the intended channel, confirm the preview and destination, search for Chopin, play, rotate the sheet, lock and unlock, try a Bluetooth headset, interrupt the connection and retry. Listen through one track. Verify a test account can save and reopen a synthetic score on a second device. Check one installed app across an update. Keep authentication codes, personal work, session identifiers and private links out of the evidence.

## Playback quality reports

The public player makes a same-origin, empty POST to `/api/playback` with two allowlisted labels. The Worker rejects arbitrary payloads. It passes only the mode and outcome to the [Cloudflare Analytics Engine binding](https://developers.cloudflare.com/analytics/analytics-engine/get-started/). The endpoint shares no quota key with audio transfers or account requests. The client omits cookies and the referring URL. It skips reports for Do Not Track and Global Privacy Control. Imported files, private takes and editor transport controls never start a measurement.

Use `node scripts/playback-report.mjs` with `CLOUDFLARE_ACCOUNT_ID` and an account analytics read token in `CLOUDFLARE_ANALYTICS_TOKEN` in a private environment. The [SQL API](https://developers.cloudflare.com/analytics/analytics-engine/sql-api/) report weights the last 24 hours by the sample interval. The success buckets cover under one second, one to under three, three to under ten, and ten to under thirty. The other outcomes are error and timeout. A browser playing event and the first scheduled score attack are different milestones. Neither establishes audible output. Cancellations, offline clients, blocked requests and duplicate attempts can affect estimates. Do not interpret the counts as unique listeners. Review [usage and plan limits](https://developers.cloudflare.com/analytics/analytics-engine/pricing/) before broad promotion.

## Product analytics (PostHog)

To enable anonymous product analytics and scrubbed frontend error tracking on the hosted site, set the public GitHub repository variable `VITE_POSTHOG_KEY` to your PostHog US Cloud project key (`phc_...`) and redeploy. The browser lazy-loads `posthog-js/no-external` outside the PWA core precache budget and posts batched events to `/api/pulse/*`, where `worker/pulse.ts` strips cookies, authorization and referrer headers before forwarding to `us.i.posthog.com`. Keep the PostHog project on the Free plan (or configure a $0 billing cap) and leave autocapture, feature flags, surveys and session recording disabled to stay well within free allowances. Do Not Track, Global Privacy Control, `webdriver` automation and local development hosts skip reporting automatically.

## Deployment, DNS and R2 delivery

**https://opuslin.uk** uses a tested Cloudflare IPv4 address for ordinary DNS lookups and the primary HTTPS endpoint. Cloudflare flattens the DNS-only apex CNAME so A-only clients resolve the same address. The DNS-only records below are managed outside Wrangler:

```dns
opuslin.uk.     300 IN CNAME m.opuslin.uk.
www.opuslin.uk. 300 IN CNAME m.opuslin.uk.
m.opuslin.uk.   300 IN A     104.21.43.146
opuslin.uk.     300 IN HTTPS 1 m.opuslin.uk. alpn="h2,http/1.1" ipv4hint="104.21.43.146"
opuslin.uk.     300 IN HTTPS 2 opuslin.uk.eo.dnse4.com. alpn="h2,http/1.1"
```

Keep the DNS-only TTL at `300` s (or `600` s once steady) so Chinese ISP recursive resolvers do not re-query overseas authoritative nameservers every minute; lower it temporarily to `60` s only before an IP rotation or rollback. `www.opuslin.uk` shares `m.opuslin.uk`’s IPv4 (and Cloudflare’s wildcard Universal SSL certificate for `*.opuslin.uk`) and redirects permanently (`301`/`308`) to `https://opuslin.uk` via the dedicated `pianora-www-redirect` Worker (`wrangler.www.jsonc`, deployed automatically by `scripts/deploy-accounts.mjs`).

Clients that honor HTTPS service priorities can try EdgeOne via `opuslin.uk.eo.dnse4.com` as a second choice (proxying to `origin.opuslin.uk`). Preserve the `opuslin.uk/*`, `m.opuslin.uk/*`, and `www.opuslin.uk/*` Worker routes and keep all three hosts outside Workers Custom Domains (avoid `origin.opuslin.uk`’s secondary IP `172.67.180.77` unless verified on China Mobile). Verify EdgeOne’s certificate renewal (for example via [delegated DNS validation](https://cloud.tencent.com/document/product/1552/90437)) while the apex CNAME points elsewhere. Visiting **https://m.opuslin.uk** directly opens a separate public entry with isolated browser storage; Clerk and the private library stay on the main site.

- **Rotating the IPv4 address:** test candidates with `curl --resolve opuslin.uk:443:<IP> https://opuslin.uk/` (and repeat for `m.opuslin.uk`), verify TLS, catalogue reads, and playback on affected networks, then update the `A` record and HTTPS `ipv4hint` together.
- **Rolling back to EdgeOne:** verify current EdgeOne addresses with the apex hostname and TLS verification enabled, point the apex CNAME back to `opuslin.uk.eo.dnse4.com` before changing HTTPS records, then restore priority 2 to `.` (or remove both HTTPS records once ordinary DNS converges).

### Asset delivery and caching

| Payload | Served from |
| --- | --- |
| UI bundle, IRs, small runtime files (≤ 25 MiB each) | Workers Static Assets (`dist/`) |
| Compressed model, ORT WASM, and SoundFont chunks | Workers Static Assets under content-addressed `/packs/` and `/performance-packs/` URLs |
| Full ONNX models, ORT WASM, SoundFonts | R2 bucket `pianora-assets`, streamed by `worker/index.ts` with `Range` and edge cache support |

`public/.assetsignore` excludes oversized binaries from the static asset manifest, and `run_worker_first` routes `/soundfonts/*`, `/models/*`, and `/ort/*` through the Worker to keep R2 same-origin. For asset updates, upload to a **new R2 key**, record its R2 ETag in `src/engine/assetSources.json`, and keep previous keys for active sessions. To serve binaries via an R2 custom domain instead, configure a Cache Rule preserving the revision query parameter, set CORS for the app origin, and set `VITE_R2_PUBLIC_ORIGIN` at build time.

```sh
# Deploy Worker + static assets (R2 objects are preserved across redeploys)
npm run deploy

# One-time R2 binary upload (--remote is required in Wrangler 4; limit 300 MiB per file)
npx wrangler r2 object put pianora-assets/soundfonts/abbey_steinway_d.sf3 \
  --file public/soundfonts/abbey_steinway_d.sf3 \
  --content-type application/octet-stream --remote
```

### Continuous deployment secrets

All four Cloudflare write workflows (`.github/workflows/deploy.yml`, `.github/workflows/catalog-objects.yml`, `.github/workflows/retire-classical-midi.yml`, and `.github/workflows/setup-accounts.yml`) run their privileged jobs on `main` inside the GitHub `production` environment (restricted to `main`), while `.github/workflows/production-check.yml` runs outside `environment: production`. Store `CLOUDFLARE_API_TOKEN` exclusively under **Settings → Environments → production** (absent from repository secrets), and configure `CLOUDFLARE_ACCOUNT_ID`, the read-only analytics tokens, and repository variables under **Settings → Secrets and variables → Actions**:

| Secret / Variable | Purpose |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` *(`production` environment secret)* | **Edit Cloudflare Workers** token scoped to zone `opuslin.uk` |
| `CLOUDFLARE_ACCOUNT_ID` *(repository secret)* | Cloudflare account ID owning the Worker, D1, and R2 resources |
| `CLOUDFLARE_ANALYTICS_TOKEN` *(repository secret)* | Read-only Account Analytics token for hourly usage checks |
| `CLOUDFLARE_ZONE_ANALYTICS_TOKEN` *(repository secret)* | Read-only Zone + Analytics token for `opuslin.uk` HTTP checks |
| `PIANORA_D1_ID` *(variable)* | Private library D1 database UUID |
| `PIANORA_APPLIED_SCHEMA` *(variable)* | Applied D1 schema ID + digest from `deploy-accounts.mjs --apply-schema` |
| `CLERK_PUBLISHABLE_KEY` *(variable)* | Production Clerk publishable key (enables account controls) |
| `VITE_R2_PUBLIC_ORIGIN` *(variable, optional)* | Dedicated R2 CDN origin for large binary assets |
| `OPUSLIN_SUPPORT_EMAIL` *(variable, optional)* | Verified public support alias |
| `VITE_POSTHOG_KEY` *(variable, optional)* | PostHog US Cloud project key |

## Accounts and private library setup

The Worker verifies Clerk session JWTs (signature, issuer, expiry, authorized origin) before accessing a user’s records in D1 and `pianora-private-scores` R2. Initial per-account quotas are 512 MiB storage, 50 new saves per UTC day, and 20 active public share links. Guest browsers on the main site receive 3 manual performance starts and 3 transcription starts per UTC day locally.

- **Production Clerk setup:** create a Clerk production instance for `opuslin.uk`, enable email codes, verify Clerk’s DNS records, and set `CLERK_PUBLISHABLE_KEY` and `PIANORA_D1_ID`. With a restricted deploy token, apply D1 schema changes via `PIANORA_D1_ID=<uuid> node scripts/deploy-accounts.mjs --apply-schema` and store the printed digest in `PIANORA_APPLIED_SCHEMA`.
- **Local accounts development:**

```sh
CLERK_PUBLISHABLE_KEY=<dev-publishable-key> node scripts/account-config.mjs --local
npx wrangler d1 migrations apply DB --local -c wrangler.accounts.generated.json
npm run build
npx wrangler dev --local --port 8791 -c wrangler.accounts.generated.json
bash scripts/ci-accounts.sh
```

## Bundled scores, recordings and asset maintenance

Opuslin retains its original `PIANORA_*` environment variables, Cloudflare resource names, browser storage keys, and internal score IDs for backward compatibility with earlier Pianora installations. To update an older git remote, run `git remote set-url origin https://github.com/fjswhl/opuslin.git`.

- **Bundled LilyPond edits:** after modifying a bundled `.ly` score, run `node scripts/prepare-score-playback.mjs`. Run `npm run setup:sheets` when score sources, engraving hooks, layouts, or LilyPond versions change (and commit the resulting `.wide.bin` and `.compact.bin` files under `src/assets/listening/`). Run `npm run setup:listening` to regenerate ignored `.take.bin` defaults before building.
- **Playable keyboard banks:** requires FFmpeg with `libmp3lame`. Run `npm run setup:soundfonts abbey && npm run setup:keyboard` and commit `src/assets/abbey-attacks.bin` and `src/assets/abbey-keys.bin` together.
- **Featured Discover recordings & social sleeves:** run `npm run setup:soundfonts abbey`, `npm run setup:listening`, and `npm run setup:records`, then commit `src/assets/records/full/` and keep `catalog/works/sample-openings.json` in sync with `src/store/featured.ts`. Regenerate Open Graph artwork with `python3 scripts/render-social.py http://127.0.0.1:5173 public/social` against Vite.
- **Source & license links:** the build uses `GITHUB_REPOSITORY` and `GITHUB_SHA` for AGPLv3 corresponding-source links in `/licenses/`. For non-GitHub deployments, set both variables or adapt `scripts/licenses.mjs`.
