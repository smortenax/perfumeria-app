# Bandeja de mejoras · materiales, buscadores y archivado

*Abierta el 2026-12-03, hilo «Analizar y dividir mejoras pendientes de la app». Solo análisis: no se ha
tocado código ni datos. El usuario: «son como las cosas que están en bandeja de mejoras … decisiones medio
tomadas que se tendrán que lanzar cuando se tengan hechas». Cada tarea de abajo se lanza sola, en su hilo,
con su rama y su PR; el texto de «Para lanzar» se pega tal cual.*

Lo que se dice aquí de la app está mirado en `main` (f45b3f5, 2026-12-03) salvo donde se cita una PR.

## Lo que se ha encontrado

### 1. Dos escalas de fuerza a la vez
- La app guarda **dos campos**: `strength` (palabras de TGSC: low, medium, high, very high, 4 niveles) e
  `impact` (1 a 10, de PerfuMate). V3-97 (2026-11-06) hizo del impacto la fuerza que se enseña y dejó la
  palabra para lo que no tiene impacto, **sin convertirla a número**.
- En lo común (609 materiales de `v3/datos/materials.csv`): **395 con impacto, 297 con palabra, 278 con
  los dos y 195 sin nada**. Por eso el marco del orbe a veces tiene 10 segmentos y a veces 4
  (`src/ui/orb/fromCatalog.ts`), y el planificador deja fuera lo que solo tiene palabra.
- El impacto sale de **una sola fuente** (PerfuMate), que además copia parte de TGSC. No hay media ponderada
  de nada.

### 2. Familias y «etiqueta identitaria» a medio cerrar
- El trabajo del 2026-12-01 (`docs-v3/tareas/2026-12-01-datasets.md`, §6 a §10) dejó **la propuesta hecha
  pero sin decidir ni cargar**: `familias-cambios.csv` (72 cambios: 35 sin familia que la reciben, 37 que
  cambian), `familias-revisar.csv` (94) y `transformed-confirmar.csv` (14), en `migracion-v3/web/datasets/`.
  Ninguna tanda las lleva todavía. Lo común sigue con **120 sin familia**.
- **Abreviatura** (lo que sale como «LmO»): solo **106 de 609** comunes la tienen; el resto enseña iniciales.
  *Lectura de la sesión:* la «etiqueta identitaria» de la que habla el usuario es familia + abreviatura (el
  icono de color); si es otra cosa, se corrige aquí.
- 95 comunes no tienen CAS (casi todos naturales y bases, que pueden no tenerlo).

### 3. Los datasets no tienen un sitio común
- Están repartidos: Pyrfume (TGSC, Leffingwell, FIG, Sigma, Arctander, Dravnieks), el scrape de PerfuMate
  (`migracion-v3/perfumate/perfumate.sqlite3`), OPERA, la sqlite del laboratorio (`biblioteca/materiales.sqlite`,
  111 materiales) y lo que haya en el PC. El inventario del 2026-12-01 los cruzó, pero no hay una **lista
  maestra**: cada tanda lee una fuente y escribe en `materials.csv`, que solo admite **un valor por campo**.
- El sistema de afirmaciones y ★ (V3-70, tandas 20 y 21) está diseñado pero **no carga nada**.

### 4. Buscadores de materiales distintos
- En `main` hay **dos implementaciones**: la barra del banco (`src/bench/AddBar.tsx` con
  `bench/data/catalog.ts`: icono de familia, una fila por material con chips por fabricante, ✓ del
  fabricante, IFRA, CAS) y `src/ui/MaterialPicker.tsx` con `lib/search.ts` (Add & weigh, New dilution,
  Planner, Strips): **solo nombre y una línea de detalle**. Ya buscaban por los mismos campos desde el
  2026-11-26, pero se dibujan distinto.
