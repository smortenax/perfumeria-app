# Tanda 95 · El pedido de Perfumiarz del 13-dic en lo común: 40 materiales nuevos

*Generada por `migracion-v3/tanda-95-pedido-perfumiarz-13-dic.ts` sobre los datos comunes de `1634b64` y SHRPA en `5d57345` (PR #145).* Reescribe `materials.csv` y `material_categories.csv` enteros.

**Por qué:** el usuario, 2026-12-21: «necesito que desde aquí me des de alta ya todos los materiales para adentro … solo le faltaba darle el visto bueno y ya se da todo de alta. Pero hacerlo eso ya».

**Qué entra:** de cada material nuevo, solo su identidad tal como la dio de alta SHRPA (nombre, tipo, CAS, especie, parte, proceso, casa) con las fuentes de SHRPA, y una categoría propia. **Uso e IFRA, aparte**, como pidió el usuario. El id de cada uno es el que SHRPA da en su exportación (UUID v5 de su id), para que su propia carga (T-9138) encuentre las mismas filas.

**S-50:** las columnas de identidad son de SHRPA y su carga a la app aún no existe. Esta tanda no decide nada: copia lo que SHRPA dice, con sus ids.

## Con el mismo CAS que un común que ya había (otro proceso u otro grado: SHRPA los dio por distintos)

| Nuevo | CAS | Común que ya había |
|---|---|---|
| Cedarwood Virginia oil, rectified | 85085-41-2 | Cedarwood, essential oil; Cedarwood, tincture |
| Carrot seed oil, terpeneless | 8015-88-1 | Carrot seed, essential oil |
| Immortelle absolute | 90045-56-0 | Helichrysum italicum (flower), essential oil; Helichrysum italicum (flower, var. picardii, Spain), essential oil |

## Los 42 productos

| n | Producto | Material | | CAS | Casa | Frasco |
|---|---|---|---|---|---|---|
| 1 | Cantryl | Cantryl | nuevo | 15373-31-6 | Symrise | — |
| 2 | Beta Methyl Naphthyl Ketone (powder) | Methyl beta-naphthyl ketone | nuevo | 93-08-3 | Symrise | — |
| 3 | Romilat | Romilat | nuevo | 104468-21-5 | Kao | — |
| 4 | Cis-3-hexenyl Acetate | cis-3-Hexenyl acetate | nuevo | 3681-71-8 | Bedoukian | — |
| 5 | Oxophorone | Oxophorone (4-oxoisophorone) | nuevo | 1125-21-9 | Sigma Aldrich | — |
| 6 | Neryl Acetate | Neryl acetate | nuevo | 141-12-8 | Firmenich | — |
| 7 | Clary Sage Pays Organic Oil | Clary sage, essential oil | ya era común | 84775-83-7 | Biolandes | — |
| 8 | Prenyl Salicylate | Prenyl salicylate | nuevo | 68555-58-8 | Symrise | — |
| 9 | Dimethyl Hydroquinone (crystals) | Dimethyl hydroquinone (1,4-dimethoxybenzene) | nuevo | 150-78-7 | Sigma Aldrich | — |
| 10 | Cedarwood Virginia Super Rectified | Cedarwood Virginia oil, rectified | nuevo | 85085-41-2 | Firmenich | — |
| 11 | Tabanon | Tabanon | nuevo | 13215-88-8 | Symrise | — |
| 12 | Phenyl acetaldehyde dimethyl acetal (PADMA) | PADMA (phenylacetaldehyde dimethyl acetal) | nuevo | 101-48-4 | Symrise | — |
| 13 | Elemi SFE | Elemi SFE (CO2 extract) | nuevo | 8023-89-0 | Firmenich | — |
| 14 | Orange Flower Ether | Orange flower ether | nuevo | 14576-08-0 | IFF | — |
| 15 | Davana Oil Extra | Davana oil | nuevo | 8016-03-3 | Payan Bertrand | — |
| 16 | Vetiveryl Acetate Extra (ex Vetiver Haiti) | Vetiveryl acetate (ex vetiver Haiti) | nuevo | 84082-84-8 | Ventós | — |
| 17 | Damascone Gamma | gamma-Damascone | nuevo | 35087-49-1 | Firmenich | — |
| 18 | Damascone Alpha | alpha-Damascone | nuevo | 24720-09-0 | Firmenich | — |
| 19 | Pollenal II | Pollenal II | nuevo | 2109-22-0 | Kao | — |
| 20 | Pyroprunat | Pyroprunat | nuevo | 68039-73-6 | Symrise | — |
| 21 | Rhubofix® | Rhubofix | nuevo | 41816-03-9 | Firmenich | — |
| 22 | Labrador Tea Oil (Ledum groenlandicum) | Labrador tea essential oil | nuevo | 93384-25-9 | Borea | — |
| 23 | Apritone™ | Apritone | nuevo | 68133-79-9 | Bedoukian | — |
| 24 | Phenyl Ethyl Salicylate | Phenyl ethyl salicylate | nuevo | 87-22-9 | Synarome | — |
| 25 | Terranol® (crystals) | Terranol | nuevo | 88644-30-8 | Symrise | — |
| 26 | Carrot Terpeneless Oil | Carrot seed oil, terpeneless | nuevo | 8015-88-1 | Biolandes | — |
| 27 | Bran Absolute | Wheat bran absolute | nuevo | 68916-76-7 | IFF | — |
| 28 | Benzothiazole 10% (DPG) | Benzothiazole | nuevo | 95-16-9 | Sigma Aldrich | de fábrica, 10 % en DPG |
| 29 | Immortele Absolute | Immortelle absolute | nuevo | 90045-56-0 | Firmenich | — |
| 30 | Hay Absolute (hierochloe alpina) | Hay absolute (Hierochloe alpina) | nuevo | 92128-62-6 | Firmenich | de fábrica, 10 % en TEC |
| 31 | Vetacetex | Vetacetex | nuevo | — | IFF | — |
| 32 | Oxaspirane | Oxaspirane | nuevo | 68228-06-8 | IFF | — |
| 33 | 5-Methyl Furfural | 5-Methyl furfural | nuevo | 620-02-0 | Bedoukian | — |
| 34 | Cedarnat Oliffac™ | Cedarnat Oliffac | nuevo | — | IFF | — |
| 35 | Dupical | Dupical | nuevo | 30168-23-1 | Givaudan | — |
| 36 | Chamomile Blue Oil | Blue (German) chamomile oil | nuevo | 8002-66-2 | Herbal Family Group | — |
| 37 | Tobacarol | Tobacarol | nuevo | 1209-61-6 | IFF | — |
| 38 | Buchu Mercaptan 1% (IPM) | Buchu mercaptan (p-mentha-8-thiol-3-one) | nuevo | 38462-22-5 | Sigma Aldrich | de fábrica, 1 % en IPM |
| 39 | Cuir Base 184028 E | Cuir Base 184028 E | nuevo | — | Firmenich | — |
| 40 | Cardamom Aldehyde 10% (DPG) | Cardamom aldehyde (cis-4-decenal) | nuevo | 21662-09-9 | Bedoukian | de fábrica, 10 % en DPG |
| 41 | Costus Oliffac | Costus Oliffac | nuevo | — | IFF | — |
| 42 | Cedryl Acetate | Cedryl acetate | ya era común | 77-54-3 | IFF | — |
