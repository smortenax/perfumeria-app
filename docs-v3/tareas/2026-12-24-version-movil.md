# La app en el móvil: web instalable, Tauri o una carcasa

*Informe del 2026-12-24 (investigación 11 de la lista). No cambia código ni datos. Parte de `docs/a-futuro.md`, parte 4 («Móvil, Android e iOS, con la misma base»).*

> **Decidido por el usuario el 2026-12-24,** en la tarjeta «¿Qué camino sigue la app de perfumes en el móvil?»: **«Web instalable, con arreglos»** («Sin tienda ni cuota. Las etiquetas del iPhone se imprimen luego en el PC y se dicta con el teclado.»). Es la opción A. Los arreglos van en otra tarea; falta su número V3-n, que se pone al hacerlos.

## En corto

**Recomiendo quedarse con la web instalable que ya tienes y no usar Tauri.** Tu móvil es un iPhone (P22, `docs/interrogatorio.md`). Los datos y las fórmulas funcionan sin red. Lo que falla en el iPhone son dos cosas: **la P15 no imprime** y **el dictado no es de fiar con la app instalada**. Las dos tienen salida sin pasar por una tienda de apps.

| En el iPhone | Web instalable (hoy) | Tauri 2 | Carcasa Capacitor |
|---|---|---|---|
| Abrir y formular sin red | Sí, ya hecho | Sí, rehaciendo la sincronización | Sí, cambiando la base local |
| Imprimir en la P15 | **No**; con una cola, desde el PC | Sí, reescribiendo la conexión | Sí, reescribiendo la conexión |
| Dictado propio de la app | **Dudoso**; el del teclado, sí | Sí, con un plugin | Sí, con un plugin que admite tus palabras |
| Actualizarse | Sola, al publicar | Recompilar y repartir | Recompilar y repartir |
| Mac y cuota de Apple | No | Sí | Sí |

## 1 · Lo que ya hay, probado

Compilé la app y la abrí en Chromium a tamaño de iPhone (390 × 844), con los 649 materiales comunes. Después apagué el servidor y corté la red. Abrió Inicio, Materiales y el banco. Pesé tres materiales sin red, recargué y las tres pesadas seguían ahí.

![Inicio, Materiales, banco y etiquetas, abiertos sin conexión](2026-12-24-version-movil/hoy-sin-conexion.png)

*Capturas reales de la app, sin conexión, con una cuenta de demostración.*

**Lo que esta prueba no dice:** es Chromium imitando un iPhone, no Safari. Tampoco prueba la subida al volver la red ni una sesión caducada. Eso se mira en tu iPhone (apartado 6).

Se ven también tres roces de diseño:
- En la barra de abajo, «Formulation» y «Evaluations» se parten a media palabra.
- En el banco, la casilla del peso queda por debajo de la primera pantalla: antes van la cabecera, dos filas y media de botones y la ayuda del dictado.
- El botón de dictar sale siempre, porque el navegador dice que sabe dictar aunque luego no pueda.

## 2 · Sin conexión

**En la web instalable:**
- La app entera se guarda al entrar: 43 archivos, 9,8 MB (salida de `vite build`, 2026-12-24). La primera vez hace falta red (V3-9).
- En Safari la copia va en OPFS (`v3/src/db/local/storage.ts`), que es lo que PowerSync recomienda para Safari e iOS ([documentación][ps-web]).
- Safari borra lo guardado por una web tras 7 días de uso sin tocarla, pero WebKit exime a las webs añadidas a la pantalla de inicio ([WebKit][itp]). **Por eso hay que instalarla, no abrirla en una pestaña.**
- Aun así, iOS puede borrar datos si falta espacio. Una web puede pedir almacenamiento persistente, y WebKit lo valora mejor si está instalada ([WebKit][storage]). La app no lo pide hoy: es una mejora pequeña. Lo ya sincronizado está en Supabase; lo que se perdería es lo que aún no hubiera subido.

**En Tauri,** el plugin de PowerSync está en alfa (0.0.7) y solo conecta desde Rust ([README][ps-tauri]). Habría que rehacer la conexión con Supabase, hoy en TypeScript. **En Capacitor,** el SDK está en beta (0.10.3), usa SQLite nativo y envuelve el SDK web que ya usas ([README][ps-cap]).

## 3 · La impresora P15

