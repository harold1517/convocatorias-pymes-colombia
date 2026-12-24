// Buscador de convocatorias para pymes de Colombia
// Lee data/convocatorias.json y calcula el estado según la fecha de hoy en Bogotá.
(function () {
  "use strict";

  var DIAS_POR_CERRAR = 15;
  var datos = [];

  function hoyBogota() {
    // Fecha de hoy (AAAA-MM-DD) en la zona horaria de Colombia.
    var partes = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Bogota", year: "numeric", month: "2-digit", day: "2-digit"
    }).format(new Date());
    return partes; // en-CA ya da AAAA-MM-DD
  }

  function diasEntre(a, b) {
    var da = Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10));
    var db = Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10));
    return Math.round((db - da) / 86400000);
  }

  function calcularEstado(c, hoy) {
    if (c.estado_manual) return c.estado_manual;
    if (c.fecha_apertura && hoy < c.fecha_apertura) return "Próxima";
    if (!c.fecha_cierre) return "Abierta";
    if (hoy > c.fecha_cierre) return "Cerrada";
    if (diasEntre(hoy, c.fecha_cierre) <= DIAS_POR_CERRAR) return "Por cerrar";
    return "Abierta";
  }

  var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio",
    "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  function fechaLarga(f) {
    if (!f) return "Sin fecha publicada";
    return (+f.slice(8, 10)) + " de " + MESES[+f.slice(5, 7) - 1] + " de " + f.slice(0, 4);
  }

  function esc(t) {
    return String(t == null ? "" : t)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function claseEstado(e) {
    return { "Abierta": "Abierta", "Por cerrar": "por-cerrar", "Próxima": "proxima", "Cerrada": "cerrada" }[e] || "cerrada";
  }

  function llenarSelect(id, valores) {
    var sel = document.getElementById(id);
    valores.sort(function (a, b) { return a.localeCompare(b, "es"); }).forEach(function (v) {
      var o = document.createElement("option");
      o.value = v; o.textContent = v;
      sel.appendChild(o);
    });
  }

  function unicos(lista) {
    var vistos = {};
    return lista.filter(function (v) { if (!v || vistos[v]) return false; vistos[v] = 1; return true; });
  }

  function normal(t) {
    return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  var ORDEN = { "Por cerrar": 0, "Abierta": 1, "Próxima": 2, "Cerrada": 3 };

  function pintar() {
    var texto = normal(document.getElementById("f-texto").value);
    var estado = document.getElementById("f-estado").value;
    var tipo = document.getElementById("f-tipo").value;
    var entidad = document.getElementById("f-entidad").value;
    var sector = document.getElementById("f-sector").value;
    var region = document.getElementById("f-region").value;
    var soloAbiertas = document.getElementById("f-solo-abiertas").checked;

    var filtradas = datos.filter(function (c) {
      if (estado && c.estado !== estado) return false;
      if (soloAbiertas && c.estado === "Cerrada") return false;
      if (tipo && c.tipo !== tipo) return false;
      if (entidad && c.entidad !== entidad) return false;
      if (sector && (c.sectores || []).indexOf(sector) < 0) return false;
      if (region && c.region !== region) return false;
      if (texto) {
        var bolsa = normal([c.nombre, c.entidad, c.tipo, c.region, c.dirigido_a, c.beneficio, (c.sectores || []).join(" ")].join(" "));
        if (bolsa.indexOf(texto) < 0) return false;
      }
      return true;
    }).sort(function (a, b) {
      var d = ORDEN[a.estado] - ORDEN[b.estado];
      if (d) return d;
      if (a.estado === "Cerrada") return (b.fecha_cierre || "").localeCompare(a.fecha_cierre || "");
      return (a.fecha_cierre || "9999").localeCompare(b.fecha_cierre || "9999");
    });

    var abiertas = datos.filter(function (c) { return c.estado === "Abierta" || c.estado === "Por cerrar"; }).length;
    document.getElementById("resumen").textContent =
      filtradas.length + " de " + datos.length + " convocatorias · " + abiertas + " abiertas hoy";

    var lista = document.getElementById("lista");
    if (!filtradas.length) {
      lista.innerHTML = '<div class="vacio">No hay convocatorias con esos filtros.</div>';
      return;
    }
    lista.innerHTML = filtradas.map(function (c) {
      var cierre = fechaLarga(c.fecha_cierre) + (c.hora_cierre ? ", " + esc(c.hora_cierre) : "");
      return '<article class="tarjeta">' +
        '<div class="etiquetas">' +
          '<span class="etq estado ' + claseEstado(c.estado) + '">' + esc(c.estado) + '</span>' +
          '<span class="etq">' + esc(c.tipo) + '</span>' +
          '<span class="etq">' + esc(c.region) + '</span>' +
        '</div>' +
        '<h3>' + esc(c.nombre) + '</h3>' +
        '<dl>' +
          '<dt>Entidad</dt><dd>' + esc(c.entidad) + '</dd>' +
          '<dt>Para quién</dt><dd>' + esc(c.dirigido_a) + '</dd>' +
          '<dt>Qué ofrece</dt><dd>' + esc(c.beneficio) + '</dd>' +
          '<dt>Sectores</dt><dd>' + esc((c.sectores || []).join(", ")) + '</dd>' +
          '<dt>Cierre</dt><dd>' + cierre + '</dd>' +
        '</dl>' +
        '<a class="boton" href="' + esc(c.enlace_oficial) + '" target="_blank" rel="noopener noreferrer">Ver página oficial</a>' +
        '<span class="verif">Verificado el ' + esc(fechaLarga(c.verificado)) + '</span>' +
      '</article>';
    }).join("");
  }

  function iniciar(json) {
    var hoy = hoyBogota();
    datos = (json.convocatorias || []).map(function (c) {
      c.estado = calcularEstado(c, hoy);
      return c;
    });
    document.getElementById("actualizado").textContent =
      "Datos revisados por última vez el " + fechaLarga(json.actualizado) + ".";
    llenarSelect("f-tipo", unicos(datos.map(function (c) { return c.tipo; })));
    llenarSelect("f-entidad", unicos(datos.map(function (c) { return c.entidad; })));
    llenarSelect("f-sector", unicos([].concat.apply([], datos.map(function (c) { return c.sectores || []; }))));
    llenarSelect("f-region", unicos(datos.map(function (c) { return c.region; })));
    ["f-texto", "f-estado", "f-tipo", "f-entidad", "f-sector", "f-region", "f-solo-abiertas"].forEach(function (id) {
      var el = document.getElementById(id);
      el.addEventListener(el.type === "search" ? "input" : "change", pintar);
    });
    pintar();
  }

  fetch("data/convocatorias.json", { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(iniciar)
    .catch(function () {
      document.getElementById("lista").innerHTML =
        '<div class="vacio">No se pudieron cargar los datos. Intenta recargar la página.</div>';
    });
})();
