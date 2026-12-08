// Pizza 3D del settore ristorazione: impasto, sugo e ingredienti disegnati in codice (niente file esterni).
// Gli ingredienti cadono dall'alto e si appoggiano su quello che trovano sotto; il forno cuoce tutto ciò che c'è sopra:
// il cornicione si gonfia e si macchia, la mozzarella fonde, il salame si arriccia, le foglie appassiscono.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/addons/RoundedBoxGeometry.js';

const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const tra = (a, b) => a + Math.random() * (b - a);

/* ---------- disegni al volo ---------- */
function tela(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
function tex(c, srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
// bordo irregolare: somma di onde con fasi a caso (periodica sul giro)
function onde(n, amp, da = 2) {
  const f = []; for (let k = da; k < da + n; k++) f.push([k, Math.random() * TAU, amp * (.4 + Math.random() * .6) / Math.sqrt(k)]);
  return a => f.reduce((s, [k, p, m]) => s + m * Math.sin(k * a + p), 0);
}
// punto a caso in una corona circolare (distribuzione uniforme sull'area)
const inCorona = (r0, r1) => { const a = Math.random() * TAU, r = Math.sqrt(lerp(r0 * r0, r1 * r1, Math.random())); return [Math.cos(a) * r, Math.sin(a) * r]; };
function macchia(c, x, y, r, rgb, a) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}

/* ---------- impasto: crudo, cotto (leopardato) e rilievo ---------- */
const S = 1024, C = S / 2, P = S / 2.1; // pixel per unità: la pizza ha raggio 1
const impastoCrudo = tela(S, S, c => {
  const g = c.createRadialGradient(C, C, 0, C, C, P * 1.02);
  g.addColorStop(0, '#e2c99c'); g.addColorStop(.74, '#ddc293'); g.addColorStop(.88, '#d6b680'); g.addColorStop(1, '#c9a46c');
  c.fillStyle = g; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 4500; i++) { const [x, y] = inCorona(0, 1.04); macchia(c, C + x * P, C + y * P, 2 + Math.random() * 8, Math.random() < .5 ? '130,95,55' : '255,250,236', .06); }
  for (let i = 0; i < 1800; i++) { const [x, y] = inCorona(.8, 1.05); macchia(c, C + x * P, C + y * P, 1 + Math.random() * 3, '255,255,255', .4); } // farina sul bordo
});
const impastoCotto = tela(S, S, c => {
  const g = c.createRadialGradient(C, C, 0, C, C, P * 1.02);
  g.addColorStop(0, '#e8cc95'); g.addColorStop(.7, '#e0ba7a'); g.addColorStop(.8, '#d6a159'); g.addColorStop(.9, '#c78640'); g.addColorStop(.97, '#a9682c'); g.addColorStop(1, '#8a5222');
  c.fillStyle = g; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 4500; i++) { const [x, y] = inCorona(0, 1.04); macchia(c, C + x * P, C + y * P, 2 + Math.random() * 9, Math.random() < .55 ? '120,70,30' : '255,235,200', .07); }
  // zone più dorate e bolle bruciate del forno a legna (la «leopardatura»), quasi tutte sul cornicione
  for (let i = 0; i < 70; i++) { const [x, y] = inCorona(.8, 1.0); macchia(c, C + x * P, C + y * P, 14 + Math.random() * 26, '135,70,25', .3); }
  for (let i = 0; i < 300; i++) {
    const [x, y] = inCorona(.81, 1.01), r = 2 + Math.pow(Math.random(), 2.2) * 15;
    macchia(c, C + x * P, C + y * P, r * 1.8, '70,35,10', .35); macchia(c, C + x * P, C + y * P, r, '28,14,6', .6 + Math.random() * .35);
  }
  for (let i = 0; i < 45; i++) { const [x, y] = inCorona(0, .78); macchia(c, C + x * P, C + y * P, 2 + Math.random() * 5, '50,25,10', .55); }
});
const impastoRilievo = tela(512, 512, c => {
  c.fillStyle = '#808080'; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) macchia(c, Math.random() * 512, Math.random() * 512, 2 + Math.random() * 9, Math.random() < .5 ? '0,0,0' : '255,255,255', .14);
});

/* ---------- sugo di pomodoro ---------- */
const sugoTela = tela(1024, 1024, c => {
  const w = onde(9, .02), w2 = onde(22, .008, 12), M = 512;
  const bordo = () => { c.beginPath(); for (let i = 0; i <= 400; i++) { const a = i / 400 * TAU, r = .86 * (1 + w(a) + w2(a)) * M; c[i ? 'lineTo' : 'moveTo'](M + Math.cos(a) * r, M + Math.sin(a) * r); } c.closePath(); };
  bordo(); c.filter = 'blur(2.5px)'; c.fillStyle = '#9a1f10'; c.fill(); c.filter = 'none';
  c.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 900; i++) { const [x, y] = inCorona(0, .92); macchia(c, M + x * M, M + y * M, 6 + Math.random() * 30, Math.random() < .6 ? '96,12,6' : '196,60,32', .3); }
  for (let i = 0; i < 1600; i++) { const [x, y] = inCorona(0, .84); macchia(c, M + x * M, M + y * M, 1 + Math.random() * 2.5, '214,92,52', .5); } // polpa
  for (let i = 0; i < 260; i++) { const [x, y] = inCorona(0, .84); macchia(c, M + x * M, M + y * M, 1 + Math.random() * 1.5, '80,14,6', .7); }
  // verso il bordo lo strato è più sottile: più chiaro e un po' trasparente
  bordo(); c.filter = 'blur(7px)'; c.lineWidth = 22; c.strokeStyle = 'rgba(225,105,62,.45)'; c.stroke(); c.filter = 'none';
  c.globalCompositeOperation = 'source-over';
});