- **PR #125 (abierta, 2026-12-03)** junta las dos en un «token»: `lib/catalog/results.ts` + `ui/MaterialResultRow.tsx`,
  la misma lista (`searchEntriesOf`) y la misma fila en todos, sin IFRA fuera del formulador. Cubre el
  grueso del punto. **Lo que no cubre:**
  - **El «Maese» arriba a la derecha del limón** no es un frasco de Maese: es una marca de fila que sale de
    `src/db/maese.ts`, que marca cualquier común cuyas fuentes o notas citen a Maese Lab. El Lemon común
    (LmO) se dio de alta con la ficha de Maese, así que toda la fila lleva «Maese», aunque los chips sean
    «general» y «Olfactorium». Como Maese no es un producto tuyo en el catálogo, no puede salir como chip.
  - **«Los que tengo»:** el formulador tiene el interruptor «All materials / My library»; las diluciones
    usan siempre `inMyBench` (solo lo tuyo), sin interruptor.
  - **Dilución recomendada** en la fila de las diluciones: el campo existe (`recommended_dilution`) pero
    ninguna fila lo enseña.

### 5. Archivar materiales, frascos y etiquetas
- **Tres niveles que no se hablan:**
  - Tu material tiene estado (`in_use`, `running_low`, `depleted`, `archived`; V3-79).
  - Cada frasco se archiva aparte (`archiveBottle`, V3-67).
  - Las etiquetas viven en dos sitios: los batches guardados desde el 2026-11-25 (`src/labels/jobs.ts`)
    son **texto en la memoria del navegador**, sin el id del frasco, y solo se borran por batch entero; los
    de antes se arman a partir de los frascos (`past-batches.ts`) y desaparecen al archivar el frasco.
- Consecuencia: **archivar el material no archiva sus frascos**, y archivar un frasco **no quita su etiqueta**
  de un batch guardado. Tampoco se puede borrar una sola etiqueta. El vínculo etiqueta-frasco que pide el
  usuario **no existe** en lo guardado desde el 25-11.

## Las tareas

Orden: **A → B y C → D → E → F** van en cadena (datos). **G** y **H** son de interfaz y se pueden lanzar en
cualquier momento, a la vez que la cadena; G, después de que se fusione o cierre la #125.

| | Tarea | Depende de | Toca | Decide el usuario |
|---|---|---|---|---|
| A | Inventario de datasets y huecos | — | `migracion-v3/web/datasets/`, PC (lectura) | Qué datasets nuevos buscar |
| B | Una sola escala de fuerza | A | `migracion-v3/`, luego `v3/datos/` | Escala y pesos |
| C | Cerrar familias y abreviaturas | A | `migracion-v3/`, luego `v3/datos/` | Las filas de los CSV |
| D | La lista maestra, fuera de la app | A, B, C | dónde se decida | Formato y sitio |
| E | De la lista maestra a la app | D | `migracion-v3/`, `v3/datos/` | Cada tanda |
| F | Control de altas (agentes) | D, E | `migracion-v3/` y una skill | Las reglas |
| G | Rematar el buscador común | #125 | `v3/src/` | Lo de Maese |
| H | Archivar material, frascos y etiquetas | — | `v3/src/`, esquema | Automático o con pregunta |
| I | Scrape de Première Peau | — | `migracion-v3/web/`, desde el PC | Qué campos entran |
| J | Lo que dejó la #125 en diluciones | #125 | `v3/src/`, tanda de cuenta | Los frascos de fábrica |

### A · Inventario de datasets y huecos
- **Qué:** una tabla de todo dataset que haya (repos, `migracion-v3/`, el laboratorio y la carpeta del PC),
  qué campo da cada uno (fuerza, horas, familia, CAS, peso molecular, presión de vapor, uso, dilución…),
  cuántos de tus materiales cubre y con qué licencia. Debajo, los **huecos por campo** y qué fuente
  nueva los taparía (para buscar mucho, encargo para Gemini, no búsqueda de Claude).
