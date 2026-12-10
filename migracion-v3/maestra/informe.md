# Hoja maestra de materiales · informe

*Generado por `migracion-v3/maestra/maestra.py` (no se edita a mano). Fuera de la app: nada de aquí se carga; eso es la tarea E.*

**Alcance:** 609 materiales: los 609 comunes de `v3/datos/materials.csv` y los 111 de tu laboratorio (`biblioteca/materiales.sqlite`), de los que 111 son versión de un común (se juntan en su fila, por la tanda 8: tu versión y su común) y 0 van en fila propia (`lab:…`). 214 moléculas, 395 naturales y bases. No entra ningún material nuevo de los datasets.

**Lo que se recoge** (las tablas, que no deciden nada): 28 fuentes (`sources.csv`), 4210 sujetos (`subjects.csv`: lo que cada fuente describe, con sus palabras; 209 de ellos son un producto, no el material), 4443 asignaciones (`matches.csv`: 3516 asignadas, 927 candidatas, 2 solo en SHRPA) y 43189 afirmaciones (`claims.csv`), con 86 campos (`fields.csv`).

**La vista por material** (`afirmaciones.csv` y `maestra.csv`): 45111 afirmaciones en 609 materiales, de 28 fuentes. Cuenta lo asignado y, por decisión tuya (2026-12-10: «Lo cuenta, como hoy»), los candidatos. Las columnas de `maestra.csv` son las de siempre (SHRPA la lee); lo que la hoja empezó a leer el 2026-12-10 (identidad de los naturales, relaciones, referencias, composición, tus tiras, las tiendas) está en `claims.csv` y no cambia la vista, salvo la columna `fuentes`.

## Cobertura por campo

| Campo de la hoja | Materiales con dato | De ellos, moléculas | Con ★ (2+ fuentes independientes de acuerdo) | En disputa |
|---|---|---|---|---|
| familia | 491 | 213 | 279 | 22 |
| descriptores | 372 | 211 | — | — |
| fuerza_tgsc | 299 | 171 | — | — |
| impacto_perfumate | 435 | 200 | — | — |
| umbral_mg_l_agua | 86 | 85 | 0 | 0 |
| umbral_metabolites_mg_l | 34 | 34 | — | — |
| horas_tira | 374 | 191 | 35 | 27 |
| uso | 273 | 184 | — | — |
| uso_p95_rifm | 18 | 18 | — | — |
| horas_texto | 42 | 41 | — | — |
| sustantividad_zarzo | 24 | 0 | — | — |
| dilucion_recomendada | 354 | 191 | — | — |
| peso_molecular | 212 | 209 | 127 | 0 |
| formula | 213 | 210 | 206 | 2 |
| presion_vapor_mmhg_25c | 201 | 197 | 7 | 76 |
| ebullicion_c | 193 | 191 | 0 | 0 |
| logp | 211 | 209 | 67 | 123 |
| densidad | 234 | 206 | 2 | 0 |
| categoria_quimica | 209 | 208 | — | — |

La familia siempre tiene valor si la app la tenía; «★» cuenta las que salen por mayoría de 2 o más votos.

## Qué fuente da cada campo (afirmaciones de la vista)