/* ---------- ingredienti: trame ---------- */
const salameTela = tela(256, 256, c => {
  const g = c.createRadialGradient(128, 128, 0, 128, 128, 124);
  g.addColorStop(0, '#b8392d'); g.addColorStop(.8, '#a02d23'); g.addColorStop(1, '#7a1f18');
  c.beginPath(); c.arc(128, 128, 124, 0, TAU); c.fillStyle = g; c.fill();
  c.save(); c.clip();
  for (let i = 0; i < 160; i++) macchia(c, Math.random() * 256, Math.random() * 256, 5 + Math.random() * 16, Math.random() < .5 ? '120,20,14' : '200,70,50', .25);
  for (let i = 0; i < 70; i++) { // grasso
    const [x, y] = inCorona(0, .9); c.fillStyle = `rgba(246,${215 + Math.random() * 20 | 0},${205 + Math.random() * 20 | 0},.92)`;
    c.beginPath(); c.ellipse(128 + x * 124, 128 + y * 124, 2 + Math.random() * 6, 1.5 + Math.random() * 4, Math.random() * TAU, 0, TAU); c.fill();
  }
  for (let i = 0; i < 70; i++) { const [x, y] = inCorona(0, .92); c.fillStyle = Math.random() < .5 ? '#3a0c08' : '#e0602e'; c.fillRect(128 + x * 124, 128 + y * 124, 2, 2); } // pepe e peperoncino
  c.restore();
  c.beginPath(); c.arc(128, 128, 121, 0, TAU); c.lineWidth = 6; c.strokeStyle = '#4c110c'; c.stroke(); // budello
});
// fetta di champignon: cappello e gambo, buccia scura sul contorno
function profiloFungo(s) {
  s.moveTo(-.032, -.088); s.lineTo(.032, -.088);
  s.quadraticCurveTo(.026, -.04, .038, 0); s.lineTo(.082, 0);
  s.quadraticCurveTo(.104, .004, .1, .03); s.bezierCurveTo(.094, .112, -.094, .112, -.1, .03);
  s.quadraticCurveTo(-.104, .004, -.082, 0); s.lineTo(-.038, 0); s.quadraticCurveTo(-.026, -.04, -.032, -.088);
  return s;
}
const FU = .24; // lato della trama del fungo in unità
const fungoTela = tela(256, 256, c => {
  const px = x => (x / FU + .5) * 256, py = y => (.5 - y / FU) * 256;
  const via = { moveTo: (x, y) => c.moveTo(px(x), py(y)), lineTo: (x, y) => c.lineTo(px(x), py(y)), quadraticCurveTo: (a, b, x, y) => c.quadraticCurveTo(px(a), py(b), px(x), py(y)), bezierCurveTo: (a, b, d, e, x, y) => c.bezierCurveTo(px(a), py(b), px(d), py(e), px(x), py(y)) };
  c.fillStyle = '#9a7650'; c.fillRect(0, 0, 256, 256);
  c.beginPath(); profiloFungo(via); c.closePath();
  const g = c.createLinearGradient(0, py(.1), 0, py(-.09)); g.addColorStop(0, '#efe3cc'); g.addColorStop(1, '#f3ead8');
  c.fillStyle = g; c.fill();
  c.save(); c.clip();
  c.fillStyle = 'rgba(170,140,105,.55)'; c.fillRect(px(-.09), py(.012), px(.09) - px(-.09), py(-.002) - py(.012)); // lamelle
  for (let i = 0; i < 40; i++) macchia(c, Math.random() * 256, Math.random() * 256, 3 + Math.random() * 8, '190,160,120', .2);
  c.restore();
  c.lineWidth = 7; c.strokeStyle = '#8f6a43'; c.stroke(); c.lineWidth = 2.5; c.strokeStyle = '#c9ad86'; c.stroke();
});
const basilicoTela = tela(256, 160, c => {
  const foglia = () => { c.beginPath(); c.moveTo(8, 80); c.bezierCurveTo(60, 8, 190, 6, 250, 80); c.bezierCurveTo(190, 154, 60, 152, 8, 80); c.closePath(); };
  foglia();
  const g = c.createLinearGradient(0, 0, 256, 160); g.addColorStop(0, '#3d9136'); g.addColorStop(.6, '#2f7d2b'); g.addColorStop(1, '#286c25');
  c.fillStyle = g; c.fill();
  c.save(); c.clip();
  macchia(c, 110, 60, 90, '140,210,110', .25); // lucido
  c.strokeStyle = 'rgba(150,215,120,.75)'; c.lineWidth = 3; c.beginPath(); c.moveTo(8, 80); c.quadraticCurveTo(130, 76, 250, 80); c.stroke();
  c.lineWidth = 1.5; c.strokeStyle = 'rgba(140,205,110,.5)';
  for (let i = 0; i < 6; i++) { const x = 40 + i * 32; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x, 79); c.quadraticCurveTo(x + 18, 79 + s * 26, x + 40, 79 + s * 52); c.stroke(); } }
  c.restore();
});
const rucolaTela = tela(256, 96, c => {
  c.fillStyle = '#3c7a2b'; c.strokeStyle = '#3c7a2b';
  c.lineWidth = 5; c.beginPath(); c.moveTo(4, 48); c.lineTo(200, 48); c.stroke();
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { // lobi laterali
    c.beginPath(); c.ellipse(36 + i * 36, 48 + s * (13 + i * 3), 18 + i * 3, 12 + i * 3, s * .45, 0, TAU); c.fill();
  }
  c.beginPath(); c.ellipse(208, 48, 46, 36, 0, 0, TAU); c.fill(); // lobo finale
  c.globalCompositeOperation = 'source-atop';
  macchia(c, 200, 38, 60, '120,180,90', .25);
  c.strokeStyle = 'rgba(160,210,130,.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(4, 48); c.lineTo(240, 48); c.stroke();
  c.globalCompositeOperation = 'source-over';
});
const crudoTela = tela(512, 224, c => {
  const w = onde(10, .05), w2 = onde(10, .05);
  c.beginPath();
  for (let i = 0; i <= 60; i++) { const x = i / 60 * 512; c[i ? 'lineTo' : 'moveTo'](x, 14 + w(i / 60 * TAU) * 140); }
  for (let i = 60; i >= 0; i--) { const x = i / 60 * 512; c.lineTo(x, 210 + w2(i / 60 * TAU) * 140); }
  c.closePath();
  c.fillStyle = '#c5525a'; c.fill();
  c.save(); c.clip();
  for (let i = 0; i < 200; i++) macchia(c, Math.random() * 512, Math.random() * 224, 8 + Math.random() * 30, Math.random() < .5 ? '160,50,58' : '220,110,110', .25);
  c.strokeStyle = 'rgba(245,215,210,.35)'; c.lineWidth = 2;
  for (let i = 0; i < 14; i++) { c.beginPath(); let y = Math.random() * 224; c.moveTo(0, y); for (let x = 0; x < 512; x += 32) { y += (Math.random() - .5) * 18; c.lineTo(x, y); } c.stroke(); }
  // fascia di grasso bianco su un lato
  c.beginPath(); c.moveTo(0, 0); for (let x = 0; x <= 512; x += 16) c.lineTo(x, 52 + Math.sin(x * .03) * 8 + Math.random() * 6); c.lineTo(512, 0); c.closePath();
  const g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, '#fbf2ea'); g.addColorStop(1, '#efd9cf'); c.fillStyle = g; c.fill();
  c.restore();
});
// mozzarella fusa: una pozza crema dai bordi morbidi, con qualche bolla dorata
const fusaTela = tela(256, 256, c => {
  const w = onde(7, .14);
  c.beginPath(); for (let i = 0; i <= 120; i++) { const a = i / 120 * TAU, r = 92 * (1 + w(a)); c[i ? 'lineTo' : 'moveTo'](128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } c.closePath();
  c.filter = 'blur(7px)'; c.fillStyle = '#f3e7c8'; c.fill(); c.fill(); c.filter = 'none';
  c.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 40; i++) { const [x, y] = inCorona(0, .6); macchia(c, 128 + x * 110, 128 + y * 110, 6 + Math.random() * 18, '255,250,235', .35); }
  for (let i = 0; i < 14; i++) { const [x, y] = inCorona(.2, .7); macchia(c, 128 + x * 110, 128 + y * 110, 4 + Math.random() * 10, '205,140,60', .55); }
  c.globalCompositeOperation = 'source-over';
});
const vaporeTela = tela(128, 128, c => macchia(c, 64, 64, 62, '255,255,255', .9));
const braceTela = tela(256, 256, c => { const g = c.createRadialGradient(128, 128, 0, 128, 128, 126); g.addColorStop(0, 'rgba(255,170,70,.9)'); g.addColorStop(.55, 'rgba(255,100,30,.45)'); g.addColorStop(1, 'rgba(255,60,10,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); });
const farinaTela = tela(512, 512, c => { for (let i = 0; i < 2600; i++) { const [x, y] = inCorona(0, .98); c.fillStyle = Math.random() < .7 ? 'rgba(250,246,236,.55)' : 'rgba(230,200,120,.6)'; c.fillRect(256 + x * 256, 256 + y * 256, 1 + Math.random() * 2, 1 + Math.random() * 2); } });

/* ---------- forme ---------- */
const V2 = THREE.Vector2;
// impasto: disco sottile con il cornicione gonfio e irregolare (il profilo va dal centro sotto al centro sopra)
function geoImpasto() {
  const base = .028, p = [new V2(0, 0), new V2(.6, 0), new V2(.95, 0), new V2(.985, .012)];
  const N = 22;
  for (let i = N; i >= 0; i--) { const a = Math.PI * i / N; p.push(new V2(.78 + .11 * (1 - Math.cos(a)), base + .095 * Math.pow(Math.sin(a), .7))); }
  for (let i = 9; i >= 0; i--) p.push(new V2(.78 * i / 10, base));
  const g = new THREE.LatheGeometry(p, 160);
  const w = onde(6, .03), alto = onde(9, .5), fine = onde(10, .18, 14), pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const r = Math.hypot(x, z), a = Math.atan2(z, x), k = 1 + w(a);
    const t = clamp((r - .74) / .08, 0, 1);
    // il cornicione cambia altezza lungo il giro, ma non scende mai sotto il disco (il sugo non deve spuntare)
    if (y > base) y = base + (y - base) * Math.max(1 + t * (alto(a) + fine(a)), .6);
    x *= k; z *= k;
    pos.setXYZ(i, x, y, z); uv.setXY(i, x / 2.1 + .5, .5 - z / 2.1);
  }
  g.computeVertexNormals();
  return g;
}
function geoMozzarella() {
  const g = new THREE.SphereGeometry(1, 28, 18), pos = g.attributes.position;
  const f = Array.from({ length: 4 }, () => [tra(2, 6), Math.random() * TAU]);
  const sx = tra(.075, .11), sy = tra(.04, .06), sz = tra(.065, .095);
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const n = 1 + .2 * Math.sin(f[0][0] * x + f[0][1]) * Math.sin(f[1][0] * z + f[1][1]) + .12 * Math.sin(f[2][0] * y + f[2][1]) + .05 * Math.sin(11 * x + f[3][1]) * Math.sin(9 * z);
    if (y < 0) y *= .35;
    pos.setXYZ(i, x * n * sx, y * n * sy, z * n * sz);
  }
  g.computeBoundingBox(); g.translate(0, -g.boundingBox.min.y, 0); g.computeVertexNormals();
  return g;
}
// fetta di salame con la versione «arricciata» dal forno (bersaglio di morph)
function geoSalame() {
  const r = .1, h = .012, p = [];
  for (let i = 0; i <= 5; i++) p.push(new V2(r * i / 5, 0));
  p.push(new V2(r + .002, h / 2));
  for (let i = 5; i >= 0; i--) p.push(new V2(r * i / 5, h));
  const g = new THREE.LatheGeometry(p, 40), pos = g.attributes.position, uv = g.attributes.uv;
  const curva = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), rr = Math.hypot(x, z);
    uv.setXY(i, x / (2 * r * 1.03) + .5, .5 - z / (2 * r * 1.03));
    curva.set([x * .95, y + 1.7 * rr * rr, z * .95], i * 3);
  }
  g.computeVertexNormals();
  const cg = g.clone(); cg.setAttribute('position', new THREE.BufferAttribute(curva, 3)); cg.computeVertexNormals();
  g.morphAttributes.position = [cg.attributes.position]; g.morphAttributes.normal = [cg.attributes.normal];
  return g;
}
function geoFungo() {
  const g = new THREE.ExtrudeGeometry(profiloFungo(new THREE.Shape()), { depth: .012, bevelEnabled: true, bevelThickness: .003, bevelSize: .003, bevelSegments: 2, curveSegments: 18 });
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / FU + .5, pos.getY(i) / FU + .5);
  g.rotateX(-Math.PI / 2); g.computeBoundingBox(); g.translate(0, -g.boundingBox.min.y, .0);
  return g;
}
function geoOliva() { const g = new THREE.TorusGeometry(.03, .012, 10, 26); g.rotateX(Math.PI / 2); g.scale(1, .75, 1); g.translate(0, .009, 0); return g; }
// foglia: piano piegato (bordi che salgono, centro che s'inarca)
function geoFoglia(l, w, piega, arco) {
  const g = new THREE.PlaneGeometry(l, w, 14, 8); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, tw = tra(-1, 1);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), u = x / (l / 2), v = z / (w / 2);
    pos.setY(i, arco * (1 - u * u) + piega * v * v + .01 * tw * u * v);
  }
  g.computeBoundingBox(); g.translate(0, -g.boundingBox.min.y, 0); g.computeVertexNormals();
  return g;
}
// prosciutto: una fetta adagiata che fa le pieghe
function geoCrudo() {
  const l = .44, w = .19, g = new THREE.PlaneGeometry(l, w, 40, 10); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, f1 = tra(10, 15), p1 = Math.random() * TAU, f2 = tra(4, 7), p2 = Math.random() * TAU;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), v = z / (w / 2);
    const piega = .03 * Math.pow(Math.abs(Math.sin(x * f1 + p1)), .6) + .012 * Math.sin(x * f2 + p2) + .012 * v * v;
    pos.setXYZ(i, x * .72 + .015 * Math.sin(z * 30 + x * 8), piega, z + .02 * Math.sin(x * f2 + p1));
  }
  g.computeBoundingBox(); g.translate(0, -g.boundingBox.min.y, 0); g.computeVertexNormals();
  return g;
}

