# Tanda 106 · Composiciones aproximadas, segunda de dos

*Generada por `migracion-v3/tanda-106-gcms-aproximados-2.ts` sobre lo común de `63e9779`. Reescribe `material_components.csv`: añade 326 filas, pone CAS a 17 y quita 10. Común: se aprueba sin `--cuenta`. Sin aprobar.*

**Por qué:** el usuario, 2026-12-25, en la tarjeta «¿Qué composiciones aproximadas cargo en los materiales?»: «A: en dos tandas». La primera es la 105.

**Qué:** la composición **aproximada** de trece aceites esenciales y, con datos flojos, del cedro de China. Son análisis publicados y certificados de otros lotes, no de tu frasco. Autoridad `literature`: en IFRA salen **acotados, nunca dentro**. Entra lo que llega al 1 % en algún análisis y todo alérgeno de la UE o sustancia de IFRA; quedan en SHRPA 1315 datos menores.

**Lo que arregla de la 105:** un constituyente con nombre y sin CAS deja todo su material abierto en el panel de IFRA («No data on its constituents»). La 105 dejó 27 así. Ahora 17 llevan su CAS y 10 salen de la app, porque no se encontró su número; siguen en SHRPA.

**La artemisa no entra:** su único análisis francés suma 102,1 % y el artículo no se pudo leer.

## Qué cambia en el panel de IFRA

Comparado material a material con la auditoría (`v3/scripts/auditoria-ifra.test.ts`) antes y después.

- **Vuelven a estar cerrados** los siete tuyos que abrió la 105: cypriol, ládano de España y de Marruecos, mirra, Auranone, olíbano sacra y absoluto de pimienta negra. Sus topes son los de antes de la 105.
- **El ládano** pierde en la app su constituyente principal, el ácido labd-8-en-15-oico (43 a 45 %), porque no se encontró su CAS. Los que salen no figuran con ese nombre en las normas de IFRA; si uno estuviera regulado con otro nombre, no se vería.
- **La lavanda** baja su tope puro del 77 al 33 % por la 7-metoxicumarina (hasta 0,03 % en un análisis).
- **El enebro queda abierto:** un solo análisis de siete, el griego de Koukos 1997, da 0,2 % de alcohol furfurílico, que IFRA prohíbe añadir y cuyo máximo como impureza no está en los datos. Entra por la regla de no callar ninguna sustancia de IFRA.
- Los demás conservan el mismo tope que manda.

## Arreglo de la tanda 105: con CAS

| Material | Constituyente | CAS | Leído en |
|---|---|---|---|
| Auranone | Oxacyclohexadecen-2-one | 34902-57-3 | IFRA |
| Auranone | Dodecahydro-3a,6,6,9a-tetramethylnaphtho[2,1-b]furan | 3738-00-9 | IFRA |
| Opopanax, essential oil | cis-alpha-Bisabolene | 29837-07-8 | NIST |
| Black pepper, absolute | Pinene | 1330-16-1 | NIST |
| Myrrh, essential oil | gamma-Elemene | 29873-99-2 | NIST |
| Cypriol / Nagarmotha EO | alpha-Cyperone | 473-08-5 | NIST |
| Myrrh, essential oil | 8-Methoxy-3,6,10-trimethyl-4,7,8,11-tetrahydrocyclodeca[b]furan | 108376-98-3 | NIST |
| Cypriol / Nagarmotha EO | Longiverbenone | 64180-68-3 | NIST |
| Rockrose labdanum | Eicosanoic acid (arachidic acid) | 506-30-9 | NIST |
| Myrrh, essential oil | Furanoeudesma-1,3-diene | 115526-32-4 | NIST |
| Cypriol / Nagarmotha EO | Cyperene epoxide | 25570-94-9 | NIST |
| Rockrose labdanum | Labd-7-en-15-oic acid | 468-82-6 | NIST |
| Black pepper, absolute | Terpineol | 8006-39-1 | NIST |
| Cypriol / Nagarmotha EO | gamma-Gurjunene | 22567-17-5 | NIST |
| Frankincense (Boswellia sacra), essential oil | trans-Verbenol | 1820-09-3 | NIST |
| Cypriol / Nagarmotha EO | Isolongifolen-9-one | 26839-52-1 | NIST |
| Rockrose labdanum | Ethyl eicosanoate | 18281-05-5 | NIST |

## Arreglo de la tanda 105: salen de la app