| Campo | Materiales | Fuentes (afirmaciones) |
|---|---|---|
| abreviatura | 106 | app 106 |
| appearance | 201 | app 175, laboratorio 105, perfumiarz 98, maese-lab 50, olfatorium 23 |
| blend_effect | 119 | app 109, laboratorio 106 |
| cas | 515 | app 621, laboratorio 115, perfumiarz 85, maese-lab 80, olfatorium 30, givaudan 20, symrise 8, dsm-firmenich 7, harrison-joseph 7, bedoukian 2, kao 1 |
| casa | 119 | app 110, laboratorio 33 |
| categoria_quimica | 209 | classyfire 206, rdkit 201 |
| chemotype | 18 | app 13, laboratorio 13, maese-lab 9 |
| clashes | 13 | app 24, laboratorio 24 |
| code | 12 | app 12, laboratorio 6 |
| combines | 103 | laboratorio 1014, app 948 |
| component | 79 | app 443, laboratorio 239 |
| confidence | 605 | app 605, laboratorio 111 |
| cost | 1 | app 1, laboratorio 1 |
| densidad | 234 | tgsc 292, app 119, laboratorio 80 |
| descripcion | 515 | app 1862, laboratorio 1118, perfumate 567, tgsc 389, leffingwell 135, arctander 42 |
| descriptor | 372 | perfumate 3168, tgsc 2197, leffingwell 442, sigma 417, takasago 88, givaudan 77, symrise 33, dsm-firmenich 24, bedoukian 9, kao 1 |
| descriptor_dravnieks | 33 | dravnieks 34 |
| diffusion | 48 | app 46, laboratorio 46 |
| dilucion_recomendada | 354 | perfumate 542, app 82, laboratorio 78 |
| dilution_text | 25 | olfatorium 25 |
| disputed_fields | 205 | app 205 |
| ebullicion | 193 | opera 197 |
| facetas | 137 | app 137, laboratorio 107 |
| familia | 489 | app 489 |
| familia_perfumate | 343 | perfumate 1910 |
| familia_texto | 108 | laboratorio 108 |
| fig_detalle | 137 | app 137 |
| fig_primario | 321 | fig 699 |
| fig_secundario | 321 | fig 1398 |
| form | 389 | app 389, laboratorio 37 |
| formula | 213 | tgsc 299, pubchem 206, rdkit 201, app 120, laboratorio 71 |
| frescor_zarzo | 24 | zarzo2013 24 |
| fuerza_palabra | 299 | app 297, tgsc 113 |
| fuerza_palabra_lab | 106 | laboratorio 106 |
| geographic_origin | 410 | app 363, maese-lab 64, laboratorio 29, olfatorium 11 |
| handling | 140 | app 136, laboratorio 107 |
| horas_tira | 375 | app 350, perfumate 306, tgsc 205, laboratorio 94, takasago 22, givaudan 20, bedoukian 2, kao 1 |
| impacto | 435 | perfumate 542, app 395 |
| inci | 558 | app 494, perfumiarz 98, maese-lab 66, laboratorio 44 |
| incompatibilities | 23 | app 23, laboratorio 20 |
| is_solvent | 609 | app 609 |
| isomers | 84 | laboratorio 81, app 80 |
| logp | 211 | tgsc 292, opera 197 |
| maker | 98 | perfumiarz 198 |
| melting_point | 41 | app 41, laboratorio 25 |
| nombre | 609 | fig 699, app 609, perfumate 567, maese-lab 132, laboratorio 111, perfumiarz 99, arctander 43, olfatorium 25, harrison-joseph 12 |
| odor_description | 170 | perfumiarz 99, olfatorium 44, maese-lab 37, harrison-joseph 12 |
| odor_target | 8 | app 8, laboratorio 8 |
| part | 372 | app 372, laboratorio 30, maese-lab 20, olfatorium 9 |
| peso_molecular | 212 | tgsc 297, pubchem 230, app 120, laboratorio 71, takasago 22 |
| physical_state | 416 | app 416, laboratorio 108 |
| presion_vapor | 201 | opera 197, app 91, laboratorio 55 |
| presion_vapor_texto | 128 | app 120, laboratorio 78, takasago 22 |
| process | 371 | app 371, laboratorio 30, maese-lab 14, olfatorium 9 |
| pubchem_cid | 209 | pubchem 408 |
| purity_text | 48 | maese-lab 48 |
| reference | 32 | app 91, laboratorio 91 |
| role | 131 | app 128, laboratorio 105 |
| shop_sheet | 47 | maese-lab 55, olfatorium 43, harrison-joseph 9 |
| sinonimo | 595 | app 2881, laboratorio 1049 |
| sizes | 197 | perfumiarz 99, maese-lab 66, olfatorium 48, harrison-joseph 12 |
| smelling_tip | 1 | tiras 2 |
| smiles | 202 | pubchem 202 |
| solubility | 165 | app 165, laboratorio 105 |
| species | 367 | app 367, laboratorio 29, olfatorium 11 |
| stability | 116 | app 111, laboratorio 103 |
| strength_score | 98 | perfumiarz 99 |
| substitute | 59 | laboratorio 118, app 109 |
| sustantividad_zarzo | 24 | zarzo2013 76 |
| synthesis | 23 | app 23, laboratorio 5 |
| tasting_sheet | 107 | tiras 118 |
| tier | 354 | app 351, laboratorio 108, perfumiarz 99 |
| tipo | 609 | app 609, laboratorio 111 |
| umbral | 86 | odt_ml 86 |
| umbral_medio_no_dicho | 34 | metabolites2025 34 |
| umbral_texto | 25 | app 25, laboratorio 25 |
| user_axis | 108 | tiras 264 |
| user_status | 107 | tiras 119 |
| uso | 273 | app 606, laboratorio 483, tgsc 113, takasago 22, givaudan 20, symrise 8, bedoukian 2, kao 1 |
| uso_p95 | 18 | rifm 18 |
| xlogp3 | 205 | pubchem 205 |

## Los sujetos y su asignación

