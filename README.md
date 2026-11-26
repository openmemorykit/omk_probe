# OMK probe

Disposable FiveM resource used at milestone 0 of OMK, the open source FiveM suite written in TypeScript. It measured how the game and the runtime behave (NUI focus and input, controls, camera, pause menu, exports, V8 of the client script) so the suite could be specified on measured facts.

## Status

Milestone 0 is done. This repository is archived after the in-game checks of milestone 5. It is not a product and nothing here is meant to be reused as a library.

## What it measured

- `results/verdicts.md`: the verdict of each question (S1 to S14), the line of the log it rests on, and its effect on the specification.
- `results/temoins.md`: the answers of the player who sat in front of the screen.
- `results/*.log`: the raw reports of the sessions (`[omk_probe]` lines of the server console).

These files are written in French.

## Layout

- `src/`: the probe, in TypeScript (`shared`, `questions`, `client`, `server`, `page`, `peer`)
- `test/`: unit tests of the pure layers
- `omk_probe/`, `omk_probe_b/`, `omk_probe_c/`: the three FiveM resources (manifests, Lua, pages); the bundles `dist/` and `web/page.js` are built, not committed
- `tools/`: build, offline tests of the scripts, and scripts that talk to a dev server (`console.sh`, `read-reports.sh`, `export-build.sh`, `check-lua.sh`)
- `results/`: reports and verdicts of the sessions

## Commands

Node and npm are not required on the host. Run everything in Docker:

```sh
docker run --rm --user $(id -u):$(id -g) -e HOME=/tmp -v "$PWD":/w -w /w node:22-alpine sh -c 'npx -y npm@11.21.3 ci && npm run check'
```

`npm run check` runs lint, typecheck, tests, the offline tests of `tools/` and the build. The scripts `console.sh`, `read-reports.sh` and `export-build.sh` need a dev server (`OMK_DEVSERVER_HOST`); only their offline tests run in `check`.

## Dependencies on other OMK repositories

None.

## License

MIT, see `LICENSE`. Third-party notices: `THIRD_PARTY.md`.

---

# Sonde OMK (français)

Ressource FiveM jetable du jalon 0 d'OMK, la suite FiveM open source écrite en TypeScript. Elle a mesuré le comportement du jeu et de l'exécution (focus et entrées NUI, contrôles, caméra, menu pause, exports, V8 du script client) pour que la suite soit spécifiée sur des faits mesurés.

## État

Le jalon 0 est terminé. Ce dépôt est archivé après les vérifications en jeu du jalon 5. Ce n'est pas un produit et rien ici n'est prévu pour être réutilisé comme bibliothèque.

## Ce qu'elle a mesuré

- `results/verdicts.md` : le verdict de chaque question (S1 à S14), la ligne du relevé sur laquelle il repose et son effet sur la spécification.
- `results/temoins.md` : les réponses du joueur placé devant l'écran.
- `results/*.log` : les relevés bruts des sessions (lignes `[omk_probe]` de la console du serveur).

## Arborescence

- `src/` : la sonde, en TypeScript (`shared`, `questions`, `client`, `server`, `page`, `peer`)
- `test/` : tests unitaires des couches pures
- `omk_probe/`, `omk_probe_b/`, `omk_probe_c/` : les trois ressources FiveM (manifestes, Lua, pages) ; les bundles `dist/` et `web/page.js` sont construits, pas commités
- `tools/` : construction, tests hors ligne des scripts, et scripts qui parlent à un serveur de dev (`console.sh`, `read-reports.sh`, `export-build.sh`, `check-lua.sh`)
- `results/` : relevés et verdicts des sessions

## Commandes

Node et npm ne sont pas nécessaires sur la machine hôte. Tout se lance dans Docker :

```sh
docker run --rm --user $(id -u):$(id -g) -e HOME=/tmp -v "$PWD":/w -w /w node:22-alpine sh -c 'npx -y npm@11.21.3 ci && npm run check'
```

`npm run check` enchaîne lint, vérification des types, tests, tests hors ligne de `tools/` et construction. Les scripts `console.sh`, `read-reports.sh` et `export-build.sh` demandent un serveur de dev (`OMK_DEVSERVER_HOST`) ; seuls leurs tests hors ligne tournent dans `check`.

## Dépendances vers les autres dépôts OMK

Aucune.

## Licence

MIT, voir `LICENSE`. Mentions des logiciels tiers : `THIRD_PARTY.md`.