| Material | Constituyente | % |
|---|---|---|
| Cypriol / Nagarmotha EO | Iso-patchouli-3,5-diene | 0 a 2 % |
| Opopanax, essential oil | alpha-Photosantalol A | 3,5 a 3,52 % |
| Myrrh, essential oil | 2-Methoxyfuranodiene | 0 a 1,71 % |
| Rockrose labdanum | Labd-8-en-15-oic acid | 43,25 a 45,1 % |
| Rockrose labdanum | Ethyl labd-8-en-15-oate | 3,08 a 6,87 % |
| Rockrose labdanum | Labd-8-en-15-ol | 1,38 a 4,91 % |
| Rockrose labdanum | Ethyl labd-7-en-15-oate | 1,1 a 1,66 % |
| Opopanax, essential oil | alpha-Santalal | 1,42 a 1,64 % |
| Opopanax, essential oil | Bisabolol isomer | 0 a 1,65 % |
| Cypriol / Nagarmotha EO | Cyperen-8-one | 0 a 1,27 % |

## Lo que se añade

### Ceylon cinnamon, bark essential oil

4 análisis. Eden Botanicals certificates (SKU 210 lots 19 and 21), Jirovetz et al. 1998 and Lawrence 2002: bark oils of Sri Lanka.

| Constituyente | CAS | % |
|---|---|---|
| Cinnamaldehyde | 104-55-2 | 64,01 a 69,83 % |
| beta-Caryophyllene | 87-44-5 | 3,6 a 8,2 % |
| Eugenol | 97-53-0 | 4,2 a 6,5 % |
| Limonene | 138-86-3 | 1,43 a 4,9 % |
| Cinnamyl acetate | 21040-45-9 | 0,6 a 4,85 % |
| Linalool | 78-70-6 | 2 a 4 % |
| Myrcene | 123-35-3 | 0 a 1,7 % |
| alpha-Pinene | 80-56-8 | 0,5 a 1,69 % |
| p-Cymene | 99-87-6 | 1 a 1,61 % |
| alpha-Terpinene | 99-86-5 | 0,17 a 1,35 % |
| Benzyl benzoate | 120-51-4 | 0,7 a 1,16 % |
| alpha-Phellandrene | 99-83-2 | 0 a 1,06 % |
| alpha-Terpineol | 98-55-5 | 0,4 a 0,47 % |
| beta-Pinene | 127-91-3 | 0,15 a 0,46 % |
| Cinnamyl alcohol | 104-54-1 | 0,07 a 0,45 % |
| o-Methoxycinnamaldehyde | 1504-74-1 | 0 a 0,37 % |
| Eugenyl acetate | 93-28-7 | 0 a 0,35 % |
| Benzaldehyde | 100-52-7 | 0 a 0,33 % |
| Safrole | 94-59-7 | 0 a 0,2 % |
| Terpinolene | 586-62-9 | 0 a 0,15 % |
| Salicylaldehyde | 90-02-8 | 0 a 0,1 % |
| gamma-Terpineol | 586-81-2 | 0 a 0,06 % |
| Geraniol | 106-24-1 | 0 a 0,03 % |
| Camphor | 76-22-2 | 0 a 0,01 % |
| Toluene | 108-88-3 | 0 a 0,01 % |

### Atlas cedarwood

10 análisis. Eden Botanicals certificates (SKU 175 lots 16 to 19, SKU 176 lots 20, 21, 23, 24 and 26) and Chalchat et al. 1994: Cedrus atlantica, Morocco.

| Constituyente | CAS | % |
|---|---|---|
| beta-Himachalene | 1461-03-6 | 40,86 a 49,73 % |
| alpha-Himachalene | 3853-83-6 | 15,13 a 17,31 % |
| gamma-Himachalene | 53111-25-4 | 9,39 a 10,85 % |
| trans-alpha-Atlantone | 108645-54-1 | 0 a 4,5 % |
| delta-Cadinene | 483-76-1 | 1,09 a 2,22 % |
| alpha-Dehydro-ar-himachalene | 78204-62-3 | 0 a 2,08 % |
| ar-Himachalene | 19419-67-1 | 0 a 1,92 % |
| alpha-Gurjunene | 489-40-7 | 0 a 1,7 % |
| Deodarone | 41943-81-1 | 0 a 1,7 % |
| Allohimachalol | 19435-77-9 | 0 a 1,2 % |
| alpha-Calacorene | 21391-99-1 | 0 a 1,07 % |
| ar-Curcumene | 4176-06-1 | 0 a 1,02 % |
| Longifolene | 475-20-7 | 0 a 0,98 % |
| alpha-Cedrene | 469-61-4 | 0 a 0,89 % |
| beta-Cedrene | 546-28-1 | 0 a 0,48 % |
| beta-Caryophyllene | 87-44-5 | 0 a 0,17 % |
| alpha-Pinene | 80-56-8 | 0 a 0,11 % |
| beta-Pinene | 127-91-3 | 0 a 0,07 % |
| alpha-Terpineol | 98-55-5 | 0 a 0,03 % |
| Limonene | 138-86-3 | 0 a 0,02 % |

