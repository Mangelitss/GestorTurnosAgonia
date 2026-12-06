---
name: Gestor de Turnos · Cristo de la Agonía
description: Panel del cuadrillero y portal del costalero del Tercio de la Agonía, dos salas de la misma casa.
colors:
  morado: "#4F1243"
  morado-light: "#7a1b67"
  morado-dark: "#2a0a23"
  morado-deep: "#1a0514"
  morado-black: "#0c0209"
  oro: "#D1B514"
  oro-dark: "#97820B"
  oro-pale: "#f0d878"
  oro-light: "#e8d08c"
  oro-suave: "#d4bd7a"
  oro-apagado: "#b9a46a"
  oro-texto: "#766509"
  crema: "#f4ead8"
  crema-suave: "#cbbfa9"
  plata-100: "#e6e8ec"
  plata-200: "#cfd3da"
  plata-500: "#6b7380"
  plata-700: "#424852"
  plata-800: "#30353d"
  mesa: "#f1f5f9"
  papel: "#ffffff"
  tinta: "#1e293b"
  tinta-suave: "#64748b"
  linea: "#e2e8f0"
typography:
  portal-titulo:
    fontFamily: "Cinzel, Georgia, serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.06em"
  portal-puesto:
    fontFamily: "Cinzel, Georgia, serif"
    fontSize: "clamp(24px, 8vw, 30px)"
    fontWeight: 600
    lineHeight: 1
  portal-prosa:
    fontFamily: "EB Garamond, Georgia, serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.45
  portal-etiqueta:
    fontFamily: "Open Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    letterSpacing: "0.05em"
  panel-titulo:
    fontFamily: "Georgia, Cambria, serif"
    fontSize: "30px"
    fontWeight: 700
    lineHeight: 1.2
  panel-seccion:
    fontFamily: "Georgia, Cambria, serif"
    fontSize: "18px"
    fontWeight: 700
  panel-cuerpo:
    fontFamily: "Segoe UI, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  panel-etiqueta:
    fontFamily: "Segoe UI, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 700
    letterSpacing: "0.025em"
rounded:
  folio: "2px"
  chip: "9999px"
  control: "12px"
  tarjeta: "16px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "20px"
  xl: "32px"
components:
  panel-boton-oro:
    backgroundColor: "{colors.oro}"
    textColor: "{colors.morado-dark}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
  panel-boton-oro-hover:
    backgroundColor: "{colors.oro-dark}"
    textColor: "{colors.morado-dark}"
  panel-boton-morado:
    backgroundColor: "{colors.morado}"
    textColor: "{colors.papel}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
  panel-boton-ghost:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
  panel-tarjeta:
    backgroundColor: "{colors.papel}"
    rounded: "{rounded.tarjeta}"
    padding: "24px"
  panel-campo:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
  panel-chip:
    rounded: "{rounded.chip}"
    padding: "2px 10px"
  portal-boton-oro:
    backgroundColor: "{colors.oro}"
    textColor: "{colors.morado-black}"
    rounded: "{rounded.folio}"
    height: "48px"
    padding: "0 20px"
  portal-boton-linea:
    textColor: "{colors.oro-light}"
    rounded: "{rounded.folio}"
    height: "48px"
  portal-campo:
    backgroundColor: "{colors.morado-black}"
    textColor: "{colors.crema}"
    rounded: "{rounded.folio}"
    height: "50px"
    padding: "0 16px"
  portal-folio:
    backgroundColor: "{colors.morado-deep}"
    textColor: "{colors.crema}"
    rounded: "{rounded.folio}"
  portal-barra-apartados:
    backgroundColor: "{colors.morado-black}"
    textColor: "{colors.oro-apagado}"
    height: "60px"
---

# Design System: Gestor de Turnos · Cristo de la Agonía

## Overview

**Creative North Star: "La casa de hermandad"**

