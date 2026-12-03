# Fuentes externas para el examen de fuerza (descargadas el 2026-12-03)

Material de consulta para el examen de fuerza de `../`. **Solo lectura:** nada de aquí entra en
`v3/datos/` sin decisión y tanda aprobada.

## Bierling et al. 2025 — `bierling-2025/`

- **Qué es:** «A dataset of laymen olfactory perception for 74 monomolecular odors» (título en Zenodo).
  Registro Zenodo 14727277, DOI 10.5281/zenodo.14727277, publicado el 2025-01-23.
  URL: https://zenodo.org/records/14727277 (lista de archivos: https://zenodo.org/api/records/14727277).
- **Licencia, tal como la da Zenodo:** `cc-by-4.0` (Creative Commons Attribution 4.0). Permite
  redistribuir citando la fuente.
- **Copiados tal cual** (pequeños): `odors.xlsx` (84 filas: las moléculas por grupo de olores, con
  CAS, CID, pureza, concentración final en dipropilenglicol y volumen), `variables-dictionary.xlsx`
  (qué significa cada columna) e `intensity_piloting.xlsx` (966 valoraciones del piloto de intensidad).
- **No copiado:** `data.xlsx` (6,8 MB, más de 5 MB: 13 260 valoraciones × 154 columnas) ni
  `analyses.ipynb` ni `free_descriptions_translated.xlsx`. De `data.xlsx` sale el derivado:
- **`intensidad-por-molecula.csv`** (73 filas), generado por `bierling.py`: por molécula, mediana y
  cuartiles de «intensive» (escala analógica 1–100, «not at all» = 1, «very» = 100, según el
  diccionario), n de valoraciones, n de personas, mediana de «pleasant», concentración, volumen y
  pureza. Solo participantes con `inclusion = 1` y `study = main` (11 670 valoraciones); el retest
  (720) queda fuera.
- **Qué no se pudo:** el estudio anuncia 74 olores, pero `odors.xlsx` tiene 74 códigos y `data.xlsx`
  solo 73: falta `4Isoprop`, que no tiene valoraciones. El 2-feniletanol (PEA) aparece en dos grupos
  con concentración distinta (1/10 y 1/100); su mediana junta las dos.
- **Ojo al usarlo:** la intensidad es la de un frasco a una concentración fijada tras el piloto
  (1/1 a 1/100 o puro, según la molécula), no la del material puro: no es directamente «fuerza».
  Reproducir: descargar `data.xlsx` y `odors.xlsx` a una carpeta y `python -I bierling.py <carpeta> <salida.csv>`.

## Takasago, Aroma Ingredients Compendium 2022 — `takasago-2022.csv`

- **Origen:** https://www.takasago.com/themes/custom/takasago/pdf/Compendium%202022.pdf
  (PDF de 65 páginas, 29 MB, descargado sin problema).
- **Licencia:** el PDF dice en su última página «All contents are under exclusive Takasago
  copyrights». **El PDF no se sube al repo**; solo la tabla de datos extraída.
- **`takasago-2022.csv`** (55 filas, una por ficha de producto, páginas 8–62), generado por
  `takasago.py` (pdfplumber, por posición de las palabras): nombre, CAS (el de la cabecera de la
  ficha), tenacidad en tira (texto literal de las tres casillas HOURS / DAYS / WEEKS y su suma en
  horas, con `>` o `<` si la ficha lo pone), difusividad («BLOOM DIFFUSIVITY», literal), uso típico
  (literal) y página del PDF.
- **Lo que hay que saber:** la tenacidad casi siempre es una cota («> 01 WEEKS» = más de 168 h),
  no una cifra. «FAIRY DIFFUSIVE» es errata del PDF por «FAIRLY», se deja literal. Polyambrol®
  (p. 55) imprime el CAS 17283-81-7, el mismo que Dihydro beta Ionone (p. 19): se deja como lo
  imprime; probablemente es una errata del PDF. Son productos de Takasago (muchos Chiraroma, de
  isómero óptico concreto), no el material genérico.
- **Qué no se pudo leer:** nada de las 55 fichas falló. No se extrajeron estabilidad, sustantividad
  ni los datos técnicos (presión de vapor, ClogP), que no se pidieron.