### Cilantro

6 análisis. Eden Botanicals certificates (SKU 265 lots 13, 14 and 18), Gil et al. 2002, Baratta et al. 1998 and Giamperi et al. 2002: coriander fruit oils.

| Constituyente | CAS | % |
|---|---|---|
| Linalool | 78-70-6 | 66,3 a 75,05 % |
| alpha-Pinene | 80-56-8 | 5,16 a 8,5 % |
| gamma-Terpinene | 99-85-4 | 4,13 a 7,1 % |
| Camphor | 76-22-2 | 3,8 a 4,75 % |
| Geraniol | 106-24-1 | 0,27 a 3,3 % |
| Geranyl acetate | 105-87-3 | 0,24 a 3,25 % |
| Limonene | 138-86-3 | 1,9 a 2,61 % |
| p-Cymene | 99-87-6 | 1 a 2,2 % |
| Camphene | 79-92-5 | 0,79 a 1,11 % |
| Myrcene | 123-35-3 | 0 a 1 % |
| beta-Pinene | 127-91-3 | 0,44 a 0,6 % |
| Terpinolene | 586-62-9 | 0,35 a 0,6 % |
| alpha-Terpineol | 98-55-5 | 0,18 a 0,45 % |
| alpha-Terpinene | 99-86-5 | 0 a 0,1 % |
| beta-Caryophyllene | 87-44-5 | 0 a 0,1 % |
| Citronellol | 106-22-9 | 0 a 0,1 % |
| Linalyl acetate | 115-95-7 | 0 a 0,08 % |
| Geranial | 141-27-5 | 0 a 0,03 % |
| Citronellal | 106-23-0 | 0 a 0,02 % |
| Neral | 106-26-3 | 0 a 0,02 % |

### Juniper (berries), essential oil

7 análisis. Formacek and Kubeczka 1982, Analytical Methods Committee 1984, Bonaga and Galletti 1985, Schilcher et al. 1993, Menut et al. 1997 and Koukos and Papadopoulou 1997: Juniperus communis, berries.

| Constituyente | CAS | % |
|---|---|---|
| alpha-Pinene | 80-56-8 | 25 a 70,82 % |
| Sabinene | 3387-41-5 | 0,33 a 20 % |
| beta-Pinene | 127-91-3 | 1,9 a 13,67 % |
| Myrcene | 123-35-3 | 2,67 a 13 % |
| beta-Farnesene | 77129-48-7 | 0 a 10,5 % |
| Limonene | 138-86-3 | 2,58 a 10 % |
| Terpinen-4-ol | 562-74-3 | 0,1 a 9,55 % |
| Citronellol | 106-22-9 | 0 a 8 % |
| Camphene | 79-92-5 | 0 a 5 % |
| Terpinolene | 586-62-9 | 0,3 a 5 % |
| beta-Fenchene | 33404-67-0 | 0 a 4,45 % |
| gamma-Terpinene | 99-85-4 | 0 a 3,7 % |
| alpha-Muurolene | 31983-22-9 | 0 a 3,5 % |
| Bornyl acetate | 76-49-3 | 0 a 3 % |
| gamma-Elemene | 30824-67-0 | 0 a 2,9 % |
| alpha-Thujene | 3917-48-4 | 0 a 2,85 % |
| delta-Cadinene | 483-76-1 | 0 a 2,85 % |
| beta-Caryophyllene | 87-44-5 | 0,01 a 2,7 % |
| Germacrene D | 23986-74-5 | 0 a 2,7 % |
| alpha-Cadinene | 24406-05-1 | 0 a 2,5 % |
| alpha-Humulene | 6753-98-6 | 0 a 2,2 % |
| alpha-Terpineol | 98-55-5 | 0,2 a 2,2 % |
| alpha-Terpinene | 99-86-5 | 0 a 2,15 % |
| delta-3-Carene | 13466-78-9 | 0 a 2 % |
| p-Cymene | 99-87-6 | 0,1 a 2 % |
| beta-Elemene | 515-13-9 | 0 a 1,9 % |
| gamma-Muurolene | 30021-74-0 | 0 a 1,6 % |
| Borneol | 507-70-0 | 0 a 1,5 % |
| Eugenol | 97-53-0 | 0 a 1,15 % |
| Cedrol | 77-53-2 | 0 a 1,1 % |
| alpha-Phellandrene | 99-83-2 | 0 a 1 % |
| Geraniol | 106-24-1 | 0 a 0,6 % |
| Linalool | 78-70-6 | 0 a 0,6 % |
| Carvone | 99-49-0 | 0 a 0,25 % |
| Furfuryl alcohol | 98-00-0 | 0 a 0,2 % |
| Geranyl acetate | 105-87-3 | 0 a 0,01 % |

