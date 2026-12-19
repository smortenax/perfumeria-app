# El traductor de lecturas: de SHRPA a las tablas de la app

*T-9100 (S-RPA), 2026-12-16. Planteamiento. Todo lo que no cita al usuario es propuesta de la
sesión. Cerrado el 2026-12-19 con las tablas reales de SHRPA delante (§9).*

## 1. Lo que pidió el usuario

El usuario, 2026-12-16 (S-39 en S-RPA, V3-130 aquí):

> «los datos de la repo son como se van escribiendo y se van quedando quietos, y luego lo que habrá que hacer
> es unos métodos, ¿no?, para que la app traduzca los datos de la repo a datos suyos. […] En algún momento será
> diseñar primero el estado de los datos de cómo se guardan en la app en correlación con cómo los guarda la
> repo, y luego que haya alguna especie de pequeño traductor […] aunque luego los descriptores aromáticos los
> transformemos en los descriptores de la app, yo creo que aún así me parece razonable que sigan estando los
> descriptores aromáticos concretos como la manera precisa de escribirlo versus la manera adaptada de
> escribir, que la adaptada sería la de la app.»

Y antes, el mismo día (19:47, recogido en `SHRPA/inbox/new-type/readings-and-compositions.md`): a qué huele en
cada momento va por fuente y no entra en conflicto con otras; cuánto huele y cuánto dura sí se comparan.

**Lectura de la sesión**, en cuatro reglas:

1. **SHRPA no se toca desde la app.** Sus tablas son en bruto y quietas; la app las lee en un commit fijo.
2. **La app guarda las dos formas**: la precisa (la palabra y el momento como los escribe la fuente) y la
   adaptada (sus tramos y sus descriptores). La adaptada nunca sustituye a la precisa.
3. **Lo adaptado lleva su método**: un tramo que la fuente no fija se marca como extrapolado y dice con qué
   regla; una palabra traducida dice con qué versión de la tabla de términos.
4. **El traductor es un script determinista** que escribe una tanda; el usuario la aprueba y la carga (S-26,
   V3-99). Nunca Claude fila a fila.

## 2. Qué hay a cada lado

### SHRPA (S-39; esquemas de la PR #92 de SHRPA, en `main`)

| Pieza | Dónde | Qué es |
|---|---|---|
| Índice de fuentes | `sources/readings/index.csv` | id, nombre, tipo, url, licencia, `texts_in_git`, versión, fecha |
| Sujetos | `sources/readings/<fuente>/subjects.csv` | lo que describe la fuente, con su nombre, CAS, forma; si es un producto, su fracción y diluyente |
| Afirmaciones | `…/<fuente>/claims.csv` | una por fila: `field`, `stage`, `stage_hours_stated`, `value_original`, `value`, `unit`, rango, condiciones (`concentration_fraction`, `diluent`, `medium`, `support`, `temperature_c`), `estimated`, `quote`, `url`, `read_on` |
| Asignaciones | `…/<fuente>/matches.csv` | qué `MAT-` es cada sujeto, cómo se asignó y si es `assigned` o candidato |
| Campos | `schemas/vocabularies/fields.csv` | los 86 campos de la hoja maestra (`migracion-v3/maestra/fields.csv`) |
| Composiciones | `data/compositions/CMP-*.md` + `.csv` | un informe (GC-MS, CoA, literatura): ficha con la base y la autoridad; una fila por constituyente y análisis |
| Tiras del usuario | `data/readings/RD-*.md` | una sesión: frasco o material, soporte, `stages` y `stage_words`, el texto bajo cada momento |
| Lo elegido | la ficha `data/materials/MAT-*.md` (D2) | familia, horas, fuerza… que concluye un método de SHRPA, con sus citas |
| Identidades | `data/id-map.csv` | `MAT-` → UUID de la app (v5 del id de SHRPA, S-26) |

### La app (`v3/db/schema/`)

