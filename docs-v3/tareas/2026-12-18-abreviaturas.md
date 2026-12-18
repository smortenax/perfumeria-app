# Abreviaturas · planteamiento de un sistema nuevo

*Abierto el 2026-12-18 (seguimiento de datasets, §3.1). **Borrador para decidir**: nada de aquí cambia datos. Lo que
dice «propuesta» es de la sesión; lo que se decida entra en `decisiones-v3.md` y se marca aquí.*

## 1. Por qué

El usuario, 2026-12-18, al pedir las 379 abreviaturas que faltan: «no sé si el sistema en el que se daban las
abreviaturas … está up to date»; «creo que las abreviaturas de hecho se hacían por el constituyente, no por el
material … eso es de cuando antes planteábamos el CAS como más importante»; «si la de vainillina es de una manera, la
etilvainillina tiene que ser parecida a la de vainillina con una E delante»; «a veces la abreviatura te haga dudar …
pensar que es un material que no es»; «si hay uno que tiene un nombre absurdísimo, porque es una molécula aislada
rarísima, pues entonces esa sí que se le pone el que salga»; «buscar una manera inteligente de ir nombrándolas que
realmente tenga cierta intuición detrás», también para los materiales del glosario y los que estén por venir.

La abreviatura es lo que se ve en el historial del banco y en la ficha (P37, P39), en el color de su familia.

## 2. Cómo se hacían

- **Las del usuario (v1)** son una «iteración no final» hecha sobre el índice del FIG
  (`datos/glosario/origen/fig-materiales-codigos.csv`, 3 119 filas): **una por CAS**, sacada casi siempre del **nombre
  químico** del constituyente. Llegaron a la v3 por CAS (tanda 7 y, el 2026-12-18, la 91).
- **Las generadas** (`scripts/generar_glosario.py`, `make_code`): letra griega del isómero + iniciales del nombre + letra
  del tipo de natural (P40: O esencia, A absoluto, T tintura, R resinoide, C concreto, E extracto, L oleorresina,
  P terpenos, D destilado). Si choca, la siguiente variante, hasta números.
- **La sigla comercial manda en el icono** cuando la hay (IBQ, P39).

## 3. Lo que hay hoy (609 comunes, 230 con abreviatura)

- **116 de 230 no empiezan por la letra del nombre** con que conoces el material, porque salen del nombre químico:
  Iso E Super **OT** (octahidro-tetrametil…), Hedione **MD8**, Habanolide **OEN** (oxaciclohexadecenona), Ultravanil
  **EME** (etoxi-metilfenol), Ambermor **NFD** (naftofurano), Trisamber **IFD**, Galaxolide **γHH**, Ambrinol S **OTN**,
  Cashmeran **DPI**, Sandalore **TCMO**, Ethyl linalool **DNO**.
- **4 pares que solo se distinguen por la mayúscula:** Linalool **Li** / Linalyl isobutyrate **LI**; Rockrose labdanum
  **LaA** / Aldehyde C12 lauric **LAA**; Musk decenone **OxO** / Aldambre **OXO**; Matcha Ketone **MN** / mentol **Mn**.
- **Las líneas no se ven:** Linalool Li, Ethyl linalool DNO, Linalyl acetate LIA, Linalyl isobutyrate LI. Citronellol
  dlCi, Citronellyl propionate CPR, Hydroxycitronellol Hyd, Hydroxycitronellal Ho. Cedrol Ce3, Cedryl acetate CA4,
  Methyl cedryl ketone ACC. Vanillin Vn, Ethyl vanillin ETV, Ultravanil EME.
- **Parecidos que confunden:** Muscone **MC2** y Muscenone **Me9** no dicen nada; un sistema ingenuo los dejaría en
  «MSK» y «MSK2».
- **Faltan 379:** 347 naturales, 20 bases y 12 moléculas (las que el glosario no tenía o tenía con más de un código).

## 4. Propuesta de sistema (de la sesión, para decidir)

**R1 · El nombre de uso, no el constituyente.** La abreviatura sale del nombre con que se compra y se conoce el material
(el comercial si lo hay; si no, el común), nunca del IUPAC. Una sigla comercial asentada se usa tal cual: IBQ, DPG,
IPM, TEC, DEP, MNA.

**R2 · Una raíz de 3 letras, en mayúsculas.** La primera letra del nombre y dos que lo distingan al oído (consonantes
fuertes): Linalool **LNL**, Vanillin **VAN**, Citronellol **CIT**, Cedrol **CED**, Ionone **ION**, Hedione **HED**,
Galaxolide **GLX**, Cashmeran **CSH**, Sandalore **SDL**.

