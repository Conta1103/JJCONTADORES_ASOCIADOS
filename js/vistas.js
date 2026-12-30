/* JJ Contadores & Asociados — conteo anónimo de vistas (GoatCounter, sin cookies).
   - Registra cada carga de página con la ruta "/dominio/página" para separar los tres sitios.
   - Muestra «N vistas» en los elementos con el atributo data-vistas.
   - Sitios de una sola página con rutas #/... (Estatuto IA): use data-spa en la etiqueta <script>;
     la carga cuenta la portada y cada cambio de ruta cuenta aparte.
   El contador visible requiere activar en GoatCounter «Allow adding visitor counts on your website». */
(function () {
  'use strict';
  var GC = 'https://jjcontadores.goatcounter.com';
  var yo = document.currentScript;
  var spa = !!(yo && yo.hasAttribute('data-spa'));
  var base = '/' + location.host + location.pathname;

  window.goatcounter = { endpoint: GC + '/count', no_onload: true, allow_local: false };

  function contar(ruta, titulo) {
    try {
      if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: ruta, title: titulo || document.title });
    } catch (e) {}
  }

  var cargado = false, pendiente = [];
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://gc.zgo.at/count.js';
  s.onload = function () {
    cargado = true;
    contar(base);
    pendiente.forEach(function (r) { contar(r); });
    pendiente = [];
    setTimeout(pintar, 1200);
  };
  document.head.appendChild(s);

  if (spa) {
    window.addEventListener('hashchange', function () {
      var r = base + location.hash;
      if (cargado) contar(r); else pendiente.push(r);
    });
  }

  var numero = null;
  function pintar() {
    var nodos = document.querySelectorAll('[data-vistas]');
    if (!nodos.length) return;
    function poner(n) {
      for (var i = 0; i < nodos.length; i++) {
        nodos[i].textContent = n + (n === '1' ? ' vista' : ' vistas');
        nodos[i].hidden = false;
      }
    }
    if (numero) return poner(numero);
    if (!window.fetch) return;
    fetch(GC + '/counter/' + encodeURIComponent(base.length > 1 ? base.replace(/\/+$/, '') : base) + '.json')
      .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
      .then(function (j) { if (j && j.count) { numero = String(j.count).replace(/\s/g, '.'); poner(numero); } })
      .catch(function () {});
  }
  window.JJ_VISTAS = { pintar: pintar };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { if (cargado) pintar(); });
})();
