# Mauvais Perdant

Jeu de soirée où chaque joueur utilise son téléphone : mimes, mots à faire deviner, chansons, blind test, culture générale et missions tous ensemble.

Prototype web : `index.html`, le moteur du jeu `game.js`, les cartes `cartes.json`. Les téléphones échangent par un relais MQTT public (broker.emqx.io, wss) ; le téléphone qui crée la salle fait tourner la partie.

MQTT.js (licence MIT) est inclus dans `mqtt.min.js`.

Blind test : le téléphone qui fait tourner la partie cherche un extrait de 30 s sur l'API publique de Deezer (JSONP, `api.deezer.com/search`) et le joue ; les autres répondent sur leur téléphone. Chansons dans `cartes.json` > `blind_test` (champ `deezer` facultatif : identifiant de titre Deezer pour forcer la bonne version). Sans extrait trouvé, la mission devient un quiz. Les conditions de l'API Deezer limitent son usage à un cadre non commercial.

Où sont les joueurs (réglé par l'organisateur dans la salle) :
- **Même pièce** : comme avant, le blind test joue sur le téléphone de l'organisateur.
- **À distance, en appel téléphone** : on s'appelle en haut-parleur, l'appel continue pendant qu'on joue. Pas de mime à distance (dans tous les modes à distance). Le blind test joue sur chaque téléphone.
- **À distance, en appel vidéo** : on lance un appel à côté (WhatsApp, FaceTime, Meet…), sans mime. Le blind test joue sur chaque téléphone.
- **À distance, sans appel** : les missions chacun son tour se jouent par écrit (Fais deviner par écrit, Raconte la chanson par écrit). Les mots interdits sont bloqués et le jeu reconnaît tout seul la bonne réponse. Le blind test joue sur chaque téléphone.

Ambiance sonore (`sons.js`) : un vrai morceau de brass band (`sons/fanfare.mp3`, licence Pixabay, voir `sons/LISEZMOI.txt`). Chaque annonce de mission joue une mesure punchy du morceau (une par famille : question, vrai ou faux, petit bac, couleurs, mini-jeux, mime et compagnie, réflexe, blind test), le podium joue la fin du morceau. Pendant le chrono, le morceau démarre au bon endroit pour que son accord final tombe pile à 0 (au-delà de 69 s, le début tourne en boucle avant) ; le volume monte sur les 10 dernières secondes. Si tout le monde répond avant, la musique s'efface et l'accord final sonne tout de suite. Dans la même pièce seul le téléphone de l'organisateur sonne, à distance chaque téléphone. Pas de musique pendant le blind test. Bouton 🔊/🔇 en haut de l'écran de jeu et dans la salle.

Missions QCM sans audio ni vidéo :
- **Répliques cultes** (`cartes.json` > `repliques`) : une réplique célèbre en texte, on trouve qui l'a dite ou de quel film elle vient.
- **Films et personnalités en emojis** (`cartes.json` > `emoji_stars`) : des emojis et 3 indices qui arrivent toutes les 8 secondes ; 3 points avec un indice, 2 avec deux, 1 avec trois.

Inviter à distance : dans la salle, le bouton « 📨 Envoyer le lien d'invitation » partage un lien `?salle=CODE` (menu Partager du téléphone, sinon copie). Ce lien ouvre le jeu avec le code déjà rempli et un bouton « Rejoindre la salle ». Le logo n'est pas cliquable (pas de visionneuse d'image au toucher ou à l'appui long). Si le jeu ne démarre pas en 12 s, un message le dit au lieu de rester sur le logo.

Mes jeux préférés : chaque joueur règle ses goûts sur son téléphone (bouton « ❤️ Mes jeux préférés » à l'accueil et dans la salle), gardés dans le téléphone (`localStorage` `ofq-gouts`). Pour chaque mission : 😍 J'adore, 🙂 Ça va, 🚫 Pas pour moi.
- **Chacun son tour** : une mission 🚫 ne tombe jamais sur ce joueur ; une mission 😍 revient deux fois plus vite pour lui. Un joueur qui refuse toutes les missions solo passe son tour (une mission tous ensemble à la place).
- **Tous ensemble** : une mission refusée par plus de la moitié des joueurs est retirée ; une mission adorée par au moins la moitié sort deux fois plus.
- **Partie seul** : les missions 🚫 sont remplacées, de préférence par des missions 😍.

Réglages de la partie (l'organisateur, dans la salle) :
- **Choisir les jeux** : chaque jeu se retire ou se remet pour toute la salle. Le choix est gardé sur son téléphone (`localStorage` `ofq-exclus`) et passe avant « Mes jeux préférés ».
- **Âge des joueurs** : En famille, Enfants, Ados ou Adultes (`ofq-age`, vaut aussi pour « Jouer seul »). Dans `cartes.json`, le champ `pour` d'une carte dit à qui elle convient : `e` enfants, `a` ados, `g` adultes, par exemple `"ag"` ; absent = tout le monde ; `"G"` = adultes seulement, jamais en famille.

Jeux à indices (`chanteurs` et `films_series` dans `cartes.json`) : 6 indices, du plus dur au plus facile, un toutes les 3 secondes (5 pour les enfants). 3 points avec 1 ou 2 indices, 2 avec 3 ou 4, 1 ensuite. Les mauvaises réponses sont tirées parmi les cartes de même `categorie` et de même `groupe` (`fr` ou `int`).

Mime et Fredonne : le joueur dont c'est le tour peut toucher « Je préfère le faire deviner avec des mots » (ou « raconter la chanson »). Il garde sa carte et le chrono repart à 60 s.

Petit bac : l'écran de résultat montre les réponses de chacun, catégorie par catégorie, et reste affiché jusqu'à ce que l'organisateur lance la suite.

Réponses : elles restent affichées au moins 5 secondes sur tous les téléphones. Pendant ce temps, le bouton « Mission suivante » de l'organisateur est bloqué, même s'il touche l'écran plusieurs fois à Réflexe.

Classement : à égalité de points, les joueurs ont le même rang (« 1er ex aequo ») et la même marche du podium ; le rang suivant saute d'autant (1er, 1er, 3e). Dans les mini-jeux, même résultat = mêmes points.

Annotations (`humour.js`) : à la fin, chaque joueur a un titre (selon les jeux où il a le plus marqué) et une phrase selon son rang ; pendant la partie, un commentaire apparaît quand la tête change, quand quelqu'un remonte ou quand personne ne marque. Règles d'écriture : taquin mais jamais moqueur sur le score ou la personne, et sans accord en genre.

Pas de répétition :
- **Chacun son tour** : c'est toujours au joueur qui est passé le moins souvent. Il fait toutes ses missions (mime, fredonne…) avant d'en refaire une, et jamais deux fois de suite la même. Le groupe évite aussi de voir la même mission deux fois d'affilée quand c'est possible.
- **Tous ensemble** : un jeu ne revient pas dans les 3 suivants, si assez de jeux sont gardés.
- **Cartes** : une carte ne revient que quand tout son paquet est passé, même d'une soirée à l'autre (`ofq-vues` sur le téléphone de l'organisateur). Une même chanson ou un même film n'est pas repris par deux jeux dans une partie.
