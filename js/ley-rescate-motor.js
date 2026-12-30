/* ==========================================================================
   JJ Contadores & Asociados — Ley de Rescate Económico (Ley 2646 de 2026)
   Motor de cálculo y parámetros. Sin dependencias del navegador (se prueba con Node).

   FUENTES: texto sancionado de la Ley 2646 del 24 de diciembre de 2026
   (arts. 47-54 personas naturales; 71-79 SIMPLE; 166 vigencia) frente al texto
   vigente del Estatuto Tributario (arts. 206, 241, 242, 254-1, 336, 383, 387, 592, 908).

   PARA ACTUALIZAR: cambie UVT (cuando la DIAN expida la resolución de 2027) y, si
   hay reglamentación, los parámetros de PARAMS. Todo está en UVT.
   ========================================================================== */
(function (raiz) {
  'use strict';

  /* ---------- UVT ---------- */
  var UVT = {
    2026: { valor: 52374, definitivo: true,  fuente: 'Resolución DIAN 000238 de 2025' },
    // La DIAN publicó el proyecto el 25-nov-2026 ($55.673). Cuando se expida la resolución
    // definitiva, ponga definitivo: true y ajuste el valor si cambia.
    2027: { valor: 55673, definitivo: false, fuente: 'Proyecto de resolución DIAN del 25 de noviembre de 2026' }
  };

  /* ---------- Tablas del art. 241 ET: [desde UVT, hasta UVT, tarifa, impuesto acumulado en UVT] ---------- */
  var T241_ANTES = [
    [0, 1090, 0, 0], [1090, 1700, 0.19, 0], [1700, 4100, 0.28, 116], [4100, 8670, 0.33, 788],
    [8670, 18970, 0.35, 2296], [18970, 31000, 0.37, 5901], [31000, Infinity, 0.39, 10352]
  ];
  var T241_DESPUES = [   // art. 48 Ley 2646
    [0, 720, 0, 0], [720, 1090, 0.09, 0], [1090, 1700, 0.19, 33], [1700, 4100, 0.28, 149],
    [4100, 8670, 0.33, 821], [8670, 18970, 0.35, 2329], [18970, 31000, 0.37, 5934], [31000, Infinity, 0.39, 10385]
  ];
  // Fuerza Pública (parágrafo del art. 241): conserva tabla propia, sin tramo del 9 %.
  var T241_FUERZA_PUBLICA = T241_ANTES;

  /* ---------- Tablas de retención en la fuente por salarios (art. 383 ET), base mensual en UVT ---------- */
  var T383_ANTES = [
    [0, 95, 0, 0], [95, 150, 0.19, 0], [150, 360, 0.28, 10], [360, 640, 0.33, 69],
    [640, 945, 0.35, 162], [945, 2300, 0.37, 268], [2300, Infinity, 0.39, 770]
  ];
  var T383_DESPUES = [   // art. 53 Ley 2646
    [0, 65, 0, 0], [65, 95, 0.09, 0], [95, 150, 0.19, 3], [150, 360, 0.28, 13], [360, 640, 0.33, 72],
    [640, 945, 0.35, 164], [945, 2300, 0.37, 271], [2300, Infinity, 0.39, 772]
  ];

  /* ---------- Parámetros de renta personas naturales ---------- */
  var PARAMS = {
    antes: {
      etiqueta: 'Régimen vigente (hasta el año gravable 2026)',
      exenta25Tope: 790,        // art. 206 num. 10 ET
      limiteGlobal: 1340,       // art. 336 num. 3 ET (40 % y tope en UVT)
      dependienteUVT: 72,       // art. 336 num. 3, inciso 2
      noDeclara: { ingresos: 1400, rlg: null, patrimonio: 4500 },   // art. 592 num. 1
      dividendos: 'integrados'  // art. 242 ET + descuento art. 254-1
    },
    despues: {
      etiqueta: 'Ley 2646 de 2026 (desde el año gravable 2027)',
      exenta25Tope: 630,        // art. 47
      limiteGlobal: 1180,       // art. 51
      dependienteUVT: 40,       // art. 52
      noDeclara: { ingresos: 1040, rlg: 720, patrimonio: 4500 },    // art. 54
      dividendos: 'cedula'      // art. 49 (nuevo art. 242)
    },
    limiteDependientes: 4,
    deduccion387Mensual: 32     // art. 387 inciso 2: 10 % de ingresos laborales, máx. 32 UVT al mes
  };

  /* ---------- SIMPLE: tarifa consolidada por grupo. [límite superior (UVT, exclusivo), tarifa] ---------- */
  var GRUPOS_SIMPLE = {
    1: { nombre: 'Tiendas pequeñas, minimercados, micromercados y peluquería' },
    2: { nombre: 'Comercio al por mayor y detal, servicios técnicos y mecánicos, industria, construcción y demás actividades' },
    3: { nombre: 'Expendio de comidas y bebidas y transporte' },
    4: { nombre: 'Servicios profesionales, de consultoría y científicos (factor intelectual)' }
  };
  var SIMPLE_ANTES = {   // art. 908 ET vigente, tope de ingresos 100.000 UVT
    1: [[6000, 0.012], [15000, 0.028], [30000, 0.044], [100000, 0.056]],
    2: [[6000, 0.016], [15000, 0.020], [30000, 0.035], [100000, 0.045]],
    3: [[6000, 0.031], [15000, 0.034], [30000, 0.040], [100000, 0.045]],
    4: [[6000, 0.059], [15000, 0.073], [30000, 0.120], [100000, 0.145]]
  };
  var SIMPLE_DESPUES = { // art. 75 Ley 2646 (nuevo art. 908 ET), tope 130.000 UVT
    1: [[6000, 0.012], [15000, 0.028], [30000, 0.044], [100000, 0.056], [130000, 0.081]],
    2: [[6000, 0.018], [15000, 0.022], [30000, 0.039], [100000, 0.054], [130000, 0.070]],
    3: [[6000, 0.034], [15000, 0.038], [30000, 0.055], [100000, 0.063], [130000, 0.085]],
    4: [[6000, 0.059], [15000, 0.073], [30000, 0.120], [100000, 0.145], [130000, 0.160]]
  };
  var TOPE_SIMPLE = { antes: 100000, despues: 130000 };

  /* ---------- Utilidades ---------- */
  function impuestoTabla(tabla, baseUVT) {
    if (!(baseUVT > 0)) return 0;
    for (var i = tabla.length - 1; i >= 0; i--) {
      if (baseUVT > tabla[i][0]) return (baseUVT - tabla[i][0]) * tabla[i][2] + tabla[i][3];
    }
    return 0;
  }
  function tramoTabla(tabla, baseUVT) {
    for (var i = tabla.length - 1; i >= 0; i--) if (baseUVT > tabla[i][0]) return tabla[i];
    return tabla[0];
  }
  function num(x) { x = Number(x); return isFinite(x) && x > 0 ? x : 0; }
  function mil(x) { return Math.round(x / 1000) * 1000; }

  /* ---------- Renta de personas naturales (cédula general + dividendos) ----------
     e = {
       laboral      ingresos laborales / honorarios SIN costos (admiten la exenta del 25 %)
       otros        otros ingresos de la cédula general (se depuran con costos)
       costos       costos y gastos imputables a "otros"
       incrngo      aportes obligatorios a salud y pensión (ingreso no constitutivo de renta)
       otrasExentas otras rentas exentas (AFC, pensión voluntaria, etc.)
       deducciones  deducciones limitadas (intereses de vivienda, salud prepagada, GMF 50 %...)
       dependientes número de dependientes (0 a 4 cuentan para la deducción adicional)
       dep387       true: aplica la deducción del art. 387 (10 % de ingresos laborales, máx. 32 UVT/mes)
       dividendos   dividendos de utilidades que ya tributaron en la sociedad (art. 49 num. 3)
       retenciones  retenciones y anticipos a favor
       patrimonio   patrimonio bruto al 31 de diciembre (opcional)
       fuerzaPublica true si es miembro de la Fuerza Pública
     } */
  function renta(e, regimen, uvtValor) {
    var P = PARAMS[regimen], u = uvtValor;
    var laboral = num(e.laboral), otros = num(e.otros), costos = num(e.costos), inr = num(e.incrngo);
    var otrasEx = num(e.otrasExentas), ded = num(e.deducciones), div = num(e.dividendos);
    var nDep = Math.min(Math.floor(num(e.dependientes)), PARAMS.limiteDependientes);
    var ingresos = laboral + otros;

    var neto = Math.max(0, ingresos - inr - costos);                       // base del 40 % (art. 336 num. 3)
    var ded387 = e.dep387 ? Math.min(0.10 * laboral, PARAMS.deduccion387Mensual * 12 * u) : 0;
    var base25 = Math.max(0, laboral - inr - ded - ded387 - otrasEx);
    var ex25 = Math.min(0.25 * base25, P.exenta25Tope * u);                // art. 206 num. 10
    var beneficios = ded + ded387 + otrasEx + ex25;
    var limite = Math.min(0.40 * neto, P.limiteGlobal * u);
    var aplicados = Math.min(beneficios, limite);
    var depExtra = nDep * P.dependienteUVT * u;                            // fuera del límite
    var rlg = Math.max(0, neto - aplicados - depExtra);

    var tablaGral = regimen === 'despues' && !e.fuerzaPublica ? T241_DESPUES : (e.fuerzaPublica ? T241_FUERZA_PUBLICA : T241_ANTES);
    var impuestoGeneral, impuestoDividendos = 0, descuentoDiv = 0, baseTabla = rlg, impuestoTotalTabla;

    if (P.dividendos === 'integrados') {
      baseTabla = rlg + div;                                               // dividendos se suman a la tabla
      impuestoTotalTabla = impuestoTabla(tablaGral, baseTabla / u) * u;
      impuestoGeneral = impuestoTabla(tablaGral, rlg / u) * u;
      impuestoDividendos = impuestoTotalTabla - impuestoGeneral;
      descuentoDiv = Math.max(0, div / u - 1090) * 0.19 * u;              // art. 254-1
      impuestoDividendos -= descuentoDiv;
    } else {
      impuestoGeneral = impuestoTabla(tablaGral, rlg / u) * u;
      impuestoDividendos = Math.max(0, div / u - 300) * 0.10 * u;         // art. 242 (nuevo)
    }
    var impuesto = Math.max(0, impuestoGeneral + impuestoDividendos);
    var saldo = impuesto - num(e.retenciones);

    // ¿Obligado a declarar? (art. 592 num. 1; los demás supuestos del E.T. no cambian)
    var nd = P.noDeclara, ingresosBrutos = ingresos + div, pat = num(e.patrimonio);
    var obligadoPor = [];
    if (ingresosBrutos >= nd.ingresos * u) obligadoPor.push('ingresos brutos ≥ ' + nd.ingresos.toLocaleString('es-CO') + ' UVT');
    if (nd.rlg != null && rlg > nd.rlg * u) obligadoPor.push('renta líquida gravable > ' + nd.rlg + ' UVT');
    if (pat > nd.patrimonio * u) obligadoPor.push('patrimonio bruto > ' + nd.patrimonio.toLocaleString('es-CO') + ' UVT');

    return {
      regimen: regimen, uvt: u, ingresos: ingresos, incrngo: inr, costos: costos, neto: neto,
      ded387: ded387, ex25: ex25, base25: base25, beneficios: beneficios, limite: limite, aplicados: aplicados,
      depExtra: depExtra, rlg: rlg, rlgUVT: rlg / u, tramo: tramoTabla(tablaGral, rlg / u),
      impuestoGeneral: impuestoGeneral, impuestoDividendos: impuestoDividendos, descuentoDiv: descuentoDiv,
      impuesto: impuesto, saldo: saldo, ingresosBrutos: ingresosBrutos,
      obligado: obligadoPor.length > 0, obligadoPor: obligadoPor, topeIngresos: nd.ingresos * u
    };
  }

  function comparar(e, uvtValor) {
    var a = renta(e, 'antes', uvtValor), d = renta(e, 'despues', uvtValor);
    return { antes: a, despues: d, diferencia: d.impuesto - a.impuesto };
  }

  /* ---------- Retención en la fuente por salarios (base mensual ya depurada) ---------- */
  function retencion(baseMensual, regimen, uvtValor) {
    var t = regimen === 'despues' ? T383_DESPUES : T383_ANTES;
    return impuestoTabla(t, baseMensual / uvtValor) * uvtValor;
  }

  /* ---------- SIMPLE ---------- */
  function tarifaSimple(grupo, ingresosUVT, regimen) {
    var t = (regimen === 'despues' ? SIMPLE_DESPUES : SIMPLE_ANTES)[grupo], tope = TOPE_SIMPLE[regimen];
    if (!t || !(ingresosUVT >= 0) || ingresosUVT >= tope) return null;    // fuera del régimen
    for (var i = 0; i < t.length; i++) if (ingresosUVT < t[i][0]) return t[i][1];
    return null;
  }
  /* s = { ingresos, grupo, costos, aportes (obligatorios del titular, INCRNGO), icaPorMil } */
  function simpleVsOrdinario(s, uvtValor) {
    var ing = num(s.ingresos), iUVT = ing / uvtValor, g = Number(s.grupo) || 2;
    var tAntes = tarifaSimple(g, iUVT, 'antes'), tDesp = tarifaSimple(g, iUVT, 'despues');
    var simpleAntes = tAntes == null ? null : ing * tAntes;
    var simpleDesp = tDesp == null ? null : ing * tDesp;
    var base = Math.max(0, ing - num(s.costos) - num(s.aportes));
    var rentaOrd = impuestoTabla(T241_DESPUES, base / uvtValor) * uvtValor;
    var rentaOrdAntes = impuestoTabla(T241_ANTES, base / uvtValor) * uvtValor;
    var ica = ing * num(s.icaPorMil) / 1000;
    return {
      ingresosUVT: iUVT, grupo: g, tarifaAntes: tAntes, tarifaDespues: tDesp,
      simpleAntes: simpleAntes, simpleDespues: simpleDesp,
      cambioSimple: (simpleAntes != null && simpleDesp != null) ? simpleDesp - simpleAntes : null,
      baseOrdinario: base, rentaOrdinarioAntes: rentaOrdAntes, rentaOrdinario: rentaOrd, ica: ica,
      ordinarioTotal: rentaOrd + ica,
      mejor: simpleDesp == null ? 'ordinario' : (simpleDesp <= rentaOrd + ica ? 'simple' : 'ordinario'),
      fueraDelTope: iUVT >= TOPE_SIMPLE.despues
    };
  }

  var API = {
    UVT: UVT, PARAMS: PARAMS, GRUPOS_SIMPLE: GRUPOS_SIMPLE, SIMPLE_ANTES: SIMPLE_ANTES, SIMPLE_DESPUES: SIMPLE_DESPUES,
    TOPE_SIMPLE: TOPE_SIMPLE, T241_ANTES: T241_ANTES, T241_DESPUES: T241_DESPUES, T383_ANTES: T383_ANTES, T383_DESPUES: T383_DESPUES,
    impuestoTabla: impuestoTabla, renta: renta, comparar: comparar, retencion: retencion,
    tarifaSimple: tarifaSimple, simpleVsOrdinario: simpleVsOrdinario, mil: mil
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  raiz.JJ_RESCATE = API;
})(typeof window !== 'undefined' ? window : globalThis);
