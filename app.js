// ==========================================
// 1. DATI PERSONALIZZABILI (CANZONI & RICORDI)
// ==========================================
const TRACKS = [
  {
    id: "song-1",
    title: "the cruel angel's thesis",
    artist: "track 01",
    src: "assets/audio/canzone1.mp3",
    cover: "assets/foto/cover1.gif",
  },
  {
    id: "song-2",
    title: "dance with STEEL BALL RUN ",
    artist: "track 02",
    src: "assets/audio/canzone2.mp3",
    cover: "assets/foto/cover2.gif",
  },
  {
    id: "song-3",
    title: "death by glamour",
    artist: "track 3",
    src: "assets/audio/canzone3.mp3",
    cover: "assets/foto/cover3.gif",
  },
];

const MEMORIES = [
  {
    id: "mem-1",
    title: "barça ^_~",
    date: "summer 2024",
    thumb: "assets/foto/mare1.jpg",
    photos: [
      "assets/foto/mare1.jpg",
      "assets/foto/mare2.jpg",
      "assets/foto/mare3.jpg",
      "assets/foto/mare4.jpg",
      "assets/foto/mare5.jpg",
    ],
    description: "best summer ever <3",
    trackId: "song-1",
  },
  {
    id: "mem-2",
    title: "ponzano girlz (‾◡◝)",
    date: "noi",
    thumb: "assets/foto/citta1.jpg",
    photos: [
      "assets/foto/citta1.jpg",
      "assets/foto/citta2.jpg",
      "assets/foto/citta3.jpg",
      "assets/foto/citta4.jpg",
      "assets/foto/citta5.jpg",
      "assets/foto/citta6.jpg",
      "assets/foto/citta7.jpg",
    ],
    description: "best city ever? idk but it's iconic ( •̀ ω •́ )✧",
    trackId: "song-2",
  },
];

// ==========================================
// 1b. HELPER CONDIVISI (storage, IndexedDB, pannelli "+")
// ==========================================
const byId = (id) => document.getElementById(id);
const lsGet = (k, d) => {
  try {
    const v = JSON.parse(localStorage.getItem(k));
    return v ?? d;
  } catch {
    return d;
  }
};
const lsSet = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
};
const uid = (p) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// Database locale per file pesanti (mp3, copertine, foto caricate dal dispositivo)
const BLOB_DB_NAME = "nfc_blobs_v1";
const blobDB = (() => {
  let dbPromise = null;
  const open = () => {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error("IndexedDB non disponibile"));
      const req = indexedDB.open(BLOB_DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore("blobs");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  };
  const run = (mode, fn) =>
    open().then(
      (db) =>
        new Promise((resolve, reject) => {
          const t = db.transaction("blobs", mode);
          const rq = fn(t.objectStore("blobs"));
          t.oncomplete = () => resolve(rq ? rq.result : undefined);
          t.onerror = () => reject(t.error);
          t.onabort = () => reject(t.error);
        }),
    );
  return {
    put: (key, blob) => run("readwrite", (s) => s.put(blob, key)),
    get: (key) => run("readonly", (s) => s.get(key)),
    del: (key) => run("readwrite", (s) => s.delete(key)),
  };
})();

// Un "ref" è un URL/percorso normale oppure "idb:chiave" (file salvato sul dispositivo)
const refUrlCache = new Map();
async function resolveRef(ref) {
  if (!ref) return "";
  if (typeof ref !== "string" || !ref.startsWith("idb:")) return ref;
  if (refUrlCache.has(ref)) return refUrlCache.get(ref);
  try {
    const blob = await blobDB.get(ref.slice(4));
    if (!blob) return "";
    const url = URL.createObjectURL(blob);
    refUrlCache.set(ref, url);
    return url;
  } catch {
    return "";
  }
}

async function dropRef(ref) {
  if (typeof ref !== "string" || !ref.startsWith("idb:")) return;
  const url = refUrlCache.get(ref);
  if (url) {
    URL.revokeObjectURL(url);
    refUrlCache.delete(ref);
  }
  try {
    await blobDB.del(ref.slice(4));
  } catch {}
}

async function storeBlob(prefix, blob) {
  const key = uid(prefix);
  await blobDB.put(key, blob);
  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  } catch {}
  return `idb:${key}`;
}

// Ridimensiona le foto prima di salvarle (le GIF restano com'è per non perdere l'animazione)
function fileToImageBlob(file, maxSide = 1600, quality = 0.85) {
  return new Promise((resolve) => {
    if (!file.type || !file.type.startsWith("image/") || file.type === "image/gif" || file.type === "image/svg+xml") {
      return resolve(file);
    }
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const ratio = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
      if (ratio === 1 && file.size < 900000) {
        URL.revokeObjectURL(url);
        return resolve(file);
      }
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.naturalWidth * ratio));
      c.height = Math.max(1, Math.round(img.naturalHeight * ratio));
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => resolve(b || file), "image/jpeg", quality);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

const flashTimers = new WeakMap();
function flash(el, msg, ms = 3000) {
  if (!el) return;
  el.textContent = msg;
  clearTimeout(flashTimers.get(el));
  flashTimers.set(
    el,
    setTimeout(() => {
      el.textContent = "";
    }, ms),
  );
}

// Bottone "+" che apre/chiude un pannello (nascosto di default)
function setupPlus(btnId, panelId, onOpen) {
  const btn = byId(btnId),
    panel = byId(panelId);
  const api = { open() {}, close() {}, toggle() {} };
  if (!btn || !panel) return api;
  const set = (open) => {
    panel.hidden = !open;
    btn.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", String(open));
    if (open && onOpen) onOpen();
  };
  btn.addEventListener("click", () => set(panel.hidden));
  api.open = () => set(true);
  api.close = () => set(false);
  api.toggle = () => set(panel.hidden);
  return api;
}

// ==========================================
// CODICE INIZIALE + EFFETTO BAKA (2s)
// ==========================================
const SECRET_CODE = (window.SITE && window.SITE.unlockCode) || "2004";
const UNLOCK_KEY = "julia_unlocked_session_v1";

const lockScreen = document.getElementById("lockScreen");
const secretCodeInput = document.getElementById("secretCodeInput");
const unlockBtn = document.getElementById("unlockBtn");
const bakaFlash = document.getElementById("bakaFlash");

let bakaTimer = null;

function applyUnlockedState() {
  document.body.classList.remove("is-locked");
  if (lockScreen) {
    lockScreen.classList.add("unlocked");
    lockScreen.style.display = "none";
  }
}

try {
  if (sessionStorage.getItem(UNLOCK_KEY) === "1") {
    applyUnlockedState();
  }
} catch {}

function triggerBaka() {
  if (!bakaFlash) return;
  bakaFlash.classList.add("show");
  clearTimeout(bakaTimer);
  bakaTimer = setTimeout(() => {
    bakaFlash.classList.remove("show");
  }, 2000);
}

function tryUnlock() {
  if (!secretCodeInput) return;
  const val = secretCodeInput.value.trim();
  if (val === SECRET_CODE) {
    clearTimeout(bakaTimer);
    if (bakaFlash) bakaFlash.classList.remove("show");
    try {
      sessionStorage.setItem(UNLOCK_KEY, "1");
    } catch {}
    applyUnlockedState();
  } else {
    secretCodeInput.value = "";
    secretCodeInput.focus();
    triggerBaka();
  }
}

if (unlockBtn) {
  unlockBtn.addEventListener("click", tryUnlock);
}

if (secretCodeInput) {
  secretCodeInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") tryUnlock();
  });
  secretCodeInput.focus();
}
// ==========================================
// 2. OROLOGIO & NAVIGAZIONE SCHEDE
// ==========================================
const clockEl = document.getElementById("liveClock");
const channelEl = document.getElementById("activeChannelName");
const nowPlayingMiniEl = document.getElementById("nowPlayingMini");

function updateClock() {
  if (!clockEl) return;
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  clockEl.textContent = `${hh}:${mm}`;
}
updateClock();
setInterval(updateClock, 15000);

const tabButtons = document.querySelectorAll(".tab-btn");
const panels = document.querySelectorAll(".panel");

function syncArcadeLayout() {
  const arcadePanel = document.getElementById("tab-arcade");
  const tamaBox = document.getElementById("game-tama");
  const isTamaOpen = Boolean(
    arcadePanel && arcadePanel.classList.contains("active") && tamaBox && tamaBox.classList.contains("active-game"),
  );
  document.body.classList.toggle("arcade-expanded", isTamaOpen);
}

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.tab;
    tabButtons.forEach((b) => b.classList.remove("active"));
    panels.forEach((p) => p.classList.remove("active"));

    btn.classList.add("active");
    const targetPanel = document.getElementById(`tab-${target}`);
    if (targetPanel) targetPanel.classList.add("active");
    if (channelEl) channelEl.textContent = `${target.toUpperCase()}.EXE`;
    syncArcadeLayout();
  });
});

// ==========================================
// 3. LETTERA
// ==========================================
const toggleLetterBtn = document.getElementById("toggleLetterBtn");
const letterPaper = document.getElementById("letterPaper");

if (toggleLetterBtn && letterPaper) {
  toggleLetterBtn.addEventListener("click", () => {
    letterPaper.classList.toggle("open");
  });
}

// ==========================================
// 4. PLAYER MP3 STILE SPOTIFY
// ==========================================
const audio = document.getElementById("audioPlayer");
const playPauseBtn = document.getElementById("playPauseBtn");
const prevTrackBtn = document.getElementById("prevTrackBtn");
const nextTrackBtn = document.getElementById("nextTrackBtn");
const mp3Title = document.getElementById("mp3Title");
const mp3Artist = document.getElementById("mp3Artist");
const mp3Cover = document.getElementById("mp3Cover");
const mp3Seek = document.getElementById("mp3Seek");
const mp3Current = document.getElementById("mp3Current");
const mp3Duration = document.getElementById("mp3Duration");
const trackListEl = document.getElementById("trackList");

let currentTrackIdx = 0;

function getMimeTypeForCover(src) {
  const lower = (src || "").toLowerCase();
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function renderTrackList() {
  if (!trackListEl || !audio) return;
  trackListEl.innerHTML = "";
  TRACKS.forEach((track, idx) => {
    const li = document.createElement("li");
    li.className = `track-item ${idx === currentTrackIdx && !audio.paused ? "playing" : ""}`;
    const name = document.createElement("span");
    name.textContent = `${idx + 1}. ${track.title}`;
    const meta = document.createElement("span");
    meta.className = "track-meta";
    const artist = document.createElement("span");
    artist.textContent = track.artist;
    meta.appendChild(artist);
    if (track.custom) {
      const del = document.createElement("button");
      del.type = "button";
      del.className = "delete-note-btn";
      del.textContent = "✕";
      del.setAttribute("aria-label", "elimina brano");
      del.addEventListener("click", (e) => {
        e.stopPropagation();
        deleteCustomTrack(idx);
      });
      meta.appendChild(del);
    }
    li.append(name, meta);
    li.addEventListener("click", () => {
      loadTrack(idx, true);
    });
    trackListEl.appendChild(li);
  });
}

function updateMediaSession(track) {
  if (!("mediaSession" in navigator) || !audio) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist,
      artwork: [{ src: track.cover, sizes: "512x512", type: getMimeTypeForCover(track.cover) }],
    });

    navigator.mediaSession.setActionHandler("play", () => audio.play().catch(() => {}));
    navigator.mediaSession.setActionHandler("pause", () => audio.pause());
    navigator.mediaSession.setActionHandler("previoustrack", () => loadTrack(currentTrackIdx - 1, true));
    navigator.mediaSession.setActionHandler("nexttrack", () => loadTrack(currentTrackIdx + 1, true));
  } catch {}
}

