## Cómo se hace y qué se sube

- **En tu PC, con todo** (lo que la nube no alcanza: PubChem, ClassyFire y los PDF, en la carpeta de `bajar_pc.py`):
  `sh migracion-v3/maestra/bajar.sh <crudos>` (Pyrfume, odt-prediction-ml y Metabolites 2025, en commits fijos; en
  Windows, desde Git Bash) y
  `python -I migracion-v3/maestra/maestra.py --crudos <crudos> --lab ../Perfumery --shrpa <SHRPA> --pc <carpeta del PC>`.
  Necesita Python con `rdkit` (2026.09.3, la versión con que se hizo) y `pdfplumber` (`pip install rdkit pdfplumber`) y
  `pdftotext` **de Poppler** para el PDF de Takasago (en Windows, `winget install oschwartz10612.Poppler`; el `pdftotext`
  de Git es el de Xpdf y lee la tabla distinto: en Git Bash, la carpeta de Poppler tiene que ir antes en el `PATH`). En el
  PC del usuario: carpeta del PC `C:\Users\SERGI\Claude\Projects\maestra-bajar\bajado`, SHRPA en
  `C:\Users\SERGI\Claude\Projects\SHRPA` y crudos en `C:\Users\SERGI\maestra-crudos`. `maestra.csv`, `informe.md` y las tablas del repo salen con ella. Sin `--pc` o sin `--shrpa`, la hoja sale
  sin esa parte y el informe lo dice arriba.
- **Determinista:** dos ejecuciones con las mismas entradas dan los mismos bytes en los CSV y el informe (la sqlite se
  rehace cada vez).
- **Nada entra en la app** ni en `v3/datos/`, ni en SHRPA, ni en el laboratorio: eso es la tarea E y, para SHRPA, un
  método suyo que leerá `claims` y `matches`.

## La forma de la hoja (desde el 2026-12-10)

Rehecha tras la auditoría frente a SHRPA (2026-12-10): la hoja **recoge y no decide**. Cuatro tablas que solo
recogen y unas vistas que se generan y nunca se editan, como `views/` en SHRPA.

| Archivo | Una fila es | En el repo |
|---|---|---|
| `sources.csv` | Una fuente: `kind` (dataset, casa, tienda, literatura, tú, cálculo), `supplier` (el `SUP-` de SHRPA), `version` y `read_on`. Una fuente por casa: Givaudan, dsm-firmenich, Symrise, Kao, Bedoukian, Takasago | Sí |
| `fields.csv` | Un campo, en inglés: su unidad, la capa de SHRPA a la que irá y el nombre que tiene en la hoja | Sí |
| `subjects.csv` | Lo que la fuente describe, con sus palabras: `subject_key` (`tgsc:rw1234`, la URL de la ficha, el `PRD-` de la tienda), `name_in_source`, `cas_in_source`, `form_in_source`, `subject_level` (material o producto) y, si es un producto, `concentration_fraction` y `diluent` | Sí |
| `matches.csv` | Un sujeto asignado a un material de la hoja: `sheet_id`, `shrpa_id` (con `--shrpa`), `matched_by` (CAS, nombre, SMILES, id, el producto de SHRPA) y `status`. **En los naturales, y si un CAS está en más de un material, el CAS solo da un candidato**, no una asignación | Sí |
| `claims.csv` | Una afirmación: `claim_id` (hash estable de fuente, sujeto, campo, valor y condición), `field`, `value_original` y `value`, `unit`, `value_min`, `value_typical` y `value_max` (el uso, en fracción 0-1), `basis`, `concentration_fraction`, `diluent`, `medium`, `temperature_c`, `estimated`, `read_on` | **No** (lleva textos de TGSC, Leffingwell, Arctander, PerfuMate, las casas y tus fichas de cata) |
| `maestra.csv` | Vista: un material, con las columnas de siempre (SHRPA la lee en `add-material` y `port`) | Sí |
| `afirmaciones.csv` | Vista: cada afirmación en cada material al que se asigna su sujeto (la lee `pruebas/metodos.py`) | No |
| `maestra.sqlite` | Todas las tablas y vistas, para consultar | No |

- **La vista cuenta los candidatos como asignados** (el usuario, 2026-12-10, en la tarjeta: «Lo cuenta, como hoy»):
  `maestra.csv` sale como antes. Al exportar a SHRPA solo valdrán las asignadas.
- **Lo nuevo no cambia la vista:** la identidad de los naturales (especie, parte, proceso, quimiotipo), INCI, origen,
  forma, isómeros, facetas, tier, difusión, papel, efecto en la mezcla, la física y el manejo, las combinaciones, los
  sustitutos y choques, los perfumes de referencia y la composición (de la app y del laboratorio), tus lecturas en tira
  (laboratorio y app) y las páginas de tienda de SHRPA están en `claims.csv`. En `maestra.csv` solo suman a `fuentes`.
