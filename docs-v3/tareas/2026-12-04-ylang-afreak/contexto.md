# Contexto: el perfume «YlangA-Freak» y su IFRA (2026-12-04)

Prompt de arranque para seguir este trabajo desde otra sesión u otro repositorio. Lo escribió la
sesión del 2026-12-04 a petición del usuario («pasame prompt de contexto de este chat y pushea todo
para que se pueda acceder desde otro repositorio»). Las cifras salen del motor de IFRA de la app
(`v3/src/core/ifra.ts`, enmienda 51, categoría 4) con los materiales de la cuenta del usuario tal como
estaban ese día en la nube. Las masas de dilución las pesa el usuario. Las cantidades «del plan» las
propuso el asistente del proyecto.

---

## Prompt

Estoy acabando un perfume, «YlangA-Freak», para regalar. No lo puedo entregar fuera de IFRA
(categoría 4, enmienda 51). Se hace en tres partes:

1. **El fondo nuevo:** «YlangA-Freak» en la app; ya está pesado.
2. **La mezcla vieja:** «YlangAF Oil OD» / «YlangAFreak final». Es la mezcla anterior, que estaba fuera
   de IFRA por el ylang, y se usa como ingrediente.
3. **Los añadidos finales y el alcohol.**

Los JSON exportados de la app están en `docs-v3/tareas/2026-12-04-ylang-afreak/formulas/`, numerados
en orden. El más reciente es el `6-…`.

**Dónde estoy (export 6):**
- El frasco pesa 7.227 mg.
- Lleva el fondo nuevo y, por encima:
  - salicilato de bencilo puro, 509 mg;
  - tintura de ambreta, 266 mg;
  - Hedione pura, 58 mg;
  - Hedione HC al 49,79 %, 95 mg;
  - mezcla vieja, 2.449 mg.

**Lo que dice el motor de IFRA ahora:**
- **Ylang (IFRA_STD_084, «Ylang ylang extracts»; límite 0,73 % en cat. 4):** 0,93 % (×1,28). Son 67 mg
  de ylang puro, todo de la mezcla vieja (el Ylang Ylang Oil Extra de dentro).
- **Salicilato de bencilo (límite 7,3 %):** 7,99 % (×1,10). En la app sale «sin comprobar»: los 509 mg
  son del «Benzyl salicylate» **provisional**, que no tiene datos de IFRA. Hay que enlazarlo en la app
  al salicilato común (CAS 118-58-1), o la app no avisa.
- **El resto, dentro o acotado:**
  - p-cresol: 0,004 % de 0,005 % en el peor caso;
  - isoeugenol: 0,03 % de 0,11 %;
  - farnesol (tintura de ambreta, anexo IFRA 0,2 % en la tintura): ~0,01 % de 1,2 %;
  - pentadecanolida: 0,40 % de 2,4 %.

**Para entrar en IFRA:**
- El frasco final tiene que pesar al menos **9.260 mg** por el ylang, o 7.960 mg por el salicilato.
- **Plan:** acabar en **12.620 mg**. Así quedan ylang ~0,53 % (0,6 % en el peor caso) y salicilato
  ~4,6 %.
- **Añadidos que quedan en el plan:**
  - Frangipani Bold Base, 320 mg puro (solo hay frasco al 9,9 %: serían ~3,2 g de ese);
  - Peomosa, 40 mg pura (solo hay frasco al 19,6 %: ~204 mg). La mezcla vieja ya aporta ~9,7 mg;
  - acetato de bencilo al 9,99 %, 80 mg;
  - Ylanganate al 4,97 %, 80 mg;
  - alcohol hasta el total.
- **Mezcla vieja:**
  - el plan eran 2.800 mg (quedan ~350 mg);
  - con un total de 12.620 mg, el máximo son ~3.100 mg contando el peor caso del Frangipani, o ~3.360 mg
    con datos.
  - Si el total baja, el máximo baja en proporción.
- **Pendiente de decidir:** la Peomosa (si hace falta, y cuánta).

Antes de pesar cada paso, pásalo por el motor de IFRA de la app (cómo, abajo). Dime si algo queda
fuera y si es un exceso real o un dato que falta.

---

## Cómo simular IFRA con la app (solo lectura)

Desde `perfumeria-app`, con `v3/.env.local` (que tiene `DATABASE_URL_CLOUD`):

1. `node docs-v3/tareas/2026-12-04-ylang-afreak/volcar-cuenta.mjs <correo de la cuenta> <carpeta>`
   vuelca de la nube las filas de la cuenta: materiales, componentes, regulaciones y frascos del
   laboratorio. Esa carpeta no va a Git.
2. Copia `simular-ifra.test.ts` a `v3/scripts/` y pon en `<carpeta>` los JSON que quieras simular.
   Luego, dentro de `v3/`: `SIM=<carpeta> FILES=<nombre>,<nombre> npx vitest run scripts/simular-ifra.test.ts`.
   Escribe `<nombre>-ifra.txt`, con cada estándar ordenado por cercanía al límite. Las columnas son:
   «known» (con datos), «worst» (peor caso), «x» (veces el límite), el peso final mínimo para entrar y
   de qué material sale cada uno. Borra la copia al acabar: no es parte de la app.
3. Para contar el salicilato provisional como salicilato, cambia en el JSON el id `1579f2dc-…` por
   `4e08728b-…` (el común), también dentro del `vector` de la mezcla.

---

## Lo que se vio de la app ese día

- **El motor de IFRA va bien.** El «fuera de IFRA» de la mezcla vieja era real: el ylang tiene estándar
  propio (IFRA_STD_084), con un 0,73 % en cat. 4.
- **Fallo del export:** la mezcla usada como ingrediente sale con su id de fórmula y no con el id de
  su vector. Por eso volver a importar ese JSON falla («does not match its vector ID»). El script de
  simulación lo corrige al leerlo. Está sin arreglar en la app.
- **La app no hace el etiquetado de alérgenos de la UE** (p. ej. el farnesol). No es IFRA.
- **Tanda 82** («Ylang · base»): cargada en la cuenta el 2026-12-04. Las líneas 11 y 30 se corrigieron
  en la PR #133, sin fusionar a la hora de escribir esto. Las tandas 70 y 73 siguen retenidas:
  cambiarían filas que el usuario tocó en la app.