- **Parte de:** `2026-12-01-datasets.md` §2; no repetirlo, completarlo con lo del PC y por campo.
- **Ya buscado (2026-12-03, tres encargos a Gemini, cribados en S-RPA `encargos/hechos/E-20261203-1..3`):**
  umbrales de olor (odt-prediction-ml, Metabolites 2025), sustantividad de 44 naturales, EssOilDB; el uso
  habitual de las moléculas en las fichas de las casas (Takasago, Bedoukian, Givaudan, Symrise, Kao,
  dsm-firmenich) y en el RIFM (percentil 95 en perfume fino). **Para la fuerza y las horas de los naturales
  no hay fuente pública nueva** más allá de Première Peau (tarea I).
- **Fuentes que faltaban: las distribuidoras.** El usuario, 2026-12-03: «las propias distribuidoras si
  ofrecen fuentes para 2 cosas al menos perfumiarz por ejemplo o scentfriends tienen calificadores para fuerza
  descripcion aromatica incluso scentfriends tiene algunas de recomendacion de uso». Entran en el inventario
  como fuentes de tienda (fuerza, descripción, uso recomendado), cada una con su escala para calibrarla en B.
- **Webs que propone el usuario (2026-12-03), por evaluar en el inventario:** «creo que muchas suman
  relevancia». [Benchmark Formulations](https://benchmarkformulations.com/), [ScenTree](https://www.scentree.co/en/sources.html)
  (fichas por material y sus fuentes), [PerfumerHQ](https://perfumerhq.com/), [PubChem](https://pubchem.ncbi.nlm.nih.gov/)
  (ya se usa para identidad), [Flavornet](https://flavornet.vercel.app/), [AromaDb](https://aromadb.cimapbioinfo.in/)
  (ya en la lista de A), SuperScent / OdorDB y [Leffingwell](http://www.leffingwell.com/products.htm) (ya vía Pyrfume;
  mirar si sus productos traen más). Algunas hablan de **combinaciones de materiales y acordes**: es un campo
  nuevo (pairings), que el inventario apunta aparte. Por cada una: qué campos da, si copia a TGSC, licencia.
- **Ir directamente a los fabricantes (usuario, 2026-12-03):** Givaudan Fragrance Index, IFF Compendium
  (sintéticos, y **LMR Naturals** para extractos naturales), dsm-firmenich Perfumery Catalog, Symrise
  Perfumery Ingredients, Mane Compendium y Robertet Raw Materials Catalog. Givaudan, Symrise y dsm-firmenich ya
  salieron en E-20261203-2 (uso y horas de sus moléculas); **nuevos: IFF y LMR Naturals, Mane y Robertet**.
  LMR es lo primero que mirar: si da horas o fuerza de sus naturales, tapa el hueco que ninguna fuente abierta
  tapa. Lo del fabricante sobre su propio producto es evidencia buena (regla de la app); no copia a TGSC.
- **Hecho cuando:** `inventario-datasets.md` con la tabla campo × fuente y la lista de huecos; nada escrito
  en `v3/datos/`.
- **Estado (2026-12-03, hilo «Construir hoja maestra de materiales»):** hecho junto con D, sin
  `inventario-datasets.md` aparte: la tabla campo × fuente y los huecos por campo están en
  `migracion-v3/maestra/informe.md` («Qué fuente da cada campo», «Huecos que quedan»), y cada fuente con su
  licencia tal como la dice, en `migracion-v3/maestra/fuentes.csv`. Comprobadas las fuentes nuevas:
  odt-prediction-ml (MIT) y Metabolites 2025 (CC BY; su repositorio `yuanhonglun/odor_prediction_models`, sin
  LICENSE) comparten en parte la misma compilación; la tabla de los 44 naturales es la **tabla 3** de Zarzo 2013
  (Sensors 13:463, CC BY) y no da horas medidas, sino índices. **Falta:** la carpeta del PC
  (C:\Users\SERGI\Claude\Projects) no se ha mirado; lo que la nube no baja, en «Lo que la nube no puede bajar».
- **Para lanzar:** «Tarea A de docs-v3/tareas/2026-12-03-mejoras-pendientes.md: inventario de datasets y
  huecos. Lee esa tarea y 2026-12-01-datasets.md. Mira también la carpeta del PC
  (C:\Users\SERGI\Claude\Projects). Solo lectura; entrega el inventario y, si faltan fuentes, el encargo para
  Gemini. En español.»

### B · Una sola escala de fuerza
- **Qué:** una fuerza de 1 a 10 por material, media ponderada de las fuentes que la dan (impacto de
  PerfuMate, palabra de TGSC, intensidad de Dravnieks, lo que traiga A), con su base y marcada «estimada»
  cuando venga de una sola fuente o de una palabra.
- **Choca con:** V3-97 («la palabra … sin convertirla a número») y V3-82 (lo de PerfuMate no se corrige).
  Hace falta una **decisión nueva** del usuario: cómo pasa cada palabra a número, el peso de cada fuente y si
  `strength` se queda como dato de origen o desaparece de la interfaz.
- **Hecho cuando:** decisión V3-n escrita; `fuerza-propuesta.csv` con la cifra por material y sus
  fuentes; una tanda sin aprobar. Después, el orbe, la ficha, los filtros y el planificador leen solo la cifra.
- **Método (2026-12-03, en el hilo «Mejoras pendientes de la app tras la hoja maestra»):** el usuario propuso
  tres maneras (fracción directa, peso por confianza en la fuente, peso por precisión de la escala) y quedó
  abierto a otras. *Propuesta de la sesión:* calibrar cada escala con los materiales que comparten fuente
  (no la fracción), dar a cada dato un margen que junte precisión de la escala y confianza en la fuente, media
  ponderada por la inversa del margen al cuadrado, lo copiado vota una vez, y «estimada» si hay una sola fuente
  o las fuentes se separan. El usuario: «vale lanza este metodo como prueba y para empezar de esta manera
  tambien se mira la fiabilidad de fuentes».
- **Prueba hecha (2026-12-03):** `migracion-v3/web/fuerza/` (`LEEME.md`, `resultados.md`,
  `fuerza-prueba.csv`). Solo lectura. «medium» de TGSC = 6 y «high» = 8 de PerfuMate; la escala de 10 no sale
  más fiable que la palabra (±1,2 frente a ±0,8, medido en 95 CAS); PerfuMate copia las horas de TGSC en el
  45 % de los CAS comunes; 453 de 609 comunes tendrían cifra (hoy 395).
- **Banco de métodos (2026-12-03):** el usuario pidió probar varios métodos, también para otras variables,
  guardar todos y repetir la prueba cuando lleguen fuentes nuevas. `migracion-v3/web/fuerza/metodos.py`
  (fuerza y horas), prueba de dejar una fuente fuera. Hoy **no hay ganador claro** (diferencias dentro del
  ruido); en horas no hay tres fuentes independientes. *Propuesta de la sesión:* que el usuario puntúe 20-30
  materiales a su baremo como patrón, y repetir la prueba tras la tarea A.

### C · Cerrar familias y abreviaturas
- **Qué:** pasar por el usuario los tres CSV pendientes (§2), meterlos en una tanda, y proponer abreviatura
  para los 503 comunes sin ella, con la regla de las que ya hay.
- **Hecho cuando:** tanda de familias aprobada y cargada; tanda de abreviaturas propuesta. Ningún común sin
  familia que tenga datos para tenerla.

### D · La lista maestra, fuera de la app
- **Qué:** un solo archivo (o base) con **una fila por material y una columna por atributo**, que junta todos
  los datasets; vacío donde no se sepa, y por cada valor su fuente. Es lo que se va actualizando cuando entra
  un dataset nuevo; la app no la lee directamente.
- *Propuesta de la sesión:* que la lista maestra sean las afirmaciones de V3-70 (una por fuente) más una
  vista generada «una fila por material» con la ★ de cada campo, en SQLite + CSV exportado; y que viva en el
  laboratorio (`biblioteca/`, donde ya está `materiales.sqlite`) o en un repo de datos propio. **Decide el
  usuario** sitio y formato.
- **Hecho cuando:** decisión escrita; el script que la genera, determinista, a partir de los datasets de A;
  la vista para leer en una hoja de cálculo.
- **Estado (2026-12-03, hilo «Construir hoja maestra de materiales»; rama `claude/project-thread-gigaat`, PR a
  `main`):** el usuario fijó sitio y formato: «MI hoja maestra de materiales, fuera de la app … en
  migracion-v3/maestra/» con `fuentes.csv`, `afirmaciones.csv`, `maestra.csv`, `maestra.sqlite` e `informe.md`.
  Hecha: `maestra.py` (determinista, un comando; `bajar.sh` baja los datos crudos en commits fijos y `bajar_pc.py`
  lo que da 403 desde la nube), 609 materiales (los comunes; tus 111 del laboratorio casan todos con uno, por la
  tanda 8), 31 566 afirmaciones de 18 fuentes, cada una con su base, su cita y su `origen` (una copia no suma voto).
  `afirmaciones.csv` y la sqlite no se suben (pesan y llevan textos de TGSC y otros que no se redistribuyen):
  copia en los archivos del proyecto, `maestra-materiales/`. Las lecturas web (Zarzo, Takasago, casas, Bedoukian,
  RIFM) están en `migracion-v3/maestra/lecturas/`; Takasago y Zarzo ya se leen de sus PDF, bajados desde el PC con
  `bajar_pc.py` junto con PubChem y ClassyFire. **Sigue:** los artículos del RIFM y dos fichas de casa, a mano;
  luego, B (escala de fuerza) y E.

### E · De la lista maestra a la app
- **Qué:** un script de `migracion-v3/` que compara la lista maestra con `v3/datos/` y escribe una tanda con
  solo lo que cambia, en el formato de la app (campo a campo, con su cita); los choques, a `conflictos.csv`.
- **Hecho cuando:** una tanda de prueba con diez materiales, aprobada y cargada; el script, con pruebas.

### F · Control de altas (agentes)
- **Qué:** las reglas que todo material cumple antes de entrar (CAS válido y con dígito de control, familia
  de la paleta, abreviatura única, fuerza en la escala de B, cada cifra con fuente, IFRA enlazado o «sin
  datos» dicho), como **un script de comprobación** que corre en cada tanda y en la Action, y una **skill**
  que lo usa para dar de alta: un agente propone, otro revisa contra las reglas, y el usuario aprueba la
  tanda. Los agentes nunca escriben datos definitivos (S-RPA: «los conflictos van a un CSV y decide él»).
- **Hecho cuando:** `validar-altas` con pruebas, en la Action; la skill escrita; una tanda real pasada por ella.

### G · Rematar el buscador común (después de la #125)
- **Qué:**
  1. Quitar la marca «Maese» de fila, o que solo salga cuando haya un producto de Maese que elegir (chip
     propio), no porque la ficha común se escribiera con su hoja. **Decide el usuario** cuál.
  2. El interruptor «Todos / Los que tengo» en las diluciones, con el mismo componente que el formulador.
  3. En las diluciones, la **dilución recomendada** a la derecha, donde el formulador enseña IFRA.
  4. Comprobar que abreviatura, chips por proveedor (general · Olfactorium · …) y CAS salen igual en las
     cinco pantallas, con una prueba que lo vigile.
- **Hecho cuando:** los cuatro, vistos en Chromium y con tu cuenta; tsc, pruebas y build en verde.

### H · Archivar material, frascos y etiquetas
- **Qué:**
  1. Cada etiqueta guardada lleva el **id de su frasco** (hoy solo texto); las antiguas se enlazan por
     material, % y día.
  2. **Borrar una sola etiqueta** a mano (errónea o gastada), sin borrar el batch.
  3. **Archivar el material archiva sus frascos y sus etiquetas.** *Propuesta de la sesión:* automático, con
     un aviso que lo dice y «deshacer»; archivar un frasco archiva su etiqueta. El usuario se inclinó por
     automático («yo creo que se archive la etiqueta automáticamente … tiene sentido»).
  4. Pensar si las etiquetas pasan de la memoria del navegador a la base: hoy no viajan entre el PC y el
     móvil, y el usuario pidió (2026-11-24) que no se mezclaran con los datos de guardado. **Decide el
     usuario.**
- **Hecho cuando:** archivar el material deja sus frascos y etiquetas fuera de las listas, y vuelven al
  desarchivarlo; prueba de los tres niveles.

### I · Scrape de Première Peau
- **Por qué:** el usuario, 2026-12-03: «creo que no se ha hecho un scrapping de la web valdría la pena
  hacerla porque si es verdad que tiene mucha información incluso a veces habla de la evolución del tipo de
  olor de los materiales durante las horas más allá de la intensidad». Es la única fuente nueva de horas e
  intensidad de naturales que encontró Gemini (encargo E-20261203-3).
- **Qué:** bajar las fichas del glosario (`premierepeau.com/pages/glossary-terms/…`) y sacar por material:
  horas en mouillette, intensidad (1-5), tenacidad en palabras, la evolución del olor en el tiempo, CAS y
  tipo. Guardar el texto citado de cada campo, como en el scrape de PerfuMate.
- **Cuidado:** parte de lo que publica parece copiado de TGSC («Persistencia 400 horas al 100,00 %» es la
  fórmula de TGSC; ya se descartó por eso en las altas de Maese de octubre). Marcar `derivada_de: TGSC`
  cuando coincida con TGSC; solo lo propio suma voto, y como fuente de tienda.
- **Dónde corre:** la web da 403 desde la nube; el script corre en el PC (Remote Control) o con el
  navegador, despacio y respetando su `robots.txt`. Uso personal: la web no dice licencia.
- **Hecho cuando:** `migracion-v3/web/premierepeau/` con el script, la tabla y un informe de cuánto es
  propio y cuánto coincide con TGSC; nada en `v3/datos/` sin tanda aprobada.

### J · Lo que dejó la #125 en diluciones
*Añadida el 2026-12-03 por el hilo «Aplicar los arreglos de Diluciones de la bandeja», al fusionar la #125. El
usuario: «si algo queda pendiente dejalo en la propia bandeja de esta repo».*
- **Qué:**
  1. **Probar con tu cuenta** la hoja del 2-dic: las 8 filas que no entraban (Guaiacol 10 %, Cinnamalva
     9,96 %, Tropicalia, Levistamel, C12 MNA…) tienen que entrar con su frasco propuesto, y el desplegable de
     frasco de partida tiene que verse en «Add & weigh». Solo se vio con un catálogo de prueba.
  2. **El nombre que das a un material en el banco** (P56, `bench/prefs.ts`) no llega a los selectores de
     diluciones: vive en la memoria del banco. Para que el buscador sea el mismo del todo, ese nombre tendría
     que salir de ahí (a la base o a lo común).
  3. **El chip «general» punteado** en las diluciones: en el formulador el borde punteado quiere decir «sin
     dato IFRA», y en las diluciones, donde no se enseña IFRA, no dice nada. Quitarlo fuera del formulador.
  4. **Frascos de fábrica sin dar de alta**: heliotropina (25 % DPG) y geosmina (1 % DPG), por la bandeja
     del laboratorio del 3-dic. Va en una tanda de cuenta, que aprueba el usuario.
  5. **El ajenjo del 26-oct** guardado como «Mugwort (Artemisia vulgaris)»: lo lleva el hilo «Corregir
     nombres de artemisas en diluciones»; aquí solo se apunta.
  6. **Marcar como llevada** la entrada del 3-dic en `../Perfumery/app/entradas.md`: está en la rama
     `claude/regla-xlsx-importable` del laboratorio, no en `master`, y se marca cuando llegue allí.
- **Hecho cuando:** 1 visto con tu cuenta; 2 y 3 con prueba; 4 cargada con su tanda.
