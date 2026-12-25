/* Calculadora de beneficio tributario por inversión en CTeI (Colombia).
   Reglas verificadas el 2026-12-25. Ver fuentes en calculadora.html. */
(function (global) {
  "use strict";

  var REGLAS = {
    descuento: 0.30,        // art. 256 ET (art. 21 Ley 2277 de 2022)
    credito: 0.50,          // art. 256-1 ET, solo mipymes
    topeDescuento: 0.25,    // art. 258 ET: 255 + 256 + 257 <= 25% del impuesto a cargo
    anosArrastre: 4,        // art. 258 ET: exceso en los 4 periodos siguientes
    vigenciaCredito: 2,     // art. 256-1 par. 5: 2 años desde el certificado
    tidisUVT: 1000,         // art. 256-1: TIDIS si el crédito pasa de 1.000 UVT
    tarifaRenta: 0.35       // tarifa general de renta de personas jurídicas
  };

  // Decreto 957 de 2019: límites superiores en UVT [micro, pequeña, mediana]
  var RANGOS = {
    manufactura: [23563, 204995, 1736565],
    servicios: [32988, 131951, 483034],
    comercio: [44769, 431196, 2160692]
  };

  var NOMBRES = { micro: "una microempresa", pequena: "una pequeña empresa", mediana: "una mediana empresa", grande: "una gran empresa" };

  function tamanoPorIngresos(sector, ingresos, uvt) {
    if (!(ingresos > 0) || !(uvt > 0)) return null;
    var r = RANGOS[sector] || RANGOS.manufactura;
    var enUVT = ingresos / uvt;
    if (enUVT <= r[0]) return "micro";
    if (enUVT <= r[1]) return "pequena";
    if (enUVT <= r[2]) return "mediana";
    return "grande";
  }

  function calcular(d) {
    var res = { aplica: true, motivo: "", tamano: d.tamano, mipyme: false };
    if (d.regimen === "simple") {
      res.aplica = false;
      res.motivo = "Las empresas del Régimen Simple de Tributación no pueden usar el descuento ni el crédito fiscal, porque no pagan impuesto de renta (Concepto DIAN 1431 de 2025).";
      return res;
    }
    if (d.regimen === "esal") {
      res.aplica = false;
      res.motivo = "Las entidades sin ánimo de lucro del régimen especial no pueden usar el descuento ni el crédito fiscal (Concepto DIAN 1431 de 2025).";
      return res;
    }
    var inv = d.inversion > 0 ? d.inversion : 0;
    res.mipyme = d.tamano === "micro" || d.tamano === "pequena" || d.tamano === "mediana";

    // Impuesto a cargo: el dato directo, o la renta líquida por la tarifa general
    var impuesto = null, impuestoEstimado = false;
    if (d.impuesto > 0) impuesto = d.impuesto;
    else if (d.renta > 0) { impuesto = d.renta * REGLAS.tarifaRenta; impuestoEstimado = true; }
    res.impuesto = impuesto;
    res.impuestoEstimado = impuestoEstimado;

    // Opción A: descuento del 30%
    var desc = inv * REGLAS.descuento;
    var a = { total: desc, esteAno: null, arrastre: null, tope: null };
    if (impuesto !== null) {
      var otros = d.otros > 0 ? d.otros : 0;
      var tope = Math.max(0, impuesto * REGLAS.topeDescuento - otros);
      a.tope = tope;
      a.esteAno = Math.min(desc, tope);
      a.arrastre = desc - a.esteAno;
      // Cuánto podría usarse en total si el impuesto se mantiene igual los 4 años siguientes
      a.usableConMismoImpuesto = Math.min(desc, tope * (1 + REGLAS.anosArrastre));
    }
    res.descuento = a;

    // Opción B: crédito fiscal del 50% (solo mipymes)
    if (res.mipyme) {
      var cred = inv * REGLAS.credito;
      res.credito = {
        total: cred,
        tidis: d.uvt > 0 ? cred > REGLAS.tidisUVT * d.uvt : false
      };
    }
    return res;
  }

  global.CalcCTeI = { REGLAS: REGLAS, RANGOS: RANGOS, tamanoPorIngresos: tamanoPorIngresos, calcular: calcular };
  if (typeof module !== "undefined" && module.exports) module.exports = global.CalcCTeI;

  // ---------- Interfaz ----------
  if (typeof document === "undefined") return;

  var $ = function (id) { return document.getElementById(id); };
  var fmt = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });
  var pesos = function (n) { return "$" + fmt.format(Math.round(n)); };
  var num = function (id) {
    var v = ($(id).value || "").replace(/[^\d]/g, "");
    return v ? parseInt(v, 10) : 0;
  };

  function darFormato(e) {
    var el = e.target;
    var dig = (el.value || "").replace(/[^\d]/g, "");
    el.value = dig ? fmt.format(parseInt(dig, 10)) : "";
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }

  function pintar() {
    var uvt = num("uvt");
    var sector = $("sector").value;
    var ingresos = num("ingresos");
    var manual = $("tamano-manual").value;
    var tamano = manual || tamanoPorIngresos(sector, ingresos, uvt);

    var txt = $("tamano-txt");
    if (manual) txt.textContent = "Tamaño elegido: " + NOMBRES[manual] + ".";
    else if (tamano) txt.textContent = "Según tus ingresos, tu empresa es " + NOMBRES[tamano] + " (Decreto 957 de 2019).";
    else txt.textContent = "Escribe tus ingresos para saber el tamaño de tu empresa.";

    var d = {
      regimen: $("regimen").value, tamano: tamano, inversion: num("inversion"),
      impuesto: num("impuesto"), renta: num("renta"), otros: num("otros"), uvt: uvt
    };
    var r = calcular(d);
    var out = $("resultado");

    if (!r.aplica) {
      out.innerHTML = '<div class="tarjeta alerta"><h2>Este beneficio no aplica a tu empresa</h2><p>' + esc(r.motivo) + "</p></div>";
      return;
    }
    if (!(d.inversion > 0)) {
      out.innerHTML = '<div class="vacio">Escribe cuánto vas a invertir en el proyecto para ver tu ahorro.</div>';
      return;
    }

    var html = "";
    var a = r.descuento;
    html += '<div class="tarjeta"><h2>Opción 1: descuento del 30% en renta</h2>';
    html += '<p class="cifra">' + pesos(a.total) + '</p><p class="sub">de ahorro total en impuesto de renta</p>';
    if (a.esteAno !== null) {
      html += "<dl>";
      html += "<dt>Impuesto de renta a cargo</dt><dd>" + pesos(r.impuesto) + (r.impuestoEstimado ? " (estimado con la tarifa del 35%)" : "") + "</dd>";
      html += "<dt>Tope de este año</dt><dd>" + pesos(a.tope) + " (25% del impuesto" + (d.otros > 0 ? ", menos tus otros descuentos" : "") + ")</dd>";
      html += "<dt>Puedes usar este año</dt><dd><strong>" + pesos(a.esteAno) + "</strong></dd>";
      if (a.arrastre > 0) {
        html += "<dt>Queda para después</dt><dd>" + pesos(a.arrastre) + ", para usar en los 4 años siguientes</dd>";
      }
      html += "</dl>";
      if (a.usableConMismoImpuesto < a.total) {
        html += '<p class="nota">Ojo: si tu impuesto se mantiene igual, en 5 años solo alcanzarías a usar ' + pesos(a.usableConMismoImpuesto) + ". El resto se perdería.</p>";
      }
    } else {
      html += '<p class="nota">Escribe tu impuesto de renta o tu renta líquida para ver cuánto puedes usar este año: el descuento no puede pasar del 25% del impuesto.</p>';
    }
    html += "</div>";

    if (r.mipyme) {
      var c = r.credito;
      html += '<div class="tarjeta"><h2>Opción 2: crédito fiscal del 50%</h2>';
      html += '<p class="cifra">' + pesos(c.total) + '</p><p class="sub">de crédito para pagar impuestos nacionales</p>';
      html += "<dl><dt>Quién puede</dt><dd>Solo micro, pequeñas y medianas empresas</dd>";
      html += "<dt>Vigencia</dt><dd>2 años desde que te expiden el certificado</dd>";
      html += "<dt>¿TIDIS?</dt><dd>" + (c.tidis ? "Sí: pasa de 1.000 UVT, puedes pedir Títulos de Devolución de Impuestos" : "No: no pasa de 1.000 UVT, se usa para compensar impuestos") + "</dd></dl>";
      html += "</div>";
      var mejor = c.total >= (a.esteAno !== null ? a.usableConMismoImpuesto : a.total) ? 2 : 1;
      html += '<div class="tarjeta conclusion"><p>En tu caso, la opción ' + mejor + " da más ahorro en este cálculo. No se pueden usar las dos para el mismo proyecto: se elige una al postularse.</p></div>";
    } else if (tamano === "grande") {
      html += '<div class="tarjeta conclusion"><p>Como gran empresa, tu opción es el descuento del 30%. Si haces el proyecto en alianza con una mipyme, revisa con tu asesor si aplica el crédito fiscal.</p></div>';
    }

    html += '<p class="aviso">Estimación orientativa, no es asesoría tributaria. El beneficio solo existe si el proyecto es calificado por el CNBT y recibe cupo.</p>';
    out.innerHTML = html;
  }

  ["ingresos", "inversion", "impuesto", "renta", "otros", "uvt"].forEach(function (id) {
    $(id).addEventListener("input", function (e) { darFormato(e); pintar(); });
  });
  ["regimen", "sector", "tamano-manual"].forEach(function (id) { $(id).addEventListener("change", pintar); });
  $("calc").addEventListener("submit", function (e) { e.preventDefault(); });
  pintar();
})(typeof window !== "undefined" ? window : globalThis);
