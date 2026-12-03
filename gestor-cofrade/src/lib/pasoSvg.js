// =============================================================
//  ICONO DEL PASO (SVG)
//  Trono del Cristo de la Agonía (Orihuela). Se dibuja por código
//  para que las llamas de los cirios (.llama) puedan animarse.
//  flores: "lirios" (actual) o "claveles" (como el trono antiguo).
// =============================================================

const C = {
  madera: '#3b2a1f', maderaLuz: '#5d4331',
  plata: '#d9dee4', plataOsc: '#8d959e', plataLuz: '#f5f7f9',
  granate: '#6b1520', granateOsc: '#430b13', granateLuz: '#8c2432',
  carne: '#e6c29a', carneOsc: '#b88a60',
  pano: '#40705f', panoOsc: '#2a4c41',
  oro: '#d6ae55', oroLuz: '#f4dc98', oroOsc: '#98702a',
  roca: '#6a4b35', rocaOsc: '#47301f', rocaLuz: '#917050',
  cirio: '#b3121c', cirioLuz: '#e0444b', cirioOsc: '#760910',
  hoja: '#3f7a3c', pelo: '#3a2418',
};
const LIRIOS = ['#4b3fb0', '#6a5bd6', '#5646c4', '#8274ea', '#3d3398'];
const CLAVELES = ['#c0162f', '#e02443', '#9c0f26', '#d41c3a'];

function azar(semilla) { return () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647); }

const DEFS = `<defs>
<radialGradient id="tLlama" cx=".5" cy=".7" r=".6"><stop offset="0" stop-color="#fffdf0"/><stop offset=".45" stop-color="#ffd35c"/><stop offset=".85" stop-color="#ff8a1f"/><stop offset="1" stop-color="#ff6a00" stop-opacity="0"/></radialGradient>
<radialGradient id="tHalo"><stop offset="0" stop-color="#ffd780" stop-opacity=".7"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
<linearGradient id="tCirio" x1="0" x2="1"><stop offset="0" stop-color="${C.cirioOsc}"/><stop offset=".35" stop-color="${C.cirioLuz}"/><stop offset="1" stop-color="${C.cirioOsc}"/></linearGradient>
<linearGradient id="tPlata" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${C.plataLuz}"/><stop offset=".6" stop-color="${C.plata}"/><stop offset="1" stop-color="${C.plataOsc}"/></linearGradient>
<linearGradient id="tGranate" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${C.granateLuz}"/><stop offset="1" stop-color="${C.granateOsc}"/></linearGradient>
<linearGradient id="tMadera" x1="0" x2="1"><stop offset="0" stop-color="#22170f"/><stop offset=".5" stop-color="${C.maderaLuz}"/><stop offset="1" stop-color="#22170f"/></linearGradient>
<linearGradient id="tOro" x1="0" x2="1"><stop offset="0" stop-color="${C.oroOsc}"/><stop offset=".45" stop-color="${C.oroLuz}"/><stop offset="1" stop-color="${C.oro}"/></linearGradient>
</defs>`;

