# Seguimiento · dataset de materiales y hoja maestra

*Abierto el 2026-12-10 (hilo «Completar dataset de materiales y master list»). El usuario: «necesito que me
los fusiones … rastrees dentro de este repositorio para que pueda acceder desde la otra cuenta y arreglarlos
paulatinamente para que se complete este dataset de materiales y este master material list».*

**Para qué:** un solo sitio con todo lo que queda de los datasets de materiales y de la hoja maestra, para ir
tachando desde cualquier cuenta. Junta lo que estaba repartido en cuatro hilos del proyecto, en
`2026-12-01-datasets.md`, en la bandeja `2026-12-03-mejoras-pendientes.md` (tareas A a F e I),
en `migracion-v3/maestra/informe.md` y en el informe de PubChem del laboratorio. **Este documento no decide
nada**: lo que dice «decide el usuario» sigue abierto.

**Cómo se usa:** al terminar un punto, se marca `[x]` con la fecha y la PR. Lo que se decida entra en
`decisiones-v3.md` como V3-n, con la frase del usuario. Mirado sobre `main` en `a721869` (2026-12-10).

---

## 1. Dónde está cada cosa

Todo lo que había en la carpeta compartida del proyecto (`datasets-materiales/`) **ya estaba en el repo**,
igual byte a byte salvo los finales de línea. No hace falta la carpeta compartida para seguir.

| Qué | Dónde |
|---|---|
| Informe de datasets (inventario, licencias, consenso, §1 a §10) | `docs-v3/tareas/2026-12-01-datasets.md` |
| Scripts y CSV del consenso de familias (`term_map.py`, `consenso.py`, `familias_app.py`, `transformado.py`, `filtro.py`…) | `migracion-v3/web/datasets/` |
| Tabla de términos → FIG y lo que queda por revisar | `migracion-v3/web/datasets/term-map-propuesta.csv`, `term-map-revisar.csv` |
| Cruce con el laboratorio y categoría química (RDKit) | `migracion-v3/web/datasets/cruce-laboratorio.csv` |
| Tanda 71 (familias por consenso), con su informe | `migracion-v3/tandas/71-familias-consenso/` |
| **Hoja maestra** (script, tablas, vista por material, informe) | `migracion-v3/maestra/` (`maestra.py`, `sources.csv`, `fields.csv`, `subjects.csv`, `matches.csv`, `maestra.csv`, `informe.md`) |
| `claims.csv`, `afirmaciones.csv` y `maestra.sqlite` (no se suben: pesan y llevan textos sin licencia) | Se regeneran con `maestra.py` (la copia de `maestra-materiales/` ya no está en los archivos del proyecto) |
| Prueba de métodos de fuerza y horas | `migracion-v3/web/fuerza/` (`LEEME.md`, `resultados.md`, `metodos.py`) |
| Bandeja de tareas A-J | `docs-v3/tareas/2026-12-03-mejoras-pendientes.md` |
| Decisiones de datasets y familias | `decisiones-v3.md`, V3-116 a V3-120 |
| Revisión de CAS contra PubChem (laboratorio) | perfumeria-lab, `fuentes/investigaciones/2026-12-pubchem/` (`informe.md`, `resultado.csv`, `lectura.md`) |
| Certificados IFRA y SDS de proveedores | app: `docs/proveedores/` (certificados, SDS de PerfumersWorld, `correcciones-cas.csv`), `datos/glosario/topes-proveedor.csv`; laboratorio: `materias-primas/_datos/certificados-ifra/`, `operaciones/compras/certificados/` |

## 2. Lo hecho

- [x] Inventario de datasets y licencias (TGSC, Leffingwell, FIG, Sigma, Arctander, Dravnieks, OlfactionBase,
      PerfuMate, PubChem, OPERA, ClassyFire; Kaggle y Hugging Face descartados). PR #119.
- [x] V3-116: todos los datasets entran, marcados por licencia.
- [x] V3-117: las 10 familias arriba y el FIG debajo.
- [x] V3-118: transformed se recluta por estructura y proceso.
- [x] V3-119: Amber no vota; Musk vota animal.
- [x] V3-120: cómo se resuelven los empates de familia (filtro «lo que es / lo que huele», palabra principal,
      excepciones del usuario: para-cresol → animal, indol → floral, almizcles limpios → floral).