function loadTrack(idx, autoPlay = false) {
  if (!audio || TRACKS.length === 0) return;
  currentTrackIdx = (idx + TRACKS.length) % TRACKS.length;
  const track = TRACKS[currentTrackIdx];
  audio.src = track.src;

  if (mp3Title) mp3Title.textContent = track.title;
  if (mp3Artist) mp3Artist.textContent = track.artist;
  if (mp3Cover) {
    if (track.cover) {
      mp3Cover.style.display = "block";
      mp3Cover.src = track.cover;
    } else {
      mp3Cover.style.display = "none";
    }
  }

  if (nowPlayingMiniEl) nowPlayingMiniEl.textContent = `♪ ${track.title}`;

  updateMediaSession(track);
  renderTrackList();

  if (autoPlay) {
    audio.play().catch(() => {});
  }
}

if (playPauseBtn && audio) {
  playPauseBtn.addEventListener("click", () => {
    if (!audio.src) {
      loadTrack(0, true);
      return;
    }
    if (audio.paused) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  });
}

if (prevTrackBtn && audio) {
  prevTrackBtn.addEventListener("click", () => loadTrack(currentTrackIdx - 1, !audio.paused));
}

if (nextTrackBtn && audio) {
  nextTrackBtn.addEventListener("click", () => loadTrack(currentTrackIdx + 1, !audio.paused));
}

if (audio) {
  audio.addEventListener("play", () => {
    if (playPauseBtn) playPauseBtn.textContent = "❚❚ PAUSE";
    renderTrackList();
  });

  audio.addEventListener("pause", () => {
    if (playPauseBtn) playPauseBtn.textContent = "▶ PLAY";
    renderTrackList();
  });

  audio.addEventListener("ended", () => {
    loadTrack(currentTrackIdx + 1, true);
  });

  audio.addEventListener("timeupdate", () => {
    if (!audio.duration) return;
    if (mp3Seek) mp3Seek.value = (audio.currentTime / audio.duration) * 100;
    if (mp3Current) mp3Current.textContent = formatTime(audio.currentTime);
    if (mp3Duration) mp3Duration.textContent = formatTime(audio.duration);
  });
}

if (mp3Seek && audio) {
  mp3Seek.addEventListener("input", () => {
    if (!audio.duration) return;
    audio.currentTime = (mp3Seek.value / 100) * audio.duration;
  });
}

// Se la copertina non si carica: torna a quella originale, altrimenti scrive quale file manca
TRACKS.forEach((t) => {
  t.defaultCover = t.cover;
});
const coverFallback = document.querySelector(".mp3-disc-fallback");
function canLoadImage(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
  });
}
if (mp3Cover) {
  mp3Cover.addEventListener("error", () => {
    const track = TRACKS[currentTrackIdx];
    const src = mp3Cover.getAttribute("src") || "";
    if (track && track.defaultCover && src !== track.defaultCover) {
      mp3Cover.style.display = "block";
      mp3Cover.src = track.defaultCover;
    } else if (coverFallback) {
      coverFallback.textContent = `manca: ${src.split("/").pop()}`;
    }
  });
  mp3Cover.addEventListener("load", () => {
    if (coverFallback) coverFallback.textContent = "GIF / CD";
  });
}

loadTrack(0, false);

// ==========================================
// 4b. BRANI AGGIUNTI DA TE (+ copertine) - salvati sul dispositivo
// ==========================================
const TRACKS_KEY = "nfc_tracks_v2";
const COVER_OVER_KEY = "nfc_cover_over_v1";

setupPlus("trackPlusBtn", "trackAddPanel");
const newTrackFileInput = byId("newTrackFileInput");
const newTrackTitleInput = byId("newTrackTitleInput");
const newTrackArtistInput = byId("newTrackArtistInput");
const newTrackCoverFileInput = byId("newTrackCoverFileInput");
const newTrackCoverUrlInput = byId("newTrackCoverUrlInput");
const addTrackBtn = byId("addTrackBtn");
const trackMsg = byId("trackMsg");
const editTrackCoverFileInput = byId("editTrackCoverFileInput");
const editTrackCoverUrlInput = byId("editTrackCoverUrlInput");
const saveTrackCoverBtn = byId("saveTrackCoverBtn");

function showCoverOnPlayer(track) {
  if (!mp3Cover || !track) return;
  if (track.cover) {
    mp3Cover.style.display = "block";
    mp3Cover.src = track.cover;
  } else {
    mp3Cover.style.display = "none";
  }
}

async function loadCustomTracks() {
  await Promise.resolve(); // aspetta che tutto lo script sia caricato
  const metas = lsGet(TRACKS_KEY, []);
  const overrides = lsGet(COVER_OVER_KEY, {});
  for (const m of metas) {
    const src = await resolveRef(m.audio);
    if (!src) continue; // file non più disponibile sul dispositivo
    TRACKS.push({
      id: m.id,
      title: m.title,
      artist: m.artist,
      src,
      cover: await resolveRef(m.cover),
      custom: true,
      audioRef: m.audio,
      coverRef: m.cover || "",
    });
  }
  for (const t of TRACKS) {
    if (!t.custom && overrides[t.id]) {
      // se il file salvato sul dispositivo non c'è più, resta la copertina originale
      const url = await resolveRef(overrides[t.id]);
      if (url) {
        t.cover = url;
        t.coverRef = overrides[t.id];
      }
    }
  }
  renderTrackList();
  refreshTrackSelects();
  showCoverOnPlayer(TRACKS[currentTrackIdx]);
  if (typeof renderMemoriesGrid === "function") renderMemoriesGrid();
}

function saveCustomTrackMetas() {
  const metas = TRACKS.filter((t) => t.custom).map((t) => ({
    id: t.id,
    title: t.title,
    artist: t.artist,
    audio: t.audioRef,
    cover: t.coverRef || "",
  }));
  return lsSet(TRACKS_KEY, metas);
}

if (addTrackBtn) {
  addTrackBtn.addEventListener("click", async () => {
    const file = newTrackFileInput.files[0];
    if (!file) return flash(trackMsg, "scegli prima un file audio ♪");
    addTrackBtn.disabled = true;
    const link = newTrackCoverUrlInput.value.trim();
    if (!newTrackCoverFileInput.files[0] && link && !(await canLoadImage(link))) {
      addTrackBtn.disabled = false;
      return flash(trackMsg, "il link della copertina non è un'immagine diretta", 5000);
    }
    const created = [];
    try {
      const audioRef = await storeBlob("au", file);
      created.push(audioRef);
      let coverRef = "";
      const coverFile = newTrackCoverFileInput.files[0];
      const coverUrl = newTrackCoverUrlInput.value.trim();
      if (coverFile) {
        coverRef = await storeBlob("cv", await fileToImageBlob(coverFile, 800));
        created.push(coverRef);
      } else if (coverUrl) {
        coverRef = coverUrl;
      }
      const track = {
        id: uid("trk"),
        title: newTrackTitleInput.value.trim() || file.name.replace(/\.[^.]+$/, ""),
        artist: newTrackArtistInput.value.trim() || "nuova song",
        src: await resolveRef(audioRef),
        cover: await resolveRef(coverRef),
        custom: true,
        audioRef,
        coverRef,
      };
      TRACKS.push(track);
      if (!saveCustomTrackMetas()) throw new Error("spazio pieno");
      [
        newTrackFileInput,
        newTrackTitleInput,
        newTrackArtistInput,
        newTrackCoverFileInput,
        newTrackCoverUrlInput,
      ].forEach((el) => {
        el.value = "";
      });
      renderTrackList();
      refreshTrackSelects();
      flash(trackMsg, `"${track.title}" aggiunta alla playlist ♥`);
    } catch {
      const bad = TRACKS.findIndex((t) => t.custom && created.includes(t.audioRef));
      if (bad !== -1) TRACKS.splice(bad, 1);
      created.forEach(dropRef);
      flash(trackMsg, "salvataggio non riuscito (spazio pieno?)", 4500);
    }
    addTrackBtn.disabled = false;
  });
}

if (saveTrackCoverBtn) {
  saveTrackCoverBtn.addEventListener("click", async () => {
    const track = TRACKS[currentTrackIdx];
    if (!track) return;
    const file = editTrackCoverFileInput.files[0];
    const url = editTrackCoverUrlInput.value.trim();
    if (!file && !url) return flash(trackMsg, "scegli un'immagine o incolla un link");
    saveTrackCoverBtn.disabled = true;
    if (!file && !(await canLoadImage(url))) {
      saveTrackCoverBtn.disabled = false;
      return flash(trackMsg, "il link non è un'immagine diretta (deve aprire solo la gif)", 5000);
    }
    try {
      const newRef = file ? await storeBlob("cv", await fileToImageBlob(file, 800)) : url;
      const oldRef = track.coverRef;
      track.coverRef = newRef;
      track.cover = await resolveRef(newRef);
      if (track.custom) {
        saveCustomTrackMetas();
      } else {
        const over = lsGet(COVER_OVER_KEY, {});
        over[track.id] = newRef;
        lsSet(COVER_OVER_KEY, over);
      }
      if (oldRef && oldRef !== newRef) dropRef(oldRef);
      showCoverOnPlayer(track);
      updateMediaSession(track);
      editTrackCoverFileInput.value = "";
      editTrackCoverUrlInput.value = "";
      flash(trackMsg, "copertina aggiornata ✦");
    } catch {
      flash(trackMsg, "salvataggio non riuscito (spazio pieno?)", 4500);
    }
    saveTrackCoverBtn.disabled = false;
  });
}

function deleteCustomTrack(idx) {
  const track = TRACKS[idx];
  if (!track || !track.custom) return;
  if (!confirm(`eliminare "${track.title}" dalla playlist?`)) return;
  const wasCurrent = idx === currentTrackIdx;
  if (wasCurrent && audio) audio.pause();
  TRACKS.splice(idx, 1);
  saveCustomTrackMetas();
  dropRef(track.audioRef);
  dropRef(track.coverRef);
  if (wasCurrent) {
    loadTrack(0, false);
  } else {
    if (idx < currentTrackIdx) currentTrackIdx -= 1;
    renderTrackList();
  }
  refreshTrackSelects();
}

loadCustomTracks();

// ==========================================
// 5. MEMORIES & MODAL CON CAROSELLO + CANZONE (gallerie salvate sul dispositivo)
// ==========================================
const GAL_KEY = "nfc_galleries_v2";
const memoriesGrid = document.getElementById("memoriesGrid");
const modal = document.getElementById("memoryModal");
const closeModalBtn = document.getElementById("closeModalBtn");
const modalTitle = document.getElementById("modalTitle");
const modalPhoto = document.getElementById("modalPhoto");
const photoCounter = document.getElementById("photoCounter");
const prevPhotoBtn = document.getElementById("prevPhotoBtn");
const nextPhotoBtn = document.getElementById("nextPhotoBtn");
const modalDate = document.getElementById("modalDate");
const modalDesc = document.getElementById("modalDesc");
const playMemorySongBtn = document.getElementById("playMemorySongBtn");

let activeMemory = null;
let activePhotoIdx = 0;
let photoToken = 0;

// Stato: gallerie predefinite (MEMORIES) + modifiche + gallerie nuove
function galState() {
  const s = lsGet(GAL_KEY, null);
  return {
    custom: Array.isArray(s && s.custom) ? s.custom : [],
    over: s && s.over && typeof s.over === "object" ? s.over : {},
    del: Array.isArray(s && s.del) ? s.del : [],
  };
}

