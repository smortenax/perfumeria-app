# Abreviaturas · planteamiento de un sistema nuevo

*Abierto el 2026-12-18 (seguimiento de datasets, §3.1). **Sistema decidido (V3-132); falta el generador y la tanda**: nada de aquí cambia datos todavía. Lo que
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

1. **Los 609 comunes** de la app: los 379 que faltan y las 230 que hay (las que ya cumplen se quedan), y las fichas de la
   hoja maestra que están por dar de alta.
2. **El generador**, un script determinista que aplica R1-R9 a cualquier material y explica cada código; lo usa el
   control de altas (tarea F), para que lo que llegue venga ya con su abreviatura.
3. **El glosario** (4 348 materiales) y la hoja maestra, con el mismo generador, cuando toque.

## 6. Decisiones (el usuario, 2026-12-18, de una en una en el hilo; V3-132)

- [x] **D1. La abreviatura sale del nombre de uso** (R1), no del constituyente. El usuario: «Del nombre de uso (Recomendado)».
- [x] **D2. Se repasan todas:** las 609 comunes, las fichas que aún no están dadas de alta (la hoja maestra) y todo el
      glosario de la app. El usuario: «se tienen que repasar todas, las de los materiales que hay, las de las fichas de
      materiales que aún no están dadas de alta, pero que están por venir … la de todos los materiales que hay en el
      glosario de la app». Las que ya cumplen la regla se conservan.
- [x] **D3. Los modificadores, con punto medio:** `E·LNL`, `LNL·Ac`. El usuario: «Punto medio: E·LNL (Recomendado)».
- [x] **D4. Líneas solo de linajes claros** (química o comercial); lo que solo huele parecido lleva su raíz propia. El
      usuario: «Solo linajes claros (Recomendado)».
- [x] **D5. Naturales: planta (nombre común) + tipo + parte** si hay varias: `LAV·O`, `PIM·Oh`. El usuario: «Planta + tipo
      + parte (Recomendado)».
- [x] **D6. Solo se respetan las siglas asentadas del sector** (IBQ, DPG, DEP, IPM, TEC, MNA…); tus códigos de la v1
      pasan por la regla como los demás. El usuario: «Solo siglas asentadas (Recomendado)».

### Segunda vuelta (el usuario, 2026-12-18, al revisar las moléculas)

- [x] **D7. Familias químicas con raíz propia, con punto:** mercaptanos **MTN** (Furfuryl mercaptan `F·MTN`, Phenylethyl
      mercaptan `P·MTN`; el de buchu, cuando llegue, `B·MTN`), nitrilos **NTR** (`C·NTR` comino, `CIN·NTR` Cinnamalva),
      lactonas **LCT** (`J·LCT`, `W·LCT`), pirazinas **PYZ** (`A·PYZ`, `M·PYZ`). El usuario: «MTN, NTR, LCT con punto
      (Recomendado)». Las lactonas con nombre propio (C14, C18, δDEC, γVAL) se quedan.
- [x] **D8. La terminación, en dos minúsculas**, en las moléculas que van por su raíz: **ol** (Javanol `JAVol`, Linalool
      `LINol`, Benzyl alcohol `BENol`), **on** (Calone `CALon`, Muscone `MUSon`, Muscenone `MSNon`), **id** (-ide y
      -olide: Habanolide `HABid`, Tonalide `TONid`) y **ox** para los óxidos (Rose oxide `ROSox`; en el glosario, linalool
      oxide sería `LINox`). Ni derivados ni ésteres ni siglas. El usuario propuso una letra (JAVl, CAL1); se queda en dos
      minúsculas porque l, 1 e I se confunden en pantalla. Al proponérselo: «Sí, y ojo también a los óxidos».
- [x] **D9. Lo sintético que imita un natural: la raíz del natural + ·SY.** Castoreum `CST·A` y Synthetic castoreum
      `CST·SY`; Civet `CIV·A` y Civette Synthetic `CIV·SY`. El usuario: «CST me gusta para Castorio».
- [x] **Raíces vetadas** porque se leen raro: CAS, CTM, CUM. El usuario: «Cash suena raro de narices». Cashmeran pasa a
      **CSH** («es como Kashmir»).
- [x] **Los sándalos por nombre, SD + letra:** Sandalore `SDR`, Sandela `SDE`, Sandalmysore Core `SDM`; el sándalo
      natural, `SAN·O` y `SAN·T`.

### Los naturales (el usuario, 2026-12-18)

- [x] **N1. Otra especie con el mismo nombre de planta: la raíz + la especie en minúscula.** Mentha spicata `MEN·O`,
      arvensis `MENa·O`, pulegium `MENp·O`, la menta bergamota `MENc·O`; eucaliptos `EUC·O` (globulus), `EUCc·O`, `EUCd·O`,
      `EUCr·O`, `EUCs·O`, `EUCst·O`. El usuario: «Raíz + letra de especie (Recomendado)». **Las de nombre común asentado, a
      mano:** menta piperita `PPM·O` (el usuario: «ppm para peppermint me gusta también»).
- [x] **N3. Venir diluido no es identidad:** lo diluido lleva la abreviatura de lo que es, sin marca de dilución, y sin
      letra de tipo si la ficha no dice qué es (Acacia dealbata `ACC`). El usuario: «lo que hay que nombrar es la identidad
      … podrías comprar esa materia sin ser diluida … y estaría bien que tuvieran el mismo nombre». Si un diluido es el mismo
      material que otro común, se marca: debería ser un frasco de ese (V3-112), no un material aparte.
