# Tanda 105 · Composiciones aproximadas, primera de dos

*Generada por `migracion-v3/tanda-105-gcms-aproximados-1.ts` sobre lo común de `801d99e`. Reescribe `material_components.csv`: añade 162 filas y quita 21. Común: se aprueba sin `--cuenta`. Sin aprobar.*

**Por qué:** el usuario, 2026-12-25, en la tarjeta «¿Qué composiciones aproximadas cargo en los materiales?»: «A: en dos tandas». Antes, 2026-12-19: «tener un GSMC aproximado de los materiales que voy a usar va a ser mejor que no tener nada en absoluto».

**Qué:** cinco materiales con lo que declara la casa de tu propio producto, y cinco con análisis publicados de la misma planta y proceso (cada fuente dice «APPROXIMATE»); en el gálbano solo se quitan filas repetidas. Autoridad `literature`: en IFRA salen **acotados, nunca dentro**. Tus versiones lo heredan y tus datos mandan. El script calcula cada cifra desde las tablas crudas de SHRPA (PR #187).

**Qué entra:** todo lo que llega al 1 % en algún análisis, y todo alérgeno de la UE o sustancia de IFRA con su CAS, por pequeña que sea. Quedan fuera 545 constituyentes menores; están en las tablas de SHRPA.

**Qué cambia en IFRA** (`v3/scripts/auditoria-ifra.test.ts`, una gota de 30 mg en 2 g, antes y después): ningún material pasa a estar por encima de un límite. El bálsamo de tolú y el absoluto de pimienta negra dejan de salir sin datos. El citral del jengibre sube del 11 al 28 % de su techo. **Ojo con el ajenjo:** la app sigue contando la tuyona del anexo de IFRA (45 %), porque el anexo manda sobre la literatura, y el certificado de la casa dice 60 %. Se corrige cuando el ajenjo esté en tu cuenta, con autoridad de producto.

## Lo que se quita

| Material | Constituyente | Decía | Por qué |
|---|---|---|---|
| Myrrh, essential oil | beta-Ocimene (total isomers) | 3,17 % | son del aire sobre la goma, no del aceite |
| Myrrh, essential oil | Curzerene | 0,09 % | son del aire sobre la goma, no del aceite |
| Myrrh, essential oil | alpha-Copaene | 10,02 % | son del aire sobre la goma, no del aceite |
| Myrrh, essential oil | beta-Elemene | 6,19 % | son del aire sobre la goma, no del aceite |
| Myrrh, essential oil | delta-Elemene | 28,79 % | son del aire sobre la goma, no del aceite |
| Myrrh, essential oil | Lindestrene | 3,5 % | son del aire sobre la goma, no del aceite |
| Myrrh, essential oil | alpha-Bergamotene | 4,9 % | son del aire sobre la goma, no del aceite |
| Myrrh, essential oil | beta-Caryophyllene | 0,08 % | son del aire sobre la goma, no del aceite |
| Myrrh, essential oil | Myrcene | 0,45 % | son del aire sobre la goma, no del aceite |
| Myrrh, essential oil | Limonene | 0,42 % | son del aire sobre la goma, no del aceite |
| Myrrh, essential oil | Furanodien-6-one | 0,4 % | son del aire sobre la goma, no del aceite |
| Opopanax, essential oil | beta-Bisabolene | 5 % | son porcentajes de la fracción de hidrocarburos, no del aceite |
| Opopanax, essential oil | alpha-Copaene | 5 % | son porcentajes de la fracción de hidrocarburos, no del aceite |
| Opopanax, essential oil | alpha-Santalene | 10 % | son porcentajes de la fracción de hidrocarburos, no del aceite |
| Opopanax, essential oil | delta-Cadinene | 5 % | son porcentajes de la fracción de hidrocarburos, no del aceite |
| Opopanax, essential oil | beta-Elemene | 5 % | son porcentajes de la fracción de hidrocarburos, no del aceite |
| Opopanax, essential oil | alpha-Bergamotene (total isomers) | 15 % | son porcentajes de la fracción de hidrocarburos, no del aceite |
| Galbanum, essential oil | Limonene | 0,75 a 4,5 % | repiten lo que ya declara el documento del aceite (pineno 74 %, limoneno 10 %, geraniol 0,002 %) |
| Galbanum, essential oil | Geraniol | 1,6 % | repiten lo que ya declara el documento del aceite (pineno 74 %, limoneno 10 %, geraniol 0,002 %) |
| Galbanum, essential oil | beta-Pinene | 45,09 a 59,9 % | repiten lo que ya declara el documento del aceite (pineno 74 %, limoneno 10 %, geraniol 0,002 %) |
| Galbanum, essential oil | alpha-Pinene | 2,6 a 15 % | repiten lo que ya declara el documento del aceite (pineno 74 %, limoneno 10 %, geraniol 0,002 %) |

## Lo que se añade

### Tolu balsam, resinoid

**Del papel de tu producto.** Añade 16; suma al menos el 65,8 %. De `CMP-tolu-resinoide-certificado` y `CMP-tolu-resinoide-sds`.

| Constituyente | CAS | % |
|---|---|---|
| Cinnamic acid | 621-82-9 | 50 a 60 % |
| Benzoic acid | 65-85-0 | 7,5 a 10 % |
| Benzyl benzoate | 120-51-4 | 3,5964 % |
| Benzyl cinnamate | 103-41-3 | 3,5028 % |
| Vanillin | 121-33-5 | 0,9787 % |
| Cinnamal | 104-55-2 | 0,0869 % |
| Benzyl alcohol | 100-51-6 | 0,0634 % |
| Cinnamyl alcohol | 104-54-1 | 0,0452 % |
| Benzaldehyde | 100-52-7 | 0,0342 % |
| Isoeugenol | 97-54-1 | 0,01 % |
| Eugenol | 97-53-0 | 0,0091 % |
| p-Cresol | 106-44-5 | 0,009 % |
| Farnesol | 4602-84-0 | 0,0041 % |
| Coumarin | 91-64-5 | 0,0035 % |
| Benzyl salicylate | 118-58-1 | 0,0013 % |
| Methyleugenol | 93-15-2 | 0,0004 % |

### Black pepper, absolute

**Del papel de tu producto.** Añade 11; suma al menos el 44,8 %. De `CMP-pimienta-negra-absoluto-alergenos` y `CMP-pimienta-negra-absoluto-sds`.

| Constituyente | CAS | % |
|---|---|---|
| Piperine | 94-62-2 | 40 a 50 % |
| beta-Caryophyllene | 87-44-5 | 3,0471 % |
| Ethanol | 64-17-5 | 1 a 2,5 % |
| Pinene |  | 0,3334 % |
| Limonene | 5989-27-5 | 0,3206 % |
| Linalool | 78-70-6 | 0,0492 % |
| Terpineol |  | 0,0129 % |
| alpha-Terpinene | 99-86-5 | 0,0091 % |
| Terpinolene | 586-62-9 | 0,0072 % |
| Eugenol | 97-53-0 | 0,0045 % |
| Benzaldehyde | 100-52-7 | 0,0001 % |

### Wormwood, essential oil

**Del papel de tu producto.** Añade 15; suma al menos el 92,4 %. De `CMP-ajenjo-certificado`.

| Constituyente | CAS | % |
|---|---|---|
| Thujone | 546-80-5 | 60 % |
| beta-Caryophyllene | 87-44-5 | 10 % |
| Myrcene | 123-35-3 | 10 % |
| Linalool | 78-70-6 | 4 % |
| alpha-Pinene | 80-56-8 | 2,5 % |
| Limonene | 5989-27-5 | 2 % |
| gamma-Terpinene | 99-85-4 | 1 % |
| p-Cymene | 99-87-6 | 1 % |
| Citral | 5392-40-5 | 0,6 % |
| Citronellol | 106-22-9 | 0,4 % |
| Estragole | 140-67-0 | 0,3 % |
| Geraniol | 106-24-1 | 0,2 % |
| alpha-Terpinene | 99-86-5 | 0,15 % |
| Terpinolene | 586-62-9 | 0,15 % |
| Eugenol | 97-53-0 | 0,1 % |

### Ginger root, essential oil

**Del papel de tu producto.** Añade 23; suma al menos el 56,1 %. De `CMP-jengibre-fresco-certificado` y `CMP-jengibre-fresco-sds`.

| Constituyente | CAS | % |
|---|---|---|
| 1,8-Cineole | 470-82-6 | 10 a 20 % |
| beta-Phellandrene | 555-10-2 | 10 a 20 % |
| Camphene | 79-92-5 | 10 a 20 % |
| Citral | 5392-40-5 | 11 % |
| alpha-Pinene | 80-56-8 | 2,5 a 10 % |
| Limonene | 5989-27-5 | 2,5 a 10 % |
| Nerolidol | 7212-44-4 | 2,5 a 10 % |
| beta-Pinene | 127-91-3 | 1 a 2,5 % |
| Geranyl acetate | 105-87-3 | 1 a 2,5 % |
| Terpinolene | 586-62-9 | 1 a 2,5 % |
| Citronellol | 106-22-9 | 1,1 % |
| Farnesol | 4602-84-0 | 1,1 % |
| Geraniol | 106-24-1 | 1,1 % |
| 2-Undecanone | 112-12-9 | 0,25 a 1 % |
| alpha-Terpinene | 99-86-5 | 0,25 a 1 % |
| Linalool | 78-70-6 | 0,1 a 1 % |
| Cedrene | 11028-42-5 | 0,3 % |
| 3,7-Dimethyl-3,6-octadienal | 55722-59-3 | 0,2 % |
| Citronellal | 106-23-0 | 0,08 % |
| Citronellyl acetate | 150-84-5 | 0,05 % |
| Isoeugenol | 97-54-1 | 0,02 % |
| Toluene | 108-88-3 | 0,01 % |
| Eugenol | 97-53-0 | 0,006 % |

### Auranone

**Del papel de tu producto.** Añade 7; suma al menos el 90,7 %. De `CMP-auranone-sds`.

| Constituyente | CAS | % |
|---|---|---|
| Romandolide | 236391-76-7 | 70 a 80 % |
| Oxacyclohexadecen-2-one |  | 7,5 a 10 % |
| Muscenone | 82356-51-2 | 5 a 7,5 % |
| 2-Ethyl-4-(2,2,3-trimethyl-3-cyclopenten-1-yl)-2-buten-1-ol, (2E)- | 106185-75-5 | 1 a 2,5 % |
| Helvetolide | 141773-73-1 | 1 a 2,5 % |
| Dodecahydro-3a,6,6,9a-tetramethylnaphtho[2,1-b]furan |  | 0,5 a 1 % |
| Piperonal | 120-57-0 | 0,5 a 1 % |

### Rockrose labdanum

**Aproximada** (otros lotes de la misma planta y proceso). Añade 9; suma al menos el 68,5 %. De `CMP-laudano-eden-coa`.

| Constituyente | CAS | % |
|---|---|---|
| Labd-8-en-15-oic acid |  | 43,25 a 45,1 % |
| 3-Phenylpropionic acid | 501-52-0 | 6,77 a 15,88 % |
| Labd-7-en-15-oic acid |  | 5,99 a 12,37 % |
| Ethyl labd-8-en-15-oate |  | 3,08 a 6,87 % |
| Eicosanoic acid (arachidic acid) |  | 4,99 a 6,53 % |
| Labd-8-en-15-ol |  | 1,38 a 4,91 % |
| Ethyl 3-phenylpropionate | 2021-28-5 | 1,94 a 4,31 % |
| Ethyl eicosanoate |  | 0 a 2,38 % |
| Ethyl labd-7-en-15-oate |  | 1,1 a 1,66 % |

### Frankincense (Boswellia sacra), essential oil

**Aproximada** (otros lotes de la misma planta y proceso). Añade 26; suma al menos el 65 %. De `CMP-olibano-sacra-eden-coa` y `CMP-olibano-sacra-hayashi-1998`.

| Constituyente | CAS | % |
|---|---|---|
| alpha-Pinene | 80-56-8 | 56,6 a 76,28 % |
| Limonene | 138-86-3 | 1 a 7,24 % |
| Verbenone | 80-57-9 | 0,21 a 4,5 % |
| delta-3-Carene | 13466-78-9 | 1,7 a 4,03 % |
| beta-Selinene | 17066-67-0 | 0,25 a 3,7 % |
| Pinocarveol | 5947-36-4 | 0,44 a 3,5 % |
| Verbenol, (S)-cis- | 1845-30-3 | 0 a 2,5 % |
| Camphene | 79-92-5 | 1,56 a 2,17 % |
| Sabinene | 3387-41-5 | 0,5 a 1,78 % |
| beta-Pinene | 127-91-3 | 1 a 1,67 % |
| p-Cymene | 99-87-6 | 0,73 a 1,5 % |
| trans-Verbenol |  | 0 a 1,35 % |
| p-Mentha-1,3-dien-8-ol | 82538-84-9 | 0 a 1,2 % |
| Myrcene | 123-35-3 | 0,1 a 1,14 % |
| beta-Elemene | 515-13-9 | 0,32 a 1 % |
| alpha-Terpineol | 98-55-5 | 0,3 a 0,45 % |
| beta-Caryophyllene | 87-44-5 | 0,1 a 0,34 % |
| Carvone | 99-49-0 | 0,05 a 0,2 % |
| Terpinolene | 586-62-9 | 0,09 a 0,13 % |
| 4-Isopropylbenzyl alcohol | 536-60-7 | 0 a 0,1 % |
| beta-Thujone | 471-15-8 | 0 a 0,1 % |
| Camphor | 76-22-2 | 0,01 a 0,1 % |
| Linalool | 78-70-6 | 0 a 0,1 % |
| alpha-Terpinene | 99-86-5 | 0 a 0,07 % |
| alpha-Thujone | 546-80-5 | 0 a 0,02 % |
| Cuminaldehyde | 122-03-2 | 0 a 0,02 % |

### Myrrh, essential oil

**Aproximada** (otros lotes de la misma planta y proceso). Añade 13; suma al menos el 57,8 %. De `CMP-mirra-eden-coa`.

| Constituyente | CAS | % |
|---|---|---|
| Furanoeudesma-1,3-diene |  | 22,82 a 43,71 % |
| Curzerene | 17910-09-7 | 23,04 a 34,27 % |
| Lindestrene | 2221-88-7 | 6,57 a 11,14 % |
| beta-Elemene | 515-13-9 | 3,17 a 6,18 % |
| 8-Methoxy-3,6,10-trimethyl-4,7,8,11-tetrahydrocyclodeca[b]furan |  | 0 a 3,82 % |
| Germacrene B | 15423-57-1 | 0,84 a 1,74 % |
| gamma-Elemene |  | 0 a 1,72 % |
| 2-Methoxyfuranodiene |  | 0 a 1,71 % |
| alpha-Selinene | 473-13-2 | 0,39 a 1,26 % |
| Germacrene D | 23986-74-5 | 0,7 a 1,11 % |
| beta-Caryophyllene | 87-44-5 | 0,26 a 0,36 % |
| alpha-Pinene | 80-56-8 | 0 a 0,04 % |
| Limonene | 138-86-3 | 0,01 a 0,03 % |

### Opopanax, essential oil

**Aproximada** (otros lotes de la misma planta y proceso). Añade 14; suma al menos el 76,8 %. De `CMP-opoponax-eden-coa`.

| Constituyente | CAS | % |
|---|---|---|
| alpha-Santalene (with cis-alpha-bergamotene) | 512-61-8 | 21,85 a 21,86 % |
| beta-Bisabolene | 495-61-4 | 19,96 a 20,88 % |
| trans-beta-Ocimene | 3779-61-1 | 18,98 a 20,26 % |
| trans-alpha-Bergamotene | 13474-59-4 | 5,92 a 6,01 % |
| alpha-Photosantalol A |  | 3,5 a 3,52 % |
| alpha-Bisabolol (isomers) | 515-69-5 | 2,63 a 2,88 % |
| cis-alpha-Bisabolene |  | 1,02 a 2,37 % |
| Bisabolol isomer |  | 0 a 1,65 % |
| alpha-Santalal |  | 1,42 a 1,64 % |
| Germacrene D | 23986-74-5 | 1,02 a 1,08 % |
| Anise alcohol | 105-13-5 | 0,1 a 0,16 % |
| alpha-Pinene | 80-56-8 | 0,08 a 0,1 % |
| beta-Caryophyllene | 87-44-5 | 0,08 a 0,09 % |
| Longifolene | 475-20-7 | 0,05 a 0,06 % |

### Cypriol / Nagarmotha EO

**Aproximada** (otros lotes de la misma planta y proceso). Añade 28; suma al menos el 31,4 %. De `CMP-cypriol-eden-coa-29` y `CMP-cypriol-garg-1989`.

| Constituyente | CAS | % |
|---|---|---|
| Cyperene | 2387-78-2 | 15,75 a 26,32 % |
| Cyperotundone | 3466-15-7 | 10,21 a 16,5 % |
| (5S,8R,8aR)-1,2,5,6,7,8-Hexahydro-3,8,9,9-tetramethyl-4H-5,8a-methanoazulen-4-one | 5986-54-9 | 0 a 7,6 % |
| Rotundene | 65128-08-7 | 4,75 a 6,27 % |
| 3,8-Dimethyl-5-prop-1-en-2-yl-3,4,5,6,7,8-hexahydro-2H-azulen-1-one, (3S,5R,8S)- | 18374-76-0 | 0 a 5,1 % |
| alpha-Cyperone |  | 0 a 3,84 % |
| Isolongifolen-9-one |  | 0 a 3,25 % |
| Cadalene | 483-78-3 | 0 a 3,2 % |
| Corymbolone | 97094-19-4 | 0 a 3,15 % |
| beta-Selinene | 17066-67-0 | 0,71 a 3 % |
| alpha-Copaene | 3856-25-5 | 0 a 2,61 % |
| Caryophyllene oxide | 1139-30-6 | 0 a 2,6 % |
| 11-Hydroxy-10-methyl-7-propan-2-yl-2-oxatricyclo[6.3.1.04,12]dodeca-1(12),3-dien-5-one | 5956-13-8 | 0 a 2,5 % |
| Isopatchoul-3-ene | 3724-42-3 | 0 a 2,34 % |
| Patchouli alcohol | 5986-55-0 | 0 a 2,2 % |
| Iso-patchouli-3,5-diene |  | 0 a 2 % |
| 3,4,5-Trimethoxybenzaldehyde | 86-81-7 | 0 a 1,86 % |
| Rotundenol | 65128-09-8 | 0 a 1,86 % |
| Cyperene epoxide |  | 0 a 1,79 % |
| Myrtenol | 515-00-4 | 0 a 1,5 % |
| alpha-Cubebene | 17699-14-8 | 0 a 1,37 % |
| delta-Cadinene | 483-76-1 | 0 a 1,29 % |
| Cyperen-8-one |  | 0 a 1,27 % |
| Longiverbenone |  | 0 a 1,27 % |
| gamma-Gurjunene |  | 0 a 1,07 % |
| beta-Pinene | 127-91-3 | 0 a 1,06 % |
| Pinocarveol, trans-(-)- | 547-61-5 | 0 a 1 % |
| alpha-Terpineol | 98-55-5 | 0 a 0,08 % |

## Lo que no se añade

| Material | Constituyente | Por qué: lo que ya cuenta |
|---|---|---|
| Tolu balsam, resinoid | Isoeugenol, E 0-0.1 % | ya cuenta como «Isoeugenol» |
| Tolu balsam, resinoid | Cinnamaldehyde 0-0.1 % | ya cuenta como «Cinnamal» |
| Black pepper, absolute | beta-Pinene 0.1-0.5 % | ya cuenta como «Pinene» |
| Black pepper, absolute | alpha-Pinene 0.1-0.5 % | ya cuenta como «Pinene» |
| Ginger root, essential oil | alpha-Cedrene 0.25-1 % | ya cuenta como «Cedrene» |
| Auranone | Oxacyclohexadecan-2-one (Exaltolide) 2,5 a 5 % | 4,838 %, de laboratory |
| Auranone | 1-(2,6,6-Trimethyl-1-cyclohexen-1-yl)-1-penten-3-one, (1E)- (methyl beta-ionone) 0.1-0.5 % | ya cuenta como «Methyl ionone, mixed isomers» |
| Rockrose labdanum | AROMATIC COMPOUND (13) 1,11 % | no se añade: el certificado no da el nombre completo de la sustancia |
| Rockrose labdanum | AROMATIC COMPOUND 328/285 1,43 % | no se añade: el certificado no da el nombre completo de la sustancia |
| Rockrose labdanum | AROMATIC COMPOUND Mw=424 2,28 % | no se añade: el certificado no da el nombre completo de la sustancia |
| Myrrh, essential oil | ACETYL-8,12-EPOXYGERMACRA-1,4-7-11- 2,1 % | no se añade: el certificado no da el nombre completo de la sustancia |
| Opopanax, essential oil | Limonene 0,05 a 0,08 % | 0,05 %, de Fraterworks |
| Opopanax, essential oil | Benzyl benzoate 0,08 a 0,09 % | 0,06 %, de Fraterworks |
| Cypriol / Nagarmotha EO | alpha-Pinene 0 a 0,59 % | 1 a 2,5 %, de Hekserij |
| Cypriol / Nagarmotha EO | Limonene 0 a 0,1 % | 1 a 2,5 %, de Hekserij |
| Cypriol / Nagarmotha EO | beta-Caryophyllene 0 a 0,42 % | 0,1 a 1 %, de Hekserij |
