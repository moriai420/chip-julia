// READ-ME.EXE: icona in basso a sinistra che apre un mini tutorial del sito.
// File esterno: per toglierlo basta cancellare readme/ e le due righe in index.html.
(() => {
  const PAGES = [
    { t: "★ benvenuta", h:
      `<p>questo è il tuo spazio: musica, foto, minigiochi, un diario privato e qualche strumento utile.</p>
       <p>tutto quello che scrivi, aggiungi o spunti resta salvato <b>sul tuo dispositivo</b> (non va online). se cambi telefono o cancelli i dati del browser, lo perdi.</p>
       <p>questo tutorial dura un minuto: usa <b>AVANTI</b> / <b>INDIETRO</b> qui sotto.</p>` },
    { t: "☰ come ci si muove", h:
      `<ul>
        <li>in alto trovi le schede: <span class="rm-tag">HOME</span> <span class="rm-tag">MP3</span> <span class="rm-tag">MEMORIES</span> <span class="rm-tag">GAMES</span> <span class="rm-tag">DIARY</span> <span class="rm-tag">BOX</span></li>
        <li>la barra <b>CHANNEL</b> sotto il titolo mostra la canzone: toccala per mettere play/pausa.</li>
        <li>ovunque tocchi compaiono dei cuoricini ♥</li>
        <li>i bottoni <b>+</b> aprono i moduli per aggiungere cose (si richiudono col +).</li>
       </ul>` },
    { t: "♥ HOME", h:
      `<p>la lettera si apre e si chiude col bottone <b>apri / chiudi</b>.</p>
       <p>sotto c'è il <b>biscotto della fortuna</b>: uno nuovo ogni giorno, toccalo per aprirlo 🥠</p>
       <p>nel sito c'è anche il bottone <b>daily meme</b>: ti fa vedere il meme del giorno, con audio e descrizione.</p>` },
    { t: "♫ MP3 e MEMORIES", h:
      `<p><b>MP3</b>: scegli un brano dalla lista, usa PREV / PLAY / NEXT e la barra per spostarti nel pezzo. col <b>+</b> aggiungi un tuo mp3 con titolo e copertina (anche una GIF).</p>
       <p><b>MEMORIES</b>: sono le gallerie foto. tocca una galleria per vederla a schermo intero, scorri con le frecce o con lo swipe. col <b>+</b> ne crei una nuova, e dentro la galleria il <b>+</b> serve a modificarla, aggiungere foto o associare una canzone.</p>` },
    { t: "⚡ GAMES", h:
      `<p>in alto scegli il gioco: <span class="rm-tag">PAC-MAN</span> <span class="rm-tag">TAMAGOTCHI</span> <span class="rm-tag">BOLLE</span> <span class="rm-tag">COOKING MAMA</span></p>
       <ul>
        <li><b>pac-man</b>: premi PLAY, muoviti con le frecce, i pulsanti o lo swipe sullo schermo.</li>
        <li><b>bolle</b>: tocca o trascina il dito sul bubble wrap. antistress.</li>
        <li>tamagotchi e cooking mama si giocano toccando direttamente lo schermo.</li>
       </ul>` },
    { t: "✎ DIARY", h:
      `<ul>
        <li>scegli il <b>mood</b>, scrivi (il titolo è facoltativo) e premi <b>salva nota</b>.</li>
        <li>non sai cosa scrivere? premi <b>✦ spunto</b>.</li>
        <li>puoi cercare, filtrare per mood, mettere le note tra le <b>★ preferite</b> e usare <b>👁 privacy</b> per sfocare il testo se qualcuno guarda.</li>
        <li><b>esporta .txt</b> scarica tutto il diario come file di testo.</li>
       </ul>` },
    { t: "✉ BOX: todo e luoghi", h:
      `<p>la scheda <b>BOX</b> ha 4 sezioni: <span class="rm-tag">TODO</span> <span class="rm-tag">LUOGHI</span> <span class="rm-tag">PHOTO</span> <span class="rm-tag">SUONERIE</span></p>
       <p><b>TODO</b>: appunti e cose da fare nella stessa lista. col <b>+</b> aggiungi un'attività, con data e ora se vuoi. <b>esporta calendario</b> crea un file .ics da aprire con Notion Calendar o Google Calendar.</p>
       <p><b>LUOGHI</b>: le due mappe (italia e barçe) con i posti da visitare.</p>` },
    { t: "📷 BOX: photo", h:
      `<p>il <b>photobooth y2k</b>: concedi l'accesso alla fotocamera quando il browser lo chiede, scatta e salva le strisce di foto.</p>
       <p>se la fotocamera non parte, controlla i permessi del browser o prova ad aprire il sito da Safari / Chrome invece che da un'app.</p>` },
    { t: "♪ BOX: suonerie", h:
      `<ol style="padding-left:18px;margin:0 0 9px;">
        <li>premi <b>SCEGLI UN AUDIO</b> (va bene anche un video).</li>
        <li>trascina la zona chiara sull'onda o usa gli slider <b>inizio</b> e <b>durata</b> (massimo 29 secondi).</li>
        <li>premi <b>ANTEPRIMA</b> per ascoltare, poi <b>CREA SUONERIA</b>.</li>
        <li>su iPhone usa <b>SALVA SU IPHONE</b> e segui i passaggi che compaiono (GarageBand → Condividi → Suoneria).</li>
       </ol>
       <p>se il tuo file non è supportato, usa <b>CONVERTI AUDIO</b> e riprova.</p>` },
    { t: "☆ ultime cose", h:
      `<p>nel sito ci sono dei <b>segreti nascosti</b>... se tocchi tante volte le cose giuste potrebbe succedere qualcosa ★</p>
       <p>puoi riaprire questo tutorial quando vuoi dall'icona <b>read-me.exe</b> in basso a sinistra.</p>
       <p>buon divertimento ♥</p>` },
  ];

  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  let page = 0;

  const icon = el("button", "rm-icon");
  icon.type = "button";
  icon.setAttribute("aria-label", "Apri read-me.exe");
  icon.append(el("span", "rm-icon-img", "📄"), el("span", "rm-icon-label", "read-me.exe"));

  const overlay = el("div", "rm-overlay");
  overlay.hidden = true;
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "read-me.exe");

  const win = el("div", "rm-win");
  const head = el("div", "rm-head");
  head.append(el("span", "rm-title", "◈ READ-ME.EXE"));
  const closeBtn = el("button", "rm-close", "✕");
  closeBtn.type = "button"; closeBtn.setAttribute("aria-label", "Chiudi");
  head.append(closeBtn);

  const body = el("div", "rm-body");
  const dots = el("div", "rm-dots");
  const foot = el("div", "rm-foot");
  const prev = el("button", "rm-btn", "◀ INDIETRO"); prev.type = "button";
  const count = el("span", "rm-count");
  const next = el("button", "rm-btn rm-next", "AVANTI ▶"); next.type = "button";
  foot.append(prev, count, next);
  win.append(head, el("div", "rm-strip"), body, dots, foot);
  overlay.append(win);

  PAGES.forEach((_, i) => {
    const d = el("button", "rm-dot"); d.type = "button"; d.setAttribute("aria-label", "Pagina " + (i + 1));
    d.addEventListener("click", () => show(i));
    dots.append(d);
  });

  function show(i) {
    page = Math.max(0, Math.min(PAGES.length - 1, i));
    body.innerHTML = "<h2></h2>" + PAGES[page].h;
    body.firstChild.textContent = PAGES[page].t;
    body.scrollTop = 0;
    count.textContent = `${page + 1}/${PAGES.length}`;
    prev.disabled = page === 0;
    next.textContent = page === PAGES.length - 1 ? "FINE ✓" : "AVANTI ▶";
    [...dots.children].forEach((d, k) => d.classList.toggle("on", k === page));
  }

  function open() { show(0); overlay.hidden = false; closeBtn.focus(); }
  function close() { overlay.hidden = true; icon.focus(); }

  icon.addEventListener("click", open);
  closeBtn.addEventListener("click", close);
  prev.addEventListener("click", () => show(page - 1));
  next.addEventListener("click", () => (page === PAGES.length - 1 ? close() : show(page + 1)));
  overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
  document.addEventListener("keydown", (e) => {
    if (overlay.hidden) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight") next.click();
    else if (e.key === "ArrowLeft") prev.click();
  });

  document.body.append(icon, overlay);
})();