function galList() {
  const st = galState();
  const defaults = MEMORIES.filter((m) => !st.del.includes(m.id)).map((m) => ({
    ...m,
    ...(st.over[m.id] || {}),
    isDefault: true,
  }));
  const custom = st.custom.map((c) => ({ ...c, isDefault: false }));
  return defaults.concat(custom).map((g) => ({ ...g, photos: Array.isArray(g.photos) ? [...g.photos] : [] }));
}

function saveGallery(g) {
  const st = galState();
  const data = {
    title: g.title,
    date: g.date,
    description: g.description,
    trackId: g.trackId || "",
    photos: [...g.photos],
  };
  if (g.isDefault) {
    st.over[g.id] = data;
  } else {
    const rec = { id: g.id, ...data };
    const i = st.custom.findIndex((c) => c.id === g.id);
    if (i >= 0) st.custom[i] = rec;
    else st.custom.push(rec);
  }
  return lsSet(GAL_KEY, st);
}

function refreshTrackSelects() {
  ["editGalleryTrackSelect", "newGalleryTrackSelect"].forEach((id) => {
    const sel = byId(id);
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML = "";
    const none = document.createElement("option");
    none.value = "";
    none.textContent = "Nessun brano associato";
    sel.appendChild(none);
    TRACKS.forEach((t) => {
      const o = document.createElement("option");
      o.value = t.id;
      o.textContent = t.title;
      sel.appendChild(o);
    });
    sel.value = TRACKS.some((t) => t.id === prev) ? prev : "";
  });
}

function renderMemoriesGrid() {
  if (!memoriesGrid) return;
  const list = galList();
  memoriesGrid.innerHTML = "";
  if (list.length === 0) {
    const p = document.createElement("p");
    p.className = "helper-text";
    p.style.gridColumn = "1 / -1";
    p.textContent = "nessuna galleria: premi + per crearne una.";
    memoriesGrid.appendChild(p);
    return;
  }
  list.forEach((g) => {
    const card = document.createElement("div");
    card.className = "memory-card";
    const img = document.createElement("img");
    img.alt = g.title;
    img.addEventListener("error", () => {
      img.style.visibility = "hidden";
    });
    resolveRef(g.photos[0] || g.thumb).then((u) => {
      if (u) img.src = u;
      else img.style.visibility = "hidden";
    });
    const title = document.createElement("div");
    title.className = "memory-card-title";
    title.textContent = g.title;
    card.append(img, title);
    card.addEventListener("click", () => openMemory(g));
    memoriesGrid.appendChild(card);
  });
}

async function updateModalPhoto() {
  if (!activeMemory) return;
  const photos = activeMemory.photos;
  if (photos.length === 0) {
    if (modalPhoto) {
      modalPhoto.removeAttribute("src");
      modalPhoto.alt = "nessuna foto";
    }
    if (photoCounter) photoCounter.textContent = "0 / 0";
    return;
  }
  activePhotoIdx = (activePhotoIdx + photos.length) % photos.length;
  if (photoCounter) photoCounter.textContent = `${activePhotoIdx + 1} / ${photos.length}`;
  const token = ++photoToken;
  const url = await resolveRef(photos[activePhotoIdx]);
  if (token !== photoToken) return;
  if (modalPhoto) {
    modalPhoto.alt = "Foto galleria";
    modalPhoto.src = url;
  }
}

function paintMemoryTexts() {
  if (!activeMemory) return;
  if (modalTitle) modalTitle.textContent = activeMemory.title.toUpperCase();
  if (modalDate) modalDate.textContent = activeMemory.date ? `Periodo: ${activeMemory.date}` : "";
  if (modalDesc) modalDesc.textContent = activeMemory.description || "";
  if (playMemorySongBtn) {
    const has = activeMemory.trackId && TRACKS.some((t) => t.id === activeMemory.trackId);
    playMemorySongBtn.style.display = has ? "" : "none";
  }
}

const editPanel = setupPlus("editGalleryToggleBtn", "editGalleryPanel");

function fillEditForm() {
  if (!activeMemory) return;
  byId("editGalleryTitleInput").value = activeMemory.title || "";
  byId("editGalleryDateInput").value = activeMemory.date || "";
  byId("editGalleryDescInput").value = activeMemory.description || "";
  refreshTrackSelects();
  byId("editGalleryTrackSelect").value = activeMemory.trackId || "";
  byId("addGalleryPhotosFileInput").value = "";
  byId("addGalleryPhotoUrlInput").value = "";
  flash(byId("editGalleryMsg"), "", 1);
}

function playAssociatedTrack(trackId) {
  if (!trackId || typeof loadTrack !== "function") return;
  const idx = TRACKS.findIndex((t) => t.id === trackId);
  if (idx !== -1) {
    loadTrack(idx, true);
  }
}

function closeMemoryModal() {
  if (!modal) return;
  modal.classList.add("hidden");
  editPanel.close();
}

function openMemory(mem) {
  activeMemory = { ...mem, photos: [...mem.photos] };
  activePhotoIdx = 0;
  paintMemoryTexts();
  fillEditForm();
  editPanel.close();
  updateModalPhoto();
  if (modal) modal.classList.remove("hidden");
  playAssociatedTrack(activeMemory.trackId);
}

if (prevPhotoBtn) {
  prevPhotoBtn.addEventListener("click", () => {
    activePhotoIdx -= 1;
    updateModalPhoto();
  });
}

if (nextPhotoBtn) {
  nextPhotoBtn.addEventListener("click", () => {
    activePhotoIdx += 1;
    updateModalPhoto();
  });
}

if (playMemorySongBtn) {
  playMemorySongBtn.addEventListener("click", () => {
    if (!activeMemory || !activeMemory.trackId) return;
    const idx = TRACKS.findIndex((t) => t.id === activeMemory.trackId);
    if (idx !== -1) {
      loadTrack(idx, true);
      if (modal) modal.classList.add("hidden");
    }
  });
}

if (closeModalBtn && modal) {
  closeModalBtn.addEventListener("click", closeMemoryModal);
}

if (modal) {
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeMemoryModal();
  });
}

// --- "+" NUOVA GALLERIA ---
const galleryPanel = setupPlus("galleryPlusBtn", "galleryAddPanel");
const galleryMsg = byId("galleryMsg");

async function storePhotoFiles(files) {
  const refs = [];
  for (const f of files) refs.push(await storeBlob("ph", await fileToImageBlob(f)));
  return refs;
}

const splitUrls = (s) =>
  s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

if (byId("createGalleryBtn")) {
  byId("createGalleryBtn").addEventListener("click", async () => {
    const btn = byId("createGalleryBtn");
    const files = [...byId("newGalleryPhotosFileInput").files];
    const urls = splitUrls(byId("newGalleryPhotoUrlInput").value);
    if (files.length === 0 && urls.length === 0) return flash(galleryMsg, "aggiungi almeno una foto ▣");
    btn.disabled = true;
    let stored = [];
    try {
      stored = await storePhotoFiles(files);
      const g = {
        id: uid("gal"),
        isDefault: false,
        title: byId("newGalleryTitleInput").value.trim() || "nuova galleria",
        date: byId("newGalleryDateInput").value.trim(),
        description: byId("newGalleryDescInput").value.trim(),
        trackId: byId("newGalleryTrackSelect").value,
        photos: urls.concat(stored),
      };
      if (!saveGallery(g)) throw new Error("spazio pieno");
      [
        "newGalleryTitleInput",
        "newGalleryDateInput",
        "newGalleryDescInput",
        "newGalleryPhotosFileInput",
        "newGalleryPhotoUrlInput",
      ].forEach((id) => {
        byId(id).value = "";
      });
      byId("newGalleryTrackSelect").value = "";
      renderMemoriesGrid();
      galleryPanel.close();
    } catch {
      stored.forEach(dropRef);
      flash(galleryMsg, "salvataggio non riuscito (spazio pieno?)", 4500);
    }
    btn.disabled = false;
  });
}

if (byId("resetGalleriesBtn")) {
  byId("resetGalleriesBtn").addEventListener("click", () => {
    if (!confirm("ripristinare le gallerie di default? le gallerie nuove e le modifiche andranno perse.")) return;
    const st = galState();
    st.custom.forEach((c) => c.photos.forEach(dropRef));
    Object.values(st.over).forEach((o) => (o.photos || []).forEach(dropRef));
    try {
      localStorage.removeItem(GAL_KEY);
    } catch {}
    renderMemoriesGrid();
    galleryPanel.close();
  });
}

// --- MODIFICA GALLERIA (si apre con il bottone dentro la finestra) ---
const editMsg = byId("editGalleryMsg");

if (byId("saveGalleryEditsBtn")) {
  byId("saveGalleryEditsBtn").addEventListener("click", async () => {
    if (!activeMemory) return;
    const btn = byId("saveGalleryEditsBtn");
    btn.disabled = true;
    let stored = [];
    try {
      stored = await storePhotoFiles([...byId("addGalleryPhotosFileInput").files]);
      const urls = splitUrls(byId("addGalleryPhotoUrlInput").value);
      const next = {
        ...activeMemory,
        title: byId("editGalleryTitleInput").value.trim() || activeMemory.title,
        date: byId("editGalleryDateInput").value.trim(),
        description: byId("editGalleryDescInput").value.trim(),
        trackId: byId("editGalleryTrackSelect").value,
        photos: activeMemory.photos.concat(urls, stored),
      };
      if (!saveGallery(next)) throw new Error("spazio pieno");
      activeMemory = next;
      byId("addGalleryPhotosFileInput").value = "";
      byId("addGalleryPhotoUrlInput").value = "";
      paintMemoryTexts();
      updateModalPhoto();
      renderMemoriesGrid();
      flash(editMsg, "salvato ♥");
    } catch {
      stored.forEach(dropRef);
      flash(editMsg, "salvataggio non riuscito (spazio pieno?)", 4500);
    }
    btn.disabled = false;
  });
}

if (byId("removeCurrentPhotoBtn")) {
  byId("removeCurrentPhotoBtn").addEventListener("click", () => {
    if (!activeMemory || activeMemory.photos.length === 0) return;
    if (!confirm("rimuovere questa foto dalla galleria?")) return;
    const [ref] = activeMemory.photos.splice(activePhotoIdx, 1);
    saveGallery(activeMemory);
    dropRef(ref);
    if (activePhotoIdx >= activeMemory.photos.length) activePhotoIdx = 0;
    updateModalPhoto();
    renderMemoriesGrid();
  });
}

if (byId("deleteGalleryBtn")) {
  byId("deleteGalleryBtn").addEventListener("click", () => {
    if (!activeMemory) return;
    if (!confirm(`eliminare la galleria "${activeMemory.title}"?`)) return;
    const st = galState();
    if (activeMemory.isDefault) {
      if (!st.del.includes(activeMemory.id)) st.del.push(activeMemory.id);
      delete st.over[activeMemory.id];
    } else {
      st.custom = st.custom.filter((c) => c.id !== activeMemory.id);
    }
    lsSet(GAL_KEY, st);
    activeMemory.photos.forEach(dropRef);
    activeMemory = null;
    if (modal) modal.classList.add("hidden");
    renderMemoriesGrid();
  });
}

refreshTrackSelects();
renderMemoriesGrid();

// ==========================================
// 6. ARCADE GAMES (CUSTOM PAC-MAN + TAMAGOTCHI IFRAME)
// ==========================================
const subButtons = document.querySelectorAll(".arcade-switcher .retro-btn");
const gameBoxes = document.querySelectorAll(".game-box");

subButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    subButtons.forEach((b) => b.classList.remove("active-sub"));
    gameBoxes.forEach((g) => g.classList.remove("active-game"));

    btn.classList.add("active-sub");
    const targetBox = document.getElementById(`game-${btn.dataset.game}`);
    if (targetBox) {
      targetBox.classList.add("active-game");
    }
    syncArcadeLayout();
  });
});

