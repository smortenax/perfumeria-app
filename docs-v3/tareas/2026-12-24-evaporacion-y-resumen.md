# Evaporación y resumen automático: qué datos hacen falta y qué se puede decir

*Investigación 13 de la lista del 2026-12-24. Es una propuesta de la sesión: no cambia código ni datos.
Parte de F5 y F6 de [`plan-funciones-restantes.md`](../plan-funciones-restantes.md).*

> **Decidido el 2026-12-25: la opción B** (V3-151), hecha en la misma PR. Dos cambios frente a lo de abajo: lo que
> es «al menos» se lee de la cita de cada cifra, sin campo nuevo ni tanda, y el resumen dice «Heaviest note, base»
> en vez de «Most of the weight is base», que sería falso cuando el fondo pesa más que las otras sin llegar a la mitad.
> Cómo queda, a [1280](2026-12-24-evaporacion-capturas/hecho-1280.png) y
> [375 px](2026-12-24-evaporacion-capturas/hecho-375.png). Lo que sigue es el informe tal como se escribió.

## En corto

- **F5 y F6 ya están en la app.** El plan las da por pendientes, pero se hicieron el 2026-10-31
  (V3-90 y V3-89). La pregunta útil es si lo que dicen es cierto.
- **No faltan horas, falta saber cuánto valen.** En la mediana de tus fórmulas, el 96 % del peso aromático
  tiene horas. Pero para un 24 % las fuentes no coinciden, y muchas cifras son «al menos», no un final.
- **El deslizador dice algo falso al final.** A 600 h da por ido, de media, un 33 % del peso cuya fuente
  solo dice «al menos tantas horas».
- **Recomiendo la opción B:** sustituir el sí o no por estados (sigue, se apaga, no se sabe, ido, sin
  datos). Usa las horas que ya hay; solo pide marcar cuáles son «al menos».
- **El resumen se queda calculado**, con otra etiqueta: hoy pone «Confidence: high» en 65 de 74 fórmulas,
  y eso mide cuántos datos hay, no si son buenos.

## 1. Lo que dice hoy la app

![Lo que dice hoy el deslizador en cada parada](2026-12-24-evaporacion-capturas/hoy-por-parada.png)

Medido sobre 74 fórmulas tuyas (cómo, en §6):

| Qué | Resultado | Consecuencia |
|---|---|---|
| Peso con horas | mediana 96 %, mínimo 67 %; 55 de 74 pasan del 90 % | La cobertura ya no es el problema (V3-90 se decidió con 103 de 160 comunes) |
| Horas que son «al menos» | 106 de los 350 comunes con horas: lo dice su cita («> 172 hours», 67) o valen justo 400 h, el tope de TGSC | Pasada esa hora, la app los pone en «Gone» |
| Horas en disputa | 81 de 350 comunes; mediana del 24 % del peso | La tarjeta no lo dice |
| Paradas de 15 y 30 min | No cambian nunca: la cifra más baja de lo común es 1 h | Sobran, o prometen un detalle que no existe |
| Primeras horas | A 4 h sigue, de media, el 90 % del peso y solo se ha ido un 3 % | Por peso apenas se ve la salida, que es cuando más cambia el olor |
| Nota que manda | «Base-led» en 54 de 74 | Mira el peso: el fondo pesa más aunque no sea lo que más se huele |

