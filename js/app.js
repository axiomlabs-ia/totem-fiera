// Regia del totem: attesa che gira da sola, scelta del settore, settore con 3 schede.
import { Scena } from './scena.js';
import T from './testi.js';
import { CONFIG, COMANDI, FONTI, SCHEDE, ICONE_SCHEDE } from './config.js';
import { creaFarmacia } from './farmacia.js';

const $ = (s, r = document) => r.querySelector(s);
const palco = $('#palco');
const ORDINE = T.settori.map(s => s.id);
const SETTORE = Object.fromEntries(T.settori.map(s => [s.id, s]));

/* ---------- testi fissi ---------- */
const metti = (id, testo) => { const el = document.getElementById(id); if (el) el.textContent = testo; };
metti('attesa-titolo', T.attesa_titolo); metti('attesa-frase', T.attesa_frase); metti('attesa-tocca', T.attesa_tocca);
metti('scelta-titolo', T.scelta_titolo); metti('scelta-frase', T.scelta_frase);
metti('torna-testo', T.torna); metti('invito-testo', T.ruota_invito); metti('nota', T.assistente_nota);
metti('qr-titolo', T.qr_titolo); metti('qr-frase', T.qr_frase); metti('qr-privacy', T.qr_privacy);

/* ---------- adatta il palco 1080x1920 allo schermo ---------- */
let scala = 1;
const scena = new Scena($('#tela'));
if (new URLSearchParams(location.search).has('prova')) globalThis.scena = scena; // solo per le prove
function adatta() {
  scala = Math.min(innerWidth / 1080, innerHeight / 1920);
  palco.style.transform = `translate(${(innerWidth - 1080 * scala) / 2}px, ${(innerHeight - 1920 * scala) / 2}px) scale(${scala})`;
  scena.dimensiona(1080, 1920, scala);
}
addEventListener('resize', adatta); adatta();

/* ---------- scritta fantasma ---------- */
const fantasma = $('#fantasma');
function scriviFantasma(id) {
  const parola = CONFIG.scritteFantasma[id] || '';
  fantasma.classList.add('via');
  setTimeout(() => {
    fantasma.textContent = parola;
    fantasma.style.fontSize = '400px';
    const w = fantasma.scrollWidth || 1;
    fantasma.style.fontSize = `${Math.min(420, (400 * 1040) / w)}px`;
    fantasma.classList.remove('via');
  }, 260);
}

/* ---------- stato ---------- */
let schermo = 'attesa', settore = null, timerGiro = null, indiceGiro = 0;
const nastro = $('#nastro');
nastro.innerHTML = T.settori.map(s => `<li data-id="${s.id}">${CONFIG.scritteFantasma[s.id]}</li>`).join('');
palco.style.setProperty('--giro', `${CONFIG.giroAttesa}s`);

function vai(nuovo) {
  schermo = nuovo; palco.dataset.schermo = nuovo;
  for (const s of document.querySelectorAll('.schermo')) s.classList.remove('entrato');
  requestAnimationFrame(() => requestAnimationFrame(() => $(`#s-${nuovo}`).classList.add('entrato')));
}

function attesa() {
  vai('attesa'); settore = null; document.body.classList.remove('vicino');
  for (const id of ORDINE) scena.modello(id).reimposta?.();
  farmacia.reimposta();
  scena.fuoco(.31, 1.15);
  scena.giro.auto = .35; scena.giro.modo = 'giro';
  palco.style.setProperty('--cielo', 0);
  indiceGiro = Math.floor(Math.random() * ORDINE.length);
  giraAttesa();
}
function giraAttesa() {
  clearTimeout(timerGiro);
  if (schermo !== 'attesa') return;
  const id = ORDINE[indiceGiro % ORDINE.length];
  scena.mostra(id); scriviFantasma(id);
  for (const li of nastro.children) { li.classList.remove('on'); void li.offsetWidth; li.classList.toggle('on', li.dataset.id === id); }
  indiceGiro++;
  timerGiro = setTimeout(giraAttesa, CONFIG.giroAttesa * 1000);
}

