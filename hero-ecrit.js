/* Héros de la page News : « ça s'écrit ».
   La vidéo montre huit images filmées par PnP, une par article ; chaque nouvelle image s'écrit mot par mot.
   Ce script : 1. charge la bonne vidéo, 2. écrit le titre de l'article en même temps que son image,
   3. met la vidéo en pause quand on vise le lien, pour qu'il ne change pas sous la souris.
   Repères (PAS, ECRIT) : images_par_article et ecriture dans _insta/outils-hero-news/plans.json, à 25 images/s. */
(function () {
  var hero = document.querySelector('.page-hero'), video = document.querySelector('.hero-video-bg');
  var lien = document.querySelector('.hero-article');
  if (!hero || !video || !lien) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;   // image fixe et premier article

  var PAS = 3.6, ECRIT = 1.04;
  var tel = window.innerWidth < 961;
  var articles = JSON.parse(lien.dataset.articles);     // [adresse, petite ligne, titre]
  var haut = lien.querySelector('.ha-haut'), ecrit = lien.querySelector('.ha-ecrit'), reste = lien.querySelector('.ha-reste');

  /* 1. La vidéo */
  if (tel) video.poster = video.dataset.posterMobile;
  video.src = tel ? video.dataset.srcMobile : video.dataset.src;
  function joue() { video.play().catch(function () {}); }
  joue();

  /* 2. Le titre qui s'écrit. Les lettres à venir sont déjà là, invisibles : la ligne ne saute jamais. */
  var ici = 0, lettres = -1;
  function affiche(i, part) {
    var a = articles[i];
    if (i !== ici) {
      ici = i; lettres = -1;
      lien.href = a[0];
      haut.textContent = a[1];
      lien.setAttribute('aria-label', lien.dataset.lire + ' ' + a[2]);
    }
    var n = Math.min(a[2].length, Math.max(0, Math.round(part * a[2].length)));
    if (n === lettres) return;
    lettres = n;
    ecrit.textContent = a[2].slice(0, n);
    reste.textContent = a[2].slice(n);
    lien.classList.toggle('ecrit', n < a[2].length);
  }

  /* 3. Le lien visé (souris, clavier, doigt) : l'image finit de s'écrire, puis tout s'arrête */
  var tenu = false, visible = true, boucle = 0;
  function tient() { tenu = true; }
  function lache() { if (!tenu) return; tenu = false; if (visible) joue(); }
  lien.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') tient(); });
  lien.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && document.activeElement !== lien) lache(); });
  lien.addEventListener('pointerdown', tient);
  lien.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') setTimeout(lache, 600); });
  lien.addEventListener('pointercancel', lache);
  lien.addEventListener('focus', tient);
  lien.addEventListener('blur', lache);
  window.addEventListener('pageshow', lache);          // retour en arrière depuis un article

  function image() {
    boucle = visible ? requestAnimationFrame(image) : 0;
    var v = video.currentTime + ECRIT, n = Math.floor(v / PAS + 1e-6), depuis = v - n * PAS;
    affiche(n % articles.length, depuis / (ECRIT * .92));
    if (tenu && !video.paused && depuis >= ECRIT) video.pause();
  }

  /* Hors de l'écran, tout s'arrête : pas de batterie gaspillée */
  new IntersectionObserver(function (e) {
    visible = e[e.length - 1].isIntersecting;
    if (visible) { if (!tenu) joue(); if (!boucle) boucle = requestAnimationFrame(image); }
    else video.pause();
  }).observe(hero);
})();
