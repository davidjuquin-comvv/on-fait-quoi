// Sons du jeu « Mauvais Perdant » : jingles d'annonce et suspense du chrono.
// Style électro / trap : basses 808, synthés larges, risers, charlestons en rafale.
// Tout est fabriqué en direct avec Web Audio (oscillateurs et bruit) : aucun fichier,
// aucun extrait existant, donc aucun droit d'auteur. Mélodies et rythmes originaux.
(function (root) {
  'use strict';

  let ctx = null, maitre = null, reverb = null, suspenseBus = null;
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
      // Compresseur en sortie : son plus « gros » et pas de saturation sur les petits haut-parleurs.
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.15;
      maitre = ctx.createGain();
      maitre.gain.value = 0.5;
      maitre.connect(comp); comp.connect(ctx.destination);
      // Réverbération : réponse impulsionnelle fabriquée (bruit qui s'éteint).
      reverb = ctx.createConvolver();
      const n = Math.floor(ctx.sampleRate * 1.6), ir = ctx.createBuffer(2, n, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = ir.getChannelData(c);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
      }
      reverb.buffer = ir;
      const rg = ctx.createGain(); rg.gain.value = 0.35;
      reverb.connect(rg); rg.connect(comp);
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

  // Envoie un nœud vers la sortie (ou un bus), avec une part de réverbération.
  function sortie(noeud, o) {
    noeud.connect(o.bus || maitre);
    if (o.rev) { const g = ctx.createGain(); g.gain.value = o.rev; noeud.connect(g); g.connect(reverb); }
  }
  function enveloppe(g, t, v, a, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }

  let saturation = null;
  function sature() {
    if (!saturation) {
      saturation = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; saturation[i] = Math.tanh(x * 3); }
    }
    const w = ctx.createWaveShaper(); w.curve = saturation; return w;
  }

  // Basse 808 : sinus saturé, attaque qui claque, longue tenue, glissé possible.
  function b808(t, midi, dur, o = {}) {
    const osc = ctx.createOscillator(), g = ctx.createGain(), w = sature(), f = ctx.createBiquadFilter();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(F(midi + 12), t);
    osc.frequency.exponentialRampToValueAtTime(F(midi), t + 0.04);
    if (o.glisse) osc.frequency.exponentialRampToValueAtTime(F(midi + o.glisse), t + (o.glisseEn || dur * 0.8));
    f.type = 'lowpass'; f.frequency.value = 900;
    const v = o.vol ?? 0.5;
    g.gain.setValueAtTime(v, t);
    g.gain.setValueAtTime(v, t + dur * 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(w); w.connect(f); f.connect(g); sortie(g, o);
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  // Grosse caisse électro : sinus qui tombe très vite + petit clic.
  function kick(t, o = {}) {
    const osc = ctx.createOscillator(), g = ctx.createGain();
    const v = o.vol ?? 0.8;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(o.haut || 180, t);
    osc.frequency.exponentialRampToValueAtTime(o.bas || 42, t + 0.09);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (o.dur || 0.35));
    osc.connect(g); sortie(g, o);
    osc.start(t); osc.stop(t + 0.4);
    bruit(t, 0.012, { filtre: 'highpass', freq: 3000, vol: v * 0.25, attaque: 0.001, bus: o.bus });
  }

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
    if (o.monte) { // montée progressive (riser)
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + dur);
      g.gain.setValueAtTime(0.0001, t + dur + 0.01);
    } else enveloppe(g, t, v, o.attaque ?? 0.003, dur);
    s.connect(f); f.connect(g); sortie(g, o);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  const hat = (t, vol = 0.09, o = {}) => bruit(t, o.dur || 0.035, { filtre: 'highpass', freq: 8000, vol, attaque: 0.001, ...o });
  // Clap : trois petites rafales de bruit rapprochées, avec réverbération.
  function clap(t, vol = 0.3, o = {}) {
    [0, 0.011, 0.022].forEach((d) => bruit(t + d, 0.02, { freq: 1400, q: 1.2, vol, attaque: 0.001, bus: o.bus }));
    bruit(t + 0.03, 0.18, { freq: 1300, q: 1, vol: vol * 0.7, rev: 0.6, bus: o.bus });
  }
  // Rafale de charleston (roulement trap) : n coups espacés de pas secondes.
  function roulement(t, n, pas, vol = 0.07, o = {}) {
    for (let i = 0; i < n; i++) hat(t + i * pas, vol * (0.6 + 0.4 * i / n), o);
  }

  // Synthé large : plusieurs dents de scie désaccordées dans un filtre qui s'ouvre.
  function synth(t, notes, dur, o = {}) {
    const f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'lowpass'; f.Q.value = o.q ?? 2;
    f.frequency.setValueAtTime(o.filtreDe || 600, t);
    f.frequency.exponentialRampToValueAtTime(o.filtreA || 5000, t + (o.ouverture || 0.08));
    f.frequency.exponentialRampToValueAtTime(o.filtreFin || 800, t + dur);
    enveloppe(g, t, o.vol ?? 0.12, o.attaque ?? 0.005, dur);
    f.connect(g); sortie(g, o);
    const voix = o.voix || [-12, 0, 12];
    notes.forEach((n) => voix.forEach((d) => {
      const osc = ctx.createOscillator();
      osc.type = o.type || 'sawtooth';
      osc.frequency.setValueAtTime(F(n), t);
      if (o.glisse) osc.frequency.exponentialRampToValueAtTime(F(n + o.glisse), t + dur);
      osc.detune.value = d + (Math.random() * 6 - 3);
      osc.connect(f); osc.start(t); osc.stop(t + dur + 0.05);
    }));
  }
  // Pluck : note courte et brillante, façon marimba électro.
  const pluck = (t, midi, o = {}) => synth(t, [midi], o.dur || 0.25,
    { voix: [-6, 6], filtreDe: 4000, filtreA: 7000, ouverture: 0.005, filtreFin: 400, vol: o.vol ?? 0.1, rev: o.rev ?? 0.4, type: o.type || 'sawtooth', bus: o.bus });
  // Riser : bruit + dent de scie qui montent, pour faire monter la tension avant l'impact.
  function riser(t, dur, vol = 0.15, o = {}) {
    bruit(t, dur, { filtre: 'bandpass', freq: 400, freqFin: 9000, q: 1.5, vol, monte: true, bus: o.bus });
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(F(o.de ?? 48), t);
    osc.frequency.exponentialRampToValueAtTime(F(o.a ?? 84), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * 0.25, t + dur); g.gain.setValueAtTime(0.0001, t + dur + 0.01);
    osc.connect(g); sortie(g, o); osc.start(t); osc.stop(t + dur + 0.02);
  }
  // Impact : grosse caisse + basse + souffle qui retombe.
  function impact(t, midi = 33, o = {}) {
    kick(t, { vol: 0.9 });
    b808(t, midi, o.dur || 0.9, { vol: 0.45, glisse: o.glisse });
    bruit(t, 0.7, { filtre: 'lowpass', freq: 8000, freqFin: 200, vol: 0.12, rev: 0.5 });
  }

  // ---------- jingles d'annonce (moins de 2,5 s : l'écran d'annonce dure 4 s) ----------
  const JINGLES = {
    // Culture générale, emojis, qui de nous… : montée, impact et accord mineur, puis un « ? » en pluck.
    question(t) {
      riser(t, 0.55, 0.14);
      roulement(t + 0.25, 8, 0.0375, 0.07);
      impact(t + 0.6, 33);
      synth(t + 0.6, [57, 60, 64, 67, 71], 0.9, { vol: 0.07, rev: 0.4 }); // la mineur 9
      clap(t + 0.6, 0.25);
      [76, 79, 83, 88].forEach((n, i) => pluck(t + 0.95 + i * 0.09, n, { vol: 0.09 }));
    },
    // Vrai ou faux : deux stabs qui se répondent (haut / bas) sur un battement trap.
    vraifaux(t) {
      kick(t); synth(t, [69, 72, 76], 0.18, { vol: 0.09, filtreFin: 2000 });
      hat(t + 0.15); hat(t + 0.225);
      clap(t + 0.3, 0.2); synth(t + 0.3, [62, 65, 69], 0.18, { vol: 0.09, filtreFin: 2000 });
      roulement(t + 0.45, 6, 0.025, 0.06);
      impact(t + 0.6, 38, { glisse: -5, dur: 1 });
      synth(t + 0.6, [62, 69, 74, 77], 0.8, { vol: 0.07, rev: 0.4 });
    },
    // Petit bac : touches de clavier qui bégaient, puis le drop.
    bac(t) {
      for (let i = 0; i < 10; i++) bruit(t + i * 0.07 + (i % 3) * 0.008, 0.02, { freq: 2500 + (i % 4) * 700, q: 5, vol: 0.25, attaque: 0.001 });
      pluck(t + 0.75, 84, { vol: 0.1, type: 'square' }); pluck(t + 0.82, 91, { vol: 0.08, type: 'square' });
      riser(t + 0.4, 0.55, 0.12);
      impact(t + 1.0, 31, { glisse: 7, dur: 1.1 });
      clap(t + 1.0, 0.3);
      synth(t + 1.0, [55, 59, 62, 66], 1.0, { vol: 0.08, rev: 0.45 }); // sol majeur 7
      roulement(t + 1.25, 6, 0.04, 0.06); hat(t + 1.6); hat(t + 1.75);
    },
    // Jeux de couleurs : arpège scintillant qui monte, accord majeur 7 aérien.
    couleurs(t) {
      const notes = [60, 64, 67, 71, 72, 76, 79, 83, 84, 88];
      notes.forEach((n, i) => pluck(t + i * 0.06, n, { vol: 0.08, rev: 0.6, dur: 0.3 }));
      kick(t + 0.6, { vol: 0.6 }); b808(t + 0.6, 36, 0.9, { vol: 0.35 });
      synth(t + 0.6, [60, 64, 67, 71, 74], 1.2, { vol: 0.06, attaque: 0.08, rev: 0.6, filtreDe: 1500, filtreA: 6000, ouverture: 0.4, filtreFin: 1500 });
      [91, 95, 98, 100].forEach((n, i) => pluck(t + 0.9 + i * 0.12, n, { vol: 0.05, rev: 0.7, type: 'triangle' }));
    },
    // Mini-jeux : arpège carré façon jeu vidéo, sur une basse électro qui glisse.
    arcade(t) {
      [72, 75, 79, 84, 79, 84, 87, 91].forEach((n, i) => pluck(t + i * 0.07, n, { vol: 0.07, type: 'square', rev: 0.2, dur: 0.12 }));
      kick(t); hat(t + 0.14); kick(t + 0.28, { vol: 0.6 }); hat(t + 0.42);
      impact(t + 0.56, 36, { glisse: -12, dur: 0.8 });
      clap(t + 0.56, 0.25);
      synth(t + 0.56, [60, 63, 67, 70], 0.6, { vol: 0.07, type: 'square', filtreFin: 1500 });
    },
    // Mime, fais deviner, chansons : roulement trap qui accélère, puis gros drop.
    solo(t) {
      roulement(t, 4, 0.12, 0.08); roulement(t + 0.48, 6, 0.06, 0.09); roulement(t + 0.84, 10, 0.03, 0.1);
      for (let i = 0; i < 8; i++) clap(t + 0.2 + i * 0.1, 0.04 + i * 0.015);
      riser(t, 1.15, 0.16, { de: 40, a: 88 });
      impact(t + 1.15, 29, { dur: 1.2 });
      clap(t + 1.15, 0.35);
      synth(t + 1.15, [53, 57, 60, 64], 1.1, { vol: 0.08, rev: 0.5 }); // fa majeur 7
    },
    // Réflexe : laser, bégaiement, impact sec.
    reflexe(t) {
      const laser = { voix: [0], glisse: -36, vol: 0.12, filtreDe: 8000, filtreA: 8000, filtreFin: 2000 };
      synth(t, [96], 0.25, laser);
      synth(t + 0.25, [96], 0.25, laser);
      for (let i = 0; i < 6; i++) bruit(t + 0.5 + i * 0.03, 0.02, { freq: 5000, q: 2, vol: 0.18, attaque: 0.001 });
      impact(t + 0.7, 36, { dur: 0.6 });
      clap(t + 0.7, 0.3);
    },
    // Blind test : platine qui démarre (court, pour ne pas gêner l'extrait qui suit).
    blind(t) {
      synth(t, [55, 62, 67], 0.6, { glisse: 12, vol: 0.06, filtreDe: 300, filtreA: 3000, ouverture: 0.55, filtreFin: 3000 });
      bruit(t + 0.2, 0.25, { freq: 700, freqFin: 2500, q: 5, vol: 0.18 }); // scratch
      bruit(t + 0.45, 0.15, { freq: 2500, freqFin: 900, q: 5, vol: 0.15 });
      impact(t + 0.65, 31, { dur: 0.7 });
      [79, 83, 86].forEach((n, i) => pluck(t + 0.65 + i * 0.08, n, { vol: 0.07 }));
    },
    // Fin de partie : petit beat trap victorieux avec accords.
    fin(t) {
      const b = 0.15; // une double-croche à 100 BPM
      const acc = [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 65], [55, 59, 62, 67]];
      const basse = [36, 33, 29, 31];
      acc.forEach((a, i) => {
        const tt = t + i * 4 * b;
        synth(tt, a, 4 * b, { vol: 0.06, rev: 0.4, filtreFin: 1500 });
        b808(tt, basse[i], 4 * b, { vol: 0.4 });
        kick(tt, { vol: 0.7 });
        if (i % 2) clap(tt, 0.25);
        roulement(tt + b, i === 3 ? 8 : 3, i === 3 ? b / 3 : b, 0.06);
      });
      impact(t + 16 * b, 36, { dur: 1 });
      synth(t + 16 * b, [60, 64, 67, 72, 76], 1.0, { vol: 0.07, rev: 0.6 });
      clap(t + 16 * b, 0.35);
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
  // Beat trap calé sur le chrono (un temps = une seconde) :
  // - au début, charleston discret et une basse 808 sombre toutes les 2 secondes ;
  // - 10 dernières secondes : grosse caisse, charlestons plus serrés, riser qui monte ;
  // - 5 dernières : rafales de charleston, bip qui monte à chaque seconde.
  // Tout est programmé d'avance sur l'horloge audio, et coupé d'un coup si la mission finit plus tôt.
  function suspense(finLocale) {
    stopSuspense();
    if (!pret()) return;
    const reste = (finLocale - Date.now()) / 1000;
    if (reste < 1) return;
    suspenseBus = ctx.createGain();
    suspenseBus.connect(maitre);
    const bus = suspenseBus, t0 = ctx.currentTime;
    const fin = t0 + reste;
    const basses = [33, 33, 36, 31]; // la, la, do, sol : boucle sombre
    for (let k = Math.floor(reste); k >= 1; k--) {
      const t = fin - k;
      if (t < t0 + 0.05) continue;
      if (k > 10) {
        hat(t, 0.06, { bus }); hat(t + 0.5, 0.04, { bus });
        if (k % 4 === 2) hat(t + 0.75, 0.03, { bus });
        if (k % 2 === 0) b808(t, basses[(k / 2) % 4], 1.8, { vol: 0.2, bus });
        if (k % 4 === 0) clap(t + 0.5, 0.1, { bus });
      } else if (k > 5) {
        kick(t, { vol: 0.6, bus });
        for (let i = 0; i < 4; i++) hat(t + i * 0.25, 0.06 + (i % 2) * 0.02, { bus });
        clap(t + 0.5, 0.18, { bus });
        b808(t, 33, 0.95, { vol: 0.32, bus });
      } else {
        kick(t, { vol: 0.75, bus }); kick(t + 0.5, { vol: 0.5, bus });
        roulement(t, k <= 2 ? 16 : 8, k <= 2 ? 1 / 16 : 1 / 8, 0.08, { bus });
        clap(t + 0.5, 0.22, { bus });
        b808(t, 33 + (5 - k), 0.95, { vol: 0.35, bus });
        pluck(t, 81 + 2 * (5 - k), { vol: 0.1, type: 'square', rev: 0.3, bus });
      }
    }
    // Montée de tension sur les 10 dernières secondes.
    const debut = Math.max(t0 + 0.05, fin - 10);
    if (fin - debut > 1) riser(debut, fin - debut - 0.05, 0.07, { bus, de: 36, a: 72 });
  }
  function stopSuspense() {
    if (suspenseBus) {
      const b = suspenseBus; suspenseBus = null;
      try { b.gain.setTargetAtTime(0, ctx.currentTime, 0.02); setTimeout(() => b.disconnect(), 200); } catch (e) {}
    }
  }

  // Fin du chrono : basse qui s'effondre « temps écoulé », ou petit accord brillant si tout le monde a répondu à temps.
  function finChrono(tempsEcoule) {
    stopSuspense();
    if (!pret()) return;
    const t = ctx.currentTime + 0.02;
    if (tempsEcoule) {
      kick(t, { vol: 0.9 });
      b808(t, 40, 0.9, { vol: 0.55, glisse: -14, glisseEn: 0.8 });
      synth(t, [52, 55, 58], 0.7, { vol: 0.09, glisse: -7, filtreFin: 300 });
      bruit(t, 0.6, { filtre: 'lowpass', freq: 6000, freqFin: 150, vol: 0.15 });
    } else {
      [84, 88, 91, 96].forEach((n, i) => pluck(t + i * 0.05, n, { vol: 0.16, rev: 0.6, dur: 0.4 }));
      kick(t, { vol: 0.5 });
    }
  }

  function setMuet(v) {
    muet = !!v;
    try { localStorage.setItem('ofq-muet', muet ? '1' : '0'); } catch (e) {}
    if (muet) stopSuspense();
  }

  root.SONS = { jingle, suspense, stopSuspense, finChrono, setMuet, estMuet: () => muet, debloquer, JINGLES: Object.keys(JINGLES) };
})(typeof window !== 'undefined' ? window : globalThis);
