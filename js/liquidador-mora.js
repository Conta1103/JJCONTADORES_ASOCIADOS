/* ==========================================================================
   JJ Contadores & Asociados — Liquidador de intereses de mora (art. 635 ET)
   Intereses = K × ((usura − 2) / 365) × días. Tasa de usura: Superfinanciera,
   consumo y ordinario. La tabla de tasas está en js/tasas-usura.js (ahí se agrega cada mes).
   ========================================================================== */
(function () {
  'use strict';

  // Tabla compartida: se actualiza en js/tasas-usura.js
  var TASAS = window.JJ_TASAS || [];

  var LS_TASAS = 'jj-liq-mora-tasas-v1', LS_DATOS = 'jj-liq-mora-datos-v1';
  var DIA = 86400000;
  var nf = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });
  function pct(x, d) { d = d == null ? 2 : d; return x.toLocaleString('es-CO', { minimumFractionDigits: d, maximumFractionDigits: d }) + ' %'; }
  function pesos(x) { return '$' + nf.format(Math.round(x)); }
  function diaria(u) { return ((u - 2) / 365).toLocaleString('es-CO', { maximumFractionDigits: 6 }) + ' %'; }
  function aUTC(s) { if (!s) return null; var p = s.split('-').map(Number); return Date.UTC(p[0], p[1] - 1, p[2]); }
  function iso(t) { return new Date(t).toISOString().slice(0, 10); }
  function legible(t) { return new Date(t).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function $(id) { return document.getElementById(id); }

  /* ---------- Tasas (base + las que agregue el usuario) ---------- */
  var propias = [];
  try { propias = JSON.parse(localStorage.getItem(LS_TASAS) || '[]'); } catch (e) {}
  function guardarPropias() { try { localStorage.setItem(LS_TASAS, JSON.stringify(propias)); } catch (e) {} }
  function tasas() {
    var m = {};
    TASAS.forEach(function (r) { m[r[0]] = { desde: r[0], hasta: r[1], usura: r[2], res: r[3], propia: false }; });
    propias.forEach(function (r) { m[r.desde] = { desde: r.desde, hasta: r.hasta, usura: r.usura, res: r.res, propia: true }; });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.desde.localeCompare(a.desde); });
  }
  function tasaPara(t) {
    var s = iso(t), lista = tasas();
    for (var i = 0; i < lista.length; i++) if (lista[i].desde <= s && s <= lista[i].hasta) return lista[i];
    // Mes posterior a la última tasa cargada: se usa provisionalmente la última certificada (con aviso)
    // en lugar de dejar el cálculo en blanco. Al cargar la tasa del mes, el cálculo se corrige solo.
    if (lista.length && s > lista[0].hasta)
      return { desde: lista[0].desde, hasta: '9999-12-31', usura: lista[0].usura, res: lista[0].res, propia: lista[0].propia, provisional: true, base: lista[0] };
    return null;
  }

  /* ---------- Estado ---------- */
  var hoy = new Date();
  var hoyISO = new Date(Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())).toISOString().slice(0, 10);
  var estado = {
    pago: hoyISO, redondeo: 'up', metodo: 'unica',
    obl: [
      { c: 'Ejemplo: renta AG 2020', v: 8597000, f: '2021-08-03' },
      { c: 'Ejemplo: retención en la fuente sep. 2025', v: 2350000, f: '2025-10-21' }
    ]
  };
  try {
    var g = JSON.parse(localStorage.getItem(LS_DATOS) || 'null');
    if (g && g.obl && g.obl.length) { estado.obl = g.obl; estado.redondeo = g.redondeo || 'up'; estado.metodo = g.metodo || 'unica'; }
  } catch (e) {}
  function persistir() { try { localStorage.setItem(LS_DATOS, JSON.stringify(estado)); } catch (e) {} }

  function redondear(x) {
    if (estado.redondeo === 'up') return Math.ceil(x / 1000 - 1e-9) * 1000;
    if (estado.redondeo === 'near') return Math.round(x / 1000) * 1000;
    return Math.round(x);
  }

  /* ---------- Cálculo ---------- */
  function liquidar(o, pagoT) {
    var venc = aUTC(o.f), K = Number(o.v) || 0;
    if (!venc || !K) return { ok: false, msg: 'Faltan datos' };
    var dias = Math.max(0, Math.round((pagoT - venc) / DIA));
    if (dias === 0) return { ok: true, dias: 0, bruto: 0, interes: 0, tramos: [] };
    if (estado.metodo === 'unica') {
      var r = tasaPara(pagoT);
      if (!r) return { ok: false, dias: dias, msg: 'Falta la tasa del mes de pago' };
      var td = (r.usura - 2) / 100 / 365, b = K * td * dias;
      return { ok: true, dias: dias, bruto: b, interes: redondear(b), td: td,
        tramos: [{ desde: venc + DIA, hasta: pagoT, dias: dias, usura: r.usura, td: td, int: b }] };
    }
    var tramos = [], t = venc + DIA, bruto = 0;
    while (t <= pagoT) {
      var rt = tasaPara(t);
      if (!rt) return { ok: false, dias: dias, msg: 'Falta tasa para ' + legible(t) };
      var fin = Math.min(aUTC(rt.hasta), pagoT), d = Math.round((fin - t) / DIA) + 1;
      var tdm = (rt.usura - 2) / 100 / 365, it = K * tdm * d;
      tramos.push({ desde: t, hasta: fin, dias: d, usura: rt.usura, td: tdm, int: it });
      bruto += it; t = fin + DIA;
    }
    return { ok: true, dias: dias, bruto: bruto, interes: redondear(bruto), tramos: tramos };
  }

  /* ---------- Filas de obligaciones ---------- */
  var tbody = document.querySelector('#obl tbody');
  function pintarFilas() {
    tbody.innerHTML = '';
    estado.obl.forEach(function (o, i) {
      var tr = document.createElement('tr');
      tr.innerHTML =
        '<td><input id="c' + i + '" aria-label="Concepto o período"></td>' +
        '<td><input id="v' + i + '" class="num" inputmode="numeric" aria-label="Valor en mora"></td>' +
        '<td><input id="f' + i + '" type="date" aria-label="Fecha de vencimiento"></td>' +
        '<td class="n" id="d' + i + '">—</td><td class="n" id="i' + i + '">—</td>' +
        '<td><button class="liq-quitar" type="button" aria-label="Quitar obligación" data-quitar="' + i + '">✕</button></td>';
      tbody.appendChild(tr);
      var c = $('c' + i), v = $('v' + i), f = $('f' + i);
      c.value = o.c; v.value = o.v ? nf.format(o.v) : ''; f.value = o.f;
      c.addEventListener('input', function () { o.c = c.value; calcular(); });
      v.addEventListener('input', function () { o.v = Number(v.value.replace(/[^\d]/g, '')); calcular(); });
      v.addEventListener('blur', function () { v.value = o.v ? nf.format(o.v) : ''; });
      f.addEventListener('input', function () { o.f = f.value; calcular(); });
    });
    tbody.querySelectorAll('[data-quitar]').forEach(function (b) {
      b.addEventListener('click', function () {
        estado.obl.splice(Number(b.getAttribute('data-quitar')), 1);
        if (!estado.obl.length) estado.obl.push({ c: '', v: 0, f: '' });
        pintarFilas(); calcular();
      });
    });
  }
  $('add').addEventListener('click', function () {
    estado.obl.push({ c: '', v: 0, f: '' }); pintarFilas(); calcular();
    $('c' + (estado.obl.length - 1)).focus();
  });

  var fpago = $('fpago'), red = $('redondeo');
  fpago.value = estado.pago; red.value = estado.redondeo;
  $(estado.metodo === 'mes' ? 'm-mes' : 'm-unica').checked = true;
  fpago.addEventListener('input', function () { estado.pago = fpago.value; calcular(); });
  red.addEventListener('change', function () { estado.redondeo = red.value; calcular(); });
  document.querySelectorAll('input[name="metodo"]').forEach(function (r) {
    r.addEventListener('change', function () { estado.metodo = r.value; calcular(); });
  });

  /* ---------- Resultado ---------- */
  var textoCopia = '';
  function calcular() {
    persistir();
    var pagoT = aUTC(estado.pago), alertas = [], cap = 0, intT = 0, res = [];
    estado.obl.forEach(function (o, i) {
      var dEl = $('d' + i), iEl = $('i' + i);
      if (!pagoT) { dEl.textContent = '—'; iEl.textContent = '—'; res.push(null); return; }
      var r = liquidar(o, pagoT); res.push(r);
      if (!r.ok) {
        dEl.textContent = r.dias != null ? nf.format(r.dias) : '—';
        iEl.innerHTML = o.v && o.f ? '<span class="liq-chip error">' + esc(r.msg) + '</span>' : '—';
        return;
      }
      dEl.textContent = nf.format(r.dias); iEl.textContent = pesos(r.interes);
      cap += Number(o.v) || 0; intT += r.interes;
      var venc = aUTC(o.f);
      if (venc && (pagoT - venc) / DIA > 365 * 5 + 1)
        alertas.push({ t: '<b>' + esc(o.c || 'Obligación ' + (i + 1)) + '</b> tiene más de cinco años de vencida. Revise la prescripción de la acción de cobro (art. 817 ET) y la firmeza de la declaración.' });
    });
    var r0 = pagoT ? tasaPara(pagoT) : null;
    if (pagoT && !r0) alertas.unshift({ error: true, t: 'No hay tasa de usura para ' + new Date(pagoT).toLocaleDateString('es-CO', { month: 'long', year: 'numeric', timeZone: 'UTC' }) + ' (anterior a octubre de 2014).' });
    if (r0 && r0.provisional) alertas.unshift({ t: '<b>Tasa provisional.</b> La Superfinanciera aún no tiene cargada la tasa de ' + new Date(pagoT).toLocaleDateString('es-CO', { month: 'long', year: 'numeric', timeZone: 'UTC' }) + ' en esta página; se usa la última certificada (' + pct(r0.usura) + ', ' + esc(r0.base.res) + '). Cuando se certifique, el resultado puede cambiar: verifique antes de pagar.' });
    if (pagoT && pagoT < aUTC(hoyISO)) alertas.push({ t: 'La fecha de pago es anterior a hoy: el cálculo usa la tasa vigente en esa fecha.' });
    $('alerts').innerHTML = alertas.map(function (a) { return '<div class="liq-alerta' + (a.error ? ' error' : '') + '">' + a.t + '</div>'; }).join('');

    var mes = estado.metodo === 'mes';
    $('r-total').textContent = pesos(cap + intT);
    $('r-cap').textContent = pesos(cap);
    $('r-int').textContent = pesos(intT);
    $('r-fecha').textContent = pagoT ? legible(pagoT) : '—';
    $('r-usura').textContent = r0 ? (mes ? 'Varía · al pago ' + pct(r0.usura) : pct(r0.usura)) : '—';
    $('r-tm').textContent = r0 ? (mes ? 'Varía por mes' : pct(r0.usura - 2)) : '—';
    $('r-td').textContent = r0 ? (mes ? 'Varía por mes' : diaria(r0.usura)) : '—';
    $('r-res').textContent = r0 ? (r0.provisional ? 'Provisional · ' : '') + r0.res : '—';

    pintarDetalle(res);

    var L = ['LIQUIDACIÓN DE INTERESES DE MORA (art. 635 ET)', 'JJ Contadores & Asociados', 'Fecha de pago: ' + (pagoT ? legible(pagoT) : '—'),
      'Criterio: ' + (mes ? 'tasa de cada mes de mora' : 'tasa vigente a la fecha de pago' + (r0 ? ' (usura ' + pct(r0.usura) + ' − 2 = ' + pct(r0.usura - 2) + '; ' + r0.res + (r0.provisional ? '; PROVISIONAL: aún no se carga la tasa del mes de pago' : '') + ')' : '')), ''];
    estado.obl.forEach(function (o, i) {
      var r = res[i];
      if (r && r.ok) L.push((o.c || 'Obligación ' + (i + 1)) + ' | venc. ' + legible(aUTC(o.f)) + ' | capital ' + pesos(o.v) + ' | ' + r.dias + ' días | intereses ' + pesos(r.interes));
    });
    L.push('', 'Capital: ' + pesos(cap), 'Intereses: ' + pesos(intT), 'TOTAL A PAGAR: ' + pesos(cap + intT));
    textoCopia = L.join('\n');
  }

  function pintarDetalle(res) {
    var partes = [];
    estado.obl.forEach(function (o, i) {
      var r = res[i];
      if (!r || !r.ok || !r.dias) return;
      var filas = r.tramos.map(function (t) {
        return '<tr><td>' + legible(t.desde) + '</td><td>' + legible(t.hasta) + '</td><td class="n">' + nf.format(t.dias) +
          '</td><td class="n">' + pct(t.usura) + '</td><td class="n">' + diaria(t.usura) + '</td><td class="n">' + pesos(t.int) + '</td></tr>';
      }).join('');
      var linea = estado.metodo === 'unica'
        ? pesos(o.v) + ' × ' + diaria(r.tramos[0].usura) + ' × ' + nf.format(r.dias) + ' días = ' + pesos(r.bruto)
        : 'Suma de ' + r.tramos.length + ' tramos mensuales';
      partes.push('<div class="liq-detalle-item">' +
        '<div class="liq-detalle-cab"><strong>' + esc(o.c || 'Obligación ' + (i + 1)) + '</strong><span class="liq-chip">' + nf.format(r.dias) + ' días de mora</span></div>' +
        '<div class="liq-tabla-caja"><table class="liq-tabla"><thead><tr><th>Desde</th><th>Hasta</th><th class="n">Días</th><th class="n">Usura</th><th class="n">Tasa diaria</th><th class="n">Interés</th></tr></thead>' +
        '<tbody>' + filas + '</tbody><tfoot>' +
        '<tr><td colspan="5">Interés calculado ' + pesos(r.bruto) + ', redondeado</td><td class="n"><b>' + pesos(r.interes) + '</b></td></tr>' +
        '<tr><td colspan="5">Total obligación (capital + intereses)</td><td class="n"><b>' + pesos((Number(o.v) || 0) + r.interes) + '</b></td></tr>' +
        '</tfoot></table></div><p class="liq-formula-linea">' + linea + '</p></div>');
    });
    $('detalle').innerHTML = partes.length ? partes.join('') : '<p class="liq-nota">Complete el valor, la fecha de vencimiento y la fecha de pago para ver el detalle.</p>';
  }

  /* ---------- Copiar ---------- */
  $('copiar').addEventListener('click', function () {
    var aviso = $('toast'), ta = $('copytxt');
    function respaldo() { ta.hidden = false; ta.value = textoCopia; ta.focus(); ta.select(); aviso.textContent = 'Seleccione el texto y cópielo con Ctrl+C.'; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(textoCopia).then(function () { ta.hidden = true; aviso.textContent = 'Liquidación copiada al portapapeles.'; }, respaldo);
    } else respaldo();
  });

  /* ---------- Tabla de tasas ---------- */
  function pintarTasas() {
    var l = tasas(), sm = document.querySelector('#tasas > summary');
    if (sm && l.length) {
      var mes = function (d) { return new Date(aUTC(d)).toLocaleDateString('es-CO', { month: 'long', year: 'numeric', timeZone: 'UTC' }); };
      sm.textContent = 'Tabla de tasas de usura (' + mes(l[l.length - 1].desde) + ' – ' + mes(l[0].desde) + ')';
    }
    $('t-body').innerHTML = tasas().map(function (r) {
      return '<tr class="' + (r.propia ? 'propia' : '') + '"><td>' + r.desde + '</td><td>' + r.hasta + '</td><td class="n">' + pct(r.usura) +
        '</td><td class="n">' + pct(r.usura - 2) + '</td><td class="n">' + diaria(r.usura) + '</td><td>' + esc(r.res) +
        (r.propia ? ' <span class="liq-chip">agregada</span>' : '') + '</td><td>' +
        (r.propia ? '<button class="liq-quitar" type="button" aria-label="Quitar tasa" data-tasa="' + r.desde + '">✕</button>' : '') + '</td></tr>';
    }).join('');
    $('t-body').querySelectorAll('[data-tasa]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-tasa');
        propias = propias.filter(function (p) { return p.desde !== k; });
        guardarPropias(); pintarTasas(); calcular();
      });
    });
  }
  $('t-add').addEventListener('click', function () {
    var m = $('t-mes').value, u = parseFloat(String($('t-usura').value).replace(',', '.')), aviso = $('t-toast');
    var resol = $('t-res').value.trim() || 'Agregada por el usuario';
    if (!m || !(u > 2 && u < 100)) { aviso.textContent = 'Indique el mes y una tasa de usura válida, por ejemplo 28,34.'; return; }
    var p = m.split('-').map(Number), ult = new Date(Date.UTC(p[0], p[1], 0)).toISOString().slice(0, 10);
    propias = propias.filter(function (x) { return x.desde !== m + '-01'; });
    propias.push({ desde: m + '-01', hasta: ult, usura: u, res: resol });
    guardarPropias(); pintarTasas(); calcular();
    aviso.textContent = 'Tasa de ' + m + ' guardada.';
  });
  (function () { var d = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 1); $('t-mes').value = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); })();

  pintarFilas(); pintarTasas(); calcular();
})();