// ---------- piezas comunes ----------
function flor(x, y, s, rnd, tipo) {
  if (tipo === 'claveles') {
    const c = CLAVELES[Math.floor(rnd() * CLAVELES.length)];
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(2.6 * s).toFixed(1)}" fill="${c}" stroke="#5e0815" stroke-width=".5"/>`;
  }
  const c = LIRIOS[Math.floor(rnd() * LIRIOS.length)];
  const g = (rnd() * 30 - 15).toFixed(0);
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${g}) scale(${s})">
<path d="M0 3 L-1.5 7 M0 3 L1.6 7" stroke="${C.hoja}" stroke-width="1"/>
<ellipse cx="-2.3" cy="-.6" rx="2.6" ry="1.3" transform="rotate(-35 -2.3 -.6)" fill="${c}"/>
<ellipse cx="2.3" cy="-.6" rx="2.6" ry="1.3" transform="rotate(35 2.3 -.6)" fill="${c}"/>
<ellipse cx="0" cy="-2.2" rx="1.3" ry="2.6" fill="${c}"/>
<path d="M-.8 .3 L.8 .3" stroke="#f2c94c" stroke-width=".8"/></g>`;
}

function filaFlores(x0, x1, y, paso, s, rnd, tipo, filas = 2) {
  const fs = [];
  for (let f = 0; f < filas; f++)
    for (let x = x0 + (f % 2) * paso / 2; x <= x1; x += paso)
      fs.push({ x: x + (rnd() - .5) * 2, y: y - f * 3.2 * s + (rnd() - .5) * 2 });
  fs.sort((a, b) => a.y - b.y);
  return fs.map((p) => flor(p.x, p.y, s, rnd, tipo)).join('');
}

function candelabro(cx, base, alto, s, rnd) {
  const col = alto * 0.4, top = base - alto;
  const cB = base - col; // donde empieza el cirio
  let o = `<ellipse cx="${cx}" cy="${base}" rx="${5.5 * s}" ry="${1.8 * s}" fill="url(#tPlata)"/>`;
  o += `<path d="M${cx - 2.6 * s} ${base} L${cx - 1.8 * s} ${cB} L${cx + 1.8 * s} ${cB} L${cx + 2.6 * s} ${base} Z" fill="url(#tGranate)"/>`;
  o += `<ellipse cx="${cx}" cy="${base - col * .45}" rx="${4.2 * s}" ry="${3.4 * s}" fill="${C.granateLuz}" stroke="${C.plata}" stroke-width="${.7 * s}"/>`;
  for (const k of [.15, .75]) o += `<ellipse cx="${cx}" cy="${base - col * k}" rx="${3 * s}" ry="${1 * s}" fill="${C.plata}"/>`;
  o += `<rect x="${cx - 5 * s}" y="${cB - 2 * s}" width="${10 * s}" height="${2.4 * s}" rx="${.8 * s}" fill="url(#tPlata)"/>`;
  o += `<rect x="${cx - 4 * s}" y="${top}" width="${8 * s}" height="${cB - 2 * s - top}" fill="url(#tCirio)"/>`;
  o += `<path d="M${cx - 4 * s} ${top + 1} q${1 * s} ${4 * s} ${1.6 * s} 0 q${.8 * s} ${6 * s} ${1.8 * s} 0" stroke="${C.cirioLuz}" stroke-width="${.8 * s}" fill="none"/>`;
  o += `<circle cx="${cx}" cy="${top - 4 * s}" r="${8 * s}" fill="url(#tHalo)"/>`;
  o += `<ellipse class="llama" style="animation-delay:${(-rnd()).toFixed(2)}s" cx="${cx}" cy="${top - 3.6 * s}" rx="${1.9 * s}" ry="${4 * s}" fill="url(#tLlama)"/>`;
  return o;
}

// Cruz y Cristo. Coordenadas propias: eje x=110, travesaño y=40, pie de la cruz y=148
function cruzYCristo() {
  return `
<rect x="106" y="10" width="8" height="140" fill="url(#tMadera)"/>
<rect x="60" y="36.5" width="100" height="7" fill="url(#tMadera)"/>
<rect x="55" y="35.3" width="6" height="9.4" rx="1.3" fill="url(#tPlata)"/><rect x="159" y="35.3" width="6" height="9.4" rx="1.3" fill="url(#tPlata)"/>
<rect x="105" y="6" width="10" height="6" rx="1.3" fill="url(#tPlata)"/><circle cx="110" cy="4" r="2.4" fill="${C.plata}"/>
<path d="M97 15 Q110 13 123 15 L123 24 Q110 22 97 24 Z" fill="${C.plataLuz}" stroke="${C.plataOsc}" stroke-width=".7"/>
<text x="110" y="21.4" font-family="Georgia,serif" font-size="6.4" font-weight="700" text-anchor="middle" fill="#4a3b22" letter-spacing=".4">INRI</text>
<path d="M104 52 Q86 48 64 39" stroke="${C.carne}" stroke-width="4.4" stroke-linecap="round" fill="none"/>
<path d="M104 53.6 Q86 50 65 41" stroke="${C.carneOsc}" stroke-width="1.2" stroke-linecap="round" fill="none"/>
<path d="M116 52 Q134 48 156 39" stroke="${C.carne}" stroke-width="4.4" stroke-linecap="round" fill="none"/>
<path d="M116 53.6 Q134 50 155 41" stroke="${C.carneOsc}" stroke-width="1.2" stroke-linecap="round" fill="none"/>
<circle cx="63.5" cy="38.6" r="2.3" fill="${C.carne}"/><circle cx="156.5" cy="38.6" r="2.3" fill="${C.carne}"/>
<path d="M103.5 51 Q110 48.5 116.5 51 L115.6 66 Q114.4 74 113.8 79 L106.2 79 Q105.6 74 104.4 66 Z" fill="${C.carne}"/>
<path d="M106 59 q4 2 8 0 M106.4 63 q3.6 1.6 7.2 0 M110 66 v10" stroke="${C.carneOsc}" stroke-width=".7" fill="none"/>
<path d="M105.4 77 Q110 75.4 114.6 77 L116 86.5 Q111 89 104.8 86.6 Z" fill="${C.pano}"/>
<path d="M114.4 77.6 Q121.5 80 124.5 91 Q119 89.4 116.2 86.4 Z" fill="${C.panoOsc}"/>
<path d="M107 80 Q110 83 113.5 80.4 M106 84 Q110 86 115 83.6" stroke="${C.panoOsc}" stroke-width=".7" fill="none"/>
<path d="M106 86.5 Q105 96 107.6 104 L109.8 113 L111.6 112.6 L110.6 103 Q110.2 95 110.6 87.6 Z" fill="${C.carne}"/>
<path d="M114.6 86.5 Q115.4 96 112.8 104 L111 113.4 L112.8 113.6 L114.9 104 Q117 95 115.9 87.2 Z" fill="${C.carneOsc}"/>
<ellipse cx="111.3" cy="114" rx="2.6" ry="1.5" fill="${C.carne}"/>
<g transform="rotate(-16 111.5 45.5)">
<ellipse cx="111.5" cy="45.5" rx="4" ry="4.9" fill="${C.carne}"/>
<path d="M107.2 46 Q106.6 39.6 111.6 39.6 Q116.4 39.8 115.8 44 Q113 41.8 110.2 43.2 Q108.8 47.5 109.4 52 Q106.6 50 107.2 46 Z" fill="${C.pelo}"/>
<path d="M109.8 48.6 Q112 51.4 114.8 48.8 Q114.4 51.2 111.8 52.2 Q110 51.6 109.8 48.6 Z" fill="${C.pelo}"/>
<ellipse cx="111.5" cy="42.2" rx="4.7" ry="1.7" fill="none" stroke="#4a3216" stroke-width="1.2"/>
</g>`;
}

// Magdalena arrodillada abrazando la cruz (mismas coordenadas, base y=147)
function magdalena() {
  return `