// === UPGRADED 80s PAC-MAN (vanilla JS - JULIA) ===
(function initUpgradedJuliaPacman() {
  var canvas = document.getElementById("pacCanvas");
  var ctx = canvas ? canvas.getContext("2d") : null;
  var scoreEl = document.getElementById("pacScore");
  var bestEl = document.getElementById("pacBest");
  var levelEl = document.getElementById("pacLevel");
  var livesEl = document.getElementById("pacLives");
  var startBtn = document.getElementById("startPacBtn");
  var pauseBtn = document.getElementById("pausePacBtn");
  var muteBtn = document.getElementById("mutePacBtn");
  var ov = document.getElementById("pacOverlay");
  var ovTitle = document.getElementById("pacOverlayTitle");
  var ovSub = document.getElementById("pacOverlaySub");
  var dpad = document.querySelectorAll("#game-pacman .dpad-btn");
  if (!canvas || !ctx) return;

  var BEST_KEY = "nfc_pacman_best_v1";
  var TILE = 20;
  var BASE_MAP = [
    "#################",
    "#o......#......o#",
    "#.##.##.#.##.##.#",
    "#...............#",
    "#.##.#.###.#.##.#",
    "#....#..#..#....#",
    "####.##   ##.####",
    "T   .  # #  .   T",
    "####.# GGG #.####",
    "#....# ### #....#",
    "#.##.... ....##.#",
    "#..#.#.###.#.#..#",
    "#..#.#..#..#.#..#",
    "#o.............o#",
    "#################"
  ];
  var ROWS = BASE_MAP.length;
  var COLS = BASE_MAP[0].length;
  canvas.width = COLS * TILE;
  canvas.height = ROWS * TILE;

  // Preserved original JULIA ghost names & palette
  var GHOST_DEF = [
    { name: "E", color: "#ff4fa3", x: 8, y: 8 },
    { name: "MANU", color: "#7ce043", x: 7, y: 8 },
    { name: "ELE", color: "#ff9ecb", x: 9, y: 8 },
    { name: "GAY", color: "#a7f06b", x: 8, y: 7 }
  ];

  var sfxOn = true;
  var actx = null;
  function tone(f, d, type, v, delay) {
    if (!sfxOn) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      actx = actx || new AC();
      if (actx.state === "suspended") actx.resume();
      var t = actx.currentTime + (delay || 0);
      var o = actx.createOscillator();
      var g = actx.createGain();
      o.type = type || "square";
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(v || 0.05, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(g);
      g.connect(actx.destination);
      o.start(t);
      o.stop(t + d);
    } catch (e) {}
  }

  var state = "IDLE"; // IDLE, PLAYING, PAUSED, GAME_OVER
  var map = [];
  var score = 0;
  var best = Number(localStorage.getItem(BEST_KEY) || "0") || 0;
  var level = 1;
  var lives = 3;
  var frightened = 0;
  var tick = 0;
  var pac = { x: 8, y: 13, dir: "left", next: "left", mouth: 0 };
  var ghosts = [];
  var wakaToggle = false;

  function loadMap() {
    map = BASE_MAP.map(function (r) { return r.split(""); });
  }
  function resetActors() {
    pac = { x: 8, y: 13, dir: "left", next: "left", mouth: 0 };
    ghosts = GHOST_DEF.map(function (g) {
      return { name: g.name, color: g.color, x: g.x, y: g.y, homeX: g.x, homeY: g.y, dir: "up" };
    });
  }
  function updateHud() {
    if (scoreEl) scoreEl.textContent = String(score).padStart(2, "0");
    if (bestEl) bestEl.textContent = String(best).padStart(2, "0");
    if (levelEl) levelEl.textContent = String(level);
    if (livesEl) livesEl.textContent = "●".repeat(Math.max(0, lives)) || "—";
    if (pauseBtn) pauseBtn.textContent = state === "PAUSED" ? "RESUME" : "PAUSE";
    if (muteBtn) muteBtn.textContent = sfxOn ? "SFX ON" : "MUTED";
  }
  function showOv(title, sub) {
    if (!ov) return;
    if (!title) { ov.classList.add("hidden"); return; }
    ov.classList.remove("hidden");
    if (ovTitle) ovTitle.textContent = title;
    if (ovSub) ovSub.textContent = sub || "";
  }
  function canWalk(x, y) {
    if (y === 7 && (x < 0 || x >= COLS)) return true;
    if (y < 0 || y >= ROWS || x < 0 || x >= COLS) return false;
    return map[y][x] !== "#";
  }
  function delta(d) {
    if (d === "up") return { dx: 0, dy: -1 };
    if (d === "down") return { dx: 0, dy: 1 };
    if (d === "left") return { dx: -1, dy: 0 };
    return { dx: 1, dy: 0 };
  }
  function dotsLeft() {
    var c = 0;
    for (var y = 0; y < ROWS; y++)
      for (var x = 0; x < COLS; x++)
        if (map[y][x] === "." || map[y][x] === "o") c++;
    return c;
  }
  function setDir(d) {
    if (!d) return;
    pac.next = d;
    if (state === "IDLE" || state === "GAME_OVER") startNewGame();
  }
  function startNewGame() {
    score = 0;
    level = 1;
    lives = 3;
    frightened = 0;
    loadMap();
    resetActors();
    state = "PLAYING";
    showOv("", "");
    updateHud();
    tone(523, 0.09, "square", 0.05, 0);
    tone(659, 0.09, "square", 0.05, 0.09);
    tone(784, 0.14, "square", 0.05, 0.18);
  }
  function togglePause() {
    if (state === "PLAYING") { state = "PAUSED"; showOv("PAUSED", "PREMI RESUME"); updateHud(); }
    else if (state === "PAUSED") { state = "PLAYING"; showOv("", ""); updateHud(); }
  }
  function isPacVisible() {
    var tab = document.getElementById("tab-arcade");
    var box = document.getElementById("game-pacman");
    return Boolean(tab && tab.classList.contains("active") && box && box.classList.contains("active-game"));
  }
  function step() {
    if (state !== "PLAYING" || !isPacVisible()) return;
    tick++;
    pac.mouth = (pac.mouth + 1) % 2;

    var nd = delta(pac.next);
    if (canWalk(pac.x + nd.dx, pac.y + nd.dy)) pac.dir = pac.next;
    var cd = delta(pac.dir);
    var nx = pac.x + cd.dx, ny = pac.y + cd.dy;
    if (canWalk(nx, ny)) {
      if (ny === 7 && nx < 0) nx = COLS - 1;
      else if (ny === 7 && nx >= COLS) nx = 0;
      pac.x = nx; pac.y = ny;
    }

    var cell = map[pac.y][pac.x];
    if (cell === ".") {
      map[pac.y][pac.x] = " ";
      score += 10;
      wakaToggle = !wakaToggle;
      tone(wakaToggle ? 440 : 340, 0.04, "triangle", 0.04);
    } else if (cell === "o") {
      map[pac.y][pac.x] = " ";
      score += 50;
      frightened = 36;
      tone(220, 0.12, "square", 0.06, 0);
      tone(520, 0.14, "square", 0.06, 0.08);
    }
    if (score > best) { best = score; localStorage.setItem(BEST_KEY, String(best)); }

    if (frightened > 0) frightened--;

    var moveGhost = tick % Math.max(2, 4 - Math.min(2, level - 1)) === 0 || (frightened === 0 && tick % 2 === 0);
    if (moveGhost) {
      var dirs = ["up", "down", "left", "right"];
      ghosts.forEach(function (g) {
        var opts = dirs.filter(function (d) {
          var v = delta(d);
          return canWalk(g.x + v.dx, g.y + v.dy);
        });
        if (!opts.length) return;
        opts.sort(function (a, b) {
          var va = delta(a), vb = delta(b);
          var da = Math.abs(g.x + va.dx - pac.x) + Math.abs(g.y + va.dy - pac.y);
          var db = Math.abs(g.x + vb.dx - pac.x) + Math.abs(g.y + vb.dy - pac.y);
          return frightened > 0 ? db - da : da - db;
        });
        var pick = Math.random() < 0.72 ? opts[0] : opts[Math.floor(Math.random() * opts.length)];
        var mv = delta(pick);
        g.x = g.x + mv.dx;
        g.y = g.y + mv.dy;
        if (g.y === 7 && g.x < 0) g.x = COLS - 1;
        else if (g.y === 7 && g.x >= COLS) g.x = 0;
        g.dir = pick;
      });
    }

    for (var i = 0; i < ghosts.length; i++) {
      var g = ghosts[i];
      if (g.x === pac.x && g.y === pac.y) {
        if (frightened > 0) {
          score += 200;
          if (score > best) { best = score; localStorage.setItem(BEST_KEY, String(best)); }
          g.x = g.homeX; g.y = g.homeY;
          tone(780, 0.14, "square", 0.06);
        } else {
          lives--;
          tone(260, 0.2, "sawtooth", 0.06, 0);
          tone(140, 0.3, "sawtooth", 0.06, 0.16);
          if (lives <= 0) {
            state = "GAME_OVER";
            showOv("GAME OVER", "PREMI PLAY");
          } else {
            resetActors();
            frightened = 0;
          }
          break;
        }
      }
    }

    if (dotsLeft() === 0) {
      level++;
      score += 100;
      loadMap();
      resetActors();
      frightened = 0;
      tone(523, 0.08, "square", 0.06, 0);
      tone(659, 0.08, "square", 0.06, 0.09);
      tone(784, 0.08, "square", 0.06, 0.18);
      tone(1046, 0.18, "square", 0.06, 0.27);
    }

    updateHud();
    draw();
  }

  function draw() {
    ctx.fillStyle = "#08060a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (var y = 0; y < ROWS; y++) {
      for (var x = 0; x < COLS; x++) {
        var ch = map[y][x];
        var px = x * TILE, py = y * TILE;
        if (ch === "#") {
          ctx.fillStyle = "#231020";
          ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
          ctx.strokeStyle = "#ff4fa3";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
        } else if (ch === ".") {
          ctx.fillStyle = "#ff9ecb";
          ctx.beginPath();
          ctx.arc(px + TILE / 2, py + TILE / 2, 2.3, 0, Math.PI * 2);
          ctx.fill();
        } else if (ch === "o") {
          ctx.fillStyle = "#ffd84d";
          ctx.beginPath();
          ctx.arc(px + TILE / 2, py + TILE / 2, 5 + (tick % 2), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    var cx = pac.x * TILE + TILE / 2, cy = pac.y * TILE + TILE / 2;
    var ang = pac.dir === "right" ? 0 : pac.dir === "down" ? Math.PI / 2 : pac.dir === "left" ? Math.PI : -Math.PI / 2;
    var mouth = pac.mouth ? 0.65 : 0.16;
    ctx.fillStyle = "#ffd84d";
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, TILE * 0.44, ang + mouth, ang + Math.PI * 2 - mouth);
    ctx.closePath();
    ctx.fill();

    ghosts.forEach(function (g) {
      var gx = g.x * TILE + TILE / 2, gy = g.y * TILE + TILE / 2;
      var col = frightened > 0 ? (frightened < 10 && tick % 2 ? "#ffffff" : "#2563eb") : g.color;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(gx, gy - 1, TILE * 0.42, Math.PI, 0);
      ctx.lineTo(gx + TILE * 0.42, gy + TILE * 0.38);
      ctx.lineTo(gx - TILE * 0.42, gy + TILE * 0.38);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(gx - 3, gy - 2, 2.3, 0, Math.PI * 2);
      ctx.arc(gx + 3, gy - 2, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1c1c1c";
      ctx.beginPath();
      ctx.arc(gx - 3, gy - 2, 1.1, 0, Math.PI * 2);
      ctx.arc(gx + 3, gy - 2, 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = "bold 6px Space Mono, monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff";
      ctx.fillText(g.name, gx, gy - 10);
    });
  }

  dpad.forEach(function (b) { b.addEventListener("click", function () { setDir(b.dataset.dir); }); });
  if (startBtn) startBtn.addEventListener("click", startNewGame);
  if (pauseBtn) pauseBtn.addEventListener("click", togglePause);
  if (muteBtn) muteBtn.addEventListener("click", function () { sfxOn = !sfxOn; updateHud(); });

  window.addEventListener("keydown", function (e) {
    if (!isPacVisible()) return;
    if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].indexOf(e.key) >= 0) e.preventDefault();
    if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") setDir("up");
    else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") setDir("down");
    else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") setDir("left");
    else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") setDir("right");
    else if (e.key === "p" || e.key === "P") togglePause();
  });

  var tx = 0, ty = 0;
  canvas.addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  canvas.addEventListener("touchend", function (e) {
    var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
    setDir(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
  });

  loadMap();
  resetActors();
  updateHud();
  draw();
  setInterval(step, 175);
})();

// ==========================================
// 7. DIARIO PRIVATO (SEMPRE VISIBILE + MODIFICA + FOTO + ELIMINA)
// ==========================================
const DIARY_KEY = "nfc_private_diary_v1";
const DIARY_DRAFT_KEY = "nfc_private_diary_draft_v1";
const DIARY_BLUR_KEY = "nfc_private_diary_blur_v1";
const diaryInput = document.getElementById("diaryInput");
const diaryTitle = document.getElementById("diaryTitle");
const diaryMood = document.getElementById("diaryMood");
const saveDiaryBtn = document.getElementById("saveDiaryBtn");
const exportDiaryBtn = document.getElementById("exportDiaryBtn");
const diaryEntriesEl = document.getElementById("diaryEntries");
const dyStats = document.getElementById("dyStats");
const dyToday = document.getElementById("dyToday");
const dyCount = document.getElementById("dyCount");
const dyDraft = document.getElementById("dyDraft");
const dyCancelBtn = document.getElementById("dyCancelBtn");
const dyPromptBtn = document.getElementById("dyPromptBtn");
const dySearch = document.getElementById("dySearch");
const dyMoodFilter = document.getElementById("dyMoodFilter");
const dyFavFilter = document.getElementById("dyFavFilter");
const dyBlurBtn = document.getElementById("dyBlurBtn");

const DY_PROMPTS = [
  "una cosa che oggi mi ha fatto sorridere...",
  "se potessi dire una cosa senza conseguenze, direi...",
  "oggi sono grata per...",
  "una cosa che sto rimandando e perche'...",
  "la canzone che mi descrive oggi e'...",
  "una persona a cui penso e cosa vorrei dirle...",
  "cosa mi farebbe stare meglio adesso?",
  "una piccola vittoria di oggi...",
  "una paura che ho e cosa direbbe la me di tra un anno...",
  "il momento migliore della giornata e' stato...",
  "una cosa che voglio fare prima della fine del mese...",
  "oggi mi sono sentita... perche'...",
];

let dyEditingId = null;
let dyFavOnly = false;
let dyBlur = localStorage.getItem(DIARY_BLUR_KEY) === "1";
let dyDraftTimer = null;

function dyNormalize(e) {
  const ts = e.ts || parseInt(String(e.id).split("-")[0], 10) || Date.now();
  return { ...e, ts, title: e.title || "", fav: Boolean(e.fav), edited: Boolean(e.edited) };
}

function getDiaryEntries() {
  try {
    const list = JSON.parse(localStorage.getItem(DIARY_KEY) || "[]");
    return Array.isArray(list) ? list.map(dyNormalize) : [];
  } catch {
    return [];
  }
}

function saveDiaryEntries(entries) {
  try {
    localStorage.setItem(DIARY_KEY, JSON.stringify(entries));
  } catch (err) {
    alert("Memoria piena: non riesco a salvare. Togli qualche foto o elimina una nota vecchia.");
    throw err;
  }
  if (window.dySyncPush) window.dySyncPush(entries);
}

function deleteDiaryEntry(id) {
  if (!confirm("Eliminare questa nota? Non si puo' annullare.")) return;
  saveDiaryEntries(getDiaryEntries().filter((item) => item.id !== id));
  if (dyEditingId === id) dyResetForm();
  renderDiaryEntries();
}

function applyMoodPublishedStyle() {
  if (!diaryMood) return;
  diaryMood.classList.add("diary-published-text");
  diaryMood.style.setProperty("color", "#ff4fa3", "important");
  diaryMood.style.setProperty("font-weight", "bold", "important");
}

const dyWords = (s) => (s.trim() ? s.trim().split(/\s+/).length : 0);
const dyDayKey = (ts) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

function dyMoodClass(m) {
  const s = String(m).toLowerCase();
  if (s.includes("chill")) return "dy-m-chill";
  if (s.includes("happy")) return "dy-m-happy";
  if (s.includes("overthinker")) return "dy-m-over";
  if (s.includes("power")) return "dy-m-power";
  if (s.includes("tired")) return "dy-m-tired";
  return "";
}

function dyDayLabel(ts) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  const diff = Math.round((today - d) / 86400000);
  if (diff === 0) return "oggi";
  if (diff === 1) return "ieri";
  return new Date(ts).toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

function dyRenderStats(entries) {
  if (!dyStats) return;
  const days = new Set(entries.map((e) => dyDayKey(e.ts)));
  let streak = 0;
  const cur = new Date();
  if (!days.has(dyDayKey(cur.getTime()))) cur.setDate(cur.getDate() - 1);
  while (days.has(dyDayKey(cur.getTime()))) {
    streak++;
    cur.setDate(cur.getDate() - 1);
  }
  const counts = {};
  entries.forEach((e) => {
    counts[e.mood] = (counts[e.mood] || 0) + 1;
  });
  const top = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
  const words = entries.reduce((a, e) => a + dyWords(e.text), 0);
  dyStats.innerHTML = "";
  [
    [String(entries.length), "note"],
    [`${streak}🔥`, "giorni di fila"],
    [String(words), "parole"],
    [top ? top : "-", "mood top"],
  ].forEach(([v, l]) => {
    const box = document.createElement("div");
    box.className = "dy-stat";
    const b = document.createElement("b");
    b.textContent = v;
    if (l === "mood top" && top) b.className = `dy-mood ${dyMoodClass(top)}`;
    const s = document.createElement("span");
    s.textContent = l;
    box.append(b, s);
    dyStats.appendChild(box);
  });
}

function renderDiaryEntries() {
  if (!diaryEntriesEl) return;
  const all = getDiaryEntries();
  dyRenderStats(all);
  diaryEntriesEl.innerHTML = "";

  if (all.length === 0) {
    diaryEntriesEl.innerHTML = `<p class="helper-text">scriviiiii amooooo</p>`;
    return;
  }

  const q = (dySearch ? dySearch.value : "").trim().toLowerCase();
  const mf = dyMoodFilter ? dyMoodFilter.value : "";
  const entries = all.filter(
    (e) =>
      (!mf || e.mood === mf) &&
      (!q || `${e.title} ${e.text} ${e.mood}`.toLowerCase().includes(q)),
  );
  if (entries.length === 0) {
    diaryEntriesEl.innerHTML = `<p class="helper-text">nessuna nota trovata ( ・_・)</p>`;
    return;
  }

  let lastDay = "";
  entries.forEach((entry) => {
    const dk = dyDayKey(entry.ts);
    if (dk !== lastDay) {
      lastDay = dk;
      const h = document.createElement("div");
      h.className = "dy-day";
      h.textContent = dyDayLabel(entry.ts);
      diaryEntriesEl.appendChild(h);
    }

    const card = document.createElement("article");
    card.className = "diary-note dy-note" + (dyBlur ? " dy-blurred" : "");

    const head = document.createElement("div");
    head.className = "diary-note-head";
    const meta = document.createElement("div");
    meta.className = "dy-meta";
    const time = document.createElement("span");
    time.className = "dy-time";
    time.textContent =
      new Date(entry.ts).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }) +
      (entry.edited ? " · modificata" : "");
    const mood = document.createElement("span");
    mood.className = `dy-mood ${dyMoodClass(entry.mood)}`;
    mood.textContent = entry.mood;
    meta.append(time, mood);

    head.append(meta);
    card.appendChild(head);

    if (entry.title) {
      const t = document.createElement("div");
      t.className = "dy-title";
      t.textContent = entry.title;
      card.appendChild(t);
    }
    const body = document.createElement("div");
    body.className = "dy-body";
    body.textContent = entry.text;
    card.appendChild(body);
    if (Array.isArray(entry.tags) && entry.tags.length) {
      const row = document.createElement("div");
      row.className = "dy-tags";
      entry.tags.forEach((t) => {
        const chip = document.createElement("span");
        chip.className = "dy-tag";
        chip.textContent = "#" + t;
        row.appendChild(chip);
      });
      card.appendChild(row);
    }
    // se le foto danno errore, la nota si vede lo stesso
    try {
      if (window.dyFotoRender) dyFotoRender(card, entry.photos);
    } catch (err) {
      console.error("Errore foto nota:", err);
    }

    const foot = document.createElement("div");
    foot.className = "dy-foot";
    const wc = document.createElement("span");
    wc.textContent = `${dyWords(entry.text)} parole`;
    const acts = document.createElement("span");
    acts.className = "dy-acts";
    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "dy-link";
    editBtn.textContent = "MODIFICA";
    editBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      dyStartEdit(entry);
    });
    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "delete-note-btn";
    delBtn.textContent = "ELIMINA";
    delBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      deleteDiaryEntry(entry.id);
    });
    acts.append(editBtn, delBtn);
    foot.append(wc, acts);
    card.appendChild(foot);

    card.addEventListener("click", () => {
      if (dyBlur) card.classList.toggle("dy-revealed");
    });
    diaryEntriesEl.appendChild(card);
  });
}

