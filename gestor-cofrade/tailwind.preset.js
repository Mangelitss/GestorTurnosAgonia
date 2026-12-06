// =============================================================
//  SISTEMA VISUAL COMUN
//  Lo comparten el panel (gestor-cofrade) y el portal del
//  costalero (web-costaleros), igual que comparten src/lib.
//  Si cambia un color aqui, cambia en las dos webs.
//
//  Regla del texto: la jerarquia se marca con TONOS SOLIDOS,
//  nunca con opacidad (text-oro-light/50). Todos los tonos de
//  texto estan medidos a 4.5:1 o mas sobre su fondo:
//
//   Sobre oscuro (peor caso: morado #4F1243)
//     crema        #f4ead8   11.7:1   texto principal
//     oro-light    #e8d08c    9.2:1   titulos y acentos
//     oro-suave    #d4bd7a    7.6:1   texto secundario
//     oro-apagado  #b9a46a    5.7:1   etiquetas, notas, inactivo
//
//   Sobre claro (peor caso: slate-100 #f1f5f9)
//     oro-texto    #766509    5.3:1   enlaces y textos en oro
//     slate-500    #64748b    4.3:1   (solo sobre blanco: 4.8:1)
//
//  Cruz Guia: plata. El azul cielo queda solo para el conflicto
//  "Repite en la cruz", para no dar dos significados a un color.
// =============================================================

export default {
  theme: {
    extend: {
      colors: {
        morado: {
          DEFAULT: '#4F1243',
          light: '#7a1b67',
          dark: '#2a0a23',
          deep: '#1a0514',
          black: '#0c0209',
        },
        oro: {
          DEFAULT: '#D1B514',
          light: '#e8d08c',
          dark: '#97820B',     // fondos, bordes y degradados (no para texto sobre blanco)
          pale: '#f0d878',
          suave: '#d4bd7a',
          apagado: '#b9a46a',
          texto: '#766509',
        },
        crema: {
          DEFAULT: '#f4ead8',
          suave: '#cbbfa9',   // 7.8:1 sobre morado: prosa secundaria
        },
        // Orfebreria en plata para la Cruz Guia
        plata: {
          50: '#f4f5f7',
          100: '#e6e8ec',
          200: '#cfd3da',
          300: '#b3b9c3',
          400: '#8e96a3',
          500: '#6b7380',
          600: '#545b67',
          700: '#424852',
          800: '#30353d',
          900: '#1f2329',
        },
      },
      // Tamaño minimo de texto con informacion: 12px (text-xs).
      fontSize: {
        etiqueta: ['0.8125rem', { lineHeight: '1.1rem' }], // 13px
      },
    },
  },
}
