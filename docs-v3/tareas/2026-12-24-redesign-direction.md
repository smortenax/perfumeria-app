# Redesign direction: what is decided, three skeletons and the order of screens

*2026-12-24. Research no. 8 of the list the user launched («Todas»). It changes no code and no data. Written in
English (S-52), with the user's words as said. What is not a quote is a proposal of this session.*

**Short answer.** The direction is mostly decided already: four areas, light paper, tabs that work, a map of
materials and a notebook for strips. What was missing is the skeleton that joins those pieces. Of the three below,
**B, the bench with sheets, is recommended**, and the work should go in this order: shell, bench, your formulas,
Codex, Notebook, Drawers, finished perfumes, and the visual finish last.

![The bench today and in the three skeletons](2026-12-24-redesign-direction/bench-today-and-three.webp)

These are skeletons: they show where each thing goes. The paper, the type and the plain discs are placeholders. The
masses and percentages of the formula are those of an example formula; the rest of the figures in the drawings
(usual use, needles, drops, quotes, versions) are filler and must not be read as data.

## 1. What is already decided

| What | The user's words | Where |
|---|---|---|
| A workshop, not a laboratory | «"artesano de los olores" antes que como un señor de un laboratorio»; «inspiracion, comfort y curiosidad. frustracion la que no» | V3-104 |
| Four areas: Organ, Codex, Drawers, Notebook | The user picked option A: «A, y monta el selector con esos tokens» | V3-106 |
| Formulation matters most | «lo mas especial tendrai que ser la formulacion, la adicion de los materiales en la formula el cierre de una formula como perfume, las versiones» | V3-104 |
| Skeleton first, visuals after | «decidiremos el esqueleto y luego veré cómo hacemos que los visuales estén a la altura» | V3-104 |
| No function gets lost | «se tiene que diseñar con todas las funciones de la actual o decidir si se quitan y por que» | V3-104 |
| The page must have shape | «si entre cirreo los ojos todo se ve como un cuadrado blanco con letra borrosa, eso es un error de diseño» | V3-104 |
| Real details only if they work | «la parte que sobresale es la TAB para leer la nota, guiños funcionales no forzados» | V3-104 |
| The sheet fits on one desktop screen | «deberia estar evidente en una pagina de ordenador sin deslizar hacia abajo» | V3-104 |
| A map of materials by family | «lo de seleccion del material ahora esta muy bien» | V3-104, third round |
| The notebook is for strips | «en la izquierda añades los materiales y en la derecha todo lo que tienes por rellenar» | V3-106 |
| The bench in 25 / 45 / 30, composition 25 % larger | «lo de composición … 25% más grande»; «launchpad de añadir cosas a la izquierda» | V3-136 |
| Drawers stays as it is | «yo dejaría la parte de diluciones tal como está» | `estado.md`, V3-124 entry |

From the nine concepts the user liked **pieces, not whole concepts** (V3-106): stacked sheets with side tabs, areas as
numbered cards, the album of plates with a family band and dotted outlines for what is not found, dilutions stacked
behind, and the open book with leather tabs. Dark screens are out: no image of the night board got a «Sí» (V3-104).

## 2. The published app against that

Seen on 2026-12-24 at commit `801d99e`, the one on the web («Publicar v3» in green). The web asks for an account, so
the same commit was run locally with example data from the common catalogue. **There is no data of the user in the
images**, and the IFRA verdicts in them come from the example.

![The app today, desktop](2026-12-24-redesign-direction/today-desktop.webp)
![The app today, phone](2026-12-24-redesign-direction/today-mobile.webp)