Dos salas de la misma casa. El **panel del cuadrillero** es la mesa de trabajo: clara, ordenada, papel blanco sobre una mesa gris perla, con el morado del tercio en el menú lateral y el oro reservado para la acción principal. Se usa casi siempre en el ordenador y durante ratos largos, así que manda la legibilidad de tablas y cuadrantes. El **portal del costalero** es la sacristía de noche: un folio morado opaco con doble filete dorado, la foto del Cristo solo en la portada y en los márgenes, letra de imprenta antigua para los títulos y Garamond para la prosa. Se lee en el móvil, en la calle y con prisa.

Las dos salas comparten la misma paleta (`gestor-cofrade/tailwind.preset.js`) y la misma lógica, y cambian de luz: el panel trabaja a la luz del día; el portal, a la luz de una vela. El oro siempre señala lo importante: la acción principal en el panel y, en el portal, tu puesto y tu nombre.

Rechazado de forma explícita: el aspecto de app genérica (tarjetas iguales con icono, degradados de moda, look de plantilla SaaS) y los colores fuera de la paleta como color de marca.

**Key Characteristics:**
- Morado, oro y crema; plata solo para la Cruz Guía.
- Panel claro y denso; portal oscuro, sereno y con mucho aire.
- Jerarquía con tonos sólidos, nunca con opacidad del texto.
- Movimiento lento y sin rebotes, como el paso de un trono.
- El lenguaje de la cuadrilla en cada rótulo: vara, turno, tramo, toque.

## Colors

Una paleta litúrgica de morado de Pasión y oro viejo, con crema como papel y plata como orfebrería de la cruz.

### Primary
- **Morado de Pasión** (morado): menú lateral del panel, botón secundario fuerte, títulos de sección en el panel y bandas del trono en los cuadrantes. En el portal, la banda TRONO.
- **Morado de sacristía** (morado-deep): fondo del folio del portal. Opaco: la foto no se ve a través del contenido.
- **Morado de noche** (morado-black): campos, cartelas, celdas del cuadrante y barra inferior del portal.

### Secondary
- **Oro viejo** (oro): botón principal en las dos webs, tu puesto resaltado en el cuadrante, marca de la pestaña activa.
- **Oro pálido** (oro-pale) y **Oro claro** (oro-light): títulos y acentos sobre morado.
- **Oro suave** (oro-suave) y **Oro apagado** (oro-apagado): texto secundario y etiquetas sobre morado, en ese orden de importancia.
- **Oro de tinta** (oro-texto): el único oro que se usa como texto sobre blanco (enlaces del panel).

### Tertiary
- **Plata de orfebrería** (plata-100 a plata-800): todo lo de la Cruz Guía: cabecera del cuadrante de cruz, chips de turno de cruz y la pieza en las leyendas.

### Neutral
- **Crema de papel** (crema): texto principal del portal. **Crema velada** (crema-suave): prosa secundaria del portal.
- **Mesa** (mesa): fondo de página del panel. **Papel** (papel): tarjetas, tablas y campos del panel.
- **Tinta** (tinta) y **Tinta suave** (tinta-suave): texto principal y secundario del panel. **Línea** (linea): bordes y divisores del panel.

### Named Rules
**The Solid Tone Rule.** El texto marca su jerarquía con tonos sólidos medidos a 4,5:1 o más sobre su fondo (crema → oro-light → oro-suave → oro-apagado sobre morado; tinta → tinta-suave sobre blanco). Nunca `text-oro-light/50`.

**The One Meaning Rule.** Cada color de señal significa una sola cosa. Rojo: duplicado u hombro equivocado (impide publicar). Naranja: tramos seguidos. Amarillo: repite trono. Azul cielo: repite cruz. Verde: trono y cruz. Por eso la Cruz Guía es plata, y no azul.

**The Palette Is the Brand Rule.** Azules, verdes y ámbar existen solo como estado (conflictos, avisos, éxito). Nunca como color de marca, de fondo de sección o de decoración.

