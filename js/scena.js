// Scena 3D del totem: un palco, sei oggetti (uno per settore), costruiti in codice.
// Materiali fotografici, arredi e luce da studio arrivano da assets/ (Poly Haven, CC0) dopo l'avvio:
// fino ad allora (o se mancano) restano le versioni disegnate in codice. Funziona senza rete.
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/addons/RoomEnvironment.js';
import { RoundedBoxGeometry } from '../vendor/addons/RoundedBoxGeometry.js';
import { GLTFLoader } from '../vendor/addons/GLTFLoader.js';
import { RGBELoader } from '../vendor/addons/RGBELoader.js';
import { risorsa } from './risorse.js';
import { creaPizza3d } from './pizza3d.js';

const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/* ---------- file esterni: texture fotografiche e modelli ---------- */
const caricatoreTex = new THREE.TextureLoader();
const cacheTex = {};
// set PBR di Poly Haven: colore, rilievo (normal OpenGL), ruvidità. Promessa che non fallisce mai (null se manca).
function pbr(id) {
  return (cacheTex[id] ||= Promise.all(['diff', 'nor', 'rough'].map(k => new Promise(ok => caricatoreTex.load(
    risorsa(`assets/tex/${id}_${k}.jpg`),
    t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (k === 'diff') t.colorSpace = THREE.SRGBColorSpace; ok(t); },
    undefined, () => ok(null)))))
    .then(([map, normalMap, roughnessMap]) => (map ? { map, normalMap, roughnessMap } : null)));
}
const caricatoreGltf = new GLTFLoader();
const modello3d = nome => new Promise(ok => caricatoreGltf.load(risorsa(`assets/mod/${nome}.glb`), g => ok(g.scene), undefined, () => ok(null)));
// livello 1: visto dalla telecamera ma non dall'ombra a contatto (aloni, luci finte, ombre disegnate)
const soloVista = o => { o.traverse(x => x.layers.set(1)); return o; };

/* ---------- texture disegnate al volo ---------- */
function tela(w, h, disegna, opz = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  disegna(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (opz.srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (opz.ripeti) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...opz.ripeti); }
  t.anisotropy = 4;
  return t;
}
const rumore = (ctx, w, h, min, max) => {
  const img = ctx.createImageData(w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = min + Math.random() * (max - min);
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
};
const texGrana = () => tela(256, 256, (ctx, w, h) => rumore(ctx, w, h, 70, 200), { ripeti: [3, 3] });
// scaglie per la vernice metallizzata
const texScaglie = () => tela(256, 256, (ctx, w, h) => {
  const img = ctx.createImageData(w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = 128 + (Math.random() - .5) * 120;
    img.data[i + 1] = 128 + (Math.random() - .5) * 120;
    img.data[i + 2] = 255; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}, { ripeti: [6, 6] });

/* ---------- 1. FARMACEUTICO: catalogo dei formati e espositore da configurare ---------- */
// Catalogo: un formato alla volta su un piedistallo (scatola, flacone, tubetto, blister), con colore della linea,
// disegno dell'etichetta, fondo e forma della compressa a scelta. Espositore: struttura da banco o da terra, le
// confezioni scelte compaiono sui ripiani. Prodotti inventati, senza marchio: tutte le grafiche sono disegnate qui.
const ORDINE_FORMATI = ['scatola', 'flacone', 'tubetto', 'blister'];
const INFO_FARMA = {
  scatola: { nome: ['Magnesio', 'e Potassio'], sotto: 'con vitamina B6', q: '30 compresse' },
  flacone: { nome: ['Propoli', 'e Miele'], sotto: 'sciroppo, gusto agrumi', q: '150 ml' },
  tubetto: { nome: ['Crema', 'Lenitiva'], sotto: 'aloe e calendula', q: '50 ml' },
};
const FONT_F = 'Jost, Helvetica, sans-serif';
const chiaro = hex => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * .3 + ((n >> 8) & 255) * .59 + (n & 255) * .11) > 150; };
const contrasto = c => (chiaro(c) ? '#262a31' : '#f4f6f7');
const baseEt = a => (a.disegno === 'pieno' ? a.colore : a.fondo);
const coloreTitolo = a => { const b = baseEt(a); if (a.disegno === 'pieno') return contrasto(b); return chiaro(b) === chiaro(a.colore) ? contrasto(b) : a.colore; };
// numeri finti ma sempre uguali (righe di testo, codice a barre)
const semeFarma = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
// segno della linea al posto del marchio: una capsula a due colori
function disegnaCapsula(ctx, cx, cy, lung, alto, colore, chiaroC) {
  const r = alto / 2;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-.5);
  ctx.beginPath(); ctx.roundRect(-lung / 2, -r, lung, alto, r); ctx.fillStyle = chiaroC; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = colore; ctx.fillRect(0, -r, lung / 2, alto); ctx.restore();
  ctx.lineWidth = alto * .09; ctx.strokeStyle = colore; ctx.stroke();
  ctx.restore();
}
// il disegno scelto, dalla quota y0 fino in fondo
function decoro(ctx, W, H, a, y0) {
  const h = H - y0;
  ctx.save(); ctx.fillStyle = a.colore;
  if (a.disegno === 'onda') {
    ctx.beginPath(); ctx.moveTo(0, y0 + h * .2); ctx.bezierCurveTo(W * .35, y0 - h * .05, W * .65, y0 + h * .38, W, y0 + h * .06); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
    ctx.globalAlpha = .35;
    ctx.beginPath(); ctx.moveTo(0, y0 + h * .02); ctx.bezierCurveTo(W * .4, y0 - h * .2, W * .7, y0 + h * .2, W, y0 - h * .1); ctx.lineTo(W, y0 + h * .2); ctx.bezierCurveTo(W * .65, y0 + h * .4, W * .35, y0, 0, y0 + h * .3); ctx.fill();
  } else if (a.disegno === 'fasce') {
    const s = h * .3;
    ctx.fillRect(0, y0 + s, W, H);
    ctx.beginPath(); ctx.rect(0, y0, W, s); ctx.clip();
    const p = Math.max(W, H) * .07;
    for (let x = -s; x < W + s; x += p) { ctx.beginPath(); ctx.moveTo(x, y0 + s); ctx.lineTo(x + p * .4, y0 + s); ctx.lineTo(x + p * .4 + s, y0); ctx.lineTo(x + s, y0); ctx.fill(); }
  } else if (a.disegno === 'cerchi') {
    ctx.fillRect(0, y0 + h * .42, W, H);
    const R = Math.min(W, h * 1.6);
    for (const [x, y, r] of [[.08, .45, .3], [.5, .4, .22], [.95, .3, .34]]) { ctx.beginPath(); ctx.arc(W * x, y0 + h * y, R * r, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = .5;
    for (const [x, y, r] of [[.72, .08, .07], [.28, .12, .05], [.85, -.05, .04]]) { ctx.beginPath(); ctx.arc(W * x, y0 + h * y, R * r, 0, TAU); ctx.fill(); }
  } else {
    // tinta piena: in fondo una fascia del colore di fondo
    ctx.fillStyle = a.fondo; ctx.fillRect(0, y0 + h * .35, W, H);
  }
  ctx.restore();
}
const coloreQ = a => (a.disegno === 'pieno' ? contrasto(a.fondo) : contrasto(a.colore));
function intestazione(ctx, x, y, s, a) {
  const b = baseEt(a), tx = contrasto(b);
  disegnaCapsula(ctx, x + s * 1.3, y, s * 2.5, s * .9, a.disegno === 'pieno' ? tx : a.colore, chiaro(b) ? '#ffffff' : b);
  ctx.save(); ctx.fillStyle = tx; ctx.globalAlpha = .8; ctx.font = `600 ${s * .62}px ${FONT_F}`; ctx.textAlign = 'left';
  ctx.letterSpacing = `${s * .1}px`; ctx.fillText('INTEGRATORE ALIMENTARE', x + s * 3, y + s * .22); ctx.restore();
}
// fronte di una confezione in verticale (scatola)
function etFronte(ctx, W, H, info, a) {
  const b = baseEt(a), tx = contrasto(b), m = W * .09;
  ctx.fillStyle = b; ctx.fillRect(0, 0, W, H);
  decoro(ctx, W, H, a, H * .66);
  intestazione(ctx, m, H * .08, W * .058, a);
  ctx.textAlign = 'left'; ctx.fillStyle = coloreTitolo(a); ctx.font = `700 ${W * .14}px ${FONT_F}`;
  ctx.fillText(info.nome[0], m, H * .26); ctx.fillText(info.nome[1], m, H * .26 + W * .15);
  ctx.fillStyle = tx; ctx.globalAlpha = .75; ctx.font = `400 ${W * .058}px ${FONT_F}`; ctx.fillText(info.sotto, m, H * .26 + W * .26);
  let x = m; ctx.font = `500 ${W * .034}px ${FONT_F}`; ctx.lineWidth = W * .005; ctx.strokeStyle = tx; ctx.globalAlpha = .7;
  for (const t of ['Senza glutine', 'Senza lattosio']) {
    const tw = ctx.measureText(t).width + W * .06;
    ctx.beginPath(); ctx.roundRect(x, H * .53, tw, W * .07, W * .035); ctx.stroke(); ctx.fillText(t, x + W * .03, H * .53 + W * .047); x += tw + W * .025;
  }
  ctx.globalAlpha = 1; ctx.fillStyle = coloreQ(a); ctx.font = `700 ${W * .085}px ${FONT_F}`; ctx.textAlign = 'right';
  ctx.fillText(info.q, W - m, H * .93);
}
// etichetta in orizzontale (flacone e tubetto)
function etOrizzontale(ctx, L, A, info, a) {
  const b = baseEt(a), tx = contrasto(b), m = L * .1;
  decoro(ctx, L, A, a, A * .68);
  intestazione(ctx, m, A * .13, A * .07, a);
  ctx.textAlign = 'left'; ctx.fillStyle = coloreTitolo(a); ctx.font = `700 ${A * .17}px ${FONT_F}`;
  ctx.fillText(`${info.nome[0]} ${info.nome[1]}`, m, A * .42);
  ctx.fillStyle = tx; ctx.globalAlpha = .75; ctx.font = `400 ${A * .075}px ${FONT_F}`; ctx.fillText(info.sotto, m, A * .55);
  ctx.globalAlpha = 1; ctx.fillStyle = coloreQ(a); ctx.font = `700 ${A * .1}px ${FONT_F}`; ctx.textAlign = 'right';
  ctx.fillText(info.q, L - m, A * .92);
}
// testo finto: righe grigie, titoletti nel colore della linea
function righeTesto(ctx, x, y, w, a, b, titoli, rnd, passo) {
  const tx = contrasto(b), tit = chiaro(b) === chiaro(a.colore) ? tx : a.colore;
  for (const t of titoli) {
    ctx.fillStyle = tit; ctx.globalAlpha = 1; ctx.font = `700 ${passo * 1.25}px ${FONT_F}`; ctx.textAlign = 'left'; ctx.fillText(t, x, y); y += passo * 1.2;
    ctx.fillStyle = tx; ctx.globalAlpha = .32;
    const n = 3 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) { ctx.fillRect(x, y - passo * .55, w * (i === n - 1 ? .35 + rnd() * .3 : .82 + rnd() * .18), passo * .42); y += passo * .9; }
    y += passo * .7;
  }
  ctx.globalAlpha = 1;
  return y;
}
function codiceBarre(ctx, x, y, w, h) {
  const rnd = semeFarma(7);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#16181b';
  let cx = x + w * .08;
  while (cx < x + w * .92) { const s = w * (.006 + rnd() * .016); if (rnd() > .4) ctx.fillRect(cx, y + h * .1, s, h * .66); cx += s + w * .008; }
  ctx.font = `500 ${h * .16}px ${FONT_F}`; ctx.textAlign = 'center'; ctx.fillText('8 012345 678905', x + w / 2, y + h * .93);
}
function etRetro(ctx, W, H, info, a) {
  const b = a.fondo, m = W * .09;
  ctx.fillStyle = b; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = a.colore; ctx.fillRect(0, 0, W, H * .09);
  ctx.fillStyle = contrasto(a.colore); ctx.font = `600 ${W * .055}px ${FONT_F}`; ctx.textAlign = 'left';
  ctx.fillText(`${info.nome[0]} ${info.nome[1]}`, m, H * .058);
  righeTesto(ctx, m, H * .15, W - 2 * m, a, b, ['Ingredienti', "Modo d'uso", 'Avvertenze'], semeFarma(3), W * .04);
  codiceBarre(ctx, m, H * .8, W * .46, H * .12);
  ctx.fillStyle = contrasto(b); ctx.globalAlpha = .7; ctx.font = `500 ${W * .032}px ${FONT_F}`; ctx.textAlign = 'right';
  ctx.fillText('Lotto 24B17', W - m, H * .85); ctx.fillText('Scad. 03/2028', W - m, H * .89); ctx.globalAlpha = 1;
}
function etLato(ctx, W, H, info, a) {
  const b = baseEt(a);
  ctx.fillStyle = b; ctx.fillRect(0, 0, W, H);
  decoro(ctx, W, H, a, H * .8);
  ctx.save(); ctx.translate(W * .62, H * .74); ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = coloreTitolo(a); ctx.font = `700 ${W * .3}px ${FONT_F}`; ctx.textAlign = 'left';
  ctx.fillText(`${info.nome[0]} ${info.nome[1]}`, 0, 0);
  ctx.fillStyle = contrasto(b); ctx.globalAlpha = .7; ctx.font = `500 ${W * .16}px ${FONT_F}`; ctx.fillText(info.q, 0, W * .25);
  ctx.restore();
}
function etTesta(ctx, W, H, a) {
  ctx.fillStyle = a.colore; ctx.fillRect(0, 0, W, H);
  disegnaCapsula(ctx, W / 2, H / 2, H * .7, H * .26, contrasto(a.colore), a.colore);
}
// posizione delle dieci cupole sul blister (unità del modello) e sulla tela
const BL_W = .56, BL_H = .9;
const CELLE = []; for (let r = 0; r < 5; r++) for (let c = 0; c < 2; c++) CELLE.push([(c - .5) * .26, .29 - r * .162]);
function bordiTondi(ctx, W, H) {
  ctx.globalCompositeOperation = 'destination-in';
  ctx.beginPath(); ctx.roundRect(0, 0, W, H, W * .07); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
}
function perforazioni(ctx, W, H) {
  ctx.save(); ctx.strokeStyle = 'rgba(30,34,40,.28)'; ctx.lineWidth = W * .006; ctx.setLineDash([W * .014, W * .01]);
  ctx.beginPath(); ctx.moveTo(W / 2, H * .11); ctx.lineTo(W / 2, H);
  for (let r = 1; r < 5; r++) { const y = (.5 - (.29 - (r - .5) * .162) / BL_H) * H; ctx.moveTo(0, y); ctx.lineTo(W, y); }
  ctx.stroke(); ctx.restore();
}
function blFronte(ctx, W, H, info, a) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#e6e9ec'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = a.colore; ctx.fillRect(0, 0, W, H * .1);
  ctx.fillStyle = contrasto(a.colore); ctx.font = `600 ${W * .05}px ${FONT_F}`; ctx.textAlign = 'left';
  ctx.fillText(`${info.nome[0]} ${info.nome[1]}`, W * .07, H * .064);
  ctx.textAlign = 'right'; ctx.font = `500 ${W * .04}px ${FONT_F}`; ctx.fillText('10 compresse', W * .93, H * .064);
  perforazioni(ctx, W, H);
  ctx.fillStyle = a.colore; ctx.font = `600 ${W * .03}px ${FONT_F}`; ctx.textAlign = 'center';
  for (const [x, y] of CELLE) ctx.fillText(info.nome[0].toUpperCase(), (x / BL_W + .5) * W, (.5 - y / BL_H) * H + H * .062);
  bordiTondi(ctx, W, H);
}
function blRetro(ctx, W, H, info, a) {
  const b = baseEt(a);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = b; ctx.fillRect(0, 0, W, H);
  decoro(ctx, W, H, a, H * .84);
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-.45);
  ctx.fillStyle = coloreTitolo(a); ctx.globalAlpha = .85; ctx.font = `600 ${W * .05}px ${FONT_F}`; ctx.textAlign = 'center';
  for (let r = -9; r <= 9; r++) ctx.fillText(`${info.nome[0]} ${info.nome[1]}  ·  ${info.nome[0]} ${info.nome[1]}`, (r % 2) * W * .2, r * H * .075);
  ctx.restore();
  perforazioni(ctx, W, H);
  ctx.fillStyle = coloreQ(a); ctx.font = `500 ${W * .034}px ${FONT_F}`; ctx.textAlign = 'center';
  ctx.fillText('Lotto 24B17 · Scad. 03/2028', W / 2, H * .96);
  bordiTondi(ctx, W, H);
}
// tubetto: sezione tonda vicino al tappo, schiacciata in fondo (come quelli veri)
function geoTubetto(r, L, nu = 72, nv = 44) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) {
    const v = j / nv, s = clamp((v - .1) / .85, 0, 1), f = s * s * (3 - 2 * s);
    const ax = r * (1 + .57 * f), bz = r * (1 - .95 * f);
    for (let i = 0; i <= nu; i++) {
      const u = i / nu, th = (u - .5) * TAU;
      pos.push(ax * Math.sin(th), v * L, bz * Math.cos(th)); uv.push(u, v);
    }
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}
// righe in rilievo: zigrinatura dei tappi e piega del tubetto
const texRighe = (n, vert) => tela(512, 64, (ctx, w, h) => {
  ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < n; i++) { if (vert) ctx.fillRect((i / n) * w, 0, w / n * .45, h); else ctx.fillRect(0, (i / n) * h, w, h / n * .45); }
});

