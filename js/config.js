// Impostazioni del totem e dati tecnici dei comandi (nomi di colori e finiture).
// I testi da leggere sono in testi.js (scritti da Argon).
export const CONFIG = {
  // dove porta il codice QR: per ora il modulo contatti del sito, con il settore scelto
  qr: (settore) => `https://www.axiom-labs.it/?da=fiera-totem&settore=${settore}#contatti`,
  attesaDopo: 75, // secondi senza tocchi prima di tornare alla schermata di attesa
  giroAttesa: 6.5, // secondi per ogni oggetto nella schermata di attesa
  scritteFantasma: {
    farmaceutico: 'FARMA', metallurgico: 'METALLO', automotive: 'AUTO',
    industria: 'INDUSTRIA', vernici: 'VERNICI', architettura: 'ARCHITETTURA',
  },
};

// schede di ogni settore (la prima si apre per prima); chi non è qui ha Modello, Risposte, Contatto
export const SCHEDE = {
  farmaceutico: ['prenota', 'ritira', 'risponde', 'raccoglie'],
};
export const ICONE_SCHEDE = { mostra: 'ph-cube', prenota: 'ph-calendar-plus', ritira: 'ph-package', risponde: 'ph-chat-circle-text', raccoglie: 'ph-qr-code' };

// farmacia simulata: servizi (i nomi sono in testi.js), orari, codice di prova del ritiro
export const FARMACIA = {
  servizi: [
    { icona: 'ph-gauge', minuti: 10 }, { icona: 'ph-heartbeat', minuti: 20 }, { icona: 'ph-timer', minuti: 15 },
    { icona: 'ph-syringe', minuti: 15 }, { icona: 'ph-drop', minuti: 15 }, { icona: 'ph-sparkle', minuti: 30 },
  ],
  // ogni mezz'ora, orario continuato come dice l'assistente (8:30-19:30)
  orari: ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
    '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00', '18:30'],
  codice: '482157',
  sportello: 8,
};

// comandi di ogni settore: c1 e c2 hanno l'etichetta scritta da Argon in testi.js
export const COMANDI = {
  metallurgico: {
    c1: { tipo: 'scelta', azione: 'finitura', valori: [
      { v: 'grezzo', n: 'Grezzo' }, { v: 'inox', n: 'Inox spazzolato' }, { v: 'zincato', n: 'Zincato' }, { v: 'verniciato', n: 'Verniciato' } ], iniziale: 'inox' },
    c2: { tipo: 'scelta', azione: 'misura', valori: [
      { v: .8, n: 'DN50' }, { v: 1, n: 'DN100' }, { v: 1.18, n: 'DN150' } ], iniziale: 1 },
  },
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
  industria: {
    c1: { tipo: 'cursore', azione: 'esploso', min: 0, max: 1, passo: .01, iniziale: .35, mostra: v => `${Math.round(v * 100)}%` },
    c2: { tipo: 'cursore', azione: 'velocita', min: 0, max: 1, passo: .01, iniziale: .5, mostra: v => `${Math.round(v * 100)}%` },
  },
  vernici: {
    c1: { tipo: 'colori', azione: 'colore', valori: [
      { v: '#c1121c', n: 'RAL 3020' }, { v: '#0e4c92', n: 'RAL 5010' }, { v: '#383e42', n: 'RAL 7016' },
      { v: '#f7b500', n: 'RAL 1023' }, { v: '#48a43f', n: 'RAL 6018' }, { v: '#f1ece1', n: 'RAL 9010' } ] },
    c2: { tipo: 'scelta', azione: 'finitura', valori: [
      { v: 'opaca', n: 'Opaca' }, { v: 'satinata', n: 'Satinata' }, { v: 'lucida', n: 'Lucida' }, { v: 'metallizzata', n: 'Metallizzata' } ], iniziale: 'lucida' },
  },
  architettura: { parti: [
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
  farmaceutico: ['Orari e turni della farmacia', 'Listino dei servizi', 'Regole dell\'assistente'],
  metallurgico: ['Listino flange 2026', 'Schede certificati', 'Procedura richieste speciali'],
  automotive: ['Scheda concessionaria', 'Tempi di consegna 2026', 'Campionario interni'],
  industria: ['Manuale di manutenzione', 'Catalogo ricambi', 'Procedura fermo macchina'],
  vernici: ['Scheda tecnica smalto esterni', 'Scheda tecnica smalto esterni', 'Servizio tintometrico'],
  architettura: ['Capitolato del progetto', 'Tavole di progetto', 'Cronoprogramma lavori'],
};
