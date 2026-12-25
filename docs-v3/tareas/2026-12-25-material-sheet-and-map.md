# Material sheet and family map: showing the data without it all being text

*2026-12-25. Research no. 9 of the list the user launched («Todas»). It changes no code and no data. Written in
English (S-52), with the user's words as said. What is not a quote is a proposal of this session.*

**Short answer.**

- **Map: territories.** Your family map, but each material is a cell instead of a dot. Nothing overlaps, each cell can
  be tapped and there is room for its code.
- **Sheet: rulers.** Each fact is drawn on its own scale, with the rest of the catalogue behind it in pale bars. That
  is what turns «7 of 10» into something you can judge.
- **A warning about the data.** The family percentages behind the November map are not measurements (section 1). The
  map should count how many sources name each family.
- **It works in the three skeletons.** The choice of A, B or C changes sizes, not the idea (section 5).

![The three maps](2026-12-25-material-sheet-and-map/maps-three-options.webp)

All the drawings use the real common catalogue (`v3/datos/`). **Which materials are «yours», and the bottles, are made up
for the example:** this repo is public. The plate is an empty box, because icons and silhouettes are research 10.

## 1. What the data can hold up

**The percentages are not real.** The November map placed a material by its «% of family», from PerfuMate. All 2,172
complete lists in our copy repeat one of seven patterns: 100; 67/33; 55/27/18; 50/25/17/8, and so on. Those are the
weights 1, ½, ⅓… shared out over however many families are listed. They give the **order** of the families and nothing else:
«67 % woody» only means «two families, woody first». Research 10 found it, and it was checked again here.

**What can be counted: the sources.** The master sheet (`maestra.csv`) already holds how many sources name each family.
Iso E Super: woody 4 of 4, floral 2 of 4. Rockrose labdanum: animalic 2 of 3, woody also 2 of 3, so it is disputed.
That is a real figure, and it can be explained in one line.

| Of the 642 common materials that are not solvents | How many | On the map |
|---|---|---|
| Family named by 2 or more sources | 373 | Placed by how much the sources agree |
| Family from one source, or with no list of sources | 136 | In its territory, on the outer side, with a dashed edge |
| No family | 133 | Not on the map; a «no family yet» list, with its count |

**The sheet has gaps too.** Of the five facts that tell materials apart:

| Fact | Materials with it, of 642 |
|---|---|
| Family | 509 |
| Strength, 1 to 10 | 395 |
| Note (top, heart, base) | 351 |
| Hours on a strip | 350 |
| Usual use, audited | 247 |
| **All five** | **163** |
| **None** | **89** |

So the sheet has to look right when it is half empty. That rules out designs that need every fact.

## 2. The map: three options

| | 1 · Islands | 2 · Territories (recommended) | 3 · Open field |
|---|---|---|---|
| What it is | Your third round, with today's 509 materials | The same regions, one cell per material | No regions; each one at the average of its families |
| Materials drawn | 509 | 509 | 373: the rest have no second family to average |
| Room per material, same drawing | 17 px between dots | 28 px cell | 230 dots touch another; 91 sit exactly on top |
| Code readable when close | Beside the dot, on hover | Inside the cell | No |
| Size of a family | Area of the circle | Number of cells | Not shown |
| Against | Every dot needs a hover to have a name | More rigid, less «drawn» | Pretends a precision the sources do not have |

*Same 700 × 640 px drawing for the three. The vault's floor for something you tap is 24 px.*

**Why 2.** It keeps everything you asked for: regions, size by number of materials, the purest in the centre, leaning
towards the second family, threads when you choose, and grey for what you do not have. It also fits what you marked «Sí»
on the boards: things in compartments, drawers and cases (V3-104). When one more material enters, its family gains a cell.

**How honest is the position.** Two things are exact: the family, and the order from centre to edge. The direction is
approximate, because ten families cannot all touch each other. Of the 355 materials with a second family, 251 (71 %) have
it as a neighbour, and 245 (69 %) sit within 45° of its direction. That is why the threads are needed: they say it exactly.