<circle cx="100.5" cy="113.5" r="7.2" fill="none" stroke="#f1dc94" stroke-width="1.1"/>
<path d="M97 112 Q96 123 91.5 133 L99 131 Q101 121 102 114 Z" fill="#5a3420"/>
<path d="M99 118 Q92 124 90 134 Q86.5 142 80 147.5 L113 147.5 Q112 140 108.5 134 Q106 126 104 119.5 Z" fill="url(#tOro)"/>
<path d="M95 127 Q92 137 85.5 145.5 L91 145.5 Q95.5 137 97 129 Z" fill="${C.oroLuz}" opacity=".75"/>
<path d="M100 131 Q101.5 140 99.5 147.5 L106.5 147.5 Q106.4 139 104.2 131 Z" fill="#ece2cc"/>
<path d="M92 140 Q97 136 101 139 M103 136 Q106 140 109 141" stroke="${C.oroOsc}" stroke-width=".8" fill="none"/>
<circle cx="101.6" cy="114.4" r="3.9" fill="${C.carne}"/>
<path d="M97.6 114.2 Q98 109 102 109.5 Q105.6 110 105.6 113.2 Q102 111.6 99.6 113.4 Z" fill="#5a3420"/>
<path d="M100.5 121 Q104 121 107.4 121.6" stroke="${C.oro}" stroke-width="3.2" stroke-linecap="round" fill="none"/>
<path d="M99.5 126 Q104 127 107.4 127.6" stroke="${C.oroOsc}" stroke-width="3.2" stroke-linecap="round" fill="none"/>
<circle cx="108" cy="121.7" r="1.6" fill="${C.carne}"/><circle cx="108" cy="127.7" r="1.6" fill="${C.carne}"/>`;
}

function monteFrontal(rnd) {
  let o = `<path d="M38 163 C48 147 70 139 92 137 Q110 133 128 137 C150 140 172 148 182 163 Z" fill="${C.roca}"/>`;
  for (let k = 0; k < 26; k++) {
    const x = 46 + rnd() * 128, top = 163 - 24 * Math.sin(Math.PI * (x - 38) / 144);
    const y = top + 3 + rnd() * (160 - top);
    o += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} l${(3 + rnd() * 4).toFixed(1)} ${(-1 - rnd() * 2).toFixed(1)} l${(2 + rnd() * 3).toFixed(1)} ${(2 + rnd()).toFixed(1)}" stroke="${rnd() > .5 ? C.rocaLuz : C.rocaOsc}" stroke-width=".9" fill="none"/>`;
  }
  for (let k = 0; k < 9; k++) {
    const x = 70 + rnd() * 80, y = 141 + rnd() * 6;
    o += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} l-2 -5 M${x.toFixed(1)} ${y.toFixed(1)} l1.5 -6 M${x.toFixed(1)} ${y.toFixed(1)} l3 -4" stroke="#a08a5c" stroke-width=".6"/>`;
  }
  return o;
}