function scelta() {
  clearTimeout(timerGiro);
  // chi torna indietro dalla farmacia: dati cancellati, armadietto di nuovo in movimento
  if (settore === 'farmaceutico') { farmacia.reimposta(); scena.modello('farmaceutico').reimposta(); }
  vai('scelta'); settore = null; scena.vistaIniziale(); segnaVicino();
  scena.fuoco(.2, .62);
  scena.giro.auto = .5; scena.giro.modo = 'giro';
  palco.style.setProperty('--cielo', 0);
  // anche qui gli oggetti si alternano, finché non si tocca un settore
  const passa = () => { if (schermo !== 'scelta') return; scena.mostra(ORDINE[indiceGiro++ % ORDINE.length]); timerGiro = setTimeout(passa, 3500); };
  timerGiro = setTimeout(passa, 3500);
}

/* ---------- elenco settori ---------- */
const elenco = $('#settori');
elenco.innerHTML = T.settori.map((s, i) => `<li class="entra" style="--i:${i + 2}"><button data-id="${s.id}"><span>${s.nome}</span><i class="ph ph-arrow-up-right"></i></button></li>`).join('');
$('.scelta-testa').classList.add('entra');
elenco.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { clearTimeout(timerGiro); b.classList.add('premuto'); scena.mostra(b.dataset.id); } });
elenco.addEventListener('pointerup', e => { for (const b of elenco.querySelectorAll('.premuto')) b.classList.remove('premuto'); });
elenco.addEventListener('pointercancel', () => { for (const b of elenco.querySelectorAll('.premuto')) b.classList.remove('premuto'); });
elenco.addEventListener('click', e => { const b = e.target.closest('button'); if (b) apriSettore(b.dataset.id); });

/* ---------- settore ---------- */
function apriSettore(id) {
  const s = SETTORE[id]; if (!s) return;
  clearTimeout(timerGiro);
  settore = id; document.body.classList.remove('vicino');
  vai('settore');
  palco.style.setProperty('--cielo', 0);
  scena.giro.modo = 'oscilla';
  scena.mostra(id); scriviFantasma(id);
  scena.giro.y = 0; scena.giro.vy = 0;
  scena.fuoco(.41, 1);
  metti('set-nome', s.nome); metti('set-titolo', s.titolo); metti('set-frase', s.frase);
  $('#invito').classList.remove('via');
  const elenco = SCHEDE[id] || ['mostra', 'risponde', 'raccoglie'];
  costruisciSchede(elenco);
  if (elenco.includes('mostra')) {
    $('#c1').className = 'comando';
    costruisciComandi(id, s);
    $('#usi').innerHTML = s.usi.map(u => `<li><b>${u.t}</b><span>${u.d}</span></li>`).join('');
  }
  if (id === 'farmaceutico') { scena.modello(id).fermo(); farmacia.reimposta(); }
  preparaChat(id, s);
  disegnaQR(id);
  scheda(elenco[0]);
}