- [x] **Tanda 71 cargada y publicada** (2026-12-02, PR #119): 72 familias de lo común (35 nuevas, 37 cambiadas).
      Con ella quedan resueltos `familias-revisar.csv` (94), `familias-cambios.csv` (72) y
      `transformed-confirmar.csv` (14). *Ojo:* la bandeja del 2026-12-03 (§2) dice que «ninguna tanda las lleva
      todavía»; no es así, la 71 está en `aprobadas.csv`.
- [x] Hoja maestra (tareas A y D): 609 materiales, unas 32 000 afirmaciones de 19 fuentes, con ★ o «en
      disputa». En `main` desde el 2026-12-09 (PR #128). No escribe nada en la app.
- [x] Revisión de CAS del laboratorio contra PubChem (perfumeria-lab PR #20 y #21): 67 `ok`, 11 `nombre-no-cuadra`,
      3 `cas-no-encontrado`, 1 `cas-falta`.
- [x] **La hoja maestra, rehecha para SHRPA** (2026-12-10, rama `claude/project-thread-ot8g4s`, PR a `main`): tras la
      auditoría «Hoja maestra de materiales frente a SHRPA». `maestra.py` da cuatro tablas que recogen y no deciden
      (`sources`, `subjects`, `claims`, `matches`) y un vocabulario en inglés (`fields.csv`); `maestra.csv` es una
      vista con las columnas de siempre. Ver §3.5.
- [x] IBQ contrastada: 65442-31-1 es la 6-sec-butilquinoleína (perfumeria-lab PR #19). Aldehído del laboratorio
      renombrado a hexil cinámico.

## 3. Pendiente, en orden

Cada punto se puede hacer solo. Los marcados **(tú)** necesitan al usuario; los demás los puede preparar una
sesión, pero ninguno escribe en `v3/datos/` sin una tanda aprobada.

### 3.1 Cerrar lo que quedó de las familias

- [x] **(tú) Revisar `term-map-revisar.csv`** *(2026-12-18, PR #157: no se tocó; vale la propuesta, V3-131)* (61 términos y su descriptor del FIG). Opcional: si no se dice
      nada, vale la propuesta. Se corrige en la columna `descriptor_fig_elegido`.
- [x] **(tú) Los almizcles limpios.** *(2026-12-18, PR #157: floral, ya definitivo; el usuario: «Floral, ya definitivo», V3-131)* Se pusieron en floral «de momento, luego ya iteraremos» (V3-120).
      Queda volver sobre ello: si un almizcle limpio es floral, animal o pide otra cosa (por ejemplo, dónde va
      *powdery* en la paleta).
- [x] **Revisar familias raras de la tanda 71:** *(2026-12-18, PR #157: los 7 disolventes, sin familia; el usuario: «Sin familia», tanda 90)* DPG quedó en fruity y DEP en woody, cada uno con un solo voto.
      Son disolventes; *propuesta de la sesión:* que los disolventes no lleven familia. **Decide el usuario.**
- [x] **Los 120 comunes sin familia** *(2026-12-18, PR #157: 27 reciben familia en la tanda 90, de `sin_familia.py`; los otros 93 no tienen ningún dato, ver abajo)* (casi todos naturales sin datos). Ver cuáles tienen ya datos en la hoja
      maestra (familia de la hoja ≠ vacía) y proponerlos en una tanda.
- [x] **Las 8 familias en que la hoja maestra no coincide con la app** *(2026-12-18, PR #157: «Mixto»: tea tree, melisa, opopónaco y ajedrea a la hoja; el resto como la app; tanda 90)* (`maestra/informe.md`, «Disputas»):
      Winter savory, Neroli, Melissa, estragón, angélica, tea tree, opopónaco, ámbar gris en tintura. **(tú)**
- [x] **Abreviaturas, las tuyas en las moléculas** *(2026-12-18, PR #157: tanda 91, 124 códigos tuyos del glosario de la v1 por CAS; 230 de 609 con abreviatura)*
- [x] **Abreviaturas, el resto (379), y un sistema nuevo para todas** *(2026-12-18, PR #158: V3-132, tanda 92; el usuario pidió rehacerlas por el nombre de uso; las 609 comunes con abreviatura del generador `migracion-v3/abreviaturas/abreviaturas.py`, revisado decisión a decisión. Siguen el glosario (4348) y la hoja maestra con el mismo generador, y 6 diluidos que quizá son frascos de otro común)*
- [x] **Abreviaturas del glosario (4347)** *(2026-12-18, PR desde `claude/abreviaturas-glosario`: el mismo generador con `--glosario`, G1-G3; `datos/glosario/origen/abreviaturas-v3.csv`. Siguen la hoja maestra y el control de altas)*
- [ ] **Los 93 comunes sin familia ni datos** (casi todas tinturas de Ferwer y Maese): necesitan una fuente nueva (la ficha de la tienda, TGSC desde el PC). La especie da pista en 14 (`sin-familia-propuesta.csv`, `pista_especie`), que no vota.

### 3.2 Corregir identidades (CAS y nombres)

- [ ] **Ambrettolide:** la app y el laboratorio tienen el CAS 63286-42-0 (el isoambrettolide (E) en PubChem).
      El habitual es 7779-50-2 (o 28645-51-4, que en la app ya es el Scentolide). **(tú)** mirar la etiqueta o la
      SDS; luego, tanda de corrección y volver a cruzar con los datasets.
- [ ] **IBQ:** el nombre sigue diciendo isobutil y el CAS es la sec-butil. **(tú)** pedir la SDS a Maese Lab.
- [ ] **Hexil cinámico:** llevar a la app el id nuevo del laboratorio (`MAT-aldehido-alfa-hexil-cinamico`) y
      **(tú)** decidir el techo IFRA: `ifra-cat4.csv` del laboratorio aún aplica el 7,0 % del amil, aunque el frasco es
      hexil (9,9 %). **(tú)** preguntar a Maese Lab por el CAS 165184-98-5.
- [ ] **(tú) CAS que PubChem no tiene:** Dartanol (28219-61-6), acetato de terpinilo (8007-35-0), acetato de
      guayilo (94333-88-7). Copiarlos otra vez de la SDS; si coinciden, no son errata.
- [ ] **(tú) Bálsamo de Tolú:** sin CAS; tomarlo de la SDS. Y decidir el grupo de Sandalmysore Core.
- [ ] **(tú) SDS de Narcisse Oxyacetate** (sale `nombre-no-cuadra`).
- [ ] **(tú) Fórmula y masa molar de 66-67 moléculas** del laboratorio (columna `propuesta` de `resultado.csv`):
      si entran en las fichas.
- [ ] **95 comunes sin CAS:** casi todos naturales y bases; revisar cuáles deberían tenerlo.
- [ ] Marcar como llevada la entrada del 2026-12-01 «Revisión de los CAS contra PubChem» en
      `../Perfumery/app/entradas.md` cuando lo anterior esté en la app.

### 3.3 Completar la hoja maestra

- [ ] **(tú, desde el navegador) Artículos del RIFM** que existen y no se abrieron: linalol (78-70-6), eugenol
      (97-53-0) y Ambermor (6790-58-5). Y buscar los ~45 sin localizar (lista en `maestra/informe.md`). Solo uso
      personal (Elsevier prohíbe la minería de texto).
- [ ] **(tú, desde el navegador) Fichas de casa que fallaron:** Melonal (Givaudan), Dartanol (dsm-firmenich) y el
      catálogo de Bedoukian.
- [ ] **Datos experimentales de PubChem** (ebullición, densidad, presión de vapor medidas): añadirlos a
      `bajar_pc.py` y correrlo en el PC.
- [ ] **TGSC al día:** la hoja usa el volcado de Pyrfume de 2022; la web da 403 a los scripts. Leer desde el PC.
- [ ] **Comprobar las lecturas web** de casas, Bedoukian y RIFM (pasadas por WebFetch, sin copia guardada).
- [ ] **Mirar la carpeta del PC** (`C:\Users\SERGI\Claude\Projects`) por datasets que no estén en el repo (lo dejó
      pendiente la tarea A).
- [ ] **Fuentes nuevas que propuso el usuario, sin evaluar** (tarea A): distribuidoras (Perfumiarz, ScentFriends:
      fuerza, descripción, uso), ScenTree, Benchmark Formulations, PerfumerHQ, Flavornet, AromaDb, SuperScent /
      OdorDB, y los catálogos de fabricante IFF, **LMR Naturals** (lo primero: horas y fuerza de naturales), Mane y
      Robertet. Por cada una: qué campos da, si copia a TGSC y su licencia. Para buscar mucho, encargo para Gemini.
- [ ] **Scrape de Première Peau** (tarea I): horas, intensidad y evolución de naturales. Desde el PC (403 en la
      nube); marcar `derivada_de: TGSC` lo que coincida.
- [x] **Combinaciones de materiales y acordes** (pairings): ya existían en la app y en el laboratorio
      (`material_relations`); desde el 2026-12-10 la hoja las lee (`combines_with`, `clashes_with`, `substitute_for`).
      Falta el de fuentes nuevas.

### 3.5 La hoja maestra frente a SHRPA (auditoría del 2026-12-10)

El usuario, 2026-12-10: «rehacer maestra.py para que dé la forma propuesta en la sección "La forma propuesta y el
camino hasta SHRPA"». La forma y sus reglas, en `migracion-v3/maestra/informe-fijo.md` («La forma de la hoja»).

- [x] Cuatro tablas: `sources.csv`, `subjects.csv`, `claims.csv` (no se sube) y `matches.csv`. Cada afirmación con
      `claim_id` (hash estable), `value_original` y `value`, `unit`, `basis`, condiciones en columnas
      (`concentration_fraction`, `diluent`, `medium`, `temperature_c`, `estimated`; el uso en `value_min`,
      `value_typical`, `value_max`, en fracción 0-1), `read_on` y `subject_level`.
- [x] `fields.csv`: 86 campos en inglés, con su unidad y su capa de SHRPA. Los de olor y física van como «perfil
      (sin decidir)»: la forma sirve para las opciones A, B y C.
- [x] `maestra.csv` es una vista con las mismas columnas. Frente a la de antes, sin `--pc` en los dos lados, solo
      cambian `fuentes` (las casas, tus tiras y las tiendas), el uso y las horas en texto de las casas (dicen
      «givaudan» en vez de «casas») y una fila (Trisamber: una descripción de TGSC contaba dos veces, una por CAS).
- [x] Naturales: el CAS solo da un **candidato** (914 en `matches.csv`), y también un CAS que está en más de un
      material (7) o el de una ficha distinto del del material (Muscenone Delta). **La vista los cuenta como hoy**
      (el usuario, 2026-12-10, en la tarjeta: «Lo cuenta, como hoy»); al exportar solo valdrán los asignados.
- [x] Una fuente por casa (Givaudan, dsm-firmenich, Symrise, Kao, Bedoukian; Takasago ya lo era), con su `SUP-`.
      Las fichas de Ultravanil, Levistamel, Sandela y Filbertone son de un producto diluido (`subject_level`
      producto, con fracción y diluyente).
- [x] Lo que quedaba fuera, leído (en `claims.csv`, sin cambiar la vista): especie, parte, proceso, quimiotipo,
      INCI, origen, forma, isómeros, síntesis, facetas, tier, difusión, papel, efecto, física y manejo, confianza y
      campos en disputa de la app; relaciones, referencias y composición de la app y del laboratorio; tus lecturas
      en tira (laboratorio y app vía SHRPA); las páginas de tienda de `SHRPA/sources/shops/` (Perfumiarz, Maese Lab,
      Olfatorium suelta y Harrison Joseph, 205 productos; la página del kit de Olfatorium no se lee).
- [x] **Regenerada desde el PC con `--pc` y `--shrpa`** (2026-12-10, commit fff4ccb): dos ejecuciones dan los mismos
      bytes; frente a `main` solo cambian `fuentes`, el nombre de la casa en `uso` y `horas_texto`, y Trisamber.
      Hace falta el `pdftotext` de Poppler (el de Git lee distinto Takasago); las rutas, en `informe-fijo.md`.
- [x] **El origen de lo que copia la app, por la tanda que lo cargó** (punto 8 de la auditoría; el usuario,
      2026-12-10: «adelante dos y luego uno»): columna `batch` en `claims.csv`; la tanda 7 (copia del laboratorio), la
      43 y 44 (PerfuMate) y la 63 (TGSC) votan como su fuente. En `maestra.csv` cambian `uso` (238 filas), la densidad y
      el peso molecular (80 y 71: la copia del laboratorio ya no suma un voto) y algunos textos; ninguna cifra elegida
      cambia de valor; 79 densidades y un peso molecular pasan de ★ a «una fuente» (en las cifras del 2026-12-10, sin `--pc`).
- [ ] **(tú) Dónde vivirán en SHRPA los datos de olor y física** una vez elegidos: opciones A (propiedades del
      material, recomendada en la auditoría), B (un archivo de perfil) o C (solo en la hoja). Sin decidir.
- [ ] **El paso a SHRPA** (trabajo futuro): poner `matches.csv` al día con `data/id-map.csv`, un método de SHRPA que
      lea `claims` y `matches` y elija con una regla escrita, y decidir si `claims.csv` vive en
      `SHRPA/sources/datasets/` (privado).

### 3.4 Del consenso a la app (tandas)

- [ ] **(tú) Método para fuerza, horas y uso.** Sin decidir (el usuario, 2026-12-09: «Fusionar, método por
      decidir»). *Propuesta de la sesión:* que puntúes 20-30 materiales a tu baremo como patrón, y entonces elegir
      entre los métodos de `migracion-v3/web/fuerza/`. Choca con V3-97 y V3-82: hace falta una decisión nueva.
- [ ] **Una sola escala de fuerza** (tarea B), cuando haya método: `fuerza-propuesta.csv` y tanda.
- [ ] **Tanda de horas, fuerza y uso de TGSC** donde falten, con su base.
- [ ] **Tanda de categoría química** (aldehído, éster, fenol…), sacada de la estructura (209 moléculas en la hoja).
- [ ] **Script de la hoja maestra a la app** (tarea E): compara `maestra.csv` con `v3/datos/` y escribe una tanda
      solo con lo que cambia; los choques, a `conflictos.csv`. Primera prueba con diez materiales.
- [ ] **(tú) Las tandas 20 y 21** (sistema de afirmaciones con ★, V3-70): diseñadas en octubre y sin aprobar.
      Hasta que se decida, el consenso entra resuelto, un valor por campo.
- [ ] **Control de altas** (tarea F): script que comprueba CAS, familia, abreviatura, fuerza y fuentes en cada
      tanda y en la Action, y una skill para dar de alta.
- [ ] **Pasar al laboratorio lo que le falte**, con permiso del usuario (desde la app no se escribe allí).

## 4. Decisiones abiertas (resumen)

| Decisión | Dónde se explica |
|---|---|
| Método de fuerza, horas y uso | §3.4; `migracion-v3/web/fuerza/resultados.md` |
| ~~Regla para las abreviaturas que faltan (379)~~ (V3-132, tanda 92) | §3.1 |
| Tandas 20 y 21 (afirmaciones con ★) | §3.4; V3-70 |
| Techo IFRA del hexil cinámico | §3.2 |
| Qué fuentes nuevas buscar primero | §3.3 |
| Dónde viven en SHRPA los datos de olor y física (A, B o C) | §3.5; auditoría «Hoja maestra de materiales frente a SHRPA» |

## 5. Ramas

Al abrir este documento, ninguna rama abierta lleva trabajo de datasets: lo de la #119 y la #128 está en `main`.
Hay unas 57 ramas antiguas con commits fuera de `main` (casi todas de octubre y noviembre, de otros temas) y la
PR #133 abierta (tanda 82, frascos). No se han tocado.