// i tag li gestisce questo file (star-features.js non li tocca)
window.SS_APP_TAGS = true;
function dyTagsInput() {
  let input = document.getElementById("diaryTags");
  if (!input && diaryTitle) {
    input = document.createElement("input");
    input.type = "text";
    input.id = "diaryTags";
    input.className = "retro-select";
    input.maxLength = 120;
    input.placeholder = "tag separati da virgola: scuola, amore";
    diaryTitle.after(input);
  }
  return input;
}
dyTagsInput();

function dyUpdateCount() {
  if (dyCount && diaryInput) dyCount.textContent = `${dyWords(diaryInput.value)} parole`;
}

function dyResetForm() {
  dyEditingId = null;
  if (dyTagsInput()) dyTagsInput().value = "";
  if (window.dyFotoReset) dyFotoReset();
  if (diaryInput) diaryInput.value = "";
  if (diaryTitle) diaryTitle.value = "";
  if (saveDiaryBtn) saveDiaryBtn.textContent = "salva nota";
  if (dyCancelBtn) dyCancelBtn.hidden = true;
  localStorage.removeItem(DIARY_DRAFT_KEY);
  if (dyDraft) dyDraft.textContent = "";
  dyUpdateCount();
}

function dyStartEdit(entry) {
  dyEditingId = entry.id;
  if (dyTagsInput()) dyTagsInput().value = (Array.isArray(entry.tags) ? entry.tags : []).join(", ");
  diaryInput.value = entry.text || "";
  diaryTitle.value = entry.title || "";
  diaryMood.value = entry.mood;
  if (window.dyFotoLoad) dyFotoLoad(entry.photos);
  saveDiaryBtn.textContent = "aggiorna nota";
  dyCancelBtn.hidden = false;
  dyUpdateCount();
  diaryInput.scrollIntoView({ behavior: "smooth", block: "center" });
  diaryInput.focus();
}

