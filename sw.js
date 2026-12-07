// Service worker di JULIA'S: tutta la logica e' in extras/sw-core.js (uguale per tutti i siti).
// Quando aggiorni il sito alza "version": i telefoni scaricano i file nuovi.
importScripts("extras/sw-core.js");
SS_SW({
  id: "giulia",
  version: 6,
  core: [
  "./",
  "index.html",
  "style.css",
  "app.js",
  "diario-foto.js",
  "suonerie.js",
  "manifest.json",
  "config.js",
  "site-config.js?v=3",
  "extras/extras.js?v=3",
  "extras/extras.css?v=3",
  "readme/readme.js?v=3",
  "readme/readme.css?v=3",
  "meme/bottone.js",
  "meme/config.js",
  "meme/daily-meme.css",
  "meme/daily-meme.html",
  "meme/daily-meme.js",
  "cooking-mama/mama.html",
  "cooking-mama/mama.css",
  "cooking-mama/mama.js",
  "tamagochi/pou.html",
  "tamagochi/pou.css",
  "tamagochi/pou.js"
]
});
