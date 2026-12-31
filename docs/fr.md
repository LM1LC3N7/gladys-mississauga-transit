# Mississauga Transit (MiWay)

Les **prochains passages des bus MiWay** en temps réel et l’**état des lignes
MiWay Express** près de chez vous, dans Gladys.

Intégration non officielle : elle n’est ni affiliée à MiWay ni à la Ville de
Mississauga, ni approuvée par elles. Elle n’affiche aucun logo MiWay ni de la
Ville : les conditions d’utilisation de la Ville de Mississauga les
interdisent sans son accord écrit.

Elle a été essayée sur les vrais flux MiWay, jamais testée dans une vraie
maison : dites-nous sur le forum Gladys comment elle se comporte chez vous.

## Démarrer en 3 étapes

Aucune connaissance technique ni aucun compte : il n’y a **rien à créer,
aucune clé**.

1. **Vérifiez l’adresse de votre maison dans Gladys** : _Paramètres →
   Maisons_. La maison doit avoir une position sur la carte. L’intégration
   s’en sert pour trouver les arrêts proches. La position reste dans votre
   Gladys.
2. **Installez l’intégration** depuis le catalogue, et acceptez l’accès à la
   position de la maison. Ouvrez sa page de configuration et cliquez sur
   **Enregistrer**, sans rien remplir.
3. Ouvrez l’onglet **Découverte** de l’intégration. Les 3 arrêts les plus
   proches de chez vous y sont proposés, avec leur nom et la direction de
   leurs lignes, ex. « MiWay – City Centre Transit Terminal Platform E (61 →
   Sheridan College (N)) », ainsi que l’appareil **MiWay – Express**. Cliquez
   sur **Ajouter** sur ceux que vous voulez.

C’est tout. Vous avez maintenant les **prochains passages** à chaque arrêt et
l’état des lignes Express.

Le message en haut de la page de configuration vous dit quoi faire ensuite.
Par exemple : « Prêt : 3 arrêts et les lignes à ajouter. Ouvrez l’onglet
Découverte… ».

Les noms des appareils commencent par **MiWay –** : faciles à retrouver dans
la liste des appareils de Gladys. Vous pouvez les renommer librement dans
Gladys.

### Afficher les passages sur le tableau de bord

1. Ouvrez le tableau de bord, puis cliquez sur **Modifier**.
2. Ajoutez un widget et choisissez **Passages MiWay**.
3. Choisissez l’arrêt, puis enregistrez.

Le widget **État des lignes Express** s’ajoute de la même façon.

Les passages suivis en temps réel sont en vert. Les horaires prévus portent un
**~** et sont gris : « ~12 min » veut dire « prévu dans 12 minutes ». Quand il
manque quelque chose à la liste, la carte le dit sous les passages.

## D’où viennent les passages

- **Bus** : les prévisions en temps réel de MiWay (GTFS-Realtime, ouvert,
  sans clé), lues une fois par minute pour tous vos arrêts d’un coup. MiWay
  les refait environ toutes les 15 secondes ; l’intégration ne les lit pas
  plus d’une fois toutes les 30 secondes.
- **Bus pas encore annoncés** : MiWay n’annonce un bus que 10 à 15 minutes avant
  son départ du premier arrêt. Les autres viennent des **horaires** de l’arrêt (en
  gris, avec un **~**). Un bus n’apparaît qu’une fois : dès qu’il est suivi, sa
  prévision remplace l’heure prévue. Un bus en retard à son premier arrêt quitte
  la liste 30 secondes après son heure prévue, et revient quand MiWay le suit. Une
  course annulée, un bus déjà passé en avance et un bus qui finit sa course à
  votre arrêt ne sont pas affichés.
- **Les horaires, les directions et les descriptions des arrêts** viennent de
  Transitous, un service communautaire gratuit. Chacun de vos arrêts l’interroge
  une fois par demi-heure (48 requêtes par jour) ; un arrêt filtré sur une ligne
  dans un grand terminus, jusqu’à trois fois de plus, pour trouver une ligne rare.
  Les arrêts suggérés et ceux que vous cherchez le sont environ une fois par jour.
  Un redémarrage de l’intégration le réinterroge.
- **Si les horaires ne répondent pas**, ou ne couvrent pas ce jour, les bus suivis
  restent affichés, avec « (liste incomplète) » dans le résumé. Si aucun bus suivi
  n’arrive non plus, l’arrêt dit que les passages sont inconnus, jamais « aucun
  passage » à tort. Les horaires sont redemandés quelques minutes plus tard, puis de
  moins en moins souvent tant que la panne dure (toutes les 6 heures au plus long). Un arrêt
  refusé alors que les autres ont leur réponse est redemandé après 5 minutes, puis 10,
  20 et 30.
- **État des lignes Express** : les alertes de service MiWay, lues toutes les
  2 minutes.

