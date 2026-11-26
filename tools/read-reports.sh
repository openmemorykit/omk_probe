#!/bin/sh
set -eu
unset CDPATH  # every cd below must go where it says
cd "$(dirname "$0")/.."
host="${OMK_DEVSERVER_HOST:?OMK_DEVSERVER_HOST manquant : hôte ssh du serveur de dev}"
since="${1:?usage : read-reports.sh <depuis> <démarré>}"
started="${2:?usage : read-reports.sh <depuis> <démarré>}"
# Each case matches the whole string, newlines included: nothing else reaches the ssh command.
case "$since" in
  [0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9]Z) ;;
  *) echo "Date refusée : format 2026-11-26T19:00:00Z." >&2; exit 1 ;;
esac
case "$started" in
  *[!0-9TZ:.-]*) echo "Heure de démarrage refusée : celle notée au step 7 de la tâche 13." >&2; exit 1 ;;
  [0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9]*Z) ;;
  *) echo "Heure de démarrage refusée : celle notée au step 7 de la tâche 13." >&2; exit 1 ;;
esac

mkdir -p results
out="results/$(date -u +%Y-%m-%dT%H%M%S)Z.log"
logs=$(mktemp)
trap 'rm -f "$logs"' EXIT
# dash skips the EXIT trap on a signal: exit explicitly so the raw log (chat, connections) never stays.
trap 'exit 130' INT
trap 'exit 143' TERM
trap 'exit 129' HUP
container=$(ssh -o BatchMode=yes -o ConnectTimeout=10 "$host" "docker ps -q --filter label=com.docker.compose.project=fivem-dev --filter label=com.docker.compose.service=fxserver")
case "$container" in '' | *[!0-9a-f]*) echo "conteneur fxserver introuvable ou pas unique : arrêt." >&2; exit 1 ;; esac
ssh -o BatchMode=yes -o ConnectTimeout=10 "$host" "docker logs --since $since $container 2>&1" > "$logs" || { echo "Lecture du journal impossible : $(tail -n 1 "$logs")" >&2; exit 1; }
tr -d '\r' < "$logs" | grep -F '[omk_probe]' > "$out" || true
now=$(ssh -o BatchMode=yes -o ConnectTimeout=10 "$host" "docker inspect -f '{{.State.StartedAt}}' $container")
echo "$(wc -l < "$out") lignes dans $out"
if [ "$now" != "$started" ]; then
  echo "Le serveur a redémarré pendant la session (démarré à $now, au lieu de $started) : rejouer les étapes coupées." >&2
  exit 3
fi
echo "Pas de redémarrage du serveur depuis $started."