function farmaceutico() {
  const g = new THREE.Group();
  const laccato = new THREE.MeshPhysicalMaterial({ color: 0xf2f3f1, roughness: .32, clearcoat: .5 });
  const vetro = new THREE.MeshPhysicalMaterial({ color: 0xdff3ee, roughness: .04, transparent: true, opacity: .28, clearcoat: 1, depthWrite: false });
  const linea = new THREE.MeshPhysicalMaterial({ color: 0x1d5fbf, roughness: .35, clearcoat: .6 });
  const box = (w, h, d, mat, x, y, z, r = .015) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat); m.position.set(x, y, z); return m; };

  /* --- grafiche: ogni tela si ridisegna quando cambia l'aspetto --- */
  const aspetto = { colore: '#1d5fbf', disegno: 'onda', fondo: '#f7f8f6', compressa: 'tonda' };
  const tele = [];
  const nuovaTela = (w, h, disegna) => { const t = tela(w, h, () => {}, { srgb: true }); t.anisotropy = 8; tele.push({ t, disegna }); return t; };
  const stampa = (map, extra = {}) => new THREE.MeshPhysicalMaterial({ map, roughness: .42, clearcoat: .35, clearcoatRoughness: .25, ...extra });
  const I = INFO_FARMA;
  const mFronte = stampa(nuovaTela(600, 1024, (c, w, h) => etFronte(c, w, h, I.scatola, aspetto)));
  const mRetro = stampa(nuovaTela(600, 1024, (c, w, h) => etRetro(c, w, h, I.scatola, aspetto)));
  const mLato = stampa(nuovaTela(224, 1024, (c, w, h) => etLato(c, w, h, I.scatola, aspetto)));
  const mTesta = stampa(nuovaTela(600, 216, (c, w, h) => etTesta(c, w, h, aspetto)));
  const mEtFlacone = stampa(nuovaTela(1024, 640, (c, w, h) => { c.fillStyle = baseEt(aspetto); c.fillRect(0, 0, w, h); etOrizzontale(c, w, h, I.flacone, aspetto); }), { clearcoat: .6 });
  const mTubo = stampa(nuovaTela(1024, 1024, (c, w, h) => {
    const b = baseEt(aspetto); c.fillStyle = b; c.fillRect(0, 0, w, h);
    // davanti (metà centrale della tela) l'etichetta che corre lungo il tubetto, dietro il testo
    c.save(); c.translate(w * .25, h); c.rotate(-Math.PI / 2); etOrizzontale(c, h, w * .5, I.tubetto, aspetto); c.restore();
    c.save(); c.translate(w * .78, h * .88); c.rotate(-Math.PI / 2);
    righeTesto(c, 0, 0, h * .7, aspetto, b, ['Ingredienti', "Modo d'uso"], semeFarma(5), w * .02); c.restore();
    c.fillStyle = aspetto.colore; c.fillRect(0, 0, w, h * .04);
  }), { roughness: .3, clearcoat: .7 });
  const mBlF = new THREE.MeshPhysicalMaterial({ map: nuovaTela(640, 1024, (c, w, h) => blFronte(c, w, h, I.scatola, aspetto)), metalness: .9, roughness: .3, alphaTest: .5 });
  const mBlR = new THREE.MeshPhysicalMaterial({ map: nuovaTela(640, 1024, (c, w, h) => blRetro(c, w, h, I.scatola, aspetto)), metalness: .55, roughness: .35, alphaTest: .5 });
  const ridisegna = () => { for (const { t, disegna } of tele) { const c = t.image; disegna(c.getContext('2d'), c.width, c.height); t.needsUpdate = true; } };

  const interno = new THREE.MeshStandardMaterial({ color: 0xe8e5de, roughness: .85 });
  const ambra = new THREE.MeshPhysicalMaterial({ color: 0x5c2a0a, roughness: .05, clearcoat: 1, clearcoatRoughness: .02, specularIntensity: 1, ior: 1.5 });
  const righeV = texRighe(90, true); righeV.wrapS = THREE.RepeatWrapping;
  const tappoMat = new THREE.MeshPhysicalMaterial({ color: 0x1d5fbf, roughness: .38, clearcoat: .4, bumpMap: righeV, bumpScale: 3 });
  const plasticaFondo = new THREE.MeshPhysicalMaterial({ color: 0xf7f8f6, roughness: .32, clearcoat: .6 });
  const pieghe = texRighe(28, false);
  const piegaMat = new THREE.MeshPhysicalMaterial({ color: 0xf7f8f6, roughness: .4, clearcoat: .3, bumpMap: pieghe, bumpScale: 4 });
  const misurinoMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .15, transparent: true, opacity: .42, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide });
  const alluminio = new THREE.MeshPhysicalMaterial({ color: 0xd9dde2, metalness: 1, roughness: .28 });
  const pvc = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .04, transparent: true, opacity: .28, clearcoat: 1, depthWrite: false });
  const compressaMat = new THREE.MeshStandardMaterial({ color: 0xf5f3ee, roughness: .55 });
  const capsulaMat = new THREE.MeshPhysicalMaterial({ color: 0x1d5fbf, roughness: .22, clearcoat: .8 });

  /* --- geometrie condivise (una per tipo, mai ricreate) --- */
  const SC = { w: .56, h: .95, d: .2, t: .006 };
  const G = {
    pannelloFR: new THREE.BoxGeometry(SC.w, SC.h, SC.t),
    pannelloLato: new THREE.BoxGeometry(SC.t, SC.h, SC.d - 2 * SC.t),
    pannelloBase: new THREE.BoxGeometry(SC.w, SC.t, SC.d),
    lembo: new THREE.BoxGeometry(SC.w, .055, SC.t),
    flacone: new THREE.LatheGeometry([[0, 0], [.27, 0], [.3, .02], [.31, .06], [.31, .7], [.302, .78], [.27, .86], [.2, .94], [.145, .98], [.13, 1.02], [.13, 1.04], [.145, 1.05], [.145, 1.07], [.13, 1.08], [.13, 1.16], [0, 1.16]].map(([x, y]) => new THREE.Vector2(x, y)), 72),
    etFlacone: new THREE.CylinderGeometry(.313, .313, .5, 72, 1, true, -1.1, 2.7),
    tappoF: new THREE.CylinderGeometry(.158, .158, .2, 96, 1),
    misurino: new THREE.LatheGeometry([[0, 0], [.2, 0], [.215, .27], [.205, .275], [.19, .015], [0, .015]].map(([x, y]) => new THREE.Vector2(x, y)), 64),
    tacca: new THREE.TorusGeometry(.212, .0035, 6, 64, 1.2),
    tubo: geoTubetto(.19, .98),
    spalla: new THREE.LatheGeometry([[.05, 0], [.06, .02], [.17, .07], [.19, .1]].map(([x, y]) => new THREE.Vector2(x, y)), 72),
    beccuccio: new THREE.CylinderGeometry(.045, .05, .06, 32),
    tappoT: new THREE.CylinderGeometry(.11, .125, .16, 72),
    piega: new THREE.BoxGeometry(.6, .075, .016),
    carta: new THREE.BoxGeometry(BL_W, BL_H, .012),
    leggio: new RoundedBoxGeometry(.5, .05, .32, 2, .01),
    leggioRetro: new RoundedBoxGeometry(.5, .5, .02, 2, .008),
  };
  // compresse e cupole per forma: tonda, ovale, capsula (A e B sono le due metà della capsula)
  const pastiglia = new THREE.LatheGeometry([[0, -.018], [.048, -.018], [.058, -.011], [.06, 0], [.058, .011], [.048, .018], [0, .018]].map(([x, y]) => new THREE.Vector2(x, y)), 40).rotateX(Math.PI / 2);
  const cupola = new THREE.SphereGeometry(.07, 40, 14, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, .62);
  const mezza = new THREE.LatheGeometry([[0, -.094], [.019, -.088], [.028, -.075], [.032, -.055], [.032, 0], [0, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 32).rotateZ(Math.PI / 2);
  const FORME = {
    tonda: { A: pastiglia, dome: cupola },
    ovale: { A: pastiglia.clone().scale(1.45, .95, 1), dome: cupola.clone().scale(1.45, .95, 1) },
    capsula: { A: mezza, B: mezza.clone().rotateZ(Math.PI), dome: new THREE.CapsuleGeometry(.046, .12, 10, 24).rotateZ(Math.PI / 2).scale(1, 1, 1.3) },
  };

  // registro delle compresse e delle cupole di tutte le copie (catalogo, scatola, ripiani)
  let registro = [];
  function applicaForma(o) {
    const f = FORME[aspetto.compressa], ruolo = o.userData.ruolo;
    if (ruolo === 'cupola') o.geometry = f.dome;
    else if (ruolo === 'pillA') { o.geometry = f.A; o.material = f.B ? capsulaMat : compressaMat; }
    else if (ruolo === 'pillB') { o.visible = !!f.B; if (f.B) o.geometry = f.B; }
  }
  function registra(radice) { radice.traverse(o => { if (o.userData.ruolo) { registro.push(o); applicaForma(o); } }); }

  /* --- i quattro formati --- */
  const costruisci = {
    blister() {
      const p = new THREE.Group();
      p.add(new THREE.Mesh(G.carta, [alluminio, alluminio, alluminio, alluminio, mBlF, mBlR]));
      const prima = [];
      CELLE.forEach(([x, y], i) => {
        const d = new THREE.Mesh(cupola, pvc); d.position.set(x, y, .006); d.renderOrder = 2; d.userData.ruolo = 'cupola'; p.add(d);
        const pa = new THREE.Mesh(pastiglia, compressaMat); pa.userData.ruolo = 'pillA';
        const pb = new THREE.Mesh(mezza, compressaMat); pb.userData.ruolo = 'pillB';
        const q = new THREE.Group(); q.position.set(x, y, .03); q.add(pa, pb); p.add(q);
        if (i === 0) prima.push(q);
      });
      // aperto: la prima compressa esce dalla sua cupola
      p.userData.apri = e => { const q = prima[0]; q.position.z = .03 + e * .2; q.position.y = CELLE[0][1] + e * .08; q.rotation.y = e * 1.2; };
      return p;
    },
    scatola() {
      const p = new THREE.Group();
      const fr = new THREE.Mesh(G.pannelloFR, [interno, interno, interno, interno, mFronte, interno]); fr.position.set(0, SC.h / 2, SC.d / 2 - SC.t / 2);
      const re = new THREE.Mesh(G.pannelloFR, [interno, interno, interno, interno, interno, mRetro]); re.position.set(0, SC.h / 2, -SC.d / 2 + SC.t / 2);
      const sx = new THREE.Mesh(G.pannelloLato, [interno, mLato, interno, interno, interno, interno]); sx.position.set(-SC.w / 2 + SC.t / 2, SC.h / 2, 0);
      const dx = new THREE.Mesh(G.pannelloLato, [mLato, interno, interno, interno, interno, interno]); dx.position.set(SC.w / 2 - SC.t / 2, SC.h / 2, 0);
      const fondo = new THREE.Mesh(G.pannelloBase, [interno, interno, interno, mTesta, interno, interno]); fondo.position.y = SC.t / 2;
      p.add(fr, re, sx, dx, fondo);
      // coperchio incernierato dietro, con il lembo che entra davanti
      const cerniera = new THREE.Group(); cerniera.position.set(0, SC.h, -SC.d / 2); p.add(cerniera);
      const coperchio = new THREE.Mesh(G.pannelloBase, [interno, interno, mTesta, interno, interno, interno]); coperchio.position.set(0, SC.t / 2, SC.d / 2); cerniera.add(coperchio);
      const lembo = new THREE.Mesh(G.lembo, interno); lembo.position.set(0, -.0275, SC.d - SC.t); cerniera.add(lembo);
      const dentro = costruisci.blister(); dentro.scale.setScalar(.9); dentro.position.set(0, .44, 0); p.add(dentro);
      p.userData.apri = e => { cerniera.rotation.x = -e * 1.95; dentro.position.y = .44 + e * .62; };
      return p;
    },
    flacone() {
      const p = new THREE.Group();
      p.add(new THREE.Mesh(G.flacone, ambra));
      const et = new THREE.Mesh(G.etFlacone, mEtFlacone); et.position.y = .37; p.add(et);
      const tappo = new THREE.Group(); tappo.position.y = 1.08; p.add(tappo);
      const t = new THREE.Mesh(G.tappoF, tappoMat); t.position.y = .1; tappo.add(t);
      // misurino trasparente capovolto sul tappo, con le tacche
      const mis = new THREE.Group(); mis.position.y = 1.32; p.add(mis);
      const coppa = new THREE.Mesh(G.misurino, misurinoMat); coppa.rotation.x = Math.PI; coppa.renderOrder = 3; mis.add(coppa);
      for (const y of [-.08, -.14, -.2]) { const tc = new THREE.Mesh(G.tacca, alluminio); tc.rotation.x = Math.PI / 2; tc.rotation.z = .9; tc.position.y = y; mis.add(tc); }
      p.userData.apri = e => {
        const a = clamp(e * 1.7, 0, 1), b = clamp(e * 1.7 - .7, 0, 1);
        mis.position.set(a * .56, (1 - a) * 1.32 + Math.sin(a * Math.PI) * .4, 0); mis.rotation.z = -a * Math.PI;
        tappo.position.y = 1.08 + b * .3; tappo.rotation.y = b * 4;
      };
      return p;
    },
    tubetto() {
      const p = new THREE.Group();
      const tappo = new THREE.Mesh(G.tappoT, tappoMat); tappo.position.y = .08; p.add(tappo);
      const corpo = new THREE.Group(); corpo.position.y = .16; p.add(corpo);
      const becc = new THREE.Mesh(G.beccuccio, plasticaFondo); becc.position.y = -.01; corpo.add(becc);
      const sp = new THREE.Mesh(G.spalla, plasticaFondo); sp.position.y = .02; corpo.add(sp);
      const tubo = new THREE.Mesh(G.tubo, mTubo); tubo.position.y = .12; corpo.add(tubo);
      const pg = new THREE.Mesh(G.piega, piegaMat); pg.position.y = .12 + .98 + .03; corpo.add(pg);
      p.userData.apri = e => { corpo.position.y = .16 + e * .3; tappo.rotation.y = e * 3; };
      return p;
    },
    // blister in piedi sul suo leggio trasparente
    blisterLeggio() {
      const p = new THREE.Group();
      const b = costruisci.blister(); b.position.set(0, .49, 0); b.rotation.x = -.14; p.add(b);
      const base = new THREE.Mesh(G.leggio, vetro); base.position.set(0, .025, .02); base.renderOrder = 2; p.add(base);
      const dietro = new THREE.Mesh(G.leggioRetro, vetro); dietro.position.set(0, .27, -.07); dietro.rotation.x = -.14; dietro.renderOrder = 2; p.add(dietro);
      p.userData.apri = b.userData.apri;
      return p;
    },
  };
  const DOVE = { scatola: 'scatola', flacone: 'flacone', tubetto: 'tubetto', blister: 'blisterLeggio' };

  /* --- catalogo: un formato alla volta su un piedistallo tondo --- */
  const cat = new THREE.Group(); g.add(cat);
  const PIANO_Y = -.72;
  { const ped = new THREE.Mesh(new THREE.CylinderGeometry(.82, .86, .18, 72), laccato); ped.position.y = PIANO_Y - .09; cat.add(ped);
    const anello = new THREE.Mesh(new THREE.TorusGeometry(.84, .014, 8, 120), linea); anello.rotation.x = Math.PI / 2; anello.position.y = PIANO_Y - .02; cat.add(anello); }
  const GRANDE = { scatola: 1.6, flacone: 1.3, tubetto: 1.4, blister: 1.75 };
  const pezzi = {};
  for (const k of ORDINE_FORMATI) {
    const p = costruisci[DOVE[k]]();
    const porta = new THREE.Group(); porta.position.set(0, PIANO_Y, 0); porta.add(p); cat.add(porta);
    p.userData.stato = { porta, k: 0, aperta: 0, grande: GRANDE[k] };
    pezzi[k] = p;
  }
  registra(cat);

  /* --- espositore: struttura da banco (3 ripiani) o da terra (5), con i posti da riempire --- */
  const esp = new THREE.Group(); esp.visible = false; g.add(esp);
  const PER_RIPIANO = 5, PASSO_R = .62;
  const tTesta = tela(1024, 256, (ctx, w, h) => disegnaCapsula(ctx, w / 2, h / 2, 300, 112, 'rgba(255,255,255,.35)', '#ffffff'), { srgb: true });
  const strutture = {};
  for (const [id, ripiani, alzo] of [['banco', 3, 0], ['terra', 5, .34]]) {
    const s = new THREE.Group();
    const alto = alzo + ripiani * PASSO_R + .14;
    if (alzo) s.add(box(2.3, alzo, .66, laccato, 0, alzo / 2, 0, .02));
    s.add(box(2.3, .08, .7, laccato, 0, alzo + .04, 0, .02));
    s.add(box(2.3, alto, .06, laccato, 0, alto / 2, -.33, .02));
    for (const sx of [-1, 1]) s.add(box(.06, alto, .7, laccato, sx * 1.15, alto / 2, 0, .02));
    s.add(box(2.36, .42, .1, linea, 0, alto + .21, -.3));
    const segno = new THREE.Mesh(new THREE.PlaneGeometry(.9, .225), new THREE.MeshBasicMaterial({ map: tTesta, transparent: true, toneMapped: false }));
    segno.position.set(0, alto + .21, -.245); s.add(segno);
    const posti = [];
    for (let r = 0; r < ripiani; r++) {
      const y = alzo + .08 + r * PASSO_R;
      if (r > 0) { const v = box(2.24, .025, .6, vetro, 0, y, 0, .006); v.renderOrder = 2; s.add(v); }
      for (let i = 0; i < PER_RIPIANO; i++) posti.push(new THREE.Vector3(-.84 + i * .42, y + .013, .04));
    }
    // dall'alto in basso: i primi prodotti finiscono all'altezza degli occhi
    posti.sort((a, b) => b.y - a.y || a.x - b.x);
    const sopra = alto + .42;
    s.position.y = -1.15; s.scale.setScalar(Math.min(1, 2.6 / sopra));
    s.visible = false; s.userData = { posti, sopra, k: 0, messi: [] };
    esp.add(s); strutture[id] = s;
  }
  // confezioni piccole per i ripiani: un modello per formato, poi copie che condividono geometrie e materiali
  const PICCOLO = { scatola: .56, flacone: .37, tubetto: .4, blister: .55 };
  const modelliPiccoli = Object.fromEntries(ORDINE_FORMATI.map(k => { const m = costruisci[DOVE[k]](); m.scale.setScalar(PICCOLO[k]); return [k, m]; }));
  const piccolo = k => { const c = modelliPiccoli[k].clone(); registra(c); return c; };

  let attuale = 'scatola', apertaVerso = 0, vista = 'catalogo', mix = 0, struttura = 'banco', conteggi = {};
  g.rotation.set(.1, -.2, 0); g.position.y = -.1;

  // tiene nel registro solo ciò che è ancora in scena
  const pulisci = () => { registro = registro.filter(o => { let x = o; while (x && x !== g) x = x.parent; return !!x; }); };
  function disponi() {
    const s = strutture[struttura], d = s.userData;
    const voluti = [];
    for (const k of ORDINE_FORMATI) for (let i = 0; i < (conteggi[k] || 0); i++) voluti.push(k);
    d.posti.forEach((p, i) => {
      const v = voluti[i] || null, ora = d.messi[i];
      if (ora && ora.userData.tipo === v) return;
      if (ora) s.remove(ora);
      d.messi[i] = null;
      if (!v) return;
      const m = new THREE.Group(); m.add(piccolo(v)); m.position.copy(p);
      m.userData = { tipo: v, k: 0 }; m.scale.setScalar(.001); s.add(m); d.messi[i] = m;
    });
    pulisci();
  }

  const api = {
    gruppo: g,
    formato(n) { if (pezzi[n]) attuale = n; },
    colore(hex) { aspetto.colore = hex; linea.color.set(hex); tappoMat.color.set(hex); capsulaMat.color.set(hex); ridisegna(); },
    disegno(v) { aspetto.disegno = v; ridisegna(); },
    fondo(hex) { aspetto.fondo = hex; plasticaFondo.color.set(hex); piegaMat.color.set(hex); ridisegna(); },
    compressa(v) { if (!FORME[v]) return; aspetto.compressa = v; pulisci(); registro.forEach(applicaForma); },
    confezione(v) { apertaVerso = v === 'aperta' ? 1 : 0; },
    // la scheda aperta nel totem decide cosa si vede: catalogo o espositore
    scheda(nome) { if (nome === 'espositore') vista = 'espositore'; else if (nome === 'mostra') vista = 'catalogo'; },
    struttura(id) { if (!strutture[id] || id === struttura) return; struttura = id; disponi(); },
    riempi(c) { conteggi = { ...c }; disponi(); },
    reimposta() {
      Object.assign(aspetto, { disegno: 'onda' });
      api.fondo('#f7f8f6'); api.compressa('tonda');
      api.formato('scatola'); api.colore('#1d5fbf'); api.confezione('chiusa');
      vista = 'catalogo'; struttura = 'banco'; conteggi = {};
      for (const s of Object.values(strutture)) { for (const m of s.userData.messi) if (m) s.remove(m); s.userData.messi = []; }
      pulisci();
    },
    aggiorna(dt, t) {
      const k4 = 1 - Math.exp(-dt * 4), k6 = 1 - Math.exp(-dt * 6);
      // passaggio catalogo ↔ espositore: uno si ritira mentre l'altro cresce
      mix = lerp(mix, vista === 'espositore' ? 1 : 0, k4);
      const eC = easeOut(clamp(1 - mix * 1.6, 0, 1)), eE = easeOut(clamp(mix * 1.6 - .6, 0, 1));
      cat.visible = eC > .002; cat.scale.setScalar(Math.max(eC, .001));
      esp.visible = eE > .002; esp.scale.setScalar(Math.max(eE, .001));
      for (const n of ORDINE_FORMATI) {
        const p = pezzi[n], u = p.userData.stato, sel = n === attuale;
        // uno alla volta: il vecchio si ritira, il nuovo sale quando l'altro è quasi sparito
        const altri = ORDINE_FORMATI.some(m => m !== n && pezzi[m].userData.stato.k > .15);
        u.k = sel ? (altri ? u.k : Math.min(1, u.k + dt * 2.4)) : Math.max(0, u.k - dt * 4);
        u.aperta = lerp(u.aperta, sel ? apertaVerso : 0, k4);
        const e = sel ? easeOut(u.k) + Math.sin(u.k * Math.PI) * .08 : easeInOut(u.k);
        p.visible = u.k > .005;
        u.porta.scale.setScalar(Math.max(u.grande * e, .001));
        u.porta.rotation.y = (1 - e) * (sel ? -1.1 : 1.1);
        p.rotation.y = sel ? Math.sin(t * .5) * .25 : 0;
        p.userData.apri(easeInOut(clamp(u.aperta, 0, 1)));
      }
      for (const [id, s] of Object.entries(strutture)) {
        const d = s.userData;
        d.k = lerp(d.k, id === struttura ? 1 : 0, k6);
        s.visible = d.k > .01;
        const base = Math.min(1, 2.6 / d.sopra);
        s.scale.setScalar(Math.max(base * easeOut(d.k), .001));
        for (const m of d.messi) if (m) {
          m.userData.k = Math.min(1, m.userData.k + dt * 3.2);
          const x = m.userData.k, pop = x < 1 ? easeOut(x) + Math.sin(x * Math.PI) * .18 : 1;
          m.scale.setScalar(Math.max(pop, .001));
        }
      }
    },
  };
  api.reimposta();
  return api;
}

/* ---------- 3. AUTOMOTIVE: vettura concept completa (modello 3D vero), configurabile ---------- */
// Modello «CarConcept» (glTF Sample Assets, Eric Chadwick / Darmstadt Graphics Group, CC BY 4.0, da un'auto CC0
// di Unity Fan): carrozzeria, porte con i cardini, interni, cerchi e freni sono pezzi separati. Loghi tolti dalle texture.
// Il file è compresso (gzip): si apre con DecompressionStream, presente in Chrome da anni.
async function modelloCompresso(nome) {
  try {
    const r = await fetch(risorsa(`assets/mod/${nome}.glb.gz`));
    if (!r.ok) return null;
    let dati = await r.arrayBuffer();
    if (new Uint8Array(dati, 0, 2)[0] === 0x1f) dati = await new Response(new Blob([dati]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    return await new Promise(ok => caricatoreGltf.parse(dati, '', g => ok(g.scene), () => ok(null)));
  } catch { return null; }
}
const FINITURE_AUTO = {
  lucida: { metalness: .2, roughness: .22, clearcoat: 1, clearcoatRoughness: .03, scaglie: .05 },
  metallizzata: { metalness: .75, roughness: .32, clearcoat: 1, clearcoatRoughness: .04, scaglie: .35 },
  opaca: { metalness: .25, roughness: .7, clearcoat: 0, clearcoatRoughness: .5, scaglie: 0 },
};
function automotive() {
  const g = new THREE.Group();
  const auto = new THREE.Group(); g.add(auto);
  // materiali che i comandi cambiano: si sostituiscono a quelli del modello appena è caricato
  const vernice = new THREE.MeshPhysicalMaterial({ color: 0xc1121c, metalness: .2, roughness: .22, clearcoat: 1, clearcoatRoughness: .03 });
  const nero = new THREE.MeshPhysicalMaterial({ color: 0x0b0c0e, metalness: .3, roughness: .25, clearcoat: 1, clearcoatRoughness: .05 });
  const vetro = new THREE.MeshPhysicalMaterial({ color: 0x0a0d12, roughness: .02, metalness: .1, clearcoat: 1, transparent: true, opacity: .45, depthWrite: false });
  const cerchioMat = new THREE.MeshPhysicalMaterial({ color: 0xc9ccd1, metalness: 1, roughness: .22, clearcoat: .5 });
  const pinzaMat = new THREE.MeshPhysicalMaterial({ color: 0xf2b705, roughness: .35, clearcoat: 1 });
  const pelle = new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: .5 });
  const emissivi = { fari: [], stop: [], frecce: [] };
  let tetto = null, porte = [], aperta = 0, apertaVerso = 0;
  const stato = { colore: '#c1121c', finitura: 'lucida', cerchi: '#c9ccd1', pinze: '#f2b705', interni: '#1b1b1d', tetto: 'nero', luci: 'spente', porte: 'chiuse' };

  modelloCompresso('auto').then(m => {
    if (!m) return;
    // misura: lunghezza 4,5 come il palco si aspetta, ruote a terra, centrata
    const b0 = new THREE.Box3().setFromObject(m), dim = b0.getSize(new THREE.Vector3());
    const lungoX = dim.x >= dim.z;
    if (!lungoX) m.rotation.y = Math.PI / 2;
    m.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(m), s = 4.5 / b.getSize(new THREE.Vector3()).x;
    m.scale.setScalar(s); m.updateMatrixWorld(true);
    const b2 = new THREE.Box3().setFromObject(m), c = b2.getCenter(new THREE.Vector3());
    m.position.set(-c.x, -b2.min.y, -c.z);
    auto.add(m); auto.updateWorldMatrix(true, true);
    m.traverse(o => {
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const nuovi = mats.map(mt => {
        const n = mt.name || '';
        // via le texture di emissione (contengono il logo del produttore del modello)
        if (mt.emissiveMap && !/Dashboard/.test(n)) { mt.emissiveMap = null; mt.emissive?.setRGB(0, 0, 0); }
        if (/^Paint 1/.test(n)) { if (mt.normalMap) { vernice.normalMap = mt.normalMap; vernice.normalScale.setScalar(FINITURE_AUTO.lucida.scaglie); } return vernice; }
        if (/^Rim1/.test(n)) return cerchioMat;
        if (/^Brake$/.test(n) && /BrakePad/.test(o.name)) return pinzaMat; // stesso materiale anche su dettagli dell'abitacolo: lì resta
        if (/^Interior 3/.test(n)) return pelle;
        if (/^Headlight/.test(n)) emissivi.fari.push(mt);
        if (/^Brakelight/.test(n)) emissivi.stop.push(mt);
        if (/^Signallight/.test(n)) emissivi.frecce.push(mt);
        return mt;
      });
      o.material = Array.isArray(o.material) ? nuovi : nuovi[0];
      if (o.name === 'BodyRoofPanel') tetto = o;
      if (o.name === 'InteriorSteeringEmblem') o.visible = false;
    });
    for (const mt of [...emissivi.fari, ...emissivi.stop, ...emissivi.frecce]) mt.userData.base = mt.emissiveIntensity;
    // porte: ruotano sul cardine anteriore; il verso si sceglie perché si aprano verso l'esterno
    for (const nome of ['BodyDoorLColor1', 'BodyDoorRColor1']) {
      const p = m.getObjectByName(nome); if (!p) continue;
      const centro = auto.worldToLocal(new THREE.Box3().setFromObject(p).getCenter(new THREE.Vector3()));
      porte.push({ o: p, q0: p.quaternion.clone(), lato: Math.sign(centro.z) || 1 });
    }
    // il muso è dalla parte dei fari: serve per il verso delle porte
    const xs = [];
    m.traverse(o => { if (o.isMesh && [].concat(o.material).some(mt => emissivi.fari.includes(mt))) xs.push(auto.worldToLocal(new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3())).x); });
    api.muso = xs.length && xs.reduce((x, y) => x + y, 0) / xs.length < 0 ? -1 : 1;
    api.pronto = true;
    for (const k of ['colore', 'finitura', 'cerchi', 'pinze', 'interni', 'tetto', 'luci']) api[k === 'cerchi' ? 'coloreCerchi' : k](stato[k]);
  });

  g.rotation.set(.1, .62 + Math.PI, 0); g.position.y = -.72;
  let luci = 0, luciVerso = 0;
  const asse = new THREE.Vector3(0, 1, 0), qTmp = new THREE.Quaternion();
  const api = {
    gruppo: g, pronto: false, muso: -1,
    colore(hex) { vernice.color.set(hex); stato.colore = hex; },
    finitura(n) {
      const f = FINITURE_AUTO[n]; if (!f) return; stato.finitura = n;
      Object.assign(vernice, { metalness: f.metalness, roughness: f.roughness, clearcoat: f.clearcoat, clearcoatRoughness: f.clearcoatRoughness });
      vernice.normalScale.setScalar(f.scaglie || 0.0001);
    },
    coloreCerchi(hex) { stato.cerchi = hex; cerchioMat.color.set(hex); const scuro = hex === '#1a1c1f'; cerchioMat.metalness = scuro ? .5 : 1; cerchioMat.roughness = scuro ? .35 : .22; },
    pinze(hex) { stato.pinze = hex; pinzaMat.color.set(hex); },
    interni(hex) { stato.interni = hex; pelle.color.set(hex); },
    tetto(n) { stato.tetto = n; if (!tetto) return; tetto.material = n === 'tinta' ? vernice : n === 'vetro' ? vetro : nero; tetto.renderOrder = n === 'vetro' ? 3 : 0; },
    luci(n) { stato.luci = n; luciVerso = n === 'accese' ? 1 : 0; },
    porte(n) { stato.porte = n; apertaVerso = n === 'aperte' ? 1 : 0; },
    reimposta() {
      api.colore('#c1121c'); api.finitura('lucida'); api.coloreCerchi('#c9ccd1');
      api.pinze('#f2b705'); api.interni('#1b1b1d'); api.tetto('nero'); api.luci('spente'); api.porte('chiuse');
    },
    aggiorna(dt) {
      luci = lerp(luci, luciVerso, 1 - Math.exp(-dt * 5));
      aperta = lerp(aperta, apertaVerso, 1 - Math.exp(-dt * 3.5));
      for (const mt of emissivi.fari) mt.emissiveIntensity = (mt.userData.base ?? 1) * (.15 + luci * 4);
      for (const mt of emissivi.stop) mt.emissiveIntensity = (mt.userData.base ?? 1) * (.25 + luci * 2.5);
      for (const p of porte) { qTmp.setFromAxisAngle(asse, api.muso * p.lato * aperta * 1.05); p.o.quaternion.copy(p.q0).premultiply(qTmp); }
    },
  };
  api.reimposta();
  return api;
}

