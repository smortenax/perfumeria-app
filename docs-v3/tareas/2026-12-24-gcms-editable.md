# El GC-MS editable en tu copia de un material

*T-9168 (SHRPA), 2026-12-24. Planteamiento: no cambia código ni datos. Lo que no cita al usuario es
propuesta de la sesión. Las cifras de los GC-MS aproximados se buscan en otro hilo.*

## En resumen

**Recomendado, la opción C:** tu copia sigue heredando el GC-MS aproximado del común hasta que hagas una
de dos cosas. Si solo quieres retocar una cifra, la **ajustas** y el resto se sigue heredando. Si tienes
el GC-MS de tu lote, lo **pegas entero** y sustituye a la estimación, salvo lo regulado que tu análisis no
nombre: eso sigue contando como aproximado hasta que digas «no detectado».

Lo aproximado se marca siempre igual: `≈`, barra rayada y borde discontinuo. Lo medido va sin `≈`, con
barra llena y el lote escrito.

**Decidido:** el usuario eligió la C el 2026-12-25 (V3-150). Las otras tres también están decididas (§6).

## 1. Lo que pediste

El usuario, 2026-12-19 (en T-9168): «De Perfumate, ellos tienen un [GC-MS] que es estimado y luego tú
siempre lo puedes editar o cambiar el tuyo … De momento vamos a dejarlo fijo y luego ya se hará pues la
funcionalidad de poderte meter en tu copia del material, editar el [GC-MS]».

El mismo día (en `SHRPA/inbox/plan/gcms-aproximados.md`, resumido por aquella sesión): lo aproximado va al
material general, como relleno, y tus datos mandan.

Ya estaba decidido, y aquí no se reabre:

- Solo en lo tuyo se cambian los constituyentes (V3-70), y tu copia no se crea de cero.
- Otro lote con otro GC-MS es otra especificación (V3-79).
- Lo de la literatura nunca da «dentro» en IFRA; lo de un lote, sí (V3-7).
- El certificado de tu producto manda sobre el anexo de IFRA en tu copia (V3-39).

