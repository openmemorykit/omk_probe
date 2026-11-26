#!/bin/sh
# Offline tests of console.sh, read-reports.sh and export-build.sh: a fake ssh stands in for the
# dev server, so nothing leaves the machine. Usage: sh tools/test-tools.sh
set -u
tools="$(cd "$(dirname "$0")" && pwd)"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
failures=0

pass() { echo "ok   $1"; }
fail() { echo "FAIL $1" >&2; failures=$((failures + 1)); }

# A copy of the tools in a scratch probe folder: read-reports.sh writes results/ next to tools/.
probe="$work/probe"
mkdir -p "$probe/tools" "$work/bin"
cp "$tools/console.sh" "$tools/read-reports.sh" "$tools/export-build.sh" "$probe/tools/"

# Fake ssh: logs its arguments and stdin, answers the three remote commands of read-reports.sh.
cat > "$work/bin/ssh" <<'FAKE'
#!/bin/sh
log="$FAKE_SSH_LOG"
echo "call" >> "$log"
for arg in "$@"; do printf 'arg %s\n' "$arg" >> "$log"; done
last=""
for arg in "$@"; do last="$arg"; done
case "$last" in
  'docker ps -q '*) echo 0123abcd ;;
  'docker logs '*)
    [ "${FAKE_SSH_LOGS_FAIL:-}" = 1 ] && { echo 'Error: No such container' >&2; exit 1; }
    printf '[omk_probe] joueur 1 s9 questionDone\r\nautre ligne\r\n'
    if [ -n "${FAKE_SSH_LOGS_SLEEP:-}" ]; then sleep "$FAKE_SSH_LOGS_SLEEP"; fi
    ;;
  'docker inspect '*) echo "$FAKE_STARTED" ;;
  *) cat >> "$log" ;;
esac
FAKE
chmod +x "$work/bin/ssh"
export PATH="$work/bin:$PATH" FAKE_SSH_LOG="$work/ssh.log" FAKE_STARTED=2026-11-26T18:00:00.123456789Z
reset_log() { : > "$FAKE_SSH_LOG"; }
ssh_calls() { grep -c '^call$' "$FAKE_SSH_LOG"; }

# expect <name> <code> <command...>: runs the command, checks its exit code.
expect() {
  name="$1"; code="$2"; shift 2
  "$@" > "$work/out" 2>&1
  got=$?
  if [ "$got" = "$code" ]; then pass "$name"; else fail "$name (code $got, attendu $code) : $(cat "$work/out")"; fi
}

newline_since=$(printf '2026-11-26T19:00:00Z\ntouch /tmp/pwned;')
newline_started=$(printf '2026-11-26T18:00:00Z\nx')

# read-reports.sh: the whole string is validated, a newline never reaches ssh.
export OMK_DEVSERVER_HOST=devserver
for bad in "$newline_since" '2026-11-26T19:00:00Z;id' '2026-11-26T19:00:00Z ' ' 2026-11-26T19:00:00Z' '2026-11-26 19:00:00Z'; do
  reset_log
  expect "read-reports refuse <depuis> $(printf '%s' "$bad" | tr '\n' '|')" 1 sh "$probe/tools/read-reports.sh" "$bad" 2026-11-26T18:00:00Z
  [ "$(ssh_calls)" = 0 ] || fail "read-reports a appelé ssh avec <depuis> refusé"
done
for bad in "$newline_started" '2026-11-26T18:00:00Z;id' 'hier'; do
  reset_log
  expect "read-reports refuse <démarré> $(printf '%s' "$bad" | tr '\n' '|')" 1 sh "$probe/tools/read-reports.sh" 2026-11-26T19:00:00Z "$bad"
  [ "$(ssh_calls)" = 0 ] || fail "read-reports a appelé ssh avec <démarré> refusé"
done

reset_log
expect 'read-reports sans redémarrage' 0 sh "$probe/tools/read-reports.sh" 2026-11-26T19:00:00Z "$FAKE_STARTED"
grep -qx 'arg docker logs --since 2026-11-26T19:00:00Z 0123abcd 2>&1' "$FAKE_SSH_LOG" && pass 'read-reports commande distante exacte' || fail 'read-reports commande distante exacte'
report=$(ls "$probe/results/"*.log 2>/dev/null | head -n 1)
[ -n "$report" ] && [ "$(cat "$report")" = '[omk_probe] joueur 1 s9 questionDone' ] && pass 'read-reports garde les lignes [omk_probe]' || fail 'read-reports garde les lignes [omk_probe]'
expect 'read-reports redémarrage détecté' 3 sh "$probe/tools/read-reports.sh" 2026-11-26T19:00:00Z 2026-11-26T17:00:00Z
expect 'read-reports échoue si docker logs échoue' 1 env FAKE_SSH_LOGS_FAIL=1 sh "$probe/tools/read-reports.sh" 2026-11-26T19:00:00Z "$FAKE_STARTED"

