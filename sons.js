// Sons du jeu « Mauvais Perdant » : jingles d'annonce et ambiance du chrono, en fanfare.
// Les instruments sont de vrais enregistrements (trompette, trombone, tuba, grosse caisse,
// caisse claire, cymbales) tirés de VS Chamber Orchestra Community Edition, sous licence CC0
// (domaine public), dans le dossier sons/. Les mélodies et les rythmes sont originaux.
(function (root) {
  'use strict';

  let ctx = null, maitre = null, reverb = null;
  let muet = false;
  try { muet = localStorage.getItem('ofq-muet') === '1'; } catch (e) {}

  // ---------- échantillons ----------
  const DOSSIER = 'sons/', VERSION = '?v=1';
  // Familles de notes : préfixe du fichier -> numéros MIDI enregistrés.
  const NOTES = {
    'tp-c': [53, 57, 60, 63, 65, 67, 70, 74, 77, 81, 84], // trompette, note courte
    'tp-t': [60, 67, 74, 81, 84],                          // trompette, note tenue
    'tb-c': [34, 41, 46, 53, 58, 62, 65],                  // trombone, note courte
    'tb-t': [46, 50, 53, 60, 65],                          // trombone, note tenue
    'tu-c': [34, 39, 41, 46, 50, 53, 58, 62],              // tuba, note courte
  };
  const AUTRES = ['gc-fort', 'gc-doux', 'cc-fort', 'cc-doux', 'cc-rim', 'cy-fort', 'cy-doux', 'chute-46', 'chute-53'];
  const tampons = {};
  let chargement = null;
  function charger() {
    if (chargement || !ctx) return chargement;
    const noms = [...AUTRES];
    Object.entries(NOTES).forEach(([p, l]) => l.forEach((m) => noms.push(p + '-' + m)));
    chargement = Promise.all(noms.map((n) => fetch(DOSSIER + n + '.mp3' + VERSION)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(n))))
      .then((b) => new Promise((ok, ko) => ctx.decodeAudioData(b, ok, ko)))
      .then((buf) => { tampons[n] = buf; })
      .catch(() => {}))); // un fichier manquant ne bloque pas les autres
    return chargement;
  }

  // Les navigateurs mobiles n'acceptent le son qu'après un toucher : on crée et on réveille
  // le contexte audio à chaque toucher, tant qu'il est suspendu.
  function contexte() {
    if (!ctx) {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      try {
        // iPhone : sans ça, Web Audio se tait quand le bouton silencieux est activé.
        if (navigator.audioSession) navigator.audioSession.type = 'playback';
      } catch (e) {}
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = 0.005; comp.release.value = 0.2;
      maitre = ctx.createGain();
      maitre.gain.value = 0.45;
      maitre.connect(comp); comp.connect(ctx.destination);
      // Petite réverbération de salle, pour que la fanfare sonne « en vrai ».
      reverb = ctx.createConvolver();
      const n = Math.floor(ctx.sampleRate * 1.2), ir = ctx.createBuffer(2, n, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = ir.getChannelData(c);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4);
      }
      reverb.buffer = ir;
      const rg = ctx.createGain(); rg.gain.value = 0.18;
      reverb.connect(rg); rg.connect(comp);
      charger();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  function debloquer() {
    const c = contexte();
    if (!c) return;
    // Un son vide joué pendant le toucher suffit à débloquer iOS.
    const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource();
    s.buffer = b; s.connect(maitre); s.start(0);
  }
  if (root.addEventListener) ['pointerdown', 'touchend', 'keydown'].forEach((ev) => root.addEventListener(ev, debloquer, { passive: true }));

  function pret() { return !muet && contexte() && ctx.state === 'running'; }

  // ---------- jouer un échantillon ----------
  // o.vol : volume ; o.dur : coupe la note après dur secondes ; o.dt : demi-tons de transposition ;
  // o.vib : vibrato (en cents) ; o.bus : sortie ; o.pan : -1 gauche … 1 droite.
  function joue(nom, t, o = {}) {
    const buf = tampons[nom];
    if (!buf) return;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = buf;
    if (o.dt) s.playbackRate.value = Math.pow(2, o.dt / 12);
    if (o.vib) {
      const l = ctx.createOscillator(), lg = ctx.createGain();
      l.frequency.value = 5.5; lg.gain.value = o.vib;
      l.connect(lg); lg.connect(s.detune); l.start(t + 0.15); l.stop(t + (o.dur || 2) + 0.1);
    }
    const v = o.vol ?? 0.6;
    g.gain.setValueAtTime(v, t);
    if (o.dur) { g.gain.setValueAtTime(v, t + o.dur); g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur + 0.08); }
    let fin = g;
    if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = o.pan; g.connect(p); fin = p; }
    s.connect(g);
    fin.connect(o.bus || maitre);
    const r = ctx.createGain(); r.gain.value = o.rev ?? 0.5; fin.connect(r); r.connect(reverb);
    s.start(t);
    if (o.dur) s.stop(t + o.dur + 0.1);
  }
  // Une note d'un instrument : on prend l'enregistrement le plus proche et on le transpose.
  function note(famille, midi, t, o = {}) {
    const l = NOTES[famille];
    let best = l[0];
    l.forEach((m) => { if (Math.abs(m - midi) < Math.abs(best - midi)) best = m; });
    joue(famille + '-' + best, t, { ...o, dt: midi - best });
  }
  // Raccourcis d'instruments.
  const tp = (m, t, o = {}) => note(o.tenue ? 'tp-t' : 'tp-c', m, t, { pan: 0.25, ...o });
  const tb = (m, t, o = {}) => note(o.tenue ? 'tb-t' : 'tb-c', m, t, { pan: -0.25, ...o });
  const tu = (m, t, o = {}) => note('tu-c', m, t, { vol: 0.7, ...o });
  const gc = (t, v = 0.7, bus) => joue(v > 0.5 ? 'gc-fort' : 'gc-doux', t, { vol: v, bus, rev: 0.3 });
  const cc = (t, v = 0.5, bus) => joue(v > 0.45 ? 'cc-fort' : 'cc-doux', t, { vol: v, bus, rev: 0.3, pan: 0.1 });
  const cy = (t, v = 0.5, bus) => joue(v > 0.4 ? 'cy-fort' : 'cy-doux', t, { vol: v, bus, rev: 0.4, pan: -0.1 });
  // Roulement de caisse claire : n coups espacés de pas, qui montent en volume.
  const roulement = (t, n, pas, de = 0.15, a = 0.6, bus) => { for (let i = 0; i < n; i++) cc(t + i * pas, de + (a - de) * i / Math.max(1, n - 1), bus); };
  // Accord de cuivres : trompettes en haut, trombones au milieu, tuba à la basse.
  function accord(t, haut, milieu, basse, o = {}) {
    haut.forEach((m) => tp(m, t, o));
    milieu.forEach((m) => tb(m, t, o));
    if (basse != null) tu(basse, t, { vol: 0.8, ...(o.dur ? { dur: Math.min(o.dur, 0.6) } : {}) });
  }

  // ---------- jingles d'annonce (moins de 2,5 s : l'écran d'annonce dure 4 s) ----------
  const JINGLES = {
    // Culture générale, emojis, qui de nous… : « ta-ta-ta-taaa ! »
    question(t) {
      roulement(t, 3, 0.08, 0.3, 0.5);
      [60, 64, 67].forEach((m, i) => { tp(m, t + 0.25 + i * 0.13); tp(m - 5, t + 0.25 + i * 0.13, { vol: 0.35 }); });
      accord(t + 0.64, [72, 76], [60, 64], 36, { tenue: true, dur: 0.9 });
      gc(t + 0.64, 0.8); cy(t + 0.64, 0.6);
    },
    // Vrai ou faux : la trompette appelle, le trombone répond.
    vraifaux(t) {
      tp(67, t); tp(72, t + 0.15); cc(t, 0.3);
      tb(53, t + 0.4); tb(48, t + 0.55); gc(t + 0.4, 0.4);
      accord(t + 0.8, [72, 79], [64, 67], 36, { tenue: true, dur: 0.7 });
      gc(t + 0.8, 0.8); cy(t + 0.8, 0.5);
    },
    // Petit bac : tac-tac de baguettes (on écrit !), « ding » de trompette, puis la fanfare.
    bac(t) {
      for (let i = 0; i < 8; i++) joue('cc-rim', t + i * 0.08 + (i % 3) * 0.01, { vol: 0.25 + (i % 2) * 0.1, rev: 0.2 });
      tp(84, t + 0.7, { vol: 0.5 });
      [[0, 65], [0.15, 69], [0.3, 72]].forEach(([d, m]) => { tp(m, t + 1.0 + d); tb(m - 12, t + 1.0 + d, { vol: 0.4 }); });
      accord(t + 1.45, [77, 81], [65, 69], 41, { tenue: true, dur: 0.8 });
      gc(t + 1.45, 0.8); cy(t + 1.45, 0.6);
    },
    // Jeux de couleurs : gamme de trompette qui grimpe jusqu'en haut.
    couleurs(t) {
      [60, 62, 64, 65, 67, 69, 71, 72].forEach((m, i) => tp(m, t + i * 0.07, { vol: 0.45 + i * 0.03 }));
      roulement(t, 8, 0.07, 0.1, 0.35);
      accord(t + 0.6, [76, 79, 84], [64, 67], 36, { tenue: true, dur: 0.9 });
      gc(t + 0.6, 0.7); cy(t + 0.6, 0.6);
    },
    // Mini-jeux : petit air sautillant, tuba qui rebondit.
    arcade(t) {
      const m = [[0, 72], [0.12, 76], [0.24, 79], [0.48, 76], [0.6, 79], [0.72, 84]];
      m.forEach(([d, n]) => tp(n, t + d, { vol: 0.5 }));
      [[0, 36], [0.24, 43], [0.48, 36], [0.72, 43]].forEach(([d, n]) => tu(n, t + d, { vol: 0.6 }));
      [0, 0.48].forEach((d) => gc(t + d, 0.4)); [0.24, 0.72].forEach((d) => cy(t + d, 0.25));
      accord(t + 0.96, [79, 84], [67, 72], 36, { dur: 0.5 }); cy(t + 0.96, 0.5); gc(t + 0.96, 0.7);
    },
    // Mime, fais deviner, chansons : roulement de tambour, puis « ta-daaa ! ».
    solo(t) {
      roulement(t, 20, 0.06, 0.1, 0.6);
      gc(t + 1.2, 0.9); cy(t + 1.2, 0.7);
      tp(67, t + 1.2); tp(64, t + 1.2, { vol: 0.35 }); tb(55, t + 1.2);
      accord(t + 1.4, [72, 76, 79], [60, 64, 67], 36, { tenue: true, dur: 1.0 });
    },
    // Réflexe : deux coups secs, et l'orchestre entier.
    reflexe(t) {
      accord(t, [72], [60], 36, { vol: 0.6 }); cc(t, 0.6);
      accord(t + 0.2, [72], [60], 36, { vol: 0.6 }); cc(t + 0.2, 0.6);
      accord(t + 0.4, [79, 84], [67, 72], 36, { dur: 0.5 }); gc(t + 0.4, 0.9); cy(t + 0.4, 0.6);
    },
    // Blind test : court et discret, pour laisser la place à l'extrait qui suit.
    blind(t) {
      tp(67, t, { vol: 0.4 }); tp(72, t + 0.15, { vol: 0.4 });
      accord(t + 0.3, [76], [64], 36, { vol: 0.45, dur: 0.4 }); cy(t + 0.3, 0.3); gc(t + 0.3, 0.5);
    },
    // Fin de partie : petite marche triomphale.
    fin(t) {
      const b = 0.3; // une croche
      const mel = [[67, 1], [67, 1], [72, 2], [76, 1], [74, 1], [72, 2], [74, 1], [76, 1], [79, 4]];
      let d = 0;
      mel.forEach(([m, l], i) => {
        const tenue = i === mel.length - 1;
        tp(m, t + d * b, tenue ? { tenue: true, dur: 1.2 } : {});
        tp(m - (m === 79 || m === 72 ? 5 : 3), t + d * b, tenue ? { tenue: true, dur: 1.2, vol: 0.35 } : { vol: 0.35 });
        d += l;
      });
      // Oum-pa : tuba et grosse caisse sur les temps, trombones et cymbale à contretemps.
      const basses = [36, 43, 36, 43, 41, 36];
      for (let i = 0; i < 5; i++) {
        const tt = t + i * 2 * b;
        tu(basses[i], tt, { vol: 0.7 }); gc(tt, 0.5);
        tb(i % 4 < 2 ? 60 : 59, tt + b, { vol: 0.35 }); tb(i % 4 < 2 ? 64 : 62, tt + b, { vol: 0.3 }); cy(tt + b, 0.2);
      }
      accord(t + 10 * b, [72, 76], [60, 64, 67], 36, { tenue: true, dur: 1.2 });
      gc(t + 10 * b, 0.9); cy(t + 10 * b, 0.8);
    },
  };
  const FAMILLE = {
    quiz: 'question', replique: 'question', stars: 'question', emoji: 'question', express: 'question', quidenous: 'question', onde: 'question', vf: 'vraifaux',
    bac: 'bac', couleur: 'couleurs', memoire: 'couleurs',
    intrus: 'arcade', paires: 'arcade', compte: 'arcade', touche: 'arcade', cherche: 'arcade',
    mime: 'solo', fais: 'solo', fredonne: 'solo', raconte: 'solo', reflexe: 'reflexe', blind: 'blind',
  };

  // Les jingles attendent les enregistrements (chargés dès le premier toucher), 1,5 s au plus.
  function quandPret(f) {
    if (!pret()) return;
    const demande = ctx.currentTime;
    const go = () => { if (pret() && ctx.currentTime - demande < 1.5) f(ctx.currentTime + 0.05); };
    if (!chargement) charger();
    if (Object.keys(tampons).length > 30) go(); else chargement.then(go);
  }
  function jingle(type) {
    const j = JINGLES[FAMILLE[type] || type] || JINGLES.question;
    quandPret(j);
  }

  // ---------- ambiance du chrono : la fanfare joue une marche ----------
  // 120 battements par minute (un temps = une demi-seconde), calée pour finir pile avec le chrono :
  // - d'abord un « oum-pa » tranquille (tuba et grosse caisse, trombones à contretemps) ;
  // - 10 dernières secondes : caisse claire, cymbales et coups de trompette ;
  // - 4 dernières : roulement qui s'emballe et trompettes qui montent à chaque seconde.
  // Programmée petit à petit (1 s d'avance) pour rester légère sur les téléphones.
  const GRILLE = [
    { b: [36, 43], acc: [60, 64] }, { b: [43, 38], acc: [59, 62] },
    { b: [36, 43], acc: [60, 64] }, { b: [41, 36], acc: [60, 65] },
  ];
  let susp = null;
  function suspense(finLocale) {
    stopSuspense();
    if (!pret()) return;
    if (!chargement) charger();
    const reste = (finLocale - Date.now()) / 1000;
    if (reste < 1) return;
    const bus = ctx.createGain();
    bus.connect(maitre);
    const s = { bus, fin: ctx.currentTime + reste, k: Math.floor(reste * 2), h: null };
    const programmer = () => {
      const limite = ctx.currentTime + 1.2;
      while (s.k >= 1) {
        const t = s.fin - s.k * 0.5;
        if (t > limite) break;
        if (t > ctx.currentTime + 0.02) temps(t, s.k, bus);
        s.k--;
      }
      if (s.k < 1) clearInterval(s.h);
    };
    s.h = setInterval(programmer, 300);
    susp = s;
    programmer();
  }
  // Un temps de la marche ; k = nombre de temps restants (20 = 10 s, 8 = 4 s).
  function temps(t, k, bus) {
    const mesure = Math.floor((k - 1) / 4), pos = (4 - (k % 4)) % 4; // pos 0 = premier temps de la mesure
    const g = GRILLE[mesure % 4];
    const fort = pos % 2 === 0; // temps 1 et 3 : « oum » ; temps 2 et 4 : « pa »
    if (k > 20) {
      if (fort) { tu(g.b[pos / 2], t, { vol: 0.55, bus }); gc(t, 0.3, bus); }
      else { g.acc.forEach((m) => tb(m, t, { vol: 0.22, bus })); cy(t, 0.12, bus); }
    } else {
      if (fort) { tu(g.b[pos / 2], t, { vol: 0.7, bus }); gc(t, 0.5, bus); }
      else { g.acc.forEach((m) => tb(m, t, { vol: 0.3, bus })); cy(t, 0.25, bus); }
      cc(t + 0.25, 0.18, bus);
      if (k > 8 && pos === 3) { tp(72, t + 0.25, { vol: 0.35, bus }); tp(76, t + 0.25, { vol: 0.25, bus }); }
      if (k <= 8) {
        cc(t + 0.125, 0.25 + 0.04 * (8 - k), bus); cc(t + 0.375, 0.25 + 0.04 * (8 - k), bus); cc(t, 0.3, bus);
        if (!fort) gc(t, 0.4, bus);
        if (k % 2 === 0) { const m = 67 + (8 - k); tp(m, t, { vol: 0.5, bus }); tp(m + 4, t, { vol: 0.35, bus }); }
      }
    }
  }
  function stopSuspense() {
    if (susp) {
      const s = susp; susp = null;
      clearInterval(s.h);
      try { s.bus.gain.setTargetAtTime(0, ctx.currentTime, 0.03); setTimeout(() => s.bus.disconnect(), 300); } catch (e) {}
    }
  }

  // Fin du chrono : trombone triste si le temps est écoulé, petit « ta-da » si tout le monde a répondu.
  function finChrono(tempsEcoule) {
    stopSuspense();
    if (!pret()) return;
    const t = ctx.currentTime + 0.03;
    if (tempsEcoule) {
      [[55, 0.32], [54, 0.32], [53, 0.32], [52, 1.2]].forEach(([m, d], i) =>
        tb(m, t + i * 0.34, { tenue: true, dur: d, vol: 1.3, vib: i === 3 ? 45 : 0 }));
      gc(t + 1.02, 0.4);
    } else {
      [72, 76, 79].forEach((m, i) => tp(m, t + i * 0.09, { vol: 0.75 }));
      tp(84, t + 0.27, { tenue: true, dur: 0.5, vol: 0.7 }); cy(t + 0.27, 0.4);
    }
  }

  function setMuet(v) {
    muet = !!v;
    try { localStorage.setItem('ofq-muet', muet ? '1' : '0'); } catch (e) {}
    if (muet) stopSuspense();
  }

  root.SONS = { jingle, suspense, stopSuspense, finChrono, setMuet, estMuet: () => muet, debloquer, charger: () => (contexte() ? charger() : Promise.resolve()), JINGLES: Object.keys(JINGLES) };
})(typeof window !== 'undefined' ? window : globalThis);