**Cómo lo hace PerfuMate** (leído en su web el 2026-12-24): trae composiciones estimadas de 758 de sus
2.294 materiales ([ficha del geranio](https://perfumate.app/material/geranium-essential-oil-egypt)). Allí dice: «An estimate, not a certificate of
analysis … paste your own supplier analysis and it takes over». En
[su página de IFRA](https://perfumate.app/ifra-check): «your supplier's GC-MS or certificate of analysis is
the real figure». No dice qué hace con lo que tu análisis no nombra; ese es el hueco que aquí se cierra.

## 2. Qué hace la app hoy

La herencia ya existe. En `Edit` puedes añadir una fila a tu copia, y para cada constituyente gana la de
más autoridad: lote, producto, anexo de IFRA, literatura, consenso (`v3/src/db/to-ifra.ts`, `effective`).
Pero no se puede tocar lo heredado y cada fila repite su fuente entera.

![El editor de hoy, recortado por el medio](2026-12-24-gcms-editable-capturas/0-hoy.png)

*Captura del componente real con las 22 filas del geranio búlgaro y una fila de lote de ejemplo.*

Probé el motor de `main` en una base de datos temporal, con el absoluto de geranio búlgaro
(*Geranium macrorrhizum*, tanda 93), 30 mg en 2 g y farnesol (0,17–0,92 % en el común):

| Lo que pondrías en tu copia | Qué hace hoy | ¿Bien? |
|---|---|---|
| Farnesol 0,3 %, de tu lote | Cuenta 0,3 % y da «dentro»; las otras 21 filas siguen siendo del común | Sí |
| Farnesol 0,3 %, estimación tuya como «literature» | Cuenta 0,3 %: una cifra sin documento **baja el IFRA** | No |
| Lo mismo como «consensus» | **Se ignora sin avisar**: sigue contando 0,92 % | No |
| Germacrona 55 % de tu lote, sin CAS | **Sale dos veces**, la tuya y la del común; los máximos suman 189 % | No |
| Copiar la especificación para otro lote | La cifra se copia **como si fuera del lote nuevo**, y da «dentro» | No |

Hay otras dos cosas que condicionan el diseño:

- **Sin CAS no se comprueba**, salvo que el nombre sea el de una molécula conocida (V3-113). 99 de las 499 filas comunes no llevan CAS, en 17 materiales
  (`v3/datos/material_components.csv`, 2026-12-24). En el geranio son 17 de 22, y por eso el panel dice
  «No data on its constituents» aunque tenga composición.
- **No se guarda si la cifra es % de área o % en masa.** SHRPA sí lo guarda (`fraction_basis` en
  `schemas/composition.schema.json`). IFRA limita en masa, y un GC-MS suele dar área.

## 3. Opciones

| | A · Ajustar fila a fila | B · Copia entera | **C · Las dos (recomendada)** |
|---|---|---|---|
| Qué es | Cada fila se hereda salvo la que cambias | Al editar se copia toda la tabla y se separa del común | Ajustas filas sueltas, o pegas tu GC-MS y sustituye |
| Si mejora el común | Te llega en lo que no tocaste | No te llega | Te llega mientras no hayas pegado un GC-MS |
| Con un GC-MS real | Mezcla tu lote con restos de la estimación | Limpio | Limpio, y lo regulado que falta sigue a la vista |
| Riesgo | Sumar por encima del 100 % sin sentido | Perder un alérgeno que tu informe no nombra | Dos caminos que explicar |
| Tamaño | Pequeño | Mediano | Mediano; se puede hacer A primero |

**Por qué C:** retocar una cifra y tener un análisis son cosas distintas. En el primer caso lo mejor que
hay para el resto es la estimación. En el segundo, la estimación de otra planta u otro proceso estorba.

## 4. Las reglas de la opción C

### Qué se hereda y qué cambia

1. **Sin tocar nada**, tu copia enseña el común en vivo. No se copia ninguna fila.
2. **Ajustar** guarda solo esa fila en tu copia. Muestra qué había («was ≈ 2.7–6.8 %») y «Reset» la
   quita y vuelve a heredar. La fila conserva el nombre y el CAS del común, así que no se duplica.
3. **Pegar tu GC-MS** crea un informe con tus filas y deja de contar la estimación.
4. **Lo que tu informe no nombra:** si IFRA o la UE lo regulan, sigue contando con la cifra aproximada; si
   no, deja de contar y queda plegado. Un informe prueba lo que dice, no lo que calla.
5. **«No detectado»** no es cero. Se guarda como «como mucho, el límite de detección». Sin ese límite, no
   se puede marcar y sigue la cifra aproximada.
6. **El anexo de IFRA** no se edita. Solo lo sustituye un documento de tu lote o de tu producto.
7. **El común nunca cambia** desde tu copia. Si cambia después de tu ajuste, tu fila lo avisa y decides.

### Qué cuenta para IFRA

| De dónde sale la cifra | Qué cuenta | Lo mejor que puede dar |
|---|---|---|
| Tu lote (GC-MS, certificado) | Tu cifra | Dentro |
| Tu producto (documento de la casa) | Tu cifra | Dentro |
| Tu estimación, sin documento | **La mayor** entre la tuya y la heredada | Acotado |
| La estimación del común | Su máximo | Acotado |

Las tres primeras autoridades siguen como hoy. Cambia tu estimación: **se ve en la ficha, pero no baja el
IFRA ni los alérgenos**. Una fila sin CAS se queda en «por comprobar», con su nombre y un botón para
añadir el CAS, en vez del «No data» general.

### Otro lote

«Make another from this» copia tus filas, pero las de lote pasan a **aproximadas** («from lot AB051/002»)
hasta que pegues las del nuevo. Las de producto se copian igual.

### Antes de guardar

La ventana dice qué cambia: los constituyentes regulados que suben o bajan y qué fórmulas usan el
material. Su IFRA se recalcula. Si un perfume se hizo con el lote anterior, conviene otra especificación,
no cambiar esta.

## 5. Cómo se marca lo aproximado

| Marca | Aproximado | Medido |
|---|---|---|
| Cifra | `≈ 51–63 %`, en rango y con dos cifras significativas | `55 %`, como la da el informe |
| Barra | Rayada, del mínimo al máximo | Llena, desde cero |
| Cabecera | «≈ Approximate», borde discontinuo | «Lot AB051/002 · GC-MS», fondo de tinta |
| Mezcla | «≈ 2 still approximate» junto a la del lote | |

El `≈` ya significa «estimado» en la barra de uso (V3-142). Ninguna marca depende solo del color. La
frase bajo el título dice por qué es aproximado («essential oil of the same plant, not your absolute»); la
fuente completa se escribe una sola vez.

**1. Sin tocar: todo heredado**
![Composición aproximada](2026-12-24-gcms-editable-capturas/1-aproximado.png)

**2. Ajustar una cifra**
![Ajustar una cifra](2026-12-24-gcms-editable-capturas/2-ajustar.png)

**3. Pegar tu GC-MS y revisarlo**
![Pegar el GC-MS](2026-12-24-gcms-editable-capturas/3-pegar.png)

**4. Con tu lote**
![Composición de tu lote](2026-12-24-gcms-editable-capturas/4-de-tu-lote.png)

En el móvil, a 375 px: [captura](2026-12-24-gcms-editable-capturas/4-de-tu-lote-375.png).

*Son maquetas con los colores y letras de la app (`v3/src/theme/tokens.css`). Las cifras del lote y las
ajustadas son de ejemplo: no hay un GC-MS real de ese frasco. El CAS del ar-curcumeno, 644-30-4, está por
contrastar (PubChem no respondía).*

## 6. Lo que se decidió

1. **¿A, B o C?** Decidido: **C** (V3-150, 2026-12-25).
2. **¿Una estimación tuya, sin documento, puede bajar el IFRA?** Decidido: **no**, cuenta la mayor
   (V3-150, 2026-12-25). Si no, un número escrito a ojo puede esconder un exceso.
3. **¿Lo que tu GC-MS no nombra sigue contando si está regulado?** Decidido con la C: **sí**, hasta «no
   detectado». Si no, un informe corto daría un IFRA mejor que uno completo.
4. **¿El % de área de tu lote vale como «dentro»?** Decidido: **sí, con aviso** (V3-150, 2026-12-25): «% of area» a la vista
   y un aviso si pasa de la mitad del límite (el margen de V3-114). Así se respeta V3-7. Lo prudente sería
   «acotado», pero casi ningún GC-MS llegaría a «dentro».

Sobre la 4: según el resumen del buscador de una
[revisión de 2008](https://www.academia.edu/95067310/Quantitative_analysis_of_essential_oils_a_complex_task),
la respuesta del detector puede variar hasta un 60 % entre compuestos. No pude abrir el artículo desde
aquí, así que esa cifra está **por contrastar**.

## 7. Si se aprueba, qué haría falta

Nada de esto está hecho. Cada paso es una PR que publica al fusionarse.

1. **Arreglos de lo de hoy, sin tabla nueva:** que tu estimación no se ignore ni baje el IFRA, que un
   nombre sin CAS no se duplique y que copiar a otro lote no herede «lote». Valen con cualquier opción.
2. **La vista y ajustar una fila:** marcas, orden de más a menos, fuente una sola vez, «Reset».
3. **Pegar el GC-MS:** una tabla nueva para el informe, con los campos que ya usa SHRPA (tipo, quién lo
   publica, % de área o masa, autoridad), más el lote y el límite de detección; y en
   `material_components`, a qué informe pertenece cada fila. Según V3-111 (R8), en sus tres copias del
   esquema, y hay que volver a pegar `sync-config.yaml` en PowerSync. Entrada: tabla pegada, .csv o .xlsx,
   como los planes. Leer el PDF, más adelante.

**Con SHRPA:** el plan de importación (§3) dice que la composición de un material es de SHRPA y baja a la
app. Propuesta: eso vale para el **común**. Lo que editas en tu copia nace en la app, y SHRPA ya copia
cada noche las filas de tu cuenta (`scripts/copy-app/tables.txt`). Así cada dato tiene una sola puerta.

**Pruebas que lo darían por bueno:** los cinco casos de la tabla del §2, más «no detectado» con y sin
límite, y volver al común sin que quede rastro en el IFRA.
