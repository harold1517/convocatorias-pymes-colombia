#!/usr/bin/env python3
"""Revisa data/convocatorias.json una vez por semana.

- Valida que cada convocatoria tenga los campos obligatorios.
- Calcula el estado (Abierta, Por cerrar, Próxima o Cerrada) según la fecha de hoy en Bogotá
  y lo guarda en el campo "estado". Así quien use el JSON directamente ve las vencidas marcadas.
- Opcional (--revisar-enlaces): pide cada enlace oficial una sola vez y avisa si no responde.
  No descarga ni copia contenido de las páginas.

Solo usa la librería estándar de Python.
"""
import argparse
import datetime as dt
import json
import sys
import urllib.request
from pathlib import Path

RUTA = Path(__file__).resolve().parent.parent / "data" / "convocatorias.json"
DIAS_POR_CERRAR = 15
OBLIGATORIOS = ["id", "nombre", "entidad", "tipo", "sectores", "region", "dirigido_a",
                "beneficio", "fecha_cierre", "enlace_oficial", "verificado"]
BOGOTA = dt.timezone(dt.timedelta(hours=-5))


def fecha(texto):
    return dt.date.fromisoformat(texto) if texto else None


def calcular_estado(c, hoy):
    if c.get("estado_manual"):
        return c["estado_manual"]
    apertura, cierre = fecha(c.get("fecha_apertura")), fecha(c.get("fecha_cierre"))
    if apertura and hoy < apertura:
        return "Próxima"
    if not cierre:
        return "Abierta"
    if hoy > cierre:
        return "Cerrada"
    if (cierre - hoy).days <= DIAS_POR_CERRAR:
        return "Por cerrar"
    return "Abierta"


def revisar_enlace(url):
    req = urllib.request.Request(url, method="GET", headers={"User-Agent": "convocatorias-pymes-colombia-bot"})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status < 400, r.status
    except Exception as e:  # noqa: BLE001
        return False, str(e)[:80]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--revisar-enlaces", action="store_true")
    ap.add_argument("--hoy", help="Fecha AAAA-MM-DD para pruebas")
    args = ap.parse_args()

    hoy = fecha(args.hoy) if args.hoy else dt.datetime.now(BOGOTA).date()
    datos = json.loads(RUTA.read_text(encoding="utf-8"))
    errores, ids = [], set()

    for c in datos["convocatorias"]:
        faltan = [k for k in OBLIGATORIOS if k not in c]
        if faltan:
            errores.append(f"{c.get('id', '?')}: faltan campos {faltan}")
            continue
        if c["id"] in ids:
            errores.append(f"id repetido: {c['id']}")
        ids.add(c["id"])
        if not c["enlace_oficial"].startswith("https://"):
            errores.append(f"{c['id']}: el enlace oficial debe empezar por https://")
        for campo in ("fecha_apertura", "fecha_cierre", "verificado"):
            try:
                fecha(c.get(campo))
            except ValueError:
                errores.append(f"{c['id']}: {campo} no es una fecha AAAA-MM-DD")

        anterior = c.get("estado")
        c["estado"] = calcular_estado(c, hoy)
        if anterior != c["estado"]:
            print(f"{c['id']}: {anterior} -> {c['estado']}")

    if errores:
        print("Errores en los datos:\n- " + "\n- ".join(errores))
        sys.exit(1)

    if args.revisar_enlaces:
        for c in datos["convocatorias"]:
            if c["estado"] == "Cerrada":
                continue
            ok, info = revisar_enlace(c["enlace_oficial"])
            if not ok:
                # Aviso visible en GitHub Actions, sin hacer fallar el trabajo.
                print(f"::warning::Enlace sin respuesta ({info}): {c['id']} {c['enlace_oficial']}")

    RUTA.write_text(json.dumps(datos, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Listo: {len(datos['convocatorias'])} convocatorias revisadas para {hoy}.")


if __name__ == "__main__":
    main()
