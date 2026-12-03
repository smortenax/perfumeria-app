# Examen con fuentes de fuera de la media

## Fuerza contra Bierling et al. 2025 (panel propio, 73 moléculas)

Moléculas de Bierling con al menos dos de nuestras fuentes: **49**; con todas las columnas: 20.
Medida: correlación de orden (Spearman) entre la predicción y la intensidad del panel. Más es mejor; 1 = mismo orden.

Cada fuente sola, en todas las moléculas que comparte con Bierling:

- PerfuMate: 46 moléculas, Spearman **0.50**
- TGSC: 29 moléculas, Spearman **0.14**
- Keller 2016: 66 moléculas, Spearman **0.19**

Métodos, sobre las mismas 20 moléculas:

| método | Spearman |
|---|---|
| Solo PerfuMate | 0.47 |
| Calibrada, fuente preferida | 0.47 |
| Calibrada, mediana | 0.27 |
| Calibrada, ponderada por margen supuesto | 0.26 |
| Calibrada, media simple | 0.21 |
| Fracción / sin calibrar (media) | 0.21 |
| Calibrada, ponderada por fiabilidad medida | 0.15 |
| Solo TGSC | -0.09 |
| Solo Keller 2016 | -0.09 |

Ojo: Bierling mide cada frasco a una dilución fijada en DPG, no el material puro.

## Horas contra Takasago Compendium 2022 (fabricante, 55 moléculas)

Moléculas de Takasago con alguna de nuestras fuentes: **42**.
Takasago da casi siempre «más de N»: una predicción acierta si no baja de N (con medio escalón de margen).

TGSC repite exactamente la cifra de Takasago en 1 moléculas.

| método o fuente | casos | aciertos |
|---|---|---|
| Calibrada, media simple | 42 | 71 % |
| Calibrada, mediana | 42 | 71 % |
| Calibrada, ponderada por fiabilidad medida | 42 | 71 % |
| Calibrada, ponderada por margen supuesto | 42 | 71 % |
| Fracción / sin calibrar (media) | 42 | 71 % |
| Horas tal cual, media aritmética | 42 | 71 % |
| Solo TGSC | 28 | 71 % |
| Calibrada, fuente preferida | 42 | 69 % |
| Solo PerfuMate | 30 | 67 % |
| Solo Fraterworks | 1 | 0 % |

Lectura de la sesión: casos pocos y casi todos cotas; un «acierto» con «más de 24 h» es fácil para las de fondo.