### Lavender

10 análisis. Eden Botanicals certificates (SKU 505, 520 and 525, eight lots), Milhau et al. 1997 and Schmidt 2003: Lavandula angustifolia, France.

| Constituyente | CAS | % |
|---|---|---|
| Linalool | 78-70-6 | 23,03 a 44,35 % |
| Linalyl acetate | 115-95-7 | 31,77 a 42,98 % |
| beta-Caryophyllene | 87-44-5 | 1,82 a 5,23 % |
| 1,8-Cineole | 470-82-6 | 0,13 a 5,2 % |
| Terpinen-4-ol | 562-74-3 | 1,51 a 4,73 % |
| cis-beta-Ocimene | 3338-55-4 | 0,34 a 4,51 % |
| Lavandulyl acetate | 25905-14-0 | 2 a 4,48 % |
| trans-beta-Ocimene | 3779-61-1 | 0,13 a 4,42 % |
| Camphor | 76-22-2 | 0,27 a 3,5 % |
| Lavandulol | 498-16-8 | 0 a 2,85 % |
| trans-beta-Farnesene | 18794-84-8 | 0,62 a 1,99 % |
| Borneol | 507-70-0 | 0,56 a 1,6 % |
| 1-Octen-3-yl acetate | 2442-10-6 | 0 a 1,19 % |
| alpha-Terpineol | 98-55-5 | 0,46 a 1,02 % |
| alpha-Pinene | 80-56-8 | 0,02 a 0,8 % |
| Geranyl acetate | 105-87-3 | 0,3 a 0,64 % |
| Geraniol | 106-24-1 | 0 a 0,51 % |
| Limonene | 138-86-3 | 0 a 0,43 % |
| beta-Pinene | 127-91-3 | 0 a 0,4 % |
| Coumarin | 91-64-5 | 0 a 0,22 % |
| Cuminaldehyde | 122-03-2 | 0 a 0,14 % |
| Terpinolene | 586-62-9 | 0 a 0,1 % |
| alpha-Bisabolol | 515-69-5 | 0 a 0,06 % |
| 4-Isopropylbenzyl alcohol | 536-60-7 | 0 a 0,05 % |
| alpha-Terpinene | 99-86-5 | 0 a 0,04 % |
| Carvone | 99-49-0 | 0 a 0,04 % |
| 7-Methoxycoumarin | 531-59-9 | 0 a 0,03 % |
| Geranial | 141-27-5 | 0 a 0,03 % |
| Toluene | 108-88-3 | 0 a 0,02 % |
| Benzaldehyde | 100-52-7 | 0 a 0,01 % |
| Eugenol | 97-53-0 | 0 a 0,01 % |
| trans-2-Hexenal | 6728-26-3 | 0 a 0,01 % |

### Lemon

11 análisis. Eden Botanicals certificates (SKU 535 lots 28, 30, 31 and 32), Melendreras et al. 1985 and Boelens 1991: Citrus limon peel, the papers from Spain.

