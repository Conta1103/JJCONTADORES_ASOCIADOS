/* ==========================================================================
   JJ Contadores & Asociados — Tasas de usura (Superfinanciera, consumo y ordinario)
   ÚNICO lugar donde se actualiza la tasa cada mes. La usan:
     · el liquidador de intereses de mora (js/liquidador-mora.js)
     · los indicadores de la página principal y el personaje Jota (js/mascota.js)
   Para agregar un mes nuevo: añada una fila al INICIO de la lista.
   Tasa moratoria art. 635 ET = usura − 2 puntos. Interés bancario corriente = usura ÷ 1,5.
   ========================================================================== */
(function () {
  'use strict';

  // [desde, hasta, tasa de usura E.A. %, resolución] — de la más reciente a la más antigua
  var TASAS = [
    ["2026-12-01", "2026-12-31", 29.27, "Resolución 1908 de noviembre 30 de 2026"],
    ["2026-11-01", "2026-11-30", 28.34, "Resolución 1707 de octubre 30 de 2026"],
    ["2026-10-01", "2026-10-31", 28.59, "Resolución 1472 de 2026"],
    ["2026-09-01", "2026-09-30", 29.24, "Resolución 1260 de 2026"],
    ["2026-08-01", "2026-08-31", 29.66, "Resolución 1139 de julio 31 de 2026"],
    ["2026-07-01", "2026-07-31", 28.79, "Resolución 0965 de junio 30 de 2026"],
    ["2026-06-01", "2026-06-30", 28.79, "Resolución 0823 de mayo 29 de 2026"],
    ["2026-05-01", "2026-05-31", 28.17, "Resolución 0662 de abril 30 de 2026"],
    ["2026-04-01", "2026-04-30", 26.76, "Resolución 0517 de marzo 27 de 2026"],
    ["2026-03-01", "2026-03-31", 25.52, "Resolución 0405 de febrero 27 de 2026"],
    ["2026-02-01", "2026-02-28", 25.23, "Resolución 0250 de enero 30 de 2026"],
    ["2026-01-01", "2026-01-31", 24.36, "Resolución 2288 de diciembre 26 de 2025"],
    ["2025-12-01", "2025-12-31", 25.02, "Resolución 2134 de noviembre 28 de 2025"],
    ["2025-11-01", "2025-11-30", 24.99, "Resolución 1995 de octubre 31 de 2025"],
    ["2025-10-01", "2025-10-31", 24.36, "Resolución 1821 de septiembre 30 de 2025"],
    ["2025-09-01", "2025-09-30", 25, "Resolución 1658 de agosto 29 de 2025"],
    ["2025-08-01", "2025-08-31", 25.17, "Resolución 1490 de julio 31 de 2025"],
    ["2025-07-01", "2025-07-31", 24.78, "Resolución 1254 de junio 27 de 2025"],
    ["2025-06-01", "2025-06-30", 25.55, "Resolución 1078 de mayo 30 de 2025"],
    ["2025-05-01", "2025-05-31", 25.97, "Resolución 0837 de abril 30 de 2025"],
    ["2025-04-01", "2025-04-30", 25.62, "Resolución 0579 de marzo 31 de 2025"],
    ["2025-03-01", "2025-03-31", 24.92, "Resolución 0352 de febrero 28 de 2025"],
    ["2025-02-01", "2025-02-28", 26.3, "Resolución 0138 de enero 30 de 2025"],
    ["2025-01-01", "2025-01-31", 24.89, "Resolución 2620 de diciembre 27 de 2024"],
    ["2024-12-01", "2024-12-31", 26.39, "Resolución 2394 de noviembre 30 de 2024"],
    ["2024-11-01", "2024-11-30", 27.9, "Resolución 2168 de octubre 31 de 2024"],
    ["2024-10-01", "2024-10-31", 28.17, "Resolución 1901 de septiembre 30 de 2024"],
    ["2024-09-01", "2024-09-30", 28.85, "Resolución 1688 de agosto 30 de 2024"],
    ["2024-08-01", "2024-08-31", 29.21, "Resolución 1519 de julio 31 de 2024"],
    ["2024-07-01", "2024-07-31", 29.49, "Resolución 1308 de junio 28 de 2024"],
    ["2024-06-01", "2024-06-30", 30.84, "Resolución 1143 de mayo 31 de 2024"],
    ["2024-05-01", "2024-05-31", 31.53, "Resolución 0872 de abril 30 de 2024"],
    ["2024-04-01", "2024-04-30", 33.09, "Resolución 0598 de marzo 21 de 2024"],
    ["2024-03-01", "2024-03-31", 33.3, "Resolución 0400 de febrero 29 de 2024"],
    ["2024-02-01", "2024-02-29", 34.97, "Resolución 0150 de enero 29 de 2024"],
    ["2024-01-01", "2024-01-31", 34.98, "Resolución 2331 de diciembre 29 de 2023"],
    ["2023-12-01", "2023-12-31", 37.56, "Resolución 2074 de noviembre 30 de 2023"],
    ["2023-11-01", "2023-11-30", 38.28, "Resolución 1801 de octubre 30 2023"],
    ["2023-10-01", "2023-10-31", 39.8, "Resolución 1520 de septiembre 27 de 2023"],
    ["2023-09-01", "2023-09-30", 42.05, "Resolución 1328 de agosto 31 de 2023"],
    ["2023-08-01", "2023-08-31", 43.13, "Resolución 1090 de julio 31 de 2023"],
    ["2023-07-01", "2023-07-31", 44.04, "Resolución 0945 de junio 30 de 2023"],
    ["2023-06-01", "2023-06-30", 44.64, "Resolución 0766 de mayo 31 de 2023"],
    ["2023-05-01", "2023-05-31", 45.41, "Resolución 0606 de abril 28 de 2023"],
    ["2023-04-01", "2023-04-30", 47.09, "Resolución 0472 de marzo 30 de 2023"],
    ["2023-03-01", "2023-03-31", 46.26, "Resolución 0236 de febrero 24 de 2023"],
    ["2023-02-01", "2023-02-28", 45.27, "Resolución 0100 de enero 27 de 2023"],
    ["2023-01-01", "2023-01-31", 43.26, "Resolución 1968 de diciembre 29 de 2022"],
    ["2022-12-01", "2022-12-31", 41.46, "Resolución 1715 de noviembre 30 de 2022"],
    ["2022-11-01", "2022-11-30", 38.67, "Resolución 1537 de octubre 28 de 2022"],
    ["2022-10-01", "2022-10-31", 36.915, "Resolución 1327 de septiembre 29 de 2022"],
    ["2022-09-01", "2022-09-30", 35.25, "Resolución 1126 de agosto 31 de 2022"],
    ["2022-08-01", "2022-08-31", 33.315, "Resolución 0973 de julio 29 de 2022"],
    ["2022-07-01", "2022-07-31", 31.92, "Resolución 0801 de junio 30 de 2022"],
    ["2022-06-01", "2022-06-30", 30.6, "Resolución 0617 de mayo 31 de 2022"],
    ["2022-05-01", "2022-05-31", 29.565, "Resolución 0498 de abril 29 de 2022"],
    ["2022-04-01", "2022-04-30", 28.575, "Resolución 0382 de marzo 31 de 2022"],
    ["2022-03-01", "2022-03-31", 27.71, "Resolución 0256 de febrero 25 de 2022"],
    ["2022-02-01", "2022-02-28", 27.45, "Resolución 0143 de enero 28 de 2022"],
    ["2022-01-01", "2022-01-31", 26.49, "Resolución 1597 de diciembre 30 de 2021"],
    ["2021-12-01", "2021-12-31", 26.19, "Resolución 1405 de noviembre 30 de 2021"],
    ["2021-11-01", "2021-11-30", 25.91, "Resolución 1259 de octubre 29 de 2021"],
    ["2021-10-01", "2021-10-31", 25.62, "Resolución 1095 de septiembre 30 de 2021"],
    ["2021-09-01", "2021-09-30", 25.79, "Resolución 0931 de agosto 30 de 2021"],
    ["2021-08-01", "2021-08-31", 25.86, "Resolución 0804 de julio 30 de 2021"],
    ["2021-07-01", "2021-07-31", 25.77, "Resolución 0622 de junio 30 de 2021"],
    ["2021-06-01", "2021-06-30", 25.82, "Resolución 0509 de mayo 28 de 2021"],
    ["2021-05-01", "2021-05-31", 25.83, "Resolución 0407 de abril 30 de 2021"],
    ["2021-04-01", "2021-04-30", 25.97, "Resolución 0305 de marzo 31 de 2021"],
    ["2021-03-01", "2021-03-31", 26.12, "Resolución 0161 de febrero 26 de 2021"],
    ["2021-02-01", "2021-02-28", 26.31, "Resolución 0064 de enero 29 de 2021"],
    ["2021-01-01", "2021-01-31", 25.98, "Resolución 1215 de diciembre 30 de 2020"],
    ["2020-12-01", "2020-12-31", 26.19, "Resolución 1034 de noviembre 26 de 2020"],
    ["2020-11-01", "2020-11-30", 26.76, "Resolución 0947 de octubre 29 de 2020"],
    ["2020-10-01", "2020-10-31", 27.14, "Resolución 0869 de septiembre 30 de 2020"],
    ["2020-09-01", "2020-09-30", 27.53, "Resolución 0769 de agosto 28 de 2020"],
    ["2020-08-01", "2020-08-31", 27.44, "Resolución 0685 de julio 31 de 2020"],
    ["2020-07-01", "2020-07-31", 27.18, "Resolución 0605 de junio 30 de 2020"],
    ["2020-06-01", "2020-06-30", 27.18, "Resolución 0505 de mayo 29 de 2020"],
    ["2020-05-01", "2020-05-31", 27.29, "Resolución 000437 de abril 30 de 2020"],
    ["2020-04-01", "2020-04-30", 28.04, "Resolución 000351 de marzo 27 de 2020"],
    ["2020-03-01", "2020-03-31", 28.43, "Resolución 000205 de febrero 27 de 2020"],
    ["2020-02-01", "2020-02-29", 28.59, "Resolución 0094 de enero 30 de 2020"],
    ["2020-01-01", "2020-01-31", 28.16, "Resolución 1768 de diciembre 27 de 2019"],
    ["2019-12-01", "2019-12-31", 28.37, "Resolución 1603 de noviembre 29 de 2019"],
    ["2019-11-01", "2019-11-30", 28.55, "Resolución 1474 de octubre 30 de 2019"],
    ["2019-10-01", "2019-10-31", 28.65, "Resolución 1293 de septiembre 30 de 2019"],
    ["2019-09-01", "2019-09-30", 28.98, "Resolución 1145 de agosto 30 de 2019"],
    ["2019-08-01", "2019-08-31", 28.98, "Resolución 1018 de julio 31 de 2019"],
    ["2019-07-01", "2019-07-31", 28.92, "Resolución 0829 de junio 28 de 2019"],
    ["2019-06-01", "2019-06-30", 28.95, "Resolución 0697 de mayo 30 de 2019"],
    ["2019-05-01", "2019-05-31", 29.01, "Resolución 0574 de abril 30 de 2019"],
    ["2019-04-01", "2019-04-30", 28.98, "Resolución 0389 de marzo 29 de 2019"],
    ["2019-03-01", "2019-03-31", 29.06, "Resolución 0263 de febrero 28 de 2019"],
    ["2019-02-01", "2019-02-28", 29.55, "Resolución 0111 de enero 31 de 2019"],
    ["2019-01-01", "2019-01-31", 28.74, "Resolución 1872 de diciembre 27 de 2018"],
    ["2018-12-01", "2018-12-31", 29.1, "Resolución 1708 de noviembre 29 de 2018"],
    ["2018-11-01", "2018-11-30", 29.24, "Resolución 1521 de octubre 28 de 2018"],
    ["2018-10-01", "2018-10-31", 29.45, "Resolución 1294 de septiembre 28 de 2018"],
    ["2018-09-01", "2018-09-30", 29.72, "Resolución 1112 de agosto 31 de 2018"],
    ["2018-08-01", "2018-08-31", 29.91, "Resolución 0954 de julio 31 de 2018"],
    ["2018-07-01", "2018-07-31", 30.05, "Resolución 0820 de junio 28 de 2018"],
    ["2018-06-01", "2018-06-30", 30.42, "Resolución 0687 de mayo 30 de 2018"],
    ["2018-05-01", "2018-05-31", 30.66, "Resolución 0527 de abril 27 de 2018"],
    ["2018-04-01", "2018-04-30", 30.72, "Resolución 0398 de marzo 28 de 2018"],
    ["2018-03-01", "2018-03-31", 31.02, "Resolución 0259 de febrero 28 de 2018"],
    ["2018-02-01", "2018-02-28", 31.52, "Resolución 0131 de enero 31 de 2018"],
    ["2018-01-01", "2018-01-31", 31.04, "Resolución 1890 de diciembre 28 de 2017"],
    ["2017-12-01", "2017-12-31", 31.16, "Resolución 1619 de noviembre 29 de 2017"],
    ["2017-11-01", "2017-11-30", 31.44, "Resolución 1447 de octubre 27 de 2017"],
    ["2017-10-01", "2017-10-31", 31.73, "Resolución 1298 de septiembre 29 de 2017"],
    ["2017-09-01", "2017-09-30", 32.22, "Resolución 1155 de agosto 30 de 2017"],
    ["2017-07-01", "2017-08-31", 32.97, "Resolución 907 de junio 30 de 2017"],
    ["2017-04-01", "2017-06-30", 33.5, "Resolución 0488 de marzo 28 de 2017"],
    ["2017-01-01", "2017-03-31", 33.51, "Resolución 1612 de diciembre 26 de 2016"],
    ["2016-10-01", "2016-12-31", 32.99, "Resolución 1233 de septiembre 29 de 2016"],
    ["2016-07-01", "2016-09-30", 32.01, "Resolución 0811 de junio 28 de 2016"],
    ["2016-04-01", "2016-06-30", 30.81, "Resolución 0334 de marzo 29 de 2016"],
    ["2016-01-01", "2016-03-31", 29.52, "Resolución 1788 de diciembre 28 de 2015"],
    ["2015-10-01", "2015-12-31", 29, "Resolución 1341 de septiembre 29 de 2015"],
    ["2015-07-01", "2015-09-30", 28.89, "Resolución 913 de junio 30 de 2015"],
    ["2015-04-01", "2015-06-30", 29.06, "Resolución 369 de marzo 30 de 2015"],
    ["2015-01-01", "2015-03-31", 28.82, "Resolución 2359 de diciembre 30 de 2014"],
    ["2014-10-01", "2014-12-31", 28.76, "Resolución 1707 de septiembre 30 de 2014"]
  ];

  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function pct(x) { return x.toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' %'; }

  /* Tasa vigente en una fecha (por defecto, hoy). Si el mes aún no está cargado y la fecha es
     posterior a la última tasa, devuelve la última con provisional = true (nunca queda vacío). */
  function tasaActual(fecha) {
    var s = fecha || iso(new Date()), fila = null, i;
    for (i = 0; i < TASAS.length; i++) if (TASAS[i][0] <= s && s <= TASAS[i][1]) { fila = TASAS[i]; break; }
    var provisional = false;
    if (!fila && TASAS.length && s > TASAS[0][1]) { fila = TASAS[0]; provisional = true; }
    if (!fila) return null;
    var m = Number(fila[0].slice(5, 7)) - 1;
    return { desde: fila[0], hasta: fila[1], usura: fila[2], res: fila[3], mora: fila[2] - 2, ibc: fila[2] / 1.5,
      mes: MESES[m], anio: fila[0].slice(0, 4), provisional: provisional };
  }

  window.JJ_TASAS = TASAS;
  window.JJ_TASA_ACTUAL = tasaActual;

  /* Rellena en la página los datos marcados con data-jj-tasa="mora | mora-mes | ibc". */
  function pintar() {
    var t = tasaActual();
    if (!t) return;
    var v = { 'mora': pct(t.mora) + ' E.A.', 'mora-mes': 'Mora art. 635 · ' + t.mes, 'ibc': pct(t.ibc) + ' E.A.' };
    Array.prototype.forEach.call(document.querySelectorAll('[data-jj-tasa]'), function (el) {
      var k = el.getAttribute('data-jj-tasa');
      if (v[k]) el.textContent = v[k];
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pintar); else pintar();
})();