- **Las tiendas** (Perfumiarz, Maese Lab, Olfatorium suelta, Harrison Joseph): el sujeto es el producto de SHRPA
  (`PRD-`), asignado al material que SHRPA ya le dio. Cada línea de la ficha va tal cual; la dilución, si la dicen el
  título o la línea «Dilución». La página del kit de Olfatorium no describe cada material: no se lee.
- **Fichas de casa de un producto diluido** (su uso es del producto, no del material): Ultravanil 80 % en DPG,
  Levistamel 25 % en TEC, Sandela 85 % en IPM y Filbertone 1 % en TEC, con su fracción y su diluyente en el sujeto.
- **Dónde vivirán en SHRPA** los datos de olor y de física una vez elegidos sigue **sin decidir** (opciones A, B y C de
  la auditoría): `fields.csv` los marca como «perfil (sin decidir)», y la forma sirve para las tres.

## Reglas aplicadas

- **Nada se traduce ni se corrige al cargarlo (V3-82):** cada afirmación lleva el valor como lo da su fuente. La
  traducción al eje del FIG (`term-map-propuesta.csv`) solo se usa para votar familia.
- **Una copia no suma voto:** cada afirmación lleva su `origen`. Las horas de PerfuMate votan como TGSC; el peso y la
  fórmula de TGSC, como PubChem; la columna SGS de Zarzo, como TGSC; lo que la app y el laboratorio citan de TGSC,
  como TGSC; las cifras de Metabolites 2025 que coinciden al 5 % con odt-prediction-ml, como esa.
- **Lo que copia la app vota según la tanda que lo cargó** (punto 8 de la auditoría, 2026-12-10): cada valor de lo
  común lleva en `claims.csv` la tanda que lo dejó como está (`batch`; si la tanda 36 solo lo tradujo, la anterior). Si
  esa tanda saca todo de una fuente, vota como ella: la 7 es copia del laboratorio (vota como la misma afirmación allí),
  la 43 y la 44, PerfuMate, y la 63, TGSC. Si no, como la fuente que cita su columna, y en el uso, la columna `source`
  (antes se leía la nota, que empieza por «Observed or recommended use»). El uso del laboratorio con `TG` en sus fuentes
  vota como TGSC.
- **Cifras:** si dos fuentes independientes difieren más de un 5 %, «en disputa» y no se elige (columnas `*_valores`).
  Solo se comparan cifras de la misma unidad: la presión de vapor en texto se lee solo si dice «mmHg @ 25 °C»; el
  umbral de Metabolites 2025 (mg/L, medio no dicho) va en su columna, aparte del umbral en agua.
- **logP:** junta el log Kow de OPERA y el XLogP3 de PubChem (vía TGSC). Son dos estimaciones distintas y casi
  siempre difieren más de un 5 %: por eso salen más de cien en disputa. Si prefieres verlas en dos columnas, es un cambio de
  una línea.
- **Familia (V3-117 a V3-120):** votan el FIG, TGSC, Leffingwell, Sigma, PerfuMate y la familia de la app; Amber no
  vota; «musk» solo si es lo único que dice la fuente; empate, la palabra principal (criterio A); con una sola fuente,
  la de la app; transformed por la regla de estructura o porque la app ya lo tiene; tus excepciones (para-cresol, indol,
  almizcles limpios).
- **Fuerza:** todas las escalas tal cual, en columnas separadas (palabra de TGSC, impacto de PerfuMate, potencia del
  laboratorio). La escala única es la tarea B.
- **Lo desconocido queda vacío,** nunca cero.

## Lo leído en la web (`lecturas/`): mirar antes de usar

Cinco lectores Sonnet, de uno en uno, con WebFetch (la nube no llega a esas webs con un script). WebFetch da el texto
pasado por un modelo pequeño: **las citas de casas, Bedoukian y RIFM no están comprobadas contra una copia guardada.**
Cada afirmación lo dice en su `nota`.

- **Takasago y Zarzo ya no salen de la lectura web:** con los PDF bajados desde tu PC (`--pc`), `maestra.py` los lee
  con script (pdftotext y pdfplumber). Al comparar sus 46 cifras con el PDF, 8 no casaban: la lectura web **casó mal
  tres materiales** (dio a DPG, TEC y citronelol las cifras de otros productos) y tomó el Polyambrol por la
  dihidro-beta-ionona. Se borró `lecturas/takasago.csv`. La de Zarzo acertó todas las cifras (arriba); se conserva porque
  dice qué natural tuyo es cada fila de la tabla (casado por nombre).
