# Tanda 103 · El CAS de 24 constituyentes que solo tenían nombre

*Generada por `migracion-v3/tanda-103-cas-de-constituyentes.ts` sobre lo común de `801d99e`. Reescribe `material_components.csv`: cambia 24 filas, no añade ni quita ninguna. Común: se aprueba sin `--cuenta`. Sin aprobar.*

**Por qué:** el usuario, 2026-12-25, en la tarjeta «¿Qué cargo para cerrar los materiales sin IFRA?»: «B: documentos, CAS y dos specs».

**Qué cambia:** solo el CAS y su fuente. **Ninguna cantidad cambia.** Un constituyente con nombre y sin CAS deja abierto todo su material en el panel de IFRA.

| Material común | Constituyente | CAS | Fuente |
|---|---|---|---|
| Patchouli | alpha-patchoulene | 560-32-7 | [NIST](https://webbook.nist.gov/cgi/cbook.cgi?ID=C560327) |
| Patchouli | alpha-guaiene | 3691-12-1 | [NIST](https://webbook.nist.gov/cgi/cbook.cgi?ID=C3691121) |
| Patchouli | patchoulol | 5986-55-0 | [NIST](https://webbook.nist.gov/cgi/cbook.cgi?ID=C5986550) |
| Patchouli | seychellene | 20085-93-2 | [NIST](https://webbook.nist.gov/cgi/cbook.cgi?ID=C20085932) |
| Patchouli | alpha-bulnesene | 3691-11-0 | [NIST](https://webbook.nist.gov/cgi/cbook.cgi?ID=C3691110) |
| Patchouli | pinenes | 1330-16-1 | [NIST](https://webbook.nist.gov/cgi/cbook.cgi?ID=C1330161) |
| Galbanum, essential oil | PINENE – III/371 | 1330-16-1 | [NIST](https://webbook.nist.gov/cgi/cbook.cgi?ID=C1330161) |
| Tobacco absolute | Phytyl acetate | 10236-16-5 | Lista de transparencia de IFRA |
| Osmanthus fragrans (flower), absolute | Linoleic acid | 60-33-3 | [NIST](https://webbook.nist.gov/cgi/cbook.cgi?ID=C60333) |
| Osmanthus fragrans (flower), absolute | Ionone (unknown structure) | 8013-90-9 | Lista de transparencia de IFRA |
| Geranium macrorrhizum (leaf), absolute | 5-epi-7-epi-α-Eudesmol | 446050-56-2 | [NIST](https://webbook.nist.gov/cgi/cbook.cgi?ID=C446050562) |
| Geranium macrorrhizum (leaf), absolute | Germacrene B | 15423-57-1 | [NIST](https://webbook.nist.gov/cgi/cbook.cgi?ID=C15423571) |
| Geranium macrorrhizum (leaf), absolute | ar-Curcumene | 644-30-4 | [NIST](https://webbook.nist.gov/cgi/cbook.cgi?ID=C644304) |
| Geranium macrorrhizum (leaf), absolute | 10-epi-γ-Eudesmol | 15051-81-7 | [NIST](https://webbook.nist.gov/cgi/cbook.cgi?ID=C15051817) |
| Geranium macrorrhizum (leaf), absolute | γ-Eudesmol | 1209-71-8 | [NIST](https://webbook.nist.gov/cgi/cbook.cgi?ID=C1209718) |
| Geranium macrorrhizum (leaf), absolute | Germacrene A | 28387-44-2 | [NIST](https://webbook.nist.gov/cgi/cbook.cgi?ID=C28387442) |
| Geranium macrorrhizum (leaf), absolute | 2,3-Dimethylbenzofuran | 3782-00-1 | Lista de transparencia de IFRA |
| Geranium macrorrhizum (leaf), absolute | cis-β-Elemenone | 32663-57-3 | [NIST](https://webbook.nist.gov/cgi/cbook.cgi?ID=C32663573) |
| Geranium macrorrhizum (leaf), absolute | β-Eudesmol | 473-15-4 | [NIST](https://webbook.nist.gov/cgi/cbook.cgi?ID=C473154) |
| Geranium macrorrhizum (leaf), absolute | γ-Curcumene | 28976-68-3 | [NIST](https://webbook.nist.gov/cgi/cbook.cgi?ID=C28976683) |
| Geranium macrorrhizum (leaf), absolute | Viridiflorol | 552-02-3 | [NIST](https://webbook.nist.gov/cgi/cbook.cgi?ID=C552023) |
| Geranium macrorrhizum (leaf), absolute | α-Eudesmol | 473-16-5 | [NIST](https://webbook.nist.gov/cgi/cbook.cgi?ID=C473165) |
| Geranium macrorrhizum (leaf), absolute | Germacrene D-4-ol | 198991-79-6 | [NIST](https://webbook.nist.gov/cgi/cbook.cgi?ID=C198991796) |
| Geranium macrorrhizum (leaf), absolute | trans-Carveyl acetate | 1134-95-8 | [NIST](https://webbook.nist.gov/cgi/cbook.cgi?ID=C1134958) |

**Para mirar antes de aprobar:**

- **Pinenos del pachulí y del gálbano:** la fila es la suma de los pinenos. Va con el CAS del pineno sin isómero (1330-16-1). El alfa y el beta del gálbano ya tienen su fila aparte, y no cambian.
- **Ionona del osmanto:** su fuente no dice cuál es. Va con el CAS de la ionona sin isómero.
- **El geranio búlgaro sigue abierto:** no encontré CAS para «Eudesm-7(11)-en-4-ol acetate», «Eudesm-11-en-4α,6α-diol», «7-epi-α-Eudesmol». Se quedan con su nombre.
- **PubChem no respondía** («server busy», 24 y 25 de diciembre): los números salen del NIST y de IFRA.