/* ---------- ricette degli ingredienti ---------- */
// fr = raggio d'ingombro, th = spessore, manciata = pezzi per tocco del bottone, pizzico = pezzi per tocco sulla pizza
const TIPI = {
  mozzarella: { manciata: 16, pizzico: 2, max: 64, fr: .09, th: .05 },
  salame: { manciata: 8, pizzico: 1, max: 30, fr: .1, th: .012 },
  funghi: { manciata: 9, pizzico: 1, max: 36, fr: .09, th: .016 },
  olive: { manciata: 12, pizzico: 2, max: 48, fr: .042, th: .02 },
  basilico: { manciata: 5, pizzico: 1, max: 16, fr: .12, th: .015, leggero: true },
  crudo: { manciata: 4, pizzico: 1, max: 10, fr: .17, th: .03, leggero: true, dopo: true },
  rucola: { manciata: 14, pizzico: 3, max: 56, fr: .12, th: .012, leggero: true, dopo: true },
};

export function creaPizza3d({ pbr }) {
  const gruppo = new THREE.Group();
  const pizza = new THREE.Group(); gruppo.add(pizza);
  const ombre = o => { o.castShadow = true; o.receiveShadow = true; return o; };

  // pala di legno infarinata
  const legno = new THREE.MeshStandardMaterial({ color: 0xc09062, roughness: .72 });
  pbr('oak_veneer_01').then(t => { if (!t) return; for (const k of ['map', 'normalMap', 'roughnessMap']) { const c = t[k].clone(); c.repeat.set(1.4, 1.4); c.needsUpdate = true; legno[k] = c; } legno.color.set(0xffffff); legno.needsUpdate = true; });
  const disco = ombre(new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.16, .045, 96), legno)); disco.position.y = -.0225;
  const manico = ombre(new THREE.Mesh(new RoundedBoxGeometry(1.1, .04, .2, 3, .018), legno)); manico.position.set(1.62, -.022, 0);
  const farina = new THREE.Mesh(new THREE.CircleGeometry(1.14, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex(farinaTela), transparent: true, depthWrite: false, roughness: 1 }));
  farina.position.y = .002; farina.receiveShadow = true;
  const brace = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex(braceTela), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  brace.position.y = -.05; brace.layers.set(1);
  pizza.add(disco, manico, farina, brace);

  // impasto
  const cottura = { value: 0 };
  const matImpasto = new THREE.MeshStandardMaterial({ map: tex(impastoCrudo), bumpMap: tex(impastoRilievo, false), bumpScale: 1.4, roughness: .86, emissive: 0xff6a1a, emissiveIntensity: 0 });
  const mappaCotta = tex(impastoCotto);
  matImpasto.onBeforeCompile = sh => {
    sh.uniforms.mappaCotta = { value: mappaCotta }; sh.uniforms.cottura = cottura;
    sh.fragmentShader = 'uniform sampler2D mappaCotta;\nuniform float cottura;\n' + sh.fragmentShader.replace('#include <map_fragment>',
      '#ifdef USE_MAP\n  diffuseColor *= mix(texture2D(map, vMapUv), texture2D(mappaCotta, vMapUv), cottura);\n#endif');
  };
  const impasto = ombre(new THREE.Mesh(geoImpasto(), matImpasto));
  const sopra = new THREE.Group(); // sugo e ingredienti, sopra la pala
  sopra.position.y = .003; sopra.add(impasto); pizza.add(sopra);

  // sugo: un mestolo che cade al centro e si allarga a spirale
  const matSugo = new THREE.MeshPhysicalMaterial({ map: tex(sugoTela), transparent: true, depthWrite: false, roughness: .3, clearcoat: .55, clearcoatRoughness: .3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const sugo = new THREE.Mesh(new THREE.CircleGeometry(1, 128).rotateX(-Math.PI / 2), matSugo);
  sugo.position.y = .031; sugo.receiveShadow = true; sugo.renderOrder = 1; sugo.visible = false; sopra.add(sugo);
  const goccia = new THREE.Mesh(new THREE.SphereGeometry(.13, 24, 16), new THREE.MeshPhysicalMaterial({ color: 0xa82616, roughness: .25, clearcoat: .6 }));
  goccia.visible = false; sopra.add(goccia);
  const versa = { livello: 0, s: 0, sV: 0, t: -1 };

  // forno: luce calda che tremola, poi vapore
  const fuoco = new THREE.PointLight(0xff7a2a, 0, 6, 1.6); fuoco.position.set(.2, .9, .5); pizza.add(fuoco);
  const matVap = new THREE.SpriteMaterial({ map: tex(vaporeTela), transparent: true, depthWrite: false, opacity: 0 });
  const vapori = Array.from({ length: 16 }, () => { const s = new THREE.Sprite(matVap.clone()); s.visible = false; s.layers.set(1); pizza.add(s); return { s, t: -1, x: 0, z: 0, d: 0 }; });
  const forno = { t: -1, fine: null, vapore: 0 };
  let cotta = false;

  // materiali di partenza (ogni pezzo ne ha una copia, perché cuoce per conto suo)
  const MAT = {
    mozzarella: () => new THREE.MeshPhysicalMaterial({ color: 0xf3eee1, roughness: .38, clearcoat: .45, clearcoatRoughness: .35 }),
    salame: () => new THREE.MeshPhysicalMaterial({ map: T.salame, roughness: .42, clearcoat: .2, clearcoatRoughness: .5 }),
    funghi: () => new THREE.MeshStandardMaterial({ map: T.funghi, roughness: .6 }),
    olive: () => new THREE.MeshPhysicalMaterial({ color: Math.random() < .3 ? 0x3a2a2e : 0x221a1d, roughness: .22, clearcoat: .7, clearcoatRoughness: .2 }),
    basilico: () => new THREE.MeshPhysicalMaterial({ map: T.basilico, alphaTest: .5, side: THREE.DoubleSide, roughness: .4, clearcoat: .35 }),
    rucola: () => new THREE.MeshStandardMaterial({ map: T.rucola, alphaTest: .5, side: THREE.DoubleSide, roughness: .5 }),
    crudo: () => new THREE.MeshPhysicalMaterial({ map: T.crudo, alphaTest: .5, side: THREE.DoubleSide, roughness: .45, sheen: .7, sheenColor: 0xffc8c0, sheenRoughness: .4 }),
  };
  const fusaTex = tex(fusaTela), fusaGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const T = { salame: tex(salameTela), funghi: tex(fungoTela), basilico: tex(basilicoTela), rucola: tex(rucolaTela), crudo: tex(crudoTela) };
  // forme già pronte, scelte a caso per ogni pezzo
  const GEO = {
    mozzarella: Array.from({ length: 6 }, geoMozzarella), salame: [geoSalame()], funghi: [geoFungo()], olive: [geoOliva()],
    basilico: Array.from({ length: 4 }, () => geoFoglia(.32, .19, .04, .022)), rucola: Array.from({ length: 5 }, () => geoFoglia(.34, .13, .022, .014)),
    crudo: Array.from({ length: 4 }, geoCrudo),
  };
  // colore a cottura finita (moltiplica la trama)
  const COTTO = { mozzarella: 0xf0dcae, salame: 0xc98e84, funghi: 0xc8a88a, olive: null, basilico: 0x5f7a4c, rucola: 0x55703c, crudo: 0xc79a88 };

  // altezze sopra la pizza: ogni pezzo si appoggia su quello che trova
  const N = 56, alt = new Float32Array(N * N), BASE = .034;
  const cella = v => clamp(Math.round((v + 1) / 2 * (N - 1)), 0, N - 1);
  function quota(x, z, r, scrivi) {
    const i0 = cella(x - r), i1 = cella(x + r), j0 = cella(z - r), j1 = cella(z + r);
    let m = BASE;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const cx = i / (N - 1) * 2 - 1, cz = j / (N - 1) * 2 - 1;
      if ((cx - x) ** 2 + (cz - z) ** 2 > r * r) continue;
      if (scrivi != null) alt[i * N + j] = Math.max(alt[i * N + j], scrivi); else m = Math.max(m, alt[i * N + j]);
    }
    return m;
  }

  const pezzi = [], conta = {};
  const ingredienti = new THREE.Group(); sopra.add(ingredienti);
  const qa = new THREE.Quaternion(), e = new THREE.Euler(), qbColor = new THREE.Color();

  // posto per un pezzo: tra alcuni candidati il più lontano dagli altri dello stesso tipo (una manciata vera si sparge, non si ammucchia)
  function posto(tipo, vicino) {
    const d = TIPI[tipo], rmax = .74 - d.fr * .5;
    let meglio = null, punti = -1;
    for (let k = 0; k < 10; k++) {
      let x, z;
      if (vicino) { x = vicino[0] + (Math.random() - .5) * .16; z = vicino[1] + (Math.random() - .5) * .16; }
      else[x, z] = inCorona(0, rmax);
      const r = Math.hypot(x, z); if (r > rmax) { x *= rmax / r; z *= rmax / r; }
      let dmin = 9;
      for (const p of pezzi) { const dd = Math.hypot(p.x - x, p.z - z) / (p.tipo === tipo ? 1 : 2.2); if (dd < dmin) dmin = dd; }
      const y = quota(x, z, d.fr * .6);
      const v = dmin - Math.max(y - BASE - .07, 0) * 5;
      if (v > punti) { punti = v; meglio = [x, z, y]; }
    }
    return meglio;
  }

  function lancia(tipo, quanti, vicino) {
    const d = TIPI[tipo]; let n = 0;
    for (let i = 0; i < quanti && (conta[tipo] || 0) < d.max; i++) {
      const [x, z, y] = posto(tipo, vicino);
      const geo = GEO[tipo][Math.random() * GEO[tipo].length | 0];
      const mat = MAT[tipo]();
      const m = ombre(new THREE.Mesh(geo, mat));
      if (geo.morphAttributes.position) m.morphTargetInfluences = [0];
      const sc = tra(.88, 1.12); m.scale.setScalar(sc);
      const inclina = y > BASE + .005 ? .18 : .06;
      e.set(tra(-inclina, inclina), Math.random() * TAU, tra(-inclina, inclina)); const q1 = new THREE.Quaternion().setFromEuler(e);
      const giro = d.leggero ? .9 : 2.2;
      e.set(tra(-giro, giro), Math.random() * TAU, tra(-giro, giro)); const q0 = new THREE.Quaternion().setFromEuler(e);
      const y0 = y + tra(.9, 1.4), dur = d.leggero ? tra(.9, 1.2) : Math.sqrt(2 * (y0 - y) / 6);
      quota(x, z, d.fr * .75, y + d.th * sc * .8);
      m.visible = false; ingredienti.add(m);
      let pozza = null;
      if (tipo === 'mozzarella') {
        pozza = new THREE.Mesh(fusaGeo, new THREE.MeshPhysicalMaterial({ map: fusaTex, transparent: true, opacity: 0, depthWrite: false, roughness: .28, clearcoat: .6, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
        pozza.position.set(x, .032, z); pozza.rotation.y = Math.random() * TAU; pozza.scale.setScalar(tra(.3, .4)); pozza.renderOrder = 2; pozza.visible = false; pozza.receiveShadow = true;
        ingredienti.add(pozza);
      }
      pezzi.push({ m, mat, tipo, x, z, y, y0, q0, q1, dur, t: -(i * .05 + Math.random() * .04) - (vicino ? 0 : .05), dx: tra(-.25, .25), dz: tra(-.25, .25), fase: Math.random() * TAU, sc, col0: mat.color.getHex(), pozza, cuoce: false, c: 0, oro: Math.random() < .3, cur: tra(.6, 1) });
      conta[tipo] = (conta[tipo] || 0) + 1; n++;
    }
    return n;
  }

  function aggiungi(tipo, vicino) {
    if (forno.t >= 0) return false;
    if (tipo === 'pomodoro') {
      // un mestolo basta: il sugo si allarga fino al cornicione
      if (versa.livello >= 1) return false;
      versa.livello = 1; versa.t = 0; versa.sV = 1; return true;
    }
    return lancia(tipo, vicino ? TIPI[tipo].pizzico : TIPI[tipo].manciata, vicino) > 0;
  }

  function inforna(fine) {
    if (forno.t >= 0) return false;
    forno.t = 0; forno.fine = fine;
    for (const p of pezzi) p.cuoce = true;
    return true;
  }

  // pizza già pronta per le schermate che girano da sole: una Margherita cotta, senza animazioni
  function vetrina() {
    reimposta();
    Object.assign(versa, { livello: 1, s: 1, sV: 1, t: -1 }); sugo.visible = true; sugo.scale.setScalar(1);
    lancia('mozzarella', 16); lancia('basilico', 5);
    for (const p of pezzi) { p.t = 5; p.cuoce = true; }
    cottura.value = 1; cotta = true; matSugo.color.set(0xc9958a);
  }

  function reimposta() {
    for (const p of pezzi) { ingredienti.remove(p.m); p.mat.dispose(); if (p.pozza) { ingredienti.remove(p.pozza); p.pozza.material.dispose(); } }
    pezzi.length = 0; for (const k in conta) delete conta[k];
    alt.fill(BASE);
    Object.assign(versa, { livello: 0, s: 0, sV: 0, t: -1 }); sugo.visible = false; goccia.visible = false;
    matSugo.color.set(0xffffff);
    forno.t = -1; forno.vapore = 0; cotta = false; cottura.value = 0;
    matImpasto.emissiveIntensity = 0; fuoco.intensity = 0; brace.material.opacity = 0; pizza.position.y = 0;
    for (const v of vapori) { v.t = -1; v.s.visible = false; }
  }
  reimposta();

  // il dito sulla pizza mette l'ingrediente scelto proprio lì (e trascinando lo sparge)
  let scelto = null, ultimoPunto = null;
  const loc = new THREE.Vector3();
  function puntoSu(ray) {
    const h = ray.intersectObject(impasto, false)[0]; if (!h) return null;
    loc.copy(h.point); sopra.worldToLocal(loc); return [loc.x, loc.z];
  }

  const api = {
    gruppo, cottura,
    aggiungi(tipo) { const ok = aggiungi(tipo); if (ok) scelto = tipo; return ok; },
    scegli(tipo) { scelto = tipo; },
    inforna, reimposta, vetrina,
    stato: () => ({ conta: { ...conta, pomodoro: versa.livello }, cotta, inForno: forno.t >= 0, pieno: t => (t === 'pomodoro' ? versa.livello >= 1 : (conta[t] || 0) >= TIPI[t].max) }),
    onCambio: null,
    afferra(ray) {
      if (!scelto || forno.t >= 0) return false;
      const p = puntoSu(ray); if (!p) return false;
      ultimoPunto = p;
      if (aggiungi(scelto, scelto === 'pomodoro' ? null : p)) api.onCambio?.();
      return true;
    },
    muovi(ray) {
      if (!scelto || scelto === 'pomodoro' || !ultimoPunto) return;
      const p = puntoSu(ray); if (!p) return;
      if (Math.hypot(p[0] - ultimoPunto[0], p[1] - ultimoPunto[1]) < .14) return;
      ultimoPunto = p; if (aggiungi(scelto, p)) api.onCambio?.();
    },
    lascia() { ultimoPunto = null; },
    // piccole immagini degli ingredienti per i bottoni
    miniature() {
      const fai = fn => tela(128, 128, fn).toDataURL();
      return {
        pomodoro: fai(c => { c.beginPath(); c.arc(64, 64, 58, 0, TAU); c.clip(); c.drawImage(sugoTela, 160, 160, 704, 704, 0, 0, 128, 128); }),
        mozzarella: fai(c => { for (const [x, y, r] of [[44, 52, 30], [84, 48, 26], [62, 86, 30]]) { const g = c.createRadialGradient(x - r * .3, y - r * .35, 2, x, y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(.7, '#f1ece0'); g.addColorStop(1, '#d9d2c2'); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r, r * .86, .4, 0, TAU); c.fill(); } }),
        basilico: fai(c => { c.translate(64, 64); c.rotate(-.6); c.drawImage(basilicoTela, -62, -39, 124, 78); }),
        salame: fai(c => { c.drawImage(salameTela, 30, 6, 74, 74); c.drawImage(salameTela, 6, 46, 74, 74); c.drawImage(salameTela, 50, 50, 74, 74); }),
        funghi: fai(c => { c.save(); c.beginPath(); c.arc(64, 64, 64, 0, TAU); c.clip(); c.drawImage(fungoTela, 10, 10, 236, 236, 0, 0, 128, 128); c.restore(); }),
        olive: fai(c => { for (const [x, y] of [[40, 46], [86, 44], [62, 84]]) { c.beginPath(); c.arc(x, y, 22, 0, TAU); c.lineWidth = 15; c.strokeStyle = '#231b1e'; c.stroke(); c.beginPath(); c.arc(x - 4, y - 5, 20, 3.6, 4.6); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.4)'; c.stroke(); } }),
        crudo: fai(c => { c.translate(64, 64); c.rotate(-.35); c.drawImage(crudoTela, -64, -30, 128, 60); }),
        rucola: fai(c => { c.translate(64, 64); c.rotate(-.7); c.drawImage(rucolaTela, -62, -30, 124, 46); c.rotate(1.1); c.drawImage(rucolaTela, -56, -4, 112, 42); }),
      };
    },
    aggiorna(dt) {
      // sugo
      if (versa.t >= 0) {
        versa.t += dt;
        const cade = clamp(versa.t / .4, 0, 1);
        goccia.visible = cade < 1; goccia.position.set(0, lerp(1.2, .06, cade * cade), 0); goccia.scale.set(1, 1 + cade * .4, 1);
        if (cade >= 1) {
          sugo.visible = true;
          const k = 1 - Math.exp(-dt * 3.2);
          versa.s = lerp(versa.s, versa.sV, k); sugo.scale.setScalar(Math.max(versa.s, .05));
          sugo.rotation.y -= dt * 2.2 * (1 - versa.s / versa.sV);
          if (Math.abs(versa.s - versa.sV) < .002) versa.t = -1;
        } else if (!sugo.visible) versa.s = .12;
      }
      // pezzi in volo e appoggiati
      for (const p of pezzi) {
        const m = p.m;
        if (p.t < 2) p.t += dt;
        if (p.t < 0) continue;
        m.visible = true;
        if (p.t < p.dur) {
          const s = p.t / p.dur, f = TIPI[p.tipo].leggero ? Math.pow(s, 1.25) : s * s;
          const sway = TIPI[p.tipo].leggero ? Math.sin(p.t * 6 + p.fase) * .07 * (1 - s) : 0;
          m.position.set(p.x + p.dx * (1 - s) + sway, lerp(p.y0, p.y, f), p.z + p.dz * (1 - s));
          qa.copy(p.q0).slerp(p.q1, easeOut(s)); m.quaternion.copy(qa);
        } else {
          const a = p.t - p.dur;
          const rimbalzo = TIPI[p.tipo].leggero ? 0 : .02 * Math.abs(Math.sin(a * 16)) * Math.exp(-a * 10);
          m.position.set(p.x, p.y + rimbalzo, p.z); m.quaternion.copy(p.q1);
        }
        // cottura del pezzo
        const c = p.cuoce ? cottura.value : p.c;
        if (c !== p.c) {
          p.c = c;
          const t = p.tipo;
          if (t === 'mozzarella') {
            // fonde: si abbassa e si allarga, diventa lucida e color crema, qualche pezzo si dora
            m.scale.set(p.sc * (1 + .2 * c), p.sc * (1 - .62 * c), p.sc * (1 + .2 * c));
            p.mat.color.set(p.col0).lerp(qbColor.set(p.oro ? 0xd9a95f : COTTO.mozzarella), c * (p.oro ? .65 : 1));
            p.mat.roughness = lerp(.38, .22, c); p.mat.clearcoat = lerp(.45, .7, c);
            if (p.pozza) { p.pozza.visible = c > .01; p.pozza.material.opacity = Math.min(c * 1.3, 1); p.pozza.position.y = .032; }
          } else {
            if (COTTO[t] != null) p.mat.color.set(p.col0).lerp(qbColor.set(COTTO[t]), c);
            if (t === 'salame' && m.morphTargetInfluences) m.morphTargetInfluences[0] = c * p.cur;
            const strizza = { basilico: .15, rucola: .3, crudo: .18, funghi: .1 }[t] || 0;
            m.scale.setScalar(p.sc * (1 - strizza * c));
          }
        }
      }
      // forno
      if (forno.t >= 0) {
        forno.t += dt; const T2 = forno.t;
        const calore = T2 < .5 ? easeOut(T2 / .5) : T2 < 2.8 ? 1 : Math.max(0, 1 - (T2 - 2.8) / .6);
        const tremola = 1 + .18 * Math.sin(T2 * 23) * Math.sin(T2 * 7.3);
        fuoco.intensity = calore * 9 * tremola;
        brace.material.opacity = calore * .75 * tremola;
        matImpasto.emissiveIntensity = calore * .05;
        pizza.position.y = Math.sin(clamp(T2 / 3.4, 0, 1) * Math.PI) * .12;
        cottura.value = Math.max(cottura.value, easeInOut(clamp((T2 - .4) / 2.3, 0, 1)));
        matSugo.color.set(0xffffff).lerp(qbColor.set(0xc9958a), cottura.value);
        if (T2 > 3.4) { forno.t = -1; cotta = true; forno.vapore = 7; pizza.position.y = 0; fuoco.intensity = 0; brace.material.opacity = 0; matImpasto.emissiveIntensity = 0; const f = forno.fine; forno.fine = null; f?.(); }
      }
      // vapore dopo il forno
      if (forno.vapore > 0) forno.vapore -= dt;
      for (const v of vapori) {
        if (v.t < 0) {
          if (forno.vapore > 0 && Math.random() < dt * 5) { const [x, z] = inCorona(0, .7); Object.assign(v, { t: 0, x, z, d: tra(1.8, 2.8) }); v.s.visible = true; }
          continue;
        }
        v.t += dt; const s = v.t / v.d;
        if (s >= 1) { v.t = -1; v.s.visible = false; continue; }
        v.s.position.set(v.x + Math.sin(v.t * 2 + v.x * 9) * .06, .1 + s * 1.1, v.z);
        v.s.scale.setScalar(.25 + s * .6); v.s.material.opacity = Math.sin(s * Math.PI) * .16 * Math.min(forno.vapore / 2 + .3, 1);
      }
    },
  };
  return api;
}