**Desde la web, solo en Chrome, Edge u Opera de ordenador y en Chrome de Android.** Safari en iPhone no tiene Web Bluetooth, ni WebUSB ni Web Serial ([datos de MDN][bcd], con Safari 27.3). No es cuestión de esperar: WebKit cerró la petición el 2 de diciembre de 2025 con la postura «oppose» ([WebKit][wk-bt]). Chrome en el iPhone tampoco sirve, porque usa el mismo motor.

**Meter la web en una carcasa no basta.** El navegador interno de iOS y el de Android tampoco tienen Web Bluetooth ([datos de MDN][bcd]). Con Tauri o Capacitor se aprovecha el dibujo de la etiqueta y el formato de la P15, pero la conexión se reescribe con un plugin: [`tauri-plugin-blec`][blec] o [`@capacitor-community/bluetooth-le`][cap-ble]. No he encontrado a nadie que lo haya probado con una P15 en iPhone.

Salidas para el iPhone sin carcasa, de más a menos recomendable:

1. **Una cola que se imprime en el PC.** En el iPhone tocas «Print later on the computer»; al abrir la app en Chrome, junto a la P15, salen las pendientes. Hoy las etiquetas guardadas viven solo en cada navegador (`labelJobs`, `v3/src/storage.ts`), así que hace falta una tabla nueva que se sincronice. Toca una decisión tuya pendiente: el 24 de noviembre pediste que las etiquetas no se mezclaran con los datos de la app (`2026-12-03-mejoras-pendientes.md`, H).
2. **Probar Bluefy,** un navegador para iPhone que sí ofrece Web Bluetooth a las páginas ([App Store][bluefy]). Tu página de etiquetas no necesita cuenta, así que se prueba sin tocar código. Depende de un tercero y no sé si funciona con la P15.
3. **Compartir la etiqueta como imagen** y abrirla en la app Marklife, que imprime imágenes ([App Store][marklife]). Safari permite compartir archivos ([datos de MDN][bcd]). Sin confirmar: si Marklife aparece en el menú de compartir y si respeta los puntos exactos; quizá haya que guardar en Fotos e importar.

![Maqueta de la cola de etiquetas](2026-12-24-version-movil/maqueta-cola-etiquetas.png)

## 4 · El dictado

- **En el PC con Chrome:** sigue como está. Es el único sitio donde la app puede dictar en el propio equipo y dar peso a los nombres de tus materiales: `processLocally` desde Chrome 139 y `phrases` desde el 142, ninguno en Chrome de Android ni en Safari ([datos de MDN][bcd]).
- **En una pestaña de Safari:** existe desde iOS 14.5 ([datos de MDN][bcd]), sin el peso de tus nombres.
- **Con la app instalada en el iPhone:** Apple dijo en 2021 que no estaba disponible ahí, y no encuentro que se haya arreglado ([fallo 225298 de WebKit][wk-sr]). Hay informes sueltos de que a veces arranca. **No contaría con él.**
- **La salida:** el micrófono del teclado de iOS, que escribe en cualquier casilla. La app ya sabe interpretar frases (`lib/spoken.ts`, `lib/vocabulary.ts`): bastaría una casilla «di material, frasco y peso» que pase el texto por ahí. Pierdes el manos libres: hay que tocar el micrófono.
- **En una carcasa** sí hay manos libres. [`@capgo/capacitor-speech-recognition`][capgo] admite una lista de palabras tuyas y reconocer en el móvil si está disponible. [`tauri-plugin-stt`][stt] reconoce en el móvil, pero en su código (0.3.1) no hay lista de palabras.

Sin red, el dictado no está garantizado en ningún móvil. Lo seguro es escribir.

## 5 · Lo que cuesta una app nativa

- **iPhone:** compilar exige macOS con Xcode ([Tauri][tauri-pre]) y tú trabajas en Windows. Se puede alquilar un Mac por minutos en GitHub Actions, a 0,062 $ el minuto según su [página de precios][gha].
- **Cuota de Apple:** 99 $ al año ([Apple][apple-fee]). Sin pagar, la app caduca a los 7 días y hay que reinstalarla ([Apple][apple-free]). Por TestFlight, cada versión dura 90 días ([Apple][testflight]).
- **Android:** cuenta completa, 25 $; las cuentas limitadas para aficionados son gratis, con un tope de dispositivos ([Google][android]).
- **Choca con lo decidido:** V3-8 («no hay que encargarse de versiones y launchers o app stores») y la regla R6 de `v3/CLAUDE.md` («Nada de Tauri»).

El `src-tauri/` de la raíz es de la v2 y solo tiene configurada una ventana de escritorio. No adelanta trabajo para el móvil.

