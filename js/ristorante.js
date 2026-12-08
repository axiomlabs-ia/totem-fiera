// Ristorante simulato: ordine dal menu (i piatti compaiono sul tavolo 3D) e prenotazione del tavolo.
// Tutto resta in memoria nella pagina: niente rete, niente salvataggi. Nome e telefono si cancellano a fine prova.
import { RISTORANTE } from './config.js';

const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const GIORNI_B = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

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
const minuti = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
// prezzi in euro con la virgola: 4,50 €
const euro = c => `${Math.floor(c / 100)},${String(c % 100).padStart(2, '0')} €`;

// tavoli occupati: finti ma sempre uguali per lo stesso giorno, ora e numero di persone
function occupato(data, ora, tavolo) {
  let h = 11;
  for (const c of `${data.toDateString()}|${ora}|${tavolo}`) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 3 === 0;
}

export function creaRistorante({ testi: F, tavola }) {
  const boxO = document.getElementById('ordina');
  const boxP = document.getElementById('prenota');
  // un contatore per flusso: ogni nuovo disegno annulla solo i timer del proprio flusso
  const gen = { o: 0, p: 0 };
  const dopo = (k, ms, fn) => { const g = gen[k]; setTimeout(() => { if (g === gen[k]) fn(); }, ms); };

  /* ---------------- ORDINE DAL MENU ---------------- */
  let o;
  const nuovoOrdine = () => { o = { righe: {}, inviato: false }; tavola.mostra([]); };
  const pezzi = () => Object.values(o.righe).reduce((a, b) => a + b, 0);
  const totale = () => RISTORANTE.menu.reduce((t, m) => t + (o.righe[m.id] || 0) * m.prezzo, 0);

  function disegnaOrdine() {
    gen.o++;
    boxO.textContent = '';
    tavola.mostra(Object.keys(o.righe).filter(id => o.righe[id] > 0));

    if (o.inviato) {
      const fatto = el('div', 'fatto');
      fatto.append(el('i', 'ph ph-check-circle segno-ok'), el('h3', 'flusso-titolo', F.ordine_fatto),
        el('p', 'riassunto', riempi(F.ordine_numero, { n: RISTORANTE.numeroOrdine, tavolo: RISTORANTE.tavolo })));
      const lista = el('ul', 'ordine-riepilogo');
      RISTORANTE.menu.forEach((m, i) => { const q = o.righe[m.id]; if (q) lista.appendChild(el('li', null, `${q} × ${F.menu[i].n}`)); });
      const fine = bottone('primario', F.ordine_nuovo, 'ph-arrow-counter-clockwise');
      fine.addEventListener('click', () => { nuovoOrdine(); disegnaOrdine(); });
      fatto.append(lista, el('p', 'flusso-sotto', F.ordine_cucina), fine);
      boxO.appendChild(fatto);
      dopo('o', 30000, () => { nuovoOrdine(); disegnaOrdine(); });
      return;
    }

    boxO.append(el('h3', 'flusso-titolo', F.ordina_titolo), el('p', 'flusso-sotto', riempi(F.ordina_frase, { tavolo: RISTORANTE.tavolo })));
    const lista = el('div', 'menu-lista');
    RISTORANTE.menu.forEach((m, i) => {
      const q = o.righe[m.id] || 0;
      const riga = el('div', `menu-riga${q ? ' on' : ''}`);
      riga.append(el('i', `ph ${m.icona}`));
      const t = el('span', 'menu-testo'); t.append(el('b', null, F.menu[i].n), el('small', null, F.menu[i].d));
      const prezzo = el('span', 'menu-prezzo', euro(m.prezzo));
      const meno = bottone('passo-q', '', 'ph-minus'); meno.setAttribute('aria-label', `${F.togli} ${F.menu[i].n}`); meno.disabled = !q;
      const piu = bottone('passo-q', '', 'ph-plus'); piu.setAttribute('aria-label', `${F.aggiungi} ${F.menu[i].n}`); piu.disabled = q >= 9;
      meno.addEventListener('click', () => { o.righe[m.id] = Math.max(0, q - 1); disegnaOrdine(); });
      piu.addEventListener('click', () => { o.righe[m.id] = q + 1; disegnaOrdine(); });
      const qt = el('span', 'menu-q'); qt.append(meno, el('b', null, String(q)), piu);
      riga.append(t, prezzo, qt);
      lista.appendChild(riga);
    });
    const invia = bottone('primario', F.ordine_invia, 'ph-paper-plane-tilt'); invia.disabled = !pezzi();
    invia.addEventListener('click', () => { o.inviato = true; disegnaOrdine(); });
    const piede = el('div', 'flusso-piede');
    const tot = el('span', 'totale'); tot.append(el('small', null, F.totale), el('b', null, euro(totale())));
    piede.append(tot, invia);
    boxO.append(lista, el('small', 'flusso-nota', F.nota_demo), piede);
  }

  /* ---------------- PRENOTAZIONE DEL TAVOLO ---------------- */
  let p;
  const nuovaPrenotazione = () => { p = { passo: 'persone', s: null, g: null, ora: null, nome: '', tel: '', campo: 'nome', privacy: false }; };

  function giorni() {
    // i prossimi 5 giorni di apertura (lunedì chiuso); oggi solo se restano orari dopo almeno 30 minuti
    const out = [], oggi = new Date(), adesso = oggi.getHours() * 60 + oggi.getMinutes();
    for (let k = 0; out.length < 5 && k < 10; k++) {
      const d = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate() + k);
      if (d.getDay() === RISTORANTE.chiuso) continue;
      const orari = RISTORANTE.orari.map(x => ({ o: x, libero: !occupato(d, x, p.s) && (k > 0 || minuti(x) > adesso + 30) }));
      if (k === 0 && !orari.some(x => x.libero)) continue;
      out.push({ d, k, orari });
    }
    return out;
  }
  const dataEstesa = x => `${GIORNI[x.d.getDay()]} ${x.d.getDate()} ${MESI[x.d.getMonth()]}`;
  const nomeGiorno = (x, lungo) => (x.k === 0 ? F.oggi : x.k === 1 ? F.domani
    : lungo ? dataEstesa(x) : `${GIORNI_B[x.d.getDay()]} ${x.d.getDate()}`);

  function passi(n) {
    const b = el('ol', 'passi');
    F.passi.forEach((t, i) => b.appendChild(el('li', i < n ? 'fatto' : i === n ? 'on' : '', t)));
    return b;
  }
  function piede(indietro, destra) {
    const f = el('div', 'flusso-piede');
    if (indietro) { const b = bottone('ghost', F.indietro, 'ph-arrow-left'); b.addEventListener('click', indietro); f.appendChild(b); }
    else f.appendChild(el('span'));
    if (destra) f.appendChild(destra);
    return f;
  }
  const vai = passo => { p.passo = passo; disegnaPrenota(); };

  function disegnaPrenota() {
    gen.p++;
    boxP.textContent = '';
    boxP.dataset.passo = p.passo;
    const tv = p.s != null ? F.tavoli[p.s] : null;

    if (p.passo === 'persone') {
      boxP.append(passi(0), el('h3', 'flusso-titolo', F.persone_titolo));
      const lista = el('div', 'serv-lista');
      RISTORANTE.tavoli.forEach((t, i) => {
        const b = bottone('serv');
        b.append(el('i', `ph ${t.icona}`));
        const s = el('span'); s.append(el('b', null, F.tavoli[i].n), el('small', null, F.tavoli[i].d));
        b.append(s);
        b.addEventListener('click', () => { p.s = i; vai('quando'); });
        lista.appendChild(b);
      });
      boxP.append(lista, el('small', 'flusso-nota', F.nota_demo));
    }

    if (p.passo === 'quando') {
      boxP.append(passi(1), el('h3', 'flusso-titolo', F.quando_titolo), el('p', 'flusso-sotto', tv.n));
      const gg = giorni(), riga = el('div', 'giorni'), ore = el('div', 'ore');
      const scegli = i => {
        [...riga.children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
        ore.textContent = '';
        for (const x of gg[i].orari) {
          const b = bottone('ora', x.o); b.disabled = !x.libero;
          b.addEventListener('click', () => { p.g = gg[i]; p.ora = x.o; vai('dati'); });
          ore.appendChild(b);
        }
      };
      gg.forEach((x, i) => {
        const b = bottone('giorno'); b.append(el('b', null, nomeGiorno(x)), el('small', null, `${x.orari.filter(q => q.libero).length} ${F.liberi}`));
        b.addEventListener('click', () => scegli(i)); riga.appendChild(b);
      });
      boxP.append(riga, ore, piede(() => vai('persone')));
      scegli(0);
    }

    if (p.passo === 'dati') {
      boxP.append(passi(2), el('p', 'riassunto', `${tv.n} · ${nomeGiorno(p.g, true)}, ${p.ora}`));
      const campi = el('div', 'campi'), btn = {};
      for (const [k, et] of [['nome', F.campo_nome], ['tel', F.campo_telefono]]) {
        const b = bottone('campo'); b.append(el('small', null, et), el('b'));
        b.addEventListener('click', () => { p.campo = k; aggiorna(true); });
        btn[k] = b; campi.appendChild(b);
      }
      const tast = el('div', 'tastiera');
      const consenso = bottone('consenso', F.consenso, 'ph-square');
      consenso.addEventListener('click', () => { p.privacy = !p.privacy; aggiorna(); });
      const invia = bottone('primario', F.invia, 'ph-paper-plane-tilt');
      invia.addEventListener('click', () => { if (valido()) vai('fatto'); });
      boxP.append(campi, tast, consenso, el('small', 'flusso-nota', F.nota_demo), piede(() => vai('quando'), invia));

      const valido = () => p.nome.trim().length >= 3 && p.nome.trim().includes(' ') && p.tel.replace(/\D/g, '').length >= 9 && p.privacy;
      const scrivi = x => { const max = p.campo === 'tel' ? 15 : 36; if (p[p.campo].length < max) p[p.campo] += x; aggiorna(); };
      const tasto = (t, fn, cls = 'tasto', icona) => { const b = bottone(cls, t, icona); b.addEventListener('click', fn); tast.appendChild(b); return b; };
      function tastiera() {
        tast.textContent = '';
        tast.dataset.tipo = p.campo;
        if (p.campo === 'tel') {
          for (const x of '123456789+0') tasto(x, () => scrivi(x));
          tasto('', () => { p.tel = p.tel.slice(0, -1); aggiorna(); }, 'tasto canc', 'ph-backspace');
          return;
        }
        for (const x of "QWERTYUIOPASDFGHJKL'ZXCVBNM") {
          tasto(x, () => { const v = p.nome; scrivi(!v || / $/.test(v) || /'$/.test(v) ? x : x.toLowerCase()); });
        }
        tasto('', () => { p.nome = p.nome.slice(0, -1); aggiorna(); }, 'tasto canc', 'ph-backspace');
        tasto(F.tasto_spazio, () => { if (p.nome && !/ $/.test(p.nome)) scrivi(' '); }, 'tasto spazio');
        tasto(F.tasto_avanti, () => { p.campo = 'tel'; aggiorna(true); }, 'tasto avanti', 'ph-arrow-right');
      }
      function aggiorna(nuovaTastiera) {
        for (const k of ['nome', 'tel']) { btn[k].classList.toggle('on', p.campo === k); btn[k].querySelector('b').textContent = p[k]; }
        if (nuovaTastiera || !tast.childElementCount) tastiera();
        consenso.classList.toggle('on', p.privacy);
        consenso.querySelector('i').className = `ph ${p.privacy ? 'ph-check-square' : 'ph-square'}`;
        invia.disabled = !valido();
      }
      aggiorna(true);
    }

    if (p.passo === 'fatto') {
      const fatto = el('div', 'fatto');
      fatto.append(el('i', 'ph ph-check-circle segno-ok'), el('h3', 'flusso-titolo', F.fatto_titolo), el('p', 'riassunto', `${tv.n} · ${nomeGiorno(p.g, true)}, ${p.ora}`));
      const wa = el('div', 'wa');
      const testa = el('div', 'wa-testa'); testa.append(el('i', 'ph ph-whatsapp-logo'), el('span', null, F.messaggio_intro));
      const bolla = el('div', 'wa-bolla', riempi(F.messaggio, { persone: RISTORANTE.tavoli[p.s].persone, giorno: dataEstesa(p.g), ora: p.ora }));
      const adesso = new Date();
      bolla.appendChild(el('time', null, `${String(adesso.getHours()).padStart(2, '0')}:${String(adesso.getMinutes()).padStart(2, '0')}`));
      wa.append(testa, bolla);
      const fine = bottone('primario', F.fine, 'ph-check');
      fine.addEventListener('click', () => { nuovaPrenotazione(); disegnaPrenota(); });
      fatto.append(wa, el('p', 'flusso-sotto', F.promemoria), fine);
      boxP.appendChild(fatto);
      // nome e telefono non servono più: si cancellano subito
      p.nome = ''; p.tel = ''; p.privacy = false;
      dopo('p', 30000, () => { nuovaPrenotazione(); disegnaPrenota(); });
    }
  }

  nuovoOrdine(); nuovaPrenotazione();
  return {
    // nuova prova da zero: ordine vuoto, tavolo sparecchiato, dati cancellati
    reimposta() { nuovoOrdine(); nuovaPrenotazione(); disegnaOrdine(); disegnaPrenota(); },
  };
}