| Tabla o columna | Qué guarda hoy | Límite frente a SHRPA |
|---|---|---|
| `materials.family`, `family_detail`, `facets` | la familia (10, V3-76), el detalle FIG, las facetas | un valor por material, sin fuente por valor |
| `materials.tenacity_hours`, `tenacity_source` | horas en tira, escala TGSC (V3-42) | un valor elegido |
| `materials.evolution_to_15m` … `evolution_beyond_24h` | intensidad 0–3 en 5 tramos (V3-42) | vacías: «ninguna fuente la da así» (V3-54) |
| `materials.impact`, `strength` + sus fuentes | impacto 1–10 (V3-97), fuerza en 4 niveles | un valor elegido |
| `material_descriptors` | `source` (etiqueta corta) y `text` | sin momento, sin palabra a palabra, sin forma adaptada |
| `material_doses` | uso por fuente, con base y autoridad | ya es por fuente: encaja |
| `material_components` | composición con `amount_kind`, autoridad y fuente | sin base (área del cromatograma o fracción en masa) |
| `tasting_*` | las catas a ciegas de la app (t0, t5, t30…) | lo propio de la app; no es una tira de Obsidian |
| `family_palette.covers` | qué palabras cubre cada familia | el puente FIG → 10 familias (V3-117) |
| `migracion-v3/web/datasets/term-map-propuesta.csv` | 753 términos de seis fuentes → uno de los 27 descriptores del FIG | propuesta, revisión de 61 filas pendiente (`2026-12-01-datasets.md` §5) |

**El hueco:** la app no tiene dónde guardar «esta fuente dice estas palabras en este momento», ni la palabra
traducida al lado de la original. Todo lo demás tiene ya un sitio.

## 3. El recorrido, de un vistazo

```
SHRPA (commit fijo)                 traductor (migracion-v3/lecturas/)          app (tanda N, aprobada)
──────────────────                  ─────────────────────────────────           ──────────────────────
index.csv ───────────────────────►  fuentes y su licencia ───────────────────►  reading_sources
subjects + matches + id-map ─────►  solo `assigned` → material de la app
claims (field de olor) ──────────►  momento → tramo (§4) ─┐
                                    palabra → FIG → familia (§5) ─┴──────────►  material_readings
                                                                                 + material_reading_terms
claims (cifras) ─── no: lo elegido de la ficha MAT- ─────────────────────────►  materials.* (como hoy)
CMP-*.md + .csv ─────────────────►  análisis → rango por constituyente (§6) ──►  material_components
RD-*.md ─────────────────────────►  como una fuente más, «tus tiras» (§7) ────►  material_readings (tuyas)
                                    informe: lo que no se tradujo y por qué
```

## 4. Los momentos de cada fuente a los tramos de la app

**Los tramos de la app** son los cinco de V3-42: 0–15 min, 15 min–2 h, 2–8 h, 8–24 h, más de 24 h.

**Lo que traen las fuentes** es un `stage` con el nombre que le da la fuente (`immediately`,
`after-a-few-days`…) y, a veces, `stage_hours_stated`: las horas que la propia fuente da para ese momento
(en el ejemplo de Premiere Peau del diseño de SHRPA, `after-a-few-days` en tela, 48 h). Tus tiras (`RD-`)
dan siempre la hora (`10min`, `1h`, `24h`).

**Una tabla de momentos** (`v3/datos/traductor/stage-map.csv`, la escribe el usuario o se la propone la
sesión y él la aprueba): por fuente y nombre de momento, un intervalo en horas y de dónde sale.

```csv
source,stage,hours_from,hours_to,basis,note
premierepeau,immediately,0,0.25,convention,«immediately» = la apertura; convención de la app
premierepeau,after-a-few-hours,2,8,convention,
premierepeau,after-a-few-days,,,stated,usa stage_hours_stated de cada afirmación
user-strip,*,,,stated,el nombre del momento es la hora (10min, 1h, 24h)
```

Con ella, cada afirmación con momento recibe:

- `tramo`: uno de los cinco, o vacío si no se puede;
- `tramo_basis`: `stated` (la fuente da la hora), `extrapolated` (la da la tabla de momentos) o `none`;
- `tramo_method`: la regla y la versión de la tabla (`stage-map@<commit>`, opción elegida).