## 6 · Opciones

**A · Web instalable, tapando los huecos (recomendada).** Sin tienda, sin cuota y sin segunda versión que mantener. En este orden:
1. Prueba en tu iPhone (abajo).
2. Arreglos pequeños: barra inferior, peso visible en el banco, almacenamiento persistente, y casilla para el dictado del teclado cuando el de la app no arranque.
3. La cola de etiquetas, si de verdad etiquetas lejos del PC.

**B · Web, más una carcasa Capacitor para el iPhone.** Imprime en la P15 y dicta con manos libres. Cuesta la cuota, el Mac alquilado, reescribir la conexión de la impresora y repartir versiones. **Tiene sentido si, tras usar A, imprimir o dictar desde el iPhone te sigue haciendo falta cada semana.** Los mismos archivos web irían dentro, así que elegir A no cierra esta puerta.

**C · Tauri en Android e iOS.** Lo mismo que B con más riesgo: la sincronización está en alfa y se conecta desde Rust. Solo ganaría a B si quisieras además volver a un programa de Windows.

**D · Dejarlo como está.** Sirve para consultar y catar. El banco en el móvil queda incómodo y el botón de dictar puede fallar.

### La prueba en tu iPhone, unos minutos

1. En Safari, abre <https://perfumeria-v3.srpa.workers.dev>, «Compartir» → «Añadir a pantalla de inicio», ábrela desde ahí y entra. Espera a ver tus materiales.
2. Modo avión, cierra la app y vuelve a abrirla. ¿Salen tus fórmulas? Añade una nota a una fórmula de prueba.
3. Quita el modo avión. ¿Aparece la nota en el PC?
4. En el banco, toca «Dictate» y di un material. ¿Oye algo o da error?
5. Opcional: instala Bluefy, abre <https://perfumeria-v3.srpa.workers.dev/etiquetas.html> y prueba a conectar la P15.

## 7 · Lo que tienes que decidir

1. **El camino:** decidido, A (arriba).
2. **Dónde vive la cola de etiquetas.** La opción elegida la incluye; falta decir dónde se guarda. Recomiendo una tabla sincronizada, aparte de fórmulas y materiales, por lo que pediste el 24 de noviembre.
3. **Cuándo.** V3-68 dejó «el banco en el movil mas adelante». Recomiendo empezar por la prueba y los arreglos pequeños, y dejar la cola para después.

## 8 · Fuentes y hasta dónde llegan

**Leído directamente:** el código de este repo; los datos de MDN y los paquetes de PowerSync, Tauri y Capacitor, descargados de npm y crates.io; la postura de WebKit sobre Bluetooth; las tres páginas de Apple.

**Leído solo a través del buscador,** porque la red de esta sesión no deja abrir la página: WebKit (borrado a los 7 días, almacenamiento y fallo 225298), documentación de PowerSync y de Tauri, App Store, precios de GitHub y Google. El precio de GitHub y el tope de Android conviene mirarlos otra vez antes de pagar.

[ps-web]: https://docs.powersync.com/client-sdks/reference/javascript-web
[ps-tauri]: https://www.npmjs.com/package/@powersync/tauri-plugin
[ps-cap]: https://www.npmjs.com/package/@powersync/capacitor
[itp]: https://webkit.org/tracking-prevention/
[storage]: https://webkit.org/blog/14403/updates-to-storage-policy/
[bcd]: https://www.npmjs.com/package/@mdn/browser-compat-data/v/8.1.14
[wk-bt]: https://github.com/WebKit/standards-positions/issues/570
[wk-sr]: https://bugs.webkit.org/show_bug.cgi?id=225298
[blec]: https://crates.io/crates/tauri-plugin-blec
[cap-ble]: https://www.npmjs.com/package/@capacitor-community/bluetooth-le
[capgo]: https://www.npmjs.com/package/@capgo/capacitor-speech-recognition
[stt]: https://crates.io/crates/tauri-plugin-stt
[bluefy]: https://apps.apple.com/app/id1492822055
[marklife]: https://apps.apple.com/us/app/marklife/id1540535142
[tauri-pre]: https://v2.tauri.app/start/prerequisites/
[gha]: https://docs.github.com/en/billing/reference/actions-runner-pricing
[apple-fee]: https://developer.apple.com/help/account/membership/program-enrollment/
[apple-free]: https://developer.apple.com/support/compare-memberships/
[testflight]: https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/
[android]: https://android-developers.googleblog.com/2026/03/android-developer-verification.html
