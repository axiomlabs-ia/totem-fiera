// Regia del totem: attesa che gira da sola, scelta del settore, settore con 3 schede.
import { Scena } from './scena.js';
import T from './testi.js';
import { CONFIG, COMANDI, FONTI, SCHEDE, ICONE_SCHEDE } from './config.js';
import { creaRistorante } from './ristorante.js';
import { creaEspositore } from './espositore.js';
import { creaPizza } from './pizza.js';

const $ = (s, r = document) => r.querySelector(s);
const palco = $('#palco');
// il palco non deve mai scorrere (un bottone che prende il fuoco può spostarlo e tagliare la testata)
palco.addEventListener('scroll', () => { palco.scrollTop = 0; palco.scrollLeft = 0; });
addEventListener('scroll', () => scrollTo(0, 0));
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
// nomi delle sezioni delle macchine (testi.js), disegnati sui cartelli 3D
// (dopo il caricamento dei caratteri, altrimenti i cartelli escono col carattere di riserva)
document.fonts.ready.then(() => { for (const s of T.settori) if (s.sezioni) scena.modello(s.id).etichette?.(s.sezioni); });
if (new URLSearchParams(location.search).has('prova')) globalThis.scena = scena; // solo per le prove
// sul totem (verticale) il palco è 1080x1920; su uno schermo orizzontale (computer) diventa 1920x1080:
// il 3D grande a sinistra (LARGO_3D px) e testi e comandi in una colonna a destra
const LARGO_3D = 920;
let PW = 1080, PH = 1920;
function adatta() {
  const oriz = innerWidth > innerHeight * 1.15;
  [PW, PH] = oriz ? [1920, 1080] : [1080, 1920];
  palco.dataset.formato = oriz ? 'oriz' : 'vert';
  scala = Math.min(innerWidth / PW, innerHeight / PH);
  palco.style.transform = `translate(${(innerWidth - PW * scala) / 2}px, ${(innerHeight - PH * scala) / 2}px) scale(${scala})`;
  scena.oriz = oriz;
  scena.dimensiona(oriz ? LARGO_3D : 1080, PH, scala);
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
    fantasma.style.fontSize = `${Math.min(420, (400 * (PW > PH ? LARGO_3D - 40 : 1040)) / w)}px`;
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
  ristorante.reimposta(); pizza.reimposta(); espositore.reimposta();
  scena.modello('ristorazione').reimposta(); // nell'attesa gira una Margherita già cotta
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
  // chi torna indietro dal ristorante: ordine e dati cancellati, tavolo sparecchiato
  if (settore === 'ristorazione') { ristorante.reimposta(); pizza.reimposta(); scena.modello('ristorazione').reimposta(); }
  if (settore === 'farmaceutico') { espositore.reimposta(); scena.modello('farmaceutico').scheda('mostra'); }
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
  palco.dataset.insieme = COMANDI[id]?.insieme || id === 'architettura' ? '1' : '0'; // comandi tutti insieme: pannelli più in alto (solo verticale)
  vai('settore');
  palco.style.setProperty('--cielo', 0);
  scena.giro.modo = 'oscilla';
  scena.mostra(id); scriviFantasma(id);
  scena.giro.y = 0; scena.giro.vy = 0;
  scena.fuoco(.44, ZOOM_SETTORE[id] ?? 1.2);
  metti('set-nome', s.nome); metti('set-titolo', s.titolo); metti('set-frase', s.frase);
  $('#invito').classList.remove('via');
  const elenco = SCHEDE[id] || ['mostra'];
  costruisciSchede(elenco, s);
  if (elenco.includes('mostra')) {
    $('#c1').className = 'comando';
    costruisciComandi(id, s);
  }
  if (id === 'ristorazione') { ristorante.reimposta(); pizza.reimposta(); }
  if (id === 'farmaceutico') espositore.reimposta();
  scheda(elenco[0]);
}

