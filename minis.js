// Écrans tactiles des mini-jeux. Chaque mini-jeu se monte dans un élément, joue en local
// et appelle done({ ok, ms, score }) une seule fois. Il renvoie une fonction de nettoyage.
(function () {
  'use strict';
  const COULEURS = [
    { nom: 'rouge', c: '#e53935' }, { nom: 'bleu', c: '#1e6fe5' },
    { nom: 'vert', c: '#2e9e48' }, { nom: 'violet', c: '#8e24aa' },
  ];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function base(el, done) {
    const t0 = performance.now();
    const timers = new Set();
    let fini = false;
    return {
      t0,
      el,
      now: () => performance.now() - t0,
      later(fn, ms) { const h = setTimeout(() => { timers.delete(h); fn(); }, ms); timers.add(h); return h; },
      finish(r) { if (fini) return; fini = true; timers.forEach(clearTimeout); done(r); },
      get fini() { return fini; },
      stop() { fini = true; timers.forEach(clearTimeout); },
    };
  }

  const MINIS = {
    intrus(el, d, done) {
      const g = base(el, done);
      let penal = 0;
      el.innerHTML = `<div class="mg-grid g4">${d.grid.map((e, i) => `<button class="mg-cell emo" data-i="${i}" aria-label="Case ${i + 1}">${esc(e)}</button>`).join('')}</div>
        <p class="muted mg-info" id="mg-info"></p>`;
      el.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => {
        if (g.fini) return;
        if (Number(b.dataset.i) === d.pos) { b.classList.add('bon'); g.finish({ ok: true, ms: Math.round(g.now() + penal) }); }
        else { penal += 2000; b.classList.add('faux'); b.disabled = true; el.querySelector('#mg-info').textContent = 'Raté : +2 s'; }
      }));
      return { stop: g.stop, partiel: () => ({ ok: false }) };
    },

    couleur(el, d, done) {
      const g = base(el, done);
      let i = 0, penal = 0;
      const draw = () => {
        const t = d.tours[i];
        el.innerHTML = `<div class="card mg-mot" style="color:${COULEURS[t.encre].c}">${esc(t.mot)}</div>
          <div class="mg-grid g2">${COULEURS.map((c, k) => `<button class="mg-cell coul" data-k="${k}" style="background:${c.c}" aria-label="${c.nom}"></button>`).join('')}</div>
          <p class="muted mg-info">Mot ${i + 1} / ${d.tours.length}${penal ? ' · pénalités : ' + penal / 1000 + ' s' : ''}</p>`;
        el.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => {
          if (g.fini) return;
          if (Number(b.dataset.k) !== t.encre) penal += 1000;
          i++;
          if (i >= d.tours.length) g.finish({ ok: true, ms: Math.round(g.now() + penal) });
          else draw();
        }));
      };
      draw();
      return { stop: g.stop, partiel: () => ({ ok: false }) };
    },

    memoire(el, d, done) {
      const g = base(el, done);
      let n = 3, saisie = 0, ecoute = false;
      el.innerHTML = `<p class="mg-titre" id="mg-etat">Regarde bien…</p>
        <div class="mg-grid g2">${COULEURS.map((c, k) => `<button class="mg-cell coul mem" data-k="${k}" style="background:${c.c}" aria-label="${c.nom}"></button>`).join('')}</div>
        <p class="muted mg-info" id="mg-info">Niveau : ${n} couleurs</p>`;
      const btns = [...el.querySelectorAll('[data-k]')];
      const etat = el.querySelector('#mg-etat'), info = el.querySelector('#mg-info');
      const flash = (k, ms) => { btns[k].classList.add('on'); g.later(() => btns[k].classList.remove('on'), ms); };
      const montrer = () => {
        ecoute = false; saisie = 0;
        etat.textContent = 'Regarde bien…';
        info.textContent = 'Niveau : ' + n + ' couleurs';
        for (let j = 0; j < n; j++) g.later(() => flash(d.suite[j], 420), 700 + j * 650);
        g.later(() => { ecoute = true; etat.textContent = 'À toi !'; }, 700 + n * 650);
      };
      btns.forEach((b) => (b.onclick = () => {
        if (!ecoute || g.fini) return;
        const k = Number(b.dataset.k);
        flash(k, 180);
        if (k !== d.suite[saisie]) { etat.textContent = 'Raté !'; g.finish({ ok: true, score: n - 1 }); return; }
        saisie++;
        if (saisie === n) {
          if (n >= d.suite.length) { g.finish({ ok: true, score: n }); return; }
          n++; ecoute = false; etat.textContent = 'Bravo !';
          g.later(montrer, 600);
        }
      }));
      montrer();
      return { stop: g.stop, partiel: () => ({ ok: true, score: n - 1 }) };
    },

    paires(el, d, done) {
      const g = base(el, done);
      const vu = new Set();
      let ouvertes = [], bloque = false;
      el.innerHTML = `<div class="mg-grid g4">${d.cartes.map((e, i) => `<button class="mg-cell emo dos" data-i="${i}" aria-label="Carte ${i + 1}"><span>${esc(e)}</span></button>`).join('')}</div>
        <p class="muted mg-info" id="mg-info">0 / 6 paires</p>`;
      const btns = [...el.querySelectorAll('[data-i]')];
      btns.forEach((b) => (b.onclick = () => {
        const i = Number(b.dataset.i);
        if (g.fini || bloque || vu.has(i) || ouvertes.includes(i)) return;
        b.classList.remove('dos'); ouvertes.push(i);
        if (ouvertes.length < 2) return;
        const [a, c] = ouvertes;
        if (d.cartes[a] === d.cartes[c]) {
          vu.add(a); vu.add(c); ouvertes = [];
          btns[a].classList.add('bon'); btns[c].classList.add('bon');
          el.querySelector('#mg-info').textContent = vu.size / 2 + ' / 6 paires';
          if (vu.size === d.cartes.length) g.finish({ ok: true, ms: Math.round(g.now()) });
        } else {
          bloque = true;
          g.later(() => { btns[a].classList.add('dos'); btns[c].classList.add('dos'); ouvertes = []; bloque = false; }, 650);
        }
      }));
      return { stop: g.stop, partiel: () => ({ ok: false }) };
    },

    compte(el, d, done) {
      const g = base(el, done);
      el.innerHTML = `<p class="mg-titre">Mémorise…</p><div class="mg-nuage">${d.items.map((e) => `<span>${esc(e)}</span>`).join('')}</div>`;
      let t1 = 0;
      g.later(() => {
        t1 = performance.now();
        el.innerHTML = `<p class="mg-titre">Combien de <span class="emo-inline">${esc(d.cible)}</span> ?</p>
          <div class="mg-grid g2">${d.options.map((o) => `<button class="mg-cell num" data-o="${o}">${o}</button>`).join('')}</div>`;
        el.querySelectorAll('[data-o]').forEach((b) => (b.onclick = () => {
          if (g.fini) return;
          const ok = Number(b.dataset.o) === d.n;
          b.classList.add(ok ? 'bon' : 'faux');
          g.finish({ ok, ms: Math.round(performance.now() - t1) });
        }));
      }, 3000);
      return { stop: g.stop, partiel: () => ({ ok: false }) };
    },

    touche(el, d, done) {
      const g = base(el, done);
      let score = 0;
      el.innerHTML = `<p class="mg-titre" id="mg-score">Score : 0</p>
        <div class="mg-grid g3">${Array.from({ length: 9 }, (_, i) => `<button class="mg-cell vide" data-c="${i}" aria-label="Case ${i + 1}"></button>`).join('')}</div>`;
      const btns = [...el.querySelectorAll('[data-c]')];
      const sc = el.querySelector('#mg-score');
      const actif = new Map(); // case -> rouge ?
      d.ev.forEach((e) => g.later(() => {
        actif.set(e.cell, e.rouge);
        btns[e.cell].className = 'mg-cell ' + (e.rouge ? 'rouge' : 'vert');
        g.later(() => { if (actif.get(e.cell) === e.rouge) { actif.delete(e.cell); btns[e.cell].className = 'mg-cell vide'; } }, 850);
      }, e.at));
      g.later(() => g.finish({ ok: true, score }), 20800);
      btns.forEach((b) => (b.onpointerdown = () => {
        const c = Number(b.dataset.c);
        if (g.fini || !actif.has(c)) return;
        score = Math.max(0, score + (actif.get(c) ? -1 : 1));
        actif.delete(c); b.className = 'mg-cell vide';
        sc.textContent = 'Score : ' + score;
      }));
      return { stop: g.stop, partiel: () => ({ ok: true, score }) };
    },

    cherche(el, d, done) {
      const g = base(el, done);
      const reste = new Set(d.cibles);
      let penal = 0;
      el.innerHTML = `<div class="cs-top"><span>Trouve les 5 <span class="emo-inline">${esc(d.cible)}</span></span><span id="cs-n">0 / 5</span></div>
        <div class="cs-scene" style="background:${esc(d.fond)}">${d.cells.map((c, i) => `<button class="cs-cell" data-c="${i}" aria-label="Case ${i + 1}"><span style="--r:${Number(c.r)}deg;--s:${Number(c.s) / 100}">${esc(c.e)}</span></button>`).join('')}</div>
        <p class="muted mg-info" id="mg-info">Erreur : +1 s</p>`;
      const n = el.querySelector('#cs-n'), info = el.querySelector('#mg-info');
      el.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => {
        if (g.fini) return;
        const i = Number(b.dataset.c);
        if (reste.has(i)) {
          reste.delete(i); b.classList.add('trouve');
          n.textContent = (5 - reste.size) + ' / 5';
          if (!reste.size) g.finish({ ok: true, ms: Math.round(g.now() + penal) });
        } else if (!b.classList.contains('trouve')) {
          penal += 1000; info.textContent = 'Raté : +' + penal / 1000 + ' s';
          b.classList.remove('rate'); void b.offsetWidth; b.classList.add('rate');
        }
      }));
      return { stop: g.stop, partiel: () => ({ ok: false }) };
    },
  };

  window.MINIS = MINIS;
})();