**What published studies add.** One test with about 800 people compared four ways of drawing groups. The map-like one was
remembered best, but was not the best for saying which group a point belongs to, because its regions came in pieces
([Jianu et al., 2014](https://openaccess.city.ac.uk/id/eprint/15379/)). Here each family is one single piece. *Read through
a search summary, not in full.*

## 3. How the map works

![Far, near, only mine, and by strength and hours](2026-12-25-material-sheet-and-map/map-how-it-works.webp)

1. **Far:** family names and counts. A tap on a family lists its materials on the right, those most agreed on first.
2. **Near:** family names go and each cell shows its code. A tap opens the sheet, and the threads go to its other
   families, thicker when more sources name them.
3. **Mine only:** the others are left empty but keep their place. The map never rearranges itself, so you learn it.
4. **Strength × hours:** the same cells on two axes. It answers another question, «something strong that lasts», and it is
   your idea of ordering by duration or strength. 329 of the 509 have both figures; the rest are listed below it.
5. **Search and filters** go on top, as you asked. What does not match fades; it does not disappear.
6. **Without a mouse:** arrows move from cell to cell, and the list holds the same materials for a screen reader.

This can be the first layer of your AOM (V3-47), not a replacement for it: family, strength, hours and what you have are
already four variables.

## 4. The sheet: three options

![The three sheets](2026-12-25-material-sheet-and-map/sheets-three-options.webp)

| | a · Signs | b · Rulers (recommended) | c · Plate |
|---|---|---|---|
| Closest to | The November sketch | The bench's usage ruler (V3-142) | The album you liked (V3-106) |
| Reads fastest | Yes | Second | No |
| Lets you compare | No: 7 of what? | Yes: where it falls in the catalogue | No |
| Shows that sources disagree | No room | Yes | No room |
| With missing facts | Empty boxes | The scale stays, dashed | Bare plate |
| Needs research 10 first | No | No | Yes, entirely |

**Why b.** You said of note, impact and strength: «hay que buscar una mejor manera». A sign says what kind of fact it is,
but not whether 7 is a lot. The vault's first chart rule is to compare by position on a common scale (P-VIZ-01), backed by
Cleveland and McGill (kb-data-01) and its repeat with more people (kb-data-03). It also reads the same as the bench, so you
learn one drawing only.

**From a and c, worth keeping:** the plate at the head of the sheet, and the six signs for small places, such as the card
you see when passing over a cell.

![Rulers with three materials](2026-12-25-material-sheet-and-map/sheet-three-materials.webp)

**How each fact is drawn**

| Fact | Drawing | If it is missing |
|---|---|---|
| Family | One box per source, filled if it names that family | One dashed box: «1 source» |
| Hours and note | One bar from 1 hour to 25 days; the note in words | Dashed scale, «not stated» |
| Strength | Ten columns; the height is how many materials have that figure | No column in ink |
| Usual use | The audited range, and above it what each source says | Dashed scale, «not stated» |
| IFRA | In words, with its state. Never only a colour | «Not checked» |
| How it smells | One short quote, signed | Nothing |

**What stays as text, and where.** These are long sentences, and drawing them would lose them. The three tabs are the ones
from your third round.

| Tab | What it holds |
|---|---|
| **Summary** | The six facts above, your bottles, and Add, Dilute, Evaluate |
| **Notes** | Smell: all the quotes, signed. Physical: state, solubility, density, weight. Identity: CAS, species, part, process. Handling. Sources |
| **Pairs & uses** | Goes with, clashes, replaces; perfumes that carry it; your formulas and accords |

In Pairs & uses, a pair opens its cell only when it points to a record: today 209 of the 1,081 pairs do. The rest are
words such as «vanilla» or «musks».

## 5. What changes with the skeleton

![In the three skeletons](2026-12-25-material-sheet-and-map/skeletons-desktop.webp)

| At 1440 × 820 | B · Bench with sheets | A · Open book | C · Table of plates |
|---|---|---|---|
| Cell, whole map | 32 px | 23 px: just under the 24 px floor, so one zoom step before choosing a cell | 32 px |
| Sheet | About 380 px, everything in one column | About 640 px, rulers two by two, room for more quotes | About 360 px, laid on the table |
| Best sheet | b | b, wide | c, with b on its back |
| Tabs | On the edge of the stack | On the edge of the book | Turn the plate over |
| What it needs | Nothing new | Nothing new | Research 10 finished: the plate is the sheet |

**On the phone it is the same in the three:** the whole map fits, but its cells are 15 px, so from far you tap families. Near,
cells are 48 px. The sheet rises from the foot and leaves the chosen cell in sight.

![On the phone](2026-12-25-material-sheet-and-map/phone.webp)

## 6. What you decide

1. **The map:** islands, **territories (recommended)** or open field.
2. **The sheet:** signs, **rulers (recommended)** or plate. Pieces can be mixed.
3. **What places a material:** **how many sources name each family (recommended)**, or PerfuMate's order. With the order,
   the map would say «first, second, third», never a percentage.

If the skeleton is still open, 1 and 3 can be decided anyway. For 2, only C pulls towards the plate.

**Order, once chosen:** the sheet first, because it replaces what exists and needs no new data. Then the map, which needs the
count of sources carried from the master sheet to `v3/datos/` in a batch you approve: today the app only has the
family. Strength × hours, last.

## How it was done, and what was not checked

- Data: `v3/datos/` and `migracion-v3/maestra/maestra.csv` at commit `801d99e`; PerfuMate, from our copy of 2026-10-20.
  The map's layout and its figures come from [`map-layout.py`](2026-12-25-material-sheet-and-map/map-layout.py).
- **These are drawings, not code.** Speed with 509 cells, long names, focus states and a screen reader are untested.
- `transformed` has no votes: it is assigned by rule (V3-118). Its 12 cells have no meaningful centre.
- «Disputed» comes from `disputed_fields`, or from a tie between families. The master sheet has 609 of the 649 common
  materials; the 40 newest are missing and count as «no list of sources».
- Paper, type and colours are the Taller picks used as placeholders, not a visual decision.

## Sources

- User's decisions: `docs-v3/decisiones-v3.md`, V3-38, V3-47, V3-94, V3-104, V3-106, V3-117 to V3-120, V3-142.
- Skeletons: [PR 199](https://github.com/smortenax/perfumeria-app/pull/199). Icons and silhouettes:
  [PR 201](https://github.com/smortenax/perfumeria-app/pull/201). Both open on 2026-12-25.
- Earlier sketches (private): the map, «El taller» and «Nueve conceptos», linked in V3-104.
- Design vault (private): P-VIZ-01, kb-data-01, kb-data-03, accessibility floors.