# read-reports.sh: the raw server log never stays in the temporary folder, even after SIGTERM or SIGHUP.
# (SIGINT cannot be tested here: a background job of a non-interactive shell ignores it.)
for signal in TERM HUP; do
  mkdir -p "$work/tmp-$signal"
  env TMPDIR="$work/tmp-$signal" FAKE_SSH_LOGS_SLEEP=1 sh "$probe/tools/read-reports.sh" 2026-11-26T19:00:00Z "$FAKE_STARTED" > /dev/null 2>&1 &
  pid=$!
  for _ in 1 2 3 4 5 6 7 8 9 10; do [ -n "$(ls "$work/tmp-$signal")" ] && break; sleep 0.1; done
  kill "-$signal" "$pid" 2>/dev/null
  wait "$pid" 2>/dev/null
  left=$(ls "$work/tmp-$signal")
  [ -z "$left" ] && pass "read-reports nettoie le journal brut après SIG$signal" || fail "read-reports laisse le journal brut après SIG$signal : $left"
done

# console.sh: characters and verbs are both filtered, nothing refused reaches ssh.
for bad in 'omk_probe; reboot' 'omk_probe run s13b.s9 1' quit 'stop dev_whitelist' 'restart omk_probe_x' 'ensure omk_probe omk_probe_b' '   ' "$(printf 'omk_probe\nquit')" 'refresh now'; do
  reset_log
  expect "console refuse '$(printf '%s' "$bad" | tr '\n' '|')'" 1 sh "$probe/tools/console.sh" "$bad"
  [ "$(ssh_calls)" = 0 ] || fail "console a appelé ssh pour '$bad'"
done
for good in 'omk_probe debug' 'omk_probe s9 1' 'omk_probe run s13b,s9 1' 'stop omk_probe_b' 'restart omk_probe' 'ensure omk_probe_c' refresh; do
  reset_log
  expect "console accepte '$good'" 0 env OMK_CONSOLE_WAIT_S=0 sh "$probe/tools/console.sh" $good
  grep -q -- '--detach-keys=ctrl-p,ctrl-q' "$FAKE_SSH_LOG" || fail "console sans --detach-keys pour '$good'"
done

# export-build.sh: a relative target is read from the caller's folder.
for built in omk_probe/dist/client.js omk_probe/dist/server.js omk_probe/web/page.js omk_probe_b/dist/client.js omk_probe_b/web/page.js omk_probe_c/fxmanifest.lua; do
  mkdir -p "$probe/$(dirname "$built")" && : > "$probe/$built"
done
mkdir -p "$work/caller/build-repo"
git init -q "$work/caller/build-repo" 2>/dev/null || true  # export-build.sh ends on git status; the copy is what counts here
: > "$work/caller/build-repo/.gitlab-ci.yml"
(cd "$work/caller" && sh "$probe/tools/export-build.sh" build-repo > "$work/out" 2>&1)
[ -f "$work/caller/build-repo/omk_probe/dist/server.js" ] && [ -f "$work/caller/build-repo/omk_probe_c/fxmanifest.lua" ] && pass 'export-build chemin relatif' || fail "export-build chemin relatif : $(cat "$work/out")"

# export-build.sh: CDPATH never sends the copy to another folder of the same name.
rm -rf "$work/caller/build-repo/omk_probe"
mkdir -p "$work/decoy/build-repo"
: > "$work/decoy/build-repo/.gitlab-ci.yml"
(cd "$work/caller" && CDPATH="$work/decoy" sh "$probe/tools/export-build.sh" build-repo > "$work/out" 2>&1)
[ -f "$work/caller/build-repo/omk_probe/dist/server.js" ] && [ ! -e "$work/decoy/build-repo/omk_probe" ] && pass 'export-build ignore CDPATH' || fail "export-build ignore CDPATH : $(cat "$work/out")"
rm -rf "$work/caller/build-repo/omk_probe"
mkdir -p "$work/decoy/tools"
(cd "$probe" && CDPATH="$work/decoy" sh tools/export-build.sh "$work/caller/build-repo" > "$work/out" 2>&1)
[ -f "$work/caller/build-repo/omk_probe/dist/server.js" ] && pass 'export-build lancé par chemin relatif ignore CDPATH' || fail "export-build lancé par chemin relatif ignore CDPATH : $(cat "$work/out")"

if [ "$failures" -gt 0 ]; then
  echo "$failures échec(s)." >&2
  exit 1
fi
echo 'Outils : tous les tests passent.'