**El tope de 400 h.** Zarzo (2012) describe la escala de TGSC como cortada en 400 h y avisa de que la web
«does not indicate how this parameter was obtained» (leído por el laboratorio en su
[pieza 4](https://github.com/smortenax/perfumeria-lab/blob/master/fuentes/investigaciones/2026-09-26-frente-6-piezas/pieza-4-volatilidad-duracion-proyeccion.md)).
Ni siquiera consta si es tira o piel, ni a qué concentración.

**Cuánto se equivoca una cifra.** El banco de métodos de la app midió el error propio de cada fuente en
escalones de «el doble o la mitad»: TGSC ±0,6, PerfuMate ±1,1 y Fraterworks ±1,2, con solo 16 materiales
en común ([`metodos-resultados.md`](../../migracion-v3/web/fuerza/metodos-resultados.md)). O sea, entre 1,5
y 2,3 veces. Si cada hora puede ser el doble o la mitad, lo que «queda» se mueve así (simulación propia,
intervalo del 90 %, anchura mediana): 3 puntos a 4 h, 10 a 24 h, 26 a 72 h y **36 a una semana**.

## 2. Qué se puede decir con honestidad

| Se puede decir | No se puede decir |
|---|---|
| El orden: la bergamota se va antes que el Iso E Super | A qué hora exacta desaparece algo |
| «Probablemente ido», «apagándose», «sigue», con margen del doble | «Queda el 74 %» como si se hubiera medido |
| «Al menos 172 h; después no se sabe» | «Ido» cuando la fuente solo da un mínimo |
| Qué parte del **peso vertido** es de cada estado | Qué parte del **olor** queda: falta la fuerza de cada material |
| Cada material solo, puro y en tira | Cómo dura en tu mezcla, en alcohol o en tu piel |
| Un natural como una sola línea | Qué parte del natural queda: el aceite se va por trozos |

**Por qué la piel no vale:** en un estudio con 8 moléculas, la piel soltó más las muy volátiles que el
vidrio y retuvo más las pesadas (Hadjiefstathiou et al., 2025,
[PMC12666731](https://pmc.ncbi.nlm.nih.gov/articles/PMC12666731/), leído por el laboratorio en su pieza 4).

## 3. Qué datos haría falta para cada nivel

| Nivel | Datos por material | Qué hay hoy | Veredicto |
|---|---|---|---|
| **Estados** (opción B) | Horas, y si son «al menos» | Horas: 96 % del peso. «Al menos»: está escrito en la cita, no en un campo | **Se puede ya** |
| **Curva de cada material** | Intensidad en 5 tramos (V3-42) | 0 de 649 filas comunes | Solo con tus tiras |
| **Modelo físico de la mezcla** | Presión de vapor, peso molecular y cómo se frenan unos a otros; en un natural, su composición entera | Presión de vapor por CAS (OPERA): mediana del 62 % del peso; pasan del 90 % 10 de 74 fórmulas | No |
| **Olor que queda** | Lo anterior y el umbral de olor | Algún umbral en la ficha: mediana del 18 % del peso | No |

**Por qué no el modelo físico, aunque exista.** Las ecuaciones están publicadas (Teixeira et al., 2021,
[PMC8196857](https://pmc.ncbi.nlm.nih.gov/articles/PMC8196857)). Pero fuera de mezclas pequeñas aciertan
poco: el resumen de la búsqueda sobre Saiyasombati y Kasting (*Perfumer & Flavorist* 29(5), 2004) da una
correlación débil (r² = 0,32) para lo evaporado de un Shalimar en piel. **Esa cifra no la he podido
comprobar en el artículo** (la nube no llega a su web), y una segunda búsqueda no la confirmó: sirve de
aviso, no de prueba. Además, la presión de vapor sola ya se probó en el laboratorio contra las horas de
TGSC, con un error típico de 3,7 veces
([`leeme-presion-de-vapor.md`](../../datos/fuente/leeme-presion-de-vapor.md)): peor que las horas que hay.

## 4. Las opciones del deslizador

![Hoy, opción A y opción B al final de la escala](2026-12-24-evaporacion-capturas/opciones.png)

![Hoy y opción B a un día](2026-12-24-evaporacion-capturas/dia.png)

*Fórmula de ejemplo inventada, con las horas reales de lo común. «Hoy» es la tarjeta de la app; A y B son
maquetas.*

- **A · Corregir lo falso.** Lo que es «al menos» deja de salir en «Gone» y va aparte. Es lo mínimo. Sigue
  dando porcentajes exactos y cortes de golpe.
- **B · Por estados (recomendada).** Un material se apaga entre la mitad y el doble de sus horas; antes
  sigue, después está probablemente ido. Lo que es «al menos» pasa a «no se sabe» desde esa hora. Ocho
  paradas, de recién puesto a 2 semanas: por encima de 400 h la escala no distingue.
  *Coste:* un campo nuevo en la base, una tanda que marque los 106 comunes y rehacer la tarjeta. La tarjeta
  es más alta y la barra deja de ir por familias (la familia queda en el punto de cada nombre).
- **C · Modelo físico.** No la recomiendo: daría una curva con aspecto de medida para 10 de 74 fórmulas.
- **D · Quitar el deslizador.** Honesto, pero pierde el orden de salida, que sí se sabe.

**Lo que mejora B con el tiempo son tus tiras.** Veinte materiales suman algo más de la mitad del peso de
tu fórmula media. Los que más aportarían, por mucho uso y mal dato: Iso E Super, Ambrettolide, Kephalis,
Cashmeran, la naranja dulce (140 h, raro en un cítrico) y Benzyl acetate, en disputa; benjuí, jara, tolú,
Dartanol y Ambermor, en el tope de 400 h; Auranone y Black Agar, sin horas. La cata de la app ya calcula
las horas y sabe decir «al menos», pero su última parada son 3 días: para los del tope haría falta una
semanal. Hoy no hay ninguna tira apuntada en tu cuenta.

## 5. El resumen

![El resumen de hoy y el propuesto](2026-12-24-evaporacion-capturas/resumen.png)

Sigue calculado, sin IA (V3-89). Tres cambios:

1. **«Most of the weight is base»** en vez de «Base-led»: dice lo que mide.
2. **Una frase de tiempo**, con los mismos estados del deslizador: qué se ha ido y qué se apaga a un día.
3. **«What this rests on»** en vez de «Confidence: high»: cuánto tiene datos y en cuánto no coinciden las
   fuentes. Cambia la etiqueta que confirmaste en V3-92 (90 % y 60 %).

## 6. Cómo se ha medido

- **Fórmulas:** la copia nocturna de tu cuenta en SHRPA (`sources/app/`), con las de 5 o más materiales
  aromáticos y sin las repetidas: 74. Rehice la composición con un script propio que sigue las reglas del
  motor (correcciones, repesados, acordes congelados, tinturas al 10 %, frascos de fábrica). No es el motor:
  las cifras valen para ver el tamaño del problema, no al decimal.
- **Datos:** `v3/datos/materials.csv` y `datos/fuente/`, en el commit `801d99e`.
- **«Al menos»:** la cita dice «>», «over» o «at least», o la cifra es 400 h justas. Puede haber alguna de
  400 h que sea exacta; no se puede distinguir.
- **Web:** la nube no abre PMC, CDC ni *Perfumer & Flavorist*. Lo de Zarzo, Teixeira y Hadjiefstathiou
  viene de lo que el laboratorio ya leyó; lo de Kasting, de un resumen de búsqueda.

## 7. Lo que hay que decidir

1. **El deslizador:** A, **B (recomendada)** o D. B cambia las paradas de V3-90, que confirmaste en V3-92.
2. **El resumen:** cambiar «Confidence» por «What this rests on». *Recomendado: sí, junto con B.*
3. **Las tiras:** apuntar horas propias de esos 13 materiales. *Recomendado: sí, pero después y sin prisa;
   B no las necesita.*

Si sale B, el orden es: el campo «al menos» con su migración, la tanda de los 106 (la apruebas tú) y luego
las dos tarjetas.
