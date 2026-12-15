# Mauvais Perdant

Jeu de soirée où chaque joueur utilise son téléphone : mimes, mots à faire deviner, chansons (sans extrait audio), culture générale et missions tous ensemble.

Prototype web : `index.html`, le moteur du jeu `game.js`, les cartes `cartes.json`. Les téléphones échangent par un relais MQTT public (broker.emqx.io, wss) ; le téléphone qui crée la salle fait tourner la partie.

MQTT.js (licence MIT) est inclus dans `mqtt.min.js`.