## Typography

**Portal:** Cinzel para títulos y botones; EB Garamond para la prosa y las fechas; Open Sans para etiquetas, datos y nombres en el cuadrante.
**Panel:** Georgia para títulos; la sans del sistema (Segoe UI) para todo lo demás.

**Character:** En el portal, capitales romanas de lápida y un Garamond de libro de reglas: la voz de la Mayordomía, pero cercana. En el panel, una serif clásica solo en los títulos y una sans de herramienta para trabajar.

### Hierarchy
- **Puesto del costalero** (portal-puesto): «Trono · Turno A» en la ficha. Es lo más grande del portal y solo hay uno por pantalla.
- **Título** (portal-titulo, panel-titulo): nombre de la procesión en el portal; título de página en el panel.
- **Sección** (panel-seccion): «Lo siguiente», «Censo», cabeceras de tarjeta.
- **Prosa** (portal-prosa): avisos, notas, tener en cuenta y normativa. Mínimo 16 px en el portal.
- **Cuerpo** (panel-cuerpo): tablas, formularios y listas del panel.
- **Etiqueta** (portal-etiqueta, panel-etiqueta): rótulos de campo, horas, cabeceras de tabla. En mayúsculas con algo de espaciado.

### Named Rules
**The 12-Pixel Floor Rule.** Ningún texto baja de 12 px en ninguna de las dos webs. Los nombres del cuadrante del portal van a 13 px.

**The No Eyebrow Rule.** No hay rótulos pequeños encima de un título. El título habla solo; si hace falta contexto, va en la misma línea o debajo.

## Layout

- **Panel:** menú lateral morado de 256 px (plegable a 84 px), contenido en tarjetas blancas sobre la mesa gris. Rejillas de 1 columna en móvil, 2–3 en escritorio (`lg:grid-cols-3` en Inicio). En pantallas estrechas las tablas anchas se convierten en listas (censo en fichas, calendario en agenda) y el trono muestra una vara cada vez con un selector.
- **Portal:** una sola columna de 576 px como máximo (el folio), centrada sobre la foto. Cabecera grande solo en la portada; ya dentro, una línea de 48 px. La barra de apartados (Lo mío, Cuadrante, Recorrido, Toques) va fija abajo, al alcance del pulgar, con zonas de 60 px de alto.
- **Ritmo:** secciones del portal con 16 px de margen lateral (28 px en pantallas anchas) y 20 px arriba y abajo. Más aire encima de un título que debajo.
- **Cuadrante del portal:** una sola rejilla con una fila por puesto, numerada, para que el puesto 2 de cada vara quede a la misma altura.

## Elevation & Depth

El panel usa sombras suaves y tintadas de morado para separar el papel de la mesa; el portal no usa sombras para elevar, sino **filetes**: líneas doradas finas, dobles, como en un documento de hermandad.

### Shadow Vocabulary
- **Suave** (`0 1px 2px rgba(42,10,35,0.04), 0 2px 8px rgba(42,10,35,0.05)`): tarjetas del panel en reposo.
- **Elevada** (`0 4px 10px rgba(42,10,35,0.06), 0 12px 28px rgba(42,10,35,0.12)`): tarjeta del panel al pasar el ratón.
- **Folio** (`0 0 0 1px rgba(209,181,20,0.45), 0 0 0 4px rgba(12,2,9,0.55), 0 0 0 5px rgba(209,181,20,0.22), 0 24px 60px rgba(0,0,0,0.55)`): el doble filete del portal y su sombra sobre la foto.
- **Cartela** (`inset 0 0 0 1px rgba(209,181,20,0.4), inset 0 0 0 4px rgba(12,2,9,0.6), inset 0 0 0 5px rgba(209,181,20,0.14)`): recuadro con filete interior para la ficha y el cuadrante.

