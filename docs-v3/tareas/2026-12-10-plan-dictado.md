# Plan por dictado: material → frasco → mg

*Propuesta de la sesión, 2026-12-10, tras el perfume de ylang. El usuario, ese día: «empieza ya con todo». Hecho en la rama `claude/project-thread-h3a59b` (V3-124): plan en mg con frasco, dictado, cola en el banco y la caja de masa común en los diálogos del banco.*

## Cómo está hoy (leído en `v3/src/planner/`)

- Una fila del plan (`PlanRow`, `db/plans.ts`) tiene **material, partes y forma**. **No tiene frasco ni dilución.**
- Las partes son gotas enteras (`parts-text.ts`).
- **Lo que fallaba eran los pesos, no la intensidad** (el usuario, 2026-12-10: «el plan no fallaba en la intensidad. Una gota al 1% se contaba como una gota al 1%… Es más bien por cómo funcionaban los pesos»). Una gota de bálsamo de Tolú en DPG puede pesar unos 40 mg y una de Tropicalia al 0,1 % en etanol, la mitad. Al pasar el plan a 1 g de mezcla, el error llegaba a ×2.
- La formulación ya usa el plan como plantilla (V3-98): `againstPlan` compara lo planeado con lo pesado, sin disolventes.
- Diluciones ya resuelve «primero el material, luego el frasco, con el más cercano propuesto» (PR #125 y #129). Es justo lo que pide el dictado, y se puede reutilizar.

## 1. Gotas calculadas por peso, o mg en la báscula

| | A. Gotas → mg calculados | B. Pesar en mg, gota a gota |
|---|---|---|
| Rapidez | La más alta: no hace falta báscula | Casi igual si dictas: dejas caer, lees, dices el número |
| Fidelidad | Mala. Lo que pesa una gota depende de la **tensión superficial** y de la punta del gotero, no solo de la densidad: una gota de alcohol pesa del orden de la mitad que una de DPG o de agua. La densidad solo la tienen **234 de los 609** comunes de la maestra (`maestra.csv`, columna `densidad`) | Exacta a 1 mg, que es la precisión de tu báscula |
| Lo que exige | Un mg por gota por cada frasco, que no tenemos | Nada nuevo |
| Riesgo | Da un número con pinta de exacto que lleva dentro un factor ×2 sin base, justo lo que la regla «todo número lleva su base» prohíbe | Ninguno nuevo |

**Decidido: B** (el usuario, 2026-12-10: «yo diría de hacerlo los miligramos en la báscula gota a gota, tal y como se van aplicando»). Las gotas calculadas quedan para cuando los datos estén pulidos: «a lo mejor desde ahí sí que me sale a cuenta la practicidad de trabajar con gotas». Al implementarlo, entra en `decisiones-v3.md` como V3-n. La fila guarda los mg que marca la báscula y el frasco del que salen. La app calcula la materia pura (mg × fracción del frasco) y, a partir de ella, las proporciones, la intensidad y el paso a fórmula. Las gotas se quedan como un contador opcional.

**Más adelante, si se echan de menos las gotas:** calibrar cada frasco una vez (pesas 20 gotas y la app guarda los mg por gota de *ese* frasco, con su base). Así las gotas pasan a tener una cifra medida y dejan de ser una estimación.

## 2. Dictado por pasos, con cada campo corregible por separado

Cada fila tiene **tres campos independientes**, y cada uno guarda también lo que se oyó:

```
[ Material ▾ buscador ] [ Frasco ▾ ] [ mg ]      «oído: "ylang tercera al diez, ciento veinte"»
```

**Flujo de voz (una fila):**
1. **Material.** Dices el nombre. La app lo busca con el buscador del formulador (nombre, nombre de tienda, tus alias) **solo en tu paleta**: unos 216 materiales, no miles, lo que reduce mucho los errores. Si la mejor coincidencia gana con claridad, la elige. Si no, enseña las 3 mejores y esperas a «la segunda» o a un toque.
2. **Frasco.** «Puro», «de fábrica» o «al diez». Si no lo dices, se propone el frasco más cercano, como en Diluciones.
3. **mg.** «Ciento veinte» o «cero coma ciento veinte gramos». Un número en español se analiza con un parser determinista y probado, no con el reconocedor. Si el número no se entiende, el campo queda **vacío**, nunca a cero.
4. «Siguiente» cierra la fila y abre otra.

**Un campo cada vez, nunca todo de golpe** (el usuario, 2026-12-10: «que no tenga que identificarlo todo de golpe, sino que se vaya identificando conforme lo agrego»). La app escucha un solo campo, marcado en la fila, y pasa al siguiente cuando ese queda resuelto.

**Corregir sin perder nada:**
- Cambiar el **material** (buscador de la fila o «corrige material») **conserva los mg**. Si el material nuevo no tiene el frasco elegido, el frasco queda «por elegir» con el más cercano propuesto, como hace ya Importar diluciones.
- Cambiar el **frasco** conserva el material y los mg. Solo se recalcula la materia pura.
- Cambiar los **mg** no toca lo demás.
- Una fila a medias (material sin resolver, frasco por elegir o mg vacíos) se guarda igualmente, marcada. No cuenta en la intensidad hasta que esté completa.

**Lo que cambia en los datos:** `PlanRow` gana `bottleId` (null = puro tal como lo tienes), `massUg` (null = sin pesar) y `heard` (texto). `parts` se queda para los planes antiguos: un plan es «en partes» o «en mg», y uno antiguo se puede pasar a mg cuando lo vuelvas a pesar.

**El dictado solo escribe en el buscador** (el usuario, 2026-12-10: «utilice el dictado como únicamente leer la terminología… si yo digo acetilpiracina, se ponga acetilpiracina en el buscador y te coja la guess más acertada»):
- Lo oído se escribe en la caja del buscador de la fila, como si lo hubieras tecleado. La búsqueda es la del formulador, y la voz no tiene un motor propio.
- **Guardarraíl:** la mejor coincidencia se elige sola solo si gana con claridad (coincide el nombre o un alias entero, o hay distancia con la segunda). Si no, la lista queda abierta con la mejor resaltada y la fila espera un clic o «la segunda». Lo oído se ve siempre debajo de la fila.
- Si se equivocó, haces clic en esa misma caja y eliges otra. Los mg y el frasco no se mueven.
- Lo mismo para los mg: se escriben en la caja de masa, en mg.

**Buscador: hoy ya es casi uno.** El del plan (`ui/MaterialPicker.tsx`) usa desde el 2026-12-03 las mismas entradas, el mismo orden y las mismas filas que la barra de añadir del formulador (`lib/catalog/results.ts`). Pero la barra de añadir (`bench/AddBar.tsx`) sigue siendo **otro componente**. El dictado debe entrar en una sola pieza que usen los dos.

**Motor de voz: Chrome en el PC** (el usuario, 2026-12-10: «lo haría desde el ordenador… lo utilizo desde Chrome»). La Web Speech API de Chrome funciona hoy, pero por defecto manda el audio a los servidores de Google y necesita conexión. La versión local (`processLocally`, es-ES) está anunciada para Chromium ([intent to ship](https://groups.google.com/a/chromium.org/g/blink-dev/c/VNOok2dbmHM)); falta comprobarla en tu Chrome. La app la usaría si está disponible y, si no, la de servidor. El ejecutable de Tauri (WebView2) queda para después, con Whisper local.

## Pendiente aparte: estandarizar los «tokens» de la app

El usuario, 2026-12-10: «estandarizar los tokens como el motor de búsqueda, como lo de los gramos… que todos los motores de búsqueda sean el mismo… que todos los sitios donde se ponen los gramos sean pues con el mismo formato… de estándar estuvieran en miligramos y que tengan un pequeño selector a la derecha donde puedas cambiarlo a gramos».
- **Un solo buscador de materiales:** una pieza, la de la barra de añadir, usada en el formulador, el plan, Diluciones y Cata.
- **Una sola caja de masa:** `ui/MassInput.tsx` ya es mg por defecto con su botón a g. Falta que esté en todos los sitios donde se escribe una masa y que el botón quede a la derecha.
- Se puede hacer antes del dictado, porque el dictado se apoya en las dos piezas. Encaja con C10-C12 (tokens) de `docs-v3/estado.md`.

## 3. Del plan a formulación: una cola sobre el buscador

- «Pasar a fórmula» pide el tamaño del lote (por ejemplo, de una prueba de 0,5 g a 10 g) y crea una **cola** encima de la barra de añadir, con cada fila del plan **en su orden**.
- Cada elemento de la cola tiene material, frasco y **mg objetivo**. El objetivo sale de la **materia pura**, así que si en la prueba usaste el frasco al 10 % y ahora pesas del puro, la app recalcula los mg del frasco nuevo.
- Tocas el primero (o dices «siguiente») y la barra se rellena. Pesas, dictas los mg y el elemento se marca como hecho. Se puede saltar uno, cambiarle el orden o el frasco.
- La tarjeta «contra el plan» (`AgainstPlanCard`) ya enseña la desviación. Solo hay que alimentarla con materia pura en lugar de partes.

## 4. Intensidad, códigos de barras y báscula

**Intensidad.** No fallaba (ver arriba). Con mg y frasco, el índice sale de la materia pura pesada (mg × fracción del frasco concreto, que puede ser 9,9 % u 11 %) en lugar de las gotas. Queda abierto lo que ya está en la bandeja de mejoras (§1, dos escalas de fuerza: TGSC y PerfuMate), que es aparte.

**Códigos de barras: lo siguiente, y barato.**
- La app ya imprime una etiqueta por frasco al pesarlo: basta con añadirle un código con el id del frasco.
- Un lector USB funciona como un teclado, así que no pide integración especial.
- Escanear da material y frasco de una vez, y el dictado se queda solo en los mg.

**Báscula conectada: antes de nada, mirar si la tuya tiene salida de datos** (RS-232 o USB). Muchas balanzas de 0,001 g la traen. Si la tiene, leerla es sencillo y fiable.
- La lectura del LCD por cámara la dejaría la última. Funciona, pero es frágil (reflejos, saber cuándo la cifra está estable, siete segmentos) y cuesta más de mantener que todo lo demás junto.

**Orden propuesto:** dictado (mg + material + frasco) → código en la etiqueta → báscula, si tiene puerto.
