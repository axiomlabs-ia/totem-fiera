// Scheda «Pizza» del ristorante: si scelgono gli ingredienti, cadono sulla pizza 3D, poi si inforna.
// Il nome della pizza si riconosce dagli ingredienti; il conto segue il listino in config.js. Niente rete, niente salvataggi.
import { PIZZA } from './config.js';

const euro = c => `${Math.floor(c / 100)},${String(c % 100).padStart(2, '0')} €`;
function el(tag, cls, testo) { const e = document.createElement(tag); if (cls) e.className = cls; if (testo != null) e.textContent = testo; return e; }

// nome della pizza dagli ingredienti messi (il basilico non cambia il nome)
export function nomePizza(c) {
  const ha = id => (c[id] || 0) > 0;
  const solo = (...ids) => Object.keys(c).every(k => !ha(k) || ids.includes(k) || k === 'basilico');
  if (!Object.keys(c).some(ha)) return 'vuota';
  if (ha('pomodoro') && ha('mozzarella') && ha('salame') && solo('pomodoro', 'mozzarella', 'salame')) return 'diavola';
  if (ha('pomodoro') && ha('mozzarella') && ha('funghi') && solo('pomodoro', 'mozzarella', 'funghi')) return 'funghi';
  if (ha('mozzarella') && ha('crudo') && ha('rucola') && solo('pomodoro', 'mozzarella', 'crudo', 'rucola')) return 'crudo';
  if (ha('pomodoro') && ha('mozzarella') && solo('pomodoro', 'mozzarella')) return 'margherita';
  if (ha('pomodoro') && solo('pomodoro')) return 'rossa';
  if (ha('mozzarella') && solo('mozzarella')) return 'bianca';
  return 'casa';
}
export const prezzoPizza = c => PIZZA.base + PIZZA.ingredienti.reduce((t, i) => t + ((c[i.id] || 0) > 0 ? i.prezzo : 0), 0);

export function creaPizza({ testi: F, modello }) {
  const box = document.getElementById('pizza');
  const pz = modello.pizza;
  const mini = pz.miniature();
  let scelto = null, gen = 0, avviso = '';

  box.textContent = '';
  box.append(el('h3', 'flusso-titolo', F.titolo), el('p', 'flusso-sotto', F.frase));
  const griglia = el('div', 'ingr-griglia');
  const bottoni = PIZZA.ingredienti.map((ing, i) => {
    const b = el('button', 'ingr'); b.type = 'button';
    const img = el('img'); img.src = mini[ing.id]; img.alt = '';
    const t = el('span', 'ingr-testo'); t.append(el('b', null, F.ingredienti[i].n), el('small', null, F.ingredienti[i].d));
    b.append(img, t, el('span', 'ingr-prezzo', `+${euro(ing.prezzo)}`));
    b.addEventListener('click', () => {
      if (pz.stato().inForno) return;
      scelto = ing.id; pz.scegli(ing.id);
      if (!pz.aggiungi(ing.id)) avviso = F.pieno;
      else avviso = '';
      aggiorna();
    });
    griglia.appendChild(b);
    return [ing.id, b];
  });
  const stato = el('div', 'pizza-stato');
  const nome = el('span', 'pizza-nome'); nome.append(el('small', null, F.nome_etichetta), el('b'));
  const tot = el('span', 'totale'); tot.append(el('small', null, F.totale), el('b'));
  stato.append(nome, tot);
  const nota = el('small', 'flusso-nota');
  const piede = el('div', 'flusso-piede');
  const ricomincia = el('button', 'ghost'); ricomincia.type = 'button'; ricomincia.append(el('i', 'ph ph-arrow-counter-clockwise'), el('span', null, F.ricomincia));
  const inforna = el('button', 'primario'); inforna.type = 'button'; inforna.append(el('i', 'ph ph-fire'), el('span'));
  piede.append(ricomincia, inforna);
  box.append(griglia, stato, nota, piede);

  ricomincia.addEventListener('click', () => { pz.reimposta(); scelto = null; pz.scegli(null); avviso = ''; gen++; aggiorna(); });
  inforna.addEventListener('click', () => {
    const s = pz.stato();
    if (s.cotta) { ricomincia.click(); return; }
    const g = gen;
    if (pz.inforna(() => { if (g === gen) aggiorna(); })) aggiorna();
  });
  pz.onCambio = () => { avviso = ''; aggiorna(); };

  function aggiorna() {
    const s = pz.stato();
    for (const [id, b] of bottoni) {
      b.classList.toggle('on', (s.conta[id] || 0) > 0);
      b.classList.toggle('scelto', id === scelto);
      b.disabled = s.inForno;
    }
    nome.querySelector('b').textContent = F.nomi[nomePizza(s.conta)];
    tot.querySelector('b').textContent = euro(prezzoPizza(s.conta));
    const vuota = nomePizza(s.conta) === 'vuota';
    inforna.querySelector('span').textContent = s.inForno ? F.in_forno : s.cotta ? F.nuova : F.inforna;
    inforna.querySelector('i').className = `ph ${s.cotta && !s.inForno ? 'ph-plus' : 'ph-fire'}`;
    inforna.disabled = s.inForno || (vuota && !s.cotta);
    ricomincia.disabled = s.inForno || (vuota && !s.cotta);
    ricomincia.style.visibility = s.cotta && !s.inForno ? 'hidden' : ''; // dopo il forno basta «Nuova pizza»
    nota.textContent = avviso || (s.inForno ? F.nota_forno : s.cotta ? F.nota_cotta : scelto ? F.nota_dito : F.nota);
    nota.classList.toggle('avviso', !!avviso);
  }

  return {
    // pizza nuova: niente ingredienti, impasto crudo
    reimposta() { gen++; pz.reimposta(); scelto = null; pz.scegli(null); avviso = ''; aggiorna(); },
  };
}
