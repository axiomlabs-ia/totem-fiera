// Impostazioni del totem e dati tecnici dei comandi (nomi di colori e finiture).
// I testi da leggere sono in testi.js (scritti da Argon).
export const CONFIG = {
  // dove porta il codice QR: per ora il modulo contatti del sito, con il settore scelto
  qr: (settore) => `https://www.axiom-labs.it/?da=fiera-totem&settore=${settore}#contatti`,
  attesaDopo: 75, // secondi senza tocchi prima di tornare alla schermata di attesa
  giroAttesa: 6.5, // secondi per ogni oggetto nella schermata di attesa
  scritteFantasma: {
    farmaceutico: 'FARMA', automotive: 'AUTO',
    industria: 'METALMECCANICA', vernici: 'VERNICI', architettura: 'IMMOBILIARE', ristorazione: 'RISTORANTE',
  },
};

// schede di ogni settore (la prima si apre per prima); chi non è qui ha solo il Modello.
// Risposte e Contatto tolte l'08/12/2026: allo stand c'è sempre una persona (i pannelli restano in index.html, spenti).
export const SCHEDE = {
  farmaceutico: ['mostra', 'espositore'],
  ristorazione: ['pizza', 'prenota'], // Ordina tolta l'08/12/2026 (Stefano): il pannello resta in index.html, spento
};
export const ICONE_SCHEDE = { pizza: 'ph-pizza', mostra: 'ph-cube', ordina: 'ph-fork-knife', espositore: 'ph-storefront', prenota: 'ph-calendar-plus', risponde: 'ph-chat-circle-text', raccoglie: 'ph-qr-code' };

// pizza da comporre (scheda Pizza): prezzi in centesimi, nomi in testi.js (pizza.ingredienti, stesso ordine)
export const PIZZA = {
  base: 450,
  ingredienti: [
    { id: 'pomodoro', prezzo: 100 }, { id: 'mozzarella', prezzo: 150 }, { id: 'basilico', prezzo: 50 }, { id: 'salame', prezzo: 200 },
    { id: 'funghi', prezzo: 150 }, { id: 'olive', prezzo: 100 }, { id: 'crudo', prezzo: 300 }, { id: 'rucola', prezzo: 100 },
  ],
};

