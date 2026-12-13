/* Bandeau photo + vidéo des heros About et Contact.
   - duplique les cartes pour une boucle sans couture
   - vitesse constante en px/s, quelle que soit la largeur du bandeau
   - les vidéos ne se chargent que quand elles passent à l'écran
   - prefers-reduced-motion ou économie de données : pas d'animation, pas de vidéo (posters seuls) */
(function () {
  var SPEED = 30; // px par seconde
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var conn = navigator.connection || {};
  var saveData = !!conn.saveData;
  var hasIO = 'IntersectionObserver' in window;

  document.querySelectorAll('.media-strip').forEach(function (strip) {
    var track = strip.querySelector('.ms-track');
    if (!track) return;

    if (!reduce) {
      Array.prototype.slice.call(track.children).forEach(function (li) {
        var c = li.cloneNode(true);
        c.setAttribute('aria-hidden', 'true');
        c.querySelectorAll('img').forEach(function (img) { img.alt = ''; });
        track.appendChild(c);
      });
      var setDuration = function () {
        track.style.animationDuration = Math.max(20, track.scrollWidth / 2 / SPEED) + 's';
      };
      setDuration();
      window.addEventListener('resize', setDuration);
      strip.classList.add('ms-anim');

      // pause quand le bandeau est hors écran
      if (hasIO) {
        new IntersectionObserver(function (entries) {
          strip.classList.toggle('ms-off', !entries[0].isIntersecting);
        }).observe(strip);
      }
    }

    if (reduce || saveData || !hasIO) return;

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) {
          if (!v.getAttribute('src')) v.src = v.dataset.src;
          var p = v.play();
          if (p && p.catch) p.catch(function () {});
        } else if (v.getAttribute('src')) {
          v.pause();
        }
      });
    }, { rootMargin: '0px 160px' });
    strip.querySelectorAll('video[data-src]').forEach(function (v) { io.observe(v); });
  });
})();