| Constituyente | CAS | % |
|---|---|---|
| Limonene | 138-86-3 | 52,46 a 70,9 % |
| beta-Pinene | 127-91-3 | 5,56 a 13,88 % |
| gamma-Terpinene | 99-85-4 | 7,98 a 13,33 % |
| alpha-Terpineol | 98-55-5 | 0,18 a 8,03 % |
| Myrcene | 123-35-3 | 1,41 a 2,38 % |
| p-Cymene | 99-87-6 | 0,18 a 2,33 % |
| Terpinolene | 586-62-9 | 0,33 a 2,23 % |
| Sabinene | 3387-41-5 | 0 a 2,01 % |
| alpha-Pinene | 80-56-8 | 1,4 a 2 % |
| Terpinen-4-ol | 562-74-3 | 0,02 a 1,97 % |
| Geranial | 141-27-5 | 0,66 a 1,57 % |
| Neral | 106-26-3 | 0,32 a 0,81 % |
| alpha-Terpinene | 99-86-5 | 0,01 a 0,68 % |
| Geranyl acetate | 105-87-3 | 0,2 a 0,58 % |
| Linalool | 78-70-6 | 0,1 a 0,56 % |
| beta-Caryophyllene | 87-44-5 | 0,15 a 0,3 % |
| Citronellal | 106-23-0 | 0,01 a 0,13 % |
| Citronellyl acetate | 150-84-5 | 0 a 0,12 % |
| Eugenol | 97-53-0 | 0 a 0,11 % |
| Geraniol | 106-24-1 | 0,01 a 0,09 % |
| alpha-Bisabolol | 515-69-5 | 0 a 0,04 % |
| Citronellol | 106-22-9 | 0,01 a 0,02 % |
| Nootkatone | 4674-50-4 | 0 a 0,02 % |
| Perillaldehyde | 2111-75-3 | 0 a 0,02 % |
| Linalyl acetate | 115-95-7 | 0 a 0,01 % |
| Methyl N-methylanthranilate | 85-91-6 | 0 a 0,01 % |

### Litsea Cubeba

7 análisis. Eden Botanicals certificates (SKU 568 lots 10, 12 and 14), Ma et al. 1988 and Zhu et al.: Litsea cubeba fruit, the papers from China.

| Constituyente | CAS | % |
|---|---|---|
| Geranial | 141-27-5 | 20,47 a 40,5 % |
| Neral | 106-26-3 | 25,5 a 37,8 % |
| Limonene | 138-86-3 | 5,18 a 22,66 % |
| Citronellal | 106-23-0 | 0,17 a 7,6 % |
| 6-Methyl-5-hepten-2-one | 110-93-0 | 0,52 a 7,4 % |
| Linalool | 78-70-6 | 1,22 a 4,88 % |
| alpha-Pinene | 80-56-8 | 0,55 a 3,57 % |
| Camphene | 79-92-5 | 0,02 a 3,5 % |
| beta-Pinene | 127-91-3 | 0 a 3,16 % |
| Pulegone | 15932-80-6 | 0 a 3,01 % |
| 3,7-Dimethyl-3,6-octadienal (isocitral isomers) | 55722-59-3 | 0 a 2,65 % |
| Eudesmane | 27104-12-7 | 0 a 2,33 % |
| alpha-Terpineol | 98-55-5 | 0,22 a 2,3 % |
| Piperitone | 89-81-6 | 0 a 1,7 % |
| Geraniol | 106-24-1 | 0,1 a 1,68 % |
| Sabinene | 3387-41-5 | 0 a 1,67 % |
| alpha-Humulene | 6753-98-6 | 0 a 1,2 % |
| Myrcene | 123-35-3 | 0 a 1,08 % |
| 1,8-Cineole | 470-82-6 | 0 a 1,07 % |
| Camphor | 76-22-2 | 0 a 0,93 % |
| Geranyl acetate | 105-87-3 | 0 a 0,9 % |
| Safrole | 94-59-7 | 0 a 0,9 % |
| Citronellol | 106-22-9 | 0 a 0,54 % |
| beta-Caryophyllene | 87-44-5 | 0 a 0,22 % |
| Pseudoionone | 141-10-6 | 0 a 0,1 % |
| alpha-Terpinene | 99-86-5 | 0 a 0,05 % |
| Methyl salicylate | 119-36-8 | 0 a 0,05 % |
| Terpinolene | 586-62-9 | 0 a 0,05 % |

### Mandarin

9 análisis. Eden Botanicals certificates (SKU 585 lots 26, 29 and 32) and six papers on Italian mandarin peel oil (Boelens 1989, Dugo 1990 and part XXV, Shiota 1991, Mazza 1987, Della Porta).