**R3 · Los derivados llevan la raíz de su padre con un modificador.** Delante, lo que cambia la molécula: **E** etil,
**M** metil, **H** hidroxi, **D** dihidro, **I** iso, **N** nor. Detrás, el éster: **Ac** acetato, **Pr** propionato,
**Bu** butirato, **iBu** isobutirato, **Sa** salicilato, **Bz** benzoato. Más largo, pero con sentido.

| Material | Hoy | Propuesta |
|---|---|---|
| Linalool | Li | LNL |
| Ethyl linalool | DNO | E·LNL |
| Linalyl acetate | LIA | LNL·Ac |
| Linalyl isobutyrate | LI | LNL·iBu |
| Vanillin | Vn | VAN |
| Ethyl vanillin | ETV | E·VAN |
| Ultravanil | EME | U·VAN (no es la misma molécula; el usuario: «vainilla ultra») |
| Citronellol / Hydroxycitronellal | dlCi / Ho | CIT / H·CTL (aldehído: otra raíz cercana, por decidir) |
| Cedrol / Cedryl acetate / Methyl cedryl ketone | Ce3 / CA4 / ACC | CED / CED·Ac / M·CDK |
| Alpha / Beta ionone, Methyl ionone | αIn / βIo / MIM | αION / βION / M·ION |

**R4 · Las líneas de un mismo linaje comparten raíz.** Solo donde el parentesco es claro (química o comercial), no por
parecido de olor: los ambróxidos (**AX**: Ambermor **AXM**, y si llegan, Ambroxan **AXN**, Ambrox Super **AXS**, Cetalox **AXC**), las
iononas (**ION**), los jasmonatos (**HED**), los almizcles macrocíclicos de una casa… Lo que solo «huele a ámbar»
(Iso E Super, Trisamber, Norlimbanol) lleva su propia raíz: la familia ya la da el color.

**R5 · Isómeros con su letra griega delante**, como hasta ahora: αION, βION, γ…

**R6 · Naturales: la planta en su nombre común + la letra de tipo (P40).** Lavanda esencia **LAV·O**, absoluto **LAV·A**;
labdano resinoide **LAB·R**; vainilla tintura **VAN·T** (la misma raíz que la vainillina es a propósito: es su línea).
Si de una planta hay varias partes, una letra de parte en minúscula: pimienta de Jamaica hoja **PIM·Oh**, fruto
**PIM·Tf**.

**R7 · Nunca dos que se confundan.** Únicas sin distinguir mayúsculas (adiós Li/LI); y si dos nombres se parecen, cada
raíz conserva la letra que los distingue: Muscone **MSK**, Muscenone **MSN** (o **MNNE**, como propuso el usuario).

**R8 · Lo raro, por la regla general.** Una molécula aislada sin nombre intuible: la primera letra y las consonantes
fuertes de su nombre de uso, sin más intento de línea. Nunca un número suelto si se puede evitar.

**R9 · Largo máximo:** 3 letras la raíz; con modificadores, 6 caracteres incluido el separador.

**R10 · Estable.** Una vez dada, no cambia salvo por una tanda. Tus versiones heredan la del común.

## 5. Alcance

1. **Los 609 comunes** de la app: los 379 que faltan y las 230 que hay (las que ya cumplen se quedan).
2. **El generador**, un script determinista que aplica R1-R9 a cualquier material y explica cada código; lo usa el
   control de altas (tarea F), para que lo que llegue venga ya con su abreviatura.
3. **El glosario** (4 348 materiales) y la hoja maestra, con el mismo generador, cuando toque.

## 6. Decisiones, en orden

- [ ] **D1.** ¿La abreviatura sale del nombre de uso (R1) y no del constituyente?
- [ ] **D2.** ¿Se rehacen también las 230 que hay (incluidas tus 97 de la v1 y las 124 de la tanda 91), quedándose las
      que ya cumplen?
- [ ] **D3.** Forma de los modificadores: `E·LNL` (punto medio), `E-LNL` (guion) o `ELNL` (pegado).
- [ ] **D4.** Líneas (R4): ¿solo linajes claros, o también por efecto (todo lo ambarado con una marca común)?
- [ ] **D5.** Naturales (R6): ¿raíz de la planta + tipo (+ parte)?
- [ ] **D6.** ¿Las tuyas que ya funcionan se conservan aunque no sigan la regla? (p. ej., IBQ, DPG.)

## 7. Después de decidir

1. Script `migracion-v3/abreviaturas/abreviaturas.py`: propone para los 609 con el motivo de cada código y marca las
   dudas; la revisas por bloques (moléculas, naturales, bases).
2. Tanda con lo aprobado; `aprobar.ts`; publicar.
3. Llevar el generador al control de altas y al glosario.