// Canasto granate con repujado de plata y capilla central (x 16..204, y 160..207)
function canasto() {
  const voluta = (x, y, d) => `<path d="M${x} ${y} c${6 * d} -9 ${17 * d} -9 ${19 * d} -1 c${1.5 * d} 6 ${-6 * d} 8 ${-8 * d} 3 c${-1 * d} -3 ${3 * d} -5 ${4 * d} -2 M${x + 19 * d} ${y - 1} c${4 * d} 5 ${10 * d} 6 ${14 * d} 1 M${x + 4 * d} ${y - 4} c${-3 * d} 4 ${-2 * d} 9 ${2 * d} 10" stroke="${C.plata}" stroke-width="1.2" fill="none" stroke-linecap="round"/>`;
  let o = `<rect x="16" y="160" width="188" height="5.5" rx="1" fill="url(#tPlata)"/>`;
  o += Array.from({ length: 23 }, (_, k) => `<rect x="${19 + k * 8}" y="165.2" width="4" height="2" fill="${C.plataOsc}"/>`).join('');
  o += `<rect x="20" y="167" width="180" height="31" fill="url(#tGranate)"/>`;
  o += `<rect x="24" y="170" width="72" height="25" rx="2" fill="none" stroke="${C.plata}" stroke-width=".9"/><rect x="124" y="170" width="72" height="25" rx="2" fill="none" stroke="${C.plata}" stroke-width=".9"/>`;
  o += voluta(46, 186, 1) + voluta(76, 186, -1) + voluta(144, 186, 1) + voluta(174, 186, -1);
  for (const x of [36, 184]) o += `<circle cx="${x}" cy="182.5" r="6.4" fill="url(#tPlata)"/><circle cx="${x}" cy="182.5" r="4.2" fill="${C.granateOsc}"/><circle cx="${x}" cy="182.5" r="1.6" fill="${C.plata}"/>`;
  o += `<path d="M99.5 198 L99.5 174 Q110 162 120.5 174 L120.5 198 Z" fill="url(#tPlata)"/>`;
  o += `<path d="M103 196 L103 175.5 Q110 167.5 117 175.5 L117 196 Z" fill="${C.granateOsc}"/>`;
  o += `<path d="M110 176 v15 M106 181 h8" stroke="${C.plata}" stroke-width="1.6" stroke-linecap="round"/>`;
  o += `<rect x="17" y="197.5" width="186" height="4.5" rx="1" fill="url(#tPlata)"/>`;
  o += `<rect x="22" y="202" width="176" height="5" fill="#2a1014"/>`;
  return o;
}

function varalFrontal(x, y0, y1, w0, w1) {
  return `<path d="M${x - w0} ${y0} L${x + w0} ${y0} L${x + w1} ${y1} L${x - w1} ${y1} Z" fill="url(#tMadera)"/>
<rect x="${x - w1 - .8}" y="${y1 - 3}" width="${2 * w1 + 1.6}" height="6" rx="1.6" fill="url(#tPlata)"/>
<ellipse cx="${x}" cy="${y1 + 3}" rx="${w1 + .8}" ry="${w1 * .45}" fill="${C.plataOsc}"/>`;
}

// Trono del Cristo de la Agonía visto de frente: cruz con el Cristo y la
// Magdalena, monte de roca, banda de lirios, cuatro cirios rojos, canasto
// granate con repujado de plata y los tres varales delanteros.
export function svgPaso({ flores = "lirios" } = {}) {
  const rnd = azar(7);
  let o = "";
  o += candelabro(46, 157, 70, .82, rnd) + candelabro(174, 157, 70, .82, rnd); // cirios traseros
  o += cruzYCristo() + monteFrontal(rnd) + magdalena();
  o += filaFlores(24, 196, 162, 6.6, 1.25, rnd, flores, 3);
  o += candelabro(24, 163, 80, 1, rnd) + candelabro(196, 163, 80, 1, rnd); // cirios delanteros
  o += canasto();
  for (const x of [46, 110, 174]) o += varalFrontal(x, 206, 224, 2.6, 4.2);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 232" aria-label="Trono del Cristo de la Agonía">${DEFS}${o}</svg>`;
}