| Constituyente | CAS | % |
|---|---|---|
| Limonene | 138-86-3 | 66,2 a 76,91 % |
| gamma-Terpinene | 99-85-4 | 13,64 a 19,85 % |
| p-Cymene | 99-87-6 | 0,05 a 4,25 % |
| alpha-Pinene | 80-56-8 | 1,54 a 3,31 % |
| beta-Pinene | 127-91-3 | 1,07 a 2,12 % |
| Myrcene | 123-35-3 | 1,67 a 1,86 % |
| Terpinolene | 586-62-9 | 0,61 a 1,38 % |
| Methyl N-methylanthranilate | 85-91-6 | 0,15 a 0,52 % |
| alpha-Terpinene | 99-86-5 | 0 a 0,45 % |
| alpha-Terpineol | 98-55-5 | 0,1 a 0,17 % |
| Linalool | 78-70-6 | 0,09 a 0,14 % |
| beta-Caryophyllene | 87-44-5 | 0 a 0,1 % |
| Geranial | 141-27-5 | 0 a 0,05 % |
| Perillaldehyde | 2111-75-3 | 0 a 0,05 % |
| Citronellal | 106-23-0 | 0 a 0,03 % |
| Citronellol | 106-22-9 | 0 a 0,03 % |
| Benzaldehyde | 100-52-7 | 0 a 0,02 % |
| Camphor | 76-22-2 | 0 a 0,02 % |
| Carvone | 99-49-0 | 0 a 0,02 % |
| 4-Isopropylbenzyl alcohol | 536-60-7 | 0 a 0,01 % |
| Citronellyl acetate | 150-84-5 | 0 a 0,01 % |
| gamma-Terpineol | 586-81-2 | 0 a 0,01 % |
| Geraniol | 106-24-1 | 0 a 0,01 % |
| Geranyl acetate | 105-87-3 | 0 a 0,01 % |
| Linalyl acetate | 115-95-7 | 0 a 0,01 % |
| m-Tolualdehyde | 620-23-5 | 0 a 0,01 % |
| Neral | 106-26-3 | 0 a 0,01 % |

### Sweet orange

9 análisis. Eden Botanicals certificates (SKU 710 lots 43, 47, 48 and 50), Boelens 1989, Inoma 1989, Dugo 1994 and Koketsu 1983: Citrus sinensis peel.

| Constituyente | CAS | % |
|---|---|---|
| Limonene | 138-86-3 | 91,58 a 95,48 % |
| Myrcene | 123-35-3 | 1,85 a 3,17 % |
| alpha-Pinene | 80-56-8 | 0,51 a 0,92 % |
| Linalool | 78-70-6 | 0,35 a 0,73 % |
| alpha-Terpineol | 98-55-5 | 0,03 a 0,25 % |
| Geranial | 141-27-5 | 0,04 a 0,22 % |
| Neral | 106-26-3 | 0,02 a 0,15 % |
| Terpinolene | 586-62-9 | 0 a 0,15 % |
| Carvone | 99-49-0 | 0 a 0,09 % |
| beta-Caryophyllene | 87-44-5 | 0,01 a 0,08 % |
| beta-Pinene | 127-91-3 | 0,01 a 0,07 % |
| Citronellal | 106-23-0 | 0,01 a 0,06 % |
| Perillaldehyde | 2111-75-3 | 0 a 0,04 % |
| Geranyl acetate | 105-87-3 | 0 a 0,03 % |
| Linalyl acetate | 115-95-7 | 0 a 0,03 % |
| Citronellol | 106-22-9 | 0 a 0,02 % |
| alpha-Terpinene | 99-86-5 | 0 a 0,01 % |
| Citronellyl acetate | 150-84-5 | 0 a 0,01 % |
| Geraniol | 106-24-1 | 0 a 0,01 % |
| Nootkatone | 4674-50-4 | 0 a 0,01 % |

### Pink pepper (Schinus molle), essential oil

3 análisis. Eden Botanicals certificates (SKU 790 lots 26, 30 and 33): Schinus molle fruit, Peru.

| Constituyente | CAS | % |
|---|---|---|
| alpha-Phellandrene | 99-83-2 | 16,28 a 24,93 % |
| Myrcene | 123-35-3 | 18,95 a 21,97 % |
| Limonene | 138-86-3 | 9,84 a 10,39 % |
| beta-Phellandrene | 555-10-2 | 7,23 a 8,21 % |
| alpha-Pinene | 80-56-8 | 4,36 a 7,6 % |
| p-Cymene | 99-87-6 | 3,35 a 6,2 % |
| Sabinene | 3387-41-5 | 2,25 a 5,38 % |
| beta-Pinene | 127-91-3 | 1,21 a 4,09 % |
| delta-Cadinene | 483-76-1 | 1,96 a 3,86 % |
| beta-Caryophyllene | 87-44-5 | 1,14 a 1,65 % |
| Spathulenol | 6750-60-3 | 0,66 a 1,42 % |
| gamma-Cadinene | 39029-41-9 | 0,68 a 1,22 % |
| alpha-Terpinene | 99-86-5 | 0,11 a 0,35 % |
| Terpinolene | 586-62-9 | 0,14 a 0,23 % |
| Citronellyl acetate | 150-84-5 | 0 a 0,1 % |
| Geraniol | 106-24-1 | 0,04 a 0,08 % |
| alpha-Terpineol | 98-55-5 | 0 a 0,07 % |
| Linalool | 78-70-6 | 0 a 0,07 % |
| Citronellol | 106-22-9 | 0 a 0,05 % |
| Geranyl acetate | 105-87-3 | 0 a 0,05 % |
| Toluene | 108-88-3 | 0,01 a 0,04 % |
| 4-Isopropylbenzyl alcohol | 536-60-7 | 0 a 0,01 % |

