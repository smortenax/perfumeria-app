# Family silhouettes, the app's icons and what replaces the orb

*2026-12-25. Research no. 10 of the list the user launched («Todas»). It changes no code and no data. Written in
English (S-52), with the user's words as said. What is not a quote is a proposal of this session.*

**Short answer.** Draw one real thing per family (a citrus slice, a leaf sprig, a wave…) with an ink edge and the
family colour inside. Replace the orb with a **plate**: the first family's thing, large, and the second and third
on its edge, in order. Draw the app's own icons by the same rule, in ink only. All of it works in the three
skeletons of research 8; the skeleton only changes the size of the plate.

**One finding changes the brief:** the family percentages from PerfuMate are not measurements. They only say the
order (§2), so the plate shows the order and no figure.

![The three sets](2026-12-25-family-icons/three-sets.webp)

The drawings are original, made for this report. They are candidates to choose a direction, not final art. The
paper, type and ink are the user's Taller picks, which are not approved tokens yet.

## 1. What is already decided

| What | The user's words | Where |
|---|---|---|
| A silhouette per family, besides the colour | «para animal creo que aparte del color hay que hacer una silueta caracteristica para cada una de las familias de la app» | `docs/a-futuro.md`, part 2 |
| The ten families and their colours | «Families: Ten families (Gourmand)» | V3-76, `v3/datos/family_palette.csv` |
| The icons come from the app's identity | «teienn que salir de una identidad generica de la app» | `docs/a-futuro.md`, part 2 |
| The orb becomes something else | «ahora la esfere esta por redefinirse a otra cosa» | `docs/a-futuro.md`, part 2 |
| Its replacement shows the facets | «los orbes tenian que enseñar las facetas del material conviviendo en ellos mostrando los porcentajes» | `docs/a-futuro.md`, part 2 |
| Readable, and not a pie | «no quieroun mapa de tarta pero si quiero que sea legible» | V3-78 |
| The strip keeps its own silhouette | «su silueta es mas reconocible la actual da a confusion con lapiz» | V3-104 |
| Colour only for families; the rest in ink | «si acepto» | vault D-0008 |

Also known: on 2026-11-16 the user took solid shapes as a placeholder only, and said the drawings did not match the
idea (`asset-styles/README.md` in Designboard). No alchemical allegory (taste brief of 2026-11-20, Reject 3).

## 2. The percentages are only an order

The batch that holds them (`migracion-v3/tandas/21-perfumate/claim_terms.csv`) has 1,887 family lists. They use only
**seven patterns** of numbers:

| Families listed | Percentages, always the same | Lists |
|---|---|---|
| 1 | 100 | 89 |
| 2 | 67 / 33 | 344 |
| 3 | 55 / 27 / 18 | 727 |
| 4 | 50 / 25 / 17 / 8 | 535 |
| 5 | 46 / 23 / 15 / 8 / 8 | 181 |
| 6 or 7 | 43 / 21 / 14 / 7… and 40 / 20 / 13 / 7… | 11 |

All 1,887 fit one rule: weights 1, 1/2, 1/3, then 1/6 for each of the rest, divided by their sum. Two materials with three
families always get 55 / 27 / 18, whatever they smell of. This is an inference from the numbers; PerfuMate's own
explanation was not looked for.

**What follows:**

- «55 % citrus» must not be shown as a fact. «Citrus, then green, then fruity» can be.
- The same holds for a map that places a material by its «purity»: that distance would only say how many families
  the source lists. Research 9 has been told.
- True shares could come later from the user's own evaluations. The plate leaves room for them.

**How many materials it reaches.** Of the 649 common materials, 509 have a family and 140 do not
(`v3/datos/materials.csv`). 369 link to a PerfuMate list, and 348 of those have two or more of the ten families. In
273 the first family is the one in the app; in 339 the app's family is somewhere in the list. So the rule would
be: **the app's family goes first, then PerfuMate's others in its order.** Three PerfuMate terms have no home yet among the
ten (Fresh, Resinous, Tropical); they appear in 77 of the 369.

## 3. Colour cannot do it alone

Contrast of each family colour (light palette) with the Taller paper `#efe6d2`. The vault's floor for a meaningful
graphic is 3:1 (`20-guidance/accessibility.md`, WCAG 1.4.11).

| Family | On paper | Ink on it | Family | On paper | Ink on it |
|---|---|---|---|---|---|
| Citrus | 1.70 | 6.60 | Spicy | 2.73 | 4.12 |
| Green | 1.62 | 6.94 | Woody | **6.39** | 1.76 |
| Ozonic | 1.81 | 6.21 | Animal | **4.01** | 2.80 |
| Floral | 2.61 | 4.30 | Transformed | 2.78 | 4.04 |
| Fruity | 2.95 | 3.81 | Gourmand | 1.82 | 6.17 |