Quand un serveur MiWay répond par une erreur, est surchargé (HTTP 429, 5xx) ou
ne répond pas, l’intégration le laisse tranquille une minute, puis 2, 4… jusqu’à
6 heures, ou plus longtemps si le serveur le demande (`Retry-After`, plafonné à
6 heures). Cette pause survit à un redémarrage de l’intégration. Une lecture en
échec ne change rien aux appareils ; après environ 3 minutes (3 lectures en
échec de suite au moins), ils affichent 999 et une ligne vide (arrêts),
`Inconnu` (lignes Express) et « Pas de données pour l’instant » dans le résumé,
et la ligne d’état de l’intégration dit quand aura lieu le prochain essai,
jusqu’à la prochaine bonne lecture. Une ligne perturbée ou rétablie entre-temps
lance ses scènes à cette lecture. Au-delà de 5 minutes, le déclencheur de
passage n’annonce pas en retard les seuils franchis entre-temps. Les widgets et
les actions de scène le disent aussi.

## Surveiller d’autres arrêts (travail, école…)

Pour un arrêt loin de chez vous :

1. En bas de la page de configuration, cliquez sur **Chercher un arrêt**.
   Tapez une rue, un terminus ou le numéro de l’arrêt, ex. « City Centre
   Transit Terminal » ou « Burnhamthorpe Cawthra ».
2. La réponse liste les arrêts avec leur numéro et la direction de leurs
   lignes, ex. `1402 — City Centre Transit Terminal Platform D (17 → …)`.
3. Copiez le numéro (`1402`) dans **Arrêts**, enregistrez, puis ajoutez
   l’arrêt dans l’onglet **Découverte**.

Le numéro est celui inscrit sur le panneau de l’arrêt MiWay, sur quatre
positions (`0477`). Les zéros du début peuvent être omis : `477` est l’arrêt `0477`. Chaque quai d’un
terminus a son propre numéro (City Centre Transit Terminal Platform D est
`1402`, Platform E est `0477`).

### Pour aller plus loin

Le champ **Arrêts** accepte plusieurs numéros séparés par des virgules, un
filtre de lignes après `@` et un nom après `:`.

| Saisie                   | Signification                                |
| ------------------------ | -------------------------------------------- |
| `1402`                   | toutes les lignes qui passent à l’arrêt 1402 |
| `1402@17`                | la ligne 17 seulement                        |
| `1402@17\|2`             | les lignes 17 et 2                           |
| `1402@17:Bus du travail` | la ligne 17, affichée « Bus du travail »     |
| `1406@109`               | la 109 Meadowvale Express, quai A            |
| `0477`                   | l’arrêt 0477 (aussi tapé `477`)              |

Les lignes portent leur numéro, comme sur les panneaux : `1`, `45A`, `109`.

## Ce que contient chaque appareil

**Arrêt :**

- **Prochain passage**, **Passage 2**… : les minutes d’attente, pour un bus suivi
  ou, à défaut, prévu. 999 veut dire aucun passage dans les 16 prochaines heures,
  ni en direct ni à l’horaire, ou pas de données pour l’instant (le résumé dit
  lequel des deux).
- **Ligne du prochain passage**… : la ligne (« 17 », « 109 »).
- **Prochains passages** : un résumé, ex. `17 3 min · 109 ~25 min` (« ~ » : prévu,
  non suivi).

**Express :** pour chaque ligne Express (101, 103, 107, 108, 109, 110, 126,
135), un **état** (`Normal`, `Perturbé`, `Avis` ou `Inconnu`) et le
**message** de l’alerte MiWay. Pas de service, service réduit ou gros retards
sont une perturbation ; un détour ou toute autre annonce est un avis. Les
alertes sur un seul arrêt (arrêt déplacé, fermé pour travaux) ne changent pas
l’état d’une ligne. `Inconnu` : le flux d’alertes MiWay a plus de 10 minutes,
ou n’a pas pu être lu depuis un moment.

## Scènes

**Déclencheurs :**

- **Passage imminent** : un bus **suivi en direct** descend sous 1, 2, 3, 5, 10 ou
  15 minutes. Exemple : « quand la 17 est à 5 minutes, allumer l’entrée ». Vos
  scènes existantes continuent de fonctionner, sans rien changer.
- **Passage imminent (au choix)** : le même, avec un choix de plus, **Passages
  pris en compte**. « Suivis en direct seulement », le réglage de départ, est le
  déclencheur ci-dessus. « Aussi les passages prévus, non suivis » compte aussi les
  heures marquées **~** : la scène peut alors partir pour un bus qui passera bien
  plus tard, ou déjà passé en avance.