// un comando (colori, scelta, interruttore, cursore) dentro box; valore = quello attuale, cambia = cosa fare quando cambia
function comando(box, def, etichetta, m, valore, cambia = () => {}) {
  box.innerHTML = '';
  if (def.tipo === 'colori' || def.tipo === 'scelta') {
    const testa = document.createElement('div'); testa.className = 'etichetta';
    testa.innerHTML = `<span>${etichetta}</span><span class="valore"></span>`;
    const fila = document.createElement('div'); fila.className = 'fila';
    for (const val of def.valori) {
      const b = document.createElement('button');
      if (def.tipo === 'colori') { b.className = 'tinta'; b.style.setProperty('--c', val.v); b.setAttribute('aria-label', val.n); }
      else { b.className = 'pillola'; b.textContent = val.n; }
      const scegli = () => {
        for (const x of fila.children) x.setAttribute('aria-pressed', 'false');
        b.setAttribute('aria-pressed', 'true'); testa.lastChild.textContent = def.tipo === 'colori' ? val.n : '';
      };
      b.addEventListener('click', () => { scegli(); m[def.azione](val.v); cambia(val.v); });
      if (val.v === valore) scegli();
      fila.appendChild(b);
    }
    box.append(testa, fila);
  } else if (def.tipo === 'interruttore') {
    const b = document.createElement('button'); b.className = 'interruttore'; b.setAttribute('aria-pressed', 'false');
    b.innerHTML = `<span class="pomello"></span><span>${etichetta}</span>`;
    b.addEventListener('click', () => b.setAttribute('aria-pressed', String(m[def.azione]())));
    box.append(b);
  } else if (def.tipo === 'cursore') {
    const testa = document.createElement('label'); testa.className = 'etichetta';
    testa.innerHTML = `<span>${etichetta}</span><span class="valore"></span>`;
    const r = document.createElement('input'); r.type = 'range'; r.min = def.min; r.max = def.max; r.step = def.passo; r.value = valore;
    const agg = () => {
      const v = +r.value; m[def.azione](v); cambia(v);
      testa.lastChild.textContent = def.mostra(v);
      r.style.setProperty('--p', `${((v - def.min) / (def.max - def.min)) * 100}%`);
      // alba e tramonto: luce calda dietro l'edificio
      if (def.azione === 'ora') palco.style.setProperty('--cielo', String(Math.min(Math.max((Math.abs(v - 13) - 3.5) / 3, 0), 1)));
    };
    r.addEventListener('input', agg); agg();
    box.append(testa, r);
  }
}
const iniziale = def => def.iniziale ?? def.valori?.[0].v;

function costruisciComandi(id, s) {
  const m = scena.modello(id), def = COMANDI[id];
  if (def.parti) return configuratore(m, def.parti, s.categorie);
  for (const k of ['c1', 'c2']) {
    const d = def[k];
    if (d.tipo === 'interruttore') m.reimposta?.();
    else if (d.tipo !== 'cursore') m[d.azione](iniziale(d));
    comando($(`#${k}`), d, s.controlli[k], m, iniziale(d));
  }
}