function dySaveDraft() {
  if (dyEditingId) return;
  clearTimeout(dyDraftTimer);
  dyDraftTimer = setTimeout(() => {
    const text = diaryInput.value,
      title = diaryTitle.value;
    if (text.trim() || title.trim()) {
      localStorage.setItem(DIARY_DRAFT_KEY, JSON.stringify({ text, title, mood: diaryMood.value }));
      dyDraft.textContent = "bozza salvata ✓";
    } else {
      localStorage.removeItem(DIARY_DRAFT_KEY);
      dyDraft.textContent = "";
    }
  }, 500);
}

if (saveDiaryBtn && diaryInput && diaryMood) {
  if (dyToday)
    dyToday.textContent = new Date().toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });

  if (dyMoodFilter) {
    dyMoodFilter.innerHTML =
      `<option value="">tutti i mood</option>` +
      Array.from(diaryMood.options)
        .map((o) => `<option value="${o.value.replace(/"/g, "&quot;")}">${o.textContent}</option>`)
        .join("");
    dyMoodFilter.addEventListener("change", renderDiaryEntries);
  }
  if (dySearch) dySearch.addEventListener("input", renderDiaryEntries);
  if (dyFavFilter)
    dyFavFilter.addEventListener("click", () => {
      dyFavOnly = !dyFavOnly;
      dyFavFilter.setAttribute("aria-pressed", String(dyFavOnly));
      dyFavFilter.classList.toggle("on", dyFavOnly);
      renderDiaryEntries();
    });
  if (dyBlurBtn) {
    dyBlurBtn.setAttribute("aria-pressed", String(dyBlur));
    dyBlurBtn.classList.toggle("on", dyBlur);
    dyBlurBtn.addEventListener("click", () => {
      dyBlur = !dyBlur;
      localStorage.setItem(DIARY_BLUR_KEY, dyBlur ? "1" : "0");
      dyBlurBtn.setAttribute("aria-pressed", String(dyBlur));
      dyBlurBtn.classList.toggle("on", dyBlur);
      renderDiaryEntries();
    });
  }
  if (dyPromptBtn)
    dyPromptBtn.addEventListener("click", () => {
      const p = DY_PROMPTS[Math.floor(Math.random() * DY_PROMPTS.length)];
      diaryInput.value = diaryInput.value.trim() ? `${diaryInput.value.trim()}\n\n${p} ` : `${p} `;
      dyUpdateCount();
      dySaveDraft();
      diaryInput.focus();
    });
  if (dyCancelBtn) dyCancelBtn.addEventListener("click", dyResetForm);

  diaryInput.addEventListener("input", () => {
    dyUpdateCount();
    dySaveDraft();
  });
  diaryTitle.addEventListener("input", dySaveDraft);
  diaryMood.addEventListener("change", dySaveDraft);

  try {
    const d = JSON.parse(localStorage.getItem(DIARY_DRAFT_KEY) || "null");
    if (d && (d.text || d.title)) {
      diaryInput.value = d.text || "";
      diaryTitle.value = d.title || "";
      if (d.mood) diaryMood.value = d.mood;
      dyDraft.textContent = "bozza ripristinata";
    }
  } catch {}
  dyUpdateCount();

  saveDiaryBtn.addEventListener("click", () => {
    const text = diaryInput.value.trim();
    const fotos = window.dyFotoGet ? dyFotoGet() : [];
    if (!text && !fotos.length) return;
    const title = diaryTitle.value.trim();
    const tags = String(dyTagsInput()?.value || "")
      .split(/[,、，]/)
      .map((t) => t.trim().replace(/^#+/, ""))
      .filter(Boolean)
      .slice(0, 12);

    const entries = getDiaryEntries();

    if (dyEditingId) {
      const it = entries.find((x) => x.id === dyEditingId);
      if (it) {
        it.text = text;
        it.title = title;
        it.mood = diaryMood.value;
        it.edited = true;
        it.tags = tags;
        it.photos = fotos;
      }
    } else {
      const ts = Date.now();
      entries.unshift({
        id: `${ts}-${Math.random().toString(36).slice(2, 7)}`,
        ts,
        date: new Date(ts).toLocaleString("it-IT", { dateStyle: "short", timeStyle: "short" }),
        mood: diaryMood.value,
        title,
        text,
        tags,
        published: true,
        photos: fotos,
      });
    }

    saveDiaryEntries(entries);
    dyResetForm();
    renderDiaryEntries();
    applyMoodPublishedStyle();
  });
}

if (exportDiaryBtn) {
  exportDiaryBtn.addEventListener("click", () => {
    const entries = getDiaryEntries();
    const content = entries
      .map(
        (e) =>
          `[${new Date(e.ts).toLocaleString("it-IT", { dateStyle: "short", timeStyle: "short" })}] (${e.mood})${(e.tags || []).map((t) => " #" + t).join("")}\n${e.title ? e.title + "\n" : ""}${e.text}\n-------------------`,
      )
      .join("\n");
    const blob = new Blob([content || "Nessuna nota salvata."], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "diario-privato.txt";
    a.click();
    URL.revokeObjectURL(url);
  });
}

renderDiaryEntries();

// ===== EXTRAS: interazioni in più (non toccano la logica esistente) =====
if (typeof OPEN_WHEN === "undefined") window.OPEN_WHEN = [];
(() => {
  const $ = (id) => document.getElementById(id);
  let ac = null;
  function pop(freq) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(),
        g = ac.createGain();
      o.type = "square";
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.06, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.06);
      o.connect(g);
      g.connect(ac.destination);
      o.start();
      o.stop(ac.currentTime + 0.06);
    } catch {}
  }
  const buzz = (ms) => {
    try {
      navigator.vibrate && navigator.vibrate(ms);
    } catch {}
  };

  // 1. cuoricini dove tocchi
  const glyphs = ["♥", "✦", "★", "♡"],
    cols = ["#ff4fa3", "#ff9ecb", "#7ce043"];
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (e.target.closest("input, textarea, select, .bubble-grid, canvas")) return;
      for (let i = 0; i < 3; i++) {
        const s = document.createElement("span");
        s.className = "fx-heart";
        s.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
        s.style.left = e.clientX - 8 + "px";
        s.style.top = e.clientY - 8 + "px";
        s.style.color = cols[Math.floor(Math.random() * cols.length)];
        s.style.fontSize = 12 + Math.random() * 10 + "px";
        s.style.setProperty("--dx", (Math.random() - 0.5) * 60 + "px");
        document.body.appendChild(s);
        setTimeout(() => s.remove(), 950);
      }
    },
    { passive: true },
  );

  // 2. countdown a compleanno
  const letterBody = document.querySelector("#tab-letter .panel-body");
  if (letterBody) {
    const box = document.createElement("div");
    box.className = "countdown";

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const targetYear =
      now.getMonth() > 2 || (now.getMonth() === 2 && now.getDate() > 20) ? now.getFullYear() + 1 : now.getFullYear();
    const targetDate = new Date(targetYear, 2, 20);

    const days = Math.round((targetDate - today) / 864e5);

    box.innerHTML =
      days === 0
        ? "★ <strong>お誕生日おめでとう！！！</strong> ★"
        : `compleanno tra <strong>${days}</strong> ${days === 1 ? "giorno" : "giorni"} ♥`;

    letterBody.prepend(box);
  }

  // 3. barra LCD = play/pausa dal mini player
  const mini = $("nowPlayingMini"),
    audio = $("audioPlayer");
  if (mini && audio)
    mini.addEventListener("click", () => (audio.paused ? audio.play().catch(() => {}) : audio.pause()));

  // 4. memories: swipe sulla foto + tastiera
  const photo = $("modalPhoto"),
    modal = $("memoryModal");
  if (photo) {
    let sx = 0;
    photo.addEventListener("touchstart", (e) => (sx = e.touches[0].clientX), { passive: true });
    photo.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 40) $(dx < 0 ? "nextPhotoBtn" : "prevPhotoBtn").click();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (!modal || modal.classList.contains("hidden")) return;
    if (e.key === "ArrowRight") $("nextPhotoBtn").click();
    if (e.key === "ArrowLeft") $("prevPhotoBtn").click();
    if (e.key === "Escape") $("closeModalBtn").click();
  });

  // 5. Pac-Man: swipe sul canvas (iPhone/iPad)
  const pc = $("pacCanvas");
  if (pc && typeof setPacDir === "function") {
    let tx = 0,
      ty = 0;
    pc.addEventListener(
      "touchstart",
      (e) => {
        tx = e.touches[0].clientX;
        ty = e.touches[0].clientY;
      },
      { passive: true },
    );
    pc.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - tx,
        dy = e.changedTouches[0].clientY - ty;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
      setPacDir(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
    });
  }
  const hint = document.querySelector("#game-pacman .helper-text");
  if (hint) hint.textContent = "frecce / WASD, P per pausa, pulsanti o swipe. nemici: E, MANU, ELE, GAY.";

  // 6. bubble wrap infinito
  const grid = $("bubbleGrid"),
    cnt = $("bubbleCount"),
    tot = $("bubbleTotal"),
    KEY = "nfc_bubbles_total_v1";
  if (grid) {
    let total = Number(localStorage.getItem(KEY) || 0),
      left = 0;
    const N = () => (window.innerWidth >= 700 ? 64 : 48);
    const fill = () => {
      grid.innerHTML = "";
      left = N();
      for (let i = 0; i < left; i++) {
        const b = document.createElement("div");
        b.className = "bubble";
        grid.appendChild(b);
      }
      cnt.textContent = "0";
    };
    const popEl = (el) => {
      if (!el || !el.classList.contains("bubble") || el.classList.contains("popped")) return;
      el.classList.add("popped");
      buzz(15);
      pop(300 + Math.random() * 500);
      total++;
      left--;
      cnt.textContent = String(N() - left);
      tot.textContent = total;
      try {
        localStorage.setItem(KEY, String(total));
      } catch {}
      if (left === 0) setTimeout(fill, 600);
    };
    let down = false;
    grid.addEventListener("pointerdown", (e) => {
      down = true;
      popEl(e.target);
    });
    grid.addEventListener("pointermove", (e) => {
      if (down) popEl(document.elementFromPoint(e.clientX, e.clientY));
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach((t) => grid.addEventListener(t, () => (down = false)));
    $("resetBubblesBtn").addEventListener("click", fill);
    tot.textContent = total;
    fill();
  }
})();
// ===== EXTRAS 2: personalizza qui i testi! =====

