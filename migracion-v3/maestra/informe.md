# Hoja maestra de materiales · informe

*Generado por `migracion-v3/maestra/maestra.py` (no se edita a mano). Fuera de la app: nada de aquí se carga; eso es la tarea E.*

**Alcance:** 609 materiales: los 609 comunes de `v3/datos/materials.csv` y los 111 de tu laboratorio (`biblioteca/materiales.sqlite`), de los que 111 son versión de un común (se juntan en su fila, por la tanda 8: tu versión y su común) y 0 van en fila propia (`lab:…`). 214 moléculas, 395 naturales y bases. No entra ningún material nuevo de los datasets.

**Afirmaciones:** 32456, de 19 fuentes. Cada una con su valor tal como lo da la fuente, su unidad y base, la cita y la URL. Un vacío no se escribe.

## Cobertura por campo

| Campo de la hoja | Materiales con dato | De ellos, moléculas | Con ★ (2+ fuentes independientes de acuerdo) | En disputa |
|---|---|---|---|---|
| familia | 491 | 213 | 279 | 22 |
| descriptores | 372 | 211 | — | — |
| fuerza_tgsc | 299 | 171 | — | — |
| impacto_perfumate | 435 | 200 | — | — |
| umbral_mg_l_agua | 86 | 85 | 0 | 0 |
| umbral_metabolites_mg_l | 34 | 34 | — | — |
| horas_tira | 374 | 191 | 129 | 27 |
| uso | 273 | 184 | — | — |
| uso_p95_rifm | 18 | 18 | — | — |
| horas_texto | 42 | 41 | — | — |
| sustantividad_zarzo | 24 | 0 | — | — |
| dilucion_recomendada | 354 | 191 | — | — |
| peso_molecular | 212 | 209 | 128 | 0 |
| formula | 213 | 210 | 206 | 2 |
| presion_vapor_mmhg_25c | 201 | 197 | 7 | 76 |
| ebullicion_c | 193 | 191 | 0 | 0 |
| logp | 211 | 209 | 67 | 123 |
| densidad | 234 | 206 | 81 | 0 |
| categoria_quimica | 209 | 208 | — | — |

La familia siempre tiene valor si la app la tenía; «★» cuenta las que salen por mayoría de 2 o más votos.

## Qué fuente da cada campo (afirmaciones)

| Campo | Materiales | Fuentes (afirmaciones) |
|---|---|---|
| abreviatura | 106 | app 106 |
| cas | 514 | app 621, laboratorio 115, casas 38 |
| casa | 119 | app 110, laboratorio 33 |
| categoria_quimica | 209 | classyfire 206, rdkit 201 |
| densidad | 234 | tgsc 292, app 119, laboratorio 80 |
| descripcion | 515 | app 1862, laboratorio 1118, perfumate 567, tgsc 390, leffingwell 135, arctander 42 |
| descriptor | 372 | perfumate 3168, tgsc 2202, leffingwell 442, sigma 417, casas 144, takasago 88 |
| descriptor_dravnieks | 33 | dravnieks 34 |
| dilucion_recomendada | 354 | perfumate 542, app 82, laboratorio 78 |
| ebullicion | 193 | opera 197 |
| facetas | 107 | laboratorio 107 |
| familia | 489 | app 489 |
| familia_perfumate | 343 | perfumate 1910 |
| familia_texto | 108 | laboratorio 108 |
| fig_detalle | 137 | app 137 |
| fig_primario | 321 | fig 699 |
| fig_secundario | 321 | fig 1398 |
| formula | 213 | tgsc 299, pubchem 206, rdkit 201, app 120, laboratorio 71 |
| frescor_zarzo | 24 | zarzo2013 24 |
| fuerza_palabra | 299 | app 297, tgsc 114 |
| fuerza_palabra_lab | 106 | laboratorio 106 |
| horas_tira | 375 | app 350, perfumate 306, tgsc 206, laboratorio 94, casas 23, takasago 22 |
| impacto | 435 | perfumate 542, app 395 |
| logp | 211 | tgsc 292, opera 197 |
| nombre | 609 | fig 699, app 609, perfumate 567, laboratorio 111, arctander 43 |
| peso_molecular | 212 | tgsc 297, pubchem 230, app 120, laboratorio 71, takasago 22 |
| presion_vapor | 201 | opera 197, app 91, laboratorio 55 |
| presion_vapor_texto | 128 | app 120, laboratorio 78, takasago 22 |
| pubchem_cid | 209 | pubchem 407 |
| sinonimo | 595 | app 2881, laboratorio 1049 |
| smiles | 201 | pubchem 201 |
| sustantividad_zarzo | 24 | zarzo2013 76 |
| tipo | 609 | app 609, laboratorio 111 |
| umbral | 86 | odt_ml 86 |
| umbral_medio_no_dicho | 34 | metabolites2025 34 |
| umbral_texto | 25 | app 25, laboratorio 25 |
| uso | 273 | app 605, laboratorio 483, tgsc 114, casas 31, takasago 22 |
| uso_p95 | 18 | rifm 18 |
| xlogp3 | 205 | pubchem 205 |

## Disputas

