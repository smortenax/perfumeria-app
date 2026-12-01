# Encargo para Gemini · lo que falta de los botes del 2026-10-26 (issue #7)

Cómo usarlo: pega **una pregunta cada vez** en Gemini (Deep Research o normal con búsqueda) y guarda cada
respuesta tal cual, con su número, en `respuestas-gemini.md` en esta misma carpeta. Yo leo después cada
enlace y compruebo la frase antes de que entre en una tanda: lo que Gemini diga sin enlace o con una frase que
no esté en la página no entra.

Reglas que van en todas las preguntas (cópialas al principio de la conversación):

> Eres un asistente de documentación de materias primas de perfumería. Para cada dato que des:
> 1) la URL exacta de la página o PDF donde aparece; 2) la frase literal, copiada sin cambiar nada, entre
> comillas; 3) si es un PDF, la página. Si no lo encuentras, escribe «no encontrado» y dónde buscaste.
> No calcules, no deduzcas, no completes con conocimiento general. Un dato de otro producto, otra especie u
> otra forma (aceite ≠ absoluto ≠ tintura) no vale: dilo y no lo des. Responde en una tabla.

---

## P1 · Certificados IFRA y alérgenos de tres bases (3 materiales, como mucho 2 documentos cada uno)

Busca el **certificado IFRA (enmienda 51, si no la 50)** y la **declaración de alérgenos UE o la SDS**, en PDF
público, de estos productos exactos. Vale la casa o cualquier tienda que venda ese mismo producto de esa casa
(Fraterworks, Hekserij, Pell Wall, Perfumer's Apprentice, Perfumer Supply House, Scentspiracy, Creating
Perfume, Perfumiarz, Maese Lab).

| Producto | Casa | Pista |
|---|---|---|
| Clearwood | Firmenich (dsm-firmenich) | CAS 1450625-49-6 / 84238-39-1 |
| Exaltolide Total | Firmenich | pentadecanolida, CAS 106-02-5; ¿qué lleva además «Total»? |
| Shangralide (Oliffac, código 0712) | IFF | confirma también si el código 0712 es el de Shangralide |

Columnas: producto · tipo de documento (IFRA / alérgenos / SDS) · URL del PDF · emisor · página · frase
literal del límite en categoría 4 (o «no restriction») · enmienda.

## P2 · Documentos de Maese Lab (6 productos)

En maeselab.com (o la tienda de Maese Lab), ¿qué documentos descargables (IFRA, alérgenos, SDS, ficha
técnica) publica cada uno de estos productos? Solo la URL del documento y su título; no resumas el contenido.

Clearwood · Exaltolide Total · Aceite esencial de gálbano (origen Turquía) · Tintura de ambreta · Tintura de
cardamomo verde · Tintura de cardamomo villoso (Amomum villosum).

Columnas: producto · URL de la ficha · tipo de documento · URL del documento · «no publica documentos».

## P3 · Uso habitual en el concentrado (6 materiales)

Para cada material, el **uso habitual en el concentrado de perfume** (mínimo, típico o mediana, máximo, en %),
de una fuente que lo diga explícitamente: estadística de Fraterworks («median of … % of the concentrate»),
TGSC («recommendation for … usage levels up to»), la casa, Scentspiracy, PerfumersWorld, Perfumer's
Apprentice, Hekserij.

| Material | Lo que hay que buscar |
|---|---|
| Auranone (Firmenich, base) | cualquier dosis citada |
| Ajenjo, aceite esencial (Artemisia absinthium) | dosis; no de Artemisia vulgaris ni de la tuyona sola |
| Luminide (IFF, CAS 1392321-41-3) | la mediana o el típico (IFF solo da «up to 3 %») |
| Sandalmysore Core (CAS 28219-60-5) | dosis de ese producto; ojo, Hindinol (Takasago) tiene el mismo CAS: dilo si es de Hindinol |
| Tintura de ambreta (semillas de Abelmoschus moschatus) | dosis de la tintura; si solo hay del absoluto o del aceite, dilo y dalo aparte |
| Tintura de cardamomo verde o villoso | igual: de la tintura; la del aceite, aparte y marcada |

Columnas: material · mín. · típico/mediana · máx. · base (concentrado, producto final, sin decir) · URL ·
frase literal.

## P4 · Clearwood: ¿cuál es su uso habitual? (1 material)

Fraterworks da hoy una mediana de 0,311 % del concentrado y un máximo del 6 %; una versión anterior de su
página daba mediana 0,15 % y máximo 0,2 %. ¿Qué dicen otras fuentes (Firmenich, Scentspiracy, Perfumer's
Apprentice, foros técnicos con cita)? Columnas: fuente · mín. · típico · máx. · URL · frase literal.

## P5 · Identidad (4 preguntas cortas; una cada vez)

1. **Ambrarome (Synarome)**: ¿es una base o un absoluto de láudano, o una molécula? Si se vende diluido,
   ¿en qué disolvente y a qué %? (DPG, TEC…). URL y frase de Synarome o de una tienda que lo venda.
2. **Filbertone (Symrise)**: ¿qué isómero o mezcla vende Symrise con ese nombre (E, Z, racémico)? URL y frase.
3. **Opopónax, aceite esencial**: ¿qué CAS corresponde a *Commiphora guidottii* y cuál a *C. erythraea*
   (8021-36-1, 93686-00-1, 100084-96-6)? URL y frase de cada uno.
4. **Sandalmysore Core**: ¿quién lo fabrica y es una molécula (CAS 28219-60-5) o una mezcla? URL y frase.
