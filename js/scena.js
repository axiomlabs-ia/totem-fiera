// Scena 3D del totem: un palco, sei oggetti (uno per settore), costruiti in codice.
// Materiali fotografici, arredi e luce da studio arrivano da assets/ (Poly Haven, CC0) dopo l'avvio:
// fino ad allora (o se mancano) restano le versioni disegnate in codice. Funziona senza rete.
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/addons/RoomEnvironment.js';
import { RoundedBoxGeometry } from '../vendor/addons/RoundedBoxGeometry.js';
import { GLTFLoader } from '../vendor/addons/GLTFLoader.js';
import { RGBELoader } from '../vendor/addons/RGBELoader.js';
import { risorsa } from './risorse.js';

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
// spazzolatura in una direzione (sui torniti segue la circonferenza)
const texSpazzolata = () => tela(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#7a7a7a'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) {
    const y = Math.random() * h, g = 90 + Math.random() * 90;
    ctx.strokeStyle = `rgba(${g},${g},${g},${.15 + Math.random() * .35})`;
    ctx.lineWidth = Math.random() * 1.4;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y + (Math.random() - .5) * 2); ctx.stroke();
  }
}, { ripeti: [1, 1] });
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

/* ---------- 1. FARMACEUTICO: armadietto per i ritiri, con la croce verde ---------- */
// 12 sportelli (3 x 4), numerati da 1 in alto a sinistra. apri(n) apre lo sportello n con dentro il sacchetto.
function numeroSportello(n) {
  return tela(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#1c232c'; ctx.font = '600 84px Jost, Helvetica, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(n), w / 2, h / 2 + 4);
  }, { srgb: true });
}
function farmaceutico() {
  const g = new THREE.Group();
  const W = 2.1, H = 2.7, D = .8, TESTA = .5, sp = .035;
  const corpo = new THREE.MeshPhysicalMaterial({ color: 0x252b33, metalness: .35, roughness: .5, roughnessMap: texGrana(), clearcoat: .3 });
  const interno = new THREE.MeshStandardMaterial({ color: 0x161b22, roughness: .85 });
  const lamiera = new THREE.MeshPhysicalMaterial({ color: 0xd3d8de, metalness: .75, roughness: .32, roughnessMap: texSpazzolata(), clearcoat: .4, clearcoatRoughness: .3 });
  const nero = new THREE.MeshPhysicalMaterial({ color: 0x0a0f16, roughness: .12, metalness: .2, clearcoat: 1 });
  const verde = new THREE.MeshStandardMaterial({ color: 0x00e5a0, emissive: 0x00e5a0, emissiveIntensity: 1.6 });
  const box = (w, h, d, mat, x, y, z, r = .012) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat); m.position.set(x, y, z); g.add(m); return m; };

  // cassa: schiena, fianchi, cielo, fondo, zoccolo
  box(W, H, sp, corpo, 0, 0, -D / 2 + sp / 2);
  box(sp, H, D, corpo, -W / 2 + sp / 2, 0, 0); box(sp, H, D, corpo, W / 2 - sp / 2, 0, 0);
  box(W, sp, D, corpo, 0, H / 2 - sp / 2, 0); box(W, sp, D, corpo, 0, -H / 2 + sp / 2, 0);
  box(W - .1, .12, D - .1, nero, 0, -H / 2 - .06, 0, .02);
  // testata: vetro scuro con la croce accesa
  const yTesta = H / 2 - TESTA / 2;
  box(W - .02, TESTA, .06, nero, 0, yTesta, D / 2 - .03, .02);
  const croce = new THREE.Group();
  croce.add(new THREE.Mesh(new RoundedBoxGeometry(.3, .1, .05, 2, .015), verde), new THREE.Mesh(new RoundedBoxGeometry(.1, .3, .05, 2, .015), verde));
  croce.position.set(0, yTesta, D / 2 + .01); g.add(croce);
  const alone = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .5), new THREE.MeshBasicMaterial({
    map: tela(128, 64, (ctx, w, h) => { const gr = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, h / 2); gr.addColorStop(0, 'rgba(0,229,160,.55)'); gr.addColorStop(1, 'rgba(0,229,160,0)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h); }),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  alone.position.set(0, yTesta, D / 2 + .005); g.add(soloVista(alone));

  // colonna di comando a destra: schermo, tastierino, lettore e vaschetta, come negli armadietti veri
  const CW = .56, cx0 = W / 2 + CW / 2 - sp / 2;
  box(CW, H, D, corpo, cx0, 0, 0, .02);
  box(CW - .06, TESTA, .06, nero, cx0, yTesta, D / 2 - .03, .02);
  box(CW - .1, .44, .03, nero, cx0, .62, D / 2 + .005, .02);
  const tSchermo = document.createElement('canvas'); tSchermo.width = 384; tSchermo.height = 320;
  const texSchermo = new THREE.CanvasTexture(tSchermo); texSchermo.colorSpace = THREE.SRGBColorSpace; texSchermo.anisotropy = 4;
  const schermo = new THREE.Mesh(new THREE.PlaneGeometry(CW - .16, (CW - .16) * 320 / 384), new THREE.MeshBasicMaterial({ map: texSchermo, toneMapped: false }));
  schermo.position.set(cx0, .62, D / 2 + .022); g.add(schermo);
  // tastierino 3 x 4 con i tasti che si abbassano quando si scrive il codice
  const tasti = {}, tastoGeo = new RoundedBoxGeometry(.1, .075, .03, 2, .012);
  const tastoMat = new THREE.MeshPhysicalMaterial({ color: 0xc9ced4, metalness: .8, roughness: .3, clearcoat: .5 });
  box(CW - .14, .4, .02, nero, cx0, .03, D / 2 + .005, .02);
  '123456789C0K'.split('').forEach((k, i) => {
    const t = new THREE.Mesh(tastoGeo, k === 'K' ? verde : tastoMat);
    t.position.set(cx0 + ((i % 3) - 1) * .125, .03 + .14 - Math.floor(i / 3) * .095, D / 2 + .025);
    g.add(t); tasti[k] = { m: t, z: t.position.z, p: 0 };
  });
  // lettore di codici a barre (vetro scuro con riga verde) e vaschetta
  box(CW - .2, .14, .04, nero, cx0, -.36, D / 2 + .01, .03);
  const riga = new THREE.Mesh(new THREE.PlaneGeometry(CW - .3, .008), new THREE.MeshBasicMaterial({ color: 0x00e5a0, toneMapped: false }));
  riga.position.set(cx0, -.36, D / 2 + .032); g.add(soloVista(riga));
  box(CW - .14, .1, .16, corpo, cx0, -.78, D / 2 + .06, .03);
  g.position.x = -CW / 2;

  // lo schermo ripete quello che succede sul totem: cifre scritte, verifica, sportello aperto
  let schermoStato = { codice: '', stato: 'attesa', n: 0 };
  function disegnaSchermo() {
    const ctx = tSchermo.getContext('2d'), w = tSchermo.width, h = tSchermo.height, { codice, stato, n } = schermoStato;
    const gr = ctx.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0d1f1b'); gr.addColorStop(1, '#06100e');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#00e5a0'; ctx.fillRect(w / 2 - 22, 26, 44, 14); ctx.fillRect(w / 2 - 7, 11, 14, 44);
    if (stato === 'aperto') {
      ctx.strokeStyle = '#00e5a0'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(w / 2 - 70, h / 2 + 40, 52, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w / 2 - 96, h / 2 + 42); ctx.lineTo(w / 2 - 78, h / 2 + 62); ctx.lineTo(w / 2 - 42, h / 2 + 18); ctx.stroke();
      ctx.fillStyle = '#e9fff7'; ctx.font = '600 120px Jost, Helvetica, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(n), w / 2 + 70, h / 2 + 46);
    } else {
      const bw = 46, gap = 10, x0 = (w - (6 * bw + 5 * gap)) / 2, y0 = h / 2 + 6;
      ctx.font = '500 40px "JetBrains Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let i = 0; i < 6; i++) {
        const x = x0 + i * (bw + gap);
        ctx.strokeStyle = stato === 'errore' ? '#ff7a6b' : i === codice.length ? '#00e5a0' : 'rgba(233,255,247,.35)';
        ctx.lineWidth = i === codice.length ? 4 : 2.5; ctx.strokeRect(x, y0, bw, 64);
        if (codice[i]) { ctx.fillStyle = '#e9fff7'; ctx.fillText(codice[i], x + bw / 2, y0 + 34); }
      }
      if (stato === 'verifico') for (let i = 0; i < 3; i++) { ctx.fillStyle = `rgba(0,229,160,${.35 + i * .3})`; ctx.beginPath(); ctx.arc(w / 2 - 30 + i * 30, y0 + 110, 8, 0, TAU); ctx.fill(); }
    }
    texSchermo.needsUpdate = true;
  }
  disegnaSchermo();
  const schermata = (codice, stato, n = 0) => {
    const prima = schermoStato.codice;
    if (codice.length > prima.length && tasti[codice.at(-1)]) tasti[codice.at(-1)].p = 1;
    if (stato === 'verifico' && schermoStato.stato !== 'verifico') tasti.K.p = 1;
    schermoStato = { codice, stato, n }; disegnaSchermo();
  };

  // griglia degli scomparti: divisori orizzontali e verticali
  const C = 3, R = 4, x0 = -W / 2 + sp, y0 = -H / 2 + sp, wC = (W - 2 * sp) / C, hR = (H - TESTA - 2 * sp) / R;
  for (let r = 1; r <= R; r++) box(W - 2 * sp, sp * .8, D - sp, interno, 0, y0 + r * hR, 0, .005);
  for (let c = 1; c < C; c++) box(sp * .8, H - TESTA - 2 * sp, D - sp, interno, x0 + c * wC, y0 + (H - TESTA - 2 * sp) / 2, 0, .005);

  // sportelli con cerniera a sinistra, maniglia, numero e luce
  const sportelli = [];
  const spento = new THREE.Color(0x3a434e), acceso = new THREE.Color(0x00e5a0);
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const n = r * C + c + 1;
    const cx = x0 + c * wC, cy = y0 + (R - 1 - r) * hR;
    const cerniera = new THREE.Group(); cerniera.position.set(cx + .012, cy + hR / 2, D / 2 + .012);
    const anta = new THREE.Group(); anta.position.x = (wC - .024) / 2; cerniera.add(anta);
    anta.add(new THREE.Mesh(new RoundedBoxGeometry(wC - .024, hR - .024, .03, 2, .01), lamiera));
    const maniglia = new THREE.Mesh(new RoundedBoxGeometry(.035, hR * .42, .04, 2, .015), corpo);
    maniglia.position.set((wC - .024) / 2 - .07, 0, .03); anta.add(maniglia);
    const num = new THREE.Mesh(new THREE.PlaneGeometry(.14, .14), new THREE.MeshBasicMaterial({ map: numeroSportello(n), transparent: true, toneMapped: false }));
    num.position.set(-(wC - .024) / 2 + .11, hR / 2 - .11, .0165); anta.add(num);
    const ledMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: spento.clone(), emissiveIntensity: 1 });
    const led = new THREE.Mesh(new THREE.CircleGeometry(.022, 16), ledMat);
    led.position.set(-(wC - .024) / 2 + .11, -hR / 2 + .1, .0165); anta.add(led);
    // luce dentro lo scomparto, accesa solo quando lo sportello è aperto
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xbff7e6, transparent: true, opacity: 0 });
    const lamp = new THREE.Mesh(new THREE.PlaneGeometry(wC * .8, .03), lampMat);
    lamp.rotation.x = Math.PI / 2; lamp.position.set(cx + wC / 2, cy + hR - .03, .1); g.add(lamp);
    g.add(cerniera);
    sportelli.push({ n, cerniera, ledMat, lampMat, a: 0, verso: 0, centro: new THREE.Vector3(cx + wC / 2, cy, 0) });
  }

  // sacchetto della farmacia (bianco con la croce), sta nello sportello aperto
  const sacchetto = new THREE.Group();
  const carta = new THREE.MeshStandardMaterial({ color: 0xf3f4f1, roughness: .9 });
  const sac = new THREE.Mesh(new RoundedBoxGeometry(.34, .32, .2, 2, .02), carta); sacchetto.add(sac);
  const piega = new THREE.Mesh(new RoundedBoxGeometry(.34, .05, .14, 2, .01), carta); piega.position.y = .18; sacchetto.add(piega);
  const cr = new THREE.MeshStandardMaterial({ color: 0x00b67f, emissive: 0x00b67f, emissiveIntensity: .25, roughness: .6 });
  const c1 = new THREE.Mesh(new THREE.BoxGeometry(.11, .035, .005), cr), c2 = new THREE.Mesh(new THREE.BoxGeometry(.035, .11, .005), cr);
  c1.position.z = c2.position.z = .102; sacchetto.add(c1, c2);
  sacchetto.visible = false; g.add(sacchetto);

  let mostrato = 0, demo = true, prossimaDemo = 2, fineDemo = 0, tempo = 0;
  const apri = n => {
    for (const s of sportelli) s.verso = s.n === n ? 1 : 0;
    mostrato = n;
    if (n) schermata('', 'aperto', n); else if (schermoStato.stato === 'aperto') schermata('', 'attesa');
  };
  return {
    gruppo: g,
    apri(n) { demo = false; apri(n); return n; },
    chiudi() { demo = false; apri(0); },
    // nella schermata di attesa gli sportelli si aprono da soli, uno alla volta
    reimposta() { demo = true; apri(0); schermata('', 'attesa'); prossimaDemo = tempo + 1.5; },
    fermo() { demo = false; apri(0); schermata('', 'attesa'); },
    // chiamato dal flusso di ritiro a ogni cifra: lo schermo dell'armadietto la ripete
    schermo(codice, stato) { if (stato !== 'aperto') schermata(codice, stato); },
    aggiorna(dt, t) {
      tempo = t;
      if (demo) {
        if (!mostrato && t > prossimaDemo) { apri(1 + Math.floor(Math.random() * 12)); fineDemo = t + 2.4; }
        else if (mostrato && t > fineDemo) { apri(0); prossimaDemo = t + 1.6; }
      }
      for (const k of Object.values(tasti)) { k.p = Math.max(0, k.p - dt * 5); k.m.position.z = k.z - Math.sin(k.p * Math.PI) * .012; }
      riga.material.opacity = 1; riga.scale.x = .75 + .25 * Math.sin(t * 3);
      const respiro = .5 + .5 * Math.sin(t * 2.2);
      verde.emissiveIntensity = 1.3 + .7 * respiro;
      alone.material.opacity = .55 + .45 * respiro;
      for (const s of sportelli) {
        s.a = lerp(s.a, s.verso, 1 - Math.exp(-dt * (s.verso ? 2.6 : 4)));
        s.cerniera.rotation.y = -easeInOut(clamp(s.a, 0, 1)) * 1.75;
        const on = s.verso ? (.6 + .4 * Math.sin(t * 6)) : 0;
        s.ledMat.emissive.copy(spento).lerp(acceso, s.verso ? 1 : s.a);
        s.ledMat.emissiveIntensity = 1 + on * 1.5;
        s.lampMat.opacity = s.a * .9;
      }
      const s = sportelli.find(x => x.n === mostrato) || sportelli.reduce((m, x) => (x.a > m.a ? x : m));
      sacchetto.visible = s.a > .02;
      if (sacchetto.visible) sacchetto.position.set(s.centro.x, s.centro.y + .17, -.05 + easeOut(clamp(s.a, 0, 1)) * .28);
    },
  };
}