- [x] **N2. Las variantes, en minúscula tras el tipo, con su inicial en español:** resina de pino envejecida `PNSh·Te`,
      petrificada `PNSh·Tp`, preambarada `PNSh·Ta`, prefosilizada `PNSh·Tf`; algarrobo fresco `CER·Tf`, seco `CER·Ts`,
      tostado `CER·Tt`; pimienta verde `PIPn·Ov`, blanca `PIPn·Ob`; sin furocumarinas `BER·Ofcf`, `LMM·Ofcf`. Lo normal va
      sin variante (la bergamota de cáscara `BER·O`); los ylang siguen con su número de destilación. El usuario: «Sí, en
      minúscula».

### Los 42 marcados (el usuario, 2026-12-18)

- [x] **Los cedros, todos en CED**, también los «cedarwood» que botánicamente son enebros: deodara `CED·O`/`CED·T`, Atlas
      `CEDa·O`, libani `CEDl·O`, Virginia `CEDv·O`/`CEDv·T`, Texas `CEDm·O`, China `CEDf·O`; cedrol `CEDol`, acetato de cedrilo
      `CED·Ac`. El usuario: «Todo en CED (Recomendado)».
- [x] **El benjuí en BNZ:** Siam `BNZ·R`, Sumatra `BNZs·T` y `BNZs` (el diluido); storax `STX·R`. El usuario: «Benjuí en BNZ».
- [x] **Hidroxicitronelal `H·CIT`**, el que se usa; hidroxicitronelol `H·CITol`. El usuario: «H·CIT el aldehído».
- [x] **El resto sale bien por las reglas** y se queda como está: raíces alternativas cuando la habitual ya estaba cogida
      (`AMTid`, `AMLol`, `NRLol`, `HXLol`, `TRN`, `CDR`…), ésteres de alcoholes que no están en lo común (`GPN·Ac`,
      `TRC·iBu`, `OXY·Fo`) y derivados cuyo padre llegará con el glosario (`E·MAL`, `I·LON`, `N·LML`, `M·PAM`).
- [ ] **Los 6 diluidos** (Acacia dealbata, Amber, Cynara, Lonicera caprifolium, Sideritis, Styrax benzoin): mirar si alguno
      es el mismo material que otro común y debería ser un frasco suyo (V3-112). Es una pregunta de datos, no de
      abreviaturas; la abreviatura ya es la de su identidad.

### El glosario (el usuario, 2026-12-18)

El mismo generador, con `--glosario`, después de lo común, que no cede nada. Una fila del glosario con el CAS de una
molécula común (o de un natural común, si ese CAS es solo suyo), o con su mismo nombre, toma su código; una sola fila por
común, porque el catálogo exige códigos únicos. El resto, por las reglas, con el nombre comercial si lo tiene (D1).

- [x] **G1. Formas nuevas de los naturales:** terpenos **Tp** (`LEM·Tp`), oleorresina **OR**, destilado **D**, goma o
      resina en bruto **G**. El usuario: «Tp, OR, D, G (Recomendado)».
- [x] **G2. Lo que se le hace a un aceite, en minúscula tras el tipo:** rectificado `r` (`LAV·Or`), desterpenado `dt`
      (`LEM·Odt`), concentrado `5x`/`10x`, destilado `ds`, prensado `pr`, lavado `lv`, bajo en `b` + lo que baja
      (`PAT·Obfe`, `LAV·Obc`), acetilado `ac`, oxidado `ox`, epoxidado `ep`. El usuario: «Sí, así (Recomendado)».
- [x] **G3. Variedad u origen en minúscula tras la raíz; la parte tras el tipo:** naranja amarga `ORAb`, cedro de Atlas
      `CEDa·O`, de China `CEDc·O`, del Himalaya `CEDh·O`; flor `ORAb·Afl`, hoja `ORA·Ah`. El usuario: «Como N1 y D5».
- **Resultado:** 4347 del glosario, ninguna repetida; 247 vienen de lo común. Unas 300 llevan número porque chocan
  (sinónimos del FIG, isómeros de posición, nombres químicos raros).
- **Cómo entra:** lo aprobado va a `datos/glosario/origen/abreviaturas-v3.csv`, que `scripts/generar_glosario.py` aplica
  sobre los códigos v1 (`codigo_origen` = `sistema-v3`). El glosario no está en `v3/datos/` y la v3 no lo lee: no publica.
  En el catálogo de la v1, los disolventes pasan a `DPGd`, `EtOHd`, `IPMd`, `TECd`, `TRId` (como ya eran `DEPd`, `BBd`).

## 7. Después de decidir

1. [x] Script `migracion-v3/abreviaturas/abreviaturas.py` (2026-12-18, PR #158): propone para los 609 con el motivo de cada
   código y marca las dudas (131). Salida: `propuesta-comunes.csv` e `informe.md`, por bloques (moléculas, bases, naturales).
   **Sigue:** la revisas por bloques; lo que corrijas entra en `MANUAL` o `RAIZ_FIJA` del script, no a mano en el CSV.
2. [x] Tanda 92 con lo aprobado (2026-12-18, el usuario: «Apruebo la tanda 92»): 608 cambios en los 609 comunes; `aprobar.ts`; se publica al fusionar la PR #158.
3. [x] El glosario (2026-12-18, G1-G3). **Sigue:** el control de altas (tarea F) y la hoja maestra, que hoy solo toma la
   abreviatura de la app: puede tomar la del glosario por CAS para lo que aún no está dado de alta.
