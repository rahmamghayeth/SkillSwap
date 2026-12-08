(function () {
  'use strict';

  /* ---------- Données et stockage ---------- */
  const DOMAINS = {
    informatique: ['Informatique', 'fa-code'], musique: ['Musique', 'fa-music'],
    langues: ['Langues', 'fa-language'], art: ['Art & Design', 'fa-palette'],
    sport: ['Sport', 'fa-futbol'], cuisine: ['Cuisine', 'fa-utensils'],
    sciences: ['Sciences', 'fa-flask'], litterature: ['Littérature', 'fa-book']
  };
  const NAV = [['index.html', 'Accueil'], ['annonces.html', 'Annonces'], ['publier.html', 'Publier'], ['dashboard.html', 'Tableau de bord']];
  const MINE_KEY = 'skillswap.mine', PROFILE_KEY = 'skillswap.profile';

  // type, domaine, titre, description, compétences, échange, nom, ville, date
  const SEED = [
    ['propose', 'informatique', 'Cours de Python pour débutants', 'Bases de la programmation, structures de données et premiers projets, idéal pour se lancer dans le web ou la data.', ['Python', 'Algorithmie'], 'Cours de guitare', 'Rania Ben Ali', 'Mahdia', '2025-10-15'],
    ['cherche', 'musique', 'Recherche cours de guitare', 'Débutant complet, je voudrais apprendre quelques accords et mélodies simples sur une guitare acoustique.', ['Guitare', 'Débutant'], 'Cours d\'informatique ou d\'anglais', 'Mohamed Trabelsi', 'Ariana', '2025-10-12'],
    ['propose', 'langues', 'Anglais conversationnel', 'Prononciation, vocabulaire et aisance à l\'oral, autour de sujets qui vous intéressent.', ['Anglais', 'Conversation'], 'Aide en méthodologie de rédaction', 'Samia Lahmar', 'Monastir', '2025-10-10'],
    ['cherche', 'sciences', 'Aide en mathématiques', 'Première année de licence, difficultés en algèbre et en analyse.', ['Algèbre', 'Analyse'], 'Cours de photographie ou de retouche photo', 'Olfa Mejri', 'Tunis', '2025-10-08'],
    ['propose', 'art', 'Cours de photographie', 'Réglages de base (ouverture, vitesse, ISO), composition et sorties photo en extérieur.', ['Photographie', 'Composition'], 'Aide en design graphique', 'Kamel Bensaid', 'Bardo', '2025-10-05'],
    ['cherche', 'cuisine', 'Cuisine italienne', 'Apprendre les pâtes fraîches, les sauces traditionnelles et quelques desserts.', ['Cuisine', 'Pâtes fraîches'], 'Cours de yoga ou de méditation', 'Jalel Mzoughi', 'Nabeul', '2025-10-03'],
    ['propose', 'sport', 'Yoga et méditation', 'Séances adaptées à tous les niveaux, centrées sur la respiration et la relaxation. En ligne ou en présentiel.', ['Yoga', 'Méditation'], 'Cours de cuisine', 'Elyes Dhouib', 'Sousse', '2025-10-01'],
    ['cherche', 'art', 'Initiation au design graphique', 'Premiers pas avec Photoshop et Illustrator pour mes projets personnels.', ['Photoshop', 'Illustrator'], 'Cours de français ou d\'histoire', 'Lamia Saidi', 'Sfax', '2025-09-28']
  ].map((a, i) => ({ id: 's' + i, type: a[0], domain: a[1], title: a[2], desc: a[3], skills: a[4], exchange: a[5], user: { name: a[6], city: a[7] }, date: a[8] }));

  const DEFAULT_PROFILE = { name: 'Sarra Ben Youssef', email: 'sarra@example.com', city: 'Tunis', bio: 'Étudiante en informatique, passionnée de programmation et de musique.' };

  const read = (k, fb) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? fb : v; } catch (e) { return fb; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } };
  const getMine = () => { const m = read(MINE_KEY, []); return Array.isArray(m) ? m : []; };
  const saveMine = m => write(MINE_KEY, m);
  const getAds = () => getMine().concat(SEED);
  const getProfile = () => Object.assign({}, DEFAULT_PROFILE, read(PROFILE_KEY, {}));
  const saveProfile = p => write(PROFILE_KEY, p);

  /* ---------- Utilitaires ---------- */
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const initials = n => n.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const fmt = d => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const $ = id => document.getElementById(id);
  const domainLabel = k => (DOMAINS[k] || ['Autres'])[0];

  function cardHTML(a, extra) {
    return `<article class="card ad"><div class="ad-body">
      <span class="pill ${a.type === 'propose' ? 'propose' : 'cherche'}">${a.type === 'propose' ? 'Je propose' : 'Je cherche'}</span><span class="pill dom">${esc(domainLabel(a.domain))}</span>
      <h3>${esc(a.title)}</h3><p>${esc(a.desc)}</p>
      ${a.exchange ? `<p class="exch"><i class="fas fa-exchange-alt"></i> <strong>En échange :</strong> ${esc(a.exchange)}</p>` : ''}
      <div>${a.skills.map(s => `<span class="tag">${esc(s)}</span>`).join('')}</div></div>
      <div class="ad-foot"><div class="ad-user"><span class="avatar">${esc(initials(a.user.name))}</span><div><strong>${esc(a.user.name)}</strong><br><small class="muted">${esc(a.user.city)}</small></div></div>
      <div class="ad-date"><small>${fmt(a.date)}</small>${extra || ''}</div></div></article>`;
  }

  function countUp(el, to) {
    if (!el) return;
    el.textContent = to;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      (function step(t) {
        const p = Math.min((t - t0) / 1200, 1);
        el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    });
    io.observe(el);
  }

  /* ---------- Navigation et pied de page partagés ---------- */
  const page = location.pathname.split('/').pop() || 'index.html';
  const nav = $('site-nav');
  if (nav) {
    nav.outerHTML = `<header class="navbar"><div class="nav-container"><a class="logo" href="index.html"><i class="fas fa-exchange-alt"></i><span>SkillSwap</span></a>
      <button class="nav-toggle" aria-label="Ouvrir le menu" aria-expanded="false" aria-controls="menu"><i class="fas fa-bars"></i></button>
      <ul class="nav-menu" id="menu">${NAV.map(([h, t]) => `<li><a href="${h}"${h === page ? ' class="active" aria-current="page"' : ''}>${t}</a></li>`).join('')}</ul></div></header>`;
    const t = document.querySelector('.nav-toggle'), m = $('menu');
    t.onclick = () => t.setAttribute('aria-expanded', m.classList.toggle('open'));
  }
  const foot = $('site-footer');
  if (foot) {
    foot.outerHTML = `<footer><div class="footer-content">
      <div><div class="logo"><i class="fas fa-exchange-alt"></i><span>SkillSwap</span></div><p class="muted">Échangez vos compétences entre étudiants : enseignez ce que vous savez, apprenez ce que vous aimez.</p></div>
      <div><h3>Plateforme</h3><ul><li><a href="annonces.html">Parcourir les annonces</a></li><li><a href="publier.html">Publier une annonce</a></li><li><a href="dashboard.html">Tableau de bord</a></li></ul></div>
      <div><h3>Catégories</h3><ul>${['informatique', 'musique', 'langues', 'art'].map(k => `<li><a href="annonces.html?domaine=${k}">${DOMAINS[k][0]}</a></li>`).join('')}</ul></div></div>
      <div class="footer-bottom"><p>Fait avec <i class="fas fa-heart" style="color:#ef4444"></i> par des étudiants, pour des étudiants</p><p>© ${new Date().getFullYear()} SkillSwap, projet pédagogique</p></div></footer>`;
  }

  const P = document.body.dataset.page;

  /* ---------- Accueil ---------- */
  if (P === 'index') {
    const ads = getAds();
    countUp($('stat-ads'), ads.length);
    countUp($('stat-offer'), ads.filter(a => a.type === 'propose').length);
    countUp($('stat-seek'), ads.filter(a => a.type === 'cherche').length);
    $('cats').innerHTML = Object.entries(DOMAINS).map(([k, [l, i]]) => `<a class="card cat" href="annonces.html?domaine=${k}"><span class="cat-icon"><i class="fas ${i}"></i></span><h3>${l}</h3></a>`).join('');
  }

  /* ---------- Annonces ---------- */
  if (P === 'annonces') {
    const fType = $('f-type'), fDom = $('f-domain'), fQ = $('f-q');
    fDom.innerHTML = '<option value="all">Tous les domaines</option>' + Object.entries(DOMAINS).map(([k, [l]]) => `<option value="${k}">${l}</option>`).join('');
    const pd = new URLSearchParams(location.search).get('domaine');
    if (pd && DOMAINS[pd]) fDom.value = pd;
    const draw = () => {
      const q = fQ.value.trim().toLowerCase();
      const list = getAds().filter(a => (fType.value === 'all' || a.type === fType.value) && (fDom.value === 'all' || a.domain === fDom.value) &&
        (!q || (a.title + ' ' + a.desc + ' ' + a.skills.join(' ')).toLowerCase().includes(q)));
      $('count').textContent = list.length + (list.length > 1 ? ' annonces' : ' annonce');
      $('ads').innerHTML = list.length ? list.map(a => cardHTML(a)).join('') :
        '<div class="empty card"><i class="fas fa-search"></i><h3>Aucune annonce trouvée</h3><p>Essayez d\'autres filtres ou un autre mot-clé.</p></div>';
    };
    fType.onchange = fDom.onchange = draw;
    fQ.oninput = draw;
    $('reset').onclick = () => { fType.value = fDom.value = 'all'; fQ.value = ''; draw(); };
    draw();
  }

  /* ---------- Publier ---------- */
  if (P === 'publier') {
    const steps = [...document.querySelectorAll('.form-step')], dots = [...document.querySelectorAll('.step-indicator')];
    const prev = $('prev'), next = $('next'), submit = $('submit'), form = $('publier-form'), err = $('form-error');
    const titles = ['Choisissez le type d\'annonce', 'Sélectionnez votre compétence', 'Décrivez votre annonce', 'Indiquez vos disponibilités', 'Vérifiez et publiez'];
    let cur = 0;
    $('domaine').innerHTML += Object.entries(DOMAINS).map(([k, [l]]) => `<option value="${k}">${l}</option>`).join('');

    document.querySelectorAll('.choice').forEach(c => c.onclick = () => {
      document.querySelectorAll('.choice').forEach(x => x.classList.remove('selected'));
      c.classList.add('selected'); $('type').value = c.dataset.type; err.textContent = '';
    });

    const build = () => {
      const f = new FormData(form), p = getProfile(), sel = id => $(id).selectedOptions[0].text;
      return {
        id: 'u' + Date.now(), mine: true, type: f.get('type'), domain: f.get('domaine'), title: f.get('titre').trim(),
        desc: f.get('description').trim(), exchange: f.get('echange').trim(),
        skills: [f.get('competence').trim(), sel('niveau'), sel('mode'), sel('horaires'),
          f.getAll('jours').length ? 'Dispo : ' + f.getAll('jours').join(', ') : ''].filter(Boolean),
        user: { name: p.name, city: p.city }, date: new Date().toISOString().slice(0, 10)
      };
    };
    const show = n => {
      cur = n;
      steps.forEach((s, i) => s.classList.toggle('active', i === n));
      dots.forEach((d, i) => { d.classList.toggle('active', i === n); d.classList.toggle('done', i < n); });
      $('step-desc').textContent = titles[n];
      prev.hidden = n === 0; next.hidden = n === 4; submit.hidden = n !== 4;
      if (n === 4) $('preview').innerHTML = cardHTML(build());
    };
    const valid = () => {
      let ok = true;
      steps[cur].querySelectorAll('[required]').forEach(f => { const bad = !f.value.trim(); f.classList.toggle('invalid', bad); if (bad) ok = false; });
      err.textContent = ok ? '' : (cur === 0 ? 'Choisissez « Je propose » ou « Je cherche » pour continuer.' : 'Remplissez les champs obligatoires pour continuer.');
      return ok;
    };
    next.onclick = () => { if (valid()) show(cur + 1); };
    prev.onclick = () => show(cur - 1);

    const modal = () => {
      const m = document.createElement('div');
      m.className = 'modal';
      m.innerHTML = `<div class="modal-box card" role="dialog" aria-modal="true" aria-labelledby="mt"><div class="modal-emoji">🎉</div><h2 id="mt">Annonce publiée</h2>
        <p>Elle apparaît dans la liste des annonces et dans votre tableau de bord.</p>
        <div class="modal-actions"><a class="btn btn-primary" href="annonces.html">Voir les annonces</a><a class="btn btn-outline" href="publier.html">Publier une autre annonce</a></div></div>`;
      document.body.appendChild(m);
      m.querySelector('a').focus();
      m.onclick = e => { if (e.target === m) m.remove(); };
      document.addEventListener('keydown', e => { if (e.key === 'Escape') m.remove(); }, { once: true });
    };
    form.onsubmit = e => {
      e.preventDefault();
      if (cur !== 4) { if (valid()) show(cur + 1); return; } // Entrée ne publie pas avant la dernière étape
      saveMine([build()].concat(getMine()));
      modal();
    };
    show(0);
  }

  /* ---------- Tableau de bord ---------- */
  if (P === 'dashboard') {
    const msgs = [
      { from: 'Thomas Martin', about: 'Cours de Python', date: '2025-10-12', unread: true, text: 'Bonjour, je suis intéressé par vos cours de Python. Je peux vous proposer des cours de guitare en échange. Êtes-vous disponible ce week-end ?' },
      { from: 'Sophie Leroy', about: 'Cours d\'espagnol', date: '2025-10-10', unread: false, text: 'Salut ! Je suis hispanophone et je pourrais vous donner des cours. En échange, j\'aimerais apprendre les bases de la programmation.' }
    ];
    const tabs = [...document.querySelectorAll('.dash-nav a')], secs = [...document.querySelectorAll('.dash-sec')];
    const open = id => {
      if (!secs.some(s => s.id === id)) id = 'mes-annonces';
      secs.forEach(s => s.classList.toggle('active', s.id === id));
      tabs.forEach(t => t.classList.toggle('active', t.getAttribute('href') === '#' + id));
    };
    tabs.forEach(t => t.onclick = e => { e.preventDefault(); open(t.getAttribute('href').slice(1)); history.replaceState(null, '', t.getAttribute('href')); });
    open(location.hash.slice(1));

    const drawProfile = () => { const p = getProfile(); $('p-name').textContent = p.name; $('p-city').textContent = p.city; $('p-bio').textContent = p.bio; };
    const drawStats = () => {
      $('stat-active').textContent = getMine().length;
      $('stat-messages').textContent = msgs.length;
      $('stat-unread').textContent = msgs.filter(m => m.unread).length;
    };
    const drawAds = () => {
      const mine = getMine();
      $('my-ads').innerHTML = mine.length ? mine.map(a => cardHTML(a, `<button class="btn btn-outline btn-small" data-del="${esc(a.id)}">Supprimer</button>`)).join('') :
        '<div class="empty card"><i class="fas fa-bullhorn"></i><h3>Aucune annonce publiée</h3><p>Vos annonces apparaîtront ici.</p><a class="btn btn-primary" href="publier.html">Publier une annonce</a></div>';
      drawStats();
    };
    const drawMsgs = () => {
      $('msgs').innerHTML = msgs.map((m, i) => `<article class="card msg${m.unread ? ' unread' : ''}"><header><div><strong>${esc(m.from)}</strong><br><small class="muted">À propos : ${esc(m.about)}</small></div><small class="muted">${fmt(m.date)}</small></header>
        <p>${esc(m.text)}</p>${m.unread ? `<button class="btn btn-outline btn-small" data-read="${i}">Marquer comme lu</button>` : ''}</article>`).join('');
      drawStats();
    };
    $('my-ads').onclick = e => {
      const b = e.target.closest('[data-del]');
      if (b && confirm('Supprimer cette annonce ?')) { saveMine(getMine().filter(a => a.id !== b.dataset.del)); drawAds(); }
    };
    $('msgs').onclick = e => { const b = e.target.closest('[data-read]'); if (b) { msgs[b.dataset.read].unread = false; drawMsgs(); } };

    const f = $('settings'), keys = ['name', 'email', 'city', 'bio'];
    const p0 = getProfile(); keys.forEach(k => f.elements[k].value = p0[k]);
    f.onsubmit = e => {
      e.preventDefault();
      saveProfile(Object.fromEntries(keys.map(k => [k, f.elements[k].value.trim()])));
      drawProfile(); $('saved').textContent = 'Profil mis à jour.';
      setTimeout(() => { $('saved').textContent = ''; }, 3000);
    };
    drawProfile(); drawAds(); drawMsgs();
  }
})();
