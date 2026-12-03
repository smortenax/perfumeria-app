# Examen externo · horas de tira

Cifras de tienda sacadas de las notas de la app: **100** en 94 materiales con CAS.
Repiten exactamente la cifra de TGSC (probable copia, no valen de examen): **17**. Propias: **83**.

Por tienda (propias / copiadas):

- Fraterworks: 60 / 13
- Pell Wall: 0 / 1
- Perfumer's Apprentice: 3 / 0
- PerfumersWorld: 2 / 1
- Première Peau: 7 / 0
- Scentspiracy: 10 / 2
- Timberlove: 1 / 0

Examen sobre las **9** cifras propias de materiales que tienen TGSC y PerfuMate (mismos casos para todos).
Error en escalones de log2 (1 = se equivoca al doble o a la mitad). Una cota «> N h» solo cuenta como fallo si se predice menos.

| método | error medio | aciertos (error < 1) |
|---|---|---|
| Solo TGSC | 1.32 | 56 % |
| Media aritmética en horas (TGSC+PerfuMate) | 1.33 | 67 % |
| Media en log (TGSC+PerfuMate) | 1.45 | 56 % |
| Media en log, lo copiado vota una vez | 1.45 | 56 % |
| Solo PerfuMate | 1.58 | 56 % |

Lectura de la sesión: muestra pequeña y de tiendas; sirve para ver la tendencia, no para cerrar el método.
