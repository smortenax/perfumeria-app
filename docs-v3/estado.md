**2026-12-03 (rama `claude/project-thread-gigaat`, PR a `main`, sin fusionar): hoja maestra de materiales (tareas A y D).** El usuario: «MI hoja maestra de materiales, fuera de la app: junta lo que dicen todos los datasets … material a material». `migracion-v3/maestra/maestra.py` (un comando, determinista) junta, para los 609 comunes (tus 111 del laboratorio casan todos con uno), la app, el laboratorio, FIG, TGSC, Leffingwell, Sigma, Arctander, Dravnieks, PerfuMate, PubChem (vía Pyrfume), OPERA, dos fuentes de umbral (odt-prediction-ml y Metabolites 2025) y lo leído en la web (Zarzo 2013, Takasago, fichas de las casas, Bedoukian, RIFM): 31 566 afirmaciones con base, cita y origen; `maestra.csv` con el consenso, «★» o «en disputa». Cobertura, disputas, huecos y lo que hay que bajar desde el PC (403), en `migracion-v3/maestra/informe.md`. Nada entra en la app. Bajado desde tu PC (`bajar_pc.py`): PubChem, ClassyFire y los PDF de Takasago y Zarzo, ya leídos con script (la lectura web de Takasago había casado mal tres materiales). **Sigue:** los artículos del RIFM y dos fichas de casa, a mano; las lecturas web de casas y RIFM, sin comprobar.

# Estado de la v3

*Actualizado el 2026-12-02. Como máximo 30 líneas: qué está hecho y qué sigue. Lo anterior, en `estado-historico.md`.*

**IFRA de tus 216 materiales (V3-113):** 194 resueltos con las tandas 70 a 74, 77 y 78. **Tandas 77 (común) y 78 (cuenta), aprobadas el 2026-12-09** (el usuario, en la tarjeta: «Aprobar las dos y fusionar»): el usuario: «Abre cada URL y comprueba que el documento dice lo que Gemini afirma … Lo de Gemini es una pista, no evidencia». Los 21 enlaces, abiertos en el navegador de la app de Claude en el PC (la nube no llega) y comprobados en `migracion-v3/web/ifra-gemini-2026-12-02/verificacion.md`: 7 usados y 14 apartados con su motivo, más la ficha de IFF de tu benjuí (enlazada en Perfumiarz) (2 tras Cloudflare, uno con las cifras corridas, cumarinas sintéticas, bases buscadas en Maese que son de Perfumiarz). La 77 da composición de certificado a castóreo, cacao, benjuí (Siam) y tabaco, y `declares-none` al ámbar gris (Fraterworks); la 78 (propuesta, en la línea de V3-121) cambia el «Sin identificar» de tu Eugenol 98 % por isoeugenol ≤ 1 % y metil eugenol ≤ 0,01 %. Todo literatura: acotado, nunca dentro. Con las dos, **194 de 216**. **Sigue:** cargar la 78 desde el PC (va en `cargar-pendientes.ts`); tu benjuí es de Siam (el usuario, 2026-12-02: «el benzoid es de siam»), el del certificado usado.

**Siguen sin IFRA (22):** de Maese, con su certificado: cumarina natural, hyraceum, esencias de trufa y de miel. De Perfumiarz (no de Maese): Fig Base, Pear y Hot Milk Bold Base, Dewfruit TEC (su página enlaza SDS y COA). Del resto (requisitos y composiciones a medias): cedro del Atlas, linalool, alfa-pineno, cade, Allyl Amyl Glycolate, gamma metil ionona, pachulí (2), gálbano, artemisa, Jasmin Floraline 99, Cuir 17500, Meta Cresol 10 %, Oakwood Chip SFE.

**Issue #7 y TGSC (PR #115, en `main`):** falta lo del fabricante de Clearwood, Exaltolide Total, Gálbano, las tres tinturas de Maese y Shangralide; el encargo para Gemini, en `migracion-v3/web/botes-26-oct/encargo-gemini.md`. TGSC se lee desde el navegador del PC.

**Datasets de materiales (V3-116 a V3-120):** tanda 71 (72 familias) aprobada; sigue `term-map-revisar.csv` (61) y la primera tanda de consenso. Plan: `docs-v3/tareas/2026-12-01-datasets.md`.

**La app (en `main` y publicada):** errores, descargas, chips y botones (B6-B9, PR #117); unidades mg ↔ g en toda la app; imprimir la etiqueta de cada frasco al pesarlo; Labels en Materials / Formulas (PR #114); IFRA «con margen» y «justo» (V3-114, PR #112). **Sigue:** C10-C12 (tokens, `:root`, decimales del %) con el assessment de diseño; los conmutadores segmentados y el selector de diluyente (B5); lote 2 del peinado técnico (V3-111).

**Bandeja de mejoras (2026-12-03, PR #126):** `docs-v3/tareas/2026-12-03-mejoras-pendientes.md`: fuerza (dos escalas), familias y abreviaturas, lista maestra de datasets, buscadores, archivar; ocho tareas (A-H) listas para lanzar.

**Diluciones (2026-12-03, PR #125, en `main`):** primero el material y luego el frasco de partida, con el más cercano propuesto; Diluciones usa el buscador del formulador.

**Diluciones: «puro» es el material como lo tienes (2026-12-03, PR #129 y #130):** la lista de partida empieza por tu frasco de fábrica si vino diluido; tanda 79 (tus frascos de fábrica).

**La paleta es lo que tienes, y se comparte (V3-123, tandas 84 y 85, PR #135, 2026-12-05):** fuera provisionales, disolventes y lo archivado; un HTML con buscador para compartir, que se lee también en el iPhone (PR #136: las filas van escritas en el HTML).

**Alérgenos de la UE de un perfume terminado (V3-122, tanda 83, PR #134, 2026-12-04):** las 81 entradas del Anexo III en la tabla `eu_allergens`; `db/to-allergens.ts` calcula lo que hay que declarar.

**Tú, desde el PC (2026-12-03, PR #131):** `node migracion-v3/cargar-pendientes.ts <correo> --nube` carga de una vez las tandas de tu cuenta que faltan (53 a 81, con las nuevas 80 y 81: frascos del 18-19 nov y Narcisse Oxyacetate puro); la 78 ya está en su lista. Probar en la P15 la etiqueta de prueba y la de cada frasco.

**Próxima tanda libre: la 86** (79 a 85, ya en `main`).

**Arranque local, publicar y otros repos:** ver `estado-historico.md` («Arranque local», «A tener en cuenta») y `guia-git-desde-otro-repo.md`. Fusionar en `main` publica (V3-99); las tandas de cuenta y el `sync-config.yaml` de PowerSync, no.