const FORTUNES = [
  "frocia ＞︿＜",
  "bevi un bicchiere d'acqua, baka.",
  "il 2027 sarà tuo. prenditelo.",
  "fra oggi potresti incontrare l'uomo della tua vita. ma probabilmente è un npc e devi ascoltare 14 minuti di dialogo per scoprirlo.",
  "il tuo uomo ideale esiste, ma sta facendo una quest secondaria e non ha ancora sbloccato la funzione messaggi.",
  "avdol ci manca. soprattutto perché almeno lui sapeva quando comparire e quando sparire, a differenza di certi uomini.",
  "il tuo stand si chiama 'summer 4ever'. ha un'abilità rarissima: trovare un uomo con la U maiuscola.",
  "genshin ti ha insegnato la pazienza: puoi aspettare mesi un uomo e poi passare un'ora a sentire un pescatore parlare di granchi.",
  "oggi è un buon giorno per pullare. non per un uomo, quello lo trovi solo nel banner delle delusioni.",
  "baka ＞︿＜",
  "avdol sarebbe fiero di te. probabilmente. non possiamo chiederglielo, ed è proprio questo il problema.",
  "fra immagina trovare uno che ti scrive 'ho prenotato alle 20, passo alle 19:45'. non riesco neanche ad immaginarmelo.",
  "non skippare i dialoghi di genshin, ascoltali tutti. magari a un certo punto uno dei personaggi ti spiega perché gli uomini non sanno organizzare un'uscita.",
  "fra oggi ti si prospetta una giornata produttiva: hai già aperto maps, quindi ormai sei praticamente safe. ",
  "amo oggi conoscerai un uomo. purtroppo sarà un altro motivo per dire che gli uomini fanno SCHIFO.",
  "amo oggi avrai la stessa aura di quando hai rubato quella scatoletta di tonno alla pam.",
  "mi sento così: una puttana, un gatto drogato e brad pitt che anche a 60 è scopabile",
  "oggi avrai una giornata piena di emozioni, principalmente rabbia e fame di proteine.",
  "il boyfriend ideale esiste. è alto, cucina, ama la techno, non fuma iqos e soprattutto non è in italia.",
  "il mc drive non è un ristorante, è una certezza morale. nei momenti difficili sai sempre dove andare. ",
  "poop map è l'unico social dove la gente lascia recensioni davvero sentite. continua a portare avanti il progetto culturale. ",
  "se uno ti dice 'sono fatto così', ricordagli che anche i mobili ikea hanno le istruzioni eppure si riesce a montarli. ",
  "oggi il destino ti offre due possibilità: essere puntuale o mantenere il personaggio. sappiamo già quale sceglierai. ",
];
const EGG_MESSAGES = {
  led: "hai trovato il segreto n.1 ✦ nessuno sa che l'hai trovato. tranne me. ti voglio bene.",
  title: "segreto n.2 ★ sei la mia persona preferita, e questo sito è la prova. ( ˘ ³˘)♥",
};

(() => {
  const $ = (id) => document.getElementById(id);
  const get = (k, d) => {
    try {
      return JSON.parse(localStorage.getItem(k)) ?? d;
    } catch {
      return d;
    }
  };
  const set = (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {}
  };

  // --- OPEN WHEN ---

  // --- BISCOTTO (una frase diversa ogni giorno, uguale per tutto il giorno) ---
  const cookie = $("cookieBtn"),
    slip = $("cookieSlip");
  if (cookie && slip && FORTUNES.length) {
    const now = new Date();
    const pad2 = (n) => String(n).padStart(2, "0");
    const dayKey = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
    const dayNum = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
    // ordine "mescolato" ma fisso: due giorni di fila non hanno mai la stessa frase,
    // e nessuna frase torna prima di aver finito tutte le altre
    const seeded = ((a) => () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    })(2027);
    const order = FORTUNES.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const k = Math.floor(seeded() * (i + 1));
      [order[i], order[k]] = [order[k], order[i]];
    }
    const todayText = FORTUNES[order[((dayNum % order.length) + order.length) % order.length]];
    const paint = () => {
      slip.textContent = todayText;
      const s = document.createElement("small");
      s.textContent = `biscotto del ${pad2(now.getDate())}/${pad2(now.getMonth() + 1)} ♥ torna domani per un altro`;
      slip.appendChild(s);
      slip.classList.add("show");
    };
    if (get("nfc_cookie_v2", "") === dayKey) paint();
    cookie.addEventListener("click", () => {
      cookie.classList.remove("shake");
      void cookie.offsetWidth;
      cookie.classList.add("shake");
      if (navigator.vibrate) navigator.vibrate(20);
      set("nfc_cookie_v2", dayKey);
      paint();
    });
  }

  // --- EASTER EGG ---
  function egg(msg) {
    const o = document.createElement("div");
    o.className = "egg-overlay";
    o.innerHTML =
      '<div class="egg-card"><div class="window-header"><span class="win-title">★ SECRET.EXE</span><span class="win-tag">TOP SECRET</span></div><p></p></div>';
    o.querySelector("p").textContent = msg;
    o.addEventListener("click", () => o.remove());
    document.body.appendChild(o);
    if (navigator.vibrate) navigator.vibrate([40, 40, 80]);
  }
  const multiTap = (el, n, msg) => {
    if (!el) return;
    let c = 0,
      t;
    el.addEventListener("click", () => {
      c++;
      clearTimeout(t);
      t = setTimeout(() => (c = 0), 1500);
      if (c >= n) {
        c = 0;
        egg(msg);
      }
    });
  };
  multiTap(document.querySelector(".status-led"), 5, EGG_MESSAGES.led);
  multiTap(document.querySelector(".main-title"), 7, EGG_MESSAGES.title);

  // ===== EXTRAS 3 (personalizza le costanti qui) =====
  (() => {
    const FRIEND_SINCE = "2022-06-30"; // primo messaggio nella chat
    const $ = (id) => document.getElementById(id);
    const mk = (tag, cls, txt) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (txt != null) e.textContent = txt;
      return e;
    };

    // contatore amicizia
    const lb = document.querySelector("#tab-letter .panel-body");
    if (lb && FRIEND_SINCE) {
      const a = new Date(FRIEND_SINCE + "T00:00:00"),
        n = new Date();
      const days = Math.floor((n - a) / 864e5);
      let y = n.getFullYear() - a.getFullYear(),
        m = n.getMonth() - a.getMonth();
      if (m < 0 || (m === 0 && n.getDate() < a.getDate())) {
        y--;
        m += 12;
      }
      const box = mk("div", "countdown");
      box.innerHTML = `ci conosciamo da <strong>${days}</strong> giorni (${y} anni e ${(m + 12) % 12} mesi) ♥`;
      lb.prepend(box);
    }
  })();
  // ==========================================
  // 7. BOX SWITCHER UNICO (TODO / LUOGHI / STYLE / SUONERIE)
  // ==========================================
  (() => {
    const boxButtons = document.querySelectorAll("#boxSwitcher [data-box]");
    const boxSections = document.querySelectorAll(".box-sec");
    if (!boxButtons.length || !boxSections.length) return;

    function openBox(target) {
      boxButtons.forEach((btn) => {
        btn.classList.toggle("active-sub", btn.dataset.box === target);
      });

      boxSections.forEach((sec) => {
        const isMatch = sec.id === `box-${target}`;
        sec.classList.toggle("active", isMatch);
        sec.hidden = !isMatch;
      });
    }

    boxButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.box;
        if (target) openBox(target);
      });
    });

    const initialBtn = document.querySelector("#boxSwitcher .active-sub[data-box]") || boxButtons[0];
    if (initialBtn && initialBtn.dataset.box) {
      openBox(initialBtn.dataset.box);
    }
  })();

  // ==========================================
  // STYLE WISHLIST (griglia foto+nome -> dettaglio con foto a destra + indietro)
  // ==========================================
  (() => {
    const STYLE_KEY = "giulia_style_wishlist_v1";
    let items = lsGet(STYLE_KEY, []);
    if (!Array.isArray(items)) items = [];
    let activeId = null;

    const save = () => lsSet(STYLE_KEY, items);
    const gridView = byId("styleGridView");
    const detailView = byId("styleDetailView");
    const gridEl = byId("styleGrid");
    const msgEl = byId("styleMsg");
    const plusApi = setupPlus("stylePlusBtn", "styleAddPanel", () => {
      const inp = byId("styleNameInput");
      if (inp) inp.focus();
    });

    function photoToDataUrl(file) {
      return new Promise((resolve) => {
        if (!file) return resolve("");
        if (file.type === "image/gif") {
          const r = new FileReader();
          r.onload = () => resolve(r.result || "");
          r.onerror = () => resolve("");
          r.readAsDataURL(file);
          return;
        }
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
          const maxSide = 900;
          const ratio = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
          const c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(img.naturalWidth * ratio));
          c.height = Math.max(1, Math.round(img.naturalHeight * ratio));
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          URL.revokeObjectURL(url);
          resolve(c.toDataURL("image/jpeg", 0.82));
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          resolve("");
        };
        img.src = url;
      });
    }

    function renderShopValue(container, rawShop) {
      container.innerHTML = "";
      const val = (rawShop || "").trim();
      if (!val) {
        container.textContent = "—";
        return;
      }
      const match = val.match(/https?:\/\/\S+/i);
      if (match) {
        const linkUrl = match[0];
        const before = val.slice(0, match.index).trim();
        const after = val.slice(match.index + linkUrl.length).trim();
        if (before) {
          const p = document.createElement("div");
          p.textContent = before;
          p.style.marginBottom = "4px";
          container.appendChild(p);
        }
        const a = document.createElement("a");
        a.href = linkUrl;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.className = "style-shop-link";
        a.textContent = "↗ " + (after || linkUrl);
        container.appendChild(a);
      } else {
        container.textContent = val;
      }
    }

    function showGrid() {
      activeId = null;
      if (detailView) detailView.hidden = true;
      if (gridView) gridView.hidden = false;
      renderGrid();
    }

    function openDetail(id) {
      const item = items.find((x) => x.id === id);
      if (!item || !detailView || !gridView) return;
      activeId = item.id;
      plusApi.close();

      byId("styleDetailTitle").textContent = item.name;
      byId("styleDetailCost").textContent = item.cost || "—";
      renderShopValue(byId("styleDetailShop"), item.shop);
      byId("styleDetailReason").textContent = item.reason || "—";
      byId("styleDetailDesc").textContent = item.desc || "—";

      const photoEl = byId("styleDetailPhoto");
      if (item.photo) {
        photoEl.src = item.photo;
        photoEl.alt = item.name;
        photoEl.style.display = "block";
      } else {
        photoEl.removeAttribute("src");
        photoEl.alt = "";
        photoEl.style.display = "none";
      }

      gridView.hidden = true;
      detailView.hidden = false;
    }

    function renderGrid() {
      if (!gridEl) return;
      gridEl.innerHTML = "";
      if (items.length === 0) {
        const p = document.createElement("p");
        p.className = "helper-text";
        p.style.gridColumn = "1 / -1";
        p.textContent = "nessun capo salvato. premi + per aggiungerne uno ♥";
        gridEl.appendChild(p);
        return;
      }

      items.forEach((item) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "style-card";

        const thumb = document.createElement("div");
        thumb.className = "style-card-img";
        if (item.photo) {
          const img = document.createElement("img");
          img.src = item.photo;
          img.alt = item.name;
          img.onerror = () => {
            img.remove();
            thumb.textContent = "✦";
          };
          thumb.appendChild(img);
        } else {
          thumb.textContent = "✦";
        }

        const title = document.createElement("span");
        title.className = "style-card-name";
        title.textContent = item.name;

        btn.append(thumb, title);
        btn.addEventListener("click", () => openDetail(item.id));
        gridEl.appendChild(btn);
      });
    }

    const addBtn = byId("styleAddBtn");
    if (addBtn) {
      addBtn.addEventListener("click", async () => {
        const nameIn = byId("styleNameInput");
        const costIn = byId("styleCostInput");
        const shopIn = byId("styleShopInput");
        const reasonIn = byId("styleReasonInput");
        const descIn = byId("styleDescInput");
        const fileIn = byId("stylePhotoFileInput");
        const urlIn = byId("stylePhotoUrlInput");

        const name = nameIn.value.trim();
        if (!name) {
          flash(msgEl, "scrivi almeno il nome del capo ✦");
          nameIn.focus();
          return;
        }

        addBtn.disabled = true;
        let photo = "";
        if (fileIn && fileIn.files && fileIn.files[0]) {
          photo = await photoToDataUrl(fileIn.files[0]);
        }
        if (!photo && urlIn && urlIn.value.trim()) {
          photo = urlIn.value.trim();
        }

        items.unshift({
          id: uid("st"),
          name,
          cost: costIn ? costIn.value.trim() : "",
          shop: shopIn ? shopIn.value.trim() : "",
          reason: reasonIn ? reasonIn.value.trim() : "",
          desc: descIn ? descIn.value.trim() : "",
          photo,
        });

        if (!save()) {
          items.shift();
          addBtn.disabled = false;
          return flash(msgEl, "spazio pieno: riduci foto o elimina qualche voce", 4000);
        }

        [nameIn, costIn, shopIn, reasonIn, descIn, fileIn, urlIn].forEach((el) => {
          if (el) el.value = "";
        });
        addBtn.disabled = false;
        renderGrid();
        plusApi.close();
      });
    }

    const backBtn = byId("styleBackBtn");
    if (backBtn) backBtn.addEventListener("click", showGrid);

    const delBtn = byId("styleDeleteBtn");
    if (delBtn) {
      delBtn.addEventListener("click", () => {
        if (!activeId) return;
        const target = items.find((x) => x.id === activeId);
        if (!confirm(`eliminare "${target ? target.name : "questo capo"}"?`)) return;
        items = items.filter((x) => x.id !== activeId);
        save();
        showGrid();
      });
    }

    renderGrid();
  })();

  // INTRO "BOOT" dopo il codice
  const lock = $("lockScreen");
  if (lock)
    new MutationObserver((_, ob) => {
      if (!lock.classList.contains("unlocked")) return;
      ob.disconnect();
      const mk = (tag, cls) => {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        return e;
      };
      const o = mk("div", "boot"),
        lines = [
          "SOFT.SIGNAL v3.0 booting...",
          "carico i ricordi ........ <b>OK</b>",
          "cerco la persona preferita ... <b>trovata ♥</b>",
          "sblocco il portachiavi ... <b>OK</b>",
        ];
      o.innerHTML = '<div id="bt"></div><div class="bar"><i></i></div><small>tocca per saltare</small>';
      document.body.append(o);
      const done = () => {
        o.classList.add("out");
        setTimeout(() => o.remove(), 450);
      };
      o.onclick = done;
      let k = 0;
      const t = setInterval(() => {
        if (k < lines.length) {
          o.querySelector("#bt").innerHTML += lines[k++] + "<br>";
        } else {
          clearInterval(t);
          setTimeout(done, 500);
        }
      }, 520);
      requestAnimationFrame(() => (o.querySelector(".bar i").style.width = "100%"));
    }).observe(lock, { attributes: true, attributeFilter: ["class"] });

  // PWA
  if ("serviceWorker" in navigator && location.protocol.startsWith("http"))
    navigator.serviceWorker.register("sw.js").catch(() => {});
})();