- **Eight of ten fail as a flat coloured shape on paper.** An ink edge fixes all ten.
- **Ink lines inside the shape fail on Woody and Animal.** So the outline alone has to say what it is; the inner lines are
  a bonus, and they go away under 30 px.

A published experiment points the same way: coding a group by colour *and* shape helped people pick it out among
noise, though in calm displays it may add little
([Nothelfer, Gleicher and Franconeri, 2017](https://doi.org/10.1037/xhp0000314), read as a summary only).

## 4. References

| Reference | What it gives | What not to take |
|---|---|---|
| Monster Hunter Wilds, guide and materials (ref-0111, ref-0112: «Sí», with icons marked) | A small sign per item, scanned before reading | The game's art |
| Cistus plate, *A Curious Herbal* (ref-0107: «Sí», icons marked) | The thing itself, drawn with an edge and flat colour | Its detail, which is lost at 24 px |
| Chests and the Nuremberg apothecary (ref-0104 to ref-0106: «Sí», icons marked) | A fixed place and a label for each thing | |
| [ScenTree](https://premiumbeautynews.com/en/scentree-a-collaborative,16483) | Materials filed as a family plus ordered descriptors: order, not shares | Its tree as a picture |
| [Bon Parfumeur](https://www.bonparfumeur.com/pages/perfumers-language) | Ten families, each with its colour, on every label | Colour as the only sign |
| Isotype, already in `docs/antecedentes/lenguaje-visual/06` | More of something is repeated signs, never a bigger one | |

The images of the game and of the museums could not be opened from this session. What is said of them comes from the
vault's entries; ScenTree and Bon Parfumeur, from search summaries.

**Taking a ready-made set instead.** Two of the three sets checked cover the ten families; Lucide has nothing for Spicy.

![Ready-made sets](2026-12-25-family-icons/ready-made-sets.webp)

- **game-icons.net** is closest to the workshop, but its icons carry uneven detail and each author must be credited (CC BY 3.0).
- **Phosphor** (MIT) and **Lucide** (ISC) are clean and look like any other app, which is what the user wants to leave.
- **Proposal:** draw what is the user's own (10 families and 10 icons, §7) and take plain actions such as undo, export and
  close from Phosphor.

## 5. Three sets

| | Things | Seals | Signs |
|---|---|---|---|
| Idea | A real thing per family | The same things cut out of a round seal | Ten invented marks |
| Must be learned | Little | Little | Yes, all ten |
| Outline differs per family | **Yes** | No, always a circle | No, always a tile |
| Alike in grey at 24 px (0 different, 1 the same) | **0.68** | 0.97 | 0.85 |
| At 16 px | Holds; the clove is the weakest | The thing is about 8 px and is lost | Holds, some clog |
| Best at | Everywhere | A finished perfume's wax seal | A mystical touch in small doses |

«Alike» is the average correlation between every pair of drawings, in grey and slightly blurred. It compares pixels; nobody has
been tested with it.

![Without colour](2026-12-25-family-icons/without-colour.webp)

**Recommended: Things.** It is the only set that gives what was asked for, a silhouette of its own per family, and the only one that
survives squinting.

### Which thing for each family

| Family | Thing | Why, against what the palette puts in it (`covers`) |
|---|---|---|
| Citrus | A cut slice | The flat side sets it apart from every round shape |
| Green | A sprig with three leaves | Herbs and mint, not a tree |
| Ozonic | A breaking wave | Marine and aquatic. Aldehydic and metallic are not in it |
| Floral | An open flower | |
| Fruity | A pear | No other shape is like it. Cherries would also do |
| Spicy | A clove | Star anise says anise better, but looks like the flower |
| Woody | A stump with roots | Woods and earth in one shape |
| Animal | A hide | Leather, musk and animalic. A paw says pet |
| Transformed | A flame | Heat only; fermentation and sulphur are not in it |
| Gourmand | A wrapped caramel | Vanilla pods are truer to the workshop, but read worse at 16 px. Honey is out: the palette puts it in Floral |

![Three open choices](2026-12-25-family-icons/open-things.webp)

## 6. What takes the orb's place

The orb draws five facts at once: family, kind, strength, note and hours (V3-72, V3-91). Only the family needs a picture. The other
four are read better in the entry icons and in the line under the name.

![Orb replacement](2026-12-25-family-icons/orb-replacement.webp)

| | 1 · Plate | 2 · Vial | 3 · Portrait |
|---|---|---|---|
| Shows the facets | Yes, in order | Yes, as layers | Only the first |
| Honest with the data (§2) | Yes | **No:** layers look like amounts | Yes |
| Confusion | None found | With the user's own bottles and how full they are | None |
| In a row at 24 px | The thing alone | Thin stripes | The thing alone |
| Cost | 10 drawings | 1 drawing | A picture per material: 384 common naturals, of 289 species, and 240 molecules |

**Recommended: the plate.** The portrait can come later **inside** it, for the naturals the user cares about, in the space of the
large thing. That keeps what they liked in the herbals without paying for hundreds of plates first; they had doubted it
themselves: «no se si es pragamatico hacerlo a gran escala».

![Plate states](2026-12-25-family-icons/plate-states.webp)

- **Not yours yet:** outline only and a dotted edge, as in the skeletons.
- **No family:** it says so in words. It is never drawn grey, because grey is Transformed.
- **Under about 60 px** there is no plate, only the thing.

## 7. The app's own icons

![App icons](2026-12-25-family-icons/app-icons.webp)

| Icon | What it says | Rule |
|---|---|---|
| Note | Top, heart or base | The lit tier of the pyramid. In-between tiers light two |
| Strength | 1 to 10, or four steps when only the word is known (V3-97) | Bars are counted, not guessed by size |
| On a strip | Hours, up to 600 | The user's strip, filled on a log scale like today's bar |
| Dilution | % in the bottle | The level is the %; under 5 % only the figure counts |
| Organ, Codex, Drawers, Notebook | The four areas | |
| Bottles, Strips, Formulas, Perfumes | Where a material is | Bottles and Strips reuse the dilution and strip icons |

That is 10 to draw: note, strength, strip, dilution, four areas, formulas and perfumes. The first four also need an «unknown» state,
drawn dashed and never empty (V3-91); it is not in the image. The value is always written beside the icon: in one study icons
alone were much slower than icons with labels in the first session
([Wiedenbeck, 1999](https://doi.org/10.1080/014492999119129), read as a summary only).

**The drawing rule**, to become `asset-styles/perfumeria.icons.json` if the user picks it: 48-unit grid; ink edge of 1.5 px at any
size; round ends and corners; colour only inside a family thing; at most one black area per icon; no inner lines under 30 px.

## 8. What changes with each skeleton

No skeleton has been chosen (research 8, PR #199). The drawings are the same in all three.

![In each skeleton](2026-12-25-family-icons/in-each-skeleton.webp)

| | A · Open book | B · Bench with sheets | C · Table of plates |
|---|---|---|---|
| Plate on the sheet | Head of the right page | As wide as the right-hand sheet, about 330 × 150 px | On the side sheet, as in B |
| Plate in a grid | Only in the album | Only in the album | **Everywhere:** bench, album and drawers |
| Where the thing works hardest | Rows and map | Rows, map labels and pad | Cards |
| Smallest size | 16 px | 16 px, in the history strip | 20 px |
| Extra work | None | None | The coloured strip on top of each card goes; the plate already says it |

If pieces are mixed, the rule is simple: 60 px or more, plate; less, the thing alone. The entry does not need to repeat the family where
the plate is next to it.

## 9. What to decide

1. **The set:** Things (recommended), Seals or Signs. Everything else hangs from this.
2. **What replaces the orb:** plate (recommended), vial or portrait.
3. **Three things to confirm:** clove or star anise, hide or paw, caramel or vanilla pods.

**After that:** a finished round of the ten drawings through Designboard's `crear-asset` skill, the style file and its decision record in the
vault, and only then the app (step 4, Codex, in the order of research 8). Two data tasks go with it: bringing the order of families
into the app, by a batch the user approves, and giving a home to Fresh, Resinous and Tropical.

## Sources

- The user's decisions: `docs-v3/decisiones-v3.md`, V3-72, V3-76, V3-78, V3-91, V3-97, V3-104; `docs/a-futuro.md`, part 2.
- Data: `v3/datos/family_palette.csv`, `v3/datos/materials.csv`, `migracion-v3/tandas/21-perfumate/`, at commit `801d99e`; counts made on
  2026-12-25.
- Research 8: `docs-v3/tareas/2026-12-24-redesign-direction.md`, PR #199, not merged. The orb in §6 is cropped from its capture.
- Design vault (private): D-0008, ref-0104 to ref-0107, ref-0111, ref-0112, the taste brief and `2026-11-17-design-assets-sources.md`.
- Icon sets, from npm: `@iconify-json/game-icons` 1.2.4, `@phosphor-icons/core` 2.1.1, `lucide-static` 1.96.0, each with its licence file.
- The molecule in §6 is linalyl acetate, drawn with RDKit (C12H20O2, as in the catalogue).
- The drawings, as SVG: [`2026-12-25-family-icons/svg/`](2026-12-25-family-icons/svg/).
