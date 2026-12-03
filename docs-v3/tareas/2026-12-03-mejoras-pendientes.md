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
