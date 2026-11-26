#!/bin/sh
set -eu
line="$*"
case "$line" in '' | *[!a-z0-9_\ ]*) echo "Commande refusée : minuscules, chiffres, _ et espaces seulement." >&2; exit 1 ;; esac
wait_s="${OMK_CONSOLE_WAIT_S:-3}"
case "$wait_s" in '' | *[!0-9]* | ????*) echo "OMK_CONSOLE_WAIT_S : un nombre de secondes." >&2; exit 1 ;; esac
host="${OMK_DEVSERVER_HOST:?OMK_DEVSERVER_HOST manquant : hôte ssh du serveur de dev}"

ssh -o BatchMode=yes -o ConnectTimeout=10 "$host" "sh -s $wait_s $line" <<'REMOTE'
wait_s="$1"
shift
container=$(docker ps -q --filter label=com.docker.compose.project=fivem-dev --filter label=com.docker.compose.service=fxserver)
case "$container" in '' | *[!0-9a-f]*) echo "conteneur fxserver introuvable ou pas unique : arrêt." >&2; exit 1 ;; esac
since=$(date -u +%Y-%m-%dT%H:%M:%SZ)
{
  sleep 1
  printf '%s\r' "$*"
  sleep 1
  printf '\020\021'
} | timeout 15 script -qfc "docker attach --sig-proxy=false $container" /dev/null >/dev/null 2>&1
sleep "$wait_s"
docker logs --since "$since" "$container" 2>&1 | tr -d '\r' | tail -n 80
REMOTE