// tante categorie (auto, casa): una fila di categorie e sotto le opzioni di quella scelta
function configuratore(m, parti, nomi) {
  m.reimposta?.();
  const valori = parti.map(iniziale);
  const fila = $('#c1'); fila.innerHTML = ''; fila.className = 'comando categorie';
  const apri = i => {
    [...fila.children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    comando($('#c2'), parti[i], nomi[i], m, valori[i], v => { valori[i] = v; });
  };
  nomi.forEach((n, i) => { const b = document.createElement('button'); b.textContent = n; b.addEventListener('click', () => apri(i)); fila.appendChild(b); });
  apri(0);
}

/* ---------- schede ---------- */
const schede = $('#schede');
function costruisciSchede(elenco) {
  schede.style.setProperty('--n', elenco.length);
  schede.innerHTML = elenco.map(n => `<button role="tab" data-scheda="${n}"><i class="ph ${ICONE_SCHEDE[n]}"></i><span>${T[`tab_${n}`]}</span></button>`).join('')
    + '<i class="segno" id="segno"></i>';
}
// dove sta l'oggetto in ogni scheda: grande in Modello, piccolo in alto nelle altre
const FUOCO = { mostra: [.41, 1], ritira: [.34, .58] };
let schedaAttiva = 'mostra';
function scheda(nome) {
  schedaAttiva = nome;
  const btn = [...schede.querySelectorAll('button')];
  btn.forEach((b, i) => { const on = b.dataset.scheda === nome; b.setAttribute('aria-selected', String(on)); if (on) $('#segno').style.transform = `translateX(${i * 100}%)`; });
  for (const p of document.querySelectorAll('.pannello')) p.classList.toggle('on', p.dataset.pannello === nome);
  palco.dataset.scheda = nome;
  palco.dataset.compatto = nome === 'mostra' ? '0' : '1';
  if (schermo === 'settore') scena.fuoco(...(FUOCO[nome] || (settore === 'farmaceutico' ? [.335, .58] : [.3, .62])));
}
schede.addEventListener('click', e => { const b = e.target.closest('button'); if (b) scheda(b.dataset.scheda); });
$('#torna').addEventListener('click', scelta);

/* ---------- farmacia simulata: prenota e ritira ---------- */
const farmacia = creaFarmacia({
  testi: T.farmacia,
  armadietto: scena.modello('farmaceutico'),
  // con lo sportello aperto l'armadietto si avvicina un po'
  alSportello: aperto => { if (schermo === 'settore' && schedaAttiva === 'ritira') scena.fuoco(...(aperto ? [.34, .57] : FUOCO.ritira)); },
});

/* ---------- assistente (risposte di esempio, senza rete) ---------- */
let chatGen = 0;
function bolla(chi, html) { const d = document.createElement('div'); d.className = `bolla ${chi}`; d.innerHTML = html; $('#chat').appendChild(d); return d; }
function preparaChat(id, s) {
  chatGen++;
  $('#chat').innerHTML = '';
  bolla('lui', T.assistente_intro);
  const dom = $('#domande');
  dom.innerHTML = s.domande.map((q, i) => `<button data-i="${i}"><i class="ph ph-chat-circle-text"></i><span>${q.d}</span></button>`).join('');
  dom.onclick = e => { const b = e.target.closest('button'); if (b) chiedi(id, s, +b.dataset.i, b); };
}
async function chiedi(id, s, i, btn) {
  const gen = ++chatGen;
  btn.classList.add('fatta');
  const chat = $('#chat'); chat.innerHTML = '';
  bolla('io', s.domande[i].d);
  const attesaB = bolla('lui', '<span class="punti"><i></i><i></i><i></i></span>');
  await pausa(900);
  if (gen !== chatGen) return;
  attesaB.innerHTML = '<span class="r"></span>';
  const parole = s.domande[i].r.split(' '), r = attesaB.querySelector('.r');
  for (let k = 0; k < parole.length; k++) {
    if (gen !== chatGen) return;
    r.textContent = parole.slice(0, k + 1).join(' ');
    await pausa(55 + Math.random() * 45);
  }
  const f = document.createElement('span'); f.className = 'fonte';
  f.innerHTML = `<i class="ph ph-file-text"></i>${FONTI[id][i]}`;
  attesaB.appendChild(f);
}
const pausa = ms => new Promise(r => setTimeout(r, ms));

/* ---------- QR ---------- */
function disegnaQR(id) {
  try {
    const q = qrcode(0, 'M'); q.addData(CONFIG.qr(id)); q.make();
    $('#qr').innerHTML = q.createSvgTag({ cellSize: 8, margin: 0, scalable: true });
  } catch (err) { console.error('QR non generato', err); $('#qr').textContent = ''; }
}

/* ---------- dito sull'oggetto ---------- */
const presa = $('#presa');
// un dito ruota; due dita: pizzico per lo zoom e trascinamento per spostare; doppio tocco: torna alla vista di partenza
const dita = new Map();
const segnaVicino = () => document.body.classList.toggle('vicino', scena.vista.zV > 1.15);
let ultimo = null, pizzico = null, ultimoTap = 0;
const coppia = () => { const [a, b] = [...dita.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
presa.addEventListener('pointerdown', e => {
  try { presa.setPointerCapture(e.pointerId); } catch { /* dito già sparito */ }
  dita.set(e.pointerId, [e.clientX, e.clientY]);
  $('#invito').classList.add('via');
  if (dita.size === 1) {
    ultimo = [e.clientX, e.clientY]; scena.presa(true);
    if (Date.now() - ultimoTap < 300) { scena.vistaIniziale(); segnaVicino(); }
    ultimoTap = Date.now();
  } else if (dita.size === 2) { ultimo = null; pizzico = coppia(); }
});
presa.addEventListener('pointermove', e => {
  if (!dita.has(e.pointerId)) return;
  dita.set(e.pointerId, [e.clientX, e.clientY]);
  if (dita.size >= 2 && pizzico) {
    const c = coppia();
    if (pizzico.d > 0) { scena.zoom(c.d / pizzico.d); segnaVicino(); }
    scena.sposta((c.x - pizzico.x) / (1080 * scala), (c.y - pizzico.y) / (1920 * scala));
    pizzico = c;
  } else if (ultimo) { scena.trascina((e.clientX - ultimo[0]) / scala, (e.clientY - ultimo[1]) / scala); ultimo = [e.clientX, e.clientY]; }
});
const molla = e => {
  dita.delete(e.pointerId);
  if (dita.size < 2) pizzico = null;
  if (dita.size === 1) { ultimo = [...dita.values()][0]; ultimoTap = 0; }
  if (dita.size === 0) { ultimo = null; scena.presa(false); }
};
presa.addEventListener('pointerup', molla); presa.addEventListener('pointercancel', molla);
// in un settore, appena si cambia qualcosa o si tocca il modello, smette di girare
document.addEventListener('pointerdown', e => { if (schermo === 'settore' && e.target.closest('.comando, #presa')) scena.ferma(); }, true);
presa.addEventListener('wheel', e => { e.preventDefault(); scena.zoom(Math.exp(-e.deltaY * .0015)); segnaVicino(); }, { passive: false });

/* ---------- attesa: tocco ovunque, e ritorno dopo inattività ---------- */
$('#s-attesa').addEventListener('click', () => { if (schermo === 'attesa') { schermoIntero(); scelta(); } });
let ultimoTocco = Date.now();
addEventListener('pointerdown', () => { ultimoTocco = Date.now(); }, { capture: true });
setInterval(() => {
  if (schermo !== 'attesa' && Date.now() - ultimoTocco > CONFIG.attesaDopo * 1000) {
    $('#velo').classList.add('on');
    setTimeout(() => { attesa(); $('#velo').classList.remove('on'); }, 500);
  }
}, 1000);

/* ---------- schermo intero e schermo sempre acceso ---------- */
function schermoIntero() { if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); }
async function sempreAcceso() { try { await navigator.wakeLock?.request('screen'); } catch { /* non supportato */ } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sempreAcceso(); });
sempreAcceso();
addEventListener('contextmenu', e => e.preventDefault());

/* ---------- qualità automatica: se lo schermo fatica, si alleggerisce ---------- */
let lenti = 0, qualita = 1;
scena.alFps = fps => {
  const el = $('#srv-fps'); if (el) el.textContent = `${fps.toFixed(0)} fps · qualità ${qualita}`;
  if (fps < 40 && qualita > .55) { if (++lenti >= 2) { qualita = qualita > .75 ? .75 : .55; scena.impostaQualita(qualita); lenti = 0; console.info('qualità ridotta a', qualita); } }
  else lenti = 0;
};

/* ---------- pannello di servizio: 5 tocchi in 3 secondi nell'angolo ---------- */
let tocchi = [];
$('#angolo').addEventListener('pointerdown', () => {
  const ora = Date.now(); tocchi = tocchi.filter(t => ora - t < 3000); tocchi.push(ora);
  if (tocchi.length >= 5) { $('#servizio').hidden = false; tocchi = []; }
});
$('#servizio').addEventListener('click', e => {
  const q = e.target.dataset.q; if (q) { qualita = +q; scena.impostaQualita(qualita); }
  if (e.target.id === 'srv-schermo') schermoIntero();
  if (e.target.id === 'srv-ricarica') location.reload();
  if (e.target.id === 'srv-chiudi') $('#servizio').hidden = true;
});

/* ---------- via ---------- */
// ?settore=vernici apre subito un settore (per le prove)
const parametro = new URLSearchParams(location.search).get('settore');
scena.avvia();
document.fonts.ready.then(() => { if (parametro && SETTORE[parametro]) apriSettore(parametro); else attesa(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
// per le prove e per l'assistenza (console del browser)
window.totem = { apriSettore, scelta, attesa, scheda, scena };