### Salvia Officinalis

7 análisis. Eden Botanicals certificates (SKU 900 lots 18 to 21, 25 and 26) and Sanchez Gomez et al. 1995: Salvia officinalis.

| Constituyente | CAS | % |
|---|---|---|
| alpha-Thujone | 546-80-5 | 22,82 a 36,07 % |
| Camphor | 76-22-2 | 4,99 a 20,16 % |
| 1,8-Cineole | 470-82-6 | 8,29 a 15,71 % |
| Viridiflorol | 552-02-3 | 0,97 a 10,92 % |
| beta-Pinene | 127-91-3 | 1,76 a 8,93 % |
| beta-Thujone | 471-15-8 | 4,32 a 8,26 % |
| alpha-Pinene | 80-56-8 | 2,98 a 8,06 % |
| alpha-Humulene | 6753-98-6 | 0,27 a 6,84 % |
| Borneol | 507-70-0 | 0,19 a 6,69 % |
| Camphene | 79-92-5 | 2,1 a 6,26 % |
| beta-Caryophyllene | 87-44-5 | 1,32 a 4,3 % |
| Manool | 596-85-0 | 0,32 a 3,57 % |
| alpha-Terpineol | 98-55-5 | 0,03 a 3,1 % |
| Limonene | 138-86-3 | 0,78 a 2,35 % |
| delta-Cadinol | 19435-97-3 | 0 a 2,25 % |
| Bornyl acetate | 76-49-3 | 0,37 a 1,76 % |
| Caryophyllene oxide | 1139-30-6 | 0,11 a 1,44 % |
| Myrcene | 123-35-3 | 0,5 a 1,42 % |
| p-Cymene | 99-87-6 | 0,16 a 1,08 % |
| Linalool | 78-70-6 | 0,2 a 0,52 % |
| alpha-Terpinene | 99-86-5 | 0,16 a 0,44 % |
| Terpinolene | 586-62-9 | 0,15 a 0,36 % |
| Geraniol | 106-24-1 | 0 a 0,15 % |
| Linalyl acetate | 115-95-7 | 0,02 a 0,1 % |
| cis-3-Hexenyl isovalerate | 35154-45-1 | 0 a 0,04 % |
| 1-Octen-3-yl acetate | 2442-10-6 | 0 a 0,03 % |
| alpha-Bisabolol | 515-69-5 | 0 a 0,03 % |
| Eugenol | 97-53-0 | 0 a 0,03 % |
| Geranyl acetate | 105-87-3 | 0 a 0,03 % |

### Vetiver

2 análisis. Eden Botanicals certificate (SKU 1002 lot 1) and Weyerstahl et al. 2000: vetiver of Haiti; they name 69 and 74 % of the oil.

| Constituyente | CAS | % |
|---|---|---|
| Khusimol | 16223-63-5 | 11,26 a 14 % |
| Isovalencenol | 22387-74-2 | 3 a 13,52 % |
| alpha-Vetivone | 15764-04-2 | 0 a 5,38 % |
| Vetiselinenol | 28102-68-3 | 0 a 4,49 % |
| beta-Vetivone | 18444-79-6 | 2,9 a 4,33 % |
| beta-Eudesmol | 473-15-4 | 0,83 a 4 % |
| alpha-Vetivol | 57422-86-3 | 0 a 3,99 % |
| tau-Muurolol | 19912-62-0 | 0 a 3,41 % |
| beta-Vetivenene | 27840-40-0 | 1 a 2,79 % |
| Khusimone | 30557-76-7 | 0 a 1,8 % |
| alpha-Amorphene | 20085-19-2 | 0,8 a 1,78 % |
| Selin-6-en-4alpha-ol | 118173-08-3 | 0 a 1,71 % |
| beta-Vetispirene | 28908-27-2 | 0,7 a 1,64 % |
| Epizizanone | 28624-27-3 | 0 a 1,59 % |
| alpha-Bisabolol | 515-69-5 | 0 a 1,5 % |
| beta-Calacorene | 50277-34-4 | 0 a 1,5 % |
| Junenol | 472-07-1 | 0,8 a 1,41 % |
| (3S,3aS,6R,8aS)-3,7,7-Trimethyl-8-methyleneoctahydro-1H-3a,6-methanoazulene | 18444-94-5 | 0 a 1,3 % |
| alpha-Eudesmol | 473-16-5 | 0 a 1 % |
| beta-Bisabolol | 15352-77-9 | 0 a 1 % |
| Nootkatone | 4674-50-4 | 0,6 a 0,8 % |

