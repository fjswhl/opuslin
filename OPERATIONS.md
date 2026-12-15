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

The [production workflow](.github/workflows/production-check.yml) checks public availability and UTC-day Cloudflare usage every hour. It uses `CLOUDFLARE_ANALYTICS_TOKEN` if configured and falls back to the deployment credential. The dedicated token needs account analytics read access. A failed run flags an unavailable endpoint, missing access or a threshold in [the check](scripts/production-check.mjs).

[HTTP monitoring](scripts/production-http.mjs) uses a separate `CLOUDFLARE_ZONE_ANALYTICS_TOKEN` repository secret scoped to Zone Read and Analytics Read for opuslin.uk. The check fails if the token is missing, expired or unable to read the zone. Keep this token in Actions secrets. A publishable Clerk key is public by design. Keep private keys, API tokens and private destination addresses out of build variables and artifacts. For an on-demand check with the same permissions, run `node scripts/production-http.mjs` with `CLOUDFLARE_API_TOKEN` provided by a secret manager.

The HTTP check flags 100 or more visitor responses with status 429 or 10 or more with status 5xx in the last two hours. Hourly checks overlap to allow for delayed runs. The query filters by `requestSource: "eyeball"` to exclude [internal cache lookups](https://developers.cloudflare.com/workers/observability/errors/#504-responses-from-cache-api-lookups). Review traffic across the main and backup sites before adjusting limits. Check verification email volumes in Clerk separately.

Subscribe maintainers to Actions failures and confirm notification delivery. Aggregated metrics can lag. Configure separate [billing alerts](https://developers.cloudflare.com/billing/manage/budget-alerts/) with the account owner’s approved budget and recipients. Usage thresholds do not cap spending.

## Release and recovery

Workflows that use production credentials run those jobs only on `main`. Pull request checks use local fixtures and read-only repository access. Before merging workflow changes, review every script that receives credentials and verify action commit hashes against the publisher's repository. Keep the version comments in sync with those hashes. Review write access separately because a contributor who can change workflow definitions can also change their branch checks.

- Run `npm ci`, `npm run setup:runtime`, `npm run typecheck` and `npm run build`. With Chromium and Playwright installed run `bash scripts/ci-accounts.sh`. The local suite restores a synthetic score and MIDI into new D1 and R2 stores and checks the row and file hashes. The separate UI fixture lives only in the temporary test directory. The authentication regression uses synthetic sessions. Test email sign-in with an authorized test mailbox separately.
- Confirm the target account, [D1 recovery bookmarks](https://developers.cloudflare.com/d1/reference/time-travel/) for both databases, prior Worker version and release-specific assets before deployment. Preserve independently recoverable object copies according to the data retention policy. Database bookmarks alone cannot recover deleted R2 objects.
- For an incident set `PAUSE_WRITES` or `PAUSE_SHARING` to `1` in GitHub repository variables and rerun deployment on the current release. The first pauses cloud saves and new shares. The second also suspends link access. Existing owners retain deletion and revocation controls. Remove the flag and redeploy after recovery.
- If the release itself is broken, check binding and schema compatibility before using [Worker rollback](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/). Keep the additive schema. Older binaries do not enforce closure requests or the new quotas. Freeze affected routes upstream if reverting to a version without those checks. Reconcile object versions and owner permissions before restoring access. Never replay a previously revoked share.
- After a release, run `node scripts/production-check.mjs --site-only` and the browser checks `python3 scripts/verify-release.py https://opuslin.uk artifacts/release-live`, `python3 scripts/verify-opuslin.py https://opuslin.uk artifacts/playback-live` and `python3 scripts/verify-licenses.py https://opuslin.uk artifacts/licenses-live --revision "$(git rev-parse HEAD)"`. Verify the new version with a fresh browser and an upgraded installation.
