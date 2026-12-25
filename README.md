# Convocatorias para pymes de Colombia

Buscador abierto y gratuito de convocatorias, beneficios y programas públicos para micro, pequeñas y medianas empresas (mipymes) de Colombia.

**Ver el buscador:** https://harold1517.github.io/convocatorias-pymes-colombia/

Cada convocatoria tiene su enlace a la página oficial de la entidad y la fecha en que se verificó. El estado (abierta, por cerrar, próxima o cerrada) se calcula solo con la fecha de hoy.

**Calculadora de beneficio tributario por innovación:** https://harold1517.github.io/convocatorias-pymes-colombia/calculadora.html

## Qué encuentras

- Asistencia técnica gratuita (por ejemplo, sistemas de gestión ISO).
- Servicios gratuitos para vender o mejorar la logística.
- Financiación de proyectos y beneficios tributarios por innovación.
- Filtros por estado, tipo, entidad, sector y región, y búsqueda por palabra.
- Una calculadora que estima el ahorro con el descuento del 30% (artículo 256 del Estatuto Tributario) o el crédito fiscal del 50% para mipymes (artículo 256-1) por invertir en proyectos de I+D+i. Es una estimación orientativa, no asesoría tributaria.

## ¿Necesitas ayuda para postularte?

Si tu empresa quiere postularse y necesita apoyo para preparar la documentación, escribe a: **harold1517@gmail.com**

## Cómo funciona

- `index.html` y `assets/`: página estática, sin servidor ni base de datos. Se publica con GitHub Pages.
- `calculadora.html` y `assets/calculadora.js`: la calculadora de beneficio tributario. Las reglas (porcentajes, topes y rangos de tamaño) están al inicio de `assets/calculadora.js` con su fuente.
- `data/convocatorias.json`: la lista de convocatorias. Es el único archivo que hay que editar para agregar o corregir una.
- `scripts/actualizar_estados.py` y `.github/workflows/revision-semanal.yml`: cada lunes una tarea automática valida los datos, marca como cerradas las vencidas y avisa si algún enlace oficial no responde. No copia contenido de los sitios de las entidades.

Para verla en tu computador:

```bash
python3 -m http.server 8000
# abre http://localhost:8000
```

## Cómo contribuir

¿Conoces una convocatoria que falta, o una fecha cambió? Hay dos caminos:

1. **Sin programar:** abre un *issue* con el nombre de la convocatoria y el enlace a la página oficial.
2. **Con un cambio directo:** edita `data/convocatorias.json` y abre un *pull request*.

Reglas para los datos:

- Solo convocatorias reales, con enlace a la **página oficial** de la entidad (no noticias ni blogs).
- Copia las fechas tal como aparecen en la página oficial, en formato `AAAA-MM-DD`.
- Pon en `verificado` la fecha en que revisaste la página.
- Escribe la descripción con tus palabras, corta y clara.
- `estado_manual` solo se usa en casos especiales, por ejemplo `"Abierta"` para convocatorias "hasta agotar cupos" sin fecha de cierre. Si no, déjalo en `null`.

Campos de cada convocatoria:

| Campo | Ejemplo |
|---|---|
| `id` | `innpulsa-iso-22000-2026` (único, en minúsculas) |
| `nombre` | Nombre oficial de la convocatoria |
| `entidad` | `iNNpulsa Colombia` |
| `tipo` | `Asistencia técnica`, `Servicios gratuitos`, `Financiación de proyectos`, `Beneficio tributario`, `Crédito` |
| `sectores` | `["Alimentos", "Manufactura"]` |
| `region` | `Nacional` o el departamento |
| `dirigido_a` | Quién puede postularse |
| `beneficio` | Qué recibe la empresa |
| `fecha_apertura`, `fecha_cierre` | `2026-12-16`, `2027-01-22` |
| `hora_cierre` | `23:59` o `null` |
| `estado_manual` | `null` |
| `enlace_oficial` | `https://...` |
| `verificado` | `2026-12-24` |

Antes de enviar tu cambio puedes validar los datos con:

```bash
python3 scripts/actualizar_estados.py
```

## Aviso

Este es un proyecto independiente y no pertenece a ninguna entidad pública. La información puede cambiar: revisa siempre los términos de referencia en el enlace oficial antes de postularte.

## Licencia

- Código: [MIT](LICENSE).
- Datos (`data/`): [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es). Puedes reutilizarlos citando este proyecto.
