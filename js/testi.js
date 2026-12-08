// Testi visibili: scritti da Gemini 4 Argon il 04/12/2026 (originale in docs/testi-argon-2026-12-04.json).
// Settore farmaceutico (prenota e ritira) riscritto da Argon il 04/12/2026: docs/testi-argon-farmacia-2026-12-04.json.
// Automotive e architettura riscritti da Argon il 04/12/2026: docs/testi-argon-auto-casa-2026-12-04.json.
// Il 07/12/2026 (incontro con il cliente) farmaceutico per i produttori, metallurgico con il trapano, industria con fotovoltaico
// ed eolico, vernici su oggetti, immobiliare con le metrature e il settore ristorazione: testi scritti da Claude come riserva
// del copywriter perché il credito di Argon era finito (originale: docs/testi-riserva-claude-2026-12-07.json). Da rigenerare con Argon.
// L'08/12/2026 farmaceutico con catalogo dei formati ed espositore da configurare: ancora riserva Claude (credito Argon finito),
// originale in docs/testi-riserva-claude-2026-12-08.json. Da rigenerare con Argon.
// L'08/12/2026 metallurgico e produzione industriale uniti in «Metalmeccanica e industria» (catalogo di macchine con sezioni):
// titolo, frase e nomi delle sezioni ancora riserva Claude (credito Argon finito). Da rigenerare con Argon.
// Per cambiarli: rigenerare con Argon, non riscrivere a mano.
export default {
 "attesa_titolo": "Non è un video",
 "attesa_frase": "Toccate lo schermo: girate i prodotti in 3D e cambiate colori, finiture e formati.",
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
   "titolo": "Confezioni ed espositori in 3D",
   "frase": "Guardate i formati della linea da ogni lato e configurate l'espositore per la farmacia",
   "domande": [
    {
     "d": "In quali formati è disponibile la linea?",
     "r": "In quattro formati: scatola da 30 compresse, flacone da 150 ml, tubetto di crema da 50 ml e blister da 10 compresse. Per la farmacia ci sono due espositori: da banco con 15 posti e da terra con 25 posti."
    },
    {
     "d": "Dove trovo schede tecniche e foglietti illustrativi?",
     "r": "Sono nell'area riservata ai clienti, in formato PDF da scaricare. Se preferite una copia stampata, potete chiederla all'agente di zona."
    },
    {
     "d": "Come si ordina un espositore per una farmacia?",
     "r": "Configurate l'espositore nella scheda Espositore: struttura, confezioni e totale. Poi l'ufficio trade marketing vi ricontatta per definire tempi e quantità."
    }
   ],
   "usi": [
    {
     "t": "In fiera",
     "d": "Il visitatore sceglie formato e colore e apre la confezione sullo schermo"
    },
    {
     "t": "Informatori in visita",
     "d": "Sul tablet mostrano la linea e configurano l'espositore con il farmacista"
    },
    {
     "t": "Trade marketing",
     "d": "Si prepara con la farmacia l'espositore e si vede subito il totale"
    }
   ],
   "categorie": [
    "Formato",
    "Colore linea",
    "Disegno",
    "Fondo",
    "Compressa",
    "Confezione"
   ],
   "tab_mostra": "Catalogo",
   "tab_espositore": "Espositore"
  },
  {
   "id": "industria",
   "nome": "Metalmeccanica e industria",
   "titolo": "Le macchine aperte, sezione per sezione",
   "frase": "Scegliete la macchina, guardatela lavorare e aprite le sezioni con il cursore.",
   "usi": [
    {
     "t": "In fiera",
     "d": "Si vede l'interno del componente, che di solito resta chiuso nel carter."
    },
    {
     "t": "Formazione tecnici",
     "d": "I nuovi tecnici imparano come è montato il pezzo prima di toccarlo."
    },
    {
     "t": "Assistenza e ricambi",
     "d": "In vista esplosa si vede il montaggio; nelle Risposte si prepara la richiesta di intervento."
    }
   ],
   "domande": [
    {
     "d": "Ogni quanto va cambiato l'olio del riduttore?",
     "r": "Il primo cambio olio va fatto dopo 500 ore di lavoro, poi ogni 5000 ore o almeno una volta l'anno. Tipo e quantità di olio sono nel manuale del vostro modello."
    },
    {
     "d": "Come è fatto il pannello e cosa è garantito?",
     "r": "Dall'alto: vetro, incapsulante, celle, secondo strato di incapsulante e foglio posteriore. Intorno c'è la cornice, dietro la scatola di giunzione. Durata e condizioni della garanzia sono nella scheda tecnica del modello."
    },
    {
     "d": "Come chiedo un intervento in impianto?",
     "r": "Indicate impianto, modello e numero di serie del componente, e descrivete il problema. Preparo la richiesta per l'ufficio assistenza, che vi contatta per fissare l'intervento."
    }
   ],
   "categorie": [
    "Macchina",
    "Sezioni",
    "Funzionamento",
    "Colore carter"
   ],
   "sezioni": {
    "coperchio": "Coperchio punterie",
    "camme": "Albero a camme",
    "testata": "Testata",
    "pistoni": "Pistoni e bielle",
    "albero": "Albero motore",
    "volano": "Volano",
    "coppa": "Coppa dell'olio",
    "basamento": "Basamento",
    "coperchio_cambio": "Coperchio",
    "conduttore": "Ingranaggio conduttore",
    "condotto": "Ingranaggio condotto",
    "carter": "Carter",
    "trasmissione": "Pignone",
    "corona": "Corona",
    "satelliti": "Satelliti",
    "semiassi": "Semiasse",
    "mozzi": "Mozzo ruota",
    "scatola": "Scatola del ponte",
    "canna": "Canna",
    "pistone": "Pistone e guarnizioni",
    "stelo": "Stelo cromato",
    "testata_cil": "Testata",
    "fondello": "Fondello",
    "chiocciola_c": "Chiocciola compressore",
    "girante_c": "Girante compressore",
    "cuscinetti": "Corpo cuscinetti",
    "girante_t": "Girante turbina",
    "chiocciola_t": "Chiocciola turbina",
    "vetro": "Vetro",
    "celle": "Celle",
    "incapsulante": "Incapsulante",
    "posteriore": "Foglio posteriore",
    "cornice": "Cornice",
    "giunzione": "Scatola di giunzione",
    "pale": "Pale",
    "mozzo": "Mozzo",
    "navicella": "Navicella",
    "torre": "Torre",
    "iniettori": "Iniettori",
    "scarico": "Collettore di scarico",
    "intermedio": "Albero intermedio",
    "cuscinetti_c": "Cuscinetti a sfere",
    "tubi": "Tubi idraulici",
    "attuatore": "Valvola wastegate"
   }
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
   "id": "vernici",
   "nome": "Vernici",
   "titolo": "La vernice sul materiale vero",
   "frase": "Scegliete il materiale, la finitura e il colore RAL, poi stendete la vernice con il cursore e guardate come copre.",
   "usi": [
    {
     "t": "In negozio",
     "d": "Il cliente vede il colore sul suo tipo di oggetto prima di farlo preparare."
    },
    {
     "t": "Rivenditori",
     "d": "Al posto della mazzetta di carta, colore e finitura sotto una luce che cambia."
    },
    {
     "t": "In fiera",
     "d": "Tutta la gamma RAL in uno schermo, senza pannelli campione."
    }
   ],
   "domande": [
    {
     "d": "Su quali superfici si applica lo smalto?",
     "r": "Lo smalto Aurelia si applica su legno, ferro e metalli trattati con il fondo adatto, e su muro preparato. Su plastica e lamiera zincata serve prima il primer di aggancio."
    },
    {
     "d": "Quanto devo aspettare tra due mani?",
     "r": "A 20 gradi e con aria asciutta, aspettate almeno 6 ore tra una mano e l'altra. Con freddo o umidità i tempi si allungano: i valori di ogni prodotto sono nella scheda tecnica."
    },
    {
     "d": "Mi preparate un colore su campione?",
     "r": "Sì. Portate un campione di almeno 3 centimetri o indicate il codice del colore. Preparo la richiesta per il laboratorio colore, che vi dice quando passare a ritirare."
    }
   ],
   "categorie": [
    "Materiale",
    "Finitura",
    "Colore RAL",
    "Stesura"
   ]
  },
  {
   "id": "architettura",
   "nome": "Immobiliare",
   "titolo": "La casa prima del cantiere",
   "frase": "Aggiungete camere e bagno, spostate i mobili con il dito e guardate come entra la luce durante il giorno.",
   "usi": [
    {
     "t": "Ufficio vendite",
     "d": "L'acquirente vede l'appartamento finito quando il cantiere è ancora aperto."
    },
    {
     "t": "Agenzie immobiliari",
     "d": "Mostrate i tre tagli e le finiture anche lontano dal cantiere."
    },
    {
     "t": "Showroom materiali",
     "d": "Pavimenti e infissi si scelgono guardandoli nella stanza, non su un campione."
    }
   ],
   "domande": [
    {
     "d": "Quali metrature sono disponibili?",
     "r": "Residenza Verde offre tre tagli. Il primo è di 47 metri quadri, con zona giorno e cucina a vista. Il secondo, di 68, aggiunge una camera da letto. Il terzo, di 86, ha camera e bagno. Le planimetrie sono in ufficio vendite."
    },
    {
     "d": "Cosa include il capitolato?",
     "r": "Il capitolato comprende pavimenti, rivestimenti, porte interne, infissi e impianti, con una scelta tra le finiture del progetto. Le varianti fuori capitolato si concordano con Studio Lumen."
    },
    {
     "d": "Quando sono consegnati gli appartamenti?",
     "r": "La data di consegna prevista è nel contratto preliminare di ogni unità. Preparo la richiesta per l'ufficio vendite, che vi conferma lo stato del cantiere e la data per l'appartamento che vi interessa."
    }
   ],
   "categorie": [
    "Stanze",
    "Disposizione",
    "Ora del giorno",
    "Pavimento",
    "Pareti",
    "Infissi",
    "Facciata",
    "Divano",
    "Tetto"
   ]
  },
  {
   "id": "ristorazione",
   "nome": "Ristorazione",
   "titolo": "Componete la pizza e prenotate il tavolo",
   "frase": "Scegliete gli ingredienti e infornate la pizza. Poi prenotate il tavolo e guardate la conferma WhatsApp.",
   "usi": [
    {
     "t": "Ordini al tavolo",
     "d": "Il cliente sceglie, vede il totale e l'ordine arriva in cucina."
    },
    {
     "t": "Prenotazioni",
     "d": "Giorno, ora e persone in un modulo, con conferma via WhatsApp."
    },
    {
     "t": "Menu sempre aggiornato",
     "d": "Al tavolo o all'ingresso, piatti e prezzi aggiornati senza menu stampati."
    }
   ],
   "domande": [
    {
     "d": "Avete piatti senza glutine?",
     "r": "Sì, nel menu i piatti senza glutine sono segnati. Per allergie e intolleranze vi chiediamo di parlarne con il personale prima di ordinare."
    },
    {
     "d": "Dove posso parcheggiare?",
     "r": "A 100 metri dal Bistrot Ventisette c'è un parcheggio pubblico, gratuito la sera. La fermata dell'autobus più vicina è davanti al locale."
    },
    {
     "d": "Fate eventi privati e tavolate?",
     "r": "Sì, a pranzo dalle 12:00 alle 14:00 e a cena dalle 19:00 alle 22:00, fino a 30 persone. Il lunedì siamo chiusi. Preparo la richiesta per il responsabile di sala, che vi propone menu e orari."
    }
   ]
  }
 ],
 "tab_pizza": "Pizza",
 "pizza": {
  "titolo": "Componete la vostra pizza",
  "frase": "Toccate un ingrediente e cade sulla pizza. Poi infornatela.",
  "ingredienti": [
   { "n": "Pomodoro", "d": "Pelato, un mestolo" },
   { "n": "Mozzarella", "d": "Fior di latte" },
   { "n": "Basilico", "d": "Foglie fresche" },
   { "n": "Salame piccante", "d": "A fette sottili" },
   { "n": "Funghi", "d": "Champignon a fette" },
   { "n": "Olive nere", "d": "Ad anelli" },
   { "n": "Prosciutto crudo", "d": "Meglio a pizza cotta" },
   { "n": "Rucola", "d": "Meglio a pizza cotta" }
  ],
  "nome_etichetta": "La vostra pizza",
  "nomi": { "vuota": "Solo impasto", "margherita": "Margherita", "diavola": "Diavola", "funghi": "Funghi", "crudo": "Crudo e rucola", "rossa": "Rossa", "bianca": "Bianca", "casa": "A modo vostro" },
  "totale": "Totale",
  "inforna": "Inforna",
  "in_forno": "In forno",
  "nuova": "Nuova pizza",
  "ricomincia": "Ricomincia",
  "nota": "Si parte dal pomodoro, poi la mozzarella, poi il resto.",
  "nota_dito": "Toccate la pizza per mettere l'ingrediente scelto in un punto preciso.",
  "nota_forno": "Forno a legna, 450 gradi: in 90 secondi è pronta.",
  "nota_cotta": "Pronta. Crudo e rucola si mettono adesso, come in pizzeria.",
  "pieno": "Di questo ce n'è già abbastanza."
 },
 "tab_prenota": "Prenota",
 "tab_ordina": "Ordina",
 "ristorante": {
  "ordina_titolo": "Ordinate dal tavolo",
  "ordina_frase": "Siete al tavolo {tavolo}. Scegliete i piatti e inviate l'ordine.",
  "menu": [
   {
    "n": "Tagliere frutta e formaggi",
    "d": "Formaggi misti, mela e limone su legno"
   },
   {
    "n": "Cestino di panini al latte",
    "d": "Panini soffici da condividere al tavolo"
   },
   {
    "n": "Croissant",
    "d": "Sfoglia al burro, dorata e friabile"
   },
   {
    "n": "Torta di carote",
    "d": "Fetta di torta soffice, ricetta di casa"
   },
   {
    "n": "Torta al cioccolato",
    "d": "Cioccolato fondente con fragole fresche"
   },
   {
    "n": "Tè in teiera",
    "d": "Infuso caldo con tazza e piattino"
   },
   {
    "n": "Vino rosso della casa",
    "d": "Una bottiglia da condividere a tavola"
   }
  ],
  "aggiungi": "Aggiungi",
  "togli": "Togli",
  "totale": "Totale",
  "ordine_invia": "Invia in cucina",
  "ordine_fatto": "Ordine inviato",
  "ordine_numero": "Ordine n. {n}, tavolo {tavolo}",
  "ordine_cucina": "La cucina ha ricevuto l'ordine e inizia a prepararlo. I piatti compaiono sul tavolo.",
  "ordine_nuovo": "Nuovo ordine",
  "passi": [
   "Persone",
   "Quando",
   "Recapiti"
  ],
  "persone_titolo": "Quante persone siete?",
  "tavoli": [
   {
    "n": "2 persone",
    "d": "Tavolo vicino alla vetrata"
   },
   {
    "n": "4 persone",
    "d": "Tavolo rotondo al centro sala"
   },
   {
    "n": "6 persone",
    "d": "Tavolo lungo vicino al camino"
   },
   {
    "n": "8 persone",
    "d": "Sala riservata in fondo al locale"
   }
  ],
  "quando_titolo": "Scegliete giorno e ora",
  "oggi": "Oggi",
  "domani": "Domani",
  "liberi": "liberi",
  "campo_nome": "Nome e cognome",
  "campo_telefono": "Telefono",
  "tasto_spazio": "Spazio",
  "tasto_avanti": "Avanti",
  "consenso": "Consenso all'uso di nome e telefono da parte del Bistrot Ventisette per questa prenotazione.",
  "nota_demo": "È una prova: i dati non vengono salvati né inviati.",
  "invia": "Conferma prenotazione",
  "indietro": "Indietro",
  "fatto_titolo": "Ecco la vostra prenotazione",
  "messaggio_intro": "Il messaggio WhatsApp che ricevereste:",
  "messaggio": "Bistrot Ventisette: confermiamo la vostra prenotazione per {giorno} alle {ora}. Persone: {persone}. Per modifiche rispondete a questo messaggio. A presto.",
  "promemoria": "Il giorno prima ricevereste un promemoria con l'orario.",
  "fine": "Chiudi"
 },
 "tab_espositore": "Espositore",
 "espositore": {
  "titolo": "Configurate l'espositore",
  "frase": "Scegliete la struttura e aggiungete le confezioni con i tasti meno e più",
  "struttura": "Struttura",
  "strutture": [
   {
    "n": "Da banco",
    "d": "3 ripiani, 15 posti"
   },
   {
    "n": "Da terra",
    "d": "5 ripiani, 25 posti"
   }
  ],
  "prodotti": [
   {
    "n": "Scatola da 30 compresse",
    "d": "Blister dentro la scatola"
   },
   {
    "n": "Flacone da 150 ml",
    "d": "Formato liquido"
   },
   {
    "n": "Tubetto di crema da 50 ml",
    "d": "Uso esterno, tappo a vite"
   },
   {
    "n": "Blister da 10 compresse",
    "d": "Confezione piccola, senza scatola"
   }
  ],
  "posti": "Posti liberi: {liberi} su {totale}",
  "pieno": "Espositore pieno, non ci sono posti",
  "aggiungi": "Aggiungete",
  "togli": "Togliete",
  "totale": "Totale",
  "calcola": "Vedete il riepilogo",
  "riepilogo_titolo": "Riepilogo dell'espositore",
  "riepilogo_struttura": "Struttura espositore",
  "iva": "Prezzi di esempio, IVA esclusa",
  "seguito": "L'ufficio trade marketing ricontatterebbe la farmacia per concordare tempi e consegna",
  "nuovo": "Nuovo espositore",
  "modifica": "Modificate",
  "nota_demo": "È una prova: i dati non vengono salvati né inviati."
 }
}