**Opciones** para pasar un momento a tramo:

| | Qué hace | A favor | En contra |
|---|---|---|---|
| **A. Un tramo por momento (elegida por el usuario, 2026-12-17)** | la hora dicha, o el punto medio del intervalo, cae en un tramo | simple; un momento de la fuente sigue siendo uno en la app; fácil de revisar | un intervalo ancho («unos días») se reduce a un tramo |
| B. Repartir por solape | el momento entra en todos los tramos que su intervalo toca | no pierde anchura | una palabra aparece en dos o tres tramos: parece que la fuente dijo más de lo que dijo |
| C. No pasar a tramos | se enseñan los momentos de la fuente tal cual | nada inventado | la app no puede comparar ni dibujar la evolución por tramos |

**Lo que no se hace:** la intensidad 0–3 de cada tramo (las columnas `evolution_*`) no se deduce de
palabras. Solo se rellena si una fuente da intensidad por momento; si no, sigue vacía (§1.2 de las
decisiones: lo desconocido no vale cero).

## 5. Las palabras de cada fuente a los descriptores de la app

**Los descriptores de la app** son los dos niveles de V3-117: arriba, las 10 familias (V3-76); debajo, los 27
descriptores primarios del FIG. El FIG pasa a las 10 por `family_palette.covers`.

**La tabla de términos** (`v3/datos/traductor/term-map.csv`) sale de `term-map-propuesta.csv` (753 términos,
seis fuentes) una vez revisada, y se amplía con las fuentes nuevas que traiga T-9099 (Premiere Peau, las
casas). Por fuente y término: el descriptor del FIG, o `(no vota)` para calificativos como *sweet*, *fresh*,
*dry*, *warm* (así los trata ya la propuesta del 2026-12-01).

Cada palabra de una afirmación queda en una fila con las dos formas:

| term_original | term | fig | family | map_status |
|---|---|---|---|---|
| CREAMY | creamy | (la tabla) | (por `covers`) | `mapped` |
| SWEET | sweet | — | — | `no-vote` |
| CHALKY | chalky | — | — | `unmapped` |

- `term_original`: como lo escribe la fuente (mayúsculas incluidas); `term`: el `value` normalizado de SHRPA.
- `map_status`: `mapped`, `no-vote` o `unmapped`. **Una palabra sin traducir se guarda y se enseña igual**,
  marcada; el informe de cada tanda la lista para ampliar la tabla.
- La familia no se guarda: se calcula de `fig` con la paleta, para que un cambio de `covers` no obligue a
  recargar.
- **El consenso de familia (V3-117 a V3-120) no se rehace aquí.** Esta capa enseña lo que dice cada fuente;
  la familia elegida sigue viniendo de la ficha `MAT-` (D2) o de las tandas de familias.

## 6. Composiciones (`CMP-`) a `material_components`

- Cada constituyente de un informe pasa a una fila de `material_components` con `source` = `CMP-<slug>` y
  la autoridad de la ficha (`lot`, `product`, `literature`, `consensus`).
- **Varios análisis en un informe** (el aceite de incienso de Omán de Premiere Peau trae 8, según su ficha
  técnica leída el 2026-12-16 en el diseño de SHRPA): **elegido por el usuario (2026-12-17)**, una fila `range` con el mínimo y el
  máximo de los análisis, y la nota «n análisis». Así IFRA usa el máximo de su fuente, como pide la regla de la
  v2 que sigue valiendo. *Otra opción:* una fila por análisis; choca con la restricción única
  `(material, componente, autoridad, fuente)` y obliga a meter el análisis en `source`.
- **La base** (área del cromatograma, fracción en masa, declarado) no tiene columna en la app. **Decidido por el usuario (2026-12-17):**
  se añade `basis` a `material_components` en la misma migración que las tablas nuevas.
- Un informe de un **producto** (`PRD-`) va a la versión del usuario basada en ese producto, no al común
  (V3-70: solo tu frasco sobrescribe constituyentes).