const FINITURE_METALLO = {
  grezzo: { color: 0x5f6266, metalness: 1, roughness: .62, iridescence: 0, clearcoat: 0, anisotropy: 0 },
  inox: { color: 0xd4d7db, metalness: 1, roughness: .22, iridescence: 0, clearcoat: 0, anisotropy: .85 },
  zincato: { color: 0xb3bac2, metalness: 1, roughness: .38, iridescence: .55, clearcoat: 0, anisotropy: 0 },
  verniciato: { color: 0x0e4c92, metalness: 0, roughness: .42, iridescence: 0, clearcoat: 1, anisotropy: 0 },
};
function metallurgico() {
  const g = new THREE.Group();
  const prof = [[.36, -.12], [1.12, -.12], [1.14, -.1], [1.14, .1], [1.12, .12], [.66, .12], [.6, .2], [.5, .72], [.5, .86], [.48, .88], [.38, .88], [.36, .86]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  prof.push(prof[0].clone());
  const spazz = texSpazzolata();
  const corpo = new THREE.MeshPhysicalMaterial({ ...FINITURE_METALLO.inox, roughnessMap: spazz, bumpMap: spazz, bumpScale: .4, anisotropyRotation: Math.PI / 2 });
  g.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 128), corpo));
  // faccia della guarnizione
  const guarn = new THREE.Mesh(new THREE.RingGeometry(.37, .64, 96), new THREE.MeshStandardMaterial({ color: 0x1b1f24, roughness: .9, side: THREE.DoubleSide }));
  guarn.rotation.x = Math.PI / 2; guarn.position.y = -.125; g.add(guarn);
  const acciaio = new THREE.MeshPhysicalMaterial({ color: 0x9aa0a6, metalness: 1, roughness: .3, iridescence: .25 });
  const dado = new THREE.CylinderGeometry(.1, .1, .09, 6), stelo = new THREE.CylinderGeometry(.045, .045, .44, 18);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + TAU / 16, x = Math.cos(a) * .86, z = Math.sin(a) * .86;
    const d1 = new THREE.Mesh(dado, acciaio); d1.position.set(x, .165, z); d1.rotation.y = a;
    const d2 = new THREE.Mesh(dado, acciaio); d2.position.set(x, -.165, z); d2.rotation.y = a;
    const s = new THREE.Mesh(stelo, acciaio); s.position.set(x, 0, z);
    g.add(d1, d2, s);
  }
  g.rotation.x = .78; g.position.y = -.15;
  let scala = 1, scalaVerso = 1;
  return {
    gruppo: g,
    finitura(nome) {
      const f = FINITURE_METALLO[nome]; if (!f) return;
      corpo.color.set(f.color); corpo.metalness = f.metalness; corpo.roughness = f.roughness;
      corpo.iridescence = f.iridescence; corpo.clearcoat = f.clearcoat; corpo.anisotropy = f.anisotropy;
      corpo.bumpScale = nome === 'verniciato' ? .05 : nome === 'grezzo' ? 1.2 : .4;
      corpo.needsUpdate = true;
    },
    misura(s) { scalaVerso = s; },
    aggiorna(dt) { scala = lerp(scala, scalaVerso, 1 - Math.exp(-dt * 5)); g.scale.setScalar(scala); },
  };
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