| Decided | Today | Gap |
|---|---|---|
| Four areas | Six sections (Home, Materials, Dilutions, Formulation, Evaluations, Labels), plus the open bench and the shopping list | The menu follows the database, not the workshop |
| Composition in the centre | At 1440 × 900 its title starts at 626 px and the first material at 741 px; the history covers the foot. **1 of 24 materials is fully visible**, the second is cut | The biggest gap, on the screen that matters most |
| Composition 25 % larger | Material names at 14 px | The left pad of V3-136 is live; the larger type is not |
| Sheet on one screen | Rockrose labdanum takes 2,884 px, 3.2 screens | The top is right (family, strength, duration, note); below, all cards weigh the same |
| Materials as a map or album | A list of 649 cards, 33,123 px long, with eight action buttons before the search | It starts with chemical names, not with smells |
| Shape when you squint | Pale boxes of one tone on every screen | See the test below |
| Notebook with batches | A session and separate pages per strip | You leave the list to fill in a strip |
| Phone | Six entries at the foot; «Formulation» and «Evaluations» break in two, and the bench pill covers content | Four areas fit |

Measured with Playwright: 1440 × 900 on desktop, 390 × 844 on the phone.

**A bug found on the way:** in Formulation at 1440 px, the names in the list wrap one word per line and overlap the IFRA
badge (fourth image above). It does not need the redesign to be fixed.

## 3. The squint test

The user's own test, applied to the bench: the four images, blurred the same.

![Squint test](2026-12-24-redesign-direction/squint-test.webp)

Today only loose spots remain. In A two pages remain, in B three zones with the composition as the light centre, and in
C an even grid in which nothing leads.

## 4. Three skeletons

The same five screens and the same data in each.

### A · The open book

![A, desktop](2026-12-24-redesign-direction/skeleton-a.webp)
![A, phone](2026-12-24-redesign-direction/skeleton-a-mobile.webp)

The whole app is a book: what you choose on the left page, its detail on the right one, areas as leather tabs.
**For:** the calmest, one rule for every screen, perfect for the Notebook. **Against:** every screen is cut in two equal
halves. The bench loses the 25 / 45 / 30 of V3-136, the map becomes small and the Drawers table loses its columns.

### B · The bench with sheets (recommended)

![B, desktop](2026-12-24-redesign-direction/skeleton-b.webp)
![B, phone](2026-12-24-redesign-direction/skeleton-b-mobile.webp)

The piece you work on is always in the centre and largest: the composition, the map, the bottles or the open notebook.
What you pick from is on the left. What the app says about it is on the right, on stacked sheets whose edge is the tab.
On the phone, the stack rises from the foot. **For:** it keeps V3-136, gives the map room, leaves the Drawers table as
it is, and has room for the liked pieces: numbered areas, the album as the second view of the Codex, the open book for
the Notebook. **Against:** the bench is still dense, and the side tabs are read vertically.

### C · The table of plates

![C, desktop](2026-12-24-redesign-direction/skeleton-c.webp)
![C, phone](2026-12-24-redesign-direction/skeleton-c-mobile.webp)

Everything is a card: materials, bottles, formulas with their versions behind, strips. **For:** the most of a game and
of a collection; the 24 materials fit at once. **Against:** masses are no longer in a column, so comparing and checking
is slower; the usage arc does not fit in the card; it is the furthest from today's code.

### Side by side

| At 1440 × 900 | Today | A | B | C |
|---|---|---|---|---|
| Where the first material starts | 741 px | 132 px | 195 px | 232 px |
| Materials fully visible, of 24 | 1 | 16 | 16 | 24 |
| On the phone (390 × 844) | 0 | 14 | 9, with the add bar in view | 16 |
| Respects V3-136 (25 / 45 / 30) | pad only | no | yes | no |
| Drawers table untouched | yes | loses columns | yes | becomes cards |
| Usage arc per material | yes | yes | yes | no |

The skeletons were measured on the drawing, so they are a ceiling: real warnings, long names and focus states will take
some room. Today's rows also carry a second line with the IFRA margin, which A and B reduce to a short figure.

## 5. Where each function goes in B

