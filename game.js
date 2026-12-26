// Moteur du jeu « Mauvais Perdant ». Tourne uniquement sur le téléphone qui a créé la salle.
// Il garde l'état complet et envoie à chaque joueur la vue qui le concerne.
(function (root) {
  'use strict';
  const { Humour } = typeof module !== 'undefined' && module.exports ? require('./humour.js') : root.HUMOUR;

  const MISSIONS = {
    mime:     { nom: 'Mime', solo: true, temps: 60, deck: 'mime',
                consigne: 'Mime sans parler ni faire de bruit.' },
    fais:     { nom: 'Fais deviner', solo: true, temps: 60, deck: 'fais_deviner',
                consigne: 'Fais deviner le mot sans dire les mots interdits.' },
    fredonne: { nom: 'Fredonne', solo: true, temps: 45, deck: 'chanson',
                consigne: 'Fredonne l\'air, sans chanter les paroles.' },
    raconte:  { nom: 'Raconte la chanson', solo: true, temps: 60, deck: 'chanson',
                consigne: 'Fais deviner le titre avec des indices : histoire, époque, clip. Ni paroles ni titre.' },
    quiz:     { nom: 'Quiz', solo: false, temps: 20, deck: 'quiz',
                consigne: 'Touche la bonne réponse, le plus vite possible.' },
    vf:       { nom: 'Vrai ou faux', solo: false, temps: 10, deck: 'vrai_faux',
                consigne: 'Vrai ou faux ? Réponds vite.' },
    emoji:    { nom: 'Emoji chanson', solo: false, temps: 20, deck: 'emoji_chanson',
                consigne: 'Quelle chanson se cache derrière ces emojis ?' },
    quidenous:{ nom: 'Qui de nous…', solo: false, temps: 15, deck: 'qui_de_nous',
                consigne: 'Vote pour un joueur. Tu marques si tu votes comme la majorité.' },
    onde:     { nom: 'Même longueur d\'onde', solo: false, temps: 20, deck: 'meme_longueur_onde',
                consigne: 'Écris le premier mot qui te vient. Tu marques pour chaque joueur qui a écrit le même.' },
    reflexe:  { nom: 'Réflexe', solo: false, temps: 12, deck: null,
                consigne: 'Touche l\'écran dès qu\'il passe au vert. Pas avant !' },
    blind:    { nom: 'Blind test', solo: false, temps: 25, deck: 'blind_test',
                consigne: 'Écoute l\'extrait et trouve la chanson. Le plus rapide gagne un bonus !' },
    express:  { nom: 'Emoji express', solo: false, temps: 20, deck: 'emoji_express',
                consigne: 'Quel film ou quelle expression se cache derrière ces emojis ?' },
    replique: { nom: 'Répliques cultes', solo: false, temps: 20, deck: 'repliques',
                consigne: 'Une réplique célèbre : qui l\'a dite, ou de quel film vient-elle ? Touche la bonne réponse, vite !' },
    stars:    { nom: 'Films et personnalités en emojis', solo: false, temps: 24, deck: 'emoji_stars',
                consigne: 'Des emojis et des indices qui arrivent un par un. Réponds tôt : 3 points avec un indice, 2 avec deux, 1 avec trois.' },
    musique:  { nom: 'Quiz musique', solo: false, temps: 20, deck: 'quiz_musique',
                consigne: 'Tubes, artistes, instruments : touche la bonne réponse, le plus vite possible.' },
    // Jeux à indices : un indice de plus toutes les 3 secondes, du plus dur au plus facile.
    chanteur: { nom: 'Devine le chanteur', solo: false, temps: 26, deck: 'chanteurs', pas: 3000,
                consigne: 'Chanteur, chanteuse ou groupe ? Un indice toutes les PAS secondes. Plus tu réponds tôt, plus tu marques. Une seule réponse !' },
    film:     { nom: 'Devine le film ou la série', solo: false, temps: 26, deck: 'films_series', pas: 3000,
                consigne: 'Un indice toutes les PAS secondes. Plus tu réponds tôt, plus tu marques. Une seule réponse !' },
    // Mini-jeux : chaque téléphone joue la même grille et renvoie son temps ou son score.
    intrus:   { nom: 'Trouve l\'intrus', solo: false, temps: 20, mini: 'chrono',
                consigne: 'Un emoji n\'est pas comme les autres. Touche-le vite ! Erreur : +2 s.' },
    couleur:  { nom: 'Couleur piège', solo: false, temps: 30, mini: 'chrono',
                consigne: 'Touche la couleur de l\'ENCRE, pas celle du mot. 6 mots. Erreur : +1 s.' },
    memoire:  { nom: 'Mémoire de couleurs', solo: false, temps: 60, mini: 'score',
                consigne: 'Regarde l\'ordre des couleurs, puis refais-le. La suite s\'allonge à chaque tour.' },
    paires:   { nom: 'Paires d\'emojis', solo: false, temps: 60, mini: 'chrono',
                consigne: 'Retourne les cartes et retrouve les 6 paires le plus vite possible.' },
    compte:   { nom: 'Compte vite', solo: false, temps: 20, mini: 'chrono',
                consigne: 'Des emojis s\'affichent 3 secondes. Compte bien celui qu\'on te demandera.' },
    touche:   { nom: 'Touche les bons', solo: false, temps: 26, mini: 'score',
                consigne: 'Touche les cases vertes (+1), évite les rouges (-1). 20 secondes.' },
    cherche:  { nom: 'Cherche et trouve', solo: false, temps: 60, mini: 'chrono',
                consigne: 'Une grande scène pleine d\'emojis. Trouve les 5 cachés le plus vite possible. Erreur : +1 s.' },
    // Petit bac : une lettre, 5 catégories, tout le monde écrit en même temps.
    bac:      { nom: 'Petit bac', solo: false, temps: 90,
                consigne: 'Une lettre, 5 catégories : un mot pour chaque, qui commence par la lettre. Mot que personne d\'autre n\'a : 2 pts. Mot partagé : 1 pt. Tout rempli ? Crie STOP !' },
  };
  const BAC_LETTRES = 'ABCDEFGHIJLMNOPRSTV';
  const BAC_CATS = ['Prénom', 'Pays', 'Ville', 'Animal', 'Fruit ou légume', 'Métier', 'Objet de la maison', 'Couleur',
    'Marque', 'Sport', 'Film ou série', 'Chanteur ou chanteuse', 'Plat ou dessert', 'Personnage célèbre', 'Vêtement',
    'Instrument de musique', 'Partie du corps', 'Moyen de transport', 'Boisson', 'Dans une cuisine', 'Héros de dessin animé', 'Fleur ou plante'];
  // Cherche et trouve : décor de la scène, emoji à trouver, couleur de fond.
  const SCENES = [
    { nom: 'la forêt', fond: '#cfe8c4', decor: ['🌲','🌳','🍄','🌿','🍂','🪵','🐿️','🦔','🐻'], cible: '🦊' },
    { nom: 'l\'océan', fond: '#bfe0f5', decor: ['🐟','🐠','🐡','🐙','🦑','🐚','🪸','🐬','🦀','🐳'], cible: '🐢' },
    { nom: 'la ville', fond: '#dcdcdc', decor: ['🚗','🚕','🚙','🚌','🚲','🛵','🚦','🏢','🏠','🚐'], cible: '🚓' },
    { nom: 'la ferme', fond: '#f3e3b5', decor: ['🐄','🐖','🐑','🐓','🐐','🌾','🚜','🐴','🐔','🐣'], cible: '🦆' },
    { nom: 'l\'espace', fond: '#1f2550', decor: ['⭐','🌙','🪐','☄️','🛰️','🌍','✨','🌟','🚀'], cible: '👽' },
    { nom: 'la fête', fond: '#f8d3e6', decor: ['🎈','🎉','🎁','🎂','🥳','🎊','🍰','🪅','🍭'], cible: '🤡' },
    { nom: 'la foule', fond: '#fff1c2', decor: ['😀','😃','😄','😁','😆','😅','🙂','😊','😉','😋','😎'], cible: '🤓' },
    { nom: 'le jardin', fond: '#e2f2d0', decor: ['🌸','🌼','🌷','🌻','🌹','🦋','🐝','🐞','🍀'], cible: '🐌' },
  ];
  const MINI_POOL = {
    intrus: [['😀','😄'],['🍎','🍅'],['🙂','🙃'],['🐻','🐨'],['🍊','🍑'],['🌲','🌳'],['🔴','🟠'],['💙','💜'],['🕐','🕑'],['🚗','🚙'],['🐸','🐢'],['⭐','🌟']],
    paires: ['🐶','🐱','🦊','🐸','🐵','🐼','🦁','🐷','🐙','🦄','🐝','🐢','🍕','🍓','⚽','🎸','🚀','🌈'],
    compte: [['🐱','🐶','🐭'],['🍎','🍌','🍇'],['⚽','🏀','🎾'],['🌸','🌻','🌵'],['🚗','🚲','🚌'],['⭐','🌙','☀️']],
  };
  // Paquets dont la réponse peut se retrouver dans un autre jeu.
  const REPONSES_UNIQUES = new Set(['chanson', 'emoji_chanson', 'blind_test', 'emoji_express', 'emoji_stars', 'chanteurs', 'films_series']);
  const SOLO = ['mime', 'fais', 'fredonne', 'raconte'];
  // Où sont les joueurs : même pièce, à distance en appel téléphonique, en appel vidéo, ou sans appel.
  // Le mime ne sort que si tout le monde est dans la même pièce. Sans appel, les missions chacun
  // son tour se jouent par écrit (indices et propositions tapés).
  const LIEUX = ['piece', 'vocal', 'appel', 'ecrit'];
  const SOLO_DISTANCE = ['fais', 'fredonne', 'raconte'];
  const SOLO_ECRIT = ['fais', 'raconte'];
  const ECRIT = {
    fais:    { nom: 'Fais deviner par écrit', temps: 90,
               consigne: 'Écris des indices, un par un. Les mots interdits sont bloqués.' },
    raconte: { nom: 'Raconte la chanson par écrit', temps: 90,
               consigne: 'Écris des indices sur la chanson : histoire, époque, clip. Ni titre, ni artiste, ni paroles.' },
  };
  const VOCAL = {
    fredonne: { consigne: 'Fredonne l\'air au téléphone, sans chanter les paroles.' },
  };
  const APPEL = {
    fredonne: 'Fredonne l\'air au micro, sans chanter les paroles.',
  };
  // Le joueur actif n'a pas envie de mimer ou de fredonner : il garde sa carte et la fait deviner avec des mots.
  const AVEC_MOTS = {
    mime:     { nom: 'Avec d\'autres mots', consigne: 'Fais deviner en parlant, sans dire les mots écrits sur la carte.' },
    fredonne: { nom: 'Raconte la chanson', consigne: MISSIONS.raconte.consigne },
  };
  // Le blind test compte double : il sort environ deux fois par partie normale.
  const GROUPE = ['quiz', 'musique', 'chanteur', 'film', 'replique', 'stars', 'vf', 'emoji', 'express', 'quidenous', 'onde', 'reflexe', 'intrus', 'couleur', 'memoire', 'paires', 'compte', 'touche', 'cherche', 'bac', 'blind', 'blind'];
  const DUREES = { courte: 12, normale: 24, longue: 36 };
  // Partie seul : 22 missions mélangées (2 quiz, 1 quiz musique, 1 chanteur et 1 film ou série à deviner, 1 réplique culte, 1 films et personnalités en emojis, 2 vrai ou faux,
  // 1 emoji chanson, 1 emoji express, 2 blind tests, 1 réflexe, 1 petit bac, 7 mini-jeux).
  const SEUL = ['quiz','quiz','musique','chanteur','film','replique','stars','blind','vf','vf','emoji','express','blind','reflexe','bac','intrus','couleur','memoire','paires','compte','touche','cherche'];
  // Points seul pour les mini-jeux : [seuil pour 3 points, seuil pour 2 points] (ms ou score).
  // Films et personnalités en emojis : un indice de plus toutes les 8 secondes.
  const STARS_PAS = 8000;
  const SEUILS = { intrus: [3000, 6000], couleur: [7000, 11000], paires: [25000, 40000], compte: [3000, 6000], memoire: [7, 5], touche: [12, 7], cherche: [15000, 30000] };
  const SEUL_TOTAL = SEUL.length;

  // Âge des joueurs. Une carte peut porter `pour` : e = enfants, a = ados, g = adultes (absent = tous),
  // G = adultes seulement, jamais en famille.
  const AGES = {
    famille: (pour) => pour !== 'G',
    enfants: (pour) => pour.includes('e'),
    ados:    (pour) => pour.includes('a'),
    adultes: (pour) => /g/i.test(pour),
  };
  // Temps minimum d'affichage des réponses : l'organisateur ne peut pas passer à la suite avant, pour que
  // tous les téléphones les montrent. Seul, on ignore juste un toucher en trop (écran vert de Réflexe).
  const LECTURE = 5000, LECTURE_SEUL = 700;
  const PAS_ENFANTS = 5000; // les plus jeunes ont 5 s pour lire chaque indice
  // Missions à choix de réponses, pour remplacer un blind test sans extrait.
  const QCM = ['quiz', 'musique', 'chanteur', 'film', 'emoji', 'replique', 'express', 'stars', 'vf'];

  // Goûts des joueurs : pour chaque mission, 1 = j'adore, -1 = pas pour moi (absent = ça me va).
  // Chacun son tour : une mission « pas pour moi » ne tombe jamais sur ce joueur, une mission adorée sort plus souvent.
  // Tous ensemble : une mission que plus de la moitié du groupe refuse est retirée,
  // une mission adorée par au moins la moitié du groupe sort deux fois plus.
  function nettoyerGouts(g) {
    const out = {};
    if (g && typeof g === 'object') Object.keys(g).forEach((k) => { if (MISSIONS[k] && (g[k] === 1 || g[k] === -1)) out[k] = g[k]; });
    return out;
  }
  const gout = (p, type) => (p && p.gouts && p.gouts[type]) || 0;

  const MOTS_VIDES = new Set(['avec', 'dans', 'pour', 'sans', 'sous', 'vous', 'nous', 'elle', 'elles', 'mais', 'tout', 'tous', 'plus', 'moins', 'leur', 'leurs', 'cette', 'faire', 'quelque', 'chose', 'comme', 'the', 'your', 'with', 'from', 'that', 'this']);

  const VERBES_VIDES = new Set(['faire', 'aller', 'etre', 'avoir', 'une', 'les', 'des', 'qui', 'son', 'ses', 'sur', 'aux']);

  // Distance d'édition (fautes de frappe dans une proposition).
  function distance(a, b) {
    const d = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      let prev = d[0]; d[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const tmp = d[j];
        d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
        prev = tmp;
      }
    }
    return d[b.length];
  }

  function shuffle(a, rng) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Normalise un mot pour « Même longueur d'onde » : minuscules, sans accents, sans article.
  function normaliser(mot) {
    let s = String(mot || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    s = s.replace(/[^a-z0-9' -]/g, ' ').replace(/\s+/g, ' ').trim();
    s = s.replace(/^(le|la|les|un|une|des|du|de la|l')\s*/, '').trim();
    if (s.length > 3 && s.endsWith('s')) s = s.slice(0, -1);
    return s;
  }

  // Jeux à indices : 3 points au début, puis 2, puis 1, par tiers des indices montrés.
  const pointsIndices = (vus, total) => Math.max(1, 3 - Math.floor(((vus - 1) * 3) / total));

  class Engine {
    constructor(opts) {
      this.cards = opts.cards;
      this.rng = opts.rng || Math.random;
      this.now = opts.now || (() => Date.now());
      this.later = opts.later || ((fn, ms) => setTimeout(fn, ms));
      this.cancel = opts.cancel || ((t) => clearTimeout(t));
      this.send = opts.send; // send(playerId, message)
      // musique(card) -> Promise<{ preview, cover }> : cherche l'extrait de 30 s (Deezer).
      // Sans elle, pas de blind test.
      this.musique = opts.musique || null;
      this.seul = !!opts.seul; // partie à un seul joueur
      this.players = [];
      this.phase = 'lobby';
      this.duree = 'normale';
      this.lieu = 'piece';
      this.age = AGES[opts.age] ? opts.age : 'famille';
      this.exclus = this.nettoyerExclus(opts.exclus); // missions retirées par l'organisateur
      this.round = 0;
      this.total = DUREES.normale;
      this.mission = null;
      this.result = null;
      this.decks = {};
      this.timer = null;
      this.seq = 0;
      this.humour = new Humour(this.rng);
      this.mots = null; // annotations du classement final
      this.dernierActif = null;  // dernier joueur passé seul devant les autres
      this.dernierSolo = null;   // dernière mission chacun son tour
      this.totalSolo = {};       // combien de fois chaque mission chacun son tour est sortie
      this.derniersGroupe = [];  // dernières missions tous ensemble
      this.titres = new Set();   // réponses déjà vues dans la partie, tous paquets confondus
      // Cartes déjà sorties lors des parties précédentes : { paquet: [id] }, gardées par la page.
      this.vues = opts.vues && typeof opts.vues === 'object' ? opts.vues : {};
      this.surVue = opts.surVue || null;
    }

    // ---------- joueurs ----------
    join(peerId, name, gouts) {
      name = String(name || '').trim().slice(0, 16) || 'Joueur';
      let p = this.players.find((x) => x.name.toLowerCase() === name.toLowerCase());
      if (p) {
        if (p.online && p.peer !== peerId) return { error: 'Ce prénom est déjà pris dans la salle.' };
        p.peer = peerId; p.online = true;
        if (gouts) p.gouts = nettoyerGouts(gouts);
      } else {
        if (this.phase !== 'lobby' && this.phase !== 'end') {
          // On accepte les retardataires : ils jouent à partir de la mission suivante.
        }
        if (this.players.length >= 12) return { error: 'La salle est pleine (12 joueurs).' };
        p = { id: 'p' + (++this.seq), peer: peerId, name, score: 0, online: true, host: this.players.length === 0, gouts: nettoyerGouts(gouts), faits: {},
              tours: this.players.length ? Math.min(...this.players.map((x) => x.tours)) : 0 }; // un retardataire n'a pas de tours à rattraper
        this.players.push(p);
      }
      this.broadcast();
      return { player: p };
    }

    leave(peerId) {
      const p = this.byPeer(peerId);
      if (!p) return;
      p.online = false;
      if (this.phase === 'lobby') this.players = this.players.filter((x) => x !== p);
      this.broadcast();
    }

    byPeer(peerId) { return this.players.find((p) => p.peer === peerId); }
    byId(id) { return this.players.find((p) => p.id === id); }
    online() { return this.players.filter((p) => p.online); }

    // ---------- déroulé ----------
    setDuree(d) { if (DUREES[d] && this.phase === 'lobby') { this.duree = d; this.broadcast(); } }
    setLieu(l) { if (LIEUX.includes(l) && this.phase === 'lobby') { this.lieu = l; this.broadcast(); } }

    setAge(a) { if (Object.prototype.hasOwnProperty.call(AGES, a) && this.phase === 'lobby') { this.age = a; this.broadcast(); } }
    setExclus(l) { if (this.phase === 'lobby') { this.exclus = this.nettoyerExclus(l); this.broadcast(); } }
    nettoyerExclus(l) { return Array.isArray(l) ? Object.keys(MISSIONS).filter((t) => l.includes(t)) : []; }
    permis(t) { return this.seul || !this.exclus.includes(t); }
    // Missions que l'organisateur a gardées et qui peuvent sortir là où sont les joueurs.
    jouables() { return [...this.listeSolo(), ...this.baseGroupe()]; }

    start() {
      if (this.online().length < (this.seul ? 1 : 2)) return;
      if (!this.seul && !this.jouables().length) return;
      this.players = this.players.filter((p) => p.online);
      this.players.forEach((p) => (p.score = 0));
      this.total = this.seul ? SEUL_TOTAL : DUREES[this.duree];
      this.round = 0;
      this.titres = new Set();
      this.humour.reset(); this.mots = null;
      this.ordreSeul = this.ordrePourSeul();
      this.sac = []; this.sacPlein = false;
      this.nextMission();
    }

    draw(deckName) {
      const cle = deckName + '/' + this.age;
      const vues = Array.isArray(this.vues[deckName]) ? this.vues[deckName] : (this.vues[deckName] = []);
      if (!this.decks[cle] || !this.decks[cle].length) {
        const toutes = this.cartes(deckName);
        let neuves = toutes.filter((c) => !vues.includes(c.id));
        if (!neuves.length) { // tout est passé : on repart avec le paquet entier
          const ids = new Set(toutes.map((c) => c.id));
          this.vues[deckName] = vues.filter((id) => !ids.has(id));
          neuves = toutes;
        }
        this.decks[cle] = shuffle(neuves, this.rng);
      }
      const paquet = this.decks[cle];
      // Une même chanson ou un même film existe dans plusieurs jeux : on évite de le revoir dans la partie.
      const titre = (c) => normaliser(c.titre || c.reponse || c.mot || c.texte || '');
      let i = paquet.length - 1;
      if (REPONSES_UNIQUES.has(deckName)) while (i > 0 && this.titres.has(titre(paquet[i]))) i--;
      const carte = paquet.splice(i, 1)[0];
      if (!carte) return carte;
      if (REPONSES_UNIQUES.has(deckName)) this.titres.add(titre(carte));
      this.vues[deckName].push(carte.id);
      if (this.surVue) this.surVue(this.vues);
      return carte;
    }

    // Cartes d'un paquet qui conviennent à l'âge choisi.
    cartes(deckName) {
      const toutes = this.cards[deckName] || [];
      const ok = toutes.filter((c) => AGES[this.age](c.pour || 'eag'));
      return ok.length >= 4 ? ok : toutes;
    }

    // 3 mauvaises réponses prises dans le même paquet, les plus proches d'abord (critères du plus au moins précis).
    leurres(deckName, card, lib, criteres = []) {
      const autres = shuffle(this.cartes(deckName).filter((c) => lib(c) !== lib(card)), this.rng);
      const note = (c) => { const i = criteres.findIndex((f) => f(c)); return i < 0 ? criteres.length : i; };
      return [...new Set(autres.map((c) => [note(c), c]).sort((a, b) => a[0] - b[0]).map(([, c]) => lib(c)))].slice(0, 3);
    }

    nextMission() {
      this.cancel(this.timer);
      if (this.round >= this.total) return this.finish();
      this.round++;
      // Une mission sur deux chacun son tour (toutes, si l'organisateur n'a gardé que celles-là).
      const solo = this.round % 2 === 1 || !this.baseGroupe().length;
      const players = this.online();
      let type, active = null;
      if (this.seul) {
        type = this.ordreSeul[this.round - 1];
      } else if (solo && players.length >= 2 && (active = this.prochainActif(players))) {
        type = this.tirerSolo(active);
      } else {
        type = this.tirerGroupe();
      }
      this.lancer(type, active);
    }

    // Missions chacun son tour possibles selon le lieu (pas de mime à distance).
    listeSolo() { return (this.lieu === 'ecrit' ? SOLO_ECRIT : this.lieu === 'piece' ? SOLO : SOLO_DISTANCE).filter((t) => this.permis(t)); }
    baseGroupe() { return GROUPE.filter((t) => this.permis(t) && (t !== 'blind' || this.musique)); }

    // Chacun son tour : le joueur qui est passé le moins souvent, parmi ceux qui acceptent au moins
    // une mission solo. Jamais deux fois de suite le même, sauf s'il est le seul.
    prochainActif(players) {
      const liste = this.listeSolo();
      let ok = players.filter((p) => liste.some((t) => gout(p, t) !== -1));
      if (ok.length > 1) ok = ok.filter((p) => p.id !== this.dernierActif);
      if (!ok.length) return null;
      const min = Math.min(...ok.map((p) => p.tours));
      const p = ok.find((x) => x.tours === min);
      p.tours++;
      this.dernierActif = p.id;
      return p;
    }

    // Mission du joueur : jamais celle de son dernier passage, et il fait le tour de toutes ses missions
    // avant d'en refaire une (une mission adorée revient deux fois plus vite). Parmi celles qui restent,
    // on évite celle que le groupe vient de voir, puis on prend celle qu'il a le moins vue.
    tirerSolo(p) {
      let liste = this.listeSolo().filter((t) => gout(p, t) !== -1);
      const garder = (f) => { const l = liste.filter(f); if (l.length) liste = l; };
      const moins = (f) => { const min = Math.min(...liste.map(f)); liste = liste.filter((t) => f(t) === min); };
      garder((t) => t !== p.dernier);
      moins((t) => ((p.faits[t] || 0) + 1) / (gout(p, t) === 1 ? 2 : 1));
      garder((t) => t !== this.dernierSolo);
      moins((t) => this.totalSolo[t] || 0);
      const t = liste[Math.floor(this.rng() * liste.length)];
      p.faits[t] = (p.faits[t] || 0) + 1;
      this.totalSolo[t] = (this.totalSolo[t] || 0) + 1;
      p.dernier = this.dernierSolo = t;
      return t;
    }

    // Sac des missions tous ensemble, ajusté aux goûts des joueurs présents.
    poolGroupe() {
      const base = this.baseGroupe();
      const ps = this.online();
      const n = ps.length || 1;
      const pool = [];
      [...new Set(base)].forEach((t) => {
        const non = ps.filter((p) => gout(p, t) === -1).length;
        const oui = ps.filter((p) => gout(p, t) === 1).length;
        if (non * 2 > n) return;
        const copies = base.filter((x) => x === t).length;
        for (let i = 0; i < (oui * 2 >= n && oui > 0 ? copies * 2 : copies); i++) pool.push(t);
      });
      return pool.length ? pool : base.slice();
    }

    // Partie seul : les missions « pas pour moi » sont remplacées, de préférence par des missions adorées.
    ordrePourSeul() {
      const p = this.players[0];
      let base = this.musique ? SEUL : SEUL.map((x) => (x === 'blind' ? 'quiz' : x));
      const ok = [...new Set(base)].filter((t) => gout(p, t) !== -1);
      if (ok.length && ok.length < new Set(base).size) {
        const aimes = ok.filter((t) => gout(p, t) === 1);
        const choix = aimes.length ? [...aimes, ...aimes, ...ok] : ok;
        base = base.map((t) => (gout(p, t) === -1 ? choix[Math.floor(this.rng() * choix.length)] : t));
      }
      // Les doublons (2 quiz, 2 blind tests…) peuvent finir côte à côte en bout de liste : on remélange alors.
      let ordre;
      for (let essai = 0; essai < 20; essai++) {
        const reste = shuffle(base, this.rng);
        ordre = [];
        while (reste.length) ordre.push(this.prendreEspace(reste, ordre.slice(-3)));
        if (!ordre.some((t, i) => i && t === ordre[i - 1])) break;
      }
      return ordre;
    }

    // Missions tous ensemble : tirées dans un sac mélangé, pour qu'une mission ne revienne
    // pas avant que les autres soient passées. Le petit bac sort à coup sûr une fois par partie.
    tirerGroupe() {
      if (!this.sac || !this.sac.length) {
        this.sac = shuffle(this.poolGroupe(), this.rng);
        if (!this.sacPlein) {
          this.sacPlein = true;
          const n = Math.max(1, Math.min(this.sac.length, Math.floor((this.total - this.round + 1) / 2)));
          const i = this.sac.indexOf('bac');
          if (i >= n) { const j = Math.floor(this.rng() * n); [this.sac[i], this.sac[j]] = [this.sac[j], this.sac[i]]; }
        }
      }
      // Sac vide : l'organisateur n'a gardé que des missions chacun son tour et personne n'en veut.
      const t = this.prendreEspace(this.sac, this.derniersGroupe) || 'quiz';
      this.derniersGroupe = [...this.derniersGroupe, t].slice(-3);
      return t;
    }

    // Retire de la liste la première mission qui n'est pas parmi les 3 dernières, à défaut pas la dernière.
    prendreEspace(liste, recentes) {
      let i = liste.findIndex((t) => !recentes.includes(t));
      if (i < 0) i = liste.findIndex((t) => t !== recentes[recentes.length - 1]);
      return liste.splice(Math.max(0, i), 1)[0];
    }

    // Remplace un blind test sans extrait, si possible par un jeu gardé par l'organisateur.
    remplacant() {
      const ok = QCM.filter((t) => this.permis(t) && (this.cards[MISSIONS[t].deck] || []).length);
      return ok.length && !ok.includes('quiz') ? ok[Math.floor(this.rng() * ok.length)] : 'quiz';
    }

    lancer(type, active) {
      const def = MISSIONS[type];
      const m = { type, nom: def.nom, consigne: def.consigne, solo: def.solo, temps: def.temps,
                  active: active && active.id, answers: {}, card: null, options: null, goAt: null };
      if (def.deck) m.card = this.draw(def.deck);
      if (def.deck && !m.card && type !== 'quiz') return this.lancer('quiz', null); // cartes pas encore chargées (cache)
      if (def.solo && this.lieu === 'ecrit' && ECRIT[type]) {
        Object.assign(m, ECRIT[type], { ecrit: true, indices: [], essais: [] });
      } else if (def.solo && this.lieu === 'vocal' && VOCAL[type]) Object.assign(m, VOCAL[type]);
      else if (def.solo && this.lieu === 'appel' && APPEL[type]) m.consigne = APPEL[type];
      if (type === 'quiz' || type === 'musique' || type === 'replique' || type === 'stars') m.options = shuffle([m.card.reponse, ...m.card.leurres], this.rng);
      if (type === 'stars') { m.niveau = 1; m.pas = STARS_PAS; }
      if (def.pas) {
        m.niveau = 1;
        m.pas = this.age === 'enfants' ? PAS_ENFANTS : def.pas;
        m.temps = Math.round((m.card.indices.length * m.pas) / 1000) + 8;
        m.consigne = def.consigne.replace('PAS', m.pas / 1000);
        const c = m.card;
        m.options = shuffle([c.reponse, ...this.leurres(def.deck, c, (x) => x.reponse,
          [(x) => x.categorie === c.categorie && x.groupe === c.groupe, (x) => x.categorie === c.categorie])], this.rng);
      }
      if (type === 'vf') m.options = ['Vrai', 'Faux'];
      if (type === 'express') {
        const autres = this.leurres('emoji_express', m.card, (c) => c.titre, [(c) => c.categorie === m.card.categorie]);
        m.options = shuffle([m.card.titre, ...autres], this.rng);
      }
      if (def.mini) { m.mini = def.mini; m.data = this.genMini(type); }
      if (type === 'bac') {
        m.data = { lettre: BAC_LETTRES[Math.floor(this.rng() * BAC_LETTRES.length)], cats: shuffle(BAC_CATS, this.rng).slice(0, 5) };
      }
      if (type === 'emoji') {
        const autres = this.leurres('emoji_chanson', m.card, (c) => c.titre);
        m.options = shuffle([m.card.titre, ...autres], this.rng);
      }
      if (type === 'blind') {
        // L'extrait est cherché pendant l'écran d'annonce (4 s). Chanson introuvable : on en essaie
        // jusqu'à 3 ; sinon play() remplace le blind test par un quiz.
        const lib = (c) => c.titre + ' · ' + c.artiste;
        const fini = () => { if (m.attend) this.play(); };
        const chercher = (k) => Promise.resolve().then(() => this.musique(m.card)).then((info) => {
          if (this.mission !== m) return;
          if (!info || !info.preview) throw new Error('pas d\'extrait');
          m.audio = info;
          const autres = this.leurres('blind_test', m.card, lib);
          m.bonne = lib(m.card);
          m.options = shuffle([m.bonne, ...autres], this.rng);
          fini();
        }).catch(() => {
          if (this.mission !== m || m.audio) return;
          if (k < 2) { m.card = this.draw('blind_test'); return chercher(k + 1); }
          m.echec = true; fini();
        });
        chercher(0);
      }
      this.mission = m;
      this.result = null;
      this.phase = 'intro';
      this.broadcast();
      this.timer = this.later(() => this.play(), 4000);
    }

    genMini(type) {
      const R = (n) => Math.floor(this.rng() * n);
      if (type === 'intrus') {
        const p = MINI_POOL.intrus[R(MINI_POOL.intrus.length)];
        const swap = this.rng() < 0.5;
        const base = swap ? p[1] : p[0], odd = swap ? p[0] : p[1];
        const pos = R(16);
        return { grid: Array.from({ length: 16 }, (_, i) => (i === pos ? odd : base)), pos };
      }
      if (type === 'couleur') {
        const noms = ['ROUGE', 'BLEU', 'VERT', 'VIOLET'];
        return { tours: Array.from({ length: 6 }, () => { const w = R(4); let k = R(3); if (k >= w) k++; return { mot: noms[w], encre: k }; }) };
      }
      if (type === 'memoire') return { suite: Array.from({ length: 16 }, () => R(4)) };
      if (type === 'paires') {
        const e = shuffle(MINI_POOL.paires, this.rng).slice(0, 6);
        return { cartes: shuffle([...e, ...e], this.rng) };
      }
      if (type === 'compte') {
        const set = MINI_POOL.compte[R(MINI_POOL.compte.length)];
        const cible = R(3), n = 4 + R(5), total = 14 + R(5);
        const items = Array.from({ length: total }, (_, i) => (i < n ? set[cible] : set[(cible + 1 + R(2)) % 3]));
        let opts = [n - 2, n - 1, n, n + 1, n + 2].filter((x) => x > 0);
        opts = shuffle([n, ...shuffle(opts.filter((x) => x !== n), this.rng).slice(0, 3)], this.rng);
        return { items: shuffle(items, this.rng), cible: set[cible], options: opts, n };
      }
      if (type === 'touche') {
        const ev = []; let t = 600;
        while (t < 20000) { ev.push({ at: t, cell: R(9), rouge: this.rng() < 0.28 }); t += 450 + R(400); }
        return { ev };
      }
      if (type === 'cherche') {
        const sc = SCENES[R(SCENES.length)];
        const n = 96, cibles = new Set();
        while (cibles.size < 5) cibles.add(R(n));
        const cells = Array.from({ length: n }, (_, i) => ({
          e: cibles.has(i) ? sc.cible : sc.decor[R(sc.decor.length)],
          r: R(51) - 25, s: 80 + R(46),
        }));
        return { scene: sc.nom, fond: sc.fond, cible: sc.cible, cells, cibles: [...cibles] };
      }
      return null;
    }

    play() {
      const m = this.mission;
      this.cancel(this.timer);
      if (m.type === 'blind' && !m.audio) {
        this.cancel(this.timer);
        if (!m.echec && !m.attend) { // l'extrait n'est pas encore arrivé : on lui laisse 5 s de plus
          m.attend = true;
          this.timer = this.later(() => { m.echec = true; this.play(); }, 5000);
          return;
        }
        this.lancer(this.remplacant(), null); // pas d'extrait (pas d'Internet, Deezer bloqué…)
        return;
      }
      if (this.phase !== 'intro') return;
      this.phase = 'play';
      m.startAt = this.now();
      m.endsAt = m.startAt + m.temps * 1000;
      this.broadcast();
      if (m.type === 'reflexe') {
        const delay = 2000 + Math.floor(this.rng() * 4000);
        this.timer = this.later(() => {
          m.go = true;
          this.broadcast();
          this.timer = this.later(() => this.resolve(), 5000);
        }, delay);
      } else {
        this.timer = this.later(() => this.resolve(), m.temps * 1000);
      }
      if (m.pas) {
        const montrer = () => {
          if (this.mission !== m || this.phase !== 'play' || m.niveau >= m.card.indices.length) return;
          m.niveau++;
          this.broadcast();
          this.later(montrer, m.pas);
        };
        this.later(montrer, m.pas);
      }
    }

    // Actions envoyées par les téléphones.
    action(peerId, a) {
      const p = this.byPeer(peerId);
      if (!p || !a) return;
      const host = p.host;
      switch (a.type) {
        case 'duree': if (host) this.setDuree(a.value); return;
        case 'lieu': if (host) this.setLieu(a.value); return;
        case 'age': if (host) this.setAge(a.value); return;
        case 'jeux': if (host) this.setExclus(a.exclus); return;
        case 'start': if (host && this.phase === 'lobby') this.start(); return;
        case 'gouts': p.gouts = nettoyerGouts(a.value); this.broadcast(); return;
        case 'rejouer': if (host && this.phase === 'end') { this.phase = 'lobby'; this.mission = null; this.broadcast(); } return;
        case 'suivant': if (host && this.phase === 'result' && this.now() >= this.suiteAt) this.nextMission(); return;
      }
      const m = this.mission;
      if (!m || this.phase !== 'play') return;
      if (m.solo && m.ecrit) return this.actionEcrit(p, a);
      if (m.solo) {
        if (p.id !== m.active) return;
        if (a.type === 'trouve') {
          const f = a.par && this.byId(a.par);
          this.resolve(f && f.id !== p.id ? { trouve: f.id } : { trouve: null });
        } else if (a.type === 'interdit' && (m.type === 'fais' || (m.mots && m.type === 'mime'))) {
          this.resolve({ interdit: true });
        } else if (a.type === 'mots' && AVEC_MOTS[m.type] && !m.mots) {
          // Le chrono repart à zéro : personne ne perd de temps à avoir choisi.
          Object.assign(m, AVEC_MOTS[m.type], { mots: true, temps: 60 });
          m.endsAt = this.now() + m.temps * 1000;
          this.cancel(this.timer);
          this.timer = this.later(() => this.resolve(), m.temps * 1000);
          this.broadcast();
        }
        return;
      }
      if (a.type !== 'reponse' || m.answers[p.id] !== undefined) return;
      let v = a.value;
      if (m.type === 'onde') v = String(v || '').slice(0, 30);
      if (m.type === 'bac') {
        const mots = Array.isArray(a.value && a.value.mots) ? a.value.mots : [];
        v = { mots: m.data.cats.map((_, i) => String(mots[i] || '').trim().slice(0, 30)) };
        // STOP : il faut avoir tout rempli. Les autres ont encore 5 secondes.
        if (a.value && a.value.stop && !m.stop && v.mots.every((x) => x)) {
          m.stop = p.id;
          const fin = this.now() + 5000;
          if (fin < m.endsAt) {
            m.endsAt = fin;
            this.cancel(this.timer);
            this.timer = this.later(() => this.resolve(), 5000);
          }
        }
      }
      if (m.pas) v = String(v || '');
      if (m.mini) {
        v = { ok: !!(a.value && a.value.ok), ms: Math.max(0, Math.min(120000, Number(a.value && a.value.ms) || 0)),
              score: Math.max(0, Math.min(99, Math.round(Number(a.value && a.value.score) || 0))) };
      }
      if (m.type === 'reflexe') {
        if (!m.go || a.faux) v = { faux: true };
        else v = { ms: Math.max(0, Math.min(5000, Number(a.ms) || 5000)) };
      }
      m.answers[p.id] = { v, t: this.now() - m.startAt, n: m.niveau };
      this.broadcast();
      const tous = this.online().every((x) => m.answers[x.id] !== undefined);
      if (tous) this.resolve();
    }

    // ---------- missions par écrit (à distance sans appel) ----------
    // Mots à ne pas écrire dans un indice : le mot à faire deviner, les mots interdits,
    // les mots du titre et le nom de l'artiste.
    motsBloques(m) {
      const c = m.card || {};
      const src = m.type === 'fais' ? [c.mot, ...(c.interdits || [])]
        : m.type === 'raconte' || m.type === 'fredonne' ? [c.titre, c.artiste] : [c.texte];
      const out = new Set();
      src.forEach((x) => {
        const w = normaliser(x).replace(/[^a-z0-9]/g, '');
        if (w.length >= 3) out.add(w);
        String(x || '').split(/[\s'’-]+/).forEach((y) => {
          const z = normaliser(y).replace(/[^a-z0-9]/g, '');
          if ((z.length >= 4 || (m.type === 'mime' && z.length === 3)) && !MOTS_VIDES.has(z) && !(m.type === 'mime' && VERBES_VIDES.has(z))) out.add(z);
        });
      });
      return [...out];
    }

    indiceRefuse(m, texte) {
      const bloques = this.motsBloques(m);
      const tout = normaliser(texte).replace(/[^a-z0-9]/g, '');
      const mots = String(texte).split(/[\s'’,.;:!?-]+/).map((y) => normaliser(y).replace(/[^a-z0-9]/g, '')).filter(Boolean);
      const touche = bloques.find((b) => (b.length >= 5 && tout.includes(b))
        || mots.some((w) => w === b || ((b.length >= 4 || m.type === 'mime') && w.startsWith(b)) || (b.length >= 5 && w.startsWith(b.slice(0, -1))) || (w.length >= 4 && b.startsWith(w.slice(0, Math.max(4, w.length - 2))))));
      return touche ? 'Mot interdit ou trop proche de la réponse !' : null;
    }

    estJuste(m, texte) {
      const c = m.card || {};
      const plat = (x) => normaliser(x).replace(/[^a-z0-9]/g, '');
      const g = plat(texte);
      if (g.length < 2) return false;
      const proche = (t) => g === t || (t.length >= 5 && distance(g, t) <= (t.length >= 9 ? 2 : 1));
      // Mime : trouver le mot principal suffit (« ski » pour « Faire du ski »).
      if (m.type === 'mime' && String(c.texte || '').split(/[\s'’-]+/).map(plat)
        .some((w) => w.length >= 3 && !MOTS_VIDES.has(w) && !VERBES_VIDES.has(w) && proche(w))) return true;
      const cibles = m.type === 'fais' ? [c.mot] : m.type === 'mime' ? [c.texte] : [c.titre];
      return cibles.some((x) => {
        const t = plat(x);
        if (!t) return false;
        if (g === t) return true;
        if (t.length >= 5 && g.length >= 5 && (g.includes(t) || (t.includes(g) && g.length >= t.length * 0.7))) return true;
        return t.length >= 5 && distance(g, t) <= (t.length >= 9 ? 2 : 1);
      });
    }

    actionEcrit(p, a) {
      const m = this.mission;
      const texte = String(a.texte || '').replace(/\s+/g, ' ').trim().slice(0, 60);
      if (p.id === m.active) {
        if (a.type === 'abandon') return this.resolve({ trouve: null });
        if (a.type !== 'indice' || !texte || m.indices.length >= 30) return;
        const refus = this.indiceRefuse(m, texte);
        if (refus) { this.send(p.peer, { type: 'refus', message: refus }); return; }
        m.indices.push(texte);
        this.broadcast();
        return;
      }
      if (a.type !== 'devine' || !texte) return;
      if (this.estJuste(m, texte)) return this.resolve({ trouve: p.id });
      m.essais.push({ id: p.id, texte });
      if (m.essais.length > 40) m.essais.shift();
      this.broadcast();
    }

    resolve(extra) {
      if (this.phase !== 'play') return;
      this.cancel(this.timer);
      const m = this.mission;
      const gains = {}; // id -> points
      const add = (id, n) => { gains[id] = (gains[id] || 0) + n; };
      const r = { type: m.type, card: m.card, gains, lignes: [] };
      const nom = (id) => (this.byId(id) || {}).name || '?';
      const liste = (ids) => ids.map(nom).join(', ').replace(/, ([^,]*)$/, ' et $1');
      // 3, 2 et 1 points aux trois premiers rangs ; à égalité, même rang et mêmes points. Renvoie les premiers.
      const podium = (ok, mesure) => {
        const rang = ([, a]) => 1 + ok.filter(([, b]) => mesure(b) < mesure(a)).length;
        ok.forEach((x) => { if (rang(x) <= 3) add(x[0], 4 - rang(x)); });
        return ok.filter((x) => rang(x) === 1).map(([id]) => id);
      };

      if (m.solo) {
        const actif = m.active;
        if (extra && extra.interdit) {
          add(actif, -1);
          r.titre = 'Mot interdit !';
          r.lignes.push(nom(actif) + ' perd 1 point.');
        } else if (extra && extra.trouve) {
          add(actif, 2); add(extra.trouve, 2);
          r.titre = nom(extra.trouve) + ' a trouvé !';
          r.lignes.push(nom(actif) + ' et ' + nom(extra.trouve) + ' gagnent 2 points.');
        } else {
          r.titre = 'Personne n\'a trouvé';
        }
        r.reponse = this.cardLabel(m);
      } else if (m.mini) {
        const s = (ms) => (ms / 1000).toFixed(1).replace('.', ',') + ' s';
        let ok = Object.entries(m.answers).filter(([, a]) => (m.mini === 'chrono' ? a.v.ok : a.v.score > 0));
        ok.sort((x, y) => (m.mini === 'chrono' ? x[1].v.ms - y[1].v.ms : y[1].v.score - x[1].v.score));
        const mesure = (a) => (m.mini === 'chrono' ? s(a.v.ms) : a.v.score + ' pt' + (a.v.score > 1 ? 's' : ''));
        if (this.seul) {
          const [a3, a2] = SEUILS[m.type];
          ok.forEach(([id, a]) => {
            const x = m.mini === 'chrono' ? a.v.ms : a.v.score;
            const better = m.mini === 'chrono' ? (lim) => x < lim : (lim) => x >= lim;
            add(id, better(a3) ? 3 : better(a2) ? 2 : 1);
          });
          r.titre = ok.length ? (m.mini === 'chrono' ? 'Ton temps : ' : 'Ton score : ') + mesure(ok[0][1]) : 'Raté !';
        } else {
          const premiers = podium(ok, (a) => (m.mini === 'chrono' ? a.v.ms : -a.v.score));
          r.titre = premiers.length ? liste(premiers) + (premiers.length > 1 ? ' gagnent ex aequo !' : ' gagne !') : 'Personne n\'a réussi';
          r.lignes = ok.map(([id, a]) => nom(id) + ' : ' + mesure(a));
        }
        if (m.type === 'compte') r.lignes.unshift('Il y avait ' + m.data.n + ' ' + m.data.cible + '.');
        if (m.type === 'cherche') r.lignes.unshift('Il fallait trouver 5 ' + m.data.cible + ' dans ' + m.data.scene + '.');
        if (m.type === 'intrus') r.lignes.unshift('L\'intrus était ' + m.data.grid[m.data.pos] + '.');
      } else if (m.pas) {
        // Points selon le nombre d'indices visibles au moment de la réponse : 3, 2 puis 1.
        const justes = Object.entries(m.answers).filter(([, a]) => a.v === m.card.reponse).sort((x, y) => x[1].t - y[1].t);
        // Jeux à 6 indices : 3 points avec 1 ou 2 indices, 2 avec 3 ou 4, 1 au-delà.
        justes.forEach(([id, a]) => add(id, pointsIndices(a.n, m.card.indices.length)));
        r.titre = 'Réponse : ' + m.card.reponse;
        r.reponse = m.card.reponse;
        if (m.card.emojis) r.lignes.push(m.card.emojis);
        if (this.seul) r.lignes.push(justes.length ? 'Bien joué !' : 'Raté !');
        else r.lignes.push(...(justes.length ? justes.map(([id]) => nom(id) + ' : +' + gains[id]) : ['Personne n\'a trouvé.']));
      } else if (m.type === 'quiz' || m.type === 'musique' || m.type === 'replique' || m.type === 'vf' || m.type === 'emoji' || m.type === 'express' || m.type === 'blind') {
        const bonne = m.type === 'quiz' || m.type === 'musique' || m.type === 'replique' ? m.card.reponse : m.type === 'vf' ? (m.card.reponse ? 'Vrai' : 'Faux') : m.type === 'blind' ? m.bonne : m.card.titre;
        const justes = Object.entries(m.answers).filter(([, a]) => a.v === bonne).sort((x, y) => x[1].t - y[1].t);
        justes.forEach(([id]) => add(id, 1));
        // Bonus du plus rapide ; seul, le bonus récompense une réponse en moins de 5 secondes.
        if (justes.length && (!this.seul || justes[0][1].t < 5000)) add(justes[0][0], 1);
        r.titre = 'Réponse : ' + bonne;
        r.reponse = m.type === 'emoji' ? m.card.titre + ', ' + m.card.artiste : bonne;
        if (m.type === 'replique') r.lignes.unshift('« ' + m.card.replique + ' »', m.card.source);
        if (m.type === 'blind') { r.titre = m.card.titre; r.reponse = null; r.lignes.unshift(m.card.artiste); r.cover = m.audio && m.audio.cover; }
        r.lignes.push(justes.length
          ? this.seul ? 'Bien joué !' + (gains[justes[0][0]] > 1 ? ' Réponse rapide : +1 bonus.' : '') : justes.length + ' bonne' + (justes.length > 1 ? 's' : '') + ' réponse' + (justes.length > 1 ? 's' : '') + '. ' + nom(justes[0][0]) + ' a répondu en premier (+1 bonus).'
          : this.seul ? 'Raté !' : 'Personne n\'a trouvé.');
      } else if (m.type === 'bac') {
        const L = m.data.lettre.toLowerCase();
        const simple = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9' -]/g, '').trim();
        const valide = (x) => { const s = simple(x); return s.length >= 2 && (s[0] === L || normaliser(x)[0] === L); };
        let total = 0;
        // Tableau complet, pour que chacun lise les réponses de tous.
        r.bac = [];
        m.data.cats.forEach((cat, i) => {
          const groupes = {};
          const reps = [];
          Object.entries(m.answers).forEach(([id, a]) => {
            const w = a.v.mots[i];
            const rep = { id, mot: w, pts: 0 };
            reps.push(rep);
            if (!w || !valide(w)) return;
            const k = normaliser(w) || simple(w);
            (groupes[k] = groupes[k] || []).push(rep);
          });
          Object.values(groupes).forEach((g) => g.forEach((rep) => { rep.pts = this.seul || g.length > 1 ? 1 : 2; add(rep.id, rep.pts); total++; }));
          r.bac.push({ cat, reps });
        });
        if (m.stop && m.answers[m.stop] && m.answers[m.stop].v.mots.every(valide)) {
          add(m.stop, 1);
          r.lignes.push(nom(m.stop) + ' a crié STOP avec tout bon : +1 bonus.');
        }
        r.titre = 'Lettre ' + m.data.lettre + (this.seul ? ' : ' + total + ' / 5 mots' : '');
      } else if (m.type === 'quidenous') {
        const votes = {};
        Object.values(m.answers).forEach((a) => { votes[a.v] = (votes[a.v] || 0) + 1; });
        const max = Math.max(0, ...Object.values(votes));
        const elus = Object.keys(votes).filter((id) => votes[id] === max && max > 0);
        Object.entries(m.answers).forEach(([id, a]) => { if (elus.includes(a.v)) add(id, 1); });
        r.titre = elus.length ? elus.map(nom).join(' et ') : 'Aucun vote';
        r.lignes = Object.keys(votes).sort((a, b) => votes[b] - votes[a]).map((id) => nom(id) + ' : ' + votes[id] + ' vote' + (votes[id] > 1 ? 's' : ''));
      } else if (m.type === 'onde') {
        const groupes = {};
        Object.entries(m.answers).forEach(([id, a]) => {
          const k = normaliser(a.v);
          if (!k) return;
          (groupes[k] = groupes[k] || { mot: a.v, ids: [] }).ids.push(id);
        });
        Object.values(groupes).forEach((g) => g.ids.forEach((id) => add(id, Math.min(3, g.ids.length - 1))));
        const liste = Object.values(groupes).sort((a, b) => b.ids.length - a.ids.length);
        r.titre = liste.length && liste[0].ids.length > 1 ? 'Le plus écrit : ' + liste[0].mot : 'Aucun mot en commun';
        r.lignes = liste.map((g) => g.mot + ' : ' + g.ids.map(nom).join(', '));
      } else if (m.type === 'reflexe') {
        const ok = Object.entries(m.answers).filter(([, a]) => !a.v.faux).sort((x, y) => x[1].v.ms - y[1].v.ms);
        if (this.seul) ok.forEach(([id, a]) => add(id, a.v.ms < 300 ? 3 : a.v.ms < 450 ? 2 : 1));
        const premiers = this.seul ? [] : podium(ok, (a) => a.v.ms);
        r.titre = this.seul ? (ok.length ? 'Ton temps : ' + ok[0][1].v.ms + ' ms' : 'Trop tôt !')
          : ok.length ? (premiers.length > 1 ? liste(premiers) + ' ex aequo !' : nom(ok[0][0]) + ' dégaine en premier !') : 'Personne n\'a été assez rapide';
        if (this.seul) { r.lignes = []; }
        else {
        r.lignes = ok.map(([id, a]) => nom(id) + ' : ' + a.v.ms + ' ms');
        Object.entries(m.answers).filter(([, a]) => a.v.faux).forEach(([id]) => r.lignes.push(nom(id) + ' : trop tôt'));
        }
      }

      Object.entries(gains).forEach(([id, n]) => { const p = this.byId(id); if (p) p.score += n; });
      if (!this.seul) r.commentaire = this.humour.mission(m.type, gains, this.players);
      this.result = r;
      this.phase = 'result';
      this.suiteAt = this.now() + (this.seul ? LECTURE_SEUL : LECTURE);
      this.broadcast();
      // Petit bac : on prend le temps de lire, c'est l'organisateur qui lance la suite.
      if (m.type !== 'bac') this.timer = this.later(() => this.nextMission(), 9000);
    }

    cardLabel(m) {
      const c = m.card;
      if (!c) return '';
      if (m.type === 'mime') return c.texte;
      if (m.type === 'fais') return c.mot;
      return c.titre + ', ' + c.artiste;
    }

    finish() {
      this.cancel(this.timer);
      this.phase = 'end';
      this.mots = this.seul ? null : this.humour.fin(this.players);
      this.mission = null;
      this.broadcast();
    }

    // ---------- vues ----------
    view(p) {
      const m = this.mission;
      const v = {
        phase: this.phase, duree: this.duree, lieu: this.lieu, age: this.age, exclus: this.exclus, pret: this.phase !== 'lobby' || this.jouables().length > 0, seul: this.seul, round: this.round, total: this.total, now: this.now(),
        me: p.id, host: p.host,
        players: this.players.map((x) => ({ id: x.id, name: x.name, score: x.score, online: x.online, host: x.host,
          aime: Object.values(x.gouts || {}).filter((g) => g === 1).length, evite: Object.values(x.gouts || {}).filter((g) => g === -1).length,
          answered: !!(m && m.answers[x.id] !== undefined) })),
        result: this.result, suiteAt: this.phase === 'result' ? this.suiteAt : undefined, mots: this.phase === 'end' ? this.mots : undefined,
      };
      if (m) {
        const mv = { type: m.type, nom: m.nom, consigne: m.consigne, solo: m.solo, temps: m.temps, mini: m.mini, data: m.data,
                     active: m.active, endsAt: m.endsAt, ecrit: !!m.ecrit, mots: !!m.mots, pas: m.pas, nbIndices: m.pas && m.card.indices.length, enJeu: m.pas && pointsIndices(m.niveau, m.card.indices.length), indices: m.indices,
                     essais: m.essais && m.essais.slice(-8).map((e) => ({ name: (this.byId(e.id) || {}).name || '?', texte: e.texte })), go: !!m.go, options: m.options, stop: m.stop || null,
                     audio: m.audio && this.phase !== 'intro' ? m.audio.preview : undefined,
                     myAnswer: m.answers[p.id] ? m.answers[p.id].v : undefined };
        // La carte secrète n'est envoyée qu'au joueur actif.
        if (!m.solo) mv.card = m.type === 'quiz' || m.type === 'musique' ? { question: m.card.question }
          : m.type === 'replique' ? { replique: m.card.replique, question: m.card.question }
          : m.pas ? { emojis: m.card.emojis, categorie: m.card.categorie, indices: m.card.indices.slice(0, m.niveau) }
          : m.type === 'vf' ? { affirmation: m.card.affirmation }
          : m.type === 'emoji' || m.type === 'express' ? { emojis: m.card.emojis, categorie: m.card.categorie }
          : m.mini || m.type === 'blind' ? null
          : m.card;
        else if (p.id === m.active && this.phase === 'play') mv.card = m.card;
        v.mission = mv;
      }
      return v;
    }

    broadcast() {
      this.players.forEach((p) => { if (p.online) this.send(p.peer, { type: 'state', state: this.view(p) }); });
    }
  }

  const api = { Engine, MISSIONS, DUREES, LIEUX, AGES: Object.keys(AGES), normaliser, shuffle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OFQ = api;
})(this);