- Pour les deux :
  - À chaque passage, un bus ne lance qu’une fois la scène pour un même nombre de
    minutes, même si son heure oscille, ou s’il est d’abord prévu puis suivi (redémarrer
    l’intégration l’oublie). Si Gladys refuse l’événement, il est renvoyé une seule
    fois, à la lecture suivante, s’il est encore vrai.
  - Un bus déjà sous ce nombre de minutes quand il arrive dans la liste ne lance
    pas la scène, ni un bus déjà parti.
  - Quand MiWay cesse de suivre un bus en approche, son heure prévue compte de
    nouveau pour « Aussi les passages prévus, non suivis », si le bus en était à
    2 minutes au plus.
  - **Ligne** : écrivez-la exactement comme sur le tableau, majuscules comprises
    (`17`, `45A`). « 45a » ne lance jamais la scène.
  - La scène reçoit l’arrêt, la ligne, les minutes, **Suivi en direct** (oui/non) et
    **Suivi ou prévu** (en toutes lettres).
- **État d’une ligne modifié** : une ligne Express est perturbée, revient à
  la normale ou reçoit un avis. Exemple : « si la 109 est perturbée,
  m’envoyer un message ».

**Actions :**

- **Lire les prochains passages** : ex. un message chaque matin « Votre 17
  passe dans {{minutes}} minutes ({{timing}}) ». Elle donne le premier passage même
  quand il est seulement prévu : **Suivi en direct** et **Suivi ou prévu** le disent,
  **Suivant suivi en direct** le dit pour le suivant. L’action échoue, plutôt que de
  répondre « 0 passage », quand la ligne demandée peut manquer à la liste.
- **Lire l’état d’une ligne** : renvoie l’état, le message MiWay et `normal`
  (vrai ou faux).

## Dépannage

| Message ou symptôme                                                          | Que faire                                                                                                                                                                                                              |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| « renseignez l’adresse de votre maison »                                     | _Paramètres → Maisons_ : placez la maison sur la carte, puis enregistrez de nouveau la configuration.                                                                                                                  |
| « Gladys n’a pas partagé la position de votre maison »                       | Réinstallez l’intégration en acceptant l’accès à la position, ou tapez des numéros d’arrêt.                                                                                                                            |
| Rien dans l’onglet Découverte                                                | Lisez le message de la page de configuration : il dit ce qui manque.                                                                                                                                                   |
| « L’arrêt … n’est pas dans la liste des arrêts MiWay »                       | Vérifiez le numéro sur le panneau. Un arrêt tout neuf arrive avec la version suivante de l’intégration.                                                                                                                |
| « MiWay a mal répondu ces derniers temps : prochain essai dans … »           | Rien à faire : l’intégration réessaie d’elle-même à ce moment-là ; les appareils affichent 999 / `Inconnu`.                                                                                                            |
| « (liste incomplète) », « Le service d’horaires (Transitous) ne répond pas » | Rien à faire : les bus suivis restent affichés. Les horaires sont redemandés, de moins en moins souvent tant que la panne dure (toutes les 6 heures au plus long).                                                     |
| « … n’est plus mis à jour depuis … min »                                     | Le flux MiWay s’est arrêté : rien à faire, les appareils reviennent avec lui.                                                                                                                                          |
| « Le flux de données ouvertes de MiWay a disparu », « … refuse le flux »     | MiWay a déplacé, retiré ou restreint son flux : suivez les mises à jour de cette intégration.                                                                                                                          |
| Un arrêt reste à 999                                                         | Aucun passage dans les 16 prochaines heures, ou un filtre de lignes qui ne correspond à aucune ligne de l’arrêt.                                                                                                       |
| La scène « Passage imminent » ne part pas                                    | Le bus n’était pas suivi en direct (**~**) : prenez « Passage imminent (au choix) » et choisissez « Aussi les passages prévus, non suivis ». Ou la **Ligne** n’est pas écrite comme sur le tableau (`45A`, pas `45a`). |

## Vie privée, données et licences

- La position de la maison ne sert qu’à chercher les arrêts proches, dans la
  liste fournie avec l’intégration : elle n’est envoyée nulle part.
- Données : le GTFS statique MiWay (la liste des arrêts, mise à jour à chaque
  version), le temps réel et les alertes MiWay, mis à disposition par la Ville
  de Mississauga selon ses
  [conditions d’utilisation](http://www5.mississauga.ca/research_catalogue/CityofMississauga_TermsofUse.pdf)
  (licence ouverte ; quiconque reçoit les données est lié par ces
  conditions). Les données sont fournies « en l’état », sans garantie de la
  Ville. Flux : [MiWay, téléchargements pour développeurs](https://www.mississauga.ca/miway-transit/developer-download/).
- MiWay et son logo sont des marques de la Ville de Mississauga ; cette
  intégration est non officielle, ni affiliée à elle, ni approuvée par elle.
- Horaires, directions et descriptions des arrêts : [Transitous](https://transitous.org/sources/),
  service communautaire gratuit, à partir des données MiWay.
- Code de l’intégration : licence Apache 2.0.
