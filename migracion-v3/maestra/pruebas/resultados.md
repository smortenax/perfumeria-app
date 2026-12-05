# Banco de métodos sobre la hoja maestra

*Generado por `migracion-v3/maestra/pruebas/metodos.py` a partir de `afirmaciones.csv`. Solo prueba: no decide nada ni toca la app.*

Cada afirmación vota con su **origen**: lo que la app o tu laboratorio copian de TGSC vota como TGSC, y las horas de PerfuMate que son idénticas a las de TGSC no votan (18 materiales). Se prueban todos los métodos y se guardan todos (pedido del 2026-12-03).

## Horas en tira

Fuentes con cifra (una por material): tgsc 308; app:fraterworks 75; perfumate 16; app:premiere peau 7; app:perfumersworld 3; app:scentspiracy 3; app:perfumers apprentice 2; app:hermitage oils 1; app:perfumer's apprentice 1.
Fabricantes (examen, no votan): 38 materiales (app:givaudan 1, app:iff 1, casas 18, takasago 22).

### Examen 1: contra la ficha del fabricante

Para cada material con ficha de su fabricante (Givaudan, Kao, Takasago, Bedoukian…), cada método predice con las demás fuentes. Cifras exactas: 17; cotas («más de N h»): 23.

| puesto | método | error medio (escalones de log2: 1 = el doble o la mitad) | error mediano | gana el 1.º en |
|---|---|---|---|---|
| 1 | Media de los log2 (geométrica) | 0.45 | 0.22 | — |
| 2 | Media aritmética en horas | 0.46 | 0.22 | 71 % |
| 3 | Mediana | 0.46 | 0.22 | 71 % |
| 4 | Mínimo | 0.47 | 0.25 | 85 % |
| 5 | TGSC primero (tal cual) | 0.47 | 0.25 | 85 % |
| 6 | Máximo | 0.49 | 0.22 | 72 % |
| 7 | Tienda primero (Fraterworks…) | 0.49 | 0.22 | 72 % |

Cotas del fabricante que cumple cada método: Media aritmética en horas 70 %; Media de los log2 (geométrica) 70 %; Mediana 70 %; Máximo 70 %; Mínimo 70 %; TGSC primero (tal cual) 70 %; Tienda primero (Fraterworks…) 70 %.

### Examen 2: dejar una fuente fuera

Materiales con 3 o más fuentes independientes: **0**.

Muy pocos para comparar.

Acuerdo de dos en dos: app:fraterworks–tgsc: 33 en común, a 0.77 escalones de log2 de media.

## Fuerza

Escala común: el impacto de PerfuMate (1-10). Calibración de cada fuente contra él: TGSC (250 en común con PerfuMate): low → 3.0, medium → 6.0, high → 7.0, very high → 8.0; Tiendas (palabra) (36 en común con PerfuMate): medium → 6.0, high → 7.0, very high → 7.0; Umbral (odt-ml) (80 en común con PerfuMate): recta, pendiente 0.53 por cada orden de magnitud del umbral.

### Examen: el panel de Bierling 2025 (intensidad 1-100, no vota)

| método o fuente | materiales tuyos con dato y panel | Spearman con el panel |
|---|---|---|
| Fracción (sin calibrar), media | 12 | 0.90 |
| Calibrada, media | 12 | 0.88 |
| Ponderada por margen supuesto | 12 | 0.84 |
| Solo TGSC | 12 | 0.78 |
| PerfuMate primero; las demás rellenan | 12 | 0.69 |
| Solo PerfuMate | 12 | 0.69 |
| Calibrada, mediana | 12 | 0.65 |
| Solo Umbral (odt-ml) | 12 | 0.20 |

Spearman: 1 = ordena las moléculas como el panel; 0 = nada que ver. Muestras pequeñas: orientativo.

### Dejar una fuente fuera

Materiales tuyos con 3 o más fuentes de fuerza: **69**.

| puesto | método | error medio (puntos sobre 10) | error mediano | gana el 1.º en |
|---|---|---|---|---|
| 1 | Calibrada, mediana | 1.15 | 1.09 | — |
| 2 | Calibrada, media | 1.16 | 1.12 | 82 % |
| 3 | Ponderada por margen supuesto | 1.26 | 1.11 | 100 % |
| 4 | Fracción (sin calibrar), media | 1.28 | 1.00 | 95 % |
| 5 | PerfuMate primero; las demás rellenan | 1.40 | 1.00 | 100 % |

Fuentes de fuerza: PerfuMate 435; TGSC 263; Tiendas (palabra) 41; Umbral (odt-ml) 86; materiales con alguna: 456 de 609.

## Uso habitual (tope, % en concentrado)

Se compara el **tope** de cada fuente (el máximo de su rango) solo entre fuentes que hablan de % en concentrado; las de producto terminado o sin base declarada no entran. Fuentes: tgsc 158; laboratorio 93; app:observed or recommended use 89; app:sin fuente 18; app:perfumersworld 17; app:perfumer's apprentice 15; app:perfumer's world 9; app:scentspiracy 9.

### Examen: contra el uso que da el fabricante (Givaudan, Symrise, Kao, Takasago…)

Materiales: 41.

| puesto | método | error medio (log2: 1 = el doble o la mitad) | error mediano | gana el 1.º en |
|---|---|---|---|---|
| 1 | TGSC primero | 0.86 | 0.58 | — |
| 2 | El tope más alto | 0.88 | 0.58 | 87 % |
| 3 | Media geométrica de los topes | 0.91 | 0.75 | 78 % |
| 4 | Laboratorio primero | 0.92 | 0.68 | 70 % |
| 5 | El tope más bajo | 0.97 | 0.68 | 81 % |
| 6 | Mediana de los topes | 0.97 | 0.85 | 93 % |

RIFM, percentil 95 en perfume fino frente a la mediana de los topes en concentrado (7 materiales): Spearman 0.82. No se convierte una base en otra; solo se mira si ordenan igual.