/* ---------- geometrie da officina (per la metalmeccanica) ---------- */
// profilo di un ingranaggio a evolvente (angolo di pressione 20°): fondo, fianchi curvi, testa del dente
function profiloIngranaggio(N, m, { foro = 0, alleggerimenti = 0 } = {}) {
  const alfa = (20 * Math.PI) / 180, rp = (m * N) / 2, ra = rp + m, rf = Math.max(rp - 1.25 * m, m), rb = rp * Math.cos(alfa);
  const inv = a => Math.tan(a) - a, meta = Math.PI / (2 * N) + inv(alfa);
  const tIn = rf > rb ? Math.sqrt((rf / rb) ** 2 - 1) : 0, tMax = Math.sqrt((ra / rb) ** 2 - 1);
  const ang = t => t - Math.atan(t), f = new THREE.Shape();
  let primo = true;
  const p = (r, a) => { const x = Math.cos(a) * r, y = Math.sin(a) * r; if (primo) { f.moveTo(x, y); primo = false; } else f.lineTo(x, y); };
  for (let i = 0; i < N; i++) {
    const c = (i / N) * TAU, a0 = c - Math.PI / N, a1 = c - meta + ang(tIn);
    for (let k = 0; k < 3; k++) p(rf, a0 + ((a1 - a0) * k) / 3);
    for (let k = 0; k <= 5; k++) { const t = tIn + ((tMax - tIn) * k) / 5; p(rb * Math.sqrt(1 + t * t), c - meta + ang(t)); }
    const aT = c - meta + ang(tMax), bT = c + meta - ang(tMax);
    if (bT > aT) p(ra, (aT + bT) / 2);
    for (let k = 5; k >= 0; k--) { const t = tIn + ((tMax - tIn) * k) / 5; p(rb * Math.sqrt(1 + t * t), c + meta - ang(t)); }
    p(rf, c + meta - ang(tIn) + .001);
  }
  f.closePath();
  if (foro) { const h = new THREE.Path(); h.absarc(0, 0, foro, 0, TAU, true); f.holes.push(h); }
  for (let i = 0; i < alleggerimenti; i++) {
    const a = (i / alleggerimenti) * TAU, rr = (rf + foro) / 2, q = new THREE.Path();
    q.absarc(Math.cos(a) * rr, Math.sin(a) * rr, (rf - foro) * .27, 0, TAU, true); f.holes.push(q);
  }
  return { forma: f, rp, ra };
}
// ingranaggio cilindrico estruso con lo smusso sugli spigoli (asse z, centrato)
function geoIngranaggio(N, m, spess, opz) {
  const P = profiloIngranaggio(N, m, opz);
  const g = new THREE.ExtrudeGeometry(P.forma, { depth: spess, bevelEnabled: true, bevelThickness: m * .2, bevelSize: m * .1, bevelSegments: 2, curveSegments: 32 });
  g.translate(0, 0, -spess / 2);
  return Object.assign(g, { rp: P.rp });
}
// ingranaggio conico: il profilo a evolvente si stringe verso il vertice del cono (asse z, denti da z=0 a z=w)
function geoConica(N, m, w, k, foro) {
  const P = profiloIngranaggio(N, m), pt = P.forma.getPoints(2);
  if (pt[0].equals(pt[pt.length - 1])) pt.pop();
  const pos = [], n = pt.length;
  const quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < n; i++) {
    const a = pt[i], b = pt[(i + 1) % n];
    quad([a.x, a.y, 0], [a.x * k, a.y * k, w], [b.x * k, b.y * k, w], [b.x, b.y, 0]);
  }
  // facce: corona piena con il foro, grande sotto e piccola sopra
  const fori = 40;
  for (const [s, z] of [[1, 0], [k, w]]) {
    const anello = new THREE.Shape(pt.map(v => v.clone().multiplyScalar(s)));
    const h = new THREE.Path(); h.absarc(0, 0, foro * s, 0, TAU, true); anello.holes.push(h);
    const g = new THREE.ShapeGeometry(anello, 2).toNonIndexed(), v = g.attributes.position.array;
    for (let i = 0; i < v.length; i += 3) pos.push(v[i], v[i + 1], z);
    g.dispose();
  }
  for (let i = 0; i < fori; i++) {
    const a = (i / fori) * TAU, b = ((i + 1) / fori) * TAU;
    quad([Math.cos(a) * foro, Math.sin(a) * foro, 0], [Math.cos(b) * foro, Math.sin(b) * foro, 0], [Math.cos(b) * foro * k, Math.sin(b) * foro * k, w], [Math.cos(a) * foro * k, Math.sin(a) * foro * k, w]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return Object.assign(g, { rp: P.rp });
}
// pezzi torniti: profilo [raggio, quota] che gira attorno all'asse x (aperto verso chi guarda se apertura > 0)
function geoTornito(profilo, seg = 64, apertura = 0) {
  const g = new THREE.LatheGeometry(profilo.map(([r, y]) => new THREE.Vector2(r, y)), seg, apertura ? apertura / 2 : 0, TAU - apertura);
  g.rotateZ(-Math.PI / 2);
  return g;
}
// voluta a spirale (chiocciola del turbo): tubo che si allarga girando attorno all'asse x, aperto alle estremità
function geoVoluta(R0, r0, r1, da, arco, segA = 120, segC = 28) {
  const pos = [], idx = [];
  for (let i = 0; i <= segA; i++) {
    const u = i / segA, f = da + arco * u, rho = lerp(r0, r1, u), Rc = R0 + rho * .8;
    const cy = Math.cos(f), cz = Math.sin(f);
    for (let j = 0; j <= segC; j++) {
      const q = (j / segC) * TAU, c = Math.cos(q) * rho, s = Math.sin(q) * rho;
      pos.push(s, (Rc + c) * cy, (Rc + c) * cz);
    }
  }
  for (let i = 0; i < segA; i++) for (let j = 0; j < segC; j++) {
    const a = i * (segC + 1) + j, b = a + segC + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const fine = da + arco, rho = r1;
  return Object.assign(g, { fine: { centro: new THREE.Vector3(0, (R0 + rho * .8) * Math.cos(fine), (R0 + rho * .8) * Math.sin(fine)), tangente: new THREE.Vector3(0, -Math.sin(fine), Math.cos(fine)), rho } });
}
// pale di una girante: superfici rigate tra mozzo e bordo esterno, svergolate (asse x)
function geoPale(n, mozzo, bordo, svergola, sfasa = 0, S = 18, U = 6) {
  const pos = [], idx = [];
  for (let b = 0; b < n; b++) {
    const base = pos.length / 3, a0 = (b / n) * TAU + sfasa;
    for (let i = 0; i <= S; i++) {
      const s = i / S, [xm, rm] = mozzo(s), [xb, rb] = bordo(s), th = a0 + svergola(s);
      for (let j = 0; j <= U; j++) {
        const u = j / U, x = lerp(xm, xb, u), r = lerp(rm, rb, u);
        pos.push(x, Math.cos(th) * r, Math.sin(th) * r);
      }
    }
    for (let i = 0; i < S; i++) for (let j = 0; j < U; j++) {
      const a = base + i * (U + 1) + j, c = a + U + 1;
      idx.push(a, c, a + 1, c, c + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// molla elicoidale (asse y, da 0 ad h)
function geoMolla(r, filo, h, giri) {
  const pts = [];
  for (let i = 0; i <= giri * 16; i++) { const a = (i / 16) * TAU; pts.push(new THREE.Vector3(Math.cos(a) * r, (i / (giri * 16)) * h, Math.sin(a) * r)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), giri * 16, filo, 6, false);
}
// tante viti uguali in una sola mesh: posizioni [x,y,z], verso della testa 'x' | 'y' | 'z' | '-x' | '-y' | '-z'
const VITE = new THREE.CylinderGeometry(1, 1, 1, 6), RONDELLA = new THREE.CylinderGeometry(1, 1, 1, 20);
function viti(padre, punti, asse, r, mat) {
  const v = asse.at(-1), k = asse[0] === '-' ? -1 : 1;
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(v === 'x' ? k : 0, v === 'y' ? k : 0, v === 'z' ? k : 0));
  const testa = new THREE.InstancedMesh(VITE, mat, punti.length), rond = new THREE.InstancedMesh(RONDELLA, mat, punti.length);
  const m = new THREE.Matrix4(), dir = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
  punti.forEach(([x, y, z], i) => {
    const c = new THREE.Vector3(x, y, z);
    testa.setMatrixAt(i, m.compose(c.clone().addScaledVector(dir, r * .55), q, new THREE.Vector3(r, r * .7, r)));
    rond.setMatrixAt(i, m.compose(c.clone().addScaledVector(dir, r * .1), q, new THREE.Vector3(r * 1.35, r * .2, r * 1.35)));
  });
  padre.add(testa, rond);
  return testa;
}
const cerchio = (n, r, f) => Array.from({ length: n }, (_, i) => f(Math.cos((i / n) * TAU + Math.PI / n) * r, Math.sin((i / n) * TAU + Math.PI / n) * r));
// superficie di fusione: macchie morbide per il rilievo dei pezzi colati
const texFusione = () => tela(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * w, y = Math.random() * h, r = 1 + Math.random() * 3.5, g = 95 + Math.random() * 70;
    ctx.fillStyle = `rgba(${g},${g},${g},.55)`; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
}, { ripeti: [3, 3] });

/* ---------- 2. METALMECCANICA E INDUSTRIA: catalogo di macchine che lavorano e si aprono ---------- */
// Una macchina alla volta (motore diesel, cambio, ponte, cilindro idraulico, turbocompressore, pannello, turbina eolica):
// gira come in servizio, il cursore la apre sezione per sezione e da metà in su compare il nome di ogni sezione.
// I nomi delle sezioni sono in testi.js (settore industria, «sezioni») e arrivano con etichette().
function cartello(testo) {
  const c = document.createElement('canvas'), ctx = c.getContext('2d');
  const font = '600 40px Jost, system-ui, sans-serif';
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(testo).width) + 92, h = 72;
  c.width = w; c.height = h;
  ctx.font = font;
  ctx.fillStyle = 'rgba(9,13,17,.82)';
  ctx.beginPath(); ctx.roundRect(2, 2, w - 4, h - 4, 34); ctx.fill();
  ctx.strokeStyle = 'rgba(0,229,160,.55)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#00e5a0'; ctx.beginPath(); ctx.arc(36, h / 2, 8, 0, TAU); ctx.fill();
  ctx.fillStyle = '#f3f6f5'; ctx.textBaseline = 'middle'; ctx.fillText(testo, 56, h / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, depthWrite: false, transparent: true, opacity: 0 }));
  s.renderOrder = 20; s.userData.rapporto = w / h; s.visible = false;
  return s;
}
function industria() {
  const G = new THREE.Group();
  const grana = texGrana(), fusione = texFusione();
  const carter = new THREE.MeshPhysicalMaterial({ color: 0x3d4248, metalness: .3, roughness: .4, clearcoat: .55, clearcoatRoughness: .3, bumpMap: fusione, bumpScale: .5, side: THREE.DoubleSide });
  const acciaio = new THREE.MeshPhysicalMaterial({ color: 0xbfc4ca, metalness: 1, roughness: .24, roughnessMap: grana, side: THREE.DoubleSide });
  const lucido = new THREE.MeshPhysicalMaterial({ color: 0xe8ecef, metalness: 1, roughness: .06, side: THREE.DoubleSide });
  const brunito = new THREE.MeshPhysicalMaterial({ color: 0x2c2f33, metalness: .9, roughness: .38 });
  const alluminio = new THREE.MeshPhysicalMaterial({ color: 0xc9ced3, metalness: 1, roughness: .34, bumpMap: fusione, bumpScale: .35, side: THREE.DoubleSide });
  const ghisa = new THREE.MeshPhysicalMaterial({ color: 0x575a5e, metalness: .85, roughness: .6, roughnessMap: grana, bumpMap: fusione, bumpScale: 1.1, side: THREE.DoubleSide });
  const scuro = new THREE.MeshPhysicalMaterial({ color: 0x23272e, metalness: .85, roughness: .45 });
  const gomma = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: .85 });
  const smeraldo = new THREE.MeshPhysicalMaterial({ color: 0x0fae84, metalness: .6, roughness: .32, clearcoat: .6 });
  const bronzo = new THREE.MeshPhysicalMaterial({ color: 0xb48f55, metalness: 1, roughness: .3, side: THREE.DoubleSide });
  const ottone = new THREE.MeshPhysicalMaterial({ color: 0xc9a24a, metalness: 1, roughness: .25 });
  const guida = new THREE.MeshStandardMaterial({ color: 0xd8c9a3, roughness: .6 });
  const olio = new THREE.MeshPhysicalMaterial({ color: 0xd9901c, roughness: .12, transparent: true, opacity: .62, depthWrite: false });
  const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
  const box = (w, h, d, mat, x, y, z, r = .02) => mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), mat, x, y, z);
  const cilX = (r, l, mat, x = 0, y = 0, z = 0, seg = 40) => { const g = new THREE.CylinderGeometry(r, r, l, seg); g.rotateZ(-Math.PI / 2); return mesh(g, mat, x, y, z); };
  const cilZ = (r, l, mat, x = 0, y = 0, z = 0, seg = 40) => { const g = new THREE.CylinderGeometry(r, r, l, seg); g.rotateX(Math.PI / 2); return mesh(g, mat, x, y, z); };
  const tubo = (punti, r, mat, seg = 48) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punti.map(p => new THREE.Vector3(...p))), seg, r, 14, false), mat);

  // segni delle sezioni: [chiave, oggetto a cui sono attaccati, posizione rispetto all'oggetto]
  const segni = [];
  const segno = (macchina, chiave, padre, x, y, z) => { const a = new THREE.Object3D(); a.position.set(x, y, z); padre.add(a); segni.push({ macchina, chiave, a, s: null }); };
  const cartelli = new THREE.Group(); G.add(cartelli);

  /* --- motore diesel a 6 cilindri in linea da camion, aperto sul davanti --- */
  const mot = new THREE.Group();
  {
    const P = .4, N = 6, R = .13, L = .52, yc = -.35, rb = .15, x0 = -((N - 1) * P) / 2, lungh = N * P + .3;
    const fasi = [0, 2, 4, 4, 2, 0].map(k => (k * Math.PI) / 3); // manovelle a 120°, ordine 1-5-3-6-2-4
    // basamento: piano dei cilindri, parete dietro con le nervature, fianchi, longherone basso
    const blocco = new THREE.Group(); mot.add(blocco);
    const piano = new THREE.Shape(); piano.moveTo(-lungh / 2, -.33); piano.lineTo(lungh / 2, -.33); piano.lineTo(lungh / 2, .33); piano.lineTo(-lungh / 2, .33); piano.closePath();
    for (let i = 0; i < N; i++) { const h = new THREE.Path(); h.absarc(x0 + i * P, 0, rb + .026, 0, TAU, true); piano.holes.push(h); }
    const geoPiano = new THREE.ExtrudeGeometry(piano, { depth: .06, bevelEnabled: true, bevelThickness: .008, bevelSize: .008, bevelSegments: 1, curveSegments: 40 }); geoPiano.rotateX(-Math.PI / 2);
    blocco.add(mesh(geoPiano, carter, 0, .485, 0));
    blocco.add(box(lungh, 1.05, .07, carter, 0, -.03, -.33));
    for (let i = 0; i <= N; i++) blocco.add(box(.05, .92, .06, carter, x0 - P / 2 + i * P, -.06, -.39, .02));
    for (const s of [-1, 1]) blocco.add(box(.08, 1.05, .7, carter, s * (lungh / 2 - .04), -.03, 0));
    blocco.add(box(lungh, .08, .08, carter, 0, -.52, .3));
    // canne dei cilindri, con lo spessore, aperte verso chi guarda
    const geoCanna = new THREE.LatheGeometry([[rb + .004, -.31], [rb + .026, -.31], [rb + .026, .31], [rb + .004, .31], [rb + .004, -.31]].map(([r, y]) => new THREE.Vector2(r, y)), 64, Math.PI / 4, TAU * .75);
    for (let i = 0; i < N; i++) blocco.add(mesh(geoCanna, ghisa, x0 + i * P, .2, 0));
    // paratie e cappelli di banco con le loro viti
    for (let i = 0; i <= N; i++) {
      const x = x0 - P / 2 + i * P;
      blocco.add(box(.05, .5, .5, carter, x, yc + .27, -.08));
      blocco.add(box(.075, .12, .26, acciaio, x, yc - .08, 0, .015));
      viti(blocco, [[x, yc - .14, -.09], [x, yc - .14, .09]], '-y', .022, brunito);
    }
    // albero motore: perni di banco, bracci con il contrappeso, perni di biella
    const albero = new THREE.Group(); albero.position.y = yc; mot.add(albero);
    for (let i = 0; i <= N; i++) albero.add(cilX(.068, .09, lucido, x0 - P / 2 + i * P));
    albero.add(cilX(.05, .3, acciaio, lungh / 2 + .02)); albero.add(cilX(.1, .05, acciaio, -lungh / 2 - .05));
    const braccio = new THREE.Shape();
    braccio.absarc(0, R, .078, 0, Math.PI, false); braccio.lineTo(-.17, -.09); braccio.absarc(0, 0, .192, Math.PI + .487, TAU - .487, false); braccio.closePath();
    const geoBraccio = new THREE.ExtrudeGeometry(braccio, { depth: .05, bevelEnabled: true, bevelThickness: .008, bevelSize: .008, bevelSegments: 2, curveSegments: 24 });
    geoBraccio.translate(0, 0, -.025); geoBraccio.rotateY(Math.PI / 2);
    for (let i = 0; i < N; i++) {
      const m = new THREE.Group(); m.rotation.x = fasi[i]; m.position.x = x0 + i * P; albero.add(m);
      for (const s of [-1, 1]) m.add(mesh(geoBraccio, acciaio, s * .1, 0, 0));
      m.add(cilX(.062, .16, lucido, 0, R, 0));
    }
    // bielle a doppia T con il cappello imbullonato
    const anello = (re, ri, sp) => { const s = new THREE.Shape(); s.absarc(0, 0, re, 0, TAU); const h = new THREE.Path(); h.absarc(0, 0, ri, 0, TAU, true); s.holes.push(h); const g = new THREE.ExtrudeGeometry(s, { depth: sp, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 1, curveSegments: 32 }); g.translate(0, 0, -sp / 2); g.rotateY(Math.PI / 2); return g; };
    const fusto = new THREE.Shape(); fusto.moveTo(-.042, .05); fusto.lineTo(-.026, L - .03); fusto.lineTo(.026, L - .03); fusto.lineTo(.042, .05); fusto.closePath();
    const geoFusto = new THREE.ExtrudeGeometry(fusto, { depth: .03, bevelEnabled: true, bevelThickness: .008, bevelSize: .006, bevelSegments: 1 }); geoFusto.translate(0, 0, -.015); geoFusto.rotateY(Math.PI / 2);
    const geoTesta = anello(.09, .062, .05), geoPiede = anello(.048, .03, .045);
    const bielle = [], pistoni = [];
    // pistone diesel: camera di combustione nel cielo, fasce, mantello, spinotto
    const geoPist = new THREE.LatheGeometry([[0, .105], [.04, .108], [.068, .135], [.09, .15], [rb - .007, .15], [rb - .002, .145], [rb - .002, -.1], [rb - .014, -.1], [rb - .014, .09], [0, .09]].map(([r, y]) => new THREE.Vector2(r, y)), 56);
    const geoFascia = new THREE.CylinderGeometry(rb - .001, rb - .001, .008, 56, 1, true);
    for (let i = 0; i < N; i++) {
      const b = new THREE.Group(); b.position.x = x0 + i * P; mot.add(b);
      b.add(mesh(geoTesta, acciaio), mesh(geoFusto, acciaio), mesh(geoPiede, acciaio, 0, L, 0));
      viti(b, [[0, -.07, -.07], [0, -.07, .07]], '-y', .016, brunito);
      const p = new THREE.Group(); p.position.x = x0 + i * P; mot.add(p);
      p.add(mesh(geoPist, alluminio));
      for (const y of [.128, .108, .088]) p.add(mesh(geoFascia, scuro, 0, y, 0));
      p.add(cilX(.03, .2, lucido));
      bielle.push(b); pistoni.push(p);
    }
    // testata con le viti, iniettori e tubi del gasolio
    const testata = new THREE.Group(); testata.position.y = .55; mot.add(testata);
    testata.add(box(lungh, .3, .66, carter, 0, .15, 0, .03));
    const bulloni = [];
    for (let i = 0; i < N; i++) for (const dx of [-.15, .15]) for (const dz of [-.24, .24]) bulloni.push([x0 + i * P + dx, .3, dz]);
    viti(testata, bulloni, 'y', .03, brunito);
    const rail = [];
    for (let i = 0; i < N; i++) {
      const x = x0 + i * P;
      const iniet = new THREE.Group(); iniet.position.set(x, .3, .06); testata.add(iniet);
      iniet.add(mesh(new THREE.CylinderGeometry(.022, .022, .16, 20), lucido, 0, .08, 0), mesh(new THREE.CylinderGeometry(.03, .03, .04, 6), ottone, 0, .15, 0));
      testata.add(tubo([[x, .46, .06], [x, .5, .12], [x, .48, .22], [x, .44, .27]], .007, lucido, 12));
      rail.push([x, .44, .27]);
    }
    testata.add(cilX(.025, lungh - .3, acciaio, 0, .44, .27));
    // collettori: scarico in ghisa davanti, aspirazione in alluminio dietro
    const scarico = new THREE.Group(); scarico.position.y = .55; mot.add(scarico);
    for (let i = 0; i < N; i++) scarico.add(tubo([[x0 + i * P, .14, .33], [x0 + i * P, .14, .4], [x0 + i * P + .05, .14, .46]], .055, ghisa, 10));
    scarico.add(tubo([[x0 - .1, .14, .47], [0, .15, .48], [-x0 + .1, .14, .47], [-x0 + .3, .2, .4]], .075, ghisa, 40));
    const aspirazione = new THREE.Group(); aspirazione.position.y = .55; mot.add(aspirazione);
    for (let i = 0; i < N; i++) aspirazione.add(tubo([[x0 + i * P, .16, -.33], [x0 + i * P, .2, -.43], [x0 + i * P, .3, -.48]], .05, alluminio, 10));
    aspirazione.add(box(lungh - .2, .16, .16, alluminio, 0, .33, -.52, .06));
    // valvole con le molle (restano sul basamento quando la testata si alza) e albero a camme
    const valvole = [];
    const geoStelo = new THREE.CylinderGeometry(.009, .009, .42, 10), geoFungo = new THREE.CylinderGeometry(.045, .016, .02, 28);
    const geoMollaV = geoMolla(.026, .0045, .12, 6), geoPiattello = new THREE.CylinderGeometry(.032, .028, .014, 24);
    const camme = new THREE.Group(); camme.position.y = 1.015; mot.add(camme);
    camme.add(cilX(.025, lungh - .1, lucido));
    const lobo = new THREE.Shape(); lobo.absarc(0, 0, .035, -Math.PI * .72, Math.PI * .72 - Math.PI, true); lobo.quadraticCurveTo(.03, -.06, 0, -.07); lobo.quadraticCurveTo(-.03, -.06, .035 * Math.cos(-Math.PI * .72), .035 * Math.sin(-Math.PI * .72)); lobo.closePath();
    const geoLobo = new THREE.ExtrudeGeometry(lobo, { depth: .03, bevelEnabled: true, bevelThickness: .004, bevelSize: .003, bevelSegments: 1, curveSegments: 20 }); geoLobo.translate(0, 0, -.015); geoLobo.rotateY(Math.PI / 2);
    for (let i = 0; i < N; i++) for (const d of [-.065, .065]) {
      const x = x0 + i * P + d, fase = fasi[i] / 2 + (d > 0 ? 1.4 : 0);
      const c = mesh(geoLobo, acciaio, x, 0, 0); c.rotation.x = fase; camme.add(c);
      const v = new THREE.Group(); v.position.set(x, .57, 0); mot.add(v);
      v.add(mesh(geoFungo, lucido), mesh(geoStelo, lucido, 0, .21, 0), mesh(geoMollaV, acciaio, 0, .28, 0), mesh(geoPiattello, acciaio, 0, .405, 0));
      valvole.push({ v, fase });
    }
    for (let i = 0; i <= N; i++) camme.add(box(.05, .05, .12, alluminio, x0 - P / 2 + i * P, .02, 0, .012));
    // coperchio punterie con le nervature e il tappo dell'olio
    const coperchio = new THREE.Group(); coperchio.position.y = 1.13; mot.add(coperchio);
    coperchio.add(box(lungh - .06, .17, .58, scuro, 0, 0, 0, .07));
    for (let i = 0; i < 5; i++) coperchio.add(box(lungh - .5, .02, .025, alluminio, 0, .09, -.18 + i * .09, .008));
    coperchio.add(mesh(new THREE.CylinderGeometry(.07, .07, .05, 32), smeraldo, lungh / 2 - .35, .11, .1));
    viti(coperchio, cerchio(10, 1, (a, b) => [a * (lungh / 2 - .1), -.08, b * .26]), 'y', .018, brunito);
    // coppa dell'olio a due profondità, con la flangia imbullonata e il tappo di scarico
    const coppa = new THREE.Group(); mot.add(coppa);
    coppa.add(box(lungh, .04, .7, carter, 0, -.585, 0, .015));
    coppa.add(box(lungh * .55, .36, .6, carter, -lungh * .2, -.78, 0, .06));
    coppa.add(box(lungh * .45, .18, .6, carter, lungh * .27, -.69, 0, .06));
    coppa.add(mesh(new THREE.CylinderGeometry(.03, .03, .03, 6), ottone, -lungh * .2, -.975, .1));
    const flangia = [];
    for (let i = 0; i < 9; i++) for (const z of [-.32, .32]) flangia.push([-lungh / 2 + .1 + (i * (lungh - .2)) / 8, -.6, z]);
    viti(coppa, flangia, 'y', .016, brunito);
    // volano con la corona dentata del motorino d'avviamento
    const volano = new THREE.Group(); volano.position.set(-lungh / 2 - .26, yc, 0); mot.add(volano);
    const corona = geoIngranaggio(110, .011, .06, { foro: .5 }); corona.rotateY(Math.PI / 2);
    volano.add(mesh(corona, acciaio));
    const disco = geoTornito([[0, -.04], [.52, -.04], [.52, .04], [.18, .04], [.14, .07], [0, .07]], 72); volano.add(mesh(disco, brunito));
    viti(volano, cerchio(8, .11, (a, b) => [.07, a, b]), 'x', .018, lucido);
    // smorzatore e puleggia a gole sul davanti
    const puleggia = new THREE.Group(); puleggia.position.set(lungh / 2 + .2, yc, 0); mot.add(puleggia);
    const gole = [[0, -.06]]; for (let k = 0; k <= 8; k++) gole.push([k % 2 ? .19 : .21, -.06 + k * .012]); gole.push([.21, .04], [.17, .05], [.17, .08], [0, .08]);
    puleggia.add(mesh(geoTornito(gole, 72), acciaio));
    puleggia.add(mesh(geoTornito([[.17, .081], [.2, .081], [.2, .1], [.17, .1]], 72), gomma));
    viti(puleggia, cerchio(6, .08, (a, b) => [.08, a, b]), 'x', .016, brunito);
    // filtro dell'olio sul fianco dietro
    const filtro = mesh(new THREE.CylinderGeometry(.11, .11, .32, 40), smeraldo, .65, -.22, -.5); blocco.add(filtro);
    for (let k = 0; k < 6; k++) blocco.add(mesh(new THREE.CylinderGeometry(.113, .113, .012, 40), scuro, .65, -.32 + k * .04, -.5));
    mot.userData = {
      scala: .64, rot: [.22, -.55, 0], y: -.4,
      lavora(ang) {
        albero.rotation.x = ang; volano.rotation.x = ang; puleggia.rotation.x = ang; camme.rotation.x = ang / 2;
        for (let i = 0; i < N; i++) {
          const f = ang + fasi[i], py = R * Math.cos(f), pz = R * Math.sin(f), y = py + Math.sqrt(L * L - pz * pz);
          pistoni[i].position.y = yc + y;
          bielle[i].position.set(x0 + i * P, yc + py, pz);
          bielle[i].rotation.x = Math.atan2(-pz, y - py);
        }
        for (const { v, fase } of valvole) v.position.y = .57 - Math.max(0, Math.cos(ang / 2 + fase)) ** 4 * .035;
      },
      apri(e) {
        testata.position.y = .55 + e * .42; scarico.position.set(0, .55 + e * .42, e * .4); aspirazione.position.set(0, .55 + e * .42, -e * .4);
        camme.position.y = 1.015 + e * .78; coperchio.position.y = 1.13 + e * 1.08;
        coppa.position.y = -e * .42;
        volano.position.x = -lungh / 2 - .26 - e * .5; puleggia.position.x = lungh / 2 + .2 + e * .45;
        blocco.position.z = -e * .3;
      },
    };
    segno('motore', 'coperchio', coperchio, .5, .14, .2);
    segno('motore', 'camme', camme, -.7, .06, .1);
    segno('motore', 'testata', testata, .7, .2, .3);
    segno('motore', 'iniettori', testata, -.15, .55, .06);
    segno('motore', 'scarico', scarico, 1.05, .1, .55);
    segno('motore', 'pistoni', pistoni[3], .15, .12, .2);
    segno('motore', 'albero', albero, -.4, -.12, .25);
    segno('motore', 'volano', volano, 0, -.4, .2);
    segno('motore', 'coppa', coppa, .45, -.85, .3);
    segno('motore', 'basamento', blocco, -.95, .6, -.2);
  }

  /* --- cambio a due stadi: carter in fusione, coperchio trasparente, alberi su cuscinetti a sfere --- */
  const rid = new THREE.Group();
  {
    const m = .07, zA = .2, zB = -.2;
    const g1 = geoIngranaggio(13, m, .26, { foro: .1 }), g2 = geoIngranaggio(31, m, .22, { foro: .14, alleggerimenti: 6 });
    const g3 = geoIngranaggio(14, m, .3, { foro: .12 }), g4 = geoIngranaggio(27, m, .26, { foro: .14, alleggerimenti: 5 });
    const pI = new THREE.Vector2(0, 0), d1 = g1.rp + g2.rp, d2 = g3.rp + g4.rp;
    const pM = pI.clone().add(new THREE.Vector2(Math.cos(-.55), Math.sin(-.55)).multiplyScalar(d1));
    const pU = pM.clone().add(new THREE.Vector2(Math.cos(1.2), Math.sin(1.2)).multiplyScalar(d2));
    const cx = (Math.min(pI.x - .6, pM.x - 1.2, pU.x - 1.05) + Math.max(pI.x + .6, pM.x + 1.2, pU.x + 1.05)) / 2;
    const cy = (Math.min(pI.y - .6, pM.y - 1.2, pU.y - 1.05) + Math.max(pI.y + .6, pM.y + 1.2, pU.y + 1.05)) / 2;
    [pI, pM, pU].forEach(p => p.sub(new THREE.Vector2(cx, cy)));
    const W = 3.1, H = 3.25;
    // cuscinetto a sfere: anelli torniti e sfere
    const geoSfera = new THREE.SphereGeometry(1, 14, 10);
    const cuscinetto = (re, ri) => {
      const c = new THREE.Group(), l = .07, rm = (re + ri) / 2, rs = (re - ri) * .24;
      c.add(mesh(geoTornito([[re - rs * .9, -l / 2], [re, -l / 2], [re, l / 2], [re - rs * .9, l / 2]], 48).rotateZ(Math.PI / 2).rotateX(Math.PI / 2), acciaio));
      c.add(mesh(geoTornito([[ri, -l / 2], [ri + rs * .9, -l / 2], [ri + rs * .9, l / 2], [ri, l / 2]], 48).rotateZ(Math.PI / 2).rotateX(Math.PI / 2), acciaio));
      const sfere = new THREE.InstancedMesh(geoSfera, lucido, 12), mm = new THREE.Matrix4();
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; sfere.setMatrixAt(i, mm.compose(new THREE.Vector3(Math.cos(a) * rm, Math.sin(a) * rm, 0), new THREE.Quaternion(), new THREE.Vector3(rs, rs, rs))); }
      c.add(sfere);
      return c;
    };
    // albero con chiavetta: ingranaggi, cuscinetti alle due estremità
    const albero = (p, r, lun, pezzi) => {
      const a = new THREE.Group(); a.position.set(p.x, p.y, 0); rid.add(a);
      a.add(cilZ(r, lun, lucido, 0, 0, 0, 32));
      a.add(box(r * .5, r * .5, .4, acciaio, 0, r * .95, .1, .005));
      const cf = cuscinetto(r * 2.1, r), cr = cuscinetto(r * 2.1, r);
      cf.position.z = .5; cr.position.z = -.5; a.add(cf, cr);
      for (const [g, mat, z] of pezzi) a.add(mesh(g, mat, 0, 0, z));
      return { a, cf };
    };
    const A1 = albero(pI, .1, 1.5, [[g1, acciaio, zA]]);
    A1.a.add(cilZ(.1, .5, lucido, 0, 0, .95, 32));
    const A2 = albero(pM, .13, 1.15, [[g2, acciaio, zA], [g3, smeraldo, zB]]);
    const A3 = albero(pU, .13, 1.6, [[g4, acciaio, zB]]);
    const flangiaU = mesh(geoTornito([[.13, -.05], [.3, -.05], [.3, .03], [.16, .05], [.13, .05]], 48).rotateZ(Math.PI / 2).rotateX(Math.PI / 2), acciaio, 0, 0, -.85);
    A3.a.add(flangiaU); viti(A3.a, cerchio(6, .23, (x, y) => [x, y, -.9]), '-z', .022, brunito);
    // carter: fondo con le borchie dei cuscinetti, pareti, nervature, piedi di fissaggio
    const fondoC = new THREE.Group(); rid.add(fondoC);
    fondoC.add(box(W, H, .1, carter, 0, 0, -.62, .04));
    for (const [p, r] of [[pI, .23], [pM, .3], [pU, .3]]) fondoC.add(mesh(geoTornito([[r * .6, -.06], [r + .06, -.06], [r + .06, .06], [r * .6, .06]], 48).rotateZ(Math.PI / 2).rotateX(Math.PI / 2), carter, p.x, p.y, -.72));
    const pareti = [[W, .1, .62, 0, H / 2 - .05], [W, .1, .62, 0, -H / 2 + .05], [.1, H, .62, W / 2 - .05, 0], [.1, H, .62, -W / 2 + .05, 0]];
    for (const [w, h, d, x, y] of pareti) fondoC.add(box(w, h, d, carter, x, y, -.29, .03));
    for (let i = 0; i < 6; i++) fondoC.add(box(.05, .18, .55, carter, -W / 2 + .3 + i * (W - .6) / 5, -H / 2 - .05, -.29, .015));
    for (const s of [-1, 1]) fondoC.add(box(.6, .08, .9, carter, s * (W / 2 - .35), -H / 2 - .12, -.29, .02));
    fondoC.add(mesh(new THREE.CylinderGeometry(.07, .07, .04, 32).rotateX(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xffb020, roughness: .1, transmission: .3, transparent: true, opacity: .8 }), W / 2 - .3, -H / 2 + .35, .02));
    // coperchio trasparente con la corona di viti
    const coperchioR = new THREE.Group(); coperchioR.position.z = .04; rid.add(coperchioR);
    const vetro = new THREE.MeshPhysicalMaterial({ color: 0x9fe8d2, transparent: true, opacity: .1, roughness: .06, clearcoat: 1, depthWrite: false });
    const lastra = box(W, H, .06, vetro, 0, 0, 0, .03); lastra.renderOrder = 3; coperchioR.add(lastra);
    const bordoV = [];
    for (let i = 0; i < 7; i++) bordoV.push([-W / 2 + .12 + (i * (W - .24)) / 6, H / 2 - .12, .03], [-W / 2 + .12 + (i * (W - .24)) / 6, -H / 2 + .12, .03]);
    for (let i = 1; i < 6; i++) bordoV.push([W / 2 - .12, -H / 2 + .12 + (i * (H - .24)) / 6, .03], [-W / 2 + .12, -H / 2 + .12 + (i * (H - .24)) / 6, .03]);
    viti(coperchioR, bordoV, 'z', .035, acciaio);
    rid.userData = {
      scala: .56, rot: [.26, -.6, 0],
      lavora(ang) {
        A2.a.rotation.z = ang;
        A1.a.rotation.z = -ang * (31 / 13) + Math.PI / 13;
        A3.a.rotation.z = -ang * (14 / 27) + Math.PI / 27;
      },
      apri(e) {
        coperchioR.position.z = .04 + e * 1.5;
        A1.a.position.z = e * .9; A2.a.position.z = e * .45; A3.a.position.z = e * .15;
        A1.cf.position.z = .5 + e * .35; A2.cf.position.z = .5 + e * .45;
        fondoC.position.z = -e * .35;
      },
    };
    segno('cambio', 'coperchio_cambio', coperchioR, -.3, H / 2 - .1, 0);
    segno('cambio', 'conduttore', A1.a, 0, -.55, .3);
    segno('cambio', 'intermedio', A2.a, 0, .25, -.2);
    segno('cambio', 'condotto', A3.a, 0, .75, -.2);
    segno('cambio', 'cuscinetti_c', A2.cf, 0, -.35, 0);
    segno('cambio', 'carter', fondoC, W / 2 - .5, -H / 2 + .2, -.2);
  }

  /* --- ponte posteriore da camion: coppia conica, differenziale, semiassi, tamburi --- */
  const pon = new THREE.Group();
  {
    const scatola = new THREE.Group(); pon.add(scatola);
    // scatola a «banjo» (asse z verso il pignone), aperta dal lato della corona
    const banjo = new THREE.LatheGeometry([[0, -.6], [.3, -.58], [.5, -.48], [.62, -.26], [.65, 0], [.6, .2], [.46, .36], [.28, .46], [.24, .6], [.23, .78], [.27, .8], [.27, .86], [.2, .86]].map(([r, y]) => new THREE.Vector2(r, y)), 80, Math.PI / 2 + .95, TAU - 1.9);
    banjo.rotateX(Math.PI / 2); banjo.scale(1, .9, 1);
    scatola.add(mesh(banjo, carter));
    viti(scatola, cerchio(12, .5, (x, y) => [x, y * .9, -.52]), '-z', .03, brunito);
    const tubi = [];
    for (const s of [-1, 1]) {
      const t = new THREE.Group(); t.position.x = s * .6; pon.add(t); tubi.push(t);
      t.add(mesh(geoTornito([[.2, 0], [.13, .2], [.12, .85], [.15, .87], [.15, .92], [.26, .92], [.26, .97], [.13, .97]].map(([r, y]) => [r, s * y]), 48), carter));
      t.add(box(.28, .07, .36, carter, s * .5, .14, 0, .02));
      viti(t, cerchio(6, .2, (a, b) => [s * .97, a, b]), s > 0 ? 'x' : '-x', .022, brunito);
    }
    // corona conica e scatola del differenziale (aperta) con satelliti e planetari
    const gCorona = new THREE.Group(); gCorona.position.x = -.06; pon.add(gCorona);
    const coronaG = geoConica(41, .022, .085, .78, .26); coronaG.rotateY(Math.PI / 2);
    gCorona.add(mesh(coronaG, bronzo));
    viti(gCorona, cerchio(10, .3, (y, z) => [-.01, y, z]), '-x', .022, brunito);
    const portaSat = new THREE.Group(); portaSat.position.x = -.2; gCorona.add(portaSat);
    portaSat.add(mesh(geoTornito([[.12, -.18], [.22, -.16], [.26, -.06], [.26, .06], [.22, .16], [.12, .18]], 48, Math.PI * .7), ghisa));
    portaSat.add(mesh(new THREE.CylinderGeometry(.022, .022, .46, 16), lucido));
    const satGeo = geoConica(10, .022, .05, .62, .025); satGeo.translate(0, 0, -.16);
    const satelliti = [];
    for (const s of [-1, 1]) { const sg = new THREE.Group(); sg.rotation.x = s > 0 ? -Math.PI / 2 : Math.PI / 2; portaSat.add(sg); const mm = mesh(satGeo, acciaio); sg.add(mm); satelliti.push(mm); }
    const planGeo = geoConica(16, .022, .05, .7, .045); planGeo.translate(0, 0, -.16);
    const planetari = [];
    for (const s of [-1, 1]) { const pg = new THREE.Group(); pg.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2; portaSat.add(pg); planetari.push(pg); pg.add(mesh(planGeo, acciaio)); }
    // pignone conico con flangia e crociera del giunto cardanico
    const pignone = new THREE.Group(); pignone.position.set(.1, 0, 0); pon.add(pignone);
    const pigG = geoConica(11, .022, .13, .58, .03); pigG.rotateY(Math.PI); pigG.translate(0, 0, .55);
    pignone.add(mesh(pigG, acciaio));
    pignone.add(cilZ(.05, .45, lucido, 0, 0, .75, 24));
    pignone.add(mesh(geoTornito([[.05, -.03], [.18, -.03], [.18, .03], [.05, .03]], 40).rotateZ(Math.PI / 2).rotateX(Math.PI / 2), acciaio, 0, 0, .97));
    viti(pignone, cerchio(4, .13, (x, y) => [x, y, 1.0]), 'z', .02, brunito);
    const croce = new THREE.Group(); croce.position.z = 1.12; pignone.add(croce);
    croce.add(cilX(.03, .24, lucido, 0, 0, 0, 16), mesh(new THREE.CylinderGeometry(.03, .03, .24, 16), lucido));
    croce.add(cilZ(.07, .5, acciaio, 0, 0, .35, 32));
    // semiassi scanalati e mozzi con tamburo, prigionieri e dadi
    const semiassi = [], mozzi = [];
    for (const s of [-1, 1]) {
      const sa = new THREE.Group(); sa.position.x = s * .85; pon.add(sa); semiassi.push(sa);
      sa.add(cilX(.045, 1.35, lucido, 0, 0, 0, 24));
      sa.add(cilX(.055, .18, acciaio, -s * .6, 0, 0, 12));
      sa.add(mesh(geoTornito([[.045, 0], [.2, 0], [.2, .03], [.045, .05]].map(([r, y]) => [r, s * y]), 40), acciaio, s * .67, 0, 0));
      const mz = new THREE.Group(); mz.position.x = s * 1.62; pon.add(mz); mozzi.push(mz);
      const tamb = [[.1, -.16], [.4, -.16], [.42, -.14], [.42, .1], [.39, .12], [.25, .12], [.22, .16], [.1, .16]];
      mz.add(mesh(geoTornito(tamb.map(([r, y]) => [r, s * y]), 72), ghisa));
      for (let k = 0; k < 4; k++) mz.add(mesh(geoTornito([[.42, -.12 + k * .06], [.45, -.11 + k * .06], [.45, -.09 + k * .06], [.42, -.08 + k * .06]].map(([r, y]) => [r, s * y]), 72), ghisa));
      viti(mz, cerchio(10, .3, (a, b) => [s * .12, a, b]), s > 0 ? 'x' : '-x', .03, lucido);
      mz.add(mesh(geoTornito([[0, .16], [.12, .16], [.1, .26], [0, .28]].map(([r, y]) => [r, s * y]), 40), lucido));
    }
    const olioPonte = mesh(new THREE.LatheGeometry([[0, -.58], [.3, -.56], [.5, -.46], [.6, -.26], [.62, 0], [.58, .2], [.44, .34], [0, .36]].map(([r, y]) => new THREE.Vector2(r, y)), 64, Math.PI / 2 + .95, TAU - 1.9, ).rotateX(Math.PI / 2).scale(1, .9, 1), olio);
    olioPonte.geometry.translate(0, -.0, 0); olioPonte.scale.set(1, .35, 1); olioPonte.position.y = -.37; scatola.add(olioPonte);
    pon.userData = {
      scala: .7, rot: [.3, -.38, 0],
      lavora(ang) {
        gCorona.rotation.x = ang; semiassi.forEach(s => (s.rotation.x = ang)); mozzi.forEach(m => (m.rotation.x = ang));
        pignone.rotation.z = ang * (41 / 11);
        satelliti.forEach((s, i) => (s.rotation.z = Math.sin(ang * .6) * (i ? 1 : -1)));
      },
      apri(e) {
        scatola.position.set(0, e * .1, -e * .7);
        tubi.forEach((t, i) => (t.position.x = (i ? 1 : -1) * (.6 + e * .3)));
        semiassi.forEach((s, i) => (s.position.x = (i ? 1 : -1) * (.85 + e * .55)));
        mozzi.forEach((m, i) => (m.position.x = (i ? 1 : -1) * (1.62 + e * .7)));
        gCorona.position.set(-.06, e * .48, 0); portaSat.position.x = -.2 - e * .2;
        pignone.position.set(.1, -e * .1, e * .55);
      },
    };
    segno('ponte', 'trasmissione', pignone, .15, -.2, .75);
    segno('ponte', 'corona', gCorona, .05, .52, .1);
    segno('ponte', 'satelliti', portaSat, -.1, -.35, .1);
    segno('ponte', 'semiassi', semiassi[0], -.2, .18, 0);
    segno('ponte', 'mozzi', mozzi[1], 0, .52, 0);
    segno('ponte', 'scatola', scatola, -.15, .66, 0);
  }

  /* --- cilindro idraulico da escavatore: canna aperta, pistone con le tenute, tubi con i raccordi --- */
  const cil = new THREE.Group();
  {
    const x0 = -1.15, x1 = .75, rc = .26, ri = .222, corsa = 1.05;
    const canna = new THREE.Group(); cil.add(canna);
    canna.add(mesh(geoTornito([[ri, x0], [rc, x0], [rc, x1], [ri, x1], [ri, x0]], 72, Math.PI / 2), carter));
    for (const x of [x0, x1]) canna.add(mesh(geoTornito([[rc, x - .02], [rc + .018, x], [rc, x + .02]], 72, Math.PI / 2), carter));
    // attacchi dell'olio saldati, raccordi e tubi flessibili verso il blocco valvole
    const attacchi = [x0 + .3, x1 - .22];
    for (const x of attacchi) {
      canna.add(box(.18, .1, .18, carter, x, rc + .02, 0, .02));
      canna.add(mesh(new THREE.CylinderGeometry(.045, .045, .06, 6), ottone, x, rc + .1, 0));
    }
    const tubi = new THREE.Group(); cil.add(tubi);
    tubi.add(tubo([[attacchi[0], rc + .13, 0], [attacchi[0], rc + .3, 0], [attacchi[0] - .3, rc + .32, -.12], [x0 - .2, rc + .1, -.2]], .03, gomma));
    tubi.add(tubo([[attacchi[1], rc + .13, 0], [attacchi[1], rc + .24, -.04], [attacchi[1] - .5, rc + .2, -.14], [x0 + .1, rc + .2, -.18], [x0 - .15, rc + .1, -.24]], .03, gomma, 64));
    tubi.add(mesh(new THREE.CylinderGeometry(.035, .035, .08, 20), lucido, attacchi[0], rc + .17, 0), mesh(new THREE.CylinderGeometry(.035, .035, .08, 20), lucido, attacchi[1], rc + .17, 0));
    // fondello con la forcella e il perno
    const fondello = new THREE.Group(); fondello.position.x = x0; cil.add(fondello);
    fondello.add(mesh(geoTornito([[0, -.16], [rc + .02, -.16], [rc + .03, -.12], [rc + .03, 0], [0, 0]], 72), acciaio));
    const piastra = new THREE.Shape(); piastra.moveTo(0, -.16); piastra.lineTo(-.28, -.16); piastra.absarc(-.42, 0, .16, -Math.PI / 2, Math.PI / 2, true); piastra.lineTo(0, .16); piastra.closePath();
    const buco = new THREE.Path(); buco.absarc(-.42, 0, .07, 0, TAU, true); piastra.holes.push(buco);
    const geoPiastra = new THREE.ExtrudeGeometry(piastra, { depth: .06, bevelEnabled: true, bevelThickness: .01, bevelSize: .01, bevelSegments: 2, curveSegments: 32 });
    for (const z of [-.13, .07]) fondello.add(mesh(geoPiastra, acciaio, -.16, 0, z));
    fondello.add(cilZ(.07, .42, lucido, -.58, 0, 0, 32), cilZ(.09, .04, ottone, -.58, 0, .23, 6), cilZ(.09, .04, ottone, -.58, 0, -.23, 6));
    // testata con la corona di viti e il raschiatore
    const testataC = new THREE.Group(); testataC.position.x = x1; cil.add(testataC);
    testataC.add(mesh(geoTornito([[.1, 0], [rc + .05, 0], [rc + .05, .1], [.2, .12], [.16, .22], [.1, .22]], 72), acciaio));
    testataC.add(mesh(geoTornito([[.096, .2], [.13, .2], [.13, .25], [.096, .25]], 48), gomma));
    viti(testataC, cerchio(8, rc - .005, (a, b) => [.1, a, b]), 'x', .028, brunito);
    // pistone con tenuta principale e anelli di guida, dado di bloccaggio; stelo cromato con occhio e snodo sferico
    const pist = new THREE.Group(); cil.add(pist);
    pist.add(mesh(geoTornito([[.1, -.12], [ri - .004, -.12], [ri - .004, .12], [.1, .12]], 72), alluminio));
    const tenute = [];
    for (const [d, mat, l] of [[-.08, guida, .03], [0, smeraldo, .05], [.08, guida, .03]]) { const t = mesh(geoTornito([[ri - .012, -l / 2], [ri + .001, -l / 2], [ri + .001, l / 2], [ri - .012, l / 2]], 72), mat, d, 0, 0); pist.add(t); tenute.push(t); }
    pist.add(cilX(.09, .07, acciaio, -.16, 0, 0, 6));
    const stelo = new THREE.Group(); pist.add(stelo);
    stelo.add(cilX(.095, 2.0, lucido, 1.0, 0, 0, 48));
    stelo.add(mesh(geoTornito([[0, 2.0], [.11, 2.0], [.11, 2.08], [0, 2.08]], 48), acciaio));
    stelo.add(mesh(geoTornito([[.12, -.06], [.2, -.06], [.2, .06], [.12, .06]], 56).rotateZ(Math.PI / 2).rotateX(Math.PI / 2), acciaio, 2.27, 0, 0));
    stelo.add(mesh(new THREE.SphereGeometry(.12, 32, 16), bronzo, 2.27, 0, 0), cilZ(.05, .3, lucido, 2.27, 0, 0, 24));
    stelo.add(mesh(new THREE.CylinderGeometry(.012, .012, .06, 8), ottone, 2.27, .22, 0));
    const camera = mesh(geoTornito([[0, 0], [ri - .003, 0], [ri - .003, 1], [0, 1]], 48, Math.PI / 2), olio); cil.add(camera);
    cil.userData = {
      scala: .7, rot: [.2, -.42, .06],
      lavora(ang) {
        const s = (Math.sin(ang * .35) * .5 + .5) * corsa, xp = x0 + .14 + s;
        pist.position.x = xp;
        camera.scale.x = Math.max(.01, xp - .12 - x0); camera.position.x = x0;
      },
      apri(e) {
        canna.position.y = e * .78; canna.position.z = -e * .2; tubi.position.y = e * 1.05; tubi.position.z = -e * .25;
        fondello.position.x = x0 - e * .55; testataC.position.x = x1 + e * .55;
        tenute[0].position.x = -.08 - e * .18; tenute[2].position.x = .08 + e * .18;
        camera.visible = e < .6;
      },
    };
    segno('cilindro', 'canna', canna, -.2, .4, 0);
    segno('cilindro', 'tubi', tubi, x0 + .4, .62, -.1);
    segno('cilindro', 'pistone', pist, 0, -.38, .1);
    segno('cilindro', 'stelo', stelo, 1.35, .2, 0);
    segno('cilindro', 'testata_cil', testataC, .1, -.42, 0);
    segno('cilindro', 'fondello', fondello, -.35, -.35, 0);
  }

  /* --- turbocompressore: giranti con le pale curve, chiocciole a spirale aperte, valvola wastegate --- */
  const tur = new THREE.Group();
  {
    const albero = new THREE.Group(); tur.add(albero);
    albero.add(cilX(.03, 1.5, lucido, 0, 0, 0, 20));
    // girante del compressore (alluminio): mozzo tornito, 7 pale e 7 pale corte intermedie
    const ruotaC = new THREE.Group(); ruotaC.position.x = .5; albero.add(ruotaC);
    ruotaC.add(mesh(geoTornito([[.035, .24], [.06, .2], [.1, .1], [.2, .02], [.33, -.02], [.34, -.05], [.035, -.05]], 64), alluminio));
    const mozzoC = s => [lerp(.22, -.01, s), lerp(.07, .32, s * s)], bordoC = s => [lerp(.24, .02, s), lerp(.2, .345, Math.sqrt(s))];
    ruotaC.add(mesh(geoPale(7, mozzoC, bordoC, s => .9 * (1 - s) ** 2), alluminio));
    ruotaC.add(mesh(geoPale(7, s => mozzoC(.35 + s * .65), s => bordoC(.35 + s * .65), s => .9 * (1 - (.35 + s * .65)) ** 2, Math.PI / 7), alluminio));
    ruotaC.add(cilX(.04, .05, acciaio, .27, 0, 0, 6));
    // girante della turbina (lega per alte temperature)
    const ruotaT = new THREE.Group(); ruotaT.position.x = -.5; albero.add(ruotaT);
    const inconel = new THREE.MeshPhysicalMaterial({ color: 0x7a7468, metalness: 1, roughness: .42, side: THREE.DoubleSide });
    ruotaT.add(mesh(geoTornito([[.03, -.2], [.06, -.16], [.12, -.06], [.27, .02], [.28, .05], [.03, .05]], 64), inconel));
    ruotaT.add(mesh(geoPale(11, s => [lerp(-.18, .02, s), lerp(.06, .27, s * s)], s => [lerp(-.2, .03, s), lerp(.2, .3, Math.sqrt(s))], s => -.7 * (1 - s) ** 2), inconel));
    // corpo cuscinetti con gli attacchi dell'olio e dell'acqua
    const centro = new THREE.Group(); tur.add(centro);
    centro.add(mesh(geoTornito([[.06, -.26], [.3, -.26], [.3, -.2], [.17, -.17], [.17, .17], [.3, .2], [.3, .26], [.06, .26]], 64), acciaio));
    centro.add(mesh(new THREE.CylinderGeometry(.05, .05, .12, 24), acciaio, 0, .2, 0), mesh(new THREE.CylinderGeometry(.04, .04, .05, 6), ottone, 0, .28, 0));
    centro.add(box(.16, .1, .12, acciaio, 0, -.21, 0, .02));
    centro.add(cilZ(.035, .12, acciaio, .06, .08, .18, 20), cilZ(.035, .12, acciaio, -.06, .08, .18, 20));
    // chiocciola del compressore: voluta a spirale, bocca d'ingresso, mandata
    const chC = new THREE.Group(); chC.position.x = .55; tur.add(chC);
    const volC = geoVoluta(.36, .07, .17, Math.PI / 2 + .75, TAU - 1.5); chC.add(mesh(volC, alluminio));
    chC.add(mesh(geoTornito([[.2, -.12], [.36, -.06], [.36, .02], [.27, .08], [.26, .45], [.29, .47], [.29, .52], [.25, .52], [.235, .08]], 72, 1.5), alluminio));
    const uscitaC = new THREE.CylinderGeometry(volC.fine.rho, volC.fine.rho, .35, 40, 1, true); uscitaC.translate(0, .175, 0);
    const mC = mesh(uscitaC, alluminio); mC.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), volC.fine.tangente); mC.position.copy(volC.fine.centro); chC.add(mC);
    // chiocciola della turbina in ghisa con la flangia d'ingresso dei gas
    const chT = new THREE.Group(); chT.position.x = -.55; tur.add(chT);
    const volT = geoVoluta(.33, .06, .19, Math.PI / 2 + .75, TAU - 1.5); chT.add(mesh(volT, ghisa));
    chT.add(mesh(geoTornito([[.22, .12], [.33, .06], [.33, -.02], [.24, -.08], [.2, -.38], [.24, -.4], [.24, -.45], [.19, -.45], [.17, -.08]], 72, 1.5), ghisa));
    const entrata = new THREE.Group(); entrata.position.copy(volT.fine.centro).addScaledVector(volT.fine.tangente, .22); entrata.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), volT.fine.tangente); chT.add(entrata);
    entrata.add(mesh(new THREE.CylinderGeometry(volT.fine.rho, volT.fine.rho, .44, 40, 1, true).translate(0, -.0, 0), ghisa));
    entrata.add(box(.5, .05, .5, ghisa, 0, .22, 0, .03));
    viti(entrata, [[-.18, .25, -.18], [.18, .25, -.18], [-.18, .25, .18], [.18, .25, .18]], 'y', .03, brunito);
    // fascette a V tra le chiocciole e il corpo centrale
    for (const x of [-.27, .27]) centro.add(mesh(new THREE.TorusGeometry(.3, .022, 10, 64).rotateY(Math.PI / 2), acciaio, x, 0, 0));
    // attuatore della wastegate sulla chiocciola del compressore
    const attuatore = new THREE.Group(); attuatore.position.set(.15, .55, -.15); chC.add(attuatore);
    attuatore.add(mesh(geoTornito([[0, -.07], [.12, -.06], [.13, 0], [.12, .06], [0, .07]], 40).rotateZ(Math.PI / 2), acciaio));
    attuatore.add(box(.04, .2, .2, acciaio, 0, -.15, 0, .01));
    attuatore.add(mesh(new THREE.CylinderGeometry(.012, .012, .9, 10).rotateZ(Math.PI / 2), lucido, -.5, 0, 0));
    tur.userData = {
      scala: .95, rot: [.3, -.75, 0],
      lavora(ang) { albero.rotation.x = ang * 6; },
      apri(e) {
        chC.position.x = .55 + e * .6; chT.position.x = -.55 - e * .6;
        ruotaC.position.x = .5 + e * .28; ruotaT.position.x = -.5 - e * .28;
        centro.position.y = -e * .1;
      },
    };
    segno('turbo', 'chiocciola_c', chC, .3, .8, 0);
    segno('turbo', 'girante_c', ruotaC, .15, -.6, .1);
    segno('turbo', 'cuscinetti', centro, 0, -.42, 0);
    segno('turbo', 'girante_t', ruotaT, -.15, -.6, .1);
    segno('turbo', 'chiocciola_t', chT, -.3, .8, 0);
    segno('turbo', 'attuatore', attuatore, 0, .2, 0);
  }
  /* --- pannello fotovoltaico: gli strati veri uno sopra l'altro --- */
  const fv = new THREE.Group();
  const PW = 1.5, PH = 2.5;
  const texCelle = tela(512, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#dfe4ea'; ctx.fillRect(0, 0, w, h);
    const cw = w / 6, ch = h / 10;
    for (let r = 0; r < 10; r++) for (let c = 0; c < 6; c++) {
      const x = c * cw + 4, y = r * ch + 4, a = cw - 8, b = ch - 8, sm = 10;
      const gr = ctx.createLinearGradient(x, y, x + a, y + b); gr.addColorStop(0, '#16223a'); gr.addColorStop(1, '#0b1426');
      ctx.fillStyle = gr; ctx.beginPath();
      ctx.moveTo(x + sm, y); ctx.lineTo(x + a - sm, y); ctx.lineTo(x + a, y + sm); ctx.lineTo(x + a, y + b - sm); ctx.lineTo(x + a - sm, y + b); ctx.lineTo(x + sm, y + b); ctx.lineTo(x, y + b - sm); ctx.lineTo(x, y + sm); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(200,210,225,.55)'; ctx.lineWidth = 1;
      for (let k = 1; k < 5; k++) { ctx.beginPath(); ctx.moveTo(x + (a * k) / 5, y); ctx.lineTo(x + (a * k) / 5, y + b); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(120,130,145,.35)'; for (let k = 1; k < 16; k++) { ctx.beginPath(); ctx.moveTo(x, y + (b * k) / 16); ctx.lineTo(x + a, y + (b * k) / 16); ctx.stroke(); }
    }
  }, { srgb: true });
  const strato = (mat, spess, z) => { const m = mesh(new THREE.BoxGeometry(PW, PH, spess), mat, 0, 0, z); fv.add(m); return m; };
  const strati = [
    strato(new THREE.MeshStandardMaterial({ color: 0xf4f5f6, roughness: .8 }), .02, -.05), // foglio posteriore
    strato(new THREE.MeshPhysicalMaterial({ color: 0xeef6f3, roughness: .5, transparent: true, opacity: .55 }), .012, -.025), // EVA
    strato(new THREE.MeshPhysicalMaterial({ map: texCelle, roughness: .35, metalness: .3, clearcoat: .4 }), .012, 0), // celle
    strato(new THREE.MeshPhysicalMaterial({ color: 0xeef6f3, roughness: .5, transparent: true, opacity: .4 }), .012, .025), // EVA
    strato(new THREE.MeshPhysicalMaterial({ color: 0xd6efff, roughness: .03, transparent: true, opacity: .18, clearcoat: 1, depthWrite: false }), .03, .05), // vetro
  ];
  strati[4].renderOrder = 3;
  const cornice = new THREE.Group(); fv.add(cornice);
  for (const [w, h, x, y] of [[PW + .1, .06, 0, PH / 2 + .02], [PW + .1, .06, 0, -PH / 2 - .02], [.06, PH, PW / 2 + .02, 0], [.06, PH, -PW / 2 - .02, 0]]) cornice.add(mesh(new THREE.BoxGeometry(w, h, .12), carter, x, y, 0));
  const giunzione = mesh(new RoundedBoxGeometry(.36, .24, .1, 2, .02), gomma, 0, PH / 2 - .35, -.11); fv.add(giunzione);
  fv.userData = {
    scala: .82, rot: [-.3, -.55, -.05],
    lavora() {},
    apri(e) {
      strati.forEach((m, i) => { m.position.z = (i - 2) * (.025 + e * .32); });
      cornice.position.z = e * .95; cornice.scale.set(1 + e * .06, 1 + e * .04, 1);
      giunzione.position.z = -.11 - e * .9;
    },
  };
  segno('fotovoltaico', 'vetro', strati[4], .55, -.9, 0);
  segno('fotovoltaico', 'celle', strati[2], .55, -.3, 0);
  segno('fotovoltaico', 'incapsulante', strati[1], .55, .3, 0);
  segno('fotovoltaico', 'posteriore', strati[0], .55, .9, 0);
  segno('fotovoltaico', 'cornice', cornice, -.6, 1.2, 0);
  segno('fotovoltaico', 'giunzione', giunzione, -.45, .35, 0);

  /* --- turbina eolica: torre, navicella, mozzo e tre pale --- */
  const eol = new THREE.Group();
  const bianco = new THREE.MeshPhysicalMaterial({ color: 0xf1f3f4, roughness: .35, clearcoat: .5 });
  const torre = mesh(new THREE.CylinderGeometry(.07, .15, 2.6, 32), bianco, 0, -.25, 0); eol.add(torre);
  const navicella = new THREE.Group(); navicella.position.y = 1.08; eol.add(navicella);
  navicella.add(new THREE.Mesh(new RoundedBoxGeometry(.3, .28, .8, 3, .1), bianco));
  const rotore = new THREE.Group(); rotore.position.z = .5; navicella.add(rotore);
  const ogiva = new THREE.Mesh(new THREE.SphereGeometry(.15, 32, 16, 0, TAU, 0, Math.PI / 2), bianco); ogiva.rotation.x = Math.PI / 2; rotore.add(ogiva);
  const formaPala = new THREE.Shape(); formaPala.moveTo(-.05, 0); formaPala.quadraticCurveTo(-.13, .35, -.06, 1.5); formaPala.lineTo(0, 1.55); formaPala.quadraticCurveTo(.06, .5, .05, 0); formaPala.closePath();
  const palaGeo = new THREE.ExtrudeGeometry(formaPala, { depth: .02, bevelEnabled: true, bevelThickness: .01, bevelSize: .01, bevelSegments: 2 });
  const pale = [];
  for (let i = 0; i < 3; i++) {
    const braccio = new THREE.Group(); braccio.rotation.z = (i / 3) * TAU; rotore.add(braccio);
    const pala = new THREE.Mesh(palaGeo, bianco); pala.position.y = .12; pala.rotation.y = .25; braccio.add(pala); pale.push(pala);
  }
  torre.add(mesh(new THREE.CylinderGeometry(.152, .152, .04, 32), carter, 0, .5, 0));
  eol.userData = {
    scala: .68, rot: [.05, -.7, 0], y: -.3,
    lavora(ang) { rotore.rotation.z = ang * 1.4; },
    apri(e) {
      for (const pl of pale) pl.position.y = .12 + e * .35;
      rotore.position.z = .5 + e * .45; navicella.position.y = 1.08 + e * .25;
    },
  };
  segno('eolico', 'pale', pale[0], 0, 1.1, 0);
  segno('eolico', 'mozzo', rotore, .3, -.1, .1);
  segno('eolico', 'navicella', navicella, -.1, .3, -.3);
  segno('eolico', 'torre', torre, .2, -.5, 0);

  const macchine = { motore: mot, cambio: rid, ponte: pon, cilindro: cil, turbo: tur, fotovoltaico: fv, eolico: eol };
  for (const m of Object.values(macchine)) {
    const u = m.userData; m.visible = false; m.scale.setScalar(u.scala); m.rotation.set(...u.rot); m.position.y = u.y ?? 0; G.add(m);
  }
  // ombre vere tra i pezzi (le fa il sole della scena, acceso solo qui e nella casa)
  G.traverse(o => { if (o.isMesh && !o.material.transparent) o.castShadow = o.receiveShadow = true; });
  let nomi = {};
  let esp = 0, espVerso = .35, vel = .5, ang = 0, attuale = 'motore', cambio = 1;
  const pos = new THREE.Vector3();
  const api = {
    gruppo: G,
    // nomi delle sezioni da testi.js: si disegnano i cartelli
    etichette(mappa) {
      nomi = mappa || {};
      for (const s of segni) {
        if (s.s) { cartelli.remove(s.s); s.s.material.map.dispose(); s.s.material.dispose(); s.s = null; }
        if (nomi[s.chiave]) { s.s = cartello(nomi[s.chiave]); cartelli.add(s.s); }
      }
    },
    macchina(n) {
      if (!macchine[n]) return;
      if (n !== attuale) cambio = 0;
      attuale = n;
      for (const [k, o] of Object.entries(macchine)) o.visible = k === n;
    },
    colore(c) { carter.color.set(c); },
    esploso(v) { espVerso = v; },
    velocita(v) { vel = v; },
    reimposta() { api.macchina('motore'); api.colore('#3d4248'); espVerso = .35; vel = .5; },
    aggiorna(dt) {
      esp = lerp(esp, espVerso, 1 - Math.exp(-dt * 4));
      cambio = Math.min(1, cambio + dt * 2.5);
      G.scale.setScalar(.7 + .3 * easeOut(cambio));
      const m = macchine[attuale], e = easeOut(esp);
      ang += dt * (.15 + vel * 2.6);
      m.userData.lavora(ang); m.userData.apri(e);
      // cartelli: compaiono da metà apertura, solo quelli della macchina in vista
      const op = clamp((esp - .45) / .25, 0, 1);
      G.updateMatrixWorld(true);
      for (const s of segni) {
        if (!s.s) continue;
        const su = s.macchina === attuale && op > .01;
        s.s.visible = su;
        if (!su) continue;
        s.a.getWorldPosition(pos); cartelli.worldToLocal(pos);
        s.s.position.copy(pos);
        s.s.material.opacity = op;
        const h = .22 / G.scale.x;
        s.s.scale.set(h * s.s.userData.rapporto, h, 1);
      }
    },
  };
  api.reimposta();
  return api;
}