// ==========================================
// 8. TODO (appunti + checklist + calendario)
// ==========================================
(() => {
  const $ = byId;
  const buzz = (n) => {
    try {
      navigator.vibrate && navigator.vibrate(n);
    } catch {}
  };
  const mk = (tag, cls, txt) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  };
  const pad = (n) => String(n).padStart(2, "0");

  // ---------- BOX: cambio sezione (TODO / LUOGHI / PHOTO / SUONERIE) ----------
  const switchBtns = document.querySelectorAll("#boxSwitcher .retro-btn");
  const boxSecs = document.querySelectorAll(".box-sec");
  switchBtns.forEach((b) =>
    b.addEventListener("click", () => {
      switchBtns.forEach((x) => x.classList.remove("active-sub"));
      boxSecs.forEach((s) => s.classList.remove("active"));
      b.classList.add("active-sub");
      const target = $("box-" + b.dataset.box);
      if (target) target.classList.add("active");
    }),
  );

  // ---------- TODO ----------
  const TODO_KEY = "nfc_todo_v2";
  let items = lsGet(TODO_KEY, []);
  if (!Array.isArray(items)) items = [];
  const save = () => lsSet(TODO_KEY, items);

  const todoPanel = setupPlus("todoPlusBtn", "todoAddPanel", () => $("todoInput").focus());
  const listEl = $("todoList"),
    statsEl = $("todoStats"),
    msgEl = $("todoMsg");

  const dueKey = (it) => (it.date ? it.date + "T" + (it.time || "23:59") : "");
  const isOverdue = (it) => !it.done && it.date && new Date(dueKey(it)) < new Date();

  function whenLabel(it) {
    const [y, m, d] = it.date.split("-");
    return `📅 ${d}/${m}/${y}${it.time ? " · " + it.time : ""}`;
  }

  // --- calendario: file .ics (si apre/importa in Notion Calendar, Google Calendar, Apple Calendar) ---
  const icsEscape = (s) =>
    String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  const fold = (line) => {
    const out = [];
    let rest = line;
    while (rest.length > 70) {
      out.push(rest.slice(0, 70));
      rest = " " + rest.slice(70);
    }
    out.push(rest);
    return out.join("\r\n");
  };
  const compact = (date, time) => date.replace(/-/g, "") + (time ? "T" + time.replace(":", "") + "00" : "");
  function endOf(it) {
    const [y, m, d] = it.date.split("-").map(Number);
    if (it.time) {
      const [hh, mm] = it.time.split(":").map(Number);
      const e = new Date(y, m - 1, d, hh + 1, mm);
      return `${e.getFullYear()}${pad(e.getMonth() + 1)}${pad(e.getDate())}T${pad(e.getHours())}${pad(e.getMinutes())}00`;
    }
    const e = new Date(y, m - 1, d + 1);
    return `${e.getFullYear()}${pad(e.getMonth() + 1)}${pad(e.getDate())}`;
  }
  function eventLines(it) {
    const stamp = new Date()
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
    const lines = ["BEGIN:VEVENT", `UID:${it.id}@softsignal`, `DTSTAMP:${stamp}`];
    lines.push(it.time ? `DTSTART:${compact(it.date, it.time)}` : `DTSTART;VALUE=DATE:${compact(it.date)}`);
    lines.push(it.time ? `DTEND:${endOf(it)}` : `DTEND;VALUE=DATE:${endOf(it)}`);
    lines.push(`SUMMARY:${icsEscape(it.text)}`);
    if (it.note) lines.push(`DESCRIPTION:${icsEscape(it.note)}`);
    if (it.time)
      lines.push("BEGIN:VALARM", "TRIGGER:-PT15M", "ACTION:DISPLAY", `DESCRIPTION:${icsEscape(it.text)}`, "END:VALARM");
    lines.push("END:VEVENT");
    return lines;
  }
  function buildIcs(list) {
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//SOFT.SIGNAL//TODO//IT", "CALSCALE:GREGORIAN"];
    list.forEach((it) => lines.push(...eventLines(it)));
    lines.push("END:VCALENDAR");
    return lines.map(fold).join("\r\n") + "\r\n";
  }
  function download(name, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  function googleUrl(it) {
    const p = new URLSearchParams({
      action: "TEMPLATE",
      text: it.text,
      dates: `${compact(it.date, it.time)}/${endOf(it)}`,
    });
    if (it.note) p.set("details", it.note);
    return "https://calendar.google.com/calendar/render?" + p.toString();
  }

  function render() {
    if (!listEl) return;
    const order = [...items].sort((a, b) => a.done - b.done || (dueKey(a) || "9").localeCompare(dueKey(b) || "9"));
    listEl.innerHTML = "";
    if (order.length === 0)
      listEl.appendChild(mk("p", "helper-text", "niente da fare per ora. premi + per aggiungere qualcosa ♥"));
    order.forEach((it) => {
      const row = mk("div", "todo-item" + (it.done ? " done" : ""));
      const cb = mk("input");
      cb.type = "checkbox";
      cb.checked = !!it.done;
      cb.setAttribute("aria-label", "fatto");
      cb.addEventListener("change", () => {
        it.done = cb.checked;
        save();
        buzz(15);
        render();
      });
      const main = mk("div", "todo-main");
      main.appendChild(mk("div", "todo-title", it.text));
      if (it.note) main.appendChild(mk("div", "todo-note", it.note));
      if (it.date) main.appendChild(mk("span", "todo-when" + (isOverdue(it) ? " overdue" : ""), whenLabel(it)));
      const side = mk("div", "todo-side");
      if (it.date) {
        const ics = mk("button", "delete-note-btn todo-icon-btn", "📅 .ics");
        ics.type = "button";
        ics.title = "Scarica evento per calendario";
        ics.addEventListener("click", () => download("todo.ics", buildIcs([it]), "text/calendar;charset=utf-8"));
        const g = mk("a", "delete-note-btn todo-icon-btn", "↗ GCAL");
        g.href = googleUrl(it);
        g.target = "_blank";
        g.rel = "noopener noreferrer";
        g.title = "Aggiungi a Google Calendar";
        side.append(ics, g);
      }
      const del = mk("button", "delete-note-btn todo-icon-btn", "✕");
      del.type = "button";
      del.setAttribute("aria-label", "elimina");
      del.addEventListener("click", () => {
        items = items.filter((x) => x.id !== it.id);
        save();
        render();
      });
      side.appendChild(del);
      row.append(cb, main, side);
      listEl.appendChild(row);
    });
    if (statsEl) statsEl.textContent = `${items.filter((i) => i.done).length}/${items.length} fatte`;
  }

  function addTodo() {
    const input = $("todoInput");
    const text = input.value.trim();
    if (!text) {
      flash(msgEl, "scrivi prima cosa devi fare ✎");
      input.focus();
      return;
    }
    const date = $("todoDate").value,
      time = date ? $("todoTime").value : "";
    items.unshift({ id: uid("td"), text, note: $("todoNote").value.trim(), date, time, done: false });
    if (!save()) {
      items.shift();
      return flash(msgEl, "salvataggio non riuscito (spazio pieno?)", 4000);
    }
    input.value = "";
    $("todoNote").value = "";
    $("todoDate").value = "";
    $("todoTime").value = "";
    buzz(20);
    render();
    todoPanel.close();
  }

  if ($("todoAddBtn")) {
    $("todoAddBtn").addEventListener("click", addTodo);
    $("todoInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter") addTodo();
    });
    $("todoClearDoneBtn").addEventListener("click", () => {
      if (!items.some((i) => i.done)) return flash(msgEl, "nessuna attività completata");
      items = items.filter((i) => !i.done);
      save();
      render();
    });
    $("todoExportBtn").addEventListener("click", () => {
      const withDate = items.filter((i) => i.date && !i.done);
      if (withDate.length === 0) return flash(msgEl, "nessuna attività con data da esportare", 4000);
      download("todo-calendario.ics", buildIcs(withDate), "text/calendar;charset=utf-8");
    });
  }
  render();
})();

// Pannello daily meme (vecchio): si collega solo se bottone e pannello esistono nella pagina
const memeBtn = document.getElementById("dailyMemeBtn");
const memePanel = document.getElementById("dailyMemePanel");
const closeMemeBtn = document.getElementById("closeMemePanel");

if (memeBtn && memePanel && closeMemeBtn) {
  const toggleMemePanel = (forceState) => {
    const nextState = typeof forceState === "boolean" ? forceState : !memePanel.classList.contains("is-open");

    memePanel.hidden = !nextState;
    memePanel.classList.toggle("is-open", nextState);
    memeBtn.setAttribute("aria-expanded", String(nextState));
  };

  memeBtn.addEventListener("click", () => toggleMemePanel());
  closeMemeBtn.addEventListener("click", () => toggleMemePanel(false));

  // Chiude se clicchi fuori dal riquadro
  memePanel.addEventListener("click", (e) => {
    if (e.target === memePanel) toggleMemePanel(false);
  });
}
