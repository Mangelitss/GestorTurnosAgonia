# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Cuadrilleros** (panel `gestor-cofrade`): los responsables de la cuadrilla del tercio. Roles: Admin, Cuadrillero mayor y Cuadrillero, cada uno con sus permisos. Trabajan **casi siempre en el ordenador**: preparan el censo, los tramos, los turnos y las convocatorias con calma, en casa. El móvil es la excepción, pero el panel debe seguir siendo usable en él.
- **Costaleros** (portal `web-costaleros`): unos 130 hermanos del censo. Entran desde el móvil con el código del tercio, sin cuenta. Lo consultan **los días previos**, en casa, para saber su puesto, y **el mismo día, en la calle**: de noche, con prisa, entre tramos o en la citación, para ver cuándo les toca y con quién.

## Product Purpose

Organizar la cuadrilla del Tercio del Santísimo Cristo de la Agonía y María Magdalena (M.I. Mayordomía de Ntro. Padre Jesús Nazareno, Orihuela) y contárselo a cada costalero.

- El panel sustituye al antiguo programa de escritorio en Python: censo, procesiones con sus tramos, cuadrantes de trono y cruz, detección de conflictos, ensayos con lista de asistencia, calendario de convocatorias y licencias de cuadrilleros.
- El portal enseña al costalero lo que se ha publicado: su puesto, su orden procesional tramo a tramo, el cuadrante de su turno, el recorrido y los toques del llamador.

Éxito: el cuadrillero publica un cuadrante sin conflictos que impidan salir, y cada costalero sabe sin preguntar dónde va, cuándo carga y con quién.

## Positioning

Está hecho a la medida de este tercio: sus varas (Izquierda, Centro, Derecha), el reparto por altura de hombro con los algoritmos V y U, los repetidores, la Cruz Guía, los toques de su llamador y sus procesiones de Miércoles y Viernes Santo. No es un gestor genérico de cofradías.

## Operating Context

- Calendario cofrade: ensayos durante la Cuaresma, Miércoles Santo y Viernes Santo, y procesiones extraordinarias.
- Flujo: censo → procesión → tramos → generar turnos → revisar conflictos y hombros → publicar en la web de costaleros → el costalero se busca.
- En la calle: poca luz, una mano ocupada, prisa y a veces mala cobertura. El portal guarda la clave de acceso y el nombre del costalero en el móvil.
- Documentos que salen del panel: PDF del cuadrante, del calendario y de las listas.

## Capabilities and Constraints

- Stack existente: React 18, Vite 5, Tailwind 3.4 y Firebase (Auth y Firestore). Las dos apps comparten la lógica (`@nucleo` → `gestor-cofrade/src/lib`) y la paleta (`gestor-cofrade/tailwind.preset.js`).
- **Privacidad (no negociable):** el censo real nunca se versiona. El portal no lee las colecciones del panel: lee una copia limpia en `/portal/{clave}`, con solo nombres, puestos, tramos y textos; ni alturas, ni hombros, ni teléfonos, ni ids del censo.
- Solo el conflicto rojo (duplicado o hombro equivocado) impide publicar; los demás son avisos.
- Terminología fija: tercio, cuadrilla, cuadrillero, costalero, trono, Cruz Guía, vara, turno, tramo, repetidor (R), hombro, llamador, toque, citación, salida, recogida, mudá.

## Brand Commitments

- Nombre institucional: Tercio del Santísimo Cristo de la Agonía y María Magdalena, de la M.I. Mayordomía de Ntro. Padre Jesús Nazareno de Orihuela.
- Colores del tercio: morado y oro; la Cruz Guía, en plata.
- Voz: **cercana, de tú y sobria** en las dos webs («Búscate», «No soy yo»). Sin tecnicismos, sin chistes, con respeto cofrade y sin solemnidad impostada.

## Evidence on Hand

- `cristo_agonia.JPG`: foto del Cristo, fondo del portal.
- `bandera_tercio_npj.png`: bandera del tercio. `icono.ico`: icono.
- `toques_llamador_npj.html`: textos originales de los toques del llamador (ya pasados al portal).
- `calculo-cirios.html` y `recorrido-procesion/`: material de apoyo del recorrido.
- No hay testimonios, cifras de uso ni capturas de prensa: no deben inventarse.

## Product Principles

1. **Lo del costalero, primero.** En el portal, su puesto y su próxima carga se ven antes que nada; el resto está a un toque.
2. **El dato del censo no sale del panel.** Lo que se publica es lo mínimo para ir en su sitio.
3. **Avisar, no impedir.** El panel señala los conflictos y deja decidir al cuadrillero; solo bloquea lo que haría salir mal la procesión.
4. **El lenguaje de la cuadrilla.** Varas, turnos, tramos y toques con sus nombres de siempre, no con términos de software.

## Accessibility & Inclusion

- Portal pensado para leerse de noche en la calle: texto de 12 px como mínimo, contraste de al menos 4,5:1 sobre morado, zonas táctiles de 44 px o más y la barra de apartados al alcance del pulgar.
- Hay costaleros de todas las edades: frases claras y sin abreviaturas raras.
- Los conflictos se distinguen por icono además de por color.
- Se respeta `prefers-reduced-motion` en las dos webs.
