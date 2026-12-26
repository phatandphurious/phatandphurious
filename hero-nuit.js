/* Héros de la page Events : « une nuit, une couleur par soirée ».
   La vidéo montre trois images verticales côte à côte (une seule sur téléphone).
   Ce script : 1. charge la bonne vidéo, 2. écrit le nom de la soirée à l'écran,
   3. dessine deux cordes de basse rouges entre les images, pincées à chaque coupe
   (et quand la souris passe dessus). Repères produits par _insta/outils-hero-events/monte.py temps. */
(function () {
  var hero = document.querySelector('.page-hero'), boite = document.querySelector('.hero-nuit');
  if (!hero || !boite) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var video = boite.querySelector('video'), toile = hero.querySelector('.hero-cordes');
  var legende = hero.querySelector('.hero-soiree');
  var tel = window.innerWidth < 961;

  /* 1. La vidéo */
  if (tel) video.poster = video.dataset.posterMobile;
  video.src = tel ? video.dataset.srcMobile : video.dataset.src;
  function joue() { video.play().catch(function () {}); }
  joue();

  /* 2. Le nom de la soirée */
  var noms = JSON.parse(legende.dataset.noms);
  var debuts = tel ? [0.0, 2.72, 5.44, 8.2, 10.92, 13.64, 16.36, 19.08, 21.8] : [0.0, 2.48, 5.24, 7.96, 10.68, 13.4, 16.12, 18.88, 21.8, 25.24];
  var haut = legende.querySelector('.hs-haut'), bas = legende.querySelector('.hs-bas'), ici = 0;
  function nomme(i) {
    if (i === ici) return;
    ici = i;
    haut.textContent = noms[i][0];
    bas.textContent = noms[i][1];
    legende.classList.remove('entre');
    void legende.offsetWidth;               // relance l'animation d'entrée
    legende.classList.add('entre');
  }

  /* 3. Les cordes (ordi seulement). Corde 0 : entre gauche et centre. Corde 1 : entre centre et droite.
     coupes = [seconde, corde, force] ; la force n'est écrite que pour les petites coupes, pincées plus doucement. */
  var coupes = [[2.28, 0], [2.72, 1], [5.0, 0], [5.44, 1], [7.72, 0], [8.2, 1], [10.44, 0], [10.92, 1], [13.2, 0], [13.64, 1], [14.12, 0, 6], [14.32, 1, 6], [14.76, 1, 6], [15.24, 0, 6], [15.44, 1, 6], [15.92, 0], [15.92, 1, 6], [16.36, 1], [16.84, 0, 6], [17.04, 1, 6], [17.48, 1, 6], [17.52, 0, 6], [17.96, 0, 6], [17.96, 1, 6], [18.4, 1, 6], [18.64, 0], [19.08, 1], [21.8, 0], [21.8, 1], [25.0, 0], [25.24, 1]];
  var LARGE = 21.8, RETOUR = [25.0, 25.24];   // une seule image : les cordes s'effacent, puis reviennent
  var g = toile.getContext('2d'), L = 0, H = 0, dpr = 1, sale = true;
  var cordes = [{ x: 0, a: 0, t: 0, vue: 1, but: 1 }, { x: 0, a: 0, t: 0, vue: 1, but: 1 }];
  function pince(c, force) { c.a = Math.min(26, c.a * .4 + force); c.t = 0; }
  function mesure() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    L = boite.clientWidth; H = boite.clientHeight;
    toile.width = Math.round(L * dpr); toile.height = Math.round(H * dpr);
    var large = Math.max(L, H * 16 / 9);        // même calcul que object-fit: cover
    cordes[0].x = L / 2 - large / 6; cordes[1].x = L / 2 + large / 6;
    sale = true;
  }
  function trace(c, amp, alpha) {
    g.globalAlpha = alpha; g.beginPath();
    for (var y = 0; y <= H + 12; y += 12) {
      var u = y / H, d = Math.sin(Math.PI * u) * .8 + Math.sin(2 * Math.PI * u) * .28;
      if (y) g.lineTo(c.x + amp * d, y); else g.moveTo(c.x, 0);
    }
    g.stroke();
  }
  function dessine(dt) {
    var vivante = false;
    cordes.forEach(function (c) {
      c.t += dt; c.a *= Math.exp(-dt * 3.4); if (c.a < .15) c.a = 0;
      if (c.a || Math.abs(c.vue - c.but) > .004) vivante = true;
      c.vue += (c.but - c.vue) * Math.min(1, dt * (c.but ? 14 : 5));
    });
    if (!vivante && !sale) return;
    sale = false;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, L, H);
    g.strokeStyle = '#CF0000'; g.lineWidth = 2;
    cordes.forEach(function (c) {
      if (c.vue < .01) return;
      if (c.a) for (var k = 0; k < 4; k++) trace(c, c.a * Math.cos(c.t * 58 - k * .55), c.vue * [1, .45, .28, .16][k]);
      else trace(c, 0, c.vue);
    });
    g.globalAlpha = 1;
  }

  var avant = 0, tAvant = 0, visible = true, boucle = 0;
  function image(t) {
    boucle = visible ? requestAnimationFrame(image) : 0;
    var dt = Math.min(.05, (t - tAvant) / 1000 || 0), v = video.currentTime, i = 0;
    tAvant = t;
    while (i + 1 < debuts.length && v >= debuts[i + 1] - .02) i++;
    nomme(i % noms.length);
    if (!tel) {
      coupes.forEach(function (c) { if (v >= c[0] && avant < c[0] && v - avant < 1.5) pince(cordes[c[1]], c[0] === LARGE ? 26 : c[2] || 13); });
      cordes.forEach(function (c, n) { c.but = v >= LARGE + .25 && v < RETOUR[n] ? 0 : 1; });
      dessine(dt);
    }
    avant = v;
  }
  if (!tel) {
    mesure();
    window.addEventListener('resize', mesure);
    var sx = null;
    hero.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var x = e.clientX - boite.getBoundingClientRect().left;
      if (sx !== null) cordes.forEach(function (c) {
        if (c.vue > .5 && (sx - c.x) * (x - c.x) < 0) pince(c, Math.min(18, 5 + Math.abs(x - sx) * .35));
      });
      sx = x;
    });
    hero.addEventListener('pointerleave', function () { sx = null; });
  }
  /* Hors de l'écran, tout s'arrête : pas de batterie gaspillée */
  new IntersectionObserver(function (e) {
    visible = e[e.length - 1].isIntersecting;
    if (visible) { joue(); if (!boucle) { tAvant = performance.now(); boucle = requestAnimationFrame(image); } }
    else video.pause();
  }).observe(hero);
})();
