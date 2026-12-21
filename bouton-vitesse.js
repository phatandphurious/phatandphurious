/* Bouton Portfolio « vitesse ». Sans ce script, le bouton reste visible et cliquable. */
(function () {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var tous = document.querySelectorAll('.pf-fast');

  tous.forEach(function (a) {
    var dedans = a.querySelector('.pf-in');
    var gaz = function (oui) { a.classList.toggle('pf-nitro', oui); };

    if ('IntersectionObserver' in window) {
      a.classList.add('pf-attend');
      new IntersectionObserver(function (es) {
        var vu = es[es.length - 1].isIntersecting;
        if (vu && a.classList.contains('pf-attend')) { a.classList.remove('pf-attend'); a.classList.add('pf-arrive'); }
        a.classList.toggle('pf-vue', vu);
      }, { threshold: 0.5 }).observe(a);
      dedans.addEventListener('animationend', function (e) {
        if (e.animationName === 'pf-arrive') setTimeout(function () { a.classList.remove('pf-arrive'); a.classList.add('pf-pret'); }, 250);
      });
    }

    a.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') gaz(true); });
    a.addEventListener('pointerleave', function () { gaz(false); });
    a.addEventListener('focus', function () { if (a.matches(':focus-visible')) gaz(true); });
    a.addEventListener('blur', function () { gaz(false); });

    // clic simple : il démarre (0,3 s) puis la page s'ouvre ; cmd/ctrl + clic garde son comportement normal
    a.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (a.classList.contains('pf-depart')) return;
      gaz(true); a.classList.add('pf-depart');
      setTimeout(function () { window.location.href = a.href; }, 280);
    });
  });

  // retour arrière : le bouton est revenu à sa place
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) tous.forEach(function (a) { a.classList.remove('pf-depart', 'pf-nitro'); });
  });
})();
