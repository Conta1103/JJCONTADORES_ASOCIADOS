/* ==========================================================================
   JJ Contadores & Asociados — Ley de Rescate Económico: interfaz
   Usa js/ley-rescate-motor.js (parámetros y fórmulas). No envía datos a ningún servidor.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.JJ_RESCATE;
  if (!M) return;

  var nf = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pesos(x) { x = Math.round(x); return (x < 0 ? '−$' : '$') + nf.format(Math.abs(x)); }
  function pesosSigno(x) { x = Math.round(x); return x === 0 ? '$0' : (x > 0 ? '+' : '−') + '$' + nf.format(Math.abs(x)); }
  function pct(x, d) { return (x * 100).toLocaleString('es-CO', { minimumFractionDigits: d == null ? 1 : d, maximumFractionDigits: d == null ? 1 : d }) + ' %'; }
  function uvtTxt(x) { return x.toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' UVT'; }

  /* ---------- Campos de dinero ---------- */
  var DINERO = ['c-uvt', 'c-laboral', 'c-otros', 'c-costos', 'c-div', 'c-incrngo', 'c-ded', 'c-exe', 'c-ret', 'c-pat', 't-base', 's-ing', 's-cos', 's-apo'];
  function val(id) { var el = $(id); return el ? Number(String(el.value).replace(/[^\d]/g, '')) || 0 : 0; }
  function poner(id, v) { var el = $(id); if (el) el.value = v ? nf.format(v) : ''; }
  function ponerTexto(id, v) { var el = $(id); if (el) el.value = v; }
  DINERO.forEach(function (id) {
    var el = $(id);
    if (!el) return;
    el.addEventListener('blur', function () { poner(id, val(id)); });
  });

  var ejemploActivo = null;
  var UVT27 = M.UVT[2027];

  /* ---------- Aviso de UVT ---------- */
  (function () {
    var a = $('aviso-uvt');
    if (!a) return;
    a.innerHTML = UVT27.definitivo
      ? 'UVT 2027: <b>' + pesos(UVT27.valor) + '</b> (' + esc(UVT27.fuente) + ').'
      : '<b>UVT 2027 por confirmar.</b> Las calculadoras usan <b>' + pesos(UVT27.valor) + '</b>, el valor propuesto por la DIAN en su proyecto de resolución del 25 de noviembre de 2026. Puede cambiarlo en el campo «Valor de la UVT»; esta página se actualizará cuando se expida la resolución definitiva.';
  })();

  /* ---------- Calculadora de renta ---------- */
  function leerRenta() {
    return {
      laboral: val('c-laboral'), otros: val('c-otros'), costos: val('c-costos'), dividendos: val('c-div'),
      incrngo: val('c-incrngo'), deducciones: val('c-ded'), otrasExentas: val('c-exe'), retenciones: val('c-ret'),
      patrimonio: val('c-pat'), dependientes: Number($('c-dep').value) || 0,
      dep387: $('c-387').checked, fuerzaPublica: $('c-fp').checked
    };
  }
  function uvtActual() { return val('c-uvt') || UVT27.valor; }

  function fila(etq, a, d, o) {
    o = o || {};
    var f = o.f || pesos, dif = '';
    var cls = (o.total ? 'total ' : '') + (o.sub ? 'sub' : '');
    if (!o.sinDif) {
      var x = d - a;
      var c = o.imp ? (x > 0.5 ? ' sube' : (x < -0.5 ? ' baja' : '')) : '';
      dif = '<td class="n' + c + '">' + (o.f ? '—' : pesosSigno(x)) + '</td>';
    } else dif = '<td class="n">—</td>';
    return '<tr class="' + cls + '"><td>' + etq + '</td><td class="n">' + f(a) + '</td><td class="n">' + f(d) + '</td>' + dif + '</tr>';
  }

  var textoCopia = '';
  function calcular() {
    var e = leerRenta(), u = uvtActual(), r = M.comparar(e, u), a = r.antes, d = r.despues;
    var rows = [
      fila('Ingresos brutos (cédula general)', a.ingresos, d.ingresos),
      fila('(−) Aportes obligatorios a salud y pensión', a.incrngo, d.incrngo, { sub: true }),
      fila('(−) Costos y gastos', a.costos, d.costos, { sub: true }),
      fila('= Renta líquida antes de beneficios', a.neto, d.neto, { total: true }),
      fila('Renta exenta del 25 % (tope ' + M.PARAMS.antes.exenta25Tope + ' / ' + M.PARAMS.despues.exenta25Tope + ' UVT)', a.ex25, d.ex25, { sub: true }),
      fila('Deducciones y otras rentas exentas', a.beneficios - a.ex25, d.beneficios - d.ex25, { sub: true }),
      fila('Límite: 40 % y tope de ' + nf.format(M.PARAMS.antes.limiteGlobal) + ' / ' + nf.format(M.PARAMS.despues.limiteGlobal) + ' UVT', a.limite, d.limite, { sub: true }),
      fila('(−) Beneficios aplicados', a.aplicados, d.aplicados),
      fila('(−) Deducción adicional por dependientes (' + M.PARAMS.antes.dependienteUVT + ' / ' + M.PARAMS.despues.dependienteUVT + ' UVT cada uno)', a.depExtra, d.depExtra),
      fila('= Renta líquida gravable', a.rlg, d.rlg, { total: true }),
      fila('Renta líquida gravable en UVT', a.rlgUVT, d.rlgUVT, { f: uvtTxt, sub: true }),
      fila('Tarifa marginal del tramo', a.tramo[2], d.tramo[2], { f: function (x) { return pct(x, 0); }, sub: true }),
      fila('Impuesto sobre la renta líquida gravable', M.mil(a.impuestoGeneral), M.mil(d.impuestoGeneral), { imp: true }),
      fila('Impuesto sobre dividendos', M.mil(a.impuestoDividendos), M.mil(d.impuestoDividendos), { imp: true }),
      fila('= Impuesto a cargo', M.mil(a.impuesto), M.mil(d.impuesto), { total: true, imp: true }),
      fila('(−) Retenciones y anticipos', e.retenciones, e.retenciones, { sub: true }),
      fila('= Saldo a pagar (negativo: a favor)', M.mil(a.saldo), M.mil(d.saldo), { total: true, imp: true })
    ];
    $('c-tabla').querySelector('tbody').innerHTML = rows.join('');

    var difImp = M.mil(d.impuesto) - M.mil(a.impuesto);
    $('r-etq').textContent = difImp >= 0 ? 'Mayor impuesto con la ley' : 'Menor impuesto con la ley';
    $('r-dif').textContent = pesos(Math.abs(difImp));
    $('r-ant').textContent = pesos(M.mil(a.impuesto));
    $('r-des').textContent = pesos(M.mil(d.impuesto));
    $('r-uvt').textContent = uvtTxt(d.rlgUVT);
    $('r-tar').textContent = pct(d.tramo[2], 0);
    $('r-decl-a').textContent = a.obligado ? 'Sí' : 'No';
    $('r-decl-d').textContent = d.obligado ? 'Sí' : 'No';

    var al = [];
    if (ejemploActivo) al.push({ t: 'Se cargó el <b>' + esc(ejemploActivo) + '</b>. Reemplace las cifras por las suyas.' });
    if (!d.ingresos && !e.dividendos) al.push({ t: 'Ingrese sus ingresos para ver el cálculo.' });
    if (d.obligado && !a.obligado) al.push({ t: '<b>Con la ley quedaría obligado a declarar renta</b> por: ' + esc(d.obligadoPor.join('; ')) + '. Con el régimen vigente no lo estaba.' });
    else if (d.obligado) al.push({ t: 'Debe declarar renta con la ley por: ' + esc(d.obligadoPor.join('; ')) + '.' });
    if (d.beneficios > d.limite + 1) al.push({ t: 'Las rentas exentas y deducciones (' + pesos(d.beneficios) + ') superan el límite de la ley (' + pesos(d.limite) + '); solo se aplica el límite.' });
    if (!d.obligado && d.ingresos) al.push({ t: 'Con los datos ingresados no se cumple ningún supuesto de obligación del art. 592 ET. Verifique además los topes de consumos con tarjeta, compras y consignaciones bancarias, y si es responsable de IVA.' });
    $('c-alertas').innerHTML = al.map(function (x) { return '<div class="liq-alerta">' + x.t + '</div>'; }).join('');

    var L = ['LEY DE RESCATE ECONÓMICO (Ley 2646 de 2026) — Efecto en renta de personas naturales', 'JJ Contadores & Asociados', 'UVT usada: ' + pesos(u) + (UVT27.definitivo ? '' : ' (propuesta DIAN, por confirmar)'), '',
      'Ingresos brutos: ' + pesos(d.ingresos),
      'Renta líquida gravable vigente: ' + pesos(a.rlg) + ' | con la ley: ' + pesos(d.rlg) + ' (' + uvtTxt(d.rlgUVT) + ')',
      'Impuesto a cargo vigente: ' + pesos(M.mil(a.impuesto)),
      'Impuesto a cargo con la ley: ' + pesos(M.mil(d.impuesto)),
      (difImp >= 0 ? 'Mayor impuesto: ' : 'Menor impuesto: ') + pesos(Math.abs(difImp)),
      'Debe declarar (vigente / ley): ' + (a.obligado ? 'Sí' : 'No') + ' / ' + (d.obligado ? 'Sí' : 'No'), '',
      'Estimación con base en el texto sancionado. Verifique con la reglamentación de la DIAN.'];
    textoCopia = L.join('\n');
  }

  // Cualquier cambio del usuario en la calculadora quita la nota de ejemplo
  ['c-uvt', 'c-dep', 'c-laboral', 'c-otros', 'c-costos', 'c-div', 'c-incrngo', 'c-ded', 'c-exe', 'c-ret', 'c-pat', 'c-387', 'c-fp'].forEach(function (id) {
    var el = $(id);
    el.addEventListener('input', function () { ejemploActivo = null; calcular(); retencion(); simple(); ejemplos(); });
    el.addEventListener('change', function () { ejemploActivo = null; calcular(); retencion(); simple(); ejemplos(); });
  });
  $('c-sugerir').addEventListener('click', function () {
    poner('c-incrngo', Math.round(val('c-laboral') * 0.08)); ejemploActivo = null; calcular();
  });
  $('c-limpiar').addEventListener('click', function () {
    ['c-laboral', 'c-otros', 'c-costos', 'c-div', 'c-incrngo', 'c-ded', 'c-exe', 'c-ret', 'c-pat'].forEach(function (id) { $(id).value = ''; });
    $('c-dep').value = '0'; $('c-387').checked = false; $('c-fp').checked = false; ejemploActivo = null; calcular();
  });
  $('c-copiar').addEventListener('click', function () {
    var aviso = $('c-toast'), ta = $('c-copytxt');
    function respaldo() { ta.hidden = false; ta.value = textoCopia; ta.focus(); ta.select(); aviso.textContent = 'Seleccione el texto y cópielo con Ctrl+C.'; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(textoCopia).then(function () { ta.hidden = true; aviso.textContent = 'Resumen copiado al portapapeles.'; }, respaldo);
    } else respaldo();
  });

  /* ---------- Retención en la fuente ---------- */
  function retencion() {
    var u = uvtActual(), base = val('t-base'), c = $('t-res');
    if (!base) { c.innerHTML = '<p class="liq-nota">Ingrese la base mensual para comparar.</p>'; return; }
    var a = M.mil(M.retencion(base, 'antes', u)), d = M.mil(M.retencion(base, 'despues', u)), x = d - a;
    c.innerHTML =
      '<div class="rc-tarjeta"><small>Base en UVT</small><strong>' + uvtTxt(base / u) + '</strong><span>Mensual</span></div>' +
      '<div class="rc-tarjeta"><small>Retención vigente</small><strong>' + pesos(a) + '</strong><span>Tabla del art. 383 hasta 2026</span></div>' +
      '<div class="rc-tarjeta"><small>Retención con la ley</small><strong>' + pesos(d) + '</strong><span>Tabla del art. 53 de la Ley 2646</span></div>' +
      '<div class="rc-tarjeta ' + (x > 0 ? 'sube' : (x < 0 ? 'baja' : '')) + '"><small>Diferencia mensual</small><strong>' + pesosSigno(x) + '</strong><span>' + (x > 0 ? 'Le retienen más cada mes' : (x < 0 ? 'Le retienen menos' : 'Sin cambio')) + '</span></div>';
  }
  $('t-base').addEventListener('input', retencion);

  /* ---------- SIMPLE ---------- */
  function tablaTarifas() {
    var cab = '<thead><tr><th>Ingresos brutos anuales (UVT)</th><th class="n">Vigente</th><th class="n">Ley 2646</th></tr></thead>';
    var cuerpo = '';
    [1, 2, 3, 4].forEach(function (g) {
      cuerpo += '<tr class="grupo"><td colspan="3">' + esc(M.GRUPOS_SIMPLE[g].nombre) + '</td></tr>';
      var A = M.SIMPLE_ANTES[g], D = M.SIMPLE_DESPUES[g], prev = 0;
      D.forEach(function (t, i) {
        var antes = A[i] ? A[i][1] : null, desp = t[1];
        var cambia = antes == null || Math.abs(antes - desp) > 1e-9;
        cuerpo += '<tr><td>' + nf.format(prev) + ' a menos de ' + nf.format(t[0]) + '</td>' +
          '<td class="n' + (antes == null ? ' nuevo' : '') + '">' + (antes == null ? 'No aplicaba' : pct(antes)) + '</td>' +
          '<td class="n' + (cambia ? ' cambia' : '') + '">' + pct(desp) + '</td></tr>';
        prev = t[0];
      });
    });
    $('s-tarifas').innerHTML = cab + '<tbody>' + cuerpo + '</tbody>';
  }

  function simple() {
    var u = uvtActual(), ing = val('s-ing'), c = $('s-res');
    if (!ing) { c.innerHTML = '<p class="liq-nota">Ingrese los ingresos brutos del año para comparar.</p>'; return; }
    var ica = parseFloat(String($('s-ica').value).replace(',', '.')) || 0;
    var r = M.simpleVsOrdinario({ ingresos: ing, grupo: $('s-grupo').value, costos: val('s-cos'), aportes: val('s-apo'), icaPorMil: ica }, u);
    var h = '<div class="rc-tarjeta"><small>Ingresos en UVT</small><strong>' + nf.format(Math.round(r.ingresosUVT)) + '</strong><span>Tope SIMPLE: 100.000 vigente / 130.000 con la ley</span></div>';
    if (r.fueraDelTope) {
      h += '<div class="rc-tarjeta ancha"><small>Fuera del régimen</small><strong>Supera 130.000 UVT</strong><span>Con estos ingresos no puede pertenecer al SIMPLE.</span></div>';
    } else {
      h += '<div class="rc-tarjeta"><small>SIMPLE vigente</small><strong>' + (r.simpleAntes == null ? 'No aplicaba' : pesos(r.simpleAntes)) + '</strong><span>' + (r.tarifaAntes == null ? 'Superaba 100.000 UVT' : 'Tarifa ' + pct(r.tarifaAntes)) + '</span></div>';
      var cs = r.cambioSimple;
      h += '<div class="rc-tarjeta ' + (cs > 0 ? 'sube' : (cs < 0 ? 'baja' : '')) + '"><small>SIMPLE con la ley</small><strong>' + pesos(r.simpleDespues) + '</strong><span>Tarifa ' + pct(r.tarifaDespues) + (cs == null ? '' : ' · ' + pesosSigno(cs) + ' frente a la vigente') + '</span></div>';
    }
    h += '<div class="rc-tarjeta"><small>Ordinario con la ley</small><strong>' + pesos(r.ordinarioTotal) + '</strong><span>Renta ' + pesos(M.mil(r.rentaOrdinario)) + ' + ICA ' + pesos(r.ica) + '</span></div>';
    if (!r.fueraDelTope) {
      var dif = Math.abs(r.ordinarioTotal - r.simpleDespues);
      h += '<div class="rc-tarjeta ancha mejor"><small>Con estos datos</small><strong>' + (r.mejor === 'simple' ? 'El SIMPLE resulta menor' : 'El régimen ordinario resulta menor') + ' por ' + pesos(dif) + '</strong><span>Estimación simplificada: revise exclusiones, IVA, descuentos y su caso completo antes de decidir. La opción de ingresar al SIMPLE tiene fecha límite cada año.</span></div>';
    }
    c.innerHTML = h;
  }
  ['s-grupo', 's-ing', 's-cos', 's-apo', 's-ica'].forEach(function (id) { $(id).addEventListener('input', simple); $(id).addEventListener('change', simple); });

  /* ---------- Ejemplos ---------- */
  var EJEMPLOS = [
    { id: 'A', tipo: 'renta', titulo: '1. Asalariado con dos dependientes',
      texto: 'Salario de $9.000.000 al mes durante 12 meses, aportes obligatorios del 8 % y dos dependientes.',
      datos: { laboral: 108000000, incrngo: 8640000, dependientes: 2 } },
    { id: 'B', tipo: 'renta', titulo: '2. Socio que recibe dividendos',
      texto: 'Recibe $100.000.000 de dividendos de utilidades que ya tributaron en la sociedad y no tiene otros ingresos.',
      datos: { dividendos: 100000000 } },
    { id: 'C', tipo: 'simple', titulo: '3. Profesional independiente: ¿SIMPLE u ordinario?',
      texto: 'Servicios profesionales con ingresos de $240.000.000, costos y gastos de $60.000.000, aportes obligatorios de $20.000.000 e ICA de 7 por mil.',
      datos: { grupo: 4, ingresos: 240000000, costos: 60000000, aportes: 20000000, ica: 7 } },
    { id: 'D', tipo: 'simple', titulo: '4. Comerciante en el SIMPLE: sube la tarifa',
      texto: 'Comercio al detal con ingresos de $1.200.000.000. Está en el rango de 15.000 a 30.000 UVT, cuya tarifa pasa de 3,5 % a 3,9 %.',
      datos: { grupo: 2, ingresos: 1200000000, costos: 900000000, aportes: 0, ica: 7 } }
  ];

  function ejemplos() {
    var u = uvtActual(), h = '';
    EJEMPLOS.forEach(function (ej) {
      var dl = '';
      if (ej.tipo === 'renta') {
        var r = M.comparar(ej.datos, u), x = M.mil(r.despues.impuesto) - M.mil(r.antes.impuesto);
        dl = '<dt>Renta líquida gravable (ley)</dt><dd>' + pesos(r.despues.rlg) + '</dd>' +
          '<dt>Impuesto vigente</dt><dd>' + pesos(M.mil(r.antes.impuesto)) + '</dd>' +
          '<dt>Impuesto con la ley</dt><dd>' + pesos(M.mil(r.despues.impuesto)) + '</dd>' +
          '<dt>Diferencia</dt><dd class="' + (x > 0 ? 'sube' : (x < 0 ? 'baja' : '')) + '">' + pesosSigno(x) + '</dd>';
      } else {
        var s = M.simpleVsOrdinario({ ingresos: ej.datos.ingresos, grupo: ej.datos.grupo, costos: ej.datos.costos, aportes: ej.datos.aportes, icaPorMil: ej.datos.ica }, u);
        var cs = s.cambioSimple;
        dl = '<dt>SIMPLE vigente</dt><dd>' + pesos(s.simpleAntes) + '</dd>' +
          '<dt>SIMPLE con la ley</dt><dd>' + pesos(s.simpleDespues) + '</dd>' +
          '<dt>Cambio en el SIMPLE</dt><dd class="' + (cs > 0 ? 'sube' : (cs < 0 ? 'baja' : '')) + '">' + pesosSigno(cs) + '</dd>' +
          '<dt>Ordinario (renta + ICA)</dt><dd>' + pesos(s.ordinarioTotal) + '</dd>' +
          '<dt>Resulta menor</dt><dd>' + (s.mejor === 'simple' ? 'SIMPLE' : 'Ordinario') + '</dd>';
      }
      h += '<article class="rc-ejemplo"><h3>' + esc(ej.titulo) + '</h3><p>' + esc(ej.texto) + '</p><dl>' + dl + '</dl>' +
        '<button type="button" class="liq-boton-linea" data-ej="' + ej.id + '">Cargar en la calculadora</button></article>';
    });
    $('ejemplos-lista').innerHTML = h;
  }
  $('ejemplos-lista').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-ej]');
    if (!b) return;
    var ej = EJEMPLOS.filter(function (x) { return x.id === b.getAttribute('data-ej'); })[0], d = ej.datos;
    if (ej.tipo === 'renta') {
      ['c-laboral', 'c-otros', 'c-costos', 'c-div', 'c-incrngo', 'c-ded', 'c-exe', 'c-ret', 'c-pat'].forEach(function (id) { $(id).value = ''; });
      poner('c-laboral', d.laboral); poner('c-incrngo', d.incrngo); poner('c-div', d.dividendos);
      $('c-dep').value = String(d.dependientes || 0); $('c-387').checked = false; $('c-fp').checked = false;
      ejemploActivo = 'ejemplo ' + ej.titulo.replace(/^\d+\.\s*/, '').toLowerCase();
      calcular();
      $('calculadora').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      $('s-grupo').value = String(d.grupo); poner('s-ing', d.ingresos); poner('s-cos', d.costos); poner('s-apo', d.aportes); ponerTexto('s-ica', d.ica);
      simple();
      $('simple').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  /* ---------- Inicio ---------- */
  poner('c-uvt', UVT27.valor);
  var ini = EJEMPLOS[0].datos;
  poner('c-laboral', ini.laboral); poner('c-incrngo', ini.incrngo); $('c-dep').value = String(ini.dependientes);
  ejemploActivo = 'ejemplo ' + EJEMPLOS[0].titulo.replace(/^\d+\.\s*/, '').toLowerCase();
  var d0 = EJEMPLOS[2].datos;
  $('s-grupo').value = String(d0.grupo); poner('s-ing', d0.ingresos); poner('s-cos', d0.costos); poner('s-apo', d0.aportes);
  poner('t-base', 9000000 * 0.9);
  tablaTarifas(); calcular(); retencion(); simple(); ejemplos();
})();
