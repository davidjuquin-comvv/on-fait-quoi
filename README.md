# Mauvais Perdant

Jeu de soirée où chaque joueur utilise son téléphone : mimes, mots à faire deviner, chansons, blind test, culture générale et missions tous ensemble.

Prototype web : `index.html`, le moteur du jeu `game.js`, les cartes `cartes.json`. Les téléphones échangent par un relais MQTT public (broker.emqx.io, wss) ; le téléphone qui crée la salle fait tourner la partie.

MQTT.js (licence MIT) est inclus dans `mqtt.min.js`.

Blind test : le téléphone qui fait tourner la partie cherche un extrait de 30 s sur l'API publique de Deezer (JSONP, `api.deezer.com/search`) et le joue ; les autres répondent sur leur téléphone. Chansons dans `cartes.json` > `blind_test` (champ `deezer` facultatif : identifiant de titre Deezer pour forcer la bonne version). Sans extrait trouvé, la mission devient un quiz. Les conditions de l'API Deezer limitent son usage à un cadre non commercial.
