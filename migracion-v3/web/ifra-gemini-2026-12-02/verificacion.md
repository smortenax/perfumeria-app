# Lo que encontró Gemini, comprobado documento a documento (2026-12-02)

El usuario, 2026-12-02: «Abre cada URL y comprueba que el documento dice lo que Gemini afirma. Lo que
no puedas abrir o no cuadre, apártalo con el motivo. Lo de Gemini es una pista, no evidencia».

**Cómo se leyó:** la nube no llega a estas webs (el proxy las rechaza), así que cada enlace se abrió en
el navegador de la app de Claude en el PC del usuario. El texto de cada PDF se sacó con un script en la
propia página (descomprime el PDF y lee sus textos); dos PDF sin texto legible (Veriscents, Avena Chem)
se leyeron en pantalla. Nada se descargó al disco.

**Usado** = entra en la tanda 77 (común) o 78 (tu cuenta). **Apartado** = no entra, con el motivo.

| # | Material | Documento | ¿Abre? | ¿Cuadra con Gemini? | Qué dice de verdad | Decisión |
|---|---|---|---|---|---|---|
| 1 | Bases (Fig, Pear, Hot Milk, Dewfruit) | Búsqueda en maeselab.com | — | No aplica | Esas cuatro bases no son de Maese: Fig Base (PCW), Pear y Hot Milk Bold Base (Moellhausen) y Dewfruit TEC (Givaudan) son de Perfumiarz. Gemini buscó en la tienda equivocada | Apartado: búsqueda en la tienda que no es. La página de Perfumiarz de Dewfruit enlaza SDS y COA (no certificado IFRA): pista para otra tanda |
| 2 | Castóreo | Perfumer's Apprentice, certificado IFRA «Castoreum Absolute 51st IFRA-00220122», v2, 01/30/2024 | Sí | Sí, y le faltaba la mitad | Pág. 1: «IFRA Category 4 Not limited». Pág. 2: Benzaldehyde 0.0005 %, Benzyl alcohol 0.3920 %, Benzyl benzoate 0.0070 % (el «0.0070 % sin nombre» de Gemini), Benzyl salicylate 0.0240 %, Coumarin 0.0060 %, Eugenol 0.0570 %, Isoeugenol 0.0070 % | Usado (77) |
| 3 | Hyraceum | Le Sourceur, «Hyraceum Infusion» (página) | Sí | Sí | Infusión en alcohol 95 %, CAS 97926-84-6; componentes principales sin cifras (ácido benzoico, meta-acetilfenol, ácido palmítico); alérgenos: «Benzyl Benzoate», sin cifra | Apartado: no da cifras |
| 4 | Cacao | Perfumer Supply House / Robertet USA, certificado IFRA «COCOA ABSOLUTE» 00220078, emitido 11/07/2024 | Sí | En parte | Pág. 1: categoría 4 «100.0000%» (Gemini decía «no visible»). Pág. 2: Benzaldehyde 0.0005 %, Benzyl alcohol 0.0066 %; pág. 5: Phenylacetaldehyde 0.0020 %. Benzo[a]pyrene: «-» | Usado (77) |
| 5 | Cacao | Unichem Pharm, «Caco-apsolut-ifra.pdf» | No: verificación de Cloudflare | — | — | Apartado: no se pudo abrir (no se salta una verificación anti-bots) |
| 6 | Cacao | Avena Lab, declaración de 26 alérgenos | Sí | Sí | Los 26 con «-», sin decir qué significa el guion | Apartado: no es un certificado IFRA y no da cifras |
| 7 | Benjuí Siam | PerfumersWorld, certificado IFRA «Benzoin Siam Resinoid» 2QV00050, 9-sep-2022 (IFRA 50) | Sí | Sí | Pág. 1: 2-methoxy-4-propylphenol 0.1208, benzyl alcohol 0.0292, benzyl benzoate 2.1821, benzyl cinnamate «NOT DETECTED», eugenol 0.0841, isoeugenol 0.1829, propenyl guaethol 1.7892. Pág. 2: clase 4, «EdT/Colognes» 10.00 y «Fine Fragrance» 40.00 | Usado (77), sin su tope |
| 8 | Benjuí Siam | Perfumer's Apprentice, «Benzoin Siam Resin 50% BB», 04/21/2025 | Sí | Sí | Categoría 4 «9.60%»; benzyl benzoate 50.0000 % | Apartado: es una dilución al 50 % en benzoato de bencilo, no tu producto |
| 9 | Benjuí Siam | De Hekserij, 1Doc 22405 «Benzoin Siam resinoid pure», 2026-02 | Sí | Sí | Pág. 1: resinoide 90-100 %, etanol 3,0 %. Pág. 2: tabla de alérgenos con los valores en una columna aparte de los nombres | Apartado: no se puede casar cada cifra con su nombre por script sin riesgo |
| 10 | Benjuí Sumatra | PerfumersWorld, «Benzoin Sumatra Resinoid» 2QV08253, 19-sep-2022 | Sí | **No** | Benzaldehyde 0.0211, benzyl alcohol 0.0892, **benzyl benzoate 89.2386**, benzyl cinnamate 0.3227 (Gemini corrió las cifras una fila). Clase 4: 5.38 | Apartado: no cuadra, y es una dilución en benzoato de bencilo |
| 11 | Benjuí Sumatra | Biolandes, SDS F4080 «BENZOIN SUMATRA RESINOID», revisada 19.05.2026 | Sí | En parte | Pág. 2: benzoic acid 10,001-20,00; **benzyl cinnamate 1,001-5,000**; benzyl benzoate 0,101-1,000; cinnamyl alcohol 0,101-1,000; **p-cresol 0,010-0,100**; cinnamal 0,010-0,100 (Gemini omitió cuatro y decía «sin fecha») | Apartado: tu benjuí es de Siam |
| 12 | Tabaco | PerfumersWorld, certificado IFRA «Tobacco Absolute» 8TH08212, 18-may-2023 (IFRA 50) | Sí | Sí | Pág. 2: coumarin 0.1561; prohibidos «none». Pág. 1: clase 4, 10.0000 / 40.0000 / 10.0000 | Usado (77), sin su tope |
| 13 | Tabaco | Lotus Garden Botanicals, SDS | No: Cloudflare | — | — | Apartado: no se pudo abrir |
| 14 | Ámbar gris | Perfumer's Apprentice, SDS «Ambergris tincture 3% AM3», 04/19/2017 | Sí | En parte | Sección 3: etanol 50-100 %, ácido benzoico 1-<5 %, **«Ambrene acetal» 0.1-<1 %** (un aromático añadido) | Apartado: es una reconstitución, no una tintura pura, y una SDS no da IFRA |
| 15 | Ámbar gris | Fraterworks, «Ambergris Tincture 2%» (página) | Sí | Sí | «IFRA 51 No restriction for category 4»; «IFRA 51: 100%», calculado; INCI «AMBERGRIS», CAS 8038-65-1 | Usado (77) como `declares-none` |
| 16 | Eugenol | Avena Lab / Madar, dossier EUGENOL lote 4441004 | Sí | En parte | Pág. 4 (alérgenos, 04/10/2023): eugenol 100 %, isoeugenol 0.02 %, «average of recently delivered batches». Pág. 6: de aceite de clavo, destilado y rectificado. Pág. 7 (IFRA 51, 18/08/2023, no 04/10/2023): «Class 4 2.50%», «methyl eugenol - <0.01%» (Gemini no lo vio). Las clases no están desplazadas | Usado (78) |
| 17 | Eugenol | Veriscents, SDS (revisión 17-oct-2026) | Sí (en pantalla) | Sí | Sección 3: eugenol 100.00 %; cita un certificado IFRA: eugenol 99.7390 %, methyl eugenol 0.0080 % | Confirma; no se carga (lo de Madar ya acota más alto) |
| 18 | Eugenol | De Hekserij, SDS 23057 «Eugenol» (natural), v2.0, 11/26/2024 | Sí | En parte | Sección 3: eugenol «90», **isoeugenol 5932-68-3 «< 1»** (Gemini: «no visible») | Usado (78): la cota más alta del isoeugenol |
| 19 | Cumarina | Avena Chem, TDS «Coumarin» | Sí (en pantalla) | No es tu producto | «Synthetic … Raw material origin: Synthetic, India» | Apartado: es sintética, la tuya es natural de tonka; su límite es el del estándar IFRA, que la app ya tiene |
| 20 | Cumarina | Madar, «COUMARIN CHINESE» lote 4554601 | Sí | No es tu producto | Diagrama: anhídrido acético + salicilaldehído (síntesis) | Apartado: sintética |
| 21 | Cumarina | IFRA, estándar «Coumarin» (enmienda 49) en PerfumersWorld | Sí | Sí | Es el estándar de IFRA | Apartado: la app ya tiene el de la enmienda 51 |
| 22 | Benjuí Siam (no lo trajo Gemini) | IFF, SDS «Benzoin Siam Resin» 00030120, rev. 48, 10-Oct-2024, enlazada en la página de Perfumiarz «Benzoin Siam Resinoid (IFF)» | Sí | — | Sección 3: benzoic acid 20-30, vanillin 1.0-5.0, ethyl alcohol 1.0-5.0, isoeugenol 0.1-1.0, benzyl cinnamate 0.1-1.0, eugenol 0.1-1.0 | Usado (77): es tu producto (el usuario: «el benzoid es de siam», «manufacturado por iff») |

**Tus productos:** castóreo, cacao, ámbar gris, eugenol y cumarina son de Maese Lab; el benjuí, el de
Siam de IFF, de Perfumiarz (y el del kit de Olfatorium, 50 % DPG); el tabaco, de Olfatorium (10 % DPG, de Lluch). Ninguno de estos
documentos es de tu frasco: todo lo usado es literatura y sale **acotado, nunca dentro**.