### Named Rules
**The Fillet Not Shadow Rule.** En el portal la profundidad la dan los filetes dorados y el contraste de morados, no las sombras.

## Shapes

- **Panel:** esquinas amables. Botones y campos a 12 px, tarjetas a 16 px y chips en píldora.
- **Portal:** esquinas casi rectas (2 px), como un folio o una cartela; solo los chips de turno y los números del recorrido son redondos.
- Los bordes son completos o no son: un recuadro lleva borde por los cuatro lados o un fondo tintado, nunca una barra en un solo costado.

## Components

### Buttons
- **Panel, principal (oro):** oro con texto morado oscuro; al pasar el ratón, oro oscuro. Sube 1 px al pasar y se encoge a 0,96 al pulsar.
- **Panel, morado:** acción fuerte secundaria (Regenerar, Guardar). **Ghost:** blanco con borde gris, para herramientas.
- **Portal, oro:** Cinzel en mayúsculas sobre un degradado de oro vertical, 48 px de alto. **Línea:** borde dorado y texto oro claro. **Discreto:** Open Sans de 13 px con borde fino, para «No soy yo» y acciones menores.
- **Foco:** contorno morado claro en el panel; contorno oro pálido en el portal y sobre cualquier fondo morado.

### Chips
- **Panel:** píldora con fondo tintado y texto del mismo tono (estado de publicación, conflictos, roles).
- **Conflictos:** cada tipo lleva su icono además de su color (triángulo, repetir, cruz, copiar, avanzar).

### Cards / Containers
- **Panel:** tarjeta blanca de 16 px de radio, borde gris muy claro y sombra suave; 16–24 px de relleno.
- **Portal:** cartela sobre morado de noche con filete interior; el folio es el único contenedor de página.

### Inputs / Fields
- **Panel:** blanco con borde gris; al enfocar, borde morado y halo morado al 15 %.
- **Portal:** morado de noche con borde dorado fino, 50 px de alto; al enfocar, borde oro y halo dorado.

### Navigation
- **Panel:** menú lateral morado con iconos de Tabler; plegable en escritorio y en cajón en móvil.
- **Portal:** pestañas de publicación arriba (solo si hay más de una), con marca dorada deslizante; barra de apartados abajo con icono y texto, y una línea de oro que se desliza hasta el apartado activo.

### Cuadrante (signature)
Las varas en columnas (Izquierda, Centro, Derecha), la gente de delante, la banda TRONO o CRUZ en medio y la gente de detrás, como se ve desde arriba. En el portal, tu nombre va en oro sólido con un resplandor lento; los repetidores y los de trono y cruz llevan su color de marca.

## Do's and Don'ts

### Do:
- **Do** usar oro sólido solo para lo que el costalero o el cuadrillero tiene que ver primero: la acción principal, tu puesto, tu turno.
- **Do** medir cada tono de texto nuevo a 4,5:1 o más sobre su fondo real antes de usarlo.
- **Do** dar a cada conflicto su icono y su color a la vez.
- **Do** mover las cosas despacio y sin rebote (portal `cubic-bezier(0.22, 0.61, 0.36, 1)`, panel `cubic-bezier(0.22, 0.75, 0.2, 1)`) y respetar `prefers-reduced-motion`.
- **Do** convertir en lista o en fichas cualquier tabla que no quepa en un móvil, en vez de obligar a desplazarse en horizontal.

### Don't:
- **Don't** construir páginas con tarjetas iguales de icono, título y texto, ni con la plantilla de cifras grandes con etiqueta pequeña.
- **Don't** usar azul, verde o ámbar como color de marca; solo como estado.
- **Don't** pintar la Cruz Guía de azul: es plata.
- **Don't** poner una barra de color en un solo lado de un recuadro.
- **Don't** usar opacidad en el texto para marcar jerarquía.
- **Don't** dejar ver la foto a través del contenido del portal.
