# Plan: rellenar la cruz al generar los turnos del trono

Estado: **hecho**. Diciembre de 2026. El código está en
`gestor-cofrade/src/lib/rellenoCruz.js`.

## Por qué

En Viernes Santo no suele haber gente para completar el trono y la cruz.
Hay que usar **refuerzos**: gente que carga dos tramos seguidos.

La **cruz va delante del trono**. Por eso el refuerzo bueno es
**cruz en un tramo y trono en el siguiente**: termina la cruz, se queda
en su sitio y entra al trono cuando llega. Trono y luego cruz obliga a
correr hacia delante, así que el generador no lo usa.

## Qué cambia en pantalla

En el modal **Generar turnos** del trono, si la procesión lleva cruz,
aparece la casilla **«Rellenar también la cruz»**, marcada por defecto.

## Cómo se reparte

1. **Trono**: se genera igual que ahora.
2. **Cruz**: se regenera respetando a los que estén **bloqueados**. Los
   huecos se llenan por este orden:
   1. **Los marcados de cruz** de ese día.
   2. **Quien se ha quedado fuera del trono**: apuntados al día que no
      tienen ningún turno.
   3. **Refuerzos cruz → trono**. Para un turno de cruz que carga en el
      tramo *i*, solo valen los que están en el turno de trono del tramo
      *i+1* (misma fase). Además:
      - no pueden coincidir en ningún tramo con su trono;
      - no pueden tener nunca un trono justo antes de una cruz;
      - tienen que tener marcado «Puede repetir»;
      - no pueden estar ya en dos turnos del trono (sería su tercera carga);
      - cada uno tiene que quedar a **5 cm como mucho de la media de su
        fila** (Delante o Detrás de ese turno, contando a todos los que
        acaben en ella). Entre los grupos que valen, el que menos se aparta
        de la media.
   - Los turnos de cruz con menos refuerzos posibles se llenan primero con
     los de cruz y los que se quedan fuera, porque no tienen otra salida.
     En Viernes Santo, el último turno de cruz va justo antes del regreso,
     así que solo puede llevar a gente de cruz.
   - La cruz no hace el regreso. Entre la ida y el regreso hay descanso,
     así que eso no cuenta como refuerzo.
3. **Si queda algún hueco de cruz sin nadie que encaje**, la cruz **no se
   toca** y solo se regenera el trono. El mensaje es: *«No se pueden
   completar los turnos de la cruz con gente de altura parecida. Se ha
   generado solo el trono; te recomiendo hacer la cruz a mano.»*
4. **Resumen final** en un solo mensaje, por ejemplo: «Trono generado ·
   Cruz: 8 de cruz, 2 que se quedaban fuera, 6 refuerzos».
   - Si sobran marcados de cruz que no caben, se avisa, pero no se añaden
     turnos sin preguntar.

## Revisión

- Cualquier carga en dos tramos seguidos se llama **refuerzo** (antes,
  «tramos consecutivos»). Sale en **naranja**, sea cruz y luego trono o
  trono y luego cruz. Esto ya está hecho.
- Trono y cruz en el **mismo** tramo sigue siendo un conflicto en rojo.

## Dónde tocar

- `gestor-cofrade/src/components/PestanaTurnos.jsx`: la casilla en el
  modal de generar y la llamada a la cruz después del trono.
- `gestor-cofrade/src/lib/procesiones.js`: candidatos de cruz por orden
  de prioridad.
- `gestor-cofrade/src/lib/cuadrante.js`: el reparto de los refuerzos de
  cruz → trono, mirando los `tramos` de la procesión (`turno_trono` y
  `turno_cruz` de cada uno) y el margen de altura.
- `gestor-cofrade/src/lib/conflictos.js`: sin cambios de lógica; sirve
  para comprobar que no queda nadie en el mismo tramo.