/* ---------- 5. VERNICI: superficie che cambia colore, finitura e luce ---------- */
const FINITURE_VERNICE = {
  opaca: { roughness: .88, metalness: 0, clearcoat: 0, scaglie: false },
  satinata: { roughness: .48, metalness: 0, clearcoat: .25, scaglie: false },
  lucida: { roughness: .14, metalness: 0, clearcoat: 1, scaglie: false },
  metallizzata: { roughness: .34, metalness: .75, clearcoat: 1, scaglie: true },
};
// supporti da verniciare: texture fotografiche di Poly Haven (CC0) con il rilievo vero (mappa di altezza).
// m = lato reale della texture in metri; rilievo = altezza del rilievo in unità della scena (il campione è 2 x 2,5 = 80 x 100 cm);
// vela = quanto del rilievo fine resta visibile sotto la vernice (il legno si leviga, l'intonaco no); metallo = lucentezza del grezzo
const SUPPORTI = {
  legno: { tex: 'oak_veneer_01', m: 1.83, rilievo: .004, spessore: .09, vela: .6, metallo: 0 },
  acciaio: { tex: 'rusty_metal_sheet', m: 2, rilievo: .006, spessore: .03, vela: .45, metallo: .55 },
  intonaco: { tex: 'plaster_grey_04', m: 1.5, rilievo: .022, spessore: .16, vela: .9, metallo: 0 },
  cemento: { tex: 'concrete_wall_004', m: 2, rilievo: .035, spessore: .2, vela: .8, metallo: 0 },
  mattoni: { tex: 'brick_wall_001', m: 3, rilievo: .07, spessore: .2, vela: .95, metallo: 0 },
};
const CAMPIONE = { w: 2, h: 2.5, metri: [.8, 1] };
const FILM = .0025; // spessore della vernice, perché stia sopra il grezzo
function vernici() {
  const g = new THREE.Group();
  const scaglie = texScaglie();
  const fronte = { value: .55 }; // fin dove arriva la vernice (0 = grezzo, 1 = tutto verniciato)
  const frontePiano = new THREE.PlaneGeometry(CAMPIONE.w, CAMPIONE.h, 256, 320);
  const colore = new THREE.Color(0xc1121c), coloreVerso = colore.clone();
  let finitura = FINITURE_VERNICE.satinata;
  const vernici = []; // un materiale di vernice per supporto (ognuno con il rilievo del suo supporto)

  // la vernice si ferma a un bordo irregolare, come una passata di rullo
  const bordoStesura = sh => {
    sh.uniforms.uFronte = fronte;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vStesa;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvStesa = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vStesa;\nuniform float uFronte;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        // bordo morbido e ondulato; vicino al bordo il rullo scarica meno vernice e lascia puntini di grezzo
        float bordo = uFronte * 1.06 - .03 + .006 * sin(vStesa.y * 9.) + .003 * sin(vStesa.y * 23. + 1.3);
        vec2 q = floor(vStesa * vec2(900., 1120.));
        float grana = fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453);
        float scarica = smoothstep(bordo - .035, bordo, vStesa.x);
        if (vStesa.x > bordo || grana < scarica * .92) discard;`);
  };
  const applicaFinitura = v => {
    v.roughness = finitura.roughness; v.metalness = finitura.metalness; v.clearcoat = finitura.clearcoat; v.clearcoatRoughness = .05;
    v.normalMap = finitura.scaglie ? scaglie : v.userData.rilievo;
    const k = finitura.scaglie ? .25 : v.userData.vela; v.normalScale.set(k, k);
    v.needsUpdate = true;
  };

  const campioni = {};
  for (const [nome, s] of Object.entries(SUPPORTI)) {
    const c = new THREE.Group(); c.visible = false; g.add(c); campioni[nome] = c;
    const grezzo = new THREE.MeshStandardMaterial({ color: 0x8d8a86, roughness: .8, metalness: s.metallo });
    const lati = grezzo.clone();
    const corpo = new THREE.Mesh(new THREE.BoxGeometry(CAMPIONE.w, CAMPIONE.h, s.spessore), lati); // davanti c'è la faccia con il rilievo
    corpo.position.z = -s.spessore / 2 - s.rilievo / 2 - .002; c.add(corpo); // sotto il punto più basso del rilievo
    const faccia = new THREE.Mesh(frontePiano, grezzo); c.add(faccia);
    // la vernice: copre le punte del rilievo e riempie in parte gli avvallamenti (scala del rilievo più bassa)
    const sv = s.rilievo * (.55 + .45 * s.vela);
    const v = new THREE.MeshPhysicalMaterial({ color: colore, displacementScale: sv, displacementBias: s.rilievo / 2 - sv + FILM });
    v.userData.vela = s.vela; v.onBeforeCompile = bordoStesura; vernici.push(v);
    const pittura = new THREE.Mesh(frontePiano, v); c.add(pittura);
    c.userData.carica = () => {
      c.userData.carica = null;
      Promise.all([pbr(s.tex), new Promise(ok => caricatoreTex.load(risorsa(`assets/tex/${s.tex}_disp.jpg`), ok, undefined, () => ok(null)))]).then(([t, alto]) => {
        if (!t) return;
        const rip = [CAMPIONE.metri[0] / s.m, CAMPIONE.metri[1] / s.m];
        for (const x of [t.map, t.normalMap, t.roughnessMap, alto]) if (x) { x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(...rip); x.anisotropy = 8; }
        Object.assign(grezzo, { map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap, roughness: 1, color: new THREE.Color(0xffffff) });
        Object.assign(lati, { map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap, roughness: 1, color: new THREE.Color(0xd8d8d8) });
        if (alto) {
          Object.assign(grezzo, { displacementMap: alto, displacementScale: s.rilievo, displacementBias: -s.rilievo / 2 });
          v.displacementMap = alto;
        }
        v.userData.rilievo = t.normalMap; applicaFinitura(v);
        grezzo.needsUpdate = lati.needsUpdate = true;
      });
    };
  }
  g.rotation.set(.08, -.62, 0);

  let attuale = 'legno', cambio = 1, stesura = .55;
  // una luce che passa radente sul campione: fa leggere rilievo e finitura
  const luce = new THREE.PointLight(0xffffff, .9, 9, 1.2);
  g.add(luce);
  const api = {
    gruppo: g,
    materiale(n) {
      if (!campioni[n]) return;
      if (n !== attuale) { cambio = 0; fronte.value = 0; } // il campione nuovo arriva grezzo e la vernice si stende
      attuale = n; campioni[n].userData.carica?.();
      for (const [k, c] of Object.entries(campioni)) c.visible = k === n;
    },
    colore(hex) { coloreVerso.set(hex); },
    finitura(nome) { const f = FINITURE_VERNICE[nome]; if (!f) return; finitura = f; for (const v of vernici) if (v.userData.rilievo || f.scaglie) applicaFinitura(v); else Object.assign(v, { roughness: f.roughness, metalness: f.metalness, clearcoat: f.clearcoat }); },
    stesura(x) { stesura = x; },
    reimposta() { api.finitura('satinata'); api.colore('#c1121c'); stesura = .55; attuale = ''; api.materiale('legno'); },
    aggiorna(dt, t) {
      cambio = Math.min(1, cambio + dt * 2.5);
      for (const c of Object.values(campioni)) c.scale.setScalar(.75 + .25 * easeOut(cambio));
      // la vernice raggiunge il cursore con il passo di un rullo
      fronte.value += (stesura - fronte.value) * (1 - Math.exp(-dt * 2.2));
      colore.lerp(coloreVerso, 1 - Math.exp(-dt * 4)); for (const v of vernici) v.color.copy(colore);
      luce.position.set(Math.cos(t * .5) * 3, 1 + Math.sin(t * .4) * 1.2, 2.6);
    },
  };
  return api;
}

/* ---------- 6. ARCHITETTURA: casa in sezione, aperta sul davanti, con interni da cambiare ---------- */
// Casa in scala vera (8,4 x 5,6 m) su un plastico con prato e terrazza. Il sole entra dalle vetrate e muove le ombre.
const PAVIMENTI = {
  rovere: (ctx, w, h) => { // listoni sfalsati
    for (let y = 0; y < h; y += 32) for (let x = -((y / 32) % 3) * 90; x < w; x += 270) {
      const t = 150 + Math.random() * 40; ctx.fillStyle = `rgb(${t + 40},${t},${t - 50})`; ctx.fillRect(x, y, 268, 30);
      ctx.fillStyle = 'rgba(80,50,20,.12)'; for (let k = 0; k < 6; k++) ctx.fillRect(x, y + Math.random() * 30, 268, 1);
    }
  },
  cemento: (ctx, w, h) => { ctx.fillStyle = '#9a9a96'; ctx.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { const g = 120 + Math.random() * 60; ctx.fillStyle = `rgba(${g},${g},${g - 4},.25)`; ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3); } ctx.strokeStyle = 'rgba(60,60,58,.5)'; ctx.lineWidth = 2; for (let k = 0; k <= w; k += 256) { ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k, h); ctx.moveTo(0, k); ctx.lineTo(w, k); ctx.stroke(); } },
  marmo: (ctx, w, h) => { ctx.fillStyle = '#ecebe7'; ctx.fillRect(0, 0, w, h); for (let i = 0; i < 14; i++) { ctx.strokeStyle = `rgba(120,120,125,${.15 + Math.random() * .25})`; ctx.lineWidth = .6 + Math.random() * 1.4; ctx.beginPath(); let x = Math.random() * w, y = 0; ctx.moveTo(x, y); while (y < h) { x += (Math.random() - .5) * 40; y += 20 + Math.random() * 30; ctx.lineTo(x, y); } ctx.stroke(); } ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; for (let k = 0; k <= w; k += 256) { ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k, h); ctx.moveTo(0, k); ctx.lineTo(w, k); ctx.stroke(); } },
  cotto: (ctx, w, h) => { for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { const r = 170 + Math.random() * 30; ctx.fillStyle = `rgb(${r},${r * .55 | 0},${r * .38 | 0})`; ctx.fillRect(x + 2, y + 2, 60, 60); } ctx.globalCompositeOperation = 'destination-over'; ctx.fillStyle = '#d9c7b0'; ctx.fillRect(0, 0, w, h); },
};
const FACCIATE = {
  intonaco: (ctx, w, h) => { ctx.fillStyle = '#e8e4dc'; ctx.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { ctx.fillStyle = `rgba(0,0,0,${Math.random() * .05})`; ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2); } },
  mattoni: (ctx, w, h) => { ctx.fillStyle = '#d8cfc4'; ctx.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 24) for (let x = (y / 24) % 2 ? -36 : 0; x < w; x += 72) { const r = 150 + Math.random() * 40; ctx.fillStyle = `rgb(${r},${r * .5 | 0},${r * .38 | 0})`; ctx.fillRect(x + 2, y + 2, 68, 20); } },
  legno: (ctx, w, h) => { for (let x = 0; x < w; x += 32) { const t = 95 + Math.random() * 30; ctx.fillStyle = `rgb(${t + 30},${t + 5},${t - 25})`; ctx.fillRect(x, 0, 30, h); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x + 30, 0, 2, h); } },
};
const TETTI = {
  coppi: (ctx, w, h) => { ctx.fillStyle = '#6b2f22'; ctx.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 28) for (let x = 0; x < w; x += 28) { const r = 160 + Math.random() * 40; const gr = ctx.createLinearGradient(x, 0, x + 28, 0); gr.addColorStop(0, `rgb(${r * .6 | 0},${r * .28 | 0},${r * .2 | 0})`); gr.addColorStop(.5, `rgb(${r},${r * .5 | 0},${r * .34 | 0})`); gr.addColorStop(1, `rgb(${r * .6 | 0},${r * .28 | 0},${r * .2 | 0})`); ctx.fillStyle = gr; ctx.fillRect(x, y, 28, 26); } },
  ardesia: (ctx, w, h) => { for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? -24 : 0; x < w; x += 48) { const g = 50 + Math.random() * 18; ctx.fillStyle = `rgb(${g},${g + 4},${g + 10})`; ctx.fillRect(x + 1, y + 1, 46, 30); } },
  lamiera: (ctx, w, h) => { ctx.fillStyle = '#5b6168'; ctx.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 40) { ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(x, 0, 3, h); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(x + 3, 0, 2, h); } },
};
function architettura(sole) {
  // g0: posa del plastico (inclinazione, scala); g: la casa, spostata perché il suo centro resti al centro
  const g0 = new THREE.Group(), g = new THREE.Group(); g0.add(g);
  // scala vera: 1 metro = M unità. Casa 8,4 x 5,6 m, soffitto 2,8 m, tetto a due falde (quella davanti tolta per vedere dentro)
  const M = .5, W = 8.4 * M, D = 5.6 * M, H = 2.8 * M, T = .3 * M, COLMO = 1.9 * M;
  const ombre = m => { m.castShadow = true; m.receiveShadow = true; return m; };
  const texCache = {};
  const tex = (tipo, n) => (texCache[tipo + n] ||= tela(512, 512, { pav: PAVIMENTI, fac: FACCIATE, tet: TETTI }[tipo][n], { srgb: true, ripeti: [1, 1] }));
  // uv delle superfici in unità di scena; ogni foto dice quanti metri copre una sua ripetizione
  const uvScala = (geo, sx, sy = sx) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy); return geo; };
  const FOTO = {
    pav: { rovere: ['wood_floor', 2], cemento: ['smooth_concrete_floor', 3], marmo: ['marble_01', 2], cotto: ['terracotta_floor_tiles', 1.6] },
    fac: { intonaco: ['white_plaster_02', 2.5], mattoni: ['red_brick_03', 1.6], legno: ['brown_planks_05', 2] },
    tet: { coppi: ['clay_roof_tiles_02', 2], ardesia: ['roof_slates_02', 2], lamiera: ['corrugated_iron', 2] },
  };
  const ripeti = metri => 1 / (metri * M);
  const foto = {};
  const scelte = { pav: 'rovere', fac: 'intonaco', tet: 'coppi' };
  function veste(mat, tipo, n, ruvido) {
    scelte[tipo] = n;
    const f = foto[tipo + n];
    if (f) { mat.map = f.map; mat.normalMap = f.normalMap; mat.roughnessMap = f.roughnessMap; mat.roughness = 1; mat.color.set(0xffffff); }
    else { const t = tex(tipo, n); t.repeat.set(ripeti(2), ripeti(2)); mat.map = t; mat.normalMap = null; mat.roughnessMap = null; mat.roughness = ruvido; }
    mat.needsUpdate = true;
  }
  const copia = (set, metri) => { const c = {}; for (const [k, t] of Object.entries(set)) { if (!t) continue; c[k] = t.clone(); c[k].repeat.set(ripeti(metri), ripeti(metri)); c[k].needsUpdate = true; } return c; };
  for (const [tipo, elenco] of Object.entries(FOTO)) for (const [n, [id, metri]] of Object.entries(elenco)) {
    pbr(id).then(set => {
      if (!set) return;
      foto[tipo + n] = copia(set, metri);
      if (scelte[tipo] === n) api[{ pav: 'pavimento', fac: 'facciata', tet: 'tetto' }[tipo]](n);
    });
  }
  // materiali fissi fotografici (prato, legno della terrazza, pietra del vialetto, tappeto)
  const fisso = (mat, id, metri) => pbr(id).then(set => { if (!set) return; Object.assign(mat, copia(set, metri)); mat.color.set(0xffffff); mat.roughness = 1; mat.needsUpdate = true; });

  /* --- lotto: plastico su una lastra, prato fotografico, terrazza in legno, vialetto in pietra --- */
  const LW = 13 * M, LZ0 = -4.4 * M, LZ1 = 6.2 * M;
  const pratoMat = new THREE.MeshStandardMaterial({ color: 0x55703f, roughness: 1 });
  const terraMat = new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 1 });
  const lastraGeo = new THREE.BoxGeometry(1, .14, 1); // si allarga con la casa (vedi lotto())
  const lastra = new THREE.Mesh(lastraGeo, [terraMat, terraMat, pratoMat, terraMat, terraMat, terraMat]);
  lastra.position.set(0, -.11, (LZ0 + LZ1) / 2); lastra.receiveShadow = true; g.add(lastra);
  fisso(pratoMat, 'leafy_grass', 2.5).then(() => { pratoMat.color.set(0x8fb06a); lotto(); }); // la foto è un prato estivo un po' secco: lo si rinverdisce
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: .8 });
  fisso(deckMat, 'oak_wood_planks', 2);
  const deckD = 1.5 * M;
  const deck = ombre(new THREE.Mesh(uvScala(new THREE.BoxGeometry(W + .1, .05, deckD), W + .1, deckD), deckMat));
  deck.position.set(0, -.03, D / 2 + deckD / 2); g.add(deck);
  const pietraMat = new THREE.MeshStandardMaterial({ color: 0x9a968e, roughness: .9 });
  fisso(pietraMat, 'concrete_tiles', 1.5);
  const vL = LZ1 - (D / 2 + deckD);
  const vialetto = new THREE.Mesh(uvScala(new THREE.BoxGeometry(1.4 * M, .02, vL), 1.4 * M, vL), pietraMat);
  vialetto.position.set(-.6, -.035, D / 2 + deckD + vL / 2); vialetto.receiveShadow = true; g.add(vialetto);
  // basamento della casa e pavimento interno
  const base = ombre(new THREE.Mesh(new THREE.BoxGeometry(W + .1, .16, D + .1), new THREE.MeshStandardMaterial({ color: 0xb9b5ad, roughness: .9 })));
  base.position.y = -.08; g.add(base);
  const pavMat = new THREE.MeshStandardMaterial({ roughness: .55 });
  const pav = new THREE.Mesh(uvScala(new THREE.PlaneGeometry(W - 2 * T, D - T), W - 2 * T, D - T), pavMat);
  pav.rotation.x = -Math.PI / 2; pav.position.set(0, .002, T / 2); pav.receiveShadow = true; g.add(pav);

  /* --- muri: fuori la facciata, dentro la pittura, fori con telai sottili e vetri --- */
  const facMat = new THREE.MeshStandardMaterial({ roughness: .85 });
  const pitMat = new THREE.MeshStandardMaterial({ roughness: .92 });
  const infMat = new THREE.MeshStandardMaterial({ roughness: .45, metalness: .3 });
  const vetroMat = new THREE.MeshPhysicalMaterial({ color: 0xbfd6e2, roughness: .03, metalness: .1, transparent: true, opacity: .16, depthWrite: false });
  const sezMat = new THREE.MeshStandardMaterial({ color: 0x3b3e42, roughness: .9 }); // muro tagliato, visto dall'alto
  const davMat = new THREE.MeshStandardMaterial({ color: 0xe9e6df, roughness: .6 });
  function parete(lung, fori, pos, rotY, padre = g, interno = false) {
    const s = new THREE.Shape(); s.moveTo(-lung / 2, 0); s.lineTo(lung / 2, 0); s.lineTo(lung / 2, H); s.lineTo(-lung / 2, H); s.closePath();
    for (const [u0, u1, v0, v1] of fori) { const h = new THREE.Path(); h.moveTo(u0, v0); h.lineTo(u0, v1); h.lineTo(u1, v1); h.lineTo(u1, v0); h.closePath(); s.holes.push(h); }
    const gr = new THREE.Group(); gr.position.copy(pos); gr.rotation.y = rotY; padre.add(gr);
    const strato = (mat, z, d) => { const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); geo.translate(0, 0, z); gr.add(ombre(new THREE.Mesh(geo, mat))); return geo; };
    strato(interno ? pitMat : facMat, -T / 2, T * .5); strato(pitMat, 0, T * .5);
    const f = .05 * M * 1.2;
    for (const [u0, u1, v0, v1, ante = 2] of fori) {
      if (!ante) continue; // vano porta interno: solo il foro
      const cx = (u0 + u1) / 2, cy = (v0 + v1) / 2, w = u1 - u0, h = v1 - v0;
      const barre = [[cx, v0 + f / 2, w, f], [cx, v1 - f / 2, w, f], [u0 + f / 2, cy, f, h], [u1 - f / 2, cy, f, h]];
      for (let k = 1; k < ante; k++) barre.push([u0 + (w * k) / ante, cy, f * .9, h]);
      for (const [x, y, ww, hh] of barre) { const b = ombre(new THREE.Mesh(new THREE.BoxGeometry(ww, hh, .045), infMat)); b.position.set(x, y, 0); gr.add(b); }
      const lastra = new THREE.Mesh(new THREE.PlaneGeometry(w, h), vetroMat); lastra.position.set(cx, cy, 0); lastra.renderOrder = 2; gr.add(lastra);
      // davanzale interno (non sotto le portefinestre)
      if (v0 > .05) { const dv = ombre(new THREE.Mesh(new THREE.BoxGeometry(w + .04, .015, T * .7), davMat)); dv.position.set(cx, v0 - .008, T * .3); gr.add(dv); }
    }
    return gr;
  }
  // i muri della casa e delle stanze aggiunte li costruisce ricostruisci(): finestre sui lati esterni, porte fra le stanze
  const bianco = new THREE.MeshStandardMaterial({ color: 0xf2f1ee, roughness: .45 });
  // timpani sopra i muri laterali, tetto con spessore, gronda e canale (nella vista dall'alto spariscono)
  const timpani = [];
  for (const sx of [-1, 1]) {
    const s = new THREE.Shape(); s.moveTo(-D / 2, H); s.lineTo(D / 2, H); s.lineTo(0, H + COLMO); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false }); geo.translate(0, 0, -T / 2);
    const m = ombre(new THREE.Mesh(geo, facMat)); m.rotation.y = Math.PI / 2; m.position.x = sx * (W / 2 - T / 2); g.add(m); timpani.push(m);
  }
  const tetMat = new THREE.MeshStandardMaterial({ roughness: .75 });
  const SP = .5 * M, falda = Math.hypot(D / 2 + SP, COLMO + SP * COLMO / (D / 2)), ang = Math.atan2(COLMO, D / 2);
  const tettoGr = new THREE.Group(); tettoGr.position.set(0, H + COLMO + .04, 0); tettoGr.rotation.x = -ang; g.add(tettoGr);
  const tetGeo = uvScala(new THREE.BoxGeometry(W + 2 * SP, .1, falda), W + 2 * SP, falda);
  const lastraTetto = ombre(new THREE.Mesh(tetGeo, [bianco, bianco, tetMat, bianco, bianco, bianco]));
  lastraTetto.position.set(0, 0, -falda / 2); tettoGr.add(lastraTetto);
  const scossalina = ombre(new THREE.Mesh(new THREE.BoxGeometry(W + 2 * SP, .1, .03), bianco)); scossalina.position.set(0, -.03, -falda); tettoGr.add(scossalina);
  const rame = new THREE.MeshStandardMaterial({ color: 0x6d7378, metalness: .7, roughness: .35 });
  const canale = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, W + 2 * SP, 16, 1, false, 0, Math.PI), rame);
  canale.rotation.set(0, 0, Math.PI / 2); canale.position.set(0, -.06, -falda - .03); tettoGr.add(canale);
  const colmo = ombre(new THREE.Mesh(new THREE.BoxGeometry(W + 2 * SP, .05, .1), tetMat)); colmo.position.set(0, .06, 0); tettoGr.add(colmo);

  /* --- mobili spostabili: ogni mobile è un gruppo appoggiato a terra che il visitatore trascina col dito --- */
  // x0, z0, ry0: posizione di partenza (per «Rimetti a posto»); stanza: limiti della stanza nel sistema del padre
  const mobili = [];
  const STANZA_CASA = { x0: -W / 2 + T, x1: W / 2 - T, z0: -D / 2 + T, z1: D / 2 };
  const mobile = (x, z, ry = 0, padre = g, stanza = STANZA_CASA, piatto = false) => {
    const o = new THREE.Group(); o.position.set(x, 0, z); o.rotation.y = ry; padre.add(o);
    const mb = { o, x0: x, z0: z, ry0: ry, xV: x, zV: z, ryV: ry, su: 0, stanza, piatto };
    o.userData.mobile = mb; mobili.push(mb); return o;
  };
  const pz = (geo, mat, x, y, z, padre = g) => { const m = ombre(new THREE.Mesh(geo, mat)); m.position.set(x, y, z); padre.add(m); return m; };
  const pezzo = pz;

  /* --- cucina in codice: basi, colonna frigo, pensili, cappa (fisse al muro) e isola con piano in pietra (spostabile) --- */
  const legno = new THREE.MeshStandardMaterial({ color: 0x8a6446, roughness: .55 });
  fisso(legno, 'oak_wood_planks', 1.5);
  const laccato = new THREE.MeshPhysicalMaterial({ color: 0xe8e6e1, roughness: .35, clearcoat: .4 });
  const pietra = new THREE.MeshPhysicalMaterial({ color: 0x2b2c2e, roughness: .25, clearcoat: .6 });
  const maniglia = new THREE.MeshPhysicalMaterial({ color: 0x2b2f34, metalness: 1, roughness: .3 });
  const acciaio = new THREE.MeshPhysicalMaterial({ color: 0xc9cdd2, metalness: 1, roughness: .28 });
  const zBase = -D / 2 + T + .3 * M, xA = .7 * M, xB = W / 2 - T - 1.3 * M;
  const lung = xB - xA, cx = (xA + xB) / 2;
  pezzo(new RoundedBoxGeometry(lung, .86 * M, .6 * M, 2, .008), laccato, cx, .43 * M + .05 * M, zBase);
  pezzo(new THREE.BoxGeometry(lung, .05 * M, .58 * M), new THREE.MeshStandardMaterial({ color: 0x1a1b1d, roughness: .9 }), cx, .025 * M, zBase - .01);
  pezzo(new RoundedBoxGeometry(lung + .02, .04 * M, .64 * M, 1, .004), pietra, cx, .93 * M, zBase + .01);
  const ante = Math.round(lung / (.6 * M));
  for (let k = 0; k < ante; k++) {
    const x = xA + (k + .5) * lung / ante;
    if (k) pezzo(new THREE.BoxGeometry(.004, .8 * M, .004), maniglia, xA + k * lung / ante, .48 * M, zBase + .3 * M + .002);
    pezzo(new THREE.BoxGeometry(.4 * M, .012, .015), maniglia, x, .86 * M, zBase + .3 * M + .006);
  }
  // lavello sotto la finestra, piano cottura e cappa a sinistra con pensili
  pezzo(new RoundedBoxGeometry(.7 * M, .012, .4 * M, 1, .004), acciaio, 2.6 * M, .955 * M, zBase);
  pezzo(new THREE.TorusGeometry(.1 * M, .012 * M, 8, 16, Math.PI), acciaio, 2.6 * M, .96 * M, zBase - .22 * M);
  pezzo(new RoundedBoxGeometry(.75 * M, .008, .5 * M, 1, .003), new THREE.MeshPhysicalMaterial({ color: 0x050607, roughness: .05, clearcoat: 1 }), xA + .55 * M, .955 * M, zBase);
  pezzo(new RoundedBoxGeometry(.8 * M, .5 * M, .5 * M, 2, .01), acciaio, xA + .55 * M, 1.95 * M, zBase - .05 * M);
  pezzo(new THREE.BoxGeometry(.25 * M, .5 * M, .25 * M), acciaio, xA + .55 * M, 2.45 * M, zBase - .1 * M);
  // colonna frigo e forno a destra, fino quasi al soffitto
  const xC = xB + .65 * M;
  pezzo(new RoundedBoxGeometry(1.2 * M, 2.3 * M, .62 * M, 2, .008), laccato, xC, 1.15 * M, zBase);
  pezzo(new THREE.BoxGeometry(.004, 2.2 * M, .004), maniglia, xC, 1.15 * M, zBase + .31 * M + .002);
  pezzo(new RoundedBoxGeometry(.5 * M, .5 * M, .01, 1, .003), new THREE.MeshPhysicalMaterial({ color: 0x0b0d10, roughness: .05, clearcoat: 1 }), xC - .3 * M, 1.2 * M, zBase + .31 * M + .004);
  for (const dx of [-.3, .3]) pezzo(new THREE.BoxGeometry(.012, .6 * M, .015), maniglia, xC + dx * M * .15, 1.8 * M, zBase + .31 * M + .008);
  // la cucina a muro è un ostacolo fisso: i mobili spostati non ci entrano dentro
  STANZA_CASA.ostacoli = [new THREE.Box3(new THREE.Vector3(xA - .02, 0, -D / 2), new THREE.Vector3(W / 2, H, zBase + .32 * M))];
  // isola con sgabelli e le due lampade appese sopra: si spostano insieme
  const zI = -.15 * M;
  const isola = mobile(2.5 * M, zI);
  pz(new RoundedBoxGeometry(2.2 * M, .88 * M, .9 * M, 2, .01), legno, 0, .44 * M, 0, isola);
  pz(new RoundedBoxGeometry(2.4 * M, .05 * M, 1.0 * M, 1, .005), pietra, 0, .905 * M, 0, isola);
  for (const dx of [-.55, .55]) {
    const sg = new THREE.Group(); sg.position.set(dx * M, 0, .75 * M); isola.add(sg);
    const sed = ombre(new THREE.Mesh(new THREE.CylinderGeometry(.19 * M, .19 * M, .05 * M, 24), legno)); sed.position.y = .68 * M; sg.add(sed);
    const gamba = ombre(new THREE.Mesh(new THREE.CylinderGeometry(.025 * M, .025 * M, .66 * M, 8), maniglia)); gamba.position.y = .33 * M; sg.add(gamba);
    const piede = ombre(new THREE.Mesh(new THREE.CylinderGeometry(.18 * M, .2 * M, .02 * M, 24), maniglia)); piede.position.y = .01; sg.add(piede);
  }
  // tappeto del soggiorno (piatto: ci si può passare sopra con gli altri mobili)
  const tappetoMat = new THREE.MeshStandardMaterial({ color: 0xd8d0c2, roughness: 1 });
  fisso(tappetoMat, 'curly_teddy_natural', .6);
  const tappeto = new THREE.Mesh(uvScala(new THREE.PlaneGeometry(2.8 * M, 2 * M), 2.8 * M, 2 * M), tappetoMat);
  tappeto.rotation.x = -Math.PI / 2; tappeto.position.y = .006; tappeto.receiveShadow = true;
  mobile(-2.3 * M, -.9 * M, 0, g, STANZA_CASA, true).add(tappeto);
  // luce di casa la sera: lampade sopra l'isola e una luce calda in soggiorno
  const paralume = new THREE.MeshStandardMaterial({ color: 0xf5e6c8, emissive: 0xffc070, emissiveIntensity: 0, roughness: .8 });
  const lampada = new THREE.PointLight(0xffc27a, 0, 6, 1.6); lampada.position.set(-.6, H * .8, 0); g.add(lampada);

  /* --- stanze da aggiungere: si mettono dove si vuole attorno alla casa (dietro, ai lati, una accanto all'altra), su una griglia di 1,4 m --- */
  // la casa è 6 x 4 celle; davanti niente stanze, lì c'è la terrazza. Muri, porte e finestre si ricalcolano a ogni cambio.
  const G = 1.4 * M, CELLA_MQ = 1.96, FRONTE = 2, MAX_STANZE = 6;
  const TIPI = {
    camera: { w: 3, d: 3 }, cameretta: { w: 2, d: 3 }, bagno: { w: 2, d: 2 },
    studio: { w: 2, d: 3 }, lavanderia: { w: 2, d: 2 }, armadi: { w: 2, d: 2 },
  };
  const CASA = { casa: true, c: -3, r: -2, w: 6, d: 4 };
  const stanze = [], uscenti = [];
  let prossimo = 1;
  const blocchi = () => [CASA, ...stanze];
  const misure = (tipo, rot) => { const t = TIPI[tipo]; return rot % 2 ? [t.d, t.w] : [t.w, t.d]; };
  const sovrappone = (a, b) => a.c < b.c + b.w && b.c < a.c + a.w && a.r < b.r + b.d && b.r < a.r + a.d;
  // lunghezza del lato in comune fra due blocchi, in celle
  const comune = (a, b) => {
    const ox = Math.min(a.c + a.w, b.c + b.w) - Math.max(a.c, b.c), oz = Math.min(a.r + a.d, b.r + b.d) - Math.max(a.r, b.r);
    if ((a.r + a.d === b.r || b.r + b.d === a.r) && ox > 0) return ox;
    if ((a.c + a.w === b.c || b.c + b.w === a.c) && oz > 0) return oz;
    return 0;
  };
  // una stanza sta bene se non entra in altre, non va davanti alla casa e tocca almeno un'altra parte della casa
  function valido(st, c, r, w, d) {
    const p = { c, r, w, d };
    if (r + d > FRONTE || c < -15 || c + w > 15 || r < -11) return false;
    const altri = blocchi().filter(b => b !== st);
    return !altri.some(b => sovrappone(p, b)) && altri.some(b => comune(p, b) >= 1);
  }
  // tutte le parti della casa collegate fra loro (dalla casa si arriva a ogni stanza passando per lati in comune)
  function raggiunte(bs) {
    const visti = new Set([bs[0]]), coda = [bs[0]];
    while (coda.length) { const a = coda.pop(); for (const b of bs) if (!visti.has(b) && comune(a, b) >= 1) { visti.add(b); coda.push(b); } }
    return visti;
  }
  const collegate = bs => raggiunte(bs).size === bs.length;
  // primo posto libero: quello che tiene la casa più raccolta (cresce prima in profondità che di lato)
  function posto(st, w, d) {
    const altri = blocchi().filter(b => b !== st), unite = [...raggiunte(altri)];
    const bb = { x0: Math.min(...altri.map(b => b.c)), x1: Math.max(...altri.map(b => b.c + b.w)), z0: Math.min(...altri.map(b => b.r)), z1: Math.max(...altri.map(b => b.r + b.d)) };
    let meglio = null;
    for (let r = -11; r + d <= FRONTE; r++) for (let c = -15; c + w <= 15; c++) {
      if (!valido(st, c, r, w, d) || !unite.some(b => comune({ c, r, w, d }, b) >= 1)) continue;
      const larg = Math.max(bb.x1, c + w) - Math.min(bb.x0, c), prof = Math.max(bb.z1, r + d) - Math.min(bb.z0, r);
      const voto = larg * 1.3 + prof + Math.abs(c + w / 2) * .01 - comune({ c, r, w, d }, CASA) * .05;
      if (!meglio || voto < meglio.voto) meglio = { c, r, voto };
    }
    return meglio;
  }

  // finestre della casa, in metri lungo il lato: fondo (x), sinistra e destra (z)
  const FINESTRE_CASA = { n: [[-3.7, -.7, .01, 2.35, 3], [1.9, 3.3, 1.15, 2.2, 2]], o: [[-1.4, 1.4, .85, 2.25, 2]], e: [[.2, 2.2, .01, 2.35, 2]] };
  // dove nella casa non si apre una porta: cucina sul fondo, colonna frigo a destra, quadro a sinistra
  const VIETATO_CASA = { n: [[.45, 4.3]], e: [[-2.9, -1.6]], o: [[-1.75, -.65]] };
  const ALTE = new Set(['bagno', 'lavanderia', 'armadi']); // finestrelle alte
  const muri = new THREE.Group(); g.add(muri);
  function portaIn(a0, a1, vietato) {
    // centro della porta (metri lungo il lato) il più vicino possibile al centro del tratto in comune
    const mid = (a0 + a1) / 2;
    let meglio = null;
    for (let x = a0 + .55; x <= a1 - .55 + 1e-6; x += .05) {
      if (vietato.some(([v0, v1]) => x + .45 > v0 && x - .45 < v1)) continue;
      if (meglio === null || Math.abs(x - mid) < Math.abs(meglio - mid)) meglio = x;
    }
    return meglio;
  }
  function murolato(b, i, s, tutti) {
    const lungoX = s === 'n' || s === 's';
    const a0 = lungoX ? b.c : b.r, a1 = a0 + (lungoX ? b.w : b.d);
    const tocchi = [];
    tutti.forEach((n, j) => {
      if (j === i) return;
      const ok = s === 'n' ? n.r + n.d === b.r : s === 's' ? n.r === b.r + b.d : s === 'o' ? n.c + n.w === b.c : n.c === b.c + b.w;
      if (!ok) return;
      const n0 = lungoX ? n.c : n.r, n1 = n0 + (lungoX ? n.w : n.d);
      const x0 = Math.max(a0, n0), x1 = Math.min(a1, n1);
      if (x1 > x0) tocchi.push({ x0, x1, j });
    });
    tocchi.sort((p, q) => p.x0 - q.x0);
    const pezzi = []; let t = a0;
    for (const p of tocchi) { if (p.x0 > t) pezzi.push({ x0: t, x1: p.x0, j: -1 }); pezzi.push(p); t = p.x1; }
    if (t < a1) pezzi.push({ x0: t, x1: a1, j: -1 });
    const sg = s === 'n' || s === 'e' ? 1 : -1;
    const linea = s === 'n' ? b.r * G + T / 2 : s === 's' ? (b.r + b.d) * G - T / 2 : s === 'o' ? b.c * G + T / 2 : (b.c + b.w) * G - T / 2;
    const rot = { n: 0, s: Math.PI, o: Math.PI / 2, e: -Math.PI / 2 }[s];
    for (const p of pezzi) {
      const interno = p.j >= 0;
      if (interno && p.j < i) continue; // quel tratto di muro lo disegna l'altra parte della casa
      if (!interno && s === 's') continue; // davanti la casa è tagliata per vedere dentro
      const m0 = p.x0 * G, m1 = p.x1 * G, mid = (m0 + m1) / 2, L = m1 - m0;
      const fori = [];
      const foro = (q0, q1, v0, v1, ante) => { const u0 = sg * (q0 - mid), u1 = sg * (q1 - mid); fori.push([Math.min(u0, u1), Math.max(u0, u1), v0, v1, ante]); };
      if (interno) {
        const c = portaIn(m0 / M, m1 / M, b.casa ? VIETATO_CASA[s] || [] : []);
        if (c !== null) foro((c - .45) * M, (c + .45) * M, .01, 2.15 * M, 0);
      } else if (b.casa) {
        for (const [q0, q1, v0, v1, ante] of FINESTRE_CASA[s] || []) if (q0 * M >= m0 + .05 && q1 * M <= m1 - .05) foro(q0 * M, q1 * M, v0 * M, v1 * M, ante);
      } else if (L / M >= 2.2) {
        const alta = ALTE.has(b.tipo), larg = alta ? Math.min(1, L / M - 1.2) : Math.min(1.8, L / M - 1.2);
        foro(mid - larg / 2 * M, mid + larg / 2 * M, (alta ? 1.4 : .9) * M, 2.15 * M, larg > 1.1 ? 2 : 1);
      }
      const pos = lungoX ? new THREE.Vector3(mid, 0, linea) : new THREE.Vector3(linea, 0, mid);
      const gr = parete(L, fori, pos, rot, muri, interno);
      if (!b.casa) gr.userData.stanza = b;
      // testa del muro tagliato sul davanti (si vede la sezione)
      const col = s === 'o' ? b.c : b.c + b.w - 1, row = b.r + b.d;
      if (!lungoX && p.x1 === row && !tutti.some(n => n.c <= col && col < n.c + n.w && n.r <= row && row < n.r + n.d)) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(T, H, .012), sezMat); cap.position.set(linea, H / 2, m1 + .006); muri.add(cap);
      }
    }
  }
  const siepi = [], ingombroCasa = { x0: -W / 2, x1: W / 2, z0: -D / 2, z1: D / 2 };
  function lotto() {
    const bs = blocchi();
    const x0 = Math.min(...bs.map(b => b.c)) * G, x1 = Math.max(...bs.map(b => b.c + b.w)) * G;
    const z0 = Math.min(...bs.map(b => b.r)) * G, z1 = Math.max(...bs.map(b => b.r + b.d)) * G;
    Object.assign(ingombroCasa, { x0, x1, z0, z1 });
    const lx0 = x0 - 2.3 * M, lx1 = x1 + 2.3 * M, lz0 = Math.min(z0 - 1.6 * M, LZ0);
    lastra.scale.set(lx1 - lx0, 1, LZ1 - lz0); lastra.position.set((lx0 + lx1) / 2, -.11, (lz0 + LZ1) / 2);
    for (const t of [pratoMat.map, pratoMat.normalMap, pratoMat.roughnessMap]) if (t) t.repeat.set((lx1 - lx0) * ripeti(2.5), (LZ1 - lz0) * ripeti(2.5));
    siepi.forEach((o, k) => { o.position.x = lx0 + (k + .5) * (lx1 - lx0) / siepi.length; o.position.z = lz0 + .7 * M; });
  }
  function ricostruisci() {
    for (const o of [...muri.children]) { o.traverse(m => m.geometry?.dispose()); muri.remove(o); }
    const tutti = blocchi();
    tutti.forEach((b, i) => { for (const s of ['n', 's', 'o', 'e']) murolato(b, i, s, tutti); });
    lotto();
  }

  /* --- arredi delle stanze, nel sistema della stanza: fondo verso -z, davanti verso +z (misure in metri x M) --- */
  const lenz = new THREE.MeshStandardMaterial({ color: 0xf3f1ec, roughness: .9 });
  const coperte = { camera: new THREE.MeshStandardMaterial({ color: 0x9aa6a0, roughness: .95 }), cameretta: new THREE.MeshStandardMaterial({ color: 0xc98f5a, roughness: .95 }) };
  const bianco2 = new THREE.MeshPhysicalMaterial({ color: 0xf4f4f2, roughness: .3, clearcoat: .5 });
  const oblo = new THREE.MeshPhysicalMaterial({ color: 0x1a2229, roughness: .05, clearcoat: 1, metalness: .2 });
  const sedia = (padre, x, z, ry) => modelli.then(md => { if (md.dining_chair_02) metti(md.dining_chair_02.clone(), x, z, ry, 0, 1, .85, padre); });
  const ARREDI = {
    camera(gr, hw, hd, sp) {
      const letto = mobile(0, -hd + T + 1.05 * M, 0, gr, sp);
      pz(new RoundedBoxGeometry(1.7 * M, .3 * M, 2.05 * M, 2, .02), legno, 0, .15 * M, 0, letto);
      pz(new RoundedBoxGeometry(1.62 * M, .22 * M, 1.98 * M, 3, .04), lenz, 0, .41 * M, 0, letto);
      pz(new RoundedBoxGeometry(1.66 * M, .08 * M, 1.35 * M, 3, .03), coperte.camera, 0, .54 * M, .32 * M, letto);
      for (const dx of [-.4, .4]) pz(new RoundedBoxGeometry(.6 * M, .14 * M, .35 * M, 3, .05), lenz, dx * M, .58 * M, -.78 * M, letto);
      pz(new RoundedBoxGeometry(1.8 * M, 1.0 * M, .08 * M, 2, .02), legno, 0, .55 * M, -1.0 * M, letto);
      for (const dx of [-1.2, 1.2]) pz(new RoundedBoxGeometry(.45 * M, .5 * M, .4 * M, 2, .015), laccato, dx * M, .25 * M, -.8 * M, letto);
      const arm = mobile(-hw + T + .33 * M, .4 * M, 0, gr, sp);
      pz(new RoundedBoxGeometry(.62 * M, 2.2 * M, 1.6 * M, 2, .01), laccato, 0, 1.1 * M, 0, arm);
      pz(new THREE.BoxGeometry(.012, 2.1 * M, .004), maniglia, .31 * M + .002, 1.1 * M, 0, arm);
    },
    cameretta(gr, hw, hd, sp) {
      const letto = mobile(-hw + T + .52 * M, -hd + T + 1.05 * M, 0, gr, sp);
      pz(new RoundedBoxGeometry(.95 * M, .3 * M, 2.05 * M, 2, .02), legno, 0, .15 * M, 0, letto);
      pz(new RoundedBoxGeometry(.88 * M, .2 * M, 1.98 * M, 3, .04), lenz, 0, .4 * M, 0, letto);
      pz(new RoundedBoxGeometry(.92 * M, .07 * M, 1.3 * M, 3, .03), coperte.cameretta, 0, .52 * M, .34 * M, letto);
      pz(new RoundedBoxGeometry(.6 * M, .13 * M, .34 * M, 3, .05), lenz, 0, .56 * M, -.78 * M, letto);
      pz(new RoundedBoxGeometry(.95 * M, .7 * M, .06 * M, 2, .02), legno, 0, .45 * M, -1.0 * M, letto);
      scrivania(gr, hw - T - .32 * M, .75 * M, -Math.PI / 2, sp);
    },
    studio(gr, hw, hd, sp) {
      scrivania(gr, 0, -hd + T + .32 * M, 0, sp);
      const lib = mobile(-hw + T + .2 * M, .9 * M, Math.PI / 2, gr, sp), polt = mobile(.35 * M, 1.15 * M, -2.5, gr, sp), vaso = mobile(hw - T - .3 * M, -hd + T + .3 * M, 0, gr, sp);
      modelli.then(md => {
        if (md.steel_frame_shelves_01) metti(md.steel_frame_shelves_01.clone(), 0, 0, 0, 0, 1, 1.9, lib);
        if (md.mid_century_lounge_chair) metti(md.mid_century_lounge_chair.clone(), 0, 0, 0, 0, 1, 0, polt);
        if (md.potted_plant_04) metti(md.potted_plant_04.clone(), 0, 0, 0, 0, 1.3, 0, vaso);
      });
    },
    bagno(gr, hw, hd) {
      const cer = new THREE.MeshPhysicalMaterial({ color: 0xfbfbf9, roughness: .15, clearcoat: .8 });
      pz(new RoundedBoxGeometry(1.0 * M, .06 * M, 1.0 * M, 2, .01), cer, -hw + T + .5 * M, .03 * M, -hd + T + .5 * M, gr);
      const v1 = pz(new THREE.BoxGeometry(.01, 2.0 * M, 1.0 * M), vetroMat, -hw + T + 1.01 * M, 1.0 * M, -hd + T + .5 * M, gr);
      const v2 = pz(new THREE.BoxGeometry(.5 * M, 2.0 * M, .01), vetroMat, -hw + T + .25 * M, 1.0 * M, -hd + T + 1.01 * M, gr);
      for (const v of [v1, v2]) { v.renderOrder = 2; v.castShadow = false; }
      pz(new RoundedBoxGeometry(.8 * M, .14 * M, .45 * M, 2, .02), cer, .45 * M, .85 * M, -hd + T + .23 * M, gr);
      pz(new THREE.BoxGeometry(.7 * M, .8 * M, .01), new THREE.MeshPhysicalMaterial({ color: 0xcfd8dc, metalness: 1, roughness: .04 }), .45 * M, 1.5 * M, -hd + T + .006, gr);
      pz(new RoundedBoxGeometry(.55 * M, .4 * M, .38 * M, 3, .06), cer, hw - T - .3 * M, .2 * M, .35 * M, gr);
    },
    lavanderia(gr, hw, hd) {
      const z = -hd + T + .32 * M;
      for (const x of [-.75, -.12]) {
        pz(new RoundedBoxGeometry(.6 * M, .85 * M, .6 * M, 2, .01), bianco2, x * M, .425 * M, z, gr);
        const o = pz(new THREE.CylinderGeometry(.2 * M, .2 * M, .02 * M, 32), oblo, x * M, .48 * M, z + .3 * M + .005, gr); o.rotation.x = Math.PI / 2;
        const anello = pz(new THREE.TorusGeometry(.21 * M, .02 * M, 8, 32), acciaio, x * M, .48 * M, z + .3 * M + .01, gr);
        anello.castShadow = false;
      }
      pz(new RoundedBoxGeometry(.6 * M, .86 * M, .6 * M, 2, .008), laccato, .55 * M, .43 * M, z, gr);
      pz(new RoundedBoxGeometry(.64 * M, .04 * M, .64 * M, 1, .004), pietra, .55 * M, .88 * M, z, gr);
      pz(new RoundedBoxGeometry(.4 * M, .02 * M, .35 * M, 1, .004), acciaio, .55 * M, .905 * M, z, gr);
      pz(new THREE.BoxGeometry(1.35 * M, .03 * M, .3 * M), legno, -.43 * M, 1.6 * M, -hd + T + .15 * M, gr);
    },
    armadi(gr, hw, hd, sp) {
      const fondo = -hd + T + .3 * M, largo = 2 * hw - 2 * T;
      pz(new RoundedBoxGeometry(largo, 2.2 * M, .6 * M, 2, .01), laccato, 0, 1.1 * M, fondo, gr);
      for (let k = 1; k < 4; k++) pz(new THREE.BoxGeometry(.004, 2.1 * M, .004), maniglia, -largo / 2 + k * largo / 4, 1.1 * M, fondo + .3 * M + .002, gr);
      const lung = 2 * hd - T - .6 * M - .9 * M;
      pz(new RoundedBoxGeometry(.6 * M, 2.2 * M, lung, 2, .01), laccato, -hw + T + .3 * M, 1.1 * M, fondo + .3 * M + lung / 2, gr);
      const panca = mobile(.25 * M, .45 * M, 0, gr, sp);
      pz(new RoundedBoxGeometry(.9 * M, .4 * M, .42 * M, 2, .02), legno, 0, .2 * M, 0, panca);
      pz(new RoundedBoxGeometry(.86 * M, .06 * M, .4 * M, 3, .02), coperte.camera, 0, .43 * M, 0, panca);
    },
  };
  function scrivania(gr, x, z, ry, sp) {
    const scr = mobile(x, z, ry, gr, sp);
    pz(new RoundedBoxGeometry(1.2 * M, .04 * M, .6 * M, 1, .005), legno, 0, .74 * M, 0, scr);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pz(new THREE.BoxGeometry(.04 * M, .72 * M, .04 * M), maniglia, sx * .56 * M, .36 * M, sz * .26 * M, scr);
    sedia(scr, 0, .5 * M, Math.PI);
  }
  function costruisciStanza(st) {
    const [w0, d0] = misure(st.tipo, 0), hw = w0 * G / 2, hd = d0 * G / 2;
    const gr = new THREE.Group(); gr.userData.stanza = st; g.add(gr); st.gr = gr;
    const b2 = ombre(new THREE.Mesh(new THREE.BoxGeometry(w0 * G, .16, d0 * G), base.material)); b2.position.y = -.08; gr.add(b2);
    const p2 = new THREE.Mesh(uvScala(new THREE.PlaneGeometry(w0 * G, d0 * G), w0 * G, d0 * G), pavMat);
    p2.rotation.x = -Math.PI / 2; p2.position.y = .002; p2.receiveShadow = true; gr.add(p2);
    ARREDI[st.tipo](gr, hw, hd, { x0: -hw + T, x1: hw - T, z0: -hd + T, z1: hd, room: st });
    st.x = st.xV = (st.c + st.w / 2) * G; st.z = st.zV = (st.r + st.d / 2) * G; st.giri = 0;
    gr.position.set(st.x, 0, st.z); gr.scale.setScalar(.001);
  }
  function aggiungiStanza(tipo) {
    if (stanze.length >= MAX_STANZE || !TIPI[tipo]) return null;
    const st = { id: prossimo++, tipo, rot: 0, k: 0, su: 0 };
    [st.w, st.d] = misure(tipo, 0);
    const p = posto(st, st.w, st.d); if (!p) return null;
    st.c = p.c; st.r = p.r;
    costruisciStanza(st); stanze.push(st); ricostruisci();
    return st;
  }
  function togliStanza(st, subito = false) {
    const i = stanze.indexOf(st); if (i < 0) return;
    stanze.splice(i, 1);
    for (let k = mobili.length - 1; k >= 0; k--) if (mobili[k].stanza.room === st) mobili.splice(k, 1);
    if (subito) g.remove(st.gr); else uscenti.push(st);
    // le stanze rimaste staccate dalla casa si riattaccano a un posto libero
    for (let giri = 0; giri < MAX_STANZE && !collegate(blocchi()); giri++) {
      const unite = raggiunte(blocchi()), staccata = stanze.find(x => !unite.has(x));
      if (!staccata) break;
      const p = posto(staccata, staccata.w, staccata.d);
      if (!p) { togliStanza(staccata, subito); return; }
      Object.assign(staccata, { c: p.c, r: p.r }); staccata.xV = (p.c + staccata.w / 2) * G; staccata.zV = (p.r + staccata.d / 2) * G;
    }
    ricostruisci();
  }
  function spostaStanza(st, c, r, rot = st.rot) {
    const [w, d] = misure(st.tipo, rot);
    if (!valido(st, c, r, w, d)) return false;
    // non si stacca dalla casa una stanza a cui altre sono appoggiate
    if (!collegate([CASA, ...stanze.map(x => (x === st ? { c, r, w, d } : x))])) return false;
    if (rot !== st.rot) st.giri += 1;
    Object.assign(st, { c, r, rot, w, d });
    st.xV = (c + w / 2) * G; st.zV = (r + d / 2) * G;
    ricostruisci(); return true;
  }
  const superficie = () => 47 + stanze.reduce((t, st) => t + Math.round(st.w * st.d * CELLA_MQ), 0);

  /* --- arredi e verde veri (Poly Haven, CC0), in metri: scala M --- */
  // k: fattore sulla misura in metri del file; alt: altezza vera in metri (per i file che non sono in metri)
  const metti = (o, x, z, ry = 0, y = 0, k = 1, alt = 0, padre = g) => {
    if (alt) { o.scale.setScalar(1); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); const b = new THREE.Box3().setFromObject(o); k = alt / Math.max(b.max.y - b.min.y, 1e-6); y -= b.min.y * k * M; }
    o.scale.setScalar(M * k); o.position.set(x, y, z); o.rotation.y = ry;
    o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
    padre.add(o); return o;
  };
  const tessuti = [];
  // gruppi spostabili del soggiorno e del pranzo: i modelli arrivano dopo e ci entrano dentro
  const divano = mobile(-2.3 * M, -1.75 * M), tavolino = mobile(-2.3 * M, -.75 * M), poltrona = mobile(-3.35 * M, -.45 * M, 2.2);
  const comodino = mobile(-3.55 * M, -1.85 * M), pianta = mobile(-.9 * M, -2.1 * M), libreria = mobile(-W / 2 + T + .2 * M, .55 * M, Math.PI / 2);
  const pranzo = mobile(2.5 * M, 1.65 * M);
  const NOMI = ['sofa_02', 'throw_pillows_01', 'modern_coffee_table_01', 'mid_century_lounge_chair', 'potted_plant_04', 'hanging_picture_frame_01', 'modern_ceiling_lamp_01',
    'dining_table', 'dining_chair_02', 'steel_frame_shelves_01', 'outdoor_table_chair_set_01', 'shrub_04', 'side_table_01'];
  const modelli = Promise.all(NOMI.map(modello3d)).then(lista => Object.fromEntries(NOMI.map((n, i) => [n, lista[i]])));
  modelli.then(md => {
    const clona = n => md[n] && md[n].clone();
    // soggiorno: divano con le spalle alla vetrata, tavolino, poltrona, pianta, libreria e quadro sul muro di sinistra
    if (md.sofa_02) {
      metti(md.sofa_02, 0, 0, 0, 0, 1, 0, divano);
      md.sofa_02.traverse(m => { if (m.isMesh && /seat|base/i.test(m.name)) { m.material = m.material.clone(); m.material.map = null; m.material.needsUpdate = true; tessuti.push(m.material); } });
    }
    if (md.throw_pillows_01) metti(md.throw_pillows_01, 0, -.1 * M, 0, .43 * M, 1, 0, divano);
    if (md.modern_coffee_table_01) metti(md.modern_coffee_table_01, 0, 0, 0, 0, 1, 0, tavolino);
    if (md.mid_century_lounge_chair) metti(md.mid_century_lounge_chair, 0, 0, 0, 0, 1, 0, poltrona);
    if (md.side_table_01) metti(md.side_table_01, 0, 0, 0, 0, 1, 0, comodino);
    if (md.potted_plant_04) metti(md.potted_plant_04, 0, 0, 0, 0, 1.6, 0, pianta);
    if (md.steel_frame_shelves_01) metti(md.steel_frame_shelves_01, 0, 0, 0, 0, 1, 1.9, libreria);
    if (md.hanging_picture_frame_01) metti(md.hanging_picture_frame_01, -W / 2 + T + .01, -1.2 * M, Math.PI / 2, 1.3 * M, 1.4);
    // pranzo: tavolo con quattro sedie verso la vetrata di destra
    if (md.dining_table) {
      const b0 = new THREE.Box3().setFromObject(md.dining_table), kT = .76 / (b0.max.y - b0.min.y), lx = (b0.max.x - b0.min.x) / 2 * kT * M;
      metti(md.dining_table, 0, 0, 0, 0, 1, .76, pranzo);
      if (md.dining_chair_02) for (const [dx, dz, ry] of [[-.55, -1, 0], [.55, -1, 0], [-.55, 1, Math.PI], [.55, 1, Math.PI]]) {
        metti(clona('dining_chair_02'), dx * lx * 1.1, dz * .62 * M, ry, 0, 1, .85, pranzo);
      }
    }
    if (md.modern_ceiling_lamp_01) for (const dx of [-.5, .5]) {
      metti(clona('modern_ceiling_lamp_01'), dx * M, 0, 0, H - .75 * M, .85, 0, isola);
      pz(new THREE.SphereGeometry(.05 * M, 12, 8), paralume, dx * M, H - .66 * M, 0, isola);
    }
    // fuori: tavolo da giardino sulla terrazza, piante in vaso, siepe sul fondo
    if (md.outdoor_table_chair_set_01) metti(md.outdoor_table_chair_set_01, 2.4 * M, D / 2 + deckD / 2, .3);
    for (const [x, z] of [[-3.8 * M, D / 2 + deckD * .7], [-1.6 * M, D / 2 + deckD * .7], [.3 * M, D / 2 + deckD * .7]]) {
      if (md.potted_plant_04) metti(clona('potted_plant_04'), x, z, x, 0, 1.5);
    }
    // il verde non proietta ombre: sono le maglie più pesanti, così il totem Android non rallenta
    const verde = o => { o.traverse(m => { if (m.isMesh) m.castShadow = false; }); return o; };
    if (md.shrub_04) for (let k = 0; k < 5; k++) siepi.push(verde(metti(clona('shrub_04'), (-5.2 + k * 2.6) * M, LZ0 + .7 * M, k * 1.3, 0, 2.6 + (k % 3) * .3)));
    lotto();
    api.divano(stato.divano);
  });

  /* --- il dito sui mobili: si prende un mobile, si trascina sul pavimento, un tocco breve lo gira di 90° --- */
  const raggioPiano = new THREE.Plane(), pP = new THREE.Vector3(), nP = new THREE.Vector3(), punto = new THREE.Vector3();
  const mInv = new THREE.Matrix4(), mTmp = new THREE.Matrix4(), bTmp = new THREE.Box3();
  // punto del pavimento sotto il dito, nel sistema del padre del mobile
  function suPavimento(ray, padre) {
    padre.updateMatrixWorld(true);
    nP.set(0, 1, 0).transformDirection(padre.matrixWorld); pP.setFromMatrixPosition(padre.matrixWorld);
    raggioPiano.setFromNormalAndCoplanarPoint(nP, pP);
    if (!ray.ray.intersectPlane(raggioPiano, punto)) return null;
    return padre.worldToLocal(punto);
  }
  // ingombro di un mobile nel sistema del padre, misurato con la posizione e la rotazione indicate
  function ingombro(mb, x = mb.xV, z = mb.zV, ry = mb.ryV) {
    const o = mb.o, salva = [o.position.x, o.position.y, o.position.z, o.rotation.y];
    o.position.set(x, 0, z); o.rotation.y = ry; o.updateMatrixWorld(true);
    mInv.copy(o.parent.matrixWorld).invert();
    const b = new THREE.Box3();
    o.traverse(m => {
      if (!m.isMesh || !m.geometry) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      bTmp.copy(m.geometry.boundingBox).applyMatrix4(mTmp.multiplyMatrices(mInv, m.matrixWorld)); b.union(bTmp);
    });
    o.position.set(salva[0], salva[1], salva[2]); o.rotation.y = salva[3]; o.updateMatrixWorld(true);
    return b;
  }
  const margine = .03 * M;
  // un ingombro va bene se sta nella stanza e non entra in altri mobili o nella cucina a muro
  function libero(b, presa) {
    const l = presa.lim;
    if (b.min.x < l.x0 - margine || b.max.x > l.x1 + margine || b.min.z < l.z0 - margine || b.max.z > l.z1 + margine) return false;
    if (presa.mb.piatto) return true;
    return !presa.altri.some(o => o.min.x < b.max.x - margine && o.max.x > b.min.x + margine && o.min.z < b.max.z - margine && o.max.z > b.min.z + margine);
  }
  let presa = null, presaSt = null;
  const visibile = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };

  g0.rotation.set(.22, -.5, 0); g0.position.set(0, -.55, -.35);
  let ora = 11, oraVerso = 11, pianta3d = 0, piantaVerso = 0;
  const stato = { divano: '#7d8088' };
  const caldo = new THREE.Color(0xff9a52), chiaro = new THREE.Color(0xfff6ea);
  const v = new THREE.Vector3(), centro = new THREE.Vector3();
  const api = {
    gruppo: g0,
    ora(h) { oraVerso = h; },
    oraAttuale: () => ora,
    pavimento(n) { if (!PAVIMENTI[n]) return; veste(pavMat, 'pav', n, n === 'marmo' ? .2 : .6); },
    pareti(hex) { pitMat.color.set(hex); },
    infissi(hex) { infMat.color.set(hex); },
    facciata(n) { if (!FACCIATE[n]) return; veste(facMat, 'fac', n, .85); },
    divano(hex) { stato.divano = hex; for (const m of tessuti) m.color.set(hex); },
    tetto(n) { if (!TETTI[n]) return; veste(tetMat, 'tet', n, .75); tetMat.metalness = n === 'lamiera' ? .6 : 0; },
    // aggiunge o toglie una stanza; senza argomenti dice solo la superficie
    // stanze: se ne aggiungono quante si vuole (fino a 6), ognuna al primo posto libero; poi si trascinano dove si vuole
    aggiungi(tipo) { const st = aggiungiStanza(tipo); if (st) api.vista('pianta'); return !!st; },
    togli(id) { const st = stanze.find(x => x.id === id); if (st) togliStanza(st); },
    stanze: () => stanze.map(st => ({ id: st.id, tipo: st.tipo })),
    superficie,
    // dall'alto la pianta resta dritta: il palco smette di dondolare (vedi Scena._frame)
    vista(n) { piantaVerso = n === 'pianta' ? 1 : 0; api.dritto = !!piantaVerso; },
    vistaAttuale: () => (piantaVerso ? 'pianta' : 'prospettiva'),
    dritto: false,
    riordina() { for (const mb of mobili) { mb.xV = mb.x0; mb.zV = mb.z0; mb.ryV = mb.ry0; } },
    afferra(ray) {
      const colpi = ray.intersectObject(g, true);
      for (const c of colpi) {
        if (!visibile(c.object) || c.object.material === vetroMat) continue;
        // il primo oggetto sotto il dito decide: un mobile si sposta, una stanza aggiunta si sposta, il resto gira la casa
        let o = c.object; while (o && o !== g && !o.userData.mobile && !o.userData.stanza) o = o.parent;
        const sta = o && o.userData.stanza;
        if (sta) {
          if (sta.k < .98) return false;
          const p = suPavimento(ray, g); if (!p) return false;
          presaSt = { st: sta, dx: sta.c * G - p.x, dz: sta.r * G - p.z }; sta.su = 1;
          return true;
        }
        const mb = o && o.userData.mobile;
        if (!mb) return false;
        if (mb.stanza.room && mb.stanza.room.k < .98) return false;
        const p = suPavimento(ray, mb.o.parent);
        if (!p) return false;
        const altri = mobili.filter(x => x !== mb && x.o.parent === mb.o.parent && !x.piatto && visibile(x.o)).map(x => ingombro(x));
        if (mb.o.parent === g) altri.push(...STANZA_CASA.ostacoli);
        // ciò che già tocca all'inizio non lo blocca (così un mobile messo stretto si può sempre liberare)
        const b0 = ingombro(mb), st = mb.stanza;
        const lim = { x0: Math.min(st.x0, b0.min.x), x1: Math.max(st.x1, b0.max.x), z0: Math.min(st.z0, b0.min.z), z1: Math.max(st.z1, b0.max.z) };
        presa = { mb, dx: mb.xV - p.x, dz: mb.zV - p.z, altri: altri.filter(o => !(o.min.x < b0.max.x - margine && o.max.x > b0.min.x + margine && o.min.z < b0.max.z - margine && o.max.z > b0.min.z + margine)), lim };
        mb.su = 1;
        return true;
      }
      return false;
    },
    muovi(ray) {
      if (presaSt) {
        // la stanza segue il dito a scatti di 1,4 m e si ferma solo dove sta bene (attaccata alla casa, senza sovrapporsi)
        const { st } = presaSt, p = suPavimento(ray, g); if (!p) return;
        const c = Math.round((p.x + presaSt.dx) / G), r = Math.round((p.z + presaSt.dz) / G);
        if (c === st.c && r === st.r) return;
        if (!spostaStanza(st, c, r)) {
          // se il posto esatto non va, si avvicina il più possibile lungo una sola direzione
          if (c !== st.c) spostaStanza(st, c, st.r);
          if (r !== st.r) spostaStanza(st, st.c, r);
        }
        return;
      }
      if (!presa) return;
      const { mb } = presa, p = suPavimento(ray, mb.o.parent);
      if (!p) return;
      const x = p.x + presa.dx, z = p.z + presa.dz;
      // se la posizione nuova urta qualcosa, il mobile scivola lungo l'ostacolo (prima in x, poi in z)
      for (const [tx, tz] of [[x, z], [x, mb.zV], [mb.xV, z]]) {
        if (libero(ingombro(mb, tx, tz), presa)) { mb.xV = tx; mb.zV = tz; return; }
      }
    },
    lascia(tocco) {
      if (presaSt) {
        const { st } = presaSt; st.su = 0; presaSt = null;
        // tocco breve: la stanza si gira di 90°, spostandosi di poco se serve per restare attaccata
        if (tocco) {
          const rot = (st.rot + 1) % 4;
          for (const [dc, dr] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) if (spostaStanza(st, st.c + dc, st.r + dr, rot)) break;
        }
        return;
      }
      if (!presa) return;
      const { mb } = presa;
      if (tocco) {
        const ry = mb.ryV + Math.PI / 2;
        if (libero(ingombro(mb, mb.xV, mb.zV, ry), presa)) mb.ryV = ry;
      }
      mb.su = 0; presa = null;
    },
    reimposta() {
      for (const st of [...stanze]) togliStanza(st, true);
      for (const st of uscenti.splice(0)) g.remove(st.gr);
      ricostruisci(); oraVerso = 11; api.vista('prospettiva'); api.riordina();
      api.pavimento('rovere'); api.pareti('#f1ede6'); api.infissi('#1c1f22'); api.facciata('intonaco'); api.divano('#7d8088'); api.tetto('coppi');
    },
    aggiorna(dt) {
      ora = lerp(ora, oraVerso, 1 - Math.exp(-dt * 3));
      pianta3d = lerp(pianta3d, piantaVerso, 1 - Math.exp(-dt * 4));
      // stanze: compaiono crescendo, scivolano nel posto nuovo, girano; quelle tolte rimpiccioliscono e spariscono
      const kk = 1 - Math.exp(-dt * 5), kp = 1 - Math.exp(-dt * 14);
      for (const st of stanze) {
        st.k = lerp(st.k, 1, kk);
        const gr = st.gr;
        gr.position.x = lerp(gr.position.x, st.xV, kp); gr.position.z = lerp(gr.position.z, st.zV, kp);
        gr.position.y = lerp(gr.position.y, st.su * .1 * M, kp);
        gr.rotation.y = lerp(gr.rotation.y, -st.giri * Math.PI / 2, 1 - Math.exp(-dt * 9));
        gr.scale.setScalar(Math.max(easeOut(Math.min(st.k, 1)), .001));
      }
      for (let i = uscenti.length - 1; i >= 0; i--) {
        const st = uscenti[i]; st.k = lerp(st.k, 0, 1 - Math.exp(-dt * 7));
        st.gr.scale.setScalar(Math.max(st.k, .001));
        if (st.k < .02) { g.remove(st.gr); uscenti.splice(i, 1); }
      }
      // il plastico resta centrato e si rimpicciolisce quanto serve perché la casa intera stia nel riquadro
      const ic = ingombroCasa, Wm = (ic.x1 - ic.x0) / M, Dm = (ic.z1 - ic.z0) / M;
      const sc = 1 / (1 + .075 * Math.max(Wm - 8.4, 0) + .085 * Math.max(Dm - 5.6, 0)) * (1 + pianta3d * .12);
      g0.scale.setScalar(lerp(g0.scale.x, sc, kk));
      g.position.x = lerp(g.position.x, -(ic.x0 + ic.x1) / 2, kk); g.position.z = lerp(g.position.z, -(ic.z0 + ic.z1) / 2, kk);
      // vista dall'alto: la casa si inclina verso chi guarda e il tetto sparisce, come una pianta
      g0.rotation.x = .22 + pianta3d * 1.0; g0.rotation.y = -.5 + pianta3d * .5;
      g0.position.y = -.55 + pianta3d * .15;
      const tetto = pianta3d < .2;
      tettoGr.visible = tetto; for (const m of timpani) m.visible = tetto;
      // i mobili raggiungono la posizione scelta; quello preso dal dito si alza un poco
      const km = 1 - Math.exp(-dt * 16), kr = 1 - Math.exp(-dt * 9), ks = 1 - Math.exp(-dt * 12);
      for (const mb of mobili) {
        const o = mb.o;
        o.position.x = lerp(o.position.x, mb.xV, km); o.position.z = lerp(o.position.z, mb.zV, km);
        o.rotation.y = lerp(o.rotation.y, mb.ryV, kr);
        o.position.y = lerp(o.position.y, mb.su * .06 * M, ks);
      }
      const a = ((ora - 6) / 14) * Math.PI; // 6:00 alba, 20:00 tramonto
      const sopra = Math.max(Math.sin(a), 0);
      // il sole gira dietro la casa: entra dalle vetrate del fondo e dei lati
      g.updateMatrixWorld();
      v.set(Math.cos(a) * -6, .6 + sopra * 5, -4);
      g.localToWorld(v); centro.set((ingombroCasa.x0 + ingombroCasa.x1) / 2, 0, (ingombroCasa.z0 + ingombroCasa.z1) / 2); g.localToWorld(centro);
      sole.position.copy(v); sole.target.position.copy(centro);
      sole.intensity = .15 + sopra * 3.4;
      sole.color.copy(caldo).lerp(chiaro, Math.min(sopra * 1.6, 1));
      const sera = clamp((ora - 17.5) / 2.5, 0, 1) + clamp((7.5 - ora) / 1.5, 0, 1);
      paralume.emissiveIntensity = sera * 2.2;
      lampada.intensity = sera * 3;
    },
  };
  api.reimposta();
  return api;
}

/* ---------- 7. RISTORAZIONE: tavolo apparecchiato, i piatti ordinati compaiono sul tavolo ---------- */
// Tavolo, sedie e cibo veri (Poly Haven, CC0), misure in metri: 1 m = R unità. Piatti e calici costruiti qui.
const PIATTI = {
  croissant: { file: 'croissant', x: -.28, z: .3, k: 1.3 },
  pane: { file: 'hamburger_buns', x: .02, z: -.05, k: 1.2 },
  carote: { file: 'carrot_cake', x: .3, z: .25, k: 1 },
  fragole: { file: 'strawberry_chocolate_cake', x: -.3, z: -.22, k: 1 },
  vino: { file: 'wine_bottles_01', x: .32, z: -.3, k: 1, una: true },
  te: { file: 'tea_set_01', x: .05, z: .38, k: 1.1 },
  tagliere: { file: 'wooden_cutting_board', x: -.02, z: .02, k: .9, sopra: ['food_apple_01', 'lemon'] },
};
function ristorazione() {
  const g = new THREE.Group(), R = 2.2;
  const tavola = new THREE.Group(); tavola.scale.setScalar(R); g.add(tavola);
  let altoPiano = .75; // altezza del piano in metri, misurata sul modello
  const ceramica = new THREE.MeshPhysicalMaterial({ color: 0xfbfaf7, roughness: .18, clearcoat: .8 });
  const prof = [[0, 0], [.09, 0], [.1, .008], [.12, .012], [.135, .02], [.137, .024], [.12, .018], [.1, .012], [0, .012]].map(([x, y]) => new THREE.Vector2(x, y));
  const piattoGeo = new THREE.LatheGeometry(prof, 48);
  const sottopiatti = new THREE.Group(); tavola.add(sottopiatti);
  for (const [x, z] of [[-.42, 0], [.42, 0]]) { const m = new THREE.Mesh(piattoGeo, ceramica); m.position.set(x, 0, z); m.scale.setScalar(1.15); sottopiatti.add(m); }
  const caricati = {};
  modello3d('round_wooden_table_01').then(m => {
    if (!m) return;
    const b = new THREE.Box3().setFromObject(m); altoPiano = b.max.y - b.min.y;
    m.position.y = -b.min.y; tavola.add(m);
    sottopiatti.position.y = altoPiano + .002;
    for (const c of Object.values(caricati)) c.position.y = altoPiano;
  });
  for (const [x, ry] of [[-.85, Math.PI / 2], [.85, -Math.PI / 2]]) modello3d('painted_wooden_chair_01').then(m => {
    if (!m) return;
    const b = new THREE.Box3().setFromObject(m), k = .95 / (b.max.y - b.min.y);
    m.scale.setScalar(k); m.position.set(x, -b.min.y * k, 0); m.rotation.y = ry; tavola.add(m);
  });
  // ogni piatto: un supporto che compare con un piccolo salto quando entra nell'ordine
  const voci = {};
  for (const [id, d] of Object.entries(PIATTI)) {
    const su = new THREE.Group(); su.position.set(d.x, altoPiano, d.z); su.visible = false; tavola.add(su);
    caricati[id] = su;
    Promise.all([d.file, ...(d.sopra || [])].map(modello3d)).then(([m, ...extra]) => {
      if (!m) return;
      // del vino se ne tiene una bottiglia sola (il file ne ha quattro)
      if (d.una) { const meshes = []; m.traverse(o => { if (o.isMesh) meshes.push(o); }); meshes.slice(1).forEach(o => { o.visible = false; }); const b0 = new THREE.Box3().setFromObject(meshes[0]); const c0 = b0.getCenter(new THREE.Vector3()); m.position.set(-c0.x * d.k, 0, -c0.z * d.k); }
      const b = new THREE.Box3(); m.traverse(o => { if (o.isMesh && o.visible) b.expandByObject(o); });
      m.scale.setScalar(d.k); m.position.y = -b.min.y * d.k; su.add(m);
      const alto = (b.max.y - b.min.y) * d.k;
      extra.forEach((e, i) => { if (!e) return; const be = new THREE.Box3().setFromObject(e); e.position.set((i - .5) * .12, alto - be.min.y, 0); su.add(e); });
    });
    voci[id] = { su, k: 0, verso: 0 };
  }
  tavola.position.y = -1.45;
  g.rotation.set(.32, -.4, 0);
  // scheda Pizza: al posto del tavolo una pizza su una pala, inclinata per vedere bene gli ingredienti
  const pz = creaPizza3d({ pbr });
  const PZ = 1.3; pz.gruppo.position.set(-.1, -.1, .1); pz.gruppo.rotation.set(.42, .55, 0);
  pz.gruppo.visible = false; pz.gruppo.scale.setScalar(.001); g.add(pz.gruppo);
  const modo = { pizza: 0, verso: 0 };
  const api = {
    gruppo: g, pizza: pz,
    // id dei piatti nell'ordine (anche ripetuti: sul tavolo se ne vede uno per tipo)
    mostra(ids) { const set = new Set(ids); for (const [id, v] of Object.entries(voci)) v.verso = set.has(id) ? 1 : 0; },
    reimposta() { api.mostra([]); pz.reimposta(); modo.verso = 0; },
    scheda(nome) { modo.verso = nome === 'pizza' ? 1 : 0; },
    // luce dall'alto con le ombre vere: serve solo alla pizza (gli ingredienti fanno ombra sull'impasto)
    luceSole: () => modo.pizza,
    afferra: ray => modo.verso === 1 && pz.afferra(ray),
    muovi: ray => pz.muovi(ray),
    lascia: () => pz.lascia(),
    aggiorna(dt) {
      modo.pizza = lerp(modo.pizza, modo.verso, 1 - Math.exp(-dt * 5));
      const kp = easeOut(modo.pizza), kt = easeOut(1 - modo.pizza);
      pz.gruppo.visible = modo.pizza > .01; pz.gruppo.scale.setScalar(Math.max(kp * PZ, .001));
      tavola.visible = modo.pizza < .99; tavola.scale.setScalar(Math.max(kt * R, .001));
      if (pz.gruppo.visible) pz.aggiorna(dt);
      for (const v of Object.values(voci)) {
        v.k = lerp(v.k, v.verso, 1 - Math.exp(-dt * 7));
        v.su.visible = v.k > .02;
        const salto = v.verso ? Math.sin(Math.min(v.k, 1) * Math.PI) * .12 : 0;
        v.su.scale.setScalar(Math.max(v.k, .001)); v.su.position.y = altoPiano + salto;
      }
    },
  };
  return api;
}

// ingrandimento del 3D nel formato orizzontale (il riquadro è alto 1080 invece di 1920)
const ZOOM_ORIZ = 1.6;

/* ---------- ombra a contatto: la sagoma vista da sotto, sfocata, stesa sotto l'oggetto ---------- */
// (tecnica dell'esempio three.js «contact shadows»). Non vede il livello 1: aloni e luci finte non fanno ombra.
const sfocatura = () => new THREE.ShaderMaterial({
  uniforms: { tDiffuse: { value: null }, d: { value: new THREE.Vector2() } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 d; varying vec2 vUv;
    void main() {
      vec4 s = texture2D(tDiffuse, vUv) * .1633;
      s += (texture2D(tDiffuse, vUv - d) + texture2D(tDiffuse, vUv + d)) * .1531;
      s += (texture2D(tDiffuse, vUv - 2. * d) + texture2D(tDiffuse, vUv + 2. * d)) * .12245;
      s += (texture2D(tDiffuse, vUv - 3. * d) + texture2D(tDiffuse, vUv + 3. * d)) * .0918;
      s += (texture2D(tDiffuse, vUv - 4. * d) + texture2D(tDiffuse, vUv + 4. * d)) * .051;
      gl_FragColor = s;
    }`,
  depthTest: false, depthWrite: false,
});
class OmbraContatto {
  constructor(lato = 7, alto = 3.2, ris = 512) {
    const opz = { generateMipmaps: false };
    this.rt = new THREE.WebGLRenderTarget(ris, ris, opz); this.rtB = new THREE.WebGLRenderTarget(ris, ris, opz);
    this.ris = ris;
    this.gruppo = new THREE.Group();
    const geo = new THREE.PlaneGeometry(lato, lato).rotateX(Math.PI / 2);
    this.piano = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: this.rt.texture, transparent: true, depthWrite: false, opacity: 0 }));
    this.piano.scale.y = -1; this.piano.renderOrder = 1; this.piano.layers.set(1);
    this.lastra = new THREE.Mesh(geo); this.lastra.visible = false;
    this.cam = new THREE.OrthographicCamera(-lato / 2, lato / 2, lato / 2, -lato / 2, 0, alto); this.cam.rotation.x = Math.PI / 2;
    this.gruppo.add(this.piano, this.lastra, this.cam);
    this.prof = new THREE.MeshDepthMaterial();
    this.prof.userData.buio = { value: 1.6 };
    this.prof.onBeforeCompile = sh => {
      sh.uniforms.buio = this.prof.userData.buio;
      sh.fragmentShader = 'uniform float buio;\n' + sh.fragmentShader.replace(
        'gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );',
        'gl_FragColor = vec4( vec3( 0.0 ), ( 1.0 - fragCoordZ ) * buio );');
    };
    this.prof.depthTest = false; this.prof.depthWrite = false;
    this.mh = sfocatura(); this.mv = sfocatura();
    this._c = new THREE.Color();
  }
  _sfoca(r, quanto) {
    this.lastra.visible = true;
    this.lastra.material = this.mh; this.mh.uniforms.tDiffuse.value = this.rt.texture; this.mh.uniforms.d.value.set(quanto / this.ris, 0);
    r.setRenderTarget(this.rtB); r.render(this.lastra, this.cam);
    this.lastra.material = this.mv; this.mv.uniforms.tDiffuse.value = this.rtB.texture; this.mv.uniforms.d.value.set(0, quanto / this.ris);
    r.setRenderTarget(this.rt); r.render(this.lastra, this.cam);
    this.lastra.visible = false;
  }
  disegna(r, scena) {
    const a = r.getClearAlpha(); r.getClearColor(this._c);
    const ombre = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    r.setClearColor(0x000000, 0);
    scena.overrideMaterial = this.prof;
    r.setRenderTarget(this.rt); r.clear(); r.render(scena, this.cam);
    scena.overrideMaterial = null;
    this._sfoca(r, 2.4); this._sfoca(r, 1);
    r.setRenderTarget(null); r.setClearColor(this._c, a); r.shadowMap.autoUpdate = ombre;
  }
}