### Yuzu peel, distilled essential oil

1 análisis. Eden Botanicals certificate (SKU 1054 lot 11): distilled yuzu peel, Japan.

| Constituyente | CAS | % |
|---|---|---|
| Limonene | 138-86-3 | 76,55 % |
| gamma-Terpinene | 99-85-4 | 9,49 % |
| beta-Phellandrene | 555-10-2 | 3,13 % |
| Myrcene | 123-35-3 | 1,79 % |
| Linalool | 78-70-6 | 1,51 % |
| alpha-Pinene | 80-56-8 | 1,32 % |
| p-Cymene | 99-87-6 | 1,05 % |
| beta-Pinene | 127-91-3 | 0,79 % |
| Terpinolene | 586-62-9 | 0,49 % |
| alpha-Terpinene | 99-86-5 | 0,23 % |
| beta-Caryophyllene | 87-44-5 | 0,16 % |
| alpha-Terpineol | 98-55-5 | 0,11 % |

### Chinese cedarwood, essential oil

5 análisis. WEAK: Cedarwood Oils review, Plants 2026, Table 9 (https://pmc.ncbi.nlm.nih.gov/articles/PMC12944130/), four commercial oils, and Zhu et al. (Cupressus funebris); the review warns that commercial Chinese cedar may contain other species.

| Constituyente | CAS | % |
|---|---|---|
| alpha-Cedrene | 469-61-4 | 10,7 a 34,1 % |
| Thujopsene | 470-70-2 | 0 a 29,6 % |
| Cuparene | 16982-00-6 | 4,2 a 29,4 % |
| Cedrol | 77-53-2 | 0 a 18,8 % |
| beta-Cedrene | 546-28-1 | 0 a 6,7 % |
| Cedrenol | 2831-03-0 | 0 a 6,12 % |
| Longifolene | 475-20-7 | 0 a 4,25 % |

## Sin CAS encontrado: se quedan en SHRPA

| Material | Constituyente | Hasta |
|---|---|---|
| Atlas cedarwood | Sesquiterpene hydrocarbons | 7,5 % |
| Atlas cedarwood | Sesquiterpenes, oxygen-containing- | 6 % |
| Atlas cedarwood | Sesquiterpene alcohols (unknown) | 2 % |
| Atlas cedarwood | ALPHA ATLANTONE 2/2 | 2,72 % |
| Atlas cedarwood | GAMMA ATLANTONE 1/2 | 1,78 % |
| Atlas cedarwood | BETA HIMACHALENE OXIDE | 1,44 % |
| Atlas cedarwood | TRANS-GAMMA-ATLANTONE | 1,61 % |
| Atlas cedarwood | CIS-GAMMA-ATLANTONE | 1,16 % |
| Litsea Cubeba | 2-Isopropenyl-3-methyl-4-hydroxy-cyclopentene-2 | 1,4 % |
| Vetiver | khusiol | 1,64 % |
| Vetiver | isovalencenal | 1,09 % |
| Vetiver | trans-Eudesma-4(15),7-dien-12-ol (2 epimers) | 3,5 % |
| Vetiver | Eremophila-1(10),7(11)-dien-2alpha-ol | 3,2 % |
| Vetiver | Eudesm-6-en-4beta-ol | 3,1 % |
| Vetiver | Eremophila-1(10),7(11)-dien-2-one | 3,1 % |
| Vetiver | Spirovetiva-3,7(11)-dien-12-ol | 3 % |
| Vetiver | Eremophila-1(10),6-dien-12-al | 3 % |
| Vetiver | Eudesma-3,5-dien-1alpha-ol | 1,2 % |
| Vetiver | Sesquiterpene hydrocarbons (unknown) | 1 % |
