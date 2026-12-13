/* ─────────────────────────────────────────────────────────────
   HERO : la tache qui vibre sur une basse a 132 BPM
   ─────────────────────────────────────────────────────────────
   La video n'apparait qu'a travers une forme organique. Elle s'ouvre a
   l'arrivee sur la page, puis grossit au scroll jusqu'a remplir le hero
   (reversible : la taille vient directement de scrollY).

   Par-dessus, le contour vit comme une onde sonore calee sur un tempo de
   132 BPM : un kick sur chaque temps fait respirer la forme, des notes de
   basse sur les contre-temps et quelques ghost notes au hasard font onduler
   le bord, et chaque kick lache une onde fine qui s'eloigne et s'efface.
   Le motif est tire au hasard mais reste toujours dans le tempo.

   Moteur : la forme est recalculee a chaque image et appliquee a la fois
   au decoupage de la video (clip-path) et au contour rouge (SVG), pour que
   les deux bougent ensemble. Si le navigateur ne sait pas faire de
   clip-path: path(), on retombe sur l'ancien masque fixe.
   ───────────────────────────────────────────────────────────── */
(function () {
  var hero = document.getElementById('hero');
  if (!hero) return;
  var wrap = hero.querySelector('.hero-video-wrap');
  var ring = hero.querySelector('.hero-blob-ring');
  if (!wrap || !ring) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var sup = window.CSS && CSS.supports;
  var canWave = sup && (CSS.supports('clip-path', 'path("M0 0L1 0L1 1Z")') ||
                        CSS.supports('-webkit-clip-path', 'path("M0 0L1 0L1 1Z")'));
  var canMask = sup && (CSS.supports('mask-image', 'url("")') ||
                        CSS.supports('-webkit-mask-image', 'url("")'));
  if (!canWave && !canMask) return;   // video plein cadre, sans effet

  // La taille de repos se cale sur la PLUS PETITE dimension, sinon en
  // portrait la tache deborde de l'ecran des le depart et on ne voit plus
  // la forme. La taille finale, elle, se cale sur la plus grande pour
  // garantir le recouvrement complet dans les deux orientations.
  var REST = 1.02;    // fraction de la plus petite dimension, au repos
  var FULL = 2.60;    // fraction de la plus grande dimension, une fois ouverte
  var intro = 0;      // 0 -> 1 pendant l'animation d'arrivee

  // taille courante de la tache (equivalent de l'ancien mask-size) et
  // fondu du contour, calcules depuis le scroll
  function measure() {
    var track = Math.max(1, hero.offsetHeight - window.innerHeight);
    var p = Math.min(1, Math.max(0, window.scrollY / (track * 0.8)));
    var e = p * p * (3 - 2 * p);                       // lissage smoothstep
    var rest = Math.min(window.innerWidth, window.innerHeight) * REST;
    var full = Math.max(window.innerWidth, window.innerHeight) * FULL;
    return {
      size: rest * intro + (full - rest) * e,
      ringOpacity: Math.max(0, Math.min(1, intro - e * 1.2)),
      open: e >= 1
    };
  }

  hero.classList.add('blob-on');

  /* ── Repli : ancien masque SVG fixe ─────────────────────────── */
  if (!canWave) {
    var queued = false;
    var drawMask = function () {
      queued = false;
      var m = measure();
      var s = m.size.toFixed(1) + 'px';
      wrap.style.webkitMaskSize = wrap.style.maskSize = s + ' ' + s;
      ring.style.backgroundSize = s + ' ' + s;
      ring.style.opacity = m.ringOpacity.toFixed(3);
    };
    var onScrollMask = function () {
      if (!queued) { queued = true; requestAnimationFrame(drawMask); }
    };
    drawMask();
    animateIntro(drawMask);
    window.addEventListener('scroll', onScrollMask, { passive: true });
    window.addEventListener('resize', onScrollMask, { passive: true });
    return;
  }

  /* ── Mode onde ──────────────────────────────────────────────── */
  hero.classList.add('blob-wave');
  var NS = 'http://www.w3.org/2000/svg';
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'hero-blob-svg');
  svg.setAttribute('aria-hidden', 'true');
  var echo = document.createElementNS(NS, 'path');
  var line = document.createElementNS(NS, 'path');
  echo.setAttribute('class', 'hero-blob-echo');
  line.setAttribute('class', 'hero-blob-line');
  svg.appendChild(echo);
  svg.appendChild(line);
  ring.appendChild(svg);

  var TAU = Math.PI * 2;
  var BPM = 132;
  var STEP = 60 / BPM / 4;   // une double-croche, en secondes
  var PTS = 180;             // points sur le contour
  // Dans l'ancien SVG (600x600) la tache faisait ~241 de rayon :
  // rayon = taille * 0.40 garde exactement la meme emprise a l'ecran.
  var RADIUS = 0.40;
  var STROKE = 4 / 600;      // epaisseur du contour, proportionnelle a la taille

  // harmoniques de l'onde : n = nombre d'ondulations sur le tour
  var HARM = [
    { n: 3,  a: 0.030, w: 0.9 },
    { n: 7,  a: 0.022, w: -1.4 },
    { n: 12, a: 0.015, w: 2.1 },
    { n: 19, a: 0.010, w: -2.8 },
    { n: 29, a: 0.006, w: 3.5 }
  ];
  var phase = HARM.map(function (h, i) { return i * 1.7; });

  // hasard deterministe : le meme pas donne toujours le meme tirage
  function rnd(i) {
    var x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  var env = 0;        // enveloppe de la basse (ondulation du bord)
  var kick = 0;       // enveloppe du kick (respiration de la forme)
  var echoT = -9;     // instant du dernier kick, pour l'onde qui s'eloigne
  var lastStep = -1;
  var lastT = null;

  function hit(s, t) {
    var inBar = s % 16, inBeat = s % 4;
    var fill = (s % 128) >= 112;           // derniere mesure sur 8 : relance
    var a = 0;
    if (inBeat === 0) {                    // kick sur chaque temps
      a = inBar === 0 ? 1 : 0.72 + 0.22 * rnd(s);
      kick = Math.max(kick, a);
      echoT = t;
    } else if (inBeat === 2) {             // basse sur le contre-temps
      if (rnd(s + 0.5) < 0.75) a = 0.42 + 0.28 * rnd(s + 0.9);
    } else {                               // ghost notes
      if (rnd(s + 0.3) < (fill ? 0.6 : 0.2)) a = 0.22 + 0.18 * rnd(s + 0.7);
    }
    if (!a) return;
    env = Math.max(env, a);
    for (var k = 0; k < HARM.length; k++) phase[k] = rnd(s * 7 + k) * TAU;
  }

  function shape(R, t, scale) {
    var amp = 0.12 + env * 1.25;           // un fond qui frissonne + la basse
    var pump = 1 + 0.035 * kick;
    var d = '', W = wrap.clientWidth, H = wrap.clientHeight;
    var cx = W / 2, cy = H / 2;
    for (var i = 0; i < PTS; i++) {
      var th = i / PTS * TAU;
      // fond organique lent : la tache garde sa forme irreguliere
      var r = 1 + 0.032 * Math.sin(2 * th + 0.35 * t)
                + 0.020 * Math.sin(3 * th - 0.27 * t + 1.3)
                + 0.011 * Math.sin(5 * th + 0.6 * t + 2.1);
      var w = 0;
      for (var k = 0; k < HARM.length; k++) {
        var h = HARM[k];
        w += h.a * Math.sin(h.n * th + phase[k] + h.w * t);
      }
      r = R * pump * scale * (r + amp * w);
      d += (i ? 'L' : 'M') + (cx + r * Math.cos(th)).toFixed(1) + ' ' +
                             (cy + r * Math.sin(th)).toFixed(1);
    }
    return d + 'Z';
  }

  var running = false, visible = true;

  function frame(ts) {
    var t = ts / 1000;
    var dt = lastT === null ? 0 : Math.min(0.1, t - lastT);
    lastT = t;

    // decroissance des enveloppes puis declenchement des pas ecoules
    env *= Math.exp(-dt / 0.11);
    kick *= Math.exp(-dt / 0.16);
    var s = Math.floor(t / STEP);
    if (lastStep < 0 || s - lastStep > 8) lastStep = s - 1;
    while (lastStep < s) { lastStep++; hit(lastStep, t); }

    var m = measure();
    var R = m.size * RADIUS;
    var d = shape(R, t, 1);
    var clip = 'path("' + d + '")';
    wrap.style.clipPath = clip;
    wrap.style.webkitClipPath = clip;

    line.setAttribute('d', d);
    line.setAttribute('stroke-width', Math.max(1, m.size * STROKE).toFixed(2));

    // l'onde du kick : part du bord, s'eloigne et s'eteint avant le temps suivant
    var k = (t - echoT) / 0.42;
    if (k >= 0 && k < 1) {
      var ease = 1 - Math.pow(1 - k, 2);
      echo.setAttribute('d', shape(R, t, 1 + 0.16 * ease));
      echo.setAttribute('stroke-width', Math.max(0.75, m.size * STROKE * 0.5).toFixed(2));
      echo.style.opacity = (0.55 * (1 - k) * (1 - k)).toFixed(3);
    } else {
      echo.style.opacity = '0';
    }
    ring.style.opacity = m.ringOpacity.toFixed(3);

    // tache completement ouverte : la video est plein cadre, on coupe
    // le decoupage et la boucle jusqu'au prochain scroll vers le haut
    if (m.open && intro >= 1) {
      wrap.style.clipPath = wrap.style.webkitClipPath = 'none';
      running = false; lastT = null;
      return;
    }
    if (!visible) { running = false; lastT = null; return; }
    requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    requestAnimationFrame(frame);
  }

  // on ne fait tourner l'animation que quand le hero est a l'ecran
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible) start();
    }).observe(hero);
  }

  animateIntro(function () {});
  start();
  window.addEventListener('scroll', start, { passive: true });
  window.addEventListener('resize', start, { passive: true });

  // ouverture a l'arrivee : la tache s'ecarte de 0 a sa taille de repos
  function animateIntro(draw) {
    var t0 = null, DUR = 1400;
    function open(ts) {
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / DUR);
      intro = 1 - Math.pow(1 - k, 3);                 // ease-out cubique
      draw();
      if (k < 1) requestAnimationFrame(open);
    }
    requestAnimationFrame(open);
  }
})();