/* ---------- 4. INDUSTRIA: riduttore a ingranaggi in esploso ---------- */
function formaIngranaggio(N, m, foro, alleggerimenti) {
  const rp = (m * N) / 2, ra = rp + m, rf = rp - 1.25 * m, s = TAU / N;
  const f = new THREE.Shape();
  for (let i = 0; i < N; i++) {
    const a = i * s;
    [[rf, a], [ra, a + .24 * s], [ra, a + .46 * s], [rf, a + .7 * s]].forEach(([r, ang], j) => {
      const x = Math.cos(ang) * r, y = Math.sin(ang) * r;
      if (i === 0 && j === 0) f.moveTo(x, y); else f.lineTo(x, y);
    });
  }
  f.closePath();
  const h = new THREE.Path(); h.absarc(0, 0, foro, 0, TAU, true); f.holes.push(h);
  if (alleggerimenti) for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU, p = new THREE.Path(); p.absarc(Math.cos(a) * rp * .58, Math.sin(a) * rp * .58, rp * .18, 0, TAU, true); f.holes.push(p);
  }
  return { forma: f, rp };
}
function industria() {
  const g = new THREE.Group();
  const acciaio = new THREE.MeshPhysicalMaterial({ color: 0xb9bec4, metalness: 1, roughness: .26, roughnessMap: texGrana() });
  const smeraldo = new THREE.MeshPhysicalMaterial({ color: 0x0fae84, metalness: .7, roughness: .3, clearcoat: .6 });
  const scuro = new THREE.MeshPhysicalMaterial({ color: 0x23272e, metalness: .85, roughness: .45 });
  const est = { depth: .24, bevelEnabled: true, bevelThickness: .02, bevelSize: .015, bevelSegments: 2, curveSegments: 24 };
  const A = formaIngranaggio(28, .07, .16, true), B = formaIngranaggio(14, .07, .12, false);
  const ga = new THREE.ExtrudeGeometry(A.forma, est); ga.translate(0, 0, -.12);
  const gb = new THREE.ExtrudeGeometry(B.forma, { ...est, depth: .3 }); gb.translate(0, 0, -.15);
  const xa = -.55, xb = xa + A.rp + B.rp, xm = (xa + xb) / 2;
  const pa = new THREE.Group(), pb = new THREE.Group();
  pa.position.x = xa; pb.position.x = xb;
  pa.add(new THREE.Mesh(ga, acciaio)); pb.add(new THREE.Mesh(gb, smeraldo));
  const sa = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, 1.5, 32), acciaio); sa.rotation.x = Math.PI / 2; pa.add(sa);
  const sb = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, 1.7, 32), acciaio); sb.rotation.x = Math.PI / 2; pb.add(sb);
  const cusc = new THREE.TorusGeometry(.22, .06, 16, 48);
  [[pa, .45], [pb, .5]].forEach(([p, z]) => { const c = new THREE.Mesh(cusc, scuro); c.position.z = z; p.add(c); const c2 = c.clone(); c2.position.z = -z; p.add(c2); });
  g.add(pa, pb);
  const fondo = new THREE.Mesh(new RoundedBoxGeometry(3.0, 2.3, .1, 3, .04), scuro);
  fondo.position.set(xm, 0, -.62); g.add(fondo);
  const vetro = new THREE.MeshPhysicalMaterial({ color: 0x9fe8d2, transparent: true, opacity: .08, roughness: .08, clearcoat: 1, depthWrite: false });
  const coperchio = new THREE.Mesh(new RoundedBoxGeometry(3.0, 2.3, .07, 3, .03), vetro);
  coperchio.position.set(xm, 0, .62); coperchio.renderOrder = 3; g.add(coperchio);
  const viti = new THREE.Group();
  const vite = new THREE.CylinderGeometry(.06, .06, .06, 6);
  for (const [x, y] of [[-1.35, -1.0], [1.35, -1.0], [-1.35, 1.0], [1.35, 1.0]]) { const v = new THREE.Mesh(vite, acciaio); v.rotation.x = Math.PI / 2; v.position.set(xm + x, y, .68); viti.add(v); }
  g.add(viti);
  g.position.x = -xm * .9;
  g.rotation.set(.28, -.62, 0);
  let esp = 0, espVerso = .35, vel = .5, ang = 0;
  return {
    gruppo: g,
    esploso(v) { espVerso = v; },
    velocita(v) { vel = v; },
    aggiorna(dt) {
      esp = lerp(esp, espVerso, 1 - Math.exp(-dt * 4));
      const e = easeOut(esp);
      pa.position.z = e * .55; pb.position.z = e * 1.15;
      coperchio.position.z = .62 + e * 1.3; viti.position.z = e * 1.3;
      fondo.position.z = -.62 - e * .35;
      ang += dt * (.15 + vel * 2.2);
      pa.rotation.z = ang; pb.rotation.z = -ang * 2 + Math.PI / 14;
    },
  };
}

