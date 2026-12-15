// Sons du jeu « Mauvais Perdant » : jingles d'annonce et suspense du chrono.
// Tout est fabriqué en direct avec Web Audio (oscillateurs et bruit) : aucun fichier,
// aucun extrait existant, donc aucun droit d'auteur. Mélodies originales.
(function (root) {
  'use strict';

  let ctx = null, maitre = null, suspenseBus = null;
  let muet = false;
  try { muet = localStorage.getItem('ofq-muet') === '1'; } catch (e) {}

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
      // Un compresseur léger évite que les sons saturent sur les petits haut-parleurs.
      const comp = ctx.createDynamicsCompressor();
      maitre.connect(comp); comp.connect(ctx.destination);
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

  // ---------- instruments ----------
  const F = (n) => 440 * Math.pow(2, (n - 69) / 12); // numéro MIDI -> fréquence

  function note(t, midi, dur, o = {}) {
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'triangle';
    osc.frequency.setValueAtTime(F(midi), t);
    if (o.glisse) osc.frequency.exponentialRampToValueAtTime(F(midi + o.glisse), t + dur);
    if (o.detune) osc.detune.value = o.detune;
    const v = o.vol ?? 0.25, a = o.attaque ?? 0.008;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(o.bus || maitre);
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  // Note « grasse » : deux oscillateurs légèrement désaccordés.
  function gros(t, midi, dur, o = {}) {
    note(t, midi, dur, { ...o, detune: -7 });
    note(t, midi, dur, { ...o, detune: 7 });
  }
  function accord(t, notes, dur, o = {}) { notes.forEach((n) => note(t, n, dur, o)); }

  let bruitBuf = null;
  function bruit(t, dur, o = {}) {
    if (!bruitBuf) {
      bruitBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = bruitBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = bruitBuf; s.loop = true;
    f.type = o.filtre || 'bandpass';
    f.frequency.setValueAtTime(o.freq || 3000, t);
    if (o.freqFin) f.frequency.exponentialRampToValueAtTime(o.freqFin, t + dur);
    f.Q.value = o.q ?? 1;
    const v = o.vol ?? 0.2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (o.attaque ?? 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(o.bus || maitre);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  // Grosse caisse : sinus qui tombe vite.
  function boum(t, o = {}) {
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(o.haut || 150, t);
    osc.frequency.exponentialRampToValueAtTime(o.bas || 45, t + 0.12);
    g.gain.setValueAtTime(o.vol ?? 0.6, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (o.dur || 0.28));
    osc.connect(g); g.connect(o.bus || maitre);
    osc.start(t); osc.stop(t + 0.35);
  }
  const caisse = (t, vol = 0.18) => bruit(t, 0.12, { freq: 1800, q: 0.7, vol });
  const cymbale = (t, dur = 0.9, vol = 0.12) => bruit(t, dur, { filtre: 'highpass', freq: 6000, vol });
  const clic = (t, vol = 0.15, freq = 4000, bus) => bruit(t, 0.025, { freq, q: 4, vol, attaque: 0.001, bus });

  // ---------- jingles d'annonce (moins de 2,5 s : l'écran d'annonce dure 4 s) ----------
  const JINGLES = {
    // Culture générale, vrai ou faux, emojis… : la question arrive.
    question(t) {
      boum(t);
      [60, 64, 67, 72].forEach((n, i) => gros(t + i * 0.09, n, 0.3, { type: 'square', vol: 0.07 }));
      accord(t + 0.4, [72, 76, 79], 0.9, { vol: 0.12 });
      note(t + 0.4, 84, 0.25, { type: 'sine', vol: 0.12, glisse: 7 }); // petit « ? » qui monte
      note(t + 0.62, 91, 0.35, { type: 'sine', vol: 0.1, glisse: 5 });
      cymbale(t + 0.4, 0.8, 0.08);
    },
    // Vrai ou faux : deux tons qui se répondent.
    vraifaux(t) {
      gros(t, 67, 0.25, { type: 'square', vol: 0.08 });
      gros(t + 0.22, 60, 0.25, { type: 'square', vol: 0.08 });
      gros(t + 0.5, 67, 0.2, { type: 'square', vol: 0.08 });
      gros(t + 0.68, 72, 0.6, { type: 'square', vol: 0.09 });
      boum(t + 0.68); cymbale(t + 0.68, 0.7, 0.08);
    },
    // Petit bac : machine à écrire, sonnette de chariot, puis fanfare.
    bac(t) {
      for (let i = 0; i < 9; i++) clic(t + i * 0.085 + Math.random() * 0.02, 0.22, 2500 + Math.random() * 1500);
      note(t + 0.82, 96, 0.5, { type: 'sine', vol: 0.18 }); // « ding ! »
      note(t + 0.82, 103, 0.4, { type: 'sine', vol: 0.06 });
      [65, 69, 72].forEach((n, i) => gros(t + 1.05 + i * 0.1, n, 0.2, { type: 'sawtooth', vol: 0.05 }));
      accord(t + 1.35, [65, 69, 72, 77], 0.9, { type: 'sawtooth', vol: 0.04 });
      boum(t + 1.35); cymbale(t + 1.35);
    },
    // Jeux de couleurs : arc-en-ciel de notes qui montent puis scintillent.
    couleurs(t) {
      const gamme = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];
      gamme.forEach((n, i) => note(t + i * 0.055, n, 0.35, { type: 'sine', vol: 0.2 }));
      boum(t);
      [88, 91, 96, 91, 96, 100].forEach((n, i) => note(t + 0.7 + i * 0.07, n, 0.25, { type: 'sine', vol: 0.06 }));
      accord(t + 0.7, [72, 76, 79, 84], 1.1, { vol: 0.08, attaque: 0.05 });
    },
    // Mini-jeux : petite musique de console 8 bits.
    arcade(t) {
      const m = [72, 76, 79, 84, 79, 84, 88];
      m.forEach((n, i) => note(t + i * 0.075, n, 0.09, { type: 'square', vol: 0.07 }));
      note(t + 0.6, 91, 0.5, { type: 'square', vol: 0.07, glisse: -12 });
      note(t + 0.6, 48, 0.45, { type: 'square', vol: 0.07 });
      boum(t + 0.6, { vol: 0.4 });
    },
    // Mime, fais deviner, chansons : roulement de tambour puis coup de cymbale.
    solo(t) {
      for (let i = 0; i < 18; i++) caisse(t + i * 0.055, 0.05 + i * 0.008);
      boum(t + 1.0, { vol: 0.7 }); cymbale(t + 1.0, 1.2, 0.16);
      accord(t + 1.0, [62, 66, 69, 74], 0.9, { type: 'sawtooth', vol: 0.04 });
    },
    // Réflexe : éclair électrique.
    reflexe(t) {
      note(t, 96, 0.35, { type: 'sawtooth', vol: 0.08, glisse: -36 });
      note(t + 0.3, 96, 0.35, { type: 'sawtooth', vol: 0.08, glisse: -36 });
      bruit(t + 0.6, 0.3, { freq: 8000, freqFin: 800, q: 2, vol: 0.18 });
      boum(t + 0.6);
    },
    // Blind test : disque qui se lance (court, pour ne pas gêner l'extrait qui suit).
    blind(t) {
      bruit(t, 0.35, { freq: 600, freqFin: 3000, q: 6, vol: 0.25 });
      bruit(t + 0.35, 0.3, { freq: 3000, freqFin: 500, q: 6, vol: 0.2 });
      [67, 71, 74, 79].forEach((n, i) => note(t + 0.7 + i * 0.08, n, 0.3, { vol: 0.1 }));
      boum(t + 0.7);
    },
    // Fin de partie : fanfare du podium.
    fin(t) {
      const m = [[67, 0, .15], [67, .15, .15], [67, .3, .15], [72, .45, .6], [71, 1.1, .15], [72, 1.25, .15], [76, 1.4, 1.2]];
      m.forEach(([n, d, l]) => gros(t + d, n, l, { type: 'sawtooth', vol: 0.05 }));
      accord(t + 1.4, [60, 64, 67], 1.2, { vol: 0.1 });
      boum(t + 0.45); boum(t + 1.4); cymbale(t + 1.4, 1.5, 0.14);
    },
  };
  const FAMILLE = {
    quiz: 'question', replique: 'question', stars: 'question', emoji: 'question', express: 'question', quidenous: 'question', onde: 'question', vf: 'vraifaux',
    bac: 'bac', couleur: 'couleurs', memoire: 'couleurs',
    intrus: 'arcade', paires: 'arcade', compte: 'arcade', touche: 'arcade', cherche: 'arcade',
    mime: 'solo', fais: 'solo', fredonne: 'solo', raconte: 'solo', reflexe: 'reflexe', blind: 'blind',
  };

  function jingle(type) {
    if (!pret()) return;
    const j = JINGLES[FAMILLE[type] || type] || JINGLES.question;
    j(ctx.currentTime + 0.05);
  }

  // ---------- suspense du chrono ----------
  // Tic-tac discret tout le long, qui s'affirme dans les 10 dernières secondes (avec un
  // cœur qui bat), puis des bips aigus dans les 5 dernières. Tout est programmé d'avance
  // sur l'horloge audio, et coupé d'un coup si la mission se termine plus tôt.
  function suspense(finLocale) {
    stopSuspense();
    if (!pret()) return;
    const reste = (finLocale - Date.now()) / 1000;
    if (reste < 1) return;
    suspenseBus = ctx.createGain();
    suspenseBus.connect(maitre);
    const bus = suspenseBus, t0 = ctx.currentTime;
    for (let k = Math.floor(reste); k >= 1; k--) {
      const t = t0 + reste - k;
      if (t < t0 + 0.05) continue;
      if (k > 10) {
        // tic… tac… (petit bloc de bois)
        note(t, k % 2 ? 84 : 79, 0.07, { type: 'sine', vol: 0.16, attaque: 0.002, bus });
        clic(t, 0.12, k % 2 ? 2600 : 1900, bus);
        // et un battement sourd toutes les 2 secondes
        if (k % 2 === 0) boum(t, { vol: 0.18, haut: 80, bas: 40, bus });
      } else if (k > 5) {
        bruit(t, 0.035, { freq: k % 2 ? 2800 : 2100, q: 6, vol: 0.14, attaque: 0.001, bus });
        boum(t, { vol: 0.35, haut: 90, bas: 40, bus }); boum(t + 0.22, { vol: 0.22, haut: 80, bas: 40, bus });
        note(t, 45, 0.9, { type: 'sawtooth', vol: 0.025 + (10 - k) * 0.006, bus });
      } else {
        note(t, 81 + (5 - k), 0.14, { type: 'square', vol: 0.07, bus });
        boum(t, { vol: 0.45, haut: 100, bas: 40, bus }); boum(t + 0.2, { vol: 0.3, haut: 90, bas: 40, bus });
        note(t, 45 + (5 - k), 0.95, { type: 'sawtooth', vol: 0.05, bus });
        if (k <= 3) note(t + 0.5, 81 + (5 - k), 0.1, { type: 'square', vol: 0.05, bus });
      }
    }
  }
  function stopSuspense() {
    if (suspenseBus) {
      const b = suspenseBus; suspenseBus = null;
      try { b.gain.setTargetAtTime(0, ctx.currentTime, 0.02); setTimeout(() => b.disconnect(), 200); } catch (e) {}
    }
  }

  // Fin du chrono : buzzer « temps écoulé », ou « ding » si tout le monde a répondu à temps.
  function finChrono(tempsEcoule) {
    stopSuspense();
    if (!pret()) return;
    const t = ctx.currentTime + 0.02;
    if (tempsEcoule) {
      note(t, 43, 0.8, { type: 'sawtooth', vol: 0.3 });
      note(t, 44, 0.8, { type: 'square', vol: 0.18 });
      note(t, 50, 0.8, { type: 'sawtooth', vol: 0.15, glisse: -3 });
      boum(t, { vol: 0.5 });
    } else {
      note(t, 84, 0.5, { type: 'sine', vol: 0.22 });
      note(t + 0.1, 88, 0.6, { type: 'sine', vol: 0.22 });
    }
  }

  function setMuet(v) {
    muet = !!v;
    try { localStorage.setItem('ofq-muet', muet ? '1' : '0'); } catch (e) {}
    if (muet) stopSuspense();
  }

  root.SONS = { jingle, suspense, stopSuspense, finChrono, setMuet, estMuet: () => muet, debloquer, JINGLES: Object.keys(JINGLES) };
})(typeof window !== 'undefined' ? window : globalThis);
