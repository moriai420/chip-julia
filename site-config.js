// SITE-CONFIG // le impostazioni di questo sito. Qui si cambia tutto cio' che e' diverso da un sito all'altro.
window.SITE = {
  id: "julia",
  name: "SOFT.SIGNAL // JULIA'S",
  // aumenta questo numero ogni volta che aggiorni il sito: compare un pallino sul read-me con le novita'
    // Alza "version" quando aggiorni: fa comparire il pallino "Novità"
  version: 6,
  changelog: [
    {
      v: 6,
      date: "10/12/2026",
      items: [
        "testo piccolo, normale o grande (impostazioni)",
        "i bottoni non lasciano più macchie di colore quando li tocchi",
        "backup completo: salva anche la wishlist Style e i siti, e ti dice cosa ha salvato",
        "read-me riscritto con le info aggiornate"
      ]
    }
  ],

  // codice d'ingresso del sito: serve solo per "ho dimenticato il PIN" del diario (deve essere uguale a SECRET_CODE in app_francesca.js)
  unlockCode: "2004",
  // quali dati finiscono nel backup (devono combaciare con le chiavi usate da app_francesca.js)
  storagePrefixes: ["julia_", "nfc_", "julia_sites_"],
  dbNames: ["julia_blobs_v1"],
  // "scrivimi" nel read-me: compila almeno uno dei due. whatsapp = numero con prefisso, senza + (es. "393331234567"); telegram = nome utente senza @
  contact: {
    whatsapp: "+39 3519190662",
    intro: "vuoi dirmi qualcosa? scegli un messaggio o scrivine uno.",
    presets: ["pensami!", "chiamami quando puoi", "ti voglio bene ♥"]
  },
  // file salvati dal bottone "salva tutto offline"
  offlineAssets: [
  "assets/audio/canzone1.mp3",
  "assets/audio/canzone2.mp3",
  "assets/audio/canzone3.mp3",
  "assets/foto/citta1.jpg",
  "assets/foto/citta2.jpg",
  "assets/foto/citta3.jpg",
  "assets/foto/citta4.jpg",
  "assets/foto/citta5.jpg",
  "assets/foto/citta6.jpg",
  "assets/foto/citta7.jpg",
  "assets/foto/cover1.gif",
  "assets/foto/cover1.jpg",
  "assets/foto/cover2.jpg",
  "assets/foto/cover3.jpg",
  "assets/foto/icon-192.png",
  "assets/foto/icona-sito.gif",
  "assets/foto/mare1.jpg",
  "assets/foto/mare2.jpg",
  "assets/foto/mare3.jpg",
  "assets/foto/mare4.jpg",
  "assets/foto/mare5.jpg",
  "assets/foto/sfondo.jpg"
]
};
