## Cómo se hace y qué se sube

- **Un comando:** `sh migracion-v3/maestra/bajar.sh <crudos>` (Pyrfume, odt-prediction-ml y el repositorio de
  Metabolites 2025, en commits fijos) y `python3 -I migracion-v3/maestra/maestra.py --crudos <crudos> --lab <perfumeria-lab> [--pc <carpeta>]`.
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
pasado por un modelo pequeño: **las citas no están comprobadas contra una copia guardada.** Cada afirmación lo dice en
su `nota`. Cuando bajes los documentos de la lista de abajo, un script puede comprobarlas.

- **Zarzo 2013:** la tabla de los 44 naturales es la **tabla 3**, no la 1. Ninguna columna son horas en tira medidas
  por el artículo: CS de Poucher (1-100), SI (índice de Zarzo), SGS (las horas de TGSC, que vota como TGSC), EI de
  Appell (mg/h/g) y frescor. Van como `sustantividad_zarzo` y `frescor_zarzo`, no como horas. 24 casados por nombre;
  fuera por duda: lima, pomelo, mirto, naranja de Florida, geranio y vetiver Bourbon, cedro de Virginia, cisto,
  estoraque, benjuí y tolú.
- **Takasago Compendium 2022:** 23 moléculas casadas por CAS. La tenacidad sale como tres columnas (horas, días,
  semanas: «00 00 > 01» es más de una semana) y el PDF se lee desordenado: **la cifra de cada producto no está
  verificada**. Polyambrol, fuera (su CAS es el de la dihidro-beta-ionona, pero es una mezcla).
- **Casas:** 36 de 40 moléculas de Givaudan, dsm-firmenich, Symrise y Kao. dsm-firmenich da «Tenacity» y
  «Concentration AVG-MAX» sin unidad: no se escribieron. Symrise no da horas (solo una escala gráfica). Ojo con
  Ultravanil (ficha del 80 % en DPG), Levistamel (25 % en TEC), Sandela (85 % en IPM) y Filbertone (1 % en TEC): su
  uso es del producto diluido. Muscenone: la ficha es Muscenone Delta (63314-79-4), otro CAS que el de la app.
- **Bedoukian:** solo 2 (Matcha Ketone y cis-3-hexenol): su catálogo carga con JavaScript y no se pudo leer entero.
- **RIFM:** 18 de 74 moléculas tuyas; 9 en perfume fino y 9 en hidroalcohólicos (la base va en cada fila). Hedione,
  amil cinámico, alfa-ionona y acetato de estiralilo solo dan el percentil 97,5 de IFRA: no se escribió.

## Lo que la nube no puede bajar (403): para tu PC o Remote Control

La nube solo llega a GitHub. `bajar_pc.py` hace lo automático desde el PC (`python migracion-v3/maestra/bajar_pc.py <carpeta>`);
luego `maestra.py … --pc <carpeta>` lo junta.

1. **PubChem** (propiedades por CAS: fórmula, peso, XLogP, InChIKey): `bajar_pc.py`. Hoy el peso y el SMILES de PubChem
   llegan por Pyrfume para 201 de 214 moléculas; faltan 13 y los datos experimentales (ebullición, densidad, presión de
   vapor medidas), que piden leer la ficha de cada compuesto.
2. **ClassyFire** (la clase química, CC BY 4.0): `bajar_pc.py`, por InChIKey. Hoy la categoría es un cálculo de grupos
   funcionales con RDKit (propuesta de la sesión).
3. **Takasago Compendium 2022** (PDF): `bajar_pc.py` lo intenta; si no, a mano desde
   https://www.takasago.com/themes/custom/takasago/pdf/Compendium%202022.pdf. Sirve para verificar la tenacidad.
4. **Zarzo 2013** (PDF, CC BY): https://www.mdpi.com/1424-8220/13/1/463/pdf, para verificar la tabla 3.
5. **RIFM, artículos que existen y no se abrieron:** linalol (78-70-6), eugenol (97-53-0) y Ambermor (6790-58-5), en
   `https://fragrancematerialsafetyresource.elsevier.com/sites/default/files/<CAS>.pdf`. Y **sin localizar** (puede que
   existan): Polysantol, benzaldehído, Ambrinol S, IBQ, Datilat, alil amil glicolato, dihidromircenol, Vertenex,
   Safraleine, 2-acetilpirazina, Maritima, heliotropina, Sandalmysore Core, decanal, Cedramber, eucaliptol, cinamato de
   metilo, antranilato de metilo, Florosa, gamma-metil ionona, cis-3-hexenol, Mayol, Prismantol, whisky lactona,
   geosmina, Stemone, Paradisamide, Norlimbanol, Dartanol, C12 MNA, Habanolide, salicilaldehído, Galaxolide, Aldambre,
   hexil cinámico, Kephalis, Fructone, Cashmeran, Iso E Super, ambrettolide, vainillina, beta-ionona, 3,4-xilenol,
   brasilato de etileno, feniletanol y acetato de bencilo. Elsevier: «All rights are reserved, including those for text
   and data mining, AI training, and similar technologies»: solo para ti.
6. **Fichas de casa que fallaron:** Melonal (Givaudan, «ROBOTS_UNREACHABLE») y Dartanol
   (https://studio.dsm-firmenich.com/product/dartanolr-pe-937490). El catálogo de Bedoukian (search.bedoukian.com).
7. **TGSC al día:** la hoja usa el volcado de Pyrfume (2022-01-17). Lo que cambió después solo se ve en la web, que da
   403 a los scripts (se lee desde el navegador de la app de Claude en tu PC).

## Lo que falta y no tiene fuente

- **Naturales:** fuerza, horas, umbral y física casi no tienen fuente abierta (Zarzo da 24 con índices, no horas).
  Siguen mandando PerfuMate, TGSC, el fabricante y tus tiras.
- **Uso habitual de las moléculas genéricas** (sin casa): solo TGSC, el RIFM y lo que ya tenía la app.
- **EssOilDB y OlfactionBase:** fuera, como pediste.
