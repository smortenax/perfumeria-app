# Tanda 81 · Tu Narcisse Oxyacetate es puro: el de fábrica y el frasco nº 67

*Generada por `migracion-v3/tanda-81-narcisse-puro.ts` (2026-12-03). De tu cuenta: se aprueba con `--cuenta` y se carga desde tu PC con `cargar-pendientes.ts` o con `cargar-laboratorio.ts <correo> --nube --tanda=81-narcisse-puro`. Sin aprobar.*

**Por qué:** el usuario, 2026-12-03, con el bote delante: «el narciso oxiacetate en el frasco que me viene aquí pone 5 mililitros neat, o sea que viene puro. Y en cambio es el otro, que es el vinyl sulfurol, que pone 5 mililitros, 1% de PG». La corrección del laboratorio del 2026-10-22 («el de fábrica es al 1 %») confundió los dos, y la tanda 25 la tomó: un frasco de fábrica «al 1 %» y tu frasco nº 67 al 0,1 % en vez del 10 % de su cabecera.

**Qué cambia**, celda a celda y solo donde aún dice lo que escribió la tanda 25 (lo que hayas cambiado tú en la app se queda):

| Tabla | Fila | Columna | Antes | Después |
|---|---|---|---|---|
| lab_dilutions | Narcisse, de fábrica | fraction | «0.01» | «1» |
| lab_dilutions | Narcisse, de fábrica | label | «de fábrica, al 1 %» | «de fábrica, puro» |
| lab_dilutions | Narcisse, de fábrica | description | «Laboratorio, operaciones/diluciones.md:1759 (corrección del …» | «Puro: «5 ml neat» en el bote (el usuario, 2026-12-03, con el…» |
| lab_dilutions | Narcisse, de fábrica | archived_at | (vacío) | «2026-12-03T12:00:00+01:00» |
| lab_dilutions | Narcisse, nº 67 | fraction | «0.001» | «0.1» |
| lab_dilutions | Narcisse, nº 67 | label | «al 0,1 %» | «al 10 %» |
| lab_dilutions | Narcisse, nº 67 | description | «Laboratorio, operaciones/diluciones.md:1759 (commit 7c7fe20)…» | «Laboratorio, operaciones/diluciones.md:1759 (commit 7c7fe20)…» |
| lab_dilution_diluents | nº 67, su DPG | fraction | «0.999» | «0.9» |
| lab_dilutions | Vinyl Sulfurol, de fábrica | solvent | «DPG/IPM» | «PG» |

- **Nº 67:** 0,400 g de puro en 4,000 g (pesos nominales del laboratorio: no hay reales), así que el **10 %**. Tu duda con la etiqueta («un 1 y luego un 0 tachado») se resuelve por los pesos: si fue así, es el 10 %.
- **El de fábrica:** queda puro y archivado. Al diluir desde él, la app ya parte del material tal cual.
- **Vinyl Sulfurol:** el de fábrica sigue al 1 %; su disolvente pasa de «DPG/IPM» (la lista de la tienda) a **PG**, lo que dice tu bote. La app no tiene el PG como diluyente: queda escrito, como antes.
- **Tus fórmulas:** las que usaron el nº 67 como 0,1 % no cambian solas. Dijiste que esa la corriges tú.
- **El laboratorio** (`materias-primas/narcisse-oxyacetate.md` y el registro nº 67) sigue diciendo 1 % y 0,1 %: se corrige allí, no desde aquí.