// ristorante simulato: menu (nomi in testi.js, prezzi in centesimi), tavoli, orari, giorno di chiusura (1 = lunedì)
// id del menu = piatti del tavolo 3D in scena.js (PIATTI)
export const RISTORANTE = {
  menu: [
    { id: 'tagliere', icona: 'ph-cheese', prezzo: 1400 },
    { id: 'pane', icona: 'ph-bread', prezzo: 350 },
    { id: 'croissant', icona: 'ph-cookie', prezzo: 250 },
    { id: 'carote', icona: 'ph-carrot', prezzo: 550 },
    { id: 'fragole', icona: 'ph-cake', prezzo: 650 },
    { id: 'te', icona: 'ph-coffee', prezzo: 450 },
    { id: 'vino', icona: 'ph-wine', prezzo: 2200 },
  ],
  tavoli: [
    { icona: 'ph-user', persone: 2 }, { icona: 'ph-users', persone: 4 },
    { icona: 'ph-users-three', persone: 6 }, { icona: 'ph-users-four', persone: 8 },
  ],
  orari: ['12:00', '12:30', '13:00', '13:30', '14:00', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30', '22:00'],
  chiuso: 1,
  tavolo: 5,
  numeroOrdine: 27,
};

// espositore farmaceutico simulato: strutture e confezioni (nomi in testi.js), prezzi di esempio in centesimi, IVA esclusa
// id dei prodotti = formati del modello 3D in scena.js; posti = ripiani × 5
export const ESPOSITORE = {
  strutture: [
    { id: 'banco', icona: 'ph-squares-four', posti: 15, prezzo: 8500 },
    { id: 'terra', icona: 'ph-storefront', posti: 25, prezzo: 21000 },
  ],
  prodotti: [
    { id: 'scatola', icona: 'ph-package', prezzo: 640 },
    { id: 'flacone', icona: 'ph-flask', prezzo: 520 },
    { id: 'tubetto', icona: 'ph-drop', prezzo: 480 },
    { id: 'blister', icona: 'ph-pill', prezzo: 290 },
  ],
};

// comandi di ogni settore: c1 e c2 hanno l'etichetta scritta da Argon in testi.js
export const COMANDI = {
  // catalogo del produttore: le etichette delle categorie sono in testi.js (categorie)
  farmaceutico: { parti: [
    { tipo: 'scelta', azione: 'formato', valori: [{ v: 'scatola', n: 'Scatola' }, { v: 'flacone', n: 'Flacone' }, { v: 'tubetto', n: 'Tubetto' }, { v: 'blister', n: 'Blister' }] },
    { tipo: 'colori', azione: 'colore', valori: [{ v: '#1d5fbf', n: 'Blu' }, { v: '#0f9b7a', n: 'Verde acqua' }, { v: '#e07a1f', n: 'Arancio' }, { v: '#7a3fb0', n: 'Viola' }, { v: '#c4234a', n: 'Rosso' }, { v: '#1f2a44', n: 'Blu notte' }, { v: '#c99a2e', n: 'Oro' }] },
    { tipo: 'scelta', azione: 'disegno', valori: [{ v: 'onda', n: 'Onda' }, { v: 'fasce', n: 'Fasce' }, { v: 'cerchi', n: 'Cerchi' }, { v: 'pieno', n: 'Tinta piena' }] },
    { tipo: 'colori', azione: 'fondo', valori: [{ v: '#f7f8f6', n: 'Bianco' }, { v: '#efe6d2', n: 'Avorio' }, { v: '#dfe7ec', n: 'Grigio perla' }, { v: '#2b2f36', n: 'Antracite' }] },
    { tipo: 'scelta', azione: 'compressa', valori: [{ v: 'tonda', n: 'Tonda' }, { v: 'ovale', n: 'Ovale' }, { v: 'capsula', n: 'Capsula' }] },
    { tipo: 'scelta', azione: 'confezione', valori: [{ v: 'chiusa', n: 'Chiusa' }, { v: 'aperta', n: 'Aperta' }] },
  ] },
  // configuratore a categorie: le etichette delle categorie sono in testi.js (categorie), i nomi delle opzioni qui
  automotive: { parti: [
    { tipo: 'colori', azione: 'colore', valori: [
      { v: '#c1121c', n: 'Rosso' }, { v: '#f2b705', n: 'Giallo' }, { v: '#0b6e4f', n: 'Verde' },
      { v: '#1d4ed8', n: 'Blu' }, { v: '#16181b', n: 'Nero' }, { v: '#c9ccd1', n: 'Argento' }, { v: '#f1f1ee', n: 'Bianco' } ] },
    { tipo: 'scelta', azione: 'finitura', valori: [{ v: 'lucida', n: 'Lucida' }, { v: 'metallizzata', n: 'Metallizzata' }, { v: 'opaca', n: 'Opaca' }] },
    { tipo: 'colori', azione: 'coloreCerchi', valori: [{ v: '#c9ccd1', n: 'Argento' }, { v: '#1a1c1f', n: 'Nero' }, { v: '#a77b45', n: 'Bronzo' }, { v: '#6d7279', n: 'Titanio' }] },
    { tipo: 'colori', azione: 'pinze', valori: [{ v: '#f2b705', n: 'Giallo' }, { v: '#c1121c', n: 'Rosso' }, { v: '#1d4ed8', n: 'Blu' }, { v: '#16181b', n: 'Nero' }, { v: '#00b67f', n: 'Verde' }] },
    { tipo: 'colori', azione: 'interni', valori: [{ v: '#1b1b1d', n: 'Nero' }, { v: '#8a4b22', n: 'Cuoio' }, { v: '#e3d6bd', n: 'Crema' }, { v: '#8e1b1b', n: 'Rosso' }] },
    { tipo: 'scelta', azione: 'tetto', valori: [{ v: 'tinta', n: 'In tinta' }, { v: 'nero', n: 'Nero' }, { v: 'vetro', n: 'Vetro' }], iniziale: 'nero' },
    { tipo: 'scelta', azione: 'luci', valori: [{ v: 'spente', n: 'Spenti' }, { v: 'accese', n: 'Accesi' }] },
    { tipo: 'scelta', azione: 'porte', valori: [{ v: 'chiuse', n: 'Chiuse' }, { v: 'aperte', n: 'Aperte' }] },
  ] },
  // metalmeccanica e industria (unito al metallurgico l'08/12/2026): catalogo di macchine che lavorano e si aprono
  // insieme: tutti i comandi visibili insieme, senza la fila delle categorie (richiesta dell'08/12/2026)
  industria: { insieme: true, parti: [
    { tipo: 'scelta', azione: 'macchina', valori: [
      { v: 'motore', n: 'Motore diesel' }, { v: 'cambio', n: 'Cambio' }, { v: 'ponte', n: 'Differenziale' },
      { v: 'cilindro', n: 'Cilindro' }, { v: 'turbo', n: 'Turbo' },
      { v: 'fotovoltaico', n: 'Pannello solare' }, { v: 'eolico', n: 'Eolico' } ] },
    { tipo: 'cursore', azione: 'esploso', mezza: true, min: 0, max: 1, passo: .01, iniziale: .35, mostra: v => `${Math.round(v * 100)}%` },
    { tipo: 'cursore', azione: 'velocita', mezza: true, min: 0, max: 1, passo: .01, iniziale: .5, mostra: v => `${Math.round(v * 100)}%` },
    { tipo: 'colori', azione: 'colore', valori: [
      { v: '#3d4248', n: 'Grafite' }, { v: '#d9a21b', n: 'Giallo cantiere' }, { v: '#1f4e8c', n: 'Blu' },
      { v: '#a3201f', n: 'Rosso' }, { v: '#2f6b3a', n: 'Verde' }, { v: '#c9ccd1', n: 'Grigio chiaro' } ] },
  ] },
  // vernici (rifatto l'08/12/2026): la vernice stesa su materiali veri, con il loro rilievo
  vernici: { insieme: true, parti: [
    { tipo: 'scelta', azione: 'materiale', valori: [{ v: 'legno', n: 'Legno' }, { v: 'acciaio', n: 'Acciaio' }, { v: 'intonaco', n: 'Intonaco' }, { v: 'cemento', n: 'Cemento' }, { v: 'mattoni', n: 'Mattoni' }] },
    { tipo: 'scelta', azione: 'finitura', valori: [
      { v: 'opaca', n: 'Opaca' }, { v: 'satinata', n: 'Satinata' }, { v: 'lucida', n: 'Lucida' }, { v: 'metallizzata', n: 'Metallizzata' } ], iniziale: 'satinata' },
    { tipo: 'colori', azione: 'colore', mezza: true, valori: [
      { v: '#c1121c', n: 'RAL 3020' }, { v: '#0e4c92', n: 'RAL 5010' }, { v: '#383e42', n: 'RAL 7016' },
      { v: '#f7b500', n: 'RAL 1023' }, { v: '#48a43f', n: 'RAL 6018' }, { v: '#f1ece1', n: 'RAL 9010' } ] },
    { tipo: 'cursore', azione: 'stesura', mezza: true, min: 0, max: 1, passo: .01, iniziale: .55, mostra: v => `${Math.round(v * 100)}%` },
  ] },
  architettura: { parti: [
    // stanze da aggiungere dove si vuole attorno alla casa: la superficie si somma da sola (casa 47 m²)
    { tipo: 'stanze', mostra: mq => `${mq} m²`,
      valori: [{ v: 'camera', n: 'Camera' }, { v: 'cameretta', n: 'Cameretta' }, { v: 'bagno', n: 'Bagno' }, { v: 'studio', n: 'Studio' }, { v: 'lavanderia', n: 'Lavanderia' }, { v: 'armadi', n: 'Cabina armadio' }],
      vuoto: 'Aggiungete una stanza, poi spostatela dove volete.',
      nota: 'Trascinate una stanza per spostarla, toccatela per girarla.',
      pieno: 'Non c\'è più posto: togliete o spostate una stanza.' },
    // i mobili si trascinano col dito; dall'alto si vede la pianta
    { tipo: 'scelta', azione: 'vista', leggi: 'vistaAttuale', valori: [{ v: 'prospettiva', n: 'Prospettiva' }, { v: 'pianta', n: 'Dall\'alto' }],
      extra: { azione: 'riordina', n: 'Rimetti a posto', icona: 'ph-arrow-counter-clockwise' },
      nota: 'Trascinate un mobile per spostarlo, toccatelo per girarlo.' },
    { tipo: 'cursore', azione: 'ora', min: 6, max: 21, passo: .05, iniziale: 11, mostra: v => { const h = Math.floor(v), m = Math.round((v - h) * 60 / 15) * 15; return `${String(h + (m === 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; } },
    { tipo: 'scelta', azione: 'pavimento', valori: [{ v: 'rovere', n: 'Rovere' }, { v: 'cemento', n: 'Cemento' }, { v: 'marmo', n: 'Marmo' }, { v: 'cotto', n: 'Cotto' }] },
    { tipo: 'colori', azione: 'pareti', valori: [{ v: '#f1ede6', n: 'Bianco' }, { v: '#a9b8a0', n: 'Salvia' }, { v: '#c9805f', n: 'Terracotta' }, { v: '#2f4157', n: 'Blu notte' }, { v: '#d8c7a6', n: 'Sabbia' }] },
    { tipo: 'colori', azione: 'infissi', valori: [{ v: '#1c1f22', n: 'Nero' }, { v: '#8a5a35', n: 'Legno' }, { v: '#f2f2f0', n: 'Bianco' }, { v: '#7a5c3e', n: 'Bronzo' }] },
    { tipo: 'scelta', azione: 'facciata', valori: [{ v: 'intonaco', n: 'Intonaco' }, { v: 'mattoni', n: 'Mattoni' }, { v: 'legno', n: 'Legno' }] },
    { tipo: 'colori', azione: 'divano', valori: [{ v: '#7d8088', n: 'Grigio' }, { v: '#1f5a63', n: 'Ottanio' }, { v: '#c89b2c', n: 'Senape' }, { v: '#a4523a', n: 'Mattone' }, { v: '#e9e4da', n: 'Panna' }] },
    { tipo: 'scelta', azione: 'tetto', valori: [{ v: 'coppi', n: 'Coppi' }, { v: 'ardesia', n: 'Ardesia' }, { v: 'lamiera', n: 'Lamiera' }] },
  ] },
};

// documento da cui "viene" ogni risposta di esempio (mostrato sotto la risposta)
export const FONTI = {
  farmaceutico: ["Catalogo linea integratori 2026", "Guida area riservata clienti", "Procedura espositori per farmacie"],
  automotive: ['Scheda concessionaria', 'Tempi di consegna 2026', 'Campionario interni'],
  industria: ["Manuale riduttori serie R", "Scheda tecnica pannello", "Procedura assistenza tecnica"],
  vernici: ["Guida all'applicazione", "Scheda tecnica smalto Aurelia", "Servizio colore su campione"],
  architettura: ["Planimetrie Residenza Verde", "Capitolato Residenza Verde", "Cronoprogramma cantiere"],
  ristorazione: ["Menu e allergeni", "Come raggiungerci", "Eventi e gruppi"],
};