- **Zarzo 2013:** la tabla de los 44 naturales es la **tabla 3**, no la 1. Ninguna columna son horas en tira medidas
  por el artículo: CS de Poucher (1-100), SI (índice de Zarzo), SGS (las horas de TGSC, que vota como TGSC), EI de
  Appell y frescor. Van como `sustantividad_zarzo` y `frescor_zarzo`, no como horas. 24 casados por nombre; fuera
  por duda: lima, pomelo, mirto, naranja de Florida, geranio y vetiver Bourbon, cedro de Virginia, cisto, estoraque,
  benjuí y tolú.
- **Takasago Compendium 2022:** 55 fichas en el PDF; la tenacidad son tres columnas (horas, días, semanas: «00 00 >01»
  es más de una semana). El 17283-81-7 sale dos veces (Dihydro beta Ionone y Polyambrol, una mezcla): van las dos,
  cada una con su nombre en la cita.
- **Casas:** 36 de 40 moléculas de Givaudan, dsm-firmenich, Symrise y Kao. dsm-firmenich da «Tenacity» y
  «Concentration AVG-MAX» sin unidad: no se escribieron. Symrise no da horas (solo una escala gráfica). Ojo con
  Ultravanil (ficha del 80 % en DPG), Levistamel (25 % en TEC), Sandela (85 % en IPM) y Filbertone (1 % en TEC): su
  uso es del producto diluido. Muscenone: la ficha es Muscenone Delta (63314-79-4), otro CAS que el de la app.
- **Bedoukian:** solo 2 (Matcha Ketone y cis-3-hexenol): su catálogo carga con JavaScript y no se pudo leer entero.
- **RIFM:** 18 de 74 moléculas tuyas; 9 en perfume fino y 9 en hidroalcohólicos (la base va en cada fila). Hedione,
  amil cinámico, alfa-ionona y acetato de estiralilo solo dan el percentil 97,5 de IFRA: no se escribió.

## Lo bajado desde tu PC y lo que falta

`bajar_pc.py` (en tu PC: `python bajar_pc.py <carpeta>`; si se corta, se relanza y retoma) bajó el 2026-12-03:
**PubChem** (205 de 213 moléculas con CAS; las 8 que faltan son mezclas o bases sin ficha), **ClassyFire** (205) y los
PDF de **Takasago** y **Zarzo**. `maestra.py … --pc <carpeta>` los junta; sin `--pc`, la hoja sale sin ellos.

**Falta, a mano desde el navegador:**
1. **RIFM, artículos que existen y no se abrieron:** linalol (78-70-6), eugenol (97-53-0) y Ambermor (6790-58-5), en
   `https://fragrancematerialsafetyresource.elsevier.com/sites/default/files/<CAS>.pdf`. Y **sin localizar** (puede que
   existan): Polysantol, benzaldehído, Ambrinol S, IBQ, Datilat, alil amil glicolato, dihidromircenol, Vertenex,
   Safraleine, 2-acetilpirazina, Maritima, heliotropina, Sandalmysore Core, decanal, Cedramber, eucaliptol, cinamato de
   metilo, antranilato de metilo, Florosa, gamma-metil ionona, cis-3-hexenol, Mayol, Prismantol, whisky lactona,
   geosmina, Stemone, Paradisamide, Norlimbanol, Dartanol, C12 MNA, Habanolide, salicilaldehído, Galaxolide, Aldambre,
   hexil cinámico, Kephalis, Fructone, Cashmeran, Iso E Super, ambrettolide, vainillina, beta-ionona, 3,4-xilenol,
   brasilato de etileno, feniletanol y acetato de bencilo. Elsevier: «All rights are reserved, including those for text
   and data mining, AI training, and similar technologies»: solo para ti.
2. **Fichas de casa que fallaron:** Melonal (Givaudan) y Dartanol
   (https://studio.dsm-firmenich.com/product/dartanolr-pe-937490). El catálogo de Bedoukian (search.bedoukian.com).
3. **Los datos experimentales de PubChem** (ebullición, densidad, presión de vapor medidas): piden leer la ficha de
   cada compuesto; no van en `bajar_pc.py` todavía.
4. **TGSC al día:** la hoja usa el volcado de Pyrfume (2022-01-17); la web da 403 a los scripts.

## Lo que falta y no tiene fuente

- **Naturales:** fuerza, horas, umbral y física casi no tienen fuente abierta (Zarzo da 24 con índices, no horas).
  Siguen mandando PerfuMate, TGSC, el fabricante y tus tiras.
- **Uso habitual de las moléculas genéricas** (sin casa): solo TGSC, el RIFM y lo que ya tenía la app.
- **EssOilDB y OlfactionBase:** fuera, como pediste.
