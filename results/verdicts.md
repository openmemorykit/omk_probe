# Verdicts du jalon 0 (session du 2026-11-26)

Source des relevés : `2026-11-26T094701Z.log` (171 lignes, toute la session, 0 `failure`, pas de redémarrage). « L28 » renvoie à sa ligne 28. Les deux relevés partiels (`090928Z`, `091339Z`) sont inclus dans celui-ci. Réponses des témoins : `temoins.md`.

Session complémentaire du 2026-11-26 (12:55Z) : relevé `2026-11-26T125756Z.log` (25 lignes, 4 `questionDone`, 0 `failure`, pas de redémarrage). Elle reprend S9 (banc `Date.now`) et ajoute S13b (voix avec `keepInput` à `false`, 249 réactivé). Les résultats sont dans les sections S9 et S13 ci-dessous.

Repères de la session :
- artifact du serveur : `FXServer-master v1.0.0.38435 linux` (ligne `config` du journal de démarrage du serveur, lue au déploiement de la sonde ; elle n'est dans aucun `.log` de ce dossier, qui commencent à `journal on`) ;
- build du jeu : 3258 (S9, L7) ;
- manette Xbox seule : phase D sautée (pas de manette PlayStation) ;
- S3, S4 et S13 ont été jouées deux fois (premier passage : étapes en `timeout` sans appui reçu, d'après la session joueur absent ou pas prêt ; voix muette pour S13). Le verdict s'appuie sur le passage complet, l'autre est cité quand il apporte un fait.

Légende des arêtes : `d0:201` = `IsDisabledControlJust…(0, 201)`, `n0:201` = `IsControlJust…(0, 201)` (ce que le jeu reçoit). Les durées sont en ms depuis le début de l'étape.

---

## S1 : le clavier avec le focus, selon `keepInput`

**Relevé :**
- `s1.keyboard.keepOff` (L28) : la page reçoit `KeyW`, `KeyA`, `KeyS`, `KeyD`, `F1`, `KeyK`, `Enter` (6247 à 11057). Aucune commande liée, aucune arête `d0` pendant la frappe. Arêtes `d0:34`, `d0:32`, `d0:35`, `d0:288` entre 1451 et 2516, sans aucune touche reçue par la page, et `usingKeyboard` à `false` pendant toute l'étape, alors qu'il passe à 1 dès la première touche du clavier dans `keepOn` (L30, 3635) : ce sont des entrées de la manette (stick gauche et un bouton), même motif que dans `s1.pad.firstKey` (L32), pas le clavier.
- `s1.keyboard.keepOn` (L30) : arêtes `d0` de mouvement à chaque lettre, `+omk_probe_radial` sur F1 (6219), `+omk_probe_b_key` sur K (6885). La page reçoit aussi tout.
- `s1.pad.firstKey` (L32) : la première K déclenche `+omk_probe_b_key` (8496), `usingKeyboard` passe à 1 une frame après (8503).
- `s1.pad.switch` (L34) : la 1re K déclenche `+omk_probe_b_key` (4440), puis `keepInputSwitched` et `keepInput` à `false` (4452) ; la 2e K (4623) ne déclenche rien.

**Ligne de la table retenue :** « Elle déclenche, et `switch` l'empêche à partir du 2e appui : la parade de 5.2 est confirmée. » Les attendus de `keepOff` et `keepOn` sont tenus.

**Effet :** 5.2 (parade confirmée, valeurs relevées). Mais S2 rend la parade sans objet si `keepInput` passe à `false` partout : voir S2.

**À trancher par le mainteneur :** non pour S1 seule ; oui par S2.

## S2 : la manette avec le focus

**Relevé :**
- `s2.keepOn` (L134) : les 12 contrôles (188, 187, 189, 190, 201, 202, 203, 204, 205, 206, 199, 0) vus en `d0` et en `d2`, axes 195 et 196 de -1 à 1.
- `s2.keepOff` (L136) : les mêmes 12 contrôles en `d0` et `d2`, axes de -1 à 1, avec `keepInput` à `false`.
- Aucun bouton vu par la page (API Gamepad) dans les deux étapes.
- Dans les deux étapes, les liaisons `PAD_DIGITALBUTTONANY` partent malgré le focus : `+omk_probe_any` sur la croix droite et RB, `+omk_probe_any_right` sur la croix droite, LB et RB (L134 à 21652, 25069, 25724 ; L136 à 6029, 8005, 8344).
- Menu (199) n'ouvre pas la pause.

**Ligne de la table retenue :** « `keepOff` voit tout : `keepInput` reste à `false` partout (5.2, dernier paragraphe de D5). La bascule de modalité ne touche plus `keepInput`, et la parade de S1 devient sans objet. » Aucun contrôle ne manque : la table de 5.3 est confirmée.

**Effet :** 5.2 et D5. Le passage à `false` partout touche la voix en modalité manette (S13, Q6, point 16 de 8.8) : il rouvre D5.

**À trancher par le mainteneur :** oui (politique de `keepInput`).

## S3 : le menu pause pendant le focus

**Relevé (second passage, L50 à L58) :**
- `pauseMenu` reste `false` aux cinq étapes.
- `s3.esc.keepOff` (L50) : Échap reçu par la page seule (4282), aucune arête.
- `s3.esc.keepOn` (L52) : `d0:200` et `d0:322` (3305), Échap reçu par la page.
- `s3.start.group0` (L54), `group02` (L56), `pauseOff` (L58) : `d0:199` seul.
- Aucune arête `n0` ni `n2` de 199, 200 ou 322.

Premier passage (L38 à L46) : quatre étapes en `timeout` sans appui reçu (d'après la session, joueur hors du jeu), `pauseOff` complète, sans pause.

**Ligne de la table retenue :** « Rien ne s'ouvre dès `group0` : l'instance 2 et `SetPauseMenuActive(false)` sont superflus. On les garde en secours, et 5.2 dit lequel suffit. »

**Effet :** 5.2 (menu pause), 5.3 (Start reste `submit`, RT retiré). D35 confirmée.

**À trancher par le mainteneur :** non.

## S4 : le relâchement après une fermeture

**Relevé :**
- Échap, premier passage :
  - `s4.esc.none` (L62) : `timeout`, aucun Échap reçu ;
  - `s4.esc.timed` (L64) : Échap pris par la page, `closed` à 228, garde jusqu'à 537, pas de pause dans l'étape ; la pause est ouverte avant l'étape suivante (L65, attente `pauseMenu`), sans trace dans l'étape (un second appui, focus déjà rendu, est probable) ;
  - `s4.esc.untilRelease` (L68) : `guardEnded` à la frame de `closed` (3693) : le jeu n'a jamais vu l'appui, que la page a pris. Pas de pause. Cette étape vaut donc un `esc.none` : un Échap bref, sans garde effective, n'ouvre pas la pause ;
  - `s4.esc.hold` (L70) : `closed` et `guardEnded` à 2761 ; à 3252 (491 ms plus tard), `n0`, `n2` et `d0` de 200, 322, 202 et 177 pressés ensemble ; relâchés à 4381, `pauseMenu` à 1 à 4403. Vu une seule fois. Cause probable du retard : la répétition du clavier, non vérifiée (la page, qui n'a plus le focus, ne voit pas la suite de l'appui, et sa durée n'est pas lue).
- Échap, second passage (L108 à L114) : `esc.none`, `esc.timed`, `esc.untilRelease` en `timeout` ; `esc.hold` : Échap à 12758, aucune arête ensuite, pas de pause (durée de l'appui non lue ; plus court que 491 ms, probablement).
- B (L74 à L80, L116 à L122) : jamais de pause. Sans garde, le jeu voit le relâchement `n0:202` (L74 à 7521). `back.hold` : garde coupée au plafond (L80, 1781), relâchement `n0:202` vu ensuite (2441), pas de pause.
- Menu (L82 à L88, L124 à L130) : `start.none` ouvre la pause au relâchement (`n2:199` à 2487, `pauseMenu` à 2512 ; idem L124) ; `start.timed` et `start.untilRelease` : pas de pause. Menu maintenu n'est pas mesuré (pas d'étape `start.hold`).

**Ligne de la table retenue :** aucune exactement. La plus proche : « Une pause sur `hold` (relâché après 300 ms) : le plafond de 300 ms de D34 est trop court. » Mais la cause n'est pas le plafond : au clavier, la page prend l'appui, la garde « jusqu'au relâchement » s'arrête à la frame de la fermeture, et le jeu ne voit la touche qu'au premier évènement de répétition du système.

**Effet :** 5.2 (garde au relâchement), D34, `release-guard` (3.2).

**À trancher par le mainteneur :** oui (D34).

## S5 : la caméra sur View

**Relevé (déclencheur `d0:0` partout ; aucun `+omk_probe_radial`) :**
- à pied, `s5.foot.none` (L146) : la vue change à la frame qui suit le relâchement d'un appui court (7136 → 7140, etc.), cycle `pedView` et `contextView` 0 → 1 → 2 → 4 → 0 ; deux appuis longs (883 et 1039 ms) : aucun changement ;
- `s5.foot.block` (L148) : 4 courts et 2 longs, aucun changement ;
- `s5.foot.restore` (L150) : 2 appuis longs, aucun changement, rien à rétablir ;
- voiture, contexte 1, `s5.car.none` (L154) : 1 → 2 → 4 → 0 → 1 au relâchement ; longs sans effet ; `car.block` (L156) : aucun changement ; `car.restore` (L158) : rien à rétablir ;
- moto, contexte 2 (L162) : 0 → 1 → 2 → 4 ; avion, contexte 4 (L166) : 2 → 4 → 0 → 1 → 2 ;
- vue capot réglée, contexte 1 (L170) : 1 → 2 → 4 → 0 → 1 → 2 → 4, aucun mode distinct ;
- appuis courts qui changent la vue : 64 à 161 ms ; appuis sans effet : 288 ms et plus. Le seuil du jeu est entre les deux ;
- `+omk_probe_any_right` parasite en `car.block` et `bike.none` (croix droite touchée).

Témoins (`temoins.md`) : « oui » à l'éclair, à pied (`foot.restore`, L150) et en voiture (`car.restore`, L158). Ces étapes n'ont que des appuis longs (697 à 1017 ms), le contrôle 0 y est bloqué, aucun mode de vue ne change et la sonde n'a rien rétabli. Quelque chose de visible s'est donc produit malgré le blocage, et la cause reste inconnue : la sonde ne lit que `pedView`, `vehicleView` et `contextView`, pas l'image rendue (une caméra d'un autre type n'y apparaîtrait pas). À regarder au point 4 de 8.8. Vue capot réglée : « oui ».

**Ligne de la table retenue :** « La vue change au relâchement : bloquer 0 jusqu'au relâchement suffit. Le rétablissement et `cameraRestored` sont retirés de 5.1 et de 8.8 point 4. Le rejeu de l'appui court reste. » Et : « Les suites de `contextView` sur 4 appuis courts donnent le cycle réel par contexte. »

**Effet :** 5.1 (caméra), 3.2 (`camera-cycle`, `open-gesture`), 8.8 point 4. Cycle réel : 0, 1, 2, 4 à pied, en voiture, à moto, en avion et en vue capot. Le blocage n'est joué qu'à pied et en voiture : ailleurs, il est attendu suffisant (la vue y change aussi au relâchement), sans mesure.

**À trancher par le mainteneur :** non.

## S6 : portée de `IsNuiFocused` et `IsNuiFocusKeepingInput`, `blur`

**Relevé (L4) :**
- lectures de la sonde, fin de phase : `baseline` faux/faux ; `probeFocus` 1/1 ; `peerFocus` 1/1 ; `peerRelease` 1/1 ; `probeRelease` faux/faux ;
- lectures de `omk_probe_b`, dans la même frame que son propre appel : après `SetNuiFocus(true, false)` et `SetNuiFocusKeepInput(false)`, `focused` 1, `keepInput` 1 (1198) ; après avoir rendu le focus, `focused` 1, `keepInput` 1 (1803) ;
- page de la sonde : `blur` à 1209 (début phase 3), `focus` à 1815 (début phase 4), `blur` à 2414.

Lecture :
- `keepInput` : la sonde lit 1 pendant les 600 ms où `omk_probe_b` a posé `false`, et `omk_probe_b` lit 1 alors que son propre réglage est `false` depuis 600 ms (1803). Le réglage est propre à chaque ressource, la lecture rend l'état combiné de toutes.
- `IsNuiFocused` : les lectures de la sonde ne départagent rien, puisqu'elle garde son propre focus des phases 2 à 4. La seule donnée est celle de `omk_probe_b` : `focused` 1 juste après son propre `SetNuiFocus(false, false)` (1803), lue dans la même frame. Elle dit « global » si le réglage s'applique tout de suite, ce que la sonde ne vérifie pas. Probablement global, donc, sans preuve.

**Ligne de la table retenue :** « `IsNuiFocusKeepingInput` est propre à la ressource : la règle de restitution de 5.2 se simplifie (personne d'autre ne peut changer ce que le kit lit). » Précisé : personne d'autre ne change ce que le kit a posé ; la lecture est combinée. `blur` en 3 et `focus` en 4 : attendus tenus. `IsNuiFocused` probablement global (réserve ci-dessus) : la ligne `OtherNuiFocus` de 5.7 reste, avec la réserve écrite ; si la portée était propre à la ressource, la ligne serait morte et la pause par `blur` couvrirait le cas.

**Effet :** 5.2 (restitution simplifiée), 5.7 (`OtherNuiFocus` et pause par `blur` confirmés), 3.2 (`focus-policy`).

**À trancher par le mainteneur :** non (le texte de D5 sur la restitution est noté comme contredit, décision inchangée).

## S7 : ce que rend `GetControlInstructionalButton`

**Relevé (L24) :**
- à t=0 : `radialSigned` et `radialUnsigned` `b_170` (F1), `interact` `t_E`, `pushToTalk` `t_N`, `context` `t_E` ;
- réassignations : G → `t_G` (86915), Flèche haut → `b_194` (94006), clic molette → `b_102` (95774), F1 → `b_170` (119652) ;
- forme signée = forme non signée à chaque relevé ; `dropped` 0.

**Lignes de la table retenues :** « Les valeurs relevées remplissent la table des préfixes et des codes `b_` de 5.1. » ; F1 rend une forme `b_` (comme le cas « une lettre rend une forme `b_` ») : « la page reconnaît la touche par la table, et 5.1 change ». Pas de `>>> 0`. La forme suit la réassignation en cours de session : « relu à chaque ouverture » sert.

**Effet :** 5.1 (libellé de la touche liée, table des codes), 5.4 (touche liée), 8.8 point 3.

**À trancher par le mainteneur :** non.

## S8 : la touche secondaire `~!` à la manette

**Relevé :**
- `s8.view` (L140) : 3 × `d0:0` ; aucun signal de `+omk_probe_radial`, `+omk_probe_any` ou `+omk_probe_any_right` ;
- `s8.right` (L142) : 3 × `d0:51` et `d0:190` ; 3 × `+omk_probe_any` **et** 3 × `+omk_probe_any_right` ; aucun `+omk_probe_interact` ;
- S2 (L134, L136) : `+omk_probe_any` (`SELECT_INDEX`) part aussi sur RB, `+omk_probe_any_right` (`LRIGHT_INDEX`) sur LB et RB.

**Ligne de la table retenue :** aucune exactement. Pour `~!` : « Aucune ne se déclenche », avec une réserve : une liaison déjà enregistrée chez le joueur par un déploiement précédent a pu masquer la valeur par défaut (non vérifié ; à regarder dans les raccourcis de FiveM). Pour `ANY` : les liaisons partent, mais pas sur le bouton nommé (rien sur View, plusieurs boutons pour un indice).

**Effet :** 5.1, 5.8, 2.8 (ligne « Client »), point 24 de 8.8, Q11.

**À trancher par le mainteneur :** oui (liaisons manette).

## S9 : le V8 du script client

**Relevé (L7) :**
- présents : `[].at`, `Object.hasOwn`, `[].findLast`, `Intl.PluralRules`, `setImmediate` ;
- absents : `structuredClone`, `performance.now`, `queueMicrotask` ;
- ordre : `promise`, `setTimeout`, `setImmediate` ;
- banc : horloge `GetGameTimer`, 200 passes, `totalMs` 0, `averageMs` 0, seuil 2 ms ; portée « lignes action, toggle et select », pas le contrat complet de 4.2 ;
- `gameBuild` 3258.

`GetGameTimer` ne change pas pendant un traitement synchrone dans une même frame : un total de 0 ms sur 200 passes ne mesure rien.

**Lignes de la table retenues :** « Les fonctions plus récentes que ES2020 sont présentes : rien ne change (`lib` reste ES2020, choix de prudence). On l'écrit en 2.6. » `setImmediate` présent : le `defer` reste. Le coût de `safeParse` n'est pas établi : aucune ligne.

**Effet :** 2.6 (relevé écrit), 4.6 (`queueMicrotask` absent), 4.4 et D24 (coût mesuré en session complémentaire).

**Session complémentaire (relevé `2026-11-26T125756Z.log`) : conclu.**
- horloge `Date.now`, `clockReading` `moving`, résolution mesurée 1 ms ;
- calibrage : 64 passes par lot (cible 10 ms), 30 lots, 1920 passes, 476 ms au total ;
- coût moyen **0,248 ms** par validation du panneau simplifié (1 000 lignes), p95 **0,266 ms** (p95 des moyennes par lot), seuil 2 ms : environ 8 fois moins **pour ce schéma simplifié** ;
- contrat complet de 4.4 : non mesuré en jeu. Extrapolation de la relecture finale : le même panneau simplifié coûte 0,27 ms sous Node 22, donc le V8 du jeu va à peu près à la vitesse de Node ; le schéma complet coûte 0,73 à 0,79 ms sous Node, soit environ 0,7 ms en jeu et une marge d'environ 2,5 sous le seuil, pas 8. D24 tient ;
- inchangé depuis la première session : `structuredClone`, `performance.now` et `queueMicrotask` absents, ordre `promise`, `setTimeout`, `setImmediate`, `gameBuild` 3258 ;
- portée : schéma simplifié (lignes action, toggle et select), pas le contrat complet de 4.2.

Cette mesure remplace le « non mesurable » du premier passage.

**À trancher par le mainteneur :** non. D24 n'est pas rouvert.

## S10 : une page qui poste vers une autre ressource, le rechargement

**Relevé (L10) :** `peerPingReceived` vrai ; `fetch` de la page de `omk_probe_b` : statut 200, `ok` ; après `location.reload()`, un `ready` à 17 ms (`loads` 2).

**Ligne de la table retenue :** aucune des deux lignes (refus, absence de `ready`) : l'attendu de 3.7 est tenu.

**Effet :** 3.7 et 3.8 confirmés (jeton nécessaire, reprise de D37).

**À trancher par le mainteneur :** non.

## S11 : `GetInvokingResource()` dans un gestionnaire d'évènement réseau

**Relevé (L13) :** depuis `omk_probe_b` : invocateur `omk_probe_b`, `source` `""` ; depuis la sonde : `omk_probe`, `""` ; depuis le serveur : invocateur `null`, `source` 65535.

**Ligne de la table retenue :** « Les deux cas sont distinguables : la garde de `notify` en 3.8 est confirmée. » `source` les distingue aussi.

**Effet :** 3.8 (valeurs relevées).

**À trancher par le mainteneur :** non.

## S12 : un export enregistré à l'exécution, son détournement

**Relevé (L16) :**
- avant l'enregistrement : `Error: No such export probeEcho in resource omk_probe_b` ;
- enregistré à l'exécution : appelable, réponse de `omk_probe_b`, invocateur `omk_probe` ;
- détournement armé par `omk_probe_c` (`hijackArmed` à 301 ms) : `warm` et `cold` répondus par `omk_probe_b`.

**Lignes de la table retenues :** appelable, invocateur juste ; « Il ne marche sur aucun : la phrase de 3.8 est adoucie. » Seul l'ordre « propriétaire d'abord, tierce ensuite » est testé.

**Effet :** 3.8, 4.5.

**À trancher par le mainteneur :** non.

## S13 : la voix pendant le focus

**Relevé (reprise, L100 à L104) :**
- `s13.baseline` (L100) : `d0:249` et `n0:249` (4008), `talking` vrai (4021 à 8090), `+omk_probe_b_voice` sur Alt gauche (9328) ;
- `s13.keyboard` (L102, `keepInput` `false`, 249 non réactivé) : `d0:249` pressé (6355) sans `n0`, la page reçoit N et Alt gauche, `talking` reste faux, pas de `+omk_probe_b_voice` ;
- `s13.pad` (L104, `keepInput` `true`, 249 réactivé) : `usingKeyboard` passe à `false` au toucher de la manette (5346), puis à 1 à l'appui de N (6982) ; `n0:249`, `talking` vrai (6999 à 9722) ; `+omk_probe_b_voice` sur Alt gauche (10107), reçu aussi par la page ; un `Space` parasite vu par la page (6989).

Premier passage (L92 à L96) : rien reçu, `talking` faux partout.

**Lignes de la table retenues :** « `pad` : `usingKeyboard` bascule pendant N. […] 5.6 doit dire que la bascule de modalité est ignorée tant que 249 est tenu (`IsDisabledControlPressed(0, 249)`). » `keyboard` : la limite de Q6 est confirmée. `pad` : voix transmise.

Fait hors table : avec `keepInput` à `false`, le jeu voit quand même `d0:249`. Réactiver 249 en modalité clavier-souris pourrait donc transmettre la voix du jeu ; mesuré ensuite en S13b (voir plus bas).

**Effet :** 5.6 (bascule ignorée pendant 249), 5.2 (voix, valeurs relevées).

### S13b : voix avec `keepInput` à `false` et 249 réactivé (session complémentaire)

**Relevé :**
- `s13b.keyboard` (passages 1 et 2) : `d0:249` et `n0:249` (la touche arrive au jeu) ; la page reçoit N et Alt gauche ; `talking` faux ; aucun `+omk_probe_b_voice` ;
- `s13b.pad` : `+omk_probe_any` et `+omk_probe_any_right` déclenchés sous le focus (toucher de la croix droite) ;
  - passage 1 (ligne 6 du relevé) : `usingKeyboard` passe à `false` (4799) et y reste ; la page reçoit `KeyN` (10809), mais **aucune arête `d0:249` ni `n0:249`** : N a été pressé et le jeu ne l'a pas vu ;
  - passage 2 (ligne 23 du relevé) : `usingKeyboard` revient à 1 (4038) **avant** l'appui sur N, puis `d0:249` et `n0:249` (4680), N et Alt gauche à la page, `talking` faux, aucun `+omk_probe_b_voice`. Le `-omk_probe_b_voice` et le `keyup AltLeft` du début de ce passage viennent d'Alt tenu à cheval sur deux étapes, pas d'une fuite ;
  - dans les deux passages, le seul 249 relevé vient de la touche N du clavier : aucune arête 249 venue d'un bouton de la manette ;
- référence rejouée dans la même suite : `s13.baseline` (sans focus) : `d0:249`, `n0:249`, `+omk_probe_b_voice` sur Alt gauche, mais **`talking` faux** ; `s13.keyboard` (249 non réactivé) : `d0:249` seul, pas de `n0:249` ; `s13.pad` (`keepInput` `true`) : `n0:249`, `+omk_probe_b_voice`, `talking` faux.

**Verdict partiel :**
- **249 réactivé passe au jeu avec `keepInput` à `false` en modalité clavier seulement** : `n0:249` est présent en `s13b.keyboard` (2 passages sur 2) et absent en `s13.keyboard` sans réactivation. En `s13b.pad`, il n'est présent que lorsque `usingKeyboard` était revenu à 1 avant l'appui (passage 2), donc quand le clavier était la dernière entrée et venait de N. Au passage 1, `usingKeyboard` est resté à `false` et N, reçu par la page, n'a produit aucune arête : **en modalité manette, le 249 n'atteint pas le jeu**. Aucun bouton de la manette n'a produit de 249 ;
- **Alt gauche ne fuit pas** vers la commande liée avec `keepInput` à `false` ;
- **les liaisons manette `ANY` partent encore sous le focus** (déjà vu en S2) ;
- **la transmission de la voix n'est pas jugeable** : `talking` reste faux partout, même sans focus (`s13.baseline`), alors qu'il était vrai à la première session. Le chat vocal ou le micro est inactif sur cette connexion.

**Écart ouvert :** le mainteneur a choisi de ne pas refaire l'essai. À vérifier plus tard avec le chat vocal actif : `omk_probe run s13,s13b <id>` (environ 1 min 20). L'essai rejoué doit séparer deux gestes en `s13b.pad` : « N au clavier alors que la modalité est restée manette » (`usingKeyboard` à `false` au moment de l'appui) et « bouton de voix de la manette ». Le cas du repli de 5.2 (« 249 réactivé en modalité manette seulement ») n'a pas encore de relevé favorable.

**Effet :** 5.2 (« Voix »), Q6 et point 16 de 8.8 restent selon l'essai : les deux cas de 5.2 sont encore ouverts.

**À trancher par le mainteneur :** oui, avec S2 (la voix dépend de la politique de `keepInput`), une fois l'essai refait avec le chat vocal actif.

## S14 : un export Lua qui cède la main, appelé depuis JS

**Relevé (L19) :** `probe_wait` et `probe_await` rendent tout de suite (0 ms) une valeur de type `object` : une promesse, réglée ensuite avec `after-wait` et `resolved` (moins d'1 s) ; `probe_thread` rend `thread-started` (type `string`) tout de suite ; 1 s après, les trois suites ont tourné (`wait`, `await`, `thread` vrais).

`returnedAfterMs` est la durée de l'appel synchrone, avant le règlement de la promesse : le 0 ms ne veut pas dire que `Citizen.Wait(200)` a duré 0 ms.

**Ligne de la table retenue :** « dans tous les cas, la règle de 4.6 […] est confirmée. Le résultat précis remplace en 4.7 la phrase « probablement », avec la valeur relevée. »

**Effet :** 4.7, 4.6.

**À trancher par le mainteneur :** non.

---

## À trancher par le mainteneur

1. Politique de `keepInput` (S2, avec S1, S6 et S13) : D5 rouverte.
2. Garde au relâchement (S4) : D34 rouverte.
3. Liaisons manette de View et de la croix droite (S8) : 5.1, 5.8, point 24 de 8.8.
4. Mesure de `safeParse` dans le V8 du jeu (S9) : conclue en session complémentaire (0,248 ms en moyenne, p95 0,266 ms, seuil 2 ms), D24 tient.

Les voies de chacun sont dans la spec, 8.7, « Résultats du jalon 0 ».