| Fuente | Sujetos | De ellos, productos | Asignaciones | Candidatas | Materiales de la hoja que alcanza |
|---|---|---|---|---|---|
| app | 609 | 0 | 609 | 0 | 609 |
| laboratorio | 111 | 0 | 111 | 0 | 111 |
| tiras | 214 | 0 | 214 | 0 | 108 |
| fig | 595 | 0 | 699 | 495 | 321 |
| tgsc | 591 | 0 | 595 | 15 | 216 |
| leffingwell | 135 | 0 | 135 | 0 | 135 |
| sigma | 127 | 0 | 140 | 56 | 137 |
| arctander | 43 | 0 | 43 | 0 | 43 |
| dravnieks | 34 | 0 | 34 | 0 | 33 |
| perfumate | 460 | 0 | 567 | 338 | 343 |
| pubchem | 229 | 0 | 230 | 1 | 209 |
| rdkit | 201 | 0 | 201 | 0 | 201 |
| classyfire | 205 | 0 | 206 | 2 | 206 |
| opera | 216 | 0 | 218 | 16 | 212 |
| odt_ml | 86 | 0 | 86 | 1 | 86 |
| metabolites2025 | 48 | 0 | 48 | 0 | 48 |
| zarzo2013 | 24 | 0 | 24 | 0 | 24 |
| takasago | 21 | 0 | 22 | 2 | 21 |
| givaudan | 20 | 3 | 20 | 0 | 20 |
| dsm-firmenich | 7 | 0 | 7 | 1 | 7 |
| symrise | 8 | 1 | 8 | 0 | 8 |
| kao | 1 | 0 | 1 | 0 | 1 |
| bedoukian | 2 | 0 | 2 | 0 | 2 |
| rifm | 18 | 0 | 18 | 0 | 18 |
| perfumiarz | 100 | 100 | 100 | 0 | 98 |
| maese-lab | 67 | 67 | 67 | 0 | 66 |
| olfatorium | 25 | 25 | 25 | 0 | 25 |
| harrison-joseph | 13 | 13 | 13 | 0 | 13 |

Candidatas: 1, porque el CAS de la ficha (0063314-79-4) no es el del material; 9, porque el CAS está en más de un material de la hoja; 917, porque natural: el CAS cubre aceite, absoluto, tintura… (S-17). En la vista cuentan como asignadas; al exportar a SHRPA solo valdrán las asignadas.

Fichas de casa que son de un producto diluido (su uso es del producto, no del material): Ultravanil (0.8 en DPG); Levistamel (0.25 en TEC); Sandela (0.85 en IPM); Filbertone (0.01 en TEC).


## Disputas

- **umbral: 0.** 
- **horas en tira: 27.** Zingiber cassumunar (root), essential oil (20 (app:perfumersworld); 14 (tgsc)); Lavandula hybrida (flower, lavandin extra), essential oil (20 (app:perfumersworld); 216 (tgsc)); Sandalore (400 (app:fraterworks); 336 (tgsc)); Turpentine essential (resin), essential oil (2 (perfumate); 1.5 (tgsc)); Levisticum officinale (root), essential oil (240 (app:fraterworks); 408 (tgsc)); Delta-decalactone (100 (app:scentspiracy); 336 (tgsc)) …
- **peso molecular: 0.** 
- **presión de vapor: 76.** Ethyl Maltol (0.0794328 (opera); 0.00022 (tgsc)); Aldehyde C18 (gamma-nonalactone) (0.0562341 (opera); 0.009 (tgsc)); Alpha-amyl cinnamic aldehyde (0.0047863 (opera); 0.002 (tgsc)); Levistamel (0.776247 (opera); 0.029 (tgsc)); Ambrinol S (0.00616595 (opera); 0.00046 (tgsc)); Calone (0.00147911 (opera); 0.001 (tgsc)) …
- **ebullición: 0.** 
- **logP: 123.** Musk dimethyl indane (5.37 (opera); 5 (pubchem)); Polysantol (4.05 (opera); 3.8 (pubchem)); Ethyl Maltol (0.63 (opera); 0.8 (pubchem)); Veramoss (2.05 (opera); 2.3 (pubchem)); Hydroxycitronellol (2.91 (opera); 1.9 (pubchem)); Nerol (3.56 (opera); 2.9 (pubchem)) …
- **densidad: 0.** 
- **fórmula: 2.** DPG (dipropylene glycol) (C6H14O3 (pubchem, rdkit) | C12H28O6 (pubchem)); Guaiyl acetate (acetylated palo santo) (unspecified (pubchem) | C17H28O2 (tgsc))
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

