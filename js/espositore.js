// Espositore farmaceutico simulato: si sceglie la struttura, si aggiungono le confezioni (compaiono sui ripiani 3D)
// e alla fine il riepilogo dice quanto costa l'espositore così configurato. Prezzi di esempio, niente rete, niente salvataggi.
import { ESPOSITORE } from './config.js';

function el(tag, cls, testo) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (testo != null) e.textContent = testo;
  return e;
}
function bottone(cls, testo, icona) {
  const b = el('button', cls); b.type = 'button';
  if (icona) b.appendChild(el('i', `ph ${icona}`));
  if (testo) b.appendChild(el('span', null, testo));
  return b;
}
const riempi = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));
// prezzi in euro all'italiana: 1.234,50 €
export const euro = c => {
  const intero = String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${intero},${String(c % 100).padStart(2, '0')} €`;
};

// conti dell'espositore (puri, provati a parte): posti usati, righe del riepilogo e totale
export function conti(stato) {
  const s = ESPOSITORE.strutture.find(x => x.id === stato.struttura);
  const usati = ESPOSITORE.prodotti.reduce((a, p) => a + (stato.righe[p.id] || 0), 0);
  const righe = ESPOSITORE.prodotti.filter(p => stato.righe[p.id] > 0)
    .map(p => ({ id: p.id, q: stato.righe[p.id], unita: p.prezzo, totale: stato.righe[p.id] * p.prezzo }));
  return { posti: s.posti, usati, liberi: s.posti - usati, struttura: s.prezzo, righe, totale: s.prezzo + righe.reduce((a, r) => a + r.totale, 0) };
}
// cambiando struttura le confezioni in più si tolgono dall'ultimo formato in su
export function adatta(righe, posti) {
  const out = { ...righe };
  let troppi = Object.values(out).reduce((a, b) => a + b, 0) - posti;
  for (const p of [...ESPOSITORE.prodotti].reverse()) {
    if (troppi <= 0) break;
    const via = Math.min(out[p.id] || 0, troppi);
    out[p.id] = (out[p.id] || 0) - via; troppi -= via;
  }
  return out;
}

export function creaEspositore({ testi: F, modello }) {
  const box = document.getElementById('espositore');
  let e;
  const nuovo = () => { e = { struttura: 'banco', righe: {}, riepilogo: false }; };
  const nomeStruttura = id => F.strutture[ESPOSITORE.strutture.findIndex(s => s.id === id)].n;

  function disegna() {
    box.textContent = '';
    const c = conti(e);
    modello.struttura(e.struttura); modello.riempi(e.righe);
    box.dataset.passo = e.riepilogo ? 'riepilogo' : 'configura';

    if (e.riepilogo) {
      box.append(el('h3', 'flusso-titolo', F.riepilogo_titolo));
      const lista = el('ul', 'conto');
      const riga = (sx, dx, cls) => { const li = el('li', cls); li.append(el('span', null, sx), el('b', null, dx)); lista.appendChild(li); };
      riga(`${F.riepilogo_struttura} · ${nomeStruttura(e.struttura)}`, euro(c.struttura));
      for (const r of c.righe) riga(`${r.q} × ${F.prodotti[ESPOSITORE.prodotti.findIndex(p => p.id === r.id)].n}`, euro(r.totale));
      const tot = el('div', 'conto-totale'); tot.append(el('span', null, F.totale), el('b', null, euro(c.totale)));
      const modifica = bottone('ghost', F.modifica, 'ph-arrow-left');
      modifica.addEventListener('click', () => { e.riepilogo = false; disegna(); });
      const ancora = bottone('primario', F.nuovo, 'ph-arrow-counter-clockwise');
      ancora.addEventListener('click', () => { nuovo(); disegna(); });
      const piede = el('div', 'flusso-piede'); piede.append(modifica, ancora);
      box.append(lista, tot, el('small', 'flusso-nota', F.iva), el('p', 'flusso-sotto', F.seguito), piede);
      return;
    }

    box.append(el('h3', 'flusso-titolo', F.titolo), el('p', 'flusso-sotto', F.frase));
    const strutture = el('div', 'strutture');
    ESPOSITORE.strutture.forEach((s, i) => {
      const b = bottone('struttura'); b.setAttribute('aria-pressed', String(s.id === e.struttura));
      b.append(el('i', `ph ${s.icona}`));
      const t = el('span'); t.append(el('b', null, F.strutture[i].n), el('small', null, F.strutture[i].d));
      b.append(t, el('span', 'menu-prezzo', euro(s.prezzo)));
      b.addEventListener('click', () => { e.struttura = s.id; e.righe = adatta(e.righe, s.posti); disegna(); });
      strutture.appendChild(b);
    });
    const lista = el('div', 'menu-lista');
    ESPOSITORE.prodotti.forEach((p, i) => {
      const q = e.righe[p.id] || 0;
      const riga = el('div', `menu-riga${q ? ' on' : ''}`);
      riga.append(el('i', `ph ${p.icona}`));
      const t = el('span', 'menu-testo'); t.append(el('b', null, F.prodotti[i].n), el('small', null, F.prodotti[i].d));
      const meno = bottone('passo-q', '', 'ph-minus'); meno.setAttribute('aria-label', `${F.togli} ${F.prodotti[i].n}`); meno.disabled = !q;
      const piu = bottone('passo-q', '', 'ph-plus'); piu.setAttribute('aria-label', `${F.aggiungi} ${F.prodotti[i].n}`); piu.disabled = c.liberi <= 0;
      meno.addEventListener('click', () => { e.righe[p.id] = Math.max(0, q - 1); disegna(); });
      piu.addEventListener('click', () => { if (conti(e).liberi > 0) { e.righe[p.id] = q + 1; disegna(); } });
      const qt = el('span', 'menu-q'); qt.append(meno, el('b', null, String(q)), piu);
      riga.append(t, el('span', 'menu-prezzo', euro(p.prezzo)), qt);
      lista.appendChild(riga);
    });
    const posti = el('div', `posti${c.liberi <= 0 ? ' pieno' : ''}`);
    posti.append(el('span', null, c.liberi <= 0 ? F.pieno : riempi(F.posti, { liberi: c.liberi, totale: c.posti })));
    const barra = el('i', 'barra'); barra.style.setProperty('--p', `${(c.usati / c.posti) * 100}%`); posti.appendChild(barra);
    const vedi = bottone('primario', F.calcola, 'ph-receipt'); vedi.disabled = !c.usati;
    vedi.addEventListener('click', () => { e.riepilogo = true; disegna(); });
    const piede = el('div', 'flusso-piede');
    const tot = el('span', 'totale'); tot.append(el('small', null, F.totale), el('b', null, euro(c.totale)));
    piede.append(tot, vedi);
    box.append(strutture, lista, posti, el('small', 'flusso-nota', F.iva), piede);
  }

  nuovo();
  return {
    // nuova prova da zero: struttura da banco, ripiani vuoti
    reimposta() { nuovo(); disegna(); },
  };
}