| Today | In B | Why |
|---|---|---|
| Home | **Removed as a screen.** Last formula and IFRA to look at: Organ. Open strips and queue: Notebook. Running low: Drawers | It only repeats what the areas hold. The app opens where you left it |
| Materials: list, search, filters, own and common | Codex: Map, Album, List, «Mine only» | Same data, three views |
| Palette, import, export, print | Codex, in one menu | They fill two rows before the search |
| Formulation: benches, plans, accords, finished perfumes, versions | Organ, first screen | Versions on the right-hand stack |
| Four large figures and the bottle strip | «At a glance» on the right | They push the composition down about 170 px |
| Add bar, usage ruler, dictation | On top of the composition, one block | They act on it |
| Left pad | Left, full height | V3-136 |
| Composition: units, by note, `+`, IFRA margin, usage arc | Centre | |
| IFRA, summary, distribution, blotter, ceilings | Right-hand stack | IFRA always on top |
| Notes, intention | «Notes» sheet | |
| History, undo, corrections | Strip at the foot, visible; undo beside it | |
| Plan | Button that opens the plan in the left column | V3-139 |
| Remove weight, continue in a new formula, export, marks, labels | «⋯» menu | *Remove weight* may deserve a place next to undo |
| «Odour map», reserved and empty | **Removed from the bench** | The map lives in the Codex |
| Dilutions: bottles, add & weigh, labels | Drawers, unchanged | «tal como está» |
| Labels and shopping list as sections | Tabs in Drawers | Both are about bottles |
| Evaluations: session, queue, evaluated, legacy | Notebook: batches on the edge, times underlined | V3-106 and the pick of underlined tabs |
| Account, sync, sign out | Foot of the menu | |

## 6. Order of work

Merging into `main` publishes (V3-99), so each step has to leave a usable app. Proposal: a switch in the account menu,
off at first, that turns the new shell on, and is removed at the end.

| # | Screen | What it includes | Needs first |
|---|---|---|---|
| 1 | **Shell** | Four areas, phone bar, stacked sheets, where Home, Labels and Shopping go | The choice of skeleton |
| 2 | **Bench** | Composition on top, 25 % larger, right-hand stack, history at the foot | PR #163 (scale of the arc) and #190 (take a formula out of its bottle), both open and both on the bench |
| 3 | **Your formulas** | Benches, list, versions | Nothing. The overlap bug can be fixed now |
| 4 | **Codex** | Sheet first, then map, then album | Research 9 (sheet and map) and 10 (icons, silhouettes, what replaces the orb) |
| 5 | **Notebook** | Batches as spreads, strips on the left, times as tabs | Two answers still open in V3-106: which times, and what is filled in |
| 6 | **Drawers** | New shell only; the table does not change | Nothing |
| 7 | **Finished perfumes** | Sealing a formula, the recipe book scaled to millilitres | Whether sealing locks the formula for good |
| 8 | **Visual finish** | Type sizes, textures, icons, ornament | Images picked by the user, and the retouch on the running app (vault D-0019) |

The bench goes second because it is where the gap is largest and where the user says the care must go. The Codex waits for
9 and 10, so those two can work while 1 to 3 are built. Drawers is late because it already works.

**What research 9 and 10 can take as fixed** if B is chosen: on desktop the sheet is a right-hand stack about 370 px wide with
three tabs (Summary, Notes, Pairs & uses), next to a map about 880 px wide; on the phone it rises from the foot. Icons must read
at 24 px in a row and about 60 px on a sheet, in ink; hue is only for families (vault D-0008).

## 7. What the user decides

1. **The skeleton now:** A, B (recommended) or C. Pieces can be mixed: «digo que me gusta de cada y asi se va acotando».
2. **Later, one at a time, when their screen comes:** whether Home goes away (step 1), where *Remove weight* goes (step 2), the times
   and fields of the Notebook (step 5), whether sealing locks (step 7).

If nothing is chosen, research 9 and 10 have to draw the sheet without knowing how wide it is.

## Sources

- User's decisions: `docs-v3/decisiones-v3.md`, V3-96, V3-99, V3-104, V3-106, V3-124, V3-136, V3-139; `docs-v3/estado.md`.
- Design vault (private): style profile `style-perfumeria-taller` (draft), D-0008, D-0010, D-0019 and the taste brief of 2026-11-20.
- The user's mockups (private): «Nueve conceptos», «Tres órganos», «El taller», the map and the token picker, linked in V3-104 and V3-106.
- The app: `v3/` at `801d99e`, own captures and measurements of 2026-12-24.