/* ---------- 5. VERNICI: superficie che cambia colore, finitura e luce ---------- */
const FINITURE_VERNICE = {
  opaca: { roughness: .88, metalness: 0, clearcoat: 0, scaglie: false },
  satinata: { roughness: .48, metalness: 0, clearcoat: .25, scaglie: false },
  lucida: { roughness: .14, metalness: 0, clearcoat: 1, scaglie: false },
  metallizzata: { roughness: .34, metalness: .75, clearcoat: 1, scaglie: true },
};
function vernici() {
  const g = new THREE.Group();
  const scaglie = texScaglie();
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xc1121c, roughness: .14, clearcoat: 1, clearcoatRoughness: .04, side: THREE.DoubleSide, normalScale: new THREE.Vector2(.25, .25) });
  const telo = new THREE.PlaneGeometry(2.1, 2.7, 110, 140);
  const p = telo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    p.setZ(i, .22 * Math.sin(x * 2.1 + y * .6) * Math.cos(y * 1.25) + .08 * Math.sin(y * 4.1));
  }
  telo.computeVertexNormals();
  g.add(new THREE.Mesh(telo, mat));
  const sfera = new THREE.Mesh(new THREE.SphereGeometry(.46, 64, 48), mat);
  sfera.position.set(.72, -.95, .55); g.add(sfera);
  g.rotation.set(-.1, -.62, .05);
  // una luce che passa sulla superficie: fa leggere la finitura
  const luce = new THREE.PointLight(0xffffff, 1.4, 8, 1.4);
  g.add(luce);
  const colore = new THREE.Color(0xc1121c), coloreVerso = colore.clone();
  return {
    gruppo: g,
    colore(hex) { coloreVerso.set(hex); },
    finitura(nome) {
      const f = FINITURE_VERNICE[nome]; if (!f) return;
      mat.roughness = f.roughness; mat.metalness = f.metalness; mat.clearcoat = f.clearcoat;
      mat.normalMap = f.scaglie ? scaglie : null; mat.needsUpdate = true;
    },
    aggiorna(dt, t) {
      colore.lerp(coloreVerso, 1 - Math.exp(-dt * 4)); mat.color.copy(colore);
      luce.position.set(Math.cos(t * .6) * 2.2, Math.sin(t * .45) * 1.6, 1.6);
    },
  };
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
  const g = new THREE.Group();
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
  const lastraGeo = uvScala(new THREE.BoxGeometry(LW, .14, LZ1 - LZ0), LW, LZ1 - LZ0);
  const lastra = new THREE.Mesh(lastraGeo, [terraMat, terraMat, pratoMat, terraMat, terraMat, terraMat]);
  lastra.position.set(0, -.11, (LZ0 + LZ1) / 2); lastra.receiveShadow = true; g.add(lastra);
  fisso(pratoMat, 'leafy_grass', 2.5).then(() => pratoMat.color.set(0x8fb06a)); // la foto è un prato estivo un po' secco: lo si rinverdisce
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
  function parete(lung, fori, pos, rotY) {
    const s = new THREE.Shape(); s.moveTo(-lung / 2, 0); s.lineTo(lung / 2, 0); s.lineTo(lung / 2, H); s.lineTo(-lung / 2, H); s.closePath();
    for (const [u0, u1, v0, v1] of fori) { const h = new THREE.Path(); h.moveTo(u0, v0); h.lineTo(u0, v1); h.lineTo(u1, v1); h.lineTo(u1, v0); h.closePath(); s.holes.push(h); }
    const gr = new THREE.Group(); gr.position.copy(pos); gr.rotation.y = rotY; g.add(gr);
    const strato = (mat, z, d) => { const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); geo.translate(0, 0, z); gr.add(ombre(new THREE.Mesh(geo, mat))); return geo; };
    strato(facMat, -T / 2, T * .5); strato(pitMat, 0, T * .5);
    const f = .05 * M * 1.2;
    for (const [u0, u1, v0, v1, ante = 2] of fori) {
      const cx = (u0 + u1) / 2, cy = (v0 + v1) / 2, w = u1 - u0, h = v1 - v0;
      const barre = [[cx, v0 + f / 2, w, f], [cx, v1 - f / 2, w, f], [u0 + f / 2, cy, f, h], [u1 - f / 2, cy, f, h]];
      for (let k = 1; k < ante; k++) barre.push([u0 + (w * k) / ante, cy, f * .9, h]);
      for (const [x, y, ww, hh] of barre) { const b = ombre(new THREE.Mesh(new THREE.BoxGeometry(ww, hh, .045), infMat)); b.position.set(x, y, 0); gr.add(b); }
      const lastra = new THREE.Mesh(new THREE.PlaneGeometry(w, h), vetroMat); lastra.position.set(cx, cy, 0); lastra.renderOrder = 2; gr.add(lastra);
      // davanzale interno (non sotto le portefinestre)
      if (v0 > .05) { const dv = ombre(new THREE.Mesh(new THREE.BoxGeometry(w + .04, .015, T * .7), new THREE.MeshStandardMaterial({ color: 0xe9e6df, roughness: .6 }))); dv.position.set(cx, v0 - .008, T * .3); gr.add(dv); }
    }
    return gr;
  }
  // fondo: portafinestra scorrevole in soggiorno, finestra a nastro sopra la cucina
  parete(W, [[-3.7 * M, -.7 * M, .01, 2.35 * M, 3], [1.9 * M, 3.3 * M, 1.15 * M, 2.2 * M, 2]], new THREE.Vector3(0, 0, -D / 2 + T / 2), 0);
  parete(D, [[-1.4 * M, 1.4 * M, .85 * M, 2.25 * M, 2]], new THREE.Vector3(-W / 2 + T / 2, 0, 0), Math.PI / 2);
  parete(D, [[.2 * M, 2.2 * M, .01, 2.35 * M, 2]], new THREE.Vector3(W / 2 - T / 2, 0, 0), -Math.PI / 2);
  // testa dei muri tagliati sul davanti (si vede la sezione)
  for (const sx of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(T, H, .012), sezMat); c.position.set(sx * (W / 2 - T / 2), H / 2, D / 2 + .006); g.add(c); }
  // battiscopa
  const bianco = new THREE.MeshStandardMaterial({ color: 0xf2f1ee, roughness: .45 });
  for (const [w, x, z, ry] of [[W - 2 * T, 0, -D / 2 + T + .005, 0], [D - T, -W / 2 + T + .005, T / 2, Math.PI / 2], [D - T, W / 2 - T - .005, T / 2, Math.PI / 2]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, .04, .01), bianco); b.position.set(x, .02, z); b.rotation.y = ry; g.add(b);
  }
  // timpani sopra i muri laterali, tetto con spessore, gronda e canale
  for (const sx of [-1, 1]) {
    const s = new THREE.Shape(); s.moveTo(-D / 2, H); s.lineTo(D / 2, H); s.lineTo(0, H + COLMO); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false }); geo.translate(0, 0, -T / 2);
    const m = ombre(new THREE.Mesh(geo, facMat)); m.rotation.y = Math.PI / 2; m.position.x = sx * (W / 2 - T / 2); g.add(m);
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

  /* --- cucina in codice: basi, colonna frigo, pensili, cappa, isola con piano in pietra --- */
  const pezzo = (geo, mat, x, y, z) => { const m = ombre(new THREE.Mesh(geo, mat)); m.position.set(x, y, z); g.add(m); return m; };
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
  pezzo(new THREE.TorusGeometry(.1 * M, .012 * M, 8, 16, Math.PI), acciaio, 2.6 * M, .96 * M, zBase - .22 * M).rotation.y = 0;
  pezzo(new RoundedBoxGeometry(.75 * M, .008, .5 * M, 1, .003), new THREE.MeshPhysicalMaterial({ color: 0x050607, roughness: .05, clearcoat: 1 }), xA + .55 * M, .955 * M, zBase);
  pezzo(new RoundedBoxGeometry(.8 * M, .5 * M, .5 * M, 2, .01), acciaio, xA + .55 * M, 1.95 * M, zBase - .05 * M);
  pezzo(new THREE.BoxGeometry(.25 * M, .5 * M, .25 * M), acciaio, xA + .55 * M, 2.45 * M, zBase - .1 * M);
  // colonna frigo e forno a destra, fino quasi al soffitto
  const xC = xB + .65 * M;
  pezzo(new RoundedBoxGeometry(1.2 * M, 2.3 * M, .62 * M, 2, .008), laccato, xC, 1.15 * M, zBase);
  pezzo(new THREE.BoxGeometry(.004, 2.2 * M, .004), maniglia, xC, 1.15 * M, zBase + .31 * M + .002);
  pezzo(new RoundedBoxGeometry(.5 * M, .5 * M, .01, 1, .003), new THREE.MeshPhysicalMaterial({ color: 0x0b0d10, roughness: .05, clearcoat: 1 }), xC - .3 * M, 1.2 * M, zBase + .31 * M + .004);
  for (const dx of [-.3, .3]) pezzo(new THREE.BoxGeometry(.012, .6 * M, .015), maniglia, xC + dx * M * .15, 1.8 * M, zBase + .31 * M + .008);
  // isola con sgabelli
  const zI = -.15 * M;
  pezzo(new RoundedBoxGeometry(2.2 * M, .88 * M, .9 * M, 2, .01), legno, 2.5 * M, .44 * M, zI);
  pezzo(new RoundedBoxGeometry(2.4 * M, .05 * M, 1.0 * M, 1, .005), pietra, 2.5 * M, .905 * M, zI);
  for (const dx of [-.55, .55]) {
    const sg = new THREE.Group(); sg.position.set(2.5 * M + dx * M, 0, zI + .75 * M); g.add(sg);
    const sed = ombre(new THREE.Mesh(new THREE.CylinderGeometry(.19 * M, .19 * M, .05 * M, 24), legno)); sed.position.y = .68 * M; sg.add(sed);
    const gamba = ombre(new THREE.Mesh(new THREE.CylinderGeometry(.025 * M, .025 * M, .66 * M, 8), maniglia)); gamba.position.y = .33 * M; sg.add(gamba);
    const piede = ombre(new THREE.Mesh(new THREE.CylinderGeometry(.18 * M, .2 * M, .02 * M, 24), maniglia)); piede.position.y = .01; sg.add(piede);
  }
  // tappeto del soggiorno
  const tappetoMat = new THREE.MeshStandardMaterial({ color: 0xd8d0c2, roughness: 1 });
  fisso(tappetoMat, 'curly_teddy_natural', .6);
  const tappeto = new THREE.Mesh(uvScala(new THREE.PlaneGeometry(2.8 * M, 2 * M), 2.8 * M, 2 * M), tappetoMat);
  tappeto.rotation.x = -Math.PI / 2; tappeto.position.set(-2.3 * M, .006, -.9 * M); tappeto.receiveShadow = true; g.add(tappeto);
  // luce di casa la sera: lampade sopra l'isola e una luce calda in soggiorno
  const paralume = new THREE.MeshStandardMaterial({ color: 0xf5e6c8, emissive: 0xffc070, emissiveIntensity: 0, roughness: .8 });
  const lampada = new THREE.PointLight(0xffc27a, 0, 6, 1.6); lampada.position.set(-.6, H * .8, 0); g.add(lampada);

  /* --- arredi e verde veri (Poly Haven, CC0), in metri: scala M --- */
  // k: fattore sulla misura in metri del file; alt: altezza vera in metri (per i file che non sono in metri)
  const metti = (o, x, z, ry = 0, y = 0, k = 1, alt = 0) => {
    if (alt) { o.scale.setScalar(1); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); const b = new THREE.Box3().setFromObject(o); k = alt / Math.max(b.max.y - b.min.y, 1e-6); y -= b.min.y * k * M; }
    o.scale.setScalar(M * k); o.position.set(x, y, z); o.rotation.y = ry;
    o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
    g.add(o); return o;
  };
  const tessuti = [];
  const NOMI = ['sofa_02', 'throw_pillows_01', 'modern_coffee_table_01', 'mid_century_lounge_chair', 'potted_plant_04', 'hanging_picture_frame_01', 'modern_ceiling_lamp_01',
    'dining_table', 'dining_chair_02', 'steel_frame_shelves_01', 'outdoor_table_chair_set_01', 'shrub_04', 'side_table_01'];
  Promise.all(NOMI.map(modello3d)).then(lista => {
    const md = Object.fromEntries(NOMI.map((n, i) => [n, lista[i]]));
    const clona = n => md[n] && md[n].clone();
    // soggiorno: divano con le spalle alla vetrata, tavolino, poltrona, pianta, libreria e quadro sul muro di sinistra
    if (md.sofa_02) {
      metti(md.sofa_02, -2.3 * M, -1.75 * M);
      md.sofa_02.traverse(m => { if (m.isMesh && /seat|base/i.test(m.name)) { m.material = m.material.clone(); m.material.map = null; m.material.needsUpdate = true; tessuti.push(m.material); } });
    }
    if (md.throw_pillows_01) metti(md.throw_pillows_01, -2.3 * M, -1.85 * M, 0, .43 * M);
    if (md.modern_coffee_table_01) metti(md.modern_coffee_table_01, -2.3 * M, -.75 * M);
    if (md.mid_century_lounge_chair) metti(md.mid_century_lounge_chair, -3.4 * M, .2 * M, 2.2);
    if (md.side_table_01) metti(md.side_table_01, -3.55 * M, -1.85 * M);
    if (md.potted_plant_04) metti(md.potted_plant_04, -.9 * M, -2.1 * M, 0, 0, 1.6);
    if (md.steel_frame_shelves_01) metti(md.steel_frame_shelves_01, -W / 2 + T + .2 * M, 1.4 * M, Math.PI / 2, 0, 1, 1.9);
    if (md.hanging_picture_frame_01) metti(md.hanging_picture_frame_01, -W / 2 + T + .01, -1.2 * M, Math.PI / 2, 1.3 * M, 1.4);
    // pranzo: tavolo con sei sedie verso la vetrata di destra
    if (md.dining_table) {
      const b0 = new THREE.Box3().setFromObject(md.dining_table), kT = .76 / (b0.max.y - b0.min.y), lx = (b0.max.x - b0.min.x) / 2 * kT * M;
      metti(md.dining_table, 2.5 * M, 1.65 * M, 0, 0, 1, .76);
      if (md.dining_chair_02) for (const [dx, dz, ry] of [[-.55, -1, 0], [.55, -1, 0], [-.55, 1, Math.PI], [.55, 1, Math.PI]]) {
        metti(clona('dining_chair_02'), 2.5 * M + dx * lx * 1.1, 1.65 * M + dz * .62 * M, ry, 0, 1, .85);
      }
    }
    if (md.modern_ceiling_lamp_01) for (const dx of [-.5, .5]) {
      metti(clona('modern_ceiling_lamp_01'), 2.5 * M + dx * M, zI, 0, H - .75 * M, .85);
      pezzo(new THREE.SphereGeometry(.05 * M, 12, 8), paralume, 2.5 * M + dx * M, H - .66 * M, zI);
    }
    // fuori: tavolo da giardino sulla terrazza, piante in vaso, siepe sul fondo
    if (md.outdoor_table_chair_set_01) metti(md.outdoor_table_chair_set_01, 2.4 * M, D / 2 + deckD / 2, .3);
    for (const [x, z] of [[-3.8 * M, D / 2 + deckD * .7], [-1.6 * M, D / 2 + deckD * .7], [.3 * M, D / 2 + deckD * .7]]) {
      if (md.potted_plant_04) metti(clona('potted_plant_04'), x, z, x, 0, 1.5);
    }
    // il verde non proietta ombre: sono le maglie più pesanti, così il totem Android non rallenta
    const verde = o => { o.traverse(m => { if (m.isMesh) m.castShadow = false; }); return o; };
    if (md.shrub_04) for (let k = 0; k < 5; k++) verde(metti(clona('shrub_04'), (-5.2 + k * 2.6) * M, LZ0 + .7 * M, k * 1.3, 0, 2.6 + (k % 3) * .3));
    api.divano(stato.divano);
  });

  g.rotation.set(.22, -.5, 0); g.position.set(0, -.55, -.35);
  let ora = 11, oraVerso = 11;
  const stato = { divano: '#7d8088' };
  const caldo = new THREE.Color(0xff9a52), chiaro = new THREE.Color(0xfff6ea);
  const v = new THREE.Vector3(), centro = new THREE.Vector3();
  const api = {
    gruppo: g,
    ora(h) { oraVerso = h; },
    oraAttuale: () => ora,
    pavimento(n) { if (!PAVIMENTI[n]) return; veste(pavMat, 'pav', n, n === 'marmo' ? .2 : .6); },
    pareti(hex) { pitMat.color.set(hex); },
    infissi(hex) { infMat.color.set(hex); },
    facciata(n) { if (!FACCIATE[n]) return; veste(facMat, 'fac', n, .85); },
    divano(hex) { stato.divano = hex; for (const m of tessuti) m.color.set(hex); },
    tetto(n) { if (!TETTI[n]) return; veste(tetMat, 'tet', n, .75); tetMat.metalness = n === 'lamiera' ? .6 : 0; },
    reimposta() { oraVerso = 11; api.pavimento('rovere'); api.pareti('#f1ede6'); api.infissi('#1c1f22'); api.facciata('intonaco'); api.divano('#7d8088'); api.tetto('coppi'); },
    aggiorna(dt) {
      ora = lerp(ora, oraVerso, 1 - Math.exp(-dt * 3));
      const a = ((ora - 6) / 14) * Math.PI; // 6:00 alba, 20:00 tramonto
      const sopra = Math.max(Math.sin(a), 0);
      // il sole gira dietro la casa: entra dalle vetrate del fondo e dei lati
      g.updateMatrixWorld();
      v.set(Math.cos(a) * -6, .6 + sopra * 5, -4);
      g.localToWorld(v); g.getWorldPosition(centro);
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
const SCALA = { farmaceutico: .72, metallurgico: .8, automotive: .5, industria: .58, vernici: .6, architettura: .4 };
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
      farmaceutico: farmaceutico(), metallurgico: metallurgico(), automotive: automotive(),
      industria: industria(), vernici: vernici(), architettura: architettura(this.sole),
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
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * scala * this.qualita);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this._viewOffset();
  }
  impostaQualita(q) { this.qualita = q; if (this.W) this.dimensiona(this.W, this.H, this._scala); }

  _viewOffset() {
    const { W, H } = this; if (!W) return;
    // porta l'oggetto all'altezza voluta senza cambiare prospettiva
    const v = this.vista;
    this.camera.setViewOffset(W, H, -v.x * W, H / 2 - this.focus.y * H - v.y * H, W, H);
    this.camera.zoom = this.focus.z * v.z;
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
    this.sole.castShadow = archi;
    if (!archi) this.sole.intensity = 0;
  }
  modello(id) { return this.modelli[id]; }

  trascina(dx, dy) { this.giro.vy = dx * .0045; this.giro.vx = dy * .004; this.giro.y += this.giro.vy; this.giro.x = clamp(this.giro.x + this.giro.vx, -.5, .5); }
  presa(v) { this.giro.trascino = v; }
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
    // l'edificio che sta sparendo non deve lasciare acceso il suo sole
    if (!archi) this.sole.intensity = 0;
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
    const amb = archi ? .3 + .7 * Math.max(Math.sin(((this.modelli.architettura.oraAttuale() - 6) / 14) * Math.PI), 0) : (AMBIENTE[this.attivo] ?? 1);
    this.ambiente = lerp(this.ambiente, amb, 1 - Math.exp(-dt * 4));
    this.scene.environmentIntensity = this.ambiente * this.luceStudio;
    this.luci.chiave.intensity = archi ? .35 : this.attivo === 'vernici' ? .7 : 1.6;
    this.luci.contro.intensity = this.attivo === 'vernici' ? .5 : 1.1;
    if (pc.opacity > .01) this.contatto.disegna(this.renderer, this.scene);
    this.renderer.render(this.scene, this.camera);
  }
}
