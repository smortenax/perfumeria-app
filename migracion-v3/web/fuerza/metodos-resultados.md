# Banco de métodos · fuerza y horas de tira

Prueba: para cada material con las tres fuentes, se esconde una y se predice con las otras dos (en la escala
común, ya calibrada). Error = media de |predicción − valor escondido|. Menos es mejor. Todos los métodos se
miden sobre los mismos materiales. La calibración usa todos los datos (lectura de la sesión: favorece un poco
a los métodos calibrados; con más fuentes se separará en dos mitades).

## Fuerza (puntos sobre 10)

Fuentes: PerfuMate 1389; TGSC 640; Keller 2016 478. Con las tres: **95**.

Fiabilidad medida (error propio de cada fuente): PerfuMate ±1.3; TGSC ±0.8; Keller 2016 ±1.0.

| puesto | método | error medio | error mediano | gana el 1.º en |
|---|---|---|---|---|
| 1 | Calibrada, ponderada por margen supuesto | 1.22 | 0.99 | — |
| 2 | Calibrada, media simple | 1.23 | 1.02 | 82 % |
| 3 | Calibrada, mediana | 1.23 | 1.02 | 82 % |
| 4 | Calibrada, ponderada por fiabilidad medida | 1.26 | 1.13 | 93 % |
| 5 | Calibrada, fuente preferida | 1.27 | 1.00 | 90 % |
| 6 | Fracción / sin calibrar (media) | 1.29 | 1.05 | 87 % |

«gana el 1.º en»: de 2000 remuestreos de los materiales, en cuántos el primero falla menos que ese método. Por debajo de 95 % no hay ganador claro.

## Horas (escalones de log2 (1 = el doble o la mitad de horas))

Fuentes: PerfuMate 647; TGSC 1087; Fraterworks 67. Con las tres: **16**.

Fiabilidad medida (error propio de cada fuente): PerfuMate ±1.1; TGSC ±0.6; Fraterworks ±1.2.

| puesto | método | error medio | error mediano | gana el 1.º en |
|---|---|---|---|---|
| 1 | Horas tal cual, media aritmética | 0.63 | 0.03 | — |
| 2 | Fracción / sin calibrar (media) | 0.64 | 0.03 | 57 % |
| 3 | Calibrada, ponderada por fiabilidad medida | 0.65 | 0.31 | 61 % |
| 4 | Calibrada, fuente preferida | 0.68 | 0.42 | 72 % |
| 5 | Calibrada, ponderada por margen supuesto | 0.71 | 0.32 | 75 % |
| 6 | Calibrada, media simple | 0.74 | 0.31 | 84 % |
| 7 | Calibrada, mediana | 0.74 | 0.31 | 83 % |

«gana el 1.º en»: de 2000 remuestreos de los materiales, en cuántos el primero falla menos que ese método. Por debajo de 95 % no hay ganador claro.

## Lo copiado

PerfuMate y TGSC comparten horas en 362 CAS; **213 idénticas**. Acuerdo de la fuerza en los
dos grupos (diferencia media entre el impacto y la palabra calibrada):

- horas idénticas (probable copia): 84 CAS, diferencia media 1.25.
- horas distintas: 59 CAS, diferencia media 0.95.

## Ganador por variable

- **fuerza:** Calibrada, ponderada por margen supuesto (error medio 1.22).
- **horas:** Horas tal cual, media aritmética (error medio 0.63).
