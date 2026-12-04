// Farmacia simulata: prenotazione di un servizio e ritiro con codice (come il totem dello studio osteopatico).
// Tutto resta in memoria nella pagina: niente rete, niente salvataggi. Nome e telefono si cancellano a fine prova.
import { FARMACIA } from './config.js';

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

// orari occupati: finti ma sempre uguali per lo stesso giorno e servizio, così la prova sembra un'agenda vera
function occupato(data, ora, servizio) {
  let h = 7;
  for (const c of `${data.toDateString()}|${ora}|${servizio}`) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 3 === 0;
}

export function creaFarmacia({ testi: F, armadietto, alSportello }) {
  const boxP = document.getElementById('prenota');
  const boxR = document.getElementById('ritira');
  // un contatore per flusso: ogni nuovo disegno annulla solo i timer del proprio flusso (Prenota non blocca Ritiro)
  const gen = { p: 0, r: 0 };
  const dopo = (k, ms, fn) => { const g = gen[k]; setTimeout(() => { if (g === gen[k]) fn(); }, ms); };

  /* ---------------- PRENOTAZIONE ---------------- */
  let p;
  const nuovaPrenotazione = () => { p = { passo: 'servizio', s: null, g: null, ora: null, nome: '', tel: '', campo: 'nome', privacy: false }; };

  function giorni() {
    // i prossimi 5 giorni di apertura (domenica chiuso); oggi solo se restano orari dopo almeno 30 minuti
    const out = [], oggi = new Date(), adesso = oggi.getHours() * 60 + oggi.getMinutes();
    for (let k = 0; out.length < 5 && k < 10; k++) {
      const d = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate() + k);
      if (d.getDay() === 0) continue;
      const orari = FARMACIA.orari.map(o => ({ o, libero: !occupato(d, o, p.s) && (k > 0 || minuti(o) > adesso + 30) }));
      if (k === 0 && !orari.some(x => x.libero)) continue;
      out.push({ d, k, orari });
    }
    return out;
  }
  const dataEstesa = x => `${GIORNI[x.d.getDay()]} ${x.d.getDate()} ${MESI[x.d.getMonth()]}`;
  const nomeGiorno = (x, lungo) => (x.k === 0 ? F.oggi : x.k === 1 ? F.domani
    : lungo ? `${GIORNI[x.d.getDay()]} ${x.d.getDate()} ${MESI[x.d.getMonth()]}` : `${GIORNI_B[x.d.getDay()]} ${x.d.getDate()}`);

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
    const tv = p.s != null ? F.servizi[p.s] : null;

    if (p.passo === 'servizio') {
      boxP.append(passi(0), el('h3', 'flusso-titolo', F.servizio_titolo));
      const lista = el('div', 'serv-lista');
      FARMACIA.servizi.forEach((s, i) => {
        const b = bottone('serv');
        b.append(el('i', `ph ${s.icona}`));
        const t = el('span'); t.append(el('b', null, F.servizi[i].n), el('small', null, `${s.minuti} min · ${F.servizi[i].d}`));
        b.append(t);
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
        const b = bottone('giorno'); b.append(el('b', null, nomeGiorno(x)), el('small', null, `${x.orari.filter(o => o.libero).length} ${F.liberi}`));
        b.addEventListener('click', () => scegli(i)); riga.appendChild(b);
      });
      boxP.append(riga, ore, piede(() => vai('servizio')));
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
      const giorno = nomeGiorno(p.g, true);
      const fatto = el('div', 'fatto');
      fatto.append(el('i', 'ph ph-check-circle segno-ok'), el('h3', 'flusso-titolo', F.fatto_titolo), el('p', 'riassunto', `${tv.n} · ${giorno}, ${p.ora}`));
      const wa = el('div', 'wa');
      const testa = el('div', 'wa-testa'); testa.append(el('i', 'ph ph-whatsapp-logo'), el('span', null, F.messaggio_intro));
      const bolla = el('div', 'wa-bolla', riempi(F.messaggio, { servizio: tv.n.toLowerCase(), giorno: dataEstesa(p.g), ora: p.ora }));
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

  /* ---------------- RITIRO ---------------- */
  let r;
  const nuovoRitiro = () => { r = { codice: '', stato: 'inserisci' }; };

  function disegnaRitiro() {
    gen.r++;
    boxR.textContent = '';
    boxR.dataset.stato = r.stato;
    armadietto.schermo?.(r.codice, r.stato);

    if (r.stato === 'aperto') {
      const c = el('div', 'aperto');
      c.append(el('span', 'luce'), el('h3', 'flusso-titolo', riempi(F.pronto_titolo, { n: FARMACIA.sportello })),
        el('p', 'flusso-sotto', F.pronto_frase), el('p', 'ordine', F.pronto_ordine));
      const fine = bottone('primario', F.ritirato, 'ph-check');
      const chiudi = () => { armadietto.fermo(); alSportello(false); nuovoRitiro(); disegnaRitiro(); };
      fine.addEventListener('click', chiudi);
      c.appendChild(fine); boxR.appendChild(c);
      dopo('r', 30000, chiudi);
      return;
    }

    boxR.append(el('h3', 'flusso-titolo', F.ritira_titolo), el('p', 'flusso-sotto', F.ritira_frase));
    const cifre = el('div', 'cifre');
    for (let i = 0; i < 6; i++) cifre.appendChild(el('span', i === r.codice.length ? 'on' : '', r.codice[i] || ''));
    const msg = el('p', `msg ${r.stato}`, r.stato === 'errore' ? F.errore : r.stato === 'verifico' ? F.verifico : '');
    const tp = el('div', 'tastierino');
    const fermo = r.stato === 'verifico' || r.stato === 'prova';
    const metti = x => { if (r.codice.length < 6) { r.codice += x; if (r.stato === 'errore') r.stato = 'inserisci'; disegnaRitiro(); } };
    for (const x of '123456789') { const b = bottone('tasto', x); b.disabled = fermo; b.addEventListener('click', () => metti(x)); tp.appendChild(b); }
    const canc = bottone('tasto canc', '', 'ph-backspace'); canc.setAttribute('aria-label', 'Cancella'); canc.disabled = fermo;
    canc.addEventListener('click', () => { r.codice = r.codice.slice(0, -1); disegnaRitiro(); });
    const zero = bottone('tasto', '0'); zero.disabled = fermo; zero.addEventListener('click', () => metti('0'));
    const apri = bottone('tasto apri', F.apri, 'ph-lock-key-open'); apri.disabled = fermo || r.codice.length < 6;
    if (r.codice.length === 6 && r.stato === 'inserisci') apri.classList.add('chiama');
    apri.addEventListener('click', () => {
      r.stato = 'verifico'; disegnaRitiro();
      dopo('r', 1100, () => {
        if (r.codice === FARMACIA.codice) { r.stato = 'aperto'; armadietto.apri(FARMACIA.sportello); alSportello(true); }
        else { r.stato = 'errore'; r.codice = ''; }
        disegnaRitiro();
      });
    });
    tp.append(canc, zero, apri);
    const prova = bottone('ghost prova', F.prova, 'ph-chat-circle-text'); prova.disabled = fermo;
    prova.addEventListener('click', () => {
      // scrive il codice di prova una cifra alla volta, poi lascia premere «Apri» a chi prova
      r.codice = ''; r.stato = 'prova'; disegnaRitiro();
      // ogni cifra ridisegna (e annulla i timer vecchi), quindi la successiva si programma dopo il disegno
      const prossima = () => dopo('r', 170, () => {
        r.codice += FARMACIA.codice[r.codice.length];
        if (r.codice.length === 6) r.stato = 'inserisci';
        disegnaRitiro();
        if (r.codice.length < 6) prossima();
      });
      prossima();
    });
    boxR.append(cifre, msg, tp, prova);
  }

  nuovaPrenotazione(); nuovoRitiro();
  return {
    // nuova prova da zero: dati cancellati, sportelli chiusi
    reimposta() { nuovaPrenotazione(); nuovoRitiro(); disegnaPrenota(); disegnaRitiro(); },
  };
}
