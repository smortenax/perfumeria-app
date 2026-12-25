# Decisiones de la v3

*Abierto el 2026-10-07. La autoridad de la v3 es `PLAN_V3.md` (en el repo, `docs-v3/PLAN_V3.md`) con lo que se decide aquí. Cada decisión cita el mensaje del usuario. Lo que propone la sesión va marcado como propuesta.*

---

## V3-1 · Donde chocan, manda el plan v3 sobre la v2 (decidida por el usuario el 2026-10-07)

**Pregunta** (revisión del plan, §5.1, decisión 1): ¿siguen vigentes en la v3 las decisiones de la v2 (D1–D16 y `docs/decisiones.md`)?

**Respuesta literal** (orko kill, 2026-10-07 15:44):

> si todas las decisiones conflictivas mande v3 sobre v2 se ha hecho a drede el crear una estructura de datos, que antes no existia una plataforma el cambio de ejecutable a uso offline pero mediante hosting... se ha decidido por numerosas razone que funciona mejor las nuevas ideas

**Lectura** (la sesión, para que la confirmes):

- **En todo choque entre el plan y una decisión anterior, gana el plan.** Es a propósito: una base de datos que antes no existía, una plataforma web y el paso del ejecutable a una app alojada.
- **Lo que el plan no contradice sigue vigente**, sobre todo lo que el propio plan conserva: lo desconocido nunca vale cero, la aritmética exacta, la jerarquía de autoridad, el historial manda, la dilución no crea material. También las reglas de cómo se migran los datos (scripts deterministas, conflictos que decide el usuario, `validar:v2`), que el plan recoge en su §40.
- ~~**Sin conexión:** la v3 necesita conexión. El «offline completo» queda fuera, como dice el plan (§45).~~ [Corregido el 2026-10-13: era una lectura equivocada. La v3 funciona entera sin conexión (V3-8).]

**Por qué** (del mensaje): se ha decidido por numerosas razones que las ideas nuevas funcionan mejor.

### Qué contesta esto de la revisión

| Decisión de la revisión | Queda |
|---|---|
| 1 · ¿Siguen vigentes las de la v2? | **Manda el plan** (V3-1) |
| 2 · Dónde viven los datos de referencia | **CSV en el repo → scripts → Postgres.** Es lo que dice el plan (§40) |
| 3 · Modelo de materiales | **El del plan: 5 tablas** |
| 4 · Sin conexión | ~~Hace falta conexión~~ **Todo funciona sin conexión** (V3-8) |
| 5 · Quién la usa | Sin decidir. **Default de la sesión:** solo tú, con el registro cerrado, hasta revisar las licencias de los datos. No cierra ninguna puerta |

---

## Cómo queda cada punto de la revisión con V3-1

**Fuera por decisión** (el plan lo excluye o lo resuelve de otro modo):

| Punto | Cómo queda |
|---|---|
| M2 · IFRA por grupo | `regulations` por material, como dice el plan. El script escribe una fila por miembro del estándar desde los archivos de IFRA, así que **nadie copia un techo a mano**. Los miembros de un mismo estándar comparten `group_key` (ver M3) |
| M6 · Productos, lotes, topes, concentración por producto | Sin tabla `products` (§45). Los 89 productos que ya hay entran como **material global propio** (V3-2) |
| M7 · Documentos | Sin tabla: `source` en texto. **D6 se cumple al importar**: el script solo trae cifras de documentos `revisado` |
| M9 · Tipos de cifra | Los del plan. `tipico` → `exact`, `maximo` → `max`, `rango` → `range`. D2 sigue en el motor por la autoridad |
| F2 · Versiones | Solo `parent_id`. La biblioteca agrupa siguiendo la cadena hasta la fórmula raíz; el número de versión sale del orden |
| F3 · Fórmula como material | Material privado con su composición fija (§27). Se expande recursivamente (§24) |
| F4 · Deshacer | El historial no se borra (§12, §13). Deshacer añade el evento contrario: un `remove` de la última adición o un `set_mass` a la masa anterior |
| F5 · Favoritas, última dilución, nombre del frasco | Aplazadas (§46, `material_preferences`). **La barra empieza sin ellas.** Los diluyentes propios son materiales provisionales privados |
| F6 · Enmienda en la fórmula | Sin columna en la fórmula; la enmienda va en la regulación (ver abajo) |
| F7 · Archivos JSON y cuaderno | Sin archivos; las fórmulas viven en la base de datos |
| H1 · Sin conexión | ~~Hace falta conexión~~ **Sale de esta tabla:** todo funciona sin conexión (V3-8) |
| H7 · Retirar Tauri primero | ~~Como dice el plan (paso 1).~~ **Cambiado por V3-21:** la v2 de la raíz no se toca, y la v3 nace sin Tauri en `v3/`. **La app 0.2.1 que tienes instalada sigue funcionando** con sus archivos |

**Huecos que el plan no contradice:** *sustituido el 2026-10-07.* La primera versión los resolvía con columnas sacadas de la v2 (`ref`, `coverage`, `amendment`, `requirement_met`). El usuario pidió partir del plan v3 en su plenitud, y la segunda versión de [`modelo-materiales-v3.md`](modelo-materiales-v3.md) los resuelve con las tablas del plan. Se quedan de aquella tabla:
- `numeric` y `bigint` viajan como texto por la API;
- la fórmula congelada se guarda con 30 decimales;
- los defaults H3–H6, H8, H9 y H11–H13 de la revisión.

---

## V3-2 · Cada producto de la v2 entra como un material global propio (decidida por el usuario el 2026-10-07)

**Pregunta** (tarjeta del hilo): ¿Cómo entran en la v3 los 89 productos de la v2, con sus certificados y topes?

**Respuesta:** el usuario eligió en la tarjeta la opción «Material propio» (2026-10-07 19:22): «Cada producto es un material global aparte, con su certificado y su tope; no se pierde nada.»

**Cómo se aplica:** cada producto es un material global, con el id calculado a partir del suyo de la v2 (`P…`). Su composición es la de su material general, con su autoridad, más la de su certificado. Su tope de fabricante es una regulación `manufacturer` de ese material. Las 10 concentraciones por defecto (D12) no tienen sitio en el plan y se quedan en el CSV.

**Por qué** (de la tarjeta): conserva los certificados ya revisados sin añadir tablas, y pasar a una tabla de productos más adelante es mecánico.

## V3-3 · El glosario de materiales, y va antes que la formulación (decidida por el usuario el 2026-10-07)

**Respuestas literales** (orko kill, 2026-10-07):

> 19:52: «tiene que haber un glosario de materiales, ese glosario sera para cada usuario el computo global no solo de todo el listado de materiales compartidos y que la app registra sino que tambien sera donde ellos pueden agregar las especificaciones de ifra por cada uno de sus materiales, pueden agregar ellos materiales propios y dotarlos de los mismo parametros que los que la app plantea... [...] una opcion para que si el usuario lo prefiere seleccione el los materiales que tiene con un buscador [...] con esta opcion activada el buscador solo da como resultados los materiales que el usuario tiene durante la formulación [...] el usuario puede ajustar el glopsario que viene con la app a su medida(sin modificar el glosario comun) todos los cambios o adecuaciones de los materiales no sustituyen el estandar de la app pero amplian como materiales del usuario»

> 20:54: «el glosario es un paso previo a la formulacion en si, en cuanto al plan lo que supone es que hay que establecer el tratado de datos y todo el glosario de materiales conforme antes de hacer nada de la formulacion, y para la app el glosario en si es solo una visualizacion y la capacidad de que el usuario se personalice los materiales [...] la creacion del banco de datos y de como se haran sigue siendo la prioridad al empezar con la app»

**Lectura:**

- La app tiene un **glosario**: lo común más lo tuyo, con la misma ficha para todo.
- Puedes **crear materiales con los mismos parámetros**, IFRA incluido, y **hacer tu versión de uno común** sin cambiarlo.
- Tienes la lista de **«lo que tengo»**, con el interruptor que limita el buscador del banco a ella.
- **Orden:** primero la base de datos y los datos del glosario, después el glosario en la web, y solo después la formulación (`plan-ejecutivo-v3.md`, bloques A y B).
- El detalle del modelo, **en revisión contigo**, está en [`modelo-materiales-v3.md`](modelo-materiales-v3.md).

**Consecuencias en el esquema** (propuesta de la sesión):

- Tu versión de un común y los nombres por los que se busca: preguntas 7.2 y 7.3 de [`modelo-materiales-v3.md`](modelo-materiales-v3.md). Las tablas de nombres y de perfil de la primera versión **se retiran**: el plan no las tiene.
- `lab_materials` para «lo que tengo». El plan dice «no habrá `user_materials`»; esto es otra cosa, tu selección, y tu mensaje es posterior.
- El interruptor, en tus datos de usuario.
- Sustituye el «sin inventario» de la v2 (P6) sin hacerlo inventario: no hay cantidades.

## V3-4 · Cinco tipos de material (decidida por el usuario el 2026-10-09)

> **Cambiada por V3-12 (2026-10-13):** los tipos son los de tu referencia, más `frozen`, y el disolvente es una marca aparte.

**Pregunta** (tarjeta del hilo, 7.1 de [`modelo-materiales-v3.md`](modelo-materiales-v3.md)): ¿Qué tipos de material tiene la v3?

**Respuesta:** el usuario eligió en la tarjeta la opción «Cinco» (2026-10-09 13:27): «Sustancia, mezcla (natural o base), disolvente, provisional y fórmula congelada: solo los que cambian el cálculo.»

**Cómo se aplica:** `materials.kind` es uno de estos cinco:

| Tipo | Qué hace la app con él |
|---|---|
| `substance` | Sin componentes, es ella misma |
| `mixture` | Sin componentes, su contenido es desconocido |
| `solvent` | No cuenta como materia aromática |
| `provisional` | Todo desconocido |
| `frozen` | Composición fija |

Un natural se reconoce porque tiene especie. De la v2: `sustancia` → `substance`; `natural` y `base` → `mixture`.

**Por qué** (de la tarjeta): el plan no enumera tipos, y estos cinco son los que la app trata distinto.

## V3-5 · Tu versión de un material común es un vínculo (decidida por el usuario el 2026-10-09)

**Pregunta** (tarjeta del hilo, 7.2 de [`modelo-materiales-v3.md`](modelo-materiales-v3.md)): ¿Cómo se hace tu versión de un material común?

**Respuesta:** el usuario eligió en la tarjeta la opción «Vínculo» (2026-10-09 13:28): «Tu material apunta al común y hereda lo suyo; una columna más, y los cambios de IFRA del común te llegan solos.»

**Cómo se aplica:** `materials.based_on_id`. Tu versión hereda la composición, las regulaciones y los datos del común, y añade los tuyos:

- **las cifras**, por autoridad;
- **los límites**, sumados: manda el más estricto.

Un material común solo puede basarse en otro común, y no hay ciclos. Los productos de V3-2 no lo usan: el script les escribe la composición entera.

**Por qué** (de la tarjeta): un límite nuevo de IFRA no puede perderse en una copia vieja.

## V3-6 · El buscador encuentra por varios nombres (decidida por el usuario el 2026-10-13)

**Pregunta** (tarjeta del hilo, 7.3 de [`modelo-materiales-v3.md`](modelo-materiales-v3.md)): ¿Por qué nombres encuentra el buscador un material?

**Respuesta:** el usuario eligió en la tarjeta la opción «Varios nombres» (2026-10-13 11:09): «Además del nombre, cada material lleva sus otros nombres (comercial, sigla, sinónimos); encuentras Hedione o IBQ como hoy.»

**Cómo se aplica:** una columna `materials.aliases`, una lista de texto, sin tabla nueva.

- **Comunes:** los otros nombres salen del glosario de la v1 (que no se toca), unidos a la v2 por `v1-a-v2.csv`.
- **Tuyos:** los pones tú.
- ~~**Fuera al principio:** familias, uso y duración.~~ [Cambiado por V3-14 (2026-10-13): el núcleo de la ficha y la dosis entran desde el principio.]

**Por qué** (de la tarjeta): nadie busca «6-sec-Butylquinoline». Hoy se encuentra por IBQ, y es una sola columna más.

## V3-7 · Una cifra de literatura o consenso nunca da «dentro» (decidida por el usuario el 2026-10-13)

**Pregunta** (tarjeta del hilo, 7.4 de [`modelo-materiales-v3.md`](modelo-materiales-v3.md)): ¿Mantener la regla D2: una cifra de literatura o consenso nunca da «dentro»?

**Respuesta:** el usuario eligió en la tarjeta la opción «Sí» (2026-10-13 11:25): «Una cifra de literatura o consenso da como mucho «acotada». Solo un lote, un certificado o el anexo de IFRA dan «dentro».»

**Cómo se aplica:** la regla D2 de la v2 pasa a la v3 tal cual. La autoridad de cada fila de `material_components` decide el veredicto: con `literature` o `consensus`, como mucho «acotada», y para IFRA se usa el máximo de su fuente. El motor ya la hace, y el esquema no cambia.

**Por qué** (de la tarjeta): sin ella, una cifra de consenso daría un verde que nada prueba.

## V3-8 · La app funciona entera sin conexión, en el navegador (decidida por el usuario el 2026-10-13)

**Pregunta** (tarjeta del hilo): ¿Confirmas que la v3 funciona solo con conexión a internet?

**Respuesta literal** (orko kill, 2026-10-13 12:11):

> el plan era que sea uso de navegador pero todas las funciones sin conexion a internet, la app funciona en local con auto host o algo asi pero todos los cambios se hacen enuna web por lo tanto no hay que encargarse de versiones y launchers o app stores

**Lectura** (la sesión, para que la confirmes):

- La app se usa **en el navegador** y **todas sus funciones van sin red**: el banco, la biblioteca, el glosario, IFRA y tus materiales.
- **Se actualiza sola desde la web**, sin instaladores, versiones que repartir ni tiendas de apps. Es una app web instalable (PWA): la primera vez se descarga del sitio y queda guardada en el navegador, y cuando hay red coge la versión nueva.
- **Cambia el plan escrito.** Su §45 deja fuera «SQLite WASM», «offline completo» y «sincronización local/cloud»; con este mensaje entran. Corrige la lectura de V3-1, que decía que hacía falta conexión.

**Por qué** (del mensaje): no hay que encargarse de versiones, launchers ni tiendas de apps.

**Dónde viven los datos sin red:** lo decide V3-9.

## V3-9 · Una copia en el navegador, sincronizada con Supabase (decidida por el usuario el 2026-10-13)

**Pregunta** (tarjeta del hilo): ¿Dónde guarda la app tus datos para funcionar sin conexión?

**Respuesta:** el usuario eligió en la tarjeta la opción «Copia sincronizada» (2026-10-13 12:29): «Todo vive en el navegador y se sincroniza con Supabase cuando hay red. Sirve en varios equipos, y se añade PowerSync.»

**Cómo se aplica:**

- **La app es una PWA:** se descarga del sitio, queda guardada en el navegador y coge la versión nueva cuando hay red.
- **Los datos viven en una base SQLite dentro del navegador**, que PowerSync sincroniza con Supabase. La app lee y escribe siempre en esa copia; lo que escribes sin red espera en una cola y sube al volver.
- **Supabase sigue siendo el original.** El script escribe ahí lo común, y RLS comprueba todo lo que sube. Lo que baja a cada usuario lo deciden las reglas de sincronización de PowerSync, que repiten las de RLS.
- **Hace falta red la primera vez:** para entrar y para la primera descarga. Después, todo funciona sin ella.
- **Coste:** el plan gratis de PowerSync para empezar. Se desactiva tras una semana sin uso, como el de Supabase, pero la app sigue funcionando con su copia. El de pago empieza en 49 $ al mes. En local, PowerSync corre en Docker junto a Supabase.

**Consecuencias en el esquema** (propuesta de la sesión):

- **Cada tabla que se sincroniza lleva su propio `id` (uuid)**, también `material_components` y `lab_materials`. PowerSync no admite claves compuestas.
- **El esquema se escribe dos veces con Drizzle:** Postgres en el servidor y SQLite en el navegador.
- **Las cifras exactas:** `numeric` llega al navegador como texto, sin pérdida. `bigint` llega como entero, así que en el navegador se declara como texto y una prueba de ida y vuelta lo comprueba.
- **El orden del historial lo da el id de cada evento** (un UUID v7, que lleva la hora del dispositivo), no un `seq` consecutivo. Así dos equipos sin red no chocan. Cambia la `UNIQUE(formula_id, seq)` del §43 del plan.
- **Si editas el mismo material tuyo en dos equipos sin red, gana el último que sube.** El historial de una fórmula no tiene ese problema, porque solo se añade.

**Por qué** (de la tarjeta): mantiene el Supabase del plan, deja abiertos el móvil y el producto, y sin red funciona igual.

**Fuentes:** [precios de PowerSync](https://powersync.com/pricing), [guía de PowerSync con Supabase](https://docs.powersync.com/integrations/supabase/guide), [tipos](https://docs.powersync.com/sync/types), [ids](https://docs.powersync.com/sync/advanced/client-id), [Drizzle en PowerSync](https://docs.powersync.com/client-sdk-references/javascript-web/javascript-orm/drizzle), [pausas de Supabase](https://supabase.com/docs/guides/platform/free-project-pausing). Consultadas el 2026-10-13.

## V3-10 · Bancos de trabajo para agrupar las fórmulas de un perfume (decidida por el usuario el 2026-10-13)

**Respuesta literal** (orko kill, 2026-10-13 14:55):

> dentro de la app creo que deberia haber un espacio global donde estan las formulas pero yambien una especia de carpetas que formen a modo de bancos de trabajo, sobretodo si voy a trabajar en una formula en concreto y hago un acorde para esta misma y lo guardo como corazon para ese perfume estaria bien que este en el mismo banco de trabajo que la formula final del perfume hay algunos matices mas pero creo que los ire añadiendo a futuro

**Lectura** (la sesión, para que la confirmes):

- ~~**La biblioteca es el espacio global:** todas tus fórmulas.~~ [Cambiado por V3-19 (2026-10-13): la biblioteca enseña los bancos y las carpetas generales de los marcadores.]
- **Un banco de trabajo es una carpeta tuya** que agrupa lo de un proyecto: el perfume final, sus versiones y los acordes que haces para él.
- **Un acorde guardado como corazón** (congelado como material, plan §27) se queda en el banco del perfume.
- **Los matices los añadirás más adelante.** Están apuntados en `docs/a-futuro.md`.

**Cómo se aplica** (propuesta de la sesión):

- **Una tabla `workbenches`** (id, dueño, nombre, notas), solo tuya y sincronizada (V3-9). Es una tabla más que las del §34 del plan, y la pides tú.
- **`formulas.workbench_id`**, ~~que puede ir vacío: una fórmula fuera de un banco sigue en la biblioteca~~ obligatorio (V3-19). Una versión nueva (`parent_id`) nace en el banco de su madre.
- **`materials.source_formula_id`** en un material `frozen`: de qué fórmula sale. Así el banco enseña el acorde y en qué fórmula se usa.
- **Pendiente:** las preguntas B.1 y B.2 del [plan ejecutivo](plan-ejecutivo-v3.md).

## V3-11 · Qué se registra de un material, y un buscador sin duplicados (decidida por el usuario el 2026-10-13)

**Respuesta literal** (orko kill, 2026-10-13 14:55), con el archivo [`referencia-materiales-lab.md`](referencia-materiales-lab.md):

> un par de cosas mas sobre v2 que tienen que mejorarse a v3 la busqueda de materiales a veces es confusa porque muchos son duplicados de si mismos paso un plan de que registrar sobre los materiales en lo que seria la database global de v3

**Lectura** (la sesión, para que la confirmes):

- **El buscador de la v3 no enseña el mismo material varias veces.** Medido en la v2: 210 CAS los comparten 906 materiales, y 43 nombres, 120 ([`modelo-materiales-v3.md`](modelo-materiales-v3.md) §9.2).
- **Tu referencia dice qué se registra de cada material** en la base común.
- **Donde choca con lo decidido** (V3-4, V3-6, P37), no se reinterpreta: van las preguntas 7.5 a 7.11 de [`modelo-materiales-v3.md`](modelo-materiales-v3.md), de una en una. El cruce completo está en su §9.1.

## V3-12 · Los tipos de tu referencia, más `frozen`; el disolvente, una marca aparte (decidida por el usuario el 2026-10-13)

**Pregunta** (tarjeta del hilo, 7.5 de [`modelo-materiales-v3.md`](modelo-materiales-v3.md)): ¿Qué tipos tiene un material en la v3?

**Respuesta:** el usuario eligió en la tarjeta la opción «Referencia + frozen (Recomendado)» (2026-10-13 17:05): «molecule, natural, composition, provisional y frozen; el disolvente, una marca sí/no aparte de la función. Cambia V3-4.»

**Cómo se aplica:** `materials.kind` es uno de estos cinco, y sustituye la tabla de V3-4:

| Tipo | Lo define | Qué hace la app con él |
|---|---|---|
| `molecule` | Su química | Sin componentes, es ella misma |
| `natural` | Su origen: especie, parte, método | Sin componentes, su contenido es desconocido |
| `composition` | Su receta: la base de una casa, o una tuya | Sin componentes, su contenido es desconocido |
| `provisional` | Solo un nombre | Todo desconocido |
| `frozen` | Una fórmula tuya congelada (plan §27) | Composición fija |

- **El disolvente es una marca, `materials.solvent` (sí o no)**, aparte del tipo y de la función estética. Lo marcado no cuenta como materia aromática. Así lo hace ya el motor (`solvent?: boolean` en `src/core/model/material.ts`), y un disolvente con estándar de IFRA cuenta como cualquier material (`lookup` en `src/core/ifra.ts`).
- **Las reglas de clasificación de tu referencia (§1) valen:** decide la química, no cómo se vende; un semisintético sacado de un natural es `natural`; la dilución no es un tipo.
- **De la v2:** `sustancia` → `molecule`, `natural` → `natural`, `base` → `composition`.

**Consecuencias** (propuesta de la sesión):

- **Los siete disolventes de la app ya están en la v2 como sustancias** (`datos/v2/materiales.csv`): benzoato de bencilo (M01446), IPM (M02733), DPG (M02736, y M02952 «isomer unspecified»), TEC (M03278), DEP (M03304), alcohol etílico (M03145) y triacetina (M02710). No se crean materiales nuevos: el script marca esas moléculas como disolvente, y la clave `solv:` de las fórmulas apunta a ellas. **Cuál de los dos DPG es el de la app lo decides tú**, en el CSV de duplicados (plan ejecutivo, 4.8).
- El benzoato de bencilo está en el estándar IFRA_STD_009 (`datos/ifra/51/estandar-cas.csv`): pesado como diluyente, cuenta contra su límite, como ya hace el motor.
- La función estética (estructura, modificador, fijador…) es un campo de la ficha: pregunta 7.7.

**Por qué** (la recomendación de la sesión que elegiste): es tu modelo, probado con 111 materiales, y el cálculo no cambia. Separa el natural de la base, que en tu referencia llevan campos distintos.

## V3-13 · El buscador agrupa por categorías; cada ficha concreta lleva su composición y sus límites (decidida por el usuario el 2026-10-13)

**Pregunta** (tarjeta del hilo, 7.6 de [`modelo-materiales-v3.md`](modelo-materiales-v3.md)): ¿Cómo deja de salir diez veces el mismo material en el buscador?

**Respuesta literal** (orko kill, 2026-10-13, escrita en la tarjeta):

> se agrupan de diferentes maneras, sinteticos que tienen diferente laboratorio pueden compartir categoria y luego tener opciones de proveedor  donde se cada proveedor obviamente tendra variaciones en composicion y se podria dar el ccaso que cada uno difiere de las categorias ifra dependiendo de los valores que lleva cada fabricante de acuerdo a su ficha de conformidad, de manera similar a como se hicieron con los diferentes tipos de extracciones naturales: lavanda existe como categoria y se concreta si es aceite absoluto extraccion de co2... cada uno es una ficha diferente pero el buscador no tiene que enseñarlas todas a la vez como materiales diferentes porque no es practico, un matix claro lo que pasa aqui no es que se compacten todos los materiales per se en la ficha sino que aunque cada uno sea basicamente el mismo material tienen matices para lo que al computo de la app respecta, la busqueda es accesible para el usuario pero la app tienen que rigurosamente saber que material esta tratando y los limites del mismo

Y sobre el material general (punto 5 de la lectura), 2026-10-13 17:19:

> y si a lo de  material generico en el sentido que hedione tendra dadas unas categorias generales ya aunquen no  apliques un fabricante concreto

**Lectura** (de la sesión; el usuario la confirmó en la tarjeta con «Sí, así», 2026-10-13 17:18):

1. **Se agrupa, no se fusiona.** Cada material concreto es una ficha propia, con su composición y sus límites: para el cálculo, cada uno tiene sus matices.
2. **El grupo se arma distinto según el material:**
   - **una molécula:** la categoría (Hedione) y debajo las opciones de cada fabricante o proveedor, cada una con su composición y su IFRA según su certificado de conformidad;
   - **un natural:** la categoría (lavanda) y debajo su forma (aceite esencial, absoluto, extracto de CO2…); cada forma puede tener sus proveedores.
3. **El buscador enseña la categoría**, no todas las fichas a la vez; al abrirla eliges la concreta.
4. **La fórmula guarda siempre el material concreto**, nunca la categoría, y el IFRA se calcula con sus cifras y sus límites. Lo deduce la sesión de «la app tienen que rigurosamente saber que material esta tratando».
5. **El material general también es una ficha concreta** (Hedione sin fabricante, aceite de lavanda sin proveedor), con sus límites generales por categoría de IFRA, de los archivos de IFRA. Se usa cuando no aplicas un fabricante concreto. Lo propuso la sesión y el usuario lo confirmó (segunda cita). Sus cifras de composición, si son de literatura, nunca dan «dentro» (V3-7).

**Cómo se aplica** (propuesta de la sesión, confirmada con la lectura):

- **Una tabla común, `material_categories`** (id, nombre, otros nombres), y **`materials.category_id`**. Es una tabla más que las del §34 del plan: la categoría de un natural («lavanda») no es un material que se pese, así que no puede ser una fila de `materials`. Sustituye al `standard_id` que proponía el modelo.
- **El segundo nivel sale de campos del material:** la forma de un natural (`materials.form`, de tu referencia) y el fabricante o la tienda de un producto (columnas `fabricante` y `tienda` de `datos/v2/productos.csv`).
- **Tu versión de un común (V3-5) va en la categoría del común.** Un material tuyo puede ir en una categoría común o en ninguna.
- **El script agrupa por regla:** una molécula, por su CAS; un natural, por especie + parte, o por su CAS si no dice la especie (581 de 1183 naturales no la dicen; [`modelo-materiales-v3.md`](modelo-materiales-v3.md) §9.2). Agrupar no mezcla datos, así que tú revisas la lista después, en `datos/v3/categorias.csv`.
- **Fusionar sí mezcla datos:** solo con tu visto bueno, fila a fila, en `datos/v3/conflictos/duplicados.csv` (V3-11).

**Por qué** (del mensaje): «la busqueda es accesible para el usuario pero la app tienen que rigurosamente saber que material esta tratando y los limites del mismo».

**Encaja con** la entrada del laboratorio del 2026-10-12, que pide separar el aceite, la goma y el absoluto de láudano, cada uno con sus constituyentes: tres fichas de una categoría. La entrada se lleva con las demás de la bandeja.

## V3-14 · El núcleo de la ficha y la dosis entran desde el principio (decidida por el usuario el 2026-10-13)

**Pregunta** (tarjeta del hilo, 7.7 de [`modelo-materiales-v3.md`](modelo-materiales-v3.md)): ¿Entra el núcleo de la ficha desde el principio?

**Respuesta:** el usuario eligió en la tarjeta la opción «Núcleo y dosis (Recomendado)» (2026-10-13 17:29): «Los campos del núcleo en columnas que admiten vacío, con su fuente; la dosis en material_doses, con su base. Relaciones, descriptores, perfumes de referencia y física, después.»

**Cómo se aplica:**

- **El núcleo de tu referencia (§3), en columnas de `materials` que admiten vacío:** familia, facetas, piso, evolución, tenacidad, potencia, umbral, difusión, efecto en la mezcla, función (estructura, modificador, traza, fijador, puente, booster) y dilución recomendada. El disolvente no es una función: es la marca de V3-12.
- **La dosis, en `material_doses`:** una fila por fuente, con mínima, típica y máxima, **siempre con su base** (del concentrado, del producto terminado o «sin declarar»), su autoridad y su fuente.
- **Después, en otra fase:** relaciones, descriptores por fuente, perfumes de referencia y física.
- **Cambia V3-6** en lo que dejaba fuera al principio (familias, uso y duración).

**Consecuencias** (propuesta de la sesión):

- **Los campos propios de cada tipo** de tu referencia (§3) entran también, vacíos si no se saben: casa, código y qué quiere oler (composición); origen de síntesis e isómeros (molécula); la forma (natural) ya entró con V3-13.
- **La fuente y la confianza, como en tu referencia:** `sources`, con etiquetas cortas, y `confidence` (alta, media, baja), por material. Un campo vacío sale «no lo dice».
- **`material_doses` tiene las columnas de `datos/v2/usos.csv`** (magnitud, mínima, típica, máxima, unidad, base, autoridad, documento), que la v2 diseñó así y dejó vacía. [Ajustado por la sesión al escribir el esquema (fase 2, 2026-10-13): sin magnitud ni unidad. En la v2 la tabla guardaba el uso y la duración; en la v3 solo guarda dosis, en fracción, y la duración es la tenacidad (V3-18).]
- **Qué datos llenan el núcleo** lo deciden 7.8 (tus 111 materiales) y 7.11 (tenacidad y familias). Hoy, el glosario de la v1 tiene familia en 3119 de sus 4347 filas, matiz en 2154 y uso mínimo y máximo en 691 (`datos/glosario/materiales.csv`).

**Por qué** (la recomendación de la sesión que elegiste): es lo que pediste registrar, una columna vacía no cuesta nada y la dosis ya tenía diseño. Las otras cuatro tablas se diseñan cuando el glosario funcione.

## V3-15 · Lo del laboratorio entra en tu cuenta, no en lo común (decidida por el usuario el 2026-10-13)

**Pregunta** (tarjeta del hilo, 7.8 de [`modelo-materiales-v3.md`](modelo-materiales-v3.md)): ¿Entran en la base común los 111 materiales del laboratorio?

**Respuesta literal** (orko kill, 2026-10-13, escrita en la tarjeta):

> todo lo de laboratorio puede entrar a la app como si yo fuese usuario para probar las funciones de user, es decir todo lo de lab se trata como si yo estuviera consumiendo la app no se comparte para otros usuarios pero existe para mi base

**Lectura** (de la sesión; el usuario la confirmó en la tarjeta con «Sí, así», 2026-10-13 17:34):

1. **Todo lo del laboratorio entra, como tuyo y no como común:** tus materiales privados (`owner_id` = tú). Nadie más lo ve y lo común no cambia. Sirve para probar las funciones de usuario con datos reales.
2. **Cambia P37:** lo del laboratorio entra en la app, en tu cuenta. **P35 sigue valiendo para lo común:** tus valoraciones no pasan a lo común.

**Cómo se aplica** (propuesta de la sesión, confirmada con la lectura):

- **Un material del laboratorio que ya es un común entra como tu versión de ese común** (V3-5, `based_on_id`): hereda su composición y su IFRA, y añade tu núcleo, tus dosis y tus sinónimos. De los 103 con CAS, 89 casan por CAS con la v2 (medido sobre `materiales.sqlite` y `datos/v2/materiales.csv`). **Cuál es el común lo decides tú** en `datos/v3/conflictos/laboratorio.csv`, porque por CAS un natural casa con varias formas.
- **El que no casa entra como material tuyo nuevo.**
- **Tus frascos (`user_materials`, 110 filas) marcan «lo que tengo».**
- **El IFRA de segunda mano entra como texto «sin verificar», sin número, y no calcula** (regla 7 de tu referencia). El IFRA que calcula es el del común, que sale de los archivos de IFRA.
- **Tu cata y tus ejes** (`user_evaluations`, 107 filas) entran cuando exista la capa del usuario, aplazada (plan §46).
- **Los 222 conflictos pendientes** del laboratorio: pregunta 7.10.
- **El script lee el laboratorio y no escribe en él.** Escribe en tu cuenta (tu `owner_id`), no con la clave de lo común.

**Por qué** (del mensaje): para probar las funciones de usuario; «no se comparte para otros usuarios pero existe para mi base».

## V3-16 · Varios CAS: el principal y una lista de otros, en el material (decidida por el usuario el 2026-10-13)

**Pregunta** (tarjeta del hilo, 7.9 de [`modelo-materiales-v3.md`](modelo-materiales-v3.md)): ¿Cómo se guardan varios CAS de un material?

**Respuesta:** el usuario eligió en la tarjeta la opción «Lista en el material (Recomendado)» (2026-10-13 17:35): «cas, el principal, y other_cas, una lista, como aliases. El buscador y las categorías usan todos.»

**Cómo se aplica:**

- **`materials.cas`**, el principal, el que se enseña, y **`materials.other_cas`**, una lista de texto, sin tabla nueva.
- **El buscador** encuentra el material por cualquiera de ellos, y **la regla de categorías** (V3-13) agrupa por cualquiera.
- **El script** une un natural con su entrada de IFRA por cualquiera de sus CAS. IFRA da dos para 246 de sus 302 naturales (`datos/ifra/51/naturales.csv`, columnas `cas_principal` y `otros_cas`). Los otros CAS de los comunes salen de ahí y de `otros_cas` del glosario de la v1 (38 filas, que se lee y no se toca).

**Por qué** (la recomendación de la sesión que elegiste): es una columna, encaja con cómo da IFRA sus datos y sirve para lo único que se hace con el CAS, buscar y enseñar. IFRA limita por estándar, no por CAS.

## V3-17 · Los datos en disputa no viajan a la app: el dato sale marcado «en disputa» (decidida por el usuario el 2026-10-13)

**Pregunta** (tarjeta del hilo, 7.10 de [`modelo-materiales-v3.md`](modelo-materiales-v3.md)): ¿Viajan a la app los datos en disputa?

**Respuesta:** el usuario eligió en la tarjeta la opción «No, solo la marca (Recomendado)» (2026-10-13 17:37): «El material lleva la lista de campos en disputa y la ficha dice «en disputa»; se resuelven en el laboratorio y el script reimporta.»

**Cómo se aplica:**

- **`materials.disputed_fields`**, una lista con los nombres de los campos que tienen un conflicto pendiente, y **una marca `disputed` en cada fila de `material_doses`** que lo tenga.
- **La ficha dice «en disputa»** junto al valor y no lo da por firme.
- **Los conflictos se resuelven en el laboratorio** (los 222 pendientes de tus materiales; referencia §6) o en los CSV del repo (lo común), y el script vuelve a importar.
- **Se llama «en disputa», no «provisional»**, para no confundirlo con el tipo `provisional` (propuesta de la sesión).

**Por qué** (la recomendación de la sesión que elegiste): los conflictos se resuelven donde se investiga, y la app solo necesita no dar por firme lo que no lo es. Pasar a una tabla `conflicts` más adelante es añadirla: la marca se queda.

## V3-18 · Las familias, las nueve de P48; la tenacidad, aplazada (decidida por el usuario el 2026-10-13)

**Pregunta** (tarjeta del hilo, 7.11 de [`modelo-materiales-v3.md`](modelo-materiales-v3.md)): ¿Qué se hace con la tenacidad y las familias, las dos escalas abiertas de tu referencia (§5)?

**Respuesta:** el usuario eligió en la tarjeta la opción «Familias P48, tenacidad aplazada (Recomendado)» (2026-10-13 17:40): «En lo común, las 9 familias de P48 como lista cerrada (las 3119 de la v1); la tenacidad, texto con su fuente hasta decidir. Tu texto libre del lab, como texto en tu cuenta.»

**Cómo se aplica:**

- **`materials.family` es una de las nueve de P48**, una lista cerrada: Cítrico, Verde, Ozónico, Floral, Frutal, Especiado, Amaderado, Animal y Transformado (`datos/glosario/LEEME.md`), con el color de `datos/fuente/pieza-11-paleta.csv`. En lo común salen del glosario de la v1, que tiene familia en 3119 de sus 4347 filas.
- **La tenacidad, aplazada:** `materials.tenacity` es texto con su fuente («8 h, según TGSC»), nunca un número con el que ordenar, filtrar o calcular, hasta que se decida de dónde sale y si va en horas o por tramos (decisión abierta 1 de tu referencia).

**Consecuencias** (propuesta de la sesión):

- **Tu texto libre del laboratorio** («floral (jazmín)», 84 valores distintos en 108 materiales, `materiales.sqlite`) va en una columna de texto aparte, `family_detail`, en tu cuenta. La familia cerrada de tu versión la hereda del común.
- **El matiz de la v1** (la segunda familia de P48, en 2154 filas) va a `facets`. Se confirma al importar (fase 4, paso 4.7).

**Por qué** (la recomendación de la sesión que elegiste): en la app el vocabulario de familias ya estaba decidido (P48) y aplicado; la tenacidad es una pregunta de investigación del laboratorio, y como texto con su fuente no engaña.

## V3-19 · Cada fórmula vive en un banco; unos marcadores la sacan a carpetas generales (decidida por el usuario el 2026-10-13)

**Pregunta** (tarjeta del hilo, B.1 del [plan ejecutivo](plan-ejecutivo-v3.md)): ¿Una fórmula está en un banco de trabajo o en varios?

**Respuesta literal** (orko kill, 2026-10-13, escrita en la tarjeta):

> no lo tengo claro la idea de los bancos es que haya espacios de trabajo para forrmular un perfume o una idea de manera que todo eso no haga luego ruido en general, yo diria que quizas puede haber una variable extra o un tag para que las formulas sean encontradas entre bancos en casos concretos, por ejemplo si creo un acorde de flores en un banco para una formula este acorde quiero que acabe estando con el resto de acordes accesible para todas las formulas pero no necesariamente quiero que el resto de partes o formulas del workbench actual se compartan entre el resto, si todas las formulas que se crean en la app viven en el mismo sitio es muy caotico, la idea es compartimentalizar, podrian atribuirsele categorias o marcadores de manera que  acaben en una carpeta general: por ejemplo "perfume acabado" como categoria de que algo te salio bien o que es usable y "acorde" como mezcla que se presenta para usarse en otras formulas podrian estar viviendo, aparte de en su workbench en una carpeta que apile todos los archivos guardados con estos marcadores

**Lectura** (de la sesión; el usuario la confirmó en la tarjeta con la opción «Sí, sin «Sueltas»», 2026-10-13 17:53: «Lo mismo, pero toda fórmula tiene que estar en un banco: al crearla se elige o se crea uno.»):

1. **Un banco es un compartimento.** Lo que haces en él (versiones, pruebas, acordes) se queda dentro y no hace ruido fuera. **Una fórmula vive en un solo banco, y toda fórmula está en uno:** al crearla, eliges uno o creas otro.
2. **Unos marcadores sacan una fórmula de su banco sin moverla**: por ejemplo «acorde» y «perfume acabado». La fórmula marcada sigue en su banco y además sale en una carpeta general que reúne todas las que lo llevan («Acordes», «Perfumes acabados»).
3. **Un acorde marcado se usa en las fórmulas de cualquier banco**; uno sin marcar, solo dentro del suyo. Lo deduce la sesión de «accesible para todas las formulas pero no necesariamente [...] el resto de partes».
4. **La biblioteca deja de ser la lista de todo:** enseña los bancos y las carpetas generales. Cambia la lectura de V3-10.

**Cómo se aplica** (propuesta de la sesión, confirmada con la lectura):

- **`formulas.workbench_id`, obligatorio.** Una versión nueva (`parent_id`) nace en el banco de su madre.
- **Los marcadores, en la fórmula.** Si son una lista cerrada o etiquetas libres, y si llevan también el papel dentro del banco (corazón, salida), lo decide B.2.
- **Marcar una fórmula como «acorde» la congela como material** (plan §27), para poder usarla como ingrediente, y ese material sale en el buscador de todos los bancos. Un acorde congelado sin la marca sale solo en el buscador de su banco.
- **Al importar tu biblioteca de la v2**, toda fórmula necesita banco: el script propone uno para cada una (las subcarpetas, si las hay) en `datos/v3/conflictos/bancos.csv`, y lo decides tú.

**Por qué** (del mensaje): «si todas las formulas que se crean en la app viven en el mismo sitio es muy caotico, la idea es compartimentalizar».

## V3-20 · Los marcadores, una lista cerrada; el papel en el banco, una etiqueta libre (decidida por el usuario el 2026-10-13)

**Pregunta** (tarjeta del hilo, B.2 del [plan ejecutivo](plan-ejecutivo-v3.md), replanteada tras V3-19): ¿Cómo son los marcadores y el papel de una fórmula dentro de su banco?

**Respuesta:** el usuario eligió en la tarjeta la opción «Lista cerrada + papel libre (Recomendado)» (2026-10-13 18:10): «Marcadores fijos («acorde», «perfume acabado», se añaden más a petición) con su carpeta general; el papel en el banco («corazón», «salida»), etiqueta libre y opcional.»

**Cómo se aplica:**

- **`formulas.markers`**, una lista de valores fijos: `accord` («acorde») y `finished` («perfume acabado»). Cada uno tiene su carpeta general (V3-19). Un marcador nuevo entra cuando lo pidas, con su decisión.
- **`formulas.role`**, texto libre y opcional («corazón», «salida»): solo describe, y la app no hace nada con él.
- **Toca P45** («acorde o perfume al guardar», abierta en `docs/a-futuro.md`): el marcador lo decide. La galería, el icono y el visualizador por fórmula siguen a futuro.

**Por qué** (la recomendación de la sesión que elegiste): lo que hace actuar a la app («acorde» congela y comparte entre bancos) tiene que ser un valor fijo; el papel aún no tiene vocabulario, y una lista se puede sacar después de las etiquetas que uses.

## V3-21 · La v3 vive en su propia carpeta, sin nada que la ate a la v2 (decidida por el usuario el 2026-10-13)

**Respuestas literales** (orko kill, 2026-10-13), mientras la sesión empezaba la fase 1:

> 18:12: «paralelo a la parte de preguntas, puedes empezar a la migracion de la app creo que es importante empezar a desarrollar ya por pasos la app v3 para ver como va funcionando y si es posible de momento solo son planes»

> 18:16: «trabaja de manera que no haya conflicto con v2 y que v3 solo dependa de v2 en informacion y durante los primeros estados pero todo v3 debe poder existir en esa sola carpeta de v3 sin nada que vincule a v2 o la repo general»

> 18:20, sobre la lectura de la sesión: «v3 tiene que funcionar internamente en esa carpeta, y la documentacion y los materiales se van pasando ahi paulatinamente te diria que la parte de documentacion este un una carpeta de un orden diferente a v3 pero  distinta al resto de la app tambien , de todas maneras para toda la documentacion de v3 quiero que pase a la repo final de manera auditada por ejemplo no quierotodos los pdfs con la normativa ifra quiero que a v3 pase solo la informacion tratada del pdf en el apartado del registro vinculada al material a diferencia del funcionamineto actual que todo lo que esta de referencia se pierde entre los documentos de la app»

**Lectura** (de la sesión; el usuario la confirmó en la tarjeta con «Sí, así», 2026-10-13 18:21):

1. **`v3/` es la app, y funciona sola dentro de esa carpeta:** código, pruebas, migraciones, PowerSync y sus datos de referencia.
2. **La documentación de la v3, en una carpeta propia, `docs-v3/`**, al lado de `v3/` y aparte de `docs/` (la de la v1 y la v2). La documentación y los materiales pasan poco a poco.
3. **A la v3 solo pasa información tratada, y auditada:** la cifra, el límite o el dato, en el registro de su material y con su fuente citada (documento, página y frase). Los documentos de origen (los PDF de IFRA, los certificados) no pasan: se quedan donde están, y la cita dice de dónde sale cada dato.
4. **`v3/` y `docs-v3/` son lo que acabará siendo el repo final.** Nada en ellas apunta al resto.
5. **La v2 no se toca.** La app de la raíz, con Tauri, sigue igual. **La v3 depende de la v2 solo en información, y al principio.**

**Cómo se aplica** (propuesta de la sesión, confirmada con la lectura):

- **El motor se copia a `v3/`** una vez, con el commit de donde sale; desde ahí es de la v3, y solo cambia si una prueba lo pide.
- **La importación se parte en dos.** *Migrar:* scripts en `migracion-v3/`, en la raíz y fuera de `v3/`, leen la v2, la v1 y el laboratorio y escriben lo común, tratado y citado, en `v3/datos/`, por tandas. Cada tanda deja un informe (qué entró, de dónde, de qué commit) y no pasa sin tu visto bueno. Lo tuyo (laboratorio, fórmulas) va directo a tu cuenta. *Cargar:* un script dentro de `v3/` lleva `v3/datos/` a Supabase.
- **Lo que compara con la v2** (las equivalencias de la fase 5, el informe de tu biblioteca) vive en `migracion-v3/`, no en `v3/`.
- **Las rutas `datos/v3/…` de V3-13, V3-15 y V3-19** (conflictos, categorías, fusiones, bancos) pasan a `migracion-v3/…`: son de la migración, no de la app.
- **Cambia el paso 1 del plan** (V3-1, H7: «retirar Tauri primero»): no se retira Tauri del repo; la v3 nace sin él.

**Por qué** (del mensaje): «a diferencia del funcionamineto actual que todo lo que esta de referencia se pierde entre los documentos de la app».

## V3-22 · Supabase y PowerSync en local para desarrollar; el proyecto de la nube, enlazado (decidida por el usuario el 2026-10-13)

**Contexto:** el usuario pasó la dirección de su proyecto de Supabase (orko kill, 2026-10-13, durante la pregunta 7.8: «https://qizruaizjyvwbitpreoq.supabase.co este es el link de supa para que la app pueda empezar a montarse ya desde la v3»). Este PC no tiene Docker ni ninguna distribución de WSL (`wsl --list` y `docker --version`, 2026-10-13), y Supabase y PowerSync locales corren en Docker.

**Pregunta** (tarjeta del hilo): ¿Cómo se monta Supabase para desarrollar la v3?

**Respuesta:** el usuario eligió en la tarjeta la opción «Local + nube enlazada (Recomendado)» (2026-10-13 18:28): «Instalas Docker Desktop; Supabase y PowerSync locales para desarrollar, y tu proyecto de la nube recibe solo migraciones probadas. Mientras, adelanto 1.3 y 1.6.»

**Cómo se aplica:**

- **El usuario instala Docker Desktop para Windows**, que trae su propio WSL 2. **Se sigue trabajando en la carpeta de Windows**: no hace falta clonar el repo dentro de WSL. Cambia el paso 0.3.
- **Se desarrolla contra Supabase y PowerSync locales** (pasos 1.2 y 1.4), donde el esquema se borra y se repite sin riesgo.
- **El proyecto `qizruaizjyvwbitpreoq` se enlaza ya** (`supabase link`), y solo recibe migraciones que han pasado en local.
- **Las credenciales las pone el usuario:** el inicio de sesión en Supabase, la contraseña de la base de datos y las claves, en `v3/.env.local`, fuera de Git. Nunca en el chat.

**Por qué** (la recomendación de la sesión que elegiste): el esquema de la fase 2 se va a rehacer muchas veces, y en local se repite sin tocar el proyecto real.

## V3-23 · Cada ficha toma su propia entrada del anexo de IFRA (decidida por el usuario el 2026-10-13)

**De dónde sale:** la entrada del 2026-10-12 de la bandeja del laboratorio (`../Perfumery/app/entradas.md`): en el acorde `CuirESmarron`, el panel de IFRA da un máximo del 6,38 % por la isoforona al 0,2 % que la app atribuye al láudano (`v2:M03493`, «Labdanum gum»), cuando el frasco del usuario es un absoluto y tres documentos de proveedor de absoluto no la recogen. La entrada pide separar aceite, goma y absoluto, dar de alta el absoluto de Maese Lab y revisar de dónde sale la isoforona.

**Lo que se encontró** (la sesión, en los datos):

- **La isoforona al 0,2 % solo está en la entrada «Cistus oil» del anexo** (IFRA 51, `datos/ifra/51/naturales.csv`). La entrada «Cistus absolute» no la tiene (benzaldehído 0,6 %, alcohol cinámico 0,03 %, eugenol 0,06 %, geraniol 0,01 %).
- **El anexo tiene una entrada propia «Labdanum gum»**, solo con benzaldehído al 0,2 %. Su CAS principal es otro, y la regla D14 de la v2 no la encontró: a M03493 le dio el máximo de las 5 entradas con CAS 8016-26-0 (aceites, absoluto, concreto y oleorresina de cistus y láudano; `datos/v2/composicion.csv`, filas 1008 a 1016). De ahí la isoforona.
- **No es un caso suelto:** de los 228 materiales de la v2 con la composición «máximo de N entradas del anexo», 9 tienen entrada propia por nombre y no la usan (entre ellos el absoluto de clavo, el de lavandín grosso, el de azahar y el neroli).

**Pregunta** (tarjeta del hilo): ¿Cómo asigna la migración la composición del anexo de IFRA a cada ficha?

**Respuesta:** el usuario eligió en la tarjeta la opción «Su propia entrada (Recomendado)» (2026-10-13 20:14): «Cada ficha toma la entrada del anexo con su nombre; solo si no la tiene, el máximo de las de su CAS, diciendo de cuáles. Cambian 9 materiales (la goma de láudano pierde la isoforona).»

**Cómo se aplica:**

- **La migración (fase 4, paso 4.3)** da a cada ficha la entrada del anexo con su nombre. Solo si no la tiene, el máximo de las entradas que comparten su CAS, como la v2, y su fuente dice de qué entradas sale.
- **En la equivalencia (fase 5)** estos 9 materiales salen distintos de la v2 a propósito; la lista y el porqué, con esta decisión.
- **El resto de la entrada ya está decidido:** el aceite, la goma y el absoluto son fichas distintas de una categoría (V3-13); el absoluto de Maese Lab entra en tu cuenta como tu versión del absoluto común, y cuál es lo decides en `laboratorio.csv` (V3-15). Los tres documentos de proveedor que cita la entrada pasan, si se quiere, como fichas de producto con su cita (V3-2, V3-21).

**Quedaba abierta** (decidida en V3-28: como literatura) (propuesta de la sesión, para preguntarla aparte): los 219 materiales sin entrada propia llevan autoridad «anexo-ifra» con cifras de otras formas, y así pueden dar «dentro». Se parecen más a un supuesto (V3-7).

**Por qué** (la recomendación de la sesión que elegiste): es lo que pide V3-13, cada ficha con su composición; el máximo le pone a una goma y a un absoluto la isoforona de un aceite.

## V3-24 · El buscador encuentra también por la especie y por el INCI (decidida por el usuario el 2026-10-13)

**De dónde sale:** la entrada del 2026-10-11 de la bandeja del laboratorio: el cedro chino de Maese Lab (INCI *Cupressus Funebris Wood Oil*, CAS 85085-29-6) no aparecía en la app, y el usuario lo usa como provisional en las fórmulas del perfume para su padre. Pide darlo de alta, mirar si alguna de las claves «chinese» es ya este material y no confundirlo con el cade.

**Lo que se encontró** (la sesión, en los datos):

- **Ya está en la v2:** M01127, «Cedarwood oil, Chinese» (*Cupressus funebris* Endl., aceite esencial), con el CAS 1159574-01-2. El anexo de IFRA lo da con 1159574-01-2 de principal y **85085-29-6 como otro CAS** (`datos/ifra/51/naturales.csv`), y con sus constituyentes (alfa-bisabolol 0,6 %, alfa-cedreno 19,1 %, beta-cedreno 6 %). Tiene tres formas más: rectificado (M01128), terpenos (M01137) y CO2 (M04044). M01260, «Fir needle oil, Chinese», es otra planta.
- **No se encontraba** porque la v2 guarda un solo CAS por material y el buscador no mira ni la especie ni el INCI.

**Pregunta** (tarjeta del hilo): ¿Encuentra también el buscador un material por su especie y por su INCI?

**Respuesta:** el usuario eligió en la tarjeta la opción «Sí, por los dos (Recomendado)» (2026-10-13 20:18): «Además de nombre, otros nombres y CAS: la especie («funebris») y el INCI de la etiqueta («Cupressus Funebris Wood Oil»). Son columnas que ya tiene el material.»

**Cómo se aplica:**

- **El buscador mira** el nombre, los otros nombres (V3-6), todos los CAS (V3-16), la especie y el INCI. Sin columnas nuevas.
- **El resto de la entrada ya está decidido:** el otro CAS entra desde el anexo (V3-16); las cuatro formas, en una categoría (V3-13); tu frasco, en tu cuenta como tu versión del aceite común (V3-15). Mientras tanto, en la v2 sigues con tu provisional.

**Por qué** (la recomendación de la sesión que elegiste): con ella, «funebris» o el INCI de la etiqueta habrían encontrado el cedro chino.

## V3-25 · El estado de IFRA de una ficha es el suyo, con su condición, no el de la peor variante (decidida por el usuario el 2026-10-13)

**De dónde sale:** la entrada del 2026-10-11 de la bandeja del laboratorio: el buscador enseña el cade de Maese Lab («Aceite de cade (enebro)», `v2:P00054`) como **prohibido**, aunque el producto lleva el proceso «rectificado» y la condición del estándar 119. El 119 prohíbe solo el crudo y permite el rectificado con HAP ≤ 1 ppb en el producto terminado. Pide que el buscador y el panel usen la condición del producto y que enseñen la especificación de HAP como aviso.

**Lo que se encontró** (la sesión, en el código y los datos de la v2):

- **La etiqueta del buscador** (`cardOf` en `src/v2/to-ifra.ts`) dice «prohibido» en cuanto un estándar del material prohíbe algo sin tope, sin mirar si es solo una variante ni la condición del material. **El cálculo sí lo distingue:** para el 119 pide acreditar el rectificado.
- **La condición «rectificado» del cade** (M00054, `datos/v2/condiciones.csv`) tiene autoridad **consenso**: el usuario la dedujo de la página de la tienda. Por `CLAUDE.md` («El nombre que pone la tienda no es evidencia») y por §4.4 del modelo, cuenta como **supuesta**.

**Pregunta** (tarjeta del hilo): Si un estándar prohíbe una variante y permite otra con especificación, ¿qué estado de IFRA enseñan la ficha y el buscador?

**Respuesta:** el usuario eligió en la tarjeta la opción «El de la ficha (Recomendado)» (2026-10-13 20:23): «Prohibido» solo para la variante prohibida; el rectificado, «cumplido», «supuesto» o «sin acreditar» según su autoridad, con la especificación de HAP como aviso. La categoría no lleva estado propio.»

**Cómo se aplica:**

- **El estado que enseñan la ficha y el buscador sale de las regulaciones de esa ficha y de su condición**, igual que el cálculo. «Prohibido» solo cuando la ficha es la variante prohibida o la prohibición no tiene condiciones.
- **Un requisito sale según su autoridad** (§4.4 del modelo): «cumplido» es *acreditado* (lote o certificado con su fuente); «supuesto», literatura o consenso; «sin acreditar», *pendiente* (solo el anexo de IFRA).
- **La especificación** (en el 119, los HAP) sale como aviso en la ficha y en el panel.
- **La fila de una categoría no lleva estado propio** (V3-13): lo lleva cada ficha.
- **El cade del usuario saldrá «especificación supuesta»**, no «cumplida», hasta que haya un documento del fabricante que acredite el rectificado (el vacío 46 del laboratorio).

**Por qué** (la recomendación de la sesión que elegiste): es lo que ya hace el cálculo; con V3-13 cada ficha tiene sus límites, y su etiqueta tiene que ser la suya.

## V3-26 · La app enseña con qué commit se cargaron sus datos comunes (decidida por el usuario el 2026-10-13)

**De dónde sale:** la entrada del 2026-10-04 de la bandeja del laboratorio: la v2 dice «Glosario generado el *fecha*», varios commits comparten fecha, y la habilidad `mezclas` del laboratorio, que repite la cuenta de IFRA con los datos de la app, no puede saber con qué datos se compiló la app que está abierta. Pide enseñar también el commit.

**Pregunta** (tarjeta del hilo): ¿Enseña la app con qué commit se cargaron sus datos comunes?

**Respuesta:** el usuario eligió en la tarjeta la opción «Sí, con una fila (Recomendado)» (2026-10-13 20:25): «El script de carga escribe en una tabla común de una fila el commit de v3/datos, la fecha y la tanda; el inicio y la ficha enseñan «Datos: abc1234 · fecha».»

**Cómo se aplica:**

- **Una tabla común de una fila, `data_version`** (commit de `v3/datos/`, fecha y tanda de la migración), que escribe el script de carga y se sincroniza como lo demás (V3-9).
- **El inicio y la ficha enseñan «Datos: `abc1234` · fecha».** Como cada tanda de la migración apunta de qué commit de la v2, la v1 o el laboratorio sale (V3-21), se puede seguir hasta el origen.

**Por qué** (la recomendación de la sesión que elegiste): con la sincronización, lo que hay que saber es con qué datos está tu copia, y la fecha sola no lo dice.

## La bandeja del laboratorio, llevada el 2026-10-13

*Las entradas pendientes de `../Perfumery/app/entradas.md`, y adónde fue cada una. Marcadas allí como llevadas por la sesión, porque el usuario lo pidió («márcalas tú y sigue con la fase 2», 2026-10-13), en el commit `fff8254` del laboratorio.*

| Entrada | Adónde |
|---|---|
| 2026-10-13 · Referencia de materiales para el PLAN_V3 | V3-11 a V3-18 |
| 2026-10-12 · El absoluto de láudano hereda constituyentes de aceite esencial | **V3-23**; el resto, por V3-13 y V3-15 |
| 2026-10-11 · Falta el cedro chino | **V3-24**: ya estaba en la v2 (M01127) con otro CAS; el resto, por V3-13, V3-15 y V3-16 |
| 2026-10-11 · El cade rectificado sale como «prohibido» | **V3-25** |
| 2026-10-07 · Aldambre cruzado con un CAS que no es el suyo | **Sin decisión nueva** (abajo) |
| 2026-10-04 · Que la app enseñe el commit de sus datos | **V3-26** |

**El Aldambre** (lo encontró la sesión): en los datos de la app, 947-05-7 es la oxaciclotridecan-2-ona (M00083 en la v2, `tl:947-05-7` en la v1), y bien; en la app no hay ningún «Aldambre». El cruce equivocado está en `diluciones.py` del laboratorio, que se corrige allí. La biblioteca del laboratorio ya lo tiene con 1725-03-7 (Synarome, molécula), con dos dosis de la web y un conflicto de identidad pendiente (TGSC marca 1725-03-7 «not for fragrance use»; la web avisa de que el ámbar gris de Synarome es otro producto, Ambrarome). Ninguno de los dos CAS tiene estándar de IFRA. En la v3 entra en tu cuenta como material tuyo nuevo, porque 1725-03-7 no está en lo común (V3-15), con sus dosis (V3-14) y la identidad «en disputa» (V3-17).

## V3-27 · Un límite expresado como un constituyente va como componente; tres niveles de precisión (decidida por el usuario el 2026-10-13)

**Pregunta** (tarjeta del hilo, fase 4): ¿Cómo se escribe un límite expresado como un constituyente (el 089: 0,0015 % de 5-MOP en el producto terminado, `datos/ifra/51/estandares.csv`)?

**Lo que hay** (medido en la v2): el 089 tiene un solo miembro, M00042, «Bergamot oil, furocoumarin free» (del cuaderno), y ninguna fila de composición declara su 5-MOP. Los estándares propios de los aceites fototóxicos (086 a 096) tienen 51 miembros, sumados como grupo combinado. La v2 no tiene el 5-MOP como sustancia.

**Respuesta literal** (orko kill, 2026-10-13, escrita en la tarjeta):

> de entrada como componente, luego se buscara un estandar para los principales componentes para que haya una base para todos que no requiera manualmente ajustarlos todos y el ultimo nivel de precision es cuando se da de alta los datos de ifra de algun material en concreto mediante la declaracion, donde entonces si se usa la version del material dada de alta el numero es certero

**Lectura** (de la sesión): tres niveles de precisión, de menos a más:

1. **De entrada, como componente:** el límite del 089 va en un material común «5-MOP», y cada miembro del 089 lo lleva como componente de cantidad desconocida, con la fuente «IFRA STD 089», hasta que un documento dé la cifra. El motor no lo da por «dentro» mientras tanto.
2. **Después, un valor de referencia para los componentes principales:** una base para todos los materiales que no obligue a ajustarlos uno a uno. Queda en `docs/a-futuro.md`.
3. **El más preciso, la declaración de IFRA de un material concreto:** dada de alta en su versión (V3-5, con autoridad de producto o lote), su cifra es la cierta y manda sobre las de los niveles anteriores.

**Cómo se aplica** (propuesta de la sesión):

- **La migración (paso 4.5)** crea el material común «5-MOP» (molécula, el nombre que da IFRA en el 089; sin CAS, porque los archivos de IFRA no lo dan para el 089) con su regulación del 089, y escribe el componente de cantidad desconocida en M00042. Sin columnas nuevas.
- **Lo que pierde:** si un aceite con estándar fototóxico propio (087, 092…) declara un día su 5-MOP, contará por las dos vías, más estricto de lo que pide IFRA y nunca menos. En los datos de la v2 no pasa con ninguno.

**Por qué** (la recomendación de la sesión que elegiste, con tu precisión de los niveles): no toca el esquema y hoy afecta a un material.

## V3-28 · Las cifras del anexo prestadas de otras formas entran como literatura (decidida por el usuario el 2026-10-13)

**Pregunta** (tarjeta del hilo, fase 4; la dejó abierta V3-23): las cifras del anexo que 219 materiales sin entrada propia toman de otras formas con su mismo CAS (regla D14 de la v2; medido sobre `datos/v2/composicion.csv`), ¿con qué autoridad entran?

**Respuesta:** el usuario eligió en la tarjeta la opción «Como literatura (Recomendado)» (2026-10-13 21:34): «Fuente «IFRA 51, anexo: entradas prestadas por CAS (…)»; como mucho «acotado», nunca «dentro» (V3-7). El techo sigue siendo su máximo.»

**Cómo se aplica:**

- **La migración (paso 4.3)** escribe esas filas con autoridad `literature` y la fuente «IFRA 51, anexo: entradas prestadas por CAS (…)», con las entradas de las que salen. Las de un material con entrada propia (V3-23) siguen con autoridad `ifra`.
- **Por V3-7**, dan como mucho «acotado»: para IFRA se cuenta su máximo, en el peor caso.
- **La declaración de IFRA de uno de esos materiales**, dada de alta en su versión, manda sobre ellas (V3-27, nivel 3).
- **En la equivalencia (fase 5)** estos 219 materiales salen distintos de la v2 a propósito.

**Por qué** (la recomendación de la sesión que elegiste): son cifras de otro material, no de este; con autoridad de IFRA darían un verde que nada prueba.

## V3-29 · Los aislados naturales sin documentos llevan «Sin identificar» (decidida por el usuario el 2026-10-14)

**Pregunta** (tarjeta del hilo, tanda 2 de la migración): los 4 aislados naturales cuyo producto no tiene documentos (geraniol, cumarina, eugenol y eucaliptol, del cuaderno; medido en `datos/v2/`), ¿llevan «Sin identificar» o son puros? En la v2 quedan pendientes por D7; en la v3, una molécula sin componentes es ella misma (§3.4).

**Respuesta:** el usuario eligió en la tarjeta la opción «Sin identificar (Recomendado)» (2026-10-13, poco antes de medianoche): «Componente de cantidad desconocida, fuente «aislado natural sin documentos de su producto (D7 de la v2)»: siguen pendientes, como en la v2, hasta que haya un documento.»

**Cómo se aplica:**

- **La migración (tanda 2)** les escribe el componente común «Sin identificar», de cantidad desconocida, con esa fuente. Siguen pendientes hasta que un documento de su producto diga lo que llevan; entonces manda su cifra (V3-27, nivel 3).
- **El mismo componente cierra las listas que no están completas** (§3.5): en la v2, los 5 contenedores con composición que ninguna fuente cubre entera (certificados parciales y listas solo de alérgenos). Los 12 certificados que no declaran ninguna sustancia regulada son de productos de moléculas, y una molécula sin componentes ya es pura.

**Por qué** (la recomendación de la sesión que elegiste): un aislado de una planta puede traer otros constituyentes regulados de ella, y lo desconocido nunca vale cero.

## V3-30 · Una molécula prohibida «como tal» lleva la prohibición y el techo (decidida por el usuario el 2026-10-14)

**Pregunta** (tarjeta del hilo, tanda 3 de la migración): cinco estándares de IFRA 51 (158, 179, 110, 112 y 154) prohíben la sustancia como ingrediente y le ponen techo cuando llega dentro de un natural. Su nota de prohibición dice que la sustancia «as such should not be used as fragrance ingredient» (`datos/ifra/51/estandares.csv`). En la v2 son 9 materiales: la 7-metoxicumarina, el safrol, el isosafrol, el dihidrosafrol, las tres asaronas, el cianuro de bencilo y la isoforona (`datos/v2/grupo-miembros.csv`). Esas moléculas salen en 165 filas de composición de naturales (`v3/datos/material_components.csv`, tanda 2). ¿Cómo entran?

**Respuesta:** el usuario eligió en la tarjeta la opción «Prohibida + techo (Recomendado)» (2026-10-14): «La molécula, y sus productos, lleva la prohibición y además el techo. Usada sola, da «prohibido». Cuando llega dentro de un natural, cuenta contra su techo. Cuesta un cambio pequeño en el adaptador (`v3/src/db/to-ifra.ts`, no en el motor), con su prueba: una prohibición con techo en el mismo estándar no deja «pendiente» al natural que la trae.»

**Cómo se aplica:**

- **La migración (tanda 3)** escribe a esas moléculas y a sus productos una fila `prohibited` para todas las categorías, además de sus techos. Reconoce el caso por la frase de IFRA en la nota de prohibición, no por una lista hecha a mano.
- **El adaptador:**
  - la molécula usada sola da «prohibido»;
  - dentro de un natural, cuenta contra el techo de su estándar, sin dejarlo pendiente;
  - dentro de cualquier otra cosa (una composición o una fórmula congelada que la lleva directamente), sigue pendiente, como antes (propuesta de la sesión: no hay techo para el uso «como tal», y lo desconocido nunca se pinta en verde).
- **La ficha** dice «prohibido» (V3-25).

**Por qué** (la recomendación de la sesión que elegiste): con solo el techo, la isoforona usada directamente daría «dentro» por debajo del 0,0013 % (STD 154, `limite_nota`), y eso contradice el texto de IFRA. Con solo la prohibición, las 165 filas de naturales quedarían pendientes y sin techo.

## V3-31 · Cuando IFRA prohíbe una variante, cada miembro entra por su especie y su proceso (decidida por el usuario el 2026-10-14)

**Pregunta** (tarjeta del hilo, tanda 3 de la migración): cuatro estándares de IFRA 51 prohíben una variante y ponen techo a otra (`datos/ifra/51/estandares.csv`, `nota_prohibicion` y `nota_restriccion`):

- el 097 prohíbe *Tagetes erecta*, y el techo es para *T. patula* y *T. minuta*;
- el 071 prohíbe el bálsamo del Perú crudo, y el techo es para sus extractos y destilados;
- el 078 prohíbe las gomas crudas de estoraque, y solo valen sus extractos y destilados;
- el 083 prohíbe el aceite de verbena, y solo vale el absoluto.

La tanda les ponía el techo a todos sus miembros. ¿Cómo entra cada uno?

**Respuesta:** el usuario eligió en la tarjeta la opción «Por especie y proceso (Recomendado)» (2026-10-14): «La variante prohibida lleva «prohibido» (las 4 de T. erecta). La permitida, su techo (27). Si los datos no dicen cuál es (7), lleva techo y además un requisito pendiente, «no es la variante prohibida», con la frase de IFRA, como el cade (V3-25): nunca «dentro» hasta que un documento lo acredite. La regla de cada estándar va escrita en el script, citando a IFRA, y la ves en el informe.»

**Cómo se aplica:**

- **La migración (tanda 3)** clasifica cada miembro por la especie y el proceso que tiene en la v2 (`datos/v2/materiales.csv`), con una regla por estándar:
  - 097, por la especie: *erecta* es la variante prohibida; *minuta* y *patula*, la permitida.
  - 071 y 078, por el proceso: con proceso (un extracto, un destilado, un absoluto, un aceite, un resinoide), la permitida.
  - 083: el absoluto es la permitida y el aceite, la prohibida.
  - En los cuatro, sin especie o proceso en los datos: no se sabe.
- **La variante prohibida** lleva una fila `prohibited` para todas las categorías, sin techo ni especificación.
- **La permitida** lleva su techo y, si la hay, la especificación del estándar.
- **Lo que no se sabe** lleva además un requisito: «No es la variante prohibida», seguido de la frase de IFRA. Queda pendiente hasta que un documento de su producto lo acredite (V3-25).
- **El informe de la tanda** pone la regla de cada estándar y cada miembro con su clase.

**Por qué** (la recomendación de la sesión que elegiste): con solo techos, *T. erecta* daba «requisito pendiente» en vez de «prohibido», y «Balsam, Peru», sin proceso en los datos, podía dar «dentro» siendo quizá el crudo. Lo desconocido nunca se pinta en verde.

## V3-32 · El IFRA de segunda mano del laboratorio, en un campo de texto (decidida por el usuario el 2026-10-14)

**Pregunta** (tarjeta del hilo, tanda 5 de la migración): ¿dónde se guarda el IFRA de segunda mano de tus materiales del laboratorio? V3-15 dice que entra como texto «sin verificar» que no calcula, y la regla 7 de tu referencia, que va sin número. Son 107 entradas en `ifra_entries` de `materiales.sqlite`, y el esquema no tenía dónde ponerlas.

**Respuesta:** el usuario eligió en la tarjeta la opción «Un campo de texto (Recomendado)» (2026-10-14): «Una columna nueva en el material, `ifra_unverified`, solo con texto: el tipo, el estándar y la condición, sin la cifra («Restricción, STD 068 · sin verificar»). La ficha lo enseña aparte del IFRA que calcula. Cuesta una migración pequeña, que llega a la copia del navegador y a los tipos, con su prueba.»

**Cómo se aplica:**

- **`materials.ifra_unverified`**, texto que admite vacío. Lo llena la tanda 5 en tus materiales. Lo común no lo lleva: su IFRA sale de los archivos de IFRA.
- **No calcula:** el adaptador (`src/db/to-ifra.ts`) no lo lee, y nunca lleva la cifra.
- **La ficha lo enseña aparte**, como «IFRA sin verificar» (fase 6).

**Por qué** (la recomendación de la sesión que elegiste): guarda el aviso del laboratorio sin mezclarlo con las fuentes ni con el IFRA comprobado.

## V3-33 · La composición del laboratorio queda aplazada (decidida por el usuario el 2026-10-14)

**Pregunta** (tarjeta del hilo, tanda 5 de la migración): ¿entra en la tanda 5 la composición de tus materiales del laboratorio? Son 239 filas de 31 materiales, de la web (162) y de TGSC (77), en `material_components` de `materiales.sqlite`. Una fila necesita que su componente sea un material. Solo 74 enlazan con uno: 18 con otro material del laboratorio y 56 por nombre con uno común. Las otras 165 son un nombre sin material.

**Respuesta:** el usuario eligió en la tarjeta la opción «Aplazada (Recomendado)» (2026-10-14): «No entra ahora. Tus versiones heredan la composición del común (anexo de IFRA y documentos). Los 10 materiales nuevos quedan «sin datos»: pendientes, nunca verdes. Lo apunto en a-futuro.md: entra cuando el laboratorio enlace cada componente con su molécula (regla 4 de tu referencia).»

**Cómo se aplica:**

- **La tanda 5 no lleva composición.** Tus versiones heredan la del común (V3-5). Tus materiales nuevos no llevan ninguna: un natural o una composición sin componentes queda «sin datos», y una molécula sin componentes es ella misma (§3.4).
- **En `docs/a-futuro.md`**, con lo que no hay que cerrar: que tus versiones puedan llevar sus propias filas sin tapar las del común, y que una lista a medias se cierre con «Sin identificar».

**Por qué** (la recomendación de la sesión que elegiste): una lista a medias no puede pasar por completa, y cerrarla con «Sin identificar» dejaría pendientes tus versiones aunque el común tenga una composición buena.

## V3-34 · La v3 empieza con materiales de la v3, completos: lo general es común y lo tuyo, tu versión (decidida por el usuario el 2026-10-14)

**De dónde sale:** al ver la app de la v3 con las tandas 1 a 4 cargadas (4344 materiales comunes de la v2).

**Mensaje literal** (orko kill, 2026-10-14):

> creo que hay un problema aqui, si se estan pasando todos los materiales igual que siempre no se esta usando sqlite ni el nuevo registro de los materiales, creo que esto es un error, la idea es que lo que haya en la nueva version ya sea con el material intencionado o dicho deotra manera no sirve de nada migrar materiales sueltos en un glosario como la app v2 a la v3 si hemos cambiado todo el funcionamiento de los materiales, estos materiales no estan linkeados a su tabla con todos sus atributos en su posicion de sqlite ni tienen todo el glosario que se amplio de descripcion de los materiales
> la idea es lo contrario que se usaran ya materiales todos definitivos con los parametros no personales de los mismos como descripcion general, y luego ir ampliando
> por ejemplo en la investigacion de materiales que se hizo:
> C:\Users\SERGI\Claude\Projects\Perfumery\fuentes\investigaciones\2026-10-11-voces-materiales\prompt-chat-laboratorio.md
> todos esos materiales tienen gran parte del glosario de la informacion de la manera en la que viviran en la tabla final del proyecto, es mejor tener unos materiales bien (se empieza arbitrariamente con los que yo tengo que son los que testeare en el laboratorio, la informacion general, la no personal se da de alta como fuente global absoluta de materiales y las partes que se refieren a mi version del material si se ponen en la parte que respecta a la "ampliacion" del material de usuario y finalmente tendria una app v3 con los materiales de categoria v3 no sirven materiales de categoria y tipaje de v2 en la v3, ensucian la app)

**Lectura** (de la sesión, en la tarjeta del hilo):

1. **La v3 empieza solo con materiales «de la v3»**, completos y con el registro de tu referencia (`esquema.sql` del laboratorio): núcleo, descriptores por fuente, relaciones, datos físicos, perfumes de referencia, dosis, fuentes y confianza. Nada del glosario de la v2 tal cual.
2. **Se empieza por los tuyos**, los del laboratorio, que son los que vas a probar en el banco.
3. **De cada uno, lo general entra en lo común** como fuente global. **Lo tuyo** (tu frasco, tu tienda, tu grado, tu cata, tus ejes) entra en tu cuenta como tu versión (V3-5), que la amplía.
4. **Después se amplía lo común** con más materiales, siempre con el registro completo.

**Confirmación y lo que añade** (orko kill, 2026-10-14, en la tarjeta):

> si  es asi creo que hay cosas que no estan en la tabla que falta añadir, que en la categorizacion inicial de los materiales si estaba los materiales tienene que tener en una de las casillas a parte, adicionalmente de la informacion ya buscada lo siguiente: abreviatura del material, siguiendo criterios de v2 pero que seran revisados a futuro y color de visualizacion de la app (dentro de las familias asignadas en la v2 ) desde la v1 el criterio de color en la visualizacion se rompio pero la idea es que en la 3 vuelva a estar disponible, el color y la abreviatura seran categorias futuramente ajustables por el usuario para sus materiales igual que el nombre (para facilitar el entendimiento seran editables desde la opcion de customizacion de materiales de la app)

**Lectura de lo que añade** (propuesta de la sesión, para confirmar en las decisiones que siguen):

- **Cada material lleva, en campos aparte, una abreviatura y un color de visualización**, además de lo investigado.
- **La abreviatura sigue el criterio de la v2**, que se revisará más adelante.
- **El color va dentro de la familia que tiene asignada** (las familias de la v2, P48, con su paleta). Se rompió desde la v1 y en la v3 vuelve.
- **El nombre, el color y la abreviatura los podrás ajustar en tus materiales** desde la personalización de materiales de la app. Es más adelante: hoy no hay que cerrar esa puerta.

**Lo que cambia:**

- **V3-15:** lo general del laboratorio pasa a lo común; lo tuyo sigue en tu cuenta.
- **V3-14:** los descriptores, las relaciones, los datos físicos y los perfumes de referencia entran ya, no después.
- **V3-2 y el plan de la fase 4** (pasos 4.2 a 4.8): los materiales y los productos de la v2 no entran como comunes. **Las tandas 1 a 4**, aprobadas y cargadas, salen de lo común. La lógica de IFRA de la tanda 3 (V3-30, V3-31) sigue sirviendo para los materiales nuevos.
- **V3-13:** las categorías se rehacen sobre los materiales nuevos.
- **La tanda 5** (sin aprobar) no se carga tal cual: se rehace con esta división.

**Lo que abre, de una en una:** dónde viven las sustancias reguladas que el cálculo de IFRA necesita; de dónde sale la composición general de tus materiales (V3-33); si entran las voces; qué es general y qué es tuyo, campo a campo; de dónde salen la abreviatura y el color, y qué tablas nuevas lleva el esquema.

## V3-35 · IFRA es una capa aparte y privada: el material dice qué es y qué lleva, y la app lo lee contra IFRA (decidida por el usuario el 2026-10-14)

**Pregunta** (tarjeta del hilo, la primera que abre V3-34): ¿dónde viven las sustancias reguladas que el cálculo de IFRA necesita y que todavía no son materiales completos de la v3? IFRA 51 tiene 263 estándares que regulan 455 CAS (`datos/ifra/51/estandar-cas.csv`), y su anexo de naturales, 1031 filas (`naturales.csv`). La recomendación de la sesión era una capa de IFRA oculta, en la misma tabla de los materiales.

**Respuesta literal** (orko kill, 2026-10-14, escrita en la tarjeta):

> si la idea es que ifra sea oculta no solo por eso sino porque si se acaba valorando que la parte de ifra sea un add on o una parte de pago de la app la idea es que el usuario no tenga un acceso sencillo de descargar los datos del glosario y hacerse con ellos o algo asi, que no vivan juntos dentro de toda la info de material, tambien sera util porque las variables de ifra para materiales de usuario pueden entrar en conflictos por lo tanto tiene que haber una separacion donde el material dice algo que la app lee como ifra y entonces computa el porcentaje exacto pero que no este viviendo en el mismo cuadro del propio material de la app de manera que esta informacion sea mas privada de alguna manera...

**Lectura** (de la sesión; el usuario la confirmó en la tarjeta con «Sí, así», 2026-10-14):

1. **IFRA es una capa separada, no parte de la ficha.** Los estándares, los límites, las sustancias reguladas y lo que IFRA dice que trae cada natural viven en sus propias tablas, sacadas solo de los archivos de IFRA.
2. **El material solo dice qué es y qué lleva:** su CAS, su identidad y su composición. La app lo lee contra la capa de IFRA y calcula el porcentaje exacto. La ficha no guarda límites.
3. **La capa es privada.** No sale en el glosario ni en el buscador, y no se descarga junto a los datos de los materiales.
4. **Por qué:** IFRA puede acabar siendo un complemento de pago; y tus datos de un material (el certificado de tu fabricante, tu versión) pueden chocar con los de IFRA, y la separación deja que la app los resuelva sin mezclarlos.
5. **El límite que no se cierra hoy:** la app funciona sin conexión (V3-8), y para calcular sin red los datos de IFRA tienen que estar en el equipo. En su propio canal se pueden dar solo a quien tenga el complemento. Protegerlos del todo exigiría calcular en el servidor, con conexión. Eso se decide más adelante.

**Cómo se aplica** (propuesta de la sesión, que se concreta en el esquema):

- **Los límites salen del material.** Hoy cuelgan de él (`regulations.material_id`) y bajan con lo común. Pasan a la capa de IFRA, enlazados por CAS y por estándar, con la lógica de V3-27, V3-30 y V3-31 dentro de la capa.
- **Lo que trae cada natural según IFRA** (el anexo) también es de la capa. La composición de la ficha (documentos, certificados) es del material.
- **Los límites del fabricante y de tu versión** (topes de un producto, tu certificado) son datos del material, no de IFRA. La app los suma con los de IFRA y manda el más estricto (§6.3 del modelo).
- **La capa baja por su propio canal** de sincronización, aparte de lo común, para poder darla solo a quien tenga el complemento.

**Por qué** (del mensaje): «que no vivan juntos dentro de toda la info de material» y «que esta informacion sea mas privada de alguna manera».

## V3-36 · Lo común y lo tuyo, como en tu biblioteca, y todo desde ya (decidida por el usuario el 2026-10-14)

**Pregunta** (tarjeta del hilo, abierta por V3-34): ¿qué va a lo común y qué a tu versión? La biblioteca del laboratorio ya separa una capa estándar (global, `owner_id` vacío, donde están tus 111 materiales) de una capa de usuario (las tablas `user_*`) (`../Perfumery/biblioteca/esquema.sql`).

**Respuesta:** el usuario eligió en la tarjeta la opción «La de tu biblioteca, toda ya (Recomendado)» (2026-10-14): «Lo estándar de esquema.sql va a lo común y las tablas user_* a tu versión, todo desde ahora: también tu cata, tus ejes y tus diluciones. Cuesta las tablas nuevas en el esquema de la v3 (descriptores, relaciones, referencias, física, cata, ejes y diluciones), cada una con su prueba.»

**Cómo se aplica:**

- **A lo común:**
  - el material: su identidad, su núcleo y los campos de su tipo;
  - los sinónimos (1049) y los datos físicos (108);
  - los descriptores por fuente (1173) y las relaciones (1156);
  - los perfumes de referencia (91) y las dosis por fuente (483);
  - los conflictos pendientes, como «en disputa» (V3-17).

  Las cifras, de `materiales.sqlite`.
- **A tu versión:** tu frasco (`user_materials`: tienda, producto, grado, casa declarada), tus diluciones preparadas (`user_bottles`), tu cata (`user_evaluations`), tus ejes (`user_material_axes`) y «lo que tengo».
- **Cambia V3-14** (los descriptores, las relaciones, la física y las referencias ya no esperan) **y el plan §46** (la capa del usuario entra con tus datos).
- **Aparte:** la composición del laboratorio (V3-33) y el IFRA de segunda mano. Este último no entra en la capa de IFRA, que sale solo de los archivos de IFRA (V3-35).
- **La correspondencia de cada material tuyo con la v2** (`migracion-v3/respuestas/laboratorio.csv`) se sigue usando. De ella salen la familia cerrada (P48), la abreviatura, el CAS que enlaza con IFRA y la composición de los documentos.

**Por qué** (la recomendación de la sesión que elegiste): es la división que el laboratorio ya probó con tus 111 materiales, y V3-34 pide que lo general sea la fuente global y lo tuyo, tu ampliación.

## V3-37 · La abreviatura de cada material es la tuya del glosario (decidida por el usuario el 2026-10-14)

**Pregunta** (tarjeta del hilo; la abre V3-34, «abreviatura del material, siguiendo criterios de v2»): ¿de dónde sale la abreviatura de cada material de la v3? La v1 la tiene en `codigo` (`datos/glosario/materiales.csv`), única en todo el glosario: tuya en las 3119 filas del FIG y generada con tu estilo, como provisional, en 1206. El icono enseñaba la sigla comercial si la hay y, si no, la abreviatura (P39).

**Respuesta:** el usuario eligió en la tarjeta la opción «Tu abreviatura del glosario (Recomendado)» (2026-10-14): «La de la v1 (`codigo`) de su pareja en la v2: «LnO» para el aceite de lavanda. Se apunta si es tuya o generada (provisional). Si un material nuevo no tiene pareja, se genera con el mismo estilo y queda provisional. La sigla comercial (IBQ, HCA) va a otros nombres, y el icono la sigue prefiriendo (P39), algo que se ve en la fase 6.»

**Cómo se aplica:**

- **`materials.abbreviation`**, con su origen: la tuya del glosario, o generada (provisional).
- **Sale de la pareja de cada material en la v2** (`migracion-v3/respuestas/laboratorio.csv` y `datos/v2/v1-a-v2.csv`).
- **Un material sin pareja** lleva una generada con el mismo estilo, única y provisional.
- **La sigla comercial** va a los otros nombres. **El icono** prefiere la sigla comercial (P39) y termina con la letra del tipo de natural (P40); eso se ve en la fase 6.
- **Más adelante podrás cambiarla en tus materiales** (V3-34). El criterio se revisará.

**Por qué** (la recomendación de la sesión que elegiste): es tu abreviatura, la que ya usabas, y no se pierde cuando hay sigla comercial.

## V3-38 · El color de un material es el de su familia, y se puede fijar (decidida por el usuario el 2026-10-14)

**Pregunta** (tarjeta del hilo; la abre V3-34, «color de visualizacion de la app (dentro de las familias asignadas en la v2)»): ¿cómo se guarda el color de visualización de cada material? La paleta de P48 da a cada familia un color claro y uno oscuro, uno por tema (`datos/fuente/pieza-11-paleta.csv`).

**Respuesta:** el usuario eligió en la tarjeta la opción «El de su familia, ajustable (Recomendado)» (2026-10-14): «Cada material común lleva su familia cerrada (P48), la de su pareja en la v1, y su color sale de la paleta de esa familia, en claro u oscuro según el tema. Hay un campo `color` aparte que solo se llena cuando alguien lo fija, como tú al personalizar tus materiales. Si un día cambia la paleta, cambian todos los que no fijaste.»

**Cómo se aplica:**

- **`materials.family`**, la familia cerrada de P48, de la pareja de cada material en la v1. Tu texto libre sigue en `family_detail` (V3-18).
- **La paleta viaja con la app**, en claro y oscuro, como dato de la v3. Su origen es `pieza-11-paleta.csv`.
- **`materials.color`** queda vacío salvo cuando alguien lo fija. Lo fijarás tú en tus materiales, desde la personalización (V3-34), y entonces manda sobre el de la familia.
- **Un material sin familia** no lleva color propio: se ve en neutro, nunca con un color inventado.

**Por qué** (la recomendación de la sesión que elegiste): un color por tema sale de la paleta sin convertir nada, y un cambio de paleta llega a todos los que no fijaste.

- **Cambiado por V3-76 (2026-10-24):** las familias cerradas son diez; la paleta gana Gourmand.

## V3-39 · Lo que declara el certificado de tu producto va a tu versión (decidida por el usuario el 2026-10-14)

**Pregunta** (tarjeta del hilo; la abre V3-34): ¿dónde va lo que declara el certificado de tu producto? Solo 9 de tus materiales tienen composición sacada de un documento de su propio producto: 62 filas, todas de certificados IFRA del fabricante (`datos/v2/composicion.csv`, autoridad «producto»). La pregunta incluye los topes del fabricante. El resto de la composición de sus parejas viene del anexo de IFRA, que es de la capa de IFRA (V3-35).

**Respuesta:** el usuario eligió en la tarjeta la opción «A tu versión (Recomendado)» (2026-10-14): «Es el documento de tu frasco: entra en tu versión, con autoridad de producto, y para tu frasco manda sobre lo que dice el anexo (V3-5, §6.3). Otro usuario con el mismo producto no lo vería hasta que haya un catálogo común de productos, que apunto en a-futuro.md.»

**Cómo se aplica:**

- **La composición de esos certificados** entra en tu versión de cada material, con autoridad `product` y la cita del documento.
- **Los topes del fabricante** de tus productos también entran en tu versión. Son datos del material, no de IFRA (V3-35). La app los suma con IFRA y manda el más estricto.
- **Para tu frasco, el certificado manda** sobre lo que dice el anexo de IFRA de ese natural (V3-5, §6.3).
- **Un catálogo común de productos**, que serviría a cualquiera con el mismo frasco, queda en `docs/a-futuro.md`.

**Por qué** (la recomendación de la sesión que elegiste): el certificado es de tu frasco, y V3-34 saca los productos de lo común.

## V3-40 · Las voces entran por la biblioteca del laboratorio, cuando estén en ella (decidida por el usuario el 2026-10-14)

**Pregunta** (tarjeta del hilo; la abre V3-34): ¿entran ahora las voces en los materiales de la v3? Son 107 JSON con lo que dice la gente que formula (`../Perfumery/fuentes/investigaciones/2026-10-11-voces-materiales/voces/`). Su propio prompt (`prompt-chat-laboratorio.md`) dice que aún no están en la biblioteca y que cómo entran como tercera fuente es una decisión pendiente del usuario en el laboratorio.

**Respuesta:** el usuario eligió en la tarjeta la opción «Por la biblioteca, después (Recomendado)» (2026-10-14): «La v3 lee la biblioteca del laboratorio. Las voces entran cuando el laboratorio decida cómo van en ella (su decisión pendiente «c») y las meta; entonces la v3 las toma como cualquier otra fuente. Así no hay dos caminos para el mismo dato. Lo apunto en a-futuro.md.»

**Cómo se aplica:** la migración no lee los JSON de las voces. Cuando estén en `materiales.sqlite`, entran como el resto de su fuente. Queda en `docs/a-futuro.md`.

**Por qué** (la recomendación de la sesión que elegiste): un solo camino para cada dato, y la decisión de cómo se guardan las voces es del laboratorio.

## V3-41 · La información de un material vive en su registro: un atributo por columna y una tabla por lista con fuente (decidida por el usuario el 2026-10-14)

**Mensajes literales** (orko kill, 2026-10-14):

> la parte de la biblioteca hay que separarla, hay unaparte que es la general descripcion del material esa puede entrar directamente dentro de los parametros del material en sqlite como en su "informacion general" que eso este dentro o fuera del banco de formulacion, si no es un costo muy grande diria que se queda porque muchso parametros de la formulacion en la parte de graficos beben directamente de estos datos de los materiales, es decir la informacion de un material completa, menos ifra debe vvir en el registro del material en un tablero de informacion ordenada en sqlite, no se exactemetne a nivle de procesado de datos cual es la manera correcta, si hay dudas consulta internet antes de deducir la manera pero la idea es que todos los materiales tengan una serie de "atributos" viviendo en ellos que conformen la descripcion de estos, cuando veas el banco de materiales estos atributos se repartiran de manera legible en la ficha, cuando uses el banco el banco usara el material;color para el color o el material;longevidad para la tabla de duracion de material...

> la idea es que dejen de existir 4000 jsons y todo este tratado de una manera de programacion correcta,

**Lo que se consultó** (la sesión, en la web, como pide el mensaje): la recomendación común es un diseño mixto.

- **Columnas con nombre y tipo** para los atributos que todas las fichas comparten y que se filtran, ordenan o dibujan.
- **Tablas aparte** para lo que tiene varias filas por material.
- **Nada de pares atributo-valor:** son lentos de consultar y no comprueban tipos.
- **JSON solo para lo raro que no se consulta.** En PowerSync un JSON llega como texto y se descompone en cada lectura.

Las fuentes: codefinity y openskillindex (atributo-valor), stanza.dev y leapcell (diseño mixto en Postgres), y la documentación de PowerSync (JSON y tablas sin procesar).

**Lectura** (de la sesión; el usuario la confirmó en la tarjeta con «Sí, así», 2026-10-14):

1. **Toda la información de un material, menos IFRA (V3-35), vive en su registro**, en la base de datos y en la copia SQLite de tu equipo. El banco la tiene sin conexión y la lee directamente: `material.color`, `material.tenacity`.
2. **La ficha es un tablero ordenado por bloques**, los de tu `esquema.sql`, con un atributo con nombre por columna:
   - identidad;
   - olor: familia y color, facetas, tu texto de familia;
   - comportamiento: piso, evolución, tenacidad, potencia, umbral, difusión, efecto;
   - uso;
   - seguridad;
   - física: estado, densidad, presión de vapor, solubilidad, fórmula, peso molecular…;
   - fuentes, confianza y «en disputa».
3. **Lo que tiene varias filas por material, cada fila con su fuente**, va en su tabla: sinónimos, descriptores, relaciones, perfumes de referencia y dosis.
4. **No hay un archivo ni un JSON por material, ni pares atributo-valor.** La migración lee las fuentes una sola vez y escribe filas; desde ahí, la fuente de la app es la base. Los CSV de `v3/datos/` son solo el paquete de carga de lo común, para que quede en Git qué entró y con qué cita. Los archivos de investigación del laboratorio siguen siendo del laboratorio.

**Cómo se aplica:** en el paso 4.2 del plan (el esquema nuevo). Con la ficha en columnas, el banco y sus gráficos leen los atributos del material sin pasar por otra capa.

## V3-42 · La tenacidad, en horas, con su escala y su fuente; la evolución, en cinco tramos (decidida por el usuario el 2026-10-14)

**Pregunta** (tarjeta del hilo, paso 4.2): ¿cómo se guarda la tenacidad, la longevidad que usará el banco para su tabla de duración? El laboratorio la tiene en horas en tira, con el material puro, escala TGSC (`tenacity_h` de `materiales.sqlite`): 94 de los 111 materiales, entre 2 y 600 h, y 29 con un conflicto pendiente. La evolución, 5 tramos con intensidad de 0 a 3, todavía no tiene ningún dato. V3-18 la dejó como texto hasta decidir de dónde sale y si va en horas o por tramos.

**Respuesta:** el usuario eligió en la tarjeta la opción «Horas, con escala y fuente (Recomendado)» (2026-10-14): «Un número en horas en tira, material puro y escala TGSC, con su fuente al lado. Lo tienen 94 materiales; los 29 en disputa salen «en disputa». El banco lo dibuja como orientación, nunca como medida exacta. La evolución tendrá sus 5 tramos de 0 a 3 como cinco números, vacíos hasta que se investiguen. Cambia V3-18.»

**Cómo se aplica:**

- **`materials.tenacity_hours`**, número de horas en tira, material puro, escala TGSC, con **`tenacity_source`** al lado. La base solo admite un número mayor que cero, o vacío.
- **Los que están en disputa** llevan `tenacity_hours` en `disputed_fields` (V3-17) y la ficha lo dice.
- **El banco lo dibuja como orientación**, con su escala, nunca como medida exacta.
- **La evolución, cinco columnas** de 0 a 3, una por tramo: 0–15 min, 15 min–2 h, 2–8 h, 8–24 h y más de 24 h. Quedan vacías hasta que se investigue.
- **Cambia V3-18:** la tenacidad deja de ser solo texto. La familia sigue como estaba.

**Por qué** (la recomendación de la sesión que elegiste): es la cifra que el laboratorio ya tiene, con una escala conocida, y el banco la necesita para dibujar.

## V3-43 · Lo que habla de tu material concreto va a tu versión, aunque esté en un texto general (decidida por el usuario el 2026-10-14)

**Pregunta** (tarjeta del hilo, tanda 7): ¿qué se hace con el texto de los campos generales que menciona tu tienda o tu frasco? Son 32 notas, 10 campos de isómeros, y la manipulación, la dilución recomendada y la procedencia de 5 aceites (`migracion-v3/tandas/7-materiales/informe.md`). Dicen cosas como «Olfatorium», «el kit» o «se compró».

**Respuesta literal** (orko kill, 2026-10-14, escrita en la tarjeta):

> esa informacion tiene que pertenecer a la parte de ficha de usuario, la informacion general del material que no lo vincula al mio forma parte del glosario general de materiales todas las especificaciones de mi material van al material de mi usuario

**Lectura** (de la sesión):

- **Dentro de un mismo texto se separa**: lo que habla de tu material concreto va a tu versión, y lo general se queda en lo común.
- **La separación la hace el script, frase a frase** (propuesta de la sesión). Las notas del laboratorio están escritas por líneas («Web: …», «TGSC: …»), y en cada línea se mezclan frases generales con frases de tu frasco.
  - **Una frase es tuya** si nombra a la tienda de tu frasco de ese material (`user_materials.supplier`) o habla de tu compra o de tu frasco: «el kit», «se compró», «la compra», «la etiqueta», «el usuario», «mi frasco», «mi lote».
  - **Lo demás es general**, incluidas otras tiendas y fabricantes, que son literatura.
  - **Cada línea conserva su encabezado** en los dos lados.
- **Se aplica a todos los campos de texto generales** de la tanda 7. El informe lista cada frase que pasa a tu versión, para que la revises antes de aprobar. Lo tuyo entra en tu versión, en el mismo campo, en la tanda de tu cuenta.

## V3-44 · Un estándar de clase, sin CAS en los archivos de IFRA, toma los miembros que le dio la v2 (decidida por el usuario el 2026-10-14)

**Pregunta** (tarjeta del hilo, tras la fase 5): tres estándares de IFRA abarcan una clase y no listan ningún CAS en sus archivos (`datos/ifra/51/estandar-cas.csv`):

- el 089, los aceites cítricos y otros con furocumarinas;
- el 184, «Pinacea derivatives»;
- el 188, «Allyl esters».

Como la capa lee por CAS (V3-35), no se aplicaban a nada. En tus materiales los perdían el allyl amyl glycolate (188), el cedro Atlas (184) y la bergamota sin bergaptenos (089). La v2 les daba 1, 7 y 18 miembros por nombre (`datos/v2/grupo-miembros.csv`, notas «D16, estándar de clase» y «el estándar le aplica por lo que es, aunque el índice no liste su CAS»).

**Respuesta:** el usuario eligió en la tarjeta la opción «Con los miembros de la v2 (Recomendado)» (2026-10-14): «Para esos tres estándares, la capa lleva los CAS de los materiales que la v2 les asignó por nombre (grupo-miembros: 1, 7 y 18), marcados como «miembro por nombre, según la v2» y con su cita. Los límites siguen saliendo solo de IFRA; solo la pertenencia viene de esa lectura. Cuesta una excepción documentada a «IFRA, solo de sus archivos» (P37), y solo para la pertenencia.»

**Cómo se aplica:**

- **La tanda 6 (la capa de IFRA)**, para cada estándar que no lista ningún CAS en los archivos de IFRA, escribe en `ifra_substances` el CAS de cada miembro que le dio la v2: el del material, o el principal de la sustancia. El subgrupo dice «miembro por nombre, según la v2 (V3-44)».
- **Los límites, las notas y las reglas siguen saliendo solo de los archivos de IFRA.** La excepción a P37 es solo para quién pertenece a esos estándares.

**Por qué** (la recomendación de la sesión que elegiste): sin ellos, esos materiales salían sin un límite que IFRA les pone, y podían dar «dentro» sin serlo.

## V3-45 · Los códigos de la v1 que no son la abreviatura no entran; las abreviaturas se revisarán (decidida por el usuario el 2026-10-14)

**Pregunta** (tarjeta del hilo, fase 5.2): el buscador de la v3 no encuentra tus materiales por 17 códigos que tenían en la v1: los de otras filas de la v1 de su pareja, que no quedaron como abreviatura (V3-37 deja una). Por ejemplo, PcO del patchouli (la v3 tiene PtO), OE del Iso E Super (tiene OT) y LaO del láudano (tiene LaA). 13 son tuyos y 4 generados. ¿Van a otros nombres, solo los tuyos, o fuera?

**Respuesta literal** (orko kill, 2026-10-14, escrita en la tarjeta):

> los codigos de materiales de momento se pueden quedar asi la cosa es que de todas formas hay muchos que tientn que cambiar (por ejemplo se usa su nombre quimico en vez de nombre comercial para la abreviacion y eso confunde)

**Lectura** (de la sesión):

- **Los códigos se quedan como están:** cada material lleva su abreviatura (V3-37) y los otros códigos de la v1 de su pareja no van a otros nombres. El buscador no los encuentra, y la fase 5.2 lo cuenta como esperado.
- **Muchas abreviaturas tendrán que cambiar:** algunas salen del nombre químico en vez del comercial, y eso confunde. Queda para más adelante (`docs/a-futuro.md`), con el «el criterio se revisará» de V3-37.

**Y sobre los CAS** (la misma tarjeta, segunda pregunta): 7 CAS de la v1 que no estaban en tu material de la v3 (`migracion-v3/conflictos/cas-de-la-v1.csv`). El usuario eligió «Acepto todas (Recomendado)»: los 6 cuya fila de la v1 se llama como tu material van a `other_cas`, y el del Aldambre (947-05-7, «Oxacyclotridecan-2-one») queda fuera. **Después, el del olíbano, fuera** (tarjeta siguiente, «Fuera (Recomendado)»): 8016-36-2 es el CAS de la entrada genérica «Olibanum oil» del anexo. Con él, la v3 tomaría esa entrada y no la de sacra (V3-23), y su IFRA cambiaría (sin carvona; tuyona del 0,3 % al 0,5 %). La recomendación lo pasó por alto; desde entonces, un CAS que haría candidata a otra entrada del anexo se recomienda «fuera». Las respuestas, en `migracion-v3/respuestas/cas-de-la-v1.csv`. No es una decisión nueva: aplica V3-16, que la tanda 7 no había aplicado entera. Ahora también entran los CAS de la entrada propia de cada natural en el anexo, la de su nombre, como la elige el adaptador (V3-23). Esa forma de leer V3-16 es propuesta de la sesión.

## V3-46 · Los huecos del glosario se aceptan de momento y van a una ficha de mejoras (decidida por el usuario el 2026-10-14)

**De dónde sale:** la sesión pidió aprobar la tanda 7 rehecha (V3-16) y, sobre ella, la tanda 9.

**Respuesta literal** (orko kill, 2026-10-14, en el hilo):

> si de momento acepto para materiales vacios como seuderal y otros sin registro de familia se documenta en una ficha de mejoras de app:glosario materiales que se revisitara para ir teniendo los materiales al orden necesario

**Lectura** (de la sesión):

- **Las tandas 7 y 9 quedan aprobadas tal como están**, con sus huecos («de momento acepto»).
- **Los huecos van a una ficha de mejoras del glosario de materiales:** los materiales casi vacíos, como Suederal, los que no tienen familia y los demás. Se volverá a ella para ir poniendo los materiales en orden.

**Cómo se aplica** (propuesta de la sesión):

- **La ficha es `docs-v3/mejoras-glosario-materiales.md`**. La escribe `migracion-v3/mejoras-glosario.ts` desde lo común aprobado, y no se edita a mano. Para cada material dice lo que le falta del registro general: CAS o especie, abreviatura, familia, nivel, tenacidad, intensidad, evolución, descriptores, dosis y estado físico.
- **Al volver a ella, se ejecuta otra vez** y dice lo que sigue faltando.
- **Cada hueco se llena con su fuente**, por una tanda que apruebas, como el resto de los datos.

## V3-47 · La ficha de un material, de momento, es una hoja de datos normal; la diseñada, con el AOM (decidida por el usuario el 2026-10-14)

**Respuesta literal** (orko kill, 2026-10-14, en el hilo, antes de la fase 6):

> creo que el tema de visualizacion de datos aun tengo que trabajarlo un poco de momento creo que lo mejor es que se usen data sheets normales como placeholders pero en un futuro hare una tabla que este diseñada donde no todo sea texto sino que se visualizen los datos, pero antes hace falta tener datos suficientes para entender, probablemente se tengan que establecer sets de iconos y demas pero para eso hay que tener todos los datos en bruto y cuando diseñe el AOM mapa agregado de olores de multiples variables, podre hacer las fichas de materiales acorde

**Lectura** (de la sesión; el usuario la confirmó en la tarjeta con «Sí, así (Recomendado)», 2026-10-14):

- **En la fase 6, la ficha de un material es una hoja de datos normal**, provisional. Va por secciones con «campo: valor» y tablas: identidad, olor y uso, física, composición, IFRA, dosis, descriptores, relaciones y perfumes. Cada cifra va con su fuente y su base, y lo desconocido dice «no lo dice» (§1.2). Tu versión enseña lo que añade al común. Sin iconos, gráficos ni diseño propio.
- **Más adelante, una ficha diseñada**, donde no todo sea texto y los datos se vean. Antes hace falta tener todos los datos en bruto y, seguramente, juegos de iconos. Las fichas se harán acordes al **AOM**, el mapa agregado de olores de múltiples variables, cuando el usuario lo diseñe.

**Cómo se aplica** (propuesta de la sesión, confirmada con la lectura):

- **El plan no cambia de contenido:** el paso 6.2 pide los mismos datos; solo cambia cómo se enseñan.
- **La puerta que queda abierta:** un atributo por columna (V3-41), y ningún dato se guarda ya formateado para enseñarlo. La hoja se arma desde una lista de campos, así que la ficha diseñada sustituirá la vista sin tocar los datos. Entra en `docs/a-futuro.md`, junto al glosario visual (P15, P33, P34).

## V3-48 · Los materiales de tus fórmulas que no son de tus 111, uno a uno (decidida por el usuario el 2026-10-14)

**Pregunta** (tarjeta del hilo, paso 7.5): tus 30 fórmulas usan 190 materiales distintos. 134 llegan a uno de tus 111 comunes, 3 son disolventes, 7 son provisionales por nombre y 13 son acordes congelados. Los otros **33 son materiales de la v2 que no están entre tus 111** (V3-34) y aparecen en 27 de las 30 fórmulas. ¿Qué se hace con ellos?

**Respuesta:** el usuario eligió en la tarjeta la opción «Uno a uno en un CSV (Recomendado)» (2026-10-14): «El script propone para cada uno, en conflictos/materiales-formulas.csv: que es uno de tus 111 (por CAS o nombre, con el motivo), o un provisional tuyo nuevo con su nombre y su CAS. Tú lo decides. Ninguna fórmula pierde un material y nada se junta en silencio.»

**Cómo se aplica** (propuesta de la sesión):

- **Los provisionales por nombre** de tus fórmulas (`prov:`) entran en el mismo CSV: algunos ya son uno de tus 111 (Suederal, Cedro chino…).
- **Una fórmula apunta a tu versión** del material (tu frasco, con tu certificado, V3-39), no al común, cuando la tienes. Sin versión, al común.
- **Los disolventes** (`solv:`) van a tus comunes disolventes (Etanol, DPG, IPM).
- **Los acordes congelados** (`vec:`) entran como material congelado tuyo con su composición (plan 7.5), con sus materiales resueltos igual.

## V3-49 · Un acorde congelado sale de su fórmula, hasta el evento en que se congeló (decidida por el usuario el 2026-10-14)

**Pregunta** (tarjeta del hilo, paso 7.5): un acorde congelado (`vec:`) tiene proporciones como 17/1222, que no tienen decimal exacto, y la v3 no redondea cifras. ¿Cómo se guarda exacto? De tus 13 acordes, 10 son exactamente su fórmula de origen hasta su último evento; 3 no coinciden con ningún punto de su historial.

**Respuesta:** el usuario eligió en la tarjeta la opción «Desde su fórmula (Recomendado)» (2026-10-14): «El acorde apunta a su fórmula y al evento en que se congeló (source_formula_id, que ya existe, y una columna nueva source_event_id). Como el historial solo se añade, su composición no cambia nunca. Sirve para 10 de 13. Para los otros 3 se crea una fórmula "instantánea" en su banco («… (congelado)»), con un vertido por componente, que da exactamente su vector.»

**Cómo se aplica:**

- **`materials.source_event_id`**: el evento de su fórmula hasta el que se compone. La composición del acorde la da el motor, `compose()` de su fórmula hasta ese evento; no se guarda aparte.
- **Una fórmula de la que sale un acorde no se borra** mientras exista el acorde: su composición depende de ella. Cambia lo de V3-10, que la dejaba en `NULL` (propuesta de la sesión, porque se deduce de la respuesta).
- **Las fórmulas instantáneas** llevan el papel «congelado de la v2» y un vertido puro por componente, con masas enteras proporcionales a su vector.

## V3-50 · El glosario en rejilla con icono, y pestañas Propios, Generales, Fórmulas y Acordes (decidida por el usuario el 2026-10-14)

**Respuestas literales** (orko kill, 2026-10-14, en el hilo, con dos imágenes: un icono cuadrado de borde naranja con «34X» y unas pestañas redondeadas con borde):

> para los materiales cambia el formato en el que salen, en vez de en lista en grid con un icono (temporalmente sera este en el futuro tendra visual identitaria) el icono tiene que ser suficietnemetne granda para que debajo quepa la letra de manera visible para la diferencia de materiales, dos pestañas en la parte de lfiltros, un seleccionador como el de la derecha estilo tabs rota entre propios y generales

> una pestaña adicional que sean formulas para que no se mezcle todo

> y las pestañas estan encima de los materiales, donde pone 60 materiales no encima del buscador

**Lectura** (de la sesión):

- **Los materiales, en rejilla:** cada uno con un icono provisional (cuadrado, borde de color, su abreviatura dentro; sin abreviatura, sus iniciales con borde discontinuo) y su nombre debajo, legible. La identidad visual llegará después (V3-47).
- **Tres pestañas, justo encima de la rejilla** (bajo el buscador y los filtros): **Propios**, **Generales** y **Fórmulas**, al estilo de la imagen, con teclado (flechas, Inicio, Fin). Sustituyen al filtro «De quién». Se abre en Propios (propuesta de la sesión).
- **Fórmulas, aparte:** tus bancos con sus fórmulas, con sus versiones y marcadores. Se abren en el banco, en la fase 8.

**Después** (orko kill, 2026-10-14, en el hilo):

> la parte de acordes tambien puede tener su tab separada creo yo me refiero los que setan registrados como acorde

> se duplican en este caso coexisten en formulas y acordes

- **Una cuarta pestaña, Acordes:** las fórmulas marcadas «acorde», de todos los bancos, cada una con el suyo. Es la carpeta general de V3-19. **Coexisten:** un acorde sale en Acordes y también en Fórmulas, en su banco.

**Y** (orko kill, 2026-10-14, en el hilo):

> en la parte de formulas los bancos de trabajo funcionan como una agrupacion de forumulas, de manera que al hacer click en un banco de trabajo se despliegan todas pero pero en el estado normal estan plegadas dentro de un workbench que ocupa el mism o espacio que una formula

- **En Fórmulas, cada banco es una tarjeta del tamaño de una fórmula, plegada**, con cuántas fórmulas tiene; al pulsarla se despliegan sus fórmulas detrás de ella, en la misma rejilla, y al pulsarla otra vez se pliegan. Al buscar, un banco con lo encontrado se abre solo (propuesta de la sesión).

> se pueden despledar a 1/2x y por dos filas para ocupar menos, cada slot caben 4

- **Desplegadas, a la mitad y de cuatro en cuatro:** cada hueco de la rejilla lleva 2×2 fórmulas pequeñas (su icono y su nombre); un acorde, con un anillo alrededor del icono (propuesta de la sesión).

## V3-51 · Pulir los materiales es tarea de detalle; mala información es peor que falta de información (decidida por el usuario el 2026-10-15)

**Respuesta literal** (orko kill, 2026-10-15, en el hilo):

> es importante tener en cuenta los materiales que falta por rellenar, tambien hay que auditar algunos de los que ahora hay el pulir los materiales rellenarlos y referenciarlos es una tare titanica que es mejor hacerla como detalles creo yo, porque con la nueva version editar partes de un material es facil, por ejemplo me he dado cuenta que aldambre tiene sinonimos que no se corresponden por ejemplo dodecalactone/=aldambre no hace falta corregirlo ahora pero es ejemplo de que hay que auditar alguna informacion, mala informacion es peor que falta de informacion

**Lectura** (de la sesión):

- **Rellenar, auditar y referenciar los materiales se hace como detalle**, poco a poco, no en una tanda grande: en la v3, cambiar una parte de un material es fácil.
- **Mala información es peor que falta de información.** Lo dudoso se audita antes de fiarse de ello.
- **Dónde se apunta:** lo que falta, en la ficha de mejoras (V3-46); lo que está mal o es dudoso, en `migracion-v3/auditoria.csv`, que la ficha enseña en «A auditar». El primero: los sinónimos del Aldambre que no son suyos (dodecalactona…), venidos de una fila de la v1 que la v2 juntó con su pareja.

## V3-52 · El banco de la v2 se porta a la v3 (decidida por el usuario el 2026-10-15)

**Pregunta** (tarjeta del hilo, antes del paso 8.2): ¿se porta el banco de formulación de la v2 o se hace de nuevo? Son 45 archivos y unas 7.400 líneas; 16 leen los datos de la v2.

**Respuesta:** el usuario eligió en la tarjeta la opción «Portar el de la v2 (Recomendado)» (2026-10-15): «Copio su pantalla a v3/ (barra de añadir, frasco, composición, historial, panel de IFRA y gráficos) y la conecto a la base nueva: cada acción escribe un evento, y lee el catálogo y el IFRA de la v3. Trabajas igual que ahora y se reutiliza lo probado. Cuesta adaptar los 16 archivos que leen datos de la v2.»

**Cómo se aplica:** como el motor (`v3/src/core/`), el banco se copia a `v3/` y no importa nada de fuera (V3-21). Lo que leía de la v2 (su catálogo, su repositorio, su IFRA) pasa a leer la copia de la v3; lo que guardaba en archivos JSON pasa a eventos de la base (paso 8.2). Su aspecto sigue siendo provisional (V3-47).

## V3-53 · DEP, TEC, triacetina y benzoato de bencilo entran en lo común (decidida por el usuario el 2026-10-15)

**Pregunta** (tarjeta del hilo, antes del paso 8.2): el banco de la v2 ofrecía siete diluyentes; entre tus 111 comunes solo están Etanol, DPG e IPM. ¿Qué se hace con los otros cuatro?

**Respuesta:** el usuario eligió en la tarjeta la opción «Comunes, con su CAS (Recomendado)» (2026-10-15): «Entran en lo común por una tanda que apruebas, como disolventes, con su nombre y su CAS. La capa de IFRA los lee por CAS (el benzoato de bencilo tiene estándar). Cualquiera los puede usar.»

**Cómo se aplica:** la tanda 11 los añade a lo común con los datos que tenía la app de la v2 (sus nombres, su CAS y su sigla), cada uno en su categoría. Es una excepción acotada a V3-34, que la v3 no herede materiales de la v2: son cuatro disolventes que el banco ofrece.

## V3-54 · Los huecos del glosario se buscan en la web, material por material: fabricante y TGSC primero (decidida por el usuario el 2026-10-15)

**Pregunta** (sesión de la referencia ScentFriends): el usuario pide que «se buscaran los materiales uno por uno en la web y se añadieran descriptivos de los que faltan», porque las categorías de ScentFriends «no son las mismas que yo uso». ¿Qué se rellena y con qué fuentes?

**Respuestas** (tarjetas, 2026-10-15):

- **Alcance:** «Los huecos (Recomendado)»: «Solo lo que la ficha de mejoras marca como vacío: 11 sin familia, 14 sin tenacidad, 3 sin intensidad, 3 sin descriptores, 4 sin dosis, 4 sin estado físico y 1 sin especie. […] Cada dato, con su URL y traducido a tus familias y descriptores, en una tanda que tú apruebas.»
- **Fuentes:** «Fabricante y TGSC (Recomendado)»: «Para las bases […], la página o ficha del fabricante. Para las moléculas, The Good Scents Company, que da la tenacidad en horas en tira con la misma escala que ya usas (V3-42). Las tiendas (ScentFriends, Fraterworks, Perfumer's Apprentice) solo como segunda fuente, y donde las fuentes chocan, «en disputa». Lo que no se encuentre queda vacío.»

**Lectura** (de la sesión):

- **Solo los huecos de `mejoras-glosario-materiales.md`**, no lo que ya tiene dato. La abreviatura no se busca: es tuya (V3-45). La evolución por tramos tampoco: ninguna fuente la da así.
- **La familia se traduce a las nueve tuyas** (P48); la traducción es propuesta de la sesión, con la frase de la fuente al lado, y la decides al aprobar la tanda.
- **Cada dato lleva URL, la frase que lo dice y qué fuente es** (fabricante, TGSC o tienda). De las tiendas no se copia prosa: solo el dato y su frase corta. Mala información es peor que ninguna (V3-51): si no se encuentra, queda vacío.
- **Entra por una tanda**, escrita por script desde el CSV de la búsqueda, que apruebas.

## V3-55 · De ScentFriends: la hoja de pesada exportable y la etiqueta de dilución (apuntada por el usuario el 2026-10-15; cuándo, sin decidir)

**Literal** (2026-10-15): «ademas tambien tienen esta feature de exportacion que me parece bien, y un creador de diluciones en el que figura un boton para imprimir etiquetas que tambien es muy practico».

**Lectura** (de la sesión):

- **La exportación** es una hoja de laboratorio en PDF: cabecera con concentración, concentrado, alcohol, total y semáforo IFRA; una línea por material con nota, dilución, partes, objetivo en gramos, **real** (en blanco, para escribirlo) y una casilla. En la v3, la columna «real» puede salir ya rellena de los eventos del banco.
- **El creador de diluciones** calcula material y disolvente en gramos para una cantidad y un porcentaje (también desde una dilución previa), da los pasos e imprime una etiqueta (material, %, disolvente, fecha).
- **Propuesta de la sesión, sin decidir:** las dos, en la fase del banco, junto a la hoja de diluciones de cada fórmula.

## V3-56 · De ScentFriends entra lo propuesto; los alérgenos y el CLP, aparte (decidida por el usuario el 2026-10-15)

**Literal** (2026-10-15, a la lista de lo que servía de la referencia): «de acuerdo con las propuestas, aun asi hay algunas cosas trabajar en partes esta bien y muchas veces es estandar, igual que los % […]». Lo de las partes es V3-58 y V3-59.

**Lectura** (de la sesión):

- **Entran, después de portar el banco (V3-52):** la hoja de pesada exportable y el creador de diluciones con su etiqueta (V3-55), la hoja de diluciones de cada fórmula (qué preparar antes de pesar), el panel de avisos (IFRA, reparto por pisos, gramos de alcohol), el tipo de producto y la concentración arriba del banco y, del gráfico de evolución, solo la forma de dibujarlo, con tus datos (V3-42).
- **Los alérgenos de la UE, el Anexo III y la etiqueta CLP** quedan para una decisión aparte.
- **No entran:** su modo de pesada (solo marca casillas), los precios y el carrito, y sus textos y fichas.

## V3-57 · Repesar, cuando lo decide el usuario, con el frasco o con el frasco tarado (decidida por el usuario el 2026-10-15; cambia P12, §3.5)

**Literal** (2026-10-15):

> de acuerdo con las propuestas, aun asi hay algunas cosas trabajar en partes esta bien y muchas veces es estandar, igual que los % yo diria que hay que buscar una manera de incorporar eso a la app pero es complicado obviamente, el conflicto es, durante el trabajo normal se tiene que trabajar con la precision de los gramos y lo que se ponga de producto tiene que consercar la precision de la medida, sin embargo la parte de exportar la forumula en partes o en porcentages o para recomponer una formula lo ideal es que haya una informacion relativa no absoluta, entoces lo que propongo es que el sistema de repesado se rediseñe de manera que no se algo que te sale al reabrir la formula directamente sino una opcion de repesar o algo asi donde puedas poner el nuevo peso por si se ha usado el contenido de la formula, esencialmente haciendo lo de repesar pero a decision del usuario, tambien hay que dar la opcion de si se tiene en cuenta el flasco o no en la repesada, podria ser que se ponga el peso junto con el flasco o que el flasco este tarado y no se tenga que restar en este nuevo "repesar". la parte de la composicion por otro lado deberia tener tambien una pestaña de partes donde el uso de los ingredientes se pone en uso de entre 0 a 1000 partes de producto total, para quien esta familiarizado con este tipo de pesada, se redondea para que la cantidad se ajsute a la unidad minima, finalmente para acabar de completar todas las opciones que faltan en el menu desplegable de opciones de la derecha debe haber un boton mas que sea para usar la formula, usar la formula te abre una ventana flotante que te muestra la composicion entera de la formula y donde puedes configurar unos parametros para que te de la receta exacta dependiendo de tus necesidades, usa la formula en valores relativos para calcular cuanto te hace falta mezclar de cada materiales para un valor deseado, creo que esta parte deberia tener tanto la opcion de usar formulas en su estado normal como ademas usar formulas con un requerimiento, PE la formula como tal esta al 35% pero digamos que yo el perfume final no lo quiero al 30 lo quiero al 25%, en vez de seleccional que quiero usar la formula 1:1 lo que selecciono es que quiero usar la formula para un producto de 25% mezcla 75% alcohol, y por lo tanto se ajustara subiendo la cantidad de alcohol que se usa, tabmien puede hacer lo contrario pero si concentras mas la formula de lo que esta tendra un aviso para cuando pases el % definido por "uso maximo en fragancia final"...

**Lectura** (de la sesión):

- **El principio:** se trabaja y se guarda en gramos, con la precisión de la báscula; las partes y los % son vistas y salidas relativas, para exportar o recomponer. Nada de lo pesado se redondea.
- **Reabrir una fórmula ya no pide pesarla.** Repesar es una opción del menú («Repesar…», que ya existe en la v2), cuando has usado parte de lo que había. Cambia P12 (§3.5: «al reabrir una fórmula con vial, se pesa»); lo demás de §3.5 sigue: la app escala todo a lo que queda, lo apunta en el historial, rechaza un peso imposible (P52) y avisa de lo evaporado.
- **Al repesar eliges cómo pesas:** con el frasco (escribes el bruto y la app resta la tara) o con el frasco tarado en la báscula (escribes lo que queda y no se resta nada). Sin tara conocida, solo vale la segunda.
- **Para la prueba de mañana el banco sigue como en la v2** (V3-52); el cambio va justo después.

## V3-58 · La composición, también en partes de 1000 (decidida por el usuario el 2026-10-15)

**Literal:** el de V3-57 («una pestaña de partes donde el uso de los ingredientes se pone en uso de entre 0 a 1000 partes de producto total […] se redondea para que la cantidad se ajsute a la unidad minima»).

**Lectura** (de la sesión):

- **Una pestaña más en la composición:** junto a «materia aromática» y «frasco», «partes», con cada material en partes de 1000 del total. Es una vista: la fórmula sigue en gramos.
- **Cómo se redondea** (elegido por el usuario el 2026-10-19 en una tarjeta del hilo, «Unidad y décima»): a la unidad, y con una décima solo los materiales que quedarían por debajo de 1 («0,4»; «< 0,1» si ni eso).
- **Propuesta de la sesión:** las partes son de la materia aromática (sin disolventes), como la vista del olor; el encabezado lo dice. Es una pestaña más junto a «materia aromática» y «frasco».

## V3-59 · «Usar la fórmula»: la receta exacta para lo que necesitas (decidida por el usuario el 2026-10-15)

**Literal:** el de V3-57 (desde «finalmente para acabar de completar…»).

**Lectura** (de la sesión):

- **Un botón más en el menú «Opciones»:** «Usar la fórmula…». Abre una ventana flotante con la composición entera y unos parámetros; con las proporciones de la fórmula, calcula cuánto pesar de cada material para lo que pides.
- **Dos modos.** **Tal cual (1:1):** la misma fórmula, a otra cantidad. **Con un requisito:** a otra concentración. Por ejemplo, la fórmula está al 35 % (lote de trabajo entre lote final, §3.3) y la quieres al 25 %: la receta da el concentrado para un 25 % y sube el alcohol hasta el 75 %.
- **Se puede concentrar más de lo que está**, con un aviso al pasar el uso máximo de IFRA (la segunda lectura, §5: «hasta qué % se puede usar en un perfume»). Con datos de IFRA incompletos, el aviso dice «parcial» y nunca da por bueno (§1.2).
- **Los gramos de la receta, a la precisión de la báscula** (0,001 g); la receta es la base natural de la hoja de pesada (V3-55).

## V3-60 · Las catas, solo en la app; el diario del laboratorio, de archivo (cerrada con el usuario el 2026-10-18 en el proyecto LAB)

**Literal** (2026-10-19, a la lectura de abajo que le pasó la sesión, al no tener la sesión el hilo del proyecto LAB donde se cerró el 2026-10-18): «si ok a las 6». El resumen de entonces, en `catas-diseno.md` (decisión 1).

**Lectura** (de la sesión):

- **La app manda.** Las catas nuevas, solo en la app, en un apartado propio, «Catas».
- **`diario/` del laboratorio queda de archivo**; las 102 fichas en blanco dejan de usarse.
- **Las fichas rellenas se consultan como catas de legado**: `lab_evaluations` (tanda 8), de solo lectura, con su `sheet`. Su `status` alimenta la cola hasta que haya tiras cerradas.
- **Una cata apunta a un material tuyo y no escribe en él** (ni familia, ni descriptores, ni categorías).

## V3-61 · La ficha de cata, con pestañas por tiempo (cerrada con el usuario el 2026-10-18 en el proyecto LAB)

**Literal** (2026-10-19, a la lectura de abajo que le pasó la sesión, al no tener la sesión el hilo del proyecto LAB donde se cerró el 2026-10-18): «si ok a las 6». El resumen de entonces, en `catas-diseno.md` (decisión 2, versión 2).

**Lectura** (de la sesión):

- **Primero se migra la tradición de las hojas de forma usable**; cribar o bajar densidad, después.
- **Una pestaña por momento:** t0 · t5 · t30 · t60 · 24 h · días. t0, la apertura a ciegas, se guarda una vez y no se edita; t5, el desglose entero; de t30 en adelante, lo que cambia, empezando vacío. Un bloque sin tocar es «sin dato»; uno revisado sin cambios, «igual».
- **Controles:** texto (o el dictado del teclado) para lo descriptivo y las sinestésicas; casillas para las familias (Calkin y Jellinek, Ellena y las 9 de P48, además, no en su lugar); un polo por eje del efecto; un slider de intensidad de cerca; botones para las elecciones únicas; la batería con `sí · — · ? · n/r`; la curva en cuatro columnas.
- **Al cerrar, una vez por tira:** papel, efecto, versatilidad, modo de decaer, R1-R3, sesgos, afinidades, destinos y el cotejo, que solo se abre con la serie cerrada.
- **A ciegas:** mientras se cata se ve la etiqueta (A-D); el nombre, al cerrar la t5.

## V3-62 · Las catas, en columnas, con vocabularios por código fijo (cerrada con el usuario el 2026-10-18 en el proyecto LAB)

**Literal** (2026-10-19, a la lectura de abajo que le pasó la sesión, al no tener la sesión el hilo del proyecto LAB donde se cerró el 2026-10-18): «si ok a las 6». El resumen de entonces, en `catas-diseno.md` (decisión 3).

**Lectura** (de la sesión):

- **Tablas tuyas, con `user_id` y RLS:** `tasting_sessions`, `tasting_strips` (la fracción y el disolvente, copiados de `lab_dilutions`), `tasting_moments` (un atributo por columna, V3-41, con hijas para familias, batería y curva) y `tasting_closures`.
- **Lo que se elige de una lista, con un código fijo** validado por la base de datos; la etiqueta, aparte.
- **La tenacidad no se guarda:** sale, en horas (V3-42), del último momento que aún se nota de cerca. **Nada escribe en `materials`.**

## V3-63 · La primera versión de las catas: catar y cola (cerrada con el usuario el 2026-10-18 en el proyecto LAB)

**Literal** (2026-10-19, a la lectura de abajo que le pasó la sesión, al no tener la sesión el hilo del proyecto LAB donde se cerró el 2026-10-18): «si ok a las 6». El resumen de entonces, en `catas-diseno.md` (decisión 4).

**Lectura** (de la sesión):

- **Entra:** la sesión con hasta 4 tiras, las pestañas, los temporizadores con aviso con la app abierta, el cierre y el cotejo, el legado para consultar y la cola de pendientes (lo que tienes sin catar, agrupado por disolvente y dilución, con el progreso y los 12 del pedido del 2026-10-18 marcados).
- **Dictado:** el del teclado del móvil.
- **Aparcado:** la vista comparativa horizontal, la curva multilínea, el selector hex, el cotejo asistido y exportar a .md.
- **Cambio del usuario (2026-10-19), literal:** «en la parte de Por catar deberian aparecer los materiales idealmente los 161 no solo los 13 nuevos». La cola toma todos tus materiales (tus versiones y los tuyos), tengan o no «lo tengo»; los comunes, no. Propuesta de la sesión: los frascos se agrupan por su concentración habitual (un 9,98 % pesado va con los «≈10 %»), y cada línea dice la exacta.

## V3-64 · La cata vive en «Catas»; el material solo la enlaza (decidida por el usuario el 2026-10-19)

**Literal** (2026-10-19):

> before any evaluation i need to know where does the cata live, the ideal scenario is that there is a glossary of catas as it is now where you can consult all the progress but also that the evaluation is on its own linked to the materials in a way taht you can also searching through the materials start a new cata from the material browser (and it gets sent to the cata ui) and also have the cata linked on the material if its done, both of this steps are just relations so you can from a material get sent directly to the cata itself or to create a new cata, it does not mean that the whole cata sheet is inside the material udim

**Lectura** (de la sesión):

- **La cata vive en «Catas»**, con su glosario (Sesión, Cola, Catadas, Legado) para ver todo el progreso. Precisa V3-60.
- **El material solo la enlaza**, en los dos sentidos: en su ficha, una sección «Catas» con un enlace a cada cata (fecha, en curso o cerrada, tenacidad) y a la ficha del laboratorio si la hay; y «Nueva cata», que abre la cata en «Catas». La hoja de cata nunca va dentro del material.
- **Cada cata tiene su dirección** (`#cata/<id>`), y cada pestaña de «Catas» la suya (`#catas/cola`…), para poder enlazarlas.
- **Propuesta de la sesión:** «Nueva cata» pone la tira en la sesión abierta (o abre una); si el material ya tiene una tira abierta en ella, lleva a esa en vez de crear otra.

## V3-65 · Las diluciones, una parte propia de la app, vinculadas al material (decidida por el usuario el 2026-10-19; cuándo: después de cerrar las catas)

**Literal** (2026-10-19):

> creo que falta un nivel de complejidad de la app que solucionaria este problema y otros de dentro de la app de formulacion, crear la parte de diluciones en la app, de entrada muy sencillo pones los porcentajes pones los porcentajes la cantidad y te lo calcula, se ira mejorando con incluso recomendaciones por los materiales y demas. para que es tan util esto? porque estandarizara los materiales dados de alta como propios con las diluciones concretas que quedaran registradas, si uso material Labdanum y creo quna dilucion al 10% que resultla ser un 9,67% se guarda como 9,67%, habra que cambiar la parte de formulacion para que desde  este cambio te salgan los materiales que has registrado en diluciones como las diluciones "favoritas" esto tambien es util para cuando los materiales llevan multiples diluyentes etc todo esto se estandarizara entonces una vez seleccionas el material a parte de la opcion de poner tu el numero a mano tendras guardadas las diluciones que hayas registrado, esto tambien sera compatible con los estandares de dilucion en catas. entonces creo que lo de las diluciones de catas se pausa, se acaba el resto de incognitas de las catas y a posteriori se empieza a mirar la manera de implementar las diluciones en la app tambien de manera que se guarden vinculadas al material, no quiero que cada dilucion sea un material diferente de usuario sino que cada material tenga propiedad de las diluciones exactas con el % justo y el diluyente y al usar la app de formulacion en el apartado de la dilucion tengas las opciones, podria ser que a nivel visual en la app, al seleccionar el material justo encima de la parte de diluciones aparezcan pestañas: PE
> 10%, 50% y en la pestaña 10%, al hacer click te ponga en los parametros 10.70% , eth y en la del 50% por ejemplo pone 50%, 30eth, resto dpg,...

**Lectura** (de la sesión):

- **Una parte de diluciones en la app.** Para empezar, sencilla: pones el porcentaje y la cantidad, y te calcula cuánto pesar. Más adelante, con recomendaciones por material.
- **Cada dilución que haces queda registrada con su cifra exacta**: si buscabas un 10 % y te sale un 9,67 %, se guarda 9,67 %. Con su diluyente o sus diluyentes (p. ej. 50 %, 30 % de etanol y el resto DPG).
- **Es una propiedad del material, no un material nuevo.** Cada material tuyo tiene sus diluciones exactas.
- **En Formulación**, al elegir un material, encima de la dilución salen pestañas con tus diluciones de ese material («10 %», «50 %»); al tocar una, rellena los parámetros con lo exacto (10,70 % en etanol; 50 %, 30 % de etanol y el resto DPG). Escribir el número a mano sigue siendo posible.
- **Las catas usan los mismos frascos**: es el estándar de dilución de las catas.
- **Orden:** la dilución en las catas se pausa (la pregunta 1 de las catas abiertas); se cierran las demás incógnitas de las catas, y después se diseña esto.
- **Nota de la sesión:** hoy `lab_dilutions` guarda una fracción y el disolvente en texto; varios diluyentes con su parte no caben. Al diseñarlo se verá cómo encaja con el `add` de `formula_events`, que ya admite dos diluyentes.

## V3-66 · Las preguntas abiertas de las catas (decidida por el usuario el 2026-10-19)

**Literal** (2026-10-19), a las cinco preguntas de la sesión:

> se quitan los disolventes de las catas
> si desde la ficha de material nace importada
> vale dejamos  para mas tarde lo otro
> de momento el legado cuenta catado a efectos practicos esta
> las fichas en blanco de laboratorio se pueden borrar el nuevo formato en el que se guarde la app lo sustituira una vez se haga, dicho esto si estaria bien que quedara registro de las apps una vez que se hagan se buscara una manera, mas tarde de que en el ordenador acaben viviendo las fichas conforme se van haciendo
> lel tema de las diluciones
> las catas usan las diluciones creadas como base, dejan que escoger el % sea una opcion pero obciamente solo se pueden catar las dilciones entre las que existen, por lo tanto no hay un lugar libre sino se seleccionan de entre materiales que existen y dilciones que existen

**Lectura** (de la sesión):

- **Los disolventes no se catan:** salen de la cola y de «Añadir tira». Hecho.
- **Una cata que nace desde la ficha del material es «informada»** («importada» en el mensaje, que se lee como «informada», el sesgo de la hoja): se crea con ese sesgo marcado en el cierre, y se puede quitar. Hecho. A confirmar la lectura.
- **Los avisos con la app cerrada, para más tarde.**
- **El legado «catado (serie parcial)» cuenta como catado**, de momento.
- **Las fichas en blanco del laboratorio sobran**: el formato de la app las sustituye. Más tarde, buscar la manera de que las fichas hechas en la app queden también como registro en el ordenador según se hacen (enlaza con el «exportar a .md» aparcado en V3-63).
- **Confirmado (2026-10-19, «si ok a las 6»), lo que la sesión había decidido sola:** la intensidad de 1 a 5 con las palabras de la hoja; ninguna pestaña antes de la t0; las marcas de la cola con su motivo; la cola agrupada por concentración habitual; «Nueva cata» reutiliza la tira en curso del material; como máximo 4 tiras por sesión.
- **Las catas parten de las diluciones registradas** (V3-65): se elige el % entre los frascos que existen de ese material; no hay dilución libre. Hasta que exista la parte de diluciones, la tira sigue admitiendo «sin dilución».

## V3-67 · Las diluciones: cómo son (decidida por el usuario el 2026-10-19; desarrolla V3-65)

**Literal** (2026-10-19), a las diez preguntas de la sesión:

> 1vive en un apartado propio donde aparecen todas, pero a la vez todos tus propios materiales tienen tambien las diluciones dadas de alta en la ficha, por otro lado tambien esta el boton de dar de alta.
> 2si correcto los registros de texto puden ser estimados "al 10%" pero a la hora de la verdad el material y en la formulacion el 10% es 9,97,
> 3 quizas habria que replantear si usar solo 2 diluyentes esta bien, quizas la mejor opcion seria que el banco tenga un boton de añadir diluyentes por si hay casos de 3 diluyentes o no  se, me parece que casi siempre va a ser dos o menos pero es una flaqueza de diseño hacerlo universalmente asi,
> lo de corregir un flasco no se bien bien que dices
> puro no necesita diluciones se pone directamente puro desde la app y ya no hace falta que exista aqui 
> los 51 luego se pasan cuendo este todo planeado
> 9 me parece bien

Y, a las opciones de la 3, la 5, la 6 y la 10 (con la recomendación de la sesión en cada una): «si lanzalo todo asi de momento lo otro es mas de correccion si es necesario».

**Lectura** (de la sesión):

1. **Vive en un apartado propio, «Diluciones»,** con todas; cada material tuyo enseña las suyas en su ficha, con el botón de dar de alta.
2. **Cada frasco guarda el material, sus diluyentes (materiales de la app, no texto), lo pesado en µg y la fecha;** de lo pesado sale la cifra exacta (9,97 %), que es la que usan el material y la fórmula. El nombre puede ser aproximado («al 10 %»).
3. **Los diluyentes que hagan falta**, también en el banco (botón «añadir diluyente») y en la fórmula y el motor: hoy admiten dos. Es el cambio más grande; se hace una vez.
4. **La calculadora:** el % que quieres, la cantidad y los diluyentes → los gramos de cada uno; luego se apunta lo pesado y queda lo exacto. También desde otro frasco.
5. **Un frasco se puede corregir** (sus pesos): lo que ya lo usó conserva su cifra, porque cada fórmula y cada cata guardan la suya. Un frasco acabado se archiva: no sale en las pestañas y no se borra.
6. **En Formulación:** pestañas con tus frascos del material encima de la dilución; al tocar una, rellena lo exacto. La fórmula guarda las cifras (mandan) y el frasco del que salieron. Los frascos sustituyen a las favoritas del navegador.
7. **«Puro» no es una dilución:** se elige en la app y no se registra.
8. **Tus 51 frascos se pasan al final**, cuando todo esté hecho, por tanda.
9. **En las catas, la tira se elige entre tus frascos (o puro).**
10. **Para más tarde:** imprimir la etiqueta del frasco (V3-55) y las recomendaciones por material.

## V3-68 · Primero, cerrar cabos sueltos; después, la app en el móvil (decidida por el usuario el 2026-10-19)

**Literal** (2026-10-19): «el banco en el movil mas adelante, siguiente paso conectividad de movil para catas y para la app en general pero de momento centremonos en dejar todos los cabos sueltos para que sea usable en breves».

**Lectura** (de la sesión):

- **Ahora:** cerrar lo que queda suelto para que la app se pueda usar ya, en el ordenador.
- **Después:** la conectividad del móvil, para las catas y para toda la app (la nube: Supabase y PowerSync fuera de tu PC, y la app publicada).
- **Más adelante:** el banco en el móvil (8.6).

## V3-69 · La app publicada: Supabase y PowerSync en la nube, y la web en Cloudflare (decidida por el usuario el 2026-10-19 y el 20)

**Literal** (2026-10-19): «si puedes seguir ya yengo porwesync y alojamiento la que recomiendes si el plan decia una la del plan»; y, para copiar a la nube lo que solo estaba en su PC y quedarse con los 123 «lo tengo» de la nube, «vale» (2026-10-20).

**Lectura** (de la sesión):

- **Plan 9.1 y 9.2:** Supabase en la nube (`qizruaizjyvwbitpreoq`, «perfu-app»), con las migraciones subidas y los datos cargados (lo común y tu cuenta); PowerSync Cloud conectado con `powersync_role`, «Use Supabase Auth» y las reglas de `powersync/sync-config.yaml`.
- **El alojamiento (el plan no fijaba uno): Cloudflare**, propuesta de la sesión: sirve `dist/` como archivos estáticos (`v3/wrangler.jsonc`), en `https://perfumeria-v3.perfumeria-v3.workers.dev`. Se publica con `npm run build` y `npx wrangler deploy`.
- **La configuración de la versión publicada** va en `v3/.env.production.local`, fuera de Git (solo valores públicos).

## V3-70 · El sistema de datos de los materiales se rediseña: glosario (identidad y producto), tu frasco aparte e IFRA fuera del material (decidida por el usuario el 2026-10-21; los detalles, en iteración)

**Literal** (2026-10-21): «el sistema de datos se tiene que reorganizar ahora es muy caotico, de momento no se tocan los datos actuales lo que se hara es rediseñar primero el sistema de datos de la app y luego se creara un nuevo banco con las bases del nuevo sistema y se hara criba de los datos que portar de la app actual y de perfumate»; «toda la info base de un material puede estar en glosario hasta el fabricante pero solo es hasta que el usuario selecciona los materiales que tiene y desde su inventario [...] es en ese momento donde puede el usuario si quiere editar los constituyentes que tiene su material»; sobre la propuesta de tres niveles: «si me parece bien este esquema lo unico es buscar una manera infalible que la ifra este separade del producto en si [...] la base de datos es mucho mas limpia si los limites como tal no viven dentro, obciamente la informacion de lo que cada material aplica en constituyente si esta vinculkada directamente a cada material y se puede sobreescribir en el caso de que un usuario tenga una informacion diferente en su proveedor»; y «en general vamos a iterear sobre esta idea».

**Lectura** (de la sesión):

- **Los datos actuales no se tocan.** Se diseña un banco nuevo y se criban los datos de la app actual y de PerfuMate (rama `perfumate-db`).
- **Tres niveles, decididos:** identidad (lo que es) y producto (cómo lo vende un fabricante) son el glosario, común; tu frasco (inventario) es tuyo, y solo ahí se sobrescriben los constituyentes (tu GC-MS o la declaración de tu proveedor).
- **IFRA no vive en el material:** los límites, aparte; el material solo lleva su composición por CAS.
- **Propuestas de la sesión, sin decidir:** la clasificación por tipos de REACH, las afirmaciones por fuente con rango, las siete garantías de IFRA, el apartado «Apuntes» para los textos y los campos de cada cuadro. Están en los documentos «Sistema de datos de materiales: propuesta» (claude.ai/artifact/9MndRHDiSktzppUzsJvBQV) y «Glosario esquemático: qué hay en cada cuadro» (claude.ai/artifact/KQX55ZwNKioKcWr2VJtbXV).
- **Cambia, cuando se cierre el diseño:** V3-2, V3-5, V3-34, V3-36, V3-39, V3-41 y V3-43 (detalle en el segundo documento).

**Correcciones del usuario** (2026-10-21, 16:52): «multiconstituyente tiene categorias dentro un multiconstituyente como tal: o bien es un natural, o bien es una mezcla y te diria que lo que son creados o acordes [...] estan en otra categoria que es de los usuarios»; «las sustancias tienen que estar relacionadas directamente con la identidad y el producto y lo que sobrescriba el usuario va despues»; «en el glosario en lo general de todos los componentes tambien se intentara poner gsmc aunque sean genericos [...] el usuario puede crear en sus materiales una version que tenga otros constituyentes a raiz de la del glosario, pero no la tiene que crear de cero»; y «hay que hacer un esquema COMPLETO [...] lo que no se ponga aqui no estara en la app».

- **Decidido:** arriba, puro o multiconstituyente; lo multiconstituyente es natural o mezcla (un producto de reacción es mezcla). Acordes y fórmulas, fuera del glosario. Todo material del glosario con composición, aunque sea genérica. Tu material parte del del glosario y guarda tus cambios (constituyentes, alérgenos o cualquier campo).
- **Propuesta de la sesión, con siete preguntas abiertas:** el esquema completo en «Esquema completo de materiales» (claude.ai/artifact/1S97psgg1h8syxno6CfTg7).

**La regla de los tres tipos** (2026-10-21, 17:44): «mi intuicion es que la regla de los 3 tipos es mejor pero hay que ponerla aprueab»; tras la prueba con quince casos reales, «si me parece bien al final todo lo que tenga posibilidad de requerir desglose de constituyentes ira a mezcla no?», «y que no sea natural», «lo digo reduccionista para intentar establecer reglas claras».

- **Decidido (cambia el «puro o multiconstituyente» de arriba):** tres tipos y sin nivel intermedio, por este orden de preguntas: ¿es una molécula con fórmula y CAS? → **puro**, aunque traiga isómeros (van en el producto). ¿Sale directamente de una planta o un animal? → **natural**. Si no es ninguno de los dos y puede requerir desglose de constituyentes → **mezcla**.
- **Lectura de la sesión:** el puro se compone de sí mismo al 100 %; el natural y la mezcla llevan desglose. Una variante de un puro con un constituyente que importa (otra molécula, no otra proporción de isómeros) pasa a mezcla.
- **Propuesta de la sesión, sin confirmar:** la mezcla también lleva origen (sintético, biotecnológico) y puede tener CAS propio (productos de reacción, Clearwood); si IFRA lista ese CAS, el cálculo lo usa como sustancia.

**Más correcciones del usuario** (2026-10-21, 18:04): «en cuanto a bases comerciales si ambergris va al glosario comomezcla con fabricanta»; «todo lo que son acordes mezclas formulas etc esono esta en el glosario [...] dentro del apartado mezclas hay tambien la distincion de usuario que en este caso registra sus materiales, no se deben mezclar los de usuario como si fueran mezclas de un laboratorio»; «puro o con isomeros, creo que en este caso igual que los rectificados deben tener distinciones claras no una descripcion [...] tiene que afectar directamente a la identidad [...] un acompañante de la categoria puro al igual que extracto natural va acompañado por la categoria Absoluto y puede ir acompañado con rectificado como "modificadores de la categoria"»; «si puedes tener varios tuyos como material por ejemplo diferentes proveedores o por diferentes origenes [...] no es lo mismo usar mi jara de españa que mi jara de marruecos en una formula»; «si un material que compras lo introduces tu con el formulario pero el sistema ese es complejo de resolver y en todo caso vendra despues de resolver todo el sistema de datos»; y sobre el linalool natural: «la categoria primera o padre en el sistema seria si es puro o no [...] la clasificacion tiene que tener una jerarquia [...] el termino de naturales es para recoger el abanico de los diferentes tipos de extraccion».

- **Decidido:** las bases comerciales (Ambergris T Oliffac) entran en el glosario como mezcla, con su fabricante. Las mezclas del usuario (acordes, fórmulas, bases propias) no están en el glosario sino en sus materiales, y nunca se tratan como mezclas de un laboratorio. Se pueden tener varios materiales tuyos de un mismo material del glosario (por proveedor o por procedencia: la jara de España y la de Marruecos). El tipo manda primero en la jerarquía: un linalool de origen natural es puro, y el origen va después; «natural» recoge las formas de extracción.
- **Decidido:** cada tipo lleva **modificadores de la categoría**, de listas cerradas, que forman parte de la identidad y no son una descripción: en el natural, el proceso (absoluto, aceite esencial…) y el tratamiento (rectificado…); en el puro, la forma isomérica.
- **Decidido** (2026-10-21, 18:09, el usuario elige «Cinco formas» en la pregunta «¿Qué lista de formas isoméricas usa el modificador del puro?»): isómeros sin especificar, racémico, enantiómero, enriquecido en un isómero, isómero único. Hedione y Hedione HC son dos identidades con el mismo CAS y el mismo IFRA, y no dos productos de una. La cifra de la proporción va aparte, por fuente.
- **Más adelante:** el material que no está en el glosario, que el usuario da de alta con un formulario, se resuelve después del sistema de datos.
- **Por evaluar (intuición del usuario):** dos niveles de familia, uno general (las siete del usuario) y otro detallado con más matices; el general se calcularía sumando los porcentajes del detallado, no fijado a mano. Hacen falta reglas de consenso para las familias que llegan de cada fuente.

**La auditoría del esquema** (2026-10-21 y 22). Una auditoría externa que pasó el usuario (`esquema-materiales/auditoria-v1.md`) propuso 24 cambios; la sesión la contrastó con el código de la v3, y una segunda versión (`auditoria-v2.md`) dejó 11 puntos abiertos, que la sesión respondió en «Revisión de la auditoría del esquema» (claude.ai/artifact/5uwQq356V6WmQM5Jh3XabY). **Literal** (23:58): «vale perfecto pues ahora seria hacer el nuevo XRAy de los datos con las nuevas decisiones y se pasa la ultima evalucion, yo apruego las decisiones actializa la radiografia».

- **Decidido, los 24 cambios con la redacción de la v2:** `sustancias` sale de la regulación a un núcleo químico con la química de la molécula (fórmula, peso, SMILES, InChIKey, CID de PubChem); la composición, con cabecera y líneas; los datos por fuente pasan a `afirmaciones`, con tabla hija para las listas, condición en columnas, valor original y convertido y `derivada_de`; tus cambios y tu composición, en tablas gemelas de las del glosario; `tandas` con `tanda_id` en cada fila del glosario; `fusionado_en`; `clave_identidad` única; `enmiendas` y `categorias_ifra` como tablas; alérgenos por entradas y sustancias; `informes_ifra` con la foto de lo usado; la composición es la del producto (o de tu frasco) tal como está y la dilución es informativa; puros y naturales dentro de `materiales`, con comprobación por tipo; fuera las tablas de mezcla y `mis_mezclas`; la mezcla lleva `empresa_id` en `materiales`; acordes y «no lo tengo» como materiales tuyos, «no lo tengo» oculto y convertido en la misma fila al comprarlo; la fórmula lleva categoría, enmienda y concentración en producto (lo primero, porque hoy el motor solo calcula la categoría 4).
- **Decidido, los abiertos:** una sola `vocabularios` con clave (lista, id), `padre_id` y `color` (A11); nombre químico en la identidad y comercial en el producto, los dos buscables (A9); las cifras siguen como están: `numeric` en Postgres, texto en el móvil y fracción exacta en el motor, nunca leídas como decimal (A3, propuesta de la sesión frente a los enteros escalados de la v2); la ficha es una tabla que escribe el script y al móvil bajan la ficha, la composición resuelta, la regulación en uso y lo tuyo.
- **Aprobado con comprobación pendiente:** la regla contra el doble cómputo (dentro de un estándar, si el material entra por su CAS, sus constituyentes no suman a ese estándar), a contrastar con la guía de IFRA, F-001 y los 15 casos al construir el motor (A7); las familias en dos niveles con el general como suma de sus hijas, a probar con datos antes de fijarla (A10).
- **Abierto:** si un aceite con entrada propia de alérgeno se declara además por sus constituyentes; hay que leer el anexo del reglamento 2023/1545, que desde la sesión no se pudo abrir (A8). La escala de potencia sigue sin propuesta.
- **La evaluación de la radiografía v2** (2026-10-22, 00:09), que pasó el usuario, encontró tres fallos y cinco puntos más. Corregidos como **propuesta de la sesión**: la ficha va por material y producto, con la composición resuelta en una tabla nueva, `ficha_composicion`, que baja al móvil (si no, un frasco de Galaxolide al 50 % en IPM contaba el doble de Galaxolide); bajan también `productos`, `identificadores`, `atributos`, `escalas` y `topes_fabricante`; las columnas de vocabulario se unen por (lista, id) y las listas cortas son valores comprobados; `atributos` enseña sus columnas; `familia_principal` apunta al vocabulario; `alergenos_entradas` gana `condicion`. Quedan 47 tablas y una vista. **Decidido (17:16, tarjeta «¿La ★ de un dato va por material o por material y producto?», opción «Por material y producto»):** una ★ genérica por material y otra por cada producto con datos propios, con un índice único NULLS NOT DISTINCT (Postgres 17); la ficha de tu frasco toma la de su producto y, si falta, la genérica. El punto que pedía guardar las fracciones en partes por mil millones no se aplica: A3 se decidió con la propuesta de la sesión.

**El sistema nuevo, escrito** (2026-10-22). **Literal** (17:17): «vale ahora si considero ya hacer en nuevo sistema de materiales para ya, con una referencia clara que explique como funciona y finalmente se importara todo el scrapd de perfumate a ver como resulta».

- **Hecho:** lo común del esquema, en 33 tablas en un esquema de Postgres aparte, `common`, al lado de las de hoy, que no se tocan; la carga por tandas (`npm run datos:cargar-comun`) y la ficha que escribe el script. Referencia: `sistema-materiales.md`. Tanda 20 (la base: IFRA y tus familias reordenados) y tanda 21 (PerfuMate), **sin aprobar**; cómo resulta, en `migracion-v3/tandas/21-perfumate/resultado.md`.
- **Propuesta de la sesión, sin confirmar:** las tablas con nombre en inglés (el código va en inglés); si un material tiene una sola entrada en una fuente, lo que dice es del material aunque nombre un proveedor; las familias de PerfuMate bajo tus nueve según lo que cubre cada una en tu paleta; la especie de un natural, leída de sus sinónimos en latín o del anexo de IFRA; la ★ cuando hay una sola afirmación o todas concuerdan, y «en disputa» si no.

## V3-71 · Un idioma estándar, el inglés, para la app y sus datos; las familias, como las da cada fuente (decidida por el usuario el 2026-10-22)

**Respuesta literal** (orko kill, 2026-10-22 18:20):

> vale una cosa mas importante que no mencione tanto los materiales como la app en general las familias y demas tienene que tener un estandar de idioma sino luego da mucho problema, todo el texto de la app al ingles, lo sacado de perfumate tambien. luego en cuanto al modelo de materiales perfecto de momento guardamos las familias como hace en la fuente original cuando haya mas fuentes se acabara mirando cuantas se tienene que estandarizar en la misma y tambien si vale la pena simplificarlas en menor cantidad de tipos, de la misma manera que se paso de los 20+ tipos de FIG a los 7 tipos de la app en cualquier caso la traduccion de las familias pasa a luego la traduccion del idioma ahora y cuando este todo el estandar listo se mira de mudar todo al sistema

**Lectura** (la sesión, para que la confirmes):

- **El idioma estándar es el inglés**, para los datos (familias, vocabularios, atributos, descripciones) y para el texto de la app (la interfaz). Lo de PerfuMate entra tal como viene, en inglés. Cambia la regla de `v3/CLAUDE.md` («la interfaz, en español»). La documentación y la conversación siguen en español.
- **Las familias se guardan como las da la fuente**: las de PerfuMate son términos suyos, sin ponerlas bajo tus nueve. Cuando haya más fuentes, se verá cuáles se unen y si se simplifican en menos tipos (como de los más de 20 del FIG a los de la app). Eso deja abierta A10 (familias en dos niveles).
- **Primero, la traducción de la app; después, la estandarización de las familias; cuando el estándar esté listo, se muda todo al sistema nuevo** (lo de la app actual y tus datos).
- **Propuesta de la sesión:** tus nueve familias de la paleta (V3-38) no entran de momento en la lista común de familias del sistema nuevo; siguen en la app actual con su color. Tus propios nombres (el de un material tuyo, una nota, una fórmula) no se traducen: son tuyos.

## V3-72 · El orbe del material: una firma visual por material, en las listas y al frente de la ficha (propuesta de la sesión, 2026-10-22; prototipo, sin confirmar)

**Palabras literales del usuario** (orko kill, 2026-10-22, en el hilo de la auditoría de diseño):

> New feature, as a prototype: the material orb. It replaces the family pie chart on list rows and leads the material sheet (F-13 L3 on the V3-70 sheet).

> Before building beyond the prototype, record the orb as decision V3-n with the owner's words.

Y, recogido en la hoja de elecciones de la auditoría (designVault, `00-inbox/research/2026-10-22-perfumeria-audit-picks.md`, §4): «esto también sirve de guía a cómo hacer las fichas de materiales de una mejor manera, no como los listados de ahora que hay en la app, que son una tabla con letras».

**Lectura** (la sesión, para que la confirmes):

- **Qué es:** cada material tiene un orbe en un marco oscuro. Sus colores son tus nueve familias (V3-38), nunca el código de color de PerfuMate; la densidad del color, la potencia; el halo en el marco, la difusión; la luz de dentro, la luminosidad; el contorno, el tipo (puro = esfera; natural = borde orgánico; absoluto o resinoide = más); el peso, la nota; la deriva, la duración en tira (solo en la ficha).
- **Reglas:** lo desconocido nunca vale cero (sin dato, el orbe queda neutro y la ficha dice «no data»); el orbe es decorativo (`aria-hidden`) y lo que dibuja también se dice en texto; IFRA y seguridad nunca van en el orbe; en las catas, solo después de revelar el nombre.
- **Prototipo hecho** (rama `claude/design-audit-fixes`): el código del kit de la bóveda copiado en `v3/src/glossary/orb/` (sin importar nada de la bóveda); una imagen fija en la esquina de cada tarjeta del glosario y el orbe animado al frente de la ficha, con lo que dibuja en texto al lado. Lee los campos de hoy del glosario (familia, fuerza por rango, tipo, nivel, tenacidad) en un solo sitio, `fromCatalog.ts`, que pasará a leer las fichas de V3-70.
- **Abierto, para el usuario:** cómo se reparten las 24 familias de PerfuMate entre los nueve colores (V3-71 las guarda como las da la fuente) y de dónde sale la luminosidad (una marca de descriptor, como limpio, almizclado o aldehídico, o un valor tuyo por material). Hasta entonces el orbe no dibuja luminosidad ni difusión (la difusión de hoy es texto libre).
- **El orbe en la tarjeta, al revés (2026-10-23).** Palabras literales del usuario: «for the orb i think the other way around works better the orb in big size and on the corner overlapping hte orb the abreviation, or maybe even inside the orb on black letter the abrebiation as if it were written over the orb». Hecho, a prueba: el orbe ocupa el sitio del icono (96 px, sobre el blanco de la tarjeta, sin marco oscuro) y la abreviatura va escrita encima. Las letras son negras donde el orbe es lo bastante claro para 4,5:1; si no, blancas, y con un borde suave cuando ninguna llega en todo el orbe (`orb/orbInk.ts`, medido sobre la imagen pintada). En el glosario de prueba, 57 de 60 salen negras sin borde. «Lo tengo» pasa a ser un anillo del color de la familia; las iniciales (sin abreviatura), en cursiva. La otra opción, la abreviatura en una etiqueta en la esquina del orbe, se enseñó en captura y no se construyó.
- **No se construye más allá del prototipo** hasta que confirmes esta decisión.
- **Cambiado por V3-73 (2026-10-23):** las letras encima del orbe se quitan; el orbe va enmarcado, con el texto al lado.

## V3-73 · El rediseño «Molecule poster»: tokens, barra lateral, el orbe enmarcado y el banco en una sola página (decidida por el usuario el 2026-10-23)

**Palabras literales del usuario** (2026-10-23):

Sobre la barra de añadir (02:17):

> en la parte de las diluciones registradas claramente no son usables las pestañas estan mal puestas y creo que la mejor solucion es que apareciaran en botones al seleccionar los materiales de manera clara las diluciones en las que esta el materialcon la opcion solo de puro y la de escoger la dilucion con numeros aqui por ejmplo los principos de diseño se caen deberia estar a la derechel numero del peso 10% y debajo puro, a la derecha de eso para selecionar dos botones de las diluciones que tienes si hay mas un desplegable, un + a la derecha que te mande a crear una nueva dilucion si quieres hacer una nueva, a la derecha de eso el selector de diluyentes con opciones que permitan añadir la cantidadd de diluyentes que tiene la mezcla, y luego a la derecha el boton de agrgar, el tema de la estrella quizas ya sobra porque se dan de alta las diluciones que tienes que ya es un sistema mejor que la estrella... todo esto son cosas que con uso de referentes y principios de diseño en el vault la auditoria deberia cazar para temas de usabilidad....

Lo elegido en el prototipo del rediseño (03:20):

> Direction: Molecule poster · Type: Atkinson Hyperlegible Next · Navigation: Sidebar · Density: Comfortable · Orb on cards: Framed, text beside
> lo unico es que el verde de este formato no me acaba de gustar pero esta bien de mometno esto si es un upgrade drastico lo del color se puede dejar pasar y albunos otros upgrades tambien pueden venir pero de momento subit esto a todo mejoraria mucho
> […]
> las letras encima al menos por ahora no quedan bien asi que se queda marco
> luz por descriptores me gusta al final hay algunos que claramente les pega la luz y otros que no por ejemplo si es difusivo y algo como ethylin brassylate pues me cuadra que la tenga, aldehidico quizas tambien,,, hay que ver que parametro cuadra mas, dicho esto son las cosas mas nitpicking en realidad yo diria que prioridad es navegacion distribucion de espacios como se ve usabilidad... es lo que prima ahora

El banco (03:59):

> history si que quiero conservar el feature de antes donde salen los agregadosa abajo, en cuanto a composicion hay cosas que no se pueden perder aunque cambie la distribucion como el boton de añarid un material que ya esta en la composicion […]
> lo de usual use y material y demas creo que deberia quedarse solo en lo que adjunto tercera captura y vivir debajo del selector de materiales peara ver el usual use mientras agregas incluso en el movil, entoces la fila de history ocmo hasta ahora y en el movil se queda flotando en la parte de debajo de la pantalla aun cuando scrolleas, la parte de history se quita de lo azul y va a lo rojo la de los porcentajes de materiales debajo de la tabla de busqueda para que cuando pones la cantidad veas como se ajusta al uso y la parte de material en general sobra asi que lo azul queda solo charts y futuramente pondre el odor map que diseñe

Las familias (04:01): «lo de las familias on hold se resuelve mas adelante».

Portarlo (10:21): «seria ideal si puedes de momento portar todo el prototipo del revamp a la app y luego si hay mas cambios o retoques se llevan, esto ya seria un upggrade que ya queiro tener y todo lo nuevo se acabara haciendo a futuro».

**Lectura** (la sesión, para que la confirmes):

- **Estilo:** dirección «Molecule poster», letra Atkinson Hyperlegible Next (las cifras, en Geist Mono), navegación en barra lateral, densidad cómoda. Los valores salen de la bóveda de diseño (designVault, `50-tokens/products/perfumeria.json`, D-0010; antes D-0005) y la v3 tiene su copia en `src/theme/tokens.css`. **El verde del acento es provisional.**
- **El orbe va enmarcado, con el texto al lado:** cambia V3-72 (se quitan las letras encima del orbe; `orbInk.ts` desaparece). La luz por descriptores gusta; qué parámetro la da sigue abierto.
- **Las familias, en espera** (cómo van las de las fuentes en los colores).
- **La barra de añadir**, de izquierda a derecha: material; cantidad; el % de la dilución con «Puro» debajo; tus diluciones del material como dos botones y «Más» si hay más; un «+» para una dilución nueva; los diluyentes, con «+ Diluyente» para los que tenga la mezcla; «Añadir». **Sin estrella.**
- **El banco:** el historial sigue abajo, como estaba, y en el móvil flota abajo al desplazarse. La composición conserva «añadir otra vez» y lo demás. Lo que lleva la fórmula del material, su margen IFRA y su uso habitual viven bajo el selector de material, en vivo mientras se escribe la cantidad, también en el móvil. La tarjeta del material sale; la columna lateral, solo gráficos (con el veredicto de IFRA) y un hueco para tu mapa olfativo.
- **Hecho** (rama `claude/revamp-molecule-poster`, sin fusionar ni publicar): tokens y letra; barra lateral (se pliega; plegada en el banco) y, en el teléfono, la barra de abajo de F-03; Inicio con cifras grandes; Materiales con el orbe enmarcado y filtros en píldoras; la ficha con el orbe vivo y cuatro datos (familia, fuerza, duración en tira, nota); Formulación con la lista de bancos y el banco abierto al lado; Diluciones con la lista y el frasco al lado; Catas a todo el ancho; el banco en una sola página (cabecera, frasco y gramos en una fila, barra de añadir, composición y detalle de IFRA al lado del veredicto y los gráficos, historial fijo abajo) y los orbes en la composición, el historial y la barra.
- **Propuesta de la sesión:** el «+» de dilución abre «Diluciones · nueva» con el material elegido; el frasco y sus gramos, en una fila bajo la cabecera (el prototipo no los tenía); el detalle de IFRA, bajo la composición. En el teléfono se queda la barra de abajo de la auditoría (F-03), no la del prototipo.
- **Cambiado por V3-75 (2026-10-24):** el acento ya no es el verde provisional: es la tinta, y el color queda para las familias.
- **Cambiado por V3-76 (2026-10-24):** las familias dejan de estar en espera: son diez, con Gourmand.

## V3-74 · «Fórmula como material» abre una ventana con todas las fórmulas de Formulación (decidida por el usuario el 2026-10-23)

**Respuesta literal** (2026-10-23, al no encontrar su acorde de fondo de Wangan desde el banco de Guidance):

> no sepor que no va bien lo de importar no me deja importar aFondo mira para que el boton de imoratar te deje seleccionar desde una ventana que te abra lo de formulacion

**Lectura** (de la sesión):

1. El fondo no salía porque V3-19 (punto 3) solo deja usar las fórmulas del propio banco y los acordes marcados de los demás, y el fondo vive sin marcar en el banco de Wangan.
2. **La ventana de «Fórmula como material…» enseña todas las fórmulas de todos los bancos**, agrupadas por banco (el actual primero), con un buscador por fórmula o banco. Elegir una sin guardar como material la guarda tal como está, como hasta ahora.
3. **Propuesta de la sesión:** la búsqueda de la barra de añadir sigue como dice V3-19 (su banco y los acordes), para que los bancos no hagan ruido al pesar. La ventana es la puerta explícita a lo de los demás. Cambia V3-19, punto 3, solo para esa ventana.

## V3-75 · La pasada de la bóveda del 2026-10-24: tus elecciones sobre la v3 publicada (decidida por el usuario el 2026-10-24)

**Palabras literales del usuario** (2026-10-24, en el hilo de la bóveda de diseño):

Lo elegido en la maqueta de decisiones (19:27):

> D1-pad · D2-button · D3-toast · D4-skeleton · D5-read16 · D6-ink · D7-wheel · D8-strip | fixes: tabs, play | look: mol/atk/side/comfy/ten

El historial (19:30):

> solo que para history hay que buscar 2 cosas por un lado que verticalmente ocupe menos y por otro lado que se vea mas unido como uuna lineaya sea por puntos abajo o algo asi, toma referencia el espacio y la distribucion de como estaba en la app v2 para lo que al espacio y donde estan los materiales se refiere history puede ir ala altura de materiales el play tambien y el recuento de cambios en un cuadrito a la derecha de manera que todo ocupe lo mismo que el espacio en vvertical que ocupan el propio hsitorial

Llevarlo a la app (19:46), tras preguntarle si aceptaba la regla del color (designVault D-0008):

> si acepto de momento el revamp puedes llevarlo a cabo ya? empezarlo

**Lectura** (la sesión, para que la confirmes). El informe es `design-audits/2026-10-24-perfumate-v3-vault-pass.md` del proyecto; la maqueta construida, claude.ai/artifact/5TiLmWrmfj7YcJ9Z9133Cx.

- **El historial del banco, en una fila** (D1 y tu mensaje de las 19:30): 72 px de alto; ▶ a la izquierda; los pasos unidos por una línea, con un punto debajo de cada uno, relleno hasta el paso que miras y hueco después; el recuento en un cuadrito a la derecha. El foco del teclado ya no queda debajo del historial.
- **El acento es la tinta** (D6): el color queda para las familias, y botones, selección, foco y errores van en tinta (designVault D-0008, aceptada). Cierra «el verde del acento es provisional» de V3-73.
- **Leer a 16 px** (D5): la ficha del material y las notas de una cata.
- **Los cuatro recuentos de Inicio, en una franja** (D8): un panel con líneas finas entre ellos.
- **Quitar una línea del banco y archivar un frasco lo dicen, con «Undo»** (D3): el aviso se queda hasta cerrarlo; en el banco dura mientras quitar esa línea sea el último cambio, y en Diluciones saca el frasco del archivo.
- **Las pestañas de Catas responden a las flechas, Inicio y Fin** (arreglo «tabs»), como ya hacían Materiales y la biblioteca.
- **Sin cambio en la app:** D2 (la fila de la composición ya se abre con un botón), «play» (▶ ya mide 44 px en la app) y D7 (el orden de las familias en los filtros sigue el de la paleta, V3-38). El aspecto («look») es el de V3-73. «ten» (diez familias en la maqueta) se leyó aquí como «en espera»; lo cambia V3-76.
- **Siguiente:** D4, los estados de carga (esqueleto), primer uso y error de cada pantalla, en otra PR. Los errores irán en tinta con icono y palabras (D-0008); hoy son rojos.
- **Propuesta de la sesión:** el aviso es un componente propio (`src/Toast.tsx`), no el de React Aria que dice el borrador de la bóveda: añadir esa dependencia sería una decisión nueva. Las teclas de las pestañas son una función con pruebas (`src/tabs.ts`) que comparten las tres pantallas.

## V3-76 · Diez familias: Gourmand, la décima (decidida por el usuario el 2026-10-24)

**Palabras literales del usuario** (2026-10-24, en el hilo de la bóveda de diseño), lo elegido en la maqueta del rediseño (21:06):

> Direction: Molecule poster · Type: Atkinson Hyperlegible Next · Navigation: Sidebar · Density: Comfortable · Families: Ten families (Gourmand)

Lo había marcado a las 19:27 («look: mol/atk/side/comfy/ten», V3-75). La maqueta y sus opciones están en la bóveda de diseño (`00-inbox/research/2026-10-23-perfumeria-revamp.md`, §9, «Families, v2»), con las notas que dio el usuario el 2026-10-23, traducidas al inglés: el ámbar, a Animal; Gourmand y Sweet en Frutal le sonaban raros; Especiado no casa con el ámbar ni con lo resinoso.

**Lectura** (la sesión, para que la confirmes):

- **Las familias cerradas son diez:** las nueve de P48 y **Gourmand**, la última. Es la opción A de la maqueta. Cierra «las familias, en espera» de V3-73.
- **Qué entra en cada una** cambia en tres: Frutal deja «gourmand»; Especiado deja balsámico y ámbar (le quedan especiado y anisado); Animal gana el ámbar. Gourmand cubre vainilla, caramelo, balsámico, cremoso y azucarado.
- **Su color, el de la maqueta:** `#d4a373` en claro y `#b8875a` en oscuro. Sus letras se oscurecen hasta 4,5:1, como las de las otras familias (`textColourOf`).
- **La app ya admite la décima familia:** la lista de familias, las de las catas, sus nombres y la base de datos (migración `20261024211431_ten_families.sql`, que hay que aplicar en local y en la nube).
- **La tanda 22** (`migracion-v3/tanda-22-diez-familias.ts`) añade Gourmand a la paleta y cambia de familia 14 materiales comunes de Frutal y Especiado, por lo que dice su matiz (`family_detail`): 7 a Gourmand, 4 a Animal, 2 a Transformado y el olíbano a Amaderado. Tu versión de cada uno hereda la familia nueva. Cuatro de otras familias cuyo matiz dice gourmand o cumarínico (cacao, miel, Vinyl Sulfurol y haba tonka) no cambian: son para que decidas tú.
- **Aprobada** (2026-10-24, en la tarjeta del hilo: «Aprobar», a «¿Apruebo la tanda 22, con Gourmand en la paleta y los 14 cambios de familia?»): la paleta de `v3/datos/` tiene diez familias, y los 14 materiales, su familia nueva.
- **Propuesta de la sesión:** el nombre del color, «caramelo»; la regla de la tanda 22 (lo tostado, a Transformado; el incienso, a Amaderado, como en la maqueta), y que no toque los materiales de las otras siete familias.

## V3-77 · El árbol de versiones de cada banco, a la derecha de sus fórmulas (pedida por el usuario el 2026-10-26; la forma, propuesta de la sesión, sin confirmar)

**Palabras literales del usuario** (2026-10-26, en el hilo del proyecto, con una captura de Formulación y el hueco a la derecha de la lista de fórmulas marcado en azul):

> ahora hay una cosa que quiero hacer para el control de versiones de las formulas en la parte de la derecha hay un espacio que viene bien para hacer la parte de control de versiones lo ideal seria que funcionara de la siguiente manera, al crear una formormula sale un nodo, si se quiere versionar te sale unos nodos a raiz del nodo del que se versiono, entnves en el espacio de la derecha tiene que haber un sistema en el que se vea cada formula como un nodo y se pueda ver de donde heredan cada una asi tienes el historail de como has ido haiendo los cambios entre formulas

**Lectura** (la sesión, para que la confirmes):

- **Al lado de las fórmulas del banco abierto, un panel «Versions»:** cada fórmula es un nodo, y cada versión cuelga del nodo de la fórmula de la que se guardó (`formulas.parent_id`, P44). No cambia el modelo: «Guardar como» → «una versión nueva de esta fórmula» ya apuntaba de cuál sale cada una (V3-19: nace en el banco de su madre).
- **Cada árbol crece hacia abajo**, de la primera fórmula a sus últimas versiones; las hermanas, de izquierda a derecha por fecha (la más antigua primero), porque el árbol es la historia. La madre, centrada sobre sus versiones, y las ramas tan juntas como dejan sus niveles, para que una historia larga no ensanche el árbol. Cada nodo dice el nombre, la fecha y sus marcadores (acorde, perfume acabado).
- **Los árboles del banco, uno al lado de otro, en filas tan anchas como el panel**, en el orden de la lista (por nombre); uno más ancho que el panel va solo en su fila y se desplaza de lado dentro del panel, nunca la página.
- **Señalar una fórmula, en la lista o en el árbol, ilumina su línea** hasta la primera; su fila y su nodo se marcan juntos. Pulsar un nodo, o Intro, abre la fórmula en el banco, como su fila.
- **Con el teclado**, el árbol es uno solo (patrón «tree view» de ARIA): abajo y arriba recorren los nodos en orden de lectura, derecha va a la primera versión, izquierda a la madre, Inicio y Fin a los extremos.
- **Una versión cuya madre no está en la lista** (borrada, en otro banco o fuera de la búsqueda) empieza su propio árbol: no se esconde.
- **Donde no cabe al lado** (un banco de menos de 46 rem de ancho: el portátil estrecho y el móvil), el árbol va debajo de la lista.
- **Propuesta de la sesión:** con el árbol al lado, la lista sangra las versiones un solo paso (el árbol ya enseña las generaciones; debajo, la lista sangra como antes); los nombres largos se cortan en el nodo (entero al señalarlo y en la lista). Código: `v3/src/formulation/versionTree.ts` (la disposición, con pruebas) y `VersionTree.tsx`. Una primera prueba hecha en tu PC (rama `claude/project-thread-3v0ial`) queda sustituida por esta.

## V3-78 · Las funciones de PerfuMate: qué entra y con qué matices (decidida por el usuario el 2026-10-26)

**Palabras literales del usuario** (2026-10-26), sobre el vídeo que grabó recorriendo PerfuMate:

> visualmente: casi nada, es lo que mas discrepo con la app simplemente no me gusta nada visualmente, es identificar key features de la app y yo te digo si me gustan para la mia o no

Sobre la lista F1–F23 (`funciones-perfumate.md`): «todas las mencionadas a continuacion ahora las matizamos, el resto pasan» (F4, F9, F12–F17, F19, F22, F23), y a la pregunta de qué es «pasan», «Entran tal cual».

> el mapa visual en todo caso seria mejorar lo que hacen ahora los orbes hay que iterar para que sean no solo visualmente atractivos sino mas legibles, no quieroun mapa de tarta pero si quiero que sea legible
> lo de coste por linea simplement no
> ficha falta impactyo y horas
> todo lo que tiene que ver con frascos hay que establecer un sistema de frascos y diluciones diferentes establecer que informacion va al frasco y que informacion va al material [...] tambien se pueden separar en 2 niveles materiales (general vinculado a CAS y extaido del glosario), (especificaciones) procedencia fabricante y la capacidad de cambiar los alergenos o añadir uno nuevo si es necesario, y por otro nivel diluciones, ahi solo convivven datos de % de material y de % de solvente/solventes...
> la dilucion lo bueno de esa calculadora no es que se ponga en el stock sino que es muy practicaporque es un pop up

Sobre los casos de la dilución: «puede convivir tambien las dos que propones, la de que haya una opcion de partir con un material diluido (desde neat a cada una de las diluciones ya dadas de alta para el material seleccionado), y que tambien puedas poner la cantidad total si prefieres contarlo del reves». Sobre el stock: «no me gusta que haya un stock general todo vinculado simplemente se que estara fallando todo el rato y habra muchas coasa que no se tengan en cuenta, lo que si que me gusta es poder dar de alta materiales como Running low, o incluso hacer una "shopping list " de materiales que tienes o que no tienes, de manera que si te faltan para alguna receta durante el momento de uso se queden guardados.»

**Lectura** (la sesión, para que la confirmes):

- **Lo visual de PerfuMate no se toma.** Entran tal cual F1, F2, F3, F5, F6, F7, F8, F10, F11, F18, F20 y F21. **F9, el coste por línea, no entra.**
- **F4:** sin tarta; el perfil se ve en los orbes (V3-72, V3-73), que hay que iterar para que se lean.
- **F12:** la ficha gana el impacto y las horas en tira, con su fuente.
- **F13–F15:** primero, el sistema de frascos y diluciones. Dos niveles: el material (lo general, por CAS y del glosario, y su especificación: procedencia, fabricante, alérgenos cambiados o añadidos) y la dilución (solo % de material y de cada disolvente). Abierto: si un cambio de composición, origen o fabricante es otra especificación o va en un frasco. Toca V3-67 y V3-70.
- **F16:** sin stock general. Sí: «se acaba» a mano y una lista de la compra, que guarda lo que falta para una receta al usarla.
- **F17:** una ventana emergente rápida que no resta de ningún stock, con cuatro maneras: dar de alta una dilución hecha; desde lo pesado de material (con pesos de ejemplo en gris); partiendo de puro o de una dilución dada de alta; y desde la cantidad total.
- **Pendientes de matizar:** F19 (importar), F22 (asistente) y F23 (exportar).

**Más del usuario** (2026-10-26), sobre la lista de la compra y el orden:

> este ultimo featuer no tiene que ser extremadamente visible o opacante solo en un apartado de Usuaraio o algo asi tienes una opcion que es consultar shopping list y ahi estan todos los que quieres comprar desde la propia sopping list puedes exportarlos o ya añadirlos como material tuyo si los has comprado ya. lo de perfil olfativo es lo mas bajo de prioridad es upgrade de sistema o visuales que ya esxiste lo de frascos y dilucion lo mas util de entrada, mejorar la interfaz con el registro de diluciones tambien es una parte importante

- **La lista de la compra, discreta:** en un apartado de usuario, como «Consultar la lista de la compra». Desde ella se exporta, o se pasa un material a «tuyo» cuando ya lo has comprado.
- **Prioridad:** primero, los frascos y las diluciones (el sistema de F13–F15 y la ventana de F17), con la interfaz del registro de diluciones mejorada; el perfil olfativo (F4), lo último: mejora algo que ya existe.

## V3-79 · Tu material y tus diluciones: dos niveles, la lista de la compra, la ventana de dilución y el registro en rejilla (decidida por el usuario el 2026-10-26; desarrolla V3-78, cambia V3-67 en la ventana y el registro; **cambiada por V3-96** en la rejilla, el buscador y la ventana anclada de «Diluciones»)

**Palabras del usuario** (2026-10-26). Las cuatro primeras, eligiendo una opción en las tarjetas de la sesión:

1. A «Cuando algo cambia (otro fabricante, otra procedencia u otro lote con un GC-MS distinto), ¿dónde va?», eligió **«Especificación nueva (Recomendada)»**.
2. A «¿Qué se apunta en la lista de la compra y cómo pasa a ser tuyo?», eligió **«Material del glosario (Recomendada)»**.
3. A los campos de la especificación sin stock ni precio, eligió **«Así (Recomendada)»**.
4. A la ventana «Nueva dilución» con los cuatro casos de F17 juntos, eligió **«Así (Recomendada)»**, con el esquema que se le enseñó.

Sobre el registro de diluciones, con tres capturas (la lista de «Diluciones», la rejilla de Materiales y los frascos de PerfuMate):

> yo pondria que directmante desde el menu se pueda hacer la dilucion, ya esta el panel del pop up docked en este UI, a la derecha parte de arriba, por otro lado lo de buscar sigue ahi y los materiales asi en lista se ven ilegibles totalmennte yo diria que quizas con un grid quedaria mejor se puede sacar la distribucion del de los materiales pero sin necesidad de poner tanta informacion, con que salga los nombres la visualizacin del material luego las diluciones como en este ejemplo, eso si no hace falta que salga neat
> repetir dilucion? no hay stock son informacion no material, no se acaba
> la ventana que se abre en otros paneles en diluciones existe pero dockeada en la parte superior derecha

**Lectura** (la sesión, para que la confirmes):

- **Dos niveles.** Tu **especificación** de un material del glosario, y sus **diluciones**. Cada variación (otro fabricante, otra procedencia, otro lote con otro GC-MS) es otra especificación del mismo material, y «hacer otra a partir de esta» la copia. El lote es un campo.
- **La especificación** lleva: material y producto del glosario, nombre, abreviatura, procedencia (país y región), proveedor, url de la tienda, lote, fecha de compra, pureza y estado (en uso, se acaba, agotado, archivado). Encima, tus alérgenos y tu composición, tus documentos (GC-MS, certificado IFRA, ficha de seguridad) y tus topes. **Sin cantidad ni precio** (V3-78: sin stock y sin coste). Es la tabla `mis_materiales` de la radiografía sin esos dos campos (propuesta de la sesión, sobre la radiografía de V3-70).
- **La dilución** guarda solo lo de V3-67: de qué especificación sale, sus diluyentes (cada uno un material), lo pesado (de donde sale la cifra exacta) y, si sale de otra, cuál. Es información, no un material: no se acaba ni se repite.
- **La lista de la compra** apunta materiales del glosario, con producto o tienda y una nota si quieres. Si te falta un material mientras usas una receta, se apunta solo y dice de qué fórmula sale. «Ya lo tengo» crea tu especificación con eso relleno y lo quita de la lista. «No lo tengo» deja de ser un estado. Va discreta, en un apartado de usuario (V3-78).
- **La ventana «Nueva dilución»:** material (tu especificación); desde (puro o una dilución dada de alta); % objetivo; diluyentes con «+ diluyente»; pesos de ejemplo en gris (1 g y 10 g); «material pesado» o «total», y cada uno calcula el otro; lo pesado de verdad, opcional, da la cifra exacta; «Guardar sin pesos» y «Guardar con lo pesado».
- **En «Diluciones»**, la ventana va anclada arriba a la derecha y se diluye desde ahí; en los demás paneles, emergente. El buscador se queda. **La lista pasa a rejilla**, con la distribución de la de Materiales y menos datos: el orbe, el nombre y debajo una pastilla por dilución («10 % in DPG»). Sin pastilla de «puro».
- **Por preguntar:** qué hace la pastilla al tocarla (abrir la dilución para corregir sus pesos o archivarla, V3-67).

## V3-80 · Las funciones de PerfuMate que faltaban: importar, el asistente y exportar (decidida por el usuario el 2026-10-26; cierra V3-78)

**Palabras literales del usuario** (2026-10-26):

F19, importar: «basicamente una hoja de calculo que te deja en un list», y a la pregunta de si es una lista para revisar o la lista de la compra: «la 1, una lista para revisar y confirmar».

F22, el asistente:

> de momento no me gusta la idea del asistente porque lo veo como gimmivky i en general el recibimineto de una ia rara ajena a tu app de formulacion no parece prometedor, mientras si que valoro la idea de que sugerimientos podrian ir bien de momento dejamos todo esto fuera cuando la app este acabada se puede hablar de estas commodities

F23, exportar, a las opciones (1 fórmulas legibles, 2 tus materiales, 3 sugerir correcciones, 4 más adelante):

> la 1 y la 2 de momento, quizas estaria bien dos posibilidades exportar glossario que te lo exporte mas elegante como si vieses todos tus materiales en la app y te genere un pdf de todoos los materiales con su icono y info principal y diluciones (que ocupe mas o menos como en la app), y luego otro que sea una tabla con entradas para los materiales las diluciones el fabricante... toda la info relevante de los materiales pero mas low level solo datos

**Lectura** (la sesión, para que la confirmes):

- **F19, importar: solo una hoja de cálculo.** Pegas o subes un CSV con tus materiales; cada fila queda en una **lista para revisar**, con lo que la app encuentra en el glosario («encontrado», «dudoso», «no está»), y tú confirmas cuáles pasan a tus materiales con «lo tengo». Sin kits de inicio, sin adelantar el alta a mano (V3-70 la deja para después del sistema de datos) y sin importar fórmulas.
- **F22, el asistente: no entra.** Tampoco las sugerencias por ahora, aunque se valoran; se hablará de estos extras cuando la app esté acabada (en `docs/a-futuro.md`).
- **F23, exportar: tus fórmulas y tus materiales.**
  - **Tus fórmulas, legibles:** propuesta de la sesión, una fórmula en CSV o PDF con material, gramos, % y diluciones, y la hoja de pesada de V3-55.
  - **Tus materiales, de dos maneras:** un **PDF del glosario «elegante»**, como se ven en la app (el orbe, la información principal y las diluciones de cada material, ocupando más o menos lo que en la app), y una **tabla «solo datos»** con los materiales, sus diluciones, el fabricante y el resto de lo relevante.
  - **No entran:** sugerir correcciones al glosario ni contribuir documentos.

## V3-81 · F12, la ficha: el impacto es la fuerza, y cada cifra lleva su fuente (decidida por el usuario el 2026-10-27)

**Cambiada por V3-86** (2026-10-29): la fuente de cada cifra se lee al final de la ficha, plegada, por la marca que lleva la cifra.

**Pregunta de la sesión** (2026-10-27): la cabecera de la ficha (V3-73) ya enseña la fuerza y la duración en tira en horas; lo que no enseña es la fuente al lado de cada cifra, y la fuerza no tiene columna de fuente. Cuando dijiste «ficha falta impacto y horas» (V3-78), ¿a qué te referías? Opciones: faltaba la fuente; el impacto es otra cifra (1–10, como PerfuMate); el impacto a lo largo del tiempo (la evolución); no lo veía en tu app.

**Respuesta literal del usuario:** «Faltaba la fuente».

**Lectura** (la sesión, para que la confirmes):

- **El impacto es la fuerza** que ya tiene el material (low, medium, high, very high). No se añade otra cifra.
- **La fuerza y las horas en tira llevan su fuente** en la cabecera de la ficha. La fuerza gana la columna `strength_source`, como `tenacity_source`; la rellena una tanda con el origen citado de cada valor (el laboratorio o la web). Sin fuente, la cifra se sigue enseñando y la fuente dice «no lo dice».

## V3-82 · Lo extraído de PerfuMate no se corrige con el laboratorio: el laboratorio solo completa lo que falta (decidida por el usuario el 2026-10-27)

**Literal del usuario** (2026-10-27, tras aprobar la tanda 26): «pero no hay que corregit lo extraido de perfumate con lo del laboratorio solo completar si falta».

**Lectura** (la sesión, para que la confirmes):

- **Al cribar los datos para el sistema nuevo (V3-70), lo que trae PerfuMate se queda como lo trae.** Un dato del laboratorio no lo sustituye ni lo corrige.
- **El laboratorio solo rellena huecos:** un campo que PerfuMate no da se completa con el del laboratorio, con su fuente citada.
- **Otra base de datos grande, en el futuro, sí podría reescribir.** Literal (2026-10-27, a continuación): «en todo caso se si coge otra base de datos grande a futuro ahi si se pasaria por reescriptura». Lectura: si más adelante entra otra fuente grande, sus datos podrían sustituir a los que hay, con un script y por tandas que apruebas; el laboratorio sigue siendo solo para completar.
- **La tanda 26 no lo toca:** solo añadió `strength_source` a los 127 comunes que hoy usa la app (los del laboratorio, `v3/datos/materials.csv`) sin cambiar ningún valor; las tandas 20 y 21 (PerfuMate, `datos/comun/`) siguen sin aprobar y sin cambios.

## V3-83 · F21, la maceración: opcional, desde la fórmula, y en Inicio lo que macera (decidida por el usuario el 2026-10-27)

**Pregunta de la sesión:** el diario de maceración de PerfuMate (Inicio enseña los frascos que maceran y sus días) no existe en la app; opciones: en la fórmula, con revisiones a los 7, 14 y 28 días cuyas notas van a la fórmula (recomendada); un diario aparte; solo los días; fuera de momento.

**Respuesta literal del usuario** (2026-10-27): «como la uno que sea opcional puedes darle al boton de empezar a macerar en la formula o durante el mismo branching de la formula un icono con un reloj o algo que sea empezar la maceracion, luego en la home page que salga lo que se esta macerando».

**Lectura** (la sesión, para que la confirmes):

- **Opcional:** una fórmula macera solo si le das a «empezar a macerar». Se puede desde el banco (su menú) o desde la lista de versiones de Formulación, con un icono de reloj en cada fórmula.
- **Inicio enseña lo que macera:** cada fórmula con su día de maceración y la próxima revisión (días 7, 14 y 28, propuesta de la sesión); al llegar una, se avisa.
- **Las notas de cada revisión van a las notas de la fórmula (F7)**, con su día y su fecha. No hay stock ni frascos nuevos: es una fecha de inicio y, si quieres, de fin.

## V3-84 · F21, la libreta: no entra (decidida por el usuario el 2026-10-27)

**Pregunta de la sesión:** la libreta de notas sueltas de PerfuMate; en la app ya hay notas por fórmula (F7), por material y por cata. Opciones: no, ya basta (recomendada); una libreta sencilla en Inicio; notas del banco.

**Respuesta del usuario** (2026-10-27, en la tarjeta): «No, ya basta (Recomendada)».

**Lectura:** no hay libreta general. Las ideas van en las notas de la fórmula, del material o de la cata; si más adelante falta un sitio, se añade.

## V3-85 · Material u otra especificación: por identidad (decidida por el usuario el 2026-10-28; escribe la regla de la v2, V3-13, V3-70 y V3-79)

**Pregunta de la sesión:** los dos «ajenjos» del usuario huelen muy distinto (Perfumiarz: *Artemisia absinthium*; Maese Lab: *Artemisia vulgaris*). ¿Las variaciones de un natural (especie, variedad, parte, proceso, quimiotipo; bergamotas, ouds, rosas) son materiales distintos del glosario, o especificaciones y subcategorías de uno? Opciones: por identidad (recomendada); el origen también separa (un origen que cambia el olor de forma reconocida, como oud de Camboya frente a India, sería otro material); todo en especificaciones de un solo material por nombre (no recomendada: el ajenjo dulce heredaría la tuyona del otro).

**Respuesta del usuario** (2026-10-28, en la tarjeta): «Por identidad (Recomendada)». Después, al leer la etiqueta del bote de Maese Lab: «artemisa vulgaris oil», y sobre la annua del borrador: «Quitarla (Recomendada)».

**Lectura** (la sesión):

- **Otro material del glosario** cuando cambia lo que define el natural: especie, parte, proceso, tratamiento o quimiotipo declarado. Cada uno lleva su CAS, su IFRA y su perfil.
- **Otra especificación tuya** cuando solo cambia el proveedor, el origen o el lote: el mismo material, con su certificado y sus cifras de producto.
- **La categoría solo agrupa** en el buscador y puede juntar especies cercanas por su nombre común (el ajenjo y la artemisa, las rosas); no decide IFRA ni composición.
- Aplicada en las tandas 30 y 31: el «Ajenjo AE» de Maese Lab es tu especificación de la artemisa (*A. vulgaris*), no del ajenjo.

---

## V3-86 · La ficha de material enseña el material: lo interno, fuera de la vista, y las fuentes, al final y plegadas (decidida por el usuario el 2026-10-29; cambia V3-81 en dónde se lee la fuente)

**Palabras literales del usuario** (2026-10-29, en el proyecto):

> Otra cosa que he recordado de la app revisa la hoja de materiales no está necesariamente mal como tal pero audítala porque hay muchas cosas que sobran en la ficha por ejemplo pone el color y código de colores eso debería estar entre los datos del material pero interno no showcase en el material

> No ss solo esto así que haz full audit con las cosas a corregir y se pasa a la main que está corrigiendo arreglos de la app

> Por ejemplo lo de las fuentes no se si deberían estar así como están en todo caso al final abajo las fuentes con un botón que las revel pero sino se ve la descripción muy artificial

En la tarjeta del hilo de arreglos, a «¿Paso las fuentes de la ficha de material al final, plegadas tras «Ver fuentes»?», eligió **«Al final, con marca»**: «Las fuentes van juntas al final y plegadas; junto a cada cifra queda una marca pequeña que lleva a su fuente, y «sin fuente» cuando no la hay».

La revisión: `/mnt/project-files/auditoria-ficha/2026-10-29-ficha-material.md` (del proyecto, no del repo).

**Lectura** (la sesión, para que la confirmes):

- **La ficha enseña qué es el material y cómo se usa.** Lo interno sigue en el registro y en el editor, pero no en la vista: el color de la familia con sus códigos, el color fijado, la leyenda del orbe (explica el dibujo, no el material), el origen de la abreviatura, la marca de disolvente (pasa a un chip «Solvent» en la cabecera) y una categoría que se llama como el material (128 de 150).
- **Lo que dice la cabecera no se repite debajo:** nombre, tipo, abreviatura, familia, nota, fuerza y horas en tira. «Whose», solo en los tuyos; «Second-hand IFRA», solo si tiene valor.
- **Las fuentes, al final:** «See the sources (N)», plegado. Cada cifra o fila lleva un número pequeño que abre la lista en su línea: la fuerza y las horas de la cabecera, los datos físicos (una fuente para la sección), cada componente, cada regla del fabricante, cada dosis, cada descriptor, relación y perfume. Una cifra de la cabecera sin fuente sigue diciendo «Source: not stated». En la lista van también la autoridad, las notas de cada dosis, las fuentes del registro, la confianza, el diario de investigación de los comunes y en qué discrepan las fuentes (V3-17), que ya no se marca en rojo junto al valor.
- **Cambia V3-81** solo en dónde se lee la fuente: cada cifra sigue llevando la suya, por su marca.
- **Tus notas** (las de un material tuyo) no son una fuente: siguen a la vista, en «Your notes».
- **Propuesta de la sesión:** «Role» con una glosa corta («fixative · holds the rest»), no con su código.
- **Pendiente (datos, con V3-70):** los textos guardados que llevan la fuente dentro («Fraterworks: …») o un «no lo dice» como valor (§3 de la revisión) no se arreglan en la vista: se separan por script al pasar a `common`.

## V3-87 · Una dilución se llama por la cifra que pusiste; lo pesado, para los cálculos (decidida por el usuario el 2026-10-30; desarrolla V3-67)

**Literal** (orko kill, 2026-10-30, con una captura de «Dilutions»):

> error aqui de los cuadros, ademas las diluciones que se registren con el numero entero mas cercano al real, para las que yo he dado de alta, como norma general de la app se registara lo que ponga el usuario, para los diluyentes DPG es suficiente n o hace falta nombre completo en todo caso que salga en el hover de DPG

**Lectura** (de la sesión, para que la confirmes):

- **Cada dilución se ve con la cifra que pusiste** al darla de alta («al 10 %» → «10 %»). Si no pusiste ninguna, o la que pusiste no se parece a lo pesado, se ve lo pesado redondeado al entero más cercano (9,94 → 10 %). Por debajo de 0,5 % se usa la primera cifra (0,1 %, 0,01 %), para que nunca salga 0.
- **Lo pesado sigue mandando en los cálculos y en IFRA**, como dice V3-67 («el 10% es 9,97»): la cifra exacta se ve al pasar el ratón.
- **Los diluyentes, cortos** («DPG», «IPM»), con el nombre completo al pasar el ratón.
- **Las pastillas no se salen de su cuadro:** si una no cabe, se corta con «…» y se lee entera al pasar el ratón.

## V3-88 · Tus versiones que copiaban el nombre común pasan al inglés (decidida por el usuario el 2026-10-30; matiza V3-71 en tu cuenta)

**Literal** (orko kill, 2026-10-30, en la tarjeta «¿Paso al inglés los nombres de tus versiones que copian el nombre común?»):

> Sí, esos

**Lectura** (de la sesión, para que la confirmes):

- **Una versión toma el nombre del común al crearse.** Las que se crearon antes de la tanda 36 lo tomaron en español. Las que aún se llaman exactamente como el común antiguo pasan a su nombre en inglés, y el español queda entre sus otros nombres, para que el buscador las siga encontrando (tanda 37).
- **Lo que escribiste tú no se toca:** una versión que renombraste, un material tuyo que no es versión, tus notas, etiquetas y descripciones (V3-71).

## V3-89 · F6, el resumen de la fórmula, lo calcula la app con sus datos (decidida por el usuario el 2026-10-31)

**Literal** (2026-10-31, en la pregunta «F6, el resumen automático de la fórmula, está "por matizar al llegar". ¿De dónde sale el resumen?», entre «Calculado», «Escrito por una IA» y «Dejarla para más tarde»):

> Calculado (Recommended)

**Lectura** (de la sesión, para que la confirmes):

- **El resumen sale de los datos de la fórmula, no de un modelo:** funciona sin red, y cada cifra lleva su base. Va en el banco, en la columna de al lado, debajo del veredicto de IFRA, que por eso no repite.
- **Dice:** las familias (las tres mayores, «and N more» y lo que no tiene familia), qué nota pesa más (salida, corazón o fondo, por el `tier` de cada material, como la lista por notas de F3) y lo que no tiene nota. Todo, en partes de la materia aromática: los diluyentes no son familia ni nota.
- **Lo que un material no dice no se reparte:** se cuenta aparte y se nombra («3 materials without data: …», el más pesado primero). Una parte pequeña se lee «<1 %», nunca «0 %», y lo que no llega al total, «>99 %», nunca «100 %».
- **Propuesta de la sesión: la confianza.** Es la menor de las dos coberturas (cuánta masa aromática tiene familia y cuánta tiene nota): alta desde el 90 %, media desde el 60 %, baja por debajo. «Baja» va en ámbar; ninguna va en verde. Una nota «manda» solo si pesa más que cada una de las otras y las notas se conocen para al menos la mitad de la masa.
- **No cierra la puerta** a un texto en prosa más adelante: podría escribirse sobre este mismo resumen.

## V3-90 · F5, el deslizador de evaporación, con las horas en tira (decidida por el usuario el 2026-10-31)

**Literal** (2026-10-31, en la pregunta «F5, el deslizador de evaporación: la evolución por tramos está vacía en los 160 materiales comunes. ¿Con qué dato lo hago?», entre «Horas en tira», «Solo por notas» y «Esperar a la evolución»):

> Horas en tira (Recommended)

**Lectura** (de la sesión, para que la confirmes):

- **El dato es `tenacity_hours`** (V3-42: horas en tira, material puro, escala TGSC), el de tu versión o, si no lo tiene, el del común en que se basa; hoy lo tienen 103 de los 160 comunes. La evolución por tramos (V3-42) sigue vacía y no se usa.
- **El banco lo enseña como orientación** (V3-42): en su columna lateral, en el sitio del hueco «Projection by hours», un deslizador de «Just applied» a 600 h. Un material cuenta mientras no han pasado sus horas; a sus horas justas, ya no está. Moverlo no cambia la fórmula.
- **Dice:** cuántos materiales quedan y qué parte de la materia aromática eran; sus familias, sobre lo que queda; lo que ya no está, el primero en irse primero; y lo que no tiene horas, aparte, nunca dado por ido ni por presente.
- **Propuesta de la sesión:** las paradas del deslizador (0, 15 min, 30 min, 1, 2, 4, 8, 12, 24, 48, 72, 120, 168, 300 y 600 h) y el aviso, debajo, de que en una mezcla duran distinto y se apagan, no desaparecen de golpe. La tarjeta de la proyección por horas se queda en el código para cuando haya evolución.

## V3-91 · F4, los orbes legibles con marcas en el marco (decidida por el usuario el 2026-10-31)

**Literal** (2026-10-31, en la pregunta «F4, los orbes "más legibles": hoy el orbe guarda familia, fuerza, nota, tipo y horas, pero solo se adivinan. ¿Cómo los hago legibles?», entre «Marcas en el marco», «Canales más marcados» y «Clave en palabras al lado»):

> Marcas en el marco (Recommended)

Viene de V3-78 («hay que iterar para que sean no solo visualmente atractivos sino más legibles, no quiero un mapa de tarta pero si quiero que sea legible»).

**Lectura** (de la sesión, para que la confirmes):

- **El orbe no cambia por dentro; su marco lleva marcas fijas:** en el borde derecho, las tres notas de arriba abajo (salida, corazón, fondo), con la suya encendida y más larga; en una franja del marco bajo el orbe, la fuerza en segmentos y las horas en tira en una barra.
- **La fuerza tiene cuatro segmentos**, no los cinco de la maqueta: son los cuatro niveles de la base (low, medium, high, very high).
- **Las horas, en escala logarítmica hasta 600 h** (la cima de TGSC): por debajo de una hora, una astilla, para que no parezca desconocido.
- **Lo que no se sabe, en discontinuo**: ni encendido ni vacío como si fuera cero.
- **Propuesta de la sesión:** las marcas solo en los orbes grandes, la ficha (220 px) y Materiales (72 px); a 40 px o menos (Diluciones y el banco) no se leerían, y allí el texto de al lado ya lo dice. En la ficha, cada marca lleva su palabra y la nota tiene además su fila en la franja.

## V3-92 · Lo que propuso la sesión en la auditoría y en F4–F6, confirmado (decidida por el usuario el 2026-11-01)

**Literal** (2026-10-31 y 2026-11-01, una pregunta cada vez, en las tarjetas):

- Los botones que borran (V3-75 y D-0008 los habían dejado en tinta): «Rojo, contorno (Recommended)».
- Formulación, con «New workbench» y «New formula» en tinta: «New formula (Recommended)».
- La ficha del material, «Edit» o «Make a version»: «Según la ficha (Recommended)».
- La confianza del resumen (V3-89): «90 % y 60 % (Recommended)».
- Las paradas del deslizador de evaporación (V3-90): «Dejarlas así (Recommended)».
- Las marcas de los orbes (V3-91), solo en los grandes y con cuatro segmentos: «Dejarlo así (Recommended)».

**Lectura** (de la sesión):

- **Lo que borra va con contorno y texto rojos**, nunca relleno (`theme/buttons.css`). D-0008 («los errores, en tinta») no lo alcanza: borrar no es un error. El «Delete» del menú del banco y el «Remove» de Catas ya eran rojos.
- **En Formulación, la principal es «New formula»**; «New workbench» de la barra de título pasa a secundaria. Sin ningún banco, «New workbench» del estado vacío sigue siendo la principal: es lo único que se puede hacer.
- **La ficha ya lo hacía:** «Edit» (tuya) y «Make a version» (común) nunca salen juntos; la sesión había contado mal dos principales. Sin cambio.
- **Quedan confirmadas tal como están** la regla de confianza de V3-89, las paradas de V3-90 y las marcas de V3-91.

## V3-93 · Los datos en barras: el banco y las catas (decidida por el usuario el 2026-11-02)

**Literal** (2026-11-02): pidió «sigue con los datos en barras» (auditoría del 24-oct, F-15). A la pregunta de si la cabecera del banco lleva cuatro cifras grandes sobre los gramos:

> Sí, encima de los gramos (Recommended)

**Lectura** (de la sesión; F-15 L2, la recomendada de la auditoría):

- **Cada línea de la composición** dibuja su masa como una barra contra la de la línea mayor, desde cero; la cifra exacta sigue al lado.
- **El IFRA de cada línea** abre con una piruleta: la vara hasta lo que usa de su techo más cercano y el techo como raya; en el techo o pasado, o prohibida, el punto al final; si la cifra puede ser optimista, el punto hueco.
- **Los momentos de cada tira** van sobre una línea de tiempo, en orden y repartidos igual (para que sus nombres no se pisen), rellena hasta ahora; hecho con ✓, toca en acento. Cierra F-16 L2.
- **La cabecera del banco**, cuatro cifras grandes sobre la fila del frasco: la materia aromática del frasco, los gramos, los materiales aromáticos y el uso máximo por IFRA, leído como el veredicto («≤» con algo sin comprobar; «—» cuando no se puede decir). En el móvil, dos por dos bajo la barra de añadir.

## V3-94 · La navegación de Materiales: filtrar y ordenar por familia, fuerza y duración (pedida por el usuario el 2026-11-02; por definir)

**Literal** (2026-11-02, con una captura de los filtros de Materiales, «Type» e «IFRA»):

> otra cosa no se si estaba contemplade en las reformas pero la navegacion: estos que se ven ahora deberian ser no los campos sino los selectores de los campos de navegacion/ filtros, deberias poder seleccionar o ordenar tanto por familia olfativa como por intensidad y por duracion basicamente esos son parametros mas importantes para los materiales, lo de ifra pude ser una opcion tambien pero es de baja prioridad, normalmente no buscas un material por el modelo de ifra sino por los otros parametros, para cuando toque este paso me ayudas a definir un setup para la barra y selectores y luego se llevara a cabo se mira que otras familias son intercompatibles para seleccionarlas separadas

**Lectura** (de la sesión, para que la confirmes cuando toque):

- **Los filtros de Materiales tienen que ser por familia olfativa, fuerza (intensidad) y duración**, para seleccionar y para ordenar. IFRA queda como opción de baja prioridad.
- **Primero se define con el usuario** el diseño de la barra y de sus selectores; después se hace.
- **Al definirlo se mira qué familias son compatibles entre sí**, para poder seleccionarlas por separado o juntas.
- **Definido el 2026-11-02**, una pregunta cada vez:
  - La barra: «Tres selectores + ordenar (Recommended)». Familia, Fuerza y Duración siempre a la vista, «Sort by» (nombre, familia, fuerza, duración) y «Only what I have» al lado; Tipo, IFRA y «Running low» bajo «More filters». Lo activo, en etiquetas que se quitan con un toque, y «Clear all».
  - Fuerza y duración: «Rango con dos extremos (Recommended)». Un toque elige un nivel; otro fuera del rango lo alarga hasta ahí; uno dentro vuelve a ese nivel solo. Con un rango, «No data» es su propia casilla: lo que no tiene dato no se esconde en silencio ni cuenta como cero.
  - Las familias: «Varias a la vez + facetas (Recommended)». Se marcan una o varias (vale cualquiera de ellas) e «Include facets» suma los materiales cuya faceta nombra una familia elegida.
- **Propuesta de la sesión:** los tramos de duración (salida, menos de 2 h; corazón, 2–24 h; fondo, 1–7 días; fijador, más de 7 días); que una faceta nombra una familia si dice una de las palabras que esa familia cubre en la paleta (`covers`, lo de antes de los dos puntos; «woods» encuentra «woody» y «animalic», «animal»); al ordenar, lo que no tiene dato va al final; y los datos de tu versión, heredados del común (V3-5).
- **Hecho** (PR #44, fusionada en `main`): `v3/src/glossary/traits.ts` (7 pruebas) y `MaterialFilters.tsx`.

## V3-95 · La auditoría de diseño del 2026-11-02: lo que elegiste sobre las maquetas (decidida por el usuario el 2026-11-02)

**Literal** (2026-11-02), sobre las maquetas agrupadas de la auditoría (siete grupos, cada uno en A, como está, y B, con los cambios):

> 6 de 7 · G1-B · G2-B · G3-B · G4-B · G5-B · G6-? · G7-B

> g6 tambien la B

Y, a la pregunta de si se pasaba a la app en una rama nueva: «Sí, una PR a main».

**Lectura** (de la sesión, hallazgo por hallazgo; el informe está en la carpeta del proyecto, `design-audits/2026-11-02-perfumeria-v3-progress.md`):

- **G1-B.** F-04: la búsqueda ordena por lo bien que casa el nombre antes que por de quién es, y lo que no tiene datos va detrás de su homónimo que sí. F-01 y F-03: las búsquedas de materiales son comboboxes (rol, `aria-expanded`, `aria-activedescendant`) y en todas Enter o Tab eligen el resaltado.
- **G2-B.** F-05: «IFRA: partial» pasa a «IFRA: not checked». F-08: la cifra de lo que lleva la botella sale una vez, y el historial dice que cuenta lo pesado. F-12: en el móvil el nombre no se corta a media palabra. F-13: la marca «pending» pasa a «needs proof», y un texto pendiente largo dice qué falta, con las palabras del estándar bajo «Read the standard».
- **G3-B.** F-06: la barra de duración de la ficha usa la escala del orbe, 600 h. F-09 (primer nivel): las marcas de fuente, de 11 px o más y con 24 × 24 px de área. F-15: la nota del material, como escala, no como botones. F-16: «New dilution» y «New evaluation», secundarios.
- **G4-B.** F-11 (el primer ajuste; las filas compactas no): Materiales en el móvil, con «⋯» para las acciones y una hoja «Filters · Sort».
- **G5-B.** F-02: los `prompt` y `confirm` del navegador pasan al diálogo de la app, con un botón que dice lo que hace. F-10: el botón de la barra lateral plegada tiene nombre.
- **G6-B.** F-07: el nombre corto de un diluyente es su nombre, nunca el código de icono, y en el editor de frascos sale una ficha por diluyente.
- **G7-B.** F-14: la portada cuenta en singular y plural y dice «Open one to see why».
- **Propuesta de la sesión:** el combobox es un módulo propio (`v3/src/combobox.ts`, con pruebas), no el ComboBox de React Aria: añadir esa dependencia sería una decisión nueva, como el aviso de V3-75. El conmutador de bancos se deja como está: sus flechas mueven el foco de verdad, de opción en opción. La cola de Catas agrupa por el texto de diluyente guardado en cada tira, así que «DPG y alcohol 96°» sigue saliendo como se escribió.
- **Hecho** en la rama `claude/project-thread-pkqf8f`, un commit por hallazgo, con su PR a `main`. Sin publicar.

## V3-96 · Diluciones según la maqueta v5: buscador en gris, los frascos en tabla y «Add & weigh» para varios a la vez (decidida por el usuario el 2026-11-03 y 04, sobre la maqueta; cambia V3-79 en la rejilla, el buscador y la ventana anclada)

**Literal** (orko kill, en el chat de evaluación de diseño; entradas BL-001 a BL-003 del backlog y encargo `encargo-diluciones-v5.md`; maqueta https://claude.ai/artifact/9UQh1BWrsNPZyZXRtrZiib, versión 5):

- El buscador (BL-001, 2026-11-03): «El cambio fácil es hacer este buscador como un glosario en gris respetando reglas de diseño de legibilidad y demás».
- La rejilla (BL-002, 2026-11-03): «para mirar diluciones es muy poco práctico si 4 materiales ya te llenan la pantalla».
- Añadir y pesar (BL-003, 2026-11-03): «el funcionamiento actual no se corresponde con el uso normal de las soluciones en la App. La idea es que cuando activas las diluciones, que sea una opción o botón sobre la web de buscar, no un pop up […] un sistema de parámetros similar al que existe en la app pero en una simpleza parecida a la de los Excel donde doy yo las altas, los materiales con un + a la izquierda se agregan y tienen las mismas variables que la app pero más ordenadas e intuitivas como en el Excel, sin tanto texto y sin tanto barro visual; desde el propio modo ya puedes añadir varias materias para hacer una dilución en bulk.» Y después: «No tiene que verse propiamente como una hoja de cálculo pero tiene que funcionar como una tabla; es la manera más inteligible para la tarea y es el estándar».
- El cálculo (2026-11-04): «La persona escoge el diluido, el diluyente y el porcentaje, es obligatorio. Si además pones el total, en el hueco mismo donde se escribe el real sale en gris lo que deberías poner; si no pones nada se queda esperando a que pongas tu tamaño y te calcula lo que falta del que no hayas puesto: si pones diluyente primero te dice cuánto producto para igualar, y al revés. El % de arriba es el deseado y el de abajo el real, y con el total en gramos igual […] Con esto se consigue que sea práctico dar altas que ya tienes hechas […] para cosas que ya vienen diluidas.» Objetivo: «que pase de ocupar media pantalla a 1/5 o así».
- La disposición (2026-11-04): «sería mejor si está alineado horizontalmente el diluyente con la cantidad que pones de cada uno y la parte de "planear" debajo del material […] En azul diluyente y debajo si hay más se crean casillas horizontales; también tiene que crearse el porcentaje de los diluyentes a la izquierda de los mismos una vez hay más de uno. […] los casilleros en gris con lo que hay que poner, en verde los totales y debajo un pequeño visual de una línea que enseña el % total de diluido vs diluyentes.» Y: «el % y g creo que mejor a la derecha del nombre del material y debajo del nombre el botón de … el resto creo que está bien».
- La aprobación (2026-11-04): «en general creo que así es intuitivo y práctico» y «vale puedes publicar esto de manera que pueda mandar al chat de ordenador que publica a subirlo».
- Y al pedir que se implemente (2026-11-04): «Implementa en la v3 el rediseño de Diluciones tal como dice el encargo».

**Lectura** (del encargo, que preparó el chat de evaluación; lo marcado como propuesta no lo decidió el usuario):

- **Buscador (BL-001):** una barra baja en gris, sin panel con borde, con la lupa dentro; «Archived too» como casilla en la misma línea y el recuento a la derecha («134 bottles · 107 materials»). La etiqueta, como nombre accesible; el placeholder, «Material, diluent or %». Busca por material, diluyente y %.
- **«Bottles» (BL-002), cambia la rejilla de V3-79:** una tabla, una fila por frasco, agrupada por material (orbe y nombre solo en la primera). Columnas: Material · Strength (V3-87) · Diluent · Exact · Material weighed · Made · etiquetas. A 640 px o menos de contenedor, Material, Strength y Diluent; la fila se abre debajo con el resto y «Correct weights», «Make another like this» y «Archive», con teclado y `aria-expanded`.
- **«Add & weigh» (BL-003), cambia la ventana anclada de V3-79:** un interruptor «Bottles | Add & weigh» junto al título, en la misma pantalla. Cada frasco en la disposición D de la maqueta: nombre y «⋯»; % deseado y g total (opcional); el diluyente, y con más de uno su % a la izquierda; la báscula con lo que hay que poner en gris, que no desaparece al escribir; el resultado real; una raya de estado con palabras («weighed», «as is», «waiting») y una barra fina material frente a diluyentes.
- **El cálculo** (p, el % deseado; s, la fracción del origen; T, el total opcional): el diluyente y el % son obligatorios. Con T y sin pesos, material = T·p/s y diluyentes = T − material por sus %. Sin T, espera al primer peso: desde el material m, diluyente = m·s/p − m; desde un diluyente d con su reparto r, material = (d/r)·p/(s − p). Todo pesado: % real = m·s / (m + Σd). Sin pesos, se guarda tal cual (V3-79, «sin pesos»). Con un solo peso, espera. Exacto, como V3-67.
- **Guardar:** «Save N bottles» guarda las pesadas y las «as is»; las que esperan se quedan en la lista. Al pie, lo que falta por verter de cada diluyente y el recuento.
- **Nombre, fecha y nota** (el usuario, 2026-11-04, en la tarjeta «¿Dónde van el nombre, la fecha y la nota de cada frasco en "Add & weigh"?», eligió **«Fecha arriba, nota en "⋯"»**): una fecha para toda la sesión, hoy y cambiable arriba; el nombre, el % que pones (V3-87); la nota, opcional, desde el «⋯» de cada fila.
- **«New dilution» emergente** (el usuario, 2026-11-05, en la tarjeta «¿Sigue la ventana "New dilution" emergente en el "+" del banco y en la ficha?», eligió **«Sí, sin cambios»**): el banco y la ficha siguen con la ventana de un frasco; «Add & weigh» queda en Diluciones.
- **Dos diluyentes a 390 px** (el usuario, 2026-11-05, en la tarjeta «¿Cómo quieres los frascos con dos diluyentes en el móvil (390 px)?», eligió **«Compacto en una línea»**): en el móvil, la casilla del % de cada diluyente se estrecha, sin la unidad (la dice la cabecera), y el selector va en letra algo menor; la fila no crece.
- **Valores por defecto del día** (el usuario, 2026-11-05, en la tarjeta «¿Quieres valores por defecto del día (diluyente, % y total) para todas las filas?», eligió **«No, cada fila lo suyo»**): cada fila trae el último diluyente que usaste para ese material; el % y el total los pones tú.

## V3-97 · La fuerza vuelve a la escala de 1 a 10: el impacto de PerfuMate (pedida por el usuario el 2026-11-06; cambia V3-81)

**Literal** (orko kill, 2026-11-06, en el hilo del planificador de perfil): «Creo que fue un error simplificar la escala del 1 al 10 de perfúmate y que tenerla en 4 eslabones es objetivamente peor para la app habría que devolverlo a los valores de 10 puntos a mi parecer». Y, a la pregunta de dónde hacerlo: «puedes hacerlo aqui que es la planificacion del propio perfil».

**Lectura** (de la sesión, para que la confirmes):

- **El impacto, de 1 a 10, es la fuerza que enseña la app**: `materials.impact` (entero de 1 a 10) con `impact_source`. Sale tal cual de PerfuMate (V3-82: no se corrige), por la tanda 43. Cambia V3-81 («El impacto es la fuerza que ya tiene el material (low, medium, high, very high). No se añade otra cifra»).
- **Lo que no tiene impacto sigue enseñando su fuerza en palabras**, sin convertirla a número: la fuerza de cuatro niveles (`strength`) se queda.
- **Dónde se ve:** la cabecera de la ficha («7/10» y diez segmentos, con la fuente del impacto); los filtros y el orden de Materiales (V3-94), del 1 al 10, y lo que solo tiene la palabra cuenta como «sin dato»; el marco del orbe (V3-91), diez segmentos, o cuatro si solo hay palabra; la intensidad del orbe, por el impacto. En el editor, el impacto se elige de 1 a 10, con su fuente.
- **Por qué** (la sesión, del cruce del 2026-11-06): el impacto cubre más comunes que la fuerza y distingue lo que ella junta. Entre los «medium» hay impactos del 2 al 9.
- **Las tandas** (el usuario, 2026-11-06, en las tarjetas del hilo): la 43, «Apruebo la tanda 43» (136 comunes); la 44, «Los 6 propuestos» (los seis con varias entradas en PerfuMate toman la de su mismo producto o su misma parte de la planta). A los 11 que PerfuMate no tiene, «Dejarlos sin impacto»: siguen con su fuerza en palabras, o sin nada, y el impacto se pone a mano en la ficha.

## V3-98 · El planificador de perfil aromático: lo decidido hasta hoy (2026-11-05 y 06)

**Qué es** (el usuario, 2026-11-05): una función para «planear el perfume», en la que se ve «el total de materia aromática en absoluto de manera que cuanto más mezcla de materiales haya más se tienen que repartir el espacio», con una «ponderación por cantidad que se pondrá el material, y por intensidad del material en sí mismo», y un «timeline de la duración de cada material todos empiezan al principio pero que se atenúen y desaparezcan», para «evaluar cuántos materiales compiten por el olor en cada parte del perfume». Lo que la hace funcionar (2026-11-05): «odor value: valor del material ponderado por el umbral de olor / multiplicativo con la cantidad en la que esta el material / repàrtido entre los materiales que comparten espacio / y lo mas dificil, que tengan en cuenta una curva o una supuesta curva de la fuerza del material».

**Decidido en las tarjetas del hilo** (literal de cada opción elegida):

- La cantidad: «Partes libres + botones rápidos».
- La curva sin evolución medida: «Meseta y caída, marcada estimada»; y después, a mano: «tiene que ser estandar formas tipo seguro en todo caso luego cada usuario puede sobrescribir a placer».
- Dónde vive: «Plantilla de la fórmula». [Confirmado y ampliado por V3-100 (2026-11-06): el plan sigue siendo de cada fórmula, y se llega a él desde la cabecera del banco y desde Formulation.]
- La potencia sin umbrales: «Impacto 1–10 de PerfuMate»; del impacto al peso: «Lineal: peso = impacto». Sustituyen a «Doble por nivel: ×1 ×2 ×4 ×8».
- Qué es competir: «≥ 1/3 del líder + aviso de 3–4». Sustituye a «≥ 5 % y, al lado, "equivale a"».
- La intensidad, que no crece lineal: «Índice + vista percibida (n=0,25)». Por defecto, el índice cantidad × impacto; un botón cambia a la intensidad percibida (índice^0,25), con el exponente rotulado como supuesto y editable (Stevens: 0,15 a 0,3 en Cain 1969, Berglund 1971, Doty 1975).
- Tira o piel: «En tira, y lo dice». El gráfico usa las horas en tira tal cual (las que hay con fuente: TGSC, PerfuMate y la v3) y lleva el rótulo «en tira»; la piel queda como vista futura, porque ninguna base abierta da horas en piel material a material.
- Las formas tipo: «Puntos + meseta en 2 exponenciales». Las cinco formas (fugaz, salida, corazón, meseta, lineal) son puntos en tiempo logarítmico estirados a las horas en tira de cada material; la meseta es la suma de una parte rápida y otra lenta de ~1/3 (la observación del usuario sobre las resinas; Kasting 2003 midió una o dos exponenciales en piel), editable.
- Los datos físicos predichos (OPERA: presión de vapor, ebullición, logKow) y que la duración dependa de la cantidad: «Primero la fase 1». El planificador se hace con impacto, cantidad y horas en tira; OPERA se decide cuando el usuario lo haya usado. Comprobación de la sesión: en los 8 comunes con umbral de Abraham, el impacto sigue al umbral (r = 0,79 con −log10 del umbral).

- Empezar a programarlo: «Fusiona la #56 y empieza». La fase 1 vive en `v3/src/planner/` y en la tabla `formula_plan_lines` (el plan es de la fórmula; una versión nueva copia el de su madre).

**Propuesta de la sesión, sin decidir:** la forma por defecto de cada material: resina o bálsamo por su forma o nombre, meseta; si no, por el piso (salida, fugaz; salida-corazón, salida; corazón, corazón; corazón-fondo, corazón por debajo de 100 h y lineal desde ahí; fondo, lineal); sin piso, por las horas. Se cambia en cada línea del plan. La maqueta, el cruce de datos y los dos informes de investigación están en la carpeta del proyecto, `planificador-perfil/`.

## V3-99 · Publicar al fusionar en `main` (pedida por el usuario el 2026-11-06)

**Literal** (orko kill, 2026-11-06, en el hilo del planificador): «la idea es que siempre se pueda hacer deploy desde el propio chat sino se puede guardar las claves en una carpeta separada fuera de la repo o algo pero que sea deploy automatico es lo mas comodo».

**Lectura** (de la sesión):

- **Fusionar una PR en `main` es publicar.** Lo hace la GitHub Action `.github/workflows/publicar-v3.yml` con cada cambio de `v3/`, en este orden: `tsc`, pruebas y build; si algo falla, no toca la nube. Después vienen las migraciones (`supabase db push`), los datos comunes (`npm run datos:cargar:nube`) y Cloudflare (`wrangler deploy`). También se puede lanzar a mano desde la pestaña Actions.
- **Las claves son secretos del repositorio**, fuera de Git: `DATABASE_URL_CLOUD` (la del pooler de sesión de Supabase, porque GitHub no llega por IPv6), `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_POWERSYNC_URL`, `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID`.
- **Quedan a mano:** el `sync-config.yaml` en el panel de PowerSync Cloud (la Action avisa cuando cambia) y las tandas de la cuenta, que llevan tu correo.
- Cambia la regla «Fusionado no es publicado» de `CLAUDE.md` (2026-10-27).

## V3-100 · El plan es de cada fórmula, con una entrada a la vista (decidida por el usuario el 2026-11-06; confirma y amplía V3-98)

**Pregunta** (BL-004, maqueta https://claude.ai/artifact/Y97SXpYfHsEL48Ze6WbYLd): ¿el plan sigue siendo una capa de la fórmula (A), pasa a ser un paso visible de la fórmula (B), un espacio propio (C) o un plan del banco (D, que proponía la sesión)?

**Respuesta literal** (orko kill, 2026-11-06): «a ver pero de entrada esto es significativamente diferente a lo que hay ahora viviendo en la app, si es solo para el planteamiento esta mejor pero el estado de antes era mucho mejor con el grafico de antes, que hay ahora viviendo en la app, en lo que respecta al plan para todo el banco no tiene sentido cada formula puede, aunque no deba, puede tener su plan propio». Y, sobre la lectura de la sesión: «sí, confirmo, con la B».

**Lectura** (de la sesión, confirmada):

- **El plan es de la fórmula**, como en V3-98: `formula_plan_lines` no cambia y no hay migración. Una versión nueva copia el plan de su madre y desde ahí va por su cuenta.
- **El planificador no cambia:** su línea de tiempo y sus gráficos se quedan como están publicados.
- **B, la entrada a la vista:** un botón «Plan» en la cabecera del banco, y en Formulation una marca en las fórmulas que tienen plan. Sigue «Options ▾ → Plan the profile» y la tarjeta «Weighed against the plan».
- **Importar un plan** escribe en una fórmula: una nueva con el nombre del plan, o una que ya exista.
- Fuera: el plan del banco (D) y el espacio propio (C).

**El formato de archivo** (el usuario, 2026-11-06, a la pregunta de la sesión sobre los nombres de los campos, dónde van `name`, `created` y `source` y si `group` lleva migración: «sí, visto bueno a todo, con la (a)»):

- `perfumeria/plan/1`, con los campos de la propuesta del 6-nov: `format`, `name`, `created`, `source`, `partsBasis` y, por línea, `material`, `materialId`, `cas`, `parts` (texto decimal exacto), `shape` y `group`. Un formato desconocido se rechaza entero.
- `name` da nombre a una fórmula nueva; en las notas de la fórmula queda una línea con de dónde viene el plan.
- `group` se guarda en `formula_plan_lines.group_name` (migración `20261106201729_plan_group`) y se enseña; el peso de cada grupo sigue sin decidir.

## V3-101 · El catálogo de Maese Lab entra en lo común, y las altas se completan (pedida por el usuario el 2026-11-06; por definir cómo)

**Literal** (orko kill, 2026-11-06, en el hilo de la tanda 45): «yo no los tengo pero los quiero dar de alta dentro de los generales, como siempre en los estandares de la app pero creo que es clave tener todo el glosario de maese dentro de la app, en parte es personal porque pronto hare un workshop y creo que la mayoria de materiales que usare son de maese pero aun asi creo que tener un glosario entero de un vendedor importante ya es mucha ampliacion en los recursos de los materiales, por otro lado a futuro podria hacer lo mismo con otras plataformas de venta y que estas esten bajo algun filtro que no enturbie el banco de materiales por ejemplo la posibilidad de desactivar materiales de proveedores concretos por casas...». Y después: «y lo importante es que se contraste las altas de referencia y se mire que falta para estos materiales y para otros que se quedaron con una "alta rapida" y no estan completos y que en ambos casos se complete el alta».

**Lectura** (de la sesión, para que la confirmes):

- Los 556 de la tanda 45 entran en lo común con el estándar de siempre (nombre en inglés, familia, fuerza con su fuente, horas en tira, uso, IFRA por CAS, descriptores, datos físicos), contrastados con las fuentes de referencia (PerfuMate, TGSC, la casa, Fraterworks, Scentspiracy…).
- Los comunes de antes que entraron con un «alta rápida» se completan con el mismo estándar.
- **Por decidir:** cómo se guarda el catálogo de una tienda (tarjeta del hilo) y qué pasa con la fuerza que solo es estimada (V3-97).
- **A futuro:** otras tiendas igual, y un filtro para apagar los materiales de un proveedor (o por casas) sin que enturbien el banco. Anotado en `docs/a-futuro.md`.

## V3-102 · Una tintura lleva su parte de materia, estimada si el producto no la dice (decidida por el usuario el 2026-11-09; cambia V3-28 para las tinturas)

**Pregunta** (de la sesión): la tintura comercial de tonka toma del anexo de IFRA la cumarina del absoluto (hasta 56,77 %) y la fuerza del extracto CO2 (7/10); la de ámbar gris se diluye dos veces (tu versión es la tintura al 10 % de Maese y su frasco, «de fábrica, al 10 %»). ¿Cómo se registra una tintura?

**Respuesta literal** (orko kill, 2026-11-09): sobre qué falla, «la (a), las tinturas de tonka y ámbar gris» (se calculan como el absoluto puro); después, «Ambas tinturas tienen que tener un valor estimado que haga de filler el batch de maese también seguro que hay valores para la mayoría de materiales en atinturas de las extracciones ya estimadas»; y a la lectura de la sesión (el 20 % como techo y la opción A para el ámbar gris): «Si adelante».

**Lectura** (de la sesión, confirmada):

- **Cada tintura lleva su parte de materia:** la que diga el producto o, si no la dice, una estimación con fuente, marcada como estimación. La fuente es la regla de la rama de Maese (`fuentes-tinturas.md`): Scentspiracy, citando a Arctander (1960, «between 3% and 20% by weight») y a Sell (2006, «10-15% by weight: standard ratio for strongly aromatic botanicals»).
- **IFRA:** una tintura no toma lo que el anexo da a otra forma de su planta (cambia V3-28 para ellas). Lleva su propia composición: lo del anexo para esa planta por su parte de materia, como consenso. Una estimación cuenta su máximo, el 20 %: nunca da «dentro», como mucho «acotado». Sin composición, queda pendiente, nunca libre.
- **La fuerza** de una tintura sin fuente propia sale de la regla de Maese: la del material puro − 3 · log10(1 / parte), con la parte estimada al 10 %.
- **El ámbar gris (opción A):** tu material es el ámbar gris puro, y el 10 % está solo en el frasco, como dijiste el 2026-10-31 («si en el futuro los tengo puros es poco practico»).
- **Las tinturas de la tanda 50** (rama de Maese, sin aprobar) siguen la misma regla antes de aprobarse.

## V3-103 · La bergamota sin bergaptenos: su 5-MOP deja de contar como el aceite entero (pedida por el usuario el 2026-11-09; tanda 54 sin aprobar)

**Literal** (orko kill, 2026-11-09): «La bergamota simplemente da números muy fuera de lo esperado de la orden de 5000% por encima de lo normal con una gota de Ae sobre 2g de mezcla».

**Lectura** (de la sesión, propuesta):

- **La causa:** la bergamota sin bergaptenos es miembro del estándar 089, cuyo límite es de 5-MOP. Sin ninguna cifra de 5-MOP, la app lo contaba en el peor caso, como si todo el aceite fuera 5-MOP (V3-27).
- **El código:** el 5-MOP «de cantidad desconocida» de V3-27 espera una cifra. Cualquier cifra del constituyente, de la autoridad que sea, ocupa su lugar; antes, al ser de autoridad IFRA, mandaba sobre la literatura.
- **Los datos (tanda 54):** la composición que certifica Opella para su bergamota sin bergaptenos (IFRA 49, producto E1004, los mismos dos CAS), con el bergapteno ≤ 0,0005 %. Es literatura: cuenta su máximo y nunca da «dentro»; el certificado de tu frasco manda sobre ella (V3-39).
- **A futuro** (`docs/a-futuro.md`): un valor de referencia del 5-MOP para los demás cítricos.

## V3-104 · La identidad visual: el taller del artesano de los olores (respuestas del usuario el 2026-11-09; la lectura es propuesta)

**Contexto:** el diagnóstico del 2026-11-06 («El alma de Perfumería»: la app es correcta pero genérica, sin perfil de estilo) terminó en ocho preguntas. Estas son las respuestas.

**Literal** (orko kill, 2026-11-09):

> 1 la app es como un toolkit de todas las herramientas, tiene la parte del organo que seria la de formulacion tiene el glosario de todos los materiales y las diluciones que son como los cajones, tiene la parte de planificacion nueva que se ha incorporado para planear como sera el perfume es como el cuaderno donde diseñas el oolor
> 2 la app tiene que hacerte sentir como una persona inspirada, tiene que dar lugar a lucidez sobriedad... las tres palabras: inspiracion, comfort y curiosidad. frustracion la que no. esta app me gustaria que te haga sentir como "artesano de los olores" antes que como un señor de un laboratorio
> 3 es la parte conflictiva, la estaba haciendo generica pero por otro lado la uso muy a mi medida, los cambios esteticos que querria hacer tambien los estaba pensando a mi medida, yo diria que aunque haya la posibilidad de ser un producto quiero hacerla mia y con mis decisiones de gusto y de tema que me llama y luego si hace falta se adapta
> 4 el banco  y todo lo que es formulaciond e noche y las evaluaciones de materiales y diluciones de dia
> 5 creo que lo mas especial tendrai que ser la formulacion, la adicion de los materiales en la formula el cierre de una formula como perfume, las versiones... etc
> 6 yo estaba pensando en esteticas mas barrocas o antiguas, los objetos como ropa muebles y joyas antiguos tienen alma. en los perfumes el alma que tieen la pelicula de el perfumista: historia de un asesino por ejemplo. en un ambito que controlo mas me venia a la cabeza un juego como el monster hunter cuando consultas el diario de monstruos que hay o de recetas, siento que ver los materiales que teiens deberia sentirse parecido, en cuanto a la app tambien pienso que deberia beber en cuanto a menus y demas de creatividad en los menus como en algunos videojuegos y no tan slop generico como todo el resto de apps
> 7 esto no lo tengo tan claro
> 8 la app entera en ingles, sobre la identidad, creo que ahora mismo es mixta y confusa un ejemplo los materiales, la informacion mas esencial de los materiales deberia estar evidente en una pagina de ordenador sin deslizar hacia abajo, y luego todo el resto de parametros, que son importantes para el material y incluso para la app pero no siempre tienen que ser evidentes para el usuario estan en notes: physical properties podria ser la nota con las variables fisicas que tiene el material registrado, luego todos los comentarios de fuentes  sobre el material podrian estar en side notes, con el comentario y la firma de la fuente al lado

**Lectura** (de la sesión, propuesta, para que la confirmes):

- **La app es un taller, no un laboratorio.** Cuatro muebles con nombre propio: **el órgano** (formular, el banco), **el códice** de materiales (el glosario, que se consulta y se va completando como el diario de monstruos de un juego), **los cajones** (las diluciones) y **el cuaderno** (el plan, donde se diseña el olor).
- **Lo que se siente:** inspiración, confort y curiosidad; nunca frustración. Barroco en la materia (lo antiguo con alma: ropa, muebles, joyas, el taller de Baldini) y sobrio en la estructura (lucidez): el adorno nunca estorba una tarea.
- **Es tuya primero.** Las decisiones de gusto son tuyas; si un día es producto, se adapta. Por eso el estilo vive en tokens y en un perfil, y no se cuela en la lógica.
- **Dos luces:** de noche, el banco y la formulación; de día, las evaluaciones de materiales y diluciones. Por decidir: si la luz sigue a la tarea o al reloj.
- **Los momentos que importan:** añadir un material, cerrar una fórmula como perfume y las versiones. Ahí va el cuidado especial; el resto, sobrio.
- **La ficha de material:** lo esencial cabe en una pantalla de ordenador sin desplazarse. El resto, en **notas** con título (p. ej. «Notes: physical properties»), y lo que dice cada fuente, en **notas al margen** con la firma de la fuente al lado.
- **Idioma:** la app entera en inglés (confirma V3-71).
- **Lo que no puede estar** (pregunta 7): abierto.
- **Cuidado:** se toma del juego la mecánica (el códice que se llena) y de la película el mundo (el taller del XVIII), nunca su arte.
- **Siguiente:** bocetos sobre pantallas reales (la ficha del láudano y el banco con Juancuir) con las opciones a la vista (D-0007 de la bóveda); de lo que elijas sale el perfil de estilo.

### Vueltas del boceto (2026-11-09)

Boceto: «El taller» (artifact privado del usuario). Lo que el usuario fue pidiendo, literal:

1. «la esfere esta por redefinirse a otra cosa, el problema principal de esta imagen es que claramente se ve que no esta diseñado, le faltan separacion [...] puedes aplicar a esta version los principios de diseño como las leyes de gestalt y otros de los benchmark de diseño que tenemos» y «si entre cirreo los ojos todo se ve como un cuadrado blanco con letra borrosa, eso es un error de diseño».
2. «la parte de la izquierda quita mucho espacio y la de la derecha un poco tambien [...] la legibilidade es dificil porque la letra forma mucha parte de la informacion creo que deberia estar enccabaezada con iconos al menos la primera parte de entrada».
3. «el espacio de la categoria tiene que ir separado de la catagoria en si misma [...] separado icono en el medio con mas protagonismo [...] las aclaraciones y el texto equivalente al icono debajo del icono» y «la parte de notas creo que estaria mejor si fuera una especie de tabs tipo libreta».
4. «la parte de ex libris quedaria bien para lo de familia nota impact strenght, la parte de yours creo que podria estar ligera de letras con los iconos en la parte de arriba [...] como si fuera una especie de checklist o de seguimiento de como usas o donde esta presente el material, tambien tiene sentido que ahi mismo haya hipervinculos para el sitio [...] si estas en formula y haces click a codex durante una formulacion te trae aqui». La tira, con la silueta de la foto que mandó («su silueta es mas reconocible la actual da a confusion con lapiz»); «en "on a strip" [...] lo que se pone es la duracion como tal»; «impact note and strenght tambien creo que hay que buscar una mejor manera».

5. «ahora aplica lo mismo al órgano y no te olvides de funciones que se han dejado de lado como lo de añadir materiales desde la lista de materiales, con un + o algo asi, se tiene que diseñar con todas las funciones de la actual o decidir si se quitan y por que» y «es muy mejorable pero no es tan facil de mejorar asi con un folio en blanco, yo diria que es necesario que entren en jeugo listas de referentes [...] de webs o de videojuegos de estilos visuales».
6. «necsito tablones con los referentes visuales y ahi se definen y se evaluan es mala praxis y da lugar a errores evaluar apartado visual de una aplicacion con texto». Mandó cinco capturas de Monster Hunter Wilds como ejemplo («por ejemplo estas de MH»): la guía de monstruos (rejilla de emblemas y ficha a la derecha, dentro de un libro abierto), el menú de misiones sobre el libro, el mapa con papeles clavados y la rejilla de monstruos con sus iconos de debilidades.

**Regla que sale de aquí** (del usuario): lo visual se define y se evalúa sobre imágenes, en tablones, no con texto. Los tablones («Tablones de Perfumería», artifact privado del usuario) guardan su veredicto por imagen (sí, algo, no), qué le gusta y sus notas; de lo que marque sale el perfil de estilo. El inventario de funciones del banco y el boceto del órgano están en el artifact «El taller».

### Los tablones, puntuados (2026-11-09)

El usuario puntuó las 87 imágenes: 36 sí, 20 algo, 31 no. Sus veredictos y notas están en la base de datos del artifact «Tablones de Perfumería». **Literal** (orko kill, 2026-11-09):

> que la app se sienta como un espacio artistico, rudimental, acogedor, con realismo en tema de los perfumes pero con una capa de misticismo que te transmita la sensacion de estar haciendo alquimia.
> * las ilustracioens botanicas son buen referente pero hay que ver una manera practica de implementarlas y que sea intercompatible con lo que no so nmaterias primas naturales [...] no se si es pragamatico hacerlo a gran escala para todos los naturales.
> * biseles bordes y detalles que en linea del estilo visual adornen la app pero siempre con sentido
> * diario de formualas o materiales vivos donde se hace practico pasar por los productos no estas mirando entre carpetas parece que estas navegando realmetne entre algo real.
> * hay ventajas por encima del mundo real [...] un boton de ordenar que te reparta los materiales en una especie de plano que los separa por olores como en un plano circular por ejemplo por familias, por lo tanto la libreria de materiales te pasa a ser una especie de menu donde los materiales se distribuyen por la familia a la que pertenecen y cuanto les identifica la familia [...] se podria hacer una manera de ordenar asi tambien para la duracion en horas o para la intensidad

Notas suyas en los tablones, literales: sobre Potion Craft, «no me acaba de convencer el estilo de sombreado de lineas [...] pero por el resto tiene muchas coas rescatables»; «el recetario me gustaria explorarlo como concepto, quizas algo donde puedas ver las recetas de los perfumes ya acabados [...] tambien es un buen sitio para que sea el lugar principal dodnde se pesan los perfumes es decir que esta parte te guarde las porciones de los ingredientes y al ponerlos alla te de la receta para ml especificados»; sobre la guía de Monster Hunter, «me imagino mensajes como pop up saliendo de la ficha de un material»; «marco de madera como fondo si»; sobre Hades, «me gusta el concepto de que haya un fondo para cuando la pantalla no se ocupa entera, tambien los pop ups de notas para los mensajes contextuales»; sobre The Witcher, «los marcos aqui son bastante buena referencia»; sobre Book of Hours, «la parte mistica me llama pero los colores mas sobrios»; sobre Clair Obscur, «la textura paytron de fondo puede ser algo a exporar»; sobre la hoja de Disco Elysium, «buena distribucion [...] para previsualizar los bancos»; sobre los herbarios, «todo el tema de herbolario y de imaginario de hierbas o dibujos de herbolario cuadra».

**Lectura de los veredictos** (de la sesión, propuesta):

- **Papel, madera y objetos de verdad, sí; interfaces oscuras de juego, no.** Todas las pantallas negras (The Witcher, Hades, Hollow Knight, Dishonored, Darkest Dungeon, Inscryption) tienen «No». Ninguna imagen del tablón de noche tiene «Sí». **Esto corrige el boceto del órgano**, que era oscuro: la noche no es un tema negro.
- **Imprenta de botica de los siglos XVI a XVIII, sí** (portadas de farmacopea, herbarios, tarjeta de químico); el manuscrito medieval de Pentiment, no.
- **La lámina botánica como retrato del material.** En los datos hay 41 naturales de 39 especies, 108 moléculas y 12 composiciones: la lámina es abarcable para los naturales; hace falta un equivalente para lo demás.
- **Casillas, cajones y estuches**: cada cosa en su compartimento (botiquines, botica, órgano).
- **Adorno con oficio**: terciopelo y oro, grutescos, marcos; como textura y como marco, con sentido.
- **Misticismo como una capa**, con colores sobrios: lo alquímico y la vela se quedan en «Algo».
- **Ideas de función que salen de aquí**: el plano de materiales (por familia, duración o intensidad), que es el «Odour map» que estaba reservado; el recetario de perfumes terminados con su pesada a escala; las notas emergentes que salen de la ficha.

**Destellos de realidad y coste** (orko kill, 2026-11-09, literal): «la lectuura de los veredictos es buena falta adecuar el acercamiento a una app, destellos de realidad los veo practicables como por ejemplo en el apartado de notas que haya fisicamente algunas hojas apiladas superpuestas de manera imperfecta de modo que la parte que sobresale es la TAB para leer la nota, guiños funcionales no forzados que rompan la barrera del diseño generico sin perder los principios son lo que se busca». Y sobre el uso: «si hay tareas repetitivas o mundanas se outsourcean a modelos baratos». Lectura (propuesta): el estilo entra como guiños que además funcionan (la hoja que sobresale es la pestaña), nunca como decorado; lo mecánico de cada sesión lo hace un subagente barato.

**El plano de materiales, primera vuelta** (orko kill, 2026-11-10, literal): «el % sobre el total del material que esta registrado en una familia, por ejemplo, si linalyl acetate es 100% citrus va en lo mas alto de citrus [...] cada uno coge la familia a la que mas pertenezca y vive ahi [...] seria ideal que se pudiera ver hacia que porcentaje tran en segunda instancia»; «lo mejor seria que funcionase como un mapa que puedas ampliar zonas»; «el pie chart no es exactamente el trato de datos que mas beneficia [...] el eje radial no tiene significado y las familias no funcionan necesariamente como los colores»; «visualmente lo unico que mas o menos esta bien es lo de las hojas solapadas [...] el resto [...] se queda generico [...] como concepto si es buen camino como ejecucion no parece que se vean los reflejos de las selecciones».

**El mapa de materiales, segunda vuelta** (orko kill, 2026-11-10, literal, con dos capturas del mapa de Monster Hunter Wilds y una de la ficha del boceto): «me gusta lo de las lineas que conecten al seleccionar el material pero creo que seria mejor el estilo mapa [...] las regiones son las familias, quizas el centro de la region es el que tiene mas pureza y la direccion hacia la que se separa es en direccion a su segundo material mas cercano, el tamaño de la region se determina por los materiales que haya y puedes elegir con un toggle que salgan en gris los que no tienes [...] en el zoom out selecciones las familias y te salen a la derecha lista de materiales en el zoom in puedes hacer click en los materiales y te sale a la derecha [...] una ficha con lo principal del material obviando las notas [...] iconos aun por definir». Antes, sobre los datos: «creo que los datos tiene que exitir 100% en la app otra cosa es que luego aparezcan de manera evidente en el banco o no».

**Jugar con sentido** (orko kill, 2026-11-10, literal): «va en el sentido que busco de "gamificar" materias con su descubrimiento y aun asi tienen una aplicacion real que ayuda a encontrarlas, no solo es por hacerlo interesante tambien lo hace practico». Y: «es mas practico que se sepa y se vea aunque no lo tienes, para limpiar ruido una opcion de mostrar solo tus materiales o todos los dados de alta». Lectura (propuesta): cada guiño de juego tiene que servir además para encontrar o entender algo; el material que no tienes se ve con su nombre, en gris.

**Esqueleto primero, visuales después** (orko kill, 2026-11-10, literal): «hay un problema las ideas funcionan pero los diseños no, quizás hay que buscar otra manera de hacerlo o seleccionar assets o crearlos/ buscarlos a mano usaremos iteraciones así como maquetas conceptuales pero simplemente no son un resultado aceptable como app osea que lo que importa decidiremos el esqueleto y luego veré cómo hacemos que los visuales estén a la altura». Lectura (propuesta): los bocetos son maquetas conceptuales, no diseño final. Ahora se decide el esqueleto (pantallas, estructura, funciones, flujos); los visuales (assets elegidos, buscados o hechos a mano) son un paso aparte que lleva el usuario.

**El mapa de materiales, tercera vuelta** (orko kill, 2026-11-10, literal): «las regiones creo que funcionan mejor si de lejos el zoom out solo sale el tag del material en el medio de la region centrado y al ampliar el name tag desaparece y se quedan solo los puntos, es mas clean»; «lo de los filtros y todo eso creo que mejor dentro del mapa en la parte de arriba como opciones lo de seleccion del material ahora esta muy bien luego que desde el mismo material te deje lo de hacer una dilucion y hacer una cata tal y como esta y yo diria que en la parte de arriba similar a la referencia del mapa de monster hunter tienes otros tabs del material como por ejemplo las notas y descripciones y otra tab de con que combina bien en que perfumes y acordes lo usa el usuario etc... la idea es que se sintetice por porciones la info del material en su ficha por aqui tambien de manera que el propio buscador de materiales te deja leer la ficha de manera comoda».

**Cómo se itera** (orko kill, 2026-11-11, literal): «mas que preguntas yo creo que lo mejor seria mirar a los referentes y hacer iteraciones de varias pruebas en tandas por ejemplo 3 de golpe y digo que me gusta de cada y asi se va acotando». Lectura (propuesta): cada pantalla se explora en tandas de tres esqueletos distintos, sacados de los referentes con «Sí»; el usuario dice qué le gusta de cada uno y la siguiente tanda acota.

**Nueve conceptos** (orko kill, 2026-11-11, literal): «Saca 9 distribuciones y hazlas de otros apartados también conservando las funcionalidades diseñadas para cada uno de los apartados pero con libertad para cambiar drásticamente las distribuciones [...] esto es redesign así que se pueden proponer cambios más grandes como donde queda el menú de cambiar entre funcionalidades [...] basa cada una en innovaciones de los diferentes referentes seleccionados». Hechos: «Nueve conceptos» (artifact privado), cada uno con órgano, diluciones y códice: 1 mostrador de botica, 2 órgano de perfumista, 3 baúl de viaje, 4 banco de alquimista, 5 libro impreso, 6 hoja de personaje, 7 colección de láminas, 8 diario de mapa, 9 paneles con notas contextuales. Pendiente: que el usuario los evalúe.

**Las maquetas de V3-104** (artifacts privados del usuario en claude.ai; las abre con su cuenta):
- El alma de Perfumería, el diagnóstico: https://claude.ai/artifact/Ajkki1Fqs2wA4iV3pCrdhU
- El taller, la ficha del códice y el órgano con el inventario de funciones del banco: https://claude.ai/artifact/LkK7FY49NPeaE3aGw7cm51
- Tablones de Perfumería, los referentes puntuados: https://claude.ai/artifact/LDDT1yUVkkYzGtuWWFpFqF
- El plano de materiales, primera vuelta: https://claude.ai/artifact/87WFEF2CGKdiikSF7HfdwG
- El mapa de materiales, regiones por familia: https://claude.ai/artifact/P5sYnV2gFo9bkXky5x654Q
- Tres órganos: https://claude.ai/artifact/6ef3mxncYMC8AFtfz1ucYE
- Nueve conceptos: https://claude.ai/artifact/C3aFfERP33QgR5fBgqQkHj

**Lectura** (de la sesión, propuesta): la ficha queda en banda del nombre con la presencia del material (Codex, Bottles, Strips, Dilutions, Formulas, Perfumes, cada uno un enlace a su sitio), la entrada en una franja tipo ex-libris (categoría arriba, icono en medio, lectura debajo), el carácter con notas al margen firmadas y las notas en un cuaderno con pestañas. El menú es un riel de iconos y las etiquetas van en letra normal, sin versalitas. Los iconos de nota, impacto, fuerza y duración están por elegir en el estudio de iconos del boceto; la silueta por familia y la esfera, en `docs/a-futuro.md`.

## V3-105 · El uso habitual también de otras referencias, no solo de TGSC (decidida por el usuario el 2026-11-19; cambia la regla de la tanda 46)

**Pregunta** (de la sesión): la tanda 60 dejó sin uso habitual los 45 materiales nuevos porque solo contaba como uso la cifra de TGSC («up to X % in the fragrance concentrate», con su base), y TGSC no deja leer sus páginas a un script (403). Lo que dicen Fraterworks, Perfumer's Apprentice, la casa o Scentspiracy («use 0,1–2 %», la mediana de Fraterworks) quedó en las notas. ¿Se acepta como uso habitual?

**Respuesta literal** (el usuario, 2026-11-19): «si sigue con la 2 y acepta las dosis de otras referencias».

**Lectura** (de la sesión, propuesta):

- **Cuenta como uso habitual la cifra de cualquier referencia de las que ya se leen** (la casa, Fraterworks, Perfumer's Apprentice, Scentspiracy, PerfumersWorld, Premiere Peau…), con su frase literal y su URL, como literatura. Nunca es un límite de IFRA.
- **La base, la que diga la frase:** «of the concentrate» o «in the fragrance concentrate», concentrado; «in the finished fragrance» o «in fine fragrance», producto acabado; si no lo dice, «sin declarar».
- **Un rango** («0,1–2 %», «traces to 1 %») da mínimo y máximo; **una mediana de uso** (Fraterworks) da el típico, no el máximo. Una frase sin cifra («dose in traces») no da uso.
- **Lo que no se usa:** una frase reconstruida o resumida, sin copia literal; la dosis de una página del material diluido (su % es el de la dilución).

## V3-106 · El Cuaderno es la evaluación en tiras; «Strips» deja de ser un área (decidida por el usuario el 2026-11-17)

**Contexto:** el usuario evaluó los «Nueve conceptos» de V3-104 por piezas, no por concepto entero, con cuatro capturas: las hojas apiladas con lengüetas al lado (concepto 1, el panel de IFRA), las áreas como cartas numeradas (concepto 7), el códice como álbum de láminas con la banda de la familia, lo no encontrado en punteado y las diluciones apiladas detrás (concepto 7), y el libro abierto con lengüetas de cuero en el borde (concepto 8).

**Literal** (orko kill, 2026-11-17): «Estos son algunos de los ejemplos pero no me hustan en el mismo concepto que estan aplicados sino para premisas concretas, el notebook me gustaria que fuese para contener los olores en una evaluacion, quizas diria que, sea la herramienta y la documentacion de cuando evaluas en tiras, cad vez que pasas pagina puedes crear un batch, en la izquierda añades los materiales y en la derecha todo lo que tienes por rellenar del material, las lenguas o tabs son para registrar cada tiempo dentro de la evaluacion, creo que es uno de estos casos que se hace una funcion practica relacionada con la tematica y verosimil.»

Ante la pregunta de qué pasa con el área «Strips» y con el plan, que vivía en el Cuaderno, eligió la opción A: «A, y monta el selector con esos tokens».

**Decisión:**
- **El Cuaderno (Notebook) es la herramienta y el registro de la evaluación en tiras.** Cada doble página es una tanda: pasar página crea una tanda nueva. En la página izquierda se añaden los materiales de la tanda; en la derecha, lo que hay que rellenar de cada material. Las lengüetas del borde son los tiempos de la evaluación: cada una registra cómo huele la tira en ese momento.
- **«Strips» deja de ser un área**: el Cuaderno la absorbe. Quedan cuatro áreas: Organ, Codex, Drawers y Notebook.
- **El plan sigue dentro de cada fórmula, en el Órgano**, como ya decía V3-100.

**Abierto, para el usuario:** qué tiempos lleva cada tanda (fijos o los que añade él) y qué se rellena de cada material. La maqueta del selector usa como ejemplo 0 min, 15 min, 1 h, 4 h y 24 h, e impresión, intensidad de 1 a 5, cambios desde el tiempo anterior y notas; son de la sesión, no decididos.

**Los tokens** de estas piezas se eligen sobre imágenes en el selector «Tokens del taller» (artifact privado del usuario, https://claude.ai/artifact/SgfYSeCj2JKX3Xgbw4eCLf). Para cada grupo enseña el valor de las maquetas («conceptos»), el de D-0010 («actual») y alternativas de la sesión («propuesta»), con el contraste en vivo. Lo que guarde ahí irá al vault como decisión, porque cambia la dirección de color de D-0010.

## V3-108 · «El certificado no declara sustancias restringidas»: una marca, acotado y nunca dentro (pedida por el usuario el 2026-11-23)

**Contexto:** el certificado IFRA de Biolandes de su Wool Absolute (F2915, que publica Fraterworks) dice «RESTRICTED MATERIAL(S) / MATIERE(S) RESTREINTE(S) None / Aucune», con un límite de detección del 0,001 %. La app no tenía cómo guardarlo: un natural sin constituyentes es «sin datos» (§3.4, §5.3), y lo desconocido no vale cero. La sesión propuso «una marca "el certificado no declara restringidas", que dé "acotado", nunca "dentro"» (tanda 64).

**Literal** (2026-11-23): «Sí, añade la marca para Wool ya me llego todo».

**Decisión (lectura de la sesión, para que la confirmes):**
- La marca es una afirmación del material (V3-39), en `regulations`: `kind` = `requirement`, `group_key` = `declares-none`, con el documento como fuente. No cambia el esquema ni el motor (`src/core/`): lo lee el adaptador, `src/db/to-ifra.ts`.
- **Desde la literatura** (un documento público del mismo producto, no tu frasco): el material deja de ser «sin datos» y cuenta una carga desconocida bajo un techo del 100 %, así que la fórmula sale **acotada, nunca dentro**, y la ficha dice «supuesto, no probado». Dentro de un acorde lleva su parte.
- **Desde el certificado de tu frasco** (autoridad `lot` o `product`): acreditada, como condición, sin carga.
- Solo vale para un material sin constituyentes: si los tiene, mandan ellos.
- Primera, tanda 65: Wool Absolute.

## V3-109 · Los naturales, con un estándar holgado: basta el documento público del producto (dicha por el usuario el 2026-11-23)

**Contexto:** tras la tanda 66, la sesión preguntó si con el pedido había llegado el certificado del lote de Wool Absolute (para que su marca de V3-108 pasara de «supuesto» a «acreditada») y de Fig, Hot Milk y Pear Bold Base.

**Literal** (2026-11-23): «no venia nada del lote para wool y para cafe en general los naturales usamos un estandar un poco holgado esta es la manera de funcionar».

**Lectura (de la sesión, para que la confirmes):**
- En los naturales no se esperan ni se piden los documentos del lote: valen los públicos del mismo producto (los que enlaza la tienda, los de la casa o los de otra tienda que vende ese producto), y, si no hay, los de ese natural de otro productor, como literatura. Es lo que hicieron las tandas 60 y 64.
- **La app no cambia:** lo que sale de esos documentos sigue siendo literatura y da «acotado», nunca «dentro» (V3-7, V3-108). «Holgado» es qué documentos se aceptan, no cómo se lee IFRA.
- No se vuelve a preguntar por el lote de un natural; si algún día llega uno, entra como `lot` y manda (V3-39).

## Pendientes

- **Las preguntas de «Antes de empezar» están cerradas** (V3-12 a V3-20), y la bandeja del laboratorio, llevada (V3-23 a V3-26).
- Después, la fase 0 del plan ejecutivo.

## V3-110 · Etiquetas por lotes en la Marklife P15 (numerada V3-105 en su rama hasta que otra V3-105 llegó antes a `main`), desde la web y con QR (decidida por el usuario el 2026-11-18; desarrolla V3-55)

**Literal** (orko kill, 2026-11-18): «las etiquetas son para que cada dilucion tenga una etiqueta del diluyente dilucion cas... pero ademas de eso estaba pensado en un sistema de qr que permitiese identificar cada material, para un paso futuro en el que pueda escanear cada bote con la app y automaticamente se me agregue el material... pero principalmente es establecer el sistema para crear etiquetas». En la tarjeta, la ruta: «Directa desde la web (Recomendada)». Y después: «mi planteamiento inicial era que el qr sirviera para que en la formulacion se escanee el material y no se tenga que poner manualmente».

**Lectura** (de la sesión, propuesta):

- **La ruta:** la app manda las etiquetas a la P15 por Web Bluetooth (Chrome, Edge u Opera en escritorio y Android; no Safari ni iPhone), con `@thermal-label/marklife-web` (MIT; la P15 figura «verified»: cabezal de 96 puntos a 203 ppp, unos 12 mm). Se descartó `marklife-label-printer-web-kit` porque su licencia prohíbe redistribuirlo (cerraría la puerta al producto), y el emulador.
- **La etiqueta de dilución:** material, CAS, % y diluyente, fecha y un QR. Apaisada: el QR a la izquierda y el texto a la derecha.
- **El QR lleva un código corto, no un enlace:** `PF1:D:<id>` para un frasco y `PF1:M:<id>` para un material (el id sin guiones). Un enlace no cabe legible en 12 mm; el código cabe en un QR versión 2 (25 módulos, 3 puntos por módulo, unos 9 mm). Lo leerá el escáner del banco (paso siguiente, sin hacer): con la cámara (Chrome en Android) o con un lector USB/Bluetooth que escribe el código en la barra de añadir; el frasco trae su material y su dilución exacta.
- **Un código asignado, no uno sacado de los datos.** Literal (2026-11-18): «los flascos vienen y se van, el qr tiene que identificar no solo el material sino el % […] mi intuicion me hace pensar que el sistema de datos es mejor que vaya por asignar string de numeros largos unicos que se identifiquen y de ahi tirar». El código es el id del frasco (UUID, asignado al crearlo, nunca reutilizado): dos frascos iguales no se confunden, corregir los pesos no invalida la etiqueta, un frasco archivado no se reutiliza y no hace falta un contador central (sin conexión, varios dispositivos). El material, el %, los diluyentes y la fecha salen de la base de datos al escanear.
- **También la importación de Excel de la app Marklife.** Literal (2026-11-18): «hay una manera de la p15 para importar por tablas creo que excel el material a imprimir de manera que haga todo el batch de impresiones de corrido, esto es lo que ahorra mas tiempo, el qr se puede quedar en png pero el resto tiene que estar en un modo que no pierda la calidad en la impresion». El manual de la P15 lo confirma («Excel: Support for batch printing from Excel data»), sin decir el formato. La app descarga un .xlsx (Material, Strength, CAS, Date, Code; todo texto); el QR lo genera la app Marklife desde la columna Code. El formato exacto, por confirmar con capturas de la app.
- **La cinta:** se elige en la pantalla (12×40, 14×40, 15×30, 15×50 o continua de 15 mm).

**La página de prueba (2026-11-24).** El usuario, tras ver que la app Marklife no abre ni el .xlsx ni el .csv («Document format error»): «lo que pensaba era buscar una solución orientada a pasar por encima la app»; «simplemente que de los datos que se le pongan desde el ordenador envíe a la impresora la información para sacar etiquetas como estas»; y «Sí, empieza con la página de prueba». El diseño: «nombre y dilución en grande en una línea cas y fecha más pequeña letra debajo y todo en la misma etiqueta». **Hecho (propuesta de la sesión):** `etiquetas.html`, una página aparte que no necesita cuenta: una etiqueta por línea («grande | pequeña»), sin QR, dibujada a los puntos de la impresora y mandada a la P15 por Bluetooth con el mismo controlador. Añade la cinta continua de 15 mm cortada a 70 mm, donde la línea grande sale a unos 4,5 mm. La importación de Excel de la app Marklife queda descartada mientras no se sepa qué formato acepta.

## V3-111 · Reglas duras del código, vigiladas por una prueba, y el peinado por lotes (decidida por el usuario el 2026-11-25)

**Literal** (el usuario, 2026-11-24, al pedir el assessment): «en cuanto a código hay cosas viviendo en varios sitios a la vez que deberían estar juntas o hay cosas que estan juntas que deberían agruparse por tipos como tener hardcodeados parámetros de diseño en el código de la función.. no se haría falta un peinado del código y el funcionamiento interno una revisión de carácter técnico es lo que propongo». Y el 2026-11-25, tras leerlo: «si adelante estoy 100% de acuerdo en abrir las 9 pr de hecho se pueden abrir por lotes las que sean compatibles para agilizar, mas alla de esto lo que se tendra que apuntar son reglas duras con lo que respecta a los problemas encontrados para que no se tenga que ir limpiando el codigo cada tanto, en general te diria que la prioridad es llevar esta auditoria en las partes de la app que no se ven»; «basicamente un cleanup o unpeinado de la parte del codigo»; «se puede empezar ya directo con los cambios cuando acabe el plan y auditoria lo autorizo».

**Lectura** (de la sesión, propuesta):

- **Las reglas** están en `v3/CLAUDE.md`, «Reglas duras del código» (R1 a R9), y cada una que se puede medir la vigila `v3/src/rules.node.test.ts`, que corre con `npm test`: si una PR la rompe, sale en rojo.
- **La deuda de hoy es un trinquete:** `v3/src/rules.baseline.json` guarda la cifra de cada archivo. La prueba falla si sube (se ha roto la regla) y también si baja sin bajar el tope (para que la mejora no se pueda deshacer). Subir un tope pide el sí del usuario, citado en el commit.
- **El peinado va por lotes**, uno detrás de otro porque tocan las mismas importaciones: cada lote es una PR a `main` desde la rama de la sesión, con un commit por cambio. El plan y la auditoría: el documento «Assessment de la app v3».
- **Nada cambia en pantalla** en el peinado. Pasar a la base de datos lo que hoy vive en el navegador (preferencias por material, tandas de etiquetas) es otra decisión, del usuario.

## V3-112 · Lo que viene diluido de fábrica se dice al dar de alta tu frasco (decidida por el usuario el 2026-11-25)

**Literal** (2026-11-25):

> ayudame a resolver 2 problemas primero el que se tenga en cuenta el diluyente en el que viene en las tablas, de diluciones podria estar en una de las columnas un diluyente diferente si es el caso de que el material de fabrica viene diluido y tambien mirar si el material en mi inventario esta hardcoded con el de fabrica o no, y como resolcerlo, el problema de estar hardcoded con el de fabrica es que se pierda la informacion del diluyente al hacer diluciones nuevas

> creo que la mejor opcion es que al dar de alta el material se de la pureza asi cada vez que se seleccione entre los materiales que tienes se tiene en cuenta donde viene y al hacer diluciones lo que se hace es computar el estado del de fabrica con el estado de la dilucion, y el de fabrica sale de dar de alta un material del glosario y en algun sitio concreto matizar que viene diluido y con que esta diluido

> lo digo al dar de alta tu frasco de entre los que hay si

**Lectura:** el material sigue siendo el puro (como en las tandas 42 y 66); el estado en que llega
(«al 10 % en IPM») se dice una vez, en la ficha de tu versión, apartado «Comes diluted», y se
guarda como su frasco de fábrica (sin columna nueva: propuesta de la sesión). Cada vez que se elige
el material (una fila de «Add & weigh», «New dilution», la importación, la barra del banco) parte de
ese frasco, y la dilución nueva lleva su parte del diluyente de fábrica más lo añadido
(`calc.ts`). La «Purity» del material queda para la pureza del grado (propuesta de la sesión). La
tabla de diluciones puede decir el diluyente de fábrica (`from_diluent`, «Diluyente de fábrica»):
elige tu frasco en ese diluyente y avisa si el tuyo está en otro. La importación no crea frascos de
fábrica: si falta, avisa y se da de alta en la ficha.

## V3-113 · Cada constituyente cuenta una vez para IFRA, y los que solo tienen nombre también cuentan (propuesta de la sesión, 2026-11-27; pedida por el usuario)

**Literal** (orko kill, 2026-11-27): «probar que todos los materiales tengan ifra en orden con pruebas d els web que no haya el bug de la bergamota con 2000% por encima de ifra con una gota … y que se asegure que se solapan los constituyentes de la manera adecuada que no haya problemas con lo que debería dar un material de ifra y lo que da».

**Lectura** (de la sesión, propuesta; por confirmar al fusionar la PR):

- **Un nombre sin CAS es la molécula de ese nombre.** «Citral», «Carvone – III/333», «Isoeugenol» de una declaración se leen como la molécula común que se llama así (sin el número del anexo III de la UE ni lo que va entre paréntesis), si es una sola; si no, como el estándar de IFRA de ese nombre. Antes no contaban para IFRA: el citral del ajenjo o el de la opopónax se perdían. Si dos moléculas comparten el nombre, sigue siendo desconocido.
- **Dos documentos del mismo estándar dicen lo mismo dos veces.** Por estándar, cuentan los documentos de más autoridad (lote o producto sobre anexo, anexo sobre literatura, V3-39) y, entre ellos, el que da más; dentro de un documento, sus miembros se suman. Antes el ajenjo daba 102 % de tuyona (el certificado, 60 %, más la beta-tuyona del anexo, 42 %) y la carvona del Ambrarome contaba dos veces.
- **Un material regulado entero ya lleva sus isómeros.** El Iso E Super es OTNE como tal; el Arborone que lleva dentro no suma otro 8,5 % de OTNE.
- **Un estándar de aceite de piel por expresión no es de un destilado ni de otra parte de la planta** («Lime oil expressed», «Bitter orange peel oil expressed»). IFRA lista CAS genéricos de *Citrus aurantium* que comparten el petitgrain (hoja) y el neroli (flor): ya no cargan el tope fototóxico de la naranja amarga. Lo que el dato no dice (sin parte ni proceso) lo sigue cargando (§1.2).
- **La bergamota sin bergaptenos** (V3-103): la tanda 54 nunca se aprobó, así que el error seguía en la web. Rehecha sobre los datos de hoy y aprobada (orko kill, 2026-11-27, en la tarjeta del hilo: «Aprobar la tanda 54 (Opella)»).

Código: `v3/src/db/ifra-loads.ts` y `to-ifra.ts`; pruebas en `to-ifra-overlap.test.ts`; la auditoría repetible, `v3/scripts/auditoria-ifra.test.ts`. `src/core/` no cambia.

## V3-114 · «Acotado con margen» y «acotado justo»: el umbral es la mitad del límite (decidida por el usuario el 2026-11-29; desarrolla V3-7)

*Numerada V3-114 porque las PR abiertas usan ya V3-112 (#100, que choca con la V3-112 de `main`) y
V3-113 (#111).*

**De dónde sale:** S-7 del repo S-RPA. El usuario, a la recomendación de mantener V3-7 y separar
los dos «acotados»: «Ifra de acuerdo». El umbral quedó por fijar.

**Pregunta** (tarjeta del hilo, 2026-11-29): «¿A partir de qué peor caso es "acotado con margen"?»,
con tres opciones (hasta el 50, el 80 o el 90 % del límite) y la recomendación del 50 %.

**Respuesta:** el usuario eligió en la tarjeta «Hasta el 50 % del límite» (2026-11-29, 15:16 de
Madrid).

**Cómo se aplica:** un techo «acotado» (no probado, pero su peor caso no llega al límite: V3-7 y
P31) es **con margen** si ese peor caso usa como mucho la mitad del límite, y **justo** si pasa de
la mitad. El 50 % exacto es con margen. Vale igual para un grupo sumado contra sus techos (la suma
de sus partes). Lo que no se puede medir cuenta como justo. Ninguno de los dos es «dentro»: V3-7 no
cambia, y `src/core/` tampoco (el umbral vive en `src/lib/ifra-bounded.ts`).

- **La etiqueta de la fórmula** (biblioteca e inicio): «IFRA: within at worst, with margin» o
  «IFRA: within at worst, tight». El inicio avisa de las justas, después de las que pasan y de las
  parciales (propuesta de la sesión).
- **La caja de IFRA del banco:** la pastilla dice «bounded, with margin» (azul) o «bounded, tight»
  (ámbar), con una explicación al pasar el ratón.
- **El panel:** la barra y la cifra de una sustancia acotada y justa, en ámbar.

**Por qué** (de la recomendación de la tarjeta): el peor caso ya cuenta cada cifra de literatura o de
consenso en el máximo de su fuente, pero un lote real puede pasar lo publicado; un factor 2 cubre eso
y los errores de pesada y de dilución (una dilución del laboratorio salió un 9 % por encima de la
receta, `perfumeria-lab/operaciones/diluciones.md`). Es un criterio de la sesión, sin fuente
reguladora.

## V3-115 · Un límite orientativo, aparte de IFRA y del fabricante (decidida por el usuario el 2026-11-25)

*Numerada V3-112 en su rama (PR #100) hasta que otra V3-112 llegó antes a `main`; V3-113 y V3-114 las usan las PR #111 y #112. Renumerada el 2026-12-01, como su tanda (de la 68 a la 69).*

**Contexto:** la bandeja del laboratorio (2026-11-25): la app no daba límite IFRA al Meta Cresol 10 % (DPG) de Perfumiarz. IFRA no regula el m-cresol (108-39-4): el estándar 260 es del p-cresol (106-44-5) y de los cresoles mezclados (1319-77-3), por despigmentación, y RIFM, el CIR (2006) y el informe australiano (IMAP) dicen que el m-cresol al 0,5 % no despigmenta. La investigación, con sus citas: `investigaciones/2026-11-25-meta-cresol-ifra.md`, en la carpeta del proyecto.

**Literal** (orko kill, 2026-11-25): «vale entonce pcresol la regulacion que es mcresol el uso orientativo y un limite orientativo que lo mas seguro es que sea mas alto que pcresol pero no lo dejaria mucho mas alto para no dar falsa seguridad, que propones?». A la propuesta de la sesión (0,027 % en la categoría 4, la tabla de RIFM del o-cresol, que tampoco tiene ensayos de sensibilización y usa el umbral por defecto de las moléculas reactivas): «vale ahora creo que si esta cerrado y apruebo el limite». En la tarjeta, a «¿Cómo guardo el 0,027 % orientativo, si la app hoy solo admite límites de IFRA o del fabricante?», eligió «Tipo nuevo: límite orientativo».

**Lectura** (de la sesión, propuesta):

- **Un tercer régimen en `regulations`: `guidance`**, junto a `ifra` y `manufacturer`. Es un límite por analogía para un material que IFRA no regula, con su fuente. No es de IFRA ni de un fabricante.
- **La comprobación lo cuenta como un tope de fabricante (P62):** suma la sustancia venga de donde venga y la juzga aparte («Topes aparte de IFRA»), sin decidir las dos lecturas de IFRA. Su carga va siempre como cota, nunca como cifra probada: nunca da «dentro» (V3-7).
- **La ficha no dice que IFRA le ponga techo:** su estado IFRA sale de lo que dice IFRA (en el m-cresol, por su p-cresol: «por constituyentes»), y el límite orientativo sale en su propia fila, «Guidance (not IFRA)».
- **Primero, el m-cresol:** 0,027 % en la categoría 4 (tanda 69, antes 68), con la cita de RIFM 2021 (o-cresol, tabla 1) y la lectura por analogía.

## V3-116 · Los datasets de olor entran todos, marcados por licencia (decidida por el usuario el 2026-12-01)

**Pregunta** (tarjeta del hilo «Recopilar datasets de materiales para la app»): ¿qué datasets pueden entrar en la app mientras sea solo tuya? **Respuesta:** el usuario eligió en la tarjeta «Todos, marcando los de uso personal»: «Entran TGSC, Leffingwell, Arctander y los demás, cada uno con su licencia; si la app se abre a otros, los de uso personal se ocultan.»

- **Cada dataset es una fuente con su licencia y un uso:** `producto` (PubChem, OPERA, ClassyFire) o `personal` (TGSC, Leffingwell, Arctander, OlfactionBase, Sigma, PerfuMate…). Abrir la app a otros obliga a ocultar lo `personal`, no a rehacerlo.
- **Propuesta de la sesión, sin confirmar:** el resto de `docs-v3/tareas/2026-12-01-datasets.md` §3 (eje de votación con los 27 descriptores del FIG, una copia no suma voto, ★ con dos fuentes independientes) y el plan por tandas de §4.

## V3-117 · Las familias, en dos niveles: tus 10 arriba y el FIG debajo (decidida por el usuario el 2026-12-01; cierra A10)

**Pregunta** (la sesión, tres salidas: dos niveles, el FIG como vocabulario único, o solo tus 10). **Literal del usuario** (2026-12-01): «los 10 niveles mios salieron de una adaptacion de los fig entonces fig debajo me parece bien pero hay que tener en cuenta tambien si el nivel base, el que yo establezco puede ser mas parsimoniosos con otros data sets pues fue diseñado solo entorno a fig».

- **Arriba, las 10 familias de V3-76**, las que se ven y colorean. **Debajo, los 27 descriptores del FIG**, como subfamilia y como eje en que vota cada dataset. Cada dataset se traduce solo al FIG; el FIG pasa a las 10 por la columna `covers` de la paleta.
- **Propuesta de la sesión, sin confirmar:** con los otros datasets, el único cambio del nivel de arriba que mejora el consenso es Amber → woody (`docs-v3/tareas/2026-12-01-datasets.md` §7).

## V3-118 · transformed se recluta por estructura y proceso, también en los datasets nuevos (decidida por el usuario el 2026-12-01)

**Pregunta** (la sesión): transformed se define por el proceso (calor, fermentación, corte), que los datasets de olor no ven; ¿se asigna por una regla de estructura? **Literal del usuario** (2026-12-01): «si apruebo la regla que reclute a transformed con esas caracteristicas y tambien que aplique para los nuevos datasets».

- **La regla** (`migracion-v3/web/datasets/transformado.py`): azufre (tioles, sulfuros, tiazoles, tiofenos), N aromático (pirazinas, piridinas, pirroles), ácidos carboxílicos de 10 C o menos, dicetonas vecinales y furanonas. Recoge 79 de las 91 moléculas del diseño original (pieza 11).
- **Vale para lo común y para todo material que llegue de un dataset.** El consenso de olor decide solo entre las otras nueve familias.
- **Propuesta de la sesión, sin confirmar:** los naturales, por su proceso (tostado, ahumado, pirolizado, fermentado); el indol y el IBQ, excluidos a mano; lo que marque la regla se confirma en una lista antes de cada tanda.

## V3-119 · En el consenso de familia, Amber no vota y Musk vota animal (decidida por el usuario el 2026-12-01)

**Pregunta** (la sesión): «¿Te vale así: Musk vota animal, Amber no vota, y los empates de almizcle a tu lista de revisión?». **Literal del usuario** (2026-12-01): «si adelante». Antes había fijado el criterio: «creo que manda la identidad de lo que huela antes de lo que sea, por ejemplo si un musk huele floral es mas floral que animalico aunque se diga musk».

- «Amber» del FIG no vota familia: junta ámbar amaderados y ámbar gris. «Musk like» sigue votando animal.
- Cuando los datasets empatan y desempata la familia que ya tiene la app (Galaxolide, Tonalide, Velvione), decide el usuario por cómo huele.

## V3-120 · Cómo se resuelven los conflictos de familia (decidida por el usuario el 2026-12-01)

**Literal del usuario** (2026-12-01): «el problema aqui es que algunos clasificadores tiran mas a lo que es y otros a lo que huele, el galaxiolide es un musk pero no huele a animal … en el caso de indol diria que tira mas floral por ejemplo el pcresol tira mas a animalico»; «estos almizcles de momento a floral luego ya iteraremos quizas hay que replantear algo». Descartó dar dos familias: «para la multidescripcion ya esta el otro nivel "el de fig"».

- **Filtro «lo que es / lo que huele»:** en cada fuente, «musk» solo vota si es lo único que dice; si describe el olor, votan las demás palabras. Amber no vota (V3-119).
- **En empate, manda la palabra principal de cada fuente** (criterio A). Con una sola fuente, se queda la familia de la app.
- **Excepciones del usuario por material:** para-cresol → animal; indol → floral; los almizcles limpios (Galaxolide, Habanolide, Ethylene brassylate, Exaltolide, Tonalide, Velvione, Edenolide, Musk decenone) → floral, de momento.
- **Pendiente** (en `docs/a-futuro.md` si se confirma): replantear dónde van los almizcles limpios.

## V3-121 · Tinturas y aislados naturales sin documento: el peor caso, por el aceite de su planta (decidida por el usuario el 2026-12-02; desarrolla V3-29 y V3-7)

**Contexto:** de los 216 materiales de la cuenta, las tinturas y los aislados naturales sin documento
del producto salían «sin datos» (V3-29) y nunca cerraban IFRA.

**Literal** (S Mort, 2026-12-02): «las tinturas se busca una genérica que haga de guía los naturales
aisalados lo mismo, con que suele salir si tienen algo de residuo». En la tarjeta del hilo eligió
«Por el aceite de la planta»: «Aislado 98 %: hasta un 2 % de su aceite de origen. Tintura: tanto
aceite como rinde la planta, como si fuera 1:1».

**Lectura:**

- **Una tintura** lleva como mucho tanto aceite como rinde su planta (el rendimiento máximo
  publicado, como si se macerara 1:1). Cada constituyente: su máximo en el aceite por ese
  rendimiento, como `max` de literatura. Si la app ya tiene el aceite, se enlaza (tanda 72).
- **Un aislado natural al 98 %** lleva como mucho un 2 % de su aceite de origen, con la composición
  que la app tenga de ese aceite (tanda 73). Sin aceite con datos, o sin pureza en el nombre, sigue
  como V3-29.
- **Todo es literatura:** sale acotado, nunca dentro (V3-7). El certificado de análisis del frasco
  manda sobre esto en cuanto llega.

## V3-122 · Los alérgenos de la UE de un perfume terminado (pedida por el usuario el 2026-12-04; la lectura es propuesta de la sesión)

**Literal del usuario** (2026-12-04): «dentro de la fórmula haya una función que te calcule exactamente
los alérgenos que se tienen que declarar … cuando lo dé como perfume, le puedo dar un botón que sea
crear la etiqueta de alérgenos, y si se puede crear en etiqueta o si no se hace en QR, o que como mínimo
haya la información de texto de los alérgenos»; «no hace falta que esté para todas las cosas, solo para
lo que se hace perfume, porque si no va a quedar muy caótico». Resuelve lo que V3-56 dejó aparte.

**Lectura (propuesta de la sesión):**

- **Qué es:** el Anexo III del Reglamento (CE) 1223/2009 tal como lo dejó el 2023/1545: 81 entradas
  (moléculas y aceites enteros) que se declaran en la lista de ingredientes por encima del 0,001 % del
  producto final en lo que se queda en la piel. No es IFRA (topes de uso) ni la SDS/CLP (peligro del
  concentrado). Tanda 83, tabla `eu_allergens`, capa de regulación aparte, como la de IFRA.
- **Cómo se cuenta:** con el motor de IFRA, cada entrada como una «sustancia» con su umbral de tope,
  sobre el lote final (con el alcohol). Se suma venga de donde venga; un aceite de la lista se declara
  por su nombre y además por lo que lleva. Una cifra de literatura cuenta su máximo: si solo el peor
  caso pasa el umbral, se declara igual, marcado con «*». Lo que no tiene composición se nombra aparte.
- **Dónde:** solo en las fórmulas marcadas «terminada»: un botón en la cabecera del banco abre la
  lista, de más a menos, con el texto para copiar y un QR de ese texto. Cómo va a la etiqueta (texto o
  QR en la P15) queda para cuando el usuario lo decida.

## V3-123 · La paleta es lo que tienes, y se comparte como una página (pedida por el usuario el 2026-12-05; la regla es propuesta de la sesión, aprobada)

**Literal del usuario** (2026-12-05): «hay algún material que simplemente no tengo y que está ahí, figura
ahí en la paleta … tendría que haber una función de exportar la paleta, pero de una manera un poco más
comprensible»; «un file en HTML que tenga un buscador y que te deje como filtrar … para un compañero que
quiere ver los materiales que tengo … una pequeña descripción y el buscador». Ante el plan: «Todo eso
bien u la paleta perfecto lo único es revisar antes todos los materiales por consistencia a ver si de
verdad los tengo y cortar duplicados como salicilato de bencilo».

**Por qué fallaba:** la paleta sacaba todo material a tu nombre. Se colaban los provisionales que creó
la importación de tus fórmulas viejas (22: nombres de una fórmula, no frascos, como Benzyl salicylate
dos veces o «trufa abs»), los disolventes y lo gastado o archivado; y no salían los comunes marcados
«lo tengo».

**La regla (propuesta de la sesión, aprobada):** tus versiones y materiales propios, y los comunes con
«lo tengo» si no tienes ya una versión suya; nunca una fórmula congelada, un disolvente ni lo
«depleted» o «archived»; un provisional, solo con un frasco tuyo o con «lo tengo»; dos con el mismo
nombre, tienda y producto, uno (el que tiene frascos). Lo que queda fuera se lista al final del
Markdown con su porqué (`glossary/palette-export.ts`).

**La página:** «Share palette (.html)» descarga un solo archivo que se abre sin la app ni red
(`glossary/palette-page.ts`): dos líneas por material (color de la familia, nombre, CAS, salida,
corazón o fondo, horas en tira, impacto en cinco puntos y tus frascos; debajo, las facetas o el primer
descriptor), con buscador, familias y orden. Sin IFRA ni datos físicos. En inglés, como la app (V3-71).

## V3-124 · El plan se pesa en mg, gota a gota, y se dicta campo a campo (decidida por el usuario el 2026-12-10; el cómo es propuesta de la sesión)

**Literal del usuario** (2026-12-10): «trabajar con partes es muy práctico, pero da a veces lugar a errores porque luego
los materiales tienen diferentes pesos»; «el plan no fallaba en la intensidad … Es más bien por cómo funcionaban los
pesos. Puede haber hasta un error del doble»; «yo diría de hacerlo los miligramos en la báscula gota a gota, tal y como
se van aplicando»; «el dictado debería funcionar primero identificando el material y luego identificando los gramos …
identificando también las diluciones»; «que no tenga que identificarlo todo de golpe, sino que se vaya identificando
conforme lo agrego»; «si doy de alta un material y el frasco se ha puesto uno incorrecto, se pueda cambiar al frasco
correcto sin que se quite el material y sin que se quiten los gramos»; «utilice el propio motor de búsqueda que ya hay
… y utilice el dictado como únicamente leer la terminología»; «alguna especie de guardarraíl para que no te vaya a la
opción siempre ahí más rápido»; «una especie de cola encima del buscador donde se vayan poniendo los materiales
automáticamente»; «de estándar estuvieran en miligramos y que tengan un pequeño selector a la derecha». Ante el diseño:
«empieza ya con todo».

**Por qué:** una gota pesa según la tensión superficial, el gotero y el disolvente, no solo según la densidad (que tienen
234 de los 609 comunes de la hoja maestra). Pasar gotas a masa metía un factor de hasta ×2 sin base. Pesar da la cifra de
la báscula, con su error de pesada y nada más. Las gotas calculadas quedan para cuando los datos estén pulidos («a lo
mejor desde ahí sí que me sale a cuenta la practicidad de trabajar con gotas»).

**Lo que hace (propuesta de la sesión):**
- Cada línea del plan guarda **lo que marca la báscula** (`mass_ug`) y **el frasco** del que sale (`dilution_id`; vacío,
  el material como lo tienes). Cuenta por su **materia pura** (masa × fracción exacta del frasco). Una línea sin masa
  o con un frasco que ya no está no cuenta, y lo dice: nunca vale 0.
- Un plan es «pesado» si una línea tiene masa o ninguna tiene gotas. Los planes en gotas siguen igual, con un botón para
  pasarlos a mg sin perder las gotas.
- **Dictado** (Web Speech API, es-ES; local si el navegador lo ofrece): material → frasco → mg → línea nueva. La voz solo
  escribe en el buscador del formulador, que **elige solo cuando es seguro** (un único resultado, o el primero se llama
  exactamente así y el segundo no). Si no, la lista espera un clic. Un frasco o una masa que no se entienden dejan el
  campo como estaba y lo dicen. Órdenes: «siguiente», «material», «frasco», «peso», «para».
- **En el banco**, encima de la barra de añadir, la **cola del plan**: cada material en su orden, con su frasco y lo que
  hay que poner, escalado al lote que se diga. Un clic lo pone en la barra con la cifra en gris; lo vertido se tacha.
- La caja de masa común (mg por defecto, botón a g) pasa también a la tara, el repesado y «usar la fórmula».

**Ajuste (2026-12-11):** el usuario: «cuando hay varias instancias del material … que el contexto de la siguiente palabra
que diga sea para una de las 3 opciones y no resete el buscador desde cero». Propuesta de la sesión: un nombre con varias
versiones tuyas (o formas de una planta) ya no se coge solo; espera a la palabra siguiente, que se suma a la anterior
(«láudano» → «láudano Maese»). La búsqueda encuentra también por proveedor, casa y origen. Si las dos palabras juntas no
encuentran nada, la segunda se busca sola.


## V3-125 · El plan va antes que la fórmula, y el banco se limpia (pedida por el usuario el 2026-12-10; el cómo es propuesta de la sesión, aprobada por bocetos)

El usuario, 2026-12-10: «el plan en cierta manera debería ir antes de la fórmula… del plan puedes pasar a una fórmula»;
«la mitad del bloque de arriba de la pantalla es bastante ruido… notas, intención, información, es mucho texto, y con lo
de Final Batch, Working Batch… se podría resumir en una línea corta»; «algunas de las opciones que hay arriba en el
desplegable deberían ser simplemente botones»; un repesado que sea «simplemente quitar peso… pones 21, y entonces le has
quitado 21 miligramos»; «export, que todo sea un desplegable»; «lo de undo y redo, quitarlo… dejarlo en botones». Tras los
bocetos: «me parece bien, la parte de arriba con lo que son las opciones y con los desplegables»; los iconos y el
historial, como estaban. Eligió en tarjeta construir primero la fase 1.

**Fases (propuesta de la sesión; bocetos en `/mnt/project-files/diseno/plan-y-banco/`):**
1. **Banco más limpio:** fila de botones junto a la ruta (Plan, deshacer, rehacer, etiquetas, Remove weight, Export ▾,
   Mark ▾, ☰); nombre, intención y notas en una línea; los gramos en una línea que se abre; el ☰ con lo de poco uso.
2. **El plan como cosa propia:** pestaña Plans; «Start a formula from this plan» con «Make it at» (escala lo que cae
   y marca lo que queda por debajo de lo mínimo que puedes pesar, un mínimo que pone el usuario); fórmulas del plan.
3. **Pestaña Plan del banco** (4 pasos a la vista, scroll al que toca) y lo pendiente en gris en la composición.
4. **«Continue in a new formula»:** la mezcla, como bloque, a una fórmula nueva con la cantidad que se añade.

**A futuro:** abrir el plan sobre una fórmula ya pesada, con la mezcla como un bloque («dejar pausado a futuro»).

**Construido (2026-12-10; el usuario: «primero se acaba todo y luego fusionar»; los desplegables Export y Mark, «hacia la
derecha teniendo en cuenta espacio y margenes»).** Propuestas de la sesión, sin decidir por el usuario:
- El plan propio es una tabla `plans`; sus líneas siguen en `formula_plan_lines`, con `plan_id` en vez de `formula_id`
  (una de las dos). Una fórmula empezada desde un plan lleva `plan_id` y una copia de sus líneas: cambiar el plan después
  no cambia la fórmula. Los planes de fórmula que ya había siguen igual; «Save as a plan» hace uno propio.
- «Make it at» va al lote de trabajo de la fórmula, y la cola del banco escala el plan a él. Un plan en gotas no tiene
  gramos: no se escala. Lo mínimo que puedes pesar se guarda en este navegador, no en la cuenta.
- «Continue in a new formula» guarda la mezcla como material congelado (V3-49) y lo echa, entero o la cantidad que digas,
  en una fórmula nueva del banco que elijas.

**Ajuste (2026-12-10, tras probarlo):** el usuario: «la parte de empezar una fórmula con este plan… está por encima de la
parte de dictado y de selección, cuando lo que importa al principio es el dictado y selección… que vivan en sitios
separados». El plan se abre en el dictado y la selección; una flecha vertical a la derecha lleva a «Start a formula», con
«Make it at» y las fórmulas del plan, y una flecha atrás vuelve al plan.

**Ajuste (2026-12-11):** el usuario: «si lo utilizo en el mismo bote, habrá que tener en cuenta la mezcla que ya hay …
o si selecciono que no voy a utilizarlo, pues que no me tenga en cuenta lo que ya he pesado … que haya una opción para
seleccionar si quiero que esto sea parte de la formulación o simplemente hacerlo con un bote vacío». Al empezar la
fórmula se elige: «In an empty bottle» (lo de antes, por defecto) o «In the plan's bottle». Con el segundo, lo que el
plan pesó entra en la fórmula como vertido, cada uno desde su frasco, y la cola pide solo el resto (por materia pura).
Propuesta de la sesión: un paso está hecho a partir de nueve décimas de lo pedido.

**Ajuste (2026-12-11, más tarde):** el usuario: «otro me sale como neat, pero no lo tengo neat, lo tengo al 10% en DPG».
Un material que vino diluido ya no ofrece «100 % neat» en el plan, en Diluciones ni en el banco: lo que no tienes no es un
frasco. Cambia la regla de 2026-12-03 que lo dejaba al final de la lista.

**Ajuste (2026-12-11, de madrugada):** el usuario: «con que ponga, yo qué sé, 25% DPG y 50% IPM, ya está. No hace falta que
me salga como viene de fábrica, porque eso es más dudoso que simplemente poner lo que hay y lo que tiene». El frasco de
fábrica se muestra como los demás, con su % y su disolvente: sin «As I have it», «as it came» ni la marca «factory». Sigue
siendo el primero de la lista y el de partida por defecto.

## V3-126 · La hoja maestra recoge y no decide: sujeto, asignación y afirmación por separado (pedida por el usuario el 2026-12-10; la forma sale de la auditoría frente a SHRPA)

**Literal del usuario** (2026-12-10): «Qué es la hoja: una recopilación del punto de vista de cada fuente sobre cada
material y cada parámetro. Recoge y no decide. Seguirá existiendo como recopilación, y más adelante sus datos se
elegirán y se exportarán a SHRPA»; «rehacer maestra.py para que dé la forma propuesta»; «En los naturales, el CAS solo
da un candidato en matches, no una asignación»; «Una fuente por casa»; y, en la tarjeta («¿Qué hace maestra.csv con lo
que en un natural solo casa por CAS?»): «Lo cuenta, como hoy».

- `migracion-v3/maestra/` da `sources`, `subjects`, `claims` y `matches`, y `fields.csv` (en inglés, con su capa de
  SHRPA). `maestra.csv` es una vista con las columnas de siempre, porque SHRPA la lee.
- Un candidato (natural por CAS, CAS en más de un material, CAS de la ficha distinto) cuenta en la vista como hoy; al
  exportar a SHRPA solo valdrán las asignaciones.
- **Sigue abierto:** dónde viven en SHRPA los datos de olor y física elegidos (opciones A, B y C de la auditoría).

## V3-127 · El plan, en pausa; su dictado pasa a la fórmula y espera tus palabras (decidida por el usuario el 2026-12-11; el cómo es propuesta de la sesión)

**Literal del usuario** (2026-12-11): «si voy a pesar los materiales uno a uno y seleccionar los botes igualmente y
poniendo los miligramos, directamente tiene más sentido que esté en la parte de fórmula»; «de momento lo de prueba lo
vamos a dejar como está»; «Lo que sí que quiero que se exporte de la prueba a la fórmula es, obviamente, la parte de
dictado»; «el dictado donde se describe el material está más abajo que los primeros materiales y entonces todo el rato te
manda hacia abajo»; «que el dictado de voz esté esperando que yo diga alguna de las palabras que hay en el glosario de
las cosas que sí que voy a decir, que son básicamente los materiales, las categorías de los materiales, tags como
español, o si digo, yo que sé, Madagascar … no voy a decir limpiador».

- **El plan (V3-124, V3-125) queda como está, en pausa.** El concepto de prueba se rediseñará más adelante; no se borra
  nada ni se cambia su pantalla.
- **(Propuesta de la sesión)** El dictado entra en la barra de añadir del banco, arriba y siempre en el mismo sitio:
  material → frasco → peso, y el peso dicho se añade. Las mismas órdenes que en el plan.
- **(Propuesta de la sesión)** El reconocedor del navegador no se puede cerrar a una lista de palabras. Por eso lo que
  oye se lleva después a tu vocabulario (`lib/vocabulary.ts`): de sus cinco intentos, el que dice más palabras tuyas;
  cada palabra que no es tuya, a la más cercana por sonido, o fuera; los lugares dichos en español («España»,
  «Marruecos»), a como los escribe tu biblioteca. Tus nombres siguen pesando en el reconocedor donde Chrome lo permite.
- **Sigue abierto:** las familias («frutal», «woody») no se buscan todavía en el buscador; dictarlas pide antes que el
  buscador las entienda.

## V3-128 · Cambiar la masa o quitar un material corrige la entrada donde se puso (2026-12-14)

El usuario, 2026-12-14, tras ver Angels Symphony mal (un Boisambrene dictado como 3.048 g en vez de 3,048 mg, un
repesado de 593 mg y después el Boisambrene quitado): «lo que debería hacer sería que se borre el material en la misma
instancia, puede que dejando rastro de lo que ha pasado»; «lo que debería hacer es como permanecerse a la entrada pero no
computarla … yo veo que está un material y que está tachado, pero el cómputo que te suma todos los materiales no»; «lo que
se debería hacer sería editar la entrada en la que se puso el material»; «que no haya lugar a estos errores».

**Qué pasaba:** un cambio de masa o un «quitar» se aplicaba al final del historial, después de los repesados. El repesado
de 593 mg había escalado todo contra los 3.048 g (un 0,02 % de lo que era), y quitar el Boisambrene después no lo deshacía.

- **(Propuesta de la sesión, sobre la frase del usuario)** Una corrección (`set-mass`, `remove`) enmienda su adición donde
  se hizo: el motor la vuelve a pasar con la masa corregida, o sin ella si se quitó, y los repesados de después escalan lo
  que había de verdad (`core/compose.ts`, `correctionsOf`). La corrección sigue en el historial como un fotograma más.
- Al ver un fotograma anterior, cuentan las correcciones hechas hasta ese fotograma; así un material congelado en un punto
  no cambia por lo que se corrigió después.
- En el historial, la adición quitada se queda en su sitio, tachada, y no cuenta; la corregida enseña su masa nueva y la
  que se escribió primero. «Cambiar masa» pide la masa pesada, no lo que dejó un repesado.
- **Deshacer:** un cambio de masa vuelve a la masa anterior; un «quitar» se deshace volviendo a añadir el material al
  final, salvo si hubo un repesado entre medias (ese repesado se calculó sin él): entonces se avisa.
- No cambia nada guardado: las fórmulas con correcciones después de un repesado se recalculan solas, bien.

## V3-129 · Una tintura cuenta como materia aromática solo su parte (pedida por el usuario el 2026-12-15; el cómo es propuesta de la sesión; desarrolla V3-102)

**Literal** (orko kill, 2026-12-15): «la tintura de otras cosas que están al 100%, por ejemplo la de ambreta, la de
cardamomo … cuando están en la parte de materia aromática no deberían ser ponderados como si fueran 100% materia
aromática … aunque haya 100 miligramos de tintura de ambreta, de esos 100 miligramos a lo mejor la materia aromática son
30 miligramos o 20 miligramos … descuajaringa todo el esquema de materia aromática y lo que es más importante, descuajaringa
el porcentaje final del perfume»; «hay que buscar o bien cada uno una escala o hacer una escala más o menos genérica».

**Qué pasaba:** V3-102 ya daba a cada tintura su parte de materia, pero solo se usaba para IFRA. En la composición, una
tintura pesada tal cual contaba entera como materia aromática.

- **(Propuesta de la sesión)** La parte es la de V3-102: la que diga el producto; si no la dice, la estimación genérica,
  10 % (entre 3 y 20 %; Scentspiracy, citando a Arctander, 1960, y a Sell, 2006). Las reducciones de tintura de Maese Lab,
  su ficha: «Pureza 50% - Bioetanol 96º 50%». Las fichas de las tinturas de Maese dan las «cargas» y la graduación, no la
  parte: por eso, de momento, la genérica para todas.
- **Qué cambia:** la tintura sigue pesando entera en el frasco (vista «bottle», etiquetas, IFRA), y como materia aromática
  cuenta su parte; el resto es su alcohol. Cambian el % de materia aromática del frasco (con su horquilla, porque es una
  estimación: «11,2 % (10,4 – 12,9 %)»), el desglose y su orden, familias, notas, evaporación, la barra de uso y los
  exportes. En el marco del frasco, ese alcohol sale aparte («Alcohol of the tinctures»).
- **IFRA no cambia:** su composición ya es la de la tintura tal como se tiene (V3-102, V3-121).
- **Lo que vino con su frasco de fábrica** (V3-112, como el ámbar gris al 10 %) no la cuenta: el frasco ya lleva su alcohol.
- Se lee del material o del común en que se basa tu versión, al cargar: tus fórmulas de antes se recalculan solas.
- **Sigue abierto:** una parte propia por tintura (las «cargas» de Maese, la ficha del producto).

**Ampliación (2026-12-15, mismo día).** El usuario: «Sigue teniendo el problema el geranio … Las otras que recuerdo así
de memoria pues son el cacao, la de... La de ámbar gris también … Las que tenga en mi stock se tienen que ponderar todas.
Por ejemplo, la del cacao es porque es una dilución en realidad».

- **(Propuesta de la sesión)** Lo que vino diluido y tiene su frasco de fábrica (el cacao y el ámbar gris, al 10 % en
  etanol) no podía pesarse puro: una adición suya apuntada al 100 % y sin diluyente se lee como hecha desde ese frasco,
  con su % y su diluyente (`core/compose.ts`, `pouredAsHad`). Arregla las fórmulas anteriores al frasco de fábrica. Una
  adición apuntada con su frasco no cambia. Esto sí cambia IFRA: el material cuenta lo que de verdad había.
- **Tus tinturas** (según tu cuenta del 2026-12-11): ambreta, canela, cardamomo verde, cardamomo villoso y tonka, por la
  estimación del 10 %.
- **El geranio búlgaro** no tiene frasco de fábrica: su común es el absoluto, que según Maese Lab es sólido. Maese vende
  también «DILUCION de ABS. Geranio Búlgaro», «Pureza 50% - Diluido 50% en Bioetanol 96º»
  (https://maeselab.com/dilucion-de-abs-geranio-bulgaro/). Si es ese, se dice en su ficha («Comes diluted»: 50 %, etanol) y
  sus adiciones de antes se leen así.


## V3-130 · La app traduce las lecturas de SHRPA a lo suyo y guarda las dos formas (pedida por el usuario el 2026-12-16; el cómo es propuesta de la sesión)

**Literal** (2026-12-16, en el hilo de SHRPA sobre perfil y composiciones; S-39 en S-RPA): «los datos de la repo son como se van escribiendo y se van quedando quietos, y luego lo que habrá que hacer es unos métodos, ¿no?, para que la app traduzca los datos de la repo a datos suyos. […] aunque luego los descriptores aromáticos los transformemos en los descriptores de la app, yo creo que aún así me parece razonable que sigan estando los descriptores aromáticos concretos como la manera precisa de escribirlo versus la manera adaptada de escribir, que la adaptada sería la de la app. […] puedes empezar a diseñarlo ya».

- **Decidido por el usuario:** SHRPA guarda lo que dice cada fuente en bruto; la app lo traduce con un método propio y guarda la forma precisa y la adaptada.
- **Decidido por el usuario (2026-12-17, en la tarjeta «¿Cómo paso cada momento de una fuente a los tramos de la app?»):** «Un tramo por momento»: la hora que da la fuente, o el punto medio del intervalo de la tabla de momentos, cae en un solo tramo de V3-42, marcado como dicho por la fuente o extrapolado, con su regla.
- **Decidido por el usuario (2026-12-17, en la tarjeta «¿Dónde guardo en la app lo traducido junto a lo original?»):** «Tablas nuevas»: `reading_sources`, `material_readings` y `material_reading_terms`, con las dos formas lado a lado.
- **Decidido por el usuario (2026-12-17, en la tarjeta «¿Cómo guardo un informe de composición que trae varios análisis?»):** «Rango mínimo–máximo»: una fila por constituyente en `material_components`, con el mínimo y el máximo de los análisis y la nota «n análisis».
- **Decidido por el usuario (2026-12-17, en la tarjeta «¿Añado a la composición una columna con la base de cada cifra?»):** «Sí, en la misma migración»: `material_components.basis` (% del cromatograma, fracción en masa o declarado).
- **Propuesta de la sesión, sin confirmar:** el resto del diseño de `docs-v3/tareas/2026-12-16-traductor-lecturas.md` (T-9100): un momento de la fuente cae en un tramo de V3-42, marcado `stated` o `extrapolated` con su regla; cada palabra, con su descriptor del FIG (V3-117) al lado; tablas nuevas `reading_sources`, `material_readings` y `material_reading_terms`; las cifras siguen llegando elegidas desde la ficha de SHRPA; LinkML, no.

## V3-131 · Lo que quedaba de las familias de lo común (el usuario, 2026-12-18, de una en una en el hilo; tanda 90; desarrolla V3-117 a V3-120)

*V3-130 lo usa la PR #155 (borrador del traductor de lecturas); por eso esta es la 131.*

Cuatro preguntas, con opciones y la recomendación de la sesión; el usuario eligió en las cuatro la recomendada:

- **Los disolventes no llevan familia.** La tanda 71 había dado una a siete (DPG, etanol, triacetina y TEC fruity, DEP woody,
  benzoato de bencilo gourmand, IPM ozonic) con uno o dos votos. El usuario: «Sin familia (Recomendado)».
- **Los comunes sin familia, desde sus propios descriptores.** `migracion-v3/web/datasets/sin_familia.py` lee la hoja maestra
  y los textos de `material_descriptors.csv` y los pasa por `term-map-propuesta.csv` con las reglas de la 71. De 120, 27 con
  propuesta; los otros 93 siguen sin datos. **(Propuesta de la sesión)** en texto libre no votan los adjetivos de intensidad
  o color («mild», «soft», «strong», «white»…): en una etiqueta de dataset dicen familia; en una frase de tienda, no. El
  usuario: «Las 27, Cuir a animal (Recomendado)»: el Cuir 17500 es una base de cuero; la regla le daba ozonic por «soapy».
- **Los almizcles limpios, floral para siempre** (cierra el «de momento» de V3-120). La paleta ya mete powdery en floral;
  animal queda para lo animálico. El usuario: «Floral, ya definitivo (Recomendado)».
- **Las 8 disputas con la hoja maestra.** El usuario: «Mixto (Recomendado)»: tea tree green, melisa citrus, opopónaco gourmand
  y ajedrea green, como la hoja; neroli floral, estragón spicy, angélica animal y ámbar gris animal, como la app.
- **Abreviaturas: las tuyas del glosario de la v1, en las moléculas** (tanda 91). Una molécula común sin abreviatura toma
  tu código del glosario cuando su CAS lleva a uno solo. El usuario: «Las 124 moléculas (Recomendado)». Los naturales no
  (su CAS es solo candidato); los ~380 que quedan piden una regla para generarlas, sin decidir.
- `term-map-revisar.csv` no se tocó: era opcional y, si no se decía nada, valía la propuesta (seguimiento §3.1).

## V3-132 · Un sistema nuevo de abreviaturas, por el nombre de uso (el usuario, 2026-12-18, de una en una en el hilo; cambia la base de P37/P39 para las abreviaturas)

El usuario: «creo que las abreviaturas de hecho se hacían por el constituyente, no por el material … eso es de cuando antes
planteábamos el CAS como más importante»; «si la de vainillina es de una manera, la etilvainillina tiene que ser parecida a la
de vainillina con una E delante»; «buscar una manera inteligente de ir nombrándolas que realmente tenga cierta intuición
detrás». Planteamiento, auditoría y reglas: `docs-v3/tareas/2026-12-18-abreviaturas.md`.

- **Del nombre de uso**, no del constituyente ni del IUPAC: raíz de 3 letras del nombre comercial o común. El usuario: «Del
  nombre de uso (Recomendado)».
- **Se repasan todas:** los comunes, las fichas por dar de alta y todo el glosario de la app. El usuario: «se tienen que
  repasar todas … la de todos los materiales que hay en el glosario de la app». Las que ya cumplen se conservan.
- **Los derivados, raíz del padre con punto medio:** Ethyl linalool `E·LNL`, Linalyl acetate `LNL·Ac`. El usuario: «Punto
  medio: E·LNL (Recomendado)».
- **Líneas solo de linajes claros** (ambróxidos `AX…`, iononas, jasmonatos, linalol y sus ésteres); lo que solo huele parecido,
  raíz propia: la familia ya la da el color. El usuario: «Solo linajes claros (Recomendado)».
- **Naturales: planta (nombre común) + tipo (P40) + parte** si hay varias: `LAV·O`, `PIM·Oh`. El usuario: «Planta + tipo +
  parte (Recomendado)».
- **Solo se respetan las siglas asentadas del sector** (IBQ, DPG, DEP, IPM, TEC, MNA…); los códigos de la v1 pasan por la regla.
  El usuario: «Solo siglas asentadas (Recomendado)».
- **Segunda vuelta, al revisar las moléculas (2026-12-18):** familias químicas con raíz propia y punto (`F·MTN`, `C·NTR`,
  `J·LCT`, `A·PYZ`; el usuario: «MTN, NTR, LCT con punto»); la terminación en dos minúsculas en las moléculas por su raíz
  (`JAVol`, `CALon`, `HABid`, y `ROSox` para los óxidos; el usuario: «ojo también a los óxidos»); lo sintético que imita un
  natural, su raíz + `·SY` (`CST·SY`; el usuario: «CST me gusta para Castorio»); raíces vetadas CAS, CTM y CUM (el usuario:
  «Cash suena raro de narices»), y Cashmeran `CSH` («es como Kashmir»).
- **El glosario (2026-12-18):** el mismo generador después de lo común; terpenos `Tp`, oleorresina `OR`, destilado `D`,
  goma `G` (el usuario: «Tp, OR, D, G»); procesos en minúscula tras el tipo, `LAV·Or`, `LEM·Odt`, `LEM·O5x` (el usuario:
  «Sí, así»); variedad u origen tras la raíz y parte tras el tipo, `ORAb·Afl`, `CEDa·O` (el usuario: «Como N1 y D5»).
- **(Propuesta de la sesión, en el planteamiento)** únicas sin distinguir mayúsculas; dos nombres parecidos conservan la letra
  que los distingue (Muscone `MSK`, Muscenone `MSN`); largo máximo 6 caracteres con modificadores; una vez dada, no cambia
  salvo por tanda.


## V3-133 · La barra de uso, por tramos, y los constituyentes cerca de su techo, antes de añadir (pedida por el usuario el 2026-12-18; el cómo es propuesta de la sesión)

*V3-132 la usa la rama de las abreviaturas (`claude/abreviaturas-sistema`); por eso esta es la 133.*

**Literal** (2026-12-18): «el gráfico es muy poco legible … no se sabe muy bien lo que estás poniendo»; «no se actualiza en
tiempo real cuando pones el material con la dilución»; «que precompute, conforme vas poniendo los números, si te estás
pasando de cifras». Los tramos: abajo «traza», luego «usual use», por encima «heavy accent» («esta materia está
predominando»), que no es un error, y arriba «el límite» (IFRA o el tope del material). Sobre los constituyentes: «no te tiene
que calcular el del material internamente, sino te tiene que computar con el resto de la mezcla»; «si voy a poner 40
miligramos de un acorde que de repente me van a mover unos límites, pues estaría bien saberlo»; «con un baremo de más o menos
5 %, de pasarte con IFRA, pues que te lo diga … cumarina, 97 % del máximo de IFRA. Ya te la estás jugando»; y que no sea
«algo súper alarmante»: a mitad de fórmula un material suele estar desfasado hasta que se pone el resto.

- **La barra, por tramos**, en % de la materia aromática y en escala logarítmica: traza (hasta el mínimo habitual), uso
  habitual (hasta el máximo, con el típico como raya), acento fuerte (hasta el límite) y pasado el límite (rojo). Encima, en
  grande, dónde te deja lo que tecleas (o dónde estás, si no tecleas) y el tramo; debajo, cuántos mg **del frasco en la mano**
  llegan al uso habitual y al límite. Nada en verde; sin dato de uso, rayado gris, «no usual-use data».
- **El límite es el del frasco en la mano**: el margen IFRA de esa adición, con su dilución y su diluyente (que en las bases
  «al completar» y «frasco» también diluye) y con lo que aportan los demás materiales; incluye los topes del fabricante.
  Llegar a él es pasarse; la barra dice «pasado el límite» justo cuando IFRA dice que se pasa. Sin datos IFRA: «limit
  unknown», nunca libre.
- **El techo de uso** (lo más que alguien cita, p. ej. TGSC) es una marca, no el límite. El usuario, 2026-12-18: «Marca, no
  límite (Recomendado)».
- **Se calcula antes de Enter**, con el material, el frasco o la dilución y el peso; sin peso, ya dice cuánto cabe del frasco.
  Vale para un acorde (fórmula como material), por sus constituyentes.
- **Debajo, una barrita por constituyente** que esa adición lleva al 95 % de su techo o más (o pasa): sustancia IFRA, tope
  del fabricante o grupo que se suma. «Cumarina ▬ 97.4 % of the IFRA max»: ámbar cerca, rojo pasado; «at worst» si una carga
  sin dato cuenta entera; una prohibida que la adición sube sale siempre. Las que la adición no mueve, o quedan lejos, no salen.
  **(Lectura de la sesión)** «más o menos 5 %» se lee como «desde el 95 % del techo».
- **El uso del producto final, al concentrado** (el usuario, 2026-12-18: «Pasar y avisar»). El uso habitual dado en % del producto final
  se pasa al concentrado con los lotes de la fórmula (× producto / materia aromática, en la base de la lectura IFRA); sin
  materia aromática en el frasco no se puede, y se dice. El que no declara su base se dibuja como del concentrado, y se dice.
  De `material_doses.csv`: 371 + 54 filas del concentrado, 34 del producto final, 147 sin declarar.

## V3-134 · La composición, más compacta, con un arco de uso por material (pedida por el usuario el 2026-12-18; el cómo es propuesta de la sesión)

**Literal** (2026-12-18): «la barra de composición es muy larga … hay mucho espacio vacío y pues tienes como que hacer
scroll»; «poner una parte nueva que lo que te diga sea en una forma de rueda … donde cae el uso del material versus su uso
habitual»; «Solo scrolleando puedes ver si tienes un material muy por encima de lo normal». Sobre la forma: «un círculo …
pero que tenga los tramos dibujados para saber en qué parte del tramo estás»; «un semicírculo cuadra mejor, porque el
círculo entero parece que es que tengas que completarlo»; «o incluso un círculo de 120 grados»; «todo es horizontal, como
que no me acaba de cuadrar. Creo que es mejor algo así más discretillo, pero que sea información importante». La base:
«la decisión la tomamos como materia aromática»; y el arco del esbozo: «el gráfico podemos dejar este mismo de momento».

- **La fila, compacta:** nombre y barra de cantidad más corta; mg y % a su lado; el conmutador de vista y «By note» encima de las cifras.
- **El arco (~140°)**, con los tramos de la barra de uso (V3-133): traza, uso habitual, acento fuerte, pasado el límite (rojo);
  una aguja donde cae el material, en la misma escala logarítmica. Sin dato de uso, gris punteado.
- **Base: la materia aromática**, la de la barra de uso; el arco no cambia con el conmutador aromatic / bottle / parts.
- **Pendiente:** los materiales cuyo IFRA viene por constituyentes (el usuario: «eso ya se mira, se propone ahora cómo hacerlo»).
- **Lo escribe Codex** (el usuario: «Deja esta tarea pendiente para que la haga Codex … y luego ya la auditaremos»). Brief:
  `tareas/2026-12-18-arco-uso.md`.
- **Cambio, 2026-12-18 tarde:** el ejecutor de Codex en la nube solo coge tareas de SHRPA y esta es de la app, así que no
  llegaba. El usuario eligió en una tarjeta «Claude hace el arco; fusiono #127»: lo escribe Claude, con el mismo brief, y lo
  revisa Codex (R-060). Propuesta de la sesión, dentro del brief: el arco usa `segmentsOf` de la ficha, así que sin uso
  habitual pero con límite IFRA conocido conserva el tramo rojo de «pasado el límite», como la barra de la ficha.

## V3-136 · Una botonera de añadir a la izquierda y la composición más grande y centrada (pedida por el usuario el 2026-12-18; plan, sin implementar)

**Literal** (2026-12-18): «hay que hacer como un listado que sean los criterios, y luego ya se irán editando»; «lo de
composición … 25% más grande»; un «launchpad de añadir cosas a la izquierda»; «lo de ifra en detalle de momento lo vamos a
dejar así». Sobre las cuatro preguntas: «Vale, sí, me parece bien así». Sobre los botones: «que sean cuadrados … con el mismo
estilo» que los del historial, «la imagen del material como de fondo con poca opacidad … 30-40% máximo», las abreviaturas
nuevas arriba y el nombre real abajo, «los tamaños, los ratios … perfecto». Y: «cuando se implemente el app, que se haga así
y ahora no hace falta gastar recursos en hacer».

- **Disposición:** botonera ~25 % a la izquierda; composición ~45 %, un 25 % más grande y centrada; a la derecha IFRA,
  resumen y distribución. El detalle de IFRA no cambia.
- **Criterios (lista abierta):** fijados; en esta fórmula, el último primero; los más usados; frascos recientes.
- **Botones:** cuadrados y pequeños, de lado la altura de una fila de la composición (unos 6 por fila; el usuario, después: «la gracia es que de que sean botones es que caben muchos más»), estilo del historial, orbe de fondo al 30–40 % como mucho, abreviatura arriba y
  nombre real debajo. Un toque lo lleva a la barra de añadir con el último frasco usado y el foco en la cantidad.
- Lo que no está en las frases (orden de los grupos, cuántos por grupo, el toque, el apilado en móvil) es propuesta de la sesión,
  aceptada por el usuario con «me parece bien así».
- Plan: `tareas/2026-12-18-banco-botonera.md`. Sin implementar.


## V3-137 · Deshacer cualquier paso del banco; corregir retiradas y repesados (2026-12-19)

El usuario, 2026-12-19, tras quitar 178 mg con «Remove weight» en vez de 18: «el botón de deshacer no lo deshace … habría
que arreglar para que el botón de deshacer de verdad funcionase … también sería una opción que se pudiera editar lo de
reweight … Lo mismo para cuando le doy al botón de remove weight y lo mismo para cuando haces reweight … Sobre todo que el
botón de echar para atrás puede echar para atrás cualquier paso». Y: «si hay potencial de que luego se estropee la app …
prefiero que se pare».

- **Un «remove» tacha cualquier paso anterior de la fórmula** (una adición, un repesado o un «Remove weight», una nota, una
  corrección u otro «remove»): se queda en el historial, tachado, y no cuenta, en su sitio. Tachar un «remove» devuelve lo
  que había quitado. Un repesado tachado no escaló nada; lo de después queda como se pesó.
- **Deshacer tacha el último paso**, sea cual sea; otra vez, el anterior. Rehacer tacha el deshacer. Ya no hay pasos que «no
  se pueden deshacer». (Propuesta de la sesión: quitar la línea recién añadida cuenta como deshacerla.)
- **Un repesado o un «Remove weight» se corrige donde se hizo** («Correct…» en su paso del historial): lo que salió o lo que
  quedó; se guarda como un `set_mass` que apunta al repesado (lo que quedó). Lo de después se recalcula.
- En el historial, un paso tachado ofrece «Put it back».
- Base de datos: sin columnas nuevas; una migración deja que `target` apunte a cualquier paso de la misma fórmula (un
  `set_mass`, solo a una adición o un repesado).
- **La corrección cambia el propio paso, no se añade otro en el historial** (el usuario, 2026-12-19, tras verlo publicado:
  «lo que tiene que pasar es que … la propia instancia de la pesada cambie, no que haya una instancia después que te lo
  edite»). El historial ya no muestra las correcciones ni los «remove» como fichas propias: cada uno va justo detrás de su
  paso, y cualquier momento del historial que enseñe ese paso lo enseña corregido. Lo tachado sigue tachado en su sitio
  (V3-128). Por debajo, la base sigue solo añadiendo (plan 8.2): así se sincroniza sin conflictos entre dispositivos y
  queda constancia de lo que se escribió (propuesta de la sesión).

## V3-138 · Plantillas de fórmula: un planteamiento se importa con sus materiales, frascos y cantidades (pedida por el usuario el 2026-12-21; el formato es propuesta de la sesión)

**Literal del usuario** (2026-12-21): «cuando yo planteo una fórmula … que ponga todos los materiales para que yo los vaya
rellenando. Entonces así la parte de seleccionar el material me la salto, porque aún con el dictado de voz … pierdes tiempo
cada vez que quieres dar de alta el material»; «que pueda pues importar ese planteamiento con las cantidades y todo … esos
materiales justos de la plantilla no los tienes que seleccionar a mano, sino se ponen, solo tienes que decir la cantidad»;
«a lo mejor no hace falta hacer un sistema complejo y simplemente se crea un formato para importarlo … parecido al de las
diluciones … pero faltaría solo la variante del porcentaje, o sea, de si se utiliza en una botella o en otra»; «solo tenga
que ir añadiendo los que yo añado por encima, o sea, los que son nuevos … o los que son como tweaks».

- **(Propuesta de la sesión)** No hay pantalla nueva: «Import plan» (V3-100) lee también una **tabla**, pegada desde una
  hoja, en .csv (con `,` o `;`) o en .xlsx, como «Import planned dilutions». Columnas, en inglés o en español, sin
  mayúsculas ni acentos: **Material** (obligatoria), **Variante** (proveedor, casa, origen: elige entre tus versiones),
  **% frasco** (vacío, «puro» o «fábrica»: como lo tienes), **Diluyente** (desempata entre frascos), **mg** o **g** (lo que
  poner de ese frasco; vacía, se dice en la báscula), **Grupo** y **CAS**. Encima de la cabecera puede haber un título; la
  tabla acaba en la primera fila vacía.
- Cada fila busca tu material como el plan (id, CAS, nombre, parecido; tus versiones antes) y, con variante, la que la
  dice; si ninguna la dice, la línea espera a que elijas. El frasco es el tuyo más cercano al % (por proporción, nunca a
  más del doble, como al dictar «al diez»); si el diluyente nombrado lo tiene uno, ese. Un % que no se lee o sin frasco
  cerca no propone nada: la línea espera a que elijas, nunca «puro» en silencio.
- Se guarda como un **plan pesado** (V3-124): cada línea con su frasco y su masa, partes 0. En el banco, la pestaña Plan
  (V3-125) da cada paso con su material y su frasco: se teclea lo que marca la báscula y Enter. Lo que se añade por encima
  va por «Add», y la composición lo cuenta igual.
- Formato y ejemplo: `docs-v3/tareas/2026-12-21-plantillas.md`.

**Ajuste (2026-12-21, tras probarla):** el usuario: «lo del dictado está como anclado a la parte de añadir … la idea es que
el dictado también permita, por ejemplo, poner los miligramos dentro del plan … desmarcarlo de la parte de añadir, que sea
… algo que esté justo encima … fuera del cuadro, encima, y para que el dictado pueda tener contexto»; «el plan me ahorra
tener que tocar el ordenador para escoger el material y también para escoger la cantidad». El dictado sale de la barra de
añadir y va encima de las pestañas Add / Plan, y habla con la que está a la vista (propuesta de la sesión: un contexto,
`ui/dictation-slot.ts`, donde cada una deja lo que sabe hacer). En **Add**, como antes: material → frasco → peso. En
**Plan**, el paso abierto ya trae material y frasco: escucha el peso, lo añade y abre el siguiente; decir el nombre de un
paso lo abre; «frasco» y luego «al diez» cambian el frasco del paso.

**Ajuste (2026-12-21, tras probarlo otra vez; cambia el anterior):** el dictado del paso del plan no cerraba el paso y la
pesada se repetía. El usuario: «yo creo que el problema está en que la parte de plan tenga unas cosas de pesado … si le
quitas la parte en la que se pesa al plan y el plan es simplemente el material con la dilución a la izquierda y luego lo de
pesado a la derecha de normal … la parte de scale y de agregar ya funciona porque sería la misma»; «lo que podría ser el
plan es un desplegable a la izquierda de la parte de add». Ahora el plan es una lista que se pliega, a la izquierda de la
barra de añadir, sin báscula propia: el paso que toca pone su material, su frasco y lo que poner (en gris) en la barra, y la
barra pesa como siempre, a mano o dictado. Al quedar vertido (nueve décimas), entra solo el siguiente; un clic en un paso lo
pone fuera de orden. El dictado habla solo con la barra; con un paso del plan en ella, un peso dicho se añade directamente
(propuesta de la sesión).

## V3-139 · Cambiar el plan desde el banco: importar otro encima, o sobre lo pesado, y quitarlo (pedida por el usuario el 2026-12-21; el cómo es propuesta de la sesión)

El usuario: «que se pueda importar un plan por encima y también que se pueda quitar el plan actual porque no sé por qué se
bugueó, no te dejaba cambiar una cosa. Que se pueda mover planes, o sea, poner un plan, quitar un plan y todo esto dentro del
propio esquema en el que estoy, o sea, dentro de la propia parte de formulación».

En la columna del plan del banco hay ahora «Import a plan…» (abre el importador con esta fórmula de destino, que ya podía
sustituir el plan o añadirle líneas) y «Remove the plan» (con confirmación: se van los pasos del plan, lo pesado queda).
**Propuesta de la sesión:** al importar una plantilla sobre una fórmula que ya tiene pesadas, una casilla dice que las
cantidades son «a añadir sobre lo pesado». Como un plan pide un total de materia pura y el banco pone lo que falta, cada
paso pide lo que la fórmula ya tiene de ese material, en el frasco de la línea, más la cantidad del archivo
(`onTopOf`, redondeado al µg hacia arriba). Sin la casilla, las cantidades son el total, como hasta ahora.

**El JSON exportado y las tinturas (mismo día):** la composición del JSON daba la masa de una tintura (133 mg de tintura de
ambreta) sin decir que solo una parte es materia aromática, y el material no guardaba su parte aromática ni su frasco de
fábrica, así que al volver a importarlo contaba entera. Ahora cada material lleva `aromaticShare` (V3-129) y `asHad`
(V3-112) cuando los tiene, y la línea de la composición de una tintura, `aromaticUg` (13 mg en ese caso). El formato sigue
siendo el mismo: los campos son opcionales y un archivo anterior se lee igual.

## V3-140 · En la etiqueta, el nombre lo más grande posible (pedida por el usuario el 2026-12-21; la maqueta, aprobada por él ese día)

El usuario: «básicamente tiene que tener el nombre que lo identifica lo más grande posible … el nombre lo más grande, lo otro a
la mitad»; «ese tamaño es perfecto para que abajo ponga el fabricante y el nombre técnico, abajo, en la esquina derecha, y
luego a la izquierda ponga el día que se haga la dilución»; «revampear en la creación de etiquetas para que todas se creen con
estas reglas». Sobre la maqueta: «Sí, exacto, así como en la propuesta es correcto».

**Por qué fallaba:** el nombre de tus versiones lleva el nombre técnico y la tienda («Oxophorone (4-oxoisophorone),
Perfumiarz»); todo iba en una línea y la letra bajaba hasta caber (1,5 mm).

- **Nombre:** solo el que identifica («Oxophorone»), al mayor tamaño que quepa, en una línea o en dos.
- **Dilución:** debajo, a la mitad del nombre; hasta el 65 % si un nombre ancho deja altura libre.
- **Abajo, en pequeño (1,75 mm):** el día a la izquierda; el fabricante (si no se sabe, la tienda) y el nombre técnico a la derecha. Si
  no cabe, se corta el nombre técnico.
- **Propuesta de la sesión:** dos materiales tuyos con el mismo nombre conservan en grande lo que los distingue («Olíbano Omán»).
- **Ya no se imprimen** el CAS ni el peso lleno y la tara (cambia lo del 2026-11-25): los pesos quedan en la nota del frasco.
- Vale para los frascos, las pruebas de fórmula y la página de prueba. Los lotes ya guardados se imprimen con el texto que
  tenían, colocado con estas reglas.

El reparto está en `labels/layout.ts` (`placeLabel`) y el nombre se parte en `labels/content.ts` (`nameParts`).

## V3-141 · En la etiqueta, el porcentaje aprovecha el hueco de la derecha (pedida por el usuario el 2026-12-21)

El usuario, al ver las etiquetas de V3-140: «no puede dejar espacios en blanco como los deja … Si no caben las letras, se tiene que
poner el porcentaje ahí a la derecha»; «lo del fabricante y el nombre técnico ya y la fecha todo abajo, eso no cambia»; «si es
aceite esencial y todas estas cosas … se pone abajo»; «si no cabe el nombre entero del fabricante, pues no es tan importante»;
«el core, que es lo más importante, que es el porcentaje y el nombre, que estén bastante legibles»; «identifica los errores y
reescribe el sistema de manera que se cubran estos errores».

- **Porcentaje a la derecha** cuando debajo dejaría un hueco: con el nombre en dos líneas, «10 %» junto a la primera e «in Ethanol»
  junto a la segunda (o todo junto a una segunda línea corta); con un nombre corto («Cade»), uno encima del otro. Si el
  nombre llena su línea («Tabanon»), va debajo como antes, y crece hasta el 85 % del nombre si hay altura (era el 65 %).
- **Si la primera línea es corta** («Dimethyl»), el porcentaje crece hasta un poco más que el nombre (115 %). El usuario, al ver la
  simulación: «el 2% realmente tiene más espacio … yo creo que lo pondría así, un poquito más grande. El resto yo creo que está bien».
- **La categoría** (aceite esencial, absoluto, resinoide, tintura…) sale del nombre grande y va abajo, entera; antes se corta el
  fabricante con «…». Dos materiales tuyos con el mismo nombre conservan en grande lo que los distingue, como en V3-140.
- **Corregido con la simulación** de 373 materiales y 318 frascos (tandas y exportación de SHRPA): el fabricante y la tienda van sin
  notas («Olfatorium», no «Olfatorium (kit de iniciación)»); una palabra larga se parte tras su prefijo («Gamma-|valerolactona»);
  ninguna línea acaba en «de»; no se imprime el diluyente del frasco de fábrica («Meta Cresol 10% (DPG)»).
- **Propuesta de la sesión:** los umbrales (cuándo va a la derecha, tamaños mínimos), en `labels/layout.ts`.

## V3-142 · La barra de uso, como una regla: mg arriba, porcentajes abajo y una línea que se mueve (pedida por el usuario el 2026-12-23; el cómo es propuesta de la sesión)

**Literal** (2026-12-23, 00:32): «la misma barra, pero que tenga información tanto arriba como abajo en el mismo sitio»; «Por
arriba, a lo mejor te dice cuánto tienes que poner en miligramos del material que tienes en la dilución a la que está seleccionada
para cada punto. Y eso cambiará por material y luego también cambiará por la dilución con la que trabajes y por la dilución de
todo el frasco general»; «por abajo te pone lo que te pone hasta ahora»; «una línea vertical, que es la que se mueve, que eso es lo
que tú estás poniendo»; «tiene que ser una regla inteligente … ¿será lineal? … ¿A qué se deberán los espacios? ¿Por qué se ponen
las líneas?». Parte de su documento «Propuesta de cambio en la app — ruler de potencia con cantidades». Cambia el dibujo de V3-133,
no sus tramos.

- **Por qué logarítmica:** una dosis cuenta por veces, no por sumas (de 1 a 2 mg es el mismo paso que de 10 a 20). En lineal, la
  traza y el uso habitual de un material potente caerían en el mismo píxel.
- **Por qué cada línea está donde está:** no son divisiones de la barra. Cada una es un peso redondo del frasco en la mano (1, 2, 5,
  10, 20, 50 mg…), en el punto al que ese peso lleva el material contando su dilución y lo que ya hay en la fórmula. Se juntan
  cuando el material empieza a dominar, porque cada mg más mueve menos su porcentaje. Las largas son las fronteras de los tramos,
  con sus mg exactos. Sustituyen a los «midpoints» de la propuesta.
- **La barra muestra solo el tramo útil** de cada material: desde la mitad de la traza hasta el doble del último punto. No
  cambia mientras tecleas el peso: solo se mueve la línea.
- **Puntos** (sus factores): traza = mínimo habitual / 4; acento fuerte desde el máximo × 3. Con solo un valor típico *m*: *m*/3 a
  *m*×3 y traza *m*/30. Con solo «hasta x» (120 comunes de 257), **propuesta de la sesión**: x es un techo, no el
  uso alto; se toma *m* = x/10, la mediana de los 94 materiales que tienen típico y techo de TGSC (la mitad central va de x/19 a x/5). Lo que calcula la app lleva «≈» y nunca se guarda como dato. El arco de la
  composición (V3-134) usa los mismos extremos.
- **Nunca menos de una gota:** etanol 20 mg, los demás diluyentes 30, resinoides puros 40; un líquido puro, 30 (propuesta de la
  sesión: su documento no lo dice). Lo que no llega sale en cursiva, con la dilución que lo arregla.
- **Junto a «Add»:** mín (la traza) y máx (el 90 % de lo que deja el límite).
- **El límite sigue siendo el de V3-133**: IFRA con el resto de la fórmula y los topes del fabricante. El máximo que alguien cita no es
  un límite («Marca, no límite», 2026-12-18), así que su IBQ puro a 2,2 % sale «heavy accent»; sale en rojo si el 0,3 % del
  proveedor se carga como tope del fabricante. Los dos casos están en las pruebas.
- **De varias fuentes, una fija:** la que declara su base (concentrado antes que producto final), luego un consenso, luego la que da los
  dos extremos. Antes valía la primera que devolvía la copia. Solo por esta regla cambia la cifra elegida en unos 80 de los 257 comunes con uso.
- **Tu versión de un material usa su propia cifra**; si la suya solo es un «hasta» y el común tiene un rango auditado, sale el rango
  (propuesta de la sesión, 2026-12-23, con la tanda 98; hoy solo cambia tu Paradisamide).
- **Una fila cuya nota empieza por «ESTIMATE»** (rango decidido en la auditoría, sin fuente que lo diga) también lleva «≈».
- **Lo observado no es un rango:** las estadísticas de Fraterworks («web: Fraterworks») traen el mínimo y el máximo vistos en alguna fórmula
  (Polysantol, 54,2 %). De ellas solo cuenta la mediana; sin mediana, el máximo queda como «hasta».
- **La ficha pasa a todo el ancho** bajo la fila de añadir (la barra no cabía en la columna del material); en el móvil sigue justo bajo
  el material (V3-73).
- **Fuera de esta decisión:** sugerir cantidades frente a los demás materiales (punto 5 de su propuesta, experimental).

El cálculo está en `bench/ruler.ts`; el dibujo, en `bench/UsageRuler.tsx`.

## V3-143 · Importar varios planes, cada uno a su banco; mover y borrar fórmulas desde la lista (pedida por el usuario el 2026-12-23; el cómo es propuesta de la sesión)

**Literal** (orko kill, 2026-12-23): «que se pueda importar el plan dentro de un banco y que pueda importar el plan dentro de un
banco, importar otro plan dentro de otro banco y así sin tener como que luego entrar dentro del plan»; «que pueda borrar una
fórmula desde el propio sitio donde veo los bancos, que pueda mover bancos de un lado a otro»; «poder crear una especie de
espacio / carpeta o lo que sea donde ponga varios bancos». En la tarjeta «¿Qué preparo para hoy y qué dejo para después del
24?» eligió **«Hoy importar, luego carpetas»**. Maqueta: https://claude.ai/artifact/5qw1866geFqbgzjud7DQed

- **«Import plans»**, en la cabecera de Formulation: se sueltan varios archivos (los mismos formatos de V3-100 y V3-138) y cada
  uno es una fórmula nueva con su plan, en su banco. El banco se propone por el nombre del archivo hasta la versión o el tamaño
  («ana-6ml-v2» → «Ana»): el tuyo si solo uno encaja, si no uno nuevo. Un prefijo opcional («Navidad · ») deja juntos los nuevos.
- Cada archivo se revisa como en «Import plan» (la misma tabla, `PlanReviewTable`). Una línea sin material o sin frasco no se
  importa, y se dice cuántas antes de confirmar. Si un plan falla, los demás siguen y ese se puede repetir.
- **⋯ en cada fórmula de la lista:** moverla a otro banco (con sus versiones) o borrarla, preguntando antes.
- **Después del 24, sin hacer:** las carpetas de bancos, con mover bancos entre ellas. Piden un dato nuevo en `workbenches`.

## V3-144 · Con un plan, la barra de uso cuenta el resto del plan (2026-12-23)

El usuario, 2026-12-23, con el plan de tres absolutos cargado y el frasco vacío: «soy yo o falta la update de la regla=?», y después
«aun no estoy mezclando quiero primero asegurar que esto funciona en condiciones». Lo que sigue es propuesta de la sesión.

- **Por qué:** el uso habitual es una parte de la fórmula acabada. Con el frasco vacío, cualquier cosa es el 100 % y la barra no puede dar mg;
  a medias, los da para una fórmula que no va a quedar así.
- **Qué cuenta:** lo que hay en el frasco más los pasos del plan sin pesar, cada uno desde su frasco, salvo el material en la mano. De ahí salen
  los mg, los porcentajes, el límite y «min» y «max». La ficha lo dice: «Worked out with the rest of the plan poured».
- **Qué no cambia:** «In the formula», el margen de IFRA y los avisos siguen siendo los del frasco como está. Nada se escribe en la fórmula.
- **Si un paso no se sabe** (un plan en gotas, un frasco que ya no está), no se suma a medias: la barra mide como antes, contra el frasco.

El cálculo está en `bench/plan-rest.ts` y `bench/usePourReading.ts`.

## V3-145 · Un plan que pide «puro» avisa si va a poner un frasco diluido (2026-12-23)

El usuario, 2026-12-23, con la base de sándalo importada: «Necesito que se ponga el sándalo misore puro». Lo que sigue es propuesta de la sesión.

- **Por qué:** «puro» se leía como «tal como lo tengo». Su Sandalmysore al 50 % en DPG lleva «de fábrica» en la nota, así que la app ponía
  ese frasco sin decirlo. La nota es correcta: el usuario, el mismo día: «el del 50% dpg esta de fabrica y esta bien […] pero el del 50%
  etanol se hizo a partir de sandal mysore puro de maese lab necesito que me lo des de alta en la app». Son dos compras, y la app tenía una.
- **Qué cambia:** la importación lo dice en la línea, con cómo arreglarlo: lo comprado puro es otra ficha del material («Make another from this»), y la tabla lo nombra por su nombre o por su tienda (Variante). El frasco propuesto es el mismo.
- **Qué no cambia:** una fila vacía o «de fábrica» sigue siendo «tal como lo tengo», sin aviso. La segunda ficha la crea el usuario: es de su cuenta.

## V3-148 · Con un plan, su frasco por defecto; y tras cada adición, el paso de abajo (pedida por el usuario el 2026-12-24)

**Literal** (orko kill, 2026-12-24, dictado: «dirección» es dilución y «edición», adición): «que se me ponga la dirección planeada y si un
caso yo lo cambio […] la regla es que se ponga la dirección última usada, pero para este caso en el que explícitamente estoy siguiendo
unas pautas, que se me ponga la dirección correcta»; «una vez hecho una edición del material, aunque no sea la edición exacta, me manda
el material siguiente […] que no me vaya mandando todo el rato al material de arriba».

- **El frasco:** un material del plan entra en la barra con el frasco del plan, se elija como se elija (la lista, el buscador, el dictado,
  la botonera o la composición). El último usado sigue siendo la regla sin plan y para lo que no está en él. Se cambia a mano como siempre.
- **Lo que fallaba:** una línea del plan sin frasco («puro») no decía nada a la barra, y esta ponía el último frasco usado; y un material
  del plan buscado a mano entraba también con el último.
- **Si el frasco del plan ya no está,** la barra pone el de siempre y lo dice.
- **El siguiente** (propuesta de la sesión en los detalles): el de debajo de lo último vertido, aunque quedara corto. Lo ya vertido en esta
  visita no se vuelve a pedir solo; su paso queda sin marcar, con lo que falta, y un clic lo trae. Al llegar abajo, vuelve a los saltados.
  Verter algo que no está en el plan no lo mueve, y deshacer devuelve el paso. Al reabrir, empieza por el primero sin nada vertido.

El cálculo está en `planner/lines.ts` (`nextStep`) y `bench/padCriteria.ts` (`startingBottle`).