/* ---------- il palco ---------- */
// misura di ogni oggetto sul palco (stesso ingombro a schermo)
const AMBIENTE = { vernici: .45, automotive: .5, industria: 1.6 };
const ZOOM_MIN = .7, ZOOM_MAX = 4;
const SCALA = { farmaceutico: .64, automotive: .5, industria: .64, vernici: .6, architettura: .4, ristorazione: .6 };
export class Scena {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
    // luce da studio fotografico vera (HDRI Poly Haven, CC0): arriva dopo, intanto vale la stanza generata
    this.luceStudio = 1;
    new RGBELoader().load(risorsa('assets/hdr/studio.hdr'), hdr => {
      this.scene.environment = pm.fromEquirectangular(hdr).texture; hdr.dispose();
      this.scene.environmentRotation.set(0, -.6, 0);
      this.luceStudio = 1.25;
    }, undefined, () => {});
    this.camera = new THREE.PerspectiveCamera(30, 9 / 16, .1, 60);
    this.camera.position.set(0, .55, 10.5); this.camera.lookAt(0, 0, 0);
    this.camera.layers.enable(1);

    const chiave = new THREE.DirectionalLight(0xffffff, 1.6); chiave.position.set(3, 5, 4);
    const contro = new THREE.DirectionalLight(0x7fffd8, 1.1); contro.position.set(-4, 2, -3);
    this.scene.add(chiave, contro);
    this.sole = new THREE.DirectionalLight(0xfff6ea, 0); this.sole.castShadow = false;
    this.sole.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sole.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: .5, far: 18 });
    this.sole.shadow.bias = -.0008; this.sole.shadow.normalBias = .02;
    this.scene.add(this.sole, this.sole.target);
    this.luci = { chiave, contro };

    // ombra morbida finta sotto gli oggetti
    const ombra = tela(256, 256, (ctx, w) => { const gr = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, w, w); });
    this.ombra = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({ map: ombra, transparent: true, depthWrite: false }));
    this.ombra.rotation.x = -Math.PI / 2; this.ombra.position.y = -1.45; this.ombra.layers.set(1); this.scene.add(this.ombra);
    this.contatto = new OmbraContatto(); this.scene.add(this.contatto.gruppo);
    this._box = new THREE.Box3(); this._suolo = -1.45; this._conta = 0;

    this.modelli = {
      farmaceutico: farmaceutico(), automotive: automotive(),
      industria: industria(), vernici: vernici(), architettura: architettura(this.sole), ristorazione: ristorazione(),
    };
    this.supporti = {};
    for (const [id, m] of Object.entries(this.modelli)) {
      const supporto = new THREE.Group(); // transizioni
      const perno = new THREE.Group(); // rotazione col dito
      perno.add(m.gruppo); supporto.add(perno);
      supporto.visible = false; supporto.scale.setScalar(.001);
      this.scene.add(supporto);
      this.supporti[id] = { supporto, perno, k: 0, verso: 0 };
    }
    this.attivo = null;
    this.giro = { y: 0, x: 0, vy: 0, vx: 0, trascino: false, auto: .22, modo: 'giro', dondolo: 0 };
    this.focus = { y: .36, z: 1, yV: .36, zV: 1 };
    // zoom e spostamento del visitatore (due dita o rotella), sopra all'inquadratura decisa dal programma
    this.vista = { z: 1, zV: 1, x: 0, y: 0, xV: 0, yV: 0 };
    this.qualita = 1; this.ambiente = 1; this._scala = 1;
    this.t = 0; this.ultimo = performance.now();
    this.fps = 60; this._campioni = [];
    this.alFps = null;
    this.ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  dimensiona(w, h, scala) {
    this.W = w; this.H = h; this._scala = scala;
    // pixel veri dello schermo (anche sui telefoni a densità 3), con un po' di margine per bordi puliti
    this.renderer.setPixelRatio(Math.min((window.devicePixelRatio || 1) * scala * 1.25, 2) * this.qualita);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this._viewOffset();
  }
  impostaQualita(q) { this.qualita = q; if (this.W) this.dimensiona(this.W, this.H, this._scala); }

  _viewOffset() {
    const { W, H } = this; if (!W) return;
    // porta l'oggetto all'altezza voluta senza cambiare prospettiva
    const v = this.vista;
    // in orizzontale l'oggetto sta al centro della sua metà e non si rimpicciolisce quando si aprono le altre schede
    const z = this.focus.z, o = this.oriz;
    this.camera.setViewOffset(W, H, -v.x * W, o ? -v.y * H : H / 2 - this.focus.y * H - v.y * H, W, H);
    this.camera.zoom = z * v.z * (o ? ZOOM_ORIZ * (1 + .6 * clamp((1 - z) / .4, 0, 1)) : 1);
    this.camera.updateProjectionMatrix();
  }
  fuoco(y, zoom = 1, subito = false) { this.focus.yV = y; this.focus.zV = zoom; if (subito) { this.focus.y = y; this.focus.z = zoom; this._viewOffset(); } }

  mostra(id) {
    if (this.attivo === id) return;
    if (this.attivo) this.supporti[this.attivo].verso = 0;
    this.attivo = id;
    this.vistaIniziale();
    const s = this.supporti[id]; s.verso = 1; s.supporto.visible = true;
    this.giro.y = this.giro.modo === 'oscilla' ? 0 : -.9; this.giro.vy = 0; this.giro.x = 0;
    const archi = id === 'architettura';
    this.sole.castShadow = archi || id === 'industria' || id === 'ristorazione';
    if (!archi) this.sole.intensity = 0;
  }
  modello(id) { return this.modelli[id]; }

  trascina(dx, dy) { this.giro.vy = dx * .0045; this.giro.vx = dy * .004; this.giro.y += this.giro.vy; this.giro.x = clamp(this.giro.x + this.giro.vx, -.5, .5); }
  presa(v) { this.giro.trascino = v; }
  // mobili spostabili (immobiliare): il dito prende un oggetto del modello invece di girarlo
  _raggio(x, y) {
    const r = this.renderer.domElement.getBoundingClientRect();
    this._ndc ||= new THREE.Vector2(); this._ray ||= new THREE.Raycaster();
    this._ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    this.camera.updateMatrixWorld(); this._ray.setFromCamera(this._ndc, this.camera);
    return this._ray;
  }
  afferra(x, y) { const m = this.attivo && this.modelli[this.attivo]; return !!(m?.afferra && m.afferra(this._raggio(x, y))); }
  muovi(x, y) { this.modelli[this.attivo]?.muovi?.(this._raggio(x, y)); }
  lascia(tocco) { this.modelli[this.attivo]?.lascia?.(tocco); }
  // il visitatore ha toccato un comando o il modello: l'oggetto si ferma dove si trova
  ferma() {
    const g = this.giro; if (g.modo === 'fermo') return;
    if (g.modo === 'oscilla') g.y += Math.sin(this.t * .35) * .55 * g.dondolo;
    g.dondolo = 0; g.modo = 'fermo';
  }
  // zoom: fattore moltiplicativo (pizzico o rotella); sposta: frazione dello schermo (lo spostamento di three è già in pixel dello schermo)
  zoom(f) { const v = this.vista; v.zV = clamp(v.zV * f, ZOOM_MIN, ZOOM_MAX); this._limitaVista(); }
  sposta(dx, dy) { const v = this.vista; v.xV += dx; v.yV += dy; this._limitaVista(); }
  vistaIniziale(subito = false) { Object.assign(this.vista, { zV: 1, xV: 0, yV: 0 }); if (subito) { Object.assign(this.vista, { z: 1, x: 0, y: 0 }); this._viewOffset(); } }
  _limitaVista() { const v = this.vista, m = .4 * Math.max(v.zV - 1, 0) + .08; v.xV = clamp(v.xV, -m, m); v.yV = clamp(v.yV, -m, m); }

  avvia() {
    const ciclo = () => { this._frame(); requestAnimationFrame(ciclo); };
    ciclo();
  }

  _frame() {
    const ora = performance.now();
    const dt = Math.min((ora - this.ultimo) / 1000, 1 / 20); this.ultimo = ora;
    this.t += dt;
    this._campioni.push(dt);
    if (this._campioni.length >= 90) {
      const media = this._campioni.reduce((a, b) => a + b, 0) / this._campioni.length;
      this.fps = 1 / media; this._campioni.length = 0;
      if (this.alFps) this.alFps(this.fps);
    }
    const f = this.focus, k = 1 - Math.exp(-dt * 3.2);
    if (Math.abs(f.y - f.yV) > 1e-4 || Math.abs(f.z - f.zV) > 1e-4) { f.y = lerp(f.y, f.yV, k); f.z = lerp(f.z, f.zV, k); this._viewOffset(); }
    const v = this.vista, kv = 1 - Math.exp(-dt * 10);
    if (Math.abs(v.z - v.zV) > 1e-4 || Math.abs(v.x - v.xV) > 1e-5 || Math.abs(v.y - v.yV) > 1e-5) { v.z = lerp(v.z, v.zV, kv); v.x = lerp(v.x, v.xV, kv); v.y = lerp(v.y, v.yV, kv); this._viewOffset(); }
    // rotazione: dito con inerzia, poi giro lento da solo
    const g = this.giro;
    if (!g.trascino) {
      g.vy *= Math.pow(.05, dt); g.vx *= Math.pow(.05, dt);
      if (g.modo === 'giro') g.y += g.vy + (this.ridotto ? 0 : g.auto * dt);
      else g.y += g.vy;
      g.x = lerp(g.x, 0, 1 - Math.exp(-dt * 1.2));
      // un modello che chiede di stare dritto (la pianta dall'alto) torna di fronte e si ferma
      if (this.attivo && this.modelli[this.attivo].dritto) {
        if (g.modo === 'oscilla') this.ferma();
        g.y = lerp(g.y, Math.round(g.y / (Math.PI * 2)) * Math.PI * 2, 1 - Math.exp(-dt * 3));
      }
    }
    for (const [id, s] of Object.entries(this.supporti)) {
      if (!s.supporto.visible) continue;
      s.k = lerp(s.k, s.verso, 1 - Math.exp(-dt * (s.verso ? 4 : 6)));
      const e = easeOut(s.k);
      s.supporto.scale.setScalar(Math.max(e * (SCALA[id] || 1), .001));
      s.supporto.position.y = (1 - e) * (s.verso ? -.6 : .6);
      s.supporto.rotation.y = (1 - e) * (s.verso ? -1.2 : 1.2);
      // in un settore l'oggetto ondeggia invece di girare: resta sempre leggibile di fronte
      g.dondolo = lerp(g.dondolo, g.modo === 'oscilla' && !g.trascino && !this.ridotto ? 1 : 0, 1 - Math.exp(-dt * .8));
      if (id === this.attivo) { s.perno.rotation.y = g.y + Math.sin(this.t * .35) * .55 * g.dondolo; s.perno.rotation.x = g.x; }
      this.modelli[id].aggiorna(dt, this.t);
      if (!s.verso && s.k < .01) { s.supporto.visible = false; s.k = 0; }
    }
    const archi = this.attivo === 'architettura';
    // l'edificio che sta sparendo non deve lasciare acceso il suo sole; le macchine hanno una luce radente fissa con le ombre
    if (this.attivo === 'industria') { this.sole.position.set(2.4, 4.6, 3.6); this.sole.target.position.set(0, 0, 0); this.sole.intensity = 1.3; this.sole.color.set(0xffffff); }
    else if (this.attivo === 'ristorazione') { this.sole.position.set(1.4, 5.2, 2.4); this.sole.target.position.set(0, -.3, 0); this.sole.intensity = .9 * this.modelli.ristorazione.luceSole(); this.sole.color.set(0xfff4e8); }
    else if (!archi) this.sole.intensity = 0;
    // ombra a contatto: segue la base dell'oggetto attivo (la casa ha già le sue ombre vere)
    const sp = this.attivo && this.supporti[this.attivo];
    if (sp && !archi && this._conta++ % 12 === 0) {
      this._box.setFromObject(sp.supporto);
      if (Number.isFinite(this._box.min.y)) this._suolo = this._box.min.y;
    }
    this.contatto.gruppo.position.y = lerp(this.contatto.gruppo.position.y, this._suolo - .005, 1 - Math.exp(-dt * 8));
    const pc = this.contatto.piano.material;
    pc.opacity = lerp(pc.opacity, archi || !sp ? 0 : .85 * easeOut(sp.k), 1 - Math.exp(-dt * 6));
    this.ombra.position.y = this.contatto.gruppo.position.y - .01;
    this.ombra.material.opacity = lerp(this.ombra.material.opacity, archi ? 0 : .45, 1 - Math.exp(-dt * 4));
    const amb = this.attivo === 'ristorazione' ? 1 - .35 * this.modelli.ristorazione.luceSole() : archi ? .3 + .7 * Math.max(Math.sin(((this.modelli.architettura.oraAttuale() - 6) / 14) * Math.PI), 0) : (AMBIENTE[this.attivo] ?? 1);
    this.ambiente = lerp(this.ambiente, amb, 1 - Math.exp(-dt * 4));
    this.scene.environmentIntensity = this.ambiente * this.luceStudio;
    const pizzaK = this.attivo === 'ristorazione' ? this.modelli.ristorazione.luceSole() : 0;
    this.luci.chiave.intensity = archi ? .35 : this.attivo === 'vernici' ? .7 : 1.6 - .9 * pizzaK;
    this.luci.contro.intensity = this.attivo === 'vernici' ? .5 : 1.1;
    if (pc.opacity > .01) this.contatto.disegna(this.renderer, this.scene);
    this.renderer.render(this.scene, this.camera);
  }
}