// un comando (colori, scelta, interruttore, cursore) dentro box; valore = quello attuale, cambia = cosa fare quando cambia
function comando(box, def, etichetta, m, valore, cambia = () => {}) {
  box.innerHTML = '';
  if (def.tipo === 'colori' || def.tipo === 'scelta') {
    if (def.leggi) valore = m[def.leggi]();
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
    if (def.extra) {
      const x = document.createElement('button'); x.className = 'pillola extra';
      x.innerHTML = `<i class="ph ${def.extra.icona}"></i><span></span>`; x.lastChild.textContent = def.extra.n;
      x.addEventListener('click', () => m[def.extra.azione]());
      fila.appendChild(x);
    }
    if (def.nota) { const n = document.createElement('p'); n.className = 'nota'; n.textContent = def.nota; box.appendChild(n); }
  } else if (def.tipo === 'stanze') {
    // stanze da aggiungere: per ogni tipo un contatore; «+» ne mette una al primo posto libero, «−» toglie l'ultima messa
    const testa = document.createElement('div'); testa.className = 'etichetta';
    testa.innerHTML = `<span>${etichetta}</span><span class="valore"></span>`;
    const griglia = document.createElement('div'); griglia.className = 'contatori';
    const nota = document.createElement('p'); nota.className = 'nota';
    const righe = def.valori.map(val => {
      const r = document.createElement('div'); r.className = 'contatore';
      r.innerHTML = '<button class="meno" type="button"><i class="ph ph-minus"></i></button><span class="nome"><b></b><small></small></span><button class="piu" type="button"><i class="ph ph-plus"></i></button>';
      r.querySelector('b').textContent = val.n;
      r.querySelector('.meno').setAttribute('aria-label', `${val.n} −`); r.querySelector('.piu').setAttribute('aria-label', `${val.n} +`);
      r.querySelector('.piu').addEventListener('click', () => { const ok = m.aggiungi(val.v); aggiorna(ok ? '' : def.pieno); cambia(m.stanze()); });
      r.querySelector('.meno').addEventListener('click', () => { const ultime = m.stanze().filter(x => x.tipo === val.v); if (ultime.length) m.togli(ultime.at(-1).id); aggiorna(); cambia(m.stanze()); });
      griglia.appendChild(r);
      return [val.v, r];
    });
    const aggiorna = (avviso = '') => {
      testa.lastChild.textContent = def.mostra(m.superficie());
      const tutte = m.stanze();
      for (const [v, r] of righe) {
        const n = tutte.filter(x => x.tipo === v).length;
        r.classList.toggle('on', n > 0); r.querySelector('small').textContent = n ? `× ${n}` : '';
        r.querySelector('.meno').disabled = !n;
      }
      nota.textContent = avviso || (tutte.length ? def.nota : def.vuoto);
      nota.classList.toggle('avviso', !!avviso);
    };
    box.append(testa, griglia, nota);
    aggiorna();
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
  if (def.insieme) return tuttiInsieme(m, def.parti, s.categorie);
  if (def.parti) return configuratore(m, def.parti, s.categorie);
  for (const k of ['c1', 'c2']) {
    const d = def[k];
    if (d.tipo === 'interruttore') m.reimposta?.();
    else if (d.tipo !== 'cursore') m[d.azione](iniziale(d));
    comando($(`#${k}`), d, s.controlli[k], m, iniziale(d));
  }
}

// pochi comandi (metalmeccanica): tutti visibili insieme, ognuno col suo nome, senza cambiare categoria
function tuttiInsieme(m, parti, nomi) {
  m.reimposta?.();
  const box = $('#c1'); box.innerHTML = ''; box.className = 'comando tutti'; $('#c2').innerHTML = ''; $('#c2').className = 'comando';
  parti.forEach((d, i) => { const el = document.createElement('div'); el.className = `parte parte-${d.tipo}${d.mezza ? ' mezza' : ''}`; box.appendChild(el); comando(el, d, nomi[i], m, iniziale(d)); });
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
function costruisciSchede(elenco, s = {}) {
  schede.style.setProperty('--n', elenco.length);
  // una scheda sola: niente barra delle schede
  schede.style.display = elenco.length < 2 ? 'none' : '';
  schede.innerHTML = elenco.map(n => `<button role="tab" data-scheda="${n}"><i class="ph ${ICONE_SCHEDE[n]}"></i><span>${s[`tab_${n}`] || T[`tab_${n}`]}</span></button>`).join('')
    + '<i class="segno" id="segno"></i>';
}
// dove sta l'oggetto in ogni scheda: grande in Modello, piccolo in alto nelle altre
const FUOCO = { ordina: [.325, .58], espositore: [.29, .74], pizza: [.33, .92] };
// nella scheda Modello il 3D occupa quasi tutto lo spazio: quanto ingrandire dipende da quanto è largo l'oggetto
const ZOOM_SETTORE = { farmaceutico: 1.55, industria: 1.2, vernici: 1.15, automotive: 1.02, architettura: 1.05, ristorazione: 1.2 };
function scheda(nome) {
  const btn = [...schede.querySelectorAll('button')];
  btn.forEach((b, i) => { const on = b.dataset.scheda === nome; b.setAttribute('aria-selected', String(on)); if (on) $('#segno').style.transform = `translateX(${i * 100}%)`; });
  for (const p of document.querySelectorAll('.pannello')) p.classList.toggle('on', p.dataset.pannello === nome);
  palco.dataset.scheda = nome;
  if (settore) scena.modello(settore).scheda?.(nome);
  palco.dataset.compatto = nome === 'mostra' ? '0' : '1';
  if (schermo === 'settore') scena.fuoco(...(nome === 'mostra' ? [.44, ZOOM_SETTORE[settore] ?? 1.2] : FUOCO[nome] || [.3, .62]));
}
schede.addEventListener('click', e => { const b = e.target.closest('button'); if (b) scheda(b.dataset.scheda); });
$('#torna').addEventListener('click', scelta);

/* ---------- ristorante simulato: ordina dal menu e prenota il tavolo ---------- */
const ristorante = creaRistorante({ testi: T.ristorante, tavola: scena.modello('ristorazione') });
const pizza = creaPizza({ testi: T.pizza, modello: scena.modello('ristorazione') });

/* ---------- espositore farmaceutico: struttura, confezioni sui ripiani e prezzo finale ---------- */
const espositore = creaEspositore({ testi: T.espositore, modello: scena.modello('farmaceutico') });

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
let ultimo = null, pizzico = null, ultimoTap = 0, mobile = null;
const coppia = () => { const [a, b] = [...dita.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
presa.addEventListener('pointerdown', e => {
  try { presa.setPointerCapture(e.pointerId); } catch { /* dito già sparito */ }
  dita.set(e.pointerId, [e.clientX, e.clientY]);
  $('#invito').classList.add('via');
  if (dita.size === 1 && scena.afferra(e.clientX, e.clientY)) {
    // il dito ha preso un mobile: si sposta quello, la casa resta ferma
    mobile = { x: e.clientX, y: e.clientY, t: Date.now() };
  } else if (dita.size === 1) {
    ultimo = [e.clientX, e.clientY]; scena.presa(true);
    if (Date.now() - ultimoTap < 300) { scena.vistaIniziale(); segnaVicino(); }
    ultimoTap = Date.now();
  } else if (dita.size === 2) { if (mobile) { scena.lascia(false); mobile = null; } ultimo = null; pizzico = coppia(); }
});
presa.addEventListener('pointermove', e => {
  if (!dita.has(e.pointerId)) return;
  dita.set(e.pointerId, [e.clientX, e.clientY]);
  if (mobile) { scena.muovi(e.clientX, e.clientY); return; }
  if (dita.size >= 2 && pizzico) {
    const c = coppia();
    if (pizzico.d > 0) { scena.zoom(c.d / pizzico.d); segnaVicino(); }
    scena.sposta((c.x - pizzico.x) / (scena.W * scala), (c.y - pizzico.y) / (scena.H * scala));
    pizzico = c;
  } else if (ultimo) { scena.trascina((e.clientX - ultimo[0]) / scala, (e.clientY - ultimo[1]) / scala); ultimo = [e.clientX, e.clientY]; }
});
const molla = e => {
  dita.delete(e.pointerId);
  // tocco breve e fermo su un mobile: lo gira di 90°
  if (mobile) { scena.lascia(Date.now() - mobile.t < 350 && Math.hypot(e.clientX - mobile.x, e.clientY - mobile.y) < 12 * scala); mobile = null; return; }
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
  if (fps < 30 && qualita > .8) { if (++lenti >= 3) { qualita = .8; scena.impostaQualita(qualita); lenti = 0; console.info('qualità ridotta a', qualita); } }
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
