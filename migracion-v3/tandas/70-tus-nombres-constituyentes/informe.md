# Tanda 70 · Un CAS para los constituyentes que IFRA no leía, en tu cuenta

*Generada por `migracion-v3/tanda-70-tus-nombres-constituyentes.ts` sobre `faa2caf`. De tu cuenta: se aprueba con `--cuenta` y se carga desde tu PC con `cargar-laboratorio.ts <correo> --nube --tanda=70-tus-nombres-constituyentes`.*

**Por qué:** el usuario, 2026-11-30: «es mas importante el tema de tener todo ifra de materiales usados en orden». Un constituyente con solo un nombre cuenta como «sin datos» (V3-29), y el material nunca cierra.

**Qué:** 16 filas de las tandas 28, 31 y 40 vuelven enteras, con el mismo id, y solo con el CAS (o el material común) relleno. La fuente conserva la frase del documento y añade de dónde sale el CAS: del **documento** (la misma línea de la SDS lo imprime), de la **app** (una molécula o un natural común con ese nombre) o una **inferencia** de la sesión, dicha como tal.

| Tanda | Nombre en el documento | CAS | De dónde |
|---|---|---|---|
| 28 | 2,6,6-trimethyl-Bicyclo[3.1.1]hept-2-ene (= alpha-pinene) | 80-56-8 | document |
| 28 | 4-(2,6,6-Trimethylcyclohex-1-en-1-yl)but-3-en-2-one (= ionone beta) | 14901-07-6 | document |
| 28 | 2,4-dimethyl-2-(1,1,4,4,-tetramethyltetralin-6-yl)-1,3-dioxolane | 131812-67-4 | document |
| 28 | 4-(2,6,6-trimethylcyclohex-2-ene-1-yl)-but-3-ene-2-one | 127-41-3 | document |
| 28 | 6-Methyl-2-(4-methylcyclohex-3(1)-enyl)hept-2,5(1)-diene | 17627-44-0 | document |
| 28 | CITRONELLOL ISOMERS | 106-22-9 | app |
| 28 | JUNIPERUS VIRGINIANA OIL | material común | app |
| 28 | PINENE | 80-56-8 | inference |
| 28 | Beta-Carophyllene | 87-44-5 | app |
| 28 | Pinene | 80-56-8 | inference |
| 28 | Pinene | 80-56-8 | inference |
| 28 | Pinene | 80-56-8 | inference |
| 28 | OXACYCLOHEXADECEN-2-ONE | 111879-80-2 | app and inference |
| 40 | Iso gamma (OTNE isomer) | 54464-57-2 | inference |
| 31 | Camphor | 76-22-2 | app |
| 31 | 1,8-Cineol | 470-82-6 | app |

**Lo que cambia** (auditoría de una gota en 2 g, `v3/scripts/auditoria-ifra.test.ts`): cierran Wormwood Oil, Auranone, Orris Givco, la mirra, Ambrarome y Timbersilk (de «desconocido» a resuelto). La artemisa sigue abierta: Lyratol y a-Thujene no tienen CAS en ninguna fuente de aquí.

**Lo que no toca:** el «Sin identificar» de tus isolados naturales (tanda 8: cumarina, eucaliptol, geraniol y eugenol; V3-29), que solo cierra un documento del producto; y el pachulí y el gálbano, que son comunes y van aparte.
