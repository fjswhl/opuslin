#!/usr/bin/env bash
# Test a real local Worker/D1/R2 with short-lived, independently signed session fixtures.
set -eu
umask 077
test_dir=$(mktemp -d)
config="./wrangler.accounts-test.$$.json"
export PIANORA_TEST_CONFIG="$config"
bg_pids=()
cleanup() {
  local exit_code=$?
  for pid in "${bg_pids[@]:-}"; do
    [ -n "$pid" ] || continue
    kill "$pid" 2>/dev/null || true
    wait "$pid" 2>/dev/null || true
  done
  if [ -n "${server:-}" ]; then
    kill "$server" 2>/dev/null || true
    wait "$server" 2>/dev/null || true
  fi
  if [ -d "${test_dir:-}" ]; then
    local preserved=0
    local log_name
    for log_name in catalog-import.log worker.log; do
      if [ -f "$test_dir/$log_name" ]; then
        if [ "$preserved" -eq 0 ]; then
          mkdir -p test-results || true
          preserved=1
        fi
        cp "$test_dir/$log_name" "test-results/$log_name" || true
        if [ "$exit_code" -ne 0 ]; then
          {
            printf '=== %s (tail) ===\n' "$log_name"
            tail -n 100 "$test_dir/$log_name"
          } >&2 || true
        fi
      fi
    done
    rm -rf "$test_dir" || true
  fi
  rm -f "${config:-}" || true
}
trap cleanup EXIT
export PIANORA_TEST_DIR="$test_dir"
export CLERK_PUBLISHABLE_KEY=pk_test_Y2xlcmsucGlhbm9yYS50ZXN0JA

# Compile the throwaway Clerk-stubbed frontend in parallel with D1 setup and early API tests. Never deploy this directory.
node --input-type=module <<'JS' &
import { build } from 'vite';
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
const dir = process.env.PIANORA_TEST_DIR;
const stub = join(dir,'account-test.mjs');
writeFileSync(stub,`export const ClerkProvider = props=>props.children;
  export const ClerkFailed = ()=>null, SignIn=()=>'Sign-in fixture';
  const auth={isLoaded:true,userId:window.fixtureToken?'user_owner':null,getToken:async()=>window.fixtureToken};
  export const useAuth = ()=>auth, useClerk=()=>({}), useUser=()=>({user:{fullName:'Test listener'}});`);
await build({logLevel:'error',resolve:{alias:{'@clerk/react':stub}},build:{outDir:join(dir,'frontend'),copyPublicDir:false,reportCompressedSize:false}});
JS
stub_pid=$!
bg_pids+=("$stub_pid")

node scripts/account-config.mjs --local
node --input-type=module <<'JS'
import { writeFileSync, readFileSync } from 'node:fs';
import { generateKeyPair, exportSPKI, SignJWT } from 'jose';
const {privateKey,publicKey} = await generateKeyPair('RS256', {extractable:true});
const configPath = process.env.PIANORA_TEST_CONFIG;
const config = JSON.parse(readFileSync(configPath));
config.vars.CLERK_JWT_KEY = await exportSPKI(publicKey);
writeFileSync(configPath,JSON.stringify(config));
const tokens = {};
for (const name of ['owner','other','quota','expired','foreign','pending','wrongIssuer']) {
  tokens[name] = await new SignJWT({sid:'sess_local', azp:name === 'foreign' ? 'https://other.test' : 'http://127.0.0.1:8791', sts:name === 'pending' ? 'pending' : 'active'})
    .setProtectedHeader({alg:'RS256'}).setSubject(['other','quota'].includes(name) ? 'user_'+name : 'user_owner')
    .setIssuer(name === 'wrongIssuer' ? 'https://other.test' : 'https://clerk.pianora.test')
    .setIssuedAt().setExpirationTime(name === 'expired' ? '-2m' : '5m').sign(privateKey);
}
writeFileSync(process.env.PIANORA_TEST_DIR+'/sessions.json',JSON.stringify(tokens));
JS
tool=node_modules/.bin/wrangler
"$tool" d1 migrations apply DB --local --persist-to "$test_dir/state" -c "$config"
"$tool" d1 migrations apply CATALOG --local --persist-to "$test_dir/state" -c "$config"
node scripts/import-catalog.mjs --local --persist-to "$test_dir/state" --sql-out "$test_dir/catalog.sql"
"$tool" d1 execute CATALOG --local --persist-to "$test_dir/state" --file "$test_dir/catalog.sql" -c "$config" >"$test_dir/catalog-import.log" 2>&1
"$tool" dev --local -c "$config" --port 8791 --persist-to "$test_dir/state" >"$test_dir/worker.log" 2>&1 &
server=$!
worker_ready=0
for _ in $(seq 1 300); do
  if curl -fsS http://127.0.0.1:8791/api/account/options 2>/dev/null | grep -q "$CLERK_PUBLISHABLE_KEY"; then
    worker_ready=1
    break
  fi
  if ! kill -0 "$server" 2>/dev/null; then
    wait "$server" && server_status=0 || server_status=$?
    server=""
    printf 'ERROR: Local Worker (wrangler dev) exited before becoming ready (exit code %s).\n' "$server_status" >&2
    exit 1
  fi
  sleep 0.2
done
if [ "$worker_ready" -ne 1 ]; then
  printf 'ERROR: Timed out after 60s waiting for local Worker at http://127.0.0.1:8791/api/account/options.\n' >&2
  exit 1
fi
mkdir -p artifacts/release

# Run independent read-only verifications concurrently with the DB account & recovery chain.
node scripts/verify-static-delivery.mjs http://127.0.0.1:8791 artifacts/static-delivery.json &
pid_static=$!
python3 scripts/verify-release.py http://127.0.0.1:8791 artifacts/release &
pid_release=$!
PIANORA_BROWSER="${PIANORA_BROWSER:-chromium}" python3 scripts/verify-catalog.py http://127.0.0.1:8791 --output artifacts/catalog.json &
pid_catalog=$!
PIANORA_BROWSER="${PIANORA_BROWSER:-chromium}" python3 scripts/verify-collections.py http://127.0.0.1:8791 --minimum 35 --output artifacts/catalog-collections.json &
pid_collections=$!
bg_pids+=("$pid_static" "$pid_release" "$pid_catalog" "$pid_collections")

python3 scripts/verify-accounts.py
python3 scripts/drill-library.py
# Only this throwaway database receives quota fixtures. No personal files are used.
"$tool" d1 execute DB --local -c "$config" --persist-to "$test_dir/state" --command "
INSERT INTO saved_scores(id,user_id,title,filename,has_performance,created_at,ready,stored_bytes)
VALUES(printf('%064x',1),'user_quota','Placeholder','',1,unixepoch()*1000,1,536870903);
UPDATE library_saves SET saves=49 WHERE owner='user_quota';" >/dev/null

wait "$stub_pid"
python3 scripts/verify-library-controls.py
if [ -n "${PIANORA_NOTATION_DEV_URL:-}" ]; then python3 scripts/verify-saved-notation.py; fi

wait "$pid_static"
wait "$pid_release"
wait "$pid_catalog"
wait "$pid_collections"
