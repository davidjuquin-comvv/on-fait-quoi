// Annotations du classement : drôles, jamais méchantes, valables pour tout le monde (aucun accord en genre).
// Le téléphone qui fait tourner la partie choisit les phrases, pour que tous voient les mêmes.
(function (root) {
  'use strict';

  // Titre selon le genre de jeu où le joueur a marqué le plus.
  const FAMILLES = {
    musique:  { titre: '🎵 Juke-box sur pattes', jeux: ['blind', 'chanteur', 'musique', 'emoji'] },
    ecran:    { titre: '🍿 Critique de canapé', jeux: ['film', 'stars', 'express', 'replique'] },
    culture:  { titre: '🧠 Encyclopédie de poche', jeux: ['quiz', 'vf'] },
    reflexes: { titre: '⚡ Doigts de l\'éclair', jeux: ['reflexe', 'intrus', 'couleur', 'memoire', 'paires', 'compte', 'touche', 'cherche'] },
    scene:    { titre: '🎭 Star de la soirée', jeux: ['mime', 'fais', 'fredonne', 'raconte'] },
    lettres:  { titre: '📝 Dico vivant', jeux: ['bac'] },
    feeling:  { titre: '🔮 Télépathe du salon', jeux: ['quidenous', 'onde'] },
  };
  const TITRES = ['🐑 Chouchou du mouton', '🎉 Ambiance garantie', '🌈 Force tranquille', '😎 Zen attitude', '🧦 Style inimitable',
    '☕ Calme olympique', '✨ Charme fou', '🎲 Goût du risque', '🧭 Esprit libre', '🍪 Moral en béton', '🌞 Rayon de soleil', '🪩 Panache pur'];

  const PHRASES = {
    premier: [
      'La couronne te va bien. Le mouton est un peu jaloux.',
      'Victoire en toute modestie… enfin, presque !',
      'Tu as le droit de sourire bêtement jusqu\'à demain midi.',
      'Le mouton te prête sa couronne. Il la veut pour la revanche.',
      'Prépare ton discours : 30 secondes, pas plus.',
      'On vérifie les règles, on recompte… non, c\'est bien toi.',
    ],
    premiers: [
      'Une seule couronne : gardez-la un jour chacun.',
      'Même la photo-finish n\'a pas su choisir.',
      'Victoire partagée, donc le dernier biscuit aussi.',
      'Le mouton a recompté trois fois : égalité parfaite.',
      'De la gloire pour tout le monde, zéro jaloux. Enfin, presque !',
      'La belle se jouera à pierre-feuille-ciseaux.',
    ],
    deuxieme: [
      'Si près de la couronne que ça sentait la laine.',
      'L\'argent, ça va avec tout. Même avec un pyjama.',
      'Encore une question et c\'était plié. Tout le monde le sait.',
      'Le mouton t\'a à l\'œil pour la revanche.',
      'La couronne a hésité jusqu\'au bout.',
    ],
    troisieme: [
      'Sur le podium, et avec la meilleure vue.',
      'Le bronze, c\'est la couleur des vacances.',
      'Podium validé, photo obligatoire.',
      'Discrétion, efficacité, podium.',
      'Le mouton valide d\'un hochement de laine.',
    ],
    milieu: [
      'Position stratégique : personne ne se méfie.',
      'En plein cœur du classement, là où il fait chaud.',
      'L\'échauffement est fini. Attention à la revanche.',
      'Le mouton voit un gros potentiel de remontada.',
      'Ni trop haut, ni trop bas : la place du sage.',
      'Une partie tout en élégance.',
      'Le podium garde une place au chaud pour toi.',
      'Tu as fait durer le suspense, merci.',
    ],
    dernier: [
      'L\'important, c\'est de participer… et tu participes à merveille !',
      'Laisser gagner les autres, quelle classe.',
      'Tes meilleurs coups sont au chaud pour la revanche.',
      'Le mouton t\'a élu meilleure ambiance, à l\'unanimité.',
      'Prochaine partie : tu choisis les jeux, c\'est mérité.',
      'Toutes les grandes légendes ont commencé comme ça.',
    ],
    exaequo: [
      'Même score, même talent : ça vaut une poignée de main.',
      'Inséparables jusque dans le classement.',
      'Copier-coller ? Non, télépathie.',
      'Égalité parfaite : tope là !',
    ],
    tous: [
      'Égalité générale : le mouton rend sa calculatrice.',
      'Tout le monde gagne : c\'est la meilleure fin possible.',
      'Un groupe parfaitement équilibré, ou un complot.',
      'Personne ne perd : le mouton n\'avait jamais vu ça.',
      'Vous aviez tout prévu, avouez.',
      'Zéro mauvais perdant ce soir. C\'est louche.',
    ],
  };

  const COMMENTAIRES = {
    tete: ['👑 {x} prend la tête ! Le mouton remet sa couronne en jeu.', '👑 {x} passe devant ! Qui va répondre ?', '👑 Nouvelle tête au classement : bravo {x} !'],
    egalite: ['🤝 {x} : égalité en tête. Le mouton adore.', '🔥 {x} au coude-à-coude tout en haut !'],
    remonte: ['🚀 {x} gagne {n} places d\'un coup !', '🧗 {x} grimpe de {n} places, sans corde.'],
    zero: ['🦗 Zéro point pour tout le monde. On dira que c\'était l\'échauffement.', '🐑 Personne ne marque : le mouton compte… les moutons.', '🙈 Aucun point : cette mission n\'a jamais existé.'],
  };

  const jointure = (l) => l.join(', ').replace(/, ([^,]*)$/, ' et $1');
  const rangs = (joueurs) => new Map(joueurs.map((p) => [p.id, 1 + joueurs.filter((x) => x.score > p.score).length]));

  class Humour {
    constructor(rng) { this.rng = rng || Math.random; this.sacs = {}; this.reset(); }
    reset() { this.pts = {}; this.rangs = null; }

    // Tire dans une liste mélangée : rien ne revient avant que tout soit passé, même d'une revanche à l'autre.
    // `eviter` : ce qui est déjà affiché sur le même écran.
    tirer(cle, liste, eviter = new Set()) {
      if (!this.sacs[cle] || !this.sacs[cle].length) {
        const l = liste.slice();
        for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
        this.sacs[cle] = l;
      }
      const sac = this.sacs[cle];
      let i = sac.length - 1;
      while (i >= 0 && eviter.has(sac[i])) i--;
      if (i < 0) { // il ne reste que du déjà affiché : on reprend dans la liste entière
        const libres = liste.filter((x) => !eviter.has(x));
        if (libres.length) return this.noter(eviter, libres[Math.floor(this.rng() * libres.length)]);
        i = sac.length - 1;
      }
      return this.noter(eviter, sac.splice(i, 1)[0]);
    }

    noter(vus, x) { vus.add(x); return x; }

    // Après une mission : retient qui marque à quoi, et renvoie un commentaire s'il se passe quelque chose.
    mission(type, gains, joueurs) {
      const fam = Object.keys(FAMILLES).find((f) => FAMILLES[f].jeux.includes(type));
      Object.entries(gains).forEach(([id, n]) => {
        if (!fam || n <= 0) return;
        const p = this.pts[id] = this.pts[id] || {};
        p[fam] = (p[fam] || 0) + n;
      });
      const avant = this.rangs, apres = this.rangs = rangs(joueurs);
      const dire = (cle, x, n) => this.tirer('c-' + cle, COMMENTAIRES[cle]).replace('{x}', () => x).replace('{n}', n);
      if (!Object.values(gains).some((n) => n > 0)) return dire('zero');
      if (!avant) return null;
      const tete = joueurs.filter((p) => apres.get(p.id) === 1);
      const change = tete.some((p) => avant.get(p.id) !== 1) || [...avant].filter(([, r]) => r === 1).length !== tete.length;
      if (change && tete.length === 1) return dire('tete', tete[0].name);
      if (change && tete.length <= 3) return dire('egalite', jointure(tete.map((p) => p.name)));
      const bond = joueurs.map((p) => [p, (avant.get(p.id) || apres.get(p.id)) - apres.get(p.id)]).sort((a, b) => b[1] - a[1])[0];
      return bond && bond[1] >= 2 ? dire('remonte', bond[0].name, bond[1]) : null;
    }

    // Fin de partie : { id: { titre, phrase } }.
    fin(joueurs) {
      const r = rangs(joueurs), dernier = Math.max(...r.values()), out = {};
      const titres = {}, pris = new Set(), vus = new Set();
      joueurs.flatMap((p) => Object.entries(this.pts[p.id] || {}).map(([f, n]) => ({ id: p.id, f, n })))
        .sort((a, b) => b.n - a.n)
        .forEach((x) => { if (!titres[x.id] && !pris.has(x.f)) { titres[x.id] = FAMILLES[x.f].titre; pris.add(x.f); } });
      joueurs.forEach((p) => {
        const rang = r.get(p.id), ex = joueurs.filter((x) => x.score === p.score).length;
        const cle = ex === joueurs.length && ex > 1 ? 'tous' : rang === 1 ? (ex > 1 ? 'premiers' : 'premier')
          : ex > 1 && this.rng() < 0.5 ? 'exaequo' : rang === 2 ? 'deuxieme' : rang === 3 ? 'troisieme' : rang === dernier ? 'dernier' : 'milieu';
        out[p.id] = { titre: titres[p.id] || this.tirer('titres', TITRES, vus), phrase: this.tirer(cle, cle === 'tous' ? [...PHRASES.tous, ...PHRASES.premiers] : PHRASES[cle], vus) };
      });
      return out;
    }
  }

  const api = { Humour, PHRASES, TITRES, FAMILLES, COMMENTAIRES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HUMOUR = api;
})(typeof window !== 'undefined' ? window : globalThis);