## 7. Tus tiras (`RD-`)

Una `RD-` entra como una fuente más, `user-strip`, en la capa del usuario (`owner_id` suyo): sus momentos
llevan la hora (`tramo_basis` = `stated`) y sus palabras pasan por la misma tabla de términos. **No entran
en `tasting_*`**: esas son las catas a ciegas de la app, con su estructura propia (t0 escrito una vez,
revelado en t5, V3-61); mezclarlas rompería sus reglas. El frasco de la `RD-` da la dilución, que se copia
como en `tasting_strips`.

## 8. El modelo de datos propuesto

**Opciones** para dónde vive lo traducido:

| | Qué es | A favor | En contra |
|---|---|---|---|
| **A. Tablas nuevas (elegida por el usuario, 2026-12-17)** | `reading_sources`, `material_readings`, `material_reading_terms` | cada cosa en su sitio; las dos formas, lado a lado; se sincroniza con PowerSync como las demás | una migración, tres tablas en `sync-config.yaml` (lo despliega el usuario) |
| B. Ampliar `material_descriptors` | columnas de momento, tramo y palabra traducida | menos tablas | mezcla textos libres de hoy con palabras sueltas; la tabla deja de decir una cosa |
| C. Traducir en el cliente | se cargan las afirmaciones y la tabla de términos; la app traduce al leer | un cambio de tabla se ve al instante | la traducción no queda escrita ni se puede revisar en una tanda; más trabajo en el móvil |

Con la opción A (columnas mínimas; ids UUID v5 del `claim_id` de SHRPA, estables entre cargas):

```
reading_sources        id, key (id de SHRPA), name, kind, url, licence, use ('product'|'personal', V3-116),
                       texts_allowed, version, read_on
material_readings      id, material_id, owner_id, source_id, claim_id (SHRPA), field,
                       stage_original, stage_hours_stated, tramo, tramo_basis, tramo_method,
                       value_original, text (vacío si la fuente no deja redistribuir), support,
                       concentration_fraction, diluent, url, read_on
material_reading_terms id, reading_id, owner_id, position, term_original, term, fig, map_status, map_version
```

- `material_descriptors` se queda como está: los textos largos de hoy, con su etiqueta de fuente.
- Las cifras (horas, fuerza, impacto, uso) **no** pasan por aquí: se comparan en SHRPA y lo elegido llega a
  `materials.*` y `material_doses` como hoy, con su fuente.
- **LinkML** (S-29 lo dejó para más adelante): no hace falta. Las tablas de la app no son una copia de las de
  SHRPA, son otra forma a propósito; generar las dos de un solo modelo no ahorra nada. Se reconsidera si una
  tercera herramienta tuviera que leer las mismas tablas.

## 9. Lo que dicen las tablas reales de SHRPA (2026-12-19, `SHRPA@e98998c`)

T-9099 dejó en `sources/readings/` las 28 fuentes de la hoja maestra, con 42.815 afirmaciones (contadas en sus
`claims.csv`), y hay 5 informes `CMP-` en `data/compositions/`. Lo que cambia en el diseño:

**Momentos.** Ninguna de las 42.815 afirmaciones trae `stage` ni `stage_hours_stated`, y ninguna usa el campo
`evolution`. La única fuente con momentos que se había visto, Premiere Peau, no está portada: su extracción
(T-9098) está bloqueada a la espera de decidir cómo usarla, porque prohíbe copiar sus fichas (T-9104). Por
eso:

- La tabla de momentos nace **vacía**, con la regla de §4 (un tramo por momento) y una fila comodín para tus
  tiras (`user-strip,*,…,stated`). Se rellena con la primera fuente que traiga momentos.
- Las columnas `tramo*` de `material_readings` existen desde la primera migración, pero hoy quedarían vacías.
- El campo `tier` (salida, corazón, fondo, de la app, el laboratorio y Perfumiarz) **no es un momento**: es el
  lugar en la pirámide. No pasa a tramos y sigue en `materials.tier`.

