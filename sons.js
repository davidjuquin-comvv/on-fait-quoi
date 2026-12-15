// Sons du jeu « Mauvais Perdant » : jingles d'annonce et musique du chrono.
// Tout vient d'un seul vrai morceau de fanfare (sons/fanfare.mp3, brass band, 125 BPM,
// licence Pixabay : utilisation libre et gratuite, même commerciale, sans attribution).
// Les jingles sont des mesures choisies du morceau ; pendant le chrono, le morceau est
// calé pour que son accord final tombe pile quand le temps arrive à 0.
(function (root) {
  'use strict';

  const FICHIER = 'sons/fanfare.mp3?v=1';
  const MESURE = 1.92;      // une mesure à 125 BPM
  const ACCORD_FINAL = 69.36; // moment de l'accord final dans le morceau (s)
  const BOUCLE = [0.24, 15.6]; // les 8 premières mesures, rejouées si le chrono est plus long que le morceau

  let ctx = null, maitre = null, morceau = null, chargement = null;
  let muet = false;
  try { muet = localStorage.getItem('ofq-muet') === '1'; } catch (e) {}

  function charger() {
    if (chargement || !ctx) return chargement;
    chargement = fetch(FICHIER)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('fanfare'))))
      .then((b) => new Promise((ok, ko) => ctx.decodeAudioData(b, ok, ko)))
      .then((buf) => { morceau = buf; })
      .catch(() => { chargement = null; }); // on réessaiera au prochain toucher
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
      maitre = ctx.createGain();
      maitre.gain.value = 0.9;
      maitre.connect(ctx.destination);
    }
    // « suspended » au départ, « interrupted » sur iPhone après un appel ou une mise en veille.
    if (ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => {});
    charger();
    return ctx;
  }

  // iPhone : Web Audio se tait quand le bouton silencieux est activé (iOS < 17), ou tant
  // qu'aucun son « média » ne joue. Un élément <audio> silencieux qui tourne en boucle fait
  // passer le téléphone en mode lecture média, comme pour une vidéo : nos sons sortent alors.
  let silence = null;
  function silenceEnBoucle() {
    if (!silence) {
      const sr = 8000, n = sr / 2, b = new ArrayBuffer(44 + n * 2), v = new DataView(b);
      const w = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
      w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true);
      v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true);
      v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
      silence = document.createElement('audio');
      silence.src = URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
      silence.loop = true;
      silence.setAttribute('playsinline', '');
      silence.setAttribute('aria-hidden', 'true');
    }
    if (silence.paused) { const p = silence.play(); if (p) p.catch(() => {}); }
  }
  function debloquer() {
    const c = contexte();
    if (!c) return;
    if (!muet) silenceEnBoucle();
    // Un son vide joué pendant le toucher suffit à débloquer iOS.
    const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource();
    s.buffer = b; s.connect(maitre); s.start(0);
  }
  if (root.addEventListener) ['pointerdown', 'touchend', 'keydown'].forEach((ev) => root.addEventListener(ev, debloquer, { passive: true }));

  function pret() { return !muet && contexte() && ctx.state === 'running'; }

  // Joue un passage du morceau : de `debut` pendant `duree` secondes, avec un fondu de sortie.
  function passage(t, debut, duree, o = {}) {
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = morceau;
    const fondu = o.fondu ?? 0.35, v = o.vol ?? 1;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.012);
    g.gain.setValueAtTime(v, t + duree - fondu);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    s.connect(g); g.connect(o.bus || maitre);
    s.start(t, debut, duree + 0.05);
    return s;
  }

  // ---------- jingles d'annonce : une mesure du morceau, qui retombe sur le temps suivant ----------
  // Début de chaque passage (en secondes dans le morceau, toujours sur un premier temps).
  const JINGLES = {
    question: 32.88, vraifaux: 9.84, bac: 54.0, couleurs: 38.64, arcade: 44.4,
    solo: 48.24, reflexe: 15.6, blind: 30.96, fin: 61.68,
  };
  const FAMILLE = {
    quiz: 'question', replique: 'question', stars: 'question', emoji: 'question', express: 'question', quidenous: 'question', onde: 'question', vf: 'vraifaux',
    bac: 'bac', couleur: 'couleurs', memoire: 'couleurs',
    intrus: 'arcade', paires: 'arcade', compte: 'arcade', touche: 'arcade', cherche: 'arcade',
    mime: 'solo', fais: 'solo', fredonne: 'solo', raconte: 'solo', reflexe: 'reflexe', blind: 'blind',
  };

  // Attend le morceau (chargé dès le premier toucher), 3 s au plus.
  function quandPret(f, limite = 3) {
    if (!pret()) return;
    if (silence) silenceEnBoucle(); // au cas où le téléphone l'aurait mis en pause
    const demande = ctx.currentTime;
    const go = () => { if (pret() && morceau && ctx.currentTime - demande < limite) f(ctx.currentTime + 0.03); };
    if (morceau) go(); else if (chargement) chargement.then(go);
  }
  function jingle(type) {
    const nom = FAMILLE[type] || type;
    const debut = JINGLES[nom] ?? JINGLES.question;
    quandPret((t) => {
      if (nom === 'fin') passage(t, debut, morceau.duration - debut, { fondu: 0.3 }); // les 4 dernières mesures, jusqu'à l'accord final
      else if (nom === 'blind') passage(t, debut, MESURE / 2 + 0.3, { vol: 0.8 }); // court : l'extrait du blind test suit
      else passage(t, debut, MESURE + 0.3);
    });
  }

  // ---------- musique du chrono ----------
  // Le morceau démarre au bon endroit pour que son accord final tombe pile à 0. Si le chrono
  // est plus long que le morceau, on rejoue le début en boucle avant. Plus discret au début,
  // le volume monte sur les 10 dernières secondes.
  let susp = null, jeton = 0;
  function suspense(finLocale) {
    stopSuspense();
    const moi = jeton;
    quandPret(() => {
      if (moi !== jeton) return; // la mission s'est terminée pendant le chargement
      const reste = (finLocale - Date.now()) / 1000;
      if (reste < 1) return;
      const t0 = ctx.currentTime + 0.03, fin = t0 + reste;
      const bus = ctx.createGain();
      bus.connect(maitre);
      bus.gain.setValueAtTime(0.0001, t0);
      bus.gain.exponentialRampToValueAtTime(0.55, t0 + 0.4);
      const monte = Math.max(t0 + 0.5, fin - 10);
      bus.gain.setValueAtTime(0.55, monte);
      bus.gain.linearRampToValueAtTime(1, fin - 0.5);
      const sources = [];
      const debut = ACCORD_FINAL - reste; // où démarrer dans le morceau
      if (debut >= 0) {
        const s = ctx.createBufferSource(); s.buffer = morceau; s.connect(bus);
        s.start(t0, debut); sources.push(s);
      } else {
        // Chrono plus long : boucle des 8 premières mesures, puis le morceau à partir de la mesure 1.
        const [a, b] = BOUCLE, L = b - a;
        const bascule = fin - (ACCORD_FINAL - a); // moment où le morceau principal démarre (sur a)
        const avance = bascule - t0;
        const s1 = ctx.createBufferSource(); s1.buffer = morceau; s1.loop = true; s1.loopStart = a; s1.loopEnd = b;
        s1.connect(bus); s1.start(t0, a + ((L - (avance % L)) % L)); s1.stop(bascule);
        const s2 = ctx.createBufferSource(); s2.buffer = morceau; s2.connect(bus); s2.start(bascule, a);
        sources.push(s1, s2);
      }
      susp = { bus, sources, fin };
    }, Infinity);
  }
  function stopSuspense(doux) {
    jeton++;
    if (!susp) return;
    const s = susp; susp = null;
    try {
      s.bus.gain.cancelScheduledValues(ctx.currentTime);
      s.bus.gain.setTargetAtTime(0, ctx.currentTime, doux ? 0.12 : 0.04);
      setTimeout(() => { s.sources.forEach((x) => { try { x.stop(); } catch (e) {} }); s.bus.disconnect(); }, 900);
    } catch (e) {}
  }

  // Fin du chrono. Temps écoulé : le morceau vient de finir sur son accord, on le laisse sonner.
  // Tout le monde a répondu avant : la musique s'efface et l'accord final retentit tout de suite.
  function finChrono(tempsEcoule) {
    if (!susp) return;
    if (tempsEcoule && ctx.currentTime >= susp.fin - 0.5) {
      const s = susp; susp = null;
      setTimeout(() => { s.sources.forEach((x) => { try { x.stop(); } catch (e) {} }); s.bus.disconnect(); }, 1500);
      return;
    }
    stopSuspense(true);
    if (pret() && morceau) passage(ctx.currentTime + 0.05, ACCORD_FINAL - 0.02, morceau.duration - ACCORD_FINAL + 0.02, { fondu: 0.25 });
  }

  function setMuet(v) {
    muet = !!v;
    try { localStorage.setItem('ofq-muet', muet ? '1' : '0'); } catch (e) {}
    if (muet) { stopSuspense(); if (silence) silence.pause(); }
  }

  root.SONS = {
    jingle, suspense, stopSuspense: () => stopSuspense(), finChrono, setMuet, estMuet: () => muet, debloquer,
    charger: () => (contexte() ? (charger() || Promise.resolve()) : Promise.resolve()), JINGLES: Object.keys(JINGLES),
  };
})(typeof window !== 'undefined' ? window : globalThis);
