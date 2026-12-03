# Fuerza única · prueba del método (2026-12-03)

Prueba de la tarea B de `docs-v3/tareas/2026-12-03-mejoras-pendientes.md`, pedida por el usuario el
2026-12-03: «vale lanza este metodo como prueba y para empezar de esta manera tambien se mira la fiabilidad
de fuentes». **Solo lectura:** no escribe en `v3/datos/` ni cambia V3-97. Nada de aquí entra en la app sin
decisión y tanda aprobada.

- `prueba.py`: el script, determinista. Lee PerfuMate (`../../perfumate/perfumate.sqlite3`), TGSC y
  Keller 2016 (checkout de [pyrfume-data](https://github.com/pyrfume/pyrfume-data)) y `v3/datos/materials.csv`.
- `resultados.md`: lo que imprime, generado.
- `fuerza-prueba.csv`: la cifra propuesta por material común, con su margen, el nº de fuentes
  independientes, si queda «estimada» y el detalle de cada fuente.

## El método
1. **Calibrar** cada escala contra el impacto de PerfuMate con los CAS que tienen las dos (mediana del
   impacto por palabra), en vez de pasar por la fracción.
2. **Margen** de cada fuente, en puntos sobre 10: la palabra, la dispersión medida dentro de cada palabra;
   Keller, el residuo de su recta; PerfuMate, ±1 supuesto (lo decide el usuario).
3. **Media ponderada por la inversa del margen al cuadrado.**
4. **Lo copiado vota una vez:** si PerfuMate tiene las mismas horas de tira que TGSC en ese CAS, la palabra
   de TGSC se apunta como «dudosa» y no suma.
5. **«Estimada»** si queda una sola fuente o si las fuentes se separan más de 3 puntos.

## Lo que sale (lectura de la sesión)
- **La palabra de TGSC no es «3 de 4»:** «medium» cae en un 6 de PerfuMate y «high» en un 8 (no 5 y 7,5 como
  daría la fracción). «low» no aparece en el cruce; se extrapola a 4 y queda como supuesto.
- **La escala de 10 de PerfuMate no es más fiable por ser más fina:** medido con las tres fuentes a la vez
  (95 CAS), su error propio es de ±1,2 puntos, el de la palabra de TGSC ±0,8 y el de Keller ±1,0. Con
  95 CAS y dos calibraciones hechas contra PerfuMate es una medida gruesa, pero no da ventaja a la escala de 10.
- **PerfuMate copia las horas de TGSC en el 45 % de los CAS que comparten** (158 de 350 idénticas). El impacto
  no puede copiarlo (TGSC no tiene cifra), pero es posible que lo eligiera mirando la palabra.
- **Keller 2016** es un panel de 55 personas, pero cada molécula se probó a una dilución distinta: mide
  «cuánto huele a esa dilución», no la fuerza del material. Concuerda poco con TGSC (Spearman 0,18).
- En la app: **453 de 609 comunes tendrían cifra** (hoy 395), 271 con dos o más fuentes, 199 «estimadas»;
  156 sin ningún dato (casi todos naturales y bases sin CAS).

## Lo que falta
- Fuentes de distribuidoras (Perfumiarz, Scentfriends…), que dan calificación de fuerza y, alguna, uso
  recomendado: van a la tarea A como fuentes nuevas y aquí entrarían con su propia calibración.
- La decisión del usuario: margen de PerfuMate, qué hacer con lo copiado, si Keller entra, y la V3-n nueva
  que cambie V3-97.