- **umbral: 0.** 
- **horas en tira: 27.** Zingiber cassumunar (root), essential oil (20 (app:perfumersworld); 14 (tgsc)); Lavandula hybrida (flower, lavandin extra), essential oil (20 (app:perfumersworld); 216 (tgsc)); Sandalore (400 (app:fraterworks); 336 (tgsc)); Turpentine essential (resin), essential oil (2 (perfumate); 1.5 (tgsc)); Levisticum officinale (root), essential oil (240 (app:fraterworks); 408 (tgsc)); Delta-decalactone (100 (app:scentspiracy); 336 (tgsc)) …
- **peso molecular: 0.** 
- **presión de vapor: 76.** Ethyl Maltol (0.0794328 (opera); 0.00022 (tgsc)); Aldehyde C18 (gamma-nonalactone) (0.0562341 (opera); 0.009 (tgsc)); Alpha-amyl cinnamic aldehyde (0.0047863 (opera); 0.002 (tgsc)); Levistamel (0.776247 (opera); 0.029 (tgsc)); Ambrinol S (0.00616595 (opera); 0.00046 (tgsc)); Calone (0.00147911 (opera); 0.001 (tgsc)) …
- **ebullición: 0.** 
- **logP: 123.** Musk dimethyl indane (5.37 (opera); 5 (pubchem)); Polysantol (4.05 (opera); 3.8 (pubchem)); Ethyl Maltol (0.63 (opera); 0.8 (pubchem)); Veramoss (2.05 (opera); 2.3 (pubchem)); Hydroxycitronellol (2.91 (opera); 1.9 (pubchem)); Nerol (3.56 (opera); 2.9 (pubchem)) …
- **densidad: 0.** 
- **fórmula: 2.** DPG (dipropylene glycol) (C6H14O3 (pubchem, rdkit) | C12H28O6 (pubchem)); Guaiyl acetate (acetylated palo santo) (unspecified (pubchem) | C17H28O2 (app:repo, tgsc))
- **familia: 22** empates que desempata la palabra principal (V3-120); 8 en que la familia de la hoja no es la de la app: Winter savory, essential oil (app spicy → green); Neroli, reduction (app floral → citrus); Melissa officinalis (aerial parts), essential oil (app green → citrus); Artemisia dracunculus (plant), essential oil (app spicy → green); Angelica archangelica (root), essential oil (app animal → spicy); Tea tree, essential oil (app spicy → green); Opopanax, essential oil (app spicy → gourmand); Ambergris, commercial tincture (purified) (app animal → woody)

La lista completa, en `maestra.csv` (columnas `*_estado` y `*_valores`). Las cifras de distinta base no se comparan: la presión de vapor en texto, la dilución y el uso se listan, no se votan.

## Huecos que quedan

- **umbral de olor:** faltan en 523 (129 moléculas, 394 naturales y bases).
- **horas en tira:** faltan en 235 (23 moléculas, 212 naturales y bases).
- **uso habitual:** faltan en 336 (30 moléculas, 306 naturales y bases).
- **peso molecular:** faltan en 397 (5 moléculas, 392 naturales y bases).
- **presión de vapor:** faltan en 408 (17 moléculas, 391 naturales y bases).
- **categoría química:** faltan en 400 (6 moléculas, 394 naturales y bases).
## Las lecturas web, comprobadas contra el PDF

Con los PDF bajados desde el PC (`--pc`), Takasago y Zarzo se leen con script y su lectura web deja de usarse. Lo que dijo la lectura web frente al PDF:

- **zarzo2013:** 100 cifras, 0 distintas del PDF.

## Cómo se hace y qué se sube

- **Un comando:** `sh migracion-v3/maestra/bajar.sh <crudos>` (Pyrfume, odt-prediction-ml y el repositorio de
  Metabolites 2025, en commits fijos) y `python3 -I migracion-v3/maestra/maestra.py --crudos <crudos> --lab <perfumeria-lab> --pc <carpeta del PC>`
  (la de `bajar_pc.py`; `maestra.csv` e `informe.md` del repo salen con ella).
  Dos ejecuciones dan los mismos bytes en los CSV y el informe (la sqlite se rehace cada vez).
- **En el repo:** el script, `fuentes.csv`, `maestra.csv`, este informe y `lecturas/` (lo leído en la web, con su cita).
  **Fuera del repo** (`.gitignore`): `afirmaciones.csv` (8,7 MB) y `maestra.sqlite` (10 MB), porque pesan y llevan
  las descripciones de TGSC, Leffingwell, Arctander y PerfuMate, que no se pueden redistribuir (el repo es público). Se
  regeneran con el comando de arriba; la copia de hoy está en los archivos del proyecto, `maestra-materiales/`.
- **Nada entra en la app** ni en `v3/datos/`: eso es la tarea E.

## Reglas aplicadas

- **Nada se traduce ni se corrige al cargarlo (V3-82):** cada afirmación lleva el valor como lo da su fuente. La
  traducción al eje del FIG (`term-map-propuesta.csv`) solo se usa para votar familia.
- **Una copia no suma voto:** cada afirmación lleva su `origen`. Las horas de PerfuMate votan como TGSC; el peso y la
  fórmula de TGSC, como PubChem; la columna SGS de Zarzo, como TGSC; lo que la app y el laboratorio citan de TGSC,
  como TGSC; las cifras de Metabolites 2025 que coinciden al 5 % con odt-prediction-ml, como esa.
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

