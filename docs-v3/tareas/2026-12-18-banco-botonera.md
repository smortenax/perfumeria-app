# Banco: botonera de añadir a la izquierda y composición más grande (V3-136) → plan, sin implementar

*Plan del 2026-12-18, pedido por el usuario como plan «para que se implemente» más adelante. No se escribe código todavía.
Quien lo implemente: rama desde `main`, PR en borrador, revisión cruzada (R-060 de SHRPA) y fusiona el usuario (V3-99).
Depende de V3-135 (PR #163, escala relativa del arco) si llega antes a `main`. Esquema de referencia:
[`2026-12-18-banco-botonera/esquema.png`](2026-12-18-banco-botonera/esquema.png) (aproximado; el fondo del orbe no está
dibujado, ver §3).*

## 1. Disposición (escritorio)

| Columna | Ancho aprox. | Qué lleva |
|---|---|---|
| Izquierda | ~25 % | La botonera de añadir (nueva, §2 y §3) |
| Centro | ~45 % | La composición, **un 25 % más grande** que hoy (letra, filas, orbes, arco), centrada y con aire a los lados |
| Derecha | ~30 % | IFRA, resumen y distribución, apilados |

- **El detalle de IFRA se queda como está** por ahora (el usuario: «lo de ifra en detalle de momento lo vamos a dejar así»).
- La barra de añadir y el historial siguen donde están.
- En pantallas estrechas se apila: composición, luego botonera, luego la columna derecha. La versión móvil se decide al implementar,
  con capturas a 375 y 320 px.
- El aumento del 25 % se hace con tokens (escala de tipografía y espaciado del producto), sin valores sueltos (R1).

## 2. Qué materiales salen en la botonera: una lista de criterios abierta

El usuario: «hay que hacer como un listado que sean los criterios, y luego ya se irán editando». Los criterios son una lista
en un solo archivo de configuración, fácil de ampliar o reordenar. Para empezar, por grupos y en este orden:

1. **Fijados:** los que el usuario fija a mano.
2. **En esta fórmula:** los que ya están en la composición, el último añadido primero.
3. **Los más usados** en todas sus fórmulas.
4. **Frascos hechos hace poco.**

Un material sale una sola vez, en el primer grupo que le toque. Por grupo, las filas que quepan (unas dos) y luego «más».

## 3. Los botones

- **Cuadrados y pequeños: el lado, la altura de una fila de la composición** (a su tamaño nuevo). El usuario, 2026-12-18:
  «la gracia es que de que sean botones es que caben muchos más»; «tiene sentido que tengan de tamaño de altura lo mismo
  que las líneas horizontales … de la composición»; el cuadrado del esquema «es prácticamente 4 cuadrados del tamaño
  correcto». Así caben unos 6 por fila en vez de 3 (el número sale del ancho, no se fuerza). El esquema los dibuja
  demasiado grandes: manda esta medida, no el esquema.
- Mismo estilo que las tarjetas del historial (`v3/src/bench/HistoryDock.tsx`).
- **El orbe del material, de fondo, llenando el cuadrado, con un 30–40 % de opacidad como mucho**, para que el texto negro
  se lea encima. (El usuario: «la imagen del material como de fondo con poca opacidad… 30-40% máximo».) No se dibujó en el
  esquema a propósito: «aquí como mockup no hace falta… Yo lo digo para futuro»; «cuando se implemente el app, que se haga así».
- **Arriba, la abreviatura** del sistema nuevo (V3-132), grande; **debajo, el nombre real** y su dilución, pequeño.
  La proporción entre las dos líneas, como en el esquema («ISO·E» sobre «Iso E Super»), que el usuario dio por buena, escalada al botón pequeño; si el nombre real no cabe, se corta con puntos suspensivos y sale entero al pasar por encima.
- Se comprueba el contraste del texto sobre el orbe más oscuro (suelo de accesibilidad del vault de diseño).

## 4. Qué hace un toque

Pone el material en la barra de añadir con **el último frasco usado en esta fórmula** (si no hay, el que elegiría hoy la barra)
y deja el foco en la cantidad. No añade nada solo.

## 5. Límites y pruebas

- `Bench.tsx` está en su tope de líneas (R7): la botonera va en su propio componente y su lógica de criterios en un `.ts` con
  pruebas. No se sube `rules.baseline.json` sin el sí del usuario.
- Pruebas: orden y deduplicación de los criterios; el frasco que se elige al tocar; el foco.
- Capturas de escritorio y móvil en `docs-v3/tareas/` antes de pedir la revisión.
