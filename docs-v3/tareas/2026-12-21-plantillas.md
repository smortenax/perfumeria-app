# Plantillas de fórmula (V3-138, 2026-12-21)

Un planteamiento de prueba se importa con sus materiales, sus frascos y lo que poner, para que en el banco no haya que
elegir ningún material de la prueba: solo decir lo que marca la báscula.

## Cómo se usa

1. Formulación → un banco → **Import plan** (o desde el plan de una fórmula).
2. Pega la tabla (desde Excel, Google Sheets o Numbers, con sus tabuladores), o abre un .csv o un .xlsx.
3. Revisa cada línea: el material encontrado (o elige entre los que propone) y el frasco (o elige otro).
4. Destino: **A new formula** (en el banco que elijas) o una fórmula tuya. **Import**.
5. En el banco, la pestaña **Plan** tiene un paso por material, con su frasco: tecleas lo que pesas y Enter. Lo nuevo,
   lo no planteado o los retoques, por **Add**.

## Formato

| Columna | Otros nombres que entiende | Qué es |
|---|---|---|
| Material | materia prima, ingrediente | Obligatoria. Tu nombre, el de la tienda o uno de tus alias |
| Variante | variant, versión, proveedor, supplier, casa, marca | Cuál de tus versiones: «Maese», «Morocco», «Spain» |
| % frasco | %, frasco, bote, dilución, bottle %, % de partida | El frasco del que pesas. Vacío, «puro», «neat», «fábrica» o 100: como lo tienes |
| Diluyente | disolvente, diluent, solvent | Si tienes dos frascos al mismo %, cuál: «DPG», «IPM», «etanol» |
| mg | cantidad, cantidad (mg), peso (mg), masa (mg) | Lo que poner de ese frasco. Vacía: lo dices en la báscula |
| g | gramos, cantidad (g), peso (g) | Lo mismo, en gramos (si no hay columna mg) |
| Grupo | bloque, piso, group | Solo se muestra |
| CAS | | Ayuda a encontrar el material |

Coma o punto decimal; «%», «mg» o «g» detrás de la cifra se ignoran. Lo que hay encima de la cabecera (un título) se
salta, y la tabla acaba en la primera fila vacía (los totales de debajo no entran).

## Ejemplo

```
Material	Variante	% frasco	Diluyente	mg
Láudano	Maese	20		120
Iso E Super		puro		300
Ambrox		10	DPG	45
Ylang ylang		10		
```

La última línea no dice cantidad: en el banco sale «at the scale» y la tecleas al pesar.

## Lo que no hace (todavía)

- La masa del paso abierto no se dicta: se teclea. Es el siguiente paso natural.
- Un material que no tienes no se crea: la línea sale «not found» y no entra.
