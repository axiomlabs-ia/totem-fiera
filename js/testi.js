// Testi visibili: scritti da Gemini 4 Argon il 04/12/2026 (originale in docs/testi-argon-2026-12-04.json).
// Settore farmaceutico (prenota e ritira) riscritto da Argon il 04/12/2026: docs/testi-argon-farmacia-2026-12-04.json.
// Automotive e architettura riscritti da Argon il 04/12/2026: docs/testi-argon-auto-casa-2026-12-04.json.
// Per cambiarli: rigenerare con Argon, non riscrivere a mano.
export default {
 "attesa_titolo": "Non è un video",
 "attesa_frase": "Mostra i vostri prodotti in 3D, risponde ai clienti, raccoglie richieste ordinate.",
 "attesa_tocca": "Toccate per provare",
 "scelta_titolo": "Scegliete il vostro settore",
 "scelta_frase": "Vedete in dieci secondi cosa può fare nella vostra azienda.",
 "tab_mostra": "Modello",
 "tab_risponde": "Risposte",
 "tab_raccoglie": "Contatto",
 "ruota_invito": "Ruotate il pezzo col dito",
 "assistente_intro": "Rispondo alle domande usando solo i manuali, i listini e le schede approvate dall'azienda.",
 "assistente_nota": "Esempio dimostrativo su un'azienda inventata.",
 "qr_titolo": "Provatelo sui vostri prodotti",
 "qr_frase": "Inquadrate il codice col telefono. Vi ricontattiamo per preparare una prova sul vostro catalogo.",
 "qr_privacy": "Inviate i dati dal vostro telefono, con il vostro consenso. Nessun dato personale resta su questo totem.",
 "torna": "Cambia settore",
 "fine_titolo": "Immaginatelo con i vostri prodotti",
 "settori": [
  {
   "id": "farmaceutico",
   "nome": "Farmaceutico",
   "titolo": "Prenotazioni e ritiri in farmacia",
   "frase": "Provate a prenotare un servizio o a ritirare un ordine presso la Farmacia Velari.",
   "domande": [
    {
     "d": "Quali sono gli orari e i turni della farmacia?",
     "r": "La Farmacia Velari è aperta dal lunedì al sabato dalle 8:30 alle 19:30 con orario continuato. La bacheca con le farmacie di turno notturno e festivo si trova accanto all'ingresso."
    },
    {
     "d": "Serve la ricetta per l'elettrocardiogramma?",
     "r": "Per l'elettrocardiogramma e per l'holter pressorio non serve la prescrizione medica, salvo richieste specifiche del vostro medico. Potete prenotare il giorno e l'ora direttamente da questo schermo."
    },
    {
     "d": "Che cosa posso prendere per il mal di gola?",
     "r": "Questo assistente fornisce solo informazioni sui servizi e sugli orari della farmacia. Per consigli sui farmaci o su un disturbo, rivolgetevi ai farmacisti presenti al banco."
    }
   ]
  },
  {
   "id": "metallurgico",
   "nome": "Metallurgico",
   "titolo": "Misure, finiture e certificati",
   "frase": "Fa configurare il pezzo allo stand e invia richieste complete all'ufficio tecnico.",
   "controlli": {
    "c1": "Finitura",
    "c2": "Misura flangia"
   },
   "usi": [
    {
     "t": "Configuratore allo stand",
     "d": "Il cliente ruota il pezzo, cambia finitura e verifica subito le misure."
    },
    {
     "t": "Richiesta di preventivo",
     "d": "Raccoglie codice, quantità e misure scelte, già pronti per i commerciali."
    },
    {
     "t": "Reception di stabilimento",
     "d": "Accoglie clienti e trasportatori e indirizza le richieste all'ufficio giusto."
    }
   ],
   "domande": [
    {
     "d": "In quanto tempo consegnate la flangia DN100 PN16 inox?",
     "r": "La flangia DN100 PN16 in acciaio inox 316L di Officine Brenta è disponibile con consegna in 5 giorni lavorativi."
    },
    {
     "d": "Il certificato del materiale è incluso nella fornitura?",
     "r": "Sì, il certificato 3.1 secondo la norma EN 10204 è incluso nella fornitura della flangia."
    },
    {
     "d": "Realizzate anche una misura fuori catalogo?",
     "r": "Sì. Se vi serve una misura fuori catalogo, preparo subito la richiesta con le quote che avete scelto qui sullo schermo e la invio direttamente all'ufficio tecnico di Officine Brenta."
    }
   ]
  },
  {
   "id": "automotive",
   "nome": "Automotive",
   "titolo": "Configuratore per auto in 3D",
   "frase": "Ruotate la vettura con il dito e scegliete colori, cerchi e dettagli di questo modello.",
   "usi": [
    {
     "t": "Concessionarie e showroom",
     "d": "Il cliente configura versioni e allestimenti anche quando l'auto non è esposta."
    },
    {
     "t": "Fiere e saloni",
     "d": "Mostrate l'intera gamma in poco spazio, senza portare tutti i modelli allo stand."
    },
    {
     "t": "Officine e gommisti",
     "d": "I clienti provano cerchi, pinze e dettagli sull'auto 3D prima del montaggio."
    }
   ],
   "domande": [
    {
     "d": "Dove si trova la sede di Ardea Motori?",
     "r": "Ardea Motori è in via delle Industrie 42 a Modena. Il salone è aperto dal lunedì al sabato dalle 9:00 alle 19:00."
    },
    {
     "d": "Quali tempi di consegna ha questo modello?",
     "r": "Per le vetture da ordinare con vernice metallizzata o opaca, Ardea Motori prevede la consegna in circa dieci settimane dall'ordine."
    },
    {
     "d": "Posso vedere dal vivo i colori degli interni?",
     "r": "Sì, nel salone di Ardea Motori è presente il campionario completo con i pellami e le cuciture disponibili per questa coupé."
    }
   ],
   "categorie": [
    "Carrozzeria",
    "Vernice",
    "Colore cerchi",
    "Pinze freni",
    "Interni",
    "Tetto",
    "Fari",
    "Portiere"
   ]
  },
  {
   "id": "industria",
   "nome": "Produzione industriale",
   "titolo": "Macchine, ricambi e manutenzione",
   "frase": "Apre la macchina in esploso per mostrare gli interni e gestire l'assistenza.",
   "controlli": {
    "c1": "Vista esplosa",
    "c2": "Velocità ingranaggi"
   },
   "usi": [
    {
     "t": "Macchine allo stand",
     "d": "Mostra meccanica interna e componenti senza portare tutta la linea in fiera."
    },
    {
     "t": "Linea in reparto",
     "d": "Dà agli operatori accesso rapido a manuali, esplosi e stato della linea."
    },
    {
     "t": "Assistenza e ricambi",
     "d": "Identifica il pezzo giusto e apre le chiamate tecniche senza errori."
    }
   ],
   "domande": [
    {
     "d": "Ogni quante ore va fatta la manutenzione del riduttore?",
     "r": "Per questo riduttore di Riduttori Saleri la manutenzione ordinaria è prevista ogni 2.000 ore di lavoro."
    },
    {
     "d": "Come trovo il codice esatto di un ricambio?",
     "r": "Benvenuti in Riduttori Saleri. Potete trovare il codice esatto del ricambio inquadrando la targhetta applicata direttamente sul vostro riduttore."
    },
    {
     "d": "Cosa faccio in caso di fermo macchina?",
     "r": "Per un fermo macchina apro subito la richiesta di intervento da qui e avviso direttamente il tecnico di turno."
    }
   ]
  },
  {
   "id": "vernici",
   "nome": "Vernici",
   "titolo": "Colori, finiture e resa",
   "frase": "Vi mostra colori e finiture con luce dinamica, risponde sui prodotti, raccoglie i preventivi.",
   "controlli": {
    "c1": "Colore",
    "c2": "Finitura"
   },
   "usi": [
    {
     "t": "Punto vendita",
     "d": "Aiuta applicatori e privati a scegliere finitura e ciclo di verniciatura."
    },
    {
     "t": "Stand in fiera",
     "d": "Mostra l'effetto di colori e finiture diverse sotto varie condizioni di luce."
    },
    {
     "t": "Preventivo per cantiere",
     "d": "Raccoglie metri quadri, supporto e finitura scelta per preparare l'offerta."
    }
   ],
   "domande": [
    {
     "d": "Qual è la resa dello smalto per esterni?",
     "r": "Lo smalto per esterni di Colorificio Aurelia ha una resa compresa tra 10 e 12 m² al litro per mano."
    },
    {
     "d": "Dopo quanto tempo posso dare la seconda mano?",
     "r": "La seconda mano di smalto per esterni si applica dopo 6 ore dalla prima."
    },
    {
     "d": "Potete riprodurre un colore partendo da un mio campione?",
     "r": "Sì. Per preparare un colore su campione è sufficiente portare il campione fisico direttamente al punto vendita."
    }
   ]
  },
  {
   "id": "architettura",
   "nome": "Architettura",
   "titolo": "Interni e finiture in 3D",
   "frase": "Girate il modello, provate i materiali del capitolato e cambiate la luce del sole.",
   "usi": [
    {
     "t": "Ufficio vendite cantieri",
     "d": "L'acquirente prova le finiture da capitolato sulla pianta prima della posa."
    },
    {
     "t": "Presentazione ai committenti",
     "d": "Architetti e costruttori mostrano volumi, arredi e luce naturale nelle varie ore."
    },
    {
     "t": "Showroom di materiali",
     "d": "I rivenditori di pavimenti e serramenti mostrano l'effetto dei prodotti posati."
    }
   ],
   "domande": [
    {
     "d": "Quali pavimenti sono inclusi nel capitolato?",
     "r": "Studio Lumen include nel capitolato base il gres effetto pietra e il parquet in rovere naturale o sbiancato per tutta la zona giorno."
    },
    {
     "d": "Come sono orientate le finestre del soggiorno?",
     "r": "Nel progetto Residenza Verde di Studio Lumen, le vetrate del soggiorno sono esposte a sud-ovest e ricevono luce diretta dal primo pomeriggio."
    },
    {
     "d": "Quando è prevista la consegna degli immobili?",
     "r": "La fine dei lavori del cantiere di Studio Lumen è fissata per ottobre del prossimo anno, con scelta delle finiture entro aprile."
    }
   ],
   "categorie": [
    "Ora del giorno",
    "Pavimento",
    "Pareti",
    "Infissi",
    "Facciata",
    "Divano",
    "Tetto"
   ]
  }
 ],
 "tab_prenota": "Prenota",
 "tab_ritira": "Ritira",
 "farmacia": {
  "passi": [
   "Servizio",
   "Orario",
   "Dati"
  ],
  "servizio_titolo": "Quale servizio volete prenotare?",
  "servizi": [
   {
    "n": "Misurazione pressione",
    "d": "Controllo in saletta riservata"
   },
   {
    "n": "Elettrocardiogramma",
    "d": "Registrazione del tracciato"
   },
   {
    "n": "Holter pressorio 24 ore",
    "d": "Applicazione dell'apparecchio"
   },
   {
    "n": "Vaccino antinfluenzale",
    "d": "Somministrazione in saletta"
   },
   {
    "n": "Glicemia e colesterolo",
    "d": "Prelievo capillare dal dito"
   },
   {
    "n": "Consulenza dermocosmetica",
    "d": "Colloquio dedicato alla pelle"
   }
  ],
  "quando_titolo": "Scegliete il giorno e l'ora",
  "oggi": "Oggi",
  "domani": "Domani",
  "liberi": "liberi",
  "dati_titolo": "Inserite i vostri recapiti",
  "campo_nome": "Nome e cognome",
  "campo_telefono": "Telefono",
  "tasto_spazio": "Spazio",
  "tasto_avanti": "Avanti",
  "consenso": "Acconsento all'uso dei dati per la gestione di questo appuntamento da parte della Farmacia Velari.",
  "nota_demo": "Questa è una prova: i dati inseriti non vengono salvati né inviati.",
  "invia": "Conferma prenotazione",
  "indietro": "Indietro",
  "fatto_titolo": "Prenotazione registrata",
  "messaggio_intro": "Anteprima del messaggio WhatsApp per il cliente:",
  "messaggio": "Farmacia Velari: la vostra prenotazione per {servizio} è confermata per {giorno} alle ore {ora}. Per modifiche o disdette potete rispondere a questo messaggio.",
  "promemoria": "Il giorno prima dell'appuntamento il cliente riceve un promemoria.",
  "fine": "Chiudi",
  "ritira_titolo": "Ritiro ordini in armadietto",
  "ritira_frase": "Scrivete il codice di 6 cifre che avete ricevuto per messaggio.",
  "prova": "Inserisci codice di prova",
  "apri": "Conferma",
  "verifico": "Verifica del codice...",
  "pronto_titolo": "Sportello {n} aperto",
  "pronto_frase": "Potete ritirare il vostro ordine dall'armadietto e richiudere lo sportello.",
  "pronto_ordine": "Ordine di prova: 2 prodotti, importo già saldato.",
  "ritirato": "Ordine ritirato",
  "errore": "Codice non trovato. Controllate il messaggio oppure rivolgetevi al banco."
 }
};