**Palabras.** El campo `odor_descriptor` trae 5.705 filas de 10 fuentes. Con `term-map-propuesta.csv`, 190
filas (28 palabras) no tienen traducción. Son estas: tenacious (64), rosy (47), white floral (14), iris orris
(10), skin-like (10), dried fruit (10), tarry (5), ambery (4), powerful (4), dry woody (3), wood (2), y 17 más
con una fila cada una (cassis, tropical fruity, black pepper, oud agarwood, radiant, lemony, warm spicy,
grass, pepper, caraway, woody-amber, warm amber, transparent, green pepper, wood-amber, cedar wood,
mignonette). Casi todas son de PerfuMate (165 filas) y de las casas.

- Las casas (Givaudan, Symrise, dsm-firmenich, Kao, Bedoukian) no tienen filas propias en la tabla de términos.
  *Propuesta:* una palabra de una fuente sin filas propias toma el descriptor que esa misma palabra tiene en
  otra fuente, si todas coinciden (`source = *` en la tabla). Las cuentas de arriba ya están hechas así.
- *Propuesta:* `tenacious`, `powerful`, `radiant` y `transparent` hablan de cuánto huele, no de a qué:
  `(no vota)`, como *sweet* o *fresh*. Las demás se proponen en la tanda, una a una, para que las apruebes.

**Composiciones.** Los 5 informes (geranio absoluto ×2, geranio búlgaro, osmanto, tabaco) dan
`fraction_basis` con tres valores (`chromatogram-area`, `mass`, `declared`): son los valores de la columna
`basis` decidida. La autoridad `batch` de SHRPA es `lot` en la app. Muchos constituyentes vienen sin CAS:
entran por nombre (`component_name`), como ya admite la tabla.

**Tus tiras.** `data/readings/` (`RD-`) aún no existe. La fuente `strips` trae tus ejes (`user_axis`), tu estado
(`user_status`) y tus fichas de cata (`tasting_sheet`), sin momentos. Esos ya tienen sitio en la app
(`lab_axes` y `lab_evaluations`, de tu cuenta) y no pasan por las tablas nuevas. Las `RD-`, cuando existan,
sí (§7).

**Cómo llega a la app.** Igual que la exportación de SHRPA (su ficha de la app, «Data: who owns what»): añade y
actualiza, nunca borra; ids UUID v5; la carga siempre la haces tú (S-26). Las tablas nuevas no son columnas de
SHRPA (`scripts/app-sync/columns.json`): las escribe el traductor de la app, como pide S-39.

## 9 bis. Lo que queda para construirlo

1. Migración: las tres tablas y `material_components.basis`, en las tres copias del esquema (regla R8), y
   `sync-config.yaml` (lo despliegas tú en PowerSync).
2. `migracion-v3/lecturas/traducir.ts`: lee SHRPA en un commit fijo (como `data_version`) y escribe la tanda y
   su informe (sin traducir, candidatos saltados, cambios frente a la tanda anterior). Pruebas con los 5 `CMP-`
   y con una afirmación de prueba con momento.
3. La tabla de términos: las 28 palabras de arriba y la regla `source = *`, para que las apruebes en la tanda.
4. La ficha del material: por fuente, sus palabras (y por tramo cuando haya momentos), con un conmutador
   «como lo dice la fuente / como lo dice la app». Diseño visual aparte (Designboard).

## 10. Decisiones (todas tomadas el 2026-12-17)

| Pregunta | Recomendada | Coste de dejarla abierta |
|---|---|---|
| Momento → tramo (§4) | **Decidida:** A, un tramo por momento (el usuario, 2026-12-17, en la tarjeta) | — |
| Dónde vive lo traducido (§8) | **Decidida:** A, tablas nuevas (el usuario, 2026-12-17, en la tarjeta) | — |
| Varios análisis de un informe (§6) | **Decidida:** rango mínimo–máximo (el usuario, 2026-12-17, en la tarjeta) | — |
| Columna `basis` en `material_components` (§6) | **Decidida:** sí, en la misma migración (el usuario, 2026-12-17, en la tarjeta) | — |
